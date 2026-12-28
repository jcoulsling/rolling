// An account: a user name and password, so progress follows the player to other devices and their name goes on the boards.
import { icon } from './ui.js';
import { everything } from './more.js';
const K = 'chongqing-roll-acct', HERE = /-(seat|alive|lost)$/; // those belong to this device only
const SAY = { name: 'Use 3 to 16 letters, numbers or _. Keep it friendly.', pass: 'The password needs at least 8 characters.', taken: 'That name is taken.', wrong: 'That name and password do not match.', many: 'Too many tries. Wait a few minutes.', off: 'Accounts are not open right now.', store: 'The server could not save just now. Try again in a moment.' };
export function makeAccount(X) {
  const $ = s => document.querySelector(s); let A = null, busy = false; try { A = JSON.parse(localStorage.getItem(K) || 'null'); } catch { }
  const put = () => { try { A ? localStorage.setItem(K, JSON.stringify(A)) : localStorage.removeItem(K); } catch { } };
  const snap = () => { X.keep(); return Object.fromEntries(Object.entries(everything().keys).filter(([k]) => !HERE.test(k)).sort()); };
  const hash = o => { const s = JSON.stringify(o); let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) + ':' + s.length; };
  const played = keys => { try { const s = JSON.parse(keys['chongqing-roll-2']); return s.chil > 0 || Object.values(s.per || {}).some(p => p.stage > 0 || p.chil > 0) || Object.keys(s.best || {}).length > 0; } catch { return false; } };
  const call = async (p, method, body) => { const r = await fetch('/api/' + p, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(A ? { authorization: 'Bearer ' + A.token } : {}) }, body: body ? JSON.stringify(body) : undefined }); let j = {}; try { j = await r.json(); } catch { } if (!r.ok) throw Object.assign(new Error(r.status), { j, s: r.status }); return j; };
  // put the account's progress on this device and start again with it
  function take(rev, keys) { try { const old = snap(); for (const k in old) localStorage.removeItem(k); for (const k in keys) if (!HERE.test(k) && k !== K) localStorage.setItem(k, keys[k]); A.rev = rev; A.sent = hash(Object.fromEntries(Object.entries(keys).sort())); delete A.clash; put(); } catch { return; } X.stop(); location.reload(); }
  async function push() {
    if (!A || busy || A.clash) return; const keys = snap(), h = hash(keys); if (h === A.sent) return; busy = true;
    try { const r = await call('save', 'PUT', { rev: A.rev, keys }); A.rev = r.rev; A.sent = h; put(); } catch (e) { if (e.s === 409) { A.clash = true; put(); } else if (e.s === 401) { A = null; put(); } } busy = false;
  }
  // at the start: has another device played since?
  async function pull() {
    if (!A) return; try { const r = await call('save', 'GET'); if (r.rev > A.rev && r.keys) { if (hash(snap()) === A.sent && X.idle()) take(r.rev, r.keys); else { A.clash = true; put(); } } else push(); } catch (e) { if (e.s === 401) { A = null; put(); } }
  }
  const note = t => { const m = $('#acm'); if (m) m.textContent = t; };
  function choose(rev, keys) {
    const b = $('#acb'); b.innerHTML = `<p>This device and your account have different progress. Which one do you want to keep?</p><button class="mi" id="acc">${icon('globe')}The account's</button><button class="mi" id="acd">${icon('phone')}This device's</button><p id="acm" role="status"></p>`;
    $('#acc').onclick = () => { X.sfx('ui'); take(rev, keys); }; $('#acd').onclick = () => { X.sfx('ui'); A.rev = rev; delete A.clash; A.sent = ''; put(); push(); inside(); };
  }
  function inside() {
    const b = $('#acb'); b.innerHTML = `<p></p><p>Your progress is kept with your account, and your name is on the boards.</p><button class="mi" id="aco">${icon('x')}Sign out</button><p id="acm" role="status"></p>`; b.querySelector('p').textContent = 'Signed in as ' + A.name + '.';
    $('#aco').onclick = async () => { X.sfx('ui'); await push(); A = null; put(); form(); };
    if (A.clash) call('save', 'GET').then(r => r.keys && choose(r.rev, r.keys)).catch(() => note('The server did not answer.'));
  }
  function form() {
    const b = $('#acb'); b.innerHTML = `<p>Sign in to keep your progress on any device and put your name on the boards. There is no email, so a lost password cannot be reset.</p><form><label for="acu">User name</label><input id="acu" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="16"><label for="acp">Password, at least 8 characters</label><input id="acp" type="password" autocomplete="current-password" maxlength="72"><button class="mi" id="aci" type="submit">${icon('yes')}Sign in</button><button class="mi" id="acn" type="button">${icon('pen')}Make an account</button></form><p id="acm" role="status"></p>`;
    const go = async making => {
      const u = $('#acu').value.trim(), p = $('#acp').value; X.sfx('ui'); if (!/^[A-Za-z0-9_]{3,16}$/.test(u)) return note(SAY.name); if (p.length < 8) return note(SAY.pass); if (busy) return; busy = true; note('One moment');
      try { const r = await call(making ? 'join' : 'login', 'POST', { u, p }); A = { name: r.name, token: r.token, rev: r.rev, sent: '' }; put(); busy = false; X.signedIn(); const here = snap(); if (r.keys && played(r.keys) && played(here) && hash(here) !== hash(r.keys)) { A.clash = true; put(); choose(r.rev, r.keys); } else if (r.keys && played(r.keys)) take(r.rev, r.keys); else { inside(); push(); } } catch (e) { busy = false; note(SAY[e.j && e.j.no] || 'The server did not answer. Try again in a moment.'); }
    };
    b.querySelector('form').onsubmit = e => { e.preventDefault(); go(false); }; $('#acn').onclick = () => go(true);
    // typing here must not steer the game
    b.querySelectorAll('input').forEach(i => i.addEventListener('keydown', e => e.stopPropagation()));
  }
  async function open() { X.show('account'); $('#acb').innerHTML = '<p>One moment</p>'; if (A) return inside(); const w = await X.ask(); if (!w.accounts) { $('#acb').innerHTML = `<p>${SAY.off}</p>`; return; } form(); }
  setInterval(push, 60000); addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') push(); }); setTimeout(pull, 1500);
  return { open, push, get token() { return A && A.token; }, get name() { return A && A.name; } };
}
