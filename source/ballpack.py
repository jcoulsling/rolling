# Packs the hamster, the goldfish, his bowl, the clear ball and the bionic arms into src/ball-data.js. python3 ballpack.py <folder with the models>
# Hamster and Goldfish: Poly by Google, CC BY. Fishbowl: Skywolf Game Studios, CC BY 4.0. Glass marble, clockwork finger rod and gripper, chain, concert bass drum, war drum: Polyfork, CC BY 4.0.
import json,struct,sys,base64,io,os,numpy as np
from PIL import Image
D=sys.argv[1]
def load(f):
  b=open(os.path.join(D,f),'rb').read()
  if b[:4]==b'glTF':
    n=struct.unpack('<I',b[12:16])[0];return json.loads(b[20:20+n]),[b[28+n:]]
  J=json.loads(b);return J,[base64.b64decode(x['uri'].split(',')[1]) for x in J['buffers']]
T={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(J,B,i):
  a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];t=np.dtype(T[a['componentType']]);c=C[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride') or t.itemsize*c
  r=np.lib.stride_tricks.as_strided(np.frombuffer(B[v.get('buffer',0)],np.uint8,offset=o,count=s*(a['count']-1)+t.itemsize*c),(a['count'],t.itemsize*c),(s,1)).copy().view(t).reshape(a['count'],c)
  return r.astype(np.float32)/np.iinfo(t).max if a.get('normalized') else r
S=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.power(np.maximum(c,1e-9),1/2.4)-.055)
def tris(f,want=None):
  J,B=load(f);ps=[];cs=[]
  nm={n['mesh']:n.get('name','') for n in J['nodes'] if 'mesh' in n}
  for mi,m in enumerate(J['meshes']):
    for P in m['primitives']:
      if want and not any(w in (m.get('name') or '')+' '+nm.get(mi,'') for w in want):continue
      A=P['attributes'];p=acc(J,B,A['POSITION']).astype(float);n=len(p)
      M=J.get('materials',[{}])[P.get('material',0)] if 'materials' in J else {};q=M.get('pbrMetallicRoughness',{})
      if 'COLOR_0' in A and J['accessors'][A['COLOR_0']]['count']:c=S(acc(J,B,A['COLOR_0'])[:,:3].astype(float))
      elif 'baseColorTexture' in q:
        im=J['images'][J['textures'][q['baseColorTexture']['index']]['source']];v=J['bufferViews'][im['bufferView']] if 'bufferView' in im else None
        raw=B[0][v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] if v else base64.b64decode(im['uri'].split(',')[1])
        px=np.asarray(Image.open(io.BytesIO(raw)).convert('RGB'));uv=acc(J,B,A['TEXCOORD_0']);c=px[np.clip((uv[:,1]%1*px.shape[0]).astype(int),0,px.shape[0]-1),np.clip((uv[:,0]%1*px.shape[1]).astype(int),0,px.shape[1]-1)]/255
      else:c=np.tile(S(np.array(q.get('baseColorFactor',[1,1,1,1])[:3])),(n,1))
      if 'indices' in P:ix=acc(J,B,P['indices']).ravel();p,c=p[ix],c[ix]
      ps.append(p);cs.append(c)
  return np.concatenate(ps),np.concatenate(cs)
def parts(p):
  k=[tuple(x) for x in np.round(p/np.abs(p).max()*1e5).astype(int)];par={}
  def f(x):
    while par.setdefault(x,x)!=x:x=par[x]
    return x
  for i in range(0,len(p),3):
    for j in(1,2):par[f(k[i+j])]=f(k[i])
  d={}
  for i in range(len(p)):d.setdefault(f(k[i]),[]).append(i)
  return list(d.values())
out={};e=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
def put(k,p,c):
  m=float(np.abs(p).max());u,ix=np.unique(np.round(c*255).astype(int).reshape(-1,3,3)[:,0],axis=0,return_inverse=True)
  out[k]=dict(n=len(p),m=round(m,5),p=e(np.round(p/m*32767),'<i2'),c=['#%02x%02x%02x'%tuple(x) for x in u],i=e(ix.ravel(),'u1'));print(k,len(p)//3,p.min(0).round(3),p.max(0).round(3),len(u))
# the way a part was built is a little turned: stand it up along z again, from the directions most of its faces look in
def level(p,c):
  t=p.reshape(-1,3,3);n=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);L=np.linalg.norm(n,axis=1);u=n/np.maximum(L,1e-15)[:,None]
  def near(d,cos):
    d=np.array(d,float)
    for _ in range(12):
      s=u@d;w=L*(np.abs(s)>cos)*np.sign(s);d=(u*w[:,None]).sum(0);d/=np.linalg.norm(d)
    return d
  z=near([0,0,1],.93);x=near([1,0,0],.93);x-=z*(x@z);x/=np.linalg.norm(x);y=np.cross(z,x);R=np.stack([x,y,z]);print('  axis',z.round(3),x.round(3));q=p@R.T;q-=(q.min(0)+q.max(0))/2;q[:,2]-=q[:,2].min();return q,c
p,c=tris('h2.glb');mid=(p.min(0)+p.max(0))/2;p-=[mid[0],0,mid[2]]
leg=[];rest=[]
for g in parts(p):
  q=p[g];(leg if q[:,1].max()<-5 and len(g)<200 else rest).append(g)
print('legs',len(leg),[p[g].min(0).round(1).tolist()+p[g].max(0).round(1).tolist() for g in leg])
r=sorted(i for g in rest for i in g);k=1/111.67;put('ham',p[r]*k,c[r])
for g in sorted(leg,key=lambda g:(-p[g][:,2].mean(),-p[g][:,0].mean())):
  q=p[g]*k;h=[q[:,0].mean(),q[:,1].max(),q[:,2].mean()];n=len([x for x in out if x[0]=='l']);put('l%d'%n,q-h,c[g]);out['l%d'%n]['h']=[round(float(x),4) for x in h]
p,c=tris('gold.glb');mid=(p.min(0)+p.max(0))/2;put('fish',(p-[0,mid[1],mid[2]])/577.33,c)
p,c=tris('bowl.glb',['Glass']);w,wc=tris('bowl.glb',['Water']);f=lambda q:np.stack([q[:,0],q[:,2],-q[:,1]],1);p=f(p);w=f(w);mid=(p.min(0)+p.max(0))/2;h=(p.max(0)-p.min(0))/2
put('bowl',(p-mid)/h,c);print(' max r',np.linalg.norm((p-mid)/h,axis=1).max());put('water',(w-mid)/h,wc)
p,c=tris('glass-marble.glb',['glass']);p/=np.linalg.norm(p,axis=1).max();put('ball',p,c)
p,c=tris('chain-segment.glb');p-=(p.min(0)+p.max(0))/2;put('chain',np.stack([p[:,1],p[:,2],p[:,0]],1),c)
for k,f in(('rod','mechanical-finger-extender-rod-124d5d.glb'),('grip','mechanical-finger-extender-gripper-a7c16b.glb')):p,c=level(*tris(f));put(k,p*20,c)
# the hand drum: the body of the concert bass drum without its hardware, made as thin as a frame drum, and one of the plain wooden sticks of the war drum
p,c=tris('concert-bass-drum-88ee8e.glb',['drum-body']);p/=.4721;p[:,2]*=.3;put('drum',p,c)
p,c=tris('war-drum-on-stand-cbb91a.glb',['bachi-pair']);k=p[:,0]>0;p,c=p[k],c[k];p-=(p.min(0)+p.max(0))/2;p/=.67;put('stick',p,c)
open('src/ball-data.js','w').write('// Hamster and Goldfish: Poly by Google, CC BY. Fishbowl: Skywolf Game Studios, CC BY 4.0. Glass ball, arms and chain: Polyfork, CC BY 4.0. Written by ballpack.py\nexport default '+json.dumps(out,separators=(',',':')));print(os.path.getsize('src/ball-data.js'))
