/* ============================================
   秘儀地城 · 導演層:西洋占星(04t4)
   ────────────────────────────────────────────
   材質語言:準確的星座連線、刻紋行星、流線光軌;動作:追蹤、星軌、熱度收放、引力。
   同一個 fx(aFire / aWater / aAir / aEarth)的不同星座各有自己的主體,不只是同一個元素色。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined') return;
  const D = ArcDirector, S = D.S;
  const TAU = Math.PI * 2;
  const aimOf = (G, ctx) => (ctx && ctx.aim != null ? ctx.aim : G.p.face);

  /* 星座連線(原創簡化,星點位置照常見的星座圖排) */
  const CONST = {
    aries: [[[0, 0], [0.45, 0.18], [0.75, 0.32], [0.88, 0.5]]],
    leo: [[[0, 0], [0.3, 0.05], [0.55, 0.0], [0.78, 0.22], [0.72, 0.5], [0.55, 0.62], [0.62, 0.85], [0.8, 0.95]], [[0.55, 0.0], [0.45, 0.35], [0.72, 0.5]]],
    sagittarius: [[[0.1, 0.2], [0.35, 0.3], [0.5, 0.15], [0.7, 0.3], [0.55, 0.5], [0.35, 0.3]], [[0.7, 0.3], [0.95, 0.55]], [[0.55, 0.5], [0.6, 0.8]]]
  };
  D.CONST = CONST;
  /* 星座圖:星點 + 細光連線,放在 (x,y,z) 面向鏡頭,大小 s */
  const constellation = (name, o) => {
    const K = D.K, g = K.group(), T = THREE;
    const lines = CONST[name] || CONST.aries;
    const pts = [];
    const lm = K.glow({ c: o.c || 0xffc080, e: 0xffffff, a: 0.9, ov: 0.2, core: 0.9 });
    lines.forEach(L => {
      for (let i = 0; i < L.length; i++) {
        pts.push(L[i]);
        if (i) {
          const [x1, y1] = L[i - 1], [x2, y2] = L[i];
          const len = Math.hypot(x2 - x1, y2 - y1);
          const bar = K.mesh(K.geo('cbar', () => new T.BoxGeometry(1, 0.03, 0.03)), lm, { x: (x1 + x2) / 2 - 0.5, y: (y1 + y2) / 2 - 0.5, z: 0, s: [len, 1, 1] });
          bar.rotation.z = Math.atan2(y2 - y1, x2 - x1);
          g.add(bar);
        }
      }
    });
    const sm = K.flat(K.soft(), { c: o.c || 0xffd0a0, e: 0xffffff, a: 1, ov: 0.15 });
    pts.forEach(([x, y], i) => { const s = K.board(K.soft(), { w: 0.22, h: 0.22, ro: 13 }); s.material = sm; s.position.set(x - 0.5, y - 0.5, 0.01); s.scale.setScalar(i % 3 ? 0.18 : 0.28); g.add(s); });
    return g;
  };
  D.constellation = constellation;

  /* 羊角形的焦痕(地上):兩道往外捲的弧 */
  const ramTex = () => D.K.tex('ramscorch', 256, 256, (g, W) => {
    g.clearRect(0, 0, W, W); g.translate(W / 2, W / 2); g.lineCap = 'round';
    [-1, 1].forEach(sd => {
      g.save(); g.scale(sd, 1);
      g.strokeStyle = 'rgba(60,40,0,0.85)'; g.lineWidth = W * 0.1; g.shadowColor = 'rgba(0,30,0,1)'; g.shadowBlur = W * 0.05;
      const spiral = () => { g.beginPath(); for (let i = 0; i <= 40; i++) { const k = i / 40, a = -Math.PI * 0.5 + k * Math.PI * 1.6, r = W * 0.34 * (1 - k * 0.65); const px = W * 0.05 + Math.cos(a) * r * 0.9, py = W * 0.12 + Math.sin(a) * r; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); };
      spiral();
      g.shadowBlur = 0; g.strokeStyle = 'rgba(255,230,0,0.95)'; g.lineWidth = W * 0.03; spiral();
      g.restore();
    });
  });

  /* 共用:火海地形(三張火象牌都留,樣子各自不同) */
  const fireZone = (z, pat) => D.F.fireSea(z, { n: Math.round(8 + z.r * 4), c: 0xff4a10, e: 0xffd070, pattern: pat, pc: 0x3a0c00, pe: 0xffa040 });

  /* ═════════ ♈ 牡羊(火象單卡・標竿) ═════════
     引擎:前方 3 格爆炸 10 點撞退(shock 半徑 1.7)+ 同一處火海 3 秒。
     演出:燃焰雙羊角從主角往前合攏突出、撞在真實落點上爆開;落點留羊角形焦痕,轉成三秒火海。 */
  S.aries = {
    mark() { },
    cast(G, ctx) {
      const K = D.K, st = D.state('aries');
      st.a = aimOf(G, ctx);
      const h = K.hero();
      const c = constellation('aries', { c: 0xffa060 });
      c.position.set(h.x, 2.6, h.z + 0.4);
      K.put(c, 0.55, (k, dt, it, obj) => { K.face(c); c.scale.setScalar(1.6 * K.ease.out(K.seg(k, 0, 0.3))); K.alpha(c, 1 - K.seg(k, 0.5, 1)); });
    },
    shock(x, z, r) {
      const K = D.K, P = D.P, st = D.state('aries');
      if (st.hit) return; st.hit = 1;
      const h = K.hero(), a = st.a != null ? st.a : Math.atan2(x - h.x, z - h.z);
      /* 雙角:從落點後方 1.6 格衝到落點,同時往中間合攏 */
      const g = K.group(); g.position.set(x, 0.75, z); g.rotation.y = a;
      const mat = K.solid({ c: 0x6a2410, e: 0xffa040, h: 0xffe0b0, rim: 1.3, glow: 0.45, stripe: 1, metal: 0.3, ns: 4 });
      const hl = K.mesh(P.hornGeo(-1), mat, { s: 1.9 }), hr = K.mesh(P.hornGeo(1), mat, { s: 1.9 });
      [hl, hr].forEach(m => { m.rotation.y = Math.PI; g.add(m); });
      const aura = K.mesh(P.hornGeo(1), K.glow({ c: 0xff6010, e: 0xffe090, a: 0.8, ov: 0.3, side: THREE.BackSide }), { s: 2.1 }); aura.rotation.y = Math.PI; g.add(aura);
      const aura2 = K.mesh(P.hornGeo(-1), aura.material, { s: 2.1 }); aura2.rotation.y = Math.PI; g.add(aura2);
      K.put(g, 0.75, (k, dt, it, obj, t) => {
        const f = K.ease.out(K.clamp(t / 0.16, 0, 1));
        g.position.set(x - Math.sin(a) * 1.6 * (1 - f), 0.75, z - Math.cos(a) * 1.6 * (1 - f));
        const close = 0.35 * (1 - f);
        hl.position.x = -close; hr.position.x = close; aura.position.x = close; aura2.position.x = -close;
        K.U(g, 'uDis', K.seg(k, 0.5, 1));
      });
      /* 撞上:往前噴的火、往兩側翻開的火舌 */
      K.p({ x, y: 0.8, z, cell: 'glow', color: 0xff7020, size: 3, size1: 4, life: 0.2, alpha: 0.75 });
      K.spray(x, 0.6, z, { n: 14, a, spread: 1.6, cell: 'flame', color: 0xffe8b0, color1: 0xff3a08, speed: 6, up: 0.6, size: 0.7, size1: 0.1, life: 0.45, rot: 0, drag: 2 });
      K.spray(x, 0.5, z, { n: 10, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xff5010, speed: 8, size: 0.3, size1: 0.04, life: 0.35, grav: -8, drag: 1.5 });
      K.light(x, z, 0xff6020, 1.8, 0.3);
      K.shake(0.18);
    },
    zone(z) { fireZone(z, ramTex()); },
    tick(z) { D.F.pulse(z); },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 3, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, speed: 2, up: 1, size: 0.5, size1: 0.1, life: 0.35, rot: 0 }); },
    puff() { }, zap() { }, slash() { }
  };

  /* ═════════ ♌ 獅子(火象單卡・標竿) ═════════
     引擎:熱度 +15;主角身邊一圈火環推開貼身的怪、腳下大片火海 3 秒(半徑 2.4,固定在施放的位置)。
     演出:金獅側影從主角背後升起、一圈鬃焰往外張開成全向的鬃環推開怪;火海留在當次腳下。 */
  S.leo = {
    mark() { },
    cast(G, ctx) {
      const K = D.K, P = D.P;
      const h = K.hero();
      /* 金獅頭:從主角身後升起、吼一下(放大一拍)再散 */
      const lion = K.board(P.lionTex(), { w: 2.6, h: 2.6, c: 0x7a2a00, e: 0xffe070, a: 0, ov: 0.55, ro: 3 });
      lion.position.set(h.x, 1.6, h.z - 0.9);
      K.put(lion, 0.85, (k, dt, it, obj, t) => {
        const w = K.ease.back(K.clamp(t / 0.22, 0, 1));
        lion.scale.setScalar(2.6 * w * (1 + 0.1 * Math.sin(K.clamp((t - 0.15) / 0.25, 0, 1) * Math.PI)));
        lion.position.y = 1.6 + 0.7 * K.ease.out(K.clamp(t / 0.3, 0, 1));
        K.face(lion);
        K.alpha(lion, Math.min(1, t / 0.12) * (1 - K.seg(k, 0.55, 1)));
        lion.material.uniforms.uDis.value = K.seg(k, 0.55, 1);
      });
      /* 鬃環:24 片焰瓣,從身體往外張(半徑跟引擎推開的範圍一樣:2.4) */
      const R = 2.4, ring = K.group(); ring.position.set(h.x, 0.05, h.z);
      const mat = K.glow({ c: 0xff6010, e: 0xffe8a0, a: 1, ov: 0.45, core: 0.7 });
      const n = K.n(24), petals = [];
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU;
        const p = K.mesh(P.flameBladeGeo(), mat, { s: 1 });
        p.userData.a = a;
        ring.add(p); petals.push(p);
      }
      K.put(ring, 0.7, (k, dt, it, obj, t) => {
        const f = K.ease.out(K.clamp(t / 0.25, 0, 1)), fade = 1 - K.seg(k, 0.5, 1);
        petals.forEach((p, i) => {
          const a = p.userData.a, d = 0.4 + (R - 0.6) * f;
          p.position.set(Math.sin(a) * d, 0, Math.cos(a) * d);
          p.rotation.order = 'YXZ'; p.rotation.set(1.25 - 0.65 * f, a, 0);
          const s = (1.4 + (i % 2) * 0.5) * fade * (0.4 + 0.6 * f);
          p.scale.set(s, s * 1.3, s);
        });
      });
      K.p({ x: h.x, y: 0.8, z: h.z, cell: 'glow', color: 0xffa030, size: 3.6, size1: 5.2, life: 0.25, alpha: 0.6 });
      K.light(h.x, h.z, 0xffa030, 1.8, 0.4);
    },
    zone(z) { fireZone(z, null); },
    tick(z) { D.F.pulse(z); },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 3, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, speed: 2, up: 1, size: 0.5, size1: 0.1, life: 0.35, rot: 0 }); },
    puff() { }, shock() { }, zap() { }, slash() { }
  };

  /* ═════════ ♐ 射手(火象單卡・標竿) ═════════
     引擎:射出 10 點追蹤火箭(子彈)+ 遠處火雨 + 火海 3 秒。
     演出:半人馬座的弓拉滿、射出帶彗尾的火箭(子彈的主體就是那支箭,跟著追蹤轉向);
     遠處落點一陣火箭雨落下,火海每一跳再落幾支。 */
  S.sagittarius = {
    mark() { },
    cast(G, ctx) {
      const K = D.K, P = D.P, st = D.state('sagittarius');
      const h = K.hero(), a = aimOf(G, ctx);
      st.a = a;
      const g = K.group(); g.position.set(h.x, 1.0, h.z); g.rotation.y = a; g.scale.setScalar(1.7);
      const bow = K.mesh(P.bowGeo(), K.solid({ c: 0x8a4a14, e: 0xffc060, h: 0xfff0c0, rim: 1.2, glow: 0.35, metal: 0.4 }), { s: 1 });
      bow.rotation.y = Math.PI;
      bow.position.z = 0.55;
      g.add(bow);
      const str = K.mesh(K.geo('bowstr', () => new THREE.BoxGeometry(1.75, 0.025, 0.025)), K.glow({ c: 0xffe0a0, e: 0xffffff, a: 1, ov: 0.3, core: 1 }), { y: 0, z: 0.4 });
      g.add(str);
      const c = constellation('sagittarius', { c: 0xffb070 });
      c.position.set(0, 1.5, -0.2); g.add(c);
      K.put(g, 0.6, (k, dt, it, obj, t) => {
        K.face(c); c.scale.setScalar(2 * K.ease.out(K.seg(k, 0, 0.3)));
        /* 弦往後拉,射出時彈回 */
        const pull = t < 0.08 ? t / 0.08 : Math.max(0, 1 - (t - 0.08) / 0.06);
        str.position.z = 0.4 - 0.35 * pull;
        K.U(g, 'uDis', K.seg(k, 0.5, 1)); K.alpha(c, 1 - K.seg(k, 0.5, 1)); K.alpha(str, 1 - K.seg(k, 0.4, 0.8));
      });
    },
    bullet(b) {
      const K = D.K, P = D.P;
      const ar = K.mesh(P.arrowGeo(), K.solid({ c: 0x5a2a10, e: 0xffa040, h: 0xffe0b0, glow: 0.6, rim: 1.4 }), { s: 1.1 });
      const head = K.mesh(K.geo('sph8', () => new THREE.SphereGeometry(1, 10, 8)), K.glow({ c: 0xff7020, e: 0xfff0c0, a: 1, ov: 0.3, core: 0.9 }), { s: 0.28 });
      head.position.z = 0.85; ar.add(head);
      const body = K.group(); body.add(ar);
      b.mesh.add(body); b._body = body;
    },
    trail(b, dt) {
      const K = D.K;
      b._em = (b._em || 0) - dt;
      if (b._em > 0) return; b._em = 0.016;
      const bx = -b.vx / (b.speed || 12), bz = -b.vz / (b.speed || 12);
      K.p({ x: b.x + bx * 0.5, y: 0.8, z: b.z + bz * 0.5, vx: bx * 2, vy: 0.4, vz: bz * 2, cell: 'flame', color: 0xffe8b0, color1: 0xff4010, size: 0.55, size1: 0.05, life: 0.32, rot: 0 });
      K.p({ x: b.x + bx * 0.8, y: 0.8, z: b.z + bz * 0.8, vx: bx, vy: 0.2, vz: bz, cell: 'glow', color: 0xff6020, size: 0.7, size1: 0.2, life: 0.2, alpha: 0.6 });
    },
    end(b) {
      const K = D.K;
      K.spray(b.x, 0.8, b.z, { n: 8, a: Math.atan2(b.vx, b.vz), spread: 1.4, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xff5010, speed: 6, size: 0.3, size1: 0.04, life: 0.3, drag: 2 });
    },
    /* 遠處的火雨:幾支小火箭從高空斜落進火海的範圍 */
    rain(z, n) {
      const K = D.K, P = D.P;
      for (let i = 0; i < K.n(n); i++) {
        const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * z.r * 0.9, px = z.x + Math.sin(a) * d, pz = z.z + Math.cos(a) * d;
        const dl = Math.random() * 0.25;
        const ar = K.mesh(P.arrowGeo(), K.solid({ c: 0x5a2a10, e: 0xffa040, glow: 0.8, rim: 1.4 }), { s: 0.7 });
        ar.rotation.x = Math.PI / 2 - 0.35;
        K.put(ar, 0.7, (k, dt, it, obj, t) => {
          const f = K.clamp((t - dl) / 0.22, 0, 1);
          ar.position.set(px, 4.5 * (1 - f) + 0.2, pz - 1.6 * (1 - f));
          ar.visible = t > dl;
          if (f >= 1 && !ar.userData.l) { ar.userData.l = 1; K.spray(px, 0.3, pz, { n: 4, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, speed: 2.5, up: 1.2, size: 0.5, size1: 0.1, life: 0.35, rot: 0 }); }
          K.U(ar, 'uDis', K.seg(k, 0.55, 1));
        });
      }
    },
    zone(z) { S.sagittarius.rain(z, 7); fireZone(z, null); },
    tick(z) { D.F.pulse(z); S.sagittarius.rain(z, 3); },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 3, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, speed: 2, up: 1, size: 0.5, size1: 0.1, life: 0.35, rot: 0 }); },
    puff() { }, shock() { }, zap() { }, slash() { }
  };

  /* ═════════════════ 占星其餘 37 招(0.77.0) ═════════════════ */
  const F = D.F, P = D.P, T3 = () => THREE;
  const zoneAlive = F.zoneAlive, enemyAt = F.enemyAt;
  Object.assign(CONST, {
    cancer: [[[0.2, 0.9], [0.4, 0.6], [0.5, 0.45], [0.6, 0.6], [0.8, 0.9]], [[0.5, 0.45], [0.5, 0.1]]],
    scorpio: [[[0.05, 0.8], [0.25, 0.7], [0.4, 0.55], [0.5, 0.35], [0.62, 0.2], [0.8, 0.15], [0.92, 0.3], [0.88, 0.45]]],
    pisces: [[[0.05, 0.2], [0.3, 0.35], [0.5, 0.5], [0.7, 0.7], [0.9, 0.85]], [[0.5, 0.5], [0.75, 0.3], [0.95, 0.15]]],
    gemini: [[[0.25, 0.05], [0.25, 0.5], [0.2, 0.95]], [[0.75, 0.05], [0.75, 0.5], [0.8, 0.95]], [[0.25, 0.5], [0.75, 0.5]]],
    libra: [[[0.1, 0.4], [0.5, 0.25], [0.9, 0.4]], [[0.5, 0.25], [0.5, 0.85]], [[0.1, 0.4], [0.2, 0.7]], [[0.9, 0.4], [0.8, 0.7]]],
    aquarius: [[[0.05, 0.3], [0.25, 0.5], [0.45, 0.3], [0.65, 0.5], [0.85, 0.3]], [[0.05, 0.6], [0.25, 0.8], [0.45, 0.6], [0.65, 0.8], [0.85, 0.6]]],
    taurus: [[[0.1, 0.1], [0.35, 0.4], [0.5, 0.55], [0.65, 0.4], [0.9, 0.1]], [[0.5, 0.55], [0.5, 0.9]]],
    virgo: [[[0.1, 0.9], [0.25, 0.6], [0.4, 0.45], [0.55, 0.5], [0.7, 0.3], [0.85, 0.15]], [[0.4, 0.45], [0.35, 0.15]]],
    capricorn: [[[0.1, 0.3], [0.4, 0.8], [0.7, 0.6], [0.9, 0.2], [0.55, 0.35], [0.1, 0.3]]]
  });
  const consAt = (name, x, y, z, o) => { const K = D.K, c = constellation(name, o); c.position.set(x, y, z); K.put(c, o.life || 0.7, (k) => { K.face(c); c.scale.setScalar((o.s || 1.6) * K.ease.out(K.seg(k, 0, 0.3))); K.alpha(c, 1 - K.seg(k, 0.6, 1)); }); return c; };
  const enemiesIn = (x, z, r) => (D.K.G().enemies || []).filter(e => e.spawn <= 0 && Math.hypot(e.x - x, e.z - z) <= r + (e.r || 0.4));
  const buffOn = (G, id) => (G.p.buffs || []).some(b => b.id === id && b.t > 0);
  const aTex = (key, draw) => D.K.tex('as:' + key, 128, 128, (g, W) => { g.clearRect(0, 0, W, W); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = 'rgba(255,255,255,1)'; g.lineWidth = W * 0.07; draw(g, W); });
  const dropTex = () => aTex('drop', (g, W) => { g.beginPath(); g.moveTo(W / 2, W * 0.1); g.quadraticCurveTo(W * 0.85, W * 0.6, W / 2, W * 0.88); g.quadraticCurveTo(W * 0.15, W * 0.6, W / 2, W * 0.1); g.fill(); g.fillStyle = 'rgba(0,200,0,1)'; g.beginPath(); g.arc(W * 0.42, W * 0.6, W * 0.09, 0, TAU); g.fill(); });
  const poisonTex = (n) => aTex('poison' + (n || 1), (g, W) => { g.fillStyle = 'rgba(0,255,0,1)'; const k = n || 1; for (let i = 0; i < k; i++) { g.beginPath(); g.arc(W * (0.5 + (i - (k - 1) / 2) * 0.3), W * 0.55, W * 0.14, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.arc(W * 0.5, W * 0.22, W * 0.08, 0, TAU); g.fill(); });
  const glyphIcon = (ch) => D.K.glyphTex(ch, { ring: true });
  const coldTex = () => aTex('cold', (g, W) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.moveTo(W / 2, W / 2); g.lineTo(W / 2 + Math.cos(a) * W * 0.4, W / 2 + Math.sin(a) * W * 0.4); g.stroke(); } g.beginPath(); g.arc(W / 2, W / 2, W * 0.1, 0, TAU); g.fill(); });
  const heartTex = () => aTex('heart', (g, W) => { g.beginPath(); g.moveTo(W / 2, W * 0.86); g.bezierCurveTo(W * 0.05, W * 0.5, W * 0.2, W * 0.08, W / 2, W * 0.32); g.bezierCurveTo(W * 0.8, W * 0.08, W * 0.95, W * 0.5, W / 2, W * 0.86); g.fill(); g.fillStyle = 'rgba(0,220,0,1)'; g.beginPath(); g.arc(W * 0.36, W * 0.36, W * 0.07, 0, TAU); g.fill(); });
  const bandTex = (key, cols, spot) => D.K.tex('band:' + key, 256, 128, (g, W, H) => { H = H || 128; for (let i = 0; i < 16; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(0, i * H / 16, W, H / 16 + 1); } if (spot) { g.fillStyle = spot; g.beginPath(); g.ellipse(W * 0.62, H * 0.62, W * 0.08, H * 0.07, 0, 0, TAU); g.fill(); } });
  const sphere = (seg) => D.K.geo('asph' + (seg || 24), () => new (T3().SphereGeometry)(1, seg || 24, Math.round((seg || 24) * 0.7)));
  const rockMesh = (s, o) => { const K = D.K; return K.mesh(K.geo('aRock', () => F.jitter(new (T3().IcosahedronGeometry)(1, 1))), K.solid(Object.assign({ c: 0x8a7a64, e: 0xffd8a0, rim: 0.7, ns: 6 }, o || {})), { s }); };
  const ripple = (x, z, o) => { const K = D.K; F.ring(x, z, o.r || 0.8, { r0: 0.1, c: o.c || 0x2060a0, e: o.e || 0xd8f4ff, life: o.life || 0.5, a: o.a || 0.6 }); };

  /* ═════════ ♋ 巨蟹:星線蟹螯護住兩側,透明水蟹殼罩住主角;盾還在殼就在,盾破殼瓣分開;濕的怪頭上有水滴 ═════════ */
  const crabShell = (G, sh0, dur, o) => {
    const K = D.K, g = K.group(), mat = K.solid({ c: 0x3a8ad0, e: 0xe0f8ff, h: 0xffffff, rim: 1.6, glow: 0.15, ov: 0.42, stripe: 1 });
    const halves = [-1, 1].map(sd => { const m = K.mesh(K.geo('crabHalf', () => { const s = new (T3().SphereGeometry)(1, 18, 12, 0, Math.PI, 0, Math.PI * 0.55); return s; }), mat); m.rotation.y = sd > 0 ? 0 : Math.PI; g.add(m); return m; });
    const claws = [-1, 1].map(sd => { const c = K.mesh(K.geo('claw', () => { const t = new (T3().TorusGeometry)(0.42, 0.07, 6, 14, Math.PI * 1.4); return t; }), K.glow({ c: 0x60a8ff, e: 0xffffff, a: 0.9, ov: 0.25, core: 0.8 })); c.rotation.set(Math.PI / 2, 0, sd > 0 ? -0.6 : Math.PI + 0.6); c.position.set(sd * 0.85, 0.7, 0.15); g.add(c); return c; });
    let broke = null;
    F.follow(g, dur + 0.6, F.heroPos, (k, dt, it, ob, t, f) => {
      const s = (o.s || 1.05) * K.ease.back(K.clamp(t / 0.25, 0, 1)); g.scale.setScalar(s);
      if (broke == null && (G.p.shield < sh0 - (o.amt || 4) + 0.5 || t > dur)) { broke = t; K.spray(G.p.x, 0.9, G.p.z, { n: 10, cell: 'drop', color: 0xd8f0ff, color1: 0x4080c0, speed: 4, size: 0.25, size1: 0.08, life: 0.45, grav: -10, blend: 1 }); }
      const b = broke == null ? 0 : (t - broke) / 0.4; if (b >= 1) { it.dead = true; return; }
      halves.forEach((m, i) => { m.position.x = (i ? 1 : -1) * b * 0.9; m.rotation.z = (i ? -1 : 1) * b * 0.8; });
      K.alpha(g, (1 - b) * f); claws.forEach((c, i) => { c.rotation.z = (i ? -0.6 : Math.PI + 0.6) + Math.sin(t * 5) * 0.1; });
    });
  };
  const wetIcons = (x, z, r, dur) => enemiesIn(x, z, r).forEach(e => F.icon(e, dropTex(), { dur, c: 0x2060c0, e: 0xd8f0ff, w: 0.4, bob: 1 }));
  S.cancer = {
    cast(G) { const h = D.K.hero(); consAt('cancer', h.x, 2.6, h.z + 0.4, { c: 0x80c0ff }); crabShell(G, G.p.shield, 5, { amt: 4 }); },
    shock(x, z, r) { F.ring(x, z, r, { r0: 0.8, c: 0x2060a0, e: 0xd8f4ff, life: 0.5, a: 0.55 }); wetIcons(x, z, r, 5); },
    hit() { }, puff() { }
  };

  /* ═════════ ♏ 天蠍:星線蠍尾從主角背後勾起,依序刺向三隻真的目標;第三刺尾鉤更粗;毒、潮濕各有自己的圖記 ═════════ */
  const tailStrike = (e, big) => {
    const K = D.K, G = K.G(), segs = [], n = 7, mat = K.glow({ c: 0x8040c0, e: 0xf0d0ff, a: 1, ov: 0.25, core: 0.7 });
    const g = K.group();
    for (let i = 0; i < n; i++) { const m = K.mesh(sphere(10), mat, { s: (big ? 0.2 : 0.14) * (1 - i / n * 0.4) }); g.add(m); segs.push(m); }
    const hook = K.mesh(K.geo('stinger', () => { const c = new (T3().ConeGeometry)(0.12, 0.5, 8); c.rotateX(Math.PI / 2); return c; }), K.solid({ c: 0x401060, e: 0xc8ff80, rim: 1.5, glow: 0.8 }), { s: big ? 1.8 : 1.1 }); g.add(hook);
    const x0 = G.p.x, z0 = G.p.z;
    K.put(g, 0.32, (k, dt, it, o, t) => {
      const f = K.ease.out(K.clamp(t / 0.12, 0, 1)), back = K.seg(k, 0.6, 1), ex = e.x, ez = e.z;
      const P0 = { x: G.p.x, y: 0.9, z: G.p.z + 0.2 }, P1 = { x: (G.p.x + ex) / 2, y: 2.6, z: (G.p.z + ez) / 2 + 0.3 }, P2 = { x: ex, y: K.eh(e), z: ez };
      const q = (u) => { const a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u; return { x: a * P0.x + b * P1.x + c * P2.x, y: a * P0.y + b * P1.y + c * P2.y, z: a * P0.z + b * P1.z + c * P2.z }; };
      segs.forEach((m, i) => { const p = q(i / n * f * (1 - back * 0.7)); m.position.set(p.x, p.y, p.z); });
      const ph = q(f * (1 - back * 0.7)), pp = q(Math.max(0, f * (1 - back * 0.7) - 0.05)); hook.position.set(ph.x, ph.y, ph.z); hook.lookAt(ph.x * 2 - pp.x, ph.y * 2 - pp.y, ph.z * 2 - pp.z);
      K.alpha(g, 1 - back);
    });
    K.later(0.12, () => { K.spray(e.x, K.eh(e), e.z, { n: big ? 10 : 5, cell: 'drop', color: 0xc8ff80, color1: 0x5a2080, speed: big ? 5 : 3, size: 0.25, size1: 0.06, life: 0.4, grav: -10, blend: 1 }); if (big) { K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xd0a0ff, size: 1.4, size1: 0.2, life: 0.12 }); K.shake(0.12); } });
    F.icon(e, poisonTex(1), { dur: 3, c: 0x305010, e: 0xc8ff80, w: 0.36, y: 0.35 });
    F.icon(e, dropTex(), { dur: 5, c: 0x2060c0, e: 0xd8f0ff, w: 0.3, y: -0.05 });
  };
  S.scorpio = {
    cast() { const h = D.K.hero(); consAt('scorpio', h.x, 2.6, h.z + 0.4, { c: 0xc090ff }); },
    zone(z) { const st = D.state('scorpio'); st.n = (st.n || 0) + 1; const e = enemyAt(z.x, z.z, 0.6); if (e) tailStrike(e, st.n === 3); },
    hit() { }, puff() { }
  };

  /* ═════════ ♓ 雙魚:一對柔藍星魚從兩側游出、繞成一圈,沿路灑水滴給被弄濕的怪;治癒是一條游回主角的光絲 ═════════ */
  const starFish = (c) => { const K = D.K, g = K.group(), m = K.glow({ c, e: 0xffffff, a: 1, ov: 0.25, core: 0.7 });
    g.add(K.mesh(sphere(12), m, { s: [0.22, 0.16, 0.42] })); const tail = K.mesh(K.geo('ftail', () => { const c2 = new (T3().ConeGeometry)(0.2, 0.35, 4); c2.rotateX(-Math.PI / 2); c2.translate(0, 0, -0.5); return c2; }), m); tail.scale.set(1, 0.3, 1); g.add(tail); g.userData.tail = tail; return g; };
  S.pisces = {
    cast(G) {
      const K = D.K, x0 = G.p.x, z0 = G.p.z;
      [0, 1].forEach(i => { const f = starFish(i ? 0x8ac8ff : 0xa0e0ff);
        K.put(f, 1.0, (k, dt, it, o, t) => { const a = (i ? Math.PI : 0) + t * 5.5, r = 0.6 + 4.2 * K.ease.out(k); const x = G.p.x + Math.sin(a) * r, z = G.p.z + Math.cos(a) * r; f.position.set(x, 0.7 + Math.sin(t * 9) * 0.1, z); f.rotation.y = a + Math.PI / 2; f.userData.tail.rotation.y = Math.sin(t * 20) * 0.4; K.alpha(f, 1 - K.seg(k, 0.8, 1));
          if (Math.random() < dt * 30) K.p({ x, y: 0.7, z, vx: 0, vy: -0.5, vz: 0, cell: 'drop', color: 0xd8f0ff, color1: 0x4080c0, size: 0.18, size1: 0.05, life: 0.5, grav: -6, blend: 1 }); });
      });
      const h = K.hero(); consAt('pisces', h.x, 2.6, h.z + 0.4, { c: 0x90d0ff });
    },
    shock(x, z, r) { F.ring(x, z, r, { r0: 0.8, c: 0x2060a0, e: 0xd8f4ff, life: 0.8, a: 0.35 }); wetIcons(x, z, r, 5); },
    puff() { const K = D.K, G = K.G(), sx = G.p.x + 3, sz = G.p.z - 2;
      F.rope((t, k) => ({ x: G.p.x + Math.sin(k * 6) * 3 * (1 - k), y: 0.8, z: G.p.z + Math.cos(k * 6) * 3 * (1 - k) }), () => ({ x: G.p.x, y: 0.9, z: G.p.z }), { c: 0x80ffb0, e: 0xffffff, glow: 1, w: 0.04, life: 0.9, wk: (t) => 1 - t });
      K.later(0.8, () => K.spray(G.p.x, 0.9, G.p.z, { n: 6, cell: 'dot', color: 0xa0ffc0, speed: 1.5, size: 0.2, size1: 0.04, life: 0.4 })); },
    hit() { }
  };

  /* ═════════ ♊ 雙子:兩枚同樣的星冠在頭上併成一枚又分開;原地留下真的星影分身;加速期間主角腳下拖著輕快的星流 ═════════ */
  const starCrown = () => { const K = D.K; return K.board(glyphIcon('♊'), { w: 1.1, h: 1.1, c: 0x3a4aa0, e: 0xffffff, ov: 0.35 }); };
  const starShadow = (G, d, o) => {
    const K = D.K, g = K.group(), m = K.glow({ c: o.c || 0x7080ff, e: 0xffffff, a: 0.75, ov: 0.3, core: 0.15 });
    g.add(K.mesh(K.geo('shBody', () => { const c = new (T3().CapsuleGeometry)(0.32, 0.6, 4, 10); c.translate(0, 0.65, 0); return c; }), m));
    g.add(K.mesh(sphere(12), m, { y: 1.35, s: 0.26 }));
    const gl = K.board(glyphIcon(o.ch || '♊'), { w: 0.45, h: 0.45, c: 0x2a3a90, e: 0xffffff, ov: 0.3 }); gl.position.y = 1.85; g.add(gl);
    const hp0 = d.hp;
    K.put(g, (d.t || 3) + 0.8, (k, dt, it, ob, t) => {
      const alive = G.decoys.indexOf(d) >= 0; if (!alive && it._e == null) { it._e = t; K.spray(d.x, 0.9, d.z, { n: 12, cell: 'star', color: 0xffffff, color1: 0x6070ff, speed: 3, size: 0.3, size1: 0.05, life: 0.5 }); }
      g.position.set(d.x, 0, d.z); K.face(gl);
      const out = it._e == null ? 0 : (t - it._e) / 0.4; if (out >= 1) { it.dead = true; return; }
      const hurt = 1 - K.clamp(d.hp / (hp0 || 1), 0, 1);
      K.alpha(g, (0.75 - hurt * 0.35 + Math.sin(t * 14) * 0.05 * hurt) * K.clamp(t / 0.2, 0, 1) * (1 - out));
      if (Math.random() < dt * 6) K.p({ x: d.x + (Math.random() - 0.5) * 0.6, y: Math.random() * 1.6, z: d.z, vx: 0, vy: 0.6, vz: 0, cell: 'twinkle', color: 0xd0d8ff, size: 0.18, size1: 0.02, life: 0.5 });
    });
  };
  const starStream = (G, id, dur) => { const K = D.K; F.follow(K.group(), dur + 0.2, F.heroPos, (k, dt, it, o, t) => { if (!buffOn(G, id) && t > 0.2) { it.dead = true; return; } if (Math.random() < dt * 22) K.p({ x: G.p.x + (Math.random() - 0.5) * 0.5, y: 0.15 + Math.random() * 0.3, z: G.p.z + (Math.random() - 0.5) * 0.5, vx: 0, vy: 0.2, vz: 0, cell: 'twinkle', color: 0xe0e8ff, color1: 0x6070ff, size: 0.22, size1: 0.02, life: 0.45 }); }); };
  S.gemini = {
    cast(G, ctx, made) {
      const K = D.K, h = K.hero();
      [-1, 1].forEach(sd => { const c = starCrown(); K.put(c, 0.6, (k, dt, it, o, t) => { const m = K.seg(k, 0, 0.4), sp = K.seg(k, 0.5, 1); c.position.set(G.p.x + sd * (0.9 * (1 - m) + 1.2 * sp), 2.1, G.p.z); K.face(c); K.alpha(c, 1 - K.seg(k, 0.8, 1)); }); });
      F.decoys(G, made).forEach(d => starShadow(G, d, {}));
      starStream(G, 'air', 4);
    },
    puff() { }, hit() { }
  };

  /* ═════════ ♎ 天秤:雙秤盤的星座懸在頭上;熱度鎖住的四秒刻度凝住;秤盤折起來變成五點護盾收進身體 ═════════ */
  S.libra = {
    cast(G) {
      const K = D.K, g = K.group(), m = K.glow({ c: 0xa0c0ff, e: 0xffffff, a: 0.95, ov: 0.25, core: 0.8 });
      const beam = K.mesh(K.geo('lbeam', () => new (T3().BoxGeometry)(1.8, 0.04, 0.04)), m); g.add(beam);
      const pans = [-1, 1].map(sd => { const p = K.mesh(K.geo('lpan', () => { const s = new (T3().SphereGeometry)(0.32, 14, 6, 0, TAU, Math.PI * 0.6, Math.PI * 0.4); return s; }), K.solid({ c: 0xb0c8f0, e: 0xffffff, metal: 1, rim: 1.2, glow: 0.4 })); p.position.set(sd * 0.9, -0.5, 0); g.add(p); return p; });
      const dial = K.decal(K.ringTex(), G.p.x, G.p.z, { r: 0.9, c: 0x304080, e: 0xe0e8ff, a: 0, ov: 0.4, y: 0.08 });
      const needle = K.mesh(K.geo('lneedle', () => { const b = new (T3().BoxGeometry)(0.05, 0.02, 0.8); b.translate(0, 0, 0.4); return b; }), m);
      K.put(g, 0.9, (k, dt, it, o, t) => { g.position.set(G.p.x, 2.2, G.p.z); K.face(g); if (D.X && D.X.M) g.visible = false; const f = K.seg(k, 0.45, 0.85);
        beam.rotation.z = Math.sin(t * 6) * 0.15 * (1 - f); pans.forEach((p, i) => { p.position.set((i ? 1 : -1) * 0.9 * (1 - f), -0.5 + f * 0.3 - (i ? 1 : -1) * Math.sin(t * 6) * 0.13 * (1 - f), 0); });
        K.alpha(g, 1 - K.seg(k, 0.85, 1)); if (k > 0.85 && !it._s) { it._s = 1; F.ring(G.p.x, G.p.z, 0.9, { r0: 1.6, c: 0x6080d0, e: 0xffffff, life: 0.3 }); } });
      K.put(needle, 4.3, (k, dt, it, o, t) => { const on = G.time < (ArcCombat.heatHold || 0); needle.position.set(G.p.x, 0.1, G.p.z); dial.position.set(G.p.x, 0.08, G.p.z); K.alpha(dial, on ? 0.6 : Math.max(0, dial.material.uniforms.uA.value - dt * 3)); needle.visible = on; needle.rotation.y = 0.6; if (!on && t > 0.5) { it.dead = true; dial.visible = false; } });
      K.put(dial, 4.3, () => { });
      starStream(G, 'air', 1.2);
    },
    puff() { }, hit() { }
  };

  /* ═════════ ♒ 水瓶:巨水瓶在頭上倒下來;倒出的水風照真的推開範圍往外推,浪落地散成水滴,腳上的減速記號被沖掉 ═════════ */
  const jarGeo = () => D.K.geo('ajar', () => D.K.lathe([[0, 0], [0.32, 0.02], [0.5, 0.25], [0.52, 0.55], [0.36, 0.85], [0.18, 0.98], [0.2, 1.12], [0.26, 1.16]], 20));
  S.aquarius = {
    cast(G) {
      const K = D.K, jar = K.mesh(jarGeo(), K.solid({ c: 0x6a90c0, e: 0xe0f4ff, h: 0xffffff, rim: 1.3, metal: 0.4, glow: 0.2 }), { s: 1.1 });
      K.put(jar, 0.85, (k, dt, it, o, t) => { jar.position.set(G.p.x - 0.4, 2.4, G.p.z - 0.2); jar.rotation.set(0, 0, -K.ease.out(K.clamp(t / 0.25, 0, 1)) * 2.1); K.U(jar, 'uDis', K.seg(k, 0.7, 1));
        if (t > 0.15 && Math.random() < dt * 60) K.p({ x: G.p.x + 0.6, y: 2.1, z: G.p.z - 0.2, vx: (Math.random() - 0.5), vy: -6, vz: (Math.random() - 0.5), cell: 'drop', color: 0xd8f4ff, color1: 0x4090d0, size: 0.28, size1: 0.12, life: 0.3, blend: 1 }); });
      K.later(0.25, () => K.spray(G.p.x, 0.2, G.p.z, { n: 8, cell: 'shard', color: 0xc0d8f0, speed: 3, size: 0.18, size1: 0.04, life: 0.35, grav: -8, blend: 1 }));
    },
    shock(x, z, r) {
      const K = D.K;
      K.later(0.25, () => { const w = K.decal(K.ringTex(), x, z, { r: 0.5, c: 0x2070c0, e: 0xe8f8ff, a: 0.9, ov: 0.4 });
        K.put(w, 0.5, (k) => { const s = (0.5 + (r - 0.5) * K.ease.out(k)) * 2; w.scale.set(s, 1, s); K.alpha(w, 0.9 * (1 - K.seg(k, 0.6, 1))); });
        for (let i = 0; i < K.n(16); i++) { const a = i / 16 * TAU; K.later(0.4, () => K.p({ x: x + Math.sin(a) * r, y: 0.5, z: z + Math.cos(a) * r, vx: Math.sin(a) * 2, vy: 1.5, vz: Math.cos(a) * 2, cell: 'drop', color: 0xd8f0ff, size: 0.22, size1: 0.06, life: 0.4, grav: -10, blend: 1 })); } });
    },
    hit(e) { D.K.later(0.25, () => D.K.spray(e.x, D.K.eh(e), e.z, { n: 4, cell: 'drop', color: 0xd8f0ff, speed: 3, size: 0.22, size1: 0.06, life: 0.35, grav: -10, blend: 1 })); },
    puff() { }
  };

  /* ═════════ ♉ 金牛:0.5 秒蓄力時金牛雙角壓低、落點蹄下星點往中間聚亮;重踏那一刻蹄印炸開,石化地面的岩紋照真的範圍脈動 ═════════ */
  const bullHornGeo = (sd) => D.K.geo('aBullHorn' + sd, () => { const T = T3(), pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push(new T.Vector3(sd * (0.15 + t * 0.55), Math.sin(t * Math.PI * 0.8) * 0.35, -t * 0.2 + t * t * 0.45)); } return D.K.taper(pts, 0.11, 0.015, 14, 7); });
  const hoofTex = () => F.hoofTex ? F.hoofTex() : D.K.soft();
  const stoneField = (z, o) => {
    const K = D.K, cr = K.decal(D.P.crackTex(9), z.x, z.z, { r: z.r, c: 0x2a2014, e: 0xffd890, a: 0, ov: 0.6, scroll: 0 });
    const base = K.decal(K.soft(), z.x, z.z, { r: z.r * 1.1, c: 0x4a3a28, e: 0xb09060, a: 0, ov: 0.6 });
    z._sp = 0;
    K.put(cr, (z.max || 3) + 0.5, (k, dt, it, ob, t) => { const live = zoneAlive(z); z._sp = Math.max(0, z._sp - dt * 2.5); if (o && o.follow) { cr.position.x = base.position.x = z.x; cr.position.z = base.position.z = z.z; }
      const s = z.r * 2 * K.ease.out(K.clamp(t / 0.3, 0, 1)); cr.scale.set(s, 1, s); base.scale.set(s * 1.1, 1, s * 1.1);
      const a = live ? 1 : Math.max(0, 1 - (it._e != null ? t - it._e : ((it._e = t), 0)) / 0.5); if (!live && a <= 0) { it.dead = true; base.visible = false; return; }
      K.alpha(cr, (0.55 + z._sp * 0.45) * a); K.alpha(base, 0.45 * a); cr.material.uniforms.uGlow && (cr.material.uniforms.uGlow.value = z._sp); });
    K.put(base, (z.max || 3) + 0.5, () => { });
  };
  S.taurus = {
    mark() { },
    cast(G) {
      const K = D.K, pt = G._taurusPt || K.at(G.p.x, G.p.z, G.p.face, 3), g = K.group(), hm = K.solid({ c: 0x8a6a40, e: 0xffe0a0, h: 0xffffff, rim: 1.2, metal: 0.3, glow: 0.3 });
      [-1, 1].forEach(sd => g.add(K.mesh(bullHornGeo(sd), hm, { s: 1.5 })));
      const gl = K.board(glyphIcon('♉'), { w: 0.8, h: 0.8, c: 0x5a3a10, e: 0xffe8b0, ov: 0.35 }); gl.position.y = 0.5; g.add(gl);
      K.put(g, 0.62, (k, dt, it, o, t) => { g.position.set(G.p.x, 1.7 - K.clamp(t / 0.5, 0, 1) * 0.5, G.p.z + 0.1); g.rotation.set(K.clamp(t / 0.5, 0, 1) * 0.6, G.p.face, 0, 'YXZ'); K.face(gl); K.U(g, 'uDis', K.seg(t, 0.52, 0.62)); });
      for (let i = 0; i < K.n(12); i++) { const a = i / 12 * TAU, d = 2.6; K.p({ x: pt.x + Math.sin(a) * d, y: 0.15, z: pt.z + Math.cos(a) * d, vx: -Math.sin(a) * d / 0.5, vy: 0, vz: -Math.cos(a) * d / 0.5, cell: 'star', color: 0xfff0c0, color1: 0xffb040, size: 0.3, size1: 0.12, life: 0.5 }); }
      const ring = K.decal(K.ringTex(), pt.x, pt.z, { r: 2.6, c: 0x6a4a20, e: 0xffe0a0, a: 0, ov: 0.4 }); K.put(ring, 0.52, (k) => { K.alpha(ring, 0.6 * k); const s = 5.2 * (1.15 - 0.15 * k); ring.scale.set(s, 1, s); });
    },
    zone(z) {
      const K = D.K, hf = K.decal(hoofTex(), z.x, z.z, { r: 1.3, c: 0x3a2410, e: 0xffd080, a: 1, ov: 0.6 }); K.put(hf, 1.2, (k) => K.alpha(hf, 1 - K.seg(k, 0.4, 1)));
      F.ring(z.x, z.z, 2.6, { r0: 0.4, c: 0x8a6a40, e: 0xffe8b0, life: 0.35 }); K.spray(z.x, 0.3, z.z, { n: 14, cell: 'shard', color: 0xd8c8a0, color1: 0x5a4a3a, speed: 6, size: 0.3, life: 0.5, grav: -14, blend: 1, up: 0.7 }); K.shake(0.3); K.stop(0.06);
      stoneField(z);
    },
    tick(z) { z._sp = 1; },
    spike(x, z) { F.spike(x, z, { kind: 'rock', s: 0.6, hold: 0.4 }); return true; },
    hit(e) { if (e.st && e.st.stun && e.st.stun.t > 0 && !(e._tauI > D.K.G().time)) { e._tauI = D.K.G().time + 1; F.icon(e, F.iconTex('daze'), { dur: Math.min(1, e.st.stun.t), c: 0xd8c8a0, e: 0xffffff, w: 0.5 }); } },
    puff() { }
  };

  /* ═════════ ♍ 處女:少女星座握著金麥,前方長出金色晶田;每一跳小晶簇在真的位置跳響;治癒是麥穗光流回主角 ═════════ */
  const crystalGeo = () => D.K.geo('aCrys', () => { const T = T3(), parts = []; [[0, 0, 1, 0], [0.18, 0.05, 0.7, 0.4], [-0.15, -0.1, 0.6, -0.5], [0.05, -0.2, 0.5, 0.2]].forEach(([x, z, h, r]) => { const o = new T.OctahedronGeometry(0.16, 0); o.scale(1, h * 3.2, 1); o.rotateZ(r * 0.5); o.translate(x, h * 0.4, z); parts.push(o); }); return D.K.merge(parts); });
  S.virgo = {
    cast(G) { const h = D.K.hero(); consAt('virgo', h.x, 2.6, h.z + 0.4, { c: 0xfff0a0 }); },
    zone(z) {
      const K = D.K, cm = K.solid({ c: 0xd8a830, e: 0xfff4c0, h: 0xffffff, rim: 1.5, metal: 0.6, glow: 0.35 }), cl = [];
      for (let i = 0; i < K.n(12); i++) { const a = i / 12 * TAU + Math.random() * 0.5, d = Math.sqrt(0.1 + Math.random() * 0.9) * z.r * 0.85; const m = K.mesh(crystalGeo(), cm, { x: z.x + Math.sin(a) * d, z: z.z + Math.cos(a) * d, s: 0.01, ry: Math.random() * TAU }); m.userData.s = 1.3 + Math.random() * 0.8; m.userData.d = i * 0.03; cl.push(m); }
      const gd = K.decal(K.soft(), z.x, z.z, { r: z.r, c: 0x6a5010, e: 0xffe080, a: 0, ov: 0.3 });
      z._vp = 0;
      cl.forEach(m => K.put(m, (z.max || 3) + 0.5, (k, dt, it, o, t) => { const live = zoneAlive(z); if (!live && it._e == null) it._e = t; const f = it._e == null ? K.ease.back(K.clamp((t - m.userData.d) / 0.3, 0, 1)) : 1 - (t - it._e) / 0.4; if (f <= 0) { it.dead = true; return; } m.scale.setScalar(m.userData.s * f * (1 + z._vp * 0.15)); }));
      K.put(gd, (z.max || 3) + 0.5, (k, dt, it, o, t) => { z._vp = Math.max(0, z._vp - dt * 3); const live = zoneAlive(z); K.alpha(gd, live ? 0.4 + z._vp * 0.3 : Math.max(0, gd.material.uniforms.uA.value - dt)); if (!live && gd.material.uniforms.uA.value <= 0) it.dead = true; });
    },
    tick(z) { z._vp = 1; },
    spike(x, z) { const K = D.K; K.spray(x, 0.4, z, { n: 6, cell: 'twinkle', color: 0xfff4c0, color1: 0xd8a030, speed: 2.5, size: 0.3, size1: 0.04, life: 0.35 }); K.p({ x, y: 0.4, z, cell: 'flare', color: 0xffe090, size: 0.9, size1: 0.2, life: 0.12 }); return true; },
    puff() { const K = D.K, G = K.G(), z = D.K.at(G.p.x, G.p.z, G.p.face, 3); for (let i = 0; i < K.n(8); i++) K.later(i * 0.04, () => K.p({ x: z.x + (Math.random() - 0.5) * 2, y: 0.5, z: z.z + (Math.random() - 0.5) * 2, vx: (G.p.x - z.x) * 1.8, vy: 0.8, vz: (G.p.z - z.z) * 1.8, cell: 'leaf', color: 0xfff0a0, color1: 0xd8a030, size: 0.3, size1: 0.1, life: 0.55, spin: 4 })); },
    hit() { }
  };

  /* ═════════ ♑ 摩羯:石角山羊的星印埋在真的陷阱處;怪踩中才石角破土、凝成石化場;主角腳邊留一圈矮岩甲 ═════════ */
  const goatTex = () => aTex('goat', (g, W) => { g.lineWidth = W * 0.06; g.beginPath(); g.arc(W / 2, W / 2, W * 0.42, 0, TAU); g.stroke(); [-1, 1].forEach(sd => { g.beginPath(); g.moveTo(W / 2 + sd * W * 0.08, W * 0.55); g.quadraticCurveTo(W / 2 + sd * W * 0.35, W * 0.4, W / 2 + sd * W * 0.22, W * 0.16); g.stroke(); }); g.fillStyle = 'rgba(0,255,0,1)'; g.beginPath(); g.moveTo(W * 0.4, W * 0.55); g.lineTo(W * 0.6, W * 0.55); g.lineTo(W / 2, W * 0.82); g.fill(); });
  S.capricorn = {
    cast(G) {
      const K = D.K, band = K.mesh(K.geo('armBand', () => { const parts = []; for (let i = 0; i < 9; i++) { const b = new (T3().DodecahedronGeometry)(0.16, 0); const a = i / 9 * TAU; b.translate(Math.sin(a) * 0.55, 0.12, Math.cos(a) * 0.55); parts.push(b); } return F.jitter(D.K.merge(parts)); }), K.solid({ c: 0x8a7a64, e: 0xffe0a0, rim: 0.8, ns: 6 }));
      F.follow(band, 4.3, F.heroPos, (k, dt, it, o, t) => { if (!buffOn(G, 'capricorn') && t > 0.3) { if (it._e == null) { it._e = t; F.shards(G.p.x, 0.3, G.p.z, { n: 8, color: 0xd8c8a0, color1: 0x5a4a3a, speed: 3 }); } it.dead = true; return; } band.scale.setScalar(K.ease.back(K.clamp(t / 0.25, 0, 1))); band.rotation.y = t * 0.4; });
    },
    zone(z) {
      const K = D.K;
      if (z.cast === 'trap') {
        const d = K.decal(goatTex(), z.x, z.z, { r: z.r, c: 0x4a3a20, e: 0xffe0a0, a: 0, ov: 0.5 });
        K.put(d, (z.max || 6) + 0.3, (k, dt, it, o, t) => { const live = zoneAlive(z); K.alpha(d, live ? 0.45 + Math.sin(t * 3) * 0.1 : Math.max(0, d.material.uniforms.uA.value - dt * 5)); if (!live && d.material.uniforms.uA.value <= 0) it.dead = true; });
        return;
      }
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, q = { x: z.x + Math.sin(a) * 0.9, z: z.z + Math.cos(a) * 0.9 }; F.spike(q.x, q.z, { kind: 'rock', s: 1.0, hold: 0.5, tilt: 0.5, ry: a }); }
      F.spike(z.x, z.z, { kind: 'rock', s: 1.5, hold: 0.6 }); K.shake(0.2);
      stoneField(z);
    },
    tick(z) { z._sp = 1; },
    spike(x, z) { F.spike(x, z, { kind: 'rock', s: 0.55, hold: 0.35 }); return true; },
    hit(e) { if (e.st && e.st.stun && e.st.stun.t > 0 && !(e._capI > D.K.G().time)) { e._capI = D.K.G().time + 1; F.icon(e, F.iconTex('daze'), { dur: 0.6, c: 0xd8c8a0, e: 0xffffff, w: 0.5 }); } },
    puff() { }
  };

  /* ═════════ ☉ 太陽:有日冕和內核的追蹤光球,大小照真的熱度;熱度 70 以上放出時多一圈環狀燃芯 ═════════ */
  S.pSun = {
    bullet(b) {
      const K = D.K, g = K.group(), s = (b.size || 1.4) / 1.4;
      const core = K.mesh(sphere(18), K.glow({ c: 0xffa020, e: 0xfffbe0, a: 1, ov: 0.3, core: 1 }), { s: 0.42 * s });
      const cor = K.board(D.P.sunTex(), { c: 0xff6010, e: 0xfff0a0, ov: 0.3, w: 1.9 * s, h: 1.9 * s }); g.add(cor); g.add(core); g.userData.cor = cor;
      if ((ArcCombat.heat || 0) >= 70 || (ArcCombat.sunFire || 0) > K.G().time) { const wick = K.mesh(K.geo('wick', () => new (T3().TorusGeometry)(0.62, 0.05, 6, 28)), K.glow({ c: 0xff3010, e: 0xffe0a0, a: 1, ov: 0.25, core: 0.9 }), { s }); g.add(wick); g.userData.wick = wick; }
      b._body = g; b.mesh.add(g);
    },
    trail(b, dt) { const K = D.K, g = b._body; if (!g) return; K.face(g.userData.cor); g.userData.cor.rotateZ(K.G().time * 1.5); if (g.userData.wick) { g.userData.wick.rotation.x = K.G().time * 4; g.userData.wick.rotation.y = K.G().time * 3; }
      if (Math.random() < dt * 30) K.p({ x: b.x, y: 0.85, z: b.z, vx: -b.vx * 0.1, vy: 0.4, vz: -b.vz * 0.1, cell: 'flame', color: 0xffe0a0, color1: 0xff5010, size: 0.6 * (b.size || 1.4) / 1.4, size1: 0.05, life: 0.3 }); },
    end(b) { const K = D.K, s = (b.size || 1.4) / 1.4; K.p({ x: b.x, y: 0.8, z: b.z, cell: 'glow', color: 0xff8020, size: 2 * s, size1: 3.2 * s, life: 0.2, alpha: 0.6 }); K.spray(b.x, 0.8, b.z, { n: 12, cell: 'flame', color: 0xfff0b0, color1: 0xff4010, speed: 5 * s, size: 0.6, size1: 0.05, life: 0.4 }); F.ring(b.x, b.z, 1.4 * s, { c: 0xff6010, e: 0xfff0c0, life: 0.3 }); K.shake(0.12); },
    hit() { }
  };

  /* ═════════ ☽ 月亮:帶隕石坑銀紋的薄月牙一隻一隻跳向真的怪,中間留短銀線;最後一跳碎成月塵 ═════════ */
  const moonBlade = (x1, z1, x2, z2, o) => {
    const K = D.K, m = K.mesh(D.P.crescentGeo(), K.solid({ c: 0xb8c0e0, e: 0xffffff, h: 0xffffff, metal: 0.9, rim: 1.6, glow: 0.5, ns: 8 }), { s: o.s || 1.3 });
    m.rotation.x = -Math.PI / 2;
    K.put(m, 0.16, (k) => { m.position.set(x1 + (x2 - x1) * k, 0.9, z1 + (z2 - z1) * k); m.rotation.z = k * 9; });
    const a = Math.atan2(x2 - x1, z2 - z1), L = Math.hypot(x2 - x1, z2 - z1);
    const ln = K.decal(D.P.lineTex(), (x1 + x2) / 2, (z1 + z2) / 2, { w: 0.14, h: L, rot: a, c: 0x8090c0, e: 0xffffff, a: 1, ov: 0.2, y: 0.85 }); K.put(ln, 0.45, (k) => K.alpha(ln, 0.9 * (1 - k)));
  };
  S.pMoon = {
    zap(x1, y1, z1, x2, y2, z2) { const st = D.state('pMoon'); st.n = (st.n || 0) + 1; moonBlade(x1, z1, x2, z2, {}); if (st.n >= 4) D.K.later(0.14, () => D.K.spray(x2, 0.9, z2, { n: 14, cell: 'twinkle', color: 0xffffff, color1: 0x8090d0, speed: 3, size: 0.25, size1: 0.03, life: 0.6, grav: -2 })); },
    hit(e) { const K = D.K; K.later(0.12, () => K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xd8dcff, size: 0.9, size1: 0.2, life: 0.1 })); },
    bullet(b) { const K = D.K, m = K.mesh(D.P.crescentGeo(), K.solid({ c: 0xb8c0e0, e: 0xffffff, metal: 0.9, rim: 1.6, glow: 0.5 }), { s: 0.9 }); m.rotation.x = -Math.PI / 2; b._body = K.group(); b._body.add(m); b.mesh.add(b._body); },
    trail(b, dt) { if (b._body) b._body.children[0].rotation.z += dt * 18; }
  };

  /* ═════════ ☿ 水星:銀色速度線從原地斜切到閃現終點;原本站的地方才爆出冰棱星;被減速的怪頭上有冷星圖記 ═════════ */
  const mercury = (x, z, r, o) => {
    const K = D.K, G = K.G(), L = Math.hypot(G.p.x - x, G.p.z - z), a = Math.atan2(G.p.x - x, G.p.z - z);
    if (L > 0.3) { const ln = K.decal(D.P.lineTex(), (x + G.p.x) / 2, (z + G.p.z) / 2, { w: 0.6, h: L, rot: a, c: 0x8090a8, e: 0xffffff, a: 1, ov: 0.25, y: 0.6 }); K.put(ln, 0.35, (k) => { K.alpha(ln, 1 - k); ln.scale.x = 0.6 * (1 - k * 0.7); }); }
    for (let i = 0; i < 4; i++) { const ox = (i - 1.5) * 0.25; K.p({ x: x + Math.cos(a) * ox, y: 0.6, z: z - Math.sin(a) * ox, vx: Math.sin(a) * 30, vy: 0, vz: Math.cos(a) * 30, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xa0b0d0, size: 0.4, size1: 0.1, life: Math.min(0.15, L / 30) }); }
    K.later(0.08, () => { const n = o.n || 6; for (let i = 0; i < n; i++) { const b = i / n * TAU; F.spike(x + Math.sin(b) * r * 0.45, z + Math.cos(b) * r * 0.45, { kind: 'ice', s: 0.7, hold: 0.35, tilt: 0.6, ry: b }); } F.spike(x, z, { kind: 'ice', s: 1.0, hold: 0.4 }); F.ring(x, z, r, { c: 0x80c0f0, e: 0xffffff, life: 0.3 }); K.shake(0.1); });
  };
  S.pMercury = {
    shock(x, z, r) { mercury(x, z, r, {}); },
    hit(e) { F.icon(e, coldTex(), { dur: 2, c: 0x2060a0, e: 0xe0f8ff, w: 0.4, spin: 1 }); },
    puff() { }
  };

  /* ═════════ ♀ 金星:兩道金星弧合成愛心形射束直線穿過去;命中的怪頭上留攻擊弱化的柔金星符 ═════════ */
  S.pVenus = {
    bullet(b) { const K = D.K, g = K.group(), h = K.board(heartTex(), { w: 1.15, h: 1.15, c: 0xc03070, e: 0xffe8f0, ov: 0.3 }); g.add(h); g.userData.h = h; b._body = g; b.mesh.add(g); },
    trail(b, dt) { const K = D.K, g = b._body; if (!g) return; K.face(g.userData.h); for (const sd of [-1, 1]) if (Math.random() < dt * 40) { const ang = Math.atan2(b.vx, b.vz) + Math.PI / 2; K.p({ x: b.x + Math.sin(ang) * sd * 0.25, y: 0.8, z: b.z + Math.cos(ang) * sd * 0.25, cell: 'wisp', color: sd > 0 ? 0xffd890 : 0xffa0c8, size: 0.5, size1: 0.1, life: 0.25, rot: ang }); } },
    end(b) { D.K.spray(b.x, 0.8, b.z, { n: 6, cell: 'heart', color: 0xffc0d8, color1: 0xff6090, speed: 2, size: 0.25, size1: 0.05, life: 0.4 }); },
    hit(e) { F.icon(e, glyphIcon('♀'), { dur: 4, c: 0x804010, e: 0xffe0a0, w: 0.4 }); D.K.p({ x: e.x, y: D.K.eh(e), z: e.z, cell: 'heart', color: 0xffb0d0, size: 0.5, size1: 0.2, life: 0.3 }); }
  };

  /* ═════════ ♂ 火星:赤紅彈巢在身邊打開,孔數就是這次真的火箭數;每枚小火箭拖著推進煙照真的彈道飛 ═════════ */
  const rocketMesh = (c) => { const K = D.K, g = K.group(); g.add(K.mesh(K.geo('rkBody', () => { const T = T3(), b = new T.CylinderGeometry(0.06, 0.07, 0.4, 8); b.rotateX(Math.PI / 2); const n = new T.ConeGeometry(0.06, 0.15, 8); n.rotateX(Math.PI / 2); n.translate(0, 0, 0.27); const f = new T.BoxGeometry(0.22, 0.02, 0.1); f.translate(0, 0, -0.16); const f2 = f.clone(); f2.rotateZ(Math.PI / 2); return D.K.merge([b, n, f, f2]); }), K.solid({ c: c || 0xa02010, e: 0xffd0a0, h: 0xffffff, rim: 1.2, metal: 0.5, glow: 0.2 }))); return g; };
  const rocketTrail = (b, dt, c) => { const K = D.K, bx = -b.vx / (b.speed || 14), bz = -b.vz / (b.speed || 14); if (Math.random() < dt * 50) K.p({ x: b.x + bx * 0.25, y: 0.8, z: b.z + bz * 0.25, vx: bx * 1.5, vy: 0.3, vz: bz * 1.5, cell: 'smoke', color: 0xd0c8c0, size: 0.2, size1: 0.45, life: 0.35, alpha: 0.5, blend: 1 }); if (Math.random() < dt * 40) K.p({ x: b.x + bx * 0.22, y: 0.8, z: b.z + bz * 0.22, cell: 'glow', color: c || 0xff6020, size: 0.3, size1: 0.05, life: 0.08 }); };
  const rocketEnd = (b) => { const K = D.K; K.p({ x: b.x, y: 0.8, z: b.z, cell: 'glow', color: 0xff7020, size: 0.9, size1: 1.4, life: 0.15, alpha: 0.7 }); K.spray(b.x, 0.8, b.z, { n: 5, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xff5010, speed: 4, size: 0.2, size1: 0.03, life: 0.25 }); };
  S.pMars = {
    cast(G) {
      const K = D.K, n = 5 + Math.floor((ArcCombat.heat || 0) / 20), pod = K.group(), pm = K.solid({ c: 0x8a1a10, e: 0xffa080, rim: 1, metal: 0.6 });
      pod.add(K.mesh(K.geo('pod', () => new (T3().BoxGeometry)(0.9, 0.5, 0.3)), pm));
      for (let i = 0; i < n; i++) { const c = i % 4, r = Math.floor(i / 4); pod.add(K.mesh(K.geo('podHole', () => new (T3().CylinderGeometry)(0.06, 0.06, 0.05, 8)), K.glow({ c: 0xff4010, e: 0xffe0a0, a: 1, ov: 0.3, core: 1 }), { x: -0.3 + c * 0.2, y: 0.12 - r * 0.2, z: 0.16, rx: Math.PI / 2 })); }
      K.put(pod, 0.6, (k, dt, it, o, t) => { const q = K.at(G.p.x, G.p.z, G.p.face, -0.2, 0.7); pod.position.set(q.x, 1.4, q.z); pod.rotation.y = G.p.face; K.U(pod, 'uDis', t < 0.1 ? 1 - t / 0.1 : K.seg(k, 0.7, 1)); });
    },
    bullet(b) { b._body = rocketMesh(); b.mesh.add(b._body); },
    trail(b, dt) { rocketTrail(b, dt); },
    end(b) { rocketEnd(b); },
    hit() { }
  };

  /* ═════════ ♃ 木星:有雲帶與大紅斑的星殼包住真的變大的主角;熱度保留期間腳下有一圈刻度 ═════════ */
  const jupiterShell = (G, id, dur, sh) => {
    const K = D.K, g = K.group(), tex = bandTex('jup', ['#ffffff', '#00ff00', '#ffffff', '#00c000', '#80ff80'], 'rgba(255,0,0,1)');
    const m = K.mesh(sphere(28), K.flat(tex, { c: 0x6a3a18, e: 0xffc890, a: 0.5, ov: 0.55 }), { y: 1, s: 1.5 });
    const rim = K.mesh(sphere(20), K.glow({ c: 0xb06830, e: 0xffd8b0, a: 0.4, ov: 0.35, side: THREE.BackSide }), { y: 1, s: 1.56 });
    g.add(m); g.add(rim);
    const ticks = K.decal(D.F.runeTex ? D.F.runeTex('jera', { key: 'jt', ring: true, extra: (gg, W) => { gg.strokeStyle = 'rgba(255,255,255,1)'; gg.lineWidth = 5; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; gg.beginPath(); gg.moveTo(W / 2 + Math.cos(a) * W * 0.38, W / 2 + Math.sin(a) * W * 0.38); gg.lineTo(W / 2 + Math.cos(a) * W * 0.46, W / 2 + Math.sin(a) * W * 0.46); gg.stroke(); } } }) : K.ringTex(), G.p.x, G.p.z, { r: 1.6, c: 0x5a3010, e: 0xffd8a0, a: 0, ov: 0.4 });
    F.follow(g, dur + 0.6, F.heroPos, (k, dt, it, o, t) => {
      const on = buffOn(G, id); if (!on && it._e == null && t > 0.2) { it._e = t; K.spray(G.p.x, 1, G.p.z, { n: 12, cell: 'smoke', color: 0xd8a070, speed: 3, size: 0.6, size1: 1.2, life: 0.5, alpha: 0.4, blend: 1 }); }
      const f = it._e == null ? K.ease.back(K.clamp(t / 0.3, 0, 1)) : 1 - (t - it._e) / 0.35; if (f <= 0) { it.dead = true; ticks.visible = false; return; }
      m.scale.setScalar(1.5 * f); rim.scale.setScalar(1.56 * f); m.rotation.y = t * 0.6; ticks.position.set(G.p.x, 0.07, G.p.z); ticks.rotation.y = -t * 0.3;
      K.alpha(ticks, G.time < (ArcCombat.heatKeep || 0) ? 0.55 * f : 0);
      if (sh && G.p.shield <= 0.5) K.alpha(m, 0.12 * f);
    });
    K.put(ticks, dur + 0.6, () => { });
  };
  S.pJupiter = { cast(G) { jupiterShell(G, 'jupiter', 4, 1); const h = D.K.hero(); D.K.p({ x: h.x, y: 1, z: h.z, cell: 'glow', color: 0xffc080, size: 2.4, size1: 3.6, life: 0.25, alpha: 0.5 }); D.K.shake(0.12); } };

  /* ═════════ ♄ 土星:土星那道獨特的薄環把岩質隕石帶到真的軌道上(由外往內收緊);每次撞擊石塊破出火星 ═════════ */
  const meteorOrbits = (G, key, o) => {
    const K = D.K;
    F.orbits(G, key).forEach((ob, i) => {
      const r = rockMesh(0.28 * (o.s || 1), { c: o.c || 0x8a7a64 }); const g = K.group(); g.add(r);
      K.put(g, (ob.life || 4) + 0.4, (k, dt, it, o2, t) => { const alive = G.orbit.indexOf(ob) >= 0; if (!alive) { if (it._e == null) { it._e = t; F.shards(ob.x, 0.8, ob.z, { n: 6, color: 0xd8c8a0, color1: 0x5a4a3a, speed: 3 }); } it.dead = true; return; }
        g.position.set(ob.x, 0.8, ob.z); r.rotation.x += dt * 4; r.rotation.y += dt * 3; g.scale.setScalar(K.clamp(t / 0.2, 0, 1));
        if (Math.random() < dt * 14) K.p({ x: ob.x, y: 0.8, z: ob.z, cell: 'dot', color: 0xffc080, size: 0.15, size1: 0.02, life: 0.3 }); });
    });
  };
  const thinRing = (G, dur, o) => { const K = D.K, rg = K.mesh(K.geo('satRing', () => new (T3().RingGeometry)(0.85, 1, 64)), K.glow({ c: o.c || 0xc8a070, e: 0xfff0d0, a: 0.7, ov: 0.25, core: 0.4, side: THREE.DoubleSide }));
    F.follow(rg, dur + 0.3, F.heroPos, (k, dt, it, ob, t) => { rg.position.y = 0.8; rg.rotation.set(-Math.PI / 2 + 0.35, 0, t * 0.5); const G2 = K.G(), os = (G2.orbit || []).filter(q => q.cx === o.key); const s = os.length ? os.reduce((a, q) => a + Math.hypot(q.x - G2.p.x, q.z - G2.p.z), 0) / os.length : (o.r || 1.8); rg.scale.setScalar(s); K.alpha(rg, 0.6 * K.clamp(t / 0.2, 0, 1) * (1 - K.seg(t, dur - 0.3, dur + 0.2))); }); };
  S.pSaturn = {
    cast(G) { meteorOrbits(G, 'pSaturn', {}); thinRing(G, 4, { r: 1.9, key: 'pSaturn' }); },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 6, cell: 'spark', stretch: true, color: 0xffe0a0, color1: 0xff6010, speed: 5, size: 0.22, size1: 0.03, life: 0.3 }); K.spray(e.x, K.eh(e), e.z, { n: 3, cell: 'shard', color: 0xb8a888, speed: 3, size: 0.2, life: 0.4, grav: -10, blend: 1 }); }
  };

  /* ═════════ ♅ 天王星:淡青星球坍縮成側立星環的黑洞;吸力流線指向中心,兩秒後黑洞收口 ═════════ */
  const blackHole = (z, o) => {
    const K = D.K, g = K.group(), core = K.mesh(sphere(18), K.solid({ c: 0x05050a, e: 0x000000, rim: 2, h: o.rim || 0x80ffff }), { s: 0.01 });
    const ring = K.mesh(K.geo('bhRing', () => new (T3().RingGeometry)(0.7, 1, 48)), K.glow({ c: o.c || 0x40c0d0, e: 0xffffff, a: 0.9, ov: 0.25, core: 0.6, side: THREE.DoubleSide }));
    g.add(core); g.add(ring); g.position.set(z.x, 0.9, z.z);
    const planet = K.mesh(sphere(18), K.glow({ c: o.c || 0x60d0e0, e: 0xe8ffff, a: 0.9, ov: 0.3, core: 0.5 }), { x: z.x, y: 0.9, z: z.z, s: 0.8 });
    K.put(planet, 0.3, (k) => { planet.scale.setScalar(0.8 * (1 - k)); });
    const life = (z.max || 2) + 0.4;
    K.put(g, life, (k, dt, it, ob, t) => {
      const live = zoneAlive(z); if (!live && it._e == null) it._e = t; const f = it._e == null ? K.clamp((t - 0.2) / 0.2, 0, 1) : 1 - (t - it._e) / 0.3; if (f <= 0) { it.dead = true; return; }
      core.scale.setScalar(0.35 * (o.s || 1) * f); ring.scale.setScalar(0.85 * (o.s || 1) * f * (1 + Math.sin(t * 20) * 0.03)); ring.rotation.set(o.tilt != null ? o.tilt : 0.2, 0, t * 4); K.face(ring); ring.rotateZ(t * 3); ring.rotateX(o.tilt != null ? o.tilt : 1.25);
      if (live) for (let q = 0; q < 2; q++) if (Math.random() < dt * 30) { const a = Math.random() * TAU, d = (o.pull || 4) * (0.6 + Math.random() * 0.4); K.p({ x: z.x + Math.sin(a) * d, y: 0.4, z: z.z + Math.cos(a) * d, vx: -Math.sin(a) * d * 2.2 + Math.cos(a) * 2, vy: 0.5, vz: -Math.cos(a) * d * 2.2 - Math.sin(a) * 2, cell: 'spark', stretch: true, color: 0xe0ffff, color1: o.c || 0x40a0c0, size: 0.25, size1: 0.05, life: 0.42 }); }
    });
    const halo = K.decal(K.ringTex(), z.x, z.z, { r: o.pull || 4, c: 0x103040, e: 0xa0f0ff, a: 0, ov: 0.3 }); K.put(halo, life, (k, dt, it, ob, t) => { K.alpha(halo, zoneAlive(z) ? (o.ha || 0.14) : Math.max(0, halo.material.uniforms.uA.value - dt * 2)); halo.rotation.y = -t; });
  };
  S.pUranus = { zone(z) { blackHole(z, { pull: 4 }); }, hit() { } };

  /* ═════════ ♆ 海王星:深藍的三叉星芒在浪前,水脊照真的前進方向捲推;浪尾散成水霧 ═════════ */
  const crestGeo = () => D.K.geo('crest', () => { const T = T3(), g = new T.CylinderGeometry(1, 1, 1, 20, 1, true, -Math.PI * 0.55, Math.PI * 1.1); g.rotateZ(Math.PI / 2); g.scale(1, 0.5, 0.4); return g; });
  const waveBody = (b, s, o) => {
    const K = D.K, g = K.group(), w = K.mesh(crestGeo(), K.solid({ c: 0x1a5aa0, e: 0xe0f8ff, h: 0xffffff, rim: 1.6, glow: 0.25, stripe: 1, ov: 0.8, side: THREE.DoubleSide }), { y: 0.45, s: [s, s, s] });
    g.add(w); g.userData.w = w;
    if (o.glyph) { const tr = K.board(glyphIcon('♆'), { w: 0.9, h: 0.9, c: 0x10306a, e: 0xd8f0ff, ov: 0.35 }); tr.position.set(0, 1.2, 0.3); g.add(tr); g.userData.tr = tr; }
    b._body = g; b.mesh.add(g);
  };
  const waveTrail = (b, dt, s) => { const K = D.K, g = b._body; if (!g) return; if (g.userData.tr) K.face(g.userData.tr); g.userData.w.material.uniforms.uT.value += dt * 3;
    const ang = Math.atan2(b.vx, b.vz) + Math.PI / 2; for (let q = 0; q < 2; q++) if (Math.random() < dt * 40) { const sd = (Math.random() - 0.5) * 2 * s; K.p({ x: b.x + Math.sin(ang) * sd, y: 0.8, z: b.z + Math.cos(ang) * sd, vx: b.vx * 0.3, vy: 1.6, vz: b.vz * 0.3, cell: 'splash', color: 0xe8f8ff, color1: 0x3080c0, size: 0.35, size1: 0.1, life: 0.35, grav: -8, blend: 1 }); } };
  const waveEnd = (b, s) => { const K = D.K; for (let i = 0; i < K.n(8); i++) K.p({ x: b.x + (Math.random() - 0.5) * s * 2, y: 0.5, z: b.z + (Math.random() - 0.5), vx: b.vx * 0.1, vy: 0.5, vz: b.vz * 0.1, cell: 'smoke', color: 0xe0f0ff, size: 0.6, size1: 1.4, life: 0.6, alpha: 0.35, blend: 1 }); };
  S.pNeptune = { bullet(b) { waveBody(b, 1.3, { glyph: 1 }); }, trail(b, dt) { waveTrail(b, dt, 1.3); }, end(b) { waveEnd(b, 1.3); }, hit(e) { D.K.spray(e.x, D.K.eh(e), e.z, { n: 4, cell: 'drop', color: 0xd8f0ff, speed: 3, size: 0.22, size1: 0.06, life: 0.35, grav: -10, blend: 1 }); } };

  /* ═════════ ♇ 冥王星:暗紫細射線刻下倒數的冥王印;到時印環裂開爆;只有怪真的在條件內死掉才冒星塵屍爆 ═════════ */
  const plutoRay = (b, o) => { const K = D.K, g = K.group(), m = K.mesh(K.geo('pray', () => { const c = new (T3().CylinderGeometry)(0.05, 0.05, 1, 6); c.rotateX(Math.PI / 2); c.translate(0, 0, -0.5); return c; }), K.glow({ c: o.c || 0x7030b0, e: 0xf0d8ff, a: 1, ov: 0.25, core: 0.9 }), { s: [1, 1, 0.3] }); g.add(m); g.userData.ray = m; g.userData.len = o.len || 2.4; b._body = g; b.mesh.add(g); };
  const rayGrow = (b, dt) => { const g = b._body; if (!g || !g.userData.ray) return; g.userData.d = (g.userData.d || 0.3) + (b.speed || 20) * dt; g.userData.ray.scale.z = Math.min(g.userData.len, g.userData.d); };
  const plutoMark = (z, e) => {
    const K = D.K, segs = 8, tex = K.tex('plutoMk', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = W * 0.05; for (let i = 0; i < segs; i++) { g.beginPath(); g.arc(W / 2, W / 2, W * 0.4, i / segs * TAU + 0.08, (i + 1) / segs * TAU - 0.08); g.stroke(); } g.font = `bold ${W * 0.4}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,255,0,1)'; g.fillText('♇', W / 2, W * 0.53); });
    const d = K.decal(tex, z.x, z.z, { r: (e && e.r ? e.r : 0.5) + 0.5, c: 0x3a1060, e: 0xe0c0ff, a: 0.9, ov: 0.4 });
    const dur = z.max || 1.5;
    F.follow(d, dur + 0.1, e ? K.trackE(e) : () => ({ x: z.x, z: z.z }), (k, dt, it, o, t) => { d.position.y = 0.08; d.rotation.y = -t * 2 * (1 + k * 3); K.alpha(d, 0.9 * (1 - K.seg(t, dur - 0.05, dur + 0.1))); const s = ((e && e.r) || 0.5) * 2 + 1 - k * 0.4; d.scale.set(s, 1, s); });
  };
  const starDust = (x, z, r, c) => { const K = D.K; K.spray(x, 0.8, z, { n: 16, cell: 'twinkle', color: 0xffffff, color1: c || 0x8040c0, speed: 4 + r, size: 0.3, size1: 0.04, life: 0.6, drag: 1.5 }); K.p({ x, y: 0.8, z, cell: 'glow', color: c || 0x9050d0, size: r * 1.2, size1: r * 1.8, life: 0.2, alpha: 0.6 }); F.ring(x, z, r, { c: c || 0x6020a0, e: 0xf0d8ff, life: 0.3 }); };
  S.pPluto = {
    bullet(b) { plutoRay(b, {}); },
    trail(b, dt) { rayGrow(b, dt); }, end() { },
    zone(z) { if (z.cast !== 'mark') return; plutoMark(z, z.target || enemyAt(z.x, z.z, 0.8)); const ob = z.onBoom; z.onBoom = (zz) => { if (ob) ob(zz); if (!zz.lost) D.draw(() => { const K = D.K; K.spray(zz.x, 0.3, zz.z, { n: 10, cell: 'shard', color: 0xe0c0ff, color1: 0x401060, speed: 4, size: 0.25, size1: 0.05, life: 0.4, grav: -6 }); F.ring(zz.x, zz.z, 1.6, { c: 0x5020a0, e: 0xe8d0ff, life: 0.3 }); }); }; },
    shock(x, z, r) { starDust(x, z, r); },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xc090ff, size: 0.9, size1: 0.2, life: 0.1 }); }
  };

  /* ═════════ 星象共鳴・火:牡羊、獅子、射手三張火象星圖用火線串起來;火海照真的新邊界與七秒長度 ═════════ */
  S.aResFire = {
    cast(G) {
      const K = D.K, h = K.hero(), pts = [[-1.6, 2.4], [1.6, 2.4], [0, 3.4]], nm = ['aries', 'leo', 'sagittarius'];
      pts.forEach(([dx, y], i) => consAt(nm[i], h.x + dx, y, h.z + 0.3, { c: 0xffa060, s: 1.2, life: 1.1 }));
      pts.forEach(([dx, y], i) => { const [ex, ey] = pts[(i + 1) % 3]; F.rope(() => ({ x: G.p.x + dx, y, z: G.p.z + 0.3 }), () => ({ x: G.p.x + ex, y: ey, z: G.p.z + 0.3 }), { c: 0xff5010, e: 0xffe0a0, glow: 1, w: 0.035, life: 1.0, wk: (t) => 1 - K.seg(t, 0.7, 1) }); });
    },
    zone(z) { const K = D.K; fireZone(z, null); F.ring(z.x, z.z, z.r, { r0: z.r * 0.5, c: 0xff4010, e: 0xffe0a0, life: 0.5 }); const edge = K.decal(K.ringTex(), z.x, z.z, { r: z.r, c: 0x801808, e: 0xffc080, a: 0, ov: 0.4 }); K.put(edge, (z.max || 7) + 0.3, (k, dt, it, o, t) => { const live = zoneAlive(z); K.alpha(edge, live ? 0.4 * Math.min(1, t * 3) : Math.max(0, edge.material.uniforms.uA.value - dt * 2)); if (!live && edge.material.uniforms.uA.value <= 0) it.dead = true; }); },
    tick(z) { D.F.pulse(z); },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 3, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, speed: 2, up: 1, size: 0.5, size1: 0.1, life: 0.35, rot: 0 }); },
    puff() { }, shock() { }
  };

  /* ═════════ 星象共鳴・水:三張水象星圖在遠方交成一個慢慢轉的水輪;每隻真的被弄濕、減速的怪腳下有八秒的波紋 ═════════ */
  const wheelTex = () => D.K.tex('aWheel', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = W * 0.02; [0.46, 0.34].forEach(r => { g.beginPath(); g.arc(W / 2, W / 2, W * r, 0, TAU); g.stroke(); }); g.strokeStyle = 'rgba(0,255,0,1)'; g.lineWidth = W * 0.012; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * W * 0.34, W / 2 + Math.sin(a) * W * 0.34); g.quadraticCurveTo(W / 2 + Math.cos(a + 0.3) * W * 0.42, W / 2 + Math.sin(a + 0.3) * W * 0.42, W / 2 + Math.cos(a + 0.5) * W * 0.46, W / 2 + Math.sin(a + 0.5) * W * 0.46); g.stroke(); } });
  const wetRipples = (list, dur, o) => list.forEach(e => { const K = D.K, d = K.decal(K.ringTex(), e.x, e.z, { r: (e.r || 0.5) + 0.45, c: o.c || 0x2060a0, e: o.e || 0xd8f4ff, a: 0, ov: 0.35 });
    F.follow(d, dur, K.trackE(e), (k, dt, it, ob, t, f) => { d.position.y = 0.07; const p = (t * (o.sp || 1.2)) % 1; const s = ((e.r || 0.5) + 0.45) * 2 * (0.6 + p * 0.6); d.scale.set(s, 1, s); K.alpha(d, (o.a || 0.55) * (1 - p) * f * (1 - K.seg(k, 0.92, 1))); }); });
  S.aResWater = {
    cast(G) { const K = D.K, h = K.hero(), wh = K.board(wheelTex(), { w: 5, h: 5, c: 0x10306a, e: 0xc8e8ff, ov: 0.3 }); wh.position.set(h.x, 3.2, h.z - 5);
      K.put(wh, 2.2, (k, dt, it, o, t) => { wh.position.set(G.p.x, 3.2, G.p.z - 5); K.face(wh); wh.rotateZ(t * 0.8); K.alpha(wh, 0.6 * K.seg(k, 0, 0.2) * (1 - K.seg(k, 0.7, 1))); });
      ['cancer', 'scorpio', 'pisces'].forEach((n, i) => consAt(n, h.x + (i - 1) * 2.2, 3.2, h.z - 4.6, { c: 0x90c8ff, s: 1.1, life: 1.2 })); },
    shock(x, z, r) { const K = D.K; F.ring(x, z, r, { r0: 1, c: 0x1a4a90, e: 0xd8f4ff, life: 0.9, a: 0.35 }); K.later(0.3, () => wetRipples(enemiesIn(x, z, r), 8, {})); },
    hit() { }, puff() { }
  };

  /* ═════════ 星象共鳴・風:風象星線織在主角腳下;八秒裡每一次真的推擊在周圍捲出一圈透明流線波 ═════════ */
  const windWave = (x, z, r) => { const K = D.K; F.ring(x, z, r, { r0: 0.6, c: 0x60a0a0, e: 0xf0ffff, life: 0.35, a: 0.4 }); for (let i = 0; i < K.n(10); i++) { const a = i / 10 * TAU + Math.random() * 0.3; K.p({ x: x + Math.sin(a) * 0.8, y: 0.4, z: z + Math.cos(a) * 0.8, vx: Math.sin(a) * r * 3 + Math.cos(a) * 2, vy: 0.2, vz: Math.cos(a) * r * 3 - Math.sin(a) * 2, cell: 'wisp', color: 0xf0ffff, color1: 0x80c0c0, size: 0.7, size1: 0.2, life: 0.32, rot: a, alpha: 0.7 }); } };
  S.aResAir = {
    cast(G) { const K = D.K, lat = K.decal(K.tex('airWeave', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); for (let j = 0; j <= 40; j++) { const a = j / 40 * TAU, r = W * (0.3 + 0.12 * Math.sin(a * 3 + i * 2.1)); g.lineTo(W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r); } g.stroke(); } }), G.p.x, G.p.z, { r: 1.4, c: 0x305050, e: 0xe8ffff, a: 0, ov: 0.35 });
      F.follow(lat, 8.3, F.heroPos, (k, dt, it, o, t) => { if (!buffOn(G, 'airRes') && t > 0.3) { it.dead = true; return; } lat.position.y = 0.07; lat.rotation.y = t * 1.2; K.alpha(lat, 0.45 * K.clamp(t / 0.3, 0, 1)); });
      starStream(G, 'airRes', 8); },
    shock(x, z, r) { windWave(x, z, r); },
    puff() { }, hit(e) { D.K.p({ x: e.x, y: D.K.eh(e), z: e.z, cell: 'wisp', color: 0xf0ffff, size: 0.7, size1: 0.2, life: 0.25, rot: Math.random() * TAU }); }
  };

  /* ═════════ 星象共鳴・土:三座星岩連成會長大的晶格,石化地面沿新邊界長出來;六秒後晶格沉回地面 ═════════ */
  const latticeTex = () => D.K.tex('aLattice', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 2.5; const s = W / 7; for (let i = -1; i < 9; i++) for (let j = -1; j < 9; j++) { const cx = i * s + (j % 2) * s / 2, cy = j * s * 0.87; g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * TAU + Math.PI / 6; g.lineTo(cx + Math.cos(a) * s * 0.5, cy + Math.sin(a) * s * 0.5); } g.stroke(); } g.globalCompositeOperation = 'destination-in'; const gr = g.createRadialGradient(W / 2, W / 2, W * 0.3, W / 2, W / 2, W * 0.5); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); });
  S.aResEarth = {
    zone(z) {
      const K = D.K, lat = K.decal(latticeTex(), z.x, z.z, { r: z.r, c: 0x5a4020, e: 0xffe0a0, a: 0, ov: 0.45 });
      K.put(lat, (z.max || 6) + 0.6, (k, dt, it, o, t) => { const live = zoneAlive(z); if (!live && it._e == null) it._e = t; const f = it._e == null ? 1 : 1 - (t - it._e) / 0.6; if (f <= 0) { it.dead = true; return; } const s = z.r * 2 * (0.5 + 0.5 * K.ease.out(K.clamp(t / 0.8, 0, 1))); lat.scale.set(s, 1, s); lat.position.y = 0.06 - (1 - f) * 0.05; K.alpha(lat, 0.35 * f * (0.8 + (z._sp || 0) * 0.5)); });
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; F.spike(z.x + Math.sin(a) * z.r * 0.75, z.z + Math.cos(a) * z.r * 0.75, { kind: 'stele', s: 1.1, hold: (z.max || 6) - 0.3 }); }
      stoneField(z);
    },
    tick(z) { z._sp = 1; },
    spike(x, z) { F.spike(x, z, { kind: 'rock', s: 0.6, hold: 0.35 }); return true; },
    hit(e) { if (e.st && e.st.stun && e.st.stun.t > 0 && !(e._reI > D.K.G().time)) { e._reI = D.K.G().time + 1; F.icon(e, F.iconTex('daze'), { dur: 1, c: 0xd8c8a0, e: 0xffffff, w: 0.5 }); } },
    shock() { }, puff() { }
  };

  /* ═════════ 星河結界(四款大招):全場一層很淡的星河地紋貼在主角周圍,危險提示照樣看得見;每款的局部爆點各自不同 ═════════ */
  const realmFloor = (z, o) => {
    const K = D.K, G = K.G(), d = K.decal(o.tex(), G.p.x, G.p.z, { r: o.r || 9, c: o.c, e: o.e, a: 0, ov: 0.3, scroll: o.scroll || 0 });
    K.put(d, (z.max || 5) + 0.5, (k, dt, it, ob, t) => { const live = zoneAlive(z); d.position.set(G.p.x, 0.05, G.p.z); d.rotation.y = t * (o.spin || 0.15); K.alpha(d, live ? (o.a || 0.28) * Math.min(1, t * 2) : Math.max(0, d.material.uniforms.uA.value - dt)); if (!live && d.material.uniforms.uA.value <= 0) it.dead = true; if (o.upd) o.upd(t, dt, live); });
  };
  const inView = (x, z, r) => { const G = D.K.G(); return Math.hypot(x - G.p.x, z - G.p.z) < (r || 9); };
  const throttle = (e, k, gap) => { const t = D.K.G().time; if ((e[k] || -9) > t) return false; e[k] = t + gap; return true; };
  const spiralTex = () => D.K.tex('aSpiral', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { g.beginPath(); for (let j = 0; j <= 60; j++) { const k = j / 60, a = i / 4 * TAU + k * 5, r = W * 0.48 * k; g.lineTo(W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r); } g.stroke(); } });
  const streamTex = () => D.K.tex('aStream', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 2; for (let i = 0; i < 18; i++) { const y = (i + 0.5) / 18 * W, x0 = (i * 37) % W; g.beginPath(); g.moveTo(x0 - W * 0.3, y); g.lineTo(x0, y + 4); g.stroke(); } });
  S.aRealmFire = {
    zone(z) { realmFloor(z, { tex: () => D.P.crackTex(14), c: 0x401000, e: 0xff8030, a: 0.22, scroll: 1.2, spin: 0 }); },
    puff(x, z) { if (!inView(x, z)) return; const K = D.K; K.later(Math.random() * 0.3, () => { const b = K.decal(K.soft(), x, z, { r: 0.9, c: 0x801800, e: 0xffb060, a: 0.8, ov: 0.4 }); K.put(b, 0.7, (k) => K.alpha(b, 0.8 * (1 - k))); for (let i = 0; i < K.n(10); i++) K.p({ x: x + (Math.random() - 0.5) * 0.4, y: 0.2, z: z + (Math.random() - 0.5) * 0.4, vx: 0, vy: 5 + Math.random() * 4, vz: 0, cell: 'flame', color: 0xffe0a0, color1: 0xff3010, size: 0.8, size1: 0.15, life: 0.5, rot: 0 }); }); },
    hit(e) { if (!throttle(e, '_rfH', 0.9)) return; const K = D.K; K.spray(e.x, 0.3, e.z, { n: 4, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, speed: 2, up: 1.2, size: 0.5, size1: 0.1, life: 0.35, rot: 0 }); },
    spike() { return true; }, shock() { }
  };
  S.aRealmWater = {
    zone(z) { realmFloor(z, { tex: spiralTex, c: 0x0a2a5a, e: 0xa0d8ff, a: 0.2, spin: -0.9 }); },
    puff() { },
    hit(e) { if (!throttle(e, '_rwH', 0.95)) return; ripple(e.x, e.z, { r: (e.r || 0.5) + 0.5, a: 0.55 }); F.icon(e, dropTex(), { dur: 1, c: 0x2060c0, e: 0xd8f0ff, w: 0.32 }); }
  };
  S.aRealmAir = {
    zone(z) { realmFloor(z, { tex: streamTex, c: 0x204a50, e: 0xe0ffff, a: 0.3, scroll: 2, spin: 0.05 }); },
    zap(x1, y1, z1, x2, y2, z2) { F.bolt(x2 + (Math.random() - 0.5) * 0.6, 5, z2 - 1.2, x2, 0.2, z2, { w: 0.04, jag: 0.5, fork: 1, life: 0.15 }); D.K.spray(x2, 0.4, z2, { n: 5, cell: 'twinkle', color: 0xffffff, color1: 0x80a0ff, speed: 3, size: 0.25, size1: 0.03, life: 0.3 }); },
    hit(e) { if (!throttle(e, '_raH', 0.9)) return; D.K.p({ x: e.x, y: D.K.eh(e), z: e.z, cell: 'wisp', color: 0xf0ffff, size: 0.9, size1: 0.2, life: 0.3, rot: Math.random() * TAU, alpha: 0.7 }); },
    shock() { }, puff() { }
  };
  S.aRealmEarth = {
    zone(z) { realmFloor(z, { tex: latticeTex, c: 0x4a3418, e: 0xffd890, a: 0.16, spin: 0 }); },
    spike(x, z) { if (!inView(x, z)) return true; F.spike(x, z, { kind: 'rock', s: 0.75, hold: 0.35 }); const K = D.K, c = K.decal(D.P.crackTex(5), x, z, { r: 0.9, c: 0x201408, e: 0xffd080, a: 0.9, ov: 0.6 }); K.put(c, 0.7, (k) => K.alpha(c, 0.9 * (1 - k))); return true; },
    hit(e) { if (e.st && e.st.stun && e.st.stun.t > 0 && throttle(e, '_reH', 1)) F.icon(e, F.iconTex('daze'), { dur: 0.8, c: 0xd8c8a0, e: 0xffffff, w: 0.5 }); },
    shock() { }, puff() { }
  };

  /* ═════════ 日月同輝:金色日輪穿透出去;到真的折返點翻成銀色月輪沿回程打,輪廓與顏色一眼分得出來 ═════════ */
  S.aSunMoon = {
    bullet(b) {
      const K = D.K, g = K.group(), sun = K.group(), moon = K.group();
      sun.add(K.mesh(sphere(16), K.glow({ c: 0xffa020, e: 0xfffbe0, a: 1, ov: 0.3, core: 1 }), { s: 0.42 }));
      const cor = K.board(D.P.sunTex(), { c: 0xff7010, e: 0xfff0a0, ov: 0.3, w: 2.2, h: 2.2 }); sun.add(cor);
      const mm = K.mesh(D.P.crescentGeo(), K.solid({ c: 0xb8c0e0, e: 0xffffff, metal: 0.9, rim: 1.6, glow: 0.5, ns: 8 }), { s: 1.6 }); mm.rotation.x = -Math.PI / 2; moon.add(mm);
      moon.visible = false; g.add(sun); g.add(moon); g.userData = { sun, moon, cor, mm }; b._body = g; b.mesh.add(g);
    },
    trail(b, dt) {
      const K = D.K, g = b._body; if (!g) return; const u = g.userData;
      if (b.back && !u.flip) { u.flip = 1; K.p({ x: b.x, y: 0.9, z: b.z, cell: 'flare', color: 0xffffff, size: 2.4, size1: 0.3, life: 0.15 }); K.spray(b.x, 0.9, b.z, { n: 10, cell: 'twinkle', color: 0xffffff, color1: 0x8090d0, speed: 4, size: 0.3, size1: 0.04, life: 0.4 }); }
      const fl = u.flip ? K.clamp((u.ft = (u.ft || 0) + dt) / 0.15, 0, 1) : 0; u.sun.visible = fl < 0.5; u.moon.visible = fl >= 0.5; u.sun.scale.setScalar(1 - fl); u.moon.scale.setScalar(fl);
      K.face(u.cor); u.cor.rotateZ(K.G().time * 3); u.mm.rotation.z += dt * 14;
      if (Math.random() < dt * 30) K.p({ x: b.x, y: 0.9, z: b.z, cell: u.flip ? 'twinkle' : 'flame', color: u.flip ? 0xe0e8ff : 0xffe0a0, color1: u.flip ? 0x6070c0 : 0xff5010, size: 0.55, size1: 0.05, life: 0.3 });
    },
    end(b) { D.K.spray(b.x, 0.9, b.z, { n: 8, cell: 'twinkle', color: 0xffffff, color1: 0x8090d0, speed: 3, size: 0.25, size1: 0.03, life: 0.4 }); },
    hit(e) { const K = D.K, b = (K.G().bullets || []).find(x => x._dir && x.cx === 'aSunMoon'); K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: b && b.back ? 0xd8dcff : 0xffd070, size: 1.1, size1: 0.2, life: 0.12 }); }
  };

  /* ═════════ 重力超新星:引力星環收緊 1.4 秒,真的火箭轉彎飛進黑洞;接著星核短短一亮、往外震開怪 ═════════ */
  S.aNova = {
    zone(z) {
      blackHole(z, { pull: 6, c: 0x8050d0, rim: 0xd0a0ff, s: 1.4 });
      const K = D.K; for (let i = 0; i < 4; i++) K.later(i * 0.32, () => F.ring(z.x, z.z, 0.4, { r0: 3.6, c: 0x5030a0, e: 0xe0d0ff, life: 0.4, a: 0.6 }));
    },
    bullet(b) { b._body = rocketMesh(0x701810); b.mesh.add(b._body); },
    trail(b, dt) { rocketTrail(b, dt, 0xb060ff); },
    end(b) { D.K.p({ x: b.x, y: 0.8, z: b.z, cell: 'flare', color: 0xffa060, size: 0.8, size1: 0.1, life: 0.1 }); },
    shock(x, z, r) {
      const K = D.K, core = K.mesh(sphere(20), K.glow({ c: 0xff8030, e: 0xffffff, a: 1, ov: 0.3, core: 1 }), { x, y: 0.9, z, s: 0.2 });
      K.put(core, 0.35, (k) => { core.scale.setScalar(0.2 + K.ease.out(k) * 1.4); K.alpha(core, 1 - k); });
      F.ring(x, z, r, { r0: 0.5, c: 0xff5010, e: 0xfff0c0, life: 0.4 }); K.later(0.08, () => F.ring(x, z, r * 1.2, { r0: 1, c: 0x6030c0, e: 0xe0d0ff, life: 0.45, a: 0.6 }));
      K.spray(x, 0.9, z, { n: 18, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xff6010, speed: 9, size: 0.35, size1: 0.05, life: 0.4, drag: 1.5 });
      K.spray(x, 0.9, z, { n: 10, cell: 'twinkle', color: 0xffffff, color1: 0x8050d0, speed: 5, size: 0.35, size1: 0.04, life: 0.6 });
      K.light(x, z, 0xff8040, 2, 0.25); K.shake(0.35); K.stop(0.06);
    },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'glow', color: 0xffa060, size: 0.6, size1: 0.9, life: 0.12 }); },
    puff() { }
  };

  /* ═════════ 潮汐死光破:海王的大浪先推;浪峰停下那一刻才裂出暗紫冥王射線,依四個真的目標一個個連過去 ═════════ */
  S.aTide = {
    bullet(b) { waveBody(b, 1.6, { glyph: 1 }); }, trail(b, dt) { waveTrail(b, dt, 1.6); }, end(b) { waveEnd(b, 1.6); },
    zap(x1, y1, z1, x2, y2, z2) { const K = D.K, a = Math.atan2(x2 - x1, z2 - z1), L = Math.hypot(x2 - x1, z2 - z1); const r = K.mesh(K.geo('pray2', () => { const c = new (T3().CylinderGeometry)(0.06, 0.06, 1, 6); c.rotateX(Math.PI / 2); c.translate(0, 0, 0.5); return c; }), K.glow({ c: 0x7030b0, e: 0xf0d8ff, a: 1, ov: 0.25, core: 0.9 }), { x: x1, y: 0.9, z: z1 }); r.rotation.y = a; K.put(r, 0.22, (k) => { r.scale.set(1 - k, 1 - k, L * K.clamp(k / 0.3, 0, 1)); }); },
    shock(x, z, r) { starDust(x, z, r, 0x7030b0); },
    hit(e) { D.K.spray(e.x, D.K.eh(e), e.z, { n: 3, cell: 'drop', color: 0xd8f0ff, speed: 3, size: 0.2, size1: 0.05, life: 0.35, grav: -10, blend: 1 }); }
  };

  /* ═════════ 金火相會:八枚星心火箭 —— 金星愛心外殼包著火星彈芯 —— 照真的追蹤路線飛;命中留四秒弱攻印 ═════════ */
  S.aVenusMars = {
    bullet(b) { const K = D.K, g = K.group(), h = K.board(heartTex(), { w: 0.62, h: 0.62, c: 0xc03070, e: 0xffe8f0, ov: 0.3 }); const c = K.mesh(sphere(10), K.glow({ c: 0xff4010, e: 0xffe0a0, a: 1, ov: 0.3, core: 1 }), { s: 0.12 }); g.add(h); g.add(c); g.userData.h = h; b._body = g; b.mesh.add(g); },
    trail(b, dt) { const g = b._body; if (g) D.K.face(g.userData.h); rocketTrail(b, dt, 0xff70a0); },
    end(b) { const K = D.K; K.spray(b.x, 0.8, b.z, { n: 5, cell: 'heart', color: 0xffc0d8, color1: 0xff5030, speed: 2.5, size: 0.22, size1: 0.05, life: 0.35 }); },
    hit(e) { if (throttle(e, '_vmI', 0.5)) F.icon(e, glyphIcon('♀'), { dur: 4, c: 0x804010, e: 0xffe0a0, w: 0.4 }); }
  };

  /* ═════════ 木土大合相:雲帶木星殼包住真的巨大化角色;六顆土星隕石分內外兩圈反著轉,碰撞時迸一小圈裂環 ═════════ */
  S.aGreatConj = {
    cast(G) { jupiterShell(G, 'greatConj', 5, 1); meteorOrbits(G, 'aGreatConj', { s: 1.15, c: 0x9a8668 }); thinRing(G, 5, { r: 2.1, c: 0xd8b070, key: 'aGreatConj' }); D.K.shake(0.15); },
    hit(e) { const K = D.K; F.ring(e.x, e.z, (e.r || 0.5) + 0.5, { r0: 0.2, c: 0x8a6a40, e: 0xffe0a0, life: 0.25 }); K.spray(e.x, K.eh(e), e.z, { n: 4, cell: 'shard', color: 0xd8c8a0, speed: 3.5, size: 0.22, life: 0.4, grav: -10, blend: 1 }); }
  };

  /* ═════════ 水星入雙子:水星速度線撕開閃現通道;原地兩個真的分身並排現身同時爆冰晶;分身照各自的生命消散 ═════════ */
  S.aMercGemini = {
    cast(G, ctx, made) { F.decoys(G, made).forEach((d, i) => starShadow(G, d, { c: i ? 0x80a0ff : 0x90c8ff, ch: '☿' })); },
    shock(x, z, r) { mercury(x, z, r, { n: 8 }); },
    hit(e) { F.icon(e, coldTex(), { dur: 2, c: 0x2060a0, e: 0xe0f8ff, w: 0.4, spin: 1 }); },
    puff() { }
  };

  /* ═════════ 冥王入天蠍:三道蠍尾形的深紫死光扇形射出;毒印分三層疊在怪頭上;真的屍爆才從怪的位置冒冥界星塵 ═════════ */
  S.aPlutoScorp = {
    bullet(b) { plutoRay(b, { len: 3.6 }); const K = D.K, hk = K.mesh(K.geo('stinger', () => { const c = new (T3().ConeGeometry)(0.12, 0.5, 8); c.rotateX(Math.PI / 2); return c; }), K.solid({ c: 0x401060, e: 0xc8ff80, rim: 1.5, glow: 0.8 }), { z: 0.2, s: 1.1 }); b._body.add(hk); const x0 = b.x, z0 = b.z; K.later(0, () => { const a = Math.atan2(b.vx || 0, b.vz || 0) || 0; const ln = K.decal(D.P.lineTex(), x0 + Math.sin(a) * 6.5, z0 + Math.cos(a) * 6.5, { w: 0.26, h: 13, rot: a, c: 0x5020a0, e: 0xe8d0ff, a: 0.95, ov: 0.25, y: 0.8 }); K.put(ln, 0.45, (k) => { K.alpha(ln, 0.95 * (1 - k)); ln.scale.x = 0.26 * (1 - k * 0.6); }); }); },
    trail(b, dt) { rayGrow(b, dt); const K = D.K; if (Math.random() < dt * 30) K.p({ x: b.x, y: 0.8, z: b.z, cell: 'dot', color: 0xc8ff80, size: 0.15, size1: 0.03, life: 0.3 }); if (false) { const x0 = b.x, z0 = b.z, a = Math.atan2(b.vx, b.vz); const ln = K.decal(D.P.lineTex(), x0 + Math.sin(a) * 6.5, z0 + Math.cos(a) * 6.5, { w: 0.22, h: 13, rot: a, c: 0x5020a0, e: 0xe8d0ff, a: 0.9, ov: 0.25, y: 0.8 }); K.put(ln, 0.4, (k) => { K.alpha(ln, 0.9 * (1 - k)); ln.scale.x = 0.22 * (1 - k * 0.6); }); } },
    end() { },
    hit(e) { const K = D.K; if (!throttle(e, '_psI', 0.3)) return; F.icon(e, poisonTex(3), { dur: 3, c: 0x305010, e: 0xc8ff80, w: 0.5 }); K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xc090ff, size: 0.9, size1: 0.2, life: 0.1 }); },
    shock(x, z, r) { starDust(x, z, r, 0x60a040); }
  };

  /* ═════════ 烈日王座‧太陽歸位(大招):行星環朝日輪拜下,太陽王座短短降下;全場火傷在每隻怪腳下亮起;之後留腳下低矮的日海 ═════════ */
  S.aSunThrone = {
    cast(G) {
      const K = D.K, sun = K.board(D.P.sunTex(), { w: 4.4, h: 4.4, c: 0xff6010, e: 0xfff0a0, ov: 0.3 }), core = K.mesh(sphere(24), K.glow({ c: 0xffa020, e: 0xfffbe0, a: 1, ov: 0.3, core: 1 }), { s: 0.9 });
      const pl = [0xb8a888, 0xffd090, 0x80b0ff, 0xd86040, 0xd8a070, 0xe0c890].map((c, i) => K.mesh(sphere(12), K.solid({ c, e: 0xffffff, rim: 1.2, glow: 0.3 }), { s: 0.16 + (i % 3) * 0.05 }));
      K.put(sun, 1.1, (k, dt, it, o, t) => { const y = 4.5 - 1.5 * K.ease.out(K.clamp(t / 0.35, 0, 1)); sun.position.set(G.p.x, y, G.p.z - 0.5); core.position.copy(sun.position); K.face(sun); sun.rotateZ(t); K.alpha(sun, 1 - K.seg(k, 0.6, 1)); K.alpha(core, 1 - K.seg(k, 0.6, 1));
        pl.forEach((p, i) => { const a = i / pl.length * TAU + t * 2, r = 2.4 - K.seg(k, 0.2, 0.6) * 0.8; p.position.set(sun.position.x + Math.sin(a) * r, sun.position.y - 0.3 - K.seg(k, 0.2, 0.6) * 0.5, sun.position.z + Math.cos(a) * r * 0.5); K.alpha(p, 1 - K.seg(k, 0.6, 1)); }); });
      K.put(core, 1.1, () => { }); pl.forEach(p => K.put(p, 1.1, () => { }));
    },
    shock(x, z, r) { F.ring(x, z, Math.min(r, 9), { r0: 1, c: 0xff8020, e: 0xfff0c0, life: 0.6, a: 0.5 }); D.K.shake(0.3); },
    hit(e) { if (!throttle(e, '_stH', 0.9)) return; const K = D.K, b = K.decal(K.soft(), e.x, e.z, { r: (e.r || 0.5) + 0.6, c: 0x803000, e: 0xffd080, a: 0.9, ov: 0.35 }); K.put(b, 0.6, (k) => K.alpha(b, 0.9 * (1 - k))); for (let i = 0; i < K.n(6); i++) K.p({ x: e.x + (Math.random() - 0.5) * 0.5, y: 0.2, z: e.z + (Math.random() - 0.5) * 0.5, vx: 0, vy: 4 + Math.random() * 3, vz: 0, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, size: 0.6, size1: 0.1, life: 0.4, rot: 0 }); },
    zone(z) {
      const K = D.K, d = K.decal(D.P.sunTex(), z.x, z.z, { r: z.r, c: 0x6a2000, e: 0xffc060, a: 0, ov: 0.3 });
      K.put(d, (z.max || 5) + 0.4, (k, dt, it, o, t) => { const live = zoneAlive(z); d.position.set(z.x, 0.06, z.z); d.rotation.y = t * 0.5; K.alpha(d, live ? 0.45 * Math.min(1, t * 2) * (0.85 + (z._sp || 0) * 0.3) : Math.max(0, d.material.uniforms.uA.value - dt)); z._sp = Math.max(0, (z._sp || 0) - dt * 3); if (!live && d.material.uniforms.uA.value <= 0) it.dead = true;
        if (live && Math.random() < dt * 14) { const a = Math.random() * TAU, dd = Math.sqrt(Math.random()) * z.r; K.p({ x: z.x + Math.sin(a) * dd, y: 0.15, z: z.z + Math.cos(a) * dd, vx: 0, vy: 0.9, vz: 0, cell: 'flame', color: 0xffe8b0, color1: 0xff6010, size: 0.4, size1: 0.05, life: 0.35, rot: 0 }); } });
    },
    tick(z) { z._sp = 1; },
    puff() { }
  };

  /* ═════════ 滿月潮汐‧月神降臨(大招):滿月從遠處的海平線升起,全場鋪開潮紋;月刃照十次真的跳擊繞場;治癒是落在主角身上的月露 ═════════ */
  const moonTex = () => D.K.tex('aMoon', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); const gr = g.createRadialGradient(W / 2, W / 2, W * 0.1, W / 2, W / 2, W * 0.44); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.92, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(W / 2, W / 2, W * 0.44, 0, TAU); g.fill(); g.fillStyle = 'rgba(0,200,0,1)'; [[0.38, 0.38, 0.08], [0.6, 0.55, 0.11], [0.45, 0.66, 0.05], [0.66, 0.32, 0.04]].forEach(([x, y, r]) => { g.beginPath(); g.arc(W * x, W * y, W * r, 0, TAU); g.fill(); }); });
  S.aMoonTide = {
    cast(G) { const K = D.K, m = K.board(moonTex(), { w: 3.4, h: 3.4, c: 0x6a74a0, e: 0xffffff, ov: 0.3 });
      K.put(m, 2.0, (k, dt, it, o, t) => { m.position.set(G.p.x, 1 + 2.6 * K.ease.out(K.clamp(t / 0.6, 0, 1)), G.p.z - 6); K.face(m); K.alpha(m, 0.85 * K.clamp(t / 0.3, 0, 1) * (1 - K.seg(k, 0.75, 1))); }); },
    shock(x, z, r) { const K = D.K; [0, 0.25, 0.5].forEach(t => K.later(t, () => F.ring(x, z, Math.min(r, 10), { r0: 0.8, c: 0x304a90, e: 0xd8e4ff, life: 0.9, a: 0.35 }))); K.later(0.3, () => wetRipples(enemiesIn(x, z, r), 5, { c: 0x304a90, e: 0xd8e4ff, a: 0.45 })); },
    zap(x1, y1, z1, x2, y2, z2) { moonBlade(x1, z1, x2, z2, { s: 1.1 }); },
    puff() { const K = D.K, G = K.G(); for (let i = 0; i < K.n(10); i++) K.later(i * 0.05, () => K.p({ x: G.p.x + (Math.random() - 0.5) * 1.2, y: 2.4, z: G.p.z + (Math.random() - 0.5) * 1.2, vx: 0, vy: -3, vz: 0, cell: 'drop', color: 0xe8f0ff, color1: 0x90ffc0, size: 0.22, size1: 0.08, life: 0.6, blend: 1 })); },
    hit(e) { const K = D.K; K.later(0.12, () => K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xd8dcff, size: 1, size1: 0.2, life: 0.1 })); }
  };

  /* ═════════ 九星連珠‧黃道天罰(大招):九顆行星排成一條黃道長軸,方向就是真的判定;每 0.5 秒長軸上亮起一道刻痕 ═════════ */
  const zodTex = () => D.K.tex('aZod', 128, 512, (g, W, H) => { H = 512; g.clearRect(0, 0, W, H); const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(0,255,0,0)'); gr.addColorStop(0.35, 'rgba(0,255,0,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(0.65, 'rgba(0,255,0,1)'); gr.addColorStop(1, 'rgba(0,255,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,1)'; for (let i = 1; i < 12; i++) g.fillRect(W * 0.15, i / 12 * H, W * 0.7, 3); });
  S.aNine = {
    lineMark(x, z, a, len, w, color, dur) {
      const K = D.K, G = K.G(), beam = K.decal(zodTex(), x, z, { w, h: len, rot: a, c: 0x8a6010, e: 0xfff4c0, a: 0, ov: 0.25, y: 0.3, scroll: 1.5 });
      const cols = [0xb8a888, 0xffd090, 0x80b0ff, 0xd86040, 0xd8a070, 0xe0c890, 0x90e0f0, 0x4070e0, 0x9050d0];
      const pl = cols.map((c, i) => K.mesh(sphere(12), K.solid({ c, e: 0xffffff, rim: 1.3, glow: 0.4 }), { s: 0.2 + (i === 4 ? 0.12 : 0) }));
      const st = D.state('aNine'); st.tk = 0; st.x = x; st.z = z;
      K.put(beam, dur + 0.3, (k, dt, it, o, t) => { const c = K.at(x, z, a, len / 2);   /* 3.68.0:九星光帶固定在放招的地方,跟傷害判定一樣 */ beam.position.set(c.x, 0.3, c.z); const f = K.clamp(t / 0.25, 0, 1) * (1 - K.seg(t, dur - 0.1, dur + 0.3)); K.alpha(beam, f * (0.75 + st.tk * 0.25)); beam.scale.x = w * (0.6 + 0.4 * f + st.tk * 0.3); st.tk = Math.max(0, st.tk - dt * 4);
        pl.forEach((p, i) => { const q = K.at(x, z, a, 1 + i / 8 * (len - 1.5)); p.position.set(q.x, 1.4 + Math.sin(t * 3 + i) * 0.08, q.z); p.scale.setScalar((0.2 + (i === 4 ? 0.12 : 0)) * f); }); });
      pl.forEach(p => K.put(p, dur + 0.3, () => { }));
    },
    tick() { const K = D.K, G = K.G(), st = D.state('aNine'); st.tk = 1; const a = G.p.face; for (let i = 0; i < 12; i++) { const q = K.at(st.x != null ? st.x : G.p.x, st.z != null ? st.z : G.p.z, (st.a != null ? st.a : a), 1 + i); K.p({ x: q.x, y: 0.35, z: q.z, cell: 'flare', color: 0xffe8a0, size: 0.6, size1: 0.1, life: 0.15 }); } },
    cast(G, ctx) { D.state('aNine').a = aimOf(G, ctx); },
    zone() { },
    hit(e) { if (!throttle(e, '_n9', 0.4)) return; const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xfff0b0, size: 1.1, size1: 0.2, life: 0.12 }); K.spray(e.x, K.eh(e), e.z, { n: 4, cell: 'twinkle', color: 0xffffff, color1: 0xffc040, speed: 3, size: 0.25, size1: 0.03, life: 0.3 }); }
  };

});
