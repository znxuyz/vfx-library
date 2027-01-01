/* ============================================
   秘儀地城 · 典藏加強第二輪:塔羅(04u8b)
   每張牌的「牌面主角」做成 2~4 格大的實體造型,跟首批的死神鐮刀、星光審判流星同一個量級:
   愚者的骰子、魔術師的權杖與無限符號、女祭司的雙柱與新月冠、皇后的向日葵、皇帝的權杖、教皇的交叉鑰匙……
   造型都照牌面的符號;機制(段數、時停、反彈…)用造型的動作表現,不加額外大爆光。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on || !ArcDirector.X.pop) return;
  const D = ArcDirector, X = D.X, V = ArcVfx, M = X.M, Gm = X.G, add2 = X.add2, TAU = Math.PI * 2;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const GOLD = 0xffc040, HOT = 0xfff0d0, VIO = 0x8a50ff, ROSE = 0xff70b0, MOON = 0xc8d8ff, FIRE = 0xff5a10;
  const H = () => X.hero();
  const fc = X.faceCam;
  /* 大塔羅牌:實體金框(厚邊)+ 牌面貼圖,2.2 格高,正對鏡頭翻面進場 */
  const bigCard = (sym, num, o) => {
    o = o || {}; const g = new THREE.Group(), fr = M.gold(), W = 1.35, Hh = 2.2;
    [[0, Hh / 2, W + 0.16, 0.1], [0, -Hh / 2, W + 0.16, 0.1], [-W / 2, 0, 0.1, Hh], [W / 2, 0, 0.1, Hh]].forEach(([x, y, w, h]) => { const b = Gm.box(w, h, 0.08, fr); b.position.set(x, y, 0); g.add(b); });
    const face = X.tcard ? null : null;
    const tex = new THREE.Mesh(new THREE.PlaneGeometry(W, Hh), new THREE.MeshBasicMaterial({ map: X.tex('tarot2:' + sym + num, 128, 208, (c, w, h) => { c.fillStyle = '#1a1030'; c.fillRect(0, 0, w, h); c.fillStyle = o.col || '#ffd870'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 24px serif'; c.fillText(num, w / 2, 26); c.shadowColor = o.col || '#ffd870'; c.shadowBlur = 16; c.font = 'bold 84px "Segoe UI Symbol","Noto Sans Symbols 2",serif'; c.fillText(sym, w / 2, h * 0.56); }), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    g.add(tex); g.userData.tex = tex;
    return g;
  };
  const showCard = (sym, num, life, o) => { o = o || {}; const c = bigCard(sym, num, o); X.pop(c, life, (t) => { const h = H(); c.position.set(h.x + (o.dx || 0), o.y || 2.6, h.z + (o.dz == null ? -0.6 : o.dz)); fc(c); c.rotateY(Math.PI * (1 - X.ease.out(X.seg(t, 0, 0.3)))); c.userData.tex.material.opacity = 1 - X.seg(t, life - 0.3, life); }, { s: o.s || 1 }); return c; };

  /* 0 愚者:一顆 1.6 格的大骰子在頭上翻滾,最後停在 1 或 6 點 */
  const pipTex = (n) => X.tex('pip' + n, 64, 64, (c, w) => { c.fillStyle = '#fff6e0'; c.fillRect(0, 0, w, w); c.fillStyle = '#b02040'; const P = { 1: [[.5, .5]], 2: [[.25, .25], [.75, .75]], 3: [[.25, .25], [.5, .5], [.75, .75]], 4: [[.25, .25], [.75, .25], [.25, .75], [.75, .75]], 5: [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], 6: [[.25, .22], [.75, .22], [.25, .5], [.75, .5], [.25, .78], [.75, .78]] }[n]; P.forEach(([x, y]) => { c.beginPath(); c.arc(x * w, y * w, w * 0.09, 0, TAU); c.fill(); }); c.strokeStyle = '#d0a040'; c.lineWidth = 4; c.strokeRect(2, 2, w - 4, w - 4); });
  const die = () => { const mats = [1, 6, 2, 5, 3, 4].map(n => new THREE.MeshBasicMaterial({ map: pipTex(n), transparent: true })); return new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mats); };
  const dieFade = (d, a) => d.material.forEach(m => { m.opacity = a; });
  add2('fool', { cast() { const d = die(), life = 1.4, land = Math.random() < 0.5 ? 0 : Math.PI; d.material.forEach(m => { m.opacity = 0.95; });
    X.put(d, life, (k, t) => { const h = H(), q = X.seg(t, 0, 0.8); d.position.set(h.x + 0.2, 2.4 + Math.sin(q * Math.PI) * 0.8, h.z - 1.2); d.rotation.set(land + (1 - X.ease.out(q)) * 14, (1 - X.ease.out(q)) * 9, 0); d.scale.setScalar(1.5 * X.ease.back(X.seg(t, 0, 0.2))); dieFade(d, 0.95 * (1 - X.seg(t, life - 0.3, life))); });
    const staff = new THREE.Group(), w = M.wood(); const r = Gm.rod(2.6, 0.06, w); r.position.y = 1.3; staff.add(r); const bag = Gm.ball(0.32, M.red({ c: 0xc04030 })); bag.position.set(0.3, 2.55, 0); staff.add(bag);
    X.pop(staff, life, (t) => { const h = H(); staff.position.set(h.x - 0.7, 0, h.z + 0.1); staff.rotation.z = -0.35; }, { s: 1 }); } });

  /* I 魔術師:高舉 2.6 格的權杖,頭頂一個實體金色無限符號(兩個環)轉動 */
  add2('magician', { cast() { const life = 1.5, g = new THREE.Group(), gm = M.gold(); [-1, 1].forEach(sd => { const r = Gm.ring(0.55, 0.09, gm); r.position.x = sd * 0.55; g.add(r); });
    X.pop(g, life, (t) => { const h = H(); g.position.set(h.x, 3.2, h.z - 0.6); fc(g); g.rotateZ(Math.sin(t * 3) * 0.2); }, { s: 1.4 });
    const wand = new THREE.Group(), w = M.silver({ e: 0xffe0a0 }); const r = Gm.rod(2.4, 0.07, w); r.position.y = 1.2; wand.add(r); const tip = Gm.ball(0.2, M.gold({ glow: 0.6 })); tip.position.y = 2.45; wand.add(tip);
    X.pop(wand, life, (t) => { const h = H(); wand.position.set(h.x + 0.6, 0, h.z); wand.rotation.z = 0.1 * Math.sin(t * 4); }, { s: 1 }); } });

  /* II 女祭司:兩根 2.8 格的柱子(黑 B、白 J)立在兩側,頭頂一頂銀新月冠 */
  add2('priestess', { cast() { const life = 1.8, h = H();
    [[-1, 0x2a2430, 'B'], [1, 0xe8e2d6, 'J']].forEach(([sd, c, ch]) => { const p = new THREE.Group(), m = M.stone({ c, e: 0xd0c0ff, vein: 0.4 }); const col = Gm.rod(2.6, 0.26, m); col.position.y = 1.3; p.add(col); const cap = Gm.box(0.75, 0.22, 0.75, m); cap.position.y = 2.7; p.add(cap); const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), X.glyphMat(ch, { c: 0x6040a0, e: 0xf0e8ff, I: 1.6 })); gl.position.set(0, 1.8, 0.27); p.add(gl);
      X.pop(p, life, () => { p.position.set(h.x + sd * 1.6, 0, h.z - 0.3); }, { in: 0.3 }); });
    const cr = Gm.crescent(0.8, 0.1, 0.16, M.silver()); X.pop(cr, life, (t) => { const q = H(); cr.position.set(q.x, 2.8, q.z - 0.3); fc(cr); cr.rotateZ(Math.PI / 2); }, { s: 1.1, d: 0.1 }); } });

  /* III 皇后:種下一朵 2.4 格寬的向日葵(實體花瓣 + 花盤),跟著陷阱長出來 */
  const sunflower = (life, x, z) => { const g = new THREE.Group(), pet = M.gold({ c: 0xf0b020, e: 0xffe070, metal: 0.1, glow: 0.3 }), core = M.wood({ c: 0x5a3010, e: 0xffa040, vein: 1.2 }), stem = M.jade({ c: 0x4a9a30 });
    const s = Gm.rod(1.6, 0.07, stem); s.position.y = 0.8; g.add(s); const head = new THREE.Group(); head.position.y = 1.7; g.add(head);
    head.add(Gm.disc(0.45, 0.14, core)); for (let i = 0; i < 16; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 6), pet); p.scale.set(0.5, 1.5, 0.25); const a = i / 16 * TAU; p.position.set(Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0); p.rotation.z = a - Math.PI / 2; head.add(p); }
    [-1, 1].forEach(sd => { const l = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 6), stem); l.scale.set(1.2, 0.3, 0.5); l.position.set(sd * 0.35, 0.7, 0); l.rotation.z = sd * 0.5; g.add(l); });
    X.pop(g, life, (t) => { g.position.set(x, 0, z); head.quaternion.copy((V.G && V.G.camera) ? V.G.camera.quaternion : head.quaternion); head.rotateZ(t * 0.6); }, { s: 1.4, in: 0.45 }); };
  add2('empress', { spike(x, z) { const s = D.state('aug2:empress'); if (s.t != null && X.now - s.t < 0.5) return; s.t = X.now; sunflower(3, x, z); } });

  /* IV 皇帝:一根 3 格長的金權杖(頂端十字寶球)跟著皇帝一起砸到落點 */
  const scepter = () => { const g = new THREE.Group(), gm = M.gold(); const r = Gm.rod(2.6, 0.09, gm); r.position.y = 1.3; g.add(r); const orb = Gm.ball(0.36, M.red({ c: 0xa02030 })); orb.position.y = 2.85; g.add(orb); const band = Gm.ring(0.37, 0.05, gm); band.rotation.x = Math.PI / 2; band.position.y = 2.85; g.add(band); const cr1 = Gm.box(0.1, 0.5, 0.1, gm), cr2 = Gm.box(0.35, 0.1, 0.1, gm); cr1.position.y = 3.4; cr2.position.y = 3.45; g.add(cr1, cr2); return g; };
  add2('emperor', { cast(G, ctx) { const f = X.front(G, ctx, 2.4), sc = scepter(), life = 1.0;
    X.pop(sc, life, (t) => { const q = X.ease.in(X.seg(t, 0.05, 0.3)); sc.position.set(f.x, 3.5 * (1 - q), f.z); sc.rotation.set(-1.2 * (1 - q), f.a, 0, 'YXZ'); }, { s: 1.1 }); } });

  /* V 教皇:兩把 2.4 格的交叉金銀鑰匙從天而降,插在目標頭上 */
  const key = (m) => { const g = new THREE.Group(); const bow = Gm.ring(0.32, 0.07, m); bow.position.y = 2.1; g.add(bow); const sh = Gm.rod(1.8, 0.07, m); sh.position.y = 0.95; g.add(sh); [0.15, 0.4].forEach(y => { const b = Gm.box(0.32, 0.12, 0.06, m); b.position.set(0.16, y, 0); g.add(b); }); return g; };
  add2('hierophant', { zone(z) { const life = Math.min(1.6, z.life || 1.5), g = new THREE.Group(), k1 = key(M.gold()), k2 = key(M.silver()); k1.rotation.z = 0.5; k2.rotation.z = -0.5; g.add(k1, k2);
    X.pop(g, life, (t) => { const e = X.nearest(z.x, z.z, 1, 1.5)[0], q = X.ease.out(X.seg(t, 0, 0.25)); g.position.set(e ? e.x : z.x, 1.6 + 3 * (1 - q), (e ? e.z : z.z) + 0.4); fc(g); }, { s: 1.6 }); } });

  /* VI 戀人:飛出的愛心換成 1.2 格的實體紅心 + 一對小翅膀 */
  add2('lovers', { bullet(b) { if ((b.r || 0.3) < 0.25) return; const f = X.ofB(b, 1.2), g = new THREE.Group(), ht = Gm.heart(0.85, 0.4, M.red()); g.add(ht); const w = X.wings({ span: 3.0, c: 0xffa0c0, e: 0xffffff, I: 0.9, n: 7 }); w.position.z = -0.2; g.add(w);
    X.put(g, 1.6, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } g.position.copy(p); fc(g); w.flap(Math.sin(t * 14) * 0.5, 0); g.scale.setScalar(1 + 0.08 * Math.sin(t * 12)); }); } });

  /* VII 戰車:實體戰車(青銅車廂 + 雙輪)放大 2 倍,跟著衝刺 */
  add2('chariot', { cast(G, ctx) { const a = X.aim(G, ctx), c = Gm.chariot(M.gold({ c: 0x9a7030 }), M.silver()), life = 0.75;
    X.pop(c, life, (t) => { const p = H(); c.position.set(p.x, 0, p.z); c.rotation.y = a; c.userData.wheels.forEach(w => { w.rotation.x = -t * 20; }); }, { s: 1.9, in: 0.1, out: 0.2 }); } });

  /* VIII 正義:一把 3.6 格的直立長劍浮在面前,劍柄掛著天秤,揮下時光束出發 */
  const sword = (len, mb, mh) => { const g = new THREE.Group(), b = Gm.blade(len, 0.32, mb); b.position.y = 0.3; g.add(b); const gd = Gm.box(1.0, 0.12, 0.14, mh); gd.position.y = 0.28; g.add(gd); const gr = Gm.rod(0.6, 0.06, mh); gr.position.y = -0.05; g.add(gr); const pm = Gm.ball(0.11, mh); pm.position.y = -0.4; g.add(pm); return g; };
  add2('justice', { cast(G, ctx) { const f = X.front(G, ctx, 1.2), sw = sword(3.2, M.silver(), M.gold()), life = 1.0;
    X.pop(sw, life, (t) => { const q = X.ease.inOut(X.seg(t, 0.1, 0.3)); sw.position.set(f.x, 0.6 + 1.2 * (1 - q), f.z); sw.rotation.set(Math.PI / 2 * q, f.a, 0, 'YXZ'); /* 劍立起來後往前劈倒,劍尖朝施法方向(以前正負號寫反,往背後倒) */ }, { s: 1 }); } });

  /* IX 隱士:手提一盞 1.2 格的六角燈籠(燈裡一顆六芒星),隱身期間燈還亮著 */
  add2('hermit', { cast() { const life = 2.1, g = new THREE.Group(), gm = M.gold({ c: 0x8a6a30 }); const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.7, 6, 1, true), M.glass({ c: 0xffe0a0, e: 0xfff0c0 })); cage.position.y = 0; g.add(cage); [0.38, -0.38].forEach(y => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 6), gm); r.position.y = y; g.add(r); }); const st = Gm.star(6, 0.22, 0.1, 0.06, M.gold({ glow: 1.1, e: 0xfff8d0 })); g.add(st); const hk = Gm.ring(0.12, 0.03, gm); hk.position.y = 0.55; g.add(hk);
    X.pop(g, life, (t) => { const h = H(); g.position.set(h.x + 0.7, 1.3 + 0.05 * Math.sin(t * 3), h.z - 0.2); st.rotation.y = t * 2; g.rotation.z = 0.12 * Math.sin(t * 2.2); }, { s: 2.2 }); } });

  /* X 命運之輪:3 格大的命運輪(實體輪框、八輻、TARO 四字)正對鏡頭轉,停下時指向較高的那次 */
  const fortuneWheel = (r) => { const g = new THREE.Group(), gm = M.gold(), dk = M.dark({ c: 0x3a2060 }); g.add(Gm.ring(r, r * 0.07, gm)); g.add(Gm.ring(r * 0.7, r * 0.04, gm)); g.add(Gm.disc(r * 0.98, 0.04, dk)); for (let i = 0; i < 8; i++) { const s = Gm.box(r * 0.05, r * 1.9, 0.06, gm); s.rotation.z = i * Math.PI / 8; g.add(s); }
    'TARO'.split('').forEach((ch, i) => { const a = i / 4 * TAU, p = new THREE.Mesh(new THREE.PlaneGeometry(r * 0.32, r * 0.32), X.glyphMat(ch, { c: 0x8a5a10, e: 0xfff0c0, I: 1.6 })); p.position.set(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, 0.05); g.add(p); }); const hub = Gm.disc(r * 0.18, 0.12, gm); g.add(hub); return g; };
  add2('wheel', { cast() { const life = 1.6, w = fortuneWheel(1.4); X.pop(w, life, (t) => { const h = H(); w.position.set(h.x, 2.4, h.z - 0.8); fc(w); w.rotateZ(-(1 - Math.pow(1 - X.seg(t, 0, 1.1), 3)) * 14); }, { s: 1 }); } });

  /* XI 力量:一顆 2.4 格的金獅頭(鬃毛一圈尖錐 + 臉),咆哮時鬃毛張開 */
  add2('strength', { cast() { const life = 1.6, g = new THREE.Group(), gm = M.gold({ c: 0xd09030 }), mane = M.gold({ c: 0xa05a10, e: 0xffa040 }); const face = Gm.ball(0.55, gm); face.scale.set(1, 1.05, 0.8); g.add(face);
    const spikes = []; for (let i = 0; i < 18; i++) { const c = Gm.cone(0.2, 0.75, mane, 6), a = i / 18 * TAU; c.position.set(Math.cos(a) * 0.75, Math.sin(a) * 0.75, -0.15); c.rotation.z = a - Math.PI / 2; g.add(c); spikes.push(c); }
    const sn = Gm.ball(0.2, gm); sn.position.set(0, -0.15, 0.42); g.add(sn); [-1, 1].forEach(sd => { const e = Gm.ball(0.08, M.dark({ e: 0xffa040, glow: 0.8 })); e.position.set(sd * 0.22, 0.15, 0.42); g.add(e); });
    X.pop(g, life, (t) => { const h = H(); g.position.set(h.x, 2.5, h.z - 0.9); fc(g); const roar = 1 + 0.3 * X.ease.out(X.seg(t, 0.15, 0.35)) * (1 - X.seg(t, 0.8, 1.2)); spikes.forEach(s => { s.scale.set(1, roar, 1); }); }, { s: 1.5 }); } });

  /* XII 倒吊人:身後立起 3 格高的 T 字木架,掛著倒吊的光環 */
  add2('hanged', { cast() { const life = 1.7, h = H(), g = new THREE.Group(), w = M.wood({ c: 0x5a3a20, e: 0xc0a0ff }); const p = Gm.rod(3, 0.12, w); p.position.y = 1.5; g.add(p); const bar = Gm.box(1.8, 0.2, 0.2, w); bar.position.y = 2.95; g.add(bar); const halo = Gm.ring(0.4, 0.05, M.gold({ glow: 0.6 })); halo.position.set(0, 1.4, 0.3); g.add(halo);
    X.pop(g, life, (t) => { g.position.set(h.x, 0, h.z - 0.5); halo.rotation.y = t * 2; }, { in: 0.3, s: 1.75 }); } });

  /* XIV 節制:左右兩只 1.3 格的金、銀聖杯,中間一道水流從一杯倒進另一杯 */
  add2('temperance', { cast() { const life = 1.5, gc = Gm.cup(0.42, 0.7, M.gold({ side: THREE.DoubleSide })), sc = Gm.cup(0.42, 0.7, M.silver({ side: THREE.DoubleSide }));
    X.pop(gc, life, (t) => { const h = H(); gc.position.set(h.x - 1.1, 2.4, h.z - 0.5); gc.rotation.set(0, 0, -0.9 * X.ease.inOut(X.seg(t, 0.1, 0.4))); }, { s: 1.4 });
    X.pop(sc, life, () => { const h = H(); sc.position.set(h.x + 1.1, 1.5, h.z - 0.5); }, { s: 1.4 });
    X.later(0.35, () => X.sweep((t) => { if (t > 1) return null; const h = H(), pts = []; for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push(V3(h.x - 0.6 + 1.6 * k, 2.6 + Math.sin(k * Math.PI) * 0.6 - k * 1.2, h.z - 0.5)); } return [pts[0], pts[10]]; }, { c: 0x60c0ff, core: 0xe0f8ff, I: 1.2, dur: 0.6, life: 1.0, cw: 6, fill: 0.6 })); } });

  /* XV 惡魔:頭頂一對 3.4 格寬的黑色巨角,角尖燃紫火,鎖鏈從角根垂下 */
  add2('devil', { zone(z) { const life = Math.min(4, z.life || 4), g = new THREE.Group(), dk = M.dark({ c: 0x2a1020, e: 0xff4080 });
    [-1, 1].forEach(sd => { const horn = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.16, 8, 20, Math.PI * 0.75), dk); horn.position.set(sd * 0.75, 0, 0); horn.rotation.set(0, sd > 0 ? Math.PI : 0, 0.2); g.add(horn); const tip = Gm.ball(0.12, M.red({ c: 0x8030ff, e: 0xff80ff, glow: 1 })); tip.position.set(sd * 0.85 + sd * -0.05, 0.92, 0); g.add(tip); });
    const pent = Gm.ring(0.5, 0.05, M.red({ c: 0x801030 })); pent.position.y = -0.4; g.add(pent);
    X.pop(g, life, (t) => { const h = H(); g.position.set(h.x, 2.8, h.z - 0.4); fc(g); }, { s: 1.5 }); } });

  /* XVI 塔:一座 4 格高的石塔從地面升起,雷落時塔頂王冠被劈飛、塔身裂開 */
  add2('tower', { cast() { const life = 1.6, h = H(), g = new THREE.Group(), sm = M.stone({ c: 0x7a7068, e: 0xfff0a0, vein: 1.6 }); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 3.4, 12), sm); body.position.y = 1.7; g.add(body);
    for (let i = 0; i < 8; i++) { const b = Gm.box(0.22, 0.3, 0.22, sm), a = i / 8 * TAU; b.position.set(Math.cos(a) * 0.55, 3.5, Math.sin(a) * 0.55); g.add(b); }
    const crown = new THREE.Group(), gm = M.gold(); crown.add(Gm.ring(0.45, 0.06, gm)); for (let i = 0; i < 5; i++) { const c = Gm.cone(0.08, 0.35, gm, 4), a = i / 5 * TAU; c.position.set(Math.cos(a) * 0.45, 0.18, Math.sin(a) * 0.45); crown.add(c); } crown.children[0].rotation.x = Math.PI / 2; crown.position.y = 3.8; g.add(crown);
    X.pop(g, life, (t) => { g.position.set(h.x - 1.8, -3.6 * (1 - X.ease.out(X.seg(t, 0, 0.3))), h.z - 1); const hit = X.seg(t, 0.35, 0.9); crown.position.set(1.2 * hit, 3.8 + 2.5 * hit - 3 * hit * hit, 0); crown.rotation.z = hit * 5; }, { in: 0, out: 0.35 }); } });

  /* XVII 星星:目標上空一顆 2 格的八芒星水晶,流星改成帶岩殼的實體隕石 */
  add2('star', { cast(G, ctx) { const f = X.front(G, ctx, 3.2), life = 1.3, st = Gm.star(8, 0.9, 0.38, 0.2, M.ice({ c: 0xa0c8ff, e: 0xffffff, a: 0.92 }));
    X.pop(st, life, (t) => { st.position.set(f.x, 2.3, f.z + 1.0); fc(st); st.rotateZ(t * 1.5); }, { s: 1.6 });
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), M.stone({ c: 0x6a5a50, e: 0x80c0ff, vein: 2 })); X.pop(rock, 0.45, (t) => { const q = Math.min(1, t / 0.32); rock.position.set(f.x + 2.5 * (1 - q), 0.4 + 6 * (1 - q), f.z - 2 * (1 - q)); rock.rotation.set(t * 8, t * 6, 0); }, { in: 0.05, out: 0.12, d: 0.0 }); } });

  /* XVIII 月亮:頭頂一彎 3 格寬的銀色新月(帶側臉),月光霧從月下垂落 */
  add2('moon', { cast() { const life = 2.2, cr = Gm.crescent(1.3, 0.1, 0.22, M.silver({ c: 0xe0e8ff, glow: 0.45 })); X.pop(cr, life, (t) => { const h = H(); cr.position.set(h.x + 0.3, 3.2, h.z - 1); fc(cr); cr.rotateZ(0.3 + Math.sin(t) * 0.05); }, { s: 1.2, in: 0.4 }); } });

  /* XIX 太陽:身後一輪 3 格寬的實體金色日輪(盤面 + 一圈三角光芒),光束從日輪中心射出 */
  const sunDisc = (r) => { const g = new THREE.Group(), gm = M.gold({ c: 0xf0a020, e: 0xffe080, glow: 0.35 }); g.add(Gm.disc(r, 0.18, gm)); for (let i = 0; i < 16; i++) { const c = Gm.cone(r * 0.14, r * (i % 2 ? 0.5 : 0.8), gm, 4), a = i / 16 * TAU; c.position.set(Math.cos(a) * r * (i % 2 ? 1.2 : 1.35), Math.sin(a) * r * (i % 2 ? 1.2 : 1.35), 0); c.rotation.z = a - Math.PI / 2; g.add(c); } const f = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.2, r * 1.2), X.glyphMat('☉', { c: 0x8a4a00, e: 0xfff0c0, I: 1.4 })); f.position.z = 0.1; g.add(f); return g; };
  add2('sun', { zone(z) { const life = Math.min(2.7, z.life || 2.5), s = sunDisc(1.0); X.pop(s, life, (t) => { const h = H(); s.position.set(h.x, 3.0, h.z - 0.5); fc(s); s.rotateZ(t * 0.8); }, { s: 1.1 }); } });

  /* XX 審判:天上伸下一支 3 格長的金號角,吹響時號口的十字旗展開 */
  add2('judgement', { zap(x1, y1, z1, x2, y2, z2) { const s = D.state('aug2:judge'); if (s.t != null && X.now - s.t < 0.6) return; s.t = X.now; const g = new THREE.Group(), gm = M.gold(); const tube = Gm.rod(2.2, 0.08, gm); tube.rotation.z = Math.PI / 2; g.add(tube); /* 0.86:號角口改成喇叭形外擴(曲線越到口越開,口緣捲邊),原本的直圓錐看起來像箭頭 */
    const bp = []; for (let i = 0; i <= 14; i++) { const k = i / 14; bp.push(new THREE.Vector2(0.08 + 0.5 * Math.pow(k, 3.2), k * 0.95)); } bp.push(new THREE.Vector2(0.62, 0.97), new THREE.Vector2(0.6, 1.0));
    const bell = new THREE.Mesh(new THREE.LatheGeometry(bp, 28), M.gold({ side: THREE.DoubleSide })); bell.rotation.z = -Math.PI / 2; bell.position.x = 1.05; g.add(bell);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 8, 24), gm); coil.position.x = -0.3; coil.rotation.y = Math.PI / 2; g.add(coil); const mp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), gm); mp.position.x = -1.15; g.add(mp);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.7), X.glyphMat('✚', { c: 0xa02020, e: 0xffe0e0, I: 1.5 })); flag.position.set(0.3, -0.5, 0); g.add(flag);
    const sd = x2 >= X.hero().x - 0.3 ? 1 : -1;   /* 號角從主角那一側吹向目標 */ X.pop(g, 1.1, (t) => { g.position.set(x2 - 1.3 * sd, 2.6, z2 + 0.8); g.rotation.set(0, sd > 0 ? 0 : Math.PI, -0.55 + 0.05 * Math.sin(t * 30)); }, { s: 1.2 }); } });

  /* XXI 世界:時停時,身邊立起 3.6 格大的月桂花環(實體葉片圍成橢圓),整圈慢慢轉 */
  add2('world', { cast() { const life = 1.7, g = new THREE.Group(), lf = M.jade({ c: 0x5aa040, e: 0xe0ffb0 }), rb = M.red({ c: 0xc02040 });
    for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), lf); l.scale.set(0.5, 1.4, 0.3); l.position.set(Math.cos(a) * 1.25, Math.sin(a) * 1.7, 0); l.rotation.z = a + (i % 2 ? 0.5 : -0.5); g.add(l); }
    [-1, 1].forEach(sd => { const r = Gm.box(0.3, 0.6, 0.06, rb); r.position.set(sd * 0.2, -1.8, 0.05); r.rotation.z = sd * 0.4; g.add(r); });
    X.pop(g, life, (t) => { const h = H(); g.position.set(h.x, 2.2, h.z - 0.4); fc(g); g.rotateZ(t * 0.3); }, { s: 1.15 }); } });

  /* 帝國權杖:皇帝權杖(放大版)砸地,三顆元素寶珠從權杖頭彈出 */
  add2('tScepter', { cast(G, ctx) { const h = H(), sc = scepter(); X.pop(sc, 1.1, (t) => { const q = X.ease.in(X.seg(t, 0, 0.12)); sc.position.set(h.x, 3 * (1 - q) + 0.2 * X.seg(t, 0.12, 0.3), h.z - 0.6); }, { s: 1.4 });
    [0xff5020, 0x60c0ff, 0xffe040].forEach((c, i) => { const b = Gm.ball(0.28, M.gold({ c, e: 0xffffff, glow: 0.5 })), a = i / 3 * TAU; X.pop(b, 0.9, (t) => { const k = X.ease.out(X.seg(t, 0, 0.6)); b.position.set(h.x + Math.sin(a) * 2.4 * k, 3.2 + Math.sin(k * Math.PI) * 0.8 - 2.6 * k, h.z - 0.6 + Math.cos(a) * 2.4 * k); }, { s: 1, d: 0.15 }); }); } });

  /* 皇家溫室:罩住英雄的 2.6 格玻璃溫室穹頂(金肋 + 玻璃),裡面向日葵長出 */
  add2('tGarden', { cast() { const life = 2.2, h = H(), g = new THREE.Group(), gm = M.gold({ c: 0xa08040 }); g.add(new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 12, 0, TAU, 0, Math.PI / 2), M.glass({ c: 0xa0e0c0, e: 0xe8fff0, a: 0.3 })));
    for (let i = 0; i < 8; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.05, 6, 24, Math.PI), gm); r.rotation.y = i / 8 * Math.PI; g.add(r); } const base = Gm.ring(2.4, 0.08, gm); base.rotation.x = Math.PI / 2; g.add(base);
    X.pop(g, life, () => { g.position.set(h.x, 0, h.z); }, { in: 0.35 }); sunflower(life, h.x + 1.2, h.z - 0.4); } });

  /* 愚者創世物語:一朵 2.2 格的白玫瑰在頭上綻放(實體花瓣層層打開),骰子固定在六點 */
  add2('tGenesis', { cast() { const life = 2, g = new THREE.Group(), pm = M.red({ c: 0xf8eef0, e: 0xff9ac0, metal: 0.05, glow: 0.12, rimK: 2.4, side: THREE.DoubleSide }), pts = [];
    [[5, 0.35, 0.3], [7, 0.6, 0.6], [9, 0.85, 0.95]].forEach(([n, r, open], j) => { for (let i = 0; i < n; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 6, 0, TAU, 0, Math.PI / 2), pm); p.scale.set(1, 1.3, 0.5); const a = i / n * TAU + j; p.userData = { a, r, open }; g.add(p); pts.push(p); } });
    X.pop(g, life, (t) => { const h = H(); g.position.set(h.x, 2.4, h.z - 0.4); fc(g); const k = X.ease.out(X.seg(t, 0, 0.8)); pts.forEach(p => { const u = p.userData; p.position.set(Math.cos(u.a) * u.r * k, Math.sin(u.a) * u.r * k, 0.1 - u.r * 0.2); p.rotation.set(0, 0, u.a - Math.PI / 2); p.rotateX(-u.open * k * 1.2); }); }, { s: 1.9 });
    const d = die(); X.put(d, life, (k, t) => { const h = H(); d.position.set(h.x + 1.5, 1.6, h.z - 0.2); d.rotation.set(Math.PI, t * 2, 0); d.scale.setScalar(0.9 * X.ease.back(X.seg(t, 0, 0.2))); dieFade(d, 0.95 * (1 - X.seg(t, life - 0.3, life))); }); } });

  /* 天真的啟示:瞬移的終點立起一道 3.2 格高的金色拱門,英雄從門裡走出來 */
  add2('tRevelation', { cast(G, ctx) { const f = X.front(G, ctx, 4), g = new THREE.Group(), gm = M.gold(); [-1, 1].forEach(sd => { const p = Gm.rod(2.4, 0.12, gm); p.position.set(sd * 0.9, 1.2, 0); g.add(p); }); const arc = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.12, 8, 24, Math.PI), gm); arc.position.y = 2.4; g.add(arc);
    const veil = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 3.2), X.energy({ c: 0xffe0a0, e: 0xffffff, I: 0.8, rim: 0.4, core: 0.8, flow: 3 })); veil.position.y = 1.6; g.add(veil);
    X.pop(g, 1.0, () => { g.position.set(f.x, 0, f.z); g.rotation.y = f.a; }, { s: 1.2 }); } });

  /* 三位一體‧聖王加冕:2.4 格的金王冠(冠圈 + 八根冠尖 + 紅寶石)從天降下戴到頭上 */
  const crown = (r) => { const g = new THREE.Group(), gm = M.gold(); const band = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.35, 28, 1, true), M.gold({ side: THREE.DoubleSide })); g.add(band); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = Gm.cone(r * 0.12, r * 0.6, gm, 5); c.position.set(Math.cos(a) * r, r * 0.45, Math.sin(a) * r); g.add(c); const gem = Gm.ball(r * 0.08, M.red({ glow: 0.8 })); gem.position.set(Math.cos(a) * r * 1.02, 0, Math.sin(a) * r * 1.02); g.add(gem); } return g; };
  add2('tCrown', { cast() { const c = crown(1.4); c.traverse(q => { if (q.material && q.material.uniforms && q.material.uniforms.uC && !q.geometry.type.startsWith('Sphere')) { q.material = M.gold({ c: 0xa86010, e: 0xff9030, glow: 0.05, rimK: 2.4, side: THREE.DoubleSide }); } }); X.pop(c, 2.0, (t) => { const h = H(), q = X.ease.out(X.seg(t, 0, 0.5)); c.position.set(h.x, 3.4 + 3 * (1 - q), h.z - 1.0); c.rotation.set(0.5, t * 0.8, 0); }, { s: 1.2 }); } });

  /* 鋼鐵戰車:鐵甲戰車(鐵板車廂、車輪外加刀輪)放大 2.3 倍衝過整排 */
  add2('tIron', { cast(G, ctx) { const a = X.aim(G, ctx), c = Gm.chariot(M.silver({ c: 0x707888, e: 0xff9040 }), M.silver({ c: 0x8a8a98 })); c.userData.wheels.forEach(w => { for (let i = 0; i < 6; i++) { const b = Gm.cone(0.08, 0.5, M.silver(), 4), an = i / 6 * TAU; b.position.set(Math.cos(an) * 0.72, Math.sin(an) * 0.72, 0); b.rotation.z = an - Math.PI / 2; w.add(b); } });
    X.pop(c, 0.8, (t) => { const p = H(); c.position.set(p.x, 0, p.z); c.rotation.y = a; c.userData.wheels.forEach(w => { w.rotation.x = -t * 24; }); }, { s: 2.3, in: 0.08, out: 0.2 }); } });

  /* 隱密之輪:隱士燈籠 + 一圈半透明的命運輪在身後,隱身時輪子淡成影子 */
  add2('tHidden', { cast() { const life = 2.1, w = fortuneWheel(1.3); X.pop(w, life, (t) => { const h = H(); w.position.set(h.x, 2.2, h.z - 0.6); fc(w); w.rotateZ(t * 1.2); }, { s: 1 }); } });

  /* 愛的誓約:兩只 2 格大的金戒指交扣在前方扇形上空,揮出時兩環合上 */
  add2('tVow', { slash() { const s = D.state('aug2:vow'); if (s.t != null && X.now - s.t < 0.4) return; s.t = X.now; const h = H(), g = new THREE.Group(), gm = M.gold(); const r1 = Gm.ring(0.7, 0.1, gm), r2 = Gm.ring(0.7, 0.1, M.silver()); g.add(r1, r2); const gem = Gm.heart(0.22, 0.12, M.red()); gem.position.y = 0.75; r1.add(gem);
    X.pop(g, 1.1, (t) => { const k = X.ease.out(X.seg(t, 0, 0.3)); g.position.set(h.x + Math.sin(h.a) * 1.6, 2.4, h.z + Math.cos(h.a) * 1.6); fc(g); r1.position.x = -0.9 + 0.45 * k; r2.position.x = 0.9 - 0.45 * k; r2.rotation.y = Math.PI / 2 * k; }, { s: 1.3 }); } });

  /* 命運逆轉‧王者之輪:命運輪倒轉 + 頂上一頂王冠 */
  add2('tReverse', { cast() { const life = 2.2, w = fortuneWheel(1.6), c = crown(0.55); X.pop(w, life, (t) => { const h = H(); w.position.set(h.x, 2.4, h.z - 0.8); fc(w); w.rotateZ(t * 6 * (1 - X.seg(t, 0.6, 1.4))); }, { s: 1 });
    X.pop(c, life, (t) => { const h = H(); c.position.set(h.x, 4.5, h.z - 1.4); c.rotation.set(0.4, t, 0); }, { s: 1.2, d: 0.15 }); } });

  /* 審判日的因果報應:頭頂一座 4.5 格寬的審判天平(金橫樑、兩條鏈、兩只秤盤),蓄力時傾斜、落下審判時擺平 */
  add2('tKarma', { cast() { const life = 1.8, g = new THREE.Group(), gm = M.gold(); const post = Gm.rod(1.2, 0.1, gm); post.position.y = 0.6; g.add(post); const beam = new THREE.Group(); beam.position.y = 1.2; g.add(beam); const bar = Gm.box(4.2, 0.14, 0.14, gm); beam.add(bar);
    const pans = [-1, 1].map(sd => { const pg = new THREE.Group(); pg.position.x = sd * 2; beam.add(pg); [-0.35, 0.35].forEach(x => { const ch = Gm.rod(1.1, 0.025, gm); ch.position.set(x, -0.55, 0); ch.rotation.z = -x * 0.6; pg.add(ch); }); const pan = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 8, 0, TAU, Math.PI / 2, Math.PI / 2), M.gold({ side: THREE.DoubleSide })); pan.position.y = -1.0; pg.add(pan); return pg; });
    X.pop(g, life, (t) => { const h = H(); g.position.set(h.x, 2.4, h.z - 1); const tilt = 0.35 * (1 - X.ease.back(X.seg(t, 0.45, 0.75))) * Math.min(1, t / 0.2); beam.rotation.z = tilt; pans.forEach(p => { p.rotation.z = -tilt; }); }, { s: 1 }); } });

  /* 靈魂死神:飛出去的鐮刀換成 2.2 格的實體黑鐵鐮刀(長柄 + 彎刃)迴旋 */
  const scy = () => { const g = new THREE.Group(), b = Gm.scythe(1.0, M.silver({ c: 0xb0b0c8, e: 0xd0a0ff, glow: 0.3 })); b.position.set(0, 1.0, -0.03); g.add(b); const sh = Gm.rod(2.2, 0.05, M.wood({ c: 0x3a2420, e: 0xc080ff })); sh.position.y = 0; g.add(sh); return g; };
  add2('tReaper', { bullet(b) { const f = X.ofB(b, 1.2), s = scy(); X.put(s, 2.2, (k, t) => { const p = f(); if (!p) { s.visible = false; return; } s.position.copy(p); s.position.y = 1.6; fc(s); s.rotateZ(-t * 14); s.scale.setScalar(2.3); }); } });

  /* 節制天平之塔:天平 + 塔:一座 3 格石塔頂上架著小天平,雷從天平中央劈下 */
  add2('tBalance', { cast() { const life = 1.5, h = H(), g = new THREE.Group(), sm = M.stone({ c: 0x8a8078, e: 0xfff0a0 }); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 2.6, 10), sm); body.position.y = 1.3; g.add(body);
    const gm = M.gold(); const bar = Gm.box(2.2, 0.1, 0.1, gm); bar.position.y = 2.9; g.add(bar); [-1, 1].forEach(sd => { const pan = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 6, 0, TAU, Math.PI / 2, Math.PI / 2), M.gold({ side: THREE.DoubleSide })); pan.position.set(sd * 1.05, 2.5, 0); g.add(pan); });
    X.pop(g, life, (t) => { g.position.set(h.x + 1.8, -3 * (1 - X.ease.out(X.seg(t, 0, 0.3))), h.z - 0.8); }, { in: 0 }); } });

  /* 倒懸之鐮:身後 3 格高的絞架(雙柱 + 橫樑),環掃時兩把鐮刀在頭上交叉成十字旋轉 */
  add2('tGallows', { cast() { const life = 1.8, h = H(), g = new THREE.Group(), w = M.wood({ c: 0x4a2a1a, e: 0xc070ff });
    [-1, 1].forEach(sd => { const p = Gm.rod(3, 0.12, w); p.position.set(sd * 1.0, 1.5, 0); g.add(p); }); const bar = Gm.box(2.4, 0.2, 0.2, w); bar.position.y = 3; g.add(bar);
    X.pop(g, life, () => { g.position.set(h.x, 0, h.z - 0.8); }, { in: 0.3 });
    const x2 = new THREE.Group(), s1 = scy(), s2 = scy(); s2.rotation.y = Math.PI / 2; x2.add(s1, s2); X.pop(x2, 1.0, (t) => { const q = H(); x2.position.set(q.x, 1.2, q.z); x2.rotation.set(0, -t * 9, 0); }, { s: 1.1, d: 0.8 }); } });

  /* 巴別塔之大崩壞:一座 5 格高的階梯巨塔(五層)在場中升起,火落時一層層崩塌 */
  add2('tBabel', { cast() { const life = 2.3, h = H(), g = new THREE.Group(), sm = M.stone({ c: 0x8a7058, e: 0xff6030, vein: 1.6 }), tiers = [];
    for (let i = 0; i < 5; i++) { const r = 1.6 - i * 0.28, t = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r, 0.9, 14), sm); t.position.y = 0.45 + i * 0.9; g.add(t); tiers.push(t); }
    X.pop(g, life, (t) => { g.position.set(h.x, -4.5 * (1 - X.ease.out(X.seg(t, 0, 0.4))), h.z - 2.2); tiers.forEach((q, i) => { const c = X.seg(t, 1.1 + (4 - i) * 0.12, 1.5 + (4 - i) * 0.12); q.position.x = c * (i % 2 ? 1 : -1) * 1.2; q.position.y = 0.45 + i * 0.9 - c * c * 3; q.rotation.z = c * (i % 2 ? -1 : 1); }); }, { in: 0, out: 0.4 }); } });

  /* 日月交輝:火霧上空一輪 3.2 格的日蝕(黑盤 + 金色日冕環 + 一圈火焰尖) */
  add2('tEclipse', { zone(z) { const life = Math.min(4, z.life || 4), g = new THREE.Group(); g.add(Gm.disc(1.0, 0.16, M.dark({ c: 0x100810, e: 0xff8040, vein: 0, ns: 1 }))); g.add(Gm.ring(1.08, 0.08, M.gold({ glow: 0.7 })));
    for (let i = 0; i < 20; i++) { const c = Gm.cone(0.12, i % 2 ? 0.45 : 0.75, M.gold({ c: 0xff6020, e: 0xffc060, glow: 0.4 }), 4), a = i / 20 * TAU; c.position.set(Math.cos(a) * 1.35, Math.sin(a) * 1.35, 0); c.rotation.z = a - Math.PI / 2; g.add(c); }
    X.pop(g, life, (t) => { g.position.set(z.x, 3.4, z.z); fc(g); g.rotateZ(t * 0.4); }, { s: 1.15, in: 0.4 }); } });

  /* 末日審判‧月蝕:時停時,場中上空一輪 4 格大的血月(紅黑球 + 裂紋),引爆時碎成月片 */
  add2('tDoom', { zone(z) { const s = D.state('aug2:doom'); if (s.t != null && X.now - s.t < 1) return; s.t = X.now; const life = 2.2, m = new THREE.Mesh(new THREE.SphereGeometry(1.6, 28, 20), M.dark({ c: 0x501020, e: 0xff3040, vein: 2.2, ns: 3, rimK: 2.6 }));
    const h = H(); X.pop(m, life, (t) => { m.position.set(h.x + 3.2, 3.4, h.z - 1.6); m.rotation.y = t * 0.3; }, { s: 0.75, in: 0.5, out: 0.35 }); } });
});
