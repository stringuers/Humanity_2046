"""Inspection renders of the visitor avatar GLB (imports the exported file, so this checks the export).

    Blender -b --factory-startup --python app/blender/scripts/avatar/render_avatar.py -- <glb> <out_dir>
Renders: front/side rest-of-idle, and four walk-cycle phases from the side.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

glb, out = sys.argv[sys.argv.index("--") + 1:][:2]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
scene = bpy.context.scene
rig = next(o for o in scene.objects if o.type == "ARMATURE")
scene.render.engine = "CYCLES"
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception:
    pass
scene.cycles.samples = 32
scene.cycles.use_denoising = True
scene.render.resolution_x, scene.render.resolution_y = 640, 900
scene.render.image_settings.file_format = "JPEG"
scene.view_settings.view_transform = "AgX"
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.86, 0.84, 0.8, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.6
for name, rot, energy in (("key", (50, 0, 35), 3.5), ("rim", (60, 0, 200), 2.0)):
    l = bpy.data.lights.new(name, "SUN")
    l.energy = energy
    o = bpy.data.objects.new(name, l)
    o.rotation_euler = [math.radians(a) for a in rot]
    scene.collection.objects.link(o)
fl = bpy.data.meshes.new("floor")
fl.from_pydata([(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [], [(0, 1, 2, 3)])
scene.collection.objects.link(bpy.data.objects.new("floor", fl))


def cam(loc, target, lens=50):
    c = bpy.data.cameras.new("c")
    c.lens = lens
    o = bpy.data.objects.new("c", c)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    scene.camera = o


def use_clip(name):
    ad = rig.animation_data or rig.animation_data_create()
    act = bpy.data.actions.get(name) or next(a for a in bpy.data.actions if a.name.startswith(name))
    ad.action = act
    for t in ad.nla_tracks:
        t.mute = True
    return act


use_clip("Idle")
scene.frame_set(0)
# imported glTF: forward +Z(runtime) -> Blender -Y
cam((0.0, -4.2, 1.0), (0, 0, 0.92))
scene.render.filepath = os.path.join(out, "idle_front.jpg")
bpy.ops.render.render(write_still=True)
cam((4.2, 0.0, 1.0), (0, 0, 0.92))
scene.render.filepath = os.path.join(out, "idle_side.jpg")
bpy.ops.render.render(write_still=True)
cam((-2.6, -3.0, 1.55), (0, 0, 1.05), lens=60)
scene.render.filepath = os.path.join(out, "idle_three_quarter.jpg")
bpy.ops.render.render(write_still=True)
use_clip("Walk")
for k, fr in enumerate((0, 8, 15, 23)):
    scene.frame_set(fr)
    cam((4.2, 0.0, 1.0), (0, 0, 0.92))
    scene.render.filepath = os.path.join(out, f"walk_side_{k}.jpg")
    bpy.ops.render.render(write_still=True)
print("DONE")
