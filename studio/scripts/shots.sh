#!/usr/bin/env bash
# usage: scripts/shots.sh <comp> <sheet-name> f1 f2 ...  (renders stills + contact sheet)
set -e
cd "$(dirname "$0")/.."
export REMOTION_CHROME="${REMOTION_CHROME:-}"
comp=$1; name=$2; shift 2
list=$(IFS=,; echo "$*")
node scripts/stills.mjs "$comp" "$list" 2>&1 | grep -i "error\|fail" || true
files=(); for f in "$@"; do files+=("out/stills/${comp}_$(printf %04d $f).jpg"); done
python -I scripts/sheet.py "out/stills/$name.jpg" "${files[@]}"
