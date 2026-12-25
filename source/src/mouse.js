// On a computer: the mouse turns him, W A S D push the way he is facing. The heading is a real direction in the city, so a bend has to be steered.
import { Vector3 as V3 } from 'three';
import { turnTo } from './core.js';
export class Mouse {
  constructor(live) { // live() -> true while one person is on the road with a keyboard and mouse
    this.on = false; this.H = new V3(0, 0, 1); this.R = new V3(); this.turn = 0; this.live = live; this.lost = null; const z = document.querySelector('#zone');
    addEventListener('mousemove', e => { if (this.on && live()) this.turn += Math.max(-160, Math.min(160, e.movementX || 0)); });
    document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === z; if (this.locked && !l && live() && this.lost) this.lost(); this.locked = l; }); document.addEventListener('pointerlockerror', () => { });
    this.grab = sim => { if (sim.baby) return; if (!this.on) { this.on = true; this.H.copy(sim.F); } if (document.pointerLockElement !== z && z.requestPointerLock && matchMedia('(pointer:fine)').matches) { try { const p = z.requestPointerLock(); p && p.catch && p.catch(() => { }); } catch { } } };
    this.free = () => { this.locked = false; if (document.pointerLockElement) document.exitPointerLock(); };
  }
  off() { this.on = false; this.turn = 0; this.free(); }
  // once a frame: turn the heading, keep it on the ground he is on
  tick(sim, snap) {
    if (!this.on || sim.baby) { sim.hd = null; return; } const H = this.H; if (snap || sim.stuck || sim.tet || sim.launchT > 0 || sim.dead) { H.copy(sim.F); this.turn = 0; } else if (this.turn) { H.applyAxisAngle(sim.up, -this.turn * .0027); this.turn = 0; } H.addScaledVector(sim.up, -H.dot(sim.up)); if (H.lengthSq() < .01) H.copy(sim.F); H.normalize(); if (sim.offT > 0 && H.dot(sim.F) < .5) turnTo(H, sim.F, sim.up, .16); /* thrown off a loop: the heading he had upside down means nothing now */ this.R.crossVectors(H, sim.up); sim.hd = sim.stuck ? null : H;
  }
  // a key push, from "his" directions to the road's
  aim(sim, x, y) { if (!this.on || sim.stuck) return { x, y }; const H = this.H, R = this.R.crossVectors(H, sim.up); return { x: (H.dot(sim.Rt) * y + R.dot(sim.Rt) * x), y: (H.dot(sim.F) * y + R.dot(sim.F) * x) }; }
}
