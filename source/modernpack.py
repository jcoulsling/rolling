# Packs the modern tunes into src/music/m-*.mp3. They are finished recordings by HoliznaCC0, Loyalty Freak Music and Soft and Furious (Free Music Archive), all CC0,
# taken from github.com/SoundSafari/CC0-1.0-Music, folder freemusicarchive.org. python3 modernpack.py <that folder> [reel.mp3]
import subprocess,os,sys
S=sys.argv[1].rstrip('/')+'/'
P=[('m-roller','Loyalty Freak Music - Roller Fever','Roller Fever','Disco'),('m-feet',"Loyalty Freak Music - Can't Stop My Feet !","Can’t Stop My Feet",'Disco'),('m-eighties','HoliznaCC0 - Back In The 80s','Back in the 80s','Synthwave'),('m-city','HoliznaCC0 - City Lights','City Lights','Lo-fi'),('m-shine','Soft and Furious - You Are Shining','You Are Shining','Electronic'),('m-horizon','Soft and Furious - Horizon Ending','Horizon Ending','R&B'),('m-samurai','HoliznaCC0 - Way Of The Samurai','Way of the Samurai','Beats'),('m-tech','Loyalty Freak Music - High Technologic Beat Explosion','High Technologic Beat Explosion','Club')]
W='/tmp/mm/';os.makedirs(W,exist_ok=True);run=lambda *a:subprocess.run(['ffmpeg','-v','error','-y',*a],check=True);L_={}
if __name__=='__main__':
    for k,f,n,g in P:
        w=W+k+'.wav';run('-i',S+f+'.mp3','-af','silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-46dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11','-ar','44100','-ac','2',w)
        D=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',w],capture_output=True,text=True).stdout);L=min(D,176);fd=5 if D>L else 0.6;L_[k]=L
        run('-i',w,'-af',f'atrim=0:{L:.3f},afade=t=out:st={L-fd:.2f}:d={fd},adelay=250|250,apad=pad_len=22050','-c:a','libmp3lame','-b:a','96k','-map_metadata','-1',f'src/music/{k}.mp3')
        run('-ss',str(min(D*.3,50)),'-t','14','-i',w,'-af','afade=t=in:d=0.4,afade=t=out:st=13:d=1',W+f'r-{k}.wav');print(k,f"{L:.3f}",os.path.getsize(f'src/music/{k}.mp3')//1024,'KB')
    if len(sys.argv)>2: open(W+'l.txt','w').write(''.join(f"file '{W}r-{k}.wav'\n" for k,*_ in P));run('-f','concat','-safe','0','-i',W+'l.txt','-b:a','160k',sys.argv[2])
