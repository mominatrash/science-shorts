# One facade "cell" (2.6 m x 3.2 m): R = brick detail (multiply), G = painted window frame, B = stone lintel/sill, A = glass.
# Tiled in the shader by world position, so every wall gets windows that line up with floors.
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 260, 320
rng = np.random.default_rng(5)
R = np.ones((H, W), np.float32)
for row, y in enumerate(range(0, H, 10)):                 # brick courses
    R[y:y + 1, :] *= 0.72
    off = 0 if row % 2 else 11
    for x in range(off, W, 22): R[y:y + 10, x:x + 1] *= 0.8
    for x in range(off, W, 22):                            # per-brick tone
        R[y + 1:y + 10, x + 1:x + 22] *= rng.uniform(0.88, 1.06)
R = np.asarray(Image.fromarray((R.clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32) / 255
G = Image.new("L", (W, H), 0); B = Image.new("L", (W, H), 0); A = Image.new("L", (W, H), 0)
g, b, a = ImageDraw.Draw(G), ImageDraw.Draw(B), ImageDraw.Draw(A)
x0, x1, y0, y1 = 78, 182, 70, 262                          # sash window
b.rectangle([x0 - 12, y0 - 20, x1 + 12, y0 - 4], fill=255)  # stone lintel
b.rectangle([x0 - 10, y1 + 2, x1 + 10, y1 + 14], fill=255)  # sill
g.rectangle([x0, y0, x1, y1], fill=255)                     # frame
a.rectangle([x0 + 8, y0 + 8, x1 - 8, y1 - 8], fill=255)     # glass
g.rectangle([x0 + 8, y0 + 8, x1 - 8, y1 - 8], fill=0)
ym = (y0 + y1) // 2; xm = (x0 + x1) // 2
g.rectangle([x0 + 8, ym - 4, x1 - 8, ym + 4], fill=255); a.rectangle([x0 + 8, ym - 4, x1 - 8, ym + 4], fill=0)   # meeting rail
for xx in (xm,):
    g.rectangle([xx - 3, y0 + 8, xx + 3, y1 - 8], fill=255); a.rectangle([xx - 3, y0 + 8, xx + 3, y1 - 8], fill=0)  # glazing bar
img = Image.merge("RGBA", (Image.fromarray((R * 255).astype(np.uint8)), G, B, A))
img.save("tex/facade_cell.png"); print("facade -> tex/facade_cell.png")
