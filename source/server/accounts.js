// Accounts: a user name and a password, so progress follows a player and their name goes on the boards.
// The repository is public, so each account is one file on the data branch, packed and encrypted with ACCOUNT_KEY. Without that setting there are no accounts.
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import * as S from './store.js';
const scrypt = promisify(crypto.scrypt), SECRET = process.env.ACCOUNT_KEY || '';
const KEY = SECRET.length >= 16 ? crypto.createHash('sha256').update('cr-enc' + SECRET).digest() : null;
export const ready = () => !!KEY && S.ready();
const mac = s => crypto.createHmac('sha256', KEY).update(s).digest('hex');
const RUDE = /fuck|shit|cunt|bitch|nigg|fag|rape|nazi|hitler|dick|porn|slut|whore|penis|vagina|cock|pussy/i;
export const nameOk = u => typeof u === 'string' && /^[A-Za-z0-9_]{3,16}$/.test(u);
const passOk = p => typeof p === 'string' && p.length >= 8 && p.length <= 72;
const path = u => `u/${mac('file:' + u.toLowerCase()).slice(0, 40)}.bin`;
const seal = o => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', KEY, iv), body = Buffer.concat([c.update(zlib.gzipSync(JSON.stringify(o))), c.final()]); return Buffer.concat([iv, c.getAuthTag(), body]); };
const unseal = b => { const d = crypto.createDecipheriv('aes-256-gcm', KEY, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(zlib.gunzipSync(Buffer.concat([d.update(b.subarray(28)), d.final()]))); };
const cache = new Map(), queue = new Map();
// one thing at a time for each name, so two devices cannot write over each other
function inTurn(u, f) { const k = u.toLowerCase(), p = (queue.get(k) || Promise.resolve()).catch(() => { }).then(f); queue.set(k, p); p.finally(() => { if (queue.get(k) === p) queue.delete(k); }).catch(() => { }); return p; }
async function read(u) { const k = u.toLowerCase(); if (cache.has(k)) return cache.get(k); const f = await S.getFile(path(u)); if (!f) return null; const e = { rec: unseal(f.buf), sha: f.sha }; keep(k, e); return e; }
function keep(k, e) { cache.delete(k); cache.set(k, e); if (cache.size > 200) cache.delete(cache.keys().next().value); }
async function write(rec, sha) { const buf = seal(rec); if (buf.length > 700000) throw Object.assign(new Error('big'), { big: true }); try { keep(rec.u.toLowerCase(), { rec, sha: await S.putFile(path(rec.u), buf, sha) }); } catch (e) { cache.delete(rec.u.toLowerCase()); throw e; } }
const token = rec => Buffer.from(rec.u).toString('base64url') + '.' + mac('token:' + rec.u.toLowerCase() + ':' + rec.salt);
const hash = async (p, salt) => (await scrypt(p, salt, 32)).toString('hex');
export function join(u, p) {
  if (!nameOk(u) || RUDE.test(u.replace(/_/g, ''))) return Promise.resolve({ c: 400, no: 'name' }); if (!passOk(p)) return Promise.resolve({ c: 400, no: 'pass' });
  return inTurn(u, async () => { if (await read(u)) return { c: 409, no: 'taken' }; const salt = crypto.randomBytes(16).toString('hex'), rec = { u, salt, hash: await hash(p, salt), rev: 0, keys: null }; await write(rec); return { c: 200, name: u, token: token(rec), rev: 0 }; });
}
export async function login(u, p) {
  if (!nameOk(u) || !passOk(p)) return { c: 401, no: 'wrong' }; const e = await read(u), salt = e ? e.rec.salt : 'none', h = await hash(p, salt);
  if (!e || !crypto.timingSafeEqual(Buffer.from(h, 'hex'), Buffer.from(e.rec.hash, 'hex'))) return { c: 401, no: 'wrong' };
  return { c: 200, name: e.rec.u, token: token(e.rec), rev: e.rec.rev, keys: e.rec.keys };
}
// who sent this request, if they are signed in
export async function auth(q) {
  if (!ready()) return null; const t = String(q.headers.authorization || '').replace(/^Bearer /, ''), [n, sig] = t.split('.'); if (!n || !sig) return null;
  const u = Buffer.from(n, 'base64url').toString(); if (!nameOk(u)) return null; const e = await read(u); if (!e) return null; const want = token(e.rec).split('.')[1];
  return sig.length === want.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want)) ? { u: e.rec.u, id: 'u' + mac('board:' + u.toLowerCase()).slice(0, 12) } : null;
}
export const load = async u => { const e = await read(u); return { rev: e.rec.rev, keys: e.rec.keys }; };
export function save(u, rev, keys) {
  return inTurn(u, async () => { const e = await read(u); if (rev !== e.rec.rev) return { c: 409, rev: e.rec.rev }; try { await write({ ...e.rec, rev: rev + 1, keys }, e.sha); } catch (x) { if (x.big) return { c: 413 }; throw x; } return { c: 200, rev: rev + 1 }; });
}
