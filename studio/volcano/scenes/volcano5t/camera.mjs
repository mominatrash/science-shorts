/**
 * One shot, four phases of about a second each, one flowing into the next: in on his face while the idea comes / round him while he is
 * introduced / fast out for the throw / slowly in again on the black stone and the proud man over it.
 * Said in his own terms: [second, metres before him, metres to his left or right, height, look aside, look height, lens, roll]
 */
const HIM = [61.9, 1.9],
  N = [-0.61, 0.793], // from him to the camera
  R = [0.793, 0.61]; // to the right in the picture
const key = ([t, far, side, high, aside, up, fov, roll]) => [
  t,
  [HIM[0] + N[0] * far + R[0] * side, high, HIM[1] + N[1] * far + R[1] * side],
  [HIM[0] + R[0] * aside, up, HIM[1] + R[1] * aside],
  fov,
  roll,
];
export const KEYS = [
  [0.0, 3.55, -0.2, 1.3, 0.02, 1.2, 52, 0],
  [0.8, 2.62, -0.1, 1.24, 0.03, 1.27, 52, -0.8],
  [1.6, 2.7, 0.42, 1.16, 0.05, 1.2, 52, 0.8],
  [2.25, 4.0, 0.35, 1.02, 0.42, 1.0, 54, 0],
  [3.05, 3.6, 0.1, 0.92, 0.4, 0.98, 54, 0],
  [4.15, 2.75, -0.15, 0.86, 0.24, 1.16, 54, -1],
].map(key);
export const KICKS = [];
export const FEEL = { tension: 0.85, hand: 0, crane: true };
