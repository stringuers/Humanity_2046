# HUMANITY 2046 — KIMI artifact build script (Blender 4.x/5.x headless)
# Reproducible procedural generation of six exhibit artifacts.
# Run: /Applications/Blender.app/Contents/MacOS/Blender --background --python build_artifacts.py
# Conventions (Contract v1/v2): meters, exported +Y up via the glTF exporter's
# standard conversion (Blender Z-up source is preserved; do not double-convert).
# Each artifact is parented to a root empty named exactly after the artifact id.

import bpy
import json
import math
import hashlib
import os

OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "glb")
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
STONE   = make_mat("natural-stone",        (0.788, 0.757, 0.694), roughness=0.7)
CHARCOAL= make_mat("deep-charcoal",        (0.090, 0.133, 0.114), roughness=0.45)
GOLD    = make_mat("champagne-gold",       (0.769, 0.643, 0.424), metallic=1.0, roughness=0.28)
BRONZE  = make_mat("brushed-bronze",       (0.475, 0.345, 0.227), metallic=1.0, roughness=0.38)
FOREST  = make_mat("forest-green-marble",  (0.090, 0.239, 0.180), roughness=0.25)
STEEL   = make_mat("brushed-steel",        (0.62, 0.65, 0.68), metallic=1.0, roughness=0.32)
GLASS   = make_mat("frosted-glass",        (0.92, 0.95, 0.96), roughness=0.18, transmission=1.0, ior=1.45)
TEAL    = make_mat("serum-teal",           (0.28, 0.62, 0.58), roughness=0.3,
                   emission=(0.24, 0.55, 0.50), emission_strength=0.6)
EMBER   = make_mat("accretion-ember",      (0.95, 0.45, 0.12), roughness=0.4,
                   emission=(1.0, 0.42, 0.08), emission_strength=6.0)
PLASMA  = make_mat("plasma-glow",          (1.0, 0.62, 0.25), roughness=0.35,
                   emission=(1.0, 0.50, 0.15), emission_strength=8.0)
LASER   = make_mat("laser-line",           (0.85, 0.75, 0.55), roughness=0.3,
                   emission=(0.9, 0.78, 0.5), emission_strength=2.5)
BLACK   = make_mat("event-horizon",        (0.004, 0.004, 0.006), roughness=0.08)
REGOLITH= make_mat("lunar-regolith",       (0.42, 0.42, 0.45), roughness=0.95)
PANEL   = make_mat("solar-cell",           (0.08, 0.12, 0.24), metallic=0.6, roughness=0.25)
MRNA    = make_mat("mrna-strand",          (0.95, 0.75, 0.3), roughness=0.35,
                   emission=(0.95, 0.68, 0.2), emission_strength=2.0)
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

def cyl(r, d, loc=(0, 0, 0), mat=None, verts=48, rot=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d, location=loc,
                                        rotation=rot or (0, 0, 0))
    o = bpy.context.object
    if mat: o.data.materials.append(mat)
    smooth(o)
    return o

def sphere(r, loc=(0, 0, 0), mat=None, ico=False, subdiv=3, seg=48):
    if ico:
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=r, location=loc)
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc)
    o = bpy.context.object
    if mat: o.data.materials.append(mat)
    smooth(o)
    return o

def torus(R, r, loc=(0, 0, 0), mat=None, rot=None, major=64, minor=16):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r,
                                     major_segments=major, minor_segments=minor,
                                     location=loc, rotation=rot or (0, 0, 0))
    o = bpy.context.object
    if mat: o.data.materials.append(mat)
    smooth(o)
    return o

def box(sx, sy, sz, loc=(0, 0, 0), mat=None, rot=None, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot or (0, 0, 0))
    o = bpy.context.object
    o.scale = (sx / 2, sy / 2, sz / 2)
    bpy.ops.object.transform_apply(scale=True)
    if bevel > 0:
        mod = o.modifiers.new("soft-edges", 'BEVEL')
        mod.width = bevel
        mod.segments = 3
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if mat: o.data.materials.append(mat)
    smooth(o)
    return o

def cone(r1, r2, d, loc=(0, 0, 0), mat=None, rot=None, verts=48):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=d,
                                    location=loc, rotation=rot or (0, 0, 0))
    o = bpy.context.object
    if mat: o.data.materials.append(mat)
    smooth(o)
    return o

def tube(points, bevel, mat, cyclic=False, resolution=2):
    cu = bpy.data.curves.new("tube", 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = bevel
    cu.bevel_resolution = resolution
    sp = cu.splines.new('POLY')
    sp.points.add(len(points) - 1)
    for p, co in zip(sp.points, points):
        p.co = (*co, 1.0)
    sp.use_cyclic_u = cyclic
    o = bpy.data.objects.new("strand", cu)
    bpy.context.collection.objects.link(o)
    cu.materials.append(mat)
    return o

def base_disc(r, h, mat, name):
    o = cyl(r, h, loc=(0, 0, h / 2), mat=mat)
    o.name = name
    return o

def parent_all(root, objs):
    for o in objs:
        if o is not root:
            o.parent = root

def root_empty(name):
    bpy.ops.object.empty_add(type='PLAIN_AXES', location=(0, 0, 0))
    o = bpy.context.object
    o.name = name
    return o

# ---------------------------------------------------------------- artifacts

def build_messenger_cure():
    """2020 — vial beside a magnified lipid nanoparticle revealing its mRNA strand."""
    root = root_empty("messenger-cure")
    objs = [root]
    objs.append(base_disc(0.26, 0.025, IVORY, "plinth"))
    # vaccine vial (glass body, gold cap, teal serum)
    objs.append(cyl(0.035, 0.115, loc=(-0.13, 0.0, 0.0825), mat=GLASS))           # vial glass
    objs.append(cyl(0.028, 0.055, loc=(-0.13, 0.0, 0.055), mat=TEAL, verts=32))   # serum
    objs.append(cyl(0.020, 0.025, loc=(-0.13, 0.0, 0.1525), mat=GLASS, verts=32)) # neck
    objs.append(cyl(0.024, 0.020, loc=(-0.13, 0.0, 0.170), mat=GOLD, verts=32))   # cap
    # magnified lipid nanoparticle: a lattice of lipid dots around the mRNA helix
    # (open structure chosen over a glass shell so the strand stays visible in
    # any renderer, not only ones with full transmission support)
    n_dots, shell_r = 56, 0.105
    for i in range(n_dots):
        y = 1 - (i / (n_dots - 1)) * 2
        rr = math.sqrt(max(0.0, 1 - y * y))
        phi = i * 2.39996323  # golden angle
        px, py_, pz = math.cos(phi) * rr, y, math.sin(phi) * rr
        dot_mat = GOLD if i % 4 == 0 else TEAL
        objs.append(sphere(0.013, loc=(0.09 + shell_r * px, shell_r * py_, 0.20 + shell_r * pz),
                           mat=dot_mat, ico=True, subdiv=1))
    helix = []
    turns, steps, hr, h0, h1 = 3.0, 96, 0.038, 0.125, 0.275
    for i in range(steps + 1):
        t = i / steps
        a = 2 * math.pi * turns * t
        helix.append((0.09 + hr * math.cos(a), hr * math.sin(a), h0 + (h1 - h0) * t))
    objs.append(tube(helix, 0.0075, MRNA))
    for f in (0.18, 0.5, 0.82):  # lipid clusters on the shell
        a = f * 2 * math.pi
        objs.append(sphere(0.016, loc=(0.09 + 0.098 * math.cos(a), 0.098 * math.sin(a), 0.20 + 0.03 * (f - 0.5)),
                           mat=GOLD, ico=True, subdiv=2))
    parent_all(root, objs)
    return root

def build_black_hole_shadow():
    """2019 — event-horizon sphere wrapped by a tilted glowing accretion ring."""
    root = root_empty("black-hole-shadow")
    objs = [root]
    objs.append(base_disc(0.26, 0.025, CHARCOAL, "plinth"))
    objs.append(cyl(0.016, 0.30, loc=(0, 0, 0.175), mat=BRONZE, verts=24))       # stand
    objs.append(torus(0.055, 0.012, loc=(0, 0, 0.325), mat=BRONZE, minor=12))    # cradle
    tilt = math.radians(75)
    z0 = 0.40
    objs.append(sphere(0.145, loc=(0, 0, z0), mat=BLACK))                        # event horizon
    objs.append(torus(0.245, 0.042, loc=(0, 0, z0), mat=EMBER, rot=(tilt, 0, 0),
                      major=96, minor=24))                                       # bright photon ring
    objs.append(torus(0.34, 0.020, loc=(0, 0, z0), mat=EMBER, rot=(tilt, 0, 0),
                      major=96, minor=12))                                       # outer disc glow
    parent_all(root, objs)
    return root

def build_fusion_ignition():
    """2022 — gold hohlraum holding its fuel capsule, ringed by converging beams."""
    root = root_empty("fusion-ignition")
    objs = [root]
    objs.append(base_disc(0.26, 0.025, STONE, "plinth"))
    z0 = 0.30
    # support fork
    objs.append(cyl(0.012, 0.24, loc=(-0.10, 0, 0.145), mat=BRONZE, verts=20))
    objs.append(cyl(0.012, 0.24, loc=(0.10, 0, 0.145), mat=BRONZE, verts=20))
    objs.append(torus(0.035, 0.010, loc=(-0.10, 0, z0), mat=BRONZE, rot=(0, math.pi / 2, 0), minor=10))
    objs.append(torus(0.035, 0.010, loc=(0.10, 0, z0), mat=BRONZE, rot=(0, math.pi / 2, 0), minor=10))
    # hohlraum: open gold cylinder along X with end rings
    objs.append(cyl(0.045, 0.09, loc=(0, 0, z0), mat=GOLD, rot=(0, math.pi / 2, 0)))
    objs.append(torus(0.030, 0.009, loc=(-0.045, 0, z0), mat=GOLD, rot=(0, math.pi / 2, 0), minor=10))
    objs.append(torus(0.030, 0.009, loc=(0.045, 0, z0), mat=GOLD, rot=(0, math.pi / 2, 0), minor=10))
    objs.append(sphere(0.016, loc=(0, 0, z0), mat=PLASMA, ico=True, subdiv=2))   # fuel capsule flash
    # converging laser beams: 4 slim cones from each side
    for side in (-1, 1):
        for k, ang in enumerate((-0.22, 0.0, 0.22)):
            rot_y = side * (math.pi / 2) - side * ang
            length = 0.34
            cx = side * (0.05 + length / 2 * math.cos(ang))
            cz = z0 + length / 2 * math.sin(ang)
            objs.append(cone(0.020, 0.004, length, loc=(cx, 0, cz), mat=LASER,
                             rot=(0, rot_y, 0), verts=20))
    parent_all(root, objs)
    return root

def build_fusion_first_light():
    """2032 — compact tokamak vessel with its glowing plasma ring."""
    root = root_empty("fusion-first-light")
    objs = [root]
    objs.append(base_disc(0.26, 0.025, CHARCOAL, "plinth"))
    z0 = 0.30
    objs.append(cyl(0.055, 0.30, loc=(0, 0, z0), mat=STEEL, verts=32))           # central solenoid
    # vessel as two flattened shells with an equatorial window, plasma visible inside
    upper = torus(0.185, 0.070, loc=(0, 0, z0 + 0.062), mat=STEEL, major=72, minor=24)
    upper.scale = (1, 1, 0.55)
    lower = torus(0.185, 0.070, loc=(0, 0, z0 - 0.062), mat=STEEL, major=72, minor=24)
    lower.scale = (1, 1, 0.55)
    bpy.ops.object.select_all(action='DESELECT')
    for shell in (upper, lower):
        shell.select_set(True)
    bpy.context.view_layer.objects.active = upper
    bpy.ops.object.transform_apply(scale=True)
    objs += [upper, lower]
    objs.append(torus(0.185, 0.038, loc=(0, 0, z0), mat=PLASMA, major=72, minor=20)) # plasma ring
    objs.append(torus(0.185, 0.012, loc=(0, 0, z0 + 0.098), mat=GOLD, major=72, minor=8))  # rim bands
    objs.append(torus(0.185, 0.012, loc=(0, 0, z0 - 0.098), mat=GOLD, major=72, minor=8))
    for i in range(6):                                                            # TF coils
        a = i * math.pi / 3
        objs.append(torus(0.20, 0.011, loc=(0, 0, z0), mat=GOLD,
                          rot=(math.pi / 2, 0, a), major=64, minor=10))
    for i in range(3):                                                            # legs
        a = i * 2 * math.pi / 3
        objs.append(cyl(0.014, 0.16, loc=(0.16 * math.cos(a), 0.16 * math.sin(a), 0.105),
                        mat=BRONZE, verts=16))
    parent_all(root, objs)
    return root

def build_tailored_immunity():
    """2033 — a double helix under glass; one gold marker is the chosen mutation."""
    root = root_empty("tailored-immunity")
    objs = [root]
    objs.append(base_disc(0.26, 0.025, IVORY, "plinth"))
    objs.append(cyl(0.10, 0.02, loc=(0, 0, 0.045), mat=FOREST))                  # inner foot
    h0, h1, hr, turns, steps = 0.09, 0.53, 0.075, 2.5, 100
    strand_a, strand_b = [], []
    for i in range(steps + 1):
        t = i / steps
        a = 2 * math.pi * turns * t
        z = h0 + (h1 - h0) * t
        strand_a.append((hr * math.cos(a), hr * math.sin(a), z))
        strand_b.append((hr * math.cos(a + math.pi), hr * math.sin(a + math.pi), z))
    objs.append(tube(strand_a, 0.011, TEAL))
    objs.append(tube(strand_b, 0.011, TEAL))
    n_rungs, golden = 12, 8                                                       # rung #8 is the marker
    for k in range(n_rungs):
        t = (k + 0.5) / n_rungs
        i = int(t * steps)
        pa, pb = strand_a[i], strand_b[i]
        mid = ((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2)
        length = math.dist(pa, pb)
        ang = math.atan2(pb[1] - pa[1], pb[0] - pa[0])
        mat = GOLDHLX if k == golden - 1 else STONE
        objs.append(cyl(0.007 if k != golden - 1 else 0.011, length, loc=mid, mat=mat,
                        verts=12, rot=(0, math.pi / 2, ang)))
    # open vitrine: seal ring, glass cap and slim bronze posts — helix stays visible
    objs.append(torus(0.125, 0.010, loc=(0, 0, 0.055), mat=GOLD, minor=10))      # seal ring
    objs.append(torus(0.125, 0.010, loc=(0, 0, 0.575), mat=GOLD, minor=10))      # crown ring
    objs.append(cone(0.10, 0.015, 0.09, loc=(0, 0, 0.63), mat=GLASS, verts=48))  # glass cap
    for i in range(3):
        a = i * 2 * math.pi / 3 + math.pi / 6
        objs.append(cyl(0.007, 0.52, loc=(0.125 * math.cos(a), 0.125 * math.sin(a), 0.315),
                        mat=BRONZE, verts=12))
    parent_all(root, objs)
    return root

def build_lunar_doorstep():
    """2038 — clustered habitat with dome, solar wings and antenna on regolith."""
    root = root_empty("lunar-doorstep")
    objs = [root]
    objs.append(base_disc(0.30, 0.035, REGOLITH, "regolith-base"))
    for (cx, cy, cr) in ((-0.17, 0.10, 0.05), (0.13, -0.16, 0.04), (0.20, 0.12, 0.03)):
        objs.append(torus(cr, 0.006, loc=(cx, cy, 0.036), mat=REGOLITH, major=32, minor=8))
    # main habitat: horizontal module with end caps and ribs
    z0 = 0.115
    objs.append(cyl(0.075, 0.20, loc=(-0.03, -0.02, z0), mat=IVORY, rot=(0, math.pi / 2, 0)))
    objs.append(sphere(0.075, loc=(-0.13, -0.02, z0), mat=IVORY))
    objs.append(sphere(0.075, loc=(0.07, -0.02, z0), mat=IVORY))
    for x in (-0.09, -0.03, 0.03):
        objs.append(torus(0.077, 0.006, loc=(x, -0.02, z0), mat=GOLD,
                          rot=(0, math.pi / 2, 0), major=40, minor=8))
    for x in (-0.10, 0.04):                                                        # feet
        objs.append(cyl(0.012, 0.05, loc=(x, -0.02, 0.055), mat=BRONZE, verts=12))
    # observation dome
    objs.append(sphere(0.062, loc=(0.16, 0.10, 0.062), mat=GLASS))
    objs.append(torus(0.062, 0.007, loc=(0.16, 0.10, 0.045), mat=GOLD, major=40, minor=8))
    # connector tunnel
    objs.append(cyl(0.028, 0.10, loc=(0.075, 0.045, 0.10), mat=IVORY, rot=(0.9, 0.6, 0), verts=20))
    # solar wings
    for side in (-1, 1):
        objs.append(cyl(0.006, 0.10, loc=(-0.03 + side * 0.02, -0.13, 0.10), mat=BRONZE,
                        verts=10, rot=(side * 0.35, 0, 0)))
        objs.append(box(0.10, 0.012, 0.055, loc=(-0.03 + side * 0.075, -0.16, 0.155),
                        mat=PANEL, rot=(0.42, 0, side * 0.18), bevel=0.004))
    # antenna mast and dish
    objs.append(cyl(0.005, 0.16, loc=(-0.19, -0.06, 0.115), mat=STEEL, verts=10))
    objs.append(cone(0.045, 0.008, 0.03, loc=(-0.205, -0.06, 0.205), mat=GOLD,
                     rot=(0, 0.7, 0), verts=24))
    parent_all(root, objs)
    return root

# ------------------------------------------------------------------ drivers

def scene_stats(root):
    deps = bpy.context.evaluated_depsgraph_get()
    tris, mins, maxs, mats, mesh_objs = 0, [1e9] * 3, [-1e9] * 3, set(), 0
    for o in root.children_recursive:
        if o.type != 'MESH':
            continue
        mesh_objs += 1
        ev = o.evaluated_get(deps)
        me = ev.to_mesh()
        me.calc_loop_triangles()
        tris += len(me.loop_triangles)
        import mathutils
        for corner in o.bound_box:
            w = o.matrix_world @ mathutils.Vector(corner)
            for i in range(3):
                mins[i] = min(mins[i], w[i])
                maxs[i] = max(maxs[i], w[i])
        for slot in o.material_slots:
            if slot.material:
                mats.add(slot.material.name)
        ev.to_mesh_clear()
    size = [round(maxs[i] - mins[i], 4) for i in range(3)]
    return tris, size, sorted(mats), mesh_objs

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

BUILDERS = [build_messenger_cure, build_black_hole_shadow, build_fusion_ignition,
            build_fusion_first_light, build_tailored_immunity, build_lunar_doorstep]

metadata = {}
for build in BUILDERS:
    clear_scene()
    root = build()
    path = export_artifact(root)
    tris, size, mats, mesh_objs = scene_stats(root)
    with open(path, "rb") as f:
        data = f.read()
    metadata[root.name] = {
        "file": "glb/" + root.name + ".glb",
        "format": "GLB (glTF 2.0 binary), meters, +Y up at runtime",
        "units": "meters",
        "blenderSizeXYZ": size,
        "triangles": tris,
        "meshObjects": mesh_objs,
        "materials": mats,
        "bytes": len(data),
        "sha256": hashlib.sha256(data).hexdigest(),
        "source": "Procedural — kimi-content/models/build_artifacts.py (KIMI, 2026-12-03); no third-party assets, no license encumbrance",
        "rootObject": root.name,
        "anchor": "Origin at base centre (y=0 ground plane at runtime); display height to follow existing artifact plinths (~1.9-2.8 m)",
        "limitations": "Stylized museum maquettes, not engineering models. Emissive materials rely on renderer tone mapping; glass uses transmission and needs a scene environment to read well.",
    }
    print("EXPORTED", root.name, tris, "tris,", len(data), "bytes")

with open(os.path.join(os.path.dirname(OUT_DIR), "metadata.json"), "w") as f:
    json.dump(metadata, f, indent=2)
print("METADATA WRITTEN")
