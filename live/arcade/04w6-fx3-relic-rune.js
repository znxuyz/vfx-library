/* ============================================
   地下城 · 特效 3.1 · 盧恩流派遺物 30 件(特效庫 vfx-library 0.92 起;第二批)
   ────────────────────────────────────────────
   跟 04w5 同一套掛法(F.RS.sig;04w3 的 fire / gain 先問 K.relicOwn,04r 先問 V.relicOwnFx)。
   每一件自己的核心造型、能量材質、節奏、構圖、觸發演出、粒子運動、消散方式;
   盧恩流派的共同點只到「北歐、刻痕、石與鐵」這個世界觀,沒有共用的完整演出(不是同一塊符文石換字)。
   只改長相,不碰數值、觸發機率、判定。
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
  /* 鏡頭在高處往下看、打在怪身上的東西離鏡頭遠:這一批演出整體放大 1.35 倍(算圖看過才定的) */
  const BIG = 1.35;
  const D = (id, S) => { const f0 = S.fire; if (f0) S.fire = function (c) { return f0.call(this, Object.assign({}, c, { sc: (c.sc || 1) * BIG })); }; SIG[id] = S; };
  /* 在主角頭上方、或目標頭上方擺著的造型 */
  const above = (g, life, y, upd, o) => show(g, life, (t, k) => { followHero(g, y, 0, 0); if (upd) upd(t, k); }, o);
  const atPt = (g, life, p, y, upd, o) => show(g, life, (t, k) => { const e = p.e && alive(p.e) ? p.e : null; g.position.set(e ? e.x : p.x, y, e ? e.z : p.z); if (upd) upd(t, k); }, o);
  /* 刻在物件上的盧恩字(貼圖) */
  const runeTex = (ch, c) => tex('rn:' + ch + c, 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = c; g2.font = 'bold 96px serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.shadowColor = c; g2.shadowBlur = 14; g2.fillText(ch, W / 2, H / 2 + 4); });
  const runePlate = (ch, c, s, op) => { const m = new T.MeshBasicMaterial({ map: runeTex(ch, c), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: op == null ? 1 : op, side: T.DoubleSide }); const p = new T.Mesh(plane('rp', 1, 1), m); p.scale.setScalar(s || 0.4); return p; };

  /* 1 Fehu 豐饒金幣:Fehu 類命中時噴出金幣 —— 帶吊環的青銅薄金牌(bracteate,ᚠ 壓花、牛角紋邊)
     從被打中的怪身上翻轉彈出,落地彈兩下、每次彈起濺金沙,最後平躺閃一下變成地上的金幣 */
  D('fehuCoin', {
    z: '帶吊環的薄金牌(ᚠ 壓花、牛角紋邊)從怪身上翻滾彈出 → 落地彈兩下濺金沙 → 平躺閃一下化成地上的金幣',
    c: 0xd8a030, c1: 0xfff0a0, arrive: 'drop',
    model: () => { const g = group(), gm = M.gold({ c: 0xd8a030 });
      g.add(mesh(cyl('brac', 0.3, 0.3, 0.035, 28), gm, [0, 0, 0], [Math.PI / 2, 0, 0]));
      g.add(mesh(tor('bracRim', 0.3, 0.025, 6, 32), M.gold({ c: 0xb07820 })));
      g.add(mesh(tor('bracLoop', 0.07, 0.02, 6, 14), gm, [0, 0.36, 0]));
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.add(mesh(sph('bracDot', 0.022, 6, 5), gm, [Math.sin(a) * 0.24, Math.cos(a) * 0.24, 0.02])); }
      const r1 = runePlate('ᚠ', '#fff2b0', 0.34); r1.position.z = 0.03; g.add(r1); const r2 = runePlate('ᚠ', '#fff2b0', 0.34); r2.position.z = -0.03; r2.rotation.y = Math.PI; g.add(r2);
      return g; },
    idle: (g, t) => { g.rotation.y = t * 3; g.rotation.x = Math.sin(t * 2) * 0.2; },
    fire(c) {
      const p = tp(c), s = c.sc * 0.55, n = c.get ? 1 : lowQ() ? 1 : 2;
      for (let i = 0; i < n; i++) later(i * 0.08, () => {
        if (!ok()) return; const g = this.model(c), a = rnd(0, TAU), d = rnd(0.8, 1.3), B = { x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d };
        show(g, 1.15, (t) => {
          const q = seg(t, 0, 0.75), hop = Math.abs(Math.sin(q * Math.PI * 2.5)) * (1 - q) * 1.3;
          g.position.set(lerp(p.x, B.x, ease.out(q)), 0.18 + hop, lerp(p.z, B.z, ease.out(q)));
          g.rotation.set(q < 1 ? t * 14 : Math.PI / 2, a, 0, 'YXZ'); g.scale.setScalar(s);
          if (!g.userData.h1 && q > 0.4) { g.userData.h1 = 1; burst(g.position.x, 0.1, g.position.z, { n: 7, c: 0xfff0a0, c1: 0xc08020, shape: 'ember', speed: 1.6, life: 0.4, size: 0.05, grav: 4, el: 0.9 }); }
          if (!g.userData.h2 && q >= 1) { g.userData.h2 = 1; burst(g.position.x, 0.12, g.position.z, { n: 10, c: 0xffffff, c1: 0xffd060, shape: 'star', speed: 1.2, life: 0.35, size: 0.08 }); }
        }, { in: 0.05, out: 0.25 });
      });
    }
  });

  /* 2 Isa 永凍刻痕:Isa 命中已減速的敵人追加凍結 —— Isa 就是一豎:一根筆直的冰柱(上面刻三道橫槽)
     從天上直直插進怪的腳邊,地面沿著插入點裂出一條直線冰紋,怪的腳被一圈冰殼包住 0.4 秒 */
  D('isaNotch', {
    z: '刻三道橫槽的筆直冰柱從天直插怪腳邊 → 地面裂出一條直線冰紋 → 腳下一圈冰殼 0.4 秒後碎掉',
    c: 0x9ad8ff, c1: 0xe8faff, arrive: 'drop',
    model: () => { const g = group(), im = M.ice({ c: 0xa8e0ff });
      g.add(mesh(cyl('isa', 0.07, 0.05, 1.3, 6), im)); g.add(mesh(cone('isaTip', 0.07, 0.25, 6), im, [0, -0.77, 0], [Math.PI, 0, 0]));
      for (let i = 0; i < 3; i++) g.add(mesh(tor('isaN', 0.075, 0.012, 4, 6), glow({ c: 0x60c0ff, e: 0xffffff, I: 1.4 }), [0, 0.3 - i * 0.18, 0], [Math.PI / 2, 0, 0]));
      return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; },
    fire(c) {
      const p = tp(c), s = c.sc * 0.8, a = rnd(0, TAU);
      if (ok()) { const g = this.model(c); atPt(g, 0.9, p, 0, (t) => { const q = ease.inQ(seg(t, 0, 0.16)); g.position.y = lerp(4.2, 0.55, q); g.scale.setScalar(s); g.rotation.z = 0.08; }, { out: 0.3 }); }
      later(0.16, () => {
        X.shake && X.shake(0.06);
        if (ok()) { const crack = new T.Mesh(plane('isaCr', 1, 1), add(new T.MeshBasicMaterial({ map: tex('isaCrack', 256, 32, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.strokeStyle = '#e8faff'; g2.lineWidth = 3; g2.shadowColor = '#80d0ff'; g2.shadowBlur = 8; g2.beginPath(); g2.moveTo(0, H / 2); for (let x = 0; x <= W; x += 16) g2.lineTo(x, H / 2 + (R() - 0.5) * 10); g2.stroke(); }), color: 0xbfeaff })));
          crack.rotation.x = -Math.PI / 2; crack.rotation.z = a; crack.scale.set(0.01, 0.25, 1); crack.position.set(p.x, 0.05, p.z);
          show(crack, 0.9, (t) => { crack.scale.set(3.2 * ease.out(seg(t, 0, 0.2)) + 0.01, 0.25, 1); crack.material.opacity = 1 - seg(t, 0.5, 0.9); }, { in: 0, out: 0 }); }
        if (ok() && p.e) K.shell(p.e, { c: 0xbfe8ff, life: 0.45 });
        burst(p.x, 0.15, p.z, { n: lowQ() ? 6 : 12, c: 0xffffff, c1: 0x80c8ff, shape: 'shard', speed: 2.4, life: 0.45, size: 0.07, el: 0.3, grav: 3 });
      });
      later(0.6, () => burst(p.x, 0.3, p.z, { n: 8, c: 0xe8faff, c1: 0x6ab0e0, shape: 'shard', speed: 1.8, life: 0.4, size: 0.06, grav: 5 }));
    }
  });

  /* 3 Hagalaz 冰雹核心:冰雹落地分裂 3 枚小冰晶 —— 一顆多面冰雹,裡面有一團慢慢轉的白色核心;
     落地時沿三個方向裂開,三枚帶霜尾的小冰晶劃出三角形彈開,每一枚落點冒一朵小霜花 */
  D('hailCore', {
    z: '多面冰雹(裡面轉著白色核心)砸地 → 沿三個方向裂成三枚帶霜尾的小冰晶 → 三角形彈開、每個落點一朵小霜花',
    c: 0xc8e8ff, c1: 0xffffff, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(ico('hailI', 0.32, 1), M.ice({ c: 0xd8f0ff }))); g.add(mesh(ico('hailC', 0.14, 0), glow({ c: 0xffffff, e: 0xffffff, I: 1.2, core: 0.8, ns: 5 })));
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; g.add(mesh(box('hailSeam', 0.02, 0.5, 0.02), glow({ c: 0x80d0ff, e: 0xffffff, I: 1.6 }), [Math.sin(a) * 0.2, 0, Math.cos(a) * 0.2], [0, a, 0.3])); } return g; },
    idle: (g, t) => { g.rotation.set(t * 0.7, t * 1.3, 0); if (g.children[1]) g.children[1].rotation.y = -t * 4; },
    fire(c) {
      const p = tp(c), s = c.sc * 0.6;
      if (ok()) { const g = this.model(c); atPt(g, 0.42, p, 0, (t) => { g.position.y = lerp(3.5, 0.3, ease.inQ(seg(t, 0, 0.25))); g.scale.setScalar(s); g.rotation.x = t * 9; }, { out: 0.15 }); }
      later(0.25, () => {
        ring(p.x, p.z, 0.9, { c: 0xd8f0ff, life: 0.35, w: 0.05 });
        for (let i = 0; i < 3; i++) { if (!ok()) continue; const a = i / 3 * TAU + rnd(-0.2, 0.2), B = { x: p.x + Math.sin(a) * 1.5, y: 0.15, z: p.z + Math.cos(a) * 1.5 }, sh = mesh(oct('hailS', 0.1, 1.7), M.ice({ c: 0xe8f8ff }));
          sh.scale.setScalar(c.sc * 0.8);
          fly(sh, { x: p.x, y: 0.4, z: p.z }, B, 0.32, 0.6, (q) => { sh.rotation.x += 0.4; pt({ x: sh.position.x, y: sh.position.y, z: sh.position.z, life: 0.3, c: 0xffffff, c1: 0x80c0ff, shape: 'dot', size: 0.05, I: 1.6 }); },
            (b) => { decal(b.x, b.z, 0.35, 1, { c: 0xd8f0ff, life: 0.7 }); burst(b.x, 0.1, b.z, { n: 6, c: 0xffffff, c1: 0x9ad8ff, shape: 'star', speed: 1.2, life: 0.3, size: 0.06 }); });
        }
      });
    }
  });

  /* 4 Kenaz 火炬芯:火球留下燃燒印記 —— 一截編成麻花的火炬芯(焦黑尾端、頂上一簇火);
     印記是一個 ᚲ(<)形狀、燒進怪身上的火烙,兩秒內再吃火傷時,烙印「呼」地竄起一道細長火舌 */
  D('kenazWick', {
    z: '麻花編織的火炬芯(焦黑尾、頂上一簇火)→ ᚲ 形火烙燒在怪身上 → 再吃火傷時烙印竄起細長火舌',
    c: 0xff8030, c1: 0xffe0a0, arrive: 'rise',
    model: () => { const g = group(), wm = std({ color: 0xe8d8b0, roughness: 0.9 });
      const pts = []; for (let i = 0; i <= 12; i++) pts.push([Math.sin(i * 1.4) * 0.03, -0.4 + i * 0.065, Math.cos(i * 1.4) * 0.03]);
      g.add(mesh(taper('wick1', pts, [0.035, 0.03, 0.028], 6), wm)); const p2 = pts.map(q => [-q[0], q[1], -q[2]]); g.add(mesh(taper('wick2', p2, [0.035, 0.03, 0.028], 6), wm));
      g.add(mesh(sph('wickTip', 0.045, 8, 6), std({ color: 0x1a1008, emissive: 0xff4010, emissiveIntensity: 0.8 }), [0, 0.42, 0]));
      if (K2.flameSpr) { const f = K2.flameSpr(0.5); f.position.y = 0.62; g.add(f); } g.userData.mats = [wm]; return g; },
    idle: (g, t) => { g.rotation.y = t * 1.2; },
    fire(c) {
      const p = tp(c), s = c.sc;
      if (c.get || !p.e) { if (ok()) { const g = this.model(c); above(g, 1.1, 2.4, (t) => { g.scale.setScalar(s * 0.9); }); } }
      if (!ok()) return;
      const br = runePlate('ᚲ', '#ffb060', 0.9 * s); br.material.opacity = 0;
      atPt(br, 1.2, p, 0, (t) => { const e = p.e && alive(p.e) ? p.e : null; br.position.y = e ? eh(e) : 0.9; faceCam(br); br.material.opacity = Math.min(1, t / 0.08) * (0.7 + 0.3 * Math.sin(t * 30)); }, { in: 0.1, out: 0.4 });
      later(0.12, () => { for (let i = 0; i < (lowQ() ? 5 : 12); i++) pt({ x: p.x + rnd(-0.08, 0.08), y: 0.6, z: p.z + rnd(-0.08, 0.08), vy: rnd(3.5, 5.5), vx: rnd(-0.2, 0.2), vz: rnd(-0.2, 0.2), life: rnd(0.35, 0.55), c: 0xffe0a0, c1: 0xff3010, shape: 'ember', size: 0.12, size1: 0.02, stretch: 2, I: 1.8, delay: i * 0.02 }); light(p.x, p.z, 0xff8030, 1.4, 0.3); });
    }
  });

  /* 5 Uruz 野牛角:衝撞每撞一隻留下碎片,結束時爆開 —— 一支粗壯彎曲的野牛角(角根毛邊、角尖磨亮);
     衝撞結束時,沿主角剛衝過的路上一根根骨白角片從地裡斜插出來,接著由近到遠依序炸成白色骨塵 */
  D('uruzHorn', {
    z: '粗彎野牛角(角根毛邊、角尖磨亮)→ 衝過的路上一根根骨白角片斜插出地 → 由近到遠依序炸成骨塵',
    c: 0xe8dcc0, c1: 0xffb060, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(taper('uruz', [[0, -0.35, 0], [0.18, -0.15, 0.05], [0.28, 0.12, 0.02], [0.22, 0.38, -0.08], [0.08, 0.5, -0.14]], [0.13, 0.11, 0.08, 0.05, 0.012], 12), solid({ c: 0xd8c8a0, e: 0x8a6a40, h: 0xfff6e0, metal: 0.05, rimK: 0.5, I: 0.9, vein: 0.5, vp: 14, ns: 3, glow: 0 })));
      g.add(mesh(tor('uruzFur', 0.13, 0.05, 6, 14), std({ color: 0x5a3a20, roughness: 1 }), [0, -0.34, 0], [Math.PI / 2, 0, 0])); return g; },
    idle: (g, t) => { g.rotation.y = t; },
    fire(c) {
      const pp = P(), a = face() + Math.PI, n = lowQ() ? 3 : 5, s = c.sc;
      if (c.get && ok()) { const g = this.model(c); above(g, 0.9, 2.4, () => g.scale.setScalar(s * 0.9)); }
      const pts = []; for (let i = 0; i < n; i++) { const f = at(pp.x, pp.z, a, 0.7 + i * 0.75, rnd(-0.3, 0.3)); pts.push({ x: f.x, z: f.z, h: 0.7 + R() * 0.4, s: 0.9 }); }
      if (ok()) X.spikes(pts, { c: 0xe8dcc0, e: 0xffa050, h: 0.7 * s, r: 0.11 * s, sides: 6, life: 0.55 + n * 0.12, vein: 0.3, metal: 0.05 });
      pts.forEach((q, i) => later(0.45 + i * 0.12, () => { burst(q.x, 0.4, q.z, { n: lowQ() ? 5 : 10, c: 0xfff6e0, c1: 0xb09070, shape: 'smoke', speed: 1.6, life: 0.5, size: 0.18, size1: 0.35, drag: 2 }); burst(q.x, 0.4, q.z, { n: 5, c: 0xffffff, c1: 0xffa050, shape: 'shard', speed: 2.5, life: 0.35, size: 0.06, grav: 4 }); }));
    }
  });

  /* 6 冰火雙生環:同一目標先後受火與冰傷,引爆 —— 一冰一火兩個半環咬合成的手環;
     引爆時兩個半環從怪的左右兩邊反向繞一圈,撞在一起炸成紫紅色的蒸汽爆,冰碴與火星往外分兩層噴 */
  D('iceFire', {
    z: '冰、火兩個半環咬合的手環 → 兩半從怪的左右反向繞一圈 → 相撞炸成紫紅蒸汽,冰碴與火星分兩層噴',
    c: 0xff60c0, c1: 0x80d0ff, arrive: 'form',
    half: (fire) => mesh(tor(fire ? 'ifF' : 'ifI', 0.32, 0.06, 8, 24, Math.PI), fire ? glow({ c: 0xff5020, e: 0xffd080, I: 1.5, flow: 5, ns: 6 }) : M.ice({ c: 0x9ad8ff }), [0, 0, 0], [Math.PI / 2, 0, fire ? 0 : Math.PI]),
    model() { return group(this.half(true), this.half(false)); },
    idle: (g, t) => { g.rotation.y = t * 2; g.children[0].rotation.z = Math.sin(t * 3) * 0.15; },
    fire(c) {
      const p = tp(c), s = c.sc * 0.8;
      [true, false].forEach((fire) => { if (!ok()) return; const h = this.half(fire), g = group(h);
        atPt(g, 0.55, p, 0.9, (t) => { const q = ease.inQ(seg(t, 0, 0.4)); g.rotation.y = (fire ? 1 : -1) * q * Math.PI * 1.5 + (fire ? 0 : Math.PI); g.scale.setScalar(s * (1.6 - q * 0.9)); }, { out: 0.12 }); });
      later(0.4, () => {
        burst(p.x, 0.9, p.z, { n: lowQ() ? 8 : 18, c: 0xffd0f0, c1: 0xa040c0, shape: 'smoke', speed: 2, life: 0.7, size: 0.3, size1: 0.6, drag: 2, vy0: 0.6 });
        burst(p.x, 0.9, p.z, { n: lowQ() ? 5 : 10, c: 0xffffff, c1: 0x80c8ff, shape: 'shard', speed: 4, life: 0.4, size: 0.07, grav: 3 });
        burst(p.x, 0.9, p.z, { n: lowQ() ? 5 : 10, c: 0xffe0a0, c1: 0xff3010, shape: 'ember', speed: 3, life: 0.5, size: 0.06, el: 0.8 });
        ring(p.x, p.z, 1.4, { c: 0xff80e0, life: 0.4 }); light(p.x, p.z, 0xff60c0, 1.6, 0.3);
      });
    }
  });

  /* 7 雷霆鹿角:擊破敵人時落下 5 道雷 —— 一副分岔的鹿角(每一根分岔末梢有電光);
     擊破時鹿角放大浮在目標上方,五根分岔尖端依序往下劈出一道雷,每道雷打在怪身上 */
  D('stag', {
    z: '分岔鹿角(每根末梢帶電)放大浮在目標上方 → 五根分岔尖依序往下劈雷,每道都打在一隻怪身上',
    c: 0xa0c8ff, c1: 0xffffff, arrive: 'form',
    tips: [],
    model() { const g = group(), am = solid({ c: 0x8a7050, e: 0x80b0ff, h: 0xf0f0ff, metal: 0.1, rimK: 0.7, I: 0.9, vein: 0.4, vp: 10, ns: 3, glow: 0.15 }), tips = [];
      [-1, 1].forEach(sd => { const main = [[0, 0, 0], [sd * 0.2, 0.25, 0], [sd * 0.32, 0.55, -0.05], [sd * 0.36, 0.85, -0.1]]; g.add(mesh(taper('stagM' + sd, main, [0.05, 0.04, 0.03, 0.01], 6), am));
        [[0.2, 0.25, 0.12, 0.4], [0.3, 0.5, 0.18, 0.72], [0.34, 0.7, 0.12, 0.92]].forEach((b, i) => { const q = [[sd * b[0], b[1], 0], [sd * (b[0] + b[2] * 0.5), b[3] - 0.08, 0.05], [sd * (b[0] + b[2]), b[3], 0.08]]; g.add(mesh(taper('stagB' + sd + i, q, [0.03, 0.02, 0.006], 5), am)); tips.push(v3(sd * (b[0] + b[2]), b[3], 0.08)); });
        tips.push(v3(sd * 0.36, 0.85, -0.1)); });
      tips.forEach(tp0 => { const sp = halo(0xb0d0ff, 0.18, 0.9); sp.position.copy(tp0); g.add(sp); });
      g.userData.tips = tips; return g; },
    idle: (g, t) => { g.rotation.y = Math.sin(t * 1.5) * 0.5; },
    fire(c) {
      const p = tp(c), s = c.sc * 1.2;
      const g = this.model(c); if (ok(2)) atPt(g, 1.15, p, 2.1, (t) => { g.scale.setScalar(s); faceCam(g); }, { out: 0.3 });
      const foes = (G.enemies || []).filter(e => alive(e) && Math.hypot(e.x - p.x, e.z - p.z) < 4.5);
      for (let k = 0; k < (lowQ() ? 3 : 5); k++) later(0.12 + k * 0.12, () => {
        const t0 = foes.length ? foes[k % foes.length] : null, tx = t0 ? t0.x : p.x + rnd(-1, 1), tz = t0 ? t0.z : p.z + rnd(-1, 1);
        const tip = (g.userData.tips[(k * 2) % g.userData.tips.length] || v3(0, 0.8, 0)).clone().multiplyScalar(s).applyQuaternion(g.quaternion).add(g.position);
        bolt(tip, v3(tx, 0.6, tz), { c: 0xb0d0ff, w: 0.06, life: 0.18, jag: 0.4 }); burst(tx, 0.3, tz, { n: 6, c: 0xffffff, c1: 0x80b0ff, shape: 'spark', speed: 3, life: 0.25, size: 0.05 });
      });
    },
    fx: { zap: false, shock: (x, z) => decal(x, z, 0.6, 0, { c: 0xb0d0ff, life: 0.5 }) }
  });

  /* 8 諸神戰旗:超擊破時回能量、生成守護符片擋子彈 —— 一面長燕尾戰旗(木旗桿、金頂、布面上有盾紋);
     超擊破時旗子插進主角身旁的地面,布面一甩,一道金色的風往外推;
     守護符片(環繞物)是一片片小三角旗形的護符,繞著主角飄 */
  D('warBanner', {
    z: '燕尾戰旗(木桿、金頂、盾紋布面)插進主角身旁 → 布面一甩推出一道金風 → 環繞的是小三角旗形護符',
    c: 0xd03028, c1: 0xffe0a0, arrive: 'drop',
    clothTex: () => tex('wbCloth', 128, 192, (g2, W, H) => { g2.fillStyle = '#b02020'; g2.beginPath(); g2.moveTo(0, 0); g2.lineTo(W, 0); g2.lineTo(W, H); g2.lineTo(W * 0.5, H * 0.75); g2.lineTo(0, H); g2.closePath(); g2.fill(); g2.strokeStyle = '#f0c040'; g2.lineWidth = 8; g2.stroke(); g2.fillStyle = '#f0c040'; g2.beginPath(); g2.moveTo(W * 0.5, H * 0.18); g2.lineTo(W * 0.78, H * 0.28); g2.lineTo(W * 0.72, H * 0.5); g2.lineTo(W * 0.5, H * 0.62); g2.lineTo(W * 0.28, H * 0.5); g2.lineTo(W * 0.22, H * 0.28); g2.closePath(); g2.fill(); }),
    model() { const g = group(), cm = std({ map: this.clothTex(), side: T.DoubleSide, roughness: 0.9, emissive: 0x401010, emissiveIntensity: 0.3 });
      g.add(mesh(cyl('wbPole', 0.025, 0.03, 1.8, 8), M.wood({ c: 0x6a4424 }))); g.add(mesh(oct('wbTop', 0.07, 1.8), M.gold(), [0, 0.98, 0]));
      const cl = new T.Mesh(new T.PlaneGeometry(0.6, 0.9, 8, 4), cm); cl.geometry.translate(0.3, 0, 0); cl.position.set(0.02, 0.4, 0); g.add(cl); g.userData.cloth = cl; g.userData.mats = [cm]; return g; },
    wave(g, t) { const cl = g.userData.cloth; if (!cl) return; const ps = cl.geometry.attributes.position; if (!cl.userData.base) cl.userData.base = ps.array.slice(); const b = cl.userData.base; for (let i = 0; i < ps.count; i++) { const x = b[i * 3]; ps.array[i * 3 + 2] = Math.sin(x * 7 - t * 9) * 0.08 * x * 2; } ps.needsUpdate = true; },
    idle(g, t) { g.rotation.y = t * 0.6; SIG.warBanner.wave(g, t); },
    fire(c) {
      const pp = P(), s = c.sc * 0.9, f = at(pp.x, pp.z, face(), -0.4, 0.8);
      if (ok(2)) { const g = this.model(c); show(g, 1.6, (t) => { g.position.set(f.x, lerp(2, 0.9 * s, ease.inQ(seg(t, 0, 0.18))), f.z); g.rotation.y = face() + Math.PI / 2; g.scale.setScalar(s); SIG.warBanner.wave(g, t * 1.6); }, { out: 0.35 });
        later(0.18, () => { decal(f.x, f.z, 0.5, 0, { c: 0x8a6a40, life: 0.8 }); burst(f.x, 0.1, f.z, { n: 8, c: 0xd8c8a0, c1: 0x6a5a40, shape: 'smoke', speed: 1.2, life: 0.5, size: 0.15, size1: 0.3 }); }); }
      later(0.3, () => { for (let i = 0; i < (lowQ() ? 8 : 18); i++) { const a = i / 18 * TAU; pt({ x: pp.x, y: 0.7, z: pp.z, vx: Math.sin(a) * 4, vz: Math.cos(a) * 4, vy: 0.3, life: 0.45, c: 0xfff0c0, c1: 0xd09020, shape: 'feather', size: 0.12, drag: 2, swirl: 1.5 }); } ring(pp.x, pp.z, 2.2, { c: 0xffd070, life: 0.5, w: 0.05 }); });
    },
    orbit(it) { const m = std({ color: 0xc02a20, side: T.DoubleSide, emissive: 0x6a1a10, emissiveIntensity: 0.6 }), g = group(mesh(gc('wbPen', () => { const s0 = new T.Shape(); s0.moveTo(0, 0.2); s0.lineTo(0.3, 0); s0.lineTo(0, -0.2); s0.closePath(); return new T.ShapeGeometry(s0); }), m), mesh(cyl('wbPenS', 0.012, 0.012, 0.5, 5), M.gold(), [0, 0, 0]));
      g.add(mesh(sph('wbPenD', 0.04, 8, 6), glow({ c: 0xffd070, e: 0xffffff, I: 1.5 }), [0.1, 0, 0.005])); g.userData.mats = [m];
      K2.onOrbit(it, g, { y: 0.95, upd: (t, o) => { o.rotation.y = t * 3; o.rotation.z = Math.sin(t * 6) * 0.25; o.scale.setScalar(1.3); } }); },
    fx: { puff: false }
  });

  /* 9 奧丁渡鴉羽:對精英和 Boss 的削韌 +50% —— 一根長長的黑羽(羽軸有銀色符刻);
     發動時一隻渡鴉的黑影從主角肩上俯衝到精英身上,黑羽一圈炸開,怪的韌性條位置裂出幾道銀色裂紋 */
  D('raven', {
    z: '銀刻羽軸的長黑羽 → 渡鴉黑影從主角肩上俯衝到精英身上 → 黑羽一圈炸開、怪身上裂出銀色裂紋',
    c: 0x202030, c1: 0xc0c8e0, arrive: 'drop',
    model: () => { const L = [], g = group(mesh(plane('rvF', 0.26, 1.05), K2.featherM ? K2.featherM(0x1a1a24, L) : std({ color: 0x1a1a24, side: T.DoubleSide }, L))); g.userData.mats = L;
      g.add(mesh(cyl('rvShaft', 0.012, 0.006, 1.05, 5), glow({ c: 0xc0c8e0, e: 0xffffff, I: 1.1 }), [0, 0, 0.01])); return g; },
    idle: (g, t) => { g.rotation.set(0, t * 1.4, Math.sin(t * 2) * 0.3); },
    fire(c) {
      const p = tp(c), pp = P(), s = c.sc;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      if (ok(2) && X.beast) { const b = X.beast('bird', { hook: 1, pal: { base: 0x14141c, breast: 0x1c1c26, head: 0x14141c, beak: 0x30303a, eye: 0xc0c8ff }, opt: { hook: 1, wing: { c: 0x18181f, c2: 0x22222c, e: 0x3a4070, eI: 0.3 } } });
        const A = heroAt(1.8, 0, 0.3);
        fly(b, A, () => { const e = p.e && alive(p.e) ? p.e : null; return { x: e ? e.x : p.x, y: 0.9, z: e ? e.z : p.z }; }, 0.38, 0.6, (q, t, o) => { o.scale.setScalar(s * 0.7); if (b.run) b.run(t, 1); },
          (B) => { burst(B.x, 0.9, B.z, { n: lowQ() ? 6 : 14, c: 0x2a2a38, c1: 0x101018, shape: 'feather', speed: 2.5, life: 0.7, size: 0.16, drag: 2, swirl: 2, grav: -0.5 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; pt({ x: B.x, y: 1.3, z: B.z, vx: Math.sin(a) * 1.4, vz: Math.cos(a) * 1.4, vy: rnd(-0.4, 0.6), life: 0.3, c: 0xffffff, c1: 0xa0b0e0, shape: 'spark', stretch: 3, size: 0.08 }); } light(B.x, B.z, 0xa0b0ff, 1, 0.2); }, { ease: ease.inQ });
      }
    }
  });

  /* 10 豐饒之角:金幣彈命中幾次後噴出 3 枚散射金幣彈 —— 一支盤繞的大角杯,口裡滿出葡萄、麥穗和金幣;
     發動時角口朝怪一傾,三枚子彈變成「金蘋果」(帶小葉片)從角口噴出 */
  D('cornucopia', {
    z: '盤繞大角杯(口裡滿出葡萄、麥穗、金幣)朝怪一傾 → 三枚帶葉片的金蘋果從角口噴出(就是那三枚子彈)',
    c: 0xd8a030, c1: 0x80c040, arrive: 'drop',
    apple: () => { const g = group(mesh(sph('cnAp', 0.13, 14, 10), M.gold({ c: 0xe8b030 }))); g.add(mesh(cyl('cnSt', 0.01, 0.012, 0.08, 5), M.wood({ c: 0x5a3a1a }), [0, 0.14, 0])); g.add(mesh(sph('cnLf', 0.05, 6, 4), std({ color: 0x5aa030, emissive: 0x204010, emissiveIntensity: 0.5 }), [0.05, 0.15, 0], null, [1.4, 0.3, 0.7])); return g; },
    model() { const g = group(); g.add(mesh(taper('cnHorn', [[0, -0.35, 0], [0.12, -0.25, 0.05], [0.2, -0.05, 0], [0.15, 0.15, -0.08], [0, 0.28, -0.05]], [0.02, 0.07, 0.13, 0.2, 0.24], 14), solid({ c: 0xc89848, e: 0x8a5a20, h: 0xfff0c0, metal: 0.2, rimK: 0.5, I: 0.9, vein: 0.6, vp: 18, ns: 2, glow: 0, side: T.DoubleSide })));
      for (let i = 0; i < 6; i++) g.add(mesh(sph('cnGr', 0.05, 8, 6), std({ color: 0x6a2a8a, roughness: 0.4, emissive: 0x200830, emissiveIntensity: 0.4 }), [rnd(-0.08, 0.08), 0.32 + rnd(0, 0.06), rnd(-0.12, 0.02)]));
      for (let i = 0; i < 3; i++) g.add(mesh(cyl('cnCoin', 0.06, 0.06, 0.012, 14), M.gold(), [rnd(-0.1, 0.1), 0.34, rnd(-0.1, 0.05)], [rnd(0, 1), 0, rnd(0, 1)]));
      g.add(this.apple()); g.children[g.children.length - 1].position.set(0.05, 0.36, 0); return g; },
    idle: (g, t) => { g.rotation.set(0.3, t * 0.9, 0); },
    fire(c) {
      const p = tp(c), s = c.sc * 0.9;
      if (ok()) { const g = this.model(c); atPt(g, 0.7, p, 1.6, (t) => { g.scale.setScalar(s); g.rotation.set(-0.4 - Math.sin(Math.min(1, t / 0.3) * Math.PI) * 0.6, face(), 0, 'YXZ'); }, { out: 0.2 }); }
      later(0.2, () => burst(p.x, 1.6, p.z, { n: lowQ() ? 4 : 9, c: 0xffe080, c1: 0x80c040, shape: 'ember', speed: 2, life: 0.5, size: 0.06, grav: 3 }));
    },
    fx: { bullet(b) { if (!ok()) return; const ap = SIG.cornucopia.apple(); ap.scale.setScalar(1.3); K2.onBullet(b, ap, { y: 0.7, upd: (t, o) => { o.rotation.x = t * 12; } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.7, b.z, { n: 7, c: 0xfff0a0, c1: 0xc08020, shape: 'star', speed: 2, life: 0.3, size: 0.07 }); } }
  });

  /* 11 索爾的風暴雷錘:每次施法多發追蹤雷球 —— 短柄方頭的雷神之錘(皮纏短柄、錘頭有結紋);
     施法時錘子在主角頭上舉起、一道雷從天上打到錘頭,接著追蹤雷球變成「旋轉的小雷錘」帶著電弧飛出 */
  D('thorHammer', {
    z: '短柄方頭雷神錘(皮纏柄、結紋錘頭)頭上一舉、天雷劈中錘頭 → 子彈是旋轉的小雷錘帶電弧追蹤',
    c: 0x8090a8, c1: 0xb0d0ff, arrive: 'drop',
    model: () => { const g = group(), hm = solid({ c: 0x6a7080, e: 0x80b0ff, h: 0xe0e8ff, metal: 0.85, rimK: 0.8, I: 1, vein: 0.5, vp: 6, ns: 5, glow: 0.05 });
      g.add(mesh(box('thH', 0.46, 0.26, 0.26), hm, [0, 0.2, 0])); g.add(mesh(box('thHb', 0.5, 0.06, 0.3), hm, [0, 0.2, 0]));
      g.add(mesh(cyl('thHan', 0.035, 0.04, 0.42, 8), std({ color: 0x4a2a18, roughness: 0.9 }), [0, -0.12, 0])); g.add(mesh(tor('thLoop', 0.04, 0.012, 5, 10), M.silver(), [0, -0.36, 0]));
      [-1, 1].forEach(sd => g.add(runePlate('ᛉ', '#c0e0ff', 0.2)).children[g.children.length - 1].position.set(0, 0.2, sd * 0.135)); return g; },
    idle: (g, t) => { g.rotation.set(0, t * 1.4, 0.2); },
    fire(c) {
      const s = c.sc * 0.8;
      if (ok()) { const g = this.model(c); above(g, 0.75, 2.6, (t) => { g.scale.setScalar(s); g.rotation.set(0, face(), Math.sin(seg(t, 0, 0.3) * Math.PI) * -0.4); }, { out: 0.2 }); }
      later(0.08, () => { const h = heroAt(2.8); bolt(v3(h.x + 0.3, 7, h.z), v3(h.x, 2.8, h.z), { c: 0xc0d8ff, w: 0.08, life: 0.16, jag: 0.5 }); burst(h.x, 2.8, h.z, { n: lowQ() ? 5 : 12, c: 0xffffff, c1: 0x80b0ff, shape: 'spark', speed: 3.5, life: 0.25, size: 0.05, stretch: 2 }); light(h.x, h.z, 0xa0c0ff, 1.2, 0.2); });
    },
    fx: { bullet(b) { if (!ok()) return; const g = SIG.thorHammer.model({}); g.scale.setScalar(0.55); K2.onBullet(b, g, { upd: (t, o) => { o.rotation.x = t * 16; if (R() < 0.35) pt({ x: b.x + rnd(-0.2, 0.2), y: 0.9 + rnd(-0.2, 0.2), z: b.z + rnd(-0.2, 0.2), life: 0.15, c: 0xffffff, c1: 0x80b0ff, shape: 'spark', size: 0.05, stretch: 2, I: 2 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 8, c: 0xffffff, c1: 0x80b0ff, shape: 'spark', speed: 3, life: 0.25, size: 0.05 }); ring(b.x, b.z, 0.6, { c: 0xb0d0ff, life: 0.25 }); } }
  });

  /* 12 奧丁的盧恩石碑:受兩種符文後被刻印、下次命中引爆真實傷害 —— 一塊立著的高石碑(邊上刻著一圈符文帶);
     刻印時石碑虛影在怪背後立起、兩個字依序亮;引爆時石碑整塊裂開,一道紫白光柱從裂縫衝上天 */
  D('runeStele', {
    z: '刻符文帶的高石碑 → 刻印時虛影在怪背後立起、兩個字依序亮 → 引爆時石碑裂開、紫白光柱從裂縫衝天',
    c: 0x8a80a0, c1: 0xd0b0ff, arrive: 'rise',
    model: () => { const g = group(), sm = solid({ c: 0x6a6878, e: 0xb090ff, h: 0xe0d8ff, metal: 0.05, rimK: 0.5, I: 0.95, vein: 0.5, vp: 5, ns: 4, glow: 0.1 });
      g.add(mesh(ext('steleS', () => shape([[-0.22, -0.55], [0.24, -0.55], [0.26, 0.3], [0.12, 0.55], [-0.14, 0.5], [-0.25, 0.25]]), 0.14, 0.02), sm));
      ['ᚱ', 'ᚢ', 'ᚾ', 'ᛖ'].forEach((ch, i) => { const r0 = runePlate(ch, '#d0b0ff', 0.16, 0.9); r0.position.set(0, 0.32 - i * 0.2, 0.08); g.add(r0); }); return g; },
    idle: (g, t) => { g.rotation.y = Math.sin(t) * 0.6; },
    fire(c) {
      const p = tp(c), s = c.sc, boom = c.hook === 'onHit' ? R() < 0.5 : true;
      if (ok()) { const g = this.model(c); atPt(g, boom ? 0.75 : 1.1, p, 0, (t) => { const e = p.e && alive(p.e) ? p.e : null; const b = at(e ? e.x : p.x, e ? e.z : p.z, face(), 0.6); g.position.set(b.x, lerp(-0.6, 0.65 * s, ease.out(seg(t, 0, 0.25))), b.z); faceCam(g); g.scale.setScalar(s); if (boom && t > 0.35) { g.position.x += Math.sin(t * 80) * 0.03; } }, { out: 0.25 }); }
      if (boom) later(0.42, () => { if (ok()) X.pillar(p.x, p.z, 0.35, 4, { c: 0xb090ff, e: 0xd8c8ff, I: 0.55, life: 0.5, grow: 0.08, top: 0.6, core: 0.12 }); burst(p.x, 0.6, p.z, { n: lowQ() ? 6 : 14, c: 0xb0a8c0, c1: 0x5a5868, shape: 'shard', speed: 3, life: 0.5, size: 0.09, grav: 4 }); X.stamp && ok() && X.stamp('ᛟ', p.x, p.z, 0.9, { c: 0xb090ff, life: 0.6 }); light(p.x, p.z, 0xc0a0ff, 1.4, 0.3); });
    },
    fx: { shock: false, puff: false }
  });

  /* 13 芬布爾之冬的寒流:冰符文命中生成冰環 —— 一片六角雪晶(每一臂有細枝);
     發動時雪晶平躺在怪腳下快速旋轉、地上一圈白霜往外鋪開到冰環半徑,邊緣一圈冰稜,風雪沿著圓周捲 */
  D('fimbul', {
    z: '六臂細枝雪晶平躺在怪腳下飛轉 → 白霜往外鋪到冰環半徑、邊緣一圈冰稜 → 風雪沿圓周捲一圈',
    c: 0xe0f4ff, c1: 0x80c0ff, arrive: 'form',
    model: () => { const g = group(), im = M.ice({ c: 0xe0f6ff });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, arm = group(mesh(box('fbA', 0.035, 0.6, 0.015), im, [0, 0.3, 0])); [0.2, 0.36].forEach((y, j) => [-1, 1].forEach(sd => arm.add(mesh(box('fbB', 0.025, 0.16 - j * 0.04, 0.012), im, [sd * 0.05, y, 0], [0, 0, sd * 0.8])))); arm.rotation.z = a; g.add(arm); }
      g.add(mesh(ico('fbC', 0.07, 0), glow({ c: 0xffffff, e: 0xffffff, I: 1.4 }))); return g; },
    idle: (g, t) => { g.rotation.set(0, t * 0.8, 0); faceCam(g); },
    fire(c) {
      const p = tp(c), r = 1.6 * Math.min(1.3, c.sc), s = c.sc;
      if (ok()) { const g = this.model(c); atPt(g, 0.8, p, 0.15, (t) => { g.rotation.set(-Math.PI / 2, 0, t * 7); g.scale.setScalar(s * lerp(0.4, 1.1, ease.out(seg(t, 0, 0.3)))); }, { out: 0.25 }); }
      decal(p.x, p.z, r, 1, { c: 0xe0f4ff, life: 1.1, I: 0.8 });
      if (!lowQ() && ok()) { const pts = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; pts.push({ x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r, h: 0.6 + R() * 0.3, s: 0.8 }); } X.spikes(pts, { mat: M.ice({ c: 0xc8ecff }), h: 0.55, r: 0.08, sides: 4, life: 0.9 }); }
      for (let i = 0; i < (lowQ() ? 8 : 20); i++) { const a = R() * TAU; pt({ x: p.x + Math.sin(a) * r, y: 0.3 + R() * 0.4, z: p.z + Math.cos(a) * r, cx: p.x, cz: p.z, swirl: 4, life: 0.8, c: 0xffffff, c1: 0xa0d0ff, shape: 'dot', size: 0.06, I: 1.4, delay: R() * 0.2 }); }
    }
  });

  /* 14 蘇爾特的烈焰巨劍:火符文命中留下火徑 —— 一把燒紅的寬刃巨劍(劍身有岩漿裂紋);
     發動時巨劍從天上斜斜插進怪腳邊,拔起時沿地面劃出一道熔岩裂口,裂口冒火(地形就是這道裂口) */
  D('surtr', {
    z: '燒紅寬刃巨劍(劍身岩漿裂紋)斜插怪腳邊 → 拔起沿地劃出熔岩裂口 → 地形是這道冒火的裂口',
    c: 0xff5010, c1: 0xffd080, arrive: 'drop',
    model: () => { const g = group(), bm = solid({ c: 0x3a1a10, e: 0xff5010, h: 0xffd080, metal: 0.6, rimK: 0.6, I: 1.1, vein: 1, vp: 8, ns: 6, glow: 0.4 });
      g.add(mesh(ext('surB', () => shape([[-0.12, -0.9], [0, -1.1], [0.12, -0.9], [0.1, 0.35], [-0.1, 0.35]]), 0.05, 0.015), bm));
      g.add(mesh(box('surG', 0.5, 0.07, 0.1), M.dark({ c: 0x2a1a14 }), [0, 0.38, 0])); g.add(mesh(cyl('surH', 0.035, 0.04, 0.3, 8), std({ color: 0x2a1408 }), [0, 0.56, 0])); g.add(mesh(sph('surP', 0.06, 10, 8), glow({ c: 0xff8030, e: 0xffe0a0, I: 1.6 }), [0, 0.74, 0])); return g; },
    idle: (g, t) => { g.rotation.set(0, t * 0.8, 0.1); },
    fire(c) {
      const p = tp(c), s = c.sc * 1.5, a = face();
      if (ok()) { const g = this.model(c); atPt(g, 0.8, p, 0, (t) => { const dn = ease.inQ(seg(t, 0, 0.16)), up = seg(t, 0.45, 0.75); g.position.y = lerp(4, 1.0 * s, dn) + up * 1.5; g.rotation.set(0.35, a, 0, 'YXZ'); g.scale.setScalar(s); }, { out: 0.2 }); }
      later(0.16, () => { X.shake && X.shake(0.08); burst(p.x, 0.2, p.z, { n: lowQ() ? 6 : 14, c: 0xffe0a0, c1: 0xff3010, shape: 'ember', speed: 3, life: 0.5, size: 0.06, el: 0.9 }); light(p.x, p.z, 0xff6020, 1.6, 0.4); });
    },
    fx: { zoneLook(z) { if (!z || !z.mesh) return; later(0, () => { if (!ok()) return; decal(z.x, z.z, z.r * 1.15, 0, { c: 0xff5010, life: Math.max(0.6, z.life || 1), I: 1.1, rot: face() });
      const n = lowQ() ? 2 : 5; for (let i = 0; i < n; i++) later(i * 0.25, () => { for (let j = 0; j < 4; j++) pt({ x: z.x + rnd(-z.r, z.r) * 0.7, y: 0.1, z: z.z + rnd(-z.r, z.r) * 0.7, vy: rnd(1.5, 2.6), life: 0.5, c: 0xffd080, c1: 0xff3010, shape: 'ember', size: 0.1, size1: 0.02, I: 1.6 }); }); }); } }
  });

  /* 15 Jera 四季荊環:荊棘傷害時機率長出短荊棘 —— 一個四段顏色的荊棘花環(嫩綠、盛綠、楓紅、霜白);
     發動時旁邊地上冒出一叢荊棘,枝頭依序開出四季的小花/葉(春芽、夏花、秋葉、冬霜),兩秒後枯落 */
  D('jeraRing', {
    z: '四段色荊棘花環(嫩綠、盛綠、楓紅、霜白)→ 地上冒出一叢荊棘,枝頭依序冒春芽、夏花、秋葉、冬霜 → 枯落',
    c: 0x80c050, c1: 0xffd070, arrive: 'form',
    SEA: [0x9be070, 0x40a040, 0xd05020, 0xe8f4ff],
    model() { const g = group(); this.SEA.forEach((cc, i) => { g.add(mesh(tor('jrQ', 0.32, 0.035, 6, 12, TAU / 4), std({ color: cc, roughness: 0.8, emissive: cc, emissiveIntensity: 0.2 }), [0, 0, 0], [Math.PI / 2, 0, i * TAU / 4]));
      for (let j = 0; j < 3; j++) { const a = i * TAU / 4 + (j + 0.5) / 3 * TAU / 4; g.add(mesh(cone('jrT', 0.02, 0.09, 4), M.wood({ c: 0x4a3a20 }), [Math.cos(a) * 0.32, 0.03, Math.sin(a) * 0.32], [0, 0, -0.3])); } }); return g; },
    idle: (g, t) => { g.rotation.set(0.4, t * 0.9, 0); },
    fire(c) {
      const p = tp(c), s = c.sc, a = rnd(0, TAU), q = { x: p.x + Math.sin(a) * 1.2, z: p.z + Math.cos(a) * 1.2 };
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.9)); }
      if (ok()) { const pts = []; for (let i = 0; i < (lowQ() ? 4 : 7); i++) { const b = R() * TAU, d = R() * 0.5; pts.push({ x: q.x + Math.sin(b) * d, z: q.z + Math.cos(b) * d, h: 0.6 + R() * 0.5, s: 0.6 }); } X.spikes(pts, { c: 0x4a6a2a, e: 0x9be070, h: 0.7, r: 0.06, sides: 4, life: 2, vein: 0.4 }); }
      this.SEA.forEach((cc, i) => later(0.15 + i * 0.35, () => burst(q.x, 0.6, q.z, { n: lowQ() ? 3 : 6, c: cc, c1: cc, shape: i === 3 ? 'star' : i === 2 ? 'feather' : 'dot', speed: 0.8, life: 0.6, size: i === 1 ? 0.09 : 0.06, grav: i === 2 ? 1 : -0.3, jit: 0.5 })));
    },
    fx: { zoneLook: false, spike: false }
  });

  /* 16 Othala 家園石:待在 Othala 領域裡每秒 +1 護盾 —— 一塊屋形立石(ᛟ 像一間有屋脊的房子);
     發動時主角腳邊疊起一圈小石塊(一層一層像砌牆),石縫透出爐火般的暖光,疊好的那一層化成一片護盾光 */
  D('othalaStone', {
    z: '屋形立石(ᛟ 刻紋)→ 主角腳邊一圈小石塊一層層砌起、石縫透出爐火暖光 → 那一層化成一片護盾光',
    c: 0xb09070, c1: 0xffb060, arrive: 'rise',
    model: () => { const g = group(), sm = solid({ c: 0x8a7a60, e: 0xffa050, h: 0xfff0d0, metal: 0.02, rimK: 0.4, I: 0.95, vein: 0.6, vp: 4, ns: 3, glow: 0.05 });
      g.add(mesh(ext('othS', () => shape([[-0.25, -0.35], [0.25, -0.35], [0.25, 0.1], [0, 0.4], [-0.25, 0.1]]), 0.18, 0.03), sm)); const r0 = runePlate('ᛟ', '#ffc070', 0.3); r0.position.z = 0.1; g.add(r0); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.7; },
    fire(c) {
      const pp = P(), lay = c.get ? 3 : 1;
      if (c.get && ok()) { const g = this.model(c); above(g, 1.1, 2.4, () => g.scale.setScalar(c.sc * 0.9)); }
      for (let L = 0; L < lay; L++) later(L * 0.25, () => { if (!ok(2)) return; const g = group(), sm = M.stone({ c: 0x8a7a60 }), n = lowQ() ? 6 : 10;
        for (let i = 0; i < n; i++) { const a = i / n * TAU + L * 0.3; g.add(mesh(box('othB', 0.22, 0.12, 0.14), sm, [Math.sin(a) * 0.75, L * 0.13 + 0.06, Math.cos(a) * 0.75], [0, a, 0])); }
        g.add(mesh(tor('othGl', 0.75, 0.02, 4, 32), glow({ c: 0xffa050, e: 0xffe0b0, I: 1.3 }), [0, L * 0.13 + 0.13, 0], [Math.PI / 2, 0, 0]));
        show(g, 1.1, (t) => { followHero(g, 0, 0, 0); g.position.y = (1 - ease.out(seg(t, 0, 0.2))) * -0.3; }, { in: 0.05, out: 0.35 });
        later(0.5, () => { const h = heroAt(0.9); for (let i = 0; i < (lowQ() ? 4 : 8); i++) { const a = i / 8 * TAU; pt({ x: h.x + Math.sin(a) * 0.75, y: 0.2, z: h.z + Math.cos(a) * 0.75, vy: 1.6, cx: h.x, cz: h.z, radial: -0.8, life: 0.45, c: 0xffe0b0, c1: 0xff9040, shape: 'ember', size: 0.06 }); } });
      });
    }
  });

  /* 17 Nauthiz 匱乏符釘:被詛咒的敵人死掉時,周圍敵人攻擊 -20% —— 一根方頭鍛鐵長釘(鏽紅、釘身刻 ᚾ);
     發動時長釘從天上釘進屍體的位置,地面沿著釘子往四周裂出暗紅裂紋,裂紋爬到旁邊每一隻怪腳下,怪身上冒暗紅鏽塵 */
  D('nauthizNail', {
    z: '刻 ᚾ 的方頭鏽鐵長釘從天釘進屍體處 → 地面裂出暗紅裂紋爬到旁邊每隻怪腳下 → 怪身上冒暗紅鏽塵(變弱)',
    c: 0x8a3020, c1: 0xff6040, arrive: 'drop',
    model: () => { const g = group(), im = solid({ c: 0x6a3a28, e: 0xc04020, h: 0xe0a080, metal: 0.7, rimK: 0.5, I: 0.95, vein: 0.8, vp: 10, ns: 8, glow: 0.05 });
      g.add(mesh(box('nnHead', 0.2, 0.06, 0.2), im, [0, 0.5, 0])); g.add(mesh(box('nnBody', 0.07, 0.9, 0.07), im, [0, 0.03, 0])); g.add(mesh(cone('nnTip', 0.05, 0.2, 4), im, [0, -0.52, 0], [Math.PI, Math.PI / 4, 0]));
      const r0 = runePlate('ᚾ', '#ff7050', 0.18); r0.position.set(0, 0.15, 0.04); g.add(r0); return g; },
    idle: (g, t) => { g.rotation.y = t * 1.3; },
    fire(c) {
      const p = tp(c), s = c.sc * 0.8;
      if (ok()) { const g = this.model(c); atPt(g, 0.9, p, 0, (t) => { g.position.y = lerp(4, 0.4 * s, ease.inQ(seg(t, 0, 0.15))); g.scale.setScalar(s); }, { out: 0.3 }); }
      later(0.15, () => {
        X.shake && X.shake(0.05); decal(p.x, p.z, 0.9, 4, { c: 0xa02010, life: 1.2 });
        (G.enemies || []).filter(e => alive(e) && Math.hypot(e.x - p.x, e.z - p.z) < 2.6).slice(0, lowQ() ? 2 : 5).forEach((e, i) => later(i * 0.05, () => {
          if (!ok()) return; const dx = e.x - p.x, dz = e.z - p.z, L = Math.hypot(dx, dz) || 1, m = new T.Mesh(plane('nnCr', 1, 1), add(new T.MeshBasicMaterial({ map: tex('nnCrack', 256, 32, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.strokeStyle = '#ff5030'; g2.lineWidth = 3; g2.shadowColor = '#801000'; g2.shadowBlur = 6; g2.beginPath(); g2.moveTo(0, H / 2); for (let x = 0; x <= W; x += 12) g2.lineTo(x, H / 2 + (R() - 0.5) * 14); g2.stroke(); }), color: 0xff6040 })));
          m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(dx, dz) - Math.PI / 2; m.position.set(p.x + dx / 2, 0.05, p.z + dz / 2);
          show(m, 0.9, (t) => { const q = ease.out(seg(t, 0, 0.2)); m.scale.set(L * q + 0.01, 0.2, 1); m.position.set(p.x + dx * q / 2, 0.05, p.z + dz * q / 2); m.material.opacity = 1 - seg(t, 0.5, 0.9); }, { in: 0, out: 0 });
          later(0.2, () => burst(e.x, 0.6, e.z, { n: 6, c: 0xa04030, c1: 0x401008, shape: 'smoke', speed: 0.6, life: 0.7, size: 0.15, size1: 0.3, vy0: 0.5 }));
        }));
      });
    },
    fx: { shock: false }
  });

  /* 18 Tiwaz 戰神刃鞘:靜止 1 秒後施放 Tiwaz,再斬出交叉劍氣 —— 一個刻著 ᛏ 的皮革劍鞘(銀色鞘口與鞘尾);
     發動時主角腰邊的劍鞘一亮、劍拔出,往前斬出兩道交叉的月牙劍氣(X 字),劍氣過去的地上留兩道淺淺的刻痕 */
  D('tiwazSheath', {
    z: '刻 ᛏ 的皮革劍鞘(銀鞘口、鞘尾)在腰邊一亮、拔劍 → 往前斬出兩道交叉的月牙劍氣(X)→ 地上留兩道刻痕',
    c: 0xe8e0c0, c1: 0xfff0c0, arrive: 'drop',
    model: () => { const g = group(), lm = std({ color: 0x5a3a24, roughness: 0.8 });
      g.add(mesh(box('twS', 0.12, 0.9, 0.05), lm)); g.add(mesh(box('twM', 0.15, 0.08, 0.07), M.silver(), [0, 0.43, 0])); g.add(mesh(cone('twE', 0.07, 0.12, 4), M.silver(), [0, -0.5, 0], [Math.PI, Math.PI / 4, 0]));
      g.add(mesh(cyl('twHilt', 0.025, 0.025, 0.22, 6), std({ color: 0x2a1a10 }), [0, 0.58, 0])); g.add(mesh(box('twG', 0.26, 0.04, 0.05), M.silver(), [0, 0.48, 0]));
      const r0 = runePlate('ᛏ', '#fff0c0', 0.2); r0.position.set(0, 0.05, 0.03); g.add(r0); g.userData.mats = [lm]; return g; },
    idle: (g, t) => { g.rotation.set(0, t, 0.25); },
    fire(c) {
      const pp = P(), a = face(), s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 0.6, (t) => { followHero(g, 0.8, -0.1, 0.35); g.rotation.set(0, a, 0.5); g.scale.setScalar(s * 0.7); }, { out: 0.2 }); }
      [-1, 1].forEach((sd, i) => later(0.15 + i * 0.06, () => { if (!ok()) return; /* 月牙平躺、弧頂朝前(inner),再繞著前進方向一左一右傾斜 = 從正面看是一個 X */ const inner = new T.Mesh(tor('twCr', 1.4, 0.05, 4, 24, Math.PI * 0.75), glow({ c: 0xfff0c0, e: 0xffffff, I: 1.8, core: 0.6, flow: 6 })), m = new T.Group(); inner.rotation.set(Math.PI / 2, 0, Math.PI * 0.125); m.add(inner);
        show(m, 0.32, (t) => { const q = ease.out(seg(t, 0, 0.25)), f = at(pp.x, pp.z, a, 0.6 + q * 2.4); m.position.set(f.x, 0.9, f.z); m.rotation.set(0, a, sd * 0.6); m.scale.setScalar(s * 0.9); fadeEn(inner.material, 1 - seg(t, 0.2, 0.32)); }, { in: 0, out: 0 });
        later(0.1, () => { const f = at(pp.x, pp.z, a, 2); decal(f.x, f.z, 1.2, 0, { c: 0xe8e0c0, life: 0.8, h: 0.14, rot: a + sd * 0.7 }); }); }));
    },
    fx: { shock: false }
  });

  /* 19 Sowilo 日輪徽章:光環每命中 4 次放出日輪脈衝(火傷 + 擊退)—— 一枚太陽輪徽章(十字輪輻 + 一圈波浪光芒);
     發動時徽章在主角腳下放大平躺、輪輻轉動,一圈熱浪從輪緣往外推(空氣扭曲 + 橘黃光弧),推到的怪被吹開 */
  D('sowiloBadge', {
    z: '太陽輪徽章(十字輪輻、波浪光芒)在主角腳下放大平躺轉動 → 一圈熱浪從輪緣推出(扭曲 + 橘黃光弧)',
    c: 0xffb030, c1: 0xfff0a0, arrive: 'form',
    model: () => { const g = group(), gm = M.gold({ c: 0xe8a830 });
      g.add(mesh(tor('swR', 0.3, 0.035, 6, 32), gm)); for (let i = 0; i < 4; i++) g.add(mesh(box('swS', 0.04, 0.6, 0.03), gm, [0, 0, 0], [0, 0, i * Math.PI / 4 * 2]));
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.add(mesh(cone('swRay', 0.04, 0.12, 3), glow({ c: 0xffc040, e: 0xffffff, I: 1.4 }), [Math.sin(a) * 0.4, Math.cos(a) * 0.4, 0], [0, 0, -a])); }
      g.add(mesh(sph('swC', 0.08, 12, 8), glow({ c: 0xffe080, e: 0xffffff, I: 1.6, core: 0.8 }))); return g; },
    idle: (g, t) => { g.rotation.set(0, 0, t * 1.5); faceCam(g); g.rotateZ(t * 1.5); },
    fire(c) {
      const s = c.sc, r = 2.8;
      if (ok()) { const g = this.model(c); show(g, 0.8, (t) => { followHero(g, 0.12); g.rotation.set(-Math.PI / 2, 0, t * 5); g.scale.setScalar(s * lerp(0.5, 2.2, ease.out(seg(t, 0, 0.25)))); }, { out: 0.3 }); }
      later(0.15, () => { const h = heroAt(0.5); ring(h.x, h.z, r, { c: 0xffb030, life: 0.45, w: 0.12, dist: true, I: 1.3 }); X.wave && X.wave(h.x, h.z, 0.5, 0.4, 0.5);
        for (let i = 0; i < (lowQ() ? 8 : 18); i++) { const a = i / 18 * TAU; pt({ x: h.x, y: 0.5, z: h.z, vx: Math.sin(a) * 6, vz: Math.cos(a) * 6, life: 0.4, c: 0xfff0a0, c1: 0xff6010, shape: 'ember', size: 0.1, drag: 3, stretch: 1.5 }); } light(h.x, h.z, 0xffb030, 1.5, 0.3); });
    },
    fx: { hit: false }
  });

  /* 20 符文共鳴石:連續施放兩個不同符文後,第三個範圍 +20% —— 一顆河石般圓潤的共鳴石,兩個不同的符文繞著它轉;
     發動時兩個符文從主角身邊升起成三角形的兩個角,第三角補上,三個字之間連起光線,一圈圈共鳴波紋往外擴(範圍變大) */
  D('runeStone', {
    z: '圓潤共鳴石、兩個符文繞著轉 → 主角身邊升起三個符文成三角、字與字連光線 → 一圈圈共鳴波紋往外擴',
    c: 0x80a0c0, c1: 0xc0e0ff, arrive: 'rise',
    model: () => { const g = group(); g.add(mesh(sph('rsS', 0.3, 20, 14), solid({ c: 0x707a88, e: 0x80b0e0, h: 0xe0f0ff, metal: 0.05, rimK: 0.6, I: 0.95, vein: 0.3, vp: 3, ns: 2, glow: 0.05 }), null, null, [1, 0.72, 0.9]));
      ['ᚠ', 'ᛁ'].forEach((ch, i) => { const r0 = runePlate(ch, '#c0e0ff', 0.2); r0.position.set(i ? -0.45 : 0.45, 0, 0); g.add(r0); }); return g; },
    idle: (g, t) => { g.rotation.y = t * 1.6; },
    fire(c) {
      const s = c.sc, CH = ['ᚦ', 'ᚨ', 'ᚱ'];
      if (c.get && ok()) { const g = this.model(c); above(g, 1.1, 2.4, () => g.scale.setScalar(s * 0.9)); }
      CH.forEach((ch, i) => later(i * 0.12, () => { const a = face() + i / 3 * TAU; sig(ch, 0, 0, 0, { c: 0xc0e0ff, e: 0xffffff, s: 0.45, life: 0.95, rise: 0.25, I: 1.4, follow: () => { const h = heroAt(0); const q = at(h.x, h.z, a, 1.1); return { x: q.x, z: q.z }; } }); }));
      later(0.36, () => { const h = heroAt(0); if (!lowQ()) { for (let i = 0; i < 3; i++) { const a0 = face() + i / 3 * TAU, a1 = face() + (i + 1) / 3 * TAU, A = at(h.x, h.z, a0, 1.1), B = at(h.x, h.z, a1, 1.1); bolt(v3(A.x, 1, A.z), v3(B.x, 1, B.z), { c: 0xa0d0ff, w: 0.03, life: 0.35, jag: 0.05 }); } }
        [0, 0.15, 0.3].forEach((d, i) => later(d, () => ring(h.x, h.z, 1.2 + i * 0.5, { c: 0xa0d0ff, life: 0.5, w: 0.04 }))); });
    }
  });

  /* 21 北境刻刀:符文地形生成時,邊緣追加 4 枚符刃 —— 一把骨柄短刻刀(刃口帶冰霜);
     發動時四把刻刀虛影從地形中心往四個方向飛到邊緣,插地時「刻」出一個小符號並濺起石屑 */
  D('northKnife', {
    z: '骨柄霜刃短刻刀 → 四把刻刀虛影從地形中心飛到邊緣 → 插地「刻」出小符號、濺石屑',
    c: 0xd0d8e8, c1: 0xffffff, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(ext('nkB', () => shape([[0, 0.05], [0.06, 0.02], [0.07, 0.32], [0.02, 0.45], [0, 0.34]]), 0.012, 0.004), M.silver({ c: 0xd0d8e8 }), [-0.03, 0.15, 0]));
      g.add(mesh(cyl('nkH', 0.035, 0.03, 0.26, 8), std({ color: 0xe8dcc0, roughness: 0.7 }), [0, -0.08, 0])); g.add(mesh(tor('nkBand', 0.036, 0.008, 4, 10), M.silver(), [0, 0.04, 0], [Math.PI / 2, 0, 0])); return g; },
    idle: (g, t) => { g.rotation.set(0, t * 2, 0.3); },
    fire(c) {
      const z0 = c.a0 && c.a0.r != null && c.a0.x != null ? c.a0 : null, p = z0 ? { x: z0.x, z: z0.z } : tp(c), r = z0 ? z0.r : 1.6, s = c.sc * 0.8, CH = ['ᚷ', 'ᛚ', 'ᛞ', 'ᛗ'];
      for (let k = 0; k < (lowQ() ? 2 : 4); k++) { if (!ok()) continue; const a = k / 4 * TAU + 0.4, B = { x: p.x + Math.sin(a) * r, y: 0.2, z: p.z + Math.cos(a) * r }, kn = this.model(c); kn.scale.setScalar(s);
        show(kn, 0.95, (t) => { const q = seg(t, 0, 0.25), qq = ease.inQ(q); kn.position.set(lerp(p.x, B.x, q), lerp(1.2, 0.25, qq) + Math.sin(q * Math.PI) * 0.4, lerp(p.z, B.z, q)); kn.rotation.set(Math.PI * 0.6, a, 0, 'YXZ'); kn.scale.setScalar(s);
          if (q >= 1 && !kn.userData.f) { kn.userData.f = 1; if (X.stamp && ok()) X.stamp(CH[k], B.x, B.z, 0.35, { c: 0xd0e8ff, life: 0.9 }); burst(B.x, 0.1, B.z, { n: 5, c: 0xd0d8e0, c1: 0x707880, shape: 'shard', speed: 1.5, life: 0.35, size: 0.05, grav: 4, el: 0.8 }); } }, { in: 0.05, out: 0.3 }); }
    }
  });

  /* 22 黃金羊皮卷:金幣彈擊殺掉落符文碎屑、收集 5 枚回能量 —— 一卷金邊羊皮卷(兩端木軸);
     撿到碎屑時,碎屑化成金色小符文飛進主角頭上展開一半的卷軸,卷上的五格依序點亮;滿五格時整卷金光一閃 */
  D('goldScroll', {
    z: '兩端木軸的金邊羊皮卷在頭上展開一半 → 撿到的碎屑化成金色小符文飛進卷裡、五格依序亮 → 滿五格金光一閃',
    c: 0xe8c880, c1: 0xffe9a0, arrive: 'drop',
    paper: (n) => tex('gsP' + n, 256, 96, (g2, W, H) => { g2.fillStyle = '#e8d4a0'; g2.fillRect(0, 0, W, H); g2.strokeStyle = '#c89830'; g2.lineWidth = 6; g2.strokeRect(3, 3, W - 6, H - 6); for (let i = 0; i < 5; i++) { const x = 28 + i * 50; g2.beginPath(); g2.arc(x, H / 2, 16, 0, TAU); g2.fillStyle = i < n ? '#ffd040' : 'rgba(120,90,40,0.35)'; if (i < n) { g2.shadowColor = '#ffe080'; g2.shadowBlur = 12; } g2.fill(); g2.shadowBlur = 0; } }),
    model(c) { const g = group(), n = c && c.n != null ? c.n : 2, pm = std({ map: this.paper(n), side: T.DoubleSide, roughness: 0.9, emissive: 0x302010, emissiveIntensity: 0.3 });
      g.add(mesh(plane('gsPl', 0.9, 0.34), pm)); [-1, 1].forEach(sd => { g.add(mesh(cyl('gsRod', 0.035, 0.035, 0.42, 10), M.wood({ c: 0x6a4424 }), [sd * 0.47, 0, 0])); g.add(mesh(sph('gsKn', 0.04, 8, 6), M.gold(), [sd * 0.47, 0.23, 0])); g.add(mesh(sph('gsKn', 0.04, 8, 6), M.gold(), [sd * 0.47, -0.23, 0])); });
      g.userData.mats = [pm]; return g; },
    idle: (g, t) => { faceCam(g); g.position.y = Math.sin(t * 2) * 0.05; },
    fire(c) {
      const R0 = G.ownedRelic && G.ownedRelic('goldScroll'), n = R0 && R0.st ? (R0.st.n || 0) : 0, full = n === 0 && !c.get && c.hook === 'onPickup', s = c.sc * 0.9;
      if (!ok()) return; const g = this.model({ n: full ? 5 : Math.max(1, n) });
      above(g, 1.1, 2.5, (t) => { faceCam(g); g.scale.set(s * lerp(0.3, 1, ease.out(seg(t, 0, 0.25))), s, s); }, { out: 0.25 });
      for (let i = 0; i < (lowQ() ? 3 : 6); i++) later(i * 0.03, () => { const h = heroAt(0.5); pt({ x: h.x + rnd(-0.6, 0.6), y: 0.4, z: h.z + rnd(-0.6, 0.6), cx: h.x, cz: h.z, vy: 3.5, radial: -1, life: 0.5, c: 0xffe9a0, c1: 0xc89030, shape: 'rune', size: 0.12, I: 1.6 }); });
      if (full) later(0.4, () => { const h = heroAt(2.5); burst(h.x, 2.5, h.z, { n: 16, c: 0xffffff, c1: 0xffd040, shape: 'star', speed: 2.5, life: 0.5, size: 0.08 }); light(h.x, h.z, 0xffd060, 1.4, 0.3); });
    },
    fx: { puff: false }
  });

  /* 23 世界樹樹脂:符文地形結束時留下殘根 —— 一滴琥珀色樹脂(裡面封著一片小葉子);
     地形結束時,一大滴樹脂從上滴下、在地上攤成一灘琥珀,琥珀裡冒出一圈扭曲的樹根尖,兩秒後樹脂凝固變暗 */
  D('yggResin', {
    z: '封著一片小葉的琥珀樹脂滴 → 一大滴從上滴下攤成一灘琥珀 → 琥珀裡冒出一圈扭曲樹根尖、兩秒後凝固變暗',
    c: 0xd89030, c1: 0x80a040, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(lathe('ygD', [[0, -0.3], [0.17, -0.22], [0.22, -0.05], [0.14, 0.15], [0.04, 0.32], [0, 0.36]], 20), solid({ c: 0xd88a20, e: 0xffb040, h: 0xfff0c0, metal: 0.1, rimK: 0.7, I: 1.05, vein: 0.2, vp: 3, ns: 3, glow: 0.15, a: 0.85 })));
      g.add(mesh(sph('ygLeaf', 0.07, 8, 6), std({ color: 0x4a8030, emissive: 0x204010, emissiveIntensity: 0.5 }), [0, -0.08, 0], [0, 0, 0.5], [1.3, 0.25, 0.7])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; },
    fire(c) {
      const z0 = c.a0 && c.a0.r != null && c.a0.x != null ? c.a0 : null, p = z0 ? { x: z0.x, z: z0.z } : tp(c), r = z0 ? z0.r : 1.4, s = c.sc;
      if (ok()) { const g = this.model(c); atPt(g, 0.45, p, 0, (t) => { g.position.y = lerp(3.5, 0.2, ease.inQ(seg(t, 0, 0.3))); g.scale.set(s * 0.8, s * (0.8 + seg(t, 0.25, 0.32) * -0.5), s * 0.8); }, { out: 0.1 }); }
      later(0.3, () => {
        decal(p.x, p.z, r, 2, { c: 0xd88a20, life: 2.2, I: 0.8 }); burst(p.x, 0.15, p.z, { n: 8, c: 0xffc060, c1: 0xa05010, shape: 'bubble', speed: 1.5, life: 0.5, size: 0.08, grav: 4, el: 0.9 });
        if (ok()) { const pts = []; for (let i = 0; i < (lowQ() ? 5 : 9); i++) { const a = i / 9 * TAU + R() * 0.3, d = r * (0.4 + R() * 0.5); pts.push({ x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d, h: 0.5 + R() * 0.4, s: 0.9 }); } X.spikes(pts, { c: 0x5a3a1a, e: 0xd88a20, h: 0.6, r: 0.08, sides: 5, life: 2, vein: 0.9, metal: 0.05 }); }
      });
    },
    fx: { zoneLook: false }
  });

  /* 24 寒冬號角:施放冰符文後,下一次火符文多 10 點火傷 —— 一支冰晶螺旋羊角號(透明藍、角身一圈圈螺紋);
     發動時號角吹出一團白色寒霧往前飄,寒霧在主角手邊凝成一顆「封在冰裡的藍火」,等下一次火符文 */
  D('winterHorn', {
    z: '透明藍冰晶螺旋羊角號吹出一團白色寒霧 → 寒霧在主角手邊凝成一顆封在冰裡的藍火(等下一次火符文)',
    c: 0x9ad8ff, c1: 0x4060ff, arrive: 'form',
    model: () => { const g = group(), pts = [], rad = []; for (let i = 0; i <= 14; i++) { const u = i / 14, a = u * TAU * 1.25; pts.push([Math.cos(a) * 0.22 * (1 - u * 0.4), u * 0.55 - 0.25, Math.sin(a) * 0.22 * (1 - u * 0.4)]); rad.push(0.025 + u * 0.1); }
      g.add(mesh(taper('wnH', pts, rad, 12), M.ice({ c: 0xb8e4ff })));
      for (let i = 2; i < 14; i += 3) { const q = pts[i]; g.add(mesh(tor('wnB', 0.04 + i * 0.007, 0.008, 4, 14), glow({ c: 0x80c8ff, e: 0xffffff, I: 1.3 }), q, [Math.PI / 2, 0, 0])); } return g; },
    idle: (g, t) => { g.rotation.y = t * 0.9; },
    fire(c) {
      const s = c.sc, a = face();
      if (ok()) { const g = this.model(c); show(g, 0.9, (t) => { followHero(g, 1.5, 0.2, -0.25); g.rotation.set(0, a, 0.6); g.scale.setScalar(s * 0.8); }, { out: 0.25 }); }
      later(0.15, () => { const h = heroAt(1.4, 0.6, -0.25); for (let i = 0; i < (lowQ() ? 6 : 14); i++) { const f = at(0, 0, a, 1, rnd(-0.3, 0.3)); pt({ x: h.x, y: h.y, z: h.z, vx: f.x * rnd(1.5, 2.5), vz: f.z * rnd(1.5, 2.5), vy: rnd(-0.1, 0.3), life: 0.7, c: 0xffffff, c1: 0x9ad8ff, shape: 'smoke', size: 0.15, size1: 0.45, drag: 1.5, delay: i * 0.015 }); } });
      later(0.45, () => { if (!ok()) return; const core = group(mesh(ico('wnIce', 0.17, 0), M.ice({ c: 0xd8f0ff, a: 0.6 }))); if (K2.flameSpr) { const f = K2.flameSpr(0.28); f.material.color.set(0x6090ff); core.add(f); } core.add(halo(0x60a0ff, 0.6, 0.6));
        show(core, 1.2, (t) => { followHero(core, 1.1, 0.35, 0.45); core.rotation.y = t * 2; core.scale.setScalar(s * 0.9); }, { out: 0.35 }); });
    }
  });

  /* 25 符文獵手之眼:打中弱點屬性時傷害、削韌多 —— 一個骨框單眼鏡(鏡片上刻十字準星與四個箭頭符);
     發動時四個箭頭符從四邊往怪身上的一點收攏,收到時一個星形裂痕在那一點閃一下 */
  D('hunterEye', {
    z: '骨框單眼鏡(鏡片刻十字準星、四個箭頭符)→ 四個箭頭符從四邊往怪身上一點收攏 → 那一點星形裂痕一閃',
    c: 0xe8d0a0, c1: 0xff6050, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(tor('heF', 0.26, 0.04, 8, 28), std({ color: 0xe8dcc0, roughness: 0.6 })));
      const lens = new T.Mesh(gc('heL', () => new T.CircleGeometry(0.24, 28)), add(new T.MeshBasicMaterial({ map: tex('heRet', 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = 'rgba(150,200,255,0.18)'; g2.beginPath(); g2.arc(W / 2, H / 2, W / 2, 0, TAU); g2.fill(); g2.strokeStyle = '#ff8060'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(W / 2, 10); g2.lineTo(W / 2, H - 10); g2.moveTo(10, H / 2); g2.lineTo(W - 10, H / 2); g2.stroke(); g2.beginPath(); g2.arc(W / 2, H / 2, 18, 0, TAU); g2.stroke(); }), side: T.DoubleSide })));
      g.add(lens); g.add(mesh(cyl('heCh', 0.008, 0.008, 0.5, 4), M.gold(), [0.3, -0.25, 0], [0, 0, 0.6])); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t * 1.2) * 0.3); },
    fire(c) {
      const p = tp(c), y = p.e ? eh(p.e) : 0.9, s = c.sc;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => { faceCam(g); g.scale.setScalar(s * 0.9); }); }
      if (!ok()) return;
      for (let i = 0; i < (lowQ() ? 2 : 4); i++) { const a = i / 4 * TAU, ar = runePlate('ᛏ', '#ff8060', 0.3 * s);
        show(ar, 0.35, (t) => { const e = p.e && alive(p.e) ? p.e : null, q = ease.inQ(seg(t, 0, 0.25)), d = lerp(1.1, 0.1, q); ar.position.set((e ? e.x : p.x) + Math.sin(a) * d, y + Math.cos(a) * d * 0.5, (e ? e.z : p.z)); faceCam(ar); ar.rotateZ(-a + Math.PI); }, { in: 0.05, out: 0.08 }); }
      later(0.25, () => { burst(p.x, y, p.z, { n: lowQ() ? 4 : 8, c: 0xffffff, c1: 0xff5040, shape: 'star', speed: 2, life: 0.25, size: 0.1 }); light(p.x, p.z, 0xff6050, 1.1, 0.15); });
    }
  });

  /* 26 世界樹的枯枝:符文地形每 2 秒向外長出枝刺 —— 一根扭曲的枯樹枝(灰褐、樹皮剝落、末端分叉);
     發動時從地形中心往外「爆」出一圈彎曲的黑枝(不是直的錐),樹皮碎片往外噴 */
  D('deadBranch', {
    z: '扭曲灰褐枯枝(樹皮剝落、末端分叉)→ 地形中心往外爆出一圈彎曲黑枝 → 樹皮碎片往外噴',
    c: 0x6a5a48, c1: 0xa08a60, arrive: 'rise',
    branch: (k) => { const pts = [[0, 0, 0], [0.08, 0.25, 0.05], [0.02, 0.5, 0.1], [0.12, 0.72, 0.02], [0.06, 0.92, -0.05]]; return mesh(taper('dbB' + (k || 0), pts.map(q => [q[0] * (k % 2 ? -1 : 1), q[1], q[2]]), [0.06, 0.045, 0.03, 0.018, 0.004], 6), solid({ c: 0x4a3c30, e: 0x8a6a3a, h: 0xd0c0a0, metal: 0, rimK: 0.4, I: 0.9, vein: 0.9, vp: 12, ns: 6, glow: 0 })); },
    model() { const g = group(this.branch(0)); const b2 = this.branch(1); b2.position.y = 0.45; b2.rotation.z = 0.7; b2.scale.setScalar(0.5); g.add(b2); g.position.y = -0.45; return group(g); },
    idle: (g, t) => { g.rotation.y = t * 0.6; },
    fire(c) {
      const z0 = c.a0 && c.a0.r != null && c.a0.x != null ? c.a0 : null, p = z0 ? { x: z0.x, z: z0.z } : tp(c), r = z0 ? z0.r : 1.4, s = c.sc, n = lowQ() ? 3 : Math.min(8, 4 + ((c.lv || 1) * 1));
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.9)); }
      for (let i = 0; i < n; i++) { if (!ok()) continue; const a = i / n * TAU + rnd(-0.2, 0.2), b = this.branch(i);
        show(b, 0.6, (t) => { const q = ease.back(seg(t, 0, 0.18)), d = r * 0.3 + q * r * 0.5; b.position.set(p.x + Math.sin(a) * d, 0, p.z + Math.cos(a) * d); b.rotation.set(Math.cos(a) * 1.1, 0, -Math.sin(a) * 1.1); b.scale.setScalar(s * 0.9 * (q + 0.01)); }, { in: 0, out: 0.2 });
        later(0.1, () => burst(p.x + Math.sin(a) * r * 0.6, 0.3, p.z + Math.cos(a) * r * 0.6, { n: 4, c: 0xa08a60, c1: 0x4a3c30, shape: 'shard', speed: 2, life: 0.4, size: 0.06, grav: 4, a, spread: 0.8 })); }
    },
    fx: { shock: false, spike: false }
  });

  /* 27 弗雷的黃金野豬:Uruz 衝撞時召喚黃金野豬一起衝 —— 古利恩博斯帝(金鬃野豬,鬃毛會發光);
     那幾枚子彈就是一隻隻金色野豬在主角兩側一起往前衝,鬃毛拖出金色火花、蹄下揚塵 */
  D('goldBoar', {
    z: '金鬃發光的黃金野豬 → 子彈是一隻隻金野豬在主角兩側一起往前衝 → 鬃毛拖金色火花、蹄下揚塵',
    c: 0xffc940, c1: 0xfff0a0, arrive: 'form',
    boar: () => { if (!X.beast) return group(mesh(sph('gbS', 0.3, 10, 8), M.gold())); const b = X.beast('pig', { pal: { base: 0xd8a030, belly: 0xf0d080, ear: 0xb07820, nose: 0x8a5a20 }, mat: { rim: 0xfff0a0, rimK: 0.9, em: 0x6a4010, emI: 0.5 } });
      b.add(mesh(cone('gbTusk', 0.03, 0.14, 5), std({ color: 0xfff6e0 }), [0.08, 0.35, 0.5], [-1.2, 0, 0])); b.add(mesh(cone('gbTusk', 0.03, 0.14, 5), std({ color: 0xfff6e0 }), [-0.08, 0.35, 0.5], [-1.2, 0, 0])); return b; },
    model() { return this.boar(); },
    idle: (g, t) => { g.rotation.y = t * 0.8; if (g.run) g.run(t, 0.6); },
    fire(c) { const s = c.sc; if (c.get && ok()) { const g = this.boar(); above(g, 1.2, 2.2, (t) => { g.scale.setScalar(s * 0.8); g.rotation.y = t; if (g.run) g.run(t, 1); }); } },
    fx: { bullet(b) { if (!ok(2)) return; const g = SIG.goldBoar.boar(); g.scale.setScalar(0.85); K2.onBullet(b, g, { y: 0, upd: (t, o) => { if (o.run) o.run(t, 1); if (R() < 0.6) pt({ x: b.x + rnd(-0.2, 0.2), y: 0.6, z: b.z + rnd(-0.2, 0.2), vy: 0.5, life: 0.3, c: 0xfff0a0, c1: 0xffa020, shape: 'spark', size: 0.05, I: 2 }); if (R() < 0.3) pt({ x: b.x, y: 0.05, z: b.z, vy: 0.4, life: 0.5, c: 0xc0a080, c1: 0x6a5a40, shape: 'smoke', size: 0.15, size1: 0.3 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.5, b.z, { n: 8, c: 0xfff0a0, c1: 0xc08020, shape: 'star', speed: 2, life: 0.35, size: 0.07 }); } }
  });

  /* 28 海姆達爾的號角:施放 Isa 或 Hagalaz 後標記最近敵人,0.5 秒後落下雷冰打擊 —— 加拉爾號角(長長 S 形銅管、末端圓盤喇叭口);
     標記是一個「守望者之眼」的光圈在怪頭上睜開,0.5 秒後一道冰藍雷柱從天直落、地面結一圈霜 */
  D('heimdall', {
    z: 'S 形長銅管加拉爾號角(圓盤喇叭口)→ 怪頭上睜開守望者之眼光圈 → 0.5 秒後冰藍雷柱從天直落、地面結霜',
    c: 0xd0a040, c1: 0xb0e0ff, arrive: 'drop',
    model: () => { const g = group(), bm = M.gold({ c: 0xc89040 }), pts = [[0, -0.45, 0], [0.12, -0.25, 0], [0.02, 0, 0], [-0.1, 0.22, 0], [0, 0.42, 0], [0.12, 0.55, 0]];
      g.add(mesh(taper('hmT', pts, [0.02, 0.022, 0.025, 0.03, 0.035, 0.045], 8), bm)); g.add(mesh(cyl('hmBell', 0.16, 0.05, 0.06, 20, true), bm, [0.13, 0.6, 0], [0, 0, -0.5]));
      g.add(mesh(cyl('hmDisc', 0.16, 0.16, 0.012, 20), M.gold({ c: 0xe8b850 }), [0.145, 0.63, 0], [0, 0, -0.5])); return g; },
    idle: (g, t) => { g.rotation.set(0, t * 0.9, 0.2); },
    fire(c) {
      const p = tp(c, 10), s = c.sc, y = p.e ? eh(p.e) + 0.9 : 1.8;
      if (ok()) { const g = this.model(c); above(g, 0.7, 2.5, (t) => { g.scale.setScalar(s * 0.8); g.rotation.set(0, face(), -0.6); }, { out: 0.2 }); }
      if (ok()) { const eye = new T.Mesh(plane('hmEye', 1, 1), add(new T.MeshBasicMaterial({ map: tex('hmEyeT', 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.strokeStyle = '#d0f0ff'; g2.lineWidth = 5; g2.shadowColor = '#80c0ff'; g2.shadowBlur = 10; g2.beginPath(); g2.moveTo(8, H / 2); g2.quadraticCurveTo(W / 2, 12, W - 8, H / 2); g2.quadraticCurveTo(W / 2, H - 12, 8, H / 2); g2.stroke(); g2.fillStyle = '#e0f8ff'; g2.beginPath(); g2.arc(W / 2, H / 2, 14, 0, TAU); g2.fill(); }), color: 0xd0f0ff })));
        atPt(eye, 0.55, p, y, (t) => { faceCam(eye); eye.scale.set(0.9 * s, 0.9 * s * ease.out(seg(t, 0, 0.15)) + 0.01, 1); }, { in: 0, out: 0.08 }); }
      later(0.5, () => { const e = p.e && alive(p.e) ? p.e : null, x = e ? e.x : p.x, z = e ? e.z : p.z; if (ok()) X.pillar(x, z, 0.4, 7, { c: 0x80c0ff, e: 0xd0f0ff, I: 0.55, life: 0.4, grow: 0.06, top: 0.4, core: 0.12 });
        bolt(v3(x, 7, z), v3(x, 0.2, z), { c: 0xe0f4ff, w: 0.09, life: 0.18, jag: 0.25 }); decal(x, z, 1.1, 1, { c: 0xd0f0ff, life: 1 }); burst(x, 0.3, z, { n: lowQ() ? 6 : 12, c: 0xffffff, c1: 0x80c0ff, shape: 'shard', speed: 3, life: 0.4, size: 0.07, grav: 3 }); X.shake && X.shake(0.07); });
    },
    fx: { zap: false, shock: false }
  });

  /* 29 岡尼爾長槍碎片:符文直線彈多穿透幾名敵人 —— 一截斷掉的長槍槍頭(刻滿符文的葉形刃、斷口參差);
     發動時槍頭虛影沿著主角面向直直刺出,穿過的每個位置留一圈往外擴的穿透環(像被刺穿的空氣) */
  D('gungnir', {
    z: '刻滿符文的葉形斷槍頭(斷口參差)→ 虛影沿面向直刺出去 → 穿過的位置一個個留下往外擴的穿透環',
    c: 0xd8d0e0, c1: 0xffe0a0, arrive: 'drop',
    model: () => { const g = group(), sm = solid({ c: 0xb8b8c8, e: 0xffd080, h: 0xffffff, metal: 0.9, rimK: 0.8, I: 1, vein: 0.6, vp: 9, ns: 6, glow: 0.1 });
      g.add(mesh(ext('gnBl', () => shape([[0, 0.55], [0.1, 0.25], [0.08, -0.1], [0.04, -0.18], [-0.02, -0.12], [-0.05, -0.2], [-0.08, -0.08], [-0.1, 0.25]]), 0.03, 0.01), sm));
      g.add(mesh(cyl('gnSock', 0.035, 0.045, 0.18, 8), M.dark({ c: 0x3a3030 }), [0, -0.28, 0])); for (let i = 0; i < 3; i++) { const r0 = runePlate(['ᚷ', 'ᚢ', 'ᚾ'][i], '#ffe0a0', 0.12); r0.position.set(0, 0.25 - i * 0.12, 0.025); g.add(r0); } return g; },
    idle: (g, t) => { g.rotation.set(0, t * 1.5, 0); },
    fire(c) {
      const pp = P(), a = face(), s = c.sc, n = lowQ() ? 2 : 2 + Math.min(3, c.lv || 1);
      if (ok()) { const g = this.model(c); show(g, 0.45, (t) => { const f = at(pp.x, pp.z, a, 0.5 + ease.out(seg(t, 0, 0.3)) * 5); g.position.set(f.x, 0.9, f.z); g.rotation.set(Math.PI / 2, 0, -a); g.scale.setScalar(s); if (R() < 0.6) pt({ x: f.x, y: 0.9, z: f.z, life: 0.3, c: 0xffe0a0, c1: 0xb0a0ff, shape: 'spark', size: 0.06, I: 1.8 }); }, { in: 0.04, out: 0.12 }); }
      for (let i = 0; i < n; i++) later(0.06 + i * 0.07, () => { const f = at(pp.x, pp.z, a, 1.2 + i * 1.1); if (ok()) { const rg = new T.Mesh(tor('gnR', 0.35, 0.025, 4, 24), glow({ c: 0xffe0a0, e: 0xffffff, I: 1.5 })); show(rg, 0.35, (t) => { rg.position.set(f.x, 0.9, f.z); rg.rotation.set(0, a, 0); rg.scale.setScalar(lerp(0.4, 1.6, ease.out(seg(t, 0, 0.35)))); fadeEn(rg.material, 1 - seg(t, 0.15, 0.35)); }, { in: 0, out: 0 }); } });
    }
  });

  /* 30 布拉基的詩歌豎琴:每連續施放幾次符文,音波追擊最近敵人並打斷 —— 一把北歐里拉琴(弧形琴身、五根發光琴弦);
     發動時琴在主角身邊一撥、琴弦一根根亮;子彈是一道「五線琴弦」組成的弧形音波,邊飛邊抖,後面拖著音符 */
  D('bragiHarp', {
    z: '弧形琴身、五根發光琴弦的北歐里拉琴在身邊一撥 → 子彈是五道琴弦組成的弧形音波邊飛邊抖、拖著音符',
    c: 0xe8d0ff, c1: 0xffe0a0, arrive: 'drop',
    model: () => { const g = group(), wm = M.wood({ c: 0x8a5a30 });
      g.add(mesh(taper('bhL', [[-0.2, -0.3, 0], [-0.3, 0, 0], [-0.24, 0.3, 0], [-0.12, 0.4, 0]], [0.04, 0.035, 0.03, 0.025], 6), wm)); g.add(mesh(taper('bhR', [[0.2, -0.3, 0], [0.3, 0, 0], [0.24, 0.3, 0], [0.12, 0.4, 0]], [0.04, 0.035, 0.03, 0.025], 6), wm));
      g.add(mesh(box('bhTop', 0.3, 0.04, 0.04), wm, [0, 0.4, 0])); g.add(mesh(box('bhBody', 0.46, 0.12, 0.08), wm, [0, -0.32, 0]));
      for (let i = 0; i < 5; i++) g.add(mesh(cyl('bhS', 0.006, 0.006, 0.68, 4), glow({ c: 0xe8d0ff, e: 0xffffff, I: 1.5 }), [-0.1 + i * 0.05, 0.05, 0.01])); return g; },
    idle: (g, t) => { g.rotation.y = Math.sin(t) * 0.6; },
    wave: () => { const g = group(); for (let i = 0; i < 5; i++) g.add(mesh(tor('bhW' + i, 0.5 + i * 0.03, 0.012, 3, 18, Math.PI * 0.6), glow({ c: i % 2 ? 0xffe0a0 : 0xe8d0ff, e: 0xffffff, I: 1.6, flow: 6 }), [0, (i - 2) * 0.06, 0], [Math.PI / 2, 0, Math.PI * 0.2])); return g; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 0.8, (t) => { followHero(g, 1.4, 0.1, 0.5); faceCam(g); g.scale.setScalar(s * 0.8); g.children.slice(4).forEach((st, i) => { st.scale.x = 1 + (t > i * 0.06 ? Math.sin(t * 60) * 0.8 * (1 - seg(t, i * 0.06, 0.6)) : 0); }); }, { out: 0.25 }); }
      for (let i = 0; i < (lowQ() ? 2 : 4); i++) later(0.05 + i * 0.08, () => { const h = heroAt(1.4, 0.1, 0.5); sig(['♪', '♫', '♩', '♬'][i], h.x, h.y, h.z, { c: 0xe8d0ff, e: 0xffffff, s: 0.35, life: 0.8, rise: 0.6, I: 1.3 }); });
    },
    fx: { bullet(b) { if (!ok()) return; const w = SIG.bragiHarp.wave(); K2.onBullet(b, w, { upd: (t, o) => { o.rotation.y += 0; o.children.forEach((ch, i) => { ch.position.y = (i - 2) * 0.06 + Math.sin(t * 40 + i) * 0.03; }); if (R() < 0.25) sig(['♪', '♫'][R() < 0.5 ? 0 : 1], b.x, 1, b.z, { c: 0xe8d0ff, s: 0.25, life: 0.5, rise: 0.3, I: 1.1 }); } }); }, trail: false,
      bulletEnd(b) { ring(b.x, b.z, 0.8, { c: 0xe8d0ff, life: 0.3 }); burst(b.x, 0.9, b.z, { n: 6, c: 0xffffff, c1: 0xd0b0ff, shape: 'star', speed: 1.6, life: 0.3, size: 0.06 }); } }
  });

  RS.batch2 = Object.keys(SIG).length - (RS.batch1 || 0);
  if (RS.reg) RS.reg();
});
