/* ============================================
   秘儀地城 · 典藏加強第二輪:干支(04uBb)
   十天干用山海經的神物(建木、纏龍藤、金烏、燭龍、不周山、息壤、干將、莫邪、北冥之鯤、甘霖淨瓶),
   十二生肖做成 2 格上下的實體塑像(青銅、玉、瓷、漆金),組合技與大招把這些主角組起來。
============================================ */
(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on || !ArcDirector.X.pop) return;
  const D = ArcDirector, X = D.X, V = ArcVfx, M = X.M, Gm = X.G, add2 = X.add2, TAU = Math.PI * 2;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const H = () => X.hero(), fc = X.faceCam;
  const once = (k, gap) => { const s = D.state('aug2:' + k); if (s.t != null && X.now - s.t < (gap || 0.5)) return false; s.t = X.now; return true; };
  const bronze = (o) => M.gold(Object.assign({ c: 0x8a6a38, e: 0xffd080, metal: 0.6, rimK: 1.6, glow: 0.1, vein: 0.5, ns: 6 }, o || {}));
  const lacq = (o) => M.red(Object.assign({ c: 0xb02818, e: 0xffb060, glow: 0.12 }, o || {}));
  const gilt = (o) => M.gold(Object.assign({ c: 0xd8a030, e: 0xffe090, glow: 0.25 }, o || {}));
  const jadeM = (o) => M.jade(Object.assign({ c: 0x5ab08a, e: 0xd0ffe8 }, o || {}));
  const porc = (o) => M.silver(Object.assign({ c: 0xf0ece4, e: 0xb0d8ff, metal: 0.05, glow: 0.12, rimK: 2 }, o || {}));
  const woodM = (o) => M.wood(Object.assign({ c: 0x6a4a28, e: 0xb0ff80, vein: 1.0 }, o || {}));
  const rockM = (o) => M.stone(Object.assign({ c: 0x8a7a68, e: 0xffc080, vein: 1.2 }, o || {}));
  const waterM = (o) => M.ice(Object.assign({ c: 0x2a70b8, e: 0x90e0ff, a: 0.95 }, o || {}));
  const fireM = (o) => M.red(Object.assign({ c: 0xe05a18, e: 0xffc060, glow: 0.4 }, o || {}));

  /* 四足塑像:身、頭、吻、四腿、耳、角、尾都能調,朝 +z。o.s 整體大小 */
  const quad = (o) => { const g = new THREE.Group(), m = o.m, s = 1; const body = Gm.ball(0.5, m); body.scale.set(o.bw || 0.8, o.bh || 0.75, o.bl || 1.5); body.position.y = o.lh || 0.85; g.add(body);
    const head = Gm.ball(o.hr || 0.32, m); head.position.set(0, (o.lh || 0.85) + (o.hy || 0.35), (o.bl || 1.5) * 0.5 + 0.15); g.add(head);
    const sn = Gm.ball((o.hr || 0.32) * 0.6, m); sn.scale.set(1, 0.8, o.snout || 1.3); sn.position.set(0, head.position.y - 0.1, head.position.z + (o.hr || 0.32) * 0.8); g.add(sn);
    const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([sx, sz]) => { const l = Gm.rod(o.lh || 0.85, o.lr || 0.09, m); l.geometry.translate(0, -(o.lh || 0.85) / 2, 0); l.position.set(sx * (o.bw || 0.8) * 0.3, o.lh || 0.85, sz * (o.bl || 1.5) * 0.28); g.add(l); return l; });
    if (o.ears) [-1, 1].forEach(sd => { const e = Gm.cone(0.08, o.ears, o.em || m, 5); e.position.set(sd * 0.16, head.position.y + (o.hr || 0.32) * 0.8 + o.ears * 0.3, head.position.z - 0.05); e.rotation.z = -sd * 0.25; g.add(e); });
    if (o.horns) [-1, 1].forEach(sd => { const h = new THREE.Mesh(new THREE.TorusGeometry(o.horns, 0.06, 6, 12, Math.PI * 0.8), o.hm || m); h.position.set(sd * 0.2, head.position.y + 0.25, head.position.z - 0.1); h.rotation.set(0, sd > 0 ? 0 : Math.PI, 0.6 * sd); g.add(h); });
    if (o.tail) { const t = Gm.cone(0.07, o.tail, m, 6); t.position.set(0, (o.lh || 0.85) + 0.1, -(o.bl || 1.5) * 0.5 - o.tail * 0.35); t.rotation.x = -1.9; g.add(t); }
    [-1, 1].forEach(sd => { const e = Gm.ball(0.05, M.gold({ glow: 1.2, e: 0xffe0a0 })); e.position.set(sd * (o.hr || 0.32) * 0.5, head.position.y + 0.08, head.position.z + (o.hr || 0.32) * 0.75); g.add(e); });
    g.userData = { legs, head };
    g.run = (t, sp) => legs.forEach((l, i) => { l.rotation.x = Math.sin(t * (sp || 18) + (i % 2) * Math.PI + (i > 1 ? 0.6 : 0)) * 0.6; });
    return g; };
  const ANIM = {
    rat: () => quad({ m: porc({ c: 0xb8b0a0 }), bw: 0.5, bh: 0.45, bl: 0.9, lh: 0.25, lr: 0.05, hr: 0.22, snout: 1.8, ears: 0.18, tail: 0.9 }),
    ox: () => quad({ m: bronze({ c: 0x5a5a60, e: 0xffa060 }), bw: 1.0, bh: 0.9, bl: 1.7, lh: 0.8, lr: 0.14, hr: 0.38, snout: 1.1, horns: 0.35, hm: porc({ c: 0xe8e0d0 }), tail: 0.5 }),
    goat: () => quad({ m: porc({ c: 0xf4f0e8 }), bw: 0.7, bh: 0.7, bl: 1.2, lh: 0.7, lr: 0.07, hr: 0.28, snout: 1.4, horns: 0.25, hm: gilt(), tail: 0.25 }),
    pig: () => quad({ m: porc({ c: 0xf0b0b0, e: 0xffe0e8 }), bw: 1.1, bh: 1.0, bl: 1.4, lh: 0.4, lr: 0.12, hr: 0.38, snout: 0.7, ears: 0.2, tail: 0.2 }),
    dog: () => quad({ m: lacq({ c: 0xc04020 }), bw: 0.6, bh: 0.6, bl: 1.3, lh: 0.6, lr: 0.07, hr: 0.28, snout: 1.6, ears: 0.25, tail: 0.6 }),
    tiger: () => quad({ m: M.gold({ c: 0xd08a28, e: 0xffd090, vein: 1.6, ns: 7, glow: 0.12 }), bw: 0.8, bh: 0.7, bl: 1.6, lh: 0.7, lr: 0.1, hr: 0.36, snout: 1.0, ears: 0.15, tail: 1.0 }),
    rabbit: () => quad({ m: jadeM({ c: 0xd8f0e0, e: 0xffffff }), bw: 0.7, bh: 0.8, bl: 0.9, lh: 0.3, lr: 0.07, hr: 0.3, snout: 0.8, ears: 0.6, tail: 0.15 }),
    horse: () => quad({ m: fireM({ c: 0xc03818 }), bw: 0.7, bh: 0.75, bl: 1.6, lh: 0.95, lr: 0.07, hr: 0.25, hy: 0.65, snout: 1.9, ears: 0.15, tail: 0.9 })
  };
  /* 鳥:身、頭、喙、翅(羽翼殼)、尾羽;o.legs 幾隻腳(金烏三足) */
  const bird = (o) => { const g = new THREE.Group(), m = o.m, b = Gm.ball(0.45, m); b.scale.set(0.8, 0.8, 1.3); g.add(b); const hd = Gm.ball(0.26, m); hd.position.set(0, 0.35, 0.5); g.add(hd); const bk = Gm.cone(0.08, 0.3, o.bm || gilt(), 6); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.32, 0.8); g.add(bk);
    if (o.comb) { const c = Gm.box(0.05, 0.25, 0.3, lacq({ glow: 0.4 })); c.position.set(0, 0.62, 0.48); g.add(c); }
    const w = X.wings({ span: o.span || 2.4, c: o.wc || 0xffa040, e: o.we || 0xfff0c0, I: 0.95, n: 8 }); w.position.set(0, 0.25, 0); w.rotation.x = -0.2; g.add(w); g.userData.w = w;
    for (let i = 0; i < 5; i++) { const t = Gm.box(0.08, 0.04, 0.9 + (i === 2 ? 0.3 : 0), o.tm || m); t.position.set((i - 2) * 0.09, 0.05, -0.9); t.rotation.y = (i - 2) * 0.18; g.add(t); }
    for (let i = 0; i < (o.legs || 0); i++) { const l = Gm.rod(0.4, 0.035, o.bm || gilt()); l.position.set((i - (o.legs - 1) / 2) * 0.14, -0.45, 0.05); g.add(l); }
    return g; };
  /* 龍頭 / 鯤 / 劍 / 樹 */
  const dragonHead = (m, hm) => { const g = new THREE.Group(), hd = Gm.ball(0.4, m); hd.scale.set(0.8, 0.7, 1.4); g.add(hd); const jaw = Gm.ball(0.3, m); jaw.scale.set(0.7, 0.35, 1.3); jaw.position.set(0, -0.25, 0.25); jaw.rotation.x = 0.4; g.add(jaw); [-1, 1].forEach(sd => { const h = Gm.cone(0.06, 0.6, hm, 6); h.position.set(sd * 0.18, 0.35, -0.3); h.rotation.x = -1.0; g.add(h); const ey = Gm.ball(0.07, M.gold({ glow: 1.2 })); ey.position.set(sd * 0.2, 0.1, 0.35); g.add(ey); const w = Gm.cone(0.03, 0.7, hm, 4); w.position.set(sd * 0.25, -0.1, 0.7); w.rotation.set(1.4, 0, sd * 0.5); g.add(w); }); return g; };
  const kun = (m) => { const g = new THREE.Group(), b = Gm.ball(1, m); b.scale.set(0.8, 0.7, 2.2); g.add(b); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.2, 3), m); tl.scale.set(1.4, 1, 0.15); tl.rotation.set(-Math.PI / 2, 0, Math.PI / 2); tl.position.z = -2.5; g.add(tl); [-1, 1].forEach(sd => { const f = Gm.cone(0.35, 1.0, m, 3); f.scale.set(0.2, 1, 1); f.rotation.set(0, 0, sd * 1.9); f.position.set(sd * 0.8, -0.2, 0.6); g.add(f); const e = Gm.ball(0.09, M.gold({ glow: 1 })); e.position.set(sd * 0.5, 0.15, 1.7); g.add(e); }); g.userData.tail = tl; return g; };
  const sword = (len, m, hm) => { const g = new THREE.Group(), b = Gm.blade(len, len * 0.09, m); b.position.y = 0.25; g.add(b); const gd = Gm.box(len * 0.28, 0.1, 0.12, hm); gd.position.y = 0.22; g.add(gd); const gr = Gm.rod(len * 0.2, 0.05, hm); gr.position.y = 0.1 - len * 0.1; g.add(gr); const tas = Gm.ball(0.07, lacq({ glow: 0.5 })); tas.position.y = -len * 0.22; g.add(tas); return g; };
  const bigTree = (h, m, lm) => { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.08, h * 0.13, h, 10), m); t.geometry.translate(0, h / 2, 0); g.add(t); for (let i = 0; i < 9; i++) { const k = i / 9, b = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.02, h * 0.04, h * 0.35, 6), m); b.geometry.translate(0, h * 0.175, 0); b.position.y = h * (0.35 + k * 0.6); b.rotation.set(1.0 - k * 0.4, i * 2.4, 0, 'YXZ'); g.add(b); const lf = Gm.ball(h * 0.09, lm); lf.position.set(Math.sin(i * 2.4) * h * 0.28, h * (0.45 + k * 0.65), Math.cos(i * 2.4) * h * 0.28); lf.scale.set(1, 0.55, 1); g.add(lf); } return g; };

  /* 甲 建木:前方竄出一棵 4 格高的通天神木(實體樹幹 + 九枝 + 葉團) */
  add2('jia', { cast(G, ctx) { const f = X.front(G, ctx, 2.6), t = bigTree(5, woodM({ c: 0x5a3a20 }), jadeM({ c: 0x4a9a40, e: 0xd0ffa0, glow: 0.2 })); X.pop(t, 1.4, (tt) => { t.position.set(f.x, 0, f.z); t.scale.y = 1; t.position.y = -4 * (1 - X.ease.out(X.seg(tt, 0, 0.35))); }, { s: 1, in: 0 }); } });

  /* 乙 纏龍藤:鎖定處一條 2.6 格高、像龍一樣盤上去的實體青藤(螺旋粗藤 + 葉片 + 藤首) */
  add2('yi', { zone(z) { if (!once('yi', 1)) return; const life = Math.min(3, z.life || 3), pts = []; for (let i = 0; i <= 40; i++) { const k = i / 40; pts.push(V3(Math.cos(k * TAU * 2.5) * (0.9 - k * 0.4), k * 2.6, Math.sin(k * TAU * 2.5) * (0.9 - k * 0.4))); } const g = new THREE.Group(), m = woodM({ c: 0x4a3a1a, e: 0xc0ff80, vein: 1.4 }); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.17, 6, false), m));
    for (let i = 0; i < 8; i++) { const p = pts[i * 5], l = Gm.ball(0.18, jadeM({ c: 0x6ac040 })); l.scale.set(1.4, 0.3, 0.7); l.position.copy(p); l.rotation.y = i; g.add(l); } const hd = Gm.ball(0.16, m); hd.position.copy(pts[40]); g.add(hd);
    X.pop(g, life, (t) => { g.position.set(z.x, 0, z.z); g.rotation.y = t * 0.5; g.scale.set(1.9, 1.9 * (X.ease.out(X.seg(t, 0, 0.4)) + 0.001), 1.9); }, { s: 1, in: 0 }); } });

  /* 丙 金烏:追蹤火球是一隻 2 格展翼的實體三足金烏 */
  add2('bing', { bullet(b) { if ((b.r || 0.4) < 0.3) return; const f = X.ofB(b, 1.2), g = bird({ m: gilt({ c: 0xe8a020 }), legs: 3, span: 2.6, wc: 0xff9020, we: 0xffe0a0 });
    X.put(g, 2, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } g.position.copy(p); g.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); g.userData.w.flap(Math.sin(t * 16) * 0.5, 0); g.scale.setScalar(1.3); }); } });

  /* 丁 燭龍:英雄頭頂浮出一顆 2.6 格的朱漆燭龍頭(額上一支燭火),噴火期間跟著轉 */
  add2('ding', { zone(z) { if (!once('ding', 1)) return; const life = Math.min(1.7, z.life || 1.5), g = dragonHead(lacq(), gilt()); const cd = Gm.rod(0.35, 0.06, porc()); cd.position.set(0, 0.55, 0); g.add(cd); const fl = Gm.cone(0.1, 0.3, fireM({ glow: 1.2 }), 8); fl.position.set(0, 0.85, 0); g.add(fl);
    X.pop(g, life, () => { const h = H(); g.position.set(h.x, 2.0, h.z); g.rotation.y = Math.atan2(z.x - h.x, z.z - h.z); }, { s: 2.2 }); } });

  /* 戊 不周山:鎖定處砸下一根 4 格高的斷裂天柱(石柱、裂紋發光) */
  add2('wu', { spike(x, z) { if (!once('wu', 0.6)) return; const g = new THREE.Group(), m = rockM({ e: 0xffa040, vein: 2 }); const c = Gm.rod(3.6, 0.5, m); c.position.y = 1.8; g.add(c); const cap = Gm.box(1.3, 0.35, 1.3, m); cap.position.y = 3.7; g.add(cap); const br = Gm.box(1.0, 0.3, 1.0, m); br.position.set(0.3, 4.1, 0); br.rotation.z = 0.5; g.add(br);
    X.pop(g, 1.2, (t) => { g.position.set(x, 4 * (1 - X.ease.in(X.seg(t, 0, 0.12))), z); g.rotation.z = 0.12; }, { s: 1, in: 0.02 }); } });

  /* 己 息壤:腳下隆起一座 2 格的神土丘(土丘 + 冒出的嫩芽),丘會自己長大 */
  add2('ji', { zone(z) { if (!once('ji', 1)) return; const life = Math.min(4, z.life || 4), g = new THREE.Group(), mound = new THREE.Mesh(new THREE.SphereGeometry(1.6, 20, 10, 0, TAU, 0, Math.PI / 2), M.stone({ c: 0x9a7040, e: 0xffd080, vein: 1, side: THREE.DoubleSide })); mound.scale.y = 0.35; g.add(mound);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, sp = Gm.cone(0.08, 0.5, jadeM({ c: 0x6ac040 }), 5); sp.position.set(Math.cos(a) * 0.9, 0.55, Math.sin(a) * 0.9); g.add(sp); }
    X.pop(g, life, (t) => { g.position.set(z.x, 0, z.z); const gr = 0.8 + 0.4 * (t / life); g.scale.set(gr, gr, gr); }, { s: 1, in: 0.3 }); } });

  /* 庚 干將:一把 3 格長的青銅雄劍跟著三段斬揮動,最後往前刺 */
  add2('geng', { cast(G, ctx) { const a = X.aim(G, ctx), s = sword(3, bronze({ e: 0xffe0a0, glow: 0.2 }), gilt()); X.pop(s, 0.85, (t) => { const h = H(), ph = t < 0.25 ? -1.2 + 9.6 * t : t < 0.5 ? 1.2 - 9.6 * (t - 0.25) : 0, push = X.ease.out(X.seg(t, 0.5, 0.7)) * 1.4; s.position.set(h.x + Math.sin(a) * (0.5 + push), 1.1, h.z + Math.cos(a) * (0.5 + push)); s.rotation.set(Math.PI / 2, 0, 0); s.rotation.order = 'YXZ'; s.rotation.y = a + ph; }, { s: 1 }); } });

  /* 辛 莫邪:兩把迴旋飛劍是 1.8 格的實體雌劍(銀刃、紅穗),飛行時劍身自轉 */
  add2('xin', { bullet(b) { const f = X.ofB(b, 1.0), s = sword(1.8, M.silver({ c: 0xd0d8e8, e: 0xa0d0ff, glow: 0.2 }), gilt()); X.put(s, 2.2, (k, t) => { const p = f(); if (!p) { s.visible = false; return; } s.position.copy(p); s.rotation.set(Math.PI / 2, 0, 0); s.rotation.order = 'YXZ'; s.rotation.y = t * 14; s.scale.setScalar(1.2); }); } });

  /* 壬 北冥:漩渦上空一條 4 格長的深藍巨鯤繞著漩渦游 */
  add2('ren', { zone(z) { if (!once('ren', 1)) return; const life = Math.min(1.6, z.life || 1.5), k = kun(waterM({ c: 0x1a4a90, e: 0x80d0ff })); X.pop(k, life, (t) => { const a = t * 3.2; k.position.set(z.x + Math.sin(a) * 1.8, 1.4, z.z + Math.cos(a) * 1.8); k.rotation.y = a + Math.PI / 2; k.userData.tail.rotation.y = Math.sin(t * 8) * 0.3; }, { s: 0.85 }); } });

  /* 癸 甘霖:鎖定處上空一只 1.6 格的白瓷淨瓶傾倒,瓶口插一枝柳 */
  const vase = (m) => { const pts = [[0, 0], [0.3, 0.05], [0.45, 0.4], [0.4, 0.8], [0.15, 1.1], [0.1, 1.5], [0.18, 1.6]].map(([x, y]) => new THREE.Vector2(x, y)), g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 20), m)); const wil = Gm.rod(0.8, 0.02, jadeM()); wil.position.set(0.1, 1.9, 0); wil.rotation.z = -0.4; g.add(wil); for (let i = 0; i < 5; i++) { const l = Gm.ball(0.07, jadeM({ c: 0x7ad050 })); l.scale.set(0.5, 1.6, 0.3); l.position.set(0.15 + i * 0.06, 1.8 + i * 0.1, 0); g.add(l); } return g; };
  add2('gui', { zone(z) { if (!once('gui', 1)) return; const life = Math.min(4, z.life || 4), v = vase(porc({ side: THREE.DoubleSide })); X.pop(v, life, (t) => { v.position.set(z.x - 0.6, 2.4, z.z + 1.2); v.rotation.z = -2.0 * X.ease.inOut(X.seg(t, 0, 0.5)); }, { s: 2 }); } });

  /* 生肖:每隻都是 2 格上下的實體塑像,跟著子彈跑或立在身邊 */
  const ride = (b, kind, s, y) => { const f = X.ofB(b, y || 0), a = ANIM[kind](); X.put(a, 2, (k, t) => { const p = f(); if (!p) { a.visible = false; return; } a.position.copy(p); a.position.y += Math.abs(Math.sin(t * 16)) * 0.15; a.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); a.run(t); a.scale.setScalar(s * X.ease.back(X.seg(t, 0, 0.12))); }); return a; };
  const stand = (kind, life, s, place, upd) => { const a = ANIM[kind](); X.pop(a, life, (t) => { const p = place(t); a.position.set(p.x, 0, p.z); a.rotation.y = p.a || 0; if (upd) upd(t, a); }, { s }); return a; };

  add2('rat', { bullet(b) { ride(b, 'rat', 2.6, 0.1); } });
  add2('ox', { cast(G, ctx) { const a = X.aim(G, ctx); stand('ox', 0.8, 2.0, () => { const h = H(); return { x: h.x, z: h.z, a }; }, (t, o) => o.run(t, 20)); } });
  /* 寅 嘯虎:前方一頭 2.4 格的金紋猛虎塑像,虎嘯時前爪撲起 */
  add2('tiger', { slash() { if (!once('tiger', 0.6)) return; const h = H(), a = h.a; stand('tiger', 0.9, 1.7, () => { const q = H(); return { x: q.x + Math.sin(a) * 1.2, z: q.z + Math.cos(a) * 1.2, a }; }, (t, o) => { o.rotation.x = -0.4 * Math.sin(Math.min(1, t / 0.3) * Math.PI); }); } });
  /* 卯 月兔:替身是一隻 1.6 格的白玉月兔(長耳)捧著玉杵,身後一輪銀月 */
  add2('rabbit', { cast() { const h = H(), life = 2.5; stand('rabbit', life, 1.7, () => ({ x: h.x, z: h.z, a: Math.PI })); const moon = Gm.disc(1.1, 0.1, M.silver({ c: 0xe0e8f8, glow: 0.35 })); X.pop(moon, life, () => { moon.position.set(h.x, 2.4, h.z - 0.8); fc(moon); moon.rotateX(Math.PI / 2); }, { s: 1, in: 0.3 }); } });
  /* 巳 騰蛇:追蹤騰蛇是一條 3 格長的實體赤鱗蛇(蛇頭 + 七節身) */
  add2('snake', { cast() { const h = H(), pts = []; for (let i = 0; i <= 40; i++) { const k = i / 40; pts.push(V3(Math.cos(k * TAU * 2.2) * 0.55 * (1 - k * 0.4), 0.2 + k * 2.4, Math.sin(k * TAU * 2.2) * 0.55 * (1 - k * 0.4))); } const g = new THREE.Group(), m = lacq({ c: 0xc03020, e: 0xffd070, glow: 0.2 }); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.15, 8, false), m)); const hd = Gm.ball(0.26, m); hd.scale.set(1, 0.7, 1.5); hd.position.copy(pts[40]); hd.position.y += 0.1; g.add(hd);
    X.pop(g, 0.9, (t) => { g.position.set(h.x - 0.9, 0, h.z - 0.3); g.rotation.y = t * 2; }, { s: 1.2, in: 0.15 }); },
    bullet(b) { const f = X.ofB(b, 0.6), g = new THREE.Group(), m = lacq({ c: 0xc03020, e: 0xffd070 }), hd = Gm.ball(0.28, m); hd.scale.set(0.9, 0.7, 1.4); g.add(hd); const segs = []; for (let i = 0; i < 8; i++) { const s = Gm.ball(0.22 - i * 0.018, m); g.add(s); segs.push(s); } const hist = [];
    X.put(g, 2, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } hist.unshift(p.clone()); if (hist.length > 40) hist.pop(); hd.position.copy(p); hd.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); segs.forEach((s, i) => { const q = hist[Math.min(hist.length - 1, (i + 1) * 2)]; s.position.copy(q); s.position.x += Math.sin(t * 14 + i) * 0.12; }); g.scale.setScalar(1); hd.scale.set(1.8, 1.4, 2.8); segs.forEach((q, i) => q.scale.setScalar(1.8)); }); } });
  add2('horse', { cast(G, ctx) { const a = X.aim(G, ctx), h = H(), e = X.at(h.x, h.z, a, 4.5); stand('horse', 0.55, 1.8, (t) => { const k = Math.min(1, t / 0.45); return { x: h.x + (e.x - h.x) * k, z: h.z + (e.z - h.z) * k, a }; }, (t, o) => o.run(t, 22)); } });
  /* 未 祥羊:身邊一頭 1.8 格的白瓷祥羊(金捲角),背上一枚如意 */
  add2('goat', { cast() { const h = H(); stand('goat', 1.6, 1.8, () => { const q = H(); return { x: q.x + 1.3, z: q.z - 0.2, a: -Math.PI / 2 }; }); } });
  /* 申 靈猴:分身旁立起一根 3.2 格的如意金箍棒,仙桃是實體大桃 */
  add2('monkey', { cast() { const h = H(), g = new THREE.Group(), r = Gm.rod(3.2, 0.15, lacq({ c: 0xc02818, glow: 0.25 })); r.position.y = 1.6; g.add(r); [0.15, 3.05].forEach(y => { const c = Gm.rod(0.35, 0.12, gilt()); c.position.y = y; g.add(c); }); X.pop(g, 3, () => { g.position.set(h.x + 0.9, 0, h.z); g.rotation.z = -0.15; }, { s: 1.3, in: 0.2 }); },
    bullet(b) { const f = X.ofB(b, 1.0), g = new THREE.Group(), pe = Gm.ball(0.32, M.red({ c: 0xf8a0a0, e: 0xfff0d0, glow: 0.2 })); pe.scale.y = 1.1; g.add(pe); const lf = Gm.ball(0.12, jadeM()); lf.scale.set(1.6, 0.3, 0.8); lf.position.set(0.15, 0.32, 0); g.add(lf); X.put(g, 2, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } g.position.copy(p); g.rotation.set(t * 6, t * 4, 0); g.scale.setScalar(1.6); }); } });
  /* 酉 金雞:頭頂一隻 1.8 格的金雞(紅冠、長尾羽)展翅報曉 */
  add2('rooster', { cast() { const g = bird({ m: gilt({ c: 0xe0a030 }), comb: 1, span: 2.4, wc: 0xffb040, we: 0xfff0c0, tm: lacq({ c: 0x2a8050, e: 0xa0ffc0 }) }); X.pop(g, 1.2, (t) => { const h = H(); g.position.set(h.x, 2.6, h.z - 0.3); g.rotation.set(-0.5, Math.PI, 0); g.userData.w.flap(0.6 + Math.sin(t * 10) * 0.3, 0); }, { s: 1.3 }); } });
  add2('dog', { bullet(b) { ride(b, 'dog', 2.2, 0); } });
  /* 亥 福豬:身邊一頭 1.8 格的粉瓷福豬,額頭一枚金錢 */
  add2('pig', { cast() { const a = stand('pig', 4, 1.6, () => { const q = H(); return { x: q.x - 1.3, z: q.z - 0.1, a: Math.PI / 2 }; }); const coin = Gm.disc(0.2, 0.05, gilt({ glow: 0.5 })); coin.position.set(0, 1.4, 1.1); a.add(coin); } });

  /* 甲己合‧天柱崩:鎖定處一整座 3 格的岩山崩落(上層先裂開滑下) */
  const peak = (m) => { const g = new THREE.Group(); [[1.4, 1.2, 0], [1.0, 1.1, 1.0], [0.55, 1.0, 1.9]].forEach(([r, hh, y], i) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r, hh, 7), m); c.position.set((i - 1) * 0.15, y + hh / 2, 0); c.rotation.y = i; g.add(c); }); return g; };
  add2('gzHeEarth', { spike(x, z) { if (!once('gzHeEarth', 0.8)) return; const p = peak(rockM()); X.pop(p, 1.3, (t) => { p.position.set(x, 5 * (1 - X.ease.in(X.seg(t, 0, 0.15))), z); p.children[2].position.x = -0.15 + 1.2 * X.seg(t, 0.3, 1.0); p.children[2].rotation.z = -0.8 * X.seg(t, 0.3, 1.0); }, { s: 1.3, in: 0.02 }); } });
  /* 乙庚合‧萬劍歸宗:每一把飛劍是 1.6 格的實體青銅劍 */
  add2('gzHeMetal', { bullet(b) { const f = X.ofB(b, 1.0), s = sword(1.6, bronze({ e: 0xffe0a0, glow: 0.2 }), gilt()); X.put(s, 2.4, (k, t) => { const p = f(); if (!p) { s.visible = false; return; } s.position.copy(p); s.rotation.set(Math.PI / 2, 0, 0); s.rotation.order = 'YXZ'; s.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); s.rotateX(0); s.scale.setScalar(1.2); }); } });
  /* 丙辛合‧滄海橫流:前方立起一道 4 格寬的實體浪牆(捲起的浪頭 + 白浪花) */
  add2('gzHeWater', { slash() { if (!once('gzHeWater', 0.8)) return; const h = H(), a = h.a, g = new THREE.Group(); for (let i = -3; i <= 3; i++) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.28, 8, 14, Math.PI * 1.2), waterM()); w.rotation.set(0, Math.PI / 2, 0); w.position.set(i * 0.6, 0.6, 0); g.add(w); const foam = Gm.ball(0.22, porc({ c: 0xffffff })); foam.position.set(i * 0.6, 1.4, 0.4); g.add(foam); }
    X.pop(g, 0.9, (t) => { const k = X.ease.out(X.seg(t, 0, 0.5)); g.position.set(h.x + Math.sin(a) * (1 + 3 * k), 0, h.z + Math.cos(a) * (1 + 3 * k)); g.rotation.y = a; }, { s: 1.2 }); } });
  /* 丁壬合‧萬木森羅:最後中排末端長出一棵 3.5 格的神木 */
  add2('gzHeWood', { cast(G, ctx) { const f = X.front(G, ctx, 3.6), t = bigTree(5.2, woodM({ c: 0x6a4020, e: 0xffd080 }), jadeM({ c: 0x8ad040, e: 0xf0ffb0, glow: 0.35 })); X.pop(t, 1.8, (tt) => { t.position.set(f.x, -4.2 * (1 - X.ease.out(X.seg(tt, 0.03, 0.3))), f.z); }, { s: 1.15, in: 0 }); } });
  /* 戊癸合‧天火流星:鎖定處砸下一顆 1.6 格的燃燒隕石(岩殼 + 熔岩紋) */
  add2('gzHeFire', { zone(z) { if (!once('gzHeFire', 1)) return; const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 1), rockM({ c: 0x4a2a20, e: 0xff5010, vein: 2.2 })); X.pop(r, 1.1, (t) => { const q = Math.min(1, t / 0.3); r.position.set(z.x + 2.5 * (1 - q), 0.6 + 6 * (1 - q), z.z - 1.5 * (1 - q)); r.rotation.set(Math.min(t, 0.3) * 6, Math.min(t, 0.3) * 4, 0); }, { s: 2.0, in: 0.02, out: 0.35 }); } });
  /* 子丑合‧鼠牛奔金:鐵牛塑像背上坐著一隻靈鼠 */
  add2('gzRatOx', { cast(G, ctx) { const a = X.aim(G, ctx), ox = stand('ox', 0.9, 2.1, () => { const h = H(); return { x: h.x, z: h.z, a }; }, (t, o) => o.run(t, 20)), rat = ANIM.rat(); rat.position.set(0, 1.3, -0.1); rat.scale.setScalar(0.7); ox.add(rat); } });
  /* 寅亥合‧虎嘯山林:身邊左虎右豬兩尊塑像 */
  add2('gzTigerPig', { cast() { stand('tiger', 1.4, 1.4, () => { const q = H(); return { x: q.x - 1.4, z: q.z - 0.3, a: Math.PI }; }); stand('pig', 1.4, 1.4, () => { const q = H(); return { x: q.x + 1.4, z: q.z - 0.3, a: Math.PI }; }); } });
  /* 卯戌合‧天狗逐月:替身旁一輪銀月,四隻天狗是實體漆犬 */
  add2('gzRabbitDog', { cast() { const h = H(); stand('rabbit', 3, 1.5, () => ({ x: h.x, z: h.z, a: Math.PI })); const moon = Gm.disc(1.1, 0.1, M.silver({ c: 0xe0e8f8, glow: 0.35 })); X.pop(moon, 3, () => { moon.position.set(h.x, 2.4, h.z - 0.8); fc(moon); moon.rotateX(Math.PI / 2); }, { s: 1, in: 0.3 }); },
    bullet(b) { ride(b, 'dog', 1.3, 0); } });
  /* 巳申合‧毒瘴幻身:分身旁的金箍棒 + 一條盤起的青蛇 */
  add2('gzSnakeMonkey', { cast() { const h = H(), g = new THREE.Group(), r = Gm.rod(3.2, 0.09, lacq({ c: 0xb02010 })); r.position.y = 1.6; g.add(r); const pts = []; for (let i = 0; i <= 30; i++) { const k = i / 30; pts.push(V3(Math.cos(k * TAU * 2) * 0.35, 0.4 + k * 2.2, Math.sin(k * TAU * 2) * 0.35)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.16, 6, false), jadeM({ c: 0x50a040, e: 0xd0ff80, glow: 0.25 })));
    X.pop(g, 3, () => { g.position.set(h.x + 0.9, 0, h.z); }, { s: 1.35, in: 0.25 }); } });
  /* 午未合‧日月交輝:頭頂並排一輪金日、一輪銀月,各 2 格 */
  add2('gzHorseGoat', { cast() { const s = Gm.disc(0.9, 0.12, gilt({ glow: 0.4 })), m = Gm.crescent(0.9, 0.1, 0.14, M.silver({ glow: 0.3 })); X.pop(s, 1.4, () => { const h = H(); s.position.set(h.x - 1.1, 2.6, h.z - 0.5); fc(s); s.rotateX(Math.PI / 2); }, { s: 1 }); X.pop(m, 1.4, () => { const h = H(); m.position.set(h.x + 1.1, 2.6, h.z - 0.5); fc(m); }, { s: 1.1 }); } });
  /* 申子辰‧北冥大潮:一條 6 格長的巨鯤繞全場游 */
  add2('gzSanWater', { zone(z) { if (!once('gzSanWater', 3)) return; const life = Math.min(5, z.life || 5), k = kun(waterM({ c: 0x1a4a90, e: 0x80d0ff })), h = H(); X.pop(k, life, (t) => { const a = t * 1.2; k.position.set(h.x + Math.sin(a) * 4, 1.6, h.z - 1 + Math.cos(a) * 3); k.rotation.y = a + Math.PI / 2; k.userData.tail.rotation.y = Math.sin(t * 6) * 0.3; }, { s: 1.3, in: 0.4 }); } });
  /* 亥卯未‧建木森羅:場中一棵 5 格高的建木 */
  add2('gzSanWood', { zone(z) { if (!once('gzSanWood', 3)) return; const life = Math.min(5, z.life || 5), h = H(), t = bigTree(5, woodM({ c: 0x5a3a20 }), jadeM({ c: 0x4a9a40, e: 0xd0ffa0, glow: 0.2 })); X.pop(t, life, (tt) => { t.position.set(h.x, -5 * (1 - X.ease.out(X.seg(tt, 0, 0.5))), h.z - 2.5); }, { s: 1, in: 0 }); } });
  /* 巳酉丑‧干將莫邪劍陣:十二把旋出的劍都是實體劍(金、銀交錯) */
  add2('gzSanMetal', { bullet(b) { const s0 = D.state('aug2:sanMetal'); s0.n = (s0.n || 0) + 1; const f = X.ofB(b, 1.0), s = sword(1.6, s0.n % 2 ? bronze({ e: 0xffe0a0, glow: 0.2 }) : M.silver({ c: 0xd0d8e8, glow: 0.2 }), gilt()); X.put(s, 3, (k, t) => { const p = f(); if (!p) { s.visible = false; return; } s.position.copy(p); s.rotation.set(Math.PI / 2, 0, 0); s.rotation.order = 'YXZ'; s.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); s.scale.setScalar(1.1); }); } });
  /* 甲戊庚‧開天闢地:第三段的劍氣是一把 4.5 格的巨型干將橫掃 */
  add2('gzQiHeaven', { slash() { if (!once('gzQiHeaven', 1)) return; const h = H(), a = h.a, s = sword(4.5, bronze({ e: 0xffe0a0, glow: 0.25 }), gilt()); X.pop(s, 0.6, (t) => { const k = X.ease.out(X.seg(t, 0, 0.3)); s.position.set(h.x + Math.sin(a) * 0.8, 1.2, h.z + Math.cos(a) * 0.8); s.rotation.set(Math.PI / 2, 0, 0); s.rotation.order = 'YXZ'; s.rotation.y = a - 1.4 + 2.8 * k; }, { s: 1, in: 0.05 }); } });
  /* 乙丙丁‧燭照九幽:全場上空一顆 4 格的燭龍頭俯瞰,五隻金烏是實體鳥 */
  add2('gzQiEarth', { zone(z) { if (!once('gzQiEarth', 3)) return; const life = Math.min(4, z.life || 4), h = H(), g = dragonHead(lacq(), gilt()); const fl = Gm.cone(0.12, 0.4, fireM({ glow: 1.2 }), 8); fl.position.set(0, 0.7, 0); g.add(fl); X.pop(g, life, (t) => { g.position.set(h.x, 3.4, h.z - 2.4); g.rotation.set(0.6, 0.3 * Math.sin(t), 0); }, { s: 3, in: 0.5 }); },
    bullet(b) { if ((b.r || 0.4) < 0.3) return; const f = X.ofB(b, 1.2), g = bird({ m: gilt({ c: 0xe8a020 }), legs: 3, span: 2.2, wc: 0xff9020, we: 0xffe0a0 }); X.put(g, 2.5, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } g.position.copy(p); g.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); g.userData.w.flap(Math.sin(t * 16) * 0.5, 0); g.scale.setScalar(1.1); }); } });
  /* 壬癸辛‧鯤鵬化劍:先一條巨鯤躍出,化成展翼 5 格的大鵬,最後六把莫邪飛劍 */
  add2('gzQiHuman', { cast() { const h = H(), k = kun(waterM({ c: 0x1a4a90, e: 0x80d0ff })); X.pop(k, 0.9, (t) => { k.position.set(h.x, 0.5 + 3 * Math.sin(Math.min(1, t / 0.9) * Math.PI), h.z - 2); k.rotation.set(-0.8 + 1.6 * t, 0, 0); }, { s: 1 });
    X.later(0.8, () => { const p = bird({ m: M.silver({ c: 0x4a6a90, e: 0xb0e0ff, glow: 0.15 }), span: 5, wc: 0x6090d0, we: 0xe0f0ff }); X.pop(p, 1.4, (t) => { const q = H(); p.position.set(q.x, 3.2, q.z - 1.5); p.rotation.set(-0.9, Math.PI, 0); p.userData.w.flap(Math.sin(t * 6) * 0.5 + 0.3, 0); }, { s: 1.3 }); }); },
    bullet(b) { const f = X.ofB(b, 1.0), s = sword(1.6, M.silver({ c: 0xd0d8e8, e: 0xa0d0ff, glow: 0.2 }), gilt()); X.put(s, 2.4, (k, t) => { const p = f(); if (!p) { s.visible = false; return; } s.position.copy(p); s.rotation.set(Math.PI / 2, 0, 0); s.rotation.order = 'YXZ'; s.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); s.scale.setScalar(1.1); }); } });
  if (X.aug.gzTigerPig) X.aug.gzTigerPig.k = 0.35;
})();
