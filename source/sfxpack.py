# packs the recorded sounds the game uses into src/sfx-data.js. Source: npm game-sound-effects 0.2.6 (all CC0: Kenney, OpenGameArt, Freesound).
# Usage: python3 sfxpack.py <folder with the sounds>. Each name has several takes (snap0, snap1 ...); audio.js never plays the same take twice running.
import sys,subprocess,base64,json,os,tempfile,numpy as np
D=sys.argv[1];SR=32000;rng=np.random.default_rng(7);o='opengameart/';k='impact-sounds/';r='rpg-audio/';c='casino-audio/';f='freesound/'
S=lambda p,ns:[p%n for n in ns];five=lambda n:S(k+n+'_00%d',range(5))
# (file, from, how long)
L={'snap':[o+'chop_food-1',o+'chop_food-3',o+'twig_snap-1',r+'chop',c+'card-place-3',r+'handleSmallLeather2',c+'card-place-1'],'leaf':[(o+'leaves-1',0,.3),(o+'leaves-3',0,.3),(o+'leaves-5',.3,.3),(o+'leaves-2',.4,.3)],'coin':[r+'handleCoins2',c+'chips-collide-1',c+'chips-collide-2',c+'chips-stack-3',c+'chip-lay-3'],
 'cloth':S(r+'cloth%d',range(1,5))+[r+'dropLeather'],'latch':[r+'metalLatch',r+'metalClick',r+'beltHandle2',r+'beltHandle1'],'swish':[c+'card-shove-2',c+'card-shove-1',c+'card-slide-4',c+'card-slide-7',c+'card-shove-3',r+'bookFlip3'],
 'air':[o+'whoosh-4',(o+'whoosh-1',.1,1.0),(o+'whoosh-3',.3,1.0),(o+'whoosh-3',1.6,.9)],'gust':[(o+'whoosh-1',0,1.5),(o+'whoosh-3',0,1.5),(o+'whoosh-3',2,1.5)],
 'step':five('footstep_concrete')+S(r+'footstep0%d',[1,3,5,8]),'soft':five('impactSoft_medium'),'thud':five('impactSoft_heavy'),'punch':five('impactPunch_heavy'),'slam':S(o+'ground_slam-%d',range(1,6)),'rock':five('impactMining'),
 'plank':five('impactPlank_medium'),'wood':five('impactWood_light'),'block':five('impactWood_medium'),'crack':[o+'wood_chop-2',o+'wood_chop-4',o+'twig_snap-2',(o+'wood_chop-1',0,.5)],'glass':five('impactGlass_medium'),'plate':five('impactPlate_light')+S(c+'chips-collide-%d',[3,4]),
 'clang':five('impactMetal_heavy'),'metal':five('impactMetal_light'),'tin':five('impactTin_medium'),'bub':S(o+'bubbles-%d',[2,3,5]),'wet':S(o+'squish-%d',range(1,6)),'splash':[o+'splash-2',o+'splash-5',o+'splash-1',(o+'splash-3',0,1.2)],'hiss':S(o+'hiss-%d',range(1,5)),'skin':[o+'plastic-2',(o+'plastic-1',0,.4),(o+'plastic-3',.2,.4)],
 'whip':[(o+'whip-1',0,.4)],'flap':[o+'wing_flap-2',(o+'wing_flap-1',0,.35),(o+'wing_flap-1',.5,.35)],'slap':[o+'slap-1'],'howl':[(f+'wolf_howl-2',0,4),(f+'wolf_howl-1',0,4)],'drum':S(o+'drum-%d',[2,3,4]),'shake':S(f+'tambourine-%d',range(1,5)),'tap':[r+'bookPlace1',r+'bookPlace2',r+'bookPlace3',c+'card-place-2',c+'card-slide-8'],
 'crowd':[(o+'applause-1',a,3.2) for a in (1.5,5,8.6)],'clap':[(o+'applause-1',a,1.4) for a in (3,6.8,10.4,12)]}
def load(p,a=0,l=None):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','%s/%s.mp3'%(D,p),'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
    return x[int(a*SR):int((a+l)*SR) if l else None]
def level(x,rms=.2,peak=.85):
    n=int(.05*SR);e=np.sqrt(np.convolve(x*x,np.ones(n)/n,'same').max());return x*min(rms/max(e,1e-6),peak/max(np.abs(x).max(),1e-6))
def clip(q):
    p,a,l=q if isinstance(q,tuple) else (q,0,None);x=load(p,a,l);h=np.where(np.abs(x)>np.abs(x).max()*.03)[0];x=x[max(0,h[0]-40):h[-1]+int(.03*SR)]
    if a:n=min(len(x)//4,int(.03*SR));x[:n]*=np.linspace(0,1,n)
    n=int(min(len(x)/SR*.4,.3 if l else .02)*SR);x[-n:]*=np.linspace(1,0,n)**1.5;return level(x)
def band(x,lo,hi):
    X=np.fft.rfft(x);w=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(X/(1+(lo/np.maximum(w,1))**4)**.5/(1+(w/hi)**4)**.5,len(x)).astype(np.float32)
# a long even sound with no seam, laid from many short pieces of recordings
def bed(src,sec,grain,per):
    n=int(sec*SR);y=np.zeros(n,np.float32);t=0
    while t<n:
        s=src[rng.integers(len(src))];g=int(SR*rng.uniform(*grain));g=min(g,len(s)-1);i=rng.integers(0,len(s)-g);w=s[i:i+g]*np.hanning(g);w=w/max(np.sqrt((w*w).mean()),1e-3)*rng.uniform(.7,1);np.add.at(y,(t+np.arange(g))%n,w);t+=int(g/per*rng.uniform(.7,1.3))
    return y
def scatter(y,src,rate,v):
    n=len(y)
    for _ in range(int(rate*n/SR)):
        s=src[rng.integers(len(src))]*rng.uniform(.3,1)*v;np.add.at(y,(rng.integers(n)+np.arange(len(s)))%n,s)
    return y
def enc(x,br):
    return base64.b64encode(subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a',br,'-map_metadata','-1','-f','mp3','-'],input=x.astype(np.float32).tobytes(),capture_output=True,check=True).stdout).decode()
out={n+str(i):enc(clip(q),'56k') for n,T in L.items() for i,q in enumerate(T)}
if __name__=='__main__':
    # wheels on a road: tyres going by, with grit. And metal dragged along an edge
    road=bed([band(load(f+'traffic-%d'%i),90,5000) for i in (1,2,3,4)],7,(.25,.5),5);grit=bed([load(o+'dig-1'),load(c+'card-shuffle'),load(o+'leaves-4')],7,(.04,.12),3);roll=road/np.sqrt((road**2).mean())+.22*grit/np.sqrt((grit**2).mean())
    drag=bed([load(r+n) for n in ('drawKnife1','drawKnife2','knifeSlice','knifeSlice2')]+[band(load(f+'tire_skid-4'),300,6000)],4,(.05,.14),4);drag=drag/np.sqrt((drag**2).mean());scatter(drag,[clip(q) for q in five('impactMetal_light')+five('impactTin_medium')],16,1.6)
    for n,x in (('roll',roll),('grind',drag)):
        x=np.concatenate([x[-int(.25*SR):],x,x[:int(.25*SR)]]);out[n]=enc(x/np.abs(x).max()*.8,'56k')
    open('src/sfx-data.js','w').write('export default '+json.dumps(out)+';\n');print(len(out),'sounds',sum(map(len,out.values()))*3//4//1024,'KB')
