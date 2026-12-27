// What he floats down under when he goes over the edge. Existing models only (Polyfork, see floatpack.py), one per player to choose, earned like the hats.
import * as THREE from 'three';
import FD from './floats-data.js';
export const FLOATS = [{ k: 'umbrella', n: 'Paper umbrella' }, { k: 'parasol', n: 'Beach umbrella', e: { s: 1 } }, { k: 'balloons', n: 'Balloons', e: { s: 3 } }, { k: 'kite', n: 'Kite', e: { s: 4 } }, { k: 'seed', n: 'Dandelion seed', e: { l: 4 } }, { k: 'hotair', n: 'Hot air balloon', e: { l: 5 } }, { k: 'plane', n: 'Scrap plane', e: { m: 4 } }];
export const floatOk = i => Number.isInteger(i) && i >= 0 && i < FLOATS.length ? i : 0;
const V = THREE.Vector3, G = {}, bin = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }; let MAT;
function geo(k) { if (G[k]) return G[k]; const d = FD[k], p = new Int16Array(bin(d.p)), c = new Uint8Array(bin(d.c)), P = new Float32Array(d.n * 9), C = new Float32Array(d.n * 9), t = new THREE.Color(); for (let i = 0; i < P.length; i++) P[i] = p[i] / 32767 * d.m; for (let i = 0; i < d.n; i++) { t.setRGB(c[i * 3] / 255, c[i * 3 + 1] / 255, c[i * 3 + 2] / 255, THREE.SRGBColorSpace); for (let j = 0; j < 3; j++) C.set([t.r, t.g, t.b], i * 9 + j * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); g.userData.keep = 1; return G[k] = g; }
export function floatMesh(i) { const m = new THREE.Mesh(geo(FLOATS[floatOk(i)].k), MAT ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide })); m.castShadow = true; m.frustumCulled = false; return m; }
const e = new THREE.Euler(), a = new V(), up = new V();
// opens over him with a bounce, then sways. t = seconds since it opened, r = how big he is
export class Float {
  constructor(i) { this.i = i; this.m = floatMesh(i); this.t = -1; }
  open(scene) { this.t = 0; scene.add(this.m); this.m.visible = true; }
  shut() { this.t = -1; this.m.visible = false; if (this.m.parent) this.m.parent.remove(this.m); }
  update(dt, p, r) { if (this.t < 0) return; this.t += dt; const t = this.t, k = t < .5 ? 1 - Math.pow(2, -13 * t) * Math.cos(t * 21) : 1; e.set(Math.sin(t * 2.3) * .16, t * (FLOATS[this.i].k === 'seed' ? 1.4 : .35), Math.sin(t * 1.9 + 1) * .2); this.m.rotation.copy(e); this.m.scale.set(r * Math.max(.02, k), r * Math.max(.02, .4 + .6 * k), r * Math.max(.02, k)); this.m.position.copy(p).add(a.set(0, r * .75, 0)); }
}
