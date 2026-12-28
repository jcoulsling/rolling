// Street skate's course: the skatepark's bowl, stretched into a winding run downhill. He rides it as if it were straight (x across, y up, z along);
// bend() then lays him, the board, the camera and everything that stands here along the curve.
import * as THREE from 'three';
const V = THREE.Vector3, D = Math.PI / 180;
export const RUN = 2400, HALF = RUN / 2, FINISH = HALF - 95, WIDE = 8, LANE = 5;
// [metres, degrees it turns, slope]
const SEG = [[80, 0, -.07], [110, 50, -.05], [60, 0, -.16], [130, -100, -.04], [60, 0, -.13], [130, 100, -.04], [70, 0, .05], [110, -90, -.08], [60, 0, -.18], [120, 70, -.04], [70, 0, -.1], [100, -70, -.03], [80, 0, -.09], [160, 110, -.03], [60, 0, .05], [90, -50, -.09], [70, 0, -.15], [150, -90, -.03], [60, 0, .04], [140, 105, -.05], [80, 0, -.14], [120, -70, -.03], [90, 35, -.05], [100, 0, 0]];
const raw = d => { let a = 0; for (const [n, t, s] of SEG) { if (d < a + n) return [d < 0 ? 0 : t * D / n, s]; a += n; } return [0, 0]; }, W = 14, K = [], SL = [];
for (let d = 0; d <= RUN; d++) { let k = 0, s = 0; for (let j = -W; j <= W; j++) { const q = raw(Math.max(0, d + j)); k += q[0]; s += q[1]; } K.push(k / (2 * W + 1)); SL.push(s / (2 * W + 1)); }
const PX = [0], PY = [0], PZ = [0], TH = [0]; for (let d = 1; d <= RUN; d++) { const th = TH[d - 1] + K[d - 1], c = Math.sqrt(1 - SL[d] ** 2); TH.push(th); PX.push(PX[d - 1] + Math.sin(th) * c); PY.push(PY[d - 1] + SL[d]); PZ.push(PZ[d - 1] + Math.cos(th) * c); }
export const FALL = -PY[RUN], org = new V(); const ix = z => Math.max(0, Math.min(RUN - .001, z + HALF)), mix = (A, d) => { const i = d | 0; return A[i] + (A[i + 1] - A[i]) * (d - i); };
export const curve = z => mix(K, ix(z)), slope = z => mix(SL, ix(z));
const X = new V(), U = new V(), T = new V(), M = new THREE.Matrix4();
function frame(z) { const d = ix(z), th = mix(TH, d), s = mix(SL, d), c = Math.sqrt(1 - s * s); T.set(Math.sin(th) * c, s, Math.cos(th) * c); X.set(Math.cos(th), 0, -Math.sin(th)); U.crossVectors(T, X); return d; }
export function bend(p) { const d = frame(p.z), x = p.x, y = p.y, o = p.z + HALF - d; return p.set(mix(PX, d), mix(PY, d), mix(PZ, d)).add(org).addScaledVector(X, x).addScaledVector(U, y).addScaledVector(T, o); }
export function turn(z, q) { frame(z); return q.setFromRotationMatrix(M.makeBasis(X, U, T)); }

// ---- what stands on it. One row every 44 m, one letter for each of the three lanes: r rail, l ledge, b bench, k a ramp with something to jump, s speed strip, c chillies.
// < and > put chillies high on that wall, ^ over both lips
const ROWS = ['csc', 'r.l>', '.k.', 's.r<', 'k.b', '.s.^', 'lkl', 'r.k', 'csc<', '.r.>', 'k.k', 's.s^', 'bkr', '.l.<', 'k.r', 'csc>', 'rkr', '.s.^', 'l.k', 'k.l', 's.s', '.k.<',
  'r.r', 'csc^', 'k.k', '.b.>', 's.l', 'lk.', 'r.s<', 'k.k', '.s.^', 'brb', '.k.>', 'l.r', 's.k', 'csc<', 'k.l', 'rkr', '.s.^', 'k.b', 'l.k', '.r.>', 'sks', 'b.l', 'k.k', 'csc^', 'r.r', 'k.s', '.l.'];
const KIND = { r: ['srail', 1.35, 'Rail grind', 3, 18], l: ['ledge', 1.1, 'Ledge grind', 2.4, 16], b: ['bench', 1.1, 'Bench grind', 2.4, 14] }, JUMP = [['taxi', 1.9, 'Over the taxi'], ['stall', 1.6, 'Over the stall'], ['taxi', 1.9, 'Over the taxi'], ['yatai', 1.6, 'Over the stall']];
export const LINES = [], KICKS = [], SOLID = [], CHILS = [], STRIPS = [];
ROWS.forEach((r, n) => { const z = -HALF + 72 + n * 44; for (let i = 0; i < 3; i++) { const x = (1 - i) * LANE, k = r[i];
  if (KIND[k]) { const q = KIND[k]; LINES.push([q[0], x, z, z + q[4], q[1], q[2], q[3]]); for (const u of [.3, .6, .9]) CHILS.push([x, q[1] + 1.4, z + q[4] * u]); }
  else if (k === 'k') { const j = JUMP[KICKS.length % 4]; KICKS.push([x, z, 1]); SOLID.push([j[0], x, z + 13, j[1], j[2]]); CHILS.push([x, 5.2, z + 7], [x, 6.6, z + 13], [x, 5.6, z + 19]); }
  else if (k === 's') STRIPS.push([x, z, z + 12]); else if (k === 'c') for (const u of [0, 5, 10]) CHILS.push([x, 1.3, z + u]); }
  for (const g of [1, -1]) { if (r[3] === (g > 0 ? '<' : '>')) for (const [u, x, y] of [[0, 5, 2.4], [7, 6.8, 4.6], [14, 6.8, 4.6], [21, 5, 2.4]]) CHILS.push([g * (WIDE + x), y, z + u]); if (r[3] === '^') CHILS.push([g * (WIDE + 7), 10, z + 8], [g * (WIDE + 7), 11, z + 14]); } });
