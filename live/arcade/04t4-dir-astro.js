/* ============================================
   秘儀地城 · 導演層:西洋占星(04t4)
   ────────────────────────────────────────────
   材質語言:準確的星座連線、刻紋行星、流線光軌;動作:追蹤、星軌、熱度收放、引力。
   同一個 fx(aFire / aWater / aAir / aEarth)的不同星座各有自己的主體,不只是同一個元素色。
============================================ */
(() => {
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
})();
