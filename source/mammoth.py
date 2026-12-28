# Puts the mammoth into src/beast-data.js: model, skeleton and clips by nevinera (github.com/nevinera/monster-models, CC0). python3 mammoth.py <monster-models>/models/pachyderm/mammoth.glb
import json,struct,sys,base64,os,numpy as np
T={5120:np.int8,5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
S=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.power(np.maximum(c,1e-9),1/2.4)-.055)
e=lambda a:base64.b64encode(a.tobytes()).decode()
def acc(J,B,i):
  a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];t=np.dtype(T[a['componentType']]);c=C[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride') or t.itemsize*c
  r=np.lib.stride_tricks.as_strided(np.frombuffer(B,np.uint8,offset=o,count=s*(a['count']-1)+t.itemsize*c),(a['count'],t.itemsize*c),(s,1)).copy().view(t).reshape(a['count'],c)
  return r.astype(np.float32)/np.iinfo(t).max if a.get('normalized') else r
def pack(v,rgb,j,w,bones,clips):
  o=np.argsort(-w,1)[:,:2];w2=np.take_along_axis(w,o,1);j2=np.take_along_axis(j,o,1);w0=w2[:,0]/np.maximum(w2.sum(1),1e-6);m=float(np.abs(v).max())
  return {'n':len(v),'m':round(m,4),'p':e(np.round(v/m*32767).astype('<i2')),'c':e(rgb.astype(np.uint8)),'j':e(np.column_stack([j2,np.round(w0*255)]).astype(np.uint8)),'b':bones,'k':clips,'x':[[round(float(q),3) for q in v.min(0)],[round(float(q),3) for q in v.max(0)]]}

b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[28+n:]
def qm(a,b): # a then b, as three.js multiplies: a*b
  a,b=np.broadcast_arrays(np.asarray(a,float),np.asarray(b,float));x,y,z,w=a.T;X,Y,Z,W=b.T
  return np.stack([x*W+w*X+y*Z-z*Y,y*W+w*Y+z*X-x*Z,z*W+w*Z+x*Y-y*X,w*W-x*X-y*Y-z*Z],-1)
def rot(q,v): q=np.asarray(q,float);u=q[:3];t=2*np.cross(u,v);return v+q[3]*t+np.cross(u,t)
inv=lambda q:np.asarray(q,float)*np.array([-1,-1,-1,1])
N=J['nodes'];jo=J['skins'][0]['joints'];at={q:i for i,q in enumerate(jo)};par={c:i for i,x in enumerate(N) for c in x.get('children',[])}
def world(i):
  t=np.array(N[i].get('translation',[0,0,0]),float);r=np.array(N[i].get('rotation',[0,0,0,1]),float)
  if i in par: P,R=world(par[i]);return P+rot(R,t),qm(R,r)
  return t,r
WP={q:world(q) for q in range(len(N))};NAME={'root':'Root','pelvis':'Hips','spine_01':'Spine','spine_02':'Spine1','spine_03':'Chest','neck_01':'Neck','head':'Head','jaw':'Jaw','tail_01':'Tail','tail_02':'Tail1','tail_end':'Tail2','upperarm_l':'LeftFrontUpLeg','upperarm_r':'RightFrontUpLeg','thigh_l':'LeftHindUpLeg','thigh_r':'RightHindUpLeg'}
bones=[[NAME.get(N[q]['name'],N[q]['name']),at.get(par.get(q),-1),[round(float(x),4) for x in WP[q][0]-(WP[par[q]][0] if q in par and par[q] in at else 0)]] for q in jo]
V=[];R=[];JJ=[];W=[]
for x in N:
  if 'mesh' not in x: continue
  for P in J['meshes'][x['mesh']]['primitives']:
    a=P['attributes'];v=acc(J,B,a['POSITION']);I=acc(J,B,P['indices']).reshape(-1).astype(int) if 'indices' in P else np.arange(len(v));base=np.array(J['materials'][P['material']]['pbrMetallicRoughness'].get('baseColorFactor',[1]*4)[:3])
    c=S(acc(J,B,a['COLOR_0'])[:,:3].astype(float)*base) if 'COLOR_0' in a else np.tile(S(base),(len(v),1));V.append(v[I]);R.append(np.clip(c[I].reshape(-1,3,3).mean(1)*255,0,255));JJ.append(acc(J,B,a['JOINTS_0'])[I].astype(int));W.append(acc(J,B,a['WEIGHTS_0'])[I])
clips={}
for a in J['animations']:
  if a['name'] not in ('Walk_Loop','Run_Fwd_Loop','Stomp','Gore','Hit','Death','Idle_Loop'): continue
  L=max(float(acc(J,B,s['input']).max()) for s in a['samplers']);F=max(8,int(round(L*18)));ts=np.arange(F+1)/F*L;Q=np.zeros((F+1,len(jo),4));H=None
  for q,i in at.items(): Q[:,i]=np.array(N[q].get('rotation',[0,0,0,1]))
  for c in a['channels']:
    q=c['target']['node'];s=a['samplers'][c['sampler']]
    if q not in at: continue
    y=acc(J,B,s['output']).astype(float).copy();x=acc(J,B,s['input']).reshape(-1)
    if s.get('interpolation')=='CUBICSPLINE': y=y[1::3]
    if c['target']['path']=='rotation':
      for i in range(1,len(y)):
        if np.dot(y[i],y[i-1])<0: y[i]*=-1
      z=np.column_stack([np.interp(ts,x,y[:,i]) for i in range(4)]);Q[:,at[q]]=z/np.linalg.norm(z,axis=1)[:,None]
    elif c['target']['path']=='translation' and N[q]['name']=='pelvis': H=np.column_stack([np.interp(ts,x,y[:,i]) for i in range(3)])
  O=np.zeros_like(Q)
  for q,i in at.items(): O[:,i]=qm(qm(WP[par[q]][1] if q in par else [0,0,0,1],Q[:,i]),inv(WP[q][1]))
  if H is not None: pr=WP[par[jo[1]]] if jo[1] in par else (0,[0,0,0,1]);H=np.stack([rot(pr[1],h) for h in H])
  for i in range(O.shape[1]):
    for f in range(1,F+1):
      if np.dot(O[f,i],O[f-1,i])<0: O[f,i]*=-1
  clips[{'Walk_Loop':'Walk','Run_Fwd_Loop':'Run','Idle_Loop':'Idle'}.get(a['name'],a['name'])]={'l':round(L,3),'f':F+1,'q':e(np.round(O*32767).astype('<i2')),'h':e(H.astype('<f4')) if H is not None else ''}
A=json.loads(open('src/beast-data.js').read()[15:].rstrip().rstrip(';'));old=A['mammoth']['x'];A['mammoth']=M=pack(np.concatenate(V),np.concatenate(R),np.concatenate(JJ),np.concatenate(W),bones,clips)
open('src/beast-data.js','w').write('export default '+json.dumps(A)+';\n');print('was',old,'now',M['x'],M['n']//3,'tris',{k:(v['f'],v['l']) for k,v in clips.items()},len(json.dumps(M))//1024,'KB',[b[0] for b in bones])
