// The road of the day: made from the date, so it is the same road for everybody, by the maker the level creator uses. And the board with everybody's best times.
import { stitch, lift, span, LOOKS, LIGHTS } from './track-draw.js';
export const dayNo = s => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5);
const TURN = [['chil', 'lan'], ['pad', 'gap', 'loop', 'swing'], ['crate', 'spin', 'wall', 'boost']];
export function roadOf(day) { // day: '2026-12-27'
  let s = (dayNo(day) * 48271 + 1234567) % 2147483647; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 9; i++) r(); const n = dayNo(day), q = [[0, 0]]; let x = 0, z = 0, h = r() * 6.28, c = 0, w = 0; const steps = 270 + r() * 70 | 0;
  for (let i = 0; i < steps; i++) { if (i % 12 === 0) { c = (r() - .5) * .19 - Math.sign(w) * Math.max(0, Math.abs(w) - 2.2) * .05; } h += c; w += c; x += Math.cos(h) * 4; z += Math.sin(h) * 4; q.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]); }
  let p = stitch([], q); for (let k = 0; k < 4; k++) p = lift(p, 20 + r() * (p.length - 40) | 0, (r() - .35) * 26, 24 + r() * 26); const o = [], L = span(p); let k = 0; for (let u = 60; u < L - 80; u += 42 + r() * 34) { const T = TURN[k % 5 === 1 || k % 5 === 3 ? 1 : k % 5 === 4 ? 2 : k % 5 === 2 ? 0 : r() < .5 ? 0 : 2]; o.push([T[r() * T.length | 0], u | 0, Math.round((r() - .5) * 60) / 10]); k++; } let seen = 0; for (const e of o) if (e[0] === 'lan' && ++seen > 3) e[0] = 'chil'; for (const e of o) if (!seen && e[0] === 'chil') { e[0] = 'lan'; seen = 1; }
  return { n: "Today's road", look: LOOKS[n % 6][0], light: LIGHTS[(n * 5 + 2) % 6][0], tr: 1 + n % 2, p, o, daily: day };
}
export function board(c) { // c: { rows: [[name, [{ v, m } | null, ...]]], pics: [html, html, html] }
  return `<table><thead><tr><th scope="col">Level</th>${c.pics.map(q => `<th scope="col">${q}</th>`).join('')}</tr></thead><tbody>${c.rows.map(([n, v]) => `<tr><th scope="row">${n}</th>${v.map(q => `<td>${q ? `${q.m ? `<i class="md${q.m}">${c.medal}</i>` : ''}${q.v}` : '<span aria-label="no time yet">–</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
