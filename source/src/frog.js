// The frog: Polyfork's own model with its own skeleton, moved by hand. Slow, he goes along in leaps. Once he has speed he pulls his legs in and rolls, and he opens up again when he jumps.
// The same handles as the other two: root, update, party, setColor, hat, lid, gaze, mouth, pop. roll turns the whole of him about his middle (for the bowl).
import * as THREE from 'three';
import DATA from './frog-data.js';
import { Hat } from './hats.js';
import { Chameleon } from './chars.js';
const V = THREE.Vector3, Q = THREE.Quaternion, K = 11.5, SC = 1.32, cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, sn = Math.sin, PI = Math.PI;
const bin = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); }; let GEO = null;
function geo() {
  if (GEO) return GEO; const d = DATA, g = GEO = new THREE.BufferGeometry(), p = bin(d.p, Int16Array), P = new Float32Array(p.length), n = bin(d.q, Int8Array), N = new Float32Array(p.length), c = bin(d.c, Uint8Array), C = new Float32Array(p.length), G = new Float32Array(d.n), w = bin(d.w, Uint8Array), W = new Float32Array(w.length), t = new THREE.Color();
  for (let i = 0; i < p.length; i++) { P[i] = p[i] / 32767 * d.m * K; N[i] = n[i] / 127; } for (let i = 0; i < w.length; i++) W[i] = w[i] / 255;
  for (let i = 0; i < d.n; i++) { const r = c[i * 3], q = c[i * 3 + 1], b = c[i * 3 + 2]; G[i] = q >= r && q - b > 25 || r < 120 && r > 60 && b < 60 ? 1 : 0; t.setRGB(r / 255, q / 255, b / 255, THREE.SRGBColorSpace); C.set([t.r, t.g, t.b], i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aG', new THREE.BufferAttribute(G, 1)); g.setAttribute('skinIndex', new THREE.BufferAttribute(bin(d.j, Uint8Array), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); g.setIndex(new THREE.BufferAttribute(bin(d.i, Uint16Array), 1)); g.userData.keep = 1; return g;
}
// his green takes on the colour of the power he wears; his belly, eyes and toes stay as they are
function skin(u) {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .48, clearcoat: .4, clearcoatRoughness: .35, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = 'attribute float aG; varying float vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vG=aG;'); s.fragmentShader = 'varying float vG; uniform vec3 uC; uniform float uK;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float gl0=dot(diffuseColor.rgb,vec3(.3,.59,.11)); diffuseColor.rgb=mix(diffuseColor.rgb,uC*(.35+gl0*2.4),uK*vG);'); }; m.customProgramCacheKey = () => 'frog'; return m;
}
const a = new V(), b = new V(), q1 = new Q(), q2 = new Q(), q3 = new Q(), eu = new THREE.Euler(), X = new V(1, 0, 0), Y = new V(0, 1, 0), NAT = ['#3fd66b', '#009e73', '#7c9746'];
const dir = (x, y, z) => new V(x, y, z).normalize();
// where each half of a leg points (his left; the right is the mirror image): thigh and shin, stretched out behind him or reaching for the ground
const LEAP = { up: dir(.3, -.12, -1), lo: dir(.16, -.2, -1), ft: 2.7 }, FOLD = { up: dir(.62, -.3, -.5), lo: dir(-.35, -.85, .55) }, TUCK = { up: dir(.62, -.55, -.62), lo: dir(.05, -.25, -1) }, REACH = { up: dir(.55, -.35, .8), lo: dir(-.05, -.8, .75) }, BALLH = { up: dir(.34, -.35, .55), lo: dir(-.05, -.4, -.8), ft: -.5 }, BALLF = { up: dir(.1, -.75, -.5), lo: dir(-.1, -.1, 1) }, DRUML = { up: dir(.8, -.95, .35), lo: dir(.2, -.05, .95) }, DRUMR = { up: dir(.75, -1, .3), lo: dir(-.4, -.05, .9) }, DRUMO = { up: dir(.85, -.8, .35), lo: dir(-.2, .3, .92) }, UPARM = { up: dir(.85, .35, .15), lo: dir(.1, .95, .25) };
const DA = { up: new V(), lo: new V() }, KICK = { up: new V(), lo: new V() };
class Limb { // two bones and a foot, turned from how the model was built to how we want them
  constructor(B, names, s) { [this.U, this.L, this.F] = names.map(n => B[n]); this.s = s; this.u0 = this.L.position.clone().normalize(); this.l0 = this.F.position.clone().normalize(); this.qu = new Q(); this.qs = new Q(); this.f = 0; }
  to(P, k) { if (k <= .001) return; a.copy(P.up); a.x *= this.s; q1.setFromUnitVectors(this.u0, a); this.qu.slerp(q1, k); a.copy(P.lo); a.x *= this.s; q1.setFromUnitVectors(this.l0, a); this.qs.slerp(q1, k); this.f = mix(this.f, P.ft || 0, k); }
  start() { this.qu.identity(); this.qs.identity(); this.f = 0; }
  put(flat = 1) { this.U.quaternion.copy(this.qu); this.L.quaternion.copy(q1.copy(this.qu).invert()).multiply(this.qs); this.F.quaternion.copy(q1.copy(this.qs).invert()).multiply(q2.setFromAxisAngle(X, this.f)); }
}
export class Frog {
  constructor() {
    this.root = new THREE.Group(); this.roll = new THREE.Group(); this.walk = new THREE.Group(); this.root.add(this.roll); this.roll.add(this.walk); this.walk.scale.setScalar(SC);
    const B = this.B = {}, L = DATA.b.map(([n, p, t]) => { const o = B[n] = new THREE.Bone(); o.name = n; o.position.set(t[0] * K, t[1] * K, t[2] * K); return o; }); DATA.b.forEach((d, i) => { if (d[1] >= 0) L[d[1]].add(L[i]); }); this.u = { uC: { value: new THREE.Color(NAT[2]) }, uK: { value: 0 } };
    const m = this.sm = new THREE.SkinnedMesh(geo(), skin(this.u)); m.add(L[0]); this.walk.add(m); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(L)); m.castShadow = true; m.frustumCulled = false; this.rest0 = L.map(o => o.position.clone()); this.L = L;
    this.hind = [1, -1].map(s => new Limb(B, ['HindUpLeg', 'HindLeg', 'HindFoot'].map(n => (s > 0 ? 'Left' : 'Right') + n), s)); this.fore = [1, -1].map(s => new Limb(B, ['FrontUpLeg', 'FrontLeg', 'FrontFoot'].map(n => (s > 0 ? 'Left' : 'Right') + n), s));
    /* what the hats ask for */ this.f = 0; this.curl = new THREE.Group(); this.bn = []; this.bn[1] = B.Head; this.bn[8] = B.LeftFrontLeg; this.bn[10] = B.RightFrontLeg; B.Head.updateWorldMatrix(true, false); this.rest = [null, new V().setFromMatrixPosition(B.Head.matrixWorld).divideScalar(SC)];
    this._lid = 1; this.auto = true; this.bl = 2; this.gaze = null; this.gx = 0; this.gt = 1; this.ph = 0; this.k = 0; this.lift = 0; this.cf = 0; this.rl = 0; this.pit = 0; this.air = 0; this.tu = 0; this.sq = 0; this.arms = [0, 0]; this.fq = new Q(); this.init = 0; this.hat = new Hat(this, 'f'); this.want = 0;
  }
  setColor(c) { if (typeof c === 'string' && NAT.includes(c.toLowerCase())) { this.want = 0; return; } this.want = 1; this.u.uC.value.set(c); }
  get lid() { return this._lid; }
  set lid(k) { this._lid = k; for (const n of ['LeftEye', 'RightEye']) this.B[n].position.y = (.0146 - .0062 * (1 - Math.min(1, k)) + .0012 * Math.max(0, k - 1)) * K; }
  mouth(o) { return this.B.Jaw.localToWorld(o.set(0, .02, .3)); }
  // the points of his feet that can come lowest: the ends of the toes, the heels and the wrists
  toes() { const g = this.sm.geometry; if (g.userData.toes) return g.userData.toes; const P = g.attributes.position, I = g.attributes.skinIndex, N = {}, D = [[0, 1], [0, -1], [1, 0], [-1, 0], [.7, .7], [-.7, .7], [.35, .9], [-.35, .9]], best = {}; this.L.forEach((o, i) => { if (/Foot|Toe|FrontLeg|HindLeg/.test(o.name)) N[i] = 1; }); for (let i = 0; i < P.count; i++) { const k = I.getX(i); if (!N[k]) continue; D.forEach((d, n) => { const v = P.getX(i) * d[0] + P.getZ(i) * d[1] - P.getY(i) * .4, id = k + '-' + n; if (!best[id] || v > best[id][0]) best[id] = [v, i]; }); } return g.userData.toes = [...new Set(Object.values(best).map(q => q[1]))]; }
  // points all over his skin, for when he rolls
  skinPts() { const g = this.sm.geometry; if (g.userData.skin) return g.userData.skin; const P = g.attributes.position, s = new Map(), k = i => [0, 1, 2].map(j => Math.round(P.getComponent(i, j) / .16)).join(); for (let i = 0; i < P.count; i++) s.set(k(i), i); return g.userData.skin = [...s.values(), ...this.toes()]; }
  pop() { this.sq = 1; }
  slope(sim, dt) { return Chameleon.prototype.slope.call(this, sim, dt); }
  update(dt, sim, face, t) {
    const E = r => 1 - Math.exp(-dt * r), rad = sim.rad, { B, hind, fore } = this, real = !!sim.tr, up = real ? this.slope(sim, dt) : sim.up, h = Math.min(dt, .04); this.up = up;
    this.u.uK.value += ((sim.rainbow > 0 ? 1 : this.want) - this.u.uK.value) * E(9); if (sim.rainbow > 0) this.u.uC.value.setHSL(t * .5 % 1, .85, .5); const M = this.sm.material, gh = sim.color === 7 && !(sim.rainbow > 0); if (M.transparent !== gh && !this.fade) { M.transparent = gh; M.opacity = gh ? .5 : 1; M.needsUpdate = true; } M.metalness = sim.color === 3 ? .75 : 0;
    q3.setFromUnitVectors(sim.up, up).multiply(face.q); if (!this.init) { this.fq.copy(q3); this.init = 1; } this.fq.slerp(q3, Math.min(1, dt * 14));
    const vl = a.copy(sim.v); if (sim.carry) vl.sub(sim.carry); const vu = vl.dot(up), sp = Math.sqrt(Math.max(0, vl.lengthSq() - vu * vu)), hang = !!sim.tet, tum = sim.tumT > 0, still = real || !sim.ball, grd = !(sim.airT > .1) && !hang && !tum;
    this.air += ((grd ? 0 : 1) - this.air) * E(grd ? 20 : 13); let out = 0, reach = 0, y = 0, pit = 0, push = 0;
    /* on the road: gather, push off, fly, land. One leap is longer the faster he goes */
    this.fast = sp > (this.fast ? 6.5 : 9); const tk0 = real && this.fast && !tum && !(sim.flatT > 0) && !hang && !(sim.airT > .25); this.cf += ((tk0 ? 1 : 0) - this.cf) * E(tk0 ? 11 : 15); const cf = sm(this.cf); if (this.cf > .02) this.rl += sp * dt / (.98 * rad) * Math.min(1, this.cf * 1.6); else this.rl = 0; if (!tk0 && this.rl) { const r = this.rl % (2 * PI); this.rl = r > PI ? r + (2 * PI - r) * E(14) : r * (1 - E(14)); }
    const going = still && grd && sp > .7 && !tk0; this.go = (this.go || 0) + ((going ? 1 : 0) - (this.go || 0)) * E(going ? 12 : 7); if (going) this.ph = (this.ph + sp * dt / (2.6 + .3 * sp)) % 1; else if (this.go > .05 && this.ph > .02) this.ph = Math.min(1, this.ph + dt * 2.6) % 1;
    if (this.go > .02) { const u = this.ph, G = .24, f = cl((u - G) / (1 - G), 0, 1), H = Math.min(1.5, .45 + .075 * sp), k = this.go; y = H * 4 * f * (1 - f) * k; push = sm(u / (G * .55)) * (1 - sm((u - G * .5) / (G * .5))) * k; out = sm((u - G * .5) / (G * .7)) * (1 - sm((f - .38) / .42)) * k; reach = sm((f - .4) / .35) * (1 - sm((f - .72) / .24)) * k; pit = -Math.cos(PI * f) * (f < .5 ? .5 : .3) * sm(f / .08) * (1 - sm((f - .72) / .26)) * k * Math.min(1, .4 + sp / 14); }
    /* really in the air: stretched out on the way up, arms and legs ready on the way down */
    { const A = this.air, rise = sm((vu + 3) / 9); out = mix(out, hang ? .85 : rise, A); reach = mix(reach, hang ? 0 : 1 - rise, A); y *= 1 - A; push *= 1 - A; pit = mix(pit, hang ? -1 : cl(-vu * .045, -.75, .6), A); } if (tum) { this.tu += dt * 11; out *= .2; } else if (this.tu > 0) { this.tu = this.tu % (2 * PI) + dt * 13; if (this.tu > 2 * PI) this.tu = 0; }
    this.out = mix(this.out || 0, out, E(26)); this.rc = mix(this.rc || 0, reach, E(22)); this.pit = mix(this.pit, pit, E(18)); this.fl = mix(this.fl || 0, sim.flatT > 0 ? 1 : 0, E(sim.flatT > 0 ? 24 : 12)); const fl = this.fl; this.sq = Math.max(0, this.sq - dt * 3);
    const idle = 1 - Math.min(1, this.go + this.air); for (const l of hind) { l.start(); l.to(FOLD, this.rc * .35); l.to(LEAP, this.out); l.to(BALLH, cf); } for (const [i, l] of fore.entries()) { l.start(); l.to(TUCK, this.out * .95); l.to(REACH, this.rc * .8); l.to(UPARM, this.arms[i]); l.to(BALLF, cf); } for (const l of [...hind, ...fore]) l.put();
    const br = sn(t * 2.1) * .5 + .5, lift = Math.max(...this.arms); B.Spine.rotation.set(-lift * .35 + cf * .3, 0, 0); B.Chest.rotation.set(-lift * .3 + cf * .35, 0, 0); B.Throat.rotation.x = idle * .2 * Math.max(0, sn(t * 7)) + br * .04; B.Jaw.rotation.x = hang ? .3 : (this.chew || 0) * .25;
    if ((this.gt -= dt) < 0) { this.gt = 1 + Math.random() * 3; this.gx = Math.random() < .4 ? 0 : (Math.random() - .5) * .7; } const gx = this.gaze ? this.gaze.x * .5 : this.gx * idle, gy = this.gaze ? this.gaze.y * .3 : 0; B.Head.rotation.y += (gx - B.Head.rotation.y) * E(9); B.Head.rotation.x += (-this.pit * .55 + gy + lift * .5 + cf * .6 - B.Head.rotation.x) * E(12);
    if (this.auto) this.blink(dt, 1); const s = SC * rad, w = this.walk, qz = this.sq * sn(this.sq * 14) * .12, sy = (1 - push * .2 - fl * .5 + qz) * (1 + br * .012); w.scale.set(s * (1 + push * .08 + fl * .2 - qz), s * sy, s * (1 + fl * .1)); const mid = .5 * s; q1.setFromAxisAngle(X, this.pit * (1 - cf) + this.tu + this.rl); b.set(0, mid * sy, .02).applyQuaternion(q1); w.position.set(0, -rad + mid * sy + y * rad, .02).sub(b); w.quaternion.copy(q1); if (hang) w.position.y += .35 * rad;
    this.roll.quaternion.copy(this.fq); this.roll.position.set(0, 0, 0);
    if (cf > .02) { /* rolling: whatever part of him is lowest is what touches the road */ this.root.updateMatrixWorld(true); a.setFromMatrixPosition(this.root.matrixWorld); let lo = -9; for (const i of this.skinPts()) lo = Math.max(lo, -this.sm.getVertexPosition(i, b).applyMatrix4(this.sm.matrixWorld).sub(a).dot(up)); this.lw = mix(this.lw ?? lo, lo, E(30)); w.position.y += (Math.max(this.lw, lo - .06) - rad) * cf; } else this.lw = undefined;
    /* no toe ever goes into the road: find the lowest, and lift him by that much */ if (real && !hang && !tum && this.go > .01) { this.root.updateMatrixWorld(true); a.setFromMatrixPosition(this.root.matrixWorld); let low = 0; for (const i of this.toes()) low = Math.max(low, -rad - this.sm.getVertexPosition(i, b).applyMatrix4(this.sm.matrixWorld).sub(a).dot(up)); if (low > 0) w.position.y += low; }
    if (!this.busy) this.hat.sit(this.fq, rad);
  }
  // the dance: he sits up on his back legs, and his arms do what the arms of the dance do
  party(z, k, fq, rad, bt) {
    const { B } = this, s = SC * rad, j = Math.max(0, z.y) * 1.1, ex = sm(j * 1.4) * k, c = 1 - bt % 1, w = this.walk, arm = A => cl(.5 - A[0] * .42, 0, 1); for (const l of this.hind) { l.start(); l.to(LEAP, ex * .7); l.put(); } [z.L, z.R].forEach((A, i) => { const l = this.fore[i]; l.start(); if (z.drum) { l.to(i ? DRUMR : DRUML, k); if (i) l.to(DRUMO, z.drum[1] * k); } else if (z.o && !z.hopping) { /* his arms do what the dancer's arms do */ const o = z.o, j = 10 + i * 6, s2 = l.s; DA.up.set(s2 * o[j] * 1.2 + .3, o[j + 1], o[j + 2]).normalize(); DA.lo.set(s2 * o[j + 3] + .1, o[j + 4], o[j + 5]).normalize(); l.to(DA, k); } else { l.to(REACH, .35 * k); l.to(UPARM, arm(A) * k); } l.put(); }); /* and his feet step when the dancer's do */ if (z.o) this.hind.forEach((l, i) => { const o = z.o, y = Math.max(0, o[23 + i * 3]), u = Math.min(1, y * 7) * k * (1 - ex); if (u < .02) return; l.start(); l.to(LEAP, ex * .7); KICK.up.set(.85, .1 + y, .45 + o[24 + i * 3]).normalize(); KICK.lo.set(.35, -.5 + y * 1.6, .55).normalize(); l.to(KICK, u); l.put(); });
    B.Spine.rotation.set(-.42 * k, -(z.hip || 0) * .5 * k, 0); B.Chest.rotation.set(-.4 * k, (z.hip || 0) * .6 * k, -z.roll * .4 * k); B.Head.rotation.set((.62 + .14 * c * c) * k, sn(bt * PI) * .3 * k, z.roll * .5 * k); B.Jaw.rotation.x = .1 * c * k; B.Throat.rotation.x = .15 * c; const sq = z.sq * k; w.scale.set(s * (1 + sq * .4), s * (1 - sq), s * (1 + sq * .4)); w.quaternion.identity(); w.position.set(z.lat * rad * k, -rad + .07 + j * rad * k, .1);
    this.roll.quaternion.copy(fq).multiply(q1.setFromEuler(eu.set((z.pit || 0) * .4 * k, (z.yaw + z.spin) * k, z.roll * .5 * k, 'YXZ'))); this.hat.sit(fq, rad, { z: { ...z, m: 0 }, k });
  }
}
Frog.prototype.blink = Chameleon.prototype.blink;
// one tap, one hop, for the wait at the top of the marble run. The same handles as TapDance
export class FrogTap {
  constructor(h) { this.h = h; this.ev = []; this.count = 0; this.q = 0; this.u = 1; } get on() { return this.u < 1 || this.q > 0; } tap(n = 1) { this.q = Math.min(3, this.q + n); } stop() { this.q = 0; this.u = 1; this.h.arms[0] = this.h.arms[1] = 0; }
  pose(dt) { if (this.u >= 1 && this.q > 0) { this.q--; this.u = 0; this.count++; this.k = this.count % 3; this.ev.push('step'); } if (this.u >= 1) return; this.u = Math.min(1, this.u + dt * 1.9); const j = 4 * this.u * (1 - this.u), h = this.h; h.walk.position.y += j * .8; h.roll.quaternion.multiply(q1.setFromAxisAngle(Y, this.k === 1 ? sm(this.u) * 2 * PI : this.k === 2 ? sn(this.u * 2 * PI) * .5 : 0)); h.arms[0] = h.arms[1] = this.u >= 1 ? 0 : sm(j); if (this.u >= 1) this.ev.push('land'); h.hat.sit(h.roll.quaternion, 1); }
}
