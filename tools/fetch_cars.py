# Downloads the CC-BY cars and writes lean copies to models/. Credits go to models/credits.json.
import re,subprocess,json,struct,os,tempfile
def curl(u): return subprocess.run(['curl','-sfL','--compressed',u],capture_output=True).stdout
def parse(b):
    n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]),b[28+n:]
CT={5121:1,5123:2,5125:4,5126:4};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def lean(b,keep): # keep only positions, normals and indices of the wanted nodes; no textures
    j,B=parse(b);out=b'';views=[];acc=[]
    def copy(i):
        nonlocal out
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];sz=CT[a['componentType']]*NC[a['type']];st=v.get('byteStride') or sz;o=v.get('byteOffset',0)+a.get('byteOffset',0)
        d=B[o:o+sz*a['count']] if st==sz else b''.join(B[o+k*st:o+k*st+sz] for k in range(a['count']))
        out+=b'\0'*(-len(out)%4);views.append(dict(buffer=0,byteOffset=len(out),byteLength=len(d)));out+=d
        n={k:a[k] for k in('componentType','count','type','min','max','normalized') if k in a};n['bufferView']=len(views)-1;acc.append(n);return len(acc)-1
    mats=[dict(name=m.get('name') or 'Trim',pbrMetallicRoughness={k:v for k,v in m.get('pbrMetallicRoughness',{}).items() if k in('baseColorFactor','metallicFactor','roughnessFactor')}) for m in j['materials']]
    parent={c:i for i,n in enumerate(j['nodes']) for c in n.get('children',[])};meshes=[]
    for i,n in enumerate(j['nodes']):
        if 'mesh' not in n: continue
        nm=n.get('name') or 'Tire_'+(j['nodes'][parent[i]].get('name','') if i in parent else ''); n['name']=nm
        if not keep(nm): n.pop('mesh');continue
        ps=[]
        for p in j['meshes'][n['mesh']]['primitives']:
            if p.get('mode',4)!=4: continue
            q=dict(attributes={k:copy(p['attributes'][k]) for k in('POSITION','NORMAL') if k in p['attributes']},material=p.get('material',0))
            if 'indices' in p:q['indices']=copy(p['indices'])
            ps.append(q)
        meshes.append(dict(name=nm,primitives=ps));n['mesh']=len(meshes)-1
    for n in j['nodes']: n.pop('extensions',None)
    out+=b'\0'*(-len(out)%4);J=dict(asset=dict(version='2.0'),scene=j.get('scene',0),scenes=j['scenes'],nodes=j['nodes'],meshes=meshes,materials=mats,accessors=acc,bufferViews=views,buffers=[dict(byteLength=len(out))])
    for s in J['scenes']: s.pop('extensions',None)
    J=json.dumps(J,separators=(',',':')).encode();J+=b' '*(-len(J)%4);return struct.pack('<4sII',b'glTF',2,28+len(J)+len(out))+struct.pack('<I4s',len(J),b'JSON')+J+struct.pack('<I4s',len(out),b'BIN\0')+out
cr=[c for c in json.load(open('models/credits.json')) if 'CC0' in c['licence']]
def save(n,b,title,url,lic):
    open(f'models/{n}.glb','wb').write(b);cr.append(dict(file=n+'.glb',title=title,url=url,licence=lic));j,_=parse(b);A=j['accessors']
    print(n,len(b)//1024,'K',[(x.get('name'),[(A[p['indices']]['count']//3 if 'indices' in p else A[p['attributes']['POSITION']]['count']//3,j['materials'][p.get('material',0)].get('name'),[round(v,2) for v in j['materials'][p.get('material',0)].get('pbrMetallicRoughness',{}).get('baseColorFactor',[])]) for p in x['primitives']]) for x in j['meshes']][:14 if n!='concept' else 3],'img',len(j.get('images',[])))
K='https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept'
b=curl('https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CarConcept/GLB/CarConcept.glb')
drop=re.compile(r'^Interior|Wiper|Interior\d|License|^Engine|HoodUnder|BrakePad|Emblem|Axles')
save('concept',lean(b,lambda n:not drop.search(n)),'Car Concept by Eric Chadwick and Unity Fan, trimmed, logos removed',K,'CC-BY 4.0')
for n,i in dict(roadster='dggOiBLYyuR',muscle='t8njpnyrxg',wedge='7tPSW5UYD20').items():
    s=curl('https://poly.pizza/m/'+i).decode();g=re.search(r'https://static\.poly\.pizza/[0-9a-zA-Z_-]+(?:/[0-9a-zA-Z_-]+)*\.glb',s);l=re.search(r'"Licence":"([^"]*)"',s);t=re.search(r'<title[^>]*>([^<]*)',s)
    if not g: print('no glb',n,re.findall(r'https://static[^"]{0,90}',s)[:4]);continue
    save(n,curl(g[0]),t[1],'https://poly.pizza/m/'+i,l[1])
json.dump(cr,open('models/credits.json','w'),indent=1)
