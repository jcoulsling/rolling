// Things left on the road: low barriers to jump, washing lines to duck, parked trucks and stalls to go round.
// It runs after a road is built and only uses stretches that are upright, solid, wide enough and clear of everything else.
import { Vector3 as V3 } from 'three';
import { rng } from './core.js';
const INTRO = ['.t.', 't..', 'jjj', 't.t', 'ddd', '.jj', 'tt.', 'dd.'];
const EASY = ['.t.', 't.t', 'tt.', '.tt', 'jjj', 'ddd', 'j.t', 't.j', 'dd.', '.dd', 'tjt', 'jj.', 'tdt'];
const HARD = ['t.t', 'tt.', '.tt', 'jjj', 'ddd', 'tjt', 'tdt', 'jtd', 'dtj', 'jjt', 'tdd', 'ttj', 'dtt', 'tjj'];
const TALL = { stall: [1.55, 1.35, 1.05], yatai: [1.36, 1.5, .9], crates: [1.25, 1.6, 1.1], truck: [1.28, 1.56, 2.98], bus: [1.42, 1.58, 5.35], cab: [.95, .75, 2.2] };
export function dress(t, o = {}) {
  const L = t.lanes[0], r = rng((o.seed || 1) * 97 + (o.from || 0)), gap = Math.round(o.gap || 40), lvl = o.lvl || 0, end = (o.to || L.length) - (o.tail === undefined ? 44 : o.tail), rows = t.rows ||= [], pick = a => a[Math.floor(r() * a.length)];
  const flat = (i, a, b, lim) => { for (let k = -a; k <= b; k += 2) { const s = L[i + k]; if (!s || s.air || s.brk && s.surf || s.stick || s.surf || s.ride || s.prof !== 'flat' || s.w < 8 || s.U.y < .8) return false; if (lim && s.T.dot(L[i].T) < lim) return false; } return true; };
  const clear = i => {
    const s = L[i]; if (s.T.y > .42 || s.T.y < -.68 || !flat(i, 14, 7)) return false;
    const a = L[i - 20], b = L[i + 8], h = Math.hypot(a.T.x, a.T.z) * Math.hypot(b.T.x, b.T.z); if ((a.T.x * b.T.x + a.T.z * b.T.z) / h < .7) return false;
    if (L[i - 18].T.y - s.T.y > .5) return false; /* hidden behind a crest */
    for (const c of t.cps) if (c.lane === 0 && i > c.i - 6 && i < c.i + 24) return false;
    for (const h of t.hints) if (h.lane === 0 && h.act && i > h.i - 34 && i < h.i + 8) return false;
    for (const b of t.busy || []) if (i > b[0] - 24 && i < b[1] + 6) return false;
    for (const c of t.chains || []) if (c.lane === 0 && i > c.i - 6 && i < c.i + 34) return false;
    for (const m of t.movers) if (!m.ob && m.pos.distanceToSquared(s.p) < (m.brick ? 34 : m.slot ? 26 : 21) ** 2) return false;
    for (const q of t.items) if (q.kind !== 'chil' && q.p.distanceToSquared(s.p) < (q.kind === 'orb' ? 484 : 90)) return false;
    for (const l of t.launchers) if (l.p.distanceToSquared(s.p) < 1300) return false; for (const h of t.hooks) if (h.pos.distanceToSquared(s.p) < 700) return false;
    for (const q of t.lanes.slice(1)) for (let k = 0; k < q.length; k += 4) if (q[k].p.distanceToSquared(s.p) < 144) return false;
    return true;
  };
  let i = Math.max((o.from || 0) + 2, 34), n = 0; if (rows.length) i = Math.max(i, rows[rows.length - 1].i + gap);
  for (; i < end; i++) {
    if (!clear(i)) continue; let pat = o.intro && rows.length < INTRO.length ? INTRO[rows.length] : pick(r() < lvl ? HARD : EASY); if (t.puff && !pat.includes('.')) pat = pick(['jj.', '.tt', 'tt.', 'ddd', 'dd.', 't.t', 'tdt', 'd.t']); if (rows.length && rows[rows.length - 1].pat === pat && !o.intro) pat = pick(EASY.slice(0, t.puff ? 4 : 13)); if (L[i].w > 14) pat = r() < .5 ? pat + pick(['t', '.', 'j']) : pick(['t', '.', 'j']) + pat;
    row(t, i, pat, r, flat); i += Math.round(gap * (.85 + r() * .4) * ((t.rush || []).some(q => i >= q[0] && i < q[1]) ? .8 : 1)); n++;
  }
  return n;
}
function row(t, i, pat, r, flat) {
  const L = t.lanes[0], s = L[i], N = pat.length, W = s.w, sw = W / N, q = t.quatOf(s), at = k => W / 2 - sw * (k + .5), lat = [...pat].map((c, k) => at(k)); /* the first letter is the right-hand side */
  t.rows.push({ i, pat, lat, sw, p: s.p });
  for (let k = 0; k < N;) {
    const c = pat[k]; let e = k + 1; if (c === 'j' || c === 'd') while (pat[e] === c) e++;
    if (c !== '.') {
      const mid = (at(k) + at(e - 1)) / 2, put = (up, o) => t.mover({ ob: c, i, chunk: s.chunk, pos: s.p.clone().addScaledVector(s.R, mid).addScaledVector(s.U, up), quat: q.clone(), ...o }), hw = sw * (e - k) / 2 - .12;
      if (c === 'j') put(.5, { kind: r() < .62 ? 'barrier' : 'jersey', half: new V3(hw, .5, .3), jw: hw * 2 });
      else if (c === 'd') { const h = new V3(hw, 1.15, .22); put(2.45, { kind: 'washing', half: h, v: Math.floor(r() * 1e3) }); }
      else { const K = flat(i, 8, 8, .988) ? ['truck', 'bus', 'cab', 'cab', 'stall', 'yatai', 'crates'] : flat(i, 6, 6, .988) ? ['truck', 'cab', 'cab', 'stall', 'yatai', 'crates'] : ['stall', 'yatai', 'crates']; const kind = K[Math.floor(r() * K.length)], d = TALL[kind]; put(d[1], { kind, half: new V3(...d), heavy: kind === 'truck' || kind === 'bus' || kind === 'cab', v: Math.floor(r() * 1e3), face: r() < .5 ? 1 : -1 }); }
    } k = e;
  }
  /* chillies show the way through: over the barrier, under the washing, or down the gap */
  let g = pat.indexOf('.'); if (g < 0) g = pat.indexOf('j'); if (g < 0) g = pat.indexOf('d'); t.items = t.items.filter(o => o.kind !== 'chil' || o.p.distanceToSquared(s.p) > 81); if (t.nochil) return;
  for (let k = -2; k <= 2; k++) { const b = L[i + k * 3]; if (b) t.items.push({ kind: 'chil', p: b.p.clone().addScaledVector(b.R, lat[g]).addScaledVector(b.U, pat[g] === 'j' ? 3 - k * k * .42 : pat[g] === 'd' ? .75 : 1.3), chunk: s.chunk, got: false }); }
}
