// How much the picture may cost. Auto starts from what the device says about itself and goes down a step when frames come late, or after the browser had to throw the picture away; it remembers that step for next time.
export const LEVELS = [
  { n: 'Lowest', dpr: .8, q: 0, sh: 1024, cast: false },
  { n: 'Low', dpr: 1, q: 0, sh: 1024, cast: true },
  { n: 'Medium', dpr: 1.25, q: 1, sh: 1024, cast: true },
  { n: 'High', dpr: 1.75, q: 2, sh: 2048, cast: true }];
export function guess(gl) {
  let g = ''; try { const e = gl.getExtension('WEBGL_debug_renderer_info'); g = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).toLowerCase(); } catch { }
  const mem = navigator.deviceMemory || 0, cpu = navigator.hardwareConcurrency || 4, touch = matchMedia('(pointer:coarse)').matches, px = innerWidth * innerHeight * Math.min(devicePixelRatio || 1, 1.75) ** 2;
  if (/swiftshader|llvmpipe|software|basic render/.test(g)) return 1; if (/mali-(4|t|g3|g5[0-2])|adreno \(tm\) [2-5]\d\d|adreno \(tm\) 6[01]\d|powervr|videocore|sgx/.test(g) || (mem && mem <= 2) || cpu <= 2) return 1;
  if (/mali|adreno \(tm\) 6|intel.*(hd|uhd)/.test(g) || (mem && mem <= 4) || (touch && cpu <= 4) || (px > 5e6 && /intel/.test(g))) return 2; return 3;
}
// ---------- the browser can take the picture away (too little memory, a driver that fell over). Then the page starts again at the last checkpoint, a step lower.
const MARK = 'chongqing-roll-alive', FALL = 'chongqing-roll-lost';
export const died = () => { try { const v = sessionStorage.getItem(MARK); sessionStorage.removeItem(MARK); return v === '1'; } catch { return false; } };
export const alive = on => { try { on ? sessionStorage.setItem(MARK, '1') : sessionStorage.removeItem(MARK); } catch { } };
export function lostTimes() { try { const now = Date.now(), a = JSON.parse(sessionStorage.getItem(FALL) || '[]').filter(t => now - t < 3e5); a.push(now); sessionStorage.setItem(FALL, JSON.stringify(a)); return a.length; } catch { return 9; } }
