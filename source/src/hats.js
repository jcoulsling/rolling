// Hats. Every character can wear every one of them, in the race, in the ring and in the dance.
import * as THREE from 'three';
import HM from './hatmesh.js';
const V = THREE.Vector3, cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
// how each hat is worn on each head, found by dropping it on until it touches: [size, height, forward, nod (+ = over the face), cocked to a side, taller, how wide it is where it hides spines]
// c and g: in the units and place of the walking body. p: size and height against the round of the fish, forward is not used, he wears it turned about his middle
const FIT = {
  c: { sprout: [.5, .6, .43, 0, 0], party: [.42, .485, .44, 0, 7], santa: [.56, .425, .47, 4, 6], potlatch: [.55, .36, .46, 8, 0], guard: [.53, .385, .46, 2, -5, 1.35], ushanka: [.55, .36, .46, 8, 0], scholar: [.54, .37, .45, 0, 0], straw: [.48, .43, .43, 3, 0], toque: [.56, .385, .49, 8, 0], cowboy: [.5, .478, .43, 4, -4], crown: [.48, .41, .43, 4, 5], wizard: [.5, .475, .44, 4, 0], top: [.5, .465, .45, 6, -4], pirate: [.48, .505, .43, 6, 0, 1.3], mushroom: [.49, .37, .48, 8, 0], hard: [.55, .44, .45, 3, 0, 1.15] },
  g: { sprout: [.5, .285, .4, -4, 0], party: [.38, .262, .32, -12, 9], santa: [.52, .262, .3, -10, 7], potlatch: [.5, .235, .3, -12, 0], guard: [.5, .225, .29, -17, -5], ushanka: [.5, .235, .3, -12, 0], scholar: [.5, .215, .28, -14, 0], straw: [.5, .315, .33, -12, 0], toque: [.52, .215, .3, -8, 0], cowboy: [.48, .355, .3, -17, -3], crown: [.44, .235, .33, -12, 5], wizard: [.5, .33, .27, -12, 0], top: [.47, .3, .27, -12, -5], pirate: [.45, .285, .29, -15, 0], mushroom: [.46, .276, .33, -12, 0], hard: [.52, .3, .27, -13, 0] },
  p: { sprout: [.85, .97, 0, 12, 0, 1, .06], party: [.78, .905, 0, 2, 9, 1, .5], santa: [1, .84, 0, 0, 6, 1, .62], potlatch: [1, .8, 0, 0, 0, 1, .78], guard: [1, .83, 0, 0, -6, 1, .9], ushanka: [1, .8, 0, 0, 0, 1, .95], scholar: [1, .82, 0, 0, 0, 1, .66], straw: [.85, .6, 0, -5, 0, 1, 1.02], toque: [1, .8, 0, 0, 0, 1, .66], cowboy: [.92, .83, 0, -2, -5, 1, 1.05], crown: [.9, .85, 0, 0, 6, 1, .6], wizard: [1, .84, 0, -3, 0, 1, .95], top: [.95, .84, 0, 0, -7, 1, .85], pirate: [.85, .975, 0, 0, 0, 1.3, 1.1], mushroom: [.85, .68, 0, -4, 0, 1, 1.1], hard: [1, .87, 0, 0, 0, 1, .75] },
};
export const HATS = [{ k: '', n: 'No hat' }, { k: 'sprout', n: 'Sprout' }, { k: 'party', n: 'Birthday hat' }, { k: 'santa', n: 'Christmas hat' }, { k: 'potlatch', n: "Gwich'in potlatch hat" }, { k: 'guard', n: 'Red Guard cap' }, { k: 'ushanka', n: 'Ushanka' }, { k: 'scholar', n: 'Chinese scholar hat' }, { k: 'straw', n: 'Straw hat' }, { k: 'toque', n: 'Toque' }, { k: 'cowboy', n: 'Prospector hat' }, { k: 'crown', n: 'Crown' }, { k: 'wizard', n: 'Wizard hat' }, { k: 'top', n: 'Top hat' }, { k: 'pirate', n: 'Pirate hat' }, { k: 'mushroom', n: 'Mushroom' }, { k: 'hard', n: 'Hard hat' }];
// how each hat is earned: s = finish that stage, l = every lantern on it, m = that many medals of silver or better, g = that many golds. No rule means it is yours from the start.
export const EARN = { sprout: { s: 0 }, scholar: { l: 0 }, straw: { s: 1 }, hard: { s: 2 }, santa: { l: 3 }, wizard: { s: 4 }, top: { s: 5 }, cowboy: { s: 6 }, toque: { l: 6 }, mushroom: { s: 7 }, ushanka: { m: 3 }, pirate: { m: 6 }, crown: { g: 4 } };
export const hatOk = i => Number.isInteger(i) && i >= 0 && i < HATS.length ? i : 0;
const bin = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }, GEO = {}; let MAT;
function geo(k, kind) { const id = k + (kind !== 'c' && k === 'ushanka' ? kind : ''); if (GEO[id]) return GEO[id]; const d = HM[k], p = new Int16Array(bin(d.p)), c = new Uint8Array(bin(d.c)), P = new Float32Array(d.n * 9), K = new Float32Array(d.n * 9), t = new THREE.Color(); for (let i = 0; i < P.length; i++) P[i] = p[i] / 32767 * d.m; for (let i = 0; i < d.n; i++) { t.setRGB(c[i * 3] / 255, c[i * 3 + 1] / 255, c[i * 3 + 2] / 255, THREE.SRGBColorSpace); for (let j = 0; j < 3; j++) K.set([t.r, t.g, t.b], (i * 3 + j) * 3); } if (id !== k) for (let i = 0; i < P.length; i += 3) if (P[i + 1] < 0) { /* the ear flaps go round the outside: over the gecko's wide neck, along the round sides of the fish */ const y = -P[i + 1]; if (kind === 'g') { if (Math.abs(P[i]) > .3) P[i] += Math.sign(P[i]) * Math.min(.13, y * .6); continue; } const r = Math.hypot(P[i], P[i + 2]), f = .56 + y, w = (1.05 + Math.max(0, r - .46) * .7) * Math.sin(f) / r; P[i + 1] = w * r / Math.tan(f) - .8; P[i] *= w; P[i + 2] *= w; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.computeVertexNormals(); g.userData.keep = 1; return GEO[id] = g; }
const a = new V(), b = new V(), c = new V(), up = new V(), side = new V(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), e = new THREE.Euler();
// the hat has its own steps, sixteen beats like the body: passed from hand to hand, turned on the head, thrown on the jumps, floating over the ball, and up with the star
function steps(m) {
  const o = { up: 0, spin: 0, flip: 0, tilt: 0, hand: 0, w: 0 };
  if (m < 4) { o.hand = cl(-Math.sin(Math.PI * m) * 2.2, -1, 1); o.w = sm(m / .45) * sm((3.95 - m) / .45); o.tilt = -o.hand * .35 * o.w; }
  else if (m < 8) { const n = Math.floor(m - 4), u = (m - 4) % 1; o.spin = (n + sm(u / .45)) * Math.PI / 2; o.up = .22 * Math.sin(Math.PI * cl(u / .45, 0, 1)); o.tilt = Math.sin(Math.PI * m) * .22; }
  else if (m < 12) { const n = Math.floor((m - 8) / 2), j = cl(((m - 8) % 2) / 1.25, 0, 1); o.up = 4 * j * (1 - j) * 1.1; o.flip = (n ? 1 : -1) * sm((j - .14) / .72) * Math.PI * 2; }
  else if (m < 14.4) { const u = m - 12; o.up = .45 * sm(u / .3) + .14 * Math.sin(u * 9); o.spin = -u * u * 6; o.tilt = .3 * Math.sin(u * 5); }
  else { const j = cl((m - 14.4) / 1.35, 0, 1); o.up = .45 * (1 - sm(j * 3)) + 4 * j * (1 - j) * 1.05; o.flip = -sm((j - .1) / .8) * Math.PI * 4; o.spin = -34.56 * (1 - sm(j * 2)) ; }
  return o;
}
const D2R = Math.PI / 180, sv = new V(), n = new V(), ql = new THREE.Quaternion();
// how high over the middle of the curled-up body a rim of radius r comes to rest, seen along the direction d. What is well inside the rim may stand up into the crown
function rest(o, d, r, deep) {
  const P = o.geometry.attributes.position.array; let h = .3; for (let i = 0; i < P.length; i += 9) { const y = P[i] * d.x + P[i + 1] * d.y + P[i + 2] * d.z; if (y < h) continue; const q = Math.sqrt(Math.max(0, P[i] * P[i] + P[i + 1] * P[i + 1] + P[i + 2] * P[i + 2] - y * y)) / r; if (q > 1.15) continue; const t = y - deep * (1 - sm((q - .55) / .5)); if (t > h) h = t; } return h;
}
export class Hat {
  constructor(hero, kind) { this.h = hero; this.kind = kind; this.g = new THREE.Group(); this.m = null; this.i = 0; hero.root.add(this.g); this.on = 0; }
  set(i) { i = hatOk(i); if (i === this.i) return; this.i = i; if (this.m) this.g.remove(this.m); this.m = null; const d = HATS[i]; if (!d.k) return; MAT ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, side: THREE.DoubleSide }); this.m = new THREE.Mesh(geo(d.k, this.kind), MAT); this.m.castShadow = true; this.m.scale.y = (FIT[this.kind] || FIT.c)[d.k][5] || 1; this.g.add(this.m); }
  // sit on the head, whatever the body under it is doing
  sit(fq, rad, dance) {
    if (!this.m) { this.g.visible = false; if (this.kind === 'p') this.press(0); return; } this.g.visible = true; const h = this.h, g = this.g, F = (FIT[this.kind] || FIT.c)[HATS[this.i].k], m = dance ? dance.z.m || 0 : 0; h.root.updateMatrixWorld(true); up.set(0, 1, 0).applyQuaternion(fq); side.set(1, 0, 0).applyQuaternion(fq); q2.setFromEuler(e.set(F[3] * D2R, 0, F[4] * D2R, 'XYZ'));
    if (this.kind === 'p') { /* small he wears it like anybody, big it stays on top while he rolls under it */
      const w = dance ? (m < 8 ? 0 : 1) : cl((rad - .44) / .4, 0, 1), s = h.b.scale; q.copy(h.roll.quaternion).slerp(fq, w); a.set(0, F[1], 0).applyQuaternion(q2).multiply(s).applyQuaternion(q).add(b.copy(h.b.position).applyQuaternion(h.roll.quaternion)).add(h.roll.position); q.multiply(q2); sv.copy(s).lerp(b.setScalar(Math.cbrt(s.x * s.y * s.z)), .5).multiplyScalar(F[0]); }
    else { const f = cl(h.f, 0, 1), W = h.walk.scale, bn = h.bn[1], J = h.rest[1]; b.set(0, F[1] - J.y, F[2] - J.z); bn.localToWorld(b); h.root.worldToLocal(b); bn.getWorldQuaternion(q); h.root.getWorldQuaternion(ql); q.premultiply(ql.invert()).multiply(q2); if (dance) sv.setScalar(W.x); else sv.copy(W).lerp(c.setScalar((W.x + W.z) / 2), .4); sv.multiplyScalar(F[0]);
      if (f > .02) { const S = h.curl.scale.x, s = rad * 1.42 * F[0]; n.copy(up).applyQuaternion(ql.copy(h.curl.quaternion).invert()); a.copy(h.curl.position).addScaledVector(up, S * (rest(h.cm, n, s * .5 / S, s * .3 / S) - .06)); b.lerp(a, f); ql.copy(fq).multiply(q2.setFromEuler(e.set(0, 0, F[4] * D2R))); q.slerp(ql, f); sv.lerp(c.setScalar(s), f); } a.copy(b); }
    let off = 0; if (dance) { const o = steps(m), k = dance.k; c.copy(a); off = Math.max(o.w, (o.up - .1) * 5) * k;
      if (o.w > 0) { const hw = (t, l) => { if (this.kind === 'p') return t.copy(h.roll.position).addScaledVector(side, l * rad * 1.15).addScaledVector(up, rad * .55); const lo = h.bn[l > 0 ? 8 : 10]; t.set(0, -.2, .06); lo.localToWorld(t); return h.root.worldToLocal(t); }; hw(b, 1); hw(c, -1); c.lerp(b, (o.hand + 1) / 2).addScaledVector(up, (1 - o.hand * o.hand) * rad * .8 + .12 * rad); a.lerp(c, o.w * k); q.slerp(fq, o.w * k); }
      a.addScaledVector(up, o.up * rad * k); q.multiply(q2.setFromEuler(e.set(o.flip * k, o.spin * k, o.tilt * k, 'YXZ'))); }
    g.position.copy(a); g.quaternion.copy(q); g.scale.copy(sv); if (this.kind === 'p') this.press(1 - cl(off, 0, 1), F[6] * F[0]);
  }
  // spines and fins that a hat is sitting on lie down, and stand up again when it is off
  press(on, r = 0) {
    if (!on && !this.on) return; this.on = on; const h = this.h, im = h.im, A = im.instanceMatrix.array, W = this.wr ||= h.dirs.map(() => [-1, 0]); this.fin ||= h.b.children.find(o => o.isMesh && o !== h.skin && o.position.y > .9);
    if (on) n.copy(up.set(0, 1, 0).applyQuaternion(this.g.quaternion)).applyQuaternion(ql.copy(h.roll.quaternion).invert()); const R = Math.asin(cl(r, 0, .97)), under = (d, pad) => on ? 1 - on * (1 - sm((Math.acos(cl(n.dot(d), -1, 1)) - R - pad) / .16)) : 1;
    h.dirs.forEach((d, i) => { const o = i * 16 + 4, l = Math.hypot(A[o], A[o + 1], A[o + 2]), w = W[i], L = Math.abs(l - w[0]) < 1e-6 ? w[1] : l, k = Math.max(.001 / Math.max(L, .001), under(d, .02)), p = (.98 + .1 * L) * (.8 + .2 * k); if (k < 1 || l !== L) { for (let j = 0; j < 3; j++) { A[o + j] *= L * k / l; A[o + 8 + j] = d.getComponent(j) * p; } im.instanceMatrix.needsUpdate = true; } w[0] = Math.hypot(A[o], A[o + 1], A[o + 2]); w[1] = L; });
    if (this.fin) this.fin.scale.y = r > .15 || !on ? Math.max(.02, under(b.set(0, .995, -.1), .2)) : 1; h.tail.scale.setScalar(r > .15 || !on ? Math.max(.02, under(b.set(0, .05, -1), 0)) : 1);
  }
}
