// The target on whatever his tongue can catch: thin brackets while it is still too far, a closing ring once a press will do it
import { Vector3 } from 'three';
const v = new Vector3(), d = new Vector3();
export function aimAt(sim) {
  if (sim.dead || sim.tet || sim.puff || sim.baby || sim.shared && sim.done) return null; const z = sim.sl; if (z) { if (!z.f || z.k !== 1 || z.grab) return null; const f = z.f, top = f.A.y + (f.c.y - f.D - f.A.y) * .85; return { h: f.h, p: f.A, now: sim.p.y < top + 3, near: Math.max(0, Math.min(1, (top + 3 - sim.p.y) / (top - f.A.y))) }; }
  if (sim.airT > .12 && sim.launchT <= 0) { const h = sim.nearHook(); if (h) return { h, p: h.pos, now: true, near: 1 - Math.min(1, h.pos.distanceTo(sim.p) / 37) }; }
  let b = null, bd = 75; for (const h of sim.tr.hooks) { if (h.sling) continue; d.subVectors(h.pos, sim.p); const l = d.length(); if (l < bd && d.dot(sim.F) > l * .55) { bd = l; b = h; } } return b ? { h: b, p: b.pos, now: false, near: 0 } : null;
}
export class Reticle {
  constructor(el) { this.el = el; el.innerHTML = '<svg viewBox="-50 -50 100 100"><g class="br"><path d="M-34-18V-34H-18M18-34H34V-18M34 18V34H18M-18 34H-34V18"/></g><circle class="in" r="9"/><circle class="out" r="40"/></svg>'; this.k = 0; }
  // k = how strongly the camera should lean that way (0..1)
  update(dt, sim, cam, on = true) {
    const q = on ? aimAt(sim) : null, el = this.el; this.k += ((q && q.now ? 1 : q ? .25 : 0) - this.k) * Math.min(1, dt * 5); if (q) this.p = q.p; if (!q) { if (this.on) { this.on = 0; el.className = ''; } return; } v.copy(q.p).applyMatrix4(cam.matrixWorldInverse); const back = v.z > 0; v.applyMatrix4(cam.projectionMatrix); let x = v.x, y = v.y; if (back) { x = -x; y = -y; const m = Math.max(Math.abs(x), Math.abs(y), .01); x /= m; y /= m; } if (back && !q.now) { if (this.on) { this.on = 0; el.className = ''; } return; }
    if (!q.now && (Math.abs(x) > .75 || y > .6 || y < -.6)) { if (this.on) { this.on = 0; el.className = ''; } return; } x = Math.max(-.84, Math.min(.84, x)); y = Math.max(-.7, Math.min(.72, y)); const s = q.now ? 1.75 - .85 * q.near : .72; el.style.transform = `translate(${((x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - y) / 2 * innerHeight).toFixed(1)}px)`; el.style.setProperty('--s', s.toFixed(3)); if (this.on !== (q.now ? 2 : 1)) { this.on = q.now ? 2 : 1; el.className = q.now ? 'on now' : 'on'; }
  }
}
