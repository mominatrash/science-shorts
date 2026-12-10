# WWII-style street poster (our own design): "EAT CARROTS - they help you SEE in the BLACKOUT" with a big carrot
# wearing an eye-mask beam. -> tex/poster_carrot.png ; plus a small "DIG FOR VICTORY" style companion.
import numpy as np, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = "C:/Windows/Fonts/"
W, H = 1200, 1700
rng = np.random.default_rng(7)


def aged(im, k=0.07):
    a = np.asarray(im).astype(np.float32) / 255
    a *= (1 - k * rng.random(a.shape[:2] + (1,)).astype(np.float32))
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    a *= (1 - 0.18 * (np.hypot((xx - a.shape[1] / 2) / a.shape[1], (yy - a.shape[0] / 2) / a.shape[0]) ** 2))[..., None]
    return Image.fromarray((a.clip(0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))


im = Image.new("RGB", (W, H), (31, 47, 82)); d = ImageDraw.Draw(im)                 # navy night background
for i in range(90):                                                                  # stars
    x, y, r = rng.uniform(0, W), rng.uniform(0, 700), rng.uniform(1.5, 4); d.ellipse([x - r, y - r, x + r, y + r], fill=(220, 226, 240))
d.polygon([(0, 1080), (140, 1010), (140, 940), (230, 940), (230, 1000), (360, 960), (360, 900), (420, 870), (480, 900), (480, 980),
           (620, 1000), (620, 930), (700, 930), (700, 1010), (860, 970), (860, 880), (920, 840), (980, 880), (980, 990), (1200, 1020), (1200, 1250), (0, 1250)], fill=(16, 24, 44))
# big carrot (diagonal) with leaves
cx, cy = 600, 640
pts = [(cx - 150, cy - 330), (cx + 150, cy - 330), (cx + 30, cy + 420), (cx - 30, cy + 420)]
d.polygon([(cx - 170, cy - 300), (cx + 170, cy - 300), (cx + 12, cy + 440), (cx - 12, cy + 440)], fill=(255, 138, 61))
for k in range(9):
    yk = cy - 220 + k * 70; w_ = 150 - k * 15
    d.line([(cx - w_ * 0.85, yk), (cx - w_ * 0.25, yk + 8)], fill=(214, 100, 34), width=7)
    d.line([(cx + w_ * 0.2, yk + 30), (cx + w_ * 0.8, yk + 24)], fill=(214, 100, 34), width=7)
d.polygon([(cx - 170, cy - 300), (cx - 60, cy - 300), (cx - 30, cy + 300)], fill=(255, 163, 96))
for a in (-40, -15, 10, 35):
    t = math.radians(a - 90); x1, y1 = cx + 260 * math.cos(t) * 0.7, cy - 300 + 260 * math.sin(t)
    d.polygon([(cx - 25, cy - 300), (cx + 25, cy - 300), (x1 + 20, y1), (x1 - 20, y1)], fill=(63, 143, 58))
# two cat-like eyes on the carrot, glowing cyan
for sx in (-1, 1):
    ex, ey = cx + sx * 62, cy - 160
    d.ellipse([ex - 48, ey - 30, ex + 48, ey + 30], fill=(244, 244, 238)); d.ellipse([ex - 14, ey - 28, ex + 14, ey + 28], fill=(18, 18, 18))
    d.ellipse([ex + 2, ey - 18, ex + 12, ey - 8], fill=(255, 255, 255))
f1 = ImageFont.truetype(F + "BOD_B.TTF", 175); f2 = ImageFont.truetype(F + "BOD_BI.TTF", 74); f3 = ImageFont.truetype(F + "georgia.ttf", 30)
cream = (237, 227, 209)
d.rectangle([0, 1250, W, H], fill=(237, 227, 209))
for s, f, y, col in (("EAT CARROTS", f1, 1260, (196, 64, 40)), ("they help you see", f2, 1450, (31, 47, 82)), ("in the BLACKOUT!", f2, 1530, (31, 47, 82))):
    w = d.textlength(s, font=f); d.text(((W - w) / 2, y), s, font=f, fill=col)
d.text((40, H - 50), "ISSUED BY THE MINISTRY OF FOOD", font=f3, fill=(90, 84, 74))
d.text((W - 210, H - 50), "mizwala.ar", font=f3, fill=(120, 110, 96))
aged(im).save("tex/poster_carrot.png")

im = Image.new("RGB", (800, 1100), (63, 110, 72)); d = ImageDraw.Draw(im)           # companion poster
d.rectangle([60, 300, 740, 760], fill=(237, 227, 209)); d.polygon([(400, 330), (520, 700), (280, 700)], fill=(120, 84, 52))
d.ellipse([330, 380, 470, 520], fill=(255, 138, 61))
fa = ImageFont.truetype(F + "BOD_B.TTF", 120); fb = ImageFont.truetype(F + "BOD_B.TTF", 92)
for s, f, y in (("DIG FOR", fa, 70), ("VICTORY", fb, 820)):
    w = d.textlength(s, font=f); d.text(((800 - w) / 2, y), s, font=f, fill=cream)
aged(im).save("tex/poster_dig.png"); print("posters ok")
