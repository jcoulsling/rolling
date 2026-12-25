// UI kit for Chongqing Roll: the drawn icons, the stage data the screens need, and the small bits of markup they share.
// Art direction: the city's own wayfinding. White enamel station signs, a route line in the stage's colour, and floor numbers.
import { STAGES, buildStage } from './levels.js';

// ---------- icons. Solid shapes on a 48 grid. Strokes painted with var(--cut,#0b2126) carve into the shape.
const S = (d, w = 5, x = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const F = d => `<path d="${d}" fill="currentColor"/>`;
const X = (d, w = 3) => `<path d="${d}" fill="none" stroke="var(--cut,#0b2126)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const wrap = (b, c = '') => `<svg class="i ${c}" viewBox="0 0 48 48" aria-hidden="true">${b}</svg>`;
const P = {
  // a curled body cutting the air
  1: F('M29 9a15 15 0 1 1-6.500 28.500L4 38.500l12.500-5.200L2 30l13-3L6 20l10.500.8A15 15 0 0 1 29 9z') + X('M29 24.500a2.300 2.300 0 1 1-2.200 2.900c-.8-4 2-6.900 5.200-6.400 4 .6 6 4 5.200 7.600-1 4.400-5 6.500-9 5.900', 3.1),
  // a tail hooked round a rail
  2: S('M27 45c8-6 14-15 13-25.500C39 8.500 28 2 17.500 5 7 8 3.500 19 8.500 27c4.500 7 15 8 20 2 4-5 2.500-12-3-14.500', 6.4) + '<circle cx="19.500" cy="18.500" r="4.600" fill="currentColor"/>',
  // an anvil: the heavy one
  3: F('M3 13.500h9.500V10H45v8.500c-7.500 0-12.500 3-14 8.500-.7 2.600.5 5 3 6.500H37V41H12v-7.500h3.500c3-1.600 3.800-4 3-6.500-.3-1-.9-1.900-1.700-2.700C10.500 24 4.500 20.500 3 13.500z') + X('M17 16.500h21', 2.600),
  // a body pushing outward at both corners
  9: '<circle cx="24" cy="24" r="9.500" fill="currentColor"/>' + F('M27 4h17v17l-5.700-5.700-4.300 4.300-5.600-5.600 4.300-4.300zM21 44H4V27l5.700 5.700 4.300-4.300 5.600 5.600-4.300 4.300z'),
  hand: F('M20 5a4 4 0 0 1 8 0v15l9.500 2.200c3 .7 4.800 3 4.400 6l-1.600 10.600c-.4 2.900-2.600 5.200-5.900 5.200H23c-2 0-3.800-.8-5.200-2.300L7.500 30.600c-1.400-1.500-1-3.600.6-4.600 1.600-1 3.600-.8 5 .4L20 32z'),
  // an open mouth, the tongue thrown at a ring
  tongue: '<circle cx="36" cy="12" r="7.400" fill="none" stroke="currentColor" stroke-width="4.600"/>' + F('M2.500 24.500C10 18.500 20 20.500 23 27c.6 1.300-.2 2.400-1.500 2.700L13 32l10 5.600c1.200.7 1.500 2 .6 3C18 46.500 9 47.500 2.500 44.500z') + '<circle cx="10" cy="26.500" r="2.300" fill="var(--cut,#0b2126)"/>' + S('M15 32.800C27 34 32.500 28 33.300 20.500', 4.400),
  // thrown up off a springy road
  4: F('M22.400 3.700a2.200 2.200 0 0 1 3.200 0l14.200 15.500c1.300 1.400.300 3.700-1.600 3.700H31v8.200c0 1.200-1 2.200-2.200 2.200h-9.600c-1.200 0-2.200-1-2.200-2.200v-8.200H9.800c-1.900 0-2.900-2.300-1.600-3.700z') + S('M4.500 35.500C12 46 36 46 43.500 35.500', 5),
  // a bubble riding on water
  5: '<circle cx="24" cy="19" r="13.500" fill="none" stroke="currentColor" stroke-width="4.600"/>' + S('M17 18.500a7.500 7.500 0 0 1 6-6.300', 3.400) + S('M3 41c3.500-3.600 7-3.600 10.500 0s7 3.600 10.500 0 7-3.600 10.500 0 7 3.600 10.500 0', 4.600),
  // a feather
  6: F('M42.500 4.500C25 5 11 14 9.500 31.500l-5 9.500c-1 2.200 2 3.800 3.200 1.700l4.800-8C28 36 41.500 25 42.500 4.500z') + X('M12 35C17 25.500 23 19 32 13.500M20.500 23.800l.6-7M27.500 25l-7-.9M34 18l-6.400-1', 2.700),
  // a ball coming apart into slices
  7: F('M22 7.200v33.600A17 17 0 0 1 22 7.200zM26 7.100c1.300.1 2.600.4 3.800.8v32.200c-1.200.4-2.500.7-3.800.8zM33.600 9.700c.9.500 1.700 1.100 2.500 1.800v25c-.8.7-1.600 1.300-2.500 1.800zM39.600 15.500c.5 1 .9 2 1.200 3v11c-.3 1-.7 2-1.200 3zM44 20.500h1.600v7H44z'),
  // pufferfish: blow up, go flat, and the three upgrades
  up: F('M24 9.500l2.500-6 2 6.400 5.200-4.100-.4 6.600 6.500-1.300-3.100 5.700 6.500 1.500-5.200 4L44.500 25l-6.300 2.200 4.300 5-6.600.3 2 6.300-6.200-2.400-.9 6.600-5-4.300-3.800 5.500-2-6.300-5.900 3.200.5-6.600-6.600.6 3.200-5.800-6.300-2 5.400-3.900-5-4.300 6.600-1.100-2.500-6.100 6.400 1.800-.1-6.600 5.300 4z') + '<circle cx="18.500" cy="21" r="3" fill="var(--cut,#0b2126)"/><circle cx="29.500" cy="21" r="3" fill="var(--cut,#0b2126)"/>' + '<circle cx="24" cy="29" r="2.700" fill="none" stroke="var(--cut,#0b2126)" stroke-width="2.400"/>',
  down: F('M4.500 24c7-6.500 21-7.600 30.500-1.400l7.600-4.700c1.300-.8 2.500.3 2 1.600L42.800 24l1.800 4.500c.5 1.300-.7 2.400-2 1.600L35 25.400C25.500 31.600 11.500 30.500 4.500 24z') + '<circle cx="13" cy="22.700" r="1.900" fill="var(--cut,#0b2126)"/>' + S('M24 3.500v8.200M19.500 8l4.500 4.700L28.500 8M24 44.500v-8.200M19.500 40l4.500-4.700 4.500 4.700', 3.600),
  11: F('M3 38C18 36 30 28 38 13l-6 1.600c-2 .5-3-1.600-1.500-2.900L42 3.500c1-.7 2.300-.1 2.500 1.100L46 18.500c.2 2-2.200 2.600-3 .9l-2-4.400C33 31 20 40 3.500 41.500 1.500 41.600 1.300 38.300 3 38z') + S('M4 27c6-1 11-3.300 15-7M6 17c3-.7 5.500-2 8-4', 3.600),
  12: '', 13: F('M16 24c5-6.500 14-7 21-2.200l6-3.800c1.300-.8 2.500.3 2 1.600L43.500 24l1.500 4.400c.5 1.300-.7 2.400-2 1.600l-6-3.800c-7 4.800-16 4.300-21-2.200z') + '<circle cx="22.500" cy="22.800" r="1.800" fill="var(--cut,#0b2126)"/>' + S('M3 24h7M6 15h12M6 33h12', 3.600),
  // small marks
  nug: '<path d="M9 31l4-13 11-7 12 4 6 12-5 11-14 5-11-4z" fill="#f2b01e"/><path d="M13 18l11-7 3 11-9 5zM27 22l9-7 6 12-9 3z" fill="#ffd968"/><path d="M18 27l9-5 6 8-3 8-7 5-11-4z" fill="#d98d12"/>',
  chil: '<path d="M33 13c5.500 12-4 29-28 30.500C17 38 18 27 21.500 18 24 11.500 31 9 33 13z" fill="#ff4a33"/><path d="M27.500 11.500C28 6 31 3.500 36.500 3M22 15.500c2-5 9-7 12.500-1.500" fill="none" stroke="#57c24e" stroke-width="4.500" stroke-linecap="round"/>',
  lan: F('M17 8h14v3.500c7 1.700 11 6.700 11 12s-4 10.300-11 12V39H17v-3.500C10 33.800 6 28.800 6 23.500s4-10.300 11-12zM22 3h4v5h-4zM22.200 39h3.600v7h-3.600z') + X('M18.500 14.500c-3 5.500-3 12.500 0 18M29.500 14.500c3 5.500 3 12.500 0 18', 2.600),
  flag: F('M10 4h5v40h-5zM17 7c8-4 14 4 24 0v19c-10 4-16-4-24 0z'), clock: F('M20 2h8v5h-8z') + '<circle cx="24" cy="27" r="17" fill="currentColor"/>' + X('M24 16.500V27l6 4.500', 4),
  heart: F('M24 42C10 32 4 25 4 16.500 4 10 9 6 14 6c4.500 0 8 2.500 10 6 2-3.500 5.500-6 10-6 5 0 10 4 10 10.500C44 25 38 32 24 42z'),
  lock: '<path d="M15 22v-6.500a9 9 0 0 1 18 0V22" fill="none" stroke="currentColor" stroke-width="5"/>' + F('M9 21h30v22H9z'),
  pause: F('M13 9h7v30h-7zM28 9h7v30h-7z'), back: S('M29 9L14 24l15 15', 5.500), mic: F('M24 3a7.500 7.500 0 0 1 7.500 7.500v12a7.500 7.500 0 0 1-15 0v-12A7.500 7.500 0 0 1 24 3z') + S('M10 22c0 8 6 14 14 14s14-6 14-14M24 37v7', 4.200),
  snd: F('M5 17h9l12-10v34L14 31H5z') + S('M33 17c3.500 4 3.500 10 0 14M39 11c7 7.500 7 18.500 0 26', 4), mute: F('M5 17h9l12-10v34L14 31H5z') + S('M33 18l11 12M44 18L33 30', 4),
};
P[12] = P.up;
export const icon = (k, c) => wrap(P[k], c);

// ---------- per power paint: d = deep field behind it, o = what sits on top of the full colour
export const PAINT = { 8: ['#806000', '#0b2126'], 1: ['#8c1f16', '#fff'], 2: ['#92480c', '#0b2126'], 3: ['#465563', '#0b2126'], 9: ['#8f2457', '#0b2126'], up: ['#7d3c06', '#0b2126'], down: ['#0d5a80', '#0b2126'], tongue: ['#a01f3c', '#fff'], 4: ['#0e6136', '#0b2126'], 5: ['#0c4f8a', '#fff'], 6: ['#37349a', '#fff'], 7: ['#64248c', '#fff'], 11: ['#92480c', '#0b2126'], 12: ['#8f2457', '#fff'], 13: ['#0d5a80', '#0b2126'] };
// each stage is a line
export const LINE = ['#f0522f', '#f0a01e', '#17a267', '#e2467a', '#2f86d6', '#9a5ae8', '#d9a11e'], ELINE = '#17a2a8';

// ---------- the road's real shape, start to finish: distance across, height up
const prof = {};
export function route(i, w = 340, h = 84) {
  if (!prof[i]) { const t = buildStage(i), L = t.lanes[0], n = L.length, pts = []; for (let k = 0; k < n; k += 3) pts.push([L[k].s, L[k].p.y]); const near = p => { let b = 0, d = 1e9; for (let k = 0; k < n; k += 2) { const q = L[k].p.distanceToSquared(p); if (q < d) { d = q; b = k; } } return [L[b].s, L[b].p.y]; };
    prof[i] = { pts, len: L[n - 1].s, lan: t.items.filter(o => o.kind === 'lantern').map(o => near(o.p)), cps: t.cps.slice(1).map(c => [L[c.i].s, L[c.i].p.y]) }; }
  const p = prof[i], ys = p.pts.map(q => q[1]), lo = Math.min(...ys), hi = Math.max(...ys), m = 7, X = s => (m + s / p.len * (w - 2 * m)).toFixed(1), Y = y => (h - m - (y - lo) / Math.max(30, hi - lo) * (h - 2 * m)).toFixed(1);
  const d = 'M' + p.pts.map(q => X(q[0]) + ' ' + Y(q[1])).join('L'), end = p.pts[p.pts.length - 1];
  return { len: Math.round(p.len), climb: Math.round(end[1] - p.pts[0][1]), n: p.lan.length, svg: got => `<svg class="prof" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path class="cas" d="${d}"/><path class="lin" d="${d}"/>${p.cps.map(c => `<circle class="cp" cx="${X(c[0])}" cy="${Y(c[1])}" r="2.600"/>`).join('')}<circle class="st" cx="${X(0)}" cy="${Y(p.pts[0][1])}" r="5"/><circle class="st" cx="${X(end[0])}" cy="${Y(end[1])}" r="5"/>${p.lan.map((c, k) => `<g class="ln${got && got.includes(k) ? ' got' : ''}" transform="translate(${X(c[0])} ${Math.max(9, Y(c[1]) - 11)})"><path d="M0-6.500L6.500 0 0 6.500-6.500 0z"/></g>`).join('')}</svg>` };
}

// a white enamel station sign: the one solid button on any screen
export const sign = (label, name = '', zh = '') => `<span class="sg"><small>${label}</small><b>${name}</b>${zh ? `<i lang="zh">${zh}</i>` : ''}</span><span class="ln"></span>`;
// what a stage has paid out so far. Three marks: finished, all lanterns, under the star time
export function marks(i, save, tot = 3) { const s = STAGES[i], b = ['c', 'p'].map(k => save.best[s.id + k]).filter(Boolean); return [(save.stars[s.id] || 0) > 0, (save.lan[s.id] || []).length >= tot, b.length > 0 && Math.min(...b) <= s.par]; }

// the face of the speedometer, on a 132 grid
export function gauge() { const at = (v, r) => { const a = (v / 160 * 270 - 135) * Math.PI / 180; return (66 + Math.sin(a) * r).toFixed(1) + ' ' + (66 - Math.cos(a) * r).toFixed(1); }; let lo = '', hi = '', n = ''; for (let v = 0; v <= 160; v += 5) { if (v % 20) lo += `M${at(v, 58)}L${at(v, v % 10 ? 54 : 51)}`; else hi += `M${at(v, 58)}L${at(v, 48)}`; if (v % 40 === 0) { const [x, y] = at(v, 36).split(' '); n += `<text x="${x}" y="${+y + 6}">${v}</text>`; } } return `<svg viewBox="0 0 132 132" aria-hidden="true"><circle class="rim" cx="66" cy="66" r="63"/><circle class="face" cx="66" cy="66" r="63"/><path class="hot" d="M${at(130, 55)}A55 55 0 0 1 ${at(160, 55)}"/><path class="tk" d="${lo}"/><path class="tm" d="${hi}"/>${n}<text class="un" x="66" y="112">km/h</text></svg>`; }

// the coach's three moves, drawn
export const coach = (k, ch) => k === 'slash' ? `<div class="st slash"><i class="cut"></i>${icon('hand', 'hand')}</div><p>${ch === 'p' ? 'Slash, slash, slash' : 'Slash to go'}</p>` : k === 'tap' ? `<div class="st tap"><u></u>${icon('hand', 'hand')}</div><p>${ch === 'p' ? 'Tap to puff up or go flat' : 'Tap to jump'}</p>` : k === 'duck' ? `<div class="st slash duck"><i class="cut"></i>${icon('hand', 'hand')}</div><p>Swipe back to duck</p>` : `<div class="st wear"><b class="ball"></b><div class="pt"><s></s><b>${icon(1)}</b></div></div><p>Touch a power to wear it</p>`;
