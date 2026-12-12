// save.js — progress and settings persistence, fully failure-proof.
// Hosted iframes may throw on localStorage access; every read/write is wrapped and
// falls back to in-memory defaults so storage can never block the game.

const PROGRESS_KEY = 'emberdeep-progress-v1';
const SETTINGS_KEY = 'emberdeep-settings-v1';

export function defaultProgress() {
  return {
    unlocked: 1,               // highest descent depth available (1..12)
    stars: new Array(12).fill(0),
    best: new Array(12).fill(0), // best clear time in seconds, 0 = none
    endlessBest: 0,
    dailyBest: {},
  };
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return defaultProgress();
    const parsed = JSON.parse(raw);
    const base = defaultProgress();
    if (typeof parsed.unlocked === 'number') base.unlocked = Math.min(12, Math.max(1, parsed.unlocked));
    if (Array.isArray(parsed.stars)) {
      for (let i = 0; i < 12; i++) base.stars[i] = Math.min(3, Math.max(0, parsed.stars[i] | 0));
    }
    if (Array.isArray(parsed.best)) {
      for (let i = 0; i < 12; i++) base.best[i] = typeof parsed.best[i] === 'number' ? parsed.best[i] : 0;
    }
    if (typeof parsed.endlessBest === 'number') base.endlessBest = parsed.endlessBest;
    if (parsed.dailyBest && typeof parsed.dailyBest === 'object') base.dailyBest = parsed.dailyBest;
    return base;
  } catch {
    return defaultProgress();
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Sandboxed storage: progress lives for this session only.
  }
}

export function defaultSettings() {
  return { muted: false, reducedMotion: false, reducedFlash: false };
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings();
    const parsed = JSON.parse(raw);
    return {
      muted: !!parsed.muted,
      reducedMotion: !!parsed.reducedMotion,
      reducedFlash: !!parsed.reducedFlash,
    };
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore: settings simply will not persist.
  }
}

export function totalStars(progress) {
  return progress.stars.reduce((sum, s) => sum + s, 0);
}

export function depthsCleared(progress) {
  return progress.stars.filter((s) => s > 0).length;
}
