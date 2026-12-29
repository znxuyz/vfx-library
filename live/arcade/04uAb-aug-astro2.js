/* ============================================
   秘儀地城 · 典藏加強第二輪:占星(04uAb)
   每招一個 2~4 格大的實體主角:黃道十二宮各自的獸形(羊角、獅頭、弓箭、蟹殼、蠍尾、雙魚、天秤、水瓶、牛頭、麥束、山羊角),
   行星用實體星球(木星條紋、土星星環、天王星直立環),組合技與大招用渾天儀、火山、漩渦、王座、九星連線。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on || !ArcDirector.X.pop) return;
  const D = ArcDirector, X = D.X, V = ArcVfx, M = X.M, Gm = X.G, add2 = X.add2, TAU = Math.PI * 2;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const H = () => X.hero(), fc = X.faceCam;
  const once = (k, gap) => { const s = D.state('aug2:' + k); if (s.t != null && X.now - s.t < (gap || 0.5)) return false; s.t = X.now; return true; };
  const brass = (o) => M.gold(Object.assign({ c: 0xb08a40, e: 0xffd890, metal: 0.55, glow: 0.18 }, o || {}));
  const fireM = (o) => M.red(Object.assign({ c: 0xe05a18, e: 0xffc060, glow: 0.35 }, o || {}));
  const waterM = (o) => M.ice(Object.assign({ c: 0x2a80c8, e: 0x90e8ff, a: 0.92 }, o || {}));
  const starM = (o) => M.silver(Object.assign({ c: 0x6a70c0, e: 0xc8d8ff, glow: 0.25, rimK: 2.4 }, o || {}));
  const rockM = (o) => M.stone(Object.assign({ c: 0x8a7a68, e: 0xffc080, vein: 1.2 }, o || {}));
  const planet = (r, c, e, o) => { o = o || {}; const g = new THREE.Group(), b = Gm.ball(r, M.stone({ c, e, metal: 0.15, rimK: 2.2, I: 1.15, vein: o.vein == null ? 0.6 : o.vein, ns: o.ns || 2, glow: o.glow || 0.05 })); if (o.band) b.scale.set(1, 0.94, 1); g.add(b); if (o.ring) { const rg = new THREE.Mesh(new THREE.RingGeometry(r * 1.3, r * (o.ring || 2.1), 48), M.gold({ c: o.rc || 0xc0a878, e: 0xfff0d0, metal: 0.2, glow: 0.2, side: THREE.DoubleSide, a: 0.85 })); rg.rotation.x = Math.PI / 2; g.add(rg); g.userData.ring = rg; } g.userData.body = b; return g; };
  const horn = (r, tube, m, turns) => { const pts = []; for (let i = 0; i <= 24; i++) { const k = i / 24, a = k * TAU * (turns || 1.2), rr = r * (1 - k * 0.6); pts.push(V3(Math.cos(a) * rr, k * r * 0.8, Math.sin(a) * rr)); } const cv = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(cv, 40, tube, 8, false); const P = geo.attributes.position; return new THREE.Mesh(geo, m); };
  const fish = (m, fm) => { const g = new THREE.Group(), b = Gm.ball(0.45, m); b.scale.set(0.55, 0.6, 1.5); g.add(b); const tail = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.6, 3), fm); tail.scale.set(1, 1, 0.15); tail.rotation.x = -Math.PI / 2; tail.position.z = -0.9; g.add(tail); const fin = Gm.cone(0.2, 0.4, fm, 3); fin.scale.set(0.2, 1, 1); fin.position.y = 0.3; g.add(fin); g.userData.tail = tail; return g; };
  const lionHead = (gm, mane) => { const g = new THREE.Group(), face = Gm.ball(0.55, gm); face.scale.set(1, 1.05, 0.8); g.add(face); for (let i = 0; i < 18; i++) { const c = Gm.cone(0.2, 0.75, mane, 6), a = i / 18 * TAU; c.position.set(Math.cos(a) * 0.75, Math.sin(a) * 0.75, -0.15); c.rotation.z = a - Math.PI / 2; g.add(c); } const sn = Gm.ball(0.2, gm); sn.position.set(0, -0.15, 0.42); g.add(sn); [-1, 1].forEach(sd => { const e = Gm.ball(0.08, M.dark({ e: 0xffa040, glow: 0.8 })); e.position.set(sd * 0.22, 0.15, 0.42); g.add(e); }); return g; };
  const sunDisc = (r, m) => { const g = new THREE.Group(); g.add(Gm.disc(r, 0.18, m)); for (let i = 0; i < 16; i++) { const c = Gm.cone(r * 0.14, r * (i % 2 ? 0.5 : 0.8), m, 4), a = i / 16 * TAU; c.position.set(Math.cos(a) * r * (i % 2 ? 1.2 : 1.35), Math.sin(a) * r * (i % 2 ? 1.2 : 1.35), 0); c.rotation.z = a - Math.PI / 2; g.add(c); } const f = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.2, r * 1.2), X.glyphMat('☉', { c: 0x8a4a00, e: 0xfff0c0, I: 1.4 })); f.position.z = 0.1; g.add(f); return g; };
  const scale3 = (w, m) => { const g = new THREE.Group(), post = Gm.rod(1.0, 0.08, m); post.position.y = 0.5; g.add(post); const beam = new THREE.Group(); beam.position.y = 1.0; g.add(beam); beam.add(Gm.box(w, 0.12, 0.12, m)); const pans = [-1, 1].map(sd => { const pg = new THREE.Group(); pg.position.x = sd * w * 0.47; beam.add(pg); const ch = Gm.rod(0.8, 0.025, m); ch.position.y = -0.4; pg.add(ch); const pan = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 6, 0, TAU, Math.PI / 2, Math.PI / 2), M.gold({ side: THREE.DoubleSide })); pan.position.y = -0.8; pg.add(pan); return pg; }); g.userData = { beam, pans }; return g; };
  const sigil = (n, r, m) => { const g = new THREE.Group(); g.add(Gm.ring(r, r * 0.05, m)); const pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.PI / 2; pts.push([Math.cos(a) * r, Math.sin(a) * r]); } pts.forEach((p, i) => { const q = pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), b = Gm.box(L, r * 0.07, r * 0.07, m); b.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0); b.rotation.z = Math.atan2(dy, dx); g.add(b); }); return g; };
  const glyph = (ch, s, c, e) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s), X.glyphMat(ch, { c, e, I: 1.6 })); return p; };

  /* ♈ 牡羊:一對 2.6 格寬的金色螺旋羊角(實體)往前撞 */
  add2('aries', { cast(G, ctx) { const f = X.front(G, ctx, 0), g = new THREE.Group(), m = brass({ c: 0xd09040, e: 0xffb060 }); [-1, 1].forEach(sd => { const h = horn(0.7, 0.16, m, 1.1); h.position.x = sd * 0.5; h.scale.x = sd; h.rotation.z = sd * 0.3; g.add(h); }); const skull = Gm.ball(0.4, M.silver({ c: 0xe8dcc8 })); skull.scale.set(1, 0.8, 1.3); skull.position.set(0, 0.3, 0.3); g.add(skull);
    X.pop(g, 0.7, (t) => { const k = X.ease.out(X.seg(t, 0, 0.2)), h = H(); g.position.set(h.x + Math.sin(f.a) * 2.2 * k, 1.6, h.z + Math.cos(f.a) * 2.2 * k); g.rotation.y = f.a; }, { s: 2.3, in: 0.08 }); } });

  /* ♌ 獅子:頭頂一顆 2.4 格的火焰獅頭(金臉、橘紅鬃毛) */
  add2('leo', { cast() { const g = lionHead(brass({ c: 0xe0a040 }), fireM()); X.pop(g, 1.2, (t) => { const h = H(); g.position.set(h.x, 2.5, h.z - 0.6); fc(g); }, { s: 1.6 }); } });

  /* ♐ 射手:身前立起一張 3 格高的金弓,射出的火箭是實體箭(箭頭 + 羽) */
  add2('sagittarius', { cast(G, ctx) { const a = X.aim(G, ctx), g = new THREE.Group(), m = brass(); const bow = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.11, 8, 30, Math.PI * 0.8), m); bow.rotation.z = Math.PI * 0.6; g.add(bow); /* 0.86:弦拉滿到搭箭點(兩段),箭從搭箭點穿過弓身朝前;弓背凸向施法方向(畫面上方) */
    const nx = 0.3, sm = M.silver({ glow: 0.5 }); [1, -1].forEach(sd => { const dx = nx + 0.49, dy = 1.29 * sd, L = Math.hypot(dx, dy), sg = Gm.box(0.03, L, 0.03, sm); sg.position.set((nx - 0.49) / 2, dy / 2, 0); sg.rotation.z = Math.atan2(-dx, dy); g.add(sg); });
    const ar = new THREE.Group(), sh = Gm.box(2.4, 0.05, 0.05, M.wood()); sh.position.x = nx - 1.2; ar.add(sh); const tip = Gm.cone(0.12, 0.35, fireM({ glow: 0.8 }), 4); tip.rotation.z = Math.PI / 2; tip.position.x = nx - 2.55; ar.add(tip); [-1, 1].forEach(sd => { const fe = Gm.box(0.32, 0.14, 0.02, fireM()); fe.position.set(nx - 0.12, sd * 0.07, 0); ar.add(fe); }); g.add(ar);
    X.pop(g, 0.8, () => { const h = H(); g.position.set(h.x, 2.2, h.z - 0.6); fc(g); g.rotateZ(-Math.PI / 2 + (a - Math.PI)); }, { s: 1.2, in: 0.1 }); },   /* 弓面正對鏡頭,但箭要轉到施法方向(八方向都一致) */
    bullet(b) { if ((b.r || 0.3) < 0.2) return; const f = X.ofB(b, 1.1), ar = new THREE.Group(), sh = Gm.rod(1.6, 0.04, M.wood()); sh.rotation.x = Math.PI / 2; ar.add(sh); const tip = Gm.cone(0.12, 0.35, fireM({ glow: 0.8 }), 4); tip.rotation.x = Math.PI / 2; tip.position.z = 0.95; ar.add(tip); [0, 1, 2].forEach(i => { const fe = Gm.box(0.02, 0.18, 0.35, fireM()); fe.position.z = -0.7; fe.rotation.z = i * Math.PI / 3; ar.add(fe); });
      X.put(ar, 2, (k, t) => { const p = f(); if (!p) { ar.visible = false; return; } ar.position.copy(p); ar.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); ar.scale.setScalar(1.4); }); } });

  /* ♋ 巨蟹:罩在身上的 2.6 格蟹殼(弧形甲殼 + 兩隻大螯) */
  add2('cancer', { cast() { const life = 1.6, g = new THREE.Group(), m = M.red({ c: 0xd05030, e: 0x90e0ff, glow: 0.1 }); const shell = new THREE.Mesh(new THREE.SphereGeometry(1.3, 20, 10, 0, TAU, 0, Math.PI * 0.45), m); shell.scale.set(1.2, 0.6, 1); g.add(shell);
    [-1, 1].forEach(sd => { const cl = new THREE.Group(), arm = Gm.ball(0.3, m); arm.scale.set(1.6, 0.7, 0.7); cl.add(arm); const p1 = Gm.cone(0.2, 0.6, m, 6), p2 = Gm.cone(0.14, 0.45, m, 6); p1.position.set(sd * 0.5, 0.05, 0.25); p1.rotation.x = Math.PI / 2 - 0.3; p2.position.set(sd * 0.5, -0.05, 0.25); p2.rotation.x = Math.PI / 2 + 0.3; cl.add(p1, p2); cl.position.set(sd * 1.3, 0.5, 0.8); g.add(cl); });
    X.pop(g, life, () => { const h = H(); g.position.set(h.x, 0.1, h.z); }, { s: 1.1, in: 0.25 }); } });

  /* ♏ 天蠍:身後豎起一條 3 格高的蠍尾(七節甲殼 + 毒針),每一刺往前甩 */
  const tail = (m, sm) => { const g = new THREE.Group(), segs = []; for (let i = 0; i < 7; i++) { const s = Gm.ball(0.28 - i * 0.015, m); s.scale.set(1, 0.8, 1.1); g.add(s); segs.push(s); } const st = Gm.cone(0.12, 0.6, sm, 6); g.add(st); g.userData = { segs, st }; return g; };
  const tailPose = (g, strike) => { const { segs, st } = g.userData; let x = 0, y = 0.3, a = 0.2; segs.forEach((s, i) => { a += 0.32 + strike * 0.12; x += Math.sin(a) * -0.4; y += Math.cos(a) * 0.4; s.position.set(0, y, x); }); st.position.set(0, y + Math.cos(a + 0.4) * 0.35, x - Math.sin(a + 0.4) * 0.35); st.rotation.x = Math.PI + a; };
  add2('scorpio', { cast() { const life = 1.3, g = tail(M.dark({ c: 0x3a1a40, e: 0x90ff60 }), M.jade({ c: 0x60c040, e: 0xe0ff90, glow: 0.6 }));
    X.pop(g, life, (t) => { const h = H(); g.position.set(h.x, 0, h.z + 0.4); g.rotation.y = h.a + Math.PI; tailPose(g, Math.max(0, Math.sin(t * 7.2))); }, { s: 1.6 }); } });

  /* ♓ 雙魚:兩條 1.4 格的實體水魚繞身迴游(一藍一綠) */
  add2('pisces', { cast() { const life = 1.8; [waterM(), M.jade({ c: 0x40a090, e: 0xb0ffe8 })].forEach((m, i) => { const f = fish(m, m); X.pop(f, life, (t) => { const h = H(), a = t * 3 + i * Math.PI; f.position.set(h.x + Math.sin(a) * 1.6, 1.0, h.z + Math.cos(a) * 1.6); f.rotation.y = a + Math.PI / 2; f.userData.tail.rotation.y = Math.sin(t * 14) * 0.5; }, { s: 1.4 }); }); } });

  /* ♊ 雙子:原地(分身)立起一座 2.6 格的 ♊ 星石門(兩根晶柱 + 上下兩道橫樑) */
  add2('gemini', { cast() { const h = H(), life = 4, g = new THREE.Group(), m = starM(); [-1, 1].forEach(sd => { const c = Gm.rod(2.2, 0.16, m); c.position.set(sd * 0.55, 1.2, 0); g.add(c); }); [0.15, 2.3].forEach(y => { const b = Gm.box(1.7, 0.2, 0.3, m); b.position.y = y; b.scale.x = 1; g.add(b); });
    X.pop(g, life, () => { g.position.set(h.x, 0, h.z); }, { s: 1.2, in: 0.3 }); } });

  /* ♎ 天秤:頭頂一座 3 格寬的黃銅天秤,兩邊秤盤化成護盾時擺平 */
  add2('libra', { cast() { const life = 1.6, g = scale3(3, brass()); X.pop(g, life, (t) => { const h = H(); g.position.set(h.x, 2.2, h.z - 0.6); const tilt = 0.3 * Math.cos(t * 6) * (1 - X.seg(t, 0, 1)); g.userData.beam.rotation.z = tilt; g.userData.pans.forEach(p => { p.rotation.z = -tilt; }); }, { s: 1.1 }); } });

  /* ♒ 水瓶:一只 2 格高的黃銅水瓶(細頸、雙耳)在頭上傾倒 */
  const amphora = (m) => { const pts = [[0, 0], [0.28, 0.02], [0.5, 0.35], [0.55, 0.8], [0.42, 1.2], [0.2, 1.45], [0.18, 1.75], [0.28, 1.85]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 20), m)); [-1, 1].forEach(sd => { const ear = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 12, Math.PI), m); ear.position.set(sd * 0.35, 1.45, 0); ear.rotation.z = sd > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(ear); }); return g; };
  add2('aquarius', { cast() { const g = amphora(brass({ side: THREE.DoubleSide })); X.pop(g, 1.3, (t) => { const h = H(); g.position.set(h.x - 0.5, 2.6, h.z - 0.6); g.rotation.z = -1.8 * X.ease.inOut(X.seg(t, 0, 0.4)); }, { s: 1.2 }); } });

  /* ♉ 金牛:一顆 2.4 格的金牛頭(寬額、兩隻大彎角、鼻環)在落點上方低頭 */
  const bullHead = (m, hm) => { const g = new THREE.Group(), hd = Gm.ball(0.6, m); hd.scale.set(1.1, 0.9, 1.1); g.add(hd); const mz = Gm.ball(0.38, m); mz.scale.set(1.2, 0.8, 0.9); mz.position.set(0, -0.35, 0.45); g.add(mz); const ring = Gm.ring(0.16, 0.035, M.gold({ glow: 0.5 })); ring.position.set(0, -0.55, 0.78); g.add(ring); [-1, 1].forEach(sd => { const h = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 8, 16, Math.PI * 0.7), hm); h.position.set(sd * 0.65, 0.4, 0); h.rotation.set(0, 0, sd > 0 ? -0.2 : Math.PI + 0.2); g.add(h); const ey = Gm.ball(0.07, M.red({ glow: 1 })); ey.position.set(sd * 0.3, 0.1, 0.55); g.add(ey); }); return g; };
  add2('taurus', { cast(G, ctx) { const f = X.front(G, ctx, 0), g = bullHead(brass({ c: 0xa07030 }), M.silver({ c: 0xe8e0d0 })); X.pop(g, 1.0, (t) => { const h = H(); g.position.set(h.x, 2.2 - 0.8 * X.ease.in(X.seg(t, 0.3, 0.5)), h.z - 0.6); fc(g); g.rotateX(0.5 * X.seg(t, 0.3, 0.5)); }, { s: 1.4 }); } });

  /* ♍ 處女:晶田中央立起一束 2.4 格高的金麥束(一把實體麥稈 + 麥穗 + 紅繩) */
  add2('virgo', { zone(z) { if (!once('virgo', 1)) return; const life = Math.min(3.2, z.life || 3), g = new THREE.Group(), m = M.gold({ c: 0xb08020, e: 0xffd060, metal: 0.2, glow: 0.12, rimK: 2.2 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, st = Gm.rod(2.2, 0.07, m); st.position.set(Math.cos(a) * 0.1, 1.1, Math.sin(a) * 0.1); st.rotation.set(Math.sin(a) * 0.18, 0, Math.cos(a) * 0.18); g.add(st); const ear = Gm.ball(0.12, m); ear.scale.set(0.8, 2.8, 0.8); ear.position.set(Math.cos(a) * 0.32, 2.3, Math.sin(a) * 0.32); ear.rotation.set(Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3); g.add(ear); } const rope = Gm.ring(0.16, 0.04, M.red()); rope.rotation.x = Math.PI / 2; rope.position.y = 0.9; g.add(rope);
    X.pop(g, life, () => { g.position.set(z.x, 0, z.z + 0.6); }, { s: 1.8, in: 0.35 }); } });

  /* ♑ 摩羯:陷阱觸發時,地面頂出一對 2 格高的石山羊角(往後彎) */
  add2('capricorn', { hit(e) { if (!once('capricorn', 1)) return; const g = new THREE.Group(), m = rockM({ e: 0xc0ffd0 }); [-1, 1].forEach(sd => { const h = horn(0.6, 0.15, m, 0.5); h.position.x = sd * 0.35; h.scale.x = sd; g.add(h); });
    X.pop(g, 1.0, (t) => { g.position.set(e.x, -1.2 * (1 - X.ease.back(X.seg(t, 0, 0.15))), e.z); }, { s: 1.8, in: 0.02 }); } });

  /* ☉ 太陽:追蹤的小太陽是實體金色日輪(盤 + 十六道光芒),熱度越高越大 */
  add2('pSun', { bullet(b) { { const g1 = ArcDirector.state('g1:pSun'); if (g1.t != null && X.now - g1.t < 0.3) return; g1.t = X.now; }  /* 0.86:每次施放只取第一顆(原本用半徑判斷,這招子彈半徑小於門檻,主體從來不出現) */ const f = X.ofB(b, 1.3), s = sunDisc(0.6, M.gold({ c: 0xf0a020, e: 0xffe080, glow: 0.35 })), big = 1 + Math.min(1, (b.r || 0.5) / 1.2);
    X.put(s, 3, (k, t) => { const p = f(); if (!p) { s.visible = false; return; } s.position.copy(p); fc(s); s.rotateZ(t * 2); s.scale.setScalar(big * 1.4 * X.ease.back(X.seg(t, 0, 0.15))); }); } });

  /* ☽ 月亮:每次彈跳的落點亮出一把 1.4 格的銀月刃(實體新月)旋轉 */
  add2('pMoon', { zap(x1, y1, z1, x2, y2, z2) { const c = Gm.crescent(0.7, 0.1, 0.12, M.silver({ c: 0xd0d8f0, glow: 0.3 })); X.pop(c, 0.45, (t) => { c.position.set(x1 + (x2 - x1) * X.ease.out(Math.min(1, t / 0.12)), 1.2, z1 + (z2 - z1) * X.ease.out(Math.min(1, t / 0.12))); fc(c); c.rotateZ(-t * 20); }, { s: 2, in: 0.05, out: 0.15 }); } });

  /* ☿ 水星:閃現起點留下一根 2.6 格的雙蛇杖(杖身 + 兩條纏繞的蛇 + 頂端雙翼) */
  const caduceus = () => { const g = new THREE.Group(), m = brass(); const r = Gm.rod(2.4, 0.06, m); r.position.y = 1.2; g.add(r); const top = Gm.ball(0.13, m); top.position.y = 2.45; g.add(top); [0, Math.PI].forEach((ph, i) => { const pts = []; for (let j = 0; j <= 30; j++) { const k = j / 30; pts.push(V3(Math.sin(k * TAU * 2 + ph) * 0.22, 0.2 + k * 1.9, Math.cos(k * TAU * 2 + ph) * 0.08)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.045, 6, false), i ? M.jade() : M.silver())); }); const w = X.wings({ span: 1.4, c: 0xc0d0ff, e: 0xffffff, I: 0.9, n: 6 }); w.position.y = 2.35; g.add(w); return g; };
  add2('pMercury', { cast() { const h = H(), g = caduceus(); X.pop(g, 1.2, () => { g.position.set(h.x, 0, h.z); }, { s: 1.8, in: 0.15 }); } });

  /* ♀ 金星:頭頂一面 2.2 格的金星手鏡(鏡框 + 十字柄 + 粉晶鏡面) */
  add2('pVenus', { cast() { const g = new THREE.Group(), m = M.gold({ c: 0xe0a070 }); g.add(Gm.ring(0.6, 0.09, m)); g.add(Gm.disc(0.55, 0.05, M.glass({ c: 0xffa0c8, e: 0xfff0f8, a: 0.7 }))); const s = Gm.box(0.12, 0.9, 0.1, m); s.position.y = -1.05; g.add(s); const c = Gm.box(0.6, 0.12, 0.1, m); c.position.y = -1.05; g.add(c);
    X.pop(g, 1.0, (t) => { const h = H(); g.position.set(h.x + 0.7, 2.4, h.z - 0.4); fc(g); }, { s: 1.3 }); } });

  /* ♂ 火星:每一枚火箭都是 0.9 格的實體火箭(彈身 + 彈頭 + 三片尾翼) */
  add2('pMars', { bullet(b) { const f = X.ofB(b, 1.0), g = new THREE.Group(), body = Gm.rod(0.7, 0.1, M.silver({ c: 0xd0d0d8 })); body.rotation.x = Math.PI / 2; g.add(body); const nose = Gm.cone(0.1, 0.28, fireM(), 10); nose.rotation.x = Math.PI / 2; nose.position.z = 0.49; g.add(nose); [0, 1, 2].forEach(i => { const fin = Gm.box(0.02, 0.22, 0.2, fireM()); fin.position.z = -0.28; fin.rotation.z = i * TAU / 3; fin.translateY(0.12); g.add(fin); });
    X.put(g, 2, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } g.position.copy(p); g.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); g.rotateZ(t * 12); g.scale.setScalar(1.3); }); } });

  /* ♃ 木星:身後升起一顆 2 格大的木星(橫條紋 + 大紅斑),巨大化期間一直在 */
  add2('pJupiter', { cast() { const life = 4, p = planet(1.0, 0xc8a070, 0xffe0b0, { vein: 1.0, ns: 1.2, band: 1 }); const spot = Gm.ball(0.22, M.red({ c: 0xb04020, e: 0xff9060, glow: 0.2 })); spot.scale.set(1.6, 0.8, 0.4); spot.position.set(0.3, -0.25, 0.92); p.add(spot);
    X.pop(p, life, (t) => { const h = H(); p.position.set(h.x - 1.4, 2.6, h.z - 0.8); p.rotation.y = t * 0.5; }, { s: 1, in: 0.4 }); } });

  /* ♅ 天王星:黑洞上方一顆 1.4 格的冰藍天王星,星環是直立的(天王星是躺著轉的) */
  add2('pUranus', { zone(z) { if (!once('pUranus', 1)) return; const life = Math.min(2.2, z.life || 2), p = planet(0.7, 0x80d0e0, 0xe0ffff, { ring: 1.9, rc: 0x90c0d0, vein: 0.3 }); p.userData.ring.rotation.set(0, Math.PI / 2, 0);
    X.pop(p, life, (t) => { p.position.set(z.x, 2.6, z.z + 0.4); p.rotation.set(0.2, t * 0.8, 0); }, { s: 1.2, in: 0.3 }); } });

  /* ♆ 海王星:巨浪前方舉起一把 3.2 格的金三叉戟,隨浪往前刺 */
  const trident = (m) => { const g = new THREE.Group(), sh = Gm.rod(3.0, 0.11, m); sh.position.y = 1.5; g.add(sh); const bar = Gm.box(0.9, 0.14, 0.14, m); bar.position.y = 3.0; g.add(bar); [-0.4, 0, 0.4].forEach(x => { const p = Gm.cone(0.13, x ? 0.6 : 0.8, m, 4); p.position.set(x, x ? 3.25 : 3.32, 0); g.add(p); }); return g; };
  add2('pNeptune', { cast(G, ctx) { const a = X.aim(G, ctx), g = trident(brass({ e: 0x90e0ff })); X.pop(g, 0.9, (t) => { const h = H(), k = X.ease.out(X.seg(t, 0.05, 0.35)); g.position.set(h.x + Math.sin(a) * (0.6 + 1.2 * k), 1.8, h.z + Math.cos(a) * (0.6 + 1.2 * k) + 0.8); g.rotation.set(Math.PI / 2 - 0.5, a, 0, 'YXZ'); }, { s: 1.9 }); } });

  /* ♇ 冥王星:冥王印上方一把 2.8 格的黑鐵雙叉戟(冥王的權杖)倒插下去 */
  add2('pPluto', { zone(z) { if (!once('pPluto', 1)) return; const g = new THREE.Group(), m = M.dark({ c: 0x4a2a60, e: 0xd080ff, glow: 0.2, rimK: 2.8 }); const sh = Gm.rod(2.6, 0.11, m); sh.position.y = 1.3; g.add(sh); const bar = Gm.box(0.6, 0.14, 0.14, m); bar.position.y = 2.6; g.add(bar); [-0.22, 0.22].forEach(x => { const p = Gm.cone(0.13, 0.65, m, 4); p.position.set(x, 2.85, 0); g.add(p); });
    X.pop(g, 1.6, (t) => { g.position.set(z.x, 3.3 + 2 * (1 - X.ease.in(X.seg(t, 0, 0.2))), z.z + 1.0); g.rotation.set(Math.PI, 0, 0.15); }, { s: 1.6, in: 0.02 }); } });

  /* 星象共鳴四式:場中立起一座 2.6 格的黃銅渾天儀,中間嵌著該元素的煉金三角(火▲ 水▼ 風△橫 土▽橫) */
  const armillary = (m) => { const g = new THREE.Group(), r1 = Gm.ring(1.2, 0.06, m), r2 = Gm.ring(1.05, 0.05, m), r3 = Gm.ring(0.9, 0.05, m); r2.rotation.x = Math.PI / 2; g.add(r1, r2, r3); const post = Gm.rod(1.2, 0.07, m); post.position.y = -1.6; g.add(post); const base = Gm.disc(0.5, 0.15, m); base.rotation.x = 0; base.position.y = -2.2; base.rotation.x = Math.PI / 2; g.add(base); g.userData = { r1, r2, r3 }; return g; };
  const resonance = (id, ev, tri, em) => add2(id, { [ev](z) { if (!once(id, 1.5)) return; const h = H(), x = z && z.x != null ? z.x : h.x, zz = z && z.z != null ? z.z : h.z, life = Math.min(3, (z && z.life) || 3), g = armillary(brass()); const t = sigil(3, 0.55, em); t.rotation.z = tri; g.add(t);
    X.pop(g, life, (tt) => { g.position.set(x, 2.3, zz + 0.4); g.userData.r1.rotation.y = tt * 1.2; g.userData.r3.rotation.set(tt * 1.6, 0, 0.6); t.quaternion.copy(V.G && V.G.camera ? V.G.camera.quaternion : t.quaternion); t.rotateZ(tri); }, { s: 1.15, in: 0.3 }); } });
  resonance('aResFire', 'zone', 0, fireM({ glow: 0.7 }));
  resonance('aResWater', 'cast', Math.PI, waterM({ glow: 0.5 }));
  resonance('aResAir', 'cast', 0, M.jade({ c: 0x80e0c0, glow: 0.6 }));
  resonance('aResEarth', 'cast', Math.PI, rockM({ glow: 0.4, e: 0xffd080 }));

  /* 熔岩煉獄:場中升起一座 3.2 格高的火山(岩錐 + 發光熔岩紋 + 火口) */
  add2('aRealmFire', { zone(z) { if (!once('aRealmFire', 3)) return; const life = Math.min(5, z.life || 5), g = new THREE.Group(), m = rockM({ c: 0x4a3028, e: 0xff5010, vein: 2.4, ns: 3 }); const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.4, 2.6, 14, 1, true), M.stone({ c: 0x4a3028, e: 0xff5010, vein: 2.4, ns: 3, side: THREE.DoubleSide })); cone.position.y = 1.3; g.add(cone); const lava = Gm.disc(0.58, 0.05, fireM({ glow: 1.2 })); lava.rotation.x = 0; lava.position.y = 2.5; lava.rotation.x = Math.PI / 2 * 0 + 0; const lv = new THREE.Mesh(new THREE.CircleGeometry(0.58, 20), fireM({ glow: 1.2 })); lv.rotation.x = -Math.PI / 2; lv.position.y = 2.45; g.add(lv);
    const h = H(); X.pop(g, life, () => { g.position.set(h.x, 0, h.z - 3.2); }, { s: 1, in: 0.5 }); } });

  /* 深海漩渦:場中三圈逆旋的實體浪環(彎曲浪片),中心一顆巨大海螺 */
  add2('aRealmWater', { zone(z) { if (!once('aRealmWater', 3)) return; const life = Math.min(5, z.life || 5), g = new THREE.Group(), rings = [2.6, 1.8, 1.0].map((r, i) => { const rg = new THREE.Group(); for (let j = 0; j < 8; j++) { const w = new THREE.Mesh(new THREE.TorusGeometry(r, 0.12 + i * 0.03, 6, 10, TAU / 10), waterM()); w.rotation.set(Math.PI / 2, 0, j / 8 * TAU); w.position.y = 0.2 + i * 0.15; rg.add(w); } g.add(rg); return rg; });
    const shell = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 14), M.silver({ c: 0xf0d0c0, e: 0xffe0f0, metal: 0.1 })); shell.position.y = 1.2; shell.rotation.z = 0.6; g.add(shell); const h = H();
    X.pop(g, life, (t) => { g.position.set(h.x + 2.6, 0.6, h.z - 0.6); rings.forEach((r, i) => { r.rotation.y = t * (i % 2 ? -1.5 : 1.2); }); shell.rotation.y = t; }, { s: 1.4, in: 0.5 }); } });

  /* 天穹風暴:頭頂一座 3 格的黃銅風向儀(箭頭 + 四方位字 + 旋轉風杯),周圍一圈烏雲 */
  add2('aRealmAir', { zone(z) { if (!once('aRealmAir', 3)) return; const life = Math.min(5, z.life || 5), g = new THREE.Group(), m = brass(); const post = Gm.rod(2.4, 0.06, m); post.position.y = 1.2; g.add(post); const arrow = new THREE.Group(), sh = Gm.box(2.2, 0.08, 0.08, m); arrow.add(sh); const tip = Gm.cone(0.16, 0.4, m, 4); tip.rotation.z = -Math.PI / 2; tip.position.x = 1.2; arrow.add(tip); const tl = Gm.box(0.02, 0.4, 0.45, m); tl.position.x = -1.05; arrow.add(tl); arrow.position.y = 2.5; g.add(arrow);
    ['N', 'E', 'S', 'W'].forEach((ch, i) => { const a = i / 4 * TAU, p = glyph(ch, 0.4, 0x8a5a10, 0xfff0c0); p.position.set(Math.cos(a) * 0.9, 2.1, Math.sin(a) * 0.9); g.add(p); }); const cm = M.stone({ c: 0x505868, e: 0xa0c8ff, vein: 0.3, metal: 0 }); for (let i = 0; i < 10; i++) { const b = Gm.ball(0.5 + (i % 3) * 0.2, cm), a = i / 10 * TAU; b.position.set(Math.cos(a) * 2.3, 3.6 + (i % 2) * 0.2, Math.sin(a) * 1.4); g.add(b); } const h = H();
    X.pop(g, life, (t) => { g.position.set(h.x, 0, h.z - 1.2); arrow.rotation.y = Math.sin(t * 2) * 1.5 + t; }, { s: 1, in: 0.4 }); } });

  /* 大地震怒:四根 3 格高的岩柱從地底頂出、輪流震動 */
  add2('aRealmEarth', { zone(z) { if (!once('aRealmEarth', 3)) return; const life = Math.min(5, z.life || 5), h = H(); X.circlePts(h.x, h.z - 0.5, 3.4, 5, 0.3).forEach((p, i) => { const g = new THREE.Group(), m = rockM({ e: 0xffc040, vein: 1.8 }); [[0.7, 1.4, 0], [0.5, 1.2, 1.3], [0.3, 0.9, 2.4]].forEach(([r, hh, y]) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, hh, 6), m); c.position.y = y + hh / 2; c.rotation.y = y; g.add(c); });
      X.pop(g, life, (t) => { g.position.set(p.x + 0.06 * Math.sin(t * 40 + i), -3.3 * (1 - X.ease.out(X.seg(t, i * 0.08, 0.3 + i * 0.08))), p.z); }, { in: 0 }); }); } });

  /* 日月同輝:貫穿出去的是 1.6 格的實體金日輪,飛回來時翻成銀色新月 */
  add2('aSunMoon', { bullet(b) { { const g1 = ArcDirector.state('g1:aSunMoon'); if (g1.t != null && X.now - g1.t < 0.3) return; g1.t = X.now; }  /* 0.86:每次施放只取第一顆(原本用半徑判斷,這招子彈半徑小於門檻,主體從來不出現) */ const f = X.ofB(b, 1.2), s = sunDisc(0.6, M.gold({ c: 0xf0a020, e: 0xffe080, glow: 0.35 })), m = Gm.crescent(0.8, 0.1, 0.14, M.silver({ glow: 0.3 })), g = new THREE.Group(); g.add(s, m);
    X.put(g, 2.4, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } g.position.copy(p); fc(g); g.rotateZ(t * 6); const back = (b.vz || 0) > 0 ? 1 : 0; s.visible = !back; m.visible = !!back; g.scale.setScalar(1.4); }); } });

  /* 重力超新星:場中一顆 1.6 格的黑洞(全黑球 + 傾斜吸積盤 + 金邊),火箭被捲進去 */
  add2('aNova', { zone(z) { if (!once('aNova', 1.5)) return; const g = new THREE.Group(); g.add(Gm.ball(0.8, M.dark({ c: 0x050308, e: 0xff9040, rimK: 3, vein: 0, glow: 0 }))); const disc = new THREE.Mesh(new THREE.RingGeometry(1.0, 2.2, 48), M.gold({ c: 0xc05020, e: 0xffa060, glow: 0.2, I: 1.0, side: THREE.DoubleSide, a: 0.8, vein: 1.2, ns: 5 })); disc.rotation.x = Math.PI / 2 - 0.35; g.add(disc);
    X.pop(g, 1.5, (t) => { g.position.set(z.x, 1.4, z.z); disc.rotation.z = t * 3; }, { s: 1, in: 0.3, out: 0.15 }); } });

  /* 金火相會:頭頂一個 2.4 格的 ♀♂ 交扣徽(金星環 + 火星箭環),愛心火箭從徽裡飛出 */
  add2('aVenusMars', { cast() { const g = new THREE.Group(), v = Gm.ring(0.5, 0.08, M.gold({ c: 0xe0a0b0, e: 0xffd0e0 })), m = Gm.ring(0.5, 0.08, fireM()); v.position.x = -0.35; m.position.x = 0.35; g.add(v, m); const c1 = Gm.box(0.08, 0.5, 0.08, v.material); c1.position.set(-0.35, -0.75, 0); const c2 = Gm.box(0.35, 0.08, 0.08, v.material); c2.position.set(-0.35, -0.7, 0); const ar = Gm.box(0.08, 0.5, 0.08, m.material); ar.position.set(0.68, 0.48, 0); ar.rotation.z = -Math.PI / 4; const tip = Gm.cone(0.12, 0.25, m.material, 4); tip.position.set(0.85, 0.66, 0); tip.rotation.z = -Math.PI / 4; g.add(c1, c2, ar, tip);
    X.pop(g, 1.4, (t) => { const h = H(); g.position.set(h.x, 2.5, h.z - 0.6); fc(g); }, { s: 1.6 }); } });

  /* 木土大合相:頭頂並排兩顆大星球(木星條紋、土星帶環),各 1.6 格 */
  add2('aGreatConj', { cast() { const life = 5, j = planet(0.85, 0xc8a070, 0xffe0b0, { vein: 1.0, ns: 1.2 }), s = planet(0.7, 0xd8c08a, 0xfff0c0, { ring: 2.1, vein: 0.5 }); s.userData.ring.rotation.x = Math.PI / 2 - 0.45;
    X.pop(j, life, (t) => { const h = H(); j.position.set(h.x - 1.3, 2.8, h.z - 0.8); j.rotation.y = t * 0.6; }, { s: 1, in: 0.4 }); X.pop(s, life, (t) => { const h = H(); s.position.set(h.x + 1.3, 2.8, h.z - 0.8); s.rotation.y = -t * 0.4; }, { s: 1, in: 0.4, d: 0.1 }); } });

  /* 水星入雙子:閃現起點留下雙蛇杖 + 兩根星石柱 */
  add2('aMercGemini', { cast() { const h = H(), g = caduceus(); X.pop(g, 3, () => { g.position.set(h.x, 0, h.z); }, { s: 1.2, in: 0.15 }); [-1, 1].forEach(sd => { const c = new THREE.Group(), col = Gm.rod(2.2, 0.16, starM()); col.position.y = 1.1; c.add(col); const cap = Gm.box(0.5, 0.18, 0.5, starM()); cap.position.y = 2.3; c.add(cap); X.pop(c, 3, () => { c.position.set(h.x + sd * 1.1, 0, h.z + 0.2); }, { s: 1, in: 0.3 }); }); } });

  /* 冥王入天蠍:身後一條黑紫蠍尾 + 冥王雙叉戟交叉 */
  add2('aPlutoScorp', { cast() { const life = 1.4, g = tail(M.dark({ c: 0x2a1030, e: 0xc060ff }), M.dark({ c: 0x501060, e: 0xff80ff, glow: 0.6 })); X.pop(g, life, (t) => { const h = H(); g.position.set(h.x, 0, h.z + 0.4); g.rotation.y = h.a + Math.PI; tailPose(g, Math.max(0, Math.sin(t * 6))); }, { s: 1.8 }); } });

  /* 烈日王座‧太陽歸位:身後一座 3.6 格高的黃金王座(座面 + 高背 + 扶手),背上嵌一輪太陽 */
  add2('aSunThrone', { cast() { const life = 2.4, h = H(), g = new THREE.Group(), m = M.gold({ c: 0xc88a28, e: 0xffd070, glow: 0.15 }); const seat = Gm.box(1.6, 0.4, 1.3, m); seat.position.y = 0.9; g.add(seat); const back = Gm.box(1.6, 2.4, 0.3, m); back.position.set(0, 2.2, -0.55); g.add(back); [-1, 1].forEach(sd => { const a = Gm.box(0.25, 0.4, 1.3, m); a.position.set(sd * 0.85, 1.3, 0); g.add(a); [0.5, -0.5].forEach(z => { const l = Gm.box(0.2, 0.7, 0.2, m); l.position.set(sd * 0.7, 0.35, z); g.add(l); }); });
    const s = sunDisc(0.55, M.gold({ c: 0xf0a020, e: 0xffe080, glow: 0.5 })); s.position.set(0, 3.2, -0.38); g.add(s);
    X.pop(g, life, (t) => { g.position.set(h.x, -3.6 * (1 - X.ease.out(X.seg(t, 0, 0.35))), h.z - 1.4); s.rotation.z = t * 0.8; }, { s: 1.15, in: 0 }); } });

  /* 九星連珠‧黃道天罰:九顆實體行星沿射線排成一直線(大小、顏色、星環各自不同) */
  add2('aNine', { zone(z) { if (!once('aNine', 3)) return; const life = Math.min(3.2, z.life || 3), h = H(), st9 = ArcDirector.state ? ArcDirector.state('aNine') : {}, a = st9.a != null ? st9.a : (Math.atan2(z.x - h.x, z.z - h.z) || Math.PI);
    const P = [[0.25, 0x9a8a80], [0.35, 0xe0c080], [0.38, 0x4a90d0], [0.3, 0xc04020], [0.6, 0xc8a070], [0.5, 0xd8c08a, 1], [0.42, 0x80d0e0], [0.42, 0x3a60d0], [0.22, 0xb0a090]];
    P.forEach(([r, c, ring], i) => { const p = planet(r, c, 0xfff0d0, { ring: ring ? 2.0 : 0, vein: 0.6 }); if (p.userData.ring) p.userData.ring.rotation.x = Math.PI / 2 - 0.4; const d = 1.0 + i * 0.9;
      X.pop(p, life, (t) => { p.position.set(h.x + Math.sin(a) * d, 2.4, h.z + Math.cos(a) * d); p.rotation.y = t * (0.5 + i * 0.1); }, { s: 1.3, d: i * 0.05, in: 0.25 }); }); } });
  if (X.aug.aSunThrone) X.aug.aSunThrone.k = 0.32;
});
