# Newspaper photo: the pilot posing with a carrot (rendered, then turned into a halftone print by make_newspaper.py).
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mz
from mz import Person, toon, obj, cyl, cube, empty


def carrot(name, parent, loc, rot=(0, 0, 0), s=1.0):
    c = empty(name, parent, loc); c.rotation_euler = rot; c.scale = (s, s, s)
    obj(name + "_root", cyl(0.045, 0.3, 24, r2=0.004), toon("carrot", "#ff8a3d"), c, loc=(0, 0, -0.15), rot=(math.pi, 0, 0), outline=0.006)
    for i in range(3):
        obj(f"{name}_leaf{i}", cyl(0.012, 0.16, 8, r2=0.002), toon("leaf", "#3f8f3a"), c, loc=(0.02 * (i - 1), 0, 0.07), rot=(0, math.radians(18 * (i - 1)), 0), outline=0.004)
    return c


mz.reset(30, 2)
mz.world_gradient(horizon="#b9b4aa", zenith="#8d877c", ground="#6f6a60")
mz.sun("key", "#fff4e6", 3.4, (0.9, 1.5, 1.4), 6); mz.sun("fill", "#dfe6f0", 1.0, (-1.2, 0.6, 0.4), 10)
obj("backdrop", cube((8, 0.2, 5)), toon("bd", "#9b958a"), None, loc=(0, -1.5, 2.0), smooth=False)
p = Person("pilot", None, (0, 0, 0), top="#6b4429", hat="helmet", hat_col="#7d4c2c", scarf="#ff8a3d", print="cream")
p.look(az=0, brow=0.4, mouth="smile")
p.pose(arms=((0.2, 0.1), (0.9, 0.0)))
carrot("c", p.arms[1][2], (0, 0, 0.1), (math.radians(-15), 0, math.radians(25)), 1.5)
cam = mz.camera(lens=50); mz.aim(cam, (0.25, 3.2, 1.55), (0.05, 0, 1.35))
mz.render_cli(lambda t: None, "1", landscape=True)
