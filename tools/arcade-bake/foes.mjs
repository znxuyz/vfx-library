/* Bake the dungeon's ENEMY effects (spawn telegraph, attacks, bullets, hit, death; bosses too) into pictures.
   node foes.mjs --root <dungeon> [--live dir] --out <dir> [--only wisp,knight] [--sheet]
   (setup copied from bake.mjs)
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
const CW = Math.round(W * +arg('crop', 0.55)), CH = Math.round(CW * 0.75), X0 = (W - CW) / 2, Y0 = Math.max(0, H * 0.5 - CH * 0.62);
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


const FOES = [
  { id: 'wisp', zh: '霧魂', n: 3 }, { id: 'archer', zh: '骨弓手', n: 2 }, { id: 'brute', zh: '岩甲蟲', n: 1 },
  { id: 'caster', zh: '咒術師', n: 2 }, { id: 'bomber', zh: '爆裂菇', n: 3 }, { id: 'frostbat', zh: '霜翼蝠', n: 3 },
  { id: 'lavaslug', zh: '熔岩蛞蝓', n: 1 }, { id: 'shade', zh: '影刺客', n: 2 },
  { id: 'knight', zh: '霧影騎士', boss: true, secs: 5.2 }, { id: 'treant', zh: '深淵樹妖', boss: true, secs: 5.2 },
  { id: 'warden', zh: '混沌守門者', boss: true, secs: 5.2 }
];
const only = arg('only', '') ? arg('only').split(',') : null;
run(`(() => { const G = __G; G.plan = []; G.waveCleared = () => {}; G.nextStep = () => {}; })()`);
const index = [];
mkdirSync(`${out}/foes`, { recursive: true });
for (const it of FOES) {
  if (only && !only.includes(it.id)) continue;
  const ok = run(`(() => { const G = __G; __seed(11);
    if (ArcUI.modalOpen()) ArcUI.closeModal();
    G.enemies.forEach(e => { try { G.removeMesh(e.mesh); G.removeMesh(e.tele); } catch (er) {} }); G.enemies.length = 0; G.boss = null;
    G.ebullets.forEach(b => G.removeMesh(b)); G.ebullets.length = 0;
    G.p.x = 0; G.p.z = 0; G.p.face = Math.PI; G.p.hp = 9999; G.p.maxHp = 9999; G.phase = 'fight';
    for (let i = 0; i < 90; i++) { __now += 1000 / 60; G.update(1 / 60); G.p.x = 0; G.p.z = 0; }
    __seed(11);
    const n = ${it.n || 1};
    for (let i = 0; i < n; i++) {
      const x = n === 1 ? 0 : (i / (n - 1) - 0.5) * 3.2, z = ${it.boss ? -6.5 : -5} + Math.abs(x) * 0.3;
      const e = G.spawnAt({ x, z }, '${it.id}', { delay: 0.5, boss: ${!!it.boss} });
      e.hp = e.maxHp = 1e6; e.cd = 0.6 + i * 0.35;
      if (${!!it.boss}) { e.r = e.def.r; G.boss = e; }
    }
    return 'ok'; })()`);
  if (ok !== 'ok') { console.log(it.id, ok); continue; }
  const secs = it.secs || 3.0, nT = Math.round(secs * 60), every = it.boss ? 6 : 4, frames = [];
  for (let f = 0; f < nT; f += every) {
    run(`(() => { const p = __G.p; p.x = 0; p.z = 0; p.hp = 9999; p.face = Math.PI; })()`);
    step(every); frames.push(draw());
  }
  /* kill them (death effect) and let it play */
  run(`(() => { const G = __G; G.enemies.slice().forEach(e => { e.hp = 1; try { G.damage(e, 50, { elem: 'phys', noCrit: true }); } catch (er) { G.kill(e); } }); })()`);
  for (let f = 0; f < (it.boss ? 72 : 56); f += every) { step(every); frames.push(draw()); }
  const strip = createCanvas(FW * NSHOW, FH), sg = strip.getContext('2d');
  for (let k = 0; k < NSHOW; k++) sg.drawImage(frames[Math.min(frames.length - 1, Math.floor((k + 0.5) * frames.length / NSHOW))], k * FW, 0);
  writeFileSync(`${out}/foes/${it.id}.png`, strip.toBuffer('image/png'));
  if (has('sheet')) {
    const cols = 8, rows = Math.ceil(frames.length / cols), sh = createCanvas(FW * cols, FH * rows), g2 = sh.getContext('2d');
    frames.forEach((fr, k) => g2.drawImage(fr, (k % cols) * FW, Math.floor(k / cols) * FH));
    mkdirSync(`${out}/sheets`, { recursive: true });
    writeFileSync(`${out}/sheets/foe-${it.id}.webp`, sh.toBuffer('image/webp', +arg('q', 72)));
    writeFileSync(`${out}/sheets/foe-${it.id}.json`, JSON.stringify({ id: 'foe-' + it.id, name: it.zh, kind: it.boss ? 'boss' : 'foe',
      frameWidth: FW, frameHeight: FH, frames: frames.length, cols, rows, fps: it.boss ? 10 : 15, loop: false }));
  }
  index.push({ school: 'foe', id: it.id, zh: it.zh, kind: it.boss ? 'boss' : 'foe', frames: frames.length });
  process.stdout.write(it.id + ' ');
}
writeFileSync(`${out}/index-foes.json`, JSON.stringify(index, null, 1));
const e = run('globalThis.__e || []');
console.log('\ndone', index.length, 'errors', e.length, e.slice(0, 5), B.errs.slice(0, 5));
