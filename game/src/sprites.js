// sprites.js — procedural drawing of the ember sprite, wraiths, gate, and pickups.
export function drawEmberSprite(ctx, x, y, size, t, opts = {}) {
  const squash = opts.squash || 0;
  const face = opts.face || 1;
  const bob = Math.sin(t * 6) * size * 0.04;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(1 + squash * 0.08, 1 - squash * 0.08);
  // lantern glow
  const glow = ctx.createRadialGradient(0, 0, size * 0.2, 0, 0, size * 1.5);
  glow.addColorStop(0, 'rgba(255,217,138,0.5)');
  glow.addColorStop(1, 'rgba(255,217,138,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, size * 1.5, 0, Math.PI * 2); ctx.fill();
  // flame body
  const body = ctx.createLinearGradient(0, -size, 0, size);
  body.addColorStop(0, '#FFB347');
  body.addColorStop(1, '#FF7A1A');
  ctx.fillStyle = body;
  ctx.strokeStyle = '#2A1208';
  ctx.lineWidth = Math.max(2, size * 0.07);
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.05);
  ctx.bezierCurveTo(size * 0.75, -size * 0.35, size * 0.8, size * 0.45, size * 0.45, size * 0.8);
  ctx.bezierCurveTo(size * 0.2, size * 1.0, -size * 0.2, size * 1.0, -size * 0.45, size * 0.8);
  ctx.bezierCurveTo(-size * 0.8, size * 0.45, -size * 0.75, -size * 0.35, 0, -size * 1.05);
  ctx.fill(); ctx.stroke();
  // magenta scarf trailing behind
  ctx.fillStyle = '#FF5C8A';
  ctx.beginPath();
  const sway = Math.sin(t * 9) * size * 0.12;
  ctx.moveTo(-face * size * 0.3, size * 0.25);
  ctx.quadraticCurveTo(-face * size * 1.15, size * 0.1 + sway, -face * size * 1.45, size * 0.45 + sway);
  ctx.quadraticCurveTo(-face * size * 0.9, size * 0.55, -face * size * 0.25, size * 0.55);
  ctx.closePath(); ctx.fill();
  // eyes
  ctx.fillStyle = '#FFF6E8';
  ctx.beginPath(); ctx.ellipse(face * size * 0.18, -size * 0.08, size * 0.2, size * 0.26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-face * size * 0.38, -size * 0.08, size * 0.15, size * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2A1208';
  ctx.beginPath(); ctx.arc(face * size * 0.26, -size * 0.05, size * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-face * size * 0.32, -size * 0.05, size * 0.07, 0, Math.PI * 2); ctx.fill();
  // lantern in front
  const lx = face * size * 0.85, ly = size * 0.35 + Math.sin(t * 7) * size * 0.06;
  ctx.strokeStyle = '#2A1208'; ctx.lineWidth = Math.max(1.5, size * 0.05);
  ctx.strokeRect(lx - size * 0.2, ly - size * 0.26, size * 0.4, size * 0.52);
  ctx.fillStyle = '#FFD98A';
  ctx.fillRect(lx - size * 0.14, ly - size * 0.19, size * 0.28, size * 0.38);
  ctx.restore();
}

export function drawSentry(ctx, x, y, size, t, alerted) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 3 + x) * size * 0.06);
  const robe = ctx.createLinearGradient(0, -size, 0, size);
  robe.addColorStop(0, '#A8BCD4');
  robe.addColorStop(1, '#5E7189');
  ctx.fillStyle = robe;
  ctx.strokeStyle = '#1B2432';
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.0);
  ctx.bezierCurveTo(size * 0.7, -size * 0.7, size * 0.75, size * 0.3, size * 0.6, size * 0.95);
  for (let i = 0; i < 4; i++) {
    const fx = size * 0.6 - (i + 0.5) * size * 0.3;
    ctx.lineTo(fx, size * 0.72);
    ctx.lineTo(fx - size * 0.15, size * 0.95);
  }
  ctx.bezierCurveTo(-size * 0.75, size * 0.3, -size * 0.7, -size * 0.7, 0, -size * 1.0);
  ctx.fill(); ctx.stroke();
  // hood shadow + eyes
  ctx.fillStyle = '#141C28';
  ctx.beginPath(); ctx.ellipse(0, -size * 0.42, size * 0.42, size * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  const eyeH = alerted ? size * 0.13 : size * 0.05;
  ctx.fillStyle = alerted ? '#FFD9D9' : '#EAF2FF';
  ctx.beginPath(); ctx.ellipse(-size * 0.17, -size * 0.42, size * 0.09, eyeH, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(size * 0.17, -size * 0.42, size * 0.09, eyeH, 0, 0, Math.PI * 2); ctx.fill();
  if (alerted) {
    ctx.fillStyle = '#FF5252';
    ctx.font = 'bold ' + Math.round(size * 0.85) + 'px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, -size * 1.15);
  }
  ctx.restore();
}

export function drawExitGate(ctx, x, y, tile, t) {
  const w = tile * 0.92, h = tile * 1.25;
  const pulse = 0.75 + Math.sin(t * (Math.PI * 2 / 1.6)) * 0.25;
  ctx.save();
  ctx.translate(x, y);
  // light pillar
  const pillar = ctx.createLinearGradient(0, -tile * 3.2, 0, 0);
  pillar.addColorStop(0, 'rgba(127,231,255,0)');
  pillar.addColorStop(1, 'rgba(127,231,255,' + (0.35 * pulse) + ')');
  ctx.fillStyle = pillar;
  ctx.fillRect(-w * 0.28, -tile * 3.2, w * 0.56, tile * 3.2);
  // ground halo
  const halo = ctx.createRadialGradient(0, tile * 0.3, 2, 0, tile * 0.3, tile * 1.1);
  halo.addColorStop(0, 'rgba(127,231,255,' + (0.5 * pulse) + ')');
  halo.addColorStop(1, 'rgba(127,231,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.ellipse(0, tile * 0.35, tile * 1.1, tile * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  // stone arch
  ctx.fillStyle = '#3D4657';
  ctx.strokeStyle = '#12161F';
  ctx.lineWidth = Math.max(2, tile * 0.06);
  ctx.beginPath();
  ctx.moveTo(-w / 2, h / 2);
  ctx.lineTo(-w / 2, -h * 0.12);
  ctx.quadraticCurveTo(0, -h * 0.72, w / 2, -h * 0.12);
  ctx.lineTo(w / 2, h / 2);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // glowing doorway
  const door = ctx.createLinearGradient(0, -h * 0.45, 0, h / 2);
  door.addColorStop(0, '#FFFFFF');
  door.addColorStop(1, '#7FE7FF');
  ctx.fillStyle = door;
  ctx.globalAlpha = 0.85 + pulse * 0.15;
  ctx.beginPath();
  ctx.moveTo(-w * 0.3, h / 2);
  ctx.lineTo(-w * 0.3, -h * 0.08);
  ctx.quadraticCurveTo(0, -h * 0.48, w * 0.3, -h * 0.08);
  ctx.lineTo(w * 0.3, h / 2);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawKey(ctx, x, y, size, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 4) * size * 0.12);
  ctx.rotate(Math.sin(t * 2.4) * 0.25);
  ctx.strokeStyle = '#FFC93C';
  ctx.fillStyle = '#FFC93C';
  ctx.lineWidth = Math.max(2.5, size * 0.16);
  ctx.beginPath(); ctx.arc(-size * 0.32, 0, size * 0.3, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.05, 0); ctx.lineTo(size * 0.62, 0);
  ctx.moveTo(size * 0.38, 0); ctx.lineTo(size * 0.38, size * 0.3);
  ctx.moveTo(size * 0.62, 0); ctx.lineTo(size * 0.62, size * 0.38);
  ctx.stroke();
  ctx.restore();
}

export function drawStoneDoor(ctx, x, y, tile, openAnim) {
  ctx.save();
  ctx.translate(x, y);
  const slide = openAnim * tile * 0.92;
  ctx.fillStyle = '#4A4238';
  ctx.strokeStyle = '#191410';
  ctx.lineWidth = Math.max(2, tile * 0.05);
  ctx.fillRect(-tile / 2, -tile / 2 + slide, tile, tile);
  ctx.strokeRect(-tile / 2, -tile / 2 + slide, tile, tile);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.moveTo(-tile / 2, -tile / 6 + slide); ctx.lineTo(tile / 2, -tile / 6 + slide);
  ctx.moveTo(-tile / 2, tile / 6 + slide); ctx.lineTo(tile / 2, tile / 6 + slide);
  ctx.stroke();
  if (openAnim < 0.6) {
    ctx.fillStyle = '#FFC93C';
    ctx.beginPath(); ctx.arc(0, slide, tile * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#191410';
    ctx.beginPath(); ctx.arc(0, slide - tile * 0.04, tile * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-tile * 0.035, slide, tile * 0.07, tile * 0.13);
  }
  ctx.restore();
}

export function drawEmberStar(ctx, x, y, size, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 1.6);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 1.8);
  glow.addColorStop(0, 'rgba(255,159,46,0.55)');
  glow.addColorStop(1, 'rgba(255,159,46,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, size * 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FF9F2E';
  ctx.strokeStyle = '#7A3A00';
  ctx.lineWidth = Math.max(1.5, size * 0.08);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? size : size * 0.38;
    const px = Math.cos(angle) * r, py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function drawOilFlask(ctx, x, y, size, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 3.2) * size * 0.08);
  ctx.fillStyle = '#FFB627';
  ctx.strokeStyle = '#5C3A00';
  ctx.lineWidth = Math.max(2, size * 0.09);
  ctx.beginPath();
  ctx.moveTo(-size * 0.16, -size * 0.72);
  ctx.lineTo(size * 0.16, -size * 0.72);
  ctx.lineTo(size * 0.16, -size * 0.34);
  ctx.bezierCurveTo(size * 0.55, -size * 0.1, size * 0.55, size * 0.55, size * 0.3, size * 0.78);
  ctx.bezierCurveTo(size * 0.1, size * 0.95, -size * 0.1, size * 0.95, -size * 0.3, size * 0.78);
  ctx.bezierCurveTo(-size * 0.55, size * 0.55, -size * 0.55, -size * 0.1, -size * 0.16, -size * 0.34);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(-size * 0.18, size * 0.25, size * 0.1, size * 0.3, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawPortalRing(ctx, x, y, tile, t) {
  ctx.save();
  ctx.translate(x, y);
  for (let ring = 0; ring < 2; ring++) {
    ctx.strokeStyle = ring === 0 ? '#B388FF' : 'rgba(179,136,255,0.55)';
    ctx.lineWidth = Math.max(2, tile * (ring === 0 ? 0.09 : 0.06));
    ctx.setLineDash([tile * 0.22, tile * 0.14]);
    ctx.lineDashOffset = t * (ring === 0 ? 26 : -18);
    ctx.beginPath();
    ctx.ellipse(0, 0, tile * (0.42 - ring * 0.13), tile * (0.3 - ring * 0.09), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}
