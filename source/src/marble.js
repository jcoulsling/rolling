// The marble run: a real toy, measured piece by piece from a video and built at the size of a town. A screw lifts everything to the top, an orange track with a loop
// drops it on a splitter that sends it one way and then the other, and both ways come back down to the screw. Three laps.
// Glass marbles go round with the players. Where a marble is depends on the clock alone, so everybody in a race sees the same ones.
import { Vector3 as V3, CatmullRomCurve3 as CR } from 'three';
import { Track, Sim, G, RED, METAL, GIANT, GREEN, BOOST } from './core.js';
import { GEO } from './marblegeo.js';
export { GEO };
import './marblehit.js';
export const SC = 12, MR = 2.6, LAPS = 3; // metres to one tube; size of a glass marble; laps
const Y = new V3(0, 1, 0), cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
const FL = .32, W0 = 10.4, TALL = 2.1, PITCH = 1.33 * SC, LV = 50, TICK = PITCH / LV, EVERY = 6, MV = 24, HZ = 60; // floor under the marble's middle, inside width, straight bit of wall above the round, screw pitch, lift speed, one thread, a marble every six threads, how fast marbles roll
const v3 = a => new V3(a[0] * SC, a[1] * SC, a[2] * SC), fl = a => new V3(a[0] * SC, (a[1] - FL) * SC, a[2] * SC);
const col = id => GEO.cols.find(c => c.id === id);
// ---- the tracks, as rows of samples about a metre apart (p is on the floor of the channel)
const spaced = (pts, step = 1) => { const c = new CR(pts, false, 'centripetal'); c.arcLengthDivisions = 600; const n = Math.max(2, Math.round(c.getLength() / step)); return c.getSpacedPoints(n); };
function frames(P, o = {}) { const n = P.length; return P.map((p, i) => { const T = P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize(), U = o.U && o.U[i] ? o.U[i].clone() : Y.clone(); U.addScaledVector(T, -U.dot(T)).normalize(); return { p, T, U, R: T.clone().cross(U) }; }); }
const DEF = { T_loop: '#fa4a08', T_split_G: '#e6a000', T_split_B: '#e6a000', T_blue: '#0f44dc', T_purple: '#7416c4', T_basin: '#1668dc', T_arc: '#0f44dc', T_stairs: '#6616c8', T_red: '#e01018' };
function pieceLoop() { // a straight that runs into the circle at a tangent, once round, one lane to the side, and level into the column
  const a = GEO.tr.T_loop, A = fl(a[0]), E = fl(a[a.length - 1]), C = v3([-1.9, 13.67, 7.86]), d = new V3(-.33, 0, .944).normalize(), l = new V3(-.944, 0, -.33).normalize(), R = (.7 + FL) * SC, off = u => (-.45 + .87 * sm(u)) * SC;
  const at = (ph, u) => C.clone().addScaledVector(l, off(u)).addScaledVector(d, R * Math.sin(ph)).addScaledVector(Y, -R * Math.cos(ph)); let al = .4; for (let k = 0; k < 30; k++) { const q = at(-al, 0); al = Math.atan2(A.y - q.y, Math.hypot(q.x - A.x, q.z - A.z)); }
  const P = [], U = [], st = [], q0 = at(-al, 0), n0 = Math.round(q0.distanceTo(A)); for (let i = 0; i < n0; i++) { P.push(A.clone().lerp(q0, i / n0)); U.push(null); st.push(0); }
  const n1 = Math.round((2 * Math.PI + al) * R); for (let i = 0; i <= n1; i++) { const ph = -al + (2 * Math.PI + al) * i / n1; P.push(at(ph, cl(ph / (2 * Math.PI), 0, 1))); U.push(new V3().addScaledVector(d, -Math.sin(ph)).addScaledVector(Y, Math.cos(ph))); st.push(ph > -.12 && ph < 2 * Math.PI - .05 ? 1 : 0); }
  const q1 = P[P.length - 1], n2 = Math.round(E.distanceTo(q1)); for (let i = 1; i <= n2; i++) { const u = i / n2, p = q1.clone().lerp(E, u); p.addScaledVector(d, 0); P.push(p); U.push(null); st.push(0); }
  // ease the two small kinks out
  for (let k = 0; k < 3; k++) for (const c of [n0, P.length - 1 - n2]) { const Q = P.map(p => p.clone()); for (let i = Math.max(3, c - 9); i < Math.min(P.length - 3, c + 10); i++) { P[i].set(0, 0, 0); for (let j = -3; j <= 3; j++) P[i].addScaledVector(Q[i + j], 1 / 7); } }
  return frames(P, { U }).map((s, i) => ({ ...s, w: st[i] ? 8.6 : W0, stick: st[i], gv: .5 })).map((s, i, L) => { let w = s.w; for (let k = -14; k <= 14; k++) { const q = L[i + k]; if (q) w = Math.min(w, q.w + Math.abs(k) * .13); } return { ...s, w }; });
}
const STEPS = 11;
function piece(id) {
  if (id === 'T_loop') return pieceLoop(); const pts = GEO.tr[id].map(fl); let P = spaced(pts); const n = P.length - 1;
  if (id === 'T_stairs') { const y0 = P[0].y, y1 = P[n].y; const S = frames(P.map(p => p.clone())); // a staircase with sloping treads, wide in the middle where the post stands
    return S.map((s, i) => { const u = i / n, k = u * STEPS, f = k - Math.floor(k), tread = Math.floor(k) + (f < .88 ? f / .88 * .5 : .5 + (f - .88) / .12 * .5); s.p.y = y0 + (y1 - y0) * tread / STEPS; const m = Math.exp(-(((u - .5) / .13) ** 2)); return { ...s, w: W0 + 6.4 * m, rib: Math.floor(k) }; }); }
  return frames(P).map(s => ({ ...s, w: W0, bas: id === 'T_basin' && Math.hypot(s.p.x - GEO.basin.centre[0] * SC, s.p.z - GEO.basin.centre[2] * SC) < 1.12 * SC ? 1 : 0 }));
}
let PC = null; export const pieces = () => PC ||= Object.fromEntries(Object.keys(DEF).map(id => [id, { id, col: DEF[id], L: piece(id) }]));
export const ROUTE = { R: ['T_loop', 'T_split_B', 'T_blue', 'T_purple', 'T_basin', 'T_arc', 'T_red'], L: ['T_loop', 'T_split_G', 'T_stairs', 'T_red'] };
export const armOf = lap => lap % 2 ? 'L' : 'R'; // the splitter sends you the other way on every lap
// ---- the falls inside the columns, the screw and the chute. Each is one smooth line for something with its middle 1 m above the floor
const line = pts => { const P = spaced(pts, .5), S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + P[i].distanceTo(P[i - 1])); return { P, S, len: S[S.length - 1] }; };
function on(l, s, o) { const n = l.P.length - 1; s = cl(s, 0, l.len); let i = Math.min(n - 1, Math.floor(s / l.len * n)); while (i > 0 && l.S[i] > s) i--; while (i < n - 1 && l.S[i + 1] < s) i++; return o.copy(l.P[i]).lerp(l.P[i + 1], (s - l.S[i]) / (l.S[i + 1] - l.S[i] || 1)); }
const CUT = 5, UP1 = 1.05, liftX = .02 * SC, liftZ = .56 * SC, PZ = .37 * SC, LY0 = 2.78 * SC, LY1 = 17.3 * SC;
export const LIFT = { x: liftX, z: liftZ, y0: LY0, y1: LY1, pitch: PITCH, r: MR };
function drop(a, b) { const A = pieces()[a].L, B = pieces()[b].L, e = A[A.length - 1 - CUT], x = A[A.length - 1].p, y = B[0].p, o = B[CUT + 1], h = x.y - y.y, m = x.clone().lerp(y, .5); const pts = [e.p.clone().addScaledVector(Y, UP1), x.clone().addScaledVector(Y, UP1 - .5).addScaledVector(e.T, -1.2), x.clone().addScaledVector(Y, UP1 - 3.4).addScaledVector(e.T, .6)]; if (h > 22) for (let k = 1; k < 4; k++) pts.push(x.clone().lerp(y, k / 4).addScaledVector(e.T, k === 2 && b === 'T_stairs' ? -2.6 : 0)); else pts.push(m); pts.push(y.clone().addScaledVector(Y, UP1 + 3.2).addScaledVector(o.T, -.8), y.clone().addScaledVector(o.T, 1.6).addScaledVector(Y, UP1 + .5), o.p.clone().addScaledVector(Y, UP1)); return { ...line(pts), kind: 'drop', a, b, T: o.T }; }
let LI = null; export function lift() { if (LI) return LI; const A = pieces().T_red.L, B = pieces().T_loop.L, e = A[A.length - 1 - CUT], x = A[A.length - 1].p, o = B[CUT + 1], up = p => p.clone().addScaledVector(Y, UP1);
  const pre = [up(e.p), x.clone().setY(3.02 * SC), new V3(.14 * SC, 2.86 * SC, 1.5 * SC), new V3(.05 * SC, LY0 + UP1, 1.0 * SC), new V3(liftX, LY0 + UP1, PZ + 1)], a = line(pre), z = GEO.exit.map(q => new V3(q[0] * SC, (q[1] - FL) * SC + UP1, q[2] * SC));
  const post = line([new V3(liftX, LY1 - 2, PZ), new V3(liftX, LY1 + UP1, PZ + 1.2), z[1], z[2], z[3], new V3(z[4].x, 16.55 * SC, z[4].z), up(B[0].p).add(new V3(0, 3, 0)), up(B[2].p).add(new V3(0, .6, 0)), up(o.p)]), P = [...a.P]; const y0 = LY0 + UP1, y1 = LY1 - 2, n = Math.round((y1 - y0) / 1); for (let k = 0; k < n; k++) P.push(new V3(liftX, y0 + (y1 - y0) * k / n, PZ)); P.push(...post.P); const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + P[i].distanceTo(P[i - 1])); let i0 = a.P.length, i1 = i0 + n;
  return LI = { P, S, len: S[S.length - 1], sA: S[i0], sB: S[i1], kind: 'lift', T: o.T }; }
let FI = null; export function fin() { // after the last lap: out through the side of the blue base and onto the floor
  if (FI) return FI; const A = pieces().T_red.L, e = A[A.length - 1 - CUT], x = A[A.length - 1].p, T = new V3(.95, 0, .3).normalize(), p0 = new V3(2.7 * SC, .3, 3.9 * SC); return FI = { ...line([e.p.clone().addScaledVector(Y, UP1), x.clone().setY(3 * SC), new V3(.6 * SC, 2.3 * SC, 2.5 * SC), new V3(1.5 * SC, 1.2 * SC, 3.3 * SC), new V3(2.2 * SC, .35 * SC, 3.7 * SC), p0.clone().addScaledVector(Y, UP1)]), kind: 'end', T, p0 }; }
// ---- the opening. Before the start the screw is loaded one thread at a time, marble, player, marble, player, marble; then it runs
export const WALK = 1.25, CREW = n => n > 1 ? 2.7 : 4.6, BALL = .75, SHOW = 7.2;
export function plan(n = 1) { // slot 0 is the top one. Players sit in the odd slots
  const J = 2 * n + 1, S = []; let t = 0; for (let j = 0; j < J; j++) { const who = j % 2 ? (j - 1) / 2 : -1; S.push({ j, who, h0: (J - 1 - j) * PITCH, on: t, dur: who < 0 ? BALL : CREW(n) }); t += S[j].dur; }
  const H = lift().sB - lift().sA, TR = .35 + (H - S[1].h0) / LV, load = t; for (const s of S) { s.on += -TR - load; s.top = (H - s.h0) / LV + .35 - TR; } return { n, J, S, TR, load, t0: -TR - load - SHOW, board: -TR - load };
}
// how far the screw has carried its threads since it started for good (negative while it is being loaded)
export function carried(pl, t) { if (t >= -pl.TR) { const u = t + pl.TR; return u < .7 ? LV * u * u / 1.4 : LV * (u - .35); } let d = -(pl.J - 1) * PITCH; for (const s of pl.S) if (s.j < pl.J - 1) d += PITCH * sm((t - (s.on + s.dur - .45)) / .5); return d; }
export const slotH = (pl, j, t) => pl.S[j].h0 + carried(pl, t);
// ---- glass marbles. The roll through every piece is worked out once: gravity pulls them to the bottom of the channel, bends throw them up its side
let TB = null; export function tables() {
  if (TB) return TB; TB = {}; for (const arm of ['L', 'R']) {
    const P = [], T = [], D = []; let th = 0, w = 0, dist = 0, carry = 0; const L = lift(), put = (p, t) => { P.push(p.x, p.y, p.z); T.push(t.x, t.y, t.z); D.push(dist); }, a = new V3(), b = new V3(), dt = 1 / HZ;
    const fall = (l, s0) => { let s = s0 + carry, v = 27; while (s < l.len) { on(l, s, a); on(l, s + .3, b); b.sub(a).normalize(); const k = cl(Math.min(s - s0, l.len - s) / 5, 0, 1), q = a.clone(); q.y += (MR - UP1) * (l.kind === 'lift' ? 1 : 1); put(q, b); v = cl(v - b.y * 26 * dt, 22, 44); s += v * dt; dist += v * dt; } carry = s - l.len; };
    const roll = id => { const S = pieces()[id].L, n = S.length - 1 - CUT; let s = CUT + 1 + carry; while (s < n) { const i = Math.floor(s), f = s - i, A = S[i], B = S[Math.min(S.length - 1, i + 1)], C0 = S[Math.max(0, i - 4)], C1 = S[Math.min(S.length - 1, i + 4)], l = C0.p.distanceTo(C1.p) || 1, kap = a.subVectors(C1.T, C0.T).dot(A.R) / l * 2 * .5, rc = Math.max(.6, A.w / 2 - MR), up = A.U.y; const acc = (-MV * MV * kap * Math.cos(th) - G * Math.max(.25, up) * Math.sin(th)) / rc * 5 / 7; w += acc * dt; w *= Math.exp(-1.5 * dt); th = cl(th + w * dt, -1.35, 1.35); if (Math.abs(th) >= 1.35) w = 0; if (A.stick) { th *= .9; w *= .8; }
      const p = A.p.clone().lerp(B.p, f), wd = A.w + (B.w - A.w) * f, rr = wd / 2; let lat = Math.sin(th) * (rr - MR); const post = id === 'T_stairs' ? Math.exp(-(((s / S.length - .5) / .1) ** 2)) : 0; if (post > .02) lat = lat * (1 - post) + (P.length % 2 ? 4.4 : 4.4) * post; const hh = rr - Math.sqrt(Math.max(.01, (rr - MR) ** 2 - lat * lat)); p.addScaledVector(A.U, hh).addScaledVector(A.R, lat); put(p, A.T); s += MV * dt; dist += MV * dt; } carry = s - n; };
    fall(L, L.sB); const R = ROUTE[arm]; R.forEach((id, k) => { th = w = 0; roll(id); if (k < R.length - 1) fall(drop(id, R[k + 1]), 0); }); { const S = L; let s = 0; while (s < L.sA * .8) { on(L, s, a); on(L, s + .3, b); b.sub(a).normalize(); a.y += MR - UP1; put(a, b); s += 24 * dt; dist += 24 * dt; } }
    // take the little knocks out where one piece hands over to the next
    const n = P.length / 3, Q = Float32Array.from(P); for (let i = 3; i < n - 3; i++) for (let c = 0; c < 3; c++) { let v = 0; for (let k = -3; k <= 3; k++) v += Q[(i + k) * 3 + c]; P[i * 3 + c] = v / 7; } TB[arm] = { P: Float32Array.from(P), T: Float32Array.from(T), D: Float32Array.from(D), n, time: n / HZ }; } return TB;
}
// marbles that are already on their way while the opening looks round
const EARLY = 9, GAP = 2.3;
export class Marbles {
  constructor(n) { this.pl = plan(n); this.r = MR; this.t = this.pl.t0; this.L = []; this.M0 = this.pl.J - this.pl.n; this.gone = new Set(); this.at = NaN; }
  top(n) { const S = this.pl.S; return n < 0 ? this.pl.t0 + .5 + (n + 1) * GAP : n < this.M0 ? S[n * 2].top : S[this.pl.J - 1].top + (n - this.M0 + 1) * EVERY * TICK; } // when marble n comes off the top of the screw
  // everything in motion at time t
  list(t = this.t) {
    if (t === this.at) return this.L; this.at = t; const L = this.L; L.length = 0; const l = lift(), H = l.sB - l.sA, TA = tables(), last = Math.max(TA.L.time, TA.R.time); let n0 = Math.max(0, Math.floor((t - last - this.top(this.M0)) / (EVERY * TICK)) + this.M0); if (n0 <= this.M0) n0 = -EARLY;
    for (let n = n0; ; n++) { const age = t - this.top(n); if (n < 0 && age < 0) continue; if (age < -H / LV - .5) { if (n >= this.M0) break; } const o = this.pool(n), arm = n & 1 ? 'L' : 'R', T = TA[arm]; o.n = n; o.arm = arm; o.age = age; o.on = true; o.lift = age < 0;
      if (age >= 0) { const k = age * HZ, i = Math.floor(k), f = k - i; if (i >= T.n - 1) { continue; } const P = T.P, j = i * 3; o.p.set(P[j] + (P[j + 3] - P[j]) * f, P[j + 1] + (P[j + 4] - P[j + 1]) * f, P[j + 2] + (P[j + 5] - P[j + 2]) * f); o.v.set(P[j + 3] - P[j], P[j + 4] - P[j + 1], P[j + 5] - P[j + 2]).multiplyScalar(HZ); o.T.set(T.T[j], T.T[j + 1], T.T[j + 2]); o.d = T.D[i]; }
      else { let h; if (n < this.M0) { const s = this.pl.S[n * 2]; h = slotH(this.pl, s.j, t); if (t < s.on) continue; const u = sm((t - s.on) / .5); o.p.set(l.P[0].x * 0 + liftX + (1 - u) * 1.15 * SC, LY0 + MR + Math.max(0, h), liftZ); o.d = -(1 - u) * 14; o.T.set(-1, 0, 0); o.v.set(0, t > -this.pl.TR ? LV : 0, 0); }
        else { h = H + age * LV; if (h < 0) continue; o.p.set(liftX, LY0 + MR + h, liftZ); o.v.set(0, LV, 0); o.T.set(1, 0, 0); o.d = 0; } }
      if (!this.gone.has(n)) L.push(o); }
    return L;
  }
  pool(n) { const P = this.po ||= [], k = (n + 80) % 40; return P[k] ||= { p: new V3(), v: new V3(), T: new V3() }; }
}
// ---- the level
export function buildRun(o = {}) {
  const t = new Track(77, !!o.puff); t.toy = 1; t.race = !!(o.race || o.baby); t.laps = []; t.tubes = []; t.wy = -1e9; t.gnd = () => 0; t.mb = new Marbles(o.players || 1); const L = t.lanes[0]; let s = 0; const add = q => { L.push({ rail: false, surf: 0, prof: 'pipe', stick: 0, gv: .72, air: false, brk: false, chunk: 0, tall: TALL, w: W0, s, ...q }); s += 1; }, seen = new Set(), start = {};
  const tube = l => { const i0 = L.length, n = Math.max(3, Math.round(l.len / 2.5)); for (let k = 0; k <= n; k++) { const p = on(l, l.len * k / n, new V3()), T = on(l, l.len * (k + .3) / n, new V3()).sub(p); if (k === n || T.lengthSq() < 1e-6) T.copy(l.T); T.setY(0); if (T.lengthSq() < .02) T.copy(l.T).setY(0); T.normalize(); p.y -= UP1; add({ air: true, p, T, U: Y.clone(), R: T.clone().cross(Y), tube: 1 }); s += l.len / n - 1; } t.tubes.push({ l, i0, i1: L.length - 1 }); add({ ...L[L.length - 1], air: false, brk: true, tube: 0 }); };
  for (let lap = 0; lap < LAPS; lap++) { t.laps.push({ i: L.length, s }); tube(lift()); const R = ROUTE[armOf(lap)]; R.forEach((id, k) => { const S = pieces()[id].L, dup = seen.has(id), i0 = L.length; if (!dup) { seen.add(id); start[id] = i0; } S.forEach((q, i) => { if (i < CUT + 1 || i > S.length - 1 - CUT) return; add({ ...q, id, k: i, dup, brk: i === CUT + 1 }); }); if (k === 0) t.cps.push({ lane: 0, i: i0 + 2, s: L[i0].s }); L[i0 + 1].safe = 1; if (k < R.length - 1) tube(drop(id, R[k + 1])); }); }
  t.cps.unshift({ lane: 0, i: 0, s: 0 }); tube(fin()); const F = fin(); t.goalI = L.length; for (let k = 0; k <= 52; k++) add({ p: F.p0.clone().addScaledVector(F.T, k), T: F.T.clone(), U: Y.clone(), R: F.T.clone().cross(Y), w: 22, prof: 'flat', tall: 0, floor: 1, brk: !k }); t.goal = { p: F.p0.clone().addScaledVector(F.T, 3).addScaledVector(Y, 1), T: F.T, R: F.T.clone().cross(Y), i: t.goalI }; t.end = L[t.goalI].s;
  // the ends of every track are built too, so nothing drops out of a collar
  for (const id in pieces()) { const S = pieces()[id].L; for (const [a, b] of [[0, CUT + 2], [S.length - 2 - CUT, S.length]]) for (let i = a + 1; i < b; i++) { const mk = q => ({ prof: 'pipe', tall: TALL, ...q }), A = mk(S[i - 1]), B = mk(S[i]); t.strip(A, B, id === 'T_split_G' ? 'L' : id === 'T_split_B' ? 'R' : 0, start[id] || 0); } }
  L.sm = L.length; const at = (id, u, lat, up) => { const S = pieces()[id].L, q = S[Math.round((S.length - 1) * u)], r = q.w / 2, h = r - Math.sqrt(Math.max(0, r * r - lat * lat)); return q.p.clone().addScaledVector(q.R, lat).addScaledVector(q.U, h + up); }, it = (kind, id, u, lat = 0, up = 1.3, e = {}) => t.items.push({ kind, p: at(id, u, lat, up), i: start[id] + Math.round(pieces()[id].L.length * u), lat, chunk: 0, got: false, id, ...e });
  if (!t.race || o.baby) { const run = (id, a, b, n, f = () => 0, up) => { for (let k = 0; k < n; k++) { const u = k / (n - 1 || 1); it('chil', id, a + (b - a) * u, f(u), up); } }; run('T_loop', .08, .4, 6, u => Math.sin(u * 6) * 2); run('T_loop', .62, .86, 6); run('T_split_B', .3, .8, 3); run('T_split_G', .3, .8, 3); run('T_blue', .2, .8, 5, u => 3.2 * Math.sin(u * 5)); run('T_purple', .2, .8, 5, u => -3.2 * Math.sin(u * 5)); run('T_basin', .15, .85, 9, () => -2.6); run('T_arc', .2, .85, 7, u => u * 0 + 2.4); run('T_stairs', .1, .42, 5, () => -4); run('T_stairs', .58, .9, 5, () => 3); run('T_red', .15, .85, 6);
    it('lantern', 'T_loop', .72, 0, 6.2); it('lantern', 'T_basin', .52, -4.2, 2.2); it('lantern', 'T_stairs', .5, -5.4, 1.8); }
  if (!o.baby && !o.puff) { it('orb', 'T_purple', .45, 2, 1.8, { color: RED }); it('orb', 'T_stairs', .25, 2, 1.8, { color: METAL }); it('orb', 'T_arc', .5, 1.6, 1.8, { color: GIANT }); }
  const S = pieces().T_stairs.L, q = S[Math.round(S.length / 2)]; t.post = { p: q.p.clone(), T: q.T, R: q.R, r: 1.15, h: 9 }; t.build(); t.minY = 0; return t;
}
Track.prototype.strip = function (a, b, arm, i) { const A = this.sect(a), B = this.sect(b), W = (s, q) => s.p.clone().addScaledVector(s.R, q[0]).addScaledVector(s.U, q[1]), pa = A.map(q => W(a, q)), pb = B.map(q => W(b, q)); this.arm = arm; for (let k = 0; k < pa.length - 1; k++) { this.tri(pa[k], pb[k], pb[k + 1], 0, 0, i); this.tri(pa[k], pb[k + 1], pa[k + 1], 0, 0, i); } this.arm = 0; };
// ---- a player inside a column, on the screw or in the chute
const _p = new V3(), _q = new V3(), _r = new V3(), _s = new V3(), _w = new V3();
// the post in the middle of the staircase: round it on one side or the other
Sim.prototype.postHit = function () { const o = this.tr.post; _p.subVectors(this.p, o.p); if (_p.lengthSq() > 120 || _p.y > o.h) return; _p.y = 0; const d = _p.length(), r = o.r + this.rad; if (d >= r || d < 1e-4) return; _p.divideScalar(d); this.p.addScaledVector(_p, r - d); const vn = this.v.dot(_p); if (vn < 0) { this.v.addScaledVector(_p, -vn * 1.5); if (vn < -6) this.emit('thud', -vn); } if (Math.abs(_p.dot(o.T)) > .93) this.p.addScaledVector(o.R, (this.p.x * o.R.x + this.p.z * o.R.z > o.p.x * o.R.x + o.p.z * o.R.z ? 1 : -1) * .08); };
Sim.prototype.lapNow = function () { let k = 0; for (const l of this.tr.laps) if (this.idx >= l.i) k++; return k; };
Sim.prototype.tubeIn = function () { const L = this.tr.tubes; for (const q of L) if (this.idx >= q.i0 && this.idx < q.i1 && this.p.distanceToSquared(q.l.P[0]) < 200) { const v = this.v.length(); this.sl = { q, s: 0, v: cl(v, 16, 40), t: 0, extra: 0, a: this.p.clone(), wait: q.l.kind === 'lift' ? 1 : 0 }; this.emit('tube', q.l); if (q.l.kind === 'lift') { this.arm = armOf(this.tr.tubes.filter(z => z.l.kind === 'lift' && z.i0 < q.i0).length); this.emit('lap', this.lapNow()); if (!this.shared) for (const it of this.tr.items) if (it.kind === 'chil') it.got = false; } return true; } return false; };
Sim.prototype.tube = function (dt, inp) {
  const z = this.sl, q = z.q, l = q.l, tr = this.tr, mb = tr.mb; z.t += dt; this.ground = 0; this.airT = .1; this.stuck = 0; this.carry = null; this.launchT = 0; this.tumT = this.flatT = 0; this.surf = 0; _q.copy(this.p); if (inp.slash || inp.flick || inp.tap) z.extra = Math.min(9, z.extra + 2.6);
  if (z.st) { // the first ride: he is on his own thread, and the clock decides where that is
    const pl = mb.pl, j = 2 * Math.min(pl.n - 1, this.slot || 0) + 1, h = slotH(pl, j, mb.t), H = l.sB - l.sA; if (h < H) { z.s = l.sA + Math.max(0, h); on(l, z.s, this.p); z.v = LV; this.v.set(0, mb.t < -pl.TR ? 0 : LV, 0); this.ball = false; this.airT = .05; this.up.copy(Y); { const w = (mb.t - pl.S[j].on) / WALK; if (w < 1) { const k = 1 - sm(cl(w, 0, 1)) * .4 - cl(w, 0, 1) * .6; this.p.x += 13.5 * k; if (w > 0) this.v.set(-13.5 / WALK * .8, 0, 0); this.F.set(-1, 0, .1).normalize(); } else if (mb.t < -1) this.F.set(1, 0, .3).normalize(); else this.F.set(-.6, 0, .8).normalize(); }  this.Rt.crossVectors(this.F, this.up); this.idx = q.i0; return; } z.st = 0; this.standing = 0; z.s = l.sA + h; this.emit('off'); }
  if (l.kind === 'lift' && z.s < l.sB) { const s0 = z.s; if (z.s < l.sA) { z.v = Math.max(24, z.v - 20 * dt); z.s = Math.min(l.sA, z.s + z.v * dt); }
    else { if (z.wait) { /* onto the next free thread */ let free = true; const H = l.sB - l.sA, ph = (mb.t - mb.top(mb.M0) + H / LV) / TICK, f = ph - Math.floor(ph); for (const m of mb.list()) if (m.lift && Math.abs(m.p.y - MR - LY0) < PITCH * .8) free = false; if (free && (f < .12 || z.hold > TICK)) { z.wait = 0; z.v = LV; this.emit('up'); } else { z.hold = (z.hold || 0) + dt; } } if (!z.wait) z.s += LV * dt; } this.ball = false; if (!z.wait && z.s < l.sB - 16) { const c = this.cine ||= { p: new V3(), l: new V3() }, y = this.p.y; c.p.set(26, y + 5, 21); c.l.set(liftX, y + 4, PZ); } else this.cine = null; }
  else { this.cine = null; const a = on(l, z.s, _p), b = on(l, z.s + .4, _r); const dy = (b.y - a.y) / .4; z.v = cl(z.v - dy * G * .9 * dt - (z.v > 40 ? (z.v - 40) * 6 * dt : 0), 18, 60); z.s += z.v * dt; this.ball = !this.puff; }
  on(l, z.s, this.p); if (z.t < .22) this.p.lerpVectors(z.a, this.p, sm(z.t / .22)); this.v.subVectors(this.p, _q).divideScalar(dt); if (this.v.length() > 60) this.v.setLength(60); this.up.copy(Y); _w.copy(this.v).setY(0); if (_w.length() > 6) { this.F.lerp(_w.normalize(), Math.min(1, dt * 14)).normalize(); } this.Rt.crossVectors(this.F, this.up); this.idx = Math.min(q.i1, q.i0 + Math.floor(z.s / l.len * (q.i1 - q.i0))); this.lane = 0; this.maxProg = Math.max(this.maxProg, tr.lanes[0][this.idx].s);
  if (this.v.length() > 1) { _s.crossVectors(Y, _w.copy(this.v).normalize()); if (_s.lengthSq() > .01) this.spin.premultiply(_Q.setFromAxisAngle(_s.normalize(), this.v.length() * dt / Math.max(.6, this.rad))); }
  if (z.s >= l.len) { this.sl = null; this.idx = q.i1 + 1; const s = tr.lanes[0][this.idx]; this.v.copy(l.kind === 'end' ? l.T : s.T).multiplyScalar(l.kind === 'end' ? 13 : cl(z.v * .72 + z.extra, 20, 38)); this.F.copy(s.T).setY(0).normalize(); this.airT = 0; this.ground = .05; this.safe = Math.max(this.safe, .35); if (l.kind === 'lift') this.noMb = 2; else this.noMb = Math.max(this.noMb || 0, .5); this.emit('tubeout', l); }
};
import { Quaternion } from 'three'; const _Q = new Quaternion();
