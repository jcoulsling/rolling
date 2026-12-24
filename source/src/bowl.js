// The Dust Bowl: a Beyblade fight in a dish of sand. No DOM, no three scene, so it can be played in node and, later, on a server.
const METAL = 3, GIANT = 9, RED = 1, GREEN = 4; // the same numbers as in core.js, repeated so a server can run this file by itself
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const cl = (v, a, b) => v < a ? a : v > b ? b : v, PI2 = Math.PI * 2;
export const R = 30, RAD = 1.75, GAPS = [.4, .4 + PI2 / 4, .4 + PI2 / 2, .4 + PI2 * 3 / 4], GAPW = .36; // four breaks in the rim
export const height = r => 6 * Math.pow(Math.min(r, R + 3) / R, 2.5), slope = r => r >= R + 3 ? 0 : 15 / R * Math.pow(r / R, 1.5);
export const inGap = a => GAPS.some(g => { const d = ((a - g) % PI2 + PI2 * 1.5) % PI2 - Math.PI; return Math.abs(d) < GAPW; });
export const mass = t => (t.color === METAL ? 2.3 : 1) * (t.color === GIANT ? 1.9 : 1) * (t.puff > 0 ? 1.5 : 1);
export class Bowl {
  constructor(kinds, seed = 1, echo = false) { this.echo = echo; /* echo: a player's own copy. It moves things so the controls feel instant, but only the server decides who is hurt or out */ this.r = rng(seed); this.kinds = kinds; this.ev = []; this.wins = kinds.map(() => 0); this.round = 0; this.next(); }
  emit(t, d) { this.ev.push({ t, d }); }
  next() {
    this.round++; this.t = 0; this.over = 0; this.winner = -1; const r = this.r, n = this.kinds.length, off = r() * PI2; this.items = []; this.dropT = 7;
    this.tops = this.kinds.map((k, i) => { const a = off + i / n * PI2, x = Math.cos(a) * 19, z = Math.sin(a) * 19; return { i, k, x, z, y: height(19), vx: -Math.sin(a) * 13, vz: Math.cos(a) * 13, vy: 0, air: 0, spin: 100, rad: RAD, color: GREEN, colT: 0, cd: 0, puff: 0, hit: 0, by: -1, hitT: 0, out: 0, yaw: 0, fx: 0, fz: 1 }; });
    this.obs = []; const o0 = r() * PI2; for (let i = 0; i < 5; i++) { const a = o0 + i / 5 * PI2 + (r() - .5) * .3, d = 10.5 + (i % 2) * 5.5 + r() * 1.5; this.obs.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: i % 2 ? 1.5 : 1.9, spike: i % 2 === 1, s: r(), kick: 0 }); }
    this.devil = { x: 0, z: 0, a: r() * PI2, on: 0 };
  }
  step(dt, inps) {
    this.t += dt; const D = this.devil; D.on = cl((this.t - 9) / 2, 0, 1); D.a += dt * .55; const dr = 13 + Math.sin(this.t * .37) * 9; D.x = Math.cos(D.a) * dr; D.z = Math.sin(D.a * 1.0) * dr;
    if (!this.echo && (this.dropT -= dt) < 0 && !this.over) { this.dropT = 11; if (this.items.length < 2) { const a = this.r() * PI2, d = 3 + this.r() * 6, c = [METAL, GIANT, RED][Math.floor(this.r() * 3)]; this.items.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, color: c, t: 0 }); this.emit('drop', c); } }
    for (const o of this.obs) o.kick = Math.max(0, o.kick - dt * 4);
    for (const t of this.tops) {
      const q = inps[t.i] || {}, r = Math.hypot(t.x, t.z) || 1e-4, ux = t.x / r, uz = t.z / r; t.cd -= dt; t.hit -= dt; t.hitT -= dt; if (t.colT > 0 && (t.colT -= dt) <= 0 && !this.echo) { t.color = GREEN; this.emit('plain', t); } t.puff = Math.max(0, t.puff - dt);
      const tr = RAD * (t.color === GIANT ? 1.6 : 1) * (t.puff > 0 ? 1.55 : 1); t.rad += cl(tr - t.rad, -dt * 5, dt * 14); t.yaw += dt * (4 + t.spin * .32);
      if (t.out) { t.outT += dt; if (t.out === 'fell') { t.vy -= 30 * dt; t.x += t.vx * dt; t.z += t.vz * dt; t.y += t.vy * dt; } else { t.vx *= 1 - dt * 3; t.vz *= 1 - dt * 3; t.x += t.vx * dt; t.z += t.vz * dt; } continue; }
      const g = height(r), sp = Math.hypot(t.vx, t.vz), gnd = t.y <= g + .02;
      if (gnd) { const a = 30 * slope(r) * .5; t.vx -= ux * a * dt; t.vz -= uz * a * dt; const f = Math.exp(-(sp > 24 ? 1.1 : .24) * dt), w = .42 * t.spin / 100 * dt, c = Math.cos(w), s = Math.sin(w), vx = t.vx * f, vz = t.vz * f; t.vx = vx * c - vz * s; t.vz = vx * s + vz * c; } // the spin keeps it circling
      if (q.slash) { const m = Math.hypot(q.slash.x, q.slash.y); if (m > 1e-3) { const k = m * (t.color === RED ? 13 : 9.5) * (gnd ? 1 : .4), dx = q.slash.x / m, dz = -q.slash.y / m, al = t.vx * dx + t.vz * dz; t.vx += dx * k * cl((30 - al) / 12, 0, 1); t.vz += dz * k * cl((30 - al) / 12, 0, 1); if (!this.echo) t.spin -= m * .4; this.emit('slash', t); } }
      if (q.tap && t.cd <= 0) { t.cd = 1.1; if (t.k === 'p') { t.puff = .75; if (!this.echo) t.spin -= 3; this.emit('puff', t); } else if (gnd) { t.vy = 11.5; t.y += .05; if (!this.echo) t.spin -= 2; this.emit('hop', t); } else t.cd = 0; }
      t.x += t.vx * dt; t.z += t.vz * dt; t.vy -= 30 * dt; t.y += t.vy * dt; const r2 = Math.hypot(t.x, t.z), h = height(r2); if (t.y <= h) { if (t.vy < -7) this.emit('land', t); t.y = h; t.vy = 0; }
      if (!this.echo) t.spin -= dt * .9; if (sp > 1) { t.fx = t.vx / sp; t.fz = t.vz / sp; }
      // the rim: rock, or nothing
      if (r2 > R - t.rad * .6) { if (inGap(Math.atan2(t.z, t.x))) { if (r2 > R + 2.2) { this.lose(t, 'fell'); continue; } } else if (r2 > R - t.rad * .6) { const nx = t.x / r2, nz = t.z / r2, vn = t.vx * nx + t.vz * nz, k = R - t.rad * .6; t.x = nx * k; t.z = nz * k; if (vn > 0) { t.vx -= nx * vn * 1.7; t.vz -= nz * vn * 1.7; if (vn > 5) { this.hurt(t, vn * .12, 1); this.emit('wall', { t, v: vn }); } } } }
      for (const o of this.obs) { const dx = t.x - o.x, dz = t.z - o.z, d = Math.hypot(dx, dz) || 1e-4, m = o.r + t.rad * .85; if (d > m || t.y - height(Math.hypot(o.x, o.z)) > 2.4) continue; const nx = dx / d, nz = dz / d, vn = -(t.vx * nx + t.vz * nz); t.x = o.x + nx * m; t.z = o.z + nz * m; if (vn > 0) { const out = Math.max(9, vn * .95) + vn; t.vx += nx * out; t.vz += nz * out; o.kick = 1; this.hurt(t, vn * (o.spike ? .42 : .2), 1); this.emit('obst', { t, o, v: vn }); } }
      if (D.on > .9) { const dx = t.x - D.x, dz = t.z - D.z, d = Math.hypot(dx, dz); if (d < 2.6 && gnd && !this.echo) { const a = this.r() * PI2; t.vx = Math.cos(a) * 15; t.vz = Math.sin(a) * 15; t.vy = 13; t.y += .05; this.hurt(t, 5); this.emit('devil', t); } else if (d < 8 && gnd) { t.vx -= dx / d * 9 * dt; t.vz -= dz / d * 9 * dt; } }
      if (!this.echo) for (const it of this.items) if (!it.got && Math.hypot(t.x - it.x, t.z - it.z) < t.rad + 1.2) { it.got = 1; t.color = it.color; t.colT = 8; this.emit('wear', t); }
      if (t.spin <= 0) { t.spin = 0; this.lose(t, 'spent'); }
    }
    for (const it of this.items) it.t += dt; this.items = this.items.filter(i => !i.got);
    for (let i = 0; i < this.tops.length; i++) for (let j = i + 1; j < this.tops.length; j++) this.meet(this.tops[i], this.tops[j]);
    if (this.over) this.over += dt; else if (!this.echo) { const live = this.tops.filter(t => !t.out); if (live.length <= 1) { this.over = 1e-3; this.winner = live.length ? live[0].i : this.tops.reduce((a, b) => b.outT < a.outT ? b : a).i; this.wins[this.winner]++; this.emit('round', this.winner); } }
  }
  hurt(t, d, obst) { if (this.echo) return; if (obst && t.hitT > 0) { d *= 1.7; this.emit('ouch', t); } t.spin -= d / Math.sqrt(mass(t)); }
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
  const o = { T: B.tops.map(t => [f1(t.x), f1(t.y), f1(t.z), f1(t.vx), f1(t.vy), f1(t.vz), f1(t.spin), t.color, f1(t.colT), f1(Math.max(0, t.puff)), t.out === 'fell' ? 1 : t.out ? 2 : 0, f1(t.outT || 0)]), D: [f1(B.devil.a), f1(B.t), f1(B.devil.on)], I: B.items.map(i => [f1(i.x), f1(i.z), i.color, f1(i.t)]), v: B.over ? f1(B.over) : 0, w: B.winner, W: B.wins, r: B.round };
  if (full) o.O = B.obs.map(b => [f1(b.x), f1(b.z), b.r, b.spike ? 1 : 0, f1(b.s)]);
  o.e = B.ev.filter(e => ['clash', 'obst', 'wall', 'devil', 'wear', 'drop', 'out', 'round', 'hop', 'puff', 'land'].includes(e.t)).map(({ t, d }) => t === 'clash' ? [t, f1(d.x), f1(d.y), f1(d.z), f1(d.v)] : t === 'obst' ? [t, d.t.i, B.obs.indexOf(d.o), f1(d.v)] : t === 'wall' ? [t, d.t.i, f1(d.v)] : typeof d === 'number' ? [t, d] : [t, d.i]); return o;
}
export function unpack(B, s, me, snap) { // pull our copy towards the truth: our own top gently, everybody else's more firmly
  if (s.O && (snap || B.round !== s.r || !B.obs.length)) B.obs = s.O.map(b => ({ x: b[0], z: b[1], r: b[2], spike: !!b[3], s: b[4], kick: 0 })); const fresh = B.round !== s.r; B.round = s.r; B.t = s.D[1]; B.devil.a = s.D[0]; B.devil.on = s.D[2]; B.over = s.v; B.winner = s.w; B.wins = s.W;
  s.T.forEach((q, i) => { const t = B.tops[i]; if (!t) return; const [x, y, z, vx, vy, vz, spin, color, colT, puff, out, outT] = q, far = Math.hypot(x - t.x, z - t.z) > 7 || snap || fresh, k = far ? 1 : i === me ? .1 : .35, kv = far ? 1 : i === me ? .1 : .6; t.x += (x - t.x) * k; t.y += (y - t.y) * k; t.z += (z - t.z) * k; t.vx += (vx - t.vx) * kv; t.vy += (vy - t.vy) * kv; t.vz += (vz - t.vz) * kv; t.spin = spin; t.colT = colT; if (i !== me || puff > .1) t.puff = puff; if (t.color !== color) { t.color = color; B.ev.push(color === GREEN ? { t: 'plain', d: t } : { t: 'recolor', d: t }); } const o = out === 1 ? 'fell' : out ? 'spent' : 0; t.out = o; t.outT = outT; });
  const it = s.I.map(q => B.items.find(i => i.x === q[0] && i.z === q[1]) || { x: q[0], z: q[1], color: q[2], t: q[3] }); B.items = it;
  for (const e of s.e) { const [t, p, a, b, c] = e; if ((t === 'hop' || t === 'puff' || t === 'land') && p === me) continue; const T = B.tops[p]; B.ev.push(t === 'clash' ? { t, d: { x: p, y: a, z: b, v: c } } : t === 'obst' ? { t, d: { t: T, o: B.obs[a] || B.obs[0], v: b } } : t === 'wall' ? { t, d: { t: T, v: a } } : { t, d: t === 'drop' || t === 'round' ? p : T }); if (t === 'obst' && B.obs[a]) B.obs[a].kick = 1; }
}
