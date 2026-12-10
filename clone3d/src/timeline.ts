// All timing measured from the reference video (30fps frame study).
export const FPS = 30;
export const DUR = 10;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const easeOut3 = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeIn3 = (x: number) => x * x * x;
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const expoInOut = (x: number) =>
  x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2;
export const backOut = (x: number) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

// Caption chunks: [start, words(with highlight flag)]
export type Cap = { t: number; words: { w: string; hi?: boolean }[] };
export const CAPTIONS: Cap[] = [
  { t: 0.133, words: [{ w: 'Want' }, { w: 'to' }] },
  { t: 0.433, words: [{ w: 'make' }] },
  { t: 0.567, words: [{ w: 'videos', hi: true }] },
  { t: 0.9, words: [{ w: 'like' }] },
  { t: 1.1, words: [{ w: 'these?', hi: true }] },
  { t: 1.7, words: [{ w: 'None' }, { w: 'of' }, { w: 'it' }] },
  { t: 2.233, words: [{ w: 'was' }, { w: 'filmed.', hi: true }] },
  { t: 2.967, words: [{ w: "It's" }, { w: 'code.', hi: true }] },
  { t: 3.933, words: [{ w: 'Claude', hi: true }] },
  { t: 4.2, words: [{ w: 'writes' }, { w: 'it,' }] },
  { t: 4.667, words: [{ w: 'layer' }, { w: 'by' }] },
  { t: 5.467, words: [{ w: 'layer.', hi: true }] },
  { t: 6.267, words: [{ w: 'The' }, { w: 'world.', hi: true }] },
  { t: 6.9, words: [{ w: 'The' }, { w: 'paint.', hi: true }] },
  { t: 7.667, words: [{ w: 'The' }, { w: 'characters', hi: true }] },
  { t: 8.5, words: [{ w: 'The' }, { w: 'light.', hi: true }] },
  { t: 9.267, words: [{ w: 'The' }, { w: 'camera.', hi: true }] },
];

export const HUD = [
  { t: 6.3, n: 1, name: 'WORLD' },
  { t: 6.933, n: 2, name: 'PAINT' },
  { t: 7.667, n: 3, name: 'CHARACTERS' },
  { t: 8.5, n: 4, name: 'LIGHT' },
  { t: 9.267, n: 5, name: 'CAMERA' },
];

// Key event times
export const T = {
  shock: 0.95,
  snap1: 1.68,
  drainA: 1.83, drainB: 2.42,
  heroDrainA: 2.4, heroDrainB: 2.6,
  skyGrayA: 2.18, skyGrayB: 2.4,
  cloudsOff: 2.35,
  hazeA: 2.52, hazeB: 2.85,
  sunOffA: 2.4, sunOffB: 2.75,
  holeA: 2.95, holeB: 3.9,
  winInA: 3.55, winInB: 3.95,
  typeA: 3.95,
  point: 5.08, ringA: 5.15, ringB: 5.75,
  scatter: 6.28,
  buildA: 6.3, buildB: 6.95,
  paintA: 7.0, paintB: 7.45,
  charsA: 7.85, charsB: 8.2,
  light: 8.48,
  snap2: 8.53,
  cam: 9.27,
};

// Hero walk: z position
// after the second whip-turn (front again, shocked) he bolts off to screen-left
export const heroX = (t: number) => (t > 9.78 ? -1.7 * Math.pow(seg(t, 9.78, 10.15), 1.1) : 0);
export const heroZ = (t: number) => {
  // end: turns round and runs off towards the border post
  if (t > 9.55) { const k = seg(t, 9.55, 9.86); return -1.15 * (1 - Math.pow(1 - k, 1.6)); }
  // real forward walk: ~2.6 m in the first second, easing into the stop
  const k = seg(t, 0, 1.08);
  // measured from the tank shrinking ~1.6x in the first second: the hero runs ~4.5 m towards camera
  return lerp(-3.0, 0, 1 - Math.pow(1 - k, 1.7));
};
