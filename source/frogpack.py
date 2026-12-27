# Packs Polyfork's Frog (https://polyfork.dev/cdn/frog-base.glb, CC BY 4.0) into src/frog-data.js: his own mesh, colours, bones and weights, with rounded shading. python3 frogpack.py frog.glb
import json,struct,sys,base64,numpy as np
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[28+n:]
T={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(i):
  a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];t=np.dtype(T[a['componentType']]);c=C[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride',t.itemsize*c);r=np.lib.stride_tricks.as_strided(np.frombuffer(B,np.uint8,offset=o,count=s*(a['count']-1)+t.itemsize*c),(a['count'],t.itemsize*c),(s,1)).copy().view(t).reshape(a['count'],c)
  if a.get('normalized'): r=r.astype(np.float32)/np.iinfo(t).max
  return r
P=J['meshes'][0]['primitives'][0];A=P['attributes'];p=acc(A['POSITION']).astype(np.float64);c=acc(A['COLOR_0'])[:,:3].astype(float);j=acc(A['JOINTS_0']);w=acc(A['WEIGHTS_0']).astype(float)
if 'indices' in P: ix=acc(P['indices']).ravel();p,c,j,w=p[ix],c[ix],j[ix],w[ix]
S=J['skins'][0]['joints'];N=J['nodes'];par={k:i for i,q in enumerate(N) for k in q.get('children',[])}
bones=[[N[i]['name'],S.index(par[i]) if par.get(i) in S else -1,[round(x,5) for x in N[i].get('translation',[0,0,0])]] for i in S]
t=p.reshape(-1,3,3);fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);L=np.linalg.norm(fn,axis=1,keepdims=True);un=fn/np.maximum(L,1e-12)
key=[tuple(x) for x in np.round(p*2e4).astype(int)];G={}
for i,k in enumerate(key):G.setdefault(k,[]).append(i//3)
nm=np.zeros_like(p)
for i,k in enumerate(key):
  f=G[k];u=un[i//3];s=np.zeros(3)
  for q in f:
    if un[q]@u>.35:s+=fn[q]
  nm[i]=s/max(np.linalg.norm(s),1e-12)
D={};idx=[];sel=[]
for i in range(len(p)):
  k=(key[i],tuple(np.round(c[i]*250).astype(int)),tuple(np.round(nm[i]*20).astype(int)),tuple(j[i]))
  if k not in D:D[k]=len(sel);sel.append(i)
  idx.append(D[k])
p,c,nm,j,w=p[sel],c[sel],nm[sel],j[sel],w[sel];m=float(np.abs(p).max());w8=np.round(w/w.sum(1,keepdims=True)*255).astype(int);w8[np.arange(len(w8)),w8.argmax(1)]+=255-w8.sum(1)
e=lambda a,t:base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()
srgb=np.where(c<=.0031308,c*12.92,1.055*np.power(np.maximum(c,1e-9),1/2.4)-.055)
open('src/frog-data.js','w').write('// Frog by Polyfork (https://polyfork.dev/asset/frog-base), CC BY 4.0. Written by frogpack.py\nexport default '+json.dumps(dict(n=len(p),m=m,p=e(np.round(p/m*32767),'<i2'),q=e(np.round(nm*127),'i1'),c=e(np.clip(np.round(srgb*255),0,255),'u1'),j=e(j,'u1'),w=e(w8,'u1'),i=e(idx,'<u2'),b=bones),separators=(',',':')))
print(len(p),len(idx)//3,m,p.min(0),p.max(0));import collections;print(collections.Counter(tuple(np.round(x*255).astype(int)) for x in srgb).most_common(9))
