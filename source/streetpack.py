# Packs the ledge, kicker ramp, bench and rail of the street run into src/street-data.js. python3 streetpack.py <folder with the glb files>
# All Polyfork skatepark and city kit models, CC BY 4.0.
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
out={}
for k,f in {'ledge':'concrete-skate-ledge-8e6e95','kick':'galvanised-prefab-ramp-69d7f4','bench':'granite-plaza-bench-bd4b97','srail':'steel-skate-rail-8da920'}.items():
  J,B=load(f+'.glb');vs=[];cs=[]
  for n in J['nodes']:
    if 'mesh' not in n: continue
    t=np.array(n.get('translation',[0,0,0]),float);sc=np.array(n.get('scale',[1,1,1]),float);assert 'rotation' not in n and 'matrix' not in n
    for P in J['meshes'][n['mesh']]['primitives']:
      v=acc(J,B,P['attributes']['POSITION']).astype(float)*sc+t;c=S(acc(J,B,P['attributes']['COLOR_0'])[:,:3].astype(float))
      I=acc(J,B,P['indices']).reshape(-1).astype(int) if 'indices' in P else np.arange(len(v));vs.append(v[I]);cs.append(c[I])
  v=np.concatenate(vs);c=np.concatenate(cs);m=np.abs(v).max()
  out[k]={'n':len(v)//3,'m':round(float(m),4),'p':base64.b64encode(np.round(v/m*32767).astype('<i2').tobytes()).decode(),'c':base64.b64encode(np.clip(c.reshape(-1,3,3).mean(1)*255,0,255).astype(np.uint8).tobytes()).decode()}
  if k=='kick': print('kick high end x:',v[v[:,1]>.5][:,0].mean())
open('src/street-data.js','w').write('export default '+json.dumps(out)+';\n')
