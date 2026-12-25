// What happens when a glass marble and a player meet. Marbles are heavy: they never give way, whoever is in the way does.
import { Vector3 as V3, Quaternion } from 'three';
import { Sim, METAL, GIANT } from './core.js';
const cl = (v, a, b) => v < a ? a : v > b ? b : v, _p = new V3(), _q = new V3(), _r = new V3(), _s = new V3(), _w = new V3(), _a = new V3(), _b = new V3(), _n = new V3(), _t = new V3(), _Q = new Quaternion();
// ---- the channel round a point: a round floor with straight walls. in_ gives the way back in from the nearest wall (_n) and how far off that wall is
const S82 = Math.sin(82 * Math.PI / 180), C82 = Math.cos(82 * Math.PI / 180), OUT = 99, radOf = s => s.w / 2 / S82, rimOf = s => radOf(s) * (1 - C82) + (s.tall || 0);
function in_(s, p) { const e = _b.subVectors(p, s.p), rr = radOf(s), x = e.dot(s.R), y = e.dot(s.U) - rr, h = Math.hypot(x, y); if (s.prof !== 'pipe') { _n.copy(s.U); return y + rr; } if (y > 0) { _n.copy(s.R).multiplyScalar(x > 0 ? -1 : 1); return y + rr > rimOf(s) ? OUT : s.w / 2 - Math.abs(x); } if (h < .01) _n.copy(s.U); else _n.copy(s.R).multiplyScalar(-x / h).addScaledVector(s.U, -y / h); return rr - h; }
// from a point inside, how far to the floor that way
function reach(s, c, d) { const e = _b.subVectors(c, s.p), rr = radOf(s), x = e.dot(s.R), y = e.dot(s.U) - rr, dx = d.dot(s.R), dy = d.dot(s.U), l = dx * dx + dy * dy; if (l < 1e-3) return OUT; const b = x * dx + y * dy, q = (-b + Math.sqrt(Math.max(0, b * b + l * (rr * rr - x * x - y * y)))) / l; return y + dy * q > 0 ? OUT : q; }
// metres of good road left: up to the next hole, or to the run-up of the next loop
function room(L, i) { for (let k = 0; k < 60; k++) { const q = L[i + k]; if (!q || q.air) return k; if (q.stick) return k - 25; } return 60; }
const shared = id => id === 'T_loop' || id === 'T_red'; // both ways round use these; on the others a marble may be off to somewhere else
// the way a marble rolls (_r), away from the road (_w) and across (_s)
function axes(s, m, r) { in_(s, m.p); _r.copy(r).normalize(); _w.copy(_n).addScaledVector(_r, -_n.dot(_r)).normalize(); _s.crossVectors(_r, _w); }
// ---- meeting a marble
const IM = 1.5, SLIM = .06, TURN = 21, FLAT = .16; // left alone this long afterwards; he is drawn a touch smaller than his ball; road needed for one more turn; how thick he is when flat
Sim.prototype.meet = function (dt) {
  const mb = this.tr.mb, from = this.mp ||= new V3(1e9, 0, 0); if (this.noMb > 0) this.noMb -= dt;
  { const s = this.sample(); if (this.ground > 0 && /split|arc|red/.test(s.id) && this.v.length() > 30) this.v.multiplyScalar(Math.exp(-2.2 * dt)); } // the tight bends rub some speed off
  if (from.distanceToSquared(this.p) > 9) from.copy(this.p).addScaledVector(this.v, -dt); if (!(this.dead || this.done || this.sl || this.smush || this.fly || this.safe > .9)) this.touch(dt, mb, from); from.copy(this.p);
};
Sim.prototype.touch = function (dt, mb, from) {
  const R = mb.r + this.rad - SLIM, s = this.sample(), L = this.tr.lanes[this.lane], U = s.air ? this.up : s.U, heavy = this.color === METAL || this.color === GIANT;
  for (const m of mb.list()) {
    if (m.lift) continue; _p.subVectors(this.p, m.p); let d = _p.length(); if (d > R + 6) continue;
    // both have moved since the last step: where on the glass did he first touch it?
    _a.copy(from).sub(m.p).addScaledVector(m.v, dt); _q.subVectors(_p, _a); const A = _q.lengthSq(), B = _a.dot(_q), C = _a.lengthSq() - R * R, D = B * B - A * C, hit = C > 0 && B < 0 && D > 0 && -B - Math.sqrt(D) <= A;
    if (d >= R && !(hit && D > A * .02)) continue; if (hit) _a.addScaledVector(_q, (-B - Math.sqrt(D)) / A); else _a.copy(_p); if (_a.lengthSq() < 1e-6) _a.copy(U); _a.normalize();
    if (d >= R || _p.dot(_a) < d * .5) { _p.copy(_a); d = R - .001; } else _p.divideScalar(d); // clean through: back to where he went in
    if (this.rainbow > 0) { mb.gone.add(m.n); mb.at = NaN; this.emit('shatter', { p: m.p.clone(), v: m.v.clone(), n: m.n }); return; }
    // out of the glass, along the wall if he is up against it and never through it
    _t.copy(_p); if (!s.air) { const g = in_(s, this.p) - this.rad, k = _p.dot(_n); if (g < .12 && k < 0) { _t.addScaledVector(_n, -k); if (_t.lengthSq() < .04) _t.addScaledVector(s.T, .3); _t.normalize(); } }
    this.p.copy(m.p).addScaledVector(_p, d); for (let k = 0; k < 4; k++) { _w.subVectors(this.p, m.p); const e = _w.lengthSq(), b = _w.dot(_t); if (e < R * R) this.p.addScaledVector(_t, Math.sqrt(Math.max(0, b * b + R * R - e)) - b + .005); const g = s.air ? 1 : in_(s, this.p) - this.rad; if (g > -.02 || g < -R) break; this.p.addScaledVector(_n, -g); _t.subVectors(this.p, m.p).normalize(); const c = _t.dot(_n); if (c < 0) _t.addScaledVector(_n, -c).normalize(); }
    const rel = _q.subVectors(this.v, m.v), closing = -rel.dot(_a), stop = k => { const c = -_q.subVectors(this.v, m.v).dot(_p); if (c > 0) this.v.addScaledVector(_t, c * k / Math.max(.35, _t.dot(_p))); };
    if (this.noMb > 0) { stop(1); continue; }
    // seen from above the road: _r is the way the marble goes, _s across it, on his side
    const top = _a.dot(U), down = -rel.dot(U) > .7 * rel.length(); if (top > .75 || (top > .5 && down)) { /* down on top of it: it throws him off again */ if (closing <= 0) continue; const k = this.v.dot(U); if (k < 11) this.v.addScaledVector(U, 11 - k); this.noMb = .35; this.emit('glass', m); continue; }
    _r.copy(m.v).addScaledVector(U, -m.v.dot(U)); const roll = _r.length() > .7 * m.v.length(); if (!roll) _r.copy(s.T); _r.normalize(); _s.crossVectors(_r, U).normalize(); let lat = _a.dot(_s); if (lat < 0) { _s.negate(); lat = -lat; } const along = _a.dot(_r), f = along / (Math.hypot(along, lat) || 1), vm = m.v.dot(_r), vt = this.v.dot(_r), ca = along * (vm - vt), cs = lat * (m.v.dot(_s) - this.v.dot(_s));
    if (f > .82 || (f > .5 && ca > cs)) { /* run over from behind */ if (vt > vm - 2 || closing < 1.5) { stop(1); continue; }
      if (heavy || !roll || (m.arm !== this.arm && !shared(s.id)) || s.stick || [1, 2, 3, 4].some(k => { const q = L[this.idx - k]; return !q || q.air || q.stick; }) || room(L, this.idx) < 12) { /* too heavy, or no road to be flat on: shoved along */ this.v.addScaledVector(_r, vm - vt + 9).addScaledVector(U, 3); this.noMb = .5; this.emit('glass', m); return; }
      this.smush = { n: m.n, t: 0, a: Math.atan2(top, along), side: 0, k: 0, m, o: R - mb.r, r: m.v.clone().normalize() }; { const d = this.smush.d = this.p.clone().sub(m.p).normalize(), z = this.smush; _q.copy(this.p); this.p.copy(m.p); axes(this.locate(), m, z.r); this.p.copy(_q); z.a = Math.atan2(d.dot(_w), d.dot(_r)); z.side = d.dot(_s); } this.tet = null; this.launchT = 0; this.tumT = this.flatT = 0; this.emit('smush', m); return; }
    if (f < -.82 || (f < -.5 && ca > cs)) { /* he ran into the back of it */ stop(1.35); if (closing > 7) { this.emit('glass', m); this.noMb = .15; } continue; }
    // from the side: thrown clear, up the wall, and over it only if he was nearly out already
    if (closing < 2.5) { stop(1); continue; } const left = s.air ? 9 : rimOf(s) - _b.subVectors(this.p, s.p).dot(U); let k = (11 + .35 * closing) * (heavy ? .4 : 1) * (this.baby ? .6 : 1); if (left > 1.4 && !s.air) k = Math.min(k, Math.max(8, Math.sqrt(52 * (left - .6))));
    _t.copy(_s); if (!s.air && in_(s, this.p) - this.rad < .2) { const q = _t.dot(_n); if (q < 0) { _t.addScaledVector(_n, -q); _t.addScaledVector(U, 1 - _t.length()); } } _t.addScaledVector(_r, -_t.dot(_r)); _t.addScaledVector(U, .36 * (1 - Math.max(0, _t.dot(U)))).normalize(); this.v.copy(_r).multiplyScalar(vt > 0 ? vt * .75 : vt).addScaledVector(_t, k);
    if (!this.puff) { this.tumT = .7; this.tum0 = this.t; } this.hitT = .5; this.airT = Math.max(this.airT, .17); this.noMb = IM * .6; this.emit('knock', { p: m.p, n: _s.clone(), m }); return;
  }
};
// Stuck to the glass: rolled under, round and under again, then left behind flat on the track. up points into the glass, so that he lies face up on the road when it is gone
Sim.prototype.squash = function (dt) {
  const z = this.smush, mb = this.tr.mb; z.t += dt; this.ball = false; this.hitT = .3; this.stuck = 0;
  if (!z.k) {
    const m = mb.list().find(q => q.n === z.n && !q.lift); let off = !m;
    if (m) { // he turns with the glass, exactly
      this.p.copy(m.p); const s = this.locate(); axes(s, m, z.r.lerp(_q.copy(m.v).normalize(), Math.min(1, dt * 12))); const was = Math.floor((z.a + Math.PI / 2) / Math.PI / 2); z.a -= m.v.length() / mb.r * dt; const under = Math.floor((z.a + Math.PI / 2) / Math.PI / 2) < was; { const g = Math.asin(cl(z.side, -1, 1)); z.side = Math.sin(g + cl(cl(g, -.45, .45) - g, -6 * dt, 6 * dt)); }
      const c = Math.sqrt(1 - z.side * z.side); _p.copy(_r).multiplyScalar(c * Math.cos(z.a)).addScaledVector(_w, c * Math.sin(z.a)).addScaledVector(_s, z.side); _Q.setFromUnitVectors(z.d, _p); this.up.applyQuaternion(_Q); this.F.applyQuaternion(_Q); z.d.copy(_p);
      { const to = cl(reach(s, m.p, z.d) - mb.r - .04, -.2, FLAT); z.o += z.t > .15 ? to - z.o : cl(to - z.o, -18 * dt, 18 * dt); } this.p.addScaledVector(z.d, mb.r + z.o); this.v.copy(m.v); this.up.addScaledVector(z.d, -Math.min(1, dt * 22)).normalize(); this.airT = .1;
      const left = room(this.tr.lanes[this.lane], this.idx); off = left < 2 || s.stick || (under && (z.t > .65 || left < TURN)); // underneath: let go, if it is time or there is no road for another turn
    }
    this.F.addScaledVector(this.up, -this.F.dot(this.up)); if (this.F.lengthSq() < .01) this.F.copy(this.sample().T).addScaledVector(this.up, -this.up.dot(this.sample().T)); this.F.normalize(); this.Rt.crossVectors(this.F, this.up); if (!off) return;
    const s = this.sample(); if (s.air || s.stick) { /* the glass went away where there is nothing to lie on */ this.smush = null; this.noMb = IM; this.v.copy(s.T).multiplyScalar(22); this.emit('flat'); this.emit('unsmush'); return; }
    z.k = 1; z.t = 0; z.hold = this.baby ? .55 : 1.25; in_(s, this.p); const y = _b.subVectors(this.p, s.p).dot(s.U), x = cl(_b.dot(s.R), -s.w * .4, s.w * .4), rr = radOf(s); if (y > rr || y > rimOf(s)) _n.copy(s.U); z.U = _n.clone(); z.T = s.T.clone().addScaledVector(_n, -s.T.dot(_n)).normalize(); z.p = s.p.clone().addScaledVector(s.T, _b.dot(s.T)); if (s.prof === 'pipe') { if (Math.abs(x) > 1e-3) { const h = Math.min(.95, Math.abs(x) / rr) * Math.sign(x); z.U.copy(s.U).multiplyScalar(Math.sqrt(1 - h * h)).addScaledVector(s.R, -h); } z.p.addScaledVector(s.U, rr).addScaledVector(z.U, -rr); } z.p.addScaledVector(z.U, .04); z.h = 0; this.v.set(0, 0, 0); this.emit('flat'); return;
  }
  // flat on the road. He does not get up under the next one
  if (z.t > z.hold - .15 && !z.up && (z.t > z.hold + 1.2 || !mb.list().some(m => { if (m.lift) return false; const a = _a.subVectors(z.p, m.p), l = m.v.length() || 1, k = cl(a.dot(m.v) / l, 0, l * .35); return a.addScaledVector(m.v, -k / l).length() < mb.r + this.rad * 2; }))) { z.up = 1; z.t = Math.max(z.t, z.hold - .15); z.hold = z.t + .15; }
  z.h += ((z.up ? this.rad + .02 : FLAT) - z.h) * Math.min(1, dt * (z.up ? 24 : 8)); const k = Math.min(1, dt * 16); this.p.lerp(_p.copy(z.p).addScaledVector(z.U, z.h), z.up ? 1 : k); this.v.set(0, 0, 0); this.up.lerp(z.U, k).normalize(); this.F.lerp(z.T, Math.min(1, dt * 10)).addScaledVector(this.up, -this.F.dot(this.up)); if (this.F.lengthSq() < .01) this.F.copy(z.T); this.F.normalize(); this.Rt.crossVectors(this.F, this.up); this.ground = .08; this.airT = 0; this.locate(); if (!z.up || z.t < z.hold) return;
  this.smush = null; this.noMb = IM; this.v.copy(z.T).multiplyScalar(5).addScaledVector(z.U, 5); this.emit('unsmush');
};
