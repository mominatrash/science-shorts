/**
 * One long take: down the street, past the approved still's own view, to the policeman, to the driver on the horn,
 * then from face to face. Each key: [seconds, where the camera stands, what it looks at, field of view, roll].
 */
export const KEYS = [
  [0.0, [2.45, 2.35, 33.4], [-0.45, 1.45, 24.5], 58, -5.0], // down from above the street
  [0.95, [1.35, 1.62, 30.6], [-0.1, 1.14, 25], 62, -1.5], // the still's own view, passed on the move
  [1.62, [-0.84, 1.42, 27.62], [-1.4, 1.36, 25.8], 50, 2.5], // the policeman's face
  [2.62, [-0.7, 1.4, 27.28], [-1.34, 1.37, 25.8], 47, 1.0], // creeping in while he enjoys it
  [3.18, [1.02, 1.56, 26.55], [0.6, 1.27, 24.67], 50, -3.0], // over the bonnet to the driver
  [3.96, [0.92, 1.5, 26.22], [0.62, 1.27, 24.67], 46, -1.0], // closer, closer
  [4.46, [1.45, 1.8, 30.7], [-0.05, 1.42, 25], 63, 4.0], // the horn throws the camera back
  [4.74, [1.38, 1.72, 30.4], [-0.02, 1.28, 25], 62, 2.0],
  [5.22, [1.42, 1.5, 24.75], [1.74, 1.38, 22.66], 50, -2.5], // crash into the merchant
  [5.64, [1.44, 1.47, 24.42], [1.74, 1.39, 22.66], 47, -0.5],
  [5.86, [0.78, 2.18, 25.25], [0.25, 1.42, 23], 52, 3.0], // over the driver's head
  [6.1, [-0.62, 1.72, 26.05], [-1.16, 1.46, 23.3], 49, 2.5], // the florist and the fisherman
  [6.52, [-0.7, 1.66, 25.78], [-1.17, 1.47, 23.3], 46, 1.0],
  [6.96, [-0.8, 1.42, 27.45], [-1.42, 1.37, 25.8], 49, -2.5], // the policeman pushes his cap up
  [7.42, [-0.74, 1.4, 27.25], [-1.38, 1.38, 25.8], 47, -1.0],
  [8.0, [1.22, 1.58, 28.1], [0.38, 1.18, 24.7], 56, 1.5], // and the driver bites his bread
  [8.4, [1.16, 1.54, 27.6], [0.42, 1.18, 24.7], 55, 0.8],
];
/** bangs that shake the picture: the horn */
export const KICKS = [4.02];
