/* ============================================
   秘儀地城 · 典藏層:干支(04u5)
   辰 蒼龍(單卡)、龍吟鳳鳴(組合技)、寅午戌 十金烏(大招)
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, TAU = Math.PI * 2;
  const st = (k) => D.state(k);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const cam = () => ArcVfx.G && ArcVfx.G.camera;

  /* 會變粗細的管(龍身):每格只改頂點位置,不重建幾何 */
  const tube = (N, S, mat) => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(N * S * 3), nor = new Float32Array(N * S * 3), uv = new Float32Array(N * S * 2), idx = [];
    for (let i = 0; i < N - 1; i++) for (let j = 0; j < S; j++) { const a = i * S + j, b = i * S + (j + 1) % S, c = (i + 1) * S + j, d = (i + 1) * S + (j + 1) % S; idx.push(a, c, b, b, c, d); }
    for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { uv[(i * S + j) * 2] = j / S; uv[(i * S + j) * 2 + 1] = i / (N - 1); }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const m = new THREE.Mesh(g, mat); m.frustumCulled = false;
    const T = new THREE.Vector3(), Nn = new THREE.Vector3(), B = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    m.set = (pts, rad) => {
      for (let i = 0; i < N; i++) {
        const p = pts[i], q = pts[Math.min(N - 1, i + 1)], o = pts[Math.max(0, i - 1)];
        T.copy(q).sub(o).normalize(); if (T.lengthSq() < 1e-6) T.set(0, 0, 1);
        Nn.copy(up).cross(T).normalize(); if (Nn.lengthSq() < 1e-6) Nn.set(1, 0, 0);
        B.copy(T).cross(Nn).normalize();
        const r = rad(i / (N - 1));
        for (let j = 0; j < S; j++) {
          const an = j / S * TAU, cx = Math.cos(an), sy = Math.sin(an), k = (i * S + j) * 3;
          const nx = Nn.x * cx + B.x * sy, ny = Nn.y * cx + B.y * sy, nz = Nn.z * cx + B.z * sy;
          pos[k] = p.x + nx * r; pos[k + 1] = p.y + ny * r; pos[k + 2] = p.z + nz * r;
          nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz;
        }
      }
      g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
    };
    return m;
  };

  /* 龍頭:吻、上顎、雙角、眼睛(發光)、下顎 */
  const dragonHead = (mat, eyeC) => {
    const h = new THREE.Group();
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 7), mat); snout.rotation.x = Math.PI / 2; snout.position.z = 0.35; h.add(snout);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mat); skull.scale.set(1, 0.8, 1.1); h.add(skull);
    const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.7, 6), mat); jaw.rotation.x = Math.PI / 2 + 0.35; jaw.position.set(0, -0.16, 0.25); h.add(jaw);
    for (const sd of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.75, 6), mat); horn.position.set(sd * 0.16, 0.3, -0.25); horn.rotation.set(-1.0, 0, sd * -0.35); h.add(horn);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), X.energy({ c: eyeC, e: 0xffffff, I: 3.5, core: 1.2, rim: 0.5 })); eye.position.set(sd * 0.17, 0.1, 0.18); h.add(eye);
    }
    return h;
  };

  /* ═════════ 辰 蒼龍(單卡) ═════════
     主體:一條真的蒼龍 —— 蜿蜒的雷光鱗身(粗細漸變、流動鱗紋、Fresnel 亮邊)、有角有吻的龍頭、
           兩條龍鬚拖在後面,身上不斷竄出小雷弧,身後留下殘影雲氣
     節奏:龍身左右擺動往前竄(S 形),咬中目標時龍頭一閃、炸出雷花;飛到盡頭化成雷光散掉
     材質:能量鱗(流動帶狀紋)、雷弧、雲氣 */
  X.def('dragon', {
    bullet(b) {
      const s = st('dragon'), N = 22;
      const body = tube(N, 10, X.solid({ c: 0x0c2a70, e: 0x3ab0ff, h: 0xc8f0ff, metal: 0.8, rimK: 2.6, I: 1.0, vein: 1.0, ns: 6, glow: 0.05 }));
      const mane = tube(N, 8, X.energy({ c: 0x2a9aff, e: 0xe0f8ff, I: 0.85, rim: 2.0, core: 0.05, flow: 9, ns: 5, band: 0.6, side: THREE.BackSide }));
      const headM = X.solid({ c: 0x123a90, e: 0x5ac8ff, h: 0xffffff, metal: 0.7, rimK: 2.4, I: 1.1, glow: 0.08 });
      /* 0.86:龍頭改用建模的蒼龍頭(長吻、上下顎、牙、鹿角、鬚、鬃),朝 +z,lookAt 會讓吻朝前進方向 */
      const head = X.creature ? (() => { const g = new THREE.Group(), c = X.creature('dragonHead', { pal: { base: 0x1a50b0, scale: 0x0e2a70, belly: 0xd8ecff, horn: 0xf0d890, mane: 0x80d0ff, whisker: 0xd0f0ff }, mat: { rim: 0x9ae0ff, rimK: 0.9 } }); c.scale.setScalar(0.55); g.add(c); return g; })() : dragonHead(headM, 0xffe070);
      const g = new THREE.Group(); g.add(body, mane, head);
      const hist = [];
      let ph = 0;
      const pts = Array.from({ length: N }, () => new THREE.Vector3());
      const it = X.put(g, 2.4, (k, t, dt) => {
        if (!b.dead && !s.end) { hist.unshift({ x: b.x, z: b.z }); if (hist.length > 60) hist.pop(); }
        else if (hist.length > 1) hist.pop();
        if (hist.length < 2) { g.visible = false; return; }
        g.visible = true;
        ph += dt * 9;
        const fade = s.end ? X.seg(X.now - s.end, 0, 0.35) : 0;
        for (let i = 0; i < N; i++) {
          const f = i / (N - 1), hi = Math.min(hist.length - 1, Math.round(f * Math.min(hist.length - 1, 26))), q = hist[hi], q2 = hist[Math.min(hist.length - 1, hi + 1)];
          const dx = q.x - q2.x, dz = q.z - q2.z, L = Math.hypot(dx, dz) || 1;
          const sw = Math.sin(ph - f * 5.5) * 0.75 * Math.min(1, f * 4 + 0.15);
          pts[i].set(q.x + (-dz / L) * sw, 1.5 + 0.4 * Math.sin(ph * 0.7 - f * 4), q.z + (dx / L) * sw);
        }
        const rad = (f) => (0.48 * Math.pow(1 - f, 0.5) + 0.05) * (1 - fade);
        body.set(pts, rad); mane.set(pts, (f) => rad(f) * 1.45 * (0.6 + 0.4 * Math.sin(f * 30 - ph * 2)));
        head.position.copy(pts[0]); head.lookAt(pts[0].clone().add(pts[0].clone().sub(pts[1])));
        head.scale.setScalar(2.2 * (1 - fade));
        if (Math.random() < 0.6 * X.q()) { const i = 2 + Math.floor(Math.random() * (N - 4)), j = Math.min(N - 1, i + 2 + Math.floor(Math.random() * 3)); X.bolt(pts[i].clone(), pts[j].clone().add(V3((Math.random() - 0.5) * 0.8, Math.random() * 0.5, (Math.random() - 0.5) * 0.8)), { life: 0.09, w: 0.04, branches: 0, c: 0x6ab0ff, core: 0xffffff, I: 2.4, jag: 0.3 }); }
        if (Math.random() < 0.9 * X.q()) { const p = pts[Math.floor(Math.random() * N)]; X.p({ x: p.x, y: p.y - 0.3, z: p.z, vx: 0, vy: 0.15, vz: 0, life: 1.6, c: 0x6a9ad8, c1: 0x0a1a3a, I: 0.3, size: 0.5, size1: 1.4, shape: 'smoke', turb: 0.3 }); }
      });
      s.it = it; s.end = 0; s.pts = pts;
      /* 龍鬚 */
      [-1, 1].forEach(sd => X.trail(() => (g.visible && !s.end ? head.localToWorld(V3(sd * 0.22, -0.05, 0.55)) : null), { w: 0.035, c: 0x6ad0ff, core: 0xffffff, I: 1.8, dur: 0.35, life: 2.2, cw: 12, fill: 0.8, n: 16 }));
      const h = X.hero();
      X.circle(h.x, h.z, 1.5, { c: 0x1a4ab0, e: 0xc0ecff, I: 1, n: 5, k: 2, runes: '辰辰辰辰辰辰辰辰', spin: 1, life: 0.8, open: 0.15, close: 0.35, rings: 1 });
    },
    end(b) {
      const s = st('dragon'); if (s.end) return; s.end = X.now;
      const p = s.pts ? s.pts[0] : V3(b.x, 1, b.z);
      X.burst(p.x, p.y, p.z, { n: 30, speed: 6, c: 0xffffff, c1: 0x3a8aff, I: 3, size: 0.05, shape: 'spark', stretch: 1.4, life: 0.4, drag: 2 });
      X.shock(p.x, p.z, 1.6, { c: 0x3a8aff, e: 0xe0f4ff, I: 1.3, life: 0.35, w: 0.08, dist: false });
    },
    hit(e) {
      const y = X.eh(e);
      X.bolt(V3(e.x, y + 1.6, e.z), V3(e.x, 0.2, e.z), { life: 0.14, w: 0.1, branches: 2, c: 0x5aa0ff, core: 0xffffff, I: 2.8 });
      X.burst(e.x, y, e.z, { n: 12, speed: 5, c: 0xffffff, c1: 0x3a8aff, I: 3, size: 0.045, shape: 'spark', stretch: 1.4, life: 0.32, drag: 2 });
      X.p({ x: e.x, y, z: e.z, life: 0.12, c: 0xffffff, c1: 0x7ac0ff, I: 2.2, size: 0.9, size1: 0.2, shape: 'star' });
    }
  });

  /* ═════════ 龍吟鳳鳴(組合技) ═════════
     主體:龍鳳呈祥 —— 英雄頭上一龍(蒼藍)一鳳(金紅,有羽翼)繞成雙螺旋盤旋,
           鳳一聲長鳴,金色雷電在五個目標之間連鎖,每一跳都炸出金羽
     節奏:0.35 秒盤旋(龍鳳交纏)→ 連鎖 0.1 秒一跳(每跳加一道金環)→ 鳳往上飛走化成金羽 */
  X.def('gzDragonRooster', {
    cast(G, ctx) {
      const h = X.hero(), s = st('gzDragonRooster'); s.n = 0;
      X.circle(h.x, h.z, 2.2, { c: 0x8a5a10, e: 0xfff0b0, I: 1.0, n: 10, k: 3, runes: '辰酉辰酉辰酉辰酉辰酉', spin: 0.7, life: 1.4, open: 0.2, close: 0.4, rings: 2 });
      /* 龍(藍)與鳳(金)兩條雙螺旋 */
      [[0x2a7aff, 0xd8f4ff, 0], [0xff7a10, 0xfff0b0, Math.PI]].forEach(([c, e, ph], i) => {
        X.trail((t) => { const p = X.hero(), an = ph + t * 9, r = 1.1 + 0.3 * Math.sin(t * 5); return V3(p.x + Math.sin(an) * r, 1.6 + 0.6 * Math.sin(t * 6 + ph) + t * 0.8, p.z + Math.cos(an) * r); },
          { w: i ? 0.3 : 0.22, c, core: e, I: 1.8, dur: 0.3, life: 0.9, cw: 7, fill: 0.7, ns: 5, flow: 6, n: 22 });
      });
      /* 鳳翼:在英雄頭上張開、往上飛走 */
      const wg = X.wings({ c: 0xc03a00, e: 0xffe070, I: 1.3, n: 9, span: 2.4 }), wr = new THREE.Group(); wr.add(wg);
      X.put(wr, 1.0, (k, t) => {
        const p = X.hero(); wr.position.set(p.x, 2.2 + X.ease.in(X.seg(t, 0.5, 1)) * 3, p.z - 0.4);
        if (cam()) wr.quaternion.copy(cam().quaternion);
        wg.scale.setScalar(0.3 + 0.8 * X.ease.back(X.seg(t, 0, 0.3)));
        wg.flap(0.6 * Math.sin(t * 10), 0.1);
        wg.mat.uniforms.uDis.value = X.seg(t, 0.6, 1);
      });
      X.later(0.05, () => X.shock(h.x, h.z, 2.6, { c: 0xffa020, e: 0xfff4c0, I: 1.4, life: 0.45, w: 0.06, ds: 1 }));
    },
    zap(x1, y1, z1, x2, y2, z2) {
      const s = st('gzDragonRooster'); if ((s.n = (s.n || 0) + 1) > 8) return;
      const p1 = V3(x1, Math.max(0.7, y1), z1), p2 = V3(x2, Math.max(0.7, y2), z2);
      X.bolt(p1, p2, { life: 0.3, w: 0.13, branches: 3, flick: 0.04, c: 0xffa020, core: 0xfff8e0, I: 2.8 });
      X.bolt(p1, p2, { life: 0.22, w: 0.05, branches: 0, c: 0x3a80ff, core: 0xe8f4ff, I: 2.2 });
      X.burst(x2, p2.y, z2, { n: 10, speed: 3.5, el: 0.8, c: 0xffe8a0, c1: 0xff5010, I: 2.2, size: 0.18, size1: 0.1, shape: 'feather', life: 0.9, grav: -2, drag: 1.2, turb: 0.5 });
      X.burst(x2, p2.y, z2, { n: 10, speed: 5, c: 0xffffff, c1: 0xffa020, I: 3, size: 0.045, shape: 'spark', stretch: 1.4, life: 0.3, drag: 2 });
      X.shock(x2, z2, 1.2, { c: 0xffa020, e: 0xfff4c0, I: 1.4, life: 0.3, w: 0.1, dist: false });
      X.p({ x: x2, y: p2.y, z: z2, life: 0.14, c: 0xffffff, c1: 0xffc040, I: 2.2, size: 1, size1: 0.3, shape: 'star' });
    },
    hit(e) { }
  });

  /* 三足金烏:身體、兩翼(拍動)、尾羽;能量材質 */
  const crow = () => {
    const g = new THREE.Group(), m = X.energy({ c: 0xd03a00, e: 0xffc040, I: 1.0, rim: 1.4, core: 0.35, flow: 6, ns: 3 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), m); body.scale.set(0.8, 0.7, 1.5); g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), m); head.position.z = 0.36; g.add(head);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 5), m); beak.rotation.x = Math.PI / 2; beak.position.z = 0.52; g.add(beak);
    const wingG = new THREE.BufferGeometry(); wingG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.15, 1.1, 0.05, -0.1, 0, 0, -0.3, 0.7, 0.02, -0.45], 3)); wingG.setIndex([0, 1, 2, 2, 1, 3]); wingG.computeVertexNormals();
    const wings = [-1, 1].map(sd => { const w = new THREE.Mesh(wingG, m); w.scale.x = sd; g.add(w); return w; });
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 5), m); tail.rotation.x = -Math.PI / 2; tail.position.z = -0.45; tail.scale.set(1.6, 0.3, 1); g.add(tail);
    g.flap = (t) => wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.25 + 0.6 * Math.sin(t * 22)); });
    g.mat = m;
    return g;
  };

  /* ═════════ 寅午戌 · 十金烏(大招) ═════════
     主體:天上懸著一輪金色大日(日冕在轉),地上寅午戌三合大三角陣;
           十隻三足金烏從日中俯衝而下,拖著火尾,每一隻落地都炸成一朵火蓮與日紋
     節奏:0.3 秒大日與陣展開 → 金烏一隻接一隻(約 0.16 秒一隻)俯衝 → 最後一隻落地後日輪收起 */
  X.def('gzSanFire', {
    cast(G, ctx) {
      const h = X.hero(), s = st('gzSanFire'); s.n = 0;
      X.circle(h.x, h.z - 3, 4.4, { c: 0x8a2a00, e: 0xffc060, I: 0.8, n: 3, k: 1, runes: '寅午戌寅午戌寅午戌寅午戌', spin: 0.25, life: 2.6, open: 0.35, close: 0.6, rings: 2 });
      X.circle(h.x, h.z - 3, 2.6, { c: 0xa03a00, e: 0xfff0c0, I: 0.9, n: 6, k: 2, runes: '☉☉☉☉☉☉☉☉☉☉', spin: -0.6, life: 2.4, open: 0.3, close: 0.5, rings: 1, y: 0.09 });
      /* 大日:立著的日輪 */
      const sun = X.circleMat({ c: 0xc03000, e: 0xffe0a0, I: 1.1, n: 12, k: 5, rings: 2, runes: '☉☉☉☉☉☉☉☉☉☉☉☉', spin: 1.4 });
      const sm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sun);
      const core = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), X.energy({ c: 0xff8a20, e: 0xfff4d0, I: 1.3, rim: 1.2, core: 1.0, flow: 3 }));
      const sg = new THREE.Group(); sg.add(sm, core);
      X.put(sg, 2.8, (k, t) => {
        sg.position.set(h.x, 7.2, h.z - 6.5); if (cam()) sm.quaternion.copy(cam().quaternion);
        const o = X.ease.out(X.seg(t, 0, 0.35)), out = X.seg(t, 2.3, 2.8);
        sm.scale.setScalar(5.6 * o); core.scale.setScalar(1.1 * o * (1 - out));
        sun.uniforms.uRev.value = o; sun.uniforms.uOut.value = out; core.material.uniforms.uA.value = 1 - out;
      });
      s.sun = V3(h.x, 7.2, h.z - 6.5);
      X.bloom(0.35);
    },
    zap(x1, y1, z1, x2, y2, z2) {
      const s = st('gzSanFire'); if ((s.n = (s.n || 0) + 1) > 12) return;
      const from = (s.sun || V3(x1, 7, z1)).clone().add(V3((Math.random() - 0.5) * 2, 0, (Math.random() - 0.5) * 1)), to = V3(x2, 0.4, z2);
      const c = crow(), D0 = 0.16;
      X.put(c, D0 + 0.02, (k, t) => {
        const f = X.ease.in(Math.min(1, t / D0)); c.position.copy(from).lerp(to, f); c.lookAt(to.clone().add(to.clone().sub(from)));
        c.flap(t); c.scale.setScalar(2.4);
      });
      X.trail((t) => (t < D0 ? from.clone().lerp(to, X.ease.in(t / D0)) : null), { w: 0.5, c: 0xff4000, core: 0xfff0b0, I: 2.0, dur: 0.18, life: 0.45, cw: 6, fill: 0.7, ns: 4, flow: 8, n: 16 });
      X.later(D0, () => {
        /* 火蓮:一圈往上翻的火瓣 + 日紋 */
        for (let i = 0; i < 8; i++) { const an = i / 8 * TAU; X.p({ x: x2, y: 0.2, z: z2, vx: Math.sin(an) * 2.2, vy: 3.2, vz: Math.cos(an) * 2.2, life: 0.55, c: 0xffe090, c1: 0xff3000, I: 2.2, size: 0.5, size1: 0.15, shape: 'dot', grav: -6, drag: 1.5 }); }
        X.burst(x2, 0.3, z2, { n: 22, speed: 6, el: 0.9, elS: 0.8, c: 0xfff0c0, c1: 0xff3000, I: 3, size: 0.05, shape: 'spark', stretch: 1.6, life: 0.5, grav: -10, drag: 1.4 });
        X.ringRise(x2, z2, 0.9, { n: 12, c: 0xffd080, c1: 0xff2000, I: 2, size: 0.06, shape: 'ember', up: 2, life: 0.8, turb: 0.3 });
        X.shock(x2, z2, 1.9, { c: 0xff5010, e: 0xfff0c0, I: 1.5, life: 0.35, w: 0.08, ds: 0.8 });
        X.ground(x2, z2, 1.1, 0, { c: 0xff4a00, e: 0xffe090, d: 0x0c0402, I: 1.6, life: 1.6, hold: 0.45 });
        const gm = X.glyphMat('☉', { c: 0xff7a10, e: 0xfff0b0, I: 1.4 }), gp = new THREE.Mesh(X.plane(), gm);
        gp.position.set(x2, 0.1, z2); X.put(gp, 0.6, (k) => { gp.scale.setScalar(1 + k); gm.uniforms.uA.value = 1 - k; });
        X.heat(x2, z2, 0.8, 2.2, 1.0, 1.0);
        X.light(x2, z2, 0xff8030, 1.6, 0.2);
      });
    },
    hit(e) { }
  });
});
