/**
 * لوحات ألوان مقترحة للهوية (تجربة). bg = [مركز، نص، أطراف] للخلفية الشعاعية.
 * rim = لون ضو الحافة الجانبي. acc = ألوان الكلمات بالكابشن (o / c / r).
 */
export type Palette = {name: string; bg: [string, string, string]; fog: string; rim: string; acc: {o: string; c: string; r: string}};

export const PALETTES: Record<string, Palette> = {
  brand: {name: 'الحالية', bg: ['#26364f', '#151f30', '#0a0f18'], fog: '#131c2b', rim: '#5ad1ff', acc: {o: '#ff8a3d', c: '#5ad1ff', r: '#ff4d5e'}},
  espresso: {name: 'قهوة', bg: ['#3d2f27', '#211915', '#0f0b09'], fog: '#1d1612', rim: '#8fd9c4', acc: {o: '#ffb000', c: '#8fe3cc', r: '#ff5a4e'}},
  forest: {name: 'زيتي', bg: ['#26433b', '#132622', '#08120f'], fog: '#122420', rim: '#a8ecc9', acc: {o: '#ffb547', c: '#a8ecc9', r: '#ff6b5b'}},
  plum: {name: 'خمري', bg: ['#432839', '#24141f', '#110a0f'], fog: '#21121c', rim: '#ffb3cf', acc: {o: '#f6b73c', c: '#ffb3cf', r: '#ff5470'}},
  graphite: {name: 'فحمي', bg: ['#3b3936', '#22201e', '#0f0e0d'], fog: '#1e1c1a', rim: '#ffe2a8', acc: {o: '#ffcc33', c: '#5fd4c6', r: '#ff5a5f'}},
};
