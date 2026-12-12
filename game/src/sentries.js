// sentries.js — fog-wraith patrols, line-of-sight chase and the touch cost.
// Patrol 2.6 cells/s between two corridor nodes; sight is a 4-cell straight line
// with no wall between; chase speed grows with depth layer; losing sight for 2.5s
// sends the wraith back to patrol. A touch costs 8s of lamp oil, drops a carried
// key at the player's feet, knocks the player back and grants 1.5s of mercy.

import { bfsDistances, idx, pathFromPrev } from './maze-gen.js';

export const SENTRY_TOUCH_OIL = 8;

export function hasLineOfSight(game, ax, ay, bx, by) {
  const dist = Math.hypot(bx - ax, by - ay);
  if (dist > 4) return false;
  const steps = Math.ceil(dist * 4);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = Math.floor(ax + (bx - ax) * t);
    const y = Math.floor(ay + (by - ay) * t);
    if (game.maze.grid[idx(game.maze.cols, x, y)] === 1) return false;
    for (const door of game.maze.doors) {
      if (!door.open && door.x === x && door.y === y) return false;
    }
  }
  return true;
}

function routeTo(game, sentry, tx, ty) {
  const { cols, rows, grid } = game.maze;
  const blocked = new Set(game.maze.doors.filter((d) => !d.open).map((d) => idx(cols, d.x, d.y)));
  const sx = Math.floor(sentry.x), sy = Math.floor(sentry.y);
  const { dist, prev } = bfsDistances(grid, cols, rows, sx, sy, blocked);
  if (dist[idx(cols, tx, ty)] < 0) { sentry.path = []; return; }
  sentry.path = pathFromPrev(prev, cols, idx(cols, tx, ty)).slice(1);
}

function followPath(sentry, speed, dt) {
  if (!sentry.path.length) return true;
  const node = sentry.path[0];
  const tx = node.x + 0.5, ty = node.y + 0.5;
  const dx = tx - sentry.x, dy = ty - sentry.y;
  const dist = Math.hypot(dx, dy);
  const step = speed * dt;
  if (dist <= step) {
    sentry.x = tx; sentry.y = ty;
    sentry.path.shift();
  } else {
    sentry.x += (dx / dist) * step;
    sentry.y += (dy / dist) * step;
  }
  return sentry.path.length === 0;
}

// Returns 'alert' the frame a wraith first spots the player, 'touch' on contact.
export function patrolSentries(game, dt) {
  const events = [];
  const player = game.player;
  const chaseSpeed = 3.8 + game.layer * 0.15;
  for (const sentry of game.maze.sentries) {
    const sees = hasLineOfSight(game, sentry.x, sentry.y, player.x, player.y);
    if (sees && sentry.state !== 'chase') {
      sentry.state = 'chase';
      sentry.alert = 1;
      sentry.seen = true;
      events.push('alert');
    }
    if (sees) {
      sentry.loseTimer = 0;
      sentry.repath = (sentry.repath || 0) - dt;
      if (sentry.repath <= 0) {
        routeTo(game, sentry, Math.floor(player.x), Math.floor(player.y));
        sentry.repath = 0.35;
      }
      followPath(sentry, chaseSpeed, dt);
    } else if (sentry.state === 'chase') {
      sentry.loseTimer += dt;
      followPath(sentry, chaseSpeed * 0.85, dt);
      if (sentry.loseTimer > 2.5) {
        sentry.state = 'patrol';
        sentry.alert = 0;
        sentry.target = sentry.home;
        routeTo(game, sentry, sentry.target.x, sentry.target.y);
      }
    } else {
      if (!sentry.path.length) {
        sentry.target = sentry.target === sentry.home ? sentry.far : sentry.home;
        routeTo(game, sentry, sentry.target.x, sentry.target.y);
      }
      followPath(sentry, 2.6, dt);
    }
    sentry.alert = Math.max(0, sentry.alert - dt * 0.5);
    const dist = Math.hypot(sentry.x - player.x, sentry.y - player.y);
    if (dist < 0.55 && player.invincible <= 0 && game.screen === 'play') {
      events.push('touch');
      sentryTouchCost(game, sentry);
    }
  }
  return events;
}

// The cost of being caught: oil, a dropped key, knockback, mercy window, and the
// wraith drifts back to its patrol home so the same corridor is not a death loop.
export function sentryTouchCost(game, sentry) {
  const player = game.player;
  if (game.mode !== 'trial') game.oil = Math.max(0, game.oil - SENTRY_TOUCH_OIL);
  if (game.keysHeld > 0) {
    game.keysHeld -= 1;
    game.maze.keys.push({
      x: Math.floor(player.x), y: Math.floor(player.y), taken: false, dropped: true,
    });
    game.toast = 'The wraith knocked your key loose!';
  } else {
    game.toast = 'Caught! The wraith drinks your lantern oil.';
  }
  game.toastUntil = game.time + 2.4;
  const dx = player.x - sentry.x, dy = player.y - sentry.y;
  const dist = Math.hypot(dx, dy) || 1;
  player.vx = (dx / dist) * 7;
  player.vy = (dy / dist) * 7;
  player.invincible = 1.5;
  game.shake = Math.max(game.shake, 0.35);
  game.flashRed = 0.5;
  sentry.state = 'patrol';
  sentry.alert = 0;
  sentry.x = sentry.home.x + 0.5;
  sentry.y = sentry.home.y + 0.5;
  sentry.path = [];
  sentry.target = sentry.far;
}
