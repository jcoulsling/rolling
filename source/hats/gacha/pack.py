# The hats of the hat machine: takes the raw meshes in RAW (from Polyfork, CC BY 4.0, and Kenney/Quaternius, CC0; see list.txt and pull.mjs), sizes them so that the opening is one unit wide
# or, for things that are only balanced, about as wide as a head, drops every one on every head until it touches, and writes src/gacha-data.js (meshes) and src/gacha-list.js (names, rarity, fit)
import sys,glob,os,json,base64,numpy as np
sys.path.insert(0,'/home/claude/hatfit');import fit
import fast_simplification as fs
from scipy.spatial import cKDTree
RAW='/home/claude/hatsrc';R={os.path.basename(f)[:-4]:f for d in('raw','raw2') for f in glob.glob(f'{RAW}/{d}/*.bin')}
def load(s):
    k=s if s in R else [k for k in R if k.startswith(s)][0];a=np.fromfile(R[k],'<f4').astype(float);n=len(a)//18;return a[:n*9].reshape(-1,3,3),a[n*9:].reshape(-1,3,3).mean(1),k
def slim(T,C,n):
    P,I=np.unique(np.round(T.reshape(-1,3),4),axis=0,return_inverse=True);I=I.reshape(-1,3).astype(np.int32);ok=(I[:,0]!=I[:,1])&(I[:,1]!=I[:,2])&(I[:,0]!=I[:,2]);I=I[ok];C=C[ok]
    s=np.ptp(P,0).max();P2,I2=fs.simplify((P/s).astype(np.float32),I,target_count=n,agg=3);T2=P2[I2].astype(float)*s;A=P[I]
    # colour from the nearest old face that looks the same way
    def nrm(t): q=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);return q/np.maximum(np.linalg.norm(q,axis=1,keepdims=True),1e-12)
    f=lambda t:np.concatenate([t.mean(1)/s,nrm(t)*.03],1);w=np.array([[.5,.25,.25],[.25,.5,.25],[.25,.25,.5]]);S=np.concatenate([f(A)]+[np.concatenate([(A*q[None,:,None]).sum(1)/s,nrm(A)*.03],1) for q in w]);return T2,np.tile(C,(4,1))[cKDTree(S).query(f(T2))[1]]
def opening(T): # width and height of the opening of something worn: rays from the axis at each height
    y0,y1=T[...,1].min(),T[...,1].max();P=T.reshape(-1,3);cx=0. if abs(P[:,0].mean())<.1*np.ptp(P[:,0]) else (P[:,0].min()+P[:,0].max())/2
    top=P[P[:,1]>y0+.55*(y1-y0)];best=None
    for cz in [(np.percentile(P[:,2],5)+np.percentile(P[:,2],95))/2]:
        rows=[]
        for y in np.linspace(y0+.02*(y1-y0),y0+.8*(y1-y0),22):
            m=(T[...,1].min(1)<y)&(T[...,1].max(1)>=y);seg=[]
            for t in T[m]:
                q=[t[i]+(t[(i+1)%3]-t[i])*(y-t[i][1])/(t[(i+1)%3][1]-t[i][1]) for i in range(3) if (t[i][1]-y)*(t[(i+1)%3][1]-y)<0]
                if len(q)==2: seg.append(q)
            if len(seg)<4: continue
            S=np.array(seg)[...,[0,2]]-[cx,cz];r=[]
            for a in np.arange(24)*np.pi/12:
                d=np.array([np.sin(a),np.cos(a)]);A=S[:,0];B=S[:,1]-A;D=d[0]*B[:,1]-d[1]*B[:,0];D=np.where(abs(D)<1e-12,1e-12,D);t=(A[:,0]*B[:,1]-A[:,1]*B[:,0])/D;u=(A[:,0]*d[1]-A[:,1]*d[0])/D;h=t[(u>=-1e-6)&(u<=1+1e-6)&(t>1e-5)]
                if len(h): r.append(h.min())
            if len(r)>=14: rows.append((y,np.median(r),len(r)))
        if rows: best=(cz,rows)
    if not best: return cx,(P[:,2].min()+P[:,2].max())/2,y0,np.ptp(P[:,0])
    cz,rows=best;rm=max(np.median([r for y,r,n in rows]),1e-6);lo=[y for y,r,n in rows if r>.8*rm and r<1.35*rm];return cx,cz,(lo or [y0])[0],2*rm
HEADS={'c':(.53,.45,4),'g':(.5,.29,-12),'p':(1.,.0,0)};SIL=set()
OVER=json.load(open('over.json')) if os.path.exists('over.json') else {} # what looked wrong on the sheets: {key:{w:width,y:height,rot:[x,y,z],worn:0/1,s:size}}
def rotm(r):
    a,b,c=np.radians(r);X=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]]);Y=np.array([[np.cos(b),0,np.sin(b)],[0,1,0],[-np.sin(b),0,np.cos(b)]]);Z=np.array([[np.cos(c),-np.sin(c),0],[np.sin(c),np.cos(c),0],[0,0,1]]);return Y@X@Z
only=set(sys.argv[1:])
def one(ln):
    a,src=ln.strip().split('|');tier,key,name=a.split(' ',2);fl=''
    if name[-2:] in(' P',' U'): fl=name[-1];name=name[:-2]
    G=[load(s) for s in src.split('+')];T=np.concatenate([g[0] for g in G]);C=np.concatenate([g[1] for g in G]);o=OVER.get(key,{});worn=o.get('worn',int(R[G[0][2]].split('/')[-2]=='raw'))
    ar=np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1);k=ar>1e-9*np.ptp(T.reshape(-1,3),0).max()**2;T=T[k];C=C[k]
    if fl=='P': P=T.reshape(-1,3);r=np.hypot(P[:,0]-P[:,0].mean(),P[:,2]-P[:,2].mean());lo=P[:,1].min();q=P[:,1]<lo+.75*np.ptp(P[:,1]);k2=q&(r>.35*r.max());rr=r[k2].max();yb=P[k2&(r>rr*.93),1].min();k=T[...,1].mean(1)>yb+(o.get('cut',0)-.02)*np.ptp(P[:,1]);T=T[k];C=C[k]
    if fl=='U': T=T*[1,-1,1];T=T[:,::-1]
    if 'rot' in o: T=T@rotm(o['rot']).T
    lim=o.get('n',2600 if key in('castle','inn','windmill') else 1700)
    if len(T)>lim: T,C=slim(T,C,lim)
    P=T.reshape(-1,3)
    if worn: cx,cz,y0,w=opening(T);w=o.get('w',1)*w;y0+=o.get('y',0)*w
    else:
        lo,hi=P.min(0),P.max(0);base=P[P[:,1]<lo[1]+.12*(hi[1]-lo[1])];cx,cz=(lo[0]+hi[0])/2,(lo[2]+hi[2])/2;e=hi-lo;w=max(max(e[0],e[2])/1.45,e[1]/1.5,max(np.ptp(base[:,0]),np.ptp(base[:,2]))/1.3)/o.get('s',1);y0=lo[1]
    T=(T-[cx,y0,cz])/w;fit.H={key:(T,C)};fit.TOP={key:fit.raster(T,'top')} ;F={};P=T.reshape(-1,3)
    bot=fit.raster(T,'bot') if not worn else None
    for ch,(s,z,rx) in HEADS.items():
        # balanced things rest on their underside, hats go down until the head touches the crown
        if worn: c,poke,g,ey=fit.test(ch,key,s,z,rx,sink=.05)
        else: # flat, and a little into the head so that nothing hovers
            TT,E=fit.HEAD[ch];RR=fit.rot(rx,0);ori=np.array([0,0,z]);Q=(TT-ori)@RR/s;hd=fit.raster(Q[(abs(Q[...,0]).min(1)<fit.W)&(abs(Q[...,2]).min(1)<fit.W)],'top');m=(bot<8)&(hd>-5)&(bot<o.get('belly',.12));need=(hd-bot)[m].max() if m.any() else (.4/s);c=ori+RR@np.array([0,(need-o.get('sink',.07 if ch!='p' else .04))*s,0]);ey=''
        yy=c[1];zz=c[2];rr=rx
        if worn and ey[:1]=='f': # it hides his eyes: a little smaller, a little higher, a little further back, whichever does it first
            for k,up in((.92,0),(.92,.04),(.84,.03),(.84,.07),(.76,.05),(.76,.09)):
                c2,_,_,e2=fit.test(ch,key,s*k,z-up*.6,rx-(up*70 if ch!='p' else up*40),sink=.05)
                if e2[0]=='.': break
            c3,_,_,ey=fit.test(ch,key,s*k,z-up*.6,rx-(up*70 if ch!='p' else up*40),y=c2[1]+up);s*=k;yy=c3[1];zz=c3[2];rr=rx-(up*70 if ch!='p' else up*40)
        F[ch]=[round(s,3),round(float(yy),3),round(float(zz),3),round(float(rr),1),0,1]+([round(float(min(1.15,np.percentile(np.hypot(P[P[:,1]<.25][:,0],P[P[:,1]<.25][:,2]),90))),2)] if ch=='p' else [])
        if only: print(key,ch,F[ch],ey)
    g=F['g'];F['f']=[g[0],round(g[1]+.63,3),round(g[2]-.05,3),round(g[3]+6,1),0,1]
    m=float(abs(P).max());V,I=np.unique(np.round(P/m*32767).astype('<i2'),axis=0,return_inverse=True);I=I.reshape(-1).astype('<u2');s=np.clip(C,0,1);s=np.where(s<=.0031308,s*12.92,1.055*s**(1/2.4)-.055);q=np.round(s*255/6)*6;U,J=np.unique(np.clip(q,0,255).astype('u1'),axis=0,return_inverse=True)
    if len(U)>256: q=np.clip(np.round(s*255/20)*20,0,255).astype('u1');U,J=np.unique(q,axis=0,return_inverse=True)
    if len(U)>256: raise SystemExit(key+' colours')
    b=lambda x:base64.b64encode(x.tobytes()).decode();d=dict(m=round(m,4),v=b(V),i=b(I),u=b(U),j=b(J.reshape(-1).astype('u1')));return [key,name,tier,F['c'],F['g'],F['f'],F['p']],d,len(T)
from multiprocessing import Pool
if only: [one(l) for l in open('list.txt') if l.split()[1] in only];raise SystemExit
with Pool(2) as pool: R0=pool.map(one,list(open('list.txt')),chunksize=4)
L=[r[0] for r in R0];D={r[0][0]:r[1] for r in R0};tot=sum(r[2] for r in R0)
json.dump([L,D],open('/tmp/gacha.json','w'));open('/home/claude/game/src/gacha-data.js','w').write('// meshes for the hat machine, packed by hats/gacha/pack.py: Polyfork (CC BY 4.0), Kenney and Quaternius (CC0)\nexport default '+json.dumps(D,separators=(',',':'))+';\n')
open('/home/claude/game/src/gacha-list.js','w').write('// key, name, rarity, and how it sits on each head: chameleon, gecko, frog, puffer (made by hats/gacha/pack.py)\nexport default [\n'+',\n'.join(json.dumps(x,separators=(',',':'),ensure_ascii=False) for x in L)+'\n];\n')
print(len(L),'hats',tot,'triangles',os.path.getsize('/home/claude/game/src/gacha-data.js')//1024,'KB')
