# The players: recorded instruments. All samples CC0 (sfzinstruments: Osiris piano, Emily guitar, Rubner double bass, erhu, Swirly drums);
# the beat is a plain two-bar loop played with the recorded drums.
import glob,os,re,functools,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
SR=44100;D='/home/claude/sfzinstruments/';NN={'c':0,'db':1,'d':2,'eb':3,'e':4,'f':5,'gb':6,'g':7,'ab':8,'a':9,'bb':10,'b':11}
def filt(y,f,t,o=2): return sosfilt(butter(o,f,t,fs=SR,output='sos'),y,axis=0)
@functools.lru_cache(900)
def wav(f,sec=9):
    i=sf.info(f);x,r=sf.read(f,frames=int(sec*i.samplerate),dtype='float32',always_2d=True)
    if r!=SR: x=resample_poly(x,SR//np.gcd(SR,r),r//np.gcd(SR,r),axis=0).astype(np.float32)
    x=x[:,:2] if x.shape[1]>1 else np.repeat(x,2,1);a=np.abs(x).max(1);h=np.argmax(a>a.max()*.02);return x[max(0,h-80):]
def bank(pat,rx,off,vel):
    B={}
    for f in sorted(glob.glob(D+pat)):
        m=re.match(rx,os.path.basename(f).lower())
        if m: g=m.groupdict();B.setdefault(NN[g['n']]+12*int(g['o'])+off,{}).setdefault(vel.index(g['v']) if vel else 0,[]).append(f)
    return B
N=r'(?P<n>[a-g]b?)(?P<o>-?\d)'
GTR=bank('karoryfer.emilyguitar/notes/*.wav',N+r'_(?P<v>\w+)_rr\d',12,['p','mp','mf','f']);PIZ=bank('dsmolken.double-bass/pizz/*.wav',r'pizz_'+N+r'_(?P<v>[pmf])',12,['p','m','f']);ARC=bank('dsmolken.double-bass/arco/*down.wav',r'arco_'+N+r'_(?P<v>pp|p|mf|f|ff)_',12,['pp','p','mf','f','ff'])
ERH=bank('aliexpress-erhu/Samples/sus/*.wav',r'erhu_'+N+'_sus',0,None);ERS=bank('aliexpress-erhu/Samples/st/*.wav',r'erhu_'+N+'_st',0,None);PNO=bank('osiris_piano/UC-Sus/B/*.flac',r'piano_uc-sus_micb_'+N+r'_vl(?P<v>\d)',24,['1','2'])
turn={}
def pick(B,p,v):
    k=min(B,key=lambda q:abs(q-p)+(.1 if q>p else 0));L=B[k];w=sorted(L);l=w[min(len(w)-1,int(v*len(w)))];S=L[l];t=turn[(id(B),k,l)]=turn.get((id(B),k,l),-1)+1;return wav(S[t%len(S)]),k
def shift(x,ratio,n,start=0):
    pos=start+(np.cumsum(ratio) if np.ndim(ratio) else np.arange(n)*ratio);pos=pos[pos<len(x)-2];i=pos.astype(int);f=(pos-i)[:,None];return x[i]*(1-f)+x[i+1]*f
def put(Y,y,at):
    i=int(at*SR)
    if i<0:y=y[-i:];i=0
    y=y[:len(Y)-i];Y[i:i+len(y)]+=y
def plucked(Y,B,notes,rel=.25,ring=6):
    for t,p,d,v in notes:
        x,k=pick(B,p,v);n=int(min(ring,d+rel*3)*SR);y=shift(x,2**((p-k)/12),n);e=np.ones(len(y));h=int(d*SR)
        if h<len(y): e[h:]=np.exp(-np.arange(len(y)-h)/SR/rel*1.6)
        e[-min(400,len(y)):]*=np.linspace(1,0,min(400,len(y)));put(Y,y*(e*(.35+.65*v))[:,None],t)
def bowed(Y,B,notes,slide=.09,vib=.0,rng=None,skip=.16,tail=.22):
    """notes joined under one bow where they touch: the pitch slides into the next, long ones open into vibrato and swell"""
    for i,(t,p,d,v) in enumerate(notes):
        a=notes[i-1] if i else None;b=notes[i+1] if i+1<len(notes) else None;tied=a and t-(a[0]+a[2])<.06;on=b and b[0]-(t+d)<.06;q_=tail<.1;pre=(.012 if q_ else .045) if tied else 0;L=d+pre+((.012 if q_ else .05) if on else tail);n=int(L*SR);T=np.arange(n)/SR;x,k=pick(B,p,v);semi=np.zeros(n)
        if tied and abs(p-a[1])<=5: s=slide*rng.uniform(.6,1.2);semi+=(a[1]-p)*(1-1/(1+np.exp(-(T-pre*.5-s*.35)/(s*.16))))
        elif not tied: semi-=.35*np.exp(-T/.05)
        if d>.55 and vib: rate=rng.uniform(4.7,5.5);dep=np.clip((T-.32)/.5,0,1)*vib*rng.uniform(.8,1.1);semi+=dep*np.sin(2*np.pi*rate*T+rng.uniform(0,6))
        r=2**((p-k+semi)/12);need=r.sum()+ (skip*SR if tied or tail<.1 else 0)
        if need>len(x)-10: # a note longer than the recording: go back into the middle of it, joined softly
            m=int(len(x)*.35);c=int(.25*SR);w=x;e=int(len(x)*.85)
            while len(w)<need+c+10: q=w[:e if w is x else len(w)-c//2];z=x[m:e];f=np.linspace(0,1,c)[:,None];w=np.concatenate([q[:-c],q[-c:]*np.sqrt(1-f)+z[:c]*np.sqrt(f),z[c:]])
            x=w
        y=shift(x,r,n,skip*SR if tied or tail<.1 else 0);T=T[:len(y)];up=(.014 if q_ else .05) if tied else (.008 if q_ else .02);dn=(.022 if q_ else .06) if on else min(.2,tail*.9);e=np.minimum(1,T/up)*np.clip((L-T)/dn,0,1);sw=1+.22*np.sin(np.pi*np.clip(T/max(d,.1),0,1)) if d>.5 else 1
        put(Y,y*(np.sqrt(e) *sw*(.45+.55*v))[:,None],t-pre)
S=D+'karoryfer.swirly-drums/Samples/'
KIT={'kick':('marching_kick','marching_kick_vl%d_rr*_beater.wav'),'snare':('snare_main','snare_hit_vl%d_rr*_top.wav'),'edge':('snare_edge','snare_edge_vl%d_rr*_top.wav'),'hat':('hat_closed','hh_closed_vl%d_rr*.wav'),'tight':('hat_tight','hh_tight_vl%d_rr*.wav'),'open':('hat_half','hh_half_vl%d_rr*.wav'),'foot':('hat_foot','hh_foot_vl%d_rr*.wav'),'ride':('ride','ride_vl%d_rr*.wav')}
@functools.lru_cache(None)
def layers(k):
    d,p=KIT[k];o=[]
    for i in range(1,16):
        f=sorted(glob.glob(S+d+'/'+p%i))
        if f:o.append(f)
    return o
# The beat: a two-bar loop off a sampler, the same every time round. Kick, a snare on 2 and 4, hats in eighths. The feel is fixed: the snare a hair early, the hats between the beats a hair late
KICKS={'fall':([0,2],[0,2,3.75]),'nod':([0,2.5],[0,2.5]),'two':([0,2],[0,2]),'push':([0,2.5],[0,1.5,2.5])}
def hit(k,layer,sec,tune=1.,low=9000):
    L=layers(k);x=wav(L[min(len(L)-1,int(layer*len(L)))][0],3);n=int(sec*SR);y=shift(x,tune,min(n,int(len(x)/tune)-3));e=np.ones(len(y));h=len(y)//3;e[h:]=np.linspace(1,0,len(y)-h)**2;y=filt(y*e[:,None],low,'low');return y/np.sqrt((y[:int(.06*SR)]**2).mean()*.5+1e-9)*.1
def beatloop(H,bars,beat,kind,quiet=(),snare=1.,off=.03):
    K=hit('kick',.55,.5,.8,2200);n=len(K);tt=np.arange(n)/SR;K=np.tanh((K+.16*(np.sin(2*np.pi*(56*tt+1.1*(1-np.exp(-tt*38))))*np.minimum(1,tt/.004)*np.exp(-tt*11))[:,None])*2.2)/2.2 # the drum, and some weight under it
    S_=hit('snare',.6,.3,.88,7500);L=layers('snare');w=wav(L[int(.6*len(L))][0].replace('_top','_btm'),3)[:len(S_)];w=filt(w*np.exp(-np.arange(len(w))/SR*13)[:,None],[900,7500],'band');S_[:len(w)]+=w/np.sqrt((w[:int(.06*SR)]**2).mean()*.5+1e-9)*.075;S_=np.tanh(S_*2.4)/2.4
    T=hit('tight',.45,.09,.96,7500);T2=hit('tight',.3,.07,.96,6500)
    for b in range(bars):
        if b in quiet:continue
        for x in KICKS[kind][b%2]:H.setdefault('kick',[]).append(((b*4+x)*beat+(off*beat if x%1==.75 else 0),K*(1. if x==0 else .55 if x%1==.75 else .82)))
        for x in (1,3):H.setdefault('snare',[]).append(((b*4+x)*beat-.008,S_*snare))
        for x in range(8):H.setdefault('hat',[]).append(((b*4+x/2)*beat+(off*beat if x%2 else 0),T*(.9 if x%4==0 else .75) if x%2==0 else T2*.62))
if __name__=='__main__':
    def f0(x):
        x=x[int(.25*SR):int(.25*SR)+16384].mean(1);x=x*np.hanning(len(x));c=np.fft.irfft(np.abs(np.fft.rfft(x,65536))**2);a=int(SR/1400);b=int(SR/28);i=a+np.argmax(c[a:b]);
        for q in(4,3,2):
            if i//q>a and c[i//q-3:i//q+4].max()>.9*c[i]:i=i//q-3+np.argmax(c[i//q-3:i//q+4]);break
        return 69+12*np.log2(SR/i/440)
    for n,B in(('gtr',GTR),('pizz',PIZ),('arco',ARC),('erhu',ERH),('erhu st',ERS),('piano',PNO)):
        K=sorted(B);print(n,K[0],K[-1],len(K),'layers',sorted(B[K[len(K)//2]]),'heard minus named:',[round(f0(wav(B[k][sorted(B[k])[0]][0]))-k,1) for k in K[::max(1,len(K)//9)]],'len',[round(len(wav(B[k][sorted(B[k])[0]][0]))/SR,1) for k in K[::max(1,len(K)//5)]])
    for k in KIT:print(k,len(layers(k)),end=' ')
