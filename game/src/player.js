// player.js — movement physics, dash, collision and click-to-walk pathfinding.
// Speed 5.4 cells/s with fast acceleration lerp, corner assist that snaps the
// player to corridor centres, grid AABB collision with wall sliding, and a dash
// (x1.9 for 0.28s, 1.2s cooldown, small oil cost) that never tunnels: at top
// speed a frame moves 0.17 cells, less than the 0.32 collision radius.

import { bfsDistances, idx, pathFromPrev } from './maze-gen.js';

export const PLAYER_SPEED = 5.4;
export const PLAYER_RADIUS = 0.32;

export function createPlayer(start) {
  return {
    x: start.x + 0.5, y: start.y + 0.5,
    vx: 0, vy: 0, face: 1, squash: 0,
    dashTime: 0, dashCooldown: 0, dashDir: { dx: 1, dy: 0 },
    invincible: 0, stepAcc: 0, trail: [],
  };
}

export function tileAt(game, x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tx < 0 || ty < 0 || tx >= game.maze.cols || ty >= game.maze.rows) return 1;
  return game.maze.grid[idx(game.maze.cols, tx, ty)];
}

export function isSolid(game, x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  if (tileAt(game, x, y) === 1) return true;
  for (const door of game.maze.doors) {
    if (!door.open && door.x === tx && door.y === ty) return true;
  }
  return false;
}

function collides(game, x, y) {
  const r = PLAYER_RADIUS;
  return isSolid(game, x - r, y - r) || isSolid(game, x + r, y - r) ||
         isSolid(game, x - r, y + r) || isSolid(game, x + r, y + r);
}

// BFS path over explored floor for click-to-walk; closed gates block unless the
// player carries a key, in which case walking into the gate opens it.
export function findPath(game, fromX, fromY, toX, toY) {
  const { cols, rows, grid } = game.maze;
  const blocked = new Set();
  for (const door of game.maze.doors) {
    if (!door.open && game.keysHeld === 0) blocked.add(idx(cols, door.x, door.y));
  }
  const { dist, prev } = bfsDistances(grid, cols, rows, fromX, fromY, blocked);
  if (dist[idx(cols, toX, toY)] < 0) return null;
  return pathFromPrev(prev, cols, idx(cols, toX, toY));
}

export function dashPlayer(game, dir) {
  const player = game.player;
  if (player.dashCooldown > 0 || player.dashTime > 0) return false;
  const facing = dir || { dx: player.face, dy: 0 };
  player.dashDir = { dx: facing.dx, dy: facing.dy };
  player.dashTime = 0.28;
  player.dashCooldown = 1.2;
  game.path = null;
  game.waypoint = null;
  return true;
}

// Advance the player one frame. want = desired direction or null; returns events
// ({stepped}) so main can play sounds and count steps without owning physics.
export function movePlayer(game, want, dt) {
  const player = game.player;
  const events = { stepped: false, dashed: false };
  player.dashCooldown = Math.max(0, player.dashCooldown - dt);
  player.invincible = Math.max(0, player.invincible - dt);

  let dir = want;
  // Click-to-walk: follow the path band until a direction key overrides it.
  if (!dir && game.path && game.path.length) {
    const node = game.path[0];
    const tx = node.x + 0.5, ty = node.y + 0.5;
    const dx = tx - player.x, dy = ty - player.y;
    if (Math.hypot(dx, dy) < 0.12) {
      game.path.shift();
      if (!game.path.length) game.waypoint = null;
    } else if (Math.abs(dx) > Math.abs(dy)) {
      dir = { dx: Math.sign(dx), dy: 0 };
    } else {
      dir = { dx: 0, dy: Math.sign(dy) };
    }
  }
  if (want) { game.path = null; game.waypoint = null; }

  const dashing = player.dashTime > 0;
  if (dashing) {
    player.dashTime -= dt;
    dir = player.dashDir;
    events.dashed = true;
  }

  const speed = PLAYER_SPEED * (dashing ? 1.9 : 1);
  const targetVx = dir ? dir.dx * speed : 0;
  const targetVy = dir ? dir.dy * speed : 0;
  const blend = Math.min(1, 18 * dt);
  player.vx += (targetVx - player.vx) * blend;
  player.vy += (targetVy - player.vy) * blend;
  if (dir && dir.dx !== 0) player.face = dir.dx;

  // Corner assist: when moving along one axis, ease toward the corridor centre
  // on the other axis so turns never snag on wall corners.
  if (dir && dir.dx !== 0 && dir.dy === 0) {
    const centre = Math.floor(player.y) + 0.5;
    const offset = centre - player.y;
    if (Math.abs(offset) <= 0.35 && !collides(game, player.x, player.y + offset * Math.min(1, 10 * dt))) {
      player.y += offset * Math.min(1, 10 * dt);
    }
  }
  if (dir && dir.dy !== 0 && dir.dx === 0) {
    const centre = Math.floor(player.x) + 0.5;
    const offset = centre - player.x;
    if (Math.abs(offset) <= 0.35 && !collides(game, player.x + offset * Math.min(1, 10 * dt), player.y)) {
      player.x += offset * Math.min(1, 10 * dt);
    }
  }

  const beforeX = player.x, beforeY = player.y;
  const nextX = player.x + player.vx * dt;
  if (!collides(game, nextX, player.y)) player.x = nextX; else player.vx = 0;
  const nextY = player.y + player.vy * dt;
  if (!collides(game, player.x, nextY)) player.y = nextY; else player.vy = 0;

  const moved = Math.hypot(player.x - beforeX, player.y - beforeY);
  player.stepAcc += moved;
  if (player.stepAcc >= 1) {
    player.stepAcc -= 1;
    game.steps += 1;
    events.stepped = true;
  }
  const moving = Math.hypot(player.vx, player.vy) > 0.4;
  player.squash += ((moving ? 1 : 0) - player.squash) * Math.min(1, 12 * dt);
  if (dashing || moving) {
    player.trail.push({ x: player.x, y: player.y, face: player.face, life: dashing ? 0.34 : 0.16 });
    if (player.trail.length > 14) player.trail.shift();
  }
  for (const ghost of player.trail) ghost.life -= dt;
  player.trail = player.trail.filter((ghost) => ghost.life > 0);
  return events;
}
