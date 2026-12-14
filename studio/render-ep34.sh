#!/bin/bash
# ep34 bridge episode: full render on this computer (Mac / Linux)
set -e
cd "$(dirname "$0")"
npm ci
npx remotion render BridgeEpisode out/ep34_bridge.mp4 --gl=angle --crf=18 --concurrency=50%
echo "Done: studio/out/ep34_bridge.mp4"
