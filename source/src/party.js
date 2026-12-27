// The win. The camera swings round to his face, he stands up on his back legs and dances to the beat, on a floor that lights up, in falling paper.
import * as THREE from 'three';
const V = THREE.Vector3, cl = (v, a, b) => Math.max(a, Math.min(b, v)), sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
export const BPM = 126;
const a = new V(), b = new V(), c = new V(), F = new V(), S = new V(), Y = new V(0, 1, 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler();
const PAPER = ['#ff4a33', '#ff9a2e', '#ffd92e', '#3fd66b', '#2fa8ff', '#7a5bff', '#ff4fa0', '#ffffff'], NP = 230;
const planeG = new THREE.PlaneGeometry(.2, .3), floorG = new THREE.CircleGeometry(4.6, 64).rotateX(-Math.PI / 2); planeG.userData.keep = floorG.userData.keep = 1;
const floorM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { b: { value: 0 }, k: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `uniform float b,k; varying vec2 p; vec3 hs(float h){ return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.); } float hh(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5); }
  void main(){ float r=length(p); vec2 q=p/.92, i=floor(q), f=fract(q); float n=floor(b), u=fract(b), e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)); float on=hh(i+n*7.3), w=hh(i+(n+1.)*7.3); on=mix(on,w,smoothstep(.75,1.,u)); vec3 col=hs(fract(hh(i)*.35+on*.5+n*.13)); float lit=smoothstep(.35,.75,on)*(1.25-.7*u)+.22; col=mix(col,vec3(1.),.12)*lit; float ring=smoothstep(.45,.0,abs(r-u*5.2))*(1.-u); col+=ring*.55; col*=mix(.12,1.,smoothstep(.02,.07,e)); float al=smoothstep(4.6,3.7,r)*.92*smoothstep(0.,1.,k*1.6-r/4.6*.6); gl_FragColor=vec4(col*1.1,al); }` });
// what the body is doing at beat m of sixteen. Everything is a plain number, so one move can melt into the next
function move(m) {
  const s = Math.sin, PI = Math.PI, o = { lat: 0, roll: 0, y: Math.abs(s(PI * m)) * .16, yaw: 0, spin: 0, flip: 0, hip: 0, L: [-1.5, .55], R: [-1.5, .55], legs: .22, curl: 0, nod: s(PI * m * 2) * .16, sq: Math.pow(1 - m % 1, 3) * .12 };
  if (m < 4) { const w = s(PI * m / 2); o.lat = w * .62; o.roll = -w * .26; const up = .5 + .5 * s(PI * m); o.L = [-1.75 + up * 1.5, .55 + up * .35]; o.R = [-.25 - up * 1.5, .9 - up * .35]; o.hip = w * .25; } /* side to side, one hand up and then the other */
  else if (m < 8) { const w = s(PI * m); o.hip = -w * .42; o.lat = -w * .22; o.yaw = w * .42; o.roll = w * .16; o.L = [.55 + w * .15, .35 + w * .95]; o.R = [.55 - w * .15, .35 - w * .95]; o.y *= .5; o.legs = .3; } /* the floss */
  else if (m < 12) { const n = Math.floor((m - 8) / 2), u = (m - 8) % 2, j = cl(u / 1.25, 0, 1); o.spin = (n ? -1 : 1) * sm(j) * 6.2832; o.y = 4 * j * (1 - j) * 1.35; const w = s(j * PI); o.L = o.R = [-1.35 - .2 * w, .5 + .75 * w]; o.legs = .22 + .55 * w; if (u > 1.25) { const q = (u - 1.25) / .75; o.sq = s(q * PI) * .22; o.L = o.R = [-1.7, .8]; } } /* two jumps, a full turn each way */
  else if (m < 14.4) { const u = m - 12; o.curl = sm(u / .3); o.spin = u * u * 7.5; o.y = .12 + .1 * s(u * 9); o.lat = s(u * 2.6) * .5; } /* down into a ball, spinning */
  else { const j = cl((m - 14.4) / 1.35, 0, 1), w = s(j * PI); o.spin = 43.2 * Math.round(43.2 / 6.2832) / (43.2 / 6.2832) * 0; o.y = 4 * j * (1 - j) * 1.9; o.L = o.R = [-1.35, .95]; o.legs = .25 + .75 * w; o.star = 1; } /* and up, like a star */
  return o;
}
export class Party {
  static live = 0;
  constructor(o) { this.o = o; this.on = false; }
  start(scene, hero, sim, ch, paint) {
    this.stop(); Party.live++; Object.assign(this, { on: true, scene, hero, sim, ch, paint, t: 0, k: 0, aimed: 0, r: 0, res: 0, beat: -1, st: null, from: null, fired: -1 });
    this.g = new THREE.Group(); this.fl = new THREE.Mesh(floorG, floorM()); this.fl.renderOrder = 2; this.g.add(this.fl); const m = this.im = new THREE.InstancedMesh(planeG, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NP); m.frustumCulled = false; const q = new THREE.Color(); this.pp = []; for (let i = 0; i < NP; i++) { m.setColorAt(i, q.set(PAPER[i % 8])); this.pp.push({ x: (Math.random() - .5) * 9, y: 5 + Math.random() * 9, z: (Math.random() - .5) * 7 - 1, v: 1.5 + Math.random() * 1.4, a: Math.random() * 6, w: 2 + Math.random() * 5, s: .7 + Math.random() * .7 }); } this.g.add(m); scene.add(this.g);
    F.copy(sim.F).addScaledVector(sim.up, -sim.F.dot(sim.up)).normalize(); this.U = sim.up.clone(); /* never with the sun straight behind him */ const sun = this.o.sun && this.o.sun(); if (sun) { S.set(-sun[0], 0, -sun[2]).normalize(); const f = F.clone(), g = f.dot(S), sg = b.crossVectors(S, f).dot(this.U) < 0 ? -1 : 1; if (g > .1) F.applyAxisAngle(this.U, sg * Math.min(1.25, g * 1.3)); } this.F = F.clone(); this.R = new V().crossVectors(this.U, this.F); /* his left */
  }
  // a gatepost or a pillar can stand right where the camera wants to be: turn him, and the camera with him, to the nearest side with a free view
  aim() { if (!this.o.clear) return; const F0 = this.F.clone(), h = this.sim.p.clone().addScaledVector(this.U, .6 * this.sim.rad), z = Math.max(1, this.sim.rad), at = new V(); for (const y of [0, .35, -.35, .7, -.7, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 2.8]) { F.copy(F0).applyAxisAngle(this.U, y); S.crossVectors(this.U, F); let ok = true; for (const an of [0, -.32, .32]) { at.copy(h).addScaledVector(F, Math.cos(an) * 9.5 * z).addScaledVector(S, Math.sin(an) * 9.5 * z); if (!this.o.clear(at, h, 1.5 * z)) { ok = false; break; } } if (ok) { this.F.copy(F); this.R.crossVectors(this.U, F); return; } } }
  stop() { if (!this.on) return; this.on = false; Party.live--; this.scene.remove(this.g); this.fl.material.dispose(); this.im.material.dispose(); this.im.dispose(); if (this.lastCam) this.lastCam.clearViewOffset(); this.lastCam = null; }
  // after the usual update of the hero: takes over his bones
  pose(dt) {
    const { sim, hero } = this; this.t += dt; this.ground = this.ground || 0; const slow = sim.v.length() < 3.5 || this.t > 1; if (slow) this.k = Math.min(1, this.k + dt * 2.6); if (this.k <= 0) { this.g.visible = false; return; } if (!this.aimed) { this.aimed = 1; this.aim(); }
    const T = this.dt0 === undefined || this.k <= dt * 2.7 ? (this.dt0 = this.t) : this.dt0, bt = (this.t - T) * BPM / 60, n = Math.floor(bt), m = bt % 16, o = move(m), k = sm(this.k); this.bt = bt;
    if (n !== this.beat) { this.beat = n; if (this.paint) hero.setColor(PAPER[n % 7]); if (n % 4 === 2) for (const s of [-1, 1]) this.o.burst(a.copy(sim.p).addScaledVector(this.R, s * (4.5 + Math.random() * 2)).addScaledVector(this.F, -5 - Math.random() * 4).addScaledVector(this.U, 4.5 + Math.random() * 3), [PAPER[(n + s + 8) % 7], '#ffffff'], 44, 9, .55, 1.5, 1.2); }
    const lap = Math.floor((bt - 14.4) / 16); if (lap > this.fired) { this.fired = lap; this.o.burst(a.copy(sim.p).addScaledVector(this.U, .6), PAPER, 90, 13, .6, 6, 1.1); this.o.pop && this.o.pop(); }
    /* melt from move to move; whole turns are left alone */
    const z = this.st ||= JSON.parse(JSON.stringify(o)), e = 1 - Math.exp(-dt * 17); for (const q of ['lat', 'roll', 'yaw', 'hip', 'legs', 'nod', 'sq']) z[q] += (o[q] - z[q]) * e; z.y += (o.y - z.y) * (1 - Math.exp(-dt * 30)); z.curl += (o.curl - z.curl) * (1 - Math.exp(-dt * 26)); for (const q of ['L', 'R']) for (let i = 0; i < 2; i++) z[q][i] += (o[q][i] - z[q][i]) * e; z.spin = o.spin; z.star = o.star; z.m = m;
    M.makeBasis(this.R, this.U, this.F); Q.setFromRotationMatrix(M); hero.party(z, k, Q, sim.rad, bt);
    const g = this.g; g.visible = true; g.position.copy(sim.p).addScaledVector(this.U, -sim.rad + .06); g.quaternion.copy(Q); this.fl.material.uniforms.b.value = bt; this.fl.material.uniforms.k.value = k;
    this.pp.forEach((p, i) => { p.y -= p.v * dt; p.a += p.w * dt; if (p.y < .04) { p.y = 7.5 + Math.random() * 2; p.x = (Math.random() - .5) * 9; } E.set(p.a, p.a * .7 + i, Math.sin(p.a * .6) * .8); Q2.setFromEuler(E); this.im.setMatrixAt(i, M.compose(a.set(p.x + Math.sin(p.a * .5) * .35, p.y, p.z), Q2, b.setScalar(p.s))); }); this.im.instanceMatrix.needsUpdate = true;
  }
  // after the usual camera
  cam(dt, cam, asp) {
    this.lastCam = cam; const { sim } = this, port = asp < 1; if (!this.from) this.from = { d: b.subVectors(cam.position, sim.p).clone(), f: cam.fov, u: cam.up.clone() };
    this.r += ((this.res ? 1 : 0) - this.r) * Math.min(1, dt * 3.5); const u = sm((this.t - .12) / 1.15), r = this.r, d0 = this.from.d, a0 = Math.atan2(d0.dot(this.R), d0.dot(this.F)), an = (1 - u) * a0 + Math.sin(this.t * .55) * .30 * u, h0 = d0.dot(this.U),  l0 = Math.sqrt(Math.max(1, d0.lengthSq() - h0 * h0)), D = port ? (this.ch === 'p' ? 8.8 : 6.9) + r * 4.3 : 7.0 + r * 1.2, z = Math.max(1, sim.rad * .92), l = l0 + (D * z - l0) * u, h = h0 + (.35 * z - h0) * u; /* z: twice the size, twice as far back */
    c.copy(sim.p).addScaledVector(this.U, -sim.rad + z); cam.position.copy(c).addScaledVector(this.F, Math.cos(an) * l).addScaledVector(this.R, Math.sin(an) * l).addScaledVector(this.U, h); cam.up.copy(this.from.u).lerp(this.U, u).normalize(); cam.fov = this.from.f + (46 - this.from.f) * u; cam.lookAt(a.copy(c).addScaledVector(this.U, .55 * z * u));
    /* once the results are up, he moves out of their way and goes on dancing */
    cam.setViewOffset(1000 * asp, 1000, port ? 0 : -210 * asp * r, port ? 265 * r : 0, 1000 * asp, 1000);
  }
}
