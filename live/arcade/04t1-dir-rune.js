/* ============================================
   秘儀地城 · 導演層:盧恩符文(04t1)
   ────────────────────────────────────────────
   材質語言:凹刻符石、鍛造青銅、北地木紋;動作:重斬、根脈、符文鑄造。
   每一招都用自己那個符文的刻痕(P.RUNES),不用同一個圓陣代表所有符文。
============================================ */
(() => {
  if (typeof ArcDirector === 'undefined') return;
  const D = ArcDirector, S = D.S;
  const TAU = Math.PI * 2;
  const aimOf = (G, ctx) => (ctx && ctx.aim != null ? ctx.aim : G.p.face);

  /* ═════════ 諸神黃昏‧曜日斬(大招・標竿) ═════════
     出手:戰神巨劍由符文鑄出、立在身後,0.4 秒蓄力時刃上曜日火紋往上流;
     劈下(引擎的 slash 事件,位置、方向、長度照判定):整把劍往前砸到地上,
     沿著斬線留一道灼熱直裂、遠端一圈短日冕,火星只沿著斬痕。 */
  S.ragnarok = {
    mark() { },
    cast(G, ctx) {
      const K = D.K, P = D.P, st = D.state('ragnarok');
      const h = K.hero(), a = aimOf(G, ctx);
      const piv = K.group();
      piv.position.set(h.x, 1.05, h.z);
      piv.rotation.order = 'YXZ';
      piv.rotation.set(-1.0, a, 0);
      const sw = P.sword({ L: 5.6, W: 0.7, rune: 'tiwaz', e: 0xff6a18, c: 0x5c6070, key: 'ragna' });
      sw.g.position.y = 0.55;
      piv.add(sw.g);
      Object.assign(st, { piv, sw, a, sx: h.x, sz: h.z, sw0: null, hit: false });
      K.U(sw.g, 'uDis', 1);
      /* 斬線預告:判定那一條(長 5.5、寬 2.3 的前方)淡淡亮起,越接近劈下越亮 */
      const tel = K.decal(P.crackTex(3), h.x + Math.sin(a) * 3, h.z + Math.cos(a) * 3, { w: 1.1, h: 5.4, rot: a, c: 0x601000, e: 0xffa040, a: 0, ov: 0.35 });
      K.put(tel, 0.45, (k) => { K.alpha(tel, 0.15 + 0.5 * k * k); });
      st.tel = tel;
      K.put(piv, 1.7, (k, dt, it, obj, t) => {
        const c = K.clamp(t / 0.4, 0, 1);
        if (!st.sw0) {
          /* 預備:鑄出(溶解進場)→ 往上升、往後拉;刃上的火紋越流越快 */
          K.U(sw.g, 'uDis', Math.max(0, 1 - t / 0.2));
          sw.g.position.y = 0.55 - (1 - K.ease.out(K.clamp(t / 0.25, 0, 1))) * 1.6;
          piv.rotation.x = -1.0 - 0.18 * K.ease.out(c);
          sw.mats[0].uniforms.uStripe.value = 0.3 + c * 0.7;
          K.U(sw.g, 'uGlow', c * 0.15);
          if (Math.random() < 0.7) {
            const tipY = 1.05 + 5 * Math.cos(piv.rotation.x), ang = Math.random() * TAU, rr = 1.6 + Math.random();
            K.p({ x: h.x + Math.sin(ang) * rr, y: 0.3 + Math.random() * 1.2, z: h.z + Math.cos(ang) * rr,
              vx: -Math.sin(ang) * rr * 2.2, vy: (tipY * 0.5) * (0.6 + Math.random() * 0.6), vz: -Math.cos(ang) * rr * 2.2,
              cell: 'flame', color: 0xffe0a0, color1: 0xff5010, size: 0.35, size1: 0.05, life: 0.4, rot: 0 });
          }
          if (t > 0.3 && !st.sw0) st.sw0 = t;    // 0.3 秒就開始往下揮,剛好在判定那一刻砸到地上
        } else {
          /* 劈下:0.12 秒從後仰揮到幾乎貼地(刃尖碰到斬線遠端) */
          const s = K.clamp((t - st.sw0) / 0.12, 0, 1), e = K.ease.in(s);
          const x0 = -1.18, x1 = Math.PI / 2 + Math.asin(Math.min(0.95, 1.05 / 5.6));
          piv.rotation.x = x0 + (x1 - x0) * e;
          sw.mats[0].uniforms.uStripe.value = 1.1;
          K.U(sw.g, 'uGlow', 0.15 + e * 0.35);
          if (s >= 1 && !st.landed) S.ragnarok.land(G);
          /* 收尾:劍身化成餘燼 */
          if (st.landed) {
            const f = K.clamp((t - st.landed) / 0.55, 0, 1);
            K.U(sw.g, 'uDis', K.ease.in(f));
            K.U(sw.g, 'uGlow', 0.5 * (1 - f));
            if (Math.random() < 0.6 * (1 - f)) {
              const d = Math.random() * 5;
              const q = K.at(st.sx, st.sz, st.a, d);
              K.p({ x: q.x, y: 0.3 + Math.random() * 0.4, z: q.z, vx: 0, vy: 1.2 + Math.random(), vz: 0, cell: 'spark', color: 0xffd080, color1: 0xff4010, size: 0.18, size1: 0.02, life: 0.6, grav: -1 });
            }
          }
        }
      });
      /* 揮劍的弧光(在劍的揮動平面上) */
      K.later(0.3, () => {
        const fan = K.mesh(P.fanGeo(1.2, 5.6, -0.6, 1.5), K.flat(P.fanTex(), { c: 0xff5010, e: 0xffe8b0, a: 0, ov: 0.25 }), { ro: 9 });
        fan.rotation.order = 'YXZ';
        const g = K.group(); g.position.copy(piv.position); g.rotation.set(0, st.a, 0); g.add(fan);
        fan.geometry.userData.shared = false;
        K.put(g, 0.38, (k) => { K.alpha(fan, k < 0.32 ? K.seg(k, 0, 0.32) : 1 - K.seg(k, 0.32, 1)); });
      });
    },
    /* 劍真的砸到地:灼熱直裂 + 遠端日冕 + 沿斬痕的火星 */
    land(G) {
      const K = D.K, P = D.P, st = D.state('ragnarok');
      if (st.landed) return;
      st.landed = G.time - (st.t0 || G.time);
      const a = st.a, L = 5.4, cx = st.sx + Math.sin(a) * (0.5 + L / 2), cz = st.sz + Math.cos(a) * (0.5 + L / 2);
      const crack = K.decal(P.crackTex(11), cx, cz, { w: 1.7, h: L + 0.6, rot: a, c: 0xb02000, e: 0xffe890, a: 1, ov: 0.5, scroll: 1.5 });
      K.put(crack, 1.9, (k) => {
        const cool = K.seg(k, 0.3, 1);
        crack.material.uniforms.uE.value.setHex(K.mix(0xffe070, 0x5a1000, cool));
        crack.material.uniforms.uC.value.setHex(K.mix(0xa01800, 0x140804, cool));
        K.alpha(crack, 1 - K.seg(k, 0.65, 1));
      });
      /* 劈下那一瞬:斬線上一道白熱光刃,0.25 秒退成裂縫 */
      const hot = K.decal(P.lineTex(), cx, cz, { w: 0.9, h: L + 0.8, rot: a, c: 0xff7020, e: 0xfff6d0, a: 1, ov: 0.2, y: 0.12 });
      K.put(hot, 0.3, (k) => { hot.scale.x = 0.9 * (1 + k * 1.5); K.alpha(hot, 1 - K.ease.out(k)); });
      const far = K.at(st.sx, st.sz, a, L + 0.3);
      const sun = K.decal(P.sunTex(), far.x, far.z, { r: 1, rot: a, c: 0xff6010, e: 0xfff0a0, a: 1, ov: 0.35, y: 0.1 });
      K.put(sun, 0.55, (k) => { const s = 0.6 + 2.2 * K.ease.out(k); sun.scale.set(s * 2, 1, s * 2); K.alpha(sun, 1 - k); sun.rotation.y = a + k * 0.6; });
      for (let i = 0; i < K.n(26); i++) {
        const d = 0.6 + Math.random() * L, q = K.at(st.sx, st.sz, a, d, (Math.random() - 0.5) * 0.5), side = Math.random() < 0.5 ? -1 : 1;
        K.p({ x: q.x, y: 0.15, z: q.z, vx: Math.cos(a) * side * (1.5 + Math.random() * 2), vy: 2 + Math.random() * 3.5, vz: -Math.sin(a) * side * (1.5 + Math.random() * 2),
          cell: 'spark', stretch: true, color: 0xfff0c0, color1: 0xff5010, size: 0.3, size1: 0.04, life: 0.5, grav: -9, drag: 1 });
      }
      for (let i = 0; i < K.n(7); i++) {
        const q = K.at(st.sx, st.sz, a, 1 + Math.random() * L);
        K.p({ x: q.x, y: 0.2, z: q.z, vx: 0, vy: 0.6, vz: 0, cell: 'smoke', color: 0x3a2a24, size: 1.1, size1: 2.2, life: 1.1, alpha: 0.45, blend: 1, fadeIn: 0.15 });
      }
      K.p({ x: far.x, y: 0.6, z: far.z, cell: 'glow', color: 0xff8030, size: 3.4, size1: 4.6, life: 0.22, alpha: 0.7 });
      K.light(far.x, far.z, 0xff7020, 2.2, 0.35);
      K.shake(0.38); K.stop(0.07);
    },
    slash(o) {
      /* 判定那一刻:劍還沒砸到就直接補完(時間永遠以判定為準) */
      const st = D.state('ragnarok');
      if (o && o.ang != null) st.a = o.ang;
      if (!st.sw0 && st.piv) st.sw0 = (D.K.G().time - (st.t0 || 0)) - 0.11;
    },
    shock(x, z, r) { S.ragnarok.brk(x, z, r); },
    /* 擊破時:那一隻身上的刃光斷成兩截(只在引擎真的報擊破時) */
    brk(x, z) {
      const K = D.K, st = D.state('ragnarok');
      const a = st.a || 0;
      for (const sd of [-1, 1]) K.p({ x: x + Math.cos(a) * sd * 0.2, y: 1, z: z - Math.sin(a) * sd * 0.2, vx: Math.cos(a) * sd * 3, vy: 1.5, vz: -Math.sin(a) * sd * 3, cell: 'shard', color: 0xffe0b0, color1: 0xff6020, size: 0.5, size1: 0.2, life: 0.45, spin: 9, grav: -8, blend: 1 });
    },
    hit(e, info) {
      const K = D.K, st = D.state('ragnarok');
      if (!st.landed) S.ragnarok.land(K.G());
      const a = st.a || 0, y = K.eh(e);
      if (info && info.amt > 50) {
        K.p({ x: e.x, y, z: e.z, cell: 'flare', color: 0xffc070, size: 0.9, size1: 0.2, life: 0.14, rot: a });
        K.spray(e.x, y, e.z, { n: 6, a: a, spread: 1.2, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xff6010, speed: 7, size: 0.35, size1: 0.05, life: 0.3, grav: -6, drag: 2 });
      }
    },
    spike() { return false; }, puff() { }, zap() { }
  };
})();
