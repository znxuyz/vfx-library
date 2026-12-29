/* ============================================
   秘儀地城 · 典藏層:煉金(04u6)
   ☿ 流銀(單卡)、點石成金(組合技)、紅化大成‧不死鳥(大招)
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, TAU = Math.PI * 2;
  const st = (k) => D.state(k);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const cam = () => ArcVfx.G && ArcVfx.G.camera;

  /* ═════════ ☿ 流銀(單卡) ═════════
     主體:一團活的水銀 —— 鏡面金屬球(環境反射、強高光),飛行時拉長、落地時壓扁(彈性),
           身邊跟著幾顆小汞珠,後面拖一條鏡面液態尾巴;每次彈到怪身上濺開銀色液滴與一小灘反光水銀
     節奏:每一跳是一段拋物線(0.12 秒),壓扁 → 彈起 → 拉長,有「Q 彈」的節奏 */
  const chrome = (I) => X.solid({ c: 0xb8c0d0, e: 0x9ab0ff, h: 0xffffff, metal: 1, rimK: 1.0, I: I || 1.4 });
  X.def('quick', {
    cast(G, ctx) {
      const h = X.hero(), s = st('quick'); s.n = 0; s.last = V3(h.x, 0.9, h.z);
      X.circle(h.x, h.z, 1.3, { c: 0x4a5a80, e: 0xe8f0ff, I: 0.9, n: 6, k: 2, runes: '☿☿☿☿☿☿☿☿☿☿', spin: 1.2, life: 0.7, open: 0.12, close: 0.3, rings: 1 });
    },
    zap(x1, y1, z1, x2, y2, z2) {
      const s = st('quick'); if ((s.n = (s.n || 0) + 1) > 8) return;
      const p1 = V3(x1, Math.max(0.6, y1), z1), p2 = V3(x2, Math.max(0.5, y2), z2), Dt = 0.12;
      const g = new THREE.Group(), blob = new THREE.Mesh(new THREE.SphereGeometry(0.4, 22, 16), chrome(1.6)); g.add(blob);
      const sats = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), chrome(1.4)); g.add(m); return m; });
      const dir = p2.clone().sub(p1);
      const at = (k) => p1.clone().lerp(p2, k).add(V3(0, Math.sin(k * Math.PI) * Math.min(1.4, dir.length() * 0.35), 0));
      X.put(g, Dt + 0.02, (k, t) => {
        const f = Math.min(1, t / Dt); g.position.copy(at(f));
        const v = at(Math.min(1, f + 0.05)).sub(at(Math.max(0, f - 0.05)));
        g.lookAt(g.position.clone().add(v));
        const sq = 1 + 0.6 * Math.sin(f * Math.PI); blob.scale.set(1 / Math.sqrt(sq), 1 / Math.sqrt(sq), sq);
        sats.forEach((m, i) => { const an = t * 26 + i * TAU / 3; m.position.set(Math.cos(an) * 0.34, Math.sin(an) * 0.34, -0.2 - i * 0.12); });
      });
      X.trail((t) => (t < Dt ? at(Math.min(1, t / Dt)) : null), { w: 0.14, c: 0x7a8aa8, core: 0xffffff, I: 1.5, dur: 0.12, life: 0.3, cw: 5, fill: 0.9, ns: 3, flow: 4, n: 14 });
      X.later(Dt, () => {
        X.burst(x2, p2.y, z2, { n: 18, speed: 4.5, el: 0.7, elS: 0.9, c: 0xf0f4ff, c1: 0x7a8aa8, I: 1.8, size: 0.06, shape: 'bubble', life: 0.5, grav: -14, drag: 0.6 });
        X.burst(x2, p2.y, z2, { n: 8, speed: 5, c: 0xffffff, c1: 0x9ab0ff, I: 2.6, size: 0.04, shape: 'spark', stretch: 1.2, life: 0.25, drag: 2 });
        X.p({ x: x2, y: p2.y, z: z2, life: 0.1, c: 0xffffff, c1: 0xa8c0ff, I: 2, size: 0.7, size1: 0.2, shape: 'star' });
        /* 一小灘水銀:地上會反光的銀色液面 */
        const pud = new THREE.Mesh(new THREE.CircleGeometry(0.6, 24), X.energy({ c: 0x8a9ab8, e: 0xffffff, I: 0.9, rim: 0.6, core: 0.6, flow: 2, ns: 6, band: 1 })); pud.rotation.x = -Math.PI / 2; pud.position.set(x2, 0.05, z2);
        X.put(pud, 1.2, (k) => { pud.scale.setScalar(0.3 + 1.1 * X.ease.out(Math.min(1, k * 3)) - 0.6 * X.seg(k, 0.5, 1)); pud.material.uniforms.uA.value = 1 - X.seg(k, 0.6, 1); });
        X.shock(x2, z2, 0.9, { c: 0x8aa0c8, e: 0xffffff, I: 1.1, life: 0.25, w: 0.1, dist: false });
      });
    },
    hit(e) { }
  });

  /* ═════════ 點石成金(組合技) ═════════
     主體:熔金酊劑之槍 —— 一支細長的金色結晶長槍(金屬 + 內部流金),高速貫穿,
           身後拖金色光尾與金幣星屑;被貫穿的怪全身爬滿金紋、被「點成金」一瞬間,噴出旋轉的金幣
     節奏:0.4 秒直線貫穿(每穿一隻「叮」一下金光)→ 金幣噴發、落地彈跳(0.8 秒)→ 地上熔金路慢慢冷卻
     材質:拋光黃金(強烈高光)、熔金流動、金幣 */
  const goldM = (I) => X.solid({ c: 0xd8a020, e: 0xffd060, h: 0xfff8e0, metal: 1, rimK: 1.2, I: I || 1.4, vein: 0.6, ns: 3 });
  const coinG = () => { const g = new THREE.CylinderGeometry(0.13, 0.13, 0.03, 16); g.rotateX(Math.PI / 2); return g; };
  X.def('alMidas', {
    bullet(b) {
      const s = st('alMidas'); s.b = b; s.p0 = { x: b.x, z: b.z }; s.done = {};
      const a = Math.atan2(b.vx, b.vz);
      const g = new THREE.Group();
      const lance = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), goldM(1.6)); lance.scale.set(0.35, 0.35, 2.6); g.add(lance);
      const halo = new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), X.energy({ c: 0xffa010, e: 0xfff4c0, I: 1.1, rim: 1.4, core: 0.2, flow: 6, side: THREE.BackSide })); halo.scale.set(0.6, 0.6, 3.2); g.add(halo);
      g.rotation.y = a;
      X.put(g, 1.2, (k, t) => {
        if (b.dead || s.end) { g.visible = false; return; }
        g.position.set(b.x, 0.9, b.z); lance.rotation.z = t * 14;
        if (Math.random() < 0.9) X.p({ x: b.x, y: 0.9, z: b.z, vx: (Math.random() - 0.5) * 1.5, vy: (Math.random() - 0.2) * 1.5, vz: (Math.random() - 0.5) * 1.5, life: 0.6, c: 0xfff0b0, c1: 0xc08010, I: 2.4, size: 0.09, shape: Math.random() < 0.5 ? 'ring' : 'star', grav: -2, drag: 1 });
      });
      X.trail(() => (b.dead || s.end ? null : V3(b.x, 0.9, b.z)), { w: 0.28, c: 0xd08a10, core: 0xfff4d0, I: 1.8, dur: 0.25, life: 1.2, cw: 7, fill: 0.6, ns: 4, flow: 8, n: 20 });
      const h = X.hero();
      X.circle(h.x, h.z, 1.6, { c: 0x8a6010, e: 0xfff0b0, I: 1.0, n: 6, k: 2, runes: '☉☉☉☉☉☉☉☉☉☉', spin: 0.8, life: 0.9, open: 0.12, close: 0.35, rings: 1 });
    },
    end(b) {
      const s = st('alMidas'); if (s.end) return; s.end = X.now;
      const p0 = s.p0 || { x: b.x, z: b.z }, L = Math.hypot(b.x - p0.x, b.z - p0.z), a = Math.atan2(b.x - p0.x, b.z - p0.z);
      X.ground((p0.x + b.x) / 2, (p0.z + b.z) / 2, 0.5, 2, { h: L + 0.6, rot: a, c: 0xffa020, e: 0xfff0b0, d: 0x1a0e02, I: 1.3, life: 1.8, hold: 0.45 });
      X.p({ x: b.x, y: 0.9, z: b.z, life: 0.16, c: 0xfff4d0, c1: 0xffa020, I: 2, size: 1, size1: 0.3, shape: 'star' });
    },
    hit(e) {
      const s = st('alMidas'); s.done = s.done || {};
      const y = X.eh(e), r = (e.r || 0.5) * 1.3;
      /* 點成金:金色外殼從腳往上溶解出現,再從上往下退掉 */
      const sh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), X.energy({ c: 0xffb020, e: 0xfff4d0, I: 1.1, rim: 1.2, core: 0.35, flow: 3, ns: 5, band: 1.2 }));
      X.put(sh, 0.8, (k) => { sh.position.set(e.x, y * 0.8, e.z); sh.scale.set(r, r * 1.2, r); sh.material.uniforms.uDis.value = k < 0.25 ? 1 - k / 0.25 : X.seg(k, 0.5, 1); });
      X.p({ x: e.x, y, z: e.z, life: 0.14, c: 0xffffff, c1: 0xffd060, I: 2.4, size: 1, size1: 0.3, shape: 'star' });
      X.shock(e.x, e.z, 1.1, { c: 0xffb020, e: 0xfff4d0, I: 1.4, life: 0.3, w: 0.1, dist: false });
      /* 金幣:旋轉、拋起、落地彈一下 */
      for (let i = 0; i < X.n(5); i++) {
        const c = new THREE.Mesh(coinG(), goldM(1.5)), an = Math.random() * TAU, sp = 1.5 + Math.random() * 2;
        let vx = Math.sin(an) * sp, vz = Math.cos(an) * sp, vy = 3 + Math.random() * 2.5, px = e.x, py = y, pz = e.z;
        const spin = V3(Math.random() * 20, Math.random() * 20, 0);
        X.put(c, 1.1, (k, t, dt) => {
          vy -= 14 * dt; px += vx * dt; py += vy * dt; pz += vz * dt;
          if (py < 0.08) { py = 0.08; vy = Math.abs(vy) * 0.35; vx *= 0.6; vz *= 0.6; }
          c.position.set(px, py, pz); c.rotation.set(t * spin.x, t * spin.y, 0);
          c.material.uniforms.uA.value = 1 - X.seg(k, 0.75, 1);
          if (Math.random() < 0.15) X.p({ x: px, y: py, z: pz, life: 0.3, c: 0xffffff, c1: 0xffd060, I: 2.4, size: 0.12, shape: 'star' });
        });
      }
    }
  });

  /* ═════════ 紅化大成 · 不死鳥(大招) ═════════
     主體:化身不死鳥 —— 英雄背上張開巨大的火焰羽翼、身後拖三條長長的火尾羽,
           整個人裹在一層火焰能量殼裡往前衝;路上留下燃燒的火路(熱浪、火舌、餘燼)
     節奏:0.15 秒點燃展翅 → 0.45 秒衝刺(翅膀大力拍)→ 盡頭:羽翼完全張開炸成漫天火羽、兩道火環、
           涅槃法陣亮起 → 5 秒內頭上一圈金色重生光環(慢慢轉)
     材質:火羽(羽毛貼圖 + 流動火紋)、火焰殼、焦土 */
  X.def('alRubedo3', {
    cast(G, ctx) {
      const s = st('alRubedo3'), h = X.hero(), a = X.aim(G, ctx);
      Object.assign(s, { sx: h.x, sz: h.z, a, boom: 0 });
      const RED = 0xe02000, GOLD = 0xffc040;
      const wg = X.wings({ c: 0xa01000, e: 0xffd060, I: 1.35, n: 12, span: 4.6 }), wr = new THREE.Group(); wr.add(wg); wr.rotation.order = 'YXZ';
      const shellM = X.energy({ c: 0xff4000, e: 0xffe0a0, I: 0.9, rim: 1.5, core: 0.2, flow: 5, ns: 3 }), shell = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 16), shellM);
      shell.scale.set(1, 1.1, 1.5);
      const g = new THREE.Group(); g.add(wr, shell);
      X.put(g, 1.15, (k, t) => {
        const p = X.hero(); g.position.set(p.x, 0.95, p.z); g.rotation.y = a;
        wr.position.set(0, 0.35, -0.25); wr.rotation.set(-0.5, 0, 0);
        const open = X.ease.back(X.seg(t, 0, 0.18)), dash = t < 0.6, burst = s.boom ? X.seg(X.now - s.boom, 0, 0.5) : 0;
        wg.scale.setScalar((0.3 + 0.8 * open) * (1 + burst * 0.5));
        wg.flap(dash ? 0.55 * Math.sin(t * 16) : -0.2 - 0.4 * burst, dash ? 0.1 : 0.25);
        wg.mat.uniforms.uDis.value = X.ease.in(X.seg(burst, 0.2, 1));
        wg.mat.uniforms.uI.value = 1.35 + 0.8 * (1 - burst) * (s.boom ? 1 : 0);
        shellM.uniforms.uA.value = (1 - burst) * Math.min(1, t / 0.15);
        if (dash && Math.random() < 0.9) X.p({ x: p.x + (Math.random() - 0.5) * 0.6, y: 0.8 + Math.random() * 0.6, z: p.z + (Math.random() - 0.5) * 0.6, vx: -Math.sin(a) * 2, vy: 0.8, vz: -Math.cos(a) * 2, life: 0.6, c: 0xffd080, c1: RED, I: 2.2, size: 0.18, size1: 0.08, shape: 'feather', turb: 0.6, drag: 1 });
        if (t > 0.55 && !s.boom) boom();
      });
      /* 三條火尾羽 */
      [-1, 0, 1].forEach(sd => X.trail(() => { if (s.boom) return null; const p = X.hero(); return V3(p.x - Math.sin(a) * 0.6 + Math.cos(a) * sd * 0.35, 0.9 + Math.abs(sd) * 0.15, p.z - Math.cos(a) * 0.6 - Math.sin(a) * sd * 0.35); },
        { w: sd ? 0.16 : 0.26, c: RED, core: 0xfff0b0, I: 1.8, dur: 0.45, life: 1.0, cw: 6, fill: 0.75, ns: 4, flow: 7, n: 26 }));
      X.circle(h.x, h.z, 1.6, { c: 0x901000, e: 0xffd080, I: 1.0, n: 7, k: 3, runes: '🜂🜂🜂🜂🜂🜂🜂🜂', spin: 1.4, life: 0.7, open: 0.12, close: 0.3, rings: 1 });
      X.heat(h.x, h.z, 1.2, 3, 0.8, 1.4);
      function boom() {
        s.boom = X.now;
        const p = X.hero(), sx = s.sx, sz = s.sz, dx = p.x - sx, dz = p.z - sz, L = Math.max(1.5, Math.hypot(dx, dz)), q = L > 1.5 ? p : X.at(sx, sz, a, 7);
        const ex = q.x, ez = q.z, aa = Math.atan2(ex - sx, ez - sz), LL = Math.hypot(ex - sx, ez - sz);
        /* 火路 */
        X.ground((sx + ex) / 2, (sz + ez) / 2, 0.8, 0, { h: LL + 1, rot: aa, c: 0xff3000, e: 0xffd070, d: 0x120402, I: 2, life: 2.4, hold: 0.6 });
        const road = new THREE.Group();
        X.put(road, 2.0, (k) => {
          for (let i = 0; i < Math.round(4 * X.q() * (1 - k)); i++) { const f = Math.random(); X.p({ x: sx + (ex - sx) * f + (Math.random() - 0.5) * 0.7, y: 0.1, z: sz + (ez - sz) * f + (Math.random() - 0.5) * 0.7, vx: 0, vy: 1.6 + Math.random() * 1.4, vz: 0, life: 0.8, c: 0xffc060, c1: 0xff1800, I: 2.2, size: 0.3, size1: 0.06, shape: 'dot', turb: 0.3, drag: 0.8 }); }
        });
        for (let i = 0; i < 3; i++) X.heat(sx + (ex - sx) * (i + 0.5) / 3, sz + (ez - sz) * (i + 0.5) / 3, 0.9, 2.5, 2.0, 1.2);
        /* 盡頭爆開 */
        X.burst(ex, 1.2, ez, { n: 50, speed: 6, el: 0.5, elS: 1.4, c: 0xffd080, c1: RED, I: 2.4, size: 0.22, size1: 0.1, shape: 'feather', life: 1.4, grav: -1.5, drag: 1.3, turb: 0.6 });
        X.burst(ex, 0.8, ez, { n: 60, speed: 9, el: 0.4, elS: 1, c: 0xfff0c0, c1: RED, I: 3.4, size: 0.06, shape: 'spark', stretch: 1.8, life: 0.6, grav: -8, drag: 1.5 });
        X.shock(ex, ez, 3.4, { c: 0xff4a10, e: 0xffe8b0, I: 1.8, life: 0.5, w: 0.07, ds: 1.4 });
        X.later(0.08, () => X.shock(ex, ez, 5, { c: GOLD, e: 0xfff4d0, I: 1.2, life: 0.6, w: 0.05, ds: 1 }));
        X.circle(ex, ez, 2.6, { c: 0x901000, e: 0xffe0a0, I: 1.1, n: 7, k: 3, runes: '🜍🜂🜍🜂🜍🜂🜍🜂🜍🜂', spin: 0.8, life: 1.6, open: 0.2, close: 0.5, rings: 2 });
        X.pillar(ex, ez, 0.8, 4.5, { c: 0xff3000, e: 0xffe0a0, I: 0.9, life: 0.7, grow: 0.1, widen: 0.8, top: 0.4, rim: 1.4, core: 0.3, flow: 6 });
        X.wave(ex, ez, 1, 0.4, 0.55); X.flash(0xff8030, 0.05); X.bloom(0.5); X.shake(0.32); X.light(ex, ez, 0xff6020, 2.6, 0.4);
        /* 重生光環:5 秒 */
        X.orbits(p.x, 2.1, p.z, { n: 2, r: 0.55, c: GOLD, e: 0xfff4d0, I: 1.6, life: 5, grow: 0.3, spark: 0.25, sp: 2, tilts: [0.15, -0.15], follow: () => X.hero() });
      }
    },
    hit(e) {
      const y = X.eh(e);
      X.p({ x: e.x, y, z: e.z, life: 0.14, c: 0xfff4d0, c1: 0xff6020, I: 2.2, size: 0.9, size1: 0.3, shape: 'star' });
      X.burst(e.x, y, e.z, { n: 8, speed: 4, c: 0xffe0a0, c1: 0xff3000, I: 2.6, size: 0.05, shape: 'spark', stretch: 1.3, life: 0.3, drag: 2 });
    }
  });
});
