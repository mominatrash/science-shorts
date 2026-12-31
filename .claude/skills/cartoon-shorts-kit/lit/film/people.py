"""The drawn people in the scene's own light: which light they stand in, their shadows, their place in the picture."""
import glob
import json
import os

import cv2
import numpy as np

import lamps as lamps_
from optics import camera, denoise, eye_of, harmonics, project, rays, read_light, remap, to_linear

LINEAR = to_linear(np.arange(256, dtype=np.float32) / 255).astype(np.float32)
# the part of a figure that its card shows, in figure units (film/actors.js writes the lower edge, y0, per actor)
LEFT, RIGHT, TOP = -1.8, 1.8, 4.2
LIFT = 0.004
OWN = np.array([0.1, 0.092, 0.08], np.float32)  # the little light a drawing has of its own, as in card.js


def stand(actor, eye, jump=0):
    """where a card stands: foot point, its own right, its front (towards the camera)"""
    p = np.array(actor['p'], float)
    own = actor.get('front')
    front = np.array(eye, float) - p if own is None else np.array([own[0], 0, own[1]], float)
    front[1] = 0
    front /= np.linalg.norm(front)
    right = np.array([front[2], 0, -front[0]])
    p[1] += LIFT + jump * actor['k']
    return p, right * (-1 if actor['flip'] else 1), front


def now(cast, frame, i):
    """an actor as he is in this frame: who walks has another place, who turns another side"""
    place = (cast.get('place') or [[None] * 99] * (frame + 1))[frame][i]
    return cast['actors'][i] if place is None else {**cast['actors'][i], 'p': place[0], 'flip': place[1],
                                                          'front': place[2] if len(place) > 2 else None,
                                                          'before': place[3] if len(place) > 3 else 0}


def light_at(cast, lights, sun_colour, i, at):
    """The light on somebody who has left his place in the still: the smooth part between those measured near by, the
    full sun; how much of the sun reaches him is asked for every point of his figure."""
    q = np.array([[a['p'][0], a['p'][2]] for a in cast['actors']], float)
    near = 1 / (((q - [at[0], at[2]]) ** 2).sum(1) + 0.05)
    near[i] *= 2
    x = np.array(lights, float)
    x = (x * (near / near.sum())[:, None, None]).sum(0)
    x[-1] = sun_colour
    return x


def relief(alpha):
    """a card is flat, its light is not: a relief blown up from the drawing's own outline"""
    n = 512
    a = cv2.resize(alpha, (n, n), interpolation=cv2.INTER_AREA)
    height = np.zeros((n, n), np.float32)
    for radius, weight in ((7, 5), (16, 14), (27, 22)):
        b = a
        for _ in range(3):
            b = cv2.blur(b, (2 * radius + 1, 2 * radius + 1), borderType=cv2.BORDER_REPLICATE)
        height += b * weight
    p = np.pad(height, 1, mode='edge')
    nx = -(p[1:-1, 2:] - p[1:-1, :-2]) / 2 * 1.5
    ny = (p[2:, 1:-1] - p[:-2, 1:-1]) / 2 * 1.5
    length = np.sqrt(nx * nx + ny * ny + 1)
    return np.dstack([nx / length, ny / length, 1 / length]).astype(np.float32)


def _round(n=40):
    z = 1 - (np.arange(n) + 0.5) / n * 2
    a = np.arange(n) * 2.39996
    return np.stack([np.sqrt(1 - z * z) * np.cos(a), z, np.sqrt(1 - z * z) * np.sin(a)], 1).astype(np.float32)


ROUND = _round()  # directions all over the sphere


def unbanded(image, rgb, alpha):
    """A wide faint glow drawn in 256 steps shows rings on a dark sky: where nothing but such steps is to be seen, they are evened out"""
    n = image.shape[0]
    m = n // 4
    seen = image[..., :3].astype(np.float32) * alpha[..., None]  # what the drawing puts on the picture, in its own steps
    even = lambda x: cv2.resize(cv2.GaussianBlur(cv2.resize(x, (m, m), interpolation=cv2.INTER_AREA), (0, 0), 8), (n, n), interpolation=cv2.INTER_LINEAR)
    off = np.maximum(np.abs(seen - even(seen)).max(-1), np.abs(alpha - even(alpha)) * 255)
    k = np.clip((6 - cv2.dilate(off, np.ones((5, 5), np.uint8))) / 3, 0, 1) * (alpha < 0.6)
    k = cv2.GaussianBlur(k, (0, 0), 2)
    a = alpha + (even(alpha) - alpha) * k
    light = rgb * alpha[..., None]
    light = light + (even(light) - light) * k[..., None]
    return (light / np.maximum(a, 1e-4)[..., None]).astype(np.float32), a.astype(np.float32)


class Person:
    """one actor in one frame: the lit drawing and where it stands"""

    def __init__(self, image, actor, light, sun, eye, jump, reach=None, lamps=(), own=False, portrait=None):
        n = image.shape[0]
        self.k, self.low, self.before = actor['k'], actor['y0'], actor.get('before', 0)
        self.alpha = cv2.multiply(image[..., 3], 1 / 255.0, dtype=cv2.CV_32F)
        if actor.get('layers') and not actor.get('glow'):
            self.alpha = np.minimum(1, self.alpha * 1.03)  # twelve thin layers add up to a little less than solid, and a headlamp behind him would shine through
        at, right, front = stand(actor, eye, jump)
        self.at, self.right, self.front = (q.astype(np.float32) for q in (at, right, front))
        self.glow = actor.get('glow', 0)
        self.pane = actor.get('thing') and actor.get('front') is not None  # it fills the picture and stands square to the view
        self.flat = actor.get('flat')  # lies on the ground, whatever stands behind it moves with it
        self.airy = self.glow or actor.get('thing')  # drops, snow, steam, fire: they throw no shade
        if self.glow:  # fire: its own light, whatever stands round it
            self.rgb, self.alpha = unbanded(image, cv2.LUT(image[..., 2::-1], LINEAR) * self.glow, self.alpha)
            self.small = None
            return
        r = relief(self.alpha)
        normal = r[..., :1] * self.right + r[..., 1:2] * np.array([0, 1, 0], np.float32) + r[..., 2:] * self.front
        basis = np.concatenate([harmonics(normal), np.maximum(normal @ sun, 0)[..., None]], -1).astype(np.float32)
        if reach is not None:  # shade of posts, bars and roof runs over whoever walks through it
            m = 128
            v, u = (np.mgrid[0:m, 0:m] + 0.5) / m
            x, y = (LEFT + u * (RIGHT - LEFT)) * self.k, (TOP - v * (TOP - self.low)) * self.k
            spots = self.at + x[..., None] * self.right + y[..., None] * np.array([0, 1, 0]) + 0.03 * self.front
            basis[..., -1] *= cv2.resize(reach(spots.astype(np.float32)), basis.shape[1::-1], interpolation=cv2.INTER_LINEAR)
        lit = np.maximum(basis @ np.array(light, np.float32), 0)
        if lamps:  # fire, a lantern
            m = 128
            v, u = (np.mgrid[0:m, 0:m].astype(np.float32) + 0.5) / m
            x, y = (LEFT + u * (RIGHT - LEFT)) * self.k, (TOP - v * (TOP - self.low)) * self.k
            spots = self.at + x[..., None] * self.right + y[..., None] * np.array([0, 1, 0], np.float32) + 0.05 * self.front
            lit = cv2.resize(lit, (m, m), interpolation=cv2.INTER_AREA)
            lit = lamps_.on_figure(lit, spots, cv2.resize(normal.astype(np.float32), (m, m), interpolation=cv2.INTER_AREA), lamps)
        if own:
            lit = lit + OWN
        if portrait and not actor.get('thing'):
            lit = self.portrait(lit.astype(np.float32), r, normal, portrait, right * (-1 if actor['flip'] else 1), front)
        if portrait and portrait.get('white') and actor.get('front') is None:
            lit = self.own_white(lit.astype(np.float32), portrait['white'])
        elif portrait and portrait.get('steam') and actor.get('thing'):
            lit = self.own_white(lit.astype(np.float32), portrait['steam'])
        lit = lit * 0.97 * actor['dim']
        self.rgb = cv2.LUT(image[..., 2::-1], LINEAR) * cv2.resize(lit, (n, n), interpolation=cv2.INTER_LINEAR)
        if actor.get('thing'):
            self.rgb, self.alpha = unbanded(image, self.rgb, self.alpha)
        s = max(96, n // 4)
        self.small = cv2.resize(np.dstack([self.rgb * self.alpha[..., None], self.alpha]), (s, s), interpolation=cv2.INTER_AREA)

    def portrait(self, lit, r, normal, o, side, front):
        """conf 'portrait': as a film crew does it at night, a warm lamp from one side and a cool one from the other, just so
        strong that the figure reaches `level`; who stands in good light already gets none"""
        n = cv2.resize(normal.astype(np.float32), lit.shape[1::-1], interpolation=cv2.INTER_AREA)
        a = cv2.resize(self.alpha, lit.shape[1::-1], interpolation=cv2.INTER_AREA)
        mean = float((lit.max(-1) * a).sum() / max(a.sum(), 1e-3))
        need = np.clip(o['level'] - mean, 0, None)
        for colour, at, wrap in ((o['key'], o.get('from', [0.75, 0.5, 0.75]), 0.45), (o['fill'], o.get('against', [-0.95, 0.1, 0.35]), 0.1)):
            way = at[0] * side + np.array([0, at[1], 0]) + at[2] * front
            k = np.maximum((n @ (way / np.linalg.norm(way)).astype(np.float32)) * (1 - wrap) + wrap, 0)
            lit = lit + k[..., None] * np.array(colour, np.float32) * need
        return lit

    def own_white(self, lit, o):
        """conf 'portrait.white': a drawing keeps the colours it was painted in: its light has the brightness `level`, only `shade`
        (0..1) of the turn from light to dark and only `tint` (0..1) of the scene's own colour"""
        a = cv2.resize(self.alpha, lit.shape[1::-1], interpolation=cv2.INTER_AREA)[..., None]
        total = max(float(a.sum()), 1e-3)
        grey = np.maximum(lit @ np.array([0.2126, 0.7152, 0.0722], np.float32), 1e-4)[..., None]
        mean = float((grey * a).sum()) / total
        colour = (lit * a).sum((0, 1)) / total / max(mean, 1e-4)
        own = np.maximum(lit / grey, 1e-3) ** o.get('sides', 0.5) * np.maximum(colour, 1e-3) ** (o['tint'] - o.get('sides', 0.5))
        own = own / (own @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]
        return (o['level'] / 2 ** o.get('ev', 0) * (grey / max(mean, 1e-4)) ** o['shade'] * own).astype(np.float32)

    def far(self, eye):
        """who is drawn first: the farthest. Over the ground only: the foot of a wide pane with steam or water lies deep below
        the picture, and the way to it says nothing about how near the pane is"""
        way = (self.at - eye) * [1, 0, 1]
        return (abs(way @ self.front) if self.pane else np.linalg.norm(way)) - self.before

    def pixel(self, points, size):
        """points in the card's plane -> pixels of its drawing"""
        h = points - self.at
        u = ((h @ self.right) / self.k - LEFT) / (RIGHT - LEFT) * size - 0.5
        v = (TOP - h[..., 1] / self.k) / (TOP - self.low) * size - 0.5
        return u.astype(np.float32), v.astype(np.float32)

    def shadow(self, points, sun, round_=0):
        """how much of the sun this person takes from the points: crisp near the feet, softer further off"""
        if self.airy:
            return 0
        front, right = self.front, self.right
        if round_:
            # light from the side would meet a card on its edge and draw a mere line: the card that throws the shadow turns
            # until the light meets it at `round_` (a sine) at least, as wide as somebody with a body would be
            flat = np.array([sun[0], 0, sun[2]]) / max(1e-6, np.hypot(sun[0], sun[2]))
            c = float(flat @ front)
            if abs(c) < round_:
                side = flat - c * front
                side /= max(1e-6, np.linalg.norm(side))
                turn = np.arcsin(round_) - np.arcsin(abs(c))
                front = front * np.cos(turn) + side * np.sin(turn) * (1 if c >= 0 else -1)
                right = np.cross([0, 1, 0], front)
                right = (right if right @ self.right > 0 else -right).astype(np.float32)
                front = front.astype(np.float32)
        t = ((self.at - points) @ front) / (sun @ front)
        a = self.small[..., 3]
        s = a.shape[0]
        h = points + sun * t[..., None] - self.at
        u = (((h @ right) / self.k - LEFT) / (RIGHT - LEFT) * s - 0.5).astype(np.float32)
        v = ((TOP - h[..., 1] / self.k) / (TOP - self.low) * s - 0.5).astype(np.float32)
        look = lambda width: remap(cv2.GaussianBlur(a, (0, 0), width), u, v, cv2.INTER_LINEAR, borderValue=0)
        soft = np.clip(t / 2.2, 0, 1)
        cast = look(max(0.4, s / 550)) * (1 - soft) + look(max(1.0, s / 120)) * soft
        return cast * np.clip((t - 0.015) / 0.02, 0, 1)

    def shade_of(self, points, lamp, size=0.04):
        """how much of a lamp's light this person keeps from the points; a lamp in his own hand throws no shadow of him"""
        if self.airy or abs((lamp - self.at) @ self.front) < 0.02:
            return 0
        side, other = (lamp - self.at) @ self.front, (points - self.at) @ self.front
        t = other / np.where(np.abs(other - side) < 1e-4, 1e-4, other - side)  # where the way to the lamp crosses the card
        a = self.small[..., 3]
        s = a.shape[0]
        u, v = self.pixel(points + (lamp - points) * t[..., None].astype(np.float32), s)
        room = s // 3  # beside the card: a soft shadow is wider than the figure
        a = cv2.copyMakeBorder(a, room, room, room, room, cv2.BORDER_CONSTANT, value=0)
        look = lambda width: remap(cv2.GaussianBlur(a, (0, 0), max(1.0, s / 90, min(width, s / 9))), u + room, v + room, cv2.INTER_LINEAR, borderValue=0)
        far = np.clip(np.abs(other / side), 0, 1)  # a large lamp: soft on what stands well behind him
        return (look(s * size / 12) * (1 - far) + look(s * size / 24 / self.k) * far) * ((t > 0.02) & (t < 0.98))

    def covers(self, points, normal):
        """how much of the light from all round this person keeps from the points: the soft dark patch under feet, beside a leg"""
        if self.airy:
            return 0
        a = self.small[..., 3]
        s = a.shape[0]
        soft = [cv2.GaussianBlur(a, (0, 0), w) for w in (s / 260, s / 60)]
        total, all_ = np.zeros(points.shape[:-1], np.float32), np.full(points.shape[:-1], 1e-3, np.float32)
        for d in ROUND:
            facing = np.maximum(normal @ d, 0)
            across = d @ self.front
            all_ += facing
            if abs(across) < 1e-3:
                continue
            t = ((self.at - points) @ self.front) / across
            u, v = self.pixel(points + d * t[..., None], s)
            near = np.clip(t / 0.5, 0, 1)
            hit = sum(remap(q, u, v, cv2.INTER_LINEAR, borderValue=0) * g for q, g in zip(soft, (1 - near, near)))
            total += facing * hit * (t > 0.004)
        return total / all_

    def draw(self, picture, cam, d, distance, gain, blur=None):
        """puts the card into the picture, behind whatever is nearer"""
        h, w = picture.shape[:2]
        corners = [(LEFT, TOP), (RIGHT, TOP), (RIGHT, self.low), (LEFT, self.low)]
        world = [self.at + self.right * x * self.k + np.array([0, y * self.k, 0]) for x, y in corners]
        u, z = project(cam, np.array(world), w, h)
        if z.max() < 0.1:
            return picture
        s = self.alpha.shape[0]
        if z.min() < 0.1:
            # a corner of the card is behind the camera: every pixel looks up its own place on the card, so that who is
            # passed by leaves over the picture's edge and does not vanish
            with np.errstate(divide='ignore', invalid='ignore'):
                t = ((self.at - eye_of(cam)) @ self.front) / (d @ self.front)
            ahead = np.isfinite(t) & (t > 0.05)
            h_ = d * np.where(ahead, t, 0)[..., None] + eye_of(cam) - self.at
            x = ((h_ @ self.right) / self.k - LEFT) / (RIGHT - LEFT) * s - 0.5
            y = (TOP - h_[..., 1] / self.k) / (TOP - self.low) * s - 0.5
            card = np.dstack([self.rgb * self.alpha[..., None], self.alpha]).astype(np.float32)
            r = remap(card, np.where(ahead, x, -99).astype(np.float32), y.astype(np.float32), cv2.INTER_LINEAR, borderValue=0)
            front = cv2.GaussianBlur((ahead & (t < distance + 0.012)).astype(np.float32), (0, 0), 0.55)[..., None]
            return picture * (1 - r[..., 3:] * front) + r[..., :3] * gain * front
        m = int(np.clip(max(np.linalg.norm(u[0] - u[1]), np.linalg.norm(u[1] - u[2])) * 1.15, 64, s))
        card = np.dstack([self.rgb * self.alpha[..., None], self.alpha])
        if m < s:
            card = cv2.resize(card, (m, m), interpolation=cv2.INTER_AREA)
        square = np.array([[-0.5, -0.5], [m - 0.5, -0.5], [m - 0.5, m - 0.5], [-0.5, m - 0.5]], np.float32)
        ways = [u] if blur is None or self.flat else blur.card(np.array(world), u, w, h)
        r = sum(cv2.warpPerspective(card, cv2.getPerspectiveTransform(square, q.astype(np.float32)), (w, h), flags=cv2.INTER_LINEAR) for q in ways) / len(ways)
        if blur is not None and self.flat:
            r = blur.world(r)
        t = ((self.at - eye_of(cam)) @ self.front) / (d @ self.front)
        front = cv2.GaussianBlur((t < distance + 0.012).astype(np.float32), (0, 0), 0.55)[..., None]
        if blur is not None and front.min() < 1:
            front = blur.world(front)
        return picture * (1 - r[..., 3:] * front) + r[..., :3] * gain * front


    def mask(self, cam, d, distance):
        """how much of every pixel is covered by this drawing"""
        h, w = distance.shape
        if ((self.at - eye_of(cam)) @ self.front) < 0.1:
            return np.zeros((h, w), np.float32)
        s = self.alpha.shape[0]
        corners = [(LEFT, TOP), (RIGHT, TOP), (RIGHT, self.low), (LEFT, self.low)]
        world = [self.at + self.right * x * self.k + np.array([0, y * self.k, 0]) for x, y in corners]
        u, z = project(cam, np.array(world), w, h)
        if z.min() < 0.1:
            return np.zeros((h, w), np.float32)
        m = 1024
        card = cv2.resize(self.alpha, (m, m), interpolation=cv2.INTER_AREA)
        square = np.array([[-0.5, -0.5], [m - 0.5, -0.5], [m - 0.5, m - 0.5], [-0.5, m - 0.5]], np.float32)
        r = cv2.warpPerspective(card, cv2.getPerspectiveTransform(square, u.astype(np.float32)), (w, h), flags=cv2.INTER_LINEAR)
        t = ((self.at - eye_of(cam)) @ self.front) / (d @ self.front)
        return r * (t < distance + 0.012)


def people_of(frame, cam, folder, cast, lights, sun, reach=None, lamps=(), portrait=None):
    out = []
    if isinstance(lights, dict):
        return people_around(frame, cam, folder, cast, lights, sun, reach, lamps, portrait)
    walks = reach is not None and any(p for row in cast.get('place') or [] for p in row)
    strongest = np.max([x[-1] for x in lights], 0)
    for i in range(len(cast['actors'])):
        actor = now(cast, frame, i)
        if not os.path.exists(f'{folder}cast/{i}_{frame}.png'):  # he is not in this picture
            continue
        image = cv2.imread(f'{folder}cast/{i}_{frame}.png', cv2.IMREAD_UNCHANGED)
        light = light_at(cast, lights, strongest, i, actor['p']) if walks else lights[i]
        out.append(Person(image, actor, light, sun, eye_of(cam), cast['lift'][frame][i], reach if walks else None, lamps, portrait=portrait))
    return out


def places(folder, cast):
    """where people are in the film: a point at chest height for every 0.7 m of their ways"""
    cams, out = json.load(open(folder + 'cams.json')), []
    for f in range(len(cast['place'])):
        for i, a in enumerate(cast['actors']):
            if a.get('glow') or a.get('thing'):
                continue
            a = now(cast, f, i)
            p = np.array(a['p'], float) + [0, 1.9 * a['k'], 0]
            if np.linalg.norm(p - cams[f]['eye']) > 16:  # a speck in the distance takes the light of the nearest place
                continue
            if p[1] > -10 and all(np.linalg.norm((p - q) * [1, 0.7, 1]) > 0.7 for q in out):
                out.append(p)
    out = [np.round(p, 3).tolist() for p in out]
    if os.path.exists(folder + 'points.json') and json.load(open(folder + 'points.json')) != out:
        for old in glob.glob(folder + 'Q*'):  # light measured where nobody stands any more
            os.remove(old)
    json.dump(out, open(folder + 'points.json', 'w'))
    print(len(out), 'places where people stand')


def around(folder, sun):
    """six small pictures round each place -> its light as smooth functions of the direction a surface faces, plus the sun"""
    spots, size = json.load(open(folder + 'points.json')), 48
    z = 1 - (np.arange(400) + 0.5) / 200  # directions all over the sphere
    a = np.arange(400) * 2.39996
    n = np.stack([np.sqrt(1 - z * z) * np.cos(a), z, np.sqrt(1 - z * z) * np.sin(a)], 1)
    rows = []
    for i in range(len(spots)):
        total = np.zeros((400, 3))
        for side in range(6):
            name = f'{folder}Q{6 * i + side}'
            light = np.nan_to_num(np.fromfile(name + '.hdr', np.float32).reshape(size, size, 4)[::-1][..., :3].copy())
            level = light.max(-1)
            calm = cv2.medianBlur(light, 5)
            light[level > 3 * calm.max(-1) + 0.4] = calm[level > 3 * calm.max(-1) + 0.4]  # the sun itself comes extra
            q = (np.arange(size) + 0.5) / size * 2 - 1
            wide = 4 / size**2 / (1 + q[None] ** 2 + q[:, None] ** 2) ** 1.5  # solid angle of a pixel
            d = rays(camera(name + '.json'), size, size).reshape(-1, 3)
            total += np.maximum(n @ d.T, 0) @ (light.reshape(-1, 3) * wide.reshape(-1, 1)) / np.pi
        x = np.linalg.lstsq(harmonics(n), total, rcond=None)[0]
        rows.append(np.vstack([x, sun]).tolist())
    level = np.array([np.max(r[0]) for r in rows])
    good = level > 0.06 * np.median(level)  # a place inside a wall or a door sees nothing
    json.dump({'at': [q for q, g in zip(spots, good) if g], 'light': [q for q, g in zip(rows, good) if g]}, open(folder + 'around.json', 'w'))
    print(f'{good.sum()} of {len(spots)} places have light; from {level.min():.3f} to {level.max():.3f}')


def people_around(frame, cam, folder, cast, lights, sun, reach, lamps, portrait=None):
    at, rows = np.array(lights['at']), np.array(lights['light'])
    out = []
    for i in range(len(cast['actors'])):
        actor = now(cast, frame, i)
        if actor['p'][1] < -10 and not (actor.get('flat') and actor.get('front')):  # a pane far off reaches as deep, and is there
            continue
        image = cv2.imread(f'{folder}cast/{i}_{frame}.png', cv2.IMREAD_UNCHANGED)
        d = np.linalg.norm(at - (np.array(actor['p']) + [0, 1.9 * actor['k'], 0]), axis=1)
        w = 1 / (d + 0.08) ** 3 * (d < d.min() + 0.75)
        out.append(Person(image, actor, (rows * (w / w.sum())[:, None, None]).sum(0), sun, eye_of(cam), cast['lift'][frame][i], reach, lamps, True, portrait))
    return out


def fit(folder, still, w, h, cast, sun):
    """The light each person stands in, read off the finished still: a smooth part from sky and surroundings plus the
    sun, as functions of the direction a surface faces."""
    step = 4
    light, colour, normal = read_light(still, w, h)
    clean = denoise(light, np.clip(colour[..., :3], 0, 1).copy(), normal[..., :3].copy())[::step, ::step]
    colour, normal = colour[::step, ::step], normal[::step, ::step]
    cam = camera(still + 'cam.json')
    eye, dist = eye_of(cam), -normal[..., 3]
    points = eye + rays(cam, w, h)[::step, ::step] * dist[..., None]
    on_card = (dist > 0.5) & np.isfinite(dist)
    out = []
    for i, a in enumerate(cast['actors']):
        if a.get('glow'):
            out.append([[0, 0, 0]] * 10)
            continue
        p, right, front = stand(a, eye)
        q = points - p
        m = on_card & (np.abs(q @ front) < 0.06) & (np.abs(q @ right) < RIGHT * a['k'])
        m &= (q[..., 1] > a['y0'] * a['k']) & (q[..., 1] < TOP * a['k']) & (colour[..., :3].min(-1) > 0.12)
        if m.sum() < 400:
            raise SystemExit(f'actor {i} is hardly visible in the still: choose a still that shows everybody')
        n = normal[..., :3][m]
        n = n / np.linalg.norm(n, axis=-1, keepdims=True)
        basis = np.concatenate([harmonics(n), np.maximum(n @ sun, 0)[:, None]], 1)
        e = clean[m] / colour[..., :3][m]
        lo, hi = np.percentile(e.mean(1), [2, 97])
        g = (e.mean(1) > lo) & (e.mean(1) < hi)
        calm = np.diag([0.001] + [3.0] * 3 + [25.0] * 5 + [0.001]) * g.sum() * 0.002
        x = np.linalg.solve(basis[g].T @ basis[g] + calm, basis[g].T @ e[g])
        error = np.abs(basis[g] @ x - e[g]).mean() / e[g].mean()
        print(f'actor {i}: light {np.round(e[g].mean(0), 2)}, of it sun {np.round(x[-1], 2)}, mean error {100 * error:.1f}%')
        out.append(x.tolist())
    json.dump(out, open(folder + 'people.json', 'w'))


def sizes(folder, cams, w, h, cast):
    """How large each drawing gets on the screen decides how large it is drawn: a multiple of 128, 384 to 3072 pixels."""
    out = []
    for f, q in enumerate(cams):
        eye = np.array(q['eye'], float)
        forward = np.array(q['look'], float) - eye
        forward /= np.linalg.norm(forward)
        right = np.cross(forward, [0, 1, 0])
        right /= np.linalg.norm(right)
        up = np.cross(right, forward)
        zoom = h / 2 / np.tan(np.radians(q['fov'] / 2))
        row = []
        for i in range(len(cast['actors'])):
            a = now(cast, f, i)
            p, x, _ = stand(a, eye, cast['lift'][f][i])
            spots = [p + np.array([0, b * a['k'], 0]) + c * a['k'] * x for c in (-1.2, 0, 1.2) for b in (max(0, a['y0']), 2, 2.9, 4)]
            c = np.array(spots) - eye
            z = c @ forward
            v = z > 0.15
            px = w / 2 + zoom * (c @ right) / np.maximum(z, 0.15)
            py = h / 2 - zoom * (c @ up) / np.maximum(z, 0.15)
            seen = v.any() and px[v].max() > -250 and px[v].min() < w + 250 and py[v].min() < h + 250
            need = 4.5 * a['k'] * zoom / max(0.3, z[v].min()) * 1.12 if seen else 0
            row.append(int(min(3072, max(384, np.ceil(need / 128) * 128))))
        out.append(row)
    json.dump(out, open(os.path.join(folder, 'sizes.json'), 'w'))
    print('drawings: largest', np.max(out, 0).tolist(), 'pixels')
