# ep33 full render on the NVIDIA card, in chunks of 300 frames (each chunk gets a fresh browser, so a lost WebGL
# context only costs that chunk; finished chunks are kept, so a re-run resumes). Then the audio once, then one MP4.
$exe = Join-Path $PSScriptRoot 'node_modules\.remotion\chrome-headless-shell\win64\chrome-headless-shell-win64\chrome-headless-shell.exe'
$key = 'HKCU:\Software\Microsoft\DirectX\UserGpuPreferences'
$ff = 'C:\Users\HP\Desktop\Convertly\tools\ffmpeg.exe'
$out = 'out/ep33_full_v3.mp4'
$total = 1764; $step = 300
Set-ItemProperty -Path $key -Name $exe -Value 'GpuPreference=2;'
try {
  Set-Location $PSScriptRoot
  New-Item -ItemType Directory -Force out/parts_v3 | Out-Null
  $dir = (Resolve-Path out/parts_v3).Path.Replace('\', '/')
  $list = @()
  for ($a = 0; $a -lt $total; $a += $step) {
    $b = [Math]::Min($a + $step, $total) - 1
    $part = ('out/parts_v3/p_{0:D4}.mp4' -f $a)
    $list += ("file '{0}/p_{1:D4}.mp4'" -f $dir, $a)
    for ($try = 1; $try -le 3 -and -not (Test-Path $part); $try++) {
      Write-Host "=== frames $a-$b (try $try) ==="
      npx remotion render src/index.ts CrumpleEpisode $part --frames=$a-$b --muted --concurrency=2
    }
    if (-not (Test-Path $part)) { throw "chunk $a-$b failed 3 times" }
  }
  if (-not (Test-Path out/parts_v3/audio.wav)) {
    Write-Host '=== audio ==='
    npx remotion render src/index.ts CrumpleEpisode out/parts_v3/audio.wav --codec=wav
  }
  $list | Set-Content -Encoding ascii out/parts_v3/list.txt
  & $ff -v error -y -f concat -safe 0 -i out/parts_v3/list.txt -i out/parts_v3/audio.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -shortest $out
  Write-Host "done: $out"
} finally {
  Set-ItemProperty -Path $key -Name $exe -Value 'GpuPreference=1;'
  Write-Host 'GPU preference set back to 1'
}
