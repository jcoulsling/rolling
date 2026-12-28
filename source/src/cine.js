// When the road does something you should see from the side (the funnel, the drop, the big turn on the rope), the camera steps back for it and then returns.
import * as THREE from 'three';
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
// A loop is watched from outside it, a little behind, so the whole ring is in the picture and nothing is in the way.
const spots = new WeakMap();
function loopView(sim, cam) {
  const L = sim.tr && sim.tr.lanes[sim.lane || 0]; if (!L || sim.sl || sim.tet) return null; let i = Math.min(L.length - 1, sim.idx + 3); if (!L[i].loop) i = sim.idx; if (!L[i] || !L[i].loop) return null;
  while (i > 0 && L[i - 1].loop) i--; let v = spots.get(L[i]);
  if (!v) { let j = i; const c = new THREE.Vector3(); while (j < L.length - 1 && L[j].loop) c.add(L[j++].p); c.divideScalar(j - i); const q = L[i], r = q.loop, side = Math.sign(L[j].p.clone().sub(q.p).dot(q.R)) || 1; v = { c, r, d: q.R.clone().multiplyScalar(side).addScaledVector(q.T, -.22).setY(0).normalize() }; spots.set(q, v); }
  const far = v.r * 2.95 / Math.max(.6, Math.min(1, cam.aspect * .85));
  return { cut: true, p: v.c.clone().addScaledVector(v.d, far).addScaledVector(Y, v.r * .5), l: v.c.clone().lerp(sim.p, .3) };
}
export function cine(st, sim, cam, dt) {
  const c = sim.dead ? null : sim.cine || loopView(sim, cam); // the loop is a straight cut both ways: swinging there would carry the camera through the track
  if (c && c.cut) { if (!st.cut) { st.cut = true; st.p = c.p.clone(); st.l = c.l.clone(); } st.k = 1; } else if (st.cut) { st.cut = false; st.k = 0; st.p = null; } st.k = Math.max(0, Math.min(1, (st.k || 0) + (c ? dt * 2.4 : -dt * 1.7))); if (c) { if (!st.p) { st.p = c.p.clone(); st.l = c.l.clone(); } else { const e = 1 - Math.exp(-dt * 4.5), g = 1 - Math.exp(-dt * 9); st.p.lerp(c.p, e); st.l.lerp(c.l, g); } } else if (st.k > 0 && st.p) st.l.lerp(sim.p, 1 - Math.exp(-dt * 6)); else st.p = null;
  if (!st.p || st.k <= 0) return; const k = st.k * st.k * (3 - 2 * st.k); cam.position.lerp(st.p, k); M.lookAt(cam.position, st.l, Y); cam.quaternion.slerp(Q.setFromRotationMatrix(M), k);
}
// the funnel itself, the hoops down the drop, and the mast that carries the ring
export function funnelMesh(f, mats, th, gy, boost) {
  const g = new THREE.Group(), N = 72, pts = [], K = 16, glow = new THREE.MeshBasicMaterial({ color: th.glow || '#ff8a3c' }), side = new THREE.MeshStandardMaterial({ color: th.side || '#555', roughness: .8, side: THREE.DoubleSide }), hot = new THREE.MeshBasicMaterial({ color: '#ff5fb8' });
  const at = x => [1.9 + (f.R - 1.9) * x, -f.D * (1 - x) ** 2]; const pos = [], uv = [], nor = [], n = new THREE.Vector3();
  const V = (i, j) => { const [r, y] = at(i / K), a = j / N * Math.PI * 2, s = 2 * f.D * (1 - i / K) / (f.R - 1.9); n.set(-Math.cos(a) * s, 1, -Math.sin(a) * s).normalize(); pos.push(Math.cos(a) * r, y, Math.sin(a) * r); nor.push(n.x, n.y, n.z); uv.push(i / K * 1.5, j / N * 14 + i / K * 1.2); };
  for (let i = 0; i < K; i++) for (let j = 0; j < N; j++) { V(i, j); V(i, j + 1); V(i + 1, j + 1); V(i, j); V(i + 1, j + 1); V(i + 1, j); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); const bowl = new THREE.Mesh(geo, mats.surf[boost]); bowl.receiveShadow = true; bowl.material.side = THREE.DoubleSide; g.add(bowl);
  for (let i = 0; i <= K; i++) { const [r, y] = at(i / K); pts.push(new THREE.Vector2(r + .3, y - .55)); } const shell = new THREE.Mesh(new THREE.LatheGeometry(pts, N), side); shell.castShadow = true; g.add(shell); const spout = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3, 32, 1, true), side); spout.position.y = -f.D - 1.6; g.add(spout);
  const ring = (r, y, t, m) => { const o = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 56).rotateX(Math.PI / 2), m); o.position.y = y; g.add(o); return o; }; ring(f.R + .15, .02, .24, glow); ring(2.2, -f.D - 3.1, .2, hot); const H = f.c.y - f.D - f.A.y; for (let y = 7; y < H - 3; y += 6) ring(2.7, -f.D - y, .13, hot); g.position.copy(f.c);
  const w = new THREE.Group(), box = (sx, sy, sz, p, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); o.position.copy(p); o.castShadow = true; w.add(o); return o; }, far = -f.rr * .55, top = f.A.clone().addScaledVector(f.S, far), post = new THREE.MeshStandardMaterial({ color: '#c23a26', roughness: .6 }); const h = top.y - gy + 3; const p = box(2.2, h, 2.2, top.clone().setY(gy + h / 2), post); p.rotation.y = Math.atan2(f.S.x, f.S.z); const ax = new THREE.Mesh(new THREE.CylinderGeometry(.45, .45, Math.abs(far), 12), post); ax.position.copy(f.A).lerp(top, .5); ax.quaternion.setFromUnitVectors(Y, f.S); w.add(ax);
  for (const a of [.6, 2.54, 3.74, 5.68]) { const c = Math.cos(a) * (f.R - 1), s = Math.sin(a) * (f.R - 1), q = new THREE.Vector3(f.c.x + c, 0, f.c.z + s), hh = f.c.y - 1.2 - gy; const l = new THREE.Vector3().subVectors(q, f.A), al = l.dot(f.S); if (al > -4) continue; box(1.1, hh, 1.1, q.setY(gy + hh / 2), side); }
  const o = new THREE.Group(); o.add(g, w); return o;
}
