/* ============================================
   秘儀地城 · 典藏加強第二輪的共用工具(04u7a)
   第二輪每招要有一個在遊戲鏡頭下看得見的實體主體(1.5~4 格),這裡放共用的材質和進出場:
   X.M.gold/silver/stone/wood/...  實體材質(打光、邊緣光、金屬)
   X.pop(g, life, upd, o)           彈出 → 每格 upd(t,k) 擺位置 → 結尾溶解
   X.faceCam(g)                     讓平面主體正對鏡頭(遊戲鏡頭是後上方 58 度)
   X.add2(id, h)                    在第一輪加強層後面再接一層(同名事件都跑)
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, A = X.aug, V = ArcVfx, TAU = Math.PI * 2;
  X.faceCam = (g) => { const c = V.G && V.G.camera; if (c) g.quaternion.copy(c.quaternion); return g; };
  /* 方向一律從這裡拿(3.93.1;使用者 1/1:「部分技能特效展示的朝向並沒有正確」)
     X.zoneA(z)      範圍類特效的方向:光束、牆有自己的 z.ang(每格都會更新)就用它;沒有的話看它在主角的哪一邊;
                     貼著主角的就用主角面向。不要自己寫 atan2(z.x - h.x, z.z - h.z):貼著主角的範圍算出來永遠是 0(正下方)。
     X.beside(a, side, fwd)  陪在主角身邊的靈獸、塑像:站在出手方向的左右側(side)、前後(fwd),
                     面向跟著主角,轉身時平順轉過去。回傳每格呼叫的 () => ({ x, z, a })。
     X.rollFace(g, a) 會滾的輪子:面對鏡頭,往出手方向滾(朝左就反著轉),直的方向再側一點看得出是往前滾。 */
  X.zoneA = (z, dflt) => { if (z && typeof z.ang === 'number' && isFinite(z.ang)) return z.ang; const h = X.hero(); if (z && Math.hypot(z.x - h.x, z.z - h.z) > 0.25) return Math.atan2(z.x - h.x, z.z - h.z); return dflt != null ? dflt : h.a; };
  X.turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
  X.beside = (a, side, fwd) => { let cur = a, last = X.now; const first = X.hero().a; let moved = false; return () => { const h = X.hero(), dt = Math.max(0, Math.min(0.1, X.now - last)); last = X.now; if (!moved && Math.abs(Math.sin((h.a - first) / 2)) > 0.02) moved = true; cur = X.turnTo(cur, moved ? h.a : a, 1 - Math.exp(-dt * 9)); const p = X.at(h.x, h.z, cur, fwd || 0, side || 0); return { x: p.x, z: p.z, a: cur }; }; };
  X.rollFace = (g, a, spin) => { X.faceCam(g); const s = Math.sin(a), c = Math.cos(a), dir = Math.abs(s) > 0.15 ? Math.sign(s) : 1, y = (1 - Math.abs(s)) * 1.0 * (c > 0 ? -1 : 1) * dir; g.rotateY(y); g.rotateZ(-spin * dir); return g; };
  /* 0.86:每招的加強層記成一串;X.swap2 可以把前面幾輪的加強層關掉,換成新的(模型重做用),第一輪的基礎層不動 */
  X._a2 = {};
  /* 0.86:模型重做過的招,前幾輪用基本幾何體拼的實體主體(X.solid / 導演層 K.solid)在這幾招裡不畫,光效、粒子照舊 */
  X.noSolid = {}; X.noEnergy = {};
  const energy0 = X.energy; X.energy = function () { const m = energy0.apply(this, arguments); if (X._hideEnergy) m.visible = false; return m; };
  const solid0 = X.solid; X.solid = function (o) {
    /* 加強層的石材、金屬紋路(vein)原本太粗,近看像豹紋:紋路調細、調淡(典藏 18 招不經過這裡) */
    if (X._ak && o && o.vein) o = Object.assign({}, o, { vein: o.vein * 0.6, vp: 14, ns: (o.ns || 3) * 1.6, glow: (o.glow || 0) + 0.07, rimK: (o.rimK || 1.4) * 1.15 });   /* 0.86 第二版:脊線再收細(次方 6 → 14),大片亮斑變成細裂紋 */   /* 紋路變細不再像豹紋;少掉的自發光用整體微光與亮邊補回,亮度不降 */
    const m = solid0.call(this, o); if (X._hideSolid) m.visible = false; return m; };
  const rebuild = (id) => {
    const L = X._a2[id], o = Object.assign({}, L.base), evs = new Set(Object.keys(L.base));
    L.list.forEach(x => Object.keys(x.h).forEach(e => evs.add(e)));
    evs.forEach(e => {
      if (typeof L.base[e] !== 'function' && !L.list.some(x => typeof x.h[e] === 'function')) return;
      o[e] = function () { let r; const f0 = L.base[e]; if (typeof f0 === 'function') { const hs = X._hideSolid; const he = X._hideEnergy; if (X.noSolid[id]) X._hideSolid = true; if (X.noEnergy[id]) X._hideEnergy = true; try { r = f0.apply(this, arguments); } finally { X._hideSolid = hs; X._hideEnergy = he; } } for (const x of L.list) if (!x.off && typeof x.h[e] === 'function') { const r2 = x.h[e].apply(this, arguments); if (r === undefined) r = r2; } return r; };
    });
    const k = (A[id] && A[id].k) || L.base.k; if (k) o.k = k; A[id] = o;
  };
  X.add2 = (id, h) => { if (!X._a2[id]) X._a2[id] = { base: Object.assign({}, A[id] || {}), list: [] }; X._a2[id].list.push({ h, off: false }); rebuild(id); };
  X.swap2 = (id, h, keep) => { const L = X._a2[id]; if (L) L.list.forEach(x => { if (!keep || !Object.keys(x.h).every(e => keep.indexOf(e) >= 0)) x.off = true; }); X.add2(id, h); };
  const S = (o) => X.solid(o);
  X.M = {
    gold: (o) => S(Object.assign({ c: 0xd0a030, e: 0xffd070, h: 0xfff8e0, metal: 0.55, rimK: 1.7, I: 1.25, glow: 0.22 }, o || {})),
    silver: (o) => S(Object.assign({ c: 0xb8c0d0, e: 0xd8e8ff, h: 0xffffff, metal: 0.6, rimK: 1.8, I: 1.2, glow: 0.15 }, o || {})),
    stone: (o) => S(Object.assign({ c: 0x8a8278, e: 0xffb060, h: 0xfff0d0, metal: 0.08, rimK: 1.4, I: 1.1, vein: 1.1, ns: 4 }, o || {})),
    wood: (o) => S(Object.assign({ c: 0x7a5430, e: 0xffc080, metal: 0, rimK: 1.2, I: 1.1, vein: 0.5, ns: 5, glow: 0.05 }, o || {})),
    dark: (o) => S(Object.assign({ c: 0x30203a, e: 0xc070ff, metal: 0.4, rimK: 2.2, I: 1.2, vein: 0.25, glow: 0.08 }, o || {})),
    red: (o) => S(Object.assign({ c: 0xd83050, e: 0xffa0c0, metal: 0.2, rimK: 1.8, I: 1.3, glow: 0.25 }, o || {})),
    glass: (o) => S(Object.assign({ c: 0x90c8e0, e: 0xe0fbff, h: 0xffffff, metal: 0.3, rimK: 2.6, I: 1.15, a: 0.6, side: THREE.DoubleSide }, o || {})),
    jade: (o) => S(Object.assign({ c: 0x40a080, e: 0xb0ffe0, metal: 0.3, rimK: 1.8, I: 1.2, glow: 0.15, vein: 0.6 }, o || {})),
    ice: (o) => S(Object.assign({ c: 0x8ac8f0, e: 0xe8f8ff, h: 0xffffff, metal: 0.3, rimK: 2.6, I: 1.25, a: 0.85 }, o || {}))
  };
  /* 彈出、擺位、溶解:o.s 大小、o.in 進場秒數、o.out 溶解秒數、o.d 延遲 */
  X.pop = (g, life, upd, o) => {
    o = o || {}; const s = o.s || 1, tin = o.in == null ? 0.2 : o.in, tout = o.out == null ? 0.3 : o.out, mats = [];
    g.traverse(c => { if (c.material && c.material.uniforms && c.material.uniforms.uDis && mats.indexOf(c.material) < 0) mats.push(c.material); });
    const run = () => X.put(g, life, (k, t) => {
      if (upd) upd(t, k, g);
      const sc = s * (tin > 0 ? X.ease.back(X.seg(t, 0, tin)) : 1) + 0.001; g.scale.setScalar(sc);
      const dis = X.seg(t, life - tout, life); mats.forEach(m => { m.uniforms.uDis.value = dis; }); if (g.userData && g.userData.mats) g.userData.mats.forEach(m => { m.opacity = 1 - dis; m.depthWrite = dis < 0.4; });
    });
    if (o.d) X.later(o.d, run); else run();
    return g;
  };

  /* 原本那層壓暗(使用者 12-29 同意,只限 X.DIM 列的招):這幾招出手後一段時間內,舊特效系統新產生的
     粒子透明度、特效物件的透明度、打光強度乘上係數;造型、層數、時間都不變。 */
  X.DIM = { fireChariot: 0.4, aSunThrone: 0.4, calcine: 0.45, kenaz: 0.45, iron: 0.6, alSteel: 0.6, sublime: 0.65, conjoin: 0.55, iLiangyi: 0.5 };
  const dimS = { until: -1, k: 1 };
  const now = () => (V.G && V.G.time) || 0;
  const dimK = () => (now() <= dimS.until ? dimS.k : 1);
  if (V.castMark && !V._dimWrapped) {
    V._dimWrapped = true;
    const cm = V.castMark;
    /* 大招的 GL 層(04q)自己管物件:在它的物件清單上掛同樣的透明度係數 */
    const dimUlt = () => { const U = V.ultGL; if (!U || !U.items || U.items._dimP) return; const arr = U.items, push0 = arr.push; arr._dimP = true;
      arr.push = function (it) { const k = dimK(); if (k < 1 && it && it.obj) { const mats = []; it.obj.traverse(c => { const m = c.material; (Array.isArray(m) ? m : m ? [m] : []).forEach(q => { if (q.uniforms && q.uniforms.uA && mats.indexOf(q) < 0) mats.push(q); }); }); const up0 = it.upd; it.upd = function () { const r = up0 ? up0.apply(this, arguments) : undefined; mats.forEach(m => { m.uniforms.uA.value *= k; }); return r; }; } return push0.apply(this, arguments); }; };
    V.castMark = function (G, ctx) { const id = ctx && ctx.def && ctx.def.id; if (id && X.DIM[id]) { dimS.k = X.DIM[id]; dimS.until = ((G && G.time) || now()) + 2.6; dimUlt(); } return cm.apply(this, arguments); };
    const em = V.emit;
    V.emit = function (o) { const k = dimK(); if (k < 1 && o) o = Object.assign({}, o, { alpha: (o.alpha == null ? 1 : o.alpha) * k }); return em.call(this, o); };
    const li = V.light;
    if (li) V.light = function (x, z, c, inten, dur, y) { return li.call(this, x, z, c, inten * dimK(), dur, y); };
    const ad = V.add;
    const OP = ['uA', 'uOpacity', 'uAlpha', 'opacity'];
    V.add = function (mesh, life, update, o) {
      const k = dimK();
      if (k < 1 && mesh) {
        const mats = []; mesh.traverse(c => { const m = c.material; (Array.isArray(m) ? m : m ? [m] : []).forEach(q => { if (mats.indexOf(q) < 0) mats.push(q); }); });
        const get = () => mats.map(m => { const u = m.uniforms && OP.map(n => m.uniforms[n]).find(v => v && typeof v.value === 'number'); return u ? u.value : (typeof m.opacity === 'number' ? m.opacity : null); });
        const set = (vals, mul) => mats.forEach((m, i) => { if (vals[i] == null) return; const u = m.uniforms && OP.map(n => m.uniforms[n]).find(v => v && typeof v.value === 'number'); if (u) u.value = vals[i] * mul; else { m.opacity = vals[i] * mul; m.transparent = true; } });
        let base = get(); set(base, k);
        const up0 = update;
        update = function () { set(base, 1); const r = up0 ? up0.apply(this, arguments) : undefined; base = get(); set(base, k); return r; };
      }
      return ad.call(this, mesh, life, update, o);
    };
  }
  /* 常用造型 */
  X.G = {
    disc: (r, th, m, seg) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, th, seg || 40), m); q.rotation.x = Math.PI / 2; return q; },
    ring: (r, tube, m, arc) => new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 40, arc || TAU), m),
    star: (n, r0, r1, depth, m) => { const sh = new THREE.Shape(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU + Math.PI / 2, r = i % 2 ? r1 : r0; if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: r0 * 0.05, bevelSegments: 1 }); g.translate(0, 0, -depth / 2); return new THREE.Mesh(g, m); },
    heart: (s, depth, m) => { const sh = new THREE.Shape(); sh.moveTo(0, -s); sh.bezierCurveTo(s * 1.3, -s * 0.2, s * 1.1, s * 0.9, 0, s * 0.45); sh.bezierCurveTo(-s * 1.1, s * 0.9, -s * 1.3, -s * 0.2, 0, -s); const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: depth * 0.5, bevelSize: s * 0.08, bevelSegments: 2 }); g.translate(0, 0, -depth / 2); return new THREE.Mesh(g, m); },
    crescent: (r, th, depth, m) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r, Math.PI * 0.15, Math.PI * 1.85, false); sh.absarc(r * 0.35, 0, r * 0.78, Math.PI * 1.75, Math.PI * 0.25, true); const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: r * 0.04, bevelSegments: 1, curveSegments: 24 }); g.translate(0, 0, -depth / 2); return new THREE.Mesh(g, m); },
    /* 刀刃:o.len 長、o.w 寬,刀尖朝 +y */
    blade: (len, w, m, o) => { o = o || {}; const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(-w / 2, len * 0.8); sh.lineTo(0, len); sh.lineTo(w / 2, len * 0.8); sh.lineTo(w / 2, 0); sh.lineTo(-w / 2, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: o.th || w * 0.12, bevelEnabled: true, bevelThickness: w * 0.05, bevelSize: w * 0.12, bevelSegments: 1 }); g.translate(0, 0, -(o.th || w * 0.12) / 2); g.userData.tipY = len; return new THREE.Mesh(g, m); },
    /* 鐮刀刃:彎月形 */
    scythe: (r, m) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r, 0, Math.PI * 0.75, false); sh.absarc(r * 0.2, -r * 0.15, r * 0.88, Math.PI * 0.72, 0.05, true); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.04, bevelSegments: 1, curveSegments: 20 }); return new THREE.Mesh(g, m); },
    rod: (len, r, m) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), m); return q; },
    ball: (r, m) => new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m),
    box: (x, y, z, m) => new THREE.Mesh(new THREE.BoxGeometry(x, y, z), m),
    cone: (r, h, m, seg) => new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 12), m),
    cup: (r, h, m) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.45, h, 22, 1, true), m); b.position.y = h * 0.5; g.add(b); const st = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.12, r * 0.12, h * 0.6, 8), m); st.position.y = -h * 0.3; g.add(st); const ft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.6, h * 0.08, 20), m); ft.position.y = -h * 0.6; g.add(ft); return g; },
    /* 戰車:車廂 + 兩輪,車頭朝 +z */
    chariot: (mb, mw) => { const g = new THREE.Group(); const box = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.8, 18, 1, true, -Math.PI / 2, Math.PI), mb); box.position.y = 0.75; g.add(box); const floor = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.9), mb); floor.position.set(0, 0.38, -0.3); g.add(floor); const wh = [-1, 1].map(sd => { const w = new THREE.Group(); w.add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 8, 28), mw)); for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, 0.05), mw); sp.rotation.z = i * Math.PI / 6; w.add(sp); } w.position.set(sd * 0.95, 0.62, -0.2); w.rotation.y = Math.PI / 2; g.add(w); return w; }); g.userData.wheels = wh; return g; }
  };
});
