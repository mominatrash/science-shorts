# Sami's tee (ep29): male_casualsuit06, stock logos patched out, tee recoloured warm burnt orange
# (Mizwala accent family, pops on the navy backdrop). Reuses the helpers from paint_family.py.
#   python -I paint_sami.py
import os, sys, importlib.util
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("pf_helpers", os.path.join(HERE, "paint_family.py"))
src = open(os.path.join(HERE, "paint_family.py"), encoding="utf-8").read().split("# ---------------------------------------------------------------- kid")[0]
pf = {"__file__": os.path.join(HERE, "paint_family.py")}; exec(compile(src, "paint_family_helpers", "exec"), pf)      # only the helper functions, not the kid/mom outputs

pf["CUR"][0] = "male_casualsuit06"
img = Image.open(os.path.join(pf["SRC"], "male_casualsuit06", "male_casualsuit06_diffuse.png")).convert("RGB")
TEE = (0, 0, 2048, 860)
pf["patch"](img, (380, 250, 640, 330), (120, 520, 380, 600))     # small chest logo
pf["patch"](img, (840, 220, 1580, 440), (900, 520, 1640, 740))   # big back logo
mask = pf["fabric_mask"](img, TEE)
col = pf["recolour"](img.crop(TEE), (0, 0, TEE[2], TEE[3]), (34, 78, 96), keep=0.7)
base = img.crop(TEE); base.paste(col, (0, 0), Image.fromarray((mask * 255).astype(np.uint8)))
img.paste(base, (0, 0))
img.save(os.path.join(pf["OUT"], "sami_tee_diffuse.png")); print("saved", os.path.join(pf["OUT"], "sami_tee_diffuse.png"))
