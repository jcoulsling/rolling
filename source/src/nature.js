// Scenery for the gorge, the winter and the underwater places: rock, trees and river bed set out along the road instead of the city.
import * as THREE from 'three';
import { kit, has } from './gfx.js';
import { decos } from './klondike.js';
import { Zoo, natureZoo, animalsHere } from './animals.js';
// snow coming down, or bubbles going up, always round whoever is looking
function specks(kind) {
  const n = kind === 'snow' ? 1700 : 260, g = new THREE.BufferGeometry(), s = new Float32Array(n * 3); for (let i = 0; i < s.length; i++) s[i] = Math.random(); g.setAttribute('position', new THREE.BufferAttribute(s, 3)); const u = { t: { value: 0 }, c: { value: new THREE.Color(kind === 'snow' ? '#ffffff' : '#d8f4e4') }, up: { value: kind === 'snow' ? -2.6 : 1.7 }, z: { value: kind === 'snow' ? 150 : 110 }, ring: { value: kind === 'snow' ? 0 : 1 }, px: { value: innerHeight / 700 * Math.min(2, devicePixelRatio || 1) } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `uniform float t,up,z,px; varying float a; void main(){ vec3 B=vec3(44.,30.,44.); float w=fract(position.x*71.3+position.z*13.7); vec3 p=position*B+vec3(sin(t*.7+w*40.)*.9,t*up*(.6+.8*w),cos(t*.5+w*60.)*.9); vec3 c=cameraPosition; p=c+mod(p-c,B)-B*.5; vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; float d=-v.z; gl_PointSize=min(26.,z*px*(.35+.65*w)/max(1.,d)); a=smoothstep(1.5,4.,d)*smoothstep(23.,13.,d); }`, fragmentShader: `uniform vec3 c; uniform float ring; varying float a; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; float f=mix(smoothstep(1.,.35,r),.18+.7*smoothstep(.55,.9,r)*smoothstep(1.,.92,r),ring); gl_FragColor=vec4(c,a*f*.85); }` })); m.frustumCulled = false; m.renderOrder = 6; m.userData.u = u; return m;
}
export function nature(city, W) {
  const th = W.th, tr = city.tr, L = tr.lanes[0], r = city.r, gy = W.gy, kind = th.nature, mid = city.mid(); let far = 0; for (const s of L) far = Math.max(far, Math.hypot(s.p.x - mid.x, s.p.z - mid.z));
  const ground = new THREE.Mesh(new THREE.CircleGeometry(far + 420, 48), new THREE.MeshStandardMaterial({ color: th.ground, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.set(mid.x, gy + (kind === 'gorge' ? -3 : 0), mid.z); ground.receiveShadow = true; W.root.add(ground); W.water.visible = kind === 'gorge';
  // gates, and something to hold up what he swings from
  if (kind === 'gorge') city.deco(gy); else decos(city, { name: kind === 'snow' ? 'YUKON WINTER' : 'YUKON RIVER', fin: 'FINISH' }, () => gy, gy);
  // something standing on the ground that reaches up beside the road: never through it
  const stand = (k, x, z, h, rad, col) => { const lo = city.low(x, z, rad + 1.5); if (lo < 1e8) h = Math.min(h, lo - gy - 4); if (h < 3) return false; const b = kit(k).userData.b, bh = b[1][1] - b[0][1], bw = Math.max(b[1][0] - b[0][0], b[1][2] - b[0][2]), s = rad * 2 / bw; city.kit(k, x, gy, z, s, r() * 6.28, col || '#ffffff', h / bh, s); return true; };
  const small = kind === 'gorge' ? ['cpine', 'cpine', 'spire', 'falls'] : kind === 'snow' ? ['spruce', 'spruce', 'spruce', 'spruce', 'snowman', 'woodpile', 'sled', 'icefall'] : ['reeds', 'reeds', 'reedbed', 'sunklog', 'drift', 'hollow', 'stones'];
  const tops = [], rock = 'crag', LOW = { woodpile: [1.6, .8], sled: [1.3, .5], icefall: [6, 5], reedbed: [1.3, 1], sunklog: [1.6, 1.4], drift: [1.6, 1.6], hollow: [1.8, 1.2], stones: [.7, .8], reeds: [4, 4] }; // logs, plants and stones keep a size of their own
  for (let i = 6; i < L.length; i += 11) for (const sd of [1, -1]) {
    const q = L[i]; if (q.sail) continue; const f = Math.atan2(q.T.x, q.T.z), off = q.w / 2 + 12 + r() * 20, x = q.p.x - Math.cos(f) * off * sd, z = q.p.z + Math.sin(f) * off * sd, top = q.p.y - gy - 9 + r() * 9, rad = Math.max(4 + r() * 4, Math.min(11, top * .17));
    if (!stand(rock, x, z, top, rad)) continue;
    const lo = city.low(x, z, rad + 1.5), h = lo < 1e8 ? Math.min(top, lo - gy - 4) : top; // and something growing on top of it
    if (kind !== 'deep' && r() < .28) { tops.push({ x, y: gy + h * .97, z, to: q.p }); continue; } // left free for somebody to sit on
    const k = small[(r() * small.length) | 0], b = kit(k).userData.b, tall = k === 'snowman' ? 2.6 : k === 'falls' ? 4 : LOW[k] ? LOW[k][0] + r() * LOW[k][1] : 5 + r() * 6; city.kit(k, x, gy + h * .93, z, tall / (b[1][1] - b[0][1]), r() * 6.28);
  }
  for (let n = 0; n < (kind === 'deep' ? 420 : 260); n++) { const a = r() * 6.28, d = Math.sqrt(r()) * (far + 120), x = mid.x + Math.cos(a) * d, z = mid.z + Math.sin(a) * d, k = small[(r() * small.length) | 0], b = kit(k).userData.b, tall = k === 'snowman' ? 3 : LOW[k] ? LOW[k][0] * 1.5 + r() * LOW[k][1] * 2 : 6 + r() * 12; if (city.low(x, z, 9) - gy < tall + 4) continue; city.kit(k, x, gy, z, tall / (b[1][1] - b[0][1]), r() * 6.28); }
  // the walls of the gorge, the far mountains, the banks of the river
  for (const [R, h0, h1, rad, n] of [[far + 90, 60, 130, 38, 42], [far + 230, 110, 230, 80, 28]]) for (let j = 0; j < n; j++) { const a = (j + r() * .5) / n * 6.283, x = mid.x + Math.cos(a) * (R + r() * 30), z = mid.z + Math.sin(a) * (R + r() * 30); stand('crag', x, z, h0 + r() * (h1 - h0), rad * (.8 + r() * .5), kind === 'gorge' ? '#a8c090' : kind === 'snow' ? '#e8f0ff' : '#8fa088'); }
  if (kind === 'gorge') for (let j = 0; j < 14; j++) { const q = L[(r() * L.length) | 0], x = q.p.x + (r() - .5) * 140, z = q.p.z + (r() - .5) * 140; if (city.low(x, z, 14) - gy < 26) continue; j % 3 ? city.kit('steamer', x, gy, z, 1, r() * 6.28) : stand('crag', x, z, 24, 10) && city.kit('pagoda', x, gy + 22, z, 1, r() * 6.28); }
  // cabins with their fences in the snow, boats on the river in the gorge
  if (kind !== 'deep') for (let i = 24, j = 0; i < L.length; i += kind === 'snow' ? 70 : 48, j++) for (let t = 0; t < 8; t++) { const q = L[i], e = r() < .5 ? 1 : -1, d = q.w / 2 + 15 + r() * 26, x = q.p.x + q.R.x * d * e, z = q.p.z + q.R.z * d * e, h = r() * 6.28; if (city.low(x, z, 12) - gy < 20) continue; if (kind === 'snow') { city.kit('cabin', x, gy, z, 1.7, h); for (let k = -1; k < 2; k++) city.kit('snowfence', x + Math.cos(h) * k * 5 + Math.sin(h) * 11, gy, z - Math.sin(h) * k * 5 + Math.cos(h) * 11, 1.7, h); } else j % 2 ? city.kit('barge', x, gy - .9, z, 1.1, h) : city.kit('rowboat', x, gy - .7, z, 1.8, h); break; }
  const Z = animalsHere() ? W.zoo = new Zoo(W.root, 11) : null, fish = []; if (Z) natureZoo(Z, tr, kind, gy, tops); const air = kind === 'gorge' ? null : specks(kind); if (air) W.root.add(air);
  if (kind === 'deep') {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, flatShading: true });
    // old sternwheelers lie on the bottom
    for (let j = 0; j < 9; j++) { const q = L[(r() * L.length) | 0], x = q.p.x + (r() - .5) * 90, z = q.p.z + (r() - .5) * 90; if (city.low(x, z, 11) - gy > 18) city.kit(j % 3 ? 'steamer' : 'wreck', x, gy - .6, z, j % 3 ? 1.1 : 2.2, r() * 6.28); }
    // schools of salmon going upstream together, trout on their own, and beavers. (A pack with a model named 'pike' puts pike in as well.)
    if (Z) for (let i = 16; i < L.length; i += 34) { const q = L[i], R = q.w / 2 + 3 + r() * 9, y = 1.5 + r() * 6, a = r() * 6.28, sp = (r() < .5 ? -1 : 1) * (.2 + r() * .12), n = r() < .2 ? 1 : 5, k = n === 1 ? 'beaver' : 'salmon'; for (let j = 0; j < n; j++) { const f = { p: new THREE.Vector3(), h: 0 }, z = Z.add(k, { x: q.p.x, z: q.p.z, fly: f }); z.act = z.old = 'Swim'; z.ph = r() * 3; z.s *= n === 1 ? .7 : .5 + r() * .25; fish.push({ f, c: q.p.clone(), R: R + (j % 3) * 1.5 + r(), y: y + (j % 2) * 1.2 + r() * .6, a: a + j * .11 * Math.sign(sp), sp }); } }
    const F = ['trout', 'pike'].filter(has); if (F.length) for (let i = 30, j = 0; i < L.length; i += 40, j++) { const q = L[i], k = F[j % F.length], o = new THREE.Mesh(kit(k), m), b = kit(k).userData.b; o.scale.setScalar((k === 'pike' ? 3 : 1.6 + r()) / (b[1][2] - b[0][2])); W.root.add(o); fish.push({ o, c: q.p.clone(), R: q.w / 2 + 5 + r() * 12, y: 2 + r() * 7, a: r() * 6.28, sp: (r() < .5 ? -1 : 1) * (.16 + r() * .14) }); }
  }
  return dt => { if (air) air.userData.u.t.value += dt; for (const f of fish) { f.a += f.sp * dt; const p = f.o ? f.o.position : f.f.p, h = Math.atan2(-Math.sin(f.a) * f.sp, Math.cos(f.a) * f.sp); p.set(f.c.x + Math.cos(f.a) * f.R, f.c.y + f.y + Math.sin(f.a * 3) * .7, f.c.z + Math.sin(f.a) * f.R); if (f.o) f.o.rotation.y = h; else f.f.h = h; } };
}
