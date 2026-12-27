// Is this really a track? The same reader as the game's, without anything that draws.
import { unpack } from '../src/track-code.js';
export const check = s => { if (typeof s !== 'string' || s.length > 4000) return false; const t = unpack(s); return !!t && t.n === 'Track' && t.p.length > 20; /* no words from strangers: a shared track carries no name */ };
