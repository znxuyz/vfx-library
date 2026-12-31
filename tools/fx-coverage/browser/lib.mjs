/* 真的瀏覽器(雲端 Chromium,軟體算圖)的共用工具。
   環境變數:BR 裝了 puppeteer-core 與 @sparticuz/chromium 的資料夾、GAME 地下城、LIB 特效庫、ART guardian-art 的 site */
import http from 'node:http'; import { readFileSync, existsSync, statSync } from 'node:fs'; import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
const E = process.env, ROOT = new URL('../../../', import.meta.url).pathname, BR = E.BR || ROOT + '../br/';
const req = createRequire(BR);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.woff2': 'font/woff2' };
export function serve(o = {}) {
  const GAME = o.game || E.GAME || ROOT + '../classroomsystem-plus', LIB = o.lib || E.LIB || ROOT, ART = E.ART || ROOT + '../guardian-art/site';
  return new Promise(r => { const s = http.createServer((q, a) => {
    let u = decodeURIComponent(q.url.split('?')[0]), f = null;
    if (u.startsWith('/ClassroomSystem-plus/')) { const rel = u.slice(22) || 'index.html'; f = join(GAME, rel); if (!existsSync(f) && rel.startsWith('assets/')) f = join(ART, rel.slice(7)); }
    else if (u.startsWith('/vfx-library/')) f = join(LIB, u.slice(13) || 'index.html');
    else if (u.startsWith('/old/')) f = join(o.old || GAME, u.slice(5) || 'index.html'), (!existsSync(f) && u.startsWith('/old/assets/')) && (f = join(ART, u.slice(12)));
    if (!f || !existsSync(f) || statSync(f).isDirectory()) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { 'content-type': MIME[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); a.end(readFileSync(f));
  }); s.listen(0, '127.0.0.1', () => r({ s, port: s.address().port })); });
}
export async function browser() {
  const pp = req('puppeteer-core'), chromium = (await import(BR + 'node_modules/@sparticuz/chromium/build/index.js')).default;
  const b = await pp.launch({ args: [...chromium.args.filter(a => !/headless|single-process|no-zygote/.test(a)), '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-proxy-server', '--js-flags=--expose-gc', '--enable-precise-memory-info'], executablePath: await chromium.executablePath(), headless: 'shell', protocolTimeout: 600000 });
  return b;
}
/* 假時鐘:__V.on 之後時間只在 __step 往前走 */
export const CLOCK = `(() => {
  const P0 = performance.now.bind(performance), raf0 = window.requestAnimationFrame.bind(window), st0 = window.setTimeout.bind(window), ct0 = window.clearTimeout.bind(window), D0 = Date.now;
  const V = window.__V = { on: false, t: 0, timers: [], rafs: [], id: 1e6 };
  performance.now = () => V.on ? V.t : P0();
  Date.now = () => V.on ? V.d0 + V.t - V.t0 : D0();
  window.requestAnimationFrame = f => { if (V.on) { V.rafs.push({ id: ++V.id, f }); return V.id; } return raf0(n => { if (V.on) V.rafs.push({ id: ++V.id, f }); else f(n); }); };
  window.setTimeout = (f, ms, ...a) => { if (!V.on || typeof f !== 'function') return st0(f, ms, ...a); V.timers.push({ id: ++V.id, t: V.t + (+ms || 0), f: () => f(...a) }); return V.id; };
  window.clearTimeout = id => { if (id > 1e6) V.timers = V.timers.filter(x => x.id !== id); else ct0(id); };
  window.__freeze = () => { V.t = V.t0 = P0(); V.d0 = D0(); V.on = true; };
  window.__real = st0; window.__pnow = P0;
  window.__step = ms => { V.t += ms; const due = V.timers.filter(x => x.t <= V.t).sort((a, b) => a.t - b.t); V.timers = V.timers.filter(x => x.t > V.t); due.forEach(x => { try { x.f(); } catch (e) { console.error('timer', e && e.stack || e); } }); const r = V.rafs; V.rafs = []; r.forEach(x => { try { x.f(V.t); } catch (e) { console.error('raf', e && e.stack || e); } }); };
})();`;
/* 開試招台(真的地下城),凍結時鐘 */
export async function arena(b, port, o = {}) {
  const p = await b.newPage(); await p.setViewport({ width: o.w || 640, height: o.h || 480, deviceScaleFactor: 1 });
  const errs = p.errs = []; p.on('console', m => { if (['error', 'warn', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text().slice(0, 300)); }); p.on('pageerror', e => errs.push('PAGE ' + String(e && e.stack || e).slice(0, 400)));
  await p.evaluateOnNewDocument(CLOCK);
  await p.evaluateOnNewDocument(`window.__noauto = true;`);
  const q = new URLSearchParams(Object.assign({ leg: 1, dir: 1, dg: `http://127.0.0.1:${port}/${o.old ? 'old' : 'ClassroomSystem-plus'}/`, embed: 1 }, o.q || {}));
  await p.goto(`http://127.0.0.1:${port}/vfx-library/arena/index.html?${q}`, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => window.__G && window.ArcFxPlay && ArcGame.p, { timeout: 180000 });
  await new Promise(r => setTimeout(r, o.settle || 4000));
  await p.evaluate((tier) => { __freeze(); try { ArcVfx.setTier(tier); } catch (e) {} ArcUI.modalOpen && ArcUI.modalOpen() && ArcUI.closeModal(); }, o.tier || 'high');
  return p;
}
export const shot = (p) => p.screenshot({ type: 'jpeg', quality: 82 });
