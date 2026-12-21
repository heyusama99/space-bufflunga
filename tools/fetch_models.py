# Downloads the CC0 models the game uses from poly.pizza and writes models/credits.json
import re,subprocess,json,struct
M=dict(cash='5EGWBMpuXq',duck='oH3dEdlDpB',gnome='Yy3yuQ4l6r',zombie='VlXjG0N8Eg',banana='TFlEjNafR1',robot='ejDr8lRglP',dino='WAkBnE6ydO',mimic='B8HrWzkuNp',astro='WVliq38EJz',crown='i0PZVuVlYv',
hatch='BG0KAhmGDt',pickup='RUwMItmU4B',racer='EMcTJiXibv',ship='uCeLfsdmNP',
bld1='qOhhGLftam',bld2='otRsYa6pan',bld3='T3oyvK6VEU',sky1='XST1j6kYsL',sky2='obYD8hWLTZ',sky3='PsPe0MzK0E',sky4='JTsKOSB23Y',bld4='yKo7F36Qk2',house1='BH2XHWUNmF',house2='RSwoYSLblu',house3='YDGLLT0emC',
tree1='qZtx0AHhcy',tree3='9nvGuZlbpE',pine2='igSu0cPoBz',palm1='A6cKJYFsIb',palm2='DsrrAYmucG',shroom1='db1tjMhmiA',shroom2='ApDabEFWcs',crystal1='WzWPKHFMkL',crystal2='3saqXqoOti',mineral='STixpWYaTd',rock1='OQvi8PIZ40',rock2='4MUaQTcDdc',rock3='54jZKTAt5p',cactus1='HsEJgRLQWX',cactus2='Da39rzd54k',cloud1='P1cMV8qtN2',cloud2='KdFNOVn1Gf',coins='VaGFKE0n0F',bars='O8IbRMytLf',drill='8uBbH7Dvmb',lander='TVASj3JcDO',
coin='n5nJIQAozN',crate='NlXe0ZJGUd',barrel='1orHe0kCc1',donut='OkXBts8DKG',cone='lAx8JytxGD',barrier='nugx3heueH',pig='1KAexv0Erv',cupcake='XL70IUDIrZ',bot='1gNo5ezvmr',bolt='fUfTnyvYdl',heart='Zj4GUkxCG9',ufo='aNhGga1jGX',dragon='LlwD0QNUPj')
cr=[];tot=0
for n,i in M.items():
    s=subprocess.run(['curl','-sL','https://poly.pizza/m/'+i],capture_output=True,text=True).stdout
    g=re.search(r'https://static\.poly\.pizza/[0-9a-f-]{36}\.glb',s); l=re.search(r'"Licence":"([^"]*)"',s); t=re.search(r'<title[^>]*>([^<]*)',s)
    if not g or not l or 'CC0' not in l[1]: print('SKIP',n,i,l and l[1]);continue
    b=subprocess.run(['curl','-sL','--compressed',g[0]],capture_output=True).stdout
    if b[:4]!=b'glTF': print('BAD',n,b[:20]);continue
    open(f'models/{n}.glb','wb').write(b);tot+=len(b)
    j=json.loads(b[20:20+struct.unpack('<I',b[12:16])[0]]);A=j['accessors']
    tri=sum(A[p['indices']]['count']//3 if 'indices' in p else 0 for m in j['meshes'] for p in m['primitives'])
    prims=sum(len(m['primitives']) for m in j['meshes'])
    print(f"{n:9}{len(b)//1024:6}K tri{tri:6} prims{prims:3} skin{len(j.get('skins',[]))} img{len(j.get('images',[]))} ext{j.get('extensionsRequired','')} {t[1][:50]} anim:{[a.get('name','').split('|')[-1] for a in j.get('animations',[])][:14]}")
    cr.append(dict(file=n+'.glb',title=t[1],url='https://poly.pizza/m/'+i,licence=l[1]))
json.dump(cr,open('models/credits.json','w'),indent=1);print(len(cr),tot//1024,'K')
