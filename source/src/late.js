// On the web the game arrives in pieces: what the title screen needs first, the animals and the sounds after it. In the single-file build everything is already here.
let P = null; export const late = () => window.CRL ? (P ||= window.CRL().then(() => { P = null; window.CRL = null; }, e => { P = null; throw e; })) : null;
