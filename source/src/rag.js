// A knocked-out player: one solid body that tumbles and flops on the sand, with limp legs, neck and tail hanging off it.
import * as THREE from 'three';
const V = THREE.Vector3, cl = (v, a, b) => v < a ? a : v > b ? b : v, r = new V(), n = new V(0, 1, 0), vp = new V(), t1 = new V(), t2 = new V(), dq = new THREE.Quaternion(), G = 30;
const PTS = { c: [[0, .05, 1.15], [0, .44, .75], [0, -.05, -1.25], [0, .66, .4], [0, .58, -.2], [0, .62, -.95], [0, -.44, .1], [.5, -.1, .45], [-.5, -.1, .45], [.5, -.1, -.45], [-.5, -.1, -.45]], p: [[0, 0, .9], [0, 0, -1], [.8, 0, 0], [-.8, 0, 0], [0, .6, 0], [0, -.6, 0], [.5, .4, .4], [-.5, .4, .4], [.5, -.4, -.4], [-.5, -.4, -.4]] };
export class Rag {
  // height(r) = the sand; fell = he went through a gap, so there is nothing under him outside the dish
  constructor(kind, top, q, height, R, fell) {
    this.k = kind; this.h = height; this.R = R; this.fell = fell; this.s = top.rad * (kind === 'c' ? 1.15 : .8); this.p = new V(top.x, top.y + top.rad * .8, top.z); this.q = q.clone(); const J = a => (Math.random() * 2 - 1) * a; this.pts = PTS[kind];
    this.v = new V(top.vx, Math.max(top.vy, 0) + (fell ? 5 : 9), top.vz).multiplyScalar(fell ? 1 : .8); this.w = new V(top.vz * .35 + J(3), J(4), -top.vx * .35 + J(3)); if (this.w.length() < 5) this.w.x += 6; if (fell) this.w.setLength(9 + Math.random() * 4); this.L = Array.from({ length: 12 }, () => [J(.6), J(.4), J(4), J(4)]); this.F = [0, 0, 0, 0]; this.acc = 0; this.hit = 0; this.w0 = this.w.clone(); this.t = 0;
  }
  step(dt) {
    const { p, v, w, q, s } = this, I = .42 * s * s; this.t += dt; v.y -= G * dt; p.addScaledVector(v, dt); const o = w.length(); if (o > 16) w.multiplyScalar(16 / o); if (o > 1e-4) q.premultiply(dq.setFromAxisAngle(t1.copy(w).normalize(), Math.min(16, o) * dt)).normalize();
    const d = Math.hypot(p.x, p.z), air = this.fell && d > this.R + .5; if (!this.fell && d > this.R - 1) { p.x *= (this.R - 1) / d; p.z *= (this.R - 1) / d; const u = (v.x * p.x + v.z * p.z) / d; if (u > 0) { v.x -= p.x / d * u * 1.4; v.z -= p.z / d * u * 1.4; } } if (air) return;
    let deep = 0; for (const a of this.pts) { r.set(a[0], a[1], a[2]).multiplyScalar(s).applyQuaternion(q); const x = p.x + r.x, z = p.z + r.z, D = Math.hypot(x, z) || 1, g = this.h(D), pen = g - (p.y + r.y); if (pen < 0) continue; deep = Math.max(deep, pen); const sl = this.h(D + .1) - g; n.set(-x / D * sl * 10, 1, -z / D * sl * 10).normalize(); vp.crossVectors(w, r).add(v); const vn = vp.dot(n); if (vn >= 0) continue; if (vn < -5) this.hit = Math.max(this.hit, -vn);
      const kn = 1 + t1.crossVectors(r, n).lengthSq() / I, j = -(1 + (vn < -4 ? .25 : 0)) * vn / kn; v.addScaledVector(n, j); w.addScaledVector(t1, j / I); t2.copy(vp).addScaledVector(n, -vn); const vt = t2.length(); if (vt > .01) { t2.divideScalar(vt); const kt = 1 + t1.crossVectors(r, t2).lengthSq() / I, f = Math.min(vt / kt, j * .7 + .02); v.addScaledVector(t2, -f); w.addScaledVector(t1, -f / I); } }
    if (deep > 0) { p.y += deep * .5; const k = Math.exp(-dt * 2.2); w.multiplyScalar(k); v.x *= k; v.z *= k; }
  }
  // lets go of a skeleton: every joint is a loose spring pulled towards the ground, and lags behind the body
  pose(B, dt) {
    const g = t1.set(0, -1, 0).applyQuaternion(dq.copy(this.q).invert()), wb = t2.copy(this.w).applyQuaternion(dq), acc = vp.subVectors(this.w, this.w0).divideScalar(Math.max(dt, .004)).applyQuaternion(dq); this.w0.copy(this.w); dt = Math.min(dt, .033); const free = this.fell && this.t > .5 ? 1 : 0;
    for (let i = 1; i < 12; i++) { const L = this.L[i], leg = i > 3, low = i > 7, side = (i - 4) % 4 < 2 ? 1 : -1; let tx, tz; if (leg) { tx = cl(Math.atan2(-g.z, -g.y), -1.35, 1.35) * (low ? .45 : .85); tz = cl(Math.atan2(g.x, -g.y), low ? -.12 : side > 0 ? .12 : -1.25, low ? .12 : side > 0 ? 1.25 : -.12); if (free) { tx += Math.sin(this.t * 9 + i * 1.7) * .8; tz += side * .5; } } else { const f = i === 1 ? 1 : -1; tx = cl(-g.y * f * -.45, -.45, .45); tz = cl(g.x * f, -1, 1) * .55; }
      /* a leg that is under him cannot go into the sand: it folds back along his side */ const F = leg ? this.F[(i - 4) % 4] : 0; if (F > 0) { tx = tx + ((low ? .5 : 1.4) - tx) * F; tz = low ? tz * (1 - F) : side * .14; }
      const k = 55 + 120 * F, c = 6 + 9 * F; L[2] += ((tx - L[0]) * k - L[2] * c - cl(acc.x, -90, 90) * .35) * dt; L[3] += ((tz - L[1]) * k - L[3] * c - cl(leg ? acc.z : acc.y, -90, 90) * .35) * dt; L[0] = cl(L[0] + L[2] * dt, -1.9, 1.9); L[1] = leg ? cl(L[1] + L[3] * dt, low ? -.12 : side > 0 ? .08 : -1.4, low ? .12 : side > 0 ? 1.4 : -.08) : cl(L[1] + L[3] * dt, -1, 1); if (low && L[0] < -.1) { L[0] = -.1; L[2] *= -.2; } if (leg) B[i].rotation.set(L[0], 0, L[1]); else B[i].rotation.set(L[0], L[1], 0); }
    for (let i = 0; i < 4; i++) { const u = B[4 + i], w = B[8 + i]; t1.set(0, -.36, 0).applyQuaternion(w.quaternion).add(w.position).applyQuaternion(u.quaternion).add(u.position).multiplyScalar(this.s * 1.15).applyQuaternion(this.q).add(this.p); const pen = this.h(Math.hypot(t1.x, t1.z)) + .06 - t1.y; this.F[i] = cl(this.F[i] + (pen > 0 ? 14 : -2.5) * dt, 0, 1); }
  }
  update(dt) { this.hit = 0; this.acc = Math.min(this.acc + dt, .05); while (this.acc >= 1 / 240) { this.acc -= 1 / 240; this.step(1 / 240); } return this.hit; }
}
