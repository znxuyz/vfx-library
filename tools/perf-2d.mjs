/* 量 2D 序列幀特效在各畫質檔下每一格要畫多久。
   node tools/perf-2d.mjs [--n 40] [--frames 240] [--w 1024 --h 768]
   場上一直保持 n 個特效在播(火、冰、雷、大招各種混著),三成加殘影、三成加火花、一成加鏡像。
   用的是 CPU 畫的 canvas(skia),瀏覽器有 GPU 時通常更快,所以看的是各檔之間的差距。
   需要 tools/arcade-bake/node_modules 裡的 @napi-rs/canvas。 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const ROOT = new URL('..', import.meta.url).pathname;
const { createCanvas, Image: NImage } = require(ROOT + 'tools/arcade-bake/node_modules/@napi-rs/canvas');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const N = +arg('n', 40), F = +arg('frames', 240), W = +arg('w', 1024), H = +arg('h', 768);
globalThis.Image = class { set src(p) { const im = new NImage(); im.onload = () => { this.img = im; this.width = im.width; this.naturalWidth = im.width; this.height = im.height; this.onload && this.onload(); };
  im.onerror = e => this.onerror && this.onerror(e); im.src = readFileSync(ROOT + p.replace(/^\.?\//, '')); } };
require(ROOT + 'player/vfx-sprite.js');
const VFX = globalThis.VFX;
const man = JSON.parse(readFileSync(ROOT + 'library/manifest.json', 'utf8'));
const ids = man.effects.filter(e => !e.loop && e.category !== 'character').map(e => e.id);
const pick = (i) => ids[(i * 37) % ids.length];
const cv = createCanvas(W, H), g = cv.getContext('2d');
// napi drawImage needs its own Image object
const realDraw = g.drawImage.bind(g);
g.drawImage = (im, ...a) => realDraw(im.img || im, ...a);
const res = {};
for (const tier of ['high', 'mid', 'low']) {
  const lib = VFX.fromManifest(man, 'library/', { tier });
  const want = Array.from({ length: 60 }, (_, i) => pick(i));
  await lib.preload([...new Set(want)]);
  let k = 0;
  const spawn = () => { const i = k++; const look = {};
    if (i % 10 < 3) look.trail = 4; if (i % 10 >= 3 && i % 10 < 6) look.sparks = { n: 20 }; if (i % 10 === 9) look.mirror = 3;
    lib.spawnSync(want[i % want.length], { x: 80 + (i * 173) % (W - 160), y: 80 + (i * 97) % (H - 160), scale: 0.7, look }); };
  for (let i = 0; i < N; i++) spawn();
  const ts = [];
  for (let f = 0; f < F; f++) {
    lib.update(1 / 60);
    while (lib.live.length < Math.min(N, lib.tier.maxLive)) spawn();
    const t0 = process.hrtime.bigint();
    g.clearRect(0, 0, W, H); lib.draw(g);
    ts.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  ts.sort((a, b) => a - b);
  res[tier] = { live: lib.live.length, p50: +ts[F >> 1].toFixed(2), p95: +ts[Math.floor(F * 0.95)].toFixed(2), max: +ts[F - 1].toFixed(2),
    sheetMB: +(Object.values(lib.ready).reduce((s, sh) => s + sh.img.width * sh.img.height * 4, 0) / 1e6).toFixed(0) };
}
console.log(JSON.stringify(res));
