// Spin Battle: a Beyblade fight in one of five round arenas. No DOM, no three scene, so it can be played in node and, later, on a server.
const METAL = 3, GIANT = 9, RED = 1, GREEN = 4; // the same numbers as in core.js, repeated so a server can run this file by itself
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* the gecko fights by himself: any swipe becomes a good one, straight at the nearest rival but never towards a gap */
const wise = (B, t) => { let e = null, bd = 1e9; for (const q of B.tops) if (q !== t && !q.out) { const d = Math.hypot(q.x - t.x, q.z - t.z); if (d < bd) { bd = d; e = q; } } const r = Math.hypot(t.x, t.z); let x = -t.x, z = -t.z; if (e && r < 20) { x = e.x + e.vx * .3 - t.x - t.vx * .25; z = e.z + e.vz * .3 - t.z - t.vz * .25; } for (const k of B.obs) { const dx = t.x + t.vx * .35 - k.x, dz = t.z + t.vz * .35 - k.z, d = Math.hypot(dx, dz) || 1; if (d < 4.2) { x += dx / d * 14; z += dz / d * 14; } } const m = Math.hypot(x, z) || 1; return { x: x / m, y: -z / m }; };
const cl = (v, a, b) => v < a ? a : v > b ? b : v, PI2 = Math.PI * 2;
export const R = 30, RAD = 1.75, HP = Math.PI / 2;
// Every arena is a round dish of the same size. dep/pow = how deep and how curved, fr = grip of the floor, gaps = breaks in the rim (angle, half width),
// obs = what stands in it (k: 0 solid, 1 spikes, 2 bumper), haz = the thing that keeps everybody moving.
// Map votes: most votes wins. With no clear winner it is a draw between the maps that tied for the lead. pick is -1 if nobody voted.
export function ballot(votes, r = Math.random) { const n = new Map(); for (const v of votes) if (v >= 0) n.set(v, (n.get(v) || 0) + 1); const top = Math.max(0, ...n.values()), tied = [...n.keys()].filter(k => n.get(k) === top).sort((a, b) => a - b); return { tied, pick: tied.length ? tied[Math.floor(r() * tied.length)] : -1 }; }
export const ARENAS = [
  { id: 'dust', name: 'Dust Bowl', zh: '沙场', theme: 'dust', dep: 6, pow: 2.5, fr: .24, haz: 'devil', gaps: [0, 1, 2, 3].map(i => [.4 + i * HP, .36]), tip: 'Rocks, spikes and a dust devil. The rim is broken in four places.',
    obs: r => { const o0 = r() * PI2; return [0, 1, 2, 3, 4].map(i => { const a = o0 + i / 5 * PI2 + (r() - .5) * .3, d = 10.5 + (i % 2) * 5.5 + r() * 1.5; return { x: Math.cos(a) * d, z: Math.sin(a) * d, r: i % 2 ? 1.5 : 1.9, k: i % 2 }; }); } },
  { id: 'hotpot', name: 'Hotpot', zh: '火锅', theme: 'gold', dep: 7, pow: 2.2, fr: .15, haz: 'boil', gaps: [[0, .3], [PI2 / 3, .3], [PI2 * 2 / 3, .3]], tip: 'Slippery broth. Where it starts to bubble, it is about to boil over.',
    obs: r => { const o0 = r() * PI2; return [0, 1, 2, 3, 4, 5].map(i => { const a = o0 + i / 6 * PI2 + (r() - .5) * .35, d = 9.5 + (i % 3) * 4 + r() * 1.5; return { x: Math.cos(a) * d, z: Math.sin(a) * d, r: i % 3 === 2 ? 1.5 : 1.8, k: i % 3 === 2 ? 1 : i % 3 === 1 ? 2 : 0 }; }); } },
  { id: 'pinball', name: 'Pinball', zh: '弹珠台', theme: 'neon', dep: 4.6, pow: 2.3, fr: .16, haz: 'flip', gaps: [[HP, .2], [HP + 2.2, .22], [HP - 2.2, .22]], tip: 'Bumpers throw you hard. The flippers swat anybody near the drain.',
    obs: () => [[0, -13, 2.1], [-8, -4, 2.1], [8, -4, 2.1], [-16, 6, 1.6], [16, 6, 1.6], [0, 4, 1.7]].map(([x, z, r]) => ({ x, z, r, k: 2 })) },
  { id: 'dawson', name: 'Dawson City', zh: '道森市', theme: 'yukon', dep: 6.4, pow: 2.1, fr: .2, haz: 'swirl', gaps: [[-.5, .34], [-.5 + PI2 / 3, .34], [-.5 + PI2 * 2 / 3, .34]], tip: 'One big gold pan by the Yukon River, and somebody is panning with it.',
    obs: r => { const o0 = r() * PI2; return [0, 1, 2, 3, 4].map(i => { const a = o0 + i / 5 * PI2 + (r() - .5) * .4, d = 10 + (i * 2 % 5) * 1.9 + r(); return { x: Math.cos(a) * d, z: Math.sin(a) * d, r: i % 2 ? 1.5 : 2, k: i === 4 ? 2 : i % 2 }; }); } },
  { id: 'roof', name: 'Rooftop 22', zh: '天台', theme: 'mist', dep: 3, pow: 2.6, fr: .3, haz: 'wind', gaps: [0, 1, 2, 3, 4, 5].map(i => [.2 + i * PI2 / 6, .27]), tip: 'Nearly flat, with six ways off. Watch which way the wind blows.',
    obs: r => { const o0 = r() * PI2; return [0, 1, 2, 3, 4].map(i => { const a = o0 + i / 5 * PI2 + (r() - .5) * .3, d = 8 + (i % 2) * 7 + r() * 1.5; return { x: Math.cos(a) * d, z: Math.sin(a) * d, r: i % 2 ? 1.4 : 1.9, k: i % 2 }; }); } },
];
export const heightIn = (A, r) => A.dep * Math.pow(Math.min(r, R + 3) / R, A.pow), slopeIn = (A, r) => r >= R + 3 ? 0 : A.dep * A.pow / R * Math.pow(r / R, A.pow - 1);
export const gapIn = (A, a) => A.gaps.some(([g, w]) => { const d = ((a - g) % PI2 + PI2 * 1.5) % PI2 - Math.PI; return Math.abs(d) < w; });
export const FLIP = [[-10, 21, 1], [10, 21, -1]], FLIPL = 7.6, flipping = t => { const u = t % 2.4; return t < 3 ? 0 : u < .09 ? u / .09 : u < .3 ? 1 : u < .55 ? 1 - (u - .3) / .25 : 0; }; // two arms by the drain that kick all by themselves
export const mass = t => (t.color === METAL ? 2.3 : 1) * (t.color === GIANT ? 1.9 : 1) * (t.puff > 0 ? 1.5 : 1);
export class Bowl {
  constructor(kinds, seed = 1, echo = false, arena = 0) { this.A = ARENAS[arena] || ARENAS[0]; this.ar = arena; this.echo = echo; /* echo: a player's own copy. It moves things so the controls feel instant, but only the server decides who is hurt or out */ this.r = rng(seed); this.kinds = kinds; this.ev = []; this.wins = kinds.map(() => 0); this.round = 0; this.next(); }
  h(r) { return heightIn(this.A, r); }
  emit(t, d) { this.ev.push({ t, d }); }
  next() {
    this.round++; this.t = 0; this.over = 0; this.winner = -1; const r = this.r, n = this.kinds.length, off = r() * PI2; this.items = []; this.dropT = 7;
    this.tops = this.kinds.map((k, i) => { const a = off + i / n * PI2, x = Math.cos(a) * 19, z = Math.sin(a) * 19; return { i, k, x, z, y: this.h(19), vx: -Math.sin(a) * 13, vz: Math.cos(a) * 13, vy: 0, air: 0, spin: 100, rad: RAD, color: GREEN, colT: 0, cd: 0, puff: 0, hit: 0, by: -1, hitT: 0, out: 0, yaw: 0, fx: 0, fz: 1 }; });
    this.obs = this.A.obs(r).map(o => ({ ...o, spike: o.k === 1, s: r(), kick: 0 }));
    this.devil = { x: 0, z: 0, a: r() * PI2, on: 0 };
  }
  step(dt, inps) {
    this.t += dt; const D = this.devil, Z = this.A.haz, T = this.t; let wx = 0, wz = 0; // wx, wz: a push that everybody on the floor feels
    if (Z === 'devil') { D.on = cl((T - 9) / 2, 0, 1); D.a += dt * .55; const dr = 13 + Math.sin(T * .37) * 9; D.x = Math.cos(D.a) * dr; D.z = Math.sin(D.a) * dr; }
    else if (Z === 'boil') { const u = T < 3 ? 0 : (T - 3) % 3.4; if (T >= 3 && !this.echo && u < dt) { const a = this.r() * PI2, d = this.r() * 17; D.x = Math.cos(a) * d; D.z = Math.sin(a) * d; } D.on = T < 3 ? 0 : cl(u / 1.5, 0, 1) * (u < 1.9 ? 1 : 0); D.go = T >= 3 && u >= 1.5 && u - dt < 1.5; if (D.go && !this.echo) this.emit('erupt', D); }
    else if (Z === 'wind') { const u = T % 7; if (u < dt && !this.echo) D.a = this.r() * PI2; D.on = T < 7 ? 0 : cl((u - .8) / .8, 0, 1) * cl((4.4 - u) / .8, 0, 1); wx = Math.cos(D.a) * D.on * 11; wz = Math.sin(D.a) * D.on * 11; }
    else if (Z === 'swirl') { D.on = cl((T - 4) / 4, 0, 1) * (.55 + .45 * Math.sin(T * .31)); D.a += dt * 1.15; wx = Math.cos(D.a) * D.on * 9; wz = Math.sin(D.a) * D.on * 9; }
    else if (Z === 'flip') D.on = flipping(T);
    if (!this.echo && (this.dropT -= dt) < 0 && !this.over) { this.dropT = 11; if (this.items.length < 2) { const a = this.r() * PI2, d = 3 + this.r() * 6, c = [METAL, GIANT, RED][Math.floor(this.r() * 3)]; this.items.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, color: c, t: 0 }); this.emit('drop', c); } }
    for (const o of this.obs) o.kick = Math.max(0, o.kick - dt * 4);
    for (const t of this.tops) {
      const q0 = inps[t.i] || {}, G = t.k === 'g'; if (G) { t.go = q0.slash ? 2.2 : Math.max(0, (t.go || 0) - dt); t.gw = (t.gw || 0) - dt; } const q = G ? { slash: t.go > 0 && t.gw <= 0 && !t.out ? (t.gw = .3, wise(this, t)) : null, tap: q0.tap } : q0, r = Math.hypot(t.x, t.z) || 1e-4, ux = t.x / r, uz = t.z / r; t.cd -= dt; t.hit -= dt; t.hitT -= dt; if (t.colT > 0 && (t.colT -= dt) <= 0 && !this.echo) { t.color = GREEN; this.emit('plain', t); } t.puff = Math.max(0, t.puff - dt);
      const tr = RAD * (t.color === GIANT ? 1.6 : 1) * (t.puff > 0 ? 1.55 : 1); t.rad += cl(tr - t.rad, -dt * 5, dt * 14); t.yaw += dt * (4 + t.spin * .32);
      if (t.out) { t.outT += dt; if (t.out === 'fell') { t.vy -= 30 * dt; t.x += t.vx * dt; t.z += t.vz * dt; t.y += t.vy * dt; } else { t.vx *= 1 - dt * 3; t.vz *= 1 - dt * 3; t.x += t.vx * dt; t.z += t.vz * dt; } continue; }
      const g = this.h(r), sp = Math.hypot(t.vx, t.vz), gnd = t.y <= g + .02;
      if (gnd) { const a = 30 * slopeIn(this.A, r) * .5; t.vx += wx * dt; t.vz += wz * dt; t.vx -= ux * a * dt; t.vz -= uz * a * dt; const f = Math.exp(-(sp > 24 ? 1.1 : this.A.fr) * dt), w = .42 * t.spin / 100 * dt, c = Math.cos(w), s = Math.sin(w), vx = t.vx * f, vz = t.vz * f; t.vx = vx * c - vz * s; t.vz = vx * s + vz * c; } // the spin keeps it circling
      if (q.slash) { const m = Math.hypot(q.slash.x, q.slash.y); if (m > 1e-3) { const k = m * (t.color === RED ? 13 : 9.5) * (gnd ? 1 : .4), dx = q.slash.x / m, dz = -q.slash.y / m, al = t.vx * dx + t.vz * dz; t.vx += dx * k * cl((30 - al) / 12, 0, 1); t.vz += dz * k * cl((30 - al) / 12, 0, 1); if (!this.echo && !G) t.spin -= m * .4; this.emit('slash', t); } }
      if (q.tap && t.cd <= 0) { t.cd = 1.1; if (t.k === 'p') { t.puff = .75; if (!this.echo) t.spin -= 3; this.emit('puff', t); } else if (gnd) { t.vy = 11.5; t.y += .05; if (!this.echo) t.spin -= 2; this.emit('hop', t); } else t.cd = 0; }
      t.x += t.vx * dt; t.z += t.vz * dt; t.vy -= 30 * dt; t.y += t.vy * dt; const r2 = Math.hypot(t.x, t.z), h = this.h(r2); if (t.y <= h) { if (t.vy < -7) this.emit('land', t); t.y = h; t.vy = 0; }
      if (!this.echo) t.spin -= dt * .9; if (sp > 1) { t.fx = t.vx / sp; t.fz = t.vz / sp; }
      // the rim: rock, or nothing
      if (r2 > R - t.rad * .6) { if (this.t > 1.4 && !(G && t.go > 0) && gapIn(this.A, Math.atan2(t.z, t.x))) { if (r2 > R + 2.2) { this.lose(t, 'fell'); continue; } } else if (r2 > R - t.rad * .6) { const nx = t.x / r2, nz = t.z / r2, vn = t.vx * nx + t.vz * nz, k = R - t.rad * .6; t.x = nx * k; t.z = nz * k; if (vn > 0) { t.vx -= nx * vn * 1.7; t.vz -= nz * vn * 1.7; if (vn > 5) { this.hurt(t, vn * .12, 1); this.emit('wall', { t, v: vn }); } } } }
      for (const o of this.obs) { const dx = t.x - o.x, dz = t.z - o.z, d = Math.hypot(dx, dz) || 1e-4, m = o.r + t.rad * .85; if (d > m || t.y - this.h(Math.hypot(o.x, o.z)) > 2.4) continue; const nx = dx / d, nz = dz / d, vn = -(t.vx * nx + t.vz * nz); t.x = o.x + nx * m; t.z = o.z + nz * m; if (vn > 0) { const out = (o.k === 2 ? Math.max(this.A.haz === 'flip' ? 25 : 19, vn * 1.15) : Math.max(9, vn * .95)) + vn; t.vx += nx * out; t.vz += nz * out; o.kick = 1; this.hurt(t, vn * (o.k === 1 ? .42 : o.k === 2 ? .1 : .2), 1); this.emit('obst', { t, o, v: vn }); } }
      if (D.go && gnd && Z === 'boil' && !this.echo && Math.hypot(t.x - D.x, t.z - D.z) < 5.2) { const d = Math.hypot(t.x - D.x, t.z - D.z) || 1; t.vx += (t.x - D.x) / d * 15; t.vz += (t.z - D.z) / d * 15; t.vy = 14; t.y += .05; this.hurt(t, 6, 1); this.emit('devil', t); }
      if (Z === 'flip') for (const [px, pz, sd] of FLIP) { const a = (.42 - D.on * .95) * 1, ex = Math.cos(a) * sd, ez = Math.sin(a), dx = t.x - px, dz = t.z - pz, u = cl(dx * ex + dz * ez, 0, FLIPL), nx0 = dx - ex * u, nz0 = dz - ez * u, d = Math.hypot(nx0, nz0) || 1e-4, m = t.rad * .85 + .7; if (d > m || t.y - g > 2) continue; const nx = nx0 / d, nz = nz0 / d; t.x = px + ex * u + nx * m; t.z = pz + ez * u + nz * m; const vn = t.vx * nx + t.vz * nz; if (vn < 0) { t.vx -= nx * vn * 1.5; t.vz -= nz * vn * 1.5; } const uk = T % 2.4; if (T > 3 && uk < .16 && nz < .2 && !(t.fl > T)) { t.fl = T + .5; const k = 16 + u * 2.1; t.vx = t.vx * .3 - sd * k * .25; t.vz = -k; this.hurt(t, 2, 1); this.emit('wall', { t, v: 22 }); } }
      if (Z === 'devil' && D.on > .9) { const dx = t.x - D.x, dz = t.z - D.z, d = Math.hypot(dx, dz); if (d < 2.6 && gnd && !this.echo) { const a = this.r() * PI2; t.vx = Math.cos(a) * 15; t.vz = Math.sin(a) * 15; t.vy = 13; t.y += .05; this.hurt(t, 5); this.emit('devil', t); } else if (d < 8 && gnd) { t.vx -= dx / d * 9 * dt; t.vz -= dz / d * 9 * dt; } }
      if (!this.echo) for (const it of this.items) if (!it.got && Math.hypot(t.x - it.x, t.z - it.z) < t.rad + 1.2) { it.got = 1; t.color = it.color; t.colT = 8; this.emit('wear', t); }
      if (t.spin <= 0) { t.spin = 0; this.lose(t, 'spent'); }
    }
    for (const it of this.items) it.t += dt; this.items = this.items.filter(i => !i.got);
    for (let i = 0; i < this.tops.length; i++) for (let j = i + 1; j < this.tops.length; j++) this.meet(this.tops[i], this.tops[j]);
    if (this.over) this.over += dt; else if (!this.echo) { const live = this.tops.filter(t => !t.out); if (live.length <= 1) { this.over = 1e-3; this.winner = live.length ? live[0].i : this.tops.reduce((a, b) => b.outT < a.outT ? b : a).i; this.wins[this.winner]++; this.emit('round', this.winner); } }
  }
  hurt(t, d, obst) { if (this.echo) return; if (t.k === 'g') d *= t.go > 0 ? .35 : .6; if (obst && t.hitT > 0) { d *= 1.7; this.emit('ouch', t); } t.spin -= d / Math.sqrt(mass(t)); }
  lose(t, why) { if (t.out || this.echo) return; t.out = why; t.outT = 0; if (why === 'fell') t.spin = 0; this.emit('out', t); }
  meet(a, b) {
    if (a.out || b.out) return; const dx = b.x - a.x, dy = (b.y - a.y) * .8, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-4, m = a.rad + b.rad; if (d > m) return; const h = Math.hypot(dx, dz) || 1e-4, nx = dx / h, nz = dz / h, ma = mass(a), mb = mass(b), T = ma + mb, pen = m - d; a.x -= nx * pen * mb / T; a.z -= nz * pen * mb / T; b.x += nx * pen * ma / T; b.z += nz * pen * ma / T;
    const sa = Math.max(0, a.vx * nx + a.vz * nz), sb = Math.max(0, -(b.vx * nx + b.vz * nz)), vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (a.hit > 0 || (vn <= 0 && !a.puff && !b.puff)) return; a.hit = b.hit = .12;
    const pop = 8 + (a.puff > 0 || b.puff > 0 ? 9 : 0), j = 2.2 * Math.max(0, vn) + pop, s = (a.spin + b.spin) * .022; a.vx -= nx * j * mb / T; a.vz -= nz * j * mb / T; b.vx += nx * j * ma / T; b.vz += nz * j * ma / T; a.vx += nz * s; a.vz -= nx * s; b.vx -= nz * s; b.vz += nx * s; // spinning edges throw each other sideways
    const st = q => q.vy < -5 ? 1.7 : 1, da = (.6 + sb * .3 * st(b)) * mb / T * 2, db = (.6 + sa * .3 * st(a)) * ma / T * 2; this.hurt(a, da); this.hurt(b, db); if (this.echo) { /* the server says who won it */ } else if (da > db) b.spin = Math.min(100, b.spin + da * .2); else a.spin = Math.min(100, a.spin + db * .2); a.hitT = b.hitT = 1.4; a.by = b.i; b.by = a.i;
    this.emit('clash', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + .6, z: (a.z + b.z) / 2, v: vn, best: da > db ? b.i : a.i });
  }
}
export function bowlBot(B, i, mem) { // chases, but steers for the middle when it is near a break in the rim
  const o = { slash: null, tap: false }, t = B.tops[i]; if (t.out) return o; if ((mem.w = (mem.w || .6) - 1 / 120) > 0) return o; mem.w = .28 + Math.random() * .3; let e = null, bd = 1e9; for (const q of B.tops) if (q !== t && !q.out) { const d = Math.hypot(q.x - t.x, q.z - t.z); if (d < bd) { bd = d; e = q; } } if (!e) return o;
  const r = Math.hypot(t.x, t.z); let tx = e.x + e.vx * .3 - t.x - t.vx * .25, tz = e.z + e.vz * .3 - t.z - t.vz * .25; if (r > 21) { tx = -t.x - t.vx * .5; tz = -t.z - t.vz * .5; } for (const k of B.obs) { const dx = t.x + t.vx * .35 - k.x, dz = t.z + t.vz * .35 - k.z, d = Math.hypot(dx, dz); if (d < 4) { tx += dx / d * 14; tz += dz / d * 14; } }
  const m = Math.hypot(tx, tz) || 1, k = .55 + Math.random() * .45; o.slash = { x: tx / m * k, y: -tz / m * k }; if (bd < 5 && Math.random() < .4) o.tap = true; return o;
}

// ---- the wire: what the server tells everybody, thirty times a second
const f1 = v => Math.round(v * 100) / 100;
export function pack(B, full) {
  const o = { T: B.tops.map(t => [f1(t.x), f1(t.y), f1(t.z), f1(t.vx), f1(t.vy), f1(t.vz), f1(t.spin), t.color, f1(t.colT), f1(Math.max(0, t.puff)), t.out === 'fell' ? 1 : t.out ? 2 : 0, f1(t.outT || 0)]), D: [f1(B.devil.a), f1(B.t), f1(B.devil.on), f1(B.devil.x), f1(B.devil.z)], I: B.items.map(i => [f1(i.x), f1(i.z), i.color, f1(i.t)]), v: B.over ? f1(B.over) : 0, w: B.winner, W: B.wins, r: B.round };
  if (full) o.O = B.obs.map(b => [f1(b.x), f1(b.z), b.r, b.k, f1(b.s)]);
  o.e = B.ev.filter(e => ['clash', 'obst', 'wall', 'devil', 'erupt', 'wear', 'drop', 'out', 'round', 'hop', 'puff', 'land'].includes(e.t)).map(({ t, d }) => t === 'clash' ? [t, f1(d.x), f1(d.y), f1(d.z), f1(d.v)] : t === 'obst' ? [t, d.t.i, B.obs.indexOf(d.o), f1(d.v)] : t === 'wall' ? [t, d.t.i, f1(d.v)] : t === 'erupt' ? [t, f1(d.x), f1(d.z)] : typeof d === 'number' ? [t, d] : [t, d.i]); return o;
}
export function unpack(B, s, me, snap) { // pull our copy towards the truth: our own top gently, everybody else's more firmly
  if (s.O && (snap || B.round !== s.r || !B.obs.length)) B.obs = s.O.map(b => ({ x: b[0], z: b[1], r: b[2], k: b[3], spike: b[3] === 1, s: b[4], kick: 0 })); const fresh = B.round !== s.r; B.round = s.r; B.t = s.D[1]; B.devil.a = s.D[0]; B.devil.on = s.D[2]; if (B.A.haz === 'boil') { B.devil.x = s.D[3]; B.devil.z = s.D[4]; } B.over = s.v; B.winner = s.w; B.wins = s.W;
  s.T.forEach((q, i) => { const t = B.tops[i]; if (!t) return; const [x, y, z, vx, vy, vz, spin, color, colT, puff, out, outT] = q, far = Math.hypot(x - t.x, z - t.z) > 7 || snap || fresh, k = far ? 1 : i === me ? .1 : .35, kv = far ? 1 : i === me ? .1 : .6; t.x += (x - t.x) * k; t.y += (y - t.y) * k; t.z += (z - t.z) * k; t.vx += (vx - t.vx) * kv; t.vy += (vy - t.vy) * kv; t.vz += (vz - t.vz) * kv; t.spin = spin; t.colT = colT; if (i !== me || puff > .1) t.puff = puff; if (t.color !== color) { t.color = color; B.ev.push(color === GREEN ? { t: 'plain', d: t } : { t: 'recolor', d: t }); } const o = out === 1 ? 'fell' : out ? 'spent' : 0; t.out = o; t.outT = outT; });
  const it = s.I.map(q => B.items.find(i => i.x === q[0] && i.z === q[1]) || { x: q[0], z: q[1], color: q[2], t: q[3] }); B.items = it;
  for (const e of s.e) { const [t, p, a, b, c] = e; if ((t === 'hop' || t === 'puff' || t === 'land') && p === me) continue; if (t === 'erupt') { B.ev.push({ t, d: { x: p, z: a } }); continue; } const T = B.tops[p]; B.ev.push(t === 'clash' ? { t, d: { x: p, y: a, z: b, v: c } } : t === 'obst' ? { t, d: { t: T, o: B.obs[a] || B.obs[0], v: b } } : t === 'wall' ? { t, d: { t: T, v: a } } : { t, d: t === 'drop' || t === 'round' ? p : T }); if (t === 'obst' && B.obs[a]) B.obs[a].kick = 1; }
}
