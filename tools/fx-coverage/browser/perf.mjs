/* 每一項低中高三檔的效能:node perf.mjs <shard> <of> <out.json> ;可續跑 */
import { serve, browser, arena } from './lib.mjs'; import { writeFileSync, readFileSync, existsSync } from 'node:fs';
const [sh, of, outF] = [+process.argv[2], +process.argv[3], process.argv[4]];
const cat = JSON.parse(readFileSync(new URL('../../../arena/fx-catalog.json', import.meta.url), 'utf8')).items.filter((_, i) => i % of === sh);
const out = existsSync(outF) ? JSON.parse(readFileSync(outF, 'utf8')) : {}; const { s, port } = await serve(), b = await browser();
for (const tier of (process.env.TIERS || 'low,mid,high').split(',')) {
  let p = null, n = 0;
  for (const it of cat) { if (out[it.id] && out[it.id][tier]) continue;
    if (!p || n >= 60) { if (p) await p.close().catch(() => {}); p = await arena(b, port, { tier, w: 360, h: 225, settle: 2500 }); await p.evaluate(setup, tier); n = 0; }
    let r; try { r = await Promise.race([p.evaluate(run, { id: it.id, play: it.play, trace: it.trace, zh: it.zh }, tier), new Promise((_, j) => setTimeout(() => j(new Error('timeout')), 30000))]); } catch (e) { r = { err: String(e).slice(0, 120) }; await p.close().catch(() => {}); p = null; }
    p && p.errs.splice(0); (out[it.id] = out[it.id] || {})[tier] = r; if (++n % 15 === 0) writeFileSync(outF, JSON.stringify(out)); }
  if (p) await p.close().catch(() => {}); writeFileSync(outF, JSON.stringify(out)); console.log(tier, 'done');
}
function setup(tier) {
  const G = ArcGame, d0 = G.draw; window.__d0 = d0.bind(G); window.__want = false; G.draw = function () { if (__want) return d0.apply(this, arguments); }; document.getElementById('hud').style.display = 'none';
  window.__gl = G.renderer.getContext(); window.__px = new Uint8Array(4);
  /* 整組繪製的次數:後製也算進去 */
  G.renderer.info.autoReset = false;
  window.__drawT = () => { const I = G.renderer.info; I.reset(); __want = true; const t = __pnow(); G.draw(); __gl.readPixels(0, 0, 1, 1, __gl.RGBA, __gl.UNSIGNED_BYTE, __px); const ms = __pnow() - t; __want = false; return { ms, calls: I.render.calls, tris: I.render.triangles }; };
  window.__objs = () => { let n = 0; G.scene.traverseVisible(o => { if (o.isMesh || o.isPoints || o.isSprite || o.isLine) n++; }); return n; };
  window.__base = null;
}
function run(it, tier) {
  const G = ArcGame, V = ArcVfx; if (V.tier !== tier) V.setTier(tier);
  ArcFxPlay.stop(); ArcFxPlay.clear(); try { G.relics.length = 0; G.zones.forEach(z => { z.life = 0; }); G.hazards = []; } catch (e) {} G.p.x = 0; G.p.z = 0; for (let i = 0; i < 30; i++) __step(33.334);
  if (!window.__base || Math.random() < 0.03) { const a = [__drawT(), __drawT(), __drawT()].sort((x, y) => x.ms - y.ms)[1]; let c = 0; for (let i = 0; i < 10; i++) { const t = __pnow(); __step(33.334); c += __pnow() - t; } window.__base = Object.assign(a, { cpu: c / 10, objs: __objs() }); }
  const B = window.__base; let dur;
  if (it.play.mode === 'skill') { ArcFxPlay.freeze = true; if (G.opt.school !== it.play.s) { G.setSchool(it.play.s); G.opt.school = it.play.s; } for (let i = 0; i < 3; i++) { const e = G.spawnAt({ x: (i - 1) * 1.5, z: -4 - i % 2 }, 'brute', { delay: 0.01 }); e._fxImmortal = true; e.hp = e.maxHp = 4000; } ArcFxPlay.castAny(it.play.id); dur = 2.6; }
  else dur = ArcFxPlay.play(it, { aim: Math.PI, lay: 'near', relicLv: 1, slow: 1 }) || 2.5;
  dur = Math.min(5, dur); let cpu = [], gpu = [], calls = 0, tris = 0, objs = 0; const N = Math.round(dur * 30), every = Math.max(6, Math.round(N / (tier === 'high' ? 3.2 : 5)));
  for (let i = 0; i < N; i++) { const t = __pnow(); __step(33.334); cpu.push(__pnow() - t); if (i % every === every - 1) { const d = __drawT(); gpu.push(d.ms); calls = Math.max(calls, d.calls); tris = Math.max(tris, d.tris); objs = Math.max(objs, __objs()); } if (V.tier !== tier) V.setTier(tier); }
  ArcFxPlay.stop(); cpu.sort((a, b) => a - b); gpu.sort((a, b) => a - b); const q = (a, k) => a[Math.min(a.length - 1, Math.floor(a.length * k))] || 0, r1 = v => Math.round(v * 10) / 10;
  return { c: r1(q(cpu, .5)), cp: r1(q(cpu, .98)), g: r1(Math.max(0, q(gpu, .8) - B.ms)), gb: r1(B.ms), dc: calls - B.calls, tr: Math.round((tris - B.tris) / 100) / 10, ob: objs - B.objs };
}
await b.close(); s.close(); process.exit(0);
