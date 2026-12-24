#!/bin/bash
# Prepares one machine: the kit, the engine files and the takes of this film in one folder; then programs and textures.
#   bash studio/yoshi/render/machine.sh <folder>
set -e
F=$1; R=$(cd "$(dirname "$0")/../../.." && pwd)
mkdir -p "$F/kit" "$F/base"
cp -r "$R/.claude/skills/cartoon-shorts-kit/lit" "$R/.claude/skills/cartoon-shorts-kit/checkers" "$R/.claude/skills/cartoon-shorts-kit/references" "$F/kit/"
cp -r "$R/studio/yoshi/wip/lit/." "$F/kit/lit/"
cp -r "$R/studio/yoshi/scenes/." "$F/kit/lit/scenes/"
# a package mirror can hang: two minutes, then again
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_SUSPEND=1
for try in 1 2 3 4; do
  command -v ffmpeg > /dev/null && break
  sudo -E timeout -k 5 60 apt-get -qq -o Acquire::http::Timeout=15 -o DPkg::Lock::Timeout=40 update || true
  sudo -E timeout -k 5 120 apt-get -qq -o Acquire::http::Timeout=15 -o DPkg::Lock::Timeout=40 install -y --no-install-recommends ffmpeg > /dev/null || sudo dpkg --configure -a || true
done
command -v ffmpeg
cd "$F/kit/lit" && node setup.mjs "$F/base"
for t in yoshi1 yoshi2 yoshi3 yoshi4 yoshi7 yoshi6; do
  mkdir -p "$F/$t/pub"
  ln -sfn "$F/base/pub/tex" "$F/$t/pub/tex"; ln -sfn "$F/base/pub/Cairo.ttf" "$F/$t/pub/Cairo.ttf"; ln -sfn "$F/base/pub/car.glb" "$F/$t/pub/car.glb"
  cp "$F/base/pub/scene.html" "$F/$t/pub/"
done
while read -r f; do [ -s "$F/base/pub/tex/$f" ] || { echo "texture missing: $f"; exit 1; }; done < "$R/studio/yoshi/render/textures.txt"
echo "machine ready: $(nproc) processors, $(ls "$F/base/pub/tex" | wc -l) textures"
