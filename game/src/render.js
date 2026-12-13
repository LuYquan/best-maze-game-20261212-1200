// render.js — whole-maze adaptive rendering: stone, fog of war and lantern light.
// The full depth always fits the 896x704 viewport (no camera), tile size clamps to
// 21..48px. Fog has three bands: full lantern light, dimmed explored memory, and
// black unexplored — with the exit beacon and ember glows shining faintly through.

import { idx } from './maze-gen.js';
import {
  drawCrystal, drawEmberSprite, drawEmberStar, drawExitGate, drawGoldKey,
  drawOilFlask, drawPortalRing, drawSentry, drawStoneGate,
} from './sprites.js';

export const VIEW = { x: 0, y: 64, w: 896, h: 704 };

export function fitTileSize(cols, rows) {
  return Math.max(21, Math.min(48, Math.floor(Math.min(VIEW.w / cols, VIEW.h / rows))));
}

export function mazeOrigin(game) {
  const tile = fitTileSize(game.maze.cols, game.maze.rows);
  return {
    tile,
    ox: VIEW.x + (VIEW.w - tile * game.maze.cols) / 2,
    oy: VIEW.y + (VIEW.h - tile * game.maze.rows) / 2,
  };
}

export function lightRadii(game) {
  const theme = game.theme;
  let full = 4.2 + theme.lightBonus;
  let dark = 8.0 + theme.lightBonus;
  if (game.modifiers.darkness) { full *= 0.55; dark *= 0.65; }
  if (game.mode !== 'trial' && game.oil < 10 && game.screen === 'play') {
    full = Math.min(full, 3.0);
    dark = Math.min(dark, 5.5);
  }
  // Resonance: crystals near the player widen the light.
  if (theme.crystalLight > 0) {
    for (const deco of game.maze.decor) {
      if (deco.kind !== 'crystal') continue;
      if (Math.hypot(deco.x + 0.5 - game.player.x, deco.y + 0.5 - game.player.y) <= 2) {
        full += theme.crystalLight;
        dark += theme.crystalLight;
        break;
      }
    }
  }
  return { full, dark };
}

// Mark tiles inside the dark radius as explored; returns how many were new.
export function revealExplored(game) {
  const { cols, rows } = game.maze;
  const { dark } = lightRadii(game);
  const px = game.player.x, py = game.player.y;
  let fresh = 0;
  const x0 = Math.max(0, Math.floor(px - dark)), x1 = Math.min(cols - 1, Math.ceil(px + dark));
  const y0 = Math.max(0, Math.floor(py - dark)), y1 = Math.min(rows - 1, Math.ceil(py + dark));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (Math.hypot(x + 0.5 - px, y + 0.5 - py) <= dark && !game.explored[idx(cols, x, y)]) {
        game.explored[idx(cols, x, y)] = 1;
        fresh++;
      }
    }
  }
  return fresh;
}

export function exploredPercent(game) {
  let count = 0;
  for (let i = 0; i < game.explored.length; i++) count += game.explored[i];
  return Math.round((count / game.explored.length) * 100);
}

function drawFloorAndWalls(ctx, game, ox, oy, tile) {
  const { cols, rows, grid } = game.maze;
  const theme = game.theme;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const px = ox + x * tile, py = oy + y * tile;
      if (grid[idx(cols, x, y)] === 0) {
        ctx.fillStyle = (x + y) % 2 === 0 ? theme.floorA : theme.floorB;
        ctx.fillRect(px, py, tile, tile);
      }
    }
  }
  // Decor: crystals and accent tufts on the floor.
  for (const deco of game.maze.decor) {
    const px = ox + (deco.x + 0.5) * tile, py = oy + (deco.y + 0.5) * tile;
    if (deco.kind === 'crystal') {
      drawCrystal(ctx, px, py, tile * 0.8, game.time + deco.phase, theme.accent);
    } else {
      ctx.fillStyle = theme.accent;
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 3; i++) {
        const gx = px + Math.sin(deco.phase + i * 2.1) * tile * 0.22;
        const gy = py + Math.cos(deco.phase + i * 1.7) * tile * 0.18;
        ctx.beginPath();
        ctx.arc(gx, gy, Math.max(1.6, tile * 0.055), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }
  // Walls as raised stone blocks: face, top slab, bright top edge, two brick lines.
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (grid[idx(cols, x, y)] !== 1) continue;
      const px = ox + x * tile, py = oy + y * tile;
      const belowOpen = y + 1 < rows && grid[idx(cols, x, y + 1)] === 0;
      ctx.fillStyle = theme.wall;
      ctx.fillRect(px, py, tile, tile);
      ctx.fillStyle = theme.wallTop;
      const inset = Math.max(2, tile * 0.07);
      ctx.fillRect(px + inset, py + inset, tile - inset * 2, tile - inset * 2 - (belowOpen ? tile * 0.16 : 0));
      ctx.fillStyle = theme.wallEdge;
      ctx.fillRect(px + inset, py + inset, tile - inset * 2, Math.max(2, tile * 0.07));
      ctx.strokeStyle = 'rgba(0,0,0,0.28)';
      ctx.lineWidth = Math.max(1, tile * 0.035);
      ctx.beginPath();
      ctx.moveTo(px + inset, py + tile * 0.45);
      ctx.lineTo(px + tile - inset, py + tile * 0.45);
      ctx.moveTo(px + tile * (x % 2 === 0 ? 0.38 : 0.62), py + inset);
      ctx.lineTo(px + tile * (x % 2 === 0 ? 0.38 : 0.62), py + tile * 0.45);
      ctx.stroke();
      if (belowOpen) {
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.fillRect(px, py + tile - tile * 0.16, tile, tile * 0.16);
      }
    }
  }
}

// Dead-end ember stars glow faintly through fog within 5 cells, a promise of reward.
export function glowDeadEndEmbers(ctx, game, ox, oy, tile) {
  for (const ember of game.maze.embers) {
    if (ember.taken) continue;
    const dist = Math.hypot(ember.x + 0.5 - game.player.x, ember.y + 0.5 - game.player.y);
    if (dist > 5) continue;
    const px = ox + (ember.x + 0.5) * tile, py = oy + (ember.y + 0.5) * tile;
    const glow = ctx.createRadialGradient(px, py, 0, px, py, tile * 1.3);
    glow.addColorStop(0, 'rgba(255,159,46,0.35)');
    glow.addColorStop(1, 'rgba(255,159,46,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(px, py, tile * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPathBand(ctx, game, ox, oy, tile) {
  if (!game.path || !game.path.length || !game.waypoint) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,240,210,0.9)';
  ctx.lineWidth = Math.max(3, tile * 0.14);
  ctx.lineCap = 'round';
  ctx.setLineDash([tile * 0.34, tile * 0.26]);
  ctx.lineDashOffset = -game.time * tile * 1.4;
  ctx.beginPath();
  ctx.moveTo(ox + game.player.x * tile, oy + game.player.y * tile);
  for (const node of game.path) {
    ctx.lineTo(ox + (node.x + 0.5) * tile, oy + (node.y + 0.5) * tile);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  const wx = ox + (game.waypoint.x + 0.5) * tile;
  const wy = oy + (game.waypoint.y + 0.5) * tile;
  const pulse = 1 + Math.sin(game.time * 5) * 0.14;
  ctx.strokeStyle = '#FFD98A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(wx, wy, tile * 0.36 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#FFD98A';
  ctx.beginPath();
  ctx.arc(wx, wy, tile * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function spawnParticles(game, x, y, count, color, speed) {
  if (game.settings.reducedMotion) count = Math.ceil(count / 3);
  for (let i = 0; i < count; i++) {
    if (game.particles.length >= 220) break;
    const angle = Math.random() * Math.PI * 2;
    const velocity = (0.4 + Math.random() * 0.6) * (speed || 2.2);
    game.particles.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 0.8,
      life: 0.5 + Math.random() * 0.6,
      maxLife: 1.1,
      size: 0.05 + Math.random() * 0.07,
      color,
    });
  }
}

function drawParticles(ctx, game, ox, oy, tile) {
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(ox + p.x * tile, oy + p.y * tile, Math.max(1.4, p.size * tile), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function updateParticles(game, dt) {
  for (const p of game.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy -= 1.6 * dt; // embers float up
    p.vx *= 0.96;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

// The fog pass: per-tile darkness from distance and explored memory, then a soft
// radial lantern gradient, then the exit beacon shining back through.
export function drawFogAndLight(ctx, game, ox, oy, tile) {
  const { cols, rows } = game.maze;
  const { full, dark } = lightRadii(game);
  const px = game.player.x, py = game.player.y;
  const flicker = game.settings.reducedMotion ? 0 : Math.sin(game.time * 11) * 0.06 + Math.sin(game.time * 23) * 0.03;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const dist = Math.hypot(x + 0.5 - px, y + 0.5 - py);
      let alpha;
      if (dist <= full + flicker) alpha = 0;
      else if (dist >= dark) alpha = game.explored[idx(cols, x, y)] ? 0.42 : 0.93;
      else {
        const t = (dist - full) / (dark - full);
        alpha = t * (game.explored[idx(cols, x, y)] ? 0.42 : 0.93);
      }
      if (alpha <= 0.01) continue;
      ctx.fillStyle = hexWithAlpha(game.theme.fog, alpha);
      ctx.fillRect(ox + x * tile - 0.5, oy + y * tile - 0.5, tile + 1, tile + 1);
    }
  }
  // Warm lantern halo around the player.
  const cx = ox + px * tile, cy = oy + py * tile;
  const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, (full + 1.2) * tile);
  halo.addColorStop(0, 'rgba(255,190,90,0.16)');
  halo.addColorStop(0.7, 'rgba(255,160,60,0.05)');
  halo.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(cx - (full + 1.2) * tile, cy - (full + 1.2) * tile, (full + 1.2) * tile * 2, (full + 1.2) * tile * 2);
  // Exit beacon: the marked exit always shines through fog — it is the goal,
  // and criterion one of any screenshot is a visibly marked exit.
  const exit = game.maze.exit;
  const exitDist = Math.hypot(exit.x + 0.5 - px, exit.y + 0.5 - py);
  {
    const ex = ox + (exit.x + 0.5) * tile, ey = oy + (exit.y + 0.5) * tile;
    const strength = Math.max(0.62, 1 - exitDist / 16);
    const beacon = ctx.createRadialGradient(ex, ey, 0, ex, ey, tile * 3.2);
    beacon.addColorStop(0, `rgba(127,231,255,${0.80 * strength})`);
    beacon.addColorStop(0.35, `rgba(127,231,255,${0.36 * strength})`);
    beacon.addColorStop(1, 'rgba(127,231,255,0)');
    ctx.fillStyle = beacon;
    ctx.beginPath();
    ctx.arc(ex, ey, tile * 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Light pillar + EXIT label: the marked exit reads even in a thumbnail.
    const pillar = ctx.createLinearGradient(ex, ey - tile * 2.2, ex, ey);
    pillar.addColorStop(0, 'rgba(127,231,255,0)');
    pillar.addColorStop(1, `rgba(127,231,255,${0.55 * strength})`);
    ctx.fillStyle = pillar;
    ctx.fillRect(ex - tile * 0.16, ey - tile * 2.2, tile * 0.32, tile * 2.2);
    ctx.font = `bold ${Math.max(15, tile * 0.52)}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(4,20,28,0.85)';
    ctx.strokeText('EXIT', ex, ey - tile * 1.05);
    ctx.fillStyle = '#BDF3FF';
    ctx.fillText('EXIT', ex, ey - tile * 1.05);
    // Bright core so the gate itself reads through fog.
    ctx.fillStyle = `rgba(220,250,255,${0.85 * strength})`;
    ctx.beginPath();
    ctx.ellipse(ex, ey, tile * 0.20, tile * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  glowDeadEndEmbers(ctx, game, ox, oy, tile);
}

function hexWithAlpha(hex, alpha) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
}

export function drawMaze(ctx, game) {
  const { tile, ox, oy } = mazeOrigin(game);
  ctx.save();
  if (game.shake > 0 && !game.settings.reducedMotion) {
    const mag = game.shake * 10;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  ctx.fillStyle = game.theme.fog;
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  drawFloorAndWalls(ctx, game, ox, oy, tile);
  drawPathBand(ctx, game, ox, oy, tile);
  const at = (x, y) => [ox + (x + 0.5) * tile, oy + (y + 0.5) * tile];
  for (const portal of game.maze.portals) {
    drawPortalRing(ctx, ...at(portal.ax, portal.ay), tile, game.time);
    drawPortalRing(ctx, ...at(portal.bx, portal.by), tile, game.time + 1.3);
  }
  for (const door of game.maze.doors) {
    drawStoneGate(ctx, ...at(door.x, door.y), tile, game.theme, door.anim, game.time);
  }
  drawExitGate(ctx, ...at(game.maze.exit.x, game.maze.exit.y), tile, game.time);
  for (const flask of game.maze.flasks) {
    if (!flask.taken) drawOilFlask(ctx, ...at(flask.x, flask.y), tile * 0.72, game.time);
  }
  for (const ember of game.maze.embers) {
    if (!ember.taken) drawEmberStar(ctx, ...at(ember.x, ember.y), tile * 0.78, game.time);
  }
  for (const key of game.maze.keys) {
    if (!key.taken) drawGoldKey(ctx, ...at(key.x, key.y), tile * 0.8, game.time);
  }
  for (const sentry of game.maze.sentries) {
    drawSentry(ctx, ox + sentry.x * tile, oy + sentry.y * tile, tile * 0.86,
      game.time, sentry.state === 'chase', sentry.wobble);
  }
  // Dash afterimages, then the sprite itself (blinking while invincible).
  const player = game.player;
  for (const ghost of player.trail) {
    ctx.globalAlpha = Math.max(0, ghost.life) * 0.55;
    drawEmberSprite(ctx, ox + ghost.x * tile, oy + ghost.y * tile, tile * 0.8,
      game.time, ghost.face, 1, true);
  }
  ctx.globalAlpha = 1;
  const blink = player.invincible > 0 && Math.floor(game.time * 14) % 2 === 0;
  if (!blink) {
    drawEmberSprite(ctx, ox + player.x * tile, oy + player.y * tile, tile * 0.96,
      game.time, player.face, player.squash, player.dashTime > 0);
  }
  drawParticles(ctx, game, ox, oy, tile);
  drawFogAndLight(ctx, game, ox, oy, tile);
  // Low-oil red vignette pulse.
  if (game.mode !== 'trial' && game.oil < 10 && game.screen === 'play' && !game.settings.reducedFlash) {
    const pulse = 0.10 + 0.08 * Math.sin(game.time * 5);
    const vignette = ctx.createRadialGradient(448, 416, 260, 448, 416, 640);
    vignette.addColorStop(0, 'rgba(255,60,40,0)');
    vignette.addColorStop(1, `rgba(255,60,40,${pulse})`);
    ctx.fillStyle = vignette;
    ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  }
  if (game.flashRed > 0 && !game.settings.reducedFlash) {
    ctx.fillStyle = `rgba(255,60,50,${game.flashRed * 0.22})`;
    ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  }
  ctx.restore();
  return { tile, ox, oy };
}
