# 1940-style front page (fictional paper "The Daily Lantern"): masthead, CAT'S EYES headline, halftone photo of our
# pilot with a carrot, fake column text, a small "eat more carrots" box. -> tex/newspaper.png
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps
F = "C:/Windows/Fonts/"
W, H = 1600, 2240
rng = np.random.default_rng(1940)
paper = np.ones((H, W, 3), np.float32) * np.array([232, 222, 198], np.float32) / 255
paper *= (1 - 0.06 * rng.random((H, W, 1)).astype(np.float32))
yy, xx = np.mgrid[0:H, 0:W]; paper *= (1 - 0.12 * ((np.hypot((xx - W / 2) / W, (yy - H / 2) / H)) ** 2))[..., None]
im = Image.fromarray((paper.clip(0, 1) * 255).astype(np.uint8)); d = ImageDraw.Draw(im)
ink = (28, 24, 20)
f_mast = ImageFont.truetype(F + "OLDENGL.TTF", 150); f_small = ImageFont.truetype(F + "georgia.ttf", 30)
f_head = ImageFont.truetype(F + "BOD_B.TTF", 250); f_sub = ImageFont.truetype(F + "BOD_BI.TTF", 92); f_body = ImageFont.truetype(F + "georgia.ttf", 26)
f_box = ImageFont.truetype(F + "BOD_B.TTF", 64); f_cap = ImageFont.truetype(F + "georgiab.ttf", 30)


def ctext(y, s, f, fill=ink):
    w = d.textlength(s, font=f); d.text(((W - w) / 2, y), s, font=f, fill=fill)


ctext(50, "The Daily Lantern", f_mast)
d.line([(60, 235), (W - 60, 235)], fill=ink, width=5); d.line([(60, 285), (W - 60, 285)], fill=ink, width=2)
d.text((70, 243), "LONDON, NOVEMBER 1940", font=f_small, fill=ink); d.text((W - 300, 243), "ONE PENNY", font=f_small, fill=ink)
ctext(300, "\u201cCAT\u2019S EYES\u201d", f_head)
ctext(575, "His secret? He eats CARROTS!", f_sub)
d.line([(60, 700), (W - 60, 700)], fill=ink, width=3)
# halftone photo (rendered pilot) on the left two-thirds
ph = Image.open("renders/photo/k_0001.png").convert("L").crop((330, 120, 1010, 720)).resize((980, 865), Image.LANCZOS)
ph = ImageOps.autocontrast(ph, cutoff=1)
dots = Image.new("L", ph.size, 236); dd = ImageDraw.Draw(dots); a = np.asarray(ph).astype(np.float32) / 255; step = 9
for y in range(0, ph.height, step):
    for x in range(0, ph.width, step):
        v = 1 - a[min(y + step // 2, ph.height - 1), min(x + step // 2, ph.width - 1)]; r = step * 0.62 * v ** 0.8
        if r > 0.4: dd.ellipse([x + step / 2 - r, y + step / 2 - r, x + step / 2 + r, y + step / 2 + r], fill=30)
ph_rgb = Image.merge("RGB", [dots.point(lambda p, k=k: int(p * k)) for k in (0.98, 0.94, 0.84)])
im.paste(ph_rgb, (70, 730)); d.rectangle([70, 730, 70 + 980, 730 + 865], outline=ink, width=4)
d.text((70, 1605), "Flight Lt. John Cunningham, the R.A.F.\u2019s night ace, with his favourite vegetable.", font=f_cap, fill=ink)
# right column: carrot box + text
bx = 1090; d.rectangle([bx, 730, W - 70, 1100], outline=ink, width=5)
for i, s in enumerate(("EAT MORE", "CARROTS", "and see in", "the blackout")):
    f = f_box if i < 2 else f_sub.font_variant(size=46); w = d.textlength(s, font=f); d.text((bx + (W - 70 - bx - w) / 2, 760 + i * 80), s, font=f, fill=ink)
words = ("the night fighter pilots of the royal air force have downed more raiders this week than ever before and the ministry "
         "says the reason is simple a diet rich in carrots sharpens the eyes in the dark families are urged to grow and eat more "
         "carrots in every meal carrot fudge carrot jam and even carrot tea are now served across the city").split()


def column(x0, y0, x1, y1):
    y = y0; i = int(rng.integers(len(words)))
    while y < y1:
        line = ""; 
        while True:
            wd = words[i % len(words)]; i += 1
            if d.textlength(line + " " + wd, font=f_body) > x1 - x0: break
            line = (line + " " + wd).strip()
        d.text((x0, y), line, font=f_body, fill=(52, 46, 40)); y += 34
        if rng.random() < 0.08: y += 18


column(bx, 1130, W - 70, 1560)
for c in range(3):
    x0 = 70 + c * 500; column(x0, 1680, x0 + 470, H - 80)
    if c: d.line([(x0 - 15, 1680), (x0 - 15, H - 90)], fill=(90, 80, 70), width=2)
d.line([(60, 1660), (W - 60, 1660)], fill=ink, width=3)
d.text((W - 330, H - 60), "mizwala.ar", font=f_small, fill=(120, 108, 92))
# fold + slight wear
im = im.filter(ImageFilter.GaussianBlur(0.5)); a = np.asarray(im).astype(np.float32)
a[:, W // 2 - 3:W // 2 + 3] *= 0.9; a[H // 2 - 2:H // 2 + 2, :] *= 0.92
Image.fromarray(a.clip(0, 255).astype(np.uint8)).save("tex/newspaper.png"); print("newspaper -> tex/newspaper.png")
