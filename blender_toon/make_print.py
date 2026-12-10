# Shirt print: Mizwala logo mark + "mizwala.ar", slight screen-print wear. -> tex/print_<name>.png (RGBA)
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
LOGO = "../studio/out/story/logo_mark.png"; FONT = "../studio/public/fonts/Cairo.ttf"
W, H = 1024, 640


def make(col, out, seed=3):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    logo = Image.open(LOGO).convert("RGBA"); a = logo.split()[3]
    lw = 760; lh = int(logo.height * lw / logo.width); a = a.resize((lw, lh), Image.LANCZOS)
    im.paste(Image.new("RGBA", (lw, lh), col), ((W - lw) // 2, 40), a)
    f = ImageFont.truetype(FONT, 150)
    try: f.set_variation_by_name("Bold")
    except Exception as ex: print("font var", ex)
    d = ImageDraw.Draw(im); tw = d.textlength("mizwala.ar", font=f)
    d.text(((W - tw) / 2, 40 + lh + 10), "mizwala.ar", font=f, fill=col)
    # screen-print wear: speckles + slightly faded alpha
    rng = np.random.default_rng(seed); al = np.asarray(im.split()[3]).astype(np.float32)
    n = rng.random((H, W)).astype(np.float32)
    n = np.asarray(Image.fromarray((n * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255
    al *= np.clip(0.85 + (n - 0.5) * 3, 0.6, 1.0) * 0.95
    im.putalpha(Image.fromarray(al.clip(0, 255).astype(np.uint8)))
    im.save(out); print("print ->", out)


make((237, 227, 217, 255), "tex/print_cream.png")
make((38, 54, 79, 255), "tex/print_navy.png")
