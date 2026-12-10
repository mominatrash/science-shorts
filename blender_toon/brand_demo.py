# Demo: Mizwala shirt print baked into the fabric material (takes the toon shading, wraps the body).
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mz
from mz import Person, toon, obj, cyl

mz.reset(30, 30); mz.world_gradient()
mz.sun("key", "#fff1e0", 3.2, (1.2, 1.4, 1.5), 4); mz.sun("rim", "#5ad1ff", 2.5, (-1.0, -1.2, 0.6), 2)
obj("floor", cyl(4, 0.1, 96), toon("floor", "#1d2a40"), None, loc=(0, 0, -0.05), outline=0.02)
pil = Person("pilot", None, (-0.6, 0, 0), top="#6b4429", hat="helmet", hat_col="#7d4c2c", scarf="#ff8a3d", print="cream")
op = Person("op", None, (0.6, 0, 0), top="#2f3d5c", hair="short", hair_col="#2a1d14", glasses=True, headphones="#3b4148", print="cream")
kid = Person("kid", None, (0.0, 0.5, 0), top="#e9e4d8", hair="short", hair_col="#1e1611", scale=0.72, print="navy", print_scale=1.15)
pil.look(az=4); op.look(az=-4, mouth="smile"); kid.look(mouth="smile")
for p in (pil, op, kid): p.pose(arms=((0.1, 0.15), (0.1, 0.15)))
pil.root.rotation_euler = (0, 0, math.radians(18)); op.root.rotation_euler = (0, 0, math.radians(-18))
cam = mz.camera(lens=40); mz.aim(cam, (0, 4.4, 1.3), (0, 0, 0.95))
mz.render_cli(lambda t: None, "1", landscape=True)
