// server/server.src.js
import http from "node:http";
import fs from "node:fs";
import zlib from "node:zlib";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";

// src/bowl.js
var METAL = 3;
var GIANT = 9;
var RED = 1;
var GREEN = 4;
var rng = (s) => () => {
  s |= 0;
  s = s + 1831565813 | 0;
  let t = Math.imul(s ^ s >>> 15, 1 | s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
var wise = (B, t) => {
  let e = null, bd = 1e9;
  for (const q of B.tops) if (q !== t && !q.out) {
    const d = Math.hypot(q.x - t.x, q.z - t.z);
    if (d < bd) {
      bd = d;
      e = q;
    }
  }
  const r = Math.hypot(t.x, t.z);
  let x = -t.x, z = -t.z;
  if (e && r < 20) {
    x = e.x + e.vx * 0.3 - t.x - t.vx * 0.25;
    z = e.z + e.vz * 0.3 - t.z - t.vz * 0.25;
  }
  for (const k of B.obs) {
    const dx = t.x + t.vx * 0.35 - k.x, dz = t.z + t.vz * 0.35 - k.z, d = Math.hypot(dx, dz) || 1;
    if (d < 4.2) {
      x += dx / d * 14;
      z += dz / d * 14;
    }
  }
  const m = Math.hypot(x, z) || 1;
  return { x: x / m, y: -z / m };
};
var cl = (v, a, b) => v < a ? a : v > b ? b : v;
var PI2 = Math.PI * 2;
var R = 30;
var RAD = 1.75;
var HP = Math.PI / 2;
function ballot(votes, r = Math.random) {
  const n = /* @__PURE__ */ new Map();
  for (const v of votes) if (v >= 0) n.set(v, (n.get(v) || 0) + 1);
  const top = Math.max(0, ...n.values()), tied = [...n.keys()].filter((k) => n.get(k) === top).sort((a, b) => a - b);
  return { tied, pick: tied.length ? tied[Math.floor(r() * tied.length)] : -1 };
}
var ARENAS = [
  {
    id: "dust",
    name: "Dust Bowl",
    zh: "沙场",
    theme: "dust",
    dep: 6,
    pow: 2.5,
    fr: 0.24,
    haz: "devil",
    gaps: [0, 1, 2, 3].map((i) => [0.4 + i * HP, 0.36]),
    tip: "Rocks, spikes and a dust devil. The rim is broken in four places.",
    obs: (r) => {
      const o0 = r() * PI2;
      return [0, 1, 2, 3, 4].map((i) => {
        const a = o0 + i / 5 * PI2 + (r() - 0.5) * 0.3, d = 10.5 + i % 2 * 5.5 + r() * 1.5;
        return { x: Math.cos(a) * d, z: Math.sin(a) * d, r: i % 2 ? 1.5 : 1.9, k: i % 2 };
      });
    }
  },
  {
    id: "hotpot",
    name: "Hotpot",
    zh: "火锅",
    theme: "gold",
    dep: 7,
    pow: 2.2,
    fr: 0.15,
    haz: "boil",
    gaps: [[0, 0.3], [PI2 / 3, 0.3], [PI2 * 2 / 3, 0.3]],
    tip: "Slippery broth. Where it starts to bubble, it is about to boil over.",
    obs: (r) => {
      const o0 = r() * PI2;
      return [0, 1, 2, 3, 4, 5].map((i) => {
        const a = o0 + i / 6 * PI2 + (r() - 0.5) * 0.35, d = 9.5 + i % 3 * 4 + r() * 1.5;
        return { x: Math.cos(a) * d, z: Math.sin(a) * d, r: i % 3 === 2 ? 1.5 : 1.8, k: i % 3 === 2 ? 1 : i % 3 === 1 ? 2 : 0 };
      });
    }
  },
  {
    id: "pinball",
    name: "Pinball",
    zh: "弹珠台",
    theme: "neon",
    dep: 4.6,
    pow: 2.3,
    fr: 0.16,
    haz: "flip",
    gaps: [[HP, 0.2], [HP + 2.2, 0.22], [HP - 2.2, 0.22]],
    tip: "Bumpers throw you hard. The flippers swat anybody near the drain.",
    obs: () => [[0, -13, 2.1], [-8, -4, 2.1], [8, -4, 2.1], [-16, 6, 1.6], [16, 6, 1.6], [0, 4, 1.7]].map(([x, z, r]) => ({ x, z, r, k: 2 }))
  },
  {
    id: "dawson",
    name: "Dawson City",
    zh: "道森市",
    theme: "yukon",
    dep: 6.4,
    pow: 2.1,
    fr: 0.2,
    haz: "swirl",
    gaps: [[-0.5, 0.34], [-0.5 + PI2 / 3, 0.34], [-0.5 + PI2 * 2 / 3, 0.34]],
    tip: "One big gold pan by the Yukon River, and somebody is panning with it.",
    obs: (r) => {
      const o0 = r() * PI2;
      return [0, 1, 2, 3, 4].map((i) => {
        const a = o0 + i / 5 * PI2 + (r() - 0.5) * 0.4, d = 10 + i * 2 % 5 * 1.9 + r();
        return { x: Math.cos(a) * d, z: Math.sin(a) * d, r: i % 2 ? 1.5 : 2, k: i === 4 ? 2 : i % 2 };
      });
    }
  },
  {
    id: "roof",
    name: "Rooftop 22",
    zh: "天台",
    theme: "mist",
    dep: 3,
    pow: 2.6,
    fr: 0.3,
    haz: "wind",
    gaps: [0, 1, 2, 3, 4, 5].map((i) => [0.2 + i * PI2 / 6, 0.27]),
    tip: "Nearly flat, with six ways off. Watch which way the wind blows.",
    obs: (r) => {
      const o0 = r() * PI2;
      return [0, 1, 2, 3, 4].map((i) => {
        const a = o0 + i / 5 * PI2 + (r() - 0.5) * 0.3, d = 8 + i % 2 * 7 + r() * 1.5;
        return { x: Math.cos(a) * d, z: Math.sin(a) * d, r: i % 2 ? 1.4 : 1.9, k: i % 2 };
      });
    }
  }
];
var heightIn = (A, r) => A.dep * Math.pow(Math.min(r, R + 3) / R, A.pow);
var slopeIn = (A, r) => r >= R + 3 ? 0 : A.dep * A.pow / R * Math.pow(r / R, A.pow - 1);
var gapIn = (A, a) => A.gaps.some(([g, w]) => {
  const d = ((a - g) % PI2 + PI2 * 1.5) % PI2 - Math.PI;
  return Math.abs(d) < w;
});
var FLIP = [[-10, 21, 1], [10, 21, -1]];
var FLIPL = 7.6;
var flipping = (t) => {
  const u = t % 2.4;
  return t < 3 ? 0 : u < 0.09 ? u / 0.09 : u < 0.3 ? 1 : u < 0.55 ? 1 - (u - 0.3) / 0.25 : 0;
};
var mass = (t) => (t.color === METAL ? 2.3 : 1) * (t.color === GIANT ? 1.9 : 1) * (t.puff > 0 ? 1.5 : 1);
var Bowl = class {
  constructor(kinds, seed = 1, echo = false, arena = 0) {
    this.A = ARENAS[arena] || ARENAS[0];
    this.ar = arena;
    this.echo = echo;
    this.r = rng(seed);
    this.kinds = kinds;
    this.ev = [];
    this.wins = kinds.map(() => 0);
    this.round = 0;
    this.next();
  }
  h(r) {
    return heightIn(this.A, r);
  }
  emit(t, d) {
    this.ev.push({ t, d });
  }
  next() {
    this.round++;
    this.t = 0;
    this.over = 0;
    this.winner = -1;
    const r = this.r, n = this.kinds.length, off = r() * PI2;
    this.items = [];
    this.dropT = 7;
    this.tops = this.kinds.map((k, i) => {
      const a = off + i / n * PI2, x = Math.cos(a) * 19, z = Math.sin(a) * 19;
      return { i, k, x, z, y: this.h(19), vx: -Math.sin(a) * 13, vz: Math.cos(a) * 13, vy: 0, air: 0, spin: 100, rad: RAD, color: GREEN, colT: 0, cd: 0, puff: 0, hit: 0, by: -1, hitT: 0, out: 0, yaw: 0, fx: 0, fz: 1 };
    });
    this.obs = this.A.obs(r).map((o) => ({ ...o, spike: o.k === 1, s: r(), kick: 0 }));
    this.devil = { x: 0, z: 0, a: r() * PI2, on: 0 };
  }
  step(dt, inps) {
    this.t += dt;
    const D = this.devil, Z = this.A.haz, T = this.t;
    let wx = 0, wz = 0;
    if (Z === "devil") {
      D.on = cl((T - 9) / 2, 0, 1);
      D.a += dt * 0.55;
      const dr = 13 + Math.sin(T * 0.37) * 9;
      D.x = Math.cos(D.a) * dr;
      D.z = Math.sin(D.a) * dr;
    } else if (Z === "boil") {
      const u = T < 3 ? 0 : (T - 3) % 3.4;
      if (T >= 3 && !this.echo && u < dt) {
        const a = this.r() * PI2, d = this.r() * 17;
        D.x = Math.cos(a) * d;
        D.z = Math.sin(a) * d;
      }
      D.on = T < 3 ? 0 : cl(u / 1.5, 0, 1) * (u < 1.9 ? 1 : 0);
      D.go = T >= 3 && u >= 1.5 && u - dt < 1.5;
      if (D.go && !this.echo) this.emit("erupt", D);
    } else if (Z === "wind") {
      const u = T % 7;
      if (u < dt && !this.echo) D.a = this.r() * PI2;
      D.on = T < 7 ? 0 : cl((u - 0.8) / 0.8, 0, 1) * cl((4.4 - u) / 0.8, 0, 1);
      wx = Math.cos(D.a) * D.on * 11;
      wz = Math.sin(D.a) * D.on * 11;
    } else if (Z === "swirl") {
      D.on = cl((T - 4) / 4, 0, 1) * (0.55 + 0.45 * Math.sin(T * 0.31));
      D.a += dt * 1.15;
      wx = Math.cos(D.a) * D.on * 9;
      wz = Math.sin(D.a) * D.on * 9;
    } else if (Z === "flip") D.on = flipping(T);
    if (!this.echo && (this.dropT -= dt) < 0 && !this.over) {
      this.dropT = 11;
      if (this.items.length < 2) {
        const a = this.r() * PI2, d = 3 + this.r() * 6, c = [METAL, GIANT, RED][Math.floor(this.r() * 3)];
        this.items.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, color: c, t: 0 });
        this.emit("drop", c);
      }
    }
    for (const o of this.obs) o.kick = Math.max(0, o.kick - dt * 4);
    for (const t of this.tops) {
      const q0 = inps[t.i] || {}, G = t.k === "g";
      if (G) {
        t.go = q0.slash ? 2.2 : Math.max(0, (t.go || 0) - dt);
        t.gw = (t.gw || 0) - dt;
      }
      const q = G ? { slash: t.go > 0 && t.gw <= 0 && !t.out ? (t.gw = 0.3, wise(this, t)) : null, tap: q0.tap } : q0, r = Math.hypot(t.x, t.z) || 1e-4, ux = t.x / r, uz = t.z / r;
      t.cd -= dt;
      t.hit -= dt;
      t.hitT -= dt;
      if (t.colT > 0 && (t.colT -= dt) <= 0 && !this.echo) {
        t.color = GREEN;
        this.emit("plain", t);
      }
      t.puff = Math.max(0, t.puff - dt);
      const tr = RAD * (t.color === GIANT ? 1.6 : 1) * (t.puff > 0 ? 1.55 : 1);
      t.rad += cl(tr - t.rad, -dt * 5, dt * 14);
      t.yaw += dt * (4 + t.spin * 0.32);
      if (t.out) {
        t.outT += dt;
        if (t.out === "fell") {
          t.vy -= 30 * dt;
          t.x += t.vx * dt;
          t.z += t.vz * dt;
          t.y += t.vy * dt;
        } else {
          t.vx *= 1 - dt * 3;
          t.vz *= 1 - dt * 3;
          t.x += t.vx * dt;
          t.z += t.vz * dt;
        }
        continue;
      }
      const g = this.h(r), sp = Math.hypot(t.vx, t.vz), gnd = t.y <= g + 0.02;
      if (gnd) {
        const a = 30 * slopeIn(this.A, r) * 0.5;
        t.vx += wx * dt;
        t.vz += wz * dt;
        t.vx -= ux * a * dt;
        t.vz -= uz * a * dt;
        const f = Math.exp(-(sp > 24 ? 1.1 : this.A.fr) * dt), w = 0.42 * t.spin / 100 * dt, c = Math.cos(w), s = Math.sin(w), vx = t.vx * f, vz = t.vz * f;
        t.vx = vx * c - vz * s;
        t.vz = vx * s + vz * c;
      }
      if (q.slash) {
        const m = Math.hypot(q.slash.x, q.slash.y);
        if (m > 1e-3) {
          const k = m * (t.color === RED ? 13 : 9.5) * (gnd ? 1 : 0.4), dx = q.slash.x / m, dz = -q.slash.y / m, al = t.vx * dx + t.vz * dz;
          t.vx += dx * k * cl((30 - al) / 12, 0, 1);
          t.vz += dz * k * cl((30 - al) / 12, 0, 1);
          if (!this.echo && !G) t.spin -= m * 0.4;
          this.emit("slash", t);
        }
      }
      if (q.tap && t.cd <= 0) {
        t.cd = 1.1;
        if (t.k === "p") {
          t.puff = 0.75;
          if (!this.echo) t.spin -= 3;
          this.emit("puff", t);
        } else if (gnd) {
          t.vy = 11.5;
          t.y += 0.05;
          if (!this.echo) t.spin -= 2;
          this.emit("hop", t);
        } else t.cd = 0;
      }
      t.x += t.vx * dt;
      t.z += t.vz * dt;
      t.vy -= 30 * dt;
      t.y += t.vy * dt;
      const r2 = Math.hypot(t.x, t.z), h = this.h(r2);
      if (t.y <= h) {
        if (t.vy < -7) this.emit("land", t);
        t.y = h;
        t.vy = 0;
      }
      if (!this.echo) t.spin -= dt * 0.9;
      if (sp > 1) {
        t.fx = t.vx / sp;
        t.fz = t.vz / sp;
      }
      if (r2 > R - t.rad * 0.6) {
        if (this.t > 1.4 && !(G && t.go > 0) && gapIn(this.A, Math.atan2(t.z, t.x))) {
          if (r2 > R + 2.2) {
            this.lose(t, "fell");
            continue;
          }
        } else if (r2 > R - t.rad * 0.6) {
          const nx = t.x / r2, nz = t.z / r2, vn = t.vx * nx + t.vz * nz, k = R - t.rad * 0.6;
          t.x = nx * k;
          t.z = nz * k;
          if (vn > 0) {
            t.vx -= nx * vn * 1.7;
            t.vz -= nz * vn * 1.7;
            if (vn > 5) {
              this.hurt(t, vn * 0.12, 1);
              this.emit("wall", { t, v: vn });
            }
          }
        }
      }
      for (const o of this.obs) {
        const dx = t.x - o.x, dz = t.z - o.z, d = Math.hypot(dx, dz) || 1e-4, m = o.r + t.rad * 0.85;
        if (d > m || t.y - this.h(Math.hypot(o.x, o.z)) > 2.4) continue;
        const nx = dx / d, nz = dz / d, vn = -(t.vx * nx + t.vz * nz);
        t.x = o.x + nx * m;
        t.z = o.z + nz * m;
        if (vn > 0) {
          const out = (o.k === 2 ? Math.max(this.A.haz === "flip" ? 25 : 19, vn * 1.15) : Math.max(9, vn * 0.95)) + vn;
          t.vx += nx * out;
          t.vz += nz * out;
          o.kick = 1;
          this.hurt(t, vn * (o.k === 1 ? 0.42 : o.k === 2 ? 0.1 : 0.2), 1);
          this.emit("obst", { t, o, v: vn });
        }
      }
      if (D.go && gnd && Z === "boil" && !this.echo && Math.hypot(t.x - D.x, t.z - D.z) < 5.2) {
        const d = Math.hypot(t.x - D.x, t.z - D.z) || 1;
        t.vx += (t.x - D.x) / d * 15;
        t.vz += (t.z - D.z) / d * 15;
        t.vy = 14;
        t.y += 0.05;
        this.hurt(t, 6, 1);
        this.emit("devil", t);
      }
      if (Z === "flip") for (const [px, pz, sd] of FLIP) {
        const a = (0.42 - D.on * 0.95) * 1, ex = Math.cos(a) * sd, ez = Math.sin(a), dx = t.x - px, dz = t.z - pz, u = cl(dx * ex + dz * ez, 0, FLIPL), nx0 = dx - ex * u, nz0 = dz - ez * u, d = Math.hypot(nx0, nz0) || 1e-4, m = t.rad * 0.85 + 0.7;
        if (d > m || t.y - g > 2) continue;
        const nx = nx0 / d, nz = nz0 / d;
        t.x = px + ex * u + nx * m;
        t.z = pz + ez * u + nz * m;
        const vn = t.vx * nx + t.vz * nz;
        if (vn < 0) {
          t.vx -= nx * vn * 1.5;
          t.vz -= nz * vn * 1.5;
        }
        const uk = T % 2.4;
        if (T > 3 && uk < 0.16 && nz < 0.2 && !(t.fl > T)) {
          t.fl = T + 0.5;
          const k = 16 + u * 2.1;
          t.vx = t.vx * 0.3 - sd * k * 0.25;
          t.vz = -k;
          this.hurt(t, 2, 1);
          this.emit("wall", { t, v: 22 });
        }
      }
      if (Z === "devil" && D.on > 0.9) {
        const dx = t.x - D.x, dz = t.z - D.z, d = Math.hypot(dx, dz);
        if (d < 2.6 && gnd && !this.echo) {
          const a = this.r() * PI2;
          t.vx = Math.cos(a) * 15;
          t.vz = Math.sin(a) * 15;
          t.vy = 13;
          t.y += 0.05;
          this.hurt(t, 5);
          this.emit("devil", t);
        } else if (d < 8 && gnd) {
          t.vx -= dx / d * 9 * dt;
          t.vz -= dz / d * 9 * dt;
        }
      }
      if (!this.echo) {
        for (const it of this.items) if (!it.got && Math.hypot(t.x - it.x, t.z - it.z) < t.rad + 1.2) {
          it.got = 1;
          t.color = it.color;
          t.colT = 8;
          this.emit("wear", t);
        }
      }
      if (t.spin <= 0) {
        t.spin = 0;
        this.lose(t, "spent");
      }
    }
    for (const it of this.items) it.t += dt;
    this.items = this.items.filter((i) => !i.got);
    for (let i = 0; i < this.tops.length; i++) for (let j = i + 1; j < this.tops.length; j++) this.meet(this.tops[i], this.tops[j]);
    if (this.over) this.over += dt;
    else if (!this.echo) {
      const live2 = this.tops.filter((t) => !t.out);
      if (live2.length <= 1) {
        this.over = 1e-3;
        this.winner = live2.length ? live2[0].i : this.tops.reduce((a, b) => b.outT < a.outT ? b : a).i;
        this.wins[this.winner]++;
        this.emit("round", this.winner);
      }
    }
  }
  hurt(t, d, obst) {
    if (this.echo) return;
    if (t.k === "g") d *= t.go > 0 ? 0.35 : 0.6;
    if (obst && t.hitT > 0) {
      d *= 1.7;
      this.emit("ouch", t);
    }
    t.spin -= d / Math.sqrt(mass(t));
  }
  lose(t, why) {
    if (t.out || this.echo) return;
    t.out = why;
    t.outT = 0;
    if (why === "fell") t.spin = 0;
    this.emit("out", t);
  }
  meet(a, b) {
    if (a.out || b.out) return;
    const dx = b.x - a.x, dy = (b.y - a.y) * 0.8, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-4, m = a.rad + b.rad;
    if (d > m) return;
    const h = Math.hypot(dx, dz) || 1e-4, nx = dx / h, nz = dz / h, ma = mass(a), mb = mass(b), T = ma + mb, pen = m - d;
    a.x -= nx * pen * mb / T;
    a.z -= nz * pen * mb / T;
    b.x += nx * pen * ma / T;
    b.z += nz * pen * ma / T;
    const sa = Math.max(0, a.vx * nx + a.vz * nz), sb = Math.max(0, -(b.vx * nx + b.vz * nz)), vn = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
    if (a.hit > 0 || vn <= 0 && !a.puff && !b.puff) return;
    a.hit = b.hit = 0.12;
    const pop = 8 + (a.puff > 0 || b.puff > 0 ? 9 : 0), j = 2.2 * Math.max(0, vn) + pop, s = (a.spin + b.spin) * 0.022;
    a.vx -= nx * j * mb / T;
    a.vz -= nz * j * mb / T;
    b.vx += nx * j * ma / T;
    b.vz += nz * j * ma / T;
    a.vx += nz * s;
    a.vz -= nx * s;
    b.vx -= nz * s;
    b.vz += nx * s;
    const st = (q) => q.vy < -5 ? 1.7 : 1, da = (0.6 + sb * 0.3 * st(b)) * mb / T * 2, db = (0.6 + sa * 0.3 * st(a)) * ma / T * 2;
    this.hurt(a, da);
    this.hurt(b, db);
    if (this.echo) {
    } else if (da > db) b.spin = Math.min(100, b.spin + da * 0.2);
    else a.spin = Math.min(100, a.spin + db * 0.2);
    a.hitT = b.hitT = 1.4;
    a.by = b.i;
    b.by = a.i;
    this.emit("clash", { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + 0.6, z: (a.z + b.z) / 2, v: vn, best: da > db ? b.i : a.i });
  }
};
var f1 = (v) => Math.round(v * 100) / 100;
function pack(B, full) {
  const o = { T: B.tops.map((t) => [f1(t.x), f1(t.y), f1(t.z), f1(t.vx), f1(t.vy), f1(t.vz), f1(t.spin), t.color, f1(t.colT), f1(Math.max(0, t.puff)), t.out === "fell" ? 1 : t.out ? 2 : 0, f1(t.outT || 0)]), D: [f1(B.devil.a), f1(B.t), f1(B.devil.on), f1(B.devil.x), f1(B.devil.z)], I: B.items.map((i) => [f1(i.x), f1(i.z), i.color, f1(i.t)]), v: B.over ? f1(B.over) : 0, w: B.winner, W: B.wins, r: B.round };
  if (full) o.O = B.obs.map((b) => [f1(b.x), f1(b.z), b.r, b.k, f1(b.s)]);
  o.e = B.ev.filter((e) => ["clash", "obst", "wall", "devil", "erupt", "wear", "drop", "out", "round", "hop", "puff", "land"].includes(e.t)).map(({ t, d }) => t === "clash" ? [t, f1(d.x), f1(d.y), f1(d.z), f1(d.v)] : t === "obst" ? [t, d.t.i, B.obs.indexOf(d.o), f1(d.v)] : t === "wall" ? [t, d.t.i, f1(d.v)] : t === "erupt" ? [t, f1(d.x), f1(d.z)] : typeof d === "number" ? [t, d] : [t, d.i]);
  return o;
}

// src/pad.html
var pad_default = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no"><title>Chongqing Roll controller</title><meta name="theme-color" content="#0b2126"><style>
*{box-sizing:border-box;margin:0;-webkit-tap-highlight-color:transparent}html,body{height:100%;overflow:hidden;background:#0b2126;color:#f6f8f4;font:700 18px/1.3 system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:none;overscroll-behavior:none}
button,input{font:inherit;color:inherit;border:0;background:none;border-radius:0}svg{width:30px;height:30px;display:block}.row{position:fixed;left:0;right:0;top:0;display:flex;gap:8px;padding:calc(10px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) 0 calc(12px + env(safe-area-inset-left));z-index:2}.row button{flex:1;height:58px;display:flex;align-items:center;justify-content:center;gap:10px;background:#17363c;border-bottom:4px solid #46646a}.row .on{border-color:#ffc62b;color:#ffc62b}
#pad{position:fixed;inset:0}#dot{position:fixed;width:86px;height:86px;margin:-43px 0 0 -43px;border-radius:50%;background:#ffc62b;opacity:0;transition:opacity .2s;pointer-events:none}#dot.on{opacity:.9;transition:none}#say{position:fixed;left:24px;right:24px;top:50%;transform:translateY(-50%);text-align:center;color:#b4c5c4;pointer-events:none}#say b{display:block;font-size:26px;color:#f6f8f4;margin-bottom:6px}
#join{position:fixed;inset:0;display:none;place-content:center;gap:16px;padding:24px;text-align:center;background:#0b2126;z-index:3}#join.on{display:grid}#join input{width:9ch;margin:0 auto;height:72px;text-align:center;font-size:40px;letter-spacing:.12em;text-transform:uppercase;background:#17363c;border-bottom:5px solid #ffc62b;user-select:text;-webkit-user-select:text;outline:none}#join button{height:60px;background:#ffc62b;color:#0b2126;font-size:22px;display:flex;align-items:center;justify-content:center;gap:10px;padding:0 28px}</style></head><body>
<div id="pad"></div><div id="dot"></div><div class="row"><button id="b"><svg viewBox="0 0 48 48"><path d="M30 8L14 24l16 16" fill="none" stroke="currentColor" stroke-width="7"/></svg>Back</button><button id="t" aria-pressed="false"><svg viewBox="0 0 48 48"><path d="M13 14l22-6 6 22-22 6zM6 34c2 5 6 8 11 9M42 14c-2-5-6-8-11-9" fill="none" stroke="currentColor" stroke-width="5"/></svg>Tilt</button><button id="z"><svg viewBox="0 0 48 48"><path d="M11 8h9v32h-9zM28 8h9v32h-9z" fill="currentColor"/></svg>Pause</button></div><div id="say" role="status"></div>
<form id="join"><label for="c">Type the four letters on the big screen</label><input id="c" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false"><button><svg viewBox="0 0 48 48"><path d="M12 6l28 18-28 18z" fill="currentColor"/></svg>Connect</button></form>
<script>
const $=i=>document.getElementById(i),say=(a,b)=>{$('say').innerHTML='';const e=document.createElement('b');e.textContent=a;$('say').append(e,b||'')};let ws,code=(new URLSearchParams(location.search).get('c')||'').toUpperCase(),ok=false,tries=0,tilt=false,zero=null,lock;
const send=m=>{if(ok&&ws&&ws.readyState===1)ws.send(JSON.stringify({t:'p',...m}))};
function open(){ok=false;say('Connecting');const w=ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');w.onopen=()=>w.send(JSON.stringify({t:'pad',c:code}));w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m.t==='padok'){ok=true;tries=0;$('join').className='';say('Swipe to roll','Tap to jump, or to press a button on the big screen')}else if(m.t==='padno'){w.onclose=null;w.close();ask(m.why==='full'?'Another phone is already the controller':'Those letters did not work. Check the big screen')}else if(m.t==='padend'){ok=false;say('The game has closed')}};w.onclose=()=>{if(ws!==w)return;ok=false;say('Connecting again');if(tries++<20)setTimeout(open,Math.min(4000,500*tries));else ask('The connection was lost')}}
function ask(t){$('join').className='on';if(t)$('join').querySelector('label').textContent=t;$('c').value='';$('c').focus()}$('join').onsubmit=e=>{e.preventDefault();code=$('c').value.trim().toUpperCase();if(code.length===4){tries=0;$('join').className='';wake();open()}};
const wake=()=>{try{navigator.wakeLock&&navigator.wakeLock.request('screen').then(l=>lock=l).catch(()=>{})}catch{}};document.addEventListener('visibilitychange',()=>{if(!document.hidden){wake();if(ws&&ws.readyState>1&&code)open()}});
let id=null,lx,ly,qx=0,qy=0,q=0;const U=()=>Math.min(innerWidth,innerHeight,520)*.34,flush=()=>{q=0;if(qx||qy){send({k:'m',x:+(qx/U()).toFixed(3),y:+(qy/U()).toFixed(3)});qx=qy=0}},dot=(x,y)=>{$('dot').style.left=x+'px';$('dot').style.top=y+'px'};
$('pad').addEventListener('pointerdown',e=>{if(id!==null){send({k:'u'});send({k:'d'});send({k:'u'});return}id=e.pointerId;lx=e.clientX;ly=e.clientY;try{$('pad').setPointerCapture(id)}catch{}dot(lx,ly);$('dot').className='on';send({k:'d'});if(!lock)wake()});
$('pad').addEventListener('pointermove',e=>{if(e.pointerId!==id)return;qx+=e.clientX-lx;qy+=e.clientY-ly;lx=e.clientX;ly=e.clientY;dot(lx,ly);if(!q)q=setTimeout(flush,22)});const up=e=>{if(e.pointerId!==id)return;id=null;clearTimeout(q);flush();send({k:'u'});$('dot').className='';if(navigator.vibrate)navigator.vibrate(8)};$('pad').addEventListener('pointerup',up);$('pad').addEventListener('pointercancel',up);
$('b').onclick=()=>send({k:'b'});$('z').onclick=()=>send({k:'z'});
// tilt: how far it leans from where it was held when tilt was turned on
let gx=0,sent=0;const lean=e=>{if(!tilt)return;const a=(screen.orientation&&screen.orientation.angle||window.orientation||0)%360,g=a===90?e.beta:a===270||a===-90?-e.beta:e.gamma;if(g==null)return;if(zero===null)zero=g;let v=(g-zero)/28;v=Math.abs(v)<.12?0:Math.max(-1,Math.min(1,v));gx+=(v-gx)*.5;const t=performance.now();if(t-sent>50){sent=t;send({k:'g',x:+gx.toFixed(2)})}};addEventListener('deviceorientation',lean);
$('t').onclick=async()=>{if(!tilt){try{if(window.DeviceOrientationEvent&&DeviceOrientationEvent.requestPermission&&await DeviceOrientationEvent.requestPermission()!=='granted'){say('Tilt is not allowed','Allow motion for this page, then try again');return}}catch{say('This phone has no tilt');return}}tilt=!tilt;zero=null;gx=0;$('t').className=tilt?'on':'';$('t').setAttribute('aria-pressed',tilt);if(!tilt)send({k:'g',x:0});else say('Lean the phone to steer','Swipe up to go, tap to jump')};
addEventListener('contextmenu',e=>e.preventDefault());code.length===4?open():ask();
</script></body></html>
`;

// server/server.src.js
var PORT = process.env.PORT || 3e3;
var MAX = 4;
var WAIT = +(process.env.LOBBY_SECONDS || 45);
var COURSES = 11;
var ROADS = 8;
var dir = path.dirname(fileURLToPath(import.meta.url));
var html = fs.readFileSync(path.join(dir, "index.html"));
var gz = zlib.gzipSync(html, { level: 6 });
var tag = '"' + crypto.createHash("sha1").update(html).digest("hex").slice(0, 16) + '"';
var server = http.createServer((q, r) => {
  const url = (q.url || "/").split("?")[0];
  if (url === "/health") {
    r.writeHead(200, { "content-type": "application/json" });
    r.end(JSON.stringify({ ok: true, players: wss.clients.size, lobbies: rooms.size }));
    return;
  }
  if (url === "/pad") {
    r.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-cache" });
    r.end(pad_default);
    return;
  }
  if (url === "/favicon.ico") {
    r.writeHead(204);
    r.end();
    return;
  }
  if (url !== "/" && url !== "/index.html") {
    r.writeHead(404);
    r.end("Not found");
    return;
  }
  if (q.headers["if-none-match"] === tag) {
    r.writeHead(304, { etag: tag });
    r.end();
    return;
  }
  const zip = /\bgzip\b/.test(q.headers["accept-encoding"] || ""), body = zip ? gz : html;
  r.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-length": body.length, "cache-control": "no-cache", etag: tag, vary: "accept-encoding", ...zip ? { "content-encoding": "gzip" } : {} });
  r.end(q.method === "HEAD" ? void 0 : body);
});
var wss = new WebSocketServer({ server, path: "/ws", maxPayload: 2048 });
var rooms = /* @__PURE__ */ new Set();
var send = (w, m) => {
  if (w.readyState === 1 && w.bufferedAmount < 2e5) w.send(typeof m === "string" ? m : JSON.stringify(m));
};
var all = (R2, m, but) => {
  const s = JSON.stringify(m);
  for (const p of R2.p) if (p && p !== but) send(p, s);
};
var live = (R2) => R2.p.filter(Boolean);
var num = (v) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) < 1e5;
var hat = (h) => Number.isInteger(h) && h >= 0 && h < 32 ? h : 0;
var HUES = 9;
var hue = (c) => Number.isInteger(c) && c >= 0 && c < HUES;
var paint = (R2, w, c) => {
  const used = live(R2).filter((p) => p !== w).map((p) => p.col);
  if (used.includes(c)) {
    if (hue(w.col) && !used.includes(w.col)) return;
    c = 0;
    while (used.includes(c)) c++;
  }
  w.col = c;
};
var bag = [];
var ARENAS2 = 5;
var deal = () => {
  if (!bag.length) {
    bag = Array.from({ length: ARENAS2 }, (_, i) => i);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = crypto.randomInt(0, i + 1);
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }
  return bag.pop();
};
var GRACE = +(process.env.GRACE_SECONDS || 90) * 1e3;
var okKey = (k) => typeof k === "string" && /^[0-9a-f]{16,64}$/.test(k);
function back(w, m) {
  if (!okKey(m.key)) {
    send(w, { t: "lost" });
    return;
  }
  for (const R2 of rooms) {
    const i = R2.p.findIndex((p) => p && p.key === m.key);
    if (i < 0) continue;
    if (R2.state !== "load" && R2.state !== "play") break;
    const o = R2.p[i];
    if (o === w) return;
    for (const k of ["key", "ch", "want", "hat", "fl", "col", "map", "vote", "at", "s"]) w[k] = o[k];
    w.gap = o.away ? (Date.now() - o.away) / 1e3 + 12 : 15;
    w.away = 0;
    w.ready = m.fresh ? false : o.ready;
    w.room = R2;
    o.room = null;
    R2.p[i] = w;
    try {
      o.terminate();
    } catch {
    }
    all(R2, { t: "here", i }, w);
    if (m.fresh) send(w, { ...R2.start, you: i, tie: 0 });
    else {
      R2.n = 0;
      send(w, { t: "back", done: R2.done, ...R2.B ? { cd: Math.max(0, R2.cd) } : {} });
    }
    return;
  }
  send(w, { t: "lost" });
}
function join(w, m) {
  leave(w);
  w.key = okKey(m.key) ? m.key : "";
  w.at = 0;
  w.s = null;
  w.gap = 0;
  w.ch = m.ch === "p" || m.ch === "g" ? m.ch : "c";
  w.want = hue(m.col) ? m.col : 0;
  w.hat = hat(m.hat);
  w.fl = hat(m.fl);
  const mode = m.mode === "bowl" ? "bowl" : "race", open = [...rooms].filter((R3) => R3.state === "wait" && live(R3).length < MAX);
  let R2 = open.find((R3) => R3.mode === mode) || open[0];
  if (!R2) {
    R2 = { mode, state: "wait", p: [], left: 0, made: Date.now() };
    rooms.add(R2);
  }
  let i = R2.p.findIndex((p) => !p);
  if (i < 0) i = R2.p.length;
  R2.p[i] = w;
  w.room = R2;
  w.vote = false;
  w.map = -1;
  w.col = -1;
  paint(R2, w, w.want);
  if (live(R2).length === 2) R2.left = WAIT;
  if (live(R2).length === MAX) R2.left = Math.min(R2.left, 3);
  tell(R2);
}
var need = (R2) => Math.floor(live(R2).length / 2) + 1;
function poll(R2) {
  if (R2.state !== "wait") return;
  const n = live(R2).length;
  if (n < 2) {
    R2.go = false;
    for (const p of live(R2)) p.vote = false;
  } else if (!R2.go && live(R2).filter((p) => p.vote).length >= need(R2)) {
    R2.go = true;
    R2.left = Math.min(R2.left, 3);
  }
}
function tell(R2) {
  poll(R2);
  for (const [i, p] of R2.p.entries()) if (p) send(p, { t: "lobby", mode: R2.mode, you: i, p: R2.p.map((q) => q ? q.ch : 0), left: live(R2).length > 1 ? Math.ceil(R2.left) : 0, max: MAX, c: R2.p.map((q) => q ? q.col : -1), h: R2.p.map((q) => q ? q.hat : 0), f: R2.p.map((q) => q ? q.fl : 0), v: R2.p.map((q) => q && q.vote ? 1 : 0), k: R2.p.map((q) => q ? q.map : -1), need: need(R2), go: R2.go || R2.left <= 3 ? 1 : 0 });
}
function leave(w) {
  const R2 = w.room;
  if (!R2) return;
  w.room = null;
  const i = R2.p.indexOf(w);
  if (i >= 0) R2.p[i] = null;
  if (!live(R2).length) {
    rooms.delete(R2);
    return;
  }
  if (R2.state === "wait") {
    if (live(R2).length < 2) R2.left = 0;
    tell(R2);
    return;
  }
  all(R2, { t: "gone", i });
  if (R2.state === "end") return;
  if (R2.B) {
    const t = R2.B.tops[i];
    if (t && !t.out) R2.B.lose(t, "spent");
  }
  if (R2.state === "load") ready(R2);
  else if (R2.mode === "race") raceOver(R2);
  if (live(R2).length < 2 && R2.state !== "end" && R2.mode === "bowl") end(R2, [live(R2)[0] ? R2.p.indexOf(live(R2)[0]) : 0]);
}
function start(R2) {
  R2.p = live(R2);
  R2.state = "load";
  R2.wait = 25;
  R2.done = [];
  R2.seed = crypto.randomInt(1, 1e6);
  const { pick, tied } = ballot(R2.p.map((p) => p.map), () => crypto.randomInt(0, 1e6) / 1e6), bowl = R2.mode === "bowl";
  R2.course = bowl || pick < 0 ? crypto.randomInt(0, COURSES) : pick;
  R2.arena = !bowl ? 0 : pick < 0 ? deal() : pick;
  R2.start = { t: "start", mode: R2.mode, p: R2.p.map((q) => q.ch), c: R2.p.map((q) => q.col), h: R2.p.map((q) => q.hat), f: R2.p.map((q) => q.fl), seed: R2.seed, course: R2.course, arena: R2.arena };
  R2.p.forEach((p, i) => {
    p.ready = false;
    send(p, { ...R2.start, you: i, tie: tied.length > 1 ? tied : 0 });
  });
}
var OPEN = [0, 17.355, 18.266, 21.078, 23.889];
function ready(R2) {
  if (R2.state !== "load" || !live(R2).every((p) => p.ready) && R2.wait > 0) return;
  R2.state = "play";
  R2.t = 0;
  R2.cd = R2.mode === "race" && R2.course === 7 ? OPEN[Math.max(1, live(R2).length)] : 3.6;
  R2.off = R2.cd - 0.6;
  if (R2.mode === "bowl") {
    R2.B = new Bowl(R2.p.map((p) => p ? p.ch : "c"), R2.seed, false, R2.arena);
    R2.in = R2.p.map(() => ({ x: 0, y: 0, tap: false }));
    R2.acc = 0;
    R2.n = 0;
    R2.p.forEach((p, i) => {
      if (!p) R2.B.lose(R2.B.tops[i], "spent");
    });
  }
  all(R2, { t: "go", cd: R2.cd });
}
function end(R2, order, times) {
  if (R2.state === "end") return;
  R2.state = "end";
  all(R2, { t: "end", order, times: times || null, wins: R2.B ? R2.B.wins : null });
  for (const p of live(R2)) p.room = null;
  rooms.delete(R2);
}
function raceOver(R2) {
  const a = live(R2).map((p) => R2.p.indexOf(p));
  if (!a.length) return;
  if (a.every((i) => R2.done.some((d) => d.i === i)) || R2.done.length && R2.t > R2.done[0].t + (R2.course < ROADS ? 40 : 20) || a.length < 2 && !R2.done.length) {
    const rest = a.filter((i) => !R2.done.some((d) => d.i === i)).sort((x, y) => (R2.p[y].at || 0) - (R2.p[x].at || 0));
    end(R2, [...R2.done.map((d) => d.i), ...rest], R2.p.map((_, i) => (R2.done.find((d) => d.i === i) || {}).t || 0));
  }
}
var hosts = /* @__PURE__ */ new Map();
var ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ";
var letters = () => {
  for (let k = 0; k < 50; k++) {
    let c = "";
    for (let i = 0; i < 4; i++) c += ABC[crypto.randomInt(0, ABC.length)];
    if (!hosts.has(c)) return c;
  }
  return "";
};
function padHost(w, m) {
  if (w.code) return;
  let c = typeof m.code === "string" && /^[A-Z]{4}$/.test(m.code) && !hosts.has(m.code) ? m.code : letters();
  if (!c) return;
  w.code = c;
  hosts.set(c, w);
  send(w, { t: "code", c });
}
function padJoin(w, m) {
  if (w.big || w.code) return;
  if ((w.tried = (w.tried || 0) + 1) > 8) {
    w.terminate();
    return;
  }
  const h = typeof m.c === "string" ? hosts.get(m.c) : null;
  if (!h) {
    send(w, { t: "padno", why: "code" });
    return;
  }
  if (h.pad && h.pad.readyState === 1 && h.pad.alive) {
    send(w, { t: "padno", why: "full" });
    return;
  }
  h.pad = w;
  w.big = h;
  send(w, { t: "padok" });
  send(h, { t: "pad", on: 1 });
}
function padGone(w) {
  if (w.code) {
    hosts.delete(w.code);
    if (w.pad) {
      send(w.pad, { t: "padend" });
      w.pad.big = null;
    }
  }
  if (w.big) {
    if (w.big.pad === w) {
      w.big.pad = null;
      send(w.big, { t: "pad", on: 0 });
    }
    w.big = null;
  }
}
var unit = (v) => num(v) ? Math.max(-3, Math.min(3, v)) : 0;
wss.on("connection", (w) => {
  w.alive = true;
  w.tok = 80;
  w.on("pong", () => {
    w.alive = true;
  });
  w.on("error", () => {
  });
  w.on("close", () => {
    padGone(w);
    const R2 = w.room;
    if (R2 && (R2.state === "load" || R2.state === "play") && w.key) {
      w.away = Date.now();
      all(R2, { t: "away", i: R2.p.indexOf(w) }, w);
    } else leave(w);
  });
  w.on("message", (data, bin) => {
    if (bin || (w.tok -= 1) < 0) return;
    let m;
    try {
      m = JSON.parse(data);
    } catch {
      return;
    }
    if (!m || typeof m !== "object") return;
    const R2 = w.room, i = R2 ? R2.p.indexOf(w) : -1;
    if (m.t === "p") {
      if (w.big && typeof m.k === "string" && m.k.length === 1) send(w.big, { t: "p", k: m.k, x: unit(m.x), y: unit(m.y) });
      return;
    }
    if (m.t === "host") {
      padHost(w, m);
      return;
    }
    if (m.t === "pad") {
      padJoin(w, m);
      return;
    }
    if (m.t === "join") join(w, m);
    else if (m.t === "back") {
      if (!R2) back(w, m);
    } else if (m.t === "leave") leave(w);
    else if (m.t === "ping") send(w, { t: "pong", k: num(m.k) ? m.k : 0 });
    else if (!R2 || i < 0) return;
    else if (m.t === "vote" && R2.state === "wait") {
      if (!R2.go) {
        w.vote = !!m.on;
        tell(R2);
      }
    } else if (m.t === "map" && R2.state === "wait") {
      const n = R2.mode === "bowl" ? ARENAS2 : COURSES;
      if (Number.isInteger(m.k) && m.k >= -1 && m.k < n) {
        w.map = m.k;
        tell(R2);
      }
    } else if (m.t === "col" && R2.state === "wait") {
      if (hue(m.col)) {
        paint(R2, w, m.col);
        tell(R2);
      }
    } else if (m.t === "hat" && R2.state === "wait") {
      w.hat = hat(m.h);
      w.fl = hat(m.f);
      tell(R2);
    } else if (m.t === "ready") {
      w.ready = true;
      if (R2.state === "play") {
        R2.n = 0;
        send(w, { t: "go", cd: R2.B ? Math.max(0, R2.cd) : Math.max(0.01, R2.cd - R2.t), at: R2.t - R2.off, s: w.s || (R2.B ? null : Array(21).fill(0)), done: R2.done });
      } else ready(R2);
    } else if (m.t === "s" && R2.mode === "race" && R2.state === "play") {
      if (!Array.isArray(m.s) || m.s.length !== 21 || !m.s.every(num)) return;
      w.at = m.s[18];
      w.s = m.s;
      all(R2, { t: "s", i, s: m.s }, w);
    } else if (m.t === "x" && R2.mode === "race" && R2.state === "play") {
      if (num(m.m)) all(R2, { t: "x", i, m: m.m | 0 }, w);
      else if (num(m.o)) all(R2, { t: "x", i, o: m.o | 0 }, w);
    } else if (m.t === "fin" && R2.mode === "race" && R2.state === "play") {
      if (R2.done.some((d) => d.i === i) || R2.t < 15) return;
      const T = Math.max(0, R2.t - R2.off), said = num(m.at) && w.gap ? Math.max(T - w.gap, Math.min(T, m.at)) : T;
      R2.done.push({ i, t: Math.round(Math.max(0, said) * 100) / 100 });
      R2.done.sort((a, b) => a.t - b.t);
      all(R2, { t: "fin", i, time: R2.done.find((d) => d.i === i).t, place: R2.done.findIndex((d) => d.i === i) + 1 });
      raceOver(R2);
    } else if (m.t === "i" && R2.B) {
      const q = R2.in[i];
      if (num(m.x) && num(m.y)) {
        q.x = Math.max(-3, Math.min(3, q.x + m.x));
        q.y = Math.max(-3, Math.min(3, q.y + m.y));
      }
      if (m.tap) q.tap = true;
    }
  });
});
var last = performance.now();
setInterval(() => {
  const now = performance.now(), dt = Math.min(0.1, (now - last) / 1e3);
  last = now;
  for (const w of wss.clients) w.tok = Math.min(80, w.tok + dt * 60);
  for (const R2 of rooms) {
    for (const p of live(R2)) if (p.away && Date.now() - p.away > GRACE) leave(p);
    if (!rooms.has(R2)) continue;
    if (R2.state === "wait") {
      if (live(R2).length > 1) {
        const a = Math.ceil(R2.left);
        R2.left -= dt;
        if (R2.left <= 0) start(R2);
        else if (Math.ceil(R2.left) !== a) tell(R2);
      }
    } else if (R2.state === "load") {
      R2.wait -= dt;
      if (R2.wait <= 0) ready(R2);
    } else if (R2.state === "play") {
      R2.t += dt;
      if (R2.mode === "race") {
        if (R2.done.length || R2.t > 900) R2.t > 900 ? end(R2, live(R2).map((p) => R2.p.indexOf(p)), []) : raceOver(R2);
        continue;
      }
      const B = R2.B;
      if (R2.cd > 0) R2.cd -= dt;
      R2.acc = Math.min(0.1, R2.acc + dt);
      while (R2.acc >= 1 / 120) {
        R2.acc -= 1 / 120;
        if (R2.cd > 0.6) continue;
        B.step(1 / 120, R2.in.map((q) => {
          const o = B.over ? {} : { slash: q.x || q.y ? { x: q.x, y: q.y } : null, tap: q.tap };
          q.x = q.y = 0;
          q.tap = false;
          return o;
        }));
      }
      if (B.over > 2.6) {
        if (B.wins.some((w) => w >= 2)) {
          const o = B.wins.map((w, i) => i).sort((a, b) => B.wins[b] - B.wins[a]);
          all(R2, { t: "b", ...pack(B), cd: 0 });
          end(R2, o);
          continue;
        }
        B.next();
        R2.p.forEach((p, i) => {
          if (!p) B.lose(B.tops[i], "spent");
        });
        B.ev.length = 0;
        R2.cd = 3;
        R2.n = 0;
      }
      if (R2.n++ % 2 === 0) {
        all(R2, { t: "b", ...pack(B, R2.n < 4 || R2.n % 60 === 1), cd: Math.max(0, Math.round(R2.cd * 100) / 100) });
        B.ev.length = 0;
      }
    }
  }
}, 1e3 / 60);
setInterval(() => {
  for (const w of wss.clients) {
    if (!w.alive) {
      w.terminate();
      continue;
    }
    w.alive = false;
    w.ping();
  }
}, 6e3);
server.listen(PORT, "0.0.0.0", () => console.log("Chongqing Roll is up on port " + PORT));
