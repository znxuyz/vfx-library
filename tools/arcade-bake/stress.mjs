/* Bake the dungeon's live (three.js) skill effects into pictures.
   node bake.mjs --root <dungeon repo> [--live <dir of js/arcade overrides>] --out <dir>
                 [--schools rune,tarot] [--only id,id] [--frames 8] [--sheet]
   Run under xvfb-run (headless WebGL).  For each card / combo / ultimate it opens
   the real game, puts four sturdy enemies in front of the hero, casts, and renders
   what the player would see.  --sheet also writes a full sprite sheet + json. */
import { bootArcade } from './vm.mjs';
import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync, mkdirSync } from 'node:fs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const has = k => process.argv.includes('--' + k);
const root = arg('root', '/home/claude/znxuyz/classroomsystem-plus');
const live = arg('live', '');
const out = arg('out', '/tmp/bake');
const W = +arg('w', 960), H = +arg('h', 540);
const NSHOW = +arg('frames', 8);
const addF = arg('add', '') ? arg('add').split(',') : [];
const B = bootArcade({ root, live, W, H, inject: addF.length || arg('pre-js') ? { after: arg('after', 'js/arcade/04s-vfx-foes.js'), files: addF, pre: arg('pre-js') ? arg('pre-js').split(',') : null } : null, only: arg('only-src') ? new RegExp(arg('only-src')) : null });
if (B.loadErr.length) { console.error(B.loadErr); process.exit(1); }
const { run, gl } = B;

/* one reusable full-size canvas; each frame is kept only as a small centre crop */
const FULL = createCanvas(W, H), FG = FULL.getContext('2d'), FIM = FG.createImageData(W, H), PX = new Uint8Array(W * H * 4);
const CW = Math.round(W * +arg('crop', 0.55)), CH = Math.round(CW * 0.75), X0 = (W - CW) / 2, Y0 = H * 0.5 - CH * 0.62;
const FW = +arg('fw', 320), FH = Math.round(FW * CH / CW);
const grab = () => {
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, PX);
  for (let y = 0; y < H; y++) FIM.data.set(PX.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
  FG.putImageData(FIM, 0, 0);
  const c = createCanvas(FW, FH);
  c.getContext('2d').drawImage(FULL, X0, Y0, CW, CH, 0, 0, FW, FH);
  return c;
};
await run(`(async () => {
  const G = ArcGame;
  let seed = 1; Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  globalThis.__seed = s => { seed = s; };
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.data.aimHint = false;
  const opt = { stats: ArcMeta.startStats(), school: 'rune', schools: ArcMeta.data.schools, picked: true, floor: 1, control: 'keys',
    onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) };
  await G.start(__fake('host'), opt);
  G.renderer.setSize(${W}, ${H}, false); G.camera.aspect = ${W} / ${H}; G.camera.updateProjectionMatrix();
  globalThis.__G = G;
})()`);

await new Promise(r => setTimeout(r, 800));

/* stress.mjs:多招同時施放。--set "id,id,..."(每個 id 依序在 --gap 秒間隔內放出),量每格的時間、典藏層物件數、畫面過曝比例 */
if (arg('pre')) run(arg('pre'));
const step = n => run(`(() => { const G = __G; for (let i = 0; i < ${n}; i++) { __now += 1000 / 60; try { G.update(1 / 60); } catch (e) { (globalThis.__e = globalThis.__e || []).push(e.message); }
  const due = __timers.filter(x => x.t <= __now); __timers = __timers.filter(x => x.t > __now); due.forEach(x => { try { x.fn(); } catch (e) {} }); } })()`);
const set = arg('set').split(',');
const gap = +arg('gap', 0.1), secs = +arg('secs', 3.5);
run(`(() => { const G = __G; __seed(7);
  if (ArcUI.modalOpen()) ArcUI.closeModal();
  G.enemies.forEach(e => { try { G.removeMesh(e.mesh); G.removeMesh(e.tele); } catch (er) {} }); G.enemies.length = 0; G.boss = null;
  G.p.x = 0; G.p.z = 0; G.p.face = Math.PI; G.p.hp = 99999; G.p.energy = 9999; G.phase = 'fight';
  const kinds = ['brute', 'caster', 'archer', 'shade', 'wisp', 'bomber'];
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, r = 2.2 + (i % 3) * 1.3; const e = G.spawnAt({ x: Math.sin(a) * r, z: -2 + Math.cos(a) * r }, kinds[i % 6], { delay: 0.01 }); e.hp = e.maxHp = 1e6; e.speed = 0; e.cd = 999; }
  for (let i = 0; i < 90; i++) { __now += 1000 / 60; G.update(1 / 60); G.p.x = 0; G.p.z = 0; G.enemies.forEach(e => { e.speed = 0; e.cd = 999; e.hp = e.maxHp; }); }
  G.aim = () => Math.PI;
})()`);
const castOne = (id) => run(`(() => { const G = __G; let ids = [${JSON.stringify(id)}];
  for (const s of ARC_SCHOOLS) { const D = arcDeck(s.id); const c = D.combos.find(c => c.id === ${JSON.stringify(id)}); if (c) ids = c.cards || D.cards.filter(r => r.cat === c.need.cat).slice(0, c.need.n).map(r => r.id); if (c || D.cards.some(r => r.id === ${JSON.stringify(id)})) { G.opt.school = s.id; G.S = D; } }
  while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
  ids.forEach((x, i) => { G.hand[i] = { id: x, t: 0 }; }); G.sel = ids.map((_, i) => i);
  G.p.energy = 9999; G.casting = null; G.castT = 0; G.gcd = 0; if (G.p) G.p.castLock = 0;
  const r = G.recipe(); if (!r.ok) return 'no:' + r.why; G.cast(); return 'ok'; })()`);
const mem0 = JSON.parse(run('JSON.stringify(__G.renderer.info.memory)'));
const res = [], times = [], items = [], sat = [];
let next = 0, ci = 0;
const FR = Math.round(secs * 60);
mkdirSync(out, { recursive: true });
const shots = [];
for (let f = 0; f < FR; f++) {
  if (ci < set.length && f / 60 >= next) { res.push([set[ci], castOne(set[ci])]); ci++; next += gap; }
  const t0 = performance.now(); step(1); run('__G.draw()'); const dt = performance.now() - t0; times.push(dt);
  if (f % 6 === 0) { const c = grab(); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if ((d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) > 235) n++; sat.push(n / (d.length / 4)); if (f % 12 === 0 && shots.length < 8) shots.push(c);
    items.push(JSON.parse(run(`JSON.stringify(typeof ArcDirector !== 'undefined' && ArcDirector.X && ArcDirector.X.items ? [ArcDirector.X.items.length, ArcDirector.X.LP && ArcDirector.X.LP.lvl, ArcVfx.q] : [0, null, ArcVfx.q])`))); }
}
const strip = createCanvas(FW * shots.length, FH), sg = strip.getContext('2d'); shots.forEach((c, k) => sg.drawImage(c, k * FW, 0));
writeFileSync(`${out}/stress.png`, strip.toBuffer('image/png'));
const s = times.slice().sort((a, b) => a - b), q = p => Math.round(s[Math.floor(p * (s.length - 1))] * 10) / 10;
for (let f = 0; f < 360; f++) step(1); run('__G.draw()');   /* 放完再等 6 秒,看幾何與貼圖有沒有回到原本的數量(有沒有洩漏) */
const mem1 = JSON.parse(run('JSON.stringify(__G.renderer.info.memory)'));
const e = run('globalThis.__e || []');
const rep = { mem0, mem1, set, cast: res, frameMs: { p50: q(0.5), p90: q(0.9), max: q(1) }, maxItems: Math.max(...items.map(x => x[0])), lvl: items.map(x => x[1]).filter(x => x != null).slice(-1)[0], quality: items.slice(-1)[0][2], maxSat: Math.round(Math.max(...sat) * 1000) / 10, errors: e.length, errs: e.slice(0, 3).concat(B.errs.slice(0, 3)) };
writeFileSync(`${out}/stress.json`, JSON.stringify(rep, null, 1));
console.log('STRESS', JSON.stringify(rep));
