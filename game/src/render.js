// Fathom & Foam — painting. Canvas 2D, all art drawn in code: dawn sky,
// the skiff, a 128-metre water column over kelp, wreck and trench, fish
// painted from their species recipes, and the green sonar scope.
import { H, JIGS, SURFACE_Y, W, WORLD_W, depthToY, floorDepthAt, structureAt } from './config.js';
import { lineAngle, sonarReveals } from './world.js';

export const cameraX = (s) => Math.max(0, Math.min(WORLD_W - W, s.boatX - W / 2 + 60));
const sx = (s, x) => x - cameraX(s);

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}
// 0 = dawn, 0.5 = noon, 1 = dusk
const dayT = (s) => Math.max(0, Math.min(1, (s.hour - 5.5) / 14));

function sky(ctx, s) {
  const t = dayT(s), noon = 1 - Math.abs(t - 0.5) * 2;
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE_Y + 30);
  g.addColorStop(0, lerpColor('#2b3a67', '#7ec8e3', noon));
  g.addColorStop(0.65, lerpColor('#e2703a', '#cfeef7', noon));
  g.addColorStop(1, lerpColor('#ffb37e', '#eafafc', noon));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, SURFACE_Y + 2);
  // sun riding its arc
  const sunX = 140 + t * (W - 280), sunY = SURFACE_Y - 18 - Math.sin(t * Math.PI) * 105;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,214,140,0.85)'); glow.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = '#ffe9b8'; ctx.beginPath(); ctx.arc(sunX, sunY, 24, 0, 7); ctx.fill();
  // clouds drifting with parallax
  ctx.fillStyle = `rgba(255,244,230,${0.5 + noon * 0.35})`;
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 317 + s.t * (4 + i)) % (W + 260)) - 130 - cameraX(s) * 0.12 % 200;
    const cy = 26 + (i % 3) * 30, r = 20 + (i % 4) * 8;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 2.1, r * 0.55, 0, 0, 7);
    ctx.ellipse(cx + r, cy - r * 0.4, r * 1.3, r * 0.6, 0, 0, 7);
    ctx.fill();
  }
  // headlands, two parallax layers
  for (const [par, col, base, amp] of [[0.25, 'rgba(43,58,103,0.55)', 150, 46], [0.5, 'rgba(24,48,66,0.8)', 164, 30]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, SURFACE_Y);
    for (let x = 0; x <= W; x += 32) {
      const wx = x + cameraX(s) * par;
      ctx.lineTo(x, base - Math.abs(Math.sin(wx / 420)) * amp - Math.sin(wx / 97) * 6);
    }
    ctx.lineTo(W, SURFACE_Y); ctx.closePath(); ctx.fill();
  }
  // gulls
  ctx.strokeStyle = 'rgba(30,40,60,0.7)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const gx = ((i * 263 + s.t * 14) % (W + 120)) - 60, gy = 44 + (i % 3) * 22 + Math.sin(s.t * 2 + i) * 4;
    const flap = Math.sin(s.t * 7 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(gx - 9, gy + flap); ctx.quadraticCurveTo(gx, gy - 4, gx + 1, gy);
    ctx.quadraticCurveTo(gx + 3, gy - 4, gx + 11, gy + flap); ctx.stroke();
  }
}

function water(ctx, s) {
  const g = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  g.addColorStop(0, '#1b7f8e'); g.addColorStop(0.28, '#14657e');
  g.addColorStop(0.55, '#0d4266'); g.addColorStop(0.82, '#082544'); g.addColorStop(1, '#04122b');
  ctx.fillStyle = g; ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);
  // god rays in the top 60 m
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const rx = ((i * 239 - cameraX(s) * 0.7) % (W + 300) + W + 300) % (W + 300) - 150;
    const grad = ctx.createLinearGradient(rx, SURFACE_Y, rx + 90, depthToY(62));
    grad.addColorStop(0, 'rgba(160,230,240,0.13)'); grad.addColorStop(1, 'rgba(160,230,240,0)');
    ctx.fillStyle = grad; ctx.beginPath();
    ctx.moveTo(rx, SURFACE_Y); ctx.lineTo(rx + 46, SURFACE_Y);
    ctx.lineTo(rx + 150, depthToY(62)); ctx.lineTo(rx + 60, depthToY(62));
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // depth gridlines
  ctx.font = '11px system-ui'; ctx.textAlign = 'left';
  for (let d = 20; d <= 120; d += 20) {
    const y = depthToY(d);
    ctx.strokeStyle = 'rgba(190,235,245,0.10)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    ctx.fillStyle = 'rgba(200,240,250,0.55)'; ctx.fillText(`${d} m`, 10, y - 4);
  }
  // plankton motes
  ctx.fillStyle = 'rgba(210,245,255,0.35)';
  for (let i = 0; i < 70; i++) {
    const px = (i * 173 + Math.sin(s.t * 0.4 + i) * 8 - cameraX(s) * 0.85) % W;
    const py = SURFACE_Y + ((i * 97) % 560) + Math.sin(s.t * 0.7 + i * 2) * 5;
    ctx.fillRect((px + W) % W, py, 2, 2);
  }
  // surface waves + sun glitter
  ctx.strokeStyle = 'rgba(255,240,210,0.75)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 8) {
    const y = SURFACE_Y + Math.sin(x / 46 + s.t * 2.1) * 2.6 + Math.sin(x / 13 - s.t * 3.2) * 1.1;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function seafloor(ctx, s) {
  const cam = cameraX(s);
  ctx.beginPath(); ctx.moveTo(-4, H + 4);
  for (let x = -4; x <= W + 4; x += 10) ctx.lineTo(x, depthToY(floorDepthAt(x + cam)));
  ctx.lineTo(W + 4, H + 4); ctx.closePath();
  const g = ctx.createLinearGradient(0, depthToY(30), 0, H);
  g.addColorStop(0, '#7a6a4a'); g.addColorStop(0.4, '#4a4034'); g.addColorStop(1, '#191623');
  ctx.fillStyle = g; ctx.fill();
  // rock strata + speckle so the deep floor is not a void
  ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    for (let x = -4; x <= W + 4; x += 26) {
      const y = depthToY(floorDepthAt(x + cam)) + 26 + i * 34 + Math.sin((x + cam) / 180 + i) * 7;
      x === -4 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,240,210,0.20)';
  for (let i = 0; i < 90; i++) {
    const wx = i * 29 + 13, x = wx - cam;
    if (x < 0 || x > W) continue;
    ctx.fillRect(x, depthToY(floorDepthAt(wx)) + 8 + (i * 37) % 150, 3, 2);
  }
  // rocks
  ctx.fillStyle = 'rgba(20,18,30,0.55)';
  for (let i = 0; i < 26; i++) {
    const wx = i * 107 + 40, x = wx - cam;
    if (x < -40 || x > W + 40) continue;
    const y = depthToY(floorDepthAt(wx));
    ctx.beginPath(); ctx.ellipse(x, y + 3, 12 + (i % 4) * 6, 6 + (i % 3) * 3, 0, Math.PI, 7); ctx.fill();
  }
}

function kelp(ctx, s) {
  const cam = cameraX(s);
  for (let i = 0; i < 22; i++) {
    const wx = 250 + i * 17 + (i % 5) * 6, x = wx - cam;
    if (x < -30 || x > W + 30) continue;
    const baseY = depthToY(floorDepthAt(wx)), topY = depthToY(6 + (i % 4) * 3);
    ctx.strokeStyle = i % 3 ? 'rgba(34,120,80,0.8)' : 'rgba(52,150,92,0.85)';
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, baseY);
    for (let y = baseY; y > topY; y -= 26) {
      ctx.lineTo(x + Math.sin(y / 55 + s.t * 1.1 + i) * 11, y);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,180,110,0.75)';
    for (let y = baseY - 30; y > topY + 16; y -= 44) {
      const lx = x + Math.sin(y / 55 + s.t * 1.1 + i) * 11;
      ctx.beginPath(); ctx.ellipse(lx + 8, y, 11, 4, 0.6, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(lx - 8, y - 18, 11, 4, -0.6, 0, 7); ctx.fill();
    }
  }
}

function wreck(ctx, s) {
  const x = sx(s, 1180), baseY = depthToY(floorDepthAt(1180));
  if (x < -320 || x > W + 320) return;
  ctx.save(); ctx.translate(x, baseY); ctx.rotate(-0.045);
  ctx.fillStyle = 'rgba(46,34,30,0.92)';
  ctx.beginPath(); // hull
  ctx.moveTo(-150, 0); ctx.lineTo(-128, -38); ctx.lineTo(118, -34); ctx.lineTo(152, -6); ctx.lineTo(120, 4); ctx.lineTo(-110, 4);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(96,58,38,0.9)'; // rust ribs
  for (let i = 0; i < 8; i++) ctx.fillRect(-122 + i * 32, -36, 7, 38);
  ctx.fillStyle = 'rgba(60,44,36,0.95)';
  ctx.fillRect(-96, -78, 9, 46); ctx.fillRect(38, -96, 9, 64); // masts
  ctx.strokeStyle = 'rgba(60,44,36,0.8)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-92, -76); ctx.lineTo(-40, -38); ctx.moveTo(42, -94); ctx.lineTo(96, -36); ctx.stroke();
  ctx.fillStyle = 'rgba(190,220,225,0.5)'; // portholes
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-84 + i * 42, -18, 5, 0, 7); ctx.fill(); }
  ctx.restore();
}

function vents(ctx, s) {
  for (let i = 0; i < 4; i++) {
    const wx = 2160 + i * 74, x = sx(s, wx);
    if (x < -60 || x > W + 60) continue;
    const baseY = depthToY(floorDepthAt(wx)), hgt = 34 + (i % 3) * 20;
    ctx.fillStyle = '#241d2e';
    ctx.beginPath();
    ctx.moveTo(x - 15, baseY); ctx.lineTo(x - 5, baseY - hgt); ctx.lineTo(x + 6, baseY - hgt - 6);
    ctx.lineTo(x + 15, baseY); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,122,60,0.8)';
    ctx.beginPath(); ctx.ellipse(x, baseY - hgt - 3, 6, 3, 0, 0, 7); ctx.fill();
    // bubble plume
    ctx.strokeStyle = 'rgba(200,240,255,0.5)'; ctx.lineWidth = 1.4;
    for (let b = 0; b < 7; b++) {
      const bt = (s.t * 0.24 + b / 7 + i * 0.31) % 1;
      const by = baseY - hgt - bt * 210, bx = x + Math.sin(bt * 9 + i) * 9;
      ctx.beginPath(); ctx.arc(bx, by, 2 + bt * 4, 0, 7); ctx.stroke();
    }
  }
}

// One fish, painted from its recipe. dir: 1 faces right. scale by weight.
export function drawFish(ctx, sp, x, y, dir, scale = 1, opts = {}) {
  const a = sp.art, L = a.len * scale, Hh = L * a.h;
  const wig = Math.sin((opts.phase ?? 0) * 3.2) * 0.14;
  ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1); ctx.rotate(wig * 0.4 + (opts.tilt ?? 0));
  if (opts.glow) { ctx.shadowColor = a.fin; ctx.shadowBlur = 18; }
  // tail
  ctx.fillStyle = a.fin;
  ctx.beginPath();
  if (a.tail === 'fork') {
    ctx.moveTo(-L * 0.42, 0); ctx.lineTo(-L * 0.66, -Hh * 0.52); ctx.lineTo(-L * 0.58, 0);
    ctx.lineTo(-L * 0.66, Hh * 0.52); ctx.closePath();
  } else if (a.tail === 'point') {
    ctx.moveTo(-L * 0.42, 0); ctx.lineTo(-L * 0.78, -Hh * 0.2); ctx.lineTo(-L * 0.78, Hh * 0.2); ctx.closePath();
  } else {
    ctx.ellipse(-L * 0.52, 0, L * 0.17, Hh * 0.5, 0, 0, 7);
  }
  ctx.fill();
  // body
  const g = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  g.addColorStop(0, a.back); g.addColorStop(0.55, a.back); g.addColorStop(1, a.belly);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.1, -Hh * 0.58, L * 0.3, -Hh * 0.34);
  ctx.quadraticCurveTo(L * 0.52, -Hh * 0.1, L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.52, Hh * 0.12, L * 0.28, Hh * 0.36);
  ctx.quadraticCurveTo(-L * 0.12, Hh * 0.56, -L * 0.46, 0);
  ctx.fill();
  ctx.save(); ctx.clip();
  if (a.pattern === 'stripe') {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(-L * 0.46, -Hh * 0.1, L, Hh * 0.18);
  } else if (a.pattern === 'bars') {
    ctx.fillStyle = 'rgba(10,30,50,0.35)';
    for (let i = 0; i < 4; i++) ctx.fillRect(-L * 0.3 + i * L * 0.19, -Hh / 2, L * 0.07, Hh);
  } else if (a.pattern === 'spots' || a.pattern === 'glowspots') {
    ctx.fillStyle = a.pattern === 'glowspots' ? 'rgba(140,255,190,0.95)' : 'rgba(255,255,255,0.65)';
    if (a.pattern === 'glowspots') { ctx.shadowColor = '#7dffb0'; ctx.shadowBlur = 9; }
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.32 + (i % 4) * L * 0.2, -Hh * 0.22 + Math.floor(i / 4) * Hh * 0.4, 2.6 * scale + 1, 0, 7);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  } else if (a.pattern === 'mottle') {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(-L * 0.34 + (i % 3) * L * 0.3, -Hh * 0.2 + Math.floor(i / 3) * Hh * 0.42, L * 0.1, Hh * 0.17, 0.4, 0, 7);
      ctx.fill();
    }
  }
  ctx.restore();
  // dorsal + pectoral fins
  ctx.fillStyle = a.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.16, -Hh * 0.42); ctx.quadraticCurveTo(L * 0.02, -Hh * 0.78, L * 0.2, -Hh * 0.4);
  ctx.quadraticCurveTo(0, -Hh * 0.3, -L * 0.16, -Hh * 0.42); ctx.fill();
  ctx.beginPath();
  ctx.ellipse(L * 0.12, Hh * 0.22, L * 0.13, Hh * 0.14, 0.7 + wig, 0, 7); ctx.fill();
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = Math.max(1.4, scale * 1.6);
  ctx.beginPath(); ctx.arc(L * 0.26, 0, Hh * 0.34, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(L * 0.38, -Hh * 0.13, 3.2 * scale + 0.8, 0, 7); ctx.fill();
  ctx.fillStyle = '#12222e'; ctx.beginPath(); ctx.arc(L * 0.4, -Hh * 0.13, 1.7 * scale + 0.5, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.arc(L * 0.5, Hh * 0.06, Hh * 0.12, 2.6, 4.2); ctx.stroke();
  if (a.lure) {
    ctx.strokeStyle = a.fin; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(L * 0.3, -Hh * 0.4);
    ctx.quadraticCurveTo(L * 0.62, -Hh * 0.95, L * 0.78, -Hh * 0.62); ctx.stroke();
    ctx.fillStyle = '#a8ffc8'; ctx.shadowColor = '#7dffb0'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.arc(L * 0.78, -Hh * 0.6, 5.5 * scale + 1.5, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

function boat(ctx, s) {
  const x = sx(s, s.boatX), bob = Math.sin(s.t * 1.7) * 2.4;
  const y = SURFACE_Y + bob, dir = s.facing;
  // wake
  if (Math.abs(s.boatVX) > 12) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - dir * (52 + i * 22), SURFACE_Y + 4 + i * 3);
      ctx.lineTo(x - dir * (86 + i * 30), SURFACE_Y + 7 + i * 4);
      ctx.stroke();
    }
  }
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(s.t * 1.7 + 0.6) * 0.012 + s.boatVX * 0.00012);
  ctx.scale(dir, 1);
  // hull
  ctx.fillStyle = '#0f5e63';
  ctx.beginPath();
  ctx.moveTo(-64, -6); ctx.lineTo(58, -6); ctx.lineTo(44, 20); ctx.lineTo(-44, 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e2543e'; ctx.fillRect(-64, -12, 122, 7);
  ctx.fillStyle = '#f7f3e8'; ctx.fillRect(-58, -16, 112, 5);
  ctx.save(); ctx.scale(dir, 1); // counter the hull flip so the name reads
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 11px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('FATHOM', -6 * dir, 12);
  ctx.restore();
  // cabin + mast + lantern
  ctx.fillStyle = '#f7f3e8'; ctx.fillRect(-44, -46, 40, 32);
  ctx.fillStyle = '#274b73'; ctx.fillRect(-38, -40, 13, 13); ctx.fillRect(-20, -40, 13, 13);
  ctx.fillStyle = '#0f5e63'; ctx.fillRect(-48, -52, 48, 7);
  ctx.strokeStyle = '#5a4632'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(6, -14); ctx.lineTo(6, -92); ctx.stroke();
  ctx.fillStyle = '#ffd166'; ctx.shadowColor = '#ffb37e'; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.arc(6, -96, 5, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
  // crates + coiled line
  ctx.fillStyle = '#b07a45'; ctx.fillRect(-58, -30, 16, 15); ctx.fillRect(-58, -44, 14, 13);
  ctx.strokeStyle = '#d9c9a3'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(38, -18, 8, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.arc(38, -18, 4.5, 0, 7); ctx.stroke();
  // fisher with rod (rod bends toward the jig / fish)
  const fx = 26, fy = -14;
  ctx.strokeStyle = '#20303e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 2, fy - 26); ctx.stroke(); // torso
  ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx - 7, fy + 2); ctx.moveTo(fx, fy); ctx.lineTo(fx + 8, fy + 2); ctx.stroke();
  ctx.fillStyle = '#e8b48c'; ctx.beginPath(); ctx.arc(fx + 3, fy - 33, 7, 0, 7); ctx.fill();
  ctx.fillStyle = '#e2543e'; ctx.beginPath(); ctx.arc(fx + 3, fy - 36, 7.5, Math.PI, 7); ctx.fill();
  ctx.fillRect(fx + 3, fy - 38, 11, 3.4); // cap brim
  ctx.restore();
  // rod + line in world space (tip over the water where the jig hangs)
  const tipX = x + dir * 92, tipY = y - 88;
  const bend = s.hooked ? Math.min(1, s.strain + 0.35) : s.jig.inWater ? 0.22 : 0.06;
  const jx = sx(s, s.jig.x), jy = depthToY(Math.max(0, s.jig.depth));
  const pullX = s.jig.inWater ? Math.sign(jx - tipX) * bend * 26 : 0;
  ctx.strokeStyle = '#3a2c1e'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + dir * 28, y - 38);
  ctx.quadraticCurveTo(x + dir * 66, y - 76, tipX + pullX, tipY + bend * 20);
  ctx.stroke();
  if (s.jig.inWater || s.hooked) {
    const strainCol = s.strain > 0.55 ? '#ff5a4e' : s.strain > 0.25 ? '#ffb37e' : 'rgba(240,250,255,0.9)';
    ctx.strokeStyle = strainCol; ctx.lineWidth = s.hooked ? 2.2 : 1.6;
    ctx.beginPath(); ctx.moveTo(tipX + pullX, tipY + bend * 20);
    const sag = Math.min(46, Math.abs(jx - tipX) * 0.16);
    ctx.quadraticCurveTo((tipX + jx) / 2, (tipY + jy) / 2 + sag * 0.4, jx, jy);
    ctx.stroke();
  }
  return { tipX, tipY };
}

function jigDraw(ctx, s) {
  if (!s.jig.inWater || s.hooked) return;
  const x = sx(s, s.jig.x), y = depthToY(s.jig.depth);
  const jig = JIGS[s.jigIndex];
  if (jig.cadence === 'glow' || s.jig.pulse > 0.1) {
    const r = 26 + s.jig.pulse * 30;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, jig.cadence === 'glow' ? 'rgba(140,255,170,0.5)' : 'rgba(255,230,160,0.35)');
    g.addColorStop(1, 'rgba(140,255,170,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(s.t * 6) * 0.35 + s.jig.sway * 0.01);
  ctx.fillStyle = jig.color;
  if (jig.id === 'squid') {
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 15, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = jig.color; ctx.lineWidth = 2.4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath(); ctx.moveTo(i * 3, 13);
      ctx.quadraticCurveTo(i * 5, 24, i * 3 + Math.sin(s.t * 8 + i) * 4, 32); ctx.stroke();
    }
    ctx.fillStyle = '#0c2b18';
    ctx.beginPath(); ctx.arc(-3, -4, 2, 0, 7); ctx.arc(3, -4, 2, 0, 7); ctx.fill();
  } else if (jig.id === 'minnow') {
    ctx.beginPath();
    ctx.moveTo(-16, 0); ctx.quadraticCurveTo(0, -6, 17, 0); ctx.quadraticCurveTo(0, 6, -16, 0); ctx.fill();
    ctx.fillStyle = '#e2543e'; ctx.beginPath();
    ctx.moveTo(-16, 0); ctx.lineTo(-23, -6); ctx.lineTo(-23, 6); ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 16, 0.3, 0, 7); ctx.fill();
    ctx.fillStyle = '#e2543e'; ctx.beginPath(); ctx.arc(0, -8, 3.4, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(230,240,245,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(2, 17, 5, 0.4, 4.6); ctx.stroke(); // hook
  ctx.restore();
  // depth tag
  ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(4,24,38,0.72)';
  const label = `${s.jig.depth.toFixed(0)} m`;
  ctx.fillRect(x + 14, y - 10, ctx.measureText(label).width + 12, 20);
  ctx.fillStyle = '#c9f2ff'; ctx.fillText(label, x + 20, y + 4);
}

function sonarScope(ctx, s) {
  const x0 = W - 178, y0 = 96, w = 162, h = H - y0 - 18;
  ctx.fillStyle = 'rgba(3,22,18,0.88)';
  ctx.beginPath(); ctx.roundRect(x0, y0, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(110,255,180,0.5)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#8dffc0'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'left';
  ctx.fillText('SONAR', x0 + 12, y0 + 22);
  const ready = s.t >= s.sonarReadyAt, live = s.t < s.sonarUntil;
  ctx.font = '11px system-ui';
  ctx.fillStyle = live ? '#8dffc0' : ready ? '#ffe9a8' : 'rgba(160,220,190,0.55)';
  ctx.fillText(live ? `ping live ${(s.sonarUntil - s.t).toFixed(0)}s` : ready ? 'E — ping ready' : 'recharging…', x0 + 62, y0 + 22);
  const top = y0 + 34, bot = y0 + h - 12;
  const dy = (d) => top + (d / 128) * (bot - top);
  // sweep cone + floor trace
  ctx.strokeStyle = 'rgba(110,255,180,0.28)';
  for (let d = 20; d <= 120; d += 20) {
    ctx.beginPath(); ctx.moveTo(x0 + 8, dy(d)); ctx.lineTo(x0 + w - 8, dy(d)); ctx.stroke();
    ctx.fillStyle = 'rgba(140,255,195,0.6)'; ctx.font = '10px system-ui';
    ctx.fillText(`${d}`, x0 + w - 26, dy(d) - 3);
  }
  ctx.strokeStyle = '#57d68f'; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const wx = s.boatX - 200 + (i / 24) * 400;
    const px = x0 + 10 + (i / 24) * (w - 20), py = dy(floorDepthAt(wx));
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  // boat mark + jig mark
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.moveTo(x0 + w / 2 - 7, top - 4); ctx.lineTo(x0 + w / 2 + 7, top - 4); ctx.lineTo(x0 + w / 2, top + 4); ctx.closePath(); ctx.fill();
  if (s.jig.inWater) {
    const jx = x0 + w / 2 + (s.jig.x - s.boatX) / 400 * (w - 20);
    ctx.fillStyle = JIGS[s.jigIndex].color;
    ctx.beginPath(); ctx.arc(jx, dy(s.jig.depth), 4, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,233,168,0.6)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x0 + w / 2, top); ctx.lineTo(jx, dy(s.jig.depth)); ctx.stroke();
  }
  // fish arcs — the whole point of pinging
  if (live) {
    for (const f of s.fish) {
      if (!sonarReveals(s, f)) continue;
      const px = Math.max(x0 + 14, Math.min(x0 + w - 14, x0 + w / 2 + (f.x - s.boatX) / 400 * (w - 20))), py = dy(f.depth);
      const size = 5 + Math.min(13, f.kg * 1.6);
      ctx.strokeStyle = f.curious ? '#ffe066' : '#7dffb0'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.arc(px, py + size * 0.4, size, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      if (s.levels.sonar >= 2) {
        ctx.fillStyle = 'rgba(180,255,215,0.9)'; ctx.font = '9px system-ui'; ctx.textAlign = 'center';
        ctx.fillText(f.sp.name.split(' ').pop(), px, py - size - 2);
        ctx.textAlign = 'left';
      }
    }
    if (s.hooked) {
      const px = x0 + w / 2 + s.hooked.offset / 400 * (w - 20), py = dy(s.hooked.depth);
      ctx.strokeStyle = '#ff8a7a'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.arc(px, py + 6, 13, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(140,255,195,0.45)'; ctx.font = '11px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('ping to see', x0 + w / 2, top + 66);
    ctx.fillText('what is down there', x0 + w / 2, top + 82);
    ctx.textAlign = 'left';
  }
  // ping rings in the water itself
  const pt = s.t - s.pingT;
  if (pt < 1.6) {
    const bx = sx(s, s.boatX);
    for (let i = 0; i < 3; i++) {
      const r = (pt * 340 - i * 60);
      if (r <= 0) continue;
      ctx.strokeStyle = `rgba(125,255,176,${0.4 * (1 - pt / 1.6)})`; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(bx, SURFACE_Y + 6, r, 0.15, Math.PI - 0.15); ctx.stroke();
    }
  }
}

export function render(ctx, s, fx) {
  sky(ctx, s);
  water(ctx, s);
  kelp(ctx, s);
  wreck(ctx, s);
  vents(ctx, s);
  seafloor(ctx, s);
  // structure name on the floor
  const st = structureAt(s.boatX);
  ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(220,245,250,0.75)';
  ctx.fillText(`${st.name} — ${st.blurb}`, Math.max(170, Math.min(W - 350, sx(s, st.x))), H - 58);
  // fish: shallow ones you can see; deep ones are silhouettes until pinged
  for (const f of s.fish) {
    const x = sx(s, f.x), y = depthToY(f.depth);
    if (x < -130 || x > W + 130) continue;
    const revealed = sonarReveals(s, f) || f.curious;
    const visibility = f.depth < 26 ? 0.92 : revealed ? 0.95 : Math.max(0.16, 0.75 - f.depth / 130);
    ctx.globalAlpha = visibility;
    const scale = 0.52 + Math.min(0.5, f.kg * 0.065);
    drawFish(ctx, f.sp, x, y, f.dir, scale, { phase: f.phase, glow: revealed && f.depth > 55 });
    ctx.globalAlpha = 1;
    if (f.curious && !s.hooked) {
      ctx.strokeStyle = f.interest > 0.8 ? '#ffe066' : 'rgba(255,224,102,0.55)';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(x, y, 30 + Math.sin(s.t * 6) * 3, -Math.PI / 2, -Math.PI / 2 + f.interest * Math.PI * 2); ctx.stroke();
      if (f.interest > 0.8) {
        ctx.fillStyle = '#ffe066'; ctx.font = 'bold 26px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('!', x, y - 42);
      }
    }
  }
  jigDraw(ctx, s);
  // hooked fish on the line
  if (s.hooked) {
    const h = s.hooked, x = sx(s, s.boatX + h.offset), y = depthToY(h.depth);
    const shake = h.shakeT > 0 ? Math.sin(s.t * 42) * 0.22 : 0;
    const scale = 0.6 + Math.min(0.62, h.kg * 0.075);
    drawFish(ctx, h.sp, x, y, h.runDir, scale, { phase: s.t * 2.4, tilt: shake + (h.depth < 8 ? -0.5 : 0.12), glow: h.depth > 55 });
    if (h.depth < 6) { // thrashing at the surface
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(x + Math.sin(s.t * 9 + i * 2) * 26, SURFACE_Y + 3, 12 + i * 7, Math.PI, 7);
        ctx.stroke();
      }
    }
  }
  boat(ctx, s);
  // fx particles (splashes, bubbles, coin sparkles)
  for (const p of fx) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  sonarScope(ctx, s);
  // vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.55, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,10,24,0.34)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
export { lineAngle };
