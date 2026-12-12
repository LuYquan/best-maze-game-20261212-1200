// sentries.js — fog-wraith patrols, line-of-sight chase, and the touch cost.
import { findPath } from './maze-gen.js';
import { blockedCells } from './player.js';
import * as audio from './audio.js';

export function makeSentries(maze, layer) {
  return maze.sentryPosts.map(({ post, target }) => ({
    x: post.x + 0.5, y: post.y + 0.5, post, target, path: null, pathIndex: 0,
    state: 'patrol', loseTimer: 0, alerted: false, chaseSpeed: 3.8 + layer * 0.15, seen: false,
  }));
}

function hasLineOfSight(game, sentry) {
  const p = game.player;
  const dx = p.x - sentry.x, dy = p.y - sentry.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 4) return false;
  const steps = Math.ceil(dist * 4);
  for (let i = 1; i < steps; i++) {
    const x = sentry.x + (dx * i) / steps;
    const y = sentry.y + (dy * i) / steps;
    const cx = Math.floor(x), cy = Math.floor(y);
    if (game.maze.wall[cy * game.maze.cols + cx]) return false;
  }
  return true;
}

function walkPath(game, sentry, dt, speed) {
  if (!sentry.path || sentry.pathIndex >= sentry.path.length) return true;
  const node = sentry.path[sentry.pathIndex];
  const tx = node.x + 0.5, ty = node.y + 0.5;
  const dx = tx - sentry.x, dy = ty - sentry.y;
  const dist = Math.hypot(dx, dy);
  const step = speed * dt;
  if (dist <= step) { sentry.x = tx; sentry.y = ty; sentry.pathIndex++; }
  else { sentry.x += (dx / dist) * step; sentry.y += (dy / dist) * step; }
  return sentry.pathIndex >= sentry.path.length;
}

function routeTo(game, sentry, cell) {
  const from = { x: Math.floor(sentry.x), y: Math.floor(sentry.y) };
  sentry.path = findPath(game.maze, from, cell, blockedCells(game));
  sentry.pathIndex = sentry.path && sentry.path.length > 1 ? 1 : 0;
}

export function patrolSentries(game, dt) {
  const p = game.player;
  for (const sentry of game.sentries) {
    const sees = hasLineOfSight(game, sentry);
    if (sees && sentry.state !== 'chase') {
      sentry.state = 'chase';
      sentry.alerted = true;
      sentry.seen = true;
      audio.playAlert();
    }
    if (sentry.state === 'chase') {
      if (sees) sentry.loseTimer = 0; else sentry.loseTimer += dt;
      if (sentry.loseTimer > 2.5) {
        sentry.state = 'return';
        sentry.alerted = false;
        routeTo(game, sentry, sentry.post);
      } else {
        routeTo(game, sentry, { x: Math.floor(p.x), y: Math.floor(p.y) });
        walkPath(game, sentry, dt, sentry.chaseSpeed);
      }
    } else if (sentry.state === 'return') {
      if (walkPath(game, sentry, dt, 2.6)) {
        sentry.state = 'patrol';
        routeTo(game, sentry, sentry.target);
      }
    } else {
      if (!sentry.path || walkPath(game, sentry, dt, 2.6)) {
        const dest = (Math.floor(sentry.x) === sentry.target.x && Math.floor(sentry.y) === sentry.target.y)
          ? sentry.post : sentry.target;
        routeTo(game, sentry, dest);
      }
    }
    const dist = Math.hypot(p.x - sentry.x, p.y - sentry.y);
    if (dist < 0.55 && p.invincible <= 0) sentryTouchCost(game, sentry);
  }
}

export function sentryTouchCost(game, sentry) {
  const p = game.player;
  game.oil = Math.max(0, game.oil - 8);
  game.flashRed = 0.5;
  audio.playCaught();
  if (game.keysHeld > 0) {
    game.keysHeld--;
    game.maze.keys.push({ x: Math.floor(p.x), y: Math.floor(p.y), taken: false, dropped: true });
    game.toast = 'The wraith stole your key! -8s oil';
  } else {
    game.toast = 'Caught by a fog wraith! -8s oil';
  }
  game.toastTime = 2.4;
  p.invincible = 1.5;
  // knock back toward the nearest junction: simply push away from the sentry
  const dx = p.x - sentry.x, dy = p.y - sentry.y;
  const dist = Math.max(0.2, Math.hypot(dx, dy));
  const nx = p.x + (dx / dist) * 1.2, ny = p.y + (dy / dist) * 1.2;
  if (!game.maze.wall[Math.floor(ny) * game.maze.cols + Math.floor(nx)]) { p.x = nx; p.y = ny; }
  sentry.state = 'return';
  sentry.alerted = false;
  sentry.x = sentry.post.x + 0.5;
  sentry.y = sentry.post.y + 0.5;
  routeTo(game, sentry, sentry.target);
}
