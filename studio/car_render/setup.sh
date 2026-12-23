#!/bin/bash
# Builds a complete working folder for the lit world from what the repository holds plus public packages.
#   bash studio/car_render/setup.sh [folder]      (default: studio/out/lit, never committed)
# Takes about 5 minutes the first time. Safe to run again: finished parts are kept, the sources are copied anew.
set -euo pipefail
R=$(cd "$(dirname "$0")" && pwd); ST=$(dirname "$R"); W=${1:-$ST/out/lit}; mkdir -p "$W"/{pt/out,film,pub/tex,pub/draco}; W=$(cd "$W" && pwd); cd "$W"
say(){ echo "[setup] $*"; }
ln -sfn "$ST" studio
[ -d "$ST/node_modules/react" ] || { say "studio packages"; (cd "$ST" && npm ci --no-audit --no-fund --silent); }
# sources, laid out as the tools expect them
cp "$R"/{tex,stone_tex,town_tex,slate,letters,sky_painted,sky_photo,develop,stitch}.py .; cp sky_painted.py skyb.py
for f in scene street house; do sed "s#'\.\./src/#'../studio/src/#g" "$R/$f.js" > pt/$f.js; done
cp "$R/run_street.cjs" pt/run.cjs; cp "$R"/street_*.json pt/
for f in "$R"/film/*; do b=$(basename "$f"); case $b in lamps.json|light.json|plates.json|cams.json) [ -e film/$b ] || cp "$f" film/$b;; toon.js) sed "s#'\.\./\.\./src/#'../studio/src/#g; s#'\.\./street\.js'#'../pt/street.js'#" "$f" > film/$b;; *) cp "$f" film/$b;; esac; done
cp "$R/film.sh" .
# packages, versions fixed: another version of three or the path tracer renders another picture
[ -f package.json ] || echo '{"private":true}' > package.json; [ -f pt/package.json ] || echo '{"private":true}' > pt/package.json
[ -d node_modules/esbuild ] || { say "tools"; npm i --no-audit --no-fund --silent esbuild@0.28.2 @fontsource/lalezar@5.3.1 @fontsource/aref-ruqaa@5.3.1 @fontsource/rakkas@5.3.1; }
[ -d pt/node_modules/three-gpu-pathtracer ] || { say "three + path tracer"; (cd pt && npm i --no-audit --no-fund --silent three@0.170.0 three-gpu-pathtracer@0.0.23 three-mesh-bvh@0.7.8); }
python3 - <<'P'
# two small repairs in the path tracer: calmer lacquer, and the first samples shuffled too
D='pt/node_modules/three-gpu-pathtracer/src/'
for f,a,b in((D+'shader/bsdf/bsdf_functions.glsl.js','surf.clearcoat * schlickFresnel( clearcoatWo.z, 0.04 )','surf.clearcoat * max( 0.6, schlickFresnel( clearcoatWo.z, 0.04 ) )'),(D+'uniforms/stratified/StratifiedSampler.js','index = 0;','index = l;')):
    s=open(f).read()
    if b in s:continue
    assert s.count(a)==1,(f,'changed upstream');open(f,'w').write(s.replace(a,b))
P
if [ ! -x venv/bin/python ]; then say "python"; python3 -m venv venv; fi
venv/bin/python -c "import numpy,scipy,PIL,cv2,oidn,uharfbuzz,fontTools" 2>/dev/null || venv/bin/python -m pip install -q numpy==2.5.3 scipy==1.18.1 pillow opencv-python-headless==5.1.0.95 oidn==0.2.1 uharfbuzz==0.57.0 fonttools==4.69.1 brotli
# the denoiser's package leaves out the short name of a library it asks for
for d in venv/lib/python*/site-packages/oidn/lib.linux.x64; do for l in "$d"/lib*.so.*.*; do b=$(basename "$l"); [ -e "$d/${b%.*}" ] || ln -s "$b" "$d/${b%.*}"; done; done
# model, textures, letters, sky
echo '<body><script type=module src=scene.bundle.js></script>' > pub/scene.html
cp pt/node_modules/three/examples/jsm/libs/draco/gltf/* pub/draco/; cp "$ST/public/fonts/Cairo-Google.ttf" pub/
H=cafe3f48da6797aa9bde75ca768bc5b57db366575fd233e90df186ae988a876e
echo "$H  pub/ferrari.glb" | sha256sum -c --status 2>/dev/null || { curl -fsSL https://raw.githubusercontent.com/mrdoob/three.js/r170/examples/models/gltf/ferrari.glb -o pub/ferrari.glb; echo "$H  pub/ferrari.glb" | sha256sum -c --quiet; }
for n in cobblestone_floor_01 concrete_wall_008 river_small_rocks weathered_brown_planks; do cp "$ST"/public/ep34_bridge/ph/$n/*_1k.jpg pub/tex/; done
export OMP_NUM_THREADS=4
[ -f pub/tex/wall_d.jpg ] || { say "textures 1/3"; venv/bin/python tex.py; }
[ -f pub/tex/granite_r.png ] || { say "textures 2/3"; venv/bin/python stone_tex.py; }
[ -f pub/tex/water_n.png ] || { say "textures 3/3"; venv/bin/python town_tex.py; }
[ -f pub/tex/slate_n.png ] || venv/bin/python slate.py
[ -f pub/letters.json ] || venv/bin/python letters.py
[ -f pub/skyb.npy ] || { say "sky"; venv/bin/python sky_painted.py 52 30 6.6 .7; }
bash film.sh bundle
say "ready: $W"
