/* ============================================
   秘儀地城 · 典藏加強第二輪:易經(04u9b)
   每招一個 2~4 格大的實體主角,用中國器物的材質:青銅、玉、石、木、絹。
   八卦掌的青銅巨掌、坤的黃土城牆、離的青銅鼎、坎的水龍、巽的摺扇、艮的山石、兌的玉葫蘆、太極的陰陽盤……
   陰陽記號照舊在怪身上(第一輪);這一層只負責「看得見的主角」,不加額外大爆光。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on || !ArcDirector.X.pop) return;
  const D = ArcDirector, X = D.X, V = ArcVfx, M = X.M, Gm = X.G, add2 = X.add2, TAU = Math.PI * 2;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const H = () => X.hero(), fc = X.faceCam;
  const bronze = (o) => M.gold(Object.assign({ c: 0x8a6a38, e: 0x60ffc0, metal: 0.6, rimK: 1.6, glow: 0.08, vein: 0.5, ns: 6 }, o || {}));
  const vermil = (o) => M.red(Object.assign({ c: 0xc83020, e: 0xffa060, glow: 0.15 }, o || {}));
  const earth = (o) => M.stone(Object.assign({ c: 0xb0884a, e: 0xffd080, vein: 0.8 }, o || {}));
  const ink = (o) => M.dark(Object.assign({ c: 0x18181c, e: 0x9090a0, vein: 0, glow: 0 }, o || {}));
  const ivory = (o) => M.silver(Object.assign({ c: 0xece6d8, e: 0xfff8e8, metal: 0.05, glow: 0.12 }, o || {}));
  const once = (k, gap) => { const s = D.state('aug2:' + k); if (s.t != null && X.now - s.t < (gap || 0.5)) return false; s.t = X.now; return true; };
  /* 卦牌:三爻,陽爻一整條,陰爻斷成兩截;bits 由下往上,1=陽 */
  const trigram = (bits, w, m) => { const g = new THREE.Group(), bh = w * 0.14; bits.forEach((b, i) => { const y = (i - 1) * bh * 2; if (b) { const q = Gm.box(w, bh, bh * 0.8, m); q.position.y = y; g.add(q); } else [-1, 1].forEach(sd => { const q = Gm.box(w * 0.42, bh, bh * 0.8, m); q.position.set(sd * w * 0.29, y, 0); g.add(q); }); }); return g; };
  const TRI = { qian: [1, 1, 1], kun: [0, 0, 0], li: [1, 0, 1], kan: [0, 1, 0], zhen: [1, 0, 0], xun: [0, 1, 1], gen: [0, 0, 1], dui: [1, 1, 0] };
  /* 太極盤:黑白兩半(實體)+ 兩顆魚眼 */
  const taijiDisc = (r) => { const g = new THREE.Group(), w = ivory(), b = ink({ e: 0xa0a0c0, rimK: 1.4 }); const mk = (m, rot) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r, Math.PI / 2, Math.PI * 1.5, false); sh.absarc(0, -r / 2, r / 2, Math.PI * 1.5, Math.PI / 2, true); sh.absarc(0, r / 2, r / 2, Math.PI * 1.5, Math.PI / 2, false); const q = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: r * 0.12, bevelEnabled: true, bevelThickness: r * 0.03, bevelSize: r * 0.02, bevelSegments: 1, curveSegments: 24 }), m); q.rotation.z = rot; return q; };
    g.add(mk(w, 0), mk(b, Math.PI)); [[0, r / 2, b], [0, -r / 2, w]].forEach(([x, y, m]) => { const e = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.13, r * 0.13, r * 0.2, 20), m); e.rotation.x = Math.PI / 2; e.position.set(x, y, r * 0.06); g.add(e); }); const rim = Gm.ring(r * 1.02, r * 0.04, bronze()); rim.position.z = r * 0.06; g.add(rim); return g; };

  /* ☰ 乾:每一掌都推出一隻 1.8 格的青銅巨掌(掌心刻 ☰),第三掌最大 */
  const palm = (m) => { const g = new THREE.Group(), p = Gm.box(0.8, 0.9, 0.2, m); g.add(p); [-0.3, -0.1, 0.1, 0.3].forEach((x, i) => { const f = Gm.box(0.16, 0.55 + (i === 1 || i === 2 ? 0.1 : 0), 0.16, m); f.position.set(x, 0.72, 0); g.add(f); }); const th = Gm.box(0.18, 0.45, 0.16, m); th.position.set(-0.52, 0.1, 0); th.rotation.z = 0.7; g.add(th); const t = trigram(TRI.qian, 0.5, M.gold({ glow: 0.7 })); t.position.set(0, -0.05, 0.12); g.add(t); return g; };
  add2('qian', { bullet(b) { const s = D.state('aug2:qian'); s.n = (X.now - (s.t || -9) < 0.6 ? (s.n || 0) + 1 : 0); s.t = X.now; const f = X.ofB(b, 1.0), g = palm(bronze()), big = s.n >= 2 ? 1.9 : 1.3;
    X.put(g, 0.9, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } g.position.copy(p); fc(g); g.scale.setScalar(big * X.ease.back(X.seg(t, 0, 0.1))); }); } });

  /* ☷ 坤:土牆加一道 3.6 格長的夯土城牆(實體),牆面浮雕 ☷ */
  add2('kun', { zone(z) { if (!once('kun', 1)) return; const life = Math.min(4, z.life || 4), h = H(), a = Math.atan2(z.x - h.x, z.z - h.z), g = new THREE.Group(), m = earth();
    const wall = Gm.box(3.6, 1.5, 0.6, m); wall.position.y = 0.75; g.add(wall); for (let i = -3; i <= 3; i++) { const c = Gm.box(0.32, 0.32, 0.62, m); c.position.set(i * 0.55, 1.65, 0); if (i % 2 === 0) g.add(c); } const t = trigram(TRI.kun, 0.9, bronze({ glow: 0.4 })); t.position.set(0, 0.85, 0.32); g.add(t);
    X.pop(g, life, (tt) => { g.position.set(z.x, -1.6 * (1 - X.ease.out(X.seg(tt, 0, 0.25))), z.z); g.rotation.y = a; }, { in: 0 }); } });

  /* ☲ 離:火柱從一座 1.6 格的青銅鼎裡噴出(三足、雙耳、鼎身 ☲) */
  const ding = (m) => { const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 12, 0, TAU, Math.PI * 0.35, Math.PI * 0.65), M.gold({ c: 0x7a5a30, e: 0xffa040, metal: 0.6, side: THREE.DoubleSide, vein: 0.6 })); body.position.y = 1.0; g.add(body); const lip = Gm.ring(0.62, 0.07, m); lip.rotation.x = Math.PI / 2; lip.position.y = 1.4; g.add(lip); [0, 1, 2].forEach(i => { const a = i / 3 * TAU, l = Gm.rod(0.7, 0.08, m); l.position.set(Math.cos(a) * 0.4, 0.35, Math.sin(a) * 0.4); g.add(l); }); [-1, 1].forEach(sd => { const e = Gm.ring(0.18, 0.05, m); e.position.set(sd * 0.55, 1.6, 0); g.add(e); }); return g; };
  add2('li', { cast(G, ctx) { const f = X.front(G, ctx, 3), e = X.nearest(f.x, f.z, 1, 3)[0], p = e ? { x: e.x, z: e.z } : f, d = ding(bronze());
    X.pop(d, 1.2, () => { d.position.set(p.x, 0, p.z + 0.2); }, { s: 1.5, in: 0.15 }); const t = trigram(TRI.li, 0.8, vermil({ glow: 0.6 })); X.pop(t, 1.2, () => { t.position.set(p.x, 2.9, p.z + 0.3); fc(t); }, { s: 1.3, d: 0.1 }); } });

  /* ☵ 坎:水鞭前端是一顆 1.5 格的冰晶水龍頭(張口、雙角),身後拖一串水珠 */
  const dragonHead = (m, hm) => { const g = new THREE.Group(), hd = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 10), m); hd.scale.set(0.8, 0.7, 1.4); g.add(hd); const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), m); jaw.scale.set(0.7, 0.35, 1.3); jaw.position.set(0, -0.25, 0.25); jaw.rotation.x = 0.4; g.add(jaw); [-1, 1].forEach(sd => { const h = Gm.cone(0.06, 0.6, hm, 6); h.position.set(sd * 0.18, 0.35, -0.3); h.rotation.x = -1.0; g.add(h); const ey = Gm.ball(0.06, M.gold({ glow: 1 })); ey.position.set(sd * 0.2, 0.1, 0.35); g.add(ey); const w = Gm.cone(0.03, 0.7, hm, 4); w.position.set(sd * 0.25, -0.1, 0.7); w.rotation.set(1.4, 0, sd * 0.5); g.add(w); }); return g; };
  add2('kan', { hit(e) { if (!once('kanHit', 0.8)) return; const g = dragonHead(M.jade({ c: 0x1a4a8a, e: 0x80d0ff, glow: 0.1, rimK: 2.6 }), M.gold({ c: 0xd0b060, glow: 0.3 })), h = H(), a = Math.atan2(e.x - h.x, e.z - h.z); X.pop(g, 0.7, (t) => { const k = X.ease.out(X.seg(t, 0, 0.2)); g.position.set(h.x + (e.x - h.x) * (0.3 + 0.4 * k), 2.0, h.z + (e.z - h.z) * (0.3 + 0.4 * k) + 0.6); g.rotation.set(0.5, a, 0, 'YXZ'); }, { s: 2.8, in: 0.08 }); },
    bullet(b) { const f = X.ofB(b, 1.0), g = dragonHead(M.ice({ c: 0x2a70c0, e: 0x90e0ff, a: 0.95 }), M.gold({ c: 0xc0a050 })), beads = [0, 1, 2, 3, 4].map(i => { const q = Gm.ball(0.22 - i * 0.03, M.ice({ c: 0x4aa0e0 })); g.parent; return q; }), hist = [];
    const grp = new THREE.Group(); grp.add(g); beads.forEach(q => grp.add(q));
    X.put(grp, 1.4, (k, t) => { const p = f(); if (!p) { grp.visible = false; return; } hist.unshift(p.clone()); if (hist.length > 30) hist.pop(); g.position.copy(p); g.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); g.scale.setScalar(2.2); beads.forEach((q, i) => { const hp = hist[Math.min(hist.length - 1, (i + 1) * 3)]; q.position.copy(hp); q.position.y += Math.sin(t * 20 + i) * 0.1; q.scale.setScalar(1.5); }); }); } });

  /* ☴ 巽:頭頂一把 2.6 格寬的絹面摺扇(竹骨 + 絹面 ☴),跟著旋風轉 */
  const fan = (r) => { const g = new THREE.Group(), bam = M.wood({ c: 0xc8a060, e: 0xffe0a0 }), silk = M.silver({ c: 0x7ad0b0, e: 0xd0fff0, metal: 0, side: THREE.DoubleSide, glow: 0.12, rimK: 0.8 }); const face = new THREE.Mesh(new THREE.RingGeometry(r * 0.3, r, 32, 1, 0, Math.PI), silk); g.add(face); for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI, rib = Gm.box(0.05, r, 0.04, bam); rib.geometry.translate(0, r / 2, 0); rib.rotation.z = a - Math.PI / 2; rib.position.z = 0.02; g.add(rib); } const t = trigram(TRI.xun, r * 0.35, bronze({ glow: 0.5 })); t.position.set(0, r * 0.62, 0.05); g.add(t); return g; };
  add2('xun', { zone(z) { if (!once('xun', 1)) return; const life = Math.min(3.2, z.life || 3), f = fan(1.3); X.pop(f, life, (t) => { const h = H(); f.position.set(h.x, 2.6, h.z - 0.4); fc(f); f.rotateZ(Math.sin(t * 4) * 0.5); }, { s: 1 }); } });

  /* ☶ 艮:一塊 2.4 格的巨山石(粗糙多面體,正面刻 ☶)壓在區域上空,慢慢往下沉 */
  const rockM = (o) => M.stone(Object.assign({ c: 0x7a7068, e: 0xc0a0ff, vein: 1.3 }, o || {}));
  add2('gen', { zone(z) { if (!once('gen', 1)) return; const life = Math.min(2.6, z.life || 2.5), g = new THREE.Group(), r = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0, 1), rockM()); r.scale.set(1.2, 0.85, 1.1); g.add(r); const t = trigram(TRI.gen, 0.9, bronze({ glow: 0.6 })); t.position.set(0, 0, 1.05); g.add(t);
    X.pop(g, life, (tt) => { g.position.set(z.x, 2.4 - 0.8 * X.ease.out(X.seg(tt, 0, life)), z.z + 1.2); g.rotation.y = 0.2 * Math.sin(tt); fc(t); }, { s: 1.2, in: 0.3 }); } });

  /* ☱ 兌:毒囊換成一只 1.6 格的青玉葫蘆,被踩破時葫蘆裂開倒出毒沼 */
  const gourd = (m) => { const g = new THREE.Group(), b1 = Gm.ball(0.55, m), b2 = Gm.ball(0.36, m); b1.position.y = 0.55; b2.position.y = 1.25; g.add(b1, b2); const nk = Gm.rod(0.2, 0.12, m); nk.position.y = 0.98; g.add(nk); const cap = Gm.rod(0.18, 0.09, M.wood()); cap.position.y = 1.65; g.add(cap); const rope = Gm.ring(0.14, 0.03, vermil()); rope.rotation.x = Math.PI / 2; rope.position.y = 0.98; g.add(rope); return g; };
  add2('dui', { zone(z) { if (!once('dui', 0.8)) return; const life = Math.min(6, z.life || 6), g = gourd(M.jade({ c: 0x50a060, e: 0xc0ff90 })); X.pop(g, life, (t) => { g.position.set(z.x, 0, z.z); g.rotation.z = 0.08 * Math.sin(t * 3); }, { s: 1.4 }); } });

  /* ☯ 太極:頭頂一面 2.6 格的實體陰陽盤(黑白兩半 + 魚眼 + 青銅邊),調和時慢轉 */
  add2('taiji', { cast() { const d = taijiDisc(1.2); X.pop(d, 1.6, (t) => { const h = H(); d.position.set(h.x, 2.5, h.z - 0.5); fc(d); d.rotateZ(t * 2.2); }, { s: 1.1 }); } });

  /* 天崩地裂:飛出的巨石放大到 1.5 格(實體山岩),碎開時變成五塊岩塊 */
  add2('iSplit', { bullet(b) { { const g1 = ArcDirector.state('g1:iSplit'); if (g1.t != null && X.now - g1.t < 0.3) return; g1.t = X.now; }  /* 0.86:每次施放只取第一顆(原本用半徑判斷,這招子彈半徑小於門檻,主體從來不出現) */ const f = X.ofB(b, 0.9), r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 1), rockM({ e: 0xffa040 }));
    X.put(r, 2, (k, t) => { const p = f(); if (!p) { r.visible = false; return; } r.position.copy(p); r.rotation.set(-t * 9, 0, 0); r.scale.setScalar(1.8 * X.ease.back(X.seg(t, 0, 0.1))); }); },
    end(b) { if ((b.r || 0.4) < 0.35) return; for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), rockM({ e: 0xffa040 })), a = i / 5 * TAU; X.pop(c, 0.7, (t) => { c.position.set(b.x + Math.sin(a) * t * 4, 0.4 + t * 3 - t * t * 8, b.z + Math.cos(a) * t * 4); c.rotation.set(t * 8, t * 5, 0); }, { in: 0.02, out: 0.2 }); } } });

  /* 宇宙混沌‧乾坤挪移:頭頂兩個 3.4 格的青銅渾天儀環交錯轉動,中心一面太極盤 */
  add2('iShift', { zone(z) { if (!once('iShift', 1.5)) return; const life = Math.min(2.2, z.life || 2), g = new THREE.Group(), m = bronze({ glow: 0.25 }); const r1 = Gm.ring(1.7, 0.09, m), r2 = Gm.ring(1.5, 0.08, m), r3 = Gm.ring(1.3, 0.07, m); g.add(r1, r2, r3); const d = taijiDisc(0.8); g.add(d);
    X.pop(g, life, (t) => { g.position.set(z.x, 2.8, z.z + 0.3); r1.rotation.set(t * 1.5, 0, 0.3); r2.rotation.set(0, t * 2, 0.9); r3.rotation.set(1.2, 0, t * 2.5); fc(d); d.rotateZ(-t * 4); }, { s: 1.15 }); } });

  /* 水火既濟‧冰火兩重天:先降一顆 1.8 格大冰雹,再從地裡升起 1.5 格的青銅火盆 */
  add2('iDual', { cast(G, ctx) { const f = X.front(G, ctx, 3), hail = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 0), M.ice());
    X.pop(hail, 0.6, (t) => { const q = Math.min(1, t / 0.35); hail.position.set(f.x + 1 * (1 - q), 0.9 + 5 * (1 - q), f.z - 0.8 * (1 - q)); hail.rotation.set(t * 5, t * 4, 0); }, { in: 0.05, out: 0.2 });
    const d = ding(bronze()); X.pop(d, 3.6, () => { d.position.set(f.x, 0, f.z + 0.3); }, { s: 1.3, d: 0.6 }); } });

  /* 風馳電掣:背後一面 1.8 格的青銅雷鼓(鼓身 + 鼓面 ☳),出發時一記鼓槌 */
  add2('iRush', { cast(G, ctx) { const a = X.aim(G, ctx), g = new THREE.Group(), drum = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.6, 24), vermil({ c: 0xa02018 })); drum.rotation.x = Math.PI / 2; g.add(drum); [-1, 1].forEach(sd => { const r = Gm.ring(0.82, 0.06, bronze()); r.position.z = sd * 0.3; g.add(r); }); const t = trigram(TRI.zhen, 0.8, M.gold({ glow: 0.6 })); t.position.z = 0.32; g.add(t);
    X.pop(g, 0.9, (tt) => { const h = H(); g.position.set(h.x - Math.sin(a) * 0.6, 1.8, h.z - Math.cos(a) * 0.6 + 0.6); fc(g); g.rotateZ(tt * 3); }, { s: 1.3 }); } });

  /* 重力毒殺:一座 2.6 格高的石峰(三層岩塊)壓在區域上,峰腳滲出綠毒 */
  const peak = (m, s) => { const g = new THREE.Group(); [[1.5, 1.2, 0], [1.1, 1.1, 1.0], [0.6, 1.0, 1.9]].forEach(([r, hh, y], i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r, hh, 7), m); c.position.set((i - 1) * 0.15, y + hh / 2, 0); c.rotation.y = i; g.add(c); }); const tip = Gm.cone(0.35, 0.8, m, 7); tip.position.y = 3.2; g.add(tip); g.scale.setScalar(s || 1); return g; };
  add2('iGravity', { zone(z) { if (!once('iGravity', 1)) return; const life = Math.min(4, z.life || 4), p = peak(rockM({ e: 0x90ff80 }), 0.8); X.pop(p, life, (t) => { p.position.set(z.x, 2.0 - 1.2 * X.ease.out(X.seg(t, 0, 0.5)), z.z - 0.4); }, { s: 1, in: 0.2 }); } });

  /* 澤山咸‧大地萬劫陣:四根 3 格高的石柱圍住全場,中央一只倒轉的大玉葫蘆把毒泥倒下來 */
  add2('iSwamp', { cast() { const h = H(), life = 2.2; X.circlePts(h.x, h.z, 3.6, 4, Math.PI / 4).forEach((p, i) => { const c = new THREE.Group(), m = rockM({ e: 0x90ff80 }); const col = Gm.rod(3, 0.3, m); col.position.y = 1.5; c.add(col); const cap = Gm.box(0.8, 0.25, 0.8, m); cap.position.y = 3.1; c.add(cap); X.pop(c, life, (t) => { c.position.set(p.x, -3.2 * (1 - X.ease.out(X.seg(t, i * 0.05, 0.3 + i * 0.05))), p.z); }, { in: 0 }); });
    const g = gourd(M.jade({ c: 0x408050, e: 0xc0ff90 })); X.pop(g, life, (t) => { g.position.set(h.x, 4.2, h.z - 0.8); g.rotation.z = Math.PI * 0.75 * X.ease.inOut(X.seg(t, 0, 0.4)); }, { s: 1.6 }); } });

  /* 兩儀:黑白雙魚做成兩條 1.4 格的實體錦鯉(魚身 + 尾鰭 + 背鰭),繞身游 5 秒 */
  const koi = (m, fm) => { const g = new THREE.Group(), b = Gm.ball(0.45, m); b.scale.set(0.55, 0.6, 1.5); g.add(b); const tail = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 3), fm); tail.scale.set(1, 1, 0.15); tail.rotation.x = -Math.PI / 2; tail.position.z = -0.9; g.add(tail); const fin = Gm.cone(0.2, 0.4, fm, 3); fin.scale.set(0.2, 1, 1); fin.position.set(0, 0.3, 0); g.add(fin); [-1, 1].forEach(sd => { const e = Gm.ball(0.06, M.gold({ glow: 1 })); e.position.set(sd * 0.18, 0.1, 0.5); g.add(e); }); g.userData.tail = tail; return g; };
  add2('iTwo', { cast() { const life = 5, fish = [koi(ivory(), ivory({ c: 0xffffff })), koi(ink(), ink({ e: 0xc0c0d0 }))];
    fish.forEach((f, i) => X.pop(f, life, (t) => { const h = H(), a = t * 2.2 + i * Math.PI; f.position.set(h.x + Math.sin(a) * 1.7, 0.9 + 0.2 * Math.sin(t * 3 + i), h.z + Math.cos(a) * 1.7); f.rotation.y = a + Math.PI / 2; f.userData.tail.rotation.y = Math.sin(t * 14) * 0.5; }, { s: 1.3 })); } });

  /* 火天大有:鎖定處上空降下一面 2.4 格的青銅日鏡(鏡面 + 一圈火焰紋),鏡中火光落下 */
  add2('iDayou', { cast(G, ctx) { const f = X.front(G, ctx, 3), g = new THREE.Group(), m = bronze({ e: 0xffa040, glow: 0.2 }); g.add(Gm.disc(1.1, 0.14, m)); g.add(Gm.disc(0.85, 0.16, M.gold({ c: 0xffd070, glow: 0.6, metal: 0.4 }))); for (let i = 0; i < 12; i++) { const c = Gm.cone(0.12, 0.45, vermil({ glow: 0.4 }), 4), a = i / 12 * TAU; c.position.set(Math.cos(a) * 1.3, Math.sin(a) * 1.3, 0); c.rotation.z = a - Math.PI / 2; g.add(c); } const t = trigram(TRI.li, 0.7, vermil({ glow: 0.5 })); t.position.z = 0.1; g.add(t);
    X.pop(g, 1.2, (tt) => { g.position.set(f.x, 2.6 + 2 * (1 - X.ease.out(X.seg(tt, 0, 0.35))), f.z + 0.6); fc(g); }, { s: 1.1 }); } });

  /* 地水師:土盾做成 2.4 格高的夯土大盾(邊框青銅、正面 ☷),盾後甩出水鞭 */
  add2('iShi', { cast() { const g = new THREE.Group(), sh = Gm.box(1.7, 2.3, 0.3, earth()); g.add(sh); [[0, 1.15, 1.8, 0.14], [0, -1.15, 1.8, 0.14], [-0.85, 0, 0.14, 2.4], [0.85, 0, 0.14, 2.4]].forEach(([x, y, w, hh]) => { const b = Gm.box(w, hh, 0.36, bronze()); b.position.set(x, y, 0); g.add(b); }); const t = trigram(TRI.kun, 0.9, bronze({ glow: 0.5 })); t.position.z = 0.18; g.add(t);
    X.pop(g, 4, (tt) => { const h = H(); g.position.set(h.x + Math.sin(h.a) * 1.0, 1.25, h.z + Math.cos(h.a) * 1.0); g.rotation.y = h.a; }, { s: 1, in: 0.25 }); } });

  /* 雷火豐:衝刺時手持一把 2.8 格的青銅大戟(長柄 + 月牙刃 + 尖),戟刃燃火 */
  add2('iFeng', { cast(G, ctx) { const a = X.aim(G, ctx), g = new THREE.Group(), m = bronze({ e: 0xff8040, glow: 0.15 }); const sh = Gm.rod(2.8, 0.06, M.wood({ c: 0x6a2a18 })); sh.rotation.x = Math.PI / 2; g.add(sh); const tip = Gm.cone(0.12, 0.6, m, 4); tip.rotation.x = Math.PI / 2; tip.position.z = 1.7; g.add(tip); const blade = Gm.crescent(0.4, 0.05, 0.06, m); blade.rotation.set(Math.PI / 2, 0, 0); blade.position.set(0.3, 0, 1.25); g.add(blade);
    /* 3.68.0:雷火豐的傷害判定固定在放招的地方、長 4.5 格,方天戟也固定在那條線上、長度不超過判定(原本跟著人走、比判定長) */
    const h0 = H(); X.pop(g, 0.8, () => { g.position.set(h0.x + Math.sin(a) * 2.0, 1.5, h0.z + Math.cos(a) * 2.0); g.rotation.y = a; }, { s: 1.4, in: 0.1 }); } });

  /* 水風井:身邊立起一口 2.4 格寬的石井(井圈 + 木架 + 轆轤),水波從井口推出 */
  add2('iJing', { zone(z) { if (!once('iJing', 1.5)) return; const life = Math.min(4, z.life || 4), g = new THREE.Group(), sm = rockM({ c: 0x8a8a80, e: 0x80d0ff, vein: 0.6 }); const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.7, 20, 1, true), M.stone({ c: 0x8a8a80, e: 0x80d0ff, side: THREE.DoubleSide })); ring.position.y = 0.35; g.add(ring); const top = Gm.ring(1.15, 0.12, sm); top.rotation.x = Math.PI / 2; top.position.y = 0.72; g.add(top);
    const w = M.wood(); [-1, 1].forEach(sd => { const p = Gm.rod(1.8, 0.07, w); p.position.set(sd * 1.05, 1.2, 0); g.add(p); }); const bar = Gm.rod(2.2, 0.08, w); bar.rotation.z = Math.PI / 2; bar.position.y = 1.95; g.add(bar); const pul = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.7, 12), M.wood({ c: 0x5a3a20 })); pul.rotation.z = Math.PI / 2; pul.position.y = 1.95; g.add(pul); const bk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.35, 12), M.wood({ c: 0x6a4a28 })); bk.position.y = 1.2; g.add(bk);
    X.pop(g, life, () => { g.position.set(z.x, 0, z.z); }, { s: 1, in: 0.3 }); } });

  /* 山天大畜:落點砸下一方 2 格的青銅大印(印鈕是一頭牛),印面朝下蓋住重力場 */
  add2('iDaxu', { zone(z) { if (!once('iDaxu', 1.5)) return; const g = new THREE.Group(), m = bronze({ e: 0xffc060, glow: 0.15 }); const base = Gm.box(1.8, 0.8, 1.8, m); base.position.y = 0.4; g.add(base); const ox = Gm.ball(0.45, m); ox.scale.set(1.4, 0.8, 0.8); ox.position.y = 1.05; g.add(ox); [-1, 1].forEach(sd => { const hn = Gm.cone(0.07, 0.4, m, 5); hn.position.set(0.55, 1.35, sd * 0.25); hn.rotation.x = sd * 0.8; g.add(hn); });
    X.pop(g, 1.4, (t) => { g.position.set(z.x, 3.5 * (1 - X.ease.in(X.seg(t, 0, 0.12))), z.z); }, { s: 1, in: 0.02 }); } });

  /* 澤風大過:旋風上方橫著一根 4 格長的大木樑,慢慢被壓彎、中間裂開 */
  add2('iDaguo', { zone(z) { if (!once('iDaguo', 1.5)) return; const life = Math.min(3, z.life || 3), g = new THREE.Group(), w = M.wood({ c: 0x6a4a28, e: 0xa0ff80 }), L = Gm.box(2.0, 0.35, 0.35, w), R = Gm.box(2.0, 0.35, 0.35, w); L.geometry.translate(-1.0, 0, 0); R.geometry.translate(1.0, 0, 0); g.add(L, R);
    X.pop(g, life, (t) => { const G = V.G, e = G && G.zones ? null : null; g.position.set(z.x, 2.6, z.z + 0.3); const bend = 0.25 * X.seg(t, 0, life * 0.8); L.rotation.z = -bend; R.rotation.z = bend; g.rotation.y = 0.2; }, { s: 1 }); } });

  /* 無極生太極‧兩儀陣:陣外圍立起八塊 1.4 格的青銅卦牌(八個方位八個卦),中央太極盤 */
  add2('iLiangyi', { zone(z) { if (!once('iLiangyi', 2)) return; const life = Math.min(6.2, z.life || 6), order = ['qian', 'xun', 'kan', 'gen', 'kun', 'zhen', 'li', 'dui'];
    order.forEach((k, i) => { const a = i / 8 * TAU, g = new THREE.Group(), pl = Gm.box(1.0, 1.3, 0.12, bronze()); pl.position.y = 0.9; g.add(pl); const t = trigram(TRI[k], 0.7, M.gold({ glow: 0.5 })); t.position.set(0, 0.95, 0.08); g.add(t); const post = Gm.rod(0.5, 0.06, bronze()); post.position.y = 0.2; g.add(post);
      X.pop(g, life, (tt) => { g.position.set(z.x + Math.sin(a) * 3.2, 0, z.z + Math.cos(a) * 3.2); g.rotation.y = a + Math.PI; }, { s: 1, d: i * 0.04 }); });
    const d = taijiDisc(1.1); X.pop(d, life, (t) => { d.position.set(z.x, 0.25, z.z); d.rotation.set(-Math.PI / 2, 0, t * 1.2); }, { s: 1 }); } });

  /* 重艮‧泰山壓頂:一座 4 格寬的石山(三層岩塊 + 山頂)從天砸下,落地時間跟著傷害 */
  add2('iTaishan', { cast(G, ctx) { const f = X.front(G, ctx, 3.2), e = X.nearest(f.x, f.z, 1, 3)[0], c = e ? { x: e.x, z: e.z } : f, p = peak(rockM({ e: 0xffd080 }), 1.4);
    X.pop(p, 1.3, (t) => { const q = X.ease.in(X.seg(t, 0, 0.52)); p.position.set(c.x, 7 * (1 - q) - 0.4 * X.seg(t, 0.52, 1.3), c.z); p.rotation.y = 0.4; }, { s: 1, in: 0.05, out: 0.35 }); } });

  /* 重巽‧風雨大作:四根 3.2 格的絹旗在身邊四角獵獵飛舞,上空一團實體烏雲 */
  add2('iFengyu', { zone(z) { if (!once('iFengyu', 2)) return; const life = Math.min(5, z.life || 5), h = H();
    X.circlePts(h.x, h.z, 2.6, 4, Math.PI / 4).forEach((p, i) => { const g = new THREE.Group(), pole = Gm.rod(3.2, 0.05, M.wood({ c: 0x4a2a18 })); pole.position.y = 1.6; g.add(pole); const fg = new THREE.PlaneGeometry(1.4, 0.9, 8, 3), flag = new THREE.Mesh(fg, M.silver({ c: 0x3a8a70, e: 0xb0fff0, metal: 0, side: THREE.DoubleSide, glow: 0.12 })); flag.position.set(0.72, 2.7, 0); g.add(flag); const P = fg.attributes.position, P0 = P.array.slice();
      X.pop(g, life, (t) => { const q = H(); g.position.set(q.x + (p.x - h.x), 0, q.z + (p.z - h.z)); g.rotation.y = t * 0.3 + i; for (let j = 0; j < P.count; j++) { const x = P0[j * 3]; P.array[j * 3 + 2] = Math.sin(x * 4 - t * 12 + i) * 0.18 * (x + 0.7); } P.needsUpdate = true; }, { s: 1 }); });
    const cloud = new THREE.Group(), cm = M.stone({ c: 0x4a5060, e: 0x80c0ff, vein: 0.3, metal: 0 }); for (let i = 0; i < 9; i++) { const b = Gm.ball(0.6 + (i % 3) * 0.2, cm), a = i / 9 * TAU; b.position.set(Math.cos(a) * 1.4, (i % 2) * 0.2, Math.sin(a) * 0.8); cloud.add(b); }
    X.pop(cloud, life, (t) => { const q = H(); cloud.position.set(q.x, 4.4, q.z - 1.2); cloud.rotation.y = t * 0.4; }, { s: 1.1, in: 0.5 }); } });
});
