import SKATE from './skate-data.js';
// The boss at the end of a place. It keeps ahead and drops things on the road: a red ring says where. To hurt it, hit a ramp fast enough
// (the ring on the ramp turns green): he flies off it into the boss.  The road goes round and round until it is beaten (sim.again and lap() in core.js). walk: it goes on its feet, not in the air.
import * as THREE from 'three';
import { kit } from './gfx.js';
import { Beast, beast } from './beast.js';
// hz, lo, hi, fore, hand, bob: how it flaps. run: how fast the running clip goes at his speed. wide: how far it swings from side to side
const KIND = {
  a: { name: 'The Red Dragon', m: 'reddragon', s: 1.9, clip: 'Idle', fly: { hz: 1.25, lo: -1.15, hi: .25, fore: .3, hand: .35, bob: .28 }, hp: 4, gap: 4.2 }, b: { name: 'The Nine-Headed Hydra', m: 'hydra', s: 1.9, walk: 1, run: .062, hp: 4, gap: 3.1 }, c: { name: 'The Runaway Millipede', m: 'millipede', s: 5, clip: 'Crawl', walk: 1, run: .16, hp: 5, gap: 3 },
  d: { name: 'The Cobra', m: 'cobra', s: 12, walk: 1, run: .07, hp: 5, gap: 2.9 }, fog: { name: 'The Cloud Horse', m: 'pegasus', s: 2.3, clip: 'Fly', hp: 5, gap: 2.9 }, e: { name: 'The Night Dragon', m: 'purpledragon', s: 1.8, clip: 'Idle', fly: { hz: 1.1, lo: -.75, hi: .75, fore: .3, hand: .4, bob: .3 }, hp: 5, gap: 2.7 },
  f: { name: 'The Gorge Dragon', m: 'dragon', s: 3.4, clip: 'Fly', ds: 1.1, hp: 6, gap: 2.8 }, h: { name: 'The King Salmon', zoo: 'salmon', s: 13, high: 2, ds: .9, hp: 6, gap: 2.4, swim: 1 }, dc: { name: 'The Mammoth', m: 'mammoth', s: 1.6, up: .2, walk: 1, run: .062, ds: 1.1, hp: 6, gap: 2.6 }, g: { name: 'The Ice Dragon', m: 'icedragon', s: 1.9, clip: 'Idle', fly: { hz: 1.2, lo: -.95, hi: .35, fore: .3, hand: .35, bob: .28 }, drop: 'snowman', ds: 2.2, hp: 6, gap: 2.5 },
};
const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const V = THREE.Vector3, a = new V(), b = new V(), tmp = new V();
// the skatepark's plywood ramp, unpacked. It rises towards its own -z
function rampGeo() { const d = SKATE.kicker, bin = x => { const b = atob(x), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }, p = new Int16Array(bin(d.p)), c = new Uint8Array(bin(d.c)), P = new Float32Array(d.n * 9), C = new Float32Array(d.n * 9), t = new THREE.Color(); for (let i = 0; i < P.length; i++) P[i] = p[i] / 32767 * d.m; for (let i = 0; i < d.n; i++) { t.setRGB(c[i * 3] / 255, c[i * 3 + 1] / 255, c[i * 3 + 2] / 255, THREE.SRGBColorSpace); for (let j = 0; j < 3; j++) C.set([t.r, t.g, t.b], i * 9 + j * 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeVertexNormals(); return g; }
export function rampMesh(tr, list) { const M = tr.lanes[0], m = new THREE.InstancedMesh(rampGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, flatShading: true }), list.length), o = new THREE.Object3D(), back = new THREE.Vector3(); list.forEach((r, n) => { const q = M[r.i]; o.position.copy(q.p).addScaledVector(q.R, r.lat).addScaledVector(q.U, .02); o.up.copy(q.U); o.lookAt(back.copy(o.position).addScaledVector(q.T, -1)); o.scale.set(2.8, .85, 1.1); o.updateMatrix(); m.setMatrixAt(n, o.matrix); }); m.frustumCulled = false; m.receiveShadow = true; return m; }
export function makeBoss(k, root, tr, say, zoo) {
  const K = { drop: 'crag', ds: 1, ...KIND[k] }, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, flatShading: true }), an = K.zoo ? null : new Beast(K.m), body = K.zoo ? new THREE.Object3D() : an.o, bb = K.zoo ? null : beast(K.m).x, low = bb ? bb[0][1] : 0, size = bb ? (bb[1][1] - low) * K.s : K.high; let zb = null; if (K.zoo && zoo) { zb = zoo.add(K.zoo, { x: 0, z: 0, boss: body }); zb.act = zb.old = 'Swim'; }
  body.scale.setScalar(K.s); root.add(body); let atk = null, face = 1, side = 1, hopT = 1, first = 1, lastLat = 0, bank = 0, limp = 0; const down = new V(), mouth = o => { if (an) { body.updateMatrixWorld(true); return an.mouth(o); } return o.set(0, 0, 1.2 / 13).applyQuaternion(body.quaternion).multiplyScalar(K.s * 1.6).add(body.position); };
  const ringG = new THREE.RingGeometry(2.2, 3, 32).rotateX(-Math.PI / 2), ringM = new THREE.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false, fog: false });
  // the ramp he is coming to: a ring on it, red while he is too slow and green when he will make it
  const NEED = 16, LANES = [-7, 0, 7], markM = new THREE.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false, fog: false }), mark = new THREE.Mesh(new THREE.RingGeometry(3, 4.2, 40).rotateX(-Math.PI / 2), markM); mark.visible = false; root.add(mark);
  let knock = null, ramming = 0, last = -1, slot = 1, move = 0, lit = 1; const hitAt = new V();
  // three ramps (the skatepark's own) side by side at the end of every straight
  const ramps = []; if (tr.rams) { const M = tr.lanes[0], m = new THREE.InstancedMesh(rampGeo(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, flatShading: true }), tr.rams.length * 3), o = new THREE.Object3D(); tr.rams.forEach((i, n) => LANES.forEach((l, k) => { const q = M[i]; o.position.copy(q.p).addScaledVector(q.R, l).addScaledVector(q.U, .02); o.up.copy(q.U); o.lookAt(a.copy(o.position).addScaledVector(q.T, -1)); o.scale.set(2.8, .85, 1.1); o.updateMatrix(); m.setMatrixAt(n * 3 + k, o.matrix); })); m.frustumCulled = false; m.receiveShadow = true; root.add(m); ramps.push(m); }
  const nextRam = sim => { if (sim.lane || !tr.rams) return null; const M = tr.lanes[0], s = M[sim.idx].s; for (const i of tr.rams) if (M[i].s > s - 3) return { i, q: M[i], d: M[i].s - s }; return null; };
  const strike = sim => { ramming = 1; say('ram'); hitAt.copy(body.position).addScaledVector(down, size * (K.walk ? .5 : .3));
    sim.ram(hitAt, .42, 1.5, () => { if (B.hp > 0) { B.hp--; flinch = .9; say(B.hp ? 'ouch' : 'down'); B.onHit && B.onHit(); } const q = at(0, sim.idx, 24), q2 = at(0, sim.idx, 24 + 15 + size * .4); knock = { t: 0, a: body.position.clone(), b: q2.p.clone().addScaledVector(q2.U, K.walk ? .1 : 1.4), U: q2.U.clone() }; sim.ram(b.copy(q.p).addScaledVector(q.U, 1.2), .8, 6 + size * .5, () => { ramming = 0; sim.v.copy(q.T).multiplyScalar(13); }); }); };
  const bar = document.createElement('div'); bar.id = 'boss'; bar.innerHTML = `<b>${K.name}</b><em></em><i><u></u></i>`; document.body.append(bar);
  const drops = [], orbs = []; let T = 0, nextDrop = 3.5, flinch = 0, fall = 0;
  const at = (lane, idx, d) => { const L = tr.lanes[lane], s0 = L[idx].s; let j = idx; while (j < L.length - 1 && (L[j].s < s0 + d || L[j].air)) j++; return L[j]; };
  const spot = (q, lat, up, out) => out.copy(q.p).addScaledVector(q.R, Math.max(-q.w / 2 + 1.4, Math.min(q.w / 2 - 1.4, lat))).addScaledVector(q.U, up);
  const lateral = sim => { const q = sim.sample(); return a.copy(sim.p).sub(q.p).dot(q.R); };
  const B = { laps: 1, hp: K.hp, max: K.hp, name: K.name, drops, orbs, body, get at() { return atk ? atk.t : 0; }, get cruise() { return 1 - sm(face); }, hurt() { flinch = .6; },
    update(dt, sim, live, others) {
      T += dt; flinch = Math.max(0, flinch - dt); bar.style.display = live ? '' : 'none'; bar.querySelector('u').style.width = 100 * B.hp / B.max + '%';
      const L = tr.lanes[sim.lane], left = L[L.length - 1].s - L[sim.idx].s, rage = B.hp <= K.hp / 2 && B.hp > 0, sp = sim.v.length();
      // it comes in with a roar, and rears back before every throw
      if (first && T > .5) { first = 0; atk = { t: 0, len: 1.5 }; } if (atk && (atk.t += dt / atk.len) >= 1) atk = null; const w = atk ? atk.t : 0, back = sm(w / .5) * (1 - sm((w - .5) / .14)), lunge = sm((w - .5) / .14) * (1 - sm((w - .72) / .28)), hurt = Math.min(1, flinch / .6);
      const R = B.hp > 0 ? nextRam(sim) : null, hold = R && R.d < 75; if (ramming && !sim.rm) ramming = 0;
      /* over which ramp he is: he moves from one to another, and holds still for the last stretch so it can be got to */ if (R && hold && R.d > Math.max(16, sp * .7) && T > move) { move = T + (rage ? 1.15 : 1.5); slot = (slot + 1 + (Math.random() < .5 ? 0 : 1)) % 3; }
      if (R) { const x = a.copy(body.position).sub(R.q.p).dot(R.q.R); lit = x < -3.5 ? 0 : x > 3.5 ? 2 : 1; tr.dodge = R.d < 80 ? [{ i: R.i, lat: LANES[lit] }] : null; }
      mark.visible = !!(live && R && R.d < 90 && !ramming); if (mark.visible) { mark.position.copy(R.q.p).addScaledVector(R.q.R, LANES[lit]).addScaledVector(R.q.U, 2.9); mark.quaternion.setFromUnitVectors(a.set(0, 1, 0), R.q.U); markM.color.set(sp >= NEED ? '#35ff6a' : '#ff2a1a'); mark.scale.setScalar(1 + Math.sin(T * 9) * .07); }
      // he has crossed the lip of the ramp: fast enough, and he is off into it
      for (const s of others ? [sim, ...others] : [sim]) { const r = B.hp > 0 ? nextRam(s) : null, key = r && r.i + '.' + (s.laps || 0); if (live && r && !s.rm && !s.dead && r.d < 2.5 && r.d > -2 && s.lastRam !== key) { const x = a.copy(s.p).sub(r.q.p).dot(r.q.R), k = LANES.findIndex(l => Math.abs(x - l) < 3.4); if (k >= 0 && a.copy(s.p).sub(r.q.p).dot(r.q.U) < 4) { s.lastRam = key; if (s.v.length() >= NEED && k === lit) strike(s); else { say(s.v.length() < NEED ? 'slow' : 'miss'); s.v.addScaledVector(r.q.U, 9); s.ground = 0; s.airT = .2; s.noStick = .4; } } } }
      if (B.hp > 0 && ramming) { if (knock && knock.t < 1) { /* the blow sends it on up the road, ahead of where he comes down */ knock.t = Math.min(1, knock.t + dt / .85); body.position.lerpVectors(knock.a, knock.b, 1 - (1 - knock.t) * (1 - knock.t)).addScaledVector(knock.U, Math.sin(Math.PI * knock.t) * (K.walk ? 1.6 : 2.6)); } /* it sees him coming, and takes it */ if (an) an.pose(dt, { clip: K.clip || 'Idle', rate: .5, hurt, fly: K.fly, rage }); }
      else if (B.hp > 0) {
        const ahead = hold ? at(0, R.i, 13 + size * .2) : at(sim.lane, sim.idx, 15 + Math.min(5, size * .4) + back * 1.5 - lunge * 3.5 + hurt * 4), inn = 1 - sm(T / 1.6), sway = Math.min(K.walk ? 2.4 : 3.4, ahead.w / 2 - 1.5), lat = hold ? LANES[slot] : Math.sin(T * (rage ? 1.15 : .8)) * sway;
        // it goes on ahead the way it is headed, and turns round to face him for a throw: on its feet with a jump, in the air or the water with a wheel
        const want = atk || (hold && R.d < (K.walk ? 75 : 32)) || hurt > .1 || T < (K.walk ? 2 : 1.4) ? 1 : 0; if ((want > .5) !== (face > .5) && hopT >= 1) { hopT = 0; side = lat > 0 ? 1 : -1; } hopT = Math.min(1, hopT + dt * 2.4); face += Math.max(-dt * (K.walk ? 3 : 2.2), Math.min(dt * (K.walk ? 3 : 2.2), want - face)); const cruise = 1 - sm(face), wheel = K.walk ? 0 : side * Math.sin(Math.PI * face) * .28; /* a flyer flies the way it is headed, and wheels round, banking, to have a go at him */ const hop = K.walk ? Math.sin(hopT * Math.PI) * Math.min(1.3, size * .3) : 0;
        const high = K.walk ? .1 + (K.up || 0) + hop : (K.swim ? .9 : 1.1 - low * K.s) + (hold ? 1.2 : 0) + Math.sin(T * 1.7) * .5 + back * .9 - lunge * .8 + inn * 14; b.copy(ahead.p).addScaledVector(ahead.U, high).addScaledVector(ahead.R, lat); if (!body.position.lengthSq()) body.position.copy(b); else { /* keep up with the road under it, then ease across */ if (!hold) body.position.addScaledVector(ahead.T, sp * dt * .9); body.position.lerp(b, 1 - Math.exp(-dt * 6)); }
        // never close enough for him to roll through it
        { const q = sim.sample(), g = tmp.copy(body.position).sub(sim.p).dot(q.T), min = size * .45 + 5.5; if (!sim.rm && !sim.dead && g > -4 && g < min) body.position.addScaledVector(q.T, Math.min(min - g, dt * (sp + 14))); }
        { /* lean into a move, by how fast it really goes across: a little on its feet, more on the wing, never over */ const x = tmp.copy(body.position).sub(ahead.p).dot(ahead.R), vx = Math.max(-9, Math.min(9, (x - lastLat) / Math.max(dt, .001))); lastLat = x; const top = K.walk ? .1 : .32; bank += (Math.max(-top, Math.min(top, vx * .05)) - bank) * Math.min(1, dt * 4); } body.up.copy(ahead.U); const h = tmp.copy(sim.p).sub(body.position).dot(ahead.U); tmp.copy(sim.p).addScaledVector(ahead.U, K.walk ? -h : -h * .5); body.lookAt(tmp);
        if (K.swim) { body.rotateY(side * Math.PI * cruise + (1 - cruise) * (.95 + Math.sin(T * .8) * .3) + Math.sin(T * .8) * .2 * cruise - back * 1.1 + lunge * .7 + Math.sin(T * 24) * hurt * .3); body.rotateX(-back * .5 + lunge * .4); body.userData.rate = 1.5 + rage * .8 + back * 2 + lunge * 3 + hurt * 3; }
        else body.rotateY(side * (Math.PI * (1 - sm(face)) + (K.walk ? (1 - face) * -.35 : 0)));
        body.rotateZ(wheel + bank + Math.sin(T * 22) * hurt * .16); body.scale.setScalar(K.s * (1 + hurt * .06));
        if (an) an.pose(dt, { clip: K.clip || (sp > 7 ? 'Run' : 'Walk'), rate: K.walk ? Math.max(.5, Math.min(1.9, sp * K.run)) * (1 - back * .6) : 1 + rage * .3, at: w, hurt, fly: K.fly && { ...K.fly, hz: K.fly.hz * (1 + (rage ? .25 : 0) + inn * .5) }, turn: K.walk ? side * (1 - face) * -.9 : -bank * .6, rage, cruise: K.walk ? 0 : cruise });
        down.copy(ahead.U);
      } else if (fall < 3.2) { // beaten: out of the air it goes limp and drops, on its feet it stumbles and rolls over
        fall += dt; limp = Math.min(1, limp + dt * 3); // knocked down the road ahead of him, where he can see it
        if (!K.walk || fall < 1.1) { const q = at(sim.lane, sim.idx, 15 + fall * 8), out = K.walk ? 0 : sm((fall - .45) / 1), y = K.walk ? Math.abs(Math.sin(fall * 5.7)) * .9 * (1.1 - fall) : 1 + 9 * fall - (K.swim ? 5.5 : 7.5) * fall * fall; b.copy(q.p).addScaledVector(q.U, y).addScaledVector(q.R, side * out * (q.w / 2 + 6)); body.position.lerp(b, 1 - Math.exp(-dt * 7)); }
        if (K.walk) { if (fall < .75) body.rotateZ(side * dt * 2.15); body.rotateX(-dt * .5 * (fall < .3)); if (fall > 2.4) body.scale.multiplyScalar(1 - dt * 3); } else { body.rotateX(-dt * 3.2); body.rotateZ(side * dt * 2.2); }
        body.userData.rate = .3; if (an) an.pose(dt, { clip: K.clip || 'Idle', rate: .25, hurt: Math.max(0, .7 - fall * .5), fly: K.fly, limp }); body.visible = fall < 3.1;
      }
      if (live && B.hp > 0 && left > 30 && !ramming && !(R && R.d < 95)) /* nothing comes down on the straight: that is for going fast and picking a ramp */ {
        if (T > nextDrop && !sim.dead && !atk) { nextDrop = T + K.gap * (rage ? 1.3 : 2); atk = { t: 0, len: rage ? .95 : 1.15, thr: 1 }; }
        if (atk && atk.thr && atk.t > .56) { atk.thr = 0; const q = at(sim.lane, sim.idx, Math.max(10, sp) * 1.35), from = mouth(new V()); say('throw');
          for (const off of rage ? [0, (Math.random() < .5 ? -1 : 1) * 5.5] : [0]) { const ring = new THREE.Mesh(ringG, ringM), rock = new THREE.Mesh(kit(K.drop), mat); spot(q, lateral(sim) + off + (Math.random() - .5) * 2, .15, ring.position); ring.quaternion.setFromUnitVectors(a.set(0, 1, 0), q.U); rock.scale.setScalar(K.ds); rock.position.copy(from); root.add(ring, rock); drops.push({ ring, rock, from: from.clone(), t: 0, up: q.U.clone(), done: 0 }); } }
      }
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.t += dt; const u = Math.min(1, d.t / 1.3); d.ring.scale.setScalar(1 + (1 - u) * .7);
        if (!d.done) { d.rock.position.lerpVectors(d.from, d.ring.position, u).addScaledVector(d.up, Math.sin(u * Math.PI) * 7); d.rock.rotation.x += dt * 5;
          if (u >= 1) { d.done = 1; const away = a.copy(sim.p).sub(d.ring.position), h = away.dot(d.up); away.addScaledVector(d.up, -h); if (live && !sim.dead && away.length() < 3 + sim.rad * .5 && h < 3 + sim.rad) { const side = away.dot(sim.Rt) >= 0 ? 1 : -1; sim.v.multiplyScalar(.3).addScaledVector(sim.Rt, side * 9).addScaledVector(sim.up, 7); say('hit'); } } }
        if (d.t > 1.55) { root.remove(d.ring, d.rock); drops.splice(i, 1); } }
    },
    // once more round the same road, with nothing left over from the last time
    hit() { if (B.hp > 0) { B.hp--; flinch = .9; say(B.hp ? 'ouch' : 'down'); } },
    lap() { B.laps++; last = -1; ramming = 0; bar.querySelector('em').textContent = 'Lap ' + B.laps; for (const d of drops) root.remove(d.ring, d.rock); drops.length = 0; nextDrop = T + 2; body.position.set(0, 0, 0); },
    dispose() { bar.remove(); root.remove(body, mark, ...ramps); tr.dodge = null; for (const d of drops) root.remove(d.ring, d.rock); drops.length = 0; },
  };
  return B;
}
