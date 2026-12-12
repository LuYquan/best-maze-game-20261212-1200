// main.js — boot, state machine and the frame loop that ties every system together.
// Screens: title, howto, depths, play, pause, victory, defeat. Modes: descent
// (12 depths), trial (infinite oil), endless (procedural), daily (date seed).

import { LEVELS, THEMES, endlessSpec, layerOfLevel, parAndOil, starsForRun, themeForLevel } from './levels.js';
import { generateMaze } from './maze-gen.js';
import { drawMaze, exploredPercent, mazeOrigin, revealExplored, spawnParticles, updateParticles } from './render.js';
import { bindKeyboard, bindMouse, bufferedDirection, consumePress, createInput } from './input.js';
import { createPlayer, dashPlayer, findPath, movePlayer } from './player.js';
import { patrolSentries } from './sentries.js';
import { drawBigMap, drawMinimap, MAP_PANEL } from './minimap.js';
import { drawFooter, drawHintChip, drawHudChips, drawIntroBanner, drawLegend, drawObjective, drawToast } from './hud.js';
import {
  drawDefeatScreen, drawDepthSelect, drawHowToScreen, drawPauseScreen,
  drawResumeVeil, drawTitleScreen, drawVictoryScreen,
} from './screens.js';
import {
  initAudio, playCaught, playClick, playDash, playDefeat, playFootstep, playGateOpen,
  playLowOil, playPickup, playPortal, playSentryAlert, playVictory, setMuted, startAmbience,
} from './audio.js';
import { loadProgress, loadSettings, saveProgress, saveSettings } from './save.js';
import { loadShowcaseState } from './showcase.js';

const canvas = document.getElementById('emberdeep-canvas');
const ctx = canvas.getContext('2d');

const game = {
  screen: 'title',
  screenTime: 0,
  time: 0,
  mode: 'descent',
  levelIndex: 0,
  selectedLevel: 0,
  layer: 0,
  theme: THEMES[0],
  depthLabel: '',
  maze: null,
  player: null,
  explored: null,
  keysHeld: 0,
  embersHeld: 0,
  oil: 60,
  oilBudget: 60,
  par: 40,
  elapsed: 0,
  steps: 0,
  path: null,
  waypoint: null,
  particles: [],
  buttons: [],
  mouse: { x: 0, y: 0 },
  modifiers: { darkness: false, haste: false },
  progress: loadProgress(),
  settings: loadSettings(),
  result: { stars: 0, time: 0, steps: 0, embers: 0, mapPercent: 0, note: '' },
  toast: '',
  toastUntil: 0,
  shake: 0,
  flashRed: 0,
  bigMap: false,
  resumeVeil: false,
  endlessDepth: 1,
  hintsDone: { move: false, dash: false, path: false },
  lowOilWarned: false,
  showcase: null,
};
game.selectedLevel = Math.min(game.progress.unlocked - 1, 11);

const input = createInput();
let audioStarted = false;
function ensureAudio() {
  if (!audioStarted) {
    audioStarted = true;
    initAudio(game.settings);
    startAmbience(game.layer);
  } else {
    initAudio(game.settings);
  }
}

function setScreen(name) {
  game.screen = name;
  game.screenTime = 0;
  game.buttons = [];
}

function dailySeed() {
  const now = new Date();
  return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
}

function startRun(spec, mode, levelIndex, layer, label) {
  game.mode = mode;
  game.levelIndex = levelIndex;
  game.layer = layer;
  game.theme = THEMES[layer];
  game.depthLabel = label;
  game.maze = generateMaze(spec);
  game.player = createPlayer(game.maze.start);
  game.explored = new Uint8Array(game.maze.cols * game.maze.rows);
  const { par, oilBudget } = parAndOil(game.maze.solution.length, spec.keys);
  game.par = par;
  game.oilBudget = game.modifiers.haste ? Math.round(oilBudget * 0.7) : oilBudget;
  game.oil = game.oilBudget;
  game.keysHeld = 0;
  game.embersHeld = 0;
  game.elapsed = 0;
  game.steps = 0;
  game.path = null;
  game.waypoint = null;
  game.particles = [];
  game.toast = '';
  game.shake = 0;
  game.flashRed = 0;
  game.bigMap = false;
  game.lowOilWarned = false;
  revealExplored(game);
  setScreen('play');
  if (audioStarted) startAmbience(layer);
}

function startDepth(levelIndex, mode) {
  const spec = LEVELS[levelIndex];
  const layer = layerOfLevel(levelIndex);
  const label = mode === 'trial'
    ? `TIME TRIAL · DEPTH ${game.theme ? THEMES[layer].numeral : ''} · ${levelIndex + 1}/12 · ${THEMES[layer].name}`
    : `DEPTH ${THEMES[layer].numeral} · ${levelIndex + 1}/12 · ${THEMES[layer].name}`;
  startRun(spec, mode, levelIndex, layer, label);
}

function startEndless(depth) {
  game.endlessDepth = depth;
  const spec = endlessSpec(depth, 770000 + depth * 131);
  startRun(spec, 'endless', -1, spec.layer, `ENDLESS · DEPTH ${depth} · ${THEMES[spec.layer].name}`);
}

function startDaily() {
  const seed = dailySeed();
  const spec = endlessSpec(5, seed);
  game.endlessDepth = 5;
  startRun(spec, 'daily', -1, spec.layer, `DAILY DEEP · ${THEMES[spec.layer].name}`);
}

function finishRun(won) {
  const mapPercent = exploredPercent(game);
  const stars = won ? starsForRun(game.elapsed, game.par, game.embersHeld) : 0;
  let note = '';
  if (won && game.mode === 'descent') {
    const i = game.levelIndex;
    if (stars > game.progress.stars[i]) game.progress.stars[i] = stars;
    if (!game.progress.best[i] || game.elapsed < game.progress.best[i]) {
      game.progress.best[i] = Math.round(game.elapsed);
    }
    if (i + 2 > game.progress.unlocked && i < 11) {
      game.progress.unlocked = i + 2;
      note = `Depth ${i + 2} unlocked!`;
    }
    if (i === 11) note = 'All twelve depths cleared — the Deep Gate stands open.';
    saveProgress(game.progress);
  }
  if (won && game.mode === 'trial') {
    const i = game.levelIndex;
    if (!game.progress.best[i] || game.elapsed < game.progress.best[i]) {
      game.progress.best[i] = Math.round(game.elapsed);
      note = 'New best time for this depth!';
      saveProgress(game.progress);
    }
  }
  if (won && game.mode === 'endless') {
    if (game.endlessDepth > game.progress.endlessBest) {
      game.progress.endlessBest = game.endlessDepth;
      saveProgress(game.progress);
    }
    note = `Deepest so far: ${game.progress.endlessBest}. The next depth is darker.`;
  }
  if (won && game.mode === 'daily') {
    game.progress.dailyBest[dailySeed()] = Math.round(game.elapsed);
    saveProgress(game.progress);
    note = 'Daily Deep cleared. A new maze tomorrow.';
  }
  const mods = [game.modifiers.darkness && 'DARKNESS', game.modifiers.haste && 'HASTE'].filter(Boolean);
  if (mods.length) note = `${note} [${mods.join(' + ')}]`.trim();
  game.result = {
    stars, time: game.elapsed, steps: game.steps,
    embers: game.embersHeld, mapPercent, note,
  };
  setScreen(won ? 'victory' : 'defeat');
  if (won) playVictory(); else playDefeat();
}

function collectPickups() {
  const player = game.player;
  const near = (e) => Math.hypot(e.x + 0.5 - player.x, e.y + 0.5 - player.y) < 0.62;
  for (const key of game.maze.keys) {
    if (!key.taken && near(key)) {
      key.taken = true;
      game.keysHeld += 1;
      playPickup('key');
      spawnParticles(game, key.x + 0.5, key.y + 0.5, 12, '#FFC93C', 2.0);
      game.toast = 'Gold key! Find the stone gate.';
      game.toastUntil = game.time + 2.2;
    }
  }
  for (const ember of game.maze.embers) {
    if (!ember.taken && near(ember)) {
      ember.taken = true;
      game.embersHeld += 1;
      if (game.mode !== 'trial') {
        game.oil = Math.min(game.oilBudget * 1.15, game.oil + game.theme.emberOil);
      }
      playPickup('ember');
      spawnParticles(game, ember.x + 0.5, ember.y + 0.5, 22, '#FF9F2E', 2.8);
      game.toast = `Ember star ${game.embersHeld}/3 · +${game.theme.emberOil}s oil`;
      game.toastUntil = game.time + 2.2;
    }
  }
  for (const flask of game.maze.flasks) {
    if (!flask.taken && near(flask)) {
      flask.taken = true;
      if (game.mode !== 'trial') {
        game.oil = Math.min(game.oilBudget * 1.15, game.oil + game.theme.flaskOil);
      }
      playPickup('flask');
      spawnParticles(game, flask.x + 0.5, flask.y + 0.5, 16, '#FFB627', 2.2);
      game.toast = `+${game.theme.flaskOil}s lantern oil`;
      game.toastUntil = game.time + 2.0;
    }
  }
  // Stone gates open on touch when carrying a key.
  for (const door of game.maze.doors) {
    if (door.open) continue;
    const dist = Math.hypot(door.x + 0.5 - player.x, door.y + 0.5 - player.y);
    if (dist < 1.05 && game.keysHeld > 0) {
      door.open = true;
      game.keysHeld -= 1;
      playGateOpen();
      spawnParticles(game, door.x + 0.5, door.y + 0.5, 18, '#D9C9A8', 1.8);
      game.toast = 'The stone gate grinds open.';
      game.toastUntil = game.time + 2.2;
      if (game.waypoint) {
        const path = findPath(game, Math.floor(player.x), Math.floor(player.y),
          game.waypoint.x, game.waypoint.y);
        if (path) game.path = path.slice(1);
      }
    }
  }
  // Portal rings leap between their pair; a cooldown stops ping-ponging.
  for (const portal of game.maze.portals) {
    portal.cooldown = Math.max(0, portal.cooldown - 1 / 60);
    if (portal.cooldown > 0) continue;
    const ends = [[portal.ax, portal.ay, portal.bx, portal.by], [portal.bx, portal.by, portal.ax, portal.ay]];
    for (const [fx, fy, tx, ty] of ends) {
      if (Math.hypot(fx + 0.5 - player.x, fy + 0.5 - player.y) < 0.45) {
        player.x = tx + 0.5;
        player.y = ty + 0.5;
        player.vx = 0; player.vy = 0;
        game.path = null;
        game.waypoint = null;
        portal.cooldown = 1.2;
        playPortal();
        spawnParticles(game, tx + 0.5, ty + 0.5, 24, '#B388FF', 2.6);
        revealExplored(game);
        break;
      }
    }
  }
  // The Deep Gate.
  const exit = game.maze.exit;
  if (Math.hypot(exit.x + 0.5 - player.x, exit.y + 0.5 - player.y) < 0.55) {
    spawnParticles(game, exit.x + 0.5, exit.y + 0.5, 40, '#7FE7FF', 3.2);
    finishRun(true);
  }
}

function updatePlay(dt) {
  game.elapsed += dt;
  if (game.mode !== 'trial') {
    game.oil -= dt * game.theme.oilDrain;
    if (game.oil < 10 && !game.lowOilWarned) {
      game.lowOilWarned = true;
      playLowOil();
      game.toast = 'Lamp oil low! Find a flask or an ember.';
      game.toastUntil = game.time + 2.6;
    }
    if (game.oil <= 0) {
      game.oil = 0;
      finishRun(false);
      return;
    }
  }
  const want = bufferedDirection(input);
  if (want) game.hintsDone.move = true;
  if (input.dashQueued) {
    input.dashQueued = false;
    if (dashPlayer(game, want)) {
      game.hintsDone.dash = true;
      if (game.mode !== 'trial') game.oil = Math.max(0, game.oil - game.theme.dashOil);
      playDash();
      spawnParticles(game, game.player.x, game.player.y, 8, '#FFB347', 1.6);
    }
  }
  const events = movePlayer(game, want, dt);
  if (events.stepped) playFootstep();
  revealExplored(game);
  collectPickups();
  if (game.screen !== 'play') return;
  for (const door of game.maze.doors) {
    if (door.open && door.anim < 1) door.anim = Math.min(1, door.anim + dt / 0.6);
  }
  const sentryEvents = patrolSentries(game, dt);
  if (sentryEvents.includes('alert')) playSentryAlert();
  if (sentryEvents.includes('touch')) {
    playCaught();
    spawnParticles(game, game.player.x, game.player.y, 18, '#8FA3BF', 2.4);
    if (game.mode !== 'trial' && game.oil <= 0) { finishRun(false); return; }
  }
  // Ambient ember motes from the lantern.
  if (Math.random() < dt * 12) {
    spawnParticles(game, game.player.x, game.player.y - 0.3, 1, '#FFB347', 0.5);
  }
  updateParticles(game, dt);
  game.shake = Math.max(0, game.shake - dt * 1.4);
  game.flashRed = Math.max(0, game.flashRed - dt * 1.6);
}

function handleAction(action) {
  playClick();
  if (action === 'descend') setScreen('depths');
  else if (action === 'howto') setScreen('howto');
  else if (action === 'title') setScreen('title');
  else if (action === 'depths') setScreen('depths');
  else if (action.startsWith('level:')) game.selectedLevel = Number(action.slice(6));
  else if (action.startsWith('modifier:')) {
    const key = action.slice(9);
    game.modifiers[key] = !game.modifiers[key];
  } else if (action === 'play-descent') startDepth(game.selectedLevel, 'descent');
  else if (action === 'play-trial') startDepth(game.selectedLevel, 'trial');
  else if (action === 'play-endless') startEndless(1);
  else if (action === 'play-daily') startDaily();
  else if (action === 'resume') setScreen('play');
  else if (action === 'retry') {
    if (game.mode === 'endless') startEndless(game.endlessDepth);
    else if (game.mode === 'daily') startDaily();
    else startDepth(game.levelIndex, game.mode);
  } else if (action === 'next') {
    if (game.mode === 'endless') startEndless(game.endlessDepth + 1);
    else if (game.mode === 'descent' && game.levelIndex < 11) {
      game.selectedLevel = game.levelIndex + 1;
      startDepth(game.levelIndex + 1, 'descent');
    } else if (game.mode === 'daily') startDaily();
    else startDepth(game.levelIndex, game.mode);
  } else if (action === 'mute') {
    game.settings.muted = setMuted(!game.settings.muted);
    saveSettings(game.settings);
  } else if (action === 'motion') {
    game.settings.reducedMotion = !game.settings.reducedMotion;
    saveSettings(game.settings);
  }
}

function onCanvasClick(x, y) {
  ensureAudio();
  if (game.resumeVeil) {
    game.resumeVeil = false;
    return;
  }
  for (const button of game.buttons) {
    if (x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h) {
      handleAction(button.action);
      return;
    }
  }
  if (game.screen !== 'play') return;
  if (game.bigMap) { game.bigMap = false; return; }
  // Clicking the minimap opens the big map.
  if (x >= MAP_PANEL.x && x <= MAP_PANEL.x + MAP_PANEL.w && y >= MAP_PANEL.y && y <= MAP_PANEL.y + MAP_PANEL.h) {
    game.bigMap = true;
    return;
  }
  // Click explored ground to walk a path there.
  const { tile, ox, oy } = mazeOrigin(game);
  const tx = Math.floor((x - ox) / tile);
  const ty = Math.floor((y - oy) / tile);
  if (tx < 0 || ty < 0 || tx >= game.maze.cols || ty >= game.maze.rows) return;
  if (!game.explored[ty * game.maze.cols + tx]) return;
  if (game.maze.grid[ty * game.maze.cols + tx] === 1) return;
  const path = findPath(game, Math.floor(game.player.x), Math.floor(game.player.y), tx, ty);
  if (path && path.length > 1) {
    game.path = path.slice(1);
    game.waypoint = { x: tx, y: ty };
    game.hintsDone.path = true;
  }
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (800 / rect.height),
  };
}

bindKeyboard(input, ensureAudio);
bindMouse(input, canvas, toLogical, onCanvasClick, ensureAudio);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.screen === 'play') game.resumeVeil = true;
});

function handleKeys() {
  if (consumePress(input, 'blur') && game.screen === 'play') game.resumeVeil = true;
  if (consumePress(input, 'KeyM')) {
    ensureAudio();
    game.settings.muted = setMuted(!game.settings.muted);
    saveSettings(game.settings);
    game.toast = game.settings.muted ? 'Sound off' : 'Sound on';
    game.toastUntil = game.time + 1.4;
  }
  if (consumePress(input, 'Tab') && game.screen === 'play') game.bigMap = !game.bigMap;
  if (consumePress(input, 'KeyP') || consumePress(input, 'Escape')) {
    if (game.screen === 'play') setScreen('pause');
    else if (game.screen === 'pause') setScreen('play');
  }
  if (consumePress(input, 'KeyR') && (game.screen === 'play' || game.screen === 'defeat')) {
    handleAction('retry');
  }
  if (consumePress(input, 'Enter')) {
    if (game.screen === 'title') setScreen('depths');
    else if (game.screen === 'victory') handleAction('next');
    else if (game.screen === 'defeat') handleAction('retry');
  }
  input.pressed.clear();
}

function draw() {
  game.buttons = [];
  game.mouse = input.mouse;
  ctx.fillStyle = '#0B0D13';
  ctx.fillRect(0, 0, 1280, 800);
  if (game.screen === 'title') { drawTitleScreen(ctx, game); return; }
  if (game.screen === 'howto') { drawHowToScreen(ctx, game); return; }
  if (game.screen === 'depths') { drawDepthSelect(ctx, game); return; }
  // Playfield screens share the maze + HUD.
  drawMaze(ctx, game);
  drawHudChips(ctx, game);
  drawObjective(ctx, game);
  drawMinimap(ctx, game);
  drawLegend(ctx, game);
  drawFooter(ctx, game);
  drawToast(ctx, game);
  drawIntroBanner(ctx, game);
  if (game.screen === 'play' && game.levelIndex === 0 && game.mode === 'descent') {
    if (!game.hintsDone.move) drawHintChip(ctx, game, 'WASD or arrow keys to move');
    else if (!game.hintsDone.dash) drawHintChip(ctx, game, 'Shift to dash — it burns a little oil');
    else if (!game.hintsDone.path) drawHintChip(ctx, game, 'Click explored ground to walk a path');
  }
  if (game.bigMap && game.screen === 'play') drawBigMap(ctx, game);
  if (game.screen === 'pause') drawPauseScreen(ctx, game);
  if (game.screen === 'victory') drawVictoryScreen(ctx, game);
  if (game.screen === 'defeat') drawDefeatScreen(ctx, game);
  if (game.resumeVeil && game.screen === 'play') drawResumeVeil(ctx, game);
}

let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  game.time += dt;
  game.screenTime += dt;
  handleKeys();
  if (game.screen === 'play' && !game.resumeVeil && !game.bigMap && !game.showcase) {
    updatePlay(dt);
  } else if (game.screen === 'victory' || game.screen === 'defeat') {
    updateParticles(game, dt);
  }
  draw();
  requestAnimationFrame(frame);
}

// Showcase staging for screenshots: ?shot=cover|depths|crystal|victory
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  loadShowcaseState(game, shot, {
    startDepth,
    setScreen,
    pathTo: (tx, ty) => {
      const path = findPath(game, Math.floor(game.player.x), Math.floor(game.player.y), tx, ty);
      return path ? path.slice(1) : null;
    },
  });
  game.time = 12.5; // freeze the animation clock at a lively phase
}

requestAnimationFrame(frame);
