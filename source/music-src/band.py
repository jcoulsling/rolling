# The players: recorded instruments and drummers. All samples CC0 (sfzinstruments: Osiris piano, Emily guitar, Rubner double bass, erhu, Swirly drums);
# the drum parts are performances from the Groove MIDI Dataset (Google Magenta, CC BY 4.0), by way of florento/mei-gmd.
import glob,os,re,functools,numpy as np,soundfile as sf,mido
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
def bowed(Y,B,notes,slide=.09,vib=.0,rng=None,skip=.16):
    """notes joined under one bow where they touch: the pitch slides into the next, long ones open into vibrato and swell"""
    for i,(t,p,d,v) in enumerate(notes):
        a=notes[i-1] if i else None;b=notes[i+1] if i+1<len(notes) else None;tied=a and t-(a[0]+a[2])<.06;on=b and b[0]-(t+d)<.06;pre=.045 if tied else 0;L=d+pre+(.05 if on else .22);n=int(L*SR);T=np.arange(n)/SR;x,k=pick(B,p,v);semi=np.zeros(n)
        if tied and abs(p-a[1])<=5: s=slide*rng.uniform(.6,1.2);semi+=(a[1]-p)*(1-1/(1+np.exp(-(T-pre*.5-s*.35)/(s*.16))))
        elif not tied: semi-=.35*np.exp(-T/.05)
        if d>.55 and vib: rate=rng.uniform(4.7,5.5);dep=np.clip((T-.32)/.5,0,1)*vib*rng.uniform(.8,1.1);semi+=dep*np.sin(2*np.pi*rate*T+rng.uniform(0,6))
        r=2**((p-k+semi)/12);need=r.sum()+ (skip*SR if tied else 0)
        if need>len(x)-10: # a note longer than the recording: go back into the middle of it, joined softly
            m=int(len(x)*.35);c=int(.25*SR);w=x;e=int(len(x)*.85)
            while len(w)<need+c+10: q=w[:e if w is x else len(w)-c//2];z=x[m:e];f=np.linspace(0,1,c)[:,None];w=np.concatenate([q[:-c],q[-c:]*np.sqrt(1-f)+z[:c]*np.sqrt(f),z[c:]])
            x=w
        y=shift(x,r,n,skip*SR if tied else 0);T=T[:len(y)];up=.05 if tied else .02;dn=.06 if on else .2;e=np.minimum(1,T/up)*np.clip((L-T)/dn,0,1);sw=1+.22*np.sin(np.pi*np.clip(T/max(d,.1),0,1)) if d>.5 else 1
        put(Y,y*(np.sqrt(e) *sw*(.45+.55*v))[:,None],t-pre)
S=D+'karoryfer.swirly-drums/Samples/'
KIT={'kick':('marching_kick','marching_kick_vl%d_rr*_beater.wav'),'snare':('snare_main','snare_hit_vl%d_rr*_top.wav'),'edge':('snare_edge','snare_edge_vl%d_rr*_top.wav'),'hat':('hat_closed','hh_closed_vl%d_rr*.wav'),'tight':('hat_tight','hh_tight_vl%d_rr*.wav'),'open':('hat_half','hh_half_vl%d_rr*.wav'),'foot':('hat_foot','hh_foot_vl%d_rr*.wav'),'ride':('ride','ride_vl%d_rr*.wav')}
MAP={36:'kick',38:'snare',40:'snare',37:'edge',42:'tight',22:'hat',26:'open',46:'open',44:'foot',51:'ride',59:'ride',53:'ride'};VOL={'kick':1.25,'snare':.62,'edge':.5,'hat':.5,'tight':.5,'open':.34,'foot':.3,'ride':.4}
@functools.lru_cache(None)
def layers(k):
    d,p=KIT[k];o=[]
    for i in range(1,16):
        f=sorted(glob.glob(S+d+'/'+p%i))
        if f:o.append(f)
    return o
def drummer(f,bars,first=0,step=4):
    """a stretch of a drummer's performance, in beats. Takes the calmest one of the length that is wanted"""
    m=mido.MidiFile(f'/home/claude/florento/mei-gmd/{f}');t=0;ev=[]
    for tr in m.tracks:
        t=0
        for x in tr:
            t+=x.time
            if x.type=='note_on' and x.velocity:ev.append((t/m.ticks_per_beat,x.note,x.velocity))
    ev.sort();tot=int(ev[-1][0]//4)+1;w=min(bars,tot);best=None
    for s in range(0,tot-w+1):
        E=[(b-s*4,n,v) for b,n,v in ev if s*4-.12<=b<(s+w)*4-.12];per=np.bincount([int(max(0,b)//4) for b,_,_ in E],minlength=w);c=sum(n in(43,45,48,50,47,58,49,55,57,52) for _,n,_ in E)*.6+per.std()*2+(per<4).sum()*8
        if best is None or c<best[0]:best=(c,s,E)
    E=best[2];o=[];k=0
    while k*w<bars: o+=[(b+k*w*4,n,v) for b,n,v in E if b+k*w*4<bars*4-.1];k+=1
    print('   drums',f,'has',tot,'bars, from',best[1],'using',w,'score',round(best[0],1));return o
def drums(H,ev,beat,quiet,hard=.8):
    for b,n,v in ev:
        k=MAP.get(n)
        if not k or int(max(b,0)//4) in quiet:continue
        L=layers(k);q=(v/127)**.9*hard;S_=L[min(len(L)-1,int(q*len(L)))];t=turn[(k,)]=turn.get((k,),-1)+1;y=wav(S_[t%len(S_)],3);H.setdefault('kick' if k=='kick' else 'kit',[]).append((b*beat,y*(VOL[k]*(.3+.7*q)/max(.05,1))*1))
if __name__=='__main__':
    def f0(x):
        x=x[int(.25*SR):int(.25*SR)+16384].mean(1);x=x*np.hanning(len(x));c=np.fft.irfft(np.abs(np.fft.rfft(x,65536))**2);a=int(SR/1400);b=int(SR/28);i=a+np.argmax(c[a:b]);
        for q in(4,3,2):
            if i//q>a and c[i//q-3:i//q+4].max()>.9*c[i]:i=i//q-3+np.argmax(c[i//q-3:i//q+4]);break
        return 69+12*np.log2(SR/i/440)
    for n,B in(('gtr',GTR),('pizz',PIZ),('arco',ARC),('erhu',ERH),('erhu st',ERS),('piano',PNO)):
        K=sorted(B);print(n,K[0],K[-1],len(K),'layers',sorted(B[K[len(K)//2]]),'heard minus named:',[round(f0(wav(B[k][sorted(B[k])[0]][0]))-k,1) for k in K[::max(1,len(K)//9)]],'len',[round(len(wav(B[k][sorted(B[k])[0]][0]))/SR,1) for k in K[::max(1,len(K)//5)]])
    for k in KIT:print(k,len(layers(k)),end=' ')
