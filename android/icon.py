# Draws the launcher icon.
from PIL import Image,ImageDraw
import math
S=768;im=Image.new('RGBA',(S,S),(0,0,0,0));bg=Image.new('RGB',(S,S),'#2f9bf0');d=ImageDraw.Draw(bg)
d.ellipse((470,70,690,290),fill='#ffd21f')
P=[(x,330+330*(math.sin((x-40)/S*math.pi)**1.0 if 40<x<S-30 else 0)) for x in range(-10,600,4)]
P=[(x,250+ (330-( (x-330)/340)**2*330)) for x in range(-20,640,4)]
d.polygon(P+[(640,S),(-20,S)],fill='#ff6a13');d.line(P,fill='#ffffff',width=26,joint='curve');d.rectangle((0,690,S,S),fill='#6ccb4b')
c=Image.new('RGBA',(360,220),(0,0,0,0));k=ImageDraw.Draw(c)
k.rounded_rectangle((20,90,340,160),26,fill='#e8262d');k.polygon([(80,95),(120,36),(230,36),(285,95)],fill='#e8262d');k.polygon([(105,90),(130,52),(172,52),(172,90)],fill='#dff2ff');k.polygon([(186,90),(186,52),(222,52),(255,90)],fill='#dff2ff')
for x in(95,265):k.ellipse((x-38,122,x+38,198),fill='#1b1f3a');k.ellipse((x-16,144,x+16,176),fill='#ffffff')
k.polygon([(20,100),(-10+10,125),(20,150)],fill='#ffd21f')
c=c.resize((468,286),Image.LANCZOS).rotate(27,expand=True,resample=Image.BICUBIC);bg.paste(c,(270,130),c)
m=Image.new('L',(S,S),0);ImageDraw.Draw(m).rounded_rectangle((20,20,S-20,S-20),170,fill=255);im.paste(bg,(0,0),m)
im.resize((192,192),Image.LANCZOS).save('android/res/mipmap-xxxhdpi/ic.png');im.resize((96,96),Image.LANCZOS).save('android/res/mipmap-xhdpi/ic.png');im.resize((512,512),Image.LANCZOS).save('android/icon-512.png')
