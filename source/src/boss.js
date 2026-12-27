// The boss at the end of a place. It keeps ahead and drops things on the road: a red ring says where. The glowing shapes it shakes loose
// hit it back. The road goes round and round until it is beaten (sim.again and lap() in core.js). walk: it goes on its feet, not in the air.
import * as THREE from 'three';
import { kit } from './gfx.js';
const KIND = {
  a: { name: 'The Red Dragon', m: 'reddragon', s: 2, hp: 4, gap: 3.2 }, b: { name: 'The Nine-Headed Hydra', m: 'hydra', s: 2, hp: 4, gap: 3.1 }, c: { name: 'The Runaway Millipede', m: 'millipede', s: 5, hp: 5, gap: 3, walk: 1 },
  d: { name: 'The Cobra', m: 'cobra', s: 15, hp: 5, gap: 2.9, walk: 1 }, fog: { name: 'The Cloud Horse', m: 'pegasus', s: 2.4, hp: 5, gap: 2.9 }, e: { name: 'The Night Dragon', m: 'purpledragon', s: 1.9, hp: 5, gap: 2.7 },
  f: { name: 'The Gorge Dragon', m: 'dragon', s: 4.2, ds: 1.1, hp: 6, gap: 2.8 }, h: { name: 'The Giant Trout', m: 'trout', s: .19, ds: .9, hp: 7, gap: 2.4, swim: 1 }, dc: { name: 'The Mammoth', m: 'mammoth', s: 3.4, ds: 1.1, hp: 7, gap: 2.6, walk: 1 }, g: { name: 'The Ice Dragon', m: 'icedragon', s: 2.6, drop: 'snowman', ds: 2.2, hp: 7, gap: 2.5 },
};
const V = THREE.Vector3, a = new V(), b = new V(), tmp = new V();
export function makeBoss(k, root, tr, say) {
  const K = { drop: 'crag', ds: 1, ...KIND[k] }, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, flatShading: true }), body = new THREE.Mesh(kit(K.m), mat), bb = kit(K.m).userData.b, low = bb[0][1], size = (bb[1][1] - low) * K.s; body.scale.setScalar(K.s); body.castShadow = true; root.add(body);
  const ringG = new THREE.RingGeometry(2.2, 3, 32).rotateX(-Math.PI / 2), ringM = new THREE.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false, fog: false });
  const orbG = new THREE.OctahedronGeometry(.9), orbM = new THREE.MeshBasicMaterial({ color: '#ffd23a', fog: false });
  const bar = document.createElement('div'); bar.id = 'boss'; bar.innerHTML = `<b>${K.name}</b><em></em><i><u></u></i>`; document.body.append(bar);
  const drops = [], orbs = [], shots = []; let T = 0, nextDrop = 3.5, nextOrb = 2, flinch = 0, fall = 0;
  const at = (lane, idx, d) => { const L = tr.lanes[lane], s0 = L[idx].s; let j = idx; while (j < L.length - 1 && (L[j].s < s0 + d || L[j].air)) j++; return L[j]; };
  const spot = (q, lat, up, out) => out.copy(q.p).addScaledVector(q.R, Math.max(-q.w / 2 + 1.4, Math.min(q.w / 2 - 1.4, lat))).addScaledVector(q.U, up);
  const lateral = sim => { const q = sim.sample(); return a.copy(sim.p).sub(q.p).dot(q.R); };
  const B = { laps: 1, hp: K.hp, max: K.hp, name: K.name, drops, orbs, body,
    update(dt, sim, live) {
      T += dt; flinch = Math.max(0, flinch - dt); bar.style.display = live ? '' : 'none'; bar.querySelector('u').style.width = 100 * B.hp / K.hp + '%';
      const L = tr.lanes[sim.lane], left = L[L.length - 1].s - L[sim.idx].s, ahead = at(sim.lane, sim.idx, 15 + Math.min(5, size * .4)), step = Math.abs(Math.sin(T * 5));
      if (B.hp > 0) { b.copy(ahead.p).addScaledVector(ahead.U, K.walk ? .1 + step * .35 : .9 - low * K.s + Math.sin(T * 1.7) * .5).addScaledVector(ahead.R, Math.sin(T * .8) * Math.min(3, ahead.w / 2 - 1.5)); body.position.lerp(b, body.position.lengthSq() ? Math.min(1, dt * 4) : 1); body.up.copy(ahead.U); { const h = tmp.copy(sim.p).sub(body.position).dot(ahead.U); tmp.copy(sim.p).addScaledVector(ahead.U, K.walk ? -h : -h * .5); body.lookAt(tmp); } if (K.swim) { /* he swims half turned, so his side shows, and sways as he goes */ body.rotateY(Math.sin(T * .8) * .5 + .95 + Math.sin(T * 6) * .13); } if (K.walk) body.rotateZ(Math.sin(T * 5) * .05); body.rotateZ(Math.sin(T * 9) * flinch * .5); body.scale.setScalar(K.s * (1 + flinch * .12)); }
      else if (fall < 3) { fall += dt; body.position.y -= dt * 14 * fall; body.rotation.z += dt * 3; body.visible = fall < 3; }
      const rage = B.hp <= K.hp / 2;
      if (live && B.hp > 0 && left > 30) {
        if (T > nextDrop && !sim.dead) { nextDrop = T + K.gap * (rage ? .65 : 1); const sp = Math.max(10, sim.v.length()), q = at(sim.lane, sim.idx, sp * 1.35);
          for (const off of rage ? [0, (Math.random() < .5 ? -1 : 1) * 5.5] : [0]) { const ring = new THREE.Mesh(ringG, ringM), rock = new THREE.Mesh(kit(K.drop), mat); spot(q, lateral(sim) + off + (Math.random() - .5) * 2, .15, ring.position); ring.quaternion.setFromUnitVectors(a.set(0, 1, 0), q.U); rock.scale.setScalar(K.ds); rock.position.copy(body.position); root.add(ring, rock); drops.push({ ring, rock, from: body.position.clone(), t: 0, up: q.U.clone(), done: 0 }); } }
        if (T > nextOrb) { nextOrb = T + 2.6; const q = at(sim.lane, sim.idx, Math.max(14, sim.v.length()) * 1.5), o = new THREE.Mesh(orbG, orbM); spot(q, (Math.random() - .5) * q.w * .7, 1.3, o.position); root.add(o); orbs.push({ o, s: q.s }); }
      }
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.t += dt; const u = Math.min(1, d.t / 1.3); d.ring.scale.setScalar(1 + (1 - u) * .7);
        if (!d.done) { d.rock.position.lerpVectors(d.from, d.ring.position, u).addScaledVector(d.up, Math.sin(u * Math.PI) * 7); d.rock.rotation.x += dt * 5;
          if (u >= 1) { d.done = 1; const away = a.copy(sim.p).sub(d.ring.position), h = away.dot(d.up); away.addScaledVector(d.up, -h); if (live && !sim.dead && away.length() < 3 + sim.rad * .5 && h < 3 + sim.rad) { const side = away.dot(sim.Rt) >= 0 ? 1 : -1; sim.v.multiplyScalar(.3).addScaledVector(sim.Rt, side * 9).addScaledVector(sim.up, 7); say('hit'); } } }
        if (d.t > 1.55) { root.remove(d.ring, d.rock); drops.splice(i, 1); } }
      for (let i = orbs.length - 1; i >= 0; i--) { const q = orbs[i]; q.o.rotation.y += dt * 3; q.o.scale.setScalar(1 + Math.sin(T * 6) * .12);
        if (live && !sim.dead && q.o.position.distanceTo(sim.p) < sim.rad + 1.8) { shots.push({ o: q.o, from: q.o.position.clone(), t: 0 }); orbs.splice(i, 1); say('grab'); } else if (L[sim.idx].s > q.s + 12) { root.remove(q.o); orbs.splice(i, 1); } }
      for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.t += dt / .45; s.o.position.lerpVectors(s.from, body.position, Math.min(1, s.t)); if (s.t >= 1) { root.remove(s.o); shots.splice(i, 1); if (B.hp > 0) { B.hp--; flinch = .6; say(B.hp ? 'ouch' : 'down'); } } }
    },
    // once more round the same road, with nothing left over from the last time
    lap() { B.laps++; bar.querySelector('em').textContent = 'Lap ' + B.laps; for (const d of drops) root.remove(d.ring, d.rock); for (const q of orbs) root.remove(q.o); drops.length = orbs.length = 0; nextDrop = T + 2; nextOrb = T + .6; body.position.set(0, 0, 0); },
    dispose() { bar.remove(); root.remove(body); for (const d of drops) root.remove(d.ring, d.rock); for (const q of orbs) root.remove(q.o); drops.length = orbs.length = 0; },
  };
  return B;
}
