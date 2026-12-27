// What he stands on at the half pipe. The first is his; the others are earned or bought. Existing models only (Polyfork; skatepack.py and boardpack.py).
export const BOARDS = [{ k: 'board', n: 'Skateboard' }, { k: 'mini', n: 'Mini cruiser', e: { s: 1 } }, { k: 'pool', n: 'Fishtail', e: { p: 30000 } }, { k: 'pin', n: 'Pintail', e: { s: 4 } }, { k: 'drop', n: 'Longboard', e: { m: 3 } }, { k: 'lily', n: 'Lily pad', e: { g: 2 } }];
export const boardOk = i => Number.isInteger(i) && i >= 0 && i < BOARDS.length ? i : 0;
