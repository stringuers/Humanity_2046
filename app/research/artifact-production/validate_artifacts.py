# Validation + preview pass for the six exported artifact GLBs.
# Reimports each GLB into a fresh scene, verifies structure (root name, mesh
# count, bounds, Y-up ground plane), then renders a preview PNG per artifact.
import bpy
import json
import math
import os
import mathutils

HERE = os.path.dirname(os.path.abspath(__file__))
GLB_DIR = os.path.join(HERE, "glb")
PREVIEW_DIR = os.path.join(HERE, "previews")
os.makedirs(PREVIEW_DIR, exist_ok=True)

IDS = ["golden-eye", "twice-a-year", "boots-back", "messenger-cure", "black-hole-shadow", "fusion-ignition",
       "fusion-first-light", "tailored-immunity", "lunar-doorstep"]

def reset():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)

def add_preview_rig(size_max):
    d = max(size_max * 3.2, 1.2)
    bpy.ops.object.light_add(type='AREA', location=(d * 0.7, -d * 0.8, d * 1.2))
    key = bpy.context.object
    key.data.energy = 400
    key.data.shape = 'DISK'
    key.data.size = d * 0.8
    bpy.ops.object.light_add(type='AREA', location=(-d * 0.9, -d * 0.3, d * 0.6))
    fill = bpy.context.object
    fill.data.energy = 150
    fill.data.size = d
    bpy.ops.object.light_add(type='AREA', location=(0, d * 0.9, d * 0.8))
    rim = bpy.context.object
    rim.data.energy = 250
    rim.data.size = d * 0.5
    bpy.ops.object.camera_add(location=(d * 0.85, -d * 0.85, d * 0.62))
    cam = bpy.context.object
    target = mathutils.Vector((0, 0, size_max * 0.45))
    cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam

report = {}
for aid in IDS:
    path = os.path.join(GLB_DIR, aid + ".glb")
    if not os.path.exists(path):
        print("SKIP (no local GLB):", aid)
        continue
    reset()
    bpy.ops.import_scene.gltf(filepath=path)
    roots = [o for o in bpy.context.scene.objects if o.parent is None]
    root_names = [o.name for o in roots]
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    tris = 0
    mins = [1e9] * 3
    maxs = [-1e9] * 3
    for o in meshes:
        me = o.data
        me.calc_loop_triangles()
        tris += len(me.loop_triangles)
        for c in o.bound_box:
            w = o.matrix_world @ mathutils.Vector(c)
            for i in range(3):
                mins[i] = min(mins[i], w[i])
                maxs[i] = max(maxs[i], w[i])
    ok_root = any(aid in n for n in root_names)
    ok_ground = mins[2] >= -0.001  # Blender Z is ground here; runtime maps to Y
    report[aid] = {
        "importOK": True,
        "rootNames": root_names,
        "rootMatchesId": ok_root,
        "meshObjects": len(meshes),
        "trianglesReimported": tris,
        "boundsMinXYZ": [round(v, 4) for v in mins],
        "boundsMaxXYZ": [round(v, 4) for v in maxs],
        "groundedAtZero": ok_ground,
    }
    size_max = max(maxs[i] - mins[i] for i in range(3))
    add_preview_rig(size_max)
    sc = bpy.context.scene
    try:
        sc.render.engine = 'BLENDER_EEVEE_NEXT'
    except Exception:
        sc.render.engine = 'BLENDER_WORKBENCH'
    sc.render.resolution_x = 640
    sc.render.resolution_y = 640
    sc.render.film_transparent = False
    world = bpy.data.worlds.new("preview-world")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.035, 0.045, 0.04, 1.0)
    sc.world = world
    sc.render.filepath = os.path.join(PREVIEW_DIR, aid + ".png")
    bpy.ops.render.render(write_still=True)
    report[aid]["preview"] = "previews/" + aid + ".png"
    print("VALIDATED", aid, tris, "tris; root ok:", ok_root, "; grounded:", ok_ground)

with open(os.path.join(HERE, "validation-report.json"), "w") as f:
    json.dump(report, f, indent=2)
print("VALIDATION REPORT WRITTEN")
