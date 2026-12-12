// screens.js — title, how-to, depth select, victory, defeat and pause screens.
// The depth select is a vertical abyss cross-section: four layer bands, twelve
// nodes with stars and locks, the Deep Gate at the bottom, and mode cards plus
// challenge-modifier chips on the right. Buttons register into game.buttons.

import { LEVELS, THEMES } from './levels.js';
import { depthsCleared, totalStars } from './save.js';
import { drawEmberSprite, drawEmberStar, drawExitGate, drawGoldKey, drawOilFlask, drawPortalRing, drawSentry, roundRectPath } from './sprites.js';
import { formatTime } from './hud.js';

const FONT = '"Segoe UI", system-ui, sans-serif';

function backdrop(ctx, game) {
  const grad = ctx.createLinearGradient(0, 0, 0, 800);
  grad.addColorStop(0, '#101623');
  grad.addColorStop(0.45, '#171126');
  grad.addColorStop(1, '#1F1210');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 800);
  // Drifting embers.
  for (let i = 0; i < 46; i++) {
    const seed = i * 137.5;
    const x = (seed * 7.3) % 1280;
    const rise = (game.time * (9 + (i % 5) * 3) + seed) % 840;
    const y = 820 - rise;
    ctx.globalAlpha = 0.25 + 0.4 * Math.abs(Math.sin(seed + game.time));
    ctx.fillStyle = i % 4 === 0 ? '#FF9F2E' : '#FFC93C';
    ctx.beginPath();
    ctx.arc(x + Math.sin(game.time + seed) * 14, y, 1.6 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawButton(ctx, game, x, y, w, h, label, action, options = {}) {
  const hover = game.mouse.x >= x && game.mouse.x <= x + w && game.mouse.y >= y && game.mouse.y <= y + h;
  ctx.fillStyle = options.primary ? (hover ? '#FF9A3C' : '#FF7A1A') : (hover ? 'rgba(70,52,30,0.95)' : 'rgba(38,29,20,0.92)');
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = options.primary ? '#FFD98A' : 'rgba(255,217,138,0.45)';
  ctx.lineWidth = hover ? 2.4 : 1.4;
  ctx.stroke();
  ctx.fillStyle = options.primary ? '#2A1208' : '#FFE9C4';
  ctx.font = `bold ${options.fontSize || 22}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
  game.buttons.push({ x, y, w, h, action });
}

export function drawTitleScreen(ctx, game) {
  backdrop(ctx, game);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawEmberSprite(ctx, 640, 196, 150, game.time, 1, 0.4, false);
  ctx.fillStyle = '#FFB347';
  ctx.font = `bold 92px ${FONT}`;
  ctx.fillText('EMBERDEEP', 640, 348);
  ctx.fillStyle = 'rgba(255,240,210,0.92)';
  ctx.font = `bold 27px ${FONT}`;
  ctx.fillText('A lantern-lit maze descent with a map that fills as you go', 640, 406);
  ctx.fillStyle = 'rgba(255,240,210,0.78)';
  ctx.font = `bold 21px ${FONT}`;
  ctx.fillText('12 depths · 4 layers · 3 modes · keys & gates · fog wraiths · portal rings · endless · daily', 640, 442);
  drawButton(ctx, game, 490, 486, 300, 62, 'DESCEND', 'descend', { primary: true, fontSize: 27 });
  drawButton(ctx, game, 490, 562, 300, 52, 'How to play', 'howto');
  const stars = totalStars(game.progress);
  if (stars > 0) {
    ctx.fillStyle = '#FFD98A';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(`★ ${stars}/36 · depths cleared ${depthsCleared(game.progress)}/12`, 640, 656);
  }
  ctx.fillStyle = 'rgba(255,240,210,0.5)';
  ctx.font = `15px ${FONT}`;
  ctx.fillText('WASD / arrows move · Shift dash · click explored ground to walk a path · Tab map · P pause · M mute', 640, 748);
}

export function drawHowToScreen(ctx, game) {
  backdrop(ctx, game);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFB347';
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText('How to descend', 640, 92);
  const rows = [
    ['sprite', 'You are an ember sprite with a lantern. Fog hides the maze;'],
    ['', 'everywhere your light has been fills the parchment map.'],
    ['gate', 'Reach the glowing Deep Gate before your lamp oil runs out.'],
    ['key', 'Gold keys open stone gates. Embers and flasks refill oil.'],
    ['sentry', 'Fog wraiths patrol the dark: caught means -8s oil and a dropped key.'],
    ['portal', 'Portal rings leap across the depth. Dash with Shift, click to path-walk.'],
  ];
  rows.forEach(([icon, text], i) => {
    const y = 178 + i * 62;
    const ix = 268;
    if (icon === 'sprite') drawEmberSprite(ctx, ix, y, 54, game.time, 1, 0.3, false);
    if (icon === 'gate') drawExitGate(ctx, ix, y, 52, game.time);
    if (icon === 'key') drawGoldKey(ctx, ix, y, 46, game.time);
    if (icon === 'sentry') drawSentry(ctx, ix, y, 50, game.time, true, 1);
    if (icon === 'portal') drawPortalRing(ctx, ix, y - 6, 58, game.time);
    ctx.fillStyle = 'rgba(255,246,232,0.94)';
    ctx.font = `bold 23px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(text, 330, y);
  });
  ctx.textAlign = 'center';
  drawButton(ctx, game, 490, 596, 300, 58, 'DESCEND', 'descend', { primary: true, fontSize: 25 });
  drawButton(ctx, game, 490, 668, 300, 50, 'Back', 'title');
}

function drawStarRow(ctx, x, y, earned, size) {
  for (let i = 0; i < 3; i++) {
    const sx = x + (i - 1) * size * 1.15;
    ctx.save();
    ctx.translate(sx, y);
    ctx.fillStyle = i < earned ? '#FFC93C' : 'rgba(255,240,210,0.22)';
    ctx.strokeStyle = i < earned ? '#8A5A10' : 'rgba(255,240,210,0.35)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = p % 2 === 0 ? size * 0.5 : size * 0.22;
      const a = (p / 10) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

export function drawDepthSelect(ctx, game) {
  backdrop(ctx, game);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFB347';
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText('EMBERDEEP', 48, 62);
  ctx.fillStyle = '#FFE9C4';
  ctx.font = `bold 36px ${FONT}`;
  ctx.fillText('12 DEPTHS · 4 LAYERS · 3 MODES', 50, 112);
  ctx.fillStyle = '#FFD98A';
  ctx.font = `bold 23px ${FONT}`;
  ctx.fillText(`★ ${totalStars(game.progress)}/36 · DEPTHS CLEARED ${depthsCleared(game.progress)}/12`, 50, 148);
  drawEmberSprite(ctx, 652, 80, 60, game.time, 1, 0.35, false);

  // Four layer bands with three nodes each.
  const bandX = 48, bandW = 600, bandY = 182, bandH = 138;
  for (let layer = 0; layer < 4; layer++) {
    const theme = THEMES[layer];
    const y = bandY + layer * bandH;
    ctx.fillStyle = theme.fog;
    roundRectPath(ctx, bandX, y, bandW, bandH - 12, 16);
    ctx.fill();
    ctx.fillStyle = theme.wallTop;
    ctx.globalAlpha = 0.55;
    roundRectPath(ctx, bandX, y, bandW, bandH - 12, 16);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = theme.wallEdge;
    ctx.lineWidth = 1.6;
    roundRectPath(ctx, bandX, y, bandW, bandH - 12, 16);
    ctx.stroke();
    ctx.fillStyle = '#FFF6E8';
    ctx.font = `bold 21px ${FONT}`;
    ctx.fillText(`${theme.numeral} · ${theme.name}`, bandX + 20, y + 28);
    ctx.fillStyle = 'rgba(255,240,210,0.78)';
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(theme.rule, bandX + 20, y + 54);
    for (let slot = 0; slot < 3; slot++) {
      const level = layer * 3 + slot;
      const cx = bandX + 300 + slot * 118;
      const cy = y + (bandH - 12) / 2 + 6;
      const locked = level + 1 > game.progress.unlocked;
      const selected = game.selectedLevel === level;
      const hover = Math.hypot(game.mouse.x - cx, game.mouse.y - cy) < 34;
      ctx.fillStyle = locked ? 'rgba(20,18,24,0.85)' : theme.wall;
      ctx.beginPath();
      ctx.arc(cx, cy, 31, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = selected ? '#FFD98A' : (hover && !locked ? '#FFE9C4' : theme.wallEdge);
      ctx.lineWidth = selected ? 3.4 : 2;
      ctx.stroke();
      ctx.textAlign = 'center';
      if (locked) {
        ctx.fillStyle = 'rgba(255,240,210,0.55)';
        ctx.font = `bold 24px ${FONT}`;
        ctx.fillText('🔒', cx, cy + 1);
      } else {
        ctx.fillStyle = '#FFF6E8';
        ctx.font = `bold 27px ${FONT}`;
        ctx.fillText(String(level + 1), cx, cy - 4);
        drawStarRow(ctx, cx, cy + 20, game.progress.stars[level], 15);
      }
      ctx.textAlign = 'left';
      if (!locked) game.buttons.push({ x: cx - 34, y: cy - 34, w: 68, h: 68, action: `level:${level}` });
    }
    if (layer === 3) {
      drawExitGate(ctx, bandX + bandW - 30, y + 38, 34, game.time);
      ctx.fillStyle = '#BDF3FF';
      ctx.font = `bold 11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('DEEP GATE', bandX + bandW - 30, y + 68);
      ctx.textAlign = 'left';
    }
  }

  // Mode cards on the right.
  const cardX = 692, cardW = 540;
  const selected = game.selectedLevel;
  const best = game.progress.best[selected];
  const cards = [
    {
      action: 'play-descent', primary: true,
      title: `▶ DESCEND — Depth ${selected + 1}`,
      sub: best ? `Best ${formatTime(best)} · par counts toward ★★` : 'Lamp oil burning · earn up to ★★★',
    },
    {
      action: 'play-trial',
      title: '⏱ TIME TRIAL',
      sub: `Depth ${selected + 1} against the clock · oil never runs out`,
    },
    {
      action: 'play-endless',
      title: '∞ ENDLESS DESCENT',
      sub: game.progress.endlessBest
        ? `Procedural depths · your deepest: ${game.progress.endlessBest}`
        : 'Procedural depths, deeper and darker',
    },
    {
      action: 'play-daily',
      title: '☀ DAILY DEEP',
      sub: 'One seeded depth for today · same maze for everyone',
    },
  ];
  cards.forEach((card, i) => {
    const y = 182 + i * 108;
    const hover = game.mouse.x >= cardX && game.mouse.x <= cardX + cardW && game.mouse.y >= y && game.mouse.y <= y + 92;
    ctx.fillStyle = card.primary ? (hover ? '#FF9A3C' : '#FF7A1A') : (hover ? 'rgba(70,52,30,0.95)' : 'rgba(32,25,18,0.94)');
    roundRectPath(ctx, cardX, y, cardW, 92, 16);
    ctx.fill();
    ctx.strokeStyle = card.primary ? '#FFD98A' : 'rgba(255,217,138,0.45)';
    ctx.lineWidth = hover ? 2.6 : 1.5;
    ctx.stroke();
    ctx.fillStyle = card.primary ? '#2A1208' : '#FFE9C4';
    ctx.font = `bold 29px ${FONT}`;
    ctx.fillText(card.title, cardX + 28, y + 34);
    ctx.fillStyle = card.primary ? 'rgba(42,18,8,0.78)' : 'rgba(255,240,210,0.72)';
    ctx.font = `18px ${FONT}`;
    ctx.fillText(card.sub, cardX + 28, y + 66);
    game.buttons.push({ x: cardX, y, w: cardW, h: 92, action: card.action });
  });

  // Challenge modifier chips.
  ctx.fillStyle = 'rgba(255,240,210,0.8)';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('CHALLENGE', cardX + 4, 632);
  const chips = [
    ['darkness', '🌑 DARKNESS · half light'],
    ['haste', '🔥 HASTE · oil ×0.7'],
  ];
  chips.forEach(([key, label], i) => {
    const x = cardX + i * 272, y = 652, w = 260, h = 46;
    const on = game.modifiers[key];
    ctx.fillStyle = on ? '#FFC93C' : 'rgba(32,25,18,0.94)';
    roundRectPath(ctx, x, y, w, h, 23);
    ctx.fill();
    ctx.strokeStyle = on ? '#FFE9C4' : 'rgba(255,217,138,0.45)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = on ? '#2A1208' : '#FFE9C4';
    ctx.font = `bold 18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(label, x + w / 2, y + h / 2 + 1);
    ctx.textAlign = 'left';
    game.buttons.push({ x, y, w, h, action: `modifier:${key}` });
  });
  // Content strip: every system in the game, one glance.
  ctx.fillStyle = 'rgba(255,201,60,0.92)';
  ctx.font = `bold 14.5px ${FONT}`;
  ctx.fillText('KEYS & GATES · FOG WRAITHS · PORTALS · LAMP OIL · EMBER STARS', cardX + 4, 726);
  ctx.fillStyle = 'rgba(255,240,210,0.55)';
  ctx.font = `15px ${FONT}`;
  ctx.fillText(`Depth ${selected + 1}: ${LEVELS[selected].cols}×${LEVELS[selected].rows} · ${LEVELS[selected].keys} key${LEVELS[selected].keys === 1 ? '' : 's'} · ${LEVELS[selected].sentries} wraith${LEVELS[selected].sentries === 1 ? '' : 's'} · par ${'★'.repeat(2)} pace`, cardX + 4, 756);
  drawButton(ctx, game, 48, 730, 180, 46, '← Title', 'title', { fontSize: 19 });
}

export function drawVictoryScreen(ctx, game) {
  // The fully lit depth behind, darkened, then the celebration.
  ctx.fillStyle = 'rgba(8,6,12,0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#BDF3FF';
  ctx.font = `bold 58px ${FONT}`;
  ctx.fillText(game.mode === 'endless' || game.mode === 'daily' ? 'DEPTH CLEARED' : 'THE DEEP GATE OPENS', 640, 116);
  ctx.fillStyle = '#FFD98A';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(`${game.depthLabel} · DEPTHS CLEARED ${depthsCleared(game.progress)}/12 · ★ ${totalStars(game.progress)}/36`, 640, 160);
  const result = game.result;
  for (let i = 0; i < 3; i++) {
    const x = 640 + (i - 1) * 168;
    const earned = i < result.stars;
    const pop = game.settings.reducedMotion ? 1 : Math.min(1, Math.max(0, (game.screenTime - 0.25 - i * 0.3) * 3));
    const size = 128 * (0.4 + 0.6 * pop);
    ctx.save();
    ctx.translate(x, 268);
    ctx.rotate((1 - pop) * 0.6);
    ctx.fillStyle = earned ? '#FFC93C' : 'rgba(255,240,210,0.18)';
    ctx.strokeStyle = earned ? '#8A5A10' : 'rgba(255,240,210,0.35)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = p % 2 === 0 ? size * 0.5 : size * 0.22;
      const a = (p / 10) * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  drawEmberSprite(ctx, 640, 430, 104, game.time, 1, 0.5, false);
  const stats = [
    ['TIME', formatTime(result.time)],
    ['STEPS', String(result.steps)],
    ['EMBERS', `${result.embers}/3`],
    ['MAP', `${result.mapPercent}%`],
  ];
  stats.forEach(([label, value], i) => {
    const x = 340 + i * 160;
    ctx.fillStyle = 'rgba(22,17,12,0.92)';
    roundRectPath(ctx, x - 70, 508, 140, 84, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,138,0.4)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,210,0.62)';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText(label, x, 532);
    ctx.fillStyle = '#FFF6E8';
    ctx.font = `bold 32px ${FONT}`;
    ctx.fillText(value, x, 564);
  });
  if (result.note) {
    ctx.fillStyle = '#FFD98A';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(result.note, 640, 624);
  }
  const nextLabel = game.mode === 'endless' ? 'DEEPER ↓' : (game.levelIndex < 11 && game.mode === 'descent' ? 'NEXT DEPTH →' : 'PLAY AGAIN');
  drawButton(ctx, game, 400, 656, 220, 58, nextLabel, 'next', { primary: true, fontSize: 21 });
  drawButton(ctx, game, 644, 656, 220, 58, 'Depths', 'depths', { fontSize: 21 });
}

export function drawDefeatScreen(ctx, game) {
  ctx.fillStyle = 'rgba(5,4,8,0.84)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawEmberSprite(ctx, 640, 250, 110, game.time, 1, 0, false);
  ctx.fillStyle = '#FF8A5C';
  ctx.font = `bold 56px ${FONT}`;
  ctx.fillText('THE LANTERN GOES OUT', 640, 386);
  ctx.fillStyle = 'rgba(255,240,210,0.85)';
  ctx.font = `22px ${FONT}`;
  ctx.fillText(`You mapped ${game.result.mapPercent}% of ${game.depthLabel} in ${formatTime(game.result.time)}`, 640, 442);
  ctx.fillStyle = 'rgba(255,240,210,0.62)';
  ctx.font = `19px ${FONT}`;
  ctx.fillText('Ember stars and oil flasks refill the lantern. Dash sparingly in the Heat.', 640, 480);
  drawButton(ctx, game, 400, 540, 220, 58, 'TRY AGAIN', 'retry', { primary: true, fontSize: 22 });
  drawButton(ctx, game, 644, 540, 220, 58, 'Depths', 'depths', { fontSize: 21 });
}

export function drawPauseScreen(ctx, game) {
  ctx.fillStyle = 'rgba(6,5,10,0.78)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FFB347';
  ctx.font = `bold 54px ${FONT}`;
  ctx.fillText('Paused', 640, 210);
  ctx.fillStyle = 'rgba(255,240,210,0.8)';
  ctx.font = `20px ${FONT}`;
  ctx.fillText(game.depthLabel, 640, 262);
  drawButton(ctx, game, 490, 310, 300, 58, 'Resume', 'resume', { primary: true, fontSize: 24 });
  drawButton(ctx, game, 490, 382, 300, 52, 'Restart depth', 'retry');
  drawButton(ctx, game, 490, 448, 300, 52, game.settings.muted ? 'Sound: off (M)' : 'Sound: on (M)', 'mute');
  drawButton(ctx, game, 490, 514, 300, 52, game.settings.reducedMotion ? 'Reduced motion: on' : 'Reduced motion: off', 'motion');
  drawButton(ctx, game, 490, 580, 300, 52, 'Abandon to depths', 'depths');
}

export function drawResumeVeil(ctx, game) {
  ctx.fillStyle = 'rgba(6,5,10,0.72)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawEmberSprite(ctx, 640, 330, 96, game.time, 1, 0.3, false);
  ctx.fillStyle = '#FFE9C4';
  ctx.font = `bold 34px ${FONT}`;
  ctx.fillText('Click to resume', 640, 448);
}
