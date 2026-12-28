# drop test: how low can each hat go on each head before the head comes out through it; then gap at the opening and what the eyes lose
import sys,json;sys.path.insert(0,'/home/claude/hatfit')
from head import L;from lvl import hats;import numpy as np
H=hats();N=110;W=1.35
def sph(c,r,n=40):
    a,b=np.meshgrid(np.linspace(0,np.pi,n//2+1),np.linspace(0,2*np.pi,n+1),indexing='ij');P=np.stack([np.sin(a)*np.cos(b),np.cos(a),np.sin(a)*np.sin(b)],-1)*r+np.array(c);T=[]
    for i in range(n//2):
        for j in range(n): T+=[[P[i,j],P[i,j+1],P[i+1,j+1]],[P[i,j],P[i+1,j+1],P[i+1,j]]]
    return np.array(T)
def mk(ch):
    if ch=='p': B=sph((0,0,0),1.,56);E=np.concatenate([sph((s*.5,.32,.76),.25) for s in (1,-1)]);return np.concatenate([B,E]),[((s*.53,.33,1.0),(0,0,1)) for s in (1,-1)]
    P,I,d=L({'c':'sculpt.js','g':'gecko.js'}[ch],'walk');T=P[I];T=T[T[...,2].max(1)>-.5]
    if ch=='c': e=[(s*.222,.23,.722) for s in (1,-1)];r=.118;D=[(s*.9,.1,.42) for s in (1,-1)]
    else: e=[(s*.245,.285,.735) for s in (1,-1)];r=.158;D=[(s*.565,.0,.825) for s in (1,-1)]
    return np.concatenate([T]+[sph(q,r) for q in e]),[(np.array(q)+np.array(d)/np.linalg.norm(d)*r*1.03,d) for q,d in zip(e,D)]
def raster(T,mode): # height map over x,z in hat space
    G=np.full((N,N),-9. if mode=='top' else 9.);h=2*W/N
    for t in T:
        x0,x1,z0,z1=t[:,0].min(),t[:,0].max(),t[:,2].min(),t[:,2].max();i0,i1=int(np.ceil((x0+W)/h-.5)),int((x1+W)/h-.5);j0,j1=int(np.ceil((z0+W)/h-.5)),int((z1+W)/h-.5);i0=max(i0,0);j0=max(j0,0);i1=min(i1,N-1);j1=min(j1,N-1)
        if i1<i0 or j1<j0: continue
        X,Z=np.meshgrid((np.arange(i0,i1+1)+.5)*h-W,(np.arange(j0,j1+1)+.5)*h-W,indexing='ij');a,b,c=t;D=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2])
        if abs(D)<1e-12: continue
        u=((X-a[0])*(c[2]-a[2])-(c[0]-a[0])*(Z-a[2]))/D;v=((b[0]-a[0])*(Z-a[2])-(X-a[0])*(b[2]-a[2]))/D;m=(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6);y=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);g=G[i0:i1+1,j0:j1+1];g[m]=(np.maximum if mode=='top' else np.minimum)(g[m],y[m])
    return G
TOP={k:raster(T,'top') for k,(T,C) in H.items()};HEAD={c:mk(c) for c in 'cgp'}
def rot(rx,rz): # hat to head: YXZ order like the game, no yaw
    a,b=np.radians(rx),np.radians(rz);X=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]);Z=np.array([[np.cos(b),-np.sin(b),0],[np.sin(b),np.cos(b),0],[0,0,1]]);return X@Z
def occl(o,d,T):
    a=T[:,0];e1=T[:,1]-a;e2=T[:,2]-a;p=np.cross(d,e2);D=(e1*p).sum(1);D=np.where(abs(D)<1e-12,1e-12,D);s=o-a;u=(s*p).sum(1)/D;q=np.cross(s,e1);v=(q@d)/D;t=(e2*q).sum(1)/D;return bool(((u>=0)&(v>=0)&(u+v<=1)&(t>1e-4)).any())
VIEW={'front':(0,.12,1),'up':(0,.45,1),'tq':(.7,.3,.8),'side':(1,.12,.1)}
def test(ch,k,s,z,rx,rz=0,x=0,sink=.0,y=None):
    T,E=HEAD[ch];R=rot(rx,rz);o=np.array([x,0,z]);Q=(T-o)@R/s;hd=raster(Q[(abs(Q[...,0]).min(1)<W)&(abs(Q[...,2]).min(1)<W)],'top');tp=TOP[k];m=(tp>-5)&(hd>-5)
    if k=='crown': pass
    need=(hd-tp)[m].max() if y is None else None  # hat units along its own up
    if y is None: up=(need-sink)*s;c=o+R@np.array([0,up,0])
    else: c=np.array([x,y,z])
    Q=(T-c)@R/s;hd=raster(Q[(abs(Q[...,0]).min(1)<W)&(abs(Q[...,2]).min(1)<W)],'top');m=(tp>-5)&(hd>-5);poke=((hd-tp)[m]>.012).mean() if m.any() else 0
    V=Q.reshape(-1,3);rg=[]
    for a in np.arange(24)*np.pi/12:
        p=np.array([.5*np.sin(a),0,.5*np.cos(a)]);d=np.sqrt(((V-p)**2).sum(1).min());i=int((p[0]+W)/(2*W/N));j=int((p[2]+W)/(2*W/N));rg.append((d if hd[i,j]<0 else -d)*s)
    HT=H[k][0]*s@R.T+c;ey=''
    for n,d in VIEW.items():
        d=np.array(d)/np.linalg.norm(d);r=[occl(np.array(p),d,HT) for p,q in E if np.dot(q,d)>.05];ey+=n[0] if any(r) else '.'
    return c,poke,np.array(rg),ey
if __name__=='__main__':
    # what the original code did
    for ch in 'cgp':
        for rx in (-25,-20,-15,-10,-5,0,5,10,15) if ch!='p' else (0,8):
            for z in {'c':(.36,.42,.48),'g':(.28,.34,.40),'p':(.0,)}[ch]:
                r=[]
                for k in ('potlatch','guard','cowboy','hard'):
                    c,p,g,e=test(ch,k,{'c':.56,'g':.5,'p':1.}[ch],z,rx);r.append('%s y%.2f gap %.2f/%.2f %s'%(k[:4],c[1],np.median(g),g.max(),e))
                print(ch,rx,z,' | '.join(r))
