/* ============================================
   秘儀地城 · 導演層:大阿爾克納(04t2)
   ────────────────────────────────────────────
   材質語言:金箔牌緣、權杖、聖杯、月輪、號角;動作:翻牌、揭示、舞台式落擊。
   段數、運氣、時間操控要看得出來;沒有逆位牌(使用者 12/15)。
============================================ */
(() => {
  if (typeof ArcDirector === 'undefined') return;
  const D = ArcDirector, S = D.S;
  const TAU = Math.PI * 2;

  /* ═════════ 末日審判‧月蝕(大招・標竿) ═════════
     引擎:時停 1.5 秒,每隻怪身上一個月蝕印(ArcCast.mark,跟著怪),1.5 秒一起炸。
     演出:黑月從上方降下、地上一圈停住的羅馬數字鐘;每個印一個一個掛上去、慢慢收緊;
     印真的炸開的那一刻(z.onBoom)那一個裂開,黑月同時碎成月牙片,不長閃。 */
  S.tDoom = {
    mark() { },
    cast(G, ctx) {
      const K = D.K, P = D.P, st = D.state('tDoom');
      const h = K.hero();
      st.n = 0;
      /* 黑月:畫面中心偏上(主角和怪的中間),從高處降下 */
      let cx = h.x, cz = h.z - 3.2;
      const es = G.enemies.filter(e => e.spawn <= 0);
      if (es.length) { cx = es.reduce((s, e) => s + e.x, 0) / es.length; cz = es.reduce((s, e) => s + e.z, 0) / es.length; cx = (cx + h.x) / 2; cz = Math.min(cz, h.z - 3) - 3.2; }
      const moon = K.group();
      moon.position.set(cx, 7.5, cz); moon.scale.setScalar(0.85);
      const disc = K.mesh(K.geo('sph16', () => new THREE.SphereGeometry(1, 20, 14)), K.solid({ c: 0x0e0a1c, e: 0xc8c0ff, h: 0x8070c0, rim: 1.6, metal: 0.3, ns: 3 }), { s: 1.25 });
      moon.add(disc);
      const cor = K.board(P.eclipseTex(), { w: 4.6, h: 4.6, c: 0x4030a0, e: 0xf0eaff, a: 0.95, ov: 0.3, ro: 4 });
      moon.add(cor);
      st.moon = moon; st.disc = disc; st.cor = cor; st.cx = cx; st.cz = cz;
      K.put(moon, 1.95, (k, dt, it, obj, t) => {
        const d = K.ease.out(K.clamp(t / 0.55, 0, 1));
        moon.position.y = 7.5 - 2.3 * d;
        K.face(cor);
        cor.scale.setScalar(4.6 * (0.6 + 0.4 * d) * (1 + Math.sin(t * 3) * 0.03));
        K.alpha(cor, 0.95 * d * (st.broke ? Math.max(0, 1 - (t - st.broke) / 0.2) : 1));
        if (st.broke) { K.U(disc, 'uDis', K.clamp((t - st.broke) / 0.25, 0, 1)); if (t - st.broke > 0.3) it.dead = true; }
      });
      /* 地上:停住的鐘(時停 1.5 秒),秒針抖兩下就定格 */
      const clock = K.decal(P.clockTex(), h.x, h.z, { r: 5.4, c: 0x5040b0, e: 0xe8e0ff, a: 0, ov: 0.35, y: 0.07 });
      const hand = K.mesh(K.geo('hand', () => { const g = new THREE.BoxGeometry(0.08, 0.02, 4.4); g.translate(0, 0, 2.2); return g; }), K.solid({ c: 0xd8d0ff, e: 0xffffff, glow: 0.8 }), { x: h.x, y: 0.1, z: h.z });
      const hand2 = K.mesh(K.geo('hand2', () => { const g = new THREE.BoxGeometry(0.14, 0.02, 2.8); g.translate(0, 0, 1.4); return g; }), K.solid({ c: 0xd8d0ff, e: 0xffffff, glow: 0.8 }), { x: h.x, y: 0.1, z: h.z });
      hand.rotation.y = Math.PI; hand2.rotation.y = Math.PI * 0.55;
      const cg = K.group(); cg.add(clock); cg.add(hand); cg.add(hand2);
      K.put(cg, 1.75, (k, dt, it, obj, t) => {
        K.alpha(clock, 0.75 * K.clamp(t / 0.25, 0, 1) * (st.broke ? Math.max(0, 1 - (t - st.broke) / 0.25) : 1));
        clock.rotation.y = -t * 0.05;
        /* 秒針:前 0.35 秒跳兩格,之後停住;結算那一刻猛轉一圈 */
        const tick = t < 0.12 ? 0 : t < 0.3 ? 1 : 2;
        hand.rotation.y = Math.PI - tick * (TAU / 60) - (st.broke ? K.ease.out(K.clamp((t - st.broke) / 0.25, 0, 1)) * TAU : 0);
        K.alpha(hand, st.broke ? Math.max(0, 1 - (t - st.broke) / 0.25) : 1); K.alpha(hand2, st.broke ? Math.max(0, 1 - (t - st.broke) / 0.25) : 1);
      });
      K.light(cx, cz, 0x6050d0, 1.2, 0.6);
    },
    /* 每個印(mech zone,跟著那一隻怪) */
    zone(z) {
      if (z.cast !== 'mark') return;
      const K = D.K, P = D.P, st = D.state('tDoom');
      const i = st.n = (st.n || 0) + 1, delay = Math.min(0.5, (i - 1) * 0.05);
      const e = z.target;
      const g = K.group();
      const emb = K.board(P.eclipseTex(), { w: 1.3, h: 1.3, c: 0x3a2a90, e: 0xf4eeff, a: 0, ov: 0.45, ro: 14 });
      const cres = K.mesh(P.crescentGeo(), K.solid({ c: 0xc8c8e8, e: 0xb0a0ff, h: 0xffffff, metal: 0.6, glow: 0.2 }), { s: 0.8, ro: 15 });
      g.add(emb); g.add(cres);
      const ring = K.decal(K.ringTex(), 0, 0, { r: 1, c: 0x2a1a70, e: 0xb8a8ff, a: 0, ov: 0.5 });
      ring.position.y = 0.06 - 0;
      const gr = K.group(); gr.add(ring);
      z.onBoom = () => S.tDoom.burst(z, g, gr);
      const life = (z.max || 1.5) + 0.6;
      const put = K.put(g, life, (k, dt, it, obj, t) => {
        const p = z.target && z.target.hp > 0 ? { x: z.target.x, z: z.target.z } : { x: z.x, z: z.z };
        const y = 1.5 + (e ? K.eh(e) : 0.8);
        g.position.set(p.x, y, p.z);
        gr.position.set(p.x, 0, p.z);
        const w = K.clamp((t - delay) / 0.18, 0, 1), wk = K.ease.back(w);
        K.face(emb);
        /* 一個一個掛上去,之後慢慢收緊(越接近結算越小、越亮) */
        const tight = 1 - 0.28 * K.clamp((t - delay) / 1.3, 0, 1);
        emb.scale.setScalar(1.3 * wk * tight);
        cres.scale.setScalar(0.85 * wk * tight); cres.rotation.set(0, 0, t * 1.5);
        cres.position.set(0.45 * tight, 0.1, 0.05);
        K.alpha(emb, 0.95 * w); K.alpha(cres, w);
        ring.scale.set(2.4 * tight * wk, 1, 2.4 * tight * wk); K.alpha(ring, 0.6 * w);
        if (z._boomT != null) it.dead = true;
      });
      K.put(gr, life, (k, dt, it) => { if (z._boomT != null) it.dead = true; });
    },
    /* 印裂開:月牙碎片往外、紫黑裂紋一閃(短,不長閃) */
    burst(z, g, gr) {
      D.draw(() => {
        const K = D.K, P = D.P, st = D.state('tDoom');
        z._boomT = 1;
        const p = z.target && z.target.hp > 0 ? { x: z.target.x, z: z.target.z } : { x: z.x, z: z.z };
        const y = 1.2;
        K.spray(p.x, y, p.z, { n: 9, cell: 'moon', color: 0xf0ecff, color1: 0x6050c0, speed: 6, size: 0.5, size1: 0.2, life: 0.5, grav: -8, spin: 9, blend: 1 });
        K.spray(p.x, y, p.z, { n: 6, cell: 'shard', color: 0x2a1a50, color1: 0x0a0418, speed: 4, size: 0.5, life: 0.5, grav: -10, spin: 6, blend: 1 });
        K.p({ x: p.x, y, z: p.z, cell: 'flare', color: 0xd0c8ff, size: 1.6, size1: 0.3, life: 0.12 });
        const cr = K.decal(P.iceCrackTex(), p.x, p.z, { r: 1.2, c: 0x1a0a40, e: 0xa090ff, a: 0.9, ov: 0.6, rot: Math.random() * TAU });
        K.put(cr, 0.6, (k) => { const s = 1.2 * (0.6 + 0.4 * K.ease.out(k)); cr.scale.set(s * 2, 1, s * 2); K.alpha(cr, 0.9 * (1 - k)); });
        if (!st.broke && st.moon) {
          st.broke = (K.G().time - (st.t0 || 0));
          for (let i = 0; i < K.n(14); i++) {
            const a = Math.random() * TAU;
            K.p({ x: st.cx, y: 5.2, z: st.cz, vx: Math.sin(a) * 5, vy: Math.random() * 3 - 1, vz: Math.cos(a) * 5, cell: 'moon', color: 0xe8e4ff, color1: 0x504090, size: 0.8, size1: 0.3, life: 0.7, grav: -7, spin: 6, blend: 1 });
          }
          K.shake(0.3);
        }
      });
    },
    shock() { },
    hit(e, info) {
      const K = D.K;
      if (info && info.elem === 'dark') K.spray(e.x, K.eh(e), e.z, { n: 4, cell: 'twinkle', color: 0xffffff, color1: 0x8070ff, speed: 4, size: 0.3, life: 0.3 });
    },
    puff() { }, zap() { }, slash() { }
  };
})();
