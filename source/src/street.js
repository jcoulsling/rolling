// Things left on the road: low barriers to jump, washing lines to duck, parked trucks and stalls to go round.
// It runs after a road is built and only uses stretches that are upright, solid, wide enough and clear of everything else.
import { Vector3 as V3, Quaternion as Q } from 'three';
import { rng } from './core.js';
const INTRO = ['.t.', 't..', 'jjj', 't.t', 'ddd', '.jj', 'tt.', 'dd.'];
const EASY = ['.t.', 't.t', 'tt.', '.tt', 'jjj', 'ddd', 'j.t', 't.j', 'dd.', '.dd', 'tjt', 'jj.', 'tdt'];
const HARD = ['t.t', 'tt.', '.tt', 'jjj', 'ddd', 'tjt', 'tdt', 'jtd', 'dtj', 'jjt', 'tdd', 'ttj', 'dtt', 'tjj'];
const TALL = { stall: [1.55, 1.35, 1.05], yatai: [1.36, 1.5, .9], crates: [1.25, 1.6, 1.1], truck: [1.28, 1.56, 2.98], bus: [1.42, 1.58, 5.35], cab: [.95, .75, 2.2] };
export function dress(t, o = {}) {
  const L = t.lanes[0], r = rng((o.seed || 1) * 97 + (o.from || 0)), gap = Math.round(o.gap || 40), lvl = o.lvl || 0, end = (o.to || L.length) - (o.tail === undefined ? 44 : o.tail), rows = t.rows ||= [], pick = a => a[Math.floor(r() * a.length)];
  const flat = (i, a, b, lim) => { for (let k = -a; k <= b; k += 2) { const s = L[i + k]; if (!s || s.air || s.brk && s.surf || s.stick || s.surf || s.ride || s.prof !== 'flat' || s.w < 8 || s.U.y < .8) return false; if (lim && s.T.dot(L[i].T) < lim) return false; } return true; };
  const clear = i => {
    for (const K of t.lanes) if (K.kind) { if (i > K.main - 44 && i < K.main + 40) return false; /* nothing parked where a side road leaves */ const e = K[K.length - 1].mi; if (i > e - 34 && i < e + 14) return false; for (let k = 0; k < K.length; k += 3) if (Math.abs(K[k].mi - i) < 9 && Math.abs(K[k].p.y - L[i].p.y) < 9 && K[k].p.distanceToSquared(L[i].p) < (L[i].w / 2 + K[k].w / 2 + 1) ** 2) return false; }
    const s = L[i]; if (s.T.y > .42 || s.T.y < -.68 || !flat(i, 14, 7)) return false;
    const a = L[i - 20], b = L[i + 8], h = Math.hypot(a.T.x, a.T.z) * Math.hypot(b.T.x, b.T.z); if ((a.T.x * b.T.x + a.T.z * b.T.z) / h < .7) return false;
    if (L[i - 18].T.y - s.T.y > .5) return false; /* hidden behind a crest */
    for (let k = 14; k < 56; k += 2) if (L[i - k] && L[i - k].air) return false; /* and room to land after one */
    for (const l of lands) if (i > l - 6 && i < l + 48) return false;
    { /* he has to be able to see it coming: nothing of the road may stand between his eyes and the thing itself */ for (const back of [30, 22]) { const e = L[i - back]; if (!e || e.air) continue; const ex = e.p.x + e.U.x * 3.2, ey = e.p.y + e.U.y * 3.2, ez = e.p.z + e.U.z * 3.2; for (let k = 2; k < back - 1; k += 2) { const q = L[i - k], t = 1 - k / back; if (q.p.y > ey + (s.p.y + .55 - ey) * t - .05) return false; } } }
    for (let k = 8; k < 34; k += 2) if (L[i + k] && (L[i + k].air || L[i + k].stick || L[i + k].ride)) return false; /* a clean run-up to every jump */
    for (const c of t.cps) if (c.lane === 0 && i > c.i - 6 && i < c.i + 24) return false;
    for (const h of t.hints) if (h.lane === 0 && h.act && i > h.i - 34 && i < h.i + 8) return false;
    for (const b of t.busy || []) if (i > b[0] - 24 && i < b[1] + 6) return false;
    for (const c of t.chains || []) if (c.lane === 0 && i > c.i - 6 && i < c.i + 34) return false;
    for (const m of t.movers) if (!m.ob && m.pos.distanceToSquared(s.p) < (m.brick ? 34 : m.slot ? 36 : 26) ** 2) return false;
    for (const q of t.items) if (q.kind !== 'chil' && q.p.distanceToSquared(s.p) < (q.kind === 'orb' ? 484 : 90)) return false;
    for (const l of t.launchers) if (l.p.distanceToSquared(s.p) < 1300) return false; for (const h of t.hooks) if (h.pos.distanceToSquared(s.p) < 700) return false;
    for (const q of t.lanes.slice(1)) for (let k = 0; k < q.length; k += 4) { const e = q[k], x = e.p.x - s.p.x, z = e.p.z - s.p.z, h = (e.p.y - s.p.y), l = Math.abs(x * s.R.x + z * s.R.z), g = Math.abs(x * s.T.x + z * s.T.z); if (g < 7 && h < 9 && l < s.w / 2 + 1.2  && h > -6) return false; } for (const q of t.kicks || []) if (q.p.distanceToSquared(s.p) < 900) return false;
    return true;
  };
  const lands = t.launchers.map(l => { let b = 0, bd = 1e9; for (let k = 0; k < L.length; k++) { const d = L[k].p.distanceToSquared(l.to); if (d < bd) { bd = d; b = k; } } return b; });
  let i = Math.max((o.from || 0) + 2, 34), n = 0; if (rows.length) i = Math.max(i, rows[rows.length - 1].i + gap);
  for (; i < end; i++) {
    if (!clear(i)) continue; let pat = o.intro && rows.length < INTRO.length ? INTRO[rows.length] : pick(r() < lvl ? HARD : EASY); if (t.puff && !pat.includes('.')) pat = pick(['jj.', '.tt', 'tt.', 'ddd', 'dd.', 't.t', 'tdt', 'd.t']); if (rows.length && rows[rows.length - 1].pat === pat && !o.intro) pat = pick(EASY.slice(0, t.puff ? 4 : 13)); if (L[i].w > 14) pat = r() < .5 ? pat + pick(['t', '.', 'j']) : pick(['t', '.', 'j']) + pat;
    row(t, i, pat, r, flat); const step = Math.round(gap * (.85 + r() * .4) * ((t.rush || []).some(q => i >= q[0] && i < q[1]) ? .8 : 1));
    if (step > 33 && r() < .5 && (!o.intro || rows.length >= INTRO.length)) { const k = i + Math.round(step * (.42 + r() * .14)); if (k < end && clear(k)) row(t, k, pick(L[k].w > 14 ? ['t...', '...t', '.t..', '..t.', 'j...', '...j'] : ['t..', '..t', '.t.', 'j..', '..j', 't..', '..t']), r, flat); } /* a stray one between two groups */
    i += step; n++;
  }
  return n;
}
// A pile of boxes that really stands up: every box sits on the one (or the joint of the two) below it. No two piles come out the same.
function pile(r) {
  const b = [], q = (a, c) => a + r() * (c - a), kinds = [0, 1, 2, 3, 4, 5], main = kinds[Math.floor(r() * 6)], mk = () => r() < .55 ? main : kinds[Math.floor(r() * 6)], add = (x, y, z, s, t) => { b.push({ x, y: y + t / 2, z, s, t, r: q(-.16, .16), k: mk() }); return y + t; };
  const plan = Math.floor(r() * 5);
  if (plan === 0) { let y = 0, x = 0, z = 0; const n = 2 + Math.floor(r() * 2); for (let i = 0; i < n + 1; i++) { const s = q(1.05, 1.35) - i * .12; y = add(x, y, z, s, s * q(.72, 1)); x += q(-.13, .13); z += q(-.13, .13); } } /* one leaning tower */
  else if (plan === 1) { const s = q(1.1, 1.24), t = s * q(.8, 1), y = add(-s * .52, 0, q(-.1, .1), s, t); add(s * .52, 0, q(-.1, .1), s, t); const u = q(.95, 1.2), y2 = add(q(-.15, .15), y, 0, u, u * q(.75, 1)); if (r() < .6) { const v = q(.6, .85); add(q(-.12, .12), y2, 0, v, v); } } /* two, one, maybe a small one */
  else if (plan === 2) { const s = q(.8, .9), t = s * q(.85, 1); for (let l = 0; l < 3; l++) for (let c = 0; c < 3 - l; c++) add((c - (2 - l) / 2) * s * 1.05, l * t, q(-.05, .05), s, t); } /* a pyramid of six */
  else if (plan === 3) { const s = q(1.1, 1.25), t = s * q(.75, .95); for (const x of [-1, 1]) { let y = 0; const n = x < 0 ? 3 : 1 + Math.floor(r() * 2); for (let l = 0; l < n; l++) y = add(x * s * .55 + q(-.05, .05), y, q(-.08, .08), s, t); } } /* two columns of different heights */
  else { const s = q(1.5, 1.8), y = add(0, 0, 0, s, s * q(.7, .85)); const u = q(.7, .8), t = u * q(.8, 1); add(-u * .54, y, q(-.2, .2), u, t); add(u * .54, y, q(-.2, .2), u, t); if (r() < .7) add(q(-.1, .1), y + t, 0, u * .95, u * .9); } /* a big one with little ones on top */
  let hx = 0, hz = 0, top = 0; for (const o of b) { hx = Math.max(hx, Math.abs(o.x) + o.s * .56); hz = Math.max(hz, Math.abs(o.z) + o.s * .56); top = Math.max(top, o.y + o.t / 2); } for (const o of b) o.y -= top / 2; return { b, d: [hx, top / 2, hz] };
}
function row(t, i, pat, r, flat) {
  const L = t.lanes[0], s = L[i], N = pat.length, W = s.w, sw = W / N, off = [...pat].map(() => 0), J = a => (r() * 2 - 1) * a, lone = pat.replace(/\./g, '').length === 1, at = k => W / 2 - sw * (k + .5), lat = [...pat].map((c, k) => at(k)); /* the first letter is the right-hand side */
  const R = { i, pat, lat, off, sw, p: s.p, i2: i }; t.rows.push(R); let last = 9;
  for (let k = 0; k < N;) {
    const c = pat[k]; let e = k + 1; if (c === 'j' || c === 'd') while (pat[e] === c && !(c === 'j' && r() < .5)) e++;
    if (c !== '.') {
      let di = Math.round(J(c === 'd' ? 2 : 5)); if (Math.abs(di - last) < 2 && c !== 'd') di += di > 0 ? -4 : 4; last = di; for (let x = k; x < e; x++) off[x] = di; R.i2 = Math.max(R.i2, i + di); const Z = L[i + di]; /* nothing stands in a line: each one has its own place along the road, its own angle and a bit of drift */
      const wide = e - k === N, mid = (at(k) + at(e - 1)) / 2 + (wide ? 0 : J(c === 't' ? (lone ? .9 : .35) : .3)), put = (up, o, yaw = 0) => t.mover({ ob: c, i: i + di, row: i, chunk: s.chunk, pos: Z.p.clone().addScaledVector(Z.R, mid).addScaledVector(Z.U, up), quat: t.quatOf(Z).multiply(new Q().setFromAxisAngle(new V3(0, 1, 0), yaw)), ...o }), hw = sw * (e - k) / 2 - .12;
      if (c === 'j') put(.5, { kind: r() < .62 ? 'barrier' : 'jersey', half: new V3(hw, .5, .3), jw: hw * 2 }, J(e - k > 1 ? .13 : .3));
      else if (c === 'd') { const h = new V3(hw, 1.15, .22); put(2.45, { kind: 'washing', half: h, v: Math.floor(r() * 1e3) }, J(.09)); }
      else { const K = flat(i, 8, 8, .988) ? ['truck', 'bus', 'cab', 'cab', 'stall', 'yatai', 'crates'] : flat(i, 6, 6, .988) ? ['truck', 'cab', 'cab', 'stall', 'yatai', 'crates'] : ['stall', 'yatai', 'crates']; const kind = K[Math.floor(r() * K.length)]; let d = TALL[kind]; const S = kind === 'crates' ? pile(r) : null; if (S) d = S.d; if (t.moose && kind !== 'crates' && i - (t.lastM || -99) > 95 && L[Math.max(0, i - 32)].T.dot(s.T) > .88 && L[Math.max(0, i - 18)].T.dot(s.T) > .94) { /* a moose has as much right to the road as you */ t.lastM = i; const h = Math.sin(i * 12.99) * 43758.5, q = h - Math.floor(h); r(); r(); r(); put(1.8, { kind: 'moose', half: new V3(.8, 1.8, 1.9), v: i, face: 1 }, (q < .5 ? 0 : Math.PI) + (q * 7 % 1 - .5) * 2.2); } else put(d[1], { kind, half: new V3(...d), stack: S && S.b, heavy: kind === 'truck' || kind === 'bus' || kind === 'cab', v: Math.floor(r() * 1e3), face: r() < .5 ? 1 : -1 }, J({ truck: .13, bus: .05, cab: .26, stall: .4, yatai: .55, crates: .7 }[kind])); }
    } k = e;
  }
  /* chillies show the way through: over the barrier, under the washing, or down the gap */
  let g = pat.indexOf('.'); if (g < 0) g = pat.indexOf('j'); if (g < 0) g = pat.indexOf('d'); t.items = t.items.filter(o => o.kind !== 'chil' || o.p.distanceToSquared(L[i + off[g]].p) > 81); if (t.nochil) return;
  for (let k = -2; k <= 2; k++) { const b = L[i + off[g] + k * 3]; if (b) t.items.push({ kind: 'chil', p: b.p.clone().addScaledVector(b.R, lat[g]).addScaledVector(b.U, pat[g] === 'j' ? 3 - k * k * .42 : pat[g] === 'd' ? .75 : 1.3), chunk: s.chunk, got: false }); }
}
