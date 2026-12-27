# Packs the rocks, snow trees, reef and boss models of the three new places into src/nature-data.js. python3 naturepack.py <folder with the glb files>
# All Polyfork models, CC BY 4.0.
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
for k,f,lay in [('dragon','eastern-dragon-base',6),('icedragon','crystal-dragon-base',6),('octopus','octopus-base',6),('shark','reef-shark-base',6),('manta','glowing-manta-ray-base',6),('spire','rock-spire-13819c',8),('crag','rock-outcrop-158ac3',8),('cpine','twisted-pine-on-a-525dc7',6),('falls','rock-cascade-waterfall-ce12ca',6),('spruce','snow-laden-spruce-36716e',6),('snowman','snowman-18c02d',6),('ctable','table-coral-193fa6',6),('cstag','staghorn-coral-422d23',6),('cpillar','pillar-coral-b6deba',6),('csoft','soft-coral-tree-450af0',6),('bommie','coral-bommie-772b22',6),('brain','brain-coral-head-7db21a',6),('pinnacle','coral-pinnacle-0d9756',6),('wreck','sunken-fishing-boat-061c70',6)]:
  J,B=load(f+'.glb');vs=[];cs=[]
  def walk(i,M):
    n=J['nodes'][i];M=M@mat(n)
    if 'mesh' in n:
      for P in J['meshes'][n['mesh']]['primitives']:
        v=acc(J,B,P['attributes']['POSITION']).astype(float)@M[:3,:3].T+M[:3,3]
        I=acc(J,B,P['indices']).reshape(-1).astype(int) if 'indices' in P else np.arange(len(v))
        base=np.array(J.get('materials',[{}])[P['material']].get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[:3]) if 'material' in P else np.ones(3)
        c=acc(J,B,P['attributes']['COLOR_0'])[:,:3].astype(float) if 'COLOR_0' in P['attributes'] else np.ones((len(v),3))
        vs.append(v[I]);cs.append(S(c*base)[I])
    for k2 in n.get('children',[]): walk(k2,M)
  for r in J['scenes'][J.get('scene',0)]['nodes']: walk(r,np.eye(4))
  v=np.concatenate(vs);c=np.concatenate(cs);m=np.abs(v).max();rgb=np.clip(c.reshape(-1,3,3).mean(1)*255,0,255).astype(np.uint8)
  out[k]={'n':len(v)//3,'m':round(float(m),4),'p':base64.b64encode(np.round(v/m*32767).astype('<i2').tobytes()).decode(),'c':base64.b64encode(np.column_stack([rgb,np.full(len(rgb),lay,np.uint8)]).tobytes()).decode(),'b':[[round(float(x),3) for x in v.min(0)],[round(float(x),3) for x in v.max(0)]]}
  print(k,len(v)//3,out[k]['b'])
open('src/nature-data.js','w').write('export default '+json.dumps(out)+';\n')
