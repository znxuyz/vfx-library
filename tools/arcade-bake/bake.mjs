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
      spots.forEach(([x, z], i) => { const e = G.spawnAt({ x, z }, ['brute', 'caster', 'archer', 'shade', 'wisp', 'bomber'][i], { delay: 0.01 }); e.hp = e.maxHp = 1e6; e.speed = 0; e.cd = 999; });
      for (let i = 0; i < 150; i++) { __now += 1000 / 60; G.update(1 / 60); G.p.x = 0; G.p.z = 0; G.enemies.forEach(e => { e.speed = 0; e.cd = 999; e.hp = e.maxHp; });
        const due = __timers.filter(x => x.t <= __now); __timers = __timers.filter(x => x.t > __now); due.forEach(x => { try { x.fn(); } catch (e) {} }); }
      __seed(7);
      G.p.face = Math.PI; G.p.hp = 9999; G.p.energy = 999; G.phase = 'fight';
      G.relics = []; ${it.relic ? `try { G.addRelic('${it.relic}'); G.addRelic('${it.relic}'); G.addRelic('${it.relic}'); } catch (e) {}` : ''}
      const ids = ${JSON.stringify(it.ids)};
      while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
      ids.forEach((id, i) => { G.hand[i] = { id, t: 0 }; });
      G.sel = ids.map((_, i) => i);
      const r = G.recipe(); if (!r.ok) return 'no recipe ' + r.why;
      if (globalThis.__log) { __log.length = 0; __log.t0 = G.time; } if (globalThis.__tl) { __tl.dmg = []; __tl.fx = []; __tl.t0 = G.time; } G.aim = () => Math.PI; G.cast(); return 'ok:' + ArcVfx.q + ':' + (ArcVfx.ultGL ? !ArcVfx.ultGL.dead : 'x'); })()`);
    if (!ok.startsWith('ok')) { console.log(S.s, it.id, ok); continue; }
    if (ok !== 'ok:1:true') console.log('\n  quality', it.id, ok);
    const nT = Math.round(secs * 60), every = 4, frames = [];
    if (it.relic) run(`__G.enemies.forEach((e, i) => { if (i < 3) e.hp = e.maxHp = 25; })`);   // let the card kill a few so on-kill relics fire
    for (let f = 0; f < nT; f += every) {
      if (PROBE) { step(every); continue; }
      if (it.relic && f === 40) run(`(() => { const G = __G; try { G.p.hp = 60; G.hurt(12, { elem: 'fire' }); } catch (e) {} try { G.dash && G.dash(0, 2, 10); } catch (e) {} })()`);
      step(every); frames.push(draw());
    }
    if (PROBE) { const st = JSON.parse(run(`JSON.stringify({ log: __log, p: { x: Math.round(__G.p.x*100)/100, z: Math.round(__G.p.z*100)/100, sh: __G.p.shield||0, buffs: (__G.p.buffs||[]).map(b=>b.id), decoys: __G.decoys.length, hp: __G.p.hp } })`));
      index.push({ school: S.s, ...it, probe: st }); process.stdout.write('.'); continue; }
    const TL = has('timing') ? JSON.parse(run('JSON.stringify(globalThis.__tl || null)')) : null;
    /* contact strip: NSHOW evenly spaced frames, centre crop */
    const tw = FW, th = FH;
    const strip = createCanvas(tw * NSHOW, th), sg = strip.getContext('2d');
    for (let k = 0; k < NSHOW; k++) {
      const fr = frames[Math.min(frames.length - 1, Math.floor((k + 0.5) * frames.length / NSHOW))];
      sg.drawImage(fr, k * tw, 0);
    }
    writeFileSync(`${out}/${S.s}/${it.id}.png`, strip.toBuffer('image/png'));
    if (has('sheet')) {
      /* full sheet for the library preview: every other render (15 fps), 320×240 cells, 6 per row */
      const fw = FW, fh = FH, cols = 6, keep = frames;
      const rows = Math.ceil(keep.length / cols), sh = createCanvas(fw * cols, fh * rows), g2 = sh.getContext('2d');
      keep.forEach((fr, k) => g2.drawImage(fr, (k % cols) * fw, Math.floor(k / cols) * fh));
      mkdirSync(`${out}/sheets`, { recursive: true });
      writeFileSync(`${out}/sheets/${S.s}-${it.id}.webp`, sh.toBuffer('image/webp', +arg('q', 72)));
      writeFileSync(`${out}/sheets/${S.s}-${it.id}.json`, JSON.stringify({ id: S.s + '-' + it.id, name: it.zh, school: S.s, kind: it.kind,
        frameWidth: fw, frameHeight: fh, frames: keep.length, cols, rows, fps: 15, loop: false }));
    }

    index.push({ school: S.s, ...it, frames: frames.length, ...(TL ? { timing: TL } : {}) });
    process.stdout.write(`${S.s}/${it.id} `);
  }
}
if (arg('dump')) console.log('DUMP', run(arg('dump')));
writeFileSync(`${out}/index.json`, JSON.stringify(index, null, 1));
const e = run('globalThis.__e || []');
console.log('\ndone', index.length, 'errors', e.length, e.slice(0, 5), B.errs.slice(0, 5));
