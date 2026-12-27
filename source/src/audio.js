// The effects are recordings (see sfxpack.mjs). The roll of the ball is made on the spot, so it can follow the speed. The tunes are slow lo-fi loops (lofi.py), decoded once.
import road from './music/road.mp3'; import night from './music/night.mp3'; import bowl from './music/bowl.mp3'; import tea from './music/tea.mp3';
import dawson from './music/dawson.mp3'; import train from './music/train.mp3'; import stairs from './music/stairs.mp3'; import fog from './music/fog.mp3'; import neon from './music/neon.mp3'; import marble from './music/marble.mp3'; import win from './music/win.mp3';
// the sound of each place (ambpack.sh), by theme
import am1 from './music/amb-mist.mp3'; import am2 from './music/amb-gold.mp3'; import am3 from './music/amb-green.mp3'; import am4 from './music/amb-dusk.mp3'; import am5 from './music/amb-dawn.mp3'; import am6 from './music/amb-neon.mp3'; import am7 from './music/amb-gorge.mp3'; import am8 from './music/amb-klondike.mp3'; import am9 from './music/amb-deep.mp3'; import am10 from './music/amb-snow.mp3'; import am11 from './music/amb-toy.mp3';
const AMB = { mist: am1, gold: am2, green: am3, dusk: am4, dawn: am5, neon: am6, gorge: am7, klondike: am8, deep: am9, snow: am10, toy: am11 };
const TUNE = { fog: [fog, 80.0], neon: [neon, 82.2857], marble: [marble, 71.6418], dawson: [dawson, 73.8462], bowl: [bowl, 64.8649], road: [road, 84.7059], tea: [tea, 75.0], night: [night, 77.4194], train: [train, 80.0], stairs: [stairs, 72.7273], win: [win, 30.4762] }, buf = {}; let cur = null, curK = null;
let ac, master, fx, lvM = 1, lvS = 1, mus, roll, rg, rf, timer, step = 0, next = 0, song = null, nb;
const PENT = [0, 2, 4, 7, 9]; const N = (root, d) => root * 2 ** ((Math.floor(d / 5) * 12 + PENT[((d % 5) + 5) % 5]) / 12);
export function initAudio() {
  if (ac) { ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; }
  master = ac.createGain(); master.gain.value = .8; const cp = ac.createDynamicsCompressor(); master.connect(cp).connect(ac.destination); mus = ac.createGain(); mus.gain.value = .34 * lvM; mus.connect(master); fx = ac.createGain(); fx.gain.value = lvS; fx.connect(master); samples();
  nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { d[i] = Math.random() * 2 - 1; }
  roll = ac.createBufferSource(); roll.buffer = nb; roll.loop = true; rf = ac.createBiquadFilter(); rf.type = 'bandpass'; rf.Q.value = .8; rg = ac.createGain(); rg.gain.value = 0; roll.connect(rf).connect(rg).connect(fx); roll.start(); if (airK) ambience(airK);
  document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend(); else ac.resume(); }); if (song) music(song);
}
// music and sounds have a slider each, 0 to 1
export function volume(m, s) { lvM = m * m; lvS = s * s; if (ac) { mus.gain.setTargetAtTime(.34 * lvM, ac.currentTime, .03); fx.gain.setTargetAtTime(lvS, ac.currentTime, .03); } }
function tone(f, t, len, type = 'triangle', vol = .2, to, dest = master) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(dest); o.start(t); o.stop(t + len + .02); }
function noise(t, len, freq, vol, dest = master, type = 'highpass') { const s = ac.createBufferSource(); s.buffer = nb; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(g).connect(dest); s.start(t, Math.random() * .5, len + .05); }
let chain = 0, chT = 0;
// ---------- recorded sounds (sfx-data.js). Decoded as soon as there is somewhere to play them.
import SD from './sfx-data.js';
const smp = {}, turn = {}, SET = { thud: ['thud', 'thud2', 'thud3'], tile: ['tile', 'tile2', 'tile3'], clang: ['clang', 'clang2', 'clang3'], plank: ['plank', 'plank2'], flick: ['flick', 'flick2'], soft: ['soft', 'soft2'] };
import { late } from './late.js';
function samples() { if (!SD.chil) { const p = late(); if (p) p.then(() => SD.chil && samples()); return; } for (const k in SD) { const s = atob(SD[k]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); ac.decodeAudioData(u.buffer, b => { const c = b.getChannelData(0); let i = 0; while (i < c.length && Math.abs(c[i]) < .015) i++; b.lead = Math.max(0, i / b.sampleRate - .003); smp[k] = b; } /* mp3 puts a breath of silence in front; skip it, so a hit sounds when it hits */, () => { }); } }
// v = loudness, r = speed and pitch, d = seconds from now. The same sound is never quite the same twice.
function play(k, v = 1, r = 1, d = 0, exact) { if (SET[k]) { const S = SET[k]; k = S[turn[k] = ((turn[k] || 0) + 1 + (Math.random() * (S.length - 1) | 0)) % S.length]; } const b = smp[k]; if (!b) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = exact ? r : r * (.96 + Math.random() * .08); g.gain.value = v; s.connect(g).connect(fx); s.start(ac.currentTime + d, b.lead); return s; }
const STEP = [0, 2, 4, 7, 9]; const last = {}, GAP = { thud: .05, tile: .04, clang: .06, smash: .06, flick: .05 };
export function sfx(k, v = 1) {
  if (!ac || !lvS) return; const t = ac.currentTime; if (GAP[k]) { if (t - (last[k] || -1) < GAP[k]) return; last[k] = t; }
  if (k === 'chil') { chain = t - chT < .6 ? chain + 1 : 0; chT = t; const n = chain % 11; play('chil', .5, 2 ** ((Math.floor(n / 5) * 12 + STEP[n % 5]) / 12 - .25), 0, 1); }
  else if (k === 'lantern') play('lantern', .8, 1, 0, 1); else if (k === 'color') play('color', .6, 2 ** (((v || 0) % 8) / 12), 0, 1);
  else if (k === 'jump') play('jump', .4); else if (k === 'mega') { play('mega', .6); play('air', .35); } else if (k === 'boing') play('boing', .6);
  else if (k === 'dash' || k === 'boost') play('air', .55, k === 'boost' ? .85 : 1.1); else if (k === 'float') play('gust', .35, .9); else if (k === 'bub') play('bub', .6); else if (k === 'blink') play('blink', .5); else if (k === 'tongue') play('tongue', .5);
  else if (k === 'howl') { play('howl', .5 * v, 1); play('howl', .3 * v, 1.16, .9); } else if (k === 'slap') { play('slap', .8); play('splash', .4, 1, .05); } else if (k === 'flap') for (let i = 0; i < 4; i++) play('flap', .3 * (1 - i / 5), 1.2, i * .12);
  else if (k === 'pop') play('pop', .7, .85); else if (k === 'deflate') play('hiss', .4, 1.5); else if (k === 'flick') play('flick', .3 * v, 1.1 + v * .15); else if (k === 'flop') play('soft', .6, .9);
  else if (k === 'drum') play('drum', .75, 1);
  else if (k === 'thud') { play('thud', Math.min(.9, .18 + v * .022), v > 30 ? .8 : 1.05); if (v > 28) play('slam', .5, .85); } else if (k === 'tile') play('tile', .5);
  else if (k === 'clang') play('clang', .5); else if (k === 'bump') play('bell', .5, 1.2); else if (k === 'smash') { play('plank', .7, .9); play('boom', .5); play('glass', .3, .9, .03); } else if (k === 'launch') { play('boom', .5, 1.1); play('gust', .5, 1.15); }
  else if (k === 'bad') play('bad', .35, .9); else if (k === 'fall') play('fall', .6, .8); else if (k === 'splash') play('splash', .8); else if (k === 'cp') play('ding', .5, 1, 0, 1); else if (k === 'ui') play('ui', .35); else if (k === 'chute') { play('flap', .7, .7); play('pop', .5, .6); }
  else if (k === 'rainbow') play('magic', .6, 1.1, 0, 1); else if (k === 'goal') { play('win', .7, 1, 0, 1); play('clap', .45, 1, .5); }
}
export function rolling(sp, gnd, surf) { if (!ac) return; const t = ac.currentTime; rg.gain.setTargetAtTime(gnd ? Math.min(.11, sp * .0032) : 0, t, .05); rf.frequency.setTargetAtTime((surf === 5 ? 380 : 170) + sp * 14, t, .06); }
function decode(k) { return buf[k] ||= (async () => { let b; const u = TUNE[k][0]; if (u.length < 200) { const r = await fetch(u); if (!r.ok) throw 0; b = await r.arrayBuffer(); } /* on the web each tune is a file of its own, fetched when it is first wanted */ else { const s = atob(u), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); b = a.buffer; } return new Promise((ok, no) => ac.decodeAudioData(b, ok, no)); })().catch(e => { delete buf[k]; throw e; }); }
function hush(t = .5) { if (!cur) return; const { s, g } = cur, n = ac.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, t / 3); s.stop(n + t * 1.6); cur = null; curK = null; }
function tune(k) { if (k === curK && cur) return; hush(); curK = k; decode(k).then(b => { if (curK !== k || cur) return; song = null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .25; s.loopEnd = .25 + TUNE[k][1]; g.gain.value = 0; g.gain.setTargetAtTime(1, ac.currentTime, k === 'win' ? .02 : .5); s.connect(g).connect(mus); s.start(0, .25 + (ac.outputLatency ? 0 : .01)); if (k !== 'win') decode('win').catch(() => { }); cur = { s, g }; }).catch(() => { curK = null; }); }
export const playing = () => cur ? curK : null;
let turnT = 0, air = null, airK = null; const airBuf = {};
// the background sound of a place, under the music. It goes with the sounds slider. ambience(null) stops it
export function ambience(k) {
  airK = AMB[k] ? k : null; if (!ac) return; if (air && air.k === airK) return;
  if (air) { const { s, g } = air; g.gain.setTargetAtTime(0, ac.currentTime, .2); s.stop(ac.currentTime + 1); air = null; } if (!airK) return;
  const want = airK; (airBuf[want] ||= (async () => { let b; const u = AMB[want]; if (u.length < 200) { const r = await fetch(u); if (!r.ok) throw 0; b = await r.arrayBuffer(); } else { const t = atob(u), a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); b = a.buffer; } return new Promise((ok, no) => ac.decodeAudioData(b, ok, no)); })()).then(b => { if (airK !== want || (air && air.k === want)) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .25; s.loopEnd = 24.25; g.gain.value = 0; g.gain.setTargetAtTime(.55, ac.currentTime, .6); s.connect(g).connect(fx); s.start(0, .25); air = { s, g, k: want }; }).catch(() => { delete airBuf[want]; });
}
// then: what to play after two rounds of this one, for a road that never ends
export function music(s, then) { clearInterval(turnT); if (then) turnT = setInterval(() => { if (ac && ac.state === 'running' && !document.hidden) { const n = then(); if (n) tuneIn(n); } }, 112000); tuneIn(s); }
function tuneIn(s) { song = s; if (!ac) return; if (s && s.k) tune(s.k); else { hush(); song = null; } }
