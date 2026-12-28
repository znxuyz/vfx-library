/* 地下城在 Node 裡跑的假瀏覽器環境(00b 快速測試與 tools/build-cast-shapes.mjs 共用)。
   bootArcade() 回傳 { ctx, run, srcs, loadErr, errs, warns }。 */
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import { createCanvas, Canvas, Image as NapiImage } from '@napi-rs/canvas';
const SRC = Object.getOwnPropertyDescriptor(NapiImage.prototype, 'src');
import createGL from 'gl';

/* Same fake browser as the dungeon's tests/arcade-vm.mjs, except canvases are real
   (@napi-rs/canvas) and three.js renders for real into a headless WebGL1 context.
   root = the dungeon repo; live = folder whose files replace js/arcade/<same name>. */
export function bootArcade({ root, live, W = 960, H = 540, inject = null, only = null }) {
  const read = p => {
    const name = p.split('/').pop();
    if (live && p.startsWith('js/arcade/') && existsSync(live + '/' + name)) return readFileSync(live + '/' + name, 'utf8');
    return readFileSync(root + '/' + p, 'utf8');
  };
  const gl = createGL(W, H, { preserveDrawingBuffer: true, antialias: false, alpha: false });
  if (!gl) throw new Error('no headless WebGL (run under xvfb-run)');
  /* three uploads canvases with texImage2D(target, level, ifmt, fmt, type, source): headless-gl wants pixels */
  const tex2d = gl.texImage2D.bind(gl), sub2d = gl.texSubImage2D.bind(gl);
  const pix = s => {
    if (s && typeof s.getContext === 'function' && s.width) {
      const d = s.getContext('2d').getImageData(0, 0, s.width, s.height);
      return { width: s.width, height: s.height, data: new Uint8Array(d.data.buffer) };
    }
    return s;
  };
  gl.texImage2D = function (...a) { if (a.length === 6) { const p = pix(a[5]); if (p && p.data && !(p instanceof Uint8Array)) return tex2d(a[0], a[1], a[2], p.width, p.height, 0, a[3], a[4], p.data); } return tex2d(...a); };
  gl.texSubImage2D = function (...a) { if (a.length === 7) { const p = pix(a[6]); if (p && p.data && !(p instanceof Uint8Array)) return sub2d(a[0], a[1], a[2], a[3], p.width, p.height, a[4], a[5], p.data); } return sub2d(...a); };
  const realCanvas = (w = 300, h = 150) => {
    const c = createCanvas(w, h);
    c.style = {}; c.dataset = {}; c.classList = { add() {}, remove() {}, toggle() {}, contains() { return false; } };
    c.addEventListener = c.removeEventListener = () => {};
    c.getBoundingClientRect = () => ({ left: 0, top: 0, width: c.width, height: c.height, right: c.width, bottom: c.height });
    c.clientWidth = w; c.clientHeight = h;
    const g2 = c.getContext.bind(c);
    c.getContext = (t, o) => (t === '2d' ? g2('2d', o) : t.startsWith('webgl') || t === 'experimental-webgl' ? gl : null);
    return c;
  };
  /* ── 假的瀏覽器環境 ──
     DOM 元素一律是「什麼都接得住」的 Proxy:讀任何屬性都有東西、呼叫任何方法都不會丟錯。
     這樣才能專心抓產品程式自己的錯,而不是假環境缺東西。 */
  const NUMS = { clientWidth: 1280, clientHeight: 720, offsetWidth: 1280, offsetHeight: 720, width: 1280, height: 720,
    innerWidth: 1280, innerHeight: 720, scrollTop: 0, scrollLeft: 0, scrollHeight: 720, scrollWidth: 1280, devicePixelRatio: 1,
    left: 0, top: 0, right: 1280, bottom: 720, x: 0, y: 0, length: 0, nodeType: 1, readyState: 4, status: 200 };
  function fake(name = 'el') {
    const data = {};
    return new Proxy(function () {}, {
      get(_, k) {
        if (k in data) return data[k];
        if (k === Symbol.toPrimitive) return h => h === 'number' ? 0 : '';
        if (k === Symbol.iterator) return function* () {};
        if (k === 'then') return undefined;
        if (k === 'toString' || k === 'valueOf') return () => '';
        if (k === 'toJSON') return () => null;
        if (typeof k === 'symbol') return undefined;
        if (k in NUMS) return NUMS[k];
        if (k === 'style' || k === 'dataset') return (data[k] = {});
        if (k === 'classList') return (data[k] = { add() {}, remove() {}, toggle() { return false; }, contains() { return false; } });
        if (k === 'children' || k === 'childNodes' || k === 'files') return (data[k] = []);
        if (k === 'querySelectorAll' || k === 'getElementsByClassName' || k === 'getElementsByTagName') return () => [];
        if (k === 'getBoundingClientRect') return () => ({ left: 0, top: 0, width: 1280, height: 720, right: 1280, bottom: 720, x: 0, y: 0 });
        if (k === 'getContext') return type => fake('ctx:' + type);
        if (k === 'measureText') return () => ({ width: 10 });
        if (k === 'getImageData' || k === 'createImageData') return (x, y, w, h) =>
          ({ data: new Uint8ClampedArray(Math.max(4, ((w | 0) || 1) * ((h | 0) || 1) * 4)), width: w || 1, height: h || 1 });
        if (['value', 'textContent', 'innerHTML', 'innerText', 'src', 'href', 'id', 'className', 'tagName'].includes(k)) return '';
        if (k === 'checked' || k === 'disabled' || k === 'hidden') return false;
        if (k === 'firstChild' || k === 'nextSibling' || k === 'offsetParent') return null;
        if (k === 'complete') return true;
        return (data[k] = fake(name + '.' + k));
      },
      set(_, k, v) { data[k] = v; return true; },
      has() { return true; },
      apply() { return fake(name + '()'); },
      construct() { return fake('new ' + name); }
    });
  }

  const errs = [], warns = [];
  const byId = {};
  const document = fake('document');
  Object.assign(document, {
    body: fake('body'), head: fake('head'), documentElement: fake('html'), readyState: 'complete', cookie: '',
    hidden: false, visibilityState: 'visible',
    getElementById: id => (byId[id] = byId[id] || fake('#' + id)),
    querySelector: q => (byId['q:' + q] = byId['q:' + q] || fake(q)),
    createElement: t => (t === 'canvas' ? realCanvas() : fake('<' + t + '>')), createElementNS: (n, t) => (t === 'canvas' ? realCanvas() : fake('<' + t + '>')), createTextNode: () => fake('text'),
    addEventListener() {}, removeEventListener() {},
    fonts: { ready: Promise.resolve(), load: () => Promise.resolve() }
  });
  const store = new Map();
  const localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k), clear: () => store.clear(), key: i => [...store.keys()][i], get length() { return store.size; } };
  const str = a => a.map(x => (x && x.stack) || String(x)).join(' ');
  const ctx = {
    console: { log() {}, info() {}, debug() {}, warn: (...a) => warns.push(str(a)), error: (...a) => errs.push(str(a)) },
    document, localStorage, sessionStorage: localStorage,
    navigator: { userAgent: 'node', language: 'zh-TW', onLine: true, clipboard: { writeText: () => Promise.resolve() }, maxTouchPoints: 0, hardwareConcurrency: 4 },
    location: { href: 'http://localhost/', search: '', hash: '', pathname: '/', origin: 'http://localhost', reload() {}, protocol: 'http:', host: 'localhost', hostname: 'localhost' },
    history: { replaceState() {}, pushState() {} },
    __now: 0, __timers: [],
    requestAnimationFrame: () => 0, cancelAnimationFrame() {},
    setInterval: () => 0, clearInterval() {}, clearTimeout() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    getComputedStyle: () => fake('cs'),
    addEventListener() {}, removeEventListener() {}, dispatchEvent() {},
    innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
    alert() {}, confirm: () => true, prompt: () => null,
    fetch: () => Promise.reject(new Error('測試環境沒有網路')),
    /* 圖片:從地下城資料夾讀(特效庫的序列圖 assets/vfx/…);找不到就 onerror */
    Image: function () {
      const im = new NapiImage(); let s0 = '';
      const L = { load: [], error: [] };
      im.addEventListener = (t, f) => { (L[t] = L[t] || []).push(f); };
      im.removeEventListener = (t, f) => { if (L[t]) L[t] = L[t].filter(x => x !== f); };
      Object.defineProperty(im, 'src', { configurable: true, get: () => s0, set: v => {
        s0 = v; const p = root + '/' + String(v).split('?')[0];
        if (!existsSync(p)) { setTimeout(() => { if (im.onerror) im.onerror(); L.error.forEach(f => f()); }, 0); return; }
        const fire = im.onload; im.onload = () => { if (fire) fire(); L.load.forEach(f => f()); };
        SRC.set.call(im, readFileSync(p));
      } });
      return im;
    }, Audio: function () { return fake('audio'); }, AudioContext: function () { return fake('audioctx'); },
    ResizeObserver: function () { return { observe() {}, disconnect() {} }; },
    IntersectionObserver: function () { return { observe() {}, disconnect() {} }; },
    MutationObserver: function () { return { observe() {}, disconnect() {} }; },
    HTMLElement: function () {}, HTMLCanvasElement: Canvas, HTMLImageElement: function () {}, HTMLVideoElement: function () {}, ImageBitmap: function () {},
    Event: function (t) { this.type = t; }, CustomEvent: function (t, o) { this.type = t; this.detail = o && o.detail; },
    Blob: function () {}, FileReader: function () { return fake('fr'); },
    URL: Object.assign(function (u) { return new URL(u, 'http://localhost/'); }, { createObjectURL: () => 'blob:x', revokeObjectURL() {} }),
    btoa: s => Buffer.from(s, 'binary').toString('base64'), atob: s => Buffer.from(s, 'base64').toString('binary'),
    TextEncoder, TextDecoder, structuredClone, queueMicrotask, crypto: globalThis.crypto,
    XLSX: fake('XLSX'), google: fake('google'), firebase: fake('firebase'), speechSynthesis: fake('ss')
  };
  ctx.performance = { now: () => ctx.__now };
  ctx.setTimeout = (fn, t) => { ctx.__timers.push({ fn, t: ctx.__now + (t || 0) }); return ctx.__timers.length; };
  ctx.window = ctx.self = ctx.globalThis = ctx;
  ctx.__fake = fake;
  ctx.__bakeGL = gl;
  /* headless-gl checks typed arrays with this realm's classes: share them with the vm */
  for (const k of ['ArrayBuffer', 'DataView', 'Int8Array', 'Uint8Array', 'Uint8ClampedArray', 'Int16Array', 'Uint16Array',
    'Int32Array', 'Uint32Array', 'Float32Array', 'Float64Array', 'BigInt64Array', 'BigUint64Array']) ctx[k] = globalThis[k];
  ctx.__bakeCanvas = realCanvas(W, H);
  ctx.__realCanvas = realCanvas;
  vm.createContext(ctx);
  const run = (code, file) => vm.runInContext(code, ctx, { filename: file });

  /* three.js:用真的,只把 WebGL 換成什麼都不做的替身 */
  run(read('vendor/three/three.min.js'), 'three.min.js');
  run(`(() => { const R = THREE.WebGLRenderer; THREE.WebGLRenderer = function (o) {
      o = Object.assign({}, o || {}, { canvas: __bakeCanvas, context: __bakeGL, antialias: false, preserveDrawingBuffer: true });
      return new R(o); }; THREE.WebGLRenderer.prototype = R.prototype; })();`, 'webgl-headless');
  run(read('vendor/three/GLTFLoader.js'), 'GLTFLoader.js');

  /* ── 1. index.html 載入的每一支程式都跑得起來 ── */
  const html = read('index.html');
  let srcs = [...html.matchAll(/<script[^>]*src="([^"?]+)[^"]*"/g)].map(m => m[1]).filter(s => !s.startsWith('http'));
  if (only) srcs = srcs.filter(s => only.test(s));
  const loadErr = [];
  /* inject: { after: 'js/arcade/04s-vfx-foes.js', files: [absolute paths] } — new files from live/ that index.html doesn't list yet */
  if (inject && inject.pre) for (const x of inject.pre) { try { run(readFileSync(x, 'utf8'), x); } catch (e) { loadErr.push(x + ': ' + String(e && e.message || e)); } }
  for (const f of srcs) {
    try { run(read(f), f); } catch (e) { loadErr.push(f + ': ' + String(e && e.message || e)); }
    if (inject && f === inject.after) for (const x of inject.files) {
      try { run(readFileSync(x, 'utf8'), x); } catch (e) { loadErr.push(x + ': ' + String(e && e.message || e)); }
    }
  }
  return { ctx, run, srcs, loadErr, errs, warns, read, gl, W, H };
}
