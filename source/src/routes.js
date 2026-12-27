// Other ways to go. Every stage has a few: walls at right angles to the street, a road that turns right over it, and sky decks you have to earn.
// They are laid beside the finished road, always lead back onto it, and a miss only drops you on the street below.
import { Vector3 as V3, Quaternion as Q, Matrix4 as M4 } from 'three';
import { DECKS } from './decks.js';
import { Track, BOOST, ORANGE, BLUE, rng } from './core.js';
const D = Math.PI / 180, ss = u => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * (3 - 2 * u); };
export const LEN = { wall: 124, grip: 140, over: 132 };
// shape of each kind: how far to the side, how high and how far tipped over, k samples in out of n
function shape(kind, k, n, s, sd, w) {
  const e0 = s.w / 2 + w / 2 - .3, inn = s.w / 2 - 1.2, lead = 18;
  const flat = (u, i = inn) => ({ lat: i + (e0 - i) * s5(u), up: .06 + .1 * s5(u), a: 0 });
  if (k < lead) return flat(k / lead); if (n - k < lead + 5) { const f = flat((n - k) / (lead + 5), .8); if (kind === 'over') f.lat = -f.lat; return f; }
  const u = (k - lead) / (n - lead * 2 - 5);
  if (kind === 'over') { const a = 360 * ss(u) * D, R = 8.6, far = u > .5 ? -1 : 1; return { lat: far * e0 * (1 + Math.cos(a)) / 2 + R * .62 * Math.sin(a), up: .16 + R * (1 - Math.cos(a)), a }; }
  const m = Math.min(1, Math.min(u, 1 - u) / .32), a = 90 * D * ss(m), hinge = s.w / 2 - .3 + 1.6 * ss(m); return { lat: hinge + Math.cos(a) * w / 2, up: .16 + Math.sin(a) * w / 2, a };
}
const s5 = u => { u = u < 0 ? 0 : u > 1 ? 1 : u; return u * u * u * (u * (u * 6 - 15) + 10); };
const round = (P0, sg) => { const m = P0.length - 1; return P0.map((p, j) => { const v = sg(j) * Math.min(1, Math.min(j, m - j) / 10); if (v < .3) return p.clone(); const h = Math.min(j, m - j, Math.ceil(v * 2.6)), q = new V3(); let w = 0; for (let k = -h; k <= h; k++) { const g = Math.exp(-k * k / (2 * v * v)); w += g; q.addScaledVector(P0[j + k], g); } return q.divideScalar(w); }); };
// ---- The upper deck. A ramp leaves the side of the road, climbs, swings in over the street and runs along up there for hundreds of metres, over hills and from side to side.
// Halfway comes a loop that lies on its side. It comes out one storey higher, rolls once right round, and a long ramp brings you down again.
const TILT = 42 * D, RL = 13, UPL = 82;
function deck(t, i0, N, sd, o) {
  const M = t.lanes[0], H = o.h || 15, Y = new V3(0, 1, 0), S = [], w = o.w, side = s => new V3(s.R.x, 0, s.R.z).normalize().multiplyScalar(sd), hi = o.loop ? H + (w + 3) * Math.cos(TILT) : H, down = Math.round(34 + hi * 2.9), kl = o.loop ? UPL + 34 + Math.round(Math.max(0, N - UPL - down - 150) * .35) : 1e9; let bl = 0, bu = 0;
  const kc = N - down - 62, rollOK = o.roll && kc > (o.loop ? kl + 24 : UPL + 10);
  /* up there the hills of the street below are only long swells */ const avg = k => { let y = 0, w = 0; for (let q = -36; q <= 36; q += 3) { const s = M[Math.max(i0, Math.min(i0 + N, i0 + k + q))], g = Math.exp(-q * q / 392); y += s.p.y * g; w += g; } return y / w; };
  const at = k => { const s = M[i0 + k], e0 = s.w / 2 + w / 2 - .3, inn = s.w / 2 - 1.2, q = N - k; let lat, up;
    const top = H + bu + 2.2 * Math.sin((k - UPL) / 62 * Math.PI * 2) * s5((k - UPL) / 40) * s5((q - down) / 40), wv = bl + 6 * Math.sin((k - UPL) / 120 * Math.PI * 2) * s5((k - UPL) / 50) * s5((q - down) / 50);
    if (o.kick && k < UPL + 40) { lat = wv; up = top; } else if (k < 24) { lat = inn + (e0 + 1.2 - inn) * s5(k / 24); up = .06 + .1 * s5(k / 24) + (k > 16 ? (top - .16) * s5((k - 16) / (UPL - 16)) : 0); } else if (k < UPL + 30) { up = .16 + (top - .16) * s5((k - 16) / (UPL - 16)); lat = (e0 + 1.2) + (wv - e0 - 1.2) * s5((k - 54) / 54); }
    else if (q < 26) { lat = .8 + (e0 + 1.2 - .8) * s5(q / 26); up = .06 + .1 * s5(q / 26) + (q > 18 ? (top - .16) * s5((q - 18) / (down - 18)) : 0); } else if (q < down + 26) { up = .16 + (top - .16) * s5((q - 18) / (down - 18)); lat = (e0 + 1.2) + (wv - e0 - 1.2) * s5((q - 60) / (down - 34)); } else { lat = wv; up = top; }
    const near = Math.max(1 - k / 30, 1 - q / 30, 0), U = Y.clone().lerp(s.U, s5(near)).normalize(); const p = s.p.clone().addScaledVector(side(s).lerp(s.R.clone().multiplyScalar(sd), s5(near)).normalize(), lat).addScaledVector(U, up); p.y += (avg(k) - s.p.y) * s5((k - 26) / 50) * s5((q - 26) / 50); return { s, k, p, U, a: 0 }; };
  for (let k = 0; k <= N; k++) {
    const c = at(k); if (k > kl - 20 && k < kl) c.lean = s5((k - kl + 20) / 20); if (k > kl && k < kl + 20) c.lean = 1 - s5((k - kl) / 20); if (rollOK && k >= kc && k <= kc + 54) c.spin = (k - kc) / 54; S.push(c);
    if (k === kl) { // round on its side: the circle leans over, and the way out clears the way in by one road
      c.lean = 1; const s = c.s, e = side(s).multiplyScalar(Math.cos(TILT)).addScaledVector(Y, Math.sin(TILT)), T = at(k + 1).p.sub(at(k - 1).p); T.addScaledVector(e, -T.dot(e)).normalize(); const m = side(s).multiplyScalar(-Math.sin(TILT)).addScaledVector(Y, Math.cos(TILT)); m.addScaledVector(T, -m.dot(T)).normalize(); const n = Math.round(2 * Math.PI * RL), dr = w + 3;
      for (let j = 1; j <= n; j++) { const u = j / n, th = u * 2 * Math.PI; S.push({ s, k, p: c.p.clone().addScaledVector(T, RL * Math.sin(th)).addScaledVector(e, RL * (1 - Math.cos(th))).addScaledVector(m, dr * ss(u)), U: e.clone().multiplyScalar(Math.cos(th)).addScaledVector(T, -Math.sin(th)), loop: 1, fix: 1 }); }
      bl -= dr * Math.sin(TILT); bu += dr * Math.cos(TILT);
    }
  }
  if (o.kick) while (S[0].k < 72) S.shift(); /* no ramp here: three walls bounce you up to it */
  const P = round(S.map(q => q.p), j => { let d = 1e9; for (let k = -16; k <= 16; k++) if (S[j + k] && S[j + k].loop) d = Math.min(d, Math.abs(k)); const c = S[j]; const e = o.kick ? N - c.k : Math.min(c.k, N - c.k), a = e < 30 ? 3.6 : Math.min(7, 3.6 + (e - 30) * .12); return d < 17 ? Math.min(a, 1.8 + d * .3) : a; });
  return S.map((q, j) => { const a = P[Math.max(0, j - 1)], b = P[Math.min(P.length - 1, j + 1)], T = b.clone().sub(a).normalize(), U = q.U.clone(); if (q.lean && !q.fix) { const e = side(q.s).multiplyScalar(Math.cos(TILT)).addScaledVector(Y, Math.sin(TILT)); U.applyAxisAngle(new V3().crossVectors(U, e).normalize(), Math.acos(Math.max(-1, Math.min(1, U.dot(e)))) * q.lean); } U.addScaledVector(T, -U.dot(T)).normalize(); if (q.spin !== undefined) U.applyAxisAngle(T, -sd * 2 * Math.PI * ss(q.spin));
    const lv = o.kick && j < 12 ? 0 : s5((Math.min(j, S.length - 1 - j) - 22) / 24); if (lv > 0 && !q.lean && q.spin === undefined && !q.fix) { const A = P[Math.max(0, j - 6)], B = P[Math.min(P.length - 1, j + 6)], h0 = Math.atan2(P[j].x - A.x, P[j].z - A.z), h1 = Math.atan2(B.x - P[j].x, B.z - P[j].z); let dh = h1 - h0; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); U.applyAxisAngle(T, -lv * Math.max(-.2, Math.min(.2, dh * .8))); }
    return { p: P[j], T, U, R: new V3().crossVectors(T, U), w, mi: i0 + q.k, s: q.s.s, chunk: q.s.chunk, k: q.k, deg: 0, st: q.fix || q.lean || q.spin !== undefined ? 1 : 0, loop: q.loop, cork: q.spin !== undefined && !q.lean, up: P[j].y - q.s.p.y }; });
}
function roomFor(t, i0, N, C, o) {
  const M = t.lanes[0], end = i0 + N; if (end > M.length - 60) return false;
  for (let k = 1; k < C.length; k++) { const c = C[k], a = C[k - 1].T.dot(c.T); if (a < .9925 || (!c.loop && !c.st && (c.T.y > .56 || c.T.y < -.66))) return false; } /* round, and never too steep to roll up */
  for (let k = -4; k <= N + 8; k += 2) { const s = M[i0 + k], ramp = k < 74 || N - k < 74; if (!s || s.air || s.stick || s.ride || (t.tolls && s.surf === 7)) return false; if (ramp && (s.surf || s.prof !== 'flat' || s.w < 9 || s.U.y < .84 || Math.abs(s.T.y) > .5)) return false; }
  for (const k of [-18, 0, N - 24]) for (let j = 0; j < 30; j += 4) { const q = M[i0 + k + j]; if (!q || q.air || q.stick || q.surf || q.prof !== 'flat' || q.T.dot(M[i0 + k].T) < (k < N - 24 ? .87 : .78)) return false; }
  for (const c of t.cps) if ((c.i > i0 - (o.kick ? 4 : 33) && c.i < i0 + 76) || (c.i > end - 80 && c.i < end + 5)) return false; solids(t); for (const d of t.decos) { const L = SOLID[d.kind]; if (L && end > d.di - 12 && i0 < d.di + L) return false; if (d.kind === 'sign' && d.di !== undefined && ((d.di > i0 && d.di < i0 + 70) || (d.di > end - 80 && d.di < end))) return false; }
  for (const c of t.chains || []) if (end > c.i - 8 && i0 < c.i + 60) return false;
  for (const m of t.movers) { if (m.ob || m.sal) continue; const r = (m.r + 6) ** 2; for (let k = 0; k < C.length; k += 2) if (C[k].p.distanceToSquared(m.p0) < r) return false; }
  for (const h of t.hooks) for (let k = 0; k < C.length; k += 3) if (C[k].p.distanceToSquared(h.pos) < 484) return false; for (const l of t.launchers) for (let k = 0; k < C.length; k += 3) if (C[k].p.distanceToSquared(l.p) < 400) return false;
  for (const q of t.clear || []) for (let k = 0; k < C.length; k += 4) if (C[k].p.distanceToSquared(q.p) < 324) return false;
  for (const [li, L] of t.lanes.entries()) for (let j = 0; j < L.length; j += 2) { const q = L[j]; if (!li && ((j > i0 - 26 && j < i0 + 26) || (j > end - 30 && j < end + 30))) continue; for (let k = 0; k < C.length; k += 2) { const c = C[k], dx = q.p.x - c.p.x, dy = q.p.y - c.p.y, dz = q.p.z - c.p.z, m = (q.w + c.w) / 2 + (li ? 2 : .5); if (dx * dx + dz * dz < m * m && Math.abs(dy) < (q.prof === 'pipe' ? 12 : 9)) return false; } }
  for (let j = 0; j < C.length; j += 2) for (let k = j + 24; k < C.length; k += 2) if (C[j].p.distanceToSquared(C[k].p) < 81) return false;
  return true;
}
function lay(t, i0, kind, sd) {
  const M = t.lanes[0], n = LEN[kind], w = { wall: 9, grip: 11, over: 8.5 }[kind], S = [], k0 = 0;
  for (let k = k0; k <= n; k++) { const s = M[i0 + k], q = shape(kind, k, n, s, sd, w); S.push({ s, k, q, p: s.p.clone().addScaledVector(s.R, sd * q.lat).addScaledVector(s.U, q.up) }); }
  { const P0 = S.map(o => o.p), m = S.length - 1; S.forEach((o, j) => { const v = 3.6 * Math.min(1, Math.min(j, m - j) / 10); if (v < .3) return; const h = Math.min(j, m - j, Math.ceil(v * 2.6)), q = new V3(); let w = 0; for (let k = -h; k <= h; k++) { const g = Math.exp(-k * k / (2 * v * v)); w += g; q.addScaledVector(P0[j + k], g); } o.p = q.divideScalar(w); }); } /* round, also where the main road under it bends */
  return S.map((o, j) => { const a = S[Math.max(0, j - 1)].p, b = S[Math.min(S.length - 1, j + 1)].p, T = b.clone().sub(a).normalize(), U = o.s.U.clone().multiplyScalar(Math.cos(o.q.a)).addScaledVector(o.s.R, -sd * Math.sin(o.q.a)); U.addScaledVector(T, -U.dot(T)).normalize(); return { p: o.p, T, U, R: new V3().crossVectors(T, U), w, mi: i0 + o.k, s: o.s.s, chunk: o.s.chunk, k: o.k, deg: o.q.a / D }; });
}
const SOLID = { bridge: 112, liziba: 66, dredge: 84, escalator: 70, gatehouse: 16, stilts: 0 };
function solids(t) { const M = t.lanes[0]; for (const d of t.decos) if ((SOLID[d.kind] || d.kind === 'sign') && d.di === undefined) { let b = 0, bd = 1e9; M.forEach((s, i) => { const e = s.p.distanceToSquared(d.p); if (e < bd) { bd = e; b = i; } }); d.di = b; } }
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
// The same road surface as everywhere else in the stage. A push from underneath keeps you fast enough for the walls and the loops.
function build(t, i0, kind, sd, C, o = {}) {
  const M = t.lanes[0], up2 = kind === 'deck', li = t.lanes.length, L = [], n = C.at(-1).k; t.lanes.push(L); t.built.push(0); L.main = i0; L.kind = kind;
  let run = C[0].s; C.forEach((c, j) => { if (j) run += c.p.distanceTo(C[j - 1].p); c.ts = run; const e = Math.min(j, C.length - 1 - j), tip = c.deg > 7 && c.deg < 353, st = up2 ? c.st : tip || e > 8 ? 1 : 0;
    L.push({ ...c, rail: up2 ? c.k > 24 && n - c.k > 24 : tip && c.deg > 62 && c.deg < 298, surf: 0, push: e < 5 ? 0 : up2 ? (c.st ? 31 : c.k < 100 ? 25 : 0) : 30, hold: !up2 ? 0 : c.k > (o.kick ? 84 : 30) && n - c.k > 28 ? 1 : c.k > 6 && c.k <= 30 && !o.kick || n - c.k <= 28 && n - c.k > 6 ? 2 * sd : 0, prof: 'flat', stick: st, gv: .5, air: false, brk: false, side: 1 });
    const kx = Math.floor(c.p.x / 20), kz = Math.floor(c.p.z / 20); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const key = (kx + a + 5000) * 1e8 + 5000 * 1e4 + (kz + b + 5000), v = t.killMap.get(key); if (v === undefined || v > c.p.y) t.killMap.set(key, c.p.y); } });
  /* and on the way up to the turn-off he cannot overshoot it */ if (!o.kick) for (let k = -34; k < 5; k++) { const m = M[i0 + k]; if (m && !m.air && !m.stick) m.hold = 2 * sd; }
  /* no railing in the way where it leaves and where it comes back */ for (const a of [i0 - 8, i0 + n - 34]) for (let k = 0; k < 42; k++) if (M[a + k] && !M[a + k].stick) M[a + k].rail = false;
  const chil = (s, lat, up) => t.items.push({ kind: 'chil', p: s.p.clone().addScaledVector(s.R, lat).addScaledVector(s.U, up), chunk: s.chunk, got: false });
  if (!o.kick) for (let k = 1; k < 6; k++) { const m = M[i0 - 20 + k * 4]; if (m) chil(m, sd * (m.w / 2 - 2.6) * (k / 5), 1.3); } for (let j = 5; j < L.length - 8; j += up2 ? 6 : 5) chil(L[j], up2 && !L[j].stick ? Math.sin(j * .09) * 2 : 0, 1.3);
  if (up2) { if (!t.lanterned) { t.lanterned = 1; const q = L[Math.round(L.length * .62)]; t.items.push({ kind: 'lantern', p: q.p.clone().addScaledVector(q.U, 2.2), chunk: 0, got: false }); }
    /* a power you would have met down on the street hangs up here too */ for (const o of t.items.filter(q => q.kind === 'orb' && q.i > i0 + 20 && q.i < i0 + n - 20)) { let j = L.findIndex(q => q.mi >= o.i); while (j < L.length && L[j].stick) j++; const q = L[j]; if (q) t.items.push({ ...o, p: q.p.clone().addScaledVector(q.R, o.lat || 0).addScaledVector(q.U, 1.75), up: 1 }); } }
  if (o.kick) { // three walls, left, right, left, each higher. The first one stands on the road: roll into it and off you go
    const land = L[9].p.clone().add(new V3(0, 1.3, 0)), P = [0, 1, 2].map(k => { const s = M[i0 + 18 + k * 17], e = k % 2 ? -sd : sd, n = s.R.clone().multiplyScalar(-e); return { s, n, p: s.p.clone().addScaledVector(s.R, e * (s.w / 2 + (k ? 1.5 : -.2))).addScaledVector(s.U, [2.5, 8, o.h - .6][k]) }; });
    P.forEach((q, k) => { const to = k < 2 ? P[k + 1].p.clone().addScaledVector(P[k + 1].n, .9) : land, a = q.p.clone().addScaledVector(q.n, 1.2), hw = k ? 4.6 : 6.5, hh = 2.5, b = new M4().makeBasis(q.s.T.clone(), q.s.U.clone(), q.s.R.clone()), quat = new Q().setFromRotationMatrix(b); /* x along the road, y up, z across it */
      (t.kicks ||= []).push({ p: q.p, n: q.n, T: q.s.T, U: q.s.U, hw, hh, to, t: Math.max(.62, a.distanceTo(to) / 27), chunk: q.s.chunk, k, low: !k }); t.mover({ kind: 'kickwall', half: new V3(hw, hh, .3), pos: q.p.clone().addScaledVector(q.n, -.3), quat, k, face: Math.sign(q.n.dot(q.s.R)) }); });
    for (let k = 0; k < 5; k++) chil(M[i0 + 2 + k * 3], sd * (M[i0].w / 2 - 2) * (k + 1) / 5, 1.3);
  }
  return 1;
}
// list: [checkpoint it comes after, kind, side]. It goes wherever there is room between that checkpoint and the next one.
export { deck, roomFor };
// three walls, left, right, left, that bounce you up onto a deck over the street. For the short stages (shorts5.js): put at the first place it fits
export function bounce(t, i0) {
  t.lanterned = 1; for (const a of [i0, i0 + 6, i0 + 12]) for (const N of [200, 180, 230, 260]) for (const sd of [1, -1]) for (const h of [13, 12, 15]) { const o = { loop: 0, roll: 0, h, w: 9.5, kick: 1 }, C = deck(t, a, N, sd, o); if (roomFor(t, a, N, C, o)) { build(t, a, 'deck', sd, C, o); (t.alts ||= []).push(['bounce', N, sd, a]); return true; } }
  return false;
}
export function routes(t, list) {
  t.smooth(); t.missed = 0; const used = new Set(), tail = [], M0 = t.lanes[0], taken = [];
  // first the long ones. Where they fit was worked out beforehand (bake.mjs): [after sample, length, side, loop, roll, height]
  for (const [i, N, sd, loop, roll, hh, kick] of (t.puff ? DECKS.p : t.race ? DECKS.r : DECKS.c)[list ? list.id : -1] || []) { const o = { loop, roll, h: hh, w: 9.5, kick }, hit = [i, N, sd, deck(t, i, N, sd, o), o];
    if (hit) { /* the street opens out where the ramp leaves it */ if (!kick) for (let k = -30; k < 24; k++) { const s = M0[hit[0] + k]; if (s && !s.stick) s.w += 5 * s5((k + 30) / 22) * s5((24 - k) / 16); } hit[3] = deck(t, hit[0], hit[1], hit[2], hit[4]); build(t, hit[0], 'deck', hit[2], hit[3], o); taken.push([hit[0], hit[0] + hit[1]]); t.alt = (t.alt || 0) + 1; (t.alts ||= []).push(['deck', hit[1], hit[2], hit[0], !!hit[4].loop, !!hit[4].roll]); } }
 const run = (c, kind, sd0) => {
    const a = t.cps[c - 1], b = t.cps[c]; if (!a) return false; const lo = a.i + 8, hi = (b ? b.i : t.lanes[0].length - 30) - LEN[kind] - 6, s = t.lanes[0];
    for (let i = lo; i <= hi; i += 3) for (const sd of [sd0, -sd0]) { if (Math.abs(s[i].T.y) > .56) continue; let bad = false; for (let k = 0; k <= LEN[kind]; k += 12) { const q = s[i + k]; if (!q || q.air || q.stick || q.ride || q.surf || q.prof !== 'flat') { bad = true; break; } } if (bad) break; const C = lay(t, i, kind, sd); if (!fits(t, i, kind, C)) continue; build(t, i, kind, sd, C); t.alt = (t.alt || 0) + 1; (t.alts ||= []).push([c, kind, sd, i]); used.add(c); return true; }
    return false; };
  const K = k => k; for (const [c, k, sd = 1] of (list || [])) if (!run(c, K(k), sd)) tail.push([k, sd]);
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
