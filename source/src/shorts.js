// Sixty-four short stages in eight sets of eight, 30 to 60 seconds each, out of the same road pieces as the long ones. Each one is about a single idea.
// sg says which way every bend goes (see flip in core.js); shorts.mjs looks for a pattern where no two decks touch, and measures par with the computer player.
import { Track, METAL, GIANT, BOOST } from './core.js';
import { dress } from './street.js';
import { closer } from './levels.js';
import './race.js';
import { MORE } from './shorts2.js';
import { SETS3 } from './shorts3.js';
import { SETS4 } from './shorts4.js';
import { plus } from './shorts5.js';
import { bounce } from './routes.js';
import { ARENAS } from './arena.js';
import { SG, PAR } from './shorts-data.js';
const lan = (t, back, lat = 0, up = 1.5) => t.item('lantern', back, lat, up), P = { prof: 'pipe', rail: false, w: 14 };
const boost = (t, n = 14) => t.go(n, { surf: BOOST, rail: false });
export const SETS = [
  { k: 'a', name: 'Rooftops', theme: 'mist', pic: 1, lvl: .12, gap: 60, L: [
    ['First Hop', t => { t.rise(-9, 24).chil(5); t.rise(5, 22); t.turn(60, 28); t.go(14).chil(4); t.jump(7, -2); t.go(26); lan(t, 8); t.rise(-12, 30, { turn: 50 }).chil(5); t.rise(6, 24); t.go(12).cp(); t.go(18); t.jump(8, -2); t.go(24).chil(5); t.drop(12, 30); t.go(18); }],
    ['Three Humps', t => { t.camel([8, 7], 26); t.chil(9); t.go(10).cp(); t.go(8); t.jump(9, -2); t.go(16).chil(4); t.turn(90, 26, { slope: -4 }); t.camel([9, 6], 28); lan(t, 24, 0, 2); t.chil(8); t.go(12); t.drop(14, 34).chil(6); t.go(20); }],
    ['The Long Way Down', t => { t.go(10); t.turn(270, 24, { slope: -9, hold: 1, bank: 8 }).chil(14, { step: 6 }); lan(t, 34, -3); t.go(12).cp(); t.go(8); t.swings(2, -5, 32); t.go(14); t.rise(7, 24); t.drop(16, 34).chil(6); t.go(24); }],
    ['Washing Line', t => { t.go(8, { w: 7 }); t.go(28, { w: 7 }).chil(7, { wave: .8 }); t.turn(70, 24, { w: 7.5 }); lan(t, 14); t.go(20, { w: 7 }).cp(); t.rise(8, 24, { w: 7.5 }); t.drop(12, 28, { w: 8 }).chil(5); t.turn(-80, 26, { w: 8 }); t.go(30, { w: 7 }).chil(6, { wave: 1 }); t.jump(6, -2); t.go(24); }],
    ['Water Tanks', t => { t.go(22).crate(10, -2.6).crate(4, 2.6).chil(6, { wave: 2.6 }); t.rise(6, 22); t.go(22).crate(12, 0).crate(3, -3).crate(3, 3); t.drop(12, 32).chil(6); t.go(8).cp(); t.turn(110, 26); t.go(26).crate(16, 2.4).crate(8, -2.4).crate(0, 2.4); lan(t, 6, -3); t.rise(-9, 28); t.go(22); }],
    ['Over the Gap', t => { t.rise(-8, 24).chil(5); t.go(8); t.jump(8, -2); t.go(18).cp(); t.go(10); t.jump(9, -2); t.go(16).chil(4); t.turn(80, 26); t.go(4).cp(); t.go(12); t.jump(9, -3); t.go(14); lan(t, 4); t.go(20); t.jump(10, -3); t.go(24).chil(5); }],
    ['Jump Pad Alley', t => { t.go(10).chil(3); t.launch(32, 6, 1.9); t.go(14).cp(); t.turn(90, 24); t.go(20); t.launch(34, 10, 2); t.go(12).chil(4); lan(t, 5); t.drop(18, 36).chil(6); t.go(12).cp(); t.go(20); t.launch(36, 4, 2); t.go(22); }],
    ['Up on the Roof', t => { t.rise(7, 26); t.turn(80, 24, { slope: 4 }); t.go(10).cp(); t.go(12); t.launch(30, 16, 2.1); t.go(12).chil(4); lan(t, 6); t.drop(24, 40).chil(8); t.loop(8, { side: 1 }).chil(8, { off: 8, step: 5 }); t.rise(8, 26); t.go(8); t.jump(8, -2); t.go(24); }],
  ] },
  { k: 'b', name: 'Lantern Night', theme: 'gold', pic: 2, lvl: .2, gap: 56, L: [
    ['Swinging Lights', t => { t.w = 13; t.go(30).swing(6, { sp: 1.5 }); t.go(26).swing(6, { sp: 1.5, ph: 1.6 }).chil(6, { wave: 2 }); t.turn(70, 26); t.go(16).cp(); t.go(26).swing(6, { sp: 1.5 }); t.drop(12, 30).chil(5); t.go(34).swing(14, { sp: 1.5 }); lan(t, 4); t.go(24); }],
    ['Soup Bowl', t => { t.go(6); t.bowl(b => { b.drop(14, 28, { turn: 90, q: 1.7 }).chil(8, { step: 4, wave: 3 }); b.rise(6, 22, { q: 1.7 }); b.drop(12, 28, { turn: 90, q: 1.7 }).chil(8, { step: 4, wave: 3 }); lan(b, 10, 0, 1.4); }); t.go(14).cp(); t.rise(7, 24); t.drop(11, 30); t.go(24); }],
    ['Merry-Go-Round', t => { t.w = 13.5; t.go(20).spinner(6, 1.1, { len: 3 }); t.turn(80, 26).chil(6); t.go(20).spinner(6, 1.3, { len: 3 }); t.go(10).cp(); t.rise(-10, 28).chil(5); t.go(24).spinner(8, 1.4, { len: 3 }); lan(t, 2); t.turn(-90, 26); t.go(22).spinner(6, 1.2, { len: 3 }); t.go(24); }],
    ['Down the Drain', t => { t.go(6, P); t.drop(26, 30, { ...P, turn: 200, q: 1.6 }).chil(12, { step: 5, wave: 2 }); lan(t, 24, 0, 1.4); t.go(8, P); t.go(16).cp(); t.rise(8, 24); t.go(6); t.go(4, P); t.drop(16, 28, { ...P, turn: -120, q: 1.6 }).chil(8, { step: 5, wave: 2 }); t.go(8, P); t.go(24); }],
    ['Stilt House Steps', t => { for (let k = 0; k < 3; k++) { t.drop(7, 28).chil(4); t.go(12); } t.go(4).cp(); t.turn(120, 24); lan(t, 10, 2); for (let k = 0; k < 3; k++) { t.drop(6, 26); t.go(12); if (k === 1) t.swing(4); } t.chil(6); t.go(22); }],
    ['Falling Tiles', t => { t.go(10).chil(4); t.go(16); t.mahjong(7, { trig: 34 }); t.go(18).cp(); t.turn(90, 26).chil(5); t.go(28); t.mahjong(8, { trig: 36 }); t.go(16); lan(t, 5); t.drop(14, 34).chil(6); t.go(24); }],
    ['Seesaw Bridge', t => { t.go(14); t.seesaw(18); t.go(14).chil(4); t.turn(70, 26); t.go(10).cp(); t.go(8); t.seesaw(20); t.go(14); lan(t, 5); t.rise(-10, 28).chil(5); t.go(14); t.seesaw(18); t.go(24); }],
    ['Lantern Run', t => { t.rise(-10, 28).chil(5); t.go(18).swing(6).swing(0, { ph: 1.6 }); t.go(8).cp(); t.go(10); t.launch(32, 8, 2); t.go(18).spinner(4, 1.2, { len: 3 }); t.bowl(b => b.drop(18, 32, { turn: 140, q: 1.7 }).chil(9, { step: 4, wave: 3 })); lan(t, 10); t.go(16).swing(4); t.go(24); }],
  ] },
  { k: 'c', name: 'Loop Line', theme: 'green', pic: 3, lvl: .2, gap: 60, L: [
    ['One Loop', t => { t.deco('metro', { side: -1 }).go(6); t.drop(20, 38).chil(6); t.loop(8, { side: 1 }).chil(8, { off: 8, step: 5 }); lan(t, 27, 0, 2); t.rise(9, 26); t.go(10).cp(); t.turn(80, 28); t.drop(10, 30).chil(5); t.go(24); }],
    ['Corkscrew', t => { t.deco('metro', { side: 1 }).go(4); t.drop(16, 36).chil(5); t.cork(50).chil(9, { step: 5 }); t.go(10).cp(); t.turn(90, 28); t.drop(12, 34); t.cork(48, { dir: -1 }); lan(t, 24, 0, 2); t.go(24); }],
    ['Two in a Row', t => { t.deco('metro', { side: 1 }).go(4); t.drop(26, 42).chil(7); t.loop(8, { side: 1 }).chil(8, { off: 8, step: 5 }); t.go(10); t.loop(7, { side: 1 }); lan(t, 24, 0, 2); t.rise(8, 26); t.go(10).cp(); t.turn(90, 28); t.camel([6, 4], 26); t.chil(6); t.go(22); }],
    ['Back the Way You Came', t => { t.deco('metro', { side: 1 }).go(4); t.drop(24, 42).chil(7); t.immel(6.5, 1); lan(t, 8, 0, 2); t.go(14).cp(); t.turn(60, 28).chil(4); t.drop(20, 40).chil(6); t.immel(6, 1); t.go(12); t.drop(10, 30); t.go(24); }],
    ['Roller Coaster', t => { t.deco('metro', { side: 1 }).go(4); t.drop(28, 44).chil(8); t.rise(16, 34); t.drop(14, 36).chil(5); t.rise(9, 30); t.turn(120, 26, { bank: 10 }); lan(t, 14); t.go(8).cp(); t.drop(18, 40).chil(6); t.loop(8, { side: 1 }); t.rise(8, 26); t.go(22); }],
    ['Screw and Loop', t => { t.deco('metro', { side: 1 }).go(4); t.drop(24, 42).chil(7); t.cork(46).chil(8, { step: 5 }); t.go(8); t.loop(7.5, { side: 1 }); t.rise(9, 26); t.go(12).cp(); t.turn(80, 28); lan(t, 10, 2); t.drop(16, 38); t.cork(50, { dir: -1 }); t.go(24); }],
    ['The Big One', t => { t.rise(8, 26); t.go(6); t.drop(36, 48).chil(10); t.loop(10, { side: 1 }).chil(9, { off: 8, step: 6 }); lan(t, 35, 0, 2); t.rise(14, 30); t.go(10).cp(); t.turn(100, 28); t.drop(12, 32).chil(5); t.go(24); }],
    ['Loop the Lot', t => { t.deco('metro', { side: 1 }).go(4); t.drop(26, 42).chil(7); t.loop(8, { side: 1 }); t.rise(10, 28); t.go(8).cp(); t.go(4); t.drop(22, 40).chil(6); t.cork(48); lan(t, 22, 0, 2); t.go(10); t.rise(8, 26); t.go(6).cp(); t.drop(20, 40); t.immel(6, 1); t.go(12); t.drop(8, 28); t.go(22); }],
  ] },
  { k: 'd', name: 'Hillside', theme: 'dusk', pic: 4, lvl: .25, gap: 54, L: [
    ['Escalator', t => { t.drop(24, 34).chil(8); t.go(10).cp(); t.go(8); t.swings(2, -8, 32); t.go(14).chil(4); lan(t, 8, 3); t.go(8); t.rise(10, 26); t.go(8).cp(); t.turn(90, 26); t.drop(14, 34).chil(5); t.go(24); }],
    ['Switchbacks', t => { t.sgx = 1; for (let k = 0; k < 4; k++) { t.turn(k % 2 ? -150 : 150, 24, { slope: -7, bank: 8 }).chil(7, { step: 6 }); t.go(10); if (k === 1) t.go(4).cp(); if (k === 2) lan(t, 4); } t.go(22); }],
    ['Rope Swing', t => { t.rise(-9, 26).chil(4); t.go(12); t.swings(1, 3, 32); t.go(16).cp(); t.turn(80, 26).chil(5); t.go(14); t.swings(2, 4, 32); t.go(14); lan(t, 5); t.drop(14, 34).chil(5); t.go(24); }],
    ['Smash Hit', t => { t.go(24).shrine(METAL, 1, 8); t.go(18).brick(4); t.go(12).chil(4); t.turn(80, 26); t.go(10).cp(); t.go(20).shrine(METAL, -1, 8); t.go(18).brick(4); t.go(14); lan(t, 4); t.drop(12, 32).chil(5); t.go(16).crate(5, -3).crate(5, 0).crate(5, 3); t.go(22); }],
    ['Leapfrog', t => { t.go(8); t.launch(30, 8, 1.9); t.go(26); t.launch(32, 8, 1.9); t.go(14).chil(4); t.turn(90, 26); t.go(6).cp(); t.go(20); t.launch(34, 8, 2); t.go(14); lan(t, 4); t.drop(28, 42).chil(8); t.go(28); }],
    ['Grow Up', t => { t.go(24).shrine(GIANT, 1, 8); { const a = t.L.length; t.go(16); t.rise(5, 20); t.drop(7, 22); t.turn(70, 30); t.go(24).chil(12, { wave: 3, step: 5 }); t.taxis(a, 3, -9); } t.go(8).cp(); t.drop(16, 34).chil(5); lan(t, 8, 2, 2); t.go(20).crate(6, -3).crate(6, 0).crate(6, 3); t.go(24); }],
    ['Into the Funnel', t => { t.rise(-8, 24).chil(4); t.go(30); t.funnel(16); t.go(12).cp(); lan(t, 4); t.turn(80, 28).chil(5); t.drop(16, 36).chil(5); t.go(26); }],
    ['Whole Hill', t => { t.drop(20, 38).chil(6); t.rise(7, 26); t.go(8).cp(); t.turn(150, 24, { slope: -8, bank: 8 }).chil(7, { step: 6 }); t.go(10); t.jump(8, -2); t.go(18); lan(t, 5); t.go(10).cp(); t.go(18); t.launch(34, 8, 2); t.go(14); t.drop(24, 42).chil(7); t.loop(8, { side: 1 }); t.go(24); }],
  ] },
  { k: 'e', name: 'Night Shift', theme: 'neon', pic: 6, lvl: .4, gap: 46, L: [
    ['Rush Hour', t => { const a = t.L.length; t.go(24).chil(5, { wave: 3 }); t.rise(6, 20); t.drop(9, 24); t.turn(80, 34); t.go(40).chil(10, { wave: 3.2 }); t.taxis(a, 5, -10); t.go(8).cp(); t.drop(12, 32); lan(t, 8, 3); t.go(26); }],
    ['Spiral Ramp', t => { t.go(8); { const a = t.L.length; t.turn(500, 28, { slope: -8, bank: 6 }).chil(20, { step: 7, wave: 3 }); lan(t, 70, -3); t.go(8); t.taxis(a, 4, -9); } t.go(10).cp(); t.rise(8, 26); t.go(10); t.jump(9, -2); t.go(24); }],
    ['Night Flight', t => { t.sail(200, 30); t.cp(); t.go(6); t.drop(20, 38).chil(6); t.rise(6, 24); t.go(4); t.launch(44, 14, 2.4); t.go(16).cp(); t.turn(90, 28); t.go(22); t.launch(40, 6, 2.2); t.go(12).chil(4); lan(t, 5); t.drop(22, 42).chil(7); t.go(28); }],
    ['Thread the Needle', t => { t.go(26, { w: 7 }).chil(6, { wave: .8 }); t.cork(44, { w: 8 }); t.go(20, { w: 7 }).cp(); t.turn(100, 26, { w: 8 }); t.go(24, { w: 8 }).swing(6); t.go(16).chil(4); t.jump(8, -2); t.go(16); lan(t, 5); t.go(24, { w: 7 }); t.drop(12, 32); t.go(22); }],
    ['Demolition', t => { t.go(24).shrine(METAL, 1, 8); t.go(16).brick(4); t.go(10).crate(3, -3).crate(3, 0).crate(3, 3); t.go(20).brick(4); t.go(10).cp(); t.turn(90, 28).chil(5); t.go(20).shrine(METAL, -1, 8); { const a = t.L.length; t.go(40).chil(8, { wave: 3 }); t.taxis(a, 2, -9); } t.go(12).brick(3); t.go(14); lan(t, 4); t.go(22); }],
    ['Neon Coaster', t => { t.go(4); t.drop(30, 46).chil(8); t.loop(9, { side: 1 }).chil(8, { off: 8, step: 6 }); t.go(8); t.cork(48); t.rise(12, 28); t.go(10).cp(); t.go(4); t.drop(24, 42); t.immel(6.5, 1); lan(t, 8, 0, 2); t.bowl(b => { b.drop(18, 34, { turn: 90, q: 1.8 }).chil(8, { step: 4, wave: 3 }); }); t.go(26); }],
    ['No Brakes', t => { t.go(4); t.drop(30, 44).chil(8); boost(t); t.go(8); t.turn(70, 40, { bank: 10 }); boost(t); t.go(12); t.jump(10, -2); t.go(24).cp(); t.go(6); t.drop(16, 38).chil(5); boost(t); t.go(10); t.launch(48, 10, 2.4); t.go(14); lan(t, 5); t.turn(80, 34, { bank: 8 }); t.go(28); }],
    ['Last Train Home', t => { t.go(14).swing(3); t.drop(20, 38).chil(6); t.loop(8, { side: 1 }); t.rise(8, 26); t.go(10).cp(); t.go(32).spinner(8, 1, { len: 2.8 }); t.turn(110, 26, { bank: 6 }).chil(6); t.go(18); t.jump(7, -2); t.go(14).cp(); t.go(14); t.launch(38, 8, 2.1); t.go(14); lan(t, 5); t.go(4); t.drop(26, 44).chil(7); t.cork(48); t.rise(6, 24); t.go(24); }],
  ] },
];
SETS.push(...SETS3, ...SETS4);
export const SHORTS = SETS.flatMap((s, a) => s.L.map((q, b) => ({ id: s.k + (b + 1), n: q[0], set: a, at: b, k: a * 8 + b, make: q[1], boss: b === 7 && a > 4 && a < 8 ? s.k : 0, par: PAR[a * 8 + b] || 40, theme: s.theme })));
// lay the road; sg only while looking for a good pattern
export function lay(k, ch = 'c', sg = SG[k], bare) {
  const s = SHORTS[k], S = SETS[s.set], t = new Track(k + 201, ch === 'p'); if (ch === 'g') t.race = true; t.sg = '+' + (sg || ''); t.P.set(0, 120, 0); t.w = 11.5; t.start(); t.go(6).cp(); t.go(14); if (ARENAS[s.id]) ARENAS[s.id](t); else { s.make(t); MORE[s.id]?.(t); plus(t, s.id); } t.finish(); if (bare) return t;
  if (ch === 'g') t.items = t.items.filter(q => q.kind !== 'orb'); closer(t); if (ch !== 'p' && ch !== 'g') t.feed(); if (!ARENAS[s.id]) dress(t, { seed: k + 7, gap: S.gap, lvl: S.lvl }); /* nothing parked on a boss road */ for (const i of t.bounces || []) { if (!t.smoothed) { t.smooth(); t.smoothed = 1; } bounce(t, i); } if (!ARENAS[s.id]) t.kickers(2); t.build(); return t;
}
const GOLD = 1, SILVER = 1.25, BRONZE = 1.6; export const shortGoal = (k, m) => SHORTS[k].par * [0, BRONZE, SILVER, GOLD][m], shortMedal = (k, t) => t <= shortGoal(k, 3) ? 3 : t <= shortGoal(k, 2) ? 2 : t <= shortGoal(k, 1) ? 1 : 0;
// the same road for a race: nothing on it that only one player can pass
export function layRace(k) { const s = SHORTS[k], S = SETS[s.set], t = new Track(k + 201); t.race = true; t.sg = '+' + SG[k]; t.P.set(0, 120, 0); t.w = 14; t.start(); t.go(6).cp(); t.go(14); if (ARENAS[s.id]) ARENAS[s.id](t); else { s.make(t); MORE[s.id]?.(t); plus(t, s.id); } t.finish(); t.smooth(); t.items = t.items.filter(q => q.kind === 'orb'); t.nochil = 1; closer(t); if (!ARENAS[s.id]) dress(t, { seed: k + 7, gap: S.gap, lvl: S.lvl }); /* nothing parked on a boss road */ t.build(); return t; }
