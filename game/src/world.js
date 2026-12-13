// Fathom & Foam — the rules. Pure simulation, no DOM: main.js feeds it
// input and dt, render.js paints the state, tests drive it headless.
// The core loop is vertical jigging from a skiff: motor over structure,
// ping the sonar, drop a jig to the depth the arcs promised, work it in
// the cadence those fish read, then fight by boat position — keep the
// line angle honest while the fish runs, or the strain parts the line.
import { BOAT_MIN_X, BOAT_MAX_X, DAY_END_HOUR, DAY_START_HOUR, HOURS_PER_SEC, JIGS, MAX_DEPTH, STRUCTURES, UPGRADES, floorDepthAt, structureAt } from './config.js';
import { SPECIES, rollWeight, speciesById } from './species.js';
import { makeRng } from './random.js';

export const SONAR_DUR = [7, 10, 14];
export const SONAR_RANGE = [190, 280, 380];
export const MOTOR_SPEED = [95, 135, 185];   // world units / s
export const REEL_RATE = [7.5, 9.5, 12.5];  // metres of depth / s
export const SNAP_ANGLE = 0.62;              // radians from vertical

export function createWorld(seed = 7) {
  const rng = makeRng(seed);
  const s = {
    rng, t: 0, day: 1, hour: DAY_START_HOUR,
    boatX: 820, boatVX: 0, facing: 1,
    jig: { depth: 0, x: 820, vy: 0, sway: 0, inWater: false, lastStroke: -9, strokeGap: 9, pulse: 0 },
    jigIndex: 0, ownedJigs: ['spoon'],
    levels: { sonar: 0, motor: 0, winch: 0 },
    coins: 60, hold: [], caughtToday: [], dex: {}, totalCaught: 0,
    fish: [], hooked: null, lastCatch: null, catchCardT: 0,
    sonarUntil: -1, sonarReadyAt: 0, pingT: -9,
    strain: 0, message: '', messageT: 0, events: [],
    contracts: [], marketHour: -1, priceMult: {},
    stats: { pings: 0, strokes: 0, strikes: 0, landed: 0, snapped: 0, spooled: 0 },
  };
  rollContracts(s);
  rollMarket(s, true);
  for (let i = 0; i < 30; i++) s.fish.push(spawnFish(s, true));
  return s;
}

function weightedSpecies(rng, structureId) {
  const pool = SPECIES.filter((sp) => sp.homes.includes(structureId));
  const weights = pool.map((sp) => Math.pow(0.42, sp.rarity - 1));
  let r = rng.next() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) return pool[i]; }
  return pool[0];
}

export function spawnFish(s, anywhere = false) {
  const st = anywhere ? s.rng.pick(STRUCTURES) : structureAt(s.boatX + s.rng.range(-500, 500));
  const sp = weightedSpecies(s.rng, st.id);
  const x = Math.max(70, Math.min(2530, st.x + s.rng.range(-st.span / 2, st.span / 2)));
  const floor = floorDepthAt(x);
  const hi = Math.min(sp.depth[1], floor - 2);
  const depth = Math.max(3, Math.min(floor - 1.5, s.rng.range(sp.depth[0], Math.max(sp.depth[0] + 1, hi))));
  return {
    sp, x, depth, homeDepth: depth, dir: s.rng.chance(0.5) ? 1 : -1,
    speed: s.rng.range(6, 16) * (0.6 + sp.run * 0.35), interest: 0,
    phase: s.rng.range(0, Math.PI * 2), kg: rollWeight(s.rng, sp), curious: false,
  };
}

export function currentAt(s) {
  // Tide turns twice a day; the jig drifts with it, so park up-current.
  return Math.sin(((s.hour - DAY_START_HOUR) / (DAY_END_HOUR - DAY_START_HOUR)) * Math.PI * 2) * 14;
}

export function rollMarket(s, force = false) {
  const h = Math.floor(s.hour);
  if (!force && h === s.marketHour) return false;
  s.marketHour = h;
  const rng = makeRng(s.day * 1000 + h * 37 + 11);
  for (const sp of SPECIES) s.priceMult[sp.id] = +(0.72 + rng.next() * 0.95).toFixed(2);
  return true;
}
export const marketValue = (s, sp, kg) => Math.max(1, Math.round(kg * sp.price * (s.priceMult[sp.id] ?? 1)));
export const holdKg = (s) => +s.hold.reduce((a, c) => a + c.kg, 0).toFixed(2);
export const holdWorth = (s) => s.hold.reduce((a, c) => a + marketValue(s, speciesById(c.spId), c.kg), 0);

export function rollContracts(s) {
  const rng = makeRng(s.day * 7919 + 5);
  const picks = [...SPECIES].sort(() => rng.next() - 0.5).slice(0, 3);
  s.contracts = picks.map((sp) => ({
    spId: sp.id, need: sp.rarity >= 4 ? 1 : rng.int(2, 3), got: 0,
    bonus: Math.round(sp.price * (sp.rarity >= 4 ? 2.2 : 1.1)), done: false,
  }));
}

// How fast a fish commits to the jig. Cadence is the language: the right
// jig worked at the right rhythm is three times as interesting; deep fish
// barely see anything that does not glow.
export function interestRate(s, fish) {
  const jig = JIGS[s.jigIndex];
  const dx = Math.abs(fish.x - s.jig.x), dd = Math.abs(fish.depth - s.jig.depth);
  if (!s.jig.inWater || dx > 110 || dd > 16) return 0;
  let rate = 0.14 * (1 - dd / 22) * (1 - dx / 160);
  if (jig.cadence === fish.sp.cadence) rate *= 3.0; else rate *= 0.35;
  const gap = s.jig.strokeGap;
  const rhythm = fish.sp.cadence === 'dart' ? gap < 0.65 : gap > 0.9 && gap < 2.4;
  if (rhythm && s.t - s.jig.lastStroke < 2.6) rate *= 1.7;
  if (fish.depth > 55 && jig.cadence !== 'glow') rate *= 0.15;
  if (fish.depth <= 55 && jig.cadence === 'glow') rate *= 0.55;
  return Math.max(0, rate);
}

export function pingSonar(s) {
  if (s.t < s.sonarReadyAt) return false;
  s.sonarUntil = s.t + SONAR_DUR[s.levels.sonar];
  s.sonarReadyAt = s.t + SONAR_DUR[s.levels.sonar] + 3;
  s.pingT = s.t; s.stats.pings++;
  s.events.push({ type: 'ping' });
  return true;
}
export const sonarReveals = (s, fish) =>
  s.t < s.sonarUntil && Math.abs(fish.x - s.boatX) < SONAR_RANGE[s.levels.sonar];

export function strokeJig(s) {
  if (!s.jig.inWater || s.hooked) return false;
  s.jig.strokeGap = s.t - s.jig.lastStroke;
  s.jig.lastStroke = s.t; s.jig.pulse = 1; s.stats.strokes++;
  const cad = JIGS[s.jigIndex].cadence;
  s.jig.vy = cad === 'dart' ? -13 : cad === 'glow' ? -6 : -9;
  if (cad === 'dart') s.jig.sway += (s.rng.chance(0.5) ? 1 : -1) * 26;
  s.events.push({ type: 'stroke', cadence: cad });
  return true;
}

function hookFish(s, fish) {
  s.fish = s.fish.filter((f) => f !== fish);
  const stamina = fish.sp.stamina * (0.7 + fish.kg / fish.sp.kg[1] * 0.6);
  s.hooked = {
    sp: fish.sp, kg: fish.kg, depth: fish.depth, offset: fish.x - s.boatX,
    stamina, maxStamina: stamina, runDir: fish.dir, runT: s.rng.range(1.2, 2.6),
    shakeT: 0, t: 0,
  };
  s.strain = 0; s.stats.strikes++;
  s.message = `${fish.sp.name} on! Chase the run, reel when the line is honest.`;
  s.messageT = 3.2;
  s.events.push({ type: 'strike', spId: fish.sp.id });
}

function landFish(s) {
  const h = s.hooked; s.hooked = null; s.strain = 0;
  const isNew = !s.dex[h.sp.id];
  s.dex[h.sp.id] = Math.max(s.dex[h.sp.id] ?? 0, h.kg);
  const value = marketValue(s, h.sp, h.kg);
  const rec = { spId: h.sp.id, kg: h.kg, value, hour: s.hour };
  s.hold.push(rec); s.caughtToday.push(rec); s.totalCaught++; s.stats.landed++;
  s.lastCatch = { ...rec, isNew }; s.catchCardT = 4.2;
  s.jig.depth = 0; s.jig.inWater = false;
  for (const c of s.contracts) {
    if (!c.done && c.spId === h.sp.id) {
      c.got++;
      if (c.got >= c.need) { c.done = true; s.coins += c.bonus; s.events.push({ type: 'contract', bonus: c.bonus, spId: c.spId }); }
    }
  }
  s.events.push({ type: 'landed', spId: h.sp.id, kg: h.kg, value, isNew });
  s.fish.push(spawnFish(s));
}

function loseFish(s, why) {
  const h = s.hooked; s.hooked = null; s.strain = 0;
  s.jig.depth = 0; s.jig.inWater = false;
  if (why === 'snap') s.stats.snapped++; else s.stats.spooled++;
  s.message = why === 'snap'
    ? `The line parted — too much angle on the ${h.sp.name}.`
    : `Spooled! The ${h.sp.name} took every metre of line.`;
  s.messageT = 3.4;
  s.events.push({ type: 'lost', why, spId: h.sp.id });
  s.fish.push(spawnFish(s));
}

// One simulation step. input: {left,right,up,down,reel} held keys;
// edges (stroke/ping) are called directly by input.js / tests.
export function tick(s, input, dt) {
  s.t += dt;
  s.hour += HOURS_PER_SEC * dt;
  if (s.messageT > 0) s.messageT -= dt;
  if (s.catchCardT > 0) s.catchCardT -= dt;
  if (rollMarket(s)) s.events.push({ type: 'market' });
  if (s.hour >= DAY_END_HOUR) {
    s.day++; s.hour = DAY_START_HOUR; s.caughtToday = [];
    rollContracts(s); rollMarket(s, true);
    s.message = `Dawn, day ${s.day}. The market board is wiped and rewritten.`;
    s.messageT = 4; s.events.push({ type: 'dawn', day: s.day });
  }

  // Boat: motor with a little inertia; you fish where you park.
  const motor = MOTOR_SPEED[s.levels.motor];
  const want = (input.right ? motor : 0) - (input.left ? motor : 0);
  s.boatVX += (want - s.boatVX) * Math.min(1, dt * 2.2);
  s.boatX = Math.max(BOAT_MIN_X, Math.min(BOAT_MAX_X, s.boatX + s.boatVX * dt));
  if (Math.abs(s.boatVX) > 4) s.facing = Math.sign(s.boatVX);

  // Jig: W/S winch it up and down; strokes lift it, gravity flutters it
  // back; tide current and boat motion drag it sideways.
  const jig = s.jig;
  jig.pulse = Math.max(0, jig.pulse - dt * 1.6);
  if (!s.hooked) {
    if (input.down) { jig.depth += 16 * dt; jig.inWater = jig.depth > 0.4; }
    if (input.up) jig.depth -= 18 * dt;
    if (jig.inWater) {
      jig.vy += (JIGS[s.jigIndex].cadence === 'flutter' ? 7 : 11) * dt; // flutter falls slow
      jig.vy *= Math.exp(-dt * 1.4);
      jig.depth += jig.vy * dt;
      jig.sway *= Math.exp(-dt * 1.1);
      const drift = currentAt(s) * dt + s.boatVX * dt * 0.55;
      jig.x += drift + jig.sway * dt;
      jig.x += ((s.boatX) - jig.x) * Math.min(1, dt * 0.16); // line pulls it home, slowly
    } else {
      jig.x = s.boatX; jig.vy = 0;
    }
    const floor = floorDepthAt(jig.x);
    jig.depth = Math.max(0, Math.min(floor - 0.6, jig.depth));
    if (jig.depth <= 0.05) { jig.depth = 0; jig.inWater = false; jig.x = s.boatX; }
  }

  // Roaming fish; curious ones close on the jig and commit.
  for (const f of s.fish) {
    f.phase += dt * 2.2;
    const rate = interestRate(s, f);
    if (rate > 0) {
      f.interest = Math.min(1.15, f.interest + rate * dt);
      f.curious = f.interest > 0.25;
    } else {
      f.interest = Math.max(0, f.interest - dt * 0.08);
      f.curious = f.interest > 0.25;
    }
    if (f.curious && jig.inWater && !s.hooked) {
      const tx = jig.x + Math.sin(f.phase * 0.7) * 14, td = jig.depth + Math.sin(f.phase) * 1.6;
      f.x += Math.sign(tx - f.x) * Math.min(Math.abs(tx - f.x), f.speed * 1.7 * dt);
      f.depth += (td - f.depth) * Math.min(1, dt * 1.6);
      f.dir = tx >= f.x ? 1 : -1;
      if (f.interest >= 1 && Math.abs(f.x - jig.x) < 26 && Math.abs(f.depth - jig.depth) < 5) {
        hookFish(s, f);
        break;
      }
    } else {
      f.x += f.dir * f.speed * dt;
      f.depth += (f.homeDepth + Math.sin(f.phase * 0.5) * 2.5 - f.depth) * Math.min(1, dt * 0.5);
      if (f.x < 60) f.dir = 1;
      if (f.x > 2540) f.dir = -1;
      if (s.rng.chance(dt * 0.02)) f.dir *= -1;
    }
    f.depth = Math.max(2.5, Math.min(floorDepthAt(f.x) - 1.5, f.depth));
  }

  // The fight: position, not mashing. Reel only pays when the line angle
  // is honest; strain builds fast past SNAP_ANGLE and parts the line.
  if (s.hooked) {
    const h = s.hooked; h.t += dt;
    h.runT -= dt;
    if (h.runT <= 0) { // telegraphed turn: head-shake, then a new run
      h.shakeT = 0.55; h.runT = s.rng.range(1.6, 3.4);
      h.runDir = s.rng.chance(0.72) ? -h.runDir : h.runDir;
      s.events.push({ type: 'turn', dir: h.runDir });
    }
    if (h.shakeT > 0) h.shakeT -= dt;
    const tired = 1 - 0.55 * (1 - h.stamina / h.maxStamina);
    const runSpeed = h.sp.run * 34 * tired * (h.shakeT > 0 ? 0.25 : 1);
    h.offset += h.runDir * runSpeed * dt - s.boatVX * dt; // chasing closes the angle
    const angle = Math.atan2(Math.abs(h.offset), Math.max(14, h.depth)); // line length, not depth alone
    if (input.reel) {
      if (angle < SNAP_ANGLE) {
        h.depth -= REEL_RATE[s.levels.winch] * dt * (h.shakeT > 0 ? 1.35 : 1);
        h.offset *= Math.exp(-dt * 1.1); // winch drags it under the boat
        h.stamina = Math.max(0, h.stamina - dt * 4.2);
        s.strain = Math.max(0, s.strain - dt * 0.5);
        if (s.rng.chance(dt * 9)) s.events.push({ type: 'reelclick' });
      } else {
        s.strain += dt * (0.55 + (angle - SNAP_ANGLE) * 2.2);
        h.stamina = Math.max(0, h.stamina - dt * 1.2);
      }
    } else {
      h.stamina = Math.min(h.maxStamina, h.stamina + dt * 1.1); // rest and it recovers
      h.depth += h.sp.dive * 2.6 * tired * dt;                    // and sounds for the bottom
      s.strain = Math.max(0, s.strain - dt * 0.35);
    }
    h.depth = Math.min(floorDepthAt(s.boatX + h.offset) - 1, h.depth);
    jig.depth = h.depth; jig.x = s.boatX + h.offset; jig.inWater = true;
    if (s.strain >= 1) loseFish(s, 'snap');
    else if (Math.abs(h.offset) > 300) loseFish(s, 'spool');
    else if (h.depth <= 1.6) landFish(s);
  }
  return s;
}

export const lineAngle = (s) => s.hooked
  ? Math.atan2(Math.abs(s.hooked.offset), Math.max(14, s.hooked.depth)) : 0;

// ---- Market & outfitter -------------------------------------------------
export function sellHold(s) {
  if (!s.hold.length) return 0;
  const total = holdWorth(s);
  s.coins += total; s.hold = [];
  s.events.push({ type: 'sold', total });
  return total;
}
export function buyJig(s, id) {
  const jig = JIGS.find((j) => j.id === id);
  if (!jig || s.ownedJigs.includes(id) || s.coins < jig.price) return false;
  s.coins -= jig.price; s.ownedJigs.push(id);
  s.jigIndex = JIGS.indexOf(jig);
  s.events.push({ type: 'bought', what: jig.name });
  return true;
}
export function buyUpgrade(s, id) {
  const up = UPGRADES.find((u) => u.id === id);
  const lvl = s.levels[id];
  if (!up || lvl >= up.prices.length || s.coins < up.prices[lvl]) return false;
  s.coins -= up.prices[lvl]; s.levels[id]++;
  s.events.push({ type: 'bought', what: up.name });
  return true;
}
export function cycleJig(s) {
  const owned = JIGS.filter((j) => s.ownedJigs.includes(j.id));
  const cur = owned.indexOf(JIGS[s.jigIndex]);
  s.jigIndex = JIGS.indexOf(owned[(cur + 1) % owned.length]);
  return JIGS[s.jigIndex];
}
export { JIGS, UPGRADES, SPECIES, speciesById, structureAt, floorDepthAt, MAX_DEPTH };
