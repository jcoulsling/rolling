# packs the pegs, the posts and the prizes of the daily drop into src/plinko-data.js. All existing Polyfork models (CC BY 4.0). Usage: python3 plinkopack.py <folder with the glb files> <folder with conv.py>
import sys,json,base64,numpy as np
sys.path.insert(0,sys.argv[2]);import conv
A={'peg':'paper-lantern-3387e9','post':'andon-floor-lantern-b1b7ea','gift':'big-wrapped-present-57b639','basket':'basket-of-produce-7420cf'};out={}
for k,f in A.items():
    v,c,g=conv.load(sys.argv[1]+'/'+f+'.glb');m=np.abs(v).max();s=np.where(c<.0031,c*12.92,1.055*np.clip(c,1e-6,1)**(1/2.4)-.055);print(k,v.min(0).round(2),v.max(0).round(2))
    out[k]={'n':len(v)//3,'m':round(float(m),4),'p':base64.b64encode(np.round(v/m*32767).astype('<i2').tobytes()).decode(),'c':base64.b64encode(np.clip(s.reshape(-1,3,3).mean(1)*255,0,255).astype(np.uint8).tobytes()).decode()}
open('src/plinko-data.js','w').write('export default '+json.dumps(out)+';\n')
