#!/bin/bash
# usage: scripts/pick.sh outdir scale f1 f2 ...   (renders chosen frames of ep34 as jpegs, named by their frame number)
set -e
out=$1; sc=$2; shift 2
fr=$(IFS=,; echo "$*")
rm -rf "${out}_tmp" && mkdir -p "$out"
npx remotion render src/ep34.tsx BridgePick "${out}_tmp" --props="{\"frames\":[$fr]}" --public-dir=out/ep34_public --sequence --image-format=jpeg --scale=$sc \
  --gl=swangle --concurrency=${CONC:-3} --muted --timeout=300000 --browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell > logs/pick.log 2>&1 || { tail -20 logs/pick.log; exit 1; }
i=0; for f in $(ls "${out}_tmp"/*.jpeg | sort); do n=$(echo "$fr" | cut -d, -f$((i+1))); mv "$f" "$out/f$(printf %05d $n).jpeg"; i=$((i+1)); done
rm -rf "${out}_tmp"; echo "ok $i frames -> $out"
