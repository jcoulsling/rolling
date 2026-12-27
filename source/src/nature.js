// Scenery for the gorge, the winter and the underwater places: rock, trees and river bed set out along the road instead of the city.
import * as THREE from 'three';
import { kit, has } from './gfx.js';
export function nature(city, W) {
  const th = W.th, tr = city.tr, L = tr.lanes[0], r = city.r, gy = W.gy, kind = th.nature, mid = city.mid(); let far = 0; for (const s of L) far = Math.max(far, Math.hypot(s.p.x - mid.x, s.p.z - mid.z));
  const ground = new THREE.Mesh(new THREE.CircleGeometry(far + 420, 48), new THREE.MeshStandardMaterial({ color: th.ground, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.set(mid.x, gy + (kind === 'gorge' ? -3 : 0), mid.z); ground.receiveShadow = true; W.root.add(ground); W.water.visible = kind === 'gorge';
  // something standing on the ground that reaches up beside the road: never through it
  const stand = (k, x, z, h, rad, col) => { const lo = city.low(x, z, rad + 1.5); if (lo < 1e8) h = Math.min(h, lo - gy - 4); if (h < 3) return false; const b = kit(k).userData.b, bh = b[1][1] - b[0][1], bw = Math.max(b[1][0] - b[0][0], b[1][2] - b[0][2]), s = rad * 2 / bw; city.kit(k, x, gy, z, s, r() * 6.28, col || '#ffffff', h / bh, s); return true; };
  const small = kind === 'gorge' ? ['cpine', 'cpine', 'spire', 'falls'] : kind === 'snow' ? ['spruce', 'spruce', 'spruce', 'snowman'] : ['reeds', 'reeds', 'reedbed', 'sunklog', 'drift', 'hollow', 'stones'];
  const rock = 'crag', LOW = { reedbed: [1.3, 1], sunklog: [1.6, 1.4], drift: [1.6, 1.6], hollow: [1.8, 1.2], stones: [.7, .8], reeds: [4, 4] }; // logs, plants and stones keep a size of their own
  for (let i = 6; i < L.length; i += 11) for (const sd of [1, -1]) {
    const q = L[i]; if (q.sail) continue; const f = Math.atan2(q.T.x, q.T.z), off = q.w / 2 + 12 + r() * 20, x = q.p.x - Math.cos(f) * off * sd, z = q.p.z + Math.sin(f) * off * sd, top = q.p.y - gy - 9 + r() * 9, rad = Math.max(4 + r() * 4, Math.min(11, top * .17));
    if (!stand(rock, x, z, top, rad)) continue;
    const lo = city.low(x, z, rad + 1.5), h = lo < 1e8 ? Math.min(top, lo - gy - 4) : top; // and something growing on top of it
    const k = small[(r() * small.length) | 0], b = kit(k).userData.b, tall = k === 'snowman' ? 2.6 : k === 'falls' ? 4 : LOW[k] ? LOW[k][0] + r() * LOW[k][1] : 5 + r() * 6; city.kit(k, x, gy + h * .93, z, tall / (b[1][1] - b[0][1]), r() * 6.28);
  }
  for (let n = 0; n < (kind === 'deep' ? 420 : 260); n++) { const a = r() * 6.28, d = Math.sqrt(r()) * (far + 120), x = mid.x + Math.cos(a) * d, z = mid.z + Math.sin(a) * d, k = small[(r() * small.length) | 0], b = kit(k).userData.b, tall = k === 'snowman' ? 3 : LOW[k] ? LOW[k][0] * 1.5 + r() * LOW[k][1] * 2 : 6 + r() * 12; if (city.low(x, z, 9) - gy < tall + 4) continue; city.kit(k, x, gy, z, tall / (b[1][1] - b[0][1]), r() * 6.28); }
  // the walls of the gorge, the far mountains, the banks of the river
  for (const [R, h0, h1, rad, n] of [[far + 90, 60, 130, 38, 42], [far + 230, 110, 230, 80, 28]]) for (let j = 0; j < n; j++) { const a = (j + r() * .5) / n * 6.283, x = mid.x + Math.cos(a) * (R + r() * 30), z = mid.z + Math.sin(a) * (R + r() * 30); stand('crag', x, z, h0 + r() * (h1 - h0), rad * (.8 + r() * .5), kind === 'gorge' ? '#a8c090' : kind === 'snow' ? '#e8f0ff' : '#8fa088'); }
  if (kind === 'gorge') for (let j = 0; j < 14; j++) { const q = L[(r() * L.length) | 0], x = q.p.x + (r() - .5) * 140, z = q.p.z + (r() - .5) * 140; if (city.low(x, z, 14) - gy < 26) continue; j % 3 ? city.kit('steamer', x, gy, z, 1, r() * 6.28) : stand('crag', x, z, 24, 10) && city.kit('pagoda', x, gy + 22, z, 1, r() * 6.28); }
  const fish = [];
  if (kind === 'deep') {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, flatShading: true });
    // old sternwheelers lie on the bottom
    for (let j = 0; j < 9; j++) { const q = L[(r() * L.length) | 0], x = q.p.x + (r() - .5) * 90, z = q.p.z + (r() - .5) * 90; if (city.low(x, z, 11) - gy > 18) city.kit(j % 3 ? 'steamer' : 'wreck', x, gy - .6, z, j % 3 ? 1.1 : 2.2, r() * 6.28); }
    // trout swim here, and salmon and pike as soon as there are models of them (names 'salmon' and 'pike' in a pack)
    const F = ['salmon', 'pike', 'trout'].filter(has); if (F.length) for (let i = 20, j = 0; i < L.length; i += 14, j++) { const q = L[i], k = F[j % F.length], o = new THREE.Mesh(kit(k), m), b = kit(k).userData.b; o.scale.setScalar((k === 'pike' ? 4 : 2.2 + r() * 1.4) / (b[1][2] - b[0][2])); W.root.add(o); fish.push({ o, c: q.p.clone(), R: q.w / 2 + 5 + r() * 12, y: 2 + r() * 7, a: r() * 6.28, sp: (r() < .5 ? -1 : 1) * (.16 + r() * .14) }); }
  }
  return dt => { for (const f of fish) { f.a += f.sp * dt; f.o.position.set(f.c.x + Math.cos(f.a) * f.R, f.c.y + f.y + Math.sin(f.a * 3) * .7, f.c.z + Math.sin(f.a) * f.R); f.o.rotation.y = Math.atan2(-Math.sin(f.a) * f.sp, Math.cos(f.a) * f.sp); } };
}
