// The hand drum. He holds it up in his left hand, the stick is in his right, one steady beat, and he bounces on it. Drum and stick are existing models (Polyfork), see ballpack.py.
import * as THREE from 'three';
import { geo } from './capsule.js';
const V = THREE.Vector3, a = new V(), b = new V(), c = new V(), n = new V(), L = new V(), R = new V(), F = new V(), S = new V(), U = new V(), Z = new V(0, 0, 1), sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
// how far the stick is off the skin: 0 on the beat, away quickly, and back a little faster than it went
export const swing = bt => { const u = bt - Math.floor(bt); return u < .55 ? sm(u / .55) : 1 - Math.pow((u - .55) / .45, 2); };
let mat; export class HandDrum {
  constructor() { mat ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide, emissive: '#8a7358', emissiveIntensity: .55 }); this.g = new THREE.Group(); this.d = new THREE.Mesh(geo('drum'), mat); this.s = new THREE.Mesh(geo('stick'), mat); this.d.castShadow = this.s.castShadow = true; this.g.add(this.d, this.s); this.beat = -1; }
  // where his two hands are, in the world
  hand(h, i, o) { if (h.A) { const A = h.A[i], g = h.body; return g.localToWorld(o.copy(A.W).addScaledVector(A.D, .5)); } if (h.fins) return o.copy(h.root.getWorldPosition(o)).addScaledVector(S, (i ? -1 : 1) * this.r * 1.13).addScaledVector(U, this.r * (-.1 + (i ? this.up : 0))).addScaledVector(F, this.r * .5); if (h.B && h.B.LeftFrontFoot) return h.B[i ? 'RightFrontFoot' : 'LeftFrontFoot'].getWorldPosition(o); return h.bn[i ? 10 : 8].localToWorld(o.set(0, -.2, .06)); }
  update(h, fq, rad, bt, k) {
    this.g.visible = k > .02; if (!this.g.visible) return; this.r = rad; const w = swing(bt), D = rad * .48 * k; this.up = .1 * w; F.set(0, 0, 1).applyQuaternion(fq); S.set(1, 0, 0).applyQuaternion(fq); U.set(0, 1, 0).applyQuaternion(fq); h.root.updateMatrixWorld(true); this.hand(h, 0, L); this.hand(h, 1, R);
    /* the skin looks forward and a bit across to the hand with the stick */ n.copy(F).multiplyScalar(.8).addScaledVector(S, -.62).addScaledVector(U, -.08).normalize(); b.copy(L).addScaledVector(n, D * .3 + rad * (h.A ? .3 : .24)).addScaledVector(U, -D * .05); /* behind it, his hand; and for him with fins the drum sits further in front */ if (h.fins) b.addScaledVector(S, -rad * .3).addScaledVector(F, rad * .2); this.d.position.copy(b); this.d.scale.setScalar(D); this.d.quaternion.setFromUnitVectors(Z, n);
    /* the stick runs from his hand to a spot on the skin, and comes off it between the beats */ c.copy(b).addScaledVector(S, -D * .3).addScaledVector(U, -D * .12).addScaledVector(n, D * .18 + w * rad * .75).addScaledVector(U, w * rad * .34); a.copy(c).sub(R); const l = a.length() || 1; a.multiplyScalar(1 / l); const len = (l + rad * .24) * k; this.s.scale.set(rad * 1.5 * k, rad * 1.5 * k, len); this.s.quaternion.setFromUnitVectors(Z, a); this.s.position.copy(c).addScaledVector(a, -len * .5);
  }
}
