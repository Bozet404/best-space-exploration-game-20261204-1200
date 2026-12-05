// render.js — everything the eye sees: the Reach, the systems, the skiff
// and its flame. The HUD is DOM; this file only draws the canvas.
import { CONFIG } from './config.js';
import { planetPos } from './world.js';

export function drawWorld(ctx, game, t) {
  const { world, ship, camera, scanFx } = game;
  const W = CONFIG.viewWidth, H = CONFIG.viewHeight;
  const camX = camera.x, camY = camera.y;

  // Deep space.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#070b24');
  bg.addColorStop(0.55, '#0a1030');
  bg.addColorStop(1, '#120e2e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Nebulae, slow parallax.
  for (const n of world.nebulae) {
    const x = (n.x - camX * 0.5) % (CONFIG.worldWidth * 0.5);
    const y = (n.y - camY * 0.5) % (CONFIG.worldHeight * 0.5);
    const g = ctx.createRadialGradient(x, y, 0, x, y, n.r);
    g.addColorStop(0, n.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - n.r, y - n.r, n.r * 2, n.r * 2);
  }

  // Stars, twinkling.
  for (const s of world.stars) {
    const x = s.x - camX, y = s.y - camY;
    if (x < -4 || x > W + 4 || y < -4 || y > H + 4) continue;
    const a = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = s.c;
    ctx.beginPath();
    ctx.arc(x, y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Scan range ring around the ship.
  ctx.strokeStyle = 'rgba(127, 231, 255, 0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ship.x - camX, ship.y - camY, CONFIG.scanRange, 0, Math.PI * 2);
  ctx.stroke();

  for (const sys of world.systems) {
    if (sys.hidden) continue;
    drawSystem(ctx, game, sys, t);
  }

  // Asteroids.
  for (const a of world.asteroids) {
    const x = a.x - camX, y = a.y - camY;
    if (x < -30 || x > W + 30 || y < -30 || y > H + 30) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a.rot);
    ctx.fillStyle = '#8a7f74';
    ctx.strokeStyle = '#5d544c';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-a.radius, -a.radius * 0.5);
    ctx.lineTo(-a.radius * 0.4, -a.radius);
    ctx.lineTo(a.radius * 0.7, -a.radius * 0.6);
    ctx.lineTo(a.radius, a.radius * 0.3);
    ctx.lineTo(a.radius * 0.3, a.radius);
    ctx.lineTo(-a.radius * 0.6, a.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Scan pulse.
  if (scanFx.active) {
    const p = (t - scanFx.start) / CONFIG.scanTimeSec;
    if (p >= 0 && p <= 1) {
      const x = scanFx.x - camX, y = scanFx.y - camY;
      const r = 40 + p * 340;
      ctx.strokeStyle = 'rgba(127, 231, 255,' + (0.9 * (1 - p)) + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(127, 231, 255,' + (0.4 * (1 - p)) + ')';
      ctx.beginPath(); ctx.arc(x, y, r * 0.7, 0, Math.PI * 2); ctx.stroke();
    }
  }

  drawShip(ctx, game, t);
}

function drawSystem(ctx, game, sys, t) {
  const { camera, selected, ship } = game;
  const x = sys.x - camera.x, y = sys.y - camera.y;
  const W = CONFIG.viewWidth, H = CONFIG.viewHeight;
  if (x < -500 || x > W + 500 || y < -500 || y > H + 500) return;

  // Orbit rings.
  ctx.strokeStyle = 'rgba(160, 180, 255, 0.13)';
  ctx.lineWidth = 1;
  for (const p of sys.planets) {
    ctx.beginPath(); ctx.arc(x, y, p.orbitRadius, 0, Math.PI * 2); ctx.stroke();
  }

  // Star glow + body.
  const glow = ctx.createRadialGradient(x, y, 0, x, y, sys.starRadius * 3.2);
  glow.addColorStop(0, sys.starColor);
  glow.addColorStop(0.25, sys.starColor + '55');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, sys.starRadius * 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = sys.starColor;
  ctx.beginPath(); ctx.arc(x, y, sys.starRadius, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(x - sys.starRadius * 0.3, y - sys.starRadius * 0.3, sys.starRadius * 0.35, 0, Math.PI * 2); ctx.fill();

  // Name label, bright enough to read at a glance.
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = sys.isHome ? '#ffd166' : '#eaf2ff';
  ctx.fillText(sys.name + (sys.isHome ? '  ·  HOME' : ''), x, y - sys.starRadius - 12);
  if (sys.charted) {
    ctx.fillStyle = '#7dffb0';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('✓ CHARTED', x, y - sys.starRadius - 30);
  }
  if (sys.anomaly && sys.scanned) {
    ctx.fillStyle = '#c78bff';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillText('◈ SIGNAL FOUND', x, y + sys.starRadius + 26);
  }

  // Selection ring.
  if (selected === sys) {
    ctx.strokeStyle = '#7fe7ff';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.arc(x, y, sys.starRadius + 16 + Math.sin(t * 3) * 3, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }

  // Planets.
  for (const p of sys.planets) {
    const pos = planetPos(sys, p, t);
    const px = pos.x - camera.x, py = pos.y - camera.y;
    if (px < -40 || px > W + 40 || py < -40 || py > H + 40) continue;
    const inRange = Math.hypot(pos.x - ship.x, pos.y - ship.y) < 260;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(px, py, p.radius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Craters.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.arc(px - p.radius * 0.3, py - p.radius * 0.2, p.radius * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + p.radius * 0.35, py + p.radius * 0.3, p.radius * 0.16, 0, Math.PI * 2); ctx.fill();
    if (p.surveyed) {
      ctx.strokeStyle = '#7dffb0';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(px, py, p.radius + 6, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#7dffb0';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', px, py - p.radius - 6);
    } else if (p.revealed) {
      const resColor = CONFIG.resourceColors[p.type];
      ctx.fillStyle = resColor;
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(CONFIG.resourceNames[p.type] + ' ×' + p.amount, px, py - p.radius - 6);
      if (inRange) {
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath(); ctx.arc(px, py, p.radius + 10 + Math.sin(t * 4) * 2, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
    } else {
      ctx.fillStyle = '#eaf2ff';
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', px, py - p.radius - 6);
    }
  }
}

function drawShip(ctx, game, t) {
  const { ship, camera } = game;
  const x = ship.x - camera.x, y = ship.y - camera.y;
  const blink = ship.invulnerableUntil > t && Math.floor(t * 12) % 2 === 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle + Math.PI / 2);
  ctx.globalAlpha = blink ? 0.35 : 1;
  // Engine flame.
  if (ship.flame > 0.1) {
    const fl = (14 + Math.sin(t * 40) * 4) * ship.flame;
    const fg = ctx.createLinearGradient(0, 10, 0, 10 + fl);
    fg.addColorStop(0, 'rgba(255, 209, 102, 0.95)');
    fg.addColorStop(0.5, 'rgba(255, 120, 60, 0.8)');
    fg.addColorStop(1, 'rgba(255, 60, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-6, 10); ctx.lineTo(0, 10 + fl); ctx.lineTo(6, 10);
    ctx.closePath(); ctx.fill();
  }
  // Hull: a survey dart, white with an amber stripe.
  ctx.fillStyle = '#f4f7ff';
  ctx.strokeStyle = '#ffb454';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -18); ctx.lineTo(11, 12); ctx.lineTo(4, 8); ctx.lineTo(0, 12); ctx.lineTo(-4, 8); ctx.lineTo(-11, 12);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#1b2a52';
  ctx.beginPath(); ctx.arc(0, -4, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Docked marker.
  if (ship.docked) {
    ctx.fillStyle = '#ffd166';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DOCKED — press F to refuel', x, y + 34);
  }
}
