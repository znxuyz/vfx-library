// 建模速度:node tools/arcade-bake/mesh-speed.cjs(在一般 node 量各種生物第一次建模要幾毫秒)
const fs = require('fs');
globalThis.window = globalThis; globalThis.self = globalThis;
(0, eval)(fs.readFileSync('/home/claude/znxuyz/classroomsystem-plus/vendor/three/three.min.js', 'utf8'));
globalThis.ArcVfx = {}; globalThis.ArcDirector = { X: { on: true } };
(0, eval)(fs.readFileSync('/home/claude/vfx-library/live/arcade/04u7c-creature-kit.js', 'utf8'));
const X = ArcDirector.X, out = [];
[['horse'],['bull'],['ram'],['cat',{lion:1}],['bird'],['fish',{whale:1,len:2}],['dragonHead'],['golem'],['monkey'],['wheat'],['throne']].forEach(([k,o]) => { const t0 = Date.now(); const g = X.creature(k, { opt: o }); let v = 0; g.traverse(c => { if (c.geometry && c.geometry.attributes.position) v += c.geometry.attributes.position.count; }); out.push(k + ':' + (Date.now() - t0) + 'ms/' + v); });
console.log(out.join(' '));
const t0 = Date.now(); X.creature('horse', { pal: { base: 0x332211 } }); console.log('horse recolor', Date.now() - t0, 'ms');
