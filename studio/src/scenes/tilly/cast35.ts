// ep35 · THE CAST, data only, drawn with the cartoon kit's characters (references/character_sheet.md):
// 2-4 big saturated shapes per character, readable by the hair or the hat and one or two garments.
// Tilly Smith (10), her sister Holly (7), their mum Penny and dad Colin, on holiday in Phuket; the hotel guard; the beach crowd.
import type {Style3} from '../../kit34/character/build';
import type {Face} from '../../kit34/character/skeleton';
import {OLDFACE} from '../bridge/oldface34';
import {HEAD33} from '../../kit34/character/build';
import {drawHead33, D_PER_M, type Head33} from './head33';
// Momin, Dec 17 00:57: «استخدم الرؤوس اللي كانت في حلقة السيارة، الرأس كامل ... وخلي الجسم والرجلين والمشي كله على زي ما هو»:
// every head is now the car episode's whole head (outline, hair, hat, face) on the same kit body, legs and walk
HEAD33.draw = (f, h, k, b, d) => drawHead33(f, h as Head33, k, b, d); HEAD33.size = 1.1 * D_PER_M; HEAD33.oy = 0.1 * D_PER_M;
OLDFACE.scale = 1.28; OLDFACE.ep33 = true;   // ep35: the car episode's face proportions and lids

const SKIN = '#FFF3E3';
const BASE = {stripeA: '#E54826', stripeB: '#F9F0E7', bandana: '#E13525', dots: '#FBEDE6', skin: SKIN, skinShade: [0.82, 0.78, 0.94] as [number, number, number]};
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Tilly: honey-blonde ponytail with a pink band, a coral summer top: the one colour the eye follows all episode */
export const TILLY: Style3 = {...BASE, seed: 351, width: 0.92,
  clothes: [{t: 'plain', color: '#FF6F4E'}, {t: 'band', s0: 0.0, s1: 0.07, color: '#FFE9DC'}],
  hat: null, hair: {color: '#C98F4E', theta: 0.95, tufts: 2}, ponytail: {color: '#C98F4E', band: '#FF4F9A', az: Math.PI, length: 0.5},
  // Momin, Dec 16 night: «غير وجه تلي وممكن صغر تمها وشيل الخدود الحمر»: a new face, lashes, a button nose, a few light freckles, a smaller mouth, no red cheeks
  oldFace: {marks: ['lashes', 'button', 'fewfreckles'], mouthK: 0.72, glasses: false},
  head33: {hair33: 'pony', hairCol: '#C98F4E', ponyBand: '#FF4F9A', lashes: true, buttonNose: true, mouthK: 0.6, marks: []} as Head33} as Style3;
/** Holly: short fair bob, a yellow tee */
export const HOLLY: Style3 = {...BASE, seed: 352, width: 0.9,
  clothes: [{t: 'plain', color: '#FFC83D'}], hat: null, hair: {color: '#D9AE6A', theta: 1.15, tufts: 3},
  oldFace: {marks: ['blush'], glasses: false},
  head33: {hair33: 'bob', hairCol: '#D9AE6A', marks: ['freckles']} as Head33} as Style3;
/** Mum: a sea-green sundress and a straw hat */
export const MUM: Style3 = {...BASE, seed: 353, width: 0.98,
  clothes: [{t: 'plain', color: '#2FB39A'}, {t: 'band', s0: 0.55, s1: 0.6, color: '#F5F0E4'}],
  hat: {t: 'straw', color: '#EBCB7A', band: '#2FB39A'}, hair: {color: '#9A6A3C', theta: 1.2},
  oldFace: {marks: ['blush'], glasses: false},
  head33: {hair33: 'long', hairCol: '#9A6A3C', hat: 'boater', hatCol: '#EBCB7A', band: '#2FB39A', lashes: true} as Head33} as Style3;
/** Dad: an open blue holiday shirt over a white tee */
export const DAD: Style3 = {...BASE, seed: 354, width: 1.08,
  clothes: [{t: 'plain', color: '#3D7FD6'}, {t: 'open', s0: 0.0, s1: 1.28, a0: 0.16, a1: 0.26, inner: '#F4F1EA'}],
  hat: null, hair: {color: '#6B4A2A', theta: 0.7},
  // Momin, Dec 15: the dad and the teacher wear our own Mizwala faces
  oldFace: {marks: ['stubble'], stache: 'chevron', stacheCol: '#5a3d22', glasses: false},
  head33: {hair: 'side', hairCol: '#6B4A2A', mustache: '#5a3d22', stache: 'chevron', marks: ['stubble']} as Head33} as Style3;
/** the hotel guard: a white uniform shirt with navy epaulettes and pocket, a navy peaked cap (hat given on the actor), our Mizwala face */
export const GUARD: Style3 = {...BASE, seed: 361, width: 1.06,
  clothes: [{t: 'plain', color: '#F3F1EA'}, {t: 'band', s0: 0.0, s1: 0.06, color: '#1F2F55'}, {t: 'buttons', ang: 0.0, s0: 0.15, s1: 0.85, n: 4, r: 0.028, color: '#1F2F55'}],
  hat: null, hair: {color: '#4A3A2E', theta: 0.42},
  oldFace: {marks: ['nose'], stache: 'handlebar', stacheCol: '#1E1A17', glasses: false},
  head33: {hair: 'side', hairCol: '#4A3A2E', hat: 'cap', hatCol: '#1F2F55', band: '#D9B13A', mustache: '#1E1A17', stache: 'handlebar', marks: ['nose']} as Head33} as Style3;
const TEES = ['#F2B33D', '#3BB59A', '#2F6FD0', '#E2483D', '#8A62D0', '#F4F2EE', '#5E9A3C', '#F07AA0', '#F58A2E'];
const HAIR = ['#3B2A26', '#6B4A2A', '#2A1F1C', '#A8622C', '#D9B46A', '#1D1718'];
export const crowd35 = (i: number): Style3 => ({...BASE, seed: 400 + i, width: 0.94 + hsh(i * 9) * 0.16,
  clothes: [{t: 'plain', color: TEES[(i * 7) % TEES.length]}], hat: hsh(i * 5) < 0.2 ? {t: 'straw', color: '#E9C46A', band: TEES[i % TEES.length]} : null,
  hair: {color: HAIR[(i * 3) % HAIR.length], theta: 0.85 + hsh(i * 5) * 0.25},
  // Momin, Dec 16: our own faces on everybody (no sideburns: Dec 15)
  oldFace: i % 6 === 4 ? {marks: [KID_MARKS[i % 3]], glasses: false}
    : {marks: ADULT_MARKS[(i * 5) % ADULT_MARKS.length], stache: i % 7 === 3 ? STACHES[i % STACHES.length] : undefined, stacheCol: HAIR[(i * 3) % HAIR.length], glasses: i % 9 === 2},
  head33: {hair33: i % 4 === 1 ? 'long' : i % 6 === 4 && i % 2 ? 'pony' : undefined, ponyBand: TEES[i % TEES.length],
    hair: i % 5 === 2 ? 'bald' : i % 3 === 0 ? 'pomp' : 'side', hairCol: HAIR[(i * 3) % HAIR.length],
    ...(hsh(i * 5) < 0.2 ? {hat: 'boater', hatCol: '#E9C46A', band: TEES[i % TEES.length]} : {}),
    marks: i % 6 === 4 ? [KID_MARKS[i % 3]] : ADULT_MARKS[(i * 5) % ADULT_MARKS.length], glasses: i % 9 === 2,
    ...(i % 7 === 3 && i % 4 !== 1 ? {stache: STACHES[i % STACHES.length], mustache: HAIR[(i * 3) % HAIR.length]} : {})} as Head33} as Style3);
const KID_MARKS = ['freckles', 'blush', 'mole'];
const ADULT_MARKS = [[], ['mole'], ['bags'], ['nose'], ['bigbrows'], [], ['stubble'], ['blush']];
const STACHES = ['walrus', 'handlebar', 'bushy', 'chevron', 'pencil'];

/** preview switch (stills only, off in the episode): the Mizwala child face on Tilly and Holly, our oval eyes with the shine, freckles and blush, no mustache */
export const KID_FACE = {on: true};   // Momin, Dec 16: our faces on everybody, the girls too
export const KIDF = {marks: ['freckles', 'blush'], glasses: false};
export const kidStyle = <T extends Style3>(s: T): T => s;   // the girls carry their own face now

// Momin, Dec 16: «بدي نستخدم الوجوه تاعتنا مع تعابيرها كلها»: each face carries our old face's own expression (ox):
// open oval eyes with the shine, half lids, smug lids, ring eyes, closed happy arcs; straight brows that lift or knit; the old mouths with teeth; sweat; tears
// Momin, Dec 16 evening: «روح شوف حلقة السيارات وتستخدم وجوهها وتعابيرها»: the expressions now speak the car episode's (ep33) language:
// half-lidded eyes are the resting look (calm, curious, sure), smug lids with a smirk, closed eyes with a toothy grin for joy,
// ring eyes with an o and sweat for alarm, laughing with closed eyes and tears; brows lift (+) more than they knit.
export const F = {
  calm: {eyes: 'moon', lid: 0.45, mouth: 'line', ox: {eyes: 'lid', mouth: 'line', brow: 0.1}} as Face,
  smile: {eyes: 'moon', lid: 0.42, mouth: 'smile', ox: {eyes: 'lid', mouth: 'smile', brow: 0.3}} as Face,
  happy: {eyes: 'arc', mouth: 'smile', ox: {eyes: 'closed', mouth: 'grin', brow: 0.4}} as Face,
  curious: {eyes: 'moon', lid: 0.78, mouth: 'smirk', brows: {ang: 0.12, height: 0.04}, ox: {eyes: 'lid', mouth: 'smirk', brow: 0.4}} as Face,
  worried: {eyes: 'O', mouth: 'o', mouthOpen: 0.8, mouthScale: 1, brows: {ang: 0.26, height: 0.06}, ox: {eyes: 'open', mouth: 'line', brow: 0.8, sweat: 0.7}} as Face,
  scared: {eyes: 'O', mouth: 'o', mouthOpen: 1, brows: {ang: 0.32, height: 0.08}, ox: {eyes: 'ring', mouth: 'o', brow: 1, sweat: 1}} as Face,
  stern: {eyes: 'moon', lid: 0.55, mouth: 'line', brows: {ang: -0.16, height: 0}, ox: {eyes: 'lid', mouth: 'line', brow: -0.5}} as Face,
  shock: {eyes: 'O', mouth: 'o', mouthOpen: 1, ox: {eyes: 'ring', mouth: 'o', brow: 1, sweat: 0.6}} as Face,
  laugh: {eyes: 'arc', mouth: 'laugh', ox: {eyes: 'closed', mouth: 'laugh', brow: 0.4}} as Face,
  smug: {eyes: 'moon', lid: 0.5, mouth: 'smirk', ox: {eyes: 'smug', mouth: 'smirk', brow: 0.6}} as Face,
  plead: {eyes: 'O', mouth: 'o', ox: {eyes: 'open', mouth: 'line', brow: 1.1, sweat: 1}} as Face,
  sure: {eyes: 'moon', lid: 0.6, mouth: 'line', ox: {eyes: 'lid', mouth: 'line', brow: 0.15}} as Face,
  // Momin, Dec 16 night: at the foam Tilly is uneasy and thinking back to the lesson, not shocked with her mouth wide open
  uneasy: {eyes: 'O', mouth: 'line', brows: {ang: 0.2, height: 0.04}, ox: {eyes: 'open', mouth: 'wobble', brow: 0.75, look: -0.5, sweat: 0.35}} as Face,
  think: {eyes: 'moon', lid: 0.6, mouth: 'line', mouthTilt: 0.12, brows: {ang: 0.2, height: 0.04}, ox: {eyes: 'open', mouth: 'line', brow: 0.45, look: 0.9, sweat: 0.3}} as Face,
  // Momin, Dec 17: while the sea pulls back she studies it («نظرة تحقيق»), not the sure, amused half-lidded smirk
  probe: {eyes: 'O', mouth: 'line', brows: {ang: -0.08, height: 0.02}, ox: {eyes: 'open', mouth: 'line', brow: 0.2, look: 0.25}} as Face,
  watch: {eyes: 'moon', lid: 0.7, mouth: 'line', ox: {eyes: 'down', mouth: 'line', brow: 0.3}} as Face,
};

/** the classroom in England, two weeks before (Momin's script: a geography lesson). Navy V-neck jumpers over white shirts. */
const JUMPER = (c: string) => [{t: 'plain', color: c}, {t: 'open', s0: 0.92, s1: 1.28, a0: 0.0, a1: 0.24, inner: '#F6F4EE'}, {t: 'band', s0: 0.0, s1: 0.06, color: '#22305A'}] as Style3['clothes'];
/** Tilly at school: the same honey ponytail and pink band, so she reads at once */
export const TILLY_SCHOOL: Style3 = {...TILLY, clothes: JUMPER('#2B3C78')};
export const pupil35 = (i: number): Style3 => ({...BASE, seed: 500 + i, width: 0.9 + hsh(i * 13) * 0.12, clothes: JUMPER(i % 4 === 1 ? '#25356C' : '#2B3C78'), hat: null,
  hair: {color: HAIR[(i * 5 + 1) % HAIR.length], theta: 0.8 + hsh(i * 7) * 0.45, tufts: 1 + (i % 3)},
  oldFace: {marks: [KID_MARKS[i % 3]], glasses: i % 5 === 1},
  head33: {hair33: i % 3 === 0 ? 'pony' : undefined, ponyBand: TEES[i % TEES.length], hair: 'side', hairCol: HAIR[(i * 5 + 1) % HAIR.length], marks: [KID_MARKS[i % 3]], glasses: i % 5 === 1} as Head33,
  ...(i % 3 === 0 ? {ponytail: {color: HAIR[(i * 5 + 1) % HAIR.length], band: TEES[i % TEES.length], az: Math.PI, length: 0.35 + 0.2 * hsh(i)}} : {})} as Style3);
/** the geography teacher (Andrew Kearney): a brown cardigan open over a pale blue shirt */
export const TEACHER: Style3 = {...BASE, seed: 360, width: 1.04,
  clothes: [{t: 'plain', color: '#8C5E3C'}, {t: 'open', s0: 0.0, s1: 1.28, a0: 0.12, a1: 0.24, inner: '#BFD8F2'}, {t: 'buttons', ang: 0.2, s0: 0.15, s1: 0.85, n: 4, r: 0.03, color: '#5A3A22'}],
  hat: null, hair: {color: '#4A3526', theta: 0.72}, mark: {t: 'mustache'},
  oldFace: {marks: ['bigbrows', 'bags'], stache: 'walrus', stacheCol: '#4A3526', glasses: true},
  head33: {hair: 'side', hairCol: '#4A3526', glasses: true, mustache: '#4A3526', stache: 'walrus', marks: ['bigbrows', 'bags']} as Head33} as Style3;
