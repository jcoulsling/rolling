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
var cl = (v, a, b) => v < a ? a : v > b ? b : v;
var PI2 = Math.PI * 2;
var R = 30;
var RAD = 1.75;
var GAPS = [0.4, 0.4 + PI2 / 4, 0.4 + PI2 / 2, 0.4 + PI2 * 3 / 4];
var GAPW = 0.36;
var height = (r) => 6 * Math.pow(Math.min(r, R + 3) / R, 2.5);
var slope = (r) => r >= R + 3 ? 0 : 15 / R * Math.pow(r / R, 1.5);
var inGap = (a) => GAPS.some((g) => {
  const d = ((a - g) % PI2 + PI2 * 1.5) % PI2 - Math.PI;
  return Math.abs(d) < GAPW;
});
var mass = (t) => (t.color === METAL ? 2.3 : 1) * (t.color === GIANT ? 1.9 : 1) * (t.puff > 0 ? 1.5 : 1);
var Bowl = class {
  constructor(kinds, seed = 1, echo = false) {
    this.echo = echo;
    this.r = rng(seed);
    this.kinds = kinds;
    this.ev = [];
    this.wins = kinds.map(() => 0);
    this.round = 0;
    this.next();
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
      return { i, k, x, z, y: height(19), vx: -Math.sin(a) * 13, vz: Math.cos(a) * 13, vy: 0, air: 0, spin: 100, rad: RAD, color: GREEN, colT: 0, cd: 0, puff: 0, hit: 0, by: -1, hitT: 0, out: 0, yaw: 0, fx: 0, fz: 1 };
    });
    this.obs = [];
    const o0 = r() * PI2;
    for (let i = 0; i < 5; i++) {
      const a = o0 + i / 5 * PI2 + (r() - 0.5) * 0.3, d = 10.5 + i % 2 * 5.5 + r() * 1.5;
      this.obs.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, r: i % 2 ? 1.5 : 1.9, spike: i % 2 === 1, s: r(), kick: 0 });
    }
    this.devil = { x: 0, z: 0, a: r() * PI2, on: 0 };
  }
  step(dt, inps) {
    this.t += dt;
    const D = this.devil;
    D.on = cl((this.t - 9) / 2, 0, 1);
    D.a += dt * 0.55;
    const dr = 13 + Math.sin(this.t * 0.37) * 9;
    D.x = Math.cos(D.a) * dr;
    D.z = Math.sin(D.a * 1) * dr;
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
      const q = inps[t.i] || {}, r = Math.hypot(t.x, t.z) || 1e-4, ux = t.x / r, uz = t.z / r;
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
      const g = height(r), sp = Math.hypot(t.vx, t.vz), gnd = t.y <= g + 0.02;
      if (gnd) {
        const a = 30 * slope(r) * 0.5;
        t.vx -= ux * a * dt;
        t.vz -= uz * a * dt;
        const f = Math.exp(-(sp > 24 ? 1.1 : 0.24) * dt), w = 0.42 * t.spin / 100 * dt, c = Math.cos(w), s = Math.sin(w), vx = t.vx * f, vz = t.vz * f;
        t.vx = vx * c - vz * s;
        t.vz = vx * s + vz * c;
      }
      if (q.slash) {
        const m = Math.hypot(q.slash.x, q.slash.y);
        if (m > 1e-3) {
          const k = m * (t.color === RED ? 13 : 9.5) * (gnd ? 1 : 0.4), dx = q.slash.x / m, dz = -q.slash.y / m, al = t.vx * dx + t.vz * dz;
          t.vx += dx * k * cl((30 - al) / 12, 0, 1);
          t.vz += dz * k * cl((30 - al) / 12, 0, 1);
          if (!this.echo) t.spin -= m * 0.4;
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
      const r2 = Math.hypot(t.x, t.z), h = height(r2);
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
        if (inGap(Math.atan2(t.z, t.x))) {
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
        if (d > m || t.y - height(Math.hypot(o.x, o.z)) > 2.4) continue;
        const nx = dx / d, nz = dz / d, vn = -(t.vx * nx + t.vz * nz);
        t.x = o.x + nx * m;
        t.z = o.z + nz * m;
        if (vn > 0) {
          const out = Math.max(9, vn * 0.95) + vn;
          t.vx += nx * out;
          t.vz += nz * out;
          o.kick = 1;
          this.hurt(t, vn * (o.spike ? 0.42 : 0.2), 1);
          this.emit("obst", { t, o, v: vn });
        }
      }
      if (D.on > 0.9) {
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
  const o = { T: B.tops.map((t) => [f1(t.x), f1(t.y), f1(t.z), f1(t.vx), f1(t.vy), f1(t.vz), f1(t.spin), t.color, f1(t.colT), f1(Math.max(0, t.puff)), t.out === "fell" ? 1 : t.out ? 2 : 0, f1(t.outT || 0)]), D: [f1(B.devil.a), f1(B.t), f1(B.devil.on)], I: B.items.map((i) => [f1(i.x), f1(i.z), i.color, f1(i.t)]), v: B.over ? f1(B.over) : 0, w: B.winner, W: B.wins, r: B.round };
  if (full) o.O = B.obs.map((b) => [f1(b.x), f1(b.z), b.r, b.spike ? 1 : 0, f1(b.s)]);
  o.e = B.ev.filter((e) => ["clash", "obst", "wall", "devil", "wear", "drop", "out", "round", "hop", "puff", "land"].includes(e.t)).map(({ t, d }) => t === "clash" ? [t, f1(d.x), f1(d.y), f1(d.z), f1(d.v)] : t === "obst" ? [t, d.t.i, B.obs.indexOf(d.o), f1(d.v)] : t === "wall" ? [t, d.t.i, f1(d.v)] : typeof d === "number" ? [t, d] : [t, d.i]);
  return o;
}

// server/server.src.js
var PORT = process.env.PORT || 3e3;
var MAX = 4;
var WAIT = +(process.env.LOBBY_SECONDS || 45);
var COURSES = 3;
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
function join(w, m) {
  leave(w);
  w.ch = m.ch === "p" ? "p" : "c";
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
  for (const [i, p] of R2.p.entries()) if (p) send(p, { t: "lobby", mode: R2.mode, you: i, p: R2.p.map((q) => q ? q.ch : 0), left: live(R2).length > 1 ? Math.ceil(R2.left) : 0, max: MAX, v: R2.p.map((q) => q && q.vote ? 1 : 0), need: need(R2), go: R2.go || R2.left <= 3 ? 1 : 0 });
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
  R2.course = crypto.randomInt(0, COURSES);
  R2.p.forEach((p, i) => {
    p.ready = false;
    send(p, { t: "start", mode: R2.mode, you: i, p: R2.p.map((q) => q.ch), seed: R2.seed, course: R2.course });
  });
}
function ready(R2) {
  if (R2.state !== "load" || !live(R2).every((p) => p.ready) && R2.wait > 0) return;
  R2.state = "play";
  R2.t = 0;
  R2.cd = 3.6;
  if (R2.mode === "bowl") {
    R2.B = new Bowl(R2.p.map((p) => p ? p.ch : "c"), R2.seed);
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
  if (a.every((i) => R2.done.some((d) => d.i === i)) || R2.done.length && R2.t > R2.done[0].t + 20 || a.length < 2 && !R2.done.length) {
    const rest = a.filter((i) => !R2.done.some((d) => d.i === i)).sort((x, y) => (R2.p[y].at || 0) - (R2.p[x].at || 0));
    end(R2, [...R2.done.map((d) => d.i), ...rest], R2.p.map((_, i) => (R2.done.find((d) => d.i === i) || {}).t || 0));
  }
}
wss.on("connection", (w) => {
  w.alive = true;
  w.tok = 80;
  w.on("pong", () => {
    w.alive = true;
  });
  w.on("error", () => {
  });
  w.on("close", () => leave(w));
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
    if (m.t === "join") join(w, m);
    else if (m.t === "leave") leave(w);
    else if (m.t === "ping") send(w, { t: "pong", k: num(m.k) ? m.k : 0 });
    else if (!R2 || i < 0) return;
    else if (m.t === "vote" && R2.state === "wait") {
      if (!R2.go) {
        w.vote = !!m.on;
        tell(R2);
      }
    } else if (m.t === "ready") {
      w.ready = true;
      ready(R2);
    } else if (m.t === "s" && R2.mode === "race" && R2.state === "play") {
      if (!Array.isArray(m.s) || m.s.length !== 21 || !m.s.every(num)) return;
      w.at = m.s[18];
      all(R2, { t: "s", i, s: m.s }, w);
    } else if (m.t === "x" && R2.mode === "race" && R2.state === "play") {
      if (num(m.m)) all(R2, { t: "x", i, m: m.m | 0 }, w);
      else if (num(m.o)) all(R2, { t: "x", i, o: m.o | 0 }, w);
    } else if (m.t === "fin" && R2.mode === "race" && R2.state === "play") {
      if (R2.done.some((d) => d.i === i) || R2.t < 15) return;
      R2.done.push({ i, t: Math.round(Math.max(0, R2.t - 3) * 100) / 100 });
      all(R2, { t: "fin", i, time: R2.done.at(-1).t, place: R2.done.length });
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
        if (R2.done.length || R2.t > 420) R2.t > 420 ? end(R2, live(R2).map((p) => R2.p.indexOf(p)), []) : raceOver(R2);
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
}, 25e3);
server.listen(PORT, "0.0.0.0", () => console.log("Chongqing Roll is up on port " + PORT));
