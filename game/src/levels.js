// levels.js — the twelve depths, four layer themes, and per-layer rule parameters.
export const THEMES = [
  { name: 'Mossdeep', rule: 'Lantern Bloom', ruleText: 'Lantern light reaches farther here',
    wall: '#2E4A3A', wallTop: '#4A7A5C', edge: '#7FB069', floorA: '#1C2B22', floorB: '#223528',
    accent: '#9BC53D', fog: '#06110B', lightBonus: 0.6, oilBonus: 14, dashOil: 0.4, oilDrain: 1, emberOil: 3 },
  { name: 'Amberworks', rule: 'Rich Amber', ruleText: 'Oil flasks are richer, dashing is cheap',
    wall: '#5C3A21', wallTop: '#8A5A2B', edge: '#D9A441', floorA: '#2E1F14', floorB: '#38271A',
    accent: '#FFB627', fog: '#140B04', lightBonus: 0, oilBonus: 18, dashOil: 0.2, oilDrain: 1, emberOil: 3 },
  { name: 'Crystalvault', rule: 'Resonance', ruleText: 'Crystals sing your lantern brighter',
    wall: '#453064', wallTop: '#6B4396', edge: '#9D6BFF', floorA: '#1D1430', floorB: '#251A3D',
    accent: '#E563C8', fog: '#0B0618', lightBonus: 0, oilBonus: 14, dashOil: 0.4, oilDrain: 1, emberOil: 3 },
  { name: 'Embercore', rule: 'Heat', ruleText: 'Oil burns faster, embers burn brighter',
    wall: '#4A2C22', wallTop: '#8A4630', edge: '#FF6B35', floorA: '#1F1210', floorB: '#291815',
    accent: '#FF4D1C', fog: '#120605', lightBonus: 0, oilBonus: 14, dashOil: 0.4, oilDrain: 1.25, emberOil: 5 },
];

export const LEVELS = [
  { seed: 1101, cols: 15, rows: 11, loop: 0.08, keys: 0, sentries: 0, portals: 0, flasks: 1 },
  { seed: 2207, cols: 17, rows: 13, loop: 0.10, keys: 0, sentries: 0, portals: 0, flasks: 1 },
  { seed: 3313, cols: 19, rows: 13, loop: 0.12, keys: 1, sentries: 0, portals: 0, flasks: 1 },
  { seed: 4421, cols: 19, rows: 15, loop: 0.12, keys: 1, sentries: 1, portals: 0, flasks: 2 },
  { seed: 5531, cols: 21, rows: 15, loop: 0.14, keys: 1, sentries: 1, portals: 0, flasks: 2 },
  { seed: 6641, cols: 23, rows: 15, loop: 0.15, keys: 2, sentries: 2, portals: 0, flasks: 2 },
  { seed: 7753, cols: 23, rows: 17, loop: 0.16, keys: 1, sentries: 2, portals: 1, flasks: 2 },
  { seed: 8861, cols: 25, rows: 17, loop: 0.18, keys: 2, sentries: 2, portals: 1, flasks: 2 },
  { seed: 9973, cols: 25, rows: 19, loop: 0.20, keys: 2, sentries: 3, portals: 1, flasks: 3 },
  { seed: 10181, cols: 27, rows: 19, loop: 0.20, keys: 2, sentries: 3, portals: 2, flasks: 3 },
  { seed: 11287, cols: 29, rows: 21, loop: 0.22, keys: 3, sentries: 3, portals: 2, flasks: 3 },
  { seed: 12397, cols: 31, rows: 21, loop: 0.25, keys: 3, sentries: 4, portals: 2, flasks: 3 },
];

export function layerOf(levelIndex) { return Math.min(3, Math.floor(levelIndex / 3)); }
export function themeOf(levelIndex) { return THEMES[layerOf(levelIndex)]; }
export function levelName(levelIndex) {
  const roman = ['I', 'II', 'III', 'IV'][layerOf(levelIndex)];
  return 'DEPTH ' + roman + ' · ' + (levelIndex + 1) + '/12 · ' + themeOf(levelIndex).name;
}
export function endlessSpec(depth, seed) {
  const grow = Math.min(depth - 1, 9);
  return { seed, cols: Math.min(37, 19 + grow * 2), rows: Math.min(27, 15 + Math.floor(grow * 1.34) * 2 - (grow % 2)),
    loop: Math.min(0.26, 0.12 + depth * 0.012), keys: Math.min(3, 1 + Math.floor(depth / 4)),
    sentries: Math.min(6, 1 + Math.floor(depth / 3)), portals: depth >= 3 ? 1 : 0, flasks: 3 };
}
