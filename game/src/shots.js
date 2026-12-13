// Screenshot staging (?shot=cover|sonar|fight|manifest&seed=N): real game
// states, arranged so each frame shows water, line, a fish on the end of
// it, the counted hold in the HUD, and (manifest) the priced day.
import { speciesById } from './species.js';
import { marketValue } from './world.js';

function stockHold(s, list) {
  s.hold = list.map(([id, kg]) => ({ spId: id, kg, value: marketValue(s, speciesById(id), kg), hour: s.hour }));
  s.caughtToday = [...s.hold];
  for (const c of s.hold) s.dex[c.spId] = Math.max(s.dex[c.spId] ?? 0, c.kg);
  s.totalCaught = s.hold.length;
}
function placeFish(s, id, x, depth, kg, interest = 0) {
  const f = { sp: speciesById(id), x, depth, homeDepth: depth, dir: x < s.boatX ? 1 : -1,
    speed: 10, interest, phase: 1.7, kg, curious: interest > 0.25 };
  s.fish.push(f);
  return f;
}

export function stageShot(s, name) {
  s.fish = s.fish.filter((f) => Math.abs(f.x - s.boatX) > 420);
  if (name === 'cover') {
    s.hour = 6.1; s.boatX = 1690; s.facing = 1; s.coins = 384;
    stockHold(s, [['mackerel', 1.2], ['trevally', 4.6], ['pomfret', 2.1], ['runner', 1.8], ['grouper', 8.4], ['sardine', 0.3]]);
    const sp = speciesById('kingfish');
    s.hooked = { sp, kg: 11.8, depth: 4.5, offset: 138, stamina: 26, maxStamina: 44, runDir: 1, runT: 2, shakeT: 0, t: 3 };
    s.jig.depth = 4.5; s.jig.x = s.boatX + 138; s.jig.inWater = true; s.strain = 0.18;
    placeFish(s, 'mackerel', s.boatX - 190, 16, 1.1);
    placeFish(s, 'pomfret', s.boatX + 240, 38, 2.4);
    placeFish(s, 'cod', s.boatX - 90, 56, 6.2);
    placeFish(s, 'emberfin', s.boatX + 130, 68, 3.1);
    s.sonarUntil = s.t + 30; s.sonarReadyAt = s.t + 33;
    return { panel: null, title: true };
  }
  if (name === 'sonar') {
    s.hour = 9.4; s.boatX = 1180; s.facing = 1; s.coins = 262;
    stockHold(s, [['runner', 1.6], ['mackerel', 0.9], ['ribbon', 2.7], ['trevally', 3.9]]);
    s.jig.depth = 32; s.jig.x = s.boatX + 36; s.jig.inWater = true; s.jig.pulse = 0.7;
    placeFish(s, 'grouper', s.boatX + 84, 33, 10.6, 0.92);
    placeFish(s, 'trevally', s.boatX - 150, 30, 5.1);
    placeFish(s, 'ribbon', s.boatX + 215, 30, 3.3);
    placeFish(s, 'mackerel', s.boatX - 60, 18, 1.3);
    placeFish(s, 'pomfret', s.boatX - 230, 44, 2.8);
    s.sonarUntil = s.t + 30; s.sonarReadyAt = s.t + 33; s.pingT = s.t - 0.5;
    s.message = 'Rustback Grouper is reading the flutter…';
    s.messageT = 30;
    return { panel: null, title: false };
  }
  if (name === 'fight') {
    s.hour = 17.8; s.boatX = 2050; s.facing = -1; s.coins = 517;
    s.ownedJigs = ['spoon', 'minnow', 'squid']; s.jigIndex = 2;
    s.levels = { sonar: 1, motor: 1, winch: 1 };
    stockHold(s, [['cod', 7.2], ['grouper', 9.1], ['kingfish', 8.8], ['pomfret', 2.2], ['mackerel', 1.4], ['trevally', 5.0], ['ribbon', 3.1]]);
    const sp = speciesById('emberfin');
    s.hooked = { sp, kg: 4.7, depth: 63, offset: -168, stamina: 17, maxStamina: 30, runDir: -1, runT: 2, shakeT: 0, t: 6 };
    s.jig.depth = 63; s.jig.x = s.boatX - 168; s.jig.inWater = true; s.strain = 0.46;
    placeFish(s, 'cod', s.boatX + 170, 72, 8.0);
    placeFish(s, 'angler', s.boatX - 260, 80, 15.5);
    placeFish(s, 'emberfin', s.boatX + 60, 76, 2.9);
    s.sonarUntil = s.t + 30; s.sonarReadyAt = s.t + 33;
    return { panel: null, title: false };
  }
  // manifest
  s.hour = 12.6; s.boatX = 2260; s.facing = 1; s.coins = 640;
  s.ownedJigs = ['spoon', 'minnow']; s.jigIndex = 1;
  s.levels = { sonar: 1, motor: 0, winch: 1 };
  stockHold(s, [['kingfish', 12.4], ['grouper', 10.2], ['cod', 6.8], ['trevally', 5.4], ['pomfret', 2.6], ['runner', 2.0], ['mackerel', 1.5], ['wrasse', 1.1]]);
  s.contracts[0] = { spId: 'kingfish', need: 1, got: 1, bonus: 211, done: true };
  s.contracts[1] = { spId: 'emberfin', need: 1, got: 0, bonus: 308, done: false };
  s.contracts[2] = { spId: 'mackerel', need: 3, got: 2, bonus: 33, done: false };
  s.jig.depth = 34; s.jig.x = s.boatX + 30; s.jig.inWater = true;
  placeFish(s, 'emberfin', s.boatX + 74, 36, 3.4, 0.7);
  placeFish(s, 'mackerel', s.boatX - 120, 20, 1.0);
  s.sonarUntil = s.t + 30; s.sonarReadyAt = s.t + 33;
  return { panel: 'manifest', title: false };
}
