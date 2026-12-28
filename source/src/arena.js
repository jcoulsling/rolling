// The boss roads: wide, empty and fast. Each lap is four runs at the boss. A run-up makes the speed, a boost strip adds to it, and
import { BOOST } from './core.js';
// at the end of a long straight stand three ramps side by side (boss.js puts them there). He flies about over them: take the one he is lined up with.
const lan = (t, back, lat = 0, up = 1.5) => t.item('lantern', back, lat, up);
export const WIDE = 22;
const BUILD = {
  slope: t => { t.rise(7, 30, { w: 16 }); t.go(8, { w: 16 }); t.drop(14, 40, { w: 16 }).chil(6); },
  bowl: t => { t.bowl(b => { b.drop(15, 32, { q: 1.7 }).chil(8, { step: 4, wave: 3 }); }); t.go(6, { w: 16 }); },
  loop: t => { t.rise(7, 30, { w: 14 }); t.drop(22, 42, { w: 14 }).chil(5); t.loop(8, { side: 1 }).chil(8, { off: 8, step: 5 }); },
  wave: t => { t.camel([5, 7], 26, { w: 16 }).chil(8); t.drop(9, 32, { w: 16 }); },
};
// the straight with the ramps: boost, room to see him and get across, the ramps, room to land
const straight = t => { t.go(46, { w: WIDE }); t.go(20, { w: WIDE, surf: BOOST }); t.go(12, { w: WIDE }); (t.rams ||= []).push(t.L.length - 1); for (const lat of [-7, 0, 7]) (t.ramps ||= []).push({ i: t.L.length - 1, lat, boss: 1 }); t.go(60, { w: WIDE }); };
export const arena = (bend, kinds, lit = 1) => t => {
  t.rail = true; t.go(20, { w: 16 }).chil(5);
  kinds.forEach((k, i) => { t.go(8, { w: 16 }).cp(); BUILD[k](t); straight(t); if (lit && i === 2) lan(t, 24, 3); t.turn(i % 2 ? -bend : bend, 70, { w: 16 }).chil(5, { wave: 3 }); });
  t.go(40, { w: 16 });
};
export const ARENAS = {
  a8: arena(50, ['slope', 'wave', 'bowl', 'slope']), b8: arena(60, ['bowl', 'slope', 'bowl', 'loop']), c8: arena(45, ['loop', 'wave', 'slope', 'loop']),
  d8: arena(70, ['slope', 'bowl', 'wave', 'wave']), e8: arena(55, ['wave', 'loop', 'bowl', 'slope']), f8: arena(60, ['slope', 'wave', 'bowl', 'loop']),
  g8: arena(55, ['bowl', 'slope', 'wave', 'slope']), h8: arena(65, ['bowl', 'wave', 'wave', 'bowl']), i8: arena(55, ['wave', 'loop', 'slope', 'bowl']), j4: arena(45, ['slope', 'loop', 'wave', 'bowl']),
};
