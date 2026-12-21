# Drops animations the game never plays, and the data only they used. Run before pack.py.
import json,struct,re
KEEP={'cash':r'\|(Idle|Idle_Neutral|Idle_Gun_Pointing|HitRecieve)$','zombie':r'^(Idle|HitReact)$','bot':r'^$','dragon':r'Fast_Fly'}
for k,rx in KEEP.items():
    f=f'models/{k}.glb';b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:]
    j['animations']=[a for a in j.get('animations',[]) if re.search(rx,a['name'])]
    if not j['animations']: del j['animations']
    ua=set()
    def acc(o,key=None):
        if isinstance(o,dict):
            for q,v in o.items():
                if q in('POSITION','NORMAL','TANGENT','TEXCOORD_0','TEXCOORD_1','COLOR_0','COLOR_1','JOINTS_0','WEIGHTS_0','indices','inverseBindMatrices','input','output') and isinstance(v,int): ua.add(v)
                else: acc(v)
        elif isinstance(o,list): [acc(v) for v in o]
    for q in('meshes','skins','animations'): acc(j.get(q,[]))
    am={o:i for i,o in enumerate(sorted(ua))};j['accessors']=[j['accessors'][o] for o in sorted(ua)]
    def re_(o):
        if isinstance(o,dict):
            for q,v in list(o.items()):
                if q in('POSITION','NORMAL','TANGENT','TEXCOORD_0','TEXCOORD_1','COLOR_0','COLOR_1','JOINTS_0','WEIGHTS_0','indices','inverseBindMatrices','input','output') and isinstance(v,int): o[q]=am[v]
                else: re_(v)
        elif isinstance(o,list): [re_(v) for v in o]
    for q in('meshes','skins','animations'): re_(j.get(q,[]))
    uv=sorted({a['bufferView'] for a in j['accessors'] if 'bufferView' in a}|{i['bufferView'] for i in j.get('images',[]) if 'bufferView' in i});vm={o:i for i,o in enumerate(uv)};out=b'';nv=[]
    for o in uv:
        v=j['bufferViews'][o];s=v.get('byteOffset',0);d=B[s:s+v['byteLength']];out+=b'\0'*(-len(out)%4);v['byteOffset']=len(out);out+=d;nv.append(v)
    j['bufferViews']=nv
    for a in j['accessors']+j.get('images',[]):
        if 'bufferView' in a:a['bufferView']=vm[a['bufferView']]
    out+=b'\0'*(-len(out)%4);j['buffers'][0]['byteLength']=len(out);J=json.dumps(j,separators=(',',':')).encode();J+=b' '*(-len(J)%4)
    r=struct.pack('<4sII',b'glTF',2,28+len(J)+len(out))+struct.pack('<I4s',len(J),b'JSON')+J+struct.pack('<I4s',len(out),b'BIN\0')+out
    open(f,'wb').write(r);print(f,len(b)//1024,'->',len(r)//1024)
