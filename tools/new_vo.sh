#!/usr/bin/env bash
# تسجيل جديد للحلقة 1: بيزبط الكابشن والتوقيت والمؤثرات عليه.
# usage: tools/new_vo.sh path/to/new_vo.wav
set -e
cd "$(dirname "$0")/.."
cp "$1" studio/public/vo.wav
HF_HUB_OFFLINE=1 python -I tools/transcribe.py studio/public/vo.wav tools/vo2_words.json medium
python -I tools/align.py studio/src/captions/ep1.lines.json tools/vo2_words.json studio/src/captions/ep1.words.json --free | tee tools/align_report_v2.txt | head -40
python -I tools/warp.py tools/ep1.words.ref30.json studio/src/captions/ep1.words.json studio/src/captions/warp.json
python -I tools/mix.py studio/public/vo.wav studio/src/captions/warp.json studio/public/mix.wav
echo "جاهز. الريندر: cd studio && npx remotion render src/index.ts Ep1Full out/ep1_full_3d_60fps.mp4 --concurrency=3"
