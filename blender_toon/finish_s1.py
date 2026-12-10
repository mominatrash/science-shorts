"""Resume the London render and publish only a verified 498-frame MP4."""

import subprocess
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
FRAMES = HERE / "frames" / "s1"
POST = FRAMES / "post"
STUDIO = HERE.parent / "studio"
BIN = STUDIO / "node_modules" / "@remotion" / "compositor-win32-x64-msvc"
BLENDER = Path(r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe")
OUTPUT = STUDIO / "public" / "ep30_carrot" / "s1.mp4"
TOTAL = 498


def missing_frames(folder, extension):
    missing = []
    for number in range(1, TOTAL + 1):
        path = folder / f"k_{number:04d}.{extension}"
        try:
            with Image.open(path) as img:
                img.load()
        except FileNotFoundError:
            missing.append(number)
        except (OSError, SyntaxError, ValueError):
            path.replace(path.with_suffix(f".{extension}.invalid"))
            missing.append(number)
            print(f"Invalid {extension} frame {number}; queued for rebuild", flush=True)
    return missing


def main():
    missing = missing_frames(FRAMES, "png")
    for attempt in range(1, 4):
        if not missing:
            break
        print(
            f"Blender / OpenGL | {TOTAL - len(missing)}/{TOTAL} saved | "
            f"attempt {attempt}/3 | preparing scene",
            flush=True,
        )
        result = subprocess.run(
            [
                str(BLENDER), "-b", "--gpu-backend", "opengl",
                "--python-exit-code", "1", "-P", "ep30_s1.py", "--",
                str(FRAMES), "720", ",".join(map(str, missing)), "8",
            ],
            cwd=HERE,
        )
        missing = missing_frames(FRAMES, "png")
        if result.returncode:
            print(f"Blender exit code {result.returncode}; {len(missing)} frames missing", flush=True)
    if missing:
        raise SystemExit(f"London incomplete: {len(missing)} frames missing; first is {missing[0]}")

    print("Camera look | checking existing frames", flush=True)
    missing_frames(POST, "jpg")
    subprocess.run(
        [sys.executable, "-I", "post_dir.py", str(FRAMES), str(POST)], cwd=HERE, check=True,
    )
    missing = missing_frames(POST, "jpg")
    if missing:
        raise SystemExit(f"Camera look incomplete: {len(missing)} frames missing; first is {missing[0]}")

    print("Encoding London MP4", flush=True)
    partial = OUTPUT.with_suffix(".part.mp4")
    subprocess.run(
        [
            str(BIN / "ffmpeg.exe"), "-loglevel", "error", "-stats", "-xerror", "-y",
            "-framerate", "60", "-start_number", "1", "-i", str(POST / "k_%04d.jpg"),
            "-frames:v", str(TOTAL), "-c:v", "libx264", "-preset", "medium", "-crf", "16",
            "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(partial),
        ],
        check=True,
    )
    probe = subprocess.check_output(
        [
            str(BIN / "ffprobe.exe"), "-v", "error", "-select_streams", "v:0",
            "-show_entries", "stream=width,height,r_frame_rate,nb_frames",
            "-of", "default=nw=1", str(partial),
        ], text=True,
    )
    expected = {"width=1080", "height=1920", "r_frame_rate=60/1", f"nb_frames={TOTAL}"}
    if not expected.issubset(probe.splitlines()):
        raise SystemExit(f"London MP4 verification failed:\n{probe}")
    partial.replace(OUTPUT)
    print(f"LONDON FINISHED {TOTAL} frames", flush=True)


if __name__ == "__main__":
    main()
