// minimap.js — the parchment treasure map that fills cell by cell as you explore.
// Explored floor is warm parchment, walls are ink lines, unexplored is near-black,
// so the fill boundary reads at a glance even in a thumbnail. The exit diamond is
// always shown; keys, gates, embers and seen sentries appear once explored.

import { idx } from './maze-gen.js';
import { exploredPercent } from './render.js';
import { roundRectPath } from './sprites.js';

export const MAP_PANEL = { x: 912, y: 124, w: 352, h: 352 };

export function fillMinimap(ctx, game, panel) {
  const { cols, rows, grid } = game.maze;
  const titleH = 44;
  const inner = { x: panel.x + 14, y: panel.y + titleH, w: panel.w - 28, h: panel.h - titleH - 14 };
  const cell = Math.min(inner.w / cols, inner.h / rows);
  const ox = inner.x + (inner.w - cell * cols) / 2;
  const oy = inner.y + (inner.h - cell * rows) / 2;
  // Panel: dark wood frame, parchment field.
  ctx.fillStyle = '#17110B';
  roundRectPath(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FFD98A';
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`MAP ${exploredPercent(game)}%`, panel.x + 18, panel.y + 24);
  ctx.fillStyle = 'rgba(255,240,210,0.55)';
  ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('fills as you go', panel.x + panel.w - 18, panel.y + 24);
  ctx.fillStyle = '#14100C';
  ctx.fillRect(ox - 4, oy - 4, cell * cols + 8, cell * rows + 8);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!game.explored[idx(cols, x, y)]) continue;
      ctx.fillStyle = grid[idx(cols, x, y)] === 1 ? '#3A2E1E' : '#E8D8A8';
      ctx.fillRect(ox + x * cell, oy + y * cell, Math.ceil(cell), Math.ceil(cell));
    }
  }
  const at = (x, y) => [ox + (x + 0.5) * cell, oy + (y + 0.5) * cell];
  const seen = (x, y) => game.explored[idx(cols, x, y)];
  for (const ember of game.maze.embers) {
    if (ember.taken || !seen(ember.x, ember.y)) continue;
    const [ex, ey] = at(ember.x, ember.y);
    ctx.fillStyle = '#FF9F2E';
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(2.4, cell * 0.30), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const key of game.maze.keys) {
    if (key.taken || !seen(key.x, key.y)) continue;
    const [kx, ky] = at(key.x, key.y);
    ctx.fillStyle = '#FFC93C';
    ctx.strokeStyle = '#7A5410';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(kx, ky, Math.max(3, cell * 0.34), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  for (const door of game.maze.doors) {
    if (door.open || !seen(door.x, door.y)) continue;
    ctx.fillStyle = '#FFC93C';
    const s = Math.max(5, cell * 0.8);
    ctx.fillRect(ox + (door.x + 0.5) * cell - s / 2, oy + (door.y + 0.5) * cell - s / 2, s, s);
  }
  for (const sentry of game.maze.sentries) {
    if (!sentry.seen) continue;
    ctx.fillStyle = '#FF5252';
    ctx.beginPath();
    ctx.arc(ox + sentry.x * cell, oy + sentry.y * cell, Math.max(3, cell * 0.32), 0, Math.PI * 2);
    ctx.fill();
  }
  // Exit diamond: always marked, the brief's "marked exit" promise.
  const [gx, gy] = at(game.maze.exit.x, game.maze.exit.y);
  const r = Math.max(7, cell * 0.72);
  ctx.fillStyle = '#7FE7FF';
  ctx.strokeStyle = '#0B3A47';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(gx, gy - r);
  ctx.lineTo(gx + r * 0.72, gy);
  ctx.lineTo(gx, gy + r);
  ctx.lineTo(gx - r * 0.72, gy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Player: orange dot with a pulsing ring.
  const px = ox + game.player.x * cell, py = oy + game.player.y * cell;
  const pulse = 1 + Math.sin(game.time * 4.5) * 0.25;
  ctx.strokeStyle = 'rgba(255,122,26,0.85)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(6, cell * 0.62) * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#FF7A1A';
  ctx.strokeStyle = '#2A1208';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(3.6, cell * 0.38), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  return { ox, oy, cell };
}

export function drawMinimap(ctx, game) {
  return fillMinimap(ctx, game, MAP_PANEL);
}

// Tab / click overlay: the same parchment map, big enough to plan a route.
export function drawBigMap(ctx, game) {
  ctx.fillStyle = 'rgba(6,5,10,0.82)';
  ctx.fillRect(0, 0, 1280, 800);
  fillMinimap(ctx, game, { x: 290, y: 90, w: 700, h: 620 });
  ctx.fillStyle = 'rgba(255,240,210,0.8)';
  ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Tab or click to close', 640, 748);
}
