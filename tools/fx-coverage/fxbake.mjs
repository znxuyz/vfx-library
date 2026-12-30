/* 特效總表裡的項目實際出圖(headless WebGL,真的 three.js 與真的地下城程式)
   node fxbake.mjs --root /tmp/fxgame --out /tmp/fxb/new [--old] [--cat foe] [--ids a,b] [--limit 40] [--tier high] [--frames 8]
   · 播放的方法跟特效庫試招台一模一樣(載入 arena/fx-play.js 叫 ArcFxPlay.play)
   · --old:關掉特效 3.0(= 修改前的正式版)
   · 每一項輸出一條 8 格的縮圖 <id>.png,另外記每一項的錯誤數、最多同時幾個典藏物件、GPU 粒子、平均每格毫秒 */
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
const HERE = new URL('.', import.meta.url).pathname;
const { bootArcade } = await import(HERE + '../arcade-bake/vm.mjs');
const { createCanvas } = await import(HERE + '../arcade-bake/node_modules/@napi-rs/canvas/index.js');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const has = k => process.argv.includes('--' + k);
const root = arg('root', '/tmp/fxgame'), out = arg('out', '/tmp/fxb'), W = +arg('w', 960), H = +arg('h', 540), NSHOW = +arg('frames', 8);
mkdirSync(out, { recursive: true });
const pre = '/tmp/fxbake-pre.js';
writeFileSync(pre, `localStorage.setItem('arc-gfx', '${arg('tier', 'high')}'); ${has('old') ? "localStorage.setItem('arc_fx3', '0');" : "localStorage.removeItem('arc_fx3');"}`);
const B = bootArcade({ root, W, H, inject: { after: 'none', files: [], pre: [pre] } });
if (B.loadErr.length) { console.error(B.loadErr); process.exit(1); }
const { run, gl } = B;
const CAT = JSON.parse(readFileSync(HERE + '../../arena/fx-catalog.json', 'utf8'));
let items = CAT.items.filter(x => x.play && x.play.mode !== 'skill');
if (arg('cat')) items = items.filter(x => arg('cat').split(',').includes(x.cat));
if (arg('ids')) { const L = arg('ids').split(','); items = items.filter(x => L.includes(x.id)); }
if (arg('grep')) items = items.filter(x => new RegExp(arg('grep')).test(x.id));
if (arg('limit')) items = items.slice(0, +arg('limit'));

const FULL = createCanvas(W, H), FG = FULL.getContext('2d'), FIM = FG.createImageData(W, H), PX = new Uint8Array(W * H * 4);
const CW = Math.round(W * +arg('crop', 0.42)), CH = Math.round(CW * 0.66), X0 = (W - CW) / 2, Y0 = Math.max(0, H * +arg('cy', 0.36) - CH * 0.5);
const FW = +arg('fw', 300), FH = Math.round(FW * CH / CW);
const grab = () => {
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, PX);
  for (let y = 0; y < H; y++) FIM.data.set(PX.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
  FG.putImageData(FIM, 0, 0);
  const c = createCanvas(FW, FH); c.getContext('2d').drawImage(FULL, X0, Y0, CW, CH, 0, 0, FW, FH); return c;
};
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
const step = n => run(`(() => { const G = __G; for (let i = 0; i < ${n}; i++) { __now += 1000 / 60; try { ArcFxPlay.tick(); G.update(1 / 60); } catch (e) { (globalThis.__e = globalThis.__e || []).push(e.message); }
  const due = __timers.filter(x => x.t <= __now); __timers = __timers.filter(x => x.t > __now); due.forEach(x => { try { x.fn(); } catch (e) { (globalThis.__e = globalThis.__e || []).push('timer ' + e.message); } }); } })()`);
const draw = () => { run(`__G.draw()`); return grab(); };
const res = {};
for (const it of items) {
  run(`(() => { const G = __G; __seed(11); try { ArcFxPlay.stop(); ArcFxPlay.clear(); } catch (e) {} if (ArcUI.modalOpen()) ArcUI.closeModal();
    G.p.x = 0; G.p.z = 0; G.p.face = Math.PI; G.phase = 'fight'; G.relics.length = 0; globalThis.__e = []; })()`);
  step(30);
  const e0 = +run(`(ArcDirector.errs || []).length`);
  const T = +run(`ArcFxPlay.play(${JSON.stringify(it)}, { aim: Math.PI, lay: 'near' }) || 3`);
  const secs = Math.min(7, T + 0.4), nT = Math.round(secs * 60), every = Math.max(2, Math.round(nT / 32)), frames = [];
  let mx = 0, t0 = Date.now();
  for (let f = 0; f < nT; f += every) { run(`(() => { const p = __G.p; p.x = 0; p.z = 0; })()`); step(every); frames.push(draw()); mx = Math.max(mx, +run(`(ArcDirector.X.items || []).length`)); }
  const ms = (Date.now() - t0) / frames.length;
  const strip = createCanvas(FW * NSHOW, FH), sg = strip.getContext('2d');
  /* 8 格:平均分在有變化的那段時間 */
  for (let k = 0; k < NSHOW; k++) sg.drawImage(frames[Math.min(frames.length - 1, Math.floor((k + 0.5) * frames.length / NSHOW))], k * FW, 0);
  const fn = it.id.replace(/[^a-zA-Z0-9.]/g, '_');
  writeFileSync(`${out}/${fn}.png`, strip.toBuffer('image/png'));
  res[it.id] = { errs: JSON.parse(run(`JSON.stringify((globalThis.__e || []).slice(0, 3))`)), dirErrs: +run(`(ArcDirector.errs || []).length`) - e0, maxItems: mx, msPerFrame: Math.round(ms), frames: frames.length };
  process.stdout.write('.');
}
writeFileSync(`${out}/result.json`, JSON.stringify(res, null, 1));
const bad = Object.entries(res).filter(([k, v]) => v.errs.length || v.dirErrs);
console.log('\n出圖', Object.keys(res).length, '有錯', bad.length, bad.slice(0, 5).map(([k, v]) => k + ' ' + v.errs.concat(v.dirErrs ? ['dir ' + v.dirErrs] : []).join('|')).join('\n'));
