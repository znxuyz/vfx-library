/* ============================================
   秘儀地城 · 0.86 道具重做(04uCn)
   模型審查發現一批「看不出是什麼」的道具:用球串成的麥穗、扁圓盤當雲、大圓錐當山、白色圓錐當海螺、
   方塊拼的王座、一根長桿當三叉戟、紅色小方塊當戰神之矛、方塊錘頭。
   這一層把它們換成建模工具做的道具(雲、山、海螺、王座、長柄兵器、麥束、禮盒、戰鎚),光效照舊。
   每個道具都回答:它是什麼、為什麼在這招、玩家能不能一眼認出來。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on || !ArcDirector.X.creature || !ArcDirector.X.swap2) return;
  const D = ArcDirector, X = D.X, V = ArcVfx, M = X.M, Gm = X.G, TAU = Math.PI * 2, sw = X.swap2;
  const H = () => X.hero();
  const once = (k, gap) => { const s = D.state('aug4:' + k); if (s.t != null && X.now - s.t < (gap || 0.5)) return false; s.t = X.now; return true; };
  const head = (b) => Math.atan2(b.vx || 0, b.vz || -1);
  const P = (kind, pal, opt, mat) => X.creature(kind, { pal, opt, mat: Object.assign({ rimK: 0.7 }, mat || {}) });
  const aimOf = (G, ctx) => (G && G.p ? X.aim(G, ctx) : (V.G ? X.aim(V.G, ctx) : Math.PI));
  /* 這些招原本的實體主體不畫(由這一層的道具取代),光效、粒子、符文照舊 */
  ['jera', 'goldRain', 'stormSym', 'joyGift', 'iGravity', 'iTaishan', 'pMars', 'pNeptune', 'pPluto', 'aRealmWater', 'aRealmAir', 'aSunThrone', 'iFengyu', 'alPewter', 'gzHeWater']
    .forEach(id => { X.noSolid[id] = true; });

  /* ─── 盧恩 ─── */
  /* ᛃ 豐收:一束金黃麥束(七根麥稈、麥穗兩排麥粒、細長麥芒、草繩)從田裡長出來,微風搖晃 */
  sw('jera', { zone(z) { if (!once('jera', 1)) return; const life = Math.min(6, z.life || 6), w = P('wheat', {}, {}, { rim: 0xffe080 }), g = new THREE.Group(); g.add(w); g.userData.mats = w.userData.mats;
    X.showCreature(g, life, (t) => { g.position.set(z.x, 0, z.z); w.scale.set(1, X.ease.back(X.seg(t, 0, 0.5)) + 0.001, 1); g.rotation.set(0.06 * Math.sin(t * 1.6), 0.3, 0.06 * Math.sin(t * 1.3 + 1)); }, { s: 1.5, in: 0 }); } });
  /* 金幣雨:天上一朵被金光照亮的雲團,雲下一枚旋轉的大鑄幣面朝鏡頭 */
  sw('goldRain', { zone(z) { if (!once('goldRain', 1)) return; const life = Math.min(3.2, z.life || 3), c = P('cloud', { base: 0xffe4a0, shade: 0xb87a20 }, { n: 5 }, { rim: 0xffd060, rimK: 1.1 }), coin = Gm.disc(1.0, 0.12, M.gold({ c: 0xe0a828, e: 0xffe080, glow: 0.35 }));
    X.showCreature(c, life, (t) => { c.position.set(z.x, 3.6, z.z - 0.3); c.rotation.y = 0.2 * Math.sin(t); }, { s: 2.0, in: 0.3 });
    /* 雲底透出的金光:一道往下擴散的金色光柱 + 雲底一圈金光,金幣從光裡落下 */
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.0, 3.4, 28, 1, true), X.energy({ c: 0xffb020, e: 0xfff0b0, I: 0.9, rim: 0.6, core: 0.3, flow: 3, ns: 4, band: 0.5, a: 0.7 }));
    X.pop(sh, life, (t) => { sh.position.set(z.x, 1.8, z.z - 0.3); sh.rotation.y = t * 0.6; }, { s: 1, in: 0.35 });
    const halo = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), X.energy({ c: 0xffc040, e: 0xfff4c8, I: 1.1, rim: 2.0, core: 0.05, flow: 2, side: THREE.BackSide }));
    X.pop(halo, life, (t) => { halo.position.set(z.x, 3.5, z.z - 0.3); halo.scale.set(2.3, 0.8, 1.4); }, { s: 1, in: 0.3 });
    X.pop(coin, life, (t) => { coin.position.set(z.x, 2.6, z.z); const cm = V.G && V.G.camera; if (cm) coin.quaternion.copy(cm.quaternion); coin.rotateX(Math.PI / 2); coin.rotateZ(t * 2.4); }, { s: 1, in: 0.25 }); } });
  /* ᛋ 雷霆象徵:雷神戰鎚(倒角鎚頭、金屬箍、皮革纏柄、ᚦ 符文)在頭頂連敲三下 */
  sw('stormSym', { cast() { const g = new THREE.Group(), c = P('hammer', { head: 0x8a92a0, band: 0xd0b050, wood: 0x4a3020, grip: 0x2a1a12 }, { len: 1.1, head: 0.5 }, { rim: 0x9ac8ff, metal: 0.6, rough: 0.4 });
    c.scale.setScalar(1.5); g.add(c); g.userData.mats = c.userData.mats;
    X.pop(g, 1.6, (t) => { const h = H(), ph = [0, 0.3, 0.6].reduce((a, s0) => a + Math.max(0, 1 - Math.abs(t - s0 - 0.02) / 0.1), 0); g.position.set(h.x, 2.4, h.z - 0.8); g.rotation.set(-0.95, 0, -0.4 + 1.0 * Math.min(1, ph)); }   /* 鎚面所在的平面往後仰,正對遊戲鏡頭,鎚頭 + 長柄的 T 字輪廓看得清楚 */, { s: 1, in: 0.08 }); } });
  /* 喜悅之禮:一個綁著金緞帶與蝴蝶結的禮盒跳出來、轉一圈 */
  sw('joyGift', { zone(z) { if (!once('joyGift', 1)) return; X.later(0.7, () => { const g = P('giftBox', { box: 0xd03868, ribbon: 0xf0c040 }, {}, { rim: 0xffd0e0 });
    X.showCreature(g, 1.3, (t) => { g.position.set(z.x, 0.6 * Math.abs(Math.sin(t * 6)) * (1 - X.seg(t, 0.6, 1.0)), z.z); g.rotation.y = t * 3; }, { s: 1.6, in: 0.15 }); }); } });

  /* ᛞ 黎明:兩片亮金三角從左右滑進來、尖對尖拼成 ᛞ 符形,整個符形正對鏡頭(原本是一塊背光的暗色菱形) */
  sw('dagaz', { cast() { const h = H(), g = new THREE.Group(), m = M.gold({ c: 0xf0b040, e: 0xfff0c0, glow: 0.45, metal: 0.7 }), tris = [];
    [-1, 1].forEach(sd => { const sh = new THREE.Shape(); sh.moveTo(sd * 1.0, -0.8); sh.lineTo(sd * 1.0, 0.8); sh.lineTo(0, 0); sh.lineTo(sd * 1.0, -0.8);
      const t = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 }), m); t.userData.sd = sd; g.add(t); tris.push(t); });
    X.pop(g, 1.0, (t) => { const c = X.ease.out(X.seg(t, 0, 0.3)); g.position.set(h.x, 1.7, h.z - 0.5); const cm = V.G && V.G.camera; if (cm) g.quaternion.copy(cm.quaternion); tris.forEach(q => { q.position.x = q.userData.sd * 2.4 * (1 - c); }); }, { s: 1.2, in: 0.05 }); } });
  X.noSolid.dagaz = true;
  /* ᚷ 禮物:連鎖金鍊打到的怪頭上冒出一個綁緞帶的禮盒 */
  sw('gebo', { zap(x1, y1, z1, x2, y2, z2) { if (!once('geboBox', 0.4)) return; const g = P('giftBox', { box: 0xc89030, ribbon: 0xd02040 }, {}, { rim: 0xffe0a0 });
    X.showCreature(g, 0.9, (t) => { g.position.set(x2, 1.6 + 0.4 * X.ease.out(X.seg(t, 0, 0.3)), z2); g.rotation.y = t * 4; }, { s: 0.7, in: 0.15 }); } }, ['zap']);

  /* ─── 易經 ─── */
  /* 山的重壓 / 泰山:有主峰、副峰、岩層、山頂積雪、山腳青綠的山岳(原本是一個大圓錐,像聖誕樹) */
  sw('iGravity', { zone(z) { if (!once('iGravity', 1)) return; const life = Math.min(4, z.life || 4), p = P('mountain', { rock: 0x7a7468, grass: 0x5a8a40 }, {}, { rim: 0x90ff80 });
    X.showCreature(p, life, (t) => { p.position.set(z.x, 2.0 - 1.6 * X.ease.out(X.seg(t, 0, 0.5)), z.z - 0.4); }, { s: 1.25, in: 0.2 }); } });
  sw('iTaishan', { cast(G, ctx) { const f = X.front(G, ctx, 3.2), e = X.nearest(f.x, f.z, 1, 3)[0], c = e ? { x: e.x, z: e.z } : f, p = P('mountain', { rock: 0x8a7a60, grass: 0x6a8a40 }, {}, { rim: 0xffd080 });
    X.showCreature(p, 1.3, (t) => { const q = X.ease.in(X.seg(t, 0, 0.52)); p.position.set(c.x, 7 * (1 - q) - 0.4 * X.seg(t, 0.52, 1.3), c.z); p.rotation.y = 0.4; }, { s: 2.0, in: 0.05 }); } });
  /* 風雨:四面旗(布料飄動)+ 頭頂一團灰黑的雨雲 */
  sw('iFengyu', { zone(z) { if (!once('iFengyu', 2)) return; const life = Math.min(5, z.life || 5), h = H();
    X.circlePts(h.x, h.z, 2.6, 4, Math.PI / 4).forEach((p, i) => { const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0x4a2a18, roughness: 0.7 })); pole.position.y = 1.6; g.add(pole);
      const fg = new THREE.PlaneGeometry(1.4, 0.9, 12, 4), fm = new THREE.MeshStandardMaterial({ color: 0x3a8a70, emissive: 0x206050, emissiveIntensity: 0.3, roughness: 0.8, side: THREE.DoubleSide, transparent: true }), flag = new THREE.Mesh(fg, fm); flag.position.set(0.72, 2.7, 0); g.add(flag); g.userData.mats = [fm, pole.material];
      const PA = fg.attributes.position, P0 = PA.array.slice();
      X.pop(g, life, (t) => { const q = H(); g.position.set(q.x + (p.x - h.x), 0, q.z + (p.z - h.z)); g.rotation.y = t * 0.3 + i; for (let j = 0; j < PA.count; j++) { const x = P0[j * 3], y = P0[j * 3 + 1]; PA.array[j * 3 + 2] = Math.sin(x * 4 - t * 12 + i + y * 1.5) * 0.2 * (x + 0.7); } PA.needsUpdate = true; fg.computeVertexNormals(); }, { s: 1 }); });
    /* 0.86 第二版:風雨的雲是烏雲(深灰藍、底部更暗),雲肚裡有閃電映亮,隔一陣劈一道閃電、落一陣雨絲;原本淺灰的雲太溫和 */
    const c = P('cloud', { base: 0x4a5468, shade: 0x161b26 }, { n: 5 }, { rim: 0x7ab8ff, rimK: 0.9 });
    X.showCreature(c, life, (t) => { const q = H(); c.position.set(q.x, 4.0, q.z - 0.6); c.rotation.y = t * 0.2; }, { s: 2.3, in: 0.4 });
    const glow = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), X.energy({ c: 0x4a9aff, e: 0xe0f4ff, I: 1.0, rim: 1.4, core: 0.25, flow: 6, ns: 6, side: THREE.BackSide }));
    let fl = 0, nb = 0.4; X.pop(glow, life, (t) => { const q = H(); glow.position.set(q.x, 3.7, q.z - 0.6); fl = Math.max(0, fl - 0.08); glow.scale.set(2.4, 0.75 + fl * 0.3, 1.6);
      if (t > nb && X.bolt) { nb = t + 0.55 + Math.random() * 0.6; fl = 1; const r = () => (Math.random() - 0.5) * 3.2; X.bolt(new THREE.Vector3(q.x + r() * 0.4, 3.4, q.z - 0.6), new THREE.Vector3(q.x + r(), 0.05, q.z - 0.6 + r()), { c: 0x7ab8ff, life: 0.25, w: 0.18 }); X.light && X.light(q.x, q.z, 0x9ac8ff, 1.4, 0.2); } }, { s: 1, in: 0.4 });
    /* 雨絲:一束細長的半透明線從雲底往下落 */
    const N = 90, rp = new Float32Array(N * 6), rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xa8d0ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })), seed = Array.from({ length: N }, () => [(Math.random() - 0.5) * 4.4, (Math.random() - 0.5) * 3, Math.random()]);
    X.put(rain, life, (k, t) => { const q = H(), fi = X.seg(t, 0.3, 0.8) * (1 - X.seg(t, life - 0.4, life)); rain.material.opacity = 0.55 * fi; seed.forEach((s0, i) => { const y = 3.3 - ((s0[2] * 3.3 + t * 9) % 3.3); rp[i * 6] = q.x + s0[0]; rp[i * 6 + 1] = y; rp[i * 6 + 2] = q.z - 0.6 + s0[1]; rp[i * 6 + 3] = q.x + s0[0] - 0.08; rp[i * 6 + 4] = y - 0.45; rp[i * 6 + 5] = q.z - 0.6 + s0[1]; }); rg.attributes.position.needsUpdate = true; }); } });

  /* ─── 占星 ─── */
  /* 火星:戰神長矛(柳葉矛頭、矛桿、紅纓)沿彈道飛,矛頭朝前(原本是紅色小方塊火箭) */
  sw('pMars', { bullet(b) { const f = X.ofB(b, 1.0), g = new THREE.Group(), c = P('polearm', { shaft: 0x5a2a18, metal: 0xd8d0c8, tassel: 0xd01818 }, { kind: 'spear' }, { rim: 0xff8040, metal: 0.6 }); c.rotation.x = Math.PI / 2; c.scale.setScalar(0.75); g.add(c); g.userData.mats = c.userData.mats;
    X.put(g, 2, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } g.position.copy(p); g.rotation.y = head(b); g.scale.setScalar(X.ease.back(Math.min(1, t / 0.12))); }); } });
  /* 海王星:三叉戟(三根叉齒、倒鉤、橫檔)往前刺 */
  sw('pNeptune', { cast(G, ctx) { const a = aimOf(G, ctx), g = new THREE.Group(), c = P('polearm', { shaft: 0x2a5a70, metal: 0xd8b860 }, { kind: 'three' }, { rim: 0x90e0ff, metal: 0.7 }); g.add(c); g.userData.mats = c.userData.mats;
    X.showCreature(g, 0.9, (t) => { const h = H(), k = X.ease.out(X.seg(t, 0.05, 0.35)); g.position.set(h.x + Math.sin(a) * (0.6 + 1.2 * k), 1.6, h.z + Math.cos(a) * (0.6 + 1.2 * k)); g.rotation.set(Math.PI / 2 - 0.35, a, 0, 'YXZ'); }, { s: 1.05, in: 0.05 }); } });
  /* 冥王星:冥王雙叉戟從天而降插進地面 */
  sw('pPluto', { zone(z) { if (!once('pPluto', 1)) return; const g = new THREE.Group(), c = P('polearm', { shaft: 0x2a1838, metal: 0x8a5ab0 }, { kind: 'two' }, { rim: 0xd080ff, metal: 0.6 }); g.add(c); g.userData.mats = c.userData.mats;
    X.showCreature(g, 1.6, (t) => { g.position.set(z.x, 1.7 + 3 * (1 - X.ease.in(X.seg(t, 0, 0.2))), z.z + 0.6); g.rotation.set(Math.PI, 0, 0.15); }, { s: 1.15, in: 0.02 }); } });
  /* 水象領域:一枚螺旋海螺(螺塔、喇叭口、粉色內緣、螺棘),外圈水環照舊 */
  sw('aRealmWater', { zone(z) { if (!once('aRealmWater', 3)) return; const life = Math.min(5, z.life || 5), h = H(), c = P('conch', {}, {}, { rim: 0xa0e0ff });
    X.showCreature(c, life, (t) => { c.position.set(h.x + 2.6, 0.5, h.z - 0.6); c.rotation.set(0, t * 0.6, 0.35); }, { s: 1.5, in: 0.5 });
    /* 海螺四周三圈旋轉的水環(原本的水環是實體材質,跟舊海螺一起被藏了,這裡用流動的水光重畫) */
    const g = new THREE.Group(), rings = [2.6, 1.8, 1.0].map((r, i) => { const rg = new THREE.Group(); for (let j = 0; j < 8; j++) { const w = new THREE.Mesh(new THREE.TorusGeometry(r, 0.12 + i * 0.03, 6, 10, TAU / 10), X.energy({ c: 0x2a80c8, e: 0xb0f0ff, I: 1.2, rim: 1.2, core: 0.3, flow: 5, ns: 4 })); w.rotation.set(Math.PI / 2, 0, j / 8 * TAU); w.position.y = 0.2 + i * 0.15; rg.add(w); } g.add(rg); return rg; });
    X.pop(g, life, (t) => { g.position.set(h.x + 2.6, 0.6, h.z - 0.6); rings.forEach((r, i) => { r.rotation.y = t * (i % 2 ? -1.5 : 1.2); }); }, { s: 1.4, in: 0.5 }); } });
  /* 風象領域:黃銅風向儀(柱、箭、尾翼)+ 三朵繞著飄的雲團 */
  sw('aRealmAir', { zone(z) { if (!once('aRealmAir', 3)) return; const life = Math.min(5, z.life || 5), h = H(), g = new THREE.Group(), bm = new THREE.MeshStandardMaterial({ color: 0xb08a3a, metalness: 0.8, roughness: 0.35, emissive: 0x4a3010, emissiveIntensity: 0.3, transparent: true });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.4, 10), bm); post.position.y = 1.2; g.add(post); const ar = new THREE.Group(), sh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.08), bm); ar.add(sh);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 4), bm); tip.rotation.z = -Math.PI / 2; tip.position.x = 1.2; ar.add(tip); const tl = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.4, 0.45), bm); tl.position.x = -1.05; ar.add(tl); ar.position.y = 2.5; g.add(ar); g.userData.mats = [bm];
    X.pop(g, life, (t) => { g.position.set(h.x, 0, h.z - 1.2); ar.rotation.y = Math.sin(t * 2) * 1.5 + t; }, { s: 1, in: 0.4 });
    [0, 1, 2].forEach(i => { const c = P('cloud', { base: 0xa8b2c4, shade: 0x4a5870 }, { n: 3 + i }, { rim: 0x90c0ff, rimK: 0.35 }); X.showCreature(c, life, (t) => { const an = t * 0.5 + i * TAU / 3; c.position.set(h.x + Math.cos(an) * 2.3, 3.4 + 0.2 * Math.sin(t + i), h.z - 1.2 + Math.sin(an) * 1.4); }, { s: 1.1, in: 0.4 }); }); } });
  /* 日之王座:金色王座(獅爪腳、紅坐墊、扶手、高椅背、椅背上一輪日盤)從地面升起 */
  sw('aSunThrone', { cast() { const life = 2.4, h = H(), g = P('throne', {}, {}, { rim: 0xffd070, metal: 0.55, rough: 0.35 });
    X.showCreature(g, life, (t) => { g.position.set(h.x, -3 * (1 - X.ease.out(X.seg(t, 0, 0.35))), h.z - 1.4); }, { s: 1.45, in: 0 }); } });

  /* ─── 干支 ─── */
  /* 申子辰合水‧翻浪:一道翻捲的浪(浪壁往前捲、浪尖白沫)朝前推 */
  const waveGeo = (() => { let geo = null; return () => { if (geo) return geo; const s = new THREE.Shape(); s.moveTo(-0.9, 0); s.bezierCurveTo(-0.6, 0.1, 0.1, 0.4, 0.35, 1.2); s.bezierCurveTo(0.45, 1.6, 0.9, 1.7, 1.1, 1.35); s.bezierCurveTo(0.95, 1.5, 0.7, 1.35, 0.75, 1.1); s.bezierCurveTo(0.6, 0.6, 0.9, 0.2, 1.3, 0); s.lineTo(-0.9, 0);
    geo = new THREE.ExtrudeGeometry(s, { depth: 4.2, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.08, bevelSegments: 2, curveSegments: 18 }); geo.translate(0, 0, -2.1); geo.rotateY(-Math.PI / 2); geo.computeVertexNormals();
    /* 浪身由下往上:深藍 → 青藍 → 浪尖近白,看得出水的厚度與浪頭 */
    const PA = geo.attributes.position, col = new Float32Array(PA.count * 3), c0 = new THREE.Color(0x0a3a80), c1 = new THREE.Color(0x2aa0e0), c2 = new THREE.Color(0xe0f8ff), q = new THREE.Color();
    for (let i = 0; i < PA.count; i++) { const y = PA.getY(i) / 1.7; if (y < 0.6) q.copy(c0).lerp(c1, y / 0.6); else q.copy(c1).lerp(c2, Math.min(1, (y - 0.6) / 0.4)); col[i * 3] = q.r; col[i * 3 + 1] = q.g; col[i * 3 + 2] = q.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); return geo; }; })();
  sw('gzHeWater', { slash() { if (!once('gzHeWater', 0.8)) return; const h = H(), a = h.a, g = new THREE.Group(), wm = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x0a3a70, emissiveIntensity: 0.5, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const inner = new THREE.Group(); g.add(inner); const w = new THREE.Mesh(waveGeo(), wm); inner.add(w); const fm = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xc0e8ff, emissiveIntensity: 0.4, roughness: 0.6, transparent: true }); for (let i = -8; i <= 8; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.2 + (i % 2 ? 0.07 : 0), 10, 8), fm); f.position.set(i * 0.24, 1.55 + (i % 3) * 0.05, 0.85 + (i % 2) * 0.12); inner.add(f); } g.userData.mats = [wm, fm];
    X.pop(g, 0.9, (t) => { const k = X.ease.out(X.seg(t, 0, 0.5)); g.position.set(h.x + Math.sin(a) * (1 + 3 * k), 0, h.z + Math.cos(a) * (1 + 3 * k)); g.rotation.y = a; inner.scale.set(1, 0.6 + 0.4 * X.ease.back(X.seg(t, 0, 0.3)), 1); }, { s: 1.1, in: 0 }); } });

  /* ─── 煉金 ─── */
  /* 白鑞:白鑞戰鎚(倒角鎚頭、♄♃ 刻印位置不變)舉起、砸下 */
  sw('alPewter', { cast(G, ctx) { const a = aimOf(G, ctx), g = new THREE.Group(), c = P('hammer', { head: 0x9a9ea8, band: 0x6a6e78, wood: 0x4a3020, grip: 0x2a1a12 }, { len: 1.5, head: 0.55 }, { rim: 0xc0d0ff, metal: 0.65, rough: 0.35 });
    c.position.y = 1.1; g.add(c); g.userData.mats = c.userData.mats;
    X.showCreature(g, 1.0, (t) => { const h = H(), s = t < 0.45 ? -0.6 * X.ease.out(t / 0.45) : -0.6 + 2.2 * X.ease.in(X.seg(t, 0.45, 0.55)); g.position.set(h.x, 0.2, h.z); g.rotation.set(s, a, 0, 'YXZ'); }, { s: 1.25, in: 0.05 }); } });
});
