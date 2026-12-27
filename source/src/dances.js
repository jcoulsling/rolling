// Dances he can win with, one per player to choose, earned like the hats. '' takes them all in turn.
export const DANCES = [{ k: '', n: 'All of them' }, { k: 'charleston', n: 'Charleston' }, { k: 'patch', n: 'Cabbage Patch', e: { s: 0 } }, { k: 'twist', n: 'Twist', e: { s: 1 } }, { k: 'runman', n: 'Running Man', e: { s: 2 } }, { k: 'yangge', n: 'Yangge', e: { l: 1 } }, { k: 'toprock', n: 'Toprock', e: { s: 4 } }, { k: 'kicks', n: 'Russian kicks', e: { s: 6 } }, { k: 'cancan', n: 'Can-can', e: { m: 3 } }];
export const danceOk = i => Number.isInteger(i) && i >= 0 && i < DANCES.length ? i : 0;
