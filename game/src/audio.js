// audio.js — fully synthesized WebAudio: cave ambience, pickups, gates, sentries,
// and a slow plucked-string music loop whose mode shifts with each depth layer.
// No audio assets; everything is oscillators, filtered noise and envelopes.
// The context starts on first user interaction and M toggles mute.

let ctx = null;
let master = null;
let muted = false;
let ambienceNodes = null;
let musicTimer = null;
let musicStep = 0;
let currentLayer = 0;
let emberChain = 0;
let emberChainAt = 0;

const LAYER_SCALES = [
  [261.6, 293.7, 329.6, 392.0, 440.0, 523.3],   // I major pentatonic
  [220.0, 261.6, 293.7, 349.2, 392.0, 440.0],   // II minor
  [261.6, 293.7, 329.6, 370.0, 415.3, 466.2],   // III whole-tone sparkle
  [110.0, 130.8, 164.8, 196.0, 220.0, 261.6],   // IV low drone register
];

export function initAudio(settings) {
  muted = !!(settings && settings.muted);
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.25; // about -12 dB headroom
  master.connect(ctx.destination);
}

export function setMuted(value) {
  muted = value;
  if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.25, ctx.currentTime, 0.03);
  return muted;
}

export function isMuted() { return muted; }

function tone({ freq, end, type = 'sine', dur = 0.2, gain = 0.5, delay = 0 }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t0 + dur);
  env.gain.setValueAtTime(0, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(env).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.2, gain = 0.3, freq = 800, q = 0.8, delay = 0, sweepTo }) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
  filter.Q.value = q;
  const env = ctx.createGain();
  env.gain.setValueAtTime(gain, t0);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t0);
}

export function startAmbience(layer) {
  currentLayer = layer;
  if (!ctx || ambienceNodes) { startMusic(layer); return; }
  // Cave wind: looped filtered noise with a slow LFO on the cutoff.
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const gain = ctx.createGain();
  gain.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 140;
  lfo.connect(lfoGain).connect(filter.frequency);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
  ambienceNodes = { src, lfo, gain };
  scheduleDrip();
  startMusic(layer);
}

function scheduleDrip() {
  if (!ctx) return;
  const wait = 6000 + Math.random() * 8000;
  setTimeout(() => {
    if (!muted) tone({ freq: 1400 + Math.random() * 700, end: 700, dur: 0.16, gain: 0.05 });
    scheduleDrip();
  }, wait);
}

export function startMusic(layer) {
  currentLayer = layer;
  if (!ctx || musicTimer) return;
  const pattern = [0, -1, 2, -1, 4, 3, -1, 2, 0, -1, 1, -1, 3, 2, -1, -1];
  musicTimer = setInterval(() => {
    if (muted || !ctx) return;
    const scale = LAYER_SCALES[currentLayer] || LAYER_SCALES[0];
    const note = pattern[musicStep % pattern.length];
    musicStep++;
    if (note < 0) return;
    // Plucked string: triangle with a fast decay, an octave shimmer on top.
    tone({ freq: scale[note % scale.length], type: 'triangle', dur: 1.1, gain: 0.10 });
    tone({ freq: scale[note % scale.length] * 2, type: 'sine', dur: 0.5, gain: 0.025 });
    if (musicStep % 16 === 0) {
      tone({ freq: scale[0] / 2, type: 'sine', dur: 3.4, gain: 0.08 });
    }
  }, 460);
}

export function playFootstep() {
  noiseBurst({ dur: 0.07, gain: 0.05, freq: 500 + Math.random() * 250, q: 0.6 });
}

export function playDash() {
  noiseBurst({ dur: 0.22, gain: 0.16, freq: 600, sweepTo: 2200, q: 1.2 });
}

export function playPickup(kind) {
  if (kind === 'ember') {
    const now = performance.now();
    emberChain = now - emberChainAt < 4000 ? Math.min(emberChain + 1, 5) : 0;
    emberChainAt = now;
    const scale = [523.3, 587.3, 659.3, 784.0, 880.0, 1046.5];
    tone({ freq: scale[emberChain], type: 'triangle', dur: 0.45, gain: 0.32 });
    tone({ freq: scale[emberChain] * 1.5, dur: 0.3, gain: 0.12, delay: 0.05 });
  } else if (kind === 'key') {
    tone({ freq: 1568, type: 'square', dur: 0.12, gain: 0.10 });
    tone({ freq: 2093, type: 'square', dur: 0.28, gain: 0.10, delay: 0.07 });
  } else if (kind === 'flask') {
    tone({ freq: 392, end: 587, type: 'triangle', dur: 0.25, gain: 0.26 });
    noiseBurst({ dur: 0.15, gain: 0.06, freq: 1800, q: 2 });
  }
}

export function playGateOpen() {
  noiseBurst({ dur: 0.7, gain: 0.30, freq: 140, sweepTo: 90, q: 0.7 });
  tone({ freq: 98, end: 65, type: 'triangle', dur: 0.7, gain: 0.30 });
  tone({ freq: 1175, type: 'square', dur: 0.18, gain: 0.08, delay: 0.1 });
}

export function playSentryAlert() {
  tone({ freq: 880, end: 1244, type: 'sawtooth', dur: 0.16, gain: 0.10 });
}

export function playCaught() {
  tone({ freq: 196, end: 82, type: 'sawtooth', dur: 0.55, gain: 0.30 });
  noiseBurst({ dur: 0.35, gain: 0.20, freq: 300, sweepTo: 120, q: 0.8 });
}

export function playPortal() {
  tone({ freq: 440, end: 1320, type: 'sine', dur: 0.35, gain: 0.22 });
  tone({ freq: 660, end: 1760, type: 'sine', dur: 0.35, gain: 0.12, delay: 0.05 });
}

export function playVictory() {
  const notes = [523.3, 659.3, 784.0, 1046.5];
  notes.forEach((freq, i) => {
    tone({ freq, type: 'sawtooth', dur: 0.65, gain: 0.13, delay: i * 0.14 });
    tone({ freq: freq / 2, type: 'triangle', dur: 0.8, gain: 0.16, delay: i * 0.14 });
  });
}

export function playDefeat() {
  tone({ freq: 392, end: 98, type: 'triangle', dur: 1.4, gain: 0.30 });
  noiseBurst({ dur: 0.9, gain: 0.10, freq: 900, sweepTo: 150, q: 1 });
}

export function playClick() {
  tone({ freq: 740, type: 'triangle', dur: 0.07, gain: 0.14 });
}

export function playLowOil() {
  tone({ freq: 1046, type: 'square', dur: 0.09, gain: 0.06 });
  tone({ freq: 1046, type: 'square', dur: 0.09, gain: 0.06, delay: 0.14 });
}
