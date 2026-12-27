// The pufferfish's mouth, as a real one has it: a low muzzle that grows out of the skin, thin lips, and a beak of four plates.
// It follows the round of his body, so it rolls with him. set(o): 0 at rest, 1 wide, 2 a round "o" (hurt).
import * as THREE from 'three';
const V = THREE.Vector3, CY = -.03, mix = (a, b, t) => a + (b - a) * t, a = new V();
const lift = (x, y) => { const t = Math.min(1, Math.hypot(x / .38, (y - CY) / .3)); return .085 * Math.cos(t * Math.PI / 2) ** 2; };
// a spot x, y on his front, h over the muzzle
const at = (x, y, h, o) => { const z = Math.sqrt(Math.max(.05, 1 - x * x - y * y)); return o.set(x, y, z).multiplyScalar(1 + lift(x, y) + h); };
const N = 48, B = 7, C = 7, D = 4;
const grid = (nu, nv, close) => { const ix = []; for (let j = 0; j < nv - 1; j++) for (let i = 0; i < (close ? nu : nu - 1); i++) { const p = j * nu + i, q = j * nu + (i + 1) % nu; ix.push(p, q, p + nu, q, q + nu, p + nu); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nu * nv * 3), 3)); g.setIndex(ix); g.userData.keep = 1; return g; };
export class PuffMouth {
  constructor(skin, parent) {
    const g = this.g = new THREE.Group(); parent.add(g); const nu = 40, nv = 14, m = grid(nu, nv, 1), P = m.attributes.position.array, O = new Float32Array(nu * nv * 3), n = nu * nv;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const t = (j + .02) / (nv - 1) , f = i / nu * 6.2832, x = Math.cos(f) * .38 * Math.min(1, t), y = CY + Math.sin(f) * .3 * Math.min(1, t), k = (j * nu + i) * 3; at(x, y, j === nv - 1 ? -.003 : .0015, a).toArray(P, k); a.set(x, y, Math.sqrt(1 - x * x - y * y)).toArray(O, k); }
    m.computeVertexNormals(); if (m.attributes.normal.getZ(nu * 3) < 0) { const I = m.index.array; for (let i = 0; i < I.length; i += 3) { const s = I[i]; I[i] = I[i + 2]; I[i + 2] = s; } m.computeVertexNormals(); }
    { const K = m.attributes.normal; for (let i = n - nu * 3; i < n; i++) { const w = (Math.floor(i / nu) - (nv - 3)) / 2; a.fromBufferAttribute(K, i).lerp(new V().fromArray(O, i * 3), .34 + w * .66).normalize(); K.setXYZ(i, a.x, a.y, a.z); } }
    m.setAttribute('aO', new THREE.BufferAttribute(O, 3)); m.setAttribute('aAO', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1)); g.add(new THREE.Mesh(m, skin));
    const mk = (g2, o) => { const q = new THREE.Mesh(g2, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, ...o })); g.add(q); return q; };
    this.hole = mk(grid(N, 7, 1), { color: '#35151a', roughness: .9 }); this.lips = mk(grid(N, B, 1), { vertexColors: true, roughness: .5 });
    const col = new Float32Array(N * B * 3), up = new THREE.Color('#a97f68'), lo = new THREE.Color('#cda58d'), c = new THREE.Color(); for (let j = 0; j < B; j++) for (let i = 0; i < N; i++) c.copy(lo).lerp(up, .5 + .5 * Math.max(-1, Math.min(1, Math.sin(i / N * 6.2832) * 4))).toArray(col, (j * N + i) * 3); this.lips.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.beak = [0, 1, 2, 3].map(() => mk(grid(C, D), { color: '#eadfc4', roughness: .3 })); this.o = -1; this.set(0);
  }
  set(o) {
    if (Math.abs(o - this.o) < .01) return; this.o = o; const e = Math.min(1, o), h = Math.max(0, o - 1), W = mix(mix(.12, .105, e), .09, h), H = mix(mix(.034, .064, e), .085, h), smile = mix(.024, .012, e) * (1 - h), open = H - .034, y0 = CY - open * .4;
    const rim = (f, d) => { const c = Math.cos(f), s = Math.sin(f), x = Math.sign(c) * Math.abs(c) ** .9 * (W + d * 1.15), y = y0 + s * (H + d) + smile * c * c * c * c - (s > 0 ? .008 * Math.exp(-(x * x) / .0012) * (1 - h) : 0); return [x, y]; };
    const L = this.lips.geometry, P = L.attributes.position.array; for (let j = 0; j < B; j++) { const u = j / (B - 1), hh = j === B - 1 ? -.004 : .004 + .028 * Math.sin(Math.min(1, u * 1.08) * Math.PI * .92 + .12); for (let i = 0; i < N; i++) { const [x, y] = rim(i / N * 6.2832, u * .052); at(x, y, hh, a).toArray(P, (j * N + i) * 3); } } L.attributes.position.needsUpdate = true; L.computeVertexNormals();
    const G = this.hole.geometry, Q = G.attributes.position.array; for (let i = 0; i < N; i++) { const [x, y] = rim(i / N * 6.2832, .006); for (let j = 0; j < 7; j++) at(x * j / 6, y0 + (y - y0) * j / 6, .006, a).toArray(Q, (j * N + i) * 3); } G.attributes.position.needsUpdate = true; G.computeVertexNormals();
    // two plates above and two below, their edges a little round, a seam between them
    this.beak.forEach((b, n) => { const up = n < 2, s = n % 2 ? 1 : -1, R = b.geometry.attributes.position.array, w = W * .8, line = up ? y0 + H - mix(.024, .032, e) : y0 - H + mix(.018, .024, e); for (let j = 0; j < D; j++) for (let i = 0; i < C; i++) { const u = i / (C - 1), x = s * (.0018 + u * w), f = Math.acos(Math.min(1, Math.abs(x) / W)), edge = rim(up ? f : -f, .012)[1], l2 = line + smile * (x / W) ** 4, bite = up ? Math.min(l2, edge) : Math.max(l2, edge); at(x, edge + (bite - edge) * j / (D - 1), .012 + .008 * Math.sin((j / (D - 1)) * 2.4) , a).toArray(R, (j * C + i) * 3); } b.geometry.attributes.position.needsUpdate = true; b.geometry.computeVertexNormals(); });
  }
  // there quickly, back slowly
  to(o, dt) { const k = o > this.o ? 22 : 9; this.set(this.o + (o - this.o) * (1 - Math.exp(-dt * k))); }
}
