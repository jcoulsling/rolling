// Track builder + ball physics. No DOM in here, so the same code can be playtested in node.
import { Vector3 as V3, Quaternion as Q, Matrix4 as M4 } from 'three';

export const RED = 1, ORANGE = 2, YELLOW = 3, GREEN = 4, BLUE = 5, INDIGO = 6, VIOLET = 7, RAINBOW = 8, METAL = 3, GIANT = 9;
export const BOOST = 20, CONVEY = 21;
const FLOOR = 19.5; // the slowest he rolls
const LOOPV = 40; // how fast a loop is taken
const _d3 = new V3(), _c1 = new V3(), _c2 = new V3(), _f1 = new V3(), _f2 = new V3(), _f3 = new V3(), _f4 = new V3(), _f5 = new V3(), _f6 = new V3();
const Y = new V3(0, 1, 0), D = Math.PI / 180, CELL = 6;
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const ck = (x, y, z) => (x + 5000) * 1e8 + (y + 5000) * 1e4 + (z + 5000);

export class Track {
  constructor(seed = 1, puff = false) {
    this.puff = puff; this.tight = [];
    this.rnd = rng(seed); this.lanes = [[]]; this.lane = 0;
    this.P = new V3(); this.h = 0; this.p = 0; this.r = 0; this.dist = 0;
    this.w = 11; this.rail = false; this.surf = 0; this.prof = 'flat'; this.stick = 0; this.gv = .72; this.loopR = 0;
    this.grid = new Map(); this.killMap = new Map();
    this.movers = []; this.items = []; this.hints = []; this.cps = []; this.decos = []; this.launchers = []; this.hooks = [];
    this.chunk = 0; this.built = [0]; this.minY = 1e9; this.goal = null; this.stamp = 0;
  }
  frame() {
    const { h, p, r } = this, sh = Math.sin(h), ch = Math.cos(h), sp = Math.sin(p), cp = Math.cos(p);
    const T = new V3(sh * cp, sp, ch * cp), U0 = new V3(-sh * sp, cp, -ch * sp), R0 = new V3().crossVectors(T, U0);
    const U = U0.clone().multiplyScalar(Math.cos(r)).addScaledVector(R0, Math.sin(r));
    return { T, U, R: new V3().crossVectors(T, U) };
  }
  get L() { return this.lanes[this.lane]; }
  push(o = {}) {
    const f = this.frame();
    const s = { p: this.P.clone(), T: o.T || f.T, U: o.U || f.U, R: f.R, w: this.w, rail: this.rail, surf: this.surf, prof: this.prof, stick: this.stick, gv: this.gv, loop: this.loopR, air: false, brk: false, s: this.dist, chunk: this.chunk, ...o };
    this.L.push(s);
    const kx = Math.floor(s.p.x / 20), kz = Math.floor(s.p.z / 20);
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const k = ck(kx + i, 0, kz + j); const v = this.killMap.get(k); if (v === undefined || v > s.p.y) this.killMap.set(k, s.p.y); }
    if (s.p.y < this.minY) this.minY = s.p.y;
    return s;
  }
  start() { this.push(); return this; }
  flip(v) { const c = this.sg && this.sg[this.sk = (this.sk || 0) + 1]; return c === '-' ? -v : v; } // which way each bend goes, chosen so no two decks of a stage run into each other
  // generic run: per-step callback mutates heading/pitch/roll
  run(len, o, fn) {
    if ((this.puff || this.race) && o && [RED, YELLOW, INDIGO, VIOLET].includes(o.surf)) o = { ...o, surf: 0 };
    const keep = {}; for (const k of ['w', 'rail', 'surf', 'prof', 'stick', 'gv']) if (o && o[k] !== undefined) { keep[k] = this[k]; this[k] = o[k]; }
    if (Object.keys(keep).length && this.L.length) this.push({ brk: true });
    const n = Math.max(1, Math.round(len)), ds = len / n;
    for (let i = 0; i < n; i++) {
      if (fn) fn((i + .5) / n, ds, i);
      const f = this.frame(); this.P.addScaledVector(f.T, ds); this.dist += ds; this.push();
    }
    if (Object.keys(keep).length) { Object.assign(this, keep); this.push({ brk: true }); }
    return this;
  }
  ease(ds, slope) { const t = slope * D; this.p += cl(t - this.p, -1.9 * D * ds, 1.9 * D * ds); }
  go(len, o = {}) { const sl = o.slope || 0; return this.run(len, o, (u, ds) => { this.ease(ds, sl); const b = (o.bank || 0) * D; this.r += cl(b - this.r, -3 * D * ds, 3 * D * ds); }); }
  // positive angle = right-hand turn
  turn(ang, rad, o = {}) { ang = this.flip(ang);
    const len = Math.abs(ang) * D * rad, sg = Math.sign(ang), bank = (o.bank === undefined ? 3 : o.bank) * D * sg, sl = o.slope || 0;
    return this.run(len, o, (u, ds) => {
      this.h -= sg * ds / rad; this.ease(ds, sl);
      const rem = (1 - u) * len, tgt = o.hold ? bank : bank * Math.min(1, rem / 8);
      this.r += cl(tgt - this.r, -3 * D * ds, 3 * D * ds);
    });
  }
  // Climb or dive by an exact height, easing in and out of the slope like a coaster hill. o.turn bends it on the way, banked into the turn.
  flat(n) { const q = this.L[Math.max(0, this.L.length - 14)]; if (Math.abs(q.T.y) > .1) this.go(Math.round(n)); } // level out at the foot of a drop
  rise(dy, slope = 28, o = {}) { if (o.turn) o = { ...o, turn: this.flip(o.turn) };
    const q = o.q || 2.3, sg = Math.sign(dy), H = Math.abs(dy), rad = 1 / (q * D), stepP = (p, y) => { const left = H - y, out = rad * (1 - Math.cos(p)); const tg = left > out + .15 ? slope * D : 0; return p + cl(tg - p, -q * D, q * D); };
    let n = 0, p = Math.max(0, this.p * sg), y = 0; while (n < 400 && (y < H - .2 || p > .02)) { p = Math.max(0, stepP(p, y)); y += Math.sin(p); n++; if (p <= 0 && y > H * .5) break; }
    const y0 = this.P.y, bank = (o.bank === undefined ? Math.min(12, 3 + slope * .25) : o.bank) * D * Math.sign(o.turn || 0), oo = { ...o }; delete oo.turn;
    return this.run(n, oo, (u) => { this.p = stepP(Math.max(0, this.p * sg), (this.P.y - y0) * sg) * sg; if (o.turn) { this.h -= o.turn * D / n; const tgt = bank * Math.min(1, u * 5, (1 - u) * 5); this.r += cl(tgt - this.r, -3 * D, 3 * D); } else this.r += cl(-this.r, -3 * D, 3 * D); });
  }
  drop(h, slope = 38, o) { return this.rise(-h, slope, o); }
  camel(hs, slope = 28, o) { for (const h of hs) { this.rise(h, slope, o); this.rise(-h, slope + 4, o); } return this; } // a run of hills, each lower than the last
  immel(rad = 7, side = 1, o = {}) { side = this.flip(side); this.flat(rad + 3); // half loop up, half roll out: he leaves the way he came, two radii higher
    const len = Math.PI * rad, r2 = 26, D0 = (o.drift || this.w + 4.5) * side, Rx = new V3(-Math.cos(this.h), 0, Math.sin(this.h)), tot = len + r2, mv = (x, ds) => { const u = x / tot; this.P.addScaledVector(Rx, D0 * 6 * u * (1 - u) * ds / tot); }; this.p = 0; this.r = 0; /* the slide to the side eases in and out too */
    this.run(len, { stick: 1, rail: true, gv: .5, ...o }, (u, ds) => { this.p = u * Math.PI; mv(u * len, ds); });
    this.h += Math.PI; this.p = 0; this.r = Math.PI * side; this.run(r2, { stick: 1, rail: true, gv: .5, ...o }, u => { this.r = side * Math.PI * (1 - u * u * (3 - 2 * u)); mv(len + u * r2, 1); }); this.r = 0; return this.go(4);
  }
  dive(rad = 7, side = 1, o = {}) { // the same thing backwards: roll onto his back, then half a loop down
    this.p = 0; this.r = 0; this.run(16, { stick: 1, rail: true, ...o }, u => { this.r = side * Math.PI * u * u * (3 - 2 * u); });
    this.h += Math.PI; this.r = 0; this.p = Math.PI; this.run(Math.PI * rad, { stick: 1, rail: true, ...o }, u => { this.p = Math.PI * (1 + u); }); this.p = 0; return this.go(4);
  }
  // A power hangs right in the road, a little to one side. Run into it and it is yours.
  shrine(color, side = 1, back = 6) {
    if (this.puff) return this; if (this.race) { const k = this.nsh = (this.nsh || 0) + 1; color = [RED, METAL, GIANT].includes(color) ? color : [RED, GIANT, METAL][k % 3]; } const i = this.L.length - 1 - back, s = this.L[i], lat = side * Math.min(2.4, s.w * .19);
    this.items.push({ kind: 'orb', color, p: s.p.clone().addScaledVector(s.R, lat).addScaledVector(s.U, 1.75), i, lat, chunk: this.chunk, got: false });
    for (let k = 1; k <= 4; k++) { const q = this.L[Math.max(0, i - 16 + k * 3)]; this.items.push({ kind: 'chil', p: q.p.clone().addScaledVector(q.R, lat * k / 4).addScaledVector(q.U, 1.3), chunk: this.chunk, got: false }); } return this;
  }
  // Races only: in a few places the road turns to glass, and only a ghost can cross it. The ghost power hangs just before it, always one fewer than there are players.
  // Whoever comes too late drops through, starts again a little further back and has to wait for the next one.
  toll(players = 2, want = 2) {
    const L = this.lanes[0], n = 28, T = this.tolls = [], orbs = this.items.filter(q => q.kind === 'orb'), ok = i => { if (this.cuts && this.cuts.some(c => i + n + 50 > c.i0 && i - 50 < c.i1)) return false; /* no glass floor where a short cut could skip the power for it */ for (let k = -2; k <= n + 14; k++) { const s = L[i + k]; if (!s || s.air || s.stick || s.surf || s.ride || s.prof !== 'flat' || s.U.y < .93 || Math.abs(s.T.y) > .5) return false; } for (const m of this.movers) if (!m.sal && m.p0.distanceToSquared(L[i + 14].p) < (n / 2 + 5 + m.r) ** 2) return false; for (const c of this.cps) if (c.i > i - 50 && c.i < i + n + 8) return false; return true; };
    /* room to roll up to it, and a safe spot to start again from */
    const run = i => { for (let k = -58; k < 0; k++) { const s = L[i + k]; if (!s || s.air || s.stick || s.ride || s.surf || s.prof !== 'flat' || s.U.y < .84) return false; } for (const c of this.chains || []) if (Math.abs(c.i - i) < 70) return false; for (const m of this.movers) if (!m.sal && m.p0.distanceToSquared(L[i - 24].p) < (7 + m.r) ** 2) return false; return true; };
    const all = []; for (let i = 90; i < L.length - 90; i++) if (ok(i) && run(i)) all.push(i); const mid = [];
    for (let q = 1; q <= want; q++) { let b = 0, bd = 1e9; for (const i of all) { const d = Math.abs(i - L.length * q / (want + 1)); if (d < bd && !mid.some(m => Math.abs(m - i) < 260)) { bd = d; b = i; } } if (b) mid.push(b); } mid.sort((a, b) => a - b);
    for (const i of mid) {
      const at = i - 24, s = L[at], c = Math.max(1, players - 1), gap = Math.min(3.2, (s.w - 4) / Math.max(1, c - 1)); for (const o of orbs) if (o.i > at - 14 && o.i < i + n) { const k = this.items.indexOf(o); if (k >= 0) this.items.splice(k, 1); }
      for (let k = 0; k < c; k++) { const lat = c === 1 ? (T.length % 2 ? 1 : -1) * 1.6 : (k - (c - 1) / 2) * gap; this.items.push({ kind: 'orb', color: VIOLET, toll: 1, p: s.p.clone().addScaledVector(s.R, lat).addScaledVector(s.U, 1.75), i: at, lat, chunk: 0, got: false }); }
      for (let k = 0; k < n; k++) { L[i + k].surf = VIOLET; L[i + k].rail = false; } T.push({ i: at, i0: i, i1: i + n });
    } return this;
  }
  // the last few metres before a loop push, so that nobody arrives too slowly to get round
  speedIn(n = 12) { const L = this.L, e = L.length - 1; let k = 0; while (k < n && L[e - k] && !L[e - k].air && !L[e - k].stick && !L[e - k].surf && !L[e - k].ride && L[e - k].prof === 'flat' && Math.abs(L[e - k].T.y) < .5) k++; if (k > 5) for (let i = 0; i < k; i++) L[e - i].surf = BOOST; return this; }
  loop(rad = 8, o = {}) { o = { ...o, side: this.flip(o.side || 1) }; this.flat(rad + 4); this.speedIn();
    this.loopR = rad; const len = 2 * Math.PI * rad, side = o.side || 1, drift = Math.max(o.w || 0, this.w) + 2.5, p0 = 0; this.p = p0;
    this.run(len, { stick: 1, rail: true, gv: .86, ...o }, (u, ds) => {
      this.p = p0 + (u) * 2 * Math.PI;
      const R = new V3(-Math.cos(this.h), 0, Math.sin(this.h));
      this.P.addScaledVector(R, side * drift * 6 * u * (1 - u) * ds / len);
    });
    this.loopR = 0; this.p = 0; return this.go(4);
  }
  cork(len = 46, o = {}) { // full barrel roll
    const r0 = 0, dir = o.dir || 1; this.p = 0; this.r = 0; o = { w: Math.min(this.w, 9), ...o };
    this.run(len, { stick: 1, rail: true, ...o }, u => { this.r = r0 + dir * 2 * Math.PI * (u * u * (3 - 2 * u)); }); this.r = 0; return this;
  }
  // wall / ceiling ride. deg 90 = wall, 180 = ceiling. Sticks only for ORANGE.
  wall(len = 40, deg = 90, dir = 1, o = {}) { if (!this.race && !this.puff) o = { w: deg > 100 ? 11 : 15, ...o }; /* wide enough to really run about on */
    if (this.race) o = { ...o, stick: 1, surf: BOOST, rail: true }; else if (this.puff) o = { ...o, surf: BOOST };
    const i0 = this.L.length, tr = Math.max(18, deg / 5); this.p = 0;
    this.run(len + tr * 2, { stick: 2, surf: ORANGE, rail: false, w: 9, ...o }, (u) => {
      const x = u * (len + tr * 2), k = x < tr ? x / tr : x > len + tr ? (len + tr * 2 - x) / tr : 1;
      this.r = dir * deg * D * (k * k * (3 - 2 * k)); if (o.bend) this.h -= o.bend * D / (len + tr * 2);
    }); this.r = 0;
    this.need(ORANGE, i0 - 22, this.L.length, i0); return this;
  }
  runup() { const c = this.cps[this.cps.length - 1]; if (c && c.lane === this.lane && this.lane === 0) { const d = this.L.length - 1 - c.i; if (d < 26) this.go(26 - d); } } // room to build speed again after a respawn
  gap(len, dy = 0, o = {}) {
    const i0 = this.L.length, f = this.frame(), T = new V3(f.T.x, 0, f.T.z).normalize(), n = Math.max(1, Math.round(len));
    this.p = 0; this.r = 0; const p0 = this.P.clone();
    for (let i = 1; i <= n; i++) { const u = i / n; this.P.copy(p0).addScaledVector(T, len * u); this.P.y += dy * u + (o.arc || 0) * 4 * u * (1 - u); this.dist += len / n; this.push({ air: true, T, U: Y.clone() }); }
    this.push({ brk: true, T, U: Y.clone() });
    if (o.act !== null) this.hints.push({ lane: this.lane, i: i0, act: o.act || 'jump' });
    return this;
  }
  // a long glide. Nothing carries him: he has the speed he brings off the ramp and the height under him, and whatever he floats on
  // gives lift with the square of the speed. Too slow and he drops short of the deck. Mountaintops and crows are in the way.
  sail(len = 190, drop = 26) {
    this.runup(); this.go(10); this.rise(-9, 34, { rail: true }); this.go(6, { rail: false }); const i0 = this.L.length; this.gap(len, -drop, { act: null }); const n = Math.round(len);
    for (let i = i0; i < i0 + n; i++) { this.L[i].sail = 1; this.L[i].fw = 15; /* nothing is built within 15 m of the way through */ } const back = this.L.length - 1 - i0, lift = u => 4.5 * 4 * u * (1 - u), H = this.hazards ||= [];
    for (let d = 20; d < len - 20; d += 7) this.item('chil', back - d, Math.sin(d * .06) * 7, 1.1 + lift(d / len));
    const put = (kind, u, lat, up, o) => { const q = this.L[i0 + Math.round(u * n)]; H.push({ kind, s: q.s, o: q.p.clone().addScaledVector(q.R, lat).addScaledVector(Y, up + lift(u)), R: q.R.clone(), p: new V3(), h: 0, ...o }); };
    put('peak', .36, 4.5, 6); put('peak', .68, -4.5, 6); put('crow', .2, 0, 4, { ph: 0 }); put('crow', .5, 0, 4, { ph: 2.1 }); put('crow', .82, 0, 3, { ph: 4.2 });
    for (const h of H) birdAt(h, 0);
    this.go(50, { w: 18, rail: true }); return this;
  }
  jump(len = 9, dy = 0) { this.runup(); const i0 = this.L.length; this.gap(len, dy); return this; }
  mega(len = 26, dy = 3) { return this.float(len, Math.min(dy, 3)); }
  float(len = 38, dy = 0) { this.runup(); if (this.race) return this.launch(len + 6, dy, 1.9); if (this.puff) return this.needle(len, dy); const i0 = this.L.length; this.gap(Math.min(len, 34), Math.min(dy, 2), { act: 'float', arc: 3 }); this.need(INDIGO, i0 - 26, this.L.length, i0); return this; }
  blink(len = 7) { return this; }
  hook(len = 34, dy = 4) { return this.race ? (this.runup(), this.launch(len + 6, dy, 1.9)) : this.puff ? this.needle(len, dy) : this.swings(1, dy, len); }
  swings(n = 3, dy = 4, each = 32) { this.runup(); // one or more tongue swings in a row
    if (this.puff || this.race) { for (let k = 0; k < n; k++) { if (this.race) { this.runup(); this.launch(40, dy / n, 1.9); } else this.needle(34, dy / n); if (k < n - 1) this.go(10); } return this; }
    const i0 = this.L.length, a = this.P.clone(), f = this.frame(), T = new V3(f.T.x, 0, f.T.z).normalize(); this.gap(each * n, dy, { act: null, arc: 3 });
    for (let k = 0; k < n; k++) { const pos = a.clone().addScaledVector(T, each * (k + .5)); pos.y += dy * (k + .5) / n + 12; const last = k === n - 1, land = a.clone().addScaledVector(T, each * (k + 1) + (last ? 6 : -1)); land.y += dy * (k + 1) / n + (last ? 1.2 : 5); this.hooks.push({ pos, land, last, chunk: this.chunk }); }
    this.hints.push({ lane: this.lane, i: i0, act: 'swing', n }); return this;
  }
  launch(len, dy, time, o = {}) { // geyser (any colour) or green spring
    const pad = this.P.clone(), i0 = this.L.length; this.go(3);
    const f = this.frame(), q = pad.clone().addScaledVector(f.T, 1.5);
    this.gap(len, dy, { act: null, arc: Math.abs(dy) * .3 + 5 }); const T2 = this.frame().T;
    this.launchers.push({ p: q, to: this.P.clone().addScaledVector(T2, 6).addScaledVector(Y, 1), t: time, color: o.color || 0, chunk: this.chunk, i: i0, lane: this.lane, w: this.w });
    if (o.color) this.need(o.color, i0 - 32, i0 + 5);
    this.go(6, { w: Math.max(this.w, 14) }); return this;
  }
  need(color, i0, i1, at) { if (this.puff || this.race) return this; this.hints.push({ lane: this.lane, i: Math.max(0, i0), i1, at: at === undefined ? i0 + 26 : at, color, act: null }); return this; }
  // every power a section asks for has to be on the road before it, or only a death would hand it over (three across, so it cannot be missed)
  feed(from = 0) {
    const L = this.lanes[0], need = this.hints.filter(h => h.color && h.color !== GREEN && !h.lane && h.at >= from).sort((a, b) => a.at - b.at);
    for (const h of need) {
      const last = this.items.filter(q => q.kind === 'orb' && q.i !== undefined && q.i >= from && q.i <= h.at + 4).sort((a, b) => a.i - b.i).at(-1); if (last && (last.color === h.color || last.color === RAINBOW)) continue;
      const i = Math.max(from + 2, h.at - 14), s = L[i], side = Math.min(3.4, s.w / 2 - 1.6);
      for (const lat of [-side, 0, side]) this.items.push({ kind: 'orb', color: h.color, p: s.p.clone().addScaledVector(s.R, lat).addScaledVector(s.U, 1.75), i, lat, chunk: s.chunk, got: false, boon: 1 });
    } return this;
  }
  // real jumps on quiet straights: the skatepark's ramp, with chillies to catch in the air
  kickers(want = 2, loose) {
    const L = this.lanes[0], M = this.movers, clear = i => { if (i < 40 || i + 34 >= L.length) return false; for (let k = loose ? -3 : -10; k <= (loose ? 22 : 30); k++) { const s = L[i + k]; if (s.air || s.stick || s.surf || s.ride || s.loop || s.brk || s.prof !== 'flat' || s.U.y < .96 || Math.abs(s.T.y) > (loose ? .3 : .2) || s.T.dot(L[i].T) < (loose ? .9 : .95) || s.w < 8) return false; }
      for (const q of this.cps) if (!q.lane && q.i > i - 6 && q.i < i + 30) return false;
      for (const q of this.items) if (q.kind !== 'chil' && q.p.distanceToSquared(L[i + 16].p) < (loose ? 8 * 8 : 13 * 13)) return false;
      for (const m of M) if (m.p0 && [0, 10, 20, 30].some(k => m.p0.distanceToSquared(L[i + k].p) < ((loose ? 4 : 7) + (m.r || 0)) ** 2)) return false;
      for (const h of this.hints) if (!h.lane && h.i < i + 36 && (h.i1 ?? h.i) > i - 10) return false;
      for (const q of [...(this.tight || []), ...(this.tolls || []), ...(this.cuts || [])]) if ((q.i ?? q.i0) < i + 36 && (q.i1 ?? q.i) > i - 10) return false; return true; };
    for (let n = 1; n <= want; n++) { const near = Math.round(L.length * n / (want + 1)); let best = 0; for (let i = 40; i < L.length - 34; i += 2) if (Math.abs(i - near) < Math.abs(best - near) && !(this.ramps || []).some(r => Math.abs(r.i - i) < (loose ? 70 : 120)) && clear(i)) best = i; if (!best) continue;
      const lat = (n % 2 ? 1 : -1) * Math.min(2.2, L[best].w / 2 - 3.2); (this.ramps ||= []).push({ i: best, lat });
      for (let k = 0; k < 5; k++) { const q = L[best + 5 + k * 3], up = [1.9, 2.3, 2.4, 2.2, 1.8][k]; this.items.push({ kind: 'chil', p: q.p.clone().addScaledVector(q.R, lat).addScaledVector(q.U, up), i: best + 5 + k * 3, chunk: q.chunk, got: false }); } } return this;
  }
  // --- pufferfish-only pieces (they do nothing in the chameleon's version of a stage)
  slot(back = 2, o = {}) { // shutter with a low gap, or two posts with a thin gap
    if (!this.puff) return this; const s = this.tail(back), i = this.L.length - 1 - back, th = o.th || 1.2, hw = s.w / 2; let boxes;
    if (o.posts) { const g = .72, w = (hw - g) / 2; boxes = [1, -1].map(d => ({ o: new V3(d * (g + w), 1.9, 0), h: new V3(w, 1.9, th) })); } else boxes = [{ o: new V3(0, 3.05, 0), h: new V3(hw, 1.9, th) }];
    this.mover({ kind: o.posts ? 'posts' : 'shutter', boxes, half: boxes[0].h, pos: s.p.clone(), quat: this.quatOf(s), slot: th }); this.tight.push({ lane: this.lane, i: i - 3 - Math.ceil(th), i1: i + 3 + Math.ceil(th) }); return this;
  }
  needle(len, dy) { this.runup(); // get thrown into the air, deflate, thread the window
    const n0 = this.launchers.length; this.launch(len + 6, dy, 1.9); const l = this.launchers[n0]; const u = .52, tt = l.t * u, a = l.p.clone().addScaledVector(Y, 1), to = l.to; const vy = (to.y - a.y) / l.t + .5 * G * l.t; const pos = a.clone().lerp(to, u); pos.y = a.y + vy * tt - .5 * G * tt * tt;
    const T = to.clone().sub(a); T.y = 0; T.normalize(); const Rr = new V3().crossVectors(T, Y), g = .95, W = 5; const boxes = [{ o: new V3(0, g + W / 2, 0), h: new V3(W, W / 2, .5) }, { o: new V3(0, -g - W / 2, 0), h: new V3(W, W / 2, .5) }, { o: new V3(g + (W - g) / 2, 0, 0), h: new V3((W - g) / 2, g, .5) }, { o: new V3(-g - (W - g) / 2, 0, 0), h: new V3((W - g) / 2, g, .5) }];
    this.mover({ kind: 'needle', boxes, half: boxes[0].h, pos, quat: this.quatOf({ R: Rr, U: Y, T }), slot: .5 }); const i0 = l.i + 5, sp = this.L.length - 6 - i0; this.tight.push({ lane: this.lane, i: i0, i1: i0 + Math.round(sp * .75), air: 1 }); return this;
  }
  paint(surf, len, o = {}) { if (this.puff && surf !== BLUE) { this.go(len, { ...o, w: Math.max(this.w, 9), surf: 0 }); if (surf !== RED) this.slot(Math.round(len / 2), { posts: surf === VIOLET }); else this.slot(Math.round(len * .35), { th: 2 }); return this; } const i0 = this.L.length; this.go(len, { surf, rail: false, ...o }); this.need(surf, i0 - 26, this.L.length); return this; }
  railway(len, fn) { if (this.puff || this.race) { const k = { w: this.w, rail: this.rail }; this.w = 9; this.push({ brk: true }); if (fn) fn(this); else this.go(len); Object.assign(this, k); this.push({ brk: true }); if (!fn && this.puff) this.slot(Math.round(len * .4), { posts: 1 }); return this; } const i0 = this.L.length; const k = { w: this.w, rail: this.rail, surf: this.surf, stick: this.stick }; this.w = 1.7; this.rail = false; this.surf = YELLOW; this.stick = 3; this.push({ brk: true }); if (fn) fn(this); else this.go(len); Object.assign(this, k); this.push({ brk: true }); this.need(ORANGE, i0 - 26, this.L.length); return this; }
  cp() { this.cps.push({ lane: this.lane, i: this.L.length - 1, s: this.dist }); this.deco('cp'); const n = this.streets && this.streets[this.cps.length - 1]; if (n) this.street(n); return this; }
  street(n = 1) { // a stretch of busy street: long swells with a gentle bend, room for things to dodge
    const k = { sg: this.sg, sk: this.sk, w: this.w, rail: this.rail }, a = this.L.length, m = Math.abs(n), d = Math.sign(n); this.sg = ''; this.w = Math.max(11.5, this.w); this.rail = false; this.go(14);
    for (let i = 0; i < m; i++) { this.rise(4.5, 15, { turn: 22 * d }); this.drop(6, 17, { turn: -22 * d }); this.go(8); this.rise(3, 12); this.drop(4, 15); this.go(6); } Object.assign(this, k); this.go(10); (this.rush ||= []).push([a, this.L.length]); return this;
  }
  deco(kind, o = {}) { const f = this.frame(); this.decos.push({ kind, p: this.P.clone(), T: f.T, R: f.R, U: f.U, h: this.h, w: this.w, chunk: this.chunk, ...o }); return this; }
  at(back, lat, up) { const s = this.L[Math.max(0, this.L.length - 1 - back)]; return s.p.clone().addScaledVector(s.R, lat).addScaledVector(s.U, up); }
  item(kind, back = 0, lat = 0, up = 1.3, o = {}) { this.items.push({ kind, p: this.at(back, lat, up), chunk: this.chunk, got: false, ...o }); return this; }
  chil(n = 6, o = {}) { // line of chillies laid back over what was just built
    const step = o.step || 3, off = o.off || 2; for (let k = 0; k < n; k++) { const lat = o.wave ? Math.sin(k * .8) * o.wave : (o.lat || 0); this.item('chil', off + k * step, lat, o.up || 1.3); } return this;
  }
  mover(m) { const x = { pos: new V3(), quat: new Q(), vel: new V3(), t: 0, boxes: null, chunk: this.chunk, r: 0, dead: false, ...m }; if (!x.boxes) x.boxes = [{ o: new V3(), h: x.half }]; for (const b of x.boxes) x.r = Math.max(x.r, b.o.length() + b.h.length()); x.p0 = x.pos.clone(); x.q0 = x.quat.clone(); this.movers.push(x); return x; }
  quatOf(s) { return new Q().setFromRotationMatrix(new M4().makeBasis(s.R.clone().negate(), s.U, s.T)); }
  tail(back = 0) { return this.L[Math.max(0, this.L.length - 1 - back)]; }
  crate(back, lat = 0, o = {}) { const s = this.tail(back); this.mover({ kind: o.kind || 'crate', half: o.half || new V3(1, 1, 1), pos: s.p.clone().addScaledVector(s.R, lat).addScaledVector(s.U, o.y || 1), quat: this.quatOf(s), smash: o.smash !== false }); return this; }
  gate(color, back = 2) { return this.brick(back); }
  brick(back = 3) { // a wall across the whole road. Only metal goes through it
    if (this.race) return this.half(back, this.L.length & 1 ? 1 : -1); if (this.puff) return this.slot(back, { posts: this.L.length & 1 }); const s = this.tail(back), i = this.L.length - 1 - back; this.mover({ kind: 'brick', brick: true, half: new V3(s.w / 2, 2.7, .55), pos: s.p.clone().addScaledVector(s.U, 2.7), quat: this.quatOf(s) }); this.need(METAL, i - 26, i + 2, i - 9); return this;
  }
  power(color, back = 2, lat = 0) { if (this.puff) return this; const i = Math.max(0, this.L.length - 1 - back), s = this.L[i]; this.items.push({ kind: 'orb', color, p: s.p.clone().addScaledVector(s.R, lat).addScaledVector(s.U, 1.9), i, chunk: this.chunk, got: false, boon: 1 }); return this; }
  spinner(back = 8, speed = 1.4, o = {}) { const s = this.tail(back); if (this.puff && !o.len) o = { ...o, len: s.w / 2 - 2.3 }; /* a fat fish needs a way past the end of it */ this.mover({ kind: 'spin', half: new V3(o.len || s.w / 2 - .4, .45, .45), pos: s.p.clone().addScaledVector(s.U, .85), quat: this.quatOf(s), upd(m, dt) { m.t += dt; m.quat.copy(m.q0).multiply(_q.setFromAxisAngle(Y, m.t * speed)); }, push: 13 }); return this; }
  swing(back = 8, o = {}) { const s = this.tail(back), len = 9, amp = o.amp || .75, sp = o.sp || 1.9, ph = o.ph || 0, piv = s.p.clone().addScaledVector(Y, len + 1.7); this.mover({ kind: 'lantern', piv, half: new V3(1.35, 1.5, 1.35), pos: piv.clone(), quat: this.quatOf(s), t: ph, upd(m, dt) { m.t += dt; const a = Math.sin(m.t * sp) * amp; m.ang = a; m.pos.copy(piv).addScaledVector(s.R, Math.sin(a) * len).addScaledVector(Y, -Math.cos(a) * len); }, push: 12 }); return this; }
  taxis(from, n = 2, sp = -13) { // drive along samples from..now
    const L = this.L, a = from, b = L.length - 2; (this.busy ||= []).push([a, b]); for (let k = 0; k < n; k++) { const lat = (k % 2 ? 1 : -1) * 3, u0 = k / n; this.mover({ kind: 'taxi', half: new V3(.95, .75, 1.9), pos: L[a].p.clone(), t: u0 * (b - a), upd(m, dt) { const len = b - a; m.t = ((m.t + sp * dt) % len + len) % len; const s = L[a + Math.floor(m.t)], q = L[Math.min(b, a + Math.floor(m.t) + 1)], f = m.t % 1; m.pos.copy(s.p).lerp(q.p, f).addScaledVector(s.R, lat).addScaledVector(s.U, .85); _m.makeBasis(s.R.clone().multiplyScalar(sp > 0 ? -1 : 1), s.U, s.T.clone().multiplyScalar(sp > 0 ? 1 : -1)); m.quat.setFromRotationMatrix(_m); }, push: 14 }); } return this; }
  seesaw(len = 18) {
    const f = this.frame(), a = this.P.clone(), c = a.clone().addScaledVector(f.T, len / 2 + .4); const hw = this.w / 2;
    this.gap(len + .8, 0, { act: null }); const T = f.T.clone();
    this.mover({ kind: 'seesaw', half: new V3(hw, .3, len / 2), pos: c.addScaledVector(Y, -.3), quat: this.quatOf(f), ang: 0, upd(m, dt, st) { let tg = 0; if (m.touch) { tg = cl(_a.copy(st.p).sub(m.pos).dot(T) / (len / 2), -1, 1) * .17; } m.ang += (tg - m.ang) * Math.min(1, dt * 1.8); m.quat.copy(m.q0).multiply(_q.setFromAxisAngle(_x, m.ang)); } });
    return this;
  }
  ride(vec, o = {}) { // elevator or cable car, waits for the ball. vec: x=right y=up z=forward
    const f = this.frame(), hz = o.hz || 5, hw = o.hw || 4.4, a = this.P.clone(), c0 = a.clone().addScaledVector(f.T, hz + .3), d = f.R.clone().multiplyScalar(vec.x).addScaledVector(Y, vec.y).addScaledVector(f.T, vec.z), D0 = d.length(), sp = o.sp || 13;
    this.push({ air: true }); const T = f.T.clone(), U = Y.clone(), n1 = Math.round(hz), n = Math.round(D0 / 1.2); const ii = this.L.length;
    for (let i = 1; i <= n1; i++) { this.P.copy(a).addScaledVector(T, i * (hz + .3) / n1); this.push({ air: true, ride: 1, T, U }); }
    const m0 = this.P.clone(); for (let i = 1; i <= n; i++) { this.P.copy(m0).addScaledVector(d, i / n); this.push({ air: true, ride: 1, T, U }); }
    const m1 = this.P.clone(); for (let i = 1; i <= n1; i++) { this.P.copy(m1).addScaledVector(T, i * (hz + .3) / n1); this.push({ air: true, ride: 2, T, U }); }
    this.dist += D0 + hz * 2; this.push({ brk: true });
    const boxes = [{ o: new V3(), h: new V3(hw, .3, hz) }, { o: new V3(hw, .8, 0), h: new V3(.2, .8, hz) }, { o: new V3(-hw, .8, 0), h: new V3(.2, .8, hz) }];
    const tt = D0 / sp;
    this.mover({ kind: o.kind || 'lift', boxes, half: boxes[0].h, pos: c0.addScaledVector(Y, -.3), quat: this.quatOf(f), st: o.far ? 4 : 0, u: o.far ? 1 : 0, d, wait: 0, home: ii, far: !!o.far,
      reset(m) { m.st = o.far ? 4 : 0; m.u = o.far ? 1 : 0; m.wait = 0; },
      upd(m, dt, st) { if (m.st === 4) { /* over on the far side until somebody comes down to the landing */ if (st.idx > m.home - 52 && st.idx < m.home + 20) { m.st = 3; st.emit('hail', m); } else { m.pos.copy(m.p0).add(d); return; } }
        const near = _a.copy(st.p).sub(m.pos).length() < hz + 3;
        if (m.st === 0) { if (m.touch && Math.abs(_a.dot(T)) < hz - 1.2) { m.wait += dt; if (m.wait > .3) { m.st = 1; m.wait = 0; } } else m.wait = 0; }
        else if (m.st === 5) { /* somebody went for the salmon: back out of the way */ m.u = Math.min(1, m.u + dt / tt * 1.25); if (m.u >= 1) m.st = 6; } else if (m.st === 6) { /* wait there */ }
        else if (m.st === 3 && o.far && !st.shared && st.hops > 0 && st.idx >= m.home - 2) m.st = 5;
        else if (m.st === 1) { m.u = Math.min(1, m.u + dt / tt); if (m.u >= 1) m.st = 2; }
        else if (m.st === 2) { if (!near) { m.wait += dt; if (m.wait > 2) { m.st = 3; m.wait = 0; } } else m.wait = 0; }
        else { m.u = Math.max(0, m.u - dt / tt * (o.far ? .72 : 1)); if (m.u <= 0) m.st = 0; }
        const e = m.u * m.u * (3 - 2 * m.u); m.pos.copy(m.p0).addScaledVector(d, e);
      } });
    return this;
  }
  // Salmon on their way upstream, side by side in rows across the way. Come down on one and it throws you up again.
  salmon(at, o = {}) { // at: [{ p: middle of the row, R: the way they swim, across the path }]
    const S = this.sal ||= [], span = o.span || 44, n = o.n || 4, base = o.y, fer = o.ferry;
    at.forEach((q, k) => { const R = q.R.clone().setY(0).normalize(), sp = 2.4 + (k * 7 % 5) * .45, off = (k * 5 % 11) + (k & 1 ? 5.5 : 0); for (let i = 0; i < n; i++) { const at0 = (T, m) => ((off + i * span / n + sp * T) % span + span) % span - span / 2; const m = this.mover({ kind: 'salmon', sal: 1, half: new V3(1, .6, 2.6), pos: q.p.clone().setY(base), quat: new Q().setFromAxisAngle(Y, Math.atan2(R.x, R.z)), h: Math.atan2(R.x, R.z), t: 0, dunk: 0, dv: 1, pitch: 0, cx: q.p.x, cz: q.p.z, rx: R.x, rz: R.z, at(o2, T) { return o2.copy(q.p).addScaledVector(R, at0(m.t + T)); },
      upd(m, dt) { m.t += dt; const u = at0(m.t); m.pos.copy(q.p).addScaledVector(R, u); const e = Math.abs(u) - span / 2 + 3; let dive = e > 0 ? e : 0; if (fer) { const dx = m.pos.x - fer.pos.x, dz = m.pos.z - fer.pos.z, f = Math.abs(dx * R.z - dz * R.x), l = Math.abs(dx * R.x + dz * R.z); if (f < 8.2 && l < 8.8) dive = 3; } m.dv += (dive - m.dv) * Math.min(1, dt * 5); if (m.dunk > 0) m.dunk = Math.max(0, m.dunk - dt * 1.7); let y = base + Math.sin(m.t * 1.9 + i * 2 + k) * .12 - m.dv * 1.1 - Math.sin(m.dunk * Math.PI) * .9; m.pitch = 0; if (Math.abs(u) > 12 && !dive) { const c = (m.t * .45 + i * .37 + k * .61) % 3.2; if (c < .62) { const w = c / .62; y += 4 * w * (1 - w) * 2.9; m.pitch = (1 - 2 * w) * .9; } } /* well off to the side they leap for the fun of it */ m.pos.y = y; } }); S.push(m); m.upd(m, 0); m.p0.copy(m.pos); } });
    return this;
  }
  // Over the rim of a big funnel, round and round and out through the hole at the bottom. A long drop, a ring to grab, one whole turn on the rope,
  // and all that speed throws you up again, higher than the funnel ever was.
  funnel(dy = 18, o = {}) {
    this.runup(); this.p = this.r = 0; const i0 = this.L.length, f = this.frame(), T = new V3(f.T.x, 0, f.T.z).normalize(), R = new V3().crossVectors(T, Y), a = this.P.clone(), rim = 14, D0 = 10, H = o.drop || 24, rr = 10, len = 81, up = Y.clone();
    const off = 10.5, c = a.clone().addScaledVector(R, off) /* beside the road, not ahead of it: the road runs straight on to the wall of the bowl */, A = c.clone().addScaledVector(T, rr).addScaledVector(Y, -D0 - H), end = a.clone().addScaledVector(R, off).addScaledVector(T, len).addScaledVector(Y, dy), thR = 4 * Math.PI - .42, rel = A.clone().addScaledVector(T, rr * Math.cos(thR)).addScaledVector(Y, rr * Math.sin(thR)), land = end.clone().addScaledVector(T, 6).addScaledVector(Y, 1.2);
    const TT = 2.9, vy = (land.y - rel.y) / TT + .5 * G * TT, put = (p, e = {}) => { this.dist += Math.min(3, p.distanceTo(this.P)); this.P.copy(p); this.push({ air: true, T, U: up, R, ...e }); }, clear = this.clear ||= [], cl2 = (p, fw) => clear.push({ p, R, U: Y, T, w: fw, air: true, fw });
    for (let k = 1; k <= 14; k++) put(a.clone().addScaledVector(T, k), { fw: 16 }); const i1 = this.L.length; for (let k = 1; k <= 16; k++) put(c.clone().addScaledVector(Y, -(D0 + H) * k / 16));
    for (let k = 1; k <= 10; k++) { const th = Math.PI + (thR - 2 * Math.PI - Math.PI) * k / 10; put(A.clone().addScaledVector(T, rr * Math.cos(th)).addScaledVector(Y, rr * Math.sin(th))); } const i2 = this.L.length;
    for (let k = 1; k <= 48; k++) { const t = TT * k / 48, p = rel.clone().lerp(land, k / 48); p.y = rel.y + vy * t - .5 * G * t * t; if (p.clone().sub(a).dot(T) > len - 1) break; put(p); }
    for (let y = 2; y > -D0 - 2; y -= 4) for (const x of [-10, 0, 10]) cl2(c.clone().addScaledVector(T, x).addScaledVector(Y, y), 15); for (let s = -2; s <= 34; s += 6) for (const y of [-rr - 2, -4, 4, rr + 2, rr + 10]) for (const x of [-rr, 0, rr]) cl2(A.clone().addScaledVector(R, s).addScaledVector(T, x).addScaledVector(Y, y), 7);
    this.P.copy(end); this.push({ brk: true, T, U: up, R }); const h = { pos: A, land, last: true, sling: true, chunk: this.chunk, R, T }; this.hooks.push(h);
    (this.funnels ||= []).push({ i0, i1, i2, c, R: rim, D: D0, T, S: R, A, rr, thR, land, TT, h, chunk: this.chunk }); this.hints.push({ lane: this.lane, i: i0 - 40, act: null }); return this.go(12, { w: Math.max(this.w, 16) });
  }
  mahjong(n = 7, o = {}) { // Rube Goldberg bridge: tiles topple into a road
    const L = 4.2, f = this.frame(), T = new V3(f.T.x, 0, f.T.z).normalize(), a = this.P.clone(), i0 = this.L.length, hw = 3.1; this.p = 0; this.r = 0;
    const trig = i0 - (o.trig || 24), chain = { t: -1, i: trig, lane: this.lane }; (this.chains ||= []).push(chain); const q0 = this.quatOf({ R: f.R, U: Y, T });
    this.gap(n * L, 0, { act: null });
    for (let k = 0; k < n; k++) { const hg = a.clone().addScaledVector(T, k * L); this.mover({ kind: 'tile', face: k, half: new V3(hw, L / 2 + .15, .32), pos: hg.clone(), quat: q0.clone(), chain, hg, upd(m, dt) { let u = chain.t < 0 ? 0 : cl((chain.t - k * .1) / .34, 0, 1); u = u * u; const an = u * Math.PI / 2; m.quat.copy(m.q0).multiply(_q.setFromAxisAngle(_x, an)); m.pos.copy(hg).addScaledVector(T, Math.sin(an) * L / 2).addScaledVector(Y, Math.cos(an) * L / 2 - .32 * Math.sin(an)); } }); }
    return this;
  }
  fork(fn) { // build a side route starting here; the main road carries on from the same place
    const sv = { P: this.P.clone(), h: this.h, p: this.p, r: this.r, dist: this.dist, w: this.w, lane: this.lane, surf: this.surf, rail: this.rail };
    this.lanes.push([]); this.lane = this.lanes.length - 1; this.built.push(0); fn(this); Object.assign(this, sv); return this;
  }
  finish() { this.deco('goal'); this.goal = { p: this.P.clone(), T: this.frame().T, R: this.frame().R }; this.go(26, { w: 14 }); return this; }

  // Half-pipe: whatever fn lays is a round bowl instead of a flat road. It opens out of the road and closes into it again (see smooth)
  bowl(fn, w = 14) { const k = { w: this.w, rail: this.rail, prof: this.prof }; this.w = Math.max(w, this.w); this.rail = false; this.prof = 'pipe'; this.push({ brk: true }); fn(this); Object.assign(this, k); this.push({ brk: true }); return this; }
  // Take every corner out of a finished road, from side to side and up and down: bends and hills ease in and out, widths flow into each other, bowls open slowly.
  // Everything that stands on the road moves along with it. Edges at gaps and lifts stay exactly where they are.
  smooth() {
    const moved = [];
    for (const L of this.lanes) {
      if (L.kind) continue; const from = L.sm || 0; L.sm = L.length; let i = from;
      while (i < L.length) {
        if (L[i].air) { i++; continue; } let j = i; while (j < L.length && !L[j].air) j++;
        const U = []; for (let k = i; k < j; k++) { const s = L[k], u = U[U.length - 1]; if (u && u[0].p.distanceToSquared(s.p) < .01) u.push(s); else U.push([s]); } i = j; const n = U.length;
        // how wide: never a step, always a funnel (the thin beams stay thin)
        const beam = U.map(u => u.some(s => s.stick === 3)), W = U.map(u => Math.max(...u.map(s => s.w))); for (let d = 0; d < 2; d++) for (let q = 1; q < n; q++) { const k = d ? n - 1 - q : q, e = d ? k + 1 : k - 1; if (!beam[k] && !beam[e]) W[k] = Math.max(W[k], W[e] - .3); } U.forEach((u, k) => { if (!beam[k]) for (const s of u) s.w = W[k]; });
        // how far open a bowl is
        const pipe = U.map(u => u.some(s => s.prof === 'pipe')); for (let k = 0; k < n; k++) if (pipe[k]) { let e = k; while (e < n && pipe[e]) e++; const m = e - k - 1, r = Math.min(16, m / 2.6); for (let q = k; q < e; q++) { let x = Math.min(1, Math.min(q - k, e - 1 - q) / r); x = x * x * (3 - 2 * x); for (const s of U[q]) s.bo = x; } k = e; }
        if (n < 8) continue;
        let sg = U.map((u, k) => { const e = Math.min(1, Math.min(k, n - 1 - k) / 14); return (u.some(s => s.stick === 1 || s.stick === 2) ? 2.6 : 6) * e; }); sg = sg.map((v, k) => { let m = v; for (let q = 1; q < 7; q++) m = Math.min(m, (sg[k - q] ?? 0) + q * .6, (sg[k + q] ?? 0) + q * .6); return m; });
        const NP = [], NU = []; for (let k = 0; k < n; k++) { const v = sg[k], s = U[k][0]; if (v < .3) { NP.push(s.p.clone()); NU.push(s.U.clone()); continue; } const h = Math.min(k, n - 1 - k, Math.ceil(v * 2.6)), P = new V3(), N = new V3(); let w = 0; for (let q = -h; q <= h; q++) { const g = Math.exp(-q * q / (2 * v * v)); w += g; P.addScaledVector(U[k + q][0].p, g); N.addScaledVector(U[k + q][0].U, g); } NP.push(P.divideScalar(w)); NU.push(N.normalize()); }
        for (let k = 0; k < n; k++) { const s0 = U[k][0], T = k && k < n - 1 ? NP[k + 1].clone().sub(NP[k - 1]).normalize() : s0.T.clone(), N = NU[k].addScaledVector(T, -NU[k].dot(T)).normalize(), R = new V3().crossVectors(T, N), was = s0.p.clone(), d = NP[k].clone().sub(was); for (const s of U[k]) { s.p.copy(NP[k]); s.T = T.clone(); s.U = N.clone(); s.R = R.clone(); } if (d.lengthSq() > 1e-4) moved.push([was, d]); }
      }
    }
    if (!moved.length) return this; const G2 = new Map(), key = (x, z) => x * 65536 + z; for (const m of moved) { const k = key(Math.floor(m[0].x / 12), Math.floor(m[0].z / 12)); let g = G2.get(k); if (!g) G2.set(k, g = []); g.push(m); }
    const shift = p => { const x = Math.floor(p.x / 12), z = Math.floor(p.z / 12); let b = 150, d = null; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (const m of G2.get(key(x + a, z + c)) || []) { const e = m[0].distanceToSquared(p); if (e < b) { b = e; d = m[1]; } } return d; }, once = new Set();
    const mv = (o, k) => { if (!o[k] || once.has(o[k])) return; const d = shift(o[k]); once.add(o[k]); if (d) o[k].add(d); };
    for (const it of this.items) if (!it.sm) { it.sm = 1; mv(it, 'p'); } for (const d of this.decos) if (!d.sm) { d.sm = 1; mv(d, 'p'); }
    for (const m of this.movers) if (!m.sm) { m.sm = 1; if (m.home !== undefined || m.sal || m.hg || m.kind === 'dock' || m.kind === 'needle' || m.kind === 'seesaw') continue; const d = shift(m.p0); if (d) { m.p0.add(d); m.pos.add(d); if (m.piv) m.piv.add(d); } }
    return this;
  }

  // ---- collision mesh
  sect(s) { // cross-section points, right-to-left, plus which edges are walls
    const pts = []; if (s.prof === 'pipe') { const a = Math.max(.004, 82 * D * (s.bo === undefined ? 1 : s.bo)), R = s.w / 2 / Math.sin(a), n = 20; for (let i = 0; i <= n; i++) { const t = a - 2 * a * i / n; pts.push([Math.sin(t) * R, R - Math.cos(t) * R, t]); } if (s.tall) { const k = pts[0][1] + s.tall; pts.unshift([s.w / 2, k, a]); pts.push([-s.w / 2, k, -a]); } }
    else { const h = s.w / 2; pts.push([h, 0], [-h, 0]); } return pts;
  }
  build() { // add collision for new samples, return nothing. Rendering reads the same samples
    this.smooth();
    this.lanes.forEach((L, li) => {
      for (let i = Math.max(1, this.built[li]); i < L.length; i++) {
        const a = L[i - 1], b = L[i]; if (b.air || b.brk || a.air || b.dup) continue; if (this.toy) this.arm = b.id === 'T_split_G' ? 'L' : b.id === 'T_split_B' ? 'R' : 0; const surf = b.surf;
        const A = this.sect(a), B = this.sect(b), W = (s, q) => s.p.clone().addScaledVector(s.R, q[0]).addScaledVector(s.U, q[1]);
        if (A.length !== B.length) continue;
        const pa = A.map(q => W(a, q)), pb = B.map(q => W(b, q));
        for (let k = 0; k < pa.length - 1; k++) { this.tri(pa[k], pb[k], pb[k + 1], surf, li, i); this.tri(pa[k], pb[k + 1], pa[k + 1], surf, li, i); }
        if (b.rail && b.prof !== 'pipe') for (const sd of [1, -1]) { if (b.rail === -sd) continue; /* 1 or -1: a railing on that side only */ const h = b.high || 1.15, x = b.w / 2 * sd, x0 = a.w / 2 * sd; const p1 = W(a, [x0, 0]), p2 = W(b, [x, 0]), p3 = W(b, [x, h]), p4 = W(a, [x0, h]); this.tri(p1, p2, p3, -1, li, i); this.tri(p1, p3, p4, -1, li, i); }
      }
      this.built[li] = L.length;
    });
  }
  tri(a, b, c, surf, lane, i) {
    const t = { a, b, c, surf, lane, i, st: 0, chunk: this.chunk, arm: this.arm };
    const x0 = Math.floor(Math.min(a.x, b.x, c.x) / CELL), x1 = Math.floor(Math.max(a.x, b.x, c.x) / CELL), y0 = Math.floor(Math.min(a.y, b.y, c.y) / CELL), y1 = Math.floor(Math.max(a.y, b.y, c.y) / CELL), z0 = Math.floor(Math.min(a.z, b.z, c.z) / CELL), z1 = Math.floor(Math.max(a.z, b.z, c.z) / CELL);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { const k = ck(x, y, z); let g = this.grid.get(k); if (!g) this.grid.set(k, g = []); g.push(t); }
  }
  prune(c) { // endless mode: forget everything older than chunk c
    for (const [k, g] of this.grid) { const n = g.filter(t => t.chunk >= c); if (n.length) this.grid.set(k, n); else this.grid.delete(k); }
    for (const k of ['movers', 'items', 'decos', 'launchers', 'hooks', 'solids', 'kicks']) if (this[k]) this[k] = this[k].filter(o => o.chunk >= c);
  }
  killY(p) { const v = this.killMap.get(ck(Math.floor(p.x / 20), 0, Math.floor(p.z / 20))); return v === undefined ? 1e9 : v - 11; }
}

const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _e = new V3(), _q = new Q(), _q2 = new Q(), _m = new M4(), _x = new V3(1, 0, 0);
const ab = new V3(), ac = new V3(), ap = new V3(), bp = new V3(), cp = new V3();
function closest(p, a, b, c, o) {
  ab.subVectors(b, a); ac.subVectors(c, a); ap.subVectors(p, a); const d1 = ab.dot(ap), d2 = ac.dot(ap); if (d1 <= 0 && d2 <= 0) return o.copy(a);
  bp.subVectors(p, b); const d3 = ab.dot(bp), d4 = ac.dot(bp); if (d3 >= 0 && d4 <= d3) return o.copy(b);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return o.copy(a).addScaledVector(ab, d1 / (d1 - d3));
  cp.subVectors(p, c); const d5 = ab.dot(cp), d6 = ac.dot(cp); if (d6 >= 0 && d5 <= d6) return o.copy(c);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return o.copy(a).addScaledVector(ac, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return o.copy(b).addScaledVector(_e.subVectors(c, b), (d4 - d3) / ((d4 - d3) + (d5 - d6)));
  const dn = 1 / (va + vb + vc); return o.copy(a).addScaledVector(ab, vb * dn).addScaledVector(ac, vc * dn);
}

// where a mountaintop or a crow is at time t
export function birdAt(h, t) { if (h.kind === 'peak') return h.p.copy(h.o); const a = t * 1.1 + h.ph; h.h = Math.atan2(h.R.x * Math.cos(a), h.R.z * Math.cos(a)); return h.p.copy(h.o).addScaledVector(h.R, Math.sin(a) * 8); }
export const G = 30, RAD = 1, CURL = 26, GECKO = 62;
// Turn f round the axis up towards to, by the share k of what is left. Unlike a straight blend this also works when they point opposite ways.
const _t1 = new V3(), _t2 = new V3(), _t3 = new V3(), _eye = new V3(); export function turnTo(f, to, up, k) { f.addScaledVector(up, -f.dot(up)); _t1.copy(to).addScaledVector(up, -to.dot(up)); if (_t1.lengthSq() < 1e-4) return f.lengthSq() > 1e-6 ? f.normalize() : f; _t1.normalize(); if (f.lengthSq() < 1e-4) return f.copy(_t1); f.normalize(); const an = Math.atan2(_t2.crossVectors(f, _t1).dot(up), f.dot(_t1)); return f.applyAxisAngle(up, an * Math.min(1, k)); }
export class Sim {
  constructor(track, o = {}) {
    this.frog = !!o.frog; this.arms = !!o.arms;
    this.tr = track; this.p = new V3(); this.v = new V3(); this.up = new V3(0, 1, 0); this.F = new V3(0, 0, 1); this.Rt = new V3(-1, 0, 0);
    this.puff = o.puff === undefined ? track.puff : o.puff; this.shared = !!o.shared; this.own = o.own || 0; this.big = true; this.rad = RAD; this.mom = 0; this.cn = new V3(0, 1, 0); this.ball = false; this.ballT = 0; this.color = GREEN; this.rainbow = 0; this.lv = o.lv || {}; this.runner = !!o.runner; this.baby = !!o.baby; this.go = 0; this.bm = {}; this.fly = null; this.target = 22; this.ev = []; this.t = 0; this.cpi = 0; this.idx = 0; this.lane = 0;
    this.spin = new Q(); this.maxProg = 0; this.reset(true);
  }
  L(c) { return this.lv[c] || 0; }
  has(c) { if (c === BLUE && this.tr.race) return true; /* in a race everybody can ride the river */ if (this.puff) return (this.shared && this.color === c) || c === BLUE || (c === ORANGE && this.big) || (c === RED && this.big && this.v.length() > 12); return this.rainbow > 0 || this.color === c; }
  emit(t, d) { this.ev.push({ t, d }); }
  reset(first) {
    let c = this.tr.cps[this.cpi]; if (first && !c) return; if (this.owe && !first) { c = { lane: 0, i: Math.max(c.i, this.owe.i - 26) }; this.cpCol = GREEN; } this.owe = this.sl = this.cine = this.smush = null; if (this.rs && !first) { c = { lane: 0, i: this.rs }; this.noMb = 1.2; } /* missed the ghost power: back to just before it */ const L = this.tr.lanes[c.lane], s = L[c.i];
    this.p.copy(s.p).addScaledVector(s.U, 1.05); this.v.set(0, 0, 0); this.lane = c.lane; this.idx = c.i; this.up.set(0, 1, 0); this.F.copy(s.T); this.F.y = 0; this.F.normalize();
    this.ground = 0; this.kicked = null; this.rm = null; this.sail = null; this.airT = 0; this.launchT = 0; this.tet = null; this.pad = null; this.spr = false; this.row = 0; this.lk = null; this.jb = 0; this.cool = 0; this.flatT = 0; this.hitT = 0; this.tumT = 0; this.roofT = 0; this.hops = 0; this.offT = this.back = this.way = 0; this.line = null; this.over = null; if (this.cpCol !== undefined && !first) this.color = this.cpCol; if (!first && !this.puff && !this.shared) { let h = null; for (const q of this.tr.hints) if (q.color && q.lane === c.lane && (q.at || q.i1) > c.i && (!h || q.i < h.i)) h = q; if (h && this.color !== h.color && this.color !== RAINBOW && !this.tr.items.some(o => o.kind === 'orb' && (o.color === h.color || o.color === RAINBOW) && o.i > c.i - 2 && o.i < (h.at || h.i1))) this.color = this.cpCol = h.color; } /* never left at a checkpoint without what the road ahead needs */ this.floatT = 0; this.blinkT = 0; this.noStick = 0; this.jb = 0; this.dead = 0; this.bubble = 1; this.surf = 0; if (first && this.tr.toy) { this.sl = { q: this.tr.tubes[0], st: 1, s: 0, v: 0, t: 1, extra: 0, a: this.p.clone() }; this.arm = 'R'; }
    if (!this.shared) for (const m of this.tr.movers) { if (m.reset) m.reset(m); if (m.chain && !first && m.chain.i > c.i) m.chain.t = -1; if (m.dead && !first) { m.dead = false; m.kt = 0; } }
    if (this.shared && !first) for (const m of this.tr.movers) if (m.home !== undefined && !m.far && (m.own === undefined || m.own === this.own)) m.reset(m); /* his own lift is waiting for him again */
    this.safe = .6; this.ball = false; this.ballT = 0; this.ls = 0; this.push = 0; this.big = true; this.rad = RAD; this.puffAir = 1; this.slowT = 0;
  }
  // round again: back to the first checkpoint at the speed he came in with
  lap() { const sp = Math.max(9, this.v.length()), col = this.color; this.cpi = 0; this.rs = 0; this.reset(); if (!this.puff && this.color !== col && col !== RAINBOW) this.color = this.cpCol; this.v.copy(this.F).multiplyScalar(Math.min(22, sp)); this.go = 2.2; this.maxProg = this.tr.lanes[this.lane][this.idx].s; this.emit('again'); }
  wear(c) { if ((this.puff && !this.shared) || this.color === c) return; const old = this.color; this.color = c; if (c === RAINBOW) this.rainbow = .4; this.emit('color', c); if (c === GIANT) { this.p.addScaledVector(this.up, .5); this.emit('grow'); } else if (old === GIANT) this.emit('shrink'); }
  leap() { // a computer player that cannot get past something is put down behind it
    const L = this.tr.lanes[0]; for (let i = this.idx + 45; i < L.length - 30; i++) { let ok = true; for (let k = 0; k < 14 && ok; k++) { const s = L[i + k]; if (s.air || s.surf || s.stick || s.ride || (s.prof === 'pipe' && !this.tr.toy)) ok = false; } if (!ok) continue; const s = L[i]; this.idx = i; this.miss = 0; this.p.copy(s.p).addScaledVector(s.U, 1.05); this.F.copy(s.T).setY(0).normalize(); return; }
  }
  runnerRespawn() { // drop back in on the next clean bit of road
    const L = this.tr.lanes[0]; let i = Math.min(this.idx + 4, L.length - 20); for (; i < L.length - 16; i++) { let ok = true; for (let k = 0; k < 14; k++) { const s = L[i + k]; if (s.air || s.surf > 0 && s.surf < 9 || s.stick || s.prof === 'pipe') { ok = false; i += k; break; } } if (ok) break; }
    const s = L[i]; this.tr.cps = [{ lane: 0, i, s: s.s }]; this.cpi = 0; this.cpCol = this.color; this.reset(); this.safe = 1.5;
  }
  get mi() { const s = this.tr.lanes[this.lane][this.idx]; return this.lane && s && s.mi !== undefined ? s.mi : this.idx; }
  toMain() { const m = this.mi; this.lane = 0; this.idx = m; }
  sample() { return this.tr.lanes[this.lane][this.idx]; }
  locate() {
    const L = this.tr.lanes[this.lane]; let bi = this.idx, bd = 1e18; const a = Math.max(0, this.idx - 14), b = Math.min(L.length - 1, this.idx + (this.tet || this.launchT > 0 ? 70 : 26));
    for (let i = a; i <= b; i++) { const d = L[i].p.distanceToSquared(this.p) + Math.abs(i - this.idx) * .02; if (d < bd) { bd = d; bi = i; } } this.idx = bi; if (!this.lane && this.tr.cuts) for (const c of this.tr.cuts) { if (bi < c.i0 || bi > c.i0 + 40) continue; const S = this.tr.lanes[c.lane], m = L[bi]; let k = 0, d = 1e18; for (let j = 0; j < 44 && j < S.length; j++) { const e = S[j].p.distanceToSquared(this.p); if (e < d) { d = e; k = j; } } if (d + 4 < m.p.distanceToSquared(this.p) && Math.abs(_d3.subVectors(this.p, S[k].p).dot(S[k].R)) < 4.5) { this.lane = c.lane; this.idx = k; return S[k]; } } if (this.lane) { const s = L[bi], M = this.tr.lanes[0], q = M[s.mi]; if (bi >= L.length - 3 || (this.airT > .25 && q && this.launchT <= 0 && _d3.subVectors(this.p, s.p).dot(s.U) < -1.6 && !this.stuck)) { this.lane = 0; this.idx = s.mi; return this.locate(); } } return L[bi];
  }
  fail(why) { if (this.dead || this.done) return; if (this.baby) { this.rescue(); return; } this.miss = (this.miss || 0) + 1; this.sl = this.cine = null; if (this.tr.tolls) this.owe = this.tr.tolls.find(q => this.idx >= q.i0 - 6 && this.idx < q.i1 + 14) || null; this.dead = 1; this.why = why; this.emit('fail', why); }
  // ---- The gecko: for the youngest players. Every swipe, in any direction, buys a few seconds in which he drives himself, and drives well. No swipes, no going.
  nanny(dt, inp) {
    const L = this.tr.lanes[this.lane], s = L[this.idx], sw = inp.slash || inp.flick || Math.hypot(inp.x || 0, inp.y || 0) > .3; if (sw && !this.done) { if (this.go <= 0) this.gear = 0; if (!(this.gsT > this.t)) { this.gear = Math.min(2, (this.gear ?? -1) + (this.go > 0 ? 1 : 0)); } this.gsT = this.t + .15; this.go = 2.2; } else this.go = Math.max(0, this.go - dt); /* one swipe sets him rolling, the second and third make him quicker */
    let busy = s.stick || s.air || this.airT > .2 || this.launchT > 0 || this.tet || this.stuck > 1 || (s.prof === 'pipe' && !this.tr.toy); if (s.ride && this.carry && this.carry.lengthSq() > .5) busy = true; if (!busy && this.v.length() > 9) for (let k = 1; k < 16; k++) { const q = L[Math.min(L.length - 1, this.idx + k)]; if (q.air || q.stick) { busy = true; break; } }
    this.on = this.go > 0 || !!busy; const none = { x: 0, y: 0 }; if (this.done) return none; if (!this.on) { const vu = this.v.dot(this.up); this.v.addScaledVector(this.up, -vu); const k = Math.exp(-dt * 3.4); this.v.multiplyScalar(this.v.length() < .7 ? 0 : k).addScaledVector(this.up, vu); return none; } /* he rolls to a stop, also on a slope */
    const o = chamBot(this, this.bm); if (inp.tap && this.airT < .16 && !s.ride && !this.stuck) o.tap = true; let fast = 0; for (let k = 0; k < 14; k++) { const q = L[Math.min(L.length - 1, this.idx + k)]; if (q.stick || q.surf === BOOST) fast = 38; if (q.air) fast = Math.max(fast, 22); if (q.ride) { fast = 0; break; } }
    if (fast && this.ground > 0) { const vt = this.v.dot(s.T); if (vt < fast) this.v.addScaledVector(s.T, Math.min(fast - vt, 55 * dt)); }
    if (s.prof !== 'pipe' && this.ground > 0) for (let k = 2; k < 27; k += 4) if (L[Math.min(L.length - 1, this.idx + k)].prof === 'pipe') { const l = _a.subVectors(this.p, s.p).dot(s.R); if (Math.abs(l) > 1.5) this.p.addScaledVector(s.R, -Math.sign(l) * Math.min(Math.abs(l) - 1.5, 7 * dt)); break; } /* into a half-pipe through the middle, never off its lip */
    if (s.prof === 'pipe' && this.ground > 0 && this.v.length() > (this.tr.toy ? 36 : 28)) this.v.multiplyScalar(Math.exp(-1.6 * dt));
    if (this.ground > 0 && !this.stuck && s.prof !== 'pipe' && !this.carry) this.zoom(dt, L, s, o); return o;
  }
  // The gecko is quick: flat out on anything open, easing off only for bends, crests, lifts and jumps. He turns by himself, so speed costs the player nothing
  zoom(dt, L, s, o) {
    const at = k => L[Math.min(L.length - 1, this.idx + k)], sp = this.v.length(); const top = (this.shared ? 38 : GECKO) * [.55, .78, 1][this.gear || 0]; let want = top; for (let k = 3; k < 54; k += 3) { const q = at(k), p = at(k - 3); if (q.ride) { want = Math.min(want, 5 + k * .45); break; } if (q.air || q.stick || q.prof === 'pipe') { want = Math.min(want, (q.prof === 'pipe' ? 23 : 32) + k * .55); break; } const h = Math.hypot(p.T.x, p.T.z) * Math.hypot(q.T.x, q.T.z) || 1, b = Math.acos(cl((p.T.x * q.T.x + p.T.z * q.T.z) / h, -1, 1)) / 3; if (b > .004) want = Math.min(want, Math.sqrt(95 / b) + k * .34); const c = (p.T.y - q.T.y) / 3; if (c > .006) want = Math.min(want, Math.sqrt(48 / c) + k * .3); }
    for (const m of this.tr.movers) if (m.home !== undefined && this.idx > m.home - 40 && this.idx < m.home + 3) return; const vt = this.v.dot(s.T); if (vt < 3) return; if (want > Math.min(26, top - 1)) { if (o.slash && o.slash.y < 0) o.slash = null; if (vt < want) this.v.addScaledVector(s.T, Math.min(want - vt, 70 * dt)); }
    if (sp > want + 4) this.v.addScaledVector(s.T, -Math.min(sp - want, 80 * dt)); const t = at(Math.round(4 + sp * .16)), n = _a.copy(t.p).addScaledVector(t.R, cl(_b.subVectors(this.p, s.p).dot(s.R), -2.5, 2.5) * .6).sub(this.p); n.addScaledVector(this.up, -n.dot(this.up)); if (n.lengthSq() < 4) return; n.normalize(); const vu = this.v.dot(this.up); _d.copy(this.v).addScaledVector(this.up, -vu); const q = _d.length(); _d.lerp(n.multiplyScalar(q), Math.min(1, dt * 7)); if (_d.lengthSq() > 1) _d.setLength(q); this.v.copy(_d).addScaledVector(this.up, vu);
  }
  // an edge he cannot go over
  // The big swirls of the marble run: the outer wall leans in at the top, so speed alone does not carry him over it
  lip(q) { if (q.air || q.stick || !/red|basin/.test(q.id || '')) return; _a.subVectors(this.p, q.p); const x = _a.dot(q.R), y = _a.dot(q.U), m = q.w / 2 - this.rad - .05, sg = Math.sign(x); if (Math.abs(x) > q.w / 2 + 3 || y < q.w * .28 || y > q.w) return; if (Math.abs(x) > m) this.p.addScaledVector(q.R, sg * m - x); const o = this.v.dot(q.R) * sg, u = this.v.dot(q.U), top = q.w / 2 + 1.2; if (o > 0) this.v.addScaledVector(q.R, -sg * o); if (y > top && u > 0) this.v.addScaledVector(q.U, -u); }
  // Leaning on something and swiping forward without getting anywhere: after a few seconds he is let through
  budge(inp) { if (inp.slash && inp.slash.y > 0) this.nw = (this.nw || 0) + 1; const s = this.sample(); if (!this.nb || Math.abs(s.s - this.nb.s) > 3 || this.tet || s.ride) { this.nb = { s: s.s, t: this.t }; this.nw = 0; return; } if (this.t - this.nb.t > 3 && this.nw > 3) { this.v.addScaledVector(s.T, 24).addScaledVector(s.U, 4); this.p.addScaledVector(s.U, .3).addScaledVector(s.R, -_a.subVectors(this.p, s.p).dot(s.R) * .4); this.nb = null; } }
  fence() { const s = this.sample(); if (s.air || s.ride || s.prof === 'pipe' || this.tet || this.launchT > 0 || this.stuck) return; _a.subVectors(this.p, s.p); const h = _a.dot(s.U), l = _a.dot(s.R), m = s.w / 2 - .95; if (h < -1.5 || h > 12 || Math.abs(l) <= m || Math.abs(l) > m + 6) return; const sg = Math.sign(l); if (!this.baby && Math.abs(s.hold) === 2 && s.hold * sg < 0) return; /* held on the outside only */ this.p.addScaledVector(s.R, sg * m - l); const vn = this.v.dot(s.R) * sg; if (vn > 0) this.v.addScaledVector(s.R, -sg * vn); }
  // and if something does go wrong, he sails through the air to the next good piece of road
  rescue() {
    if (this.fly) return; const L = this.tr.lanes[0], ok = i => { for (let k = -2; k < 7; k++) { const q = L[i + k]; if (!q || q.air || q.stick || q.ride || (q.prof === 'pipe' && !this.tr.toy)) return false; } return true; }; let i = Math.min(L.length - 9, (this.lane ? this.tr.cps[this.cpi].i : this.idx) + 6); while (i < L.length - 9 && !ok(i)) i++; const q = L[i], to = q.p.clone().addScaledVector(q.U, 1.1), d = to.distanceTo(this.p); this.fly = { a: this.p.clone(), b: to, i, t: 0, T: cl(d / 34, .8, 2.4), h: cl(d * .16, 4, 16) }; this.tet = null; this.launchT = 0; this.tumT = 0; this.stuck = 0; this.emit('rescue');
  }
  glide(dt) {
    const f = this.fly; f.t += dt; const u = Math.min(1, f.t / f.T), e = u * u * (3 - 2 * u); _d.copy(this.p); this.p.lerpVectors(f.a, f.b, e); this.p.y += Math.sin(u * Math.PI) * f.h; this.v.subVectors(this.p, _d).divideScalar(dt); this.airT = .3; this.ground = 0; this.ball = true; this.up.lerp(Y, Math.min(1, dt * 8)).normalize(); const L = this.tr.lanes[0], q = L[f.i]; turnTo(this.F, q.T, this.up, dt * 6); this.Rt.crossVectors(this.F, this.up); if (u < 1) return;
    this.fly = null; this.lane = 0; this.idx = f.i; this.v.copy(q.T).multiplyScalar(this.go > 0 ? 14 : 2); this.airT = 0; this.sink = 0; this.roofT = 0; this.jam = 0; this.noStick = 0; this.bm = {}; this.maxProg = Math.max(this.maxProg, q.s); this.emit('land', .4);
    for (let i = this.cpi + 1; i < this.tr.cps.length; i++) if (!this.tr.cps[i].lane && this.idx >= this.tr.cps[i].i) { this.cpi = i; this.cpCol = this.color; this.emit('cp', i); }
  }
  // Flying. Speed and height trade: pull back (swipe or hold up) and he climbs and slows, push forward and he dives and gathers speed; what he
  // gains in a dive he can spend on a climb. Left to himself he comes down the glide slope and makes the deck. Holding to a side banks him round.
  soar(dt, inp) {
    const z = this.sail, L = this.tr.lanes[this.lane], HW = 11; this.t += dt; z.t = (z.t || 0) + dt;
    const sw = inp.slash || inp.flick; if (sw) { z.lv += (sw.x || 0) * 8; if (Math.abs(sw.y || 0) > .35) z.push = Math.max(-1, Math.min(1, sw.y * 1.3)); }
    z.push = (z.push || 0) * Math.exp(-1.0 * dt); const stick = inp.sy || 0, want = Math.max(-1, Math.min(1, z.push + stick)); z.pitch += (want - z.pitch) * Math.min(1, dt * 4);
    // across: he rolls into it, and the roll carries him over. Near the edge the air pushes back
    const ax = (inp.x || 0) * 34 - z.lv * 2.1 - (Math.abs(z.lat) > HW - 3 ? Math.sign(z.lat) * (Math.abs(z.lat) - HW + 3) * 14 : 0); z.lv += ax * dt; z.lat = Math.max(-HW - 1, Math.min(HW + 1, z.lat + z.lv * dt)); z.bank += (Math.max(-.62, Math.min(.62, z.lv * .055 + (inp.x || 0) * .18)) - z.bank) * Math.min(1, dt * 6);
    const left = z.d1 - z.d, k = Math.min(1, Math.max(0, (z.d - z.d0) / (z.d1 - z.d0))); if (left < 45 && Math.abs(z.lat) > 5) { z.lat += (Math.sign(z.lat) * 5 - z.lat) * Math.min(1, dt * 2.2); }
    // up and down: towards the slope he would glide, bent by the stick; the energy comes out of, or goes into, his speed
    const slope = z.deck + 1.6 + (z.y0 + 3 - z.deck) * Math.pow(1 - k, 1.05), off = z.y - slope, free = Math.min(1, left / 40), aim = -(z.y0 + 3 - z.deck) / (z.d1 - z.d0) * z.vf + z.pitch * (z.pitch > 0 ? 9 : 13) * free * (z.pitch > 0 ? Math.min(1, Math.max(0, (z.vf - 13) / 8)) : 1) - off * (off > 0 ? .28 + .9 * (1 - free) : .55 + 1.2 * (1 - free));
    z.vy += (aim - z.vy) * Math.min(1, dt * 3.2); z.vf += ((24 - z.vf) * .22 - 14 * (z.vy + 3.2) / Math.max(14, z.vf) * .75) * dt; z.vf = Math.max(13, Math.min(38, z.vf)); z.y += z.vy * dt; z.d += z.vf * dt; const over = z.d > z.d1 - 8;
    let i = this.idx; while (i < L.length - 2 && L[i + 1].s <= z.d) i++; this.idx = i; const q = L[i], q2 = L[i + 1], u = Math.max(0, Math.min(1, (z.d - q.s) / Math.max(.01, q2.s - q.s)));
    if (z.d < z.d1 - 6 && z.y < z.deck + 2.2) { z.y = z.deck + 2.2; z.vy = Math.max(0, z.vy); }
    _d.copy(this.p); this.p.lerpVectors(q.p, q2.p, u).addScaledVector(q.R, z.lat); this.p.y = z.y; this.v.subVectors(this.p, _d).divideScalar(dt); this.airT = .3; this.ground = 0; this.ball = false; this.floatT = this.puff ? 0 : 1; this.F.copy(q.T); this.Rt.copy(q.R); this.eye = _eye.set(0, 1, 0).addScaledVector(q.R, z.bank * .22).normalize();
    this.up.lerp(_t3.set(0, 1, 0).addScaledVector(q.R, Math.tan(z.bank)).addScaledVector(q.T, Math.max(-.5, Math.min(.5, -z.vy * .035))).normalize(), Math.min(1, dt * 9)).normalize();
    for (const it of this.tr.items) if (!it.got && it.kind !== 'orb' && it.p.distanceToSquared(this.p) < 12) { it.got = true; this.emit('item', it); }
    z.hit = Math.max(0, z.hit - dt); if (!z.hit && !this.baby) for (const h of this.tr.hazards || []) { if (Math.abs(h.s - z.d) > 14) continue; birdAt(h, this.t); const dx = this.p.x - h.p.x, dz = this.p.z - h.p.z, dy = this.p.y - h.p.y, on = h.kind === 'peak' ? h.ball ? dx * dx + dz * dz + dy * dy < 20 : this.p.y < h.o.y && Math.hypot(dx, dz) < Math.min(5, 1.2 + (h.o.y - this.p.y) * .13) : dx * dx + dz * dz + dy * dy < 6; if (on) { z.hit = 1.2; z.vf *= h.kind === 'peak' ? .72 : .82; z.vy = h.kind === 'peak' ? 4 : -4; z.lv = (dx * q.R.x + dz * q.R.z >= 0 ? 1 : -1) * 13; this.emit('bump', h); break; } }
    if (z.d >= z.d1 + .5 && z.y - z.deck < 2.2) { const vf = Math.min(26, z.vf); this.sail = null; this.eye = null; this.floatT = 0; this.up.set(0, 1, 0); this.p.y = z.deck + 1.05; this.v.copy(q.T).multiplyScalar(vf).addScaledVector(q.R, z.lv * .4); this.airT = 0; this.roofT = 0; this.maxProg = Math.max(this.maxProg, q.s); this.emit('land', .5); return; }
    if (z.d > z.d1 - 3) z.vy = Math.min(z.vy, -(z.y - z.deck - .9) * 3.5);
    if (z.d > z.d1 + 26) { this.sail = null; this.eye = null; this.floatT = 0; }
  }
  step(dt, inp) {
    if (this.baby) { if (this.fly) { this.t += dt; if (inp.slash || inp.flick) this.go = 2.2; this.glide(dt); return; } inp = this.nanny(dt, inp); }
    { // a loop takes him: a run-up boost before it, then round on its own with nothing to press
      const L = this.tr.lanes[this.lane]; let near = -1; for (let k = 0; k < 36; k++) if (L[this.idx + k]?.loop) { near = k; break; }
      if (near >= 0 && !this.tet && !this.sl && !this.sail && !this.fly && !this.done && !(this.dead > 0)) { const q = L[this.idx], vt = this.v.dot(q.T);
        if (this.airT < .2) { if (vt < LOOPV) this.v.addScaledVector(q.T, Math.min(LOOPV - vt, 100 * dt)); if (!(this.lpt > this.t)) this.emit('boost'); this.lpt = this.t + 1; this.bst = this.t; }
        if (near < 14) { inp = { ...inp, x: 0, y: 0, slash: null, flick: null, tap: false }; const lat = _a.subVectors(this.p, q.p).dot(q.R); this.v.addScaledVector(q.R, -(this.v.dot(q.R) + lat * 3) * Math.min(1, dt * 5)); } }
      else if (near < 0 && !this.tet && !this.sl && !this.sail && !this.fly && this.airT < .25) { let out = -1; for (let k = 1; k < 30; k++) if (L[this.idx - k]?.loop) { out = k; break; }
        if (out > 0) { const q = L[this.idx], vt = this.v.dot(q.T), lat = _a.subVectors(this.p, q.p).dot(q.R); if (vt > 27) this.v.addScaledVector(q.T, -Math.min(vt - 27, 45 * dt)); this.v.addScaledVector(q.R, -(this.v.dot(q.R) + lat * 2) * Math.min(1, dt * 4)); } } }
    if (!this.baby && !this.tr.toy && !this.tet && !this.sl && !this.sail && !this.fly && !this.done && !this.stuck && !(this.dead > 0) && !(this.slowT > 0) && !(this.launchT > 0) && this.airT < 1.2) { // once he is rolling he does not dawdle: 60 km/h at least, unless she brakes
      const L = this.tr.lanes[this.lane], q = L[this.idx], vt = this.v.dot(q.T); if (vt > 8 && vt < FLOOR && q.prof !== 'pipe' && !q.stick && ![0, 6, 12].some(k => L[this.idx + k]?.ride)) this.v.addScaledVector(q.T, Math.min(FLOOR - vt, 40 * dt)); }
    if (this.color === RAINBOW && !this.puff) this.rainbow = Math.max(this.rainbow, .4); this.t += dt; const tr = this.tr, rb = this.rainbow > 0; if (rb) { this.rainbow -= dt; if (this.rainbow <= 0) this.emit('rainbowEnd'); }
    if (this.dead) { this.v.y -= G * dt; _d3.copy(this.p); this.p.addScaledVector(this.v, dt * .6); if (this.why !== 'spicy') { this.dead = 0; this.floor(_d3); this.dead = 1; } /* even then the road stays solid */ return; }
    if (!this.sail && !this.lane) { const L = this.tr.lanes[0]; let j = this.idx; if (!L[j].sail && L[j + 2] && L[j + 2].sail) j += 2; if (L[j].sail) { let a = j, b = j; while (L[a - 1] && L[a - 1].sail) a--; while (L[b + 1] && L[b + 1].sail) b++; if (b - this.idx > 12) { const d = L[this.idx].s, q = L[a], vf = Math.max(17, this.v.dot(q.T)); this.sail = { d, d0: d, d1: L[b].s + 1, deck: L[b].p.y, y: this.p.y, y0: this.p.y, vf, vy: 6, lat: Math.max(-6, Math.min(6, _d.subVectors(this.p, L[this.idx].p).dot(q.R))), lv: 0, pitch: 0, bank: 0, push: 0, hit: 0 }; this.emit('sail'); } } }
    if (this.rm) { this.ramStep(dt); return; }
    if (this.sail) { this.soar(dt, inp); return; }
    if (this.sl) { this.sl.q ? this.tube(dt, inp) : this.whirl(dt, inp); return; } this.eye = null; if (this.smush) { this.squash(dt); this.eye = this.sample().U; return; } if (tr.funnels && !this.lane) for (const f of tr.funnels) if (this.idx >= f.i0 - 5 && this.idx <= f.i1 + 2) { const dx = this.p.x - f.c.x, dz = this.p.z - f.c.z, d = Math.hypot(dx, dz); if (d < f.R + 2.5 && dx * f.T.x + dz * f.T.z > -.5 /* he has run off the end of the road */ && Math.abs(this.p.y - f.c.y) < 7) { const l = this.v.dot(f.S), sg = Math.abs(l) > .6 ? Math.sign(l) : dx * f.S.x + dz * f.S.z > 0 ? 1 : -1; this.sl = { f, k: 0, t: 0, u: 0, sg, r0: d, a: Math.atan2(dx * f.S.x + dz * f.S.z, dx * f.T.x + dz * f.T.z), y0: this.p.y }; this.tet = null; this.launchT = 0; this.tumT = this.flatT = 0; this.emit('funnel', f); this.whirl(dt, inp); return; } }
    const s = this.locate(); if (tr.tubes && s.air && s.tube && this.tubeIn()) { this.tube(dt, inp); return; } const lanes = tr.lanes[this.lane], s2 = lanes[Math.min(lanes.length - 1, this.idx + 1)];
    if (this.slowT > 0) this.slowT -= dt; if (this.ls) this.ls *= Math.exp(-dt * 3.2); if (this.push > 0) this.push -= dt * .7; if (this.cool > 0) this.cool -= dt; if (this.noStick > 0) this.noStick -= dt; if (this.safe > 0) this.safe -= dt; if (this.hitT > 0) this.hitT -= dt; if (this.tumT > 0) { this.tumT -= dt; if (this.ground > 0 && this.t - this.tum0 > .25) this.tumT = 0; } if (this.over && (this.overT -= dt) <= 0) this.over = null; if (this.flatT > 0) { this.flatT -= dt; const m = this.duckAhead(2.2, 1.6); if (m) this.flatT = Math.max(this.flatT, .1); if (this.flatT <= 0) this.emit('unflat'); }
    if (this.puff) { const tr0 = this.big ? (this.color === GIANT ? 1.7 : RAD) : .44; this.rad += cl(tr0 - this.rad, -dt * 7, dt * 9); if (inp.toggle || inp.tap) this.toggle(); } else { const g0 = this.color === GIANT ? 1.9 + .2 * this.L(GIANT) : 1; this.rad += cl(g0 - this.rad, -dt * 4, dt * 4); if (inp.tap) this.tap(); }
    // which way is down?
    let gx = 1, stuck = 0; const rel = _a.subVectors(this.p, s.p), hgt = rel.dot(s.U), lat = rel.dot(s.R);
    if (s.push && this.ground > 0) { const vt = this.v.dot(s.T); if (vt > 4 && vt < s.push) this.v.addScaledVector(s.T, Math.min(s.push - vt, 70 * dt)); }
    // A loop holds nobody. Only his own speed presses him to the road, and too slow over the top he drops off it
    if (s.loop && this.noStick <= 0 && s.U.y < .2 && this.airT < .2) { const vt = this.v.dot(s.T); if (vt * vt / s.loop < -G * s.U.y * .55 || (s.U.y < -.3 && vt < 5)) { this.noStick = .8; this.emit('slip'); } }
    const canStick = s.stick === 1 || (s.stick === 2 && this.has(ORANGE)) || (s.stick === 3 && this.has(ORANGE));
    const fast = s.side || s.stick !== 1 || this.has(ORANGE) || s.U.y > .4 || this.v.length() > 10;
    if (canStick && fast && this.noStick <= 0 && hgt > -1 && hgt < (s.stick === 1 ? 4 : 3.4) && Math.abs(lat) < s.w / 2 + (s.stick === 1 ? 2 : s.stick === 3 ? 1.5 : .3)) { stuck = s.stick; const along = cl(rel.dot(s.T), 0, 1); this.up.copy(s.U).lerp(s2.U, along).normalize(); gx = stuck === 1 ? 2.4 : 1.6; }
    else if (this.up.y < .9999) { this.up.lerp(Y, Math.min(1, dt * 14)); if (this.up.dot(Y) < -.98) this.up.x += .05; this.up.normalize(); if (this.up.y > .9995) this.up.copy(Y); }
    this.stuck = stuck; if (stuck === 1 && (s.U.y < .8 || s.side)) { this.v.addScaledVector(s.R, -(this.v.dot(s.R) + lat * (s.side ? 3 : s.loop ? .25 : 1.6)) * Math.min(1, dt * (s.side ? 8 : s.loop ? 1.5 : 5))); if (s.side && hgt > this.rad + .12) { const o = this.v.dot(s.U); if (o > -7) this.v.addScaledVector(s.U, -(o + 7) * Math.min(1, dt * 12)); } } /* a side road never lets go of him where it bends away */
    if (s.stick === 1 && !stuck && s.U.y < .75 && this.v.length() < 5) { this.jam = (this.jam || 0) + dt; if (this.jam > 1.1) { this.jam = 0; this.fail('fall'); } } else this.jam = 0; // wedged in a twist with no speed: back to the checkpoint
    // facing frame follows the road
    const ahead = lanes[Math.min(lanes.length - 1, this.idx + (stuck ? 2 : 5))]; this.facing(dt, s, lanes, ahead, stuck);
    this.F.addScaledVector(this.up, -this.F.dot(this.up)).normalize(); this.Rt.crossVectors(this.F, this.up);
    // gravity
    let g = G * gx; const floaty = this.has(INDIGO) && !stuck;
    if (this.puff && !stuck) g *= this.big ? .92 : 1.12;
    if (floaty) g *= .6 - .04 * this.L(INDIGO); if (!this.puff && this.color === METAL && !stuck) g *= 1.12;
    const airborneCtl = this.launchT > 0;
    if (airborneCtl) { this.launchT -= dt; g = G; if (this.line) { const e = _a.subVectors(this.p, this.line.p).dot(this.line.s), k = e * (1 - Math.exp(-dt * 5)); this.p.addScaledVector(this.line.s, -k); if (this.launchT <= 0) this.line = null; } }
    const pressed = inp.held && !this.wasHeld; this.wasHeld = !!inp.held; if (pressed && !this.puff && !this.baby && !this.tet && this.launchT <= 0 && !(this.airT < .16) && this.stuck !== 2) { const h = this.nearHook(); if (h) { this.tet = this.grab(h); this.tet.byPress = true; this.noStick = .5; this.emit('tongue', h); } }
    if (this.tet) { // tongue tether: a rope with a chameleon on the end
      const z = this.tet; z.t += dt; if (inp.held) z.hold = (z.hold || 0) + dt; else if (z.hold > .25) { z.rel = z.letgo = true; } const holding = inp.held && z.hold > .25; if (z.h.round) this.whip(z, dt); else { // the rope holds, gravity swings him. He reels a little in at the bottom, which is what makes a swing go higher
        _c.subVectors(this.p, z.h.pos); const fwd = _c.dot(z.d), vf = this.v.dot(z.d), sw = inp.slash || inp.flick; if (fwd < 2) z.L = Math.max(11, z.L - 13 * dt); if (sw && sw.y > 0 && z.t - (z.sw || -9) > .25) { z.sw = z.t; this.v.addScaledVector(z.d, 4); } if (vf < 15) this.v.addScaledVector(z.d, 14 * dt); _d.copy(this.v).addScaledVector(z.d, -vf).setY(0); this.v.addScaledVector(_d, -Math.min(1, dt * 2.5));
        if ((z.rel && z.t > .15) || (!holding && (fwd > z.L * .7 || (fwd > 1 && vf < 5))) || z.t > (holding ? 8 : 3.5)) { this.tet = null; if (fwd > -4) this.aim(z.h.land, .5, 1.7); this.emit('fling'); } }
    }
    if (this.tet && this.tet.h.round) g = 0; if (this.blinkT > 0) { this.blinkT -= dt; g = 0; if (this.blinkT <= 0) this.v.multiplyScalar(.38); }
    const gnd = this.ground > 0, cork = stuck === 1 && (s.cork || Math.abs(s.T.y) < .06 && !s.side) && s.U.y < .97;
    if (stuck === 1 && g > 0) { this.v.y -= G * (cork ? .12 : s.gv) * dt; this.v.addScaledVector(this.up, -(cork ? 70 : 24) * dt); if (cork) { const vt = this.v.dot(s.T); if (vt > 8 && vt < 16) this.v.addScaledVector(s.T, Math.min(16 - vt, 50 * dt)); } } else this.v.addScaledVector(this.up, -g * dt);
    this.floatT = this.has(INDIGO) && !this.puff && this.airT > .15 && this.rainbow <= 0 ? 1 : 0;
    const n = gnd ? this.cn : Y, rolls = this.puff ? this.big : this.ball; // a rolling ball spends 2/7 of the slope's pull on spin
    if (gnd && rolls && !cork && (stuck < 2)) { this.v.y += G * 2 / 7 * dt; this.v.addScaledVector(n, -G * 2 / 7 * n.y * dt); }
    // steering
    if ((!airborneCtl || this.spr) && !this.tet && this.blinkT <= 0) {
      if (inp.slash) this.slash(inp.slash, gnd, stuck);
      if (this.hd && gnd && !stuck && (!this.puff || this.big)) { const vu = this.v.dot(this.up); _d.copy(this.v).addScaledVector(this.up, -vu); const q = _d.length(), al = q > 1 ? _d.dot(this.hd) / q : 0; if (q > 1 && al > -.2 && al < .9999) { const an = Math.acos(cl(al, -1, 1)), tn = Math.min(an, (this.ball || this.puff ? 2.3 : 4.2) * dt), sd = Math.sign(_b.crossVectors(_d, this.hd).dot(this.up)) || 1; _d.applyAxisAngle(this.up, sd * tn); this.v.copy(_d).addScaledVector(this.up, vu); } } // the mouse bends the way he is already going; it never adds speed
      this.assist(dt, s, lanes, gnd, stuck);
      const or = this.has(ORANGE), sp0 = this.v.length();
      if (this.puff) this.swim(dt, inp, s, gnd, stuck, lat);
      else this.move(dt, inp, s, gnd, stuck, lat, or);
    }
    if (this.jb > 0) { this.jb -= dt; if (!airborneCtl && !this.puff && this.airT < .16) this.jump(); }
    // movers
    if (!this.shared) for (const m of tr.movers) { if (m.dead || !m.upd) continue; if (m.pos.distanceToSquared(this.p) > 32000 && !m.chain) continue; _d.copy(m.pos); m.upd(m, dt, this); m.pv = m.pv || new V3(); m.pv.copy(m.vel); m.vel.copy(m.pos).sub(_d).divideScalar(dt); m.touch0 = m.touch; m.touch = false; }
    if (tr.chains && !this.shared) for (const c of tr.chains) { if (c.t >= 0) c.t += dt; else if (c.lane === this.lane && this.idx >= c.i && this.idx < c.i + 60) { c.t = 0; this.emit('chain'); } }
    // integrate + collide
    if (this.tet && !this.tet.h.round) { const z = this.tet; _c.copy(this.p).addScaledVector(this.v, dt).sub(z.h.pos); const d = _c.length(); if (d > z.L) { _c.divideScalar(d); const vo = this.v.dot(_c); if (vo > 0) this.v.addScaledVector(_c, -vo); this.p.addScaledVector(_c, -Math.min(d - z.L, 26 * dt)); } }
    _d.copy(this.p); _d3.copy(_d); this.p.addScaledVector(this.v, dt); if (this.ground > 0) this.ground -= dt; this.airT += dt; this.carry = null;
    this.surf = 0; this.collide(tr, s, dt); this.floor(_d3); if (this.fly) return; if (this.baby || this.sample().hold) this.fence(); /* the railings of an upper deck hold him */
    // rolling look
    _c.subVectors(this.p, _d); if (this.carry) _c.addScaledVector(this.carry, -dt); _c.addScaledVector(this.up, -_c.dot(this.up)); const dl = _c.length(); if (dl > 1e-5) { _b.crossVectors(this.up, _c).normalize(); this.spin.premultiply(_q.setFromAxisAngle(_b, dl / Math.max(.6, this.rad))); if ((this.nq = (this.nq || 0) + 1) % 60 === 0) this.spin.normalize(); }
    // launchers
    if (this.pad) { // on the mat: it gives under him, then throws him. How high is up to the pad, how far is up to the speed he brought
      const q = this.pad, l = q.l; q.t += dt; const u = Math.min(1, q.t / .24), h = Math.min(1, u * 3), w = u < .22 ? 0 : (u - .22) / .78, y = q.y0 + (l.p.y + .62 + this.rad - q.y0) * h * (2 - h) - q.dip * Math.sin(w * Math.PI); this.p.y = y; this.v.y = 0; this.ground = .05; this.airT = 0; q.d = q.dip * Math.sin(w * Math.PI);
      if (u >= 1) { this.pad = null; const T = l.t, need = _c.subVectors(l.to, this.p).setY(0).length() / T, dir = _c.normalize(), own = this.v.dot(dir), side = _d.copy(this.v).setY(0).addScaledVector(dir, -own); if (side.length() > 5) side.setLength(5); const f = this.puff || this.baby ? need : own < need * .3 ? Math.max(own * 1.3, need * .78) : cl(own, need * .93, need * 1.13), vy = (l.to.y - this.p.y) / T + .5 * G * T; this.v.copy(dir).multiplyScalar(f); if (!this.puff) this.v.addScaledVector(side, .6); this.v.y = vy; this.launchT = T * .96; this.spr = !this.puff && !this.baby; this.ground = 0; this.airT = .2; this.noStick = .3; this.line = null;
        if (this.puff && l.p.distanceToSquared(l.to) > 100) this.line = { p: l.p.clone(), s: dir.clone().cross(Y) }; /* the pufferfish keeps to the pad's middle line, so he meets the window wherever he stepped on */ this.emit('launch', l); } }
    else for (const l of tr.launchers) if (this.launchT <= 0 && l.p.distanceToSquared(this.p) < (l.w * l.w * .25 + 5) && Math.abs(_c.subVectors(this.p, l.p).dot(s.T)) < Math.max(2.2, l.w * .3) && this.p.y - l.p.y < this.rad + .9 && this.p.y > l.p.y - 1) { if (!l.color || this.has(l.color)) { this.pad = { l, t: 0, d: 0, y0: this.p.y, dip: cl(.42 - this.v.y * .01, .42, .55) }; this.tumT = 0; this.emit('land', .5); break; } else if (!this.runner) { if (this.v.y < 4) { this.v.y = 9; this.emit('wrong', l.color); } } }
    if (tr.kicks && !this.tet && !this.stuck && !this.baby) for (const k of tr.kicks) { _c.subVectors(this.p, k.p); const d = _c.dot(k.n); if (d < (k.low ? -1.2 : -.4) || d > this.rad + .55 || (this.airT <= .08 && !k.low) || Math.abs(_c.dot(k.T)) > k.hw + (k.low ? 1.6 : .7) || Math.abs(_c.dot(k.U)) > k.hh + .8 || (this.lk === k && this.t - this.lkT < .5) || this.v.dot(k.n) > 3 || this.v.dot(k.T) < (k.low ? -1 : 2)) continue; this.lk = k; this.lkT = this.t; this.launchT = 0; this.ballistic(k.to, k.t); this.line = null; this.emit('kick', k); break; }
    // pickups
    const rch = 1 + this.rad + (this.rainbow > 0 ? this.arms ? 8 : 5 : this.baby ? 4 : 0);
    for (const it of tr.items) { if (it.got) continue; if (it.kind === 'orb') { if (this.baby) continue; if ((this.shared ? !(it.off > this.t) : !this.puff) && it.p.distanceToSquared(this.p) < (1.8 + this.rad) ** 2) { if (this.color !== it.color) { it.off = this.t + (this.shared ? it.toll ? 3.4 : 5 : 1.6); this.wear(it.color); this.emit('item', it); } } continue; } const d = it.p.distanceToSquared(this.p); if (d < (it.kind === 'chil' ? rch * rch : this.baby ? 100 : this.arms && this.rainbow > 0 ? 64 : 6.5)) { it.got = true; this.emit('item', it); } }
    if (tr.ramps && !this.lane) for (const r of tr.ramps) { if (this.idx < r.i || this.idx > r.i + 3 || this.kicked === r || (r.boss && this.again && this.again())) continue; const q = tr.lanes[0][r.i]; _a.subVectors(this.p, q.p); const vt = this.v.dot(q.T); if (this.airT < .2 && vt > 9 && Math.abs(_a.dot(q.R) - r.lat) < 3.1 && _a.dot(q.U) < this.rad + 1) { this.kicked = r; this.v.addScaledVector(q.U, Math.min(11, 3.5 + vt * .22) - this.v.dot(q.U)); this.p.addScaledVector(q.U, .35); this.airT = 1; this.ground = 0; this.noStick = .35; this.emit('jump'); } }
    if (tr.sal) this.hop(dt);
    if (tr.mb) { this.meet(dt); this.postHit(); } if (tr.toy) { const q = this.sample(); if (this.ground > 0 && !q.stick && !q.air) { const L = tr.lanes[0]; let ok = q.safe || !q.brk; for (let k = 1; k < 9 && ok; k++) if (L[this.idx + k].air || L[this.idx + k].stick) ok = false; if (ok && this.v.length() < 60 && Math.abs(_a.subVectors(this.p, q.p).dot(q.R)) < q.w * .4) this.rs = this.idx + 1; } this.lip(q); if (this.astray || (this.p.y < q.p.y - 12 && this.airT > .3) || this.p.distanceToSquared(q.p) > 900) { this.astray = 0; return this.fail('fall'); } }
    // checkpoints, goal, falling
    for (let i = this.cpi + 1; i < tr.cps.length; i++) { const c = tr.cps[i]; if (!c.lane && this.mi >= c.i && this.ground > 0 && this.mi < c.i + 200) { this.cpi = i; this.miss = 0; this.cpCol = this.color; this.emit('cp', i); } }
    if (tr.goal && !this.done && !(this.lane === 0 && this.idx < tr.goal.i - 2)) { _c.subVectors(this.p, tr.goal.p); if (_c.dot(tr.goal.T) > 0 && _c.dot(tr.goal.T) < 8 && Math.abs(_c.dot(tr.goal.R)) < 8 && Math.abs(_c.y) < 8) { if (this.again && this.again()) this.lap(); else { this.done = true; this.emit('goal'); } } }
    this.maxProg = Math.max(this.maxProg, s.s); if (!this.shared) this.budge(inp);
    if (tr.gnd && this.ground <= 0 && this.airT > .15) { const g = tr.gnd(this.p.x, this.p.z); if (this.p.y < g + .5 && !(g <= tr.wy + .02 && this.p.y > tr.wy - .5)) return this.fail(g <= tr.wy + .02 ? 'splash' : 'fall'); } const ky = tr.killY(this.p); if (this.p.y < (ky > 1e8 ? tr.minY - 6 : ky) || (this.airT > (this.runner ? 2.2 : 3.4) && this.p.y < s.p.y - 9 && !floaty)) this.fail('fall');
    if (this.sink && this.airT > .35 && this.p.y < this.sink - 2.5) this.fail('splash');
  }
  // Salmon under him: down onto one means up again. In the air he is nudged towards the fish he is about to come down on, but the speed has to be his own.
  hop(dt) {
    if (this.ground > 0 || this.stuck || this.tet || this.dead || this.blinkT > 0) return; const S = this.tr.sal; let near = false;
    for (const m of S) { const dx = this.p.x - m.pos.x, dz = this.p.z - m.pos.z; if (dx * dx + dz * dz > 400) continue; near = true; if (m.dv > .8 || this.v.y > 2 || m.dunk > .55) continue; const c = Math.cos(m.h), s = Math.sin(m.h), x = Math.abs(dx * c - dz * s), z = Math.abs(dx * s + dz * c), y = this.p.y - m.pos.y; if (x < 1 + this.rad * .75 && z < 2.7 + this.rad * .5 && y > -.9 && y < this.rad + .35) { { const T = this.sample().T, h = Math.hypot(T.x, T.z) || 1, tx = T.x / h, tz = T.z / h, f = (this.v.x * tx + this.v.z * tz) * .92, l = (this.v.x * tz - this.v.z * tx) * .4; this.v.x = tx * f + tz * l; this.v.z = tz * f - tx * l; } /* on along the way, not off with the fish */ this.v.y = 14.4; this.airT = .25; this.noStick = .3; this.launchT = 0; this.tumT = 0; m.dunk = 1; this.hops = (this.hops || 0) + 1; this.emit('salmon', m); return; } }
    if (!near || this.launchT > 0 || this.v.y > 13) return; const y0 = S[0].pos.y > -1e8 ? this.tr.salY + this.rad : 0, D = this.v.y * this.v.y + 2 * G * (this.p.y - y0); if (D < 0) return; const T = (this.v.y + Math.sqrt(D)) / G; if (T > 1.7 || T < .05) return; const X = this.p.x + this.v.x * T, Z = this.p.z + this.v.z * T; const vh = Math.hypot(this.v.x, this.v.z); if (vh < 2.5) return; const ux = this.v.x / vh, uz = this.v.z / vh; let b = 1, bx = 0, bz = 0; for (const m of S) { if (m.dv > .8) continue; m.at(_a, T); const ex = _a.x - X, ez = _a.z - Z, al = ex * ux + ez * uz, la = ex * uz - ez * ux, d0 = (al / 6.5) ** 2 + (la / 5.8) ** 2, d = d0 > 1 ? 9 : d0 * .5 + .45 * (Math.abs((_a.x - m.cx) * m.rx + (_a.z - m.cz) * m.rz) / 22) ** 2; if (d < b) { b = d; bx = _a.x - X; bz = _a.z - Z; } } for (const q of this.tr.shores || []) { if (q.m && q.m.u < .96) continue; const P = q.m ? q.m.pos : q.p, hw = q.m ? 3.6 : q.w || 4.4, rx = X - P.x, rz = Z - P.z, l = cl(rx * q.R.x + rz * q.R.z, -hw, hw), ex = P.x + q.R.x * l - X, ez = P.z + q.R.z * l - Z, al = ex * ux + ez * uz, la = ex * uz - ez * ux, d = (al / 7.5) ** 2 + (la / 5.5) ** 2; if (d < b && (al > 0 || q.m)) { b = d; bx = ex; bz = ez; } } /* or the bank, or the deck of the ferry */
    if (b >= 1) return;
    const k = 1 / Math.max(.15, T), ax = bx * k, az = bz * k, l = Math.hypot(ax, az), q = Math.min(1, 38 * dt / Math.max(1e-4, l)); this.v.x += ax * q; this.v.z += az * q;
  }
  // The chameleon has two bodies. Curled up he is a ball: momentum, slopes, no engine to speak of. On his feet he has claws: slow, sure, climbs what the ball cannot.
  // Neither of them moves by itself: every bit of speed is a slash or a slope.
  // 1 on the flat and uphill, 0 going down a real hill: a ball that nobody pushes runs out on the flat, but never on the way down
  level() { const q = this.v.length(); return q < .5 ? 1 : cl(1 + (this.v.y / q + .02) / .12, 0, 1); }
  move(dt, inp, s, gnd, stuck, lat, or) {
    if (gnd) this.dj = 0;
    const n = this.cn, cv = gnd && this.carry; if (cv) this.v.sub(cv); const sp = this.v.length(), climb = sp > .5 ? this.v.y / sp : 0, steep = gnd && !stuck && n.y < .55, red = this.has(RED) ? 4 : 0, rolly = this.arms ? sp > 2 : this.frog && sp > 7;
    if (stuck > 1) this.ball = false;
    else if (stuck === 1) { if (!this.ball) { this.ball = true; this.emit('curl'); } }
    /* the frog rolls once he has speed, and the hamster and the goldfish are in a ball: any hill takes them along. On the flat and uphill they stop like the others */
    else if (this.ball) { if (gnd && !steep && (sp < 9 || (climb > .12 && sp < 12)) && !(climb < -.2 && sp > 6 && this.slowT <= 0) && !(rolly && climb < -.03 && n.y < .998 && sp > 1)) { this.ball = false; this.emit('uncurl'); } }
    else if (this.flatT > 0 || this.tumT > 0) { /* flat, or head over heels */ } else if (steep || sp > CURL + red || (gnd && climb < -.22 && sp > 16 && this.slowT <= 0) || (rolly && gnd && climb < -.03 && n.y < .998 && this.slowT <= 0)) { this.ball = true; this.emit('curl'); }
    if (stuck > 1) { // claws on tiles, tail round the rail
      const T = s.T, vr = this.v.dot(s.R), vt = this.v.dot(T); this.v.addScaledVector(T, -G * .42 * T.y * dt - vt * .3 * dt); if (Math.abs(vt) < 3 && Math.abs(T.y) < .5) this.v.addScaledVector(T, -vt * Math.min(1, dt * 4)); if (stuck === 3) this.v.addScaledVector(s.R, -(lat * 60 + vr * 14) * dt); else { this.v.addScaledVector(s.R, -vr * Math.min(1, dt * 3)); const ov = Math.abs(lat) - Math.max(2, s.w / 2 - 2.4); if (ov > 0) this.v.addScaledVector(s.R, -Math.sign(lat) * Math.min(60, ov * 34) * dt); } // his claws catch before the edge does
    } else if (!this.ball && gnd) { // running: a slash is a burst of steps, and he slows down when it is spent
      const vu = this.v.dot(n); _d.copy(this.v).addScaledVector(n, -vu); const q = _d.length(), dec = (3.2 + q * .42 + Math.max(0, climb) * 7) * dt * (this.flatT > 0 ? .3 : this.has(RED) ? .7 : 1); if (q > 1e-4) this.v.addScaledVector(_d, -Math.min(1, dec / q));
      this.v.y += G * dt; this.v.addScaledVector(n, -G * n.y * dt); // claws hold him on the slope
    } else { // rolling: the slope does what slopes do, the flat wears him down
      this.idle = (this.idle || 0) + dt; let k = gnd ? .11 + .62 * cl((this.idle - .9) / 2.6, 0, 1) * this.level() : .02; /* free while he is being swiped, then it runs out */ if (gnd && sp > 40 + 3 * this.L(RED) + red) k += .9; const vp = this.v.dot(this.up); this.v.multiplyScalar(Math.exp(-k * dt)); if (!gnd) this.v.addScaledVector(this.up, vp - this.v.dot(this.up));
    }
    if (cv) this.v.add(cv);
  }
  // Pufferfish. One flick = one shove; flick again before it fades and the speed stacks up.
  swim(dt, inp, s, gnd, stuck, lat) {
    const f = inp.flick; if (f) this.idle = 0; const L1 = this.L(11), rush = this.rainbow > 0 ? 1.6 : 1;
    if (f && this.big && f.y < 0 && -f.y > Math.abs(f.x) * .8 && this.v.dot(this.F) > 4.5) this.brake(gnd, stuck);
    else if (f) {
      const m = Math.hypot(f.x, f.y) || 1, st = cl(f.s === undefined ? 1 : f.s, .35, 1.25), d = _b.copy(this.F).multiplyScalar(f.y / m).addScaledVector(this.Rt, f.x / m);
      if (this.big) { const k = (gnd ? 7.2 : 3) * (1 + .13 * L1) * rush * st; const sp = this.v.length(); if (gnd) { const vu = this.v.dot(this.up), al = this.v.dot(d); _c.copy(d).multiplyScalar(al).addScaledVector(this.up, vu); this.v.lerp(_c, al > 0 ? .3 : .45); } const cap = (36 + 2 * L1) * rush; this.v.addScaledVector(d, k * cl((cap - this.v.dot(d)) / 14, 0, 1)); this.mom = Math.min(1, this.mom + .2); this.emit('flick', st); }
      else if (gnd) { this.v.addScaledVector(d, 6.5 * st).addScaledVector(this.up, 5.5); this.airT = .2; this.ground = 0; this.emit('flop'); } else this.v.addScaledVector(d, 1.6 * st);
    }
    if (this.row > 0 && this.t - this.slT > 1.1) this.row = Math.max(0, this.row - dt * 2.2);
    this.mom = Math.max(0, this.mom - dt * .45);
    let k = gnd ? (this.big ? .16 - .06 * (1 - this.level()) + .5 * cl(((this.idle = (this.idle || 0) + dt) - .9) / 2.6, 0, 1) * this.level() - .03 * this.L(13) : 1.25) : .04; const rv = this.carry; if (gnd && this.v.length() > 46) k += .8; /* the pufferfish gets more out of a hill than anybody: he is all momentum */
    const vp = this.v.dot(this.up); if (rv && gnd) this.v.sub(rv); this.v.multiplyScalar(Math.exp(-k * dt)); if (rv && gnd) this.v.add(rv); this.v.addScaledVector(this.up, vp - this.v.dot(this.up));
    const T = _b.copy(s.T).addScaledVector(this.up, -s.T.dot(this.up)).normalize(), R = _c.crossVectors(T, this.up), vt = this.v.dot(T), vr = this.v.dot(R);
    if (stuck > 1) { if (vt < 20 && vt > -2) this.v.addScaledVector(T, Math.min(20 - vt, 60 * dt)); this.v.addScaledVector(R, -lat * 3 * dt); }
  }
  brake(gnd, stuck) { // swipe backwards: each one takes off about half of your speed
    if (stuck === 1) return; const vu = this.v.dot(this.up), q = gnd ? .5 : .78; this.v.multiplyScalar(q).addScaledVector(this.up, vu * (1 - q)); this.mom = Math.max(0, this.mom - .35); this.slowT = 1.2; this.emit('brake');
  }
  // Free slash. x/y = finger travel since the last step (1 = a normal cut), any angle, so a curved cut bends his path.
  slash(f, gnd, stuck) {
    const m = Math.hypot(f.x, f.y); if (m < 1e-4) return; this.idle = 0; const d = _b.copy(this.F).multiplyScalar(f.y / m).addScaledVector(this.Rt, f.x / m), vu = this.v.dot(this.up); _c.copy(this.v).addScaledVector(this.up, -vu); const sp = _c.length(), al = _c.dot(d);
    if (f.y < 0 && -f.y > Math.abs(f.x) * .9 && stuck !== 1) { if (this.flatT > 0) return; const o = this.duckAhead(Math.max(13, sp * .85)); if (o) { this.duck(o); return; } if (this.t - (this.dkt || -9) < .3) return; } /* swiping back in front of something low flattens him instead of braking */
    if (sp > 4.5 && al < -.55 * sp) { // cutting back against the way he is going: brake
      if (stuck === 1) return; const q = Math.exp(-m * (gnd ? .75 : .3)); this.v.multiplyScalar(q).addScaledVector(this.up, vu * (1 - q)); this.mom = Math.max(0, this.mom - m * .4); this.slowT = 1.2; if (this.t - (this.bkt || -9) > .4) this.emit('brake'); this.bkt = this.t; return;
    }
    if (this.puff && !this.big) { if (!gnd) this.v.addScaledVector(d, 1.6 * m); return; }
    if (false) { this.ls = cl((this.ls || 0) + f.x * 1.3, -1.2, 1.2); if (f.y > 0) this.push = Math.min(1.6, (this.push || 0) + f.y); }
    if (Math.abs(f.x) > Math.abs(f.y) * 1.2 && m > .04) { this.outT = this.t; this.outS = -Math.sign(f.x); } /* + left, like a bend */
    const turn = (1 - Math.exp(-m * (gnd ? .85 : .3))) * (stuck === 2 && this.sample().w > 10 ? .6 : stuck ? .2 : 1); if (sp > 1) { const keep = Math.max(al, sp * .82); _d.copy(d).multiplyScalar(keep).sub(_c).multiplyScalar(turn); this.v.add(_d); } // swing his momentum round to the cut
    const rush = this.puff && this.rainbow > 0 ? 1.6 : 1, k = (this.puff ? 7.6 * (1 + .13 * this.L(11)) : 8.2) * rush * (this.puff ? (this.color === RED ? 1.3 : 1) : this.has(RED) ? 1.35 + .1 * this.L(RED) : this.color === METAL ? .92 : 1 + .09 * ([BLUE, VIOLET, ORANGE].includes(this.color) ? this.L(this.color) : 0)) * (gnd ? 1 : .42), pw = f.pw === undefined ? .56 : f.pw;
    if (this.baby) { const cap = 23 + 18 * pw; this.v.addScaledVector(d, k * m * Math.max(cl((cap - this.v.dot(d)) / 14, 0, 1), .3 * cl((34 - this.v.dot(d)) / 14, 0, 1))); return; }
    // One swipe is a gentle push. Swipe after swipe, each soon after the last, builds him up a step at a time; stop, and the steps run out again. A long scrub with one finger is still one swipe
    if (this.t - (this.slT ?? -9) > .1 && f.y > Math.abs(f.x) * .7) this.row = Math.min(5, (this.row || 0) + 1); this.slT = this.t; const n = Math.max(this.row || 0, stuck ? 2.4 : 0), cap = ((this.puff ? 15.5 : 13.5) + 4.1 * n * (.78 + .4 * pw) + (this.puff ? 2 * this.L(11) + (this.color === RED ? 8 : 0) : this.has(RED) ? 9 + 2 * this.L(RED) : 0)) * rush;
    this.v.addScaledVector(d, k * m * (.5 + .11 * n) * cl((cap - this.v.dot(d)) / 9, 0, 1)); this.mom = Math.min(1, this.mom + m * .2); /* a longer, faster swipe reaches a higher speed; a small one still helps a little */
  }
  toggle() {
    if (this.big) { this.big = false; this.emit('deflate'); return; }
    for (const m of this.tr.movers) if (m.slot && !m.dead) { _a.subVectors(this.p, m.pos).applyQuaternion(_q2.copy(m.quat).invert()); if (Math.abs(_a.z) < m.slot + 1 && Math.abs(_a.x) < 6 && Math.abs(_a.y) < 6) { this.emit('blocked'); return; } }
    this.big = true; const vu = this.v.dot(this.up);
    if (this.airT < .22 || this.ground > 0) { this.v.addScaledVector(this.up, 12.5 + 1.3 * this.L(12) - Math.min(vu, 5)); this.airT = 1; this.ground = 0; this.noStick = .35; this.emit('pop'); }
    else { if (this.puffAir && this.launchT <= 0) { this.puffAir = 0; if (vu < 5) this.v.addScaledVector(this.up, 5 - vu); } this.emit('inflate'); }
  }
  // off a ramp and into the boss, or off the boss and back to the road: a set path, curled up
  ram(to, T, h, done) { this.rm = { a: this.p.clone(), b: to.clone(), t: 0, T, h, done }; this.tet = null; this.pad = null; this.launchT = 0; if (!this.ball) { this.ball = true; this.emit('curl'); } }
  ramStep(dt) { const f = this.rm; this.t += dt; f.t += dt; const u = Math.min(1, f.t / f.T); _d.copy(this.p); this.p.lerpVectors(f.a, f.b, u); this.p.y += Math.sin(u * Math.PI) * f.h; this.v.subVectors(this.p, _d).divideScalar(dt); this.airT = .3; this.ground = 0; this.ball = true; this.up.lerp(Y, Math.min(1, dt * 8)).normalize(); this.locate(); if (u >= 1) { this.rm = null; if (f.done) f.done(); } }
  ballistic(to, T) { this.spr = false; this.pad = null; _c.subVectors(to, this.p); this.v.set(_c.x / T, _c.y / T + .5 * G * T, _c.z / T); this.launchT = T * .96; this.ground = 0; this.airT = .2; this.noStick = .3; }
  // Tap: hop when he is on something, shoot the tongue when he is in the air near a ring, let go of it when he is swinging.
  tap() {
    if (this.tet) { if (!(this.tet.byPress && this.tet.t < .4)) this.tet.rel = true; return; } if (this.airT < .16) { this.jb = .05; return; } if (this.stuck === 2) { this.v.addScaledVector(this.up, 13); this.v.y += 11; this.noStick = .9; this.emit('jump'); return; } if (this.launchT <= 0) { const h = this.nearHook(); if (h) { this.tet = this.grab(h); this.noStick = .5; this.emit('tongue', h); return; } } if (this.frog && !this.dj && this.launchT <= 0 && !this.stuck) { /* the frog kicks off the air, once a jump */ this.dj = 1; const vu = this.v.dot(this.up); this.v.addScaledVector(this.up, Math.max(4, 13 - vu)); this.airT = .3; this.emit('jump'); return; } this.jb = .18;
  }
  grab(h) { const z = { h, L: h.pos.distanceTo(this.p), t: 0, d: new V3().subVectors(h.land, this.p).setY(0).normalize() }; if (h.round) { const q = h.round, x = this.p.x - q.x, z0 = this.p.z - q.z; z.a = Math.atan2(x, z0); z.r = Math.hypot(x, z0); z.sp = Math.max(17, Math.hypot(this.v.x, this.v.z)); z.vy = this.v.y; } return z; }
  // the funnel, the drop and the big turn on the rope (see Track.funnel). Nothing here is on rails: he rolls on the bowl, falls, and swings, all from his own speed
  whirl(dt, inp) {
    const z = this.sl, f = z.f; z.t += dt; _d.copy(this.p); this.ground = 0; this.airT = .2; this.stuck = 0; this.carry = null; this.ball = !this.puff && z.k < 2; const sw = inp.slash || inp.flick, W = 1.1, wide = f.R - W, dep = r => { const x = cl((r - W) / wide, 0, 1); return -f.D * (1 - x) ** 2; };
    if (z.hold === undefined) z.hold = 0; if (inp.held) { z.hold += dt; z.was = true; }
    if (z.k === 0) { // the funnel is road: he drives round its wall. Steering towards the middle takes him down, away from it climbs, forward goes faster. Gravity draws him in all the while
      if (z.r === undefined) { // nothing is chosen for him: where he is, how fast and which way he is pointing when he runs on to it
        z.r = Math.max(3, z.r0); z.a = Math.atan2(this.p.z - f.c.z, this.p.x - f.c.x); const cx = Math.cos(z.a), cz = Math.sin(z.a), vt = -this.v.x * cz + this.v.z * cx; z.sg = vt < 0 ? -1 : 1; z.sp = cl(Math.abs(vt), FLOOR, 34); z.rv = cl(this.v.x * cx + this.v.z * cz, -14, 4); const s0 = 2 * f.D * Math.max(0, 1 - (z.r - W) / wide) / wide, q = Math.hypot(s0, 1); z.r += this.rad * s0 / q; const r1 = Math.min(z.r, f.R); z.y = this.p.y - (f.c.y + dep(r1) + this.rad / q); /* the ball sits square on the slope, so this puts it exactly where it already is */ }
      if (sw && sw.y > 0) { z.sp = Math.min(34, z.sp + 3); this.emit('slash'); } z.sp = cl(z.sp + (inp.y || 0) * 12 * dt - (z.sp - 21) * .25 * dt, FLOOR, 34);
      const inward = cl((inp.x || 0) + (sw ? (sw.x || 0) * 3 : 0), -1, 1) * z.sg, s = z.r > W ? 2 * f.D * (1 - (z.r - W) / wide) / wide : 0;
      const want = -(.9 + G * s * .07) + (z.sp - 21) * .1 - inward * 6.5; z.rv += (want - z.rv) * Math.min(1, dt * 5); z.r = cl(z.r + z.rv * dt, W, Math.max(f.R - 1.1, z.r - dt * 5)); /* over the lip: it eases him in, it does not jump him */ z.a += z.sg * z.sp / Math.max(z.r, 3.4) * dt;
      const r = z.r, dx = Math.cos(z.a), dz = Math.sin(z.a), sl = r > W ? 2 * f.D * (1 - (r - W) / wide) / wide : 0; _c.set(-dx * sl, 1, -dz * sl).normalize();
      _a.set(f.c.x + dx * r, f.c.y + dep(r), f.c.z + dz * r).addScaledVector(_c, this.rad);
      const k = cl(z.t / .25, 0, 1); _b.copy(_a); _b.y += z.y * (1 - k * k * (3 - 2 * k)); /* he drops the little way on to the wall */
      this.p.copy(_b); this.v.subVectors(this.p, _d).divideScalar(dt); if (this.v.length() > 42) this.v.setLength(42); this.ground = .05; this.airT = 0; this.up.lerp(_c, Math.min(1, dt * 12)).normalize();
      this.idx = Math.max(this.idx, f.i0 + Math.round((1 - (r - W) / wide) * (f.i1 - f.i0)));
      // the camera sits low behind him, looking the way he is going, like on any road
      const c = this.cine ||= { p: new V3(), l: new V3() }, ab = z.a - z.sg * Math.min(1, 5.2 / Math.max(r, 3)), rb = Math.min(r + .8, f.R), af = z.a + z.sg * Math.min(.9, 4 / Math.max(r, 3)); c.p.set(f.c.x + Math.cos(ab) * rb, f.c.y + dep(rb) + 3.4, f.c.z + Math.sin(ab) * rb); c.l.set(f.c.x + Math.cos(af) * r, this.p.y + .4, f.c.z + Math.sin(af) * r);
      if (r <= 3.3) { z.k = 1; z.t = 0; this.v.y = Math.min(this.v.y, -FLOOR); this.emit('drop', f); }
    } else if (z.k === 1) { // down the pipe and out of it: he falls, and the walls keep him in the middle
      this.v.y -= G * dt; const k = Math.min(1, dt * 7); this.v.x += ((f.c.x - this.p.x) * 6 - this.v.x) * k; this.v.z += ((f.c.z - this.p.z) * 6 - this.v.z) * k; this.p.addScaledVector(this.v, dt); this.up.lerp(Y, Math.min(1, dt * 8)).normalize(); const h = f.c.y - f.D - f.A.y; this.idx = f.i1 + Math.round(cl((f.c.y - this.p.y) / (f.c.y - f.A.y), 0, 1) * 15);
      if (inp.tap || inp.held || this.baby || this.puff) z.grab = true; this.view(f, .5); this.cine.p.addScaledVector(f.S, 13).addScaledVector(Y, 4); if (z.grab && !this.tet && this.p.y < f.A.y + h * .85) { this.tet = { h: f.h, L: f.rr, t: 0, d: f.T }; this.emit('tongue', f.h); }
      if (this.p.y <= f.A.y) { if (this.tet) { z.k = 2; z.t = 0; z.th = Math.PI + Math.min(.9, Math.max(0, f.A.y - this.p.y) / f.rr); z.v = Math.max(24, -this.v.y); z.hold = inp.held ? Math.max(z.hold, .3) : 0; } else if (this.p.y < f.A.y - f.rr - 5) { this.sl = this.cine = null; this.fail('fall'); return; } }
    } else { // on the end of a rope: a true pendulum. It is quickest at the bottom, slowest over the top, and a swipe forward at the right time swings him harder
      z.v -= G * Math.cos(z.th) * dt; if (sw && sw.y > 0) z.v = Math.min(46, z.v + 3); const q = (z.th - Math.PI) / (f.thR - Math.PI); if (z.v < 9) z.v = 9; z.th += z.v / f.rr * dt; const c = Math.cos(z.th), s = Math.sin(z.th), mine = z.hold > .25, good = c > -.6 && s < .5, let_ = mine && !inp.held, go = let_ || (!mine && (z.th >= f.thR || (q > .55 && inp.tap && s < .35 && c > .25)));
      if (mine && z.th >= f.thR + 4 * Math.PI) z.hold = 0; // held on for ever: she is let off at the next good moment
      this.p.copy(f.A).addScaledVector(f.T, c * f.rr).addScaledVector(Y, s * f.rr); this.idx = f.i1 + 15 + Math.round(cl(q, 0, 1) * (f.i2 - f.i1 - 16)); this.up.copy(Y); const c2 = this.cine ||= { p: new V3(), l: new V3() }; c2.p.copy(this.p).lerp(f.A, .25).addScaledVector(f.S, 9).addScaledVector(f.T, -6).addScaledVector(Y, 2); c2.l.copy(this.p).lerp(f.A, .2);
      if (go) { this.tet = null; this.sl = this.cine = null; this.idx = f.i2; this.v.copy(f.T).multiplyScalar(-s * z.v).addScaledVector(Y, c * z.v); if (!let_ || good || this.baby) this.aim(f.land, let_ ? 2.5 : 1.6, 3.3); /* let go at a bad moment and he flies where he was going */ this.line = null; this.F.copy(f.T); this.Rt.crossVectors(this.F, this.up); this.emit('fling'); this.emit('sling'); return; }
      this.v.subVectors(this.p, _d).divideScalar(dt);
    }
    if (z.k === 1) this.F.copy(f.T); else { _c.copy(this.v).addScaledVector(this.up, -this.v.dot(this.up)); if (_c.lengthSq() > 4) turnTo(this.F, _c, this.up, dt * 14); } this.F.addScaledVector(this.up, -this.F.dot(this.up)).normalize(); this.Rt.crossVectors(this.F, this.up);
    _b.crossVectors(this.up, this.v); if (_b.lengthSq() > 1) this.spin.premultiply(_q.setFromAxisAngle(_b.normalize(), this.v.length() * dt / this.rad)).normalize();
    for (const it of this.tr.items) if (!it.got && it.kind !== 'orb' && it.p.distanceToSquared(this.p) < 12) { it.got = true; this.emit('item', it); }
  }
  // Let go: of all the arcs that land where the road goes on, the one closest to the way he is really flying
  aim(to, a = .5, b = 2) { let T = a, m = 1e9; for (let t = a; t <= b; t += .05) { _c.subVectors(to, this.p).divideScalar(t); _c.y += .5 * G * t; const d = _c.distanceToSquared(this.v); if (d < m) { m = d; T = t; } } this.ballistic(to, T); return Math.sqrt(m); }
  view(f, k) { const c = this.cine ||= { p: new V3(), l: new V3() }; c.p.copy(f.A).addScaledVector(f.S, 21).addScaledVector(f.T, -5).addScaledVector(Y, 3); c.l.copy(f.A).lerp(this.p, k); }
  // on the rope round a tower: the angle runs, the rope pulls him in to its length and he dips and climbs on the way
  whip(z, dt) { const q = z.h.round, TAU = Math.PI * 2; z.sp = Math.min(34, Math.sqrt(Math.max(196, z.sp * z.sp - 2 * G * z.vy * dt * .6))); if (z.sp < 20) z.sp += 9 * dt; z.r += (q.r - z.r) * Math.min(1, dt * 3.2); const left = (((z.a - q.a1) * q.sg) % TAU + TAU) % TAU; if (z.left0 === undefined) z.left0 = left > TAU - 1 ? 0 : left; const u = z.left0 ? 1 - Math.min(1, left / z.left0) : 1; if (z.rel && left > 1.1 && !z.letgo) z.rel = false; if (!z.left0 || left > z.left0 + .4 || left < z.sp / z.r * dt * 1.5 || (z.rel && z.t > .15) || z.t > 4) { this.tet = null; _d.subVectors(z.h.land, this.p); this.ballistic(z.h.land, cl(Math.hypot(_d.x, _d.z) / 26, .5, 1.1)); this.emit('fling'); return; }
    z.a -= q.sg * z.sp / z.r * dt; const y = q.y0 + (q.y1 - q.y0) * u - Math.sin(u * Math.PI) * 3.4; z.vy += ((y - this.p.y) * 26 - z.vy * 8) * dt; _a.set(q.x + Math.sin(z.a) * z.r, this.p.y + z.vy * dt, q.z + Math.cos(z.a) * z.r); this.v.subVectors(_a, this.p).divideScalar(dt); if (this.v.length() > 60) this.v.setLength(60); }
  // Fast into a bend: if he is about to run wide, his path is bent a very little the way the road goes (Sim.aid: 0 is no help, 1 is what it was before Dec 26). It turns him and never pushes him, does nothing on a straight or when he is slow, and gives way when he is being swiped the other way.
  assist(dt, s, L, gnd, stuck) {
    this.help = 0; const sp = this.v.length(); if (this.noAssist || !gnd || stuck || this.tet || this.tumT > 0 || sp < 19 || s.prof === 'pipe' || (this.puff && !this.big)) return;
    const n = Math.round(sp * .62), q = L[Math.min(L.length - 1, this.idx + n)]; for (let k = 0; k <= n; k += 3) { const r = L[Math.min(L.length - 1, this.idx + k)]; if (r.air || r.stick) return; }
    const bend = Math.atan2(_a.crossVectors(s.T, q.T).y, s.T.x * q.T.x + s.T.z * q.T.z); if (Math.abs(bend) < .1) return; const sg = Math.sign(bend); /* + is a left-hand bend */
    _a.copy(this.p).addScaledVector(this.v, n / sp).sub(q.p); const wide = _a.dot(q.R) * sg, over = wide - (q.w / 2 - .4); if (over <= 0) return; /* where he would be when he gets there, measured towards the outside */
    if (this.t - (this.outT || -9) < .9 && this.outS === -sg) return;
    const k = cl((sp - 18) / 8, 0, 1) * cl(over / 3, 0, 1), an = Math.min(.55, Math.abs(bend) * sp / n * .36) * Sim.aid * k * dt * sg; this.help = k; this.v.applyAxisAngle(this.up, an); if (this.hd) this.hd.applyAxisAngle(this.up, an);
  }
  // Which way is forward. Normally the way the road goes. On the outside of a loop, or falling off the inside, the road under him points the wrong way,
  // so there it is the way the loop leads out. And if he really is travelling backwards for a while, forward is the way he is going.
  facing(dt, s, L, ahead, stuck) {
    const t = _b.copy(ahead.T), sp = Math.hypot(this.v.x, this.v.z), odd = !stuck && s.stick === 1 && s.U.y < .4; if (stuck) { this.way = 0; this.back = 0; } else {
      if (odd) { let k = this.idx; while (k < L.length - 1 && k < this.idx + 110 && (L[k].stick === 1 || L[k].air || L[k].brk)) k++; t.copy(L[k].T); this.offT = .9; } t.y = this.up.y > .95 ? 0 : t.y; if (this.offT > 0) this.offT -= dt;
      const tl = Math.hypot(t.x, t.z) || 1, al = (this.v.x * t.x + this.v.z * t.z) / tl; if (this.tet || this.launchT > 0 || this.tumT > 0 || s.ride || sp < 3.5 || al > -.5) this.back = this.way = 0; else if (al < -5) this.back = (this.back || 0) + dt; if (this.back > (this.offT > 0 ? .12 : .45)) this.way = 1; if (this.way) t.set(this.v.x, 0, this.v.z);
    }
    if (this.tet && this.v.x ** 2 + this.v.z ** 2 > 30) t.set(this.v.x, 0, this.v.z); /* on the rope he looks where he is flying */
    t.addScaledVector(this.up, -t.dot(this.up)); if (t.lengthSq() < .05) return; if (stuck) this.F.lerp(t.normalize(), Math.min(1, dt * 12)); else turnTo(this.F, t, this.up, dt * (odd || this.way || this.offT > 0 || this.tet ? 10 : 5));
  }
  // Where the camera should look: along the road, and further round the corner the faster he goes
  look(o) { const sp = this.v.length(); if (this.smush) return o.copy(this.sample().T); if (this.hd) return o.copy(this.hd); if (this.stuck || this.way || this.offT > 0 || sp < 16) return o.copy(this.F); const L = this.tr.lanes[this.lane]; let n = 0; const m = Math.min(26, Math.round(6 + (sp - 16) * 1.1)); while (n < m && this.idx + n + 1 < L.length && !L[this.idx + n + 1].air && !L[this.idx + n + 1].stick) n++; if (n < 6) return o.copy(this.F); o.subVectors(L[this.idx + n].p, this.p).addScaledVector(this.up, -_a.subVectors(L[this.idx + n].p, this.p).dot(this.up)); if (o.lengthSq() < 9) return o.copy(this.F); return o.normalize().multiplyScalar(cl((sp - 16) / 12, 0, 1) * .6).add(this.F).normalize(); }
  // Last word on the road: whatever pushed him this step, his middle never ends up on the other side of a solid piece of it.
  floor(from) {
    if (this.blinkT > 0 || this.dead) return false; const d = _f1.subVectors(this.p, from), l = d.length(); if (l < 1e-5 || l > 12) return false; const tr = this.tr, x0 = Math.floor(Math.min(from.x, this.p.x) / CELL), x1 = Math.floor(Math.max(from.x, this.p.x) / CELL), y0 = Math.floor(Math.min(from.y, this.p.y) / CELL), y1 = Math.floor(Math.max(from.y, this.p.y) / CELL), z0 = Math.floor(Math.min(from.z, this.p.z) / CELL), z1 = Math.floor(Math.max(from.z, this.p.z) / CELL); let best = 2, bt = null;
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) for (let k = z0; k <= z1; k++) { const g = tr.grid.get(ck(i, j, k)); if (g) for (const t of g) { if (t.surf > 0 && !this.solid(t.surf)) continue; const e1 = _f2.subVectors(t.b, t.a), e2 = _f3.subVectors(t.c, t.a), h = _f4.crossVectors(d, e2), det = e1.dot(h); if (Math.abs(det) < 1e-9) continue; const s = _f5.subVectors(from, t.a), u = s.dot(h) / det; if (u < -1e-4 || u > 1.0001) continue; const q = _f6.crossVectors(s, e1), v = d.dot(q) / det; if (v < -1e-4 || u + v > 1.0001) continue; const w = e2.dot(q) / det; if (w > 0 && w <= 1 && w < best) { best = w; bt = t; } } }
    if (!bt) return false; const n = _f2.subVectors(bt.b, bt.a).cross(_f3.subVectors(bt.c, bt.a)).normalize(); if (n.dot(d) > 0) n.negate(); this.p.copy(from).addScaledVector(d, best).addScaledVector(n, this.rad); const vn = this.v.dot(n); if (vn < 0) this.v.addScaledVector(n, -vn); return true;
  }
  // the city itself: every building is an upright box. He bounces off walls and can come down on a roof, but only for a moment
  walls(tr, dt) {
    let on = false; const p = this.p, r = this.rad; for (const o of tr.solids) {
      const dx = p.x - o.x, dz = p.z - o.z, R = o.R ||= Math.hypot(o.hx, o.hz) + 2.5; if (dx > R || dx < -R || dz > R || dz < -R || p.y > o.y1 + r || p.y < o.y0 - r) continue; const x = dx * o.c - dz * o.s, z = dx * o.s + dz * o.c, cx = cl(x, -o.hx, o.hx), cy = cl(p.y, o.y0, o.y1), cz = cl(z, -o.hz, o.hz); let nx = x - cx, ny = p.y - cy, nz = z - cz, d = Math.hypot(nx, ny, nz); if (d >= r) continue;
      if (d < 1e-4) { const a = o.hx - Math.abs(x), b = o.hz - Math.abs(z), e = o.y1 - p.y; nx = ny = nz = 0; if (e < a && e < b) { ny = 1; d = -e; } else if (a < b) { nx = Math.sign(x) || 1; d = -a; } else { nz = Math.sign(z) || 1; d = -b; } } else { nx /= d; ny /= d; nz /= d; }
      _c.set(nx * o.c + nz * o.s, ny, -nx * o.s + nz * o.c); if (this.launchT > 0) this.launchT = 0; const vn = this.v.dot(_c); this.hit(_c, r - d, 0, .45); if (vn < -6 && ny < .5) this.emit('wham', o); if (ny > .45) on = true;
    }
    this.roofT = on ? (this.roofT || 0) + dt : this.ground > 0 ? 0 : this.roofT || 0; if (this.roofT > 1.6) { this.roofT = 0; this.fail('fall'); }
  }
  // the next washing line he is about to run into, if there is one within reach
  duckAhead(reach, back = 0) { for (const m of this.tr.movers) { if (m.ob !== 'd' || m.dead) continue; _a.subVectors(m.pos, this.p); const f = _a.dot(this.F); if (f < -back || f > reach || Math.abs(_a.dot(this.up)) > 5 || Math.abs(_a.dot(this.Rt)) > m.half.x + 1.6) continue; return m; } return null; }
  duck(m) { const f = Math.max(0, _a.subVectors(m.pos, this.p).dot(this.F)), sp = Math.max(4, this.v.length()); this.flatT = cl(f / sp + .18, .4, 1.6); if (this.ball) { this.ball = false; this.emit('uncurl'); } this.dkt = this.t + this.flatT; this.emit('duck', m); }
  // Hit a car head-on: up over the hood, head over heels, and down on the far side (or on the roof, if it is a long one)
  vault(m, n) {
    const sp = Math.max(11, Math.min(24, this.v.length() * .72)), rise = m.half.y * 2 + (m.half.z > 2.6 ? 2.6 : 2.4), q = this.sample(), z = _b.copy(m.i === undefined ? q.T : this.tr.lanes[0][m.i].T), sd = -cl(_a.subVectors(this.p, q.p).dot(q.R) * .3, -2.5, 2.5); if (z.dot(this.F) < 0) z.negate(); this.v.copy(z).multiplyScalar(sp).addScaledVector(q.R, sd).addScaledVector(this.up, Math.sqrt(2 * G * rise)); this.p.addScaledVector(this.up, .25);
    this.over = m; this.overT = 1.1; this.tumT = 2.5; this.tum0 = this.t; this.airT = .3; this.ground = 0; this.noStick = .4; this.flatT = 0; this.ball = false; this.hitT = 1.6; this.emit('hood', m); if (this.runner) this.emit('hurt', m); return 1;
  }
  // Something on the road. 1 = dealt with, 0 = treat it as solid ground or a wall
  crash(m, n) {
    if (m.kind === 'moose') { /* the worst thing on the road to run into: he does not move, and you go back where you came from, at whatever angle he likes */
      if (this.rainbow > 0 || this.baby || this.color === METAL || this.color === GIANT) { m.dead = true; m.off = { x: this.Rt.x, z: this.Rt.z }; this.emit('shoo', m); return 1; }
      if (this.v.length() < 5) return 0; if (this.tumT > 1.6) return 1; const q = this.sample(), a = (Math.random() - .5) * 2.1, sp = 27 + Math.random() * 11; _b.copy(q.T); if (_b.dot(this.v) < 0) _b.negate(); this.v.copy(_b).multiplyScalar(-sp * Math.cos(a)).addScaledVector(q.R, sp * Math.sin(a)).addScaledVector(this.up, 10 + Math.random() * 7); this.p.addScaledVector(_b, -.6).addScaledVector(this.up, .3);
      this.over = m; this.overT = .5; this.tumT = 2.5; this.tum0 = this.t; this.airT = .3; this.ground = 0; this.noStick = .6; this.flatT = 0; this.ball = false; this.hitT = 1.6; this.emit('moose', m); if (this.runner) this.emit('hurt', m); return 1;
    }
    const up = n.dot(this.up); if (up > .55) return 0; if (this.rainbow > 0 || this.baby || this.color === METAL || this.color === GIANT) { m.dead = true; m.kt = 1.2; m.kv = null; this.emit('smash', m); return 1; }
    if (m.ob === 'j' && up > .3 && this.airT > .08) return 1; /* clipped the top of it: he gets away with it */
    const vn = -this.v.dot(n), al = Math.abs(_b.set(0, 0, 1).applyQuaternion(m.quat).dot(n)); if (vn < 1.2 || (m.heavy && al < .6)) return 0;
    const fresh = this.hitT <= 0, car = m.heavy && this.v.length() > 7; if (fresh && !car) { this.hitT = 1.3; this.emit('crash', m); if (this.runner) this.emit('hurt', m); }
    if (m.heavy && this.tumT > 0) return 0; if (m.heavy) { if (this.v.length() > 7) return this.vault(m, n); const vu = this.v.dot(this.up); this.v.addScaledVector(n, vn).multiplyScalar(.3).addScaledVector(n, 5).addScaledVector(this.up, 4 - Math.min(0, vu)); if (this.ball && !this.stuck) this.ball = false; return 1; }
    m.dead = true; m.kt = 1.2; m.kv = null; this.v.multiplyScalar(fresh ? .38 : .8); this.v.addScaledVector(this.up, 3); if (this.ball) this.ball = false; return 1;
  }
  jump() {
    this.jb = 0; this.flatT = 0; if (this.stuck === 1) return; const J = (this.has(INDIGO) ? 14 : this.color === METAL ? 11.2 : this.frog ? 17 : 12.6) + 1.1 * this.L(GREEN), vu = this.v.dot(this.up); this.v.addScaledVector(this.up, J - Math.min(vu, 5)); this.airT = .3; this.ground = 0; this.noStick = this.stuck === 2 ? 0 : .45; if (this.stuck === 2) this.wallHop = this.t; this.emit('jump');
  }
  nearHook() { let b = null, bd = 37; for (const h of this.tr.hooks) { if (h.sling) continue; _c.subVectors(h.pos, this.p); const d = _c.length(); if (d < bd && _c.dot(this.F) > 1) { bd = d; b = h; } } return b; }
  solid(f) { return f === BLUE || f === INDIGO || f === VIOLET ? this.baby || this.has(f) : true; }
  hit(n, pen, surf, rest = .3) {
    this.p.addScaledVector(n, pen); const vn = this.v.dot(n); if (vn < 0) { const e = vn < -9 ? rest : 0; this.v.addScaledVector(n, -vn * (1 + e)); if (vn < -6) this.emit('thud', -vn); }
    if (n.dot(this.up) > .3) this.cn.copy(n);
    if (n.dot(this.up) > .45) { this.ground = .06; if (this.airT > .3) this.emit('land', this.airT); this.airT = 0; this.bubble = 1; this.puffAir = 1; if (this.launchT > 0 && this.airT === 0) this.launchT = 0; return true; } return false;
  }
  collide(tr, s, dt) {
    let sunk = null;
    for (let it = 0; it < 3; it++) {
      const st = ++tr.stamp, p = this.p, x = Math.floor(p.x / CELL), y = Math.floor(p.y / CELL), z = Math.floor(p.z / CELL); let best = null, bd = this.rad * this.rad;
      const h = Math.max(1, this.rad), x0 = Math.floor((p.x - h) / CELL), x1 = Math.floor((p.x + h) / CELL), y0 = Math.floor((p.y - h) / CELL), y1 = Math.floor((p.y + h) / CELL), z0 = Math.floor((p.z - h) / CELL), z1 = Math.floor((p.z + h) / CELL);
      for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) for (let k = z0; k <= z1; k++) { const g = tr.grid.get(ck(i, j, k)); if (!g) continue; for (const t of g) { if (t.st === st) continue; t.st = st; if (t.arm && t.arm !== this.arm) continue; closest(p, t.a, t.b, t.c, _a); const d = _a.distanceToSquared(p); if (d < bd) { if (t.surf > 0 && !this.solid(t.surf)) { if (it === 0) sunk = t; continue; } if (this.blinkT > 0 && t.surf === -1) continue; bd = d; best = t; _b.copy(_a); } } }
      if (!best) break; const d = Math.sqrt(bd); _c.subVectors(p, _b).divideScalar(d || 1);
      const top = this.hit(_c, this.rad - d, best.surf, best.surf === -1 ? .35 : .22);
      if (top && best.surf >= 0) {
        if (tr.toy) { if (Math.abs(best.i - this.idx) > 30 && this.p.distanceToSquared(this.sample().p) > 260) this.astray = 1; } /* laps: the same road is passed three times */ else if (!best.lane && !this.lane && !this.runner && tr.lanes[0][best.i].s > Math.max(this.maxProg, this.sample().s) + 150) return this.fail('fall'); /* falling onto a road far ahead is a fall, not a short cut */ else if (best.lane !== this.lane || Math.abs(best.i - this.idx) > 30) { this.lane = best.lane; this.idx = best.i; if (best.lane && best.i > tr.lanes[best.lane].length - 7) this.toMain(); /* the last bit of a side road is the main road again */ }
        const f = best.surf; this.surf = f; this.sink = 0; const T = tr.toy ? this.sample().T : tr.lanes[best.lane][best.i].T;
        if (f === RED) { if (this.has(RED)) { const vt = this.v.dot(T); if (vt < 26 && !this.runner) this.v.addScaledVector(T, 14 * dt); } else if (this.safe <= 0) { this.v.y = 14; this.fail('spicy'); return; } }
        else if (f === BOOST) { const vt = this.v.dot(T); this.ball = !this.puff; if (vt < 34) { this.v.addScaledVector(T, Math.min(34 - vt, 110 * dt)); if (!this.bst || this.t - this.bst > .8) { this.emit('boost'); } this.bst = this.t; } }
        /* the escalator is out of order: he only moves when he is swiped */
      }
    }
    if (sunk) { if (!this.sink) { this.emit('sink', sunk.surf); } if (sunk.surf === BLUE) { this.sink = sunk.a.y; this.v.multiplyScalar(1 - 1.5 * dt); } }
    if (tr.solids) this.walls(tr, dt);
    if (this.blinkT > 0) return;
    for (const m of tr.movers) {
      if (m.sal || (m.own !== undefined && m.own !== this.own)) continue; if (m === this.over) { if (_a.subVectors(this.p, m.pos).dot(this.up) > m.half.y + this.rad * .9) this.over = null; else continue; } /* on his way over it */
      if (m.dead || (m.ob && ((m.ob === 'd' && (this.flatT > 0 || !this.big)) || (this.color === VIOLET && !this.puff)))) continue; const rr = m.r + this.rad + .2; if (m.pos.distanceToSquared(this.p) > rr * rr) continue; if (m.pass && this.has(m.pass)) { if (!m.opened) { m.opened = true; this.emit('gate', m); } continue; }
      _q2.copy(m.quat).invert();
      for (const b of m.boxes) {
        _a.subVectors(this.p, m.pos).applyQuaternion(_q2).sub(b.o); _b.set(cl(_a.x, -b.h.x, b.h.x), cl(_a.y, -b.h.y, b.h.y), cl(_a.z, -b.h.z, b.h.z)); _c.subVectors(_a, _b); let d = _c.length(); if (d >= this.rad) continue;
        if (d < 1e-4) { const ax = b.h.x - Math.abs(_a.x), ay = b.h.y - Math.abs(_a.y), az = b.h.z - Math.abs(_a.z); _c.set(0, 0, 0); if (ay <= ax && ay <= az) { _c.y = Math.sign(_a.y) || 1; d = -ay; } else if (ax <= az) { _c.x = Math.sign(_a.x) || 1; d = -ax; } else { _c.z = Math.sign(_a.z) || 1; d = -az; } } else _c.divideScalar(d);
        _c.applyQuaternion(m.quat);
        if (m.ob) { if (d > this.rad * .88) continue; if (this.crash(m, _c)) { if (m.heavy && !m.dead) this.p.addScaledVector(_c, this.rad - d); break; } }
        if (this.color === VIOLET && !this.puff && !m.brick && (m.push || m.smash)) break; // ghosts do not bump into things
        if (m.brick) { if (this.rainbow > 0 || this.baby || (this.color === METAL && this.v.length() > 6)) { m.dead = true; this.v.multiplyScalar(.82 + .06 * this.L(METAL)); this.emit('wall', m); break; } if (this.runner) { m.dead = true; this.v.multiplyScalar(.35); this.emit('wall', m); this.emit('hurt', m); break; } if (this.t - (this.wt || -9) > .8) { this.wt = this.t; this.emit('wrong', METAL); } }
        if (m.push && m.kind === 'taxi' && !this.puff && (this.baby || this.color === GIANT || this.color === METAL || this.rainbow > 0)) { m.dead = true; this.emit('smash', m); break; }
        if (m.push && m.kind === 'taxi' && _c.dot(this.up) < .55 && !(this.puff && !this.big) && !(this.tumT > 0)) { const rel = -_d.copy(this.v).sub(m.vel).dot(_c); if (rel > 7 && Math.abs(_b.set(0, 0, 1).applyQuaternion(m.quat).dot(_c)) > .6) { this.vault(m, _c); break; } }
        if (m.smash && !this.puff && (this.baby || this.color === GIANT || this.color === METAL)) { m.dead = true; this.emit('smash', m); break; }
        if (m.smash && (this.runner || this.has(RED) || (!this.puff && this.v.length() > 36))) { m.dead = true; if (this.runner && !this.has(RED)) { this.v.multiplyScalar(.4); this.emit('stumble', m); } this.emit('smash', m); break; }
        if (m.slot && this.runner) { m.dead = true; this.v.multiplyScalar(.45); this.emit('smash', m); this.emit('hurt', m); break; }
        if (m.pass && this.runner) { m.dead = true; this.v.multiplyScalar(.4); this.emit('smash', m); this.emit('hurt', m); break; }
        const rv = this.v.clone().sub(m.vel); const vn = rv.dot(_c); this.p.addScaledVector(_c, this.rad - d); if (vn < 0) this.v.addScaledVector(_c, -vn * (m.push ? 1.2 : 1));
        if (m.push && _c.y < .7) { this.v.addScaledVector(_c, m.push * .6); this.v.y += 3; this.emit('bump', m); }
        if (m.pass) { this.v.addScaledVector(_c, 8); this.emit('wrong', m.pass); }
        if (_c.dot(this.up) > .5) { this.cn.copy(_c); if (this.airT > .3) this.emit('land', this.airT); this.ground = .08; this.airT = 0; m.touch = true; this.bubble = 1; this.launchT = 0; if (m.pv && m.vel.lengthSq() > .001) this.v.addScaledVector(_d.subVectors(m.vel, m.pv), 1); this.carry = m.vel; }
      }
    }
  }
}

// ---- several players on one road: moving things tick once, for everybody
export function stepWorld(tr, dt, sims) {
  for (const m of tr.movers) { if (m.dead || !m.upd) continue; let st = sims[0], b = 1e18; for (const s of sims) { const d = m.pos.distanceToSquared(s.p); if (d < b) { b = d; st = s; } } if (m.home !== undefined) { const c = m.own !== undefined ? sims[m.own] : null; if (c) st = c; else { let e = 1e18; for (const s of sims) { if (s.far || s.dead) continue; const q = m.pos.distanceToSquared(s.p); if (q < e) { e = q; st = s; } } if (m.far && m.st === 4) for (const s of sims) if (!s.far && s.idx > m.home - 52 && s.idx < m.home + 20) st = s; } } if (b > 60000 && !m.chain) continue; _d.copy(m.pos); m.upd(m, dt, st); m.pv = m.pv || new V3(); m.pv.copy(m.vel); m.vel.copy(m.pos).sub(_d).divideScalar(dt); m.touch0 = m.touch; m.touch = false; }
  if (tr.chains) for (const c of tr.chains) { if (c.t >= 0) c.t += dt; else for (const s of sims) if (s.idx >= c.i && s.idx < c.i + 60) { c.t = 0; s.emit('chain'); break; } }
}
export const massOf = s => (s.color === METAL ? 2.6 : s.color === GIANT ? 2.3 : 1) * (s.puff ? (s.big ? 1 : .35) : 1);
export function clash(a, b) { // two rollers meet: whoever is heavier and faster wins the ground
  if (a.tr && a.tr.race && (a.sample().ride || b.sample().ride)) return 0; /* nobody gets shoved off a lift */
  if (a.dead || b.dead || a.safe > 0 || b.safe > 0 || a.has(VIOLET) !== b.has(VIOLET) && (a.color === VIOLET || b.color === VIOLET)) return 0; const n = _a.subVectors(b.p, a.p), d = n.length(), r = a.rad + b.rad, pa = _c1.copy(a.p), pb = _c2.copy(b.p); if (d > r || d < 1e-4) return 0; n.divideScalar(d); const ma = massOf(a), mb = massOf(b), t = ma + mb; a.p.addScaledVector(n, -(r - d) * mb / t); b.p.addScaledVector(n, (r - d) * ma / t); if (a.floor) a.floor(pa); if (b.floor) b.floor(pb);
  const vn = _b.subVectors(b.v, a.v).dot(n); if (vn >= 0) return 0; const j = -1.75 * vn + 2.5; a.v.addScaledVector(n, -j * mb / t); b.v.addScaledVector(n, j * ma / t); a.emit('clash', -vn); return -vn;
}

// The next colour the road is going to ask for (nearest one that has not been passed yet).
export function nextHint(sim) { let b = null; for (const h of sim.tr.hints) if (h.color && h.lane === sim.lane && sim.idx >= h.i && sim.idx <= h.i1 && (!b || h.i1 < b.i1)) b = h; return b; }

// Autopilot: used for playtesting and for the title-screen demo.
export function tightSoon(sim, lead = 0) { for (const h of sim.tr.tight) if (h.lane === sim.lane && sim.idx >= h.i - lead && sim.idx <= h.i1) return h; return null; }
// the pavilion he has to visit next, once it is close
function goal(sim) { if (sim.tr.tolls && !sim.lane && !sim.baby) { const q = sim.tr.tolls.find(q => sim.idx > q.i - 44 && sim.idx < q.i + 2); if (q && sim.color !== VIOLET) { let b = null, bd = 1e9; for (const it of sim.tr.items) if (it.toll && it.i === q.i && !(it.off > sim.t + .5)) { const d = it.p.distanceToSquared(sim.p); if (d < bd) { bd = d; b = it; } } if (b) return b; } } if (sim.puff) return null; let b = null; for (const h of sim.tr.hints) if (h.color && h.lane === sim.lane && h.i1 > sim.idx && !sim.has(h.color) && (!b || h.i < b.i)) b = h; if (!b) return null; let o = null; for (const it of sim.tr.items) if (it.kind === 'orb' && (it.color === b.color || it.color === RAINBOW) && it.i <= b.i1 && it.i > sim.idx - 12 && it.i < sim.idx + 16 + sim.v.length() * .5 && (!o || it.i < o.i)) o = it; return o; }
// Where a careful player would want to be heading, as a slash
function aim(sim, mem) {
  const L = sim.tr.lanes[sim.lane], i = sim.idx, s = L[i], sp = sim.v.length(), at = k => L[Math.min(L.length - 1, i + k)]; let bend = 0; for (const k of [8, 16, 26, 36]) if (!at(k).stick && !s.stick) bend = Math.max(bend, Math.acos(cl((s.T.x * at(k).T.x + s.T.z * at(k).T.z) / Math.max(.2, Math.hypot(s.T.x, s.T.z) * Math.hypot(at(k).T.x, at(k).T.z)), -1, 1)) / k); let want = bend > .012 ? cl(Math.sqrt(15 / bend), 13, 30) : 31; if (at(12).prof === 'pipe' || s.prof === 'pipe') want = 27; if (at(6).w < 7) want = Math.min(want, 20); let boost = false; for (let k = 0; k < 26; k++) if (at(k).surf === BOOST || at(k).air) boost = true; if (boost && bend < .02) want = Math.max(want, 28);
  let crest = 0; if (!s.stick) for (let k = 2; k < 22; k++) crest = Math.max(crest, s.T.y - at(k).T.y); if (crest > .3 && bend > .008) want = Math.min(want, 17); const o = goal(sim); if (o) { const d = o.p.clone().sub(sim.p), q = L[Math.min(L.length - 1, i + 7)]; if (o.i - i > 8) d.copy(q.p).addScaledVector(q.R, o.lat || 0).sub(sim.p); d.addScaledVector(sim.up, -d.dot(sim.up)); const l = d.length(); d.multiplyScalar(18 / Math.max(.1, l)).sub(sim.v); d.addScaledVector(sim.up, -d.dot(sim.up)); return { x: d.dot(sim.Rt), y: d.dot(sim.F), m: d.length(), want: 18 }; }
  const dg = sim.tr.dodge && !sim.has(METAL) && sim.tr.dodge.find(q => i < q.i + 3 && i > q.i - 45); if (dg) { const k = at(Math.max(4, Math.min(14, dg.i - i))), d = k.p.clone().addScaledVector(k.R, dg.lat).sub(sim.p), off = dg.lat - _a.subVectors(sim.p, s.p).dot(s.R); if (sp < 6 && dg.i - i < 7 && dg.i >= i && Math.abs(off) > 1) d.copy(s.R).multiplyScalar(Math.sign(off)).addScaledVector(sim.F, -.15); d.addScaledVector(sim.up, -d.dot(sim.up)).normalize().multiplyScalar(sim.tr.rams ? 32 : 20).sub(sim.v); d.addScaledVector(sim.up, -d.dot(sim.up)); return { x: d.dot(sim.Rt), y: d.dot(sim.F), m: d.length(), want: sim.tr.rams ? 32 : 20 }; }
  const rw = rowAhead(sim, mem); if (rw) { const k = L[Math.min(L.length - 1, sim.puff ? i + cl(rw.i - i, 8, 15) : Math.max(i + 3, Math.min(i + 12, rw.i)))], d = k.p.clone().addScaledVector(k.R, rw.lat[rw.go]).sub(sim.p); d.addScaledVector(sim.up, -d.dot(sim.up)).normalize().multiplyScalar(Math.min(want, 25)).sub(sim.v); d.addScaledVector(sim.up, -d.dot(sim.up)); const c0 = L[i], off = Math.abs(_a.subVectors(sim.p, c0.p).dot(c0.R) - rw.lat[rw.go]); if (off < .9) d.addScaledVector(sim.Rt, -d.dot(sim.Rt) * .4); const x = d.dot(sim.Rt) * .55, y = Math.max(d.dot(sim.F), -4); return { x, y, m: Math.hypot(x, y), want }; }
  if (sim.miss > 1) want = Math.max(12, want * (1 - .11 * Math.min(5, sim.miss - 1))); /* once bitten: slower every time he comes off at the same place */
  const t = at(Math.round(12 + sp * .55)), d = t.p.clone().sub(sim.p); d.addScaledVector(sim.up, -d.dot(sim.up)).normalize().multiplyScalar(want); const e = d.sub(sim.v); e.addScaledVector(sim.up, -e.dot(sim.up)); let x = e.dot(sim.Rt); x = Math.sign(x) * Math.max(0, Math.abs(x) - 3) * .5; /* small drifts are left alone and the rest taken gently, so he holds a line and does not weave */ const y = e.dot(sim.F); return { x, y, m: Math.hypot(x, y), want };
}
function rowAhead(sim, mem) { // which way through the next row, chosen once
  if (sim.lane || !sim.tr.rows) return null; const r = sim.tr.rows.find(r => r.i2 > sim.idx - 1 && r.i < sim.idx + 46); if (!r) return null; if (mem.row !== r) { mem.row = r; const s = sim.tr.lanes[0][r.i], c = sim.sample(), lt = _a.subVectors(sim.p, c.p).dot(c.R); const cost = { '.': 0, j: 3, d: 4, t: 99 }; r.go = 0; let b = 1e9; r.lat.forEach((l, k) => { const q = cost[r.pat[k]] + Math.abs(l - lt) * .5; if (q < b) { b = q; r.go = k; } }); } return r;
}
function rowAct(sim, mem) { const r = rowAhead(sim, mem); if (!r) return 0; const s = sim.tr.lanes[0][r.i + r.off[r.go]], d = _a.subVectors(s.p, sim.p).dot(sim.F), sp = Math.max(4, sim.v.length()), c = r.pat[r.go]; if (d < 0) return 0; if (c === 'j' && d < sp * .34 + 1 && mem.rj !== r) { mem.rj = r; return 'j'; } if (c === 'd' && d < sp * .5 + 2 && sim.flatT <= 0) return 'd'; return 0; }
// the ferry is still on its way over: stand still at the landing
const waits = sim => { for (const m of sim.tr.movers) if (m.home !== undefined && (m.own === undefined || m.own === sim.own) && (m.st === 3 || m.st === 4 || (m.far && (m.st === 1 || m.st === 2) && m.pos.distanceTo(sim.p) > 7.5)) && sim.idx < m.home + 2 && sim.idx > m.home - 14) return m; return null; };
export function chamBot(sim, mem) {
  if (sim.sl) return { x: 0, y: 0, slash: null, tap: sim.sl.k === 1 && !sim.tet };
  const o = baseBot(sim, mem); o.slash = null; const L = sim.tr.lanes[sim.lane], s = sim.sample(); { const w = waits(sim); if (w) { if (sim.v.length() > 1.6 && !(mem.wf > sim.t)) { o.slash = { x: 0, y: -.7 }; mem.wf = sim.t + .12; } mem.sl = 0; return o; } } mem.f = (mem.f || 0) - 1 / 120; const a = aim(sim, mem), cut = (x, y, e = .2) => { o.slash = { x, y }; mem.f = e; };
  { const q = rowAct(sim, mem); if (q === 'j') { o.tap = true; return o; } if (q === 'd') { cut(0, -1); return o; } } if (mem.f > 0) return o; mem.sl = sim.v.length() < 3 && s.ride !== 1 && sim.stuck < 2 ? (mem.sl || 0) + 1 : 0; if (mem.sl > 5) { cut(mem.sl & 8 ? .8 : -.8, -.05, .25); return o; } if (sim.stuck > 1) { if (sim.v.dot(s.T) < 22) cut(0, .8, .25); return o; }
  if (s.ride === 1) { const l = Math.hypot(o.x, o.y); if (sim.carry && sim.carry.lengthSq() > .5) return o; if (l > .35) cut(o.x / l * .35, o.y / l * .35, .3); return o; }
  let soon = false; for (let k = 0; k < 14; k++) if (L[Math.min(L.length - 1, sim.idx + k)].ride === 1) soon = true; if (soon) { const vr = sim.v.dot(sim.Rt), ll = sim.p.clone().sub(s.p).dot(s.R); if (sim.v.length() > 9) cut(0, -.7); else if (Math.abs(ll) > 3 && vr * ll > 1.5) cut(-Math.sign(ll) * .45, .12, .2); else if (sim.v.length() < 4) { const lt = sim.p.clone().sub(s.p).dot(s.R); if (Math.abs(lt) > 1.5) cut(-Math.sign(lt) * .5, .05, .3); else cut(0, .6, .3); } return o; }
  if (a.m > 2) { const k = Math.min(1.1, a.m / 8.5) / a.m; cut(a.x * k, a.y * k); } return o;
}
export function puffBot(sim, mem) {
  if (sim.sail) return soarBot(sim);
  const o = baseBot(sim, mem), jump = o.jump, sp = sim.v.length(), out = { x: o.x, y: o.y, toggle: false, flick: null }; if (sim.ground > 0 && waits(sim)) { if (sp > 1.6 && !(mem.wf > sim.t)) { mem.wf = sim.t + .12; out.slash = { x: 0, y: -.7 }; } return out; } const near = tightSoon(sim, Math.ceil(sp * .12));
  mem.f = (mem.f || 0) - 1 / 120; mem.tg = (mem.tg || 0) - 1 / 120; const s = sim.sample();
  if (mem.pop && sim.t > mem.pop) { mem.pop = 0; if (!sim.big) out.toggle = true; return out; }
  if (jump && sim.big) { out.toggle = true; mem.pop = sim.t + .06; return out; }
  { const q = rowAct(sim, mem); if (q === 'j' && sim.big) { out.toggle = true; mem.pop = sim.t + .06; return out; } if (q === 'd' && sim.big) { out.slash = { x: 0, y: -1 }; mem.f = .2; return out; } }
  if (near && sim.big && mem.tg <= 0) { out.toggle = true; mem.tg = .3; } else if (!near && !sim.big && mem.tg <= 0 && !mem.pop) { out.toggle = true; mem.tg = .3; }
  if (mem.f <= 0 && sim.big && s.ride !== 1) { const a = aim(sim, mem); if (a.m > 2) { const k = Math.min(1.1, a.m / 7.8) / a.m; out.slash = { x: a.x * k, y: a.y * k }; } mem.f = .2; } else if (mem.f <= 0) { const slow = s.ride === 1; if (!slow || Math.hypot(o.x, o.y) > .5) { if (sp < 30 || o.y < 0) { out.flick = { x: o.x, y: slow ? o.y : o.y < 0 ? (sp > 21 ? -.5 : .4) : 1, s: slow ? .35 : 1 }; mem.f = sim.big ? .28 : .3; } } }
  return out;
}
// gliding: keep the nose level and go round whatever is coming
function soarBot(sim) { const z = sim.sail; let want = 0; for (const h of sim.tr.hazards || []) { const d = h.s - z.d; if (d < -2 || d > 48) continue; birdAt(h, sim.t + Math.max(0, d) / z.vf); const R = sim.Rt, l = sim.sample(), lat = (h.p.x - l.p.x) * R.x + (h.p.z - l.p.z) * R.z; want = lat > 0 ? lat - 8.5 : lat + 8.5; break; } return { x: Math.max(-1, Math.min(1, (want - z.lat) * .3 - z.lv * .06)), y: 0, jump: false, power: false, powerHeld: false }; }
function baseBot(sim, mem) {
  if (sim.sail) return soarBot(sim);
  const L = sim.tr.lanes[sim.lane], i = sim.idx, s = L[i], sp = sim.v.length(), out = { x: 0, y: 1, jump: false, power: false, powerHeld: false };
  const look = Math.min(L.length - 1, i + Math.round(6 + sp * .28)); let tgt = L[look];
  for (let k = i; k <= look; k++) if (L[k].stick) tgt = L[Math.min(look, k + 2)];
  if (s.ride === 1) { for (const m of sim.tr.movers) if (m.home !== undefined && (m.own === undefined || m.own === sim.own) && Math.abs(m.home - i) < 400 && m.st !== undefined && m.pos.distanceTo(sim.p) < 14) { const d = m.pos.clone().sub(sim.p), rv = sim.v.clone().sub(m.vel); if (m.st < 2) { out.x = cl(d.dot(sim.Rt) * .25 - rv.dot(sim.Rt) * .12, -1, 1); out.y = cl(d.dot(sim.F) * .25 - rv.dot(sim.F) * .12, -1, 1); return pick(); } } }
  const d = tgt.p.clone().sub(sim.p); d.addScaledVector(sim.up, -d.dot(sim.up)); const lat = sim.p.clone().sub(s.p).dot(s.R), vr = sim.v.dot(sim.Rt);
  out.x = cl(d.normalize().dot(sim.Rt) * 3 - vr * .06 - (sim.runner ? lat * .12 : lat * .05), -1, 1);
  let bend = 0; const f = L[Math.min(L.length - 1, i + 22)]; if (!f.stick && !s.stick) bend = 1 - s.T.dot(f.T); let lim = bend > .25 ? 19 : 40; for (let k = i; k < Math.min(L.length, i + 14); k++) if (L[k].ride === 1) lim = 7; if (sp > lim) out.y = -.6;
  return pick();
  function pick() {
    out.tap = false; out.jump = false; if (sim.tet) return out; mem.tp = (mem.tp || 0) - 1 / 120;
    for (const h of sim.tr.hints) { if (h.lane !== sim.lane || !h.act || mem.last === h || !(i >= h.i - 1 - Math.ceil(sp * .05) && i <= h.i + 1) || sim.airT > .1) continue; mem.last = h; mem.lt = sim.t; if (sim.puff) out.jump = true; else { out.tap = true; mem.tp = .22; } }
    if (!sim.puff && sim.launchT <= 0 && sim.airT > .2 && s.air && mem.tp <= 0 && sim.nearHook()) { out.tap = true; mem.tp = .3; }
    if (mem.last && sim.t - mem.lt > 3 && !s.air) mem.last = null; return out;
  }
}

export { chamBot as bot };
Sim.aid = .35;
