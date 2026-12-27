// The later stages of Above the Fog (eight) and Dawson City (four), after their cut road pieces, so both places are as long as the others.
// Dawson's set has to stay last: every set before it has exactly eight stages (see k in shorts.js).
import { INDIGO } from './core.js';
import { bossRoad, TAILS } from './shorts3.js';
// second halves of their own for the two that were mostly driving
const OWN = {
  i2: t => { t.go(8).cp(); t.go(8); t.float(30, -3); t.go(20).chil(4); t.go(8).cp(); t.go(8); t.swings(2, 0, 32); t.go(22); },
  j1: t => { t.go(8).cp(); t.go(8); t.jump(8, -2); t.go(22).chil(4); t.jump(8, -2); t.go(16).cp(); t.go(8); t.sail(180, 30); t.go(12); },
};
const lan = (t, back, lat = 0, up = 1.5) => t.item('lantern', back, lat, up), P = { prof: 'pipe', rail: false, w: 14 };
const F = { surf: INDIGO, rail: false };
const cable = t => { t.ride({ x: 0, y: 14, z: 60 }, { kind: 'gondola', sp: 15 }); t.go(6).cp(); };
export const SETS4 = [
  { k: 'i', name: 'Above the Fog', theme: 'dawn', pic: 5, lvl: .3, gap: 52, L: [
    ['Cable Car', t => { t.go(12).chil(5); t.turn(70, 28); t.go(10).cp(); cable(t); t.go(14).chil(4); t.drop(16, 36, { turn: -90 }).chil(6); lan(t, 8); t.go(22); }],
    ['Fog Dunes', t => { t.go(10); t.shrine(INDIGO, 1, 6); { const a = t.L.length; t.drop(9, 26, F); t.rise(7, 24, F); t.drop(11, 30, F); t.rise(5, 22, { ...F, turn: 80 }); t.chil(16, { wave: 2.5, step: 5 }); t.need(INDIGO, a - 40, t.L.length, a); } t.go(14).cp(); lan(t, 4); t.drop(10, 30); t.turn(-100, 26).chil(5); t.go(10); t.camel([7, 6], 24).chil(6); t.go(22); }],
    ['Updrafts', t => { t.go(8); t.drop(15, 34); t.go(20); t.float(22, 1); t.go(18).chil(4); t.turn(80, 26); t.go(8).cp(); t.drop(8, 28); t.rise(4, 20); t.go(16); t.float(30, -5); lan(t, 16, 0, 5); t.go(24); }],
    ['River Glide', t => { t.sail(230, 36); t.cp(); t.drop(12, 30).chil(5); t.turn(-90, 28); t.go(14).cp(); t.jump(8, -2); t.go(18); lan(t, 4); t.go(22); }],
    ['Pylon Spiral', t => { t.go(8); t.turn(420, 24, { slope: -8, hold: 1, bank: 8 }).chil(16, { step: 6 }); lan(t, 44, -3); t.go(10).cp(); t.rise(8, 26); t.go(10); t.swing(5, { sp: 1.6 }); t.go(22); }],
    ['Far Deck', t => { t.go(14).seesaw(18); t.go(12).chil(4); t.turn(90, 26); t.go(10).cp(); t.mahjong(6, { trig: 34 }); t.go(16); lan(t, 4); t.seesaw(20); t.go(10).cp(); t.turn(-90, 26); t.drop(14, 32).chil(6); t.go(10).swing(5, { sp: 1.5 }); t.go(22); }],
    ['Cloud Loops', t => { t.go(6); t.drop(26, 42).chil(7); t.loop(8, { side: 1 }).chil(8, { off: 8, step: 5 }); t.go(10).cp(); t.cork(46); lan(t, 20, 0, 2); t.rise(8, 26); t.go(10).cp(); t.turn(90, 28).chil(5); t.drop(12, 30); t.go(22); }],
    ['The Cloud Horse', bossRoad(12, 55)],
  ] },
  { k: 'j', name: 'Dawson City', theme: 'klondike', pic: 7, lvl: .3, gap: 52, L: [
    ['Dredge Tailings', t => { t.go(10); t.camel([6, 7, 6], 26).chil(12); t.go(10).cp(); t.turn(100, 28); t.drop(14, 34).chil(6); t.go(16); t.seesaw(18); t.go(10); lan(t, 4); t.go(22); }],
    ['Claim Jumping', t => { t.rise(-9, 24).chil(5); t.go(8); t.jump(8, -2); t.go(16).cp(); t.turn(-80, 26); t.go(12); t.jump(9, -2); t.go(16).chil(4); lan(t, 5); t.go(8).cp(); t.launch(34, 6, 2); t.go(22); }],
    ['Ninth Avenue', t => { for (let k = 0; k < 4; k++) t.turn(k % 2 ? -90 : 90, 22, { w: 9 }).chil(4); t.go(10).cp(); t.go(22).crate(10, -2.4).crate(3, 2.4); lan(t, 4, -2); t.drop(12, 30, { ...P, turn: 130, q: 1.6 }).chil(8, { step: 5, wave: 2 }); t.go(8, P); t.go(22); }],
    ['The Mammoth', bossRoad(12, 45)],
  ] },
];
SETS4.forEach((s, a) => s.L.forEach((q, b) => { if (b === s.L.length - 1) return; const own = q[1], tail = OWN[s.k + (b + 1)] || TAILS[(a * 3 + b) % 7]; q[1] = t => { own(t); tail(t); }; }));
