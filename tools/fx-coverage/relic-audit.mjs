/* 遺物特效重複率稽核:每一件遺物真的放一次、真的算圖,再拿畫面互相比
   node relic-audit.mjs --root /tmp/fxgame --out /tmp/ra/new [--ids a,b] [--pool gen] [--frames 6]
   · 跟特效庫試招台同一套播法(ArcFxPlay.play 的 relic / direct:裝上遺物、直接放它的演出,不等觸發條件)
   · 每一件:同一個場景(主角、前方三隻怪、同一顆亂數種子)先拍「沒有放」的底圖,再拍放了之後的 6 格,
     每格跟底圖相減 → 這件遺物自己畫出來的東西(亮度差,跟顏色無關:只換顏色的兩件會被認成一樣)
   · 輸出:<id>.jpg 縮圖條、feat.json(每件 6 格 × 48×27 的差異圖,給 relic-sim.py 互相比)、result.json(錯誤、物件數、每格毫秒) */
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
const HERE = new URL('.', import.meta.url).pathname;
const { bootArcade } = await import(HERE + '../arcade-bake/vm.mjs');
const { createCanvas } = await import(HERE + '../arcade-bake/node_modules/@napi-rs/canvas/index.js');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const root = arg('root', '/tmp/fxgame'), out = arg('out', '/tmp/ra'), W = 640, H = 360, NF = +arg('frames', 6), FW = 48, FH = 27;
mkdirSync(out, { recursive: true });
const pre = '/tmp/relic-audit-pre.js';
writeFileSync(pre, `localStorage.setItem('arc-gfx', '${arg('tier', 'high')}'); localStorage.removeItem('arc_fx3');`);
const B = bootArcade({ root, W, H, inject: { after: 'none', files: [], pre: [pre] } });
if (B.loadErr.length) { console.error(B.loadErr); process.exit(1); }
const { run, gl } = B;
const PX = new Uint8Array(W * H * 4), FULL = createCanvas(W, H), FG = FULL.getContext('2d'), FIM = FG.createImageData(W, H);
const grab = () => { gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, PX); const a = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) a.set(PX.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); return a; };
const toCanvas = (a, cw, ch, x0, y0, w0, h0) => { FIM.data.set(a); FG.putImageData(FIM, 0, 0); const c = createCanvas(cw, ch); c.getContext('2d').drawImage(FULL, x0, y0, w0, h0, 0, 0, cw, ch); return c; };
await run(`(async () => {
  const G = ArcGame;
  let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  globalThis.__seed = s => { seed = s; };
  ArcUI.toast = () => {}; ['shop', 'event'].forEach(k => { ArcUI[k] = (s, go) => go(); }); ArcUI.camp = go => go(); ArcUI.relicChoice = (o, done) => done(null);
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};
  await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools: ArcMeta.data.schools, picked: true, floor: 1, control: 'keys', onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
  G.renderer.setSize(${W}, ${H}, false); G.camera.aspect = ${W} / ${H}; G.camera.updateProjectionMatrix();
  G.plan = []; G.waveCleared = () => {}; G.nextStep = () => {};
  globalThis.__G = G;
})()`);
await new Promise(r => setTimeout(r, 600));
run(readFileSync(HERE + '../../arena/fx-play.js', 'utf8'));
const step = n => run(`(() => { const G = __G; for (let i = 0; i < ${n}; i++) { __now += 1000 / 60; try { ArcFxPlay.tick(); G.p.x = 0; G.p.z = 0; G.update(1 / 60); } catch (e) { (globalThis.__e = globalThis.__e || []).push(String(e && e.message || e).slice(0, 160)); }
  const due = __timers.filter(x => x.t <= __now); __timers = __timers.filter(x => x.t > __now); due.forEach(x => { try { x.fn(); } catch (e) { (globalThis.__e = globalThis.__e || []).push('timer ' + String(e && e.message || e).slice(0, 160)); } }); } })()`);
const draw = () => { run(`__G.draw()`); return grab(); };
let rel = JSON.parse(run(`JSON.stringify(ARC_RELICS.map(d => ({ id: d.id, pool: d.pool || 'gen' })))`));
if (arg('ids')) { const L = arg('ids').split(','); rel = rel.filter(r => L.includes(r.id)); }
if (arg('pool')) rel = rel.filter(r => arg('pool').split(',').includes(r.pool));
const TIMES = [0.5, 0.8, 1.1, 1.45, 1.85, 2.4].slice(0, NF);   /* 試招台在 0.4 秒時放 */
const shoot = (it) => {
  run(`(() => { const G = __G; __seed(11); try { ArcFxPlay.stop(); ArcFxPlay.clear(); ArcDirector.X.clear && ArcDirector.X.clear(); } catch (e) {} G.p.x = 0; G.p.z = 0; G.p.face = Math.PI; G.phase = 'fight'; G.relics.length = 0; globalThis.__e = []; if (typeof ArcFxTrace !== 'undefined' && ArcFxTrace.reset) ArcFxTrace.reset(); })()`);
  step(20);
  run(`ArcFxPlay.play(${JSON.stringify(it)}, { aim: Math.PI, lay: 'near' })`);
  const fr = []; let t = 0, mx = 0; const t0 = Date.now();
  for (const tt of TIMES) { const n = Math.round((tt - t) * 60); step(n); t = tt; fr.push(draw()); mx = Math.max(mx, +run(`(ArcDirector.X.items || []).length`)); }
  return { fr, mx, ms: (Date.now() - t0) / fr.length };
};
/* 底圖:每個所屬(流派會換手牌與主角的樣子)拍一次「裝上、不放」 */
const base = {};
const feat = {}, res = {};
const lum = (a, i) => (a[i] * 0.299 + a[i + 1] * 0.587 + a[i + 2] * 0.114);
/* 特徵:只看主角與前方怪物那一塊(跟縮圖同一塊),切成 64×40 格
   d = 這件遺物畫出來的亮度差(跟顏色無關)、e = 這件遺物畫出來的東西的輪廓(亮度差夠大的地方的邊緣強度) → 看得出形狀,不只是位置 */
const RX0 = Math.round(W * 0.27), RY0 = Math.round(H * 0.08), RW = Math.round(W * 0.46), RH = Math.round(H * 0.62), GW = 64, GH = 40;
const small = (a, b0) => {
  const d = new Float32Array(GW * GH), e = new Float32Array(GW * GH), n = new Float32Array(GW * GH);
  const L = (x, y) => lum(a, (y * W + x) * 4);
  for (let y = RY0 + 1; y < RY0 + RH - 1; y++) for (let x = RX0 + 1; x < RX0 + RW - 1; x++) {
    const i = (y * W + x) * 4, df = Math.abs(lum(a, i) - lum(b0, i)), c = Math.floor((y - RY0) / RH * GH) * GW + Math.floor((x - RX0) / RW * GW);
    d[c] += df; n[c]++;
    if (df > 10) { const gx = L(x + 1, y) - L(x - 1, y), gy = L(x, y + 1) - L(x, y - 1); e[c] += Math.min(255, Math.hypot(gx, gy)); }
  }
  const q = (f) => Buffer.from(Array.from(f, (v, k) => Math.max(0, Math.min(255, Math.round(v / Math.max(1, n[k]) * (f === d ? 2 : 1.5)))))).toString('base64');
  return [q(d), q(e)];
};
if (process.argv.includes('--models')) {
  /* 只看模型:每件遺物的本體放大擺在主角前方,固定姿勢、三個角度 */
  for (const r of rel) {
    run(`(() => { const G = __G; try { ArcFxPlay.stop(); ArcFxPlay.clear(); ArcDirector.X.clear && ArcDirector.X.clear(); } catch (e) {} G.p.x = 0; G.p.z = 0; G.p.face = Math.PI; })()`);
    step(5);
    const shots = [];
    for (const yaw of [0, 0.9, 1.8]) {
      const ok = run(`(() => { const S = ArcFx3.RS.sig['${r.id}']; if (!S || !S.model) return 0; const X = ArcDirector.X; const g = S.model({ tier: 3, lv: 1, sc: 1.6, big: 1 }); const w = new THREE.Group(); w.add(g); w.position.set(0, 1.6, -2.2); w.scale.setScalar(3.2); w.rotation.y = ${yaw};
        if (S.idle) try { S.idle(g, 0.8, 0.5, {}); } catch (e) {} X.put(w, 0.05, () => { w.rotation.y = ${yaw}; }); return 1; })()`);
      if (!+ok) break; step(1); shots.push(draw());
    }
    if (!shots.length) continue;
    const z = createCanvas(240 * shots.length, 200), zg = z.getContext('2d');
    shots.forEach((a, k) => zg.drawImage(toCanvas(a, 240, 200, W * 0.36, H * 0.02, W * 0.28, H * 0.42), k * 240, 0));
    writeFileSync(`${out}/${r.id}.model.jpg`, z.toBuffer('image/jpeg', 85)); process.stdout.write('m');
  }
  console.log('\n模型', rel.length); process.exit(0);
}
for (const r of rel) {
  if (!base[r.pool]) base[r.pool] = shoot({ id: 'base.' + r.pool, play: { mode: 'relic', id: r.id, act: 'idle' } }).fr;
  const s = shoot({ id: 'relic.' + r.id + '.direct', play: { mode: 'relic', id: r.id, act: 'direct' } });
  const errs = JSON.parse(run(`JSON.stringify((globalThis.__e || []).slice(0, 3).concat((ArcFx3.errs || []).slice(-2)))`));
  feat[r.id] = s.fr.map((a, k) => small(a, base[r.pool][k]));
  const strip = createCanvas(160 * NF, 90), sg = strip.getContext('2d');
  s.fr.forEach((a, k) => sg.drawImage(toCanvas(a, 160, 90, W * 0.18, H * 0.06, W * 0.64, H * 0.64), k * 160, 0));
  writeFileSync(`${out}/${r.id}.jpg`, strip.toBuffer('image/jpeg', 72));
  if (process.argv.includes('--zoom')) { const z = createCanvas(300 * 3, 200 * 2), zg = z.getContext('2d'); s.fr.forEach((a, k) => zg.drawImage(toCanvas(a, 300, 200, W * 0.27, H * 0.08, W * 0.46, H * 0.62), (k % 3) * 300, Math.floor(k / 3) * 200)); writeFileSync(`${out}/${r.id}.zoom.jpg`, z.toBuffer('image/jpeg', 85)); }
  res[r.id] = { pool: r.pool, errs, maxItems: s.mx, msPerFrame: Math.round(s.ms) };
  process.stdout.write('.');
}
writeFileSync(`${out}/feat.json`, JSON.stringify(feat));
writeFileSync(`${out}/result.json`, JSON.stringify(res, null, 1));
const bad = Object.entries(res).filter(([k, v]) => v.errs.length);
console.log('\n稽核出圖', Object.keys(res).length, '有錯', bad.length, bad.slice(0, 6).map(([k, v]) => k + ' ' + v.errs.join('|')).join('\n'));
