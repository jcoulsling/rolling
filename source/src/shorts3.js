import { BOOST } from './core.js';
// The three later places, eight stages each: the Yangtze gorge, a Yukon winter and the bottom of the Yukon River. The eighth of each is a boss (see boss.js).
const lan = (t, back, lat = 0, up = 1.5) => t.item('lantern', back, lat, up), P = { prof: 'pipe', rail: false, w: 14 };
// the long wide road a boss chases over: room to dodge, gentle bends, nothing else in the way
export const bossRoad = (w, a, extra) => t => { t.go(30, { w }).chil(6); for (let k = 0; k < 5; k++) { const s = k % 2 ? -1 : 1; t.turn(a * s, 60, { w }).chil(6, { wave: 3 }); t.go(50, { w }); lan(t, 20, s * 3); k % 2 ? t.drop(9, 40, { w }) : t.rise(7, 34, { w }); t.go(36, { w }).cp(); if (extra && k < 4) extra(t, w, k); } t.go(60, { w }).chil(8, { wave: 3 }); t.turn(-a, 60, { w }); t.go(50, { w }); };
export const SETS3 = [
  { k: 'f', tune: 'tea', name: 'Yangtze Gorge', theme: 'gorge', pic: 3, lvl: .3, gap: 52, L: [
    ['River Road', t => { t.go(12).chil(5); t.turn(70, 30); t.go(14).turn(-70, 30); t.go(10).cp(); t.rise(8, 26); t.go(8); t.jump(8, -2); t.go(20).chil(5); lan(t, 6, 2.5); t.drop(16, 36, { turn: 60 }); t.go(24); }],
    ['Cliff Path', t => { t.go(10, { w: 7.5 }); t.turn(100, 22, { w: 7.5 }).chil(6); t.turn(-100, 22, { w: 7.5 }); t.go(8, { w: 7 }).cp(); t.turn(130, 20, { w: 7.5, slope: -5 }).chil(8); lan(t, 12, -2); t.go(28, { w: 6.5 }).chil(6, { wave: 1 }); t.turn(-70, 24, { w: 7.5 }); t.go(22); }],
    ['Three Gorges', t => { t.sail(200, 34); t.cp(); for (let k = 0; k < 3; k++) { t.drop(10, 28).chil(4); t.go(10); t.jump(8 + k, -2); t.go(18); if (k < 2) t.turn(k ? -80 : 80, 26).cp(); } lan(t, 8); t.go(18); }],
    ['Temple Steps', t => { for (let k = 0; k < 3; k++) { t.rise(6, 20); t.turn(k % 2 ? -90 : 90, 18); } t.go(12).cp(); t.go(16).swing(5, { sp: 1.4 }); lan(t, 4); t.drop(22, 46, { turn: 100 }).chil(10); t.go(14).swing(4, { sp: 1.6 }); t.go(22); }],
    ['Loose Planks', t => { t.go(12).chil(4); t.mahjong(6, { trig: 34 }); t.go(16).cp(); t.seesaw(18); t.go(12); t.turn(90, 26).chil(5); t.go(14); t.mahjong(8, { trig: 36 }); t.go(12); lan(t, 4); t.go(10).cp(); t.seesaw(20); t.go(22); }],
    ['The Narrows', t => { t.go(10); t.go(30, { w: 6 }).chil(7); t.turn(60, 30, { w: 6.5 }); t.go(10, { w: 9 }); t.mahjong(6, { trig: 34 }); t.go(20, { w: 9 }).cp(); t.go(26).crate(10, -1.6).crate(4, 1.6); t.go(14); t.go(30, { w: 8 }).chil(7, { wave: .6 }); lan(t, 14); t.turn(-80, 34, { w: 11 }); t.go(20, { w: 11 }).cp(); t.drop(12, 30); t.go(24); }],
    ['Rapids', t => { t.camel([7, 8], 24); t.go(10).cp(); t.go(8); t.jump(9, -2); t.go(16).chil(4); t.turn(80, 28, { slope: -5 }); t.camel([8, 9, 7], 24).chil(12); t.go(10).cp(); t.turn(-110, 28, { slope: -5 }).chil(8); t.drop(14, 30); t.launch(34, 4, 2); t.go(16); lan(t, 4); t.go(20); }],
    ['The Gorge Dragon', bossRoad(12, 50, (t, w, k) => t.camel(k % 2 ? [4, 3] : [5], 22, { w }))],
  ] },
  { k: 'g', tune: 'dawson', name: 'Yukon Winter', theme: 'snow', pic: 5, lvl: .3, gap: 52, L: [
    ['First Snow', t => { t.rise(-10, 28).chil(5); t.go(16); t.turn(80, 28); t.camel([6, 6], 24); t.go(8).cp(); t.go(14); t.jump(8, -2); t.go(20).chil(5); lan(t, 6); t.drop(14, 34, { turn: -60 }); t.go(24); }],
    ['Sled Run', t => { t.go(6); t.drop(30, 40, { ...P, turn: 140, q: 1.6 }).chil(10, { step: 5, wave: 2 }); lan(t, 20, 0, 1.4); t.go(8, P); t.go(12).cp(); t.drop(24, 40, { ...P, turn: -160, q: 1.6 }).chil(10, { step: 5, wave: 2 }); t.go(8, P); t.go(24); }],
    ['Ice Bridge', t => { t.go(12); t.go(34, { w: 6, rail: false }).chil(7); t.turn(60, 30, { w: 7.5 }); t.go(16).cp(); t.go(28, { w: 5.5, rail: false }).chil(6); lan(t, 10); t.turn(-90, 28, { w: 8 }); t.go(10).cp(); t.go(30, { w: 5, rail: false }); t.rise(6, 24); t.go(22); }],
    ['Snowdrifts', t => { t.go(20).crate(8, -2.6).crate(2, 2.6).chil(6, { wave: 2.6 }); t.turn(90, 26); t.go(26).crate(14, 0).crate(5, -3).crate(5, 3); t.go(8).cp(); t.go(24).spinner(5, 1.2, { len: 3 }); t.drop(12, 30).chil(5); t.go(26).crate(16, 2.4).crate(8, -2.4).crate(0, 2.4); lan(t, 6, -3); t.go(22); }],
    ['Frozen Falls', t => { t.sail(220, 38); t.cp(); for (let k = 0; k < 3; k++) { t.drop(16, 30); t.go(10).chil(4); if (k === 1) t.cp(); t.go(6); } lan(t, 5, 2); t.turn(120, 26); t.go(8).cp(); t.go(14); t.launch(36, 8, 2.1); t.go(16); t.jump(9, -3); t.go(24); }],
    ['Northern Lights', t => { t.go(16).swing(6, { sp: 1.6 }); t.turn(70, 28); t.go(18).swing(6, { sp: 1.6, ph: 1.6 }).chil(6, { wave: 2 }); t.go(10).cp(); t.go(14); t.loop(8, { side: 1 }).chil(8, { off: 8, step: 5 }); lan(t, 2); t.rise(8, 26); t.turn(-90, 28); t.go(20).swing(5, { sp: 1.8 }); t.go(24); }],
    ['The Pass', t => { t.rise(8, 28); t.turn(100, 24, { slope: 4 }).chil(6); t.rise(7, 24); t.go(10).cp(); t.turn(-200, 22, { slope: -6, bank: 8 }).chil(10, { step: 6 }); t.go(8); t.seesaw(18); t.go(12).cp(); t.drop(20, 40).chil(8); lan(t, 8); t.jump(9, -2); t.go(26); }],
    ['The Ice Dragon', bossRoad(11.5, 60, (t, w, k) => { t.camel(k % 2 ? [4] : [5, 4], 24, { w }); })],
  ] },
  { k: 'h', tune: 'fog', name: 'Under the Yukon', theme: 'deep', pic: 4, lvl: .35, gap: 52, L: [
    ['Going Down', t => { t.sail(220, 40); t.cp(); t.drop(18, 40).chil(8); t.turn(90, 28); t.go(14).cp(); t.go(8); t.drop(12, 30, { turn: -90 }).chil(6); t.camel([6, 7], 24); lan(t, 12, 0, 2); t.go(24); }],
    ['Gravel Bends', t => { t.go(10); for (let k = 0; k < 5; k++) { t.turn(k % 2 ? -90 : 90, 22, { w: 8.5 }).chil(4); if (k === 2) { t.go(10).cp(); t.go(20); t.jump(8, -3); t.go(24); } } t.go(10).cp(); lan(t, 4, 2); t.turn(130, 20, { w: 8 }); t.turn(-130, 20, { w: 8 }); t.go(24); }],
    ['Old Sternwheeler', t => { t.go(20).crate(10, -2.6).crate(4, 0).crate(10, 2.6); t.go(12).chil(5); t.turn(80, 26); t.go(10).cp(); t.go(24).crate(12, -2).crate(4, 2); t.mahjong(6, { trig: 34 }); t.go(14); lan(t, 4); t.go(20).crate(8, -2).crate(3, 2.4); t.drop(12, 30); t.go(24); }],
    ['Whirlpool', t => { t.go(6); t.bowl(b => { b.drop(14, 28, { turn: 160, q: 1.7 }).chil(9, { step: 4, wave: 3 }); b.drop(12, 28, { turn: 160, q: 1.7 }).chil(9, { step: 4, wave: 3 }); lan(b, 10, 0, 1.4); }); t.go(14).cp(); t.rise(8, 24); t.turn(400, 24, { slope: -8, hold: 1, bank: 8 }).chil(14, { step: 6 }); t.go(24); }],
    ['Currents', t => { t.go(10); t.launch(30, 8, 2.1); t.go(14).cp(); t.turn(70, 26); t.go(10); t.launch(34, 4, 2); t.go(14).chil(5); t.turn(-80, 26); t.go(8).cp(); t.launch(36, 10, 2.2); lan(t, 2); t.go(16); t.jump(9, -3); t.go(24); }],
    ['Log Jam', t => { t.go(8); t.cork(40); t.go(12).chil(4); t.turn(90, 28); t.go(14).cp(); t.go(8); t.loop(8, { side: -1 }); t.go(16).chil(5); lan(t, 6); t.drop(14, 34); t.go(8).cp(); t.cork(40); t.go(24); }],
    ['Deep Channel', t => { t.drop(20, 36).chil(8); t.go(28, { w: 6.5 }); t.turn(70, 28, { w: 7 }); t.go(20).swing(6, { sp: 1.5 }); t.go(8).cp(); t.go(20).spinner(6, 1.3, { len: 3 }); lan(t, 2); t.drop(16, 34, { turn: 80 }).chil(6); t.go(26, { w: 8 }).chil(6); t.go(8).cp(); t.rise(9, 30); t.go(24); }],
    ['The King Salmon', bossRoad(12.5, 70, (t, w, k) => { t.drop(6, 24, { w }); t.rise(6, 24, { w }); })],
  ] },
];
// every one of these has a second half, a different one for each stage of a place
export const TAILS = [
  t => { t.go(8).cp(); t.turn(90, 28).chil(4); t.go(12); t.jump(8, -2); t.go(16); t.turn(-90, 28); t.drop(10, 28).chil(4); t.go(18); },
  t => { t.go(8).cp(); t.camel([7, 6], 24).chil(6); t.turn(110, 26, { slope: -4 }); lan(t, 14, 2); t.go(18, { w: 8 }).chil(4, { wave: 1 }); t.go(16); },
  t => { t.go(8).cp(); t.drop(14, 32).chil(5); t.go(10); t.go(14); t.turn(-80, 28).chil(4); t.go(12); t.sail(180, 30); t.go(12); },
  t => { t.go(8).cp(); t.go(16).swing(5, { sp: 1.5 }); t.turn(100, 28); t.go(10); t.rise(-8, 26).chil(5); lan(t, 4, -2); t.go(20); },
  t => { t.go(8).cp(); for (let k = 0; k < 3; k++) t.turn(k % 2 ? -70 : 70, 24, { w: 8 }).chil(3); t.go(10); t.seesaw(18); t.go(18); },
  t => { t.go(8).cp(); t.go(22).crate(10, -2.4).crate(3, 2.4).chil(5, { wave: 2.4 }); t.rise(7, 26); t.drop(16, 36, { turn: 90 }).chil(6); t.go(20); },
  t => { t.go(8).cp(); t.turn(200, 24, { slope: -7, bank: 8 }).chil(8, { step: 6 }); t.go(12); t.jump(9, -3); t.go(14); lan(t, 4); t.go(16); },
];
// stages that were mostly driving get a second half of their own instead of one from TAILS
const run = (t, d, deg = 90, bend = 0) => { t.go(12).cp(); t.go(24); t.wall(bend ? 56 : 46, deg, d, bend ? { bend: bend * d } : {}).chil(12, { off: 16, step: 4 }); t.go(14); };
export const OWN = {
  f2: t => { run(t, -1); t.turn(90, 24, { w: 7.5 }).chil(5); run(t, 1, 100, 80); t.go(8).cp(); t.go(8); t.jump(9, -3); t.go(20); }, // along the cliff face
  f6: t => { run(t, 1); t.go(14); t.wall(46, 90, -1).chil(12, { off: 16, step: 4 }); t.go(8).cp(); t.go(12); t.jump(10, -3); t.go(16, { w: 8 }); t.jump(9, -2); t.go(22); }, // wall to wall through the narrows
  f7: t => { t.go(8).cp(); t.go(8); t.jump(9, -3); t.go(14).chil(4); t.float(30, -4); t.go(20); t.go(8).cp(); t.bowl(b => b.drop(18, 32, { turn: -120, q: 1.7 }).chil(10, { step: 4, wave: 3 })); t.go(22); }, // white water
  g3: t => { t.go(8).cp(); t.go(10); t.seesaw(18); t.go(14).chil(4); t.seesaw(18); t.go(10).cp(); t.go(8); t.jump(9, -2); t.go(16, { w: 6, rail: false }); t.jump(9, -2); t.go(22); }, // ice floes
  g5: t => { run(t, -1); t.drop(16, 30).chil(5); run(t, 1, 180); t.go(16); }, // behind the frozen fall, along its roof
  g7: t => { t.go(8).cp(); t.go(8); t.swings(3, -6, 32); t.go(14).chil(5); t.go(8).cp(); t.funnel(16); t.go(20); },
  h1: t => { t.go(8).cp(); t.go(8); t.float(30, -5); t.go(24).chil(4); t.go(10).cp(); t.go(12); t.bowl(b => b.drop(20, 34, { turn: 160, q: 1.7 }).chil(10, { step: 4, wave: 3 })); t.go(20); },
  h2: t => { t.go(8).cp(); t.go(30).spinner(18, 1.3, { len: 2.8 }); t.go(10); t.cork(44); t.go(12).cp(); t.go(16); t.jump(10, -3); t.go(20).spinner(6, 1.2, { len: 2.8 }); t.go(20); },
};
SETS3.forEach((s, a) => s.L.slice(0, 7).forEach((q, b) => { const own = q[1], tail = OWN[s.k + (b + 1)] || TAILS[(a * 2 + b) % 7]; q[1] = t => { own(t); tail(t); }; }));
// The boss roads stay wide and open to fight on, but each place rolls its own way: swells in the gorge, ice boosts in winter, long dips under the river

