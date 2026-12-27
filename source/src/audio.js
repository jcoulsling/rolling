// The effects are recordings (see sfxpack.mjs). The roll of the ball is made on the spot, so it can follow the speed. The four tunes are short loops, decoded once; until a tune is ready the built-in band plays.
import road from './music/road.mp3'; import night from './music/night.mp3'; import bowl from './music/bowl.mp3'; import tea from './music/tea.mp3';
import dawson from './music/dawson.mp3'; import train from './music/train.mp3'; import stairs from './music/stairs.mp3'; import fog from './music/fog.mp3'; import neon from './music/neon.mp3'; import marble from './music/marble.mp3';
const TUNE = { dawson: [dawson, 62.6087], train: [train, 55.3846], stairs: [stairs, 54.3396], fog: [fog, 52.1739], neon: [neon, 57.3134], marble: [marble, 51.8919], road: [road, 56.4706], night: [night, 56.9492], bowl: [bowl, 38.4], tea: [tea, 45.7143] }, buf = {}; let cur = null, curK = null;
let ac, master, fx, lvM = 1, lvS = 1, mus, roll, rg, rf, timer, step = 0, next = 0, song = null, nb;
const PENT = [0, 2, 4, 7, 9]; const N = (root, d) => root * 2 ** ((Math.floor(d / 5) * 12 + PENT[((d % 5) + 5) % 5]) / 12);
export function initAudio() {
  if (ac) { ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; }
  master = ac.createGain(); master.gain.value = .8; const cp = ac.createDynamicsCompressor(); master.connect(cp).connect(ac.destination); mus = ac.createGain(); mus.gain.value = .34 * lvM; mus.connect(master); fx = ac.createGain(); fx.gain.value = lvS; fx.connect(master); samples();
  nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { d[i] = Math.random() * 2 - 1; }
  roll = ac.createBufferSource(); roll.buffer = nb; roll.loop = true; rf = ac.createBiquadFilter(); rf.type = 'bandpass'; rf.Q.value = .8; rg = ac.createGain(); rg.gain.value = 0; roll.connect(rf).connect(rg).connect(fx); roll.start();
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
function samples() { for (const k in SD) { const s = atob(SD[k]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); ac.decodeAudioData(u.buffer, b => { const c = b.getChannelData(0); let i = 0; while (i < c.length && Math.abs(c[i]) < .015) i++; b.lead = Math.max(0, i / b.sampleRate - .003); smp[k] = b; } /* mp3 puts a breath of silence in front; skip it, so a hit sounds when it hits */, () => { }); } }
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
  else if (k === 'thud') { play('thud', Math.min(.9, .18 + v * .022), v > 30 ? .8 : 1.05); if (v > 28) play('slam', .5, .85); } else if (k === 'tile') play('tile', .5);
  else if (k === 'clang') play('clang', .5); else if (k === 'bump') play('bell', .5, 1.2); else if (k === 'smash') { play('plank', .7, .9); play('boom', .5); play('glass', .3, .9, .03); } else if (k === 'launch') { play('boom', .5, 1.1); play('gust', .5, 1.15); }
  else if (k === 'bad') play('bad', .35, .9); else if (k === 'fall') play('fall', .6, .8); else if (k === 'splash') play('splash', .8); else if (k === 'cp') play('ding', .5, 1, 0, 1); else if (k === 'ui') play('ui', .35); else if (k === 'chute') { play('flap', .7, .7); play('pop', .5, .6); }
  else if (k === 'rainbow') play('magic', .6, 1.1, 0, 1); else if (k === 'goal') { play('win', .7, 1, 0, 1); play('clap', .45, 1, .5); }
}
export function rolling(sp, gnd, surf) { if (!ac) return; const t = ac.currentTime; rg.gain.setTargetAtTime(gnd ? Math.min(.11, sp * .0032) : 0, t, .05); rf.frequency.setTargetAtTime((surf === 5 ? 380 : 170) + sp * 14, t, .06); }
function decode(k) { return buf[k] ||= (async () => { const s = atob(TUNE[k][0]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Promise((ok, no) => ac.decodeAudioData(u.buffer, ok, no)); })(); }
function hush(t = .5) { if (!cur) return; const { s, g } = cur, n = ac.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, t / 3); s.stop(n + t * 1.6); cur = null; curK = null; }
function tune(k) { if (k === curK && cur) return; hush(); curK = k; decode(k).then(b => { if (curK !== k || cur) return; song = null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .2; s.loopEnd = .2 + TUNE[k][1]; g.gain.value = 0; g.gain.setTargetAtTime(1, ac.currentTime, .12); s.connect(g).connect(mus); s.start(0, .3); cur = { s, g }; }).catch(() => { curK = null; }); }
export const playing = () => cur ? curK : null;
let turnT = 0;
// then: what to play after two rounds of this one, for a road that never ends
export function music(s, then) { clearInterval(turnT); if (then) turnT = setInterval(() => { if (ac && ac.state === 'running' && !document.hidden) { const n = then(); if (n) tuneIn(n); } }, 112000); tuneIn(s); }
function tuneIn(s) { song = s; step = 0; if (!ac) return; if (s && s.win) { hush(.15); step = 0; next = ac.currentTime + .1; if (!timer) timer = setInterval(tick, 60); return; } if (s && s.k) { if (s.k === curK && cur) { song = null; return; } tune(s.k); } else hush(); next = ac.currentTime + .1; if (!timer) timer = setInterval(tick, 60); }
// the winner's tune: four on the floor, a clap, a jumping bass and a bright melody of sixteen beats
const TOP = [0, , 2, , 3, , 5, 5, , 3, , 2, 3, , , , 0, , 2, , 3, , 5, 7, , 5, , 3, 5, , , , 7, , 7, 5, , 3, , 5, , 3, 2, , 3, , , , 8, , 7, , 5, , 7, , 8, 8, 8, , 10, , , ];
function party(i, t, sx, root) { const s = i % 16, k = i % 64, R = [0, 3, -2, 0][k >> 4], n = d => root * 2 ** ((Math.floor(d / 5) * 12 + PENT[((d % 5) + 5) % 5]) / 12); if (s % 4 === 0) { tone(150, t, .16, 'sine', .95, 42, mus); noise(t, .02, 2500, .2, mus); } if (s % 8 === 4) { noise(t, .14, 1500, .42, mus, 'bandpass'); noise(t + .012, .1, 2600, .25, mus); } if (s % 2 === 0) noise(t, .035, 8000, s % 4 === 2 ? .26 : .09, mus); if (s % 4 !== 0) tone(n(R) / 8 * (s % 4 === 2 ? 2 : 1), t, .13, 'sawtooth', .3, null, mus); if (s % 8 === 2 || s % 8 === 6) for (const d of [0, 2, 3]) tone(n(R + d) / 2, t, .12, 'square', .07, null, mus); const m = TOP[k]; if (m !== undefined) { tone(n(m), t, .26, 'square', .13, null, mus); tone(n(m) * 2, t, .2, 'triangle', .16, null, mus); } }
function tick() {
  if (!song || !ac || ac.state !== 'running' || document.hidden) { if (ac) next = Math.max(next, ac.currentTime + .05); return; } const { bpm, root, seed, drive } = song, sx = 60 / bpm / 4;
  while (next < ac.currentTime + .22) {
    if (song.win) { party(step, next, sx, song.root); step++; next += sx; continue; } const s = step % 64, bar = Math.floor(step / 16) % 8, t = next + (s % 2 ? sx * .12 : 0), R = [0, 0, -2, -1, 0, 1, -2, -1][bar]; const h = i => { const x = Math.sin(i * 127.1 + seed * 31.7) * 43758.5; return x - Math.floor(x); };
    if (s % 8 === 0 || s % 16 === 11) tone(N(root / 4, R), t, .28, 'triangle', .5, null, mus); if (drive && s % 8 === 0) tone(130, t, .14, 'sine', .7, 44, mus); if (s % 8 === 4) noise(t, .11, 1500, .22 * (drive || .5), mus, 'bandpass'); if (s % 2 === 0) noise(t, .03, 7500, s % 4 === 2 ? .16 : .07, mus);
    const phr = (step >> 6) % 4 === 3 ? 7 : (step >> 6) % 2; if (h(s + phr * 64) > (s % 4 === 0 ? .35 : .72)) { const d = Math.floor(h(s * 3 + phr * 64 + 9) * 7) + R; tone(N(root, d), t, .5, 'triangle', .3, null, mus); tone(N(root * 2, d), t, .16, 'square', .035, null, mus); } if (s % 16 === 0) for (const d of [0, 2, 3]) tone(N(root / 2, R + d), t, 1.5, 'sine', .11, null, mus);
    step++; next += sx;
  }
}
