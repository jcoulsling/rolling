// Hats. Every character can wear every one of them, in the race, in the ring and in the dance.
import * as THREE from 'three';
import HM from './hatmesh.js';
const V = THREE.Vector3, cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
// s = size, d = how far down it sits, z = a little forward or back
export const HATS = [{ k: '', n: 'No hat' }, { k: 'sprout', n: 'Sprout', s: .85, d: 0 }, { k: 'party', n: 'Birthday hat', s: .8, d: .04 }, { k: 'santa', n: 'Christmas hat', s: 1.05 }, { k: 'potlatch', n: "Gwich'in potlatch hat", s: 1.05 }, { k: 'guard', n: 'Red Guard cap', s: 1.05 }, { k: 'ushanka', n: 'Ushanka', s: 1.05 }, { k: 'scholar', n: 'Chinese scholar hat', s: 1.05 }, { k: 'straw', n: 'Straw hat', s: 1 }, { k: 'toque', n: 'Toque', s: 1.08 }, { k: 'cowboy', n: 'Prospector hat', s: 1 }, { k: 'crown', n: 'Crown', s: .9 }, { k: 'wizard', n: 'Wizard hat', s: 1 }, { k: 'top', n: 'Top hat', s: .95 }, { k: 'pirate', n: 'Pirate hat', s: .95 }, { k: 'mushroom', n: 'Mushroom', s: .95 }, { k: 'hard', n: 'Hard hat', s: 1.05 }];
export const hatOk = i => Number.isInteger(i) && i >= 0 && i < HATS.length ? i : 0;
const bin = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }, GEO = {}; let MAT;
function geo(k) { if (GEO[k]) return GEO[k]; const d = HM[k], p = new Int16Array(bin(d.p)), c = new Uint8Array(bin(d.c)), P = new Float32Array(d.n * 9), K = new Float32Array(d.n * 9), t = new THREE.Color(); for (let i = 0; i < P.length; i++) P[i] = p[i] / 32767 * d.m; for (let i = 0; i < d.n; i++) { t.setRGB(c[i * 3] / 255, c[i * 3 + 1] / 255, c[i * 3 + 2] / 255, THREE.SRGBColorSpace); for (let j = 0; j < 3; j++) K.set([t.r, t.g, t.b], (i * 3 + j) * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.computeVertexNormals(); g.userData.keep = 1; return GEO[k] = g; }
const a = new V(), b = new V(), c = new V(), up = new V(), side = new V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler();
// the hat has its own steps, sixteen beats like the body: passed from hand to hand, turned on the head, thrown on the jumps, floating over the ball, and up with the star
function steps(m) {
  const o = { up: 0, spin: 0, flip: 0, tilt: 0, hand: 0, w: 0 };
  if (m < 4) { o.hand = cl(-Math.sin(Math.PI * m) * 2.2, -1, 1); o.w = sm(m / .45) * sm((3.95 - m) / .45); o.tilt = -o.hand * .35 * o.w; }
  else if (m < 8) { const n = Math.floor(m - 4), u = (m - 4) % 1; o.spin = (n + sm(u / .45)) * Math.PI / 2; o.up = .22 * Math.sin(Math.PI * cl(u / .45, 0, 1)); o.tilt = Math.sin(Math.PI * m) * .22; }
  else if (m < 12) { const n = Math.floor((m - 8) / 2), j = cl(((m - 8) % 2) / 1.25, 0, 1); o.up = 4 * j * (1 - j) * .8; o.flip = (n ? 1 : -1) * j * Math.PI * 2; }
  else if (m < 14.4) { const u = m - 12; o.up = .45 * sm(u / .3) + .14 * Math.sin(u * 9); o.spin = -u * u * 6; o.tilt = .3 * Math.sin(u * 5); }
  else { const j = cl((m - 14.4) / 1.35, 0, 1); o.up = .45 * (1 - sm(j * 3)) + 4 * j * (1 - j) * .95; o.flip = -j * Math.PI * 4; o.spin = -34.56 * (1 - sm(j * 2)) ; }
  return o;
}
export class Hat {
  constructor(hero, kind) { this.h = hero; this.kind = kind; this.g = new THREE.Group(); this.m = null; this.i = 0; hero.root.add(this.g); this.lag = 0; }
  set(i) { i = hatOk(i); if (i === this.i) return; this.i = i; if (this.m) this.g.remove(this.m); this.m = null; const d = HATS[i]; if (!d.k) return; MAT ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide }); this.m = new THREE.Mesh(geo(d.k), MAT); this.m.castShadow = true; this.m.scale.setScalar(d.s); this.g.add(this.m); }
  // sit on the head, whatever the body under it is doing
  sit(fq, rad, dance) {
    if (!this.m) { this.g.visible = false; return; } this.g.visible = true; const h = this.h, g = this.g, d = HATS[this.i]; h.root.updateMatrixWorld(true); up.set(0, 1, 0).applyQuaternion(fq); side.set(1, 0, 0).applyQuaternion(fq); let s;
    if (this.kind === 'p') { h.b.updateWorldMatrix(true, false); s = rad * 1.02; const k = cl((rad - .44) / .4, 0, 1), top = Math.max(.3, h.b.scale.y); a.copy(h.roll.position).add(h.b.position).addScaledVector(up, top * (.74 - (d.d || 0))); b.set(0, .74 - (d.d || 0), .12); h.b.localToWorld(b); h.root.worldToLocal(b); if (dance) { a.lerp(b, dance.z.m < 8 ? 1 : 0); q.copy(fq); if (dance.z.m < 8) q.copy(h.roll.quaternion); } else { a.lerp(b, 1 - k); q.copy(h.roll.quaternion).slerp(fq, k); } }
    else { const f = cl(h.f, 0, 1), gk = h.gk; s = .58 * h.walk.scale.x; const bn = h.bn[1]; b.set(0, (gk ? .275 : .315) - (d.d || 0) * .5, gk ? .06 : .05); bn.localToWorld(b); h.root.worldToLocal(b); bn.getWorldQuaternion(q); h.root.getWorldQuaternion(q2); q.premultiply(q2.invert()); q.multiply(q2.setFromEuler(e.set(gk ? -.1 : -.16, 0, 0))); if (gk) s *= 1.05; if (f > .02) { a.copy(h.curl.position).addScaledVector(up, h.curl.scale.x * .66); b.lerp(a, f); q.slerp(fq, f); s = s + (rad * .8 - s) * f; } a.copy(b); }
    if (dance) { const o = steps(dance.z.m), k = dance.k; c.copy(a);
      if (o.w > 0) { const hw = (t, l) => { if (this.kind === 'p') return t.copy(h.roll.position).addScaledVector(side, l * rad * 1.15).addScaledVector(up, rad * .55); const lo = h.bn[l > 0 ? 8 : 10]; t.set(0, -.2, .06); lo.localToWorld(t); return h.root.worldToLocal(t); }; hw(b, 1); hw(c, -1); c.lerp(b, (o.hand + 1) / 2).addScaledVector(up, (1 - o.hand * o.hand) * rad * .8 + .12 * rad); a.lerp(c, o.w * k); q.slerp(fq, o.w * k); }
      a.addScaledVector(up, o.up * rad * k); q.multiply(q2.setFromEuler(e.set(o.flip * k, o.spin * k, o.tilt * k, 'YXZ'))); }
    g.position.copy(a); g.quaternion.copy(q); g.scale.setScalar(s);
  }
}
