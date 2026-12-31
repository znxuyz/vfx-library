/* ============================================
   秘儀地城 · 典藏層:易經(04u3)
   ☳ 震(單卡)、蒸汽大爆炸(組合技)、九天玄雷巨捲風(大招)
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, TAU = Math.PI * 2;
  const st = (k) => D.state(k);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const cam = () => ArcVfx.G && ArcVfx.G.camera;

  /* ═════════ ☳ 震(單卡) ═════════
     主體:化身為雷 —— 起點浮出巨大的 ☳ 卦,人化成一道折線閃電穿過怪群,
           路徑燒出藍白的電灼痕;衝完一拍,每隻怪頭上各劈下一道天雷
     節奏:0.12 秒衝刺(極快、帶殘影)→ 0.1 秒停頓 → 落雷逐一劈下(0.06 秒間隔,斷奏)
     材質:高壓電弧(抖動的條帶、分岔)、電灼地面、卦象發光字 */
  X.def('zhen', {
    cast(G, ctx) {
      const s = st('zhen'), h = X.hero(), a = X.aim(G, ctx);
      Object.assign(s, { sx: h.x, sz: h.z, a, n: 0 });
      const gm = X.glyphMat('☳', { c: 0x4a7aff, e: 0xf0f6ff, I: 2.2 }), gp = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), gm);
      X.put(gp, 0.7, (k) => { gp.position.set(h.x, 2.2 + k * 0.6, h.z); if (cam()) gp.quaternion.copy(cam().quaternion); gp.scale.setScalar(1.6 + k * 0.8); gm.uniforms.uA.value = Math.sin(Math.min(1, k * 1.4) * Math.PI); });
      X.circle(h.x, h.z, 1.4, { c: 0x2a4ac0, e: 0xd8e8ff, I: 1.1, n: 8, k: 3, runes: '☳☳☳☳☳☳☳☳', spin: 2, life: 0.6, open: 0.08, close: 0.25, rings: 1 });
      X.trail(() => { const p = X.hero(); return V3(p.x, 0.9, p.z); }, { w: 0.45, c: 0x2a5aff, core: 0xf4f8ff, I: 2, dur: 0.22, life: 0.45, cw: 10, fill: 0.6, ns: 8, flow: 10, n: 18 });
      X.bolt(V3(h.x, 0.9, h.z), V3(h.x, 0.9, h.z), { from: () => V3(s.sx, 0.9, s.sz), to: () => { const p = X.hero(); return V3(p.x, 0.9, p.z); }, life: 0.32, w: 0.12, branches: 4, flick: 0.04, jag: 0.7 });
      /* 電灼痕 + 衝刺途中劈哩啪啦的電火花 */
      X.later(0.14, () => {
        const p0 = X.hero(), moved = Math.hypot(p0.x - s.sx, p0.z - s.sz), p = moved > 1.5 ? p0 : X.at(s.sx, s.sz, s.a, 4);
        const dx = p.x - s.sx, dz = p.z - s.sz, L = Math.max(1, Math.hypot(dx, dz)), aa = Math.atan2(dx, dz);
        /* 通電的路徑:0.8 秒內沿路一直竄小電弧 */
        const arcs = new THREE.Group(); let nx = 0;
        X.put(arcs, 0.9, (k, t) => {
          if (t < nx) return; nx = t + 0.07;
          const k1 = Math.random(), k2 = Math.min(1, k1 + 0.1 + Math.random() * 0.2);
          X.bolt(V3(s.sx + dx * k1, 0.15, s.sz + dz * k1), V3(s.sx + dx * k2 + (Math.random() - 0.5), 0.3 + Math.random() * 0.6, s.sz + dz * k2 + (Math.random() - 0.5)), { life: 0.12, w: 0.05, branches: 1, c: 0x5a80ff, core: 0xffffff, I: 2.6, jag: 0.35 });
        });
        X.ground(s.sx + dx / 2, s.sz + dz / 2, 0.7, 0, { h: L + 0.8, rot: aa, c: 0x3a7aff, e: 0xe8f0ff, d: 0x04060e, I: 2.4, life: 1.4, hold: 0.5 });
        for (let i = 0; i < X.n(24); i++) { const k = Math.random(); X.p({ x: s.sx + dx * k, y: 0.2 + Math.random() * 0.8, z: s.sz + dz * k, vx: (Math.random() - 0.5) * 4, vy: Math.random() * 3, vz: (Math.random() - 0.5) * 4, life: 0.35, c: 0xffffff, c1: 0x4a7aff, I: 3.4, size: 0.04, shape: 'spark', stretch: 1.6, grav: -6, drag: 2 }); }
        X.heat(s.sx + dx / 2, s.sz + dz / 2, 0.8, 2, 0.6, 0.8);
      });
    },
    hit(e, info) {
      const s = st('zhen'), y = X.eh(e);
      if (info && info.amt != null && info.amt <= 10) {
        /* 落雷:從上空劈到牠頭上 */
        const top = V3(e.x + (Math.random() - 0.5) * 1.2, 7.5, e.z + (Math.random() - 0.5) * 1.2);
        X.bolt(top, V3(e.x, 0.2, e.z), { life: 0.22, w: 0.16, branches: 3, flick: 0.035, c: 0x5a80ff, core: 0xffffff, I: 3.2 });
        X.shock(e.x, e.z, 1.3, { c: 0x4a70ff, e: 0xf0f4ff, I: 1.6, life: 0.3, w: 0.09, dist: false });
        X.burst(e.x, 0.3, e.z, { n: 14, speed: 5, el: 0.8, c: 0xffffff, c1: 0x5a80ff, I: 3.2, size: 0.04, shape: 'spark', stretch: 1.5, life: 0.35, grav: -9, drag: 2 });
        X.p({ x: e.x, y: y + 0.3, z: e.z, life: 0.12, c: 0xffffff, c1: 0x8aa8ff, I: 2.4, size: 1.2, size1: 0.3, shape: 'star' });
        X.light(e.x, e.z, 0x8ab0ff, 2, 0.15);
      } else {
        X.burst(e.x, y, e.z, { n: 10, speed: 4, el: 0.4, c: 0xf0f4ff, c1: 0x4a70ff, I: 3, size: 0.04, shape: 'spark', stretch: 1.4, life: 0.3, drag: 2 });
        X.p({ x: e.x, y, z: e.z, life: 0.1, c: 0xffffff, c1: 0x6a90ff, I: 2.2, size: 0.8, size1: 0.2, shape: 'star' });
      }
    }
  });

  /* ═════════ 蒸汽大爆炸(組合技) ═════════
     主體:水與火在目標處相撞 —— 一紅一藍兩道太極螺旋捲進中心,炸成白色蒸汽穹頂,
           蒸汽蕈狀往上翻滾、地面沸騰冒泡,強烈熱浪扭曲畫面
     節奏:爆(0~0.15)→ 翻滾上升的蒸汽(1.5 秒)→ 燙傷期間地面一直冒出小蒸汽噴口(3 秒)
     材質:半透明翻滾的蒸汽(柔和、不刺眼)、沸水面、熱浪 */
  X.def('iSteam', {
    cast(G, ctx) {
      const h = X.hero(), a = X.aim(G, ctx), c = X.at(h.x, h.z, a, 4);
      const RED = 0xff4a20, BLUE = 0x3aa0ff, STEAM = 0xdfe8f0;
      /* 太極雙螺旋 */
      [[RED, 0], [BLUE, Math.PI]].forEach(([col, ph]) => {
        X.trail((t) => {
          const k = Math.min(1, t / 0.5), an = ph + k * TAU * 1.25, r = 2.4 * (1 - X.ease.out(k)) + 0.2;
          return V3(c.x + Math.sin(an) * r, 0.5 + 0.4 * Math.sin(k * Math.PI), c.z + Math.cos(an) * r);
        }, { w: 0.22, c: col, core: 0xffffff, I: 1.8, dur: 0.25, life: 0.6, cw: 8, fill: 0.7, ns: 5, flow: 5, n: 20 });
      });
      X.circle(c.x, c.z, 2.4, { c: 0x6a3a8a, e: 0xffe8d0, I: 0.9, n: 8, k: 3, runes: '☵☲☵☲☵☲☵☲☵☲', spin: 0.8, life: 1.6, open: 0.15, close: 0.4, rings: 2 });
      /* 蒸汽穹頂 */
      const dm = X.energy({ c: 0x8aa8c8, e: 0xe8f4ff, I: 0.28, rim: 1.1, core: 0.25, flow: 1.5, ns: 1.8 }), dome = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 22, 0, TAU, 0, Math.PI / 2), dm);
      dome.position.set(c.x, 0, c.z);
      X.put(dome, 0.9, (k) => { const r = 0.4 + 2.2 * X.ease.out(k); dome.scale.set(r, r * 0.8, r); dm.uniforms.uDis.value = X.ease.in(X.seg(k, 0.25, 1)); });
      X.shock(c.x, c.z, 3.2, { c: RED, e: 0xffe0c0, I: 1.4, life: 0.45, w: 0.07, ds: 1.4 });
      X.later(0.05, () => X.shock(c.x, c.z, 3.8, { c: BLUE, e: 0xe0f4ff, I: 1.2, life: 0.5, w: 0.06, ds: 1 }));
      X.burst(c.x, 0.5, c.z, { n: 40, speed: 7, el: 0.5, elS: 1, c: 0xffffff, c1: Math.random() < 0.5 ? RED : BLUE, I: 3, size: 0.05, shape: 'spark', stretch: 1.4, life: 0.45, grav: -8, drag: 2 });
      X.burst(c.x, 0.4, c.z, { n: 30, speed: 4, el: 1, elS: 0.8, c: 0xe0f4ff, c1: 0x6ab8ff, I: 2, size: 0.07, shape: 'bubble', life: 0.7, grav: -12, drag: 1 });
      X.wave(c.x, c.z, 0.7, 0.3, 0.4); X.bloom(0.35); X.shake(0.2); X.light(c.x, c.z, 0xffc0a0, 2, 0.3);
      /* 蒸汽蕈狀雲:往上翻滾的柔和白霧(不刺眼) */
      X.heat(c.x, c.z, 2.3, 4.5, 2.6, 2.2);
      const plume = new THREE.Group();
      X.put(plume, 1.6, (k, t) => {
        const n = Math.round(3 * X.q() * (1 - k * 0.7));
        for (let i = 0; i < n; i++) {
          const an = Math.random() * TAU, r = Math.random() * (0.6 + 1.4 * k);
          X.p({ x: c.x + Math.sin(an) * r, y: 0.3 + t * 1.5, z: c.z + Math.cos(an) * r, vx: Math.sin(an) * 0.8, vy: 1.8 + Math.random(), vz: Math.cos(an) * 0.8, life: 1.3, c: STEAM, c1: 0x5a6a78, I: 0.11, size: 0.8, size1: 2.2, shape: 'smoke', drag: 1.1, turb: 0.5, fadeIn: 0.15 });
        }
      });
      X.ground(c.x, c.z, 2.4, 3, { c: 0xff7a40, e: 0xe8f6ff, d: 0x0a0a10, I: 1.1, life: 3.2, hold: 0.75 });
      /* 燙傷:3 秒內地面隨機冒小蒸汽噴口 */
      const vent = new THREE.Group(); let nx = 0;
      X.put(vent, 3.1, (k, t) => {
        if (t < nx) return; nx = t + 0.18;
        const an = Math.random() * TAU, r = Math.sqrt(Math.random()) * 2.1, x = c.x + Math.sin(an) * r, z = c.z + Math.cos(an) * r;
        for (let i = 0; i < Math.round(4 * X.q()); i++) X.p({ x, y: 0.1, z, vx: (Math.random() - 0.5) * 0.4, vy: 2.4 + Math.random(), vz: (Math.random() - 0.5) * 0.4, life: 0.8, c: STEAM, c1: 0x7a8a98, I: 0.18, size: 0.25, size1: 0.9, shape: 'smoke', drag: 1.5, turb: 0.3 });
        X.p({ x, y: 0.1, z, vx: 0, vy: 0.6, vz: 0, life: 0.5, c: 0xe0f4ff, c1: 0x5ab0ff, I: 1.8, size: 0.12, shape: 'bubble' });
      });
    },
    hit(e) {
      const y = X.eh(e);
      X.p({ x: e.x, y, z: e.z, life: 0.14, c: 0xffffff, c1: 0xff8050, I: 2, size: 0.8, size1: 0.2, shape: 'star' });
    }
  });

  /* ═════════ 九天玄雷巨捲風(大招) ═════════
     主體:通天的雷龍捲 —— 四條螺旋氣流纏成上寬下窄的漏斗,頂上是旋轉的雷雲盤,
           漏斗裡雷光閃竄,每 0.25 秒一道天雷劈進範圍內的怪;地上八卦陣 + 風的漩渦
     節奏:0.4 秒漏斗由地面往上長 → 3 秒持續(雷擊打拍子)→ 0.5 秒漏斗往上散掉
     材質:半透明流動的氣流條帶、碎石被捲起、雷電、扭曲(漏斗周圍的空氣) */
  X.def('iThunder', {
    zone(z) {
      const c = { x: z.x, z: z.z }, R = z.r || 3.4, life = Math.min(4.2, (z.life || 3.5) + 0.3);
      X.circle(c.x, c.z, R, { c: 0x2a3a8a, e: 0xd8e4ff, I: 0.9, n: 8, k: 3, runes: '☰☱☲☳☴☵☶☷☰☱☲☳☴☵☶☷', spin: 0.6, life, open: 0.3, close: 0.5, rings: 2 });
      X.ground(c.x, c.z, R * 1.05, 4, { c: 0x5a7aa8, e: 0xc8e0ff, d: 0x05060c, I: 0.8, life, hold: 0.85 });
      /* 漏斗:四條螺旋 */
      const H = 7.5, N = 56, g = new THREE.Group();
      const mats = [0x8aa8d0, 0x6a88c0, 0xb0c8e8, 0x7a98c8].map((col, i) => X.ribbonMat({ c: col, core: 0xf0f6ff, I: 0.9, flow: 3, ns: 6, cw: 6, fill: 0.55, soft: 0.7 }));
      const strips = mats.map(m => { const s = X.strip(N, m); g.add(s); return s; });
      const core = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 0.35, H, 28, 8, true), X.energy({ c: 0x4a6aa8, e: 0xd8e8ff, I: 0.45, rim: 1.4, core: 0.15, flow: -3, ns: 2.2 }));
      core.position.y = H / 2; g.add(core);
      g.position.set(c.x, 0, c.z);
      X.put(g, life, (k, t) => {
        const grow = X.ease.out(X.seg(t, 0, 0.45)), out = X.seg(t, life - 0.5, life);
        strips.forEach((s, i) => {
          const pairs = [], ks = [];
          for (let j = 0; j < N; j++) {
            const f = j / (N - 1), y = f * H * grow, r = 0.35 + 2.3 * f * f + 0.25 * f;
            const an = i * TAU / 4 + t * 7 - f * 6.5;
            const x = Math.sin(an) * r, zz = Math.cos(an) * r, w = 0.12 + 0.35 * f;
            pairs.push([x, y + w, zz, x, y - w, zz]); ks.push(1);
          }
          s.set(pairs.reverse(), ks);
          s.position.y = out * 3; s.material.uniforms.uA.value = (1 - out) * Math.min(1, t / 0.2);
        });
        core.scale.set(1, grow, 1); core.position.y = H / 2 * grow + out * 3; core.material.uniforms.uA.value = 1 - out;
        /* 捲起的碎石與塵 */
        for (let i = 0; i < Math.round(4 * X.q() * (1 - out)); i++) {
          const an = Math.random() * TAU, r = 0.5 + Math.random() * R;
          X.p({ x: c.x + Math.sin(an) * r, y: 0.1 + Math.random() * 0.5, z: c.z + Math.cos(an) * r, vx: 0, vy: 2.2 + Math.random() * 2, vz: 0, cx: c.x, cz: c.z, swirl: 5, radial: -0.18, life: 1.2,
            c: Math.random() < 0.3 ? 0xd8e4ff : 0x8a8a98, c1: 0x3a3a48, I: Math.random() < 0.3 ? 1.8 : 0.8, size: 0.07, shape: Math.random() < 0.5 ? 'shard' : 'dot' });
        }
      });
      X.heat(c.x, c.z, 2.4, H, life, 0.9);
      /* 雷雲盤 */
      const cm = X.groundMat(4, { c: 0x6a7ab0, e: 0xc0d8ff, d: 0x0a0c18, I: 0.7 }), cloud = new THREE.Mesh(X.plane(), cm);
      cloud.position.set(c.x, H, c.z); cloud.scale.set(9, 1, 9);
      X.put(cloud, life, (k, t) => { cloud.rotation.y = -t * 0.8; cm.uniforms.uA.value = Math.min(1, t / 0.5) * (1 - X.seg(t, life - 0.6, life)); cm.uniforms.uK.value = k; });
      /* 雷擊打拍子 */
      let nx = 0.35;
      const beat = new THREE.Group();
      X.put(beat, life - 0.4, (k, t) => {
        if (t < nx) return; nx = t + 0.25;
        const G = ArcVfx.G, es = (G && G.enemies || []).filter(e => e.hp > 0 && Math.hypot(e.x - c.x, e.z - c.z) < R + 0.5);
        const e = es.length ? es[Math.floor(Math.random() * es.length)] : null;
        const an = Math.random() * TAU, r = Math.random() * R, tx = e ? e.x : c.x + Math.sin(an) * r, tz = e ? e.z : c.z + Math.cos(an) * r;
        X.bolt(V3(c.x + (Math.random() - 0.5) * 3, H, c.z + (Math.random() - 0.5) * 3), V3(tx, 0.3, tz), { life: 0.2, w: 0.14, branches: 3, flick: 0.04, c: 0x6a7aff, core: 0xffffff, I: 3 });
        X.shock(tx, tz, 1.2, { c: 0x5a7aff, e: 0xf0f4ff, I: 1.4, life: 0.28, w: 0.1, dist: false });
        X.burst(tx, 0.3, tz, { n: 10, speed: 5, el: 0.9, c: 0xffffff, c1: 0x5a7aff, I: 3, size: 0.04, shape: 'spark', stretch: 1.4, life: 0.3, grav: -9, drag: 2 });
        X.light(tx, tz, 0x9ab0ff, 2.2, 0.12);
        /* 漏斗裡竄的雷光 */
        const y0 = 1 + Math.random() * 5;
        X.bolt(V3(c.x + Math.sin(an) * 0.8, y0, c.z + Math.cos(an) * 0.8), V3(c.x + Math.sin(an + 1.5) * 1.6, y0 + 1.5, c.z + Math.cos(an + 1.5) * 1.6), { life: 0.15, w: 0.07, branches: 1, c: 0x8aa0ff, core: 0xffffff, I: 2.6 });
      });
      X.wave(c.x, c.z, 0.6, 0.3, 0.5); X.bloom(0.4);
    },
    hit(e) {
      X.p({ x: e.x, y: X.eh(e), z: e.z, life: 0.1, c: 0xffffff, c1: 0x7a90ff, I: 1.8, size: 0.6, size1: 0.2, shape: 'star' });
    }
  });
});
