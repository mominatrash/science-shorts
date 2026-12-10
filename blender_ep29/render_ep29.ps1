# ep29: render the 4 Blender shots with EEVEE (fast), add the camera look (post.py), encode 1080x1920 30fps mp4 for Remotion.
# Resumable: finished clips are skipped, existing frames and post frames are kept.
$ErrorActionPreference = "Stop"
$B = "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
$S = "$PSScriptRoot\scripts"
$OUT = "$PSScriptRoot\..\studio\public\ep29_root_canal"
$FF = "$PSScriptRoot\..\studio\node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe"
$shots = @(
  @{n = "close";   f = "238-309"; s = 238},
  @{n = "phone";   f = "238-303"; s = 238},
  @{n = "dentist"; f = "1-63";    s = 1},
  @{n = "apple";   f = "238-306"; s = 238}
)
# Blender must run from the scripts folder: the skin texture path only resolves from there (from elsewhere the skin renders magenta)
Set-Location $S
$i = 0
foreach ($sh in $shots) {
  $i++; $n = $sh.n
  if (Test-Path "$OUT\$n.mp4") { Write-Host "=== [$i/4] $n : already done" -ForegroundColor Green; continue }
  $fr = "$PSScriptRoot\renders\frames_$n"
  if (-not (Test-Path "$S\renders\ep29_${n}_eevee.blend")) {
    Write-Host "=== [$i/4] $n : EEVEE switch" -ForegroundColor Cyan
    & $B -b "$S\renders\ep29_${n}_anim.blend" -P "$S\eevee_switch.py" -- "$S\renders\ep29_${n}_eevee.blend" 20 | Select-String "ENGINE"
  }
  Write-Host "=== [$i/4] $n : rendering frames $($sh.f)" -ForegroundColor Cyan
  & $B -b "$S\renders\ep29_${n}_eevee.blend" -P "$S\render_frames.py" -- $fr 20 720 $sh.f | Select-String "FRAME"
  Write-Host "=== [$i/4] $n : camera look + mp4" -ForegroundColor Cyan
  New-Item -ItemType Directory -Force "$fr\post" | Out-Null
  Get-ChildItem "$fr\k_*.png" | ForEach-Object { if (-not (Test-Path "$fr\post\$($_.Name)")) { python -I "$S\post.py" $_.FullName "$fr\post\$($_.Name)" | Out-Null } }
  & $FF -loglevel error -y -framerate 30 -start_number $sh.s -i "$fr\post\k_%04d.png" -vf "scale=1080:1920:flags=lanczos" -c:v libx264 -pix_fmt yuv420p -crf 16 "$OUT\$n.mp4"
  Remove-Item -Recurse -Force $fr
  Write-Host "=== [$i/4] $n : done -> $OUT\$n.mp4" -ForegroundColor Green
}
Write-Host "ALL DONE" -ForegroundColor Green
