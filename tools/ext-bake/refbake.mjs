/* Render 00GameDevs VFX (MIT, three r187 modules) offline with the game's three r147 in headless WebGL1.
   node refbake.mjs --ref <repo> --id black-hole --out dir [--frames 32 --fps 24 --w 384 --h 384 --elev 52 --dist 9 --t0 0 --dur auto --size 2] */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import path from 'node:path';
const require = createRequire('/home/claude/vfx-library/tools/arcade-bake/package.json');
const createGL = require('gl');
const { createCanvas } = require('@napi-rs/canvas');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const REF = arg('ref', '/home/user/ext/ref'), ID = arg('id', 'black-hole'), OUT = arg('out', '/home/user/refbake/out');
const W = +arg('w', 384), H = +arg('h', 384), N = +arg('frames', 32), FPS = +arg('fps', 24);
const ELEV = +arg('elev', 52) * Math.PI / 180, DIST = +arg('dist', 9), T0 = +arg('t0', 0);
const cat = JSON.parse(readFileSync(REF + '/catalog.json', 'utf8'));
const E = cat.effects.find(e => e.id === ID); if (!E) throw new Error('no effect ' + ID);
const gl = createGL(W, H, { preserveDrawingBuffer: true, antialias: true, alpha: true, premultipliedAlpha: false });
{ const tex2d = gl.texImage2D.bind(gl), sub2d = gl.texSubImage2D.bind(gl);
  const pix = s => { if (s && typeof s.getContext === 'function' && s.width) { const d = s.getContext('2d').getImageData(0, 0, s.width, s.height); return { width: s.width, height: s.height, data: new Uint8Array(d.data.buffer) }; }
    if (s && s.data && s.width && !(s.data instanceof Uint8Array) && s.data.buffer) return { width: s.width, height: s.height, data: new Uint8Array(s.data.buffer) }; return s; };
  const u8 = a => (a && a.constructor && a.constructor.name === 'Uint8ClampedArray') ? new Uint8Array(a.buffer, a.byteOffset, a.length) : a;
  gl.texImage2D = function (...a) { if (a.length === 6) { const p = pix(a[5]); if (p && p.data) return tex2d(a[0], a[1], a[2], p.width, p.height, 0, a[3], a[4], p.data); }
    if (a.length === 9) a[8] = u8(a[8]); return tex2d(...a); };
  gl.texSubImage2D = function (...a) { if (a.length === 7) { const p = pix(a[6]); if (p && p.data) return sub2d(a[0], a[1], a[2], a[3], p.width, p.height, a[4], a[5], p.data); }
    if (a.length === 9) a[8] = u8(a[8]); return sub2d(...a); }; }
const ctx = { console, Math, Date, performance: { now: () => Date.now() }, setTimeout, clearTimeout,
  self: null, window: null, document: null, navigator: { userAgent: 'node' }, atob: globalThis.atob, btoa: globalThis.btoa, TextDecoder, TextEncoder };
for (const k of ['ArrayBuffer', 'DataView', 'Int8Array', 'Uint8Array', 'Uint8ClampedArray', 'Int16Array', 'Uint16Array',
  'Int32Array', 'Uint32Array', 'Float32Array', 'Float64Array']) ctx[k] = globalThis[k];
const cv = createCanvas(W, H); cv.style = {}; cv.addEventListener = cv.removeEventListener = () => {};
const g2 = cv.getContext.bind(cv);
cv.getContext = (t, o) => (t === '2d' ? g2('2d', o) : gl);
ctx.document = { createElementNS: (_, t) => t === 'canvas' ? (() => { const c = createCanvas(1, 1); const gg = c.getContext.bind(c); c.getContext = (t, o) => t === '2d' ? gg('2d', o) : null; c.style = {}; return c; })() : { style: {} },
  createElement: t => ctx.document.createElementNS('', t) };
ctx.self = ctx.window = ctx; ctx.__gl = gl; ctx.__cv = cv;
vm.createContext(ctx);
const run = (code, file) => vm.runInContext(code, ctx, { filename: file });
run(readFileSync('/home/claude/classroomsystem-plus/vendor/three/three.min.js', 'utf8'), 'three.min.js');
/* r187 → r147 shims */
run(`(() => {
  THREE.SRGBColorSpace = 'srgb'; THREE.LinearSRGBColorSpace = 'srgb-linear'; THREE.NoColorSpace = '';
  if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;
  Object.defineProperty(THREE.Texture.prototype, 'colorSpace', { get() { return this.encoding === THREE.sRGBEncoding ? 'srgb' : ''; },
    set(v) { this.encoding = v === 'srgb' ? THREE.sRGBEncoding : THREE.LinearEncoding; }, configurable: true });
  const POLY = '\\nfloat round(float x){return floor(x+0.5);}vec2 round(vec2 x){return floor(x+0.5);}vec3 round(vec3 x){return floor(x+0.5);}vec4 round(vec4 x){return floor(x+0.5);}\\n';
  const fix = s => (s || '').replace(/\\bflat\\s+(varying|in|out)\\b/g, '$1');
  const SM = THREE.ShaderMaterial;
  const patch = m => { m.extensions = Object.assign({}, m.extensions, { derivatives: true });
    const ob = m.onBeforeCompile; m.onBeforeCompile = function (sh, r) { if (ob) ob.call(this, sh, r);
      sh.vertexShader = POLY + fix(sh.vertexShader); sh.fragmentShader = POLY + fix(sh.fragmentShader); }; return m; };
  class SM2 extends SM { constructor(p) { super(p); patch(this); } }
  THREE.ShaderMaterial = SM2;
  if (THREE.RawShaderMaterial) { const RS = THREE.RawShaderMaterial; class RS2 extends RS { constructor(p) { super(p); patch(this); } } THREE.RawShaderMaterial = RS2; }
  const C = THREE.ShaderChunk;
  const alias = { colorspace_fragment: 'encodings_fragment', colorspace_pars_fragment: 'encodings_pars_fragment', opaque_fragment: 'output_fragment' };
  for (const k in alias) if (C[k] === undefined) C[k] = C[alias[k]];
  for (const k of ['batching_pars_vertex', 'batching_vertex', 'morphinstance_vertex', 'alphahash_pars_fragment', 'alphahash_fragment', 'morphcolor_vertex', 'iridescence_pars_fragment', 'logdepthbuf_pars_fragment'])
    if (C[k] === undefined) C[k] = '';
  globalThis.__THREE = THREE;
})()`, 'shims');
/* tiny ES-module loader */
const cache = {};
function req(file) {
  file = path.resolve(file);
  if (cache[file]) return cache[file];
  const exp = {}; cache[file] = exp;
  let src = readFileSync(file, 'utf8');
  const names = [];
  src = src.replace(/^import \* as THREE from ["']three["'];?/m, 'const THREE = __THREE;');
  src = src.replace(/^import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["'];?/gm, (_, list, p) => {
    if (p === 'three') return `const {${list.replace(/\bas\b/g, ':')}} = __THREE;`;
    if (!p.startsWith('.')) throw new Error('unsupported import ' + p);
    return `const {${list.replace(/\bas\b/g, ':')}} = __req(${JSON.stringify(path.resolve(path.dirname(file), p))});`;
  });
  src = src.replace(/^import\s+(\w+)\s+from\s*["']([^"']+)["'];?/gm, (_, n, p) => { throw new Error('unsupported default import ' + p); });
  src = src.replace(/^export\s+default\s+function\s+(\w+)/m, (_, n) => { names.push(['default', n]); return 'function ' + n; });
  src = src.replace(/^export\s+(const|let|function|class)\s+(\w+)/gm, (_, k, n) => { names.push([n, n]); return k + ' ' + n; });
  src = src.replace(/^export\s*\{([^}]*)\};?/gm, (_, list) => { list.split(',').map(x => x.trim()).filter(Boolean).forEach(x => { const m = x.split(/\s+as\s+/); names.push([m[1] || m[0], m[0]]); }); return ''; });
  src += '\n' + names.map(([a, b]) => `exports[${JSON.stringify(a)}] = ${b};`).join('\n');
  const fn = run(`(function (exports, __req) {\n${src}\n})`, file);
  fn(exp, req);
  return exp;
}
ctx.__req = req;
const mod = req(REF + '/' + E.file);
const opts = JSON.parse(arg('opts', '{}'));
run(`(() => {
  const r = new THREE.WebGLRenderer({ canvas: __cv, context: __gl, antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true });
  r.setSize(${W}, ${H}, false); r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.NoToneMapping;
  globalThis.__r = r;
  globalThis.__scene = new THREE.Scene();
  globalThis.__cam = new THREE.PerspectiveCamera(${+arg('fov', 35)}, ${W / H}, 0.05, 200);
})()`, 'setup');
ctx.__mod = mod; ctx.__opts = opts;
const MAXT = +arg('maxt', 3), FIT = process.argv.includes('--fit');
if (FIT) {
  const box = JSON.parse(run(`(() => { const f = __mod.default(__opts); __scene.add(f.group); const B = new THREE.Box3(), b = new THREE.Box3();
    let t = 0; while (t < ${MAXT}) { f.update(${1 / FPS}); t += ${1 / FPS}; f.group.updateMatrixWorld(true);
      b.setFromObject(f.group); if (!b.isEmpty() && isFinite(b.min.x)) B.union(b); if (f.finished) break; }
    __scene.remove(f.group); try { f.dispose(); } catch (e) {}
    return JSON.stringify([B.min, B.max, t]); })()`, 'prepass'));
  globalThis.__box = box;
}
run(`globalThis.__fx = __mod.default(__opts); __scene.add(__fx.group);`, 'create');
if (process.argv.includes('--cube')) run(`__scene.add(new THREE.Mesh(new THREE.BoxGeometry(1,1,1), new THREE.MeshBasicMaterial({ color: 0xff0000 })))`, 'cube');
{ let cx = 0, cy = 0, cz = 0, d = DIST;
  if (globalThis.__box) { const [mn, mx] = globalThis.__box; cx = (mn.x + mx.x) / 2; cy = (mn.y + mx.y) / 2; cz = (mn.z + mx.z) / 2;
    const rad = Math.max(0.3, 0.5 * Math.hypot(mx.x - mn.x, mx.y - mn.y, mx.z - mn.z));
    d = rad * +arg('pad', 1.0) / Math.sin((+arg('fov', 35) / 2) * Math.PI / 180); console.log('FIT', JSON.stringify({ cx, cy, cz, rad, d })); }
  run(`(() => { const e = ${ELEV}; __cam.position.set(${cx}, ${cy} + Math.sin(e) * ${d}, ${cz} + Math.cos(e) * ${d}); __cam.lookAt(${cx}, ${cy}, ${cz}); })()`, 'cam'); }
const HIDE = process.argv.includes('--noscreen');
const hideScreen = () => HIDE && run(`__fx.group.traverse(m => { const mt = m.material; if (!mt || !mt.vertexShader) return;
  const v = mt.vertexShader; if (v.indexOf('projectionMatrix') < 0 && v.indexOf('gl_Position') >= 0) m.visible = false; })`, 'hide');
const dt = 1 / FPS;
const px = new Uint8Array(W * H * 4);
const shot = (bg) => {
  run(`__r.setClearColor(${bg}, 1); if (__fx.render) __fx.render(__r, __scene, __cam); else __r.render(__scene, __cam);`, 'render');
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
  return Uint8Array.from(px);
};
mkdirSync(OUT, { recursive: true });
/* warm up to t0 */
let t = 0; const step = (s) => { run(`__fx.update(${s})`, 'upd'); t += s; };
while (t < T0 - 1e-6) step(Math.min(dt, T0 - t));
if (process.argv.includes('--list')) console.log('LIST', run(`(() => { const o = []; __fx.group.traverse(m => { if (m.isMesh || m.isPoints || m.isLine) o.push([m.name, m.type, m.material && m.material.type, m.visible, m.material && m.material.opacity, m.material && m.material.blending, m.material && m.material.transparent, m.geometry && m.geometry.type, m.renderOrder, m.frustumCulled, m.scale.x.toFixed(2)]); }); return JSON.stringify(o); })()`, 'list'));
if (process.argv.includes('--box')) console.log('BOX', run(`(() => { const b = new THREE.Box3().setFromObject(__fx.group); return JSON.stringify([b.min, b.max]); })()`, 'box'));
const frames = [];
let hitAt = arg('hit', '');
for (let f = 0; f < N && t < MAXT + T0; f++) {
  if (hitAt !== '' && t >= +hitAt) { run(`__fx.hit && __fx.hit()`, 'hit'); hitAt = ''; }
  /* two renders: black and white background → exact alpha */
  hideScreen();
  const b = shot(0x000000), w = shot(0xffffff);
  const o = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = ((H - 1 - y) * W + x) * 4, j = (y * W + x) * 4;
    let a = 255 - Math.max(w[i] - b[i], w[i + 1] - b[i + 1], w[i + 2] - b[i + 2]);
    a = Math.max(0, Math.min(255, a));
    o[j + 3] = a;
    for (let k = 0; k < 3; k++) o[j + k] = a > 0 ? Math.min(255, Math.round(b[i + k] * 255 / a)) : 0;
  }
  frames.push(o);
  step(dt);
  if (run('__fx.finished', 'fin')) { break; }
}
/* auto-crop: union of alpha > 8 over all frames, square, then scale to --cell */
const CELL = +arg('cell', 0), ATHR = +arg('athr', 8);
if (CELL) {
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (const o of frames) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (o[(y * W + x) * 4 + 3] > ATHR) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) { x0 = 0; y0 = 0; x1 = W - 1; y1 = H - 1; }
  const side = Math.min(Math.max(W, H), Math.ceil(Math.max(x1 - x0, y1 - y0) * 1.06) + 4);
  let sx = Math.round((x0 + x1) / 2 - side / 2), sy = Math.round((y0 + y1) / 2 - side / 2);
  console.log('CROP', JSON.stringify({ x0, y0, x1, y1, side, sx, sy, edge: x0 <= 1 || y0 <= 1 || x1 >= W - 2 || y1 >= H - 2 }));
  const src = createCanvas(W, H), sgc = src.getContext('2d');
  for (let k = 0; k < frames.length; k++) {
    const im = sgc.createImageData(W, H); im.data.set(frames[k]); sgc.clearRect(0, 0, W, H); sgc.putImageData(im, 0, 0);
    const c = createCanvas(CELL, CELL), g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.drawImage(src, sx, sy, side, side, 0, 0, CELL, CELL);
    const d = g.getImageData(0, 0, CELL, CELL).data;
    if (process.argv.includes('--vignette')) for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) {
      const r = Math.hypot(x - CELL / 2 + 0.5, y - CELL / 2 + 0.5) / (CELL / 2); const f = r < 0.8 ? 1 : Math.max(0, 1 - (r - 0.8) / 0.2);
      d[(y * CELL + x) * 4 + 3] *= f; }
    frames[k] = d;
  }
  globalThis.__W = CELL; globalThis.__H = CELL;
}
const OW = globalThis.__W || W, OH = globalThis.__H || H;
/* sheet */
const cols = Math.ceil(Math.sqrt(frames.length * OH / OW)), rows = Math.ceil(frames.length / cols);
const sh = createCanvas(cols * OW, rows * OH), sg = sh.getContext('2d');
frames.forEach((o, k) => { const im = sg.createImageData(OW, OH); im.data.set(o); sg.putImageData(im, (k % cols) * OW, Math.floor(k / cols) * OH); });
writeFileSync(`${OUT}/${ID}.png`, sh.toBuffer('image/png'));
writeFileSync(`${OUT}/${ID}.json`, JSON.stringify({ id: ID, cols, rows, frames: frames.length, w: OW, h: OH, fps: FPS }));
console.log('ok', ID, frames.length, cols, rows);
