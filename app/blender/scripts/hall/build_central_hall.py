"""HUMANITY 2046 — Central Hall "The Memory of Tomorrow" (CL-001).

Reproducible build:
    /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup \
        --python app/blender/scripts/hall/build_central_hall.py

Outputs (paths relative to app/):
    blender/textures/*.jpg                         procedural textures (regenerated)
    blender/scenes/central-hall.blend              editable source scene
    public/models/architecture/central-hall.glb    runtime module (replaces legacy hall)

Compatibility with the existing runtime (Contract v1/v2):
    * Same world origin and footprint (outer radius <= 15.9 m) as the legacy hall.
    * Same seven portal axes: galleries 0/55/145/205/325 deg, collection 90 deg (+Y Blender,
      -Z runtime), forum 270 deg.  Gallery/walk/forum module transforms are unchanged.
    * Legacy anchor names NAV_CENTRAL_HALL, CAM_ENTRY, CAM_TIMELINE, HOTSPOT_TIMELINE kept.
    * Timeline helix constants are mirrored in app/src/museum/KineticSculptures.tsx (HELIX).
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import lib  # noqa: E402
import textures  # noqa: E402

APP = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
TEX = os.path.join(APP, "blender", "textures")
BLEND = os.path.join(APP, "blender", "scenes", "central-hall.blend")
GLB = os.path.join(APP, "public", "models", "architecture", "central-hall.glb")
if "--out" in sys.argv:  # optional override, e.g. a scratch directory for dry runs
    GLB = os.path.abspath(sys.argv[sys.argv.index("--out") + 1])
    BLEND = os.path.splitext(GLB)[0] + ".blend"

TAU = math.tau
rad = math.radians

# ------------------------------------------------------------------ parameters (metres)
FLOOR_Z = 0.08
R_IN, R_OUT, WALL_H = 14.3, 15.0, 8.75
FLUTES, FLUTE_DEPTH = 144, 0.08
GALLERY_PORTAL = dict(hw=2.1, spring=4.0, rise=1.6)
GRAND_PORTAL = dict(hw=3.2, spring=4.6, rise=2.6)
OPENINGS = [
    dict(id="gallery-01", angle=0, **GALLERY_PORTAL),
    dict(id="gallery-02", angle=55, **GALLERY_PORTAL),
    dict(id="collection", angle=90, **GRAND_PORTAL),
    dict(id="gallery-03", angle=145, **GALLERY_PORTAL),
    dict(id="gallery-04", angle=205, **GALLERY_PORTAL),
    dict(id="forum", angle=270, **GRAND_PORTAL),
    dict(id="gallery-05", angle=325, **GALLERY_PORTAL),
]
DOME_SPRING_Z, DOME_RISE, OCULUS_R = 9.0, 6.2, 6.0
R_COLUMN = 11.6
PLANTER_ANGLES = [27.5, 117.5, 237.5, 297.5]
# Living timeline helix — keep in sync with HELIX in KineticSculptures.tsx.
HELIX = dict(radius=2.7, z0=1.05, step=0.16, phi0=-135.0, dphi=20.25, first_year=2006, count=41)
ZONES = [("documented", 2006, 2026), ("research", 2027, 2036), ("speculative", 2037, 2046)]


def opening_half_angle(o):
    return o["hw"] / R_IN


def arch_bottom(o, s):
    """Height of the wall underside at tangential offset s inside an opening."""
    u = s / o["hw"]
    return o["spring"] + o["rise"] * math.sqrt(max(0.0, 1 - u * u))


def arch_top(o):
    return o["spring"] + o["rise"]


# ------------------------------------------------------------------ materials

def make_materials():
    textures.generate_all(TEX)
    T = lambda n: os.path.join(TEX, n)  # noqa: E731
    return dict(
        travertine=lib.pbr("M_Travertine_Honed", "#FFFFFF", 0.42, tex_color=T("T_travertine_color.jpg"),
                           tex_normal=T("T_travertine_normal.jpg"), normal_strength=0.5, tile=4.0),
        limestone=lib.pbr("M_Limestone_Ivory", "#FFFFFF", 0.8, tex_color=T("T_limestone_color.jpg"),
                          tex_normal=T("T_limestone_normal.jpg"), normal_strength=0.6, tile=4.0),
        marble=lib.pbr("M_Verde_Forest_Marble", "#FFFFFF", 0.16, tex_color=T("T_verde_marble_color.jpg"),
                       tile=2.2),
        oak=lib.pbr("M_Natural_Oak", "#FFFFFF", 0.52, tex_color=T("T_oak_color.jpg"),
                    tex_normal=T("T_oak_normal.jpg"), normal_strength=0.4, tile=1.6),
        moss=lib.pbr("M_Moss_Groundcover", "#FFFFFF", 0.92, tex_color=T("T_moss_color.jpg"),
                     tex_normal=T("T_moss_normal.jpg"), normal_strength=1.0, tile=1.2),
        bronze=lib.pbr("M_Brushed_Bronze", "#B08D57", 0.34, 0.85),
        gold=lib.pbr("M_Champagne_Gold", "#C4A46C", 0.24, 0.9),
        skylight=lib.pbr("M_Frosted_Skylight", "#F4EFE4", 0.35, emission="#FFF3DC", emission_strength=1.4),
        veil=lib.pbr("M_Reeded_Veil", "#EEE7D7", 0.3, tex_normal=T("T_reeded_glass_normal.jpg"),
                     normal_strength=0.8, emission="#F6EBD3", emission_strength=0.45, tile=1.0),
        archive_light=lib.pbr("M_Archive_Light", "#F4E3BC", 0.3, emission="#F4E3BC", emission_strength=0.75),
        cove=lib.pbr("M_Cove_Light", "#FFE9C2", 0.5, emission="#FFE9C2", emission_strength=3.0),
        patina=lib.pbr("M_Forest_Patina_Roof", "#173D2E", 0.55, 0.2),
        speculative=lib.pbr("M_Speculative_Glass", "#DDE7E2", 0.2, emission="#CFE3DA", emission_strength=0.6),
    )


# ------------------------------------------------------------------ helpers

def polar(r, th, z):
    return (r * math.cos(th), r * math.sin(th), z)


def face_toward(b, idx, uv, mat, expect):
    """Add a polygon, reversing it if its normal does not point along `expect`."""
    p = [Vector(b.verts[i]) for i in idx]
    n = Vector((0, 0, 0))
    for k in range(len(p)):  # Newell normal (robust for slightly non-planar quads)
        a, c = p[k], p[(k + 1) % len(p)]
        n += Vector(((a.y - c.y) * (a.z + c.z), (a.z - c.z) * (a.x + c.x), (a.x - c.x) * (a.y + c.y)))
    if n.dot(Vector(expect)) < 0:
        idx, uv = list(reversed(idx)), list(reversed(uv))
    b.face(idx, uv, mat)


def segments_between_openings(margin=0.0):
    """Angular wall ranges (start, end) between portal jambs, in radians, ascending."""
    edges = sorted(((rad(o["angle"]) - opening_half_angle(o) - margin,
                     rad(o["angle"]) + opening_half_angle(o) + margin) for o in OPENINGS))
    out = []
    for i, (_, end) in enumerate(edges):
        nxt = edges[(i + 1) % len(edges)][0] + (TAU if i == len(edges) - 1 else 0)
        out.append((end, nxt))
    return out


# ------------------------------------------------------------------ perimeter wall

def build_wall(M, coll):
    """Fluted limestone drum with true semi-elliptical portal arches, one watertight-looking mesh."""
    b = lib.MeshBuilder()
    stone = M["limestone"]
    t = lib.tile_of(stone)
    eps = 0.004
    cols = []  # (theta, bottom_z, opening or None)
    n = FLUTES * 5
    jamb = []
    for o in OPENINGS:
        c, h = rad(o["angle"]), opening_half_angle(o)
        jamb += [(c - h, 0.0, None), (c - h + eps, arch_bottom(o, -o["hw"] + eps * R_IN), o),
                 (c + h - eps, arch_bottom(o, o["hw"] - eps * R_IN), o), (c + h, 0.0, None)]

    def inside(th):
        for o in OPENINGS:
            d = (th - rad(o["angle"]) + math.pi) % TAU - math.pi
            if abs(d) < opening_half_angle(o) - 1e-9:
                return o, d
        return None, 0.0
    for k in range(n):
        th = TAU * k / n
        if any(abs(((th - j[0] + math.pi) % TAU) - math.pi) < 0.0015 for j in jamb):
            continue
        o, d = inside(th)
        cols.append((th, arch_bottom(o, d * R_IN) if o else 0.0, o))
    cols = sorted(cols + [(j[0] % TAU, j[1], j[2]) for j in jamb])
    base = FLOOR_Z - 0.02

    def r_in(th):
        f = (th * FLUTES / TAU) % 1.0
        return R_IN + FLUTE_DEPTH * (0.5 - 0.5 * math.cos(TAU * f))
    ring = []
    for th, bz, _ in cols:  # noqa: B007 (_ is the opening dict)
        z0 = max(bz, base)
        ri = r_in(th)
        ring.append(dict(th=th, z0=z0, o=_,
                         ib=b.v(polar(ri, th, z0)), it=b.v(polar(ri, th, WALL_H)),
                         ob=b.v(polar(R_OUT, th, z0)), ot=b.v(polar(R_OUT, th, WALL_H)), ri=ri))
    for i in range(len(ring)):
        a, c = ring[i], ring[(i + 1) % len(ring)]
        tha, thc = a["th"], c["th"] + (TAU if i == len(ring) - 1 else 0)
        mid = (tha + thc) / 2
        inward = (-math.cos(mid), -math.sin(mid), 0)
        ua_i, uc_i = tha * R_IN / t, thc * R_IN / t
        ua_o, uc_o = tha * R_OUT / t, thc * R_OUT / t
        face_toward(b, [a["ib"], c["ib"], c["it"], a["it"]],
                    [(ua_i, a["z0"] / t), (uc_i, c["z0"] / t), (uc_i, WALL_H / t), (ua_i, WALL_H / t)],
                    stone, inward)
        face_toward(b, [a["ob"], c["ob"], c["ot"], a["ot"]],
                    [(ua_o, a["z0"] / t), (uc_o, c["z0"] / t), (uc_o, WALL_H / t), (ua_o, WALL_H / t)],
                    stone, (-inward[0], -inward[1], 0))
        if a["z0"] > base + 1e-4 or c["z0"] > base + 1e-4:
            # Soffit / jamb: faces toward the opening's floor centre (down under the arch,
            # sideways on a jamb, in between on the steep haunches).
            o = a["o"] or c["o"]
            centre = Vector(polar((R_IN + R_OUT) / 2, rad(o["angle"]), FLOOR_Z))
            fc = (Vector(polar(R_IN, mid, (a["z0"] + c["z0"]) / 2)))
            expect = centre - fc
            face_toward(b, [a["ib"], c["ib"], c["ob"], a["ob"]],
                        [(ua_i, 0), (uc_i, 0), (uc_i, (R_OUT - a["ri"]) / t), (ua_i, (R_OUT - a["ri"]) / t)],
                        stone, expect)
    return b.build("Hall_Fluted_Drum", coll, smooth_angle=40)


def wall_bands(M, coll):
    objs = []
    for k, (a, c) in enumerate(segments_between_openings()):
        # Green marble skirting (embedded behind the flutes) and a bronze datum at springing height.
        objs.append(lib.revolve(f"Hall_Skirting_{k}", [(R_IN + 0.09, FLOOR_Z), (R_IN + 0.09, 0.55),
                                                       (R_IN - 0.045, 0.55), (R_IN - 0.045, FLOOR_Z)],
                                M["marble"], coll, segments=max(8, int((c - a) * 60)), t0=a, t1=c,
                                closed=True, caps=True))
        objs.append(lib.revolve(f"Hall_Datum_{k}", [(R_IN + 0.09, 3.98), (R_IN + 0.09, 4.06),
                                                    (R_IN - 0.025, 4.06), (R_IN - 0.025, 3.98)],
                                M["bronze"], coll, segments=max(8, int((c - a) * 60)), t0=a, t1=c,
                                closed=True, caps=True))
    # Cornice: limestone crown with bronze fillet and a concealed warm cove line on top.
    objs.append(lib.revolve("Hall_Cornice", [(15.1, WALL_H), (15.1, 9.2), (13.95, 9.2), (13.95, 9.0),
                                             (14.1, 8.9), (14.25, WALL_H)],
                            M["limestone"], coll, segments=128, closed=True, smooth_angle=30))
    objs.append(lib.revolve("Hall_Cornice_Fillet", [(14.3, 8.55), (14.3, 8.68), (14.18, 8.68), (14.18, 8.55)],
                            M["bronze"], coll, segments=128, closed=True, smooth_angle=30))
    objs.append(lib.revolve("Hall_Cove_Light", [(14.06, 9.2), (14.06, 9.25), (13.98, 9.25), (13.98, 9.2)],
                            M["cove"], coll, segments=128, closed=True, smooth_angle=30))
    return objs


# ------------------------------------------------------------------ portals

def portal_outline(o, steps=28):
    hw, sp = o["hw"], o["spring"]
    pts = [(-hw, FLOOR_Z, (-1.0, 0.0))]
    for k in range(steps + 1):
        a = math.pi - math.pi * k / steps
        s, z = hw * math.cos(a), sp + o["rise"] * math.sin(a)
        g = Vector((s / hw ** 2, (z - sp) / o["rise"] ** 2)).normalized()
        pts.append((s, z, (g.x, g.y)))
    pts.append((hw, FLOOR_Z, (1.0, 0.0)))
    return pts


def build_portals(M, coll, anchors):
    b = lib.MeshBuilder()
    veils = []
    fw, d_front, d_back = 0.32, 0.10, -0.09
    for o in OPENINGS:
        c = rad(o["angle"])
        pts = portal_outline(o)

        def P(s, z, d):
            th = c + s / R_IN
            return polar(R_IN - d, th, z)
        inset = -0.015
        inner_f = [b.v(P(s + n[0] * inset, z + n[1] * inset, d_front)) for s, z, n in pts]
        outer_f = [b.v(P(s + n[0] * fw, z + n[1] * fw, d_front)) for s, z, n in pts]
        inner_b = [b.v(P(s + n[0] * inset, z + n[1] * inset, d_back)) for s, z, n in pts]
        outer_b = [b.v(P(s + n[0] * fw, z + n[1] * fw, d_back)) for s, z, n in pts]
        t = lib.tile_of(M["bronze"])
        for k in range(len(pts) - 1):
            mid_th = c + (pts[k][0] + pts[k + 1][0]) / 2 / R_IN
            inward = (-math.cos(mid_th), -math.sin(mid_th), 0)
            n = Vector(pts[k][2]) + Vector(pts[k + 1][2])
            tang = Vector((-math.sin(mid_th), math.cos(mid_th), 0))
            n3 = (tang * n.x + Vector((0, 0, n.y))).normalized()
            uv = [(k * 0.2, 0), ((k + 1) * 0.2, 0), ((k + 1) * 0.2, 0.3), (k * 0.2, 0.3)]
            face_toward(b, [inner_f[k], inner_f[k + 1], outer_f[k + 1], outer_f[k]], uv, M["bronze"], inward)
            face_toward(b, [inner_f[k], inner_f[k + 1], inner_b[k + 1], inner_b[k]], uv, M["bronze"], -n3)
            face_toward(b, [outer_f[k], outer_f[k + 1], outer_b[k + 1], outer_b[k]], uv, M["bronze"], n3)
        # Signage tablet (no baked text: runtime renders localisable labels at SIGN_ anchors).
        zc = arch_top(o) + (0.85 if o["hw"] < 3 else 0.75)
        half = 1.6 / R_IN
        lib.revolve(f"Portal_Tablet_{o['id']}", [(R_IN + 0.06, zc - 0.3), (R_IN + 0.06, zc + 0.3),
                                                 (R_IN - 0.07, zc + 0.3), (R_IN - 0.07, zc - 0.3)],
                    M["marble"], coll, segments=16, t0=c - half, t1=c + half, closed=True, caps=True)
        for dz in (-0.33, 0.33):
            lib.revolve(f"Portal_Tablet_Edge_{o['id']}", [(R_IN + 0.06, zc + dz - 0.025), (R_IN + 0.06, zc + dz + 0.025),
                                                          (R_IN - 0.085, zc + dz + 0.025), (R_IN - 0.085, zc + dz - 0.025)],
                        M["bronze"], coll, segments=16, t0=c - half - 0.004, t1=c + half + 0.004, closed=True, caps=True)
        lib.anchor(f"SIGN_{o['id']}", polar(R_IN - 0.08, c, zc), anchors, yaw=c + math.pi)
        lib.anchor(f"PORTAL_{o['id']}_INNER", polar(12.9, c, 0.1), anchors, yaw=c)
        lib.anchor(f"PORTAL_{o['id']}_OUTER", polar(16.4, c, 0.1), anchors, yaw=c)
        # Threshold slab in green marble through the wall thickness.
        h = opening_half_angle(o)
        lib.revolve(f"Portal_Threshold_{o['id']}", [(15.6, FLOOR_Z), (14.45, FLOOR_Z)], M["marble"], coll,
                    segments=16, t0=c - h, t1=c + h, uv="planar")
        # Reeded luminous veil set back in the reveal: hides unloaded destinations, can be hidden at runtime.
        vb = lib.MeshBuilder()
        vr = R_OUT - 0.1
        cols = 24
        tv = lib.tile_of(M["veil"])
        bottom, top = [], []
        for k in range(cols + 1):
            s = -o["hw"] + 2 * o["hw"] * k / cols
            th = c + s / R_IN
            bottom.append(vb.v(polar(vr, th, FLOOR_Z)))
            top.append(vb.v(polar(vr, th, arch_bottom(o, s) - 0.01)))
        for k in range(cols):
            s0 = -o["hw"] + 2 * o["hw"] * k / cols
            s1 = -o["hw"] + 2 * o["hw"] * (k + 1) / cols
            th = c + (s0 + s1) / 2 / R_IN
            face_toward(vb, [bottom[k], bottom[k + 1], top[k + 1], top[k]],
                        [(s0 / tv, FLOOR_Z / tv), (s1 / tv, FLOOR_Z / tv),
                         (s1 / tv, vb.verts[top[k + 1]][2] / tv), (s0 / tv, vb.verts[top[k]][2] / tv)],
                        M["veil"], (-math.cos(th), -math.sin(th), 0))
        veils.append(vb.build(f"PORTAL_VEIL_{o['id']}", coll, smooth_angle=60))
    frames = b.build("Portal_Bronze_Frames", coll, smooth_angle=35)
    return frames, veils


# ------------------------------------------------------------------ floor & dais

def build_floor(M, coll):
    objs = []
    rings = [(4.4, 10.5, "travertine"), (10.5, 10.6, "bronze"), (10.6, 12.6, "marble"),
             (12.6, 12.7, "bronze"), (12.7, 14.45, "travertine")]
    for r0, r1, m in rings:
        objs.append(lib.revolve(f"Floor_{m}_{r0}", [(r1, FLOOR_Z), (r0, FLOOR_Z)], M[m], coll,
                                segments=192, uv="planar", smooth_angle=None))
    # Wayfinding inlays on every portal axis.
    b = lib.MeshBuilder()
    for o in OPENINGS:
        c = rad(o["angle"])
        for r0, r1 in ((4.5, 10.45), (12.75, 14.4)):
            mid = (r0 + r1) / 2
            lib.box(b, polar(mid, c, FLOOR_Z + 0.003), (r1 - r0, 0.07, 0.006), M["bronze"], yaw=c)
    objs.append(b.build("Floor_Portal_Inlays", coll, smooth_angle=None))
    # Stepped green-marble dais for the living timeline (top at 0.52 m).
    # Risers use revolve UVs (no vertical streaking); treads use planar UVs.
    for k, (prof, mode) in enumerate((([(4.42, FLOOR_Z - 0.02), (4.42, 0.28)], "revolve"),
                                      ([(4.42, 0.28), (3.55, 0.28)], "planar"),
                                      ([(3.55, 0.28), (3.55, 0.52)], "revolve"),
                                      ([(3.55, 0.52), (0.0, 0.52)], "planar"))):
        objs.append(lib.revolve(f"Timeline_Dais_{k}", prof, M["marble"], coll, segments=72, uv=mode,
                                smooth_angle=30))
    for r, z in ((4.42, 0.28), (3.55, 0.52)):
        objs.append(lib.revolve(f"Timeline_Dais_Nosing_{r}", [(r + 0.04, z - 0.04), (r + 0.04, z + 0.015),
                                                             (r - 0.03, z + 0.015), (r - 0.03, z - 0.04)],
                                M["bronze"], coll, segments=96, closed=True, smooth_angle=30))
    objs.append(lib.revolve("Timeline_Dais_Compass", [(3.12, 0.52), (3.12, 0.527), (3.05, 0.527), (3.05, 0.52)],
                            M["gold"], coll, segments=96, closed=True, smooth_angle=30))
    # Foundation plinth seen from outside, stepping down to the landscape.
    objs.append(lib.revolve("Hall_Foundation", [(15.95, -0.62), (15.95, -0.32), (15.6, -0.32),
                                                (15.6, FLOOR_Z - 0.005), (14.45, FLOOR_Z - 0.005)],
                            M["limestone"], coll, segments=192, smooth_angle=30))
    # Paved causeways to each gallery module (modules sit at r=25.2, front edge ~18.75 m).
    pb = lib.MeshBuilder()
    for o in OPENINGS:
        if not o["id"].startswith("gallery"):
            continue
        c = rad(o["angle"])
        lib.box(pb, polar(17.4, c, -0.27), (3.6, 4.6, 0.7), M["travertine"], yaw=c)
        for side in (-1, 1):
            p = Vector(polar(17.4, c, 0.2)) + Vector((-math.sin(c), math.cos(c), 0)) * side * 2.42
            lib.box(pb, p, (3.6, 0.24, 0.24), M["limestone"], yaw=c)
    objs.append(pb.build("Gallery_Causeways", coll, smooth_angle=None))
    return objs


# ------------------------------------------------------------------ dome

def ellipse_profile(phi, a=R_IN - OCULUS_R, c=DOME_RISE, r0=OCULUS_R, z0=DOME_SPRING_Z):
    return (r0 + a * math.cos(phi), z0 + c * math.sin(phi))


def dome_normal(phi, th):
    a, c = R_IN - OCULUS_R, DOME_RISE
    n = Vector((c * math.cos(phi), a * math.sin(phi))).normalized()  # (radial, z), outward/up
    return Vector((n.x * math.cos(th), n.x * math.sin(th), n.y))


def build_dome(M, coll):
    """Conformal (loxodromic) coffered gridshell: diamond coffers shrink toward the oculus."""
    N, aspect, w, bev = 36, 1.15, 0.05, 0.14
    # Tabulate profile arc length s(phi) and conformal coordinate psi(phi) = integral ds / r.
    samples = 2000
    phis, ss, psis = [0.0], [0.0], [0.0]
    for k in range(1, samples + 1):
        p0, p1 = (k - 1) / samples * math.pi / 2, k / samples * math.pi / 2
        a, c = ellipse_profile(p0), ellipse_profile(p1)
        ds = math.dist(a, c)
        phis.append(p1)
        ss.append(ss[-1] + ds)
        psis.append(psis[-1] + ds / ((a[0] + c[0]) / 2))
    PSI = psis[-1]
    B = N * PSI / (TAU * aspect)

    def phi_of_psi(psi):
        psi = min(max(psi, 0.0), PSI)
        lo, hi = 0, samples
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if psis[mid] < psi:
                lo = mid
            else:
                hi = mid
        f = (psi - psis[lo]) / max(psis[hi] - psis[lo], 1e-12)
        return phis[lo] + f * (phis[hi] - phis[lo]), ss[lo] + f * (ss[hi] - ss[lo])

    def sm(e0, e1, x):
        t = min(max((x - e0) / (e1 - e0), 0.0), 1.0)
        return t * t * (3 - 2 * t)
    ticks = [0.0, w, w + bev, 1 - w - bev, 1 - w, 1.0]  # flat-bottomed coffers
    b = lib.MeshBuilder()
    stone, rib = M["limestone"], M["oak"]
    ts, tr = lib.tile_of(stone), lib.tile_of(rib)
    cache = {}

    def vert(u1, u2):
        key = (round(u1, 6), round(u2, 6))
        if key in cache:
            return cache[key]
        a_, b_ = (u1 + u2) / 2, (u1 - u2) / 2
        th = TAU * a_ / N
        clamped = b_ <= 0 or b_ >= B
        phi, s = phi_of_psi(TAU * aspect * min(max(b_, 0), B) / N)
        r, z = ellipse_profile(phi)
        f1, f2 = u1 % 1.0, u2 % 1.0
        d1, d2 = min(f1, 1 - f1), min(f2, 1 - f2)
        depth = 0.0 if clamped else 0.3 * (r / R_IN) * sm(w, w + bev, d1) * sm(w, w + bev, d2)
        p = Vector(polar(r, th, z)) + dome_normal(phi, th) * depth
        cache[key] = (b.v(p), th, r, s, phi)
        return cache[key]
    for s_ in range(2 * N):
        for d in range(-1, int(math.ceil(2 * B)) + 2):
            if (s_ + d) % 2:
                continue
            i, j = (s_ + d) // 2, (s_ - d) // 2
            for x in range(len(ticks) - 1):
                for y in range(len(ticks) - 1):
                    corners = [(i + ticks[x], j + ticks[y]), (i + ticks[x + 1], j + ticks[y]),
                               (i + ticks[x + 1], j + ticks[y + 1]), (i + ticks[x], j + ticks[y + 1])]
                    bs = [(u1 - u2) / 2 for u1, u2 in corners]
                    if max(bs) <= 0 or min(bs) >= B:
                        continue
                    vs = [vert(*cn) for cn in corners]
                    cx, cy = (ticks[x] + ticks[x + 1]) / 2, (ticks[y] + ticks[y + 1]) / 2
                    on_rib = min(cx, 1 - cx) < w or min(cy, 1 - cy) < w
                    m = rib if on_rib else stone
                    t = tr if on_rib else ts
                    uv = [(v[1] * v[2] / t, v[3] / t) for v in vs]
                    th_c = sum(v[1] for v in vs) / 4
                    phi_c = sum(v[4] for v in vs) / 4
                    face_toward(b, [v[0] for v in vs], uv, m, -dome_normal(phi_c, th_c))
    inner = b.build("Dome_Coffered_Gridshell", coll, smooth_angle=40)
    # Weld the periodic seam and drop faces collapsed by clamping at springing/oculus.
    bm = bmesh.new()
    bm.from_mesh(inner.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
    bm.to_mesh(inner.data)
    bm.free()
    inner.data.shade_smooth()
    inner.data.set_sharp_from_angle(angle=rad(40))
    objs = [inner]
    outer = [ellipse_profile(math.pi / 2 * k / 16, a=15.0 - OCULUS_R, c=6.9, z0=9.2) for k in range(17)]
    outer += [(OCULUS_R, 15.2)]
    objs.append(lib.revolve("Dome_Outer_Shell", outer[:-1], M["patina"], coll, segments=72, smooth_angle=50))
    objs.append(lib.revolve("Dome_Oculus_Well", outer[-2:], M["limestone"], coll, segments=72, smooth_angle=50))
    rb = lib.MeshBuilder()
    for k in range(24):
        th = TAU * (k + 0.5) / 24
        pts = [Vector(polar(r + 0.05, th, z + 0.05)) for r, z in outer[:-1]]
        lib.tube("meridian", pts, lambda s, a: 0.07, M["bronze"], coll, sides=6, builder=rb)
    objs.append(rb.build("Dome_Meridian_Ribs", coll, smooth_angle=60))
    objs.append(lib.revolve("Oculus_Lantern", [(6.45, 15.95), (6.45, 16.55), (6.3, 16.55), (6.3, 15.95)],
                            M["bronze"], coll, segments=64, closed=True, smooth_angle=30))
    objs.append(lib.revolve("Oculus_Ring", [(6.25, 15.1), (6.25, 15.35), (5.7, 15.35), (5.7, 15.1)],
                            M["bronze"], coll, segments=96, closed=True, smooth_angle=30))
    lens = [(r, 15.75 + 1.05 * (1 - (r / OCULUS_R) ** 2)) for r in [0.3 + (OCULUS_R - 0.3) * k / 8 for k in range(9)]]
    objs.append(lib.revolve("Oculus_Skylight", lens, M["skylight"], coll, segments=64, smooth_angle=60))
    mb = lib.MeshBuilder()
    for k in range(16):
        th = TAU * k / 16
        pts = [polar(r, th, 15.75 + 1.05 * (1 - (r / OCULUS_R) ** 2) - 0.04) for r in
               [0.3 + (OCULUS_R - 0.35) * q / 12 for q in range(13)]]
        lib.tube("m", pts, lambda s, a: 0.03, M["bronze"], coll, sides=6, builder=mb)
    for rr in (2.2, 4.2):
        zz = 15.75 + 1.05 * (1 - (rr / OCULUS_R) ** 2) - 0.04
        pts = [polar(rr, TAU * k / 40, zz) for k in range(41)]
        lib.tube("m", pts, lambda s, a: 0.03, M["bronze"], coll, sides=6, caps=False, builder=mb)
    lib.tube("boss", [Vector((0, 0, 16.74)), Vector((0, 0, 16.86))], lambda s, a: 0.36, M["bronze"], coll,
             sides=24, builder=mb)
    objs.append(mb.build("Oculus_Mullions", coll, smooth_angle=60))
    return objs


# ------------------------------------------------------------------ dendriform columns

def smooth_interp(table, x):
    for (x0, y0), (x1, y1) in zip(table, table[1:]):
        if x <= x1:
            t = (x - x0) / (x1 - x0)
            t = t * t * (3 - 2 * t)
            return y0 + (y1 - y0) * t
    return table[-1][1]


def column_angles():
    angles = sorted(o["angle"] for o in OPENINGS)
    out = []
    for i, a in enumerate(angles):
        nxt = angles[(i + 1) % len(angles)] + (360 if i == len(angles) - 1 else 0)
        out.append(((a + nxt) / 2 % 360, nxt - a))
    return out


def build_columns(M, coll, anchors):
    b = lib.MeshBuilder()
    fb = lib.MeshBuilder()
    stone = M["oak"]  # glulam timber trees continue into the oak gridshell ribs
    profile = [(FLOOR_Z, 0.66), (0.35, 0.52), (0.9, 0.44), (2.0, 0.37), (3.4, 0.36), (4.3, 0.41), (4.85, 0.47),
               (5.35, 0.27)]
    for idx, (deg, gap) in enumerate(column_angles()):
        c = rad(deg)
        base = Vector(polar(R_COLUMN, c, 0))
        height = 5.35 - FLOOR_Z
        pts = [base + Vector((0, 0, FLOOR_Z + height * k / 14)) for k in range(15)]

        def trunk_r(s, a, h=height):
            z = FLOOR_Z + s * h
            return smooth_interp(profile, z) * (1 + 0.07 * math.cos(6 * a + z * 0.55))
        lib.tube("trunk", pts, trunk_r, stone, coll, sides=24, builder=b)
        spread1 = rad(min(11.0, gap * 0.3))
        targets = [(0.12, c - spread1), (0.12, c + spread1), (0.42, c - spread1 * 0.55),
                   (0.42, c + spread1 * 0.55), (0.72, c)]
        for tq, th in targets:
            phi = tq * math.pi / 2
            r, z = ellipse_profile(phi)
            target = Vector(polar(r, th, z))
            n = dome_normal(phi, th)
            fan = Vector((target.x - base.x, target.y - base.y, 0)).normalized() * 0.08
            p0 = base + Vector((0, 0, 4.35)) + fan
            p1 = p0 + Vector((0, 0, 2.2)) + (target - p0).normalized() * 0.4
            p2 = target - n * 1.7
            p3 = target + n * 0.14
            path = lib.bezier(p0, p1, p2, p3, 14)

            def branch_r(s, a):
                flare = 0.13 * max(0.0, (s - 0.78) / 0.22) ** 2
                return 0.31 * (1 - s) + 0.16 * s + flare
            lib.tube("branch", path, branch_r, stone, coll, sides=8, builder=b)
        # Bronze foot collar.
        lib.tube("collar", [base + Vector((0, 0, FLOOR_Z - 0.01)), base + Vector((0, 0, 0.2))],
                 lambda s, a: 0.7, M["bronze"], coll, sides=32, builder=b)
        lib.anchor(f"COLUMN_{idx + 1:02d}", tuple(base + Vector((0, 0, FLOOR_Z))), anchors)
        # Exterior fin expressing the interior tree on the facade.
        lib.box(fb, polar(15.55, c, 4.2), (1.1, 0.42, 8.3), M["limestone"], yaw=c)
    fb.build("Facade_Fins", coll, smooth_angle=None)
    return b.build("Dendriform_Columns", coll, smooth_angle=55)


# ------------------------------------------------------------------ planters & benches

def build_planters(M, coll, anchors):
    objs = []
    half = rad(10)
    r_o, r_i, wall, lip, bed = 9.3, 7.7, 0.14, 0.64, 0.5
    for k, deg in enumerate(PLANTER_ANGLES):
        c = rad(deg)
        t0, t1 = c - half, c + half
        objs.append(lib.revolve(f"Planter_{k + 1}", [
            (r_o, FLOOR_Z - 0.02), (r_o, lip), (r_o - wall, lip), (r_o - wall, bed), (r_i + wall, bed),
            (r_i + wall, lip), (r_i, lip), (r_i, FLOOR_Z - 0.02)],
            M["travertine"], coll, segments=24, t0=t0, t1=t1, closed=True, caps=True, smooth_angle=30))
        for rr in (r_o - wall / 2, r_i + wall / 2):
            objs.append(lib.revolve(f"Planter_Cap_{k + 1}", [(rr + 0.09, lip), (rr + 0.09, lip + 0.025),
                                                             (rr - 0.09, lip + 0.025), (rr - 0.09, lip)],
                                    M["bronze"], coll, segments=24, t0=t0, t1=t1, closed=True, caps=True,
                                    smooth_angle=30))
        # Groundcover mound tucked under the lips (edges below lip height on every side).
        mb = lib.MeshBuilder()
        nu, nv = 30, 8
        grid = []
        for i in range(nu + 1):
            row = []
            for j in range(nv + 1):
                u, v = i / nu, j / nv
                th = t0 + 0.004 + (t1 - t0 - 0.008) * u
                r = (r_i + wall - 0.02) + (r_o - r_i - 2 * wall + 0.04) * v
                hgt = 0.58 + 0.24 * (math.sin(math.pi * u) ** 0.5) * (math.sin(math.pi * v) ** 0.7) \
                    + 0.025 * math.sin(17 * u + 3 * k) * math.sin(9 * v)
                row.append(mb.v(polar(r, th, hgt)))
            grid.append(row)
        for i in range(nu):
            for j in range(nv):
                idx = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]
                tm = lib.tile_of(M["moss"])
                uv = [(mb.verts[q][0] / tm, mb.verts[q][1] / tm) for q in idx]
                face_toward(mb, idx, uv, M["moss"], (0, 0, 1))
        objs.append(mb.build(f"Planter_Groundcover_{k + 1}", coll, smooth_angle=80))
        lib.anchor(f"PLANTER_OLIVE_{k + 1:02d}", polar((r_o + r_i) / 2, c, 0.78), anchors)
        # Curved oak bench on the inner side, facing the living timeline.
        bh = rad(8)
        objs.append(lib.revolve(f"Bench_Seat_{k + 1}", [(7.5, 0.38), (7.5, 0.46), (7.0, 0.46), (7.0, 0.38)],
                                M["oak"], coll, segments=16, t0=c - bh, t1=c + bh, closed=True, caps=True,
                                smooth_angle=30))
        bb = lib.MeshBuilder()
        for th in (c - bh * 0.75, c + bh * 0.75):
            lib.box(bb, polar(7.25, th, (FLOOR_Z + 0.38) / 2), (0.38, 0.12, 0.38 - FLOOR_Z), M["bronze"], yaw=th)
        objs.append(bb.build(f"Bench_Legs_{k + 1}", coll, smooth_angle=None))
    return objs


# ------------------------------------------------------------------ living timeline armature

def helix_point(i):
    phi = rad(HELIX["phi0"] + i * HELIX["dphi"])
    return Vector(polar(HELIX["radius"], phi, HELIX["z0"] + i * HELIX["step"]))


def build_timeline(M, coll, anchors):
    b = lib.MeshBuilder()
    zone_mat = {"documented": M["bronze"], "research": M["gold"], "speculative": M["speculative"]}
    first = HELIX["first_year"]
    for zone, y0, y1 in ZONES:
        i0, i1 = y0 - first - 0.45, y1 - first + 0.45
        steps = int((i1 - i0) * 8)
        pts = [helix_point(i0 + (i1 - i0) * k / steps) for k in range(steps + 1)]
        lib.tube("rail", pts, lambda s, a: 0.042, zone_mat[zone], coll, sides=8, builder=b)
        for y in range(y0, y1 + 1):
            i = y - first
            p = helix_point(i)
            hub = Vector((0, 0, p.z))
            spoke = [hub + (p - hub).normalized() * 0.2, p - (p - hub).normalized() * 0.03]
            lib.tube("spoke", spoke, lambda s, a: 0.014, zone_mat[zone], coll, sides=6, builder=b)
            lib.anchor(f"TL_MARKER_{y}", tuple(p), anchors)
    # Zone gates: bronze collars where the evidence period changes (2026|2027, 2036|2037).
    for i in (20.5, 30.5):
        p, q = helix_point(i - 0.06), helix_point(i + 0.06)
        lib.tube("gate", [p, q], lambda s, a: 0.085, M["gold"], coll, sides=16, builder=b)
    top = HELIX["z0"] + 40 * HELIX["step"] + 0.75
    lib.tube("spine", [Vector((0, 0, 0.52)), Vector((0, 0, top))], lambda s, a: 0.13,
             M["archive_light"], coll, sides=20, builder=b)
    for z in (0.52, HELIX["z0"] + 20.5 * HELIX["step"], HELIX["z0"] + 30.5 * HELIX["step"], top):
        lib.tube("band", [Vector((0, 0, z - 0.06)), Vector((0, 0, z + 0.06))], lambda s, a: 0.19,
                 M["bronze"], coll, sides=24, builder=b)
    ring = [Vector(polar(0.95, TAU * k / 64, top + 0.1)) for k in range(65)]
    lib.tube("crown", ring, lambda s, a: 0.035, M["gold"], coll, sides=8, caps=False, builder=b)
    for k in range(6):
        th = TAU * k / 6
        lib.tube("crown_rod", [Vector((0, 0, top)), Vector(polar(0.95, th, top + 0.1))], lambda s, a: 0.015,
                 M["gold"], coll, sides=6, builder=b)
    lib.anchor("HOTSPOT_TIMELINE_CROWN", (0, 0, top + 0.4), anchors)
    return b.build("Timeline_Armature", coll, smooth_angle=50)


# ------------------------------------------------------------------ main

def main():
    lib.reset_scene()
    M = make_materials()
    arch = lib.collection("ARCH_Central_Hall")
    anchors = lib.collection("ANCHORS_Central_Hall")
    objs = [build_wall(M, arch)]
    objs += wall_bands(M, arch)
    frames, veils = build_portals(M, arch, anchors)
    objs.append(frames)
    objs += build_floor(M, arch)
    objs += build_dome(M, arch)
    objs.append(build_columns(M, arch, anchors))
    objs += build_planters(M, arch, anchors)
    timeline = build_timeline(M, arch, anchors)
    # Legacy anchors (names preserved; HOTSPOT_TIMELINE now at the helix mid-height).
    lib.anchor("NAV_CENTRAL_HALL", (0, 0, 0.2), anchors)
    lib.anchor("CAM_ENTRY", (0, -12, 3.8), anchors)
    lib.anchor("CAM_TIMELINE", (0, -6.5, 3.2), anchors)
    lib.anchor("HOTSPOT_TIMELINE", (0, 0, 4.4), anchors)
    lib.anchor("CAM_HALL_HERO", (0, -11.8, 3.6), anchors)
    lib.anchor("CAM_HALL_HERO_TARGET", (0, 1.5, 2.8), anchors)
    lib.anchor("CAM_OCULUS", (0, -5.5, 1.7), anchors)
    lib.anchor("CAM_OCULUS_TARGET", (0, 0, 15.5), anchors)
    # Everything static that is not individually addressable is joined: one node, one draw per material.
    others = [o for o in arch.objects if o.type == "MESH" and o not in veils and o is not timeline]
    budget = {}
    for o in others + [timeline]:
        key = o.name.split("_")[0] + "_" + o.name.split("_")[1] if "_" in o.name else o.name
        budget[key] = budget.get(key, 0) + sum(len(p.vertices) - 2 for p in o.data.polygons)
    for key, n in sorted(budget.items(), key=lambda kv: -kv[1]):
        print(f"TRI_BUDGET {key:<28} {n}")
    hall = lib.join_into("CentralHall_Architecture", others)
    tris = sum(len(p.vertices) - 2 for o in [hall, timeline] + veils for p in o.data.polygons)
    os.makedirs(os.path.dirname(BLEND), exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)
    bpy.ops.file.make_paths_relative()  # texture references portable across checkouts
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)
    size = lib.export_glb([hall, timeline] + veils + list(anchors.objects), GLB)
    print(f"CENTRAL_HALL_BUILD_COMPLETE glb={GLB} bytes={size} triangles~{tris}")


if __name__ == "__main__":
    main()
