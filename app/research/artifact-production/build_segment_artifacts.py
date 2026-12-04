# HUMANITY 2046 — KIMI segment artifact build script (Blender 4.x/5.x headless)
# Second production run: three artifacts for Claude's open-space segment
# (2022–2030), filling real bays EXHIBIT_D2_2022 / EXHIBIT_D1_2025 /
# EXHIBIT_D2_2028. Same conventions as build_artifacts.py: meters, Blender
# Z-up source exported +Y up by the glTF exporter, root empty named after
# the artifact id, origin at base centre.
# Run: /Applications/Blender.app/Contents/MacOS/Blender --background --python build_segment_artifacts.py

import bpy
import json
import math
import hashlib
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, "glb")
os.makedirs(OUT_DIR, exist_ok=True)

# ---------------------------------------------------------------- materials

def set_input(node, names, value):
    for n in names:
        if n in node.inputs:
            node.inputs[n].default_value = value
            return

def make_mat(name, color, metallic=0.0, roughness=0.5, emission=None,
             emission_strength=0.0, transmission=0.0, ior=1.45):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    set_input(bsdf, ["Base Color"], (*color, 1.0))
    set_input(bsdf, ["Metallic"], metallic)
    set_input(bsdf, ["Roughness"], roughness)
    if emission is not None:
        set_input(bsdf, ["Emission Color", "Emission"], (*emission, 1.0))
        set_input(bsdf, ["Emission Strength"], emission_strength)
    if transmission > 0.0:
        set_input(bsdf, ["Transmission Weight", "Transmission"], transmission)
        set_input(bsdf, ["IOR"], ior)
        set_input(bsdf, ["Alpha"], 1.0)
    return m

IVORY   = make_mat("warm-ivory-limestone", (0.957, 0.937, 0.894), roughness=0.55)
CHARCOAL= make_mat("deep-charcoal",        (0.090, 0.133, 0.114), roughness=0.45)
GOLD    = make_mat("champagne-gold",       (0.769, 0.643, 0.424), metallic=1.0, roughness=0.28)
BRONZE  = make_mat("brushed-bronze",       (0.475, 0.345, 0.227), metallic=1.0, roughness=0.38)
GLASS   = make_mat("frosted-glass",        (0.92, 0.95, 0.96), roughness=0.18, transmission=1.0, ior=1.45)
TEAL    = make_mat("serum-teal",           (0.28, 0.62, 0.58), roughness=0.3,
                   emission=(0.24, 0.55, 0.50), emission_strength=0.6)
REGOLITH= make_mat("lunar-regolith",       (0.42, 0.42, 0.45), roughness=0.95)
SILVER  = make_mat("sunshield-silver",     (0.83, 0.84, 0.87), metallic=0.9, roughness=0.22)
GOLDHLX = make_mat("helix-marker-gold",    (0.85, 0.66, 0.3), metallic=0.8, roughness=0.3,
                   emission=(0.6, 0.45, 0.15), emission_strength=0.8)

# ------------------------------------------------------------------ helpers

def clear_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for d in (bpy.data.meshes, bpy.data.curves):
        for block in list(d):
            if block.users == 0:
                d.remove(block)

def smooth(obj):
    if obj.type == 'MESH':
        for p in obj.data.polygons:
            p.use_smooth = True
    return obj

def cyl(r, d, loc=(0, 0, 0), mat=None, verts=48, rot=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d, location=loc)
    o = bpy.context.object
    if rot:
        o.rotation_euler = rot
    if mat:
        o.data.materials.append(mat)
    return smooth(o)

def sphere(r, loc=(0, 0, 0), mat=None, ico=False, subdiv=2, seg=32):
    if ico:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=r, location=loc)
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=16, radius=r, location=loc)
    o = bpy.context.object
    if mat:
        o.data.materials.append(mat)
    return smooth(o)

def torus(R, r, loc=(0, 0, 0), mat=None, rot=None, major=64, minor=12):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=major,
                                     minor_segments=minor, location=loc)
    o = bpy.context.object
    if rot:
        o.rotation_euler = rot
    if mat:
        o.data.materials.append(mat)
    return smooth(o)

def box(sx, sy, sz, loc=(0, 0, 0), mat=None, rot=None, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    o = bpy.context.object
    o.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(scale=True)
    if rot:
        o.rotation_euler = rot
    if mat:
        o.data.materials.append(mat)
    if bevel > 0.0:
        mod = o.modifiers.new("soft", 'BEVEL')
        mod.width = bevel
        mod.segments = 2
    return o

def cone(r1, r2, d, loc=(0, 0, 0), mat=None, rot=None, verts=48):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=d, location=loc)
    o = bpy.context.object
    if rot:
        o.rotation_euler = rot
    if mat:
        o.data.materials.append(mat)
    return smooth(o)

def base_disc(r, h, mat, name):
    o = cyl(r, h, (0, 0, h / 2.0), mat)
    o.name = name
    return o

def root_empty(name):
    root = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(root)
    return root

def parent_all(root, objs):
    for o in objs:
        if o is not root and o.parent is None:
            o.parent = root

# ------------------------------------------------------------- golden-eye
# JWST maquette. Visual accuracy rules from app/research/golden-eye-research.md:
# 18 gold hexagonal segments (6.5 m primary), kite-shaped 5-layer sunshield
# (~165 m²) BELOW the mirror, gold mast between. Facing forward at an angle
# so both mirror and shield read from the walk.

def build_golden_eye():
    root = root_empty("golden-eye")
    objs = []

    base = base_disc(0.34, 0.045, IVORY, "golden-eye_base")
    objs.append(base)

    # bronze display stem carrying the telescope above the base
    stem = cyl(0.012, 0.17, (0, 0, 0.13), BRONZE, verts=24)
    objs.append(stem)

    # --- sunshield: kite planform, three visible stacked layers (of five),
    # horizontal beneath the mirror (as on the real telescope).
    shield_z = 0.22
    kite = [(0.0, -0.185), (0.155, 0.02), (0.0, 0.205), (-0.155, 0.02)]
    for i in range(3):
        z = shield_z - i * 0.008
        inset = 1.0 - i * 0.06
        verts = [(x * inset, y * inset, z) for (x, y) in kite]
        mesh = bpy.data.meshes.new("sunshield_layer")
        mesh.from_pydata(verts, [], [[0, 1, 2, 3]])
        mesh.update()
        o = bpy.data.objects.new(f"sunshield_{i+1}", mesh)
        bpy.context.scene.collection.objects.link(o)
        o.data.materials.append(SILVER)
        objs.append(o)

    # --- mirror: exactly 18 hex segments in JWST's 3-4-4-4-3 row pattern,
    # gentle concave bowl, plane near-vertical facing the walk (as deployed).
    seg_r = 0.042       # circumradius of one hex segment
    gap = 1.08          # spacing factor
    dx = seg_r * math.sqrt(3) * gap
    dz = seg_r * 1.5 * gap
    rows = {
        -2: [-1.0, 0.0, 1.0],
        -1: [-1.5, -0.5, 0.5, 1.5],
        0:  [-1.5, -0.5, 0.5, 1.5],
        1:  [-1.5, -0.5, 0.5, 1.5],
        2:  [-1.0, 0.0, 1.0],
    }
    mirror_c = (0, 0.0, 0.38)
    # vertical mirror facing -Y (toward the walk): hex axis Z rotated 90°
    # about X -> faces the viewer; rows stack in world Z; bowl lift toward -Y.
    seg_rot = (math.pi / 2.0, 0, 0)
    back = cyl(0.175, 0.012, (mirror_c[0], mirror_c[1] + 0.012, mirror_c[2]),
               CHARCOAL, verts=6, rot=seg_rot)
    back.name = "mirror_backplane"
    objs.append(back)
    seg_i = 0
    for row, cols in rows.items():
        for col in cols:
            seg_i += 1
            lx = col * dx
            lz = row * dz
            edge = abs(col) + abs(row) * 0.5
            lift = 0.006 * edge * edge  # concave bowl: edges toward the viewer
            seg = cyl(seg_r, 0.006,
                      (mirror_c[0] + lx, mirror_c[1] - lift, mirror_c[2] + lz),
                      GOLD, verts=6, rot=seg_rot)
            seg.name = f"hexseg_{seg_i:02d}"
            objs.append(seg)

    # vertical mast connecting shield to mirror
    mast = cyl(0.008, 0.17, (0, 0, 0.295), GOLD, verts=16)
    objs.append(mast)

    parent_all(root, objs)
    return root

# ---------------------------------------------------------- twice-a-year
# Lenacapavir maquette: a frosted vial of teal serum at the centre of a
# bronze "year ring" — 52 weekly tick marks and TWO gold dose markers,
# the interaction-ready contrast of 365 daily pills versus 2 injections.

def build_twice_a_year():
    root = root_empty("twice-a-year")
    objs = []

    base = base_disc(0.32, 0.045, IVORY, "twice-a-year_base")
    objs.append(base)

    # vial: frosted glass body, teal serum core, bronze cap
    vial = cyl(0.05, 0.16, (0, 0, 0.125), GLASS, verts=48)
    serum = cyl(0.042, 0.10, (0, 0, 0.115), TEAL, verts=48)
    cap = cyl(0.052, 0.025, (0, 0, 0.217), BRONZE, verts=48)
    objs += [vial, serum, cap]

    # year ring: vertical bronze torus behind/around the vial
    ring_R = 0.21
    ring = torus(ring_R, 0.007, (0, 0, 0.24), BRONZE, rot=(math.pi / 2.0, 0, 0))
    objs.append(ring)
    # support struts
    for sx in (-0.13, 0.13):
        objs.append(cyl(0.006, 0.09, (sx, 0, 0.085), BRONZE, verts=16))

    # 52 weekly tick marks on the ring (small ivory beads)
    for i in range(52):
        a = 2.0 * math.pi * i / 52.0
        x = ring_R * math.cos(a)
        z = 0.24 + ring_R * math.sin(a)
        objs.append(sphere(0.0045, (x, 0, z), IVORY, ico=True, subdiv=1))

    # TWO gold dose markers, six months apart — the heart of the exhibit
    for i in (0, 26):
        a = 2.0 * math.pi * i / 52.0
        x = ring_R * math.cos(a)
        z = 0.24 + ring_R * math.sin(a)
        objs.append(sphere(0.016, (x, 0, z), GOLDHLX, ico=True, subdiv=2))

    parent_all(root, objs)
    return root

# ------------------------------------------------------------ boots-back
# Artemis-era crewed lander maquette on a regolith disc: charcoal descent
# stage, gold-foil ascent cabin, four splayed legs, engine bell beneath.

def build_boots_back():
    root = root_empty("boots-back")
    objs = []

    # regolith disc with a soft crater rim
    base = base_disc(0.36, 0.035, REGOLITH, "boots-back_regolith")
    objs.append(base)
    rim = torus(0.30, 0.012, (0, 0, 0.035), REGOLITH)
    objs.append(rim)

    # descent stage: octagonal platform
    stage = cyl(0.13, 0.07, (0, 0, 0.245), CHARCOAL, verts=8)
    objs.append(stage)

    # engine bell below the stage
    objs.append(cone(0.045, 0.018, 0.05, (0, 0, 0.19), GOLD, verts=32))

    # ascent cabin: faceted gold drum + docking cap
    cabin = cyl(0.085, 0.09, (0, 0, 0.325), GOLD, verts=8)
    objs.append(cabin)
    objs.append(cone(0.02, 0.012, 0.03, (0, 0, 0.385), GOLD, verts=24))

    # four splayed legs with footpads
    for k in range(4):
        a = math.pi / 4.0 + k * math.pi / 2.0
        cx, cy = math.cos(a), math.sin(a)
        hip = (0.115 * cx, 0.115 * cy, 0.225)
        foot = (0.21 * cx, 0.21 * cy, 0.045)
        mid = ((hip[0] + foot[0]) / 2.0, (hip[1] + foot[1]) / 2.0, (hip[2] + foot[2]) / 2.0)
        dx, dy, dz = foot[0] - hip[0], foot[1] - hip[1], foot[2] - hip[2]
        length = math.sqrt(dx * dx + dy * dy + dz * dz)
        leg = cyl(0.007, length, mid, BRONZE, verts=12)
        # point the leg from hip to foot
        import mathutils
        direction = mathutils.Vector((dx, dy, dz))
        leg.rotation_euler = direction.to_track_quat('Z', 'Y').to_euler()
        objs.append(leg)
        objs.append(cyl(0.028, 0.008, foot, GOLD, verts=20))

    # small gold plaque: the marker of the year
    objs.append(box(0.09, 0.004, 0.03, (0, -0.128, 0.245), GOLDHLX, rot=(math.radians(12), 0, 0)))

    parent_all(root, objs)
    return root

# ------------------------------------------------------------------ export

def scene_stats(root):
    tris = 0
    meshes = 0
    mins = [1e9] * 3
    maxs = [-1e9] * 3
    import mathutils
    for o in root.children_recursive:
        if o.type != 'MESH':
            continue
        meshes += 1
        me = o.data
        me.calc_loop_triangles()
        tris += len(me.loop_triangles)
        for c in o.bound_box:
            w = o.matrix_world @ mathutils.Vector(c)
            for i in range(3):
                mins[i] = min(mins[i], w[i])
                maxs[i] = max(maxs[i], w[i])
    return tris, meshes, mins, maxs

def export_artifact(root):
    bpy.ops.object.select_all(action='DESELECT')
    root.select_set(True)
    for o in root.children_recursive:
        o.select_set(True)
    path = os.path.join(OUT_DIR, root.name + ".glb")
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True,
                              export_apply=True, export_animations=False,
                              export_extras=True)
    return path

def sha256_of(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()

report = {}
for builder in (build_golden_eye, build_twice_a_year, build_boots_back):
    clear_scene()
    root = builder()
    bpy.context.view_layer.update()
    tris, meshes, mins, maxs = scene_stats(root)
    path = export_artifact(root)
    size = [round(maxs[i] - mins[i], 4) for i in range(3)]
    report[root.name] = {
        "file": "glb/" + root.name + ".glb",
        "blenderSizeXYZ": size,
        "triangles": tris,
        "meshObjects": meshes,
        "bytes": os.path.getsize(path),
        "sha256": sha256_of(path),
    }
    print("BUILT", root.name, tris, "tris,", meshes, "meshes, size", size)

with open(os.path.join(HERE, "build-segment-report.json"), "w") as f:
    json.dump(report, f, indent=2)
print("SEGMENT BUILD REPORT WRITTEN")
