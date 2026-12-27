#!/bin/bash
# ambpack.sh <moodist/public/sounds>: cuts each place's background sound into a seamless 24 s loop (src/music/amb-*.mp3). Source: github.com/remvze/moodist (Pixabay Content License and CC0)
S=$1; W=$(mktemp -d)
one(){ name=$1; shift; in=(); f=''; i=0; for spec in "$@"; do IFS=: read -r file at vol <<< "$spec"; in+=(-ss $at -t 26 -i $S/$file.mp3); f+="[$i]aformat=channel_layouts=mono:sample_rates=32000,volume=$vol[a$i];"; i=$((i+1)); done
  m=''; for ((k=0;k<i;k++)); do m+="[a$k]"; done
  ffmpeg -v error -y "${in[@]}" -filter_complex "${f}${m}amix=inputs=$i:normalize=0,loudnorm=I=-30:TP=-6:LRA=7,aresample=32000" $W/x.wav
  ffmpeg -v error -y -i $W/x.wav -filter_complex "[0]atrim=2:24,asetpts=N/SR/TB[body];[0]atrim=24:26,asetpts=N/SR/TB[tail];[0]atrim=0:2,asetpts=N/SR/TB[head];[tail]afade=t=out:d=2:curve=qsin[to];[head]afade=t=in:d=2:curve=qsin[hi];[to][hi]amix=inputs=2:normalize=0[x];[x][body]concat=n=2:v=0:a=1" $W/l.wav
  # a quarter second of the end in front and half a second of the start behind, so the loop points are clean after mp3 padding
  ffmpeg -v error -y -sseof -0.25 -i $W/l.wav -i $W/l.wav -t 0.5 -i $W/l.wav -filter_complex "[0][1][2]concat=n=3:v=0:a=1" -ac 1 -ar 32000 -b:a 40k -map_metadata -1 src/music/amb-$name.mp3; }
one mist urban/traffic:5:0.6 animals/birds:20:0.7
one gold places/night-village:10:1 urban/crowd:8:0.8
one green places/subway-station:30:1
one dusk animals/birds:60:0.8 nature/wind-in-trees:10:0.6
one dawn nature/wind:10:1
one neon urban/highway:30:1
one gorge nature/river:20:1
one klondike nature/wind-in-trees:25:0.8 animals/crows:10:1.4
one deep places/underwater:8:1
one snow nature/howling-wind:8:1
one toy animals/birds:40:1
rm -rf $W
