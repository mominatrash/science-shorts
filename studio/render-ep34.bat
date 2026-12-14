@echo off
rem ep34 bridge episode: full render on this computer (uses the graphics card through ANGLE)
cd /d %~dp0
call npm ci
call npx remotion render BridgeEpisode out\ep34_bridge.mp4 --gl=angle --crf=18 --concurrency=50%%
echo.
echo Done: studio\out\ep34_bridge.mp4
pause
