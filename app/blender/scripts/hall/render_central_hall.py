"""Inspection renders of the Central Hall source scene (Cycles, denoised).

    Blender -b --factory-startup --python app/blender/scripts/hall/render_central_hall.py \
        [-- --samples 48 --scale 100 --only hero,oculus]

Writes app/blender/inspection/central-hall/*.png. Blender lighting differs from the
Three.js runtime (analytic lights, no GI); these renders validate geometry, materials,
composition and proportion, NOT the browser result.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
BLEND = os.path.join(APP, "blender", "scenes", "central-hall.blend")
OUT = os.path.join(APP, "blender", "inspection", "central-hall")

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default


SAMPLES, SCALE, ONLY = arg("--samples", 48), arg("--scale", 100), arg("--only", "")

bpy.ops.wm.open_mainfile(filepath=BLEND)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception as exc:  # CPU fallback is fine, only slower
    print("GPU unavailable:", exc)
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
scene.render.resolution_x, scene.render.resolution_y = 1440, 900
scene.render.resolution_percentage = SCALE
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 85
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = 0.0

world = bpy.data.worlds.new("Warm Archive Sky")
scene.world = world
world.use_nodes = True
nt = world.node_tree
sky = nt.nodes.new("ShaderNodeTexSky")
sky.sky_type = "MULTIPLE_SCATTERING" if "MULTIPLE_SCATTERING" in [e.identifier for e in sky.bl_rna.properties["sky_type"].enum_items] else "HOSEK_WILKIE"
try:
    sky.sun_elevation = math.radians(52)
    sky.sun_rotation = math.radians(200)
except AttributeError:
    pass
bg = nt.nodes["Background"]
bg.inputs["Strength"].default_value = 0.22
nt.links.new(sky.outputs["Color"], bg.inputs["Color"])


def light(name, kind, loc, target, energy, size=1.0, color=(1.0, 0.94, 0.84)):
    data = bpy.data.lights.new(name, kind)
    data.energy = energy
    data.color = color
    if kind == "AREA":
        data.shape = "DISK"
        data.size = size
    if kind == "SUN":
        data.angle = math.radians(1.5)
    o = bpy.data.objects.new(name, data)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


# Daylight shaft through the oculus + soft fill from the portal ring (stand-ins for sky GI).
light("Oculus_Daylight", "AREA", (0, 0, 14.6), (0, 0, 0), 3800, size=11.0)
sun = light("Oculus_Sun", "SPOT", (2.2, -3.0, 14.4), (-2.5, 3.5, 0), 26000, color=(1.0, 0.9, 0.74))
sun.data.spot_size = math.radians(48)
sun.data.spot_blend = 0.35
sun.data.shadow_soft_size = 0.4
light("Fill_South", "AREA", (0, -9, 6), (0, 4, 2), 700, size=8.0)
light("Fill_North", "AREA", (0, 9, 6), (0, -4, 2), 450, size=8.0)
light("Exterior_Sun", "SUN", (40, -40, 60), (0, 0, 0), 3.2)

cam_data = bpy.data.cameras.new("Inspection")
cam = bpy.data.objects.new("Inspection", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam
os.makedirs(OUT, exist_ok=True)


def shot(name, loc, target, fov_v=None, lens=None, ortho=None, clip=None):
    if ONLY and name not in ONLY.split(","):
        return
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cam_data.type = "ORTHO" if ortho else "PERSP"
    if ortho:
        cam_data.ortho_scale = ortho
    cam_data.sensor_fit = "VERTICAL" if fov_v else "AUTO"
    if fov_v:
        cam_data.angle_y = math.radians(fov_v)
    elif lens:
        cam_data.lens = lens
    cam_data.clip_start, cam_data.clip_end = clip or (0.1, 400)
    scene.render.filepath = os.path.join(OUT, name + ".jpg")
    bpy.ops.render.render(write_still=True)
    print("SHOT", name, scene.render.filepath)


# Runtime hall camera: runtime (0, 3.6, 11.8) -> Blender (0, -11.8, 3.6); fov 62 deg vertical.
shot("hero", (0, -11.8, 3.6), (0, 1.5, 2.8), fov_v=62)
shot("timeline", (0, -6.5, 3.2), (0, 0, 4.6), fov_v=62)
shot("oculus", (0, -5.5, 1.7), (0, 1.5, 15.5), lens=14)
shot("portal", (-2.5, -5.0, 1.7), (math.cos(math.radians(55)) * 14.3, math.sin(math.radians(55)) * 14.3, 3.2), fov_v=55)
shot("north", (0, 10.5, 2.0), (0, -6, 4.5), fov_v=62)
shot("plan", (0, 0, 40), (0, 0, 0), ortho=33, clip=(31.0, 60))
shot("exterior", (34, -38, 17), (0, 0, 5), lens=35)
print("RENDER_SET_COMPLETE")
