// Two-player roads: wide, no lifts, no locked doors. Everything on them is a choice, so nobody can be stuck behind anybody.
import { STAGES, raceStage } from './levels.js';
import { dress } from './street.js';
import { layItems } from './items.js';
import { Track, METAL, GIANT, RED, INDIGO, rng } from './core.js';
Track.prototype.half = function (back, side) { // a brick wall across most of the road: smash it if you are metal, or go round
  const s = this.tail(back), w = s.w * .56; this.mover({ kind: 'brick', brick: true, half: s.p.clone().set(w / 2, 2.7, .55), pos: s.p.clone().addScaledVector(s.U, 2.7).addScaledVector(s.R, side * (s.w - w) / 2), quat: this.quatOf(s) }); (this.dodge ||= []).push({ i: this.L.length - 1 - back, lat: -side * (s.w / 2 - 3) }); return this;
};
const mk = f => (n, pl = 2) => { const t = new Track(3); t.w = 16; f(t); t.items = t.items.filter(i => i.kind === 'orb'); t.nochil = 1; t.smooth(); t.toll(pl); dress(t, { seed: 5, gap: 46, lvl: .15 }); t.build(); return t; };
export const COURSES = [
  // the seven levels, then three roads built for racing
  ...STAGES.map((s, i) => ({ id: s.id, name: s.name, zh: s.zh, theme: s.theme, seed: 5 + i, stage: i, run: s.run, make: (n, pl, all) => raceStage(i, n, pl, all) })),
  { id: 'rooftops', name: 'Rooftop Dash', zh: '屋顶', theme: 'mist', make: mk(t => {
    t.sg = '++++++-+--+--+++'; t.P.set(0, 104, 0); t.start(); t.go(12).cp(); t.go(24); t.drop(16, 32); t.rise(8, 26); t.go(8).cp(); t.bowl(b => { b.drop(12, 28, { turn: 80, q: 1.7 }); b.rise(6, 22, { q: 1.7 }); }, 16); t.go(26).shrine(METAL, 1, 9).shrine(RED, -1, 9).cp();
    t.rise(7, 24); t.go(20).half(4, 1); t.go(6); t.drop(22, 40); t.loop(8.5, { side: 1 }); t.rise(9, 26); t.go(10).cp(); t.bowl(b => b.turn(-150, 30, { slope: -9, bank: 6 }), 16); t.go(10).cp();
    t.go(6); t.jump(9, -2); t.go(18); t.rise(8, 26, { turn: -60 }); t.go(26).shrine(GIANT, 1, 9).cp(); t.go(20).spinner(6, 1.3); t.drop(12, 34); t.rise(7, 26); t.drop(9, 32); t.go(14).half(3, -1).cp();
    t.go(6); t.drop(24, 42, { turn: 50 }); t.go(12); t.cork(62, { w: 10 }); t.camel([8, 6], 28); t.go(20); t.finish(); }) },
  { id: 'stilts', name: 'Lantern Drop', zh: '灯笼', theme: 'gold', make: mk(t => {
    t.sg = '+-+-+-++++-+-+++'; t.P.set(0, 128, 0); t.start(); t.go(12).cp(); t.go(20).deco('stilts', { side: -1, off: 17, n: 5 }); t.drop(18, 34); t.go(10).swing(4); t.rise(7, 24); t.drop(13, 26, { turn: 160 }); t.go(26).shrine(RED, 1, 9).shrine(GIANT, -1, 9).cp();
    t.go(8); t.drop(14, 34); t.go(12).swing(6).swing(0, { ph: 1.6 }); t.rise(8, 26, { turn: -70 }); t.go(10).cp(); const o = { prof: 'pipe', rail: false, w: 15, q: 1.6 }; t.go(6, o); t.drop(20, 28, { ...o, turn: -170 }); t.rise(5, 20, o); t.go(6, o); t.go(16).cp();
    t.launch(32, 24, 2.2); t.go(30).shrine(METAL, 1, 8).cp(); t.rise(6, 24); t.go(18).half(4, -1); t.drop(16, 38); t.crate(3, -4).crate(3, 0).crate(3, 4); t.go(14).cp();
    t.go(6); t.drop(22, 42); t.loop(9, { side: -1 }); t.rise(10, 28, { turn: 70 }); t.drop(12, 34); t.go(22); t.finish(); }) },
  { id: 'interchange', name: 'Interchange', zh: '立交', theme: 'neon', make: mk(t => {
    t.sg = '++++++++++++++++'; t.P.set(0, 116, 0); t.start(); t.go(12).cp(); t.go(24); t.drop(20, 38); t.go(12); t.cork(62, { w: 10 }); t.rise(9, 26); t.go(26).shrine(GIANT, 1, 9).shrine(METAL, -1, 9).cp();
    { const a = t.L.length; t.turn(300, 32, { slope: -7, bank: 6 }); t.go(8); t.taxis(a, 4, -9); } t.go(6).cp(); t.rise(9, 26); t.go(18).half(4, 1); t.drop(11, 32); t.go(8).cp();
    t.rise(7, 24, { turn: -90 }); t.go(26).shrine(RED, -1, 9).cp(); t.go(4); t.drop(26, 44); t.immel(6.5, 1); t.bowl(b => { b.drop(12, 32, { turn: -70, q: 1.7 }); b.go(4); }, 16); t.go(12).cp(); t.go(8); t.jump(10, -3); t.go(16).spinner(5, 1.4); t.camel([9, 7, 5], 28); t.go(16); t.finish(); }) },
  { id: 'triggers', name: 'Trigger Street', zh: '机关', theme: 'gold', items: true, make: (n, pl = 2) => { const t = new Track(3); t.w = 16; /* half the usual traffic: the players are the obstacles here */
    t.sg = '++++++++++++++++'; t.P.set(0, 110, 0); t.start(); t.go(12).cp(); t.go(80); t.turn(70, 45); t.go(70).cp(); t.drop(10, 36); t.go(70); t.turn(-80, 45); t.go(80).cp(); t.rise(5, 30); t.go(70); t.turn(-60, 45); t.go(80).cp(); t.drop(10, 36); t.go(60); t.turn(80, 45); t.go(90); t.finish();
    t.items = t.items.filter(i => i.kind === 'orb'); t.nochil = 1; t.smooth(); t.toll(pl); dress(t, { seed: 5, gap: 92, lvl: .15 }); t.build(); return layItems(t); } },
];
