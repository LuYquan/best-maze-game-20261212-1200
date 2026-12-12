// main.js — boot, state machine, game loop, pickups, win/lose, mode wiring.
import { LEVELS, THEMES, layerOf, themeOf, levelName, endlessSpec } from './levels.js';
import { generateMaze } from './maze-gen.js';
import { drawMaze, fitTileSize, mazeOrigin, updateParticles, burst, glowDeadEndEmbers } from './render.js';
import { bindKeyboard, bindMouse } from './input.js';
import { makePlayer, movePlayer, setWaypoint } from './player.js';
import { makeSentries, patrolSentries } from './sentries.js';
import { drawMinimap, drawBigMap, fillMinimap, exploredPercent, MAP_PANEL } from './minimap.js';
import { drawHudChips, drawObjective, drawLegend, drawFooter, drawToast } from './hud.js';
import { drawTitleScreen, drawHowTo, drawDepthSelect, drawVictory, drawDefeat, drawPause } from './screens.js';
import { loadProgress, saveProgress, loadSettings, saveSettings, recordClear } from './save.js';
import { loadShowcaseState } from './showcase.js';
import * as audio from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  state: 'title', stateTime: 0, time: 0, frozenTime: null, showcase: null,
  progress: loadProgress(), settings: loadSettings(),
  modifiers: { darkness: false, haste: false },
  buttons: [], mouse: null, particles: [],
  levelIndex: 0, layer: 0, theme: THEMES[0], mode: 'descent', levelLabel: '',
  maze: null, tile: 32, player: null, sentries: [], explored: new Uint8Array(0),
  elapsed: 0, steps: 0, oil: 60, oilMax: 60, keysHeld: 0, embersGot: 0,
  toast: '', toastTime: 0, flashRed: 0, result: null, bigMap: false,
  portalCooldown: 0, endlessDepth: 1, hintStage: 0,
};
game.setState = setGameState;
game.startLevel = startLevel;
game.setWaypointTo = (x, y) => setWaypoint(game, x, y);

export function setGameState(next) {
  game.state = next;
  game.stateTime = 0;
  game.buttons = [];
}

export function startGame() {
  bindKeyboard(game, {
    anyKey: () => audio.startAmbience(game.settings),
    moveKey: () => { if (game.state === 'playing' && game.hintStage === 0) game.hintStage = 1; },
    dashKey: () => { if (game.state === 'playing' && game.hintStage === 1) game.hintStage = 2; },
    toggleMap: () => { if (game.state === 'playing') game.bigMap = !game.bigMap; },
    pauseKey: () => {
      if (game.state === 'playing') setGameState('pause');
      else if (game.state === 'pause') setGameState('playing');
      else if (game.state === 'how' || game.state === 'select') setGameState('title');
    },
    muteKey: () => toggleMute(),
    restartKey: () => { if (['playing', 'pause', 'defeat', 'victory'].includes(game.state)) restartRun(); },
    confirmKey: () => {
      if (game.state === 'title') startLevel(Math.min(11, game.progress.unlocked - 1), 'descent');
      else if (game.state === 'victory' && game.result && game.result.hasNext) startLevel(game.levelIndex + 1, 'descent');
      else if (game.state === 'defeat') restartRun();
    },
    blur: () => { if (game.state === 'playing' && !game.showcase) setGameState('pause'); },
  });
  bindMouse(canvas, game, { click: handleClick });
  const shot = new URLSearchParams(location.search).get('shot');
  if (shot) loadShowcaseState(game, shot);
  else startLevel(0, 'descent'), setGameState('title');
  requestAnimationFrame(frame);
}

function toggleMute() {
  game.settings.muted = !game.settings.muted;
  saveSettings(game.settings);
  audio.setMuted(game.settings.muted);
}

function restartRun() {
  if (game.mode === 'endless') startEndless(game.endlessDepth);
  else if (game.mode === 'daily') startDaily();
  else startLevel(game.levelIndex, game.mode);
}

function startLevel(levelIndex, mode) {
  game.levelIndex = levelIndex;
  game.mode = mode;
  game.layer = layerOf(levelIndex);
  game.theme = themeOf(levelIndex);
  game.levelLabel = levelName(levelIndex) + (mode === 'trial' ? ' · TIME TRIAL' : '');
  setupRun(LEVELS[levelIndex]);
}

function startEndless(depth) {
  game.mode = 'endless';
  game.endlessDepth = depth;
  game.levelIndex = Math.min(11, depth - 1);
  game.layer = Math.min(3, Math.floor((depth - 1) / 3));
  game.theme = THEMES[game.layer];
  game.levelLabel = 'ENDLESS · DEPTH ' + depth + ' · ' + game.theme.name;
  setupRun(endlessSpec(depth, 5000 + depth * 131));
}

function startDaily() {
  const now = new Date();
  const seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  game.mode = 'daily';
  game.levelIndex = 5;
  game.layer = 1;
  game.theme = THEMES[1];
  game.levelLabel = 'DAILY DEEP · ' + seed;
  setupRun({ seed, cols: 25, rows: 17, loop: 0.18, keys: 2, sentries: 2, portals: 1, flasks: 3 });
}

function setupRun(spec) {
  game.maze = generateMaze(spec);
  game.tile = fitTileSize(game.maze);
  game.player = makePlayer(game.maze.start);
  game.sentries = makeSentries(game.maze, game.layer);
  game.explored = new Uint8Array(game.maze.cols * game.maze.rows);
  game.elapsed = 0;
  game.steps = 0;
  game.oilMax = game.maze.oilBudget * (game.modifiers.haste ? 0.7 : 1);
  game.oil = game.oilMax;
  game.keysHeld = 0;
  game.embersGot = 0;
  game.particles = [];
  game.toast = '';
  game.toastTime = 0;
  game.bigMap = false;
  game.portalCooldown = 0;
  fillMinimap(game);
  setGameState('playing');
}

function handleClick(x, y) {
  audio.startAmbience(game.settings);
  if (game.state === 'playing') {
    if (game.bigMap) { game.bigMap = false; return; }
    if (x >= MAP_PANEL.x && x <= MAP_PANEL.x + MAP_PANEL.w && y >= MAP_PANEL.y && y <= MAP_PANEL.y + MAP_PANEL.h) {
      game.bigMap = true;
      return;
    }
    const origin = mazeOrigin(game);
    const cx = Math.floor((x - origin.x) / game.tile);
    const cy = Math.floor((y - origin.y) / game.tile);
    if (cx >= 0 && cy >= 0 && cx < game.maze.cols && cy < game.maze.rows &&
        game.explored[cy * game.maze.cols + cx] && !game.maze.wall[cy * game.maze.cols + cx]) {
      if (setWaypoint(game, cx, cy)) {
        audio.playClick();
        if (game.hintStage === 2) game.hintStage = 3;
      }
    }
    return;
  }
  for (const btn of game.buttons) {
    if (x >= btn.x && x <= btn.x + btn.w && y >= btn.y && y <= btn.y + btn.h) {
      audio.playClick();
      activateButton(btn.id);
      return;
    }
  }
}

function activateButton(id) {
  if (id === 'play') startLevel(Math.min(11, game.progress.unlocked - 1), 'descent');
  else if (id === 'select') setGameState('select');
  else if (id === 'how') setGameState('how');
  else if (id === 'back-title') setGameState('title');
  else if (id.startsWith('level-')) startLevel(Number(id.slice(6)), 'descent');
  else if (id === 'mode-trial') startLevel(Math.min(11, game.progress.unlocked - 1), 'trial');
  else if (id === 'mode-endless') startEndless(1);
  else if (id === 'mode-daily') startDaily();
  else if (id === 'mod-darkness') game.modifiers.darkness = !game.modifiers.darkness;
  else if (id === 'mod-haste') game.modifiers.haste = !game.modifiers.haste;
  else if (id === 'next-level') {
    if (game.mode === 'endless') startEndless(game.endlessDepth + 1);
    else startLevel(game.levelIndex + 1, 'descent');
  }
  else if (id === 'replay') restartRun();
  else if (id === 'to-select') setGameState('select');
  else if (id === 'resume') setGameState('playing');
  else if (id === 'toggle-mute') toggleMute();
  else if (id === 'toggle-motion') {
    game.settings.reduceMotion = !game.settings.reduceMotion;
    saveSettings(game.settings);
  }
}

let lastTimestamp = 0;
function frame(timestamp) {
  const dt = Math.min(0.05, lastTimestamp ? (timestamp - lastTimestamp) / 1000 : 0.016);
  lastTimestamp = timestamp;
  if (game.frozenTime === null) game.time += dt;
  else game.time = game.frozenTime;
  game.stateTime += dt;
  if (game.state === 'playing' && !game.showcase) update(dt);
  draw();
  requestAnimationFrame(frame);
}

function update(dt) {
  game.elapsed += dt;
  if (game.mode !== 'trial') {
    game.oil -= dt * game.theme.oilDrain;
    if (game.oil <= 0) { game.oil = 0; return defeat('Out of oil in the dark.'); }
  }
  game.toastTime = Math.max(0, game.toastTime - dt);
  game.flashRed = Math.max(0, game.flashRed - dt);
  game.portalCooldown = Math.max(0, game.portalCooldown - dt);
  movePlayer(game, dt);
  patrolSentries(game, dt);
  fillMinimap(game);
  updateParticles(game, dt);
  for (const door of game.maze.doors) {
    if (door.open && door.anim < 1) door.anim = Math.min(1, door.anim + dt / 0.6);
  }
  checkPickups();
}

function checkPickups() {
  const p = game.player;
  const pcx = Math.floor(p.x), pcy = Math.floor(p.y);
  const near = (item) => Math.hypot(item.x + 0.5 - p.x, item.y + 0.5 - p.y) < 0.62;
  for (const keyItem of game.maze.keys) {
    if (!keyItem.taken && near(keyItem)) {
      keyItem.taken = true;
      game.keysHeld++;
      audio.playKey();
      burst(game, keyItem.x + 0.5, keyItem.y + 0.5, '#FFC93C', 12);
      game.toast = 'Gold key taken — find the stone gate';
      game.toastTime = 2;
    }
  }
  for (const ember of game.maze.embers) {
    if (!ember.taken && near(ember)) {
      ember.taken = true;
      game.embersGot++;
      game.oil = Math.min(game.oilMax * 1.15, game.oil + game.theme.emberOil);
      audio.playPickup();
      burst(game, ember.x + 0.5, ember.y + 0.5, '#FF9F2E', 18);
    }
  }
  for (const flask of game.maze.flasks) {
    if (!flask.taken && near(flask)) {
      flask.taken = true;
      game.oil = Math.min(game.oilMax * 1.15, game.oil + game.theme.oilBonus);
      audio.playFlask();
      burst(game, flask.x + 0.5, flask.y + 0.5, '#FFB627', 14);
      game.toast = '+' + game.theme.oilBonus + 's lantern oil';
      game.toastTime = 1.6;
    }
  }
  for (const door of game.maze.doors) {
    if (!door.open && Math.abs(door.x - pcx) + Math.abs(door.y - pcy) <= 1 && game.keysHeld > 0) {
      door.open = true;
      game.keysHeld--;
      audio.playGateOpen();
      burst(game, door.x + 0.5, door.y + 0.5, '#FFD98A', 16);
      game.toast = 'The stone gate grinds open';
      game.toastTime = 2;
    }
  }
  if (game.portalCooldown <= 0) {
    for (const pair of game.maze.portals) {
      for (const [from, to] of [[pair.a, pair.b], [pair.b, pair.a]]) {
        if (pcx === from.x && pcy === from.y) {
          p.x = to.x + 0.5;
          p.y = to.y + 0.5;
          p.path = null;
          p.waypoint = null;
          game.portalCooldown = 1.2;
          audio.playPortal();
          burst(game, p.x, p.y, '#B388FF', 20);
          fillMinimap(game);
        }
      }
    }
  }
  if (pcx === game.maze.exit.x && pcy === game.maze.exit.y) victory();
}

function modifierLabel() {
  const labels = [];
  if (game.modifiers.darkness) labels.push('DARKNESS');
  if (game.modifiers.haste) labels.push('HASTE');
  return labels.join(' + ');
}

function victory() {
  const par = game.maze.par;
  let stars = 1;
  if (game.mode === 'descent') stars = recordClear(game.progress, game.levelIndex, game.elapsed, game.embersGot, par);
  else stars = 1 + (game.elapsed <= par ? 1 : 0) + (game.embersGot >= 3 && game.elapsed <= par * 1.35 ? 1 : 0);
  if (game.mode === 'endless') {
    game.progress.endlessBest = Math.max(game.progress.endlessBest, game.endlessDepth);
    saveProgress(game.progress);
  }
  game.result = {
    stars, seconds: game.elapsed, steps: game.steps, embers: game.embersGot,
    mapPercent: exploredPercent(game), par,
    best: game.mode === 'descent' ? game.progress.best[game.levelIndex] : null,
    finalDepth: game.mode === 'descent' && game.levelIndex === 11,
    hasNext: game.mode === 'endless' || (game.mode === 'descent' && game.levelIndex < 11),
    modifiers: modifierLabel(),
  };
  audio.playVictory();
  burst(game, game.player.x, game.player.y, '#7FE7FF', 30);
  setGameState('victory');
}

function defeat(reason) {
  game.result = { reason, seconds: game.elapsed, steps: game.steps, mapPercent: exploredPercent(game) };
  audio.playDefeat();
  setGameState('defeat');
}

function draw() {
  ctx.fillStyle = '#07090F';
  ctx.fillRect(0, 0, 1280, 800);
  if (game.state === 'title') { drawTitleScreen(ctx, game); return; }
  if (game.state === 'how') { drawHowTo(ctx, game); return; }
  if (game.state === 'select') { drawDepthSelect(ctx, game); return; }
  // in-run states share the maze backdrop
  drawHudChips(ctx, game);
  drawMaze(ctx, game);
  glowDeadEndEmbers(ctx, game, mazeOrigin(game));
  drawObjective(ctx, game);
  drawMinimap(ctx, game);
  drawLegend(ctx, game);
  drawFooter(ctx, game);
  drawToast(ctx, game);
  if (game.flashRed > 0 && !game.settings.reduceFlash) {
    ctx.fillStyle = 'rgba(255,40,40,' + (game.flashRed * 0.22) + ')';
    ctx.fillRect(0, 64, 896, 704);
  }
  if (game.state === 'playing' && game.levelIndex === 0 && game.hintStage < 3 && !game.showcase) {
    const hints = ['WASD / arrows to move', 'Shift to dash (burns a little oil)', 'Click explored ground to walk a path'];
    ctx.save();
    ctx.fillStyle = 'rgba(12,14,20,0.85)';
    const w = 460;
    ctx.beginPath();
    ctx.roundRect(448 - w / 2, 96, w, 40, 20);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.6)';
    ctx.stroke();
    ctx.fillStyle = '#FFE3B3';
    ctx.font = 'bold 19px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(hints[game.hintStage], 448, 122);
    ctx.restore();
  }
  if (game.bigMap) drawBigMap(ctx, game);
  if (game.state === 'pause') drawPause(ctx, game);
  if (game.state === 'victory') drawVictory(ctx, game);
  if (game.state === 'defeat') drawDefeat(ctx, game);
}

startGame();
