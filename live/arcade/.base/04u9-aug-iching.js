/* ============================================
   秘儀地城 · 典藏加強:易經其餘 24 招(04u9)
   共同語彙:水墨(黑白雙色、墨滴、宣紙地紋)、卦象實爻/斷爻、玉色與金線。
   每招主角不同:掌影、土牆、火柱、水鞭、旋風、懸石、澤囊、雙魚、天門、巨山…
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, A = X.aug, TAU = Math.PI * 2, V = ArcVfx;
  const st = (k) => D.state('aug:' + k);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const INK = 0x101018, PAPER = 0xf0ead8, JADE = 0x50d0a0, GOLD = 0xffc860, FIRE = 0xff5a10, HOT = 0xfff0d0, WATER = 0x3a9aff, WIND = 0x80e0c0, POISON = 0x60d040, EARTH = 0xc09050;
  const bagua = (x, z, r, tri, o) => X.circle(x, z, r, Object.assign({ c: 0x2a6a50, e: 0xf0fff0, I: 0.9, n: 8, k: 3, runes: (tri || '☰☱☲☳☴☵☶☷') + '☰☱☲☳☴☵☶☷', spin: 0.5, life: 1.1, open: 0.15, close: 0.35, rings: 2 }, o || {}));
  /* 墨滴:深色固體小水珠濺開(不加亮,給畫面黑白層次) */
  const ink = (x, y, z, n, o) => X.burst(x, y, z, Object.assign({ n, speed: 3, c: 0x2a2a38, c1: 0x0a0a10, I: 0.5, size: 0.1, size1: 0.05, shape: 'bubble', life: 0.6, grav: -8, drag: 0.8 }, o || {}));
  /* 爻:三條橫光(實爻一條、斷爻兩截),浮在空中 */
  const yao = (x, y, z, lines, o) => {
    o = o || {}; const g = new THREE.Group(), m = X.energy({ c: o.c || JADE, e: o.e || HOT, I: 1.1, rim: 0.4, core: 1, flow: 2 });
    lines.forEach((ln, i) => { const segs = ln ? [[0, 0.9]] : [[-0.27, 0.36], [0.27, 0.36]]; segs.forEach(([cx, w]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, 0.07), m); b.position.set(cx, i * 0.2, 0); g.add(b); }); });
    const life = o.life || 0.9;
    X.put(g, life, (k, t) => { const f = o.follow ? o.follow() : null; g.position.set(f ? f.x : x, y + 0.3 * k, f ? f.z : z); const cam = V.G && V.G.camera; if (cam) g.quaternion.copy(cam.quaternion); g.scale.setScalar((o.s || 1) * X.ease.back(X.seg(t, 0, 0.18))); m.uniforms.uA.value = 1 - X.seg(k, 0.7, 1); });
  };
  /* 太極圖地紋(雙魚):用 circleMat 不夠,自己畫一張貼圖 */
  const taijiTex = () => X.tex('taiji', 256, 256, (g, W) => {
    g.clearRect(0, 0, W, W); const c = W / 2, r = W / 2 - 4;
    g.fillStyle = '#b8b4a8'; g.beginPath(); g.arc(c, c, r, -Math.PI / 2, Math.PI / 2); g.fill();
    g.fillStyle = '#202028'; g.beginPath(); g.arc(c, c, r, Math.PI / 2, Math.PI * 1.5); g.fill();
    g.fillStyle = '#b8b4a8'; g.beginPath(); g.arc(c, c + r / 2, r / 2, 0, TAU); g.fill();
    g.fillStyle = '#202028'; g.beginPath(); g.arc(c, c - r / 2, r / 2, 0, TAU); g.fill();
    g.fillStyle = '#202028'; g.beginPath(); g.arc(c, c + r / 2, r / 7, 0, TAU); g.fill();
    g.fillStyle = '#b8b4a8'; g.beginPath(); g.arc(c, c - r / 2, r / 7, 0, TAU); g.fill();
    g.strokeStyle = '#ffe8a0'; g.lineWidth = 5; g.beginPath(); g.arc(c, c, r, 0, TAU); g.stroke();
  });
  X.taiji = (x, z, r, life, o) => {
    o = o || {}; const m = new THREE.MeshBasicMaterial({ map: taijiTex(), transparent: true, depthWrite: false, opacity: 0.6 }), g = new THREE.Mesh(X.plane(), m);
    g.position.set(x, 0.085, z); g.renderOrder = 8;
    X.put(g, life, (k, t) => { const f = o.follow ? o.follow() : null; if (f) g.position.set(f.x, 0.085, f.z); const s = r * 2 * X.ease.out(X.seg(t, 0, o.open || 0.3)) * (o.shrink ? 1 - 0.85 * X.ease.in(X.seg(t, o.shrink, life)) : 1); g.scale.set(s, 1, s); g.rotation.y = (o.spin == null ? 1.5 : o.spin) * t; m.opacity = (o.a || 0.6) * (1 - X.seg(t, life - 0.3, life)); });
    return g;
  };

  /* ☰ 乾:三次掌影逐次伸出(半透明手掌能量殼 + 卦爻),第三掌重推 */
  A.qian = {
    cast(G, ctx) { const h = X.hero(); yao(h.x, 2.2, h.z, [1, 1, 1], { c: GOLD, life: 1, follow: () => X.hero() }); st('qian').n = 0; },
    bullet(b) {
      const s = st('qian'), n = s.n = (s.n || 0) + 1, f = X.ofB(b, 1), big = n >= 3;
      const palm = new THREE.Group(), m = X.energy({ c: big ? 0xffa020 : 0xd0a050, e: HOT, I: big ? 1.1 : 0.8, rim: 1.6, core: 0.3, flow: 3 });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.14), m); palm.add(base);
      for (let i = 0; i < 4; i++) { const fg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 0.1), m); fg.position.set(-0.2 + i * 0.13, 0.5, 0); palm.add(fg); }
      const th = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.1), m); th.position.set(0.33, 0.1, 0); th.rotation.z = -0.8; palm.add(th);
      const a = Math.atan2(b.vx || 0, b.vz || -1);
      X.put(palm, 0.5, (k, t) => { const p = f(); if (p) palm.position.copy(p); palm.rotation.set(-Math.PI / 2 + 0.3, a, 0, 'YXZ'); palm.scale.setScalar((big ? 1.7 : 1.1) * (0.6 + 0.4 * X.ease.back(X.seg(t, 0, 0.1)))); m.uniforms.uA.value = 1 - X.seg(k, 0.5, 1); });
    },
    end(b) { const big = (st('qian').n || 0) >= 3; X.shock(b.x, b.z, big ? 1.8 : 0.9, { c: GOLD, e: HOT, I: big ? 1.4 : 0.9, life: 0.3, w: 0.1, dist: big }); if (big) ink(b.x, 0.8, b.z, 10); }
  };

  /* ☷ 坤:黃土長牆(實體土塊一排)嵌著三斷爻,擋彈處濺土 */
  A.kun = {
    zone(z) {
      const h = X.hero(), a = Math.atan2(z.x - h.x, z.z - h.z), life = z.life || 4, g = new THREE.Group(), m = X.solid({ c: 0x8a6a40, e: 0xffd090, metal: 0, rimK: 0.8, I: 1, vein: 0.6, ns: 4 });
      const blocks = []; for (let i = -4; i <= 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.9 + Math.random() * 0.3, 0.45), m); b.geometry.translate(0, 0.45, 0); const p = X.at(z.x, z.z, a, 0, i * 0.42); b.position.set(p.x, -1, p.z); b.rotation.y = a + (Math.random() - 0.5) * 0.15; g.add(b); blocks.push({ b, d: Math.abs(i) * 0.02 }); }
      X.put(g, life, (k, t) => { blocks.forEach(q => { q.b.position.y = -1 + X.ease.back(X.seg(t, q.d, q.d + 0.2)) - 1.1 * X.seg(t, life - 0.4, life); }); });
      blocks.forEach(q => X.later(q.d, () => ink(q.b.position.x, 0.1, q.b.position.z, 3, { c: 0x8a7050, c1: 0x3a2a18, shape: 'shard', I: 0.7 })));
      yao(z.x, 1.6, z.z, [0, 0, 0], { c: EARTH, e: HOT, life: 1.2, s: 0.9 });
    },
    hit(e) { X.mark(e, '⚋', { c: 0x8090a0, e: 0xffffff, life: 1.2, s: 0.4 }); }
  };

  /* ☲ 離:中空火紋先透出地面,火柱旋升再收窄(三層螺旋火帶),底盤和命中一致 */
  A.li = {
    cast(G, ctx) {
      const f = X.front(G, ctx, 3.2), es = X.nearest(f.x, f.z, 1, 3), c = es[0] ? { x: es[0].x, z: es[0].z } : f; st('li').c = c;
      X.ground(c.x, c.z, 1.1, 0, { c: FIRE, e: 0xffc060, d: 0x120402, I: 1.2, life: 1.6, hold: 0.5 }); X.stamp('☲', c.x, c.z, 0.9, { c: 0xc03000, e: HOT, life: 0.4 });
    },
    shock(x, z) {
      X.pillar(x, z, 0.75, 4.2, { c: FIRE, e: 0xffe0a0, I: 1.0, life: 0.6, rim: 1.1, core: 0.7, flow: 7, grow: 0.08, top: 0.5 });
      for (let i = 0; i < 3; i++) X.trail((t) => (t < 0.5 ? V3(x + Math.sin(i * 2.1 + t * 14) * (0.85 - t), 0.1 + t * 8, z + Math.cos(i * 2.1 + t * 14) * (0.85 - t)) : null), { w: 0.1, c: FIRE, core: HOT, I: 1.6, dur: 0.25, life: 0.7, cw: 7, n: 16 });
      X.heat(x, z, 0.9, 4, 0.9, 1); X.ringRise(x, z, 0.9, { n: 18, c: 0xffd080, c1: FIRE, I: 2, size: 0.07, shape: 'ember', up: 4, life: 0.8 });
    }
  };

  /* ☵ 坎:水繩凝成高壓水鞭(條帶),每層陰的附加傷害以短水滴印呈現 */
  A.kan = {
    bullet(b) { const f = X.ofB(b, 0.9); X.trail(() => { const p = f(); return p; }, { w: 0.22, c: WATER, core: 0xe8f8ff, I: 1.5, dur: 0.3, life: 0.6, cw: 6, fill: 0.7, ns: 6, flow: 9, n: 18, wk: (t) => 1 + Math.sin(t * 40) * 0.3 }); yao(X.hero().x, 2.1, X.hero().z, [0, 1, 0], { c: WATER, e: 0xe8f8ff, life: 0.7 }); },
    hit(e) { X.ring(e.x, X.eh(e), e.z, { n: 12, speed: 3, c: 0xe8f8ff, c1: WATER, I: 1.6, size: 0.08, shape: 'bubble', life: 0.5, grav: -6 }); X.ground(e.x, e.z, 0.7, 3, { c: WATER, e: 0xe8f8ff, d: 0x020610, I: 0.9, life: 0.9, hold: 0.4 }); }
  };

  /* ☴ 巽:風葉組成側傾小旋風,沿真實軌道繞行;碰彈散風羽 */
  A.xun = {
    zone(z) {
      const life = z.life || 3;
      for (let i = 0; i < 4; i++) X.trail((t) => { if (t > life) return null; const h = X.hero(), a = t * 3.4 + 0, r = 1.8; const cx = h.x + Math.sin(a) * r, cz = h.z + Math.cos(a) * r, aa = t * 18 + i * TAU / 4; return V3(cx + Math.sin(aa) * 0.4, 0.3 + i * 0.25, cz + Math.cos(aa) * 0.4); }, { w: 0.07, c: WIND, core: 0xf0fff8, I: 1.3, dur: 0.25, life, cw: 8, fill: 0.7, n: 14 });
      X.put(new THREE.Group(), life, () => { if (Math.random() < 0.5 * X.q()) { const h = X.hero(), a = X.now * 3.4, r = 1.8; X.p({ x: h.x + Math.sin(a) * r, y: 0.5 + Math.random(), z: h.z + Math.cos(a) * r, vx: Math.cos(a) * 2, vy: 0.5, vz: -Math.sin(a) * 2, life: 0.6, c: 0xf0fff8, c1: WIND, I: 1.6, size: 0.12, size1: 0.06, shape: 'feather', drag: 1.5, turb: 0.4 }); } });
      yao(z.x, 2, z.z, [1, 1, 0], { c: WIND, e: 0xf0fff8, life: 0.9 });
    },
    hit(e) { X.mark(e, '⚋', { c: 0x8090a0, e: 0xffffff, life: 1.2, s: 0.4 }); }
  };

  /* ☶ 艮:懸石落到區域中心(實體岩石),地面下凹成墨色陰影,被壓的怪帶實爻 */
  A.gen = {
    zone(z) {
      const life = z.life || 2.5, R = z.r || 2.2, rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), X.solid({ c: 0x5a5a60, e: 0x90e0c0, metal: 0.1, rimK: 1.2, I: 1.1, vein: 1, ns: 3 }));
      X.put(rock, life, (k, t) => { rock.position.set(z.x, 4.5 - 2.6 * X.ease.out(X.seg(t, 0, 0.3)) + 0.1 * Math.sin(t * 3), z.z); rock.rotation.set(t * 0.5, t * 0.8, 0); rock.scale.setScalar(1 - X.seg(t, life - 0.3, life)); });
      X.ground(z.x, z.z, R, 4, { c: 0x2a4a40, e: 0x90e0c0, d: 0x000000, I: 0.7, life, hold: 0.85 });
      bagua(z.x, z.z, R, '☶☶☶☶☶☶☶☶', { life, spin: 0.2, open: 0.3, close: 0.4 });
    },
    hit(e) { X.mark(e, '⚊', { c: GOLD, e: HOT, life: 1.2, s: 0.4 }); }
  };

  /* ☱ 兌:澤紋與小毒囊埋在地表(鼓動的綠色囊),踩中才破成低窪濃綠池 */
  A.dui = {
    zone(z) {
      const s = st('dui');
      if (!s.armed) { s.armed = 1; const sac = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), X.solid({ c: 0x3a7a20, e: 0xb0ff60, metal: 0.2, rimK: 1.8, I: 1.1, vein: 1.4, ns: 5 }));
        X.put(sac, Math.min(6, z.life || 6), (k, t) => { sac.position.set(z.x, 0.18, z.z); const p = 1 + 0.1 * Math.sin(t * 6); sac.scale.set(p, 0.6 * p, p); if (s.pop) sac.visible = false; });
        X.stamp('☱', z.x, z.z, 0.8, { c: 0x3a8a20, e: 0xd0ff90, life: Math.min(6, z.life || 6), grow: 0.02, I: 0.8 }); return; }
      s.armed = 0; s.pop = 1; X.later(0.5, () => { s.pop = 0; });
      X.ground(z.x, z.z, z.r || 1.4, 3, { c: POISON, e: 0xd8ff90, d: 0x020600, I: 1.1, life: z.life || 4, hold: 0.85 });
      ink(z.x, 0.3, z.z, 14, { c: 0x6ad040, c1: 0x1a4a10, I: 1.2 });
    },
    tick(z) { X.ringRise(z.x, z.z, (z.r || 1.4) * 0.7, { n: 6, fill: 1, c: 0xd0ff80, c1: 0x2a6a10, I: 1.4, size: 0.1, shape: 'bubble', up: 0.6, life: 0.6 }); }
  };

  /* ☯ 太極:黑白雙瓣在腳邊旋合成平衡圖;一瓣回護盾(藍)、一瓣回生命(綠) */
  A.taiji = {
    cast() {
      X.taiji(0, 0, 1.4, 1.4, { follow: () => X.hero(), spin: 4, shrink: 0.8 });
      const h = X.hero(); X.later(0.3, () => { X.toHero(h.x - 1, 0.5, h.z, { n: 6, jit: 0.6, c: 0x4a90ff, e: 0xe0f0ff, I: 1.8 }); X.toHero(h.x + 1, 0.5, h.z, { n: 6, jit: 0.6, c: 0x40c060, e: 0xe0ffe8, I: 1.8 }); });
    },
    hit(e) { X.mark(e, '☯', { c: 0x9090a0, e: 0xffffff, life: 1.2, s: 0.45 }); }
  };

  /* 乾坤裂石:尖角巨石(實體)沿彈道飛,撞擊後碎成五塊可數的岩片 */
  A.iSplit = {
    bullet(b) { const big = (b.r || 0.7) >= 0.6, f = X.ofB(b, 0.9);
      const rock = new THREE.Mesh(new THREE.OctahedronGeometry(big ? 0.55 : 0.2, 0), X.solid({ c: 0x6a6258, e: big ? 0xffd080 : 0xc0a080, metal: 0.1, rimK: 1.3, I: 1.1, vein: big ? 1.2 : 0.4, ns: 4 }));
      X.put(rock, 1.6, (k, t) => { const p = f(); if (!p) { rock.visible = false; return; } rock.position.copy(p); rock.rotation.set(t * 6, t * 4, 0); });
      if (big) X.trail(() => f(), { w: 0.35, c: 0x8a6a40, core: 0xfff0d0, I: 0.9, dur: 0.18, life: 1.6, cw: 5, fill: 0.4, n: 14 }); },
    end(b) { if ((b.r || 0.7) >= 0.6) { ink(b.x, 0.8, b.z, 12, { c: 0x8a7050, c1: 0x3a2a18, shape: 'shard', I: 0.8 }); X.shock(b.x, b.z, 1.3, { c: EARTH, e: HOT, I: 1.1, life: 0.3, w: 0.1, dist: false }); bagua(b.x, b.z, 1, '☰☷☰☷☰☷☰☷', { life: 0.7 }); } }
  };

  /* 乾坤大挪移:巨型太極雙魚旋進地面,真的吸怪;合眼(1.2 秒)時單次墨石重擊 */
  A.iShift = {
    zone(z) { const life = z.life || 1.2, h = X.hero();
      X.taiji(h.x, h.z, 4, life + 0.4, { spin: -5, open: 0.35, a: 0.45 });
      X.circle(h.x, h.z, 4.4, { c: 0x2a6a50, e: 0xf0fff0, I: 0.9, n: 8, k: 3, runes: '☰☱☲☳☴☵☶☷☰☱', spin: -1.2, life: life + 0.4, rings: 2, open: 0.3 });
      for (let i = 0; i < 2; i++) X.trail((t) => { if (t > life) return null; const a = i * Math.PI + t * 6, r = 4 * (1 - t / life); return V3(h.x + Math.sin(a) * r, 0.6, h.z + Math.cos(a) * r); }, { w: 0.2, c: i ? 0xffffff : 0x202028, core: i ? 0xffffff : 0x6a6a80, I: i ? 1.2 : 0.6, dur: 0.4, life, cw: 4, fill: 0.8, n: 20 });
      X.later(life, () => { const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), X.solid({ c: 0x1a1a20, e: 0x90ffd0, metal: 0.2, rimK: 1.5, I: 1.2, vein: 1.4 })); X.put(rock, 0.5, (k) => { rock.position.set(h.x, 3 * (1 - X.ease.in(Math.min(1, k * 3))) + 0.4, h.z); rock.scale.setScalar(1 - X.seg(k, 0.7, 1)); }); ink(h.x, 0.5, h.z, 24, { speed: 5 }); X.wave(h.x, h.z, 0.8, 0.4, 0.5); X.shake(0.25); });
    }
  };

  /* 坎離交泰:先坎卦冰雹鋪滿範圍的冰裂;第二拍離火從裂縫竄起,冰殘影退去 */
  A.iDual = {
    cast(G, ctx) { const f = X.front(G, ctx, 3.2); st('iDual').f = f;
      for (let i = 0; i < X.n(12); i++) X.later(Math.random() * 0.12, () => { const an = Math.random() * TAU, r = Math.random() * 3.5, x = f.x + Math.sin(an) * r, z = f.z + Math.cos(an) * r, m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), X.solid({ c: 0x8ac0e0, e: 0xe8f8ff, metal: 0.3, rimK: 2, I: 1.2, a: 0.85 })); X.put(m, 0.25, (k) => { m.position.set(x + 0.5 * (1 - k), 5 * (1 - X.ease.in(k)), z - 0.4 * (1 - k)); }); X.later(0.25, () => X.burst(x, 0.2, z, { n: 5, speed: 2.5, el: 0.8, c: 0xffffff, c1: 0x6ab0ff, I: 1.6, size: 0.06, shape: 'shard', life: 0.5, grav: -10 })); });
      X.ground(f.x, f.z, 4.2, 1, { c: 0x5ab0ff, e: 0xf0faff, d: 0x0a1a2a, I: 1, life: 0.9, hold: 0.4 }); },
    zone(z) { X.ground(z.x, z.z, z.r || 4.5, 0, { c: FIRE, e: 0xffc060, d: 0x120402, I: 0.9, life: z.life || 3.5, hold: 0.85, fadeIn: 0.3 }); X.heat(z.x, z.z, 2.5, 2.5, z.life || 3.5, 0.7); },
    tick(z) { for (let i = 0; i < X.n(6); i++) { const an = Math.random() * TAU, r = Math.random() * (z.r || 4.5) * 0.9; X.p({ x: z.x + Math.sin(an) * r, y: 0.1, z: z.z + Math.cos(an) * r, vx: 0, vy: 1.8, vz: 0, life: 0.6, c: 0xffd080, c1: FIRE, I: 1.8, size: 0.07, shape: 'ember', turb: 0.3 }); } }
  };

  /* 風雷益:風卦纏雷卦的流線雷羽,玩家突進,命中怪留雷痕 */
  A.iRush = {
    cast(G, ctx) { const a = X.aim(G, ctx);
      for (let i = 0; i < 2; i++) X.trail((t) => { if (t > 0.45) return null; const h = X.hero(), q = X.at(h.x, h.z, a, -0.2, Math.sin(t * 30 + i * Math.PI) * 0.4); return V3(q.x, 0.9 + Math.cos(t * 30 + i * Math.PI) * 0.3, q.z); }, { w: 0.08, c: i ? WIND : 0x6a80ff, core: 0xffffff, I: 1.7, dur: 0.35, life: 0.6, cw: 8, n: 18 });
      X.trail(() => { const h = X.hero(); return V3(h.x, 0.9, h.z); }, { w: 0.5, c: 0x4a60c0, core: 0xe8f0ff, I: 1, dur: 0.3, life: 0.5, cw: 4, fill: 0.4, n: 16 }); },
    hit(e) { X.bolt(V3(e.x - 0.4, X.eh(e) + 0.4, e.z), V3(e.x + 0.4, X.eh(e) - 0.2, e.z + 0.2), { life: 0.3, w: 0.05, branches: 1, c: 0x7a80ff, I: 2 }); }
  };

  /* 山澤損:懸山重石把毒液擠出,區域內有壓迫環與流向 */
  A.iGravity = {
    zone(z) { const life = z.life || 4, R = z.r || 2.6;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), X.solid({ c: 0x4a4a50, e: 0xa0ff70, metal: 0.1, rimK: 1.2, I: 1.1, vein: 1.2 }));
      X.put(rock, life, (k, t) => { rock.position.set(z.x, 3.2 - 1.2 * X.ease.out(X.seg(t, 0, 0.3)) - 0.15 * Math.sin(t * 2), z.z); rock.rotation.y = t * 0.6; rock.scale.setScalar(1 - X.seg(t, life - 0.3, life)); });
      X.ground(z.x, z.z, R, 3, { c: POISON, e: 0xd8ff90, d: 0x020600, I: 0.95, life, hold: 0.85 });
    },
    tick(z) { X.shock(z.x, z.z, z.r || 2.6, { c: 0x5a9a40, e: 0xd8ff90, I: 0.7, life: 0.45, w: 0.05, dist: false, ease: (q) => 1 - q }); X.ringRise(z.x, z.z, (z.r || 2.6) * 0.8, { n: 8, fill: 1, c: 0xd0ff80, c1: 0x2a6a10, I: 1.4, size: 0.1, shape: 'bubble', up: 0.5, life: 0.6 }); }
  };

  /* 山澤通氣:全場水墨逐層成山澤毒泥,每隻怪腳下長泥鎖;傷害瞬間泥花綻開 */
  A.iSwamp = {
    cast() { const h = X.hero(); X.ground(h.x, h.z, 8, 3, { c: 0x3a6a20, e: 0xb0e080, d: 0x020400, I: 0.7, life: 4.2, hold: 0.9, fadeIn: 0.5 }); X.circle(h.x, h.z, 6, { c: 0x2a4a20, e: 0xe0ffd0, I: 0.8, n: 8, k: 3, runes: '☶☱☶☱☶☱☶☱☶☱', spin: 0.2, life: 1.6, rings: 2 }); },
    hit(e) { ink(e.x, 0.3, e.z, 12, { c: 0x4a8a20, c1: 0x102a08, I: 0.9 }); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.12, 6, 18), X.solid({ c: 0x3a4a20, e: 0xa0e060, metal: 0, rimK: 1, I: 1, vein: 1 })); ring.rotation.x = Math.PI / 2; X.put(ring, 4, (k, t) => { ring.position.set(e.x, 0.08, e.z); ring.scale.setScalar(X.ease.back(X.seg(t, 0, 0.25)) * (1 - X.seg(t, 3.7, 4))); }); }
  };

  /* 陰陽雙魚:一黑一白兩條有魚身尾鰭的墨魚繞軌道游,靠近目標個別離軌撞擊 */
  A.iTwo = {
    cast() {
      const fish = [0, 1].map(i => { const g = new THREE.Group(), m = X.solid({ c: i ? 0xf0ece0 : 0x15151c, e: i ? 0xffffff : 0x80ffd0, metal: 0.2, rimK: 1.8, I: 1.1 }); const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), m); body.scale.set(0.8, 0.7, 1.6); g.add(body); const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.35, 4), m); tail.rotation.x = -Math.PI / 2; tail.position.z = -0.42; g.add(tail); return g; });
      const g = new THREE.Group(); fish.forEach(f => g.add(f));
      X.put(g, 5, (k, t) => { const h = X.hero(); fish.forEach((f, i) => { const a = t * 2.6 + i * Math.PI, x = h.x + Math.sin(a) * 1.4, z = h.z + Math.cos(a) * 1.4; f.position.set(x, 0.9 + 0.15 * Math.sin(t * 5 + i), z); f.rotation.y = a + Math.PI / 2; f.children[1].rotation.y = Math.sin(t * 14) * 0.5; }); });
      [0, 1].forEach(i => X.trail(() => fish[i].position.clone(), { w: 0.1, c: i ? 0xffffff : 0x303040, core: i ? 0xffffff : 0x80ffd0, I: i ? 1 : 0.7, dur: 0.35, life: 5, cw: 6, fill: 0.6, n: 16 }));
    },
    hit(e) { ink(e.x, X.eh(e), e.z, 12); X.ring(e.x, X.eh(e), e.z, { n: 6, speed: 2, c: 0xffffff, c1: 0x80ffd0, I: 1.4, size: 0.08, shape: 'bubble', life: 0.4 }); }
  };

  /* 火天大有:乾卦金線成天門(立在空中的金框),離火大焰從門直落鎖定處 */
  A.iDayou = {
    cast(G, ctx) { const f = X.front(G, ctx, 3.4), es = X.nearest(f.x, f.z, 1, 3), c = es[0] ? { x: es[0].x, z: es[0].z } : f;
      const gate = X.circleMat({ c: 0xa07010, e: HOT, I: 1.1, n: 8, k: 3, rings: 2, runes: '☰☲☰☲☰☲☰☲☰☲', spin: 1 }), gm = new THREE.Mesh(X.plane(), gate);
      X.put(gm, 0.8, (k, t) => { gm.position.set(c.x, 5.5, c.z); gm.scale.setScalar(2.6); gate.uniforms.uRev.value = X.seg(t, 0, 0.2); gate.uniforms.uOut.value = X.seg(t, 0.55, 0.8); });
      X.later(0.2, () => X.pillar(c.x, c.z, 1.1, 5.5, { c: FIRE, e: 0xffe0a0, I: 0.9, life: 0.5, rim: 1, core: 0.8, flow: -9, grow: 0.12, top: 1.4 }));
      X.later(0.32, () => { X.ground(c.x, c.z, 1.7, 0, { c: FIRE, e: 0xffc060, d: 0x120402, I: 1.2, life: 1.4, hold: 0.5 }); X.ringRise(c.x, c.z, 1.5, { n: 20, c: 0xffd080, c1: FIRE, I: 1.8, size: 0.07, shape: 'ember', up: 3, life: 0.7 }); }); }
  };

  /* 地水師:坤卦砌成土盾(弧形土塊牆)並留生命刻度;第二拍坎水從盾背甩出三鞭 */
  A.iShi = {
    spike(x, z) { const h = X.hero(), a = Math.atan2(x - h.x, z - h.z), g = new THREE.Group(), m = X.solid({ c: 0x8a6a40, e: 0xffd090, metal: 0, rimK: 0.9, I: 1, vein: 0.7 });
      for (let i = -3; i <= 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.1, 0.35), m); b.geometry.translate(0, 0.55, 0); const p = X.at(h.x, h.z, a + i * 0.22, 1.2); b.position.set(p.x, 0, p.z); b.rotation.y = a + i * 0.22; g.add(b); }
      X.put(g, 4, (k, t) => { g.children.forEach((b, i) => { b.scale.y = Math.max(0.01, X.ease.back(X.seg(t, Math.abs(i - 3) * 0.03, 0.25)) * (1 - X.seg(t, 3.6, 4))); }); }); },
    bullet(b) { const f = X.ofB(b, 1); X.trail(() => f(), { w: 0.16, c: WATER, core: 0xe8f8ff, I: 1.5, dur: 0.3, life: 0.6, cw: 6, fill: 0.7, ns: 6, flow: 9, n: 16 }); },
    hit(e) { X.ring(e.x, X.eh(e), e.z, { n: 10, speed: 3, c: 0xe8f8ff, c1: WATER, I: 1.5, size: 0.08, shape: 'bubble', life: 0.45, grav: -6 }); }
  };

  /* 雷火豐:雷火雙紋沿衝刺交錯,閃電先穿過,暖橙火炭留在真實路徑兩秒 */
  A.iFeng = {
    cast(G, ctx) { const s = st('iFeng'), h = X.hero(), a = X.aim(G, ctx); s.sx = h.x; s.sz = h.z;
      X.later(0.05, () => { const p = X.hero(), e = Math.hypot(p.x - s.sx, p.z - s.sz) > 1 ? p : X.at(s.sx, s.sz, a, 4.5); X.bolt(V3(s.sx, 0.9, s.sz), V3(e.x, 0.9, e.z), { life: 0.3, w: 0.1, branches: 3, c: 0x7a80ff, core: 0xffffff, I: 2.2 }); }); },
    zone(z) { const life = z.life || 2.2; for (let i = 0; i < X.n(10); i++) { const q = { x: z.x + (Math.random() - 0.5) * 0.6, z: z.z + (Math.random() - 0.5) * 0.6 }; X.ground(q.x, q.z, 0.35, 0, { c: FIRE, e: 0xffc060, d: 0x120402, I: 1.2, life, hold: 0.7 }); } },
    zoneTick(z) { if (Math.random() < 0.25 * X.q()) X.p({ x: z.x + (Math.random() - 0.5), y: 0.1, z: z.z + (Math.random() - 0.5), vx: 0, vy: 1.2, vz: 0, life: 0.6, c: 0xffd080, c1: FIRE, I: 1.8, size: 0.06, shape: 'ember', turb: 0.3 }); }
  };

  /* 水風井:古玉井口在玩家位置驟現(實體玉環),水脈依真實節拍擴到判定半徑 */
  A.iJing = {
    zone(z) { const life = z.life || 4, well = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.16, 10, 28), X.solid({ c: 0x3a8a70, e: 0xb0ffe0, metal: 0.4, rimK: 1.6, I: 1.2, vein: 0.8 }));
      well.rotation.x = Math.PI / 2; X.put(well, life, (k, t) => { const h = X.hero(); well.position.set(h.x, 0.12, h.z); well.scale.setScalar(X.ease.back(X.seg(t, 0, 0.25)) * (1 - X.seg(t, life - 0.3, life))); });
      X.ground(z.x, z.z, 1, 3, { c: WATER, e: 0xe8f8ff, d: 0x020610, I: 1, life, hold: 0.9 });
      for (let i = 0; i < 4; i++) X.later(0.48 + i, () => { const h = X.hero(); X.shock(h.x, h.z, 3.4, { c: WATER, e: 0xe8f8ff, I: 1.1, life: 0.45, w: 0.08, ds: 0.8 }); X.ring(h.x, 0.3, h.z, { n: 16, speed: 6, c: 0xe8f8ff, c1: WATER, I: 1.4, size: 0.07, shape: 'bubble', life: 0.5 }); }); }
  };

  /* 山天大畜:艮山乾天符紋凝於落點,石紋爆開後中心留懸石重力場 */
  A.iDaxu = {
    cast(G, ctx) { const f = X.front(G, ctx, 3); bagua(f.x, f.z, 1.6, '☶☰☶☰☶☰☶☰', { life: 0.6 });
      X.trail((t) => { if (t > 0.42) return null; const h = X.hero(); return V3(h.x, 0.9, h.z); }, { w: 0.35, c: 0x8a7050, core: 0xfff0d0, I: 1, dur: 0.25, life: 0.6, cw: 5, fill: 0.4, n: 16 }); },
    zone(z) { const life = z.life || 3, rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), X.solid({ c: 0x5a5a60, e: GOLD, metal: 0.1, rimK: 1.2, I: 1.1, vein: 1 }));
      X.put(rock, life, (k, t) => { rock.position.set(z.x, 2.2 + 0.12 * Math.sin(t * 3), z.z); rock.rotation.y = t; rock.scale.setScalar(X.ease.back(X.seg(t, 0, 0.3)) * (1 - X.seg(t, life - 0.3, life))); });
      X.ground(z.x, z.z, z.r || 2.4, 4, { c: 0x4a4a30, e: GOLD, d: 0x000000, I: 0.7, life, hold: 0.85 }); ink(z.x, 0.3, z.z, 16, { c: 0x8a7050, c1: 0x3a2a18, shape: 'shard', I: 0.8 }); }
  };

  /* 澤風大過:細長墨綠澤旋風往前移,風壁裹挾毒滴並內吸,毒霧貼地 */
  A.iDaguo = {
    zone(z) { const life = z.life || 3;
      const m = X.energy({ c: 0x2a6a30, e: 0xb0ff80, I: 0.6, rim: 1.4, core: 0.1, flow: -6, ns: 5, band: 1 }), tw = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.35, 2.2, 24, 1, true), m); tw.geometry.translate(0, 1.1, 0);
      X.put(tw, life, (k, t) => { tw.position.set(z.x, 0, z.z); tw.rotation.y = t * 9; m.uniforms.uA.value = Math.min(1, t / 0.2) * (1 - X.seg(t, life - 0.3, life)); });
      X.put(new THREE.Group(), life, () => { for (let i = 0; i < Math.round(3 * X.q()); i++) { const an = Math.random() * TAU; X.p({ x: z.x + Math.sin(an) * 1.6, y: 0.3 + Math.random() * 1.5, z: z.z + Math.cos(an) * 1.6, vx: 0, vy: 0.3, vz: 0, cx: z.x, cz: z.z, swirl: 5, radial: -2, life: 0.6, c: 0xc0ff80, c1: 0x2a6a10, I: 1.6, size: 0.07, shape: 'bubble' }); } }); },
    zoneTick(z) { if (Math.random() < 0.15) X.ground(z.x, z.z, 1, 3, { c: POISON, e: 0xd8ff90, d: 0x020600, I: 0.6, life: 0.8, hold: 0.4 }); }
  };

  /* 兩儀太極陣:無極白點分為雙魚陣,首擊黑白合流;陣內陰陽邊界緩轉,站陣時回血 */
  A.iLiangyi = {
    zone(z) { const life = z.life || 6;
      X.taiji(z.x, z.z, z.r || 4, life, { spin: 0.6, open: 0.5, a: 0.35 });
      X.circle(z.x, z.z, (z.r || 4) * 1.05, { c: 0x2a6a50, e: 0xf0fff0, I: 0.8, n: 8, k: 3, runes: '☰☱☲☳☴☵☶☷☰☱', spin: 0.3, life, open: 0.4, close: 0.6, rings: 2 });
      X.later(0.02, () => { X.shock(z.x, z.z, (z.r || 4) + 0.5, { c: 0xffffff, e: 0xffffff, I: 1, life: 0.4, w: 0.06, ds: 1 }); ink(z.x, 0.5, z.z, 20, { speed: 5 }); }); },
    tick(z) { const h = X.hero(); if (Math.hypot(h.x - z.x, h.z - z.z) < (z.r || 4)) X.toHero(h.x, 0.2, h.z, { n: 3, jit: 1.2, c: 0x40c060, e: 0xe0ffe8, I: 1.6 }); }
  };

  /* 艮為山:艮卦重疊構成山峰(三層實體山),懸於鎖定點,落地壓碎石紋、暈眩圖記上升 */
  A.iTaishan = {
    cast(G, ctx) { const f = X.front(G, ctx, 3.4), es = X.nearest(f.x, f.z, 1, 3), c = es[0] ? { x: es[0].x, z: es[0].z } : f;
      const g = new THREE.Group(), m = X.solid({ c: 0x4a5a50, e: 0x90ffc0, metal: 0.1, rimK: 1.1, I: 1.1, vein: 1.2, ns: 3 });
      [[1.9, 1.8, 0], [1.3, 1.6, 1.2], [0.8, 1.3, 2.2]].forEach(([r, hh, y]) => { const c0 = new THREE.Mesh(new THREE.ConeGeometry(r, hh, 7), m); c0.position.y = y; g.add(c0); });
      X.put(g, 1.4, (k, t) => { g.position.set(c.x, 6 - 5.6 * X.ease.in(X.seg(t, 0.1, 0.52)) - 1.5 * X.seg(t, 1.0, 1.4), c.z); g.rotation.y = 0.3; g.scale.setScalar(1 - 0.3 * X.seg(t, 1.0, 1.4)); });
      bagua(c.x, c.z, 4, '☶☶☶☶☶☶☶☶', { life: 1.4, spin: 0.2 });
      X.later(0.52, () => { X.ground(c.x, c.z, 3.6, 0, { c: 0x6a5a40, e: 0xffd090, d: 0x0a0804, I: 0.9, life: 1.6, hold: 0.5 }); ink(c.x, 0.5, c.z, 30, { speed: 6, c: 0x8a7a68, c1: 0x2a2018, shape: 'shard', I: 0.8 }); }); },
    hit(e) { X.mark(e, '✶', { c: GOLD, e: HOT, life: 2, s: 0.45 }); }
  };

  /* 巽為風:場景邊緣兩個風渦召來細雨;每隻受影響的怪掛水滴與風紋,玩家身邊護身旋風 */
  A.iFengyu = {
    zone(z) { const life = z.life || 5, h = X.hero();
      [-1, 1].forEach(sd => X.orbits(h.x + sd * 4.5, 2.5, h.z - 2, { n: 2, r: 1.2, c: WIND, e: 0xf0fff8, I: 1.1, life, grow: 0.4, spark: 0.3, sp: 4, tilts: [1.3, 1.5] }));
      X.put(new THREE.Group(), life, () => { const p = X.hero(); for (let i = 0; i < Math.round(8 * X.q()); i++) X.p({ x: p.x + (Math.random() - 0.5) * 12, y: 5, z: p.z + (Math.random() - 0.5) * 10, vx: 0.8, vy: -12, vz: 0, life: 0.45, c: 0xc8e8ff, c1: WATER, I: 1, size: 0.035, shape: 'spark', stretch: 3 }); });
      X.orbits(0, 0.9, 0, { n: 2, r: 1.1, c: WIND, e: 0xf0fff8, I: 1.3, life, grow: 0.3, spark: 0.3, sp: 5, tilts: [0.2, -0.3], follow: () => X.hero() }); },
    hit(e) { X.ring(e.x, X.eh(e), e.z, { n: 5, speed: 1.4, c: 0xc8e8ff, c1: WATER, I: 1.2, size: 0.06, shape: 'bubble', life: 0.4, grav: -6 }); }
  };

  const K = { iSwamp: 0.55, iShift: 0.6, iTaishan: 0.6, iLiangyi: 0.6, iFengyu: 0.6 };
  Object.keys(K).forEach(id => { if (A[id]) A[id].k = K[id]; });
});
