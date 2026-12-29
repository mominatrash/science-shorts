/** Where things of the harbour stand, for the set and for the acting. Metres; the street comes down along -z, the sea begins at QUAY. */
export const LEVEL = -1.25,
  QUAY = 14,
  /** the pier: x from, x to, its end */
  PIER = [-3.5, -0.95, 27.2];
/** at: [x, y, z, rx, ry, rz] of a boat's middle at the water line, moored */
export const BOATS = [
  { ride: 'mizwala', at: [1.12, LEVEL, 20.6, 0, 0, 0], name: true, seed: 3 },
  { ride: 'green', at: [-8.3, LEVEL, 20.6, 0, 0.05, 0], hull: '#2f6b55', band: '#f0c64a', house: '#f1ead9', seed: 5 },
  // the rest of the fleet, tied up because of the storm: copies of the two above
  ...[[-17.5, 0.04], [-26, -0.05], [-34, 0.03], [18.4, 0.05], [27, -0.04], [35.5, 0.03]].map(([x, ry], i) => ({ ride: 'fleet' + i, at: [x, LEVEL, 21.3 + (i % 3) * 0.8, 0, ry, 0], ...(i % 3 === 1 ? { model: 'fishboat', deep: 0.72, tint: i > 2 ? { MainColor: '#8fb8d8' } : undefined } : { like: i % 2 ? 'red' : 'green' }) })),
  // two that lie at anchor outside the moles, larger, and stay
  { ride: 'big0', at: [-36, LEVEL, 94, 0, 0.6, 0], model: 'trawler', deep: 2.6, size: 0.95 },
  { ride: 'big1', at: [42, LEVEL, 96, 0, -0.8, 0], model: 'trawler', deep: 2.6, size: 0.88, tint: '#ffd9a8' },
  { ride: 'red', at: [9.6, LEVEL, 21.8, 0, -0.06, 0], hull: '#a8382c', band: '#f3ead8', house: '#dfe8ea', seed: 9 },
];
/** Eldfell, the new volcano, on the foot of the old one: its middle, the height of its rim (above the sea), how wide it spreads, its crater */
export const CONE = { x: 165, z: -190, rim: 56, wide: 84, crater: 13 };
/** where its plume comes out of the crater */
export const VENT = [CONE.x, CONE.rim - 9, CONE.z];
