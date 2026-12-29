/* 0.86 模型驗收與除錯模式(只在特效庫試招台與出圖工具用,正式遊戲不載入)
   ArcInspect.set({ pure, view, debug, aim })
   - pure:純模型檢視。關掉典藏層的 HDR 泛光後製、大招全螢幕光效,畫面上所有加法混色的光、粒子、線條、貼片都不畫,只留有實體的模型。
   - view:鏡頭。game 遊戲鏡頭、front 從施法方向正前方看回主角、back 從主角背後、side 從右側、top 正上方、orbit 360 度慢慢繞。
   - debug:畫出座標軸(紅 X、綠 Y、藍 Z)、施法方向(黃箭頭)、每次命中位置(紅點)、
            每個特效模型的正面方向(青箭頭,規範:模型本身 +Z 是正面、+Y 是上方)。
   模型方向規範:每個模型建好時臉朝 +Z、頭頂朝 +Y、左右對稱軸是 X;擺進場景時 rotation.y = 施法方向角(X.aim),
   這樣 +Z 就剛好指向施法方向。 */
(function () {
  if (typeof THREE === 'undefined' || typeof ArcVfx === 'undefined') return;
  const V = ArcVfx;
  const I = window.ArcInspect = { pure: false, view: 'game', debug: false, aim: null, dist: 7, hits: [], t0: 0 };
  I.set = (o) => { Object.assign(I, o || {}); if (o && o.clearHits) I.hits.length = 0; };
  /* 命中位置 */
  const hit0 = V.hit;
  if (hit0) V.hit = function (e) { try { if (e) { I.hits.push({ x: e.x, z: e.z, y: 0.6, t: performance.now() }); if (I.hits.length > 40) I.hits.shift(); } } catch (er) { } return hit0.apply(this, arguments); };
  /* 純模型:關後製 */
  const hookLP = () => {
    const X = typeof ArcDirector !== 'undefined' && ArcDirector.X, LP = X && X.LP;
    if (LP && LP.active && !LP._insp) { const a0 = LP.active; LP.active = function (G) { return I.pure ? false : a0.apply(this, arguments); }; LP._insp = true; }
  };
  const isGlow = (o) => {
    if (o.isPoints || o.isSprite || o.isLine || o.isLineSegments || (o.userData && o.userData.glow)) return true;   /* userData.glow:光芒貼圖(非加亮混色)也算光效 */
    const ms = [].concat(o.material || []);
    if (!ms.length) return false;
    return ms.every(m => m && (m.blending === THREE.AdditiveBlending || (m.uniforms && m.uniforms.uFlow && m.uniforms.uCore && !m.uniforms.uMetal) || (m.uniforms && !m.uniforms.uMetal && m.transparent && m.depthWrite === false)));
  };
  let dbg = null;
  const mkDbg = (sc) => {
    const g = new THREE.Group(); g.name = 'inspect-debug';
    g.add(new THREE.AxesHelper(1.6));
    g.userData.aim = new THREE.ArrowHelper(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0.05, 0), 3.2, 0xffd000, 0.5, 0.3); g.add(g.userData.aim);
    g.userData.hits = new THREE.Group(); sc.add(g.userData.hits);
    g.userData.arrows = new THREE.Group(); sc.add(g.userData.arrows);
    sc.add(g); return g;
  };
  const tmp = new THREE.Vector3(), tq = new THREE.Quaternion(), fwd = new THREE.Vector3();
  const roots = () => {
    const out = [];
    try { (V.items || []).forEach(it => it && it.mesh && out.push(it.mesh)); } catch (e) { }
    try { const X = ArcDirector.X; (X.items || []).forEach(it => it && it.obj && !it.dist && out.push(it.obj)); } catch (e) { }
    return out.filter(o => { let solid = false; o.traverse(c => { if (c.isMesh && c.material && !isGlow(c)) solid = true; }); return solid; });
  };
  const before = (G, scene, cam) => {
    hookLP();
    const p = G.p, aim = I.aim != null ? I.aim : (p.face != null ? p.face : Math.PI);
    /* 鏡頭 */
    if (I.view && I.view !== 'game') {
      const fx = Math.sin(aim), fz = Math.cos(aim), cx = p.x + fx * 1.6, cz = p.z + fz * 1.6, d = I.dist;
      let px, py, pz;
      if (I.view === 'front') { px = cx + fx * d; py = 2.4; pz = cz + fz * d; }
      else if (I.view === 'back') { px = p.x - fx * d * 0.8; py = 3.2; pz = p.z - fz * d * 0.8; }
      else if (I.view === 'side') { px = cx + fz * d; py = 2.4; pz = cz - fx * d; }
      else if (I.view === 'top') { px = cx; py = d * 2.2; pz = cz + 0.01; }
      else { const a = (performance.now() - I.t0) / 1000 * 0.6; px = cx + Math.sin(a) * d; py = 3.4; pz = cz + Math.cos(a) * d; }
      cam.position.set(px, py, pz); cam.up.set(0, 1, 0); cam.lookAt(cx, 1.1, cz); cam.updateMatrixWorld();
    }
    /* 純模型:藏光與粒子 */
    const hid = [];
    if (I.pure) scene.traverse(o => { if (o.visible && o !== scene && isGlow(o) && !(dbg && (o === dbg || dbg.userData.arrows === o.parent || o.parent === dbg))) { hid.push(o); o.visible = false; } });
    /* 除錯標記 */
    if (I.debug) {
      if (!dbg || dbg.parent !== scene) dbg = mkDbg(scene);
      dbg.visible = true; dbg.position.set(p.x, 0.02, p.z);
      dbg.userData.aim.setDirection(tmp.set(Math.sin(aim), 0, Math.cos(aim)));
      const H = dbg.userData.hits; while (H.children.length) H.remove(H.children[0]);
      const now = performance.now();
      I.hits.filter(h => now - h.t < 2500).forEach(h => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020, depthTest: false })); m.position.set(h.x, h.y, h.z); m.renderOrder = 999; H.add(m); });
      const A = dbg.userData.arrows; while (A.children.length) A.remove(A.children[0]);
      roots().slice(0, 30).forEach(o => {
        o.updateMatrixWorld(); o.getWorldPosition(tmp); o.getWorldQuaternion(tq); fwd.set(0, 0, 1).applyQuaternion(tq);
        if (fwd.lengthSq() < 1e-6) return;
        const ar = new THREE.ArrowHelper(fwd.normalize(), tmp.clone(), 1.4, 0x00e8ff, 0.35, 0.2); ar.traverse(c => { if (c.material) { c.material.depthTest = false; } c.renderOrder = 998; }); A.add(ar);
      });
      A.visible = H.visible = true;
    } else if (dbg) { dbg.visible = false; dbg.userData.arrows.visible = dbg.userData.hits.visible = false; }
    return hid;
  };
  const patchR = (G) => {
    const R = G && G.renderer; if (!R || R._insp) return;
    R._insp = true; const r0 = R.render;
    R.render = function (scene, cam) {
      if (scene === G.scene && cam === G.camera && (I.pure || I.debug || (I.view && I.view !== 'game'))) {
        let hid = [];
        try { hid = before(G, scene, cam); } catch (e) { }
        try { return r0.apply(this, arguments); } finally { hid.forEach(o => { o.visible = true; }); }
      }
      return r0.apply(this, arguments);
    };
  };
  /* 大招全螢幕光效在純模型時也不畫 */
  const up0 = V.update;
  V.update = function () {
    const G = V.G; if (G) patchR(G);
    const r = up0 ? up0.apply(this, arguments) : undefined;
    /* 只在純模型時藏;平常完全不碰(原本每格都設成可見,會把大招用的全螢幕暗幕一直打開,整個畫面變暗) */
    try { const U = V.ultGL; if (U && U.mesh && I.pure) U.mesh.visible = false; } catch (e) { }
    return r;
  };
})();
