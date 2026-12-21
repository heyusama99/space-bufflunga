# Packs models/*.glb into two JSON files of base64 strings that the game loads. Run after changing any model.
import glob,base64,json,os
P=[{},{}];z=[0,0]
for f in sorted(glob.glob('models/*.glb'),key=os.path.getsize,reverse=True):
    i=z.index(min(z));P[i][os.path.basename(f)[:-4]]=base64.b64encode(open(f,'rb').read()).decode();z[i]+=os.path.getsize(f)
for i in(0,1): json.dump(P[i],open(f'models/pack{i+1}.json','w'),separators=(',',':'),sort_keys=True)
js=open('js/assets.js').read();import re
tot=sum(os.path.getsize(f'models/pack{i}.json') for i in(1,2))
open('js/assets.js','w').write(re.sub(r'const TOTAL = \d+','const TOTAL = %d'%tot,js));print(tot)
