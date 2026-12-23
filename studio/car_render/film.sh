#!/bin/bash
# The lit world, from code to video. Run inside the folder that setup.sh made.
#   bash film.sh bundle | still | plan | light | frames | sound | encode | check | all
#   still: the 4K picture (path traced), to be approved first.   all: plan .. check, the moving scene (keep the machine free, about 45 minutes for 8 seconds here).
#   WORKERS=2 (frames composed at once), OUT=scene (name of the video)
set -euo pipefail
cd "$(dirname "$0")"; T=$PWD/studio/node_modules; D=pt/out/film; OUT=${OUT:-scene}; WORKERS=${WORKERS:-2}
export SWIFTSHADER_THREADS=4 SWIFTSHADER_SUSTAINED_THREADS=4
AF="acompressor=threshold=-26dB:ratio=3:attack=15:release=250:makeup=7dB,volume=6dB,alimiter=limit=0.75:level=disabled:release=120"
es(){ npx esbuild "$@" --bundle --log-level=error --alias:three=$PWD/pt/node_modules/three --alias:react=$T/react --jsx=automatic; }
py(){ bash film/py.sh "$@"; }
bundle(){ es pt/scene.js --format=esm --outfile=pub/scene.bundle.js; es film/toon.js --outfile=film/toon.bundle.js; }
still(){ (cd pt && node run.cjs street_painted.json out/still 3600); LD_LIBRARY_PATH=$(ls -d venv/lib/python*/site-packages/oidn/lib.linux.x64) venv/bin/python develop.py pt/out/still .7 --sky B --clean 1.0 --con .24 --hi .45; T=2 py fit pt/out/still/ 2160 3840; }
plan(){ venv/bin/python film/path.py; node film/toon.cjs meta; py sizes; for k in 0 1 2 3; do node film/toon.cjs sizes $k 4 & done; wait; [ -f film/skyhi.npy ] || T=4 py sky
 venv/bin/python - <<'P'
import json
o=json.load(open('film/film.json'));o['cams']=json.load(open('film/cams.json'));json.dump(o,open('film/film.json','w'));print('frames',len(o['cams']))
P
}
known(){ venv/bin/python - <<'P'
import json,sys,os # the light cameras kept with the scene count only as long as its camera path is the same
if not os.path.exists('film/plates.json'):sys.exit(1)
C=json.load(open('film/cams.json'));sys.exit(0 if all('f' not in q or (q['f']<len(C) and C[q['f']]['eye']==q['eye']) for q in json.load(open('film/plates.json'))) else 1)
P
}
tracer(){ (cd pt && exec node ../film/light.cjs ../film/film.json out/film 14000) >> film/light.log 2>&1 & TR=$!; }
light(){ # raster, light cameras, light, raster of the rest. The browser starts afresh now and then: it is started again until it says done
 mkdir -p $D; : > film/light.log; local n=0 sw=0; tracer
 until grep -q "^done" film/light.log; do
  grep -q "^FAIL" film/light.log && { tail -3 film/light.log; exit 1; }
  if [ -e $D/raster.ok ] && [ ! -e $D/plates.json ]; then if known; then cp film/plates.json $D/plates.json; else T=2 py choose $D/ 2>/dev/null; fi; fi
  if [ -e $D/plates.json ]; then n=$(venv/bin/python -c "import json;print(len(json.load(open('$D/plates.json'))))")
   if [ $sw = 0 ] && [ $(ls $D/L*.ok 2>/dev/null | wc -l) -ge $n ]; then sw=1; kill $TR 2>/dev/null || true; wait $TR 2>/dev/null || true; T=3 py prepare $D/ > film/prepare.log 2>&1; touch $D/light.ok; fi; fi
  if ! kill -0 $TR 2>/dev/null; then grep -q "^done" film/light.log && break
   venv/bin/python - <<'P'
import glob,os,json
w=json.load(open('film/film.json'));n=w['w']*w['h']*8
for a in glob.glob('pt/out/film/[0-9]*.a8'): # a frame that was being written when the browser stopped is made again
    b=a[:-3]
    if not all(os.path.exists(b+e) for e in('.n16','.json')) or os.path.getsize(b+'.n16')!=n:
        for e in('.a8','.n16','.json'):
            if os.path.exists(b+e):os.remove(b+e)
P
   tracer; fi; sleep 2; done; }
frames(){ local n=$(venv/bin/python -c "import json;print(len(json.load(open('film/cams.json'))))"); while [ ! -e $D/light.ok ]; do sleep 2; done; mkdir -p film/fr; rm -f film/fr/*.lock film/fr/*.tmp.png
 local P=(); for k in $(seq $WORKERS); do T=1 py run $D/ 0:$n wait > film/run$k.log 2>&1 & P+=($!); sleep 1; done; wait "${P[@]}"; [ $(ls film/fr/????.png | wc -l) = $n ] || { echo "FAIL frames missing"; exit 1; }; }
sound(){ venv/bin/python film/sound.py; }
encode(){ local I="-framerate 30 -i film/fr/%04d.png -i film/mix.wav"
 ffmpeg -y -v error $I -c:v libx264 -preset medium -crf 15 -pix_fmt yuv420p -af "$AF" -c:a aac -b:a 192k -shortest -movflags +faststart $OUT.mp4
 ffmpeg -y -v error $I -c:v libx264 -preset medium -b:v 8400k -maxrate 12M -bufsize 12M -pix_fmt yuv420p -profile:v high -af "$AF" -c:a aac -b:a 192k -shortest -movflags +faststart ${OUT}_iphone.mp4; ls -la $OUT.mp4 ${OUT}_iphone.mp4; }
check(){ venv/bin/python studio/../.claude/skills/cartoon-shorts-kit/checkers/quality_floor.py $OUT.mp4 --sheet $OUT.floor.jpg; }
all(){ bundle; plan; light & local L=$!; frames; wait $L; sound; encode; check; }
"$@"
