@echo off
title Mizwala ep25 - Cloud render
cd /d C:\Users\HP\Desktop\Projects\science-shorts\studio
echo Rendering episode 25 (cloud): 3046 frames, 60fps, 1080x1920
echo.
call npx remotion render src/index.ts CloudEpisode out/ep25_cloud_60fps.mp4 --concurrency=3
echo.
echo DONE: out\ep25_cloud_60fps.mp4
pause
