# packs the trampoline that is the jump pad into src/pad-data.js (Backyard Trampoline by Polyfork, CC BY 4.0). Usage: python3 padpack.py <trampoline.glb> <folder with conv.py>
import sys,json,base64,numpy as np
sys.path.insert(0,sys.argv[2]);import conv
v,c,g=conv.load(sys.argv[1]);m=np.abs(v).max();s=np.where(c<.0031,c*12.92,1.055*np.clip(c,1e-6,1)**(1/2.4)-.055)
open('src/pad-data.js','w').write('export default '+json.dumps({'m':round(float(m),4),'p':base64.b64encode(np.round(v/m*32767).astype('<i2').tobytes()).decode(),'c':base64.b64encode(np.clip(s.reshape(-1,3,3).mean(1)*255,0,255).astype(np.uint8).tobytes()).decode()})+';\n');r=np.hypot(v[:,0],v[:,2]);print(len(v)//3,v.min(0),v.max(0));
for q in sorted(set((round(float(a),2),round(float(b),2)) for a,b in zip(r,v[:,1]) if b>.6)): print(q,end=' ')
