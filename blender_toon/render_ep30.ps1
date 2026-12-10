# ep30: render chosen scenes on this PC at 1080x1920 60 fps (EEVEE), add the camera look, encode one MP4 per scene.
# Resumable: frames already on disk are skipped. Usage: powershell -File render_ep30.ps1 s8 s3 s7
# Every line shows: scene, stage, frames done / total, percent, seconds per frame, time left (scene and whole job).
param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Scenes)
$ErrorActionPreference = "Continue"
$B = "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
$HERE = $PSScriptRoot
$FF = "$HERE\..\studio\node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe"
$OUT = "$HERE\..\studio\public\ep30_carrot"
$FRAMES = @{ s1 = 498; s2 = 680; s3 = 250; s4 = 450; s5 = 1148; s7 = 840; s8 = 468 }
$NAME = @{ s1 = "London"; s2 = "Pilot"; s3 = "Cat's eyes"; s4 = "Papers+ads"; s5 = "Radar"; s7 = "Vitamin A"; s8 = "Today" }
New-Item -ItemType Directory -Force $OUT | Out-Null
$jobTotal = 0; foreach ($s in $Scenes) { $jobTotal += $FRAMES[$s] }
$jobStart = Get-Date; $jobDone = 0

function Fmt($sec) { if ($sec -lt 0 -or [double]::IsNaN($sec)) { return "--" }; $t = [TimeSpan]::FromSeconds([math]::Round($sec)); return "{0:hh\:mm\:ss}" -f $t }

$i = 0
foreach ($s in $Scenes) {
  $i++; $n = $FRAMES[$s]; $fr = "$HERE\frames\$s"
  $head = "[{0}/{1}] {2} ({3})" -f $i, $Scenes.Count, $s, $NAME[$s]
  if (Test-Path "$OUT\$s.mp4") { Write-Host "$head : already done" -ForegroundColor Green; $jobDone += $n; continue }
  $have = 0; if (Test-Path $fr) { $have = (Get-ChildItem "$fr\k_*.png" -ErrorAction SilentlyContinue).Count }
  $jobDone += $have
  Write-Host ""
  Write-Host "$head : STAGE 1/3 render  ($have of $n frames already on disk)" -ForegroundColor Cyan
  $sceneStart = Get-Date; $doneHere = 0; $times = New-Object System.Collections.Generic.List[double]
  & $B -b -P "$HERE\ep30_$s.py" -- $fr 720 "1-$n" 8 2>&1 | ForEach-Object {
    if ($_ -match "^FRAME (\d+) ([\d.]+)s") {
      $doneHere++; $jobDone++; $times.Add([double]$Matches[2]); if ($times.Count -gt 20) { $times.RemoveAt(0) }
      $spf = ($times | Measure-Object -Average).Average
      $sceneLeft = ($n - $have - $doneHere) * $spf; $jobLeft = ($jobTotal - $jobDone) * $spf
      $pct = [math]::Round(100 * ($have + $doneHere) / $n); $jpct = [math]::Round(100 * $jobDone / $jobTotal)
      Write-Host ("  {0} | frame {1,4}/{2} ({3,3}%) | {4:N1}s/frame | scene left {5} | ALL PC work {6}% , left {7}" -f $s, ($have + $doneHere), $n, $pct, $spf, (Fmt $sceneLeft), $jpct, (Fmt $jobLeft))
    }
  }
  Write-Host "$head : STAGE 2/3 camera look (soft lens, glow, vignette, grain) - all CPU cores" -ForegroundColor Cyan
  python -I "$HERE\post_dir.py" $fr "$fr\post"
  Write-Host "$head : STAGE 3/3 encode MP4 (60 fps)..." -ForegroundColor Cyan
  & $FF -loglevel error -stats -y -framerate 60 -i "$fr\post\k_%04d.jpg" -c:v libx264 -preset medium -crf 16 -pix_fmt yuv420p -movflags +faststart "$OUT\$s.mp4"
  if (Test-Path "$OUT\$s.mp4") { Write-Host ("$head : DONE in {0} -> studio\public\ep30_carrot\$s.mp4" -f (Fmt ((Get-Date) - $sceneStart).TotalSeconds)) -ForegroundColor Green }
}
Write-Host ""
Write-Host ("ALL PC SCENES DONE in {0}" -f (Fmt ((Get-Date) - $jobStart).TotalSeconds)) -ForegroundColor Green
