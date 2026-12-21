# Stores normals, colours, texture coordinates and weights in fewer bytes and drops data no material uses.
# Safe to run again. Run after shrink.py and strip.py, before pack.py.
import json,struct,glob,os
import numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
tot=[0,0]
for f in sorted(glob.glob('models/*.glb')):
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:];A=j['accessors'];V=j['bufferViews']
    if any('sparse' in a for a in A): print('skip',f);continue
    def read(i):
        a=A[i];v=V[a['bufferView']];d=CT[a['componentType']];c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);w=np.dtype(d).itemsize*c;st=v.get('byteStride',w)
        if st==w: return np.frombuffer(B,d,a['count']*c,o).reshape(-1,c)
        return np.stack([np.frombuffer(B,d,c,o+k*st) for k in range(a['count'])])
    used={};out=bytearray();nA=[];nV=[]
    def emit(arr,a,target=None,stride=None):
        while len(out)%4: out.append(0)
        raw=arr.tobytes();v={'buffer':0,'byteOffset':len(out),'byteLength':len(raw)}
        if target: v['target']=target
        if stride: v['byteStride']=stride
        out.extend(raw);nV.append(v);a=dict(a);a['bufferView']=len(nV)-1;a.pop('byteOffset',None);nA.append(a);return len(nA)-1
    def pad4(x): return np.concatenate([x,np.zeros((len(x),4-x.shape[1]),x.dtype)],1) if x.shape[1]%4 else x
    def conv(i,k):
        if (i,k) in used: return used[i,k]
        x=read(i);a=A[i];t=34962;s=None
        if k=='NORMAL' and a['componentType']==5126: y=pad4(np.round(np.clip(x,-1,1)*127).astype(np.int8));a=dict(a,componentType=5120,normalized=True);a.pop('min',0);a.pop('max',0);s=4
        elif k=='COLOR_0' and a['componentType'] in(5126,5123): m=1 if a['componentType']==5126 else 65535;y=pad4(np.round(np.clip(x/m,0,1)*255).astype(np.uint8));a=dict(a,componentType=5121,normalized=True);a.pop('min',0);a.pop('max',0);s=4
        elif k=='WEIGHTS_0' and a['componentType']==5126: y=np.round(np.clip(x,0,1)*255).astype(np.uint8);a=dict(a,componentType=5121,normalized=True);a.pop('min',0);a.pop('max',0);s=4
        elif k=='TEXCOORD_0' and a['componentType']==5126 and x.min()>=0 and x.max()<=1: y=np.round(x*65535).astype(np.uint16);a=dict(a,componentType=5123,normalized=True);a.pop('min',0);a.pop('max',0);s=4
        elif k=='indices' and a['componentType']==5125 and x.max()<65535: y=x.astype(np.uint16);a=dict(a,componentType=5123);t=34963
        elif k=='indices': y=x;t=34963
        elif k in('anim','ibm'): y=x;t=None
        else:
            y=x
            if x.shape[1]*x.dtype.itemsize%4: y=pad4(x);s=y.shape[1]*x.dtype.itemsize
        used[i,k]=emit(np.ascontiguousarray(y),a,t,s);return used[i,k]
    mats=j.get('materials',[])
    for m in j['meshes']:
        assert not any(m.get('weights') or []),f
        m.pop('weights',None)
        for p in m['primitives']:
            tex='baseColorTexture' in mats[p['material']].get('pbrMetallicRoughness',{}) if 'material' in p else False
            p['attributes']={k:conv(i,k) for k,i in p['attributes'].items() if k in('POSITION','NORMAL','COLOR_0','JOINTS_0','WEIGHTS_0') or (k=='TEXCOORD_0' and tex)}
            p.pop('targets',None) # shape keys: the game never moves them
            if 'indices' in p: p['indices']=conv(p['indices'],'indices')
    for s in j.get('skins',[]):
        if 'inverseBindMatrices' in s: s['inverseBindMatrices']=conv(s['inverseBindMatrices'],'ibm')
    for an in j.get('animations',[]):
        for s in an['samplers']: s['input']=conv(s['input'],'anim');s['output']=conv(s['output'],'anim')
    for im in j.get('images',[]):
        if 'bufferView' in im:
            v=V[im['bufferView']]
            while len(out)%4: out.append(0)
            d=B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']];nV.append({'buffer':0,'byteOffset':len(out),'byteLength':len(d)});out.extend(d);im['bufferView']=len(nV)-1
    while len(out)%4: out.append(0)
    j['accessors']=nA;j['bufferViews']=nV;j['buffers']=[{'byteLength':len(out)}];e=set(j.get('extensionsUsed',[]))|{'KHR_mesh_quantization'};j['extensionsUsed']=sorted(e);j['extensionsRequired']=sorted(set(j.get('extensionsRequired',[]))|{'KHR_mesh_quantization'})
    J=json.dumps(j,separators=(',',':')).encode();J+=b' '*(-len(J)%4);r=struct.pack('<4sII',b'glTF',2,28+len(J)+len(out))+struct.pack('<I4s',len(J),b'JSON')+J+struct.pack('<I4s',len(out),b'BIN\0')+bytes(out)
    tot[0]+=len(b);tot[1]+=min(len(r),len(b))
    if len(r)<len(b): open(f,'wb').write(r)
print(tot)
