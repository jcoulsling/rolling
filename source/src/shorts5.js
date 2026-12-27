// Set pieces for the short stages, so they are not all driving along: rope swings, wall runs, bouncing off walls, gliding.
// One goes in before the finish of most stages, two in the later places. The boss roads are left clear.
const s = t => (t.side = -(t.side || -1)); // left, then right
const PIECE = {
  zig: t => { t.go(12).cp(); t.go(8); t.zig(3, 34, 4); t.go(14).chil(5); },
  whip: t => { t.go(12).cp(); t.go(8); t.round(170, 14, 3); t.go(14).chil(5); t.round(120, 14, -3); t.go(10); },
  swing: t => { t.go(12).cp(); t.go(8); t.swings(3, -4, 32); t.go(14).chil(5); },
  walls: t => { const d = s(t); t.go(12).cp(); t.go(16); t.wall(46, 90, d).chil(12, { off: 16, step: 4 }); t.go(14); t.wall(46, 90, -d).chil(12, { off: 16, step: 4 }); t.go(16); },
  bend: t => { const d = s(t); t.go(12).cp(); t.go(16); t.wall(56, 100, d, { bend: 90 * d }).chil(14, { off: 16, step: 4 }); t.go(18); },
  glide: t => { t.go(10).cp(); t.sail(190, 30); t.go(12); },
  bounce: t => { t.go(10).cp(); t.go(20); (t.bounces ||= []).push(t.L.length); t.go(300, { w: 11.5 }).chil(8, { wave: 3 }); t.go(30); },
};
export const PLUS = {
  a1: 'bounce', a2: 'walls', a3: 'swing', a4: 'zig walls', a5: 'bend', a6: 'glide', a7: 'whip',
  b1: 'walls', b2: 'zig', b3: 'bounce', b4: 'glide', b5: 'swing', b6: 'bend', b7: 'whip',
  c1: 'bounce', c2: 'zig', c3: 'walls', c4: 'swing', c5: 'glide', c6: 'whip', c7: 'bend',
  d1: 'walls bounce', d2: 'zig', d4: 'whip bounce', d5: 'bend', d6: 'swing', d7: 'glide',
  e1: 'bounce zig', e2: 'walls', e4: 'whip', e5: 'swing', e6: 'bend', e7: 'glide',
  f1: 'zig walls', f2: 'swing bounce', f3: 'whip bend', f4: 'walls glide', f5: 'bounce zig', f6: 'bend swing', f7: 'glide whip',
  g1: 'swing walls', g2: 'bounce whip', g3: 'zig glide', g4: 'bend bounce', g5: 'zig', g6: 'walls zig', g7: 'glide bend',
  h1: 'zig bend', h2: 'walls swing', h3: 'bounce glide', h4: 'whip walls', h5: 'swing bend', h6: 'bounce zig', h7: 'glide whip',
  i1: 'zig', i2: 'walls bounce', i3: 'whip', i4: 'walls', i5: 'bounce glide', i6: 'zig walls', i7: 'swing',
  j1: 'bounce swing', j2: 'walls whip', j3: 'zig glide',
};
export function plus(t, id) { for (const k of (PLUS[id] || '').split(' ')) if (k) PIECE[k](t); }
