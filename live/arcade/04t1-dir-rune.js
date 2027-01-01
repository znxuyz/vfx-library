/* ============================================
   秘儀地城 · 導演層:盧恩符文(04t1)
   ────────────────────────────────────────────
   材質語言:凹刻符石、鍛造青銅、北地木紋;動作:重斬、根脈、符文鑄造。
   每一招都用自己那個符文的刻痕(P.RUNES),不用同一個圓陣代表所有符文。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined') return;
  const D = ArcDirector, S = D.S, F = D.F;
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
  /* ═════════════════ 0.74:盧恩其餘 39 招 ═════════════════
     共同語言:每一招都用自己那個符文的刻痕(畫布線條,不靠字型);石、青銅、樺木、冰。
     每一招的主體形狀各不相同(金幣、麥穗符記、界碑、冰雹、棱鏡、枯枝、巨臂、命運杯、公牛、火炬…)。 */
  const T3 = () => THREE;
  const hx = (c) => '#' + ('000000' + c.toString(16)).slice(-6);
  /* 符文貼圖:r = 亮芯、a = 形;ring 外圈、extra(g,W) 加畫 */
  const runeTex = (name, o) => {
    o = o || {};
    return D.K.tex('rt:' + name + ':' + (o.key || ''), 256, 256, (g, W) => {
      const segs = D.P.RUNES[name] || D.P.RUNES.isa, pad = W * (o.pad || 0.24), S2 = W - pad * 2;
      const path = () => { g.beginPath(); segs.forEach(([x1, y1, x2, y2]) => { g.moveTo(pad + x1 * S2, W - pad - y1 * S2); g.lineTo(pad + x2 * S2, W - pad - y2 * S2); }); };
      g.lineCap = 'round'; g.lineJoin = 'round';
      const bw = o.bold || 1; g.strokeStyle = 'rgba(40,200,0,0.45)'; g.lineWidth = W * 0.1 * bw; path(); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = W * 0.045 * bw; path(); g.stroke();
      if (o.ring) { g.strokeStyle = 'rgba(160,255,0,0.85)'; g.lineWidth = W * 0.025 * (o.bold || 1); g.beginPath(); g.arc(W / 2, W / 2, W * 0.45, 0, TAU); g.stroke(); }
      if (o.extra) o.extra(g, W);
    });
  };
  const canvasTex = (name, w, h, fn) => D.K.tex(name, w, h, fn);
  /* 腳印、牛蹄、馬影、笑弧、頭頂圖記 */
  const footTex = () => canvasTex('foot', 128, 128, (g, W) => {
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath(); g.ellipse(W * 0.5, W * 0.62, W * 0.16, W * 0.26, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(W * 0.5, W * 0.24, W * 0.12, W * 0.1, 0, 0, TAU); g.fill();
  });
  const hoofTex = () => canvasTex('hoof', 128, 128, (g, W) => {
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = W * 0.1; g.lineCap = 'round';
    g.beginPath(); g.arc(W / 2, W * 0.55, W * 0.3, Math.PI * 1.1, Math.PI * 1.9 + Math.PI, false); g.stroke();
  });
  const horseTex = () => canvasTex('horse', 512, 256, (g, W, H) => {
    /* 奔馬側影(原創簡筆):前腿前伸、後腿後蹬、鬃毛飄起 */
    g.fillStyle = 'rgba(255,255,255,0.95)'; g.strokeStyle = 'rgba(255,255,255,1)'; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(130, 120); g.quadraticCurveTo(200, 84, 300, 96); g.quadraticCurveTo(350, 80, 372, 50); g.lineTo(410, 36); g.lineTo(440, 52);
    g.lineTo(424, 70); g.quadraticCurveTo(396, 92, 380, 126); g.quadraticCurveTo(330, 160, 250, 154); g.quadraticCurveTo(170, 160, 130, 120); g.fill();
    g.lineWidth = 16;
    [[360, 140, 430, 170, 470, 160], [330, 150, 360, 200, 330, 236], [170, 150, 120, 190, 70, 200], [150, 140, 150, 200, 120, 236]].forEach(([a, b, c, d, e, f]) => { g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f); g.stroke(); });
    g.lineWidth = 10; g.strokeStyle = 'rgba(120,255,0,0.8)';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(330 + i * 9, 84 - i * 4); g.quadraticCurveTo(300 + i * 6, 50 - i * 3, 270 + i * 4, 44 - i * 2); g.stroke(); }
    g.beginPath(); g.moveTo(132, 118); g.quadraticCurveTo(80, 110, 40, 150); g.stroke();
  });
  const iconTex = (kind) => canvasTex('ic:' + kind, 128, 128, (g, W) => {
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,1)'; g.fillStyle = 'rgba(255,255,255,1)'; g.lineWidth = W * 0.07;
    if (kind === 'daze') { g.beginPath(); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU * 2.2, r = W * (0.05 + i / 60 * 0.34); g.lineTo(W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r); } g.stroke();
      g.fillStyle = 'rgba(80,255,0,1)'; [[0.2, 0.2], [0.82, 0.3]].forEach(([x, y]) => { g.beginPath(); g.arc(W * x, W * y, W * 0.07, 0, TAU); g.fill(); }); }
    if (kind === 'eclipse') { g.beginPath(); g.arc(W / 2, W / 2, W * 0.36, 0, TAU); g.stroke(); g.fillStyle = 'rgba(0,120,0,1)'; g.beginPath(); g.arc(W * 0.56, W * 0.46, W * 0.3, 0, TAU); g.fill(); }
    if (kind === 'weak') { g.beginPath(); g.moveTo(W * 0.3, W * 0.85); g.lineTo(W * 0.5, W * 0.5); g.moveTo(W * 0.56, W * 0.42); g.lineTo(W * 0.78, W * 0.14); g.moveTo(W * 0.22, W * 0.62); g.lineTo(W * 0.48, W * 0.78); g.stroke(); }
    if (kind === 'vuln') { g.beginPath(); g.moveTo(W * 0.5, W * 0.1); g.lineTo(W * 0.86, W * 0.24); g.lineTo(W * 0.8, W * 0.62); g.lineTo(W * 0.5, W * 0.9); g.lineTo(W * 0.2, W * 0.62); g.lineTo(W * 0.14, W * 0.24); g.closePath(); g.stroke();
      g.strokeStyle = 'rgba(80,255,0,1)'; g.beginPath(); g.moveTo(W * 0.52, W * 0.16); g.lineTo(W * 0.42, W * 0.44); g.lineTo(W * 0.58, W * 0.56); g.lineTo(W * 0.46, W * 0.84); g.stroke(); }
    if (kind === 'heart') { g.beginPath(); g.moveTo(W / 2, W * 0.82); g.bezierCurveTo(W * 0.05, W * 0.5, W * 0.25, W * 0.1, W / 2, W * 0.34); g.bezierCurveTo(W * 0.75, W * 0.1, W * 0.95, W * 0.5, W / 2, W * 0.82); g.fill(); }
  });
  const smileTex = () => canvasTex('smile', 512, 128, (g, W, H) => {
    g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(20, 30); g.quadraticCurveTo(W / 2, 150, W - 20, 30); g.stroke();
    g.fillStyle = 'rgba(120,255,0,1)';
    for (let i = 0; i < 5; i++) { const x = 70 + i * 92, y = 60 + Math.sin(i * 1.3) * 18; g.beginPath(); g.ellipse(x, y, 11, 8, -0.4, 0, TAU); g.fill(); g.fillRect(x + 8, y - 34, 4, 34); }
  });
  const coinGeo = () => D.K.geo('coinR', () => { const g = new (T3().CylinderGeometry)(0.42, 0.42, 0.1, 28); g.rotateZ(Math.PI / 2); return g; });
  const featherGeo = () => D.K.geo('feather', () => D.K.extrude(D.K.smooth([[0, 0], [0.07, 0.25], [0.06, 0.6], [0, 0.85], [-0.05, 0.55], [-0.06, 0.22]], 4), 0.01, 0));
  const stoneMat = (e, o) => D.K.solid(Object.assign({ c: 0x9a948a, e: e || 0xffc860, h: 0xffffff, rim: 0.6, ns: 3.5 }, o || {}));
  /* 一顆在地上有範圍的平面符記(慢慢呼吸) */
  const sigil = (map, x, z, r, o) => D.K.decal(map, x, z, Object.assign({ r, c: 0x302010, e: 0xffd070, a: 0.6, ov: 0.45 }, o || {}));
  const zoneAlive = (z) => z && z.life > 0 && D.K.G().zones.indexOf(z) >= 0;
  /* 一隻在 (x,z) 附近的怪 */
  const enemyAt = (x, z, r) => { const G = D.K.G(); let best = null, bd = r || 1.2; (G.enemies || []).forEach(e => { const d = Math.hypot(e.x - x, e.z - z); if (d < bd) { bd = d; best = e; } }); return best; };

  /* ═════════ ᚠ 財富:刻著 Fehu 的厚金幣,轉著飛;打中碎成金屑、折射向下一隻真的目標 ═════════ */
  S.fehu = {
    cast(G, ctx) {
      const K = D.K, h = K.hero(), a = aimOf(G, ctx), p = K.at(h.x, h.z, a, 0.7);
      for (let i = 0; i < K.n(8); i++) { const r = 0.9, b = i / 8 * TAU; K.p({ x: p.x + Math.sin(b) * r, y: 0.9, z: p.z + Math.cos(b) * r, vx: -Math.sin(b) * r * 5, vy: 0, vz: -Math.cos(b) * r * 5, cell: 'twinkle', color: 0xfff0b0, color1: 0xffa020, size: 0.28, size1: 0.05, life: 0.2 }); }
      K.flash(p.x, 0.9, p.z, 0xffd060, 1.1, 0.14);
    },
    bullet(b) {
      const K = D.K, P = D.P, g = K.group(), spin = K.group();
      const gold = K.solid({ c: 0xd8a030, e: 0xffe080, h: 0xfff6d0, metal: 1, rim: 0.7, glow: 0.12 });
      spin.add(K.mesh(coinGeo(), gold));
      for (const sd of [-1, 1]) { const r = K.mesh(P.runeGeo('fehu', 0.13, 0.05), K.solid({ c: 0x7a4a10, e: 0xfff0a0, glow: 0.5, metal: 0.8 }), { s: 0.48 }); r.position.x = sd * 0.06; r.rotation.y = sd * Math.PI / 2; spin.add(r); }
      g.add(spin); g.userData.spin = spin;
      const s = b.hop ? 0.78 : 1; g.scale.setScalar(s);
      b._body = g; b.mesh.add(g);
      if (b.hop) {
        /* 折射:從上一隻怪身上折一道金色細光到下一隻的方向 */
        const L = 2.2, d = K.decal(P.lineTex(), b.x + Math.sin(b.ang) * L / 2, b.z + Math.cos(b.ang) * L / 2, { w: 0.25, h: L, rot: b.ang, c: 0xffa020, e: 0xfff8d0, a: 1, ov: 0.2, y: 0.7 });
        K.put(d, 0.22, (k) => K.alpha(d, 1 - k));
      }
    },
    trail(b, dt) {
      const K = D.K, g = b._body; if (!g) return;
      g.userData.spin.rotation.y += dt * 16;
      if (Math.random() < dt * 14) K.p({ x: b.x, y: 0.75, z: b.z, vx: 0, vy: 0.3, vz: 0, cell: 'twinkle', color: 0xfff6c0, color1: 0xffb030, size: 0.22, size1: 0.02, life: 0.3 });
    },
    hit(e) {
      const K = D.K, y = K.eh(e);
      K.spray(e.x, y, e.z, { n: 7, cell: 'shard', color: 0xfff0a0, color1: 0xc08020, speed: 4.5, size: 0.2, size1: 0.06, life: 0.4, grav: -12, spin: 12, blend: 1 });
      K.p({ x: e.x, y, z: e.z, cell: 'flare', color: 0xffe090, size: 0.9, size1: 0.2, life: 0.12 });
    },
    end(b) { const K = D.K; K.spray(b.x, 0.75, b.z, { n: 5, cell: 'twinkle', color: 0xfff0b0, color1: 0xc08020, speed: 2, size: 0.2, size1: 0.02, life: 0.35, up: 0.2 }); },
    shock() { }, puff() { }
  };

  /* ═════════ ᛃ 收穫:麥穗雙弧符記先埋進土;有怪踩到才長出荊棘、每跳毒刺一抽,最後枯萎收回 ═════════ */
  const jeraTex = () => runeTex('jera', { key: 'wheat', pad: 0.2, extra: (g, W) => {
    g.strokeStyle = 'rgba(90,255,0,0.7)'; g.lineWidth = W * 0.02;
    for (let i = 0; i < 2; i++) { g.beginPath(); g.arc(W / 2, W / 2, W * (0.4 + i * 0.05), (i ? 0.2 : 3.3), (i ? 2.9 : 6.0)); g.stroke(); }
    g.fillStyle = 'rgba(200,255,0,0.9)';
    for (let i = 0; i < 9; i++) { const a = 0.4 + i * 0.28, r = W * 0.42; g.beginPath(); g.ellipse(W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r, W * 0.018, W * 0.04, a, 0, TAU); g.fill(); }
  } });
  const vineGeo = (v) => D.K.geo('vine:' + v, () => {
    const T = T3(), K = D.K, pts = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(new T.Vector3(Math.sin(t * 3 + v) * 0.18, t * 1.25, t * 0.55 + Math.cos(t * 4 + v) * 0.1)); }
    const parts = [K.taper(pts, 0.085, 0.01, 18, 5)];
    for (let i = 1; i < 6; i++) { const c = new T.ConeGeometry(0.035, 0.18, 4); c.rotateZ((i % 2 ? 1 : -1) * 1.1); c.translate(pts[i].x + (i % 2 ? 0.06 : -0.06), pts[i].y, pts[i].z); parts.push(c); }
    return K.merge(parts);
  });
  S.jera = {
    zone(z) {
      const K = D.K, st = D.state('jera');
      if (z.cast === 'trap') {
        const sg = sigil(jeraTex(), z.x, z.z, z.r, { c: 0x203010, e: 0xd8ff80, a: 0.0, ov: 0.5 });
        z.onTrigger = () => { z._trig = 1; };
        K.put(sg, (z.max || 6) + 0.5, (k, dt, it, o, t) => {
          if (z._trig && it._f == null) { it._f = t; K.flash(z.x, 0.3, z.z, 0xd8ff80, 2, 0.15); }
          if (it._f != null) { const f = (t - it._f) / 0.25; sg.scale.setScalar(z.r * 2 * (1 + f * 0.5)); sg.scale.y = 1; K.alpha(sg, 1 - f); if (f >= 1) it.dead = true; return; }
          if (!zoneAlive(z)) { K.alpha(sg, Math.max(0, (sg.material.uniforms.uA.value) - dt * 3)); if (sg.material.uniforms.uA.value <= 0) it.dead = true; return; }
          K.alpha(sg, Math.min(1, t / 0.3) * (0.35 + 0.15 * Math.sin(t * 3)));
          sg.rotation.y = t * 0.15;
        });
        return;
      }
      /* 荊棘床(踩中後才有) */
      const g = K.group(); g.position.set(z.x, 0, z.z);
      const mat = K.solid({ c: 0x34502a, e: 0xc0ff70, h: 0xe0ffc0, rim: 0.6, ns: 5 });
      const vines = [];
      const n = K.n(9);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + Math.random() * 0.4, d = 0.3 + Math.random() * z.r * 0.7;
        const m = K.mesh(vineGeo(i % 4), mat, { x: Math.sin(a) * d, z: Math.cos(a) * d });
        m.rotation.y = a + Math.PI; m.userData.s = 0.8 + Math.random() * 0.5; m.scale.setScalar(0.01); g.add(m); vines.push(m);
      }
      const bed = K.decal(D.P.crackTex(5), 0, 0, { r: z.r, c: 0x1a2810, e: 0x80c050, a: 0.6, ov: 0.6 }); g.add(bed);
      z._jp = 0;
      K.put(g, (z.max || 3) + 0.6, (k, dt, it, o, t) => {
        const live = zoneAlive(z); if (!live && it._end == null) it._end = t;
        z._jp = Math.max(0, z._jp - dt * 4);
        const grow = K.ease.back(K.clamp(t / 0.22, 0, 1)), wilt = it._end == null ? 0 : K.clamp((t - it._end) / 0.5, 0, 1);
        vines.forEach((m, i) => { const s = m.userData.s * grow * (1 - wilt * 0.6) * (1 + z._jp * 0.25); m.scale.set(s, s * (1 - wilt * 0.5), s); m.rotation.z = Math.sin(t * 9 + i) * 0.05 * (1 + z._jp * 4); m.position.y = -wilt * 0.6; });
        mat.uniforms.uC.value.setHex(K.mix(0x34502a, 0x5a4024, wilt));
        mat.uniforms.uGlow.value = z._jp * 0.6;
        K.alpha(bed, 0.6 * (1 - wilt));
        if (wilt >= 1) it.dead = true;
      });
    },
    tick(z) { if (z.cast === 'thornBed') { z._jp = 1; D.K.spray(z.x, 0.4, z.z, { n: 6, jit: z.r * 1.2, cell: 'shard', color: 0xd0ff90, color1: 0x406020, speed: 2, size: 0.18, size1: 0.05, life: 0.4, grav: -8, blend: 1 }); } },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e) * 0.6, e.z, { n: 4, cell: 'shard', color: 0xc8ff80, color1: 0x305020, speed: 2.5, size: 0.16, size1: 0.04, life: 0.3, grav: -6, blend: 1 }); },
    shock() { }, puff() { }
  };

  /* ═════════ ᛟ 領土:四塊刻著 Othala 的界碑立在領域邊上,之間織成迎擊屏障;到期一塊塊落回地裡 ═════════ */
  const territory = (z, o) => {
    const K = D.K, P = D.P, g = K.group(); g.position.set(z.x, 0, z.z);
    const stones = [], N = o.n;
    for (let i = 0; i < N; i++) {
      const a = o.a0 + i / N * TAU, m = K.mesh(P.spikeGeo('stele', i % 3), stoneMat(o.e, { c: o.c }), { x: Math.sin(a) * z.r, z: Math.cos(a) * z.r, s: o.s });
      m.rotation.y = a + Math.PI;
      const r = F.rune(o.rune, { e: o.e, glow: 0.3, s: 0.45 }); r.position.set(0, 1.05, 0.17); m.add(r);
      m.userData.r = r; m.scale.y = 0.01; g.add(m); stones.push(m);
    }
    const wall = K.mesh(K.geo('wallCyl', () => { const c = new (T3().CylinderGeometry)(1, 1, 1, 48, 1, true); c.translate(0, 0.5, 0); return c; }), K.glow({ c: o.wc, e: o.e, a: 0.0, ov: 0.25, core: 0.05 }), { ro: 8 });
    wall.scale.set(z.r, 0.9, z.r); g.add(wall);
    const floor = sigil(o.floor, 0, 0, z.r * 1.04, { c: o.fc, e: o.e, a: 0, ov: 0.4 }); g.add(floor);
    const life = (z.max || z.life) + 0.8;
    K.put(g, life, (k, dt, it, obj, t) => {
      const live = zoneAlive(z); if (!live && it._end == null) it._end = t;
      const left = it._end == null ? Math.max(0, z.life) : 0;
      stones.forEach((m, i) => {
        const up = K.ease.back(K.clamp((t - i * 0.07) / 0.25, 0, 1));
        const sink = it._end == null ? K.clamp((0.6 - left - (N - 1 - i) * 0.08) / 0.25, 0, 1) : 1 - K.clamp(1 - (t - it._end) / 0.3, 0, 1);
        m.scale.y = Math.max(0.01, up * (1 - sink)) * o.s; m.position.y = -sink * 0.5;
        m.userData.r.material.uniforms.uGlow.value = 0.3 + 1.2 * K.clamp(t / (z.max || 5), 0, 1);
      });
      const vis = K.clamp((t - 0.25) / 0.3, 0, 1) * (it._end == null ? K.clamp(left / 0.5, 0, 1) : 0);
      K.alpha(wall, vis * (0.55 + 0.1 * Math.sin(t * 4))); wall.material.uniforms.uT.value = t;
      K.alpha(floor, vis * 0.7); floor.rotation.y = t * (o.spin || 0.1);
      if (o.upd) o.upd(t, vis, live);
      if (it._end != null && t - it._end > 0.4) it.dead = true;
    });
  };
  const othalaFloor = () => canvasTex('othalaFloor', 512, 512, (g, W) => {
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 6; g.beginPath(); g.arc(W / 2, W / 2, W * 0.47, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(80,255,0,0.6)'; g.lineWidth = 3; g.beginPath(); g.arc(W / 2, W / 2, W * 0.42, 0, TAU); g.stroke();
    const R = D.P.RUNES.othala;
    for (let i = 0; i < 12; i++) { g.save(); g.translate(W / 2, W / 2); g.rotate(i / 12 * TAU); g.translate(0, -W * 0.445); g.scale(W * 0.05, W * 0.05);
      g.beginPath(); R.forEach(([a, b, c, d]) => { g.moveTo(a - 0.5, 0.5 - b); g.lineTo(c - 0.5, 0.5 - d); }); g.lineWidth = 0.12; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.stroke(); g.restore(); }
  });
  S.othala = { zone(z) { territory(z, { n: 4, a0: Math.PI / 4, rune: 'othala', e: 0xffd070, wc: 0xc08020, fc: 0x302010, floor: othalaFloor(), s: 1 }); }, hit() { }, shock() { } };

  /* ═════════ ᚺ 冰雹:三顆有冰晶芯的冰雹依序砸同一點,一顆比一顆大;第三顆裂冰最大、碎冰快速落下 ═════════ */
  S.hagalaz = {
    cast(G) {
      const K = D.K, P = D.P, st = D.state('hagalaz'), pt = G._hailPt || K.at(G.p.x, G.p.z, G.p.face, 4);
      st.pt = { x: pt.x, z: pt.z }; st.n = 0;
      const T0 = ArcCast.T.hagalaz, SZ = [0.8, 1.1, 1.65], R = [0.8, 1.05, 1.45];
      /* 落點:三圈預告,下一顆的那一圈最亮 */
      const tel = K.decal(K.ringTex(), pt.x, pt.z, { r: R[0], c: 0x4080c0, e: 0xd8f4ff, a: 0.5, ov: 0.3 });
      K.put(tel, T0[2] + 0.05, (k, dt, it, o, t) => { const i = t < T0[0] ? 0 : t < T0[1] ? 1 : 2; const r = R[i] * (1.3 - 0.3 * K.clamp((t - (i ? T0[i - 1] : 0)) / 0.3, 0, 1)); tel.scale.set(r * 2, 1, r * 2); K.alpha(tel, 0.35 + 0.3 * Math.sin(t * 20)); });
      T0.forEach((tt, i) => {
        const fall = 0.3, t0 = Math.max(0, tt - fall - (G.time - st.t0));
        K.later(t0, () => {
          const g = K.group(), core = K.mesh(P.hailGeo(i), K.solid({ c: 0xa8d8f8, e: 0xf4ffff, h: 0xffffff, rim: 1.5, metal: 0.8, glow: 0.15, ov: 0.9 }));
          const heart = K.mesh(K.geo('hailHeart', () => new (T3().OctahedronGeometry)(0.35, 0)), K.glow({ c: 0x60c0ff, e: 0xffffff, a: 1, ov: 0.2, core: 1 }));
          g.add(core); g.add(heart); g.scale.setScalar(SZ[i]);
          const sx = pt.x - 1.2, sz = pt.z - 0.6;
          K.put(g, fall, (k) => { const e = K.ease.in(k); g.position.set(sx + (pt.x - sx) * e, 8 * (1 - e) + 0.3, sz + (pt.z - sz) * e); g.rotation.x += 0.2; g.rotation.y += 0.13;
            if (Math.random() < 0.6) K.p({ x: g.position.x, y: g.position.y, z: g.position.z, vx: 0, vy: 0, vz: 0, cell: 'snow', color: 0xffffff, size: 0.3 * SZ[i], size1: 0.05, life: 0.25 }); });
        });
      });
    },
    shock(x, z, r) {
      const K = D.K, P = D.P, st = D.state('hagalaz'), i = Math.min(2, st.n++);
      const cr = K.decal(P.iceCrackTex(), x, z, { r: r * (0.9 + i * 0.15), rot: Math.random() * TAU, c: 0x4a90d0, e: 0xf0ffff, a: 1, ov: 0.6 });
      K.put(cr, 1.3 + i * 0.4, (k) => K.alpha(cr, 1 - K.seg(k, 0.5, 1)));
      F.ring(x, z, r * 1.1, { c: 0x80c8ff, e: 0xffffff, life: 0.3 + i * 0.08 });
      F.shards(x, 0.4, z, { n: 6 + i * 6, color: 0xf0ffff, color1: 0x70b0e8, speed: 4 + i * 2, size: 0.3 + i * 0.12, grav: -14 - i * 6 });
      K.p({ x, y: 0.4, z, vx: 0, vy: 0.5, vz: 0, cell: 'smoke', color: 0xb8d0e8, size: r * 0.9, size1: r * 1.6, life: 0.5, alpha: 0.22, blend: 1 });
      K.shake(0.08 + i * 0.1); if (i === 2) { K.stop(0.05); K.light(x, z, 0x9ad8ff, 1.6, 0.25); }
    },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'snow', color: 0xffffff, size: 0.6, size1: 0.1, life: 0.25 }); },
    puff() { }
  };

  /* ═════════ ᛁ 冰:冰晶棱鏡展開成一道尖銳的霜白射線,照真的角度掃;穿過的怪留一層冰霜薄殼 ═════════ */
  S.isa = {
    zone(z) {
      if (z.cast !== 'beam') return;
      const K = D.K, G = K.G();
      const prism = K.mesh(K.geo('prism', () => new (T3().OctahedronGeometry)(0.32, 0)), K.solid({ c: 0xbfe8ff, e: 0xffffff, h: 0xffffff, rim: 1.8, metal: 0.9, glow: 0.3, ov: 0.9 }));
      prism.scale.set(0.8, 1.4, 0.8);
      const outer = K.glow({ c: 0x60b8ff, e: 0xe8fbff, a: 0.9, ov: 0.25, core: 0.5 });
      const coreM = K.glow({ c: 0xd0f4ff, e: 0xffffff, a: 1, ov: 0.15, core: 1 });
      const beamA = K.mesh(K.geo('beamBox', () => { const g = new (T3().CylinderGeometry)(1, 1, 1, 8, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, 0.5); return g; }), outer, { ro: 10 });
      const beamB = K.mesh(beamA.geometry, coreM, { ro: 11 });
      const g = K.group(); g.add(prism); g.add(beamA); g.add(beamB);
      const frost = K.decal(D.P.lineTex(), 0, 0, { w: 0.9, h: 1, c: 0x80c0ff, e: 0xffffff, a: 0.4, ov: 0.35 });
      K.put(frost, (z.max || 1) + 0.6, (k, dt, it, o, t) => { if (zoneAlive(z)) { const L = z.len || 9; frost.position.set(G.p.x + Math.sin(z.ang) * L / 2, 0.05, G.p.z + Math.cos(z.ang) * L / 2); frost.scale.set(0.9, 1, L); frost.rotation.y = z.ang; } else K.alpha(frost, Math.max(0, frost.material.uniforms.uA.value - dt)); });
      K.put(g, (z.max || 1) + 0.2, (k, dt, it, o, t) => {
        if (!zoneAlive(z)) { if (it._e == null) it._e = t; const f = 1 - (t - it._e) / 0.15; if (f <= 0) { it.dead = true; return; } beamA.scale.x = beamA.scale.y *= 0.8; beamB.scale.x = beamB.scale.y *= 0.8; return; }
        const a = z.ang, L = z.len || 9, op = K.ease.out(K.clamp(t / 0.08, 0, 1));
        const px = G.p.x + Math.sin(a) * 0.65, pz = G.p.z + Math.cos(a) * 0.65;
        prism.position.set(px, 0.95, pz); prism.rotation.y = t * 6; prism.rotation.z = 0.3;
        [beamA, beamB].forEach((m, i) => { m.position.set(px, 0.85, pz); m.rotation.set(0, a, 0); const w = (i ? 0.07 : 0.32) * op * (1 + 0.08 * Math.sin(t * 40 + i)); m.scale.set(w, w, (L - 0.65) * op); });
        if (Math.random() < 0.7) { const d = 0.8 + Math.random() * (L - 0.8); K.p({ x: G.p.x + Math.sin(a) * d, y: 0.85, z: G.p.z + Math.cos(a) * d, vx: 0, vy: 0.4, vz: 0, cell: 'snow', color: 0xffffff, size: 0.25, size1: 0.02, life: 0.3 }); }
        const tip = K.at(G.p.x, G.p.z, a, L);
        if (Math.random() < 0.5) K.p({ x: tip.x, y: 0.85, z: tip.z, vx: (Math.random() - 0.5) * 3, vy: 1, vz: (Math.random() - 0.5) * 3, cell: 'shard', color: 0xffffff, color1: 0x80c0ff, size: 0.2, size1: 0.05, life: 0.3, grav: -6, blend: 1 });
      });
    },
    hit(e) {
      const K = D.K, G = K.G();
      if ((e._isaShell || -9) > G.time - 0.6) return; e._isaShell = G.time;
      F.shell(e, { dur: 0.7, s: 1.22, a: 0.55, ov: 0.4 });
    }
  };

  /* ═════════ ᚾ 匱乏:缺口符文綁住目標,兩根枯枝交叉爬上印記;五秒內一路縮緊,結束時從牠體內往外裂 ═════════ */
  const twigGeo = (v) => D.K.geo('twig:' + v, () => {
    const T = T3(), pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push(new T.Vector3((t - 0.5) * 1.6, t * 1.1 + Math.sin(t * 7 + v) * 0.08, Math.cos(t * 5 + v) * 0.08)); }
    const parts = [D.K.taper(pts, 0.06, 0.015, 14, 5)];
    for (let i = 1; i < 5; i++) { const c = new T.ConeGeometry(0.02, 0.22, 3); c.rotateZ(-0.9 + (i % 2) * 1.8); c.translate(pts[i].x, pts[i].y + 0.08, pts[i].z); parts.push(c); }
    return D.K.merge(parts);
  });
  S.nauthiz = {
    zap(x1, y1, z1, x2, y2, z2) { F.bolt(x1, 0.9, z1, x2, 0.9, z2, { c: 0x40205a, e: 0xc090ff, w: 0.05, jag: 0.25, life: 0.25 }); },
    zone(z) {
      if (z.cast !== 'mark' || !z.target) return;
      const K = D.K, e = z.target, g = K.group();
      const seal = sigil(runeTex('nauthiz', { ring: true, key: 'rb', bold: 2 }), 0, 0, 1, { c: 0x6a30a0, e: 0xf0e0ff, a: 0.9, ov: 0.35 }); g.add(seal);
      const glow = K.decal(K.ringTex(), 0, 0, { r: 1, c: 0x7a30c0, e: 0xe8d0ff, a: 0.8, ov: 0.25 }); g.add(glow);
      const mat = K.solid({ c: 0x6a5040, e: 0xd0a0ff, rim: 1.0, ns: 6, glow: 0.3 });
      const tw = [K.mesh(twigGeo(0), mat), K.mesh(twigGeo(1), mat)];
      tw[0].rotation.y = 0.8; tw[1].rotation.y = -0.8 + Math.PI; tw.forEach(m => { m.scale.setScalar(0.01); g.add(m); });
      const R = (e.r || 0.5) + 0.9;
      F.follow(g, (z.max || 5) + 0.1, () => (zoneAlive(z) ? { x: z.x, z: z.z } : null), (k, dt, it, obj, t) => {
        const c = K.clamp(t / (z.max || 5), 0, 1);
        const r = R * (1 - c * 0.45); seal.scale.set(r * 2, 1, r * 2); seal.rotation.y = -t * 0.4; glow.scale.set(r * 2.3, 1, r * 2.3); K.alpha(glow, 0.5 + 0.3 * Math.sin(t * 5));
        tw.forEach((m, i) => { const s = K.ease.out(K.clamp((t - i * 0.15) / 0.5, 0, 1)) * (0.7 + c * 0.35) * ((e.r || 0.5) + 0.6) * 1.7; m.scale.set(s * (1 - c * 0.3), s, s); m.position.y = 0.05; });
        K.U(seal, 'uA', 0.5 + c * 0.5); mat.uniforms.uGlow.value = c * c * 0.8;
      });
      z.onBoom = () => {
        const y = K.eh(e);
        F.shards(z.x, y, z.z, { n: 12, color: 0xd8b8ff, color1: 0x401060, speed: 6, size: 0.35 });
        K.spray(z.x, y, z.z, { n: 6, cell: 'shard', color: 0x6a5040, color1: 0x2a1a10, speed: 5, size: 0.3, life: 0.5, grav: -10, blend: 1 });
        F.ring(z.x, z.z, 1.8, { c: 0x5a20a0, e: 0xe0c8ff, life: 0.35 });
        K.p({ x: z.x, y, z: z.z, cell: 'flare', color: 0xc8a0ff, size: 1.6, size1: 0.3, life: 0.16 });
      };
    },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'glow', color: 0x8040c0, size: 0.8, size1: 1.2, life: 0.18 }); },
    shock() { }, puff() { }
  };

  /* ═════════ ᚦ 巨人:巨人石臂從背後砸下,地面照方向裂開,岩刺一節節頂起;收尾落石塵 ═════════ */
  const fistGeo = () => D.K.geo('gfist', () => { const T = T3(), K = D.K;
    const parts = [new T.BoxGeometry(0.9, 0.75, 0.8), new T.CylinderGeometry(0.32, 0.42, 1.8, 7)];
    parts[1].translate(0, 1.2, 0); for (let i = 0; i < 4; i++) { const k = new T.BoxGeometry(0.2, 0.22, 0.26); k.translate(-0.3 + i * 0.2, -0.38, 0.32); parts.push(k); }
    return jitter(K.merge(parts)); });
  const jitter = (g) => { const P0 = g.attributes.position; for (let i = 0; i < P0.count; i++) P0.setXYZ(i, P0.getX(i) * (1 + Math.sin(i * 7.1) * 0.06), P0.getY(i), P0.getZ(i) * (1 + Math.cos(i * 5.3) * 0.06)); g.computeVertexNormals(); return g; };
  S.thurisaz = {
    cast(G, ctx) {
      const K = D.K, P = D.P, h = K.hero(), a = aimOf(G, ctx);
      const arm = K.group(), fist = K.mesh(fistGeo(), stoneMat(0xffb060, { c: 0xa89580, rim: 0.9 }), { s: 1.4 });
      fist.position.y = 0; arm.add(fist);
      const piv = K.group(); piv.position.set(h.x, 0, h.z); piv.rotation.y = a; piv.add(arm);
      arm.position.set(0, 0, 0.9);
      K.put(piv, 0.6, (k, dt, it, o, t) => {
        const s = K.clamp(t / 0.1, 0, 1), e = K.ease.in(s);
        arm.position.y = 2.6 * (1 - e) + 0.35; arm.rotation.x = -0.9 * (1 - e);
        K.U(fist, 'uDis', t < 0.05 ? 1 - t / 0.05 : K.seg(t, 0.25, 0.6));
        if (s >= 1 && !it._hit) { it._hit = 1; const q = K.at(h.x, h.z, a, 0.9); K.shake(0.18); K.spray(q.x, 0.2, q.z, { n: 10, cell: 'shard', color: 0xb8a080, color1: 0x4a3a2a, speed: 5, size: 0.3, life: 0.5, grav: -12, blend: 1, up: 0.8 });
          K.p({ x: q.x, y: 0.3, z: q.z, cell: 'smoke', color: 0x8a7a64, size: 1.4, size1: 2.6, life: 0.6, alpha: 0.5, blend: 1 }); }
      });
      const L = 7 * 0.8 + 0.6, cr = K.decal(P.crackTex(7), h.x + Math.sin(a) * (0.6 + L / 2), h.z + Math.cos(a) * (0.6 + L / 2), { w: 1.3, h: L, rot: a, c: 0x2a2018, e: 0xe0a050, a: 0, ov: 0.7 });
      K.put(cr, 1.4, (k, dt, it, o, t) => { cr.material.uniforms.uFill.value = 1; K.alpha(cr, K.clamp(t / 0.3, 0, 1) * (1 - K.seg(k, 0.6, 1))); });
      K.later(0.55, () => K.line(h.x + Math.sin(a), h.z + Math.cos(a), h.x + Math.sin(a) * L, h.z + Math.cos(a) * L, { n: 8, cell: 'smoke', color: 0x9a8a70, size: 0.9, life: 0.9, vy: 0.3, alpha: 0.35, blend: 1 }));
    },
    spike(x, z) { const st = D.state('thurisaz'), i = st.n++; F.spike(x, z, { kind: 'rock', s: 0.95 + i * 0.05, hold: 0.4, rune: i % 3 === 1 ? 'thurisaz' : null, re: 0xffb060, tilt: 0.25 }); return true; },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 5, cell: 'shard', color: 0xc8b090, color1: 0x5a4a3a, speed: 4, size: 0.24, life: 0.4, grav: -12, blend: 1, up: 1 }); },
    zap() { }, shock() { }, puff() { }
  };

  /* ═════════ ᛈ 命運之杯:杯子翻過來,杯口短暫冒出真的抽到的那個符文;接著就是那張牌自己的演出 ═════════ */
  const cupGeo = () => D.K.geo('fatecup', () => D.K.lathe([[0, 0], [0.32, 0.02], [0.34, 0.06], [0.1, 0.12], [0.07, 0.5], [0.16, 0.6], [0.42, 0.78], [0.52, 1.1], [0.47, 1.12], [0.37, 0.82], [0.0, 0.7]], 26));
  S.perthro = {
    cast(G, ctx) {
      const K = D.K, h = K.hero(), a = aimOf(G, ctx), p = K.at(h.x, h.z, a, 1.0);
      const last = D.last && D.last.t === G.time && D.last.k !== 'perthro' ? D.last.k : null;
      const g = K.group(); g.position.set(p.x, 1.7, p.z);
      const cup = K.mesh(cupGeo(), K.solid({ c: 0xd8a848, e: 0xfff0b0, h: 0xffffff, metal: 1, rim: 1.0, glow: 0.25 }), { y: -0.8, s: 1.5 });
      const pv = K.group(); pv.add(cup); g.add(pv);
      const rn = last && D.P.RUNES[last] ? last : 'perthro';
      const glyph = K.board(runeTex(rn, { ring: true, key: 'rb', bold: 1.8 }), { c: 0xc07020, e: 0xffffff, ov: 0.45, w: 1.6, h: 1.6 });
      glyph.position.y = 0.5; g.add(glyph);
      K.put(g, 0.9, (k, dt, it, o, t) => {
        pv.rotation.z = Math.PI * K.ease.inOut(K.clamp(t / 0.22, 0, 1)); pv.rotation.y = t * 1.5;
        K.disInOut(cup, k, 0.15, 0.6);
        const gk = K.clamp((t - 0.18) / 0.15, 0, 1); K.face(glyph); glyph.position.y = -0.3 - gk * 1.3; const s = 1.6 * K.ease.back(gk); glyph.scale.set(s, s, 1);
        K.alpha(glyph, gk * (1 - K.seg(k, 0.65, 1)));
      });
      K.later(0.2, () => K.spray(p.x, 1.2, p.z, { n: 8, cell: 'twinkle', color: 0xfff0c0, color1: 0xffa040, speed: 2.5, size: 0.22, size1: 0.02, life: 0.4, up: -0.6 }));
    }
  };

  /* ═════════ ᚢ 野牛:一對牛角與半透明公牛跟著主角衝;蹄子在路上拖出痕跡,衝完兩側掀起窄石浪 ═════════ */
  const bullGeo = () => D.K.geo('bull', () => { const T = T3(), K = D.K;
    const b = new T.SphereGeometry(1, 14, 10); b.scale(0.75, 0.62, 1.15); b.translate(0, 0.9, -0.5);
    const hd = new T.SphereGeometry(1, 12, 8); hd.scale(0.42, 0.42, 0.55); hd.translate(0, 0.95, 0.65);
    const hump = new T.SphereGeometry(1, 10, 8); hump.scale(0.55, 0.45, 0.5); hump.translate(0, 1.4, 0.05);
    return K.merge([b, hd, hump]); });
  const bullHorn = (sd) => D.K.geo('bullhorn:' + sd, () => { const T = T3(), pts = [];
    for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push(new T.Vector3(sd * (0.05 + k * 0.55 - k * k * 0.15), k * 0.25 + k * k * 0.35, k * 0.1 + k * k * 0.35)); }
    return D.K.taper(pts, 0.11, 0.02, 20, 7); });
  S.uruz = {
    cast(G, ctx, made) {
      const K = D.K, P = D.P, st = D.state('uruz'), a = aimOf(G, ctx), from = (made && made.from) || K.hero();
      st.a = a; st.from = { x: from.x, z: from.z }; st.side = 1;
      const g = K.group(); g.rotation.y = a;
      const body = K.mesh(bullGeo(), K.glow({ c: 0x8a5a2a, e: 0xffd8a0, a: 0.8, ov: 0.35, core: 0.12 }), { ro: 7 });
      g.add(body);
      const hm = K.solid({ c: 0xe8dcc0, e: 0xfff0d0, h: 0xffffff, rim: 0.7, metal: 0.3 });
      for (const sd of [1, -1]) { const h = K.mesh(bullHorn(sd), hm, { s: 1.3 }); h.position.set(sd * 0.2, 1.1, 0.8); g.add(h); }
      F.follow(g, 0.62, F.heroPos, (k, dt, it, o, t, f) => {
        const run = K.clamp(t / 0.06, 0, 1), out = K.seg(t, 0.34, 0.62);
        g.position.y = Math.abs(Math.sin(t * 22)) * 0.1;
        K.alpha(body, (0.75 * run) * (1 - out)); K.U(g, 'uDis', out);
        g.scale.setScalar(0.9 + 0.1 * run);
      });
      /* 衝完 0.12 秒(引擎第二段判定):沿路徑兩側掀起窄石浪 */
      K.later(0.33 + 0.12, () => {
        const h = K.hero(), L = Math.hypot(h.x - st.from.x, h.z - st.from.z), n = Math.max(2, Math.round(L / 0.7));
        for (let i = 0; i < n; i++) for (const sd of [-1, 1]) {
          const q = K.at(st.from.x, st.from.z, a, (i + 0.5) / n * L, sd * 0.85);
          K.later(i * 0.03, () => F.spike(q.x, q.z, { kind: 'rock', s: 0.5, hold: 0.15, tilt: 0.7, ry: a + (sd > 0 ? Math.PI / 2 : -Math.PI / 2), dn: 2 }));
        }
        K.shake(0.15);
      });
    },
    puff(x, z) {
      const K = D.K, st = D.state('uruz'), a = st.a || 0; st.side = -(st.side || 1);
      const q = K.at(x, z, a, 0, st.side * 0.25);
      const d = K.decal(D.P.lineTex(), q.x, q.z, { w: 0.18, h: 0.9, rot: a, c: 0x2a1a10, e: 0x8a6a4a, a: 0.85, ov: 0.8 });
      K.put(d, 1.4, (k) => K.alpha(d, 0.85 * (1 - K.seg(k, 0.5, 1))));
      K.p({ x: q.x, y: 0.15, z: q.z, vx: -Math.sin(a), vy: 0.5, vz: -Math.cos(a), cell: 'smoke', color: 0xb09070, size: 0.6, size1: 1.3, life: 0.5, alpha: 0.4, blend: 1 });
    },
    hit(e) { const K = D.K, st = D.state('uruz'); K.spray(e.x, K.eh(e), e.z, { n: 6, a: st.a, spread: 1.4, cell: 'shard', color: 0xe0c8a0, color1: 0x6a4a30, speed: 5, size: 0.25, life: 0.4, grav: -10, blend: 1 }); K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xffe0b0, size: 0.8, size1: 0.2, life: 0.1 }); },
    shock() { }
  };

  /* ═════════ ᚲ 火炬:手上的火炬先聚出燃芯火球;打中後芯裂成三顆數得出來的小火球,各自照真的彈道 ═════════ */
  const fireball = (b, s, child) => {
    const K = D.K, P = D.P, g = K.group();
    const core = K.mesh(K.geo('fbCore', () => new (T3().SphereGeometry)(0.3, 14, 10)), K.glow({ c: 0xff9030, e: 0xfff4c0, a: 1, ov: 0.3, core: 1 }));
    const shell = K.mesh(K.geo('fbShell', () => new (T3().SphereGeometry)(0.5, 14, 10)), K.glow({ c: 0xff4010, e: 0xffa040, a: 0.9, ov: 0.3, core: 0.3 }));
    g.add(shell); g.add(core);
    const tm = K.glow({ c: 0xff3a08, e: 0xffc050, a: 0.9, ov: 0.4, core: 0.5 });
    const tongues = [];
    const back = K.group(); back.rotation.x = -Math.PI / 2; back.position.z = -0.15; g.add(back);
    for (let i = 0; i < (child ? 3 : 5); i++) { const roll = K.group(); roll.rotation.y = i / (child ? 3 : 5) * TAU; const t = K.mesh(P.flameBladeGeo(), tm); t.rotation.z = 0.35; t.scale.set(1.5, 2.2, 1.5); roll.add(t); back.add(roll); tongues.push(t); }
    if (!child) { const w = F.rune('kenaz', { e: 0xfff0a0, c: 0x401000, glow: 1.4, s: 0.28 }); g.add(w); g.userData.w = w; }
    g.scale.setScalar(s); g.userData.t = tongues; g.userData.shell = shell;
    b._body = g; b.mesh.add(g);
    return g;
  };
  S.kenaz = {
    cast(G, ctx) { const K = D.K, h = K.hero(), a = aimOf(G, ctx), p = K.at(h.x, h.z, a, 0.6); K.flash(p.x, 0.9, p.z, 0xff8030, 1.2, 0.15); K.spray(p.x, 0.9, p.z, { n: 6, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, speed: 1.5, size: 0.5, size1: 0.05, life: 0.3, up: 0.8 }); },
    bullet(b) {
      const K = D.K, child = b.cast === 'splitChild';
      fireball(b, child ? 0.62 : 1.05, child);
      if (!child) b.onSplit = (bb, x, z) => {
        F.shards(x, 0.8, z, { n: 8, color: 0xffe0a0, color1: 0xff4010, speed: 5, size: 0.3 });
        K.p({ x, y: 0.8, z, cell: 'flare', color: 0xffc060, size: 1.6, size1: 0.3, life: 0.14 });
        K.light(x, z, 0xff7020, 1.3, 0.2);
      };
    },
    trail(b, dt) {
      const K = D.K, g = b._body; if (!g) return;
      const t = K.G().time; g.userData.t.forEach((m, i) => { m.scale.y = 2.2 * (0.8 + 0.3 * Math.sin(t * 30 + i * 2)); });
      if (g.userData.w) { g.userData.w.rotation.z = t * 5; K.face(g.userData.w); }
      if (Math.random() < dt * (b.cast === 'splitChild' ? 18 : 30)) K.p({ x: b.x, y: 0.8, z: b.z, vx: -b.vx * 0.05, vy: 0.8, vz: -b.vz * 0.05, cell: 'flame', color: 0xffd080, color1: 0xff3010, size: b.cast === 'splitChild' ? 0.45 : 0.8, size1: 0.05, life: 0.3 });
    },
    end(b) { const K = D.K; K.spray(b.x, 0.8, b.z, { n: b.cast === 'splitChild' ? 4 : 6, cell: 'flame', color: 0xffe0a0, color1: 0xff3010, speed: 2, size: 0.4, size1: 0.05, life: 0.3 }); K.p({ x: b.x, y: 0.5, z: b.z, cell: 'smoke', color: 0x3a2a2a, size: 0.6, size1: 1.2, life: 0.5, alpha: 0.35, blend: 1 }); },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xffb050, size: 1.0, size1: 0.2, life: 0.12 }); K.spray(e.x, K.eh(e), e.z, { n: 5, cell: 'spark', stretch: true, color: 0xffe0a0, color1: 0xff4010, speed: 5, size: 0.25, size1: 0.03, life: 0.3, grav: -6 }); }
  };

  /* ═════════ ᛉ 保護:鹿角狀的 Algiz 石木柱連成前方屏障;子彈打到牆才在碰點起漣漪,怪被推開時那一段反震 ═════════ */
  S.algiz = {
    zone(z) {
      if (z.cast !== 'wall') return;
      const K = D.K, P = D.P, G = K.G(), g = K.group(); g.position.set(z.x, 0, z.z); g.rotation.y = z.ang;
      const L = z.len || 3.4, posts = [];
      const wood = K.solid({ c: 0xa07c50, e: 0xffd890, rim: 0.9, ns: 7, glow: 0.15 });
      for (let i = 0; i < 4; i++) {
        const x = (i / 3 - 0.5) * L, post = K.group(); post.position.x = x; post.scale.x = post.scale.z = 1.3;
        const st = K.mesh(K.geo('algizBase', () => { const b = new (T3().CylinderGeometry)(0.16, 0.24, 0.5, 6); b.translate(0, 0.25, 0); return jitter(b); }), stoneMat(0xffd080, { c: 0x5e5a54 }));
        const an = K.mesh(P.runeGeo('algiz', 0.13, 0.13), wood, { s: 1.15 }); an.position.y = 1.05;
        const gl = F.rune('algiz', { e: 0xfff0b0, c: 0x6a5032, glow: 0.6, s: 1.16, w: 0.05, d: 0.15 }); gl.position.y = 1.05;
        post.add(st); post.add(an); post.add(gl); post.scale.y = 0.01; g.add(post); posts.push(post);
      }
      const veil = K.mesh(K.geo('veilP', () => { const p = new (T3().PlaneGeometry)(1, 1, 8, 2); p.translate(0, 0.5, 0); return p; }), K.glow({ c: 0xc09030, e: 0xfff0c0, a: 0, ov: 0.25, core: 0.35 }), { ro: 8 });
      veil.scale.set(L, 1.5, 1); g.add(veil);
      z.onBlock = (zz, b) => {
        const rp = K.board(K.ringTex(), { c: 0xffc860, e: 0xffffff, ov: 0.25, w: 0.3, h: 0.3 });
        rp.position.set(b.x, 0.8, b.z); rp.rotation.y = z.ang;
        K.put(rp, 0.35, (k) => { const s = 0.3 + k * 1.6; rp.scale.set(s, s, 1); K.alpha(rp, 1 - k); });
        K.spray(b.x, 0.8, b.z, { n: 4, cell: 'spark', color: 0xfff0c0, color1: 0xffa030, speed: 3, size: 0.2, size1: 0.03, life: 0.25, grav: -4 });
      };
      const sa = Math.sin(z.ang), ca = Math.cos(z.ang);
      K.put(g, (z.max || 4) + 0.5, (k, dt, it, o, t) => {
        const live = zoneAlive(z); if (!live && it._end == null) it._end = t;
        const sink = it._end == null ? 0 : K.clamp((t - it._end) / 0.35, 0, 1);
        posts.forEach((p, i) => { p.scale.x = p.scale.z = 1.3; p.scale.y = 1.3 * Math.max(0.01, K.ease.back(K.clamp((t - i * 0.05) / 0.22, 0, 1)) * (1 - sink)); });
        const vis = K.clamp((t - 0.15) / 0.2, 0, 1) * (1 - sink);
        K.alpha(veil, vis * (0.5 + 0.08 * Math.sin(t * 6))); veil.material.uniforms.uT.value = t;
        if (live && Math.random() < dt * 6) G.enemies.forEach(e => {
          const dx = e.x - z.x, dz = e.z - z.z, across = dx * sa + dz * ca, along = Math.abs(dx * ca - dz * sa);
          if (Math.abs(across) < 0.5 + e.r && along < L / 2 + e.r) { const q = { x: z.x + ca * (dx * ca - dz * sa), z: z.z - sa * (dx * ca - dz * sa) };
            K.p({ x: q.x, y: 0.7, z: q.z, cell: 'flare', color: 0xffe090, size: 0.9, size1: 0.2, life: 0.12, rot: z.ang }); }
        });
        if (sink >= 1) it.dead = true;
      });
    }
  };

  /* ═════════ ᛏ 戰神:符文鑄成的戰刃(刀背重、刃口細),一記有重量的前方弧斬;擊破中的怪多一道斷裂刃光 ═════════ */
  S.tiwaz = {
    slash(o) { const st = D.state('tiwaz'); st.o = o; },
    cast(G, ctx) {
      const K = D.K, P = D.P, st = D.state('tiwaz'), o = st.o || { x: G.p.x, z: G.p.z, ang: aimOf(G, ctx), r: 2.8, wide: 1.7 };
      const a0 = o.ang + o.wide / 2 + 0.35, a1 = o.ang - o.wide / 2 - 0.15;
      st.a0 = a0; st.a1 = a1; st.t0 = G.time;
      const piv = K.group(); piv.position.set(o.x, 0.95, o.z); piv.rotation.order = 'YXZ';
      const sw = P.sword({ L: o.r * 0.82, W: 0.42, rune: 'tiwaz', e: 0xffc060, c: 0x6a7080, key: 'tiwaz' });
      sw.g.rotation.x = -Math.PI / 2; sw.g.position.z = 0.45; sw.g.rotation.z = 0.0;
      const tilt = K.group(); tilt.rotation.x = -0.45; tilt.add(sw.g); piv.add(tilt);
      K.put(piv, 0.5, (k, dt, it, obj, t) => {
        const s = K.clamp(t / 0.13, 0, 1), e = K.ease.inOut(s);
        piv.rotation.y = a0 + (a1 - a0) * e;
        K.U(sw.g, 'uDis', t < 0.05 ? 1 - t / 0.05 : K.seg(t, 0.22, 0.5));
        K.U(sw.g, 'uGlow', 0.4 * Math.sin(s * Math.PI));
      });
      const fan = K.mesh(P.fanGeo(0.6, o.r, -o.wide / 2 - 0.15, o.wide / 2 + 0.35), K.flat(P.fanTex(), { c: 0xc08030, e: 0xfff4d0, a: 0, ov: 0.25 }), { ro: 9 });
      const fg = K.group(); fg.position.set(o.x, 0.9, o.z); fg.rotation.y = o.ang; fg.add(fan);
      K.put(fg, 0.3, (k, dt, it, obj, t) => { K.alpha(fan, K.clamp(t / 0.1, 0, 1) * (1 - K.seg(k, 0.4, 1))); });
      K.shake(0.12);
    },
    hit(e, info) {
      const K = D.K, st = D.state('tiwaz'), G = K.G();
      /* 刀刃掃到這隻怪的那一刻才亮(依牠在扇形裡的角度) */
      const ea = Math.atan2(e.x - G.p.x, e.z - G.p.z), span = (st.a0 - st.a1) || 1;
      let f = (st.a0 - ea); f = Math.atan2(Math.sin(f), Math.cos(f)) / span;
      const dl = K.clamp(f, 0, 1) * 0.13, br = e.tough && e.tough.broken, x = e.x, z = e.z, y = K.eh(e);
      K.later(dl, () => {
        K.p({ x, y, z, cell: 'flare', color: br ? 0xffe0a0 : 0xffffff, size: br ? 1.7 : 1.0, size1: 0.2, life: 0.12, rot: ea + Math.PI / 2 });
        K.spray(x, y, z, { n: br ? 10 : 5, a: ea + Math.PI / 2, spread: 1.2, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xffa040, speed: 6, size: 0.3, size1: 0.04, life: 0.3, grav: -6 });
        if (br) { F.shards(x, y, z, { n: 8, color: 0xfff0c0, color1: 0xffa030, speed: 5 }); const c = K.decal(D.P.crackTex(2), x, z, { w: 0.6, h: 2.2, rot: ea + Math.PI / 2, c: 0x402010, e: 0xffd080, a: 1, ov: 0.5 }); K.put(c, 0.6, (k) => K.alpha(c, 1 - k)); K.stop(0.04); }
      });
    },
    shock() { }
  };

  /* ═════════ ᛋ 太陽:三顆有日冕的小太陽繞身;有怪靠近就各自脫軌撞過去 ═════════ */
  S.sowilo = {
    cast(G) {
      const K = D.K, P = D.P;
      F.orbits(G, 'sowilo').forEach((o, i) => {
        const g = K.group();
        const core = K.mesh(K.geo('sunCore', () => new (T3().SphereGeometry)(0.26, 14, 10)), K.glow({ c: 0xffa020, e: 0xfffbe0, a: 1, ov: 0.3, core: 1 }));
        const cor = K.board(P.sunTex(), { c: 0xff6010, e: 0xfff0a0, ov: 0.3, w: 1.3, h: 1.3 });
        const rn = K.board(runeTex('sowilo', { key: 's' }), { c: 0x803000, e: 0xffffff, ov: 0.5, w: 0.36, h: 0.36 });
        g.add(cor); g.add(core); g.add(rn);
        K.put(g, (o.life || 3) + 0.4, (k, dt, it, obj, t) => {
          const alive = G.orbit.indexOf(o) >= 0; if (!alive && it._e == null) it._e = t;
          const f = it._e == null ? 1 : 1 - (t - it._e) / 0.25; if (f <= 0) { it.dead = true; return; }
          g.position.set(o.x, 0.85, o.z);
          K.face(cor); K.face(rn); cor.rotateZ(t * 1.5 + i);
          const go = o.st === 'go', s = K.clamp(t / 0.2, 0, 1) * f * (go ? 1.25 : 1);
          g.scale.setScalar(s);
          if (Math.random() < dt * (go ? 40 : 8)) K.p({ x: o.x, y: 0.85, z: o.z, vx: 0, vy: 0.5, vz: 0, cell: 'flame', color: 0xffe0a0, color1: 0xff5010, size: go ? 0.55 : 0.35, size1: 0.05, life: 0.25 });
        });
      });
    },
    hit(e) { const K = D.K, y = K.eh(e); K.p({ x: e.x, y, z: e.z, cell: 'flare', color: 0xffd070, size: 1.4, size1: 0.3, life: 0.14 }); K.spray(e.x, y, e.z, { n: 6, cell: 'flame', color: 0xfff0b0, color1: 0xff5010, speed: 3.5, size: 0.4, size1: 0.05, life: 0.3 }); },
    shock(x, z, r) { F.ring(x, z, r, { c: 0xff8020, e: 0xfff0c0, life: 0.25 }); }
  };

  /* ═════════ ᚨ 信使:風羽聚到前方;蓄滿噴出看得出方向的壓縮風波,命中用羽毛與沙塵表現擊退 ═════════ */
  S.ansuz = {
    cast(G, ctx) {
      const K = D.K, h = K.hero(), a = aimOf(G, ctx), st = D.state('ansuz'); st.a = a;
      const fm = K.solid({ c: 0xd8f0e8, e: 0xffffff, rim: 1.2, glow: 0.2 });
      for (let i = 0; i < K.n(12); i++) {
        const b = Math.random() * TAU, r = 1.6 + Math.random() * 1.2, m = K.mesh(featherGeo(), fm, { s: 0.9 });
        m.userData.b = b; m.userData.r = r; m.userData.y = 0.4 + Math.random() * 1.2;
        K.put(m, 0.36, (k) => { const e = K.ease.in(k), p = K.at(G.p.x, G.p.z, a, 0.9); const rr = m.userData.r * (1 - e);
          m.position.set(p.x + Math.sin(m.userData.b + k * 3) * rr, m.userData.y + (0.9 - m.userData.y) * e, p.z + Math.cos(m.userData.b + k * 3) * rr); m.rotation.set(k * 6, m.userData.b, k * 4); K.U(m, 'uDis', K.seg(k, 0.8, 1)); });
      }
      const glyph = K.board(runeTex('ansuz', { ring: true, key: 'r' }), { c: 0x206050, e: 0xf0fff8, ov: 0.45, w: 0.2, h: 0.2 });
      K.put(glyph, 0.42, (k, dt, it, o, t) => { const p = K.at(G.p.x, G.p.z, a, 0.9); glyph.position.set(p.x, 0.95, p.z); K.face(glyph); const s = 0.4 + K.ease.out(K.clamp(t / 0.35, 0, 1)) * 0.9; glyph.scale.set(s, s, 1); K.alpha(glyph, k < 0.85 ? 0.9 : (1 - k) * 6); });
    },
    bullet(b) {
      const K = D.K, P = D.P, g = K.group();
      const m = K.glow({ c: 0x80d8c0, e: 0xffffff, a: 0.95, ov: 0.3, core: 0.4 });
      for (let i = 0; i < 3; i++) { const c = K.mesh(P.crescentGeo(), m, { s: [3.4 - i * 0.6, 1.6 - i * 0.3, 1] }); c.rotation.order = 'YXZ'; c.rotation.set(-Math.PI / 2, Math.PI, 0); c.position.set(0, 0.1 - i * 0.12, -i * 0.55); g.add(c); }
      b._body = g; b.mesh.add(g);
    },
    trail(b, dt) {
      const K = D.K;
      if (Math.random() < dt * 30) { const s = (Math.random() - 0.5) * 2.4, q = K.at(b.x, b.z, b.ang, -0.3, s); K.p({ x: q.x, y: 0.4 + Math.random() * 0.8, z: q.z, vx: -b.vx * 0.15, vy: 0, vz: -b.vz * 0.15, cell: 'wisp', color: 0xe8fff8, color1: 0x80c8b0, size: 0.7, size1: 0.1, life: 0.3, rot: b.ang }); }
      if (Math.random() < dt * 10) K.p({ x: b.x, y: 0.2, z: b.z, vx: (Math.random() - 0.5) * 2, vy: 0.4, vz: (Math.random() - 0.5) * 2, cell: 'smoke', color: 0xc8b898, size: 0.6, size1: 1.4, life: 0.5, alpha: 0.3, blend: 1 });
    },
    end(b) { const K = D.K; K.spray(b.x, 0.8, b.z, { n: 6, a: b.ang, spread: 2, cell: 'wisp', color: 0xffffff, color1: 0x80c8b0, speed: 4, size: 0.6, size1: 0.1, life: 0.35 }); },
    hit(e) {
      const K = D.K, st = D.state('ansuz'), a = st.a || 0, y = K.eh(e);
      K.spray(e.x, y, e.z, { n: 6, a, spread: 0.9, cell: 'leaf', color: 0xf0fff8, color1: 0xa0d8c8, speed: 5, size: 0.3, size1: 0.12, life: 0.5, grav: -2, spin: 8 });
      K.p({ x: e.x, y: 0.2, z: e.z, vx: Math.sin(a) * 2, vy: 0.3, vz: Math.cos(a) * 2, cell: 'smoke', color: 0xc8b898, size: 0.7, size1: 1.6, life: 0.5, alpha: 0.35, blend: 1 });
    },
    shock() { }
  };

  /* ═════════ ᚱ 旅行:旅途輪印化成鞋底流光;加速期間腳下留方向性足跡(只有光,不是傷害路徑) ═════════ */
  S.raidho = {
    cast(G) {
      const K = D.K, h = K.hero();
      const wheel = sigil(runeTex('raidho', { ring: true, key: 'w', extra: (g, W) => { g.strokeStyle = 'rgba(120,255,0,0.7)'; g.lineWidth = W * 0.02; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * W * 0.36, W / 2 + Math.sin(a) * W * 0.36); g.lineTo(W / 2 + Math.cos(a) * W * 0.45, W / 2 + Math.sin(a) * W * 0.45); g.stroke(); } } }), h.x, h.z, 1.1, { c: 0x103830, e: 0xb8fff0, a: 0, ov: 0.4 });
      K.put(wheel, 0.6, (k) => { wheel.position.set(G.p.x, 0.06, G.p.z); wheel.rotation.y = k * 4; K.alpha(wheel, Math.sin(k * Math.PI)); });
      let last = { x: h.x, z: h.z }, side = 1;
      const sole = K.decal(K.soft(), h.x, h.z, { r: 0.55, c: 0x40d0b0, e: 0xd8fff8, a: 0.4, ov: 0.25 });
      K.put(sole, 3, (k, dt, it, o, t) => {
        sole.position.set(G.p.x, 0.05, G.p.z); K.alpha(sole, 0.35 * (1 - K.seg(k, 0.85, 1)));
        const d = Math.hypot(G.p.x - last.x, G.p.z - last.z);
        if (d > 0.55) {
          const a = Math.atan2(G.p.x - last.x, G.p.z - last.z); side = -side;
          const q = K.at(G.p.x, G.p.z, a, 0, side * 0.16);
          const f = K.decal(footTex(), q.x, q.z, { w: 0.32, h: 0.46, rot: a, c: 0x20a088, e: 0xe0fff8, a: 0.55, ov: 0.3 });
          K.put(f, 0.8, (kk) => K.alpha(f, 0.55 * (1 - kk)));
          last = { x: G.p.x, z: G.p.z };
        }
      });
    }
  };

  /* ═════════ ᚷ 禮物:交叉的贈禮符化成雙環勾索,真的勾到被拉的那隻;收回時拉緊,落到主角身邊才鬆開 ═════════ */
  S.gebo = {
    zap(x1, y1, z1, x2, y2, z2) {
      const K = D.K, G = K.G(), e = enemyAt(x2, z2, 1.5), p0 = { x: x2, z: z2 };
      const hook = K.group(), m = K.solid({ c: 0xa88040, e: 0xffe0a0, metal: 0.9, glow: 0.3 });
      hook.add(K.mesh(D.P.runeGeo('gebo', 0.12, 0.1), m, { s: 0.85 }));
      for (const r of [0.2, 0.3]) { const t = K.mesh(K.geo('ring' + r, () => new (T3().TorusGeometry)(r, 0.03, 6, 20)), m); t.rotation.x = Math.PI / 2; hook.add(t); }
      const end = (t) => { const out = K.clamp(t / 0.07, 0, 1); if (t < 0.07) return { x: G.p.x + (p0.x - G.p.x) * out, z: G.p.z + (p0.z - G.p.z) * out };
        const pull = K.ease.out(K.clamp((t - 0.07) / 0.18, 0, 1)), ep = e && e.hp > 0 ? e : p0; return { x: p0.x + (ep.x - p0.x) * pull, z: p0.z + (ep.z - p0.z) * pull }; };
      K.put(hook, 0.5, (k, dt, it, o, t) => { const q = end(t); hook.position.set(q.x, 0.8, q.z); K.face(hook); hook.rotateZ(t * 8); K.U(hook, 'uDis', K.seg(t, 0.32, 0.5)); });
      F.rope(() => ({ x: G.p.x, y: 0.85, z: G.p.z }), (t) => { const q = end(t); return { x: q.x, y: 0.8, z: q.z }; }, { c: 0xd0b070, e: 0xfff4d0, glow: 0.7, w: 0.075, life: 0.42, wk: (t) => (t < 0.25 ? 1 : 1 - K.seg(t, 0.25, 0.42)) });
      K.later(0.26, () => { if (e) { K.spray(e.x, 0.5, e.z, { n: 5, cell: 'smoke', color: 0xc8b898, speed: 1.5, size: 0.6, size1: 1.2, life: 0.4, alpha: 0.35, blend: 1 }); K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xffe0a0, size: 0.8, size1: 0.2, life: 0.1 }); } });
    },
    hit() { }
  };

  /* ═════════ ᚹ 快樂:喜悅符文張開成金色的微笑旋律與小羽片;被影響的怪頭上出短暫的迷糊圖記 ═════════ */
  S.wunjo = {
    slash(o) {
      const K = D.K, P = D.P;
      const fan = K.mesh(P.fanGeo(0.5, o.r, -o.wide / 2, o.wide / 2), K.flat(smileTex(), { c: 0xff70b0, e: 0xfff0c0, a: 0, ov: 0.3 }), { ro: 9 });
            const g = K.group(); g.position.set(o.x, 0.12, o.z); g.rotation.y = o.ang; g.add(fan); fan.rotation.x = 0;
      K.put(g, 0.6, (k) => { fan.scale.setScalar(0.4 + 0.6 * K.ease.out(K.clamp(k / 0.5, 0, 1))); K.alpha(fan, Math.min(1, k * 6) * (1 - K.seg(k, 0.5, 1))); });
      for (let i = 0; i < K.n(10); i++) { const a = o.ang + (Math.random() - 0.5) * o.wide, d = 1 + Math.random() * (o.r - 1); const q = K.at(o.x, o.z, a, d);
        K.p({ x: q.x, y: 0.4 + Math.random() * 0.6, z: q.z, vx: 0, vy: 1.2, vz: 0, cell: Math.random() < 0.5 ? 'heart' : 'leaf', color: 0xffd0e8, color1: 0xffb040, size: 0.3, size1: 0.1, life: 0.6, spin: 4 }); }
      const gl = K.board(runeTex('wunjo', { ring: true, key: 'r' }), { c: 0x803060, e: 0xfff0d0, ov: 0.45, w: 0.9, h: 0.9 });
      const q = K.at(o.x, o.z, o.ang, 0.9); gl.position.set(q.x, 1.0, q.z);
      K.put(gl, 0.45, (k) => { K.face(gl); K.alpha(gl, 1 - k); const s = 0.6 + k * 0.6; gl.scale.set(s, s, 1); });
    },
    puff(x, z) { const e = enemyAt(x, z, 0.8); if (e) F.icon(e, iconTex('daze'), { dur: 1.5, c: 0xff80c0, e: 0xffffff, w: 0.7, spin: 0.6 }); }
  };

  /* ═════════ ᛗ 人類:人形石雕、符文骨架從地上凝成分身;位置與血量照真的分身,消失時剝落成符文 ═════════ */
  const statueGeo = () => D.K.geo('statue', () => { const T = T3(), K = D.K;
    const b = new T.CylinderGeometry(0.26, 0.36, 0.9, 8); b.translate(0, 0.45, 0);
    const ch = new T.CylinderGeometry(0.42, 0.3, 0.55, 8); ch.translate(0, 1.15, 0);
    const hd = new T.SphereGeometry(0.22, 10, 8); hd.translate(0, 1.66, 0);
    const a1 = new T.CylinderGeometry(0.09, 0.08, 0.7, 6); a1.rotateZ(0.25); a1.translate(-0.48, 1.05, 0);
    const a2 = a1.clone(); a2.rotateY(Math.PI);
    return jitter(K.merge([b, ch, hd, a1, a2])); });
  S.mannaz = {
    cast(G, ctx, made) {
      const K = D.K;
      F.decoys(G, made).forEach(d => {
        const g = K.group(), hp0 = d.hp;
        const body = K.mesh(statueGeo(), stoneMat(0xb8d8ff, { c: 0x7a7a80, rim: 0.6 }));
        const rn = F.rune('mannaz', { e: 0xc8e8ff, c: 0x203040, glow: 1.2, s: 0.42 }); rn.position.set(0, 1.12, 0.36);
        g.add(body); g.add(rn); g.position.set(d.x, 0, d.z); g.rotation.y = G.p.face;
        K.put(g, (d.t || 3) + 1, (k, dt, it, o, t) => {
          const alive = G.decoys.indexOf(d) >= 0; if (!alive && it._e == null) { it._e = t; F.shards(d.x, 1, d.z, { n: 12, color: 0xd0d0d8, color1: 0x6a6a70, speed: 4, blend: 1 }); }
          const rise = K.clamp(t / 0.35, 0, 1);
          K.U(body, 'uDis', it._e == null ? (1 - rise) * 0.9 : K.clamp((t - it._e) / 0.35, 0, 1));
          body.scale.y = 0.3 + 0.7 * K.ease.out(rise);
          const hurt = 1 - K.clamp(d.hp / (hp0 || 1), 0, 1);
          body.material.uniforms.uGlow.value = hurt * 0.4 * (0.6 + 0.4 * Math.sin(t * 12));
          if (it._e != null) { const f = (t - it._e) / 0.6; rn.position.y = 1.12 + f * 1.2; K.U(rn, 'uA', 1 - f); if (f >= 1) it.dead = true; }
        });
      });
    }
  };

  /* ═════════ ᛇ 紅豆杉:紅豆杉根收束暗紫的生命絲線,一次往外刺出根冠波;部分能量光點流回主角 ═════════ */
  const rootGeo = (v) => D.K.geo('root:' + v, () => { const T = T3(), pts = [];
    for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(new T.Vector3(Math.sin(t * 5 + v) * 0.15, 0.05 + Math.sin(t * Math.PI) * 0.25 + (t > 0.85 ? (t - 0.85) * 4 : 0), t)); }
    return D.K.taper(pts, 0.14, 0.02, 20, 6); });
  const rootCrown = (x, z, r, o) => {
    const K = D.K, g = K.group(); g.position.set(x, 0, z);
    const mat = K.solid({ c: o.c || 0x3a2430, e: o.e || 0xc080ff, rim: 0.6, ns: 6, glow: 0.4 });
    const n = K.n(o.n || 10), roots = [];
    for (let i = 0; i < n; i++) { const m = K.mesh(rootGeo(i % 4), mat); m.rotation.y = i / n * TAU + Math.random() * 0.2; m.scale.set(1, 1, 0.01); g.add(m); roots.push(m); }
    K.put(g, o.life || 0.9, (k, dt, it, obj, t) => {
      const out = K.ease.out(K.clamp(t / (o.grow || 0.16), 0, 1));
      roots.forEach((m, i) => { m.scale.set(1 + out * 0.4, 1 + out, Math.max(0.01, out * r)); });
      mat.uniforms.uGlow.value = 0.9 * (1 - k); K.U(g, 'uDis', K.seg(k, 0.55, 1));
    });
    return g;
  };
  S.eihwaz = {
    puff() { },
    shock(x, z, r) {
      const K = D.K, G = K.G();
      for (let i = 0; i < K.n(8); i++) { const a = i / 8 * TAU, rr = r * 1.1; K.p({ x: x + Math.sin(a) * rr, y: 0.6, z: z + Math.cos(a) * rr, vx: -Math.sin(a) * rr * 10, vy: 0, vz: -Math.cos(a) * rr * 10, cell: 'wisp', color: 0xd0a0ff, color1: 0x401060, size: 0.5, size1: 0.1, life: 0.1, rot: a }); }
      K.later(0.05, () => { rootCrown(x, z, r, {}); F.ring(x, z, r, { c: 0x40104a, e: 0xc898ff, life: 0.3 }); K.shake(0.12); });
      K.later(0.35, () => { for (let i = 0; i < K.n(10); i++) { const a = Math.random() * TAU, d = 0.6 + Math.random() * r; K.p({ x: x + Math.sin(a) * d, y: 0.4, z: z + Math.cos(a) * d, vx: -Math.sin(a) * d * 2.2, vy: 1.6, vz: -Math.cos(a) * d * 2.2, cell: 'dot', color: 0x90c0ff, color1: 0xc0a0ff, size: 0.2, size1: 0.05, life: 0.45, grav: 2 }); } });
    },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'glow', color: 0x8040c0, size: 0.9, size1: 1.3, life: 0.2 }); }
  };

  /* ═════════ ᛖ 馬:馬頭符文與白色馬影在起點、終點連成奔馬輪廓;瞬移只留短殘影與落點蹄塵 ═════════ */
  const horseRun = (from, to, o) => {
    const K = D.K, a = Math.atan2(to.x - from.x, to.z - from.z), L = Math.hypot(to.x - from.x, to.z - from.z);
    const hb = K.board(horseTex(), { c: o.c || 0xb0c0ff, e: 0xffffff, ov: 0.45, w: 3.4, h: 1.7 });
    const g = K.group(); g.add(hb);
    const flip = Math.sin(a) < 0 ? -1 : 1;
    K.put(g, o.life || 0.35, (k) => {
      const e = K.ease.inOut(K.clamp(k / 0.75, 0, 1)), h = Math.sin(e * Math.PI) * (o.h || 0.6);
      g.position.set(from.x + (to.x - from.x) * e, 0.9 + h, from.z + (to.z - from.z) * e); K.face(hb); hb.scale.set(3.4 * flip, 1.7, 1);
      K.alpha(hb, Math.min(1, k * 8) * (1 - K.seg(k, 0.7, 1)));
    });
    return { a, L };
  };
  S.ehwaz = {
    cast(G, ctx, made) {
      const K = D.K, from = (made && made.from) || K.hero(), to = K.hero();
      const { a } = horseRun(from, to, { life: 0.32 });
      const st0 = K.board(runeTex('ehwaz', { ring: true, key: 'r' }), { c: 0x403060, e: 0xffffff, ov: 0.45, w: 0.9, h: 0.9 }); st0.position.set(from.x, 1.0, from.z);
      K.put(st0, 0.4, (k) => { K.face(st0); K.alpha(st0, 1 - k); });
      for (let i = 0; i < 3; i++) { const e = (i + 1) / 4, q = { x: from.x + (to.x - from.x) * e, z: from.z + (to.z - from.z) * e };
        K.p({ x: q.x, y: 0.8, z: q.z, cell: 'glow', color: 0xd0c8ff, size: 1.2 - i * 0.2, size1: 0.6, life: 0.25 + i * 0.05, alpha: 0.4 }); }
      K.later(0.18, () => { for (const sd of [-1, 1]) { const q = K.at(to.x, to.z, a, 0.2, sd * 0.25), d = K.decal(hoofTex(), q.x, q.z, { w: 0.4, h: 0.4, rot: a + Math.PI, c: 0x2a2030, e: 0xd0c0ff, a: 0.8, ov: 0.6 }); K.put(d, 1, (k) => K.alpha(d, 0.8 * (1 - k))); }
        K.spray(to.x, 0.2, to.z, { n: 6, cell: 'smoke', color: 0xc8c0d8, speed: 1.6, size: 0.6, size1: 1.2, life: 0.45, alpha: 0.35, blend: 1, up: 0.2 }); });
    },
    puff() { }
  };

  /* ═════════ ᛒ 樺樹:兩根樺樹嫩枝從腳邊往上舒展,葉脈光絲回到身上;回完葉子自然散去 ═════════ */
  const birchGeo = (v) => D.K.geo('birch:' + v, () => { const T = T3(), pts = [];
    for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push(new T.Vector3((v ? 1 : -1) * (0.25 + t * 0.2 + Math.sin(t * 3) * 0.1), t * 1.5, Math.cos(t * 4 + v) * 0.08)); }
    return D.K.taper(pts, 0.06, 0.015, 14, 5); });
  S.berkano = {
    puff() {
      const K = D.K, G = K.G(), g = K.group();
      const bark = K.solid({ c: 0xe8e4d8, e: 0xd8ffc0, rim: 0.5, ns: 9 });
      const leafM = K.solid({ c: 0x70b048, e: 0xe0ffb0, rim: 0.8, glow: 0.3, side: THREE.DoubleSide });
      const stems = [0, 1].map(v => { const m = K.mesh(birchGeo(v), bark); m.scale.y = 0.01; g.add(m); return m; });
      const leaves = [];
      for (let i = 0; i < K.n(10); i++) { const v = i % 2, t = 0.35 + (i >> 1) / 5 * 0.65, l = K.mesh(D.P.leafGeo(), leafM, { s: 2.2 }); l.position.set((v ? 1 : -1) * (0.25 + t * 0.2), t * 1.5, 0); l.rotation.set(Math.random(), Math.random() * TAU, 0); l.userData.t = t; l.scale.setScalar(0.01); g.add(l); leaves.push(l); }
      g.scale.setScalar(1.5);
      F.follow(g, 1.4, F.heroPos, (k, dt, it, o, t) => {
        const gr = K.ease.out(K.clamp(t / 0.45, 0, 1));
        stems.forEach(m => { m.scale.y = Math.max(0.01, gr); });
        leaves.forEach(l => { const s = 2.2 * K.clamp((gr - l.userData.t * 0.7) * 3, 0, 1); l.scale.setScalar(Math.max(0.01, s)); l.rotation.y += dt; });
        K.U(g, 'uDis', K.seg(k, 0.7, 1));
        if (t > 0.3 && t < 0.9 && Math.random() < 0.5) { const a = Math.random() * TAU; K.p({ x: G.p.x + Math.sin(a) * 0.4, y: 1.4, z: G.p.z + Math.cos(a) * 0.4, vx: -Math.sin(a) * 0.6, vy: -1.2, vz: -Math.cos(a) * 0.6, cell: 'dot', color: 0xd8ffb0, color1: 0x60c040, size: 0.18, size1: 0.04, life: 0.5 }); }
        if (k > 0.75 && Math.random() < 0.4) K.p({ x: G.p.x + (Math.random() - 0.5), y: 1 + Math.random(), z: G.p.z + (Math.random() - 0.5), vx: (Math.random() - 0.5), vy: -0.4, vz: (Math.random() - 0.5), cell: 'leaf', color: 0xc8f090, color1: 0x80b050, size: 0.25, size1: 0.1, life: 0.8, spin: 3 });
      });
    }
  };

  /* ═════════ ᛞ 黎明:兩個三角連成曙光符記,由內往外掃掉異常印、留下一層薄護盾;低亮的橙白地平線一閃 ═════════ */
  S.dagaz = {
    puff() {
      const K = D.K, G = K.G(), h = K.hero();
      const gl = sigil(runeTex('dagaz', { key: 'd' }), h.x, h.z, 0.5, { c: 0x603010, e: 0xfff4d0, a: 1, ov: 0.45 });
      K.put(gl, 0.5, (k) => { gl.position.set(G.p.x, 0.07, G.p.z); const s = 0.8 + 2.6 * K.ease.out(k); gl.scale.set(s, 1, s); K.alpha(gl, 1 - k); });
      F.ring(h.x, h.z, 2.2, { c: 0xff9040, e: 0xfff8e0, life: 0.4, ov: 0.25 });
      const hz = K.board(D.P.lineTex(), { c: 0xff8a30, e: 0xfff6e0, ov: 0.2, w: 0.2, h: 4 });
      K.put(hz, 0.3, (k) => { hz.position.set(G.p.x, 0.8, G.p.z); K.face(hz); hz.rotateZ(Math.PI / 2); hz.scale.set(0.14 * (1 - k), 1 + 5 * K.ease.out(k), 1); K.alpha(hz, 1 - k); });
      const sh = K.mesh(K.geo('shieldS', () => new (T3().SphereGeometry)(0.85, 20, 14)), K.glow({ c: 0xffb060, e: 0xfff8e0, a: 0, ov: 0.25, core: 0.02 }));
      F.follow(sh, 1.3, F.heroPos, (k) => { sh.position.y = 0.75; K.alpha(sh, 0.6 * Math.min(1, k * 8) * (1 - K.seg(k, 0.6, 1))); });
    }
  };

  /* ═════════ 金幣雨:鑄幣符文雲打開,硬幣照重力落下(半空就化掉,不會被當成可撿的金幣);真的命中點才跳金屑 ═════════ */
  S.goldRain = {
    zone(z) {
      const K = D.K, P = D.P, g = K.group(); g.position.set(z.x, 5.2, z.z);
      const cloud = K.board(runeTex('fehu', { ring: true, key: 'c' }), { c: 0x6a4a10, e: 0xffe8a0, ov: 0.45, w: 2.2, h: 2.2 }); g.add(cloud);
      const coinM = K.solid({ c: 0xd8a030, e: 0xffe080, h: 0xfff6d0, metal: 1, rim: 0.7, glow: 0.15 });
      K.put(g, (z.max || 3) + 0.5, (k, dt, it, o, t) => {
        const live = zoneAlive(z); if (!live && it._e == null) it._e = t;
        const f = it._e == null ? K.clamp(t / 0.3, 0, 1) : 1 - (t - it._e) / 0.4; if (f <= 0) { it.dead = true; return; }
        K.face(cloud); cloud.rotateZ(t * 0.5); K.alpha(cloud, f * 0.8);
        if (Math.random() < dt * 20 * f) K.p({ x: z.x + (Math.random() - 0.5) * z.r * 2, y: 5.4, z: z.z + (Math.random() - 0.5) * z.r * 2, vx: 0, vy: 0, vz: 0, cell: 'smoke', color: 0x9a7a40, size: 1.4, size1: 2.2, life: 0.8, alpha: 0.3, blend: 1 });
        if (live && Math.random() < dt * 12) {
          const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * z.r, c = K.mesh(coinGeo(), coinM, { s: 0.55 }), sx = z.x + Math.sin(a) * d, sz = z.z + Math.cos(a) * d, spin = Math.random() * 10;
          K.put(c, 0.42, (kk, dd, ii, oo, tt) => { c.position.set(sx, 5 - 9 * tt * tt * 3.3, sz); c.rotation.set(tt * spin, tt * 14, 0); K.U(c, 'uDis', K.seg(kk, 0.75, 1)); });
        }
      });
    },
    puff(x, z) {
      const K = D.K;
      K.spray(x, 0.4, z, { n: 6, cell: 'shard', color: 0xfff0a0, color1: 0xc08020, speed: 3.5, size: 0.18, size1: 0.05, life: 0.35, grav: -12, spin: 10, blend: 1, up: 1 });
      K.p({ x, y: 0.3, z, cell: 'flare', color: 0xffe090, size: 0.7, size1: 0.2, life: 0.1 });
      const d = K.decal(K.ringTex(), x, z, { r: 0.4, c: 0xc08020, e: 0xfff0b0, a: 0.8, ov: 0.3 }); K.put(d, 0.25, (k) => { d.scale.set(0.6 + k * 1.2, 1, 0.6 + k * 1.2); K.alpha(d, 1 - k); });
    },
    hit() { }, shock() { }
  };

  /* ═════════ 財富領域:六塊鑲著財富符文的金邊界碑圍出商道;站在裡面腳下有護光,場內掉落的金幣頭上有光標 ═════════ */
  const roadTex = () => canvasTex('goldRoad', 512, 512, (g, W) => {
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 10; g.beginPath(); g.arc(W / 2, W / 2, W * 0.46, 0, TAU); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.arc(W / 2, W / 2, W * 0.38, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(120,255,0,0.8)';
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; g.beginPath(); g.ellipse(W / 2 + Math.cos(a) * W * 0.42, W / 2 + Math.sin(a) * W * 0.42, 10, 5, a + Math.PI / 2, 0, TAU); g.fill(); }
  });
  S.wealthField = {
    zone(z) {
      const K = D.K, G = K.G();
      const guard = K.decal(K.ringTex(), z.x, z.z, { r: 0.6, c: 0xc08020, e: 0xfff0b0, a: 0, ov: 0.3 });
      K.put(guard, (z.max || 6) + 0.4, (k, dt, it, o, t) => { const inside = zoneAlive(z) && Math.hypot(G.p.x - z.x, G.p.z - z.z) < z.r; guard.position.set(G.p.x, 0.07, G.p.z); const a = guard.material.uniforms.uA.value; K.alpha(guard, a + ((inside ? 0.7 : 0) - a) * Math.min(1, dt * 8)); guard.rotation.y = t; });
      const tags = new Map();
      territory(z, { n: 6, a0: 0, rune: 'fehu', e: 0xffd860, wc: 0xd8a020, fc: 0x402808, floor: roadTex(), s: 0.75, c: 0x6a5a40, spin: -0.15,
        upd: (t, vis, live) => {
          if (!live) return;
          (G.pickups || []).forEach(p => {
            if (p.kind !== 'gold' || tags.has(p) || Math.hypot(p.x - z.x, p.z - z.z) > z.r) return;
            const b = K.board(D.P.lineTex(), { c: 0xffa020, e: 0xfff8d0, ov: 0.2, w: 0.25, h: 1.4 }); tags.set(p, b);
            K.put(b, 6, (k, dt, it) => { if (G.pickups.indexOf(p) < 0 || !zoneAlive(z)) { it.dead = true; return; } b.position.set(p.x, 1.0, p.z); K.face(b); K.alpha(b, 0.5 + 0.3 * Math.sin(k * 40)); });
          });
        } });
    },
    hit() { }
  };

  /* ═════════ 大地的絕對領地(大招):厚重石碑環立成祖地王座,中間岩盤先沉再抬;守護光層正好維持無敵那兩秒 ═════════ */
  S.earthDomain = {
    cast(G) {
      const K = D.K, h = K.hero();
      const guard = K.mesh(K.geo('shieldS', () => new (T3().SphereGeometry)(0.85, 20, 14)), K.glow({ c: 0xd89a30, e: 0xfff0c0, a: 0, ov: 0.3, core: 0.05 }));
      F.follow(guard, 2.4, F.heroPos, (k, dt, it, o, t) => { guard.position.y = 0.8; const on = G.p.invuln > 0; K.alpha(guard, on ? 0.75 * Math.min(1, t * 6) : Math.max(0, guard.material.uniforms.uA.value - dt * 4)); guard.scale.setScalar(1 + Math.sin(t * 5) * 0.03); if (!on && t > 0.5 && guard.material.uniforms.uA.value <= 0) it.dead = true; });
      /* 中央岩盤:沉降 → 上抬 */
      const disc = K.mesh(K.geo('bedrock', () => { const c = new (T3().CylinderGeometry)(2.3, 2.6, 0.5, 14, 1); c.translate(0, -0.25, 0); return jitter(c); }), stoneMat(0xffc860, { c: 0x7a6e60, rim: 0.3 }));
      disc.position.set(h.x, 0, h.z);
      K.put(disc, 1.6, (k, dt, it, o, t) => { disc.position.y = t < 0.15 ? -0.35 * K.ease.out(t / 0.15) : -0.35 + 0.5 * K.ease.back(K.clamp((t - 0.15) / 0.25, 0, 1)) - 0.15 * K.seg(t, 1.0, 1.6) * 2; disc.material.uniforms.uGlow.value = 0.25 * Math.max(0, 1 - t * 3); K.U(disc, 'uDis', K.seg(k, 0.7, 1)); });
      K.later(0.15, () => { K.spray(h.x, 0.3, h.z, { n: 16, cell: 'shard', color: 0xb8a080, color1: 0x4a3a2a, speed: 7, size: 0.35, life: 0.6, grav: -14, blend: 1, up: 0.8 }); K.shake(0.4); K.stop(0.06); });
    },
    shock(x, z, r) { if (r < 4) return; const K = D.K; F.ring(x, z, r, { c: 0x8a6a40, e: 0xffe0a0, life: 0.45, ov: 0.4 }); for (let i = 0; i < K.n(10); i++) { const a = i / 10 * TAU; K.p({ x: x + Math.sin(a) * r * 0.95, y: 0.3, z: z + Math.cos(a) * r * 0.95, vx: Math.sin(a), vy: 0.6, vz: Math.cos(a), cell: 'smoke', color: 0x9a8a70, size: 1.2, size1: 2.4, life: 0.8, alpha: 0.4, blend: 1 }); } },
    spike(x, z) { const st = D.state('earthDomain'), i = st.n++; const G = D.K.G(); F.spike(x, z, { kind: 'stele', s: 1.35, hold: 2.3, rune: ['othala', 'algiz', 'thurisaz', 'uruz', 'fehu'][i % 5], re: 0xffc860, glowT: 1.2, tilt: 0, ry: Math.atan2(G.p.x - x, G.p.z - z) }); return true; },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 4, cell: 'shard', color: 0xd8c098, color1: 0x5a4a3a, speed: 4, size: 0.25, life: 0.4, grav: -12, blend: 1 }); }
  };

  /* ═════════ 絕對零度:冰輪從前方扇面蔓延凝霜;打中的怪包一層冰殼,冰殼碎掉的那一刻就是解凍 ═════════ */
  const frostWheel = () => canvasTex('frostWheel', 512, 512, (g, W) => {
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { g.save(); g.translate(W / 2, W / 2); g.rotate(i / 12 * TAU); g.lineWidth = 8; g.beginPath(); g.moveTo(0, W * 0.08); g.lineTo(0, W * 0.46); g.stroke();
      g.lineWidth = 5; for (let j = 1; j < 4; j++) { const y = W * (0.12 + j * 0.09); g.beginPath(); g.moveTo(0, y); g.lineTo(W * 0.05, y + W * 0.05); g.moveTo(0, y); g.lineTo(-W * 0.05, y + W * 0.05); g.stroke(); } g.restore(); }
    g.lineWidth = 6; g.strokeStyle = 'rgba(80,255,0,0.8)'; g.beginPath(); g.arc(W / 2, W / 2, W * 0.46, 0, TAU); g.stroke();
  });
  S.absZero = {
    shock(x, z, r) {
      const K = D.K, G = K.G(), a = Math.atan2(x - G.p.x, z - G.p.z), L = Math.hypot(x - G.p.x, z - G.p.z);
      const fan = K.mesh(K.sectorGeo(L + r * 0.4, 0.9), K.flat(D.P.iceCrackTex(), { c: 0x4a90d0, e: 0xf0ffff, a: 0, ov: 0.4 }), { ro: 6 });
      fan.position.set(G.p.x, 0.05, G.p.z); fan.rotation.y = a;
      K.put(fan, 1.2, (k, dt, it, o, t) => { fan.material.uniforms.uFill.value = 1; K.alpha(fan, K.clamp(t / 0.1, 0, 1) * 0.6 * (1 - K.seg(k, 0.5, 1))); });
      const wh = K.decal(frostWheel(), x, z, { r: 0.3, c: 0x6aa8e0, e: 0xffffff, a: 1, ov: 0.5 });
      K.put(wh, 2.2, (k, dt, it, o, t) => { const s = r * 2 * K.ease.out(K.clamp(t / 0.2, 0, 1)); wh.scale.set(s, 1, s); wh.rotation.y = t * 0.3; K.alpha(wh, 0.9 * (1 - K.seg(k, 0.75, 1))); });
      F.ring(x, z, r, { c: 0x80c8ff, e: 0xffffff, life: 0.35 });
      K.p({ x, y: 0.5, z, cell: 'smoke', color: 0xe8f6ff, size: r * 1.4, size1: r * 2.4, life: 0.8, alpha: 0.4, blend: 1 });
      K.shake(0.2); K.light(x, z, 0xa8e0ff, 1.6, 0.3);
    },
    hit(e) { const G = D.K.G(); if ((e._azT || -9) === G.time) return; e._azT = G.time; F.shell(e, { dur: 2, s: 1.45, a: 0.85, ov: 0.6 }); },
    puff() { }
  };

  /* ═════════ 地刺冰霜:地縫先冒冷霧,再頂起棱柱冰刺;被緩速的怪身上附一層細霜 ═════════ */
  S.frostSpike = {
    spike(x, z) {
      const K = D.K;
      K.p({ x, y: 0.15, z, vx: 0, vy: 0.3, vz: 0, cell: 'smoke', color: 0xe8f8ff, size: 0.6, size1: 1.6, life: 0.6, alpha: 0.45, blend: 1, fadeIn: 0.02 });
      const c = K.decal(D.P.iceCrackTex(), x, z, { r: 0.6, rot: Math.random() * TAU, c: 0x4a90d0, e: 0xf0ffff, a: 0.9, ov: 0.5 }); K.put(c, 1.1, (k) => K.alpha(c, 0.9 * (1 - K.seg(k, 0.5, 1))));
      F.spike(x, z, { kind: 'ice', s: 1.0 + Math.random() * 0.2, hold: 0.45, tilt: 0.2 });
      return true;
    },
    hit(e) {
      const K = D.K, G = K.G(); if ((e._fsT || -9) > G.time - 2.5) return; e._fsT = G.time;
      const d = K.decal(K.ringTex(), e.x, e.z, { r: (e.r || 0.5) + 0.3, c: 0x80c0ff, e: 0xffffff, a: 0.5, ov: 0.35 });
      F.follow(d, 3, K.trackE(e), (k, dt, it, o, t, f) => { d.position.y = 0.06; K.alpha(d, 0.5 * f * (1 - K.seg(k, 0.85, 1))); if (Math.random() < dt * 5) K.p({ x: d.position.x + (Math.random() - 0.5) * 0.6, y: K.eh(e) + Math.random() * 0.4, z: d.position.z + (Math.random() - 0.5) * 0.6, vx: 0, vy: -0.3, vz: 0, cell: 'snow', color: 0xffffff, size: 0.18, size1: 0.04, life: 0.5 }); });
    },
    shock() { }
  };

  /* ═════════ 末日寒冬暴風雪(大招):冰晶風眼與低亮旋雪,邊界清楚;每秒傷害只在命中處切出冰痕,易傷有專用圖記 ═════════ */
  S.blizzard = {
    zone(z) {
      const K = D.K, g = K.group(); g.position.set(z.x, 0, z.z);
      const wall = K.mesh(K.geo('wallCyl', () => { const c = new (T3().CylinderGeometry)(1, 1, 1, 48, 1, true); c.translate(0, 0.5, 0); return c; }), K.glow({ c: 0x8ab8e0, e: 0xffffff, a: 0, ov: 0.2, core: 0.03 }), { ro: 8 });
      wall.scale.set(z.r, 2.4, z.r); g.add(wall);
      const edge = K.decal(K.ringTex(), 0, 0, { r: z.r, c: 0x6aa0d0, e: 0xffffff, a: 0, ov: 0.4 }); g.add(edge);
      const eye = K.decal(frostWheel(), 0, 0, { r: 1.2, c: 0x6aa0d0, e: 0xffffff, a: 0, ov: 0.4 }); g.add(eye);
      K.put(g, (z.max || 5) + 0.6, (k, dt, it, o, t) => {
        const live = zoneAlive(z); if (!live && it._e == null) it._e = t;
        const f = it._e == null ? K.clamp(t / 0.4, 0, 1) : 1 - (t - it._e) / 0.5; if (f <= 0) { it.dead = true; return; }
        K.alpha(wall, 0.28 * f); wall.material.uniforms.uT.value = t * 3; wall.rotation.y = t * 1.6;
        K.alpha(edge, 0.7 * f); K.alpha(eye, 0.6 * f); eye.rotation.y = -t * 2;
        for (let q = 0; q < 2; q++) if (Math.random() < dt * 30 * f) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * z.r; K.p({ x: z.x + Math.sin(a) * d, y: 0.3 + Math.random() * 2, z: z.z + Math.cos(a) * d, vx: Math.cos(a) * 4, vy: -0.5, vz: -Math.sin(a) * 4, cell: 'snow', color: 0xffffff, size: 0.22, size1: 0.08, life: 0.7 }); }
      });
    },
    hit(e) {
      const K = D.K, G = K.G();
      const a = Math.random() * TAU, c = K.decal(D.P.lineTex(), e.x, e.z, { w: 0.18, h: 1.4, rot: a, c: 0x4a90d0, e: 0xffffff, a: 0.9, ov: 0.5 }), c2 = K.decal(D.P.lineTex(), e.x, e.z, { w: 0.14, h: 1.1, rot: a + 1.2, c: 0x4a90d0, e: 0xffffff, a: 0.9, ov: 0.5 });
      [c, c2].forEach(d => K.put(d, 0.9, (k) => K.alpha(d, 0.9 * (1 - k))));
      if ((e._bzI || -9) < G.time - 1.1) { e._bzI = G.time; F.icon(e, iconTex('vuln'), { dur: 1.2, c: 0x6aa0e0, e: 0xffffff, w: 0.6 }); }
    },
    puff() { }, shock() { }
  };

  /* ═════════ 命運突刺暴劫(大招):八方符文尖刺依序破土 → 外圈收攏 → 中心巨刺迸出;三段輪廓都不一樣 ═════════ */
  S.fateSpikes = {
    cast(G) {
      const K = D.K, h = K.hero(), t3 = ArcCast.T.fateSpikes[2];
      const seal = sigil(runeTex('perthro', { ring: true, key: 'f' }), h.x, h.z, 3, { c: 0x200a30, e: 0xd0b0ff, a: 0, ov: 0.45 });
      K.put(seal, t3 + 0.6, (k, dt, it, o, t) => { seal.rotation.y = t * 0.6; K.alpha(seal, 0.6 * K.clamp(t / 0.2, 0, 1) * (1 - K.seg(t, t3 + 0.1, t3 + 0.6))); });
      K.later(t3, () => {
        const m = F.spike(h.x, h.z, { kind: 'rune', s: 2.6, hold: 0.7, tilt: 0, rune: 'perthro', re: 0xe8d0ff, glowT: 1.5, dn: 14 });
        F.ring(h.x, h.z, 3, { c: 0x6a30c0, e: 0xf0e0ff, life: 0.4 });
        K.p({ x: h.x, y: 1.5, z: h.z, cell: 'flare', color: 0xe0c8ff, size: 3.4, size1: 0.6, life: 0.2 });
        K.light(h.x, h.z, 0xb090ff, 2, 0.35); K.shake(0.45); K.stop(0.07);
      });
    },
    spike(x, z) {
      const K = D.K, st = D.state('fateSpikes'), G = K.G(), t = G.time - (st.t0 || G.time);
      const cx = st.cx == null ? (st.cx = G.p.x) : st.cx, cz = st.cz == null ? (st.cz = G.p.z) : st.cz;
      const toC = Math.atan2(cx - x, cz - z);
      if (t < 0.3) F.spike(x, z, { kind: 'rune', s: 0.75, hold: 0.25, tilt: -0.3, ry: toC, quiet: Math.random() < 0.5 });
      else F.spike(x, z, { kind: 'rock', s: 1.0, hold: 0.3, tilt: 0.55, ry: toC, c: 0x4a3c58, e: 0xc8a0ff, quiet: Math.random() < 0.5 });
      return true;
    },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 4, cell: 'shard', color: 0xe0d0ff, color1: 0x4a3060, speed: 4, size: 0.25, life: 0.35, grav: -10, blend: 1 }); }
  };

  /* ═════════ 烈火戰車:輪軸與火焰戰車貼著主角衝出;兩個輪子留下灼熱車轍,路徑燒的那三秒炭紋一跳一亮再熄 ═════════ */
  const wheelGeo = () => D.K.geo('chWheel', () => { const T = T3(), K = D.K, parts = [new T.TorusGeometry(0.55, 0.07, 6, 22)];
    for (let i = 0; i < 6; i++) { const s = new T.BoxGeometry(0.05, 1.05, 0.05); s.rotateZ(i / 6 * Math.PI); parts.push(s); }
    const hub = new T.CylinderGeometry(0.12, 0.12, 0.2, 8); hub.rotateX(Math.PI / 2); parts.push(hub);
    const g = K.merge(parts); g.rotateY(Math.PI / 2); return g; });
  S.fireChariot = {
    cast(G, ctx) {
      const K = D.K, a = aimOf(G, ctx), st = D.state('fireChariot'); st.a = a;
      const g = K.group(); g.rotation.y = a;
      const wm = K.solid({ c: 0x5a3a20, e: 0xff8a30, h: 0xffd8a0, metal: 0.6, glow: 0.5 });
      const wheels = [-1, 1].map(sd => { const w = K.mesh(wheelGeo(), wm); w.position.set(sd * 0.75, 0.58, -0.1); g.add(w); return w; });
      const prow = K.mesh(K.geo('prow', () => { const c = new (T3().ConeGeometry)(0.55, 0.9, 5); c.rotateX(Math.PI / 2); c.translate(0, 0.7, 0.55); return c; }), K.glow({ c: 0xff5010, e: 0xffe0a0, a: 0.9, ov: 0.35, core: 0.5 }));
      g.add(prow);
      let dist = 0, lx = G.p.x, lz = G.p.z;
      F.follow(g, 0.62, F.heroPos, (k, dt, it, o, t) => {
        dist += Math.hypot(G.p.x - lx, G.p.z - lz); lx = G.p.x; lz = G.p.z;
        wheels.forEach(w => { w.rotation.x = dist / 0.55; });
        const out = K.seg(t, 0.4, 0.62); K.U(g, 'uDis', out);
        if (t < 0.42) for (let q = 0; q < 2; q++) K.p({ x: G.p.x + (Math.random() - 0.5) * 1.2, y: 0.5 + Math.random() * 0.6, z: G.p.z + (Math.random() - 0.5) * 1.2, vx: -Math.sin(a) * 3, vy: 1.4, vz: -Math.cos(a) * 3, cell: 'flame', color: 0xffe0a0, color1: 0xff3a08, size: 0.8, size1: 0.1, life: 0.35 });
      });
      K.later(0.38, () => { K.flash(G.p.x, 0.8, G.p.z, 0xff8030, 2, 0.15); K.spray(G.p.x, 0.6, G.p.z, { n: 10, cell: 'flame', color: 0xffe0a0, color1: 0xff3a08, speed: 4, size: 0.6, size1: 0.05, life: 0.4 }); K.shake(0.2); });
    },
    zone(z) {
      const K = D.K, st = D.state('fireChariot'), a = st.a || 0, g = K.group(); g.position.set(z.x, 0, z.z); g.rotation.y = a;
      const ruts = [-0.75, 0.75].map(sd => { const d = K.decal(D.P.crackTex(9), sd, 0, { w: 0.28, h: 0.95, c: 0x2a1008, e: 0xff7020, a: 1, ov: 0.7, scroll: 1.2 }); g.add(d); return d; });
      z._cp = 0;
      K.put(g, (z.max || 3) + 0.5, (k, dt, it, o, t) => {
        const live = zoneAlive(z); if (!live && it._e == null) it._e = t;
        z._cp = Math.max(0, z._cp - dt * 2.5);
        const f = it._e == null ? 1 : 1 - (t - it._e) / 0.4; if (f <= 0) { it.dead = true; return; }
        const heat = K.clamp(1 - t / (z.max || 3), 0, 1) * 0.7 + z._cp * 0.6;
        ruts.forEach(d => { d.material.uniforms.uE.value.setHex(K.mix(0x401008, 0xffa040, heat)); K.alpha(d, f); });
        if (live && Math.random() < dt * 4) K.p({ x: z.x + (Math.random() - 0.5), y: 0.2, z: z.z + (Math.random() - 0.5), vx: 0, vy: 1.4, vz: 0, cell: 'flame', color: 0xffd080, color1: 0xff3010, size: 0.4, size1: 0.05, life: 0.4 });
      });
    },
    tick(z) { z._cp = 1; },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xffb050, size: 1.0, size1: 0.2, life: 0.12 }); K.spray(e.x, K.eh(e), e.z, { n: 4, cell: 'flame', color: 0xffe0a0, color1: 0xff3a08, speed: 3, size: 0.4, size1: 0.05, life: 0.3 }); },
    shock() { }
  };

  /* ═════════ 曜日護盾:圓盾中心嵌曜日輪、背後半透明日冕;擋下那一次傷害時盾瓣破開;被致盲的怪頭上有日食記號 ═════════ */
  const sunWheelTex = () => runeTex('sowilo', { ring: true, key: 'sw', extra: (g, W) => { g.strokeStyle = 'rgba(120,255,0,0.9)'; g.lineWidth = W * 0.03; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * W * 0.36, W / 2 + Math.sin(a) * W * 0.36); g.lineTo(W / 2 + Math.cos(a) * W * 0.47, W / 2 + Math.sin(a) * W * 0.47); g.stroke(); } } });
  S.sunShield = {
    cast(G) {
      const K = D.K, P = D.P, g = K.group();
      const disc = K.mesh(K.geo('shieldDisc', () => { const c = new (T3().CylinderGeometry)(0.62, 0.62, 0.08, 28); c.rotateX(Math.PI / 2); return c; }), K.solid({ c: 0xc89030, e: 0xfff0b0, h: 0xffffff, metal: 1, rim: 0.8, glow: 0.2 }));
      const face = K.board(sunWheelTex(), { c: 0x804010, e: 0xffffff, ov: 0.7, w: 1.15, h: 1.15 }); face.position.z = 0.05;
      const cor = K.board(P.sunTex(), { c: 0xff7010, e: 0xfff0b0, ov: 0.25, w: 2.4, h: 2.4 }); cor.position.z = -0.1;
      const sg = K.group(); sg.add(cor); sg.add(disc); sg.add(face); g.add(sg);
      F.follow(g, 6.3, F.heroPos, (k, dt, it, o, t, f) => {
        const on = G.p.buffs.some(b => b.id === 'sunShield');
        if (!on && it._b == null) { it._b = t; if (t < 5.9) { F.shards(g.position.x, 1.1, g.position.z, { n: 14, color: 0xfff0b0, color1: 0xc08020, speed: 6, size: 0.4 }); K.p({ x: g.position.x, y: 1.1, z: g.position.z, cell: 'flare', color: 0xfff0c0, size: 2, size1: 0.4, life: 0.18 }); } }
        const out = it._b == null ? 0 : K.clamp((t - it._b) / 0.2, 0, 1); if (out >= 1) { it.dead = true; return; }
        const fa = G.p.face; sg.position.set(Math.sin(fa) * 0.75, 1.05 + Math.sin(t * 3) * 0.05, Math.cos(fa) * 0.75); K.face(sg);
        cor.rotation.z = t * 0.7; face.rotation.z = -t * 0.3;
        K.U(sg, 'uDis', (1 - K.clamp(t / 0.2, 0, 1)) * 0.9 + out);
      });
    },
    shock(x, z, r) {
      const K = D.K, G = K.G();
      F.ring(x, z, r, { c: 0xffa030, e: 0xfffae0, life: 0.35, ov: 0.25 });
      K.p({ x, y: 1, z, cell: 'flare', color: 0xfff0c0, size: 3, size1: 0.6, life: 0.16 });
      (G.enemies || []).forEach(e => { if (Math.hypot(e.x - x, e.z - z) < r) F.icon(e, iconTex('eclipse'), { dur: 2, c: 0x402008, e: 0xffd060, w: 0.62 }); });
    },
    hit() { }
  };

  /* ═════════ 戰神狂暴怒火(大招):神格戰冠、雙臂符文鎧與短火披風上身;六秒增幅期間符紋低亮,到期鎧紋退去 ═════════ */
  const crownGeo = () => D.K.geo('wcrown', () => { const T = T3(), K = D.K, parts = [new T.TorusGeometry(0.3, 0.045, 6, 20)];
    parts[0].rotateX(Math.PI / 2); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, c = new T.ConeGeometry(0.05, i % 2 ? 0.22 : 0.36, 4); c.translate(Math.sin(a) * 0.3, 0.14, Math.cos(a) * 0.3); parts.push(c); } return K.merge(parts); });
  S.berserk = {
    cast(G) {
      const K = D.K, P = D.P, g = K.group();
      const crown = K.mesh(crownGeo(), K.solid({ c: 0xe0a040, e: 0xffc070, h: 0xffffff, metal: 1, glow: 0.6, rim: 1.2 }), { y: 1.9 });
      g.add(crown);
      const bands = [0.75, 1.05].map((y, i) => { const b = K.mesh(K.geo('band', () => { const t = new (T3().TorusGeometry)(0.55, 0.03, 5, 32); t.rotateX(Math.PI / 2); return t; }), K.glow({ c: 0xff4020, e: 0xffe0b0, a: 0.8, ov: 0.25, core: 1 }), { y, s: 1.15 }); g.add(b); return b; });
      const runes = [0, 1, 2].map(i => { const r = F.rune('tiwaz', { e: 0xffa060, c: 0x401008, glow: 1, s: 0.22 }); g.add(r); return r; });
      const cape = K.glow({ c: 0xff3010, e: 0xffc050, a: 0.85, ov: 0.4, core: 0.5 });
      const flames = [0, 1, 2, 3].map(i => { const m = K.mesh(P.flameBladeGeo(), cape); m.rotation.order = 'YXZ'; g.add(m); return m; });
      F.follow(g, 6.3, F.heroPos, (k, dt, it, o, t, f) => {
        const on = G.p.buffs.some(b => b.id === 'berserk'); if (!on && it._b == null) it._b = t;
        const out = it._b == null ? 0 : K.clamp((t - it._b) / 0.4, 0, 1); if (out >= 1) { it.dead = true; return; }
        const inK = K.clamp(t / 0.3, 0, 1), fa = G.p.face;
        crown.rotation.y = t * 0.8; crown.scale.setScalar(1.7 * K.ease.back(inK));
        bands.forEach((b, i) => { b.rotation.y = t * (i ? -1 : 1); K.alpha(b, (0.8 + 0.2 * Math.sin(t * 6 + i)) * inK * (1 - out)); });
        runes.forEach((r, i) => { const a = t * 1.2 + i / 3 * TAU; r.position.set(Math.sin(a) * 0.58, 0.9, Math.cos(a) * 0.58); r.rotation.y = a; });
        flames.forEach((m, i) => { m.position.set(Math.sin(fa + Math.PI + (i - 1.5) * 0.35) * 0.35, 0.55, Math.cos(fa + Math.PI + (i - 1.5) * 0.35) * 0.35); m.rotation.set(0.9, fa + Math.PI, 0, 'YXZ'); m.scale.set(1.6, 1.6 * (0.8 + 0.3 * Math.sin(t * 14 + i)), 1.6); });
        K.U(g, 'uDis', (1 - inK) * 0.8 + out);
      });
    },
    shock(x, z, r) { const K = D.K; F.ring(x, z, r, { c: 0xff3010, e: 0xffd0a0, life: 0.3 }); K.spray(x, 0.6, z, { n: 12, cell: 'flame', color: 0xffe0a0, color1: 0xff2a08, speed: 5, size: 0.6, size1: 0.05, life: 0.35 }); K.shake(0.2); }
  };

  /* ═════════ 風之軌跡:風符沿前進軌跡編成羽流;每半秒真的推擊時,主角周圍短擴一圈風帶(尾流本身不算傷害區) ═════════ */
  S.windTrail = {
    cast(G) {
      const K = D.K, fm = K.solid({ c: 0xe0f8f0, e: 0xffffff, rim: 1.2, glow: 0.25 });
      let last = { x: G.p.x, z: G.p.z };
      const g = K.group();
      F.follow(g, 4.1, F.heroPos, (k, dt) => {
        const d = Math.hypot(G.p.x - last.x, G.p.z - last.z);
        if (d > 0.4) {
          const a = Math.atan2(G.p.x - last.x, G.p.z - last.z);
          for (const sd of [-1, 1]) { const q = K.at(last.x, last.z, a, 0, sd * 0.3), m = K.mesh(featherGeo(), fm, { s: 0.8 });
            m.position.set(q.x, 0.5, q.z); m.rotation.set(1.2, a + Math.PI, sd * 0.4, 'YXZ');
            K.put(m, 0.6, (kk) => { m.position.y = 0.5 + kk * 0.3; K.U(m, 'uDis', kk); }); }
          K.p({ x: last.x, y: 0.6, z: last.z, vx: 0, vy: 0.2, vz: 0, cell: 'wisp', color: 0xe8fff8, color1: 0x80c8b0, size: 0.9, size1: 0.2, life: 0.4, rot: a, alpha: 0.6 });
          last = { x: G.p.x, z: G.p.z };
        }
      });
    },
    shock(x, z, r) {
      const K = D.K;
      F.ring(x, z, r, { c: 0x60b8a0, e: 0xf0fff8, life: 0.28, r0: 0.6, ov: 0.2 });
      for (let i = 0; i < K.n(8); i++) { const a = i / 8 * TAU + Math.random() * 0.3; K.p({ x: x + Math.sin(a) * 0.7, y: 0.5, z: z + Math.cos(a) * 0.7, vx: Math.sin(a) * r * 4, vy: 0, vz: Math.cos(a) * r * 4, cell: 'wisp', color: 0xffffff, color1: 0x80c8b0, size: 0.8, size1: 0.2, life: 0.25, rot: a + Math.PI / 2 }); }
    },
    hit(e) { const K = D.K; K.p({ x: e.x, y: 0.25, z: e.z, cell: 'smoke', color: 0xc8b898, size: 0.6, size1: 1.2, life: 0.4, alpha: 0.3, blend: 1 }); }
  };

  /* ═════════ 連鎖風暴交響曲(大招):三束雷雲依序落雷,第一道纖細、第二道分叉、第三道最飽滿;每道鏈雷都連到真的跳轉目標 ═════════ */
  S.stormSym = {
    cast(G) {
      const K = D.K, h = K.hero(), TT = ArcCast.T.stormSym;
      TT.forEach((tt, i) => {
        const g = K.group(); g.position.set(h.x + (i - 1) * 1.6, 6.2, h.z - 2.5);
        K.put(g, tt + 0.7, (k, dt, it, o, t) => { if (Math.random() < dt * 16) K.p({ x: g.position.x + (Math.random() - 0.5) * 2.4, y: 6.2 + Math.random() * 0.4, z: g.position.z + (Math.random() - 0.5) * 1.4, vx: 0, vy: 0, vz: 0, cell: 'cloud', color: t > tt - 0.1 && t < tt + 0.15 ? 0xd8e0ff : 0x50587a, size: 1.6 + i * 0.4, size1: 2.4 + i * 0.4, life: 0.6, alpha: 0.6, blend: 1 }); });
      });
    },
    zap(x1, y1, z1, x2, y2, z2) {
      const K = D.K, G = K.G(), st = D.state('stormSym'), t = G.time - (st.t0 || G.time), TT = ArcCast.T.stormSym;
      const k = t < TT[1] - 0.05 ? 0 : t < TT[2] - 0.05 ? 1 : 2;
      const W = [0.035, 0.07, 0.13][k], FK = [0, 2, 3][k];
      const first = Math.hypot(x1 - G.p.x, z1 - G.p.z) < 0.3;
      if (first) {
        F.bolt(x2 + (Math.random() - 0.5), 7, z2 - 1.5, x2, 0.2, z2, { c: 0x5060ff, e: 0xffffff, w: W * 1.3, fork: FK, jag: 0.9, life: 0.22 + k * 0.05 });
        K.p({ x: x2, y: 0.4, z: z2, cell: 'flare', color: 0xd0d8ff, size: 1.4 + k * 0.6, size1: 0.3, life: 0.14 });
        F.ring(x2, z2, 1 + k * 0.4, { c: 0x6070ff, e: 0xffffff, life: 0.25 });
        K.light(x2, z2, 0x9aa8ff, 1.4 + k * 0.5, 0.15); K.shake(0.12 + k * 0.08);
      } else F.bolt(x1, 0.9, z1, x2, 0.9, z2, { c: 0x5060ff, e: 0xffffff, w: W, fork: FK > 0 ? 1 : 0, jag: 0.45, life: 0.2 });
    },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 5, cell: 'spark', stretch: true, color: 0xffffff, color1: 0x8090ff, speed: 5, size: 0.25, size1: 0.03, life: 0.25, grav: -4 }); },
    shock() { }
  };

  /* ═════════ 巨人的枷鎖:地刺成列升起;巨人的鐵鏈在被刺中的怪之間垂下,並掛上弱攻圖記(鏈不代表綁住) ═════════ */
  S.giantChain = {
    spike(x, z) { const st = D.state('giantChain'), i = st.n++; F.spike(x, z, { kind: 'rock', s: 1.05, hold: 0.4, c: 0x4e4844, e: 0xd8c090, rune: i % 3 === 0 ? 'thurisaz' : null, re: 0xffd080, tilt: 0.15 }); return true; },
    hit(e) {
      const K = D.K, st = D.state('giantChain'); st.hits = st.hits || [];
      if (st.hits.indexOf(e) >= 0) return; st.hits.push(e);
      F.icon(e, iconTex('weak'), { dur: 4, c: 0x705030, e: 0xffd080, w: 0.6 });
      if (!st.ch) { st.ch = 1; K.later(0.45, () => {
        const hs = st.hits.filter(x => x.hp > 0);
        const mat = K.solid({ c: 0x50504c, e: 0xb0a890, metal: 0.9, rim: 0.6, stripe: 0 });
        for (let i = 0; i < hs.length - 1; i++) { const a = hs[i], b = hs[i + 1];
          F.rope((t) => ({ x: a.x, y: 1.7 - Math.min(1, t * 6) * 0.6, z: a.z }), (t) => ({ x: b.x, y: 1.7 - Math.min(1, t * 6) * 0.6, z: b.z }), { mat, w: 0.07, life: 0.9, wk: (t) => 1 - K.seg(t, 0.6, 0.9) }); }
        hs.forEach(e => { const m = K.mesh(K.geo('shackle', () => new (T3().TorusGeometry)(0.3, 0.06, 6, 16)), mat); F.follow(m, 0.9, K.trackE(e), (k) => { m.position.y = 1.1; m.rotation.x = Math.PI / 2; K.U(m, 'uDis', K.seg(k, 0.65, 1)); }); });
      }); }
    },
    shock() { }, zap() { }
  };

  /* ═════════ 歡愉的饋贈:風羽絲帶把怪旋到中間,中心綻開禮物符文、喜悅波命中;發呆期間只留低亮圖記 ═════════ */
  const ribbonGeo = () => D.K.geo('ribbon', () => { const T = T3(), g = new T.PlaneGeometry(1.6, 0.18, 12, 1); const P0 = g.attributes.position;
    for (let i = 0; i < P0.count; i++) { const x = P0.getX(i); P0.setZ(i, Math.sin(x * 2.4) * 0.25); } g.computeVertexNormals(); return g; });
  S.joyGift = {
    zone(z) {
      if (z.cast !== 'vortex') return;
      const K = D.K, g = K.group(); g.position.set(z.x, 0, z.z);
      const mat = K.solid({ c: 0xff90c0, e: 0xfff0d0, rim: 0.9, glow: 0.4, side: THREE.DoubleSide, ov: 0.85 });
      const rb = [];
      for (let i = 0; i < K.n(8); i++) { const m = K.mesh(ribbonGeo(), mat); m.userData.a = i / 8 * TAU; m.userData.y = 0.3 + (i % 3) * 0.35; g.add(m); rb.push(m); }
      let fired = false;
      K.put(g, (z.max || 0.7) + 0.9, (k, dt, it, o, t) => {
        const live = zoneAlive(z), c = K.clamp(t / (z.max || 0.7), 0, 1);
        rb.forEach(m => { const a = m.userData.a + t * 7, r = z.r * (1 - c * 0.8); m.position.set(Math.sin(a) * r, m.userData.y, Math.cos(a) * r); m.rotation.set(0, a + Math.PI / 2, 0.3); });
        K.U(g, 'uDis', live ? 0 : K.clamp((t - (z.max || 0.7)) / 0.25, 0, 1));
        if (!live && !fired) { fired = true;
          const gl = K.board(runeTex('gebo', { ring: true, key: 'gift', extra: (gg, W) => { gg.fillStyle = 'rgba(120,255,0,0.9)'; gg.beginPath(); gg.ellipse(W * 0.36, W * 0.2, W * 0.1, W * 0.06, -0.5, 0, TAU); gg.ellipse(W * 0.64, W * 0.2, W * 0.1, W * 0.06, 0.5, 0, TAU); gg.fill(); } }), { c: 0xb04080, e: 0xfff0e0, ov: 0.5, w: 0.5, h: 0.5 });
          gl.position.set(z.x, 1.2, z.z);
          K.put(gl, 0.7, (kk) => { K.face(gl); const s = 0.5 + 1.6 * K.ease.back(Math.min(1, kk * 2.5)); gl.scale.set(s, s, 1); K.alpha(gl, 1 - K.seg(kk, 0.5, 1)); });
          F.ring(z.x, z.z, 2.2, { c: 0xff70b0, e: 0xfff4e0, life: 0.35 });
          K.spray(z.x, 1, z.z, { n: 12, cell: 'petal', color: 0xffd0e8, color1: 0xff80c0, speed: 4, size: 0.3, size1: 0.1, life: 0.6, grav: -3, spin: 6 });
        }
      });
    },
    hit(e) { if ((e._jgT || -9) === D.K.G().time) return; e._jgT = D.K.G().time; F.icon(e, iconTex('heart'), { dur: 2, c: 0xff70b0, e: 0xfff0f0, w: 0.5, ov: 0.6 }); },
    shock() { }
  };

  /* ═════════ 破曉輪迴:生命光絲收向紅豆杉根,根冠迸出晨曦環;聖擊、清除異常、護盾、能量各用不同的回流落點 ═════════ */
  S.dawnCycle = {
    shock(x, z, r) {
      const K = D.K, G = K.G();
      rootCrown(x, z, r * 0.8, { c: 0x5a3a28, e: 0xffc070, grow: 0.14, life: 0.8, n: 8 });
      F.ring(x, z, r, { c: 0xff8a30, e: 0xfff8e0, life: 0.4 });
      const hz = K.board(D.P.lineTex(), { c: 0xff8a30, e: 0xfff6e0, ov: 0.2, w: 0.2, h: 4 });
      K.put(hz, 0.35, (k) => { hz.position.set(x, 0.7, z); K.face(hz); hz.rotateZ(Math.PI / 2); hz.scale.set(0.16 * (1 - k), 1 + 6 * K.ease.out(k), 1); K.alpha(hz, 1 - k); });
      /* 回流:護盾(腰部一圈金光)、能量(藍點到頭頂)、清除(白片往外散) */
      K.later(0.25, () => {
        for (let i = 0; i < K.n(10); i++) { const a = Math.random() * TAU, d = 2 + Math.random(); K.p({ x: G.p.x + Math.sin(a) * d, y: 0.5, z: G.p.z + Math.cos(a) * d, vx: -Math.sin(a) * d * 3, vy: 0, vz: -Math.cos(a) * d * 3, cell: 'dot', color: 0xffe0a0, size: 0.2, size1: 0.05, life: 0.32 });
          K.p({ x: G.p.x + Math.sin(a) * d, y: 0.8, z: G.p.z + Math.cos(a) * d, vx: -Math.sin(a) * d * 3, vy: 2.6, vz: -Math.cos(a) * d * 3, cell: 'dot', color: 0x90d0ff, size: 0.2, size1: 0.05, life: 0.32 }); }
        K.spray(G.p.x, 1, G.p.z, { n: 8, cell: 'petal', color: 0xffffff, color1: 0xfff0d0, speed: 3, size: 0.22, size1: 0.05, life: 0.5, grav: 0 });
        const ring = K.mesh(K.geo('band', () => { const t = new (T3().TorusGeometry)(0.55, 0.03, 5, 32); t.rotateX(Math.PI / 2); return t; }), K.glow({ c: 0xffb040, e: 0xfff8e0, a: 0.9, ov: 0.3, core: 0.8 }));
        F.follow(ring, 0.8, F.heroPos, (k) => { ring.position.y = 0.55; ring.scale.setScalar(1.6 - 0.6 * K.ease.out(k)); K.alpha(ring, 1 - k); });
      });
    },
    puff() { },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xfff0c0, size: 1, size1: 0.2, life: 0.12 }); }
  };

  /* ═════════ 白馬躍遷:白馬光影沿躍遷起點到終點跨過去;落地蹄印展開成和震暈範圍一樣大的短波;治癒葉光回到身上 ═════════ */
  S.whiteHorse = {
    cast(G, ctx) {
      const K = D.K, a = aimOf(G, ctx), from = K.hero(), d = G.p.dash, L = d ? d.left : 4;
      const to = K.at(from.x, from.z, a, L);
      horseRun(from, to, { life: 0.42, h: 1.4, c: 0xf0f4ff });
      K.later(0.38, () => {
        const h = K.hero();
        for (let i = 0; i < 4; i++) { const b = a + (i - 1.5) * 0.5, q = K.at(h.x, h.z, b, 0.5), dd = K.decal(hoofTex(), q.x, q.z, { w: 0.45, h: 0.45, rot: b + Math.PI, c: 0x404050, e: 0xffffff, a: 0.85, ov: 0.6 }); K.put(dd, 1.1, (k) => K.alpha(dd, 0.85 * (1 - k))); }
        F.ring(h.x, h.z, 2.3, { c: 0xd8d0ff, e: 0xffffff, life: 0.32 });
        K.spray(h.x, 0.2, h.z, { n: 8, cell: 'smoke', color: 0xe0e0f0, speed: 2.2, size: 0.7, size1: 1.4, life: 0.5, alpha: 0.4, blend: 1, up: 0.2 });
        K.shake(0.15);
      });
    },
    puff() {
      const K = D.K, G = K.G(), st = D.state('whiteHorse'); if (st.leaf) return; st.leaf = 1;
      for (let i = 0; i < K.n(8); i++) { const a = Math.random() * TAU; K.p({ x: G.p.x + Math.sin(a) * 1.2, y: 1.4, z: G.p.z + Math.cos(a) * 1.2, vx: -Math.sin(a) * 2.2, vy: -1.4, vz: -Math.cos(a) * 2.2, cell: 'leaf', color: 0xd8ffb0, color1: 0x60c040, size: 0.3, size1: 0.1, life: 0.5, spin: 5 }); }
    },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xffffff, size: 0.9, size1: 0.2, life: 0.1 }); },
    shock() { }
  };

  /* ═════════ 世界樹之涅槃(大招):世界樹從籽核長出樹幹與冠葉;全場命中時每隻怪身上落下神聖葉光;生命回流後巨樹化成細葉 ═════════ */
  const treeGeo = () => D.K.geo('ygg', () => { const T = T3(), K = D.K, parts = [];
    const trunk = []; for (let i = 0; i <= 8; i++) { const t = i / 8; trunk.push(new T.Vector3(Math.sin(t * 4) * 0.15, t * 4.2, Math.cos(t * 3) * 0.1)); }
    parts.push(K.taper(trunk, 0.42, 0.08, 24, 8));
    for (let b = 0; b < 7; b++) { const a = b / 7 * TAU, y0 = 2.2 + (b % 3) * 0.6, pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push(new T.Vector3(Math.sin(a) * t * 1.9, y0 + t * 1.1 - t * t * 0.4, Math.cos(a) * t * 1.9)); } parts.push(K.taper(pts, 0.16, 0.03, 12, 6)); }
    for (let r = 0; r < 6; r++) { const a = r / 6 * TAU + 0.3, pts = []; for (let i = 0; i <= 4; i++) { const t = i / 4; pts.push(new T.Vector3(Math.sin(a) * t * 1.6, 0.1 - t * 0.08, Math.cos(a) * t * 1.6)); } parts.push(K.taper(pts, 0.2, 0.03, 10, 6)); }
    return K.merge(parts); });
  S.nirvana = {
    cast(G) {
      const K = D.K, h = K.hero(), g = K.group(); g.position.set(h.x, 0, h.z);
      const bark = K.solid({ c: 0x8a7050, e: 0xfff0b0, rim: 0.7, ns: 6, glow: 0.2 });
      const tree = K.mesh(treeGeo(), bark); tree.scale.set(0.01, 0.01, 0.01); g.add(tree); g.scale.setScalar(0.7);
      const leafM = K.glow({ c: 0x90e070, e: 0xfffae0, a: 0.6, ov: 0.18, core: 0.15 });
      const canopy = [];
      for (let i = 0; i < K.n(18); i++) { const a = Math.random() * TAU, r = 0.6 + Math.random() * 1.6, m = K.mesh(K.geo('leafBall', () => new (T3().IcosahedronGeometry)(0.5, 1)), leafM, { x: Math.sin(a) * r, y: 3.2 + Math.random() * 1.4, z: Math.cos(a) * r }); m.userData.s = 0.6 + Math.random() * 0.6; m.scale.setScalar(0.01); g.add(m); canopy.push(m); }
      const seed = K.mesh(K.geo('seed', () => new (T3().SphereGeometry)(0.3, 12, 10)), K.glow({ c: 0xffe080, e: 0xffffff, a: 1, ov: 0.3, core: 1 }), { y: 0.4 }); g.add(seed);
      K.put(g, 2.1, (k, dt, it, o, t) => {
        const gr = K.ease.out(K.clamp((t - 0.1) / 0.5, 0, 1)), fade = K.seg(t, 1.2, 2.0);
        seed.scale.setScalar(t < 0.12 ? 1 + t * 4 : Math.max(0.01, 1.5 * (1 - gr)));
        tree.scale.set(Math.max(0.01, gr), Math.max(0.01, gr), Math.max(0.01, gr));
        canopy.forEach((m, i) => { m.scale.setScalar(Math.max(0.01, m.userData.s * K.clamp((gr - 0.5) * 2, 0, 1) * (1 + Math.sin(t * 3 + i) * 0.05))); });
        K.U(g, 'uDis', fade);
        if (fade > 0 && Math.random() < 0.8) K.p({ x: h.x + (Math.random() - 0.5) * 3, y: 2.5 + Math.random() * 2, z: h.z + (Math.random() - 0.5) * 3, vx: (Math.random() - 0.5), vy: -0.8, vz: (Math.random() - 0.5), cell: 'leaf', color: 0xe8ffc0, color1: 0x80c050, size: 0.25, size1: 0.1, life: 1, spin: 4 });
      });
      K.later(0.6, () => { for (let i = 0; i < K.n(14); i++) { const a = Math.random() * TAU, d = 3 + Math.random() * 4; K.p({ x: G.p.x + Math.sin(a) * d, y: 0.6, z: G.p.z + Math.cos(a) * d, vx: -Math.sin(a) * d * 1.6, vy: 1, vz: -Math.cos(a) * d * 1.6, cell: 'dot', color: 0xb0ff90, color1: 0xffffff, size: 0.22, size1: 0.05, life: 0.6 }); } });
      K.light(h.x, h.z, 0xfff0b0, 1.6, 0.6);
    },
    shock(x, z, r) { F.ring(x, z, Math.min(r, 9), { c: 0xa0d060, e: 0xfffae0, life: 0.6, ov: 0.2 }); },
    hit(e) {
      const K = D.K, x = e.x, z = e.z, dl = 0.45 + Math.random() * 0.25;
      K.later(dl, () => {
        const col = K.board(D.P.lineTex(), { c: 0xb0e070, e: 0xfffae0, ov: 0.2, w: 0.9, h: 4 });
        col.position.set(x, 2, z);
        K.put(col, 0.45, (k) => { K.face(col); col.scale.set(0.9 * (1 - k * 0.6), 4, 1); K.alpha(col, (1 - k) * 0.9); });
        K.spray(x, 0.8, z, { n: 6, cell: 'leaf', color: 0xf0ffc0, color1: 0x80c050, speed: 2.5, size: 0.3, size1: 0.1, life: 0.6, grav: -2, spin: 6 });
      });
    },
    puff() { }
  };

  /* 給其他流派共用的小工具(貼圖、地上符記、找怪…) */
  Object.assign(F, { runeTex, canvasTex, iconTex, sigil, zoneAlive, enemyAt, stoneMat, jitter, rootCrown, horseRun, featherGeo, coinGeo, cupGeo, wheelGeo, footTex, hoofTex });
});
