"""Inspection renders of the open-space segment (Cycles, denoised; NOT proof of browser output).

    Blender -b --factory-startup --python app/blender/scripts/openspace/render_open_space.py \
        [-- --blend <file> --out <dir> --samples 48 --scale 100 --only eye_entry,third --avatar <glb>]

Lighting is deliberately "natural": a physical sky + sun entering through the skylight
apertures, plus the emissive diffusers that also ship in the GLB. No fill lights.
Views: human eye level (1.65 m), third-person player view, chronological route, passage,
2026 installation, plan.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import layout as L  # noqa: E402

APP = os.path.abspath(os.path.join(HERE, "..", "..", ".."))
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []


def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default


BLEND = arg("--blend", os.path.join(APP, "blender", "scenes", "open-space-segment.blend"))
OUT = arg("--out", os.path.join(APP, "blender", "inspection", "open-space-segment"))
SAMPLES, SCALE, ONLY, AVATAR = arg("--samples", 48), arg("--scale", 100), arg("--only", ""), arg("--avatar", "")
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.open_mainfile(filepath=BLEND)
scene = bpy.context.scene
for c in bpy.data.collections:
    if c.name == "OpenSpace_Collision":
        c.hide_render = True
scene.render.engine = "CYCLES"
try:
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    scene.cycles.device = "GPU"
except Exception as exc:
    print("GPU unavailable:", exc)
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 8
scene.render.resolution_x, scene.render.resolution_y = 1440, 900
scene.render.resolution_percentage = SCALE
scene.render.image_settings.file_format = "JPEG"
scene.render.image_settings.quality = 86
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.view_settings.exposure = arg("--exposure", 0.6)

world = bpy.data.worlds.new("Sky")
scene.world = world
world.use_nodes = True
nt = world.node_tree
sky = nt.nodes.new("ShaderNodeTexSky")
types = [e.identifier for e in sky.bl_rna.properties["sky_type"].enum_items]
sky.sky_type = "MULTIPLE_SCATTERING" if "MULTIPLE_SCATTERING" in types else types[0]
try:
    sky.sun_elevation = math.radians(58)
    sky.sun_rotation = math.radians(215)
except AttributeError:
    pass
nt.links.new(sky.outputs["Color"], nt.nodes["Background"].inputs["Color"])
nt.nodes["Background"].inputs["Strength"].default_value = 0.35

sun = bpy.data.lights.new("Sun", "SUN")
sun.energy = 4.0
sun.angle = math.radians(1.2)
sun.color = (1.0, 0.95, 0.86)
so = bpy.data.objects.new("Sun", sun)
so.rotation_euler = (math.radians(90 - 58), 0, math.radians(215 + 90))
scene.collection.objects.link(so)

if AVATAR:
    bpy.ops.import_scene.gltf(filepath=AVATAR)
    av = [o for o in bpy.context.selected_objects if o.parent is None]
    for o in av:
        o.location = (0.0, L.FRONT_Y + 4.6, 0.0)
        o.rotation_mode = "XYZ"                  # the glTF importer uses quaternions
        o.rotation_euler = (0, 0, math.pi)       # avatar faces -Y (glTF +Z); turn it to walk into the museum (+Y)
    rig = next((o for o in bpy.context.scene.objects if o.type == "ARMATURE"), None)
    if rig is not None:
        walk = next(a for a in bpy.data.actions if a.name.startswith("Walk"))
        rig.animation_data_create()
        for t in rig.animation_data.nla_tracks:
            t.mute = True
        rig.animation_data.action = walk
        bpy.context.scene.frame_set(8)


def camera(name, loc, target, lens=24.0, ortho=None):
    cam = bpy.data.cameras.new(name)
    cam.lens = lens
    cam.clip_end = 300
    if ortho:
        cam.type = "ORTHO"
        cam.ortho_scale = ortho
    o = bpy.data.objects.new(name, cam)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o


ix, iy = L.INSTALLATION_2026
D = {b["id"]: b for b in L.BANDS}
VIEWS = {
    "eye_entry": ((0.0, L.FRONT_Y - 1.5, 1.65), (0.0, L.FRONT_Y + 14.0, 3.2), 20.0),
    "eye_d2_chronology": ((-13.5, D["D2"]["y0"] + 2.2, 1.65), (6.0, D["D2"]["y0"] + 4.6, 2.6), 20.0),
    "eye_d1_future": ((2.4, D["D1"]["y0"] + 1.5, 1.65), (15.0, D["D1"]["y1"] - 1.0, 2.2), 20.0),
    "eye_ring_2026": ((0.0, iy - 8.5, 1.65), (0.0, iy + 4.0, 3.0), 20.0),
    "eye_passage_p1": ((L.PASSAGES[0]["x"] + 0.4, D["D1"]["y0"] + 2.0, 1.65), (L.PASSAGES[0]["x"], D["D2"]["y1"], 2.4), 20.0),
    "third_person": ((0.0, L.FRONT_Y + 1.0, 2.55), (0.0, L.FRONT_Y + 9.0, 1.2), 26.0),
    "route_overview": ((-14.6, L.FRONT_Y + 1.6, 5.0), (4.0, L.BACK_Y - 8.0, 1.0), 16.0),
    "upward_membrane": ((-4.0, D["D2"]["y0"] - 2.0, 1.6), (-6.3, L.COURTS[0]["y0"] + 2.0, 7.0), 16.0),
    # nuit baa annexes
    "eye_door_link": ((L.DOOR_ANNEX["x"] + 0.3, L.FRONT_Y + 2.6, 1.65), (L.DOOR_ANNEX["x"], L.DOOR_ANNEX["ante_y1"], 1.4), 20.0),
    "eye_door_past": ((L.DOOR_ANNEX["x"] + 0.9, L.DOOR_ANNEX["link_y1"] - 0.4, 1.65), (L.DOOR_ANNEX["x"], L.DOOR_ANNEX["ante_y1"], 1.3), 18.0),
    "eye_ch1_link": ((L.CH1_ANNEX["x"] + 0.5, L.BACK_Y - 3.4, 1.65), (L.CH1_ANNEX["x"], L.CH1_ANNEX["room_y1"], 1.6), 20.0),
}
for name, (loc, target, lens) in VIEWS.items():
    if ONLY and name not in ONLY.split(","):
        continue
    scene.camera = camera("CAM_" + name, loc, target, lens)
    scene.render.filepath = os.path.join(OUT, name + ".jpg")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", scene.render.filepath)

if not ONLY or "plan" in ONLY.split(","):
    # plan with the membrane hidden
    for o in bpy.data.objects:
        if o.name in ("OS_Structure", "OS_Skylight_Diffusers"):
            o.hide_render = True
    y0, y1 = L.DOOR_ANNEX["beyond_y1"] - 0.6, L.CH1_ANNEX["room_y1"] + 0.6
    cx, cy = (L.SEG_X0 + L.SEG_X1) / 2, (y0 + y1) / 2
    scene.camera = camera("CAM_plan", (cx, cy, 40.0), (cx, cy + 0.001, 0.0), ortho=(y1 - y0) * 1.02)
    scene.render.resolution_x, scene.render.resolution_y = 900, 1300
    scene.render.filepath = os.path.join(OUT, "plan.jpg")
    bpy.ops.render.render(write_still=True)
    print("RENDERED plan")
