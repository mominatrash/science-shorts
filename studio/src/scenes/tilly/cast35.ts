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
  hat: null, hair: {color: '#6B4A2A', theta: 0.7}};
const TEES = ['#F2B33D', '#3BB59A', '#2F6FD0', '#E2483D', '#8A62D0', '#F4F2EE', '#5E9A3C', '#F07AA0', '#F58A2E'];
const HAIR = ['#3B2A26', '#6B4A2A', '#2A1F1C', '#A8622C', '#D9B46A', '#1D1718'];
export const crowd35 = (i: number): Style3 => ({...BASE, seed: 400 + i, width: 0.94 + hsh(i * 9) * 0.16,
  clothes: [{t: 'plain', color: TEES[(i * 7) % TEES.length]}], hat: hsh(i * 5) < 0.2 ? {t: 'straw', color: '#E9C46A', band: TEES[i % TEES.length]} : null,
  hair: {color: HAIR[(i * 3) % HAIR.length], theta: 0.85 + hsh(i * 5) * 0.25}, mark: i % 7 === 3 ? {t: 'mustache'} : undefined});

export const F = {
  calm: {eyes: 'moon', lid: 0.45, mouth: 'line'} as Face,
  smile: {eyes: 'moon', lid: 0.42, mouth: 'smile'} as Face,
  happy: {eyes: 'arc', mouth: 'smile'} as Face,
  curious: {eyes: 'moon', lid: 0.3, mouth: 'smirk', brows: {ang: 0.12, height: 0.04}} as Face,
  worried: {eyes: 'O', mouth: 'wavy', brows: {ang: 0.26, height: 0.05}} as Face,
  scared: {eyes: 'O', mouth: 'o', mouthOpen: 1, brows: {ang: 0.32, height: 0.08}} as Face,
  stern: {eyes: 'moon', lid: 0.55, mouth: 'line', brows: {ang: -0.16, height: 0}} as Face,
};
