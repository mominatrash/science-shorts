#!/usr/bin/env bash
# حلقة 27: تركيب الأجزاء الجديدة مع الفريمات اللي ما تغيرت من الريندر القديم، وبعدين الصوت.
# كل قطعة بتنعمل بنفس الصيغة بالزبط (CFR 60، نفس الـtimescale)، وبعدين concat بدون إعادة ترميز.
set -e
cd "$(dirname "$0")/.."
FF=node_modules/@remotion/compositor-win32-x64-msvc/ffmpeg.exe
O=out/ep27_sixty_silent.mp4
T=out/ep27_join
rm -rf $T; mkdir -p $T
enc() { # input start_sec count name
  $FF -hide_banner -loglevel error -y -ss "$2" -i "$1" -frames:v $3 -an -c:v libx264 -crf 8 -preset fast -pix_fmt yuv420p \
    -r 60 -fps_mode cfr -video_track_timescale 15360 -bf 0 -g 60 $T/$4.mp4
}
enc $O 0 300 p1
enc out/ep27_part_a.mp4 0 320 p2
enc $O 10.333333 560 p3
enc out/ep27_part_b.mp4 0 940 p4
enc $O 35.333333 320 p5
enc out/ep27_part_d.mp4 0 120 p6
enc out/ep27_part_c.mp4 0 1080 p7
enc out/ep27_part_e.mp4 0 781 p8
for i in 1 2 3 4 5 6 7 8; do echo "file 'p$i.mp4'"; done > $T/list.txt
$FF -hide_banner -loglevel error -y -f concat -safe 0 -i $T/list.txt -c copy $T/joined.mp4
$FF -hide_banner -loglevel error -y -i $T/joined.mp4 -i public/ep27_sixty/mix2.wav \
  -map 0:v -map 1:a -c:v libx264 -crf 16 -preset medium -pix_fmt yuv420p -fps_mode passthrough -c:a aac -b:a 320k -ar 48000 -ac 2 -shortest -movflags +faststart \
  out/ep27_sixty_60fps_v3.mp4
