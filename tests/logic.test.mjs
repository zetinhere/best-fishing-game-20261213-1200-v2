// Logic tests for Fathom & Foam — run: node tests/logic.test.mjs
import assert from 'node:assert';
import { floorDepthAt, structureAt } from '../game/src/config.js';
import { SPECIES, speciesById } from '../game/src/species.js';
import {
  buyJig, buyUpgrade, createWorld, holdKg, holdWorth, interestRate, lineAngle,
  marketValue, pingSonar, sellHold, sonarReveals, spawnFish, strokeJig, tick,
} from '../game/src/world.js';

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log(`ok ${passed} - ${name}`); };
const idle = { left: false, right: false, up: false, down: false, reel: false };
const run = (s, input, seconds, dt = 1 / 30) => {
  for (let t = 0; t < seconds; t += dt) tick(s, typeof input === 'function' ? input(s) : input, dt);
};

test('species table is complete and sane', () => {
  assert.equal(SPECIES.length, 12);
  for (const sp of SPECIES) {
    assert.ok(sp.depth[0] < sp.depth[1] && sp.depth[1] <= 128, sp.id);
    assert.ok(sp.kg[0] < sp.kg[1] && sp.price > 0 && sp.rarity >= 1 && sp.rarity <= 5, sp.id);
    assert.ok(['flutter', 'dart', 'glow'].includes(sp.cadence), sp.id);
    assert.ok(sp.homes.length >= 1 && sp.art.len > 0, sp.id);
  }
  assert.equal(new Set(SPECIES.map((s) => s.id)).size, 12);
});

test('seafloor: kelp shallow, trench deep, structures resolve', () => {
  assert.ok(floorDepthAt(420) < 34, `kelp ${floorDepthAt(420)}`);
  assert.ok(floorDepthAt(2100) > 78, `trench ${floorDepthAt(2100)}`);
  assert.equal(structureAt(420).id, 'kelp');
  assert.equal(structureAt(1180).id, 'wreck');
  assert.equal(structureAt(2260).id, 'vent');
});

test('spawned fish live in their depth band above the floor', () => {
  const s = createWorld(42);
  for (let i = 0; i < 200; i++) {
    const f = spawnFish(s, true);
    assert.ok(f.depth >= 2.5 && f.depth <= floorDepthAt(f.x), `${f.sp.id} at ${f.depth}`);
    assert.ok(f.kg >= f.sp.kg[0] && f.kg <= f.sp.kg[1]);
  }
});

test('cadence matters: right jig + rhythm >> wrong jig', () => {
  const s = createWorld(3);
  s.boatX = 820; s.jig.inWater = true; s.jig.depth = 20; s.jig.x = 820;
  const mackerel = { sp: speciesById('mackerel'), x: 840, depth: 21, interest: 0 };
  s.jigIndex = 0; // flutter spoon on a dart fish
  const wrong = interestRate(s, mackerel);
  s.ownedJigs.push('minnow'); s.jigIndex = 1; // dart minnow
  s.jig.strokeGap = 0.4; s.jig.lastStroke = s.t;
  const right = interestRate(s, mackerel);
  assert.ok(right > wrong * 6, `right ${right} vs wrong ${wrong}`);
});

test('deep fish barely see a non-glow jig', () => {
  const s = createWorld(3);
  s.boatX = 2100; s.jig.inWater = true; s.jig.depth = 92; s.jig.x = 2100;
  const angler = { sp: speciesById('angler'), x: 2120, depth: 94, interest: 0 };
  s.jigIndex = 0;
  const spoon = interestRate(s, angler);
  s.ownedJigs.push('squid'); s.jigIndex = 2;
  s.jig.strokeGap = 1.4; s.jig.lastStroke = s.t;
  const glow = interestRate(s, angler);
  assert.ok(glow > spoon * 8, `glow ${glow} vs spoon ${spoon}`);
});

test('sonar ping reveals nearby fish, then expires', () => {
  const s = createWorld(5);
  const f = s.fish[0]; f.x = s.boatX + 60;
  assert.equal(sonarReveals(s, f), false);
  assert.equal(pingSonar(s), true);
  assert.equal(sonarReveals(s, f), true);
  assert.equal(pingSonar(s), false, 'cooldown blocks re-ping');
  run(s, idle, 11);
  assert.equal(sonarReveals(s, f), false);
});

test('jig drops, strokes lift it, floor stops it', () => {
  const s = createWorld(5);
  s.boatX = 420;
  run(s, { ...idle, down: true }, 2);
  assert.ok(s.jig.inWater && s.jig.depth > 20, `depth ${s.jig.depth}`);
  const before = s.jig.depth;
  strokeJig(s);
  run(s, idle, 0.5);
  assert.ok(s.jig.depth < before, 'stroke lifts');
  run(s, { ...idle, down: true }, 30);
  assert.ok(s.jig.depth <= floorDepthAt(s.jig.x), 'never under the floor');
});

test('full loop: ping, drop, stroke in cadence, hook, land, counted', () => {
  const s = createWorld(11);
  s.boatX = 820;
  // park a willing mackerel beside the jig and give the player a dart jig
  s.ownedJigs.push('minnow'); s.jigIndex = 1;
  s.fish = [{ sp: speciesById('mackerel'), x: 845, depth: 20, homeDepth: 20, dir: -1, speed: 12, interest: 0, phase: 0, kg: 1.2, curious: false }];
  pingSonar(s);
  run(s, { ...idle, down: true }, 1.25); // jig to ~20 m
  let hooked = false;
  for (let t = 0; t < 40 && !hooked; t += 1 / 30) {
    if (Math.floor(t * 30) % 13 === 0) strokeJig(s); // sharp snaps
    tick(s, idle, 1 / 30);
    hooked = !!s.hooked;
  }
  assert.ok(hooked, 'fish committed and struck');
  // sensible fight: chase the offset, reel when the angle is honest
  for (let t = 0; t < 90 && s.hooked; t += 1 / 30) {
    const h = s.hooked;
    tick(s, { ...idle, left: h.offset < -18, right: h.offset > 18, reel: lineAngle(s) < 0.55 }, 1 / 30);
  }
  assert.equal(s.hold.length, 1, 'landed and in the hold');
  assert.ok(holdKg(s) > 0 && holdWorth(s) > 0);
  assert.ok(s.dex.mackerel >= 1.2);
});

test('reeling at a bad angle snaps the line', () => {
  const s = createWorld(9);
  s.hooked = { sp: speciesById('kingfish'), kg: 12, depth: 14, offset: 190, stamina: 40, maxStamina: 44, runDir: 1, runT: 99, shakeT: 0, t: 0 };
  s.jig.inWater = true;
  run(s, { ...idle, reel: true }, 6); // never chase, just winch
  assert.equal(s.hooked, null);
  assert.equal(s.stats.snapped, 1);
  assert.equal(s.hold.length, 0);
});

test('never reeling lets the fish sound and spool', () => {
  const s = createWorld(9);
  s.hooked = { sp: speciesById('kingfish'), kg: 12, depth: 30, offset: 40, stamina: 44, maxStamina: 44, runDir: 1, runT: 99, shakeT: 0, t: 0 };
  s.jig.inWater = true;
  run(s, idle, 40);
  assert.equal(s.hooked, null);
  assert.ok(s.stats.spooled + s.stats.snapped >= 1, JSON.stringify(s.stats));
});

test('sensible play lands most hooked fish across seeds', () => {
  let landed = 0, total = 0;
  for (let seed = 1; seed <= 24; seed++) {
    const s = createWorld(seed * 13);
    const sp = SPECIES[seed % SPECIES.length];
    s.boatX = 1500;
    s.hooked = { sp, kg: (sp.kg[0] + sp.kg[1]) / 2, depth: Math.min(70, sp.depth[1]), offset: 60, stamina: sp.stamina, maxStamina: sp.stamina, runDir: 1, runT: 2, shakeT: 0, t: 0 };
    s.jig.inWater = true; total++;
    for (let t = 0; t < 150 && s.hooked; t += 1 / 30) {
      const h = s.hooked;
      tick(s, { ...idle, left: h.offset < -14, right: h.offset > 14, reel: lineAngle(s) < 0.55 }, 1 / 30);
    }
    if (s.hold.length) landed++;
  }
  assert.ok(landed >= 18, `landed ${landed}/${total}`);
});

test('market: values move hourly, selling pays, buying gates on coins', () => {
  const s = createWorld(4);
  s.hold = [{ spId: 'grouper', kg: 10, value: 0, hour: 6 }, { spId: 'mackerel', kg: 1, value: 0, hour: 6 }];
  const worth = holdWorth(s);
  assert.ok(worth > 100);
  assert.equal(marketValue(s, speciesById('grouper'), 10), Math.round(10 * 74 * s.priceMult.grouper));
  const coinsBefore = s.coins;
  assert.equal(sellHold(s), worth);
  assert.equal(s.coins, coinsBefore + worth);
  assert.equal(s.hold.length, 0);
  s.coins = 100;
  assert.equal(buyJig(s, 'squid'), false, 'cannot afford glow squid');
  s.coins = 500;
  assert.equal(buyJig(s, 'squid'), true);
  assert.equal(buyJig(s, 'squid'), false, 'already owned');
  assert.equal(buyUpgrade(s, 'sonar'), false, 'spent the purse');
  s.coins = 1000;
  assert.equal(buyUpgrade(s, 'sonar'), true);
  assert.equal(s.levels.sonar, 1);
});

test('contracts pay their bonus on the completing catch', () => {
  const s = createWorld(6);
  s.contracts = [{ spId: 'mackerel', need: 1, got: 0, bonus: 77, done: false }];
  const coinsBefore = s.coins;
  s.hooked = { sp: speciesById('mackerel'), kg: 1, depth: 1.7, offset: 4, stamina: 2, maxStamina: 12, runDir: 1, runT: 9, shakeT: 0, t: 0 };
  s.jig.inWater = true;
  run(s, { ...idle, reel: true }, 1);
  assert.equal(s.hold.length, 1);
  assert.equal(s.contracts[0].done, true);
  assert.equal(s.coins, coinsBefore + 77);
});

test('day rolls over at dusk with fresh contracts and market', () => {
  const s = createWorld(8);
  s.hour = 19.49;
  run(s, idle, 3);
  assert.equal(s.day, 2);
  assert.ok(s.hour < 7);
  assert.equal(s.contracts.length, 3);
});

test('deterministic: same seed + inputs, same sea', () => {
  const play = () => {
    const s = createWorld(99);
    pingSonar(s);
    run(s, { ...idle, right: true }, 3);
    run(s, { ...idle, down: true }, 2);
    for (let i = 0; i < 40; i++) { if (i % 9 === 0) strokeJig(s); tick(s, idle, 1 / 30); }
    return JSON.stringify({ x: +s.boatX.toFixed(3), d: +s.jig.depth.toFixed(3), fish: s.fish.map((f) => +f.x.toFixed(2)), stats: s.stats });
  };
  assert.equal(play(), play());
});

console.log(`\n${passed}/${passed} tests pass`);
