// The effects are recordings (see sfxpack.py). The tunes are slow lo-fi loops of folk songs on recorded instruments (tunes.py), decoded once.
import road from './music/road.mp3'; import night from './music/night.mp3'; import bowl from './music/bowl.mp3'; import tea from './music/tea.mp3';
import girl from './music/girl.mp3'; import dawson from './music/dawson.mp3'; import train from './music/train.mp3'; import stairs from './music/stairs.mp3'; import fog from './music/fog.mp3'; import neon from './music/neon.mp3'; import marble from './music/marble.mp3'; import win from './music/win.mp3'; import jig from './music/jig.mp3';
// the sound of each place (ambpack.sh), by theme
import am1 from './music/amb-mist.mp3'; import am2 from './music/amb-gold.mp3'; import am3 from './music/amb-green.mp3'; import am4 from './music/amb-dusk.mp3'; import am5 from './music/amb-dawn.mp3'; import am6 from './music/amb-neon.mp3'; import am7 from './music/amb-gorge.mp3'; import am8 from './music/amb-klondike.mp3'; import am9 from './music/amb-deep.mp3'; import am10 from './music/amb-snow.mp3'; import am11 from './music/amb-toy.mp3';
const AMB = { mist: am1, gold: am2, green: am3, dusk: am4, dawn: am5, neon: am6, gorge: am7, klondike: am8, deep: am9, snow: am10, toy: am11 };
import mroller from './music/m-roller.mp3'; import meighties from './music/m-eighties.mp3'; import mhorizon from './music/m-horizon.mp3'; 
const TUNE = { mroller: [mroller, 144.310], meighties: [meighties, 175.997], mhorizon: [mhorizon, 171.399], tea: [tea, 94.5455], road: [road, 120], night: [night, 85.1613], train: [train, 97.2973], stairs: [stairs, 130.5882], fog: [fog, 107.5862], neon: [neon, 96], marble: [marble, 126.8571], dawson: [dawson, 126.8571], bowl: [bowl, 92.3077], win: [win, 18.9474], jig: [jig, 95], girl: [girl, 64.8515] }, buf = {}; let cur = null, curK = null;
let ac, master, fx, lvM = 1, lvS = 1, mus, song = null;
export function initAudio() {
  if (ac) { ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; }
  master = ac.createGain(); master.gain.value = .8; const cp = ac.createDynamicsCompressor(); master.connect(cp).connect(ac.destination); mus = ac.createGain(); mus.gain.value = .34 * lvM; mus.connect(master); fx = ac.createGain(); fx.gain.value = lvS; fx.connect(master); samples();
  if (airK) ambience(airK);
  document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend(); else ac.resume(); }); if (song) music(song);
}
// music and sounds have a slider each, 0 to 1
export function volume(m, s) { lvM = m * m; lvS = s * s; if (ac) { mus.gain.setTargetAtTime(.34 * lvM, ac.currentTime, .03); fx.gain.setTargetAtTime(lvS, ac.currentTime, .03); } }
// ---------- recorded sounds (sfx-data.js, packed by sfxpack.py). Decoded as soon as there is somewhere to play them. Nothing here is a beep or a chime: cloth, wood, metal, paper, leaves, water, hands
import SD from './sfx-data.js';
import { late } from './late.js';
const smp = {}, BANK = {}, bag = {}, prev = {}, R = (a, b) => a + Math.random() * (b - a);
function samples() { if (!SD.roll) { const p = late(); if (p) p.then(() => SD.roll && samples()); return; } for (const k in SD) { const s = atob(SD[k]), u = new Uint8Array(s.length), n = k.replace(/\d+$/, ''); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); ac.decodeAudioData(u.buffer, b => { const c = b.getChannelData(0); let i = 0; while (i < c.length && Math.abs(c[i]) < .015) i++; b.lead = Math.max(0, i / b.sampleRate - .003); /* mp3 puts a breath of silence in front; skip it, so a hit sounds when it hits */ smp[k] = b; if (k === n) { if (k === 'roll' || k === 'grind') loop(k, b); } else (BANK[n] ||= []).push(k); }, () => { }); } }
// the takes of a sound are dealt like cards: all of them once before any comes back, and never the same one twice running
function deal(n) { const B = BANK[n]; if (!B) return null; let g = bag[n]; if (!g || !g.length) { g = bag[n] = [...B]; for (let i = g.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [g[i], g[j]] = [g[j], g[i]]; } if (g.length > 1 && g[g.length - 1] === prev[n]) g.unshift(g.pop()); } return prev[n] = g.pop(); }
let voices = 0;
// n = which sound, v = loudness, r = speed and pitch, d = seconds from now. Each time a little higher or lower, duller or brighter, louder or softer, and more to one side
function play(n, v = 1, r = 1, d = 0) {
  if (voices > 14) return; const b = smp[deal(n)]; if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(), t = ac.currentTime + d; s.buffer = b; s.playbackRate.value = r * 2 ** R(-.17, .17); g.gain.value = v * R(.8, 1.1); f.type = 'lowpass'; f.frequency.value = R(5500, 15000); s.connect(f).connect(g); if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = R(-.22, .22); g.connect(p).connect(fx); } else g.connect(fx); voices++; s.onended = () => { voices--; }; s.start(t, b.lead); return s;
}
// what each thing sounds like: layers of [sound, loudness, pitch, delay]. GAP = the shortest time before it may sound again
const KIT = {
  hoof: [['step', .3, .62], ['soft', .3, .7]],
  chil: [['snap', .5, 1.05], ['leaf', .16, 1.1]], nugget: [['coin', .4], ['tap', .15]], lantern: [['latch', .3, .9], ['cloth', .4], ['shake', .16, .9, .05]], color: [['air', .26, 1.25], ['cloth', .5, .9], ['soft', .4]],
  jump: [['step', .45, .9], ['cloth', .24, 1.25]], mega: [['punch', .5, .8], ['air', .5, .9]], boing: [['skin', .3, .75], ['punch', .4, .75], ['cloth', .25]], dash: [['air', .4, 1.1]], boost: [['air', .48, .85], ['leaf', .12]], air: [['air', .34, .95]], float: [['gust', .28, .85]],
  bub: [['bub', .5]], blink: [['air', .22, 1.5], ['cloth', .45, 1.2]], tongue: [['whip', .3], ['wet', .3, 1.2]], howl: [['howl', .5], ['howl', .3, 1.1, .9]], slap: [['slap', .7], ['splash', .4, 1, .05]], flap: [['flap', .3, 1.2], ['flap', .24, 1.2, .13], ['flap', .17, 1.15, .27]],
  pop: [['skin', .3, 1.2], ['step', .4, 1.3]], deflate: [['hiss', .22, 1.2], ['skin', .2, .8]], flick: [['swish', .13]], flop: [['soft', .55, .9], ['cloth', .2]], drum: [['drum', .6]], tile: [['plate', .36]], clang: [['clang', .34, .9], ['tin', .3]], bump: [['punch', .45], ['soft', .4]],
  smash: [['plank', .6, .85], ['crack', .5, .9], ['slam', .4], ['glass', .16, .9, .04]], launch: [['slam', .3, .85], ['gust', .42, 1.1]], wham: [['punch', .8, .8], ['slam', .55, .8], ['rock', .4, .8, .03]], bad: [['tin', .4, .7], ['soft', .5, .8]], fall: [['gust', .5, .75]], splash: [['splash', .7]],
  cp: [['cloth', .45, 1.1], ['latch', .2], ['block', .25, 1.1, .03]], ui: [['tap', .24]], chute: [['cloth', .7, .7], ['flap', .6, .7, .06]], rainbow: [['air', .45, .8], ['shake', .24], ['shake', .16, 1, .16]], goal: [['punch', .4, .8], ['crowd', .5]], cheer: [['clap', .34]],
  // on the board
  ollie: [['wood', .55, 1.15], ['step', .5, 1.1], ['swish', .1]], landed: [['plank', .42, 1.1], ['wood', .34, .9, .035], ['step', .4, .8, .06]], flip: [['swish', .16, 1.15], ['wood', .1, 1.4]], push: [['step', .5, .85], ['swish', .12, .6]], grindon: [['metal', .16, .8], ['tin', .4, .8], ['wood', .25]] };
const GAP = { hoof: .05, chil: .06, thud: .07, tile: .05, clang: .09, smash: .12, flick: .11, cp: .15, launch: .15, goal: .8, cheer: .8, pop: .06, flop: .09, bad: .2, air: .12, boost: .2, ui: .04, wham: .15 }, last = {}, tired = {};
export function sfx(k, v = 1) {
  if (!ac || !lvS) return; const t = ac.currentTime, gone = t - (last[k] ?? -9); if (gone < (GAP[k] || .03)) return; last[k] = t;
  // the same thing over and over sinks into the background, and comes back up after a rest
  const n = tired[k] = (tired[k] || 0) * Math.exp(-gone / 1.3) + 1, q = k === 'drum' ? 1 : Math.max(.32, .84 ** (n - 1));
  if (k === 'thud') { const h = Math.min(1, .2 + v * .022) * q; play(v > 14 ? 'punch' : 'thud', h * .7, v > 30 ? .8 : 1); play('soft', h * .5); if (v > 28) play('slam', .5 * q, .85); return; }
  const m = k === 'flick' ? .6 + v * .5 : k === 'hoof' ? v : 1, L = KIT[k]; if (!L) return; for (const [s, w, r = 1, d = 0] of L) { if (n > 2.5 && w < .2 && Math.random() < .5) continue; play(s, w * m * q, r, d * R(.8, 1.3)); }
}
// ---------- what goes on for as long as it lasts: the roll and the grind, both loops of recordings that follow the speed
const LOOP = {}; function loop(k, b) { if (LOOP[k]) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .27; s.loopEnd = b.duration - .27; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0; s.connect(f).connect(g).connect(fx); s.start(0, .3 + Math.random() * 2); LOOP[k] = { s, f, g }; }
let far = 0, seam = 4, rollT = 0, drift = 1, driftT = 0;
// surf: the road he is on, or 'board' for wheels
export function rolling(sp, gnd, surf) {
  if (!ac) return; const L = LOOP.roll, t = ac.currentTime, dt = Math.min(.1, t - rollT), wheels = surf === 'board'; rollT = t; if (!L) return; if (t > driftT) { drift = R(.82, 1.12); driftT = t + R(.4, 1.4); }
  L.g.gain.setTargetAtTime(0, t, .05); /* no loop under the rolling: however quiet, it is heard as wind. Bumps, landings and the clack of the wheels say enough */
  // two axles over a joint in the concrete: clack-clack, at no set distance
  if (wheels && gnd && sp > 3) { far += sp * dt; if (far > seam) { far = 0; seam = R(5, 15); const w = Math.min(.17, .05 + sp * .004); play('wood', w, R(.7, .95)); play('wood', w * .8, R(.7, .95), Math.min(.12, 1.6 / sp)); } }
}
export function grinding(on, sp = 0, wood) { if (!ac || !LOOP.grind) return; const { s, f, g } = LOOP.grind, t = ac.currentTime; g.gain.setTargetAtTime(on ? .2 * drift : 0, t, on ? .03 : .05); f.frequency.setTargetAtTime((wood ? 1500 : 3200) + sp * 90 * drift, t, .1); s.playbackRate.setTargetAtTime((wood ? .6 : .8) + sp * .009 * drift, t, .1); }
function decode(k) { return buf[k] ||= (async () => { let b; const u = TUNE[k][0]; if (u.length < 200) { const r = await fetch(u); if (!r.ok) throw 0; b = await r.arrayBuffer(); } /* on the web each tune is a file of its own, fetched when it is first wanted */ else { const s = atob(u), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); b = a.buffer; } return new Promise((ok, no) => ac.decodeAudioData(b, ok, no)); })().catch(e => { delete buf[k]; throw e; }); }
function hush(t = .5) { if (!cur) return; const { s, g } = cur, n = ac.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, t / 3); s.stop(n + t * 1.6); cur = null; curK = null; }
function tune(k) { if (k === curK && cur) return; hush(); curK = k; decode(k).then(b => { if (curK !== k || cur) return; song = null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .25; s.loopEnd = .25 + TUNE[k][1]; g.gain.value = 0; g.gain.setTargetAtTime(1, ac.currentTime, k === 'win' ? .02 : .5); s.connect(g).connect(mus); s.start(0, .25 + (ac.outputLatency ? 0 : .01)); if (k !== 'win') decode('win').catch(() => { }); cur = { s, g }; }).catch(() => { curK = null; }); }
export const playing = () => cur ? curK : null;
// every tune, its song and the place it belongs to
export const TUNES = [['tea', 'Jasmine Flower', 'Title screen'], ['road', 'The Carrying Pole', 'Rooftops'], ['night', 'Embroidering a Purse', 'Lantern Night'], ['train', 'Mountains Facing Mountains', 'Loop Line'], ['stairs', 'Yangtze Boatmen', 'Hillside'], ['fog', 'When Will the Locust Tree Bloom', 'Above the Fog'], ['neon', 'Gathering Flowers', 'Night Shift'], ['dawson', 'Clementine', 'Dawson City'], ['girl', 'The Girl I Left Behind Me', 'Dawson and Yukon Winter'], ['jig', 'Red River Jig', 'Extra'], ['marble', 'Yellow Flower Grass', 'Marble Run'], ['bowl', 'Wedding Song', 'Spin Battle'], ['mroller', 'Roller Fever', 'Disco, Endless'], ['meighties', 'Back in the 80s', 'Synthwave, Endless'], ['mhorizon', 'Horizon Ending', 'R&B, Endless'], ['win', 'The Sun Comes Out', 'Winning']];
// one tune picked in the settings plays everywhere. track(null) gives every place its own again
let own = null, due = null; export const tuneKey = k => TUNES.some(t => t[0] === k) ? k : null;
export function track(k) { own = tuneKey(k); if (own) tuneIn({ k: own }); else if (due) tuneIn(due); }
let turnT = 0, air = null, airK = null, airOn = true; const airBuf = {};
// the background sound of a place, under the music. It goes with the sounds slider. ambience(null) stops it
let airWas = null; export function background(on) { if (airOn === on) return; airOn = on; ambience(airWas); } // the switch in Settings
export function ambience(k) {
  airWas = k; airK = airOn && AMB[k] ? k : null; if (!ac) return; if (air && air.k === airK) return;
  if (air) { const { s, g } = air; g.gain.setTargetAtTime(0, ac.currentTime, .2); s.stop(ac.currentTime + 1); air = null; } if (!airK) return;
  const want = airK; (airBuf[want] ||= (async () => { let b; const u = AMB[want]; if (u.length < 200) { const r = await fetch(u); if (!r.ok) throw 0; b = await r.arrayBuffer(); } else { const t = atob(u), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); b = a.buffer; } return new Promise((ok, no) => ac.decodeAudioData(b, ok, no)); })()).then(b => { if (airK !== want || (air && air.k === want)) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .25; s.loopEnd = 24.25; g.gain.value = 0; g.gain.setTargetAtTime(.55, ac.currentTime, .6); s.connect(g).connect(fx); s.start(0, .25); air = { s, g, k: want }; }).catch(() => { delete airBuf[want]; });
}
// then: what to play after two rounds of this one, for a road that never ends
export function music(s, then, here) { clearInterval(turnT); if (!here) due = s; if (own && !here) { tuneIn({ k: own }); return; } if (then) turnT = setInterval(() => { if (ac && ac.state === 'running' && !document.hidden) { const n = then(); if (n && !own) { due = n; tuneIn(n); } } }, 112000); tuneIn(s); }
function tuneIn(s) { song = s; if (!ac) return; if (s && s.k) tune(s.k); else { hush(); song = null; } }
