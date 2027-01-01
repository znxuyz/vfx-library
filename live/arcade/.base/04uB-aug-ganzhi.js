/* ============================================
   秘儀地城 · 典藏加強:干支其餘 37 招(04uB)
   共同語彙:青銅與玉(實體金屬、玉環)、天干地支篆字、祥雲、五行色(木青、火赤、土黃、金白、水玄)。
   每一招主角不同:建木、藤龍、金烏、燭龍、天柱、神土、干將莫邪、北冥鯤、甘霖、十二生肖…
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, A = X.aug, TAU = Math.PI * 2, V = ArcVfx;
  const st = (k) => D.state('aug:' + k);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const WOOD = 0x40c060, FIRE = 0xff5010, EARTH = 0xd0a050, METAL = 0xe0e8f0, WATER = 0x2a6ae0, GOLD = 0xffc860, HOT = 0xfff0d0, JADE = 0x50d0a0;
  const seal = (x, z, r, ch, c, e, o) => X.circle(x, z, r, Object.assign({ c, e, I: 0.95, n: 5, k: 2, runes: (ch + ' ').repeat(8), spin: 0.5, life: 1.1, open: 0.15, close: 0.35, rings: 2 }, o || {}));
  const bronze = (o) => X.solid(Object.assign({ c: 0x8a6a30, e: 0xffd080, h: 0xfff0d0, metal: 0.9, rimK: 1.4, I: 1.25 }, o || {}));
  const cloud = (x, y, z, n, o) => X.burst(x, y, z, Object.assign({ n, speed: 1.5, c: 0xfff4e0, c1: 0xc0a080, I: 0.7, size: 0.35, size1: 0.8, shape: 'smoke', life: 0.9, drag: 1.2 }, o || {}));
  /* 一把劍:劍身(實體金屬)+ 劍格 + 柄,長 L,沿 +y */
  const sword = (L, o) => {
    o = o || {}; const g = new THREE.Group(), steel = X.solid({ c: o.c || 0xb8c0d0, e: o.e || 0xd8ecff, h: 0xffffff, metal: 1, rimK: 1.6, I: 1.3, fulI: 0.6, ful: 0.03 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry((o.w || 0.09), L, 0.02), steel); blade.position.y = L / 2 + 0.12; g.add(blade);
    const tip = new THREE.Mesh(new THREE.ConeGeometry((o.w || 0.09) * 0.7, 0.18, 4), steel); tip.position.y = L + 0.21; tip.rotation.y = Math.PI / 4; g.add(tip);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.06), bronze()); guard.position.y = 0.1; g.add(guard);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 6), bronze({ c: 0x4a2a10 })); g.add(hilt);
    return g;
  };

  /* 甲:通天建木的根脈從地底竄出,沿前排長出帶枝杈的木刺(深綠木質 + 金綠葉脈) */
  A.jia = {
    cast(G, ctx) { const f = X.front(G, ctx, 0); X.ground(f.hx + Math.sin(f.a) * 2.6, f.hz + Math.cos(f.a) * 2.6, 0.5, 0, { h: 5.4, rot: f.a, c: 0x4a8a20, e: 0xd0ff80, d: 0x020400, I: 0.9, life: 1.4, hold: 0.5 }); X.sigil('甲', f.hx, 2.3, f.hz, { c: 0x2a7a20, e: 0xe0ffc0, s: 0.9, life: 0.6 }); },
    spike(x, z) { X.spikes([{ x, z, s: 1.4, h: 1.5, d: 0 }, { x: x + 0.25, z: z + 0.1, d: 0.05 }, { x: x - 0.2, z: z - 0.15, d: 0.08 }], { c: 0x3a5a20, e: 0xb0ff60, h: 1.1, r: 0.14, sides: 5, life: 1, vein: 1.3, dust: 0x5a8a30 }); X.ring(x, 0.6, z, { n: 6, speed: 1.4, c: 0xd0ff90, c1: WOOD, I: 1.4, size: 0.1, shape: 'feather', life: 0.6, vy: 0.6, turb: 0.4 }); }
  };

  /* 乙:翡翠細龍蜿蜒變藤蔓,纏住真實目標腳下;藤花脈動 */
  A.yi = {
    zone(z) { const life = z.life || 3, R = z.r || 1.8;
      for (let i = 0; i < 4; i++) X.trail((t) => { if (t > life) return null; const a = i * TAU / 4 + t * 1.2, r = R * (0.3 + 0.6 * Math.abs(Math.sin(t * 0.8 + i))); return V3(z.x + Math.sin(a) * r, 0.15 + 0.15 * Math.sin(t * 4 + i), z.z + Math.cos(a) * r); }, { w: 0.07, c: 0x2a8a30, core: 0xd0ffa0, I: 1.3, dur: 0.8, life, cw: 6, fill: 0.9, n: 22 });
      X.ground(z.x, z.z, R, 3, { c: 0x3a8a30, e: 0xd8ffa0, d: 0x020600, I: 0.7, life, hold: 0.85 }); seal(z.x, z.z, R * 1.05, '乙', 0x2a6a20, 0xe0ffc0, { life }); },
    tick(z) { X.ringRise(z.x, z.z, (z.r || 1.8) * 0.7, { n: 6, fill: 1, c: 0xffc0e0, c1: 0x40a040, I: 1.4, size: 0.1, shape: 'feather', up: 0.6, life: 0.6 }); }
  };

  /* 丙:三足金烏(有翼、尾羽)凝成火鳥彈,沿追蹤方向俯衝,撞擊後羽焰環 */
  A.bing = {
    bullet(b) { const f = X.ofB(b, 1.1), w = X.wings({ span: 1.2, c: 0xff7a10, e: 0xffe080, I: 1.1, n: 7 });
      if (X.creature && (b.r || 0.4) >= 0.3) w.visible = false;   /* 0.86:大子彈由建模層的三足金烏帶著飛(牠有自己的翅膀),這對光翼不再疊上去;小子彈照舊用光翼 */
      X.put(w, 1.6, (k, t) => { const p = f(); if (!p) { w.visible = false; return; } w.position.copy(p); w.rotation.set(-1.2, Math.atan2(b.vx || 0, b.vz || -1) + Math.PI, 0, 'YXZ'); w.flap(Math.sin(t * 20) * 0.5, 0); });
      X.orb(f, { r: 0.18, c: FIRE, e: 0xffe0a0, I: 1.3, spark: 0.8, sparkShape: 'feather', sparkS: 0.08, tw: 0.2, life: 1.6 }); },
    end(b) { X.ring(b.x, 0.8, b.z, { n: 16, speed: 4, c: 0xffd080, c1: FIRE, I: 1.8, size: 0.14, size1: 0.08, shape: 'feather', life: 0.6, drag: 1.4 }); X.stamp('丙', b.x, b.z, 0.8, { c: 0xa02000, e: HOT, life: 0.6 }); }
  };

  /* 丁:燭龍龍首(實體龍首,眼紋亮起)口吐細長火柱,跟著真實方向掃 */
  A.ding = {
    zone(z) { const life = z.life || 1.5, g = new THREE.Group(), m = bronze({ c: 0x6a2a10, e: 0xff8040 });
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.8), m); g.add(head); const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.6), m); jaw.position.set(0, -0.25, 0.1); g.add(jaw);
      [-1, 1].forEach(sd => { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), X.energy({ c: 0xffd040, e: 0xffffff, I: 2, core: 1.5, rim: 0.5 })); eye.position.set(sd * 0.18, 0.12, 0.38); g.add(eye); const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.5, 5), m); horn.position.set(sd * 0.15, 0.35, -0.2); horn.rotation.x = -0.8; g.add(horn); });
      X.put(g, life, (k, t) => { const h = X.hero(), a = X.zoneA(z); g.position.set(h.x - Math.sin(a) * 0.2, 1.8, h.z - Math.cos(a) * 0.2); g.rotation.set(0.25, a, 0, 'YXZ'); g.scale.setScalar(X.ease.back(X.seg(t, 0, 0.2)) * (1 - X.seg(t, life - 0.2, life))); jaw.rotation.x = 0.3 + 0.1 * Math.sin(t * 20); });
      const mat = X.ribbonMat({ c: FIRE, core: 0xfff0b0, I: 1.8, flow: 12, ns: 6, cw: 8, fill: 1 }), beam = X.strip(2, mat);
      X.put(beam, life, (k, t) => { const h = X.hero(), a = X.zoneA(z), L = z.len || 6, p0 = X.at(h.x, h.z, a, 0.5), p1 = X.at(h.x, h.z, a, L), w = 0.16, sx = Math.cos(a) * w, sz = -Math.sin(a) * w; /* 火柱的亮芯:跟真正的光束(04m gzDing)同一條線、同高、同長。以前方向算成固定朝下、長度寫死 6,就變成多出來的第二根(使用者 1/1 回報) */ beam.set([[p1.x + sx, 0.82, p1.z + sz, p1.x - sx, 0.82, p1.z - sz], [p0.x + sx, 1.02, p0.z + sz, p0.x - sx, 1.02, p0.z - sz]]); mat.uniforms.uA.value = Math.min(1, t / 0.1) * (1 - X.seg(t, life - 0.2, life)); }); },
    hit(e) { X.ring(e.x, X.eh(e), e.z, { n: 5, speed: 2, c: HOT, c1: FIRE, I: 1.6, size: 0.05, shape: 'ember', life: 0.3 }); }
  };

  /* 戊:雲紋天地柱(實體青銅柱 + 祥雲)懸到鎖定處垂直砸下,土層碎裂 */
  A.wu = {
    spike(x, z) { const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 3.2, 10), bronze({ c: 0x7a6040, e: 0xffd090, vein: 1.2, ns: 3 }));
      X.put(col, 0.9, (k, t) => { col.position.set(x, 1.6 + 4 * (1 - X.ease.in(X.seg(t, 0, 0.12))) - 3.4 * X.seg(t, 0.6, 0.9), z); });
      X.later(0.12, () => { X.ground(x, z, 1.4, 0, { c: 0x8a6a40, e: 0xffd090, d: 0x0a0804, I: 1, life: 1.2, hold: 0.5 }); cloud(x, 0.3, z, 10); X.burst(x, 0.2, z, { n: 12, speed: 3.5, el: 0.9, c: 0xc0a080, c1: 0x3a2a18, I: 0.8, size: 0.1, shape: 'shard', life: 0.6, grav: -10 }); });
      X.aura({ c: 0xa07030, e: 0xffd890, I: 0.35, life: 4, rise: 0.2, shape: 'rune', on: 1, oI: 0.9, shell: false }); }
  };

  /* 己:神土像活的金褐泥土向外慢慢生長,治癒脈動回流 */
  A.ji = {
    zone(z) { const life = z.life || 4, R = z.r || 1.6;
      const it = X.ground(z.x, z.z, R, 2, { c: 0xa07030, e: 0xffe0a0, d: 0x0a0602, I: 0.7, life, hold: 0.85 }); if (it && it.mesh) { const m0 = it.mesh; X.put(new THREE.Group(), life, (k, t) => { const s = R * 2 * (0.5 + 0.5 * X.ease.out(X.seg(t, 0, life * 0.8))); m0.scale.set(s, 1, s); }); }
      seal(z.x, z.z, R, '己', 0x6a4a10, 0xfff0c0, { life, spin: 0.2 }); },
    puff(x, z) { X.toHero(x, 0.3, z, { n: 3, jit: 1, c: 0x50c060, e: 0xe0ffe8, I: 1.6 }); }
  };

  /* 庚:干將寬刃(實體劍)橫斬、回斬,第三拍長尖突刺 */
  A.geng = {
    cast() { st('geng').n = 0; },
    slash(o) { const s = st('geng'), n = s.n = (s.n || 0) + 1, h = X.hero(), a = o && o.ang != null ? o.ang : h.a, sw = sword(1.4, { w: 0.16 }), dir = n % 2 ? 1 : -1, thrust = n >= 3;
      X.put(sw, 0.3, (k, t) => { const p = X.hero(); if (thrust) { const d = 0.4 + 1.6 * X.ease.out(Math.min(1, t / 0.12)), q = X.at(p.x, p.z, a, d); sw.position.set(q.x, 1, q.z); sw.rotation.set(Math.PI / 2, 0, 0); sw.rotation.order = 'YXZ'; sw.rotation.y = a; sw.rotation.x = Math.PI / 2; } else { const an = a + dir * (-1.2 + 2.4 * X.ease.out(Math.min(1, t / 0.14))); sw.position.set(p.x, 1, p.z); sw.rotation.set(Math.PI / 2, 0, 0); sw.rotation.order = 'YXZ'; sw.rotation.y = an; sw.rotation.x = Math.PI / 2; } sw.scale.setScalar(1 - X.seg(k, 0.75, 1)); });
      if (!thrust) X.sweep((t) => { if (t > 0.14) return null; const p = X.hero(), an = a + dir * (-1.2 + 2.4 * X.ease.out(t / 0.14)); return [V3(p.x + Math.sin(an) * 0.4, 1, p.z + Math.cos(an) * 0.4), V3(p.x + Math.sin(an) * 1.8, 1, p.z + Math.cos(an) * 1.8)]; }, { c: 0x8aa0c0, core: 0xffffff, I: 1.6, dur: 0.14, life: 0.35, cw: 7, fill: 0.3, edge: 1.4 });
      else X.trail((t) => { if (t > 0.15) return null; const p = X.hero(), q = X.at(p.x, p.z, a, 0.6 + t * 16); return V3(q.x, 1, q.z); }, { w: 0.12, c: 0x8aa0c0, core: 0xffffff, I: 1.8, dur: 0.12, life: 0.35, cw: 8, n: 12 }); }
  };

  /* 辛:莫邪雙窄劍一左一右飛出回旋,返程亮銀軌;護盾是交劍薄框 */
  A.xin = {
    cast() { X.aura({ c: 0x8aa0c0, e: 0xffffff, I: 0.4, life: 2, rise: 0.15, on: 1, oI: 1.1, shell: true }); },
    bullet(b) { const f = X.ofB(b, 1), sw = sword(0.8, { w: 0.06, c: 0xd0d8e8 });
      X.put(sw, 1.9, (k, t) => { const p = f(); if (!p) { sw.visible = false; return; } sw.position.copy(p); sw.rotation.set(Math.PI / 2, 0, t * 18); });
      X.trail(() => f(), { w: 0.1, c: 0x8aa0d0, core: 0xffffff, I: 1.5, dur: 0.2, life: 1.9, cw: 8, n: 14 }); }
  };

  /* 壬:北冥深藍鯤影在前方漩渦下盤游(大魚剪影),拉扯後漩渦內爆,水珠外散 */
  A.ren = {
    zone(z) { const life = z.life || 0.75, R = z.r || 2.8;
      X.ground(z.x, z.z, R, 3, { c: 0x1a3a90, e: 0xc8e0ff, d: 0x000208, I: 0.9, life: life + 0.5, hold: 0.7 });
      const fish = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), X.energy({ c: 0x0a1a50, e: 0x80b0ff, I: 0.8, rim: 2, core: 0.1, flow: 2 })); fish.scale.set(0.6, 0.35, 2.2);
      X.put(fish, life, (k, t) => { const a = t * 7; fish.position.set(z.x + Math.sin(a) * R * 0.6, 0.2, z.z + Math.cos(a) * R * 0.6); fish.rotation.y = a + Math.PI / 2; });
      for (let i = 0; i < 3; i++) X.trail((t) => { if (t > life) return null; const a = i * TAU / 3 + t * 9, r = R * (1 - t / life * 0.8); return V3(z.x + Math.sin(a) * r, 0.3, z.z + Math.cos(a) * r); }, { w: 0.12, c: WATER, core: 0xe0f0ff, I: 1.3, dur: 0.3, life, cw: 6, n: 16 }); },
    shock(x, z) { X.burst(x, 0.6, z, { n: 24, speed: 5, c: 0xe0f0ff, c1: WATER, I: 1.6, size: 0.09, shape: 'bubble', life: 0.6, grav: -8 }); X.sigil('壬', x, 1.8, z, { c: 0x1a3aa0, e: 0xe0f0ff, s: 0.9, life: 0.6 }); }
  };

  /* 癸:甘霖如細絲從鎖定區上方落下,荷葉狀水紋逐次脈動 */
  A.gui = {
    zone(z) { const life = z.life || 4, R = z.r || 2.4;
      X.ground(z.x, z.z, R, 3, { c: 0x2a8ad0, e: 0xe0f8ff, d: 0x020610, I: 0.7, life, hold: 0.9 });
      X.put(new THREE.Group(), life, () => { for (let i = 0; i < Math.round(5 * X.q()); i++) { const an = Math.random() * TAU, r = Math.sqrt(Math.random()) * R; X.p({ x: z.x + Math.sin(an) * r, y: 4, z: z.z + Math.cos(an) * r, vx: 0, vy: -9, vz: 0, life: 0.42, c: 0xd0f0ff, c1: WATER, I: 1, size: 0.03, shape: 'spark', stretch: 3 }); } });
      const lotus = X.circleMat({ c: 0x2a8a60, e: 0xd0fff0, I: 0.8, n: 8, k: 1, rings: 1, runes: '癸癸癸癸癸癸癸癸', spin: 0.3 }), lm = new THREE.Mesh(X.plane(), lotus); X.put(lm, life, (k, t) => { lm.position.set(z.x, 0.1, z.z); lm.scale.setScalar(R * 1.6); lotus.uniforms.uRev.value = X.seg(t, 0, 0.3); lotus.uniforms.uOut.value = X.seg(t, life - 0.3, life); }); },
    tick(z) { X.shock(z.x, z.z, (z.r || 2.4) * 0.7, { c: 0x4ab0ff, e: 0xe0f8ff, I: 0.8, life: 0.35, w: 0.05, dist: false }); },
    puff(x, z) { X.toHero(x, 2, z, { n: 2, jit: 0.5, c: 0x4ab0ff, e: 0xe0f8ff, I: 1.6 }); }
  };

  /* 生肖共用:一隻由符紙變形的小獸(身 + 頭 + 耳 + 尾的能量殼),跟著 follow 走 */
  const beast = (o) => {
    const g = new THREE.Group(), m = X.energy({ c: o.c, e: o.e, I: o.I || 1, rim: 1.6, core: 0.3, flow: 3 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.2 * (o.s || 1), 12, 10), m); body.scale.set(0.8, 0.7, 1.4); g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13 * (o.s || 1), 10, 8), m); head.position.set(0, 0.08, 0.28 * (o.s || 1)); g.add(head);
    if (o.ears) [-1, 1].forEach(sd => { const e = new THREE.Mesh(new THREE.ConeGeometry(0.05, o.ears, 4), m); e.position.set(sd * 0.07, 0.2 + o.ears * 0.4, 0.26); g.add(e); });
    if (o.tail) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.03, o.tail, 4), m); t.rotation.x = -1.2; t.position.set(0, 0.05, -0.32 - o.tail * 0.4); g.add(t); }
    return { g, m };
  };
  const ride = (b, o) => { const f = X.ofB(b, o.y || 0.6), B = beast(o); X.put(B.g, 1.8, (k, t) => { const p = f(); if (!p) { B.g.visible = false; return; } B.g.position.copy(p); B.g.position.y += Math.abs(Math.sin(t * 18)) * 0.12; B.g.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); }); return f; };

  /* 子鼠:三隻有耳、尾的靈鼠由符紙變形,追逐真實目標 */
  A.rat = { bullet(b) { const f = ride(b, { c: 0x8a8070, e: 0xfff0c0, ears: 0.1, tail: 0.4, s: 0.9 }); X.trail(() => { const p = f(); return p ? V3(p.x, 0.2, p.z) : null; }, { w: 0.06, c: GOLD, core: HOT, I: 1.2, dur: 0.2, life: 1.8, cw: 8, n: 10 }); },
    end(b) { X.burst(b.x, 0.5, b.z, { n: 8, speed: 2, c: 0xfff0d0, c1: 0xc0a080, I: 1, size: 0.1, shape: 'shard', life: 0.5, grav: -6 }); } };

  /* 丑牛:鐵牛低頭露厚重鐵角,沿衝鋒方向奔踏,蹄印與土浪 */
  A.ox = { cast(G, ctx) { const a = X.aim(G, ctx), g = new THREE.Group(), m = X.solid({ c: 0x4a4a52, e: 0xffa060, metal: 0.9, rimK: 1.4, I: 1.2 });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 1.3), m); body.position.y = 0.7; g.add(body); const head = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.45), m); head.position.set(0, 0.55, 0.85); g.add(head);
      [-1, 1].forEach(sd => { const horn = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.5, 6), m); horn.position.set(sd * 0.3, 0.75, 0.95); horn.rotation.set(1.2, 0, sd * -0.8); g.add(horn); });
      X.put(g, 0.6, (k, t) => { const p = X.hero(); g.position.set(p.x, 0, p.z); g.rotation.y = a; g.position.y = Math.abs(Math.sin(t * 22)) * 0.1; g.scale.setScalar(1 - X.seg(k, 0.75, 1)); if (Math.random() < 0.6) X.p({ x: p.x, y: 0.1, z: p.z, vx: -Math.sin(a) * 2, vy: 1, vz: -Math.cos(a) * 2, life: 0.6, c: 0xa08a70, c1: 0x2a2018, I: 0.6, size: 0.3, size1: 0.7, shape: 'smoke' }); }); },
    hit(e) { X.burst(e.x, 0.4, e.z, { n: 10, speed: 3.5, el: 0.9, c: 0xc0a080, c1: 0x3a2a18, I: 0.8, size: 0.1, shape: 'shard', life: 0.6, grav: -10 }); } };

  /* 寅虎:虎面張口,三層波紋沿真實扇形傳出;弱攻圖記 */
  A.tiger = { slash(o) { const h = X.hero(), a = o && o.ang != null ? o.ang : h.a;
      for (let i = 0; i < 3; i++) X.later(i * 0.06, () => X.sweep((t) => { if (t > 0.3) return null; const r = 0.6 + t * 12; return [V3(h.x + Math.sin(a - 0.7) * r, 0.9, h.z + Math.cos(a - 0.7) * r), V3(h.x + Math.sin(a + 0.7) * r, 0.9, h.z + Math.cos(a + 0.7) * r)]; }, { c: 0xff9a20, core: HOT, I: 1.3 - i * 0.25, dur: 0.12, life: 0.4, cw: 4, fill: 0.4 }));
      X.sigil('寅', h.x, 2.2, h.z, { c: 0xc06010, e: HOT, s: 1, life: 0.6 }); },
    hit(e) { X.mark(e, '▼', { c: 0xff9a20, e: HOT, life: 3, s: 0.4 }); } };

  /* 卯兔:月兔蹬出弧形月影,跳向安全方向;起點月兔替身坐地(月輪 + 兔形) */
  A.rabbit = { cast(G) { const s = st('rabbit'), h = X.hero(); s.sx = h.x; s.sz = h.z;
      const B = beast({ c: 0xd0d8f0, e: 0xffffff, ears: 0.28, s: 1.6, I: 0.9 }); B.g.position.set(h.x, 0.4, h.z); X.put(B.g, 2.5, (k, t) => { B.m.uniforms.uDis.value = X.seg(t, 2.1, 2.5); });
      const moon = X.circleMat({ c: 0x6a7ab0, e: 0xf0f4ff, I: 0.8, n: 6, k: 1, rings: 1, runes: '卯卯卯卯卯卯卯卯', spin: 0.5 }), mm = new THREE.Mesh(X.plane(), moon); X.put(mm, 2.5, (k, t) => { mm.position.set(h.x, 0.08, h.z); mm.scale.setScalar(2); moon.uniforms.uRev.value = X.seg(t, 0, 0.2); moon.uniforms.uOut.value = X.seg(t, 2.2, 2.5); });
      X.trail((t) => { if (t > 0.3) return null; const p = X.hero(); return V3(s.sx + (p.x - s.sx) * (t / 0.3), 0.6 + Math.sin(t / 0.3 * Math.PI) * 1.4, s.sz + (p.z - s.sz) * (t / 0.3)); }, { w: 0.3, c: 0xa0b0e0, core: 0xffffff, I: 1.3, dur: 0.25, life: 0.6, cw: 5, fill: 0.5, n: 16 }); } };

  /* 巳蛇:長蛇形墨綠能量(分節身軀)從頭部引導追蹤,尾節收入命中點;三層毒疊印 */
  A.snake = { bullet(b) { const f = X.ofB(b, 0.7); X.trail(() => { const p = f(); if (!p) return null; const t = X.now * 18; p.x += Math.cos(t) * 0.12; return p; }, { w: 0.14, c: 0x2a8a30, core: 0xd0ffa0, I: 1.3, dur: 0.4, life: 1.8, cw: 5, fill: 0.85, ns: 10, n: 20 }); X.orb(f, { r: 0.13, c: 0x2a8a30, e: 0xd0ffa0, I: 1.2, trail: false, life: 1.8 }); },
    hit(e) { for (let i = 0; i < 3; i++) X.later(i * 0.12, () => X.mark(e, '巳', { c: 0x40a040, e: 0xe0ffc0, life: 3 - i * 0.12, s: 0.32 + i * 0.06 })); } };

  /* 午馬:天馬展翼跟著衝撞路徑疾馳(雙翼 + 光身),蹄痕落火 */
  A.horse = { cast(G, ctx) { const a = X.aim(G, ctx), w = X.wings({ span: 2.4, c: 0xffa040, e: 0xfff0c0, I: 0.9, n: 9 });
      X.put(w, 0.6, (k, t) => { const p = X.hero(); w.position.set(p.x, 1.4, p.z); w.rotation.set(-0.5, a + Math.PI, 0, 'YXZ'); w.flap(Math.sin(t * 16) * 0.4, 0); w.mat.uniforms.uA && (w.mat.uniforms.uA.value = 1 - X.seg(k, 0.7, 1)); });
      X.trail(() => { const p = X.hero(); return V3(p.x, 0.9, p.z); }, { w: 0.4, c: 0xff8a20, core: HOT, I: 1, dur: 0.3, life: 0.6, cw: 4, fill: 0.4, n: 16 }); },
    zone(z) { X.ground(z.x, z.z, 0.5, 0, { c: FIRE, e: 0xffc060, d: 0x120402, I: 1.1, life: z.life || 2, hold: 0.6 }); } };

  /* 未羊:祥羊雙角結成金色祈福玉環,羊雲柔光包住玩家;治癒綠、護盾玉白 */
  A.goat = { cast() { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 10, 32), X.solid({ c: 0x60c0a0, e: 0xe8fff8, metal: 0.4, rimK: 1.8, I: 1.3, vein: 0.6 }));
      X.put(ring, 1.6, (k, t) => { const h = X.hero(); ring.position.set(h.x, 1 + 0.6 * X.ease.out(X.seg(t, 0, 0.5)), h.z); ring.rotation.x = Math.PI / 2; ring.scale.setScalar(X.ease.back(X.seg(t, 0, 0.3)) * (1 - X.seg(t, 1.3, 1.6))); });
      const h = X.hero(); cloud(h.x, 0.5, h.z, 10, { c: 0xffffff, c1: 0xd0e8e0 }); X.toHero(h.x, 0.3, h.z, { n: 6, jit: 2, c: 0x40c060, e: 0xe0ffe8, I: 1.6 }); X.sigil('未', h.x, 2.4, h.z, { c: 0x2a8a60, e: 0xe8fff8, s: 0.9, life: 0.8 }); } };

  /* 申猴:靈猴拔出金毛化分身,三顆仙桃(實體桃)拋物線逐顆可見 */
  A.monkey = { cast() { const h = X.hero(); X.burst(h.x, 1.4, h.z, { n: 14, speed: 2, c: 0xffd060, c1: 0xa06010, I: 1.4, size: 0.08, size1: 0.04, shape: 'spark', stretch: 1.5, life: 0.6 }); cloud(h.x + 0.6, 0.5, h.z, 8); },
    bullet(b) { const f = X.ofB(b, 0.9), peach = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), X.solid({ c: 0xff9aa0, e: 0xffd0c0, metal: 0, rimK: 1.6, I: 1.2 }));
      X.put(peach, 1.6, (k, t) => { const p = f(); if (!p) { peach.visible = false; return; } peach.position.copy(p); peach.rotation.z = t * 6; }); },
    end(b) { X.ring(b.x, 0.6, b.z, { n: 8, speed: 2, c: 0xffd0d0, c1: 0xff7090, I: 1.4, size: 0.1, shape: 'feather', life: 0.5 }); } };

  /* 酉雞:金雞在日輪邊昂首啼鳴(日輪 + 聲紋同心環),受影響敵暈眩星記 */
  A.rooster = { cast() { const h = X.hero(); for (let i = 0; i < 3; i++) X.later(i * 0.04, () => X.shock(h.x, h.z, 3, { c: 0xffb040, e: HOT, I: 1.1 - i * 0.25, life: 0.35, w: 0.05, dist: i === 0 }));
      const sun = X.circleMat({ c: 0xc05010, e: 0xfff0b0, I: 1, n: 12, k: 5, rings: 1, runes: '酉酉酉酉酉酉酉酉酉酉', spin: 1.5 }), sm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sun);
      X.put(sm, 1.2, (k, t) => { const p = X.hero(); sm.position.set(p.x, 2.5, p.z - 0.6); const cam = V.G && V.G.camera; if (cam) sm.quaternion.copy(cam.quaternion); sm.scale.setScalar(1.5); sun.uniforms.uRev.value = X.seg(t, 0, 0.2); sun.uniforms.uOut.value = X.seg(t, 0.9, 1.2); }); },
    hit(e) { X.mark(e, '✶', { c: GOLD, e: HOT, life: 0.8, s: 0.4 }); } };

  /* 戌狗:獵犬輪廓飛撲真實目標,咬痕變成灼金倒數印 */
  A.dog = { bullet(b) { ride(b, { c: 0xc06020, e: 0xffd080, ears: 0.15, tail: 0.3, s: 1.2, y: 0.8 }); },
    zone(z) { X.circle(z.x, z.z, 0.6, { c: 0x8a4010, e: HOT, I: 1, n: 5, k: 2, runes: '戌戌戌戌戌戌戌戌', spin: 1.5, life: z.life || 3, rings: 1, pulse: 0.3 }); } };

  /* 亥豬:憨厚福豬玉雕與祥雲合成護身環,銅錢形盾瓣環繞 */
  A.pig = { cast() { const g = new THREE.Group(), m = X.solid({ c: 0xb08a30, e: 0xffe080, metal: 1, rimK: 1.5, I: 1.25 });
      const coins = []; for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.06, 6, 4), m); g.add(c); coins.push(c); }
      X.put(g, 4, (k, t) => { const h = X.hero(); coins.forEach((c, i) => { const a = t * 1.5 + i * TAU / 6; c.position.set(h.x + Math.sin(a) * 1.05, 1 + 0.1 * Math.sin(t * 3 + i), h.z + Math.cos(a) * 1.05); c.rotation.set(0, a, Math.PI / 4); c.scale.setScalar(X.ease.back(X.seg(t, i * 0.04, 0.3 + i * 0.04)) * (1 - X.seg(t, 3.6, 4))); }); });
      X.aura({ c: 0x60c0a0, e: 0xe8fff8, I: 0.4, life: 4, rise: 0.2, on: 0, orbit: false }); const h = X.hero(); cloud(h.x, 0.4, h.z, 8, { c: 0xffffff }); } };

  /* 甲己合土:甲己雙字熔成土色山柱,多層岩塊朝鎖定區傾塌 */
  A.gzHeEarth = { spike(x, z) { X.spikes(X.circlePts(x, z, 1, 6, 0.3).map((p, i) => Object.assign(p, { d: i * 0.03, s: 2.2, h: 1.6 })), { c: 0x7a6040, e: 0xffc070, h: 1.4, r: 0.28, sides: 5, life: 1.2, vein: 1.2 });
      X.ground(x, z, 1.6, 0, { c: 0x8a6a40, e: 0xffd090, d: 0x0a0804, I: 1, life: 1.4, hold: 0.5 }); ['甲', '己'].forEach((c, i) => X.sigil(c, x + (i ? 0.5 : -0.5), 2.3, z, { c: 0x8a5a10, e: HOT, s: 0.8, life: 0.7 })); X.shake(0.15); } };

  /* 乙庚合金:兩柄主劍開出八把精製飛劍(實體),八方齊射,撞牆折返 */
  A.gzHeMetal = { bullet(b) { const f = X.ofB(b, 1), sw = sword(0.7, { w: 0.06 }); X.put(sw, 1.8, (k, t) => { const p = f(); if (!p) { sw.visible = false; return; } sw.position.copy(p); const a = Math.atan2(b.vx || 0, b.vz || -1); sw.rotation.set(Math.PI / 2, 0, 0); sw.rotation.order = 'YXZ'; sw.rotation.y = a; sw.rotation.x = Math.PI / 2; });
      X.trail(() => f(), { w: 0.06, c: 0x8aa0d0, core: 0xffffff, I: 1.4, dur: 0.15, life: 1.8, cw: 8, n: 10 }); } };

  /* 丙辛合水:金火與銀劍交融為滄海巨浪,水脊一層層沿扇面推出 */
  A.gzHeWater = { slash(o) { const h = X.hero(), a = o && o.ang != null ? o.ang : h.a;
      for (let i = 0; i < 3; i++) X.later(i * 0.07, () => X.sweep((t) => { if (t > 0.35) return null; const r = 0.6 + t * 13; return [V3(h.x + Math.sin(a - 0.9) * r, 0.4 + i * 0.25, h.z + Math.cos(a - 0.9) * r), V3(h.x + Math.sin(a + 0.9) * r, 0.4 + i * 0.25, h.z + Math.cos(a + 0.9) * r)]; }, { c: WATER, core: 0xe8f8ff, I: 1.3, dur: 0.14, life: 0.5, cw: 4, fill: 0.55, ns: 6 }));
      X.later(0.2, () => { const q = X.at(h.x, h.z, a, 3.5); X.burst(q.x, 0.6, q.z, { n: 24, speed: 4, c: 0xffffff, c1: WATER, I: 1.4, size: 0.1, shape: 'bubble', life: 0.6, grav: -7, jit: 3 }); }); } };

  /* 丁壬合木:三排木刺左、右、中依序長出,中心最高最長 */
  A.gzHeWood = { spike(x, z) { X.spikes([{ x, z, s: 1.3, h: 1.4, d: 0 }, { x: x + 0.2, z, d: 0.04 }], { c: 0x3a5a20, e: 0xb0ff60, h: 1.2, r: 0.14, sides: 5, life: 1, vein: 1.3, dust: 0x5a8a30 }); } };

  /* 戊癸合火:不周山碎石吸收甘霖成燃殼流星,落鎖定區散開火紋 */
  A.gzHeFire = { cast(G, ctx) { const f = X.front(G, ctx, 3.4), es = X.nearest(f.x, f.z, 1, 3), c = es[0] ? { x: es[0].x, z: es[0].z } : f, rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6, 0), X.solid({ c: 0x3a2a20, e: 0xff8040, metal: 0.1, rimK: 1.4, I: 1.3, vein: 1.6, ns: 4 }));
      const from = V3(c.x + 3, 8, c.z - 2), to = V3(c.x, 0.4, c.z); X.put(rock, 0.37, (k) => { rock.position.copy(from).lerp(to, X.ease.in(k)); rock.rotation.set(k * 6, k * 4, 0); });
      X.trail((t) => (t < 0.37 ? from.clone().lerp(to, X.ease.in(t / 0.37)) : null), { w: 0.5, c: FIRE, core: HOT, I: 1.6, dur: 0.2, life: 0.55, cw: 5, n: 16 }); },
    zone(z) { X.ground(z.x, z.z, z.r || 2.2, 0, { c: FIRE, e: 0xffc060, d: 0x120402, I: 1, life: z.life || 3, hold: 0.8 }); X.heat(z.x, z.z, 1.6, 2, z.life || 3, 0.6); } };

  /* 3.93.1:組合技借單招的第一輪加強層時,要拿這裡記下來的「原本那一份」。
     直接寫 A.pig.cast() 的話,拿到的是後面幾輪接上去之後的整串,連單招自己的神獸模型也一起叫出來,
     跟組合技自己的那隻疊成兩隻(虎豬合多一隻豬、鼠牛合兩頭牛疊在一起、燭照九幽每隻金烏兩隻)。 */
  const B1 = { ox: A.ox, pig: A.pig, rabbit: A.rabbit, monkey: A.monkey, bing: A.bing, xin: A.xin };

  /* 鼠牛合:鐵牛背上坐靈鼠,牛角沿路徑衝撞 */
  A.gzRatOx = { cast(G, ctx) { B1.ox.cast(G, ctx); const B = beast({ c: 0x8a8070, e: 0xfff0c0, ears: 0.1, tail: 0.3, s: 0.8 }); X.put(B.g, 0.6, (k, t) => { const p = X.hero(); B.g.position.set(p.x, 1.25 + Math.abs(Math.sin(t * 22)) * 0.1, p.z); B.g.rotation.y = X.aim(G, ctx); B.g.scale.setScalar(1 - X.seg(k, 0.75, 1)); }); },
    hit(e) { A.ox.hit(e); X.burst(e.x, X.eh(e), e.z, { n: 4, speed: 2, c: 0xfff0b0, c1: GOLD, I: 1.6, size: 0.06, shape: 'ring', life: 0.5, grav: -6 }); } };

  /* 虎豬合:福豬玉盾護身,虎首從盾後張口發五格嘯波 */
  A.gzTigerPig = { cast(G, ctx) { B1.pig.cast(G, ctx); const h = X.hero(); for (let i = 0; i < 3; i++) X.later(i * 0.04, () => X.shock(h.x, h.z, 5, { c: 0xff9a20, e: HOT, I: 1.1 - i * 0.25, life: 0.4, w: 0.05, dist: i === 0 })); X.sigil('寅', h.x, 2.6, h.z, { c: 0xc06010, e: HOT, s: 1, life: 0.6 }); },
    hit(e) { X.mark(e, '▼', { c: 0xff9a20, e: HOT, life: 4, s: 0.4 }); } };

  /* 兔犬合:月兔留原處,四隻赤焰天狗從月環飛出追咬 */
  A.gzRabbitDog = { cast(G, ctx) { B1.rabbit.cast(G, ctx); }, bullet(b) { ride(b, { c: FIRE, e: 0xffd080, ears: 0.15, tail: 0.3, s: 1.1, y: 0.9 }); X.trail(() => X.ofB(b, 0.9)(), { w: 0.12, c: FIRE, core: HOT, I: 1.4, dur: 0.18, life: 1.8, cw: 6, n: 10 }); } };

  /* 蛇猴合:靈猴幻身化真分身,騰蛇尾化鎖定區的低毒霧;每次毒傷由蛇紋閃動 */
  A.gzSnakeMonkey = { cast(G, ctx) { B1.monkey.cast(G, ctx); },
    zone(z) { const life = z.life || 4; X.ground(z.x, z.z, z.r || 2.4, 3, { c: 0x3a8a30, e: 0xd0ffa0, d: 0x020600, I: 0.8, life, hold: 0.85 });
      X.trail((t) => (t < life ? V3(z.x + Math.sin(t * 2) * (z.r || 2.4) * 0.6, 0.15, z.z + Math.cos(t * 3) * (z.r || 2.4) * 0.5) : null), { w: 0.1, c: 0x2a8a30, core: 0xd0ffa0, I: 1.2, dur: 0.8, life, cw: 6, n: 20 }); },
    tick(z) { X.ringRise(z.x, z.z, (z.r || 2.4) * 0.7, { n: 6, fill: 1, c: 0xd0ff80, c1: 0x2a6a10, I: 1.3, size: 0.1, shape: 'bubble', up: 0.5, life: 0.5 }); } };

  /* 馬羊合:日盤中奔馬與月盤中祥羊相擁,聖光短震三格 */
  A.gzHorseGoat = { cast() { const h = X.hero();
      [['午', 0xc06010, -0.7], ['未', 0x2a8a60, 0.7]].forEach(([c, col, dx]) => { const d = X.circleMat({ c: col, e: 0xfff4e0, I: 1, n: 8, k: 3, rings: 1, runes: (c + ' ').repeat(6), spin: dx > 0 ? -1 : 1 }), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), d);
        X.put(m, 1.2, (k, t) => { m.position.set(h.x + dx * (1 - X.ease.inOut(X.seg(t, 0.2, 0.5))) , 2.4, h.z - 0.4); const cam = V.G && V.G.camera; if (cam) m.quaternion.copy(cam.quaternion); m.scale.setScalar(1.2); d.uniforms.uRev.value = X.seg(t, 0, 0.2); d.uniforms.uOut.value = X.seg(t, 0.9, 1.2); }); });
      X.pillar(h.x, h.z, 3, 2.5, { c: 0xffe0a0, e: HOT, I: 0.45, life: 0.5, rim: 2, core: 0.1, flow: -3, grow: 0.08 }); X.toHero(h.x, 2, h.z, { n: 8, jit: 2, c: 0x40c060, e: 0xe0ffe8, I: 1.6 }); } };

  /* 三合水局:鯤與水龍剪影沿場景潮線游過,北冥海潮低水面覆全場 */
  A.gzSanWater = { zone(z) { const h = X.hero(), life = z.life || 5; X.ground(h.x, h.z, 7, 3, { c: 0x1a3a90, e: 0xc8e0ff, d: 0x000208, I: 0.6, life, hold: 0.9, fadeIn: 0.6 });
      const fish = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 12), X.energy({ c: 0x0a1a50, e: 0x80b0ff, I: 0.7, rim: 2.2, core: 0.05, flow: 2 })); fish.scale.set(0.6, 0.3, 3);
      X.put(fish, life, (k, t) => { const a = t * 0.9; fish.position.set(h.x + Math.sin(a) * 5, 0.15, h.z + Math.cos(a) * 4); fish.rotation.y = a + Math.PI / 2; }); },
    hit(e) { X.ring(e.x, 0.3, e.z, { n: 5, speed: 1.5, c: 0xe0f0ff, c1: WATER, I: 1.2, size: 0.07, shape: 'bubble', life: 0.4 }); } };

  /* 三合木局:建木在遠景展冠,實際落點冒出有根脈的木刺;治癒種子回身 */
  A.gzSanWood = { zone(z) { const h = X.hero(), life = z.life || 5, crown = new THREE.Mesh(new THREE.SphereGeometry(2.5, 20, 12, 0, TAU, 0, Math.PI / 2), X.energy({ c: 0x2a8a30, e: 0xd8ffa0, I: 0.35, rim: 2, core: 0.05, flow: 1, ns: 4, band: 0.6 }));
      X.put(crown, life, (k, t) => { crown.position.set(h.x, 4.5, h.z - 6); crown.scale.setScalar(X.ease.back(X.seg(t, 0, 0.5)) * (1 - X.seg(t, life - 0.4, life))); });
      X.pillar(h.x, h.z - 6, 0.5, 4.5, { c: 0x5a3a20, e: 0xc0ff80, I: 0.6, life, rim: 1.4, core: 0.2, flow: 1, grow: 0.5 }); },
    spike(x, z) { X.spikes([{ x, z, s: 1.2, h: 1.3, d: 0 }], { c: 0x3a5a20, e: 0xb0ff60, h: 1.1, r: 0.12, sides: 5, life: 0.8, vein: 1.3, dust: 0x5a8a30 }); },
    puff(x, z) { X.toHero(x, 0.5, z, { n: 2, jit: 0.4, c: 0x90e040, e: 0xf0ffd0, I: 1.5 }); } };

  /* 三合金局:十二把干將/莫邪劍沿迴旋軌道出入 */
  A.gzSanMetal = { bullet(b) { const f = X.ofB(b, 1), sw = sword(0.75, { w: 0.07, c: Math.random() < 0.5 ? 0xb8c0d0 : 0xd0d8e8 }); X.put(sw, 1.9, (k, t) => { const p = f(); if (!p) { sw.visible = false; return; } sw.position.copy(p); sw.rotation.set(Math.PI / 2, 0, t * 16); }); X.trail(() => f(), { w: 0.07, c: 0x8aa0d0, core: 0xffffff, I: 1.3, dur: 0.15, life: 1.9, cw: 8, n: 10 }); } };

  /* 天之奇:建木長刺 → 天柱墜落 → 巨大干將月弧;材質木→岩→金 */
  A.gzQiHeaven = { spike(x, z) { A.jia.spike(x, z); },
    shock(x, z) { A.wu.spike(x, z); X.shake(0.2); },
    slash(o) { const h = X.hero(), a = o && o.ang != null ? o.ang : h.a; X.sweep((t) => { if (t > 0.22) return null; const an = a - 1.4 + 2.8 * X.ease.out(t / 0.22); return [V3(h.x + Math.sin(an) * 0.6, 1, h.z + Math.cos(an) * 0.6), V3(h.x + Math.sin(an) * 5, 1, h.z + Math.cos(an) * 5)]; }, { c: 0x8aa0c0, core: 0xffffff, I: 1.6, dur: 0.18, life: 0.5, cw: 6, fill: 0.3, edge: 1.8 }); X.sigil('庚', h.x, 2.5, h.z, { c: 0x6a80a0, e: 0xffffff, s: 1, life: 0.6 }); } };

  /* 地之奇:燭龍眼照亮背景(不遮前景),地藤貼住怪;五隻金烏各自追蹤 */
  A.gzQiEarth = { zone(z) { const h = X.hero(), life = z.life || 4, eye = new THREE.Mesh(new THREE.SphereGeometry(0.6, 20, 14), X.solid({ c: 0x200400, e: 0xffa020, metal: 0.2, rimK: 3, I: 1.4 }));
      X.put(eye, life, (k, t) => { eye.position.set(h.x, 4, h.z - 6); eye.scale.set(2, X.ease.out(X.seg(t, 0, 0.4)) * (1 - X.seg(t, life - 0.4, life)) + 0.05, 1); });
      X.ground(h.x, h.z, 7, 0, { c: 0x6a2808, e: 0xffa040, d: 0x080200, I: 0.45, life, hold: 0.9, fadeIn: 0.6 }); },
    bullet(b) { B1.bing.bullet(b); }, end(b) { A.bing.end(b); } };

  /* 人之奇:北冥鯤浪推滿場 → 鯤身翻成鵬翼回護 → 羽翼分解出六把莫邪飛劍 */
  A.gzQiHuman = { cast() { const h = X.hero(); X.later(0.02, () => { X.shock(h.x, h.z, 6, { c: WATER, e: 0xe8f8ff, I: 1.2, life: 0.5, w: 0.06, ds: 1.2 }); X.ground(h.x, h.z, 6, 3, { c: 0x1a3a90, e: 0xc8e0ff, d: 0x000208, I: 0.6, life: 1.2, hold: 0.5 }); });
      X.later(0.42, () => { const w = X.wings({ span: 3.2, c: 0x4a80ff, e: 0xe8f0ff, I: 0.9, n: 11 }); X.put(w, 0.9, (k, t) => { const p = X.hero(); w.position.set(p.x, 1.2, p.z - 0.2); w.flap(0.5 * Math.sin(t * 8), 0); w.mat.uniforms.uA && (w.mat.uniforms.uA.value = 1 - X.seg(k, 0.7, 1)); }); X.toHero(h.x, 1.5, h.z, { n: 8, jit: 2, c: 0x4a90ff, e: 0xe0f0ff, I: 1.6 }); }); },
    bullet(b) { B1.xin.bullet(b); } };

  const K = { gzSanWater: 0.55, gzSanWood: 0.55, gzSanMetal: 0.6, gzQiHeaven: 0.45, gzQiEarth: 0.55, gzQiHuman: 0.55 };
  Object.keys(K).forEach(id => { if (A[id]) A[id].k = K[id]; });
});
