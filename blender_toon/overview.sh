#!/usr/bin/env bash
# key frames of every ep30 scene at 540 -> renders/overview/<scene>_k_####.png
B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
declare -A F=( [s1]="60,250,420" [s2]="120,300,560" [s3]="70,230" [s4]="200,420" [s5]="300,640,700,850" [s7]="120,300,540,800" [s8]="140,300,460" )
for s in s1 s2 s3 s4 s5 s7 s8; do
  "$B" -b -P ep30_$s.py -- renders/overview/$s 540 ${F[$s]} 8 2>&1 | grep -E "Traceback|DONE" | sed "s/^/$s /"
done
