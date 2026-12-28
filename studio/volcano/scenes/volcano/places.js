/** Where things of the harbour stand, for the set and for the acting. Metres; the street comes down along -z, the sea begins at QUAY. */
export const LEVEL = -1.25,
  QUAY = 14,
  /** the pier: x from, x to, its end */
  PIER = [-3.5, -0.95, 27.2];
/** at: [x, y, z, rx, ry, rz] of a boat's middle at the water line, moored */
export const BOATS = [
  { ride: 'mizwala', at: [1.12, LEVEL, 20.6, 0, 0, 0], name: true, seed: 3 },
  { ride: 'green', at: [-8.3, LEVEL, 20.6, 0, 0.05, 0], hull: '#2f6b55', band: '#f0c64a', house: '#f1ead9', seed: 5 },
  { ride: 'red', at: [9.6, LEVEL, 21.8, 0, -0.06, 0], hull: '#a8382c', band: '#f3ead8', house: '#dfe8ea', seed: 9 },
];
