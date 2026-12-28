# The music of Chongqing Roll. Real melodies, real instruments; the chords and the arrangements were made for this game.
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
DRUMS=False # no percussion; the kinds in the list below still set where the bass leans
def make(name,bpm,mel,tr,plan,drum,seed,first=0,intro=4,gap=2,scale=1,lvl=1,comp='pno',top=10500,quiet=(),end=2):
    """plan: who plays the tune each time round, e.g. [('gtr',{}),('erhu',{})]. drum: a file, or None"""
    r=np.random.default_rng(seed);beat=60/bpm;mel=[[p+tr,a*scale,d*scale] for p,a,d in mel];key=first+tr;T=max(a+d for _,a,d in mel);bars=int(np.ceil(T/4-1e-6));parts=[]
    for ins,opt in plan:
        M_=[[p+tr,a*scale,d*scale] for p,a,d in opt['mel']] if 'mel' in opt else mel;t_=max(a+d for _,a,d in M_);b_=int(np.ceil(t_/4-1e-6));parts.append((M_,t_,b_,harm(M_,key,b_)))
    H=parts[0][3];P=[3,2,1,6][-intro:] if intro else [];o=[];x=intro*4;starts=[]
    for i,(ins,opt) in enumerate(plan):
        if i and gap:P+=[3,6] if gap==2 else [6];x+=gap*4
        mel,T,bars,H=parts[i];P+=H;med=np.median([q[0] for q in (parts[0][0] if 'mel' in opt else mel)]);oc=12*round((MID[ins]-med)/12)+opt.get('oct',0);starts.append((x,ins,oc,mel,T,bars,opt));x+=bars*4
    P+=[3,0][:end];x+=end*4;B=len(P);Lb=B*4;N=int(round(Lb*beat*SR));tail=int(4*SR);buf=lambda:np.zeros((N+tail,2));st={};late=lambda b:b*beat+(.025*beat if abs(b*2%2-1)<.02 or abs(b*4%2-1)<.02 else 0)
    for (x0,ins,oc,mel,T,bars,opt) in starts: # the tune
        L=[]
        for j,(p,a,d) in enumerate(mel):
            nx=mel[j+1][1] if j+1<len(mel) else T;g=min(d,nx-a);tt=late(x0+a)+r.normal(0,.006)+.008;stress=.62+.12*(a%2==0)+.08*(d>=1)-.1*(a%1>0)+r.normal(0,.04)+.1*np.sin(np.pi*(a%16)/16);L.append([tt,p+oc,late(x0+a+g)-late(x0+a),float(np.clip(stress,.2,.95))])
        Y=st.setdefault(ins,buf())
        if ins=='gtr':plucked(Y,GTR,[(t,p,d*1.15,v*.8) for t,p,d,v in L],.18)
        elif ins=='pno':plucked(Y,PNO,[(t,p,d*1.3+.1,v*.75) for t,p,d,v in L],.3)
        else:
            K=[]
            if opt.get('fiddle'): # dance bowing: two notes to a bow, the first a little stronger, hardly any slide
                for j,q in enumerate(L):
                    q[3]=float(np.clip(q[3]+(.1 if mel[j][1]%1==0 else -.06),.2,.98));q[2]*=1. if mel[j][1]%1==0 and q[2]<.6*beat else .9
                    K.append(tuple(q))
                bowed(Y,ERS if ins=='erhu' else ARC,K,.035,.16,r);continue
            for j,q in enumerate(L): # breathe: lift the bow before a long note is followed by a new line
                if j+1<len(L) and abs(q[0]+q[2]-L[j+1][0])<.04 and not (q[2]>1.1 and r.random()<.8):q[2]=L[j+1][0]-q[0]
                elif q[2]>.5:q[2]-=.09
                K.append(tuple(q))
            bowed(Y,ERS if ins=='erhu' else ARC,K,.1 if ins=='erhu' else .07,.26 if ins=='erhu' else .16,r)
    # the hand on the piano: each chord led in from the last, opened a little, not always the same way
    Y=st.setdefault('comp',buf());prev=[57,60,64,67];lead=lambda b:next((q[1] for q in starts if q[0]<=b*4<q[0]+q[5]*4),None);G2=[];Bs=[]
    for b,c in enumerate(P):
        ro,q=CH[c];root=key+ro;pc=[(root+z)%12 for z in Q[q]];best=None
        for inv in range(4):
            v=[];last=51+inv
            for z in pc[inv:]+pc[:inv]:
                while last%12!=z:last+=1
                v.append(last);last+=1
            k=sum(abs(a_-z) for a_,z in zip(v,prev))+max(0,v[-1]-73)*3
            if best is None or k<best[0]:best=(k,v)
        prev=v=best[1];soft=.34 if lead(b) else .44;w=(seed%3==0 and b%2)*1;roll=.014
        S_=[(0,v,4)] if w==0 else [(0,v,2.4),(2.5,v[1:],1.5)] if w==1 else [(0,v[:2],4),(1,v[2:3],3),(1.5,v[3:],2.5)] if w==2 else [(0,v,1.4),(1.75,v[1:3],2.2)]
        Z=[(late(b*4+a)+i*roll+r.normal(0,.002),p,dd*beat*.97,soft*(1-.06*i)+r.normal(0,.03)) for a,V,dd in S_ for i,p in enumerate(V)];plucked(Y,PNO,Z,.3)
        # upright bass: root, then a walk that knows where it is going
        lo=28+(root-28)%12;nx=CH[P[(b+1)%B]];nr=28+(key+nx[0]-28)%12;f5=lo+7 if lo+7<=43 else lo-5;w=r.random();qb=b in quiet or b<intro//2
        k2=[z for z in KICKS[drum][b%2] if 0<z<3.5][-1:] if drum else [2] # with the kick
        A=[(0,lo,3.6,.6)] if qb else [(0,lo,k2[0]-.15,.72)]+[(k2[0],lo if b%2==0 else f5,3.7-k2[0],.55)]
        Bs+=[(late(b*4+a)+.004,p,dd*beat,vv+r.normal(0,.04)) for a,p,dd,vv in A]
        if not qb and b>=intro and lead(b)!='gtr' and comp=='gtr' : G2+=[(late(b*4+a)+i*.02,p,.5*beat,.35) for a in (1,3) for i,p in enumerate(v[1:])]
    if G2:plucked(st.setdefault('gtr2',buf()),GTR,G2,.08);PAN['gtr2']=.64
    plucked(st.setdefault('bass',buf()),PIZ,Bs,.12,5)
    if drum and DRUMS:
        dh={};beatloop(dh,B,beat,drum,set(range(intro//2))|set(quiet)|{B-1})
        for k,L in dh.items():
            Y=st.setdefault(k,buf())
            for t,y in L:put(Y,y,t)
    # balance by the loud passages of each player
    LV={'gtr':1.0,'erhu':.86,'arco':.95,'pno':.95,'comp':.62,'gtr2':.3,'bass':.95,'kick':.92,'snare':.6*lvl,'hat':.2*lvl};RV={'gtr':.22,'erhu':.42,'arco':.32,'pno':.3,'comp':.28,'gtr2':.2,'bass':.04,'kick':.02,'snare':.16,'hat':.05};mix=buf();wet=buf()
    for k,y in st.items():
        if k in('bass',):y=filt(filt(y,1800,'low'),45,'high')
        elif k=='kick':y=filt(y,2600,'low')
        elif k=='snare':y=filt(y,140,'high')
        elif k=='hat':y=filt(y,2500,'high')
        elif k=='erhu':y=filt(filt(y,5200,'low'),260,'high')
        elif k in('gtr','gtr2'):y=filt(filt(y,5000,'low'),110,'high')
        else:y=filt(filt(y,5500,'low'),120,'high')
        e=np.sqrt((y[:len(y)//4410*4410].reshape(-1,4410,2)**2).mean((1,2)));e=np.sort(e[e>e.max()*.05]);g=LV[k]*.09/max(1e-6,np.sqrt((e[-len(e)//3:]**2).mean()));p=PAN.get(k,.5);y=y*g*np.array([np.sqrt(2*(1-p)),np.sqrt(2*p)]);mix+=y;wet+=y*RV[k]
    y=mix+1.0*verb(wet);o=y[:N].copy();o[:tail]+=y[N:N+tail] # what is still ringing at the end carries over the join
    tt=np.arange(N);L=N/SR;c1=round(L*.35);src=tt+26*np.sin(2*np.pi*c1*tt/N);o=np.stack([np.interp(src%N,np.arange(N+1),np.append(o[:,c],o[0,c])) for c in(0,1)],1)
    o=np.concatenate([o[-SR:],o]);o=filt(filt(o,top,'low'),38,'high')[SR:];o/=np.sqrt((o**2).mean())/.14;o=np.tanh(o*1.1)*.9
    cr=np.zeros((N,2));k=r.integers(0,N,int(L*4));cr[k,r.integers(0,2,len(k))]=r.exponential(.06,len(k))*r.choice([-1,1],len(k));o+=filt(filt(cr,6000,'low'),900,'high')*.4
    e=int(.25*SR);z=np.concatenate([o[-e:],o,o[:e]]);subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','72k','-ar','32000',name+'.mp3'],input=np.clip(z,-1,1).astype('<f4').tobytes(),check=True)
    print(name,'len',round(N/SR,4),'bars',B,'tune',bars,'x',len(plan),'peak',round(float(abs(o).max()),2),'chords',H,'ranges',[(i,min(q[0] for q in mel)+oc,max(q[0] for q in mel)+oc) for _,i,oc,mel,*_ in starts],flush=True)
g,e,a,p=('gtr',{}),('erhu',{}),('arco',{}),('pno',{})
CLEM='-:3 F4:.5 F4:.5 F4:1 C4:2 A4:.5 A4:.5 A4:1 F4:2 F4:.5 A4:.5 C5:1.5 C5:.5 B-4:1 A4:1 G4:3 G4:.5 A4:.5 B-4:1 B-4:2 A4:.5 G4:.5 A4:1 F4:2 F4:.5 A4:.5 G4:1.5 C4:.5 E4:1 G4:1 F4:4'
def essen_like(b):
    r=[]
    for n in m.converter.parse('X:1\nT:x\nM:3/2\nL:1/8\nK:D\n'+b+'\n',format='abc').flatten().notes: r.append([n.pitch.midi,float(n.offset),float(n.quarterLength)])
    return r
# Red River Jig, as set down on thesession.org (tune 7194). Its phrases are six beats long, and stay so
JIGA='dfed ceAc eAce|dfed cAdA BAFA|dfed ceAc eAce|defg afdB A2FA|dfed ceAc eAce|dfed cAdA BAFA|dfed ceAc eAce|dff2 gece dfec|defg afdf gece|defg afdB A2FE|'
JIGB='D3E FDED EGFE|D3E FDFB A2FE|D3E FDED EGFE|D3E FDFB A2FE|D3E FDED EGFE|D3E FDFB A2FE|D3E FDED EGFE|D3E FDFB A2FA|'
def dance(name,bpm,seed,top=10500):
    """a fiddle tune at dancing speed: erhu for the fiddle, guitar, upright bass, soft piano, nobody drumming. A beat is four quick notes, a phrase three beats"""
    r=np.random.default_rng(seed);beat=60/bpm;A=[[p,x/2,d/2] for p,x,d in essen_like(JIGA)];Bb=[[p,x/2,d/2] for p,x,d in essen_like(JIGB)];CH3={'D':(50,[57,62,66,69]),'A':(45,[57,61,64,67]),'G':(43,[55,59,62,69])};TONE={'D':{2,6,9},'A':{9,1,4,7},'G':{7,11,2}}
    form=[('erhu',A),('erhu',Bb),('gtr',A),('erhu',Bb),('erhu',A),('erhu',Bb)];x=6;st={k:None for k in('erhu','gtr','chug','bass','comp')};N_=6+sum(24 if m_ is Bb else 30 for _,m_ in form)+3;N=int(round(N_*beat*SR));tail=int(4*SR);buf=lambda:np.zeros((N+tail,2));st={k:buf() for k in st};har=['D']*6
    for ins,mel in form:
        n=24 if mel is Bb else 30;cost=[]
        for b in range(n):
            c={}
            for h in CH3: c[h]=sum(min(q+d,b+1)-max(q,b) for p,q,d in mel if q<b+1 and q+d>b and p%12 not in TONE[h])+.0*(h=='D')+.12*(h=='G')
            cost.append(c)
        V={h:(cost[0][h],[h]) for h in CH3}
        for b in range(1,n):V={h:min((V[g][0]+cost[b][h]+(0 if g==h else .3 if b%3 else .12),V[g][1]+[h]) for g in CH3) for h in CH3}
        har+=min(V.values())[1];L=[]
        for p,q,d in mel:
            on=abs(q*2%1)<.01;v=.62+.16*(q%1<.01)+.05*on-.05*(not on)+r.normal(0,.035);L.append((( x+q)*beat+r.normal(0,.0025),p,d*beat*(1. if on and d<.3 else .9),float(np.clip(v,.2,.98)))) # two notes to a bow
        if ins=='erhu':bowed(st['erhu'],ERH,L,.008,.12,r,.13,.035)
        else:plucked(st['gtr'],GTR,[(a_,p,d*1.1,v*.85) for a_,p,d,v in L],.06)
        x+=n
    har+=['D']*3;last=None
    for b,h in enumerate(har):
        lo,v=CH3[h];end=b>=N_-3
        if not(end and b>N_-3):plucked(st['bass'],PIZ,[(b*beat+.003,(lo if b%3!=1 else lo+7 if lo+7<=52 else lo-5)-12 if lo>43 else (lo if b%3!=1 else lo-5+0),beat*(2.6 if end else .8),.62+.1*(b%3==0)+r.normal(0,.03))],.1,4)
        if not end:plucked(st['chug'],GTR,[((b+.5)*beat+i*.007+r.normal(0,.002),q,beat*.26,.34+r.normal(0,.03)) for i,q in enumerate(v)],.045,2)
        if h!=last or b%3==0:
            k=1
            while b+k<len(har) and har[b+k]==h and (b+k)%3:k+=1
            plucked(st['comp'],PNO,[(b*beat+i*.012,q,k*beat*.98,.32-.02*i) for i,q in enumerate(v)],.25)
        last=h
    LV={'erhu':1.0,'gtr':1.0,'chug':.34,'bass':.8,'comp':.42};RV={'erhu':.2,'gtr':.16,'chug':.14,'bass':.04,'comp':.24};PN={'erhu':.54,'gtr':.44,'chug':.62,'bass':.5,'comp':.42};mix=buf();wet=buf()
    for k,y in st.items():
        y=filt(filt(y,{'bass':1800,'erhu':6500}.get(k,5200),'low'),{'bass':45,'erhu':260}.get(k,120),'high');e=np.sqrt((y[:len(y)//4410*4410].reshape(-1,4410,2)**2).mean((1,2)));e=np.sort(e[e>e.max()*.05]);g_=LV[k]*.09/np.sqrt((e[-len(e)//3:]**2).mean());pn=PN[k];y=y*g_*np.array([np.sqrt(2*(1-pn)),np.sqrt(2*pn)]);mix+=y;wet+=y*RV[k]
    y=mix+verb(wet);o=y[:N].copy();o[:tail]+=y[N:N+tail];o=np.concatenate([o[-SR:],o]);o=filt(filt(o,top,'low'),38,'high')[SR:];o/=np.sqrt((o**2).mean())/.14;o=np.tanh(o*1.1)*.9
    e=int(.25*SR);z=np.concatenate([o[-e:],o,o[:e]]);subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','72k','-ar','32000',name+'.mp3'],input=np.clip(z,-1,1).astype('<f4').tobytes(),check=True);print(name,'len',round(N/SR,4),'chords A',' '.join(har[6:36]),'| B',' '.join(har[36:48]),'peak',round(float(abs(o).max()),2))
# The Girl I Left Behind Me, as printed in Ryan's Mammoth Collection (1883). Same band as the jig
GIRLA='d2B2 cBAG|A2G2 E3D|G2G2 GABc|d4 B2e2|d2B2 cBAG|A2G2 E3G|F2A2 D2EF|G2z2 G2e2|'
GIRLB='B2d2 e2f2|gfed cBAG|B2d2 e2f2|g4 f2g2|e2d2 cBAG|A2G2 E3G|F2A2 D2EF|G2z2 G2G2|'
def _g(b): return [[n.pitch.midi,float(n.offset),float(n.quarterLength)] for n in m.converter.parse('X:1\nT:x\nM:2/4\nL:1/16\nK:G\n'+b+'\n',format='abc').flatten().notes]
def march(name,bpm,seed,top=9000):
    """no guitar, no drums: piano and erhu pass the tune between them, unhurried, over a soft left hand and upright bass"""
    A=_g(GIRLA);B=_g(GIRLB);r=np.random.default_rng(seed);beat=60/bpm
    CH={'G':(43,[55,59,62]),'C':(48,[55,60,64]),'D':(50,[57,62,66]),'Em':(40,[55,59,64])};TONE={'G':{7,11,2},'C':{0,4,7},'D':{2,6,9,0},'Em':{4,7,11}}
    form=[('pno',A),('erhu',A),('pno',B),('erhu',B),('pno',A)];x0=4;Q=x0+16*len(form)+3
    # the pulse breathes: it leans back at the end of each phrase
    grid=np.arange(0,Q+.01,.125);step=beat*.125*(1+.09*np.clip((grid%8-6)/2,0,1)-.025*np.sin(np.pi*(grid%8)/8));clock=np.concatenate([[0],np.cumsum(step[:-1])]);at=lambda q:float(np.interp(q,grid,clock))
    N=int(round(at(Q)*SR));tail=int(4*SR);st={k:np.zeros((N+tail,2)) for k in('pno','erhu','comp','bass')};har=['G']*x0
    lilt=lambda q:q+(.05 if abs(q%.5-.25)<.01 else 0)
    for n_,(ins,mel) in enumerate(form):
        x=x0+16*n_
        cost=[{h:sum(max(0,min(q+d,j+2)-max(q,j))*(0 if p%12 in TONE[h] else 1) for p,q,d in mel)+{'G':0,'C':.12,'D':.1,'Em':.35}[h] for h in CH} for j in range(0,16,2)]
        V={h:(cost[0][h]+(0 if h=='G' else .5),[h]) for h in CH}
        for j in range(1,8):V={h:min((V[g][0]+cost[j][h]+(0 if g==h else .25),V[g][1]+[h]) for g in CH) for h in CH}
        har+=[h for h in min((V[h][0]+(0 if h=='G' else 1),V[h][1]) for h in CH)[1] for _ in (0,1)]
        arch=lambda q:.13*np.sin(np.pi*(q%8)/8)
        if ins=='pno':
            L=[]
            for p,q,d in mel:
                v=.38+arch(q)+.11*(q%2<.01)+.05*(q%1<.01)-.08*(q%.5>.01)+.006*(p-71)+r.normal(0,.04)
                L.append((at(x+lilt(q))+r.normal(0,.009)+.012,p,(at(x+q+d)-at(x+q))*1.7,float(np.clip(v,.16,.8))))
            plucked(st['pno'],PNO,L,.3)
        else: # the bow sings the bones of the tune: what falls on each half beat, held
            S=[]
            for j in range(32):
                q=j*.5;p=next((p for p,a,d in mel if a<=q+.01<a+d-.01),None)
                if p is None: continue
                if S and S[-1][0]==p and abs(S[-1][1]+S[-1][2]-q)<.01 and q%2>.01: S[-1][2]+=.5
                else: S.append([p,q,.5])
            L=[(at(x+q)+r.normal(0,.014)+.03,p,at(x+q+d)-at(x+q),float(np.clip(.5+arch(q)*1.6+.08*(d>=1)+r.normal(0,.03),.25,.9))) for p,q,d in S]
            bowed(st['erhu'],ERH,L,.07,.28,r)
    har+=['G']*(Q-len(har))
    for b in range(0,Q-1,2):
        h=har[b];lo,v=CH[h];end=b>=Q-3
        plucked(st['bass'],PIZ,[(at(b)+r.normal(0,.006),lo,at(b+1.7)-at(b),.55+r.normal(0,.04))],.2,4)
        roll=[(0,v[0],.30),(.5,v[1],.24),(1,v[2],.28),(1.5,v[1],.22)] if not end else [(0,v[0],.3),(.08,v[1],.26),(.16,v[2],.26)]
        if r.random()<.25 and not end: roll=roll[:3]
        plucked(st['comp'],PNO,[(at(b+a_)+r.normal(0,.008),p,at(b+2)-at(b+a_),float(w+r.normal(0,.025))) for a_,p,w in roll],.35)
    LV={'pno':1.0,'erhu':.78,'comp':.46,'bass':.62};RV={'pno':.3,'erhu':.36,'comp':.3,'bass':.05};PN={'pno':.46,'erhu':.56,'comp':.4,'bass':.5};mix=np.zeros((N+tail,2));wet=np.zeros((N+tail,2))
    for k,y in st.items():
        y=filt(filt(y,{'bass':1500,'erhu':4800}.get(k,5200),'low'),{'bass':45,'erhu':260}.get(k,100),'high');e=np.sqrt((y[:len(y)//4410*4410].reshape(-1,4410,2)**2).mean((1,2)));e=np.sort(e[e>e.max()*.05]);y=y*(LV[k]*.09/np.sqrt((e[-len(e)//3:]**2).mean()))*np.array([np.sqrt(2*(1-PN[k])),np.sqrt(2*PN[k])]);mix+=y;wet+=y*RV[k]
    y=mix+verb(wet);o=y[:N].copy();o[:tail]+=y[N:N+tail];o=np.concatenate([o[-SR:],o]);o=filt(filt(o,top,'low'),38,'high')[SR:];o/=np.sqrt((o**2).mean())/.13;o=np.tanh(o*1.05)*.92
    e=int(.25*SR);z=np.concatenate([o[-e:],o,o[:e]]);subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','80k','-ar','32000',name+'.mp3'],input=np.clip(z,-1,1).astype('<f4').tobytes(),check=True);print(name,'len',round(N/SR,4),'peak',round(float(abs(o).max()),2),' '.join(har[4:36:2]))
T={ # the place, and the song
'tea':lambda:make('tea',66,essen('C0328',range(0,5)),3,[g,e],'fall',1,62),          # Jasmine Flower, Yangzhou
'road':lambda:make('road',72,essen('C0234'),0,[g,e,a,g],'nod',2,62,quiet=(17,)),     # The Carrying Pole, Xiushan, Chongqing
'night':lambda:make('night',62,essen('C1506'),2,[p,e,p],'two',3,63,lvl=.8),          # Embroidering a Purse, Xichang, Sichuan
'train':lambda:make('train',74,essen('C1507'),-2,[g,e],'nod',4,64,comp='gtr'),       # Mountains Facing Mountains, Huili, Sichuan
'stairs':lambda:make('stairs',68,essen('C1713G'),-2,[a,g,a],'two',5,69,scale=1),      # Yangtze boatmen's song, Chongqing
'fog':lambda:make('fog',58,essen('C0149'),0,[e,p],None,6,67),                      # When Will the Locust Tree Bloom, Yibin, Sichuan
'neon':lambda:make('neon',70,essen('C0233'),3,[p,g,e],'push',7,64,lvl=.9),            # Gathering Flowers, Nanping, Sichuan
'marble':lambda:make('marble',70,essen('C1503'),5,[g,p,g],'fall',8,60),               # Yellow Flower Grass, Xiushan, Chongqing
'dawson':lambda:make('dawson',70,typed(CLEM),0,[g,a,p],'two',9,65),                   # Clementine, 1884
'bowl':lambda:make('bowl',78,essen('C1505'),0,[e,g],'push',10,65,comp='gtr'),          # A wedding song from Wushan, Chongqing
'jig':lambda:dance('jig',108,12),  # Red River Jig, Métis and First Nations
'girl':lambda:march('girl',80,12),
'win':lambda:make('win',76,essen('C0260'),0,[g],'fall',11,62,intro=0,end=1)}            # The Sun Comes Out, eastern Sichuan
if __name__=='__main__':
    # keep each erhu recording in tune
    _p=band.pick
    def pick2(B,q,v):
        x,k=_p(B,q,v)
        if B is ERS or B is ERH: L=B[k][0];x_=L[band.turn[(id(B),k,0)]%len(L)];return x,k+cents(x_)
        return x,k
    band.pick=pick2
    for n in (sys.argv[1:] or T):T[n]()
