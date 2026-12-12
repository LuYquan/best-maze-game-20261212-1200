// render.js — whole-maze adaptive rendering, fog of war, lantern light, particles.
import { drawEmberSprite, drawSentry, drawExitGate, drawKey, drawStoneDoor, drawEmberStar, drawOilFlask, drawPortalRing } from './sprites.js';

export const VIEW = { x: 0, y: 64, w: 896, h: 704 };

export function fitTileSize(maze) {
  return Math.max(21, Math.min(48, Math.floor(Math.min(VIEW.w / maze.cols, VIEW.h / maze.rows))));
}

export function mazeOrigin(game) {
  const tile = game.tile;
  return {
    x: VIEW.x + (VIEW.w - tile * game.maze.cols) / 2,
    y: VIEW.y + (VIEW.h - tile * game.maze.rows) / 2,
  };
}

export function cellToScreen(game, cx, cy) {
  const origin = mazeOrigin(game);
  return { x: origin.x + cx * game.tile, y: origin.y + cy * game.tile };
}

export function drawMaze(ctx, game) {
  const { maze, theme, tile } = game;
  const origin = mazeOrigin(game);
  ctx.fillStyle = theme.fog;
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  for (let cy = 0; cy < maze.rows; cy++) {
    for (let cx = 0; cx < maze.cols; cx++) {
      if (!game.explored[cy * maze.cols + cx]) continue;
      const px = origin.x + cx * tile;
      const py = origin.y + cy * tile;
      if (maze.wall[cy * maze.cols + cx]) drawWallCell(ctx, game, cx, cy, px, py);
      else drawFloorCell(ctx, game, cx, cy, px, py);
    }
  }
  drawPathBand(ctx, game, origin);
  drawEntities(ctx, game, origin);
  drawFogAndLight(ctx, game, origin);
  drawParticles(ctx, game, origin);
}

function drawWallCell(ctx, game, cx, cy, px, py) {
  const { maze, theme, tile } = game;
  const belowOpen = cy + 1 < maze.rows && !maze.wall[(cy + 1) * maze.cols + cx];
  ctx.fillStyle = theme.wall;
  ctx.fillRect(px, py, tile, tile);
  ctx.fillStyle = theme.wallTop;
  const topH = belowOpen ? tile * 0.68 : tile;
  ctx.fillRect(px, py, tile, topH);
  if (belowOpen) {
    ctx.fillStyle = theme.edge;
    ctx.fillRect(px, py + topH - Math.max(2, tile * 0.07), tile, Math.max(2, tile * 0.07));
  }
  // brick seams, large shapes only
  ctx.strokeStyle = 'rgba(0,0,0,0.22)';
  ctx.lineWidth = Math.max(1, tile * 0.04);
  ctx.beginPath();
  ctx.moveTo(px, py + tile * 0.34); ctx.lineTo(px + tile, py + tile * 0.34);
  if ((cx + cy) % 2 === 0) { ctx.moveTo(px + tile * 0.5, py); ctx.lineTo(px + tile * 0.5, py + tile * 0.34); }
  ctx.stroke();
  // accent growth on some walls
  if ((cx * 31 + cy * 17) % 11 === 0) {
    ctx.fillStyle = theme.accent;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(px + tile * 0.3, py + tile * 0.25, tile * 0.1, 0, Math.PI * 2);
    ctx.arc(px + tile * 0.48, py + tile * 0.18, tile * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawFloorCell(ctx, game, cx, cy, px, py) {
  const { theme, tile } = game;
  ctx.fillStyle = (cx + cy) % 2 === 0 ? theme.floorA : theme.floorB;
  ctx.fillRect(px, py, tile, tile);
  if ((cx * 13 + cy * 29) % 17 === 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = Math.max(1, tile * 0.04);
    ctx.beginPath();
    ctx.moveTo(px + tile * 0.2, py + tile * 0.7);
    ctx.lineTo(px + tile * 0.5, py + tile * 0.45);
    ctx.lineTo(px + tile * 0.8, py + tile * 0.65);
    ctx.stroke();
  }
}

function drawPathBand(ctx, game, origin) {
  const p = game.player;
  if (!p.path || !p.path.length) return;
  const tile = game.tile;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,240,200,0.85)';
  ctx.lineWidth = Math.max(2.5, tile * 0.11);
  ctx.setLineDash([tile * 0.3, tile * 0.22]);
  ctx.lineDashOffset = -game.time * 40;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(origin.x + p.x * tile, origin.y + p.y * tile);
  for (const node of p.path) ctx.lineTo(origin.x + (node.x + 0.5) * tile, origin.y + (node.y + 0.5) * tile);
  ctx.stroke();
  ctx.setLineDash([]);
  if (p.waypoint) {
    const wx = origin.x + (p.waypoint.x + 0.5) * tile;
    const wy = origin.y + (p.waypoint.y + 0.5) * tile;
    ctx.strokeStyle = '#FFD98A';
    ctx.lineWidth = Math.max(2, tile * 0.08);
    ctx.beginPath(); ctx.arc(wx, wy, tile * 0.34 + Math.sin(game.time * 6) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

function drawEntities(ctx, game, origin) {
  const { maze, tile } = game;
  const t = game.time;
  const center = (cx, cy) => ({ x: origin.x + (cx + 0.5) * tile, y: origin.y + (cy + 0.5) * tile });
  for (const pair of maze.portals) {
    for (const end of [pair.a, pair.b]) {
      if (!game.explored[end.y * maze.cols + end.x]) continue;
      const c = center(end.x, end.y);
      drawPortalRing(ctx, c.x, c.y, tile, t);
    }
  }
  const exitC = center(maze.exit.x, maze.exit.y);
  drawExitGate(ctx, exitC.x, exitC.y, tile, t);
  for (const door of maze.doors) {
    const c = center(door.x, door.y);
    drawStoneDoor(ctx, c.x, c.y, tile, door.anim);
  }
  for (const keyItem of maze.keys) {
    if (keyItem.taken) continue;
    const c = center(keyItem.x, keyItem.y);
    drawKey(ctx, c.x, c.y, tile * 0.42, t);
  }
  for (const ember of maze.embers) {
    if (ember.taken) continue;
    const c = center(ember.x, ember.y);
    drawEmberStar(ctx, c.x, c.y, tile * 0.3, t);
  }
  for (const flask of maze.flasks) {
    if (flask.taken) continue;
    const c = center(flask.x, flask.y);
    drawOilFlask(ctx, c.x, c.y, tile * 0.36, t);
  }
  for (const sentry of game.sentries) {
    const cx = Math.floor(sentry.x), cy = Math.floor(sentry.y);
    if (!game.explored[cy * maze.cols + cx] && !sentry.alerted) continue;
    drawSentry(ctx, origin.x + sentry.x * tile, origin.y + sentry.y * tile, tile * 0.42, t, sentry.alerted);
  }
  const p = game.player;
  if (p.invincible <= 0 || Math.floor(t * 14) % 2 === 0) {
    drawEmberSprite(ctx, origin.x + p.x * tile, origin.y + p.y * tile, tile * 0.44, t,
      { squash: p.squash, face: p.face });
  }
}

export function lightRadius(game) {
  let full = 4.2 + game.theme.lightBonus;
  let dark = 8.0 + game.theme.lightBonus;
  if (game.mode !== 'trial' && game.oil < 10) { full = 3.0; dark = 5.5; }
  if (game.modifiers && game.modifiers.darkness) { full *= 0.55; dark *= 0.6; }
  if (game.layer === 2) {
    const p = game.player;
    for (const crystal of game.maze.crystals) {
      if (Math.hypot(crystal.x + 0.5 - p.x, crystal.y + 0.5 - p.y) <= 2.5) { full += 1.5; dark += 1.5; break; }
    }
  }
  return { full, dark };
}

export function drawFogAndLight(ctx, game, origin) {
  const { maze, theme, tile } = game;
  const p = game.player;
  const { full, dark } = lightRadius(game);
  // memory dimming: explored but unlit cells sit at reduced brightness
  ctx.save();
  ctx.beginPath();
  ctx.rect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  ctx.clip();
  for (let cy = 0; cy < maze.rows; cy++) {
    for (let cx = 0; cx < maze.cols; cx++) {
      const idx = cy * maze.cols + cx;
      const px = origin.x + cx * tile;
      const py = origin.y + cy * tile;
      if (!game.explored[idx]) {
        // exit beacon glows faintly through fog within 9 cells
        const dExit = Math.hypot(cx - maze.exit.x, cy - maze.exit.y);
        if (cx === maze.exit.x && cy === maze.exit.y) continue;
        ctx.fillStyle = theme.fog;
        ctx.fillRect(px, py, tile + 1, tile + 1);
        if (dExit < 9) {
          ctx.fillStyle = 'rgba(127,231,255,' + (0.3 * (1 - dExit / 9)) + ')';
          ctx.fillRect(px, py, tile + 1, tile + 1);
        }
        continue;
      }
      const dist = Math.hypot(cx + 0.5 - p.x, cy + 0.5 - p.y);
      if (dist > full) {
        const alpha = dist >= dark ? 0.48 : 0.48 * (dist - full) / (dark - full);
        ctx.fillStyle = 'rgba(4,6,10,' + alpha.toFixed(3) + ')';
        ctx.fillRect(px, py, tile + 1, tile + 1);
      }
    }
  }
  // warm lantern wash
  const px = origin.x + p.x * tile;
  const py = origin.y + p.y * tile;
  const wash = ctx.createRadialGradient(px, py, tile * 0.5, px, py, tile * full);
  wash.addColorStop(0, 'rgba(255,200,110,0.20)');
  wash.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = wash;
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  if (game.mode !== 'trial' && game.oil < 10 && !game.settings.reduceFlash) {
    const pulse = 0.12 + Math.sin(game.time * 6) * 0.07;
    const vig = ctx.createRadialGradient(448, 416, 260, 448, 416, 640);
    vig.addColorStop(0, 'rgba(255,40,40,0)');
    vig.addColorStop(1, 'rgba(255,40,40,' + pulse + ')');
    ctx.fillStyle = vig;
    ctx.fillRect(VIEW.x, VIEW.y, VIEW.w, VIEW.h);
  }
  ctx.restore();
}

export function glowDeadEndEmbers(ctx, game, origin) {
  // ember glows hint through fog so dead ends can be sensed before entering
  const { maze, tile } = game;
  const p = game.player;
  for (const ember of maze.embers) {
    if (ember.taken) continue;
    const dist = Math.hypot(ember.x + 0.5 - p.x, ember.y + 0.5 - p.y);
    if (dist > 5 || game.explored[ember.y * maze.cols + ember.x]) continue;
    const x = origin.x + (ember.x + 0.5) * tile;
    const y = origin.y + (ember.y + 0.5) * tile;
    const glow = ctx.createRadialGradient(x, y, 1, x, y, tile * 0.9);
    glow.addColorStop(0, 'rgba(255,159,46,0.4)');
    glow.addColorStop(1, 'rgba(255,159,46,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, tile * 0.9, 0, Math.PI * 2); ctx.fill();
  }
}

function drawParticles(ctx, game, origin) {
  const tile = game.tile;
  for (const particle of game.particles) {
    const alpha = Math.max(0, particle.life / particle.maxLife);
    ctx.globalAlpha = alpha * (particle.ghost ? 0.4 : 0.9);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(origin.x + particle.x * tile, origin.y + particle.y * tile,
      Math.max(1.5, particle.size * tile * alpha), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function updateParticles(game, dt) {
  for (let i = game.particles.length - 1; i >= 0; i--) {
    const particle = game.particles[i];
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy -= dt * 0.6;
    if (particle.life <= 0) game.particles.splice(i, 1);
  }
}

export function burst(game, x, y, color, count = 16) {
  if (game.settings.reduceMotion) count = Math.min(count, 4);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.5 + Math.random() * 3.2;
    game.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 1,
      life: 0.5 + Math.random() * 0.4, maxLife: 0.9, size: 0.09 + Math.random() * 0.08, color });
  }
  if (game.particles.length > 220) game.particles.splice(0, game.particles.length - 220);
}
