// Effects are made on the spot. The four tunes are short loops, decoded once; until a tune is ready the built-in band plays.
import road from './music/road.mp3'; import night from './music/night.mp3'; import bowl from './music/bowl.mp3'; import tea from './music/tea.mp3';
const TUNE = { road: [road, 56.4706], night: [night, 56.9492], bowl: [bowl, 38.4], tea: [tea, 45.7143] }, buf = {}; let cur = null, curK = null;
let ac, master, mus, roll, rg, rf, on = true, timer, step = 0, next = 0, song = null, nb;
const PENT = [0, 2, 4, 7, 9]; const N = (root, d) => root * 2 ** ((Math.floor(d / 5) * 12 + PENT[((d % 5) + 5) % 5]) / 12);
export function initAudio() {
  if (ac) { ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { ac = new A(); } catch { return; }
  master = ac.createGain(); master.gain.value = on ? .8 : 0; const cp = ac.createDynamicsCompressor(); master.connect(cp).connect(ac.destination); mus = ac.createGain(); mus.gain.value = .34; mus.connect(master);
  nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { d[i] = Math.random() * 2 - 1; }
  roll = ac.createBufferSource(); roll.buffer = nb; roll.loop = true; rf = ac.createBiquadFilter(); rf.type = 'bandpass'; rf.Q.value = .8; rg = ac.createGain(); rg.gain.value = 0; roll.connect(rf).connect(rg).connect(master); roll.start();
  document.addEventListener('visibilitychange', () => { if (document.hidden) ac.suspend(); else ac.resume(); }); if (song) music(song);
}
export function setSound(v) { on = v; if (master) master.gain.setTargetAtTime(v ? .8 : 0, ac.currentTime, .03); }
function tone(f, t, len, type = 'triangle', vol = .2, to, dest = master) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g).connect(dest); o.start(t); o.stop(t + len + .02); }
function noise(t, len, freq, vol, dest = master, type = 'highpass') { const s = ac.createBufferSource(); s.buffer = nb; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f).connect(g).connect(dest); s.start(t, Math.random() * .5, len + .05); }
let chain = 0, chT = 0;
export function sfx(k, v = 1) {
  if (!ac || !on) return; const t = ac.currentTime;
  if (k === 'chil') { chain = t - chT < .6 ? chain + 1 : 0; chT = t; tone(N(523, chain % 11), t, .22, 'triangle', .13); tone(N(1046, chain % 11), t, .1, 'sine', .06); }
  else if (k === 'lantern') [0, 2, 4, 5, 7].forEach((d, i) => tone(N(523, d), t + i * .07, .5, 'triangle', .16));
  else if (k === 'color') { tone(N(392, v), t, .28, 'sine', .2, N(392, v) * 1.5); tone(N(784, v), t + .05, .3, 'triangle', .1); }
  else if (k === 'jump') tone(260, t, .2, 'square', .06, 560); else if (k === 'mega') { tone(180, t, .5, 'sawtooth', .09, 900); tone(360, t, .45, 'sine', .16, 1500); }
  else if (k === 'dash') { noise(t, .4, 900, .22, master, 'bandpass'); tone(500, t, .3, 'sawtooth', .07, 120); } else if (k === 'float') tone(700, t, .7, 'sine', .14, 1100); else if (k === 'bub') { tone(300, t, .16, 'sine', .22, 900); tone(500, t + .08, .16, 'sine', .14, 1300); }
  else if (k === 'blink') { tone(1500, t, .2, 'sine', .14, 260); tone(260, t + .12, .2, 'triangle', .14, 1300); } else if (k === 'tongue') tone(240, t, .16, 'square', .07, 1200);
  else if (k === 'boing') { tone(190, t, .2, 'sine', .3, 560); tone(380, t + .03, .16, 'triangle', .1, 900); noise(t, .22, 1500, .16); }
  else if (k === 'howl') { /* a pack: each voice slides up, holds and falls away */ [[0, 392, 3.6], [.75, 494, 3], [1.25, 330, 3.2], [1.7, 587, 2.4]].forEach(([d, f, l], i) => { for (const [m, g] of [[1, 1], [2, .22], [3, .07]]) { const o = ac.createOscillator(), a = ac.createGain(), s = t + d; o.type = 'sine'; o.frequency.setValueAtTime(f * m * .55, s); o.frequency.exponentialRampToValueAtTime(f * m, s + .55); o.frequency.linearRampToValueAtTime(f * m * 1.03, s + l * .6); o.frequency.exponentialRampToValueAtTime(f * m * .62, s + l); a.gain.setValueAtTime(.0001, s); a.gain.linearRampToValueAtTime(.085 * v * g * (i ? .7 : 1), s + .5); a.gain.setValueAtTime(.085 * v * g * (i ? .7 : 1), s + l * .6); a.gain.exponentialRampToValueAtTime(.0005, s + l); o.connect(a).connect(master); o.start(s); o.stop(s + l + .05); } }); }
  else if (k === 'slap') { noise(t, .05, 900, .4, master, 'lowpass'); tone(150, t, .12, 'sine', .35, 60); noise(t + .03, .45, 1100, .2, master, 'bandpass'); }
  else if (k === 'flap') { for (let i = 0; i < 6; i++) noise(t + i * .075 + Math.random() * .02, .05, 700 + Math.random() * 500, .07 * (1 - i / 8)); }
  else if (k === 'pop') { tone(130, t, .22, 'sine', .4, 420); noise(t, .09, 1200, .22); tone(620, t + .04, .12, 'triangle', .14, 900); } else if (k === 'deflate') { noise(t, .26, 2400, .14, master, 'bandpass'); tone(520, t, .26, 'sawtooth', .05, 150); }
  else if (k === 'flick') { noise(t, .12, 700, .13 * v, master, 'bandpass'); tone(190 + v * 60, t, .1, 'sine', .14, 330); } else if (k === 'flop') { noise(t, .05, 500, .2, master, 'lowpass'); tone(150, t, .07, 'sine', .22, 90); }
  else if (k === 'thud') { tone(90, t, .16, 'sine', Math.min(.45, v * .025), 45); noise(t, .05, 300, Math.min(.2, v * .01), master, 'lowpass'); } else if (k === 'tile') { noise(t, .03, 2600, .2); tone(1300, t, .05, 'square', .05); }
  else if (k === 'clang') { for (const [f, g, d] of [[523, .12, .9], [1409, .08, .6], [2283, .05, .4], [3127, .03, .25]]) tone(f, t, d, 'sine', g, f * .995); noise(t, .06, 3000, .2); }
  else if (k === 'bump') { tone(880, t, .09, 'square', .09, 1320); tone(1760, t + .05, .16, 'triangle', .12); noise(t, .04, 2500, .15); }
  else if (k === 'smash') { noise(t, .25, 600, .3, master, 'bandpass'); tone(140, t, .2, 'square', .1, 60); } else if (k === 'boost') { tone(200, t, .5, 'sawtooth', .09, 800); noise(t, .4, 1500, .1); } else if (k === 'launch') { tone(120, t, .7, 'sawtooth', .12, 760); noise(t, .7, 500, .22, master, 'bandpass'); }
  else if (k === 'bad') { tone(220, t, .18, 'square', .07, 160); tone(165, t + .12, .25, 'square', .07, 110); } else if (k === 'fall') tone(700, t, .8, 'sine', .16, 90); else if (k === 'cp') [0, 3, 5].forEach((d, i) => tone(N(587, d), t + i * .08, .35, 'triangle', .13)); else if (k === 'ui') tone(660, t, .08, 'triangle', .1);
  else if (k === 'rainbow') for (let i = 0; i < 12; i++) tone(N(392, i), t + i * .045, .5, 'triangle', .11); else if (k === 'goal') [0, 2, 3, 5, 7, 8, 10].forEach((d, i) => { tone(N(392, d), t + i * .1, .7, 'triangle', .17); tone(N(196, d), t + i * .1, .5, 'sine', .12); });
}
export function rolling(sp, gnd, surf) { if (!ac) return; const t = ac.currentTime; rg.gain.setTargetAtTime(gnd ? Math.min(.11, sp * .0032) : 0, t, .05); rf.frequency.setTargetAtTime((surf === 5 ? 380 : 170) + sp * 14, t, .06); }
function decode(k) { return buf[k] ||= (async () => { const s = atob(TUNE[k][0]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Promise((ok, no) => ac.decodeAudioData(u.buffer, ok, no)); })(); }
function hush(t = .5) { if (!cur) return; const { s, g } = cur, n = ac.currentTime; g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, t / 3); s.stop(n + t * 1.6); cur = null; curK = null; }
function tune(k) { if (k === curK && cur) return; hush(); curK = k; decode(k).then(b => { if (curK !== k || cur) return; song = null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .2; s.loopEnd = .2 + TUNE[k][1]; g.gain.value = 0; g.gain.setTargetAtTime(1, ac.currentTime, .12); s.connect(g).connect(mus); s.start(0, .3); cur = { s, g }; }).catch(() => { curK = null; }); }
export const playing = () => cur ? curK : null;
export function music(s) { song = s; step = 0; if (!ac) return; if (s && s.win) { hush(.15); step = 0; next = ac.currentTime + .1; if (!timer) timer = setInterval(tick, 60); return; } if (s && s.k) { if (s.k === curK && cur) { song = null; return; } tune(s.k); } else hush(); next = ac.currentTime + .1; if (!timer) timer = setInterval(tick, 60); }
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
