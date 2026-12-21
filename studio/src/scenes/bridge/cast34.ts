// ep34 · THE CAST, data only, drawn with the cartoon kit's characters (references/character_sheet.md):
// 2-4 big saturated shapes per character, readable by the hat or the hair and one or two garments; at most one mark on the face.
import type {Style3} from '../../kit34/character/build';
import type {Face} from '../../kit34/character/skeleton';
import {blinkAt} from '../../kit34/character/motion';
import type {Hat34} from './hats34';

const SKIN = '#FFF3E3';
const BASE = {stripeA: '#E54826', stripeB: '#F9F0E7', bandana: '#E13525', dots: '#FBEDE6', skin: SKIN, skinShade: [0.82, 0.78, 0.94] as [number, number, number]};
const hsh = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const HAIR_COLS = ['#3B2A26', '#6B4A2A', '#2A1F1C', '#A8622C', '#D9B46A', '#1D1718', '#8A5228'];

// ---- 1831: the soldiers, a red coat with a white belt and brass buttons under a tall black shako ----
export const SOLDIER_HAT: Hat34 = {t: 'shako', color: '#25232C', plate: '#E8B53E', pom: '#F4F1EA'};
export const soldierStyle = (i: number): Style3 => ({
  ...BASE, seed: 11 + i, width: 1.02,
  clothes: [{t: 'plain', color: '#D93A2B'}, {t: 'band', s0: 0.3, s1: 0.42, color: '#F6F1E6'}, {t: 'buttons', ang: 0, s0: 0.52, s1: 0.98, n: 4, r: 0.034, color: '#F2C24A'},
    {t: 'band', s0: 0.0, s1: 0.06, color: '#F6F1E6'}],
  hat: null, hair: {color: HAIR_COLS[i % 4], theta: 0.62},
  mark: i % 3 === 1 ? {t: 'mustache'} : undefined,
});
// ---- 1831: the swing, a kid in a striped shirt and his dad in a vest and a straw hat ----
export const KID_STYLE: Style3 = {...BASE, seed: 61, stripeA: '#F0562B', stripeB: '#FFF2DF', hat: null, hair: {color: '#8A5228', theta: 1.0, tufts: 4}};
export const DAD_STYLE: Style3 = {
  ...BASE, seed: 62, width: 1.08,
  clothes: [{t: 'plain', color: '#7A4628'}, {t: 'open', s0: 0.0, s1: 1.28, a0: 0.14, a1: 0.24, inner: '#EFE6D2'}, {t: 'buttons', ang: 0.42, s0: 0.3, s1: 0.8, n: 3, r: 0.03, color: '#2E1D16'}],
  hat: {t: 'straw', color: '#E9C46A', band: '#7A4628'}, hair: {color: '#6B4A2A', theta: 0.8}, mark: {t: 'mustache'},
};
// ---- today: the London crowd, plain modern clothes in big bright colours ----
const TEES = ['#F2B33D', '#3BB59A', '#2F6FD0', '#E2483D', '#8A62D0', '#F4F2EE', '#5E9A3C', '#F07AA0', '#2E3442', '#F58A2E'];
// a few in the crowd (about one in six) wear an everyday hat: a cap, a knitted hat or a flat cap, in quiet colours of their own
const HAT_COLS = ['#2E3442', '#B23A30', '#3C5B8A', '#6B5A45', '#D9C9A3', '#3F6B4A', '#8A8F96'];
const crowdHat = (i: number): Hat34 | undefined => {
  if (hsh(i * 13 + 2) > 0.17) return undefined;
  const c = HAT_COLS[Math.floor(hsh(i * 17) * HAT_COLS.length)], c2 = HAT_COLS[Math.floor(hsh(i * 23 + 1) * HAT_COLS.length)], k = hsh(i * 29);
  return k < 0.4 ? {t: 'ball', color: c, brim: k < 0.2 ? c2 : c} : k < 0.75 ? {t: 'beanie', color: c, band: c, pom: k < 0.55 ? '#F4F0EA' : undefined} : {t: 'flat', color: k < 0.88 ? '#6B5A45' : '#5A5F66'};
};
export const crowdStyle = (i: number): {style: Style3; hat?: Hat34} => {
  const a = TEES[(i * 7) % TEES.length], b = TEES[(i * 3 + 4) % TEES.length], kind = i % 5;
  const clothes = kind === 1 ? [{t: 'plain' as const, color: b}, {t: 'open' as const, s0: 0.0, s1: 1.28, a0: 0.12, a1: 0.22, inner: a}]
    : kind === 3 ? undefined : [{t: 'plain' as const, color: a}];
  // the hairline a little lower than the kit's default (0.85-1.1 rad): from the high camera over the bridge a high hairline
  // leaves a bare crown that reads as a white disc in the hair
  const hair = {color: HAIR_COLS[(i * 3) % HAIR_COLS.length], theta: 0.85 + hsh(i * 5) * 0.25, tufts: i % 4 === 0 ? 3 : undefined};
  return {
    style: {...BASE, seed: 100 + i, stripeA: a, stripeB: '#F7F0E8', width: 0.94 + hsh(i * 9) * 0.16, clothes, hat: null, hair, mark: i % 9 === 4 ? {t: 'mustache'} : undefined},
    hat: crowdHat(i),
  };
};
// ---- today: the army platoon in olive with helmets, and their officer in a peaked cap ----
export const ARMY_HAT: Hat34 = {t: 'helmet', color: '#5F6A44'};
export const armyStyle = (i: number): Style3 => ({
  ...BASE, seed: 200 + i,
  clothes: [{t: 'plain', color: '#6E7A4E'}, {t: 'band', s0: 0.28, s1: 0.38, color: '#3E3A2A'}, {t: 'buttons', ang: 0.45, s0: 0.62, s1: 0.82, n: 2, r: 0.03, color: '#3E3A2A'}],
  hat: null, hair: {color: HAIR_COLS[i % 3], theta: 0.5}, mark: i % 4 === 2 ? {t: 'mustache'} : undefined,
});
export const OFFICER_HAT: Hat34 = {t: 'peaked', color: '#55603C', band: '#8A2B2B'};
export const OFFICER_STYLE: Style3 = {
  ...BASE, seed: 300, width: 1.06,
  clothes: [{t: 'plain', color: '#5F6A44'}, {t: 'open', s0: 0.0, s1: 1.28, a0: 0.1, a1: 0.2, inner: '#D9D2B8'}, {t: 'buttons', ang: 0.38, s0: 0.3, s1: 0.95, n: 4, r: 0.032, color: '#E2B23E'},
    {t: 'buttons', ang: -0.38, s0: 0.3, s1: 0.95, n: 4, r: 0.032, color: '#E2B23E'}],
  hat: null, hair: {color: '#2A1F1C', theta: 0.5}, mark: {t: 'mustache'},
};

// ---- faces (sheet §6): black half-moon eyes by default ----
export const F = {
  calm: {eyes: 'moon', lid: 0.45, mouth: 'line'} as Face,
  smile: {eyes: 'moon', lid: 0.42, mouth: 'smile'} as Face,
  smirk: {eyes: 'moon', lid: 0.5, mouth: 'smirk'} as Face,
  grin: {eyes: 'arc', mouth: 'laugh', mouthOpen: 0.75, brows: {ang: 0.16, height: 0.04}} as Face,
  happy: {eyes: 'arc', mouth: 'smile'} as Face,
  scared: {eyes: 'O', mouth: 'o', mouthOpen: 1, brows: {ang: 0.32, height: 0.08}} as Face,
  worried: {eyes: 'O', mouth: 'wavy', brows: {ang: 0.26, height: 0.05}} as Face,
  frown: {eyes: 'moon', lid: 0.6, mouth: 'wavy', brows: {ang: -0.22, height: 0}} as Face,
  stern: {eyes: 'moon', lid: 0.55, mouth: 'line', brows: {ang: -0.16, height: 0}} as Face,
};
/** a 4-frame blink every 2.3-4.2 s, each on his own clock, only over open eyes */
export function blinking(face: Face, f: number, seed: number): Face {
  if (face.eyes !== 'moon' && face.eyes !== 'O') return face;
  const per = Math.round(70 + hsh(seed) * 57), off = Math.round(hsh(seed * 3) * per);
  const f0 = Math.floor((f - off) / per) * per + off;
  return {...face, blink: Math.max(face.blink ?? 0, blinkAt(f, [f0]))};
}
