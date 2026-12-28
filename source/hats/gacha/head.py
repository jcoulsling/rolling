import re,json,base64,numpy as np
def L(f,k):
    s=open('/home/claude/game/src/'+f).read();H=json.JSONDecoder().raw_decode(s[s.index('export default')+15:])[0];d=H[k];P=np.frombuffer(base64.b64decode(d['p']),'<i2').reshape(-1,3)/32767*d['m'];I=np.frombuffer(base64.b64decode(d['i']),'<u2').reshape(-1,3);return P,I,d
if __name__=='__main__':
  for f,k in (('sculpt.js','walk'),('gecko.js','walk')):
    P,I,d=L(f,k);T=P[I];print(f,'J',[list(np.round(j,2)) for j in d['J'][:4]]);
    ys=np.arange(.0,.62,.05);print('z   top |halfwidth at y=',ys.round(2))
    for z in np.arange(.2,1.2,.05):
        m=(T[...,2].min(1)<=z)&(T[...,2].max(1)>=z);seg=[]
        for t in T[m]:
            q=[]
            for i in range(3):
                a,b=t[i],t[(i+1)%3]
                if (a[2]-z)*(b[2]-z)<0: q.append(a+(b-a)*(z-a[2])/(b[2]-a[2]))
            if len(q)==2: seg.append(q)
        if not seg: continue
        S=np.array(seg)[...,:2];c=S.reshape(-1,2);mid=c[np.abs(c[:,0])<.03];r=[]
        for y in ys:
            h=[]
            for a,b in S:
                if (a[1]-y)*(b[1]-y)<0: h.append(abs(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])))
            r.append('%.2f'%max(h) if h else ' -- ')
        print('%.2f %.3f %s'%(z,c[:,1].max(),' '.join(r)))
  P,I,d=L('sculpt.js','curl');print('curl',P.min(0),P.max(0));P,I,d=L('gecko.js','curl');print(P.min(0),P.max(0))
