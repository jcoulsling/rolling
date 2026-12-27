// Your own best run, rolled again beside you. Ten looks a second: where he is, which way is up, which way he faces, and what shape he is in.
import * as THREE from 'three';
const V = THREE.Vector3, HZ = 10, N = 14, MAX = 300 * HZ, cl = (v, a, b) => Math.max(a, Math.min(b, v));
const key = (id, ch) => 'chongqing-roll-ghost2-' + id + ch;
export class Recorder {
  constructor() { this.b = new Int16Array(MAX * N); this.n = 0; }
  put(t, s) { const i = Math.floor(t * HZ); if (i < this.n || i >= MAX) return; const b = this.b; while (this.n <= i) { const o = this.n++ * N; b[o] = Math.round(s.p.x * 20); b[o + 1] = Math.round(s.p.y * 20); b[o + 2] = Math.round(s.p.z * 20); ['x', 'y', 'z'].forEach((k, j) => { b[o + 3 + j] = Math.round(s.up[k] * 1000); b[o + 6 + j] = Math.round(s.F[k] * 1000); b[o + 9 + j] = Math.round(cl(s.v[k], -300, 300) * 100); }); b[o + 12] = (s.ball ? 1 : 0) | (s.big ? 2 : 0) | (s.dead ? 4 : 0) | (s.flatT > 0 ? 8 : 0) | (s.airT > .2 ? 16 : 0) | (s.tumT > 0 ? 32 : 0); b[o + 13] = Math.round(s.rad * 1000); } }
  save(id, ch) { if (this.n >= MAX) return; const u = new Uint8Array(this.b.buffer, 0, this.n * N * 2); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); try { localStorage.setItem(key(id, ch), btoa(s)); } catch { } }
}
export function loadGhost(id, ch) { try { const s = localStorage.getItem(key(id, ch)); if (!s) return null; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); } catch { return null; } }
// see-through: his own copies of the materials, so nobody else fades
export function fade(root, o) { root.traverse(m => { if (!m.isMesh) return; m.castShadow = false; m.renderOrder = 5; const f = x => { const c = x.clone(); c.onBeforeCompile = x.onBeforeCompile; c.customProgramCacheKey = x.customProgramCacheKey; c.transparent = true; c.opacity = o; c.depthWrite = false; return c; }; m.material = Array.isArray(m.material) ? m.material.map(f) : f(m.material); }); }
export class Ghost {
  constructor(hero, data) { this.hero = hero; this.d = data; this.n = data.length / N; this.M = new THREE.Matrix4(); this.face = { f: new V(0, 0, 1), q: new THREE.Quaternion() }; this.a = new V(); this.old = new V(); this.sim = { rad: 1, v: new V(), p: new V(), up: new V(0, 1, 0), F: new V(0, 0, 1), Rt: new V(1, 0, 0), airT: 0, flatT: 0, tumT: 0, big: true, ball: false, stuck: 0, tet: null, floatT: 0, blinkT: 0, rainbow: 0, color: 4, spin: new THREE.Quaternion(), carry: null, has() { return false; }, sample: () => ({}) }; }
  // t = seconds into the run; near = where you are, so he never sits on top of you
  update(dt, t, time, near) {
    const x = t * HZ, i = Math.floor(x), h = this.hero.root; if (i >= this.n - 1) { h.visible = false; return; } const d = this.d, A = i * N, B = A + N, k = x - i, s = this.sim, m = (j, q) => (d[A + j] + (d[B + j] - d[A + j]) * k) / q, jump = Math.hypot(d[B] - d[A], d[B + 1] - d[A + 1], d[B + 2] - d[A + 2]) > 20 * 14;
    this.old.copy(s.p); if (jump) s.p.set(d[A] / 20, d[A + 1] / 20, d[A + 2] / 20); else s.p.set(m(0, 20), m(1, 20), m(2, 20)); s.up.set(m(3, 1000), m(4, 1000), m(5, 1000)).normalize(); s.F.set(m(6, 1000), m(7, 1000), m(8, 1000)).normalize(); s.v.set(m(9, 100), m(10, 100), m(11, 100)); s.Rt.crossVectors(s.F, s.up); const f = d[A + 12]; s.ball = !!(f & 1); s.big = !!(f & 2); s.flatT = f & 8 ? .2 : 0; s.airT = f & 16 ? .4 : 0; s.tumT = f & 32 ? .2 : 0; s.rad = m(13, 1000);
    const c = this.face, a = this.a.copy(s.v).addScaledVector(s.up, -s.v.dot(s.up)); if (a.length() > 2.5) c.f.lerp(a.normalize(), Math.min(1, dt * 9)); else c.f.lerp(s.F, Math.min(1, dt * 3)); c.f.addScaledVector(s.up, -c.f.dot(s.up)); if (c.f.lengthSq() < .01) c.f.copy(s.F); c.f.normalize(); a.crossVectors(s.up, c.f).normalize(); this.M.makeBasis(a, s.up, c.f); c.q.setFromRotationMatrix(this.M);
    this.old.sub(s.p).negate(); this.old.addScaledVector(s.up, -this.old.dot(s.up)); const l = this.old.length(); if (l > 1e-4 && l < 5) { a.crossVectors(s.up, this.old).normalize(); s.spin.premultiply(new THREE.Quaternion().setFromAxisAngle(a, l / Math.max(.6, s.rad))).normalize(); }
    h.position.copy(s.p); h.visible = !(f & 4) && s.p.distanceToSquared(near) > 5; this.hero.update(dt, s, c, time);
  }
}
