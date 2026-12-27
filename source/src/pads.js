// Jump pads: a real trampoline let into the road. Its mat goes down under him and throws him, and shivers afterwards.
import * as THREE from 'three';
import PD from './pad-data.js';
const bin = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }; let BASE = null;
function base() { if (BASE) return BASE; const p = new Int16Array(bin(PD.p)), c = new Uint8Array(bin(PD.c)), P = new Float32Array(p.length), C = new Float32Array(p.length), t = new THREE.Color(); for (let i = 0; i < p.length; i++) P[i] = p[i] / 32767 * PD.m; for (let i = 0; i < p.length / 9; i++) { t.setRGB(c[i * 3] / 255, c[i * 3 + 1] / 255, c[i * 3 + 2] / 255, THREE.SRGBColorSpace); for (let j = 0; j < 3; j++) C.set([t.r, t.g, t.b], i * 9 + j * 3); } return BASE = { P, C }; }
export class Pad {
  constructor(l, color) { const b = base(), g = this.g = new THREE.BufferGeometry(); this.l = l; this.k = l.w * .46 / 1.8; g.setAttribute('position', new THREE.BufferAttribute(b.P.slice(), 3)); g.setAttribute('color', new THREE.BufferAttribute(b.C.slice(), 3)); g.computeVertexNormals(); const P = b.P, C = g.attributes.color, q = new THREE.Color(color); this.mat = [];
    for (let i = 0; i < P.length / 3; i++) { const r = Math.hypot(P[i * 3], P[i * 3 + 2]), y = P[i * 3 + 1]; if (y > .7 && r < 1.5 && y < .84) this.mat.push([i, y, Math.max(0, 1 - (r / 1.46) ** 2)]); if (y > .74 && r > 1.45) C.setXYZ(i, q.r, q.g, q.b); } // the pad round the edge wears the colour that works it
    const m = this.m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, side: THREE.DoubleSide, emissive: q, emissiveIntensity: .12 })); m.scale.set(this.k, this.k * .5, this.k); m.position.y = -.8 * this.k * .5 + .62; m.castShadow = m.receiveShadow = true; this.y = 0; this.t = 9; }
  set(y) { if (Math.abs(y - this.y) < .002) return; this.y = y; const p = this.g.attributes.position; for (const [i, y0, f] of this.mat) p.setY(i, y0 - y * f / (this.k * .5)); p.needsUpdate = true; }
  // d = how deep he is in it now (0 when nobody is), otherwise it rings down by itself
  update(dt, d) { if (d > 0) { this.t = 0; this.a = d; this.set(d); } else if (this.t < 1.4) { this.t += dt; this.set(-Math.min(.5, this.a || .5) * Math.exp(-3.4 * this.t) * Math.sin(this.t * 34)); } }
}
