// Eight roads made only for racing: wide, long straights to pass on, boost strips, big swinging things to slip past and, on some, a glide.
import { Track, BOOST } from './core.js';
import { dress } from './street.js';
const road = (y, f) => (n, pl = 2) => {
  const t = new Track(3); t.w = 16; t.sg = '++++++++++++++++'; t.P.set(0, y, 0); t.start(); t.go(12).cp(); t.go(20); f(t); t.go(30); t.finish();
  t.items = t.items.filter(i => i.kind === 'orb'); t.nochil = 1; t.smooth(); t.toll(pl); dress(t, { seed: 9, gap: 70, lvl: .15 }); t.build(); return t;
};
const boost = (t, n = 18) => t.go(n, { surf: BOOST }), wide = { w: 21 };
export const RACERS = [
  ['harbour', 'Harbour Lights', '港口', 'neon', road(100, t => { t.go(50, wide); boost(t); t.turn(90, 46, { bank: 6 }); t.go(30).cp(); t.drop(14, 34); t.go(20).swing(6); t.go(30, wide); t.turn(-130, 40, { bank: 6 }); t.go(20).cp(); t.camel([6, 5], 30); boost(t); t.turn(80, 44); t.go(40, wide).cp(); })],
  ['lanterns', 'Lantern Run', '灯会', 'gold', road(128, t => { t.drop(18, 36); t.go(20, wide); boost(t); t.turn(-90, 42, { bank: 6 }); t.go(20).cp(); t.go(16).spinner(6, 1.2); t.go(24, wide); t.drop(16, 36); t.turn(120, 40, { bank: 6 }); t.go(30).cp(); t.jump(8, -2); t.go(30, wide); boost(t); t.turn(-70, 46); t.go(30).cp(); })],
  ['cloudline', 'Cloudline', '云线', 'mist', road(170, t => { t.go(40, wide); boost(t, 30); t.sail(170, 30); t.cp(); t.turn(100, 44, { bank: 6 }); t.go(30, wide); t.drop(10, 30); t.go(20).swing(6); t.turn(-100, 44, { bank: 6 }); t.go(30).cp(); boost(t); t.go(40, wide); })],
  ['terraces', 'Green Terraces', '梯田', 'green', road(140, t => { for (let k = 0; k < 3; k++) { t.go(24, wide); t.drop(12, 32); t.turn(k & 1 ? -150 : 150, 30, { slope: -4, bank: 7 }); t.go(18).cp(); } t.camel([7, 6, 5], 28); boost(t); t.go(30, wide); })],
  ['goldrush', 'Gold Rush', '淘金', 'klondike', road(80, t => { t.go(60, wide); boost(t); t.turn(70, 50); t.go(20).crate(3, -5).crate(3, 5); t.go(20).cp(); t.jump(9, -1); t.go(30, wide); t.turn(-90, 46); t.go(20).spinner(6, 1); t.go(20).cp(); t.rise(7, 30); t.drop(14, 36); boost(t); t.turn(-60, 46); t.go(40, wide).cp(); })],
  ['gorgejump', 'Gorge Leap', '峡谷', 'gorge', road(175, t => { t.drop(16, 36); t.go(30, wide); boost(t, 34); t.sail(200, 34); t.cp(); t.turn(-110, 42, { bank: 6 }); t.go(20, wide); t.go(20).swing(6, { ph: 1 }); t.turn(70, 46); t.go(20).cp(); t.drop(14, 34); boost(t); t.go(40, wide); })],
  ['dusk', 'Sunset Sweepers', '晚霞', 'dusk', road(110, t => { for (const [a, k] of [[80, 0], [-120, 1], [100, 0], [-80, 1]]) { t.go(16, wide); boost(t, 14); t.turn(a, 52, { bank: 7, slope: -3 }); if (k) t.go(12).cp(); } t.go(30, wide); t.camel([6, 6], 30); })],
  ['snowline', 'Snowline', '雪线', 'snow', road(150, t => { t.drop(22, 40); boost(t); t.turn(60, 48); t.drop(18, 40); t.go(20, wide).cp(); t.jump(10, -3); t.go(24, wide); t.turn(-130, 40, { bank: 7, slope: -5 }); t.go(20).cp(); t.go(16).spinner(6, 1.1); t.drop(16, 38); boost(t, 30); t.go(40, wide); })],
].map(([id, name, zh, theme, make]) => ({ id, name, zh, theme, make }));
