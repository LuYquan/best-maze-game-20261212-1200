// audio.js — fully synthesized WebAudio: cave ambience, pickups, gates, sentries.
let ctx = null;
let master = null;
let muted = false;
let emberStreak = 0;
let dripTimer = null;

export function startAmbience(settings) {
  muted = settings.muted;
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { return; }
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.25;
  master.connect(ctx.destination);
  // cave wind: filtered noise with slow LFO
  const noise = ctx.createBufferSource();
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  noise.buffer = buffer; noise.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 320;
  const windGain = ctx.createGain(); windGain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 140;
  lfo.connect(lfoGain); lfoGain.connect(filter.frequency);
  noise.connect(filter); filter.connect(windGain); windGain.connect(master);
  noise.start(); lfo.start();
  scheduleDrip();
}

function scheduleDrip() {
  clearTimeout(dripTimer);
  dripTimer = setTimeout(() => {
    if (ctx && !muted) tone(1400 + Math.random() * 600, 700, 0.18, 'sine', 0.05);
    scheduleDrip();
  }, 6000 + Math.random() * 8000);
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.25;
}

function tone(from, to, seconds, type, volume, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t0 + seconds);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + seconds + 0.02);
}

export function playPickup() {
  const scale = [523, 587, 659, 784, 880, 1047];
  const note = scale[Math.min(scale.length - 1, emberStreak++)];
  tone(note, note * 1.5, 0.22, 'triangle', 0.16);
  setTimeout(() => { emberStreak = Math.max(0, emberStreak - 1); }, 2500);
}
export function playKey() { tone(1568, 2093, 0.16, 'square', 0.05); tone(2093, 2637, 0.2, 'square', 0.04, 0.07); }
export function playFlask() { tone(392, 587, 0.25, 'sine', 0.14); }
export function playGateOpen() { tone(90, 55, 0.6, 'sawtooth', 0.12); tone(180, 120, 0.5, 'triangle', 0.08, 0.05); }
export function playPortal() { tone(880, 1760, 0.3, 'sine', 0.1); tone(1320, 660, 0.3, 'sine', 0.07, 0.08); }
export function playAlert() { tone(740, 740, 0.12, 'square', 0.06); tone(740, 740, 0.12, 'square', 0.06, 0.16); }
export function playCaught() { tone(220, 82, 0.55, 'sawtooth', 0.16); }
export function playDash() { tone(300, 720, 0.16, 'triangle', 0.07); }
export function playStep() { tone(140 + Math.random() * 40, 90, 0.05, 'triangle', 0.025); }
export function playVictory() { [523, 659, 784, 1047].forEach((n, i) => tone(n, n, 0.4, 'triangle', 0.14, i * 0.13)); }
export function playDefeat() { [392, 330, 262, 196].forEach((n, i) => tone(n, n * 0.94, 0.45, 'triangle', 0.12, i * 0.18)); }
export function playClick() { tone(660, 880, 0.07, 'triangle', 0.06); }
