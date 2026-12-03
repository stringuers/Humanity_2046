from PIL import Image, ImageDraw
import math, os

OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','public','icons')  # portable (CL-001)
os.makedirs(OUT,exist_ok=True)
S=1024
im=Image.new('RGB',(S,S),'#173D2E')
d=ImageDraw.Draw(im)
# Quiet limestone halo and a bronze memory orbit.
d.ellipse((112,112,912,912),fill='#1D4735',outline='#C4A46C',width=12)
d.ellipse((210,210,814,814),outline='#8F805B',width=5)
d.arc((270,155,754,855),start=72,end=286,fill='#E3C98E',width=7)
# A growing archival tree: trunk, branches, and recovered memories.
d.polygon([(485,760),(539,760),(530,454),(501,380),(489,498)],fill='#C4A46C')
branches=[((510,585),(365,450)),((512,548),(659,414)),((507,492),(420,338)),((518,492),(571,302)),((514,635),(680,560))]
for a,b in branches:
    d.line((a,b),fill='#C4A46C',width=20)
    d.ellipse((b[0]-13,b[1]-13,b[0]+13,b[1]+13),fill='#C4A46C')
leaves=[(347,425,34),(668,391,42),(407,314,31),(581,282,38),(694,546,30),(490,365,28),(590,496,25),(389,545,24)]
for i,(x,y,r) in enumerate(leaves):
    fill='#F4EFE4' if i%3 else '#D6B878'
    d.ellipse((x-r,y-r,x+r,y+r),fill=fill)
    d.ellipse((x-r//2,y-r//2,x+r//2,y+r//2),fill='#2D5A43')
# Base and three archive memory points.
d.arc((320,650,704,842),start=0,end=180,fill='#E3C98E',width=9)
for a in (0,120,240):
    x=512+342*math.cos(math.radians(a));y=512+342*math.sin(math.radians(a))
    d.ellipse((x-14,y-14,x+14,y+14),fill='#F4EFE4')
for size in (192,512):
    im.resize((size,size),Image.Resampling.LANCZOS).save(os.path.join(OUT,f'icon-{size}.png'),optimize=True)
print('ICONS_CREATED')
