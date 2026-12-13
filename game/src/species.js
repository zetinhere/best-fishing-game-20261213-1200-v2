// The fish of the trench grounds. Every species is original: a depth band,
// a structure it haunts, the jig cadence it reads, how it fights (run speed,
// stamina, dive), market base price per kg, and the art recipe render.js
// paints it with (body proportions, colours, pattern).
export const SPECIES = [
  { id: 'sardine', name: 'Comet Sardine', depth: [4, 20], homes: ['shelf', 'kelp'], cadence: 'flutter',
    kg: [0.08, 0.35], price: 14, rarity: 1, run: 0.5, stamina: 6, dive: 0.2,
    art: { len: 34, h: 0.30, back: '#3d7ea6', belly: '#d9f2f7', fin: '#9fd4e8', pattern: 'stripe', tail: 'fork' },
    note: 'Travels in glittering bait balls over the shelf.' },
  { id: 'mackerel', name: 'Glass Mackerel', depth: [10, 34], homes: ['shelf', 'trench'], cadence: 'dart',
    kg: [0.4, 1.6], price: 30, rarity: 1, run: 1.5, stamina: 12, dive: 0.4,
    art: { len: 52, h: 0.26, back: '#1f6f8b', belly: '#e8fbff', fin: '#57b8d6', pattern: 'bars', tail: 'fork' },
    note: 'Transparent at the edges; only the bars give it away.' },
  { id: 'runner', name: 'Coral Runner', depth: [12, 38], homes: ['kelp'], cadence: 'dart',
    kg: [0.6, 2.4], price: 44, rarity: 2, run: 1.9, stamina: 16, dive: 0.5,
    art: { len: 58, h: 0.34, back: '#e0653a', belly: '#ffe3c2', fin: '#ffb37e', pattern: 'stripe', tail: 'fork' },
    note: 'Threads the kelp at speed, orange as a warning flag.' },
  { id: 'trevally', name: 'Brass Trevally', depth: [18, 48], homes: ['shelf', 'wreck'], cadence: 'dart',
    kg: [1.5, 6.5], price: 52, rarity: 2, run: 2.2, stamina: 26, dive: 0.7,
    art: { len: 72, h: 0.42, back: '#8a6d2f', belly: '#f3e2ae', fin: '#c9a44e', pattern: 'plain', tail: 'fork' },
    note: 'A deep-bodied brawler with a forehead like a ram.' },
  { id: 'pomfret', name: 'Moon Pomfret', depth: [26, 58], homes: ['trench', 'shelf'], cadence: 'flutter',
    kg: [0.8, 3.2], price: 68, rarity: 3, run: 1.1, stamina: 18, dive: 0.6,
    art: { len: 56, h: 0.72, back: '#b9c6e8', belly: '#ffffff', fin: '#dfe8ff', pattern: 'spots', tail: 'round' },
    note: 'A silver dinner plate that drifts up at dusk.' },
  { id: 'ribbon', name: 'Kelp Ribbonfish', depth: [22, 52], homes: ['kelp', 'wreck'], cadence: 'flutter',
    kg: [1.0, 4.0], price: 58, rarity: 3, run: 1.3, stamina: 20, dive: 0.8,
    art: { len: 96, h: 0.16, back: '#2e8b6e', belly: '#c9f2dd', fin: '#e2543e', pattern: 'stripe', tail: 'point' },
    note: 'All ribbon and red fin; folds itself into the kelp.' },
  { id: 'grouper', name: 'Rustback Grouper', depth: [32, 62], homes: ['wreck'], cadence: 'flutter',
    kg: [3, 14], price: 74, rarity: 3, run: 1.0, stamina: 38, dive: 1.4,
    art: { len: 84, h: 0.46, back: '#6e4a2f', belly: '#d9b48c', fin: '#8a5f3d', pattern: 'mottle', tail: 'round' },
    note: 'Owns the brig\u2019s hold. First move is always down, into the rust.' },
  { id: 'kingfish', name: 'Storm Kingfish', depth: [10, 42], homes: ['trench', 'shelf'], cadence: 'dart',
    kg: [4, 16], price: 96, rarity: 4, run: 3.1, stamina: 44, dive: 0.9,
    art: { len: 104, h: 0.28, back: '#274b73', belly: '#e6f4ff', fin: '#f2c14e', pattern: 'bars', tail: 'fork' },
    note: 'Runs like weather. Chase it with the boat or lose it.' },
  { id: 'cod', name: 'Basalt Cod', depth: [58, 95], homes: ['trench', 'vent'], cadence: 'glow',
    kg: [2.5, 11], price: 88, rarity: 3, run: 0.9, stamina: 36, dive: 1.2,
    art: { len: 80, h: 0.38, back: '#3a3f4a', belly: '#aeb6c4', fin: '#5a6274', pattern: 'mottle', tail: 'round' },
    note: 'Black as the rock it sleeps on, down where noon is night.' },
  { id: 'emberfin', name: 'Emberfin', depth: [66, 104], homes: ['vent', 'trench'], cadence: 'glow',
    kg: [1.2, 5.5], price: 140, rarity: 4, run: 1.6, stamina: 30, dive: 1.1,
    art: { len: 66, h: 0.36, back: '#571f2e', belly: '#ffb37e', fin: '#ff7a3c', pattern: 'glowspots', tail: 'fork' },
    note: 'Fins lit like coals from the vent field\u2019s warm water.' },
  { id: 'wrasse', name: 'Suncoin Wrasse', depth: [8, 30], homes: ['kelp'], cadence: 'flutter',
    kg: [0.5, 2.0], price: 210, rarity: 5, run: 1.4, stamina: 16, dive: 0.5,
    art: { len: 50, h: 0.40, back: '#f2b705', belly: '#fff3c4', fin: '#ff8a3c', pattern: 'spots', tail: 'round' },
    note: 'One in a thousand kelp fish is minted gold. Restaurants fight over it.' },
  { id: 'angler', name: 'Void Angler', depth: [88, 124], homes: ['vent', 'trench'], cadence: 'glow',
    kg: [5, 22], price: 260, rarity: 5, run: 1.2, stamina: 58, dive: 1.6,
    art: { len: 92, h: 0.52, back: '#17142b', belly: '#4a4370', fin: '#2c2750', pattern: 'glowspots', tail: 'round', lure: true },
    note: 'Carries its own lantern into the last of the light. The trench\u2019s landlord.' },
];
export const speciesById = (id) => SPECIES.find((s) => s.id === id);
export const rarityStars = (s) => '\u2605'.repeat(s.rarity) + '\u2606'.repeat(5 - s.rarity);

// Weight skews small; a trophy is a story, not a default.
export function rollWeight(rng, sp) {
  const t = Math.pow(rng.next(), 1.7);
  return +(sp.kg[0] + t * (sp.kg[1] - sp.kg[0])).toFixed(2);
}
