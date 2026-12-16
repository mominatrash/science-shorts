// ep34 hybrid face: the old ep34 face features (fig34.ts: filled oval eyes with a shine, straight brows, the old mouths,
// mustache shapes and small face marks) drawn on the kit character's face layer, in the kit's face canvas (D units, y down).
// Everything else of the character (head, body, hands, legs, motion) stays the kit's.
import type { Face } from "../../kit34/character/skeleton";

const OUT = "#321D26";
const K = 0.488 / 0.255; // the old head radius (m) → the kit face circle (D)
const N = 512;
/** ep35: the car episode's (ep33) proportions: features `scale` times the ep34 size (the kit head shows bigger than the old face circle),
 *  the ep33 lid line and the glint on the glasses. ep34 keeps scale 1, ep33 false. */
export const OLDFACE = {scale: 1, ep33: false};

type Ctx = CanvasRenderingContext2D;
function sf(c: Ctx, fill: string, lw: number) { c.fillStyle = fill; c.fill(); c.lineWidth = lw; c.strokeStyle = OUT; c.stroke(); }

/** old eye kind from the kit eye */
function eyeKind(f: Face): "lid" | "open" | "ring" | "closed" | "blink" | "angry" {
  if ((f.blink ?? 0) > 0.85) return "blink";
  switch (f.eyes) {
    case "moon": return "lid";
    case "line": return "blink";
    case "chevron": case "arc": return "closed";
    case "blank": case "ring": return "ring";
    default: return "open";
  }
}

export function drawOldFace(f: Face, dx: number, dy: number, comp: number): HTMLCanvasElement {
  const o = f.old ?? {};
  const cv = document.createElement("canvas"); cv.width = N; cv.height = N;
  const x = cv.getContext("2d")!;
  const k = N / 1.05;
  x.translate(N / 2, N / 2); x.scale(k, k);
  x.save(); x.beginPath(); x.ellipse(0, 0, 0.488, 0.488 * 0.93, 0, 0, Math.PI * 2); x.clip();
  x.lineCap = "round"; x.lineJoin = "round";
  const ey0 = (f.eyesY ?? 0) + dy; // kit eye line (D, y down)
  const ox = f.ox, ex = 0.088, lk = (ox?.look ?? 0) * 0.025;
  const blink = Math.min(1, Math.max(0, f.blink ?? 0)), ab = 1 - blink;
  const kind = ox?.eyes && blink <= 0.85 ? ox.eyes : eyeKind(f);
  // features in the old metres, y up, origin at the old eye line
  const FS = OLDFACE.scale;
  x.save(); x.translate(dx, ey0 - 0.012 * FS); x.scale(K * comp * FS, -K * FS);
  for (const s of [-1, 1]) {
    const cx = s * ex + lk;
    x.strokeStyle = OUT; x.fillStyle = OUT; x.lineWidth = 0.014;
    if (kind === "lid" || kind === "smug" || kind === "down") {
      const drop = kind === "down" ? -0.015 : 0, cl = cx + lk;   // smug: the lid slants down to the outer corner; down: the eyes drop
      x.beginPath(); x.ellipse(cl, -0.005 + drop, 0.03, 0.036 * Math.max(0.15, ab), 0, Math.PI, Math.PI * 2); x.closePath(); x.fill();
      if (OLDFACE.ep33) {   // ep35 (Momin: the car episode's faces): the lid exactly as ep33 drew it (smug: only the inner end tips up)
        x.beginPath(); x.moveTo(cl - 0.045, drop + (kind === "smug" ? s * 0.008 : 0.003)); x.lineTo(cl + 0.045, drop + (kind === "smug" ? 0 : 0.003)); x.lineWidth = 0.016; x.stroke();
      } else {
      x.beginPath(); x.moveTo(cl - 0.045, 0.003 + drop + (kind === "smug" ? -s * 0.008 : 0)); x.lineTo(cl + 0.045, 0.003 + drop + (kind === "smug" ? s * 0.008 : 0)); x.lineWidth = 0.016; x.stroke();
      }
    } else if (kind === "open" || kind === "angry") {
      x.beginPath(); x.ellipse(cx + lk, 0, 0.03, 0.042 * Math.max(0.12, ab), 0, 0, 7); x.fill();
      if (ab > 0.4) { x.fillStyle = "#fff"; x.beginPath(); x.arc(cx + lk - 0.01, 0.015 * ab, 0.009, 0, 7); x.fill(); }
    } else if (kind === "ring") {
      x.beginPath(); x.ellipse(cx, 0.005, 0.05, 0.05 * Math.max(0.15, ab), 0, 0, 7); x.fillStyle = "#fff"; x.fill(); x.lineWidth = 0.013; x.stroke();
      x.fillStyle = OUT; x.beginPath(); x.arc(cx + lk * 1.2, 0.005, 0.012, 0, 7); x.fill();
    } else if (kind === "blink") {
      x.beginPath(); x.moveTo(cx - 0.034, -0.006); x.lineTo(cx + 0.034, -0.006); x.lineWidth = 0.016; x.stroke();
    } else {
      x.beginPath(); x.arc(cx, -0.02, 0.034, Math.PI * 0.1, Math.PI * 0.9); x.lineWidth = 0.016; x.stroke();
    }
    // ep35 Tilly (Momin, Dec 16 night: «غير وجه تلي»): two short lashes at each outer eye corner
    if (o.marks?.includes("lashes") && kind !== "ring" && kind !== "blink" && kind !== "closed") {
      const lx = (kind === "open" || kind === "angry") ? cx + lk + s * 0.026 : cx + lk + s * 0.043, ly = (kind === "open" || kind === "angry") ? 0.026 * Math.max(0.3, ab) : 0.004;
      x.lineWidth = 0.011; x.strokeStyle = OUT;
      for (const [ax, ay] of [[0.022, 0.012], [0.016, 0.024]]) { x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx + s * ax, ly + ay); x.stroke(); }
    }
    // brow: the kit's angle and height, drawn as the old straight brow
    if (ox?.brow !== undefined) {
      // the old brow: + lifts the inner ends (worry, pleading), − pulls them down (anger, resolve); angry eyes pull them down more
      const bb = ox.brow, by = (kind === "ring" ? 0.085 : 0.07) + Math.abs(bb) * 0.01, ang = kind === "angry" ? 0.03 : 0;
      x.beginPath(); x.moveTo(cx + lk * 0.6 - s * 0.04, by + bb * 0.025 - ang); x.lineTo(cx + lk * 0.6 + s * 0.04, by - bb * 0.025);
      x.lineWidth = o.marks?.includes("bigbrows") ? 0.03 : 0.016; x.strokeStyle = OUT; x.stroke();
    } else {
    const b = f.brows ?? { ang: 0, height: 0 };
    const by = (kind === "ring" ? 0.085 : 0.07) + b.height / K;
    x.save(); x.translate(cx, by); x.rotate(-s * b.ang); // y is flipped here, so the kit's angle turns the other way
    x.beginPath(); x.moveTo(-0.04, 0); x.lineTo(0.04, 0);
    x.lineWidth = o.marks?.includes("bigbrows") ? 0.03 : 0.016; x.strokeStyle = OUT; x.stroke(); x.restore();
    }
  }
  if (o.glasses) {
    x.strokeStyle = "#2a2024"; x.lineWidth = 0.011;
    for (const s of [-1, 1]) { x.beginPath(); x.arc(s * ex, 0, 0.058, 0, 7); x.stroke(); }
    x.beginPath(); x.moveTo(-ex + 0.058, 0.01); x.quadraticCurveTo(0, 0.03, ex - 0.058, 0.01); x.stroke();
    if (OLDFACE.ep33) { x.strokeStyle = "rgba(255,255,255,0.9)"; x.lineWidth = 0.008; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * ex, 0, 0.042, 1.8, 2.4); x.stroke(); } }
  }
  marks(x, o.marks ?? [], ex, o.stacheCol ?? "#3b2a22");
  if (ox?.sweat) sweat(x, Math.min(1, ox.sweat));
  if (ox?.tears !== undefined) tears(x, ox.tears, ex);
  x.restore();
  // mouth: slides 1.43 times as far as the eyes (as the kit's)
  x.save(); x.translate(1.43 * dx + (f.mouthX ?? 0) * comp + lk * 0.6 * K * comp * FS, ey0 + (-0.012 + 0.13 * K) * FS); x.rotate(f.mouthTilt ?? 0); x.scale(K * comp * FS * (f.mouthScale ?? 1) * (o.mouthK ?? 1), -K * FS * (o.mouthK ?? 1));
  mouth(x, f);
  if (o.stache) stache(x, o.stache, o.stacheCol ?? "#3b2a22");
  x.restore();
  x.restore();
  return cv;
}

function mouth(c: Ctx, f: Face) {
  c.strokeStyle = OUT; c.lineWidth = 0.016;
  let m: string = f.ox?.mouth ?? f.mouth;
  if (m === "talk") { const h = f.talk?.h ?? 0; m = h < 0.015 ? "line" : h < 0.06 ? "talkA" : "talkB"; }
  if (m === "wavy") m = "frown";
  if (m === "wobble") { c.beginPath(); c.moveTo(-0.045, 0); c.bezierCurveTo(-0.03, 0.016, -0.012, -0.014, 0.003, 0); c.bezierCurveTo(0.018, 0.014, 0.034, -0.012, 0.047, 0.004); c.stroke(); }   // ep35: an uneasy wobbly mouth
  else if (m === "line") { c.beginPath(); c.moveTo(-0.045, 0); c.lineTo(0.045, 0); c.stroke(); }
  else if (m === "smile") { c.beginPath(); c.arc(0, 0.045, 0.06, 1.25 * Math.PI, 1.75 * Math.PI); c.stroke(); }
  else if (m === "frown") { c.beginPath(); c.arc(0, -0.05, 0.055, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); }
  else if (m === "smirk") { c.beginPath(); c.moveTo(-0.05, 0); c.quadraticCurveTo(0.02, -0.01, 0.06, 0.03); c.stroke(); }
  else if (m === "o") { c.beginPath(); c.ellipse(0, -0.005, 0.022, 0.03 * Math.max(0.4, f.mouthOpen ?? 1), 0, 0, 7); sf(c, "#5a1f24", 0.014); }
  else {
    const w = m === "talkA" ? 0.04 : m === "talkB" ? 0.055 : m === "laugh" ? 0.085 : 0.075;
    const h = m === "talkA" ? 0.028 : m === "talkB" ? 0.05 : m === "laugh" ? 0.085 : 0.055;
    const path = () => { c.beginPath(); c.moveTo(-w, 0.01); c.quadraticCurveTo(0, 0.025, w, 0.01); c.quadraticCurveTo(w * 0.9, -h, 0, -h); c.quadraticCurveTo(-w * 0.9, -h, -w, 0.01); c.closePath(); };
    path(); c.fillStyle = "#4a1a20"; c.fill();
    c.save(); c.clip();
    if (m !== "talkA") {
      const th = Math.min(0.03, h * 0.5);
      c.fillStyle = "#ffffff"; c.fillRect(-w, 0.03 - th, 2 * w, th);
      if (f.ox) { c.strokeStyle = "rgba(40,30,34,0.8)"; c.lineWidth = 0.005; for (let i = 1; i < 6; i++) { const tx = -w + (2 * w * i) / 6; c.beginPath(); c.moveTo(tx, 0.03); c.lineTo(tx, 0.03 - th); c.stroke(); } }
      c.fillStyle = "#c8505a"; c.beginPath(); c.ellipse(0, -h + 0.01, w * 0.55, h * 0.35, 0, 0, 7); c.fill();
    }
    c.restore();
    path(); c.strokeStyle = OUT; c.lineWidth = 0.014; c.stroke();
  }
}

function stache(c: Ctx, kind: string, col: string) {
  const y = 0.035;
  c.beginPath();
  if (kind === "pencil") {
    for (const s of [-1, 1]) { c.moveTo(s * 0.008, y - 0.002); c.quadraticCurveTo(s * 0.04, y + 0.012, s * 0.07, y - 0.006); c.lineTo(s * 0.04, y + 0.002); c.closePath(); }
  } else if (kind === "handlebar") {
    for (const s of [-1, 1]) {
      c.moveTo(0, y + 0.012);
      c.bezierCurveTo(s * 0.05, y + 0.03, s * 0.09, y, s * 0.115, y + 0.03);
      c.bezierCurveTo(s * 0.13, y + 0.055, s * 0.105, y + 0.06, s * 0.1, y + 0.045);
      c.bezierCurveTo(s * 0.09, y - 0.015, s * 0.04, y - 0.02, 0, y - 0.008); c.closePath();
    }
  } else if (kind === "bushy") {
    c.moveTo(-0.115, -0.005);
    c.bezierCurveTo(-0.11, 0.07, -0.03, 0.075, 0, 0.055); c.bezierCurveTo(0.03, 0.075, 0.11, 0.07, 0.115, -0.005);
    c.bezierCurveTo(0.1, 0.012, 0.08, 0.02, 0.06, 0.012); c.bezierCurveTo(0.03, 0.022, -0.03, 0.022, -0.06, 0.012);
    c.bezierCurveTo(-0.08, 0.02, -0.1, 0.012, -0.115, -0.005);
  } else if (kind === "chevron") {
    c.moveTo(-0.075, y - 0.02); c.lineTo(-0.06, y + 0.025); c.lineTo(0.06, y + 0.025); c.lineTo(0.075, y - 0.02); c.quadraticCurveTo(0, y - 0.005, -0.075, y - 0.02);
  } else if (kind === "toothbrush") {
    c.rect(-0.028, y - 0.012, 0.056, 0.034);
  } else { // walrus
    c.moveTo(-0.09, 0.005);
    c.bezierCurveTo(-0.07, 0.06, -0.02, 0.055, 0, 0.035); c.bezierCurveTo(0.02, 0.055, 0.07, 0.06, 0.09, 0.005);
    c.bezierCurveTo(0.05, 0.02, -0.05, 0.02, -0.09, 0.005);
  }
  c.closePath(); sf(c, col, 0.011);
}

function marks(c: Ctx, list: string[], ex: number, hair: string) {
  const m = new Set(list); if (!m.size) return;
  c.save();
  if (m.has("blush")) { c.fillStyle = "rgba(240,120,130,0.35)"; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * (ex + 0.035), -0.075, 0.045, 0.022, 0, 0, 7); c.fill(); } }
  if (m.has("freckles")) {
    c.fillStyle = "rgba(170,100,70,0.75)";
    for (const s of [-1, 1]) for (const [ddx, ddy] of [[0, 0], [0.025, -0.012], [0.045, 0.006], [0.018, 0.016], [0.05, -0.02]]) { c.beginPath(); c.arc(s * (ex - 0.01 + ddx), -0.07 + ddy, 0.0065, 0, 7); c.fill(); }
  }
  if (m.has("button")) { c.strokeStyle = "rgba(150,90,80,0.9)"; c.lineWidth = 0.009; c.beginPath(); c.arc(-0.004, -0.07, 0.013, -0.55 * Math.PI, 0.55 * Math.PI); c.stroke(); }   // a small «)» nose, not a second smile
  if (m.has("fewfreckles")) { c.fillStyle = "rgba(170,100,70,0.55)"; for (const s of [-1, 1]) for (const [ddx, ddy] of [[0.012, 0], [0.034, -0.01], [0.026, 0.012]]) { c.beginPath(); c.arc(s * (ex - 0.01 + ddx), -0.075 + ddy, 0.0055, 0, 7); c.fill(); } }
  if (m.has("mole")) { c.fillStyle = "#3a2a26"; c.beginPath(); c.arc(0.085, -0.12, 0.011, 0, 7); c.fill(); }
  if (m.has("bags")) { c.strokeStyle = "rgba(60,50,70,0.55)"; c.lineWidth = 0.006; for (const s of [-1, 1]) for (const d of [0, 0.016]) { c.beginPath(); c.arc(s * ex, -0.02 - d, 0.03, 1.2 * Math.PI, 1.8 * Math.PI); c.stroke(); } }
  if (m.has("wrinkles")) { c.strokeStyle = "rgba(60,50,70,0.45)"; c.lineWidth = 0.006; for (const d of [0, 0.022]) { c.beginPath(); c.moveTo(-0.07, 0.125 + d); c.quadraticCurveTo(0, 0.135 + d, 0.07, 0.125 + d); c.stroke(); } }
  if (m.has("stubble")) {
    c.fillStyle = "rgba(70,60,70,0.42)";
    for (let i = 0; i < 70; i++) { const a = Math.PI * (0.12 + 0.76 * ((i * 0.618) % 1)), r = 0.255 * (0.72 + 0.22 * ((i * 0.37) % 1)); c.beginPath(); c.arc(Math.cos(a) * r * 0.95, -0.015 - Math.sin(a) * r * 0.92, 0.0045, 0, 7); c.fill(); }
  }
  if (m.has("scar")) { c.strokeStyle = "rgba(190,90,100,0.8)"; c.lineWidth = 0.006; c.beginPath(); c.moveTo(-ex - 0.03, 0.08); c.lineTo(-ex + 0.02, -0.06); c.stroke(); }
  if (m.has("nose")) { c.strokeStyle = OUT; c.lineWidth = 0.009; c.beginPath(); c.moveTo(-0.012, -0.02); c.quadraticCurveTo(0.04, -0.06, 0, -0.075); c.stroke(); }
  if (m.has("sideburns")) { c.fillStyle = hair; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 0.247, 0.065); c.lineTo(s * 0.204, 0.065); c.lineTo(s * 0.219, -0.075); c.lineTo(s * 0.25, -0.045); c.closePath(); c.fill(); } }
  c.restore();
}

/** a drop of sweat at the temple (old coordinates: y up, origin on the eye line) */
function sweat(c: Ctx, a: number) {
  c.save(); c.globalAlpha = a;
  const sx = 0.209, sy = 0.105 - (1 - a) * 0.02;
  c.beginPath(); c.moveTo(sx, sy + 0.07);
  c.bezierCurveTo(sx + 0.04, sy + 0.01, sx + 0.035, sy - 0.03, sx, sy - 0.03);
  c.bezierCurveTo(sx - 0.035, sy - 0.03, sx - 0.04, sy + 0.01, sx, sy + 0.07);
  sf(c, "#7fc6ef", 0.011);
  c.restore();
}
/** laughing tears: drops spring from the outer eye corners and arc away, with a wet streak down each cheek */
function tears(c: Ctx, t: number, ex: number) {
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const k = (t * 2.4 + i / 3 + (s > 0 ? 0.17 : 0)) % 1;
    const x = s * (ex + 0.05 + 0.2 * k), y = 0.1 * k - 0.32 * k * k, r = 0.024 * (1 - 0.35 * k);
    c.beginPath(); c.moveTo(x, y + r * 1.9);
    c.bezierCurveTo(x + r * 1.2, y + r * 0.2, x + r, y - r, x, y - r);
    c.bezierCurveTo(x - r, y - r, x - r * 1.2, y + r * 0.2, x, y + r * 1.9);
    sf(c, "#8fd2f7", 0.009);
  }
  c.strokeStyle = "rgba(120,200,245,0.7)"; c.lineWidth = 0.014;
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * (ex + 0.04), -0.01); c.quadraticCurveTo(s * (ex + 0.07), -0.06, s * (ex + 0.06), -0.1); c.stroke(); }
}

/** installed as the kit's face drawer: only faces that carry `old` get the old features */
export const hybridDrawer = (f: Face, dx: number, dy: number, comp: number) => (f.old ? drawOldFace(f, dx, dy, comp) : null);
