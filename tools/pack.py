# GLB 가공: 텍스처 분리·축소, 동작(idle/walk/talk)을 인물별 뼈대에 맞춰 리타깃, 옷 색 변형 생성
import json,struct,io
from PIL import Image
import numpy as np
CT={5126:('f4',4),5123:('u2',2),5121:('u1',1),5125:('u4',4)};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(f):
  b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];return json.loads(b[20:20+n]),b[28+n:]
def acc(g,B,i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];t,s=CT[a['componentType']];c=NC[a['type']]
  o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or s*c
  r=np.lib.stride_tricks.as_strided(np.frombuffer(B,'u1',offset=o)[:st*(a['count']-1)+s*c] if False else np.frombuffer(B,'u1',offset=o),(a['count'],s*c),(st,1))
  return np.frombuffer(r.tobytes(),'<'+t).reshape(a['count'],c).copy()
def qm(a,b):
  x,y,z,w=np.moveaxis(a,-1,0);X,Y,Z,W=np.moveaxis(b,-1,0)
  return np.stack([w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z],-1)
qc=lambda q:q*np.array([-1,-1,-1,1])
def m2q(m):
  m=m/np.linalg.norm(m,axis=0);K=np.array([[m[0,0]-m[1,1]-m[2,2],0,0,0],[m[0,1]+m[1,0],m[1,1]-m[0,0]-m[2,2],0,0],[m[0,2]+m[2,0],m[1,2]+m[2,1],m[2,2]-m[0,0]-m[1,1],0],[m[2,1]-m[1,2],m[0,2]-m[2,0],m[1,0]-m[0,1],m[0,0]+m[1,1]+m[2,2]]])/3
  w,v=np.linalg.eigh(K);return v[:,3]
def rig(g,B):
  s=g['skins'][0];ibm=acc(g,B,s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);N=g['nodes'];par={c:i for i,n in enumerate(N) for c in n.get('children',[])}
  J=s['joints'];W={N[j]['name']:np.linalg.inv(ibm[k]) for k,j in enumerate(J)}
  return dict(names=[N[j]['name'] for j in J],idx={N[j]['name']:j for j in J},par={N[j]['name']:(N[par[j]]['name'] if par.get(j) in J else None) for j in J},bq={k:m2q(m[:3,:3]) for k,m in W.items()},bp={k:m[:3,3] for k,m in W.items()})
def clip(f,fps=15):
  g,B=load(f);r=rig(g,B);a=g['animations'][0];T={}
  dur=max(g['accessors'][s['input']]['max'][0] for s in a['samplers']);t=np.linspace(0,dur,int(dur*fps)+1)
  for c in a['channels']:
    s=a['samplers'][c['sampler']];ti=acc(g,B,s['input'])[:,0];v=acc(g,B,s['output']).astype(float)
    if s.get('interpolation')=='CUBICSPLINE': v=v[1::3]
    if c['target']['path']=='rotation':
      for i in range(1,len(v)):
        if v[i]@v[i-1]<0:v[i]*=-1
    T[g['nodes'][c['target']['node']]['name'],c['target']['path']]=np.stack([np.interp(t,ti,v[:,k]) for k in range(v.shape[1])],-1)
  w={}
  for n in r['names']:
    q=T.get((n,'rotation'));q=np.tile(g['nodes'][r['idx'][n]].get('rotation',[0,0,0,1]),(len(t),1)) if q is None else q/np.linalg.norm(q,axis=1,keepdims=True)
    w[n]=qm(w[r['par'][n]],q) if r['par'][n] else q
  h=T.get(('Hips','translation'));sc=T.get(('Hips','scale'));print(f,'hip scale',None if sc is None else sc[0],'bind hip',r['bp']['Hips'],'t0',h[0],'end',h[-1],'dur',dur)
  if sc is not None:h=h/sc
  if 'mencius' in f:  # 두리번거리는 idle → 평균 자세 근처의 잔잔한 움직임
    for n in w:
      v=w[n]
      for i in range(1,len(v)):
        if v[i]@v[i-1]<0:v[i]*=-1
      v=v.mean(0)*.85+v*.15;w[n]=v/np.linalg.norm(v,axis=1,keepdims=True)
    h=h.mean(0)*.7+h*.3
  # 가슴이 정면(+Z)을 보도록 평균 회전을 뺀다
  d=qm(w['Spine'],qc(r['bq']['Spine']));f3=np.stack([2*(d[:,0]*d[:,2]+d[:,1]*d[:,3]),1-2*(d[:,0]**2+d[:,1]**2)],-1).mean(0);yaw=np.arctan2(f3[0],f3[1]);print('  yaw',np.degrees(yaw))
  q=np.array([0,np.sin(-yaw/2),0,np.cos(yaw/2)]);w={n:qm(np.tile(q,(len(t),1)),v) for n,v in w.items()}
  c_,s_=np.cos(-yaw),np.sin(-yaw);h=np.stack([h[:,0]*c_+h[:,2]*s_,h[:,1],-h[:,0]*s_+h[:,2]*c_],-1)
  return dict(t=t,w=w,h=h,r=r,sc=1)
SRC={'idle':clip('src-glb/mencius.glb'),'walk':clip('src-glb/walk.glb'),'talk':clip('src-glb/talk.glb')}
for name,size in [('mencius',1024),('child',768),('elder',1024),('king',1024),('well',512),('house',1024)]:
  g,B=load(f'src-glb/{name}.glb');im=g['images'][0];v=g['bufferViews'][im['bufferView']]
  tex=Image.open(io.BytesIO(B[v.get('byteOffset',0):][:v['byteLength']])).convert('RGB').resize((size,size),Image.LANCZOS)
  tex.save(f'src-glb/{name}_tex.png');tex.save(f'assets/{name}.jpg',quality=82,optimize=True)
  out=bytearray();bv=[];ac=[]
  def put(arr,typ,target=None,mm=False):
    while len(out)%4:out.append(0)
    c={'f':5126,'u':{1:5121,2:5123,4:5125}.get(arr.dtype.itemsize)}[arr.dtype.kind]
    b={'buffer':0,'byteOffset':len(out),'byteLength':arr.nbytes}
    if target:b['target']=target
    bv.append(b);out.extend(arr.tobytes());a={'bufferView':len(bv)-1,'componentType':c,'count':len(arr),'type':typ}
    if mm:a['min']=[float(x) for x in arr.min(0)];a['max']=[float(x) for x in arr.max(0)]
    ac.append(a);return len(ac)-1
  for m in g['meshes']:
    for p in m['primitives']:
      p['material']=0
      p['attributes']={k:put(acc(g,B,i),g['accessors'][i]['type'],34962,k=='POSITION') for k,i in p['attributes'].items() if k!='TANGENT'}
      p['indices']=put(acc(g,B,p['indices']),'SCALAR',34963)
  anims=[]
  if g.get('skins'):
    r=rig(g,B);g['skins'][0]['inverseBindMatrices']=put(acc(g,B,g['skins'][0]['inverseBindMatrices']),'MAT4')
    for cn,c in SRC.items():
      ch=[];sm=[];ti=put(c['t'].astype('f4')[:,None],'SCALAR',None,True);W={}
      for n in r['names']:
        if n not in c['w']:continue
        W[n]=qm(qm(c['w'][n],qc(c['r']['bq'][n])),r['bq'][n]);p=r['par'][n];q=qm(qc(W[p]),W[n]) if p else W[n]
        q=q/np.linalg.norm(q,axis=1,keepdims=True)
        for i in range(1,len(q)):
          if q[i]@q[i-1]<0:q[i]*=-1
        if n.endswith(('_end','_End')) or n=='headfront':continue
        sm.append({'input':ti,'output':put(q.astype('f4'),'VEC4'),'interpolation':'LINEAR'});ch.append({'sampler':len(sm)-1,'target':{'node':r['idx'][n],'path':'rotation'}})
      k=r['bp']['Hips'][1]/c['r']['bp']['Hips'][1];h=c['h'].copy()
      lin=np.linspace(0,1,len(h))[:,None]*(h[-1]-h[0])*np.array([1,0,1]) if cn=='walk' else 0
      h=(h-lin);h[:,[0,2]]-=h[:,[0,2]].mean(0);h=h*k
      sm.append({'input':ti,'output':put(h.astype('f4'),'VEC3'),'interpolation':'LINEAR'});ch.append({'sampler':len(sm)-1,'target':{'node':r['idx']['Hips'],'path':'translation'}})
      anims.append({'name':cn,'channels':ch,'samplers':sm})
    # 바인드 자세로 노드 초기화
    for n in r['names']:
      nd=g['nodes'][r['idx'][n]];p=r['par'][n];nd['rotation']=[float(x) for x in (qm(qc(r['bq'][p]),r['bq'][n]) if p else r['bq'][n])];nd.pop('scale',None)
      if n=='Hips':nd['translation']=[float(x) for x in r['bp'][n]]
  while len(out)%4:out.append(0)
  G={'asset':{'version':'2.0'},'scene':0,'scenes':g['scenes'],'nodes':g['nodes'],'meshes':g['meshes'],'materials':[{'name':name,'pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.85}}],'accessors':ac,'bufferViews':bv,'buffers':[{'byteLength':len(out)}]}
  if g.get('skins'):G.update(skins=g['skins'],animations=anims)
  j=json.dumps(G,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
  open(f'assets/{name}.glb','wb').write(b'glTF'+struct.pack('<II',2,28+len(j)+len(out))+struct.pack('<I',len(j))+b'JSON'+j+struct.pack('<I',len(out))+b'BIN\0'+bytes(out));print(name,len(out)//1024,'KB')
def hsv(n): return np.asarray(Image.open(f'src-glb/{n}_tex.png').convert('HSV')).astype(float)
def back(a,f): Image.fromarray(np.clip(a,0,255).astype('uint8'),'HSV').convert('RGB').resize((768,768),Image.LANCZOS).save(f'assets/{f}.jpg',quality=80,optimize=True)
a=hsv('mencius');m=(a[...,0]>125)&(a[...,0]<185)&(a[...,1]>45)
for f,h,s,v in [('robe_green',72,.6,1.1),('robe_plum',228,.5,1.0),('robe_rust',12,.75,1.35)]:
  b=a.copy();b[...,0][m]=h;b[...,1][m]*=s;b[...,2][m]*=v;back(b,f)
a=hsv('elder');m=(a[...,0]>10)&(a[...,0]<48)&(a[...,1]<118)
for f,h,s,v in [('hemp_slate',150,85,.62),('hemp_ochre',20,150,.95),('hemp_white',28,14,1.18)]:
  b=a.copy();b[...,0][m]=h;b[...,1][m]=s;b[...,2][m]*=v;back(b,f)
import sys
if 'yaw' in sys.argv:
  for k,c in SRC.items():
    for b in ('Hips','Spine','Head'):
      d=qm(c['w'][b],qc(c['r']['bq'][b]));print(k,b,np.degrees(np.arctan2(2*(d[:,0]*d[:,2]+d[:,1]*d[:,3]),1-2*(d[:,0]**2+d[:,1]**2)))[::8].round())
