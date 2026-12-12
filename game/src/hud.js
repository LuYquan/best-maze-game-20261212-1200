// hud.js — timer, steps, oil bar, objective pill, legend panel, footer.
import { roundRect } from './minimap.js';
import { drawKey, drawEmberStar, drawOilFlask, drawSentry, drawPortalRing } from './sprites.js';

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function chip(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(12,14,20,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function drawHudChips(ctx, game) {
  ctx.save();
  ctx.fillStyle = '#0B0D13';
  ctx.fillRect(0, 0, 1280, 64);
  ctx.fillStyle = 'rgba(255,217,138,0.25)';
  ctx.fillRect(0, 63, 1280, 1);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFB347';
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('EMBERDEEP', 18, 40);
  ctx.fillStyle = 'rgba(255,240,210,0.85)';
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(game.levelLabel, 196, 40);
  // timer chip
  chip(ctx, 520, 10, 150, 44);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(formatTime(game.elapsed), 595, 43);
  // steps chip
  chip(ctx, 682, 10, 150, 44);
  ctx.fillStyle = 'rgba(255,240,210,0.65)';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('STEPS', 724, 40);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(String(Math.floor(game.steps)), 788, 42);
  drawOilBar(ctx, game);
  // keys + embers
  drawKey(ctx, 1096, 32, 15, game.time);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('×' + game.keysHeld, 1118, 41);
  drawEmberStar(ctx, 1172, 32, 13, game.time);
  ctx.fillText(game.embersGot + '/3', 1194, 41);
  ctx.restore();
}

export function drawOilBar(ctx, game) {
  const x = 846, y = 10, w = 218, h = 44;
  chip(ctx, x, y, w, h);
  drawOilFlask(ctx, x + 24, y + 22, 13, game.time);
  const frac = game.mode === 'trial' ? 1 : Math.max(0, Math.min(1, game.oil / game.oilMax));
  const low = game.mode !== 'trial' && game.oil < 10;
  roundRect(ctx, x + 46, y + 13, 104, 18, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  if (frac > 0) {
    roundRect(ctx, x + 46, y + 13, Math.max(18, 104 * frac), 18, 9);
    ctx.fillStyle = low ? (Math.floor(game.time * 6) % 2 ? '#FF5252' : '#FF8A65') : '#FFB627';
    ctx.fill();
  }
  ctx.fillStyle = low ? '#FF8A80' : '#FFFFFF';
  ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(game.mode === 'trial' ? '∞' : Math.ceil(game.oil) + 's', x + 158, y + 38);
}

export function objectiveText(game) {
  const maze = game.maze;
  const closedDoors = maze.doors.filter(d => !d.open).length;
  if (closedDoors > 0 && game.keysHeld === 0) return 'Fetch the gold key';
  if (closedDoors > 0) return 'Open the stone gate';
  return 'Reach the Deep Gate';
}

export function drawObjective(ctx, game) {
  ctx.save();
  roundRect(ctx, 912, 76, 352, 40, 20);
  ctx.fillStyle = 'rgba(255,179,71,0.16)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,179,71,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#FFE3B3';
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('◆ ' + objectiveText(game), 1088, 103);
  ctx.restore();
}

export function drawLegend(ctx, game) {
  const x = 912, y = 488, w = 352, h = 264;
  ctx.save();
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = 'rgba(20,16,12,0.92)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.3)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFD98A';
  ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(game.theme.name + ' — ' + game.theme.rule, x + 18, y + 32);
  ctx.fillStyle = 'rgba(255,240,210,0.75)';
  ctx.font = '15px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(game.theme.ruleText, x + 18, y + 56);
  const rows = [
    ['key', 'Gold key opens a stone gate'],
    ['ember', 'Ember star: +' + game.theme.emberOil + 's oil, 3 for ★★★'],
    ['flask', 'Oil flask: +' + game.theme.oilBonus + 's lantern oil'],
    ['sentry', 'Fog wraith: -8s oil + drop key'],
    ['portal', 'Portal ring: step in to leap'],
  ];
  rows.forEach(([kind, text], i) => {
    const ry = y + 92 + i * 34;
    if (kind === 'key') drawKey(ctx, x + 30, ry - 6, 13, game.time);
    if (kind === 'ember') drawEmberStar(ctx, x + 30, ry - 6, 11, game.time);
    if (kind === 'flask') drawOilFlask(ctx, x + 30, ry - 6, 11, game.time);
    if (kind === 'sentry') drawSentry(ctx, x + 30, ry - 6, 13, game.time, false);
    if (kind === 'portal') drawPortalRing(ctx, x + 30, ry - 6, 26, game.time);
    ctx.fillStyle = 'rgba(255,240,210,0.92)';
    ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(text, x + 58, ry);
  });
  ctx.restore();
}

export function drawFooter(ctx, game) {
  ctx.save();
  ctx.fillStyle = '#0B0D13';
  ctx.fillRect(0, 768, 1280, 32);
  ctx.fillStyle = 'rgba(255,217,138,0.25)';
  ctx.fillRect(0, 768, 1280, 1);
  const features = ['12 depths', 'keys & stone gates', 'fog wraiths', 'portal rings', 'endless descent', 'daily deep'];
  ctx.fillStyle = 'rgba(255,240,210,0.88)';
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(features.join('  ·  '), 18, 791);
  ctx.fillStyle = 'rgba(255,240,210,0.6)';
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('WASD · Click path · Shift dash · Tab map', 1262, 790);
  void game;
  ctx.restore();
}

export function drawToast(ctx, game) {
  if (!game.toast || game.toastTime <= 0) return;
  ctx.save();
  const alpha = Math.min(1, game.toastTime);
  ctx.globalAlpha = alpha;
  ctx.font = 'bold 21px "Segoe UI", system-ui, sans-serif';
  const w = ctx.measureText(game.toast).width + 44;
  roundRect(ctx, 448 - w / 2, 690, w, 42, 21);
  ctx.fillStyle = 'rgba(30,10,10,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,82,82,0.7)';
  ctx.stroke();
  ctx.fillStyle = '#FFD9D9';
  ctx.textAlign = 'center';
  ctx.fillText(game.toast, 448, 718);
  ctx.restore();
}
