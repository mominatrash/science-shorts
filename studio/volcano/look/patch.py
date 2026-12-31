"""The look tried in scenes/volcano5t, switched on by "look" in scene.json; without it a scene stays as it is.

    python patch.py <a copy of the kit's lit folder>
"""
import re,sys
R=sys.argv[1]+'/'
def sub(f,pairs):
    s=open(R+f).read()
    for a,b in pairs:
        assert s.count(a)==1,(f,s.count(a),a[:70])
        s=s.replace(a,b)
    open(R+f,'w').write(s)
HAND="""    c.fillStyle = LIMB;
    c.fill();
    c.beginPath();
    c.arc(tip[0] - 0.026, tip[1] - 0.03, 0.024, 0, 7);
    c.fillStyle = 'rgba(150,136,146,0.45)';
    c.fill();
"""
sub('people/draw.ts',[
("export const LIMB = '#231922';\n","""export const LIMB = '#231922';
/** scene.json "look": { "bold": true }: limbs and hands of one solid dark colour and a little thicker, a heavier outline, the bright
 *  rim inside the outline and not round it */
export const STYLE = { bold: false };
"""),
("  c.lineWidth = w;\n  c.strokeStyle = LIMB;\n  c.lineCap = 'round';\n  c.lineJoin = 'round';\n  c.stroke();\n","  c.lineWidth = w;\n  c.strokeStyle = LIMB;\n  c.lineCap = 'round';\n  c.lineJoin = 'round';\n  c.stroke();\n  if (STYLE.bold) return tip;\n"),
("  const AW = 0.082,\n    LW = 0.068;","  const AW = STYLE.bold ? 0.104 : 0.082,\n    LW = STYLE.bold ? 0.086 : 0.068;"),
("    c.arc(tip[0], tip[1], 0.088, 0, 7);\n"+HAND,"""    c.arc(tip[0], tip[1], STYLE.bold ? 0.104 : 0.088, 0, 7);
    c.fillStyle = LIMB;
    c.fill();
    if (!STYLE.bold) {
      c.beginPath();
      c.arc(tip[0] - 0.026, tip[1] - 0.03, 0.024, 0, 7);
      c.fillStyle = 'rgba(150,136,146,0.45)';
      c.fill();
    }
"""),
("  outline(c, W, H, 0.062);","  outline(c, W, H, STYLE.bold ? 0.074 : 0.062);"),
("side === 'R' ? p.bendR : p.bendL), 0.074, 0.8,","side === 'R' ? p.bendR : p.bendL), STYLE.bold ? 0.1 : 0.074, 0.8,"),
("""  c.arc(tip[0], tip[1], 0.088, 0, 7);
  c.fillStyle = LIMB;
  c.fill();
  c.beginPath();
""","""  c.arc(tip[0], tip[1], STYLE.bold ? 0.104 : 0.088, 0, 7);
  c.fillStyle = LIMB;
  c.fill();
  if (STYLE.bold) return;
  c.beginPath();
"""),
])
sub('people/feet.ts',[
("import { INK, LIMB, brush, lg, line, shape } from './draw';","import { INK, LIMB, STYLE, brush, lg, line, shape } from './draw';"),
("  if (x > w) line(c,","  if (x > w && !STYLE.bold) line(c,"),
])
sub('people/head.ts',[
("import { brush, C2, drop, Face, lg, LIGHT, line, P2, shape } from './draw';","import { brush, C2, drop, Face, lg, LIGHT, line, P2, shape, STYLE } from './draw';"),
("  c.rotate(k.tilt ?? 0);\n  c.beginPath();\n  ball(c, sd, 1);","  c.rotate(k.tilt ?? 0);\n  c.beginPath();\n  ball(c, sd, STYLE.bold ? 1.28 : 1);"),
])
s=open(R+'people/card.js').read()
s=s.replace("import { LIGHT, drawArmOver, drawToon } from './draw';","import { LIGHT, STYLE, drawArmOver, drawToon } from './draw';")
s=s.replace("""export const rimLight = (cv, side) => {
""","""/** the bright rim of a bold figure lies inside its outline, on the side of the light; ink and limbs stay as dark as they are */
const innerRim = (cv, side) => {
  const W = cv.width,
    k = W / 2048,
    a = document.createElement('canvas'),
    x = a.getContext('2d'),
    [d0, d1] = [36 * k, 47 * k];
  a.width = a.height = W;
  x.drawImage(cv, -side * d0, d0 * 0.7);
  x.globalCompositeOperation = 'destination-out';
  x.drawImage(cv, -side * d1, d1 * 0.7);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#fff3dc';
  x.fillRect(0, 0, W, W);
  x.globalCompositeOperation = 'destination-in';
  x.drawImage(cv, 0, 0);
  const y = cv.getContext('2d');
  y.save();
  y.setTransform(1, 0, 0, 1, 0, 0);
  y.globalCompositeOperation = 'overlay';
  y.globalAlpha = 0.8;
  y.drawImage(a, 0, 0);
  y.restore();
  return cv;
};
export const rimLight = (cv, side) => {
  if (STYLE.bold) return innerRim(cv, side);
""")
open(R+'people/card.js','w').write(s)
sub('film/actors.js',[
("import { LIGHT } from '../people/draw';","import { LIGHT, STYLE } from '../people/draw';"),
("const { act, FPS, LEN } = acting,","STYLE.bold = !!conf.look?.bold;\nconst { act, FPS, LEN } = acting,"),
])
# people's own white
sub('film/people.py',[
("""        lit = lit * 0.97 * actor['dim']
""","""        if portrait and portrait.get('white') and actor.get('front') is None:
            lit = self.own_white(lit.astype(np.float32), portrait['white'])
        elif portrait and portrait.get('steam') and actor.get('thing'):
            lit = self.own_white(lit.astype(np.float32), portrait['steam'])
        lit = lit * 0.97 * actor['dim']
"""),
("""    def far(self, eye):
""","""    def own_white(self, lit, o):
        \"\"\"conf 'portrait.white': a drawing keeps the colours it was painted in: its light has the brightness `level`, only `shade`
        (0..1) of the turn from light to dark and only `tint` (0..1) of the scene's own colour\"\"\"
        a = cv2.resize(self.alpha, lit.shape[1::-1], interpolation=cv2.INTER_AREA)[..., None]
        total = max(float(a.sum()), 1e-3)
        grey = np.maximum(lit @ np.array([0.2126, 0.7152, 0.0722], np.float32), 1e-4)[..., None]
        mean = float((grey * a).sum()) / total
        colour = (lit * a).sum((0, 1)) / total / max(mean, 1e-4)
        own = np.maximum(lit / grey, 1e-3) ** o.get('sides', 0.5) * np.maximum(colour, 1e-3) ** (o['tint'] - o.get('sides', 0.5))
        own = own / (own @ np.array([0.2126, 0.7152, 0.0722], np.float32))[..., None]
        return (o['level'] / 2 ** o.get('ev', 0) * (grey / max(mean, 1e-4)) ** o['shade'] * own).astype(np.float32)

    def far(self, eye):
"""),
])
sub('film/compose.py',[
("            portrait = {**portrait, 'level': level / 2**self.ev}\n","""            portrait = {**portrait, 'level': level / 2**self.ev}
            for name in ('white', 'steam'):
                if name in portrait:
                    portrait[name] = {**portrait[name], 'ev': self.ev}
"""),
("        y = grade(x.astype(np.float32), drawn, warm=self.conf.get('warm', 0))\n","""        look = self.conf.get('look', {})
        body = np.zeros(drawn.shape, np.float32)
        if look.get('white'):  # where drawn people stand, and how solid: their white is not held back with the scene's
            for q in crowd:
                if not q.airy:
                    r = q.mask(cam, d, solid)
                    body = np.maximum(body, r)
                else:
                    r = q.mask(cam, d, solid) if q.far(eye) < min((p.far(eye) for p in crowd if not p.airy), default=0) else 0
                    body = body * (1 - np.clip(r, 0, 1))
        y = grade(x.astype(np.float32), drawn, warm=self.conf.get('warm', 0), look=look, body=body)
"""),
("        k = heat * (1 - dead) *","        v = c.get('veins', 0)  # so much of the glow is taken off: 0 all of it, 0.6 only the hottest cracks are left\n        heat = np.clip((heat - v) / (1 - v), 0, 1) if v else heat\n        k = heat * (1 - dead) *"),
])
s=open(R+'film/people.py').read()
s=s.replace("""def people_of(""","""    def mask(self, cam, d, distance):
        \"\"\"how much of every pixel is covered by this drawing\"\"\"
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


def people_of(""",1)
open(R+'film/people.py','w').write(s)
sub('film/grade.py',[
("def grade(x, people, hold=0.45, contrast=0.24, warm=0.0):","def grade(x, people, hold=0.45, contrast=0.24, warm=0.0, look=None, body=None):"),
("    warm 0..1: strong reds and oranges glow towards yellow, as by a fire, not towards pink\"\"\"\n    h, w = x.shape[:2]\n","""    warm 0..1: strong reds and oranges glow towards yellow, as by a fire, not towards pink
    look (scene.json): contrast; black: the level that becomes black; shade: the colour dark parts lean to, with its strength;
    calm: how much colour the scene behind people loses; white: drawn people keep their own white (body: where they stand)\"\"\"
    h, w = x.shape[:2]
    look = look or {}
    contrast = look.get('contrast', contrast)
    own = x if look.get('white') else None
"""),
("    y = to_display(np.clip(y * (1 - white) + top * white, 0, 1))\n    return np.clip(y * (1 - contrast) + (y * y * (3 - 2 * y)) * contrast, 0, 1)","""    y = to_display(np.clip(y * (1 - white) + top * white, 0, 1))
    if 'shade' in look:
        *tone, much = look['shade']
        grey = (y @ LUMA)[..., None]
        y = y + (grey * np.array(tone) / (np.array(tone) @ LUMA) - y) * much * (1 - np.clip(grey / 0.55, 0, 1)) ** 1.2
    if 'black' in look:
        y = np.clip((y - look['black']) / (1 - look['black']), 0, 1)
    y = np.clip(y * (1 - contrast) + (y * y * (3 - 2 * y)) * contrast, 0, 1)
    if own is not None and body is not None:
        p = to_display(np.clip(own, 0, 1))
        p = np.clip((p - 0.03) / 0.97, 0, 1)
        y = y * (1 - body[..., None]) + p * body[..., None]
    if look.get('crisp'):
        soft = cv2.GaussianBlur(y.astype(np.float32), (0, 0), 1.1)
        y = np.clip(y + (y - soft) * look['crisp'], 0, 1)
    return y"""),
])
sub('people/head.ts',[
("else if (f.sweat) drop(c, 0.335, -0.115 + 0.1 * (f.sweat % 1), 0.056);","else if (f.sweat) drop(c, 0.335, -0.115 + 0.1 * (f.sweat % 1), STYLE.bold ? 0.076 : 0.056);"),
])
