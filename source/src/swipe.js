// How hard a swipe pushes. Both things count: how far the finger goes and how fast it goes. A tiny slow one still gives a nudge.
// t keeps the state of one finger; unit is a comfortable thumb stroke in pixels.
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
let G = .42; export const STRENGTH = [.42, .65, 1]; export const setStrength = i => { G = STRENGTH[i] ?? STRENGTH[0]; }; // Settings: gentle, medium, strong
export const fresh = t => { t.len = 0; t.spd = 0; };
export function feel(t, d, ms, unit) { const v = cl(d / Math.max(4, ms) / (unit * .014), 0, 1.5); t.spd = t.len ? t.spd + (v - t.spd) * Math.min(1, d / 14) : v; t.len = (t.len || 0) + d; }
export const first = t => (.4 + .42 * Math.min(1.2, t.spd)) * G; // the first few pixels
export const more = (t, d, unit) => d / unit * (.26 + .95 * t.spd) * G; // every bit of travel after that
export const power = (t, unit) => cl(.12 + .48 * Math.min(1, t.len / (unit * 2)) + .42 * Math.min(1.2, t.spd), 0, 1.1) * (.5 + .5 * G); // sets how fast he can get from swipes like this one
export function push(inp, x, y, pw) { const s = inp.slash ||= { x: 0, y: 0, pw: 0 }; s.x += x; s.y += y; s.pw = Math.max(s.pw || 0, pw); }
export const flick = v => v * (.8 + .2 * G); // the pufferfish's flick
export const key = () => .5 + .5 * G; // one press of a key
