#!/bin/bash
# Prepares one machine: the kit, the engine files and the takes of this film in one folder; then programs and textures.
#   bash studio/yoshi/render/machine.sh <folder>
set -e
F=$1; R=$(cd "$(dirname "$0")/../../.." && pwd)
mkdir -p "$F/kit" "$F/base"
cp -r "$R/.claude/skills/cartoon-shorts-kit/lit" "$R/.claude/skills/cartoon-shorts-kit/checkers" "$R/.claude/skills/cartoon-shorts-kit/references" "$F/kit/"
cp -r "$R/studio/yoshi/wip/lit/." "$F/kit/lit/"
cp -r "$R/studio/yoshi/scenes/." "$F/kit/lit/scenes/"
# ffmpeg from PyPI: the machine's own package mirror hangs now and then
if ! command -v ffmpeg > /dev/null; then
  for try in 1 2 3; do
    timeout -k 5 150 python3 -m pip install -q --disable-pip-version-check --target "$F/ff" imageio-ffmpeg==0.8.2 && break
    rm -rf "$F/ff"
  done
  chmod +x "$F"/ff/imageio_ffmpeg/binaries/ffmpeg-*
  sudo ln -sf "$F"/ff/imageio_ffmpeg/binaries/ffmpeg-* /usr/local/bin/ffmpeg
fi
ffmpeg -version | head -1
cd "$F/kit/lit" && node setup.mjs "$F/base"
for t in yoshi1 yoshi2 yoshi3 yoshi4 yoshi7 yoshi6; do
  mkdir -p "$F/$t/pub"
  ln -sfn "$F/base/pub/tex" "$F/$t/pub/tex"; ln -sfn "$F/base/pub/Cairo.ttf" "$F/$t/pub/Cairo.ttf"; ln -sfn "$F/base/pub/car.glb" "$F/$t/pub/car.glb"
  cp "$F/base/pub/scene.html" "$F/$t/pub/"
done
while read -r f; do [ -s "$F/base/pub/tex/$f" ] || { echo "texture missing: $f"; exit 1; }; done < "$R/studio/yoshi/render/textures.txt"
echo "machine ready: $(nproc) processors, $(ls "$F/base/pub/tex" | wc -l) textures"
