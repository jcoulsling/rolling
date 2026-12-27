// Before a marble run: one slow look over the whole thing, then everybody walks onto the screw, a marble between each, and up it goes.
// All of it hangs on the level's own clock (tr.mb.t, zero at the start), so on every phone in a race it happens at the same moment.
import * as THREE from 'three';
import { SC, LIFT, slotH, carried } from './marble.js';
import { TapDance } from './tapdance.js';
import { FrogTap } from './frog.js';
const V = THREE.Vector3, Y = new V(0, 1, 0), cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = x => { x = cl(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); }, mix = (a, b, k) => a + (b - a) * k, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion();
const ROOM = new V(44, 98, 58), PX = LIFT.x, PZ = .37 * SC, PY = LIFT.y0;
export class Opening {
  constructor(tr, who, fx) { // who: [{ hero, ch, sim }]
    this.mb = tr.mb; this.pl = tr.mb.pl; this.fx = fx; this.who = who.map(w => ({ ...w, d: 'fhw'.includes(w.ch) ? new FrogTap(w.hero) : new TapDance(w.hero, w.ch), auto: 0 })); this.p = new V(); this.l = new V(); this.q = new V(); this.on = true; this.shot = -1; this.said = 9; this.lit = 0;
  }
  get t() { return this.mb.t; }
  can(i) { const s = this.pl.S[2 * i + 1]; return this.t > s.on + 1.25 && this.t < -.12; } // he stands on his thread and may dance
  tap(i, n = 1) { if (this.on && this.can(i)) this.who[i].d.tap(n); }
  skip() { if (this.t < -this.pl.TR - .1) this.mb.t = -this.pl.TR - .1; }
  // after hero.update: only those already on the way in can be seen; the dance goes on top
  pose(dt) {
    if (!this.on) return; this.who.forEach((w, i) => { const s = this.pl.S[2 * i + 1]; w.hero.root.visible = this.t > s.on; if (this.t < s.on) return; if (w.cpu && this.can(i) && (w.auto -= dt) < 0) { w.auto = .45 + Math.random() * 1.1; w.d.tap(); } if (this.t > s.on + 1.25 && this.t < .3) { if (this.t > -.12 && !w.off) { w.off = 1; w.d.stop(); } { const c = this.cp, r = w.hero.root.position; let y = Math.PI / 2; if (c) y = Math.atan2(c.x - r.x, c.z - r.z); if (this.t > -1) y = Math.atan2(.3, 1); if (w.yaw === undefined) w.yaw = -Math.PI / 2 + .1; let e = (y - w.yaw) % (Math.PI * 2); if (e > Math.PI) e -= Math.PI * 2; if (e < -Math.PI) e += Math.PI * 2; w.yaw += e * Math.min(1, dt * 7); } w.d.pose(dt, { rad: 1, q: Q2.setFromAxisAngle(Y, w.yaw) }); } for (const e of w.d.ev) if (this.fx && !w.far) this.fx(e, w); w.d.ev.length = 0; });
    if (this.t > .35) this.end();
  }
  end() { if (!this.on) return; this.on = false; for (const w of this.who) { w.d.stop(); w.hero.root.visible = true; } }
  // the picture. Returns how much of it is the opening's (1) and how much the game's own camera (0)
  cam(dt, cam) {
    if (!this.on) return 0; const t = this.t, pl = this.pl, pt = cam.aspect < 1, p = this.p, l = this.l; let fov = 46, cut = 0, up = null; const go = (n) => { if (this.shot !== n) { this.shot = n; cut = 1; } };
    if (t < pl.board) { // one move: from straight above, down and round to the foot of the screw
      go(0); const u = cl((t - pl.t0) / (pl.board - pl.t0), 0, 1), k = sm(u * .97), el = mix(1.5, .16, k), az = mix(-.02, 1.15, sm(u)) + .1, fit = 128 / Math.tan(fov * Math.PI / 360) / Math.min(1, pt ? cam.aspect * 1.12 : cam.aspect * .8), d = mix(fit * (pt ? .86 : 1.02), pt ? 250 : 205, k); l.copy(ROOM).lerp(this.q.set(12, 84, 24), k * k); p.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d).add(l); up = k < .5 ? this.q.set(0, Math.sin(k * Math.PI), -Math.cos(k * Math.PI)).normalize() : Y;
    } else if (t < -pl.TR) { const s = pl.S.find(s => t < s.on + s.dur) || pl.S[pl.J - 1], u = (t - s.on) / s.dur, h = Math.max(0, slotH(pl, s.j, t)), f = pt ? 1.25 : 1;
      if (s.who < 0) { go(100 + s.j); fov = 44; p.set(PX + 25 * (pt ? 1.2 : 1), PY + 8, PZ - 12 * (pt ? 1.2 : 1)); l.set(PX + 3.5, PY + 3.6 + h * .35, PZ); }
      else { const many = pl.n > 1, e = (t - s.on), n = many ? (e < 1.35 ? 0 : 1) : e < 1.4 ? 0 : e < 2.75 ? 1 : 2; go(s.j * 4 + n); const y = PY + 1.1 + h, w = 1 - sm(cl((e - .1) / 1.2, 0, 1)) * 1;
        if (n === 0) { fov = 40; p.set(PX + 3.4 + w * 3, PY + 1.9, PZ + 8.8 * f); l.set(PX + 1 + 12 * w * .75, PY + 1.35, PZ); }
        else if (n === 1) { fov = 34; const k = (e - 1.35) / 1.4; p.set(PX + (10.5 - 1.6 * k) * f, y + 1.35, PZ + 4.6 - 2.2 * k); l.set(PX, y + .42, PZ); }
        else { fov = 42; const k = (e - 2.75) / 1.85; p.set(PX + 8.6 * f, y - .55 + .9 * k, PZ - 4.2 + 1.8 * k); l.set(PX, y + .75, PZ); } } }
    else { // up: the camera climbs with them, a little below, swinging round to where the road begins
      go(500); const u = cl((t + pl.TR) / pl.TR, 0, 1), top = slotH(pl, 1, t), low = pl.n > 1 ? slotH(pl, 2 * pl.n - 1, t) : top, y = PY + 1 + mix((top + low) / 2, top, u), wide = mix(pl.n > 1 ? 24 + (top - low) * .5 : 25, pl.n > 1 ? 20 + (top - low) * .3 : 13, sm(u * 1.2)) * (pt ? 1.35 : 1), az = mix(1.35, .5, sm(u)); fov = 50; p.set(PX + Math.sin(az) * wide, y - 3.2 + 6 * u, PZ + Math.cos(az) * wide); l.set(PX, y + 1.2, PZ); }
    if (cut || !this.cp) { this.cp = p.clone(); this.cl = l.clone(); } else { this.cp.copy(p); this.cl.copy(l); }
    const k = 1 - sm((t + .05) / .7); if (k <= 0) return 0; const f0 = cam.fov; cam.position.lerp(this.cp, k); M.lookAt(this.cp, this.cl, up || Y); Q.setFromRotationMatrix(M); cam.quaternion.slerp(Q, k); cam.fov = mix(f0, pt ? fov * 1.18 : fov, k); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return k;
  }
  // three, two, one: the last three seconds of the ride
  count() { const n = Math.ceil(-this.t); if (this.t < 0 && n <= 3 && n !== this.said) { this.said = n; return n; } if (this.t >= 0 && this.said !== 0) { this.said = 0; return 0; } return -1; }
}
