/* ============================================
   秘儀地城 · 導演層:天干地支(04t5)
   ────────────────────────────────────────────
   材質語言:青銅、玉石、雲紋、神獸、神兵;動作:動物步態 / 翼展、五行嬗變、神話場面。
   金烏三足、燭龍龍首、干將 / 莫邪劍這些主體要清楚。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined') return;
  const D = ArcDirector, S = D.S;
  const TAU = Math.PI * 2;

  /* ═════════ 壬癸辛・人中三奇 · 鯤鵬化劍(大招・標竿) ═════════
     引擎:全場 40 點水傷 + 弄濕 + 推開(shock 半徑 12)、回 20 血與 20 護盾,
     之後 0.35 秒起每 0.1 秒一把追蹤飛劍(6 把,子彈)。
     演出:一拍 北冥巨浪從主角往外推滿場,鯤從浪裡躍出;二拍 鯤身的水線翻成鵬翼、回血加盾;
     三拍 鵬翼的羽毛一根一根化成莫邪飛劍,飛劍就是真的子彈(跟著追蹤轉向)。 */
  S.gzQiHuman = {
    mark() { },
    cast() { },
    shock(x, z, r) {
      const K = D.K, P = D.P, st = D.state('gzQiHuman');
      if (st.wave) return; st.wave = 1;
      /* 浪牆:一圈直立的浪(上緣白浪花),半徑 0 → 12 */
      const ringGeo = K.geo('wavering', () => { const g = new THREE.CylinderGeometry(1, 1, 1, 48, 1, true); g.translate(0, 0.5, 0); return g; });
      const wm = K.flat(P.waveTex(), { c: 0x0a4ab0, e: 0xeaffff, a: 1, ov: 0.55, scroll: 1.5 });
      wm.side = THREE.DoubleSide;
      const wall = K.mesh(ringGeo, wm, { x, y: 0, z, ro: 6 });
      K.put(wall, 0.85, (k, dt, it, obj, t) => {
        const f = K.ease.out(K.clamp(t / 0.6, 0, 1));
        const R = 0.6 + (r - 0.6) * f;
        wall.scale.set(R, 1.6 * (1 - 0.6 * f) + 0.25, R);
        K.alpha(wall, 1 - K.seg(k, 0.55, 1));
        if (Math.random() < 0.9) for (let i = 0; i < K.n(3); i++) {
          const a = Math.random() * TAU;
          K.p({ x: x + Math.sin(a) * R, y: 1.2 * (1 - 0.6 * f) + 0.3, z: z + Math.cos(a) * R, vx: Math.sin(a) * 2, vy: 1.5, vz: Math.cos(a) * 2, cell: 'drop', color: 0xffffff, color1: 0x4aa0ff, size: 0.4, size1: 0.1, life: 0.4, grav: -9 });
        }
      });
      /* 地上的水痕(浪推過的地方是濕的) */
      const wet = K.decal(K.ringTex(), x, z, { r: 1, c: 0x0a3a90, e: 0x9ad8ff, a: 0.8, ov: 0.45 });
      K.put(wet, 0.9, (k) => { const R = 0.6 + (r - 0.6) * K.ease.out(K.clamp(k / 0.7, 0, 1)); wet.scale.set(R * 2, 1, R * 2); K.alpha(wet, 0.8 * (1 - k)); });
      /* 鯤:巨大的魚身從主角身前的浪裡躍出,劃一道弧 */
      const kun = K.mesh(P.kunGeo(), K.solid({ c: 0x103a70, e: 0x8ae0ff, h: 0xffffff, rim: 1.5, glow: 0.3, stripe: 0.5, metal: 0.4, ns: 3 }), { s: 2.2, ro: 8 });
      const kg = K.mesh(P.kunGeo(), K.glow({ c: 0x40b0ff, e: 0xeaffff, a: 0.8, ov: 0.25, side: THREE.BackSide }), { s: [1.06, 1.12, 1.5] });
      kun.add(kg);
      st.kun = kun; st.x = x; st.z = z;
      K.put(kun, 0.62, (k, dt, it, obj, t) => {
        const f = K.clamp(t / 0.5, 0, 1);
        kun.position.set(x - 2.2 + 4.4 * f, 0.6 + Math.sin(f * Math.PI) * 2.6, z - 1.5);
        kun.rotation.set(0, 0, Math.PI * 0.35 - f * Math.PI * 0.7);
        K.U(kun, 'uDis', K.seg(k, 0.75, 1));
      });
      K.later(0.2, () => S.gzQiHuman.peng());
      K.light(x, z, 0x40a0ff, 1.5, 0.4);
      K.shake(0.3);
    },
    /* 二拍:鵬翼在主角背後張開,回血綠光與護盾藍光各自回到身上 */
    peng() {
      const K = D.K, P = D.P, st = D.state('gzQiHuman');
      const h = K.hero();
      const g = K.group(); g.position.set(h.x, 1.3, h.z + 0.3);
      const mat = K.solid({ c: 0x1a4a8a, e: 0xbff4ff, h: 0xffffff, rim: 1.4, glow: 0.35, stripe: 0.6, ns: 4 });
      const gm = K.glow({ c: 0x60c8ff, e: 0xffffff, a: 0.8, ov: 0.25, side: THREE.BackSide });
      const wl = K.mesh(P.wingGeo(), mat), wr = K.mesh(P.wingGeo(), mat);
      wr.scale.x = -1;
      const gl = K.mesh(P.wingGeo(), gm, { s: [1.04, 1.1, 1.6] }), gr = K.mesh(P.wingGeo(), gm, { s: [-1.04, 1.1, 1.6] });
      const L = K.group(), R = K.group(); L.add(wl); L.add(gl); R.add(wr); R.add(gr);
      g.add(L); g.add(R);
      st.wings = g;
      K.put(g, 1.0, (k, dt, it, obj, t) => {
        const f = K.ease.back(K.clamp(t / 0.25, 0, 1));
        g.position.set(K.hero().x, 1.3, K.hero().z + 0.3);
        K.face(g);
        L.rotation.z = -0.9 + 1.05 * f; R.rotation.z = 0.9 - 1.05 * f;
        g.scale.setScalar(1.25 * (0.3 + 0.7 * f));
        /* 三拍開始以後羽翼一片片散成羽毛(飛劍) */
        K.U(g, 'uDis', K.seg(k, 0.5, 1));
      });
      for (let i = 0; i < K.n(10); i++) {
        const a = Math.random() * TAU;
        K.p({ x: h.x + Math.sin(a) * 1.4, y: 0.3, z: h.z + Math.cos(a) * 1.4, vx: -Math.sin(a) * 1.2, vy: 2.2, vz: -Math.cos(a) * 1.2, cell: i % 2 ? 'leaf' : 'drop', color: i % 2 ? 0xc8ffb0 : 0xb0e8ff, color1: i % 2 ? 0x40c060 : 0x4090ff, size: 0.35, size1: 0.1, life: 0.6 });
      }
    },
    /* 三拍:每一把飛劍(真的子彈)就是莫邪 */
    bullet(b) {
      const K = D.K, P = D.P;
      const sw = K.mesh(P.moyeGeo(), K.solid({ c: 0x2a3440, e: 0x9ae8ff, h: 0xffffff, metal: 0.9, rim: 1.5, glow: 0.25, stripe: 0.7, ns: 6 }), { s: 1.05 });
      const sg = K.mesh(P.moyeGeo(), K.glow({ c: 0x60d0ff, e: 0xffffff, a: 0.9, ov: 0.25, side: THREE.BackSide }), { s: [1.4, 1.4, 1.06] });
      sw.add(sg);
      const body = K.group(); body.add(sw);
      b.mesh.add(body); b._body = body;
      /* 從羽翼的位置飛出:一片羽毛化成劍 */
      K.spray(b.x, 1.4, b.z, { n: 4, cell: 'feather', color: 0xe8fbff, color1: 0x60a0ff, speed: 2, up: 0.8, size: 0.4, size1: 0.1, life: 0.5, spin: 5 });
    },
    trail(b, dt) {
      const K = D.K;
      b._em = (b._em || 0) - dt;
      if (b._em > 0) return; b._em = 0.02;
      const bx = -b.vx / (b.speed || 13), bz = -b.vz / (b.speed || 13);
      K.p({ x: b.x + bx * 0.6, y: 0.8, z: b.z + bz * 0.6, vx: bx, vy: 0, vz: bz, cell: 'wisp', color: 0xd8f6ff, color1: 0x3a80d0, size: 0.5, size1: 0.1, life: 0.25, alpha: 0.8 });
    },
    end(b) {
      const K = D.K, a = Math.atan2(b.vx, b.vz);
      K.p({ x: b.x, y: 0.9, z: b.z, cell: 'flare', color: 0xd8f4ff, size: 1.1, size1: 0.2, life: 0.12, rot: a });
      K.spray(b.x, 0.9, b.z, { n: 5, a, spread: 1, cell: 'spark', stretch: true, color: 0xffffff, color1: 0x60b0ff, speed: 6, size: 0.25, size1: 0.04, life: 0.25, drag: 2 });
    },
    hit(e, info) {
      const K = D.K;
      if (info.elem === 'water') K.spray(e.x, K.eh(e), e.z, { n: 4, cell: 'drop', color: 0xffffff, color1: 0x3a90ff, speed: 3, up: 1, size: 0.35, life: 0.4, grav: -9 });
    },
    puff() { }, zap() { }, slash() { }
  };

  /* ═════════════════ 干支其餘 39 招(0.78.0) ═════════════════ */
  const F = D.F, P = D.P, T3 = () => THREE;
  const zoneAlive = F.zoneAlive, enemyAt = F.enemyAt;
  const aimOf = (G, ctx) => (ctx && ctx.aim != null ? ctx.aim : G.p.face);
  const throttle = (e, k, gap) => { const t = D.K.G().time; if ((e[k] || -9) > t) return false; e[k] = t + gap; return true; };
  const buffOn = (G, id) => (G.p.buffs || []).some(b => b.id === id && b.t > 0);
  const inView = (x, z, r) => { const G = D.K.G(); return Math.hypot(x - G.p.x, z - G.p.z) < (r || 9); };
  const sph = () => D.K.geo('gsph', () => new (T3().SphereGeometry)(1, 16, 12));
  /* 神獸剪影(從上往下看的俯視造型,頭朝圖的上方 = 前進方向);白 = 亮邊,綠 = 本體 */
  const beastTex = (kind) => D.K.tex('gzb:' + kind, 256, 256, (g, W) => {
    g.clearRect(0, 0, W, W); g.lineCap = 'round'; g.lineJoin = 'round';
    const B = 'rgba(0,255,0,1)', L = 'rgba(255,255,255,1)';
    const ell = (x, y, rx, ry, c, rot) => { g.fillStyle = c; g.beginPath(); g.ellipse(W * x, W * y, W * rx, W * ry, rot || 0, 0, TAU); g.fill(); };
    const line = (pts, w, c) => { g.strokeStyle = c; g.lineWidth = W * w; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(W * x, W * y) : g.moveTo(W * x, W * y)); g.stroke(); };
    const tri = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(W * x, W * y) : g.moveTo(W * x, W * y)); g.closePath(); g.fill(); };
    g.shadowColor = L; g.shadowBlur = W * 0.03;
    if (kind === 'crow') { [-1, 1].forEach(s => tri([[0.5, 0.42], [0.5 + s * 0.46, 0.3], [0.5 + s * 0.38, 0.48], [0.5 + s * 0.44, 0.52], [0.5 + s * 0.12, 0.6]], B)); ell(0.5, 0.48, 0.09, 0.2, B); ell(0.5, 0.26, 0.07, 0.07, B); tri([[0.47, 0.2], [0.5, 0.1], [0.53, 0.2]], L); tri([[0.44, 0.64], [0.5, 0.9], [0.56, 0.64]], B); [-1, 0, 1].forEach(s => line([[0.5 + s * 0.05, 0.62], [0.5 + s * 0.09, 0.78]], 0.018, L)); }
    if (kind === 'rat') { ell(0.5, 0.5, 0.12, 0.2, B); ell(0.5, 0.27, 0.08, 0.1, B); ell(0.42, 0.2, 0.05, 0.05, L); ell(0.58, 0.2, 0.05, 0.05, L); line([[0.5, 0.68], [0.55, 0.8], [0.46, 0.92]], 0.02, B); }
    if (kind === 'ox') { ell(0.5, 0.55, 0.2, 0.28, B); ell(0.5, 0.24, 0.13, 0.11, B); [-1, 1].forEach(s => line([[0.5 + s * 0.1, 0.2], [0.5 + s * 0.26, 0.14], [0.5 + s * 0.28, 0.04]], 0.04, L)); }
    if (kind === 'tiger') { ell(0.5, 0.5, 0.36, 0.33, B); [-1, 1].forEach(s => { tri([[0.5 + s * 0.2, 0.22], [0.5 + s * 0.34, 0.08], [0.5 + s * 0.36, 0.3]], B); ell(0.5 + s * 0.14, 0.42, 0.06, 0.035, L); for (let i = 0; i < 3; i++) line([[0.5 + s * 0.36, 0.45 + i * 0.07], [0.5 + s * 0.22, 0.48 + i * 0.06]], 0.018, L); }); tri([[0.36, 0.62], [0.64, 0.62], [0.5, 0.82]], L); line([[0.42, 0.22], [0.5, 0.3], [0.58, 0.22]], 0.02, L); }
    if (kind === 'rabbit') { ell(0.5, 0.6, 0.17, 0.2, B); ell(0.5, 0.36, 0.1, 0.1, B); [-1, 1].forEach(s => ell(0.5 + s * 0.06, 0.16, 0.035, 0.12, B, s * 0.15)); ell(0.5, 0.8, 0.05, 0.04, L); }
    if (kind === 'dog') { ell(0.5, 0.56, 0.13, 0.24, B); ell(0.5, 0.28, 0.1, 0.1, B); tri([[0.44, 0.2], [0.5, 0.06], [0.56, 0.2]], B); [-1, 1].forEach(s => tri([[0.5 + s * 0.05, 0.22], [0.5 + s * 0.16, 0.14], [0.5 + s * 0.13, 0.28]], B)); [-1, 1].forEach(s => line([[0.5 + s * 0.1, 0.45], [0.5 + s * 0.24, 0.36]], 0.04, B)); line([[0.5, 0.78], [0.56, 0.92]], 0.035, B); }
    if (kind === 'pig') { ell(0.5, 0.52, 0.3, 0.3, B); ell(0.5, 0.42, 0.1, 0.07, L); [-1, 1].forEach(s => tri([[0.5 + s * 0.12, 0.24], [0.5 + s * 0.26, 0.12], [0.5 + s * 0.28, 0.3]], B)); ell(0.46, 0.42, 0.02, 0.025, B); ell(0.54, 0.42, 0.02, 0.025, B); }
    if (kind === 'goat') { ell(0.5, 0.5, 0.26, 0.24, B); [-1, 1].forEach(s => line([[0.5 + s * 0.1, 0.3], [0.5 + s * 0.28, 0.2], [0.5 + s * 0.3, 0.38], [0.5 + s * 0.18, 0.4]], 0.04, L)); ell(0.5, 0.56, 0.08, 0.05, L); }
    if (kind === 'monkey') { ell(0.5, 0.5, 0.22, 0.24, B); [-1, 1].forEach(s => ell(0.5 + s * 0.25, 0.42, 0.07, 0.07, B)); ell(0.5, 0.54, 0.13, 0.12, L); line([[0.42, 0.3], [0.5, 0.26], [0.58, 0.3]], 0.025, L); }
    if (kind === 'rooster') { ell(0.5, 0.56, 0.2, 0.22, B); ell(0.42, 0.3, 0.09, 0.09, B); tri([[0.36, 0.24], [0.4, 0.12], [0.45, 0.2], [0.5, 0.12], [0.5, 0.24]], L); tri([[0.33, 0.3], [0.22, 0.33], [0.33, 0.35]], L); for (let i = 0; i < 4; i++) line([[0.62, 0.5], [0.8 + i * 0.03, 0.3 + i * 0.08]], 0.03, i % 2 ? L : B); }
    if (kind === 'horse') { ell(0.5, 0.55, 0.12, 0.26, B); ell(0.5, 0.24, 0.06, 0.1, B); [-1, 1].forEach(s => tri([[0.5, 0.45], [0.5 + s * 0.46, 0.34], [0.5 + s * 0.3, 0.55]], L)); line([[0.5, 0.78], [0.5, 0.94]], 0.05, B); }
    if (kind === 'dragonhead') { ell(0.5, 0.55, 0.16, 0.3, B); [-1, 1].forEach(s => { line([[0.5 + s * 0.1, 0.36], [0.5 + s * 0.24, 0.2], [0.5 + s * 0.3, 0.06]], 0.035, L); ell(0.5 + s * 0.08, 0.42, 0.04, 0.025, L); line([[0.5 + s * 0.05, 0.25], [0.5 + s * 0.2, 0.12]], 0.015, L); }); tri([[0.4, 0.3], [0.6, 0.3], [0.5, 0.14]], B); }
  });
  /* 平貼在地上方的剪影片(跟著子彈或角色,頭朝前進方向) */
  const flatBeast = (kind, o) => { const K = D.K, m = K.mesh(K.geo('gzPlane', () => { const g = new (T3().PlaneGeometry)(1, 1); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); return g; }), K.flat(beastTex(kind), { c: o.c, e: o.e, a: 1, ov: o.ov == null ? 0.45 : o.ov }), { s: o.s || 1.2, y: o.y == null ? 0.6 : o.y }); return m; };
  const beastBody = (b, kind, o) => { const g = D.K.group(), m = flatBeast(kind, o); g.add(m); g.userData.m = m; b._body = g; b.mesh.add(g); return g; };
  const standBeast = (kind, o) => D.K.board(beastTex(kind), { w: o.s || 1.6, h: o.s || 1.6, c: o.c, e: o.e, ov: o.ov == null ? 0.4 : o.ov });
  const glyphB = (ch, o) => D.K.board(D.K.glyphTex(ch, { ring: true }), { w: o.s || 0.8, h: o.s || 0.8, c: o.c || 0x2a3a20, e: o.e || 0xffffff, ov: 0.35 });
  const glyphAt = (ch, x, y, z, o) => { const K = D.K, b = glyphB(ch, o); b.position.set(x, y, z); K.put(b, o.life || 0.6, (k) => { K.face(b); b.scale.setScalar(K.ease.back(K.seg(k, 0, 0.25))); K.alpha(b, 1 - K.seg(k, 0.6, 1)); }); return b; };
  const castGlyph = (ch, c, e) => { const K = D.K, h = K.hero(); glyphAt(ch, h.x, 2.3, h.z + 0.3, { c, e, s: 0.75 }); };
  /* 木刺:扭轉的木樁破土,帶兩片葉;s 決定高度 */
  const woodGeo = () => D.K.geo('gzWood', () => { const T = T3(), pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(new T.Vector3(Math.sin(t * 3) * 0.08, t * 1.4, Math.cos(t * 2) * 0.05)); } return F.jitter(D.K.taper(pts, 0.2, 0.02, 12, 6)); });
  const woodMat = () => D.K.solid({ c: 0x5a4a28, e: 0xb8ff90, h: 0xe8ffd0, rim: 1, ns: 5, glow: 0.15 });
  const woodSpike = (x, z, o) => {
    const K = D.K, m = K.mesh(woodGeo(), o.mat || woodMat(), { x, z, s: 0.01, ry: Math.random() * TAU });
    m.rotation.z = (Math.random() - 0.5) * 0.3; const s = o.s || 1, hold = o.hold || 0.4;
    K.put(m, hold + 0.5, (k, dt, it, ob, t) => { const up = K.ease.back(K.clamp(t / 0.12, 0, 1)), dn = K.clamp((t - hold) / 0.4, 0, 1); m.scale.set(s, s * up * (1 - dn), s); m.position.y = -dn * 0.3; });
    K.spray(x, 0.15, z, { n: 4, cell: 'leaf', color: 0xc8ffa0, color1: 0x3a8030, speed: 2.5, size: 0.25, size1: 0.1, life: 0.5, spin: 6, grav: -4, up: 1 });
    K.spray(x, 0.1, z, { n: 3, cell: 'shard', color: 0x8a7050, speed: 2, size: 0.18, life: 0.35, grav: -10, blend: 1 });
    return m;
  };
  /* 劍揮:P.sword 從 a0 掃到 a1(dur 秒);thrust 為直刺 */
  const swing = (x, z, a0, a1, o) => {
    const K = D.K, piv = K.group(); piv.position.set(x, o.y || 0.9, z); piv.rotation.order = 'YXZ';
    const sw = P.sword({ L: o.L || 2.4, W: o.W || 0.45, e: o.e || 0xe0f0ff, c: o.c || 0x6a7080, key: o.key || 'gz', stripe: 0.5 });
    sw.g.rotation.x = Math.PI / 2; /* 劍尖朝外(+y 轉到 +z);以前寫成負的,劍尖朝自己背後 */ sw.g.position.z = 0.35; const tilt = K.group(); tilt.rotation.x = o.tilt == null ? -0.3 : o.tilt; tilt.add(sw.g); piv.add(tilt);
    const dur = o.dur || 0.14, life = o.life || 0.42;
    K.put(piv, life, (k, dt, it, ob, t) => { const s = K.ease.inOut(K.clamp(t / dur, 0, 1)); if (o.thrust) { piv.rotation.y = a0; sw.g.position.z = 0.35 - 1 + s * (o.reach || 2.2); } else piv.rotation.y = a0 + (a1 - a0) * s; K.U(piv, 'uDis', K.seg(k, 0.6, 1)); if (o.follow) { const G = K.G(); piv.position.x = G.p.x; piv.position.z = G.p.z; } });
    if (!o.thrust) { const fan = K.decal(P.fanTex(), x, z, { r: o.r || 3, c: o.fc || 0x405060, e: o.fe || 0xd8e8ff, a: 0.45, ov: 0.35, rot: (a0 + a1) / 2, y: 0.5 }); K.put(fan, 0.3, (k) => { K.alpha(fan, 0.45 * (1 - k)); fan.rotation.y = a0 + (a1 - a0) * K.clamp(k * 2, 0, 1); }); }
    return piv;
  };
  const stoneBand = (G, id, dur, o) => {
    const K = D.K, band = K.mesh(K.geo('gzBand', () => { const parts = []; for (let i = 0; i < 10; i++) { const b = new (T3().DodecahedronGeometry)(0.15, 0); const a = i / 10 * TAU; b.translate(Math.sin(a) * 0.6, 0.12 + (i % 2) * 0.08, Math.cos(a) * 0.6); parts.push(b); } return F.jitter(K.merge(parts)); }), K.solid(Object.assign({ c: 0x9a8a6a, e: 0xffe0a0, rim: 0.8, ns: 6 }, o || {})));
    F.follow(band, dur + 0.3, F.heroPos, (k, dt, it, ob, t) => { if (!buffOn(G, id) && t > 0.3) { if (it._e == null) { it._e = t; F.shards(G.p.x, 0.3, G.p.z, { n: 8, color: 0xd8c8a0, color1: 0x5a4a3a, speed: 3 }); } it.dead = true; return; } band.scale.setScalar(K.ease.back(K.clamp(t / 0.25, 0, 1))); band.rotation.y = t * 0.4; });
  };
  const fireFeather = (x, z, r) => { const K = D.K; for (let i = 0; i < K.n(14); i++) { const a = i / 14 * TAU; K.p({ x: x + Math.sin(a) * 0.3, y: 0.6, z: z + Math.cos(a) * 0.3, vx: Math.sin(a) * r * 4, vy: 0.5, vz: Math.cos(a) * r * 4, cell: 'feather', color: 0xffe0a0, color1: 0xff4010, size: 0.45, size1: 0.1, life: 0.35, rot: a, drag: 2 }); } F.ring(x, z, r, { c: 0xff5010, e: 0xfff0b0, life: 0.3 }); K.p({ x, y: 0.7, z, cell: 'glow', color: 0xff8030, size: r * 1.2, size1: r * 1.8, life: 0.18, alpha: 0.6 }); };

  /* ═════════ 甲 建木:甲字青銅紋在腳下亮起,通天建木的根脈從地底一路往前竄,木刺照真的那一排長出(相生多出的兩根也是真的) ═════════ */
  S.jia = {
    cast() { castGlyph('甲', 0x203818, 0xd8ffc0); },
    spike(x, z) { woodSpike(x, z, { s: 1.45 }); return true; },
    hit(e) { D.K.spray(e.x, D.K.eh(e), e.z, { n: 3, cell: 'leaf', color: 0xd8ffb0, color1: 0x3a8030, speed: 3, size: 0.25, size1: 0.1, life: 0.4, spin: 8 }); }
  };

  /* ═════════ 乙 纏龍藤:翡翠細龍在鎖定處盤成藤圈;真的被減速的怪腳下纏上藤環;每 0.5 秒藤花亮一下 ═════════ */
  const vineTex = () => D.K.tex('gzVine', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.lineCap = 'round'; for (let i = 0; i < 5; i++) { g.strokeStyle = i % 2 ? 'rgba(0,255,0,1)' : 'rgba(255,255,255,1)'; g.lineWidth = W * 0.025; g.beginPath(); for (let j = 0; j <= 60; j++) { const k = j / 60, a = i / 5 * TAU + k * 4, r = W * (0.12 + 0.32 * k + Math.sin(k * 20) * 0.015); g.lineTo(W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r); } g.stroke(); } g.fillStyle = 'rgba(255,255,255,1)'; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = W * 0.36; g.beginPath(); g.arc(W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r, W * 0.025, 0, TAU); g.fill(); } });
  const vineCoil = (e, dur, c) => { const K = D.K, ring = K.mesh(K.geo('gzCoil', () => { const T = T3(), pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * TAU * 2.2; pts.push(new T.Vector3(Math.sin(a), 0.1 + t * 0.6, Math.cos(a))); } return K.taper(pts, 0.07, 0.03, 40, 5); }), K.solid({ c: c || 0x3a6a28, e: 0xc8ffa0, rim: 1, ns: 4 }));
    F.follow(ring, dur, K.trackE(e), (k, dt, it, ob, t, f) => { const s = ((e.r || 0.5) + 0.15) * K.ease.out(K.clamp(t / 0.2, 0, 1)) * f * (1 - K.seg(k, 0.85, 1)); ring.scale.set(s, s * 1.2, s); ring.rotation.y = t * 0.6; }); };
  S.yi = {
    cast() { castGlyph('乙', 0x203818, 0xd8ffc0); },
    zone(z) { const K = D.K, d = K.decal(vineTex(), z.x, z.z, { r: z.r, c: 0x204a18, e: 0xc8ffb0, a: 0, ov: 0.45 }); z._vp = 0;
      K.put(d, (z.max || 3) + 0.4, (k, dt, it, o, t) => { const live = zoneAlive(z); z._vp = Math.max(0, z._vp - dt * 3); d.rotation.y = t * 0.3; const s = z.r * 2 * K.ease.out(K.clamp(t / 0.3, 0, 1)); d.scale.set(s, 1, s); K.alpha(d, live ? 0.6 + z._vp * 0.4 : Math.max(0, d.material.uniforms.uA.value - dt * 2)); if (!live && d.material.uniforms.uA.value <= 0) it.dead = true; }); },
    tick(z) { z._vp = 1; const K = D.K; for (let i = 0; i < K.n(4); i++) { const a = Math.random() * TAU, r = z.r * 0.75; K.p({ x: z.x + Math.sin(a) * r, y: 0.15, z: z.z + Math.cos(a) * r, cell: 'petal', color: 0xffe0f0, color1: 0x80ff90, size: 0.3, size1: 0.05, life: 0.5, spin: 4 }); } },
    hit(e) { if (throttle(e, '_yiC', 0.7)) vineCoil(e, 0.7); }
  };

  /* ═════════ 丙 金烏:三足金烏(喙、展翼、尾羽)凝成火鳥彈,沿真的追蹤方向俯衝;撞上那一下羽焰環炸開一次 ═════════ */
  const crowBullet = (b, s) => { beastBody(b, 'crow', { c: 0xff5010, e: 0xfff0a0, s: s || 1.5, ov: 0.35 }); const core = D.K.mesh(sph(), D.K.glow({ c: 0xff8020, e: 0xfff4c0, a: 1, ov: 0.3, core: 1 }), { s: 0.18, y: 0.62 }); b._body.add(core); };
  const crowTrail = (b, dt) => { const K = D.K, bx = -b.vx / (b.speed || 10), bz = -b.vz / (b.speed || 10); if (b._body) b._body.userData.m.scale.x = (b._body.userData.m.userData.s0 || (b._body.userData.m.userData.s0 = b._body.userData.m.scale.x)) * (1 + Math.sin(K.G().time * 22) * 0.12);
    if (Math.random() < dt * 40) K.p({ x: b.x + bx * 0.6, y: 0.65, z: b.z + bz * 0.6, vx: bx * 1.5, vy: 0.3, vz: bz * 1.5, cell: 'flame', color: 0xffe8b0, color1: 0xff4010, size: 0.55, size1: 0.05, life: 0.3, rot: 0 }); };
  S.bing = {
    cast() { castGlyph('丙', 0x401008, 0xffe0a0); },
    bullet(b) { crowBullet(b, 1.6); }, trail(b, dt) { crowTrail(b, dt); }, end() { },
    shock(x, z, r) { fireFeather(x, z, r); },
    hit(e) { D.K.spray(e.x, D.K.eh(e), e.z, { n: 3, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, speed: 2, size: 0.4, size1: 0.05, life: 0.3 }); }
  };

  /* ═════════ 丁 燭龍:燭龍龍首在主角前方睜眼,口吐細長火柱,龍頭照引擎真的追蹤或掃動方向轉;1.5 秒後閉眼收光 ═════════ */
  const candleDragon = (z, o) => {
    const K = D.K, G = K.G(), head = flatBeast('dragonhead', { c: 0x701808, e: 0xffd080, s: 1.5, y: 0.9, ov: 0.4 });
    const eye = K.mesh(sph(), K.glow({ c: 0xffc040, e: 0xffffff, a: 1, ov: 0.3, core: 1 }), { s: 0.01 });
    const beam = K.mesh(K.geo('gzBeam', () => { const c = new (T3().CylinderGeometry)(0.16, 0.22, 1, 10, 1, true); c.rotateX(Math.PI / 2); c.translate(0, 0, 0.5); return c; }), K.glow({ c: 0xff5010, e: 0xfff0b0, a: 1, ov: 0.3, core: 0.8 }));
    const core = K.mesh(K.geo('gzBeamC', () => { const c = new (T3().CylinderGeometry)(0.05, 0.07, 1, 8); c.rotateX(Math.PI / 2); c.translate(0, 0, 0.5); return c; }), K.glow({ c: 0xffe0a0, e: 0xffffff, a: 1, ov: 0.3, core: 1 }));
    const g = K.group(); g.add(head); g.add(eye); g.add(beam); g.add(core);
    K.put(g, (z.max || 1.5) + 0.35, (k, dt, it, ob, t) => {
      const live = zoneAlive(z); if (!live && it._e == null) it._e = t; const f = it._e == null ? K.clamp(t / 0.12, 0, 1) : 1 - (t - it._e) / 0.3; if (f <= 0) { it.dead = true; return; }
      const a = z.ang != null ? z.ang : G.p.face, L = z.len || 6, q = K.at(G.p.x, G.p.z, a, 0.7);
      g.position.set(q.x, 0, q.z); g.rotation.y = a; head.position.set(0, 0.9, -0.2);
      eye.position.set(0, 1.1, 0.1); eye.scale.set(0.2 * f, 0.08 * f + 0.02, 0.2 * f);
      beam.position.set(0, 0.85, 0.3); core.position.copy(beam.position); const bl = (L - 0.4) * K.clamp((t - 0.05) / 0.12, 0, 1) * (it._e == null ? 1 : f);
      beam.scale.set(f * (1 + Math.sin(t * 30) * 0.1), f, bl); core.scale.set(f, f, bl);
      if (live && Math.random() < dt * 30) { const p = K.at(q.x, q.z, a, 0.3 + bl); K.p({ x: p.x, y: 0.8, z: p.z, cell: 'flame', color: 0xffe0a0, color1: 0xff3010, size: 0.7, size1: 0.1, life: 0.25, rot: 0 }); }
    });
  };
  S.ding = {
    cast() { castGlyph('丁', 0x401008, 0xffe0a0); },
    zone(z) { if (z.cast === 'beam') candleDragon(z, {}); },
    hit(e) { if (throttle(e, '_dg', 0.24)) D.K.spray(e.x, D.K.eh(e), e.z, { n: 3, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, speed: 2, up: 1, size: 0.45, size1: 0.05, life: 0.3, rot: 0 }); }
  };

  /* ═════════ 戊 不周山:雲紋天柱懸在鎖定處直落,土層碎裂與命中同一刻;主角身上留石甲紋 ═════════ */
  const pillarGeo = () => D.K.geo('gzPillar', () => { const T = T3(), c = new T.CylinderGeometry(0.55, 0.65, 3.4, 10, 6); c.translate(0, 1.7, 0); const r1 = new T.TorusGeometry(0.66, 0.09, 6, 16); r1.rotateX(Math.PI / 2); r1.translate(0, 0.9, 0); const r2 = r1.clone(); r2.translate(0, 1.4, 0); return F.jitter(D.K.merge([c, r1, r2])); });
  const pillarDrop = (x, z, o) => {
    const K = D.K, m = K.mesh(pillarGeo(), K.solid({ c: 0x9a8668, e: 0xffe8b0, h: 0xffffff, rim: 0.9, ns: 5, stripe: 0.3 }), { x, z, s: o.s || 1 });
    const T0 = o.fall || 0.08, hold = o.hold || 0.5;
    K.put(m, T0 + hold + 0.5, (k, dt, it, ob, t) => { m.position.y = t < T0 ? 5 * (1 - t / T0) : -K.clamp((t - T0 - hold) / 0.5, 0, 1) * 3.4 * (o.s || 1); if (t > T0 + hold) K.U(m, 'uDis', K.clamp((t - T0 - hold) / 0.5, 0, 1)); });
    K.later(T0, () => { const c = K.decal(P.crackTex(10), x, z, { r: o.r || 2, c: 0x2a1c10, e: 0xffd890, a: 1, ov: 0.6 }); K.put(c, 1.2, (k) => K.alpha(c, 1 - K.seg(k, 0.4, 1))); K.spray(x, 0.3, z, { n: 14, cell: 'shard', color: 0xd8c8a0, color1: 0x5a4a3a, speed: 6, size: 0.3, life: 0.5, grav: -14, blend: 1, up: 0.7 }); K.p({ x, y: 0.3, z, cell: 'smoke', color: 0xc8b898, size: 2, size1: 3.6, life: 0.6, alpha: 0.4, blend: 1 }); K.shake(o.shake || 0.25); K.stop(0.05); });
  };
  S.wu = {
    cast(G) { castGlyph('戊', 0x3a2810, 0xffe8b0); stoneBand(G, 'buzhou', 4); },
    spike(x, z) { pillarDrop(x, z, { r: 2 }); return true; },
    shock(x, z, r) { const st = D.state('wu'); if (st.n++) return; F.ring(x, z, r, { c: 0x8a6a40, e: 0xffe8b0, life: 0.3 }); },
    hit(e) { if (e.st && e.st.stun && e.st.stun.t > 0 && throttle(e, '_wuI', 1)) F.icon(e, F.iconTex('daze'), { dur: 1, c: 0xd8c8a0, e: 0xffffff, w: 0.5 }); }
  };

  /* ═════════ 己 息壤:會自己長的金褐神土跟著主角,範圍照真的慢慢變大;踩進來的怪腳下陷出足跡;治癒時一圈脈動流回主角 ═════════ */
  S.ji = {
    cast() { castGlyph('己', 0x3a2810, 0xffe8b0); },
    zone(z) {
      const K = D.K, d = K.decal(P.crackTex(7), z.x, z.z, { r: z.r, c: 0x5a3a18, e: 0xd8b070, a: 0, ov: 0.6, scroll: 0 }), b2 = K.decal(K.soft(), z.x, z.z, { r: z.r, c: 0x4a3010, e: 0xb08840, a: 0, ov: 0.5 });
      K.put(d, (z.max || 4) + 0.5, (k, dt, it, o, t) => { const live = zoneAlive(z); [d, b2].forEach(m => { m.position.x = z.x; m.position.z = z.z; const s = z.r * 2 * (1 + Math.sin(t * 3) * 0.03); m.scale.set(s, 1, s); }); d.rotation.y = t * 0.1;
        const a = live ? Math.min(1, t * 3) : Math.max(0, 1 - (t - (it._e = it._e == null ? t : it._e)) / 0.5); K.alpha(d, 0.65 * a); K.alpha(b2, 0.5 * a); if (!live && a <= 0) { it.dead = true; b2.visible = false; }
        if (live && Math.random() < dt * 10) { const an = Math.random() * TAU; K.p({ x: z.x + Math.sin(an) * z.r, y: 0.1, z: z.z + Math.cos(an) * z.r, vx: Math.sin(an) * 0.5, vy: 0.6, vz: Math.cos(an) * 0.5, cell: 'dot', color: 0xd8b070, size: 0.2, size1: 0.05, life: 0.5 }); } });
      K.put(b2, (z.max || 4) + 0.5, () => { });
    },
    tick(z) { const K = D.K; (K.G().enemies || []).forEach(e => { if (e.spawn <= 0 && Math.hypot(e.x - z.x, e.z - z.z) < z.r && throttle(e, '_jiF', 0.45)) { const f = K.decal(F.footTex ? F.footTex() : K.soft(), e.x, e.z, { r: 0.35, c: 0x2a1808, e: 0x8a6030, a: 0.8, ov: 0.6, rot: Math.random() * TAU }); K.put(f, 1, (k) => K.alpha(f, 0.8 * (1 - k))); } }); },
    puff() { const K = D.K, G = K.G(); F.ring(G.p.x, G.p.z, 0.3, { r0: 1.8, c: 0x308030, e: 0xd8ffb0, life: 0.4, a: 0.6 }); K.spray(G.p.x, 0.3, G.p.z, { n: 6, cell: 'dot', color: 0xb0ffa0, speed: 1, up: 2, size: 0.2, size1: 0.04, life: 0.5 }); }
  };

  /* ═════════ 庚 干將:寬刃先橫切、再回斬,第三拍改成長尖突刺;三道刀光照真的節奏與方向 ═════════ */
  S.geng = {
    cast() { castGlyph('庚', 0x303848, 0xf0f8ff); },
    slash(o) {
      const st = D.state('geng'), i = st.n++, a = o.ang, w = (o.wide || 2.2) / 2;
      if (i === 0) swing(o.x, o.z, a + w + 0.2, a - w - 0.2, { L: o.r * 0.7, W: 0.5, key: 'ganjiang', e: 0xffe8b0, c: 0x7a6a58, r: o.r, follow: 1 });
      else if (i === 1) swing(o.x, o.z, a - w - 0.2, a + w + 0.2, { L: o.r * 0.7, W: 0.5, key: 'ganjiang', e: 0xffe8b0, c: 0x7a6a58, r: o.r, follow: 1, tilt: -0.5 });
      else { swing(o.x, o.z, a, a, { thrust: 1, L: 2.6, W: 0.4, key: 'ganjiangT', e: 0xffffff, c: 0x8a8070, reach: o.r * 0.6, dur: 0.1, life: 0.35, tilt: 0, follow: 1 }); const K = D.K, ln = K.decal(P.lineTex(), o.x + Math.sin(a) * o.r / 2, o.z + Math.cos(a) * o.r / 2, { w: 0.5, h: o.r, rot: a, c: 0x606880, e: 0xffffff, a: 1, ov: 0.25, y: 0.9 }); K.put(ln, 0.3, (k) => { K.alpha(ln, 1 - k); ln.scale.x = 0.5 * (1 - k); }); }
    },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xf0f8ff, size: 1, size1: 0.2, life: 0.1 }); K.spray(e.x, K.eh(e), e.z, { n: 4, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xffb060, speed: 5, size: 0.25, size1: 0.03, life: 0.25 }); }
  };

  /* ═════════ 辛 莫邪:環形劍鞘一左一右彈出兩把窄劍,回旋時亮銀軌;護盾在身上是兩把交叉的薄劍框 ═════════ */
  const moyeBody = (b, s) => { const K = D.K, sw = K.mesh(P.moyeGeo(), K.solid({ c: 0x2a3440, e: 0x9ae8ff, h: 0xffffff, metal: 0.9, rim: 1.5, glow: 0.25, stripe: 0.7, ns: 6 }), { s: s || 0.9 }); const g = K.group(), spin = K.group(); spin.add(sw); g.add(spin); g.userData.spin = spin; b._body = g; b.mesh.add(g); };
  S.xin = {
    cast(G) {
      castGlyph('辛', 0x303848, 0xe8f8ff);
      const K = D.K, sh0 = G.p.shield, fr = K.group(); [-1, 1].forEach(s => { const sw = K.mesh(P.moyeGeo(), K.glow({ c: 0x60c0ff, e: 0xffffff, a: 0.8, ov: 0.25, core: 0.5 }), { s: 1.1 }); sw.rotation.set(0, s * 0.8, Math.PI / 2); fr.add(sw); });
      F.follow(fr, 6, F.heroPos, (k, dt, it, o, t, f) => { fr.position.y = 1.0; fr.rotation.y = K.G().p.face; const gone = G.p.shield <= Math.max(0, sh0 - 10) + 0.4 && t > 0.3; if (gone && it._e == null) { it._e = t; K.spray(G.p.x, 1, G.p.z, { n: 8, cell: 'shard', color: 0xe0f4ff, speed: 3, size: 0.2, life: 0.35, grav: -8, blend: 1 }); } const a = it._e == null ? K.clamp(t / 0.2, 0, 1) : 1 - (t - it._e) / 0.3; if (a <= 0) { it.dead = true; return; } K.alpha(fr, 0.55 * a); });
    },
    bullet(b) { moyeBody(b, 0.85); },
    trail(b, dt) { const K = D.K; if (b._body) b._body.userData.spin.rotation.y += dt * 18; if (Math.random() < dt * 40) K.p({ x: b.x, y: 0.8, z: b.z, cell: 'wisp', color: b.back ? 0xffffff : 0xb0e0ff, color1: 0x6080c0, size: b.back ? 0.6 : 0.4, size1: 0.1, life: b.back ? 0.35 : 0.2, alpha: 0.8 }); },
    end(b) { D.K.p({ x: b.x, y: 0.8, z: b.z, cell: 'flare', color: 0xe0f0ff, size: 0.8, size1: 0.1, life: 0.1 }); },
    hit(e) { D.K.p({ x: e.x, y: D.K.eh(e), z: e.z, cell: 'flare', color: 0xd8f0ff, size: 0.8, size1: 0.2, life: 0.1 }); }
  };

  /* ═════════ 壬 北冥:前方漩渦下鯤影盤游;真的拉扯 0.75 秒後漩渦內爆,水珠往外散、被弄濕的怪頭上有水滴 ═════════ */
  const swirlTex = () => D.K.tex('gzSwirl', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; for (let i = 0; i < 6; i++) { g.lineWidth = W * (0.01 + (i % 2) * 0.012); g.beginPath(); for (let j = 0; j <= 50; j++) { const k = j / 50, a = i / 6 * TAU + k * 4.2, r = W * 0.47 * (1 - k * 0.85); g.lineTo(W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r); } g.stroke(); } });
  const dropIcon = () => D.K.tex('gzDrop', 128, 128, (g, W) => { g.clearRect(0, 0, W, W); g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.moveTo(W / 2, W * 0.1); g.quadraticCurveTo(W * 0.85, W * 0.6, W / 2, W * 0.88); g.quadraticCurveTo(W * 0.15, W * 0.6, W / 2, W * 0.1); g.fill(); });
  S.ren = {
    cast() { castGlyph('壬', 0x102850, 0xd8f0ff); },
    zone(z) {
      const K = D.K, d = K.decal(swirlTex(), z.x, z.z, { r: z.r, c: 0x0a2a60, e: 0xa8e0ff, a: 0, ov: 0.4 }), kun = K.mesh(P.kunGeo(), K.solid({ c: 0x0a2a50, e: 0x60b0ff, rim: 1.2, glow: 0.2, ov: 0.7 }), { s: 0.9 });
      K.put(d, (z.max || 0.75) + 0.2, (k, dt, it, o, t) => { d.rotation.y = -t * 6; const s = z.r * 2 * (1 - k * 0.5); d.scale.set(s, 1, s); K.alpha(d, 0.8 * K.clamp(t / 0.15, 0, 1) * (1 - K.seg(k, 0.85, 1)));
        const a = t * 5, r = z.r * 0.6 * (1 - k * 0.6); kun.position.set(z.x + Math.sin(a) * r, 0.1, z.z + Math.cos(a) * r); kun.rotation.y = a; K.alpha(kun, 0.8 * (1 - K.seg(k, 0.8, 1))); });
      K.put(kun, (z.max || 0.75) + 0.2, () => { });
    },
    shock(x, z, r) { const K = D.K; K.p({ x, y: 0.6, z, cell: 'glow', color: 0x4090ff, size: 1.6, size1: 0.3, life: 0.12 }); K.later(0.06, () => { for (let i = 0; i < K.n(18); i++) { const a = i / 18 * TAU; K.p({ x, y: 0.5, z, vx: Math.sin(a) * r * 4, vy: 2.5, vz: Math.cos(a) * r * 4, cell: 'drop', color: 0xe0f4ff, color1: 0x3080d0, size: 0.3, size1: 0.1, life: 0.4, grav: -12, blend: 1, drag: 1 }); } F.ring(x, z, r, { c: 0x2060c0, e: 0xe0f4ff, life: 0.3 }); K.shake(0.12); }); },
    hit(e) { if (throttle(e, '_renI', 1)) F.icon(e, dropIcon(), { dur: 4, c: 0x2060c0, e: 0xd8f0ff, w: 0.32 }); }
  };

  /* ═════════ 癸 甘霖:細雨絲從鎖定區上方落下,荷葉狀水紋一跳一跳;主角的治癒是一滴甘露落回身上 ═════════ */
  const lotusTex = () => D.K.tex('gzLotus', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = W * 0.02; g.beginPath(); g.arc(W / 2, W / 2, W * 0.4, 0.2, TAU - 0.2); g.lineTo(W / 2, W / 2); g.closePath(); g.stroke(); g.strokeStyle = 'rgba(0,255,0,1)'; g.lineWidth = W * 0.01; for (let i = 0; i < 9; i++) { const a = 0.4 + i / 9 * (TAU - 0.8); g.beginPath(); g.moveTo(W / 2, W / 2); g.lineTo(W / 2 + Math.cos(a) * W * 0.38, W / 2 + Math.sin(a) * W * 0.38); g.stroke(); } });
  S.gui = {
    cast() { castGlyph('癸', 0x102850, 0xd8f0ff); },
    zone(z) {
      const K = D.K, d = K.decal(K.soft(), z.x, z.z, { r: z.r, c: 0x0a2a50, e: 0x80c0ff, a: 0, ov: 0.35 });
      K.put(d, (z.max || 4) + 0.4, (k, dt, it, o, t) => { const live = zoneAlive(z); K.alpha(d, live ? 0.35 * Math.min(1, t * 3) : Math.max(0, d.material.uniforms.uA.value - dt)); if (!live && d.material.uniforms.uA.value <= 0) it.dead = true;
        if (live) for (let q = 0; q < 2; q++) if (Math.random() < dt * 30) { const a = Math.random() * TAU, dd = Math.sqrt(Math.random()) * z.r; K.p({ x: z.x + Math.sin(a) * dd, y: 3.2, z: z.z + Math.cos(a) * dd, vx: 0, vy: -11, vz: 0, cell: 'spark', stretch: true, color: 0xe8f4ff, color1: 0x80b0e0, size: 0.18, size1: 0.08, life: 0.28 }); } });
    },
    tick(z) { const K = D.K; for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, dd = Math.sqrt(Math.random()) * z.r * 0.8; const l = K.decal(lotusTex(), z.x + Math.sin(a) * dd, z.z + Math.cos(a) * dd, { r: 0.5, c: 0x1a5a40, e: 0xd8fff0, a: 0.8, ov: 0.4, rot: Math.random() * TAU }); K.put(l, 0.7, (k) => { const s = 1 + k * 0.8; l.scale.set(s, 1, s); K.alpha(l, 0.8 * (1 - k)); }); } },
    puff(x, z) { const K = D.K, G = K.G(); if (Math.hypot(x - G.p.x, z - G.p.z) < 0.3) { K.p({ x, y: 2.2, z, vx: 0, vy: -5, vz: 0, cell: 'drop', color: 0xe8fff0, color1: 0x80ffb0, size: 0.4, size1: 0.2, life: 0.4, blend: 1 }); K.later(0.4, () => F.ring(G.p.x, G.p.z, 0.8, { r0: 0.2, c: 0x30a060, e: 0xd8ffe8, life: 0.35 })); } },
    hit(e) { if (throttle(e, '_guiI', 1)) F.icon(e, dropIcon(), { dur: 1.2, c: 0x2060c0, e: 0xd8f0ff, w: 0.3 }); }
  };

  /* ═════════ 子 靈鼠:三張符紙在主角身邊翻成三隻有耳有尾的靈鼠,各追各的怪;真的掉金幣時才叼著金幣跑回來 ═════════ */
  S.rat = {
    cast() { const K = D.K, h = K.hero(); K.spray(h.x, 1, h.z, { n: 6, cell: 'talisman', color: 0xfff0c0, color1: 0xd04030, speed: 2.5, size: 0.4, size1: 0.2, life: 0.4, spin: 8 }); },
    bullet(b) { beastBody(b, 'rat', { c: 0x2a4a70, e: 0xd8f0ff, s: 1.5 }); },
    trail(b, dt) { const K = D.K; if (b._body) b._body.userData.m.position.y = 0.6 + Math.abs(Math.sin(K.G().time * 25)) * 0.12; if (Math.random() < dt * 14) K.p({ x: b.x, y: 0.2, z: b.z, cell: 'dot', color: 0xd8f0ff, size: 0.12, size1: 0.02, life: 0.3 }); },
    end(b) { D.K.spray(b.x, 0.6, b.z, { n: 3, cell: 'talisman', color: 0xfff0c0, color1: 0xd04030, speed: 2, size: 0.25, size1: 0.1, life: 0.35, spin: 6 }); },
    hit(e) { const K = D.K, G = K.G(), n0 = (G.pickups || []).length; K.later(0.03, () => { const p = (G.pickups || []).slice(n0).find(q => q.kind === 'gold'); if (!p) return; const m = K.mesh(F.coinGeo(), K.solid({ c: 0xd8a020, e: 0xfff0a0, metal: 1, rim: 1, glow: 0.4 }), { s: 0.5 }); const r = flatBeast('rat', { c: 0x2a4a70, e: 0xd8f0ff, s: 0.9 }); const g = K.group(); g.add(r); g.add(m); m.position.set(0, 0.8, 0.3);
      K.put(g, 0.5, (k) => { const x = p.x + (G.p.x - p.x) * k, z = p.z + (G.p.z - p.z) * k; g.position.set(x, 0, z); g.rotation.y = Math.atan2(G.p.x - p.x, G.p.z - p.z); K.alpha(g, 1 - K.seg(k, 0.8, 1)); }); }); }
  };

  /* ═════════ 丑 鐵牛:低頭的鐵牛帶著厚重鐵角沿真的衝鋒路線奔過;每一步的蹄印留在地上,撞上時翻出土浪 ═════════ */
  const chargeBeast = (G, kind, o) => { const K = D.K, g = K.group(), m = flatBeast(kind, { c: o.c, e: o.e, s: o.s || 2, y: 0.7 }); g.add(m); if (o.rider) { const r = flatBeast(o.rider, { c: 0x2a4a70, e: 0xd8f0ff, s: 0.8, y: 1.0 }); r.position.z = -0.1; g.add(r); }
    F.follow(g, o.life || 0.6, F.heroPos, (k, dt, it, ob, t) => { const d = G.p.dash; g.rotation.y = d ? d.ang : G.p.face; m.position.y = 0.7 + Math.abs(Math.sin(t * 22)) * 0.1; if (!d && t > 0.12 && it._e == null) it._e = t; if (it._e != null) { const f = 1 - (t - it._e) / 0.2; if (f <= 0) { it.dead = true; return; } K.alpha(g, f); } }); };
  const hoof = (x, z, a, c) => { const K = D.K, h = K.decal(F.hoofTex ? F.hoofTex() : K.soft(), x, z, { r: 0.4, c: c || 0x2a1808, e: 0x9a7040, a: 0.9, ov: 0.6, rot: a }); K.put(h, 1.4, (k) => K.alpha(h, 0.9 * (1 - K.seg(k, 0.5, 1)))); K.spray(x, 0.15, z, { n: 3, cell: 'smoke', color: 0xb8a888, speed: 1, size: 0.4, size1: 0.8, life: 0.4, alpha: 0.4, blend: 1 }); };
  S.ox = {
    cast(G) { castGlyph('丑', 0x3a2810, 0xffe8b0); chargeBeast(G, 'ox', { c: 0x3a3a40, e: 0xd8d0c0, s: 2.8 }); },
    puff(x, z) { const G = D.K.G(); hoof(x, z, G.p.dash ? G.p.dash.ang : G.p.face); },
    shock(x, z, r) { const K = D.K; F.ring(x, z, r, { c: 0x8a6a40, e: 0xffe8b0, life: 0.3 }); K.spray(x, 0.2, z, { n: 12, cell: 'shard', color: 0xb8a080, color1: 0x5a4030, speed: 5, size: 0.3, life: 0.45, grav: -12, blend: 1, up: 0.8 }); K.shake(0.15); },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 6, cell: 'shard', color: 0xb8a080, speed: 4, size: 0.25, life: 0.4, grav: -12, blend: 1, up: 0.8 }); }
  };

  /* ═════════ 寅 嘯虎:虎面在主角前張口,三層聲波沿真的扇形傳出;連擊越高鬃毛線越多但範圍不變;弱攻記號留在怪上 ═════════ */
  const weakTex = () => F.iconTex('weak');
  const arcGeo = (wide, th) => D.K.geo('gzArc:' + wide.toFixed(2) + ':' + th, () => { const g = new (T3().RingGeometry)(1 - th, 1, 32, 1, Math.PI / 2 - wide / 2, wide); g.rotateX(-Math.PI / 2); return g; });
  const roarFan = (x, z, a, r, wide, o) => { const K = D.K; for (let i = 0; i < (o.n || 3); i++) K.later(i * (o.gap || 0.07), () => { const f = K.mesh(arcGeo(wide, o.th || 0.12), K.glow({ c: o.c || 0x2a5020, e: o.e || 0xe8ffd0, a: 0.75, ov: 0.3, core: 0.4, side: THREE.DoubleSide }), { x, y: (o.y || 0.4) + i * 0.05, z }); f.rotation.y = a + Math.PI; K.put(f, o.life || 0.35, (k) => { const s = 0.3 + (r - 0.3) * K.ease.out(k); f.scale.setScalar(s); K.alpha(f, 0.75 * (1 - K.seg(k, 0.5, 1))); }); }); };
  S.tiger = {
    slash(o) {
      const K = D.K, G = K.G(), face = standBeast('tiger', { c: 0x8a4a10, e: 0xfff0c0, s: 1.8 }), chain = Math.min(20, G._gzChain || 0);
      K.put(face, 0.6, (k, dt, it, ob, t) => { const q = K.at(G.p.x, G.p.z, o.ang, 0.9); face.position.set(q.x, 1.4, q.z); K.face(face); face.scale.setScalar(1.8 * (1 + 0.15 * Math.sin(K.clamp(t / 0.2, 0, 1) * Math.PI))); K.alpha(face, Math.min(1, t * 8) * (1 - K.seg(k, 0.6, 1))); });
      roarFan(o.x, o.z, o.ang, o.r, o.wide, {});
      for (let i = 0; i < Math.round(chain / 2); i++) { const a = o.ang + (Math.random() - 0.5) * o.wide; K.p({ x: o.x, y: 0.8, z: o.z, vx: Math.sin(a) * 10, vy: 0, vz: Math.cos(a) * 10, cell: 'spark', stretch: true, color: 0xffd890, color1: 0xa05010, size: 0.25, size1: 0.04, life: o.r / 10 }); }
      K.shake(0.12);
    },
    hit(e) { if (throttle(e, '_tgI', 0.5)) F.icon(e, weakTex(), { dur: 3, c: 0x5a2a10, e: 0xffd0a0, w: 0.4 }); }
  };

  /* ═════════ 卯 月兔:月兔蹬出一道弧形月影,跳往引擎決定的安全方向;起點坐著真的月兔替身;替身在場時連擊倒數刻度凝住 ═════════ */
  const rabbitDecoy = (G, d, o) => {
    const K = D.K, r = standBeast('rabbit', { c: o.c || 0x8a90c0, e: 0xffffff, s: 1.4 }), moon = K.decal(K.ringTex(), d.x, d.z, { r: 0.8, c: 0x404880, e: 0xf0f4ff, a: 0.5, ov: 0.35 }), clk = K.board(P.clockTex(), { w: 0.6, h: 0.6, c: 0x303860, e: 0xffffff, ov: 0.35 }), hp0 = d.hp;
    const g = K.group(); g.add(r); g.add(clk); r.position.y = 0.75; clk.position.y = 1.75;
    K.put(g, (d.t || 2.5) + 0.6, (k, dt, it, ob, t) => {
      const alive = G.decoys.indexOf(d) >= 0; if (!alive && it._e == null) { it._e = t; K.spray(d.x, 0.8, d.z, { n: 10, cell: 'twinkle', color: 0xffffff, color1: 0x8090d0, speed: 3, size: 0.3, size1: 0.04, life: 0.5 }); }
      const out = it._e == null ? 0 : (t - it._e) / 0.35; if (out >= 1) { it.dead = true; moon.visible = false; return; }
      g.position.set(d.x, 0, d.z); moon.position.set(d.x, 0.06, d.z); K.face(r); K.face(clk); const hurt = 1 - K.clamp(d.hp / (hp0 || 1), 0, 1);
      K.alpha(r, (1 - hurt * 0.4) * K.clamp(t / 0.15, 0, 1) * (1 - out)); clk.visible = !!o.clock && G.time < (G._gzPause || 0); K.alpha(moon, 0.5 * (1 - out));
    });
  };
  S.rabbit = {
    cast(G, ctx, made) {
      const K = D.K, from = (made && made.decoys && made.decoys[0]) || K.hero(), x0 = from.x, z0 = from.z;
      F.decoys(G, made).forEach(d => rabbitDecoy(G, d, { clock: 1 }));
      const arc = K.mesh(P.crescentGeo(), K.glow({ c: 0xa0b0ff, e: 0xffffff, a: 0.9, ov: 0.25, core: 0.5 }), { s: 1.2 }); arc.rotation.x = -Math.PI / 2;
      K.put(arc, 0.4, (k) => { const G2 = K.G(); arc.position.set((x0 + G2.p.x) / 2, 0.6 + Math.sin(k * Math.PI) * 0.8, (z0 + G2.p.z) / 2); arc.rotation.z = Math.atan2(G2.p.x - x0, G2.p.z - z0); K.alpha(arc, 0.9 * (1 - k)); });
    },
    puff(x, z) { D.K.p({ x, y: 0.3, z, cell: 'twinkle', color: 0xffffff, color1: 0xa0b0ff, size: 0.35, size1: 0.05, life: 0.4 }); }
  };

  /* ═════════ 辰 蒼龍:青鱗長龍沿真的穿透彈道蜿蜒,龍身是跟著彈道的一節節鱗片;雷光只在碰到的地方閃 ═════════ */
  const serpent = (b, o) => {
    const K = D.K, n = o.n || 12, segs = [], hist = [], mat = K.solid({ c: o.c, e: o.e, h: 0xffffff, rim: 1.3, glow: o.glow || 0.3, metal: 0.4, ns: 4 });
    const head = flatBeast(o.head || 'dragonhead', { c: o.hc || o.c, e: o.e, s: o.hs || 1.5, y: 0.85, ov: 0.4 });
    for (let i = 0; i < n; i++) { const m = K.mesh(sph(), mat, { s: (o.r || 0.32) * (1 - i / n * 0.6) }); segs.push(m); }
    const g = K.group(); segs.forEach(m => g.add(m)); g.add(head);
    b._ser = { hist, segs, head, n, gap: o.gap || 0.25 };
    K.put(g, (b.life || 2) + 0.8, (k, dt, it, ob, t) => {
      const alive = !b.dead && (K.G().bullets || []).indexOf(b) >= 0; if (alive) { hist.unshift({ x: b.x, z: b.z, t }); if (hist.length > 200) hist.pop(); } else if (it._e == null) it._e = t;
      const out = it._e == null ? 0 : (t - it._e) / 0.4; if (out >= 1) { it.dead = true; return; }
      let j = 0, acc = 0; const want = (i) => (i + 1) * b._ser.gap;
      for (let i = 0; i < n; i++) { while (j < hist.length - 1 && acc < want(i)) { acc += Math.hypot(hist[j].x - hist[j + 1].x, hist[j].z - hist[j + 1].z); j++; } const p = hist[Math.min(j, hist.length - 1)] || { x: b.x, z: b.z }; segs[i].position.set(p.x, 0.75 + Math.sin(t * 10 - i * 0.7) * (o.wave || 0.18), p.z); segs[i].visible = hist.length > 1; }
      const h0 = hist[0] || { x: b.x, z: b.z }, h1 = hist[3] || h0; head.position.set(h0.x, 0.85, h0.z); head.rotation.y = Math.atan2(h0.x - h1.x, h0.z - h1.z) + Math.PI; head.visible = it._e == null;
      if (out > 0) K.alpha(g, 1 - out);
    });
  };
  S.dragon = {
    cast() { castGlyph('辰', 0x103040, 0xc8f8ff); },
    bullet(b) { serpent(b, { c: 0x1a5a50, e: 0x9af0ff, hc: 0x1a5a50, n: 14, r: 0.36, gap: 0.28 }); b._body = D.K.group(); b.mesh.add(b._body); },
    trail(b, dt) { const K = D.K; if (Math.random() < dt * 10) F.bolt(b.x, 0.8, b.z, b.x + (Math.random() - 0.5) * 1.2, 0.6, b.z + (Math.random() - 0.5) * 1.2, { w: 0.02, jag: 0.3, life: 0.07 }); },
    end() { },
    zap(x1, y1, z1, x2, y2, z2) { F.bolt(x1, y1, z1, x2, y2 || 0.6, z2, { w: 0.03, jag: 0.3, life: 0.1 }); },
    hit(e) { D.K.p({ x: e.x, y: D.K.eh(e), z: e.z, cell: 'flare', color: 0xc0f0ff, size: 1, size1: 0.2, life: 0.1 }); },
    puff() { }
  };

  /* ═════════ 巳 騰蛇:墨綠長蛇的頭引導真的追蹤,尾節收進命中點;三層毒用三個疊起來的毒印數 ═════════ */
  const poisonTex3 = () => D.K.tex('gzPoison3', 128, 128, (g, W) => { g.clearRect(0, 0, W, W); g.fillStyle = 'rgba(0,255,0,1)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(W * (0.2 + i * 0.3), W * 0.55, W * 0.13, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,1)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(W * (0.17 + i * 0.3), W * 0.5, W * 0.04, 0, TAU); g.fill(); } });
  S.snake = {
    cast() { castGlyph('巳', 0x203010, 0xc8ff80); },
    bullet(b) { serpent(b, { c: 0x1a3a18, e: 0xb0ff70, n: 12, r: 0.2, gap: 0.18, head: 'dragonhead', hs: 0.9, wave: 0.08 }); b._body = D.K.group(); b.mesh.add(b._body); },
    trail(b, dt) { if (Math.random() < dt * 14) D.K.p({ x: b.x, y: 0.6, z: b.z, cell: 'drop', color: 0xc8ff80, color1: 0x305010, size: 0.15, size1: 0.04, life: 0.3, grav: -6, blend: 1 }); },
    end() { },
    hit(e) { if (throttle(e, '_snI', 2)) F.icon(e, poisonTex3(), { dur: 3, c: 0x305010, e: 0xc8ff80, w: 0.5 }); D.K.spray(e.x, D.K.eh(e), e.z, { n: 4, cell: 'drop', color: 0xc8ff80, speed: 2.5, size: 0.2, size1: 0.05, life: 0.35, grav: -8, blend: 1 }); }
  };

  /* ═════════ 午 天馬:展翼天馬跟著真的衝撞路線奔過,蹄痕落火;只有真的打倒怪、再衝一段時才轉向下一隻 ═════════ */
  S.horse = {
    cast(G) { castGlyph('午', 0x401008, 0xffe0a0); const st = D.state('horse'); st.last = -1; },
    zone(z) {
      const K = D.K, G = K.G(), st = D.state('horse');
      if (G.time - (st.last || -9) > 0.05) { st.last = G.time; const pts = (G.zones || []).filter(q => q.horseTrail && q.life > (q.max || 2) - 0.1); if (pts.length) { const a = pts[0], b2 = pts[pts.length - 1]; F.horseRun({ x: a.x, z: a.z }, { x: b2.x + (b2.x - a.x) * 0.15, z: b2.z + (b2.z - a.z) * 0.15 }, { life: 0.3, h: 0.5, c: 0xffc080 }); } }
      const ang = Math.random() * TAU; const h = K.decal(F.hoofTex ? F.hoofTex() : K.soft(), z.x, z.z, { r: 0.45, c: 0x401000, e: 0xff9040, a: 0.9, ov: 0.55, rot: ang });
      K.put(h, (z.max || 2) + 0.3, (k, dt, it, o, t) => { const live = zoneAlive(z); K.alpha(h, live ? 0.9 : Math.max(0, h.material.uniforms.uA.value - dt * 3)); if (live && Math.random() < dt * 5) K.p({ x: z.x + (Math.random() - 0.5) * 0.5, y: 0.15, z: z.z + (Math.random() - 0.5) * 0.5, vx: 0, vy: 1.2, vz: 0, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, size: 0.4, size1: 0.05, life: 0.4, rot: 0 }); if (!live && h.material.uniforms.uA.value <= 0) it.dead = true; });
    },
    hit(e) { if (throttle(e, '_hoI', 0.4)) D.K.spray(e.x, D.K.eh(e), e.z, { n: 4, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, speed: 3, size: 0.4, size1: 0.05, life: 0.3 }); }
  };

  /* ═════════ 未 祥羊:祥羊雙角結成金色祈福玉環;羊雲柔光包住主角,治癒是綠光、護盾是玉白邊框 ═════════ */
  const jadeRim = (G, amt, dur, o) => { const K = D.K, sh0 = G.p.shield, rim = K.mesh(K.geo('gzJadeRim', () => { const t = new (T3().TorusGeometry)(0.9, 0.06, 8, 40); t.rotateX(Math.PI / 2); return t; }), K.solid({ c: o.c || 0xd8f0e0, e: 0xffffff, h: 0xffffff, rim: 1.5, metal: 0.5, glow: 0.4 }));
    F.follow(rim, dur, F.heroPos, (k, dt, it, ob, t) => { rim.position.y = 0.2 + Math.sin(t * 2) * 0.05; const left = K.clamp((G.p.shield - (sh0 - amt)) / amt, 0, 1); if (left <= 0.02 && t > 0.3 && it._e == null) { it._e = t; K.spray(G.p.x, 0.3, G.p.z, { n: 10, cell: 'shard', color: 0xe8fff0, speed: 3, size: 0.2, life: 0.35, grav: -8, blend: 1 }); } const f = it._e == null ? K.ease.back(K.clamp(t / 0.25, 0, 1)) : 1 - (t - it._e) / 0.3; if (f <= 0) { it.dead = true; return; } rim.scale.setScalar(f * (1 + (o.r || 0))); K.alpha(rim, 0.5 + 0.5 * left); }); };
  S.goat = {
    ringMark(x, z, r, color, dur) {
      const K = D.K, G = K.G(), g = standBeast('goat', { c: 0xa08040, e: 0xfff4d0, s: 1.6 }); K.put(g, 0.9, (k, dt, it, o, t) => { g.position.set(G.p.x, 1.9 + k * 0.4, G.p.z - 0.3); K.face(g); K.alpha(g, Math.min(1, t * 6) * (1 - K.seg(k, 0.6, 1))); });
      const ring = K.decal(K.ringTex(), x, z, { r, c: 0x806020, e: 0xfff0c0, a: 0.9, ov: 0.35 }); K.put(ring, dur, (k) => { ring.position.set(G.p.x, 0.06, G.p.z); ring.rotation.y = k * 2; K.alpha(ring, 0.9 * (1 - K.seg(k, 0.6, 1))); });
      for (let i = 0; i < K.n(8); i++) { const a = i / 8 * TAU; K.p({ x: G.p.x + Math.sin(a) * 1.4, y: 0.4, z: G.p.z + Math.cos(a) * 1.4, vx: -Math.sin(a) * 2, vy: 1.4, vz: -Math.cos(a) * 2, cell: 'cloud', color: 0xffffff, color1: 0xc0ffd0, size: 0.6, size1: 0.2, life: 0.6, alpha: 0.6, blend: 1 }); }
      jadeRim(G, 6, 6, {});
    },
    puff() { }
  };

  /* ═════════ 申 靈猴:拔下的金毛化成真的分身,三顆仙桃一顆顆拋過去;分身消失時散成一撮金毛 ═════════ */
  const monkeyDecoy = (G, d, o) => {
    const K = D.K, m = standBeast('monkey', { c: o.c || 0x8a5a20, e: 0xffe0a0, s: 1.4 }), hp0 = d.hp;
    K.put(m, (d.t || 3) + 0.5, (k, dt, it, ob, t) => {
      const alive = G.decoys.indexOf(d) >= 0; if (!alive && it._e == null) { it._e = t; K.spray(d.x, 0.8, d.z, { n: 14, cell: 'wisp', color: 0xffe080, color1: 0xa06010, speed: 3, size: 0.4, size1: 0.1, life: 0.6, grav: -3, rot: 0 }); }
      const out = it._e == null ? 0 : (t - it._e) / 0.25; if (out >= 1) { it.dead = true; return; }
      m.position.set(d.x, 0.75 + Math.abs(Math.sin(t * 6)) * 0.08, d.z); K.face(m); K.alpha(m, (1 - (1 - K.clamp(d.hp / (hp0 || 1), 0, 1)) * 0.4) * K.clamp(t / 0.15, 0, 1) * (1 - out));
    });
    K.spray(d.x, 1, d.z, { n: 6, cell: 'wisp', color: 0xffe080, speed: 2, size: 0.3, size1: 0.1, life: 0.35 });
  };
  const peachBody = (b) => { const K = D.K, g = K.group(), p = K.mesh(sph(), K.solid({ c: 0xff90a0, e: 0xfff0e0, h: 0xffffff, rim: 1.2, glow: 0.3 }), { s: [0.26, 0.24, 0.26] }); const lf = K.mesh(K.geo('gzLeaf', () => { const s = new (T3().SphereGeometry)(0.1, 6, 4); s.scale(1.6, 0.3, 0.8); return s; }), K.solid({ c: 0x3a8030, e: 0xc8ff90, rim: 0.8 }), { x: 0.1, y: 0.24 }); g.add(p); g.add(lf); g.userData.p = g; b._body = g; b.mesh.add(g); b._t0 = D.K.G().time; };
  S.monkey = {
    cast(G, ctx, made) { castGlyph('申', 0x403010, 0xffe0a0); F.decoys(G, made).forEach(d => monkeyDecoy(G, d, {})); },
    bullet(b) { peachBody(b); },
    trail(b, dt) { const g = b._body; if (!g) return; const t = D.K.G().time - b._t0; g.position.y = Math.sin(Math.min(1, t / 0.3) * Math.PI) * 0.9; g.rotation.x += dt * 8; },
    end(b) { D.K.spray(b.x, 0.6, b.z, { n: 6, cell: 'splash', color: 0xffb0c0, speed: 3, size: 0.25, size1: 0.05, life: 0.35, grav: -10, blend: 1 }); },
    hit() { }
  };

  /* ═════════ 酉 金雞:金雞在日輪邊昂首啼鳴,周圍三格短促的聲紋擴開;被暈住的怪頭上有暈眩記號;連擊時間延長時多一圈刻度 ═════════ */
  S.rooster = {
    shock(x, z, r) {
      const K = D.K, G = K.G(), sun = K.board(P.sunTex(), { w: 2, h: 2, c: 0xff8010, e: 0xfff0a0, ov: 0.3 }), rc = standBeast('rooster', { c: 0xa06010, e: 0xfff4c0, s: 1.4 }), g = K.group(); g.add(sun); g.add(rc); rc.position.z = 0.05;
      K.put(g, 0.8, (k, dt, it, o, t) => { g.position.set(G.p.x, 2.1, G.p.z - 0.3); K.face(sun); K.face(rc); sun.rotateZ(t); rc.scale.setScalar(1.4 * (1 + 0.12 * Math.sin(K.clamp(t / 0.2, 0, 1) * Math.PI))); K.alpha(g, Math.min(1, t * 8) * (1 - K.seg(k, 0.6, 1))); });
      [0, 0.08, 0.16].forEach(d => K.later(d, () => F.ring(x, z, r, { r0: 0.5, c: 0x806010, e: 0xffe0a0, life: 0.25, a: 0.45 })));
      if (G._gzUntil != null) { const tk = K.decal(P.clockTex(), x, z, { r: 1.2, c: 0x604010, e: 0xfff0c0, a: 0.7, ov: 0.35 }); K.put(tk, 0.8, (k) => { tk.position.set(G.p.x, 0.07, G.p.z); tk.rotation.y = -k * 3; K.alpha(tk, 0.7 * (1 - k)); }); }
    },
    hit(e) { if (throttle(e, '_rsI', 0.8)) F.icon(e, F.iconTex('daze'), { dur: 0.8, c: 0xc0a040, e: 0xffffff, w: 0.5 }); }
  };

  /* ═════════ 戌 天狗:獵犬輪廓飛撲真的目標,咬痕變成灼金的倒數印;下一次挨打或時間到才爆 ═════════ */
  const biteTex = () => D.K.tex('gzBite', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = W * 0.04; g.beginPath(); g.arc(W / 2, W / 2, W * 0.42, 0, TAU); g.stroke(); g.fillStyle = 'rgba(0,255,0,1)'; [-1, 1].forEach(s => { for (let i = 0; i < 5; i++) { const x = W * (0.25 + i * 0.125); g.beginPath(); g.moveTo(x - W * 0.05, W / 2 + s * W * 0.18); g.lineTo(x, W / 2 + s * W * 0.04); g.lineTo(x + W * 0.05, W / 2 + s * W * 0.18); g.fill(); } }); });
  S.dog = {
    cast() { castGlyph('戌', 0x302040, 0xe0c8ff); },
    bullet(b) { beastBody(b, 'dog', { c: 0x3a2860, e: 0xe0d0ff, s: 1.5 }); },
    trail(b, dt) { const K = D.K; if (b._body) b._body.userData.m.position.y = 0.6 + Math.abs(Math.sin(K.G().time * 16)) * 0.25; if (Math.random() < dt * 20) K.p({ x: b.x, y: 0.6, z: b.z, cell: 'wisp', color: 0xd0c0ff, color1: 0x5030a0, size: 0.4, size1: 0.1, life: 0.25 }); },
    end() { },
    zone(z) {
      if (z.cast !== 'mark') return; const K = D.K, e = z.target || enemyAt(z.x, z.z, 0.8); const d = K.decal(biteTex(), z.x, z.z, { r: (e && e.r ? e.r : 0.5) + 0.5, c: 0x6a3010, e: 0xffd080, a: 1, ov: 0.45 });
      F.follow(d, (z.max || 3) + 0.1, e ? K.trackE(e) : () => ({ x: z.x, z: z.z }), (k, dt, it, o, t) => { d.position.y = 0.08; const live = zoneAlive(z); if (!live) { it.dead = true; return; } const s = ((e && e.r) || 0.5) * 2 + 1 + Math.sin(t * (6 + k * 20)) * 0.1; d.scale.set(s, 1, s); K.alpha(d, 0.7 + 0.3 * Math.sin(t * (6 + k * 20))); });
      const ob = z.onBoom; z.onBoom = (zz) => { if (ob) ob(zz); if (!zz.lost) D.draw(() => { const K2 = D.K, ch = Math.min(25, K2.G()._gzChain || 0), r = 1.5 + ch * 0.04; F.ring(zz.x, zz.z, r, { c: 0xa05010, e: 0xffe0a0, life: 0.3 }); K2.spray(zz.x, 0.8, zz.z, { n: 12, cell: 'spark', stretch: true, color: 0xffe0a0, color1: 0x8040c0, speed: 5, size: 0.3, size1: 0.04, life: 0.35 }); K2.shake(0.1); }); };
    },
    hit(e) { if (throttle(e, '_dgI', 0.5)) F.icon(e, F.iconTex('vuln'), { dur: 3, c: 0x502080, e: 0xffd0ff, w: 0.36 }); }
  };

  /* ═════════ 亥 福豬:憨厚的福豬玉雕和祥雲合成護身環;銅錢形的盾瓣照真的護盾消耗一片片淡掉;石甲紋四秒後消失 ═════════ */
  const coinRing = (G, amt, dur, o) => {
    const K = D.K, sh0 = G.p.shield, n = 8, coins = [], g = K.group(), cm = K.solid({ c: 0xb89030, e: 0xfff0b0, metal: 1, rim: 1.2, glow: 0.3 });
    for (let i = 0; i < n; i++) { const c = K.mesh(F.coinGeo(), cm, { s: 0.45 }); g.add(c); coins.push(c); }
    F.follow(g, dur, F.heroPos, (k, dt, it, ob, t) => { const left = K.clamp((G.p.shield - (sh0 - amt)) / amt, 0, 1), on = Math.ceil(left * n); const f = K.ease.back(K.clamp(t / 0.3, 0, 1)); if (on <= 0 && t > 0.3) { it.dead = true; return; }
      coins.forEach((c, i) => { const a = i / n * TAU + t * 0.8, r = (o.r || 1.1) * f; c.position.set(Math.sin(a) * r, 0.8 + Math.sin(t * 3 + i) * 0.1, Math.cos(a) * r); c.rotation.set(0, a, 0); c.visible = i < on; }); });
  };
  S.pig = {
    puff() {
      const K = D.K, G = K.G(), pig = standBeast('pig', { c: 0x6a9a80, e: 0xf0fff8, s: 1.6 });
      K.put(pig, 0.9, (k, dt, it, o, t) => { pig.position.set(G.p.x, 2 + k * 0.3, G.p.z - 0.3); K.face(pig); pig.scale.setScalar(1.6 * K.ease.back(K.clamp(t / 0.25, 0, 1))); K.alpha(pig, 1 - K.seg(k, 0.6, 1)); });
      coinRing(G, 18, 8, {}); stoneBand(G, 'pig', 4, { c: 0x8aa090, e: 0xe0fff0 });
      K.spray(G.p.x, 0.5, G.p.z, { n: 6, cell: 'cloud', color: 0xffffff, color1: 0xffd0e0, speed: 1.5, size: 0.6, size1: 0.2, life: 0.6, alpha: 0.6, blend: 1 });
    }
  };

  /* ═════════ 甲己合・化土 · 天柱崩:甲己兩字熔成土色山柱,多層岩塊朝鎖定處塌下;塌陷邊界就是真的三格 ═════════ */
  S.gzHeEarth = {
    cast(G) { const K = D.K, h = K.hero(); glyphAt('甲', h.x - 0.5, 2.3, h.z + 0.3, { c: 0x203818, e: 0xd8ffc0, s: 0.6 }); glyphAt('己', h.x + 0.5, 2.3, h.z + 0.3, { c: 0x3a2810, e: 0xffe8b0, s: 0.6 }); },
    spike(x, z) { const K = D.K, st = D.state('gzHeEarth'), i = st.n = (st.n || 0) + 1; const r = K.mesh(K.geo('gzBlock', () => F.jitter(new (T3().BoxGeometry)(0.9, 0.7, 0.9, 2, 2, 2))), K.solid({ c: 0x9a8264, e: 0xffe0a0, rim: 0.8, ns: 6 }), { s: 1.1 + (i % 3) * 0.2 });
      const sx = x + (Math.random() - 0.5) * 1.5, sz = z - 2.5; K.put(r, 0.9, (k, dt, it, o, t) => { const f = K.clamp(t / 0.12, 0, 1); r.position.set(sx + (x - sx) * f, 4 * (1 - f) + 0.35 - K.seg(t, 0.5, 0.9) * 0.7, sz + (z - sz) * f); r.rotation.set(t * 3, i, t * 2); if (t > 0.5) K.U(r, 'uDis', K.seg(t, 0.5, 0.9)); }); return true; },
    shock(x, z, r) { const K = D.K, st = D.state('gzHeEarthS'); if (st.n++) return; K.later(0.1, () => { const c = K.decal(P.crackTex(11), x, z, { r, c: 0x2a1c10, e: 0xffd890, a: 1, ov: 0.6 }); K.put(c, 1.3, (k) => K.alpha(c, 1 - K.seg(k, 0.4, 1))); F.ring(x, z, r, { c: 0x8a6a40, e: 0xffe8b0, life: 0.4 }); K.p({ x, y: 0.4, z, cell: 'smoke', color: 0xc8b898, size: 3, size1: 5, life: 0.7, alpha: 0.4, blend: 1 }); K.shake(0.3); K.stop(0.05); }); },
    hit(e) { if (e.st && e.st.stun && e.st.stun.t > 0 && throttle(e, '_heI', 1)) F.icon(e, F.iconTex('daze'), { dur: 1, c: 0xd8c8a0, e: 0xffffff, w: 0.5 }); }
  };

  /* ═════════ 乙庚合・化金 · 萬劍歸宗:兩柄主劍一開,八把精製飛劍往八方齊射;真的撞牆折返時劍尖迸火星、尾線換方向 ═════════ */
  const swordBody = (b, o) => { const K = D.K, sw = P.sword({ L: o.L || 1.1, W: o.W || 0.2, e: o.e || 0xd0e8ff, c: o.c || 0x6a7080, key: o.key || 'gzfly' }); sw.g.rotation.x = Math.PI / 2; const g = K.group(); g.add(sw.g); g.position.y = 0.2; b._body = g; b.mesh.add(g); };
  S.gzHeMetal = {
    cast(G) { const K = D.K; [-1, 1].forEach(s => swing(G.p.x, G.p.z, G.p.face + s * 0.3, G.p.face + s * 1.8, { L: 1.8, W: 0.4, key: 'gzHeM', r: 2, dur: 0.12, life: 0.3 })); },
    bullet(b) { swordBody(b, {}); const ob = b.onBounce; b.onBounce = function (bb) { if (ob) ob.apply(this, arguments); D.draw(() => D.K.spray(bb.x, 0.8, bb.z, { n: 8, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xffb060, speed: 5, size: 0.25, size1: 0.03, life: 0.25 })); }; },
    trail(b, dt) { if (Math.random() < dt * 30) D.K.p({ x: b.x, y: 0.8, z: b.z, cell: 'wisp', color: 0xe0f0ff, color1: 0x6080c0, size: 0.4, size1: 0.1, life: 0.2, alpha: 0.7 }); },
    end(b) { D.K.p({ x: b.x, y: 0.8, z: b.z, cell: 'flare', color: 0xe0f0ff, size: 0.7, size1: 0.1, life: 0.1 }); },
    hit(e) { D.K.p({ x: e.x, y: D.K.eh(e), z: e.z, cell: 'flare', color: 0xf0f8ff, size: 0.8, size1: 0.2, life: 0.1 }); }
  };

  /* ═════════ 丙辛合・化水 · 滄海橫流:金火與銀劍交融成滄海巨浪,水脊一層層沿真的扇面推出,被弄濕的怪留水滴印 ═════════ */
  S.gzHeWater = {
    slash(o) { const K = D.K; roarFan(o.x, o.z, o.ang, o.r, o.wide, { c: 0x0a3a80, e: 0xd8f4ff, th: 0.25, gap: 0.08, life: 0.5, y: 0.3 }); for (let i = 0; i < 3; i++) K.later(i * 0.08, () => { for (let j = 0; j < K.n(8); j++) { const a = o.ang + (Math.random() - 0.5) * o.wide; K.p({ x: o.x, y: 0.6, z: o.z, vx: Math.sin(a) * o.r * 2.2, vy: 2, vz: Math.cos(a) * o.r * 2.2, cell: 'splash', color: 0xe8f8ff, color1: 0x3080c0, size: 0.4, size1: 0.1, life: 0.45, grav: -6, blend: 1 }); } }); K.shake(0.15); },
    hit(e) { if (throttle(e, '_hwI', 1)) F.icon(e, dropIcon(), { dur: 5, c: 0x2060c0, e: 0xd8f0ff, w: 0.32 }); }
  };

  /* ═════════ 丁壬合・化木 · 萬木森羅:燭火與北冥水轉成木根;左、右、中三排刺照時序長出,中間那排最高最長 ═════════ */
  S.gzHeWood = {
    spike(x, z) { const st = D.state('gzHeWood'), i = st.n++; woodSpike(x, z, { s: i >= 12 ? 1.5 : 1.0, hold: i >= 12 ? 0.6 : 0.4 }); return true; },
    hit(e) { if (throttle(e, '_hwd', 2)) vineCoil(e, 2); }
  };

  /* ═════════ 戊癸合・化火 · 天火流星:不周山碎石裹著甘霖燒成燃殼流星,落在鎖定處;落點散開同大的火紋,每半秒一跳 ═════════ */
  S.gzHeFire = {
    ringMark(x, z, r, color, dur) {
      const K = D.K, m = K.mesh(K.geo('gzMeteor', () => F.jitter(new (T3().IcosahedronGeometry)(0.6, 1))), K.solid({ c: 0x4a2a18, e: 0xff7020, h: 0xffe0a0, rim: 1.4, glow: 0.6, ns: 5 }));
      const edge = K.decal(K.ringTex(), x, z, { r, c: 0x801808, e: 0xffc080, a: 0.4, ov: 0.4 });
      K.put(m, dur, (k, dt) => { m.position.set(x - 2 * (1 - k), 0.5 + 6 * (1 - K.ease.in(k)), z - 3 * (1 - k)); m.rotation.x += dt * 6; if (Math.random() < 0.8) K.p({ x: m.position.x, y: m.position.y, z: m.position.z, vx: 0, vy: 0.5, vz: 0, cell: 'flame', color: 0xffe8b0, color1: 0xff4010, size: 0.9, size1: 0.1, life: 0.35, rot: 0 }); K.alpha(edge, 0.4 + 0.5 * k); });
      K.put(edge, dur + 0.05, () => { });
    },
    shock(x, z, r) { const K = D.K; K.p({ x, y: 0.6, z, cell: 'glow', color: 0xff6020, size: r * 1.4, size1: r * 2, life: 0.2, alpha: 0.7 }); K.spray(x, 0.5, z, { n: 14, cell: 'shard', color: 0x8a5030, color1: 0x2a1408, speed: 6, size: 0.3, life: 0.5, grav: -12, blend: 1, up: 0.8 }); F.ring(x, z, r, { c: 0xff4010, e: 0xffe0a0, life: 0.35 }); K.shake(0.3); },
    zone(z) { fireZone2(z); }, tick(z) { F.pulse(z); },
    hit(e) { if (throttle(e, '_hfI', 0.45)) D.K.spray(e.x, 0.3, e.z, { n: 3, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, speed: 2, up: 1, size: 0.45, size1: 0.05, life: 0.3, rot: 0 }); }
  };
  const fireZone2 = (z) => F.fireSea(z, { n: Math.round(6 + z.r * 3), c: 0xff4a10, e: 0xffd070, pattern: P.crackTex(9), pc: 0x3a0c00, pe: 0xffa040 });

  /* ═════════ 子丑合 · 鼠牛奔金:鐵牛背上清楚坐著一隻靈鼠,牛角沿真的六格衝撞;被撞的怪在真的掉幣處亮出獎勵光 ═════════ */
  S.gzRatOx = {
    cast(G) { chargeBeast(G, 'ox', { c: 0x3a3a40, e: 0xffe0a0, rider: 'rat', life: 0.7, s: 2.8 }); },
    puff(x, z) { const G = D.K.G(); hoof(x, z, G.p.dash ? G.p.dash.ang : G.p.face, 0x403010); },
    hit(e) { const K = D.K, G = K.G(), n0 = (G.pickups || []).length; K.later(0.03, () => (G.pickups || []).slice(n0).filter(q => q.kind === 'gold').forEach(p => { K.p({ x: p.x, y: 0.5, z: p.z, cell: 'glow', color: 0xffd040, size: 1.2, size1: 0.4, life: 0.4 }); K.spray(p.x, 0.5, p.z, { n: 5, cell: 'coin', color: 0xffe080, speed: 2, up: 2, size: 0.25, size1: 0.1, life: 0.5, grav: -8 }); })); K.spray(e.x, K.eh(e), e.z, { n: 5, cell: 'shard', color: 0xb8a080, speed: 4, size: 0.25, life: 0.4, grav: -12, blend: 1, up: 0.8 }); }
  };

  /* ═════════ 寅亥合 · 虎嘯山林:福豬玉盾護身(護盾在就在),虎首從盾後張口發出五格嘯波;弱攻記號留在被打到的怪上 ═════════ */
  S.gzTigerPig = {
    shock(x, z, r) {
      const K = D.K, G = K.G(); coinRing(G, 25, 10, { r: 1.2 });
      const face = standBeast('tiger', { c: 0x8a4a10, e: 0xfff0c0, s: 2.2 }); K.put(face, 0.7, (k, dt, it, o, t) => { face.position.set(G.p.x, 1.8, G.p.z - 0.5); K.face(face); face.scale.setScalar(2.2 * (1 + 0.15 * Math.sin(K.clamp(t / 0.2, 0, 1) * Math.PI))); K.alpha(face, Math.min(1, t * 8) * (1 - K.seg(k, 0.6, 1))); });
      [0, 0.08, 0.16].forEach(d => K.later(d, () => F.ring(x, z, r, { r0: 0.6, c: 0x2a5020, e: 0xc8f0b0, life: 0.35, a: 0.4 }))); K.shake(0.15);
    },
    hit(e) { if (throttle(e, '_tpI', 0.5)) F.icon(e, weakTex(), { dur: 4, c: 0x5a2a10, e: 0xffd0a0, w: 0.4 }); }
  };

  /* ═════════ 卯戌合 · 天狗逐月:月兔替身留在原處;四隻赤焰天狗從月環照真的追咬路線飛出,和替身一眼分得開 ═════════ */
  S.gzRabbitDog = {
    cast(G, ctx, made) { F.decoys(G, made).forEach(d => { rabbitDecoy(G, d, {}); const K = D.K, mr = K.decal(K.ringTex(), d.x, d.z, { r: 1.4, c: 0x804020, e: 0xffe0c0, a: 0.8, ov: 0.35 }); K.put(mr, 0.6, (k) => { mr.rotation.y = k * 4; K.alpha(mr, 0.8 * (1 - k)); }); }); },
    bullet(b) { beastBody(b, 'dog', { c: 0xa02008, e: 0xffd080, s: 1.4 }); },
    trail(b, dt) { const K = D.K; if (b._body) b._body.userData.m.position.y = 0.6 + Math.abs(Math.sin(K.G().time * 16)) * 0.25; if (Math.random() < dt * 30) K.p({ x: b.x, y: 0.6, z: b.z, cell: 'flame', color: 0xffe0a0, color1: 0xff3010, size: 0.5, size1: 0.05, life: 0.3, rot: 0 }); },
    end(b) { fireFeather(b.x, b.z, 0.8); },
    hit() { }
  };

  /* ═════════ 辰酉合 · 龍吟鳳鳴:蒼龍青金雷身與金雞鳳羽在第一個真的目標會合,鏈雷分五段一段段折向目標 ═════════ */
  S.gzDragonRooster = {
    zap(x1, y1, z1, x2, y2, z2) {
      const K = D.K, st = D.state('gzDragonRooster'), i = st.n++;
      F.bolt(x1, 1, z1, x2, 0.9, z2, { w: 0.07, fork: 1, jag: 0.5, life: 0.18, c: 0x30a0c0, e: 0xffffff }); F.bolt(x1, 1.1, z1, x2, 1, z2, { w: 0.03, jag: 0.7, life: 0.14, c: 0xd09020, e: 0xfff0a0 });
      K.spray(x2, 1, z2, { n: 5, cell: 'feather', color: 0xfff0a0, color1: 0xd08020, speed: 3, size: 0.35, size1: 0.1, life: 0.4, spin: 5 });
      if (i === 0) { const d = standBeast('dragonhead', { c: 0x1a5a50, e: 0x9af0ff, s: 1.4 }), r = standBeast('rooster', { c: 0xa06010, e: 0xfff4c0, s: 1.2 }); [d, r].forEach((m, j) => K.put(m, 0.5, (k) => { m.position.set(x2 + (j ? 1 : -1) * 1.2 * (1 - K.ease.out(K.clamp(k * 3, 0, 1))), 1.8, z2); K.face(m); K.alpha(m, 1 - K.seg(k, 0.5, 1)); })); }
    },
    hit(e) { D.K.p({ x: e.x, y: D.K.eh(e), z: e.z, cell: 'flare', color: 0xfff0a0, size: 1.1, size1: 0.2, life: 0.1 }); }
  };

  /* ═════════ 巳申合 · 毒瘴幻身:靈猴先化成真的分身;騰蛇尾化成鎖定處的低毒霧;每一次真的毒傷,霧裡閃一道蛇紋 ═════════ */
  const snakeTex = () => D.K.tex('gzSnakeT', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = W * 0.04; g.beginPath(); for (let j = 0; j <= 60; j++) { const k = j / 60, a = k * 5, r = W * 0.42 * (1 - k * 0.7); g.lineTo(W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r); } g.stroke(); });
  S.gzSnakeMonkey = {
    cast(G, ctx, made) { F.decoys(G, made).forEach(d => monkeyDecoy(G, d, { c: 0x5a6a20 })); },
    zone(z) { const K = D.K, d = K.decal(K.soft(), z.x, z.z, { r: z.r, c: 0x203a10, e: 0x90d050, a: 0, ov: 0.35 });
      K.put(d, (z.max || 4) + 0.4, (k, dt, it, o, t) => { const live = zoneAlive(z); K.alpha(d, live ? 0.45 * Math.min(1, t * 3) : Math.max(0, d.material.uniforms.uA.value - dt)); if (!live && d.material.uniforms.uA.value <= 0) it.dead = true;
        if (live && Math.random() < dt * 8) { const a = Math.random() * TAU, dd = Math.sqrt(Math.random()) * z.r; K.p({ x: z.x + Math.sin(a) * dd, y: 0.2, z: z.z + Math.cos(a) * dd, vx: 0, vy: 0.3, vz: 0, cell: 'smoke', color: 0x80c040, size: 0.8, size1: 1.4, life: 0.9, alpha: 0.25, blend: 1 }); } }); },
    tick(z) { const K = D.K, s = K.decal(snakeTex(), z.x, z.z, { r: z.r * 0.8, c: 0x203a10, e: 0xd0ff90, a: 0.8, ov: 0.4, rot: Math.random() * TAU }); K.put(s, 0.35, (k) => K.alpha(s, 0.8 * (1 - k))); },
    hit(e) { if (throttle(e, '_smI', 0.45)) D.K.p({ x: e.x, y: 0.3, z: e.z, cell: 'bubble', color: 0xc8ff80, size: 0.3, size1: 0.4, life: 0.4, blend: 1 }); }
  };

  /* ═════════ 午未合 · 日月交輝:日盤裡奔馬、月盤裡祥羊相擁,聖光在三格內短震;治癒是祥雲流回主角 ═════════ */
  S.gzHorseGoat = {
    shock(x, z, r) {
      const K = D.K, G = K.G(), st = D.state('gzHorseGoat'); if (st.n++) return;
      const sun = K.board(P.sunTex(), { w: 1.7, h: 1.7, c: 0xff8010, e: 0xfff0a0, ov: 0.3 }), moon = K.board(K.ringTex(), { w: 1.5, h: 1.5, c: 0x6070a0, e: 0xffffff, ov: 0.3 });
      const hs = standBeast('horse', { c: 0xa04010, e: 0xfff0c0, s: 1.1 }), gs = standBeast('goat', { c: 0x8090c0, e: 0xffffff, s: 1.1 });
      [[sun, hs, -1], [moon, gs, 1]].forEach(([disc, b, s]) => K.put(disc, 0.8, (k, dt, it, o, t) => { const off = s * 1.3 * (1 - K.ease.out(K.clamp(t / 0.3, 0, 1))) + s * 0.45; disc.position.set(G.p.x + off, 2, G.p.z - 0.4); b.position.copy(disc.position); b.position.z += 0.05; K.face(disc); K.face(b); K.alpha(disc, 1 - K.seg(k, 0.6, 1)); K.alpha(b, 1 - K.seg(k, 0.6, 1)); }));
      [hs, gs].forEach(b => K.put(b, 0.8, () => { }));
      K.later(0.3, () => { F.ring(x, z, r, { r0: 0.5, c: 0xc0a040, e: 0xffffff, life: 0.3 }); K.p({ x, y: 0.8, z, cell: 'glow', color: 0xfff0b0, size: 2.4, size1: 3.2, life: 0.18, alpha: 0.6 }); });
    },
    puff() { const K = D.K, G = K.G(); for (let i = 0; i < K.n(6); i++) { const a = i / 6 * TAU; K.p({ x: G.p.x + Math.sin(a) * 1.6, y: 0.6, z: G.p.z + Math.cos(a) * 1.6, vx: -Math.sin(a) * 2.6, vy: 0.4, vz: -Math.cos(a) * 2.6, cell: 'cloud', color: 0xffffff, color1: 0xb0ffc0, size: 0.6, size1: 0.2, life: 0.6, alpha: 0.6, blend: 1 }); } },
    hit(e) { D.K.p({ x: e.x, y: D.K.eh(e), z: e.z, cell: 'flare', color: 0xfff4c0, size: 1, size1: 0.2, life: 0.1 }); }
  };

  /* ═════════ 三合局四款大招:全場效果只在主角周圍鋪一層淡地紋,真的落點才局部爆;不做假的吸怪 ═════════ */
  const sanFloor = (z, o) => { const K = D.K, G = K.G(), d = K.decal(o.tex(), G.p.x, G.p.z, { r: o.r || 9, c: o.c, e: o.e, a: 0, ov: 0.3, scroll: o.scroll || 0 });
    K.put(d, (z.max || 5) + 0.5, (k, dt, it, ob, t) => { const live = zoneAlive(z); d.position.set(G.p.x, 0.05, G.p.z); d.rotation.y = t * (o.spin || 0); K.alpha(d, live ? (o.a || 0.2) * Math.min(1, t * 2) : Math.max(0, d.material.uniforms.uA.value - dt)); if (!live && d.material.uniforms.uA.value <= 0) it.dead = true; if (o.upd) o.upd(t, dt, live); }); };
  const tideTex = () => D.K.tex('gzTide', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 2; for (let i = 0; i < 14; i++) { const y = (i + 0.5) / 14 * W; g.beginPath(); for (let x = 0; x <= W; x += 8) g.lineTo(x, y + Math.sin(x / W * TAU * 2 + i) * 5); g.stroke(); } });
  const passBy = (kind, o) => { const K = D.K, G = K.G(), m = standBeast(kind, { c: o.c, e: o.e, s: o.s || 3, ov: 0.3 }); K.put(m, o.life || 2.5, (k) => { m.position.set(G.p.x - 8 + 16 * k, o.y || 3.2, G.p.z - (o.dz || 5)); K.face(m); K.alpha(m, 0.5 * Math.sin(k * Math.PI)); }); };
  S.gzSanWater = {
    zone(z) { sanFloor(z, { tex: tideTex, c: 0x0a2a5a, e: 0xa0d8ff, a: 0.22, scroll: 0.6 }); passBy('dragonhead', { c: 0x0a3060, e: 0x9ae0ff, s: 3, life: 3 }); const K = D.K, G = K.G(), kun = K.mesh(P.kunGeo(), K.solid({ c: 0x0a2a50, e: 0x60b0ff, rim: 1.2, glow: 0.2, ov: 0.5 }), { s: 1.8 }); K.put(kun, 3.5, (k) => { kun.position.set(G.p.x + 8 - 16 * k, 0.05, G.p.z + 3); kun.rotation.y = Math.PI; K.alpha(kun, 0.5 * Math.sin(k * Math.PI)); }); },
    puff(x, z) { if (inView(x, z)) D.K.spray(x, 0.3, z, { n: 6, cell: 'splash', color: 0xe8f8ff, color1: 0x3080c0, speed: 3, up: 1.5, size: 0.35, size1: 0.1, life: 0.4, grav: -10, blend: 1 }); },
    hit(e) { if (throttle(e, '_swH', 0.9)) { D.K.spray(e.x, D.K.eh(e), e.z, { n: 4, cell: 'drop', color: 0xd8f0ff, speed: 3, size: 0.22, size1: 0.06, life: 0.35, grav: -10, blend: 1 }); F.icon(e, dropIcon(), { dur: 1.1, c: 0x2060c0, e: 0xd8f0ff, w: 0.3 }); } }
  };
  S.gzSanWood = {
    zone(z) { const K = D.K, G = K.G(), tree = K.board(K.tex('gzTree', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.fillStyle = 'rgba(0,255,0,1)'; g.fillRect(W * 0.46, W * 0.45, W * 0.08, W * 0.55); g.beginPath(); g.ellipse(W / 2, W * 0.35, W * 0.45, W * 0.3, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 3; g.beginPath(); g.ellipse(W / 2, W * 0.35, W * 0.45, W * 0.3, 0, 0, TAU); g.stroke(); }), { w: 9, h: 9, c: 0x1a4a18, e: 0xc8ffa0, ov: 0.3 });
      K.put(tree, (z.max || 5) + 0.5, (k, dt, it, o, t) => { tree.position.set(G.p.x, 4.5, G.p.z - 8); K.face(tree); K.alpha(tree, 0.35 * Math.min(1, t * 2) * (zoneAlive(z) ? 1 : Math.max(0, 1 - (t - (it._e = it._e == null ? t : it._e)) * 2))); }); sanFloor(z, { tex: vineTex, c: 0x1a3a10, e: 0x80d060, a: 0.08, r: 6 }); },
    spike(x, z) { if (inView(x, z)) woodSpike(x, z, { s: 0.9, hold: 0.35 }); return true; },
    hit(e) { if (e.st && e.st.stun && e.st.stun.t > 0 && throttle(e, '_swR', 1)) vineCoil(e, Math.min(1, e.st.stun.t)); },
    puff() { const K = D.K, G = K.G(); for (let i = 0; i < K.n(5); i++) { const a = Math.random() * TAU; K.p({ x: G.p.x + Math.sin(a) * 1.4, y: 0.5, z: G.p.z + Math.cos(a) * 1.4, vx: -Math.sin(a) * 2.5, vy: 1, vz: -Math.cos(a) * 2.5, cell: 'leaf', color: 0xf0ff90, color1: 0x60c040, size: 0.25, size1: 0.08, life: 0.55, spin: 5 }); } }
  };
  S.gzSanFire = {
    zap(x1, y1, z1, x2, y2, z2) { const K = D.K, c = flatBeast('crow', { c: 0xff5010, e: 0xfff0a0, s: 1.6, ov: 0.35 }); const sx = x2 + 1.5, sz = z2 - 5; c.rotation.y = Math.atan2(x2 - sx, z2 - sz) + Math.PI; K.put(c, 0.2, (k) => { c.position.set(sx + (x2 - sx) * k, 5 * (1 - k) + 0.6, sz + (z2 - sz) * k); for (let i = 0; i < 2; i++) K.p({ x: c.position.x, y: c.position.y, z: c.position.z, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, size: 0.7, size1: 0.05, life: 0.25, rot: 0 }); }); },
    shock(x, z, r) { D.K.later(0.02, () => fireFeather(x, z, r)); },
    hit(e) { if (throttle(e, '_sfH', 0.15)) D.K.spray(e.x, D.K.eh(e), e.z, { n: 3, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, speed: 2, size: 0.4, size1: 0.05, life: 0.3 }); }
  };
  S.gzSanMetal = {
    cast(G) { const K = D.K; F.orbits(G, 'gzSanMetal').forEach((ob, i) => { const sw = P.sword({ L: 1.0, W: 0.2, e: i % 2 ? 0x9ae8ff : 0xffd890, c: i % 2 ? 0x2a3440 : 0x6a5a40, key: i % 2 ? 'gzSmY' : 'gzSmG' }); sw.g.rotation.x = Math.PI / 2; const g = K.group(); g.add(sw.g);
      let lx = ob.x, lz = ob.z; K.put(g, (ob.life || 6) + 0.3, (k, dt, it, o2, t) => { if (G.orbit.indexOf(ob) < 0) { if (it._e == null) { it._e = t; K.p({ x: ob.x, y: 0.8, z: ob.z, cell: 'flare', color: 0xe0f0ff, size: 0.6, size1: 0.1, life: 0.1 }); } it.dead = true; return; }
        const vx = ob.x - lx, vz = ob.z - lz; if (Math.abs(vx) + Math.abs(vz) > 1e-4) g.rotation.y = Math.atan2(vx, vz); lx = ob.x; lz = ob.z; g.position.set(ob.x, 0.85, ob.z); g.scale.setScalar(K.clamp(t / 0.2, 0, 1)); }); }); },
    bullet(b) { swordBody(b, { e: 0xffe8b0, key: 'gzSmB' }); },
    trail(b, dt) { if (Math.random() < dt * 25) D.K.p({ x: b.x, y: 0.8, z: b.z, cell: 'wisp', color: 0xfff0d0, color1: 0x8080a0, size: 0.4, size1: 0.1, life: 0.2, alpha: 0.7 }); },
    end(b) { D.K.p({ x: b.x, y: 0.8, z: b.z, cell: 'flare', color: 0xe0f0ff, size: 0.6, size1: 0.1, life: 0.1 }); },
    hit(e) { if (throttle(e, '_smH', 0.15)) D.K.spray(e.x, D.K.eh(e), e.z, { n: 4, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xffb060, speed: 5, size: 0.25, size1: 0.03, life: 0.25 }); }
  };

  /* ═════════ 甲戊庚・天上三奇 · 開天闢地(大招):建木長刺 → 天柱墜落 → 巨大干將月弧三拍;材質木 → 岩 → 金,每段命中區照真的 ═════════ */
  S.gzQiHeaven = {
    spike(x, z) { woodSpike(x, z, { s: 1.5, hold: 0.5 }); return true; },
    shock(x, z, r) { const st = D.state('gzQiHeaven'); if (st.p++) return; pillarDrop(x, z, { s: 1.5, r, shake: 0.4, hold: 0.6 }); },
    slash(o) { const st = D.state('gzQiHeaven'); if (st.s++) return; const w = (o.wide || 2.6) / 2; swing(o.x, o.z, o.ang + w + 0.3, o.ang - w - 0.3, { L: o.r * 0.9, W: 0.8, key: 'ganjiangBig', e: 0xfff0b0, c: 0x8a7050, r: o.r, dur: 0.16, life: 0.55, tilt: -0.2 }); const K = D.K, cr = K.mesh(P.crescentGeo(), K.glow({ c: 0xffc040, e: 0xffffff, a: 1, ov: 0.3, core: 0.7 }), { s: o.r * 0.9 }); cr.rotation.x = -Math.PI / 2; K.put(cr, 0.4, (k) => { const q = K.at(o.x, o.z, o.ang, 1 + k * o.r * 0.8); cr.position.set(q.x, 0.8, q.z); cr.rotation.z = o.ang + Math.PI; K.alpha(cr, 1 - k); }); K.shake(0.3); },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xfff0c0, size: 1, size1: 0.2, life: 0.1 }); if (e.st && e.st.stun && e.st.stun.t > 0 && throttle(e, '_qhI', 1.4)) F.icon(e, F.iconTex('daze'), { dur: 1.5, c: 0xd8c8a0, e: 0xffffff, w: 0.5 }); }
  };

  /* ═════════ 乙丙丁・地下三奇 · 燭照九幽(大招):燭龍的眼在背景亮起、不遮前景;地藤貼住真的被減速的怪;五隻金烏各沿真的追蹤路線飛;四秒後閉眼 ═════════ */
  S.gzQiEarth = {
    zone(z) {
      const K = D.K, G = K.G(), eye = K.board(K.tex('gzEye', 256, 128, (g, W, H) => { H = 128; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(0,255,0,1)'; g.beginPath(); g.ellipse(W / 2, H / 2, W * 0.45, H * 0.36, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.ellipse(W / 2, H / 2, W * 0.06, H * 0.32, 0, 0, TAU); g.fill(); }), { w: 5, h: 2.5, c: 0xa04000, e: 0xffe080, ov: 0.3 });
      K.put(eye, (z.max || 4) + 0.6, (k, dt, it, o, t) => { const live = zoneAlive(z); if (!live && it._e == null) it._e = t; const open = it._e == null ? K.clamp(t / 0.4, 0, 1) : 1 - (t - it._e) / 0.4; if (open <= 0) { it.dead = true; return; } eye.position.set(G.p.x, 5, G.p.z - 9); K.face(eye); eye.scale.set(5, 2.5 * open, 1); K.alpha(eye, 0.55); });
      sanFloor(z, { tex: vineTex, c: 0x3a2008, e: 0xd08040, a: 0.08, r: 6 });
    },
    bullet(b) { crowBullet(b, 1.3); }, trail(b, dt) { crowTrail(b, dt); }, end(b) { fireFeather(b.x, b.z, 0.9); },
    hit(e) { if (e.st && e.st.slow && e.st.slow.t > 0 && throttle(e, '_qeV', 0.95)) vineCoil(e, 0.9, 0x4a3018); }
  };

});
