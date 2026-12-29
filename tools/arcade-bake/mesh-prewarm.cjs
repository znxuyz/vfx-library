// 背景預先建模測試:node tools/arcade-bake/mesh-prewarm.cjs(用 worker_threads 模擬瀏覽器的 Web Worker,預建後 48 種形狀總共要幾毫秒)
const fs = require('fs'); const { Worker } = require('worker_threads');
globalThis.window = globalThis; globalThis.self = globalThis;
(0, eval)(fs.readFileSync('/home/claude/znxuyz/classroomsystem-plus/vendor/three/three.min.js', 'utf8'));
globalThis.ArcVfx = {}; globalThis.ArcDirector = { X: { on: true } };
// emulate browser Worker via worker_threads with Blob URL
const blobs = {};
globalThis.Blob = function (parts) { this.s = parts.join(''); };
globalThis.URL = { createObjectURL: (b) => { const k = 'blob:' + Object.keys(blobs).length; blobs[k] = b.s; return k; } };
globalThis.Worker = function (url) { const w = new Worker('const {parentPort}=require("worker_threads");globalThis.postMessage=(d,t)=>parentPort.postMessage(d,t);' + blobs[url] + ';parentPort.on("message",d=>onmessage({data:d}));', { eval: true }); const self = this; w.on('message', d => self.onmessage && self.onmessage({ data: d })); w.on('error', e => { console.log('WERR', e.message); self.onerror && self.onerror(e); }); this.postMessage = (d) => w.postMessage(d); this.terminate = () => w.terminate(); };
(0, eval)(fs.readFileSync('/home/claude/vfx-library/live/arcade/04u7c-creature-kit.js', 'utf8'));
const X = ArcDirector.X;
const t0 = Date.now(); const n = X.prewarm(X.PREWARM); console.log('posted', n, 'in', Date.now() - t0, 'ms (main thread)');
setTimeout(() => {
  const out = []; let tot = 0;
  X.PREWARM.forEach(([k, o]) => { const t = Date.now(); X.creature(k, { opt: o }); const d = Date.now() - t; tot += d; if (d > 30) out.push(k + ':' + d); });
  console.log('after prewarm total', tot, 'ms; slow:', out.join(' ') || 'none'); process.exit(0);
}, 60000);
