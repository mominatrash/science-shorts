param(
    [switch]$Once
)

$frameDir = Join-Path $PSScriptRoot 'frames\s1'
$postDir = Join-Path $frameDir 'post'
$studioDir = Join-Path (Split-Path -Parent $PSScriptRoot) 'studio'
$video = Join-Path $studioDir 'public\ep30_carrot\s1.mp4'
$probe = Join-Path $studioDir 'node_modules\@remotion\compositor-win32-x64-msvc\ffprobe.exe'
$total = 498
$timer = [System.Diagnostics.Stopwatch]::StartNew()
$samples = [System.Collections.Generic.Queue[object]]::new()
$lastRaw = -1

function Get-FrameCount($directory, $extension) {
    @(Get-ChildItem -LiteralPath $directory -File -ErrorAction SilentlyContinue |
        Where-Object {
            $_.Name -match "^k_(\d{4})\.$extension$" -and
            [int]$Matches[1] -ge 1 -and [int]$Matches[1] -le $total -and $_.Length -gt 0
        }).Count
}

$lastLine = ''
do {
    $raw = Get-FrameCount $frameDir 'png'
    $post = Get-FrameCount $postDir 'jpg'
    $now = $timer.Elapsed.TotalSeconds

    if ($raw -ne $lastRaw) {
        $samples.Enqueue(@{ Time = $now; Count = $raw })
        $lastRaw = $raw
    }
    while ($samples.Count -gt 20) { [void]$samples.Dequeue() }

    $completed = $false
    $eta = ''
    if ($raw -lt $total) {
        $phase = '1/3 Blender'
        $count = $raw
        $first = $samples.Peek()
        if ($raw -gt $first.Count -and $now -gt $first.Time) {
            $seconds = ($now - $first.Time) / ($raw - $first.Count)
            $remaining = [TimeSpan]::FromSeconds(($total - $raw) * $seconds)
            $eta = ' | {0:N1}s/frame | ~{1:hh\:mm\:ss} for Blender' -f $seconds, $remaining
        }
    } elseif ($post -lt $total) {
        $phase = '2/3 Camera look'
        $count = $post
    } else {
        $phase = '3/3 MP4 encode / verification'
        $count = $null
        if (Test-Path -LiteralPath $video) {
            $result = & $probe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 $video 2>$null
            $completed = $LASTEXITCODE -eq 0 -and "$result".Trim() -eq "$total"
        }
    }

    if ($completed) {
        $line = 'London complete | s1.mp4 verified | 498 frames'
    } elseif ($null -eq $count) {
        $line = 'London | ' + $phase
    } else {
        $filled = [int][math]::Floor(24 * $count / $total)
        $bar = ('#' * $filled) + ('.' * (24 - $filled))
        $line = 'London | {0} [{1}] {2}/{3} ({4:P0}){5}' -f $phase, $bar, $count, $total, ($count / $total), $eta
    }
    if ($line -ne $lastLine) {
        Write-Host $line
        $lastLine = $line
    }
    if (!$Once -and !$completed) { Start-Sleep -Seconds 3 }
} until ($Once -or $completed)
