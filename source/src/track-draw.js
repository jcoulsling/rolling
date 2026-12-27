// A track somebody drew: a line of points and the things put along it, made into a road that can be rolled.
// A drawing is { n: name, look, light, tr: traffic 0-2, p: [[x, z, y], ...] about 4 m apart, o: [[kind, metres along, to the side], ...] }.
import { Vector3 as V3 } from 'three';
import { Track, RED, ORANGE, YELLOW, BLUE, INDIGO, VIOLET, GIANT, BOOST } from './core.js';
import { dress } from './street.js';
import { closer } from './levels.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
export const LOOKS = [['mist', 'Rooftops'], ['gold', 'Old town'], ['green', 'Monorail'], ['dusk', 'Red tiles'], ['dawn', 'Hill stairs'], ['neon', 'Highway']];
export const LIGHTS = [['mist', 'Day'], ['dawn', 'Morning'], ['dusk', 'Sunset'], ['neon', 'Neon night'], ['gold', 'Lantern night'], ['dust', 'Hot haze']];
// what can be put down. len: how much straight road it needs (0 = it just stands there)
export const THINGS = [{ k: 'chil', n: 'Chillies', ic: 'chil' }, { k: 'lan', n: 'Lantern', ic: 'lan' }, { k: 'boost', n: 'Boost', ic: 'bolt', len: 22 }, { k: 'pad', n: 'Jump pad', ic: 'pad', len: 56 }, { k: 'gap', n: 'Gap', ic: 'gap', len: 40 }, { k: 'loop', n: 'Loop', ic: 'loop', len: 60 }, { k: 'swing', n: 'Swing', ic: 'tongue', len: 72 }, { k: 'crate', n: 'Crate', ic: 'crate' }, { k: 'spin', n: 'Spinner', ic: 'again' }, { k: 'wall', n: 'Brick wall', ic: 'wall', len: 34 }, { k: 'cp', n: 'Checkpoint', ic: 'flag' }];
export const MAXLEN = 2600, MINLEN = 120;
// the drawn line, evenly every 2 m, with its corners rounded so that a road fits round them, hills he can climb, and room to pass under itself
export function smoothLine(p) {
  if (p.length < 2) return p.map(q => new V3(q[0], q[2], q[1])); let P = p.map(q => new V3(q[0], q[2], q[1])); const even = (P, d) => { const o = [P[0].clone()]; let need = d; for (let i = 1; i < P.length; i++) { let a = P[i - 1], l = Math.hypot(P[i].x - a.x, P[i].z - a.z), u = 0; while (l - u >= need) { u += need; need = d; o.push(a.clone().lerp(P[i], u / l)); } need -= l - u; } if (o.length < 2 || o[o.length - 1].distanceTo(P[P.length - 1]) > d * .5) o.push(P[P.length - 1].clone()); return o; };
  P = even(P, 2); const pass = k => { for (; k > 0; k--) { const Q = P.map(q => q.clone()); for (let i = 1; i < P.length - 1; i++) { P[i].x = (Q[i - 1].x + Q[i + 1].x) / 4 + Q[i].x / 2; P[i].z = (Q[i - 1].z + Q[i + 1].z) / 4 + Q[i].z / 2; } } }; pass(5);
  for (let g = 0; g < 400; g++) { // only the corners that are too tight are opened up; the rest stays where it was drawn
    const n = P.length, w = new Float32Array(n); let bad = 0; for (let i = 3; i < n - 3; i++) { const a = Math.atan2(P[i].z - P[i - 3].z, P[i].x - P[i - 3].x), b = Math.atan2(P[i + 3].z - P[i].z, P[i + 3].x - P[i].x); let e = Math.abs(b - a); if (e > Math.PI) e = 2 * Math.PI - e; if (e / 6 > 1 / 15) { bad = 1; for (let k = -9; k <= 9; k++) if (i + k > 0 && i + k < n - 1) w[i + k] = Math.max(w[i + k], 1 - Math.abs(k) / 10); } }
    if (!bad) break; for (let r = 0; r < 6; r++) { const Q = P.map(q => [q.x, q.z]); for (let i = 1; i < n - 1; i++) if (w[i]) { P[i].x += ((Q[i - 1][0] + Q[i + 1][0]) / 2 - Q[i][0]) * w[i] * .9; P[i].z += ((Q[i - 1][1] + Q[i + 1][1]) / 2 - Q[i][1]) * w[i] * .9; } } P = even(P, 2);
  } return hills(P);
}
function hills(P) {
  const n = P.length, flat = k => { for (; k > 0; k--) { const y = P.map(q => q.y); for (let i = 1; i < n - 1; i++) P[i].y = (y[i - 1] + y[i + 1]) / 4 + y[i] / 2; } }; flat(16);
  for (let g = 0; g < 10; g++) { let hit = 0; for (let i = 0; i < n; i += 2) for (let j = i + 13; j < n; j += 2) { const dx = P[i].x - P[j].x, dz = P[i].z - P[j].z; if (dx * dx + dz * dz > 200) continue; const dy = P[i].y - P[j].y; if (Math.abs(dy) > 8.6) continue; hit = 1; const s = dy >= 0 ? 1 : -1, m = (9 - Math.abs(dy)) * .5; for (let k = -26; k <= 26; k++) { const w = Math.exp(-((k / 11) ** 2)) * m * .55; if (P[i + k] && i + k < (i + j) / 2) P[i + k].y += s * w; if (P[j + k] && j + k > (i + j) / 2) P[j + k].y -= s * w; } } flat(2); if (!hit) break; }
  for (let g = 0; g < 60; g++) { let hit = 0; for (let i = 1; i < n; i++) { const d = P[i].y - P[i - 1].y, up = .42 * 2, dn = -.72 * 2; if (d > up || d < dn) { hit = 1; const e = d - cl(d, dn, up); P[i].y -= e * .55; P[i - 1].y += e * .45; } } if (!hit) break; } flat(5); return P;
}
export const lengthOf = P => { let l = 0; for (let i = 1; i < P.length; i++) l += P[i].distanceTo(P[i - 1]); return l; };
const hash = s => { let h = 7; for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0; return (h >>> 0).toString(36); }; export const idOf = d => 'my' + hash(JSON.stringify([d.p, d.o, d.tr]));
// kind of player: '' the chameleon, 'p' the pufferfish, 'g' the gecko
export function drawTrack(d, ch = 'c', bare) {
  const t = new Track(77, ch === 'p'); if (ch === 'g') t.race = true; let P = smoothLine(d.p); if (P.length < 8) return null; const step = 2;
  // big pieces need straight road: the line is pulled straight there
  const O = (d.o || []).map(q => ({ k: q[0], u: q[1], lat: q[2] || 0, ...THINGS.find(x => x.k === q[0]) })).filter(q => q.n).sort((a, b) => a.u - b.u); let busy = -9; const big = []; for (const q of O) if (q.len) { q.u = Math.max(q.u, busy + 6, 26); busy = q.u + q.len; if (q.u + q.len > (P.length - 1) * step - 14) q.off = 1; else big.push(q); }
  for (const q of big) { const a = Math.max(0, Math.floor((q.u - 4) / step)), b = Math.min(P.length - 1, Math.ceil((q.u + q.len * (q.k === 'loop' ? .5 : 1)) / step)), A = P[a].clone(), B = P[b].clone(); for (let i = a; i <= b; i++) { const w = sm((i - a) / 5) * sm((b - i) / 5), c = A.clone().lerp(B, (i - a) / (b - a || 1)); P[i].lerp(c, w); } } if (big.length) for (let k = 0; k < 8; k++) { const Q = P.map(q => q.clone()); for (let i = 1; i < P.length - 1; i++) P[i].copy(Q[i - 1]).add(Q[i + 1]).multiplyScalar(.25).addScaledVector(Q[i], .5); }
  const N = P.length - 1, at = u => { const x = cl(u / step, 0, N - .0001), i = Math.floor(x); return P[i].clone().lerp(P[i + 1], x - i); }, U = []; { let l = 0; U.push(0); for (let i = 1; i <= N; i++) U.push(l += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z)); } /* plan length of every point */ const plan = u => { let i = Math.max(1, Math.min(N, Math.floor(u / step))); while (i < N && U[i] < u) i++; while (i > 1 && U[i - 1] > u) i--; const f = cl((u - U[i - 1]) / (U[i] - U[i - 1] || 1), 0, 1); return P[i - 1].clone().lerp(P[i], f); }, END = U[N];
  let B0 = null, u = 0; const tan = u => plan(Math.min(END, u + 2)).sub(plan(Math.max(0, u - 2))).normalize(); t.w = 12; const /* after a loop or a jump he is not quite on the drawn line: one smooth curve brings him back to it */ pos = u => { if (!B0 || u >= B0.b) return plan(u); const x = cl((u - B0.a) / (B0.b - B0.a), 0, 1), x2 = x * x, x3 = x2 * x, L = B0.L; return B0.A.clone().multiplyScalar(2 * x3 - 3 * x2 + 1).addScaledVector(B0.TA, L * (x3 - 2 * x2 + x)).addScaledVector(B0.B, 3 * x2 - 2 * x3).addScaledVector(B0.TB, L * (x3 - x2)); }, face = u => { const a = pos(Math.max(B0 && u < B0.b ? B0.a : 0, u - 1)), b = pos(Math.min(END, u + 1)); return b.sub(a); };
  const aim = u => { const f = face(u); if (f.lengthSq() < 1e-6) return; const h = Math.atan2(f.x, f.z), l = Math.hypot(f.x, f.z); let e = h - t.h; e = Math.atan2(Math.sin(e), Math.cos(e)); t.h += e; t.p = Math.atan2(f.y, l); const f2 = face(Math.min(END, u + 5)); let k = Math.atan2(f2.x, f2.z) - h; k = Math.atan2(Math.sin(k), Math.cos(k)) / 5; t.r += cl(cl(-k * 6, -.24, .24) - t.r, -.03, .03); };
  t.P.copy(pos(0)); aim(1); t.p = t.r = 0; t.P.addScaledVector(t.frame().T, -26); t.start(); t.go(6).cp(); const g0 = t.P.clone(), Y0 = plan(0).y; for (let i = 1; i <= 20; i++) { t.P.copy(g0).lerp(plan(0), i / 20); t.dist++; t.push(); }
  const marks = []; let oi = 0, surf = 0, di = 0; const note = () => { for (; di < t.L.length; di++) t.L[di].du = u; }; note(); const after = (fn, L) => { const f = new V3(Math.sin(t.h), 0, Math.cos(t.h)), a = t.P.clone(); fn(); const m = Math.max(1, t.P.clone().sub(a).setY(0).dot(f)); u = Math.min(END - 1, u + m); B0 = null; let best = 1e9, b = Math.min(END, u + 50), A = t.P.clone(), TA = new V3(Math.sin(t.h), 0, Math.cos(t.h)); for (let e = Math.min(END, u + 34); e <= Math.min(END, u + 110); e += 4) { const q = plan(e).sub(A), l = Math.hypot(q.x, q.z) || 1, c = (2 - (q.x * TA.x + q.z * TA.z) / l - (q.x * tan(e).x + q.z * tan(e).z) / l) * 60 + Math.abs(l - 46) + (e - u) * .15; if (c < best) { best = c; b = e; } } const B = plan(b); B0 = { a: u, b, A, B, TA, TB: tan(b), L: A.distanceTo(B) }; };
  while (u < END - 1) {
    while (oi < O.length && O[oi].u <= u) { const q = O[oi++], back = 0; if (q.off) continue; marks.push([q, t.L.length - 1]); const lat = cl(q.lat, -4.2, 4.2), side = lat < 0 ? -1 : 1;
      if (q.k === 'chil') t.chil(6, { lat }); else if (q.k === 'lan') t.item('lantern', back, lat, 1.4); else if (q.k === 'crate') t.crate(0, lat); else if (q.k === 'spin') t.spinner(0, 1.3); else if (q.k === 'cp') t.cp(); else if (q.k === 'boost') surf = u + 18;
      else if (q.k === 'loop') after(() => { t.go(3); t.go(14, { surf: BOOST, rail: false }); t.loop(8, { side: q.lat < 0 ? -1 : 1 }); t.go(4); }); else if (q.k === 'pad') after(() => { const dy = cl(plan(u + 46).y - t.P.y, -6, 12); t.go(4); t.launch(34, dy, 1.9); }); else if (q.k === 'gap') after(() => { t.go(3); t.go(14, { surf: BOOST, rail: false }); t.go(3); t.gap(9, -1.5); t.go(6); }); else if (q.k === 'swing') after(() => { t.go(12, { surf: BOOST, rail: false }); if (t.puff || t.race) { t.launch(40, 2, 1.9); } else t.swings(1, 2, 32); t.go(6); }); else if (q.k === 'wall') { if (!t.puff && !t.race) { after(() => { t.go(20).shrine(YELLOW, side, 8); t.go(12).brick(3); }); } }
    }
    if (u >= END - 1) break; u += 1; const s = surf > u ? BOOST : 0; if (s !== t.surf) { t.push({ brk: true }); t.surf = s; t.push({ brk: true }); } const a = t.P.clone(); aim(u); t.P.copy(pos(u)); t.dist += t.P.distanceTo(a); t.push(); note();
  }
  t.surf = 0; t.p *= .5; t.go(10); t.finish(); note(); t.marks = marks; t.lost = O.filter(q => q.off).length; if (!bare) { closer(t); if (ch === 'g') t.items = t.items.filter(q => q.kind !== 'orb'); if (d.tr) dress(t, { seed: 5, gap: [0, 58, 36][d.tr], lvl: [0, .2, .5][d.tr] }); } return t;
}

// ---------- drawing by finger. A drawing's points are [x, z, y], 4 m apart; a stroke is [[x, z], ...]
const D2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), FALL = .04, R1 = v => Math.round(v * 10) / 10;
export function space(p, d = 4) { if (p.length < 2) return p; const o = [p[0]]; let need = d; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = D2(a, b); let u = 0; while (l - u >= need) { u += need; need = d; const f = u / l; o.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]); } need -= l - u; } if (D2(o[o.length - 1], p[p.length - 1]) > d * .5) o.push(p[p.length - 1]); return o.map(q => q.map(R1)); }
export const span = p => { let l = 0; for (let i = 1; i < p.length; i++) l += D2(p[i], p[i - 1]); return l; };
const near = (p, a) => { let b = 0, d = 1e9; for (let i = 0; i < p.length; i++) { const e = D2(p[i], a); if (e < d) { d = e; b = i; } } return [b, d]; };
const down = (y, s, from) => { let q = from; return s.map(c => { y -= D2(q, c) * FALL; q = c; return [c[0], c[1], y]; }); };
// where a new stroke goes: on from the end, in front of the start, in place of a stretch it leaves and rejoins, or off another way from the middle
export function stitch(p, s, R = 14) {
  if (s.length < 2) return p; let q; if (p.length < 2) q = down(100, s, s[0]); else {
    const a = s[0], z = s[s.length - 1], n = p.length - 1, dE = D2(a, p[n]), dS = D2(a, p[0]), [i, di] = near(p, a), [j, dj] = near(p, z); const before = () => { const t = [...s].reverse(); let y = p[0][2], c = p[0]; const o = t.map(k => { y += D2(c, k) * FALL; c = k; return [k[0], k[1], y]; }); return [...o.reverse(), ...p]; };
    if (dE <= R * 1.3 && dE <= dS) q = [...p, ...down(p[n][2], s, p[n])]; else if (dS <= R * 1.3) q = before();
    else if (di <= R && dj <= R && Math.abs(i - j) > 1) { const lo = Math.min(i, j), hi = Math.max(i, j), m = i < j ? s : [...s].reverse(), L = span([p[lo], ...m, p[hi]]) || 1; let l = 0, c = p[lo]; q = [...p.slice(0, lo + 1), ...m.map(k => { l += D2(c, k); c = k; return [k[0], k[1], p[lo][2] + (p[hi][2] - p[lo][2]) * l / L]; }), ...p.slice(hi)]; }
    else if (di <= R) q = [...p.slice(0, i + 1), ...down(p[i][2], s, p[i])]; else if (D2(z, p[0]) <= R * 1.3) q = before(); else q = [...p, ...down(p[n][2], s, p[n])];
  } q = space(q); while (span(q) > MAXLEN) q.pop(); return q;
}
export function lift(p, i, dy, wide = 30) { return p.map((q, k) => { const e = (k - i) * 4 / wide; return [q[0], q[1], R1(q[2] + dy * Math.exp(-e * e))]; }); }
// the things keep their place on the ground when the line under them is changed; whatever is left with no road goes
export function keepThings(o, A, B) { if (!A || !A.length || !B.length) return B.length ? o : []; return o.map(q => { const a = A[Math.min(A.length - 1, Math.round(q[1] / 2))]; let b = -1, d = 1e9; for (let i = 0; i < B.length; i++) { const e = Math.hypot(B[i].x - a.x, B[i].z - a.z) + Math.abs(i * 2 - q[1]) * .008, f = Math.hypot(B[i].x - a.x, B[i].z - a.z); if (f < 18 && e < d) { d = e; b = i; } } return b < 0 ? null : [q[0], b * 2, q[2]]; }).filter(Boolean); }
// ---------- a track in a link: a version, look, light, traffic, then small steps from point to point (8 m apart, half metres), the things, the name
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const enc = u => { let s = ''; for (let i = 0; i < u.length; i += 3) { const v = u[i] << 16 | (u[i + 1] || 0) << 8 | (u[i + 2] || 0); s += B64[v >> 18] + B64[v >> 12 & 63] + (i + 1 < u.length ? B64[v >> 6 & 63] : '') + (i + 2 < u.length ? B64[v & 63] : ''); } return s; };
const dec = s => { const o = []; for (let i = 0; i < s.length; i += 4) { const c = [0, 1, 2, 3].map(k => B64.indexOf(s[i + k] || 'A')); if (c.some(v => v < 0)) throw 0; const v = c[0] << 18 | c[1] << 12 | c[2] << 6 | c[3]; o.push(v >> 16); if (i + 2 < s.length) o.push(v >> 8 & 255); if (i + 3 < s.length) o.push(v & 255); } return o; };
export function pack(d) {
  const p = space(d.p, 8), o = [1, LOOKS.findIndex(q => q[0] === d.look), LIGHTS.findIndex(q => q[0] === d.light), d.tr, p.length >> 8, p.length & 255]; let x = 0, z = 0, y = 0; const x0 = p[0][0], z0 = p[0][1], y0 = p[0][2], c = v => cl(Math.round(v), -127, 127) + 128;
  for (const q of p) { const a = c((q[0] - x0 - x) * 2), b = c((q[1] - z0 - z) * 2), e = c((q[2] - y0 - y) * 8); x += (a - 128) / 2; z += (b - 128) / 2; y += (e - 128) / 8; o.push(a, b, e); }
  o.push(d.o.length); for (const q of d.o) { const u = Math.round(q[1] / 2); o.push(THINGS.findIndex(k => k.k === q[0]), u >> 8, u & 255, c(q[2] * 20)); } o.push(...new TextEncoder().encode(d.n.slice(0, 24))); return enc(o);
}
export function unpack(s) { // it comes from somebody else, so nothing in it is taken on trust
  try { if (s.length > 9000) return null; const b = dec(s); if (b[0] !== 1) return null; const look = LOOKS[b[1]], light = LIGHTS[b[2]], n = b[4] << 8 | b[5]; if (!look || !light || b[3] > 2 || n < 2 || n > 420 || b.length < 7 + n * 3) return null; const p = []; let x = 0, z = 0, y = 100, k = 6; for (let i = 0; i < n; i++, k += 3) { x += (b[k] - 128) / 2; z += (b[k + 1] - 128) / 2; y += (b[k + 2] - 128) / 8; p.push([x, z, y]); }
    const m = b[k++], o = []; if (b.length < k + m * 4) return null; for (let i = 0; i < m; i++, k += 4) if (THINGS[b[k]]) o.push([THINGS[b[k]].k, (b[k + 1] << 8 | b[k + 2]) * 2, (b[k + 3] - 128) / 20]); const q = space(p); if (span(q) > MAXLEN + 60) return null; return { n: new TextDecoder().decode(new Uint8Array(b.slice(k, k + 72))).slice(0, 24) || 'Track', look: look[0], light: light[0], tr: b[3], p: q, o };
  } catch { return null; }
}
