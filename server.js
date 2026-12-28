// server/server.src.js
import http from "node:http";
import fs from "node:fs";
import zlib2 from "node:zlib";
import path2 from "node:path";
import crypto3 from "node:crypto";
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
var wise = (B2, t) => {
  let e = null, bd = 1e9;
  for (const q of B2.tops) if (q !== t && !q.out) {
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
  for (const k of B2.obs) {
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
    name: "Rooftops",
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
var heightIn = (A2, r) => A2.dep * Math.pow(Math.min(r, R + 3) / R, A2.pow);
var slopeIn = (A2, r) => r >= R + 3 ? 0 : A2.dep * A2.pow / R * Math.pow(r / R, A2.pow - 1);
var gapIn = (A2, a) => A2.gaps.some(([g, w]) => {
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
function pack(B2, full) {
  const o = { T: B2.tops.map((t) => [f1(t.x), f1(t.y), f1(t.z), f1(t.vx), f1(t.vy), f1(t.vz), f1(t.spin), t.color, f1(t.colT), f1(Math.max(0, t.puff)), t.out === "fell" ? 1 : t.out ? 2 : 0, f1(t.outT || 0)]), D: [f1(B2.devil.a), f1(B2.t), f1(B2.devil.on), f1(B2.devil.x), f1(B2.devil.z)], I: B2.items.map((i) => [f1(i.x), f1(i.z), i.color, f1(i.t)]), v: B2.over ? f1(B2.over) : 0, w: B2.winner, W: B2.wins, r: B2.round };
  if (full) o.O = B2.obs.map((b) => [f1(b.x), f1(b.z), b.r, b.k, f1(b.s)]);
  o.e = B2.ev.filter((e) => ["clash", "obst", "wall", "devil", "erupt", "wear", "drop", "out", "round", "hop", "puff", "land"].includes(e.t)).map(({ t, d }) => t === "clash" ? [t, f1(d.x), f1(d.y), f1(d.z), f1(d.v)] : t === "obst" ? [t, d.t.i, B2.obs.indexOf(d.o), f1(d.v)] : t === "wall" ? [t, d.t.i, f1(d.v)] : t === "erupt" ? [t, f1(d.x), f1(d.z)] : typeof d === "number" ? [t, d] : [t, d.i]);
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

// server/api.js
import crypto2 from "node:crypto";

// server/store.js
var TOKEN = process.env.GITHUB_TOKEN || "";
var REPO = process.env.GITHUB_REPO || "jcoulsling/rolling";
var API = process.env.GITHUB_API || "https://api.github.com";
var BRANCH = "data";
var FILE = "data.json";
var ready = () => state.ok;
var canReport = () => !!TOKEN;
var state = { ok: false, sha: null, dirty: false, busy: false };
var data = { day: {}, lv: {}, tracks: [] };
var call = async (path3, o = {}) => {
  const r = await fetch(`${API}/repos/${REPO}${path3}`, { ...o, headers: { authorization: "Bearer " + TOKEN, accept: "application/vnd.github+json", "user-agent": "chongqing-roll", ...o.body ? { "content-type": "application/json" } : {} }, signal: AbortSignal.timeout(15e3) });
  return r;
};
async function read() {
  const r = await call(`/contents/${FILE}?ref=${BRANCH}`, {});
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("GitHub " + r.status);
  const j = await r.json();
  state.sha = j.sha;
  return JSON.parse(Buffer.from(j.content, "base64").toString("utf8"));
}
async function open() {
  if (!TOKEN) return;
  for (let k = 0; k < 6 && !state.ok; k++) try {
    let d = await read();
    if (!d) {
      const b = await call(`/git/ref/heads/${BRANCH}`);
      if (b.status === 404) {
        const t = await (await call("/git/trees", { method: "POST", body: JSON.stringify({ tree: [{ path: FILE, mode: "100644", type: "blob", content: JSON.stringify(data) }] }) })).json(), c = await (await call("/git/commits", { method: "POST", body: JSON.stringify({ message: "Boards and shared tracks", tree: t.sha, parents: [] }) })).json(), q = await call("/git/refs", { method: "POST", body: JSON.stringify({ ref: "refs/heads/" + BRANCH, sha: c.sha }) });
        if (!q.ok) throw new Error("GitHub " + q.status);
      } else if (!b.ok) throw new Error("GitHub " + b.status);
      else state.sha = void 0;
      d = await read();
    }
    if (d && typeof d === "object") {
      if (d.day) data.day = d.day;
      if (d.lv) data.lv = d.lv;
      if (Array.isArray(d.tracks)) data.tracks = d.tracks;
    }
    state.ok = true;
    console.log("boards are open");
  } catch (e) {
    console.log("boards: " + e.message);
    await new Promise((r) => setTimeout(r, 4e3 * (k + 1)));
  }
}
async function getFile(p) {
  const r = await call(`/contents/${p}?ref=${BRANCH}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("GitHub " + r.status);
  const j = await r.json();
  return { sha: j.sha, buf: Buffer.from(j.content, "base64") };
}
async function putFile(p, buf, sha) {
  const r = await call(`/contents/${p}`, { method: "PUT", body: JSON.stringify({ message: "Save", branch: BRANCH, content: buf.toString("base64"), ...sha ? { sha } : {} }) });
  if (!r.ok) throw new Error("GitHub " + r.status);
  return (await r.json()).content.sha;
}
var touch = () => {
  state.dirty = true;
};
async function flush() {
  if (!state.ok || !state.dirty || state.busy) return;
  state.busy = true;
  state.dirty = false;
  try {
    const body2 = { message: "Boards", branch: BRANCH, content: Buffer.from(JSON.stringify(data)).toString("base64"), ...state.sha ? { sha: state.sha } : {} };
    let r = await call(`/contents/${FILE}`, { method: "PUT", body: JSON.stringify(body2) });
    if (r.status === 409 || r.status === 422) {
      await read();
      if (state.sha) body2.sha = state.sha;
      r = await call(`/contents/${FILE}`, { method: "PUT", body: JSON.stringify(body2) });
    }
    if (!r.ok) throw new Error("GitHub " + r.status);
    state.sha = (await r.json()).content.sha;
  } catch (e) {
    state.dirty = true;
    console.log("boards: " + e.message);
  }
  state.busy = false;
}
async function issue(title, body2) {
  if (!TOKEN) return false;
  try {
    const r = await call("/issues", { method: "POST", body: JSON.stringify({ title, body: body2, labels: ["from a player"] }) });
    return r.ok;
  } catch {
    return false;
  }
}

// server/accounts.js
import crypto from "node:crypto";
import zlib from "node:zlib";
import { promisify } from "node:util";
var scrypt = promisify(crypto.scrypt);
var SECRET = process.env.ACCOUNT_KEY || "";
var KEY = SECRET.length >= 16 ? crypto.createHash("sha256").update("cr-enc" + SECRET).digest() : null;
var ready2 = () => !!KEY && ready();
var mac = (s) => crypto.createHmac("sha256", KEY).update(s).digest("hex");
var RUDE = /fuck|shit|cunt|bitch|nigg|fag|rape|nazi|hitler|dick|porn|slut|whore|penis|vagina|cock|pussy/i;
var nameOk = (u) => typeof u === "string" && /^[A-Za-z0-9_]{3,16}$/.test(u);
var passOk = (p) => typeof p === "string" && p.length >= 8 && p.length <= 72;
var path = (u) => `u/${mac("file:" + u.toLowerCase()).slice(0, 40)}.bin`;
var seal = (o) => {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", KEY, iv), body2 = Buffer.concat([c.update(zlib.gzipSync(JSON.stringify(o))), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body2]);
};
var unseal = (b) => {
  const d = crypto.createDecipheriv("aes-256-gcm", KEY, b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(b.subarray(28)), d.final()])));
};
var cache = /* @__PURE__ */ new Map();
var queue = /* @__PURE__ */ new Map();
function inTurn(u, f) {
  const k = u.toLowerCase(), p = (queue.get(k) || Promise.resolve()).catch(() => {
  }).then(f);
  queue.set(k, p);
  p.finally(() => {
    if (queue.get(k) === p) queue.delete(k);
  }).catch(() => {
  });
  return p;
}
async function read2(u) {
  const k = u.toLowerCase();
  if (cache.has(k)) return cache.get(k);
  const f = await getFile(path(u));
  if (!f) return null;
  const e = { rec: unseal(f.buf), sha: f.sha };
  keep(k, e);
  return e;
}
function keep(k, e) {
  cache.delete(k);
  cache.set(k, e);
  if (cache.size > 200) cache.delete(cache.keys().next().value);
}
async function write(rec, sha) {
  const buf = seal(rec);
  if (buf.length > 7e5) throw Object.assign(new Error("big"), { big: true });
  try {
    keep(rec.u.toLowerCase(), { rec, sha: await putFile(path(rec.u), buf, sha) });
  } catch (e) {
    cache.delete(rec.u.toLowerCase());
    throw e;
  }
}
var token = (rec) => Buffer.from(rec.u).toString("base64url") + "." + mac("token:" + rec.u.toLowerCase() + ":" + rec.salt);
var hash = async (p, salt) => (await scrypt(p, salt, 32)).toString("hex");
function join(u, p) {
  if (!nameOk(u) || RUDE.test(u.replace(/_/g, ""))) return Promise.resolve({ c: 400, no: "name" });
  if (!passOk(p)) return Promise.resolve({ c: 400, no: "pass" });
  return inTurn(u, async () => {
    if (await read2(u)) return { c: 409, no: "taken" };
    const salt = crypto.randomBytes(16).toString("hex"), rec = { u, salt, hash: await hash(p, salt), rev: 0, keys: null };
    await write(rec);
    return { c: 200, name: u, token: token(rec), rev: 0 };
  });
}
async function login(u, p) {
  if (!nameOk(u) || !passOk(p)) return { c: 401, no: "wrong" };
  const e = await read2(u), salt = e ? e.rec.salt : "none", h = await hash(p, salt);
  if (!e || !crypto.timingSafeEqual(Buffer.from(h, "hex"), Buffer.from(e.rec.hash, "hex"))) return { c: 401, no: "wrong" };
  return { c: 200, name: e.rec.u, token: token(e.rec), rev: e.rec.rev, keys: e.rec.keys };
}
async function auth(q) {
  if (!ready2()) return null;
  const t = String(q.headers.authorization || "").replace(/^Bearer /, ""), [n, sig] = t.split(".");
  if (!n || !sig) return null;
  const u = Buffer.from(n, "base64url").toString();
  if (!nameOk(u)) return null;
  const e = await read2(u);
  if (!e) return null;
  const want = token(e.rec).split(".")[1];
  return sig.length === want.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want)) ? { u: e.rec.u, id: "u" + mac("board:" + u.toLowerCase()).slice(0, 12) } : null;
}
var load = async (u) => {
  const e = await read2(u);
  return { rev: e.rec.rev, keys: e.rec.keys };
};
function save(u, rev, keys) {
  return inTurn(u, async () => {
    const e = await read2(u);
    if (rev !== e.rec.rev) return { c: 409, rev: e.rec.rev };
    try {
      await write({ ...e.rec, rev: rev + 1, keys }, e.sha);
    } catch (x) {
      if (x.big) return { c: 413 };
      throw x;
    }
    return { c: 200, rev: rev + 1 };
  });
}

// src/names.js
var A = ["Spicy", "Sleepy", "Lucky", "Tiny", "Brave", "Dizzy", "Foggy", "Golden", "Jolly", "Speedy", "Bouncy", "Rusty", "Salty", "Sunny", "Wobbly", "Mighty", "Quiet", "Sneaky", "Fuzzy", "Royal", "Neon", "Crunchy", "Gentle", "Curly"];
var B = ["Lantern", "Dumpling", "Noodle", "Gecko", "Puffer", "Chilli", "Teapot", "Pagoda", "Pigeon", "Marble", "Rooftop", "Tram", "Moose", "Raven", "Salmon", "Nugget", "Umbrella", "Balloon", "Skater", "Panda", "Crane", "Ferry", "Drum", "Mango"];
var NAMES = A.length * B.length;

// src/track-code.js
var LOOKS = [["mist", "Rooftops"], ["gold", "Old town"], ["green", "Monorail"], ["dusk", "Red tiles"], ["dawn", "Hill stairs"], ["neon", "Highway"]];
var LIGHTS = [["mist", "Day"], ["dawn", "Morning"], ["dusk", "Sunset"], ["neon", "Neon night"], ["gold", "Lantern night"], ["dust", "Hot haze"]];
var THINGS = [{ k: "chil", n: "Chillies", ic: "chil" }, { k: "lan", n: "Lantern", ic: "lan" }, { k: "boost", n: "Boost", ic: "bolt", len: 22 }, { k: "pad", n: "Jump pad", ic: "pad", len: 56 }, { k: "gap", n: "Gap", ic: "gap", len: 40 }, { k: "loop", n: "Loop", ic: "loop", len: 60 }, { k: "swing", n: "Swing", ic: "tongue", len: 72 }, { k: "crate", n: "Crate", ic: "crate" }, { k: "spin", n: "Spinner", ic: "again" }, { k: "wall", n: "Brick wall", ic: "wall", len: 34 }, { k: "cp", n: "Checkpoint", ic: "flag" }];
var MAXLEN = 2600;
var D2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
var R1 = (v) => Math.round(v * 10) / 10;
function space(p, d = 4) {
  if (p.length < 2) return p;
  const o = [p[0]];
  let need2 = d;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], l = D2(a, b);
    let u = 0;
    while (l - u >= need2) {
      u += need2;
      need2 = d;
      const f = u / l;
      o.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]);
    }
    need2 -= l - u;
  }
  if (D2(o[o.length - 1], p[p.length - 1]) > d * 0.5) o.push(p[p.length - 1]);
  return o.map((q) => q.map(R1));
}
var span = (p) => {
  let l = 0;
  for (let i = 1; i < p.length; i++) l += D2(p[i], p[i - 1]);
  return l;
};
var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
var dec = (s) => {
  const o = [];
  for (let i = 0; i < s.length; i += 4) {
    const c = [0, 1, 2, 3].map((k) => B64.indexOf(s[i + k] || "A"));
    if (c.some((v2) => v2 < 0)) throw 0;
    const v = c[0] << 18 | c[1] << 12 | c[2] << 6 | c[3];
    o.push(v >> 16);
    if (i + 2 < s.length) o.push(v >> 8 & 255);
    if (i + 3 < s.length) o.push(v & 255);
  }
  return o;
};
function unpack(s) {
  try {
    if (s.length > 9e3) return null;
    const b = dec(s);
    if (b[0] !== 1) return null;
    const look = LOOKS[b[1]], light = LIGHTS[b[2]], n = b[4] << 8 | b[5];
    if (!look || !light || b[3] > 2 || n < 2 || n > 420 || b.length < 7 + n * 3) return null;
    const p = [];
    let x = 0, z = 0, y = 100, k = 6;
    for (let i = 0; i < n; i++, k += 3) {
      x += (b[k] - 128) / 2;
      z += (b[k + 1] - 128) / 2;
      y += (b[k + 2] - 128) / 8;
      p.push([x, z, y]);
    }
    const m = b[k++], o = [];
    if (b.length < k + m * 4) return null;
    for (let i = 0; i < m; i++, k += 4) if (THINGS[b[k]]) o.push([THINGS[b[k]].k, (b[k + 1] << 8 | b[k + 2]) * 2, (b[k + 3] - 128) / 20]);
    const q = space(p);
    if (span(q) > MAXLEN + 60) return null;
    return { n: new TextDecoder().decode(new Uint8Array(b.slice(k, k + 72))).slice(0, 24) || "Track", look: look[0], light: light[0], tr: b[3], p: q, o };
  } catch {
    return null;
  }
}

// server/check.js
var check = (s) => {
  if (typeof s !== "string" || s.length > 4e3) return false;
  const t = unpack(s);
  return !!t && t.n === "Track" && t.p.length > 20;
};

// server/api.js
var int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
var TOP = 50;
var near = (d) => {
  const t = Date.parse(d + "T12:00:00Z");
  return /^\d{4}-\d\d-\d\d$/.test(d) && Math.abs(t - Date.now()) < 36 * 36e5;
};
var hits = /* @__PURE__ */ new Map();
setInterval(() => hits.clear(), 6e5).unref();
var many = (ip, k, n) => {
  const q = ip + k, c = (hits.get(q) || 0) + 1;
  hits.set(q, c);
  return c > n;
};
var LEVELS = [
  /* the shortest time anybody could need, in seconds, for each level */
  20,
  25,
  30,
  30,
  30,
  35,
  40,
  40
];
var who = (id) => crypto2.createHash("sha1").update("cr" + id).digest("hex").slice(0, 12);
var okId = (id) => typeof id === "string" && /^[0-9a-f]{24,40}$/.test(id);
function put(board, e) {
  const o = board.findIndex((q) => q.w === e.w);
  if (o >= 0) {
    if (board[o].t <= e.t) {
      board[o].n = e.n;
      return;
    }
    board.splice(o, 1);
  }
  board.push(e);
  board.sort((a, b) => a.t - b.t);
  board.length = Math.min(board.length, TOP);
}
var view = (L, me) => ({ top: (L || []).slice(0, 20).map((q) => ({ n: q.n, t: q.t, ...q.u ? { u: q.u } : {}, ...q.w === me ? { me: 1 } : {} })), at: me ? (L || []).findIndex((q) => q.w === me) + 1 : 0 });
var body = (q, max = 12e3) => new Promise((ok, no) => {
  let s = "";
  q.on("data", (c) => {
    s += c;
    if (s.length > max) {
      no(new Error("big"));
      q.destroy();
    }
  });
  q.on("end", () => {
    try {
      ok(JSON.parse(s));
    } catch (e) {
      no(e);
    }
  });
  q.on("error", no);
});
async function api(q, r, url, ip) {
  const send2 = (c, o) => {
    r.writeHead(c, { "content-type": "application/json", "cache-control": "no-store" });
    r.end(JSON.stringify(o));
  }, u = new URL(url, "http://x"), P = u.pathname, me = okId(u.searchParams.get("id")) ? who(u.searchParams.get("id")) : "";
  try {
    if (P === "/api/what") {
      send2(200, { boards: ready(), reports: canReport(), accounts: ready2() });
      return;
    }
    if (many(ip, "all", 400)) {
      send2(429, { no: "slow down" });
      return;
    }
    if (q.method === "POST" && P === "/api/report") {
      if (!canReport()) {
        send2(503, { no: "off" });
        return;
      }
      if (many(ip, "rep", 4)) {
        send2(429, { no: "many" });
        return;
      }
      const m = await body(q), cut = (v, n) => String(v ?? "").slice(0, n).replace(/@/g, "(at)").replace(/`/g, "'"), text = cut(m.text, 1500).trim();
      if (text.length < 3) {
        send2(400, { no: "empty" });
        return;
      }
      const ok = await issue("Player: " + text.replace(/\s+/g, " ").slice(0, 70), text.split("\n").map((l) => "> " + l).join("\n") + "\n\n```\n" + cut(m.about, 2500) + "\n```");
      send2(ok ? 200 : 502, { ok });
      return;
    }
    if (!ready()) {
      send2(503, { no: "off" });
      return;
    }
    if (q.method === "POST" && (P === "/api/join" || P === "/api/login")) {
      if (!ready2()) {
        send2(503, { no: "off" });
        return;
      }
      const making = P === "/api/join";
      if (many(ip, making ? "join" : "login", making ? 6 : 15)) {
        send2(429, { no: "many" });
        return;
      }
      const m = await body(q);
      if (!making && many(String(m.u).toLowerCase(), "name", 12)) {
        send2(429, { no: "many" });
        return;
      }
      try {
        const { c, ...o } = await (making ? join : login)(m.u, m.p);
        send2(c, o);
      } catch {
        send2(502, { no: "store" });
      }
      return;
    }
    if (P === "/api/save") {
      const who_ = await auth(q);
      if (!who_) {
        send2(401, { no: "out" });
        return;
      }
      try {
        if (q.method === "GET") {
          send2(200, await load(who_.u));
          return;
        }
        if (q.method !== "PUT") {
          send2(405, {});
          return;
        }
        if (many(who_.id, "save", 40)) {
          send2(429, {});
          return;
        }
        const m = await body(q, 3e6);
        if (!int(m.rev, 0, 1e9) || !m.keys || typeof m.keys !== "object" || !Object.entries(m.keys).every(([k, v]) => /^chongqing-roll[\w-]{0,60}$/.test(k) && typeof v === "string")) {
          send2(400, {});
          return;
        }
        const { c, ...o } = await save(who_.u, m.rev, m.keys);
        send2(c, o);
      } catch {
        send2(502, { no: "store" });
      }
      return;
    }
    if (q.method === "GET" && P === "/api/board") {
      const k = u.searchParams.get("k") || "", c = u.searchParams.get("c");
      if (!["c", "p", "g", "f", "h", "w"].includes(c)) {
        send2(400, {});
        return;
      }
      const mine = (await auth(q).catch(() => null))?.id || me;
      if (near(k)) send2(200, view((data.day[k] || {})[c], mine));
      else if (int(+k, 0, LEVELS.length - 1)) send2(200, view((data.lv[k] || {})[c], mine));
      else send2(400, {});
      return;
    }
    if (q.method === "POST" && P === "/api/time") {
      if (many(ip, "time", 90)) {
        send2(429, {});
        return;
      }
      const m = await body(q);
      if (!okId(m.id) || !int(m.n, 0, NAMES - 1) || !["c", "p", "g", "f", "h", "w"].includes(m.c) || typeof m.t !== "number" || !(m.t > 0 && m.t < 3600)) {
        send2(400, {});
        return;
      }
      const acc = await auth(q).catch(() => null), e = { w: acc ? acc.id : who(m.id), n: m.n, t: Math.round(m.t * 100) / 100, ...acc ? { u: acc.u } : {} };
      let L;
      if (typeof m.k === "string" && near(m.k)) {
        if (m.t < 12) {
          send2(400, {});
          return;
        }
        L = (data.day[m.k] ||= {})[m.c] ||= [];
        for (const d of Object.keys(data.day)) if (Date.parse(d) < Date.now() - 8 * 864e5) delete data.day[d];
      } else if (int(m.k, 0, LEVELS.length - 1)) {
        if (m.t < LEVELS[m.k]) {
          send2(400, {});
          return;
        }
        L = (data.lv[m.k] ||= {})[m.c] ||= [];
      } else {
        send2(400, {});
        return;
      }
      if (acc) {
        const g = L.findIndex((x) => x.w === who(m.id));
        if (g >= 0) {
          if (L[g].t < e.t) e.t = L[g].t;
          L.splice(g, 1);
        }
      }
      put(L, e);
      touch();
      send2(200, view(L, e.w));
      return;
    }
    if (q.method === "GET" && P === "/api/tracks") {
      const by = u.searchParams.get("by") === "new" ? "new" : "liked", L = data.tracks.filter((t) => (t.bad || []).length < 3);
      const o = by === "new" ? [...L].reverse() : [...L].sort((a, b) => (b.like || []).length - (a.like || []).length || b.at - a.at), p = Math.max(0, Math.min(40, +u.searchParams.get("p") | 0));
      send2(200, { more: o.length > (p + 1) * 12, list: o.slice(p * 12, p * 12 + 12).map((t) => ({ i: t.i, n: t.n, d: t.d, likes: (t.like || []).length, liked: !!me && (t.like || []).includes(me), mine: t.w === me, best: t.best || null })) });
      return;
    }
    if (q.method === "POST" && P === "/api/track") {
      if (many(ip, "track", 12)) {
        send2(429, { no: "many" });
        return;
      }
      const m = await body(q);
      if (!okId(m.id) || !int(m.n, 0, NAMES - 1) || !check(m.d)) {
        send2(400, { no: "track" });
        return;
      }
      const w = who(m.id), T = data.tracks;
      if (T.some((t) => t.d === m.d)) {
        send2(200, { ok: 1, same: 1 });
        return;
      }
      if (T.filter((t) => t.w === w).length >= 20) {
        send2(400, { no: "full" });
        return;
      }
      T.push({ i: crypto2.randomBytes(5).toString("hex"), n: m.n, d: m.d, w, at: Date.now() });
      if (T.length > 400) {
        let k = 0;
        T.forEach((t, i) => {
          if ((t.like || []).length < (T[k].like || []).length) k = i;
        });
        T.splice(k, 1);
      }
      touch();
      send2(200, { ok: 1 });
      return;
    }
    const X = q.method === "POST" && /^\/api\/track\/([0-9a-f]{10})\/(like|bad|gone|time)$/.exec(P);
    if (X) {
      if (many(ip, "vote", 80)) {
        send2(429, {});
        return;
      }
      const m = await body(q), t = data.tracks.find((t2) => t2.i === X[1]);
      if (!okId(m.id) || !t) {
        send2(404, {});
        return;
      }
      const w = who(m.id);
      if (X[2] === "gone") {
        if (t.w === w) data.tracks.splice(data.tracks.indexOf(t), 1);
      } else if (X[2] === "time") {
        if (int(m.n, 0, NAMES - 1) && typeof m.t === "number" && m.t > 3 && m.t < 3600 && (!t.best || m.t < t.best.t)) t.best = { n: m.n, t: Math.round(m.t * 100) / 100 };
      } else {
        const L = t[X[2]] ||= [], k = L.indexOf(w);
        if (k < 0) L.push(w);
        else if (X[2] === "like") L.splice(k, 1);
        if (L.length > 500) L.length = 500;
      }
      touch();
      send2(200, { ok: 1, likes: (t.like || []).length });
      return;
    }
    send2(404, {});
  } catch {
    try {
      send2(400, {});
    } catch {
    }
  }
}

// server/server.src.js
var PORT = process.env.PORT || 3e3;
var MAX = 4;
var WAIT = +(process.env.LOBBY_SECONDS || 45);
var COURSES = 19;
var ROADS = 8;
var dir = path2.dirname(fileURLToPath(import.meta.url));
var html = fs.readFileSync(path2.join(dir, "index.html"), "utf8");
var KIND = { js: "text/javascript", json: "application/json", webp: "image/webp", jpg: "image/jpeg", png: "image/png", mp3: "audio/mpeg", webmanifest: "application/manifest+json" };
var files = /* @__PURE__ */ new Map();
var offer = (url, f, keep2) => {
  try {
    const zip = f.endsWith(".gz"), u = zip ? url.slice(0, -3) : url;
    files.set(u, { f, zip, keep: keep2, type: KIND[u.split(".").pop()] || "application/octet-stream", size: fs.statSync(f).size });
  } catch {
  }
};
try {
  for (const f of fs.readdirSync(path2.join(dir, "a"))) offer("/a/" + f, path2.join(dir, "a", f), true);
} catch {
}
for (const f of ["sw.js", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-mask.png", "share.png"]) offer("/" + f, path2.join(dir, f), false);
var pages = /* @__PURE__ */ new Map();
var pageFor = (q) => {
  const host = String(q.headers["x-forwarded-host"] || q.headers.host || ""), o = /^[a-z0-9.-]+(:\d+)?$/i.test(host) ? (q.headers["x-forwarded-proto"] === "https" ? "https" : "http") + "://" + host : "";
  let p = pages.get(o);
  if (!p) {
    const b = Buffer.from(html.replaceAll("__ORIGIN__", o));
    p = { b, gz: zlib2.gzipSync(b, { level: 6 }), tag: '"' + crypto3.createHash("sha1").update(b).digest("hex").slice(0, 16) + '"' };
    if (pages.size > 8) pages.clear();
    pages.set(o, p);
  }
  return p;
};
var server = http.createServer((q, r) => {
  const url = (q.url || "/").split("?")[0];
  if (url === "/health") {
    r.writeHead(200, { "content-type": "application/json" });
    r.end(JSON.stringify({ ok: true, players: wss.clients.size, lobbies: rooms.size, boards: ready() }));
    return;
  }
  if (url.startsWith("/api/")) {
    api(q, r, q.url, String(q.headers["x-forwarded-for"] || q.socket.remoteAddress || "").split(",")[0].trim());
    return;
  }
  const F = files.get(url);
  if (F) {
    if (q.method !== "GET" && q.method !== "HEAD") {
      r.writeHead(405);
      r.end();
      return;
    }
    r.writeHead(200, { "content-type": F.type, "content-length": F.size, "cache-control": F.keep ? "public, max-age=31536000, immutable" : "no-cache", "x-content-type-options": "nosniff", ...F.zip ? { "content-encoding": "gzip" } : {} });
    if (q.method === "HEAD") r.end();
    else fs.createReadStream(F.f).on("error", () => r.destroy()).pipe(r);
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
  const G = pageFor(q);
  if (q.headers["if-none-match"] === G.tag) {
    r.writeHead(304, { etag: G.tag });
    r.end();
    return;
  }
  const zip = /\bgzip\b/.test(q.headers["accept-encoding"] || ""), body2 = zip ? G.gz : G.b;
  r.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-length": body2.length, "cache-control": "no-cache", etag: G.tag, vary: "accept-encoding", ...zip ? { "content-encoding": "gzip" } : {} });
  r.end(q.method === "HEAD" ? void 0 : body2);
});
open().catch(() => {
});
setInterval(flush, 45e3);
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => {
  flush().finally(() => process.exit(0));
  setTimeout(() => process.exit(0), 8e3).unref();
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
var MODES = ["race", "bowl", "ko", "chili", "glide", "team"];
var STAGES = [11, 11, 12, 12, 12, 12, 8, 10, 8, 8, 1];
var racy = (R2) => R2.mode !== "bowl";
var counted = (R2) => R2.mode === "chili" || R2.mode === "glide";
var hat = (h) => Number.isInteger(h) && h >= 0 && h < 1e3 ? h : 0;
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
      const j = crypto3.randomInt(0, i + 1);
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
function join2(w, m) {
  leave(w);
  w.key = okKey(m.key) ? m.key : "";
  w.at = 0;
  w.s = null;
  w.gap = 0;
  w.ch = ["p", "g", "f", "h", "w"].includes(m.ch) ? m.ch : "c";
  w.want = hue(m.col) ? m.col : 0;
  w.hat = hat(m.hat);
  w.fl = hat(m.fl);
  const mode = MODES.includes(m.mode) ? m.mode : "race", open2 = [...rooms].filter((R3) => R3.state === "wait" && live(R3).length < MAX);
  let R2 = open2.find((R3) => R3.mode === mode) || (mode === "race" || mode === "bowl" ? open2.find((R3) => R3.mode === "race" || R3.mode === "bowl") : void 0);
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
  if (R2.state === "load") ready3(R2);
  else if (R2.mode === "race" || R2.mode === "ko") raceOver(R2);
  if (live(R2).length < 2 && R2.state !== "end" && (R2.mode === "bowl" || counted(R2) || R2.mode === "team")) end(R2, [live(R2)[0] ? R2.p.indexOf(live(R2)[0]) : 0]);
}
function start(R2) {
  R2.p = live(R2);
  R2.state = "load";
  R2.wait = 25;
  R2.done = [];
  R2.seed = crypto3.randomInt(1, 1e6);
  R2.round = 0;
  R2.n0 = R2.p.length;
  R2.sc = R2.p.map(() => 0);
  R2.ok = [];
  R2.out = [];
  R2.gate = [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()];
  R2.clear = 0;
  const { pick, tied } = ballot(R2.p.map((p) => p.map), () => crypto3.randomInt(0, 1e6) / 1e6), bowl = R2.mode === "bowl", team = R2.mode === "team";
  R2.course = bowl || team || pick < 0 ? crypto3.randomInt(0, COURSES) : pick;
  if (R2.mode === "ko" && R2.course === 7) R2.course = 8;
  R2.arena = !bowl ? 0 : pick < 0 ? deal() : pick;
  R2.place = team ? pick < 0 ? crypto3.randomInt(0, 10) : pick : 0;
  R2.start = { t: "start", mode: R2.mode, p: R2.p.map((q) => q.ch), c: R2.p.map((q) => q.col), h: R2.p.map((q) => q.hat), f: R2.p.map((q) => q.fl), seed: R2.seed, course: R2.course, arena: R2.arena, place: R2.place, stage: 0, round: 0, pts: R2.sc, out: [] };
  R2.p.forEach((p, i) => {
    p.ready = false;
    send(p, { ...R2.start, you: i, tie: tied.length > 1 ? tied : 0 });
  });
}
function next(R2) {
  R2.state = "load";
  R2.wait = 25;
  R2.done = [];
  R2.ok = [];
  R2.clear = 0;
  R2.round++;
  R2.start = { ...R2.start, round: R2.mode === "glide" ? R2.round : 0, stage: R2.mode === "team" ? R2.round : 0, pts: R2.sc, out: R2.p.map((p, i) => p ? -1 : i).filter((i) => i >= 0) };
  R2.p.forEach((p, i) => {
    if (!p) return;
    p.ready = false;
    p.s = null;
    p.at = 0;
    send(p, { ...R2.start, you: i, tie: 0 });
  });
}
var OPEN = [0, 17.355, 18.266, 21.078, 23.889];
function ready3(R2) {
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
  all(R2, { t: "end", order, times: times || null, wins: R2.B ? R2.B.wins : null, sc: counted(R2) ? R2.sc : null });
  for (const p of live(R2)) p.room = null;
  rooms.delete(R2);
}
function raceOver(R2) {
  if (R2.mode === "ko") return koOver(R2);
  if (R2.mode !== "race") return;
  const a = live(R2).map((p) => R2.p.indexOf(p));
  if (!a.length) return;
  if (a.every((i) => R2.done.some((d) => d.i === i)) || R2.done.length && R2.t > R2.done[0].t + (R2.course < ROADS ? 40 : 20) || a.length < 2 && !R2.done.length) {
    const rest = a.filter((i) => !R2.done.some((d) => d.i === i)).sort((x, y) => (R2.p[y].at || 0) - (R2.p[x].at || 0));
    end(R2, [...R2.done.map((d) => d.i), ...rest], R2.p.map((_, i) => (R2.done.find((d) => d.i === i) || {}).t || 0));
  }
}
var inIt = (R2) => live(R2).map((p) => R2.p.indexOf(p)).filter((i) => !R2.out.includes(i));
function koOver(R2) {
  const a = inIt(R2), done = R2.done.filter((d) => a.includes(d.i));
  if (!a.length) return end(R2, [...R2.out].reverse());
  if (done.length >= Math.max(1, a.length - 1) || done.length && R2.t > done[0].t + 20) {
    const rest = a.filter((i) => !done.some((d) => d.i === i)).sort((x, y) => (R2.p[y].at || 0) - (R2.p[x].at || 0));
    end(R2, [...done.map((d) => d.i), ...rest, ...[...R2.out].reverse()], R2.p.map((_, i) => (done.find((d) => d.i === i) || {}).t || 0));
  }
}
function gates(R2) {
  for (; ; ) {
    const k = R2.out.length, a = inIt(R2);
    if (k >= Math.min(2, R2.n0 - 2) || a.length < 3) return;
    const past = a.filter((i) => R2.gate[k].has(i));
    if (past.length < a.length - 1) return;
    const out = a.find((i) => !past.includes(i)) ?? past[past.length - 1];
    R2.out.push(out);
    all(R2, { t: "out", i: out });
  }
}
var ranked = (R2) => live(R2).map((p) => R2.p.indexOf(p)).sort((x, y) => R2.sc[y] - R2.sc[x]);
var hosts = /* @__PURE__ */ new Map();
var ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ";
var letters = () => {
  for (let k = 0; k < 50; k++) {
    let c = "";
    for (let i = 0; i < 4; i++) c += ABC[crypto3.randomInt(0, ABC.length)];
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
  w.on("message", (data2, bin) => {
    if (bin || (w.tok -= 1) < 0) return;
    let m;
    try {
      m = JSON.parse(data2);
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
    if (m.t === "join") join2(w, m);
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
      const n = R2.mode === "bowl" ? ARENAS2 : R2.mode === "team" ? 10 : COURSES;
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
      } else ready3(R2);
    } else if (m.t === "s" && racy(R2) && R2.state === "play") {
      if (!Array.isArray(m.s) || m.s.length !== 21 || !m.s.every(num)) return;
      w.at = m.s[18];
      w.s = m.s;
      all(R2, { t: "s", i, s: m.s, k: typeof m.k === "number" && m.k >= 0 && m.k < 1e9 ? m.k : void 0 }, w);
    } else if (m.t === "x" && racy(R2) && R2.state === "play") {
      if (m.h === 1 && R2.mode === "team") all(R2, { t: "x", i, h: 1 }, w);
      else if (num(m.m)) all(R2, { t: "x", i, m: m.m | 0 }, w);
      else if (num(m.o)) all(R2, { t: "x", i, o: m.o | 0 }, w);
    } else if (m.t === "fin" && racy(R2) && R2.state === "play") {
      if (counted(R2) || R2.out.includes(i) || R2.done.some((d) => d.i === i) || R2.t < 15) return;
      const T = Math.max(0, R2.t - R2.off), said = num(m.at) && w.gap ? Math.max(T - w.gap, Math.min(T, m.at)) : T;
      R2.done.push({ i, t: Math.round(Math.max(0, said) * 100) / 100 });
      R2.done.sort((a, b) => a.t - b.t);
      all(R2, { t: "fin", i, time: R2.done.find((d) => d.i === i).t, place: R2.done.findIndex((d) => d.i === i) + 1 });
      raceOver(R2);
    } else if (m.t === "gate" && R2.mode === "ko" && R2.state === "play") {
      if ((m.g === 0 || m.g === 1) && !R2.out.includes(i)) {
        R2.gate[m.g].add(i);
        gates(R2);
        if (R2.done.length) koOver(R2);
      }
    } else if (m.t === "sc" && counted(R2) && R2.state === "play") {
      if (Number.isInteger(m.v) && m.v >= 0 && m.v <= 999) {
        R2.sc[i] = m.v;
        all(R2, { t: "sc", i, v: m.v }, w);
      }
      if (m.done) R2.ok[i] = R2.t;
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
      if (R2.wait <= 0) ready3(R2);
    } else if (R2.state === "play") {
      R2.t += dt;
      if (R2.t > 900 && racy(R2)) {
        end(R2, live(R2).map((p) => R2.p.indexOf(p)), []);
        continue;
      }
      if (R2.mode === "race" || R2.mode === "ko") {
        if (R2.done.length) raceOver(R2);
        continue;
      }
      if (R2.mode === "chili") {
        if (R2.t - R2.off >= 92) end(R2, ranked(R2));
        continue;
      }
      if (R2.mode === "glide") {
        if (!R2.clear && (live(R2).every((p) => R2.ok[R2.p.indexOf(p)] !== void 0) || R2.t > 60)) R2.clear = R2.t;
        if (R2.clear && R2.t > R2.clear + 2.6) {
          if (R2.round < 2) next(R2);
          else end(R2, ranked(R2));
        }
        continue;
      }
      if (R2.mode === "team") {
        if (R2.done.length) {
          if (!R2.clear) R2.clear = R2.t;
          if (R2.t > R2.clear + 3.5) {
            if (R2.round < STAGES[R2.place] - 1) next(R2);
            else end(R2, live(R2).map((p) => R2.p.indexOf(p)), R2.p.map(() => R2.done[0].t));
          }
        }
        continue;
      }
      const B2 = R2.B;
      if (R2.cd > 0) R2.cd -= dt;
      R2.acc = Math.min(0.1, R2.acc + dt);
      while (R2.acc >= 1 / 120) {
        R2.acc -= 1 / 120;
        if (R2.cd > 0.6) continue;
        B2.step(1 / 120, R2.in.map((q) => {
          const o = B2.over ? {} : { slash: q.x || q.y ? { x: q.x, y: q.y } : null, tap: q.tap };
          q.x = q.y = 0;
          q.tap = false;
          return o;
        }));
      }
      if (B2.over > 2.6) {
        if (B2.wins.some((w) => w >= 2)) {
          const o = B2.wins.map((w, i) => i).sort((a, b) => B2.wins[b] - B2.wins[a]);
          all(R2, { t: "b", ...pack(B2), cd: 0 });
          end(R2, o);
          continue;
        }
        B2.next();
        R2.p.forEach((p, i) => {
          if (!p) B2.lose(B2.tops[i], "spent");
        });
        B2.ev.length = 0;
        R2.cd = 3;
        R2.n = 0;
      }
      if (R2.n++ % 2 === 0) {
        all(R2, { t: "b", ...pack(B2, R2.n < 4 || R2.n % 60 === 1), cd: Math.max(0, Math.round(R2.cd * 100) / 100) });
        B2.ev.length = 0;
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
