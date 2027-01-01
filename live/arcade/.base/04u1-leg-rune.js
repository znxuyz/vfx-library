/* ============================================
   秘儀地城 · 典藏層:盧恩(04u1)
   戰神(單卡)、絕對零度(組合技)、諸神黃昏‧曜日斬(大招)
   原本的特效全部保留,這裡疊上的是每張牌自己的主體與演出。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, TAU = Math.PI * 2;
  const T = () => THREE;
  const st = (k) => D.state(k);

  /* 在 piv 底下鑄一把典藏劍:刀身金屬 + 熔紋,外面一層能量殼(背面畫,永遠看得到刀形) */
  const blade = (o) => {
    const P = D.P, g = new THREE.Group();
    const geo = P.swordGeo(o.L, o.W, 'leg' + o.L + o.W);
    const steel = X.solid({ c: o.c, e: o.e, h: o.h || 0xfff2d8, metal: 0.92, vein: o.vein == null ? 0.3 : o.vein, ns: 1.5, I: 0.9, rimK: 1.6, ful: o.W * 0.05, fulI: 1.6 });
    const b = new THREE.Mesh(geo, steel); b.renderOrder = 26; g.add(b);
    const haloM = X.energy({ c: o.e, e: o.e2 || 0xffe0a0, I: o.hI || 0.7, rim: 2.2, core: 0.05, flow: 3.5, ns: 2.4, side: THREE.BackSide });
    const halo = new THREE.Mesh(geo, haloM); halo.scale.set(1.18, 1.02, 1.5); halo.position.y = -o.L * 0.012; halo.renderOrder = 27; g.add(halo);
    /* 護手與握柄:鍛造黃銅 */
    const brass = X.solid({ c: o.hilt || 0x7a5a2a, e: o.e, h: 0xffe8b0, metal: 0.95, rimK: 0.6, I: 0.8 });
    const W = o.W;
    const gd = new THREE.Mesh(new THREE.BoxGeometry(W * 2.3, W * 0.28, W * 0.45), brass); g.add(gd);
    for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.ConeGeometry(W * 0.22, W * 0.8, 6), brass); w.position.set(sd * W * 1.5, W * 0.3, 0); w.rotation.z = -sd * 0.5; g.add(w); }
    const gr = new THREE.Mesh(new THREE.CylinderGeometry(W * 0.22, W * 0.26, W * 2.6, 10), X.solid({ c: 0x2a1810, e: o.e, metal: 0.2, rimK: 0.4 })); gr.position.y = -W * 1.5; g.add(gr);
    const pm = new THREE.Mesh(new THREE.OctahedronGeometry(W * 0.5), X.energy({ c: o.e, e: 0xffffff, I: 3, core: 1, rim: 1 })); pm.position.y = -W * 3; g.add(pm);
    g.steel = steel; g.halo = haloM;
    g.dis = (v) => g.traverse(c => { const m = c.material; if (m && m.uniforms && m.uniforms.uDis) m.uniforms.uDis.value = v; });
    g.tip = (out) => b.localToWorld(out.set(0, o.L * 0.98, 0));
    g.base = (out) => b.localToWorld(out.set(0, o.L * 0.12, 0));
    return g;
  };

  /* ═════════ 諸神黃昏‧曜日斬 ═════════
     聚能 0~0.4:地上兩層曜日法陣掃開、三道符文軌道繞身收進劍裡、熔岩巨劍由符文鑄出、
                 身後展開火焰羽翼、四周熱浪往上飄、火星螺旋吸進劍身
     爆發 劈下:刀光弧、白熱斬線、斬線上六根火柱依序噴起、遠端兩道衝擊環 + 折射、火羽猛力下拍
     持續 0.6~1.8:斬痕熔岩裂縫冷卻、整條裂縫冒熱浪與餘燼
     消散:巨劍崩成餘燼、羽翼化成火羽飄散、法陣溶解 */
  X.def('ragnarok', {
    mark() { },
    cast(G, ctx) {
      const s = st('ragnarok'), h = X.hero(), a = X.aim(G, ctx);
      Object.assign(s, { a, sx: h.x, sz: h.z, landed: 0, t0: X.now, sw0: 0 });
      const FIRE = 0xff4a10, GOLD = 0xffc060, HOT = 0xfff0d0;
      X.circle(h.x, h.z, 2.6, { c: 0xb01800, e: GOLD, I: 1.15, n: 8, k: 3, runes: 'ᛋᛏᚲᛞᛟᚱᛋᛏᚲᛞᛟᚱᛋᛏ', life: 2.3, open: 0.32, close: 0.6, spin: 0.5, ro: 7 });
      X.circle(h.x, h.z, 1.5, { c: 0xc02000, e: HOT, I: 1.0, n: 5, k: 2, rings: 1, runes: 'ᛏᛏᛏᛏᛏᛏᛏᛏ', life: 2.0, open: 0.22, close: 0.5, spin: -0.9, y: 0.09, ro: 8, rad: 0 });
      X.orbits(h.x, 1.2, h.z, { n: 3, r: 1.7, c: FIRE, e: 0xffe2a0, I: 2.8, life: 0.62, grow: 0.18, spark: 0.7, tilts: [0.4, 1.1, 1.8], rk: (k) => 1 - 0.75 * X.ease.in(X.seg(k, 0.4, 1)) });
      X.heat(h.x, h.z, 1.8, 4.5, 0.9, 1.6);
      X.gather(h.x, 2.6, h.z, 3.2, { n: 70, c: 0xffe8b0, c1: 0xff3000, I: 3.5, size: 0.05, shape: 'spark', life: 0.38, spreadT: 0.22, swirl: 2.5 });
      X.ringRise(h.x, h.z, 3.2, { n: 50, c: 0xffd080, c1: 0xff2000, I: 2.6, size: 0.06, shape: 'ember', up: 2.2, life: 0.9, turb: 0.25, spreadT: 0.4 });
      /* 巨劍 */
      const piv = new THREE.Group(); piv.position.set(h.x, 1.1, h.z); piv.rotation.order = 'YXZ'; piv.rotation.set(-0.1, a, 0);
      const sw = blade({ L: 6.4, W: 0.9, c: 0x4a4e5c, e: FIRE, e2: 0xffe4a0, hilt: 0x8a6020, vein: 0.25 });
      sw.position.y = 0.55; piv.add(sw); sw.dis(1);
      s.piv = piv; s.sw = sw;
      /* 曜日:劍柄後方升起一輪立著的日輪(法陣立起來),蓄力時越轉越快,劈下那一刻炸成日冕 */
      const sun = X.circleMat({ c: 0xa02000, e: 0xffc070, I: 0.9, n: 12, k: 5, rings: 2, runes: 'ᛋᛋᛋᛋᛋᛋᛋᛋᛋᛋᛋᛋ', spin: 1.2 });
      const sunM = new THREE.Mesh(X.plane(), sun); sunM.rotation.order = 'YXZ';
      X.put(sunM, 1.3, (k, t) => {
        const hh = X.hero();
        sunM.position.set(hh.x - Math.sin(a) * 0.3, 3.4 + 0.6 * X.ease.out(X.seg(t, 0, 0.4)), hh.z - Math.cos(a) * 0.3);
        sunM.rotation.set(Math.PI / 2 - 0.35, a, 0);
        const r = 1.4 + 0.6 * X.ease.out(X.seg(t, 0, 0.35)) + (s.landed ? 1.6 * X.ease.out(X.seg(t - s.landed, 0, 0.4)) : 0);
        sunM.scale.set(r * 2, 1, r * 2);
        sun.uniforms.uRev.value = X.seg(t, 0, 0.25);
        sun.uniforms.uSpin.value = 1.2 + 3 * X.seg(t, 0, 0.4);
        sun.uniforms.uOut.value = s.landed ? X.seg(t - s.landed, 0.05, 0.5) : 0;
        sun.uniforms.uI.value = 0.9 + (s.landed ? 0.6 * (1 - X.seg(t - s.landed, 0, 0.3)) : 0.4 * X.seg(t, 0, 0.4));
      });
      const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
      X.put(piv, 2.0, (k, t) => {
        if (!s.sw0) {
          sw.dis(Math.max(0, 1 - t / 0.22));
          sw.position.y = 0.55 - (1 - X.ease.out(X.seg(t, 0, 0.28))) * 1.8;
          piv.rotation.x = -0.1 - 0.3 * X.ease.out(X.seg(t, 0, 0.4));
          sw.steel.uniforms.uFulI.value = 0.8 + 1.4 * X.seg(t, 0, 0.35);
          sw.halo.uniforms.uI.value = 0.5 + 0.7 * X.seg(t, 0, 0.4);
          if (t > 0.3) s.sw0 = t;
          if (Math.random() < 0.8) { sw.tip(tmp); X.p({ x: tmp.x, y: tmp.y, z: tmp.z, vx: (Math.random() - 0.5) * 2, vy: 1 + Math.random() * 2, vz: (Math.random() - 0.5) * 2, life: 0.4, c: HOT, c1: FIRE, I: 4, size: 0.12, shape: 'star' }); }
        } else {
          const e = X.ease.in(X.seg(t - s.sw0, 0, 0.13));
          const x0 = -0.4, x1 = Math.PI / 2 + Math.asin(Math.min(0.95, 1.1 / 6.4));
          piv.rotation.x = x0 + (x1 - x0) * e;
          if (e >= 1 && !s.landed) land(G, t);
          if (s.landed) {
            const f = X.seg(t - s.landed, 0.08, 0.5);
            sw.dis(X.ease.in(f));
            sw.halo.uniforms.uI.value = 1.8 * (1 - f);
            if (f > 0 && f < 1 && Math.random() < 0.9 * X.q()) {
              const kk = Math.random(); sw.base(tmp); sw.tip(tmp2); tmp.lerp(tmp2, kk);
              X.p({ x: tmp.x, y: tmp.y + 0.1, z: tmp.z, vx: (Math.random() - 0.5) * 0.6, vy: 1 + Math.random() * 1.5, vz: (Math.random() - 0.5) * 0.6, life: 0.9, c: 0xffe0a0, c1: 0xff2000, I: 3, size: 0.08, shape: 'ember', turb: 0.4 });
            }
          }
        }
      });
      /* 刀光:刀根到刀尖掃過的弧面 */
      X.sweep(() => (s.sw0 && !(s.landed && X.now - s.t0 - s.landed > 0.08) ? [sw.base(new THREE.Vector3()), sw.tip(new THREE.Vector3())] : null),
        { c: 0xd02000, core: 0xffe8b0, I: 1.5, dur: 0.16, life: 1.0, soft: 0.55, ns: 3, flow: 4, cw: 4, edge: 2.2, fill: 0.22, n: 24 });
      function land(G2, t) {
        s.landed = t;
        const L = 6.2, cx = s.sx + Math.sin(a) * (0.6 + L / 2), cz = s.sz + Math.cos(a) * (0.6 + L / 2), far = X.at(s.sx, s.sz, a, L + 0.4);
        /* 白熱斬線(0.3 秒內從細線張開成熔岩裂縫) */
        const lineM = X.ribbonMat({ c: 0xff5010, core: 0xffe0a0, I: 2.6, flow: 6, ns: 6, cw: 8, soft: 0.7 });
        const line = X.strip(2, lineM);
        const p0 = X.at(s.sx, s.sz, a, 0.5), p1 = X.at(s.sx, s.sz, a, L + 0.6), px = Math.cos(a), pz = -Math.sin(a);
        X.put(line, 0.45, (k) => {
          const w = 0.12 + 0.55 * X.ease.out(k);
          line.set([[p1.x + px * w, 0.13, p1.z + pz * w, p1.x - px * w, 0.13, p1.z - pz * w], [p0.x + px * w, 0.13, p0.z + pz * w, p0.x - px * w, 0.13, p0.z - pz * w]]);
          lineM.uniforms.uA.value = 1 - X.ease.inQ(k);
        });
        X.ground(cx, cz, 1.0, 0, { h: L + 1.4, rot: a, c: 0xff2a00, e: 0xffd070, d: 0x120604, I: 2.6, life: 2.8, hold: 0.55 });
        X.ground(cx, cz, 2.2, 0, { h: L + 2.6, rot: a, c: 0xff2000, e: 0xff9040, d: 0x0a0402, I: 0.5, life: 2.6, hold: 0.5, ro: 4 });
        for (let i = 0; i < 6; i++) X.later(0.1 + i * 0.06, () => {
          const q = X.at(s.sx, s.sz, a, 1.0 + i * 1.05);
          X.pillar(q.x, q.z, 0.18 + 0.03 * i, 1.2 + 0.3 * i, { c: 0xd01800, e: 0xffb060, I: 0.8, life: 0.5, grow: 0.08, widen: 0.5, top: 0.4, rim: 1.4, core: 0.3, flow: 5 });
          X.burst(q.x, 0.2, q.z, { n: 16, el: 1.1, elS: 0.7, speed: 7, c: 0xfff0c0, c1: 0xff3000, I: 4, size: 0.07, shape: 'spark', stretch: 1.6, life: 0.55, grav: -12, drag: 1.2 });
          X.heat(q.x, q.z, 0.7, 2.6, 1.5, 1.2);
        });
        X.shock(far.x, far.z, 3.4, { c: 0xff4a10, e: 0xffe8b0, I: 1.8, life: 0.5, w: 0.07, ds: 1.6 });
        X.later(0.08, () => X.shock(far.x, far.z, 5.2, { c: 0xff2a00, e: 0xffb060, I: 1.2, life: 0.7, w: 0.05, ds: 1 }));
        X.burst(far.x, 0.4, far.z, { n: 60, el: 0.6, elS: 1.0, speed: 9, c: 0xfff4d0, c1: 0xff3000, I: 4.5, size: 0.08, shape: 'spark', stretch: 1.8, life: 0.7, grav: -10, drag: 1.4 });
        X.wave(far.x, far.z, 1.0, 0.35, 0.5); X.flash(0xff9040, 0.05); X.bloom(0.55); X.shake(0.36); X.light(far.x, far.z, 0xff7020, 2.6, 0.4);
        /* 持續:整條裂縫冒餘燼與小火舌 */
        const emb = new THREE.Group();
        X.put(emb, 1.6, (k) => {
          const n = Math.round(4 * X.q() * (1 - k));
          for (let i = 0; i < n; i++) {
            const q = X.at(s.sx, s.sz, a, 0.8 + Math.random() * L, (Math.random() - 0.5) * 0.8);
            X.p({ x: q.x, y: 0.1, z: q.z, vx: 0, vy: 1.2 + Math.random() * 1.6, vz: 0, life: 0.9 + Math.random() * 0.6, c: 0xffd080, c1: 0xff2000, I: 2.8, size: 0.07, shape: 'ember', turb: 0.35, drag: 0.4 });
            if (Math.random() < 0.35) X.p({ x: q.x, y: 0.15, z: q.z, vx: 0, vy: 1.6, vz: 0, life: 0.45, c: 0xffa040, c1: 0xff1800, I: 1.6, size: 0.35, size1: 0.1, shape: 'dot', drag: 1, turb: 0.2 });
          }
        });
      }
      s.land = land;
    },
    slash(o) {
      const s = st('ragnarok');
      if (o && o.ang != null) s.a = o.ang;
      if (!s.sw0 && s.piv) s.sw0 = (X.now - s.t0) - 0.11;
    },
    hit(e, info) {
      const y = X.eh(e), a = st('ragnarok').a || 0;
      X.p({ x: e.x, y, z: e.z, life: 0.14, c: 0xfff0d0, c1: 0xffa040, I: 2.2, size: 0.9, size1: 0.3, shape: 'star' });
      X.burst(e.x, y, e.z, { n: 12, a, spread: 1.6, el: 0.3, speed: 8, c: 0xfff0c0, c1: 0xff3000, I: 4, size: 0.06, shape: 'spark', stretch: 1.5, life: 0.35, grav: -8, drag: 2 });
    }
  });
  /* ═════════ ᛏ 戰神(單卡) ═════════
     主體:提爾的戰劍 —— 鋼藍刃身、金色 ᛏ 符,由肩上鑄出、一記橫掃
     節奏:極短預備(0.06)→ 0.14 秒的銳利橫斬 → 三根天降光矛釘在斬弧兩端與中間 → 地上燒出 ᛏ 印,0.6 秒收
     材質:拋光鋼(高光、冷色反射)+ 金色符光;刀光是鋒利的白金細邊,不是一片光霧 */
  X.def('tiwaz', {
    slash(o) {
      const G = D.K.G(), h = X.hero(), a = o && o.ang != null ? o.ang : h.a, R = (o && o.r) || 2.8, wide = (o && o.wide) || 1.7;
      const piv = new THREE.Group(); piv.position.set(h.x, 0.95, h.z); piv.rotation.order = 'YXZ';
      const sw = blade({ L: R * 0.95, W: 0.36, c: 0x8090ac, e: 0x7ab8ff, e2: 0xe8f4ff, hilt: 0x9a7a30, vein: 0.1, hI: 0.6 });
      sw.steel.uniforms.uFulI.value = 1.2; sw.steel.uniforms.uE.value.setHex(0xffc040);
      piv.add(sw); sw.dis(1);
      const a0 = a + wide * 0.62 + 0.25, a1 = a - wide * 0.62 - 0.25;
      X.put(piv, 0.55, (k, t) => {
        const e = X.ease.out(X.seg(t, 0.04, 0.18));
        piv.rotation.set(Math.PI / 2 - 0.12, a0 + (a1 - a0) * e, 0.0, 'YXZ');
        sw.dis(t < 0.05 ? 1 - t / 0.05 : X.ease.in(X.seg(t, 0.26, 0.5)));
      });
      X.sweep(() => [sw.base(new THREE.Vector3()), sw.tip(new THREE.Vector3())], { c: 0x3a70ff, core: 0xfff2c8, I: 1.8, dur: 0.12, life: 0.4, edge: 2.8, fill: 0.18, cw: 3, ns: 3, flow: 3, n: 22 });
      /* 斬弧外緣一圈金色細環(只有前方那一段) */
      const ring = X.circleMat({ c: 0x2050c0, e: 0xffd890, I: 1.2, n: 3, k: 1, rings: 1, runes: 'ᛏᛏᛏᛏᛏᛏᛏᛏᛏᛏ', spin: 0.3, rad: 0 });
      const rm = new THREE.Mesh(X.plane(), ring); rm.position.set(h.x, 0.08, h.z); rm.scale.set(R * 2.1, 1, R * 2.1);
      X.put(rm, 0.6, (k, t) => { ring.uniforms.uRev.value = X.seg(t, 0.03, 0.2); ring.uniforms.uOut.value = X.seg(t, 0.3, 0.6); });
      /* 三根光矛 */
      [-1, 0, 1].forEach((sd, i) => X.later(0.12 + i * 0.05, () => {
        const q = X.at(h.x, h.z, a + sd * wide * 0.45, R * 0.82);
        const sp = X.pillar(q.x, q.z, 0.05, 4.5, { c: 0x4080ff, e: 0xfff0c0, I: 2.4, life: 0.32, rim: 1, core: 1, flow: 8, y: 0 });
        sp.mesh.scale.y = 0;
        X.burst(q.x, 0.15, q.z, { n: 12, el: 0.9, elS: 0.8, speed: 5, c: 0xfff4d8, c1: 0x4a80ff, I: 3.5, size: 0.05, shape: 'spark', stretch: 1.4, life: 0.4, grav: -10, drag: 1.5 });
        X.shock(q.x, q.z, 0.9, { c: 0x4a80ff, e: 0xfff0c0, I: 1.6, life: 0.3, w: 0.1, dist: false });
      }));
      /* ᛏ 印:燒在斬弧中央,金色退成焦痕 */
      const c = X.at(h.x, h.z, a, R * 0.55);
      X.later(0.1, () => {
        const gm = X.glyphMat('ᛏ', { c: 0xff8a20, e: 0xfff0c0, I: 2.2 }), gp = new THREE.Mesh(X.plane(), gm);
        gp.position.set(c.x, 0.09, c.z); gp.rotation.y = a + Math.PI; gp.scale.set(1.6, 1, 1.6);
        X.put(gp, 0.8, (k) => { gm.uniforms.uA.value = 1 - X.ease.inQ(k); gp.scale.set(1.6 + k * 0.4, 1, 1.6 + k * 0.4); });
        X.ground(c.x, c.z, 1.2, 0, { c: 0xff7a20, e: 0xffe0a0, d: 0x0a0604, I: 1.4, life: 1.0, hold: 0.4 });
      });
    },
    hit(e, info) {
      const y = X.eh(e);
      X.p({ x: e.x, y, z: e.z, life: 0.12, c: 0xfff6e0, c1: 0x80b0ff, I: 2.2, size: 0.8, size1: 0.2, shape: 'star' });
      X.burst(e.x, y, e.z, { n: 8, speed: 6, el: 0.4, c: 0xfff4d8, c1: 0x4a80ff, I: 3, size: 0.05, shape: 'spark', stretch: 1.3, life: 0.3, grav: -8, drag: 2 });
    }
  });

  /* ═════════ 絕對零度(組合技) ═════════
     主體:冰晶結構 —— 一道冰牆從腳下往前「長」出去(一排排冰稜拔地而起),冰霜地面跟著蔓延,
           被凍住的怪包進透明冰稜柱;四周是貼地的寒霧與閃爍的冰塵
     節奏:0~0.35 冰浪推進(由近到遠)→ 2 秒凍結(冰面閃光、冰稜內部流光)→ 最後碎裂成冰片飛散
     材質:半透明冰晶(Fresnel 亮邊、內部折射)、霜面結晶紋 */
  const iceMat = (I) => X.solid({ c: 0x6ab0e0, e: 0xb8f0ff, h: 0xffffff, metal: 0.25, I: I || 1.1, rimK: 2.2, a: 0.72, vein: 0.9, ns: 2.4 });
  const crystal = (h, r) => { const g = new THREE.ConeGeometry(r, h, 5, 1); g.translate(0, h / 2, 0); return g; };
  X.def('absZero', {
    cast(G, ctx) {
      const s = st('absZero'), h = X.hero(), a = X.aim(G, ctx), c = X.front(G, ctx, 3.2);
      Object.assign(s, { a, c, t0: X.now }); s.frozen = s.frozen || [];
      X.ground(c.x, c.z, 3.2, 1, { c: 0x5ac0ff, e: 0xf0fcff, d: 0x0a2238, I: 1.2, life: 2.6, hold: 0.8, fadeIn: 0.35 });
      X.circle(c.x, c.z, 2.8, { c: 0x2a70c0, e: 0xd8f6ff, I: 0.9, n: 6, k: 1, runes: 'ᛁᛁᚺᛁᛁᚺᛁᛁᚺᛁᛁᚺ', spin: 0.15, life: 2.5, open: 0.35, close: 0.5, rings: 2 });
      /* 冰稜:由近到遠一圈圈長出 */
      const grp = new THREE.Group(), list = [];
      const n = X.n(34);
      for (let i = 0; i < n; i++) {
        const d = 0.8 + Math.random() * 4.6, side = (Math.random() - 0.5) * (1.2 + d * 0.75);
        const q = X.at(h.x, h.z, a, d, side);
        const hh = 0.35 + Math.random() * 1.1 * (1 - Math.abs(side) / 4), m = new THREE.Mesh(crystal(hh, 0.1 + Math.random() * 0.14), iceMat());
        m.position.set(q.x, 0, q.z); m.rotation.set((Math.random() - 0.5) * 0.7, Math.random() * TAU, (Math.random() - 0.5) * 0.7); m.scale.setScalar(0.001);
        grp.add(m); list.push({ m, d, at: (d - 0.8) / 4.6 * 0.32 });
      }
      X.put(grp, 2.4, (k, t) => {
        list.forEach(L => {
          const g = X.ease.back(X.seg(t, L.at, L.at + 0.14));
          const brk = X.seg(t, 2.0, 2.3);
          L.m.scale.setScalar(Math.max(0.001, g * (1 - brk)));
          if (L.m.material.uniforms) { L.m.material.uniforms.uGl.value = 0.15 + 0.25 * Math.max(0, Math.sin(t * 3 + L.d)); }
          if (brk > 0 && !L.b) { L.b = 1; X.burst(L.m.position.x, 0.4, L.m.position.z, { n: 5, speed: 3.5, el: 0.9, c: 0xe8faff, c1: 0x5ab0ff, I: 2, size: 0.09, shape: 'shard', life: 0.6, grav: -9, drag: 0.6 }); }
        });
      });
      /* 冰浪前緣:一排冰霧 + 白光推進 */
      const front = new THREE.Group();
      X.put(front, 0.4, (k) => {
        const d = 0.8 + 4.6 * k;
        for (let i = 0; i < Math.round(6 * X.q()); i++) {
          const q = X.at(h.x, h.z, a, d, (Math.random() - 0.5) * (1.2 + d * 0.75));
          X.p({ x: q.x, y: 0.12, z: q.z, vx: Math.sin(a) * 0.8, vy: 0.3, vz: Math.cos(a) * 0.8, life: 1.2, c: 0xc8eeff, c1: 0x3a80c0, I: 0.5, size: 0.6, size1: 1.4, shape: 'smoke', drag: 1 });
          X.p({ x: q.x, y: 0.2 + Math.random() * 0.8, z: q.z, vx: 0, vy: 0.4, vz: 0, life: 1, c: 0xffffff, c1: 0x80d0ff, I: 2.6, size: 0.06, shape: 'star', turb: 0.2 });
        }
      });
      X.shock(h.x, h.z, 5.5, { c: 0x3a90ff, e: 0xe8fbff, I: 1.4, life: 0.5, w: 0.05, ds: 0.8 });
      X.lens(c.x, 0.6, c.z, 2.6, 2.4, 0.6);
      /* 凍結期:冰塵閃爍 */
      const dust = new THREE.Group();
      X.put(dust, 2.2, (k, t) => {
        if (t < 0.3) return;
        for (let i = 0; i < Math.round(3 * X.q()); i++) {
          const r = Math.sqrt(Math.random()) * 2.8, an = Math.random() * TAU;
          X.p({ x: c.x + Math.sin(an) * r, y: 0.1 + Math.random() * 1.4, z: c.z + Math.cos(an) * r, vx: 0, vy: 0.15, vz: 0, life: 0.6, c: 0xffffff, c1: 0x8ad8ff, I: 2.4, size: 0.07, shape: 'star' });
        }
      });
    },
    hit(e) {
      const s = st('absZero'); s.frozen = s.frozen || [];
      if (s.frozen.indexOf(e) >= 0) return;
      s.frozen.push(e);
      /* 被凍住:身上包一根冰稜柱(半透明、亮邊),2 秒後碎掉 */
      const r = (e.r || 0.5) * 1.25, g = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, (e.r || 0.5) * 2.6, 6, 1), iceMat(1.0));
      shell.position.y = (e.r || 0.5) * 1.3; shell.material.uniforms.uA.value = 0.45;
      g.add(shell);
      for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(crystal(0.5 + Math.random() * 0.4, 0.09), iceMat(1.2)); const an = i * TAU / 4 + Math.random(); m.position.set(Math.sin(an) * r * 0.8, 0, Math.cos(an) * r * 0.8); m.rotation.set(Math.sin(an) * 0.5, 0, -Math.cos(an) * 0.5); g.add(m); }
      g.position.set(e.x, 0, e.z); g.scale.setScalar(0.01);
      X.put(g, 2.1, (k, t) => {
        if (e.hp > 0) g.position.set(e.x, 0, e.z);
        g.scale.setScalar(Math.max(0.01, X.ease.back(X.seg(t, 0, 0.14)) * (1 - X.seg(t, 1.9, 2.1))));
        if (t > 1.9 && !g._b) { g._b = 1; X.burst(e.x, 0.6, e.z, { n: 14, speed: 4.5, el: 0.7, c: 0xf0fcff, c1: 0x5ab0ff, I: 2.2, size: 0.1, shape: 'shard', life: 0.6, grav: -9, drag: 0.5 }); }
      });
      X.p({ x: e.x, y: X.eh(e), z: e.z, life: 0.2, c: 0xffffff, c1: 0x80d0ff, I: 2.4, size: 0.9, size1: 0.3, shape: 'star' });
    }
  });
});
