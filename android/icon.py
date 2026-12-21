# Draws the app icon: the old-style rounded icon, the adaptive icon layer (Android 8+), and the 512 px Play Store icon.
from PIL import Image,ImageDraw
import os
def art(S):
    """Sky, sun, curved ramp, grass and a red car, full bleed on an S x S square, with the car inside the middle two thirds."""
    k=S/768;bg=Image.new('RGB',(S,S),'#2f9bf0');d=ImageDraw.Draw(bg)
    d.ellipse((470*k,80*k,670*k,280*k),fill='#ffd21f')
    P=[(x*k,(250+(330-((x-330)/340)**2*330))*k) for x in range(-40,700,4)]
    d.polygon(P+[(700*k,S),(-40*k,S)],fill='#ff6a13');d.line(P,fill='#ffffff',width=int(26*k),joint='curve');d.rectangle((0,700*k,S,S),fill='#6ccb4b')
    c=Image.new('RGBA',(360,220),(0,0,0,0));q=ImageDraw.Draw(c)
    q.rounded_rectangle((20,90,340,160),26,fill='#e8262d');q.polygon([(80,95),(120,36),(230,36),(285,95)],fill='#e8262d');q.polygon([(105,90),(130,52),(172,52),(172,90)],fill='#dff2ff');q.polygon([(186,90),(186,52),(222,52),(255,90)],fill='#dff2ff')
    for x in(95,265):q.ellipse((x-38,122,x+38,198),fill='#1b1f3a');q.ellipse((x-16,144,x+16,176),fill='#ffffff')
    q.polygon([(20,100),(0,125),(20,150)],fill='#ffd21f')
    c=c.resize((int(430*k),int(263*k)),Image.LANCZOS).rotate(27,expand=True,resample=Image.BICUBIC);bg.paste(c,(int(205*k),int(175*k)),c)
    return bg
H=os.path.dirname(os.path.abspath(__file__))
def save(im,p): os.makedirs(os.path.dirname(p),exist_ok=True); im.save(p)
# old-style launcher icon with rounded corners (Android 7 and older launchers)
S=768;m=Image.new('L',(S,S),0);ImageDraw.Draw(m).rounded_rectangle((20,20,S-20,S-20),170,fill=255);r=Image.new('RGBA',(S,S),(0,0,0,0));r.paste(art(S),(0,0),m)
for n,px in(('mipmap-xhdpi',96),('mipmap-xxhdpi',144),('mipmap-xxxhdpi',192)): save(r.resize((px,px),Image.LANCZOS),f'{H}/res/{n}/ic.png')
# adaptive icon: 108 dp layer, the launcher crops it to its own shape
for n,px in(('mipmap-xhdpi',216),('mipmap-xxhdpi',324),('mipmap-xxxhdpi',432)): save(art(px),f'{H}/res/{n}/ic_fg.png')
os.makedirs(f'{H}/res/mipmap-anydpi-v26',exist_ok=True)
open(f'{H}/res/mipmap-anydpi-v26/ic.xml','w').write('<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n  <background android:drawable="@color/icon_bg"/>\n  <foreground android:drawable="@mipmap/ic_fg"/>\n</adaptive-icon>\n')
open(f'{H}/res/values/colors.xml','w').write('<resources><color name="icon_bg">#2f9bf0</color></resources>\n')
# Play Store icon: 512 x 512, square, Google Play rounds the corners itself
save(art(512),f'{H}/store/icon-512.png')
