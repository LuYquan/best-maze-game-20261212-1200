// showcase.js — deterministic staged states for screenshots and the title attract mode.
// Entities stay where the generator put them; only the player position, explored mask,
// and HUD counters are staged, and counters follow the game's own par/oil formulas.
import { LEVELS } from './levels.js';
import { bfs } from './maze-gen.js';

export function loadShowcaseState(game, shot) {
  game.showcase = shot;
  game.frozenTime = 12.4;
  if (shot === 'depths') {
    game.progress = { unlocked: 9, stars: { 0: 3, 1: 3, 2: 3, 3: 3, 4: 2, 5: 3, 6: 3 }, best: {}, endlessBest: 5, dailyBest: {} };
    game.setState('select');
    return;
  }
  if (shot === 'victory') {
    game.startLevel(11, 'descent');
    exploreAll(game);
    const par = game.maze.par;
    game.elapsed = Math.round(par * 1.12);
    game.steps = game.maze.solution.length * 1.18;
    game.embersGot = 3;
    game.result = { stars: 3, seconds: game.elapsed, steps: game.steps, embers: 3,
      mapPercent: 100, par, best: game.elapsed, finalDepth: true, hasNext: false, modifiers: '' };
    game.player.x = game.maze.exit.x + 0.5;
    game.player.y = game.maze.exit.y + 0.5;
    game.setState('victory');
    game.stateTime = 2;
    return;
  }
  if (shot === 'crystal') {
    game.startLevel(8, 'descent');
    stageMidRun(game, 0.72);
    return;
  }
  // cover: depth 5 amberworks, mid-run dash toward the key
  game.startLevel(4, 'descent');
  stageMidRun(game, 0.55);
  const p = game.player;
  p.squash = 1;
  p.face = 1;
  // dash ghost trail + ember burst, frozen mid-motion
  for (let i = 1; i <= 3; i++) {
    game.particles.push({ x: p.x - i * 0.55, y: p.y, vx: 0, vy: 0, life: 0.45, maxLife: 0.45,
      size: 0.3 - i * 0.06, color: '#FF9F2E', ghost: true });
  }
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2;
    game.particles.push({ x: p.x + Math.cos(angle) * 0.7, y: p.y + Math.sin(angle) * 0.7,
      vx: 0, vy: 0, life: 0.8, maxLife: 0.9, size: 0.11, color: '#FFC93C' });
  }
  // waypoint path toward the key shows mouse routing
  const keyItem = game.maze.keys.find(k => !k.taken);
  if (keyItem) game.setWaypointTo(keyItem.x, keyItem.y);
}

function stageMidRun(game, fraction) {
  const maze = game.maze;
  const solution = maze.solution;
  const idx = Math.floor(solution.length * fraction);
  const cell = solution[idx];
  game.player.x = cell.x + 0.5;
  game.player.y = cell.y + 0.5;
  // explored mask: everything within reach of the walked solution prefix
  game.explored.fill(0);
  for (let i = 0; i <= idx; i++) {
    const c = solution[i];
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
      const x = c.x + dx, y = c.y + dy;
      if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) continue;
      if (Math.hypot(dx, dy) > 5.4) continue;
      game.explored[y * maze.cols + x] = 1;
    }
  }
  // counters from the game's own formulas
  game.elapsed = Math.round(maze.par * fraction);
  game.steps = Math.round(idx * 2.3);
  game.embersGot = 2;
  const flasksUsed = 1;
  game.oil = Math.min(game.oilMax, Math.max(12, Math.round(maze.oilBudget - game.elapsed * game.theme.oilDrain +
    flasksUsed * game.theme.oilBonus + game.embersGot * game.theme.emberOil)));
  game.keysHeld = 1;
  // nearest sentry alerted, closing in
  if (game.sentries.length) {
    const sentry = game.sentries[0];
    const dist = bfs(maze.wall, maze.cols, maze.rows, cell, null);
    let bestCell = null, bestDist = 1e9;
    for (let y = 1; y < maze.rows - 1; y++) for (let x = 1; x < maze.cols - 1; x++) {
      const d = dist[y * maze.cols + x];
      if (d >= 3 && d <= 5 && d < bestDist && x < cell.x) { bestDist = d; bestCell = { x, y }; }
    }
    if (bestCell) {
      sentry.x = bestCell.x + 0.5;
      sentry.y = bestCell.y + 0.5;
      sentry.alerted = true;
      sentry.seen = true;
      sentry.state = 'chase';
    }
  }
  game.setState('playing');
}

function exploreAll(game) {
  game.explored.fill(1);
}

export function runAttractMode(game) {
  // title screen backdrop uses the depth-5 maze explored partway
  game.startLevel(4, 'descent');
  stageMidRun(game, 0.4);
  game.setState('title');
}

export const SHOWCASE_LEVELS = LEVELS.length;
