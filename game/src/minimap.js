// minimap.js — the parchment map that fills cell by cell as you explore.
export const MAP_PANEL = { x: 912, y: 124, w: 352, h: 352 };

export function exploredPercent(game) {
  let seen = 0;
  for (let i = 0; i < game.explored.length; i++) if (game.explored[i]) seen++;
  const total = game.maze.cols * game.maze.rows;
  return Math.round((seen / total) * 100);
}

export function fillMinimap(game) {
  const { maze } = game;
  const p = game.player;
  const radius = 4;
  const pcx = Math.floor(p.x), pcy = Math.floor(p.y);
  let changed = false;
  for (let cy = pcy - radius; cy <= pcy + radius; cy++) {
    for (let cx = pcx - radius; cx <= pcx + radius; cx++) {
      if (cx < 0 || cy < 0 || cx >= maze.cols || cy >= maze.rows) continue;
      if (Math.hypot(cx - pcx, cy - pcy) > radius + 0.4) continue;
      const idx = cy * maze.cols + cx;
      if (!game.explored[idx]) { game.explored[idx] = 1; changed = true; }
    }
  }
  return changed;
}

export function drawMinimap(ctx, game) {
  const { maze } = game;
  const panel = MAP_PANEL;
  ctx.save();
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 14);
  ctx.fillStyle = 'rgba(20,16,12,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FFD98A';
  ctx.font = 'bold 19px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('MAP ' + exploredPercent(game) + '%', panel.x + 16, panel.y + 30);
  ctx.fillStyle = 'rgba(255,240,210,0.6)';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('fills as you go', panel.x + panel.w - 16, panel.y + 30);
  const inner = { x: panel.x + 14, y: panel.y + 44, w: panel.w - 28, h: panel.h - 58 };
  drawParchment(ctx, game, inner);
  ctx.restore();
}

function drawParchment(ctx, game, box) {
  const { maze } = game;
  const cell = Math.min(box.w / maze.cols, box.h / maze.rows);
  const ox = box.x + (box.w - cell * maze.cols) / 2;
  const oy = box.y + (box.h - cell * maze.rows) / 2;
  ctx.fillStyle = '#14100C';
  ctx.fillRect(ox - 3, oy - 3, cell * maze.cols + 6, cell * maze.rows + 6);
  for (let cy = 0; cy < maze.rows; cy++) {
    for (let cx = 0; cx < maze.cols; cx++) {
      if (!game.explored[cy * maze.cols + cx]) continue;
      const px = ox + cx * cell;
      const py = oy + cy * cell;
      if (maze.wall[cy * maze.cols + cx]) {
        ctx.fillStyle = '#3A2E1E';
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
      } else {
        ctx.fillStyle = (cx + cy) % 2 === 0 ? '#E8D8A8' : '#DFCC96';
        ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
      }
    }
  }
  const dot = (cx, cy, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (cx + 0.5) * cell, oy + (cy + 0.5) * cell, Math.max(2.5, cell * r), 0, Math.PI * 2);
    ctx.fill();
  };
  for (const door of maze.doors) if (!door.open) {
    ctx.fillStyle = '#FFC93C';
    ctx.fillRect(ox + door.x * cell + 1, oy + door.y * cell + 1, cell - 2, cell - 2);
  }
  for (const keyItem of maze.keys) if (!keyItem.taken && game.explored[keyItem.y * maze.cols + keyItem.x]) dot(keyItem.x, keyItem.y, '#E8A400', 0.3);
  for (const ember of maze.embers) if (!ember.taken && game.explored[ember.y * maze.cols + ember.x]) dot(ember.x, ember.y, '#FF7A1A', 0.26);
  for (const sentry of game.sentries) if (sentry.seen) dot(Math.floor(sentry.x), Math.floor(sentry.y), '#FF5252', 0.3);
  // exit diamond always marked
  const ex = ox + (maze.exit.x + 0.5) * cell;
  const ey = oy + (maze.exit.y + 0.5) * cell;
  const er = Math.max(5, cell * 0.62);
  ctx.fillStyle = '#19C8E8';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ex, ey - er); ctx.lineTo(ex + er, ey); ctx.lineTo(ex, ey + er); ctx.lineTo(ex - er, ey);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // player dot with pulse ring
  const p = game.player;
  const px = ox + p.x * cell;
  const py = oy + p.y * cell;
  ctx.strokeStyle = 'rgba(255,122,26,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(px, py, Math.max(6, cell * 0.7) + Math.sin(game.time * 5) * 1.5, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#FF7A1A';
  ctx.beginPath(); ctx.arc(px, py, Math.max(3.5, cell * 0.38), 0, Math.PI * 2); ctx.fill();
}

export function drawBigMap(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,6,10,0.86)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.fillStyle = '#FFD98A';
  ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MAP ' + exploredPercent(game) + '% explored', 640, 66);
  drawParchment(ctx, game, { x: 240, y: 96, w: 800, h: 620 });
  ctx.fillStyle = 'rgba(255,240,210,0.75)';
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Tab or click to close', 640, 756);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
