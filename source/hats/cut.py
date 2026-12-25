from glb import *
import base64,json
def part(f,ids=None):
    M=load(f+'.glb');T=np.concatenate([m[1] for m in M]);C=np.concatenate([m[2] for m in M]);g=comps(T)
    if ids is None: return [(T,C)]
    return [(T[g==i].copy(),C[g==i].copy()) for i in ids]
def lin(h): c=np.array([int(h[i:i+2],16)/255 for i in (1,3,5)]);return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def tint(p,h): p[1][:]=lin(h);return p
def join(ps): return np.concatenate([p[0] for p in ps]),np.concatenate([p[1] for p in ps])
def norm(T,C,band,y0,cz=None,cx=0.): # band = width of the opening, y0 = its height
    if cz is None: s=T[...,1]<y0+.05*np.ptp(T[...,1]);cz=(T[...,2][s].min()+T[...,2][s].max())/2
    T=(T-np.array([cx,y0,cz]))/band;return T,C
def star(r,c,p,nrm=(0,0,1),d=.03):
    n=np.array(nrm,float);n/=np.linalg.norm(n);u=np.cross([0,1,0],n);u/=np.linalg.norm(u);v=np.cross(n,u);P=[np.array(p)+(u*np.sin(a)+v*np.cos(a))*(r if k%2==0 else r*.4) for k,a in enumerate(np.arange(10)*np.pi/5)];t=np.array(p)+n*d;T=np.array([[P[(k+1)%10],P[k],t] for k in range(10)]);return T[:,::-1] if np.dot(np.cross(T[0][1]-T[0][0],T[0][2]-T[0][0]),n)<0 else T,np.ones((10,3,3))*lin(c)
def ball(p,r,c,n=6):
    T=[];q=np.array(p,float);f=lambda i,j:q+r*np.array([np.sin(np.pi*i/4)*np.cos(2*np.pi*j/n),np.cos(np.pi*i/4),np.sin(np.pi*i/4)*np.sin(2*np.pi*j/n)])
    for i in range(4):
        for j in range(n):
            a,b,c1,d=f(i,j),f(i,j+1),f(i+1,j+1),f(i+1,j)
            if i: T.append([a,b,c1])
            if i<3: T.append([a,c1,d])
    T=np.array(T);return T,np.ones((len(T),3,3))*lin(c)
H={}
T,C=norm(*join(part('santa-base',[2620,2684,2740,2792])),.29,1.51);q=2.0;T=np.stack([T[...,0]*np.cos(q)+T[...,2]*np.sin(q),T[...,1],-T[...,0]*np.sin(q)+T[...,2]*np.cos(q)],-1);H['santa']=(T,C)
H['cowboy']=norm(*join(part('cowboy-extra-base',[3548,3618])),.21,1.645)
H['crown']=norm(*join(part('crown-a4a427')),.46,0.0)
H['straw']=norm(*join(part('farmer-base',[4632])),.23,1.46,cz=-.065)
H['toque']=norm(*join(part('kid-in-a-puffy-coat-base',[2778,3130,3150,3522,3582])),.21,.93)
H['mushroom']=norm(*join(part('mushroom-druid-def610',[3710,3914,4054,4094,4134,4174])),.42,1.44,cz=0.)
H['pirate']=norm(*join(part('pirate-captain-91f545',[1155,1471,1497,1523,1549,1575,1601])),.27,1.67)
H['hard']=norm(*join(part('construction-worker-c1ad8c',[881,1101])),.265,1.68,cz=0.)
H['top']=norm(*join(part('stage-magician-2ecd48',[309,529])),.25,1.64)
H['scholar']=norm(*join(part('strategist-base',[4024,4122])),.215,1.60,cz=-.01)
H['wizard']=norm(*join(part('wizard-hat-84bb49')),.40,.02,cz=.02)
# peaked cap, covered in olive cloth, softer and lower, with a red star
a,b,v,bd=part('squad-officer-e5c52b',[1119,1167,1201,1211]);tint(a,'#6f7a45');tint(b,'#66713f');tint(v,'#5c6638')
c=a[0];y=c[...,1];w=np.clip((y-1.68)/.12,0,1);r=1-.16*w;c[...,0]*=r;c[...,2]*=r;c[...,1]=np.where(y>1.7,1.7+(y-1.7)*.8,y)
T,C=norm(*join([a,b,v]),.225,1.635,cz=0.);v0=T[:48].reshape(-1,3);v0=v0[v0[:,2]>.35];s=star(.15,'#e0201a',(0,.36,.0),d=.06);s=(s[0]+np.array([0,0,v0[:,2].max()+.0]),s[1]);print('cap',v0[:,1].min(),v0[:,1].max(),v0[:,2].max());H['guard']=join([(T,C),s])
# riding cap with the peak pressed down: a fur hat with ear flaps
def fur(furc,cloth,flaps,sq):
    ids=[0,92,184,472,560] if flaps else [472,560];P=part('fur-trimmed-felt-riding-c69cda',ids)
    for t,c in P:
        m=(c.mean((1,2))>lin('#7a6050').mean());c[m]=lin(cloth);c[~m]=lin(furc)
    p=P[3 if flaps else 0][0];y=p[...,1];y0=.355;k=np.clip((y-y0)/.19,0,1);p[...,1]=y0+np.sin(k*np.pi/2)*sq;cz=(p[...,2].min()+p[...,2].max())/2
    R=np.hypot(p[...,0],p[...,2]-cz)+1e-9;want=.105*np.sqrt(np.clip(1-k**2.2,0,1));f=want/R;f=np.where(k<.02,1,f);p[...,0]*=f;p[...,2]=cz+(p[...,2]-cz)*f;return P
P=fur('#6d5a4b','#4c5340',True,.05);T,C=norm(*join(P),.2,.255,cz=0.);fz=T[(np.abs(T[...,0])<.1)&(np.abs(T[...,1]-.3)<.12)][:,2].max();H['ushanka']=join([(T,C),star(.17,'#d8221c',(0,.30,fz+.01),d=.05),star(.075,'#f0c040',(0,.30,fz+.045),d=.03)])
# smoked moosehide, beaver fur, floral beadwork
P=fur('#4a2c1a','#c58a4e',False,.105);T,C=norm(*join(P),.2,.255,cz=0.);B=[(T,C)]
def surf(a,y): # point on the crown, found from its own shape
    d=np.array([np.sin(a),0,np.cos(a)]);best=0
    for t in P0:
        n=np.cross(t[1]-t[0],t[2]-t[0]);q=n@d
        if abs(q)<1e-9: continue
        o=np.array([0,y,0]);k=(n@(t[0]-o))/q
        if k<=best: continue
        x=o+d*k;u=[np.cross(t[(i+1)%3]-t[i],x-t[i])@n for i in range(3)]
        if min(u)>=-1e-9 or max(u)<=1e-9: best=k
    return d*best+np.array([0,y,0])
P0=T[:len(P[0][0])];yb,yt=.5,P0[...,1].max()
for k in range(26): q=surf(k/26*2*np.pi,.56);B.append(ball(q,.026,'#f4f1e6',5))
F=['#d62f3a','#2f6fd0','#e98ab4','#d62f3a','#2f6fd0','#e98ab4']
for k in range(6):
    a0=k/6*2*np.pi;y0=.76
    for j in range(6): t=j/6*2*np.pi;B.append(ball(surf(a0+.13*np.sin(t),y0+.062*np.cos(t)),.036,F[k],5))
    B.append(ball(surf(a0,y0),.032,'#f2c63c',5))
    a1=a0+np.pi/6
    for j,(da,dy) in enumerate([(-.2,.0),(-.12,-.05),(-.04,-.075),(.04,-.075),(.12,-.05),(.2,.0)]): B.append(ball(surf(a1+da,y0+dy),.022,'#2f8f4a',5))
    for da in (-.07,.07): B.append(ball(surf(a1+da,y0+.0),.034,'#3faa58',5))
H['potlatch']=join(B)
# birthday: a striped paper cone with a pompom
n=14;L=9;h=1.35;T=[];C=[];cols=['#ff4a6a','#ffd23e','#38a8ff','#3fd66b']
f=lambda i,j:np.array([np.sin(2*np.pi*j/n),0,np.cos(2*np.pi*j/n)])*.5*(1-i/L)+np.array([0,h*i/L,0])
for i in range(L):
    for j in range(n):
        q=lin(cols[((j+i)//2)%4]);T+=[[f(i,j),f(i,j+1),f(i+1,j+1)]]+([[f(i,j),f(i+1,j+1),f(i+1,j)]] if i<L-1 else []);C+=[np.ones((3,3))*q]*(2 if i<L-1 else 1)
B=[(np.array(T),np.array(C))];rg=np.random.default_rng(3)
for k in range(16): d=rg.normal(size=3);d/=np.linalg.norm(d);B.append(ball(np.array([0,h,0])+d*.09,.085,['#ffffff','#ffe27a','#ff9ac0'][k%3],5))
H['party']=join(B)
# a sprout: a twig and two leaves
B=[];S=[np.array([.05*np.sin(k*.9),k*.16-.03,.04*np.sin(k*.7+1)]) for k in range(6)];rad=[.075,.062,.054,.048,.042,.036]
def tube(A,R,c):
    T=[]
    for k in range(len(A)-1):
        for j in range(6):
            g=lambda q,i:A[q]+R[q]*np.array([np.sin(i*np.pi/3),0,np.cos(i*np.pi/3)]);T+=[[g(k,j),g(k,j+1),g(k+1,j+1)],[g(k,j),g(k+1,j+1),g(k+1,j)]]
    return np.array(T),np.ones((len(T),3,3))*lin(c)
B.append(tube(S,rad,'#7a5a34'))
def leaf(o,d,l,w,c):
    d=np.array(d,float);d/=np.linalg.norm(d);s=np.cross([0,1,0],d);s/=np.linalg.norm(s);u=np.cross(d,s);T=[];K=8
    e=lambda k,z:o+d*l*k/K+u*(.16*np.sin(np.pi*k/K)-.10*(k/K)**2)*l+s*z*w*np.sin(np.pi*(k/K)**.8)+u*abs(z)*w*.35*np.sin(np.pi*k/K)
    for k in range(K):
        for z in (-1,1):
            a,b,c1,g=e(k,0),e(k,z),e(k+1,z),e(k+1,0)
            for t in ([a,b,c1],[a,c1,g]): T+=[t,t[::-1]]
    T=np.array(T);T=T[np.linalg.norm(np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]),axis=1)>1e-7];cc=np.ones((len(T),3,3))*lin(c);return T,cc
B+= [leaf(S[-1],(1,.55,.25),.9,.32,'#5fc83a'),leaf(S[-1],(-1,.7,.1),.76,.27,'#7bdc4a'),leaf(S[3],(-.3,.5,1),.45,.15,'#58b838')];H['sprout']=join(B)
# every hat stands level: the opening flat at y = 0 with its middle on the axis (the heads do the tilting). Several were cut from a head that wore them pushed back.
def level(k,n,w,rim=None,yaw=0.,band=.16):
    T,C=H[k];n=np.array(n,float);n/=np.linalg.norm(n);y=np.array([0,1.,0]);v=np.cross(n,y);c=n@y;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);T=T@(np.eye(3)+K+K@K/(1+c)).T
    ca,sa=np.cos(yaw),np.sin(yaw);T=T@np.array([[ca,0,sa],[0,1,0],[-sa,0,ca]]).T
    P=(T if rim is None else T[rim(comps(H[k][0]),H[k][0],C)]).reshape(-1,3);y0=P[:,1].min();P=P[P[:,1]<y0+band];o=np.array([(P[:,0].min()+P[:,0].max())/2,y0,(P[:,2].min()+P[:,2].max())/2]);H[k]=((T-o)*(w/np.ptp(P[:,0])),C)
big=lambda g,T,C:g==max(set(g),key=lambda i:(g==i).sum())
small=lambda g,T,C:g==min(set(g),key=lambda i:(g==i).sum())
level('santa',(-.23,.97,.10),1.2,big,-3.2,.5) # the tail hangs over his shoulder
level('toque',(0,.966,-.259),1.06,big)
level('scholar',(0,.86,-.50),1.04)
level('straw',(0,.892,-.453),2.05)
level('cowboy',(0,.924,-.383),1.04,small)
level('mushroom',(-.05,.977,-.213),2.3,None,0.,9.)
out={}
for k,(T,C) in H.items():
    m=np.abs(T).max();p=np.round(T/m*32767).astype('<i2').tobytes();cc=np.clip(C.mean(1),0,1);cc=np.where(cc<=.0031308,cc*12.92,1.055*cc**(1/2.4)-.055);out[k]={'n':len(T),'m':round(float(m),4),'p':base64.b64encode(p).decode(),'c':base64.b64encode(np.round(cc*255).astype('u1').tobytes()).decode()};print(k,len(T),np.round(T.reshape(-1,3).min(0),2),np.round(T.reshape(-1,3).max(0),2))
open('../src/hatmesh.js','w').write('// hat meshes, cut from Polyfork models (CC BY 4.0) and reworked by hats/cut.py\nexport default '+json.dumps(out)+';\n')
