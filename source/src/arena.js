// The boss roads. Each lap is four runs at the boss: get up speed (a slope, a bowl, a loop or a corkscrew), then hit the ramp.
// Fast enough off a ramp and he flies into the boss (boss.js). The road goes round until it is beaten.
const lan = (t, back, lat = 0, up = 1.5) => t.item('lantern', back, lat, up);
// the run-up that makes the speed
const BUILD = {
  slope: (t, w) => { t.rise(7, 28, { w }); t.go(8, { w }); t.drop(13, 36, { w }).chil(6); },
  bowl: (t, w) => { t.bowl(b => { b.drop(15, 32, { q: 1.7 }).chil(8, { step: 4, wave: 3 }); }); t.go(6, { w }); },
  loop: (t, w) => { t.rise(7, 28, { w }); t.drop(22, 40, { w }).chil(5); t.loop(8, { side: 1 }).chil(8, { off: 8, step: 5 }); },
  cork: (t, w) => { t.rise(6, 28, { w }); t.drop(18, 38, { w }).chil(5); t.cork(44).chil(8, { step: 5 }); },
  wave: (t, w) => { t.camel([5, 7], 26, { w }).chil(8); t.drop(9, 32, { w }); },
};
// the ramp: a kicker in the road, with room to land after it
const ramp = (t, w) => { t.go(12, { w }); t.rise(3.2, 24, { w }); (t.rams ||= []).push(t.L.length - 1); t.drop(3.2, 28, { w }); t.go(46, { w }); };
export const arena = (w, bend, kinds, lit = 1) => t => {
  t.go(20, { w }).chil(5);
  kinds.forEach((k, i) => { t.go(8, { w }).cp(); BUILD[k](t, w); ramp(t, w); if (lit && i === 2) lan(t, 24, 3); t.turn(i % 2 ? -bend : bend, 55, { w }).chil(5, { wave: 3 }); });
  t.go(40, { w });
};
export const ARENAS = {
  a8: arena(13, 50, ['slope', 'wave', 'bowl', 'slope']), b8: arena(13, 60, ['bowl', 'slope', 'bowl', 'loop']), c8: arena(13, 45, ['loop', 'cork', 'slope', 'loop']),
  d8: arena(13, 70, ['slope', 'bowl', 'wave', 'cork']), e8: arena(13, 55, ['cork', 'loop', 'bowl', 'slope']), f8: arena(12.5, 60, ['slope', 'wave', 'bowl', 'loop']),
  g8: arena(12, 55, ['bowl', 'slope', 'wave', 'slope']), h8: arena(13, 65, ['bowl', 'wave', 'cork', 'bowl']), i8: arena(12.5, 55, ['wave', 'loop', 'slope', 'bowl']), j4: arena(12.5, 45, ['slope', 'loop', 'wave', 'bowl']),
};
