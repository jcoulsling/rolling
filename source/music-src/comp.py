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
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','80k','-ar','44100',out+'.mp3'],input=p,check=True)
        subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-',out+'.wav'],input=(np.clip(np.concatenate([o,o]),-1,1)*32767).astype('<i2').tobytes());print(out,round(s.L,4))
# melody text: "note:beats" with note names, '-' rests
NM={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def P(x): a=NM[x[0]];k=1
def pit(x):
    a=NM[x[0]];k=1
    while x[k] in '#b':a+=1 if x[k]=='#' else -1;k+=1
    return a+12*(int(x[k:])+1)
def tune(s,i,b,txt,v=.75,tr=0,leg=.95):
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
for f in (sys.argv[1:] or ['road','night','bowl','tea']):globals()[f]()
