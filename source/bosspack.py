# Packs the river bed, the cabins and boats, the trout and the mammoth into src/boss-data.js (bossrig.py, run next, turns the mammoth into one that walks). python3 bosspack.py <folder with the glb files>
# Polyfork models, CC BY 4.0. The mammoth is from 3moji (3moji.org), CC BY-SA 4.0: https://github.com/jeremytoys/3moji (GLB/mammoth.glb, saved as 3m_mammoth.glb). The trout is "Trout" by Google (Poly), CC BY: https://github.com/xjamundx/fishesvr, folder trout, put into one google_trout.glb.
# The river plants, logs and stones are in here too.
import json,struct,sys,base64,io,os,numpy as np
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
def mat(n):
  if 'matrix' in n: return np.array(n['matrix'],float).reshape(4,4).T
  x,y,z,w=n.get('rotation',[0,0,0,1]);M=np.eye(4)
  M[:3,:3]=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])*np.array(n.get('scale',[1,1,1]),float)
  M[:3,3]=n.get('translation',[0,0,0]);return M
out={}
from PIL import Image
# a model painted with a small colour sheet: the colour under each corner
def sheet(J,B,P,mi):
  t=J['materials'][mi].get('pbrMetallicRoughness',{}).get('baseColorTexture')
  if not t or 'TEXCOORD_0' not in P['attributes']: return None
  im=J['images'][J['textures'][t['index']]['source']];v=J['bufferViews'][im['bufferView']];o=v.get('byteOffset',0)
  a=np.asarray(Image.open(io.BytesIO(bytes(B[0][o:o+v['byteLength']]))).convert('RGB')).astype(float)/255;u=acc(J,B,P['attributes']['TEXCOORD_0']);h,w=a.shape[:2]
  return a[np.clip(((u[:,1]%1)*h).astype(int),0,h-1),np.clip(((u[:,0]%1)*w).astype(int),0,w-1)]
for k,f,lay in [('mammoth','3m_mammoth',6),('trout','google_trout',6),('cabin','log-cabin-4fac3b',6),('woodpile','snow-capped-log-pile-8719e7',6),('snowfence','snow-fence-run-55a09a',6),('icefall','frozen-waterfall-5d1fc6',6),('sled','wooden-runner-sled-30bcc1',6),('barge','river-barge-9b9f3d',6),('rowboat','flat-river-boat-6bac37',6),('reeds','river-reed-cluster-cba87e',6),('sunklog','fallen-log-1685fb',6),('drift','driftwood-log-90340b',6),('hollow','hollow-log-329fd7',6),('reedbed','reed-bed-bbbefb',6),('stones','river-stone-cluster-0b55bc',8)]:
  J,B=load(f+'.glb');vs=[];cs=[]
  def walk(i,M):
    n=J['nodes'][i];M=M@mat(n)
    if 'mesh' in n:
      for P in J['meshes'][n['mesh']]['primitives']:
        v=acc(J,B,P['attributes']['POSITION']).astype(float)@M[:3,:3].T+M[:3,3]
        I=acc(J,B,P['indices']).reshape(-1).astype(int) if 'indices' in P else np.arange(len(v))
        base=np.array(J.get('materials',[{}])[P['material']].get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[:3]) if 'material' in P else np.ones(3)
        c=acc(J,B,P['attributes']['COLOR_0'])[:,:3].astype(float) if 'COLOR_0' in P['attributes'] else np.ones((len(v),3))
        t=sheet(J,B,P,P['material']) if 'material' in P else None
        vs.append(v[I]);cs.append(t[I] if t is not None else S(c*base)[I])
    for k2 in n.get('children',[]): walk(k2,M)
  for r in J['scenes'][J.get('scene',0)]['nodes']: walk(r,np.eye(4))
  v=np.concatenate(vs);c=np.concatenate(cs)
  if k == 'mammoth': q=.5**.5;v=v@np.array([[q,0,q],[0,1,0],[-q,0,q]]).T;v[:,1]-=v[:,1].min() # it stands turned aside in its file
  m=np.abs(v).max();rgb=np.clip(c.reshape(-1,3,3).mean(1)*255,0,255).astype(np.uint8)
  out[k]={'n':len(v)//3,'m':round(float(m),4),'p':base64.b64encode(np.round(v/m*32767).astype('<i2').tobytes()).decode(),'c':base64.b64encode(np.column_stack([rgb,np.full(len(rgb),lay,np.uint8)]).tobytes()).decode(),'b':[[round(float(x),3) for x in v.min(0)],[round(float(x),3) for x in v.max(0)]]}
  print(k,len(v)//3,out[k]['b'])
open('src/boss-data.js','w').write('export default '+json.dumps(out)+';\n')
