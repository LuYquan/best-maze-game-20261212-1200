// hud.js — top bar chips, lamp-oil bar, objective pill, legend panel and footer.
// Every readout is a rounded pill (icon + number) so a still frame reads as a
// finished game: title and depth, timer, steps, oil, keys, ember stars.

import { drawEmberStar, drawGoldKey, drawOilFlask, drawPortalRing, drawSentry, roundRectPath } from './sprites.js';

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function chip(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,13,20,0.82)';
  roundRectPath(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.32)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

export function drawDepthDots(ctx, game, x, y) {
  // Twelve depth pips: cleared depths burn gold, the current one rings bright.
  for (let i = 0; i < 12; i++) {
    const cx = x + i * 17 + Math.floor(i / 3) * 7;
    const cleared = game.mode === 'descent' ? i < game.levelIndex : i < (game.progress.unlocked - 1);
    const current = game.mode === 'descent' && i === game.levelIndex;
    ctx.beginPath();
    ctx.arc(cx, y, current ? 5.5 : 4.2, 0, Math.PI * 2);
    ctx.fillStyle = cleared ? '#FFC93C' : (current ? '#FF7A1A' : 'rgba(255,240,210,0.28)');
    ctx.fill();
    if (current) {
      ctx.strokeStyle = '#FFE9C4';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  }
}

export function drawIntroBanner(ctx, game) {
  // Layer identity card for the first seconds of a depth: where you are and
  // which rule this layer plays by.
  if (game.screen !== 'play' || game.showcase || game.screenTime > 2.6) return;
  const alpha = Math.min(1, game.screenTime / 0.3, (2.6 - game.screenTime) / 0.5);
  ctx.save();
  ctx.globalAlpha = Math.max(0, alpha);
  const w = 560, x = 448 - w / 2, y = 84;
  ctx.fillStyle = 'rgba(16,12,10,0.92)';
  roundRectPath(ctx, x, y, w, 76, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,60,0.65)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFB347';
  ctx.font = 'bold 27px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(game.depthLabel, 448, y + 26);
  ctx.fillStyle = '#FFE9C4';
  ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${game.theme.rule} — ${game.theme.ruleText}`, 448, y + 55);
  ctx.restore();
}

export function drawHudChips(ctx, game) {
  ctx.fillStyle = '#0B0D13';
  ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = 'rgba(255,217,138,0.25)';
  ctx.fillRect(0, 63, 1280, 1);
  ctx.textBaseline = 'middle';
  // Wordmark + depth label.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFB347';
  ctx.font = 'bold 27px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('EMBERDEEP', 18, 33);
  ctx.fillStyle = 'rgba(255,240,210,0.88)';
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(game.depthLabel, 196, 24);
  drawDepthDots(ctx, game, 200, 50);
  // Timer chip.
  chip(ctx, 520, 10, 150, 44);
  ctx.fillStyle = '#FFF6E8';
  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(formatTime(game.elapsed), 595, 33);
  // Steps chip.
  chip(ctx, 682, 10, 150, 44);
  ctx.fillStyle = 'rgba(255,240,210,0.62)';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('STEPS', 724, 33);
  ctx.fillStyle = '#FFF6E8';
  ctx.font = 'bold 27px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(game.steps), 788, 33);
  // Oil bar chip.
  chip(ctx, 844, 10, 196, 44);
  drawOilBar(ctx, game, 862, 32, 104);
  // Keys and embers.
  drawGoldKey(ctx, 1072, 30, 30, game.time);
  ctx.fillStyle = '#FFF6E8';
  ctx.font = 'bold 25px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`×${game.keysHeld}`, 1092, 33);
  drawEmberStar(ctx, 1162, 31, 34, game.time);
  ctx.fillText(`${game.embersHeld}/3`, 1184, 33);
}

export function drawOilBar(ctx, game, x, cy, w) {
  const infinite = game.mode === 'trial';
  const frac = infinite ? 1 : Math.max(0, Math.min(1, game.oil / game.oilBudget));
  const low = !infinite && game.oil < 10;
  drawOilFlask(ctx, x - 2, cy - 1, 26, game.time);
  ctx.fillStyle = 'rgba(255,240,210,0.18)';
  roundRectPath(ctx, x + 16, cy - 8, w, 16, 8);
  ctx.fill();
  const grad = ctx.createLinearGradient(x + 16, 0, x + 16 + w, 0);
  if (low) {
    grad.addColorStop(0, '#FF5252');
    grad.addColorStop(1, '#FF8A5C');
  } else {
    grad.addColorStop(0, '#FF7A1A');
    grad.addColorStop(1, '#FFC93C');
  }
  ctx.fillStyle = grad;
  if (frac > 0.01) {
    roundRectPath(ctx, x + 16, cy - 8, Math.max(14, w * frac), 16, 8);
    ctx.fill();
  }
  ctx.fillStyle = low && Math.floor(game.time * 4) % 2 === 0 ? '#FF8A8A' : '#FFF6E8';
  ctx.font = 'bold 21px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(infinite ? '∞' : `${Math.ceil(game.oil)}s`, x + 24 + w, cy + 1);
  if (game.theme.oilDrain > 1) {
    ctx.fillStyle = '#FF6B35';
    ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('HEAT', x + 16, cy + 18);
  }
}

export function objectiveText(game) {
  if (game.screen === 'victory') return 'Depth cleared — gate open';
  if (game.screen === 'defeat') return 'The lamp went out';
  const closedDoors = game.maze.doors.filter((d) => !d.open).length;
  const keysWaiting = game.maze.keys.filter((k) => !k.taken).length;
  if (closedDoors > 0 && game.keysHeld === 0 && keysWaiting > 0) return 'Fetch the gold key';
  if (closedDoors > 0 && game.keysHeld > 0) return 'Open the stone gate';
  return 'Reach the Deep Gate';
}

export function drawObjective(ctx, game) {
  const x = 912, y = 76, w = 352, h = 40;
  ctx.fillStyle = 'rgba(32,24,14,0.92)';
  roundRectPath(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,60,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#7FE7FF';
  ctx.save();
  ctx.translate(x + 30, y + h / 2);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-6, -6, 12, 12);
  ctx.restore();
  ctx.fillStyle = '#FFE9C4';
  ctx.font = 'bold 21px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(objectiveText(game), x + 52, y + h / 2 + 1);
}

export function drawLegend(ctx, game) {
  const x = 912, y = 488, w = 352, h = 264;
  ctx.fillStyle = '#17110B';
  roundRectPath(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.30)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFD98A';
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`${game.theme.name} — ${game.theme.rule}`, x + 18, y + 28);
  ctx.fillStyle = 'rgba(255,240,210,0.72)';
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(game.theme.ruleText, x + 18, y + 54);
  const rows = [
    ['key', 'Gold key opens a stone gate'],
    ['ember', `Ember star: +${game.theme.emberOil}s oil, 3 for ★★★`],
    ['flask', `Oil flask: +${game.theme.flaskOil}s lantern oil`],
    ['sentry', 'Fog wraith: -8s + drop key'],
    ['portal', 'Portal ring: step in to leap'],
  ];
  rows.forEach(([kind, text], i) => {
    const ry = y + 86 + i * 31;
    const ix = x + 30;
    if (kind === 'key') drawGoldKey(ctx, ix, ry, 26, game.time);
    if (kind === 'ember') drawEmberStar(ctx, ix, ry, 28, game.time);
    if (kind === 'flask') drawOilFlask(ctx, ix, ry, 26, game.time);
    if (kind === 'sentry') drawSentry(ctx, ix, ry, 27, game.time, false, i);
    if (kind === 'portal') drawPortalRing(ctx, ix, ry - 4, 34, game.time);
    ctx.fillStyle = 'rgba(255,246,232,0.92)';
    ctx.font = 'bold 16.5px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(text, x + 58, ry + 1);
  });
  ctx.fillStyle = '#FFC93C';
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('12 DEPTHS · 4 LAYERS · 3 MODES · 36 ★', x + w / 2, y + h - 17);
  ctx.textAlign = 'left';
}

export function drawFooter(ctx, game) {
  ctx.fillStyle = '#0B0D13';
  ctx.fillRect(0, 768, 1280, 32);
  ctx.fillStyle = 'rgba(255,217,138,0.25)';
  ctx.fillRect(0, 768, 1280, 1);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,240,210,0.94)';
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('12 depths · 4 layers · 3 modes · keys & gates · fog wraiths · portals · endless · daily', 18, 785);
  ctx.fillStyle = 'rgba(255,240,210,0.60)';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD move · Click path · Shift dash · Tab map', 1262, 785);
}

export function drawToast(ctx, game) {
  if (!game.toast || game.time > game.toastUntil) return;
  const remain = game.toastUntil - game.time;
  ctx.save();
  ctx.globalAlpha = Math.min(1, remain / 0.4);
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(game.toast).width + 48;
  const x = 448 - w / 2, y = 92;
  ctx.fillStyle = 'rgba(20,14,10,0.90)';
  roundRectPath(ctx, x, y, w, 42, 21);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,60,0.6)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#FFE9C4';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(game.toast, 448, y + 22);
  ctx.restore();
}

export function drawHintChip(ctx, game, text) {
  ctx.save();
  ctx.font = 'bold 19px "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(text).width + 44;
  const x = 448 - w / 2, y = 700;
  ctx.fillStyle = 'rgba(16,13,20,0.88)';
  roundRectPath(ctx, x, y, w, 40, 20);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#FFF6E8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 448, y + 21);
  ctx.restore();
}
