/* zoo.mjs:生物模型檢視。把指定的生物排一排,從正面、側面、背面、俯視、遊戲鏡頭各拍一張。
   node zoo.mjs --add <檔案> --out <png> --list "horse,bull:{\"hump\":1},..." --t 0.2 */
import { bootArcade } from './vm.mjs';
import { createCanvas } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const W = 640, H = 480;
const addF = arg('add').split(',');
const B = bootArcade({ root: '/home/claude/znxuyz/classroomsystem-plus', W, H, inject: { after: 'js/arcade/04s-vfx-foes.js', files: addF } });
if (B.loadErr.length) { console.error(B.loadErr); process.exit(1); }
const { run, gl } = B;
await run(`(async () => { const G = ArcGame; ArcMeta.data = ArcMeta.blank(); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' };
  await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: 'rune', schools: ArcMeta.data.schools, picked: true, floor: 1, control: 'keys', onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
  G.renderer.setSize(${W}, ${H}, false); G.camera.aspect = ${W} / ${H}; G.camera.updateProjectionMatrix(); globalThis.__G = G;
  G.enemies.forEach(e => { try { G.removeMesh(e.mesh); G.removeMesh(e.tele); } catch (er) {} }); G.enemies.length = 0; })()`);
await new Promise(r => setTimeout(r, 500));
const list = arg('list').split(';');
const out = run(`(() => { const X = ArcDirector.X, G = __G; G.p.x = 0; G.p.z = 30; const L = ${JSON.stringify(list)}; globalThis.__Z = [];
  L.forEach((s, i) => { const [k, o] = s.split('|'); const g = X.creature(k, o ? JSON.parse(o) : {}); const sz = g.userData.size || 2; g.scale.setScalar(2.2 / sz); g.position.set(0, 0, 0); g.visible = false; G.scene.add(g); __Z.push(g); });
  return __Z.length; })()`);
const FULL = createCanvas(W, H), FG = FULL.getContext('2d'), FIM = FG.createImageData(W, H), PX = new Uint8Array(W * H * 4);
const grab = () => { gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, PX); for (let y = 0; y < H; y++) FIM.data.set(PX.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); FG.putImageData(FIM, 0, 0); const c = createCanvas(240, 180); c.getContext('2d').drawImage(FULL, 0, 0, W, H, 0, 0, 240, 180); return c; };
const views = [['front', [0, 1.3, 5.2]], ['side', [5.2, 1.3, 0]], ['back', [-2.5, 2, -4.6]], ['top', [0, 6.5, 0.01]], ['game', [0, 5.2, 3.2]]];
const T = +arg('t', 0.2);
const sheet = createCanvas(240 * views.length, 180 * list.length), sg = sheet.getContext('2d');
for (let i = 0; i < list.length; i++) {
  for (let v = 0; v < views.length; v++) {
    const [nm, p] = views[v];
    run(`(() => { const G = __G; __Z.forEach((g, j) => { g.visible = j === ${i}; g.userData.anim && g.userData.anim(${T}, 1); }); const c = G.camera; G.draw(); c.position.set(${p[0]}, ${p[1]} + 0, ${p[2]} + 30 * 0); c.position.z += 0; c.up.set(0, 1, 0);
      __Z[${i}].position.set(G.p.x, 0, G.p.z); c.position.set(G.p.x + ${p[0]}, ${p[1]}, G.p.z + ${p[2]}); c.lookAt(G.p.x, 1.0, G.p.z); c.updateMatrixWorld(); G.renderer.render(G.scene, c); })()`);
    sg.drawImage(grab(), v * 240, i * 180);
  }
  sg.fillStyle = '#ff0'; sg.font = '13px sans-serif'; sg.fillText(list[i].split('|')[0], 4, i * 180 + 14);
}
writeFileSync(arg('out'), sheet.toBuffer('image/png'));
console.log('zoo done', out);
