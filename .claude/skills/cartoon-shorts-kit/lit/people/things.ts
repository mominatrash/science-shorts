/** Things people hold: drawn round the hand, x along the direction the thing points. */
import { brush, C2, INK, lg, shape } from './draw';

/** a loaf of bread with a bite out of it */
export const bread = (c: C2) => {
  const P = () => {
    c.moveTo(-0.16, -0.15);
    c.bezierCurveTo(0.05, -0.25, 0.4, -0.25, 0.62, -0.18);
    c.quadraticCurveTo(0.6, -0.09, 0.52, -0.08);
    c.quadraticCurveTo(0.55, 0.0, 0.47, 0.03);
    c.quadraticCurveTo(0.52, 0.12, 0.46, 0.17);
    c.bezierCurveTo(0.4, 0.23, 0.05, 0.23, -0.16, 0.15);
    c.bezierCurveTo(-0.24, 0.08, -0.24, -0.08, -0.16, -0.15);
  };
  shape(
    c,
    P,
    lg(c, 0, -0.24, 0, 0.22, [
      [0, '#f6c472'],
      [0.35, '#e39a3f'],
      [1, '#a65a1c'],
    ]),
    0.046,
  );
  c.save();
  c.beginPath();
  P();
  c.closePath();
  c.clip();
  for (const x of [0.03, 0.2, 0.37])
    shape(
      c,
      () => {
        c.moveTo(x - 0.03, -0.16);
        c.quadraticCurveTo(x + 0.09, -0.04, x + 0.09, 0.13);
        c.quadraticCurveTo(x, -0.02, x - 0.03, -0.16);
      },
      '#ffe3a6',
      0.014,
      '#a65a1c',
    );
  brush(c, [-0.1, -0.13], [0.2, -0.2], [0.5, -0.16], 0.024, 'rgba(255,248,220,0.7)', 0.2);
  shape(
    c,
    () => {
      c.moveTo(0.63, -0.3);
      c.quadraticCurveTo(0.6, -0.09, 0.52, -0.08);
      c.quadraticCurveTo(0.55, 0.0, 0.47, 0.03);
      c.quadraticCurveTo(0.52, 0.12, 0.46, 0.17);
      c.lineTo(0.42, 0.2);
      c.quadraticCurveTo(0.42, 0.0, 0.5, -0.24);
    },
    '#fff0c8',
    0,
  );
  c.restore();
  c.beginPath();
  P();
  c.closePath();
  c.lineWidth = 0.046;
  c.strokeStyle = INK;
  c.stroke();
};
