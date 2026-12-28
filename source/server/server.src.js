// Chongqing Roll: one small server. It hands out the game page, puts players into lobbies, and referees.
//   Race: every phone or computer rolls its own player and says where it is; the server passes that on and keeps the finishing order.
//   Spin Battle: the fight itself runs here, so nobody can disagree about who was knocked out.
import http from 'node:http';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Bowl, pack, ballot } from '../src/bowl.js';
import padPage from '../src/pad.html';
import { api } from './api.js';
import { open, flush, ready as boards } from './store.js';

const PORT = process.env.PORT || 3000, MAX = 4, WAIT = +(process.env.LOBBY_SECONDS || 45), COURSES = 19, ROADS = 8; /* courses 0 to 7 are the eight levels, then the short race roads */
const dir = path.dirname(fileURLToPath(import.meta.url)), html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
// everything else that is handed out: a/ never changes (each name holds a hash), text in there is stored packed
const KIND = { js: 'text/javascript', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', mp3: 'audio/mpeg', webmanifest: 'application/manifest+json' }, files = new Map(), offer = (url, f, keep) => { try { const zip = f.endsWith('.gz'), u = zip ? url.slice(0, -3) : url; files.set(u, { f, zip, keep, type: KIND[u.split('.').pop()] || 'application/octet-stream', size: fs.statSync(f).size }); } catch { } };
try { for (const f of fs.readdirSync(path.join(dir, 'a'))) offer('/a/' + f, path.join(dir, 'a', f), true); } catch { } for (const f of ['sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-mask.png', 'share.png']) offer('/' + f, path.join(dir, f), false);
// the page names its own address in the picture it shows when somebody shares it
const pages = new Map(), pageFor = q => { const host = String(q.headers['x-forwarded-host'] || q.headers.host || ''), o = /^[a-z0-9.-]+(:\d+)?$/i.test(host) ? (q.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http') + '://' + host : ''; let p = pages.get(o); if (!p) { const b = Buffer.from(html.replaceAll('__ORIGIN__', o)); p = { b, gz: zlib.gzipSync(b, { level: 6 }), tag: '"' + crypto.createHash('sha1').update(b).digest('hex').slice(0, 16) + '"' }; if (pages.size > 8) pages.clear(); pages.set(o, p); } return p; };
const server = http.createServer((q, r) => {
  const url = (q.url || '/').split('?')[0]; if (url === '/health') { r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify({ ok: true, players: wss.clients.size, lobbies: rooms.size, boards: boards() })); return; }
  if (url.startsWith('/api/')) { api(q, r, q.url, String(q.headers['x-forwarded-for'] || q.socket.remoteAddress || '').split(',')[0].trim()); return; }
  const F = files.get(url); if (F) { if (q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405); r.end(); return; } r.writeHead(200, { 'content-type': F.type, 'content-length': F.size, 'cache-control': F.keep ? 'public, max-age=31536000, immutable' : 'no-cache', 'x-content-type-options': 'nosniff', ...(F.zip ? { 'content-encoding': 'gzip' } : {}) }); if (q.method === 'HEAD') r.end(); else fs.createReadStream(F.f).on('error', () => r.destroy()).pipe(r); return; }
  if (url === '/pad') { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' }); r.end(padPage); return; } if (url === '/favicon.ico') { r.writeHead(204); r.end(); return; } if (url !== '/' && url !== '/index.html') { r.writeHead(404); r.end('Not found'); return; }
  const G = pageFor(q); if (q.headers['if-none-match'] === G.tag) { r.writeHead(304, { etag: G.tag }); r.end(); return; } const zip = /\bgzip\b/.test(q.headers['accept-encoding'] || ''), body = zip ? G.gz : G.b; r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-length': body.length, 'cache-control': 'no-cache', etag: G.tag, vary: 'accept-encoding', ...(zip ? { 'content-encoding': 'gzip' } : {}) }); r.end(q.method === 'HEAD' ? undefined : body);
});
open().catch(() => { }); setInterval(flush, 45000); for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { flush().finally(() => process.exit(0)); setTimeout(() => process.exit(0), 8000).unref(); });
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 2048 }), rooms = new Set();
const send = (w, m) => { if (w.readyState === 1 && w.bufferedAmount < 200000) w.send(typeof m === 'string' ? m : JSON.stringify(m)); }, all = (R, m, but) => { const s = JSON.stringify(m); for (const p of R.p) if (p && p !== but) send(p, s); };
const live = R => R.p.filter(Boolean), num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e5;

// knockout, the two party games and Team Up are races too: everybody rolls his own player, and the server keeps the count
const MODES = ['race', 'bowl', 'ko', 'chili', 'glide', 'team'], STAGES = [11, 11, 12, 12, 12, 12, 8, 10, 8, 8, 1] /* stages in each place of campaign.js */, racy = R => R.mode !== 'bowl', counted = R => R.mode === 'chili' || R.mode === 'glide';
const hat = h => Number.isInteger(h) && h >= 0 && h < 1000 ? h : 0; // which hat; everybody may wear the same one
const HUES = 9, hue = c => Number.isInteger(c) && c >= 0 && c < HUES, paint = (R, w, c) => { const used = live(R).filter(p => p !== w).map(p => p.col); if (used.includes(c)) { if (hue(w.col) && !used.includes(w.col)) return; c = 0; while (used.includes(c)) c++; } w.col = c; }; // nobody in a lobby shares a colour
let bag = []; const ARENAS = 5, deal = () => { if (!bag.length) { bag = Array.from({ length: ARENAS }, (_, i) => i); for (let i = bag.length - 1; i > 0; i--) { const j = crypto.randomInt(0, i + 1); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.pop(); }; // arenas come from a shuffled deck
// ---------- lobbies: no codes. You go into one that is waiting for your game, or for the other game, or you open a new one.
const GRACE = +(process.env.GRACE_SECONDS || 90) * 1000, okKey = k => typeof k === 'string' && /^[0-9a-f]{16,64}$/.test(k);
// somebody who lost the line in the middle of a game takes the same seat again. fresh: the page was reloaded, so it needs the whole game from the start
function back(w, m) {
  if (!okKey(m.key)) { send(w, { t: 'lost' }); return; } for (const R of rooms) { const i = R.p.findIndex(p => p && p.key === m.key); if (i < 0) continue; if (R.state !== 'load' && R.state !== 'play') break; const o = R.p[i]; if (o === w) return;
    for (const k of ['key', 'ch', 'want', 'hat', 'fl', 'col', 'map', 'vote', 'at', 's']) w[k] = o[k]; w.gap = o.away ? (Date.now() - o.away) / 1000 + 12 : 15; w.away = 0; w.ready = m.fresh ? false : o.ready; w.room = R; o.room = null; R.p[i] = w; try { o.terminate(); } catch { } all(R, { t: 'here', i }, w);
    if (m.fresh) send(w, { ...R.start, you: i, tie: 0 }); else { R.n = 0; send(w, { t: 'back', done: R.done, ...(R.B ? { cd: Math.max(0, R.cd) } : {}) }); } return; }
  send(w, { t: 'lost' });
}
function join(w, m) {
  leave(w); w.key = okKey(m.key) ? m.key : ''; w.at = 0; w.s = null; w.gap = 0; w.ch = ['p', 'g', 'f', 'h', 'w'].includes(m.ch) ? m.ch : 'c'; w.want = hue(m.col) ? m.col : 0; w.hat = hat(m.hat); w.fl = hat(m.fl); const mode = MODES.includes(m.mode) ? m.mode : 'race', open = [...rooms].filter(R => R.state === 'wait' && live(R).length < MAX); let R = open.find(R => R.mode === mode) || (mode === 'race' || mode === 'bowl' ? open.find(R => R.mode === 'race' || R.mode === 'bowl') : undefined); if (!R) { R = { mode, state: 'wait', p: [], left: 0, made: Date.now() }; rooms.add(R); }
  let i = R.p.findIndex(p => !p); if (i < 0) i = R.p.length; R.p[i] = w; w.room = R; w.vote = false; w.map = -1; w.col = -1; paint(R, w, w.want); if (live(R).length === 2) R.left = WAIT; if (live(R).length === MAX) R.left = Math.min(R.left, 3); tell(R);
}
// Everybody waiting can vote to start. More than half of the lobby is enough; the clock is only there in case nobody presses it.
const need = R => Math.floor(live(R).length / 2) + 1;
function poll(R) { if (R.state !== 'wait') return; const n = live(R).length; if (n < 2) { R.go = false; for (const p of live(R)) p.vote = false; } else if (!R.go && live(R).filter(p => p.vote).length >= need(R)) { R.go = true; R.left = Math.min(R.left, 3); } }
function tell(R) { poll(R); for (const [i, p] of R.p.entries()) if (p) send(p, { t: 'lobby', mode: R.mode, you: i, p: R.p.map(q => q ? q.ch : 0), left: live(R).length > 1 ? Math.ceil(R.left) : 0, max: MAX, c: R.p.map(q => q ? q.col : -1), h: R.p.map(q => q ? q.hat : 0), f: R.p.map(q => q ? q.fl : 0), v: R.p.map(q => q && q.vote ? 1 : 0), k: R.p.map(q => q ? q.map : -1), need: need(R), go: R.go || R.left <= 3 ? 1 : 0 }); }
function leave(w) {
  const R = w.room; if (!R) return; w.room = null; const i = R.p.indexOf(w); if (i >= 0) R.p[i] = null; if (!live(R).length) { rooms.delete(R); return; }
  if (R.state === 'wait') { if (live(R).length < 2) R.left = 0; tell(R); return; } all(R, { t: 'gone', i }); if (R.state === 'end') return; if (R.B) { const t = R.B.tops[i]; if (t && !t.out) R.B.lose(t, 'spent'); } if (R.state === 'load') ready(R); else if (R.mode === 'race' || R.mode === 'ko') raceOver(R); if (live(R).length < 2 && R.state !== 'end' && (R.mode === 'bowl' || counted(R) || R.mode === 'team')) end(R, [live(R)[0] ? R.p.indexOf(live(R)[0]) : 0]);
}
function start(R) {
  R.p = live(R); R.state = 'load'; R.wait = 25; R.done = []; R.seed = crypto.randomInt(1, 1e6); R.round = 0; R.n0 = R.p.length; R.sc = R.p.map(() => 0); R.ok = []; R.out = []; R.gate = [new Set(), new Set()]; R.clear = 0;
  const { pick, tied } = ballot(R.p.map(p => p.map), () => crypto.randomInt(0, 1e6) / 1e6), bowl = R.mode === 'bowl', team = R.mode === 'team'; R.course = bowl || team || pick < 0 ? crypto.randomInt(0, COURSES) : pick; if (R.mode === 'ko' && R.course === 7) R.course = 8; R.arena = !bowl ? 0 : pick < 0 ? deal() : pick; R.place = team ? (pick < 0 ? crypto.randomInt(0, 10) : pick) : 0;
  R.start = { t: 'start', mode: R.mode, p: R.p.map(q => q.ch), c: R.p.map(q => q.col), h: R.p.map(q => q.hat), f: R.p.map(q => q.fl), seed: R.seed, course: R.course, arena: R.arena, place: R.place, stage: 0, round: 0, pts: R.sc, out: [] }; R.p.forEach((p, i) => { p.ready = false; send(p, { ...R.start, you: i, tie: tied.length > 1 ? tied : 0 }); });
}
// the next flight of Target Glide, or the next stage of a place, for the same people in the same seats
function next(R) {
  R.state = 'load'; R.wait = 25; R.done = []; R.ok = []; R.clear = 0; R.round++;
  R.start = { ...R.start, round: R.mode === 'glide' ? R.round : 0, stage: R.mode === 'team' ? R.round : 0, pts: R.sc, out: R.p.map((p, i) => p ? -1 : i).filter(i => i >= 0) }; R.p.forEach((p, i) => { if (!p) return; p.ready = false; p.s = null; p.at = 0; send(p, { ...R.start, you: i, tie: 0 }); });
}
const OPEN = [0, 17.355, 18.266, 21.078, 23.889]; // the marble run has an opening of its own, as long as there are players to walk on (.6 - plan(n).t0 in marble.js)
function ready(R) { if (R.state !== 'load' || !live(R).every(p => p.ready) && R.wait > 0) return; R.state = 'play'; R.t = 0; R.cd = R.mode === 'race' && R.course === 7 ? OPEN[Math.max(1, live(R).length)] : 3.6; R.off = R.cd - .6; if (R.mode === 'bowl') { R.B = new Bowl(R.p.map(p => p ? p.ch : 'c'), R.seed, false, R.arena); R.in = R.p.map(() => ({ x: 0, y: 0, tap: false })); R.acc = 0; R.n = 0; R.p.forEach((p, i) => { if (!p) R.B.lose(R.B.tops[i], 'spent'); }); } all(R, { t: 'go', cd: R.cd }); }
function end(R, order, times) { if (R.state === 'end') return; R.state = 'end'; all(R, { t: 'end', order, times: times || null, wins: R.B ? R.B.wins : null, sc: counted(R) ? R.sc : null }); for (const p of live(R)) p.room = null; rooms.delete(R); }
function raceOver(R) { if (R.mode === 'ko') return koOver(R); if (R.mode !== 'race') return; const a = live(R).map(p => R.p.indexOf(p)); if (!a.length) return; if (a.every(i => R.done.some(d => d.i === i)) || (R.done.length && R.t > R.done[0].t + (R.course < ROADS ? 40 : 20)) || (a.length < 2 && !R.done.length)) { const rest = a.filter(i => !R.done.some(d => d.i === i)).sort((x, y) => (R.p[y].at || 0) - (R.p[x].at || 0)); end(R, [...R.done.map(d => d.i), ...rest], R.p.map((_, i) => (R.done.find(d => d.i === i) || {}).t || 0)); } }

// who is still in a knockout
const inIt = R => live(R).map(p => R.p.indexOf(p)).filter(i => !R.out.includes(i));
function koOver(R) { const a = inIt(R), done = R.done.filter(d => a.includes(d.i)); if (!a.length) return end(R, [...R.out].reverse()); if (done.length >= Math.max(1, a.length - 1) || (done.length && R.t > done[0].t + 20)) { const rest = a.filter(i => !done.some(d => d.i === i)).sort((x, y) => (R.p[y].at || 0) - (R.p[x].at || 0)); end(R, [...done.map(d => d.i), ...rest, ...[...R.out].reverse()], R.p.map((_, i) => (done.find(d => d.i === i) || {}).t || 0)); } }
// the last one through each gate goes out
function gates(R) { for (;;) { const k = R.out.length, a = inIt(R); if (k >= Math.min(2, R.n0 - 2) || a.length < 3) return; const past = a.filter(i => R.gate[k].has(i)); if (past.length < a.length - 1) return; const out = a.find(i => !past.includes(i)) ?? past[past.length - 1]; R.out.push(out); all(R, { t: 'out', i: out }); } }
const ranked = R => live(R).map(p => R.p.indexOf(p)).sort((x, y) => R.sc[y] - R.sc[x]);

// ---------- a phone as the controller: the big screen gets four letters, the phone joins with them, and what the phone does is passed on
const hosts = new Map(), ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ', letters = () => { for (let k = 0; k < 50; k++) { let c = ''; for (let i = 0; i < 4; i++) c += ABC[crypto.randomInt(0, ABC.length)]; if (!hosts.has(c)) return c; } return ''; };
function padHost(w, m) { if (w.code) return; let c = typeof m.code === 'string' && /^[A-Z]{4}$/.test(m.code) && !hosts.has(m.code) ? m.code : letters(); if (!c) return; w.code = c; hosts.set(c, w); send(w, { t: 'code', c }); }
function padJoin(w, m) { if (w.big || w.code) return; if ((w.tried = (w.tried || 0) + 1) > 8) { w.terminate(); return; } const h = typeof m.c === 'string' ? hosts.get(m.c) : null; if (!h) { send(w, { t: 'padno', why: 'code' }); return; } if (h.pad && h.pad.readyState === 1 && h.pad.alive) { send(w, { t: 'padno', why: 'full' }); return; } h.pad = w; w.big = h; send(w, { t: 'padok' }); send(h, { t: 'pad', on: 1 }); }
function padGone(w) { if (w.code) { hosts.delete(w.code); if (w.pad) { send(w.pad, { t: 'padend' }); w.pad.big = null; } } if (w.big) { if (w.big.pad === w) { w.big.pad = null; send(w.big, { t: 'pad', on: 0 }); } w.big = null; } }
const unit = v => num(v) ? Math.max(-3, Math.min(3, v)) : 0;
wss.on('connection', w => {
  w.alive = true; w.tok = 80; w.on('pong', () => { w.alive = true; }); w.on('error', () => { }); w.on('close', () => { padGone(w); const R = w.room; if (R && (R.state === 'load' || R.state === 'play') && w.key) { w.away = Date.now(); all(R, { t: 'away', i: R.p.indexOf(w) }, w); } else leave(w); });
  w.on('message', (data, bin) => {
    if (bin || (w.tok -= 1) < 0) return; let m; try { m = JSON.parse(data); } catch { return; } if (!m || typeof m !== 'object') return; const R = w.room, i = R ? R.p.indexOf(w) : -1;
    if (m.t === 'p') { if (w.big && typeof m.k === 'string' && m.k.length === 1) send(w.big, { t: 'p', k: m.k, x: unit(m.x), y: unit(m.y) }); return; } if (m.t === 'host') { padHost(w, m); return; } if (m.t === 'pad') { padJoin(w, m); return; }
    if (m.t === 'join') join(w, m); else if (m.t === 'back') { if (!R) back(w, m); } else if (m.t === 'leave') leave(w); else if (m.t === 'ping') send(w, { t: 'pong', k: num(m.k) ? m.k : 0 }); else if (!R || i < 0) return;
    else if (m.t === 'vote' && R.state === 'wait') { if (!R.go) { w.vote = !!m.on; tell(R); } }
    else if (m.t === 'map' && R.state === 'wait') { const n = R.mode === 'bowl' ? ARENAS : R.mode === 'team' ? 10 : COURSES; if (Number.isInteger(m.k) && m.k >= -1 && m.k < n) { w.map = m.k; tell(R); } }
    else if (m.t === 'col' && R.state === 'wait') { if (hue(m.col)) { paint(R, w, m.col); tell(R); } }
    else if (m.t === 'hat' && R.state === 'wait') { w.hat = hat(m.h); w.fl = hat(m.f); tell(R); }
    else if (m.t === 'ready') { w.ready = true; if (R.state === 'play') { R.n = 0; send(w, { t: 'go', cd: R.B ? Math.max(0, R.cd) : Math.max(.01, R.cd - R.t), at: R.t - R.off, s: w.s || (R.B ? null : Array(21).fill(0)), done: R.done }); } else ready(R); }
    else if (m.t === 's' && racy(R) && R.state === 'play') { if (!Array.isArray(m.s) || m.s.length !== 21 || !m.s.every(num)) return; w.at = m.s[18]; w.s = m.s; all(R, { t: 's', i, s: m.s, k: typeof m.k === 'number' && m.k >= 0 && m.k < 1e9 ? m.k : undefined }, w); }
    else if (m.t === 'x' && racy(R) && R.state === 'play') { if (m.h === 1 && R.mode === 'team') all(R, { t: 'x', i, h: 1 }, w); else if (num(m.m)) all(R, { t: 'x', i, m: m.m | 0 }, w); else if (num(m.o)) all(R, { t: 'x', i, o: m.o | 0 }, w); }
    else if (m.t === 'fin' && racy(R) && R.state === 'play') { if (counted(R) || R.out.includes(i) || R.done.some(d => d.i === i) || R.t < 15) return; const T = Math.max(0, R.t - R.off), said = num(m.at) && w.gap ? Math.max(T - w.gap, Math.min(T, m.at)) : T; /* he may have crossed the line while the line was down */ R.done.push({ i, t: Math.round(Math.max(0, said) * 100) / 100 }); R.done.sort((a, b) => a.t - b.t); all(R, { t: 'fin', i, time: R.done.find(d => d.i === i).t, place: R.done.findIndex(d => d.i === i) + 1 }); raceOver(R); }
    else if (m.t === 'gate' && R.mode === 'ko' && R.state === 'play') { if ((m.g === 0 || m.g === 1) && !R.out.includes(i)) { R.gate[m.g].add(i); gates(R); if (R.done.length) koOver(R); } }
    else if (m.t === 'sc' && counted(R) && R.state === 'play') { if (Number.isInteger(m.v) && m.v >= 0 && m.v <= 999) { R.sc[i] = m.v; all(R, { t: 'sc', i, v: m.v }, w); } if (m.done) R.ok[i] = R.t; }
    else if (m.t === 'i' && R.B) { const q = R.in[i]; if (num(m.x) && num(m.y)) { q.x = Math.max(-3, Math.min(3, q.x + m.x)); q.y = Math.max(-3, Math.min(3, q.y + m.y)); } if (m.tap) q.tap = true; }
  });
});
// ---------- the clock
let last = performance.now(); setInterval(() => {
  const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now; for (const w of wss.clients) w.tok = Math.min(80, w.tok + dt * 60);
  for (const R of rooms) {
    for (const p of live(R)) if (p.away && Date.now() - p.away > GRACE) leave(p); if (!rooms.has(R)) continue;
    if (R.state === 'wait') { if (live(R).length > 1) { const a = Math.ceil(R.left); R.left -= dt; if (R.left <= 0) start(R); else if (Math.ceil(R.left) !== a) tell(R); } } else if (R.state === 'load') { R.wait -= dt; if (R.wait <= 0) ready(R); }
    else if (R.state === 'play') { R.t += dt; if (R.t > 900 && racy(R)) { end(R, live(R).map(p => R.p.indexOf(p)), []); continue; }
      if (R.mode === 'race' || R.mode === 'ko') { if (R.done.length) raceOver(R); continue; }
      if (R.mode === 'chili') { if (R.t - R.off >= 92) end(R, ranked(R)); continue; }
      if (R.mode === 'glide') { if (!R.clear && (live(R).every(p => R.ok[R.p.indexOf(p)] !== undefined) || R.t > 60)) R.clear = R.t; if (R.clear && R.t > R.clear + 2.6) { if (R.round < 2) next(R); else end(R, ranked(R)); } continue; }
      if (R.mode === 'team') { if (R.done.length) { if (!R.clear) R.clear = R.t; if (R.t > R.clear + 3.5) { if (R.round < STAGES[R.place] - 1) next(R); else end(R, live(R).map(p => R.p.indexOf(p)), R.p.map(() => R.done[0].t)); } } continue; }
      const B = R.B; if (R.cd > 0) R.cd -= dt; R.acc = Math.min(.1, R.acc + dt); while (R.acc >= 1 / 120) { R.acc -= 1 / 120; if (R.cd > .6) continue; B.step(1 / 120, R.in.map(q => { const o = B.over ? {} : { slash: q.x || q.y ? { x: q.x, y: q.y } : null, tap: q.tap }; q.x = q.y = 0; q.tap = false; return o; })); }
      if (B.over > 2.6) { if (B.wins.some(w => w >= 2)) { const o = B.wins.map((w, i) => i).sort((a, b) => B.wins[b] - B.wins[a]); all(R, { t: 'b', ...pack(B), cd: 0 }); end(R, o); continue; } B.next(); R.p.forEach((p, i) => { if (!p) B.lose(B.tops[i], 'spent'); }); B.ev.length = 0; R.cd = 3; R.n = 0; }
      if (R.n++ % 2 === 0) { all(R, { t: 'b', ...pack(B, R.n < 4 || R.n % 60 === 1), cd: Math.max(0, Math.round(R.cd * 100) / 100) }); B.ev.length = 0; } }
  }
}, 1000 / 60);
setInterval(() => { for (const w of wss.clients) { if (!w.alive) { w.terminate(); continue; } w.alive = false; w.ping(); } }, 6000);
server.listen(PORT, '0.0.0.0', () => console.log('Chongqing Roll is up on port ' + PORT));
