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
const B = bootArcade({ root, live, W, H });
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

await new Promise(r => setTimeout(r, 800));   // let pictures (assets/vfx sheets) finish loading
/* 60 fps steps: the game drops to half quality when frames average over 28 ms */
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
    const secs = it.kind === 'ult' ? 3.2 : it.kind === 'combo' ? 2.2 : it.kind === 'relic' ? 2.0 : 1.6;
    const ok = run(`(() => { const G = __G; __seed(7);
      if (ArcUI.modalOpen()) ArcUI.closeModal();
      G.enemies.forEach(e => { try { G.removeMesh(e.mesh); G.removeMesh(e.tele); } catch (er) {} }); G.enemies.length = 0; G.boss = null;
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
      G.aim = () => Math.PI; G.cast(); return 'ok:' + ArcVfx.q + ':' + (ArcVfx.ultGL ? !ArcVfx.ultGL.dead : 'x'); })()`);
    if (!ok.startsWith('ok')) { console.log(S.s, it.id, ok); continue; }
    if (ok !== 'ok:1:true') console.log('\n  quality', it.id, ok);
    const nT = Math.round(secs * 60), every = 4, frames = [];
    if (it.relic) run(`__G.enemies.forEach((e, i) => { if (i < 3) e.hp = e.maxHp = 25; })`);   // let the card kill a few so on-kill relics fire
    for (let f = 0; f < nT; f += every) {
      if (it.relic && f === 40) run(`(() => { const G = __G; try { G.p.hp = 60; G.hurt(12, { elem: 'fire' }); } catch (e) {} try { G.dash && G.dash(0, 2, 10); } catch (e) {} })()`);
      step(every); frames.push(draw());
    }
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

    index.push({ school: S.s, ...it, frames: frames.length });
    process.stdout.write(`${S.s}/${it.id} `);
  }
}
if (arg('dump')) console.log('DUMP', run(arg('dump')));
writeFileSync(`${out}/index.json`, JSON.stringify(index, null, 1));
const e = run('globalThis.__e || []');
console.log('\ndone', index.length, 'errors', e.length, e.slice(0, 5), B.errs.slice(0, 5));
