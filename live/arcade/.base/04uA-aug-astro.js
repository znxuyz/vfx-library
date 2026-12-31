/* ============================================
   秘儀地城 · 典藏加強:占星其餘 37 招(04uA)
   共同語彙:星座連線(亮星 + 細線)、黃道符號、實體行星(有雲帶/坑紋的球)、星塵。
   每一招主角不同:羊角、獅鬃、半人馬弓、蟹殼、蠍尾、雙魚、秤盤、水瓶、牛角、麥穗、山羊角、九大行星…
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, A = X.aug, TAU = Math.PI * 2, V = ArcVfx;
  const st = (k) => D.state('aug:' + k);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const STAR = 0xc8d8ff, GOLD = 0xffc860, HOT = 0xfff0d0, FIRE = 0xff5010, WATER = 0x3a9aff, AIR = 0x90f0e0, EARTH = 0xc0a070, VIO = 0x9a60ff;
  const zodiac = '♈♉♊♋♌♍♎♏♐♑♒♓';
  const ring = (x, z, r, sym, o) => X.circle(x, z, r, Object.assign({ c: 0x2a3a90, e: 0xe8f0ff, I: 0.9, n: 12, k: 5, runes: (sym || zodiac) + zodiac, spin: 0.4, life: 1.1, open: 0.15, close: 0.35, rings: 2, tick: 1 }, o || {}));
  /* 星座:一串亮星,依序連線 */
  const constel = (pts, o) => {
    o = o || {};
    for (let i = 0; i < pts.length - 1; i++) X.later((o.d || 0) + i * 0.04, () => { const a = pts[i], b = pts[i + 1]; X.trail((t) => (t < 0.14 ? a.clone().lerp(b, t / 0.14) : null), { w: 0.025, c: o.c || STAR, core: 0xffffff, I: 1.6, dur: 0.6, life: o.life || 0.9, cw: 14, fill: 1, n: 8 }); });
    pts.forEach(p => X.p({ x: p.x, y: p.y, z: p.z, life: o.life || 0.9, c: 0xffffff, c1: o.c || STAR, I: 2.4, size: 0.15, size1: 0.1, shape: 'star', delay: o.d || 0 }));
  };
  /* 繞英雄頭上的一個星座(形狀用 n 個點) */
  const crownStars = (shape, o) => { const h = X.hero(); constel(shape.map(([x, y, z]) => V3(h.x + x, 2.2 + y, h.z + z)), o); };
  /* 實體行星:有雲帶的球(solid 的紋路當雲帶) */
  const planet = (r, c, e, o) => new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), X.solid(Object.assign({ c, e, metal: 0.15, rimK: 2.2, I: 1.15, vein: 0.9, ns: 2.5 }, o || {})));
  const dust = (x, y, z, n, o) => X.burst(x, y, z, Object.assign({ n, speed: 3, c: 0xffffff, c1: STAR, I: 1.8, size: 0.07, shape: 'star', life: 0.6, drag: 1.4 }, o || {}));

  /* ♈ 牡羊:燃焰雙羊角(彎曲的火角)向前合攏突出,撞擊處留羊角形炭紋 */
  A.aries = {
    cast(G, ctx) { const f = X.front(G, ctx, 0), a = f.a;
      [-1, 1].forEach(sd => { const horn = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.09, 8, 20, Math.PI * 1.2), X.energy({ c: FIRE, e: 0xffe0a0, I: 1.2, rim: 0.9, core: 0.8, flow: 5 }));
        X.put(horn, 0.45, (k, t) => { const p = X.at(f.hx, f.hz, a, 0.6 + 1.2 * X.ease.out(X.seg(t, 0, 0.15)), sd * 0.45 * (1 - X.seg(t, 0, 0.2))); horn.position.set(p.x, 1.1, p.z); horn.rotation.set(0, a + Math.PI / 2, sd * 0.6); horn.scale.set(sd, 1, 1); horn.material.uniforms.uA.value = 1 - X.seg(k, 0.6, 1); }); });
      crownStars([[-0.6, 0, 0], [-0.2, 0.2, 0], [0.3, 0.1, 0], [0.6, -0.2, 0]], { c: 0xffa070 }); },
    zone(z) { X.stamp('♈', z.x, z.z, 1.2, { c: 0xa02000, e: 0xffa040, life: z.life || 3, grow: 0.02, I: 1 }); X.heat(z.x, z.z, 1.4, 2, z.life || 3, 0.6); }
  };

  /* ♌ 獅子:金獅輪廓從背後展開成全向獅鬃環(一圈往外甩的金火鬃) */
  A.leo = {
    cast() { const h = X.hero();
      for (let i = 0; i < 16; i++) { const an = i / 16 * TAU; X.trail((t) => (t < 0.4 ? V3(h.x + Math.sin(an + t * 1.5) * (0.4 + t * 5), 0.9 + Math.sin(t * 9 + i) * 0.2, h.z + Math.cos(an + t * 1.5) * (0.4 + t * 5)) : null), { w: 0.09, c: 0xff9020, core: HOT, I: 1.5, dur: 0.22, life: 0.6, cw: 8, n: 12 }); }
      X.sigil('♌', h.x, 2.5, h.z, { c: 0xc06010, e: HOT, s: 1.2, life: 0.9 });
      crownStars([[-0.8, 0.3, 0], [-0.4, 0.5, 0], [0, 0.4, 0], [0.4, 0.1, 0], [0.8, 0, 0]], { c: GOLD }); },
    zone(z) { X.heat(z.x, z.z, 2, 2.2, z.life || 3, 0.6); }
  };

  /* ♐ 射手:半人馬星座弓拉滿(星線弓),射出帶彗尾的追蹤火箭;遠處火雨 */
  A.sagittarius = {
    cast(G, ctx) { const f = X.front(G, ctx, 0), a = f.a, p0 = X.at(f.hx, f.hz, a, 0.5);
      const pts = []; for (let i = 0; i <= 6; i++) { const q = (i / 6 - 0.5) * 2.2, b = X.at(p0.x, p0.z, a, -Math.cos(q * 0.7) * 0.6 + 0.6, Math.sin(q * 0.7) * 1.1); pts.push(V3(b.x, 1.2 + q * 0.2, b.z)); }
      constel(pts, { c: 0xffb070, life: 0.7 }); X.sigil('♐', f.hx, 2.4, f.hz, { c: 0xc05010, e: HOT, s: 0.9, life: 0.6 }); },
    bullet(b) { X.orb(X.ofB(b, 1), { r: 0.16, c: FIRE, e: 0xffe0a0, I: 1.4, spark: 0.9, sparkShape: 'ember', tw: 0.2, tI: 1.8, life: 1.6, dur: 0.35 }); },
    zone(z) { for (let i = 0; i < X.n(10); i++) X.later(Math.random() * 0.4, () => { const x = z.x + (Math.random() - 0.5) * 2.6, zz = z.z + (Math.random() - 0.5) * 2.6, from = V3(x + 1.5, 6, zz - 1); X.trail((t) => (t < 0.22 ? from.clone().lerp(V3(x, 0.2, zz), t / 0.22) : null), { w: 0.07, c: FIRE, core: HOT, I: 1.8, dur: 0.12, life: 0.4, cw: 8, n: 10 }); X.later(0.22, () => X.burst(x, 0.2, zz, { n: 5, speed: 2.5, el: 1, c: HOT, c1: FIRE, I: 2, size: 0.05, shape: 'ember', life: 0.4, grav: -8 })); }); }
  };

  /* ♋ 巨蟹:星線蟹螯護住側身,透明水蟹殼覆角色;濕潤的怪頭上水滴 */
  A.cancer = {
    cast() { const h = X.hero();
      [-1, 1].forEach(sd => { const claw = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.08, 8, 18, Math.PI * 1.3), X.solid({ c: 0x4a7ab0, e: 0xc8f0ff, metal: 0.6, rimK: 2, I: 1.2, a: 0.85 })); X.put(claw, 1.6, (k, t) => { const p = X.hero(); claw.position.set(p.x + sd * 0.95, 1.0, p.z - 0.2); claw.rotation.set(Math.PI / 2, 0, sd > 0 ? 0.3 + Math.sin(t * 5) * 0.2 : Math.PI - 0.3 - Math.sin(t * 5) * 0.2); claw.scale.setScalar(X.ease.back(X.seg(t, 0, 0.25)) * (1 - X.seg(t, 1.3, 1.6))); }); });
      X.aura({ c: WATER, e: 0xe0f8ff, I: 0.45, life: 2.5, rise: 0.4, shape: 'bubble', ps: 0.07, on: 1, oI: 1, band: 1 });
      X.nearest(h.x, h.z, 8, 4).forEach(e => X.mark(e, '💧'.length > 1 ? '◆' : '💧', { c: WATER, e: 0xe0f8ff, life: 3, s: 0.35 })); }
  };

  /* ♏ 天蠍:星線蠍尾鉤依序刺向真實目標三次,第三刺尾鉤更粗;毒印與潮濕印分開 */
  A.scorpio = {
    cast() { st('scorpio').n = 0; crownStars([[-0.9, 0.2, 0], [-0.5, 0.3, 0], [-0.1, 0.25, 0], [0.3, 0.1, 0], [0.6, -0.15, 0], [0.75, 0.15, 0]], { c: 0xc080ff }); },
    hit(e) { const s = st('scorpio'), n = s.n = (s.n || 0) + 1, big = n >= 3, h = X.hero();
      X.trail((t) => { if (t > 0.14) return null; const k = t / 0.14, top = V3(h.x, 2.6, h.z), tip = V3(e.x, X.eh(e), e.z); const p = top.clone().lerp(tip, X.ease.in(k)); p.y += Math.sin(k * Math.PI) * 0.8; return p; }, { w: big ? 0.16 : 0.08, c: 0x8a30d0, core: 0xf0d8ff, I: 1.8, dur: 0.14, life: 0.4, cw: 8, n: 12 });
      X.ring(e.x, X.eh(e), e.z, { n: big ? 14 : 8, speed: 2.5, c: 0xd0ff90, c1: 0x5a2090, I: 1.6, size: 0.06, shape: 'bubble', life: 0.45 });
      X.mark(e, '♏', { c: VIO, e: 0xf0e0ff, life: 3, s: 0.4 }); }
  };

  /* ♓ 雙魚:一對柔藍星魚從身側游出,軌跡灑水滴;回游光絲治癒 */
  A.pisces = {
    cast() { const h = X.hero();
      [0, 1].forEach(i => { const f = new THREE.Group(), m = X.energy({ c: 0x4a90ff, e: 0xe8f8ff, I: 1.1, rim: 1.4, core: 0.4, flow: 3 }); const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), m); body.scale.set(0.8, 0.7, 1.7); f.add(body); const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 4), m); tail.rotation.x = -Math.PI / 2; tail.position.z = -0.4; f.add(tail);
        X.put(f, 1.6, (k, t) => { const a = (i ? 1 : -1) * t * 4.2 + i * Math.PI, r = 0.8 + t * 1.6; f.position.set(h.x + Math.sin(a) * r, 0.9 + 0.2 * Math.sin(t * 6), h.z + Math.cos(a) * r); f.rotation.y = a + (i ? 1 : -1) * Math.PI / 2; tail.rotation.y = Math.sin(t * 16) * 0.5; m.uniforms.uA.value = 1 - X.seg(k, 0.75, 1); });
        X.trail(() => f.position.clone(), { w: 0.08, c: 0x4a90ff, core: 0xe8f8ff, I: 1.3, dur: 0.4, life: 1.6, cw: 6, n: 14 }); });
      X.later(1, () => X.toHero(h.x, 0.6, h.z, { n: 6, jit: 3, c: 0x50d090, e: 0xe0ffe8, I: 1.6 })); }
  };

  /* ♊ 雙子:兩枚同構星冠並合後分出星影分身(真分身處留星座人形) */
  A.gemini = {
    cast(G) { const h = X.hero(); [-1, 1].forEach(sd => X.sigil('♊', h.x + sd * 0.4, 2.3, h.z, { c: 0x6a80d0, e: 0xffffff, s: 0.7, life: 0.5 }));
      X.later(0.1, () => { const d = (G.decoys || [])[G.decoys ? G.decoys.length - 1 : 0], x = d ? d.x : h.x, z = d ? d.z : h.z; constel([V3(x, 1.8, z), V3(x, 1.2, z), V3(x - 0.4, 0.6, z), V3(x, 1.2, z), V3(x + 0.4, 0.6, z), V3(x, 1.2, z), V3(x - 0.5, 1.4, z), V3(x + 0.5, 1.4, z)], { c: STAR, life: 2.5 }); });
      X.trail(() => { const p = X.hero(); return V3(p.x, 0.3, p.z); }, { w: 0.12, c: STAR, core: 0xffffff, I: 1.2, dur: 0.4, life: 4, cw: 7, fill: 0.6, n: 18 }); }
  };

  /* ♎ 天秤:雙秤盤構成懸浮星座,熱度鎖定時刻度靜止;秤盤折合成護盾 */
  A.libra = {
    cast() { const h = X.hero(), g = new THREE.Group(), m = X.solid({ c: 0xb0b8d0, e: STAR, metal: 1, rimK: 1.6, I: 1.2 });
      const beam = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 0.04), m); g.add(beam);
      const pans = [-1, 1].map(sd => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.14, 0.05, 14), m); p.position.set(sd * 0.8, -0.4, 0); g.add(p); return p; });
      X.put(g, 1.4, (k, t) => { const p = X.hero(); g.position.set(p.x, 2.6, p.z); pans.forEach((q, i) => { const f = X.seg(t, 0.7, 1.2); q.position.set((i ? 1 : -1) * 0.8 * (1 - f), -0.4 - f * 1.4, 0); }); beam.scale.x = 1 - X.seg(t, 0.7, 1.1) * 0.9; });
      X.later(1.1, () => X.aura({ c: 0x6a90ff, e: 0xe8f0ff, I: 0.4, life: 2.5, rise: 0.2, on: 1, oI: 1 }));
      ring(h.x, h.z, 1.3, '♎♎♎♎♎♎', { life: 1.4, spin: 0 }); }
  };

  /* ♒ 水瓶:巨水瓶沿角色傾倒(實體瓶),倒出的水風向外推,落地散成水滴 */
  A.aquarius = {
    cast() { const h = X.hero(), jar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 0.7, 16), X.solid({ c: 0x6a90c0, e: 0xc8f0ff, metal: 0.7, rimK: 1.8, I: 1.2 }));
      X.put(jar, 1, (k, t) => { jar.position.set(h.x + 0.6, 2.4, h.z); jar.rotation.z = 1.6 * X.ease.out(X.seg(t, 0, 0.25)); jar.scale.setScalar(1 - X.seg(t, 0.75, 1)); });
      for (let i = 0; i < X.n(30); i++) { const an = Math.random() * TAU, sp = 4 + Math.random() * 3; X.p({ x: h.x + 0.3, y: 2.1, z: h.z, vx: Math.sin(an) * sp, vy: 1.5, vz: Math.cos(an) * sp, life: 0.7, c: 0xe0f8ff, c1: WATER, I: 1.6, size: 0.09, shape: 'bubble', grav: -9, drag: 0.6, delay: Math.random() * 0.15 }); }
      X.ground(h.x, h.z, 2.6, 3, { c: WATER, e: 0xe8f8ff, d: 0x020610, I: 0.9, life: 1.2, hold: 0.5 }); }
  };

  /* ♉ 金牛:雙角壓低、蹄下星點 0.5 秒聚亮,重踏發石化波(岩紋地面) */
  A.taurus = {
    cast() { const h = X.hero(); X.gather(h.x, 0.2, h.z, 1.6, { n: 24, c: 0xffe0a0, c1: EARTH, I: 2, size: 0.05, shape: 'star', life: 0.48 });
      [-1, 1].forEach(sd => { const horn = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.8, 8), X.solid({ c: 0xe0d0b0, e: GOLD, metal: 0.5, rimK: 1.6, I: 1.3 })); X.put(horn, 0.8, (k, t) => { const p = X.hero(); horn.position.set(p.x + sd * 0.4, 1.6 - 0.4 * X.seg(t, 0.3, 0.5), p.z + 0.3); horn.rotation.set(0.9, 0, sd * -1.0); horn.material.uniforms.uA.value = 1 - X.seg(k, 0.8, 1); }); }); },
    zone(z) { X.ground(z.x, z.z, z.r || 2.3, 0, { c: 0x8a7050, e: 0xffd090, d: 0x0a0804, I: 0.9, life: z.life || 3, hold: 0.85 }); ring(z.x, z.z, (z.r || 2.3) * 1.05, '♉♉♉♉♉♉', { life: 1, c: 0x6a4a20, e: 0xffe0a0 }); }
  };

  /* ♍ 處女:少女星座持金麥,前方晶田(金色晶簇)按真實地面傷害跳亮 */
  A.virgo = {
    zone(z) { const life = z.life || 3, pts = []; for (let i = 0; i < 12; i++) { const an = Math.random() * TAU, r = Math.sqrt(Math.random()) * (z.r || 2.3) * 0.9; pts.push({ x: z.x + Math.sin(an) * r, z: z.z + Math.cos(an) * r }); }
      X.spikes(pts, { mat: X.solid({ c: 0xd0a040, e: 0xfff0a0, metal: 0.6, rimK: 2, I: 1.2, a: 0.9 }), h: 0.7, r: 0.12, sides: 6, life, step: 0.02, dust: 0xfff0b0 });
      X.ground(z.x, z.z, z.r || 2.3, 2, { c: 0xc08a20, e: HOT, d: 0x0a0602, I: 0.6, life, hold: 0.85 });
      crownStars([[-0.7, 0.4, 0], [-0.3, 0.2, 0], [0, 0.5, 0], [0.3, 0.1, 0], [0.7, 0.3, 0]], { c: GOLD }); },
    tick(z) { X.ringRise(z.x, z.z, (z.r || 2.3) * 0.8, { n: 10, fill: 1, c: HOT, c1: GOLD, I: 1.6, size: 0.06, shape: 'star', up: 1, life: 0.5 }); }
  };

  /* ♑ 摩羯:石角山羊星印埋伏;踩中時石角突刺,凝成石化場 */
  A.capricorn = {
    zone(z) { const s = st('capricorn');
      if (!s.armed) { s.armed = 1; X.stamp('♑', z.x, z.z, 0.9, { c: 0x6a5a40, e: 0xffe0a0, life: Math.min(6, z.life || 6), grow: 0.02, I: 0.9 }); return; }
      s.armed = 0; X.spikes(X.circlePts(z.x, z.z, 0.5, 2, 0.4).map(p => Object.assign(p, { s: 1.8, h: 1.4 })), { c: 0x6a6258, e: 0xffd090, h: 1.2, r: 0.18, life: 1, sides: 5 }); },
    hit(e) { X.mark(e, '✶', { c: GOLD, e: HOT, life: 0.8, s: 0.4 }); }
  };

  /* ☉ 太陽:有日冕(旋轉的日輪)與內核的追蹤光球,熱度越高越大 */
  A.pSun = {
    bullet(b) { const f = X.ofB(b, 1.1), r = Math.max(0.3, b.r || 0.3);
      X.orb(f, { r: r * 1.2, c: FIRE, e: 0xffe0a0, I: 1.4, spark: 1, sparkShape: 'ember', tw: r, tI: 1.6, life: 1.8 });
      const cor = X.circleMat({ c: 0xc04000, e: 0xffe0a0, I: 0.9, n: 12, k: 5, rings: 1, runes: '☉☉☉☉☉☉☉☉☉☉☉☉', spin: 2 }), cm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cor);
      X.put(cm, 1.8, (k, t) => { const p = f(); if (!p) { cm.visible = false; return; } cm.position.copy(p); const cam = V.G && V.G.camera; if (cam) cm.quaternion.copy(cam.quaternion); cm.scale.setScalar(r * 4.2); cor.uniforms.uRev.value = X.seg(t, 0, 0.15); }); },
    end(b) { X.shock(b.x, b.z, 1.4, { c: FIRE, e: HOT, I: 1.2, life: 0.35, w: 0.1, dist: false }); X.ground(b.x, b.z, 0.9, 0, { c: FIRE, e: 0xffc060, d: 0x120402, I: 1.1, life: 1, hold: 0.4 }); }
  };

  /* ☽ 月:帶隕石坑銀紋的薄月牙(實體),逐個跳向真實怪物,留短銀線;末次碎成月塵 */
  A.pMoon = {
    zap(x1, y1, z1, x2, y2, z2) { const s = st('pMoon'), n = s.n = (s.n || 0) + 1;
      const geo = X.crescentGeo ? X.crescentGeo(0.45, 0.14) : new THREE.TorusGeometry(0.4, 0.06, 6, 20, Math.PI), m = new THREE.Mesh(geo, X.solid({ c: 0xc8ccd8, e: 0xe8f0ff, metal: 0.8, rimK: 2, I: 1.3, vein: 0.6, side: THREE.DoubleSide }));
      const A0 = V3(x1, Math.max(0.9, y1), z1), B0 = V3(x2, Math.max(0.9, y2), z2);
      X.put(m, 0.22, (k, t) => { m.position.copy(A0).lerp(B0, Math.min(1, t / 0.12)); m.rotation.set(-Math.PI / 2, 0, -t * 30); m.scale.setScalar(1 - X.seg(k, 0.8, 1)); });
      X.trail((t) => (t < 0.12 ? A0.clone().lerp(B0, t / 0.12) : null), { w: 0.06, c: 0xa8b8e0, core: 0xffffff, I: 1.6, dur: 0.15, life: 0.35, cw: 10, n: 10 });
      if (n >= 3) { X.later(0.12, () => dust(x2, B0.y, z2, 14, { c1: 0xa8b8e0 })); s.n = 0; } }
  };

  /* ☿ 水星:銀速星線斜切到閃現終點,原位置爆冰棱星 */
  A.pMercury = {
    cast(G) { const s = st('pMercury'), h = X.hero(); s.sx = h.x; s.sz = h.z;
      X.later(0.04, () => { const p = X.hero(); X.trail((t) => (t < 0.1 ? V3(s.sx + (p.x - s.sx) * t / 0.1, 1, s.sz + (p.z - s.sz) * t / 0.1) : null), { w: 0.15, c: 0xb0c0e0, core: 0xffffff, I: 1.8, dur: 0.2, life: 0.4, cw: 8, n: 14 }); }); },
    shock(x, z) { X.spikes(X.circlePts(x, z, 0.4, 6, 0.3).map(p => Object.assign(p, { d: 0 })), { mat: X.solid({ c: 0x8ac0e0, e: 0xf0faff, metal: 0.3, rimK: 2.2, I: 1.2, a: 0.85 }), h: 0.9, r: 0.1, sides: 4, life: 0.8, dust: 0xe0f8ff }); X.sigil('☿', x, 1.8, z, { c: 0x8090c0, e: 0xffffff, s: 0.8, life: 0.6 }); },
    hit(e) { X.mark(e, '❄', { c: 0x8ac8ff, e: 0xffffff, life: 2, s: 0.35 }); }
  };

  /* ♀ 金星:雙弧合成的愛心形射束(兩條交纏的光帶),命中留柔金星符 */
  A.pVenus = {
    bullet(b) { const f = X.ofB(b, 1); [0, 1].forEach(i => X.trail((t) => { const p = f(); if (!p) return null; const sd = i ? 1 : -1, a = Math.atan2(b.vx || 0, b.vz || -1), w = Math.sin(t * 24) * 0.18 * sd; return V3(p.x + Math.cos(a) * w, p.y + Math.cos(t * 24) * 0.08, p.z - Math.sin(a) * w); }, { w: 0.06, c: 0xff80b0, core: 0xfff0f8, I: 1.7, dur: 0.25, life: 1, cw: 10, n: 14 })); },
    hit(e) { X.mark(e, '♀', { c: 0xffa0c0, e: HOT, life: 4, s: 0.4 }); X.ring(e.x, X.eh(e), e.z, { n: 8, speed: 2, c: 0xffd0e0, c1: 0xff70b0, I: 1.6, size: 0.08, shape: 'star', life: 0.45 }); }
  };

  /* ♂ 火星:赤紅彈巢,可數的微型火箭(實體彈身 + 推進煙) */
  A.pMars = {
    bullet(b) { const f = X.ofB(b, 1), rk = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 6), X.solid({ c: 0x8a2a20, e: 0xff8040, metal: 0.8, rimK: 1.5, I: 1.3 }));
      X.put(rk, 1.4, (k, t) => { const p = f(); if (!p) { rk.visible = false; return; } rk.position.copy(p); const a = Math.atan2(b.vx || 0, b.vz || -1); rk.rotation.set(Math.PI / 2, 0, 0); rk.rotation.order = 'YXZ'; rk.rotation.y = a; if (Math.random() < 0.6 * X.q()) X.p({ x: p.x, y: p.y, z: p.z, vx: -(b.vx || 0) * 0.05, vy: 0.3, vz: -(b.vz || 0) * 0.05, life: 0.5, c: 0x9a8a80, c1: 0x2a2020, I: 0.5, size: 0.12, size1: 0.35, shape: 'smoke' }); });
      X.trail(() => f(), { w: 0.06, c: FIRE, core: HOT, I: 1.8, dur: 0.1, life: 1.4, cw: 8, n: 8 }); },
    end(b) { X.burst(b.x, 0.9, b.z, { n: 8, speed: 3, c: HOT, c1: FIRE, I: 2, size: 0.05, shape: 'ember', life: 0.35 }); }
  };

  /* ♃ 木星:雲帶與大紅斑形護盾(實體雲帶球殼)覆住巨大化的角色;熱度保留的環形刻度 */
  A.pJupiter = {
    cast() { const sh = planet(1.3, 0xc09a70, 0xffd8a0, { a: 0.45, vein: 1.4, ns: 1.6 });
      X.put(sh, 4, (k, t) => { const h = X.hero(); sh.position.set(h.x, 1.1, h.z); sh.rotation.y = t * 0.6; sh.scale.setScalar(X.ease.back(X.seg(t, 0, 0.35)) * (1 - X.seg(t, 3.7, 4))); });
      X.orbits(0, 1.1, 0, { n: 1, r: 1.7, c: 0xffb070, e: HOT, I: 1.2, life: 4, grow: 0.3, spark: 0.2, tilts: [0.25], follow: () => X.hero() });
      const h = X.hero(); X.sigil('♃', h.x, 3, h.z, { c: 0xa07040, e: HOT, s: 1, life: 0.8 }); }
  };

  /* ♅ 天王星:淡青星球坍縮為偏斜星環黑洞,吸力流線指向中心 */
  A.pUranus = {
    zone(z) { const life = z.life || 2, core = new THREE.Mesh(new THREE.SphereGeometry(0.45, 20, 14), X.solid({ c: 0x020306, e: 0x80f0ff, metal: 0.2, rimK: 3.5, I: 1.4 }));
      X.put(core, life, (k, t) => { core.position.set(z.x, 1, z.z); core.scale.setScalar(X.ease.back(X.seg(t, 0, 0.25)) * (1 - X.seg(t, life - 0.25, life))); });
      X.orbits(z.x, 1, z.z, { n: 2, r: 1.1, c: 0x60e0f0, e: 0xe8ffff, I: 1.5, life, grow: 0.2, spark: 0.5, sp: 5, tilts: [1.35, 1.2] });
      X.lens(z.x, 1, z.z, 1.6, life, 0.6);
      X.put(new THREE.Group(), life, () => { for (let i = 0; i < Math.round(3 * X.q()); i++) { const an = Math.random() * TAU, r = 3.5; X.p({ x: z.x + Math.sin(an) * r, y: 0.4 + Math.random() * 1.2, z: z.z + Math.cos(an) * r, vx: -Math.sin(an) * 5, vy: 0, vz: -Math.cos(an) * 5, cx: z.x, cz: z.z, swirl: 3, life: 0.65, c: 0xe0ffff, c1: 0x30a0c0, I: 1.6, size: 0.05, shape: 'spark', stretch: 2 }); } }); }
  };

  /* ♆ 海王星:三叉星芒變巨浪(實體浪脊 + 白沫),浪末散成水霧 */
  A.pNeptune = {
    cast() { const h = X.hero(); X.sigil('♆', h.x, 2.3, h.z, { c: 0x2a50c0, e: 0xe8f0ff, s: 1, life: 0.6 }); },
    bullet(b) { const f = X.ofB(b, 0.6), a = Math.atan2(b.vx || 0, b.vz || -1), W = (b.r || 1.3) * 1.4;
      const geo = new THREE.CylinderGeometry(0.5, 0.5, W * 2, 20, 1, true, 0, Math.PI); geo.rotateZ(Math.PI / 2);
      const wave = new THREE.Mesh(geo, X.energy({ c: 0x1a50c0, e: 0xe8f8ff, I: 0.9, rim: 1.1, core: 0.4, flow: 6, ns: 4, band: 0.8 }));
      X.put(wave, 0.8, (k, t) => { const p = f(); if (!p) { wave.visible = false; return; } wave.position.set(p.x, 0.5, p.z); wave.rotation.set(0, a, 0); wave.scale.set(1, 1 + 0.2 * Math.sin(t * 12), 1); if (Math.random() < 0.8 * X.q()) X.p({ x: p.x + Math.cos(a) * (Math.random() - 0.5) * W * 2, y: 1, z: p.z - Math.sin(a) * (Math.random() - 0.5) * W * 2, vx: (b.vx || 0) * 0.4, vy: 1, vz: (b.vz || 0) * 0.4, life: 0.5, c: 0xffffff, c1: WATER, I: 1.4, size: 0.08, shape: 'bubble', grav: -6 }); }); },
    end(b) { X.burst(b.x, 0.8, b.z, { n: 16, speed: 3, c: 0xe8f8ff, c1: WATER, I: 1, size: 0.3, size1: 0.7, shape: 'smoke', life: 0.8, drag: 1.2 }); }
  };

  /* ♇ 冥王星:暗紫細射線刻下倒數冥王印,到時環裂;屍爆是星塵 */
  A.pPluto = {
    bullet(b) { const f = X.ofB(b, 1); X.trail(() => f(), { w: 0.06, c: 0x5a20a0, core: 0xf0e0ff, I: 1.8, dur: 0.3, life: 0.6, cw: 10, n: 12 }); },
    zone(z) { const life = z.life || 1.5; X.circle(z.x, z.z, 0.8, { c: 0x3a1060, e: 0xe0c8ff, I: 1, n: 5, k: 2, runes: '♇♇♇♇♇♇♇♇♇♇', spin: 2, life, rings: 1, pulse: 0.4 });
      X.later(life, () => { dust(z.x, 0.8, z.z, 20, { c1: VIO, speed: 4 }); X.shock(z.x, z.z, 1.2, { c: VIO, e: 0xf0e0ff, I: 1.2, life: 0.3, w: 0.1, dist: false }); }); }
  };

  /* 烈焰共鳴:三個火象星圖(♈♌♐)用火線串接,火海擴到新邊界 */
  A.aResFire = {
    zone(z) { const R = z.r || 3.4; const pts = X.circlePts(z.x, z.z, R * 0.75, 3, Math.PI / 6).map(p => V3(p.x, 0.5, p.z)); pts.push(pts[0].clone()); constel(pts, { c: 0xff8040, life: 1.4 }); ['♈', '♌', '♐'].forEach((c, i) => X.sigil(c, pts[i].x, 1.4, pts[i].z, { c: 0xc03000, e: HOT, s: 0.8, life: 1 })); X.ground(z.x, z.z, R, 0, { c: FIRE, e: 0xffc060, d: 0x120402, I: 0.6, life: z.life || 7, hold: 0.9, fadeIn: 0.5 }); }
  };

  /* 潮汐共鳴:水象星圖(♋♏♓)交匯成遠景水輪,每隻怪留潮濕波紋 */
  A.aResWater = {
    cast() { const h = X.hero(), w = X.circleMat({ c: 0x1a50a0, e: 0xe0f8ff, I: 0.9, n: 3, k: 1, rings: 2, runes: '♋♏♓♋♏♓♋♏♓♋♏♓', spin: 1 }), wm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), w);
      X.put(wm, 1.4, (k, t) => { wm.position.set(h.x, 4, h.z - 4); const cam = V.G && V.G.camera; if (cam) wm.quaternion.copy(cam.quaternion); wm.scale.setScalar(4); w.uniforms.uRev.value = X.seg(t, 0, 0.3); w.uniforms.uOut.value = X.seg(t, 1.1, 1.4); }); },
    hit(e) { X.ground(e.x, e.z, 0.6, 3, { c: WATER, e: 0xe8f8ff, d: 0x020610, I: 0.8, life: 2, hold: 0.7 }); X.mark(e, '≈', { c: WATER, e: 0xe8f8ff, life: 3, s: 0.4 }); }
  };

  /* 疾風共鳴:風象星線交織在腳步,每次推擊在周圍形成透明流線波 */
  A.aResAir = {
    cast() { X.trail(() => { const h = X.hero(); return V3(h.x, 0.3, h.z); }, { w: 0.18, c: AIR, core: 0xffffff, I: 1.1, dur: 0.5, life: 8, cw: 6, fill: 0.6, n: 20 }); X.orbits(0, 0.4, 0, { n: 3, r: 0.8, c: AIR, e: 0xffffff, I: 1.1, life: 8, grow: 0.3, spark: 0.15, sp: 5, tilts: [0.1, 0.2, -0.1], follow: () => X.hero() }); },
    shock(x, z) { X.ring(x, 0.6, z, { n: 10, speed: 4, c: 0xf0fff8, c1: AIR, I: 1.4, size: 0.12, size1: 0.06, shape: 'feather', life: 0.4, drag: 2 }); }
  };

  /* 大地共鳴:三座星岩連線成擴張晶格,石化區沿新邊界生長 */
  A.aResEarth = {
    zone(z) { const R = z.r || 3.3, pts = X.circlePts(z.x, z.z, R * 0.8, 3, 0);
      X.spikes(pts.map(p => Object.assign(p, { s: 2.6, h: 1.6, d: 0 })), { c: 0x5a5048, e: 0xffd090, h: 1.4, r: 0.22, sides: 5, life: z.life || 6, vein: 1.2 });
      const lp = pts.map(p => V3(p.x, 1.6, p.z)); lp.push(lp[0].clone()); constel(lp, { c: GOLD, life: 1.5 });
      X.ground(z.x, z.z, R, 0, { c: 0x8a7050, e: 0xffd090, d: 0x0a0804, I: 0.7, life: z.life || 6, hold: 0.9 }); }
  };

  /* 熔岩星域:赤紅星河與熔岩分區淺灼紋,真實命中處局部火柱 */
  A.aRealmFire = {
    zone(z) { const h = X.hero(); X.ground(h.x, h.z, 7, 0, { c: 0xa02800, e: 0xffa040, d: 0x0a0202, I: 0.55, life: z.life || 5, hold: 0.9, fadeIn: 0.6 }); ring(h.x, h.z, 6, '♈♌♐♈♌♐', { c: 0x6a1000, e: 0xffc080, life: 1.6 }); },
    hit(e) { if (Math.random() < 0.5) X.pillar(e.x, e.z, 0.35, 2.4, { c: FIRE, e: 0xffe0a0, I: 1, life: 0.45, rim: 1, core: 0.8, flow: 8, grow: 0.06, top: 0.4 }); }
  };

  /* 深海星域:海藍星河盤成巨漩渦的低層波脊,受潮濕怪有持續水紋 */
  A.aRealmWater = {
    zone(z) { const h = X.hero(), life = z.life || 5; X.ground(h.x, h.z, 7, 3, { c: 0x1a4aa0, e: 0xd8f0ff, d: 0x020410, I: 0.6, life, hold: 0.9, fadeIn: 0.6 });
      for (let i = 0; i < 3; i++) X.trail((t) => (t < life ? V3(h.x + Math.sin(t * 1.4 + i * 2.1) * (2 + i * 1.6), 0.25, h.z + Math.cos(t * 1.4 + i * 2.1) * (2 + i * 1.6)) : null), { w: 0.15, c: WATER, core: 0xe8f8ff, I: 1, dur: 1.2, life, cw: 6, fill: 0.6, n: 24 }); },
    hit(e) { X.ring(e.x, 0.3, e.z, { n: 6, speed: 1.5, c: 0xe0f8ff, c1: WATER, I: 1.2, size: 0.07, shape: 'bubble', life: 0.4 }); }
  };

  /* 蒼穹星域:天穹星軌轉作強風流線,真實雷擊點擊出細星雷 */
  A.aRealmAir = {
    zone(z) { const h = X.hero(), life = z.life || 5; X.orbits(h.x, 3.2, h.z, { n: 3, r: 5, c: AIR, e: 0xffffff, I: 1, life, grow: 0.5, spark: 0.3, sp: 1.6, tilts: [0.15, 0.3, -0.2] });
      X.put(new THREE.Group(), life, () => { const p = X.hero(); for (let i = 0; i < Math.round(3 * X.q()); i++) X.p({ x: p.x - 6, y: 0.4 + Math.random() * 2, z: p.z + (Math.random() - 0.5) * 9, vx: 10, vy: 0, vz: 1, life: 0.9, c: 0xf0fff8, c1: AIR, I: 1.2, size: 0.04, shape: 'spark', stretch: 3 }); }); },
    zap(x1, y1, z1, x2, y2, z2) { X.bolt(V3(x2 + 0.3, 7, z2), V3(x2, 0.2, z2), { life: 0.2, w: 0.06, branches: 2, c: 0x90e0ff, core: 0xffffff, I: 2.2 }); }
  };

  /* 晶岩星域:星座晶格如地殼隆起,真實傷害節點局部震裂,標明暈眩者 */
  A.aRealmEarth = {
    zone(z) { const h = X.hero(); X.ground(h.x, h.z, 7, 0, { c: 0x6a5030, e: 0xffd090, d: 0x080604, I: 0.55, life: z.life || 5, hold: 0.9, fadeIn: 0.6 }); ring(h.x, h.z, 6, '♉♍♑♉♍♑', { c: 0x4a3010, e: 0xffe0a0, life: 1.6 }); },
    hit(e) { X.burst(e.x, 0.2, e.z, { n: 5, speed: 2.5, el: 1, c: 0xc0a080, c1: 0x3a2a18, I: 0.8, size: 0.08, shape: 'shard', life: 0.5, grav: -10 }); }
  };

  /* 日月輪轉:金色日輪(實體金輪 + 日冕)穿透前進,在盡頭反轉成銀色月輪回程 */
  A.aSunMoon = {
    bullet(b) { const f = X.ofB(b, 1), wh = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 10, 32), X.solid({ c: 0xd0a040, e: 0xffe0a0, metal: 1, rimK: 1.6, I: 1.3 })), s = st('aSunMoon'); s.t0 = X.now;
      X.put(wh, 1.8, (k, t) => { const p = f(); if (!p) { wh.visible = false; return; } wh.position.copy(p); wh.rotation.set(Math.PI / 2, 0, t * 14); const back = t > 0.55; wh.material.uniforms.uC.value.set(back ? 0xb8c0d8 : 0xd0a040); wh.material.uniforms.uE.value.set(back ? 0xe8f0ff : 0xffe0a0); });
      X.trail(() => f(), { w: 0.4, c: 0xffa020, core: HOT, I: 1.2, dur: 0.18, life: 1.8, cw: 5, fill: 0.5, n: 16 }); }
  };

  /* 新星爆發:引力星環收緊 1.4 秒,火箭轉向黑洞,隨後核爆向外 */
  A.aNova = {
    zone(z) { const life = z.life || 1.4, core = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), X.solid({ c: 0x020306, e: 0xff9040, metal: 0.2, rimK: 3.5, I: 1.4 }));
      X.put(core, life, (k, t) => { core.position.set(z.x, 1, z.z); core.scale.setScalar(X.ease.back(X.seg(t, 0, 0.2)) * (1 - 0.4 * k)); });
      X.orbits(z.x, 1, z.z, { n: 3, r: 2, c: 0xff8040, e: HOT, I: 1.4, life, grow: 0.2, spark: 0.6, sp: 4, tilts: [1.3, 1.1, 1.5], rk: (k) => 1 - 0.7 * k }); X.lens(z.x, 1, z.z, 1.8, life, 0.5); },
    shock(x, z) { dust(x, 1, z, 40, { speed: 7, c1: 0xff8040 }); X.ground(x, z, 2.4, 5, { c: 0x7a5ad0, e: 0xffffff, d: 0x02020a, I: 1, life: 1.4, hold: 0.5 }); }
  };

  /* 金火交會:金星愛心外殼(粉色能量殼)搭火星彈芯(紅芯),八枚沿追蹤線飛 */
  A.aVenusMars = {
    bullet(b) { X.orb(X.ofB(b, 1), { r: 0.17, c: 0xff70b0, e: 0xff6020, I: 1.2, spark: 0.5, sparkShape: 'star', tw: 0.14, tI: 1.5, life: 1.6 }); },
    hit(e) { X.mark(e, '♀', { c: 0xffa0c0, e: HOT, life: 4, s: 0.38 }); }
  };

  /* 大合相:雲帶木星罩覆巨大化角色,土星六顆隕石(實體)分內外反向繞 */
  A.aGreatConj = {
    cast() { const sh = planet(1.4, 0xc09a70, 0xffd8a0, { a: 0.4, vein: 1.4, ns: 1.6 });
      X.put(sh, 5, (k, t) => { const h = X.hero(); sh.position.set(h.x, 1.1, h.z); sh.rotation.y = t * 0.5; sh.scale.setScalar(X.ease.back(X.seg(t, 0, 0.35)) * (1 - X.seg(t, 4.7, 5))); });
      const g = new THREE.Group(), m = X.solid({ c: 0x6a5a50, e: 0xffc080, metal: 0.1, rimK: 1.3, I: 1.1, vein: 1 }); const rocks = []; for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), m); g.add(r); rocks.push(r); }
      X.put(g, 5, (k, t) => { const h = X.hero(); rocks.forEach((r, i) => { const inner = i < 3, a = (inner ? 1 : -1) * t * 2.4 + i * TAU / 3, R = inner ? 1.8 : 2.6; r.position.set(h.x + Math.sin(a) * R, 1, h.z + Math.cos(a) * R); r.rotation.set(t * 3, t * 2, 0); }); }); },
    hit(e) { X.shock(e.x, e.z, 0.8, { c: 0xffa060, e: HOT, I: 1, life: 0.25, w: 0.12, dist: false }); }
  };

  /* 水星雙子:水星速度線撕開閃現通道,原地兩個星影分身並現並爆冰晶 */
  A.aMercGemini = {
    cast(G) { const s = st('aMercGemini'), h = X.hero(); s.sx = h.x; s.sz = h.z;
      X.later(0.04, () => { const p = X.hero(); X.trail((t) => (t < 0.1 ? V3(s.sx + (p.x - s.sx) * t / 0.1, 1, s.sz + (p.z - s.sz) * t / 0.1) : null), { w: 0.2, c: 0xb0c0e0, core: 0xffffff, I: 1.8, dur: 0.2, life: 0.4, cw: 8, n: 14 }); });
      [-0.5, 0.5].forEach(o => constel([V3(s.sx + o, 1.8, s.sz), V3(s.sx + o, 1.1, s.sz), V3(s.sx + o - 0.35, 0.5, s.sz), V3(s.sx + o, 1.1, s.sz), V3(s.sx + o + 0.35, 0.5, s.sz)], { c: STAR, life: 2.8, d: 0.05 })); },
    shock(x, z) { X.spikes(X.circlePts(x, z, 0.6, 8, 0.2).map(p => Object.assign(p, { d: 0 })), { mat: X.solid({ c: 0x8ac0e0, e: 0xf0faff, metal: 0.3, rimK: 2.2, I: 1.2, a: 0.85 }), h: 1.1, r: 0.11, sides: 4, life: 0.9, dust: 0xe0f8ff }); }
  };

  /* 冥王天蠍:三道蠍尾形深紫死光,毒印分三層 */
  A.aPlutoScorp = {
    bullet(b) { const f = X.ofB(b, 1); X.trail(() => f(), { w: 0.09, c: 0x6a20b0, core: 0xf0d8ff, I: 1.8, dur: 0.3, life: 0.6, cw: 9, n: 12, wk: (t) => 1 + Math.sin(t * 30) * 0.4 }); },
    hit(e) { const s = st('aPlutoScorp'); s[e.id || 0] = (s[e.id || 0] || 0) + 1; X.mark(e, '♏', { c: VIO, e: 0xf0e0ff, life: 3, s: 0.38 }); X.ring(e.x, X.eh(e), e.z, { n: 8, speed: 2.4, c: 0xd0ff90, c1: 0x5a2090, I: 1.4, size: 0.06, shape: 'bubble', life: 0.4 }); }
  };

  /* 太陽王座:行星環朝拜日輪,太陽王座短降(實體金座 + 日輪),全場傷害在敵腳下發亮 */
  A.aSunThrone = {
    cast() { const h = X.hero(), g = new THREE.Group(), m = X.solid({ c: 0xd0a040, e: 0xffe0a0, metal: 1, rimK: 1.5, I: 1.3 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1, 0.25, 0.8), m), back = new THREE.Mesh(new THREE.BoxGeometry(1, 1.3, 0.15), m); back.position.set(0, 0.7, -0.35); g.add(seat, back);
      const sun = X.circleMat({ c: 0xc04000, e: 0xfff0b0, I: 1, n: 12, k: 5, rings: 2, runes: '☉☉☉☉☉☉☉☉☉☉☉☉', spin: 1 }), sm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sun); sm.position.set(0, 1.5, -0.45); g.add(sm);
      X.put(g, 1.6, (k, t) => { g.position.set(h.x, 6 - 4.5 * X.ease.out(X.seg(t, 0, 0.3)) + 3 * X.seg(t, 1.2, 1.6), h.z - 1.2); sm.scale.setScalar(2.2); sun.uniforms.uRev.value = X.seg(t, 0, 0.3); sun.uniforms.uOut.value = X.seg(t, 1.2, 1.6); });
      X.orbits(h.x, 2.5, h.z - 1.2, { n: 3, r: 2.4, c: 0xffb060, e: HOT, I: 1.2, life: 1.6, grow: 0.3, spark: 0.4, tilts: [0.2, 0.5, -0.3] }); },
    hit(e) { X.ground(e.x, e.z, 0.7, 0, { c: FIRE, e: 0xffc060, d: 0x120402, I: 1.2, life: 1.2, hold: 0.4 }); X.ringRise(e.x, e.z, 0.5, { n: 8, c: 0xffd080, c1: FIRE, I: 1.8, size: 0.06, shape: 'ember', up: 2, life: 0.5 }); },
    zone(z) { X.heat(z.x, z.z, 2.5, 2, z.life || 5, 0.5); }
  };

  /* 九星連珠:依實際行星形成黃道長軸(一排行星沿射線),每 0.5 秒亮起局部刻痕 */
  A.aNine = {
    /* 3.68.0:九星連珠的光柱固定在放招的地方(3.62.0),行星與光帶也固定在那條線上,方向用出手時的瞄準 */
    zone(z) { const h = X.hero(), st = ArcDirector.state ? ArcDirector.state('aNine') : {}, a = st.a != null ? st.a : (Math.atan2(z.x - h.x, z.z - h.z) || h.a), life = z.life || 3;
      const cols = [[0xd0a040, 0xffe0a0], [0xc8ccd8, 0xffffff], [0x8a90a0, 0xe8f0ff], [0xe0a0c0, 0xfff0f8], [0xb04020, 0xff9060], [0xc09a70, 0xffd8a0], [0xc0b080, 0xfff0c0], [0x60c0d0, 0xe0ffff], [0x2a50c0, 0xc8e0ff]];
      cols.forEach(([c, e], i) => { const p = planet(0.14 + (i === 5 ? 0.12 : 0.04), c, e); X.put(p, life, (k, t) => { const q = X.at(h.x, h.z, a, 1 + i * 0.75); p.position.set(q.x, 2.2 + Math.sin(t * 3 + i) * 0.1, q.z); p.scale.setScalar(X.ease.back(X.seg(t, i * 0.03, 0.2 + i * 0.03)) * (1 - X.seg(t, life - 0.25, life))); }); });
      const L = 8, mat = X.ribbonMat({ c: 0xa080ff, core: 0xffffff, I: 1.4, flow: 8, ns: 5, cw: 10, fill: 1 }), beam = X.strip(2, mat);
      X.put(beam, life, (k, t) => { const hh = h, p0 = X.at(hh.x, hh.z, a, 0.6), p1 = X.at(hh.x, hh.z, a, L), sx = Math.cos(a) * 0.12, sz = -Math.sin(a) * 0.12; beam.set([[p1.x + sx, 0.9, p1.z + sz, p1.x - sx, 0.9, p1.z - sz], [p0.x + sx, 0.9, p0.z + sz, p0.x - sx, 0.9, p0.z - sz]]); mat.uniforms.uA.value = (0.7 + 0.3 * Math.sin(t * 12.6)) * (1 - X.seg(t, life - 0.25, life)); }); },
    hit(e) { X.ring(e.x, X.eh(e), e.z, { n: 6, speed: 2, c: 0xffffff, c1: 0xa080ff, I: 1.6, size: 0.06, shape: 'star', life: 0.3 }); }
  };

  const K = { aRealmFire: 0.55, aRealmWater: 0.55, aRealmAir: 0.55, aRealmEarth: 0.55, aSunThrone: 0.55, aNova: 0.55, aNine: 0.6, aGreatConj: 0.6 };
  Object.keys(K).forEach(id => { if (A[id]) A[id].k = K[id]; });
});
