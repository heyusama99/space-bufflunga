# Cuts the app's icons from two renders of tools/store/icon.html (see tools/store/README.md):
#   python3 icon.py icon.png icon-wide.png     1024 px each; the wide one (?z=.64) has the extra margin Android's icon shapes cut off
from PIL import Image, ImageDraw
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); full, wide = (Image.open(p).convert('RGB') for p in sys.argv[1:3])
def save(im, p): os.makedirs(os.path.dirname(p), exist_ok=True); im.save(p, optimize=True)
S = 768; m = Image.new('L', (S, S), 0); ImageDraw.Draw(m).rounded_rectangle((20, 20, S - 20, S - 20), 170, fill=255); r = Image.new('RGBA', (S, S), (0, 0, 0, 0)); r.paste(full.resize((S, S), Image.LANCZOS), (0, 0), m)
for n, px in (('mipmap-xhdpi', 96), ('mipmap-xxhdpi', 144), ('mipmap-xxxhdpi', 192)): save(r.resize((px, px), Image.LANCZOS), f'{H}/res/{n}/ic.png')
for n, px in (('mipmap-xhdpi', 216), ('mipmap-xxhdpi', 324), ('mipmap-xxxhdpi', 432)): save(wide.resize((px, px), Image.LANCZOS), f'{H}/res/{n}/ic_fg.png')
open(f'{H}/res/values/colors.xml', 'w').write('<resources><color name="icon_bg">#1f86ff</color></resources>\n')
save(full.resize((512, 512), Image.LANCZOS).convert('RGBA'), f'{H}/store/icon-512.png') # Google Play rounds the corners itself
