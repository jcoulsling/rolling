# Packs the bosses that move, with their skeletons and their own clips, into src/beast-data.js. python3 bosspack.py <folder> && python3 bossrig.py <folder with the glb files>
# Polyfork models (CC BY 4.0) come with skeleton and clips. The mammoth (3moji, CC BY-SA 4.0, see bosspack.py) has none: it gets six bones here, its clips are in beast.js.
import json,struct,sys,base64,os,numpy as np
D=sys.argv[1];T={5120:np.int8,5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
S=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.power(np.maximum(c,1e-9),1/2.4)-.055)
e=lambda a:base64.b64encode(a.tobytes()).decode()
def acc(J,B,i):
  a=J['accessors'][i];v=J['bufferViews'][a['bufferView']];t=np.dtype(T[a['componentType']]);c=C[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);s=v.get('byteStride') or t.itemsize*c
  r=np.lib.stride_tricks.as_strided(np.frombuffer(B,np.uint8,offset=o,count=s*(a['count']-1)+t.itemsize*c),(a['count'],t.itemsize*c),(s,1)).copy().view(t).reshape(a['count'],c)
  return r.astype(np.float32)/np.iinfo(t).max if a.get('normalized') else r
def pack(v,rgb,j,w,bones,clips):
  o=np.argsort(-w,1)[:,:2];w2=np.take_along_axis(w,o,1);j2=np.take_along_axis(j,o,1);w0=w2[:,0]/np.maximum(w2.sum(1),1e-6);m=float(np.abs(v).max())
  return {'n':len(v),'m':round(m,4),'p':e(np.round(v/m*32767).astype('<i2')),'c':e(rgb.astype(np.uint8)),'j':e(np.column_stack([j2,np.round(w0*255)]).astype(np.uint8)),'b':bones,'k':clips,'x':[[round(float(q),3) for q in v.min(0)],[round(float(q),3) for q in v.max(0)]]}
out={}
for k,f,want in [('reddragon','red-fire-dragon-base',['Idle']),('hydra','nine-headed-hydra-base',['Walk','Run','Idle']),('millipede','arthropleura-giant-millipede-7ade0b',['Crawl']),('cobra','rearing-cobra-base',['Walk','Run','Idle']),('pegasus','winged-horse-337975',['Fly','Run']),('purpledragon','purple-flame-dragon-base',['Idle']),('dragon','eastern-dragon-base',['Fly']),('icedragon','crystal-dragon-base',['Idle'])]:
  b=open(os.path.join(D,f+'.glb'),'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[28+n:]
  par={c:i for i,x in enumerate(J['nodes']) for c in x.get('children',[])};jo=J['skins'][0]['joints'];at={q:i for i,q in enumerate(jo)}
  bones=[[J['nodes'][q].get('name',''),at.get(par.get(q),-1),[round(x,4) for x in J['nodes'][q].get('translation',[0,0,0])]] for q in jo]
  V=[];R=[];JJ=[];W=[]
  for x in J['nodes']:
    if 'mesh' not in x: continue
    for P in J['meshes'][x['mesh']]['primitives']:
      a=P['attributes'];v=acc(J,B,a['POSITION']);I=acc(J,B,P['indices']).reshape(-1).astype(int) if 'indices' in P else np.arange(len(v))
      base=np.array(J['materials'][P['material']].get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[:3]) if 'material' in P else np.ones(3)
      c=S(acc(J,B,a['COLOR_0'])[:,:3].astype(float)*base) if 'COLOR_0' in a else np.tile(S(base),(len(v),1)); V.append(v[I]);R.append(np.clip(c[I].reshape(-1,3,3).mean(1)*255,0,255));JJ.append(acc(J,B,a['JOINTS_0'])[I].astype(int));W.append(acc(J,B,a['WEIGHTS_0'])[I])
  clips={}
  for a in J['animations']:
    if a['name'] not in want: continue
    t=acc(J,B,a['samplers'][0]['input']).reshape(-1);L=float(t[-1]);N=max(8,int(round(L*(8 if a['name']=='Idle' else 20))));ts=np.arange(N+1)/N*L;Q=np.zeros((N+1,len(jo),4));Q[:,:,3]=1;H=None
    for c in a['channels']:
      q=c['target']['node']; 
      if q not in at: continue
      s=a['samplers'][c['sampler']];y=acc(J,B,s['output']);x=acc(J,B,s['input']).reshape(-1)
      if c['target']['path']=='rotation':
        y=y.copy()
        for i in range(1,len(y)):
          if np.dot(y[i],y[i-1])<0: y[i]*=-1
        z=np.column_stack([np.interp(ts,x,y[:,i]) for i in range(4)]);Q[:,at[q]]=z/np.linalg.norm(z,axis=1)[:,None]
      elif c['target']['path']=='translation' and bones[at[q]][0]=='Hips': H=np.column_stack([np.interp(ts,x,y[:,i]) for i in range(3)])
    clips[a['name']]={'l':round(L,3),'f':N+1,'q':e(np.round(Q*32767).astype('<i2')),'h':e(H.astype('<f4')) if H is not None else ''}
  out[k]=pack(np.concatenate(V),np.concatenate(R),np.concatenate(JJ),np.concatenate(W),bones,clips);print(k,out[k]['n']//3,len(bones),{c:v['f'] for c,v in clips.items()},len(json.dumps(out[k]))//1024,'KB')
# the mammoth
A=json.loads(open('src/boss-data.js').read()[15:].rstrip().rstrip(';'));M=A.pop('mammoth');open('src/boss-data.js','w').write('export default '+json.dumps(A)+';\n');v=np.frombuffer(base64.b64decode(M['p']),'<i2').reshape(-1,3)/32767*M['m'];c=np.frombuffer(base64.b64decode(M['c']),np.uint8).reshape(-1,4)[:,:3]
bones=[['Hips',-1,[0,.95,-.3]],['Head',0,[0,.35,.75]],['Trunk',1,[0,-.45,.42]],['LeftFrontUpLeg',0,[.3,-.2,.5]],['RightFrontUpLeg',0,[-.3,-.2,.5]],['LeftHindUpLeg',0,[.3,-.2,-.75]],['RightHindUpLeg',0,[-.3,-.2,-.75]]]
x,y,z=v.T;w=np.zeros((len(v),7));ss=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1));fr=z>-.42;trunk=(np.abs(x)<.17)&(z>.72)&(y<1.05);head=ss((z-.38)/.22)*(y>.55);leg=ss((.78-y)/.22)*(~trunk)*(z<.68)*(1-head)
for i,(a,s) in enumerate([(fr,x>=0),(fr,x<0),(~fr,x>=0),(~fr,x<0)]): w[:,3+i]=leg*(a&s)
t=ss((1.05-y)/.3)*trunk;w[:,2]=t;w[:,1]=head*(1-t);w[:,0]=np.clip(1-w.sum(1),0,1);out['mammoth']=pack(v,c,np.tile(np.arange(7),(len(v),1)),w,bones,{})
open('src/beast-data.js','w').write('export default '+json.dumps(out)+';\n');print(os.path.getsize('src/beast-data.js')//1024,'KB')
