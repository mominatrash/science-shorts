// ep35 · THE CAST, data only, drawn with the cartoon kit's characters (references/character_sheet.md):
// 2-4 big saturated shapes per character, readable by the hair or the hat and one or two garments.
// Tilly Smith (10), her sister Holly (7), their mum Penny and dad Colin, on holiday in Phuket; the hotel guard; the beach crowd.
import type {Style3} from '../../kit34/character/build';
import type {Face} from '../../kit34/character/skeleton';

const SKIN = '#FFF3E3';
const BASE = {stripeA: '#E54826', stripeB: '#F9F0E7', bandana: '#E13525', dots: '#FBEDE6', skin: SKIN, skinShade: [0.82, 0.78, 0.94] as [number, number, number]};
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Tilly: honey-blonde ponytail with a pink band, a coral summer top: the one colour the eye follows all episode */
export const TILLY: Style3 = {...BASE, seed: 351, width: 0.92,
  clothes: [{t: 'plain', color: '#FF6F4E'}, {t: 'band', s0: 0.0, s1: 0.07, color: '#FFE9DC'}],
  hat: null, hair: {color: '#C98F4E', theta: 0.95, tufts: 2}, ponytail: {color: '#C98F4E', band: '#FF4F9A', az: Math.PI, length: 0.5}};
/** Holly: short fair bob, a yellow tee */
export const HOLLY: Style3 = {...BASE, seed: 352, width: 0.9,
  clothes: [{t: 'plain', color: '#FFC83D'}], hat: null, hair: {color: '#D9AE6A', theta: 1.15, tufts: 3}};
/** Mum: a sea-green sundress and a straw hat */
export const MUM: Style3 = {...BASE, seed: 353, width: 0.98,
  clothes: [{t: 'plain', color: '#2FB39A'}, {t: 'band', s0: 0.55, s1: 0.6, color: '#F5F0E4'}],
  hat: {t: 'straw', color: '#EBCB7A', band: '#2FB39A'}, hair: {color: '#9A6A3C', theta: 1.2}};
/** Dad: an open blue holiday shirt over a white tee */
export const DAD: Style3 = {...BASE, seed: 354, width: 1.08,
  clothes: [{t: 'plain', color: '#3D7FD6'}, {t: 'open', s0: 0.0, s1: 1.28, a0: 0.16, a1: 0.26, inner: '#F4F1EA'}],
  hat: null, hair: {color: '#6B4A2A', theta: 0.7},
  // Momin, Dec 15: the dad and the teacher wear our own Mizwala faces
  oldFace: {marks: ['stubble', 'sideburns'], stache: 'chevron', stacheCol: '#5a3d22', glasses: false}} as Style3;
/** the hotel guard: a white uniform shirt with navy epaulettes and pocket, a navy peaked cap (hat given on the actor), our Mizwala face */
export const GUARD: Style3 = {...BASE, seed: 361, width: 1.06,
  clothes: [{t: 'plain', color: '#F3F1EA'}, {t: 'band', s0: 0.0, s1: 0.06, color: '#1F2F55'}, {t: 'buttons', ang: 0.0, s0: 0.15, s1: 0.85, n: 4, r: 0.028, color: '#1F2F55'}],
  hat: null, hair: {color: '#4A3A2E', theta: 0.42},
  oldFace: {marks: ['nose', 'sideburns'], stache: 'handlebar', stacheCol: '#1E1A17', glasses: false}} as Style3;
const TEES = ['#F2B33D', '#3BB59A', '#2F6FD0', '#E2483D', '#8A62D0', '#F4F2EE', '#5E9A3C', '#F07AA0', '#F58A2E'];
const HAIR = ['#3B2A26', '#6B4A2A', '#2A1F1C', '#A8622C', '#D9B46A', '#1D1718'];
export const crowd35 = (i: number): Style3 => ({...BASE, seed: 400 + i, width: 0.94 + hsh(i * 9) * 0.16,
  clothes: [{t: 'plain', color: TEES[(i * 7) % TEES.length]}], hat: hsh(i * 5) < 0.2 ? {t: 'straw', color: '#E9C46A', band: TEES[i % TEES.length]} : null,
  hair: {color: HAIR[(i * 3) % HAIR.length], theta: 0.85 + hsh(i * 5) * 0.25}, mark: i % 7 === 3 ? {t: 'mustache'} : undefined});

/** preview switch (stills only, off in the episode): the Mizwala child face on Tilly and Holly, our oval eyes with the shine, freckles and blush, no mustache */
export const KID_FACE = {on: false};
export const KIDF = {marks: ['freckles', 'blush'], glasses: false};
export const kidStyle = <T extends Style3>(s: T): T => (KID_FACE.on ? ({...s, oldFace: KIDF} as T) : s);

export const F = {
  calm: {eyes: 'moon', lid: 0.45, mouth: 'line'} as Face,
  smile: {eyes: 'moon', lid: 0.42, mouth: 'smile'} as Face,
  happy: {eyes: 'arc', mouth: 'smile'} as Face,
  curious: {eyes: 'moon', lid: 0.78, mouth: 'smirk', brows: {ang: 0.12, height: 0.04}} as Face,
  // Momin, Dec 15: the crooked ~ mouth on her shock at the foam looked bad: the skill's scared face, "O O" with a small round whistle mouth
  worried: {eyes: 'O', mouth: 'o', mouthOpen: 0.8, mouthScale: 1, brows: {ang: 0.26, height: 0.06}} as Face,
  scared: {eyes: 'O', mouth: 'o', mouthOpen: 1, brows: {ang: 0.32, height: 0.08}} as Face,
  stern: {eyes: 'moon', lid: 0.55, mouth: 'line', brows: {ang: -0.16, height: 0}} as Face,
};

/** the classroom in England, two weeks before (Momin's script: a geography lesson). Navy V-neck jumpers over white shirts. */
const JUMPER = (c: string) => [{t: 'plain', color: c}, {t: 'open', s0: 0.92, s1: 1.28, a0: 0.0, a1: 0.24, inner: '#F6F4EE'}, {t: 'band', s0: 0.0, s1: 0.06, color: '#22305A'}] as Style3['clothes'];
/** Tilly at school: the same honey ponytail and pink band, so she reads at once */
export const TILLY_SCHOOL: Style3 = {...TILLY, clothes: JUMPER('#2B3C78')};
export const pupil35 = (i: number): Style3 => ({...BASE, seed: 500 + i, width: 0.9 + hsh(i * 13) * 0.12, clothes: JUMPER(i % 4 === 1 ? '#25356C' : '#2B3C78'), hat: null,
  hair: {color: HAIR[(i * 5 + 1) % HAIR.length], theta: 0.8 + hsh(i * 7) * 0.45, tufts: 1 + (i % 3)},
  ...(i % 3 === 0 ? {ponytail: {color: HAIR[(i * 5 + 1) % HAIR.length], band: TEES[i % TEES.length], az: Math.PI, length: 0.35 + 0.2 * hsh(i)}} : {})});
/** the geography teacher (Andrew Kearney): a brown cardigan open over a pale blue shirt */
export const TEACHER: Style3 = {...BASE, seed: 360, width: 1.04,
  clothes: [{t: 'plain', color: '#8C5E3C'}, {t: 'open', s0: 0.0, s1: 1.28, a0: 0.12, a1: 0.24, inner: '#BFD8F2'}, {t: 'buttons', ang: 0.2, s0: 0.15, s1: 0.85, n: 4, r: 0.03, color: '#5A3A22'}],
  hat: null, hair: {color: '#4A3526', theta: 0.72}, mark: {t: 'mustache'},
  oldFace: {marks: ['bigbrows', 'bags'], stache: 'walrus', stacheCol: '#4A3526', glasses: true}} as Style3;
