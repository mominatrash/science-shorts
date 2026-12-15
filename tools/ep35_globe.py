"""ep35: bake a toon Earth (equirectangular) from Natural Earth 50m land: colour map + land mask."""
import json, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, out = sys.argv[1], sys.argv[2]
W, H = 4096, 2048
gj = json.load(open(src))
mask = Image.new('L', (W, H), 0)
ink = Image.new('L', (W, H), 0)
dm, di = ImageDraw.Draw(mask), ImageDraw.Draw(ink)
P = lambda lon, lat: ((lon + 180) / 360 * W, (90 - lat) / 180 * H)
for f in gj['features']:
    g = f['geometry']
    polys = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    for poly in polys:
        for k, ring in enumerate(poly):
            pts = [P(x, y) for x, y in ring]
            if len(pts) < 3: continue
            dm.polygon(pts, fill=0 if k else 255)
            di.line(pts + [pts[0]], fill=255, width=3)
m = np.asarray(mask, np.float32) / 255
lon = np.linspace(-180, 180, W, endpoint=False)[None, :] + 180 / W
lat = 90 - (np.arange(H)[:, None] + 0.5) / H * 180

def blur(a, r):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255

def box(lo0, lo1, la0, la1, soft=4):
    b = ((lon >= lo0) & (lon <= lo1) & (lat >= la0) & (lat <= la1)).astype(np.float32) * np.ones_like(m)
    return blur(b, soft * W / 360)

C = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
# ocean: deep blue, a bright shelf hugging every coast
shelf = blur(m, 14) * (1 - m)
shelf2 = blur(m, 40) * (1 - m)
deep, mid, shal = C('#0e3f6c'), C('#16679a'), C('#38b6cf')
oc = deep[None, None] * np.ones((H, W, 1))
oc = oc + (mid - deep) * np.clip(shelf2 * 2.2, 0, 1)[..., None]
oc = oc + (shal - oc) * np.clip(shelf * 2.4, 0, 1)[..., None]
# land: tropical green, dry bands (Sahara, Arabia, Iran, Horn, Australia), ice at the poles, darker inland
green, dgreen, sand, ice = C('#86bd62'), C('#5f9a4c'), C('#dcc58c'), C('#eef4f7')
inland = np.clip(blur(m, 18) * 1.6 - 0.6, 0, 1)
ld = green[None, None] + (dgreen - green) * inland[..., None]
dry = np.clip(box(-17, 35, 15, 33) + box(34, 60, 12, 33) + box(44, 70, 24, 38) + box(40, 52, 0, 12, 3) + box(115, 145, -32, -18) + box(-120, -105, 25, 40) + box(14, 25, -28, -17, 3) + box(75, 120, 36, 48, 5) * 0.7, 0, 1)
ld = ld + (sand - ld) * dry[..., None]
cold = np.clip((np.abs(lat) - 62) / 6, 0, 1) * np.ones_like(m)
ld = ld + (ice - ld) * cold[..., None]
col = oc * (1 - m[..., None]) + ld * m[..., None]
# ink outline round every coast (Mizwala's thick line)
inkA = np.asarray(ink, np.float32)[..., None] / 255 * 0.85
col = col * (1 - inkA) + C('#1c2a3a') * inkA
Image.fromarray(np.clip(col, 0, 255).astype(np.uint8)).save(f'{out}/earth.jpg', quality=90)
Image.fromarray((m * 255).astype(np.uint8)).resize((2048, 1024), Image.LANCZOS).save(f'{out}/land.png', optimize=True)
print('ok')
