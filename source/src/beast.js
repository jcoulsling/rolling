// A boss that moves: its own skeleton and clips (bossrig.py), and on top of them what it does here: flap, rear up and throw, flinch, fall.
import * as THREE from 'three';
import DATA from './beast-data.js';
const V = THREE.Vector3, bin = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }, sn = Math.sin, PI = Math.PI, cl = (x, l, h) => Math.min(h, Math.max(l, x)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
const Q = new THREE.Quaternion(), E = new THREE.Euler(), v = new V(), GEO = {}, CL = {};
export const beast = k => DATA[k];
function geo(k) {
  if (GEO[k]) return GEO[k]; const d = DATA[k], n = d.n, p = new Int16Array(bin(d.p)), c = new Uint8Array(bin(d.c)), j = new Uint8Array(bin(d.j)), P = new Float32Array(n * 3), C = new Float32Array(n * 3), J = new Uint16Array(n * 4), W = new Float32Array(n * 4), t = new THREE.Color();
  for (let i = 0; i < n * 3; i++) P[i] = p[i] / 32767 * d.m; for (let i = 0; i < n; i++) { const f = (i / 3 | 0) * 3; t.setRGB(c[f] / 255, c[f + 1] / 255, c[f + 2] / 255, THREE.SRGBColorSpace); C.set([t.r, t.g, t.b], i * 3); J[i * 4] = j[i * 3]; J[i * 4 + 1] = j[i * 3 + 1]; W[i * 4] = j[i * 3 + 2] / 255; W[i * 4 + 1] = 1 - W[i * 4]; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); g.computeVertexNormals(); g.userData.keep = 1; return GEO[k] = g;
}
function clips(k) { return CL[k] ||= Object.fromEntries(Object.entries(DATA[k].k).map(([n, c]) => [n, { l: c.l, f: c.f, q: new Int16Array(bin(c.q)), h: c.h ? new Float32Array(bin(c.h)) : null }])); }
export class Beast {
  constructor(k) {
    const d = DATA[k]; this.k = k; this.o = new THREE.Object3D(); this.mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, flatShading: true, emissive: '#ff2a10', emissiveIntensity: 0 });
    this.B = {}; this.L = d.b.map(([n, p, t]) => { const b = new THREE.Bone(); b.name = n; b.position.fromArray(t); this.B[n] = b; return b; }); d.b.forEach(([, p], i) => { if (p >= 0) this.L[p].add(this.L[i]); });
    const m = this.m = new THREE.SkinnedMesh(geo(k), this.mat); m.frustumCulled = false; m.castShadow = true; d.b.forEach(([, p], i) => { if (p < 0) m.add(this.L[i]); }); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(this.L)); this.o.add(m);
    this.hp = this.L.find(b => b.name === 'Hips') || this.L[0]; this.h0 = this.hp.position.clone(); this.C = clips(k); this.now = null; this.was = null; this.mix = 1; this.ph = 0; this.wp = 0; this.t = 0; this.limp = 0;
    const N = d.b.map(b => b[0]); this.necks = N.filter(n => /Neck/.test(n)).map(n => this.B[n]); this.jaws = N.filter(n => /Jaw/.test(n)).map(n => this.B[n]); this.head = this.B.Head || this.L[1]; this.wave = N.filter(n => /^(Neck|Spine|Tail)/.test(n)).map(n => this.B[n]); this.tails = N.filter(n => /^Tail/.test(n)).map(n => this.B[n]); this.per = Math.max(1, this.necks.length / (k === 'hydra' ? 9 : 1)); this.bb = d.x;
  }
  play(n) { if (!this.C[n] || this.now === n) return; this.was = this.now; this.wp = this.ph; this.now = n; this.ph = 0; this.mix = this.was ? 0 : 1; }
  add(n, x, y = 0, z = 0) { const b = typeof n === 'string' ? this.B[n] : n; if (b) b.quaternion.multiply(Q.setFromEuler(E.set(x, y, z))); }
  sample(n, ph, w) { const c = this.C[n]; if (!c) return; const u = ((ph / c.l) % 1 + 1) % 1 * (c.f - 1), f = u | 0, g = u - f, N = this.L.length, s = 1 / 32767; for (let i = 0; i < N; i++) { const a = (f * N + i) * 4, b = ((f + 1) * N + i) * 4; Q.set((c.q[a] + (c.q[b] - c.q[a]) * g) * s, (c.q[a + 1] + (c.q[b + 1] - c.q[a + 1]) * g) * s, (c.q[a + 2] + (c.q[b + 2] - c.q[a + 2]) * g) * s, (c.q[a + 3] + (c.q[b + 3] - c.q[a + 3]) * g) * s).normalize(); if (w >= 1) this.L[i].quaternion.copy(Q); else this.L[i].quaternion.slerp(Q, w); } if (c.h) { const a = f * 3, b = a + 3; v.set(c.h[a] + (c.h[b] - c.h[a]) * g, c.h[a + 1] + (c.h[b + 1] - c.h[a + 1]) * g, c.h[a + 2] + (c.h[b + 2] - c.h[a + 2]) * g); this.hp.position.lerp(v, w); } }
  // rate: how fast the clip goes. at: the throw, 0..1 (rears back until .5, then snaps forward). hurt: 0..1. fly: wings and legs in the air. limp: beaten
  pose(dt, { clip, rate = 1, at = 0, hurt = 0, fly = null, turn = 0, rage = 0, limp = 0, cruise = 0 }) {
    this.t += dt; this.play(clip); this.ph += dt * rate; this.wp += dt * rate; this.mix = Math.min(1, this.mix + dt * 5); const T = this.t;
    for (const b of this.L) b.quaternion.identity(); this.hp.position.copy(this.h0); if (this.was && this.mix < 1) this.sample(this.was, this.wp, 1); this.sample(this.now, this.ph, this.was && this.mix < 1 ? sm(this.mix) : 1);
    if (this.k === 'mammoth') this.mammoth(rate);
    // flying like an animal. Going somewhere (cruise 1): stretched out, neck forward, legs trailing, a few beats and then a glide, looking back over its shoulder.
    // Turned on him (cruise 0): reared up and hovering, legs hanging and paddling. The beat heaves the body, and the neck and tail ride the same wave a little late.
    if (fly) { /* down hard, up easy; the outer wing comes after the inner one */ const w = 2 * PI * fly.hz, f = p => { const u = ((T * fly.hz + p) % 1 + 1) % 1; return u < .42 ? 1 - 2 * sm(u / .42) : -1 + 2 * sm((u - .42) / .58); }, m = 1 - limp, gl = cruise * sm((sn(T * 1.5) - .55) / .3), beat = m * (1 - gl), k = cruise, mx = (a, b) => a + (b - a) * k;
      for (const [n, s] of [['Left', 1], ['Right', -1]]) { const a = fly.lo + (fly.hi - fly.lo) * (.5 + .5 * f(0)); this.add(n + 'Wing', 0, 0, s * (a * beat + .12 * gl * m + .5 * limp)); this.add(n + 'WingFore', 0, 0, s * f(-.13) * fly.fore * 1.3 * beat); this.add(n + 'WingHand', 0, 0, s * (f(-.24) * fly.hand * 1.3 * beat + .1 * gl)); const kick = .16 * sn(T * w + s * 1.4) * (1 - k); this.add(n + 'FrontUpLeg', mx(.25, 1.25) + kick); this.add(n + 'FrontLeg', mx(-.5, .25)); this.add(n + 'HindUpLeg', mx(.3, 1.2) - kick); this.add(n + 'HindLeg', mx(.45, .15)); this.add(n + 'HindHock', mx(.2, .4)); }
      this.hp.position.y += f(.08) * -fly.bob * 1.7 * beat; this.add('Hips', mx(-.28, .22) + f(-.05) * .09 * beat); this.add('Chest', f(-.12) * .1 * beat);
      this.add('Neck', k * .55 + sn(T * w - .9) * .11); this.add('Neck1', k * .4 + sn(T * w - 1.7) * .11); this.add('Head', -k * .8 - sn(T * w - 1.3) * .14); }
    // the long dragon swims through the air: one wave running from its head to the tip of its tail
    if (this.k === 'dragon') this.wave.forEach((b, i) => this.add(b, (b.name === 'Neck' ? .1 : .075) * sn(T * 5 - i * .55) * (1 - limp), .05 * sn(T * 2.5 - i * .4), 0));
    this.tails.forEach((b, i) => this.add(b, fly ? .2 * sn(T * 2 * PI * fly.hz - 1.2 - i * 1.1) : .06 * sn(T * 2.1 - i * .7), .16 * sn(T * 2.6 - i * .8) * (1 + rage), 0));
    const back = sm(at / .5) * (1 - sm((at - .5) / .14)), out = sm((at - .5) / .14) * (1 - sm((at - .72) / .28)), nk = this.necks, open = Math.max(back * .4, out, hurt * .9) * .62;
    nk.forEach((b, i) => { const n = this.per > 1 ? i % this.per : i, own = this.k === 'hydra' ? .75 + .5 * sn(i * 5.1) : 1; this.add(b, ((-back * .75 + out * .95) * own - hurt * .5) / this.per, (turn + cruise * 2.2 * sm((sn(T * .9) - .2) / .6)) / this.per + sn(T * 21 + i) * hurt * .12, 0); }); if (!nk.length && this.k !== 'mammoth') { this.add('Head', -back * .5 + out * .5 - hurt * .3); this.add('Chest', -back * .35 + out * .3); }
    this.jaws.forEach((b, i) => this.add(b, open + (rage ? .12 + .08 * sn(T * 7 + i) : 0))); if (this.B.Tongue) this.add('Tongue', 0, .3 * sn(T * 14), 0); this.add('Spine', -back * .12 + out * .14, 0, sn(T * 26) * hurt * .1);
    if (this.k === 'mammoth') { this.add('Hips', -back * .42 + out * .1); this.hp.position.y += back * .3; this.add('LeftFrontUpLeg', -back * .9); this.add('RightFrontUpLeg', -back * .6); this.add('Head', -back * .35 + out * .35 - hurt * .3, turn, sn(T * 20) * hurt * .15); this.add('Trunk', -back * 1.5 - out * .9 + .12 * sn(T * 2.4), .15 * sn(T * 1.7), 0); }
    if (limp) for (const b of nk) this.add(b, limp * .5 / this.per); this.mat.emissiveIntensity = hurt * .32 + (rage ? .1 + .06 * sn(T * 8) : 0);
  }
  // four legs, corner to corner, with the weight going from side to side
  mammoth(rate) { const p = this.ph * 6.6, a = .1 + .32 * Math.min(1, rate * .7); this.add('LeftFrontUpLeg', sn(p) * a); this.add('RightHindUpLeg', sn(p + .5) * a); this.add('RightFrontUpLeg', sn(p + PI) * a); this.add('LeftHindUpLeg', sn(p + PI + .5) * a); this.add('Hips', .03 * sn(p * 2), 0, .045 * sn(p)); this.hp.position.y += .035 * Math.abs(sn(p + .4)); this.add('Head', .07 * sn(p * 2 + 1), .05 * sn(p), 0); }
  mouth(o) { return this.head.localToWorld(o.set(0, 0, .25)); }
}
