/* ============================================
   秘儀地城 · 典藏加強:煉金其餘 37 招(04uC)
   共同語彙:玻璃器皿(燒瓶、坩堝、蒸餾管)、液態金屬(汞、鉛、金、銀、銅)、鍊金符號 🜍☿♄♃♂♀☽☉、四階色(黑白黃紅)。
   每一招主角不同:硫瓶、汞珠、鹽晶殼、鉛球、錫箔、鐵屑、銅紋、月銀棱晶、金光尺、坩堝環、王水池…
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, A = X.aug, TAU = Math.PI * 2, V = ArcVfx;
  const st = (k) => D.state('aug:' + k);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const GOLD = 0xffc040, HOT = 0xfff0d0, FIRE = 0xff5010, ACID = 0x90ff40, POISON = 0x60c040, SILVER = 0xd8e0f0, HG = 0xc8d0e0, RED = 0xff2a30, WHITE = 0xf8f8ff;
  const sigilRing = (x, z, r, sym, c, e, o) => X.circle(x, z, r, Object.assign({ c, e, I: 0.95, n: 7, k: 3, runes: (sym + ' ').repeat(8) + '☿♄♃♂♀☽☉', spin: 0.5, life: 1.1, open: 0.15, close: 0.35, rings: 2 }, o || {}));
  const metal = (c, e, o) => X.solid(Object.assign({ c, e, h: 0xffffff, metal: 1, rimK: 1.6, I: 1.3 }, o || {}));
  const glass = (c) => X.solid({ c: c || 0x9ab0c0, e: 0xe8f8ff, h: 0xffffff, metal: 0.2, rimK: 2.6, I: 1.2, a: 0.55 });
  /* 燒瓶(玻璃球 + 瓶頸 + 液面) */
  const flask = (liq, o) => { o = o || {}; const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), glass()); g.add(b); const n = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.22, 10, 1, true), glass()); n.position.y = 0.27; g.add(n); const l = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10, 0, TAU, Math.PI * 0.45, Math.PI * 0.55), X.energy({ c: liq, e: o.e || HOT, I: 1.1, rim: 0.8, core: 1, flow: 3 })); g.add(l); return g; };
  const shards = (x, y, z, n, o) => X.burst(x, y, z, Object.assign({ n, speed: 4, c: 0xe8f8ff, c1: 0x6a8aa0, I: 1.2, size: 0.07, shape: 'shard', life: 0.6, grav: -10, drag: 0.5 }, o || {}));
  const drops = (x, y, z, n, o) => X.burst(x, y, z, Object.assign({ n, speed: 3, c: HG, c1: 0x5a6070, I: 1.2, size: 0.08, shape: 'bubble', life: 0.5, grav: -9 }, o || {}));
  /* 被拋出去的燒瓶:從手上拋到 (x,z),dur 秒;到了就碎 */
  const throwFlask = (x, z, liq, dur, onHit) => { const h = X.hero(), fl = flask(liq), A0 = V3(h.x, 1.4, h.z), B0 = V3(x, 0.3, z);
    X.put(fl, dur, (k) => { fl.position.copy(A0).lerp(B0, k); fl.position.y += Math.sin(k * Math.PI) * 1.6; fl.rotation.set(k * 9, 0, k * 6); });
    X.later(dur, () => { shards(x, 0.4, z, 12); if (onHit) onHit(); }); };

  /* 🜍 硫磺:玻璃硫瓶與燃燒礦粒聚成投射火彈,破瓶炸黃焰 */
  A.sulfur = { cast(G, ctx) { const f = X.front(G, ctx, 3.2), es = X.nearest(f.x, f.z, 1, 3), c = es[0] ? { x: es[0].x, z: es[0].z } : f; throwFlask(c.x, c.z, 0xffc020, 0.01); },
    shock(x, z) { X.burst(x, 0.6, z, { n: 22, speed: 5, c: 0xfff080, c1: 0xffa010, I: 1.8, size: 0.07, shape: 'ember', life: 0.5, drag: 1.4 }); X.stamp('🜍', x, z, 1, { c: 0xa06000, e: HOT, life: 0.6 }); },
    zone(z) { X.ground(z.x, z.z, z.r || 1.6, 0, { c: 0xffa010, e: 0xfff080, d: 0x100800, I: 1, life: z.life || 2, hold: 0.7 }); X.heat(z.x, z.z, 1.2, 1.6, z.life || 2, 0.6); } };

  /* ☿ 阿佐特:銀汞由同一坩堝裂三顆液滴(實體鏡面汞珠),各自短重尾追向目標,穿透時伸長再縮回 */
  A.azoth = { bullet(b) { const f = X.ofB(b, 1), d = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), metal(0xc0c8d8, 0xffffff, { rimK: 2 }));
      X.put(d, 1.6, (k, t) => { const p = f(); if (!p) { d.visible = false; return; } d.position.copy(p); const a = Math.atan2(b.vx || 0, b.vz || -1); d.rotation.y = a; const s = 1 + 0.3 * Math.abs(Math.sin(t * 20)); d.scale.set(1 / Math.sqrt(s), 1 / Math.sqrt(s), s); });
      X.trail(() => f(), { w: 0.1, c: 0x8a90a8, core: 0xffffff, I: 1.4, dur: 0.12, life: 1.6, cw: 8, n: 10 }); },
    end(b) { drops(b.x, 0.9, b.z, 8); } };

  /* 鹽:半透明六角鹽晶護殼包身(六角柱殼),二格鹽圈有晶析紋 */
  A.salt = { zone(z) { const life = z.life || 3, sh = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.9, 6, 1, true), X.solid({ c: 0xd8e0e8, e: 0xffffff, metal: 0.2, rimK: 2.4, I: 1.1, a: 0.35, side: THREE.DoubleSide }));
      X.put(sh, life, (k, t) => { const h = X.hero(); sh.position.set(h.x, 0.95, h.z); sh.rotation.y = t * 0.3; sh.scale.set(1, X.ease.back(X.seg(t, 0, 0.25)) * (1 - X.seg(t, life - 0.3, life)), 1); });
      X.ground(z.x, z.z, z.r || 2, 1, { c: 0xc0d0e0, e: 0xffffff, d: 0x0a0a10, I: 0.8, life, hold: 0.85 });
      X.spikes(X.circlePts(z.x, z.z, (z.r || 2) * 0.95, 12, 0.1), { mat: X.solid({ c: 0xe0e8f0, e: 0xffffff, metal: 0.3, rimK: 2, I: 1.1, a: 0.85 }), h: 0.35, r: 0.08, sides: 6, life, step: 0.015, dust: 0xffffff }); } };

  /* ♄ 鉛:慢重大鉛球(暗灰鏡面 + 重影),碰撞時沉塵 */
  A.lead = { bullet(b) { const f = X.ofB(b, 0.8), ball = new THREE.Mesh(new THREE.SphereGeometry(Math.max(0.35, (b.r || 0.6) * 0.75), 20, 14), metal(0x6a6e7a, 0xc0c8e0, { metal: 0.45, vein: 0.3 }));
      X.put(ball, 2.5, (k, t) => { const p = f(); if (!p) { ball.visible = false; return; } ball.position.copy(p); ball.rotation.x -= 0.15; });
      X.trail(() => f(), { w: 0.4, c: 0x3a3a48, core: 0xa0a8c0, I: 0.7, dur: 0.25, life: 2.5, cw: 4, fill: 0.5, n: 14 }); },
    hit(e) { X.burst(e.x, 0.3, e.z, { n: 10, speed: 2, el: 0.4, c: 0x8a8890, c1: 0x2a2a30, I: 0.6, size: 0.3, size1: 0.7, shape: 'smoke', life: 0.7, drag: 1.4 }); X.mark(e, '♄', { c: 0x8890a8, e: 0xffffff, life: 3, s: 0.38 }); } };

  /* ♃ 錫:薄層銀亮錫箔(多片薄板)折疊成護盾 */
  A.tin = { cast() { const g = new THREE.Group(), m = metal(0x6a707c, 0xd8e4f0, { side: THREE.DoubleSide, a: 0.75, rimK: 2.2, I: 1.1 }), sheets = [];
      for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.6, 10, 1, true, 0, 0.7), m); g.add(s); sheets.push(s); }
      X.put(g, 1.8, (k, t) => { const h = X.hero(); sheets.forEach((s, i) => { const a = i / 8 * TAU + t * 0.8, fold = X.ease.back(X.seg(t, 0.05 * i, 0.3 + 0.05 * i)); s.position.set(h.x + Math.sin(a) * 0.95 * fold, 1, h.z + Math.cos(a) * 0.95 * fold); s.rotation.set(0, a, (1 - fold) * 1.5); s.scale.setScalar(fold * (1 - X.seg(t, 1.5, 1.8))); }); });
      const h = X.hero(); X.sigil('♃', h.x, 2.4, h.z, { c: 0x8090a0, e: 0xffffff, s: 0.9, life: 0.7 }); } };

  /* ♂ 鐵:鐵磁屑從手中鐵片剝成七條霰彈,命中時彎折金屑 */
  A.iron = { bullet(b) { const f = X.ofB(b, 1); X.trail(() => f(), { w: 0.05, c: 0x8a6050, core: 0xffd0a0, I: 1.6, dur: 0.1, life: 1, cw: 10, n: 8 }); X.put(new THREE.Group(), 0.8, () => { const p = f(); if (p && Math.random() < 0.7 * X.q()) X.p({ x: p.x, y: p.y, z: p.z, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, vz: (Math.random() - 0.5) * 2, life: 0.3, c: 0xffb070, c1: 0x5a4030, I: 1.6, size: 0.04, shape: 'shard', drag: 2 }); }); },
    hit(e) { X.burst(e.x, X.eh(e), e.z, { n: 6, speed: 3, c: 0xffc080, c1: 0x6a4020, I: 1.6, size: 0.05, shape: 'shard', life: 0.35, grav: -8 }); } };

  /* ♀ 銅:紅銅花紋化為回復脈絡(銅色條帶沿身體捲上),最近受魅惑的怪頭上玫瑰銅印 */
  A.copper = { cast(G) { const h = X.hero(); for (let i = 0; i < 3; i++) X.trail((t) => (t < 0.6 ? V3(h.x + Math.sin(i * 2.1 + t * 9) * 0.55, 0.1 + t * 3, h.z + Math.cos(i * 2.1 + t * 9) * 0.55) : null), { w: 0.06, c: 0xc06030, core: 0xffd0b0, I: 1.6, dur: 0.4, life: 0.9, cw: 8, n: 16 });
      const e = X.nearest(h.x, h.z, 1)[0]; if (e) X.mark(e, '♀', { c: 0xd07040, e: 0xffd0c0, life: 2, s: 0.45 }); } };

  /* ☽ 銀:透明月銀棱晶凝在鎖定處,銀鈴裂開後冰晶殼附著凍結的怪 */
  A.silver = { shock(x, z) { X.spikes(X.circlePts(x, z, 0.5, 7, 0.2).concat([{ x, z, s: 1.6, h: 1.4 }]).map(p => Object.assign(p, { d: 0 })), { mat: X.solid({ c: 0xc8d4e8, e: 0xffffff, metal: 0.6, rimK: 2.4, I: 1.25, a: 0.8 }), h: 1, r: 0.12, sides: 6, life: 1.4, dust: 0xffffff }); X.sigil('☽', x, 2, z, { c: 0x8090c0, e: 0xffffff, s: 0.9, life: 0.6 }); },
    hit(e) { X.mark(e, '❄', { c: 0xc8d8ff, e: 0xffffff, life: 1.5, s: 0.4 }); } };

  /* ☉ 金:金色金屬光束有刻度尺紋與日輪線芯,穿透處金箔翻開 */
  A.gold = { bullet(b) { const f = X.ofB(b, 1); X.trail(() => f(), { w: 0.14, c: 0xd08a10, core: 0xfff8d0, I: 1.8, dur: 0.35, life: 0.8, cw: 9, fill: 0.9, ns: 14, flow: 0, n: 16 }); X.orb(f, { r: 0.12, c: GOLD, e: 0xffffff, I: 1.4, trail: false, life: 0.8 }); },
    hit(e) { X.burst(e.x, X.eh(e), e.z, { n: 10, speed: 2.5, c: 0xffe080, c1: 0xa06010, I: 1.5, size: 0.09, size1: 0.06, shape: 'feather', life: 0.6, grav: -3, turb: 0.6 }); } };

  /* 煅燒:紅熱坩堝環在腳下燃燒(實體鐵環燒紅),第二拍灰環擴開 */
  A.calcine = { cast() { const h = X.hero(), ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.12, 8, 40), metal(0x5a2a1a, 0xff6020, { vein: 1.2, ns: 4 }));
      ring.rotation.x = Math.PI / 2; X.put(ring, 0.9, (k, t) => { ring.position.set(h.x, 0.12, h.z); ring.scale.setScalar(X.ease.back(X.seg(t, 0, 0.15)) * (1 - X.seg(t, 0.7, 0.9))); });
      X.ground(h.x, h.z, 2.4, 0, { c: FIRE, e: 0xffc060, d: 0x120402, I: 0.5, life: 1, hold: 0.4 });
      X.later(0.47, () => { X.shock(h.x, h.z, 3.4, { c: 0x8a8070, e: 0xe0d8c8, I: 0.8, life: 0.4, w: 0.07, dist: true }); X.ring(h.x, 0.4, h.z, { n: 24, speed: 5, c: 0xc8c0b0, c1: 0x3a3430, I: 0.6, size: 0.3, size1: 0.7, shape: 'smoke', life: 0.7 }); }); } };

  /* 溶解:瓶中酸液落地形成有液面張力的王水池,只有受傷時氣泡破 */
  A.dissolve = { zone(z) { const life = z.life || 3; throwFlask(z.x, z.z, 0x80ff40, 0.01); X.ground(z.x, z.z, z.r || 1.9, 3, { c: 0x6ad020, e: 0xe0ff90, d: 0x020600, I: 1, life, hold: 0.85 }); sigilRing(z.x, z.z, (z.r || 1.9) * 1.05, '🜄', 0x3a7a10, 0xe0ffa0, { life }); },
    tick(z) { X.ringRise(z.x, z.z, (z.r || 1.9) * 0.7, { n: 8, fill: 1, c: 0xe0ff90, c1: 0x3a8a10, I: 1.4, size: 0.1, shape: 'bubble', up: 0.6, life: 0.5 }); } };

  /* 腐化:密封黑瓶逸出腐霧凝為彈芯(黑色彈 + 煙尾),命中放出煙絲與三層毒印 */
  A.putrefy = { bullet(b) { const f = X.ofB(b, 1); X.orb(f, { r: 0.16, c: 0x1a1a10, e: 0x90c040, I: 1, trail: false, life: 1.6 }); X.put(new THREE.Group(), 1.6, () => { const p = f(); if (p && Math.random() < 0.8 * X.q()) X.p({ x: p.x, y: p.y, z: p.z, vx: 0, vy: 0.4, vz: 0, life: 0.6, c: 0x4a5a30, c1: 0x101008, I: 0.6, size: 0.15, size1: 0.45, shape: 'smoke', turb: 0.4 }); }); },
    hit(e) { for (let i = 0; i < 3; i++) X.later(i * 0.1, () => X.mark(e, '☠', { c: POISON, e: 0xe0ffc0, life: 3 - i * 0.1, s: 0.3 + i * 0.05 })); } };

  /* 分離:離心分離器樣環(兩層反轉金屬環)先環住層數最多的怪,再發射不同狀態細滴 */
  A.separate = { cast() { const h = X.hero(), e = X.nearest(h.x, h.z, 1, 3)[0] || h;
      [0, 1].forEach(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.6 + i * 0.2, 0.04, 6, 28), metal(0xa0a8b8, 0xffffff)); X.put(r, 0.6, (k, t) => { r.position.set(e.x, 0.9, e.z); r.rotation.set(Math.PI / 2 + (i ? 0.4 : -0.4), 0, (i ? -1 : 1) * t * 14); r.scale.setScalar(1 - X.seg(k, 0.7, 1)); }); });
      X.later(0.1, () => [FIRE, ACID, 0x6ab0ff, 0xc080ff].forEach((c, i) => X.ring(e.x, 0.9, e.z, { n: 4, speed: 5, c, c1: c, I: 1.8, size: 0.06, shape: 'bubble', life: 0.4 }))); } };

  /* 蒸餾:蒸餾玻璃管(彎管)往上冒蒸汽,冷凝水滴回身 */
  A.distill = { cast() { const h = X.hero(), g = new THREE.Group(); const tube = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 20, Math.PI), glass()); tube.rotation.z = Math.PI / 2; g.add(tube); const fl = flask(0x6ab0ff); fl.position.set(0, -0.5, 0); g.add(fl);
      X.put(g, 1, (k, t) => { g.position.set(h.x + 0.4, 1.9, h.z); g.scale.setScalar(X.ease.back(X.seg(t, 0, 0.2)) * (1 - X.seg(t, 0.8, 1))); });
      X.burst(h.x, 0.6, h.z, { n: 16, speed: 2, el: 1.2, c: 0xe8f0ff, c1: 0x8090a0, I: 0.6, size: 0.4, size1: 1, shape: 'smoke', life: 0.8, drag: 1.5 }); X.later(0.5, () => X.toHero(h.x, 2.3, h.z, { n: 4, jit: 0.5, c: 0x4ab0ff, e: 0xe0f8ff, I: 1.6 })); } };

  /* 昇華:角色化為離散昇華煙粒,終點重新凝成人形;起點爆散符塵 */
  A.sublime = { cast() { const s = st('sublime'), h = X.hero(); s.sx = h.x; s.sz = h.z; X.burst(h.x, 1, h.z, { n: 24, speed: 2, c: 0xe0d8ff, c1: 0x6a5aa0, I: 1.2, size: 0.07, shape: 'rune', life: 0.6, drag: 1.4 });
      X.later(0.05, () => { const p = X.hero(); X.gather(p.x, 1, p.z, 1.2, { n: 24, c: 0xf0e8ff, c1: 0x8a70d0, I: 1.6, size: 0.05, shape: 'spark', life: 0.25 }); X.trail((t) => (t < 0.12 ? V3(s.sx + (p.x - s.sx) * t / 0.12, 1, s.sz + (p.z - s.sz) * t / 0.12) : null), { w: 0.3, c: 0x8a70d0, core: 0xf0e8ff, I: 1, dur: 0.2, life: 0.4, cw: 4, fill: 0.4, n: 12 }); }); } };

  /* 合一:兩種液滴(金、銀)沿匯聚線流向鎖定處,合滴瞬間亮相交雙環 */
  A.conjoin = { shock(x, z) { [GOLD, SILVER].forEach((c, i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 6, 28), metal(c, 0xffffff)); X.put(r, 0.5, (k) => { r.position.set(x + (i ? 0.25 : -0.25), 0.9, z); r.rotation.set(Math.PI / 2, i ? 0.5 : -0.5, 0); r.scale.setScalar(1 + k); }); });
      for (let i = 0; i < 6; i++) { const an = i / 6 * TAU, s = V3(x + Math.sin(an) * 4, 0.8, z + Math.cos(an) * 4); X.trail((t) => (t < 0.2 ? s.clone().lerp(V3(x, 0.9, z), t / 0.2) : null), { w: 0.05, c: i % 2 ? SILVER : GOLD, core: 0xffffff, I: 1.6, dur: 0.15, life: 0.35, cw: 9, n: 10 }); } } };

  /* 發酵:帶氣泡液體瓶蓋打開,區域氣泡依時間膨脹(實體大泡越脹越大),每半秒局部泡裂 */
  A.ferment = { zone(z) { const life = z.life || 3, bub = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), X.solid({ c: 0xc0a040, e: 0xfff0a0, metal: 0.1, rimK: 2.6, I: 1, a: 0.4 }));
      X.put(bub, life, (k, t) => { bub.position.set(z.x, 0.2, z.z); const s = 0.4 + 1.4 * k; bub.scale.set(s, s * 0.7, s); bub.material.uniforms.uDis.value = X.seg(t, life - 0.15, life); }); },
    tick(z) { X.burst(z.x, 0.5, z.z, { n: 10, speed: 2.5, c: 0xfff0a0, c1: 0xa08020, I: 1.4, size: 0.1, shape: 'bubble', life: 0.4, jit: 1.2 }); } };

  /* 凝固:液體小球落點冷凝成硬晶膠體,暈眩的怪附著凝結晶殼 */
  A.coagulate = { shock(x, z) { X.ground(x, z, 2, 2, { c: 0xa07040, e: 0xffe0a0, d: 0x0a0602, I: 0.8, life: 1.4, hold: 0.6 }); },
    hit(e) { const sh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), X.solid({ c: 0xc09050, e: 0xffe0a0, metal: 0.3, rimK: 2, I: 1.1, a: 0.5 })); X.put(sh, 1.2, (k, t) => { sh.position.set(e.x, X.eh(e) - 0.2, e.z); sh.scale.setScalar(X.ease.back(X.seg(t, 0, 0.15)) * (1 - X.seg(t, 1, 1.2))); }); } };

  /* 固定:鍊金釘及封印方框貼住怪足下(四根金屬釘 + 方框) */
  A.fixate = { cast() { const h = X.hero(); X.nearest(h.x, h.z, 8, 3).forEach(e => { const g = new THREE.Group(), m = metal(0x8a7050, GOLD); for (let i = 0; i < 4; i++) { const nail = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.5, 4), m); const a = i / 4 * TAU + Math.PI / 4; nail.position.set(Math.sin(a) * 0.45, 0.2, Math.cos(a) * 0.45); nail.rotation.x = Math.PI; g.add(nail); }
        X.put(g, 2, (k, t) => { g.position.set(e.x, 0.6 * (1 - X.ease.in(X.seg(t, 0, 0.12))), e.z); g.scale.setScalar(1 - X.seg(t, 1.8, 2)); });
        X.circle(e.x, e.z, 0.6, { c: 0x6a5010, e: HOT, I: 0.9, n: 4, k: 1, runes: '🜔🜔🜔🜔🜔🜔', spin: 0, life: 2, rings: 1 }); });
      X.aura({ c: 0x8a7050, e: 0xffe0a0, I: 0.35, life: 3, rise: 0.15, on: 1, oI: 0.9, shell: false }); } };

  /* 倍增:紅丹有硃砂結晶面(紅寶石八面體),命中或到底裂成四顆小丹 */
  A.multiply = { bullet(b) { const big = (b.r || 0.3) >= 0.3 && !st('multiply').split, f = X.ofB(b, 1), gem = new THREE.Mesh(new THREE.OctahedronGeometry(big ? 0.22 : 0.11, 0), X.solid({ c: 0xc01020, e: 0xff9080, metal: 0.4, rimK: 2.2, I: 1.3 }));
      X.put(gem, 1.6, (k, t) => { const p = f(); if (!p) { gem.visible = false; return; } gem.position.copy(p); gem.rotation.set(t * 5, t * 7, 0); });
      X.trail(() => f(), { w: big ? 0.12 : 0.06, c: RED, core: 0xffd0c0, I: 1.5, dur: 0.15, life: 1.6, cw: 8, n: 10 }); },
    end(b) { const s = st('multiply'); s.split = 1; X.later(0.5, () => { s.split = 0; }); shards(b.x, 0.9, b.z, 8, { c: 0xffc0c0, c1: RED }); } };

  /* 投射:紅色酊劑形成流體銳矛,0.35 秒後同點催化噴出火柱 */
  A.project = { bullet(b) { const f = X.ofB(b, 1); X.trail(() => f(), { w: 0.12, c: RED, core: 0xffe0d0, I: 1.7, dur: 0.3, life: 0.8, cw: 8, fill: 0.9, n: 14 }); },
    shock(x, z) { X.pillar(x, z, 0.6, 3.2, { c: FIRE, e: 0xffe0a0, I: 0.9, life: 0.5, rim: 1, core: 0.8, flow: 8, grow: 0.06, top: 0.5 }); X.ground(x, z, 1.2, 0, { c: FIRE, e: 0xffc060, d: 0x120402, I: 1, life: 1, hold: 0.4 }); } };

  /* 白鑞:錫盾覆身,鉛灰重錘(實體錘)0.45 秒蓄勢後落地,沉重金屬裂紋 */
  A.alPewter = { cast(G, ctx) { const f = X.front(G, ctx, 0), g = new THREE.Group(), m = metal(0x5a5a68, 0xc0c8e0, { vein: 0.4 });
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.5), m), shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8), metal(0x4a2a10, 0xffa060)); shaft.position.y = -0.75; g.add(head, shaft);
      X.put(g, 0.8, (k, t) => { const p = X.hero(); g.position.set(p.x, 1.3, p.z); g.rotation.set(0, f.a, 0, 'YXZ'); g.rotation.x = -1.6 + 2.8 * X.ease.in(X.seg(t, 0.3, 0.47)); g.scale.setScalar(1 - X.seg(k, 0.8, 1)); });
      X.aura({ c: 0xa0a8c0, e: 0xf0f8ff, I: 0.35, life: 1.2, rise: 0.1, on: 1, oI: 1, shell: true });
      X.later(0.47, () => { const p = X.hero(); X.ground(p.x, p.z, 2.4, 0, { c: 0x7a7a88, e: 0xe0e8ff, d: 0x08080a, I: 0.9, life: 1.4, hold: 0.5 }); X.burst(p.x, 0.2, p.z, { n: 14, speed: 3, el: 0.8, c: 0xa0a0b0, c1: 0x2a2a30, I: 0.7, size: 0.1, shape: 'shard', life: 0.6, grav: -10 }); X.shake(0.2); }); } };

  /* 鋼:錫鐵合金在噴口淬成鋼針束,十二發扇面,冷白短拖影 */
  A.alSteel = { bullet(b) { const f = X.ofB(b, 1), nd = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.03, 0.4, 5), metal(0xd0d8e8, 0xffffff));
      X.put(nd, 1.2, (k, t) => { const p = f(); if (!p) { nd.visible = false; return; } nd.position.copy(p); nd.rotation.set(Math.PI / 2, 0, 0); nd.rotation.order = 'YXZ'; nd.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); nd.rotation.x = Math.PI / 2; });
      X.trail(() => f(), { w: 0.03, c: 0xa0b0d0, core: 0xffffff, I: 1.6, dur: 0.07, life: 1.2, cw: 12, n: 6 }); } };

  /* 青銅:玩家覆鑄造青銅戰甲,兩枚青銅齒輪(實體齒輪)沿反向軌道滾轉 */
  const gearGeo = (() => { let g = null; return () => { if (g) return g; const sh = new THREE.Shape(), n = 12; for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU, r = i % 2 ? 0.34 : 0.42; if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); } const hole = new THREE.Path(); hole.absarc(0, 0, 0.12, 0, TAU, true); sh.holes.push(hole); g = new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }); g.userData.shared = true; return g; }; })();
  A.alBronze = { cast() { const g = new THREE.Group(), m = metal(0xa07030, 0xffd090), gears = [0, 1].map(() => { const x = new THREE.Mesh(gearGeo(), m); g.add(x); return x; });
      X.put(g, 5, (k, t) => { const h = X.hero(); gears.forEach((x, i) => { const a = (i ? -1 : 1) * t * 2.2 + i * Math.PI; x.position.set(h.x + Math.sin(a) * 1.9, 0.6, h.z + Math.cos(a) * 1.9); x.rotation.set(0, a + Math.PI / 2, (i ? 1 : -1) * t * 8); x.scale.setScalar(1.3 * X.ease.back(X.seg(t, 0, 0.3)) * (1 - X.seg(t, 4.7, 5))); }); });
      X.aura({ c: 0xa07030, e: 0xffd090, I: 0.4, life: 5, rise: 0.2, on: 0, orbit: false, shape: 'spark' }); },
    hit(e) { X.burst(e.x, X.eh(e), e.z, { n: 8, speed: 3, c: 0xffd080, c1: 0x8a5a20, I: 1.6, size: 0.05, shape: 'spark', stretch: 1.4, life: 0.3 }); } };

  /* 汞齊:赤銅液滴混入汞流成鏡面汞齊,按六次跳點轉弧;每次少量治癒回玩家 */
  A.alAmalgam = { zap(x1, y1, z1, x2, y2, z2) { const A0 = V3(x1, Math.max(0.8, y1), z1), B0 = V3(x2, Math.max(0.8, y2), z2), d = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 10), metal(0xc89080, 0xffffff));
      X.put(d, 0.2, (k) => { d.position.copy(A0).lerp(B0, k); d.position.y += Math.sin(k * Math.PI) * 0.6; });
      X.trail((t) => (t < 0.2 ? (() => { const p = A0.clone().lerp(B0, t / 0.2); p.y += Math.sin(t / 0.2 * Math.PI) * 0.6; return p; })() : null), { w: 0.07, c: 0xc08070, core: 0xffffff, I: 1.5, dur: 0.15, life: 0.35, cw: 8, n: 10 });
      X.later(0.2, () => { drops(x2, B0.y, z2, 6); X.toHero(x2, B0.y, z2, { n: 1, jit: 0.2, c: 0x40c060, e: 0xe0ffe8, I: 1.4 }); }); } };

  /* 月銀:銀汞月華由月牙雙弧散向三格,真實敵結銀霜冰殼 */
  A.alLunar = { cast() { const h = X.hero(); [0, 1].forEach(i => X.sweep((t) => { if (t > 0.25) return null; const r = 0.4 + t * 12, a0 = (i ? Math.PI : 0) + t * 3; return [V3(h.x + Math.sin(a0) * r, 0.9, h.z + Math.cos(a0) * r), V3(h.x + Math.sin(a0 + 1.4) * r, 0.9, h.z + Math.cos(a0 + 1.4) * r)]; }, { c: 0xa8b8e0, core: 0xffffff, I: 1.4, dur: 0.12, life: 0.4, cw: 5, fill: 0.4 }));
      X.ground(h.x, h.z, 3, 1, { c: 0xa8c0e0, e: 0xffffff, d: 0x0a1018, I: 0.9, life: 2, hold: 0.6 }); },
    hit(e) { const sh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), X.solid({ c: 0xc8d8f0, e: 0xffffff, metal: 0.5, rimK: 2.4, I: 1.1, a: 0.5 })); X.put(sh, 2, (k, t) => { sh.position.set(e.x, X.eh(e) - 0.2, e.z); sh.scale.setScalar(X.ease.back(X.seg(t, 0, 0.15)) * (1 - X.seg(t, 1.8, 2))); }); X.later(2, () => shards(e.x, X.eh(e), e.z, 8)); } };

  /* 琥珀金:琥珀金和冷銀兩束細長旋光各沿相反方向完成掃轉 */
  /* 3.68.0:兩道光帶照真的傷害判定轉(arcSpinBeam:從瞄準方向起,金順時針、銀逆時針,4 秒一圈、長 10 格),
     原本各轉各的、長度只有一半,跟打到的位置對不上。一次施放會進來兩個區域(金、銀各一個) */
  let elN = 0, elT0 = -9, elA = 0;
  const gT = () => (V.G && V.G.time) || 0;
  A.alElectrum = { cast(G, ctx) { elN = 0; elT0 = gT(); elA = X.aim(G, ctx); },
    zone(z) { const life = z.life || 4, i = (elN++) % 2, fresh = gT() - elT0 < 0.6, a0 = fresh ? elA : X.hero().a, t0 = fresh ? elT0 : gT(); [i].forEach(i => { const mat = X.ribbonMat({ c: i ? 0x8aa0c8 : 0xd09a20, core: 0xffffff, I: 1.5, flow: 8, ns: 6, cw: 10, fill: 1 }), beam = X.strip(2, mat);
      X.put(beam, life, (k, t) => { const h = X.hero(), a = a0 + (i ? 1 : -1) * TAU * Math.min(1, (gT() - t0) / 4), p0 = X.at(h.x, h.z, a, 0.6), p1 = X.at(h.x, h.z, a, 10), sx = Math.cos(a) * 0.1, sz = -Math.sin(a) * 0.1; beam.set([[p1.x + sx, 0.9, p1.z + sz, p1.x - sx, 0.9, p1.z - sz], [p0.x + sx, 0.9, p0.z + sz, p0.x - sx, 0.9, p0.z - sz]]); mat.uniforms.uA.value = Math.min(1, t / 0.15) * (1 - X.seg(t, life - 0.25, life)); }); }); },
    hit(e) { X.ring(e.x, X.eh(e), e.z, { n: 6, speed: 2.4, c: 0xfff0c0, c1: GOLD, I: 1.6, size: 0.05, shape: 'spark', life: 0.3 }); } };

  /* 黑化(二):黑化腐土以裂泥坑埋設,踩中後湧出低毒沼 */
  A.alNigredo2 = { zone(z) { const s = st('alNigredo2');
      if (!s.armed) { s.armed = 1; X.ground(z.x, z.z, z.r || 1.4, 4, { c: 0x2a2a18, e: 0x90c040, d: 0x000000, I: 0.6, life: Math.min(8, z.life || 8), hold: 0.9 }); X.stamp('🜞', z.x, z.z, 0.8, { c: 0x2a3a10, e: 0xc0ff80, life: Math.min(8, z.life || 8), grow: 0.02, I: 0.8 }); return; }
      s.armed = 0; X.ground(z.x, z.z, z.r || 3, 3, { c: 0x3a5a20, e: 0xc0ff80, d: 0x000200, I: 0.9, life: z.life || 4, hold: 0.85 }); },
    shock(x, z) { X.burst(x, 0.4, z, { n: 14, speed: 3, el: 0.9, c: 0x3a3a20, c1: 0x0a0a04, I: 0.6, size: 0.12, shape: 'bubble', life: 0.6, grav: -8 }); },
    tick(z) { X.ringRise(z.x, z.z, (z.r || 3) * 0.7, { n: 6, fill: 1, c: 0xc0ff80, c1: 0x1a3a08, I: 1.3, size: 0.1, shape: 'bubble', up: 0.5, life: 0.5 }); } };

  /* 白化(二):白化聖杯與白羽向外洗開四格 */
  A.alAlbedo2 = { cast() { const h = X.hero(), cup = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.1, 0.35, 16, 1, true), metal(0xe8e8f0, 0xffffff, { side: THREE.DoubleSide }));
      X.put(cup, 0.9, (k, t) => { cup.position.set(h.x, 2.3, h.z); cup.rotation.z = 1.2 * X.ease.out(X.seg(t, 0, 0.25)); cup.scale.setScalar(1 - X.seg(k, 0.75, 1)); });
      X.ring(h.x, 1, h.z, { n: 24, speed: 6, c: WHITE, c1: 0xb0b8d0, I: 1.4, size: 0.14, size1: 0.07, shape: 'feather', life: 0.6, drag: 1.4, turb: 0.4 }); X.toHero(h.x, 2.3, h.z, { n: 6, jit: 0.6, c: 0x40c060, e: 0xe0ffe8, I: 1.6 }); } };

  /* 黃化(二):黃金比例螺旋線引向鎖定中心,中心金晶短層裂爆 */
  A.alCitrin2 = { cast(G, ctx) { const f = X.front(G, ctx, 3.4); for (let i = 0; i < 2; i++) X.trail((t) => { if (t > 0.22) return null; const k = t / 0.22, a = i * Math.PI + k * 8, r = 5 * Math.pow(0.618, k * 4); return V3(f.x + Math.sin(a) * r, 0.5, f.z + Math.cos(a) * r); }, { w: 0.06, c: GOLD, core: HOT, I: 1.6, dur: 0.3, life: 0.5, cw: 8, n: 18 }); st('alCitrin2').f = f; },
    shock(x, z) { X.spikes(X.circlePts(x, z, 0.4, 6, 0.3).concat([{ x, z, s: 1.6, h: 1.2 }]).map(p => Object.assign(p, { d: 0 })), { mat: X.solid({ c: 0xd0a030, e: 0xfff0a0, metal: 0.6, rimK: 2, I: 1.2, a: 0.9 }), h: 0.9, r: 0.13, sides: 6, life: 0.8, dust: 0xfff0b0 }); shards(x, 0.6, z, 14, { c: 0xfff0a0, c1: GOLD }); } };

  /* 紅化(二):六顆硃砂晶丹從紅化環飛出各自追蹤,命中回血光 */
  A.alRubedo2 = { cast() { const h = X.hero(); sigilRing(h.x, h.z, 1.3, '🜂', 0x8a1010, 0xffc0a0, { life: 0.9 }); },
    bullet(b) { A.multiply.bullet(b); }, hit(e) { X.toHero(e.x, X.eh(e), e.z, { n: 1, jit: 0.2, c: 0xff6060, e: 0xffe0d0, I: 1.5 }); } };

  /* 賢者之石:外方內圓的寶石由黑白黃紅四階匯成紅金寶石,首拍回生命護盾,全場金色新星 */
  A.alStone = { cast() { const h = X.hero(), g = new THREE.Group(); const cube = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), X.solid({ c: 0x1a1a1a, e: GOLD, metal: 0.8, rimK: 1.6, I: 1.2, a: 0.6 })); const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), X.solid({ c: 0xc01020, e: 0xffd080, metal: 0.5, rimK: 2.2, I: 1.4 })); g.add(cube, gem);
      X.put(g, 1.6, (k, t) => { g.position.set(h.x, 2.4, h.z); g.rotation.set(t * 1.3, t * 2, 0); const ph = X.seg(t, 0, 0.6); cube.material.uniforms.uC.value.setHex([0x1a1a1a, 0xe8e8f0, 0xd0a030, 0xc01020][Math.min(3, Math.floor(ph * 4))]); cube.scale.setScalar(1 - X.seg(t, 0.6, 0.9)); gem.scale.setScalar(0.6 + 0.6 * X.ease.back(X.seg(t, 0.5, 0.8))); g.scale.setScalar(1 - X.seg(t, 1.3, 1.6)); });
      X.aura({ c: 0xff4030, e: 0xffe0b0, I: 0.4, life: 1.6, rise: 0.3, on: 1, oI: 1 }); },
    shock(x, z) { X.circle(x, z, 6, { c: 0x6a4010, e: HOT, I: 0.9, n: 4, k: 1, runes: '🜍☿🜔☉🜍☿🜔☉', spin: 0.4, life: 1.2, rings: 2 }); },
    hit(e) { X.ring(e.x, X.eh(e), e.z, { n: 6, speed: 2, c: HOT, c1: GOLD, I: 1.6, size: 0.06, shape: 'star', life: 0.4 }); } };

  /* 黑化(三):渡鴉剪影掠過遠景,地表黑化蝕紋逐級發展 */
  A.alNigredo3 = { zone(z) { const h = X.hero(), life = z.life || 5; X.ground(h.x, h.z, 7, 4, { c: 0x2a3a18, e: 0x90c040, d: 0x000000, I: 0.6, life, hold: 0.9, fadeIn: 1 });
      /* 0.86:建模層已有整隻渡鴉在天上盤旋,這對沒有身體的翅膀剪影就不畫了 */
      if (!X.creature) { const w = X.wings({ span: 2.6, c: 0x1a1a24, e: 0x6a8a40, I: 0.6, n: 9 }); X.put(w, 2, (k, t) => { w.position.set(h.x - 6 + 12 * k, 4, h.z - 4); w.rotation.set(-1.3, Math.PI / 2, 0, 'YXZ'); w.flap(Math.sin(t * 10) * 0.6, 0); }); } },
    hit(e) { X.mark(e, '☠', { c: POISON, e: 0xe0ffc0, life: 1, s: 0.32 }); } };

  /* 白化(三):白鴿翼片化成低亮白化聖光條,自上落到全場敵 */
  A.alAlbedo3 = { cast() { const h = X.hero(); X.toHero(h.x, 3, h.z, { n: 10, jit: 3, c: 0x40c060, e: 0xe0ffe8, I: 1.6 }); },
    hit(e) { X.pillar(e.x, e.z, 0.3, 4, { c: 0xd8e0ff, e: 0xffffff, I: 0.8, life: 0.45, rim: 1.4, core: 0.5, flow: -6, grow: 0.06 }); X.ring(e.x, 2.5, e.z, { n: 5, speed: 1.2, c: WHITE, c1: 0xb0b8d0, I: 1.4, size: 0.12, shape: 'feather', life: 0.7, vy: -0.6 }); } };

  /* 黃化(三):黃金日輪八枚可數光刃(實體金刃)按真實半徑伸縮交替 */
  A.alCitrin3 = { cast() { const g = new THREE.Group(), m = metal(0xd0a030, 0xfff0a0), blades = []; for (let i = 0; i < 8; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.9), m); g.add(b); blades.push(b); }
      X.put(g, 6, (k, t) => { const h = X.hero(); blades.forEach((b, i) => { const a = i / 8 * TAU + t * 2, r = 1.4 + ((i % 2) ? 1 : -1) * 0.6 * Math.sin(t * 4); b.position.set(h.x + Math.sin(a) * r, 0.9, h.z + Math.cos(a) * r); b.rotation.y = a; b.scale.setScalar(X.ease.back(X.seg(t, i * 0.03, 0.25 + i * 0.03)) * (1 - X.seg(t, 5.7, 6))); }); });
      X.orbits(0, 0.9, 0, { n: 1, r: 1.4, c: GOLD, e: HOT, I: 1.1, life: 6, grow: 0.3, spark: 0.2, tilts: [0], follow: () => X.hero() }); },
    shock(x, z) { X.ring(x, 0.9, z, { n: 10, speed: 4, c: HOT, c1: GOLD, I: 1.4, size: 0.05, shape: 'spark', life: 0.3, stretch: 1.4 }); } };

  /* 大功告成:全場敵被沉鉛薄殼裹住並被拉 → 1 秒後殼面裂出金箔、金光沿敵位置擴散 */
  A.alOpus = { cast() { st('alOpus').n = 0; const h = X.hero(); X.circle(h.x, h.z, 6, { c: 0x3a3a48, e: 0xffe0a0, I: 0.9, n: 7, k: 3, runes: '♄☿♃♂♀☽☉♄☿♃', spin: 0.3, life: 1.6, rings: 2 }); },
    hit(e) { const s = st('alOpus'); if (!e._opus) { e._opus = 1; const sh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), metal(0x4a4a58, 0xa8b0c8, { a: 0.7 })); X.put(sh, 1.05, (k, t) => { sh.position.set(e.x, X.eh(e) - 0.2, e.z); sh.scale.setScalar(X.ease.back(X.seg(t, 0, 0.15))); }); X.later(1, () => { e._opus = 0; X.burst(e.x, X.eh(e), e.z, { n: 14, speed: 3, c: 0xffe080, c1: 0xa06010, I: 1.6, size: 0.1, size1: 0.07, shape: 'feather', life: 0.7, grav: -3, turb: 0.5 }); }); } } };

  /* 化學婚禮:日王金冠和月后銀冠化雙人光靈(金銀雙球 + 冠),沿 8 字軌道交錯 */
  A.alWedding = { zone(z) { const life = z.life || 6, g = new THREE.Group(), kings = [[GOLD, 0xd09a20], [SILVER, 0x8aa0c8]].map(([e, c]) => { const k = new THREE.Group(); const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), X.energy({ c, e, I: 1.3, rim: 1, core: 0.8, flow: 3 })); k.add(b); const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 8, 1, true), metal(c, e, { side: THREE.DoubleSide })); cr.position.y = 0.28; k.add(cr); g.add(k); return k; });
      X.put(g, life, (k, t) => { const h = X.hero(); kings.forEach((q, i) => { const a = t * 2 + i * Math.PI, x = Math.sin(a) * 2, zz = Math.sin(a * 2) * 1; q.position.set(h.x + x, 1.1, h.z + zz); }); });
      kings.forEach((q, i) => X.trail(() => q.position.clone(), { w: 0.08, c: i ? 0x8aa0c8 : 0xd09a20, core: 0xffffff, I: 1.3, dur: 0.4, life, cw: 7, n: 14 })); },
    bullet(b) { const f = X.ofB(b, 1); X.trail(() => f(), { w: 0.08, c: Math.random() < 0.5 ? FIRE : 0x8ac8ff, core: 0xffffff, I: 1.6, dur: 0.12, life: 1.2, cw: 8, n: 10 }); } };

  const K = { alStone: 0.55, alNigredo3: 0.55, alAlbedo3: 0.55, alCitrin3: 0.6, alOpus: 0.55, alWedding: 0.6 };
  Object.keys(K).forEach(id => { if (A[id]) A[id].k = K[id]; });
});
