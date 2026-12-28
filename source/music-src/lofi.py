# The first lo-fi tunes of Chongqing Roll, written for this game, played again on recorded instruments (band.py): piano or guitar chords, upright bass,
# a lead of guitar, piano or erhu, and one simple loop of single drum hits. python3 lofi.py [names] -> l-*.mp3
import sys,subprocess,numpy as np,band
from band import *
import tunes as tu
Q={'M9':[4,7,11,14],'M7':[4,7,11,12],'m9':[3,7,10,14],'m7':[3,7,10,12],'m11':[3,10,14,17],'13':[4,10,14,21],'9':[4,7,10,14],'sus':[5,7,10,14],'69':[4,7,9,14]};SC=[0,2,4,7,9]
LEAD={'tea':'gtr','road':'gtr','night':'pno','train':'pno','stairs':'erhu','fog':'erhu','neon':'pno','marble':'gtr','dawson':'gtr','bowl':'erhu'};COMP={'night':'gtr','train':'gtr','neon':'gtr'};BEAT={'a':'nod','b':'push','c':'two'};RANGE={'gtr':(55,79),'pno':(60,84),'erhu':(62,84)}
def song(out,bpm,key,prog,lead,tune,seed,drums='a',lvl=.75,comp='epi',top=9500,octv=0,kb=''):
    r=np.random.default_rng(seed);b=60/bpm;bars=len(tune)*4;N=int(round(bars*4*b*SR));tail=int(4*SR);lead=LEAD[out];comp=COMP.get(out,'pno');st={k:np.zeros((N+tail,2)) for k in('comp','lead','bass')}
    sw=lambda x:x*b+(.07*b if abs((x*4)%2-1)<.01 else 0)+(.02*b if abs((x*2)%2-1)<.01 else 0);C=[];Bs=[];prev=[60,64,67,71];H=[]
    for k in range(bars):
        o=k*4;sec=k//4
        for (ro,q,at,du) in prog[k%len(prog)]:
            root=key+ro;pc=[(root+x)%12 for x in Q[q]];best=None
            for inv in range(4):
                v=[];last=(50 if comp=='gtr' else 53)+inv*2
                for x in pc[inv:]+pc[:inv]:
                    while last%12!=x:last+=1
                    v.append(last);last+=1
                c=sum(abs(a-z) for a,z in zip(v,prev))+max(0,v[-1]-(72 if comp=='gtr' else 75))*3
                if best is None or c<best[0]:best=(c,v)
            prev=v=best[1];soft=.42 if sec else .36;roll=.02 if comp=='gtr' else .013
            for j,p in enumerate(v): C.append((sw(o+at)+j*roll+r.normal(0,.004),p,du*b*.98,soft-.03*j+r.normal(0,.025)))
            if du>2 and sec: # answered on the way out of the bar, never twice the same
                w=r.integers(0,4)
                if w<2: [C.append((sw(o+at+2.5)+j*roll+r.normal(0,.004),p,1.3*b,.26+r.normal(0,.02))) for j,p in enumerate(v[1:])]
                elif w==2: [C.append((sw(o+at+2+j*.5)+r.normal(0,.006),p,1.2*b,.27)) for j,p in enumerate(v[1:4])]
            br=28+(root-28)%12;f5=br+7 if br+7<44 else br-5;Bs.append((sw(o+at)+.004,br,(2.3 if du>2 else 1.8)*b,.66+r.normal(0,.03)))
            if du>2: Bs.append((sw(o+at+2.5)+.004,f5 if k%2 else br,1.3*b,.5+r.normal(0,.03)))
    M=[]
    for s,line in enumerate(tune):
        x=s*16
        for w in line.split():
            a,d=w.split(':');d=float(d)
            if a!='-':a=int(a);M.append([key+12+octv+12*(a//5)+SC[a%5],x,d])
            x+=d
    lo,hi=RANGE[lead];ps=[m[0] for m in M];sh=min(range(-36,37,12),key=lambda s:max(0,lo-min(ps)-s)+max(0,max(ps)+s-hi)+abs(np.median(ps)+s-(lo+hi)/2)*.1);L=[]
    for j,(p,x,d) in enumerate(M):
        nx=M[j+1][1] if j+1<len(M) else 1e9;last=nx-x-d>.4;v=.5+.1*(x%2<.01)+.06*(d>=2)+.08*np.sin(np.pi*(x%8)/8)-.05*last+r.normal(0,.035);L.append((sw(x)+r.normal(0,.011)+.016,p+sh,(d*1.0 if lead!='erhu' else d)*b*(1.35 if lead=='pno' else 1.15 if lead=='gtr' else 1),float(np.clip(v,.2,.9))))
        if lead=='gtr' and d>=2 and r.random()<.35: L.append((sw(x)-.09,p+sh-(2 if (p-2-key)%12 in SC else 3),.085,.34)) # a grace note into a long one
    L.sort()
    if lead=='erhu':bowed(st['lead'],ERH,L,.075,.26,r)
    else:plucked(st['lead'],{'gtr':GTR,'pno':PNO}[lead],L,.22)
    plucked(st['comp'],{'gtr':GTR,'pno':PNO}[comp],C,.3);plucked(st['bass'],PIZ,Bs,.12,5)
    dh={};beatloop(dh,bars,b,BEAT[drums],{0,1,2,3}|({bars-1}))
    for k,E in dh.items():
        Y=st.setdefault(k,np.zeros((N+tail,2)))
        for t,y in E:put(Y,y,t)
    LV={'comp':.7,'lead':{'gtr':.95,'pno':.95,'erhu':.68}[lead],'bass':.95,'kick':.8,'snare':.42,'hat':.13};RV={'comp':.26,'lead':.42 if lead=='erhu' else .28,'bass':.03,'kick':.02,'snare':.14,'hat':.04};PN={'comp':.42,'lead':.56,'bass':.5};mix=np.zeros((N+tail,2));wet=np.zeros((N+tail,2))
    for k,y in st.items():
        inst=comp if k=='comp' else lead if k=='lead' else k
        y=filt(filt(y,{'bass':1700,'kick':2400,'snare':6500,'hat':9000,'erhu':4800,'gtr':4600,'pno':3600 if k=='comp' else 5200}[inst],'low'),{'bass':42,'kick':38,'snare':150,'hat':2600,'erhu':260,'gtr':110,'pno':110}[inst],'high')
        e=np.sqrt((y[:len(y)//4410*4410].reshape(-1,4410,2)**2).mean((1,2)));e=np.sort(e[e>e.max()*.05]);g=LV[k]*.09/max(1e-6,np.sqrt((e[-len(e)//3:]**2).mean()));p=PN.get(k,.5);y=y*g*np.array([np.sqrt(2*(1-p)),np.sqrt(2*p)]);mix+=y;wet+=y*RV[k]
    y=mix+tu.verb(wet);o=y[:N].copy();o[:tail]+=y[N:N+tail];T=np.arange(N);Lm=N/SR;c1=round(Lm*.38);src=T+30*np.sin(2*np.pi*c1*T/N);o=np.stack([np.interp(src%N,np.arange(N+1),np.append(o[:,c],o[0,c])) for c in(0,1)],1) # a little tape
    o=np.concatenate([o[-SR:],o]);o=filt(filt(o,top,'low'),36,'high')[SR:];o/=np.sqrt((o**2).mean())/.14;o=np.tanh(o*1.1)*.9;cr=np.zeros((N,2));k=r.integers(0,N,int(Lm*3));cr[k,r.integers(0,2,len(k))]=r.exponential(.05,len(k))*r.choice([-1,1],len(k));o+=filt(filt(cr,6000,'low'),900,'high')*.35
    e=int(.25*SR);z=np.concatenate([o[-e:],o,o[:e]]);subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','72k','-ar','32000','l-'+out+'.mp3'],input=np.clip(z,-1,1).astype('<f4').tobytes(),check=True);print(out,round(N/SR,4),lead,'shift',sh,'range',min(ps)+sh,max(ps)+sh,'peak',round(float(abs(o).max()),2),flush=True)
def bar(*c): return [x if len(x)==4 else (x[0],x[1],0,4) for x in c]
def half(a,b): return [(*a,0,2),(*b,2,2)]
B=bar
T={
'tea':lambda:song('tea',64,60,[B((5,'M9')),B((4,'m7')),B((2,'m9')),half((7,'sus'),(7,'13'))],'koto',['-:16','-:2 2:1 3:1 4:3 3:1 -:2 2:1 1:1 2:4','-:2 4:1 5:1 7:3 5:1 -:2 4:1 3:1 4:4','-:4 5:2 4:1 3:1 2:4 -:4','-:2 2:1 3:1 4:2 5:2 -:2 3:1 2:1 0:4'],3,'c',.62),
'road':lambda:song('road',68,62,[B((2,'m9')),B((7,'13')),B((0,'M9')),B((9,'m9'))],'gtr',['-:16','-:1 4:1 3:.5 2:.5 1:1 -:4 -:1 2:1 3:.5 2:.5 0:1 -:4','-:1 4:1 5:.5 4:.5 3:1 -:4 -:1 5:1 4:.5 3:.5 2:2 -:3','-:4 7:1 5:1 4:2 -:4 5:1 4:1 2:2','-:1 4:1 3:.5 2:.5 1:1 -:4 -:1 2:1 1:.5 0:.5 0:3 -:2','-:16'],4,'a',.85,octv=-12),
'night':lambda:song('night',62,57,[B((0,'m9')),B((8,'M9')),B((5,'m9')),half((10,'sus'),(7,'m7'))],'pno',['-:16','-:2 3:1.5 4:.5 5:3 -:1 4:1.5 3:.5 2:2 -:4','-:2 5:1.5 7:.5 8:3 -:1 7:1.5 5:.5 4:2 -:4','-:8 -:2 4:1 3:1 2:4','-:2 3:1.5 4:.5 5:3 -:1 3:1.5 2:.5 0:2 -:4'],5,'b',.7,octv=3),
'train':lambda:song('train',72,65,[B((0,'M9')),B((9,'m9')),B((5,'M9')),half((2,'m9'),(7,'13'))],'vib',['-:16','4:.5 3:.5 2:1 -:2 4:.5 3:.5 0:1 -:2 2:.5 3:.5 4:1 -:2 -:4','4:.5 5:.5 7:1 -:2 5:.5 4:.5 2:1 -:2 4:.5 3:.5 2:1 -:2 -:4','-:4 5:1 4:1 2:2 -:4 3:1 2:1 1:2','4:.5 3:.5 2:1 -:2 4:.5 3:.5 0:1 -:2 -:8','-:16'],6,'b',.6,octv=-12),
'stairs':lambda:song('stairs',66,67,[B((5,'M9')),half((4,'m7'),(9,'m9')),B((2,'m9')),B((7,'sus'))],'pan',['-:16','-:2 2:2 3:1 4:3 -:2 3:1 2:1 1:4','-:2 4:2 5:1 7:3 -:2 5:1 4:1 3:4','-:16','-:2 2:2 3:1 4:3 -:2 2:1 1:1 0:4'],7,'c',.48,octv=-12),
'fog':lambda:song('fog',60,63,[B((0,'M9')),B((5,'M9')),B((9,'m9')),B((5,'69'))],'pno',['-:16','-:4 7:2 5:2 -:4 4:4','-:4 5:2 4:2 -:4 2:4','-:4 7:1 8:1 9:2 -:4 7:2 5:2','-:4 5:2 4:2 -:4 0:4'],8,'c',.7,'epi',10000,octv=-12),
'neon':lambda:song('neon',70,56,[B((0,'m9')),half((5,'m9'),(10,'13')),B((3,'M9')),B((8,'M9'))],'epi',['-:16','-:1.5 8:.5 7:1 5:1 -:4 -:1.5 7:.5 5:1 4:1 -:4','-:1.5 8:.5 9:1 10:1 -:4 -:1.5 9:.5 8:1 7:3 -:2','-:16','-:1.5 8:.5 7:1 5:1 -:4 -:1.5 5:.5 4:1 3:3 -:2','-:16'],9,'b',.7,'pno',octv=3),
'marble':lambda:song('marble',67,60,[B((9,'m9')),B((5,'M9')),B((0,'M9')),half((2,'m9'),(7,'13'))],'kal',['-:16','2:1 4:1 5:2 -:4 4:1 2:1 1:2 -:4','2:1 4:1 7:2 -:4 5:1 4:1 2:2 -:4','-:4 7:.5 5:.5 4:1 2:2 -:4 5:.5 4:.5 2:1 0:2','2:1 4:1 5:2 -:4 2:1 1:1 0:2 -:4'],10,'a',.75),
'dawson':lambda:song('dawson',65,55,[B((0,'69')),B((5,'M9')),half((9,'m7'),(4,'m7')),half((2,'m7'),(7,'9'))],'steel',['-:16','4:1 5:.5 4:.5 2:2 -:4 4:1 3:.5 2:.5 1:2 -:4','4:1 5:.5 7:.5 5:2 -:4 4:1 2:.5 1:.5 0:2 -:4','-:2 7:1 8:1 7:2 5:2 -:4 4:1 2:1 1:2','4:1 5:.5 4:.5 2:2 -:4 2:1 1:.5 0:.5 0:2 -:4'],11,'c',.85),
'bowl':lambda:song('bowl',74,58,[B((2,'m9')),B((7,'13')),B((4,'m7')),B((9,'m9'))],'vib',['-:16','-:3 4:.5 5:.5 4:2 -:2 -:3 3:.5 4:.5 2:2 -:2','-:3 7:.5 8:.5 7:2 -:2 -:3 5:.5 4:.5 2:2 -:2','-:16','-:3 4:.5 5:.5 4:2 -:2 -:3 2:.5 1:.5 0:2 -:2'],12,'b',.5),
'win':lambda:song('win',63,60,[half((5,'M9'),(4,'m7')),half((2,'m9'),(0,'M9'))],'gtr',['2:.5 3:.5 4:1 5:.5 4:.5 2:1 1:.5 2:.5 4:1 2:2 2:.5 3:.5 4:1 7:1 5:1 4:1 2:1 0:2','4:.5 5:.5 7:1 5:.5 4:.5 2:1 1:.5 2:.5 4:1 2:2 4:.5 5:.5 7:1 9:1 7:1 5:1 4:1 5:2'],13,'b',.9,octv=-12)}
if __name__=='__main__':
    _p=band.pick
    def pick2(Bk,q,v):
        x,k=_p(Bk,q,v)
        if Bk is tu.ERS or Bk is ERH: L=Bk[k][0];x_=L[band.turn[(id(Bk),k,0)]%len(L)];return x,k+tu.cents(x_)
        return x,k
    band.pick=pick2
    for f in(sys.argv[1:] or [k for k in T if k!='win']):T[f]()
