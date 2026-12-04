"""HUMANITY 2046 — Open-space museum, first playable segment (2022-2030 across three domains).

    Blender -b --factory-startup --python app/blender/scripts/openspace/build_open_space.py \
        [-- --out <dir>] [--no-bake]

Outputs (default into the repository):
  public/models/architecture/open-space-segment.glb            visual module
  public/models/architecture/open-space-segment.collision.glb  simplified collision proxies
  public/models/architecture/open-space-segment.nav.json       walkable areas, blockers, anchors
  blender/scenes/open-space-segment.blend                      editable source

Modelling methods: implicit surfaces (SDF + Surface Nets, smooth unions) for the membrane,
apertures and branching columns; curve sweeps/lofts for the pleated gallery walls, ring and
planters; decimation for budget; seeded procedural PBR textures; Cycles-baked floor AO
exported as a glTF occlusion texture (UV1).
"""
import json
import math
import os
import sys

import bpy
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "..", "hall"))
import lib  # noqa: E402
import layout as L  # noqa: E402
import sdf  # noqa: E402
import structure  # noqa: E402
import textures_os  # noqa: E402
from lib import MeshBuilder, box  # noqa: E402

APP = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
TEX = os.path.join(APP, "blender", "textures")
ASSET_ID = "open-space-segment"
VERSION = "1.1.0"   # 1.1: nuit baa annexes (door of the past, ch1 chamber, guide spot)

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
OUT = os.path.abspath(ARGS[ARGS.index("--out") + 1]) if "--out" in ARGS else None
BAKE = "--no-bake" not in ARGS
MODEL_DIR = OUT or os.path.join(APP, "public", "models", "architecture")
BLEND = os.path.join(OUT, f"{ASSET_ID}.blend") if OUT else os.path.join(APP, "blender", "scenes", f"{ASSET_ID}.blend")

WALL_H_PAST = 4.4
WALL_H_FUTURE = 4.9
TOP_H = 10.0          # perimeter walls rise through the membrane


def runtime(p):
    """Blender (x, y, z) -> runtime glTF (x, y_up, z)."""
    return [round(p[0], 3), round(p[2], 3), round(-p[1], 3)]


# ------------------------------------------------------------------ materials

def make_materials():
    textures_os.generate(TEX)
    T = lambda n: os.path.join(TEX, n)  # noqa: E731
    need = ["T_limestone_color.jpg", "T_travertine_color.jpg", "T_moss_color.jpg", "T_reeded_glass_normal.jpg"]
    if not all(os.path.exists(T(n)) for n in need):
        import textures
        textures.generate_all(TEX)
    return dict(
        plaster=lib.pbr("M_Lime_Plaster_Membrane", "#E2D8C6", 0.86, tex_color=T("T_lime_plaster_color.jpg"),
                        tex_normal=T("T_lime_plaster_normal.jpg"), normal_strength=0.45, tile=3.0),
        dark=lib.pbr("M_Polished_Dark_Stone", "#FFFFFF", 0.2, tex_color=T("T_polished_dark_stone_color.jpg"),
                     tex_normal=T("T_polished_dark_stone_normal.jpg"), normal_strength=0.25, tile=3.2),
        travertine=lib.pbr("M_Travertine_Honed", "#FFFFFF", 0.42, tex_color=T("T_travertine_color.jpg"),
                           tex_normal=T("T_travertine_normal.jpg"), normal_strength=0.5, tile=4.0),
        limestone=lib.pbr("M_Limestone_Ivory", "#E6DCCB", 0.78, tex_color=T("T_limestone_color.jpg"),
                          tex_normal=T("T_limestone_normal.jpg"), normal_strength=0.6, tile=4.0),
        bronze=lib.pbr("M_Brushed_Bronze", "#FFFFFF", 0.38, 1.0, tex_color=T("T_brushed_bronze_color.jpg"),
                       tex_normal=T("T_brushed_bronze_normal.jpg"), normal_strength=0.3, tile=1.5),
        travertine_plinth=lib.pbr("M_Travertine_Plinth", "#FFFFFF", 0.5, tex_color=T("T_travertine_color.jpg"),
                                  tex_normal=T("T_travertine_normal.jpg"), normal_strength=0.5, tile=2.0),
        satin=lib.pbr("M_Dark_Satin_Metal", "#2A2B27", 0.42, 1.0),
        gold=lib.pbr("M_Champagne_Gold", "#C4A46C", 0.3, 1.0),
        moss=lib.pbr("M_Moss_Groundcover", "#FFFFFF", 0.92, tex_color=T("T_moss_color.jpg"),
                     tex_normal=T("T_moss_normal.jpg"), normal_strength=1.0, tile=1.2),
        hedge=lib.pbr("M_Clipped_Evergreen", "#C9D4BC", 0.85, tex_color=T("T_moss_color.jpg"),
                      tex_normal=T("T_moss_normal.jpg"), normal_strength=1.4, tile=0.9),
        reeded=lib.pbr("M_Reeded_Glass_Screen", "#E8E4D8", 0.28, tex_normal=T("T_reeded_glass_normal.jpg"),
                       normal_strength=0.9, emission="#F4ECD8", emission_strength=0.35, tile=1.0),
        sky=lib.pbr("M_Skylight_Diffuser", "#F4F6F2", 0.4, emission="#F7F5EC", emission_strength=2.2),
        veil=lib.pbr("M_Challenge_Veil", "#1C2A23", 0.6, emission="#C4A46C", emission_strength=0.18),
        copper=lib.pbr("M_Challenge_Copper", "#B8743A", 0.34, 1.0),
        veil_amber=lib.pbr("M_Challenge_Veil_Amber", "#2A1D10", 0.6, emission="#F0A04B", emission_strength=0.22),
        ink=lib.pbr("M_Door_Ink_Metal", "#1F1F1D", 0.46, 1.0),
    )


# ------------------------------------------------------------------ structure (implicit)

def build_structure(M, coll, step=0.15, target_tris=90000):
    verts, quads = structure.polygonise(step)
    # Drop the membrane's upper surface: it is never seen from inside and the skylight
    # diffusers close the apertures above. Keeps the triangle budget for visible surfaces.
    a, b, c, d = (verts[quads[:, i]] for i in range(4))
    n = np.cross(c - a, d - b)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    cen = (a + b + c + d) * 0.25
    top_skin = L.ceiling_height(cen[:, 0], cen[:, 1], np) + structure.MEMBRANE_T * 0.75
    # only the membrane's upper skin (well above its mid-surface); branch and lip faces stay
    keep = ~((n[:, 2] > 0.3) & (cen[:, 2] > top_skin))
    quads = quads[keep]
    used, quads = np.unique(quads, return_inverse=True)     # drop orphan vertices
    verts, quads = verts[used], quads.reshape(-1, 4)
    mesh = bpy.data.meshes.new("OS_Structure_Mesh")
    mesh.from_pydata(verts.tolist(), [], quads.tolist())
    mesh.validate()
    obj = bpy.data.objects.new("OS_Structure", mesh)
    coll.objects.link(obj)
    mesh.materials.append(M["plaster"])
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    tris = sum(len(p.vertices) - 2 for p in mesh.polygons)
    dec = obj.modifiers.new("Decimate", "DECIMATE")
    dec.ratio = min(1.0, target_tris / max(tris, 1))
    bpy.ops.object.modifier_apply(modifier=dec.name)
    mesh.shade_smooth()
    triplanar_uv(mesh, lib.tile_of(M["plaster"]))
    obj.select_set(False)
    return obj


def triplanar_uv(mesh, tile):
    """Per-face planar projection on the dominant normal axis, in metres / tile."""
    nl = len(mesh.loops)
    co = np.empty(len(mesh.vertices) * 3, np.float32)
    mesh.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    lv = np.empty(nl, np.int64)
    mesh.loops.foreach_get("vertex_index", lv)
    pn = np.empty(len(mesh.polygons) * 3, np.float32)
    mesh.polygons.foreach_get("normal", pn)
    pn = np.abs(pn.reshape(-1, 3))
    axis = pn.argmax(axis=1)
    ls = np.empty(len(mesh.polygons), np.int64)
    mesh.polygons.foreach_get("loop_start", ls)
    lt = np.empty(len(mesh.polygons), np.int64)
    mesh.polygons.foreach_get("loop_total", lt)
    loop_axis = np.repeat(axis, lt)
    p = co[lv]
    u = np.where(loop_axis == 0, p[:, 1], p[:, 0])
    v = np.where(loop_axis == 2, p[:, 1], p[:, 2])
    uv = np.stack([u, v], axis=1) / tile
    layer = mesh.uv_layers.new(name="UVMap") if not mesh.uv_layers else mesh.uv_layers[0]
    layer.data.foreach_set("uv", uv.astype(np.float32).ravel())


# ------------------------------------------------------------------ floor

def build_floor(M, coll):
    """Floor plates split on every region boundary; UV0 tiled material, UV1 unique (AO)."""
    xs = sorted({L.SEG_X0, L.SEG_X1, -L.PATH_HALF, L.PATH_HALF}
                | {p["x"] + s * L.PASSAGE_HALF for p in L.PASSAGES for s in (-1, 1)})
    ys = sorted({L.FRONT_Y, L.BACK_Y} | {c["y0"] for c in L.COURTS} | {c["y1"] for c in L.COURTS})
    b = MeshBuilder()
    for i in range(len(xs) - 1):
        for j in range(len(ys) - 1):
            x0, x1, y0, y1 = xs[i], xs[i + 1], ys[j], ys[j + 1]
            cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
            in_path = abs(cx) < L.PATH_HALF
            in_pass = any(abs(cx - p["x"]) < L.PASSAGE_HALF and p["y0"] <= cy <= p["y1"] for p in L.PASSAGES)
            mat = M["travertine"] if (in_path or in_pass) else M["dark"]
            # subdivide long plates so vertex density stays reasonable for shading
            nx = max(1, int(math.ceil((x1 - x0) / 4.0)))
            ny = max(1, int(math.ceil((y1 - y0) / 4.0)))
            for a in range(nx):
                for c in range(ny):
                    xa, xb = x0 + (x1 - x0) * a / nx, x0 + (x1 - x0) * (a + 1) / nx
                    ya, yb = y0 + (y1 - y0) * c / ny, y0 + (y1 - y0) * (c + 1) / ny
                    ids = [b.v((xa, ya, 0.0)), b.v((xb, ya, 0.0)), b.v((xb, yb, 0.0)), b.v((xa, yb, 0.0))]
                    b.planar_face(ids, mat, "z")
    obj = b.build("OS_Floor", coll, smooth_angle=None)
    lm = obj.data.uv_layers.new(name="Lightmap")
    w, h = L.SEG_X1 - L.SEG_X0, L.BACK_Y - L.FRONT_Y
    co = [obj.data.vertices[lp.vertex_index].co for lp in obj.data.loops]
    lm.data.foreach_set("uv", [c for v in co for c in ((v.x - L.SEG_X0) / w, (v.y - L.FRONT_Y) / h)])
    obj.data.uv_layers.active = obj.data.uv_layers["UVMap"]
    obj.data.uv_layers["UVMap"].active_render = True
    return obj


# ------------------------------------------------------------------ pleated gallery walls

def sweep_wall(b, pts, height, thick, mat, cap_r=None):
    """Sweep a rounded-top wall section along plan points [(x, y)] (front faces -y side)."""
    t = lib.tile_of(mat)
    r = cap_r if cap_r is not None else thick / 2
    prof = [(-thick / 2, 0.0), (-thick / 2, height - r)]
    if r > 0:
        for k in range(1, 4):
            a = math.pi - math.pi * k / 4
            prof.append((r * math.cos(a), height - r + r * math.sin(a)))
    prof += [(thick / 2, height - r), (thick / 2, 0.0)]
    plen = [0.0]
    for k in range(1, len(prof)):
        plen.append(plen[-1] + math.dist(prof[k], prof[k - 1]))
    s = [0.0]
    for k in range(1, len(pts)):
        s.append(s[-1] + math.dist(pts[k], pts[k - 1]))
    rings = []
    for k, (x, y) in enumerate(pts):
        ax, ay = pts[max(k - 1, 0)]
        bx, by = pts[min(k + 1, len(pts) - 1)]
        tx, ty = bx - ax, by - ay
        ln = math.hypot(tx, ty) or 1.0
        nx_, ny_ = -ty / ln, tx / ln                     # left normal (+y for +x travel)
        rings.append([b.v((x + nx_ * n, y + ny_ * n, z)) for n, z in prof])
    for k in range(len(pts) - 1):
        for j in range(len(prof) - 1):
            b.face([rings[k][j], rings[k + 1][j], rings[k + 1][j + 1], rings[k][j + 1]],
                   [(s[k] / t, plen[j] / t), (s[k + 1] / t, plen[j] / t),
                    (s[k + 1] / t, plen[j + 1] / t), (s[k] / t, plen[j + 1] / t)], mat)
    for ring, rev in ((rings[0], False), (rings[-1], True)):
        idx = list(reversed(ring)) if rev else list(ring)
        b.face(idx, [(n / t, z / t) for n, z in (reversed(prof) if rev else prof)], mat)


def wall_line(band, x0, x1, step=0.12):
    """Plan centreline of a domain's far wall: alcove at every year bay, pleat at bay edges."""
    out = []
    n = max(2, int(math.ceil((x1 - x0) / step)))
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        u = ((x - L.SEG_X0) / L.M_PER_YEAR) % 1.0
        depth = math.sin(math.pi * u) ** 0.7
        y = band["y1"] - L.WALL_T / 2 - L.NICHE_DEPTH * (1.0 - depth)
        out.append((x, y))
    return out


def bay_u(x):
    return ((x - L.SEG_X0) / L.M_PER_YEAR) % 1.0


def past_height(x):
    """Pleat crowns at bay edges, lower arch at each alcove centre: the year rhythm."""
    return 4.05 + 0.85 * (1.0 - math.sin(math.pi * bay_u(x))) ** 1.4


def future_height(x):
    """Slats rise toward the imagined future."""
    return 4.5 + 1.1 * min(1.0, max(0.0, x / (L.SEG_X1 - L.PATH_HALF)))


def ribbon_wall(b, line, thick, h_fn, mat, end_seg=8):
    """Closed-outline wall with bullnose ends and a variable-height top along plan points."""
    t = lib.tile_of(mat)
    n = len(line)
    left, right = [], []
    for k, (x, y) in enumerate(line):
        ax, ay = line[max(k - 1, 0)]
        bx, by = line[min(k + 1, n - 1)]
        tx, ty = bx - ax, by - ay
        ln = math.hypot(tx, ty) or 1.0
        nx_, ny_ = -ty / ln, tx / ln
        left.append((x + nx_ * thick / 2, y + ny_ * thick / 2, x))
        right.append((x - nx_ * thick / 2, y - ny_ * thick / 2, x))

    def cap(cx, cy, tx, ty, phi0):
        ln = math.hypot(tx, ty) or 1.0
        dx, dy = tx / ln, ty / ln
        nx_, ny_ = -dy, dx
        out = []
        for k in range(1, end_seg):
            phi = phi0 + math.pi * k / end_seg
            ox = (dx * math.cos(phi) + nx_ * math.sin(phi)) * thick / 2
            oy = (dy * math.cos(phi) + ny_ * math.sin(phi)) * thick / 2
            out.append((cx + ox, cy + oy, cx))
        return out
    (x0, y0), (x1, y1) = line[0], line[1]
    (xa, ya), (xb, yb) = line[-2], line[-1]
    # CCW outline seen from above: right side forward, end cap, left side backward, start cap
    outline = (right + cap(xb, yb, xb - xa, yb - ya, -math.pi / 2) + left[::-1]
               + cap(x0, y0, x1 - x0, y1 - y0, math.pi / 2))
    lo = [b.v((p[0], p[1], 0.0)) for p in outline]
    hi = [b.v((p[0], p[1], h_fn(p[2]))) for p in outline]
    s = 0.0
    m = len(outline)
    for k in range(m):
        k2 = (k + 1) % m
        d = math.dist(outline[k][:2], outline[k2][:2])
        za, zb = h_fn(outline[k][2]), h_fn(outline[k2][2])
        b.face([lo[k], lo[k2], hi[k2], hi[k]], [(s / t, 0), ((s + d) / t, 0), ((s + d) / t, zb / t), (s / t, za / t)], mat)
        s += d
    # top: strip between right[i] and left[i]
    R = list(range(0, n))
    Lft = [m - 1 - (end_seg - 1) - i for i in range(n)]   # index of left[i] in outline
    for i in range(n - 1):
        ids = [hi[R[i]], hi[R[i + 1]], hi[Lft[i + 1]], hi[Lft[i]]]
        b.planar_face(ids, mat, "z")
    # bullnose top fans
    e0 = n                                   # end cap vertices start
    fan = [hi[n - 1]] + [hi[e0 + k] for k in range(end_seg - 1)] + [hi[Lft[n - 1]]]
    b.planar_face(fan, mat, "z")
    s0 = n + (end_seg - 1) + n
    fan = [hi[Lft[0]]] + [hi[s0 + k] for k in range(end_seg - 1)] + [hi[R[0]]]
    b.planar_face(fan, mat, "z")


def build_walls(M, coll, colliders):
    b = MeshBuilder()
    for band in L.BANDS:
        for x0, x1 in L.open_runs(L.SEG_X0, L.SEG_X1, L.wall_gaps(band)):
            if x1 <= 0:
                line = wall_line(band, x0 + L.WALL_T / 2, x1 - L.WALL_T / 2)
                ribbon_wall(b, line, L.WALL_T, past_height, M["limestone"])
                ribbon_wall(b, line, L.WALL_T + 0.03, lambda x: 0.16, M["bronze"])     # bronze base band
            else:
                # future: the same pleated line broken into slats, reeded glass behind
                line = wall_line(band, x0, x1, step=0.06)
                slat, gap = 0.62, 0.16
                arc = [0.0]
                for k in range(1, len(line)):
                    arc.append(arc[-1] + math.dist(line[k], line[k - 1]))
                pos = 0.12
                while pos < arc[-1] - 0.2:
                    seg = [p for p, a in zip(line, arc) if pos <= a <= min(pos + slat, arc[-1] - 0.07)]
                    if len(seg) >= 3:
                        ribbon_wall(b, seg, 0.14, future_height, M["limestone"], end_seg=6)
                    pos += slat + gap
                back = [(x, y + 0.16) for x, y in line]
                for k in range(len(back) - 1):
                    (xa, ya), (xb, yb) = back[k], back[k + 1]
                    ha, hb = future_height(xa) - 0.35, future_height(xb) - 0.35
                    ids = [b.v((xa, ya, 0.15)), b.v((xb, yb, 0.15)), b.v((xb, yb, hb)), b.v((xa, ya, ha))]
                    b.face(ids, [(xa, 0.15), (xb, 0.15), (xb, hb), (xa, ha)], M["reeded"])
            y_front = band["y1"] - L.WALL_T - L.NICHE_DEPTH
            colliders.append(("COLLIDER_WALL_%s_%d" % (band["id"], len(colliders)),
                              ((x0 + x1) / 2, (y_front + band["y1"] + 0.05) / 2, 2.0),
                              (x1 - x0, band["y1"] + 0.05 - y_front, 4.0)))
    return b.build("OS_Gallery_Walls", coll, smooth_angle=50.0)


def superellipse(cx, cy, ax, ay, n=4.0, seg=40):
    pts = []
    for k in range(seg):
        a = math.tau * k / seg
        c, s = math.cos(a), math.sin(a)
        pts.append((cx + ax * math.copysign(abs(c) ** (2 / n), c), cy + ay * math.copysign(abs(s) ** (2 / n), s)))
    return pts


def prism(b, outline, z0, z1, side_mat, top_mat=None):
    """Vertical prism from a CCW outline; side faces outward, top facing up."""
    t = lib.tile_of(side_mat)
    lo = [b.v((x, y, z0)) for x, y in outline]
    hi = [b.v((x, y, z1)) for x, y in outline]
    s = 0.0
    for k in range(len(outline)):
        k2 = (k + 1) % len(outline)
        d = math.dist(outline[k], outline[k2])
        b.face([lo[k], lo[k2], hi[k2], hi[k]], [(s / t, z0 / t), ((s + d) / t, z0 / t), ((s + d) / t, z1 / t),
                                                (s / t, z1 / t)], side_mat)
        s += d
    if top_mat:
        b.planar_face(hi, top_mat, "z")


def build_plinths(M, coll, anchors_out, colliders):
    b = MeshBuilder()
    for band in L.BANDS:
        gaps = L.wall_gaps(band)
        for year in L.YEARS:
            x = L.x_of(year)
            if any(a - 0.01 <= x <= b_ + 0.01 for a, b_ in gaps):
                continue
            y = band["y1"] - L.WALL_T - 0.62
            outline = superellipse(x, y, 0.66, 0.36, n=4.0)
            prism(b, outline, 0.0, 0.92, M["travertine_plinth"])
            prism(b, superellipse(x, y, 0.69, 0.39, n=4.0), 0.92, 0.95, M["bronze"], M["bronze"])
            anchors_out.append((f"EXHIBIT_{band['id']}_{year}", (x, y, 0.95), math.pi / 2))
            colliders.append((f"COLLIDER_PLINTH_{band['id']}_{year}", (x, y, 0.5), (1.4, 0.8, 1.0)))
    return b.build("OS_Plinths", coll, smooth_angle=40.0)


# ------------------------------------------------------------------ courts and vegetation

def build_courts(M, coll, colliders):
    b = MeshBuilder()
    hedges = []
    for court in L.COURTS:
        y0, y1 = court["y0"] + 0.22, court["y1"] - 0.22
        for x0, x1 in L.open_runs(L.SEG_X0 + 0.25, L.SEG_X1 - 0.25, L.planter_gaps(court)):
            outline = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
            prism(b, outline, 0.0, 0.5, M["limestone"])
            inner = [(x0 + 0.18, y0 + 0.18), (x1 - 0.18, y0 + 0.18), (x1 - 0.18, y1 - 0.18), (x0 + 0.18, y1 - 0.18)]
            o = [b.v((x, y, 0.5)) for x, y in outline]
            i = [b.v((x, y, 0.5)) for x, y in inner]
            for k in range(4):
                k2 = (k + 1) % 4
                b.planar_face([o[k], o[k2], i[k2], i[k]], M["limestone"], "z")
            prism(b, list(reversed(inner)), 0.44, 0.5, M["limestone"])   # inner face of the coping
            m = [b.v((x, y, 0.47)) for x, y in inner]
            b.planar_face(m, M["moss"], "z")
            hedges.append((x0 + 0.3, x1 - 0.3, y0 + 0.3, y1 - 0.3, court["id"]))
            colliders.append((f"COLLIDER_PLANTER_{court['id']}_{len(colliders)}", ((x0 + x1) / 2, (y0 + y1) / 2, 0.5),
                              (x1 - x0, y1 - y0, 1.0)))
    planters = b.build("OS_Planters", coll, smooth_angle=None)

    # clipped evergreen mounds: implicit blobs polygonised per run (smooth, organic)
    hb_verts, hb_quads, off = [], [], 0
    rng = np.random.default_rng(907)
    for x0, x1, y0, y1, cid in hedges:
        blobs = []
        x = x0 + 0.5
        while x < x1 - 0.4:
            if all(math.hypot(x - cx, (y0 + y1) / 2 - cy) > 0.9 for cx, cy, *_ in L.COLUMNS):
                blobs.append((x, rng.uniform(y0 + 0.5, y1 - 0.5), rng.uniform(0.45, 0.8), rng.uniform(0.35, 0.7)))
            x += rng.uniform(0.7, 1.3)
        if not blobs:
            continue

        def field(P, blobs=blobs):
            d = np.full(P.shape[:-1], 1e3, np.float32)
            for bx, by, r, hz in blobs:
                q = np.sqrt(((P[..., 0] - bx) / r) ** 2 + ((P[..., 1] - by) / r) ** 2 + ((P[..., 2] - 0.45) / hz) ** 2)
                d = sdf.smin(d, (q - 1.0) * min(r, hz), 0.25)
            return np.maximum(d, 0.47 - P[..., 2])
        f, lo = sdf.sample(field, (x0 - 0.2, y0 - 0.2, 0.3), (x1 + 0.2, y1 + 0.2, 1.4), 0.09)
        v, q = sdf.surface_nets(f, lo, 0.09, relax=3)
        hb_verts.append(v)
        hb_quads.append(q + off)
        off += len(v)
    hv = np.concatenate(hb_verts)
    hq = np.concatenate(hb_quads)
    mesh = bpy.data.meshes.new("OS_Evergreens_Mesh")
    mesh.from_pydata(hv.tolist(), [], hq.tolist())
    mesh.validate()
    mesh.materials.append(M["hedge"])
    obj = bpy.data.objects.new("OS_Evergreens", mesh)
    coll.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    dec = obj.modifiers.new("Decimate", "DECIMATE")
    dec.ratio = min(1.0, 9000 / max(len(hq) * 2, 1))
    bpy.ops.object.modifier_apply(modifier=dec.name)
    mesh.shade_smooth()
    triplanar_uv(mesh, lib.tile_of(M["hedge"]))
    return [planters, obj]


# ------------------------------------------------------------------ perimeter, entrance, challenge portal

def open_intervals(x0, x1, gap):
    """[x0, x1] minus an optional (a, b) gap, as closed intervals."""
    if not gap:
        return [(x0, x1)]
    a, b = gap
    return [iv for iv in ((x0, a), (b, x1)) if iv[1] - iv[0] > 1e-3]


def split_polyline(pts, gap):
    """Cut a plan polyline where x enters the (a, b) gap; inserts interpolated end points."""
    if not gap:
        return [pts]
    a, b = gap
    runs, cur = [], []
    inside = lambda x: a < x < b  # noqa: E731
    for k, p in enumerate(pts):
        if k:
            q = pts[k - 1]
            for edge in (a, b):
                if (q[0] - edge) * (p[0] - edge) < 0:
                    u = (edge - q[0]) / (p[0] - q[0])
                    e = (edge, q[1] + (p[1] - q[1]) * u)
                    if cur:
                        cur.append(e)
                        runs.append(cur)
                        cur = []
                    else:
                        cur = [e]
        if not inside(p[0]):
            cur.append(p)
    if len(cur) > 1:
        runs.append(cur)
    return [r for r in runs if len(r) > 1]

def build_perimeter(M, coll, colliders, seams):
    b = MeshBuilder()
    t = L.WALL_T
    xl, xr = L.SEG_X0 - t / 2, L.SEG_X1 + t / 2
    ent = L.PATH_HALF + 0.55
    # front: two concave sweeps toward the monumental entrance
    for sgn in (-1, 1):
        pts = []
        for i in range(41):
            u = i / 40
            x = sgn * (ent + (abs(xl) - ent) * u)
            y = L.FRONT_Y - 0.9 * math.sin(math.pi * u) ** 1.2 * (1 - u) - 0.0
            pts.append((x, y))
        if sgn < 0:
            pts.reverse()
        gap = (L.DOOR_ANNEX["x"] - L.LINK_HALF, L.DOOR_ANNEX["x"] + L.LINK_HALF) if sgn < 0 else None
        for run in split_polyline(pts, gap):
            sweep_wall(b, run, TOP_H, t, M["limestone"], cap_r=0.0 if gap else None)
        x_lo, x_hi = sorted((sgn * ent, xl if sgn < 0 else xr))
        for k, (a, c) in enumerate(open_intervals(x_lo, x_hi, gap)):
            colliders.append((f"COLLIDER_FRONT_{'W' if sgn < 0 else 'E'}{k if gap else ''}", ((a + c) / 2, L.FRONT_Y - 0.3, 2.0),
                              (c - a, 1.2, 4.0)))
    # back wall with the arched challenge entrance on the spine
    half, spring, rise = 1.75, 3.2, 1.6
    ch1_gap = (L.CH1_ANNEX["x"] - L.LINK_HALF, L.CH1_ANNEX["x"] + L.LINK_HALF)
    for x0, x1 in open_intervals(xl, -half, ch1_gap) + [(half, xr)]:
        pts = [(x0, L.BACK_Y), (x1, L.BACK_Y)]
        sweep_wall(b, pts, TOP_H, t, M["limestone"], cap_r=0.0)
        colliders.append((f"COLLIDER_BACK_{len(colliders)}", ((x0 + x1) / 2, L.BACK_Y, 2.0), (x1 - x0, t + 0.2, 4.0)))
    # lintel with elliptical intrados
    n = 24
    xs = [-half + 2 * half * i / n for i in range(n + 1)]
    zb = [spring + rise * math.sqrt(max(0.0, 1 - (x / half) ** 2)) for x in xs]
    yf, yb = L.BACK_Y - t / 2, L.BACK_Y + t / 2
    tl = lib.tile_of(M["limestone"])
    for i in range(n):
        xa, xb_ = xs[i], xs[i + 1]
        za, zb_ = zb[i], zb[i + 1]
        f = [b.v((xa, yf, za)), b.v((xb_, yf, zb_)), b.v((xb_, yf, TOP_H)), b.v((xa, yf, TOP_H))]
        b.planar_face(f, M["limestone"], "y")
        k = [b.v((xb_, yb, zb_)), b.v((xa, yb, za)), b.v((xa, yb, TOP_H)), b.v((xb_, yb, TOP_H))]
        b.planar_face(k, M["limestone"], "y")
        s = [b.v((xa, yb, za)), b.v((xb_, yb, zb_)), b.v((xb_, yf, zb_)), b.v((xa, yf, za))]
        b.face(s, [(xa / tl, 0), (xb_ / tl, 0), (xb_ / tl, t / tl), (xa / tl, t / tl)], M["bronze"])
    # jambs in bronze
    for sx in (-1, 1):
        x = sx * (half - 0.012)
        ids = [b.v((x, yb, 0.0)), b.v((x, yf, 0.0)), b.v((x, yf, spring)), b.v((x, yb, spring))]
        if sx < 0:
            ids = [ids[1], ids[0], ids[3], ids[2]]
        b.face(ids, [(0, 0), (t, 0), (t, spring), (0, spring)], M["bronze"])
    perim = b.build("OS_Perimeter", coll, smooth_angle=40.0)

    # challenge veil (separate, addressable)
    vb = MeshBuilder()
    pts = [(-half, 0.0)] + [(x, z) for x, z in zip(xs, zb)] + [(half, 0.0)]
    ids = [vb.v((x, L.BACK_Y + 0.02, z)) for x, z in reversed(pts)]
    vb.planar_face(ids, M["veil"], "y")
    veil = vb.build("CHALLENGE_VEIL_ch2", coll, smooth_angle=None)

    # side seams: temporary closures where the neighbouring segments will attach
    for name, x in (("SEAM_WEST", xl), ("SEAM_EAST", xr)):
        sb = MeshBuilder()
        pts = [(x, L.FRONT_Y), (x, L.BACK_Y)] if name == "SEAM_EAST" else [(x, L.BACK_Y), (x, L.FRONT_Y)]
        sweep_wall(sb, pts, TOP_H, t, M["limestone"], cap_r=0.0)
        seams.append(sb.build(name, coll, smooth_angle=None))
        colliders.append((f"COLLIDER_{name}", (x, (L.FRONT_Y + L.BACK_Y) / 2, 2.0), (t + 0.2, L.BACK_Y - L.FRONT_Y, 4.0)))
    return [perim, veil]


# ------------------------------------------------------------------ annexes: door of the past, ch1 chamber, guide

def room_walls(b, x0, x1, y0, y1, h, mat, colliders, name, openings, t=None, skip=()):
    """Four walls around [x0,x1]x[y0,y1] (inner faces); openings = {side: (a, b, top)} on 'y0'/'y1'/'x0'/'x1'."""
    t = t or L.WALL_T
    def run(side, a0, a1, fixed, along_x):
        if side in skip:
            return
        gap = openings.get(side)
        for p0, p1 in open_intervals(a0, a1, gap[:2] if gap else None):
            c = ((p0 + p1) / 2, fixed) if along_x else (fixed, (p0 + p1) / 2)
            size = (p1 - p0, t, h) if along_x else (t, p1 - p0, h)
            box(b, (c[0], c[1], h / 2), size, mat)
            colliders.append((f"COLLIDER_{name}_{side}_{len(colliders)}", (c[0], c[1], h / 2), size))
        if gap and gap[2] < h:                                          # lintel over the opening
            a, c_, top = gap
            cc = ((a + c_) / 2, fixed) if along_x else (fixed, (a + c_) / 2)
            box(b, (cc[0], cc[1], (top + h) / 2), ((c_ - a), t, h - top) if along_x else (t, (c_ - a), h - top), mat)
    run("y0", x0 - t, x1 + t, y0 - t / 2 if y0 < y1 else y0 + t / 2, True)
    run("y1", x0 - t, x1 + t, y1 + t / 2 if y1 > y0 else y1 - t / 2, True)
    lo, hi = sorted((y0, y1))
    run("x0", lo, hi, x0 - t / 2, False)
    run("x1", lo, hi, x1 + t / 2, False)


def slab(b, x0, x1, y0, y1, z, thick, mat):
    lo, hi = sorted((y0, y1))
    box(b, ((x0 + x1) / 2, (lo + hi) / 2, z), (x1 - x0, hi - lo, thick), mat)


def roof_oculus(b, x0, x1, y0, y1, z, thick, mat, sky, ow, od):
    """Roof slab with a central rectangular oculus (natural light, matching the membrane apertures)."""
    lo, hi = sorted((y0, y1))
    cx, cy = (x0 + x1) / 2, (lo + hi) / 2
    ox0, ox1, oy0, oy1 = cx - ow / 2, cx + ow / 2, cy - od / 2, cy + od / 2
    for a, c_, d, e in ((x0, x1, lo, oy0), (x0, x1, oy1, hi), (x0, ox0, oy0, oy1), (ox1, x1, oy0, oy1)):
        slab(b, a, c_, d, e, z, thick, mat)
    top = z + thick / 2 + 0.25
    ids = [b.v((ox0, oy0, top)), b.v((ox0, oy1, top)), b.v((ox1, oy1, top)), b.v((ox1, oy0, top))]
    b.planar_face(ids, sky, "z")                                         # diffuser faces down


def dashed(b, x, y0, y1, mat, dash=0.45, gap=0.3, w=0.07):
    lo, hi = sorted((y0, y1))
    y = lo + 0.15
    while y < hi - 0.15:
        strip(b, x, y, x, min(y + dash, hi - 0.15), w, mat, z=0.012)
        y += dash + gap


def build_annexes(M, coll, colliders):
    """Door of the past (below D1) and Museum breach chamber (above D3): physically separate from every layer."""
    b = MeshBuilder()
    D, C, t, LH = L.DOOR_ANNEX, L.CH1_ANNEX, L.WALL_T, L.LINK_HALF
    dx = D["x"]
    # --- door link (ink dashed) and pavilion
    slab(b, dx - LH - t, dx + LH + t, D["link_y0"] + 0.25, D["link_y1"], -0.03, 0.06, M["travertine"])
    for sx in (-1, 1):
        x = dx + sx * (LH + t / 2)
        c_, sz = (x, (D["link_y0"] + D["link_y1"]) / 2, 1.7), (t, D["link_y0"] - D["link_y1"] + 0.2, 3.4)
        box(b, c_, sz, M["limestone"])
        colliders.append((f"COLLIDER_LINK_DOOR_{'W' if sx < 0 else 'E'}", c_, sz))
    roof_oculus(b, dx - LH - t, dx + LH + t, D["link_y0"] + 0.2, D["link_y1"], 3.4 + 0.12, 0.24, M["limestone"], M["sky"], 0.7, 1.8)
    dashed(b, dx, D["link_y0"] + 0.3, D["link_y1"], M["ink"])
    aw = D["ante_w"] / 2
    slab(b, dx - aw - t, dx + aw + t, D["link_y1"], D["ante_y1"] - t, -0.03, 0.06, M["travertine"])
    room_walls(b, dx - aw, dx + aw, D["link_y1"], D["ante_y1"], D["h"], M["limestone"], colliders, "DOOR_ANTE",
               {"y0": (dx - LH, dx + LH, 3.4), "y1": (dx - D["door_half"], dx + D["door_half"], D["door_h"])})
    roof_oculus(b, dx - aw - t, dx + aw + t, D["link_y1"] + t, D["ante_y1"] - t, D["h"] + 0.12, 0.24, M["limestone"], M["sky"], 1.8, 1.3)
    dashed(b, dx, D["link_y1"], D["ante_y1"] + 0.6, M["ink"])
    bw = D["beyond_w"] / 2
    slab(b, dx - bw - t, dx + bw + t, D["ante_y1"], D["beyond_y1"] - t, -0.03, 0.06, M["dark"])
    room_walls(b, dx - bw, dx + bw, D["ante_y1"] - t, D["beyond_y1"], D["h"] - 0.6, M["limestone"], colliders, "DOOR_BEYOND",
               {}, skip=("y0",))
    roof_oculus(b, dx - bw - t, dx + bw + t, D["ante_y1"], D["beyond_y1"] - t, D["h"] - 0.6 + 0.12, 0.24, M["limestone"], M["sky"], 1.0, 0.7)
    for sx in (-1, 1):                                                   # bronze door frame
        box(b, (dx + sx * (D["door_half"] + 0.05), D["ante_y1"] + t / 2 + 0.02, D["door_h"] / 2), (0.1, 0.06, D["door_h"]), M["bronze"])
    box(b, (dx, D["ante_y1"] + t / 2 + 0.02, D["door_h"] + 0.05), (2 * D["door_half"] + 0.2, 0.06, 0.1), M["bronze"])
    # --- ch1 link (amber dashed) and portal chamber
    cx = C["x"]
    slab(b, cx - LH - t, cx + LH + t, C["link_y0"] - 0.2, C["link_y1"], -0.03, 0.06, M["travertine"])
    for sx in (-1, 1):
        c_, sz = (cx + sx * (LH + t / 2), (C["link_y0"] + C["link_y1"]) / 2, 1.8), (t, C["link"] + 0.2, 3.6)
        box(b, c_, sz, M["limestone"])
        colliders.append((f"COLLIDER_LINK_CH1_{'W' if sx < 0 else 'E'}", c_, sz))
    roof_oculus(b, cx - LH - t, cx + LH + t, C["link_y0"] - 0.2, C["link_y1"], 3.6 + 0.12, 0.24, M["limestone"], M["sky"], 0.7, 1.8)
    dashed(b, cx, C["link_y0"] - 0.3, C["link_y1"], M["copper"])
    rw = C["room_w"] / 2
    slab(b, cx - rw - t, cx + rw + t, C["link_y1"], C["room_y1"] + t, -0.03, 0.06, M["travertine"])
    room_walls(b, cx - rw, cx + rw, C["link_y1"], C["room_y1"], C["h"], M["limestone"], colliders, "CH1_ROOM",
               {"y0": (cx - LH, cx + LH, 3.6)})
    roof_oculus(b, cx - rw - t, cx + rw + t, C["link_y1"] - t, C["room_y1"] + t, C["h"] + 0.12, 0.24, M["limestone"], M["sky"], 2.2, 1.6)
    dashed(b, cx, C["link_y1"], C["room_y1"] - 1.2, M["copper"])
    ph, py = C["portal_half"], C["room_y1"] - 0.08
    for sx in (-1, 1):                                                   # copper portal frame on the far wall
        box(b, (cx + sx * (ph + 0.09), py, C["portal_h"] / 2), (0.18, 0.16, C["portal_h"]), M["copper"])
    box(b, (cx, py, C["portal_h"] + 0.09), (2 * ph + 0.36, 0.16, 0.18), M["copper"])
    annex = b.build("OS_Annexes", coll, smooth_angle=None)

    vb = MeshBuilder()
    ids = [vb.v((cx + ph, py - 0.02, 0.0)), vb.v((cx - ph, py - 0.02, 0.0)), vb.v((cx - ph, py - 0.02, C["portal_h"])),
           vb.v((cx + ph, py - 0.02, C["portal_h"]))]
    vb.planar_face(ids, M["veil_amber"], "y")
    veil1 = vb.build("CHALLENGE_VEIL_ch1", coll, smooth_angle=None)

    leaves = []                                                          # hinged leaves: origin at the hinge
    for name, sx in (("DOOR_PAST_LEAF_L", -1), ("DOOR_PAST_LEAF_R", 1)):
        lb = MeshBuilder()
        w = D["door_half"] - 0.02
        box(lb, (-sx * w / 2, 0.0, D["door_h"] / 2 - 0.01), (w, 0.08, D["door_h"] - 0.04), M["ink"])
        box(lb, (-sx * (w - 0.12), -0.06, 1.15), (0.05, 0.05, 0.5), M["bronze"])      # pull
        o = lb.build(name, coll, smooth_angle=None)
        o.location = (dx + sx * D["door_half"], D["ante_y1"] + t / 2 - 0.1, 0.0)
        leaves.append(o)
    colliders.append(("COLLIDER_DOOR_PAST", (dx, D["ante_y1"], D["door_h"] / 2), (2 * D["door_half"], 0.5, D["door_h"])))
    gx, gy = L.GUIDE_SPOT
    colliders.append(("COLLIDER_GUIDE", (gx, gy, 0.9), (0.7, 0.7, 1.8)))
    return [annex], veil1, leaves


# ------------------------------------------------------------------ 2026 installation, inlays, skylights

def build_installation(M, coll, colliders):
    ix, iy = L.INSTALLATION_2026
    R, zc = 2.75, 2.0
    th0 = math.asin(max(-1.0, (-0.25 - zc) / R))
    pts = []
    n = 96
    for i in range(n + 1):
        th = th0 + (math.pi - 2 * th0) * i / n
        pts.append((ix + R * math.cos(th), iy, zc + R * math.sin(th)))
    b = MeshBuilder()
    lib.tube("ring", pts, lambda s, a: 0.17 * (1 + 0.32 * math.cos(2 * a + s * math.tau)), M["bronze"], coll,
             sides=18, caps=True, builder=b)
    t1 = math.asin((-0.2 - zc) / 2.42)
    pts2 = [(ix + 2.42 * math.cos(t1 + (math.pi - 2 * t1) * i / 72), iy,
             zc + 2.42 * math.sin(t1 + (math.pi - 2 * t1) * i / 72)) for i in range(73)]
    lib.tube("inner", pts2, lambda s, a: 0.035, M["gold"], coll, sides=8, caps=True, builder=b)
    foot = math.sqrt(R * R - zc * zc)
    for sx in (-1, 1):
        colliders.append((f"COLLIDER_RING_{'W' if sx < 0 else 'E'}", (ix + sx * (foot + 0.1), iy, 0.8), (0.6, 0.6, 1.6)))
    return b.build("OS_Installation_2026", coll, smooth_angle=50.0)


def disc(b, cx, cy, r, mat, z=0.004, seg=20):
    ids = [b.v((cx + r * math.cos(math.tau * k / seg), cy + r * math.sin(math.tau * k / seg), z)) for k in range(seg)]
    b.planar_face(ids, mat, "z")


def annulus(b, cx, cy, r0, r1, mat, z=0.004, seg=48):
    for k in range(seg):
        a0, a1 = math.tau * k / seg, math.tau * (k + 1) / seg
        ids = [b.v((cx + r0 * math.cos(a0), cy + r0 * math.sin(a0), z)), b.v((cx + r1 * math.cos(a0), cy + r1 * math.sin(a0), z)),
               b.v((cx + r1 * math.cos(a1), cy + r1 * math.sin(a1), z)), b.v((cx + r0 * math.cos(a1), cy + r0 * math.sin(a1), z))]
        b.planar_face(ids, mat, "z")


def strip(b, x0, y0, x1, y1, w, mat, z=0.004):
    dx, dy = x1 - x0, y1 - y0
    ln = math.hypot(dx, dy)
    nx, ny = -dy / ln * w / 2, dx / ln * w / 2
    ids = [b.v((x0 - nx, y0 - ny, z)), b.v((x1 - nx, y1 - ny, z)), b.v((x1 + nx, y1 + ny, z)), b.v((x0 + nx, y0 + ny, z))]
    b.planar_face(ids, mat, "z")


def build_inlays(M, coll, nav_points):
    b = MeshBuilder()
    for sx in (-1, 1):
        strip(b, sx * L.PATH_HALF, L.FRONT_Y, sx * L.PATH_HALF, L.BACK_Y, 0.07, M["bronze"])
    for band in L.BANDS:
        y = band["y0"] + 3.0
        strip(b, L.SEG_X0 + 0.1, y, -L.PATH_HALF - 0.25, y, 0.06, M["bronze"])          # past: solid line
        x = L.PATH_HALF + 0.25
        while x < L.SEG_X1 - 0.1:                                                            # future: dashed line
            strip(b, x, y, min(x + 0.9, L.SEG_X1 - 0.1), y, 0.06, M["bronze"])
            x += 1.4
        for year in L.YEARS:
            xx = L.x_of(year)
            if abs(xx) < L.PATH_HALF:
                continue
            if year < L.YEAR_NOW:
                disc(b, xx, y, 0.15, M["bronze"], z=0.006)
            else:
                annulus(b, xx, y, 0.11, 0.17, M["gold"], z=0.006, seg=24)
            nav_points.append((f"NAV_{band['id']}_{year}", (xx, y - 1.4, 0.0)))
    ix, iy = L.INSTALLATION_2026
    annulus(b, ix, iy, 3.5, 3.58, M["bronze"])
    annulus(b, ix, iy, 3.8, 3.84, M["gold"])
    for p in L.PASSAGES:
        for yy in (p["y0"], p["y1"]):
            strip(b, p["x"] - L.PASSAGE_HALF, yy, p["x"] + L.PASSAGE_HALF, yy, 0.12, M["bronze"])
        for sx in (-1, 1):
            strip(b, p["x"] + sx * L.PASSAGE_HALF, p["y0"], p["x"] + sx * L.PASSAGE_HALF, p["y1"], 0.05, M["bronze"])
    return b.build("OS_Inlays", coll, smooth_angle=None)


def build_skylights(M, coll):
    b = MeshBuilder()
    for cx, cy, r, lobes, seed in L.SKYLIGHTS:
        R = r * 1.9
        top = max(L.ceiling_height(cx + R * math.cos(a), cy + R * math.sin(a)) for a in np.linspace(0, math.tau, 24))
        top = max(top, L.ceiling_height(cx, cy)) + structure.MEMBRANE_T + 0.05
        seg = 36
        ids = [b.v((cx + R * math.cos(-math.tau * k / seg), cy + R * math.sin(-math.tau * k / seg), top)) for k in range(seg)]
        b.planar_face(ids, M["sky"], "z")      # clockwise from above: faces down into the museum
    return b.build("OS_Skylight_Diffusers", coll, smooth_angle=None)


def build_column_collars(M, coll, colliders):
    b = MeshBuilder()
    for i, (cx, cy, *_r) in enumerate(L.COLUMNS):
        in_court = any(c["y0"] <= cy <= c["y1"] for c in L.COURTS)
        z = 0.47 if in_court else 0.0
        annulus(b, cx, cy, 0.58, 0.86, M["bronze"], z=z + 0.012, seg=40)
        annulus(b, cx, cy, 0.86, 0.9, M["satin"], z=z + 0.006, seg=40)
        if not in_court:
            colliders.append((f"COLLIDER_COLUMN_{i + 1:02d}", (cx, cy, 1.5), (1.3, 1.3, 3.0)))
    return b.build("OS_Column_Collars", coll, smooth_angle=None)


# ------------------------------------------------------------------ floor AO bake

def bake_floor_ao(floor, path, res=(1024, 1536), samples=96):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.device = "CPU"
    if scene.world is None:
        scene.world = bpy.data.worlds.new("World")
    scene.world.light_settings.distance = 2.2
    img = bpy.data.images.new("OS_Floor_AO", width=res[0], height=res[1], alpha=False, float_buffer=False)
    img.colorspace_settings.name = "Non-Color"
    for m in floor.data.materials:
        nt = m.node_tree
        node = nt.nodes.new("ShaderNodeTexImage")
        node.image = img
        node.name = "AO_BAKE_TARGET"
        nt.nodes.active = node
        for n in nt.nodes:
            n.select = False
        node.select = True
    floor.data.uv_layers.active = floor.data.uv_layers["Lightmap"]
    bpy.ops.object.select_all(action="DESELECT")
    floor.select_set(True)
    bpy.context.view_layer.objects.active = floor
    scene.render.bake.margin = 4
    bpy.ops.object.bake(type="AO")
    # soften so it reads as contact shadow, not soot; store in R (glTF occlusion channel)
    px = np.empty(res[0] * res[1] * 4, np.float32)
    img.pixels.foreach_get(px)
    px = px.reshape(-1, 4)
    ao = 0.35 + 0.65 * px[:, 0]
    px[:, 0] = px[:, 1] = px[:, 2] = ao
    img.pixels.foreach_set(px.ravel())
    img.filepath_raw = path
    img.file_format = "JPEG"
    img.save(filepath=path, quality=90)
    floor.data.uv_layers.active = floor.data.uv_layers["UVMap"]
    return img


def gltf_output_group():
    ng = bpy.data.node_groups.get("glTF Material Output")
    if ng is None:
        ng = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
        ng.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
    return ng


def wire_occlusion(floor, img):
    ng = gltf_output_group()
    for m in floor.data.materials:
        nt = m.node_tree
        tex = nt.nodes.get("AO_BAKE_TARGET")
        tex.image = img
        uvn = nt.nodes.new("ShaderNodeUVMap")
        uvn.uv_map = "Lightmap"
        nt.links.new(uvn.outputs["UV"], tex.inputs["Vector"])
        sep = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(tex.outputs["Color"], sep.inputs["Color"])
        g = nt.nodes.new("ShaderNodeGroup")
        g.node_tree = ng
        nt.links.new(sep.outputs[0], g.inputs["Occlusion"])
        # base textures explicitly on UV0
        for n in nt.nodes:
            if n.type == "TEX_IMAGE" and n is not tex and not n.inputs["Vector"].is_linked:
                u0 = nt.nodes.new("ShaderNodeUVMap")
                u0.uv_map = "UVMap"
                nt.links.new(u0.outputs["UV"], n.inputs["Vector"])


# ------------------------------------------------------------------ collision export

def build_colliders(colliders, coll):
    objs = []
    for name, c, s in colliders:
        b = MeshBuilder()
        box(b, c, s, None)
        objs.append(b.build(name, coll, smooth_angle=None))
    # walkable floor regions as flat quads (runtime navigation surface)
    walk = walkable_rects()
    for rid, (x0, x1, y0, y1) in walk.items():
        b = MeshBuilder()
        ids = [b.v((x0, y0, 0.0)), b.v((x1, y0, 0.0)), b.v((x1, y1, 0.0)), b.v((x0, y1, 0.0))]
        b.face(ids, [(0, 0)] * 4, None)
        objs.append(b.build(f"WALKABLE_{rid}", coll, smooth_angle=None))
    return objs


def walkable_rects():
    """Axis-aligned walkable rectangles (Blender XY), mirroring the HTML's walk() regions."""
    r = {}
    m = 0.35   # clearance from walls
    r["FOYER"] = (L.SEG_X0 + m, L.SEG_X1 - m, L.FRONT_Y + m, L.BANDS[0]["y0"])
    for band in L.BANDS:
        r[band["id"]] = (L.SEG_X0 + m, L.SEG_X1 - m, band["y0"], band["y1"] - L.WALL_T - L.NICHE_DEPTH - 0.1)
    r["PATH"] = (-L.PATH_HALF, L.PATH_HALF, L.FRONT_Y + m, L.BACK_Y - m)
    for p in L.PASSAGES:
        r[p["id"]] = (p["x"] - L.PASSAGE_HALF + 0.1, p["x"] + L.PASSAGE_HALF - 0.1,
                      p["y0"] - L.WALL_T - L.NICHE_DEPTH - 0.2, p["y1"])
    r["APRON"] = (L.SEG_X0 + m, L.SEG_X1 - m, L.BANDS[-1]["y1"], L.BACK_Y - m)
    D, C, LH = L.DOOR_ANNEX, L.CH1_ANNEX, L.LINK_HALF
    r["LINK_DOOR"] = (D["x"] - LH + m, D["x"] + LH - m, D["link_y1"] - m - 0.1, L.FRONT_Y + m + 0.05)
    r["DOOR_ANTE"] = (D["x"] - D["ante_w"] / 2 + m, D["x"] + D["ante_w"] / 2 - m, D["ante_y1"] + m, D["link_y1"] - m)
    r["DOOR_GATE"] = (D["x"] - D["door_half"], D["x"] + D["door_half"], D["ante_y1"] - 0.5, D["ante_y1"] + m + 0.05)
    r["DOOR_BEYOND"] = (D["x"] - D["beyond_w"] / 2 + m, D["x"] + D["beyond_w"] / 2 - m, D["beyond_y1"] + m,
                        D["ante_y1"] - 0.4)
    r["LINK_CH1"] = (C["x"] - LH + m, C["x"] + LH - m, L.BACK_Y - m - 0.05, C["link_y1"] + m)
    r["CH1_ROOM"] = (C["x"] - C["room_w"] / 2 + m, C["x"] + C["room_w"] / 2 - m, C["link_y1"] + 0.1, C["room_y1"] - m)
    return r


# ------------------------------------------------------------------ main

def main():
    lib.reset_scene()
    M = make_materials()
    root = lib.collection("OpenSpace_Segment")
    anchors_c = lib.collection("OpenSpace_Anchors")
    col_c = lib.collection("OpenSpace_Collision")
    colliders, seams, nav_points, exhibit_anchors = [], [], [], []

    parts = [build_structure(M, root), build_floor(M, root), build_walls(M, root, colliders),
             build_plinths(M, root, exhibit_anchors, colliders)]
    parts += build_courts(M, root, colliders)
    parts += build_perimeter(M, root, colliders, seams)
    annex_parts, veil1, leaves = build_annexes(M, root, colliders)
    parts += annex_parts
    parts += [build_installation(M, root, colliders), build_inlays(M, root, nav_points),
              build_skylights(M, root), build_column_collars(M, root, colliders)]
    floor = parts[1]
    veil = next(o for o in parts if o.name == "CHALLENGE_VEIL_ch2")
    install = next(o for o in parts if o.name == "OS_Installation_2026")
    struct_obj = parts[0]
    skylights = next(o for o in parts if o.name == "OS_Skylight_Diffusers")

    if BAKE:
        ao = bake_floor_ao(floor, os.path.join(TEX, "T_os_floor_ao.jpg"))
        img = bpy.data.images.load(os.path.join(TEX, "T_os_floor_ao.jpg"), check_existing=False)
        img.colorspace_settings.name = "Non-Color"
        wire_occlusion(floor, img)
        bpy.data.images.remove(ao)

    tri = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in parts + seams + [veil1] + leaves}
    print("TRI_BUDGET", json.dumps(tri), "total", sum(tri.values()))

    static = [o for o in parts if o not in (veil, install, struct_obj, floor, skylights)]
    arch = lib.join_into("OpenSpace_Architecture", static)

    # anchors
    A = []
    ix, iy = L.INSTALLATION_2026
    A.append(("NAV_OPEN_SPACE_ENTRY", (0.0, L.FRONT_Y + 1.2, 0.0), math.pi / 2))
    A.append(("SPAWN_AVATAR", (0.0, L.FRONT_Y + 2.2, 0.0), math.pi / 2))
    A.append(("INSTALLATION_2026", (ix, iy, 0.0), math.pi / 2))
    A.append(("CAM_OS_EYE", (0.0, L.FRONT_Y + 1.0, 1.65), None))
    A.append(("CAM_OS_EYE_TARGET", (0.0, L.FRONT_Y + 12.0, 2.6), None))
    A.append(("CAM_OS_THIRD", (0.0, L.FRONT_Y - 1.2, 2.5), None))
    A.append(("CAM_OS_THIRD_TARGET", (0.0, L.FRONT_Y + 6.0, 1.3), None))
    A.append(("CHALLENGE_ENTRANCE_ch2", (0.0, L.BACK_Y - 1.0, 0.0), math.pi / 2))
    D, C = L.DOOR_ANNEX, L.CH1_ANNEX
    A.append(("CHALLENGE_ENTRANCE_ch1", (C["x"], C["room_y1"] - 1.3, 0.0), math.pi / 2))
    A.append(("CHALLENGE_LINK_ch1", (C["x"], (C["link_y0"] + C["link_y1"]) / 2, 0.0), math.pi / 2))
    A.append(("DOOR_PAST", (D["x"], D["ante_y1"] + 0.95, 0.0), -math.pi / 2))
    A.append(("DOOR_PAST_LINK", (D["x"], (D["link_y0"] + D["link_y1"]) / 2, 0.0), -math.pi / 2))
    A.append(("DOOR_PAST_BEYOND", (D["x"], (D["ante_y1"] + D["beyond_y1"]) / 2 - 0.1, 0.0), -math.pi / 2))
    A.append(("GUIDE_SPOT", (L.GUIDE_SPOT[0], L.GUIDE_SPOT[1], 0.0), math.pi))
    for p in L.PASSAGES:
        A.append((f"PASSAGE_{p['id']}_A", (p["x"], p["y0"] - 0.8, 0.0), math.pi / 2))
        A.append((f"PASSAGE_{p['id']}_B", (p["x"], p["y1"] + 0.8, 0.0), math.pi / 2))
    for band in L.BANDS:
        A.append((f"DOMAIN_{band['id']}_PATH", (0.0, band["y0"] + 3.0, 0.0), 0.0))
    A.append(("SEGMENT_SEAM_WEST", (L.SEG_X0, (L.FRONT_Y + L.BACK_Y) / 2, 0.0), math.pi))
    A.append(("SEGMENT_SEAM_EAST", (L.SEG_X1, (L.FRONT_Y + L.BACK_Y) / 2, 0.0), 0.0))
    for i, (cx, cy, *_r) in enumerate(L.COLUMNS):
        A.append((f"COLUMN_{i + 1:02d}", (cx, cy, 0.0), None))
    A += exhibit_anchors
    A += [(n, p, None) for n, p in nav_points]
    anchor_objs = [lib.anchor(n, p, anchors_c, yaw) for n, p, yaw in A]

    collider_objs = build_colliders(colliders, col_c)

    # nav/collision metadata (runtime coordinates, module-local; see placement proposal)
    walk = walkable_rects()

    def rect_rt(x0, x1, y0, y1):
        return dict(x=[round(x0, 3), round(x1, 3)], z=[round(-y1, 3), round(-y0, 3)])
    nav = dict(
        id=ASSET_ID, version=VERSION, units="meters", frame="module-local runtime (x, y-up, z); Blender (x,y,z)->(x,z,-y)",
        layoutSource="~/Downloads/Open-Space-walkable-layout.html (CONFIG translated in blender/scripts/openspace/layout.py)",
        chronology=dict(axis="+x", yearNow=L.YEAR_NOW, metersPerYear=L.M_PER_YEAR, xOfYear="(year-2026)*metersPerYear",
                        segmentYears=list(L.SEGMENT_YEARS), past="x<0 real", future="x>0 imagined"),
        domains=[dict(id=b_["id"], proposedName=b_["name"], proposedThemes=b_["themes"],
                      z=[round(-b_["y1"], 3), round(-b_["y0"], 3)]) for b_ in L.BANDS],
        walkable={k: rect_rt(*v) for k, v in walk.items()},
        walkableRule="A point is walkable if a disc of the avatar radius (0.3 m) fits inside the union of walkable rects "
                     "and intersects no collider box.",
        colliders=[dict(name=n, center=runtime(c), size=[round(s[0], 3), round(s[2], 3), round(s[1], 3)])
                   for n, c, s in colliders],
        passages=[dict(id=p["id"], year=p["year"], x=round(p["x"], 3), z=[round(-p["y1"], 3), round(-p["y0"], 3)])
                  for p in L.PASSAGES],
        anchors={n: runtime(p) for n, p, _ in A},
        addressableNodes=dict(CHALLENGE_VEIL_ch2="Hide when the chapter module is available.",
                              CHALLENGE_VEIL_ch1="Museum breach portal veil; hide/animate when its experience is mounted.",
                              DOOR_PAST_LEAF_L="Door of the past, left leaf; origin = hinge; rotate about +Y to open.",
                              DOOR_PAST_LEAF_R="Door of the past, right leaf; origin = hinge; rotate about -Y to open.",
                              SEAM_WEST="Hide when the adjacent western segment is loaded.",
                              SEAM_EAST="Hide when the adjacent eastern segment is loaded.",
                              OS_Installation_2026="2026 transition ring (bronze); may be animated/lit at runtime.",
                              OS_Structure="Membrane + branching columns + apertures (single implicit surface)."),
        gates=dict(COLLIDER_DOOR_PAST="Present while the door of the past is locked; remove when the Museum breach "
                                         "completion is verified."),
        proposedWorldPlacement=dict(position=[0.0, 0.0, -17.0], rotationY=0.0,
                                    note="PROPOSAL ONLY. Entrance meets the Hall's collection portal (PORTAL_collection_OUTER "
                                         "runtime z=-16.4). Overlaps the radial gallery-02/03 footprints; acceptable only "
                                         "while one destination loads at a time. CODEX decides."),
    )
    os.makedirs(MODEL_DIR, exist_ok=True)
    with open(os.path.join(MODEL_DIR, f"{ASSET_ID}.nav.json"), "w") as f:
        json.dump(nav, f, indent=1)

    os.makedirs(os.path.dirname(BLEND), exist_ok=True)
    bpy.ops.file.make_paths_relative()
    bpy.ops.wm.save_as_mainfile(filepath=BLEND, compress=True)

    visual = [arch, floor, struct_obj, skylights, install, veil, veil1] + leaves + seams + anchor_objs
    size = lib.export_glb(visual, os.path.join(MODEL_DIR, f"{ASSET_ID}.glb"))
    print("EXPORT", ASSET_ID, size)
    # collision proxies: geometry only
    bpy.ops.object.select_all(action="DESELECT")
    for o in collider_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = collider_objs[0]
    bpy.ops.export_scene.gltf(filepath=os.path.join(MODEL_DIR, f"{ASSET_ID}.collision.glb"), export_format="GLB",
                              use_selection=True, export_yup=True, export_apply=True, export_materials="NONE",
                              export_texcoords=False, export_normals=False, export_animations=False)
    print("EXPORT_COLLISION", os.path.getsize(os.path.join(MODEL_DIR, f"{ASSET_ID}.collision.glb")))


if __name__ == "__main__":
    main()
