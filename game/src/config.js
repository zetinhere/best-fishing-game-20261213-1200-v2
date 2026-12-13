// Fathom & Foam — tuning constants. One place for every number the game
// balances on, so world.js reads as rules, not arithmetic soup.
export const W = 1280, H = 800;
export const SURFACE_Y = 168;          // px: waterline
export const PX_PER_M = 4.55;          // vertical scale
export const MAX_DEPTH = 128;          // metres of water column
export const WORLD_W = 2600;           // metres-ish of coastline, boat x in [60, WORLD_W-60]
export const BOAT_MIN_X = 90, BOAT_MAX_X = WORLD_W - 90;

export const depthToY = (d) => SURFACE_Y + d * PX_PER_M;
export const yToDepth = (y) => (y - SURFACE_Y) / PX_PER_M;

// Seafloor profile: kelp shallows west, sandy shelf, a wreck on a rise,
// then the trench and its vent field in the east. Depth in metres.
export function floorDepthAt(x) {
  const base = 34 + 58 / (1 + Math.exp(-(x - 1500) / 260)); // shelf -> trench
  const kelpDip = -9 * Math.exp(-((x - 420) ** 2) / (2 * 210 ** 2));
  const wreckRise = -16 * Math.exp(-((x - 1180) ** 2) / (2 * 150 ** 2));
  const ventRise = -10 * Math.exp(-((x - 2260) ** 2) / (2 * 170 ** 2));
  const ripple = 2.2 * Math.sin(x / 137) + 1.4 * Math.sin(x / 53 + 1.7);
  return Math.max(16, Math.min(MAX_DEPTH - 4, base + kelpDip + wreckRise + ventRise + ripple));
}

export const STRUCTURES = [
  { id: 'kelp',  name: 'Kelp Forest',  x: 420,  span: 340, blurb: 'green shade, flutter fish' },
  { id: 'shelf', name: 'Sandy Shelf',  x: 820,  span: 380, blurb: 'bait balls over sand' },
  { id: 'wreck', name: 'The Sunken Brig', x: 1180, span: 300, blurb: 'rust, shadow, groupers' },
  { id: 'trench', name: 'Trench Edge', x: 1780, span: 460, blurb: 'the water turns black' },
  { id: 'vent',  name: 'Vent Field',   x: 2260, span: 380, blurb: 'warm water, strange fish' },
];
export function structureAt(x) {
  let best = STRUCTURES[1], bd = 1e9;
  for (const s of STRUCTURES) { const d = Math.abs(x - s.x); if (d < bd) { bd = d; best = s; } }
  return best;
}

// Jigs: cadence is the language fish read. flutter = slow lift, long fall;
// dart = sharp snaps; glow = slow pulse that deep fish can see.
export const JIGS = [
  { id: 'spoon', name: 'Flutter Spoon', cadence: 'flutter', price: 0,
    blurb: 'falls like a wounded baitfish', color: '#ffd166' },
  { id: 'minnow', name: 'Dart Minnow', cadence: 'dart', price: 180,
    blurb: 'snaps sideways, provokes chasers', color: '#7ee0ff' },
  { id: 'squid', name: 'Glow Squid', cadence: 'glow', price: 420,
    blurb: 'pulses green in the black water', color: '#8dff9a' },
];

// Upgrades bought with market coins. Level 0 is what you launch with.
export const UPGRADES = [
  { id: 'sonar', name: 'Sonar Array', prices: [220, 520],
    blurb: ['ping reveals fish 7s', 'wider cone, 10s', 'names species, 14s'] },
  { id: 'motor', name: 'Outboard', prices: [200, 480],
    blurb: ['putt-putt', 'quicker across the grounds', 'fast enough to chase a run'] },
  { id: 'winch', name: 'Deck Winch', prices: [240, 560],
    blurb: ['hand reel', 'steadier retrieve', 'hauls deep fish up'] },
];

export const DAY_START_HOUR = 5.5;   // dawn launch
export const HOURS_PER_SEC = 1 / 75; // a fishing day in ~10 real minutes
export const DAY_END_HOUR = 19.5;
