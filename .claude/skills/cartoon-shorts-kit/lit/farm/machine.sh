#!/bin/bash
# Prepares one Linux machine: programs, textures, and a work folder for every scene that is named.
#   bash machine.sh <folder> scene scene ...
set -e
F=$1; shift
LIT=$(cd "$(dirname "$0")/.." && pwd)
mkdir -p "$F/base"
# ffmpeg from PyPI: the machines' own package mirror hangs now and then
if ! command -v ffmpeg > /dev/null; then
  for try in 1 2 3; do
    timeout -k 5 150 python3 -m pip install -q --disable-pip-version-check --target "$F/ff" imageio-ffmpeg==0.8.2 && break
    rm -rf "$F/ff"
  done
  chmod +x "$F"/ff/imageio_ffmpeg/binaries/ffmpeg-*
  sudo ln -sf "$F"/ff/imageio_ffmpeg/binaries/ffmpeg-* /usr/local/bin/ffmpeg
fi
ffmpeg -version | head -1
(cd "$LIT" && node setup.mjs "$F/base")
for t in "$@"; do
  mkdir -p "$F/$t/pub" "$F/$t/film" "$F/$t/frames" "$F/$t/still"
  for f in tex Cairo.ttf car.glb; do ln -sfn "$F/base/pub/$f" "$F/$t/pub/$f"; done
  ln -sfn "$F/base/fonts" "$F/$t/fonts"
  cp "$F/base/pub/scene.html" "$F/$t/pub/"
done
echo "ready: $(nproc) processors"
