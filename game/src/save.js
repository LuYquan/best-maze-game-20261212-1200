// save.js — progress and settings persistence, tolerant of sandboxed storage.
const SAVE_KEY = 'emberdeep-progress-v1';
const SET_KEY = 'emberdeep-settings-v1';

export function loadProgress() {
  const fallback = { unlocked: 1, stars: {}, best: {}, endlessBest: 0, dailyBest: {} };
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return { ...fallback, ...parsed, stars: parsed.stars || {}, best: parsed.best || {}, dailyBest: parsed.dailyBest || {} };
  } catch { return fallback; }
}

export function saveProgress(progress) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(progress)); } catch { /* sandboxed: play on */ }
}

export function loadSettings() {
  const fallback = { muted: false, reduceMotion: false, reduceFlash: false };
  try {
    const raw = localStorage.getItem(SET_KEY);
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback;
  } catch { return fallback; }
}

export function saveSettings(settings) {
  try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch { /* sandboxed: play on */ }
}

export function recordClear(progress, levelIndex, seconds, embers, par) {
  const stars = 1 + (seconds <= par ? 1 : 0) + (embers >= 3 && seconds <= par * 1.35 ? 1 : 0);
  const prevStars = progress.stars[levelIndex] || 0;
  progress.stars[levelIndex] = Math.max(prevStars, stars);
  const prevBest = progress.best[levelIndex];
  if (prevBest === undefined || seconds < prevBest) progress.best[levelIndex] = Math.round(seconds * 10) / 10;
  progress.unlocked = Math.max(progress.unlocked, Math.min(12, levelIndex + 2));
  saveProgress(progress);
  return stars;
}

export function totalStars(progress) {
  return Object.values(progress.stars).reduce((sum, n) => sum + n, 0);
}
