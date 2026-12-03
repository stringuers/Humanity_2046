import bpy, math, os, sys
from mathutils import Vector

ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))  # portable (CL-001)
OUT=os.path.join(ROOT,'blender','inspection')
os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT,'blender','scenes','memory-of-tomorrow.blend'))
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=16
scene.cycles.use_denoising=True
scene.render.resolution_x=800
scene.render.resolution_y=800
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.film_transparent=False
cam=scene.camera
cam.data.lens=42
cam.data.clip_start=.1
cam.data.clip_end=300


def shot(name, position, target, lens=42):
    cam.location=position
    cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=lens
    scene.render.filepath=os.path.join(OUT,name+'.png')
    bpy.ops.render.render(write_still=True)
    print('SHOT',name)

center=Vector((0,5,0))
for i in range(8):
    a=2*math.pi*i/8
    shot(f'orbit_{i:02d}',(center.x+64*math.cos(a),center.y+64*math.sin(a),48),center,42)
shot('top',(0,5,92),(0,5,0),42)

regions=[('hall',(0,0,2.2),20),('walk',(0,29,2.2),19),('forum',(0,-28,2.2),18)]
for name,target,radius in regions:
    for i in range(5):
        a=2*math.pi*i/5-math.pi/2
        shot(f'{name}_detail_{i:02d}',(target[0]+radius*math.cos(a),target[1]+radius*math.sin(a),9),target,40)
shot('hero_hall',(0,-11.8,3.6),(0,3,3.0),24)
shot('hero_walk',(0,16.5,3.1),(0,33,2.2),24)
shot('hero_forum',(0,-18,3.4),(0,-28,2.2),25)
print('RENDER_SET_COMPLETE')
