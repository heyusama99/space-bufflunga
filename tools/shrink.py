# Shrinks textures inside models/*.glb to 512 px and drops normal/roughness maps the game does not use.
import json,struct,io,glob
from PIL import Image
for f in sorted(glob.glob('models/*.glb')):
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:];
    if not j.get('images'): continue
    for m in j['materials']:
        for k in('normalTexture','occlusionTexture','emissiveTexture'): m.pop(k,None)
        m.get('pbrMetallicRoughness',{}).pop('metallicRoughnessTexture',None); m.pop('extensions',None)
    used={j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source'] for m in j['materials'] if 'baseColorTexture' in m.get('pbrMetallicRoughness',{})}
    iv={im['bufferView']:i for i,im in enumerate(j['images']) if 'bufferView' in im};out=b''
    for k,v in enumerate(j['bufferViews']):
        d=B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
        if k in iv:
            a=Image.open(io.BytesIO(d));a=a if iv[k] in used else Image.new('RGB',(1,1));
            a=a.convert('RGBA' if a.mode in('RGBA','LA','P') else 'RGB')
            if a.mode=='RGBA' and a.getchannel('A').getextrema()[0]==255:a=a.convert('RGB')
            a.thumbnail((512,512));o=io.BytesIO();a.save(o,'PNG',optimize=True);
            if len(o.getvalue())<len(d) or iv[k] not in used: d=o.getvalue();j['images'][iv[k]]['mimeType']='image/png'
        out+=b'\0'*(-len(out)%4);v['byteOffset']=len(out);v['byteLength']=len(d);out+=d
    out+=b'\0'*(-len(out)%4);j['buffers'][0]['byteLength']=len(out)
    J=json.dumps(j,separators=(',',':')).encode();J+=b' '*(-len(J)%4)
    r=struct.pack('<4sII',b'glTF',2,28+len(J)+len(out))+struct.pack('<I4s',len(J),b'JSON')+J+struct.pack('<I4s',len(out),b'BIN\0')+out
    if len(r)<len(b): open(f,'wb').write(r);print(f,len(b)//1024,'->',len(r)//1024)
