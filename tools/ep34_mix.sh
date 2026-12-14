#!/bin/bash
# mix the ep34 sound track from the list ep34_sound.ts prints: each sound delayed to its start, all summed, padded to the full length
# usage: tools/ep34_mix.sh sound.txt studio/public out.m4a
set -e
LIST=$1; PUB=$2; OUT=$3
DUR=$(awk '$1=="dur"{print $2}' "$LIST")
LUFS=$(awk '$1=="lufs"{print $2}' "$LIST"); LUFS=${LUFS:--14}
args=(); filt=""; n=0
while read -r t f v; do
  [ "$t" = dur ] && continue
  [ "$t" = lufs ] && continue
  args+=(-i "$PUB/$f")
  ms=$(python3 -c "print(int(round($t*1000)))")
  filt+="[$n:a]aformat=sample_rates=48000:channel_layouts=stereo,volume=$v,adelay=$ms|$ms[a$n];"
  n=$((n+1))
done < "$LIST"
# a silent bed the full length, so the track is never shorter than the picture
args+=(-f lavfi -t "$DUR" -i "anullsrc=r=48000:cl=stereo")
mix=""; for i in $(seq 0 $((n-1))); do mix+="[a$i]"; done
filt+="${mix}[$n:a]amix=inputs=$((n+1)):duration=longest:normalize=0,atrim=0:$DUR,acompressor=threshold=-22dB:ratio=3:attack=8:release=150:makeup=2,loudnorm=I=$LUFS:LRA=7:TP=-2,aresample=48000,alimiter=limit=0.79:level=disabled[out]"
ffmpeg -y -loglevel error "${args[@]}" -filter_complex "$filt" -map "[out]" -c:a aac -b:a 192k "$OUT"
