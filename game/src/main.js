// Fathom & Foam — boot, loop, event wiring. Simulation lives in world.js,
// painting in render.js/panels.js, sound in audio.js.
import { H, SURFACE_Y, W, depthToY } from './config.js';
import { buyJig, buyUpgrade, createWorld, cycleJig, pingSonar, sellHold, strokeJig, tick } from './world.js';
import { cameraX, render } from './render.js';
import * as panels from './panels.js';
import { createInput } from './input.js';
import { initAudio, sfx, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const s = createWorld(seed);
const ui = { panel: null, title: true, floaters: [] };
const fx = [];
const shot = params.get('shot');
if (shot) Object.assign(ui, stageShot(s, shot));

function floater(text, x, y, color = '#ffe9a8') {
  ui.floaters.push({ text, x, y, color, age: 0, life: 1.8 });
}
function burst(x, y, n, color, speed = 90) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.7);
    fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, r: 1.6 + Math.random() * 2.6, color, age: 0, life: 0.7 + Math.random() * 0.5 });
  }
}
const boatScreenX = () => s.boatX - cameraX(s);

function drainEvents() {
  for (const e of s.events.splice(0)) {
    switch (e.type) {
      case 'ping': sfx.ping(); break;
      case 'stroke': sfx.stroke(e.cadence); break;
      case 'strike':
        sfx.strike(); burst(s.jig.x - cameraX(s), depthToY(s.jig.depth), 22, '#c9f2ff');
        floater('STRIKE!', s.jig.x - cameraX(s), depthToY(s.jig.depth) - 30, '#ffe066');
        status.textContent = s.message; break;
      case 'turn': sfx.turn(); break;
      case 'reelclick': sfx.reelclick(); break;
      case 'landed':
        sfx.landed(); sfx.splash();
        burst(boatScreenX() + 60, SURFACE_Y, 30, '#ffffff');
        floater(`+${e.kg.toFixed(1)} kg · ${e.value} coins`, boatScreenX() + 60, SURFACE_Y - 46, '#8dff9a');
        status.textContent = `Landed a ${e.kg} kg fish worth ${e.value} coins. Hold: ${s.hold.length} fish.`;
        break;
      case 'lost': sfx.lost(); status.textContent = s.message; break;
      case 'sold': sfx.sold(); floater(`+${e.total} coins`, 640, 300, '#ffd166'); break;
      case 'bought': sfx.bought(); floater(e.what, 640, 340, '#8dff9a'); break;
      case 'contract': sfx.contract(); floater(`contract bonus +${e.bonus}`, 640, 250, '#ffd166'); break;
      case 'market': sfx.market(); floater('market board rewritten', 640, 120, '#c9f2ff'); break;
      case 'dawn': sfx.dawn(); break;
    }
  }
}

const BUY_ACTIONS = ['upgrade:sonar', 'upgrade:motor', 'upgrade:winch', 'jig:minnow', 'jig:squid'];
function doBuy(action) {
  const [kind, id] = action.split(':');
  const ok = kind === 'jig' ? buyJig(s, id) : buyUpgrade(s, id);
  if (!ok) floater('not enough coins / already owned', 640, 380, '#ff8a6b');
  drainEvents();
}
const input = createInput(canvas, {
  any() { initAudio(); if (ui.title && !shot) ui.title = false; },
  stroke() { if (!ui.panel) strokeJig(s); },
  ping() { if (!ui.panel) pingSonar(s); },
  cycleJig() {
    const j = cycleJig(s);
    floater(j.name, boatScreenX(), SURFACE_Y - 130, j.color);
  },
  togglePanel(name) { ui.panel = ui.panel === name ? null : name; ui.title = false; },
  closePanel() { ui.panel = null; },
  confirm() { if (ui.panel === 'manifest') { sellHold(s); drainEvents(); } },
  buy(i) { if (ui.panel === 'manifest') doBuy(BUY_ACTIONS[i]); },
  mute() { floater(toggleMute() ? 'muted' : 'sound on', 640, 120); },
  click(x, y) {
    if (ui.panel !== 'manifest') return false;
    for (const c of panels.clickables) {
      if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) {
        if (c.action === 'sell') { sellHold(s); drainEvents(); } else doBuy(c.action);
        return true;
      }
    }
    return false;
  },
});

function fitCanvas() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
  canvas.style.left = `${(innerWidth - W * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - H * scale) / 2}px`;
  canvas.style.position = 'fixed';
}
addEventListener('resize', fitCanvas);
fitCanvas();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (shot) { /* staged frame: hold the sea still */ }
  else if (!ui.panel || s.hooked) {
    tick(s, { ...input.held, reel: input.held.reel }, dt);
  } else {
    s.t += dt; // panels pause the sea, not the light
  }
  drainEvents();
  for (const p of fx) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; }
  for (let i = fx.length - 1; i >= 0; i--) if (fx[i].age > fx[i].life) fx.splice(i, 1);
  for (const f of ui.floaters) f.age += dt;
  ui.floaters = ui.floaters.filter((f) => f.age < f.life);
  render(ctx, s, fx);
  panels.hud(ctx, s, ui);
  if (!ui.title) panels.fightGauge(ctx, s);
  panels.catchCard(ctx, s);
  if (ui.title) panels.titleCard(ctx, s);
  if (ui.panel === 'manifest') panels.manifest(ctx, s);
  if (ui.panel === 'dex') panels.dex(ctx, s);
  if (ui.panel === 'help') panels.help(ctx, s);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
status.textContent = 'Fathom and Foam. A D to motor, E to ping sonar, S to drop the jig, space to stroke and reel, L for the manifest and market.';
