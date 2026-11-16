#!/usr/bin/env bash
# usage: scripts/armdbg.sh <sheet-name> <glb file under public> [views...]  -> out/stills/<sheet-name>.jpg
cd "$(dirname "$0")/.."
name=$1; file=$2; shift 2
views=("$@"); [ ${#views[@]} -eq 0 ] && views=(z x -x)
files=()
for v in "${views[@]}"; do
  node scripts/stills.mjs ArmStill 0 "{\"dbg\":\"$v\",\"file\":\"$file\"}" 2>&1 | grep -i "error\|fail"
  cp out/stills/ArmStill_0000.jpg "out/stills/_dbg_$v.jpg"; files+=("out/stills/_dbg_$v.jpg")
done
python -I scripts/sheet.py "out/stills/$name.jpg" "${files[@]}"
