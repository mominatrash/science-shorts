/** Pieces of clothing, drawn in figure units: y = 0 is the hip, y = -1.12 the neck, x from -0.42 to 0.42. */
import { brush, C2, line, lg, P2, rg, shape } from './draw';

export const curved = (c: C2, y: number, h: number, col: string, W = 0.9, sag = 0.06) => {
  c.beginPath();
  c.moveTo(-W, y);
  c.quadraticCurveTo(0, y + sag * 2, W, y);
  c.lineTo(W, y + h);
  c.quadraticCurveTo(0, y + h + sag * 2, -W, y + h);
  c.closePath();
  c.fillStyle = col;
  c.fill();
};
export const button = (c: C2, x: number, y: number, r: number, col: string) => {
  shape(
    c,
    () => c.arc(x, y, r, 0, 7),
    rg(c, x - r * 0.3, y - r * 0.4, 0, r * 1.2, [
      [0, '#fff6d0'],
      [0.45, col],
      [1, col],
    ]),
    0.018,
  );
};
export const star = (c: C2, x: number, y: number, r: number, col: string) =>
  shape(
    c,
    () => {
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5,
          q = i % 2 ? r * 0.45 : r;
        c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
    },
    col,
    0.024,
  );
export const stitch = (c: C2, pts: P2[], col: string) => {
  c.save();
  c.setLineDash([0.035, 0.028]);
  line(c, pts, 0.012, col);
  c.restore();
};
/** denim overalls over a coloured shirt */
export const overalls =
  (shirt: string, shirtD: string, den: string, denL: string, W = 0.84, H = 1.12) =>
  (c: C2) => {
    c.fillStyle = shirt;
    c.fillRect(-1, -2, 2, 3);
    for (let i = 0; i < 6; i++) curved(c, -H - 0.02 + i * 0.19, 0.09, shirtD);
    shape(
      c,
      () => {
        c.moveTo(-1, -0.46);
        c.quadraticCurveTo(-0.3, -0.42, -0.27, -0.5);
        c.lineTo(-0.25, -0.78);
        c.quadraticCurveTo(0, -0.74, 0.25, -0.78);
        c.lineTo(0.27, -0.5);
        c.quadraticCurveTo(0.3, -0.42, 1, -0.46);
        c.lineTo(1, 0.3);
        c.lineTo(-1, 0.3);
      },
      lg(c, -W / 2, 0, W / 2, 0, [
        [0, denL],
        [0.55, den],
        [1, den],
      ]),
      0.034,
    );
    for (const s of [-1, 1]) {
      shape(
        c,
        () => {
          c.moveTo(s * 0.25, -0.75);
          c.lineTo(s * 0.17, -0.76);
          c.quadraticCurveTo(s * 0.17, -1.0, s * 0.24, -1.2);
          c.lineTo(s * 0.34, -1.2);
          c.quadraticCurveTo(s * 0.26, -1.0, s * 0.25, -0.75);
        },
        denL,
        0.03,
      );
      button(c, s * 0.2, -0.735, 0.034, '#f2b92e');
    }
    shape(
      c,
      () => {
        c.moveTo(-0.13, -0.66);
        c.lineTo(0.13, -0.66);
        c.lineTo(0.12, -0.44);
        c.quadraticCurveTo(0, -0.39, -0.12, -0.44);
      },
      denL,
      0.022,
    );
    stitch(
      c,
      [
        [-0.1, -0.625],
        [0.1, -0.625],
      ],
      '#ffe2a0',
    );
    stitch(
      c,
      [
        [-0.4, -0.36],
        [0, -0.32],
        [0.4, -0.36],
      ],
      '#ffe2a0',
    );
    brush(c, [0.0, -0.3], [0.01, -0.15], [0.0, 0.0], 0.016, 'rgba(20,20,60,0.6)', 0.4);
  };
export const skirt = (hi: string, col: string, dk: string) => (c: C2) => {
  shape(
    c,
    () => {
      c.moveTo(-0.34, -0.2);
      c.lineTo(0.34, -0.2);
      c.bezierCurveTo(0.46, 0.3, 0.56, 0.8, 0.62, 1.16);
      c.quadraticCurveTo(0, 1.3, -0.62, 1.16);
      c.bezierCurveTo(-0.56, 0.8, -0.46, 0.3, -0.34, -0.2);
    },
    lg(c, -0.6, 0, 0.6, 0, [
      [0, col],
      [0.3, hi],
      [1, dk],
    ]),
    0.055,
  );
  for (const x of [-0.3, 0, 0.3]) brush(c, [x * 0.6, 0.02], [x * 1.1, 0.6], [x * 1.4, 1.15], 0.022, dk, 0.3);
};
