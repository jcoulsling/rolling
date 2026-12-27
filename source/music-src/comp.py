# Four original loops for Chongqing Roll, played on a sampled orchestra and Chinese-sounding GM instruments
import sys,types,subprocess
sys.modules['pyaudio']=types.ModuleType('pyaudio')
import tinysoundfont,numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
SR=44100
IN={'dul':(0,15,.38),'koto':(0,107,.62),'erhu':(0,110,.45),'flute':(0,73,.58),'pan':(0,75,.55),'sham':(0,106,.6),'mar':(0,12,.4),'cel':(0,8,.3),'harp':(0,46,.35),
'bass':(0,33,.5),'pizz':(0,45,.6),'str':(0,48,.5),'horn':(0,60,.4),'brass':(0,61,.55),'timp':(0,47,.5),'taiko':(0,116,.5),'kit':(128,0,.5),'pkit':(128,16,.5),'okit':(128,48,.5),'shenai':(0,111,.55),'vib':(0,11,.4)}
class Song:
    def __init__(s,bpm,bars,seed=1): s.b=60/bpm;s.bars=bars;s.L=bars*4*s.b;s.ev={};s.r=np.random.default_rng(seed)
    def n(s,i,p,beat,d,v=.7,j=.004):
        for q in (p if hasattr(p,'__len__') else [p]):
            t=beat*s.b+abs(s.r.normal(0,j));s.ev.setdefault(i,[]).append((t,int(q),float(np.clip(v*(1+s.r.normal(0,.06)),.05,1)),d*s.b))
    def render(s,gain,rev,out,tilt=0):
        N=int(round(s.L*SR));tail=int(3.5*SR);mix=np.zeros((N+tail,2));wet=np.zeros((N+tail,2))
        for i,ev in s.ev.items():
            bank,pre,pan=IN[i];sy=tinysoundfont.Synth(gain=-8,samplerate=SR);f=sy.sfload('ms.sf3');ch=9 if bank==128 else 0
            sy.program_select(ch,f,bank,pre,bank==128);A=[]
            for t,p,v,d in ev:A+=[(t,1,p,v),(max(t+.03,t+d*.97),0,p,0)]
            A.sort(key=lambda a:(a[0],a[1]));y=[];pos=0
            for t,on,p,v in A:
                k=int(t*SR)
                if k>pos: y.append(np.frombuffer(bytes(sy.generate(k-pos)),np.float32).copy());pos=k
                sy.noteon(ch,p,max(1,int(v*127))) if on else sy.noteoff(ch,p)
            if N+tail>pos: y.append(np.frombuffer(bytes(sy.generate(N+tail-pos)),np.float32).copy())
            y=np.concatenate(y).reshape(-1,2)[:N+tail].astype(float)
            g=gain.get(i,1);y*=np.array([np.sqrt(2*(1-pan)),np.sqrt(2*pan)])*g;mix[:len(y)]+=y;wet[:len(y)]+=y*rev.get(i,.25)
        n=int(1.7*SR);r=np.random.default_rng(5);ir=r.normal(0,1,(n,2))*np.exp(-np.arange(n)/SR*3.6)[:,None];ir=sosfilt(butter(2,[250,5200],'band',fs=SR,output='sos'),ir,axis=0);ir/=np.sqrt((ir**2).sum(0))
        w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:N+tail] for c in (0,1)],1);y=mix+w*.8;y=sosfilt(butter(2,32,'high',fs=SR,output='sos'),y,axis=0)
        o=y[:N].copy();o[:tail]+=y[N:N+tail]                       # the tail of the last bar rings into the first
        o/=np.sqrt((o**2).mean())/.13;o=np.tanh(o*1.05)*.93
        pad=int(.25*SR);z=np.concatenate([o[-pad:],o,o[:pad]]);p=(np.clip(z,-1,1)*32767).astype('<i2').tobytes()
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a',('64k' if out in ('dawson','train','stairs','fog','neon','marble') else '80k'),'-ar','44100',out+'.mp3'],input=p,check=True)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-',out+'.wav'],input=(np.clip(np.concatenate([o,o]),-1,1)*32767).astype('<i2').tobytes());print(out,round(s.L,4))
# melody text: "note:beats" with note names, '-' rests
NM={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def P(x): a=NM[x[0]];k=1
def pit(x):
    a=NM[x[0]];k=1
    while x[k] in '#b':a+=1 if x[k]=='#' else -1;k+=1
    return a+12*(int(x[k:])+1)
def tune(s,i,b,txt,v=.75,tr=0,leg=.95):
    for k,bar in enumerate(txt.split('|')):
        q=sum(float(w.split(':')[1]) for w in bar.split());assert q==4,(i,b,k,q,bar)
    for w in txt.split():
        if w=='|':continue
        a,d=w.split(':');d=float(d)
        if a!='-':s.n(i,pit(a)+tr,b,d*leg,v)
        b+=d
    return b
CH={'D':(38,[62,66,69]),'Bm':(35,[59,62,66]),'G':(31,[59,62,67]),'A':(33,[57,64,69]),'Em':(40,[59,64,67]),'F#m':(42,[57,61,66]),
'Am':(33,[60,64,69]),'F':(41,[57,60,65]),'C':(36,[60,64,67]),'Dm':(38,[57,62,65]),'E5':(40,[59,64,71]),'G2':(43,[59,62,67])}
def drums(s,b,lvl,k='kit'): # one bar, sixteenth grid
    n=lambda p,x,v:s.n(k,p,b+x,.2,v)
    if lvl>=1:
        for x in range(8):n(42,x/2,.42 if x%2 else .3)
    if lvl>=2:
        for x,v in((0,.85),(1.5,.6),(2.5,.75)):n(36,x,v)
        for x in(1,3):n(38,x,.75)
    if lvl>=3:
        for x in range(16):n(70,x/4,.22+.12*(x%4==2))
        n(36,3.5,.5);n(46,3.5,.35)
def taiko(s,b,pat,v=.8):
    for x,c in enumerate(pat):
        if c!='.':s.n('taiko',{'O':48,'o':55,'x':62}[c],b+x*4/len(pat),.5,v*(1 if c=='O' else .62))
# ---------------------------------------------------------------- 1. on the road (D major pentatonic, bright, running)
def road():
    s=Song(136,32,3);A=['D','D','Bm','Bm','G','A','D','A'];B=['Bm','G','D','A','Bm','G','Em','A'];C=['G','A','F#m','Bm','G','A','D','D'];ch=A+A+B+C
    h1="D5:.5 E5:.5 F#5:1 A5:.5 F#5:.5 E5:1 | D5:.5 E5:.5 F#5:.5 E5:.5 D5:1 B4:1 | B4:.5 D5:.5 E5:1 F#5:.5 E5:.5 D5:1 | B4:1.5 A4:.5 B4:1 D5:1 | "
    a=h1+"B4:.5 D5:.5 G5:1 F#5:.5 E5:.5 D5:1 | E5:.5 F#5:.5 A5:1 B5:.5 A5:.5 E5:1 | F#5:1.5 E5:.5 D5:1.5 -:.5 | E5:.5 F#5:.5 E5:.5 B4:.5 A4:1 -:1"
    a2=h1+"B4:.5 D5:.5 G5:1 A5:.5 B5:.5 A5:1 | B5:.5 A5:.5 F#5:1 E5:.5 F#5:.5 A5:1 | D5:1 F#5:.5 A5:.5 D6:1.5 -:.5 | B5:.5 A5:.5 F#5:.5 E5:.5 D5:1 -:1"
    b="F#5:2 E5:.5 F#5:.5 A5:1 | B5:2.5 A5:.5 F#5:1 | A5:2 F#5:1 E5:.5 D5:.5 | E5:3 -:1 | F#5:2 A5:1 B5:1 | D6:2 B5:1 A5:1 | B5:1.5 A5:.5 F#5:1 E5:1 | A5:3 -:1"
    c="B5:.5 D6:.5 B5:.5 A5:.5 G5:1 B5:1 | A5:.5 B5:.5 A5:.5 F#5:.5 E5:1 A5:1 | F#5:.5 A5:.5 F#5:.5 E5:.5 C#5:1 F#5:1 | D5:.5 E5:.5 F#5:.5 A5:.5 B5:2 | B5:.5 D6:.5 B5:.5 A5:.5 G5:1 D6:1 | E6:.5 D6:.5 B5:.5 A5:.5 E5:1 A5:1 | F#5:.5 A5:.5 B5:.5 D6:.5 A5:1 F#5:1 | D5:1 A4:.5 B4:.5 D5:1 -:1"
    tune(s,'koto',0,a,.85);tune(s,'dul',32,a2,.85);tune(s,'koto',32,a2,.55,-12);tune(s,'erhu',64,b,.8);tune(s,'pan',64,b,.35,12);tune(s,'dul',96,c,.9);tune(s,'flute',96,c,.6);tune(s,'koto',96,c,.5,-12)
    for k,c0 in enumerate(ch):
        b=k*4;r,t=CH[c0];sec=k//8
        for x,o in((0,0),(.75,0),(1.5,12),(2,0),(2.75,7),(3.5,12)):s.n('bass',r+o if r+o<50 else r+o-12,b+x,.45,.8 if x==0 else .62)
        arp=[t[0],t[1],t[2],t[1]+12,t[2],t[1],t[2],t[1]]
        for x,p in enumerate(arp):
            if sec!=1:s.n('mar' if sec%2==0 else 'dul',p,b+x/2,.4,.42 if x%2 else .52)
        for x in(.5,1.5,2.5,3.5):s.n('pizz',t,b+x,.25,.45)
        if sec>=2:s.n('str',[q for q in t],b,3.9,.42)
        if sec==3:s.n('horn',[t[0]-12,t[2]-12],b,3.8,.4)
        drums(s,b,[1 if k<4 else 2,2,3,3][sec]);taiko(s,b,'O..o..O.' if k%4<3 else 'O.oxo.OO',.55)
        if k%8==7:
            for x in range(4):s.n('kit',[45,47,48,50][x],b+3+x/4,.2,.7)
        if k%8==0:s.n('kit',49,b,1,.55)
    s.render({'koto':1.25,'dul':1.05,'erhu':.8,'flute':.8,'pan':.6,'bass':.95,'mar':.75,'pizz':.7,'str':.5,'horn':.45,'kit':.62,'taiko':.75},{'kit':.1,'bass':.04,'erhu':.45,'flute':.4,'koto':.3,'str':.5,'taiko':.3},'road')
# ---------------------------------------------------------------- 2. high city at night (B minor side, slower swing, for alternate stages)
def night():
    s=Song(118,28,8);A=['Em','Em','C','D','Em','Em','G','D'];B=['C','D','Bm','Em','C','D','Em'];ch=A+B[:4]+['C','D','Em','Em']+A+['C','D','Em','D']
    CH['C']=(36,[60,64,67])
    a="E5:1.5 G5:.5 A5:1 B5:1 | A5:.5 G5:.5 E5:1 D5:.5 E5:.5 -:1 | G5:1.5 A5:.5 G5:1 E5:1 | D5:1 E5:.5 D5:.5 B4:2 | E5:1.5 G5:.5 A5:1 B5:1 | D6:.5 B5:.5 A5:1 G5:.5 A5:.5 B5:1 | B5:1 D6:.5 B5:.5 A5:1 G5:1 | A5:3 -:1"
    b="E6:1.5 D6:.5 B5:1 G5:1 | A5:1.5 B5:.5 A5:1 F#5:1 | B5:1.5 A5:.5 F#5:1 D5:1 | E5:3 -:1 | G5:1 A5:1 B5:1 D6:1 | A5:1 B5:.5 A5:.5 F#5:1 D5:1 | E5:1 G5:.5 A5:.5 B5:1 A5:.5 G5:.5 | E5:3 -:1"
    e="C5:.5 E5:.5 G5:.5 A5:.5 B5:1 G5:1 | D5:.5 F#5:.5 A5:.5 B5:.5 D6:1 A5:1 | E5:.5 G5:.5 A5:.5 G5:.5 E5:1 B4:1 | A4:.5 B4:.5 D5:.5 F#5:.5 A5:1 -:1"
    tune(s,'erhu',0,a,.8);tune(s,'flute',32,b,.78);tune(s,'koto',32,b,.4,-12);tune(s,'erhu',64,a,.75);tune(s,'dul',64,a,.6);tune(s,'koto',96,e,.85);tune(s,'flute',96,e,.45,12)
    for k,c0 in enumerate(ch):
        b=k*4;r,t=CH[c0]
        for x,o in((0,0),(1.5,0),(2,7),(3,12),(3.5,7)):q=r+o;s.n('bass',q if q<51 else q-12,b+x,.5,.78 if x==0 else .58)
        for x,p in enumerate([t[0],t[2],t[1]+12,t[2],t[0]+12,t[2],t[1]+12,t[2]]):s.n('harp' if k<8 else 'mar',p,b+x/2,.7,.5)
        for x in(1,2.5,3.5):s.n('sham' if k>=16 else 'pizz',t,b+x,.25,.42)
        s.n('str',t,b,3.95,.42);drums(s,b,1 if k<4 else 2 if k<16 else 3);taiko(s,b,'O.....o.' if k%4<3 else 'O..oo.OO',.55)
        if k in(8,16,24):s.n('kit',49,b,1,.5)
        if k%8==7:
            for x in range(4):s.n('kit',[45,47,48,50][x],b+3+x/4,.2,.65)
    s.render({'erhu':.95,'flute':.95,'koto':1.1,'dul':.8,'harp':.7,'mar':.65,'pizz':.7,'sham':.5,'str':.6,'bass':.95,'kit':.55,'taiko':.7},{'kit':.1,'bass':.04,'erhu':.5,'flute':.45,'koto':.3,'str':.5,'taiko':.3,'harp':.35},'night')
# ---------------------------------------------------------------- 3. dust bowl: drums and brass
def bowl():
    s=Song(150,24,4);ch=(['Am','Am','F','G2']*2+['Dm','Am','F','E5']*2+['Am','F','C','G2']*2)
    a="A5:.5 A5:.25 C6:.25 A5:.5 G5:.5 E5:1 G5:1 | A5:.5 A5:.25 C6:.25 D6:.5 C6:.5 A5:2 | C6:.5 A5:.5 G5:.5 E5:.5 D5:1 E5:1 | G5:.5 A5:.5 G5:.5 E5:.5 D5:1 -:1"
    b="D6:1 A5:.5 C6:.5 D6:1 E6:1 | C6:.5 A5:.5 G5:.5 A5:.5 E5:2 | F5:.5 A5:.5 C6:.5 D6:.5 C6:1 A5:1 | B5:1 G#5:1 E5:1 -:1"
    c="A4:1.5 C5:.5 E5:1 G5:1 | A5:2 G5:1 E5:1 | G5:1.5 A5:.5 C6:1 G5:1 | D5:2 E5:1 G5:1"
    tune(s,'shenai',0,a,.6);tune(s,'dul',0,a,.8);tune(s,'shenai',16,a,.65);tune(s,'dul',16,a,.8);tune(s,'erhu',32,b,.85);tune(s,'dul',48,b,.85);tune(s,'erhu',48,b,.8)
    tune(s,'horn',64,c,.85,-12);tune(s,'str',64,c,.7);tune(s,'horn',80,c,.9,-12);tune(s,'str',80,c,.8);tune(s,'dul',80,c,.8,12)
    for k,c0 in enumerate(ch):
        b=k*4;r,t=CH[c0]
        for x in range(8):s.n('bass',(r if r<48 else r-12)+(12 if x in(3,6) else 0),b+x/2,.4,.8 if x%4==0 else .55)
        for x in((0,1.5,3) if k%2==0 else(0,1.5,2.5,3.5)):s.n('brass',[t[0]-12,t[1],t[2]],b+x,.3,.62)
        taiko(s,b,['O.xoO.xoO.xoOoxo','O..oO..oO.oxOOoo'][k%4==3],.9);drums(s,b,2 if k<8 else 3,'pkit')
        if k%4==0:s.n('timp',r+12 if r<41 else r,b,2,.8)
        if k%8==0:s.n('okit',49,b,2,.6)
        if k%8==7:
            for x in range(8):s.n('taiko',50+x,b+2+x/4,.3,.6+.05*x)
    s.render({'shenai':.35,'dul':.9,'erhu':.8,'horn':.9,'str':.7,'brass':.5,'bass':.85,'taiko':1.1,'pkit':.5,'timp':.7,'okit':.4},{'pkit':.08,'bass':.03,'taiko':.35,'horn':.5,'str':.5,'erhu':.4,'dul':.25},'bowl')
# ---------------------------------------------------------------- 4. menu: teahouse
def tea():
    s=Song(84,16,6);ch=['D','Bm','G','A','D','Bm','Em','A','G','A','F#m','Bm','G','Em','A','D']
    a="A5:1.5 F#5:.5 E5:1 D5:1 | F#5:2 -:.5 E5:.5 D5:.5 B4:.5 | D5:1.5 E5:.5 G5:1 B5:1 | A5:3 -:1 | D6:1.5 B5:.5 A5:1 F#5:1 | B5:1.5 A5:.5 F#5:2 | E5:1 G5:.5 F#5:.5 E5:1 B4:1 | E5:3 -:1"
    b="B5:1.5 D6:.5 B5:1 G5:1 | A5:1.5 B5:.5 A5:1 E5:1 | F#5:1 A5:.5 F#5:.5 E5:1 C#5:1 | D5:3 -:1 | G5:1.5 A5:.5 B5:1 D6:1 | B5:1 A5:.5 G5:.5 E5:2 | A5:1 B5:.5 A5:.5 F#5:1 E5:1 | D5:3 -:1"
    tune(s,'koto',0,a,.75);tune(s,'flute',32,b,.7);tune(s,'koto',32,b,.4,-12)
    for k,c0 in enumerate(ch):
        b=k*4;r,t=CH[c0]
        for x,p in enumerate([t[0]-12,t[2]-12,t[0],t[1],t[2],t[1],t[0],t[2]-12]):s.n('harp',p,b+x/2,1.2,.45)
        s.n('bass',r,b,1.8,.6);s.n('bass',r+7 if r+7<48 else r-5,b+2,1.6,.45);s.n('str',t,b,3.95,.33);s.n('vib',[t[1]+12],b+1.5,1,.3)
        for x in(1,3):s.n('kit',76 if x==1 else 77,b+x,.2,.3)
        for x in range(8):s.n('kit',70,b+x/2,.1,.2)
    s.render({'koto':1.2,'flute':.9,'harp':.8,'str':.55,'bass':.9,'vib':.5,'kit':.5},{'koto':.45,'flute':.5,'harp':.4,'str':.5,'bass':.05,'kit':.2},'tea')
IN.update({'saloon':(0,3,.42),'fiddle':(0,110,.6),'banjo':(0,105,.68),'harm':(0,22,.38),'acc':(0,21,.6),'upr':(0,32,.5),'steel':(0,25,.34),'slap':(0,36,.5),'clav':(0,7,.65),'epi':(0,4,.36),'sbass':(0,38,.5),'saw':(0,81,.45),'sqr':(0,80,.58),'pluck':(0,84,.36),'pad':(0,89,.5),'choir':(0,52,.5),'glock':(0,9,.4),'xyl':(0,13,.62),'tuba':(0,58,.5),'bsn':(0,70,.42),'picc':(0,72,.6),'tbell':(0,14,.5),'mbox':(0,10,.45),'mtr':(0,59,.6)})
BR=80
CH.update({'Gm':(31,[58,62,67]),'Bb':(34,[58,62,65]),'Cadd':(36,[60,64,67]),'E7':(40,[56,62,64]),'D7':(38,[57,60,66]),'G7':(31,[59,62,65]),'A7':(33,[55,61,64]),'C7':(36,[58,64,67]),'Fmaj':(41,[57,60,64]),'Dadd':(38,[57,62,64])})
# ---------------------------------------------------------------- 5. Dawson City: a gold rush saloon. Tack piano, fiddle, banjo, mouth organ and spoons, cut time in G
def dawson():
    s=Song(184,48,11);A=['G','G','C','G','G','Em','A7','D7'];A2=['G','G','C','G','C','G','D7','G'];B=['Em','Em','C','G','Em','Em','A7','D7'];C=['C','C','G','G','D7','D7','G','G7'];C2=['C','C','G','E7','A7','D7','G','G'];ch=A+A2+B+C+C2+A2
    a="B4:.5 D5:1 G5:1 F#5:.5 E5:1 | D5:.5 B4:1 G4:.5 A4:1 B4:1 | C5:.5 E5:1 A5:1 G5:.5 E5:1 | D5:2 -:.5 B4:.5 C5:.5 C#5:.5 | D5:.5 G5:1 B5:1 A5:.5 G5:1 | E5:.5 G5:1 E5:.5 D5:1 B4:1 | C#5:.5 E5:1 G5:.5 F#5:1 E5:1 | D5:1 F#5:1 A5:1 -:1"
    a2="B4:.5 D5:1 G5:1 F#5:.5 E5:1 | D5:.5 B4:1 G4:.5 A4:1 B4:1 | C5:.5 E5:1 A5:1 G5:.5 E5:1 | D5:2 -:.5 B4:.5 C5:.5 C#5:.5 | E5:.5 G5:1 C6:1 B5:.5 A5:1 | B5:.5 G5:1 D5:.5 E5:1 D5:1 | F#5:.5 A5:1 C6:.5 B5:.5 A5:.5 F#5:1 | G5:1 D5:.5 E5:.5 G5:1 -:1"
    r="E5:3 D5:1 | B4:2 G4:2 | C5:2 E5:1 G5:1 | D5:4 | E5:2 G5:1 B5:1 | A5:2 G5:1 E5:1 | C#5:2 E5:1 G5:1 | F#5:3 -:1"
    f="E5:.5 G5:.5 C6:.5 G5:.5 E5:.5 G5:.5 C6:.5 D6:.5 | E6:.5 D6:.5 C6:.5 A5:.5 G5:.5 E5:.5 C5:.5 E5:.5 | D5:.5 G5:.5 B5:.5 G5:.5 D5:.5 G5:.5 B5:.5 C6:.5 | D6:.5 C6:.5 B5:.5 A5:.5 G5:1 B5:1 | A5:.5 F#5:.5 D5:.5 F#5:.5 A5:.5 B5:.5 C6:.5 A5:.5 | F#5:.5 A5:.5 C6:.5 A5:.5 F#5:1 D5:1 | G5:.5 B5:.5 D6:.5 B5:.5 G5:.5 A5:.5 B5:.5 C6:.5 | D6:1 B5:1 G5:1 -:1"
    g="E5:.5 G5:.5 C6:.5 G5:.5 E5:.5 G5:.5 C6:.5 D6:.5 | E6:.5 D6:.5 C6:.5 A5:.5 G5:.5 E5:.5 C5:.5 E5:.5 | D5:.5 G5:.5 B5:.5 G5:.5 D6:1 B5:1 | G#5:.5 B5:.5 E6:.5 D6:.5 B5:1 G#5:1 | A5:.5 C#6:.5 E6:.5 C#6:.5 A5:.5 G5:.5 E5:.5 C#5:.5 | D5:.5 F#5:.5 A5:.5 C6:.5 B5:.5 A5:.5 F#5:.5 D5:.5 | G5:.5 B5:.5 A5:.5 F#5:.5 G5:1 D5:1 | G5:1 -:3"
    tune(s,'saloon',0,a,.85);tune(s,'saloon',0,a,.5,12);tune(s,'fiddle',32,a2,.8);tune(s,'saloon',32,a2,.45);tune(s,'harm',64,r,.8);tune(s,'fiddle',64,r,.4,-12);tune(s,'fiddle',96,f,.85);tune(s,'banjo',128,g,.8);tune(s,'fiddle',128,g,.6);tune(s,'saloon',160,a2,.85);tune(s,'fiddle',160,a2,.7,12);tune(s,'harm',160,a2,.5)
    for k,c0 in enumerate(ch):
        b=k*4;rt,t=CH[c0];sec=k//8;lo=rt if rt>=33 else rt+12
        five=lo+7 if lo+7<50 else lo-5
        s.n('upr',lo-(12 if lo>43 else 0)+0,b,.9,.8);s.n('upr',five-(12 if five>43 else 0),b+2,.9,.7)
        for x in(1,3):
            s.n('saloon' if sec!=2 else 'steel',[t[0],t[1],t[2]],b+x,.35,.55 if sec!=2 else .6)
            if sec in(3,4,5):s.n('acc',[t[0],t[2]],b+x,.4,.45)
        if sec in(1,2,3,5):
            for x,p in enumerate([t[0],t[1],t[2]+0,t[0]+12,t[1],t[2],t[0]+12,t[1]]):s.n('banjo',p,b+x/2,.4,.5 if x%4==0 else .38)
        if sec==2:s.n('acc',[t[0],t[1],t[2]],b,3.9,.35)
        for x in(1,3):s.n('kit',76,b+x,.2,.45)                     # spoons
        if sec!=0:
            for x in(1.5,3.5,3.75):s.n('kit',77,b+x,.1,.34)
        s.n('kit',35,b,.2,.6);s.n('kit',35,b+2,.2,.5)              # a boot on the floor
        if sec>=3:
            for x in(1,3):s.n('kit',39,b+x,.2,.35)
        if k%8==7:
            for x in range(4):s.n('kit',[76,77,76,77][x],b+2+x/2,.1,.5)
    s.render({'saloon':1.25,'fiddle':1.0,'banjo':1.05,'harm':.9,'acc':.5,'upr':.48,'steel':1.0,'kit':.5},{'saloon':.14,'fiddle':.22,'banjo':.12,'harm':.3,'acc':.2,'upr':.04,'steel':.15,'kit':.1},'dawson')
# ---------------------------------------------------------------- 6. the train: E minor, wheels on the joints, brass and suona
def train():
    s=Song(156,36,21);A=['Em','Em','Em','D','C','D','Em','Em'];B=['C','D','Em','G','C','D','Bm','Em'];C=['Am','Em','C','D'];ch=A+A+B+C+A
    a="E5:.5 E5:.5 G5:.5 E5:.5 B4:1 E5:1 | -:.5 E5:.5 G5:.5 A5:.5 B5:1 A5:.5 G5:.5 | E5:.5 E5:.5 G5:.5 E5:.5 B4:1 D5:1 | F#5:.5 E5:.5 D5:1 -:2 | G5:.5 G5:.5 E5:.5 G5:.5 A5:1 G5:1 | A5:.5 A5:.5 F#5:.5 A5:.5 B5:1 D6:1 | B5:1.5 A5:.5 G5:.5 A5:.5 B5:1 | E5:2 -:2"
    b="G5:3 A5:.5 B5:.5 | A5:3 F#5:1 | B5:2 E6:1 D6:1 | B5:3 -:1 | G5:2 C6:1 B5:1 | A5:2 D6:1 A5:1 | F#5:2 B5:1 A5:1 | E5:3 -:1"
    c="C6:1 A5:.5 E5:.5 A5:1 C6:1 | B5:1 G5:.5 E5:.5 G5:1 B5:1 | C6:1 G5:.5 E5:.5 G5:1 C6:1 | D6:.5 D6:.5 D6:.5 D6:.5 F#6:1 D6:1"
    tune(s,'mar',0,a,.9);tune(s,'xyl',0,a,.4);tune(s,'shenai',32,a,.75);tune(s,'mar',32,a,.6);tune(s,'erhu',64,b,.85);tune(s,'horn',64,b,.55,-12);tune(s,'xyl',96,c,.8);tune(s,'mtr',96,c,.6,-12);tune(s,'shenai',112,a,.7);tune(s,'xyl',112,a,.7,12);tune(s,'dul',112,a,.7)
    for k,c0 in enumerate(ch):
        b=k*4;r,t=CH[c0];sec=0 if k<8 else 1 if k<16 else 2 if k<24 else 3 if k<28 else 4;q=r if r<43 else r-12
        for x in range(8):s.n('bass',q+(12 if x in(3,7) else 0),b+x/2,.38,.8 if x%4==0 else .56)
        for x in range(16):s.n('kit',38 if x%4==2 else 42,b+x/4,.1,(.5 if x%4==2 else .3)*(1 if x%2==0 else .6))   # the wheels
        for x in(0,2):s.n('kit',36,b+x,.2,.8)
        for x in((.5,1.5,2.5,3.5) if sec!=2 else (1,3)):s.n('mtr' if sec in(1,4) else 'pizz',[t[0],t[1],t[2]],b+x,.22,.5)
        if sec in(2,3,4):s.n('str',t,b,3.9,.42)
        if k%8==7:s.n('acc',[76,79,82],b+2,.7,.42);s.n('acc',[76,79,82],b+3,.9,.45)     # the whistle
        if k in(8,16,28):s.n('kit',49,b,1,.55)
    s.render({'mar':.95,'xyl':.55,'shenai':.42,'erhu':.8,'horn':.5,'mtr':.5,'dul':.7,'pizz':.7,'str':.5,'bass':.95,'kit':.6,'acc':.4},{'kit':.1,'bass':.03,'erhu':.4,'shenai':.3,'mtr':.25,'str':.45,'xyl':.25,'mar':.2,'acc':.5},'train')
# ---------------------------------------------------------------- 7. the stairs: slow and funky in F, for a city that is all steps
def stairs():
    s=Song(106,24,31);A=['F','F','Dm','C','F','F','Bb','C'];B=['Dm','C','Bb','F','Dm','C','Gm','C'];ch=A+B+A
    a="F5:.75 A5:.25 C6:.5 A5:.5 -:.5 G5:.5 F5:.5 D5:.5 | C5:1 -:.5 F5:.5 G5:.25 A5:.75 -:.5 C5:.5 | D5:.75 F5:.25 A5:.5 G5:.5 -:.5 F5:.5 D5:1 | C5:.5 D5:.5 F5:.5 G5:1.5 -:1 | F5:.75 A5:.25 C6:.5 A5:.5 -:.5 C6:.5 D6:.5 C6:.5 | A5:1 -:.5 F5:.5 G5:.25 A5:.75 -:1 | D6:.75 C6:.25 A5:.5 F5:.5 G5:1 F5:1 | G5:2.5 -:1.5"
    b="A5:1.5 G5:.5 F5:1 D5:1 | G5:1.5 F5:.5 G5:1 C5:1 | D5:1 F5:1 A5:1.5 G5:.5 | F5:3 -:1 | A5:1.5 C6:.5 D6:1 A5:1 | C6:1.5 A5:.5 G5:1 E5:1 | D5:1 G5:1 A5:.5 G5:.5 F5:1 | G5:3 -:1"
    tune(s,'epi',0,a,.8);tune(s,'koto',0,a,.75);tune(s,'flute',32,b,.8);tune(s,'erhu',32,b,.4,-12);tune(s,'koto',64,a,.9);tune(s,'flute',64,a,.6);tune(s,'mtr',64,a,.4,-12)
    for k,c0 in enumerate(ch):
        b=k*4;r,t=CH[c0];q=r if r<43 else r-12;sec=k//8
        for x,o,v in((0,0,.9),(.75,0,.55),(1,12,.7),(1.75,10 if c0!='Dm' else 12,.5),(2.5,0,.75),(3,7,.6),(3.5,12,.6)):s.n('slap',q+o,b+x,.22,v)
        for x in(.5,1.25,1.5,2.75,3.5):s.n('clav',[t[0],t[1],t[2]],b+x,.15,.5)
        for x in range(16):s.n('kit',42,b+x/4+(.06 if x%2 else 0),.1,.42 if x%4==0 else .24)
        for x in(0,1.75,2.5):s.n('kit',36,b+x,.2,.85)
        for x in(1,3):s.n('kit',38,b+x,.2,.8);s.n('kit',39,b+x,.2,.35)
        for x in(1.75,3.25):s.n('kit',38,b+x,.1,.22)
        if sec>=1:s.n('str',t,b,3.9,.4)
        if sec==2:
            for x in(0,.5,2.75):s.n('mtr',[t[0],t[1],t[2]],b+x,.18,.55)
        if k%4==3:
            for x in range(4):s.n('sham',t[2]+[7,5,2,0][x],b+3+x/4,.3,.6)
        if k%8==0 and k:s.n('kit',49,b,1,.5)
    s.render({'epi':.75,'koto':1.1,'flute':.9,'erhu':.55,'slap':.9,'clav':.42,'mtr':.42,'str':.4,'sham':.5,'kit':.68},{'slap':.03,'kit':.1,'clav':.08,'koto':.3,'flute':.4,'epi':.25,'str':.4,'mtr':.2},'stairs')
# ---------------------------------------------------------------- 8. over the fog: a waltz, light and high, in A
def fog():
    s=Song(138,30,41);W=['D','A','Bm','F#m','G','D','Em','A'];V=['G','A','F#m','Bm','G','A','D','D'];ch=W+W+V+V+W
    a="F#5:2 A5:1 | E5:2 C#5:1 | D5:1.5 E5:.5 F#5:1 | C#5:3 | B4:1 D5:1 G5:1 | F#5:2 D5:1 | E5:1 G5:1 B5:1 | A5:3"
    a2="F#5:1 A5:1 D6:1 | C#6:2 A5:1 | B5:1.5 C#6:.5 D6:1 | A5:3 | G5:1 B5:1 D6:1 | F#6:2 D6:1 | E6:1 D6:1 B5:1 | A5:3"
    v="B5:2 D6:1 | C#6:1.5 B5:.5 A5:1 | A5:2 F#5:1 | D5:3 | G5:1 A5:1 B5:1 | C#6:1 B5:1 A5:1 | F#5:1 A5:1 D6:1 | D6:3"
    def tn(i,b,txt,vv,tr=0):
        for w in txt.replace('|',' ').split():
            q,d=w.split(':');s.n(i,pit(q)+tr,b,float(d)*.96,vv);b+=float(d)
    tn('cel',0,a,.8,12);tn('harp',0,a,.7);tn('flute',24,a2,.75);tn('cel',24,a2,.4,12);tn('erhu',48,v,.8);tn('flute',72,v,.7,12);tn('erhu',72,v,.6);tn('koto',96,a,.8);tn('flute',96,a2,.6)
    for k,c0 in enumerate(ch):
        b=k*3;r,t=CH[c0];sec=k//8;q=r if r<43 else r-12
        s.n('bass',q,b,2.6,.72)
        for x,p in enumerate([t[0],t[1],t[2],t[0]+12,t[2],t[1]]):s.n('harp' if sec else 'mbox',p+(0 if sec else 12),b+x/2,1.1,.48)
        s.n('choir' if sec in(1,3,4) else 'pad',t,b,2.95,.42)
        if sec>=1:
            for x in(1,2):s.n('pizz',t,b+x,.3,.4)
        if sec>=2:
            for x in range(6):s.n('pkit',42,b+x/2,.1,.3 if x%2==0 else .2)
            s.n('pkit',36,b,.2,.7);s.n('pkit',37,b+2,.2,.45);s.n('str',t,b,2.95,.4)
        if sec>=2 and k%8==0:s.n('okit',49,b,2,.4)
    s.render({'cel':.8,'harp':.8,'flute':.85,'erhu':.7,'koto':.9,'bass':.9,'choir':.4,'pad':.35,'mbox':.6,'pizz':.6,'pkit':.55,'okit':.3,'str':.45},{'cel':.5,'harp':.45,'flute':.55,'erhu':.55,'choir':.5,'mbox':.5,'pkit':.15,'bass':.05,'str':.5,'koto':.35},'fog')
# ---------------------------------------------------------------- 9. the interchange at night: synths, four on the floor, A minor
def neon():
    s=Song(134,32,51);A=['Am','Am','F','G2','Am','Am','F','E5'];B=['F','G2','Am','C','F','G2','Am','Am'];ch=A+A+B+A
    a="A4:.5 C5:.5 E5:.5 A5:.5 G5:.5 E5:.5 C5:.5 D5:.5 | E5:1.5 D5:.5 C5:.5 A4:1.5 | A4:.5 C5:.5 F5:.5 A5:.5 G5:.5 F5:.5 C5:.5 F5:.5 | D5:1.5 E5:.5 G5:.5 D5:1.5 | A4:.5 C5:.5 E5:.5 A5:.5 C6:.5 A5:.5 E5:.5 G5:.5 | A5:1.5 G5:.5 E5:.5 C5:1.5 | F5:.5 A5:.5 C6:.5 A5:.5 D6:.5 C6:.5 A5:.5 F5:.5 | E5:1 G#5:1 B5:1 -:1"
    b="C6:3 A5:1 | B5:3 G5:1 | A5:2 E5:1 G5:1 | G5:3 E5:1 | A5:2 C6:1 F6:1 | D6:2 B5:1 G5:1 | A5:4 | -:4"
    tune(s,'pluck',0,a,.8);tune(s,'koto',0,a,.7);tune(s,'sqr',32,a,.6);tune(s,'koto',32,a,.7,12);tune(s,'saw',64,b,.65);tune(s,'erhu',64,b,.6);tune(s,'sqr',96,a,.6);tune(s,'pluck',96,a,.8,12)
    for k,c0 in enumerate(ch):
        b=k*4;r,t=CH[c0];q=r if r<43 else r-12;sec=k//8
        for x in range(16):
            if x%4:s.n('sbass',q+(12 if x%4==2 else 0),b+x/4,.2,.72 if x%4==2 else .5)
        for x in range(4):s.n('kit',36,b+x,.2,.95)
        for x in range(4):s.n('kit',46 if sec else 42,b+x+.5,.15,.45)
        if sec:
            for x in(1,3):s.n('kit',39,b+x,.2,.7);s.n('kit',38,b+x,.2,.45)
        s.n('pad',t,b,3.95,.45)
        if sec in(1,3):
            for x in(0,.75,1.5,2.5,3.25):s.n('pluck',[t[0]+12,t[1]+12,t[2]+12],b+x,.2,.42)
        if sec==2:
            for x in range(16):s.n('pluck',[t[0],t[1],t[2],t[0]+12][x%4]+12,b+x/4,.2,.35)
        if k%8==0:s.n('kit',49,b,1,.55)
        if k%8==7:
            for x in range(8):s.n('kit',38,b+2+x/4,.1,.3+.06*x)
    s.render({'pluck':.6,'koto':.9,'sqr':.3,'saw':.5,'erhu':.9,'sbass':.62,'pad':.4,'kit':.68},{'sbass':.03,'kit':.08,'pluck':.3,'koto':.3,'saw':.35,'sqr':.25,'erhu':.45,'pad':.4},'neon')
# ---------------------------------------------------------------- 10. the marble run: a toy band in C
def marble():
    s=Song(148,32,61);A=['C','C','F','C','G','G','C','G'];B=['Am','Em','F','C','Am','Em','D7','G'];C=['F','G','C','Am','F','G','C','C'];ch=A+A[:6]+['C','C']+B+C
    a="C5:.5 E5:.5 G5:1 E5:.5 G5:.5 C6:1 | B5:.5 A5:.5 G5:1 E5:2 | F5:.5 A5:.5 C6:1 A5:.5 C6:.5 F6:1 | E6:.5 D6:.5 C6:1 G5:2 | D5:.5 G5:.5 B5:1 G5:.5 B5:.5 D6:1 | F6:.5 E6:.5 D6:1 B5:1 G5:1 | C6:.5 B5:.5 C6:.5 D6:.5 E6:1 C6:1 | D6:1 B5:1 G5:1 -:1"
    a2=a.rsplit('|',2)[0]+"| C6:.5 G5:.5 E5:.5 G5:.5 C6:1 E6:1 | C6:1 -:3"
    b="A5:1 E5:1 A5:1 C6:1 | B5:1.5 A5:.5 G5:1 E5:1 | F5:1 A5:1 C6:1 A5:1 | G5:3 -:1 | A5:1 E5:1 A5:1 C6:1 | B5:1 E6:1 D6:1 B5:1 | A5:1 F#5:1 A5:1 D6:1 | B5:2 G5:1 -:1"
    c="A5:.5 C6:.5 A5:.5 F5:.5 A5:1 C6:1 | B5:.5 D6:.5 B5:.5 G5:.5 B5:1 D6:1 | E6:.5 D6:.5 C6:.5 B5:.5 C6:1 G5:1 | A5:.5 B5:.5 C6:.5 D6:.5 E6:1 C6:1 | F6:.5 E6:.5 D6:.5 C6:.5 A5:1 F5:1 | G5:.5 A5:.5 B5:.5 C6:.5 D6:1 B5:1 | C6:1 G5:1 E5:1 G5:1 | C6:1 -:3"
    tune(s,'mbox',0,a,.85);tune(s,'glock',0,a,.4);tune(s,'xyl',32,a2,.85);tune(s,'picc',32,a2,.6);tune(s,'bsn',64,b,.8,-12);tune(s,'cel',64,b,.6,12);tune(s,'xyl',96,c,.8);tune(s,'picc',96,c,.65);tune(s,'glock',96,c,.4)
    for k,c0 in enumerate(ch):
        b=k*4;r,t=CH[c0];q=r if r>=33 else r+12;q=q if q<46 else q-12;sec=k//8
        s.n('tuba',q,b,.6,.8);s.n('tuba',q+7 if q+7<48 else q-5,b+2,.6,.7)
        for x in(1,3):s.n('pizz',[t[0],t[1],t[2]],b+x,.25,.6)
        if sec:
            for x in(.5,1.5,2.5,3.5):s.n('mar',t[2],b+x,.2,.35);s.n('kit',77,b+x,.1,.3)
        s.n('kit',36,b,.2,.6);s.n('kit',36,b+2,.2,.5)
        for x in(1,3):s.n('kit',37 if sec<3 else 38,b+x,.2,.45)
        for x in range(8):s.n('kit',42,b+x/2,.1,.22)
        if sec==2:s.n('str',t,b,3.9,.35)
        if k%4==3:                                                     # a marble drops down the steps
            for x in range(8):s.n('glock',96-[0,3,5,8,12,15,17,20][x],b+2+x/4,.2,.4)
    s.render({'mbox':1.0,'glock':.4,'xyl':.65,'picc':.55,'bsn':.8,'cel':.7,'tuba':.9,'pizz':.8,'mar':.6,'kit':.5,'str':.4},{'mbox':.3,'glock':.4,'xyl':.25,'picc':.35,'bsn':.25,'tuba':.08,'kit':.12,'pizz':.25,'cel':.4},'marble')
for f in (sys.argv[1:] or ['road','night','bowl','tea','dawson','train','stairs','fog','neon','marble']):globals()[f]()
