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
# the voice stays untouched (the kit: no compressor, no per-take loudnorm): the whole mix gets ONE fixed gain to the target
# loudness, measured first, and a true-peak limiter at -1.2 dBTP only catches the rare peak above it
filt+="${mix}[$n:a]amix=inputs=$((n+1)):duration=longest:normalize=0,atrim=0:$DUR"
TMP=$(mktemp --suffix=.wav)
ffmpeg -y -loglevel error "${args[@]}" -filter_complex "$filt[out]" -map "[out]" -c:a pcm_f32le "$TMP"
I=$(ffmpeg -hide_banner -i "$TMP" -af ebur128 -f null - 2>&1 | awk '/Integrated loudness:/{f=1} f&&/I:/{print $2; exit}')
G=$(python3 -c "print(round($LUFS - ($I), 2))")
echo "mix before gain: $I LUFS, gain $G dB"
ffmpeg -y -loglevel error -i "$TMP" -af "volume=${G}dB,alimiter=limit=0.83:attack=1:release=60:level=false,aresample=48000" -c:a aac -b:a 256k "$OUT"
rm -f "$TMP"
ffmpeg -hide_banner -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I:|Peak:|LRA:)"
