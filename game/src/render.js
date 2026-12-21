// Rendering: a dusk valley in painterly flat shapes — gradient sky
// with early stars, two mountain ridges, a perspective meadow with a
// winding river, pine woods, lit farmhouses, floating paper lanterns,
// the amber target rings, the mail plane in chase view (or its nose
// in cockpit view), and a lit instrument panel across the bottom.

import { RINGS, RUNWAY, riverCenterX, ridgeHeight } from './world.js';

const W = 1280, H = 720, HORIZON = 318;

function project(f, x, y, z) {
  const dz = z - f.z;
  if (dz < 12 || dz > 3400) return null;
  const scale = 760 / dz;
  return {
    x: W / 2 + (x - f.x) * scale - f.roll * 90,
    y: HORIZON + (f.y - y) * scale * 0.92 + f.pitch * 130,
    scale,
    dz,
  };
}

export function drawScene(ctx, f, scenery, now) {
  drawSky(ctx, f, scenery, now);
  drawRidges(ctx, f);
  drawGround(ctx, f);
  drawRiver(ctx, f);
  drawRunway(ctx, f);
  drawScenery(ctx, f, scenery, now);
  drawRings(ctx, f, now);
  if (f.camera === 'chase') drawPlane(ctx, f, now);
  else drawCockpitNose(ctx, f);
  drawHud(ctx, f);
  drawPanel(ctx, f);
  drawMessage(ctx, f);
}

function drawSky(ctx, f, scenery, now) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 60);
  g.addColorStop(0, '#1d2447');
  g.addColorStop(0.45, '#4a3a6b');
  g.addColorStop(0.78, '#b65c5e');
  g.addColorStop(1, '#f2a65a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 60);
  for (const s of scenery.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(now / 900 + s.tw));
    ctx.fillStyle = `rgba(255,244,214,${0.75 * tw})`;
    ctx.beginPath();
    ctx.arc(((s.x * W - f.heading * 1.4) % W + W) % W, s.y * H, s.r, 0, 6.29);
    ctx.fill();
  }
  // Low sun, left of the course.
  const sunX = W * 0.3 - f.roll * 60, sunY = HORIZON - 58 + f.pitch * 90;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,214,140,0.95)');
  glow.addColorStop(0.25, 'rgba(255,170,90,0.55)');
  glow.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffd98c';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 6.29); ctx.fill();
  // Crescent moon, right.
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath(); ctx.arc(W * 0.84, 92, 24, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#2a2c52';
  ctx.beginPath(); ctx.arc(W * 0.84 + 11, 84, 21, 0, 6.29); ctx.fill();
}

function drawRidges(ctx, f) {
  for (const [seed, base, color, drift] of [[7, HORIZON + 6, '#4b3a63', 2.2], [31, HORIZON + 22, '#372b4e', 3.6]]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, base);
    for (let i = 0; i <= 16; i++) {
      const x = (i / 16) * W;
      const h = ridgeHeight(seed, i + Math.floor(f.heading / 24)) * (seed === 7 ? 0.8 : 0.55);
      ctx.lineTo(x - ((f.heading * drift) % 80), base - h + f.pitch * 110);
    }
    ctx.lineTo(W, base);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGround(ctx, f) {
  const g = ctx.createLinearGradient(0, HORIZON, 0, H);
  g.addColorStop(0, '#5d6b46');
  g.addColorStop(0.5, '#44543a');
  g.addColorStop(1, '#2e3d2c');
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON + 8, W, H - HORIZON);
  // Meadow bands rushing under the plane.
  for (let i = 0; i < 22; i++) {
    const dz = 40 + i * i * 6.5 - (f.z % 90);
    if (dz < 20) continue;
    const p = project(f, f.x, 0, f.z + dz);
    if (!p) continue;
    ctx.fillStyle = i % 2 ? 'rgba(255,220,150,0.05)' : 'rgba(10,20,10,0.10)';
    ctx.fillRect(0, p.y, W, Math.max(2, 900 / dz));
  }
  // Field patches left and right.
  for (const [fx, fz, color] of [[-260, 900, '#7a7a44'], [300, 1500, '#6b7a3e'], [-330, 2300, '#83743f'], [260, 3200, '#75804a'], [-240, 4100, '#6f7c40']]) {
    const a = project(f, fx - 130, 0, fz), b = project(f, fx + 130, 0, fz);
    const c = project(f, fx + 170, 0, fz + 420), d = project(f, fx - 170, 0, fz + 420);
    if (!a || !b || !c || !d) continue;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
    ctx.closePath(); ctx.fill();
  }
}

function drawRiver(ctx, f) {
  ctx.strokeStyle = 'rgba(140,190,220,0.75)';
  ctx.lineCap = 'round';
  for (let dz = 3200; dz > 60; dz -= 160) {
    const z = f.z + dz;
    const a = project(f, riverCenterX(z), 0, z);
    const b = project(f, riverCenterX(z - 160), 0, z - 160);
    if (!a || !b) continue;
    ctx.lineWidth = Math.min(84, Math.max(2, 26000 / dz));
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
}

function drawRunway(ctx, f) {
  const a = project(f, RUNWAY.x - RUNWAY.halfWidth, 0, RUNWAY.z0);
  const b = project(f, RUNWAY.x + RUNWAY.halfWidth, 0, RUNWAY.z0);
  const c = project(f, RUNWAY.x + RUNWAY.halfWidth, 0, RUNWAY.z1);
  const d = project(f, RUNWAY.x - RUNWAY.halfWidth, 0, RUNWAY.z1);
  if (!a || !b || !c || !d) return;
  ctx.fillStyle = '#3c3a44';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffd98c';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Centreline dashes and threshold bars.
  ctx.strokeStyle = '#f4ead2';
  for (let z = RUNWAY.z0 + 30; z < RUNWAY.z1; z += 70) {
    const p1 = project(f, RUNWAY.x, 0, z), p2 = project(f, RUNWAY.x, 0, z + 34);
    if (!p1 || !p2) continue;
    ctx.lineWidth = Math.max(1.5, p1.scale * 3);
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
  }
  for (const side of [-1, 1]) {
    for (let z = RUNWAY.z0; z <= RUNWAY.z1; z += 90) {
      const p = project(f, RUNWAY.x + side * (RUNWAY.halfWidth + 9), 7, z);
      if (!p) continue;
      ctx.fillStyle = '#ffca7a';
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(2, p.scale * 4), 0, 6.29); ctx.fill();
    }
  }
}

function drawScenery(ctx, f, scenery, now) {
  const items = [];
  for (const t of scenery.trees) items.push({ kind: 'tree', ...t });
  for (const h of scenery.houses) items.push({ kind: 'house', ...h });
  items.sort((a, b) => b.z - a.z);
  for (const it of items) {
    const p = project(f, it.x, 0, it.z);
    if (!p || p.y > H + 80) continue;
    if (it.kind === 'tree') {
      const h = it.h * p.scale, w = h * 0.42;
      ctx.fillStyle = it.tone > 0.5 ? '#24382a' : '#2c4632';
      for (let tier = 0; tier < 3; tier++) {
        const ty = p.y - h * (0.32 + tier * 0.26), tw = w * (1 - tier * 0.26);
        ctx.beginPath();
        ctx.moveTo(p.x - tw, ty); ctx.lineTo(p.x + tw, ty); ctx.lineTo(p.x, ty - h * 0.42);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#4a3626';
      ctx.fillRect(p.x - w * 0.07, p.y - h * 0.3, w * 0.14, h * 0.3);
    } else {
      const w = it.w * p.scale, h = w * 0.62;
      ctx.fillStyle = '#6e4a3a';
      ctx.fillRect(p.x - w / 2, p.y - h, w, h);
      ctx.fillStyle = '#46304a';
      ctx.beginPath();
      ctx.moveTo(p.x - w * 0.62, p.y - h); ctx.lineTo(p.x + w * 0.62, p.y - h); ctx.lineTo(p.x, p.y - h * 1.65);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd98c';
      ctx.fillRect(p.x - w * 0.28, p.y - h * 0.68, w * 0.18, h * 0.26);
      ctx.fillRect(p.x + w * 0.12, p.y - h * 0.68, w * 0.18, h * 0.26);
    }
  }
  // Floating paper lanterns bobbing over the river.
  for (const l of scenery.lanterns) {
    const bob = Math.sin(now / 700 + l.z) * 5;
    const p = project(f, l.x, l.y + bob, l.z);
    if (!p) continue;
    const r = Math.min(15, Math.max(2.5, 9 * p.scale));
    const glow = ctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, r * 3.2);
    glow.addColorStop(0, 'rgba(255,190,100,0.85)');
    glow.addColorStop(1, 'rgba(255,150,70,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.2, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffdf9e';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, r * 0.78, r, 0, 0, 6.29); ctx.fill();
  }
}

function drawRings(ctx, f, now) {
  RINGS.forEach((ring, i) => {
    const p = project(f, ring.x, ring.y, ring.z);
    if (!p) return;
    const r = ring.r * p.scale;
    const active = i === f.ring;
    const done = i < f.ring;
    ctx.strokeStyle = done ? 'rgba(150,220,170,0.5)' : active ? '#ffc978' : 'rgba(255,201,120,0.55)';
    ctx.lineWidth = Math.max(2.5, 7 * p.scale);
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = done ? 'rgba(150,220,170,0.35)' : 'rgba(255,140,80,0.8)';
    ctx.lineWidth = Math.max(1.5, 3 * p.scale);
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.9, 0, 6.29); ctx.stroke();
    // Lanterns hung around the rim.
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * 6.283 + now / 2400;
      const lx = p.x + Math.cos(a) * r, ly = p.y + Math.sin(a) * r;
      ctx.fillStyle = active ? '#ffe3a3' : 'rgba(255,227,163,0.6)';
      ctx.beginPath(); ctx.arc(lx, ly, Math.max(2, 5.5 * p.scale), 0, 6.29); ctx.fill();
    }
    if (active && p.dz < 2400) {
      ctx.fillStyle = '#ffe9c4';
      ctx.font = `600 ${Math.min(34, Math.max(15, 30 * p.scale))}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`RING ${i + 1}`, p.x, p.y - r - 14);
    }
  });
}

function drawPlane(ctx, f, now) {
  const cx = W / 2 + f.roll * 130;
  const cy = H - 235 + Math.sin(now / 480) * 5 - f.pitch * 60;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(f.roll * 0.72);
  // Tail.
  ctx.fillStyle = '#8c3b3b';
  ctx.beginPath();
  ctx.moveTo(-16, 34); ctx.lineTo(-86, 66); ctx.lineTo(-78, 84); ctx.lineTo(-8, 58);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(16, 34); ctx.lineTo(86, 66); ctx.lineTo(78, 84); ctx.lineTo(8, 58);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8483f';
  ctx.beginPath();
  ctx.moveTo(-7, 30); ctx.lineTo(0, -6); ctx.lineTo(9, 30); ctx.lineTo(7, 62); ctx.lineTo(-7, 62);
  ctx.closePath(); ctx.fill();
  // Wings with cream tips and mail-roundel stripes.
  const wing = (side) => {
    ctx.fillStyle = '#c65b45';
    ctx.beginPath();
    ctx.moveTo(side * 18, 6);
    ctx.lineTo(side * 238, -26);
    ctx.lineTo(side * 252, -6);
    ctx.lineTo(side * 30, 34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f2dfba';
    ctx.beginPath();
    ctx.moveTo(side * 206, -21); ctx.lineTo(side * 238, -26); ctx.lineTo(side * 252, -6); ctx.lineTo(side * 216, -1);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = side < 0 ? '#ff5f4d' : '#63e6a4';
    ctx.beginPath(); ctx.arc(side * 248, -13, 6, 0, 6.29); ctx.fill();
  };
  wing(-1); wing(1);
  // Fuselage.
  const body = ctx.createLinearGradient(0, -70, 0, 70);
  body.addColorStop(0, '#e8b06a');
  body.addColorStop(0.55, '#c65b45');
  body.addColorStop(1, '#8c3b3b');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 2, 34, 78, 0, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#f2dfba';
  ctx.fillRect(-34, 18, 68, 13);
  // Canopy and pilot scarf.
  ctx.fillStyle = '#2c3e57';
  ctx.beginPath(); ctx.ellipse(0, -16, 20, 30, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = 'rgba(190,225,255,0.75)';
  ctx.beginPath(); ctx.ellipse(-6, -26, 8, 16, -0.4, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#ffd98c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(8, 8);
  ctx.quadraticCurveTo(38, 20 + Math.sin(now / 160) * 6, 62, 34 + Math.sin(now / 130) * 9);
  ctx.stroke();
  // Propeller blur at the nose.
  ctx.fillStyle = 'rgba(240,230,210,0.30)';
  ctx.beginPath(); ctx.ellipse(0, -82, 58, 11, now / 90 % 3.14, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3a2c2c';
  ctx.beginPath(); ctx.arc(0, -80, 9, 0, 6.29); ctx.fill();
  // Mail sacks slung under the wings.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#a9825a';
    ctx.beginPath(); ctx.ellipse(side * 96, 30, 20, 15, side * 0.2, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#6e4a3a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(side * 96, 8); ctx.lineTo(side * 96, 18); ctx.stroke();
  }
  ctx.restore();
}

function drawCockpitNose(ctx, f) {
  ctx.save();
  ctx.translate(W / 2 + f.roll * 90, H - 150);
  ctx.rotate(f.roll * 0.4);
  ctx.fillStyle = '#8c3b3b';
  ctx.beginPath();
  ctx.moveTo(-330, 130); ctx.lineTo(-70, -30); ctx.lineTo(70, -30); ctx.lineTo(330, 130);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(240,230,210,0.28)';
  ctx.beginPath(); ctx.ellipse(0, -52, 120, 16, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3a2c2c';
  ctx.beginPath(); ctx.arc(0, -48, 13, 0, 6.29); ctx.fill();
  ctx.restore();
}

function gauge(ctx, x, y, r, label, value, min, max, unit) {
  ctx.fillStyle = '#241a30';
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#c98f4e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = '#ffe9c4';
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 7), y + Math.sin(a) * (r - 7));
    ctx.lineTo(x + Math.cos(a) * (r - (i % 5 === 0 ? 17 : 12)), y + Math.sin(a) * (r - (i % 5 === 0 ? 17 : 12)));
    ctx.stroke();
  }
  const frac = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const a = Math.PI * 0.75 + frac * Math.PI * 1.5;
  ctx.strokeStyle = '#ffca7a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * (r - 14), y + Math.sin(a) * (r - 14));
  ctx.stroke();
  ctx.fillStyle = '#ffd98c';
  ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '600 10px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y + r * 0.74);
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText(`${Math.round(value)}${unit}`, x, y - r * 0.34);
}

function drawPanel(ctx, f) {
  const y = H - 118;
  const g = ctx.createLinearGradient(0, y, 0, H);
  g.addColorStop(0, 'rgba(38,26,44,0.92)');
  g.addColorStop(1, 'rgba(20,13,28,0.97)');
  ctx.fillStyle = g;
  ctx.fillRect(0, y, W, H - y);
  ctx.strokeStyle = '#c98f4e';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  const cy = y + 56;
  gauge(ctx, 330, cy, 44, 'ALTITUDE', f.y * 3.28, 0, 1600, ' ft');
  gauge(ctx, 470, cy, 44, 'AIRSPEED', f.speed, 0, 180, ' kt');
  gauge(ctx, 610, cy, 44, 'HEADING', f.heading, 0, 360, '°');
  gauge(ctx, 750, cy, 44, 'VERT SPEED', f.verticalSpeed * 9, -900, 900, '');
  // Throttle lever and fuel / hull bars.
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '600 13px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('THROTTLE', 880, y + 30);
  ctx.fillStyle = '#3a2c44';
  ctx.fillRect(880, y + 40, 150, 14);
  ctx.fillStyle = '#ffca7a';
  ctx.fillRect(880, y + 40, 150 * f.throttle, 14);
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('FUEL', 880, y + 78);
  ctx.fillStyle = '#3a2c44'; ctx.fillRect(930, y + 66, 100, 12);
  ctx.fillStyle = f.fuel > 25 ? '#8fd18a' : '#ff7a5c';
  ctx.fillRect(930, y + 66, f.fuel, 12);
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText('HULL', 880, y + 102);
  ctx.fillStyle = '#3a2c44'; ctx.fillRect(930, y + 90, 100, 12);
  ctx.fillStyle = f.hull > 40 ? '#8fd18a' : '#ff7a5c';
  ctx.fillRect(930, y + 90, f.hull, 12);
  ctx.fillStyle = '#ffd98c';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText(`SCORE ${f.score}`, 1080, y + 48);
  ctx.font = '600 15px Georgia, serif';
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(`RINGS ${Math.min(f.ring, 7)}/7`, 1080, y + 76);
  ctx.fillText(f.camera === 'chase' ? 'CHASE CAM' : 'COCKPIT', 1080, y + 100);
}

function drawHud(ctx, f) {
  ctx.fillStyle = 'rgba(24,14,34,0.55)';
  ctx.beginPath();
  ctx.roundRect(18, 16, 430, 64, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,120,0.4)';
  ctx.stroke();
  ctx.fillStyle = '#ffe9c4';
  ctx.font = '700 21px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`ALT ${Math.round(f.y * 3.28)} ft   SPD ${Math.round(f.speed)} kt   HDG ${String(Math.round(f.heading)).padStart(3, '0')}°`, 36, 46);
  ctx.font = '600 16px Georgia, serif';
  ctx.fillStyle = '#ffc978';
  const next = RINGS[f.ring];
  ctx.fillText(next ? `Next ring ${Math.max(0, Math.round(next.z - f.z))} m ahead` : 'Runway ahead — land slow and gentle', 36, 70);
  // Compass ribbon.
  ctx.fillStyle = 'rgba(24,14,34,0.5)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 210, 16, 420, 34, 8); ctx.fill();
  ctx.font = '700 16px Georgia, serif';
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 30) {
    const hdg = ((Math.round(f.heading / 30) * 30 + d) % 360 + 360) % 360;
    const label = hdg === 0 ? 'N' : hdg === 90 ? 'E' : hdg === 180 ? 'S' : hdg === 270 ? 'W' : String(hdg / 10);
    ctx.fillStyle = d === 0 ? '#ffd98c' : 'rgba(255,233,196,0.75)';
    ctx.fillText(label, W / 2 + d * 3.1, 39);
  }
  ctx.fillStyle = '#ffca7a';
  ctx.beginPath();
  ctx.moveTo(W / 2 - 7, 52); ctx.lineTo(W / 2 + 7, 52); ctx.lineTo(W / 2, 62);
  ctx.closePath(); ctx.fill();
}

function drawMessage(ctx, f) {
  if (f.time > f.messageUntil && f.state === 'flying') return;
  ctx.font = '700 27px Georgia, serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(f.message).width + 56;
  ctx.fillStyle = 'rgba(24,14,34,0.62)';
  ctx.beginPath();
  ctx.roundRect(W / 2 - w / 2, 66, w, 48, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,120,0.45)';
  ctx.stroke();
  ctx.fillStyle = '#ffe9c4';
  ctx.fillText(f.message, W / 2, 99);
  if (f.state !== 'flying') {
    ctx.font = '700 44px Georgia, serif';
    ctx.fillStyle = f.state === 'landed' ? '#b8f0c0' : '#ffb59e';
    ctx.fillText(f.state === 'landed' ? 'MAIL DELIVERED' : 'DOWN IN THE VALLEY', W / 2, 190);
  }
}
