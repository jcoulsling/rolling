# four more boards, existing Polyfork models (CC BY 4.0), sized evenly to a board's length; "top" is where the rider stands
import sys,json,base64,numpy as np
sys.path.insert(0,'/home/claude/models/pf');import conv
S=open('src/board-data.js').read(); out=json.loads(S[len('export default '):].rstrip().rstrip(';')); tops={}
for k,L in [('sled',1.05),('banana',1.25),('dragon',1.45),('canoe',1.45)]:
    v,c,g=conv.load('/home/claude/models/boards4/%s.glb'%k)
    if np.ptp(v[:,0])>np.ptp(v[:,2]): v=v[:,[2,1,0]]*np.array([-1,1,1])
    v=v*(L/np.ptp(v[:,2])); v-=np.array([(v[:,0].min()+v[:,0].max())/2,v[:,1].min(),(v[:,2].min()+v[:,2].max())/2])
    mid=v[(abs(v[:,0])<.14)&(abs(v[:,2])<.3)]; tops[k]=float(mid[:,1].max()) if k in('sled','banana') else float(mid[:,1].min())+.06
    m=np.abs(v).max();s=np.where(c<.0031,c*12.92,1.055*np.clip(c,1e-6,1)**(1/2.4)-.055);print(k,len(v)//3,v.min(0).round(2),v.max(0).round(2),'top',round(tops[k],3))
    out[k]={'n':len(v)//3,'m':round(float(m),4),'p':base64.b64encode(np.round(v/m*32767).astype('<i2').tobytes()).decode(),'c':base64.b64encode(np.clip(s.reshape(-1,3,3).mean(1)*255,0,255).astype(np.uint8).tobytes()).decode()}
open('src/board-data.js','w').write('export default '+json.dumps(out)+';\n')
