// The campaign: one place after another, and every stage a short one. The old long roads are cut at their checkpoints
// into the first stages of their places. Free Play shows the same places and stages.
import { SHORTS, SETS } from './shorts.js';

// li: line colour. img: picture in places-data.js. road: index into STAGES (levels.js). set: letter in shorts.js
export const PLACES = [
  { name: 'Rooftops', icon: 'home', li: 0, img: 1, road: 0, names: ['The Plaza', 'First Loop', 'Over the City'], set: 'a' },
  { name: 'Lantern Night', icon: 'lan', li: 1, img: 2, road: 1, names: ['Stilt Houses', 'Hotpot Hill', 'Bridge Deck'], set: 'b' },
  { name: 'Loop Line', icon: 'loop', li: 2, img: 3, road: 2, names: ['Into the Building', 'Through the Station', 'Out the Other Side', 'Last Stop'], set: 'c' },
  { name: 'Hillside', icon: 'arr', li: 3, img: 4, road: 3, names: ['Old Steps', 'Up the Hillside', 'Crown Escalator', 'Top of the City'], set: 'd' },
  { name: 'Above the Fog', icon: 'bolt', li: 4, img: 10, road: 4, names: ['Boarding', 'Over the River', 'Into the Fog', 'Far Bank'], set: 'i' },
  { name: 'Night Shift', icon: 'bolt', li: 5, img: 5, road: 5, names: ['On Ramp', 'Five Levels', 'Neon Loop', 'Raffles City'], set: 'e' },
  { name: 'Yangtze Gorge', icon: 'hill', li: 7, img: 6, set: 'f' },
  { name: 'Dawson City', icon: 'nug', li: 6, img: 9, road: 6, names: ['Midnight Dome', 'Crocus Bluff', 'Bonanza Creek', 'King Street', 'Front Street', 'Top of the World'], set: 'j' },
  { name: 'Under the Yukon', icon: 'down', li: 4, img: 8, set: 'h' },
  { name: 'Yukon Winter', icon: 'nug', li: 4, img: 7, set: 'g' },
  { name: 'Marble Run', icon: 'loop', li: 6, img: 0, road: 7, whole: true, names: ['Three Laps'] },
];
// gold times for the cut pieces, from the test roller (node _pieces.mjs)
export const PIECEPAR = {"r0.1":24,"r0.2":42,"r0.3":21,"r1.1":39,"r1.2":33,"r1.3":32,"r2.1":29,"r2.2":38,"r2.3":29,"r2.4":31,"r3.1":33,"r3.2":27,"r3.3":31,"r3.4":37,"r4.1":31,"r4.2":31,"r4.3":23,"r4.4":31,"r5.1":42,"r5.2":33,"r5.3":36,"r5.4":39,"r6.1":32,"r6.2":37,"r6.3":33,"r6.4":41,"r6.5":31,"r6.6":30};
export const CAMP = [];
PLACES.forEach((P, p) => {
  P.p = p; P.stages = [];
  const add = q => { q.p = p; q.at = P.stages.length; q.c = CAMP.length; P.stages.push(q); CAMP.push(q); };
  if (P.road !== undefined) P.names.forEach((n, k) => add({ id: 'r' + P.road + '.' + (k + 1), n, road: P.road, piece: k, of: P.names.length, whole: P.whole, par: PIECEPAR['r' + P.road + '.' + (k + 1)] || 45 }));
  if (P.set) { const a = SETS.findIndex(s => s.k === P.set); SHORTS.filter(q => q.set === a).forEach(q => add({ id: q.id, n: q.n, k: q.k, get par() { return q.par; } })); }
});

// the last stage of a place has its boss (boss.js). The gorge, the winter and the Yukon River have theirs built into shorts.js
for (const [name, key] of [['Rooftops', 'a'], ['Lantern Night', 'b'], ['Loop Line', 'c'], ['Hillside', 'd'], ['Above the Fog', 'fog'], ['Night Shift', 'e'], ['Dawson City', 'dc']]) PLACES.find(P => P.name === name).stages.at(-1).boss = key;

// gold times where the road goes round until the boss is beaten, from the test roller (node _boss.mjs)
for (const [name, t] of Object.entries({ Rooftops: 40, 'Lantern Night': 40, 'Loop Line': 68, Hillside: 68, 'Above the Fog': 70, 'Night Shift': 72, 'Yangtze Gorge': 90, 'Dawson City': 70, 'Yukon Winter': 80, 'Under the Yukon': 105 })) Object.defineProperty(PLACES.find(P => P.name === name).stages.at(-1), 'par', { value: t });

// cut piece `at` of `of` out of a built road: it starts at one checkpoint and finishes at a later one
export function cut(t, at, of) {
  const M = t.lanes[0], end = M[M.length - 1].s, cps = t.cps.filter(c => !c.lane).sort((a, b) => a.i - b.i);
  const bound = [cps[0]]; for (let k = 1; k < of; k++) { const want = end * k / of, after = bound[k - 1].i; bound.push(cps.filter(c => c.i > after).reduce((a, b) => Math.abs(b.s - want) < Math.abs(a.s - want) ? b : a)); }
  const from = bound[at], to = bound[at + 1] || null;
  const near = p => { let b = 0, d = 1e18; for (let k = 0; k < M.length; k += 2) { const q = M[k].p.distanceToSquared(p); if (q < d) { d = q; b = k; } } return b; };
  t.items.filter(o => o.kind === 'lantern').forEach((o, n) => o.n = n);
  t.items = t.items.filter(o => { const i = near(o.p); return i >= from.i - 2 && (!to || i < to.i + 2); });
  t.cps = [from, ...t.cps.filter(c => c !== from && c.i > from.i && (!to || c.i < to.i))];
  if (to) {
    const L = M[to.i]; t.goal = { p: L.p.clone(), T: L.T.clone(), R: L.R.clone(), i: to.i };
    let best = null, d = 1e18; for (const q of t.decos) { if (q.kind === 'goal') q.kind = 'none'; if (q.kind !== 'cp') continue; const e = q.p.distanceToSquared(L.p); if (e < d) { d = e; best = q; } } if (best) best.kind = 'goal';
  }
  if (!t.race) t.feed(from.i);
  t.piece = { from: from.s, to: to ? to.s : end - 26 };
  return t;
}
