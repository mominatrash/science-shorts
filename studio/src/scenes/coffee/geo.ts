import * as THREE from 'three';
import data from './mapdata.json';

/**
 * خريطة مرسومة بالإيد (تقريبية) — [lon, lat].
 * القارات بتتداخل ببعض (نفس اللون) والبحار الداخلية بتنرسم فوقها كمي.
 */
export type LL = [number, number];

export const R = 10; // نص قطر الكرة

export const llv = (lat: number, lon: number, r = R) => {
  const phi = ((lon + 180) / 360) * Math.PI * 2, la = (lat * Math.PI) / 180;
  return new THREE.Vector3(-Math.cos(phi) * Math.cos(la) * r, Math.sin(la) * r, Math.sin(phi) * Math.cos(la) * r);
};

/** إطار محلي على سطح الكرة: normal / east / north */
export const frameAt = (lat: number, lon: number) => {
  const n = llv(lat, lon, 1).normalize();
  const north = llv(lat + 0.01, lon, 1).normalize().sub(n).normalize();
  const east = new THREE.Vector3().crossVectors(north, n).normalize();
  return {n, east, north};
};

/* ===== بيانات حقيقية: Natural Earth 1:50m (عبر world-atlas) ===== */
type MapData = {land: number[][][]; countries: Record<string, number[][]>};
const MD = data as unknown as MapData;
const toLL = (f: number[]): LL[] => { const o: LL[] = []; for (let i = 0; i < f.length; i += 2) o.push([f[i], f[i + 1]]); return o; };

/** اليابسة: كل مضلع = [حلقة خارجية، ...ثقوب] */
export const LANDP: LL[][][] = MD.land.map((poly) => poly.map(toLL));
/** بحار داخلية (من البيانات صارت ثقوب باليابسة) */
export const SEAS: LL[][] = [];

export const country = (name: string): LL[][] => {
  const c = MD.countries[name];
  if (!c) throw new Error('no country ' + name);
  return c.map(toLL);
};
export const YEMEN = country('Yemen');
export const ETHIOPIA = country('Ethiopia');
export const ITALY = country('Italy');
export const TURKEY = country('Turkey');
export const UK = country('United Kingdom');
export const FINLAND = country('Finland');
export const BRAZIL = country('Brazil');
/** الدول العربية (كل دولة بحدودها) */
export const ARAB_NAMES = ['Morocco', 'W. Sahara', 'Algeria', 'Tunisia', 'Libya', 'Egypt', 'Sudan', 'Mauritania', 'Saudi Arabia', 'Yemen', 'Oman', 'United Arab Emirates', 'Qatar', 'Bahrain', 'Kuwait', 'Iraq', 'Syria', 'Jordan', 'Lebanon', 'Palestine', 'Djibouti', 'Somalia', 'Somaliland', 'Comoros'];
export const ARAB: LL[][] = ARAB_NAMES.flatMap((n) => country(n));

/* ===== مدن [lat, lon] ===== */
export const CITY = {
  cup: [15.2, 44.6], mokha: [13.32, 43.25], kaffa: [7.6, 36.4], mecca: [21.42, 39.83], cairo: [30.04, 31.24], istanbul: [41.01, 28.98],
  venice: [45.44, 12.33], vienna: [48.21, 16.37], paris: [48.86, 2.35], london: [51.51, -0.13], amsterdam: [52.37, 4.9],
  cayenne: [4.92, -52.31], belem: [-1.46, -48.5], minas: [-18.5, -45.2], helsinki: [60.17, 24.94], finland: [63.2, 26.6],
} as const satisfies Record<string, readonly [number, number]>;
export type CityK = keyof typeof CITY;
export const ll = (k: CityK) => CITY[k] as unknown as [number, number];
