import re,json,base64,numpy as np,sys
def hats(f='/home/claude/game/src/hatmesh.js'):
    s=open(f).read();H=json.loads(s[s.index('default')+8:].rstrip().rstrip(';'));return {k:(np.frombuffer(base64.b64decode(d['p']),'<i2').reshape(-1,3,3)/32767*d['m'],np.frombuffer(base64.b64decode(d['c']),'u1').reshape(-1,3)) for k,d in H.items()}
if __name__=='__main__':
    H=hats()
    for k,(T,C) in H.items():
        P=T.reshape(-1,3);c=P.mean(0);A=np.arctan2(P[:,0]-c[0],P[:,2]-c[2]);R=np.hypot(P[:,0]-c[0],P[:,2]-c[2]);Q=[]
        for i in range(16):
            m=np.abs((A-(-np.pi+i*np.pi/8)+np.pi)%(2*np.pi)-np.pi)<.25
            if m.any(): j=np.where(m)[0];Q.append(P[j[R[j].argmax()]])
        Q=np.array(Q);n=np.linalg.svd(Q-Q.mean(0))[2][2];n*=np.sign(n[1]);print(k,'outer ring plane n',n.round(3),'pitch deg %.1f roll %.1f'%(np.degrees(np.arctan2(n[2],n[1])),np.degrees(np.arctan2(n[0],n[1]))),'ctr',Q.mean(0).round(2),'res %.3f'%np.abs((Q-Q.mean(0))@n).max())
    T,C=H['santa'];w=C.min(1)>150;P=T[w].reshape(-1,3);print('white',P.min(0),P.max(0),w.sum())
