// The phone as the controller of a game on a bigger screen. This page asks the server for four letters; the phone opens /pad with them and everything it does comes here (server.src.js passes it on).
import qrcode from 'qrcode-generator';
export function makePad(X) {
  const $ = s => document.querySelector(s), P = { on: false, code: '' }; let ws = null, tries = 0, want = false, fx = 0, fy = 0, dn = false, tg = null;
  const draw = t => { $('#pcs').textContent = t; };
  function show() { X.show('padcon'); if (P.on) { draw('Your phone is connected. Swipe on it to roll, tap to jump.'); return; } want = true; draw('Getting a code'); open(); }
  function open() { if (ws && ws.readyState < 2) return; ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws'); const w = ws; w.onopen = () => { tries = 0; w.send(JSON.stringify({ t: 'host', code: P.code || undefined })); }; w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } hear(m); }; w.onclose = () => { if (ws !== w) return; ws = null; if (want && tries++ < 8) setTimeout(open, 600 * tries); else if (want) draw('The server did not answer. Go back and try again.'); }; }
  function hear(m) {
    if (m.t === 'code') { P.code = m.c; const url = location.origin + '/pad?c=' + m.c; $('#pcc').textContent = m.c; $('#pcu').textContent = location.host + '/pad'; const q = qrcode(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; $('#pcq').innerHTML = `<svg viewBox="-3 -3 ${n + 6} ${n + 6}" role="img" aria-label="Code to scan"><path fill="#fff" d="M-3-3h${n + 6}v${n + 6}h-${n + 6}z"/><path fill="#0b2126" d="${d}"/></svg>`; if (!P.on) draw('Scan this with your phone, or open the address and type the letters.'); }
    else if (m.t === 'pad') { const o = P.on; P.on = !!m.on; if (P.on && !o) { X.sfx('cp'); X.wake(); draw('Your phone is connected. Swipe on it to roll, tap to jump.'); if (document.body.dataset.scr === 'padcon') setTimeout(() => { if (document.body.dataset.scr === 'padcon') X.menu(); }, 1400); } else if (!P.on && o) { lift(); X.nav.tilt = 0; X.lost(); draw('The phone has gone. It can join again with the same letters.'); } }
    else if (m.t === 'p') act(m);
  }
  const ev = (t, x, y) => { if (!tg) return; const e = new PointerEvent(t, { pointerId: 77, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'touch', isPrimary: true, button: 0, buttons: t === 'pointerup' ? 0 : 1 }); tg.dispatchEvent(e); }, lift = () => { if (dn) { dn = false; ev('pointerup', fx, fy); tg = null; } };
  const num = v => typeof v === 'number' && Number.isFinite(v) ? Math.max(-3, Math.min(3, v)) : 0; let sx = 0, sy = 0, moved = false;
  // the finger on the phone becomes a finger on this screen, as far across as it went there
  function act(m) {
    const U = Math.min(innerWidth, innerHeight, 520) * .34, s = X.state(), surf = s.pipe ? '#ppad' : s.plinko ? '#plpad' : s.play && !s.paused ? '#zone' : null; if (m.k === 'g') { X.nav.tilt = num(m.x); return; }
    if (m.k === 'd') { lift(); X.wake(); sx = sy = 0; moved = false; if (surf) { tg = $(surf); fx = innerWidth / 2; fy = innerHeight * .6; dn = true; ev('pointerdown', fx, fy); } }
    else if (m.k === 'm') { const x = num(m.x), y = num(m.y); if (dn) { fx += x * U; fy += y * U; ev('pointermove', fx, fy); } else if (!surf) { sx += x; sy += y; if (Math.hypot(sx, sy) > .42) { X.nav.move(Math.abs(sx) > Math.abs(sy) ? sx > 0 ? 'r' : 'l' : sy > 0 ? 'd' : 'u'); sx = sy = 0; moved = true; } } }
    else if (m.k === 'u') { if (dn) lift(); else if (!surf && !moved && Math.hypot(sx, sy) < .15) X.nav.press(); }
    else if (m.k === 'b') { lift(); X.nav.back(); } else if (m.k === 'z') { lift(); if (s.play) X.pause(!s.paused); }
  }
  P.show = show; P.stop = () => { if (!P.on) { want = false; if (ws) { const w = ws; ws = null; w.close(); } } }; P.act = act; return P;
}
