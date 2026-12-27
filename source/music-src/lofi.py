# The music of Chongqing Roll: eleven slow lo-fi loops written for this game, played on the MuseScore General sound set.
# Warm electric piano, a deep round bass, a laid-back hip hop beat with crisp hats, one quiet lead instrument for each place, then tape wobble and vinyl crackle.
import sys,types,subprocess
sys.modules['pyaudio']=types.ModuleType('pyaudio')
import tinysoundfont,numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
SR=44100;BASS=.95
IN={'epi':(0,4,.46),'pno':(0,0,.55),'gtr':(0,24,.62),'steel':(0,25,.6),'vib':(0,11,.38),'koto':(0,107,.6),'flute':(0,73,.58),'pan':(0,75,.42),'kal':(0,108,.6),'harm':(0,22,.4),'cel':(0,8,.35),'pad':(0,89,.5),'bass':(0,32,.5),'kit':(128,0,.5),'clap':(128,25,.5),'kick':(128,8,.5),'hat':(128,25,.56),'rim':(128,0,.42)}
Q={'M9':[4,7,11,14],'M7':[4,7,11,12],'m9':[3,7,10,14],'m7':[3,7,10,12],'m11':[3,10,14,17],'13':[4,10,14,21],'9':[4,7,10,14],'sus':[5,7,10,14],'69':[4,7,9,14]}
SC=[0,2,4,7,9] # the five notes the tunes are made of
def lp(y,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),y,axis=0)
def hp(y,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),y,axis=0)
def song(out,bpm,key,prog,lead,tune,seed,drums='a',lvl=.75,comp='epi',top=7500,octv=0,kb='56k'):
    r=np.random.default_rng(seed);b=60/bpm;bars=len(tune)*4;L=bars*4*b;N=int(round(L*SR));tail=int(4*SR);ev={}
    sw=lambda x:x+(.09 if abs((x*4)%2-1)<.01 else 0)+(.02 if abs((x*2)%2-1)<.01 else 0)
    def n(i,p,beat,d,v,late=0): ev.setdefault(i,[]).append((max(0,sw(beat)*b+late+abs(r.normal(0,.007))),int(p),float(np.clip(v*(1+r.normal(0,.08)),.04,1)),d*b))
    prev=[60,64,67,71];kicks=[]
    for k in range(bars):
        o=k*4;sec=k//4;full=0<sec
        for (ro,q,at,du) in prog[k%len(prog)]:
            root=key+ro;pc=[(root+x)%12 for x in Q[q]];best=None
            for inv in range(4): # the inversion that moves the hand least
                v=[];last=52+inv*2
                for x in pc[inv:]+pc[:inv]:
                    while last%12!=x:last+=1
                    v.append(last);last+=1
                c=sum(abs(a-z) for a,z in zip(v,prev))+max(0,v[-1]-76)*3
                if best is None or c<best[0]:best=(c,v)
            prev=v=best[1]
            for j,p in enumerate(v): n(comp,p,o+at+j*.018,du*.96,.5-.03*j)
            if full and du>2 and r.random()<.6:
                for p in v[1:]: n(comp,p,o+at+2.5,.8,.3)
            if sec%2: n('pad',v[1],o+at,du,.3);n('pad',v[3],o+at,du,.28)
            br=29+(root-29)%12
            n('bass',br,o+at,min(du*.8,1.7),.72)
            if du>2: n('bass',br+7 if br+7<43 else br-5,o+at+2.5,.9,.5);(r.random()<.45 and n('bass',br+12 if br<33 else br,o+at+3.5,.4,.42))
        if full or k>=2 or out=='win':
            K={'a':[0,2.5],'b':[0,1.75,2.5],'c':[0,2.25]}[drums]
            for x in K: n('kick',36,o+x,.3,.8 if x==0 else .66);kicks.append(sw(o+x)*b)
            if k%4==3: n('kick',36,o+3.5,.3,.5);kicks.append(sw(o+3.5)*b)
            for x in (1,3): n('rim' if drums=='c' else 'kit',37 if drums=='c' else 38,o+x,.3,.72,.012);n('clap',39,o+x,.3,.5,.016)
            if k%4==2 and drums!='c': n('kit',38,o+3.75,.2,.22)
            for x in range(8): n('hat',42,o+x/2,.1,(.42 if x%2 else .6)*(1 if r.random()<.94 else .5))
            for x in ([1.25,2.75] if k%2 else [3.25]): n('hat',42,o+x,.1,.3)
            if k%4==3: [n('hat',42,o+3.5+q/6,.08,.3+.07*q) for q in (1,2)]
            if k%8==7: n('hat',46,o+2.5,.4,.35)
    # the tune: one line for each four bars, 'step:beats', '-' is a rest; steps count up the five-note scale
    for s,line in enumerate(tune):
        x=s*16;tot=0
        for w in line.split():
            a,d=w.split(':');d=float(d);tot+=d
            if a!='-': a=int(a);n(lead,key+12+octv+12*(a//5)+SC[a%5],x,d*.98,.55,.012)
            x+=d
        assert abs(tot-16)<1e-6,(out,s,tot)
    # how loud each player is, measured over the passages where they play (the bass is kept modest: this is heard on phones)
    # how loud each player is, measured over the passages where they play
    G={'epi':.72,'pno':.72,'pad':.22,'kick':1.0,'kit':.92,'clap':.5,'rim':.75,'hat':.42};G.update({'rim':.42,'clap':.26,'hat':.34} if drums=='c' else {});G[lead]=lvl*.95 if lead!=comp else .72;RV={'epi':.22,'pno':.3,'pad':.4,'bass':.02,'kick':.02,'kit':.1,'clap':.16,'rim':.2,'hat':.05,lead:.42}
    duck=np.ones(N+tail);t=np.arange(int(.32*SR))/SR;dip=1-.3*np.exp(-t*11)
    for k in kicks: i=int(k*SR);duck[i:i+len(dip)]=np.minimum(duck[i:i+len(dip)],dip[:len(duck)-i])
    mix=np.zeros((N+tail,2));wet=np.zeros((N+tail,2))
    for i,E in ev.items():
        if i=='bass': continue
        bank,pre,pan=IN[i];sy=tinysoundfont.Synth(gain=-8,samplerate=SR);f=sy.sfload('ms.sf3');ch=9 if bank==128 else 0;sy.program_select(ch,f,bank,pre,bank==128);A=[]
        for t0,p,v,d in E:A+=[(t0,1,p,v),(max(t0+.05,t0+d),0,p,0)]
        A.sort(key=lambda a:(a[0],a[1]));y=[];pos=0
        for t0,on,p,v in A:
            k=int(t0*SR)
            if k>pos:y.append(np.frombuffer(bytes(sy.generate(k-pos)),np.float32).copy());pos=k
            sy.noteon(ch,p,max(1,int(v*127))) if on else sy.noteoff(ch,p)
        if N+tail>pos:y.append(np.frombuffer(bytes(sy.generate(N+tail-pos)),np.float32).copy())
        y=np.concatenate(y).reshape(-1,2)[:N+tail].astype(float)
        if i in('kick','kit','hat','clap','rim'): y=lp(y,{'kick':3000,'kit':8500,'hat':11000,'clap':9000,'rim':8000}[i]);y=hp(y,5000) if i=='hat' else y;y=np.tanh(y/max(1e-6,np.abs(y).max())*1.8)
        else: y=hp(lp(y,4200),130)*duck[:len(y),None]
        y*=np.array([np.sqrt(2*(1-pan)),np.sqrt(2*pan)])*(G.get(i,.8)*(.1/max(1e-6,np.sqrt(np.mean(np.sort((y[:len(y)//2205*2205]**2).reshape(-1,2205,2).mean((1,2)))[-len(y)//2205//3:])))));mix[:len(y)]+=y;wet[:len(y)]+=y*RV.get(i,.25)
    y=np.zeros(N+tail) # the bass
    for t0,p,v,d in ev['bass']:
        k=int((d+.12)*SR);T=np.arange(k)/SR;f=440*2**((p-69)/12)*(1+.35*np.exp(-T*60));w=np.sin(2*np.pi*np.cumsum(f)/SR);w=np.tanh(w*1.7+.12)-np.tanh(.12)
        e_=np.minimum(1,T/.006)*np.exp(-T*.9)*np.minimum(1,np.maximum(0,(d+.12-T)/.1));i=int(t0*SR);w=(w*e_*v)[:N+tail-i];y[i:i+len(w)]+=w
    y=lp(y,900)*(1-(1-duck)*1.8);y*=.1/np.sqrt((y**2).mean());mix+=y[:,None]*BASS
    m=int(2.2*SR);q=np.random.default_rng(5);ir=q.normal(0,1,(m,2))*np.exp(-np.arange(m)/SR*2.9)[:,None];ir=sosfilt(butter(2,[250,3200],'band',fs=SR,output='sos'),ir,axis=0);ir/=np.sqrt((ir**2).sum(0))
    y=mix+.75*np.stack([fftconvolve(wet[:,c],ir[:,c])[:N+tail] for c in(0,1)],1);o=y[:N].copy();o[:tail]+=y[N:]
    # tape: a slow wobble in pitch with a whole number of turns in the loop, so the join is clean
    T=np.arange(N);c1=round(L*.42);c2=round(L*2.7);src=T+52*np.sin(2*np.pi*c1*T/N)+4*np.sin(2*np.pi*c2*T/N);o=np.stack([np.interp(src%N,np.arange(N+1),np.append(o[:,c],o[0,c])) for c in(0,1)],1)
    o=np.concatenate([o[-SR:],o]);o=hp(lp(o,top),38)[SR:];o/=np.sqrt((o**2).mean())/.15;o=np.tanh(o*1.15)*.88
    cr=np.zeros((N,2));k=r.integers(0,N,int(L*7));cr[k,r.integers(0,2,len(k))]=r.exponential(.09,len(k))*r.choice([-1,1],len(k));cr=hp(lp(cr,6500),900);hiss=lp(r.normal(0,1,(N,2)),4500)*.0016;o+=cr*.55+hiss
    e=int(.25*SR);z=np.concatenate([o[-e:],o,o[:e]])
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a',kb,'-ar','32000',out+'.mp3'],input=(np.clip(z,-1,1)*32767).astype('<i2').tobytes(),check=True);print(out,round(L,4),'peak',round(abs(o).max(),2),flush=True)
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
    for f in(sys.argv[1:] or T):T[f]()
