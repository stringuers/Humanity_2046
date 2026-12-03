import bpy
import math
import os
import json
from mathutils import Vector

# LEGACY baseline builder (Collection Walk, gallery module, Forum, artifacts).
# Portable since CL-001: paths derive from this file; an optional `-- --out <dir>` redirects
# every output (GLBs, .blend, manifest) for dry runs. The Central Hall is now produced by
# blender/scripts/hall/build_central_hall.py; this script no longer overwrites central-hall.glb
# unless `-- --legacy-hall` is passed (and then only inside --out).
import sys

ARGV = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
OUT_ROOT = os.path.abspath(ARGV[ARGV.index("--out") + 1]) if "--out" in ARGV else ROOT
EXPORT = os.path.join(OUT_ROOT, "public", "models")
BLEND = os.path.join(OUT_ROOT, "blender", "scenes")
os.makedirs(os.path.join(EXPORT, "architecture"), exist_ok=True)
os.makedirs(os.path.join(EXPORT, "artifacts"), exist_ok=True)
os.makedirs(BLEND, exist_ok=True)
os.makedirs(os.path.join(OUT_ROOT, "blender", "exports"), exist_ok=True)

# Start from an empty factory file instead of deleting objects from whatever file is open.
bpy.ops.wm.read_factory_settings(use_empty=True)

scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.unit_settings.scale_length = 1.0


def linear(v):
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def color(hex_value):
    h = hex_value.lstrip('#')
    return tuple(linear(int(h[i:i+2], 16) / 255) for i in (0, 2, 4)) + (1,)


def material(name, hex_value, roughness=0.5, metallic=0.0, emission=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes.get('Principled BSDF')
    c = color(hex_value)
    p.inputs['Base Color'].default_value = c
    p.inputs['Roughness'].default_value = roughness
    p.inputs['Metallic'].default_value = metallic
    if emission:
        p.inputs['Emission Color'].default_value = c
        p.inputs['Emission Strength'].default_value = emission
    m.diffuse_color = c
    return m

IVORY = material('MAT_Limestone_Ivory', '#F4EFE4', 0.72)
STONE = material('MAT_Stone_Warm', '#C9C1B1', 0.78)
GREEN = material('MAT_Verde_Forest', '#173D2E', 0.34)
GOLD = material('MAT_Brushed_Bronze', '#C4A46C', 0.28, 0.78)
WOOD = material('MAT_Natural_Oak', '#79583A', 0.58)
CHARCOAL = material('MAT_Charcoal', '#17221D', 0.42)
GLASS = material('MAT_Smoked_Glass', '#28473F', 0.16, 0.25)
WHITE = material('MAT_Porcelain', '#E9E4D8', 0.3)
BLACK = material('MAT_Obsidian', '#18201E', 0.24)
BLUE = material('MAT_Ocean_Glass', '#387D84', 0.2, 0.28)
LIGHT = material('MAT_Memory_Light', '#F2CF84', 0.25, 0.15, 1.6)
SCREEN = material('MAT_Screen_Glow', '#77B7A4', 0.25, 0.1, 0.5)


def collection(name):
    c = bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c

CENTRAL = collection('ARCH_Central_Hall')
WALK = collection('ARCH_Collection_Walk')
GALLERY = collection('ARCH_Gallery_Module')
FORUM = collection('ARCH_Forum')
ARTIFACTS = collection('EXHIBITS_Collection')
CLONES = collection('ARCH_Satellite_Galleries')
LIGHTS = collection('RENDER_Lighting')


def move_to(obj, coll):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    coll.objects.link(obj)
    return obj


def finish(obj, name, mat, coll):
    obj.name = name
    if mat:
        obj.data.materials.append(mat)
    move_to(obj, coll)
    return obj


def bevel(obj, amount=0.08, segments=3):
    mod = obj.modifiers.new('Soft architectural edges', 'BEVEL')
    mod.width = amount
    mod.segments = segments
    mod = obj.modifiers.new('Weighted corner normals', 'WEIGHTED_NORMAL')
    return obj


def cube(name, loc, scale, mat, coll, edge=0.05, rot=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    o = bpy.context.object
    o.dimensions = scale
    o.rotation_euler.z = rot
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    finish(o, name, mat, coll)
    if edge:
        bevel(o, edge)
    return o


def cylinder(name, loc, radius, depth, mat, coll, vertices=48, edge=0.04):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc)
    o = finish(bpy.context.object, name, mat, coll)
    if edge:
        bevel(o, edge, 2)
    for p in o.data.polygons:
        p.use_smooth = len(p.vertices) == 4
    return o


def sphere(name, loc, radius, mat, coll, segments=24, rings=12, scale=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=radius, location=loc)
    o = finish(bpy.context.object, name, mat, coll)
    if scale:
        o.scale = scale
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def torus(name, loc, major, minor, mat, coll, rot=None):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=64, minor_segments=10, location=loc)
    o = finish(bpy.context.object, name, mat, coll)
    if rot:
        o.rotation_euler = rot
    for p in o.data.polygons:
        p.use_smooth = True
    return o


def mesh_obj(name, verts, faces, mat, coll):
    mesh = bpy.data.meshes.new(name + '_Mesh')
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    coll.objects.link(obj)
    if mat:
        mesh.materials.append(mat)
    return obj


def arc_wall(name, radius, thickness, start, end, z0, height, mat, coll, center=(0, 0), steps=None):
    steps = steps or max(4, int(abs(end - start) / 4))
    verts = []
    for i in range(steps + 1):
        a = math.radians(start + (end - start) * i / steps)
        for r, z in ((radius - thickness / 2, z0), (radius + thickness / 2, z0),
                     (radius - thickness / 2, z0 + height), (radius + thickness / 2, z0 + height)):
            verts.append((center[0] + r * math.cos(a), center[1] + r * math.sin(a), z))
    faces = []
    for i in range(steps):
        a, b = 4 * i, 4 * (i + 1)
        faces += [(a, b, b+1, a+1), (a+2, a+3, b+3, b+2),
                  (a, a+2, b+2, b), (a+1, b+1, b+3, a+3)]
    faces += [(0, 1, 3, 2), (4*steps, 4*steps+2, 4*steps+3, 4*steps+1)]
    o = mesh_obj(name, verts, faces, mat, coll)
    bevel(o, 0.035, 2)
    return o


def annulus(name, loc, inner, outer, height, mat, coll, steps=64):
    verts, faces = [], []
    for i in range(steps):
        a = 2 * math.pi * i / steps
        for r, z in ((inner, 0), (outer, 0), (inner, height), (outer, height)):
            verts.append((loc[0] + r * math.cos(a), loc[1] + r * math.sin(a), loc[2] + z))
    for i in range(steps):
        j = (i + 1) % steps
        a, b = i*4, j*4
        faces += [(a+2, a+3, b+3, b+2), (a, b, b+1, a+1),
                  (a, a+2, b+2, b), (a+1, b+1, b+3, a+3)]
    o = mesh_obj(name, verts, faces, mat, coll)
    bevel(o, 0.025, 2)
    return o


def tube(name, points, radius, mat, coll):
    curve = bpy.data.curves.new(name + '_Curve', 'CURVE')
    curve.dimensions = '3D'
    curve.resolution_u = 12
    curve.bevel_depth = radius
    curve.bevel_resolution = 3
    spline = curve.splines.new('POLY')
    spline.points.add(len(points) - 1)
    for p, co in zip(spline.points, points):
        p.co = (*co, 1)
    obj = bpy.data.objects.new(name, curve)
    coll.objects.link(obj)
    curve.materials.append(mat)
    return obj


def anchor(name, loc, coll):
    o = bpy.data.objects.new(name, None)
    o.empty_display_type = 'PLAIN_AXES'
    o.empty_display_size = 0.4
    o.location = loc
    coll.objects.link(o)
    return o


def export_collection(coll, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in coll.objects:
        o.hide_set(False)
        o.select_set(True)
    bpy.context.view_layer.objects.active = next((o for o in coll.objects if o.type == 'MESH'), None)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True,
                              export_yup=True, export_apply=True, export_animations=False,
                              export_cameras=False, export_lights=False, export_extras=True)
    print('EXPORTED', path, os.path.getsize(path))


# CENTRAL HALL
cylinder('Hall_Foundation', (0, 0, -0.3), 15.6, 0.6, STONE, CENTRAL, vertices=96, edge=0.12)
cylinder('Hall_Limestone_Floor', (0, 0, 0.02), 15.25, 0.12, IVORY, CENTRAL, vertices=96, edge=0.02)
for r in (4.0, 10.4, 14.5):
    torus('Floor_Bronze_Inlay', (0, 0, 0.095), r, 0.035, GOLD, CENTRAL)
openings = [(0, 9), (55, 9), (90, 13), (145, 9), (205, 9), (270, 13), (325, 9)]
openings.sort()
for i, (angle, width) in enumerate(openings):
    nxt, nw = openings[(i + 1) % len(openings)]
    if i == len(openings) - 1:
        nxt += 360
    arc_wall('Hall_Curved_Wall', 14.65, 0.65, angle + width/2, nxt - nw/2, 0, 7.7, IVORY, CENTRAL)
for angle, width in openings:
    a = math.radians(angle)
    radial, tangent = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
    for side in (-1, 1):
        p = radial * 14.45 + tangent * (side * 1.8)
        cube('Portal_Bronze_Jamb', (p.x, p.y, 2.6), (0.34, 0.48, 5.2), GOLD, CENTRAL, 0.04, a)
    p = radial * 14.45
    cube('Portal_Lintel', (p.x, p.y, 5.25), (4.05, 0.48, 0.34), GOLD, CENTRAL, 0.04, a + math.pi/2)
for i in range(16):
    a = 2 * math.pi * (i + 0.5) / 16
    r = 12.65
    x, y = r * math.cos(a), r * math.sin(a)
    cylinder('Colonnade_Base', (x, y, 0.25), 0.62, 0.5, STONE, CENTRAL)
    cylinder('Colonnade_Shaft', (x, y, 3.65), 0.38, 6.5, IVORY, CENTRAL, vertices=24)
    cylinder('Colonnade_Capital', (x, y, 7.0), 0.62, 0.28, GOLD, CENTRAL)
torus('Roof_Crown', (0, 0, 8.0), 14.2, 0.26, GOLD, CENTRAL)
torus('Oculus_Bronze_Ring', (0, 0, 8.65), 3.8, 0.18, GOLD, CENTRAL)
for i in range(16):
    a = 2 * math.pi * i / 16
    p1, p2 = Vector((3.8*math.cos(a), 3.8*math.sin(a), 8.6)), Vector((14.1*math.cos(a), 14.1*math.sin(a), 8.0))
    mid = (p1 + p2) / 2
    length = (p2 - p1).length
    o = cube('Oculus_Radial_Rib', mid, (0.14, 0.18, length), WOOD, CENTRAL, 0.025)
    o.rotation_euler = (p2 - p1).to_track_quat('Z', 'Y').to_euler()
cylinder('Timeline_Dais', (0, 0, 0.25), 3.2, 0.5, GREEN, CENTRAL, vertices=72, edge=0.12)
torus('Timeline_Dais_Inlay', (0, 0, 0.52), 2.85, 0.06, GOLD, CENTRAL)
for x in (-6.4, 6.4):
    cube('Archive_Bench', (x, 2.3, 0.55), (3.4, 1.0, 0.25), WOOD, CENTRAL, 0.12)
    for dx in (-1.25, 1.25):
        cube('Bench_Base', (x+dx, 2.3, 0.28), (0.18, 0.7, 0.55), GOLD, CENTRAL, 0.03)
anchor('NAV_CENTRAL_HALL', (0, 0, 0.2), CENTRAL)
anchor('CAM_ENTRY', (0, -12, 3.8), CENTRAL)
anchor('CAM_TIMELINE', (0, -6.5, 3.2), CENTRAL)
anchor('HOTSPOT_TIMELINE', (0, 0, 2.2), CENTRAL)

# COLLECTION WALK
cube('Walk_Foundation', (0, 29.5, -0.22), (18.6, 30, 0.5), STONE, WALK, 0.12)
cube('Walk_Floor', (0, 29.5, 0.06), (18.1, 29.5, 0.12), IVORY, WALK, 0.02)
for x in (-9.1, 9.1):
    cube('Walk_Side_Wall', (x, 29.5, 3.1), (0.55, 29.5, 6.2), IVORY, WALK, 0.08)
    cube('Walk_Wall_Base', (x*0.985, 29.5, 0.55), (0.22, 29.5, 1.0), GREEN, WALK, 0.03)
cube('Walk_End_Wall', (0, 44.2, 3.1), (18.6, 0.55, 6.2), GREEN, WALK, 0.08)
for y in (18, 23, 28, 33, 38, 43):
    cube('Walk_Ceiling_Rib', (0, y, 6.35), (18.1, 0.18, 0.22), WOOD, WALK, 0.03)
for x in (-8.8, 8.8):
    cube('Walk_Cornice', (x, 29.5, 6.15), (0.28, 29.5, 0.28), GOLD, WALK, 0.03)
artifact_positions = [(-4.5, 21.0), (4.5, 24.8), (-4.5, 28.6), (4.5, 32.4), (-4.5, 36.2), (4.5, 40.0)]
for i, (x, y) in enumerate(artifact_positions):
    cube(f'Exhibit_Plinth_{i+1}', (x, y, 0.65), (2.6, 2.6, 1.25), GREEN if i % 2 else WOOD, WALK, 0.1)
    cube(f'Exhibit_Plinth_Top_{i+1}', (x, y, 1.3), (2.8, 2.8, 0.12), GOLD, WALK, 0.035)
    anchor(f'HOTSPOT_ARTIFACT_{i+1:03d}', (x, y, 2.6), WALK)
anchor('NAV_COLLECTION_WALK', (0, 18, 0.2), WALK)
anchor('CAM_COLLECTION', (0, 16.8, 3.3), WALK)

# ARTIFACTS

def artifact_root(name, loc):
    o = anchor(name, loc, ARTIFACTS)
    return o


def parent_since(root, before):
    for o in set(ARTIFACTS.objects) - before:
        if o != root and o.parent is None:
            o.parent = root
            o.matrix_parent_inverse = root.matrix_world.inverted()
            # Blender's glTF curve conversion bakes world-space points but drops
            # the parent's inverse translation. Compensate before conversion.
            if o.type == 'CURVE':
                o.location -= root.location

# 2007 personal interface
root = artifact_root('HOTSPOT_ARTIFACT_2007', (-4.5, 21, 1.4))
before = set(ARTIFACTS.objects)
cube('Interface_Body', (-4.5, 21, 2.55), (1.55, 0.32, 2.55), GOLD, ARTIFACTS, 0.16)
cube('Interface_Screen', (-4.5, 20.81, 2.58), (1.32, 0.045, 2.08), SCREEN, ARTIFACTS, 0.1)
sphere('Interface_Home', (-4.5, 20.77, 1.55), 0.09, WHITE, ARTIFACTS)
parent_since(root, before)
# 2012 CRISPR
root = artifact_root('HOTSPOT_ARTIFACT_2012', (4.5, 24.8, 1.4))
before = set(ARTIFACTS.objects)
for strand in (0, math.pi):
    pts = []
    for i in range(70):
        t = i / 69 * math.pi * 4
        pts.append((4.5 + 0.7*math.cos(t+strand), 24.8 + 0.7*math.sin(t+strand), 1.55 + i/69*2.8))
    tube('Genome_Helix', pts, 0.065, GOLD if strand == 0 else SCREEN, ARTIFACTS)
for i in range(14):
    t = i / 13 * math.pi * 4
    z = 1.55 + i/13*2.8
    p1 = (4.5 + .7*math.cos(t), 24.8 + .7*math.sin(t), z)
    p2 = (4.5 - .7*math.cos(t), 24.8 - .7*math.sin(t), z)
    tube('Genome_Rung', [p1, p2], 0.028, WHITE, ARTIFACTS)
parent_since(root, before)
# 2015 New Horizons
root = artifact_root('HOTSPOT_ARTIFACT_2015', (-4.5, 28.6, 1.4))
before = set(ARTIFACTS.objects)
cube('Horizons_Bus', (-4.5, 28.6, 2.25), (1.4, 1.2, 0.8), GOLD, ARTIFACTS, 0.12)
for dx in (-1.25, 1.25):
    cube('Horizons_Panel', (-4.5+dx, 28.6, 2.25), (1.05, 1.7, 0.08), GLASS, ARTIFACTS, 0.03)
cylinder('Horizons_Dish', (-4.5, 28.25, 3.0), 0.72, 0.12, WHITE, ARTIFACTS)
tube('Horizons_Antenna', [(-4.5, 28.25, 3.0), (-4.5, 28.25, 3.9)], 0.035, GOLD, ARTIFACTS)
parent_since(root, before)
# 2016 AlphaGo
root = artifact_root('HOTSPOT_ARTIFACT_2016', (4.5, 32.4, 1.4))
before = set(ARTIFACTS.objects)
cube('Go_Board', (4.5, 32.4, 1.7), (2.4, 2.4, 0.18), WOOD, ARTIFACTS, 0.06)
for i in range(5):
    for j in range(5):
        if (i*3+j*5) % 4 != 0:
            sphere('Go_Stone', (3.7+i*.4, 31.6+j*.4, 1.88), .16, BLACK if (i+j)%2 else WHITE, ARTIFACTS, segments=16, rings=8, scale=(1,1,.45))
parent_since(root, before)
# 2022 Webb
root = artifact_root('HOTSPOT_ARTIFACT_2022', (-4.5, 36.2, 1.4))
before = set(ARTIFACTS.objects)
for row in range(5):
    for col in range(5):
        if (row in (0,4) and col in (0,4)) or (row==4 and col>2):
            continue
        x = -4.5 + (col-2)*.48 + (.24 if row%2 else 0)
        z = 2.6 + (row-2)*.43
        o = cylinder('Webb_Hex_Mirror', (x, 36.2, z), .29, .075, GOLD, ARTIFACTS, vertices=6, edge=.015)
        o.rotation_euler.x = math.pi/2
cube('Webb_Sunshield', (-4.5, 36.3, 1.75), (2.9, 1.4, .08), WHITE, ARTIFACTS, .03)
tube('Webb_Mast', [(-4.5,36.25,1.8),(-4.5,36.25,2.6)], .045, CHARCOAL, ARTIFACTS)
parent_since(root, before)
# 2035 speculative ocean commons
root = artifact_root('HOTSPOT_ARTIFACT_2035', (4.5, 40, 1.4))
before = set(ARTIFACTS.objects)
sphere('Ocean_Commons_Globe', (4.5, 40, 2.6), .85, BLUE, ARTIFACTS)
for i in range(9):
    a = i * 2.39996
    r = .28 + .07*(i%3)
    pts = [(4.5,40,1.45), (4.5+r*math.cos(a),40+r*math.sin(a),2.0), (4.5+.7*math.cos(a),40+.7*math.sin(a),2.25+.12*(i%3))]
    tube('Ocean_Commons_Reef', pts, .035, LIGHT if i%3==0 else WHITE, ARTIFACTS)
torus('Ocean_Commons_Orbit', (4.5,40,2.6), 1.15, .025, GOLD, ARTIFACTS, rot=(math.pi/2.8,.3,0))
parent_since(root, before)

# GALLERY MODULE at local origin
cube('Gallery_Foundation', (0,0,-.22), (13.4,13.4,.5), STONE, GALLERY, .12)
cube('Gallery_Floor', (0,0,.06), (12.9,12.9,.12), IVORY, GALLERY, .02)
arc_wall('Gallery_Curved_Shell', 6.35, .55, 0, 180, 0, 5.8, IVORY, GALLERY, steps=28)
for x in (-6.1,6.1):
    cube('Gallery_Front_Jamb', (x,-5.6,2.7), (.45,.6,5.4), GOLD, GALLERY,.06)
cube('Gallery_Front_Lintel', (0,-5.6,5.4), (12.6,.6,.35), GOLD, GALLERY,.05)
for y in (-4,0,4):
    torus('Gallery_Ceiling_Rib', (0,y,5.95), 5.6,.075,WOOD,GALLERY,rot=(math.pi/2,0,0))
cylinder('Gallery_Integration_Dais', (0,1,.25), 2.25,.5,GREEN,GALLERY,vertices=48,edge=.08)
torus('Gallery_Integration_Ring', (0,1,.53),1.95,.045,GOLD,GALLERY)
for x in (-3.6,3.6):
    cube('Gallery_Archive_Bench', (x,1.8,.45), (1.7,.75,.22),WOOD,GALLERY,.08)
anchor('NAV_GALLERY_TEMPLATE',(0,-3,.2),GALLERY)
anchor('CAM_GALLERY_TEMPLATE',(0,-5,2.8),GALLERY)
anchor('HOTSPOT_CHALLENGE_TEMPLATE',(0,1,1.5),GALLERY)

# FORUM
cylinder('Forum_Foundation',(0,-28,-.3),12.5,.6,STONE,FORUM,vertices=96,edge=.1)
cylinder('Forum_Floor',(0,-28,.02),12.1,.12,IVORY,FORUM,vertices=96,edge=.02)
for r in (4,7.5,11.5):
    torus('Forum_Floor_Inlay',(0,-28,.1),r,.035,GOLD,FORUM)
annulus('Forum_Lower_Tier',(0,-28,.1),8.0,9.1,.45,WOOD,FORUM)
annulus('Forum_Upper_Tier',(0,-28,.1),9.3,10.5,.9,IVORY,FORUM)
arc_wall('Forum_Arc_Back',11.7,.5,180,360,0,5.2,GREEN,FORUM,center=(0,-28),steps=40)
cylinder('Possibility_Tree_Dais',(0,-28,.25),2.6,.5,GREEN,FORUM,vertices=64,edge=.1)
anchor('NAV_FORUM',(0,-21,.2),FORUM)
anchor('CAM_FORUM',(0,-18,3.6),FORUM)
anchor('HOTSPOT_FORUM',(0,-28,2.3),FORUM)

# Export modular originals before cloning
if "--legacy-hall" in ARGV and OUT_ROOT != ROOT:
    export_collection(CENTRAL, os.path.join(EXPORT,'architecture','central-hall.legacy.glb'))
export_collection(WALK, os.path.join(EXPORT,'architecture','collection-walk.glb'))
export_collection(GALLERY, os.path.join(EXPORT,'architecture','gallery-module.glb'))
export_collection(FORUM, os.path.join(EXPORT,'architecture','forum.glb'))
export_collection(ARTIFACTS, os.path.join(EXPORT,'artifacts','collection-artifacts.glb'))

# Clone gallery module into five world-space galleries
for idx, deg in enumerate((0,55,145,205,325), start=1):
    a = math.radians(deg)
    center = Vector((25.2*math.cos(a),25.2*math.sin(a),0))
    rot = a - math.pi/2
    for src in GALLERY.objects:
        dup = src.copy()
        dup.data = src.data
        CLONES.objects.link(dup)
        dup.name = src.name.replace('TEMPLATE',f'{idx:02d}') + f'_G{idx:02d}'
        dup.location = center + (src.location.to_3d() if hasattr(src.location,'to_3d') else src.location)
        # rotate local offset around gallery origin
        off = src.location.copy()
        dup.location = center + Vector((off.x*math.cos(rot)-off.y*math.sin(rot),off.x*math.sin(rot)+off.y*math.cos(rot),off.z))
        dup.rotation_euler.z += rot
    anchor(f'NAV_GALLERY_{idx:02d}',center,CLONES)
    anchor(f'HOTSPOT_CHALLENGE_{idx:02d}',center+Vector((0,0,1.4)),CLONES)
for o in GALLERY.objects:
    o.hide_render = True
    o.hide_set(True)

# Lighting and camera for editable scene / renders
world = bpy.data.worlds.new('Warm Archive World')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = color('#DDE6DC')
world.node_tree.nodes['Background'].inputs[1].default_value = .45

def area(name, loc, energy, size, target, hex_value='#FFF0D5'):
    data = bpy.data.lights.new(name,'AREA')
    data.energy = energy
    data.shape = 'DISK'
    data.size = size
    data.color = tuple(int(hex_value.lstrip('#')[i:i+2],16)/255 for i in (0,2,4))
    o = bpy.data.objects.new(name,data)
    LIGHTS.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
    return o
area('Hall_Skylight',(0,0,12),2200,10,(0,0,0))
area('Walk_Skylight',(0,30,10),1800,12,(0,29,0))
area('Forum_Skylight',(0,-28,10),1600,10,(0,-28,0))
area('Entry_Fill',(0,-10,5),900,8,(0,5,2))
cam_data = bpy.data.cameras.new('Museum_Render_Camera')
cam = bpy.data.objects.new('Museum_Render_Camera',cam_data)
LIGHTS.objects.link(cam)
cam.location = (0,-11.8,3.6)
cam.rotation_euler = (Vector((0,3,3.2))-cam.location).to_track_quat('-Z','Y').to_euler()
cam_data.lens = 24
cam_data.clip_end = 250
scene.camera = cam
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
scene.render.resolution_x = 1000
scene.render.resolution_y = 800
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = 'PNG'
scene.view_settings.look = 'AgX - Medium High Contrast'

# Hide reusable module template in full-scene renders and keep source packed
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(BLEND,'memory-of-tomorrow.blend'))
manifest = {
    'units':'meters','upAxis':'Y','galleries':[],
    'artifacts':[{'id':y,'blenderPosition':[x,yv,1.4]} for (x,yv),y in zip(artifact_positions,[2007,2012,2015,2016,2022,2035])]
}
for idx,deg in enumerate((0,55,145,205,325),start=1):
    a=math.radians(deg)
    manifest['galleries'].append({'id':idx,'angle':deg,'blenderPosition':[25.2*math.cos(a),25.2*math.sin(a),0],'blenderRotationZ':a-math.pi/2})
# Merge into the manifest so asset records written by write_asset_record.py survive.
manifest_path = os.path.join(OUT_ROOT,'blender','exports','manifest.json')
if os.path.exists(manifest_path):
    existing = json.load(open(manifest_path))
    existing.update(manifest)
    manifest = existing
with open(manifest_path,'w') as f:
    json.dump(manifest,f,indent=2)
print('MUSEUM_BUILD_COMPLETE', len(bpy.data.objects), 'objects')
