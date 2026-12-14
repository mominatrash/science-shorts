// just enough of a browser for the episode module to load in node (no drawing happens)
const P = () => new Proxy(function () {}, {get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : P()), apply: () => P(), construct: () => P()});
globalThis.document = {createElement: () => ({getContext: () => P(), style: {}}), fonts: {add() {}}};
globalThis.FontFace = class { load() { return Promise.resolve(this); } };
globalThis.requestAnimationFrame = () => 0;
globalThis.Image = class {};
process.on('unhandledRejection', () => {});
require(process.argv[2]);
