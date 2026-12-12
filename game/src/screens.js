// screens.js — title, depth-select cross-section, victory, defeat, pause.
import { THEMES, levelName } from './levels.js';
import { roundRect } from './minimap.js';
import { formatTime } from './hud.js';
import { drawEmberSprite, drawExitGate } from './sprites.js';
import { totalStars } from './save.js';

export function button(ctx, game, id, x, y, w, h, label, opts = {}) {
  const hover = game.mouse && game.mouse.x >= x && game.mouse.x <= x + w && game.mouse.y >= y && game.mouse.y <= y + h;
  game.buttons.push({ id, x, y, w, h });
  ctx.save();
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = opts.primary ? (hover ? '#FF9F2E' : '#F5821F') : (hover ? 'rgba(255,217,138,0.22)' : 'rgba(255,217,138,0.1)');
  ctx.fill();
  ctx.strokeStyle = opts.primary ? '#FFD98A' : 'rgba(255,217,138,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = opts.primary ? '#2A1208' : '#FFE3B3';
  ctx.font = 'bold ' + (opts.font || 24) + 'px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h / 2 + (opts.font || 24) * 0.36);
  ctx.restore();
  return hover;
}

export function drawTitleScreen(ctx, game) {
  const t = game.time;
  ctx.save();
  const bg = ctx.createLinearGradient(0, 0, 0, 800);
  bg.addColorStop(0, '#0A1410');
  bg.addColorStop(0.45, '#1C1408');
  bg.addColorStop(0.75, '#170E24');
  bg.addColorStop(1, '#1F0D08');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 800);
  // drifting embers
  for (let i = 0; i < 46; i++) {
    const ex = ((i * 173 + t * (14 + (i % 5) * 6)) % 1340) - 30;
    const ey = 780 - ((i * 97 + t * (22 + (i % 7) * 5)) % 800);
    ctx.fillStyle = 'rgba(255,' + (140 + (i % 4) * 26) + ',60,' + (0.25 + (i % 3) * 0.2) + ')';
    ctx.beginPath(); ctx.arc(ex, ey, 2 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
  drawExitGate(ctx, 1052, 430, 92, t);
  drawEmberSprite(ctx, 300, 452, 74, t, { squash: 0.4, face: 1 });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFB347';
  ctx.font = 'bold 104px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = 'rgba(255,122,26,0.65)';
  ctx.shadowBlur = 34;
  ctx.fillText('EMBERDEEP', 640, 196);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#FFE3B3';
  ctx.font = 'bold 27px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('A lantern-lit maze descent — the map fills as you go', 640, 248);
  ctx.fillStyle = 'rgba(255,240,210,0.78)';
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('12 depths · keys & stone gates · fog wraiths · portal rings · endless descent · daily deep', 640, 292);
  game.buttons = [];
  button(ctx, game, 'play', 490, 348, 300, 66, '▶  DESCEND', { primary: true, font: 30 });
  button(ctx, game, 'select', 490, 432, 300, 56, 'Depth Select', { font: 24 });
  button(ctx, game, 'how', 490, 504, 300, 56, 'How to Play', { font: 24 });
  ctx.fillStyle = 'rgba(255,240,210,0.65)';
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WASD / arrows move · Click sets a path · Shift dash · Tab map · M ' + (game.settings.muted ? 'unmute' : 'mute'), 640, 628);
  const stars = totalStars(game.progress);
  if (stars > 0) {
    ctx.fillStyle = '#FFD98A';
    ctx.font = 'bold 21px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('★ ' + stars + '/36 depths lit', 640, 676);
  }
  ctx.restore();
}

export function drawHowTo(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,6,10,0.92)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFB347';
  ctx.font = 'bold 52px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('HOW TO PLAY', 640, 110);
  const lines = [
    'You are an ember sprite with a lantern. Reach the glowing Deep Gate',
    'before your oil runs out — every second and every dash burns oil.',
    '',
    'The parchment map fills cell by cell as you explore. The exit is',
    'always marked with a cyan diamond; keys, gates and wraiths appear',
    'once seen. Click any explored cell to walk a dashed path there.',
    '',
    'Gold keys open stone gates. Ember stars in dead ends refill oil.',
    'Fog wraiths patrol the dark: caught means -8s oil and a dropped key.',
    'Portal rings leap across the maze. Each layer bends the rules.',
    '',
    '★★ beat par time · ★★★ gather all 3 embers near par',
  ];
  ctx.fillStyle = '#FFE3B3';
  ctx.font = '23px "Segoe UI", system-ui, sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, 640, 186 + i * 36));
  game.buttons = [];
  button(ctx, game, 'back-title', 520, 660, 240, 58, 'Back', { primary: true });
  ctx.restore();
}

const BAND_COLORS = ['#2E5A42', '#7A4A1E', '#53347E', '#7A3520'];

export function drawDepthSelect(ctx, game) {
  ctx.save();
  ctx.fillStyle = '#0B0D13';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFB347';
  ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('EMBERDEEP', 56, 92);
  ctx.fillStyle = '#FFE3B3';
  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('12 DEPTHS · 3 MODES', 58, 140);
  const stars = totalStars(game.progress);
  const cleared = Object.keys(game.progress.stars).length;
  ctx.fillStyle = '#FFD98A';
  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('★ ' + stars + '/36 · DEPTHS CLEARED ' + cleared + '/12', 58, 192);
  drawEmberSprite(ctx, 700, 118, 44, game.time, { squash: 0.3, face: 1 });
  game.buttons = [];
  // depth bands
  for (let layer = 0; layer < 4; layer++) {
    const by = 224 + layer * 118;
    roundRect(ctx, 56, by, 760, 104, 16);
    const grad = ctx.createLinearGradient(56, by, 816, by);
    grad.addColorStop(0, BAND_COLORS[layer]);
    grad.addColorStop(1, 'rgba(10,10,14,0.9)');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 21px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(['I', 'II', 'III', 'IV'][layer] + ' · ' + THEMES[layer].name, 80, by + 38);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(THEMES[layer].rule.toUpperCase(), 80, by + 62);
    for (let i = 0; i < 3; i++) {
      const level = layer * 3 + i;
      const cx = 430 + i * 128;
      const cy = by + 50;
      const unlocked = level < game.progress.unlocked || game.showcase;
      const levelStars = game.progress.stars[level] || 0;
      const hover = game.mouse && Math.hypot(game.mouse.x - cx, game.mouse.y - cy) < 40;
      if (unlocked) game.buttons.push({ id: 'level-' + level, x: cx - 40, y: cy - 40, w: 80, h: 80 });
      ctx.beginPath(); ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fillStyle = unlocked ? (hover ? '#FF9F2E' : '#F5821F') : 'rgba(255,255,255,0.12)';
      ctx.fill();
      ctx.strokeStyle = unlocked ? '#FFD98A' : 'rgba(255,255,255,0.25)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.fillStyle = unlocked ? '#2A1208' : 'rgba(255,255,255,0.5)';
      ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(unlocked ? String(level + 1) : '🔒', cx, cy + 11);
      ctx.font = 'bold 19px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = '#FFD98A';
      ctx.fillText('★★★'.slice(0, levelStars) + '☆☆☆'.slice(0, 3 - levelStars), cx, cy + 58);
      ctx.textAlign = 'left';
    }
  }
  // mode cards
  const modes = [
    ['mode-trial', 'TIME TRIAL', 'Race a cleared depth,\noil never runs out'],
    ['mode-endless', 'ENDLESS DESCENT', 'Procedural depths,\nhow deep can you go?'],
    ['mode-daily', 'DAILY DEEP', 'One seeded maze\nevery day'],
  ];
  modes.forEach(([id, title, body], i) => {
    const x = 848, y = 224 + i * 118;
    const hover = game.mouse && game.mouse.x >= x && game.mouse.x <= x + 376 && game.mouse.y >= y && game.mouse.y <= y + 104;
    game.buttons.push({ id, x, y, w: 376, h: 104 });
    roundRect(ctx, x, y, 376, 104, 16);
    ctx.fillStyle = hover ? 'rgba(255,159,46,0.24)' : 'rgba(255,217,138,0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFB347';
    ctx.font = 'bold 27px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(title, x + 24, y + 44);
    ctx.fillStyle = 'rgba(255,240,210,0.85)';
    ctx.font = '18px "Segoe UI", system-ui, sans-serif';
    body.split('\n').forEach((line, li) => ctx.fillText(line, x + 24, y + 74 + li * 24));
  });
  // challenge modifier chips
  const chips = [['mod-darkness', 'DARKNESS'], ['mod-haste', 'HASTE']];
  chips.forEach(([id, label], i) => {
    const x = 848 + i * 192, y = 584;
    const active = id === 'mod-darkness' ? game.modifiers.darkness : game.modifiers.haste;
    game.buttons.push({ id, x, y, w: 184, h: 46 });
    roundRect(ctx, x, y, 184, 46, 23);
    ctx.fillStyle = active ? '#B388FF' : 'rgba(255,255,255,0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(179,136,255,0.7)';
    ctx.stroke();
    ctx.fillStyle = active ? '#1D1430' : 'rgba(255,240,210,0.8)';
    ctx.font = 'bold 19px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText((active ? '● ' : '○ ') + label, x + 92, y + 30);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = 'rgba(255,240,210,0.6)';
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Challenge modifiers apply to the next run', 848, 662);
  button(ctx, game, 'back-title', 56, 716, 200, 52, '← Title', { font: 21 });
  ctx.restore();
}

export function drawVictory(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,10,14,0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  const result = game.result;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#BFF3FF';
  ctx.font = 'bold 58px "Segoe UI", system-ui, sans-serif';
  ctx.shadowColor = 'rgba(127,231,255,0.8)';
  ctx.shadowBlur = 26;
  ctx.fillText(result.finalDepth ? 'THE DEEP GATE OPENS' : 'DEPTH CLEARED', 640, 168);
  ctx.shadowBlur = 0;
  // big stars
  for (let i = 0; i < 3; i++) {
    const sx = 640 + (i - 1) * 170;
    const sy = 300 + (i === 1 ? -26 : 0);
    const earned = i < result.stars;
    const pop = Math.min(1, Math.max(0, (game.stateTime - 0.25 - i * 0.28) * 3));
    drawBigStar(ctx, sx, sy, 72 * (0.6 + pop * 0.4), earned);
  }
  ctx.fillStyle = '#FFE3B3';
  ctx.font = 'bold 27px "Segoe UI", system-ui, sans-serif';
  const stats = 'Time ' + formatTime(result.seconds) + '   ·   Steps ' + Math.floor(result.steps) +
    '   ·   Embers ' + result.embers + '/3   ·   Map ' + result.mapPercent + '%';
  ctx.fillText(stats, 640, 452);
  ctx.fillStyle = 'rgba(255,240,210,0.75)';
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Par ' + formatTime(result.par) + (result.best ? '   ·   Best ' + formatTime(result.best) : '') +
    (result.modifiers ? '   ·   ' + result.modifiers : ''), 640, 492);
  drawEmberSprite(ctx, 640, 580, 40, game.time, { squash: 0.8, face: 1 });
  game.buttons = [];
  if (result.hasNext) button(ctx, game, 'next-level', 400, 648, 220, 60, 'Next Depth ▶', { primary: true, font: 24 });
  button(ctx, game, 'replay', result.hasNext ? 648 : 500, 648, 180, 60, 'Replay', { font: 24 });
  button(ctx, game, 'to-select', result.hasNext ? 856 : 700, 648, 180, 60, 'Depths', { font: 24 });
  ctx.restore();
}

function drawBigStar(ctx, x, y, size, earned) {
  ctx.save();
  ctx.translate(x, y);
  if (earned) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, size * 1.9);
    glow.addColorStop(0, 'rgba(255,201,60,0.55)');
    glow.addColorStop(1, 'rgba(255,201,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, size * 1.9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i / 10) * Math.PI * 2;
    const r = i % 2 === 0 ? size : size * 0.45;
    const px = Math.cos(angle) * r, py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = earned ? '#FFC93C' : 'rgba(255,255,255,0.14)';
  ctx.fill();
  ctx.strokeStyle = earned ? '#B97E00' : 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

export function drawDefeat(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,4,6,0.8)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FF8A80';
  ctx.font = 'bold 58px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('THE LANTERN DIES', 640, 240);
  ctx.fillStyle = '#FFE3B3';
  ctx.font = '24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(game.result && game.result.reason ? game.result.reason : 'Out of oil in the dark.', 640, 300);
  ctx.fillStyle = 'rgba(255,240,210,0.75)';
  ctx.font = '21px "Segoe UI", system-ui, sans-serif';
  if (game.result) {
    ctx.fillText('Survived ' + formatTime(game.result.seconds) + ' · Steps ' + Math.floor(game.result.steps) +
      ' · Map ' + game.result.mapPercent + '% explored', 640, 348);
  }
  drawEmberSprite(ctx, 640, 470, 42, game.time, { squash: 0, face: 1 });
  game.buttons = [];
  button(ctx, game, 'replay', 460, 580, 220, 62, 'Try Again', { primary: true, font: 26 });
  button(ctx, game, 'to-select', 712, 580, 220, 62, 'Depths', { font: 26 });
  ctx.restore();
}

export function drawPause(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(5,6,10,0.78)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFB347';
  ctx.font = 'bold 56px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', 640, 220);
  ctx.fillStyle = 'rgba(255,240,210,0.8)';
  ctx.font = '21px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(levelName(game.levelIndex) + ' · ' + game.theme.rule + ': ' + game.theme.ruleText, 640, 268);
  game.buttons = [];
  button(ctx, game, 'resume', 500, 330, 280, 60, 'Resume', { primary: true });
  button(ctx, game, 'replay', 500, 408, 280, 56, 'Restart Depth', {});
  button(ctx, game, 'toggle-mute', 500, 480, 280, 56, game.settings.muted ? 'Sound: Off' : 'Sound: On', {});
  button(ctx, game, 'toggle-motion', 500, 552, 280, 56, game.settings.reduceMotion ? 'Motion: Reduced' : 'Motion: Full', {});
  button(ctx, game, 'to-select', 500, 624, 280, 56, 'Quit to Depths', {});
  ctx.restore();
}
