/* ============================================
   秘儀地城 · 導演層:天干地支(04t5)
   ────────────────────────────────────────────
   材質語言:青銅、玉石、雲紋、神獸、神兵;動作:動物步態 / 翼展、五行嬗變、神話場面。
   金烏三足、燭龍龍首、干將 / 莫邪劍這些主體要清楚。
============================================ */
(() => {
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
})();
