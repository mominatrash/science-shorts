# Camera look for every frame in a folder (soft lens, glow on bright spots, vignette, fine grain) -> JPG.
# python -I post_dir.py <raw_dir> <out_dir>   (skips frames already done)
import sys, os, glob, numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1], sys.argv[2]; os.makedirs(dst, exist_ok=True)
def one(f):
    o = os.path.join(dst, os.path.basename(f)[:-4] + ".jpg")
    if os.path.exists(o): return
    o = os.path.join(dst, os.path.basename(f)[:-4] + ".jpg")
    if os.path.exists(o): return
    try:
        im = Image.open(f).convert("RGB")
    except OSError as ex:
        print("BROKEN", f, ex, flush=True); return
    if im.size[0] < 1080: im = im.resize((1080, 1920), Image.LANCZOS)   # 720 renders are upscaled to 1080 here
    w, h = im.size; s = w / 1080
    a = np.asarray(im).astype(np.float32) / 255
    soft = np.asarray(im.filter(ImageFilter.GaussianBlur(0.6 * s))).astype(np.float32) / 255
    a = a * 0.7 + soft * 0.3
    lum = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    bright = np.clip((lum - 0.6) / 0.4, 0, 1)[..., None] * a
    g = np.asarray(Image.fromarray((bright * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(22 * s))).astype(np.float32) / 255
    a = 1 - (1 - a) * (1 - g * 0.6)
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2)) / np.sqrt(2)
    a *= (1 - 0.3 * np.clip((d - 0.35) / 0.65, 0, 1) ** 1.6)[..., None]
    rng = np.random.default_rng(int(os.path.basename(f)[2:6]))
    a += (rng.normal(0, 1, (h, w)).astype(np.float32) * 0.012)[..., None]
    Image.fromarray((a.clip(0, 1) * 255).astype(np.uint8)).save(o, quality=93)


if __name__ == "__main__":
    from multiprocessing import Pool
    files = sorted(glob.glob(os.path.join(src, "k_*.png")))
    import time
    t0 = time.time(); n = len(files); done0 = sum(os.path.exists(os.path.join(dst, os.path.basename(f)[:-4] + ".jpg")) for f in files)
    with Pool(max(1, (os.cpu_count() or 4) - 2)) as p:   # all cores but two
        for i, _ in enumerate(p.imap_unordered(one, files, chunksize=4), 1):
            if i % 20 == 0 or i == n:
                k = max(i - done0, 1); left = (n - i) * (time.time() - t0) / k if i > done0 else 0
                print(f"  camera look | frame {i:4d}/{n} ({100 * i // n:3d}%) | left {int(left) // 60:02d}:{int(left) % 60:02d}", flush=True)
