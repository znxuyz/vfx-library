/* 量地下城特效每一格要花多久(分畫質檔)。
   xvfb-run -a node perf.mjs --live <dir> --tier high|mid|low|none --school rune [--secs 12] [--enemies 10] [--w 1024 --h 768]
   每 0.4 秒放下一招(單牌、組合技、大招輪流),場上 10 隻怪,遊戲照 60 fps 跑。
   每一格分開量:遊戲邏輯 + 特效更新(update)、畫面(draw,含等 GPU 畫完),再記下 draw call 數和粒子數。
   雲端機器是用 CPU 模擬 WebGL,畫面的毫秒數比平板的 GPU 慢很多,只能拿來比各檔之間的差距;
   draw call、粒子數、邏輯毫秒數比較接近真機。 */
import { bootArcade } from './vm.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const root = arg('root', '/home/claude/znxuyz/classroomsystem-plus');
const live = arg('live', '');
const W = +arg('w', 1024), H = +arg('h', 768);
const tier = arg('tier', 'high'), school = arg('school', 'rune'), secs = +arg('secs', 12), NE = +arg('enemies', 10);
const B = bootArcade({ root, live, W, H });
if (B.loadErr.length) { console.error(B.loadErr); process.exit(1); }
const { run, gl } = B;
await run(`(async () => {
  const G = ArcGame;
  let seed = 3; Math.random = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' };
  ArcMeta.data.aimHint = false;
  const opt = { stats: ArcMeta.startStats(), school: '${school}', schools: ArcMeta.data.schools, picked: true, floor: 1, control: 'keys',
    onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) };
  await G.start(__fake('host'), opt);
  G.renderer.setSize(${W}, ${H}, false); G.camera.aspect = ${W} / ${H}; G.camera.updateProjectionMatrix();
  G.renderer.info.autoReset = false;
  globalThis.__G = G;
})()`);
if (tier !== 'none') run(`if (ArcVfx.setTier) ArcVfx.setTier('${tier}')`);
const items = JSON.parse(run(`(() => { const D = arcDeck('${school}');
  const cards = D.cards.map(c => [c.id]);
  const combos = D.combos.filter(c => !c.ult).map(c => c.cards || D.cards.filter(r => r.cat === c.need.cat).slice(0, c.need.n).map(r => r.id));
  const ults = D.combos.filter(c => c.ult).map(c => c.cards || D.cards.filter(r => r.cat === c.need.cat).slice(0, c.need.n).map(r => r.id));
  const seq = []; for (let i = 0; i < 30; i++) seq.push(i % 6 === 5 ? ults[(i / 6 | 0) % ults.length] : i % 3 === 2 ? combos[i % combos.length] : cards[(i * 7) % cards.length]);
  return JSON.stringify(seq); })()`));
run(`(() => { const G = __G; G.setSchool('${school}');
  G.enemies.forEach(e => { try { G.removeMesh(e.mesh); G.removeMesh(e.tele); } catch (er) {} }); G.enemies.length = 0; G.boss = null;
  const types = ['brute', 'caster', 'archer', 'shade', 'wisp', 'bomber'];
  for (let i = 0; i < ${NE}; i++) { const a = i / ${NE} * 6.283, r = 2.5 + (i % 3) * 1.2;
    const e = G.spawnAt({ x: Math.sin(a) * r, z: -1 + Math.cos(a) * r }, types[i % 6], { delay: 0.01 }); e.hp = e.maxHp = 1e6; e.cd = 999; }
  for (let i = 0; i < 60; i++) { __now += 1000 / 60; G.update(1 / 60); } })()`);
const castNext = (ids) => run(`(() => { const G = __G; G.p.hp = 9999; G.p.energy = 999; G.phase = 'fight'; if (ArcUI.modalOpen()) ArcUI.closeModal();
  G.enemies.forEach(e => { e.hp = e.maxHp; e.cd = 999; });
  const ids = ${JSON.stringify(ids)}; while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
  ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; }); G.sel = ids.map((_, i) => i);
  const r = G.recipe(); if (!r.ok) return 'x'; const e = G.enemies[0]; G.aim = () => e ? Math.atan2(e.x - G.p.x, e.z - G.p.z) : 0; G.cast(); return 'ok'; })()`);
const rows = [];
const N = Math.round(secs * 60);
let k = 0;
for (let f = 0; f < N; f++) {
  if (f % 24 === 0 && !process.argv.includes('--nocast')) castNext(items[k++ % items.length]);
  const t0 = process.hrtime.bigint();
  run(`(() => { const G = __G; __now += 1000 / 60; try { G.update(1 / 60); } catch (e) {}
    const due = __timers.filter(x => x.t <= __now); __timers = __timers.filter(x => x.t > __now); due.forEach(x => { try { x.fn(); } catch (e) {} }); })()`);
  const t1 = process.hrtime.bigint();
  run(`__G.renderer.info.reset(); __G.draw()`);
  gl.finish();
  const t2 = process.hrtime.bigint();
  const st = JSON.parse(run(`JSON.stringify({ c: __G.renderer.info.render.calls, tri: __G.renderer.info.render.triangles, n: ArcVfx.n || 0,
    gl: !!(ArcVfx.ultGL && !ArcVfx.ultGL.dead), t: ArcVfx.tier || '-' })`));
  rows.push({ u: Number(t1 - t0) / 1e6, d: Number(t2 - t1) / 1e6, ...st });
}
if (process.argv.includes('--census')) {
  console.log(run(`(() => { const C = {}; let n = 0; __G.scene.traverseVisible(o => { if (!o.isMesh && !o.isSprite && !o.isPoints && !o.isLine) return; n++;
    const k = (o.isSprite ? 'Sprite' : o.isPoints ? 'Points' : o.isLine ? 'Line' : 'Mesh') + ':' + (o.geometry && o.geometry.type) + ':' + (o.material && o.material.type) + ':' + (o.userData && o.userData.vfx || o.name || '');
    C[k] = (C[k] || 0) + 1; }); return JSON.stringify(Object.entries(C).sort((a, b) => b[1] - a[1]).slice(0, 25)) + ' total ' + n; })()`));
}
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const U = rows.map(r => r.u), D = rows.map(r => r.d), C = rows.map(r => r.c), P = rows.map(r => r.n), T = rows.map(r => r.tri);
const out = { school, tier, frames: rows.length, endTier: rows[rows.length - 1].t,
  upd: { p50: q(U, .5), p95: q(U, .95), max: Math.max(...U) }, draw: { p50: q(D, .5), p95: q(D, .95), max: Math.max(...D) },
  calls: { p50: q(C, .5), p95: q(C, .95), max: Math.max(...C) }, parts: { p50: q(P, .5), p95: q(P, .95), max: Math.max(...P) },
  tris: { p95: q(T, .95) }, errs: run('(globalThis.__e || []).length') };
console.log(JSON.stringify(out));
