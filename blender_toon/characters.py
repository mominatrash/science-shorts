# ep30 character lineup (for approval): pilot, radar operator, 1940s street man + woman, modern mother + kid.
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mz
from mz import Person, toon, obj, cyl, sphere, empty, Vector

mz.reset(30, 30)
mz.world_gradient()
mz.sun("key", "#fff1e0", 3.2, (0.6, 1.4, 1.5), 4)
mz.sun("rim", "#5ad1ff", 2.5, (-1.0, -1.2, 0.6), 2)
floor = obj("floor", cyl(5.5, 0.1, 96), toon("floor", "#1d2a40"), None, loc=(0, 0, -0.05), outline=0.02)


def carrot(name, parent, loc, rot=(0, 0, 0), s=1.0):
    c = empty(name, parent, loc); c.rotation_euler = rot; c.scale = (s, s, s)
    obj(name + "_root", cyl(0.045, 0.3, 24, r2=0.004), toon("carrot", "#ff8a3d"), c, loc=(0, 0, -0.15), rot=(math.pi, 0, 0), outline=0.006)
    for i in range(3):
        obj(f"{name}_leaf{i}", cyl(0.012, 0.16, 8, r2=0.002), toon("leaf", "#3f8f3a"), c, loc=(0.02 * (i - 1), 0, 0.07),
            rot=(0, math.radians(18 * (i - 1)), 0), outline=0.004)
    return c


CAST = [
    ("pilot", dict(top="#6b4429", hat="helmet", hat_col="#7d4c2c", scarf="#ff8a3d")),
    ("radar_op", dict(top="#2f3d5c", hair="short", hair_col="#2a1d14", glasses=True, headphones="#3b4148", belt="#1c2433")),
    ("street_man", dict(top="#5e6650", coat=True, hat="fedora", hat_col="#4a4038", belt="#3a3329")),
    ("street_woman", dict(top="#a8743a", coat=True, hair="bun", hair_col="#5a3420", brows="soft")),
    ("mother", dict(top="#6f8f7a", hair="long", hair_col="#4a2c1a", brows="soft")),
    ("kid", dict(top="#c8643a", hair="short", hair_col="#1e1611", scale=0.72)),
]
P = {}
for i, (n, o) in enumerate(CAST):
    x = (i - 2.5) * 1.05
    P[n] = Person(n, None, (x, -0.25 * abs(i - 2.5), 0), **o)
    P[n].root.rotation_euler = (0, 0, math.radians(-x * 4))

P["pilot"].look(); P["pilot"].pose(arms=((0.1, 0.1), (0.1, 0.1)))
P["radar_op"].look(az=-4, brow=-0.3); P["radar_op"].pose(arms=((0.6, 0.0), (0.6, 0.0)), head=(-4, 0, 0))
P["street_man"].look(mouth="smile", brow=0.3); P["street_man"].pose(arms=((0.0, 0.1), (0.9, 0.0)))
carrot("c_man", P["street_man"].arms[1][2], (0, 0, 0.08), (math.radians(-20), 0, math.radians(15)))
P["street_woman"].look(mouth="o", brow=0.9); P["street_woman"].pose(arms=((0.2, 0.3), (0.2, 0.3)))
P["mother"].look(mouth="smile", brow=0.2, az=6); P["mother"].pose(arms=((0.5, 0.0), (0.1, 0.1)), head=(0, 0, 8))
P["kid"].look(brow=-0.8, az=-8); P["kid"].pose(arms=((0.7, 0.0), (0.0, 0.1)), head=(0, 0, -10))
carrot("c_kid", P["kid"].arms[0][2], (0, 0, 0.08), (math.radians(-35), 0, math.radians(-30)), 0.9)

cam = mz.camera(lens=38)
mz.aim(cam, (0, 6.2, 1.25), (0, 0, 0.82))
mz.render_cli(lambda t: None, "1", landscape=True)
