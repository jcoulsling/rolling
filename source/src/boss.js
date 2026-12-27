// The boss at the end of a place. It keeps ahead and drops things on the road: a red ring says where. The glowing shapes it shakes loose
// hit it back. The road goes round and round until it is beaten (sim.again and lap() in core.js). walk: it goes on its feet, not in the air.
import * as THREE from 'three';
import { kit } from './gfx.js';
import { Beast, beast } from './beast.js';
// hz, lo, hi, fore, hand, bob: how it flaps. run: how fast the running clip goes at his speed. wide: how far it swings from side to side
const KIND = {
  a: { name: 'The Red Dragon', m: 'reddragon', s: 1.9, clip: 'Idle', fly: { hz: 1.25, lo: -1.15, hi: .25, fore: .3, hand: .35, bob: .28 }, hp: 5, gap: 3.2 }, b: { name: 'The Nine-Headed Hydra', m: 'hydra', s: 1.9, walk: 1, run: .062, hp: 6, gap: 3.1 }, c: { name: 'The Runaway Millipede', m: 'millipede', s: 5, clip: 'Crawl', walk: 1, run: .16, hp: 6, gap: 3 },
  d: { name: 'The Cobra', m: 'cobra', s: 12, walk: 1, run: .07, hp: 7, gap: 2.9 }, fog: { name: 'The Cloud Horse', m: 'pegasus', s: 2.3, clip: 'Fly', hp: 7, gap: 2.9 }, e: { name: 'The Night Dragon', m: 'purpledragon', s: 1.8, clip: 'Idle', fly: { hz: 1.1, lo: -.75, hi: .75, fore: .3, hand: .4, bob: .3 }, hp: 7, gap: 2.7 },
  f: { name: 'The Gorge Dragon', m: 'dragon', s: 3.4, clip: 'Fly', ds: 1.1, hp: 9, gap: 2.8 }, h: { name: 'The King Salmon', zoo: 'salmon', s: 13, high: 2, ds: .9, hp: 9, gap: 2.4, swim: 1 }, dc: { name: 'The Mammoth', m: 'mammoth', s: 3, clip: 'own', walk: 1, run: .1, ds: 1.1, hp: 10, gap: 2.6 }, g: { name: 'The Ice Dragon', m: 'icedragon', s: 1.9, clip: 'Idle', fly: { hz: 1.2, lo: -.95, hi: .35, fore: .3, hand: .35, bob: .28 }, drop: 'snowman', ds: 2.2, hp: 10, gap: 2.5 },
};
const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const V = THREE.Vector3, a = new V(), b = new V(), tmp = new V();
export function makeBoss(k, root, tr, say, zoo) {
  const K = { drop: 'crag', ds: 1, ...KIND[k] }, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, flatShading: true }), an = K.zoo ? null : new Beast(K.m), body = K.zoo ? new THREE.Object3D() : an.o, bb = K.zoo ? null : beast(K.m).x, low = bb ? bb[0][1] : 0, size = bb ? (bb[1][1] - low) * K.s : K.high; let zb = null; if (K.zoo && zoo) { zb = zoo.add(K.zoo, { x: 0, z: 0, boss: body }); zb.act = zb.old = 'Swim'; }
  body.scale.setScalar(K.s); root.add(body); let atk = null, face = 1, side = 1, hopT = 1, first = 1, lastLat = 0, bank = 0, limp = 0; const down = new V(), mouth = o => { if (an) { body.updateMatrixWorld(true); return an.mouth(o); } return o.set(0, 0, 1.2 / 13).applyQuaternion(body.quaternion).multiplyScalar(K.s * 1.6).add(body.position); };
  const ringG = new THREE.RingGeometry(2.2, 3, 32).rotateX(-Math.PI / 2), ringM = new THREE.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false, fog: false });
  const orbG = new THREE.OctahedronGeometry(.9), orbM = new THREE.MeshBasicMaterial({ color: '#ffd23a', fog: false });
  const bar = document.createElement('div'); bar.id = 'boss'; bar.innerHTML = `<b>${K.name}</b><em></em><i><u></u></i>`; document.body.append(bar);
  const drops = [], orbs = [], shots = []; let T = 0, nextDrop = 3.5, nextOrb = 2, flinch = 0, fall = 0;
  const at = (lane, idx, d) => { const L = tr.lanes[lane], s0 = L[idx].s; let j = idx; while (j < L.length - 1 && (L[j].s < s0 + d || L[j].air)) j++; return L[j]; };
  const spot = (q, lat, up, out) => out.copy(q.p).addScaledVector(q.R, Math.max(-q.w / 2 + 1.4, Math.min(q.w / 2 - 1.4, lat))).addScaledVector(q.U, up);
  const lateral = sim => { const q = sim.sample(); return a.copy(sim.p).sub(q.p).dot(q.R); };
  const B = { laps: 1, hp: K.hp, max: K.hp, name: K.name, drops, orbs, body, get at() { return atk ? atk.t : 0; }, hurt() { flinch = .6; },
    update(dt, sim, live) {
      T += dt; flinch = Math.max(0, flinch - dt); bar.style.display = live ? '' : 'none'; bar.querySelector('u').style.width = 100 * B.hp / K.hp + '%';
      const L = tr.lanes[sim.lane], left = L[L.length - 1].s - L[sim.idx].s, rage = B.hp <= K.hp / 2 && B.hp > 0, sp = sim.v.length();
      // it comes in with a roar, and rears back before every throw
      if (first && T > .5) { first = 0; atk = { t: 0, len: 1.5 }; } if (atk && (atk.t += dt / atk.len) >= 1) atk = null; const w = atk ? atk.t : 0, back = sm(w / .5) * (1 - sm((w - .5) / .14)), lunge = sm((w - .5) / .14) * (1 - sm((w - .72) / .28)), hurt = Math.min(1, flinch / .6);
      if (B.hp > 0) {
        const ahead = at(sim.lane, sim.idx, 15 + Math.min(5, size * .4) + back * 1.5 - lunge * 3.5 + hurt * 4), inn = 1 - sm(T / 1.6), sway = Math.min(K.walk ? 2.4 : 3.4, ahead.w / 2 - 1.5), lat = Math.sin(T * (rage ? 1.15 : .8)) * sway;
        // on its feet it runs on ahead, and jumps round to face him for a throw. In the air and in the water it keeps an eye on him the whole time
        const want = !K.walk || atk || hurt > .1 || T < 2 ? 1 : 0; if (K.walk && (want > .5) !== (face > .5) && hopT >= 1) { hopT = 0; side = lat > 0 ? 1 : -1; } hopT = Math.min(1, hopT + dt * 2.4); face += Math.max(-dt * 3, Math.min(dt * 3, want - face)); const hop = K.walk ? Math.sin(hopT * Math.PI) * Math.min(1.3, size * .3) : 0;
        const high = K.walk ? .1 + hop : (K.swim ? .9 : 1.1 - low * K.s) + Math.sin(T * 1.7) * .5 + back * .9 - lunge * .8 + inn * 14; b.copy(ahead.p).addScaledVector(ahead.U, high).addScaledVector(ahead.R, lat); if (!body.position.lengthSq()) body.position.copy(b); else body.position.lerp(b, 1 - Math.exp(-dt * 6));
        bank += ((lat - lastLat) / Math.max(dt, .001) * .12 - bank) * Math.min(1, dt * 5); lastLat = lat; body.up.copy(ahead.U); const h = tmp.copy(sim.p).sub(body.position).dot(ahead.U); tmp.copy(sim.p).addScaledVector(ahead.U, K.walk ? -h : -h * .5); body.lookAt(tmp);
        if (K.swim) { body.rotateY(Math.sin(T * .8) * .5 + .95 - back * 1.1 + lunge * .7 + Math.sin(T * 24) * hurt * .3); body.rotateX(-back * .5 + lunge * .4); body.userData.rate = 1.5 + rage * .8 + back * 2 + lunge * 3 + hurt * 3; }
        else body.rotateY(side * (Math.PI * (1 - sm(face)) + (K.walk ? (1 - face) * -.35 : 0)));
        body.rotateZ((K.walk ? .4 : 1) * bank + Math.sin(T * 22) * hurt * .16); body.scale.setScalar(K.s * (1 + hurt * .06));
        if (an) an.pose(dt, { clip: K.clip || (sp > 7 ? 'Run' : 'Walk'), rate: K.walk ? Math.max(.5, Math.min(1.9, sp * K.run)) * (1 - back * .6) : 1 + rage * .3, at: w, hurt, fly: K.fly && { ...K.fly, hz: K.fly.hz * (1 + (rage ? .25 : 0) + inn * .5) }, turn: K.walk ? side * (1 - face) * -.9 : -bank * .6, rage });
        down.copy(ahead.U);
      } else if (fall < 3.2) { // beaten: out of the air it goes limp and drops, on its feet it stumbles and rolls over
        fall += dt; limp = Math.min(1, limp + dt * 3); // knocked down the road ahead of him, where he can see it
        if (!K.walk || fall < 1.1) { const q = at(sim.lane, sim.idx, 15 + fall * 8), out = K.walk ? 0 : sm((fall - .45) / 1), y = K.walk ? Math.abs(Math.sin(fall * 5.7)) * .9 * (1.1 - fall) : 1 + 9 * fall - (K.swim ? 5.5 : 7.5) * fall * fall; b.copy(q.p).addScaledVector(q.U, y).addScaledVector(q.R, side * out * (q.w / 2 + 6)); body.position.lerp(b, 1 - Math.exp(-dt * 7)); }
        if (K.walk) { if (fall < .75) body.rotateZ(side * dt * 2.15); body.rotateX(-dt * .5 * (fall < .3)); if (fall > 2.4) body.scale.multiplyScalar(1 - dt * 3); } else { body.rotateX(-dt * 3.2); body.rotateZ(side * dt * 2.2); }
        body.userData.rate = .3; if (an) an.pose(dt, { clip: K.clip || 'Idle', rate: .25, hurt: Math.max(0, .7 - fall * .5), fly: K.fly, limp }); body.visible = fall < 3.1;
      }
      if (live && B.hp > 0 && left > 30) {
        if (T > nextDrop && !sim.dead && !atk) { nextDrop = T + K.gap * (rage ? .65 : 1); atk = { t: 0, len: rage ? .95 : 1.15, thr: 1 }; }
        if (atk && atk.thr && atk.t > .56) { atk.thr = 0; const q = at(sim.lane, sim.idx, Math.max(10, sp) * 1.35), from = mouth(new V()); say('throw');
          for (const off of rage ? [0, (Math.random() < .5 ? -1 : 1) * 5.5] : [0]) { const ring = new THREE.Mesh(ringG, ringM), rock = new THREE.Mesh(kit(K.drop), mat); spot(q, lateral(sim) + off + (Math.random() - .5) * 2, .15, ring.position); ring.quaternion.setFromUnitVectors(a.set(0, 1, 0), q.U); rock.scale.setScalar(K.ds); rock.position.copy(from); root.add(ring, rock); drops.push({ ring, rock, from: from.clone(), t: 0, up: q.U.clone(), done: 0 }); } }
        if (T > nextOrb) { nextOrb = T + 2.6; const q = at(sim.lane, sim.idx, Math.max(14, sim.v.length()) * 1.5), o = new THREE.Mesh(orbG, orbM); spot(q, (Math.random() - .5) * q.w * .7, 1.3, o.position); root.add(o); orbs.push({ o, s: q.s }); }
      }
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.t += dt; const u = Math.min(1, d.t / 1.3); d.ring.scale.setScalar(1 + (1 - u) * .7);
        if (!d.done) { d.rock.position.lerpVectors(d.from, d.ring.position, u).addScaledVector(d.up, Math.sin(u * Math.PI) * 7); d.rock.rotation.x += dt * 5;
          if (u >= 1) { d.done = 1; const away = a.copy(sim.p).sub(d.ring.position), h = away.dot(d.up); away.addScaledVector(d.up, -h); if (live && !sim.dead && away.length() < 3 + sim.rad * .5 && h < 3 + sim.rad) { const side = away.dot(sim.Rt) >= 0 ? 1 : -1; sim.v.multiplyScalar(.3).addScaledVector(sim.Rt, side * 9).addScaledVector(sim.up, 7); say('hit'); } } }
        if (d.t > 1.55) { root.remove(d.ring, d.rock); drops.splice(i, 1); } }
      for (let i = orbs.length - 1; i >= 0; i--) { const q = orbs[i]; q.o.rotation.y += dt * 3; q.o.scale.setScalar(1 + Math.sin(T * 6) * .12);
        if (live && !sim.dead && q.o.position.distanceTo(sim.p) < sim.rad + 1.8) { shots.push({ o: q.o, from: q.o.position.clone(), t: 0 }); orbs.splice(i, 1); say('grab'); } else if (L[sim.idx].s > q.s + 12) { root.remove(q.o); orbs.splice(i, 1); } }
      for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.t += dt / .45; s.o.position.lerpVectors(s.from, tmp.copy(body.position).addScaledVector(down, size * .45), Math.min(1, s.t)); if (s.t >= 1) { root.remove(s.o); shots.splice(i, 1); if (B.hp > 0) { B.hp--; flinch = .6; say(B.hp ? 'ouch' : 'down'); } } }
    },
    // once more round the same road, with nothing left over from the last time
    lap() { B.laps++; bar.querySelector('em').textContent = 'Lap ' + B.laps; for (const d of drops) root.remove(d.ring, d.rock); for (const q of orbs) root.remove(q.o); drops.length = orbs.length = 0; nextDrop = T + 2; nextOrb = T + .6; body.position.set(0, 0, 0); },
    dispose() { bar.remove(); root.remove(body); for (const d of drops) root.remove(d.ring, d.rock); for (const q of orbs) root.remove(q.o); drops.length = orbs.length = 0; },
  };
  return B;
}
