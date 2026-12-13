// showcase.js — deterministic staged states for screenshots and the title attract.
// Entities always stay at their generator positions; only the player position,
// explored mask and HUD counters are staged, and counters are derived from the
// real par/oil formulas so every number on screen obeys the game's own rules.

import { idx } from './maze-gen.js';
import { revealExplored } from './render.js';

function revealAlongSolution(game, fraction, radiusScale) {
  const solution = game.maze.solution;
  const upto = Math.floor(solution.length * fraction);
  const { cols, rows } = game.maze;
  const radius = 8.0 * radiusScale;
  for (let i = 0; i <= upto; i += 2) {
    const p = solution[i];
    const x0 = Math.max(0, Math.floor(p.x - radius)), x1 = Math.min(cols - 1, Math.ceil(p.x + radius));
    const y0 = Math.max(0, Math.floor(p.y - radius)), y1 = Math.min(rows - 1, Math.ceil(p.y + radius));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (Math.hypot(x - p.x, y - p.y) <= radius) game.explored[idx(cols, x, y)] = 1;
      }
    }
  }
}

function revealDisc(game, cx, cy, radius) {
  const { cols, rows } = game.maze;
  for (let y = Math.max(0, cy - radius); y <= Math.min(rows - 1, cy + radius); y++) {
    for (let x = Math.max(0, cx - radius); x <= Math.min(cols - 1, cx + radius); x++) {
      if (Math.hypot(x - cx, y - cy) <= radius) game.explored[idx(cols, x, y)] = 1;
    }
  }
}

// Every system on the board gets a lit patch so one frame shows keys, gates,
// wraiths, portals, flasks and ember stars at their generator positions.
function revealAllEntities(game) {
  const m = game.maze;
  for (const k of m.keys) revealDisc(game, k.x, k.y, 3);
  for (const d of m.doors) revealDisc(game, d.x, d.y, 3);
  for (const f of m.flasks) revealDisc(game, f.x, f.y, 3);
  for (const e of m.embers) revealDisc(game, e.x, e.y, 3);
  for (const p of m.portals) { revealDisc(game, p.ax, p.ay, 3); revealDisc(game, p.bx, p.by, 3); }
  for (const s of m.sentries) { revealDisc(game, Math.floor(s.x), Math.floor(s.y), 3); s.seen = true; }
  revealDisc(game, m.exit.x, m.exit.y, 3);
}

function stageCounters(game, elapsed, steps, flasksUsed, embersHeld) {
  game.elapsed = elapsed;
  game.steps = steps;
  game.embersHeld = embersHeld;
  // Oil obeys the economy: budget - elapsed + flask refills + ember refills,
  // capped at the budget the same way live play caps it.
  const refill = flasksUsed * game.theme.flaskOil + embersHeld * game.theme.emberOil;
  game.oil = Math.min(game.oilBudget, Math.max(6, game.oilBudget - elapsed + refill));
}

// helpers.startDepth(levelIndex, mode) builds a fresh run; helpers.setScreen(name).
export function loadShowcaseState(game, kind, helpers) {
  game.showcase = kind;
  if (kind === 'depths') {
    game.progress.unlocked = 8;
    game.progress.stars = [3, 3, 3, 3, 3, 3, 3, 2, 0, 0, 0, 0];
    game.progress.best = game.progress.stars.map((s, i) => (s ? 34 + i * 7 : 0));
    game.selectedLevel = 7;
    helpers.setScreen('depths');
    return;
  }
  if (kind === 'victory') {
    game.progress.unlocked = 12;
    game.progress.stars = [3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3];
    helpers.startDepth(11, 'descent');
    game.explored.fill(1);
    const time = Math.round(game.par * 1.08);
    game.elapsed = time;
    game.steps = game.maze.solution.length + 38;
    game.embersHeld = 3;
    for (const ember of game.maze.embers) ember.taken = true;
    game.player.x = game.maze.exit.x + 0.5;
    game.player.y = game.maze.exit.y + 0.5;
    game.result = {
      stars: 3, time, steps: game.steps, embers: 3, mapPercent: 100,
      note: 'All twelve depths cleared — the Deep Gate stands open.',
    };
    helpers.setScreen('victory');
    game.screenTime = 2.5; // stars fully popped in the staged frame
    return;
  }
  if (kind === 'crystal') {
    helpers.startDepth(8, 'descent');
    // Stand before the first stone gate, key in hand, wraiths on patrol.
    const door = game.maze.doors[0];
    const solution = game.maze.solution;
    const doorAt = solution.findIndex((p) => p.x === door.x && p.y === door.y);
    const stand = solution[Math.max(0, doorAt - 2)];
    game.player.x = stand.x + 0.5;
    game.player.y = stand.y + 0.5;
    game.player.face = door.x >= stand.x ? 1 : -1;
    game.keysHeld = 1;
    if (game.maze.keys[0]) game.maze.keys[0].taken = true;
    revealAlongSolution(game, 0.72, 0.58);
    revealAllEntities(game);
    revealExplored(game);
    stageCounters(game, Math.round(game.par * 0.78), Math.floor(game.maze.solution.length * 1.15), 1, 1);
    helpers.setScreen('play');
    return;
  }
  // Cover: depth 6 (Amberworks) mid-run — two keys, two wraiths, a stone
  // gate and a portal pair on the board, dashing toward the key with a wraith
  // alerted behind. Amber cover vs purple crystal vs ember victory keeps the
  // four collage cells colour-distinct.
  helpers.startDepth(5, 'descent');
  const solution = game.maze.solution;
  // Stand on the solution near the wraith's patrol home so the alerted sentry,
  // the key path band and the exit beacon share the frame.
  const sentryHome = game.maze.sentries[0];
  let at = Math.floor(solution.length * 0.52);
  if (sentryHome) {
    let bestDist = Infinity;
    for (let i = Math.floor(solution.length * 0.3); i < solution.length * 0.75; i++) {
      const d = Math.hypot(solution[i].x - sentryHome.x, solution[i].y - sentryHome.y);
      if (d < bestDist) { bestDist = d; at = i; }
    }
  }
  const stand = solution[at];
  const ahead = solution[Math.min(solution.length - 1, at + 3)];
  game.player.x = stand.x + 0.5;
  game.player.y = stand.y + 0.5;
  game.player.face = ahead.x >= stand.x ? 1 : -1;
  game.player.squash = 1;
  game.player.dashTime = 0.2;
  game.player.trail = [1, 2, 3].map((i) => ({
    x: stand.x + 0.5 - game.player.face * i * 0.55,
    y: stand.y + 0.5,
    face: game.player.face,
    life: 0.34 - i * 0.08,
  }));
  game.keysHeld = 0;
  revealAlongSolution(game, at / solution.length, 0.55);
  revealAllEntities(game);
  revealExplored(game);
  // Alert the nearest wraith and show the click-path band toward the key.
  const sentry = game.maze.sentries[0];
  if (sentry) {
    sentry.state = 'chase';
    sentry.alert = 1;
    sentry.seen = true;
  }
  const key = game.maze.keys.find((k) => !k.taken);
  if (key && helpers.pathTo) {
    const path = helpers.pathTo(key.x, key.y);
    if (path) {
      game.path = path;
      game.waypoint = { x: key.x, y: key.y };
    }
  }
  // Frozen pickup burst beside the dash: motion evidence in a still frame.
  game.particles = Array.from({ length: 14 }, (_, i) => ({
    x: stand.x + 0.5 + Math.cos(i * 2.4) * (0.3 + (i % 4) * 0.16),
    y: stand.y + 0.5 + Math.sin(i * 2.4) * (0.3 + (i % 3) * 0.14),
    vx: 0, vy: 0, life: 0.9, maxLife: 1.1, size: 0.07, color: '#FFC93C',
  }));
  stageCounters(game, 48, 150, 1, 2);
  game.toast = '';
  game.toastUntil = 0;
  helpers.setScreen('play');
}

// The title screen attract: a slow ember drift is handled by screens.js; this
// hook exists so the showcase states and the attract share one entry point.
export function runAttractMode(game, dt) {
  game.time += dt;
}
