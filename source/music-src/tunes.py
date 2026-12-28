# The music of Chongqing Roll. Real melodies, real instruments, real drummers; the chords and the arrangements were made for this game.
# Chinese melodies: folk songs as written down in the Essen Folksong Collection (read with music21). Dawson: Clementine (1884).
import sys,re,functools,numpy as np,subprocess,music21 as m
from band import *
import band
Q={'M9':[4,7,11,14],'m9':[3,7,10,14],'m7':[3,7,10,12],'13':[4,10,14,21],'sus':[5,7,10,14]}
CH=[(0,'M9'),(2,'m9'),(4,'m7'),(5,'M9'),(7,'13'),(9,'m9'),(7,'sus')]
MOVE={0:{3:.0,5:.1,1:.3,2:.3,4:.5,6:.4,0:.7},1:{4:0,6:.1,2:.4,0:.9,3:.6,5:.5,1:1},2:{5:0,3:.1,1:.5,0:.9,4:.9,6:.9,2:1.2},3:{2:0,1:.1,0:.2,4:.3,6:.2,5:.4,3:.8},4:{0:0,5:.1,2:.4,3:.6,1:.9,6:.9,4:1},5:{1:0,3:.1,4:.5,6:.4,2:.5,0:.8,5:1},6:{4:.0,0:.1,5:.3,3:.5,1:.9,2:.7,6:1}}
def harm(notes,key,bars,end=0):
    cost=[]
    for b in range(bars):
        row=[]
        for ro,q in CH:
            pc={(key+ro+x)%12 for x in [0]+Q[q]}|({(key+ro+7)%12} if q!='13' else set());c=0
            for p,x,d in notes:
                a=max(x,b*4);z=min(x+d,b*4+4)
                if z>a:
                    w=(z-a)*(1.5 if (x-b*4)%2==0 else .8);c+=w*1.3*(p%12 not in pc)+w*2*((p-key-ro)%12==1 or (q=='M9' and (p-key-ro)%12==5))
            row.append(c)
        cost.append(row)
    B=[(cost[0][i]+(0 if i in(0,3) else .5),[i]) for i in range(7)]
    for b in range(1,bars):B=[min((B[j][0]+cost[b][i]+MOVE[j][i],B[j][1]+[i]) for j in range(7)) for i in range(7)]
    return min((B[i][0]+(0 if i==end else 1.5),B[i][1]) for i in range(7))[1]
@functools.lru_cache(1)
def songs(): return ''.join(open(str(q),encoding='utf8',errors='replace').read()+'\n' for q in m.corpus.getCorePaths() if str(q).endswith(('han1.abc','han2.abc')))
def essen(c,lines=None):
    t=next(s for s in re.split(r'\n(?=X:)',songs()) if re.search(r'\n[A-Z]:\s*'+c+r'\s*\n',s)).strip().split('\n');h=[l for l in t if re.match(r'[XMLK]:',l)];b=[l for l in t if not re.match(r'[A-Z]:',l) and l.strip()];b=b if lines is None else [b[i] for i in lines]
    r=[]
    for n in m.converter.parse('\n'.join(h[:1]+['T: x']+h[1:]+b)+'\n',format='abc').flatten().notes:
        n=n if n.isNote else n[-1]
        if r and n.tie and n.tie.type!='start' and r[-1][0]==n.pitch.midi:r[-1][2]+=float(n.quarterLength)
        else:r.append([n.pitch.midi,float(n.offset),float(n.quarterLength)])
    return r
def typed(s):
    r=[];x=0
    for w in s.split():
        n,d=w.split(':');d=float(d)
        if n!='-':r.append([m.pitch.Pitch(n).midi,x,d])
        x+=d
    return r
IR=None
def verb(x,sec=2.0,seed=5):
    global IR
    if IR is None:
        n=int(sec*SR);q=np.random.default_rng(seed).normal(0,1,(n,2))*np.exp(-np.arange(n)/SR*3.2)[:,None];q=filt(q,[220,4200],'band');q[:int(.012*SR)]=0;IR=q/np.sqrt((q**2).sum(0))
    return np.stack([fftconvolve(x[:,c],IR[:,c])[:len(x)] for c in(0,1)],1)
@functools.lru_cache(400)
def cents(f):
    x=wav(f);s=x[int(.3*SR):int(.3*SR)+16384].mean(1);s=s*np.hanning(len(s));c=np.fft.irfft(np.abs(np.fft.rfft(s,131072))**2);nn=re.search(r'erhu_([a-g]b?)(\d)_',f);k=NN[nn[1]]+12*int(nn[2]);P=SR/(440*2**((k-69)/12));a,b=int(P*.96),int(P*1.04)+2;i=a+np.argmax(c[a:b]);u=c[i-1:i+2];i=i+(u[0]-u[2])/(2*(u[0]-2*u[1]+u[2])+1e-9);return float(np.clip(12*np.log2(P/i),-.6,.6))
def tuned(B): return {k:{l:F for l,F in v.items()} for k,v in B.items()}
MID={'gtr':66,'erhu':73,'arco':57,'pno':74};PAN={'gtr':.44,'erhu':.54,'arco':.5,'pno':.55,'comp':.45,'bass':.5}
def make(name,bpm,mel,tr,plan,drum,seed,first=0,intro=4,gap=2,scale=1,lvl=1,comp='pno',top=10500,quiet=(),end=2):
    """plan: who plays the tune each time round, e.g. [('gtr',{}),('erhu',{})]. drum: a file, or None"""
    r=np.random.default_rng(seed);beat=60/bpm;mel=[[p+tr,a*scale,d*scale] for p,a,d in mel];key=first+tr;T=max(a+d for _,a,d in mel);bars=int(np.ceil(T/4-1e-6));H=harm(mel,key,bars);P=[3,2,1,6][-intro:] if intro else [];o=[];x=intro*4;starts=[]
    for i,(ins,opt) in enumerate(plan):
        if i and gap:P+=[3,6] if gap==2 else [6];x+=gap*4
        P+=H;med=np.median([q[0] for q in mel]);oc=12*round((MID[ins]-med)/12)+opt.get('oct',0);starts.append((x,ins,oc));x+=bars*4
    P+=[3,0][:end];x+=end*4;B=len(P);Lb=B*4;N=int(round(Lb*beat*SR));tail=int(4*SR);buf=lambda:np.zeros((N+tail,2));st={};late=lambda b:b*beat+(.03*beat if abs(b*2%2-1)<.02 else 0)+(.07*beat if abs(b*4%2-1)<.02 else 0)
    for (x0,ins,oc) in starts: # the tune
        L=[]
        for j,(p,a,d) in enumerate(mel):
            nx=mel[j+1][1] if j+1<len(mel) else T;g=min(d,nx-a);tt=late(x0+a)+r.normal(0,.006)+.008;stress=.62+.12*(a%2==0)+.08*(d>=1)-.1*(a%1>0)+r.normal(0,.04)+.1*np.sin(np.pi*(a%16)/16);L.append([tt,p+oc,late(x0+a+g)-late(x0+a),float(np.clip(stress,.2,.95))])
        Y=st.setdefault(ins,buf())
        if ins=='gtr':plucked(Y,GTR,[(t,p,d*1.15,v*.8) for t,p,d,v in L],.18)
        elif ins=='pno':plucked(Y,PNO,[(t,p,d*1.3+.1,v*.75) for t,p,d,v in L],.3)
        else:
            K=[]
            for j,q in enumerate(L): # breathe: lift the bow before a long note is followed by a new line
                if j+1<len(L) and abs(q[0]+q[2]-L[j+1][0])<.04 and not (q[2]>1.1 and r.random()<.8):q[2]=L[j+1][0]-q[0]
                elif q[2]>.5:q[2]-=.09
                K.append(tuple(q))
            bowed(Y,ERS if ins=='erhu' else ARC,K,.1 if ins=='erhu' else .07,.26 if ins=='erhu' else .16,r)
    # the hand on the piano: each chord led in from the last, opened a little, not always the same way
    Y=st.setdefault('comp',buf());prev=[57,60,64,67];lead=lambda b:next((i for s,i,_ in starts if s<=b*4<s+bars*4),None);G2=[];Bs=[]
    for b,c in enumerate(P):
        ro,q=CH[c];root=key+ro;pc=[(root+z)%12 for z in Q[q]];best=None
        for inv in range(4):
            v=[];last=51+inv
            for z in pc[inv:]+pc[:inv]:
                while last%12!=z:last+=1
                v.append(last);last+=1
            k=sum(abs(a_-z) for a_,z in zip(v,prev))+max(0,v[-1]-73)*3
            if best is None or k<best[0]:best=(k,v)
        prev=v=best[1];soft=.34 if lead(b) else .44;w=r.choice(4,p=[.4,.25,.2,.15]);roll=r.uniform(.012,.035)
        S_=[(0,v,4)] if w==0 else [(0,v,2.4),(2.5,v[1:],1.5)] if w==1 else [(0,v[:2],4),(1,v[2:3],3),(1.5,v[3:],2.5)] if w==2 else [(0,v,1.4),(1.75,v[1:3],2.2)]
        Z=[(late(b*4+a)+i*roll+r.normal(0,.005),p,dd*beat*.97,soft*(1-.06*i)+r.normal(0,.03)) for a,V,dd in S_ for i,p in enumerate(V)];plucked(Y,PNO,Z,.3)
        # upright bass: root, then a walk that knows where it is going
        lo=28+(root-28)%12;nx=CH[P[(b+1)%B]];nr=28+(key+nx[0]-28)%12;f5=lo+7 if lo+7<=43 else lo-5;w=r.random();qb=b in quiet or b<intro//2
        A=[(0,lo,3.6,.6)] if qb else [(0,lo,2.3,.72),(2.5,f5 if w<.6 else lo,1.3,.55)] if w<.75 else [(0,lo,1.4,.72),(1.5,lo,.9,.5),(2.5,f5,1.2,.58)]
        if not qb and nr!=lo and r.random()<.4: A[-1]=(A[-1][0],A[-1][1],min(A[-1][2],.9),A[-1][3]);A.append((3.5,nr+r.choice([-1,1,2]) if abs(nr-lo)>2 else lo,.45,.45))
        Bs+=[(late(b*4+a)+.004,p,dd*beat,vv+r.normal(0,.04)) for a,p,dd,vv in A]
        if not qb and b>=intro and lead(b)!='gtr' and comp=='gtr' : G2+=[(late(b*4+a)+i*.02,p,.5*beat,.35) for a in (1,3) for i,p in enumerate(v[1:])]
    if G2:plucked(st.setdefault('gtr2',buf()),GTR,G2,.08);PAN['gtr2']=.64
    plucked(st.setdefault('bass',buf()),PIZ,Bs,.12,5)
    if drum:
        ev=drummer(drum,B-intro//2);ev=[(b+intro//2*4,n,v) for b,n,v in ev];dh={};drums(dh,ev,beat,set(quiet)|{B-1})
        for k,L in dh.items():
            Y=st.setdefault(k,buf())
            for t,y in L:put(Y,y,t+.006)
    # balance by the loud passages of each player
    LV={'gtr':1.0,'erhu':.86,'arco':.95,'pno':.95,'comp':.62,'gtr2':.3,'bass':.95,'kick':.8,'kit':.62*lvl};RV={'gtr':.22,'erhu':.42,'arco':.32,'pno':.3,'comp':.28,'gtr2':.2,'bass':.04,'kick':.04,'kit':.12};mix=buf();wet=buf()
    for k,y in st.items():
        if k in('bass',):y=filt(filt(y,1800,'low'),45,'high')
        elif k=='kick':y=filt(y,2600,'low')
        elif k=='kit':y=filt(filt(y,8200,'low'),110,'high')
        elif k=='erhu':y=filt(filt(y,5200,'low'),260,'high')
        elif k in('gtr','gtr2'):y=filt(filt(y,5000,'low'),110,'high')
        else:y=filt(filt(y,5500,'low'),120,'high')
        e=np.sqrt((y[:len(y)//4410*4410].reshape(-1,4410,2)**2).mean((1,2)));e=np.sort(e[e>e.max()*.05]);g=LV[k]*.09/max(1e-6,np.sqrt((e[-len(e)//3:]**2).mean()));p=PAN.get(k,.5);y=y*g*np.array([np.sqrt(2*(1-p)),np.sqrt(2*p)]);mix+=y;wet+=y*RV[k]
    y=mix+1.0*verb(wet);o=y[:N].copy();o[:tail]+=y[N:N+tail] # what is still ringing at the end carries over the join
    tt=np.arange(N);L=N/SR;c1=round(L*.35);src=tt+26*np.sin(2*np.pi*c1*tt/N);o=np.stack([np.interp(src%N,np.arange(N+1),np.append(o[:,c],o[0,c])) for c in(0,1)],1)
    o=np.concatenate([o[-SR:],o]);o=filt(filt(o,top,'low'),38,'high')[SR:];o/=np.sqrt((o**2).mean())/.14;o=np.tanh(o*1.1)*.9
    cr=np.zeros((N,2));k=r.integers(0,N,int(L*4));cr[k,r.integers(0,2,len(k))]=r.exponential(.06,len(k))*r.choice([-1,1],len(k));o+=filt(filt(cr,6000,'low'),900,'high')*.4
    e=int(.25*SR);z=np.concatenate([o[-e:],o,o[:e]]);subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','72k','-ar','32000',name+'.mp3'],input=np.clip(z,-1,1).astype('<f4').tobytes(),check=True)
    print(name,'len',round(N/SR,4),'bars',B,'tune',bars,'x',len(plan),'peak',round(float(abs(o).max()),2),'chords',H,'ranges',[(i,min(q[0] for q in mel)+oc,max(q[0] for q in mel)+oc) for _,i,oc in starts],flush=True)
M='D7S3_038/38_hiphop_67_beat_4-4.mid';M2='D7S3_024/24_hiphop_67_beat_4-4.mid';RG='D1S1_201/201_reggae-slow_64_beat_4-4.mid';IND='D7S3_039/39_rock-indie_63_beat_4-4.mid';SH='D5S1_017/17_blues-shuffle_72_beat_4-4.mid';H75='D7S2_087/87_hiphop_75_beat_4-4.mid';SO='D7S3_011/11_pop-soft_83_beat_4-4.mid';H70='D8S1_023/23_hiphop_70_beat_4-4.mid';R78='D1S1_184/184_reggae_78_beat_4-4.mid';JZ='D1S1_048/48_jazz_93_beat_4-4.mid'
g,e,a,p=('gtr',{}),('erhu',{}),('arco',{}),('pno',{})
CLEM='-:3 F4:.5 F4:.5 F4:1 C4:2 A4:.5 A4:.5 A4:1 F4:2 F4:.5 A4:.5 C5:1.5 C5:.5 B-4:1 A4:1 G4:3 G4:.5 A4:.5 B-4:1 B-4:2 A4:.5 G4:.5 A4:1 F4:2 F4:.5 A4:.5 G4:1.5 C4:.5 E4:1 G4:1 F4:4'
T={ # the place, and the song
'tea':lambda:make('tea',66,essen('C0328',range(0,5)),3,[g,e],RG,1,62),          # Jasmine Flower, Yangzhou
'road':lambda:make('road',72,essen('C0234'),0,[g,e,a,g],M,2,62,quiet=(17,18)),     # The Carrying Pole, Xiushan, Chongqing
'night':lambda:make('night',62,essen('C1506'),2,[p,e,p],IND,3,63,lvl=.8),          # Embroidering a Purse, Xichang, Sichuan
'train':lambda:make('train',74,essen('C1507'),-2,[g,e],H75,4,64,comp='gtr'),       # Mountains Facing Mountains, Huili, Sichuan
'stairs':lambda:make('stairs',68,essen('C1713G'),-2,[a,g,a],M2,5,69,scale=1),      # Yangtze boatmen's song, Chongqing
'fog':lambda:make('fog',58,essen('C0149'),0,[e,p],None,6,67),                      # When Will the Locust Tree Bloom, Yibin, Sichuan
'neon':lambda:make('neon',70,essen('C0233'),3,[p,g,e],H70,7,64,lvl=.9),            # Gathering Flowers, Nanping, Sichuan
'marble':lambda:make('marble',70,essen('C1503'),5,[g,p,g],R78,8,60),               # Yellow Flower Grass, Xiushan, Chongqing
'dawson':lambda:make('dawson',70,typed(CLEM),0,[g,a,p],SH,9,65),                   # Clementine, 1884
'bowl':lambda:make('bowl',78,essen('C1505'),0,[e,g],SO,10,65,comp='gtr'),          # A wedding song from Wushan, Chongqing
'win':lambda:make('win',76,essen('C0260'),0,[g],M,11,62,intro=0,end=1)}            # The Sun Comes Out, eastern Sichuan
if __name__=='__main__':
    # keep each erhu recording in tune
    _p=band.pick
    def pick2(B,q,v):
        x,k=_p(B,q,v)
        if B is ERS: L=B[k][0];x_=L[band.turn[(id(B),k,0)]%len(L)];return x,k+cents(x_)
        return x,k
    band.pick=pick2
    for n in (sys.argv[1:] or T):T[n]()
