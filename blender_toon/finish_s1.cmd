@echo off
rem Finish London (s1): render missing frames 221-498 (skips existing), camera look, encode.
cd /d "%~dp0"
del /q frames\s1\*_part.png 2>nul
"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b -P ep30_s1.py -- frames\s1 720 221-498 8 | findstr /b "FRAME DONE"
python -I post_dir.py frames\s1 frames\s1\post
"..\studio\node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe" -loglevel error -stats -y -framerate 60 -i frames\s1\post\k_%%04d.jpg -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p -movflags +faststart ..\studio\public\ep30_carrot\s1.mp4
echo LONDON FINISHED
