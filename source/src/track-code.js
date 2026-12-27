// What a drawn track is made of and how it is written into a link. No drawing in here: the server reads tracks with it too.
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
export const LOOKS = [['mist', 'Rooftops'], ['gold', 'Old town'], ['green', 'Monorail'], ['dusk', 'Red tiles'], ['dawn', 'Hill stairs'], ['neon', 'Highway']];
export const LIGHTS = [['mist', 'Day'], ['dawn', 'Morning'], ['dusk', 'Sunset'], ['neon', 'Neon night'], ['gold', 'Lantern night'], ['dust', 'Hot haze']];
export const THINGS = [{ k: 'chil', n: 'Chillies', ic: 'chil' }, { k: 'lan', n: 'Lantern', ic: 'lan' }, { k: 'boost', n: 'Boost', ic: 'bolt', len: 22 }, { k: 'pad', n: 'Jump pad', ic: 'pad', len: 56 }, { k: 'gap', n: 'Gap', ic: 'gap', len: 40 }, { k: 'loop', n: 'Loop', ic: 'loop', len: 60 }, { k: 'swing', n: 'Swing', ic: 'tongue', len: 72 }, { k: 'crate', n: 'Crate', ic: 'crate' }, { k: 'spin', n: 'Spinner', ic: 'again' }, { k: 'wall', n: 'Brick wall', ic: 'wall', len: 34 }, { k: 'cp', n: 'Checkpoint', ic: 'flag' }];
export const MAXLEN = 2600, MINLEN = 120;
export const D2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), FALL = .04, R1 = v => Math.round(v * 10) / 10;
export function space(p, d = 4) { if (p.length < 2) return p; const o = [p[0]]; let need = d; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = D2(a, b); let u = 0; while (l - u >= need) { u += need; need = d; const f = u / l; o.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]); } need -= l - u; } if (D2(o[o.length - 1], p[p.length - 1]) > d * .5) o.push(p[p.length - 1]); return o.map(q => q.map(R1)); }
export const span = p => { let l = 0; for (let i = 1; i < p.length; i++) l += D2(p[i], p[i - 1]); return l; };
// ---------- a track in a link: a version, look, light, traffic, then small steps from point to point (8 m apart, half metres), the things, the name
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const enc = u => { let s = ''; for (let i = 0; i < u.length; i += 3) { const v = u[i] << 16 | (u[i + 1] || 0) << 8 | (u[i + 2] || 0); s += B64[v >> 18] + B64[v >> 12 & 63] + (i + 1 < u.length ? B64[v >> 6 & 63] : '') + (i + 2 < u.length ? B64[v & 63] : ''); } return s; };
const dec = s => { const o = []; for (let i = 0; i < s.length; i += 4) { const c = [0, 1, 2, 3].map(k => B64.indexOf(s[i + k] || 'A')); if (c.some(v => v < 0)) throw 0; const v = c[0] << 18 | c[1] << 12 | c[2] << 6 | c[3]; o.push(v >> 16); if (i + 2 < s.length) o.push(v >> 8 & 255); if (i + 3 < s.length) o.push(v & 255); } return o; };
export function pack(d) {
  const p = space(d.p, 8), o = [1, LOOKS.findIndex(q => q[0] === d.look), LIGHTS.findIndex(q => q[0] === d.light), d.tr, p.length >> 8, p.length & 255]; let x = 0, z = 0, y = 0; const x0 = p[0][0], z0 = p[0][1], y0 = p[0][2], c = v => cl(Math.round(v), -127, 127) + 128;
  for (const q of p) { const a = c((q[0] - x0 - x) * 2), b = c((q[1] - z0 - z) * 2), e = c((q[2] - y0 - y) * 8); x += (a - 128) / 2; z += (b - 128) / 2; y += (e - 128) / 8; o.push(a, b, e); }
  o.push(d.o.length); for (const q of d.o) { const u = Math.round(q[1] / 2); o.push(THINGS.findIndex(k => k.k === q[0]), u >> 8, u & 255, c(q[2] * 20)); } o.push(...new TextEncoder().encode(d.n.slice(0, 24))); return enc(o);
}
export function unpack(s) { // it comes from somebody else, so nothing in it is taken on trust
  try { if (s.length > 9000) return null; const b = dec(s); if (b[0] !== 1) return null; const look = LOOKS[b[1]], light = LIGHTS[b[2]], n = b[4] << 8 | b[5]; if (!look || !light || b[3] > 2 || n < 2 || n > 420 || b.length < 7 + n * 3) return null; const p = []; let x = 0, z = 0, y = 100, k = 6; for (let i = 0; i < n; i++, k += 3) { x += (b[k] - 128) / 2; z += (b[k + 1] - 128) / 2; y += (b[k + 2] - 128) / 8; p.push([x, z, y]); }
    const m = b[k++], o = []; if (b.length < k + m * 4) return null; for (let i = 0; i < m; i++, k += 4) if (THINGS[b[k]]) o.push([THINGS[b[k]].k, (b[k + 1] << 8 | b[k + 2]) * 2, (b[k + 3] - 128) / 20]); const q = space(p); if (span(q) > MAXLEN + 60) return null; return { n: new TextDecoder().decode(new Uint8Array(b.slice(k, k + 72))).slice(0, 24) || 'Track', look: look[0], light: light[0], tr: b[3], p: q, o };
  } catch { return null; }
}
