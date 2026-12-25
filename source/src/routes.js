// Other ways to go. Every stage has a few: walls at right angles to the street, a road that turns right over it, and sky decks you have to earn.
// They are laid beside the finished road, always lead back onto it, and a miss only drops you on the street below.
import { Vector3 as V3, Quaternion as Q, Matrix4 as M4 } from 'three';
import { Track, BOOST, ORANGE, BLUE, rng } from './core.js';
const D = Math.PI / 180, ss = u => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); };
export const LEN = { wall: 118, grip: 134, over: 132, kick: 146, hook: 138 };
// shape of each kind: how far to the side, how high and how far tipped over, k samples in out of n
function shape(kind, k, n, s, sd, w) {
  const e0 = s.w / 2 + w / 2 - .3, inn = s.w / 2 - 1.2, lead = 18, s5 = u => u * u * u * (u * (u * 6 - 15) + 10);
  const flat = (u, i = inn) => ({ lat: i + (e0 - i) * s5(u), up: .06 + .1 * s5(u), a: 0 });
  if (kind === 'kick' || kind === 'hook') return { lat: 0, up: 13, a: 0 };
  if (k < lead) return flat(k / lead); if (n - k < lead + 5) { const f = flat((n - k) / (lead + 5), .8); if (kind === 'over') f.lat = -f.lat; return f; }
  const u = (k - lead) / (n - lead * 2 - 5);
  if (kind === 'over') { const a = 360 * ss(u) * D, R = 8.6, far = u > .5 ? -1 : 1; return { lat: far * e0 * (1 + Math.cos(a)) / 2 + R * .62 * Math.sin(a), up: .16 + R * (1 - Math.cos(a)), a }; }
  const m = Math.min(1, Math.min(u, 1 - u) / (kind === 'grip' ? .3 : .32)), a = 90 * D * ss(m), hinge = s.w / 2 - .3 + 1.6 * ss(m); return { lat: hinge + Math.cos(a) * w / 2, up: .16 + Math.sin(a) * w / 2, a };
}
function lay(t, i0, kind, sd) {
  const M = t.lanes[0], n = LEN[kind], w = { wall: 8, grip: 15, over: 8, kick: 6.4, hook: 6.4 }[kind], S = [], sky = kind === 'kick' || kind === 'hook', k0 = sky ? (kind === 'hook' ? 62 : 70) : 0;
  for (let k = k0; k <= n; k++) { const s = M[i0 + k], q = shape(kind, k, n, s, sd, w); S.push({ s, k, q, p: s.p.clone().addScaledVector(s.R, sd * q.lat).addScaledVector(s.U, q.up) }); }
  { const P0 = S.map(o => o.p), m = S.length - 1; S.forEach((o, j) => { const v = 3.6 * Math.min(1, Math.min(j, m - j) / 10); if (v < .3) return; const h = Math.min(j, m - j, Math.ceil(v * 2.6)), q = new V3(); let w = 0; for (let k = -h; k <= h; k++) { const g = Math.exp(-k * k / (2 * v * v)); w += g; q.addScaledVector(P0[j + k], g); } o.p = q.divideScalar(w); }); } /* round, also where the main road under it bends */
  return S.map((o, j) => { const a = S[Math.max(0, j - 1)].p, b = S[Math.min(S.length - 1, j + 1)].p, T = b.clone().sub(a).normalize(), U = o.s.U.clone().multiplyScalar(Math.cos(o.q.a)).addScaledVector(o.s.R, -sd * Math.sin(o.q.a)); U.addScaledVector(T, -U.dot(T)).normalize(); return { p: o.p, T, U, R: new V3().crossVectors(T, U), w, mi: i0 + o.k, s: o.s.s, chunk: o.s.chunk, k: o.k, deg: o.q.a / D }; });
}
const SOLID = { bridge: 112, liziba: 66, dredge: 84, escalator: 70, gatehouse: 16, stilts: 0 };
function fits(t, i0, kind, C) {
  const M = t.lanes[0], n = LEN[kind]; for (let k = -4; k <= n + 6; k += 2) { const s = M[i0 + k]; if (!s || s.air || s.stick || s.ride || s.surf || s.prof !== 'flat' || s.w < 9 || s.U.y < .84 || Math.abs(s.T.y) > .56) return false; }
  { const e = M[i0 + n - 6]; for (let k = 0; k < 24; k += 3) { const q = M[i0 + n + k]; if (!q || q.air || q.stick || q.surf || q.T.dot(e.T) < .62) return false; } } /* straight on where it comes back in */
  if (kind === 'kick' || kind === 'hook') for (let k = 6; k < 72; k += 3) { const a = M[i0 + k]; if (a.T.dot(M[i0 + 30].T) < .88) return false; }
  for (const d of t.decos) { const L = SOLID[d.kind]; if (!L) continue; if (d.di === undefined) { let b = 0, bd = 1e9; M.forEach((s, i) => { const e = s.p.distanceToSquared(d.p); if (e < bd) { bd = e; b = i; } }); d.di = b; } if (i0 + n > d.di - 12 && i0 < d.di + L) return false; }
  for (const c of t.chains || []) if (i0 + n > c.i - 8 && i0 < c.i + 60) return false; for (const b of t.brickAt || []) if (Math.abs(b - i0 - n / 2) < n / 2 + 8) return false;
  for (const m of t.movers) { if (m.ob || m.sal) continue; const r = (m.r + 5) ** 2; for (let k = 0; k < C.length; k += 3) if (C[k].p.distanceToSquared(m.p0) < r) return false; if (m.kind === 'taxi') continue; if (kind === 'kick' || kind === 'hook') for (let k = 0; k < 74; k += 6) if (M[i0 + k].p.distanceTo(m.p0) < 11 + m.r) return false; }
  for (const h of t.hooks) for (let k = 0; k < C.length; k += 4) if (C[k].p.distanceToSquared(h.pos) < 400) return false; for (const l of t.launchers) for (let k = 0; k < C.length; k += 4) if (C[k].p.distanceToSquared(l.p) < 200) return false;
  for (const [li, L] of t.lanes.entries()) for (let j = 0; j < L.length; j += 3) { if (!li && j > i0 - 22 && j < i0 + n + 22) continue; const q = L[j]; for (let k = 0; k < C.length; k += 3) { const c = C[k], x = q.p.x - c.p.x, y = q.p.y - c.p.y, z = q.p.z - c.p.z, m = (q.w + c.w) / 2 + 2.5; if (x * x + z * z < m * m && Math.abs(y) < 9.5) return false; } }
  return true;
}
function build(t, i0, kind, sd, C) {
  const M = t.lanes[0], sky = kind === 'kick' || kind === 'hook', free = kind === 'grip' && !t.race && !t.puff, li = t.lanes.length, L = []; t.lanes.push(L); t.built.push(0); L.main = i0; L.kind = kind;
  C.forEach((c, j) => { const e = Math.min(j, C.length - 1 - j), up = c.deg > 7 && c.deg < 353, hole = sky && ((c.k > 100 && c.k < 107) || (c.k > 122 && c.k < 129)), st = !sky && (up || (e > 8 && !free)) ? (free ? 2 : 1) : 0;
    const surf = free ? ORANGE : sky ? (c.k % 34 < 14 ? BOOST : 0) : e > 4 && j < C.length * .7 ? BOOST : 0; L.push({ ...c, rail: !free && !sky && up && c.deg > 62 && c.deg < 298, surf, prof: 'flat', stick: st, gv: .5, air: hole, brk: false, side: 1 });
    const kx = Math.floor(c.p.x / 20), kz = Math.floor(c.p.z / 20); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const key = (kx + a + 5000) * 1e8 + 5000 * 1e4 + (kz + b + 5000), v = t.killMap.get(key); if (v === undefined || v > c.p.y) t.killMap.set(key, c.p.y); } });
  const chil = (s, lat, up) => t.items.push({ kind: 'chil', p: s.p.clone().addScaledVector(s.R, lat).addScaledVector(s.U, up), chunk: s.chunk, got: false });
  if (!sky) { for (let k = 1; k < 5; k++) chil(M[i0 - 14 + k * 4] || M[i0], sd * (M[i0].w / 2 - 1.6) * (k / 4), 1.3); for (let j = 8; j < L.length - 8; j += 5) chil(L[j], free ? Math.sin(j * .16) * 4.6 : 0, 1.3); return 1; }
  for (let j = 6; j < L.length - 2; j += 4) if (!L[j].air) chil(L[j], 0, 1.3); if (!t.alt) t.items.push({ kind: 'lantern', p: L[Math.min(L.length - 6, 58)].p.clone().add(new V3(0, 1.8, 0)), chunk: 0, got: false });
  if (sky) for (let j = 1; j < L.length; j++) if (L[j].air && !L[j - 1].air) t.hints.push({ lane: li, i: j, act: 'jump' });
  const land = L[7].p.clone().add(new V3(0, 1.3, 0));
  if (kind === 'hook') { const s = M[i0 + 36]; t.hooks.push({ pos: s.p.clone().addScaledVector(s.R, sd * 5).add(new V3(0, 17, 0)), land, last: true, bonus: 1, chunk: s.chunk }); for (let k = 0; k < 5; k++) chil(M[i0 + 14 + k * 3], sd * k * .8, 1.3 + k * .75); return 1; }
  // three walls, left, right, left, each higher: kick off one after the other
  const P = [0, 1, 2].map(k => { const s = M[i0 + 20 + k * 17], e = k % 2 ? -sd : sd, n = s.R.clone().multiplyScalar(-e); return { s, n, p: s.p.clone().addScaledVector(s.R, e * (s.w / 2 + 1.5)).addScaledVector(s.U, [4.5, 8.6, 12.4][k]) }; });
  P.forEach((q, k) => { const to = k < 2 ? P[k + 1].p.clone().addScaledVector(P[k + 1].n, .9) : land, a = q.p.clone().addScaledVector(q.n, 1.2), hw = 4.6, hh = 2.5, b = new M4().makeBasis(q.s.T.clone(), q.s.U.clone(), q.s.R.clone()), quat = new Q().setFromRotationMatrix(b); /* x along the road, y up, z across it */
    (t.kicks ||= []).push({ p: q.p, n: q.n, T: q.s.T, U: q.s.U, hw, hh, to, t: Math.max(.62, a.distanceTo(to) / 27), chunk: q.s.chunk, k }); t.mover({ kind: 'kickwall', half: new V3(hw, hh, .3), pos: q.p.clone().addScaledVector(q.n, -.3), quat, k, face: Math.sign(q.n.dot(q.s.R)) }); });
  for (let k = 0; k < 4; k++) chil(M[i0 + 9 + k * 3], sd * k * 1.5, 1.3 + k * .7); return 1;
}
// list: [checkpoint it comes after, kind, side]. It goes wherever there is room between that checkpoint and the next one.
export function routes(t, list) {
  t.smooth();  t.missed = 0; const used = new Set(), tail = []; const run = (c, kind, sd0) => {
    const a = t.cps[c - 1], b = t.cps[c]; if (!a) return false; const lo = a.i + 8, hi = (b ? b.i : t.lanes[0].length - 30) - LEN[kind] - 6, s = t.lanes[0];
    for (let i = lo; i <= hi; i += 3) for (const sd of [sd0, -sd0]) { if (Math.abs(s[i].T.y) > .56) continue; let bad = false; for (let k = 0; k <= LEN[kind]; k += 12) { const q = s[i + k]; if (!q || q.air || q.stick || q.ride || q.surf || q.prof !== 'flat') { bad = true; break; } } if (bad) break; const C = lay(t, i, kind, sd); if (!fits(t, i, kind, C)) continue; build(t, i, kind, sd, C); t.alt = (t.alt || 0) + 1; (t.alts ||= []).push([c, kind, sd, i]); used.add(c); return true; }
    return false; };
  const K = k => k === 'hook' && (t.race || t.puff) ? 'kick' : k; for (const [c, k, sd = 1] of list || []) if (!run(c, K(k), sd)) tail.push([k, sd]);
  // no room there? then after another checkpoint that has nothing yet
  for (const [k, sd] of tail) { let ok = false; for (let c = 1; c <= t.cps.length && !ok; c++) if (!used.has(c)) ok = run(c, K(k), sd); if (!ok) { t.missed++; (t.miss ||= []).push(k); }
  } return t;
}

// ---- swings that go somewhere else than straight on
Object.assign(Track.prototype, {
  bend(a, len = 9) { const n = len; return this.run(len, {}, () => { this.h -= a * D / n; }); },
  // n swings, each one off at an angle to the last: left, right, left
  zig(n = 2, ang = 34, dy = 4, each = 32) {
    const f = this.flip(1); if (this.puff || this.race) { for (let k = 0; k < n; k++) { const a = f * ang * (k % 2 ? -1 : 1) * (k ? 1.6 : .8); this.bend(a); if (this.race) { this.runup(); this.launch(each + 6, dy / n, 1.9); } else this.needle(each, dy / n); this.go(8); } this.bend(-f * ang * (n % 2 ? .8 : -.8)); return this; }
    this.runup(); const h0 = this.h, i0 = this.L.length; this.p = this.r = 0;
    for (let k = 0; k < n; k++) { const last = k === n - 1, a = this.P.clone(); this.h = h0 - f * ang * D * (k % 2 ? -1 : 1); this.gap(each, dy / n, { act: null, arc: 3 }); const b = this.P.clone(), T = new V3(Math.sin(this.h), 0, Math.cos(this.h)), pos = a.clone().lerp(b, .5); pos.y = (a.y + b.y) / 2 + 12; if (last) this.h = h0; const T2 = new V3(Math.sin(this.h), 0, Math.cos(this.h)), land = b.clone().addScaledVector(last ? T2 : T, last ? 6 : -1); land.y += last ? 1.2 : 5; this.hooks.push({ pos, land, last, dir: T, chunk: this.chunk }); }
    this.hints.push({ lane: this.lane, i: i0, act: 'swing', n }); return this.go(8, { w: Math.max(this.w, 15) });
  },
  // Grab the ring on a tower and let it whip you round: in one way, out another
  round(deg = 120, r = 14, dy = 0) {
    if (this.puff || this.race) { this.runup(); return this.turn(deg, r + 7, { bank: 9, hold: 1, rail: true, slope: dy ? Math.atan2(dy, deg * D * (r + 7)) / D : 0 }).go(6); }
    const sg = Math.sign(this.flip(1)); this.runup(); this.p = this.r = 0; const i0 = this.L.length, y0 = this.P.y, arc = Math.round(deg * D * r), n1 = 9, n2 = 12, N = n1 + arc + n2; let C = null;
    const put = k => { this.P.y = y0 + dy * k / N; this.dist += 1; this.push({ air: true, T: new V3(Math.sin(this.h), 0, Math.cos(this.h)), U: new V3(0, 1, 0), R: new V3(-Math.cos(this.h), 0, Math.sin(this.h)) }); };
    for (let k = 0; k < n1; k++) { this.P.x += Math.sin(this.h); this.P.z += Math.cos(this.h); put(k); } C = this.P.clone().add(new V3(-Math.cos(this.h), 0, Math.sin(this.h)).multiplyScalar(sg * r)); const ds = deg * D * r / arc;
    for (let k = 0; k < arc; k++) { this.h -= sg * ds / r / 2; this.P.x += Math.sin(this.h) * ds; this.P.z += Math.cos(this.h) * ds; this.h -= sg * ds / r / 2; put(n1 + k); } const E = this.P.clone();
    for (let k = 0; k < n2; k++) { this.P.x += Math.sin(this.h); this.P.z += Math.cos(this.h); put(n1 + arc + k); } this.P.y = y0 + dy; this.push({ brk: true });
    const T = this.frame().T, land = this.P.clone().addScaledVector(T, 6); land.y += 1.2; const pos = C.clone(); pos.y = y0 + dy / 2 + 11;
    this.hooks.push({ pos, land, last: true, chunk: this.chunk, round: { x: C.x, z: C.z, r, sg, y0: y0 + 1.5, y1: y0 + dy + 3.5, a1: Math.atan2(E.x - C.x, E.z - C.z), all: deg * D, lo: y0 - 6 } });
    this.hints.push({ lane: this.lane, i: i0, act: 'swing', n: 1 }); return this.go(10, { w: Math.max(this.w, 15) });
  },
});
