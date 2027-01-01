/* ============================================
   秘儀地城 · 典藏加強第二輪:盧恩(04u7b)
   第一輪的加強層在遊戲鏡頭下太小。這一輪每招加一個「看得見的主體」:
   用實體造型(打光的石、金屬、木、冰)做出輪廓,尺寸 1.5~3 格,跟首批 18 招的劍、鐮刀同一個量級。
   和第一輪的同名事件一起跑(先第一輪、再這裡)。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, A = X.aug, TAU = Math.PI * 2, V = ArcVfx;
  const st = (k) => D.state('aug2:' + k);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const GOLD = 0xffc040, HOT = 0xfff0d0, ICE = 0x6ac8ff, FROST = 0xe8f8ff, FIRE = 0xff4a10, WIND = 0x60e0c0, LEAF = 0x7ad050;
  const add2 = (id, h) => { const a = A[id] || {}; const o = Object.assign({}, a); Object.keys(h).forEach(e => { const f0 = a[e], f1 = h[e]; o[e] = f0 ? function () { const r = f0.apply(this, arguments); f1.apply(this, arguments); return r; } : f1; }); if (a.k) o.k = a.k; A[id] = o; };
  const cam = () => V.G && V.G.camera;
  const faceCam = (g) => { const c = cam(); if (c) g.quaternion.copy(c.quaternion); };
  const stone = (o) => X.solid(Object.assign({ c: 0x5e5850, e: 0xffb060, h: 0xfff0d0, metal: 0.08, rimK: 1.1, I: 1.05, vein: 0.9, ns: 4 }, o || {}));
  /* 刻著發光符文的石碑(盧恩的招牌造型):石塊 + 正面一片發光字 */
  X.slab = (ch, w, h, o) => {
    o = o || {}; const g = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.32), o.mat || stone(o));
    body.geometry.translate(0, h / 2, 0); g.add(body);
    const gm = X.glyphMat(ch, { c: o.gc || 0xa05010, e: o.ge || HOT, I: o.gI || 1.7 }), face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.85, w * 0.85), gm);
    face.position.set(0, h * 0.58, w * 0.165); g.add(face); g.userData.gm = gm;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.85, w * 0.85), gm); back.position.set(0, h * 0.58, -w * 0.165); back.rotation.y = Math.PI; g.add(back);
    return g;
  };
  /* 立起來、停一下、沉下去的石碑 */
  const raiseSlab = (ch, x, z, w, h, life, o) => {
    o = o || {}; const g = X.slab(ch, w, h, o), d = o.d || 0;
    g.rotation.y = o.rot == null ? Math.random() * TAU : o.rot;
    X.put(g, life + d, (k, t) => { const up = X.ease.back(X.seg(t, d, d + 0.18)), dn = X.seg(t, life + d - 0.35, life + d); g.position.set(x, -h * (1 - up) - h * 1.05 * dn, z); g.userData.gm.uniforms.uA.value = Math.min(1, (t - d) / 0.15) * (1 - dn); if (o.upd) o.upd(k, t, g); });
    X.later(d, () => X.burst(x, 0.1, z, { n: 8, speed: 2.5, el: 1, c: 0xa08a70, c1: 0x2a2018, I: 0.8, size: 0.1, shape: 'shard', life: 0.6, grav: -9, drag: 0.6 }));
    return g;
  };
  /* 半透明的動物輪廓(由幾顆能量殼組成):馬、牛 */
  const horse = (c, e) => {
    const g = new THREE.Group(), m = X.energy({ c, e, I: 1.1, rim: 2.2, core: 0.3, flow: 3, ns: 3 }), M = (geo, x, y, z, rx, s) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); if (rx) q.rotation.x = rx; if (s) q.scale.set(...s); g.add(q); return q; };
    M(new THREE.SphereGeometry(0.5, 16, 12), 0, 1.25, 0, 0, [0.75, 0.75, 1.5]);
    M(new THREE.CylinderGeometry(0.16, 0.24, 0.8, 10), 0, 1.75, 0.65, -0.7);
    M(new THREE.SphereGeometry(0.2, 12, 10), 0, 2.05, 0.95, 0, [0.8, 0.8, 1.5]);
    const legs = [[-0.22, 0.45], [0.22, 0.45], [-0.22, -0.5], [0.22, -0.5]].map(([x, z]) => M(new THREE.CylinderGeometry(0.06, 0.05, 0.95, 6), x, 0.5, z));
    const mane = M(new THREE.BoxGeometry(0.04, 0.5, 0.6), 0, 1.95, 0.55, -0.7);
    const tail = M(new THREE.ConeGeometry(0.1, 0.7, 6), 0, 1.25, -0.85, 2.2);
    g.userData = { m, legs, mane, tail };
    g.gallop = (t) => { legs.forEach((l, i) => { l.rotation.x = Math.sin(t * 22 + (i % 2) * Math.PI + (i > 1 ? 0.6 : 0)) * 0.7; }); tail.rotation.x = 2.2 + Math.sin(t * 12) * 0.25; };
    return g;
  };
  /* 一棵樹:樹幹(實體樹皮)+ 枝 + 冠葉(葉片粒子 + 能量冠) */
  const tree = (o) => {
    const g = new THREE.Group(), bark = X.solid({ c: o.bark || 0xe8e2d6, e: o.e || 0xd0ffa0, metal: 0.05, rimK: 1, I: 1.05, vein: o.vein == null ? 0.7 : o.vein, ns: 6 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(o.r * 0.6, o.r, o.h, 10), bark); trunk.geometry.translate(0, o.h / 2, 0); g.add(trunk);
    const br = []; for (let i = 0; i < (o.n || 5); i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(o.r * 0.15, o.r * 0.3, o.h * 0.45, 6), bark); b.geometry.translate(0, o.h * 0.225, 0); const a = i / (o.n || 5) * TAU; b.position.set(0, o.h * (0.55 + 0.08 * (i % 3)), 0); b.rotation.set(0.9, a, 0, 'YXZ'); g.add(b); br.push(b); }
    const crown = new THREE.Mesh(new THREE.SphereGeometry(o.h * 0.42, 20, 14), X.energy({ c: o.leaf || 0x4aa030, e: o.le || 0xe8ffb0, I: 0.5, rim: 1.6, core: 0.15, flow: 1.5, ns: 4, band: 0.8 }));
    crown.position.y = o.h * 1.0; crown.scale.set(1, 0.7, 1); g.add(crown);
    g.userData = { trunk, br, crown };
    return g;
  };

  /* ᚠ 財富:真的「刻著 ᚠ 的厚金幣」放大到看得見,撞擊時金幣碎成金片、地上鑄印 */
  add2('fehu', {
    bullet(b) { const f = X.ofB(b, 1.3), g = new THREE.Group(), coin = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.16, 40), X.solid({ c: 0xd8a020, e: 0xffd060, h: 0xfff8e0, metal: 0.55, rimK: 1.6, I: 1.3, glow: 0.3 }));
      coin.rotation.x = Math.PI / 2; g.add(coin); const gm = X.glyphMat('ᚠ', { c: 0x6a3a00, e: 0xfff0b0, I: 1.4 }); [1, -1].forEach(sd => { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25), gm); p.position.z = sd * 0.085; if (sd < 0) p.rotation.y = Math.PI; g.add(p); });
      X.put(g, 2, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } g.position.copy(p); faceCam(g); g.rotateY(Math.sin(t * 9) * 0.7); g.rotateZ(t * 3); }); },
    end(b) { const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.08, 48), X.solid({ c: 0xb08018, e: 0xffd060, metal: 0.5, rimK: 1.2, I: 1.05, glow: 0.15 })), gl = new THREE.Mesh(X.plane(), X.glyphMat('ᚠ', { c: 0x6a3a00, e: 0xfff0b0, I: 1.6 })); gl.scale.set(2.2, 1, 2.2); gl.position.y = 0.05; disc.add(gl);
      X.put(disc, 0.9, (k, t) => { disc.position.set(b.x, 0.06, b.z); disc.scale.setScalar(X.ease.back(X.seg(t, 0, 0.12))); disc.material.uniforms.uDis.value = X.seg(t, 0.45, 0.9); gl.material.uniforms.uA.value = 1 - X.seg(t, 0.4, 0.8); });
      X.burst(b.x, 1, b.z, { n: 18, speed: 5, el: 0.6, c: 0xd8a020, c1: 0x6a4000, I: 1.2, size: 0.14, shape: 'shard', life: 0.7, grav: -12, drag: 0.4 }); }
  });

  /* ᛃ 收穫:兩株大麥穗(金色實體穗粒沿彎莖長出)從陷阱處升起 */
  add2('jera', { zone(z) { const s = st('jera'); if (s.armed) { s.armed = 0; return; } s.armed = 1; const life = Math.min(6, z.life || 6), g = new THREE.Group(), m = X.solid({ c: 0xc09030, e: 0xffe080, metal: 0.4, rimK: 1.4, I: 1.2 });
      [-1, 1].forEach(sd => { for (let i = 0; i < 9; i++) { const k = i / 8, grain = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), m); grain.scale.set(0.7, 1.4, 0.7); grain.position.set(sd * (0.25 + Math.sin(k * 1.4) * 0.45), 0.3 + k * 1.3, 0); grain.rotation.z = -sd * (0.3 + k * 0.6); g.add(grain); } });
      g.position.set(z.x, 0, z.z); X.put(g, life, (k, t) => { g.scale.set(2.1, 2.1 * X.ease.back(X.seg(t, 0, 0.4)) * (1 - X.seg(t, life - 0.4, life)) + 0.001, 2.1); g.rotation.y = 0.3 * Math.sin(t * 1.5); }); } });

  /* ᛟ 祖地:界碑換成 2.2 格高、刻 ᛟ 的大石碑 */
  add2('othala', { zone(z) { const R = z.r || 2.8, life = z.life || 5; X.circlePts(z.x, z.z, R, 4, Math.PI / 4).forEach((p, i) => raiseSlab('ᛟ', p.x, p.z, 1.0, 2.7, life, { rot: Math.atan2(z.x - p.x, z.z - p.z), d: i * 0.06 })); } });

  /* ᚺ 冰雹:三顆冰雹放大(第三顆近 1 格大),外面長冰刺 */
  add2('hagalaz', { cast(G, ctx) { const f = X.front(G, ctx, 3.2), es = X.nearest(f.x, f.z, 1, 4), c = es[0] ? { x: es[0].x, z: es[0].z } : f;
      [0.37, 0.65, 0.93].forEach((tt, i) => { const sc = 0.6 + i * 0.35, drop = 0.3, g = new THREE.Group(), m = X.solid({ c: 0x8ab8e0, e: 0xd8f4ff, h: 0xffffff, metal: 0.3, rimK: 2.4, I: 1.2, a: 0.9 });
        g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(sc, 0), m)); for (let j = 0; j < 8; j++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(sc * 0.22, sc * 0.9, 4), m); const a = j / 8 * TAU, e2 = (j % 2 ? 0.6 : -0.4); sp.position.set(Math.cos(a) * Math.cos(e2) * sc, Math.sin(e2) * sc, Math.sin(a) * Math.cos(e2) * sc); sp.lookAt(sp.position.clone().multiplyScalar(3)); sp.rotateX(Math.PI / 2); g.add(sp); }
        X.later(Math.max(0, tt - drop), () => { const from = V3(c.x + 1.2, 6, c.z - 1.0), to = V3(c.x, sc * 0.8, c.z); X.put(g, drop + 0.25, (k, t) => { g.position.copy(from).lerp(to, X.ease.in(Math.min(1, t / drop))); g.rotation.set(t * 7, t * 5, 0); g.scale.setScalar(1 - X.seg(t, drop, drop + 0.25)); }); if (i === 2) X.later(drop, () => X.spikes(X.circlePts(c.x, c.z, 0.9, 7).map((p, j) => Object.assign(p, { h: 1.3, s: 1.6, d: j * 0.01 })), { mat: X.solid({ c: 0x7ab0e0, e: FROST, h: 0xffffff, metal: 0.3, rimK: 2.4, I: 1.2, a: 0.9 }), r: 0.24, sides: 5, life: 0.9, dust: 0xd8f0ff })); }); });
      st('hagalaz').c = c; } });

  /* ᛁ 冰:射線起點的冰稜鏡放大成 1.2 格的冰晶柱(六角棱柱 + 尖端) */
  add2('isa', { cast(G, ctx) { const f = X.front(G, ctx, 0), a0 = f.a, g = new THREE.Group(), m = X.solid({ c: 0x8ac8f0, e: FROST, h: 0xffffff, metal: 0.3, rimK: 2.6, I: 1.3, a: 0.85 });
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.2, 6), m); g.add(col); [-1, 1].forEach(sd => { const tip = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.8, 6), m); tip.position.y = sd * 1.5; if (sd < 0) tip.rotation.x = Math.PI; g.add(tip); });
      X.put(g, 1.15, (k, t) => { const h = X.hero(), a = a0 + Math.sin(t / 1.0 * Math.PI * 2) * 0.55; g.position.set(h.x + Math.sin(a) * 1.6, 0.9, h.z + Math.cos(a) * 1.6); g.rotation.set(Math.PI / 2, 0, 0); g.rotation.order = 'YXZ'; g.rotation.y = a; g.rotation.x = Math.PI / 2; g.scale.setScalar(X.ease.back(X.seg(t, 0, 0.15)) * (1 - X.seg(t, 1, 1.15))); }); } });

  /* ᚾ 匱乏:目標身上三道暗色荊棘枷環(實體),五秒內越縮越緊,結束時崩成碎片 */
  add2('nauthiz', { zone(z) { const life = z.life || 5, g = new THREE.Group(), m = X.solid({ c: 0x2a1a30, e: 0xb070ff, metal: 0.3, rimK: 1.6, I: 1.1, vein: 1.2 }), rings = [0, 1, 2].map(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 6, 14), m); g.add(r); return r; });
      X.put(g, life, (k, t) => { const G = V.G, e = G && G.enemies.find(q => q.hp > 0 && Math.hypot(q.x - z.x, q.z - z.z) < 1.2); g.position.set(e ? e.x : z.x, e ? X.eh(e) - 0.2 : 0.8, e ? e.z : z.z); rings.forEach((r, i) => { r.rotation.set(i * 1.05 + t * 0.6, i * 0.7 + t * (i % 2 ? -1 : 1), 0); r.scale.setScalar(1.25 - 0.55 * k); }); });
      X.later(life, () => X.burst(z.x, 0.8, z.z, { n: 18, speed: 4, c: 0x6a4a80, c1: 0x1a0a20, I: 0.9, size: 0.12, shape: 'shard', life: 0.7, grav: -9 })); } });

  /* ᚦ 巨人:半透明巨人石臂(上臂 + 拳)放大成 2.5 格,砸下後岩刺列更高 */
  add2('thurisaz', { cast(G, ctx) { const f = X.front(G, ctx, 0), tgt = X.at(f.hx, f.hz, f.a, 2.2), arm = new THREE.Group(), m = stone({ c: 0x9a9080, e: 0xffa040, vein: 1.6, rimK: 1.6 });
      const fist = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.8, 2.1), m); arm.add(fist); [-0.6, -0.2, 0.2, 0.6].forEach(x => { const kn = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.5), m); kn.position.set(x, -0.2, 1.1); arm.add(kn); }); const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 3.4, 8), m); fore.position.y = 2.5; arm.add(fore);
      X.put(arm, 0.75, (k, t) => { arm.position.set(tgt.x, 6.5 - 5.6 * X.ease.in(Math.min(1, t / 0.08)) + 3 * X.seg(t, 0.45, 0.75), tgt.z); arm.rotation.y = f.a; arm.scale.setScalar(1 - X.seg(t, 0.6, 0.75)); });
      X.spikes(X.line(f.hx, f.hz, f.a, 5.4, 7).map((p, i) => Object.assign(p, { d: 0.04 + i * 0.03, s: 1.6, h: 1.8 })), { c: 0x5a5048, e: 0xff9a40, h: 1.4, r: 0.3, life: 1.0, vein: 1 }); } });

  /* ᛈ 命運之杯:杯子放大到 1.4 格(青銅杯身 + 杯腳),翻轉時湧出符石 */
  add2('perthro', { cast() { const h = X.hero(), g = new THREE.Group(), m = X.solid({ c: 0xb08a40, e: GOLD, metal: 0.5, rimK: 1.8, I: 1.25, glow: 0.25, side: THREE.DoubleSide });
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.3, 0.7, 20, 1, true), m); g.add(bowl); const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.35, 0.5, 12), m); foot.position.y = -0.6; g.add(foot);
      X.put(g, 0.85, (k, t) => { g.position.set(h.x, 3.0, h.z - 0.8); g.rotation.z = Math.PI * X.ease.inOut(X.seg(t, 0, 0.35)); g.scale.setScalar(1.9 * X.ease.back(X.seg(t, 0, 0.15)) * (1 - X.seg(t, 0.7, 0.85))); });
      X.later(0.3, () => { for (let i = 0; i < 5; i++) { const r = X.slab('ᚠᚢᚦᚨᚱ'[i], 0.5, 0.7, { gI: 1.4 }), a = Math.random() * TAU; X.put(r, 0.8, (k, t) => { r.position.set(h.x + Math.sin(a) * t * 1.6, 2.3 - 3 * t * t, h.z - 0.5 + Math.cos(a) * t * 1.6); r.rotation.set(t * 6, t * 4, 0); r.scale.setScalar(1 - X.seg(k, 0.8, 1)); }); } }); } });

  /* ᚢ 野牛:牛的輪廓放大到 2 倍,牛角實體 */
  add2('uruz', { cast(G, ctx) { const a = X.aim(G, ctx), g = new THREE.Group(), m = X.energy({ c: 0x8a4a18, e: 0xffd090, I: 1.05, rim: 2.2, core: 0.3, flow: 4 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.8, 18, 12), m); body.scale.set(1, 0.85, 1.6); body.position.y = 1.3; g.add(body); const hump = new THREE.Mesh(new THREE.SphereGeometry(0.6, 14, 10), m); hump.position.set(0, 1.9, 0.4); g.add(hump);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 10), m); head.position.set(0, 1.2, 1.35); g.add(head);
      [-1, 1].forEach(sd => { const horn = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.09, 8, 16, Math.PI * 0.8), X.solid({ c: 0xe0d0b0, e: 0xffe0a0, metal: 0.4, rimK: 1.6, I: 1.3 })); horn.position.set(sd * 0.35, 1.55, 1.45); horn.rotation.set(0, sd > 0 ? 0 : Math.PI, sd * 0.4); g.add(horn); });
      X.put(g, 0.6, (k, t) => { const p = X.hero(); g.position.set(p.x, 0, p.z); g.rotation.y = a; g.scale.setScalar(1.6); m.uniforms.uA.value = Math.min(1, t / 0.06) * (1 - X.seg(k, 0.6, 1)); }); } });

  /* ᚲ 火炬:火球放大,外面加一圈往後甩的火舌(實體火焰錐) */
  add2('kenaz', { cast(G, ctx) { const a0 = X.aim(G, ctx), torch = new THREE.Group(), wood = X.solid({ c: 0x4a2a10, e: 0xff8040, metal: 0, rimK: 1, I: 1, vein: 0.8 }); const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.2, 8), wood); torch.add(shaft); const head = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 10), X.energy({ c: FIRE, e: 0xffe0a0, I: 1.4, rim: 0.8, core: 1, flow: 8 })); head.position.y = 0.85; torch.add(head);
      X.put(torch, 0.5, (k, t) => { const p = X.hero(), q = X.at(p.x, p.z, a0, 0.2, 0.55); torch.position.set(q.x, 0.9, q.z); torch.rotation.set(0.6 * X.ease.out(X.seg(t, 0.05, 0.2)), a0, 0, 'YXZ'); torch.scale.setScalar(1.8 * X.ease.back(X.seg(t, 0, 0.12)) * (1 - X.seg(t, 0.38, 0.5))); }); },
    bullet(b) { if ((b.r || 0.3) < 0.31 && X.aug.kenaz && D.state('aug:kenaz').split) return; const f = X.ofB(b), g = new THREE.Group(), fm = X.solid({ c: 0xd83a10, e: 0xffc060, metal: 0.1, rimK: 2, I: 1.25, glow: 0.35 });
      for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.5, 8), fm); const a = i / 6 * TAU; c.position.set(Math.cos(a) * 0.4, Math.sin(a) * 0.4, -0.8); c.rotation.x = -Math.PI / 2; g.add(c); }
      X.put(g, 1.7, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } g.position.copy(p); g.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); g.rotateZ(t * 8); g.scale.setScalar(1.3 + 0.15 * Math.sin(t * 30)); }); } });

  /* ᛉ 保護:鹿角符牆改成一排削尖的木樁柵欄(實體),中間立 ᛉ 石碑 */
  add2('algiz', { zone(z) { const life = z.life || 4, a = X.zoneA(z), g = new THREE.Group(), wood = X.solid({ c: 0x6a4a28, e: 0x90ffb0, metal: 0, rimK: 1.1, I: 1.05, vein: 1, ns: 5 });
      for (let i = -4; i <= 4; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.6 + (4 - Math.abs(i)) * 0.08, 7), wood); p.geometry.translate(0, 0.8, 0); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 7), wood); tip.position.y = 1.75 + (4 - Math.abs(i)) * 0.08; p.add(tip); const q = X.at(z.x, z.z, a, 0, i * 0.42); p.position.set(q.x, 0, q.z); p.rotation.set((Math.random() - 0.5) * 0.15, 0, (Math.random() - 0.5) * 0.15); g.add(p); }
      X.put(g, life, (k, t) => { g.children.forEach((p, i) => { p.scale.y = Math.max(0.01, X.ease.back(X.seg(t, Math.abs(i - 4) * 0.025, 0.25)) * (1 - X.seg(t, life - 0.35, life))); }); });
      raiseSlab('ᛉ', z.x, z.z, 0.7, 2.4, life, { rot: a, gc: 0x1a6a40, ge: 0xe0ffe8 }); } });

  /* ᛋ 太陽:三顆小太陽放大(核心 + 立在空中轉的日輪) */
  add2('sowilo', { cast() { const g = new THREE.Group(), cors = [0, 1, 2].map(() => { const c = X.circleMat({ c: 0xc04000, e: 0xfff0b0, I: 1, n: 8, k: 3, rings: 1, runes: 'ᛋᛋᛋᛋᛋᛋᛋᛋ', spin: 2 }), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), c); g.add(m); return { m, c }; });
      X.put(g, 3.1, (k, t) => { const h = X.hero(), s = D.state('aug:sowilo'), cam = V.G && V.G.camera; cors.forEach((q, i) => { const an = t * 3 + i * TAU / 3; q.m.position.set(h.x + Math.sin(an) * 1.3, 1.0 + 0.15 * Math.sin(t * 5 + i), h.z + Math.cos(an) * 1.3); if (cam) q.m.quaternion.copy(cam.quaternion); q.m.scale.setScalar(1.6); q.c.uniforms.uRev.value = X.seg(t, 0, 0.2); q.m.visible = i >= (s.n || 0); }); }); } });

  /* ᚨ 信使:風波前面加一隻大渡鴉(奧丁的信使)輪廓展翅 */
  add2('ansuz', { bullet(b) { const f = X.ofB(b, 1.2), w = X.wings({ span: 4.2, c: 0x2a3a40, e: 0xa0fff0, I: 0.9, n: 10 });
      X.put(w, 0.9, (k, t) => { const p = f(); if (!p) { w.visible = false; return; } w.position.copy(p); w.rotation.set(-1.25, Math.atan2(b.vx || 0, b.vz || -1) + Math.PI, 0, 'YXZ'); w.flap(Math.sin(t * 14) * 0.45, 0); w.mat.uniforms.uA && (w.mat.uniforms.uA.value = 1 - X.seg(k, 0.7, 1)); }); } });

  /* ᚱ 旅行:腳下一個滾動的大輪(實體木輪 + 輻條 + ᚱ 輪轂),跟著加速時間 */
  add2('raidho', { cast(G, ctx) { const a0 = X.aim(G, ctx), g = new THREE.Group(), wood = X.solid({ c: 0x6a4a28, e: 0x80e0ff, metal: 0.2, rimK: 1.3, I: 1.1 }), rim = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.11, 8, 36), wood); g.add(rim);
      for (let i = 0; i < 8; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.25, 0.08), wood); sp.rotation.z = i * Math.PI / 8; g.add(sp); }
      const hub = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), X.glyphMat('ᚱ', { c: 0x1a6a90, e: 0xe0f8ff, I: 1.6 })); hub.position.z = 0.05; g.add(hub);
      const at = X.beside(a0, 0, 0);   /* 輪子往移動、出手的方向滾(以前朝哪裡都是往右滾) */
      X.put(g, 3, (k, t) => { const h = at(); g.position.set(h.x, 1.25, h.z + 1.2); X.rollFace(g, h.a, t * 9); g.scale.setScalar(X.ease.back(X.seg(t, 0, 0.2)) * (1 - X.seg(t, 2.7, 3))); }); } });

  /* ᚷ 禮物:鏈條環節放大,目標身上交叉的雙金環也放大 */
  add2('gebo', { zap(x1, y1, z1, x2, y2, z2) { const e = X.nearest(x2, z2, 1, 1.5)[0]; X.chain(() => { const h = X.hero(); return V3(h.x, 1.1, h.z); }, () => (e && e.hp > 0 ? V3(e.x, X.eh(e), e.z) : V3(x2, 0.9, z2)), { life: 0.6, n: 12, c: 0xa08050, e: GOLD, sag: 0.2, lr: 0.42 }); } });

  /* ᚹ 快樂:頭頂一面飄動的大三角旗(喜悅符文的原形),旗面 ᚹ */
  add2('wunjo', { slash() { const h = X.hero(), g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2, 8), X.solid({ c: 0x8a6030, e: GOLD, metal: 0.8, I: 1.2 })); pole.position.y = 1; g.add(pole);
      const fg = new THREE.PlaneGeometry(1.2, 0.8, 8, 4), flag = new THREE.Mesh(fg, X.solid({ c: 0xe85a8a, e: 0xffe0f0, metal: 0, rimK: 1.2, I: 1.35, glow: 0.15, side: THREE.DoubleSide })); flag.position.set(0.62, 1.6, 0); g.add(flag);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), X.glyphMat('ᚹ', { c: 0xa02040, e: 0xfff0f8, I: 1.5 })); gl.position.set(0.55, 1.6, 0.02); g.add(gl); const P = fg.attributes.position, P0 = P.array.slice();
      X.put(g, 1.2, (k, t) => { g.position.set(h.x + 0.8, 0.4, h.z); for (let i = 0; i < P.count; i++) { const x = P0[i * 3]; P.array[i * 3 + 2] = Math.sin(x * 5 - t * 10) * 0.12 * (x + 0.6); } P.needsUpdate = true; g.scale.setScalar(2.2 * X.ease.back(X.seg(t, 0, 0.2)) * (1 - X.seg(t, 1, 1.2))); }); } });

  /* ᛗ 人類:分身改成實體石像人形(石頭材質),符文骨架發光 */
  add2('mannaz', { cast(G) { const g = new THREE.Group(), m = stone({ c: 0x8a8278, e: 0xffe0b0, vein: 1.3 }); const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.24, 0.95, 10), m); torso.position.y = 1; g.add(torso); const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), m); head.position.y = 1.7; g.add(head);
      [-1, 1].forEach(sd => { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.8, 6), m); arm.position.set(sd * 0.4, 1.05, 0); arm.rotation.z = sd * 0.25; g.add(arm); const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.6, 6), m); leg.position.set(sd * 0.13, 0.3, 0); g.add(leg); });
      let dd = null; X.put(g, 3.2, (k, t) => { if (!dd && G.decoys && G.decoys.length) dd = G.decoys[G.decoys.length - 1]; if (dd) g.position.set(dd.x, 0, dd.z); else { const h = X.hero(); g.position.set(h.x + 1, 0, h.z); } g.scale.set(2.1, 2.1 * X.ease.out(X.seg(t, 0, 0.35)), 2.1); m.uniforms.uDis.value = X.seg(t, 2.8, 3.2); }); } });

  /* ᛇ 紅豆杉:根刺換成彎曲的大樹根(實體木根從地裡拱出) */
  add2('eihwaz', { cast() { const h = X.hero(), wood = X.solid({ c: 0x3a2018, e: 0xc070ff, metal: 0, rimK: 1.2, I: 1.05, vein: 1.5, ns: 5 }), g = new THREE.Group();
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, root = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.16, 6, 14, Math.PI), wood); root.position.set(h.x + Math.sin(a) * 1.6, 0, h.z + Math.cos(a) * 1.6); root.rotation.set(0, a + Math.PI / 2, 0); g.add(root); }
      X.put(g, 0.9, (k, t) => { g.children.forEach((r, i) => { r.scale.setScalar(Math.max(0.01, X.ease.back(X.seg(t, i * 0.015, 0.2 + i * 0.015)) * (1 - X.seg(t, 0.65, 0.9)))); }); }); } });

  /* ᛖ 馬:起終點之間跑過一匹完整的白馬(能量身體 + 奔跑的腿) */
  add2('ehwaz', { cast(G, ctx) { const h = X.hero(), a = X.aim(G, ctx), e = X.at(h.x, h.z, a, 4), hs = horse(0x8aa0e0, 0xffffff);
      X.put(hs, 0.45, (k, t) => { hs.position.set(h.x + (e.x - h.x) * k, Math.sin(k * Math.PI) * 0.6, h.z + (e.z - h.z) * k); hs.rotation.y = a; hs.scale.setScalar(1.7); hs.gallop(t); hs.userData.m.uniforms.uA.value = Math.min(1, t / 0.06) * (1 - X.seg(k, 0.75, 1)); }); } });

  /* ᛒ 樺樹:真的長出一棵白樺樹(白樹皮 + 枝 + 嫩綠樹冠) */
  add2('berkano', { cast() { const h = X.hero(), t0 = tree({ r: 0.28, h: 3.6, bark: 0xe8e2d6, leaf: 0x6ac040, le: 0xf0ffd0, n: 5 });
      X.put(t0, 1.5, (k, t) => { t0.position.set(h.x - 1.4, 0, h.z - 0.4); t0.scale.set(1, X.ease.out(X.seg(t, 0, 0.5)) + 0.001, 1); t0.userData.crown.scale.set(X.ease.back(X.seg(t, 0.35, 0.7)), 0.7 * X.ease.back(X.seg(t, 0.35, 0.7)), X.ease.back(X.seg(t, 0.35, 0.7))); t0.userData.crown.material.uniforms.uDis.value = X.seg(t, 1.1, 1.5); t0.userData.trunk.material.uniforms.uDis.value = X.seg(t, 1.2, 1.5); }); } });

  /* ᛞ 黎明:兩片立起的大三角(ᛞ 的兩半)從兩側合攏,中間射出地平線光 */
  add2('dagaz', { cast() { const h = X.hero(), m = X.solid({ c: 0xa06020, e: 0xfff0c0, metal: 0.8, rimK: 1.5, I: 1.25, side: THREE.DoubleSide }), sh = new THREE.Shape(); sh.moveTo(0, -0.7); sh.lineTo(0.9, 0); sh.lineTo(0, 0.7); sh.lineTo(0, -0.7);
      [-1, 1].forEach(sd => { const tri = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false }), m); X.put(tri, 0.9, (k, t) => { const c = X.ease.out(X.seg(t, 0, 0.3)); tri.position.set(h.x + sd * (2.8 - 2.7 * c), 1.6, h.z - 0.5); tri.rotation.set(0, sd > 0 ? Math.PI : 0, 0); tri.scale.setScalar(2 * (1 - X.seg(t, 0.7, 0.9))); }); });
      X.later(0.3, () => { X.sweep((t) => (t > 0.25 ? null : [V3(h.x - 3.5 * X.ease.out(t / 0.25), 1.4, h.z - 0.5), V3(h.x + 3.5 * X.ease.out(t / 0.25), 1.4, h.z - 0.5)]), { c: 0xffa040, core: HOT, I: 1.4, dur: 0.12, life: 0.4, cw: 6, fill: 0.5 }); }); } });

  /* 金幣雨:金幣放大,中間加一枚旋轉的大鑄幣在雲下 */
  add2('goldRain', { zone(z) { const life = Math.min(3.2, z.life || 3), big = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.18, 44), X.solid({ c: 0xd8a020, e: 0xffd060, metal: 0.55, rimK: 1.6, I: 1.25, glow: 0.3 }));
      X.put(big, life, (k, t) => { big.position.set(z.x, 3.4, z.z); faceCam(big); big.rotateX(Math.PI / 2); big.rotateY(t * 2); big.scale.setScalar(X.ease.back(X.seg(t, 0, 0.3)) * (1 - X.seg(t, life - 0.3, life))); }); } });

  /* 財富領域:界碑換成刻 ᚠ 的 1.8 格石碑 */
  add2('wealthField', { zone(z) { const R = z.r || 3.2, life = z.life || 6; X.circlePts(z.x, z.z, R, 6, 0.3).forEach((p, i) => raiseSlab(i % 2 ? 'ᛟ' : 'ᚠ', p.x, p.z, 0.55, 1.8, life, { rot: Math.atan2(z.x - p.x, z.z - p.z), d: i * 0.04, gc: 0x8a5a00 })); } });

  /* 大地的絕對領地:十二塊 2.6 格的巨石碑環立成王座 */
  add2('earthDomain', { cast() { const h = X.hero(); X.circlePts(h.x, h.z, 4, 12).forEach((p, i) => raiseSlab('ᛟᚦᛇᛉ'[i % 4], p.x, p.z, 0.8, 2.6, 2.2, { rot: Math.atan2(h.x - p.x, h.z - p.z), d: 0.02 + (i % 3) * 0.02, gc: 0x8a4a10 })); } });

  /* 地刺冰霜:冰刺加高到 2.4 格 */
  add2('frostSpike', { spike(x, z) { X.spikes([{ x, z, h: 2.4, s: 2.2, d: 0.05 }], { mat: X.solid({ c: 0x7ab8e0, e: FROST, h: 0xffffff, metal: 0.3, rimK: 2.4, I: 1.25, a: 0.85 }), h: 1, r: 0.22, sides: 6, life: 1.2, dust: 0xd8f0ff }); } });

  /* 暴風雪:風眼中間加 6 塊大冰稜繞著轉 */
  add2('blizzard', { zone(z) { const life = z.life || 5, g = new THREE.Group(), m = X.solid({ c: 0x8ac0e8, e: FROST, metal: 0.3, rimK: 2.4, I: 1.2, a: 0.85 }), sh = [];
      for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), m); s.scale.set(0.6, 1.8, 0.6); g.add(s); sh.push(s); }
      X.put(g, life, (k, t) => { sh.forEach((s, i) => { const a = t * 1.6 + i * TAU / 6, r = 2.2 + 0.4 * Math.sin(t * 2 + i); s.position.set(z.x + Math.sin(a) * r, 1.6 + 0.4 * Math.sin(t * 3 + i), z.z + Math.cos(a) * r); s.rotation.set(0.5, t * 2 + i, 0.3); s.scale.setScalar(X.ease.back(X.seg(t, 0, 0.4)) * (1 - X.seg(t, life - 0.4, life))); s.scale.y *= 2.6; }); }); } });

  /* 命運突刺:中心巨刺換成刻 ᛈ 的 3.4 格巨石柱 */
  add2('fateSpikes', { cast() { const h = X.hero(); X.later(0.88, () => raiseSlab('ᛈ', h.x, h.z - 0.2, 1.0, 3.4, 0.9, { rot: 0, gc: 0x8a4a10 })); } });

  /* 烈火戰車:雙輪放大到 0.8 格,中間加一個戰車車身(青銅車廂) */
  add2('fireChariot', { cast(G, ctx) { const a = X.aim(G, ctx), car = new THREE.Group(), m = X.solid({ c: 0x8a5a20, e: 0xff8040, metal: 0.9, rimK: 1.4, I: 1.25 }), box = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.7, 16, 1, true, -Math.PI / 2, Math.PI), m); box.position.y = 0.7; car.add(box);
      const wm = X.solid({ c: 0x5a3a20, e: 0xff8a30, metal: 0.6, rimK: 1.6, I: 1.15, glow: 0.1 }); const wh = [-1, 1].map(sd => { const w = new THREE.Group(); w.add(new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.1, 8, 28), wm)); for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.55, 0.06), wm); sp.rotation.z = i * Math.PI / 6; w.add(sp); } w.position.set(sd * 0.85, 0.8, 0); w.rotation.y = Math.PI / 2; car.add(w); return w; });
      X.put(car, 0.7, (k, t) => { const p = X.hero(); car.position.set(p.x, 0, p.z); car.rotation.y = a; wh.forEach(w => { w.rotation.x = -t * 20; }); car.scale.setScalar(1.6 * (1 - X.seg(k, 0.75, 1))); }); } });

  /* 戰神狂暴:背後浮出兩把交叉的大戰斧(實體鐵斧) */
  add2('berserk', { cast() { const g = new THREE.Group(), steel = X.solid({ c: 0x9a9aa8, e: 0xff6030, metal: 0.6, rimK: 2, I: 1.3, glow: 0.12 }), wood = X.solid({ c: 0x4a2a10, e: 0xff8040, metal: 0, I: 1 });
      [-1, 1].forEach(sd => { const ax = new THREE.Group(), sh = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.8, 6), wood), bl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 16, 1, false, 0, Math.PI), steel); bl.rotation.set(Math.PI / 2, 0, Math.PI / 2); bl.position.set(0.05, 0.7, 0); ax.add(sh, bl); ax.rotation.z = sd * 0.6; ax.userData.sd = sd; g.add(ax); });
      X.put(g, 6, (k, t) => { const h = X.hero(); g.position.set(h.x, 1.6 + 0.06 * Math.sin(t * 3), h.z + 0.6); g.scale.setScalar(1.8); g.children.forEach(ax => { ax.rotation.z = ax.userData.sd * (0.6 + 0.05 * Math.sin(t * 4)); }); g.scale.multiplyScalar(X.ease.back(X.seg(t, 0, 0.3)) * (1 - X.seg(t, 5.6, 6)) + 0.001); }); } });

  /* 巨人的枷鎖:環節放大 */
  add2('giantChain', { hit(e) { X.chain(() => V3(e.x - 0.3, 3.8, e.z), () => (e.hp > 0 ? V3(e.x, X.eh(e) + 0.2, e.z) : V3(e.x, 0.5, e.z)), { life: 1.6, n: 10, c: 0x4a4a52, e: 0xff9040, sag: 0.05, lr: 0.22 }); } });

  /* 歡愉的饋贈:中心綻開一個實體禮物盒(盒蓋彈開) */
  add2('joyGift', { zone(z) { X.later(0.7, () => { const g = new THREE.Group(), m = X.solid({ c: 0xd04070, e: 0xffd0e0, metal: 0.2, rimK: 1.4, I: 1.2 }), rib = X.solid({ c: 0xd8a020, e: GOLD, metal: 0.9, I: 1.3 });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.9), m); box.position.y = 0.35; g.add(box); const lid = new THREE.Mesh(new THREE.BoxGeometry(1, 0.18, 1), m); g.add(lid); [0, 1].forEach(i => { const r = new THREE.Mesh(new THREE.BoxGeometry(i ? 0.14 : 0.94, 0.74, i ? 0.94 : 0.14), rib); r.position.y = 0.35; g.add(r); });
      X.put(g, 1.2, (k, t) => { g.position.set(z.x, 0, z.z); g.scale.setScalar(1.8); lid.position.set(0, 0.8 + 1.4 * X.ease.out(X.seg(t, 0.1, 0.4)), 0); lid.rotation.x = 1.2 * X.seg(t, 0.1, 0.4); g.scale.multiplyScalar(X.ease.back(X.seg(t, 0, 0.12)) * (1 - X.seg(t, 0.95, 1.2)) + 0.001); }); }); } });

  /* 破曉輪迴:紅豆杉根冠 —— 一棵暗紅樹從腳邊竄起,冠上迸出晨曦 */
  add2('dawnCycle', { cast() { const h = X.hero(), t0 = tree({ r: 0.2, h: 2.2, bark: 0x5a2a20, e: 0xffb060, leaf: 0xb04020, le: 0xffe0b0, n: 6, vein: 1.2 });
      X.put(t0, 1.3, (k, t) => { t0.position.set(h.x, 0, h.z - 0.8); t0.scale.set(1, X.ease.out(X.seg(t, 0, 0.25)) + 0.001, 1); t0.userData.crown.scale.setScalar(X.ease.back(X.seg(t, 0.15, 0.4))); [t0.userData.crown, t0.userData.trunk].forEach(q => { q.material.uniforms.uDis.value = X.seg(t, 0.95, 1.3); }); }); } });

  /* 白馬躍遷:整匹白馬沿躍遷弧線跳過去 */
  add2('whiteHorse', { cast(G, ctx) { const h = X.hero(), a = X.aim(G, ctx), e = X.at(h.x, h.z, a, 4), hs = horse(0xc8d8ff, 0xffffff);
      X.put(hs, 0.5, (k, t) => { const q = Math.min(1, t / 0.38); hs.position.set(h.x + (e.x - h.x) * q, Math.sin(q * Math.PI) * 1.6, h.z + (e.z - h.z) * q); hs.rotation.set(-0.4 * Math.cos(q * Math.PI), a, 0, 'YXZ'); hs.gallop(t); hs.scale.setScalar(1.9); hs.userData.m.uniforms.uA.value = Math.min(1, t / 0.06) * (1 - X.seg(t, 0.38, 0.5)); }); } });

  /* 世界樹之涅槃:真正的世界樹 —— 實體巨樹幹(4.5 格)、枝、樹冠,傷害時葉光落下 */
  add2('nirvana', { cast() { const h = X.hero(), t0 = tree({ r: 0.45, h: 4.4, bark: 0x6a5a40, e: 0xfff0a0, leaf: 0x5aa030, le: 0xfff8c0, n: 7, vein: 1.1 });
      X.put(t0, 2.6, (k, t) => { t0.position.set(h.x, 0, h.z - 1.2); t0.scale.set(1, X.ease.out(X.seg(t, 0, 0.7)) + 0.001, 1); t0.userData.crown.scale.set(X.ease.back(X.seg(t, 0.5, 1)), 0.7 * X.ease.back(X.seg(t, 0.5, 1)), X.ease.back(X.seg(t, 0.5, 1))); [t0.userData.crown, t0.userData.trunk].concat(t0.userData.br).forEach(q => { q.material.uniforms.uDis.value = X.seg(t, 2.0, 2.6); }); }); } });
  /* 曜日護盾:身前立起一面 2.4 格的金色圓盾(盾心 ᛋ 太陽符、一圈三角光芒),擋下傷害時盾面一閃 */
  add2('sunShield', { cast() { const g = new THREE.Group(), m = X.M.gold({ c: 0xd8a030, e: 0xffe090, glow: 0.25 }); g.add(X.G.disc(1.0, 0.16, m)); g.add(X.G.ring(1.02, 0.08, m)); for (let i = 0; i < 12; i++) { const c = X.G.cone(0.12, 0.4, m, 4), a = i / 12 * TAU; c.position.set(Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0); c.rotation.z = a - Math.PI / 2; g.add(c); } const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), X.glyphMat('ᛋ', { c: 0x8a4a00, e: 0xfff0c0, I: 1.6 })); gl.position.z = 0.1; g.add(gl);
    X.pop(g, 2.2, (t) => { const h = X.hero(); g.position.set(h.x + Math.sin(h.a) * 0.9, 1.4, h.z + Math.cos(h.a) * 0.9); X.faceCam(g); }, { s: 1.1 }); } });

  /* 風之軌跡:腳下一對 2 格展翼的青綠風翼靴翼(赫爾墨斯式),跑動時拍動 */
  add2('windTrail', { cast() { const w = X.wings({ span: 3.8, c: 0x30a888, e: 0xe0fff8, I: 1.25, n: 10 }); X.pop(w, 4, (t) => { const h = X.hero(); w.position.set(h.x, 0.9, h.z + 0.3); w.rotation.set(-1.1, h.a + Math.PI, 0, 'YXZ'); w.flap(Math.sin(t * 12) * 0.4, 0); }, { s: 1 }); } });

  /* 連鎖風暴交響曲:頭頂一座 3 格的雷神之錘(石柄 + 錘頭刻 ᚦ),每一道落雷錘子往下揮 */
  add2('stormSym', { cast() { const g = new THREE.Group(), m = X.M.stone({ c: 0x8a8a98, e: 0x80c0ff, vein: 1.6 }); const sh = X.G.rod(1.8, 0.1, X.M.wood({ c: 0x5a3a20, e: 0x80c0ff })); sh.position.y = -0.9; g.add(sh); const hd = X.G.box(1.3, 0.75, 0.75, m); g.add(hd); [-1, 1].forEach(sd => { const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), X.glyphMat('ᚦ', { c: 0x1a3a80, e: 0xe0f0ff, I: 1.7 })); gl.position.z = sd * 0.38; if (sd < 0) gl.rotation.y = Math.PI; g.add(gl); });
    X.pop(g, 1.6, (t) => { const h = X.hero(), ph = [0, 0.3, 0.6].reduce((a, s0) => a + Math.max(0, 1 - Math.abs(t - s0 - 0.02) / 0.1), 0); g.position.set(h.x, 3.2, h.z - 0.8); g.rotation.set(0, 0, -0.4 + 1.0 * Math.min(1, ph)); }, { s: 1.4 }); } });
  /* 烈焰戰車:第一輪加強層的火柱太亮、蓋住車身(12-29 看圖),把這招的加強層亮度再壓低 */
  if (X.aug.fireChariot) X.aug.fireChariot.k = 0.3;
});
