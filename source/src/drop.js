// The fall through the lanterns: a real ball among real round pegs. No picture and no page, so it can be tried a thousand times over.
export const ROWS = 8, GAP = 2.4, N = 7, W = GAP * N / 2, R = .62, PR = .42, ROWH = 2.05, FLOOR = 0, BASE = 3.4, TOP = BASE + ROWH * ROWS + 1.6, REACH = 4.2;
export const PEGS = []; for (let j = 0; j < ROWS; j++) { const odd = j % 2; for (let i = 0; i < N - 1 + odd; i++) PEGS.push([(i - (N - 2 + odd) / 2) * GAP, BASE + j * ROWH]); }
export const POSTS = Array.from({ length: N - 1 }, (_, i) => (i - (N - 2) / 2) * GAP), POSTH = 1.9;
export class Drop {
  constructor(x, rnd = Math.random) { this.x = x; this.y = TOP; this.vx = (rnd() - .5) * 1.2; this.vy = 0; this.r = rnd; this.t = 0; this.done = -1; this.hits = []; this.still = 0; this.a = 0; }
  bump(nx, ny, e) { const o = this.vx * nx + this.vy * ny; if (o >= 0) return 0; this.vx -= (1 + e) * o * nx; this.vy -= (1 + e) * o * ny; return -o; }
  step(dt) {
    if (this.done >= 0) return; this.t += dt; this.vy -= 21 * dt; this.vx *= Math.exp(-dt * .25); this.x += this.vx * dt; this.y += this.vy * dt; this.a -= this.vx * dt / R;
    PEGS.forEach(([px, py], i) => { const dx = this.x - px, dy = this.y - py, d = Math.hypot(dx, dy) || .001; if (d >= R + PR) return; const nx = dx / d, ny = dy / d; this.x = px + nx * (R + PR); this.y = py + ny * (R + PR); const h = this.bump(nx, ny, .42 + this.r() * .16); if (h > .6) { this.vx += (this.r() - .5) * 1.3; this.hits.push([i, h]); } });
    if (Math.abs(this.x) > W - R) { const s = Math.sign(this.x); this.x = s * (W - R); this.bump(-s, 0, .5); } if (this.y < POSTH + R) for (const px of POSTS) { const dx = this.x - px, dy = Math.max(0, this.y - POSTH), d = Math.hypot(dx, dy) || .001, q = .22; if (d < R + q) { const nx = dx / d || 1, ny = dy / d; this.x = px + nx * (R + q); if (dy > 0) this.y = POSTH + ny * (R + q); this.bump(nx, ny, .35); } }
    if (this.y < FLOOR + R) { this.y = FLOOR + R; if (this.vy < 0) this.vy *= -.3; this.vx *= .8; } if (this.y < POSTH * .7 && Math.hypot(this.vx, this.vy) < 1.1) { if ((this.still += dt) > .35) this.done = Math.max(0, Math.min(N - 1, Math.floor((this.x + W) / GAP))); } else this.still = 0; if (this.t > 25) this.done = Math.max(0, Math.min(N - 1, Math.floor((this.x + W) / GAP)));
  }
}
