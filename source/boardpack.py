# packs the other boards for the half pipe into src/board-data.js. All existing Polyfork models (CC BY 4.0): Cruiser and Longboard in four of its own shapes, and a Lily Pad. Usage: python3 boardpack.py <folder with the glb files> <folder with conv.py>
import sys,json,base64,numpy as np
sys.path.insert(0,sys.argv[2]);import conv
out={}
for k in ['mini','pool','pin','drop','lily']:
    v,c,g=conv.load(sys.argv[1]+'/'+k+'.glb')
    if k=='lily': v=v-np.array([(v[:,0].min()+v[:,0].max())/2,v[:,1].min(),(v[:,2].min()+v[:,2].max())/2]);v=v*1.2;v[:,1]+=.13-(v[:,1].max()*.0)
    if k=="mini": v=v*1.3
    m=np.abs(v).max();s=np.where(c<.0031,c*12.92,1.055*np.clip(c,1e-6,1)**(1/2.4)-.055);print(k,len(v)//3,v.min(0).round(2),v.max(0).round(2))
    out[k]={'n':len(v)//3,'m':round(float(m),4),'p':base64.b64encode(np.round(v/m*32767).astype('<i2').tobytes()).decode(),'c':base64.b64encode(np.clip(s.reshape(-1,3,3).mean(1)*255,0,255).astype(np.uint8).tobytes()).decode()}
open('src/board-data.js','w').write('export default '+json.dumps(out)+';\n')
