/* insp.mjs:模型驗收出圖。每招在 4 個時間點 × 4 個鏡頭(遊戲、正前、側面、俯視)用純模型 + 除錯標記各拍一張,排成一張表。
   --aim <度>:施法方向(0=往畫面下、180=往畫面上,預設 180),怪物整組跟著轉。--glow 1:保留光效(不是純模型)。
   原本 bake.mjs 的說明:
   Bake the dungeon's live (three.js) skill effects into pictures.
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
/* --probe: record which effect calls and engine spawns each skill makes (no pictures) */
const PROBE = has('probe');
if (PROBE) run(`(() => {
  const V = ArcVfx, G = __G; globalThis.__log = [];
  const r2 = v => Math.round(v * 100) / 100;
  const ex = (o) => { if (!o || typeof o !== 'object') return o; const r = {}; for (const k in o) { const v = o[k]; if (typeof v === 'number') r[k] = r2(v); else if (typeof v === 'string' || typeof v === 'boolean') r[k] = v; } return r; };
  const rec = (k, a) => { if (__log.len > 400) return; __log.push([r2(G.time - (__log.t0 || 0)), k, V._cur, a]); };
  ['castMark', 'shock', 'puff', 'spike', 'zap', 'slash', 'pillar', 'dome', 'circle', 'decal', 'aura', 'streak', 'glyph', 'light', 'sheetFx', 'sheetLink'].forEach(k => {
    const f = V[k]; if (typeof f !== 'function') return;
    V[k] = function () { const a = [...arguments].map(x => typeof x === 'number' ? r2(x) : (x && x.isVector3) ? 'v3' : (x && x.def) ? ('ctx:' + x.kind) : ex(x)); if (!V.__in) rec(k, a); V.__in = (V.__in || 0) + 1; try { return f.apply(this, arguments); } finally { V.__in--; } };
  });
  const fh = V.hit; V.hit = function (e, info) { rec('hit', [G.enemies.indexOf(e), info && info.amt, info && info.crit, info && info.elem]); return fh.apply(this, arguments); };
  const fb = V.bullet; V.bullet = function (b) { rec('bullet', [ex(b), !!b.homing]); return fb.apply(this, arguments); };
  const fe = V.bulletEnd; V.bulletEnd = function (b) { rec('bulletEnd', [r2(b.x), r2(b.z)]); return fe.apply(this, arguments); };
  const fz = V.zoneLook; V.zoneLook = function (z) { rec('zone', [ex(z)]); return fz.apply(this, arguments); };
  const sh = G.shield ? 1 : 0;
})()`);   // let pictures (assets/vfx sheets) finish loading
/* 60 fps steps: the game drops to half quality when frames average over 28 ms */
if (has('timing')) run(`(() => { const G = __G; globalThis.__tl = { dmg: [], fx: [], t0: 0 };
  const rel = () => Math.round((G.time - __tl.t0) * 1000) / 1000;
  const d0 = G.damage; G.damage = function (e, d, o) { if (!o || o.src !== 'dot') __tl.dmg.push(rel()); return d0.apply(this, arguments); };
  const X = typeof ArcDirector !== 'undefined' && ArcDirector.X;
  if (X && X.on) {
    const w = (k, f) => { const o = X[k]; X[k] = function () { const v = f.apply(null, arguments); if (v) __tl.fx.push([rel(), k, v]); return o.apply(this, arguments); }; };
    w('shock', (x, z, r) => (r >= 1.5 ? Math.round(r * 10) / 10 : 0));
    w('wave', () => 1); w('shake', (s) => (s >= 0.15 ? s : 0)); w('flash', () => 1);
  }
})()`);
if (arg('pre')) run(arg('pre'));   // e.g. --pre "ArcVfx.SIZE = 2.4" to try a setting
const step = n => run(`(() => { const G = __G; for (let i = 0; i < ${n}; i++) { __now += 1000 / 60; try { G.update(1 / 60); } catch (e) { (globalThis.__e = globalThis.__e || []).push(e.message); }
  const due = __timers.filter(x => x.t <= __now); __timers = __timers.filter(x => x.t > __now); due.forEach(x => { try { x.fn(); } catch (e) {} }); } })()`);
const draw = () => { run(`__G.draw()`); return grab(); };
if (has('full')) { run(`__G.draw()`); }

const list = JSON.parse(run(`JSON.stringify(ARC_SCHOOLS.map(s => { const D = arcDeck(s.id);
  return { s: s.id, items: D.cards.map(c => ({ id: c.id, zh: c.zh || c.name, fx: c.fx, ids: [c.id], kind: 'card' }))
    .concat(D.combos.map(c => ({ id: c.id, zh: c.name, fx: c.fx, kind: c.ult ? 'ult' : 'combo',
      ids: c.cards || D.cards.filter(r => r.cat === c.need.cat).slice(0, c.need.n).map(r => r.id) }))) }; }))`));
const schools = arg('schools', list.map(x => x.s).join(',')).split(',');
/* --relics: one entry per relic (max level), cast that school's first card with it on */
if (has('relics')) {
  const R = JSON.parse(run(`JSON.stringify(ARC_RELICS.map(d => ({ id: d.id, zh: d.name, pool: d.pool })))`));
  const want = arg('relics') && arg('relics') !== 'all' ? arg('relics').split(',') : null;
  for (const S of list) {
    S.items = R.filter(r => (r.pool === S.s || (r.pool === 'gen' && S.s === 'rune')) && (!want || want.includes(r.id)))
      .map(r => ({ id: 'relic-' + r.id, zh: r.zh, fx: '', kind: 'relic', relic: r.id, ids: S.items[0].ids }));
  }
}
const only = arg('only', '') ? arg('only').split(',') : null;
const AIM = (+arg('aim', 180)) * Math.PI / 180, PURE = arg('glow') ? 'false' : 'true';
const TIMES = (arg('times', '0.2,0.45,0.8,1.4')).split(',').map(Number), VIEWS = arg('views', 'game,front,side,top').split(',');
const index = [];
for (const S of list.filter(x => schools.includes(x.s))) {
  run(`__G.setSchool('${S.s}')`);
  mkdirSync(`${out}/${S.s}`, { recursive: true });
  for (const it of S.items) {
    if (only && !only.includes(it.id)) continue;
    const secs = arg('secs') ? +arg('secs') : it.kind === 'ult' ? 3.2 : it.kind === 'combo' ? 2.2 : it.kind === 'relic' ? 2.0 : 1.6;
    const ok = run(`(() => { const G = __G; __seed(7);
      if (ArcUI.modalOpen()) ArcUI.closeModal();
      G.enemies.forEach(e => { try { G.removeMesh(e.mesh); G.removeMesh(e.tele); } catch (er) {} }); G.enemies.length = 0; G.boss = null;
      try { if (typeof ArcDirector !== 'undefined' && ArcDirector.X && ArcDirector.X.clear) ArcDirector.X.clear(); } catch (er) {}
      G.p.x = 0; G.p.z = 0; G.p.face = Math.PI; G.p.hp = 9999; G.p.energy = 999; G.phase = 'fight';
      /* a cluster right in the aim line (so single-target shots hit) plus two at the sides (for area moves) */
      const spots = [[0, -3], [-0.9, -4.1], [0.9, -4.1], [0, -5.2], [-2.3, -2.4], [2.3, -2.4]];
      const ca = Math.cos(${AIM} - Math.PI), sa = Math.sin(${AIM} - Math.PI);
      spots.forEach(([x0, z0], i) => { const x = x0 * ca + z0 * sa, z = -x0 * sa + z0 * ca; const e = G.spawnAt({ x, z }, ['brute', 'caster', 'archer', 'shade', 'wisp', 'bomber'][i], { delay: 0.01 }); e.hp = e.maxHp = 1e6; e.speed = 0; e.cd = 999; });
      for (let i = 0; i < 150; i++) { __now += 1000 / 60; G.update(1 / 60); G.p.x = 0; G.p.z = 0; G.enemies.forEach(e => { e.speed = 0; e.cd = 999; e.hp = e.maxHp; });
        const due = __timers.filter(x => x.t <= __now); __timers = __timers.filter(x => x.t > __now); due.forEach(x => { try { x.fn(); } catch (e) {} }); }
      __seed(7);
      G.p.face = ${AIM}; G.p.hp = 9999; G.p.energy = 999; G.phase = 'fight';
      if (globalThis.ArcInspect) { ArcInspect.set({ clearHits: true, aim: ${AIM} }); }
      G.relics = []; ${it.relic ? `try { G.addRelic('${it.relic}'); G.addRelic('${it.relic}'); G.addRelic('${it.relic}'); } catch (e) {}` : ''}
      const ids = ${JSON.stringify(it.ids)};
      while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
      ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; });
      G.sel = ids.map((_, i) => i);
      const r = G.recipe(); if (!r.ok) return 'no recipe ' + r.why;
      if (globalThis.__log) { __log.length = 0; __log.t0 = G.time; } if (globalThis.__tl) { __tl.dmg = []; __tl.fx = []; __tl.t0 = G.time; } G.aim = () => ${AIM}; globalThis.__id0 = new THREE.Object3D().id; G.cast(); return 'ok:' + ArcVfx.q + ':' + (ArcVfx.ultGL ? !ArcVfx.ultGL.dead : 'x'); })()`);
    if (!ok.startsWith('ok')) { console.log(S.s, it.id, ok); continue; }
    if (ok !== 'ok:1:true') console.log('\n  quality', it.id, ok);
    const shots = []; let tNow = 0;
    for (const T of TIMES) {
      const n = Math.max(0, Math.round((T - tNow) * 60)); if (n) step(n); tNow = T;
      for (const v of VIEWS) { run(`ArcInspect.set({ pure: ${PURE}, debug: true, view: '${v}', dist: 7 })`); shots.push(draw()); }
      run(`ArcInspect.set({ pure: false, debug: false, view: 'game' })`);
      if (arg('probe')) { const r = run(arg('probe')); if (r && r !== '[]') console.log('PROBE', S.s + '/' + it.id, T, r); }
    }
    const frames = shots, TL = null;
    const tw = FW, th = FH, cols = VIEWS.length, rows = TIMES.length;
    const sheet = createCanvas(tw * cols, th * rows), sg = sheet.getContext('2d');
    shots.forEach((c, k) => sg.drawImage(c, (k % cols) * tw, Math.floor(k / cols) * th));
    sg.fillStyle = '#fff'; sg.font = '14px sans-serif';
    TIMES.forEach((T, r) => sg.fillText(T + 's', 4, r * th + 16));
    writeFileSync(`${out}/${S.s}/${it.id}.png`, sheet.toBuffer('image/png'));
    index.push({ school: S.s, ...it, frames: frames.length, ...(TL ? { timing: TL } : {}) });
    process.stdout.write(`${S.s}/${it.id} `);
  }
}
if (arg('dump')) console.log('DUMP', run(arg('dump')));
writeFileSync(`${out}/index.json`, JSON.stringify(index, null, 1));
const e = run('globalThis.__e || []');
console.log('\ndone', index.length, 'errors', e.length, e.slice(0, 5), B.errs.slice(0, 5));
