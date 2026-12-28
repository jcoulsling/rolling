#!/bin/bash
# ambpack.sh <moodist/public/sounds>: cuts each place's background sound into a seamless 24 s loop (src/music/amb-*.mp3). Source: github.com/remvze/moodist (Pixabay Content License and CC0)
# Only things that come and go: birds, crows, crickets, people, drops of water. No wind, traffic or running water, which is one long hiss under the music. The bottom is cut and the hiss between is gated away.
S=$1; W=$(mktemp -d)
one(){ name=$1; db=$2; shift 2; in=(); f=''; i=0; for spec in "$@"; do IFS=: read -r file at vol <<< "$spec"; in+=(-ss $at -t 26 -i $S/$file.mp3); f+="[$i]aformat=channel_layouts=mono:sample_rates=32000,volume=$vol[a$i];"; i=$((i+1)); done
  m=''; for ((k=0;k<i;k++)); do m+="[a$k]"; done
  ffmpeg -v error -y "${in[@]}" -filter_complex "${f}${m}amix=inputs=$i:normalize=0,highpass=f=350,highpass=f=350,lowpass=f=7000,afftdn=nr=24:nf=-38:tn=1,aresample=32000" $W/x.wav
  v=$(ffmpeg -hide_banner -i $W/x.wav -af volumedetect -f null - 2>&1 | sed -n 's/.*mean_volume: \(.*\) dB/\1/p'); g=$(python3 -c "print($db-($v))")
  ffmpeg -v error -y -i $W/x.wav -filter_complex "[0]volume=${g}dB,alimiter=limit=.3:level=0,asplit=3[p][q][r];[p]atrim=2:24,asetpts=N/SR/TB[body];[q]atrim=24:26,asetpts=N/SR/TB[tail];[r]atrim=0:2,asetpts=N/SR/TB[head];[tail]afade=t=out:d=2:curve=qsin[to];[head]afade=t=in:d=2:curve=qsin[hi];[to][hi]amix=inputs=2:normalize=0[x];[x][body]concat=n=2:v=0:a=1" $W/l.wav
  # a quarter second of the end in front and half a second of the start behind, so the loop points are clean after mp3 padding
  ffmpeg -v error -y -sseof -0.25 -i $W/l.wav -i $W/l.wav -t 0.5 -i $W/l.wav -filter_complex "[0][1][2]concat=n=3:v=0:a=1" -ac 1 -ar 32000 -b:a 40k -map_metadata -1 src/music/amb-$name.mp3; }
one mist -38 animals/birds:20:1
one gold -40 places/night-village:10:1
one green -40 places/subway-station:30:1
one dusk -39 animals/birds:60:1
one dawn -39 animals/birds:95:.8 animals/seagulls:4:.5
one neon -42 animals/crickets:4:1
one gorge -39 animals/birds:130:1 nature/droplets:3:1
one klondike -39 animals/crows:10:1 animals/birds:75:.3
one deep -38 nature/droplets:2:1 places/underwater:8:.6
one snow -41 animals/crows:20:1
one toy -38 animals/birds:40:1
rm -rf $W
