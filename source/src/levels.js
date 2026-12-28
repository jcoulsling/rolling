import { Track, METAL, GIANT, RED, ORANGE, YELLOW, GREEN, BLUE, INDIGO, VIOLET, BOOST, CONVEY, RAINBOW, rng } from './core.js';
import { Vector3 as V3 } from 'three';
import { dress } from './street.js';
import { routes } from './routes.js';
import { buildRun } from './marble.js';

const lantern = (t, back, lat, up) => t.item('lantern', back, lat, up);

export const STAGES = [
  {
    id: 'kuixing', name: 'Rooftop 22', zh: '魁星楼', place: 'Kuixing Tower plaza', orbs: [3], par: 130, theme: 'mist',
    fact: 'At Kuixing Tower you walk in at street level and find out you are on the 22nd floor.',
    tip: 'Slash to go, tap to jump. Run into a power to wear it',
    make(t) {
      t.sg = '+++++---++++++---+---+-++++-++++++++++++'; t.P.set(0, 112, 0); t.w = 13; t.rail = true; t.start(); t.go(6).cp(); t.go(20).chil(5).deco('jiefangbei', { side: 1, off: 26 }); t.rail = false; t.w = 11;
      // off the plaza: three rooftop hills, each lower than the last
      t.rise(-15, 30).chil(6); t.rise(8, 26); t.rise(-12, 30, { turn: 55 }).chil(6).deco('sign', { text: '重庆', side: -1 }); t.rise(6, 24); t.go(5); t.jump(8, -2); t.go(16).chil(4).slot(5).cp();
      // up and over a building, then along the footbridge
      t.rise(11, 26, { turn: -80 }).deco('sign', { text: '小面', side: 1, col: '#ffd23e' }); t.go(30, { w: 6.5 }).chil(9, { wave: .8 }); lantern(t, 15, 0, 5.5); t.go(10).deco('gatehouse'); t.go(6).cp();
      // first big drop feeds the first loop
      t.go(6); t.drop(27, 42).chil(8); t.loop(8, { side: 1 }).chil(8, { off: 8, step: 5 }); t.rise(12, 28); t.go(5);
      // corkscrew parking ramp down to the "ground" floor, two decks stacked
      t.turn(-90, 21, { slope: -11, hold: 1, bank: 8 }).chil(6, { step: 5 }); lantern(t, 12, -3, 1.4); t.go(6);
      // the parking ramp is broken off: swing down the rest of it
      t.swings(3, -9, 32); t.go(14).chil(5).cp();
      t.rise(9, 26); t.drop(7, 28).chil(4); t.go(26).deco('sign', { text: '麻将', side: -1, col: '#63ffb1' });
      t.mahjong(7, { trig: 34 }); t.go(26).shrine(METAL, 1, 8); t.rise(6, 22); t.go(16).brick(4);
      t.go(4); t.bowl(b => { b.drop(20, 36, { turn: 60, q: 1.8 }).chil(9, { step: 4, wave: 3 }); b.rise(9, 24, { turn: 40, q: 1.8 }).chil(5, { step: 4, wave: 3 }); b.go(4); }); t.go(6).cp(); t.go(8);
      t.launch(34, 24, 2.1).deco('sign', { text: '火锅', side: 1, col: '#ff5a3c' }); t.go(12).chil(4);
      // roll out over the city: a giant drop, a half loop back over your own road, and one last loop
      t.drop(27, 46).chil(8); t.immel(6.5, 1); lantern(t, 8, 0, 3); t.bowl(b => { b.drop(22, 38, { turn: -60, q: 1.9 }).chil(9, { step: 4, wave: 3 }); }); t.go(6); t.loop(8.5, { side: -1 }).chil(8, { off: 8, step: 5 }); t.rail = true; t.rise(8, 26); t.go(14); t.rail = false;
      t.finish();
    },
  },
  {
    id: 'hongya', name: 'Golden Stilts', zh: '洪崖洞', place: 'Hongyadong and the Qiansimen Bridge', orbs: [1, 5, 9], par: 155, theme: 'gold',
    fact: 'Hongyadong is eleven storeys of stilt houses stacked up a cliff. The front door on the top floor and the one at the bottom both open onto a street.',
    tip: 'Speed crosses hotpot. Bubble floats on the river',
    make(t) {
      t.sg = '++-+--+++-++++-------+---+-+-+++++++++++'; t.P.set(0, 118, 0); t.w = 12; t.start(); t.go(6).cp(); t.go(20).chil(5).deco('stilts', { side: -1, off: 14, n: 6 });
      // down the front of the stilt houses, storey by storey
      t.w = 10.5; t.drop(16, 34).chil(5); t.rise(7, 26); t.drop(11, 24, { turn: 170 }).chil(7, { step: 5 }).deco('sign', { text: '洪崖洞', side: -1, col: '#ffb02e' });
      t.deco('stilts', { side: 1, off: 13, n: 3 }).go(14).slot(4, { posts: 1 }).swing(4); t.rise(6, 22); t.drop(9, 28).swing(3, { ph: 1.6 }).chil(6, { wave: 2, step: 4 }); t.go(8).cp();
      t.go(22).shrine(RED, -1, 8); t.bowl(b => b.drop(9, 24, { turn: -170 }).chil(7, { step: 5, wave: 3 })).deco('stilts', { side: 1, off: 13, n: 5 });
      // the hotpot runs over a hill, so the soup is a slide
      t.go(4); { const a = t.L.length; t.rise(7, 24, { surf: RED, rail: false }).chil(5); t.drop(13, 30, { surf: RED, rail: false }).chil(6); t.need(RED, a - 60, t.L.length, a); } t.go(12); t.crate(4, -2.2).crate(4, 0).crate(4, 2.2).cp();
      t.bowl(b => { b.drop(10, 24, { turn: 170 }).chil(8, { step: 5, wave: 3 }); lantern(b, 22, -2.5, 2); }).deco('sign', { text: '茶馆', side: 1, col: '#ff7a4a' });
      t.deco('stilts', { side: 1, off: 13, n: 6 }).go(6); t.drop(12, 40); t.cork(48).chil(9, { step: 5 }); t.rise(6, 24); t.go(10).cp();
      t.go(6, { prof: 'pipe', rail: false, w: 14 }); t.drop(24, 30, { prof: 'pipe', rail: false, w: 14, turn: -200, q: 1.6 }).chil(9, { step: 5, wave: 2 }); t.go(10, { prof: 'pipe', rail: false, w: 14 }); t.go(16).cp();
      // out over the Jialing, on the swell
      const w0 = t.w; t.go(24).shrine(BLUE, 1, 9); { const a = t.L.length; t.w = 18; const W = { surf: BLUE, rail: false, bank: 0, q: 1.4 }; for (let k = 0; k < 3; k++) { t.rise(3.2, 18, W); t.rise(-3.2, 18, W); if (k < 2) t.crate(12, k ? 5 : -5, { kind: 'buoy', smash: false }); } t.chil(14, { wave: 6, step: 6 }); t.turn(70, 40, W); lantern(t, 24, 6.5, 1.3); t.need(BLUE, a - 60, t.L.length, a); } t.w = w0; t.go(16).cp(); t.go(6);
      t.launch(30, 42, 2.9).deco('sign', { text: '嘉陵江', side: 1, col: '#57c8ff' });
      // up on the bridge deck, over two humps of traffic
      t.w = 12; t.deco('bridge', { len: 104 }); t.go(26).shrine(GIANT, -1, 10).cp(); { const a = t.L.length; t.go(14); t.rise(5, 20); t.drop(5, 20); t.rise(5, 20); t.drop(5, 20); t.go(6).chil(14, { wave: 3.4, step: 5 }); t.taxis(a, 3, -10); }
      t.drop(26, 44).chil(6); t.loop(9, { side: -1, w: 9 }).chil(8, { off: 8, step: 6 }); lantern(t, 32, 0, 3); t.rise(12, 28); t.go(14).spinner(5, 1.2); t.drop(9, 30, { turn: 40 }); t.go(14);
      t.finish();
    },
  },
  {
    id: 'liziba', name: 'Train Through the Building', zh: '李子坝', place: 'Liziba Station, Line 2', orbs: [2, 3], par: 175, theme: 'green',
    fact: 'Line 2 runs straight through a 19-storey apartment block. The station takes up floors 6 to 8.',
    tip: 'Tap in mid-air near a ring to swing from your tongue',
    make(t) {
      t.sg = '++--------+---+-+--+-+++-+++-+++++++++++'; t.P.set(0, 62, 0); t.w = 12; t.start(); t.go(6).cp(); t.go(24).chil(4).shrine(ORANGE, 1, 7).deco('sign', { text: '轨道交通', side: 1, col: '#5dff9b' });
      // the beam is a coaster rail: tail on, up, over and down
      t.railway(0, b => { b.go(8); b.rise(9, 30); b.drop(14, 36); b.rise(8, 28, { turn: -40 }); b.go(6); }).chil(18, { up: 1.2, step: 4 }); t.go(16).cp();
      t.rise(14, 28, { turn: -80 }).chil(6, { step: 5 }).deco('metro', { side: 1 }); t.drop(8, 30); t.rise(12, 26); t.go(8).spinner(3, 1.1); t.go(10); t.zig(1, 38, 5, 34); t.go(12).chil(4).cp(); t.go(6); t.zig(3, 34, 6); t.go(12).chil(4).cp();
      t.go(6); t.drop(24, 42, { turn: 60 }).chil(6); t.loop(8, { side: -1 }); t.rise(9, 26, { turn: 50 }); t.go(12).cp(); t.go(8);
      // through the block: dive in, duck out
      t.railway(0, b => { b.rise(8, 26, { turn: -60 }); b.drop(12, 34, { turn: -50 }); b.go(22); b.deco('liziba', {}); b.go(52); b.rise(9, 28); b.drop(14, 38, { turn: 50 }); b.go(8); }).chil(34, { step: 5, up: 1.2 }); lantern(t, 78, 0, 4.4); t.go(18).cp();
      t.ride({ x: 0, y: 46, z: 0 }, { kind: 'lift' }); t.go(12).deco('sign', { text: '李子坝', side: -1, col: '#ffe14a' });
      t.deco('metro', { side: -1 }).drop(12, 34).chil(5); t.bowl(b => { b.turn(-200, 18, { slope: -9, hold: 1, bank: 8 }).chil(10, { step: 5, wave: 3 }); lantern(b, 30, 3, 2); }); t.go(8);
      t.round(150, 14, -4); t.go(6).cp(); t.go(24).shrine(METAL, -1, 8); t.rise(10, 26); t.go(14).brick(4); t.go(4); t.drop(14, 38); t.rise(5, 22); t.go(14).brick(4).cp();
      t.go(6); t.round(100, 15, 8); t.go(8); lantern(t, 44, 0, 3); t.drop(18, 30, { turn: -130, prof: 'pipe', rail: false, w: 14, q: 1.6 }).chil(9, { step: 5, wave: 2 }); t.go(8, { prof: 'pipe', rail: false, w: 14 }); t.drop(10, 36); t.cork(48); t.camel([9, 6], 28).chil(8); t.go(12); t.finish();
    },
  },
  {
    id: 'crown', name: 'The Mountain City', zh: '山城', place: 'Crown Escalator and the old hillside steps', orbs: [2, 3], par: 165, theme: 'dusk',
    fact: 'The Crown Escalator is 112 metres long and tilts at 30 degrees. People ride it to get to the train.',
    tip: 'Grip clings to tiled roofs, walls and ceilings',
    make(t) {
      t.sg = '++--+++-++-++-+-+-+++++-----++++++++++++'; t.P.set(0, 14, 0); t.w = 12; t.start(); t.go(6).cp(); t.go(18).chil(4);
      t.deco('escalator', { len: 60 }); t.go(58, { slope: 30, surf: CONVEY }).chil(14, { step: 4 }); t.go(6).cp(); t.go(24).shrine(ORANGE, -1, 6).deco('sign', { text: '皇冠大扶梯', side: -1, col: '#ffd23e' });
      t.wall(34, 90, 1).chil(12, { off: 16, step: 3 }); t.go(12).cp();
      // the old steps: flights and landings, up the hill
      t.rise(9, 28, { turn: 80 }).chil(4); t.go(6); t.rise(9, 30, { turn: 80 }); t.go(8).swing(4); t.rise(10, 30).crate(4, 2.6).crate(4, -2.6); t.go(8);
      t.rise(9, 28, { turn: -80 }); t.go(6); t.rise(9, 30, { turn: -80 }).deco('stilts', { side: 1, off: 17, n: 4 }); t.go(6); lantern(t, 4, 0, 6); t.go(8).cp();
      t.seesaw(20); t.go(12).chil(4); t.bowl(b => { b.drop(16, 36, { q: 1.8 }).chil(8, { step: 4, wave: 3 }); b.rise(10, 26, { q: 1.8 }).chil(5, { step: 4, wave: 3 }); }); t.go(12); t.wall(40, 180, -1).chil(14, { off: 18, step: 3 }); lantern(t, 38, -3, 1.6); t.go(16).cp();
      t.rise(8, 26, { turn: 90 }); t.go(22); t.zig(2, 38, 4); t.go(10); t.round(180, 14, 4); t.go(12).chil(4).cp();
      t.deco('sign', { text: '十八梯', side: 1, col: '#ff8a3c' }); t.go(6); t.wall(46, 90, -1, { bend: 80 }).chil(14, { off: 16, step: 4 }); t.go(16).cp();
      t.go(22).shrine(METAL, 1, 8); t.rise(7, 26); t.go(14).brick(4);
      // the long way down, all of it
      t.go(4); t.drop(30, 46).chil(8); t.immel(7, 1); t.go(4); t.drop(30, 30, { turn: -220, prof: 'pipe', rail: false, w: 14, q: 1.6 }).chil(14, { step: 5, wave: 2.5 }); t.rise(6, 22, { prof: 'pipe', rail: false, w: 14, q: 1.6 }); t.drop(20, 30, { turn: 160, prof: 'pipe', rail: false, w: 14, q: 1.6 }).chil(10, { step: 5, wave: 2.5 }); lantern(t, 30, 3.6, 2.4); t.go(10, { prof: 'pipe', rail: false, w: 14 }).cp();
      t.go(10); t.drop(27, 46).chil(6); t.loop(9.5, { side: 1 }); t.camel([10, 7], 30).chil(8); t.go(12); t.finish();
    },
  },
  {
    id: 'cable', name: 'Above the Fog', zh: '长江索道', place: 'Yangtze River Cableway', orbs: [6, 3], par: 165, theme: 'dawn',
    fact: 'The cableway is 1,166 metres long. Locals call it the air bus, and it used to be an ordinary commute.',
    tip: 'Feather makes you light, and fog turns into floor',
    make(t) {
      t.sg = '+---++-+---+++-++---+-++---+-+++++++++++'; t.P.set(0, 74, 0); t.w = 12; t.start(); t.go(6).cp(); t.go(18).chil(4);
      t.go(10).deco('sign', { text: '长江索道', side: -1, col: '#ffcf5a' }); t.ride({ x: 0, y: 14, z: 60 }, { kind: 'gondola', sp: 15 }); t.go(6).cp(); t.go(24).chil(4).shrine(INDIGO, 1, 6);
      // fog banks you can roll on: long soft dunes
      t.w = 11; { const a = t.L.length, F = { surf: INDIGO, rail: false }; t.drop(9, 24, F); t.rise(8, 24, F); t.drop(12, 30, F); t.rise(6, 22, { ...F, turn: 90 }); t.drop(6, 22, F); t.chil(20, { wave: 2.5, step: 5 }); t.need(INDIGO, a - 40, t.L.length, a); } t.go(14).cp();
      t.go(8); t.drop(9, 30); t.rise(4, 20); t.go(16); t.float(27, 1); t.go(18).chil(4); t.drop(8, 28); t.rise(4, 20); t.go(16); t.float(30, -5); lantern(t, 18, 0, 6); t.go(24).cp();
      t.rise(14, 28, { turn: -110 }).chil(6, { step: 5 }); t.go(4); t.drop(27, 46).chil(6); t.loop(8.5, { side: 1 }); t.immel(6, -1); t.go(8).spinner(2, 1.5); t.go(10).cp();
      t.funnel(18); t.go(8); t.bowl(b => { b.drop(14, 32, { turn: 70, q: 1.8 }).chil(8, { step: 4, wave: 3 }); b.rise(9, 26, { q: 1.8 }).chil(5, { step: 4, wave: 3 }); }); t.go(8).cp();
      { const a = t.L.length, F = { surf: INDIGO, rail: false, w: 6 }; t.rise(6, 22, F); t.drop(9, 28, F); t.chil(9); t.need(INDIGO, a - 40, t.L.length, a); } t.go(10); t.round(120, 15, 4); t.go(8); lantern(t, 42, 0, 3); t.drop(10, 36); t.cork(48, { dir: -1 }); t.rise(6, 24); t.go(10).cp();
      t.go(6); t.float(27, 1); t.go(12); t.drop(12, 34); t.bowl(b => { b.turn(-300, 20, { slope: -11, hold: 1, bank: 8 }).chil(15, { step: 6, wave: 3 }); lantern(b, 40, 3, 2); }); t.rise(6, 24); t.go(24); t.mahjong(6, { trig: 30 }); t.go(26).shrine(METAL, -1, 8); t.go(20).brick(4); t.drop(12, 36); t.rise(6, 24); t.go(10); t.finish();
    },
  },
  {
    id: 'huangjue', name: 'Eight Directions', zh: '黄桷湾立交', place: 'Huangjuewan Interchange to Raffles City', orbs: [7, 9, 3, 2, 8], par: 175, theme: 'neon',
    fact: 'Huangjuewan has five levels and roads leaving in eight directions. Miss your exit here and you get a tour of the city.',
    tip: 'Ghost makes glass solid. Metal goes through brick',
    make(t) {
      t.sg = '+-+---++-++-+-+++-++--++--++-+++++++++++'; t.P.set(0, 48, 0); t.w = 11; t.start(); t.go(6).cp(); t.go(26).chil(4).shrine(VIOLET, 1, 8);
      { const a = t.L.length, F = { surf: VIOLET, rail: false }; t.drop(8, 28, F); t.rise(12, 28, F); t.drop(7, 26, F); t.chil(12, { wave: 2, step: 5 }); t.need(VIOLET, a - 40, t.L.length, a); } t.go(14).cp().deco('sign', { text: '黄桷湾立交', side: 1, col: '#c78bff' });
      // five stacked decks, and they roll
      { t.go(24).shrine(GIANT, -1, 9); const a = t.L.length; t.turn(-400, 30, { slope: 8, hold: 1, bank: 5, w: 12 }).chil(30, { step: 6 }); t.taxis(a, 4, -9); } lantern(t, 70, 4, 1.4); t.go(14).cp();
      t.go(4); t.drop(16, 42); t.cork(48); t.rise(6, 24); t.go(24).shrine(METAL, 1, 9); t.rise(6, 24); t.go(12).brick(3); t.drop(12, 36); t.go(6).brick(1); t.rise(9, 28); t.go(12).brick(2); t.go(6).cp();
      t.rise(12, 28, { turn: 100 }); t.go(8); t.zig(2, 40, 2); t.go(8); t.round(130, 14, 4); t.go(8); t.bowl(b => { b.drop(10, 32, { q: 1.8 }).chil(6, { step: 4, wave: 3 }); b.rise(6, 24, { q: 1.8 }).chil(4, { step: 4, wave: 3 }); b.go(4); }); t.go(6).cp(); t.go(24).shrine(ORANGE, -1, 9);
      t.wall(40, 90, 1, { bend: 40 }).chil(12, { off: 16, step: 4 }); t.go(14).cp();
      t.rise(9, 28); t.go(4); t.drop(30, 48).chil(8); t.loop(9.5, { side: -1 }); t.immel(6, 1); lantern(t, 6, 0, 3); t.bowl(b => { b.drop(12, 32, { turn: -60, q: 1.8 }).chil(7, { step: 4, wave: 3 }); b.rise(6, 24, { q: 1.8 }).chil(4, { step: 4, wave: 3 }); }); t.go(14).cp();
      t.ride({ x: 0, y: 44, z: 10 }, { kind: 'lift' }); t.deco('sign', { text: '来福士', side: -1, col: '#7ff0ff' }); t.go(6).cp(); t.go(24).shrine(RAINBOW, 1, 9);
      // The Crystal: a rainbow coaster in the sky
      t.deco('raffles', {}); t.go(6); const cs = [RED, ORANGE, BLUE, INDIGO, VIOLET, RED, BLUE, VIOLET], hs = [-9, 7, -13, 9, -9, 11, -16, 6], tn = [0, 30, 0, -40, 0, 40, 0, 0]; cs.forEach((c, k) => { const a = t.L.length; if (c !== ORANGE) { t.rise(hs[k], 30, { surf: c, rail: true, w: 10, turn: tn[k] }).need(c, a - 40, t.L.length - 1, a).chil(4, { wave: 3 }); t.go(5); } else { t.rise(hs[k], 26, { turn: tn[k] }); t.go(4); } }); lantern(t, 50, 0, 1.6);
      t.go(18).chil(5); t.finish();
    },
  },
  {
    id: 'dawson', name: 'Dawson City', zh: '道森市', place: 'Midnight Dome to the Top of the World', orbs: [5, 9], par: 200, theme: 'klondike',
    fact: 'Dawson has no bridge over the Yukon River. In summer the George Black ferry takes you across for free.',
    tip: 'Gold nuggets count as chillies here. Salmon are bouncy',
    make(t) {
      t.sg = '+--+--+-+-++--++--+--+---+++-+++++++++++'; t.names = ['MIDNIGHT DOME', 'DOME ROAD', 'CROCUS BLUFF', 'KLONDIKE RIVER', 'BONANZA CREEK', 'KING STREET', 'FRONT STREET', 'WEST DAWSON', 'TOP OF THE WORLD HWY']; t.town = []; const blue = [], to = (y, sl, o) => t.rise(y - t.P.y, sl, o);
      t.P.set(0, 150, 0); t.w = 13; t.moose = 1; t.rail = true; t.start(); t.go(6).cp(); t.go(20).chil(5); t.rail = false; t.w = 11.5;
      // off the top of the Dome and down the switchbacks
      t.drop(14, 32).chil(6); t.rise(7, 26); t.bowl(b => b.drop(18, 32, { turn: 150 }).chil(9, { step: 5, wave: 3 })); t.rise(6, 22); t.drop(14, 30, { turn: -150 }).chil(6, { step: 5 }); lantern(t, 16, -3, 1.4); t.go(10).cp();
      t.go(6); t.drop(24, 42).chil(8); t.loop(8.5, { side: 1 }).chil(8, { off: 8, step: 5 }); t.rise(9, 26).deco('sign', { text: 'CROCUS BLUFF', side: 1 }); t.go(10); t.zig(2, 36, 4); t.go(10).chil(4).cp();
      t.go(8); t.launch(32, 14, 2); t.go(12); to(62, 40).chil(8); t.bowl(b => { b.turn(-300, 21, { slope: -10, hold: 1, bank: 8 }).chil(14, { step: 6, wave: 3 }); lantern(b, 44, 3, 2); }); t.go(12).cp();
      // the Klondike, running high
      t.go(24).shrine(BLUE, 1, 9); to(24, 38).chil(6); t.go(8); { const w0 = t.w, a = t.L.length, W = { surf: BLUE, rail: false, bank: 0, q: 1.4 }; t.w = 18; for (let k = 0; k < 3; k++) { t.rise(3.2, 18, W); t.rise(-3.2, 18, W); if (k < 2) t.crate(12, k ? 5 : -5, { kind: 'buoy', smash: false }); } t.chil(14, { wave: 6, step: 6 }); t.turn(60, 44, W); t.need(BLUE, a - 60, t.L.length, a); t.w = w0; for (let i = a + 8; i < t.L.length - 4; i += 11) blue.push(t.L[i]); } t.go(8);
      // up Bonanza Creek over the tailings, and through the dredge
      to(42, 26).chil(5).deco('sign', { text: 'BONANZA CREEK', side: -1 }); t.go(10).cp(); t.camel([8, 6], 28).chil(9); t.go(24).shrine(METAL, 1, 8); t.rise(6, 24); t.go(14).brick(4); t.go(6); t.drop(8, 28); t.go(16).deco('dredge'); t.go(54).chil(15); lantern(t, 26, 0, 5.5); t.rise(5, 22); t.go(5);
      t.launch(38, 6, 2.2); t.go(14).chil(4);
      // town
      { const a = t.L.length; t.cp(); t.rise(5, 18); t.drop(5, 18).chil(6); t.go(24).shrine(GIANT, -1, 10); const b = t.L.length; t.go(12); t.rise(5, 19); t.drop(6, 19); t.rise(5, 19); t.drop(5, 19); t.go(6).chil(14, { wave: 3.4, step: 5 }); t.taxis(b, 3, -10); t.go(8); t.town.push([a, t.L.length]); } lantern(t, 60, 0, 6);
      t.rise(8, 26, { turn: 80 }).chil(5); { const a = t.L.length; t.go(12).cp(); t.go(6); t.town.push([a, t.L.length]); } t.deco('keno', { side: -1 }); t.go(4); to(24.4, 34).chil(6); t.go(8);
      // the ferry
      t.deco('sign', { text: 'FERRY', side: -1 }); { const a = t.P.clone(), F = t.frame(), wy = Math.min(...t.L.filter(s => s.surf === BLUE).map(s => s.p.y)) - 1.3, y = wy + .5, rows = []; t.ride({ x: 0, y: 0, z: 92 }, { kind: 'ferry', sp: 17, hw: 5, hz: 6, far: 1 }); const fer = t.movers[t.movers.length - 1]; for (let k = 0; k < 10; k++) rows.push({ p: a.clone().addScaledVector(F.T, 5.5 + k * 10), R: F.R }); const D = a.clone().addScaledVector(F.T, 111); D.y -= .38; t.mover({ kind: 'dock', boxes: [{ o: new V3(), h: new V3(21, .35, 6.4) }, ...[-1, 1].map(s => ({ o: new V3(s * 14.2, 1, 6), h: new V3(6.8, .9, .25) })), ...[-1, 1].map(s => ({ o: new V3(s * 20.9, 1, .4), h: new V3(.2, .9, 6) }))], half: new V3(21, .35, 6.4), pos: D, quat: t.quatOf(F) }); t.shores = [{ p: a.clone().addScaledVector(F.T, 109.5), R: F.R.clone(), w: 18 }, { m: fer, R: F.R.clone() }]; t.salY = y; t.wy = wy; t.salmon(rows, { y, ferry: fer, span: 63, n: 7 }); for (let k = 0; k < 9; k++) t.items.push({ kind: k === 4 ? 'lantern' : 'chil', p: a.clone().addScaledVector(F.T, 10.5 + k * 10).addScaledVector(F.R, Math.sin(k * 1.1) * 7).setY(y + 3.6), chunk: t.chunk, got: false }); t.salmon(blue.map(s => ({ p: s.p, R: s.R })), { y, span: 40, n: 3 }); } t.go(16); t.rise(7, 20); t.go(6).cp();
      // and the long climb out the other side
      t.rise(28, 28, { turn: 120 }).chil(8, { step: 5 }); t.go(10); t.round(140, 15, 6); t.go(8).chil(4); lantern(t, 34, 0, 3); t.drop(12, 34); t.cork(48).chil(9, { step: 5 }); t.rise(18, 28, { turn: -100 }).chil(6, { step: 5 }); t.go(8).cp();
      // open tundra, and the caribou drive beside the road (after Simon Paneak's drawing of 1967)
      { const a = t.L.length, p = t.P.clone(), F = t.frame(), w0 = t.w; t.w = 13; t.go(10); while (t.P.distanceTo(p) < 225) { t.rise(2.4, 9).chil(4, { wave: 3, step: 5 }); t.go(5); t.drop(2.4, 9); t.go(5); } t.w = w0; const q = t.L.slice(a), l = Math.hypot(F.T.x, F.T.z), tx = F.T.x / l, tz = F.T.z / l; t.drive = { i0: a, i1: t.L.length, x: p.x, z: p.z, tx, tz, rx: -tz, rz: tx, len: t.P.distanceTo(p), y: Math.min(...q.map(s => s.p.y)) - 3.7 }; }
      t.go(8); t.drop(30, 46).chil(8); t.loop(9.5, { side: -1 }).chil(8, { off: 8, step: 6 }); t.immel(6.5, 1); t.bowl(b => b.drop(14, 32, { turn: -60, q: 1.8 }).chil(7, { step: 4, wave: 3 })); t.camel([10, 7], 30).chil(8); t.rise(16, 28); t.go(12); t.finish();
    },
  },
  {
    id: 'marble', name: 'Marble Run', zh: '弹珠', place: 'Three laps of a giant marble run', orbs: [], par: 105, theme: 'toy', run: 1,
    fact: 'A real marble run, built big enough to roll through. The splitter sends you the other way on every lap.',
    tip: 'Three laps. Stay out of the way of the marbles',
  },
];

// Other ways round, stage by stage: [after which checkpoint, what, which side]
export const ALTS = [
  [[1, 'wall', 1], [3, 'over', 1], [5, 'wall', -1]],
  [[2, 'wall', -1], [4, 'over', -1], [6, 'wall', 1]],
  [[1, 'grip', 1], [5, 'over', 1], [8, 'wall', -1]],
  [[2, 'grip', 1], [5, 'grip', -1], [7, 'over', 1]],
  [[1, 'wall', 1], [4, 'over', -1], [6, 'wall', -1]],
  [[3, 'wall', 1], [5, 'over', 1], [6, 'grip', -1]],
  [[1, 'wall', 1], [5, 'over', 1], [7, 'wall', -1], [4, 'wall', 1]],
];
ALTS.forEach((a, i) => { a.id = i; });
export const STREETS = [{ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 }, { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: -1, 7: 1, 8: 1 }, { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 }, { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 }, { 1: 1, 2: 1, 4: 1, 5: 2, 6: 1, 7: 1, 8: 1 }]; // checkpoint number: how long a street follows it, and which way it leans
// The same road for a race: nothing on it needs one certain colour, so nobody can be stuck. n = how many play on this one device; each gets a lift of their own.
// The gecko's version: the race road, with the chillies and lanterns still on it and no powers to worry about
export function babyStage(i) { if (STAGES[i].run) return buildRun({ baby: true }); const t = new Track(i + 11); t.race = true; t.streets = STREETS[i]; STAGES[i].make(t); routes(t, ALTS[i]); t.items = t.items.filter(q => q.kind !== 'orb'); dress(t, { seed: i + 3, gap: [46, 42, 40, 38, 36, 34, 38][i], lvl: [0, .2, .3, .35, .4, .5, .4][i] }); t.build(); return t; }
export function raceStage(i, n = 1, pl = 2, all = pl) { if (STAGES[i].run) return buildRun({ race: true, players: all }); const t = new Track(i + 11); t.race = true; t.streets = STREETS[i]; STAGES[i].make(t); t.smooth(); t.items = t.items.filter(q => q.kind === 'orb'); t.nochil = 1; t.toll(pl); routes(t, ALTS[i]); t.items = t.items.filter(q => q.kind === 'orb'); for (const m of [...t.movers]) if (m.home !== undefined && !m.far && n > 1) { m.own = 0; for (let k = 1; k < n; k++) t.mover({ ...m, own: k, pos: m.p0.clone(), quat: m.q0.clone(), vel: m.vel.clone() }); } dress(t, { seed: i + 3, gap: [46, 42, 40, 38, 36, 34, 38][i], lvl: [0, .2, .3, .35, .4, .5, .4][i] }); t.build(); return t; }
// the first stretch of the first stage is railed in on both sides, so the first bend teaches instead of punishing. Where a wall road leaves or comes back, only the far side is.
const _f = new V3();
// No stretch is longer than about 240 m without a checkpoint: extra ones go on plain, level road
export function closer(t, far = 240) { const M = t.lanes[0], end = M[M.length - 1].s - 60, ok = i => { for (let k = -5; k < 16; k++) { const q = M[i + k]; if (!q || q.air || q.stick || q.surf || q.ride || q.prof !== 'flat' || q.U.y < .955 || Math.abs(q.T.y) > .34 || q.w < 6) return false; } for (const m of t.movers) if (m.p0 && m.p0.distanceToSquared(M[i].p) < (m.r + 9) ** 2) return false; for (const l of t.launchers) if (l.p.distanceToSquared(M[i].p) < 300) return false; return true; };
  for (let g = 0; g < 40; g++) { const C = t.cps.filter(c => !c.lane).sort((a, b) => a.i - b.i); let done = true; for (let n = 0; n < C.length; n++) { const a = C[n].s, b = C[n + 1] ? C[n + 1].s : end; if (b - a < far || C[n].shut) continue; const mid = a + Math.min((b - a) / 2, far * .8); let best = -1, bd = 1e9; for (let i = C[n].i + 40; i < M.length - 60; i++) { const s = M[i].s; if (s < a + 70 || s > b - 60) continue; const d = Math.abs(s - mid); if (d < bd && ok(i)) { bd = d; best = i; } } if (best < 0) { C[n].shut = 1; continue; } const q = M[best]; t.cps.push({ lane: 0, i: best, s: q.s }); t.cps.sort((x, y) => x.i - y.i); t.decos.push({ kind: 'cp', p: q.p.clone(), T: q.T.clone(), R: q.R.clone(), U: q.U.clone(), h: Math.atan2(q.T.x, q.T.z), w: q.w, chunk: q.chunk }); done = false; break; } if (done) break; } }
function fence(t, from, end) { const M = t.lanes[0]; for (const s of M) if (!s.air && s.s >= from && s.s < end) { s.rail = true; s.high = 7; } /* he can come over the brow of a hill faster than the railing is high */
  for (const L of t.lanes.slice(1)) { let sd = 1; L.forEach((q, j) => { const m = M[q.mi]; if (!m || m.s >= end) return; const lat = _f.subVectors(q.p, m.p).dot(m.R), up = _f.dot(m.U); if (Math.abs(lat) > 1) sd = Math.sign(lat); m.rail = -sd; if (up < 3 && Math.abs(lat) - q.w / 2 < m.w / 2 + .6) { q.rail = sd; if (!j) for (let k = 1; k < 9; k++) if (M[q.mi - k]) M[q.mi - k].rail = -sd; } }); } }
export function buildStage(i, puff = false) { if (STAGES[i].run) return buildRun({ puff }); const t = new Track(i + 11, puff); t.streets = STREETS[i]; STAGES[i].make(t); routes(t, ALTS[i]); closer(t); if (i === 0) { fence(t, 0, 205); fence(t, 308, 392); } dress(t, { seed: i + 3, gap: [46, 42, 40, 38, 36, 34, 38][i], lvl: [0, .2, .3, .35, .4, .5, .4][i], intro: i === 0 }); t.build(); t.kickers(2); return t; }
// Only four powers fit at once. Work out which four the road wants first, and leave an orb wherever a swap is needed.
export function needsOf(t) { return t.hints.filter(h => h.color && h.lane === 0).map(h => [h.i, h.color, h.i1]).sort((a, b) => a[0] - b[0]); }
export function swapFor(set, needs, i, c) { if (set.includes(c)) return set; const s = [...set]; if (s.length < 4) { s.push(c); return s; } let w = 0, far = -1; s.forEach((q, k) => { const n = needs.find(h => h[2] >= i && h[1] === q); const d = n ? n[0] : 1e9 + (q === GREEN ? 0 : 1); if (d > far) { far = d; w = k; } }); s[w] = c; return s; }
export function knownAt(i) { const k = [GREEN]; for (let n = 0; n < i; n++) k.push(...STAGES[n].orbs); return k; }

// ---------- endless
export class Endless {
  constructor(seed, puff = false, set = [1, 2, 3, 4, 5, 6, 7], baby = false) {
    this.set = set; this.puff = puff;
    this.t = new Track(seed, puff); this.t.race = baby; this.baby = baby; this.r = rng(seed * 7 + 3); this.n = 0; this.last = ''; this.cp0 = false; const t = this.t; t.P.set(0, 90, 0); t.w = 12; t.start(); t.go(6).cp(); t.go(50).chil(10, { wave: 2 }); t.build();
  }
  pick(a) { return a[Math.floor(this.r() * a.length)]; }
  next() {
    const t = this.t, r = this.r, n = ++this.n; t.chunk = n; const from = t.L.length; const hd = t.h / (Math.PI / 180), side = hd > 25 ? 1 : hd < -25 ? -1 : r() < .5 ? 1 : -1, lvl = Math.min(1, n / 40), alt = t.P.y; const sl = alt > 120 ? -8 : alt < 60 ? 7 : (r() * 12 - 7);
    const turn = () => side * (40 + r() * 50);
    const P = {
      hills: () => { t.camel([8 + r() * 6, 6 + r() * 3], 26 + r() * 6).chil(10, { step: 5 }); if (r() < lvl) this.junk(10); },
      dip: () => { t.drop(12 + r() * 8, 36, { turn: turn() }).chil(6); t.rise(8 + r() * 6, 28, { turn: -turn() }).chil(5); },
      climb: () => { t.rise(16 + r() * 10, 28, { turn: turn() }).chil(7, { step: 5 }); t.go(6); },
      loop: () => { if (alt < 85) t.rise(20, 30); t.go(4); t.drop(24, 44).chil(6); t.loop(8 + r(), { side }).chil(6, { off: 8, step: 6 }); t.rise(7, 26); },
      immel: () => { if (alt < 85) t.rise(20, 30); t.go(4); t.drop(25, 46).chil(6); t.go(6); t.immel(6 + r() * .6, side); t.drop(8, 30, { turn: -turn() }); t.rise(5, 22); },
      cork: () => { t.drop(10, 34); t.cork(48, { dir: side }).chil(9, { step: 5 }); t.rise(8, 26); },
      jump: () => { t.drop(8, 28); t.rise(5, 22); t.go(4); t.jump(9 + 3 * lvl, -2); t.go(16).chil(5); },
      launch: () => { t.launch(44, alt < 95 ? 26 : 12, 2); t.go(18).chil(5); },
      mahjong: () => { t.go(12); t.mahjong(6, { trig: 36 }); t.go(18).chil(4); },
      swing: () => { t.rise(6, 24); t.go(24).swing(12).chil(6, { wave: 2 }); t.drop(8, 28); },
      hook: () => { if (r() < .5) t.zig(1 + Math.floor(r() * 2.9), 32 + r() * 8, 3); else { t.round(80 + r() * 50, 14, 2); } t.go(16).chil(5); },
      helix: () => { t.drop(6, 26); const f = b => b.turn(side * 330, 23, { slope: -9, hold: 1, bank: 8 }).chil(16, { step: 7, wave: 2.6 }); if (r() < .5) t.bowl(f); else f(t); t.go(10); },
      pipe: () => { const o = { prof: 'pipe', rail: false, w: 14, q: 1.6 }; t.go(6, o); t.drop(14, 28, { ...o, turn: turn() }).chil(6, { wave: 3.5, step: 4 }); t.rise(7, 24, { ...o, turn: -turn() }); t.go(6, o); t.go(8); },
      taxis: () => { const a = t.L.length; t.go(10); t.camel([5], 20); t.camel([5], 20); t.go(10).chil(10, { step: 5, wave: 3 }); t.taxis(a, 2 + Math.round(2 * lvl), -9); },
      // things that need the power of the act
      soup: () => this.hill(RED), river: () => this.hill(BLUE), fog: () => this.hill(INDIGO), glass: () => this.hill(VIOLET),
      float: () => { t.float(this.puff ? 40 : 24 + 8 * lvl, 2); t.go(20).chil(6); },
      rail: () => { t.railway(0, b => { b.rise(7, 28); b.drop(10, 32, { turn: side * 30 }); b.go(8); }).chil(9, { up: 1.2, step: 4 }); t.go(16); },
      wall: () => { t.wall(34, r() < .3 ? 180 : 90, side).chil(9, { off: 18, step: 4 }); t.go(14); },
      brick: () => { t.rise(6, 24); t.go(14).brick(3); t.drop(9, 32); t.go(6).chil(3); },
    };
    // The run is a string of acts. Each act has one power, handed over once, and a few places to use it with plain coaster in between.
    const ACT = { [METAL]: ['brick'], [INDIGO]: ['fog', 'float'], [RED]: ['soup'], [ORANGE]: ['rail', 'wall'], [BLUE]: ['river'], [VIOLET]: ['glass'], [GIANT]: ['taxis'] }, plain = ['hills', 'dip', 'cork', 'jump', 'pipe', 'pipe', 'helix', 'climb', 'hook', 'loop', 'immel', 'swing', 'launch', 'mahjong'];
    if (n === 4 || (n > 4 && this.left <= 0)) { this.act = this.pick([METAL, INDIGO, RED, ORANGE, BLUE, VIOLET, GIANT].filter(c => c !== this.act)); if (n === 4) this.act = METAL; this.left = 6; }
    let k; if (this.act && this.left % 2 === 0 && this.left > 0) k = this.pick(ACT[this.act]); else { let g = 0; do k = n < 3 ? plain[n - 1] : this.pick(plain); while (g++ < 20 && (k === this.last || ((k === 'helix' || k === 'pipe' || k === 'dip') && alt < 72) || ((k === 'climb' || k === 'launch') && alt > 120))); }
    this.last = k; t.go(8 + (1 - lvl) * 8); if (alt < 62) t.rise(18, 28, { turn: turn() });
    if (this.act && this.left % 2 === 0 && this.left > 0) { t.go(24).shrine(this.act, side, 9); } if (this.act) this.left--;
    if (n % 9 === 0) t.item('rainbow', 4, 0, 2); if (n % 5 === 0) lantern(t, 5, r() * 5 - 2.5, 1.4); P[k](); if (n % 6 === 0) t.deco('sign', { text: this.pick(['火锅', '小面', '茶馆', '重庆', '麻将', '串串', '夜市']), side: r() < .5 ? 1 : -1, col: this.pick(['#ff5a3c', '#ffd23e', '#63ffb1', '#57c8ff', '#c78bff']) });
    if (n % 7 === 0) t.deco('arch'); if (n > 1) dress(t, { seed: n + Math.floor(r() * 1e4), from, tail: 9, gap: 42 - 10 * lvl, lvl: lvl * .9 }); if (this.baby) t.items = t.items.filter(q => q.kind !== 'orb'); t.build(); return k;
  }
  hill(c) { if (this.baby && c !== BLUE) c = 0; const t = this.t, o = { surf: this.puff && c !== BLUE ? 0 : c, rail: false, w: c === BLUE ? 15 : 12 }, a = t.L.length; t.rise(6, 24, o); t.drop(9, 28, o); t.rise(4, 20, o); t.chil(9, { wave: 2.4, step: 5 }); t.need(c, a - 40, t.L.length, a); t.go(14); }
  junk(back) { const r = this.r, l = this.pick([-3, 0, 3]); this.t.crate(back, l); if (r() < .5) this.t.crate(back, l > 0 ? l - 2.2 : l + 2.2); }
}
