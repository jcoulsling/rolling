// Online racing: the other racer is drawn where he is *now*, worked out from the last thing his phone said.
// When the next word shows the guess was off, the difference is eased away, so he never twitches.
// Packets are timed by the sender's own clock (k), so a lumpy connection does not turn into lumpy movement.
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
export function heard(p, at, s, k) {
  if (!p.buf.length) p.off = p.seen = p.shown = undefined;
  if (typeof k !== 'number') k = at; /* an older copy of the game does not say when */
  const d = at - k; p.off = p.off === undefined ? d : Math.min(p.off + .6, d); /* the quickest trip so far; it may creep back up */
  p.buf.push({ at, k, s }); if (p.buf.length > 4) p.buf.shift();
}
export function follow(p, now, lag, dt) {
  const b = p.buf, C = b[b.length - 1], A = b.length > 1 ? b[b.length - 2] : C, L = C.s, span = (C.k - A.k) / 1000;
  const ahead = L[12] & 4 ? 0 : cl((now - p.off - C.k + lag) / 1000, 0, .3), at = [0, 0, 0];
  for (let i = 0; i < 3; i++) { const acc = span > .015 && span < .25 ? cl((L[3 + i] - A.s[3 + i]) / span, -40, 40) : 0; at[i] = L[i] + L[3 + i] * ahead + .5 * acc * ahead * ahead; }
  if (!p.shown) { p.shown = at.slice(); p.err = [0, 0, 0]; p.seen = C; }
  else if (p.seen !== C) { p.seen = C; p.err = at.map((q, i) => p.shown[i] + L[3 + i] * dt - q); if (Math.hypot(...p.err) > 14) p.err = [0, 0, 0]; /* he really did move: a rescue or a restart */ }
  const keep = Math.exp(-dt / .11); p.err = p.err.map(q => q * keep); for (let i = 0; i < 3; i++) p.shown[i] = at[i] + p.err[i];
  return p.shown;
}
