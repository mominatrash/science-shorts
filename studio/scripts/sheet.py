import sys
from PIL import Image
out, fs = sys.argv[1], sys.argv[2:]
ims = [Image.open(f).resize((360, 640)) for f in fs]
cols = min(4, len(ims)); rows = (len(ims) + cols - 1) // cols
W = Image.new('RGB', (360 * cols, 640 * rows))
for i, im in enumerate(ims): W.paste(im, ((i % cols) * 360, (i // cols) * 640))
W.save(out, quality=85)
