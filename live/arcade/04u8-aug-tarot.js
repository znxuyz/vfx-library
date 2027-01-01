/* ============================================
   秘儀地城 · 典藏加強:塔羅其餘 37 招(04u8)
   共同語彙:翻轉的實體塔羅牌(金邊牌框 + 牌面符號 + 羅馬數字)、星座線、金色聖光。
   每一招的主角各自不同(權杖、聖杯、天秤、鎖鏈、高塔、月輪、日輪…),節奏跟著真的傷害事件。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, A = X.aug, TAU = Math.PI * 2;
  const st = (k) => D.state('aug:' + k);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const GOLD = 0xffc040, HOT = 0xfff0d0, VIO = 0x8a50ff, ROSE = 0xff70b0, SKY = 0x80b8ff, MOON = 0xc8d8ff, FIRE = 0xff5a10, DARK = 0x5a1a8a;

  /* 實體塔羅牌:canvas 牌面(深紫底、金邊、中央符號、上方羅馬數字),翻面進場、浮著、溶出 */
  const cardTex = (sym, num, col) => X.tex('tarot:' + sym + num + col, 128, 208, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const r = 12; g.fillStyle = '#1a1030'; g.beginPath(); g.moveTo(r, 0); g.arcTo(W, 0, W, H, r); g.arcTo(W, H, 0, H, r); g.arcTo(0, H, 0, 0, r); g.arcTo(0, 0, W, 0, r); g.fill();
    const grd = g.createLinearGradient(0, 0, W, H); grd.addColorStop(0, '#ffe7a0'); grd.addColorStop(0.5, '#c88a20'); grd.addColorStop(1, '#ffd870');
    g.strokeStyle = grd; g.lineWidth = 6; g.stroke(); g.lineWidth = 2; g.strokeRect(12, 12, W - 24, H - 24);
    g.fillStyle = col || '#ffd870'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 22px serif'; g.fillText(num, W / 2, 32);
    g.shadowColor = col || '#ffd870'; g.shadowBlur = 14; g.font = 'bold 70px "Segoe UI Symbol","Noto Sans Symbols 2",serif'; g.fillText(sym, W / 2, H * 0.55);
    g.shadowBlur = 0; g.fillStyle = 'rgba(255,220,140,.5)'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.arc(W / 2 + Math.cos(a) * 44, H * 0.55 + Math.sin(a) * 44, 2, 0, TAU); g.fill(); }
  });
  X.tcard = (sym, num, o) => {
    o = o || {};
    const m = new THREE.MeshBasicMaterial({ map: cardTex(sym, num, o.col), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.9 });
    const g = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.27), m), life = o.life || 1.0;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.35), X.energy({ c: o.c || GOLD, e: HOT, I: 0.9, rim: 0.5, core: 0.6, flow: 3 })); back.position.z = -0.01; g.add(back);
    X.put(g, life, (k, t) => {
      const f = o.follow ? o.follow(t) : null, h = X.hero();
      g.position.set(f ? f.x : (o.x == null ? h.x : o.x), (f ? f.y : o.y) || 2.2, f ? f.z : (o.z == null ? h.z - 0.9 : o.z));
      const cam = V.G && V.G.camera; if (cam) g.quaternion.copy(cam.quaternion);
      g.rotateY(Math.PI * (1 - X.ease.out(X.seg(t, 0, o.flip || 0.25))) + (o.spin || 0) * t);
      g.scale.setScalar((o.s || 1) * (0.6 + 0.4 * X.ease.back(X.seg(t, 0, 0.2))));
      const out = X.seg(t, life - 0.25, life); m.opacity = 0.9 * (1 - out); back.material.uniforms.uDis.value = out;
      if (o.upd) o.upd(k, t, g);
    });
    return g;
  };
  const V = ArcVfx;
  const tarotCircle = (x, z, r, o) => X.circle(x, z, r, Object.assign({ c: 0x6a3aa0, e: 0xffe8b0, I: 0.95, n: 8, k: 3, runes: '★☽☉✦★☽☉✦★☽', spin: 0.6, life: 1.1, open: 0.15, close: 0.35, rings: 2 }, o || {}));
  const stars = (x, y, z, n, o) => X.burst(x, y, z, Object.assign({ n, speed: 3, c: HOT, c1: GOLD, I: 2.2, size: 0.09, shape: 'star', life: 0.6, drag: 1.5 }, o || {}));
  /* 星座線:幾顆星點之間連亮線 */
  const constel = (pts, o) => {
    o = o || {};
    for (let i = 0; i < pts.length - 1; i++) X.later(i * 0.05, () => { const a = pts[i], b = pts[i + 1]; X.trail((t) => (t < 0.18 ? a.clone().lerp(b, t / 0.18) : null), { w: 0.03, c: o.c || SKY, core: 0xffffff, I: 1.8, dur: 0.5, life: o.life || 0.9, cw: 14, fill: 1, n: 10 }); });
    pts.forEach(p => X.p({ x: p.x, y: p.y, z: p.z, life: o.life || 0.9, c: 0xffffff, c1: o.c || SKY, I: 2.6, size: 0.16, size1: 0.1, shape: 'star' }));
  };

  /* 0 愚者:旅行杖與兩張極端段數牌繞頭旋轉,預告下一張的不確定 */
  A.fool = { cast() {
    const h = X.hero();
    ['⚀', '⚅'].forEach((sym, i) => X.tcard(sym, i ? 'MAX' : 'MIN', { life: 1.4, s: 0.8, follow: (t) => { const p = X.hero(), a = t * 3 + i * Math.PI; return { x: p.x + Math.sin(a) * 1.1, y: 1.9 + 0.2 * Math.sin(t * 4 + i), z: p.z + Math.cos(a) * 1.1 }; } }));
    X.tcard('0', '0', { life: 1.2, y: 2.6, s: 0.9, flip: 0.4 });
    X.orbits(0, 1.9, 0, { n: 1, r: 1.1, c: 0xa070ff, e: HOT, I: 1.4, life: 1.4, grow: 0.3, spark: 0.4, tilts: [0.2], follow: () => X.hero() });
    stars(h.x, 2.6, h.z, 10);
  } };

  /* I 魔術師:桌前依序召出火芯、冰晶、雷球三件道具;每顆元素球各有自己的材質 */
  A.magician = {
    cast() { const h = X.hero(); st('tMagician').n = 0; X.tcard('∞', 'I', { life: 1.4, y: 2.5, s: 0.85 }); tarotCircle(h.x, h.z, 1.3, { life: 1.4 }); },
    bullet(b) {
      const s = st('tMagician'), i = (s.n = (s.n || 0) + 1) - 1, kind = i % 3;
      const C = [[FIRE, 0xffd080, 'ember'], [0x6ac8ff, 0xf0faff, 'shard'], [0x7a80ff, 0xffffff, 'spark']][kind];
      X.orb(X.ofB(b), { r: 0.24, c: C[0], e: C[1], I: 1.3, spark: 0.8, sparkShape: C[2], tw: 0.2, life: 1.6 });
      if (kind === 2) X.later(0.05, () => { const p = X.ofB(b)(); if (p) X.bolt(p, p.clone().add(V3(0.4, 0.6, 0.3)), { life: 0.15, w: 0.04, branches: 1, c: 0x7a80ff, I: 2 }); });
    },
    end(b) { stars(b.x, 0.9, b.z, 8, { c: 0xffffff, c1: 0xa080ff }); }
  };

  /* II 女祭司:雙柱(黑、白)之間月冠升起,三枚符籤展開 */
  A.priestess = { cast() {
    const h = X.hero();
    [-1, 1].forEach((sd, i) => X.pillar(h.x + sd * 0.9, h.z, 0.16, 2.4, { c: i ? 0xe8e8ff : 0x2a1a50, e: i ? 0xffffff : 0xa080ff, I: 0.9, life: 1.6, rim: 1.4, core: 0.4, flow: 1, grow: 0.25 }));
    X.sigil('☽', h.x, 2.5, h.z, { c: 0x6a80d0, e: 0xf0f4ff, s: 1.1, life: 1.4, rise: 0.3 });
    for (let i = 0; i < 3; i++) X.tcard('☽', 'II', { life: 1.5, s: 0.55, follow: (t) => { const p = X.hero(), a = (i - 1) * 0.7 + Math.PI; return { x: p.x + Math.sin(a) * 1.3, y: 1.4 + i * 0.05, z: p.z + Math.cos(a) * 1.3 }; } });
    X.ground(h.x, h.z, 1.4, 3, { c: 0x3a5aa0, e: 0xd8e8ff, d: 0x020410, I: 0.8, life: 1.6, hold: 0.6 });
  } };

  /* III 皇后:麥穗金冠化為向日葵嫩芽,花瓣一片片伸展(實體花瓣) */
  A.empress = {
    spike(x, z) {
      const g = new THREE.Group(), petM = X.solid({ c: 0xf0b020, e: 0xffe080, metal: 0.1, rimK: 1.2, I: 1.2, side: THREE.DoubleSide });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1, 6), X.solid({ c: 0x4a8a20, e: 0x90ff60, metal: 0, I: 1 })); stem.position.y = 0.5; g.add(stem);
      const head = new THREE.Group(); head.position.y = 1.05; head.rotation.x = -0.9; g.add(head);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 16), X.solid({ c: 0x4a2a10, e: 0xffa040, metal: 0, I: 1, vein: 0.6 })); core.rotation.x = Math.PI / 2; head.add(core);
      const pets = []; for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.32), petM); p.geometry.translate(0, 0.2, 0); p.rotation.z = i / 14 * TAU; head.add(p); pets.push(p); }
      g.position.set(x, 0, z);
      X.put(g, 2.4, (k, t) => { g.scale.setScalar(X.ease.back(X.seg(t, 0, 0.4))); pets.forEach((p, i) => { p.scale.set(1, X.ease.back(X.seg(t, 0.25 + i * 0.02, 0.55 + i * 0.02)), 1); }); head.rotation.z = t * 0.3; if (t > 2.1) g.scale.multiplyScalar(1 - X.seg(t, 2.1, 2.4)); });
      X.circle(x, z, 0.9, { c: 0x8a6a10, e: 0xfff0b0, I: 0.9, n: 6, k: 2, runes: '♀♀♀♀♀♀♀♀♀♀', life: 1.6, rings: 1 });
      X.ringRise(x, z, 0.7, { n: 14, c: 0xfff0a0, c1: 0x6ab030, I: 1.8, size: 0.06, shape: 'star', up: 1, life: 0.9 });
    },
    puff(x, z) { X.ring(x, 1, z, { n: 10, speed: 1.6, c: 0xffb0d0, c1: ROSE, I: 1.8, size: 0.12, shape: 'feather', life: 0.8, vy: 0.5, turb: 0.4 }); }
  };

  /* IV 皇帝:石質王冠與權杖伴隨縱躍;權杖先觸地,方形磚紋重擊波 */
  A.emperor = {
    cast(G, ctx) {
      const h = X.hero(), a = X.aim(G, ctx), e = X.at(h.x, h.z, a, 2.4);
      const sc = new THREE.Group(), rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.8, 8), X.solid({ c: 0xc09030, e: GOLD, metal: 1, rimK: 1.4, I: 1.3 })), orb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), X.solid({ c: 0xd0a040, e: 0xffe0a0, metal: 1, rimK: 1.6, I: 1.4 }));
      rod.position.y = 0.9; orb.position.y = 1.9; sc.add(rod, orb);
      X.put(sc, 0.6, (k, t) => { const p = X.hero(); sc.position.set(p.x + Math.cos(a) * 0.45, 0.4 + Math.sin(Math.min(1, t / 0.33) * Math.PI) * 1.2, p.z - Math.sin(a) * 0.45); sc.rotation.set(-1.2 + 1.2 * X.seg(t, 0, 0.33), a, 0, 'YXZ'); });
      X.later(0.33, () => {
        const p = X.hero();
        X.ground(p.x, p.z, 1.9, 0, { c: 0xa07030, e: 0xffd090, d: 0x100a04, I: 1, life: 1.4, hold: 0.5 });
        X.circle(p.x, p.z, 2.1, { c: 0x7a5010, e: 0xffe0a0, I: 1, n: 4, k: 1, runes: '♈♈♈♈♈♈♈♈♈♈', spin: 0.2, life: 1, open: 0.08, rings: 2 });
        X.spikes(X.circlePts(p.x, p.z, 1.7, 4, Math.PI / 4).map(q => Object.assign(q, { d: 0, s: 1.6 })), { c: 0x6a6258, e: 0xffc060, h: 0.9, r: 0.25, sides: 4, life: 0.8 });
        X.sigil('♔', p.x, 2.3, p.z, { c: 0xa07010, e: HOT, s: 1.2, life: 0.7 }); X.shake(0.2);
      });
    }
  };

  /* V 教皇:雙鑰匙與金色祭印從天落到目標;印記燃燒期間暈眩,到時炸成金紙片 */
  A.hierophant = {
    zone(z) {
      const life = z.life || 1.5;
      [-1, 1].forEach(sd => { const k = new THREE.Group(), m = X.solid({ c: 0xc09030, e: GOLD, metal: 1, rimK: 1.5, I: 1.3 }); const sh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), m), bow = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 14), m); bow.position.y = 0.55; k.add(sh, bow);
        X.put(k, life, (kk, t) => { k.position.set(z.x + sd * 0.25, 3.2 - 1.6 * X.ease.out(X.seg(t, 0, 0.3)), z.z); k.rotation.z = sd * 0.5; k.rotation.y = t * 1.2; }); });
      X.circle(z.x, z.z, 0.9, { c: 0x8a5a10, e: HOT, I: 1, n: 3, k: 1, runes: '✝✝✝✝✝✝✝✝✝✝', spin: 1, life, rings: 1, pulse: 0.3 });
      X.later(life - 0.02, () => X.burst(z.x, 1, z.z, { n: 24, speed: 4, c: 0xfff0b0, c1: GOLD, I: 1.8, size: 0.12, size1: 0.08, shape: 'feather', life: 0.9, drag: 1.4, turb: 0.6 }));
    },
    hit(e) { X.mark(e, '✝', { c: GOLD, e: HOT, life: 1.5, s: 0.5 }); }
  };

  /* VI 戀人:雙翼愛心子彈,命中後裂出兩心分向魅惑者,倒戈的怪有柔光雙環 */
  A.lovers = {
    bullet(b) { const big = (b.r || 0.3) >= 0.3 && !st('tLovers').split; X.orb(X.ofB(b), { r: big ? 0.25 : 0.16, c: ROSE, e: 0xffe0f0, I: 1.2, spark: 0.5, sparkShape: 'star', tw: 0.18, life: 1.6 });
      if (big) { const w = X.wings({ span: 1.0, c: 0xffa0d0, e: HOT, I: 0.9, n: 6 }), f = X.ofB(b); X.put(w, 1.5, (k, t) => { const p = f(); if (!p) { w.visible = false; return; } w.position.copy(p); w.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); w.flap(Math.sin(t * 18) * 0.5, 0); }); } },
    end(b) { const s = st('tLovers'); s.split = 1; X.later(0.5, () => { s.split = 0; }); },
    hit(e) { X.mark(e, '♥', { c: ROSE, e: HOT, life: 3, s: 0.45 }); const r = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.03, 6, 28), X.energy({ c: ROSE, e: HOT, I: 1.2, core: 0.8, rim: 0.6 })); r.rotation.x = Math.PI / 2; X.put(r, 3, (k, t) => { if (e.hp > 0) r.position.set(e.x, 0.2 + 0.1 * Math.sin(t * 4), e.z); r.material.uniforms.uA.value = 1 - X.seg(k, 0.85, 1); }); }
  };

  /* VII 戰車:盾牌、雙輪、黑白雙獸輪廓伴玩家前進,路徑碾壓刻痕 */
  A.chariot = {
    cast(G, ctx) {
      const s = st('tChariot'), h = X.hero(), a = X.aim(G, ctx); s.sx = h.x; s.sz = h.z;
      const g = new THREE.Group(), shield = new THREE.Mesh(new THREE.CircleGeometry(0.55, 6), X.solid({ c: 0x8a8aa0, e: SKY, metal: 1, rimK: 1.6, I: 1.3, side: THREE.DoubleSide }));
      shield.position.set(0, 1, 0.75); g.add(shield);
      [-1, 1].forEach((sd, i) => { const beast = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), X.energy({ c: i ? 0xf0f0ff : 0x1a1030, e: i ? 0xffffff : 0x8060c0, I: 0.9, rim: 1.6, core: 0.2 })); beast.scale.set(0.7, 0.7, 1.3); beast.position.set(sd * 0.55, 0.6, 1.1); g.add(beast); });
      X.put(g, 0.55, (k, t) => { const p = X.hero(); g.position.set(p.x, 0, p.z); g.rotation.y = a; shield.rotation.z = t * 2; });
      X.later(0.12, () => { const p = X.hero(), L = Math.max(1.5, Math.hypot(p.x - s.sx, p.z - s.sz)); [-1, 1].forEach(sd => X.ground((s.sx + p.x) / 2 + Math.cos(a) * sd * 0.5, (s.sz + p.z) / 2 - Math.sin(a) * sd * 0.5, 0.12, 0, { h: L, rot: a, c: SKY, e: 0xffffff, d: 0x04040a, I: 1.2, life: 1.2, hold: 0.5 })); });
      X.sigil('♋', h.x, 2.2, h.z, { c: 0x6a80d0, e: 0xffffff, s: 0.9, life: 0.5, follow: () => X.hero() });
    }
  };

  /* VIII 正義:天秤兩盤傾斜讀取上次傷害,銀劍發出直線光刃 */
  A.justice = { cast(G, ctx) {
    const f = X.front(G, ctx, 0), a = f.a;
    const g = new THREE.Group(), m = X.solid({ c: 0xb0b0c0, e: 0xe0e8ff, metal: 1, rimK: 1.6, I: 1.3 });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.04, 0.04), m), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), m); pole.position.y = -0.4; g.add(beam, pole);
    const pans = [-1, 1].map(sd => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.12, 0.06, 14), m); p.position.set(sd * 0.7, -0.35, 0); g.add(p); return p; });
    X.put(g, 0.9, (k, t) => { g.position.set(f.hx, 2.5, f.hz); g.rotation.y = a + Math.PI / 2; g.rotation.z = Math.sin(t * 8) * 0.25 * (1 - k); pans.forEach((p, i) => { p.position.y = -0.35 + (i ? 1 : -1) * Math.sin(t * 8) * 0.15 * (1 - k); }); });
    const L = 7, mat = X.ribbonMat({ c: 0xa8c0ff, core: 0xffffff, I: 2, flow: 10, ns: 6, cw: 12, fill: 1, edge: 1 }), blade = X.strip(2, mat);
    X.put(blade, 0.45, (k, t) => { const w = 0.22 * (1 - k * 0.6), p0 = X.at(f.hx, f.hz, a, 0.6), p1 = X.at(f.hx, f.hz, a, 0.6 + L * X.ease.out(Math.min(1, t / 0.12))); const sx = Math.cos(a) * w, sz = -Math.sin(a) * w; blade.set([[p1.x + sx, 0.9, p1.z + sz, p1.x - sx, 0.9, p1.z - sz], [p0.x + sx, 0.9, p0.z + sz, p0.x - sx, 0.9, p0.z - sz]]); mat.uniforms.uA.value = 1 - X.ease.inQ(k); });
    X.sigil('⚖', f.hx, 3.3, f.hz, { c: 0x8090c0, e: 0xffffff, s: 1, life: 0.7 });
  } };

  /* IX 隱者:引路燈熄暗,兜帽月霧包住角色,兩秒只留輪廓;恢復時燈芯重燃 */
  A.hermit = { cast() {
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), X.energy({ c: 0xffb040, e: HOT, I: 1.8, core: 1.2, rim: 0.8 }));
    X.put(lamp, 2.2, (k, t) => { const h = X.hero(); lamp.position.set(h.x + 0.5, 1.5 + 0.05 * Math.sin(t * 3), h.z + 0.3); lamp.rotation.y = t; const on = t < 0.25 ? 1 - t / 0.25 : t > 1.9 ? (t - 1.9) / 0.3 : 0.12; lamp.material.uniforms.uI.value = 1.8 * on; });
    X.aura({ c: 0x3a4a80, e: 0xb0c0ff, I: 0.35, life: 2, rise: 0.6, up: 0.6, shape: 'smoke', ps: 0.5, pI: 0.4, on: 0, orbit: false });
    X.later(2, () => { const h = X.hero(); X.ring(h.x, 1.3, h.z, { n: 12, speed: 2, c: HOT, c1: 0xffa040, I: 2, size: 0.05, shape: 'spark', life: 0.5 }); });
  } };

  /* X 命運之輪:巨大立式命運輪依兩次擲值轉動,小窗口亮出較高值;兩枚刻度 */
  A.wheel = { cast() {
    const wheel = X.circleMat({ c: 0x8a5a10, e: 0xffe8b0, I: 1, n: 8, k: 3, rings: 2, runes: 'ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩⅠⅡ', spin: 0 }), wm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wheel);
    X.put(wm, 1.4, (k, t) => { const h = X.hero(); wm.position.set(h.x, 2.2, h.z + 0.2); const cam = V.G && V.G.camera; if (cam) wm.quaternion.copy(cam.quaternion); wm.rotateZ(-t * 9 * (1 - X.ease.out(k))); wm.scale.setScalar(1.9 * X.ease.back(X.seg(t, 0, 0.2))); wheel.uniforms.uRev.value = X.seg(t, 0, 0.2); wheel.uniforms.uOut.value = X.seg(t, 1.1, 1.4); });
    for (let i = 0; i < 2; i++) X.later(0.5 + i * 0.3, () => { const h = X.hero(); X.sigil(i ? '⚅' : '⚄', h.x + (i ? 0.6 : -0.6), 3.3, h.z, { c: 0xc08a20, e: HOT, s: 0.6, life: 0.7 }); });
  } };

  /* XI 力量:金獅鬃毛(一圈往外甩的金色鬃絲)與 ∞ 在頭頂合攏;四秒獅尾光影 */
  A.strength = { cast() {
    const h = X.hero();
    for (let i = 0; i < 10; i++) { const an = i / 10 * TAU; X.trail((t) => (t < 0.5 ? V3(h.x + Math.sin(an + t * 3) * (0.3 + t * 1.6), 1.6 + Math.sin(t * 6) * 0.2, h.z + Math.cos(an + t * 3) * (0.3 + t * 1.6)) : null), { w: 0.05, c: 0xffa020, core: HOT, I: 1.6, dur: 0.3, life: 0.7, cw: 10, n: 14 }); }
    X.sigil('∞', h.x, 2.4, h.z, { c: 0xc08010, e: HOT, s: 1.1, life: 4, rise: 0.1, follow: () => X.hero() });
    X.aura({ c: 0xff9a20, e: HOT, I: 0.4, life: 4, rise: 0.4, shape: 'ember', on: 1, oI: 1.1 });
  } };

  /* XII 倒吊人:倒懸繩索與反轉符框固定角色,受擊沿繩索往地面散 */
  A.hanged = { cast() {
    const h = X.hero();
    X.chain(() => V3(h.x, 4, h.z), () => { const p = X.hero(); return V3(p.x, 2.1, p.z); }, { life: 1.6, n: 10, c: 0x6a5040, e: 0xffc080, sag: 0 });
    const fr = X.circleMat({ c: 0x4a3a80, e: 0xe0d8ff, I: 0.9, n: 4, k: 1, rings: 1, runes: '⊥⊥⊥⊥⊥⊥⊥⊥⊥⊥' }), fm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fr);
    X.put(fm, 1.5, (k, t) => { const p = X.hero(); fm.position.set(p.x, 1.1, p.z + 0.3); const cam = V.G && V.G.camera; if (cam) fm.quaternion.copy(cam.quaternion); fm.rotateZ(Math.PI * (1 - X.ease.out(X.seg(t, 0, 0.3))) + (t > 1.25 ? Math.PI * X.seg(t, 1.25, 1.5) : 0)); fm.scale.setScalar(2.2); fr.uniforms.uRev.value = X.seg(t, 0, 0.2); fr.uniforms.uOut.value = X.seg(t, 1.3, 1.5); });
    X.lens(h.x, 1, h.z, 1.1, 1.5, 0.35);
  } };

  /* XIV 節制:雙聖杯傾斜互倒,藍色護盾液流成綠色治癒光 */
  A.temperance = { cast() {
    const h = X.hero(), m = X.solid({ c: 0xc09040, e: GOLD, metal: 1, rimK: 1.5, I: 1.3 });
    const cups = [-1, 1].map(sd => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.08, 0.3, 14, 1, true), m); const st0 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.25, 8), m); st0.position.y = -0.27; c.add(st0); return c; });
    const g = new THREE.Group(); cups.forEach(c => g.add(c));
    X.put(g, 1.4, (k, t) => { const p = X.hero(); g.position.set(p.x, 2, p.z); cups.forEach((c, i) => { const sd = i ? 1 : -1; c.position.set(sd * 0.45, sd * 0.25, 0); c.rotation.z = -sd * (0.3 + 0.9 * X.seg(t, 0.1, 0.5)); }); });
    X.trail((t) => { if (t < 0.4 || t > 1.2) return null; const k = (t - 0.4) / 0.8, p = X.hero(); return V3(p.x - 0.35 + 0.7 * k, 2.25 - 0.5 * Math.sin(k * Math.PI), p.z); }, { w: 0.07, c: 0x4aa0ff, core: 0xd8ffe8, I: 1.8, dur: 0.4, life: 1.3, cw: 8, fill: 0.9, n: 16 });
    X.later(0.9, () => { const p = X.hero(); X.ringRise(p.x, p.z, 0.7, { n: 16, c: 0xb0ffd0, c1: 0x30c060, I: 1.8, size: 0.06, shape: 'star', up: 1.4, life: 0.8 }); });
  } };

  /* XV 惡魔:暗紅角冠與鎖鏈連住目標,吸血時沿鏈傳回脈衝;之後易傷的倒扣鏈環 */
  A.devil = {
    zone(z) {
      const e = X.nearest(z.x, z.z, 1, 1.5)[0], life = z.life || 1;
      X.chain(() => { const h = X.hero(); return V3(h.x, 1, h.z); }, () => (e && e.hp > 0 ? V3(e.x, X.eh(e), e.z) : V3(z.x, 0.8, z.z)), { life, n: 18, c: 0x5a2020, e: 0xff3040, sag: 0.2, glow: 0.15 });
      for (let i = 0; i < 4; i++) X.later(i * 0.25, () => { const tg = e && e.hp > 0 ? e : z, dur = 0.25; X.trail((t) => { if (t > dur) return null; const h = X.hero(), k = t / dur; return V3(tg.x + (h.x - tg.x) * k, 1 + Math.sin(k * Math.PI) * 0.3, tg.z + (h.z - tg.z) * k); }, { w: 0.1, c: 0xff2030, core: 0xffc0c0, I: 1.8, dur: 0.12, life: dur + 0.15, cw: 8, n: 10 }); });
      const h = X.hero(); X.sigil('♑', h.x, 2.3, h.z, { c: 0x8a1020, e: 0xffa0a0, s: 1, life: 0.8 });
      X.later(life, () => X.aura({ c: 0x8a1020, e: 0xff6060, I: 0.3, life: 3, rise: 0.3, shape: 'ring', on: 1, oI: 0.9, shell: false }));
    }
  };

  /* XVI 高塔:玩家頭上石塔裂頂;各怪腳下雷圈由近到遠亮起,落雷處碎塔磚 */
  A.tower = {
    cast() {
      const h = X.hero(), g = new THREE.Group(), m = X.solid({ c: 0x6a6070, e: 0xffd060, metal: 0.1, rimK: 1, I: 1, vein: 1.2 });
      for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.35 - i * 0.03, 0.38 - i * 0.03, 0.5, 8), m); b.position.y = 2.6 + i * 0.5; g.add(b); }
      g.position.set(h.x, 0, h.z);
      /* 這個主體後來重做過一次(04u8b),兩座同時畫就變成一招兩座;重做版在的時候只留一座 */ if (!X.M) X.put(g, 0.9, (k, t) => { g.children.forEach((b, i) => { if (t > 0.27 && i >= 2) { b.position.x = (i - 1.5) * (t - 0.27) * 1.6; b.position.y -= 0.02; b.rotation.z = (i - 2.5) * (t - 0.27) * 2; } }); });
      X.nearest(h.x, h.z, 12).forEach((e, i) => { X.circle(e.x, e.z, 0.7, { c: 0x2a3a90, e: 0xd8e4ff, I: 1, n: 3, k: 1, runes: '⚡⚡⚡⚡⚡⚡⚡⚡⚡⚡', spin: 2, life: 0.3 + i * 0.08 + 0.3, rings: 1 }); });
    },
    zap(x1, y1, z1, x2, y2, z2) { X.bolt(V3(x2 + 0.2, 7, z2), V3(x2, 0.2, z2), { life: 0.25, w: 0.12, branches: 3, c: 0x6a80ff, core: 0xffffff, I: 2.6 }); X.burst(x2, 0.4, z2, { n: 10, speed: 4, el: 0.8, c: 0xb0a090, c1: 0x3a3040, I: 0.9, size: 0.1, shape: 'shard', life: 0.7, grav: -10 }); X.shock(x2, z2, 1, { c: 0x6a80ff, e: 0xffffff, I: 1.2, life: 0.3, w: 0.1, dist: false }); }
  };

  /* XVII 星星:八芒星沿真實方向落下,段數用逐顆可辨的流星;滿段大星帶長尾碎成星屑 */
  A.star = {
    cast(G, ctx) { const f = X.front(G, ctx, 3.2); st('tStar').f = f; const pts = []; for (let i = 0; i < 6; i++) pts.push(V3(f.x - 2 + i * 0.8, 4.5 + Math.sin(i * 1.7) * 0.5, f.z - 1 + Math.cos(i * 2.3) * 0.6)); constel(pts, { c: SKY, life: 1.2 }); },
    shock(x, z) {
      const from = V3(x - 2.5, 7, z - 1.5), to = V3(x, 0.3, z), dur = 0.2;
      X.trail((t) => (t < dur ? from.clone().lerp(to, t / dur) : null), { w: 0.18, c: SKY, core: 0xffffff, I: 1.8, dur: 0.18, life: dur + 0.2, cw: 6, n: 14 });
      X.later(dur, () => { X.burst(x, 0.3, z, { n: 18, speed: 4, el: 0.6, c: 0xffffff, c1: SKY, I: 2.2, size: 0.1, shape: 'star', life: 0.6, drag: 1.2 }); X.ground(x, z, 1.2, 5, { c: 0x5a7ad0, e: 0xffffff, d: 0x02040a, I: 0.9, life: 1.2, hold: 0.5 }); });
    }
  };

  /* XVIII 月亮:遠景浮起盈虧月輪,低亮霧絲在受影響的怪周圍游動 */
  A.moon = { cast() {
    const h = X.hero(), moon = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), X.solid({ c: 0xc8d0e0, e: 0xa8c0ff, metal: 0.1, rimK: 2.2, I: 1.1, vein: 0.5, ns: 2 }));
    if (!X.M) X.put(moon, 4, (k, t) => { moon.position.set(h.x + 2.5, 4.2, h.z - 4.5); moon.scale.setScalar(1.1 * X.ease.out(X.seg(t, 0, 0.5)) * (1 - X.seg(t, 3.6, 4))); moon.rotation.y = t * 0.2; });
    X.nearest(h.x, h.z, 10).forEach((e, i) => { for (let j = 0; j < 2; j++) X.trail((t) => (t < 4 && e.hp > 0 ? V3(e.x + Math.sin(t * 2.4 + j * Math.PI + i) * 0.6, 0.5 + 0.3 * Math.sin(t * 3 + j), e.z + Math.cos(t * 2.4 + j * Math.PI + i) * 0.6) : null), { w: 0.06, c: 0x5a6ab0, core: 0xd0d8ff, I: 1, dur: 0.7, life: 4, cw: 6, fill: 0.6, n: 16 }); });
  } };

  /* XIX 太陽:金色太陽輪在頭頂凝出窄束暖光,直線燒灼的每一跳有細小命中脈衝 */
  A.sun = {
    zone(z) {
      const life = z.life || 2.5, h = X.hero(), sun = X.circleMat({ c: 0xc05010, e: 0xfff0b0, I: 1.1, n: 12, k: 5, rings: 2, runes: '☉☉☉☉☉☉☉☉☉☉☉☉', spin: 1.5 }), sm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sun);
      X.put(sm, life, (k, t) => { const p = X.hero(); sm.position.set(p.x, 2.8, p.z); const cam = V.G && V.G.camera; if (cam) sm.quaternion.copy(cam.quaternion); sm.scale.setScalar(1.5); sun.uniforms.uRev.value = X.seg(t, 0, 0.25); sun.uniforms.uOut.value = X.seg(t, life - 0.3, life); });
      X.heat(h.x, h.z, 0.5, 3, life, 0.6);
    },
    hit(e) { X.ring(e.x, X.eh(e), e.z, { n: 6, speed: 2, c: HOT, c1: FIRE, I: 1.8, size: 0.05, shape: 'ember', life: 0.3 }); }
  };

  /* XX 審判:金翼號角在最高血目標上展開,審印單次落下 */
  A.judgement = {
    zap(x1, y1, z1, x2, y2, z2) {
      const e = X.nearest(x2, z2, 1, 1.5)[0] || { x: x2, z: z2, r: 0.4 };
      const w = X.wings({ span: 2.2, c: 0xffd080, e: HOT, I: 0.9, n: 9 }); X.put(w, 1.2, (k, t) => { w.position.set(e.x, X.eh(e) + 1.2, e.z - 0.2); w.flap(0.4 * (1 - X.ease.out(X.seg(t, 0, 0.4))), 0); w.mat.uniforms.uA && (w.mat.uniforms.uA.value = 1 - X.seg(k, 0.75, 1)); });
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 12, 1, true), X.solid({ c: 0xd0a040, e: GOLD, metal: 1, rimK: 1.5, I: 1.3, side: THREE.DoubleSide }));
      X.put(horn, 1, (k, t) => { horn.position.set(e.x - 0.5, X.eh(e) + 2.1, e.z); horn.rotation.z = -1.2; horn.scale.setScalar(X.ease.back(X.seg(t, 0, 0.2))); });
      X.stamp('Ⅹ', e.x, e.z, 0.9, { c: 0xa07010, e: HOT, life: 1 }); X.pillar(e.x, e.z, 0.45, 5, { c: 0xffb040, e: HOT, I: 1.1, life: 0.45, rim: 1, core: 0.7, flow: -6, grow: 0.05 });
    }
  };

  /* XXI 世界:四角星座框與世界輪合起,怪與子彈凍住(冷色透鏡 + 停住的星座線) */
  A.world = { cast() {
    const h = X.hero();
    X.circle(h.x, h.z, 5, { c: 0x2a3a90, e: 0xe0e8ff, I: 0.9, n: 4, k: 1, runes: '♉♌♏♒♉♌♏♒♉♌', spin: 0.15, life: 1.8, open: 0.3, close: 0.4, rings: 2, tick: 1 });
    const pts = X.circlePts(h.x, h.z, 4.2, 4, Math.PI / 4).map(p => V3(p.x, 2.2, p.z)); pts.push(pts[0].clone()); constel(pts, { c: 0x8aa0ff, life: 1.6 });
    X.lens(h.x, 1.2, h.z, 4.5, 1.6, 0.5); X.nearest(h.x, h.z, 12).forEach(e => X.mark(e, '⏸', { c: SKY, e: 0xffffff, life: 1.5, s: 0.45 }));
  } };

  /* 帝王權杖:權杖砸地形成方形雕紋,第二拍由杖頂選出的元素擴成推擊波(兩段材質不同) */
  A.tScepter = { cast() {
    const h = X.hero();
    X.ground(h.x, h.z, 2, 0, { c: 0xa07030, e: 0xffd090, d: 0x100a04, I: 1.1, life: 1.4, hold: 0.5 });
    X.circle(h.x, h.z, 2.2, { c: 0x7a5010, e: HOT, I: 1, n: 4, k: 1, runes: '♔♔♔♔♔♔♔♔♔♔', life: 1.2, rings: 2, open: 0.08 });
    X.later(0.35, () => { const p = X.hero(), C = [[FIRE, 0xffd080, 0], [0x4ab0ff, 0xf0faff, 1], [0x6a80ff, 0xffffff, 1]][Math.floor(Math.random() * 3)];
      X.shock(p.x, p.z, 3.6, { c: C[0], e: C[1], I: 1.3, life: 0.45, w: 0.09, ds: 1 }); X.ground(p.x, p.z, 3, C[2], { c: C[0], e: C[1], d: 0x040408, I: 0.8, life: 1, hold: 0.4 }); X.ring(p.x, 0.5, p.z, { n: 18, speed: 6, c: C[1], c1: C[0], I: 1.8, size: 0.06, shape: 'spark', life: 0.4, stretch: 1.5 }); });
  } };

  /* 玫瑰溫室:藤蔓王冠形成矮溫室輪廓,被定身的怪腳下生根,三顆愛心由玫瑰花架彈出 */
  A.tGarden = {
    cast() { const h = X.hero(); const dome = new THREE.Mesh(new THREE.SphereGeometry(2.4, 24, 12, 0, TAU, 0, Math.PI / 2), X.energy({ c: 0x3a8a40, e: 0xffd0e0, I: 0.4, rim: 2, core: 0.05, flow: 1, ns: 4, band: 1 })); dome.position.set(h.x, 0, h.z);
      X.put(dome, 2.2, (k, t) => { dome.scale.set(1, X.ease.back(X.seg(t, 0, 0.35)), 1); dome.material.uniforms.uDis.value = X.seg(t, 1.8, 2.2); });
      X.ringRise(h.x, h.z, 2.2, { n: 24, c: 0xffa0c0, c1: 0x3a8a40, I: 1.6, size: 0.12, shape: 'feather', up: 0.8, life: 1.4, turb: 0.5 }); },
    hit(e) { X.spikes(X.circlePts(e.x, e.z, 0.35, 5, Math.random()), { c: 0x3a5a20, e: 0x90ff60, h: 0.5, r: 0.05, sides: 4, life: 2, vein: 1 }); },
    puff(x, z) { X.ring(x, 0.8, z, { n: 8, speed: 1.4, c: 0xffc0d8, c1: ROSE, I: 1.8, size: 0.11, shape: 'feather', life: 0.7, vy: 0.6 }); }
  };

  /* 創世之書:微小卷軸翻出金色星圖(大星座盤 + 翻頁的牌),六秒滿段時牌緣連光 */
  A.tGenesis = { cast() {
    const h = X.hero();
    X.circle(h.x, h.z, 3, { c: 0x6a4010, e: 0xfff0c0, I: 1, n: 12, k: 5, runes: '★☉☽✦★☉☽✦★☉', spin: 0.3, life: 2, open: 0.4, close: 0.5, rings: 2 });
    const pts = []; for (let i = 0; i < 8; i++) { const an = i / 8 * TAU; pts.push(V3(h.x + Math.sin(an) * (1.5 + (i % 2) * 0.8), 2.4 + (i % 3) * 0.3, h.z + Math.cos(an) * (1.5 + (i % 2) * 0.8))); } pts.push(pts[0].clone()); constel(pts, { c: GOLD, life: 1.8 });
    for (let i = 0; i < 5; i++) X.later(i * 0.08, () => X.tcard('★', ['0', 'I', 'XVII', 'XIX', 'XXI'][i], { life: 1.2, s: 0.55, follow: (t) => { const p = X.hero(), a = (i - 2) * 0.55 + Math.PI; return { x: p.x + Math.sin(a) * 1.4, y: 2 + t * 0.6, z: p.z + Math.cos(a) * 1.4 }; } }));
    X.aura({ c: GOLD, e: HOT, I: 0.35, life: 6, rise: 0.25, shape: 'star', on: 1, oI: 0.9, shell: false });
  } };

  /* 啟示錄:愚者牌框翻轉成閃現門,前後位置留下紙屑;三次穿透的權杖記號 */
  A.tRevelation = { cast(G, ctx) {
    const s = st('tRevelation'), h = X.hero(); s.sx = h.x; s.sz = h.z;
    X.tcard('0', '0', { x: h.x, z: h.z, y: 1.1, s: 1.8, life: 0.5, flip: 0.15 });
    X.later(0.05, () => { const p = X.hero(); X.tcard('0', '0', { x: p.x, z: p.z, y: 1.1, s: 1.8, life: 0.6, flip: 0.15 }); [s, p].forEach(q => X.burst(q.x != null ? q.x : q.sx, 1, q.z != null ? q.z : q.sz, { n: 16, speed: 3, c: 0xfff0d0, c1: 0xc0a080, I: 1.4, size: 0.12, size1: 0.1, shape: 'shard', life: 0.9, grav: -2, drag: 1.5, turb: 0.6 })); });
    for (let i = 0; i < 3; i++) X.sigil('⚚', h.x, 2.2, h.z, { c: 0xa07010, e: HOT, s: 0.4, life: 3, rise: 0, follow: () => { const p = X.hero(), a = i / 3 * TAU + X.now * 2; return { x: p.x + Math.sin(a) * 0.7, z: p.z + Math.cos(a) * 0.7 }; } });
  } };

  /* 女祭司的冠冕:冠冕落下帶護盾 → 三叉寶冠綻出聖光與定身印 → 冠座送出兩顆愛心 */
  A.tCrown = {
    cast() {
      const crown = new THREE.Group(), m = X.solid({ c: 0xd0a040, e: GOLD, metal: 1, rimK: 1.5, I: 1.3 });
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 24, 1, true), m); crown.add(band);
      for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.35, 6), m); const a = (i - 1) * 0.9; p.position.set(Math.sin(a) * 0.32, 0.22, Math.cos(a) * 0.32); crown.add(p); }
      X.put(crown, 1.6, (k, t) => { const h = X.hero(); crown.position.set(h.x, 4 - 1.8 * X.ease.out(X.seg(t, 0, 0.3)), h.z); crown.rotation.y = t * 1.5; });
      X.aura({ c: 0x6a90ff, e: 0xf0f4ff, I: 0.45, life: 1.6, rise: 0.3, on: 1 });
      X.later(0.6, () => { const h = X.hero(); X.pillar(h.x, h.z, 1.2, 4, { c: 0xffd080, e: HOT, I: 0.7, life: 0.5, rim: 1.5, core: 0.4, flow: -4, grow: 0.08 }); X.circle(h.x, h.z, 3, { c: 0x7a5010, e: HOT, I: 1, n: 3, k: 1, runes: '♛♛♛♛♛♛♛♛♛♛', life: 1, rings: 2 }); });
    },
    hit(e) { X.mark(e, '✝', { c: GOLD, e: HOT, life: 2, s: 0.4 }); },
    puff(x, z) { X.ring(x, 1, z, { n: 10, speed: 1.6, c: 0xffc0d8, c1: ROSE, I: 1.6, size: 0.12, shape: 'feather', life: 0.7 }); }
  };

  /* 鋼鐵戰車:鋼鐵車首突出盾刃(實體楔形),重金屬輪轍;第二次碾擊時輪轍再亮 */
  A.tIron = { cast(G, ctx) {
    const s = st('tIron'), h = X.hero(), a = X.aim(G, ctx); s.sx = h.x; s.sz = h.z;
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 4), X.solid({ c: 0x6a6a78, e: 0xc0d0ff, metal: 1, rimK: 1.4, I: 1.3, vein: 0.5 }));
    X.put(prow, 0.5, (k, t) => { const p = X.hero(); prow.position.set(p.x + Math.sin(a) * 0.8, 0.8, p.z + Math.cos(a) * 0.8); prow.rotation.set(Math.PI / 2, 0, -a, 'YXZ'); prow.rotation.order = 'YXZ'; prow.rotation.y = a; prow.rotation.x = Math.PI / 2; });
    X.later(0.12, () => { const p = X.hero(), L = Math.max(2, Math.hypot(p.x - s.sx, p.z - s.sz)); [-1, 1].forEach(sd => { const it = X.ground((s.sx + p.x) / 2 + Math.cos(a) * sd * 0.55, (s.sz + p.z) / 2 - Math.sin(a) * sd * 0.55, 0.16, 0, { h: L, rot: a, c: 0x8090c0, e: 0xffffff, d: 0x04040a, I: 1.1, life: 1.6, hold: 0.6 }); }); X.later(0.5, () => X.shock(p.x, p.z, 1.6, { c: SKY, e: 0xffffff, I: 1.1, life: 0.3, w: 0.08, dist: false })); });
  } };

  /* 隱者之輪:提燈藏入命運輪影中;結束時輪緣亮起一次滿段提示 */
  A.tHidden = { cast() {
    const wheel = X.circleMat({ c: 0x3a2a60, e: 0xc8b8ff, I: 0.7, n: 8, k: 3, rings: 2, runes: 'ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ', spin: 0.8 }), wm = new THREE.Mesh(X.plane(), wheel);
    X.put(wm, 2.2, (k, t) => { const h = X.hero(); wm.position.set(h.x, 0.1, h.z); wm.scale.setScalar(2.6); wheel.uniforms.uRev.value = X.seg(t, 0, 0.3); wheel.uniforms.uOut.value = X.seg(t, 1.9, 2.2); });
    X.aura({ c: 0x3a4a80, e: 0xb0c0ff, I: 0.3, life: 2, rise: 0.5, up: 0.5, shape: 'smoke', ps: 0.5, pI: 0.35, on: 0, orbit: false });
    X.later(2, () => { const h = X.hero(); X.shock(h.x, h.z, 1.6, { c: GOLD, e: HOT, I: 1.4, life: 0.35, w: 0.1, dist: false }); X.sigil('⚅', h.x, 2.2, h.z, { c: 0xc08a20, e: HOT, s: 0.8, life: 0.8 }); });
  } };

  /* 誓約之戒:雙人玫瑰戒環打開成扇形誓約波,中招的小怪掛交叉愛心印 */
  A.tVow = {
    slash(o) { const h = X.hero(), a = o && o.ang != null ? o.ang : h.a;
      [0, 1].forEach(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 28), X.solid({ c: i ? 0xd0a040 : 0xc0c0d0, e: ROSE, metal: 1, rimK: 1.5, I: 1.3 })); X.put(r, 0.6, (k, t) => { const p = X.hero(); r.position.set(p.x + Math.sin(a) * 0.7 + (i ? 0.12 : -0.12), 1.3, p.z + Math.cos(a) * 0.7); r.rotation.set(0.3, a + (i ? 0.6 : -0.6) + t * 4, 0, 'YXZ'); r.scale.setScalar(1 + k * 2); }); });
      for (let i = 0; i < X.n(22); i++) { const an = a + (Math.random() - 0.5) * 1.5, sp = 3 + Math.random() * 3; X.p({ x: h.x, y: 1, z: h.z, vx: Math.sin(an) * sp, vy: 0.4, vz: Math.cos(an) * sp, life: 0.7, c: 0xffc0d8, c1: ROSE, I: 1.8, size: 0.12, size1: 0.07, shape: 'feather', drag: 1.6, turb: 0.4 }); } },
    hit(e) { X.mark(e, '⚔', { c: ROSE, e: HOT, life: 3, s: 0.45 }); }
  };

  /* 命運逆轉:巨型命運輪(地面)反轉,輪心出重擊波;攻擊增幅留金獅冠 */
  A.tReverse = { cast() {
    const h = X.hero();
    X.circle(h.x, h.z, 3.2, { c: 0x6a3aa0, e: 0xffe8b0, I: 1, n: 8, k: 3, runes: 'ⅩⅨⅧⅦⅥⅤⅣⅢⅡⅠ', spin: -2.2, life: 1.4, open: 0.2, close: 0.4, rings: 2 });
    X.shock(h.x, h.z, 3.4, { c: VIO, e: HOT, I: 1.4, life: 0.45, w: 0.08, ds: 1.2 });
    X.sigil('♌', h.x, 2.4, h.z, { c: 0xc08010, e: HOT, s: 0.9, life: 6, rise: 0, follow: () => X.hero() });
    X.aura({ c: 0xff9a20, e: HOT, I: 0.3, life: 6, rise: 0.3, shape: 'ember', on: 1, oI: 0.9, shell: false });
  } };

  /* 業力天秤:天秤雙盤 0.5 秒高低相反蓄勢,砝碼落下觸發審判圈;五秒反彈光 */
  A.tKarma = { cast() {
    const h = X.hero(), g = new THREE.Group(), m = X.solid({ c: 0xc0a060, e: GOLD, metal: 1, rimK: 1.5, I: 1.3 });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.06, 0.06), m); g.add(beam);
    const pans = [-1, 1].map(sd => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.2, 0.08, 16), m); p.position.set(sd * 1.1, -0.5, 0); g.add(p); return p; });
    const wt = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), X.solid({ c: 0x3a3040, e: 0xffa040, metal: 0.8, I: 1.2 }));
    if (!X.M) X.put(g, 1.1, (k, t) => { g.position.set(h.x, 3, h.z); const tilt = Math.sin(t * 10) * 0.4 * (1 - X.seg(t, 0.4, 0.5)); beam.rotation.z = tilt; pans.forEach((p, i) => { p.position.y = -0.5 + (i ? 1 : -1) * tilt * 1.1; }); });
    X.put(wt, 0.55, (k, t) => { wt.position.set(h.x, 6 - 5.7 * X.ease.in(X.seg(t, 0.25, 0.52)), h.z); wt.rotation.y = t * 4; });
    X.later(0.52, () => { X.circle(h.x, h.z, 6, { c: 0x7a5010, e: HOT, I: 1, n: 2, k: 1, runes: '⚖⚖⚖⚖⚖⚖⚖⚖⚖⚖', spin: 0.3, life: 1.2, open: 0.1, rings: 2 }); X.wave(h.x, h.z, 0.8, 0.5, 0.6); X.shake(0.25); X.aura({ c: 0xffb040, e: HOT, I: 0.35, life: 5, rise: 0.2, shape: 'ring', on: 1, oI: 0.8, shell: false }); });
  } };

  /* 死神之鐮:黑鐮回旋投擲,去程紫、回程銀(兩色軌跡),擊殺時靈魂光絲回流 */
  A.tReaper = {
    bullet(b) { const s = st('tReaper'); s.n = 0; const f = X.ofB(b, 1); const scy = new THREE.Mesh(X.crescentGeo ? X.crescentGeo(0.7, 0.18) : new THREE.TorusGeometry(0.5, 0.06, 6, 20, Math.PI), X.solid({ c: 0x2a2030, e: 0xc080ff, metal: 1, rimK: 1.8, I: 1.3, side: THREE.DoubleSide }));
      /* 飛出去的鐮刀只有一把:大鐮刀在 04u8b 畫,這裡的小彎刃(以前因為算式沒給弧度,本來就畫不出來)不再放進場景 */
      if (!X.M) X.put(scy, 1.8, (k, t) => { const p = f(); if (!p) { scy.visible = false; return; } scy.position.copy(p); scy.rotation.set(-Math.PI / 2, 0, -t * 16); });
      const sx = b.x, sz = b.z; X.trail((t) => { const p = f(); return p; }, { w: 0.45, c: 0x5a20a0, core: 0xe0c0ff, I: 1.4, dur: 0.14, life: 1.8, cw: 5, fill: 0.5, n: 16, wk: (t) => 1 }); },
    hit(e) { X.ring(e.x, X.eh(e), e.z, { n: 8, speed: 2.4, c: 0xd8b0ff, c1: DARK, I: 1.8, size: 0.06, shape: 'shard', life: 0.4 }); if (e.hp <= 0) X.toHero(e.x, X.eh(e), e.z, { n: 4, jit: 0.4, c: 0xa080ff, e: 0xf0e8ff, I: 2 }); }
  };

  /* 平衡:雙杯護盾先成形(細緣藍殼),天平傾轉引塔雷沿範圍落下 */
  A.tBalance = {
    cast() { X.aura({ c: 0x4a80ff, e: 0xe0f0ff, I: 0.45, life: 1.4, rise: 0.2, on: 2, oI: 1.2 }); const h = X.hero(); X.sigil('⚖', h.x, 2.6, h.z, { c: 0x8090c0, e: 0xffffff, s: 1, life: 0.7 }); },
    zap(x1, y1, z1, x2, y2, z2) { X.bolt(V3(x2 - 0.3, 6.5, z2 + 0.2), V3(x2, 0.2, z2), { life: 0.22, w: 0.08, branches: 2, c: 0x6a80ff, core: 0xffffff, I: 2.2 }); }
  };

  /* 絞首台:倒懸繩陣先束住周圍(地上一圈垂繩),第二拍十字交錯黑鐮切出;斬殺落黑羽 */
  A.tGallows = {
    cast() { const h = X.hero(); X.nearest(h.x, h.z, 8, 3.2).forEach(e => X.chain(() => V3(e.x, 4, e.z), () => (e.hp > 0 ? V3(e.x, X.eh(e) + 0.2, e.z) : V3(e.x, 0.5, e.z)), { life: 0.8, n: 10, c: 0x5a4030, e: 0xc080ff, sag: 0 }));
      X.circle(h.x, h.z, 3, { c: 0x3a1a50, e: 0xe0c0ff, I: 0.9, n: 4, k: 1, runes: '✝✝✝✝✝✝✝✝✝✝', spin: 0.4, life: 1.4, rings: 2 }); },
    slash(o) { const h = X.hero(); [0, 1].forEach(i => X.sweep((t) => { if (t > 0.3) return null; const a = (i ? 1 : -1) * (t / 0.3) * TAU * 0.6 + i * Math.PI / 2, r0 = 0.6, r1 = 3.2; return [V3(h.x + Math.sin(a) * r0, 1, h.z + Math.cos(a) * r0), V3(h.x + Math.sin(a) * r1, 1, h.z + Math.cos(a) * r1)]; }, { c: 0x5a20a0, core: 0xe8d8ff, I: 1.6, dur: 0.18, life: 0.5, cw: 6, fill: 0.3, edge: 1.6 })); },
    hit(e) { if (e.hp <= 0 || e.hp / (e.maxHp || 1) < 0.2) X.burst(e.x, X.eh(e) + 0.5, e.z, { n: 10, speed: 2, c: 0x2a2030, c1: 0x8a50ff, I: 1, size: 0.14, shape: 'feather', life: 1, grav: -1.5, turb: 0.5 }); }
  };

  /* 巴別塔崩塌:塔的剪影從天上坍成黑金符石,真實全場傷害時各怪腳下爆暗炎 */
  A.tBabel = {
    cast() { const h = X.hero(), g = new THREE.Group(), m = X.solid({ c: 0x2a2030, e: 0xffb040, metal: 0.3, rimK: 1.2, I: 1.1, vein: 1.4 });
      const blocks = []; for (let i = 0; i < 7; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.9 - i * 0.1, 1 - i * 0.1, 0.7, 8), m); b.position.set(0, 4 + i * 0.7, -3); g.add(b); blocks.push({ b, v: V3((Math.random() - 0.5) * 3, 0, (Math.random() - 0.5) * 3), r: Math.random() * 3 }); }
      g.position.set(h.x, 0, h.z);
      if (!X.M) X.put(g, 1.4, (k, t) => { blocks.forEach((q, i) => { if (t > 0.1 + i * 0.03) { const dt = t - 0.1 - i * 0.03; q.b.position.x = q.v.x * dt; q.b.position.z = -3 + q.v.z * dt; q.b.position.y = 4 + i * 0.7 - 6 * dt * dt; q.b.rotation.set(q.r * dt, 0, q.r * dt * 0.7); } }); m.uniforms.uDis.value = X.seg(t, 1, 1.4); });
      X.aura({ c: 0xffb040, e: HOT, I: 0.35, life: 2, rise: 0.2, on: 1, oI: 1, shell: true }); },
    hit(e) { X.pillar(e.x, e.z, 0.4, 2.2, { c: 0x3a0a50, e: 0xff6020, I: 1, life: 0.6, rim: 1.2, core: 0.8, flow: 6, grow: 0.08 }); X.ground(e.x, e.z, 0.7, 4, { c: 0x6a1a8a, e: 0xff8040, d: 0x020004, I: 1, life: 1, hold: 0.4 }); }
  };

  /* 日蝕:日輪背後月輪慢慢掩日,低亮火霧附著範圍;節奏脈動對齊每次火傷 */
  A.tEclipse = {
    zone(z) { const life = z.life || 4;
      const sun = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), X.energy({ c: FIRE, e: 0xffd080, I: 1.1, rim: 1, core: 1, flow: 3 })), moon = new THREE.Mesh(new THREE.SphereGeometry(1.02, 24, 16), X.solid({ c: 0x0a0810, e: 0xff7030, metal: 0.2, rimK: 3, I: 1 }));
      X.put(sun, life, (k, t) => { sun.position.set(z.x, 4.5, z.z - 2.5); sun.scale.setScalar(1.2 * X.ease.out(X.seg(t, 0, 0.4)) * (1 - X.seg(t, life - 0.3, life))); });
      X.put(moon, life, (k, t) => { moon.position.set(z.x + 2.4 * (1 - X.ease.inOut(X.seg(t, 0, 1.6))), 4.5, z.z - 2.4); moon.scale.setScalar(1.2 * (1 - X.seg(t, life - 0.3, life))); });
      X.ground(z.x, z.z, z.r || 4.5, 0, { c: 0xa03010, e: 0xffa040, d: 0x0a0202, I: 0.55, life, hold: 0.9, fadeIn: 0.5 }); },
    tick(z) { X.shock(z.x, z.z, (z.r || 4.5) * 0.8, { c: FIRE, e: 0xffb060, I: 0.7, life: 0.35, w: 0.05, dist: false }); }
  };

  /* 末日月蝕:黑月降下、時間定格,全場的怪逐一掛月蝕印;恢復的瞬間印記一起裂開 */
  A.tDoom = {
    zone(z) { const h = X.hero(), life = z.life || 1.5;
      const moon = new THREE.Mesh(new THREE.SphereGeometry(1.3, 28, 18), X.solid({ c: 0x08060c, e: 0xa060ff, metal: 0.3, rimK: 3.5, I: 1.2 }));
      X.put(moon, life + 0.3, (k, t) => { moon.position.set(h.x, 6 - 2 * X.ease.out(X.seg(t, 0, 0.5)), h.z - 1.5); moon.rotation.y = t * 0.3; });
      X.lens(h.x, 1.2, h.z, 5, life, 0.45);
      X.nearest(h.x, h.z, 20).forEach((e, i) => X.later(i * 0.05, () => X.mark(e, '◑', { c: VIO, e: 0xf0e0ff, life: life - i * 0.05, s: 0.5 }))); }
  };

  const K = { tBabel: 0.5, tDoom: 0.55, tKarma: 0.55, tGenesis: 0.55, world: 0.55, tReverse: 0.55, tCrown: 0.55 };
  Object.keys(K).forEach(id => { if (A[id]) A[id].k = K[id]; });
});
