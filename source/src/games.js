// Party games on the race engine: Chilli Grab (90 seconds, most chillies) and Target Glide (three flights, land on the rings).
import * as THREE from 'three';
import { Track, BOOST } from './core.js';
const road = (f, y, theme) => (n, pl = 2) => { const t = new Track(3); t.w = 22; t.sg = '++++++++++++++++'; t.P.set(0, y, 0); t.start(); t.go(12).cp(); f(t); t.finish(); t.items = t.items.filter(i => i.kind === 'chil'); t.smooth(); t.toll(pl); t.build(); return t; };
export const PARTY = {
  chili: { id: 'chili', name: 'Chilli Grab', zh: '抢辣椒', theme: 'gold', secs: 90, make: road(t => {
    const bunch = (len, k) => { t.go(len); for (let i = 0; i < 10; i++) t.item('chil', Math.round(2 + i * 2.6), Math.sin(k + i * .55) * 8, 1.2); };
    for (let k = 0; k < 9; k++) { bunch(40, k); bunch(40, k + 2); t.cp(); t.turn(k & 1 ? -110 : 110, 48, { bank: 5 }); bunch(30, k + 4); if (k % 3 === 1) t.drop(12, 34); if (k % 3 === 2) t.go(20).spinner(6, 1); }
    t.go(60);
  }, 260) },
  glide: { id: 'glide', name: 'Target Glide', zh: '滑翔', theme: 'mist', rounds: 3, make: road(t => { t.go(30); t.drop(14, 34); t.go(20, { surf: BOOST }); t.sail(170, 30); t.go(110); }, 170) },
};
export function makeParty(X, G, tr, P) {
  const def = PARTY[G.kind], L = tr.lanes[0], out = { over: false };
  for (const p of P) { p.n = 0; p.flew = false; p.scored = false; p.shot = 0; }
  if (G.kind === 'glide') {
    let b = L.length - 1; while (b > 0 && !L[b].sail) b--; const deck = L[b].s; let i = b; while (i < L.length - 2 && L[i].s < deck + 22 + G.round * 8) i++; const lat = [0, -5, 5][G.round], g = L[i];
    out.target = g.p.clone().addScaledVector(g.R, lat); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), g.U);
    for (const [r, c] of [[2.2, '#ff3b30'], [5, '#ffffff'], [8, '#ffd23e']]) { const m = new THREE.Mesh(new THREE.TorusGeometry(r, .4, 8, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: c })); m.position.copy(out.target).addScaledVector(g.U, .25); m.quaternion.copy(q); X.scene().add(m); }
  }
  const label = (p, s) => { const e = p.el && p.el.querySelector('.vlap'); if (e && e.textContent !== s) e.textContent = s; };
  out.got = p => { p.n++; X.Au.sfx('pop'); };
  out.step = (dt, T, tell) => {
    if (G.kind === 'chili') { for (const p of P) label(p, p.n + ' chillies · ' + Math.max(0, Math.ceil(def.secs - T)) + 's'); if (T >= def.secs) out.over = true; return; }
    for (const p of P) {
      if (p.far) { label(p, 'Flight ' + (G.round + 1) + ' of ' + def.rounds + ' · ' + G.pts[p.i]); continue; }
      const s = p.sim; if (s.sail) p.flew = true;
      if (!p.scored && p.flew && !s.sail) { p.shot++; if (s.dead) { p.scored = true; p.last = 0; } else if (p.shot > 2) { p.scored = true; const d = Math.hypot(s.p.x - out.target.x, s.p.z - out.target.z); p.last = Math.max(0, Math.round(100 - d * 3.2)); } if (p.scored) { G.pts[p.i] += p.last; X.Au.sfx(p.last > 60 ? 'goal' : 'cp'); tell(p, p.last ? p.last + ' points' : 'Missed'); if (p.last > 60) X.burst(s.p, X.RB, 60, 12, .7, 5, 1); } }
      if (p.scored && !s.dead) { s.v.x *= 1 - dt * 5; s.v.z *= 1 - dt * 5; }
      label(p, 'Flight ' + (G.round + 1) + ' of ' + def.rounds + ' · ' + G.pts[p.i]);
    }
    if (P.every(p => p.far || p.scored) || T > 45) out.over = true;
  };
  out.score = i => G.kind === 'chili' ? P[i].n : G.pts[i];
  return out;
}
