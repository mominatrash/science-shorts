#!/bin/bash
# picture + sound -> what is published, and a small copy for a phone preview
#   bash finish.sh picture.mp4 mix.wav <out folder>
set -e
P=$1; A=$2; O=$3; mkdir -p "$O"
ffmpeg -y -v error -i "$P" -i "$A" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart "$O/volcano_publish.mp4"
ffmpeg -y -v error -i "$P" -i "$A" -map 0:v -map 1:a -vf scale=720:1280:flags=lanczos -c:v libx264 -preset slow -crf 25 -maxrate 1500k -bufsize 3000k -profile:v high -pix_fmt yuv420p -c:a aac -b:a 128k -shortest -movflags +faststart "$O/volcano_phone.mp4"
ls -la "$O"/*.mp4
