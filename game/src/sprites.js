// sprites.js — every character and prop drawn procedurally on canvas.
// The ember sprite (orange body, magenta scarf, held lantern), the fog-wraith sentry,
// the cyan Deep Gate (the only cyan element in the game), gold key, stone gate with
// lock disc, ember star, oil flask and violet portal ring. All sizes scale with the
// tile size so icons stay legible from 21px to 48px tiles.

export function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawEmberSprite(ctx, x, y, size, time, face, squash, dashing) {
  const bob = Math.sin(time * 6) * size * 0.04;
  const w = size * (1 + squash * 0.16);
  const h = size * (1 - squash * 0.12);
  ctx.save();
  ctx.translate(x, y + bob);
  // Magenta scarf streaming behind, opposite the facing direction.
  ctx.fillStyle = '#FF5C8A';
  ctx.beginPath();
  const sway = Math.sin(time * 9) * size * 0.10;
  const tail = dashing ? 1.5 : 1.0;
  ctx.moveTo(-face * w * 0.30, -h * 0.18);
  ctx.quadraticCurveTo(-face * w * 0.85 * tail, -h * 0.30 + sway, -face * w * 1.05 * tail, h * 0.05 + sway);
  ctx.quadraticCurveTo(-face * w * 0.70 * tail, h * 0.16 + sway * 0.5, -face * w * 0.28, h * 0.10);
  ctx.closePath();
  ctx.fill();
  // Flame body with dark outline so it never melts into amber walls.
  const grad = ctx.createLinearGradient(0, -h * 0.62, 0, h * 0.55);
  grad.addColorStop(0, '#FFD98A');
  grad.addColorStop(0.45, '#FFB347');
  grad.addColorStop(1, '#FF7A1A');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#2A1208';
  ctx.lineWidth = Math.max(2, size * 0.07);
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.68);
  ctx.quadraticCurveTo(w * 0.52, -h * 0.30, w * 0.46, h * 0.18);
  ctx.quadraticCurveTo(w * 0.42, h * 0.55, 0, h * 0.55);
  ctx.quadraticCurveTo(-w * 0.42, h * 0.55, -w * 0.46, h * 0.18);
  ctx.quadraticCurveTo(-w * 0.52, -h * 0.30, 0, -h * 0.68);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Inner flame core.
  ctx.fillStyle = 'rgba(255,244,214,0.85)';
  ctx.beginPath();
  ctx.ellipse(0, h * 0.18, w * 0.20, h * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  // Ivory eyes looking toward movement.
  const eyeY = -h * 0.10;
  const look = face * w * 0.06;
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#FFF6E8';
    ctx.beginPath();
    ctx.ellipse(side * w * 0.17 + look, eyeY, w * 0.115, h * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2A1208';
    ctx.beginPath();
    ctx.ellipse(side * w * 0.17 + look * 1.8, eyeY + h * 0.02, w * 0.055, h * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Held lantern on the facing side.
  const lx = face * w * 0.58, ly = h * 0.22 + Math.sin(time * 7) * size * 0.03;
  ctx.strokeStyle = '#2A1208';
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.beginPath();
  ctx.moveTo(face * w * 0.34, h * 0.10);
  ctx.lineTo(lx, ly - size * 0.20);
  ctx.stroke();
  const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, size * 0.75);
  glow.addColorStop(0, 'rgba(255,217,138,0.55)');
  glow.addColorStop(1, 'rgba(255,217,138,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lx, ly, size * 0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3A2410';
  roundRectPath(ctx, lx - size * 0.14, ly - size * 0.20, size * 0.28, size * 0.38, size * 0.06);
  ctx.fill();
  ctx.fillStyle = '#FFD98A';
  roundRectPath(ctx, lx - size * 0.09, ly - size * 0.13, size * 0.18, size * 0.24, size * 0.04);
  ctx.fill();
  ctx.restore();
}

export function drawSentry(ctx, x, y, size, time, alerted, wobble) {
  const drift = Math.sin(time * 2.4 + wobble) * size * 0.05;
  ctx.save();
  ctx.translate(x, y + drift);
  const w = size * 0.92, h = size * 1.15;
  const grad = ctx.createLinearGradient(0, -h * 0.55, 0, h * 0.55);
  grad.addColorStop(0, 'rgba(168,186,214,0.96)');
  grad.addColorStop(1, 'rgba(110,128,158,0.55)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -h * 0.58);
  ctx.quadraticCurveTo(w * 0.55, -h * 0.42, w * 0.48, h * 0.10);
  // Tattered robe hem.
  const hem = 5;
  for (let i = 0; i <= hem; i++) {
    const hx = w * 0.48 - (w * 0.96 * i) / hem;
    const hy = h * 0.52 - (i % 2 === 0 ? 0 : h * 0.14) + Math.sin(time * 5 + i * 1.7 + wobble) * size * 0.03;
    ctx.lineTo(hx, hy);
  }
  ctx.quadraticCurveTo(-w * 0.55, -h * 0.42, 0, -h * 0.58);
  ctx.closePath();
  ctx.fill();
  // Hood shadow and eyes: half-closed on patrol, wide when it has seen you.
  ctx.fillStyle = 'rgba(18,24,38,0.88)';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.26, w * 0.30, h * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();
  const eyeH = alerted ? h * 0.085 : h * 0.035;
  ctx.fillStyle = alerted ? '#FFD9D9' : '#EAF2FF';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * w * 0.14, -h * 0.26, w * 0.075, eyeH, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (alerted) {
    ctx.fillStyle = '#FF5252';
    ctx.font = `bold ${Math.max(16, size * 0.62)}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, -h * 0.82 + Math.sin(time * 10) * 2);
  }
  ctx.restore();
}

export function drawExitGate(ctx, x, y, tile, time) {
  const pulse = 0.5 + 0.5 * Math.sin(time * (Math.PI * 2 / 1.6));
  ctx.save();
  ctx.translate(x, y);
  // Light pillar rising through the fog: the beacon you navigate by.
  const pillar = ctx.createLinearGradient(0, -tile * 2.6, 0, tile * 0.5);
  pillar.addColorStop(0, 'rgba(127,231,255,0)');
  pillar.addColorStop(1, `rgba(127,231,255,${0.20 + pulse * 0.14})`);
  ctx.fillStyle = pillar;
  ctx.fillRect(-tile * 0.30, -tile * 2.6, tile * 0.60, tile * 3.1);
  // Ground glow ring.
  const ring = ctx.createRadialGradient(0, tile * 0.34, 0, 0, tile * 0.34, tile * 0.85);
  ring.addColorStop(0, `rgba(127,231,255,${0.40 + pulse * 0.20})`);
  ring.addColorStop(1, 'rgba(127,231,255,0)');
  ctx.fillStyle = ring;
  ctx.beginPath();
  ctx.ellipse(0, tile * 0.34, tile * 0.85, tile * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stone arch.
  ctx.fillStyle = '#4A4238';
  ctx.strokeStyle = '#191410';
  ctx.lineWidth = Math.max(2, tile * 0.06);
  ctx.beginPath();
  ctx.moveTo(-tile * 0.46, tile * 0.50);
  ctx.lineTo(-tile * 0.46, -tile * 0.10);
  ctx.quadraticCurveTo(0, -tile * 0.78, tile * 0.46, -tile * 0.10);
  ctx.lineTo(tile * 0.46, tile * 0.50);
  ctx.lineTo(tile * 0.28, tile * 0.50);
  ctx.lineTo(tile * 0.28, -tile * 0.06);
  ctx.quadraticCurveTo(0, -tile * 0.52, -tile * 0.28, -tile * 0.06);
  ctx.lineTo(-tile * 0.28, tile * 0.50);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Cyan-white light curtain, the only cyan in the game.
  const curtain = ctx.createLinearGradient(0, -tile * 0.5, 0, tile * 0.5);
  curtain.addColorStop(0, '#FFFFFF');
  curtain.addColorStop(0.6, '#BDF3FF');
  curtain.addColorStop(1, '#7FE7FF');
  ctx.fillStyle = curtain;
  ctx.beginPath();
  ctx.moveTo(-tile * 0.28, tile * 0.50);
  ctx.lineTo(-tile * 0.28, -tile * 0.06);
  ctx.quadraticCurveTo(0, -tile * 0.52, tile * 0.28, -tile * 0.06);
  ctx.lineTo(tile * 0.28, tile * 0.50);
  ctx.closePath();
  ctx.fill();
  // Rising motes inside the curtain.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 5; i++) {
    const phase = (time * 0.35 + i * 0.21) % 1;
    const mx = Math.sin(i * 12.9) * tile * 0.16;
    ctx.beginPath();
    ctx.arc(mx, tile * 0.46 - phase * tile * 0.9, Math.max(1.4, tile * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawGoldKey(ctx, x, y, size, time) {
  const bob = Math.sin(time * 3.2) * size * 0.10;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(Math.sin(time * 2.2) * 0.18 - 0.5);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.9);
  glow.addColorStop(0, 'rgba(255,201,60,0.45)');
  glow.addColorStop(1, 'rgba(255,201,60,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFC93C';
  ctx.lineWidth = Math.max(3, size * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-size * 0.30, 0, size * 0.24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.08, 0);
  ctx.lineTo(size * 0.48, 0);
  ctx.moveTo(size * 0.30, 0);
  ctx.lineTo(size * 0.30, size * 0.26);
  ctx.moveTo(size * 0.48, 0);
  ctx.lineTo(size * 0.48, size * 0.34);
  ctx.stroke();
  ctx.restore();
}

export function drawStoneGate(ctx, x, y, tile, theme, openAnim, time) {
  ctx.save();
  ctx.translate(x, y);
  const slide = openAnim * tile * 0.92;
  ctx.fillStyle = theme.wall;
  ctx.fillRect(-tile / 2, -tile / 2, tile, tile);
  ctx.fillStyle = theme.wallTop;
  ctx.fillRect(-tile / 2 + 2, -tile / 2 + 2 - slide, tile - 4, tile - 4);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-tile / 2 + 2, -tile / 2 + 2 - slide, tile - 4, tile - 4);
  ctx.beginPath();
  ctx.moveTo(-tile / 2 + 2, -slide);
  ctx.lineTo(tile / 2 - 2, -slide);
  ctx.stroke();
  if (openAnim < 1) {
    // Gold lock disc with keyhole, gently glowing to invite the key.
    const pulse = 0.5 + 0.5 * Math.sin(time * 3);
    const glow = ctx.createRadialGradient(0, -slide, 0, 0, -slide, tile * 0.55);
    glow.addColorStop(0, `rgba(255,201,60,${0.30 + pulse * 0.22})`);
    glow.addColorStop(1, 'rgba(255,201,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -slide, tile * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFC93C';
    ctx.strokeStyle = '#7A5410';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -slide, tile * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4A3208';
    ctx.beginPath();
    ctx.arc(0, -slide - tile * 0.05, tile * 0.075, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-tile * 0.04, -slide - tile * 0.02, tile * 0.08, tile * 0.16);
  }
  ctx.restore();
}

export function drawEmberStar(ctx, x, y, size, time) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 2.6) * size * 0.08);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 1.1);
  glow.addColorStop(0, 'rgba(255,159,46,0.50)');
  glow.addColorStop(1, 'rgba(255,159,46,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, size * 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(time * 0.9);
  ctx.fillStyle = '#FF9F2E';
  ctx.strokeStyle = '#8A4A08';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? size * 0.52 : size * 0.20;
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFE9C4';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawOilFlask(ctx, x, y, size, time) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 2.8 + 1) * size * 0.06);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.85);
  glow.addColorStop(0, 'rgba(255,182,39,0.40)');
  glow.addColorStop(1, 'rgba(255,182,39,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.85, 0, Math.PI * 2);
  ctx.fill();
  // Amber droplet body with a neck and cork.
  const grad = ctx.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
  grad.addColorStop(0, '#FFD98A');
  grad.addColorStop(1, '#E07B12');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#6B3A08';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.52);
  ctx.quadraticCurveTo(size * 0.40, -size * 0.05, size * 0.34, size * 0.22);
  ctx.quadraticCurveTo(size * 0.28, size * 0.52, 0, size * 0.52);
  ctx.quadraticCurveTo(-size * 0.28, size * 0.52, -size * 0.34, size * 0.22);
  ctx.quadraticCurveTo(-size * 0.40, -size * 0.05, 0, -size * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,246,224,0.85)';
  ctx.beginPath();
  ctx.ellipse(-size * 0.13, size * 0.05, size * 0.08, size * 0.18, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8A5A2B';
  ctx.fillRect(-size * 0.10, -size * 0.66, size * 0.20, size * 0.16);
  ctx.restore();
}

export function drawPortalRing(ctx, x, y, tile, time) {
  ctx.save();
  ctx.translate(x, y + tile * 0.10);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, tile * 0.62);
  glow.addColorStop(0, 'rgba(179,136,255,0.42)');
  glow.addColorStop(1, 'rgba(179,136,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(0, 0, tile * 0.62, tile * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  for (const [radius, speed, width] of [[0.44, 1.6, 3.2], [0.30, -2.3, 2.4]]) {
    ctx.strokeStyle = '#B388FF';
    ctx.lineWidth = width;
    ctx.setLineDash([tile * 0.16, tile * 0.10]);
    ctx.lineDashOffset = -time * tile * speed * 0.22;
    ctx.beginPath();
    ctx.ellipse(0, 0, tile * radius, tile * radius * 0.55, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawCrystal(ctx, x, y, size, time, accent) {
  ctx.save();
  ctx.translate(x, y);
  const shimmer = 0.75 + 0.25 * Math.sin(time * 2.4 + x * 0.7);
  ctx.globalAlpha = shimmer;
  ctx.fillStyle = accent;
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.2;
  for (const [dx, h, lean] of [[-0.16, 0.42, -0.25], [0.02, 0.62, 0.05], [0.20, 0.36, 0.3]]) {
    ctx.beginPath();
    ctx.moveTo(dx * size - size * 0.10, size * 0.34);
    ctx.lineTo(dx * size + lean * size * 0.4, size * 0.34 - h * size);
    ctx.lineTo(dx * size + size * 0.10, size * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}
