/* ============================================
   地下城 · 特效 3.1 · 塔羅流派遺物 30 件(特效庫 vfx-library 0.93 起;第三批)
   ────────────────────────────────────────────
   跟 04w5 同一套掛法(F.RS.sig)。每件取自那一張大阿爾克那牌面上的實物(權杖、誓約印、獅牙、天秤、高塔、月、
   聖杯、命運之輪、提燈、繩結、鐮刀、雙瓶、鎖鏈、星瓶、太陽羽、高帽、皇冠…),演出照遺物真正的效果。
   塔羅沒有逆位牌(使用者 12/15),所以不做倒過來的牌。只改長相,不碰數值、觸發機率、判定。
============================================ */
arcVfx2Defer(function () {
  const F = typeof ArcFx3 !== 'undefined' ? ArcFx3 : null, X = typeof ArcDirector !== 'undefined' ? ArcDirector.X : null;
  if (!F || !F.on || !X || !F.K || !F.RS || !F.RS.kit || !F.RS.kit.show || typeof THREE === 'undefined') return;
  const K = F.K, G = ArcGame, TAU = Math.PI * 2, R = Math.random, rnd = (a, b) => a + R() * (b - a), T = THREE;
  const RS = F.RS, SIG = RS.sig, K2 = RS.kit;
  const { v3, P, ok, face, at, nearest, alive, eh, tp, gc, lathe, shape, ext, taper, tube, box, cyl, sph, tor, ico, oct, plane, cone, solid, glow, std, add, tex, mesh, group, faceCam, halo, fadeSpr, fadeEn,
    burst, pt, ring, decal, bolt, trail, later, light, fly, heroAt, followHero, sig, lerp, seg, ease, lowQ, highQ, M } = K2;
  /* K2.show 每一格先把大小設回 o.s(預設 1);這裡用物件擺出來當下的大小當基準(貼片、光片做好時就設了大小) */
  const show = (g, life, upd, o) => K2.show(g, life, upd, Object.assign({ s: g && g.scale ? g.scale.x : 1 }, o || {}));
  const BIG = 1.35;
  const D = (id, S) => { const f0 = S.fire; if (f0) S.fire = function (c) { return f0.call(this, Object.assign({}, c, { sc: (c.sc || 1) * BIG })); }; SIG[id] = S; };
  const above = (g, life, y, upd, o) => show(g, life, (t, k) => { followHero(g, y, 0, 0); if (upd) upd(t, k); }, o);
  const atPt = (g, life, p, y, upd, o) => show(g, life, (t, k) => { const e = p.e && alive(p.e) ? p.e : null; g.position.set(e ? e.x : p.x, y, e ? e.z : p.z); if (upd) upd(t, k); }, o);
  const ELC = (el) => (typeof ARC_ELEM_COLOR !== 'undefined' && ARC_ELEM_COLOR[el]) || 0xffffff;
  const cvs = (name, w, h, draw) => tex('tr:' + name, w, h, draw);
  const sprite = (map, s, c, op) => { const m = new T.SpriteMaterial({ map, color: c == null ? 0xffffff : c, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: op == null ? 1 : op }); const sp = new T.Sprite(m); sp.scale.setScalar(s); sp.userData.op = m.opacity; return sp; };
  const flat = (map, s, c, op) => { const m = add(new T.MeshBasicMaterial({ map, color: c == null ? 0xffffff : c, side: T.DoubleSide, opacity: op == null ? 1 : op })); const p = new T.Mesh(plane('trFlat', 1, 1), m); p.scale.setScalar(s); return p; };
  const flatGround = (map, s, c, op) => { const p = flat(map, s, c, op); p.rotation.x = -Math.PI / 2; return p; };

  /* 1 魔術師的萬用權杖:施放塔羅技能多一枚隨機元素魔彈 —— 象牙杖身、金色杖頭頂著一個 ∞(雙紐線)環;
     發動時權杖在手邊一揮、空中畫出一個 ∞;魔彈是一顆元素色的光核,外面套著一圈會轉的 ∞ 光帶 */
  const lemni = (n, a) => { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n * TAU, d = 1 + Math.sin(t) * Math.sin(t); pts.push([a * Math.cos(t) / d, a * Math.sin(t) * Math.cos(t) / d, 0]); } return pts; };
  D('wandMagi', {
    z: '象牙杖身、金杖頭頂著 ∞ 環的魔術權杖一揮,空中畫出 ∞ → 魔彈是元素色光核套一圈轉動的 ∞ 光帶',
    c: 0xf0e6d0, c1: 0xffd060, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(cyl('wmS', 0.025, 0.03, 0.9, 10), std({ color: 0xf0e6d0, roughness: 0.4 }))); g.add(mesh(sph('wmB', 0.05, 10, 8), M.gold(), [0, 0.47, 0]));
      g.add(mesh(tube('wmL', lemni(40, 0.22), 0.016, 6, true), M.gold({ c: 0xe8b840 }), [0, 0.65, 0])); g.add(mesh(sph('wmB', 0.05, 10, 8), M.gold(), [0, -0.47, 0])); return g; },
    idle: (g, t) => { g.rotation.set(0, t * 1.2, 0.2); },
    fire(c) {
      const s = c.sc * 0.8, a = face();
      if (ok()) { const g = this.model(c); show(g, 0.6, (t) => { followHero(g, 1.3, 0.25, 0.45); g.rotation.set(0, a, -0.4 + Math.sin(seg(t, 0, 0.3) * Math.PI) * 1.2); g.scale.setScalar(s); }, { out: 0.2 }); }
      if (!lowQ() && ok()) { const L = mesh(tube('wmAir', lemni(60, 0.55), 0.02, 5, true), glow({ c: 0xffd060, e: 0xffffff, I: 1.6, flow: 6 }));
        show(L, 0.6, (t) => { const h = heroAt(1.9, 0.6, 0); L.position.copy(h); faceCam(L); L.scale.setScalar(c.sc * 0.9); fadeEn(L.material, 1 - seg(t, 0.35, 0.6)); }, { in: 0.1, out: 0 }); }
    },
    fx: { bullet(b) { if (!ok()) return; const cc = b.color || ELC(b.elem), g = group(mesh(sph('wmCore', 0.13, 12, 10), glow({ c: cc, e: 0xffffff, I: 1.8, core: 0.8 })), mesh(tube('wmBL', lemni(40, 0.32), 0.014, 5, true), glow({ c: 0xffe080, e: 0xffffff, I: 1.5 })));
        K2.onBullet(b, g, { upd: (t, o) => { o.children[1].rotation.set(t * 3, t * 7, 0); if (R() < 0.4) pt({ x: b.x, y: 0.9, z: b.z, life: 0.3, c: cc, c1: 0xffffff, shape: 'spark', size: 0.06, I: 1.8 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 8, c: 0xffffff, c1: b.color || 0xffd060, shape: 'star', speed: 2, life: 0.3, size: 0.07 }); } }
  });

  /* 2 教皇的誓約徽記:施放組合技後 3 秒內,第一次受傷減半 —— 一串念珠吊著紅蠟封印(印面兩把交叉的鑰匙);
     發動時紅蠟印從上方「蓋」在主角身上(地上一個交叉鑰匙的蠟印、蠟滴濺出),念珠一圈繞主角轉一次 */
  const keysTex = () => cvs('keys', 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = '#b01818'; g2.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, r = i % 2 ? 56 : 62; g2.lineTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); } g2.fill();
    g2.strokeStyle = '#ffd070'; g2.lineWidth = 6; [-1, 1].forEach(sd => { g2.save(); g2.translate(W / 2, H / 2); g2.rotate(sd * 0.7); g2.beginPath(); g2.moveTo(0, -38); g2.lineTo(0, 30); g2.moveTo(0, 30); g2.lineTo(10, 30); g2.moveTo(0, 22); g2.lineTo(8, 22); g2.stroke(); g2.beginPath(); g2.arc(0, -42, 9, 0, TAU); g2.stroke(); g2.restore(); }); });
  D('vowSeal', {
    z: '念珠吊著的紅蠟印(印面交叉鑰匙)從上方蓋在主角身上 → 地上留交叉鑰匙蠟印、蠟滴濺出 → 念珠繞主角轉一圈',
    c: 0xb01818, c1: 0xffd070, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(cyl('vsW', 0.26, 0.24, 0.07, 18), solid({ c: 0xa01818, e: 0xff5040, h: 0xffc0a0, metal: 0.1, rimK: 0.5, I: 0.95, vein: 0.3, vp: 3, ns: 4, glow: 0.05 }), [0, 0, 0], [Math.PI / 2, 0, 0]));
      const f = new T.Mesh(gc('vsF', () => new T.CircleGeometry(0.24, 24)), new T.MeshBasicMaterial({ map: keysTex(), transparent: true })); f.position.z = 0.04; g.add(f);
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i - 4.5) * 0.24; g.add(mesh(sph('vsBead', 0.035, 8, 6), M.wood({ c: 0x5a3018 }), [Math.cos(a) * 0.32, 0.34 + Math.sin(a + Math.PI) * 0.1 + Math.abs(i - 4.5) * 0.05, 0])); } return g; },
    idle: (g, t) => { g.rotation.y = Math.sin(t) * 0.7; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); above(g, 0.6, 0, (t) => { const q = ease.inQ(seg(t, 0, 0.2)); g.position.y = lerp(3, 0.3, q); g.rotation.set(-Math.PI / 2 * q, 0, 0); g.scale.setScalar(s * 0.8); }, { out: 0.15 }); }
      later(0.2, () => { const h = heroAt(0); if (ok()) { const st = flatGround(keysTex(), 1.2 * s, 0xffffff, 0.9); show(st, 1.1, (t) => { st.position.set(h.x, 0.05, h.z); st.material.opacity = 0.9 * (1 - seg(t, 0.6, 1.1)); }, { in: 0.05, out: 0 }); }
        burst(h.x, 0.1, h.z, { n: lowQ() ? 5 : 10, c: 0xff4030, c1: 0x700808, shape: 'bubble', speed: 2, life: 0.4, size: 0.06, grav: 5, el: 0.7 }); });
      if (!lowQ()) for (let i = 0; i < 12; i++) later(0.25 + i * 0.03, () => { const h = heroAt(0.9), a = face() + i / 12 * TAU; pt({ x: h.x + Math.sin(a) * 0.8, y: 0.9, z: h.z + Math.cos(a) * 0.8, cx: h.x, cz: h.z, swirl: 3, life: 0.5, c: 0xffd070, c1: 0x8a4a18, shape: 'dot', size: 0.09, I: 1.4 }); });
    },
    fx: { puff: false }
  });

  /* 3 力量的獅牙:擲出最多段數時,下一招爆擊 +15% —— 一顆彎彎的獅子犬齒(皮繩穿孔、齒根金箍);
     發動時一頭金鬃獅子的身影在主角背後昂首一吼,往前推出一道金色吼聲扇面;獅牙在主角手邊亮一下 */
  D('lionFang', {
    z: '皮繩穿孔、金箍齒根的彎獅牙 → 金鬃獅子身影在主角背後昂首一吼 → 往前推出一道金色吼聲扇面',
    c: 0xf0e0c0, c1: 0xffb030, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(taper('lfT', [[0, -0.35, 0], [0.04, -0.1, 0.02], [0.02, 0.15, 0], [-0.06, 0.32, -0.03]], [0.012, 0.06, 0.08, 0.07], 10), solid({ c: 0xf0e6d0, e: 0xffd090, h: 0xffffff, metal: 0.05, rimK: 0.5, I: 0.95, vein: 0.2, vp: 8, ns: 2, glow: 0 })));
      g.add(mesh(tor('lfBand', 0.075, 0.015, 5, 14), M.gold(), [-0.05, 0.26, -0.02], [Math.PI / 2, 0, 0.3])); g.add(mesh(tor('lfCord', 0.12, 0.01, 4, 16, Math.PI), std({ color: 0x6a4024 }), [-0.06, 0.4, -0.03])); return g; },
    idle: (g, t) => { g.rotation.set(0, t * 1.5, 0.2); },
    fire(c) {
      const s = c.sc, a = face(), pp = P();
      if (ok(2) && X.beast) { const L = X.beast('cat', { opt: { lion: true }, pal: { base: 0xd8a040, mane: 0x9a5a18, belly: 0xf0d090 }, mat: { rim: 0xffd080, rimK: 0.8, em: 0x5a3008, emI: 0.4 } });
        show(L, 0.9, (t) => { const b = at(P().x, P().z, a, -0.5, 1.1); L.position.set(b.x, 0, b.z); L.rotation.set(-0.35 * Math.sin(seg(t, 0.1, 0.5) * Math.PI), a, 0, 'YXZ'); L.scale.setScalar(s * 0.75); if (L.run) L.run(t * 0.3, 0.2); }, { out: 0.35 }); }
      later(0.25, () => { if (!ok()) return; const m = new T.Mesh(gc('lfFan', () => new T.RingGeometry(0.4, 1, 24, 1, -0.5, 1)), add(new T.MeshBasicMaterial({ color: 0xffc040, side: T.DoubleSide, opacity: 0.6 })));
        show(m, 0.45, (t) => { const q = ease.out(seg(t, 0, 0.4)); m.position.set(pp.x, 0.7, pp.z); m.rotation.set(-Math.PI / 2, 0, a - Math.PI / 2); m.scale.setScalar(0.5 + q * 3.5 * s / BIG); m.material.opacity = 0.6 * (1 - q); }, { in: 0, out: 0 });
        X.shake && X.shake(0.05); burst(pp.x, 0.6, pp.z, { n: lowQ() ? 5 : 12, c: 0xffe0a0, c1: 0xb07020, shape: 'smoke', speed: 3, life: 0.5, size: 0.15, size1: 0.35, a, spread: 1.1, el: 0.1 }); });
      if (ok()) later(0.4, () => { const g = this.model(c); show(g, 0.6, () => { followHero(g, 1.2, 0.3, 0.4); g.scale.setScalar(s * 0.6); g.rotation.y += 0.2; }, { out: 0.2 }); });
    }
  });

  /* 4 正義的天秤:擲出最少段數時,這一招每段 +70% —— 一座青銅立式天秤(兩個盤、中柱頂端立一把小劍);
     發動時天秤重重往一邊沉(那一邊的盤壓到底),中柱的劍往下直插地面,一圈金色的「秤砣」震波 */
  D('scales', {
    z: '中柱頂立小劍的青銅立式天秤 → 重重往一邊沉、盤壓到底 → 劍往下直插地面,一圈金色秤砣震波',
    c: 0xc0903a, c1: 0xffe080, arrive: 'rise',
    model: () => { const g = group(), bm = M.gold({ c: 0xb08838, rimK: 0.9, glow: 0.08 }), beam = group();
      g.add(mesh(cyl('scP', 0.03, 0.04, 0.9, 8), bm)); g.add(mesh(cyl('scBase', 0.2, 0.24, 0.06, 18), bm, [0, -0.46, 0]));
      beam.add(mesh(box('scBeam', 0.8, 0.03, 0.03), bm)); [-1, 1].forEach(sd => { const pan = group(mesh(gc('la:scPan', () => new T.LatheGeometry([[0, 0], [0.14, 0.02], [0.16, 0.06]].map(p => new T.Vector2(p[0], p[1])), 18)), bm)); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; pan.add(mesh(cyl('scCh', 0.004, 0.004, 0.32, 3), bm, [Math.sin(a) * 0.08, 0.18, Math.cos(a) * 0.08], [Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25])); } pan.position.set(sd * 0.38, -0.33, 0); beam.add(pan); pan.name = sd > 0 ? 'R' : 'L'; });
      beam.position.y = 0.42; g.add(beam); g.userData.beam = beam;
      g.add(mesh(ext('scSw', () => shape([[-0.02, 0], [0.02, 0], [0.015, 0.3], [0, 0.36], [-0.015, 0.3]]), 0.01, 0.003), M.silver(), [0, 0.47, 0])); return g; },
    idle(g, t) { const b = g.userData.beam; if (b) { b.rotation.z = Math.sin(t * 1.4) * 0.18; b.children.slice(1).forEach(p => { p.rotation.z = -b.rotation.z; }); } },
    fire(c) {
      const s = c.sc;
      if (ok(2)) { const g = this.model(c); above(g, 1.1, 2.4, (t) => { g.scale.setScalar(s * 0.9); const b = g.userData.beam, q = ease.back(seg(t, 0.1, 0.35)); b.rotation.z = q * 0.5; b.children.slice(1).forEach(p => { p.rotation.z = -b.rotation.z; }); }, { out: 0.3 });
        later(0.35, () => { const h = heroAt(0); const sw = mesh(ext('scBigSw', () => shape([[-0.06, 0], [0.06, 0], [0.04, 1.1], [0, 1.3], [-0.04, 1.1]]), 0.02, 0.006), M.silver({ c: 0xd8e0f0 })); show(sw, 0.55, (t) => { sw.position.set(h.x, lerp(2.4, -0.1, ease.inQ(seg(t, 0, 0.12))), h.z); sw.rotation.set(Math.PI, face(), 0); sw.scale.setScalar(s * 0.9); }, { out: 0.2 });
          later(0.12, () => { ring(h.x, h.z, 1.8, { c: 0xffd060, life: 0.45, w: 0.08 }); ring(h.x, h.z, 1.1, { c: 0xfff0b0, life: 0.35, w: 0.05 }); X.shake && X.shake(0.07); burst(h.x, 0.1, h.z, { n: lowQ() ? 5 : 10, c: 0xfff0b0, c1: 0xb08030, shape: 'spark', speed: 3, life: 0.35, size: 0.05, el: 0.2 }); }); }); }
    }
  });

  /* 5 高塔的裂縫石:護盾被打破時噴出 6 枚碎石 —— 一塊高塔外牆的方石(一道閃電形裂縫透出火光);
     發動時方石在主角頭上被一道雷劈開,碎成六塊參差的石塊往六個方向射出(那 6 枚就是這些石塊) */
  D('towerStone', {
    z: '閃電形裂縫透火光的高塔方石 → 頭上被一道雷劈開 → 碎成六塊參差石塊往六個方向射出(就是那 6 枚子彈)',
    c: 0x8a8070, c1: 0xffa040, arrive: 'drop',
    rock: (i) => { const g = ico('tsR' + (i % 3), 0.15, 0); const m = mesh(g, M.stone({ c: 0x7a7266, rimK: 0.8 })); m.scale.set(1, 0.7 + (i % 3) * 0.15, 0.85); return m; },
    model: () => { const g = group(); g.add(mesh(box('tsB', 0.5, 0.42, 0.42), M.stone({ c: 0x8a8070, rimK: 0.7, vein: 0.6 })));
      const cr = flat(cvs('tsCrack', 64, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.strokeStyle = '#ffb040'; g2.lineWidth = 5; g2.shadowColor = '#ff6000'; g2.shadowBlur = 10; g2.beginPath(); g2.moveTo(W * 0.4, 0); g2.lineTo(W * 0.7, H * 0.35); g2.lineTo(W * 0.3, H * 0.55); g2.lineTo(W * 0.6, H); g2.stroke(); }), 0.4); cr.scale.set(0.2, 0.42, 1); cr.position.z = 0.215; g.add(cr); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; },
    fire(c) {
      const s = c.sc * 0.8;
      if (ok()) { const g = this.model(c); above(g, 0.4, 2.3, (t) => { g.scale.setScalar(s); g.position.x += Math.sin(t * 70) * 0.02; }, { out: 0.06 }); }
      later(0.06, () => { const h = heroAt(2.3); bolt(v3(h.x + 0.4, 7, h.z), v3(h.x, 2.4, h.z), { c: 0xfff0c0, w: 0.07, life: 0.15, jag: 0.5 }); });
      later(0.38, () => { const h = heroAt(2.3); burst(h.x, 2.3, h.z, { n: lowQ() ? 6 : 14, c: 0xc0b0a0, c1: 0x5a5048, shape: 'smoke', speed: 1.5, life: 0.6, size: 0.18, size1: 0.4, drag: 2 }); burst(h.x, 2.3, h.z, { n: 8, c: 0xffd080, c1: 0xff5000, shape: 'ember', speed: 3, life: 0.4, size: 0.05 }); light(h.x, h.z, 0xffa040, 1.2, 0.2); });
    },
    fx: { bullet(b) { if (!ok()) return; const r = SIG.towerStone.rock((b.ang * 7) | 0); r.scale.multiplyScalar(1.6); K2.onBullet(b, group(r), { upd: (t, o) => { o.rotation.set(t * 9, t * 5, 0); if (R() < 0.3) pt({ x: b.x, y: 0.9, z: b.z, vy: -0.3, life: 0.4, c: 0xa09080, c1: 0x5a5048, shape: 'smoke', size: 0.1, size1: 0.2 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.8, b.z, { n: 6, c: 0xa09888, c1: 0x5a5048, shape: 'shard', speed: 2, life: 0.35, size: 0.06, grav: 5 }); } }
  });

  /* 6 月亮的幻象面具:每 9 秒生成一個幻影吸引怪物 —— 一張銀藍色的半張臉面具(額頭一彎新月);
     發動時幻影的位置升起一個「月影水池」(水面倒映一彎月),水池上方浮著一輪大新月,兩隻犬狼影子坐在水池旁朝月嚎 */
  D('moonMask', {
    z: '額頭一彎新月的銀藍半臉面具 → 幻影處升起倒映新月的月影水池、上方浮一輪大新月 → 兩隻犬狼影子坐在池旁朝月嚎',
    c: 0xa0b8e8, c1: 0xe8f0ff, arrive: 'form',
    moonT: () => cvs('moon', 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = '#e8f0ff'; g2.shadowColor = '#a0c0ff'; g2.shadowBlur = 18; g2.beginPath(); g2.arc(W / 2, H / 2, 44, 0, TAU); g2.fill(); g2.globalCompositeOperation = 'destination-out'; g2.beginPath(); g2.arc(W / 2 + 22, H / 2 - 10, 40, 0, TAU); g2.fill(); }),
    model() { const g = group(), mm = M.silver({ c: 0xb8c8e8, rimK: 0.9 }); g.add(mesh(sph('mmF', 0.3, 20, 14, -Math.PI / 2, Math.PI, 0, Math.PI), mm, [0, 0, 0], null, [1, 1.25, 0.6]));
      const mo = flat(this.moonT(), 0.25, 0xffffff); mo.position.set(0, 0.24, 0.17); g.add(mo); [-1, 1].forEach(sd => g.add(mesh(sph('mmEye', 0.05, 8, 6), new T.MeshBasicMaterial({ color: 0x101830 }), [sd * 0.11, 0.05, 0.16], null, [1.4, 0.6, 0.5]))); return g; },
    idle: (g, t) => { faceCam(g); g.rotateY(Math.sin(t) * 0.4); },
    fire(c) {
      const dq = G.decoys && G.decoys.length ? G.decoys[G.decoys.length - 1] : null, pp = P(), s = c.sc, p = dq && dq.x != null ? { x: dq.x, z: dq.z } : at(pp.x, pp.z, face(), 1.5);
      decal(p.x, p.z, 1.1, 3, { c: 0x6080c0, life: 2.4, I: 0.8 });
      if (ok()) { const mo = sprite(this.moonT(), 1.1 * s / BIG, 0xe8f0ff, 0.9); show(mo, 2.4, (t) => { mo.position.set(p.x, 2.3 + Math.sin(t * 2) * 0.08, p.z); }, { in: 0.3, out: 0.5 }); const rf = flatGround(this.moonT(), 0.6 * s / BIG, 0xa0c0ff, 0.6); show(rf, 2.4, (t) => { rf.position.set(p.x, 0.06, p.z + 0.1); rf.material.opacity = 0.5 + Math.sin(t * 5) * 0.15; }, { in: 0.3, out: 0.5 }); }
      if (!lowQ() && ok(2) && X.beast) [-1, 1].forEach(sd => { const d = X.beast('dog', { pal: { base: 0x283048, belly: 0x384058, ear: 0x1a2030 }, mat: { rim: 0xa0c0ff, rimK: 1, em: 0x101830, emI: 0.3 } });
        show(d, 2.2, (t) => { const q = at(p.x, p.z, face() + Math.PI / 2 * sd, 1.3); d.position.set(q.x, 0, q.z); d.rotation.set(-0.5, Math.atan2(p.x - q.x, p.z - q.z), 0, 'YXZ'); d.scale.setScalar(s * 0.55); }, { in: 0.3, out: 0.5 }); });
      for (let i = 0; i < (lowQ() ? 5 : 12); i++) pt({ x: p.x + rnd(-1, 1), y: 0.1, z: p.z + rnd(-1, 1), vy: 0.3, life: 1.6, c: 0xc0d0ff, c1: 0x405080, shape: 'smoke', size: 0.3, size1: 0.6, I: 0.6, delay: i * 0.1 });
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
    }
  });

  /* 7 女皇的豐盛權杖:塔羅技能命中時機率回 1 血 —— 頂著金星符號(♀)寶球的權杖,杖身纏一圈麥穗;
     發動時主角腳邊長出幾根麥穗、冒出粉色的愛心花瓣往上飄,頭上一個 ♀ 小光印 */
  D('empressRod', {
    z: '頂著 ♀ 寶球、杖身纏麥穗的女皇權杖 → 主角腳邊長出麥穗、粉色心形花瓣往上飄 → 頭上一個 ♀ 小光印',
    c: 0xf0a0c0, c1: 0xffe090, arrive: 'rise',
    model: () => { const g = group(); g.add(mesh(cyl('erS', 0.025, 0.03, 1, 10), M.gold({ c: 0xd8a840 })));
      g.add(mesh(sph('erOrb', 0.1, 14, 10), solid({ c: 0xe88aa8, e: 0xffc0d8, h: 0xffffff, metal: 0.2, rimK: 0.8, I: 1, glow: 0.2 }), [0, 0.58, 0])); g.add(mesh(tor('erV', 0.06, 0.012, 5, 14), M.gold(), [0, 0.74, 0])); g.add(mesh(box('erV2', 0.012, 0.12, 0.012), M.gold(), [0, 0.86, 0]));
      for (let i = 0; i < 8; i++) g.add(mesh(oct('erW', 0.03, 2), M.gold({ c: 0xe8c060 }), [Math.sin(i * 1.7) * 0.04, -0.3 + i * 0.07, Math.cos(i * 1.7) * 0.04], [0, 0, 0.4])); return g; },
    idle: (g, t) => { g.rotation.y = t * 1.1; },
    fire(c) {
      const h = heroAt(0), s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 0.9, (t) => { followHero(g, 1.2, 0.2, 0.45); g.scale.setScalar(s * 0.75); g.rotation.set(0, t * 2, 0.15); }, { out: 0.25 }); }
      for (let i = 0; i < (lowQ() ? 3 : 6); i++) { const a = R() * TAU, d = 0.4 + R() * 0.4; pt({ x: h.x + Math.sin(a) * d, y: 0.05, z: h.z + Math.cos(a) * d, vy: 1.2, life: 0.5, c: 0xffe090, c1: 0xc09030, shape: 'shard', size: 0.12, size1: 0.04, stretch: 2, I: 1.3 }); }
      for (let i = 0; i < (lowQ() ? 3 : 7); i++) pt({ x: h.x + rnd(-0.4, 0.4), y: 0.4, z: h.z + rnd(-0.4, 0.4), vy: rnd(0.8, 1.6), vx: rnd(-0.3, 0.3), life: 0.9, c: 0xffb0d0, c1: 0xff6090, shape: 'feather', size: 0.08, I: 1.4, swirl: 1, delay: i * 0.04 });
      sig('♀', h.x, 2, h.z, { c: 0xffa0c0, e: 0xffffff, s: 0.4, life: 0.7, rise: 0.3, I: 1.2, follow: () => heroAt(0) });
    }
  });

  /* 8 愚者的顛倒陀螺:陀螺繞身、碰到怪彈出去撞 —— 一顆彩漆木陀螺(紅黃相間的螺旋紋、金色尖頭);
     環繞物就是這些陀螺,每顆一邊繞一邊自己高速旋轉、身上拖著螺旋光帶 */
  D('foolTop', {
    z: '紅黃螺旋紋彩漆木陀螺(金尖頭)→ 環繞物就是這些陀螺,邊繞邊高速自轉、拖螺旋光帶 → 拿到時陀螺落地轉圈',
    c: 0xf2c85a, c1: 0xff6040, arrive: 'drop',
    topTex: () => cvs('top', 128, 64, (g2, W, H) => { for (let i = 0; i < 8; i++) { g2.fillStyle = i % 2 ? '#e8c040' : '#c83020'; g2.beginPath(); g2.moveTo(i * 16, 0); g2.lineTo(i * 16 + 16, 0); g2.lineTo(i * 16 + 40, H); g2.lineTo(i * 16 + 24, H); g2.fill(); } }),
    model() { const g = group(), m = std({ map: this.topTex(), roughness: 0.45, emissive: 0x401808, emissiveIntensity: 0.3 });
      g.add(mesh(lathe('ftB', [[0, -0.3], [0.08, -0.2], [0.26, 0], [0.24, 0.08], [0.06, 0.14], [0.03, 0.3], [0, 0.32]], 22), m)); g.add(mesh(cone('ftTip', 0.03, 0.1, 8), M.gold(), [0, -0.33, 0], [Math.PI, 0, 0])); g.userData.mats = [m]; return g; },
    idle: (g, t) => { g.rotation.set(0.2, t * 14, 0); },
    fire(c) {
      const s = c.sc * 0.7;
      if (ok()) { const g = this.model(c), f = at(P().x, P().z, face(), 1.2); show(g, 1.2, (t) => { const q = ease.out(seg(t, 0, 0.25)); g.position.set(f.x, lerp(2, 0.35 * s, q), f.z); g.rotation.set(Math.sin(t * 8) * 0.15 * (1 - q * 0.6), t * 30, 0); g.scale.setScalar(s); if (t > 0.25 && R() < 0.5) pt({ x: f.x, y: 0.05, z: f.z, vx: rnd(-1, 1), vz: rnd(-1, 1), life: 0.3, c: 0xffe080, c1: 0xff6040, shape: 'spark', size: 0.05, I: 1.6 }); }, { out: 0.3 }); }
    },
    orbit(it) { const g = SIG.foolTop.model(); K2.onOrbit(it, g, { y: 0.5, upd: (t, o) => { o.rotation.set(0.2, t * 18, 0); o.scale.setScalar(0.85); if (R() < 0.12) pt({ x: o.position.x, y: 0.5, z: o.position.z, life: 0.35, c: 0xffe080, c1: 0xff5030, shape: 'dot', size: 0.06, I: 1.5 }); } }); }
  });

  /* 9 死神的破舊斗篷:命中生命低的小怪追加傷害 —— 一件邊緣撕碎的黑灰斗篷(兜帽裡空的);
     發動時一片破斗篷從上方罩住那隻怪、布片撕開往外飄,斗篷裡浮出一個蒼白的骷髏面孔、骨白碎屑落下 */
  D('reaperCloak', {
    z: '邊緣撕碎、兜帽空蕩的黑灰斗篷 → 從上方罩住那隻怪、布片撕開往外飄 → 斗篷裡浮出蒼白骷髏面孔、骨屑落下',
    c: 0x3a3a44, c1: 0xe0d8c8, arrive: 'drop',
    clothT: () => cvs('rc', 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = '#2a2a32'; g2.beginPath(); g2.moveTo(W * 0.5, 0); g2.lineTo(W, H * 0.8); for (let x = W; x >= 0; x -= 10) g2.lineTo(x, H * (0.8 + R() * 0.2)); g2.lineTo(0, H * 0.8); g2.closePath(); g2.fill(); }),
    skullT: () => cvs('skull', 64, 64, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = '#f0e8d8'; g2.beginPath(); g2.arc(32, 26, 20, 0, TAU); g2.fill(); g2.fillRect(22, 36, 20, 14); g2.fillStyle = '#000'; g2.beginPath(); g2.arc(24, 26, 6, 0, TAU); g2.arc(40, 26, 6, 0, TAU); g2.fill(); g2.fillRect(30, 34, 4, 6); }),
    model() { const g = group(), m = std({ map: this.clothT(), side: T.DoubleSide, transparent: true, alphaTest: 0.2, roughness: 1 }); g.add(mesh(cyl('rcC', 0.12, 0.38, 0.8, 16, true), m)); g.add(mesh(sph('rcHood', 0.16, 14, 10, 0, TAU, 0, Math.PI * 0.6), m, [0, 0.42, 0])); g.userData.mats = [m]; return g; },
    idle: (g, t) => { g.rotation.y = t * 0.7; },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (ok()) { const g = this.model(c); atPt(g, 0.7, p, 0, (t) => { g.position.y = lerp(2.6, 0.4, ease.inQ(seg(t, 0, 0.2))); g.scale.set(s * 0.9 * (1 + seg(t, 0.25, 0.7) * 0.6), s * 0.9, s * 0.9 * (1 + seg(t, 0.25, 0.7) * 0.6)); }, { out: 0.3 }); }
      later(0.22, () => { if (ok()) { const sk = sprite(this.skullT(), 0.6 * s / BIG, 0xf0e8d8, 0.9); sk.material.blending = T.NormalBlending; show(sk, 0.55, (t) => { sk.position.set(p.x, y + 0.2 + t * 0.4, p.z); sk.material.opacity = 0.9 * (1 - seg(t, 0.3, 0.55)); }, { in: 0.08, out: 0 }); }
        burst(p.x, y, p.z, { n: lowQ() ? 5 : 10, c: 0x2a2a34, c1: 0x101014, shape: 'feather', speed: 2, life: 0.7, size: 0.15, drag: 2, swirl: 1.5 }); burst(p.x, y, p.z, { n: 6, c: 0xf0e8d8, c1: 0x8a8070, shape: 'shard', speed: 1, life: 0.6, size: 0.04, grav: 3 });
        /* 斗篷撕開時,地上一圈慢慢擴散的灰白枯萎印(死神走過的地方) */
        decal(p.x, p.z, 1.3 * s / BIG, 4, { c: 0x6a6a70, life: 1.1, I: 0.7 });
        if (ok()) { const cr = mesh(tor('rcSweep', 1.1, 0.04, 4, 28, Math.PI * 0.9), glow({ c: 0xd8d0c0, e: 0xffffff, I: 1.3, core: 0.4 })); atPt(cr, 0.35, p, y, (t) => { cr.rotation.set(-Math.PI / 2, 0, face() + t * 7); cr.scale.setScalar(s * 0.8); fadeEn(cr.material, 1 - seg(t, 0.2, 0.35)); }, { in: 0, out: 0 }); } });
    }
  });

  /* 10 審判的黃金天平:同一隻怪被命中幾次後降下審判光束 —— 一根懸在空中的金色橫梁(兩端垂著金鏈,背後一圈旭日光芒);
     發動時天上一支金號角吹響(號口朝下),一道直落的審判光束打在那隻怪身上,光束裡落下金羽 */
  D('judgeScale', {
    z: '懸空金橫梁(兩端垂金鏈、背後旭日光芒)→ 天上金號角朝下吹響 → 直落的審判光束打在怪身上、光束裡落金羽',
    c: 0xffe070, c1: 0xffffff, arrive: 'form',
    sunT: () => cvs('sunb', 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.strokeStyle = 'rgba(255,230,140,0.9)'; g2.lineWidth = 4; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g2.beginPath(); g2.moveTo(W / 2 + Math.cos(a) * 26, H / 2 + Math.sin(a) * 26); g2.lineTo(W / 2 + Math.cos(a) * (i % 2 ? 50 : 60), H / 2 + Math.sin(a) * (i % 2 ? 50 : 60)); g2.stroke(); } }),
    model() { const g = group(), gm = M.gold({ c: 0xe8c040, rimK: 0.9, glow: 0.1 }); g.add(mesh(box('jsBeam', 0.9, 0.05, 0.05), gm)); g.add(mesh(sph('jsC', 0.07, 12, 8), gm));
      [-1, 1].forEach(sd => { for (let i = 0; i < 4; i++) g.add(mesh(tor('jsLink', 0.025, 0.008, 4, 8), gm, [sd * 0.43, -0.05 - i * 0.05, 0], [0, i % 2 ? Math.PI / 2 : 0, 0])); g.add(mesh(oct('jsW', 0.05, 1.3), gm, [sd * 0.43, -0.28, 0])); });
      const sb = flat(this.sunT(), 0.9, 0xffe080, 0.8); sb.position.z = -0.05; g.add(sb); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t * 1.2) * 0.1); },
    fire(c) {
      const p = tp(c), s = c.sc;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.5, () => { faceCam(g); g.scale.setScalar(s * 0.8); }); }
      if (ok()) { const hn = mesh(taper('jsHorn', [[0, 0.5, 0], [0, 0.2, 0.02], [0, -0.1, 0.05], [0, -0.35, 0.05]], [0.015, 0.025, 0.05, 0.16], 12), M.gold({ c: 0xf0c850 })); atPt(hn, 0.55, p, 4, (t) => { hn.scale.setScalar(s * 0.9); hn.rotation.z = Math.sin(t * 30) * 0.03; }, { out: 0.15 }); }
      later(0.15, () => { if (ok()) X.pillar(p.x, p.z, 0.45, 5, { c: 0xffe070, e: 0xfff6d0, I: 0.6, life: 0.5, grow: 0.08, top: 0.5, core: 0.12 }); decal(p.x, p.z, 1, 5, { c: 0xffe080, life: 0.8 });
        /* 審判:怪腳下攤開一面大大的旭日光芒地紋(光束的落點) */
        if (ok()) { const sb = flatGround(this.sunT(), 3.2 * s / BIG, 0xffd060, 0.7); show(sb, 0.9, (t) => { sb.position.set(p.x, 0.07, p.z); sb.rotation.z = t * 0.8; sb.material.opacity = 0.7 * (1 - seg(t, 0.5, 0.9)); }, { in: 0.12, out: 0 }); }
        for (let i = 0; i < (lowQ() ? 4 : 9); i++) pt({ x: p.x + rnd(-0.3, 0.3), y: 3.5, z: p.z + rnd(-0.3, 0.3), vy: -rnd(2, 3.5), life: 0.8, c: 0xfff0c0, c1: 0xd0a030, shape: 'feather', size: 0.12, swirl: 1, I: 1.5, delay: i * 0.03 }); });
    },
    fx: { zap: false }
  });

  /* 11 愚者的空白牌:每個房間第一次放大招,返還 15 能量 —— 一張純白、只有金色細框的空白牌;
     發動時空白牌在主角頭上翻面,白色牌面發亮,一道道藍色能量光點從牌面流回主角身上 */
  D('blankCard', {
    z: '只有金色細框的純白空白牌 → 頭上翻面、白色牌面發亮 → 藍色能量光點從牌面一道道流回主角',
    c: 0xffffff, c1: 0x60a0ff, arrive: 'form',
    faceT: () => cvs('blank', 96, 160, (g2, W, H) => { g2.fillStyle = '#fbfaf4'; g2.fillRect(0, 0, W, H); g2.strokeStyle = '#d8b050'; g2.lineWidth = 5; g2.strokeRect(6, 6, W - 12, H - 12); g2.lineWidth = 1.5; g2.strokeRect(12, 12, W - 24, H - 24); }),
    model() { const g = group(), m = std({ map: this.faceT(), side: T.DoubleSide, roughness: 0.5, emissive: 0x404040, emissiveIntensity: 0.4 }); g.add(mesh(box('bcC', 0.42, 0.7, 0.01), m)); g.userData.mats = [m]; return g; },
    idle: (g, t) => { g.rotation.y = t * 2; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); above(g, 1, 2.4, (t) => { g.scale.setScalar(s * 0.8); g.rotation.y = face() + ease.inOut(seg(t, 0, 0.35)) * Math.PI; g.rotation.x = -0.3; }, { out: 0.25 }); }
      later(0.35, () => { const h = heroAt(2.4); light(h.x, h.z, 0xa0c0ff, 1, 0.3); for (let i = 0; i < (lowQ() ? 6 : 14); i++) { const a = R() * TAU; pt({ x: h.x + Math.sin(a) * 0.3, y: 2.4 + rnd(-0.3, 0.3), z: h.z + Math.cos(a) * 0.3, cx: h.x, cz: h.z, vy: -2.2, radial: -0.3, life: 0.6, c: 0xa0d0ff, c1: 0x3060ff, shape: 'spark', size: 0.08, stretch: 2, I: 1.8, delay: i * 0.02 }); } });
    },
    fx: { puff: false }
  });

  /* 12 女祭司的月相面紗:每 10 秒預知最近敵人的位置並得 5 護盾 —— 一片薄紗(上面繡著一排月相:新月、上弦、滿月、下弦、殘月);
     發動時薄紗從頭頂罩下、圍著主角成一圈半透明的紗簾(5 個月相繞著轉,就是那 5 點護盾),地上一串月相小印指向最近的怪 */
  const phases = () => cvs('phases', 320, 64, (g2, W, H) => { g2.clearRect(0, 0, W, H); for (let i = 0; i < 5; i++) { const x = 32 + i * 64, y = H / 2; g2.fillStyle = 'rgba(40,50,90,0.6)'; g2.beginPath(); g2.arc(x, y, 22, 0, TAU); g2.fill(); g2.fillStyle = '#e8f0ff'; g2.beginPath(); g2.arc(x, y, 22, -Math.PI / 2, Math.PI / 2, false); g2.ellipse(x, y, Math.abs(22 * Math.cos(i / 4 * Math.PI)), 22, 0, Math.PI / 2, -Math.PI / 2, i < 2); g2.fill(); } });
  D('moonVeil', {
    z: '繡一排月相的薄紗從頭頂罩下、圍成半透明紗簾 → 五個月相繞主角轉(5 點護盾)→ 地上一串月相小印指向最近的怪',
    c: 0xc8d8ff, c1: 0x8090d0, arrive: 'form',
    model() { const g = group(), m = std({ map: phases(), side: T.DoubleSide, transparent: true, opacity: 0.85, roughness: 1, emissive: 0x6070a0, emissiveIntensity: 0.5 }); const v = new T.Mesh(new T.PlaneGeometry(0.9, 0.5, 8, 2), m); g.add(v); g.userData.mats = [m]; g.userData.v = v; return g; },
    idle: (g, t) => { faceCam(g); const v = g.userData.v, ps = v.geometry.attributes.position; for (let i = 0; i < ps.count; i++) ps.setZ(i, Math.sin(ps.getX(i) * 6 + t * 3) * 0.04); ps.needsUpdate = true; },
    fire(c) {
      const s = c.sc, p = tp(c, 10);
      if (ok()) { const m = std({ map: phases(), side: T.DoubleSide, transparent: true, opacity: 0.55, depthWrite: false, roughness: 1, emissive: 0x6070a0, emissiveIntensity: 0.6 }); m.map.wrapS = T.RepeatWrapping; const cy = mesh(cyl('mvVeil', 0.7, 0.85, 1.3, 24, true), m); const g = group(cy); g.userData.mats = [m];
        show(g, 1.3, (t) => { followHero(g, lerp(2.4, 0.7, ease.out(seg(t, 0, 0.3))), 0, 0); cy.rotation.y = t * 1.2; g.scale.setScalar(s * 0.75); }, { in: 0.1, out: 0.4 }); }
      if (p.e) { const h = heroAt(0), n = lowQ() ? 3 : 5; for (let i = 0; i < n; i++) later(0.2 + i * 0.08, () => { const q = (i + 1) / (n + 1); if (X.stamp && ok()) X.stamp(['●', '◐', '○', '◑', '◯'][i], lerp(h.x, p.x, q), lerp(h.z, p.z, q), 0.25, { c: 0xc8d8ff, life: 0.9 }); }); ring(p.x, p.z, 0.9, { c: 0xc8d8ff, life: 0.7, w: 0.04 }); }
    },
    fx: { shock: false }
  });

  /* 13 女皇的豐饒聖杯:範圍技能每打中 3 個敵人回 1 血 —— 一隻金色高腳聖杯(杯身鑲石榴、杯口滿到快溢出的紅酒);
     發動時聖杯在主角頭上一傾,幾滴寶石紅的液滴劃弧落到主角身上,落點綻開一朵小小的紅花光 */
  D('empressCup', {
    z: '鑲石榴的金色高腳聖杯(杯口滿溢紅酒)頭上一傾 → 寶石紅液滴劃弧落到主角身上 → 落點綻開小紅花光',
    c: 0xd8a840, c1: 0xd02040, arrive: 'drop',
    model: () => { const g = group(), gm = M.gold({ c: 0xd8a840, rimK: 0.8 }); g.add(mesh(lathe('ecCup', [[0, -0.35], [0.14, -0.33], [0.04, -0.28], [0.03, -0.05], [0.08, 0.02], [0.18, 0.12], [0.2, 0.28], [0.19, 0.3]], 22), gm));
      g.add(mesh(cyl('ecWine', 0.185, 0.185, 0.01, 22), glow({ c: 0xb01030, e: 0xff4060, I: 1.1, flow: 2 }), [0, 0.27, 0])); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.add(mesh(sph('ecGem', 0.025, 8, 6), solid({ c: 0xc01838, e: 0xff4060, h: 0xffffff, metal: 0.3, rimK: 0.9, I: 1.1, glow: 0.2 }), [Math.sin(a) * 0.17, 0.17, Math.cos(a) * 0.17])); } return g; },
    idle: (g, t) => { g.rotation.set(0.2, t * 0.9, 0); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); above(g, 0.9, 2.3, (t) => { g.scale.setScalar(s * 0.8); g.rotation.set(0, face(), Math.sin(seg(t, 0, 0.5) * Math.PI) * 0.8); }, { out: 0.25 }); }
      for (let i = 0; i < (lowQ() ? 2 : 4); i++) later(0.2 + i * 0.07, () => { if (!ok()) return; const d = mesh(sph('ecDrop', 0.05, 8, 6), glow({ c: 0xd02040, e: 0xff8090, I: 1.6 }), null, null, [1, 1.4, 1]), h = heroAt(2.2), A = { x: h.x + 0.2, y: 2.2, z: h.z };
        fly(d, A, () => heroAt(0.9), 0.3, 0.3, null, (B) => { burst(B.x, B.y, B.z, { n: 6, c: 0xff6080, c1: 0xb01030, shape: 'feather', speed: 1.2, life: 0.4, size: 0.07 }); }, { face: false }); });
    }
  });

  /* 14 皇帝的命令權杖:每房間第一次控場,普通敵人多定身 —— 一根頂端是生命之符(☥)的權杖;
     發動時權杖從天上直直立在那隻怪面前、杖尾敲地,怪的腳下浮出一個金色方框(四角各一根石樁)把怪框住 */
  D('emperorRod', {
    z: '頂端生命之符(☥)的權杖從天立在怪面前、杖尾敲地 → 怪腳下浮出金色方框、四角各一根石樁把怪框住',
    c: 0xf2c85a, c1: 0xb03020, arrive: 'drop',
    model: () => { const g = group(), gm = M.gold({ c: 0xe0b040 }); g.add(mesh(cyl('emS', 0.03, 0.035, 1, 10), gm)); g.add(mesh(box('emBar', 0.24, 0.04, 0.04), gm, [0, 0.55, 0])); g.add(mesh(box('emBar2', 0.04, 0.16, 0.04), gm, [0, 0.62, 0]));
      g.add(mesh(tor('emLoop', 0.08, 0.02, 6, 16), gm, [0, 0.78, 0])); g.add(mesh(sph('emG', 0.04, 8, 6), solid({ c: 0xb02020, e: 0xff4040, metal: 0.3, rimK: 0.8, I: 1, glow: 0.2 }), [0, 0.55, 0.03])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.9; },
    fire(c) {
      const p = tp(c), s = c.sc;
      if (ok()) { const g = this.model(c); atPt(g, 1.2, p, 0, (t) => { const e = p.e && alive(p.e) ? p.e : null, b = at(e ? e.x : p.x, e ? e.z : p.z, face() + Math.PI, 0.9); g.position.set(b.x, lerp(3, 0.55 * s, ease.inQ(seg(t, 0, 0.15))), b.z); g.scale.setScalar(s * 0.9); }, { out: 0.3 }); }
      later(0.15, () => { X.shake && X.shake(0.05); if (!ok(2)) return; const fr = group(), gm = M.gold({ c: 0xd8b040 }), r = 0.75 * s / BIG;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, z]) => fr.add(mesh(box('emF', x ? 0.05 : 2 * r, 0.04, z ? 0.05 : 2 * r), gm, [x * r, 0.05, z * r])));
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => fr.add(mesh(box('emPost', 0.12, 0.5, 0.12), M.stone({ c: 0x8a7a68 }), [x * r, 0.25, z * r])));
        atPt(fr, 1.2, p, 0, (t) => { fr.position.y = lerp(-0.5, 0, ease.back(seg(t, 0, 0.2))); fr.rotation.y = face(); }, { in: 0, out: 0.3 }); });
    },
    fx: { shock: false }
  });

  /* 15 戀人的雙生戒:塔羅彈打中同一隻怪兩次,飛出追愛光球打另一隻 —— 一金一玫瑰金、互相扣住的兩枚戒指;
     子彈是一顆粉紅心形光球,外面兩枚小戒指互相繞著它轉,後面拖著心形小光點 */
  const heartGeo = () => gc('ex:trHeart', () => { const s0 = new T.Shape(); s0.moveTo(0, -0.18); s0.bezierCurveTo(0.22, -0.02, 0.2, 0.18, 0, 0.08); s0.bezierCurveTo(-0.2, 0.18, -0.22, -0.02, 0, -0.18); const g = new T.ExtrudeGeometry(s0, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }); g.center(); return g; });
  D('twinRing', {
    z: '一金一玫瑰金互扣的雙戒 → 子彈是粉紅心形光球,兩枚小戒指互相繞著它轉 → 後面拖心形小光點',
    c: 0xff9ac8, c1: 0xffe080, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(tor('twrA', 0.2, 0.035, 8, 24), M.gold(), [-0.08, 0, 0], [0, 0.6, 0])); g.add(mesh(tor('twrA', 0.2, 0.035, 8, 24), M.gold({ c: 0xe8908a, e: 0xffc0c0 }), [0.08, 0, 0], [0, -0.6, 0])); return g; },
    idle: (g, t) => { g.rotation.set(t * 0.8, t * 1.3, 0); },
    fire(c) { const s = c.sc; if (ok()) { const p = tp(c), g = this.model(c); atPt(g, 0.6, p, 1.5, (t) => { g.scale.setScalar(s * 0.9); g.rotation.set(t * 4, t * 6, 0); }, { out: 0.2 }); } },
    fx: { bullet(b) { if (!ok()) return; const g = group(mesh(heartGeo(), glow({ c: 0xff8ac0, e: 0xffd0e8, I: 1.7, core: 0.6 })), mesh(tor('twrS', 0.15, 0.015, 5, 16), M.gold(), [0.25, 0, 0]), mesh(tor('twrS', 0.15, 0.015, 5, 16), M.gold({ c: 0xe8908a }), [-0.25, 0, 0]));
        K2.onBullet(b, g, { upd: (t, o) => { faceCam(o.children[0]); o.children[1].position.set(Math.cos(t * 10) * 0.25, Math.sin(t * 10) * 0.12, Math.sin(t * 10) * 0.25); o.children[2].position.set(-Math.cos(t * 10) * 0.25, -Math.sin(t * 10) * 0.12, -Math.sin(t * 10) * 0.25); o.children[1].rotation.y = t * 6; o.children[2].rotation.x = t * 6; if (R() < 0.35) pt({ x: b.x, y: 0.9, z: b.z, vy: 0.3, life: 0.4, c: 0xffb0d8, c1: 0xff5090, shape: 'feather', size: 0.06, I: 1.5 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 8, c: 0xffd0e8, c1: 0xff5090, shape: 'star', speed: 1.8, life: 0.35, size: 0.07 }); } }
  });

  /* 16 戰車的破陣輪:移動時車輪沿路滾,碰到敵人 —— 一個木輻條鐵箍的戰車輪(輪轂上有鐵刺);
     發動時一個戰車輪貼著主角的側邊、沿著前進方向在地上滾,輻條轉成一片模糊,輪後揚起一條塵帶,撞到怪迸出木屑火花 */
  D('chariotWheel', {
    z: '木輻條鐵箍、輪轂帶鐵刺的戰車輪 → 貼主角側邊沿前進方向在地上滾、輻條轉成模糊 → 輪後揚塵、撞怪迸木屑火花',
    c: 0x8a5a30, c1: 0xf2c85a, arrive: 'drop',
    model: () => { const g = group(), wm = M.wood({ c: 0x7a4a24 }), im = M.dark({ c: 0x4a4038, e: 0xffb060, rimK: 0.8 }); g.add(mesh(tor('cwRim', 0.4, 0.035, 6, 32), im)); g.add(mesh(tor('cwFel', 0.36, 0.03, 5, 32), wm));
      for (let i = 0; i < 8; i++) g.add(mesh(box('cwSp', 0.025, 0.72, 0.025), wm, [0, 0, 0], [0, 0, i / 8 * Math.PI])); g.add(mesh(cyl('cwHub', 0.07, 0.07, 0.12, 12), im, [0, 0, 0], [Math.PI / 2, 0, 0])); g.add(mesh(cone('cwSpk', 0.03, 0.18, 6), im, [0, 0, 0.14], [Math.PI / 2, 0, 0])); return g; },
    idle: (g, t) => { g.rotation.set(0, 0.6, -t * 4); },
    fire(c) {
      const s = c.sc, a = face();
      if (ok()) { const g = this.model(c); show(g, 0.7, (t) => { const h = heroAt(0.4 * s, 0.3 + t * 0.8, 0.75); g.position.copy(h); g.rotation.set(0, a + Math.PI / 2, 0); g.rotateZ(-t * 18); g.scale.setScalar(s); if (R() < 0.6) pt({ x: h.x, y: 0.05, z: h.z, vy: 0.5, vx: -Math.sin(a) * 0.8, vz: -Math.cos(a) * 0.8, life: 0.5, c: 0xc8b090, c1: 0x6a5a40, shape: 'smoke', size: 0.12, size1: 0.3 }); }, { in: 0.08, out: 0.2 }); }
      later(0.25, () => { const h = heroAt(0.4, 0.7, 0.75); burst(h.x, 0.4, h.z, { n: lowQ() ? 4 : 8, c: 0xffe0a0, c1: 0x8a5a30, shape: 'shard', speed: 2.5, life: 0.35, size: 0.05, grav: 4 }); });
    },
    fx: { puff: false }
  });

  /* 17 隱者的提燈:身邊 2 秒沒有敵人靠近時,照亮最遠的敵人 —— 一盞六角燈籠(裡面是一顆六芒星光);
     發動時隱者的燈籠在主角手邊舉高,一束窄窄的燈光掃過去落在最遠的那隻怪身上,怪頭上亮起一顆六芒星 */
  D('hermitLamp', {
    z: '裡面是六芒星光的六角燈籠在手邊舉高 → 一束窄燈光掃過去落在最遠的怪身上 → 怪頭上亮起一顆六芒星',
    c: 0xffe080, c1: 0x8090a0, arrive: 'drop',
    starT: () => cvs('hex', 64, 64, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.strokeStyle = '#fff0b0'; g2.fillStyle = 'rgba(255,240,170,0.5)'; g2.lineWidth = 3; g2.shadowColor = '#ffd060'; g2.shadowBlur = 10; [0, Math.PI].forEach(o => { g2.beginPath(); for (let i = 0; i < 3; i++) { const a = o + i / 3 * TAU - Math.PI / 2; g2.lineTo(W / 2 + Math.cos(a) * 26, H / 2 + Math.sin(a) * 26); } g2.closePath(); g2.fill(); g2.stroke(); }); }),
    model() { const g = group(), im = M.dark({ c: 0x4a4440, e: 0xffd070, rimK: 0.6 }); g.add(mesh(cyl('hlCage', 0.16, 0.14, 0.34, 6, true), M.glass({ c: 0xffe8a0, a: 0.35 }))); g.add(mesh(cone('hlTop', 0.19, 0.14, 6), im, [0, 0.24, 0])); g.add(mesh(cyl('hlBot', 0.17, 0.15, 0.05, 6), im, [0, -0.19, 0]));
      g.add(mesh(tor('hlRing', 0.06, 0.012, 4, 10), im, [0, 0.36, 0])); const st = sprite(this.starT(), 0.28, 0xfff0b0); g.add(st); g.add(halo(0xffd060, 0.8, 0.5)); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.6; g.position.y = Math.sin(t * 2) * 0.04; },
    fire(c) {
      const foes = (G.enemies || []).filter(alive), pp = P(), s = c.sc, far = c.e && alive(c.e) ? c.e : foes.sort((a, b) => Math.hypot(b.x - pp.x, b.z - pp.z) - Math.hypot(a.x - pp.x, a.z - pp.z))[0];
      if (ok()) { const g = this.model(c); show(g, 1.1, () => { followHero(g, 1.6, 0.2, 0.4); g.scale.setScalar(s * 0.7); }, { out: 0.3 }); }
      if (!far) return; const y = eh(far) + 0.7;
      later(0.2, () => { const h = heroAt(1.6, 0.2, 0.4); if (ok()) { const dx = far.x - h.x, dz = far.z - h.z, L = Math.hypot(dx, dz), bm = mesh(cyl('hlBeam', 0.02, 0.35, 1, 10, true), add(new T.MeshBasicMaterial({ color: 0xffe8a0, opacity: 0.25, side: T.DoubleSide })));
          show(bm, 0.7, (t) => { const q = ease.out(seg(t, 0, 0.25)); bm.position.set(h.x + dx * q / 2, lerp(1.6, y, 0.5), h.z + dz * q / 2); bm.scale.set(1, L * q + 0.01, 1); bm.lookAt(far.x, y, far.z); bm.rotateX(Math.PI / 2); bm.material.opacity = 0.25 * (1 - seg(t, 0.45, 0.7)); }, { in: 0, out: 0 }); }
        later(0.25, () => { if (ok()) { const st = sprite(this.starT(), 0.55, 0xfff0b0); show(st, 1.3, () => { st.position.set(far.x, eh(far) + 0.8, far.z); st.material.rotation += 0.02; }, { in: 0.15, out: 0.3 }); } }); });
    },
    fx: { shock: false }
  });

  /* 18 命運之輪輪軸:連續擲出最少段數 2 次就保底 —— 一根黃銅輪軸,兩端各一個齒輪、中間一個棘輪爪;
     發動時兩個齒輪咬合轉動、棘爪「喀」一聲卡進齒裡(火花一閃),一圈齒狀光環往外一推 */
  D('wheelAxle', {
    z: '兩端齒輪、中間棘輪爪的黃銅輪軸 → 齒輪咬合轉動、棘爪「喀」卡進齒裡火花一閃 → 一圈齒狀光環往外推',
    c: 0xc89040, c1: 0xfff0b0, arrive: 'drop',
    gear: (r, n, key) => gc('ex:waG' + key, () => { const s0 = new T.Shape(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU, rr = i % 2 ? r : r * 0.82; i ? s0.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s0.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } const h = new T.Path(); h.absarc(0, 0, r * 0.25, 0, TAU, true); s0.holes.push(h); const g = new T.ExtrudeGeometry(s0, { depth: 0.04, bevelEnabled: false }); g.center(); return g; }),
    model() { const g = group(), bm = M.gold({ c: 0xb88838, rimK: 0.8, glow: 0.05 }); g.add(mesh(cyl('waAx', 0.03, 0.03, 0.7, 10), bm, [0, 0, 0], [0, 0, Math.PI / 2]));
      const A = mesh(this.gear(0.22, 12, 'a'), bm, [-0.3, 0, 0], [0, Math.PI / 2, 0]), B = mesh(this.gear(0.15, 9, 'b'), bm, [0.3, 0, 0], [0, Math.PI / 2, 0]); g.add(A, B); g.userData.A = A; g.userData.B = B;
      g.add(mesh(box('waPawl', 0.04, 0.16, 0.04), M.silver(), [0, 0.12, 0], [0, 0, 0.5])); return g; },
    idle: (g, t) => { g.rotation.y = 0.5 + Math.sin(t) * 0.3; g.userData.A.rotation.x = t * 2; g.userData.B.rotation.x = -t * 2.9; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); above(g, 0.9, 2.3, (t) => { g.scale.setScalar(s * 0.9); g.rotation.y = face() + Math.PI / 2; const q = Math.min(t, 0.35); g.userData.A.rotation.x = q * 12; g.userData.B.rotation.x = -q * 17; }, { out: 0.25 }); }
      later(0.35, () => { const h = heroAt(2.3); burst(h.x, 2.42, h.z, { n: lowQ() ? 5 : 10, c: 0xffffff, c1: 0xffb040, shape: 'spark', speed: 3, life: 0.25, size: 0.05, stretch: 2 }); light(h.x, h.z, 0xffd070, 1, 0.15);
        if (ok()) { const gr = mesh(this.gear(1, 24, 'big'), glow({ c: 0xffb040, e: 0xffe0a0, I: 0.7, rim: 2.4, core: 0 })); show(gr, 0.5, (t) => { const hh = heroAt(0.1); gr.position.copy(hh); gr.rotation.set(-Math.PI / 2, 0, t * 2); gr.scale.set(lerp(0.4, 1.6, ease.out(t / 0.5)) * s / BIG, lerp(0.4, 1.6, ease.out(t / 0.5)) * s / BIG, 0.3); fadeEn(gr.material, 1 - seg(t, 0.2, 0.5)); }, { in: 0, out: 0 }); } });
    }
  });

  /* 19 倒吊人的繩結:站著不動 1 秒後施法,這一招段數 +1 —— 一個編得很緊的繩結(像一個三葉結);
     發動時一條繩子從上方垂下、在主角頭上打成一個結並收緊,結的背後亮起一圈淡金色的光暈(倒吊人頭上的光圈) */
  D('hangedKnot', {
    z: '編得很緊的三葉繩結 → 一條繩從上方垂下、在主角頭上打結收緊 → 結背後亮起一圈淡金光暈(倒吊人的光圈)',
    c: 0xc8a070, c1: 0xfff0b0, arrive: 'form',
    model: () => { const g = group(), m = std({ color: 0xb89060, roughness: 0.95 }); g.add(mesh(gc('hkKnot', () => new T.TorusKnotGeometry(0.2, 0.05, 80, 8, 2, 3)), m)); g.userData.mats = [m]; return g; },
    idle: (g, t) => { g.rotation.set(t * 0.6, t * 1.1, 0); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const rope = mesh(cyl('hkRope', 0.02, 0.02, 1, 6), std({ color: 0xb89060, roughness: 1 })); show(rope, 0.9, (t) => { const h = heroAt(0); const L = 2.5 * ease.out(seg(t, 0, 0.25)); rope.position.set(h.x, 4.8 - L / 2, h.z); rope.scale.set(1, L + 0.01, 1); }, { out: 0.25 }); }
      later(0.22, () => { if (ok()) { const g = this.model(c); above(g, 0.75, 2.3, (t) => { g.scale.setScalar(s * lerp(1.4, 0.8, ease.out(seg(t, 0, 0.3)))); g.rotation.set(0, t * 3, 0); }, { in: 0.05, out: 0.25 }); }
        if (ok()) { const hl = new T.Mesh(tor('hkHalo', 0.5, 0.025, 4, 32), glow({ c: 0xffe8a0, e: 0xffffff, I: 1.1 })); show(hl, 0.8, (t) => { followHero(hl, 2.3, -0.1, 0); faceCam(hl); hl.scale.setScalar(s * 0.9 * ease.out(seg(t, 0.15, 0.4))); }, { in: 0, out: 0.3 }); } });
    }
  });

  /* 20 死神的黑曜鐮:擊殺留下靈魂印記,撿到後多射 2 枚骨刃 —— 一把黑曜石刃、骨柄的長鐮(刃面映著紫光);
     撿到靈魂時一縷紫色魂火被鐮刀吸進刃裡;子彈是兩片旋轉的月牙骨刃,後面拖著暗紫魂煙 */
  D('obsidianScythe', {
    z: '黑曜石刃、骨柄長鐮(刃映紫光)把紫色魂火吸進刃裡 → 子彈是兩片旋轉的月牙骨刃、拖著暗紫魂煙',
    c: 0x2a1a3a, c1: 0x9050d0, arrive: 'drop',
    blade: () => mesh(gc('ex:osB', () => { const s0 = new T.Shape(); s0.absarc(0, 0, 0.4, 0.2, Math.PI - 0.2, false); s0.absarc(0, -0.1, 0.33, Math.PI - 0.3, 0.3, true); const g = new T.ExtrudeGeometry(s0, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 }); g.center(); return g; }), solid({ c: 0x1a1020, e: 0xa060ff, h: 0xe0c0ff, metal: 0.7, rimK: 1, I: 1.1, glow: 0.15 })),
    model() { const g = group(); g.add(mesh(cyl('osH', 0.025, 0.03, 1.1, 8), std({ color: 0xe8dcc8, roughness: 0.6 }))); const b = this.blade(); b.position.set(0.22, 0.55, 0); b.rotation.z = -0.3; g.add(b); return g; },
    idle: (g, t) => { g.rotation.set(0, t * 0.9, 0.2); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); above(g, 0.8, 1.9, (t) => { g.scale.setScalar(s * 0.75); g.rotation.set(0, face(), -0.6 + Math.sin(seg(t, 0, 0.4) * Math.PI) * 0.9); }, { out: 0.25 }); }
      for (let i = 0; i < (lowQ() ? 4 : 8); i++) { const h = heroAt(0.6), a = R() * TAU; pt({ x: h.x + Math.sin(a) * 1.4, y: 0.6, z: h.z + Math.cos(a) * 1.4, cx: h.x, cz: h.z, radial: -2, vy: 2, life: 0.55, c: 0xc080ff, c1: 0x401060, shape: 'ember', size: 0.12, size1: 0.03, I: 1.6, delay: i * 0.03 }); }
    },
    fx: { bullet(b) { if (!ok()) return; const bl = SIG.obsidianScythe.blade(), g = group(bl); bl.material.uniforms && (bl.material.uniforms.uDis.value = 0); bl.material = solid({ c: 0xe8dcc8, e: 0xb080ff, h: 0xffffff, metal: 0.1, rimK: 0.8, I: 1, glow: 0.1 });
        K2.onBullet(b, g, { upd: (t, o) => { bl.rotation.set(-Math.PI / 2, 0, t * 20); bl.scale.setScalar(1.1); if (R() < 0.5) pt({ x: b.x, y: 0.9, z: b.z, vy: 0.2, life: 0.45, c: 0x8050c0, c1: 0x200830, shape: 'smoke', size: 0.12, size1: 0.25, I: 0.9 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 7, c: 0xf0e8f8, c1: 0x7040b0, shape: 'shard', speed: 2.2, life: 0.35, size: 0.06 }); } }
  });

  /* 21 節制的雙色瓶:連續施放不同元素的技能,生成調和區 —— 一紅一藍兩個長頸玻璃瓶,一瓶的水正倒進另一瓶;
     地形是一圈紅藍兩色液體互相環繞、慢慢混成紫色的調和池,邊上兩道液流像兩條緞帶互繞 */
  D('twoVials', {
    z: '一紅一藍長頸玻璃瓶互相倒水 → 地形是紅藍兩色液體互繞、慢慢混成紫色的調和池 → 邊上兩道液流緞帶互繞',
    c: 0xc0a0ff, c1: 0xff6060, arrive: 'form',
    vial: (cc) => { const g = group(mesh(lathe('tvV', [[0, -0.2], [0.11, -0.18], [0.13, -0.05], [0.05, 0.06], [0.035, 0.22], [0.045, 0.24]], 18), M.glass({ c: 0xd8e8f0, a: 0.45 }))); g.add(mesh(lathe('tvL', [[0, -0.19], [0.1, -0.17], [0.11, -0.07], [0, -0.07]], 18), glow({ c: cc, e: 0xffffff, I: 1.3, flow: 3 }))); return g; },
    model() { const g = group(), A = this.vial(0xff4040), B = this.vial(0x4080ff); A.position.set(-0.2, 0.12, 0); A.rotation.z = -0.9; B.position.set(0.18, -0.08, 0); g.add(A, B);
      g.add(mesh(tube('tvPour', [[-0.04, 0.24, 0], [0.06, 0.2, 0], [0.16, 0.1, 0], [0.18, 0.02, 0]], 0.012, 5), glow({ c: 0xc060ff, e: 0xffffff, I: 1.4, flow: 6 }))); return g; },
    idle: (g, t) => { g.rotation.y = Math.sin(t * 0.8) * 0.6; },
    fire(c) {
      const s = c.sc; if (ok()) { const g = this.model(c); above(g, 1, 2.3, () => g.scale.setScalar(s * 0.8)); }
    },
    fx: { zoneLook(z) { if (!z || !z.mesh) return; later(0, () => { const life = Math.max(0.8, z.life || 2); decal(z.x, z.z, z.r * 1.05, 3, { c: 0xa070e0, life, I: 0.8 });
      [0xff4040, 0x4080ff].forEach((cc, i) => { if (!ok()) return; const rb = mesh(tor('tvRib', z.r * 0.9, 0.04, 4, 40, Math.PI * 1.2), glow({ c: cc, e: 0xffffff, I: 1.3, flow: 4 })); show(rb, life, (t) => { rb.position.set(z.x, 0.15 + Math.sin(t * 3 + i * 3) * 0.06, z.z); rb.rotation.set(-Math.PI / 2, 0, t * (i ? -1.8 : 1.8) + i * Math.PI); }, { in: 0.2, out: 0.4 }); });
      for (let i = 0; i < (lowQ() ? 3 : 8); i++) pt({ x: z.x + rnd(-z.r, z.r) * 0.6, y: 0.1, z: z.z + rnd(-z.r, z.r) * 0.6, vy: 0.6, life: 0.9, c: 0xe0c0ff, c1: 0x8040c0, shape: 'bubble', size: 0.07, delay: i * 0.15 }); }); } }
  });

  /* 22 惡魔的鎖鏈契約:命中機率鎖住兩個敵人,一邊受傷另一邊承受 30% —— 一段黑鐵鎖鏈,中間一節是帶角的鎖扣;
     鎖上時兩隻怪之間拉起一條燒紅的黑鐵鏈,鏈中間浮一個倒五角的契約印;一邊被打,鏈子上一道紅光跑到另一邊 */
  D('devilChain', {
    z: '中間一節帶角鎖扣的黑鐵鏈 → 兩隻怪之間拉起燒紅的鐵鏈、鏈中間浮契約印 → 一邊被打,一道紅光沿鏈跑到另一邊',
    c: 0x3a2020, c1: 0xff4030, arrive: 'drop',
    model: () => { const g = group(), im = M.dark({ c: 0x2a2020, e: 0xff4030, rimK: 0.8 }); for (let i = 0; i < 6; i++) g.add(mesh(tor('dcL', 0.07, 0.022, 6, 12), im, [0, -0.35 + i * 0.13, 0], [0, i % 2 ? Math.PI / 2 : 0, 0], [1, 1.4, 1]));
      g.add(mesh(box('dcLock', 0.16, 0.14, 0.06), im, [0, 0.1, 0])); [-1, 1].forEach(sd => g.add(mesh(cone('dcHorn', 0.025, 0.12, 6), im, [sd * 0.06, 0.22, 0], [0, 0, -sd * 0.4]))); return g; },
    idle: (g, t) => { g.rotation.set(0, t, Math.sin(t * 2) * 0.2); },
    fire(c) {
      const R0 = G.ownedRelic && G.ownedRelic('devilChain'), L = R0 && R0.st && R0.st.link && R0.st.link.until > G.time ? R0.st.link : null;
      let a = L ? L.a : (c.e && alive(c.e) ? c.e : nearest(P().x, P().z, 9)), b = L ? L.b : (a ? (G.enemies || []).filter(e => e !== a && alive(e)).sort((x, y) => Math.hypot(x.x - a.x, x.z - a.z) - Math.hypot(y.x - a.x, y.z - a.z))[0] : null);
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(c.sc * 0.8)); }
      if (!a || !b) return;
      if (X.chain && ok(2)) X.chain(() => v3(a.x, eh(a), a.z), () => v3(b.x, eh(b), b.z), { c: 0x3a2a2a, e: 0xff4030, n: lowQ() ? 8 : 14, life: 1.6, sag: 0.3, lr: 0.1 });
      if (ok()) sig('⛧', 0, 0, 0, { c: 0xff4030, e: 0xffa080, s: 0.5, life: 1.3, rise: 0.1, I: 1.3, follow: () => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }) });
      for (let i = 0; i < (lowQ() ? 3 : 6); i++) later(0.1 + i * 0.05, () => { const q = i / 5; pt({ x: lerp(a.x, b.x, q), y: lerp(eh(a), eh(b), q) - Math.sin(q * Math.PI) * 0.3, z: lerp(a.z, b.z, q), life: 0.3, c: 0xffa060, c1: 0xff2010, shape: 'spark', size: 0.12, I: 2 }); });
    },
    fx: { zap: false }
  });

  /* 23 星星的許願瓶:星體類技能命中後留下星塵,撿到回能量 —— 一個軟木塞小玻璃瓶,裡面裝著會發光的星砂;
     發動時瓶子在怪上方一倒,一道星砂灑下、在地上聚成一小撮閃爍的星塵(就是要撿的那一份) */
  D('wishBottle', {
    z: '軟木塞小玻璃瓶(裝著發光星砂)在怪上方一倒 → 一道星砂灑下 → 地上聚成一小撮閃爍星塵(要撿的那一份)',
    c: 0xa0d0ff, c1: 0xfff0a0, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(lathe('wbB', [[0, -0.22], [0.14, -0.2], [0.16, -0.05], [0.1, 0.1], [0.05, 0.16], [0.05, 0.22]], 18), M.glass({ c: 0xd0e8ff, a: 0.4 })));
      g.add(mesh(cyl('wbCork', 0.045, 0.04, 0.08, 10), M.wood({ c: 0xb08850 }), [0, 0.26, 0])); for (let i = 0; i < 8; i++) g.add(mesh(oct('wbStar', 0.025, 1), glow({ c: 0xfff0a0, e: 0xffffff, I: 1.8 }), [rnd(-0.08, 0.08), -0.16 + rnd(0, 0.1), rnd(-0.08, 0.08)])); return g; },
    idle: (g, t) => { g.rotation.set(0.3, t * 1.2, 0); },
    fire(c) {
      const p = tp(c), s = c.sc;
      if (ok()) { const g = this.model(c); atPt(g, 0.8, p, 2.4, (t) => { g.scale.setScalar(s); g.rotation.set(0, face(), Math.min(1, t / 0.25) * 2.4); }, { out: 0.2 }); }
      for (let i = 0; i < (lowQ() ? 6 : 14); i++) later(0.2 + i * 0.02, () => pt({ x: p.x + rnd(-0.1, 0.1), y: 2.1, z: p.z + rnd(-0.1, 0.1), vy: -3, vx: rnd(-0.3, 0.3), vz: rnd(-0.3, 0.3), life: 0.6, c: 0xfff0a0, c1: 0xa0c0ff, shape: 'star', size: 0.07, I: 1.8 }));
      later(0.6, () => { burst(p.x, 0.15, p.z, { n: 6, c: 0xffffff, c1: 0xfff0a0, shape: 'star', speed: 0.5, life: 0.8, size: 0.1 }); decal(p.x, p.z, 0.4, 5, { c: 0xfff0c0, life: 1 }); });
    }
  });

  /* 24 太陽的金羽:火/光塔羅連續命中 4 次,下一擊引發耀斑 —— 一根金色的大羽毛(羽枝末端燒成橘紅);
     耀斑時怪身上冒出一顆小太陽,太陽表面噴出幾道弧形的日珥(火焰拱圈),接著一圈金色衝擊炸開到 2.2 公尺 */
  D('sunFeather', {
    z: '羽枝末端燒成橘紅的金色大羽毛 → 怪身上冒出一顆小太陽、表面噴出幾道弧形日珥 → 一圈金色衝擊炸到 2.2 公尺',
    c: 0xffc040, c1: 0xff5010, arrive: 'drop',
    model: () => { const L = [], g = group(mesh(plane('sfF', 0.3, 1.05), K2.featherM ? K2.featherM(0xffc040, L) : std({ color: 0xffc040, side: T.DoubleSide }, L))); g.add(mesh(cyl('sfShaft', 0.012, 0.005, 1.05, 5), M.gold())); g.userData.mats = L; return g; },
    idle: (g, t) => { g.rotation.set(0, t * 1.3, Math.sin(t * 2) * 0.3); },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      if (ok()) { const sun = mesh(sph('sfSun', 0.35, 20, 14), glow({ c: 0xff8020, e: 0xffe080, I: 1.3, core: 0.5, flow: 5, ns: 6 })); atPt(sun, 0.55, p, y, (t) => { sun.scale.setScalar(s * 0.8 * ease.back(seg(t, 0, 0.2))); sun.rotation.y = t * 2; }, { out: 0.2 }); }
      if (!lowQ()) for (let i = 0; i < 4; i++) later(0.08 + i * 0.05, () => { if (!ok()) return; const a = i / 4 * TAU + R(), pr = mesh(tor('sfProm', 0.3, 0.03, 4, 16, Math.PI), glow({ c: 0xff6010, e: 0xffd080, I: 1.6, flow: 5 })); atPt(pr, 0.4, p, y, (t) => { pr.rotation.set(0, a, 0); pr.scale.setScalar(s * 0.9 * (0.6 + t)); fadeEn(pr.material, 1 - seg(t, 0.2, 0.4)); }, { in: 0.05, out: 0 }); });
      later(0.3, () => { ring(p.x, p.z, 2.2, { c: 0xffc040, life: 0.45, w: 0.1, I: 1.2 }); burst(p.x, y, p.z, { n: lowQ() ? 8 : 16, c: 0xffe080, c1: 0xff4000, shape: 'ember', speed: 5, life: 0.45, size: 0.08, el: 0.3 }); light(p.x, p.z, 0xffa030, 1.6, 0.3); });
    }
  });

  /* 25 命運之輪的軸心:每用掉幾張牌,下一招的段數擲兩次取高的 —— 命運之輪的中心盤(外圈刻 T·A·R·O 四個字、中間八輻);
     發動時一個大大的命運之輪在主角背後轉起來,轉兩圈、停兩次,第二次指針停在頂端時亮一下(取高的那一次) */
  const wheelT = () => cvs('fortune', 256, 256, (g2, W, H) => { g2.clearRect(0, 0, W, H); const c0 = W / 2; g2.strokeStyle = '#f0c850'; g2.lineWidth = 8; g2.beginPath(); g2.arc(c0, c0, 118, 0, TAU); g2.stroke(); g2.lineWidth = 4; g2.beginPath(); g2.arc(c0, c0, 84, 0, TAU); g2.stroke();
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g2.beginPath(); g2.moveTo(c0 + Math.cos(a) * 20, c0 + Math.sin(a) * 20); g2.lineTo(c0 + Math.cos(a) * 84, c0 + Math.sin(a) * 84); g2.stroke(); }
    g2.fillStyle = '#ffe090'; g2.font = 'bold 30px serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; ['T', 'A', 'R', 'O'].forEach((ch, i) => { const a = i / 4 * TAU - Math.PI / 2; g2.fillText(ch, c0 + Math.cos(a) * 101, c0 + Math.sin(a) * 101); }); });
  D('wheelHub', {
    z: '外圈刻 T·A·R·O、中間八輻的命運之輪中心盤 → 大命運之輪在主角背後轉起來,轉兩圈停兩次 → 第二次指針停在頂端亮一下',
    c: 0xf0c850, c1: 0x8060d0, arrive: 'form',
    model: () => { const g = group(); g.add(flat(wheelT(), 0.8, 0xffe8a0)); g.add(mesh(cyl('whHub', 0.08, 0.08, 0.05, 16), M.gold(), [0, 0, 0], [Math.PI / 2, 0, 0])); return g; },
    idle: (g, t) => { faceCam(g); g.children[0].rotation.z = t * 1.5; },
    fire(c) {
      const s = c.sc;
      if (!ok(2)) return; const W = flat(wheelT(), 2.2 * s / BIG, 0xffe8a0, 0.85), pin = mesh(cone('whPin', 0.08, 0.22, 3), M.gold({ c: 0xffd060 }));
      show(W, 1.3, (t) => { const h = heroAt(1.8, -0.6); W.position.copy(h); faceCam(W); const sp = t < 0.5 ? ease.out(t / 0.5) * 4 : t < 0.65 ? 4 : 4 + ease.out(seg(t, 0.65, 1.1)) * 3.5; W.rotateZ(-sp); }, { in: 0.15, out: 0.3 });
      show(pin, 1.3, (t) => { const h = heroAt(1.8 + 1.15 * s / BIG, -0.6); pin.position.copy(h); faceCam(pin); pin.rotateZ(Math.PI); pin.scale.setScalar(s * 0.8); }, { in: 0.15, out: 0.3 });
      [0.5, 1.1].forEach((d, i) => later(d, () => { const h = heroAt(1.8 + 1.15 * c.sc / BIG, -0.6); burst(h.x, h.y, h.z, { n: i ? 12 : 5, c: 0xffffff, c1: i ? 0xffd060 : 0xa090d0, shape: 'star', speed: 1.8, life: 0.35, size: 0.07 }); }));
    }
  });

  /* 26 魔術師的發光高帽:魔術師的彈命中後分裂 —— 一頂黑色絲綢高帽(帽帶是一圈發光的金邊);
     命中時一頂高帽在怪的位置翻過來、帽口朝天,幾張發光的撲克牌(♠♥♦♣)從帽子裡噴出,就是分裂出去的那幾顆 */
  const suitT = (ch, col) => cvs('suit' + ch, 64, 96, (g2, W, H) => { g2.fillStyle = '#fbf8f0'; g2.fillRect(0, 0, W, H); g2.strokeStyle = '#d8b050'; g2.lineWidth = 3; g2.strokeRect(3, 3, W - 6, H - 6); g2.fillStyle = col; g2.font = 'bold 44px serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(ch, W / 2, H / 2 + 2); });
  D('magicHat', {
    z: '金邊帽帶發光的黑絲綢高帽在怪的位置翻過來 → 帽口朝天噴出發光撲克牌(♠♥♦♣)→ 分裂出去的就是這些牌',
    c: 0x1a1a24, c1: 0xffd060, arrive: 'drop',
    model: () => { const g = group(), hm = solid({ c: 0x14141c, e: 0x6050a0, h: 0xc0c0ff, metal: 0.3, rimK: 0.7, I: 0.9, glow: 0.02 }); g.add(mesh(cyl('mhTop', 0.2, 0.19, 0.42, 22), hm, [0, 0.2, 0])); g.add(mesh(cyl('mhBrim', 0.34, 0.34, 0.025, 26), hm));
      g.add(mesh(cyl('mhBand', 0.202, 0.2, 0.07, 22, true), glow({ c: 0xffd060, e: 0xffffff, I: 1.5 }), [0, 0.06, 0])); return g; },
    idle: (g, t) => { g.rotation.set(0.2, t * 1.3, 0); },
    fire(c) {
      const p = tp(c), s = c.sc;
      if (ok()) { const g = this.model(c); atPt(g, 0.65, p, 1.2, (t) => { g.scale.setScalar(s * 0.75); g.rotation.set(Math.PI * ease.out(seg(t, 0, 0.2)), t * 3, 0); }, { out: 0.2 }); }
      later(0.2, () => { burst(p.x, 1.2, p.z, { n: lowQ() ? 5 : 12, c: 0xffffff, c1: 0xffd060, shape: 'star', speed: 2, life: 0.4, size: 0.07, el: 1.2, elS: 0.5 });
        /* 帽子裡噴出一把撲克牌,往上往外散成扇形(跟子彈分裂出去的方向一樣散) */
        const SU = [['♠', '#202028'], ['♥', '#d02030'], ['♦', '#d02030'], ['♣', '#202028']];
        for (let i = 0; i < (lowQ() ? 3 : 7); i++) { if (!ok()) continue; const su = SU[i % 4], cd = mesh(plane('mhCard', 0.26, 0.38), new T.MeshBasicMaterial({ map: suitT(su[0], su[1]), side: T.DoubleSide, transparent: true })), a = i / 7 * TAU + rnd(-0.2, 0.2), sp = rnd(1.6, 2.4);
          show(cd, 0.75, (t) => { const q = ease.out(seg(t, 0, 0.6)); cd.position.set(p.x + Math.sin(a) * sp * q, 1.2 + Math.sin(q * Math.PI) * 0.9, p.z + Math.cos(a) * sp * q); cd.rotation.set(t * 9, a, t * 6, 'YXZ'); cd.scale.setScalar(s * 0.9); cd.material.opacity = 1 - seg(t, 0.5, 0.75); }, { in: 0.05, out: 0 }); } });
    },
    fx: { bullet(b) { if (!ok()) return; const S0 = [['♠', '#202028'], ['♥', '#d02030'], ['♦', '#d02030'], ['♣', '#202028']][(Math.abs((b.ang || 0) * 10) | 0) % 4], cd = mesh(plane('mhCard', 0.26, 0.38), new T.MeshBasicMaterial({ map: suitT(S0[0], S0[1]), side: T.DoubleSide, transparent: true }));
        const g = group(cd, halo(b.color || 0xffd060, 0.6, 0.6)); K2.onBullet(b, g, { upd: (t) => { cd.rotation.set(-Math.PI / 2 + Math.sin(t * 12) * 0.5, 0, t * 15); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 6, c: 0xffffff, c1: b.color || 0xffd060, shape: 'star', speed: 2, life: 0.3, size: 0.06 }); } }
  });

  /* 27 時間之神的沙漏:世界牌的時間停止延長 —— 一座帶翅膀支架的天文沙漏(上下兩個玻璃球、外框是黃銅星環);
     發動時地上鋪開一面巨大的羅馬數字鐘面,兩根指針倒著轉,空中的塵粒全部停住不動 */
  const clockT = () => cvs('roman', 256, 256, (g2, W, H) => { g2.clearRect(0, 0, W, H); const c0 = W / 2; g2.strokeStyle = '#e8c870'; g2.lineWidth = 5; g2.beginPath(); g2.arc(c0, c0, 120, 0, TAU); g2.stroke(); g2.lineWidth = 2; g2.beginPath(); g2.arc(c0, c0, 96, 0, TAU); g2.stroke();
    g2.fillStyle = '#ffe8a0'; g2.font = 'bold 20px serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((ch, i) => { const a = i / 12 * TAU - Math.PI / 2; g2.fillText(ch, c0 + Math.cos(a) * 108, c0 + Math.sin(a) * 108); }); });
  D('chronosGlass', {
    z: '翅膀支架、黃銅星環外框的天文沙漏 → 地上鋪開巨大的羅馬數字鐘面、兩根指針倒著轉 → 空中塵粒全部停住',
    c: 0xe8c870, c1: 0x80a0ff, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(sph('cgUp', 0.15, 16, 12), M.glass({ c: 0xd8e8ff, a: 0.4 }), [0, 0.16, 0])); g.add(mesh(sph('cgUp', 0.15, 16, 12), M.glass({ c: 0xd8e8ff, a: 0.4 }), [0, -0.16, 0]));
      g.add(mesh(sph('cgSand', 0.1, 12, 8, 0, TAU, Math.PI / 2, Math.PI / 2), glow({ c: 0xffd080, e: 0xffffff, I: 1.2 }), [0, -0.16, 0])); g.add(mesh(tor('cgRing', 0.34, 0.02, 6, 32), M.gold({ c: 0xc8a048 }), [0, 0, 0], [0, Math.PI / 2, 0])); g.add(mesh(tor('cgRing2', 0.3, 0.012, 6, 32), M.gold({ c: 0xc8a048 }), [0, 0, 0], [Math.PI / 2, 0, 0]));
      const w = X.featherWings ? X.featherWings({ c: 0xf0f0ff, c2: 0xd0d8f0, e: 0x8090c0, eI: 0.3, span: 0.7 }) : null; if (w) { w.position.y = 0.05; w.scale.setScalar(0.6); g.add(w); } return g; },
    idle: (g, t) => { g.rotation.y = t * 0.5; g.children[3].rotation.x = t; },
    fire(c) {
      const s = c.sc, h0 = heroAt(0);
      if (ok()) { const g = this.model(c); above(g, 1.4, 2.5, () => g.scale.setScalar(s * 0.8)); }
      if (!ok(3)) return; const cf = flatGround(clockT(), 3.4 * s / BIG, 0xffe8a0, 0.5), hm = mesh(box('cgHand', 0.06, 0.01, 1.3), M.gold({ c: 0xffd070 })), hh = mesh(box('cgHand2', 0.08, 0.01, 0.85), M.gold({ c: 0xffd070 }));
      [hm, hh].forEach(o => o.geometry.translate && 0);
      show(cf, 1.6, (t) => { cf.position.set(h0.x, 0.06, h0.z); cf.material.opacity = 0.5 * (1 - seg(t, 1.2, 1.6)); }, { in: 0.2, out: 0 });
      [hm, hh].forEach((o, i) => { const g = group(o); o.position.z = (i ? 0.85 : 1.3) / 2; show(g, 1.6, (t) => { g.position.set(h0.x, 0.09, h0.z); g.rotation.y = -t * (i ? 1.5 : 6) + i; g.scale.setScalar(s / BIG * 1.5); }, { in: 0.2, out: 0.3 }); });
      for (let i = 0; i < (lowQ() ? 8 : 20); i++) pt({ x: h0.x + rnd(-2, 2), y: rnd(0.4, 2.2), z: h0.z + rnd(-2, 2), life: 1.5, c: 0xd0e0ff, c1: 0x8090c0, shape: 'dot', size: 0.05, I: 1.3, fadeIn: 0.2 });
    }
  });

  /* 28 皇帝的鐵血皇冠:皇帝震地後生成指揮領域 —— 一頂深灰鍛鐵皇冠(五根尖齒、正中一顆紅寶石,完整沒有缺口);
     領域是一個方形的鐵柵地紋(格線 + 四角鐵樁)、中央一個 ♛ 地印,皇冠懸在主角頭上慢慢轉 */
  const gridT = () => cvs('ironGrid', 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.strokeStyle = 'rgba(200,170,90,0.8)'; g2.lineWidth = 3; for (let i = 0; i <= 4; i++) { const v = 8 + i * 28; g2.beginPath(); g2.moveTo(v, 8); g2.lineTo(v, H - 8); g2.moveTo(8, v); g2.lineTo(W - 8, v); g2.stroke(); } g2.lineWidth = 6; g2.strokeRect(6, 6, W - 12, H - 12); });
  D('ironCrown', {
    z: '五尖齒、正中紅寶石的完整鍛鐵皇冠懸在頭上轉 → 領域是方形鐵柵地紋(格線 + 四角鐵樁)→ 中央一個 ♛ 地印',
    c: 0x5a5a60, c1: 0xd02020, arrive: 'drop',
    model: () => { const g = group(), im = M.dark({ c: 0x4a4a52, e: 0xffc060, rimK: 0.7, metal: 0.8 }); g.add(mesh(cyl('icBand', 0.26, 0.26, 0.12, 24, true), im));
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.add(mesh(cone('icSpk', 0.05, 0.2, 4), im, [Math.sin(a) * 0.26, 0.15, Math.cos(a) * 0.26])); } g.add(mesh(oct('icRuby', 0.05, 1.3), solid({ c: 0xb01818, e: 0xff3030, h: 0xffffff, metal: 0.3, rimK: 0.9, I: 1.2, glow: 0.25 }), [0, 0, 0.27])); return g; },
    idle: (g, t) => { g.rotation.set(0.2, t * 0.8, 0); },
    fire(c) { const s = c.sc; if (ok()) { const g = this.model(c); above(g, 1.6, 2.4, (t) => { g.scale.setScalar(s * 0.7); g.rotation.y = t * 1.2; }, { out: 0.35 }); } },
    fx: { zoneLook(z) { if (!z || !z.mesh) return; later(0, () => { const life = Math.max(0.8, z.life || 2); if (!ok(2)) return; const gr = flatGround(gridT(), z.r * 1.7, 0xd8b060, 0.7); show(gr, life, (t) => { gr.position.set(z.x, 0.06, z.z); gr.rotation.z = face(); gr.material.opacity = 0.7 * (0.8 + Math.sin(t * 4) * 0.2); }, { in: 0.2, out: 0.4 });
      if (X.stamp) X.stamp('♛', z.x, z.z, 0.6, { c: 0xffd060, life: Math.min(1.5, life) }); const posts = group(), im = M.dark({ c: 0x3a3a40, e: 0xffa040 }), r = z.r * 0.85; [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, q]) => posts.add(mesh(box('icPost', 0.14, 0.7, 0.14), im, [x * r, 0.35, q * r])));
      show(posts, life, () => { posts.position.set(z.x, 0, z.z); posts.rotation.y = face(); }, { in: 0.2, out: 0.4 }); }); } }
  });

  /* 29 惡魔的契約羊皮紙:施放組合技時付出血,傷害提升 —— 一張邊緣焦黑、撕裂的暗紅羊皮紙(中間一個血色五芒星);
     發動時一滴血從主角身上飛進羊皮紙,五芒星一亮,整張紙從邊緣燒起紫黑色的火,燒成灰往上飄 */
  D('devilScroll', {
    z: '邊緣焦黑撕裂的暗紅羊皮紙(血色五芒星)→ 一滴血從主角飛進紙裡、五芒星一亮 → 整張從邊緣燒起紫黑火、成灰上飄',
    c: 0x6a1010, c1: 0xa040ff, arrive: 'drop',
    paperT: () => cvs('devilP', 128, 160, (g2, W, H) => { g2.fillStyle = '#5a1810'; g2.beginPath(); g2.moveTo(10, 6); for (let x = 10; x <= W - 10; x += 10) g2.lineTo(x, 4 + R() * 8); for (let y = 6; y <= H - 6; y += 12) g2.lineTo(W - 6 - R() * 8, y); for (let x = W - 10; x >= 10; x -= 10) g2.lineTo(x, H - 4 - R() * 8); for (let y = H - 6; y >= 6; y -= 12) g2.lineTo(6 + R() * 8, y); g2.fill(); g2.strokeStyle = '#1a0806'; g2.lineWidth = 6; g2.stroke();
      g2.strokeStyle = '#ff3020'; g2.lineWidth = 3; g2.shadowColor = '#ff2000'; g2.shadowBlur = 8; g2.beginPath(); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * 2 * TAU / 5; g2.lineTo(W / 2 + Math.cos(a) * 34, H / 2 + Math.sin(a) * 34); } g2.stroke(); g2.beginPath(); g2.arc(W / 2, H / 2, 40, 0, TAU); g2.stroke(); }),
    model() { const g = group(), m = std({ map: this.paperT(), side: T.DoubleSide, transparent: true, alphaTest: 0.1, roughness: 1, emissive: 0x3a0806, emissiveIntensity: 0.5 }); const pl = new T.Mesh(new T.PlaneGeometry(0.55, 0.7, 4, 4), m); g.add(pl); g.userData.mats = [m]; return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t) * 0.15); },
    fire(c) {
      const s = c.sc;
      if (!ok()) return; const g = this.model(c); above(g, 1.1, 2.3, (t) => { faceCam(g); g.scale.setScalar(s * 0.8); }, { out: 0.45 });
      later(0.05, () => { if (!ok()) return; const d = mesh(sph('dsDrop', 0.05, 8, 6), glow({ c: 0xc01010, e: 0xff4040, I: 1.6 }), null, null, [1, 1.4, 1]); fly(d, heroAt(0.9), () => heroAt(2.3), 0.25, 0.4, null, null, { face: false }); });
      later(0.32, () => { const h = heroAt(2.3); light(h.x, h.z, 0xff3020, 1.1, 0.2); for (let i = 0; i < (lowQ() ? 6 : 14); i++) pt({ x: h.x + rnd(-0.35, 0.35), y: 2.3 + rnd(-0.4, 0.4), z: h.z + rnd(-0.1, 0.1), vy: rnd(1, 2), life: 0.6, c: 0xc060ff, c1: 0x200010, shape: 'ember', size: 0.1, size1: 0.02, I: 1.6, delay: i * 0.025 }); });
      later(0.7, () => { const h = heroAt(2.3); burst(h.x, 2.3, h.z, { n: lowQ() ? 4 : 8, c: 0x404040, c1: 0x101010, shape: 'smoke', speed: 0.5, life: 0.8, size: 0.12, size1: 0.3, vy0: 1 }); });
    },
    fx: { puff: false }
  });

  /* 30 星星的永恆星塵:星星落地後再召喚小流星 —— 一塊五角星形的水晶碎片,尖端一直往下灑出星砂;
     發動時天上斜斜落下幾顆拖著長尾巴的小流星(藍白核心、金色尾焰),各自在地上炸開一小朵星芒 */
  D('stardust', {
    z: '尖端不停灑星砂的五角星水晶碎片 → 天上斜落幾顆拖長尾巴的小流星(藍白核心、金尾焰)→ 各自落地炸開一小朵星芒',
    c: 0xd0e0ff, c1: 0xffe080, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(ext('sdStar', () => { const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? 0.13 : 0.32; p.push([Math.cos(a) * r, Math.sin(a) * r]); } return shape(p); }, 0.08, 0.03), M.glass({ c: 0xd8e8ff, a: 0.7 }))); g.add(halo(0xa0c0ff, 0.9, 0.6)); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(t * 0.8); if (R() < 0.3) pt({ x: g.getWorldPosition(v3(0, 0, 0)).x, y: g.getWorldPosition(v3(0, 0, 0)).y - 0.3, z: g.getWorldPosition(v3(0, 0, 0)).z, vy: -1, life: 0.5, c: 0xfff0b0, c1: 0xa0c0ff, shape: 'star', size: 0.05, I: 1.6 }); },
    fire(c) {
      const p = tp(c), s = c.sc, n = lowQ() ? 2 : Math.min(6, 3 + (c.lv || 1));
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      for (let i = 0; i < n; i++) later(i * 0.1, () => { if (!ok()) return; const a = R() * TAU, d = 0.6 + R() * 1.2, B = { x: p.x + Math.sin(a) * d, y: 0.1, z: p.z + Math.cos(a) * d }, A = { x: B.x - 1.8, y: 5, z: B.z - 1 }, m = group(mesh(sph('sdM', 0.1, 10, 8), glow({ c: 0xd0e8ff, e: 0xffffff, I: 1.8, core: 0.8 })), halo(0x80a0ff, 0.5, 0.7));
        fly(m, A, B, 0.35, 0, (q) => { for (let j = 0; j < 2; j++) pt({ x: m.position.x, y: m.position.y, z: m.position.z, life: 0.35, c: 0xffe080, c1: 0xff8020, shape: 'ember', size: 0.12, size1: 0.02, I: 1.6 }); }, (b) => { burst(b.x, 0.15, b.z, { n: 8, c: 0xffffff, c1: 0xa0c0ff, shape: 'star', speed: 2, life: 0.35, size: 0.08 }); ring(b.x, b.z, 0.6, { c: 0xd0e0ff, life: 0.3 }); }, { face: false }); });
    },
    fx: { shock: false }
  });

  RS.batch3 = Object.keys(SIG).length;
  if (RS.reg) RS.reg();
});
