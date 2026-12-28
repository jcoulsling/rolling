// Versus races with things to use: chillies and crates you pick up and keep, and rings on the road that set off a washing line or a taxi behind you.
import * as THREE from 'three';
import { moverMesh } from './world.js';
import { icon } from './ui.js';
const CRATE = '<svg viewBox="0 0 48 48" style="fill:none" stroke="currentColor" stroke-width="4.5" stroke-linejoin="round"><path d="M7 7h34v34H7zM7 15h34M7 33h34M13 33l22-18"/></svg>';
const V = THREE.Vector3, Y = new V(0, 1, 0), a = new V(), b = new V(), q = new THREE.Quaternion();
const at = (L, i, lat, up = 0) => L[i].p.clone().addScaledVector(L[i].R, lat).addScaledVector(L[i].U, up);

// after the road is finished: put the pickups and rings down, and hide what each ring sets off
export function layItems(t) {
  const L = t.L, idx = f => Math.round(L.length * f);
  t.grabs = []; for (const [f, kind] of [[.1, 'chil'], [.24, 'crate'], [.4, 'chil'], [.55, 'crate'], [.7, 'chil'], [.84, 'crate']]) for (const lat of [-4, 4]) t.grabs.push({ kind, i: idx(f), pos: at(L, idx(f), lat, 1.3) });
  t.traps = [[.18, 'line', 3], [.33, 'taxi', -3], [.63, 'line', -3], [.78, 'taxi', 3]].map(([f, kind, lat]) => {
    const i = idx(f), j = i - 14, s = L[j], side = lat > 0 ? -1 : 1;
    const m = kind === 'line' ? { ob: 'd', kind: 'washing', half: new V(s.w / 2 - .6, 1.15, .22), v: i, i: j, row: j, pos: at(L, j, 0, 2.45), quat: t.quatOf(s) }
      : { kind: 'taxi', half: new V(.95, .75, 1.9), push: 14, pos: at(L, j, side * (s.w / 2 + 3), .85), quat: t.quatOf(s).multiply(new THREE.Quaternion().setFromAxisAngle(Y, side * Math.PI / 2)) };
    t.mover({ ...m, dead: true, trap: 1 }); return { kind, i, j, side, pos: at(L, i, lat, .12), quat: t.quatOf(L[i]), m: t.movers[t.movers.length - 1], on: 0, wait: 0 };
  });
  return t;
}

export function makeItems(X, tr, P) {
  const W = X.W(), L = tr.lanes[0], Au = X.Au, scene = X.scene();
  const crate = s => { const g = moverMesh({ kind: 'crate', half: new V(1, 1, 1) }, W.th); g.scale.setScalar(s); scene.add(g); return g; };
  const chil = s => { const g = new THREE.Group(); for (const src of [W.ch, W.st]) g.add(new THREE.Mesh(src.geometry, src.material)); g.scale.setScalar(s); scene.add(g); return g; };
  const make = (kind, big) => kind === 'crate' ? crate(big ? .8 : .5) : chil(big ? 2.6 : 1.5);
  const grabs = tr.grabs.map(g => ({ ...g, g: make(g.kind, 1), off: 0 }));
  const ringG = new THREE.TorusGeometry(1.9, .22, 10, 40).rotateX(Math.PI / 2);
  const traps = tr.traps.map(r => { const ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: '#35ff6a' })); ring.position.copy(r.pos); ring.quaternion.copy(r.quat); scene.add(ring); return { ...r, ring, on: 0, wait: 0, home: r.m.pos.clone() }; });
  const flying = []; let t = 0;
  for (const p of P) {
    p.hold = null; p.boost = 0; p.btn = null; if (p.cpu || !p.el) continue;
    const e = p.btn = document.createElement('button'); e.className = 'vit'; e.setAttribute('aria-label', 'Use item'); e.hidden = true; p.el.appendChild(e); e.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); use(p); });
  }
  function take(p, kind) { p.hold = kind; p.think = 1 + Math.random() * 2; p.carry = make(kind, 0); if (p.btn) { p.btn.innerHTML = kind === 'crate' ? CRATE : icon(kind); p.btn.hidden = false; } Au.sfx('pop'); }
  function drop(p) { p.hold = null; if (p.carry) scene.remove(p.carry); p.carry = null; if (p.btn) p.btn.hidden = true; }
  function use(p) {
    const s = p.sim; if (!p.hold || s.dead || p.done) return;
    if (p.hold === 'chil') { p.boost = 1.4; Au.sfx('boost'); X.burst(s.p, ['#ff4a30', '#ffd23e'], 26, 10, .5, 4); }
    else { flying.push({ by: p, g: crate(.8), d: L[s.idx].s + 2, lat: a.subVectors(s.p, L[s.idx].p).dot(L[s.idx].R), i: s.idx, sp: Math.max(34, s.v.length() + 20), t: 2.5 }); Au.sfx('launch'); }
    drop(p);
  }
  const ahead = (p, far) => P.some(w => w !== p && !w.done && w.sim.maxProg > p.sim.maxProg && w.sim.maxProg - p.sim.maxProg < far);
  function step(dt, running) {
    t += dt;
    for (const g of grabs) { if (g.off > 0) { g.off -= dt; continue; } for (const p of P) if (running && !p.hold && !p.done && !p.sim.dead && p.sim.p.distanceToSquared(g.pos) < (p.sim.rad + 1.4) ** 2) { take(p, g.kind); g.off = 5; break; } }
    for (const p of P) {
      const s = p.sim; if (p.boost > 0 && !s.dead && !s.stuck) { p.boost -= dt; const T = L[s.idx].T; if (s.v.dot(T) < 46) s.v.addScaledVector(T, 55 * dt); }
      if (p.cpu && p.hold && (p.think -= dt) <= 0 && (p.hold === 'chil' ? s.ground > 0 : ahead(p, 45))) use(p);
    }
    for (const r of traps) {
      const m = r.m;
      if (r.on > 0) { r.on -= dt; const u = Math.min(1, (6 - r.on) / .9); /* a warning first: the line comes down from above, the taxi rolls out from the kerb */
        if (r.kind === 'line') m.pos.copy(r.home).addScaledVector(L[r.j].U, (1 - u) * 5); else m.pos.copy(r.home).addScaledVector(L[r.j].R, -r.side * u * (L[r.j].w / 2 + 3));
        if (r.on <= 0) m.dead = true; }
      else if (r.wait > 0) r.wait -= dt;
      else if (running) for (const p of P) if (!p.done && !p.sim.dead && p.sim.p.distanceToSquared(r.pos) < (p.sim.rad + 2.1) ** 2) { r.on = 6; r.wait = 4; m.dead = false; m.kt = 0; m.kv = null; m.pos.copy(r.home); if (r.kind === 'line') m.pos.addScaledVector(L[r.j].U, 5); Au.sfx('clang'); X.burst(r.pos, ['#35ff6a', '#fff'], 22, 9, .4, 4); break; }
      r.ring.material.color.set(r.on > 0 || r.wait > 0 ? '#5a6468' : '#35ff6a'); r.ring.scale.setScalar(r.on > 0 || r.wait > 0 ? .8 : 1 + Math.sin(t * 6) * .07);
    }
    for (let k = flying.length - 1; k >= 0; k--) {
      const f = flying[k]; f.t -= dt; f.d += f.sp * dt; while (f.i < L.length - 2 && L[f.i + 1].s < f.d) f.i++;
      let aim = null; for (const w of P) if (w !== f.by && !w.done && w.sim.idx > f.i && w.sim.idx - f.i < 40 && (!aim || w.sim.idx < aim.sim.idx)) aim = w;
      if (aim) { const g = L[aim.sim.idx], want = a.subVectors(aim.sim.p, g.p).dot(g.R); f.lat += Math.max(-9 * dt, Math.min(9 * dt, want - f.lat)); }
      f.g.position.copy(at(L, f.i, f.lat, 1.2)); f.g.rotation.x += dt * 9; f.g.rotation.z += dt * 4;
      let gone = f.t <= 0 || L[f.i].air;
      for (const w of P) if (!gone && w !== f.by && !w.done && !w.sim.dead && w.sim.p.distanceToSquared(f.g.position) < (w.sim.rad + 1.6) ** 2) {
        gone = true; if (w.hold === 'crate') drop(w); else { w.sim.v.multiplyScalar(.3).addScaledVector(w.sim.up, 7); w.shake = .5; }
        Au.sfx('smash'); X.burst(f.g.position, ['#b08a5c', '#e8dfcc'], 30, 11, .5, 5);
      }
      if (gone) { scene.remove(f.g); flying.splice(k, 1); }
    }
  }
  function frame(time) {
    for (const g of grabs) { g.g.visible = g.off <= 0; g.g.position.copy(g.pos); g.g.position.y += Math.sin(time * 3 + g.i) * .15; g.g.rotation.y = time * 1.8; }
    for (const p of P) if (p.carry) { const s = p.sim; p.carry.position.copy(s.p).addScaledVector(s.up, s.rad + (p.hold === 'crate' ? .7 : 1.1)); p.carry.rotation.y = time * 2; p.carry.visible = !s.dead; }
  }
  return { step, frame, use };
}
