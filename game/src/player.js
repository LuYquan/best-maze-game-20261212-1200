// player.js — movement physics, dashing, collision, and click-to-path waypoint walking.
import { bufferedDirection } from './input.js';
import { findPath, cellKey } from './maze-gen.js';
import * as audio from './audio.js';

export const PLAYER_SPEED = 5.4;
export const PLAYER_RADIUS = 0.32;

export function makePlayer(start) {
  return { x: start.x + 0.5, y: start.y + 0.5, vx: 0, vy: 0, face: 1,
    dashTime: 0, dashCooldown: 0, invincible: 0, stepAcc: 0, squash: 0, waypoint: null, path: null };
}

export function blockedCells(game) {
  const blocked = new Set();
  for (const door of game.maze.doors) if (!door.open) blocked.add(cellKey(door.x, door.y));
  return blocked;
}

function solidAt(game, cx, cy) {
  const maze = game.maze;
  if (cx < 0 || cy < 0 || cx >= maze.cols || cy >= maze.rows) return true;
  if (maze.wall[cy * maze.cols + cx]) return true;
  for (const door of maze.doors) if (!door.open && door.x === cx && door.y === cy) return true;
  return false;
}

function collides(game, x, y) {
  const r = PLAYER_RADIUS;
  return solidAt(game, Math.floor(x - r), Math.floor(y - r)) ||
    solidAt(game, Math.floor(x + r), Math.floor(y - r)) ||
    solidAt(game, Math.floor(x - r), Math.floor(y + r)) ||
    solidAt(game, Math.floor(x + r), Math.floor(y + r));
}

export function movePlayer(game, dt) {
  const p = game.player;
  const theme = game.theme;
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.invincible = Math.max(0, p.invincible - dt);
  let dir = bufferedDirection(game);
  if (dir) { p.path = null; p.waypoint = null; }
  if (!dir && p.path && p.path.length) dir = followPath(game);
  if (game.input.dashQueued) {
    game.input.dashQueued = false;
    if (p.dashCooldown <= 0 && game.state === 'playing') dashPlayer(game);
  }
  const dashing = p.dashTime > 0;
  p.dashTime = Math.max(0, p.dashTime - dt);
  const speed = PLAYER_SPEED * (dashing ? 1.9 : 1);
  const targetVx = dir ? dir[0] * speed : 0;
  const targetVy = dir ? dir[1] * speed : 0;
  const blend = Math.min(1, dt * 18);
  p.vx += (targetVx - p.vx) * blend;
  p.vy += (targetVy - p.vy) * blend;
  if (dir && dir[0]) p.face = dir[0];
  // corner assist: drift toward corridor centre when turning
  if (dir && dir[0] && !dir[1]) p.y += (Math.floor(p.y) + 0.5 - p.y) * Math.min(1, dt * 10);
  if (dir && dir[1] && !dir[0]) p.x += (Math.floor(p.x) + 0.5 - p.x) * Math.min(1, dt * 10);
  const nx = p.x + p.vx * dt;
  if (!collides(game, nx, p.y)) { game.steps += Math.abs(nx - p.x); p.x = nx; } else p.vx = 0;
  const ny = p.y + p.vy * dt;
  if (!collides(game, p.x, ny)) { game.steps += Math.abs(ny - p.y); p.y = ny; } else p.vy = 0;
  p.squash = Math.min(1, Math.hypot(p.vx, p.vy) / PLAYER_SPEED);
  p.stepAcc += Math.hypot(p.vx, p.vy) * dt;
  if (p.stepAcc > 1.5) { p.stepAcc = 0; audio.playStep(); }
  if (dashing && !game.settings.reduceMotion) spawnTrail(game);
  void theme;
}

export function dashPlayer(game) {
  const p = game.player;
  p.dashTime = 0.28;
  p.dashCooldown = 1.2;
  if (game.mode !== 'trial') game.oil = Math.max(0, game.oil - game.theme.dashOil);
  audio.playDash();
}

function followPath(game) {
  const p = game.player;
  while (p.path.length) {
    const node = p.path[0];
    const tx = node.x + 0.5, ty = node.y + 0.5;
    const dx = tx - p.x, dy = ty - p.y;
    if (Math.abs(dx) < 0.08 && Math.abs(dy) < 0.08) { p.path.shift(); continue; }
    return Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
  }
  p.waypoint = null;
  return null;
}

export function setWaypoint(game, cellX, cellY) {
  const p = game.player;
  const from = { x: Math.floor(p.x), y: Math.floor(p.y) };
  const path = findPath(game.maze, from, { x: cellX, y: cellY }, blockedCells(game));
  if (path && path.length > 1) {
    p.path = path.slice(1);
    p.waypoint = { x: cellX, y: cellY };
    return true;
  }
  return false;
}

function spawnTrail(game) {
  const p = game.player;
  game.particles.push({ x: p.x, y: p.y, vx: -p.vx * 0.12, vy: -p.vy * 0.12 - 0.4,
    life: 0.45, maxLife: 0.45, size: 0.16, color: '#FF9F2E', ghost: true, face: p.face });
  if (game.particles.length > 220) game.particles.splice(0, game.particles.length - 220);
}
