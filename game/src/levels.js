// levels.js — the twelve depths, four layer themes, and each layer's rule identity.
// Data only: maze-gen.js consumes LEVELS, render.js consumes THEMES, and the rule
// numbers (light bonus, flask value, oil drain) are read by player/hud at runtime.

export const THEMES = [
  {
    name: 'Mossdeep', numeral: 'I', rule: 'Lantern Bloom',
    ruleText: 'Lantern light reaches farther here',
    wall: '#2E4A3A', wallTop: '#4A7A5C', wallEdge: '#7FB069',
    floorA: '#1C2B22', floorB: '#223528', accent: '#9BC53D', fog: '#06110B',
    lightBonus: 0.6, flaskOil: 14, dashOil: 0.4, oilDrain: 1.0, emberOil: 3,
    crystalLight: 0,
  },
  {
    name: 'Amberworks', numeral: 'II', rule: 'Rich Amber',
    ruleText: 'Oil flasks give +18s, dashing costs half',
    wall: '#5C3A21', wallTop: '#8A5A2B', wallEdge: '#D9A441',
    floorA: '#2E1F14', floorB: '#38271A', accent: '#FFB627', fog: '#140B04',
    lightBonus: 0, flaskOil: 18, dashOil: 0.2, oilDrain: 1.0, emberOil: 3,
    crystalLight: 0,
  },
  {
    name: 'Crystalvault', numeral: 'III', rule: 'Resonance',
    ruleText: 'Crystals widen your lantern light',
    wall: '#453064', wallTop: '#6B4396', wallEdge: '#9D6BFF',
    floorA: '#1D1430', floorB: '#251A3D', accent: '#E563C8', fog: '#0B0618',
    lightBonus: 0, flaskOil: 14, dashOil: 0.4, oilDrain: 1.0, emberOil: 3,
    crystalLight: 1.5,
  },
  {
    name: 'Embercore', numeral: 'IV', rule: 'Heat',
    ruleText: 'Oil burns 25% faster, embers give +5s',
    wall: '#4A2C22', wallTop: '#8A4630', wallEdge: '#FF6B35',
    floorA: '#1F1210', floorB: '#291815', accent: '#FF4D1C', fog: '#120605',
    lightBonus: 0, flaskOil: 14, dashOil: 0.4, oilDrain: 1.25, emberOil: 5,
    crystalLight: 0,
  },
];

// cols/rows are tile dimensions (odd). keys = key+gate pairs, sentries = fog wraiths,
// portals = portal pairs, flasks = oil flasks. Seeds are fixed so every depth is the
// same hand-checked layout for every player; generation still validates and retries.
export const LEVELS = [
  { cols: 15, rows: 11, loops: 0.08, keys: 0, sentries: 0, portals: 0, flasks: 1, seed: 120101 },
  { cols: 17, rows: 13, loops: 0.10, keys: 0, sentries: 0, portals: 0, flasks: 1, seed: 120202 },
  { cols: 19, rows: 13, loops: 0.12, keys: 1, sentries: 0, portals: 0, flasks: 1, seed: 120303 },
  { cols: 19, rows: 15, loops: 0.12, keys: 1, sentries: 1, portals: 0, flasks: 2, seed: 120404 },
  { cols: 21, rows: 15, loops: 0.14, keys: 1, sentries: 1, portals: 0, flasks: 2, seed: 120505 },
  { cols: 23, rows: 15, loops: 0.15, keys: 2, sentries: 2, portals: 1, flasks: 2, seed: 120606 },
  { cols: 23, rows: 17, loops: 0.16, keys: 1, sentries: 2, portals: 1, flasks: 2, seed: 120707 },
  { cols: 25, rows: 17, loops: 0.18, keys: 2, sentries: 2, portals: 1, flasks: 2, seed: 120808 },
  { cols: 25, rows: 19, loops: 0.20, keys: 2, sentries: 3, portals: 1, flasks: 3, seed: 120909 },
  { cols: 27, rows: 19, loops: 0.20, keys: 2, sentries: 3, portals: 2, flasks: 3, seed: 121010 },
  { cols: 29, rows: 21, loops: 0.22, keys: 3, sentries: 3, portals: 2, flasks: 3, seed: 121111 },
  { cols: 31, rows: 21, loops: 0.25, keys: 3, sentries: 4, portals: 2, flasks: 3, seed: 121212 },
];

export function layerOfLevel(levelIndex) {
  return Math.floor(levelIndex / 3);
}

export function themeForLevel(levelIndex) {
  return THEMES[layerOfLevel(levelIndex)];
}

// Endless / Daily depths grow from 19x15, alternating width and depth, capped so the
// whole maze always fits the viewport at a readable tile size.
export function endlessSpec(depth, seed) {
  const grow = Math.min(depth - 1, 12);
  const cols = Math.min(19 + Math.ceil(grow / 2) * 2, 37);
  const rows = Math.min(15 + Math.floor(grow / 2) * 2, 27);
  return {
    cols, rows,
    loops: Math.min(0.12 + depth * 0.01, 0.26),
    keys: depth >= 3 ? Math.min(1 + Math.floor(depth / 4), 3) : 0,
    sentries: Math.min(Math.floor((depth + 1) / 2), 6),
    portals: depth >= 4 ? 1 : 0,
    flasks: 2 + (depth >= 6 ? 1 : 0),
    seed,
    layer: Math.min(Math.floor((depth - 1) / 3), 3),
  };
}

// Par time and lamp-oil budget, the economy every HUD number is derived from.
// par = solution length at a brisk 4.2 cells/s + 8s detour per key.
export function parAndOil(solutionLength, keyCount) {
  const par = Math.round(solutionLength / 4.2 + keyCount * 8);
  const oilBudget = Math.round(par * 1.6 + 20);
  return { par, oilBudget };
}

export function starsForRun(time, par, embers) {
  let stars = 1;
  if (time <= par) stars = 2;
  if (embers >= 3 && time <= par * 1.35) stars = 3;
  return stars;
}
