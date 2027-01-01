/* ============================================
   秘儀地城 · 導演層:大阿爾克納(04t2)
   ────────────────────────────────────────────
   材質語言:金箔牌緣、權杖、聖杯、月輪、號角;動作:翻牌、揭示、舞台式落擊。
   段數、運氣、時間操控要看得出來;沒有逆位牌(使用者 12/15)。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined') return;
  const D = ArcDirector, S = D.S;
  const TAU = Math.PI * 2;
  const aimOf = (G, ctx) => (ctx && ctx.aim != null ? ctx.aim : G.p.face);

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

  /* ═════════════════ 0.75:塔羅其餘 39 招 ═════════════════
     共同語言:金箔牌緣的牌面(羅馬數字)、權杖、聖杯、天秤、命運輪、號角、八芒星;
     動作:翻牌、揭示、雙盤轉換、舞台式落擊。段數看得出(每一段一個小亮點),沒有逆位。 */
  const F = D.F, T3 = () => THREE;
  const tex = (n, w, h, fn) => D.K.tex(n, w, h, fn);
  const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  /* 牌面:深底、金箔框、上方羅馬數字、中間象徵(draw 畫在 0..1 方框),r 通道 = 金 */
  const cardTex = (num, draw) => tex('card:' + num, 192, 320, (g, W, H) => {
    g.fillStyle = 'rgba(0,70,0,0.96)'; rr(g, 6, 6, W - 12, H - 12, 16); g.fill();
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 7; rr(g, 8, 8, W - 16, H - 16, 14); g.stroke();
    g.lineWidth = 2; rr(g, 20, 20, W - 40, H - 40, 8); g.stroke();
    g.fillStyle = 'rgba(255,255,255,1)'; g.font = 'bold 34px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, W / 2, 46);
    if (draw) { g.save(); g.translate(30, 80); g.scale(W - 60, H - 120); g.lineWidth = 0.025; g.strokeStyle = 'rgba(230,255,0,1)'; g.fillStyle = 'rgba(230,255,0,1)'; g.lineCap = 'round'; g.lineJoin = 'round'; draw(g); g.restore(); }
  });
  const backTex = () => tex('cardBack', 192, 320, (g, W, H) => {
    g.fillStyle = 'rgba(0,60,0,0.96)'; rr(g, 6, 6, W - 12, H - 12, 16); g.fill();
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 7; rr(g, 8, 8, W - 16, H - 16, 14); g.stroke();
    g.strokeStyle = 'rgba(180,255,0,0.8)'; g.lineWidth = 3;
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.beginPath(); g.moveTo(W / 2, H / 2); g.lineTo(W / 2 + Math.cos(a) * 60, H / 2 + Math.sin(a) * 60); g.stroke(); }
    g.beginPath(); g.arc(W / 2, H / 2, 34, 0, Math.PI * 2); g.stroke();
  });
  /* 一張翻出來的牌:先背面、轉過來是正面;o: x,y,z,w,num,draw,life,upd */
  const card = (o) => {
    const K = D.K, g = K.group();
    const w = o.w || 0.9, h = w * 1.66;
    const front = K.board(cardTex(o.num, o.draw), { c: o.c || 0x1a1040, e: o.e || 0xffd878, ov: 0.85, w, h }), back = K.board(backTex(), { c: 0x3a2a80, e: 0xffe090, ov: 0.85, w, h });
    const pv = K.group(); pv.add(front); pv.add(back); back.rotation.y = Math.PI; g.add(pv);
    g.position.set(o.x, o.y || 1.4, o.z);
    K.put(g, o.life || 1, (k, dt, it, obj, t) => {
      K.face(g); const f = K.clamp((t - (o.flipAt || 0.05)) / 0.18, 0, 1);
      pv.rotation.y = Math.PI * (1 - K.ease.inOut(f)); front.visible = f > 0.5; back.visible = f <= 0.5;
      const s = K.ease.back(K.clamp(t / 0.15, 0, 1)) * (1 - K.seg(k, 0.85, 1));
      g.scale.setScalar(Math.max(0.01, s));
      if (o.upd) o.upd(k, t, g, it);
    });
    return g;
  };
  const lemTex = () => tex('lemni', 256, 128, (g, W, H) => { g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 12; g.beginPath(); for (let i = 0; i <= 80; i++) { const t = i / 80 * Math.PI * 2, d = 1 + Math.sin(t) * Math.sin(t); g.lineTo(W / 2 + Math.cos(t) * W * 0.42 / d, H / 2 + Math.sin(t) * Math.cos(t) * W * 0.42 / d); } g.stroke(); });
  const wheelTex = () => tex('fwheel', 512, 512, (g, W) => {
    const c = W / 2; g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 12; g.beginPath(); g.arc(c, c, W * 0.45, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.arc(c, c, W * 0.34, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(c, c, W * 0.1, 0, Math.PI * 2); g.stroke();
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * W * 0.1, c + Math.sin(a) * W * 0.1); g.lineTo(c + Math.cos(a) * W * 0.45, c + Math.sin(a) * W * 0.45); g.stroke(); }
    g.fillStyle = 'rgba(120,255,0,1)'; g.font = 'bold 44px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    ['T', 'A', 'R', 'O'].forEach((ch, i) => { const a = i / 4 * Math.PI * 2 - Math.PI / 2 + Math.PI / 8; g.fillText(ch, c + Math.cos(a) * W * 0.395, c + Math.sin(a) * W * 0.395); });
  });
  const star8Geo = () => D.K.geo('star8', () => { const pts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 0.42 : 1; pts.push([Math.sin(a) * r, Math.cos(a) * r]); } return D.K.extrude(pts, 0.18, 0.04); });
  const heartGeo = () => D.K.geo('heart3', () => { const T = T3(), s = new T.Shape(); s.moveTo(0, -0.5); s.bezierCurveTo(-0.9, 0.05, -0.45, 0.65, 0, 0.25); s.bezierCurveTo(0.45, 0.65, 0.9, 0.05, 0, -0.5); return D.K.extrude(s, 0.2, 0.06); });
  const crownGeo = (spikes, r) => D.K.geo('crown:' + spikes + ':' + r, () => { const T = T3(), K = D.K, parts = []; const b = new T.CylinderGeometry(r, r * 1.05, 0.16, 20, 1, true); parts.push(b);
    for (let i = 0; i < spikes; i++) { const a = i / spikes * Math.PI * 2, c = new T.ConeGeometry(0.06, 0.26, 4); c.translate(Math.sin(a) * r, 0.2, Math.cos(a) * r); parts.push(c); const ball = new T.SphereGeometry(0.035, 6, 4); ball.translate(Math.sin(a) * r, 0.34, Math.cos(a) * r); parts.push(ball); }
    return K.merge(parts); });
  const gold = (o) => D.K.solid(Object.assign({ c: 0xd8a848, e: 0xfff0b0, h: 0xffffff, metal: 1, rim: 0.9, glow: 0.2 }, o || {}));
  const rodGeo = (L, r) => D.K.geo('rod:' + L + ':' + r, () => { const c = new (T3().CylinderGeometry)(r, r, L, 8); c.translate(0, L / 2, 0); return c; });
  const scalesGeo = () => D.K.geo('scales', () => { const T = T3(), K = D.K;
    const post = new T.CylinderGeometry(0.04, 0.06, 1.2, 8); post.translate(0, 0.6, 0);
    const beam = new T.BoxGeometry(1.4, 0.05, 0.05); beam.translate(0, 1.2, 0);
    return K.merge([post, beam]); });
  const panGeo = () => D.K.geo('scalePan', () => { const T = T3(), K = D.K; const pan = K.lathe([[0, 0], [0.26, 0.02], [0.3, 0.1], [0.27, 0.11], [0.0, 0.04]], 18);
    const parts = [pan]; for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2, s = new T.CylinderGeometry(0.008, 0.008, 0.5, 3); s.translate(Math.sin(a) * 0.13, 0.33, Math.cos(a) * 0.13); s.rotateZ(0); parts.push(s); } return K.merge(parts); });
  /* 天秤:回傳 { g, tip(v) },v = -1..1 傾斜 */
  const scales = () => {
    const K = D.K, g = K.group(), m = gold();
    g.add(K.mesh(scalesGeo(), m));
    const beam = K.group(); beam.position.y = 1.2; g.add(beam);
    const pans = [-1, 1].map(sd => { const p = K.mesh(panGeo(), m); p.position.set(sd * 0.68, -0.58, 0); beam.add(p); return p; });
    return { g, tip: (v) => { beam.rotation.z = v * 0.35; pans.forEach(p => { p.rotation.z = -beam.rotation.z; }); } };
  };
  const segDots = (e, n, c) => { const K = D.K; for (let i = 0; i < n; i++) K.p({ x: e.x + (i - (n - 1) / 2) * 0.22, y: K.eh(e) + 0.9, z: e.z, cell: 'star', color: c || 0xffe090, size: 0.22, size1: 0.12, life: 0.5 }); };
  const confetti = (x, y, z, n, c) => D.K.spray(x, y, z, { n: n || 10, cell: 'card', color: c || 0xfff0b0, color1: 0xd09030, speed: 4, size: 0.25, size1: 0.18, life: 0.8, grav: -4, spin: 9, blend: 1 });
  const buffOn = (G, id) => G.p.buffs.some(b => b.id === id);

  /* ═════════ 0 愚者:旅行杖與兩張極端段數的牌繞身旋轉;牌一直背面朝外,下一張出手才翻開 ═════════ */
  S.fool = {
    puff() {
      const K = D.K, G = K.G(), h = K.hero();
      const staff = K.group(), rod = K.mesh(rodGeo(1.8, 0.035), K.solid({ c: 0x8a6a40, e: 0xffe0a0, rim: 0.6 })), bundle = K.mesh(K.geo('bundle', () => new (T3().SphereGeometry)(0.18, 10, 8)), K.solid({ c: 0xc84030, e: 0xffd0a0, rim: 0.8 }), { y: 1.8 });
      staff.add(rod); staff.add(bundle); staff.rotation.z = 0.35;
      F.follow(staff, 1.2, F.heroPos, (k) => { staff.position.y = 0.1; staff.position.x = G.p.x + 0.5; K.U(staff, 'uDis', K.seg(k, 0.7, 1)); });
      for (let i = 0; i < 2; i++) card({ x: h.x, z: h.z, num: i ? 'MAX' : 'I', w: 0.55, life: 1.3, flipAt: 9, draw: (g) => { g.beginPath(); g.arc(0.5, 0.5, i ? 0.4 : 0.12, 0, 6.3); g.stroke(); },
        upd: (k, t, cg) => { const a = t * 5 + i * Math.PI; cg.position.set(G.p.x + Math.sin(a) * 0.9, 1.2 + Math.sin(t * 3 + i) * 0.1, G.p.z + Math.cos(a) * 0.9); } });
      /* 等下一張:肩上一張背面的牌,直到效果用掉 */
      const wait = K.board(backTex(), { c: 0x140c30, e: 0xd8b060, ov: 0.7, w: 0.3, h: 0.5 });
      K.put(wait, 20, (k, dt, it, o, t) => { const on = buffOn(G, 'foolSeg'); if (!on && t > 0.3) { if (!it._e) { it._e = 1; confetti(G.p.x, 1.6, G.p.z, 8); } it.dead = true; return; }
        wait.position.set(G.p.x + 0.45, 1.7 + Math.sin(t * 2) * 0.05, G.p.z); K.face(wait); K.alpha(wait, K.clamp((t - 1.1) / 0.3, 0, 1) * 0.8); });
    }
  };

  /* ═════════ I 魔術師:火芯、冰晶、雷球三件道具依序召出;每顆照真的彈道,三顆都滿段才補一顆雷球 ═════════ */
  S.magician = {
    cast(G, ctx) {
      const K = D.K, h = K.hero(), lem = K.board(lemTex(), { c: 0xb08020, e: 0xfff4c0, ov: 0.5, w: 0.9, h: 0.45 });
      K.put(lem, 0.8, (k) => { lem.position.set(G.p.x, 2.2, G.p.z); K.face(lem); K.alpha(lem, Math.min(1, k * 6) * (1 - K.seg(k, 0.6, 1))); });
      const wand = K.mesh(rodGeo(0.9, 0.03), gold({ glow: 0.4 }));
      F.follow(wand, 0.75, F.heroPos, (k, dt, it, o, t) => { wand.position.y = 1.1; wand.rotation.set(-0.6 - Math.sin(t * 12) * 0.2, aimOf(G, ctx), 0); K.U(wand, 'uDis', K.seg(k, 0.7, 1)); });
    },
    bullet(b) {
      const K = D.K, g = K.group(), el = b.elem;
      if (el === 'ice') { g.add(K.mesh(K.geo('icePrism', () => new (T3().OctahedronGeometry)(0.3, 0)), K.solid({ c: 0xa8dcff, e: 0xffffff, rim: 1.6, metal: 0.8, glow: 0.3 }), { s: [0.8, 1.4, 0.8] })); }
      else if (el === 'thunder') { g.add(K.mesh(K.geo('tball', () => new (T3().SphereGeometry)(0.28, 12, 10)), K.glow({ c: 0x6070ff, e: 0xffffff, a: 1, ov: 0.25, core: 0.9 }))); }
      else { g.add(K.mesh(K.geo('fcore', () => new (T3().SphereGeometry)(0.26, 12, 10)), K.glow({ c: 0xff7020, e: 0xfff0b0, a: 1, ov: 0.3, core: 1 }))); }
      b._body = g; b.mesh.add(g);
    },
    trail(b, dt) {
      const K = D.K, g = b._body; if (!g) return; g.rotation.y += dt * 6;
      const el = b.elem;
      if (el === 'thunder') { if (Math.random() < dt * 12) F.bolt(b.x, 0.8, b.z, b.x + (Math.random() - 0.5) * 0.9, 0.8 + (Math.random() - 0.5) * 0.6, b.z + (Math.random() - 0.5) * 0.9, { w: 0.02, jag: 0.2, life: 0.08 }); }
      else if (Math.random() < dt * 25) K.p({ x: b.x, y: 0.8, z: b.z, vx: -b.vx * 0.05, vy: el === 'ice' ? -0.2 : 0.8, vz: -b.vz * 0.05, cell: el === 'ice' ? 'snow' : 'flame', color: el === 'ice' ? 0xffffff : 0xffd080, color1: el === 'ice' ? 0x80c0ff : 0xff3010, size: 0.4, size1: 0.05, life: 0.3 });
    },
    end(b) { const K = D.K, c = b.elem === 'ice' ? 0xc8ecff : b.elem === 'thunder' ? 0xb0b8ff : 0xffb050; K.spray(b.x, 0.8, b.z, { n: 5, cell: b.elem === 'ice' ? 'shard' : 'spark', color: 0xffffff, color1: c, speed: 3, size: 0.25, size1: 0.04, life: 0.3, grav: -4, blend: b.elem === 'ice' ? 1 : 0 }); },
    hit(e, info) { const K = D.K, c = info && info.elem === 'ice' ? 0xc8ecff : info && info.elem === 'thunder' ? 0xb0b8ff : 0xffb050; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: c, size: 1, size1: 0.2, life: 0.12 }); },
    puff() { }
  };

  /* ═════════ II 女祭司:雙柱之間月冠女祭司與三枚符籤;接下來每出一張牌熄一枚 ═════════ */
  S.priestess = {
    puff() {
      const K = D.K, G = K.G(), h = K.hero();
      [[-1, 0x2a2440], [1, 0xe8e4f0]].forEach(([sd, c]) => { const p = K.mesh(rodGeo(2.2, 0.16), K.solid({ c, e: 0xc8d8ff, rim: 0.8, ns: 3 }), { x: h.x + sd * 1.0, y: 0, z: h.z - 0.2 }); p.scale.y = 0.01;
        K.put(p, 1.3, (k, dt, it, o, t) => { p.scale.y = Math.max(0.01, K.ease.back(K.clamp(t / 0.25, 0, 1))); K.U(p, 'uDis', K.seg(k, 0.7, 1)); }); });
      const moon = K.mesh(D.P.crescentGeo(), K.glow({ c: 0x8090ff, e: 0xffffff, a: 1, ov: 0.3, core: 0.6 }), { s: 0.5 });
      F.follow(moon, 1.3, F.heroPos, (k) => { moon.position.y = 2.1; K.face(moon); K.U(moon, 'uA', Math.min(1, k * 6) * (1 - K.seg(k, 0.7, 1))); });
      const sg = K.group(), slips = [0, 1, 2].map(i => { const b = K.board(D.F.runeTex('isa', { key: 'slip' }), { c: 0x4050a0, e: 0xf0f4ff, ov: 0.6, w: 0.22, h: 0.42 }); sg.add(b); return b; });
      K.put(sg, 30, (k, dt, it, o, t) => {
        const left = t > 0.3 ? (ArcCombat.tarotMinUp || 0) : 3;
        sg.position.set(G.p.x, 0, G.p.z);
        slips.forEach((s, i) => { if (i >= left && s.visible) { s.visible = false; confetti(G.p.x + s.position.x, 1.5, G.p.z + s.position.z, 4, 0xd8e0ff); } });
        if (left <= 0) { it.dead = true; return; }
        slips.forEach((s, i) => { const a = t * 1.5 + i / 3 * Math.PI * 2; s.position.set(Math.sin(a) * 0.7, 1.5, Math.cos(a) * 0.7); K.face(s); K.alpha(s, K.clamp(t / 0.3, 0, 1) * 0.8); });
      });
    }
  };

  /* ═════════ III 皇后:麥穗金冠化成向日葵嫩芽,花瓣張開;小愛心真的從花心掉下來 ═════════ */
  const sunflower = (x, z, o) => {
    const K = D.K, g = K.group(); g.position.set(x, 0, z);
    const stem = K.mesh(K.geo('sfStem', () => { const T = T3(), pts = []; for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push(new T.Vector3(Math.sin(t * 2) * 0.08, t * 1.2, 0)); } return D.K.taper(pts, 0.06, 0.04, 10, 5); }), K.solid({ c: 0x4a8a30, e: 0xd0ff90, rim: 0.6 }));
    const head = K.group(); head.position.y = 1.2; head.rotation.x = -0.9;
    const disc = K.mesh(K.geo('sfDisc', () => { const c = new (T3().CylinderGeometry)(0.2, 0.22, 0.08, 18); c.rotateX(Math.PI / 2); return c; }), K.solid({ c: 0x6a3a10, e: 0xffc060, rim: 0.4 }));
    head.add(disc);
    const pm = K.solid({ c: 0xffc020, e: 0xfff0a0, rim: 0.7, glow: 0.3, side: THREE.DoubleSide });
    const petals = [];
    for (let i = 0; i < 14; i++) { const p = K.mesh(D.P.leafGeo(), pm, { s: 2.8 }); const pv = K.group(); pv.rotation.z = i / 14 * Math.PI * 2; p.position.y = 0.2; pv.add(p); head.add(pv); petals.push(p); }
    g.add(stem); g.add(head);
    K.put(g, o.life || 1.6, (k, dt, it, obj, t) => {
      const gr = K.ease.out(K.clamp(t / 0.25, 0, 1)), op = K.ease.back(K.clamp((t - 0.15) / 0.25, 0, 1));
      stem.scale.y = Math.max(0.01, gr); head.position.y = 1.2 * gr; head.scale.setScalar(Math.max(0.01, gr));
      petals.forEach(p => { p.rotation.x = (1 - op) * 1.2; p.scale.setScalar(2.8 * Math.max(0.05, op)); });
      K.U(g, 'uDis', K.seg(k, 0.75, 1));
    });
    return g;
  };
  S.empress = {
    spike(x, z) {
      const K = D.K;
      sunflower(x, z, { life: 1.6 });
      const crown = K.mesh(crownGeo(8, 0.28), gold({ c: 0xd8b040 }));
      crown.position.set(x, 1.6, z);
      K.put(crown, 0.35, (k) => { crown.position.y = 1.6 - k * 0.5; crown.scale.setScalar(1 - k); crown.rotation.y = k * 4; });
      K.later(0.4, () => { K.flash(x, 1.1, z, 0xff8ab0, 0.9, 0.15); K.spray(x, 1.1, z, { n: 6, cell: 'petal', color: 0xffe080, color1: 0xffa020, speed: 1.5, size: 0.25, size1: 0.1, life: 0.6, grav: -2, spin: 5 }); });
      return true;
    },
    puff() { }
  };

  /* ═════════ IV 皇帝:石質王冠與權杖跟著跳;權杖先觸地,方磚紋的重擊波照判定把怪震開 ═════════ */
  const brickTex = () => tex('bricks', 512, 512, (g, W) => {
    g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 5; const c = W / 2;
    for (let r = 1; r <= 4; r++) { const R = r * W * 0.11; g.strokeRect(c - R, c - R, R * 2, R * 2); for (let i = -r; i < r; i++) { const x = c + i * W * 0.11 + (r % 2) * W * 0.055; g.beginPath(); g.moveTo(x, c - R); g.lineTo(x, c - R + W * 0.11); g.moveTo(x, c + R); g.lineTo(x, c + R - W * 0.11); g.stroke(); } }
  });
  S.emperor = {
    cast(G) {
      const K = D.K, g = K.group();
      const crown = K.mesh(crownGeo(5, 0.26), D.F.stoneMat(0xffc860, { c: 0xb0a890, metal: 0.2 }), { y: 1.9, s: 1.3 });
      const sc = K.group(); sc.position.set(0.55, 0.3, 0);
      sc.add(K.mesh(rodGeo(1.5, 0.04), gold())); sc.add(K.mesh(K.geo('ankh', () => new (T3().TorusGeometry)(0.12, 0.03, 6, 14)), gold(), { y: 1.62 }));
      g.add(crown); g.add(sc);
      F.follow(g, 0.9, F.heroPos, (k, dt, it, o, t) => {
        g.position.y = G.p.y || 0; crown.rotation.y = t * 2;
        sc.rotation.x = t < 0.28 ? -0.8 * (t / 0.28) : -0.8 + 0.8 * K.ease.out(K.clamp((t - 0.28) / 0.06, 0, 1));
        K.U(g, 'uDis', K.seg(k, 0.65, 1));
      });
    },
    shock(x, z, r) {
      const K = D.K, d = K.decal(brickTex(), x, z, { r: 0.4, c: 0x6a5030, e: 0xffe0a0, a: 1, ov: 0.55 });
      K.put(d, 0.9, (k) => { const s = r * 2 * K.ease.out(Math.min(1, k * 2.5)); d.scale.set(s, 1, s); K.alpha(d, 1 - K.seg(k, 0.4, 1)); });
      F.ring(x, z, r, { c: 0xd8a030, e: 0xfff0c0, life: 0.3 });
      K.spray(x, 0.2, z, { n: 10, cell: 'shard', color: 0xd8c8a0, color1: 0x6a5a40, speed: 5, size: 0.28, life: 0.5, grav: -12, blend: 1, up: 0.8 });
      K.shake(0.22);
    },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xffe0a0, size: 0.9, size1: 0.2, life: 0.1 }); }
  };

  /* ═════════ V 教皇:雙鑰匙與金色祭印從上方落到目標;印記燒的那段時間看得出暈眩,時間到才炸成金紙碎片 ═════════ */
  const keysTex = () => tex('keys', 256, 256, (g, W) => {
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 12; g.lineCap = 'round';
    for (const sd of [-1, 1]) { g.save(); g.translate(W / 2, W / 2); g.rotate(sd * 0.7); g.beginPath(); g.moveTo(0, -W * 0.38); g.lineTo(0, W * 0.3); g.stroke(); g.beginPath(); g.arc(0, -W * 0.38, W * 0.08, 0, 6.3); g.stroke();
      g.beginPath(); g.moveTo(0, W * 0.2); g.lineTo(W * 0.08, W * 0.2); g.moveTo(0, W * 0.28); g.lineTo(W * 0.1, W * 0.28); g.stroke(); g.restore(); }
  });
  S.hierophant = {
    zap(x1, y1, z1, x2, y2, z2) {
      const K = D.K, col = K.board(D.P.lineTex(), { c: 0xffc040, e: 0xfffbe0, ov: 0.2, w: 0.8, h: 5 });
      col.position.set(x2, 2.5, z2); K.put(col, 0.35, (k) => { K.face(col); col.scale.set(0.8 * (1 - k * 0.7), 5, 1); K.alpha(col, 1 - k); });
    },
    zone(z) {
      if (z.cast !== 'mark' || !z.target) return;
      const K = D.K, e = z.target, g = K.group();
      const seal = K.decal(K.ringTex(), 0, 0, { r: (e.r || 0.5) + 0.6, c: 0xd09020, e: 0xfff4c0, a: 0.9, ov: 0.35 }); g.add(seal);
      const keys = K.board(keysTex(), { c: 0xc08020, e: 0xfff4c0, ov: 0.6, w: 0.9, h: 0.9 }); g.add(keys);
      const y0 = K.eh(e) + 1.1;
      F.follow(g, (z.max || 1.5) + 0.1, () => (zoneAlive(z) ? { x: z.x, z: z.z } : null), (k, dt, it, o, t) => {
        const drop = K.ease.out(K.clamp(t / 0.25, 0, 1)); keys.position.y = y0 + (1 - drop) * 3; K.face(keys); keys.rotateZ(Math.sin(t * 3) * 0.1);
        seal.material.uniforms.uFill.value = 1 - K.clamp(t / (z.max || 1.5), 0, 1) * 0.9;
        if (Math.random() < dt * 8) K.p({ x: z.x + Math.sin(t * 6) * 0.4, y: y0 - 0.4, z: z.z + Math.cos(t * 6) * 0.4, cell: 'star', color: 0xfff0b0, size: 0.18, size1: 0.05, life: 0.3 });
      });
      z.onBoom = () => { confetti(z.x, K.eh(e), z.z, 14); F.ring(z.x, z.z, 1.6, { c: 0xd8a030, e: 0xfff4c0, life: 0.3 }); K.p({ x: z.x, y: K.eh(e), z: z.z, cell: 'flare', color: 0xfff0c0, size: 1.6, size1: 0.3, life: 0.14 }); };
    },
    shock() { }, hit() { }
  };
  const zoneAlive = (z) => D.F.zoneAlive(z);

  /* ═════════ VI 戀人:雙翼愛心從主角射出;打中才裂成兩顆、各自飛向真的被魅惑的怪;倒戈用柔光雙環標出 ═════════ */
  const ringsTex = () => tex('ic:rings2', 128, 128, (g, W) => { g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 8; g.beginPath(); g.arc(W * 0.38, W / 2, W * 0.24, 0, 6.3); g.stroke(); g.strokeStyle = 'rgba(80,255,0,1)'; g.beginPath(); g.arc(W * 0.62, W / 2, W * 0.24, 0, 6.3); g.stroke(); });
  S.lovers = {
    bullet(b) {
      const K = D.K, g = K.group(), child = b.cast === 'splitChild';
      const hm = K.solid({ c: 0xff6aa0, e: 0xffe0f0, rim: 1.2, glow: 0.4 });
      const h = K.mesh(heartGeo(), hm, { s: child ? 0.4 : 0.6 }); h.rotation.x = -1.0; g.add(h);
      if (!child) { const wm = K.solid({ c: 0xfff0f8, e: 0xffffff, rim: 1.2, glow: 0.3, side: THREE.DoubleSide });
        for (const sd of [-1, 1]) { const w = K.mesh(D.P.wingGeo(), wm, { s: 0.35 }); w.position.set(sd * 0.25, 0.1, -0.1); w.rotation.set(-1.2, 0, sd > 0 ? 0 : Math.PI); w.scale.x *= sd; g.add(w); } }
      g.userData.h = h; b._body = g; b.mesh.add(g);
      if (!child) b.onSplit = (bb, x, z) => { D.K.spray(x, 1, z, { n: 8, cell: 'heart', color: 0xffc0d8, color1: 0xff6aa0, speed: 3, size: 0.3, size1: 0.1, life: 0.5 }); };
    },
    trail(b, dt) { const K = D.K, g = b._body; if (!g) return; const t = K.G().time; g.children.forEach((c, i) => { if (i > 0) c.rotation.z = (i === 1 ? -1 : 1) * Math.sin(t * 25) * 0.6; }); if (Math.random() < dt * 14) K.p({ x: b.x, y: 0.8, z: b.z, vx: 0, vy: 0.3, vz: 0, cell: 'heart', color: 0xffd0e0, size: 0.2, size1: 0.05, life: 0.35 }); },
    end(b) { D.K.spray(b.x, 0.8, b.z, { n: 4, cell: 'petal', color: 0xffd0e0, color1: 0xff6aa0, speed: 2, size: 0.2, size1: 0.05, life: 0.4 }); },
    hit(e) { if ((e._lovT || -9) === D.K.G().time) return; e._lovT = D.K.G().time; F.icon(e, ringsTex(), { dur: 3, c: 0xff70b0, e: 0xffffff, w: 0.6, ov: 0.6 }); },
    puff() { }
  };

  /* ═════════ VII 戰車:盾牌、車輪和一黑一白雙獸影陪主角往前衝;路上的碾痕短暫留著 ═════════ */
  const beastTex = () => tex('sphinx', 256, 256, (g, W) => { g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(W * 0.5, W * 0.66, W * 0.32, W * 0.16, 0, 0, 6.3); g.fill(); g.beginPath(); g.arc(W * 0.5, W * 0.38, W * 0.15, 0, 6.3); g.fill(); g.fillRect(W * 0.3, W * 0.3, W * 0.4, W * 0.1); });
  S.chariot = {
    cast(G, ctx) {
      const K = D.K, a = aimOf(G, ctx), st = D.state('chariot'); st.a = a;
      const g = K.group(); g.rotation.y = a;
      const sh = K.mesh(K.geo('cShield', () => { const c = new (T3().CylinderGeometry)(0.55, 0.55, 0.08, 6); c.rotateX(Math.PI / 2); return c; }), gold({ c: 0xa8b0c8, e: 0xffffff }), { y: 0.9, z: 0.7 });
      const star = K.mesh(star8Geo(), gold({ glow: 0.5 }), { y: 0.9, z: 0.76, s: 0.28 });
      g.add(sh); g.add(star);
      const wm = K.solid({ c: 0x7a6a5a, e: 0xffe0a0, metal: 0.6, rim: 0.6 });
      const wheels = [-1, 1].map(sd => { const w = K.mesh(D.F.wheelGeo(), wm); w.position.set(sd * 0.75, 0.58, -0.1); g.add(w); return w; });
      const beasts = [[-1, 0x1a1420], [1, 0xf0ecf8]].map(([sd, c]) => { const b = K.board(beastTex(), { c, e: c, ov: 0.85, w: 0.8, h: 0.8 }); b.position.set(sd * 0.4, 0.6, 1.4); g.add(b); return b; });
      let dist = 0, lx = G.p.x, lz = G.p.z;
      F.follow(g, 0.6, F.heroPos, (k, dt, it, o, t) => { dist += Math.hypot(G.p.x - lx, G.p.z - lz); lx = G.p.x; lz = G.p.z; wheels.forEach(w => { w.rotation.x = dist / 0.55; }); beasts.forEach(b => { K.face(b); b.position.y = 0.6 + Math.abs(Math.sin(t * 18)) * 0.12; }); star.rotation.z = t * 4; K.U(g, 'uDis', K.seg(t, 0.36, 0.6)); });
    },
    puff(x, z) {
      const K = D.K, a = D.state('chariot').a || 0;
      for (const sd of [-0.75, 0.75]) { const q = K.at(x, z, a, 0, sd), d = K.decal(D.P.lineTex(), q.x, q.z, { w: 0.14, h: 0.85, rot: a, c: 0x3a3028, e: 0xc8b8a0, a: 0.8, ov: 0.7 }); K.put(d, 1, (k) => K.alpha(d, 0.8 * (1 - k))); }
    },
    hit(e) { const K = D.K, a = D.state('chariot').a || 0; K.spray(e.x, K.eh(e), e.z, { n: 6, a, spread: 1.4, cell: 'shard', color: 0xfff0d0, color1: 0x8a7a60, speed: 5, size: 0.25, life: 0.4, grav: -10, blend: 1 }); }
  };

  /* ═════════ VIII 正義:天秤兩盤傾斜「讀」上次受的傷,銀劍打出直線光刃;反傷越多刃越亮(範圍不變) ═════════ */
  S.justice = {
    cast(G, ctx) {
      const K = D.K, a = aimOf(G, ctx), L = G._lineLen || 10, amt = Math.max(10, (G.p.lastHurt || 0) * 1.5), pw = K.clamp(amt / 60, 0.35, 1);
      const sc = scales(); F.follow(sc.g, 0.8, F.heroPos, (k, dt, it, o, t) => { sc.g.position.y = 1.3; sc.g.rotation.y = a + Math.PI / 2; sc.tip(Math.sin(t * 9) * (1 - k) * 0.9); K.U(sc.g, 'uDis', K.seg(k, 0.6, 1)); });
      const blade = K.mesh(K.geo('jBlade', () => { const g = new (T3().PlaneGeometry)(1, 1); g.rotateX(-Math.PI / 2); g.translate(0, 0, 0.5); return g; }), K.flat(D.P.lineTex(), { c: 0x8890b0, e: 0xffffff, a: 1, ov: 0.2 }), { ro: 10 });
      blade.position.set(G.p.x, 0.7, G.p.z); blade.rotation.y = a;
      K.put(blade, 0.45, (k) => { blade.scale.set(1.1 * (0.4 + 0.6 * pw) * (1 - k * 0.5), 1, L * K.ease.out(Math.min(1, k * 5))); K.alpha(blade, (0.5 + 0.5 * pw) * (1 - K.seg(k, 0.4, 1))); });
      const sw = D.P.sword({ L: 1.6, W: 0.22, e: 0xe0e8ff, c: 0xc0c8d8, key: 'justice' });
      sw.g.rotation.x = Math.PI / 2; /* 劍尖朝前(+y 轉到 +z);以前寫成負的,劍尖朝背後 */ const pv = K.group(); pv.add(sw.g); pv.position.set(G.p.x, 0.9, G.p.z); pv.rotation.y = a;
      K.put(pv, 0.5, (k) => { sw.g.position.z = 0.3 + k * 1.2; K.U(sw.g, 'uDis', K.seg(k, 0.5, 1)); K.U(sw.g, 'uGlow', 0.6 * pw); });
      K.shake(0.12);
    },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xe8f0ff, size: 1.2, size1: 0.2, life: 0.12 }); K.spray(e.x, K.eh(e), e.z, { n: 5, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xa0b0ff, speed: 5, size: 0.25, size1: 0.03, life: 0.25, grav: -4 }); }
  };

  /* ═════════ IX 隱士:引路燈暗下來,兜帽身影融進月霧;兩秒只留輪廓,現身時燈芯重新點亮 ═════════ */
  const lanternGeo = () => D.K.geo('lantern', () => { const T = T3(), K = D.K; const cage = new T.CylinderGeometry(0.16, 0.2, 0.36, 6, 1, true); const top = new T.ConeGeometry(0.2, 0.14, 6); top.translate(0, 0.25, 0); const ring = new T.TorusGeometry(0.06, 0.015, 4, 10); ring.translate(0, 0.36, 0); return K.merge([cage, top, ring]); });
  const hermitVeil = (G, id, dur, o) => {
    const K = D.K, g = K.group();
    const lan = K.mesh(lanternGeo(), gold({ c: 0x8a7050, glow: 0 }), { x: 0.5, y: 1.0 }); const flame = K.mesh(K.geo('lflame', () => new (T3().SphereGeometry)(0.09, 8, 6)), K.glow({ c: 0xffa040, e: 0xffffff, a: 1, ov: 0.3, core: 1 }), { x: 0.5, y: 1.0 });
    g.add(lan); g.add(flame);
    F.follow(g, dur + 0.8, F.heroPos, (k, dt, it, o2, t) => {
      const on = buffOn(G, id) && t < dur + 0.1; if (!on && it._e == null) { it._e = t; K.flash(G.p.x + 0.5, 1, G.p.z, 0xffc060, 1.4, 0.2); if (o && o.end) o.end(); }
      const lit = it._e == null ? Math.max(0.1, 1 - t / 0.3) : K.clamp((t - it._e) / 0.15, 0, 1);
      K.alpha(flame, lit); flame.scale.setScalar(0.4 + lit * 0.8);
      if (it._e == null && Math.random() < dt * 14) { const a = Math.random() * TAU; K.p({ x: G.p.x + Math.sin(a) * 0.6, y: 0.4 + Math.random(), z: G.p.z + Math.cos(a) * 0.6, vx: Math.cos(a) * 0.6, vy: 0.2, vz: -Math.sin(a) * 0.6, cell: 'smoke', color: o && o.c || 0x7060b0, size: 0.9, size1: 1.6, life: 0.7, alpha: 0.35, blend: 1 }); }
      if (it._e != null && t - it._e > 0.5) { K.U(g, 'uDis', K.clamp((t - it._e - 0.5) / 0.3, 0, 1)); if (t - it._e > 0.8) it.dead = true; }
    });
  };
  S.hermit = { puff() { hermitVeil(D.K.G(), 'hermit', 2); } };

  /* ═════════ X 命運之輪:輪子照兩次擲值轉動;兩次加成各用掉一格刻度 ═════════ */
  const fortuneWheel = (G, o) => {
    const K = D.K, w = K.board(wheelTex(), { c: o.c || 0x6a4010, e: o.e || 0xfff0b0, ov: 0.55, w: o.w || 2.2, h: o.w || 2.2 });
    K.put(w, o.life || 1.3, (k, dt, it, ob, t) => { w.position.set(G.p.x, o.y || 1.6, G.p.z - (o.back || 0.4)); K.face(w); const sp = o.dir || 1; w.rotateZ(sp * (t < 0.8 ? t * 12 - t * t * 7 : 4.8)); const s = (o.w || 2.2) * K.ease.back(K.clamp(t / 0.2, 0, 1)); w.scale.set(s, s, 1); K.alpha(w, 1 - K.seg(k, 0.75, 1)); if (o.upd) o.upd(k, t, w); });
    return w;
  };
  S.wheel = {
    shock(x, z, r) {
      const K = D.K, G = K.G();
      fortuneWheel(G, {});
      const pips = [0, 1].map(() => K.mesh(K.geo('pip', () => new (T3().OctahedronGeometry)(0.09, 0)), gold({ glow: 0.8 })));
      const g = K.group(); pips.forEach(p => g.add(p));
      K.put(g, 30, (k, dt, it, o, t) => { const left = ArcCombat.tarotAdv || 0; if (left <= 0 && t > 0.3) { confetti(G.p.x, 1.5, G.p.z, 6); it.dead = true; return; } g.position.set(G.p.x, 1.6, G.p.z);
        pips.forEach((p, i) => { p.visible = i < left; const a = t * 2 + i * Math.PI; p.position.set(Math.sin(a) * 0.6, Math.sin(t * 3 + i) * 0.08, Math.cos(a) * 0.6); p.rotation.y = t * 4; }); });
    }
  };

  /* ═════════ XI 力量:金獅鬃與 ∞ 在頭上合攏;四秒內段數上限提高,獅尾光影慢慢退去 ═════════ */
  S.strength = {
    shock(x, z) {
      const K = D.K, G = K.G(), g = K.group();
      const lem = K.board(lemTex(), { c: 0xb07010, e: 0xfff4c0, ov: 0.55, w: 1.0, h: 0.5 }); lem.position.y = 2.3; g.add(lem);
      const mm = K.glow({ c: 0xff9a20, e: 0xfff0b0, a: 0.9, ov: 0.35, core: 0.5 });
      const mane = []; for (let i = 0; i < 14; i++) { const m = K.mesh(D.P.flameBladeGeo(), mm); m.rotation.order = 'YXZ'; m.userData.a = i / 14 * TAU; g.add(m); mane.push(m); }
      F.follow(g, 4.3, F.heroPos, (k, dt, it, o, t) => {
        const on = buffOn(G, 'strength'); if (!on && it._e == null && t > 0.2) it._e = t;
        const close = K.ease.out(K.clamp(t / 0.35, 0, 1)), out = it._e == null ? 0 : K.clamp((t - it._e) / 0.4, 0, 1); if (out >= 1) { it.dead = true; return; }
        K.face(lem); lem.position.y = 2.3 - (1 - close) * 0.6; K.alpha(lem, close * (1 - out));
        mane.forEach((m, i) => { const a = m.userData.a + t * 0.6, r = 0.9 - close * 0.35; m.position.set(Math.sin(a) * r, 1.25, Math.cos(a) * r); m.rotation.set(1.1, a, 0); const s = (t < 0.5 ? 1.6 : 0.9) * (1 - out) * (0.85 + 0.15 * Math.sin(t * 10 + i)); m.scale.set(s, s, s); });
        K.U(g, 'uA', t < 0.5 ? 0.9 : 0.45 * (1 - out));
      });
    }
  };

  /* ═════════ XII 倒吊人:倒懸的繩與反轉的牌框短暫固定住主角;受擊的力道順著繩散到地面,解除時框轉回正向 ═════════ */
  S.hanged = {
    shock() {
      const K = D.K, G = K.G(), g = K.group(), wood = K.solid({ c: 0x7a5a38, e: 0xd8c0ff, rim: 0.5 });
      const beam = K.mesh(K.geo('tauBeam', () => { const b = new (T3().BoxGeometry)(1.5, 0.12, 0.12); b.translate(0, 2.4, 0); return b; }), wood); g.add(beam);
      const frame = K.board(cardTex('XII', (c) => { c.beginPath(); c.moveTo(0.5, 0.1); c.lineTo(0.5, 0.6); c.stroke(); c.beginPath(); c.arc(0.5, 0.72, 0.1, 0, 6.3); c.stroke(); }), { c: 0x201840, e: 0xd8c8ff, ov: 0.5, w: 1.4, h: 2.3 });
      frame.position.set(0, 1.3, -0.35); g.add(frame);
      const hp0 = { v: G.p.hp };
      F.rope(() => ({ x: G.p.x, y: 2.35, z: G.p.z }), () => ({ x: G.p.x, y: 1.5, z: G.p.z }), { c: 0xc8b090, e: 0xe8d8ff, glow: 0.2, w: 0.03, life: 1.55 });
      F.follow(g, 1.8, F.heroPos, (k, dt, it, o, t) => {
        const on = buffOn(G, 'hanged'); if (!on && it._e == null && t > 0.2) it._e = t;
        K.face(frame); frame.rotateZ(it._e == null ? Math.PI : Math.PI * (1 - K.ease.inOut(K.clamp((t - it._e) / 0.25, 0, 1))));
        if (G.p.hp < hp0.v - 0.01) { for (let i = 0; i < 6; i++) K.p({ x: G.p.x, y: 2.2 - i * 0.12, z: G.p.z, vx: (Math.random() - 0.5) * 0.4, vy: -3, vz: (Math.random() - 0.5) * 0.4, cell: 'spark', color: 0xe8d8ff, color1: 0x8060c0, size: 0.2, size1: 0.04, life: 0.4 }); F.ring(G.p.x, G.p.z, 1.2, { c: 0x8060c0, e: 0xe8d8ff, life: 0.25 }); }
        hp0.v = G.p.hp;
        K.U(g, 'uDis', it._e == null ? 0 : K.clamp((t - it._e - 0.2) / 0.3, 0, 1)); if (it._e != null && t - it._e > 0.55) it.dead = true;
      });
    }
  };

  /* ═════════ XIII 死神:黑鐮的冷銀月牙掠過判定扇面;只有被斬殺的怪才裂出黑羽印記(不血腥) ═════════ */
  const scytheGeo = () => D.K.geo('scythe', () => { const T = T3(), K = D.K;
    const pole = new T.CylinderGeometry(0.035, 0.04, 2.2, 6); pole.translate(0, 1.1, 0);
    const bl = K.extrude(K.smooth([[0, 2.15], [-0.25, 2.3], [-0.85, 2.25], [-1.35, 1.95], [-1.05, 2.05], [-0.5, 2.1], [-0.1, 2.02]], 5), 0.04, 0.01);
    return K.merge([pole, bl]); });
  const reap = (x, y, z) => { const K = D.K; K.spray(x, y, z, { n: 10, cell: 'leaf', color: 0x2a2030, color1: 0x0a0810, speed: 3.5, size: 0.35, size1: 0.15, life: 0.8, grav: -2, spin: 7, blend: 1 }); K.p({ x, y, z, cell: 'flare', color: 0xd0c8ff, size: 1.4, size1: 0.3, life: 0.14 }); };
  const scytheSwing = (o, life) => {
    const K = D.K, P = D.P, piv = K.group(); piv.position.set(o.x, 0.4, o.z); piv.rotation.order = 'YXZ';
    const sc = K.mesh(scytheGeo(), K.solid({ c: 0x2a2838, e: 0xd8d8ff, h: 0xffffff, metal: 0.9, rim: 1.4 }));
    sc.rotation.x = -1.35; sc.position.z = -0.2; const tilt = K.group(); tilt.rotation.x = 0.3; tilt.add(sc); piv.add(tilt);
    const a0 = o.ang + o.wide / 2 + 0.3, a1 = o.ang - o.wide / 2 - 0.2;
    K.put(piv, life || 0.5, (k, dt, it, obj, t) => { piv.rotation.y = a0 + (a1 - a0) * K.ease.inOut(K.clamp(t / 0.16, 0, 1)); K.U(sc, 'uDis', t < 0.04 ? 1 - t / 0.04 : K.seg(t, 0.25, 0.5)); });
    const fan = K.mesh(P.fanGeo(o.r * 0.55, o.r, -o.wide / 2 - 0.2, o.wide / 2 + 0.3), K.flat(P.fanTex(), { c: 0x6060a0, e: 0xf4f4ff, a: 0, ov: 0.3 }), { ro: 9 });
    const fg = K.group(); fg.position.set(o.x, 0.8, o.z); fg.rotation.y = o.ang; fg.add(fan);
    K.put(fg, 0.32, (k, dt, it, obj, t) => { K.alpha(fan, K.clamp(t / 0.1, 0, 1) * (1 - K.seg(k, 0.4, 1))); });
  };
  S.death = {
    slash(o) { scytheSwing(o); D.K.shake(0.12); },
    hit(e, info) { const K = D.K; if (info && (info.elem === 'true' || e.hp <= 0)) reap(e.x, K.eh(e), e.z); else K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xd8d8ff, size: 0.9, size1: 0.2, life: 0.1 }); }
  };

  /* ═════════ XIV 節制:兩個聖杯互倒,一杯護盾藍液流成另一杯治癒綠光;流量照真的轉換量 ═════════ */
  S.temperance = {
    mark(G) { D._tempSh = G.p.shield || 0; },
    cast(G) {
      const K = D.K, sh = D._tempSh || 0; if (sh <= 0) return;
      const w = K.clamp(sh / 30, 0.25, 1), g = K.group();
      const cupA = K.mesh(D.F.cupGeo(), gold({ c: 0x8aa8d8 }), { x: -0.55, y: 1.3, s: 0.6 }), cupB = K.mesh(D.F.cupGeo(), gold({ c: 0xd8b860 }), { x: 0.55, y: 0.9, s: 0.6 });
      g.add(cupA); g.add(cupB);
      const T = T3(), pts = [new T.Vector3(-0.35, 1.9, 0), new T.Vector3(0, 2.0, 0), new T.Vector3(0.35, 1.7, 0), new T.Vector3(0.52, 1.5, 0)];
      const stream = K.mesh(K.taper(pts, 0.06 * w + 0.02, 0.04 * w + 0.01, 16, 6), K.glow({ c: 0x50a0ff, e: 0xc0ffd8, a: 1, ov: 0.3, core: 0.8 }));
      g.add(stream);
      F.follow(g, 1.4, F.heroPos, (k, dt, it, o, t) => {
        cupA.rotation.z = -1.1 * K.ease.out(K.clamp(t / 0.25, 0, 1)); K.alpha(stream, K.clamp((t - 0.2) / 0.1, 0, 1) * (1 - K.seg(k, 0.65, 0.85)));
        stream.material.uniforms.uC.value.setHex(K.mix(0x50a0ff, 0x60ff90, K.clamp((t - 0.2) / 0.6, 0, 1)));
        K.U(cupB, 'uGlow', 0.2 + K.clamp((t - 0.3) / 0.5, 0, 1) * 0.8 * w); K.U(g, 'uDis', K.seg(k, 0.8, 1)); K.face(g);
        if (t > 0.5 && t < 1.0 && Math.random() < 0.5) K.p({ x: G.p.x + 0.55, y: 1.1, z: G.p.z, vx: (Math.random() - 0.5), vy: 1, vz: (Math.random() - 0.5), cell: 'dot', color: 0xb0ffc8, size: 0.18, size1: 0.04, life: 0.5 });
      });
    }
  };

  /* ═════════ XV 惡魔:暗紅角冠,鎖鏈連住目標;每次吸血有一小束脈衝沿鏈傳回;之後主角的易傷用倒扣的鏈環標示 ═════════ */
  const hornGeo2 = (sd) => D.K.geo('dhorn:' + sd, () => { const T = T3(), pts = []; for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push(new T.Vector3(sd * (0.08 + k * 0.25), k * 0.45, -k * k * 0.25)); } return D.K.taper(pts, 0.07, 0.01, 14, 6); });
  S.devil = {
    cast(G) {
      const K = D.K, g = K.group(), m = K.solid({ c: 0x5a1020, e: 0xff4060, rim: 1.0, glow: 0.3 });
      for (const sd of [-1, 1]) { const h = K.mesh(hornGeo2(sd), m, { s: 1.6 }); h.position.set(sd * 0.15, 1.75, 0); g.add(h); }
      const links = []; for (let i = 0; i < 5; i++) { const l = K.mesh(K.geo('link', () => new (T3().TorusGeometry)(0.1, 0.025, 5, 12)), K.solid({ c: 0x3a2028, e: 0xff5070, metal: 0.8, glow: 0.3 })); g.add(l); links.push(l); }
      F.follow(g, 4.2, F.heroPos, (k, dt, it, o, t) => {
        const vul = buffOn(G, 'devil'); if (!vul && t > 0.3 && it._e == null) it._e = t;
        const out = it._e == null ? 0 : K.clamp((t - it._e) / 0.3, 0, 1); if (out >= 1) { it.dead = true; return; }
        links.forEach((l, i) => { const a = -t * 1.2 + i / 5 * TAU; l.position.set(Math.sin(a) * 0.6, 0.3, Math.cos(a) * 0.6); l.rotation.set(Math.PI / 2, a, i % 2 ? 0.8 : 0, 'YXZ'); l.visible = t > 1.0; });
        K.U(g, 'uDis', out);
      });
    },
    zone(z) {
      if (z.cast !== 'beam') return;
      const K = D.K, G = K.G(), mat = K.solid({ c: 0x4a2030, e: 0xff4060, metal: 0.8, rim: 0.8, stripe: 0.8 });
      F.rope(() => ({ x: G.p.x, y: 0.9, z: G.p.z }), () => { if (!zoneAlive(z)) return null; const q = K.at(G.p.x, G.p.z, z.ang, z.len || 7); return { x: q.x, y: 0.8, z: q.z }; }, { mat, w: 0.06, life: (z.max || 1) + 0.05 });
    },
    hit(e) { const K = D.K, G = K.G(), x = e.x, z = e.z; const g = K.mesh(K.geo('pulse', () => new (T3().SphereGeometry)(0.12, 8, 6)), K.glow({ c: 0xff2040, e: 0xffc0d0, a: 1, ov: 0.3, core: 1 }));
      K.put(g, 0.25, (k) => { g.position.set(x + (G.p.x - x) * k, 0.9, z + (G.p.z - z) * k); }); },
    puff() { }
  };

  /* ═════════ XVI 塔:主角上方的石塔裂開塔頂;每隻怪腳下的雷圈由近到遠亮起,真的落雷點迸出塔磚碎光 ═════════ */
  const towerGeo = () => D.K.geo('tower', () => { const T = T3(), K = D.K; const b = new T.CylinderGeometry(0.45, 0.55, 2.4, 10); b.translate(0, 1.2, 0); const top = new T.CylinderGeometry(0.58, 0.5, 0.3, 10); top.translate(0, 2.5, 0);
    const parts = [b, top]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = new T.BoxGeometry(0.18, 0.2, 0.18); c.translate(Math.sin(a) * 0.5, 2.75, Math.cos(a) * 0.5); parts.push(c); } return D.F.jitter(K.merge(parts)); });
  S.tower = {
    cast(G) {
      const K = D.K, h = K.hero(), tw = K.mesh(towerGeo(), D.F.stoneMat(0xb0b8ff, { c: 0x8a8690 }), { x: h.x, y: 0, z: h.z - 1.6, s: 0.8 });
      K.put(tw, 1.1, (k, dt, it, o, t) => { if (D.X && D.X.M) tw.visible = false;   /* 04u8b 有實體的塔了,這座半透明的不再疊在旁邊 */
        tw.scale.y = 0.8 * K.ease.out(K.clamp(t / 0.2, 0, 1)); if (t > 0.22 && !it._c) { it._c = 1; F.shards(h.x, 2.3, h.z - 1.6, { n: 10, color: 0xd0c8d8, color1: 0x5a5660, speed: 4 }); F.bolt(h.x, 7, h.z - 1.8, h.x, 2.2, h.z - 1.6, { w: 0.08, fork: 2 }); } K.U(tw, 'uDis', K.seg(k, 0.6, 1)); });
    },
    ringMark(x, z, r, color, dur) {
      const K = D.K, d = K.decal(K.ringTex(), x, z, { r, c: 0x4050c0, e: 0xe0e4ff, a: 0.4, ov: 0.35 });
      K.put(d, dur + 0.05, (k) => { K.alpha(d, 0.3 + 0.7 * k * k); d.scale.setScalar(r * 2 * (1.3 - 0.3 * k)); d.scale.y = 1; });
    },
    zap(x1, y1, z1, x2, y2, z2) { const K = D.K; F.bolt(x2 + 0.3, 7, z2 - 1.2, x2, 0.2, z2, { w: 0.09, fork: 2, jag: 0.8, life: 0.22 }); K.spray(x2, 0.4, z2, { n: 6, cell: 'shard', color: 0xd8d0e0, color1: 0x6a6670, speed: 4, size: 0.28, life: 0.5, grav: -12, blend: 1 }); K.p({ x: x2, y: 0.5, z: z2, cell: 'flare', color: 0xd0d8ff, size: 1.4, size1: 0.3, life: 0.12 }); },
    hit() { }
  };

  /* ═════════ XVII 星星:八芒星照真的落點方向砸下;滿段再一顆帶長尾的大星,最後碎成星屑 ═════════ */
  const fallStar = (x, z, t, s, c) => {
    const K = D.K, m = K.mesh(star8Geo(), K.solid({ c: c || 0xa8d8ff, e: 0xffffff, rim: 1.4, glow: 0.8, metal: 0.4 }), { s });
    const sx = x - 2.5, sz = z - 3, sy = 8;
    K.put(m, t, (k) => { const e = K.ease.in(k); m.position.set(sx + (x - sx) * e, sy * (1 - e) + 0.4, sz + (z - sz) * e); m.rotation.set(0.6, 0, k * 8); K.face(m); m.rotateZ(k * 6);
      if (Math.random() < 0.9) K.p({ x: m.position.x, y: m.position.y, z: m.position.z, cell: 'twinkle', color: 0xffffff, color1: 0x80c0ff, size: 0.5 * s, size1: 0.05, life: 0.35 }); });
  };
  S.star = {
    ringMark(x, z, r, color, dur) {
      const K = D.K, d = K.decal(cardTex('star', null), x, z, { r, c: 0x2040a0, e: 0xd8ecff, a: 0, ov: 0.3 });
      const ring = K.decal(K.ringTex(), x, z, { r, c: 0x4080d0, e: 0xffffff, a: 0.5, ov: 0.3 });
      K.put(ring, dur, (k) => { K.alpha(ring, 0.3 + 0.6 * k); });
      fallStar(x, z, dur, dur > 0.6 ? 0.9 : 0.6, dur > 0.6 ? 0xd8f0ff : 0xa8d8ff);
    },
    shock(x, z, r) { const K = D.K; F.ring(x, z, r, { c: 0x60a8ff, e: 0xffffff, life: 0.3 }); K.spray(x, 0.6, z, { n: r > 2 ? 18 : 10, cell: 'star', color: 0xffffff, color1: 0x80c0ff, speed: 5, size: 0.3, size1: 0.05, life: 0.5, grav: -6 }); K.shake(r > 2 ? 0.25 : 0.15); },
    hit(e) { segDots(e, 1, 0xd8f0ff); }, puff() { }
  };

  /* ═════════ XVIII 月亮:遠處浮一個會盈虧的月;低亮的霧絲只在受影響的怪身邊游動(不讓整個畫面變矇) ═════════ */
  const moonVeil = (G, x, z, r, dur, o) => {
    const K = D.K, moon = K.mesh(D.P.crescentGeo(), K.glow({ c: 0x7080d0, e: 0xffffff, a: 0.8, ov: 0.3, core: 0.5 }), { s: 1.4 });
    K.put(moon, dur, (k, dt, it, ob, t) => { moon.position.set(x, 6.5, z - 6); K.face(moon); if (D.X && D.X.M) moon.visible = false; moon.rotateZ(Math.sin(t) * 0.2); K.alpha(moon, Math.min(1, t * 3) * (1 - K.seg(k, 0.85, 1)) * 0.8); });
    (G.enemies || []).forEach(e => { if (Math.hypot(e.x - x, e.z - z) > r) return; const g = K.group();
      F.follow(g, dur, K.trackE(e), (k, dt) => { if (Math.random() < dt * 4) { const a = Math.random() * TAU; K.p({ x: g.position.x + Math.sin(a) * 0.6, y: 0.5 + Math.random() * 0.6, z: g.position.z + Math.cos(a) * 0.6, vx: Math.cos(a) * 0.5, vy: 0.1, vz: -Math.sin(a) * 0.5, cell: 'wisp', color: o && o.c || 0xb8c0ff, size: 0.8, size1: 0.3, life: 0.9, alpha: 0.4, rot: a }); } }); });
  };
  S.moon = { shock(x, z, r) { moonVeil(D.K.G(), x, z, r, 4); F.ring(x, z, Math.min(r, 6), { c: 0x4050a0, e: 0x9aa8e0, life: 0.5, ov: 0.2, a: 0.35 }); } };

  /* ═════════ XIX 太陽:金色太陽輪凝出窄束暖光,沿直線燒灼;每一跳只在命中處閃小脈衝 ═════════ */
  S.sun = {
    lineMark(x, z, a, len, w, color, dur) {
      const K = D.K, G = K.G();
      const wheel = K.board(D.P.sunTex(), { c: 0xff8010, e: 0xfff4c0, ov: 0.35, w: 1.4, h: 1.4 });
      const beam = K.mesh(K.geo('jBlade', () => { const g = new (T3().PlaneGeometry)(1, 1); g.rotateX(-Math.PI / 2); g.translate(0, 0, 0.5); return g; }), K.flat(D.P.lineTex(), { c: 0xff9a20, e: 0xfffae0, a: 1, ov: 0.2 }), { ro: 10 });
      const g = K.group(); g.add(wheel); g.add(beam);
      /* 3.68.0:太陽光柱的傷害判定固定在放招的地方(3.62.0),光柱也固定,不跟著人走 */
      K.put(g, dur + 0.1, (k, dt, it, o, t) => { const p = K.at(x, z, a, 0.5); wheel.position.set(p.x, 1.2, p.z); K.face(wheel); wheel.rotateZ(t * 2);
        beam.position.set(x, 0.5, z); beam.rotation.y = a; const op = K.clamp(t / 0.12, 0, 1) * (1 - K.seg(k, 0.92, 1)); beam.scale.set(w * 0.55 * (0.9 + 0.1 * Math.sin(t * 30)), 1, len * op); K.alpha(beam, op * 0.85); K.alpha(wheel, op); });
    },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xffc060, size: 0.7, size1: 0.2, life: 0.1 }); K.spray(e.x, K.eh(e), e.z, { n: 3, cell: 'flame', color: 0xffe0a0, color1: 0xff5010, speed: 2, size: 0.3, size1: 0.05, life: 0.25 }); }
  };

  /* ═════════ XX 審判:金翼號角在真的最高血那隻頭上展開;一記審印落下,與百分比扣血同一刻 ═════════ */
  const hornTrumpet = () => D.K.geo('trumpet', () => D.K.lathe([[0.03, 0], [0.04, 0.6], [0.06, 0.9], [0.14, 1.1], [0.28, 1.22], [0.3, 1.24], [0.0, 1.2]], 18));
  const judgeHorn = (e, o) => {
    const K = D.K, g = K.group(), hm = K.mesh(hornTrumpet(), gold({ glow: 0.4 }), { s: 0.9 }); hm.rotation.z = -1.2; g.add(hm);
    const wm = K.solid({ c: 0xfff4e0, e: 0xffffff, rim: 1.2, glow: 0.4, side: THREE.DoubleSide });
    for (const sd of [-1, 1]) { const w = K.mesh(D.P.wingGeo(), wm, { s: 0.5 }); w.position.set(sd * 0.3, 0.4, 0); w.scale.x *= sd; g.add(w); }
    F.follow(g, o.life || 1.1, K.trackE(e), (k, dt, it, ob, t, f) => { g.position.y = K.eh(e) + 1.5 - (1 - K.ease.out(K.clamp(t / 0.25, 0, 1))) * 1.5; K.face(g); K.U(g, 'uDis', K.seg(k, 0.7, 1) + (1 - f)); });
    const st = K.decal(K.ringTex(), e.x, e.z, { r: (e.r || 0.5) + 0.8, c: 0xd09020, e: 0xfff8d0, a: 1, ov: 0.35 });
    F.follow(st, 0.6, K.trackE(e), (k) => { st.position.y = 0.07; const s = ((e.r || 0.5) + 0.8) * 2 * (1.6 - 0.6 * K.ease.out(Math.min(1, k * 3))); st.scale.set(s, 1, s); K.alpha(st, 1 - K.seg(k, 0.5, 1)); });
  };
  S.judgement = {
    zap(x1, y1, z1, x2, y2, z2) { const e = D.F.enemyAt(x2, z2, 1.2); if (e) judgeHorn(e, {}); },
    shock(x, z, r) { const K = D.K; K.p({ x, y: 1, z, cell: 'flare', color: 0xfff0c0, size: 1.8, size1: 0.3, life: 0.15 }); confetti(x, 1, z, 8); },
    hit() { }
  };

  /* ═════════ XXI 世界:四角的星座框與世界輪合起;怪與子彈的殘影凍住;1.5 秒後輪子解鎖,時間恢復 ═════════ */
  const laurelTex = () => tex('laurel', 512, 512, (g, W) => { const c = W / 2; g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 8; g.beginPath(); g.arc(c, c, W * 0.42, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(120,255,0,1)'; for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; g.save(); g.translate(c + Math.cos(a) * W * 0.42, c + Math.sin(a) * W * 0.42); g.rotate(a + 0.6); g.beginPath(); g.ellipse(0, 0, 14, 6, 0, 0, TAU); g.fill(); g.restore(); } });
  const worldLock = (G, x, z, dur, o) => {
    const K = D.K, wr = K.decal(laurelTex(), x, z, { r: 1, c: 0x506080, e: 0xffffff, a: 1, ov: 0.4 });
    K.put(wr, dur + 0.4, (k, dt, it, ob, t) => { const cl = K.ease.out(K.clamp(t / 0.3, 0, 1)), un = K.clamp((t - dur) / 0.35, 0, 1); const s = (o.r || 7) * 2 * (1.6 - 0.6 * cl) * (1 + un * 0.4); wr.scale.set(s, 1, s); wr.rotation.y = t * 0.2 + un * 3; K.alpha(wr, (0.4 * cl) * (1 - un)); });
    const nums = o.nums || ['I', 'II', 'III', 'IV'];
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2, R = 3; card({ x: x + Math.sin(a) * R, y: 1.6, z: z + Math.cos(a) * R, num: nums[i], w: 0.7, life: dur + 0.3, flipAt: 0.05 + i * 0.05, draw: (c) => { c.beginPath(); c.arc(0.5, 0.5, 0.3, 0, 6.3); c.stroke(); } }); }
    (G.enemies || []).forEach(e => { const g = K.group(); F.follow(g, dur, K.trackE(e), (k, dt) => { if (Math.random() < dt * 6) K.p({ x: g.position.x + (Math.random() - 0.5) * 0.8, y: 0.4 + Math.random() * 0.8, z: g.position.z + (Math.random() - 0.5) * 0.8, cell: 'twinkle', color: 0xd8f0ff, size: 0.25, size1: 0.1, life: 0.4 }); }); });
  };
  S.world = { shock(x, z, r) { worldLock(D.K.G(), x, z, 1.5, { r }); } };

  /* ═════════ 帝國權杖:權杖砸地刻出方形雕紋;第二拍從杖頂把真的抽到的元素擴成推擊波(兩段材質不一樣) ═════════ */
  const elemWave = (x, z, r, el) => {
    const K = D.K;
    if (el === 'ice') { const d = K.decal(D.P.iceCrackTex(), x, z, { r: 0.4, c: 0x4a90d0, e: 0xf0ffff, a: 1, ov: 0.55 }); K.put(d, 0.9, (k) => { const s = r * 2 * K.ease.out(Math.min(1, k * 3)); d.scale.set(s, 1, s); K.alpha(d, 1 - K.seg(k, 0.4, 1)); }); F.shards(x, 0.4, z, { n: 12, color: 0xf0ffff, color1: 0x70b0e8, speed: 7 }); F.ring(x, z, r, { c: 0x80c8ff, e: 0xffffff, life: 0.35 }); }
    else if (el === 'thunder') { F.ring(x, z, r, { c: 0x5060ff, e: 0xffffff, life: 0.3 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.random() * 0.4; F.bolt(x, 0.5, z, x + Math.sin(a) * r, 0.3, z + Math.cos(a) * r, { w: 0.05, jag: 0.5, life: 0.2 }); } }
    else { F.ring(x, z, r, { c: 0xff5010, e: 0xffe0a0, life: 0.35 }); for (let i = 0; i < K.n(16); i++) { const a = i / 16 * TAU; K.p({ x: x + Math.sin(a) * 0.5, y: 0.4, z: z + Math.cos(a) * 0.5, vx: Math.sin(a) * r * 3, vy: 0.8, vz: Math.cos(a) * r * 3, cell: 'flame', color: 0xffe0a0, color1: 0xff3a08, size: 0.8, size1: 0.1, life: 0.35 }); } }
  };
  S.tScepter = {
    shock(x, z, r) {
      const K = D.K, G = K.G(), st = D.state('tScepter'), i = st.n++;
      if (i === 0) {
        const sc = K.group(); sc.add(K.mesh(rodGeo(1.8, 0.05), gold())); sc.add(K.mesh(crownGeo(4, 0.14), gold({ glow: 0.5 }), { y: 1.8 }));
        sc.position.set(x, 0, z); K.put(sc, 1.0, (k, dt, it, o, t) => { sc.position.y = Math.max(0, 1.4 * (1 - t / 0.08)); K.U(sc, 'uDis', K.seg(k, 0.6, 1)); });
        const d = K.decal(brickTex(), x, z, { r, c: 0x6a5030, e: 0xffe0a0, a: 1, ov: 0.55 }); K.put(d, 0.9, (k) => K.alpha(d, 1 - K.seg(k, 0.4, 1)));
        K.spray(x, 0.2, z, { n: 8, cell: 'shard', color: 0xd8c8a0, color1: 0x6a5a40, speed: 4, size: 0.25, life: 0.45, grav: -12, blend: 1 });
      } else elemWave(x, z, r, G._scepterEl || 'fire');
      K.shake(i ? 0.25 : 0.15);
    },
    hit() { }
  };

  /* ═════════ 皇家溫室:藤蔓王冠圍成矮溫室;被定身的怪腳下生根;三顆愛心從玫瑰花架彈出 ═════════ */
  S.tGarden = {
    shock(x, z, r) {
      const K = D.K, G = K.G();
      const dome = K.mesh(K.geo('dome', () => new (T3().SphereGeometry)(1, 24, 12, 0, TAU, 0, Math.PI / 2)), K.glow({ c: 0x60b040, e: 0xf0ffd0, a: 0, ov: 0.2, core: 0.02 }));
      dome.position.set(x, 0, z); dome.scale.set(r, r * 0.45, r);
      K.put(dome, 2.2, (k, dt, it, o, t) => { K.alpha(dome, 0.5 * K.clamp(t / 0.25, 0, 1) * (1 - K.seg(k, 0.8, 1))); });
      const vm = K.solid({ c: 0x3a7a30, e: 0xd8ff90, rim: 0.8 });
      const ring = K.mesh(K.geo('vineRing', () => new (T3().TorusGeometry)(1, 0.06, 6, 40)), vm, { x, y: 0.1, z }); ring.rotation.x = Math.PI / 2; ring.scale.setScalar(r);
      K.put(ring, 2.2, (k) => { K.U(ring, 'uDis', K.seg(k, 0.8, 1)); });
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; K.p({ x: x + Math.sin(a) * r, y: 0.3, z: z + Math.cos(a) * r, cell: 'petal', color: 0xff5080, color1: 0xff90b0, size: 0.35, size1: 0.3, life: 2, alpha: 0.9 }); }
      K.later(0.4, () => (G.pickups || []).filter(p => p.kind === 'heart' && Math.hypot(p.x - x, p.z - z) < 2.5).forEach(p => { K.flash(p.x, 0.8, p.z, 0xff80a0, 0.8, 0.15); K.spray(p.x, 0.6, p.z, { n: 5, cell: 'petal', color: 0xffc0d0, color1: 0xff5080, speed: 2, size: 0.25, size1: 0.1, life: 0.5 }); }));
    },
    hit(e) { const K = D.K, d = K.decal(D.P.crackTex(5), e.x, e.z, { r: (e.r || 0.5) + 0.5, c: 0x1a3010, e: 0x90d060, a: 0.9, ov: 0.6 }); F.follow(d, 2, K.trackE(e), (k) => K.alpha(d, 0.9 * (1 - K.seg(k, 0.8, 1)))); },
    puff() { }
  };

  /* ═════════ 愚者創世物語(大招):小卷軸翻出金色星圖;六秒內每張真的滿段的牌,牌緣連一道光;結束時書頁闔上 ═════════ */
  const starChartTex = () => tex('starChart', 512, 512, (g, W) => { const c = W / 2; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 4; g.beginPath(); g.arc(c, c, W * 0.46, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(255,255,255,1)'; let s = 7; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280); const pts = [];
    for (let i = 0; i < 26; i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * W * 0.42; pts.push([c + Math.cos(a) * r, c + Math.sin(a) * r]); g.beginPath(); g.arc(pts[i][0], pts[i][1], 4 + rnd() * 5, 0, TAU); g.fill(); }
    g.strokeStyle = 'rgba(120,255,0,0.7)'; g.lineWidth = 2; for (let i = 1; i < pts.length; i++) if (i % 3) { g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(pts[i][0], pts[i][1]); g.stroke(); } });
  const bookGeo = () => D.K.geo('book', () => { const T = T3(), K = D.K; const a = new T.BoxGeometry(0.5, 0.04, 0.7); a.translate(0.26, 0, 0); const b = a.clone(); b.translate(-0.52, 0, 0); return K.merge([a, b]); });
  S.tGenesis = {
    shock(x, z, r) {
      const K = D.K, G = K.G();
      const chart = K.decal(starChartTex(), x, z, { r: 0.3, c: 0x403010, e: 0xfff0b0, a: 1, ov: 0.45 });
      K.put(chart, 1.6, (k, dt, it, o, t) => { const s = r * 2 * K.ease.out(K.clamp(t / 0.35, 0, 1)); chart.scale.set(s, 1, s); chart.rotation.y = t * 0.3; K.alpha(chart, 1 - K.seg(k, 0.6, 1)); });
      const book = K.mesh(bookGeo(), gold({ c: 0xe8d8b0, e: 0xfff0b0, metal: 0.2 }));
      let lastN = (G._cx && G._cx.seg && G._cx.seg.n) || 0;
      F.follow(book, 6.4, F.heroPos, (k, dt, it, o, t) => {
        const on = buffOn(G, 'genesis'); if (!on && t > 0.3 && it._e == null) it._e = t;
        const close = it._e == null ? 0 : K.clamp((t - it._e) / 0.3, 0, 1); if (close >= 1) { it.dead = true; return; }
        book.position.x = G.p.x + 0.6; book.position.y = 1.9 + Math.sin(t * 2) * 0.05; book.rotation.set(-0.6, 0, 0); book.scale.set(1 - close, 1, 1);
        const cx = G._cx; if (cx && cx.seg && cx !== it._cx) { it._cx = cx; if (cx.seg.n >= (cx.seg.max || 5)) { K.flash(G.p.x, 1.3, G.p.z, 0xffe090, 1.4, 0.15); F.ring(G.p.x, G.p.z, 1.4, { c: 0xd09020, e: 0xfff4c0, life: 0.25 }); } }
      });
    }
  };

  /* ═════════ 天真的啟示:愚者牌框翻成一扇閃現門,前後位置留紙屑;三次穿透用三枚權杖記號,用一次熄一枚 ═════════ */
  S.tRevelation = {
    cast(G, ctx, made) {
      const K = D.K, from = (made && made.from) || K.hero(), to = K.hero();
      [from, to].forEach((p, i) => { card({ x: p.x, y: 1.1, z: p.z, num: '0', w: 1.1, life: 0.55, flipAt: i ? 0 : 0.02, draw: (c) => { c.beginPath(); c.arc(0.5, 0.45, 0.3, 0, 6.3); c.stroke(); } }); confetti(p.x, 1, p.z, 8); });
      const g = K.group(), marks = [0, 1, 2].map(() => { const m = K.mesh(rodGeo(0.4, 0.025), gold({ glow: 0.8 })); g.add(m); return m; });
      K.put(g, 20, (k, dt, it, o, t) => { const n = G.p.pierceN || 0; if (n <= 0 && t > 0.2) { it.dead = true; return; } g.position.set(G.p.x, 0, G.p.z);
        marks.forEach((m, i) => { m.visible = i < n; const a = t * 2 + i / 3 * TAU; m.position.set(Math.sin(a) * 0.65, 1.3, Math.cos(a) * 0.65); m.rotation.z = 0.4; }); });
    },
    puff() { }
  };

  /* ═════════ 三位一體‧聖王加冕(大招):第一拍冠冕落下配護盾;第二拍三重寶冠綻聖光、定身印;第三拍冠座送出兩顆愛心 ═════════ */
  S.tCrown = {
    shock(x, z, r) {
      const K = D.K, G = K.G(), st = D.state('tCrown'), i = st.n++;
      if (i === 0) {
        const cr = K.mesh(crownGeo(6, 0.28), gold({ glow: 0.4 }), { s: 1.3 });
        F.follow(cr, 1.3, F.heroPos, (k, dt, it, o, t) => { cr.position.y = 2.0 + 2 * (1 - K.ease.out(K.clamp(t / 0.25, 0, 1))); cr.rotation.y = t; K.U(cr, 'uDis', K.seg(k, 0.85, 1)); });
        const sh = K.mesh(K.geo('shieldS', () => new (T3().SphereGeometry)(0.85, 20, 14)), K.glow({ c: 0xffc040, e: 0xfffae0, a: 0, ov: 0.25, core: 0.03 }));
        F.follow(sh, 1.4, F.heroPos, (k) => { sh.position.y = 0.8; K.alpha(sh, 0.7 * Math.min(1, k * 6) * (1 - K.seg(k, 0.7, 1))); });
        F.ring(x, z, r, { c: 0xd8a020, e: 0xfff8d0, life: 0.35 });
      } else {
        const tiara = K.group(); [0.3, 0.24, 0.18].forEach((rr0, j) => tiara.add(K.mesh(crownGeo(8, rr0), gold({ glow: 0.6 }), { y: j * 0.26 })));
        F.follow(tiara, 1.0, F.heroPos, (k, dt, it, o, t) => { tiara.position.y = 2.1; tiara.scale.setScalar(1.4 * K.ease.back(K.clamp(t / 0.2, 0, 1))); K.U(tiara, 'uDis', K.seg(k, 0.6, 1)); });
        F.ring(x, z, r, { c: 0xffd060, e: 0xffffff, life: 0.45 });
        for (let j = 0; j < K.n(12); j++) { const a = j / 12 * TAU; K.p({ x: x + Math.sin(a) * 0.4, y: 2.2, z: z + Math.cos(a) * 0.4, vx: Math.sin(a) * 6, vy: -1, vz: Math.cos(a) * 6, cell: 'spark', stretch: true, color: 0xfffae0, color1: 0xffc040, size: 0.35, size1: 0.05, life: 0.4 }); }
        K.shake(0.3);
      }
    },
    hit(e) { const K = D.K, st = D.state('tCrown'); if (st.n >= 2 && (e._tcT || -9) !== K.G().time) { e._tcT = K.G().time; F.icon(e, D.F.iconTex('daze'), { dur: 2, c: 0xffd060, e: 0xffffff, w: 0.55 }); } },
    puff(x, z) { const K = D.K, G = K.G(); const p = (G.pickups || []).filter(q => q.kind === 'heart').slice(-1)[0]; K.spray(G.p.x, 2.1, G.p.z, { n: 6, cell: 'heart', color: 0xffc0d0, color1: 0xff5080, speed: 2.5, size: 0.3, size1: 0.1, life: 0.5 }); }
  };

  /* ═════════ 鋼鐵戰車:鋼鐵車首伸出盾刃,輪轍有重金屬的質感;穿過去之後輪轍照原本判定再亮一次(第二次碾擊) ═════════ */
  S.tIron = {
    cast(G, ctx, made) {
      const K = D.K, a = aimOf(G, ctx), from = (made && made.from) || K.hero(), st = D.state('tIron'); st.a = a; st.from = { x: from.x, z: from.z };
      const g = K.group(); g.rotation.y = a;
      const prow = K.mesh(K.geo('ironProw', () => { const c = new (T3().ConeGeometry)(0.7, 1.2, 4); c.rotateX(Math.PI / 2); c.rotateZ(Math.PI / 4); c.translate(0, 0.8, 0.8); return c; }), K.solid({ c: 0x8a90a0, e: 0xe0e8ff, h: 0xffffff, metal: 1, rim: 1.2 }));
      g.add(prow);
      for (const sd of [-1, 1]) { const bl = K.mesh(K.geo('ironBlade', () => { const b = new (T3().BoxGeometry)(0.06, 0.25, 0.9); b.translate(0, 0.6, 0.5); return b; }), K.solid({ c: 0xb0b8c8, e: 0xffffff, metal: 1, rim: 1.2 })); bl.position.x = sd * 0.65; bl.rotation.y = sd * 0.5; g.add(bl); }
      F.follow(g, 0.45, F.heroPos, (k, dt, it, o, t) => { K.U(g, 'uDis', K.seg(t, 0.25, 0.45)); });
      K.later(0.26, () => { const h = K.hero(), L = Math.hypot(h.x - st.from.x, h.z - st.from.z), c = { x: (h.x + st.from.x) / 2, z: (h.z + st.from.z) / 2 };
        const ruts = [-0.6, 0.6].map(sd => { const q = K.at(c.x, c.z, a, 0, sd); return K.decal(D.P.crackTex(4), q.x, q.z, { w: 0.3, h: L, rot: a, c: 0x2a2c34, e: 0xc8d0e8, a: 1, ov: 0.7 }); });
        ruts.forEach(d => K.put(d, 1.0, (k, dt, it, o, t) => { const hot = t > 0.15 && t < 0.35 ? 1 : 0.25; d.material.uniforms.uE.value.setHex(K.mix(0x404858, 0xffffff, hot)); K.alpha(d, 1 - K.seg(k, 0.6, 1)); }));
        K.later(0.15, () => { K.line(st.from.x, st.from.z, h.x, h.z, { n: 12, cell: 'spark', color: 0xffffff, color1: 0x8090b0, size: 0.25, life: 0.3, vy: 2 }); K.shake(0.15); });
      });
    },
    hit(e) { const K = D.K, a = D.state('tIron').a || 0; K.spray(e.x, K.eh(e), e.z, { n: 6, a, spread: 1.6, cell: 'spark', stretch: true, color: 0xffffff, color1: 0x90a0c0, speed: 6, size: 0.25, size1: 0.03, life: 0.25, grav: -6 }); },
    puff() { }
  };

  /* ═════════ 隱密之輪:隱士提燈藏進不透光的命運輪影;隱身結束時輪緣亮一次「下一招滿段」,用掉才熄 ═════════ */
  S.tHidden = {
    puff() {
      const K = D.K, G = K.G();
      fortuneWheel(G, { c: 0x100818, e: 0x8070a0, w: 2.4, life: 2.1, y: 1.2, back: 0 });
      hermitVeil(G, 'hidden', 2, { c: 0x302040, end: () => {
        const rim = K.decal(K.ringTex(), G.p.x, G.p.z, { r: 1, c: 0xd09020, e: 0xfff4c0, a: 0.9, ov: 0.3 });
        K.put(rim, 20, (k, dt, it, o, t) => { if (!ArcCombat.tarotBreak && t > 0.2) { it.dead = true; return; } rim.position.set(G.p.x, 0.07, G.p.z); rim.rotation.y = t; K.alpha(rim, 0.5 + 0.3 * Math.sin(t * 4)); });
      } });
    }
  };

  /* ═════════ 愛的誓約:雙人玫瑰戒環打開成扇形誓約波;只有真的被影響的小怪身上有交叉愛心印 ═════════ */
  S.tVow = {
    slash(o) {
      const K = D.K, P = D.P;
      const fan = K.mesh(P.fanGeo(0.5, o.r, -o.wide / 2, o.wide / 2), K.flat(P.fanTex(), { c: 0xff5090, e: 0xfff0e0, a: 0, ov: 0.3 }), { ro: 9 });
      const g = K.group(); g.position.set(o.x, 0.3, o.z); g.rotation.y = o.ang; g.add(fan);
      K.put(g, 0.5, (k) => { fan.scale.setScalar(0.3 + 0.7 * K.ease.out(Math.min(1, k * 2.5))); K.alpha(fan, Math.min(1, k * 8) * (1 - K.seg(k, 0.5, 1))); });
      const rings = K.group(); for (const sd of [-1, 1]) { const r = K.mesh(K.geo('vowRing', () => new (T3().TorusGeometry)(0.3, 0.04, 6, 24)), gold({ c: 0xffb0c8 })); r.position.x = sd * 0.18; rings.add(r); }
      const q = K.at(o.x, o.z, o.ang, 0.8); rings.position.set(q.x, 1.1, q.z);
      K.put(rings, 0.5, (k) => { K.face(rings); rings.children.forEach((r, i) => { r.position.x = (i ? 1 : -1) * (0.18 + k * 0.6); }); K.U(rings, 'uDis', K.seg(k, 0.5, 1)); });
      for (let i = 0; i < K.n(12); i++) { const a = o.ang + (Math.random() - 0.5) * o.wide, d = 1 + Math.random() * (o.r - 1), p = K.at(o.x, o.z, a, d); K.p({ x: p.x, y: 0.5, z: p.z, vx: 0, vy: 1, vz: 0, cell: 'petal', color: 0xff6090, color1: 0xffc0d0, size: 0.3, size1: 0.15, life: 0.6, spin: 4 }); }
    },
    hit(e) { const K = D.K; if (e.boss || (e._vowT || -9) === K.G().time) return; e._vowT = K.G().time; F.icon(e, D.F.iconTex('heart'), { dur: 3, c: 0xff4080, e: 0xffe0f0, w: 0.5, spin: 0 }); }
  };

  /* ═════════ 命運逆轉‧王者之輪(大招):巨大的命運輪倒轉、主角短暫隱去,輪心出重擊波;增幅期間頭上留金獅冠 ═════════ */
  S.tReverse = {
    shock(x, z, r) {
      const K = D.K, G = K.G();
      fortuneWheel(G, { w: 4, dir: -1, life: 1.4, y: 2.2, back: 1.2 });
      F.ring(x, z, r, { c: 0xd09020, e: 0xfff4c0, life: 0.4 }); K.spray(x, 0.6, z, { n: 14, cell: 'card', color: 0xfff0b0, color1: 0xd09030, speed: 6, size: 0.3, size1: 0.2, life: 0.6, grav: -4, spin: 9, blend: 1 }); K.shake(0.3);
      hermitVeil(G, 'reverseHide', 2, { c: 0x403018 });
      const cr = K.mesh(crownGeo(9, 0.26), gold({ c: 0xffc040, glow: 0.5 }), { s: 1.3 });
      F.follow(cr, 6.3, F.heroPos, (k, dt, it, o, t) => { const on = buffOn(G, 'reverse'); if (!on && t > 0.3 && it._e == null) it._e = t; const out = it._e == null ? 0 : K.clamp((t - it._e) / 0.3, 0, 1); if (out >= 1) { it.dead = true; return; } cr.position.y = 1.95; cr.rotation.y = t; K.U(cr, 'uDis', out + (t < 2 ? 0.6 : 0)); });
    },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xfff0c0, size: 1, size1: 0.2, life: 0.12 }); }
  };

  /* ═════════ 審判日的因果報應(大招):天秤雙盤在 0.5 秒裡高低對調蓄勢,砝碼落下觸發審判圈;之後五秒受擊時往來源送回反彈光 ═════════ */
  S.tKarma = {
    cast(G) {
      const K = D.K, sc = scales(); sc.g.scale.setScalar(1.6);
      F.follow(sc.g, 0.9, F.heroPos, (k, dt, it, o, t) => { if (D.X && D.X.M) sc.g.visible = false; sc.g.position.y = 1.4; K.face(sc.g); sc.tip(t < 0.5 ? Math.cos(t / 0.5 * Math.PI) : -1); K.U(sc.g, 'uDis', K.seg(k, 0.6, 1)); });
    },
    shock(x, z, r) {
      const K = D.K, G = K.G();
      const d = K.decal(cardTex('VIII', (c) => { c.beginPath(); c.moveTo(0.1, 0.5); c.lineTo(0.9, 0.5); c.stroke(); c.beginPath(); c.moveTo(0.5, 0.15); c.lineTo(0.5, 0.85); c.stroke(); }), x, z, { r: 0.3, c: 0x402010, e: 0xffd080, a: 1, ov: 0.4 });
      F.ring(x, z, r, { c: 0xff6040, e: 0xfff0d0, life: 0.45 });
      K.p({ x, y: 2.5, z, cell: 'flare', color: 0xffd0a0, size: 2.4, size1: 0.4, life: 0.18 }); K.shake(0.4); K.stop(0.06);
      d.scale.set(r * 0.4, 1, r * 0.6); K.put(d, 0.7, (k) => K.alpha(d, 1 - k));
      let hp = G.p.hp;
      K.put(K.group(), 5.2, (k, dt, it) => { if (!buffOn(G, 'karma') && k > 0.05) { it.dead = true; return; } if (G.p.hp < hp - 0.01) { const e = G.nearest(G.p.x, G.p.z, 8); if (e) F.bolt(G.p.x, 1, G.p.z, e.x, K.eh(e), e.z, { c: 0xff6040, e: 0xfff0d0, w: 0.05, jag: 0.2, life: 0.2 }); } hp = G.p.hp; });
    },
    hit(e) { const K = D.K; if ((e._kmT || -9) !== K.G().time) { e._kmT = K.G().time; F.icon(e, ringsTex(), { dur: 3, c: 0xff6040, e: 0xffffff, w: 0.5 }); } }
  };

  /* ═════════ 靈魂死神:長柄黑鐮變成回旋的投擲武器,去程、回程顏色不同;擊殺時一縷靈魂光絲流回主角(沒有屍體) ═════════ */
  S.tReaper = {
    bullet(b) { const K = D.K, g = K.group(), sc = K.mesh(scytheGeo(), K.solid({ c: 0x4a4860, e: 0xe0d8ff, metal: 0.9, rim: 1.6, glow: 0.2 }), { s: 1.0 }); sc.position.set(0.55, -1.05, 0); sc.rotation.x = -Math.PI / 2; const spin = K.group(); spin.add(sc); g.add(spin); g.userData.spin = spin; b._body = g; b.mesh.add(g); },
    trail(b, dt) { const K = D.K, g = b._body; if (!g) return; g.userData.spin.rotation.y += dt * 22; const back = b.back; if (Math.random() < dt * 30) K.p({ x: b.x, y: 0.8, z: b.z, cell: 'wisp', color: back ? 0x80fff0 : 0xc060ff, color1: back ? 0x208080 : 0x401060, size: 1.1, size1: 0.2, life: 0.3, rot: Math.random() * TAU, alpha: 0.7 }); },
    end(b) { D.K.flash(b.x, 0.9, b.z, 0xc0a0ff, 1, 0.12); },
    hit(e) { const K = D.K, G = K.G(); if (e.hp <= 0) { const x = e.x, z = e.z; F.rope(() => ({ x, y: 1, z }), (t) => ({ x: x + (G.p.x - x) * Math.min(1, t / 0.35), y: 1 + Math.sin(Math.min(1, t / 0.35) * Math.PI) * 0.8, z: z + (G.p.z - z) * Math.min(1, t / 0.35) }), { mat: K.glow({ c: 0x80fff0, e: 0xffffff, a: 0.8, ov: 0.3, core: 1 }), w: 0.04, life: 0.5, wk: (t) => 1 - K.seg(t, 0.3, 0.5) }); }
      else K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xd0c0ff, size: 0.9, size1: 0.2, life: 0.1 }); }
  };

  /* ═════════ 節制天平之塔:雙杯護盾先成形,天平一傾,塔雷沿真實範圍落下;護盾保持細緣,不額外放電 ═════════ */
  S.tBalance = {
    shock(x, z, r) {
      const K = D.K, G = K.G(), sc = scales();
      F.follow(sc.g, 0.7, F.heroPos, (k, dt, it, o, t) => { sc.g.position.y = 1.5; K.face(sc.g); sc.tip(Math.min(1, t * 6)); K.U(sc.g, 'uDis', K.seg(k, 0.6, 1)); });
      const sh = K.mesh(K.geo('shieldS', () => new (T3().SphereGeometry)(0.85, 20, 14)), K.glow({ c: 0x60a0ff, e: 0xe0f0ff, a: 0, ov: 0.25, core: 0.02 }));
      F.follow(sh, 1.2, F.heroPos, (k) => { sh.position.y = 0.8; K.alpha(sh, 0.6 * Math.min(1, k * 6) * (1 - K.seg(k, 0.7, 1))); });
      F.ring(x, z, r, { c: 0x5060ff, e: 0xffffff, life: 0.3 });
    },
    zap(x1, y1, z1, x2, y2, z2) { const K = D.K; F.bolt(x2, 6, z2 - 0.8, x2, 0.2, z2, { w: 0.07, fork: 1, jag: 0.7, life: 0.2 }); K.p({ x: x2, y: 0.4, z: z2, cell: 'flare', color: 0xc0c8ff, size: 1, size1: 0.2, life: 0.1 }); },
    hit() { }
  };

  /* ═════════ 倒懸之鐮:倒懸繩陣先束住周圍的目標,第二拍十字交錯的黑鐮切出;符合斬殺的才落黑羽 ═════════ */
  S.tGallows = {
    shock(x, z, r) { F.ring(x, z, r, { c: 0x6040a0, e: 0xe0d8ff, life: 0.3 }); },
    hit(e, info) {
      const K = D.K, st = D.state('tGallows'), G = K.G(), t = G.time - (st.t0 || G.time);
      if (info && (info.elem === 'true' || e.hp <= 0)) { reap(e.x, K.eh(e), e.z); return; }
      if (t < 0.3 && (e._glT || -9) !== G.time) { e._glT = G.time;
        F.rope(() => ({ x: e.x, y: 3.2, z: e.z }), () => (e.hp > 0 ? { x: e.x, y: K.eh(e) + 0.3, z: e.z } : null), { c: 0xb8a088, e: 0xd8c8ff, glow: 0.3, w: 0.035, life: 0.85, wk: (tt) => (tt < 0.08 ? tt / 0.08 : 1 - K.seg(tt, 0.65, 0.85)) }); }
    },
    slash(o) { scytheSwing(o, 0.45); D.K.shake(0.08); }
  };

  /* ═════════ 巴別塔之大崩壞(大招):巴別塔剪影從上方崩成黑金符石;全場傷害發生時每隻怪腳下爆暗炎;無敵期間主角外有一圈細金框 ═════════ */
  const babelGeo = () => D.K.geo('babel', () => { const T = T3(), K = D.K, parts = []; for (let i = 0; i < 6; i++) { const r = 1.3 - i * 0.18, c = new T.CylinderGeometry(r * 0.85, r, 0.7, 12); c.translate(0, 0.35 + i * 0.7, 0); parts.push(c); } return D.F.jitter(K.merge(parts)); });
  S.tBabel = {
    shock(x, z, r) {
      const K = D.K, G = K.G(), st = D.state('tBabel'); if (st.n++) return;
      const tw = K.mesh(babelGeo(), D.F.stoneMat(0xc080ff, { c: 0x3a3048, rim: 0.8 }), { x, y: 3, z: z - 3, s: 0.8 });
      K.put(tw, 1.2, (k, dt, it, o, t) => { if (D.X && D.X.M) tw.visible = false; tw.position.y = 3 - t * t * 6; K.U(tw, 'uDis', K.seg(k, 0.3, 1)); if (Math.random() < 0.6) K.p({ x: x + (Math.random() - 0.5) * 2, y: 2 + Math.random() * 3, z: z - 3 + (Math.random() - 0.5), vx: (Math.random() - 0.5) * 2, vy: -4, vz: (Math.random() - 0.5) * 2, cell: 'shard', color: 0xd8b060, color1: 0x2a2030, size: 0.35, size1: 0.2, life: 0.7, grav: -10, spin: 8, blend: 1 }); });
      const fr = K.mesh(K.geo('band', () => { const t = new (T3().TorusGeometry)(0.55, 0.03, 5, 32); t.rotateX(Math.PI / 2); return t; }), K.glow({ c: 0xd09020, e: 0xfff4c0, a: 0.9, ov: 0.3, core: 1 }));
      F.follow(fr, 2.2, F.heroPos, (k, dt, it, o, t) => { fr.position.y = 0.5 + Math.sin(t * 4) * 0.4; K.alpha(fr, G.p.invuln > 0 ? 0.8 : 0); if (G.p.invuln <= 0 && t > 0.5) it.dead = true; });
      K.shake(0.45);
    },
    hit(e) { const K = D.K, x = e.x, z = e.z; K.later(Math.random() * 0.15, () => { for (let i = 0; i < 6; i++) K.p({ x: x + (Math.random() - 0.5) * 0.8, y: 0.2, z: z + (Math.random() - 0.5) * 0.8, vx: 0, vy: 2 + Math.random() * 2, vz: 0, cell: 'flame', color: 0xc080ff, color1: 0x200830, size: 0.9, size1: 0.1, life: 0.5 }); K.p({ x, y: 0.5, z, cell: 'glow', color: 0x6020a0, size: 1.4, size1: 1.8, life: 0.3 }); }); }
  };

  /* ═════════ 日月交輝:日輪背後的月輪慢慢掩日;低亮的火霧附著在範圍與怪身上,脈動對齊每次火傷(不全屏橙白) ═════════ */
  S.tEclipse = {
    zone(z) {
      const K = D.K, G = K.G(), g = K.group();
      const sun = K.board(D.P.sunTex(), { c: 0xff6010, e: 0xfff0b0, ov: 0.35, w: 1.8, h: 1.8 }), moon = K.mesh(K.geo('sph16', () => new (T3().SphereGeometry)(1, 20, 14)), K.solid({ c: 0x100818, e: 0xff8040, rim: 1.4 }), { s: 0.5 });
      g.add(sun); g.add(moon);
      const edge = K.decal(K.ringTex(), z.x, z.z, { r: z.r, c: 0xa03010, e: 0xffa060, a: 0, ov: 0.3 });
      z._ep = 0;
      K.put(g, (z.max || 4) + 0.5, (k, dt, it, o, t) => {
        const live = zoneAlive(z); if (!live && it._e == null) it._e = t; const f = it._e == null ? K.clamp(t / 0.3, 0, 1) : 1 - (t - it._e) / 0.4; if (f <= 0) { it.dead = true; edge.visible = false; return; }
        z._ep = Math.max(0, z._ep - dt * 3);
        g.position.set(z.x, 3.2, z.z - 1.5); K.face(sun); sun.rotateZ(t * 0.5);
        const c = K.clamp(t / (z.max || 4), 0, 1); moon.position.set(0.9 - c * 0.9, 0.2 - c * 0.2, 0.1); K.alpha(sun, f * (0.7 + z._ep * 0.3));
        edge.position.set(z.x, 0.07, z.z); K.alpha(edge, f * (0.4 + z._ep * 0.4));
        if (live && Math.random() < dt * 10) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * z.r; K.p({ x: z.x + Math.sin(a) * d, y: 0.3, z: z.z + Math.cos(a) * d, vx: 0, vy: 0.6, vz: 0, cell: 'smoke', color: 0xa04020, size: 0.9, size1: 1.6, life: 0.8, alpha: 0.25, blend: 1 }); }
      });
      K.put(edge, (z.max || 4) + 0.5, () => { });
    },
    tick(z) { z._ep = 1; },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e) * 0.7, e.z, { n: 3, cell: 'flame', color: 0xffc080, color1: 0xa02008, speed: 1.5, size: 0.45, size1: 0.05, life: 0.35 }); }
  };

  /* ═════════ 星光審判:八芒星巨隕落下;隕擊之後,最高血那隻頭上單獨浮出號角審印(兩種傷害來源分得清) ═════════ */
  S.tStarJudge = {
    ringMark(x, z, r, color, dur) { const K = D.K, ring = K.decal(K.ringTex(), x, z, { r, c: 0x4080d0, e: 0xffffff, a: 0.5, ov: 0.3 }); K.put(ring, dur, (k) => K.alpha(ring, 0.3 + 0.6 * k)); fallStar(x, z, dur, 1.6, 0xe0f4ff); },
    shock(x, z, r) { const K = D.K; F.ring(x, z, r, { c: 0x60a8ff, e: 0xffffff, life: 0.4 }); K.spray(x, 0.6, z, { n: 22, cell: 'star', color: 0xffffff, color1: 0x80c0ff, speed: 7, size: 0.35, size1: 0.05, life: 0.6, grav: -6 }); const c = K.decal(D.P.crackTex(8), x, z, { r: r * 0.8, c: 0x102040, e: 0x80c0ff, a: 1, ov: 0.5 }); K.put(c, 1.2, (k) => K.alpha(c, 1 - K.seg(k, 0.5, 1))); K.shake(0.3); K.stop(0.05); },
    hit(e, info) { if (info && info.elem === 'true') judgeHorn(e, { life: 1 }); },
    puff() { }
  };

  /* ═════════ 宇宙超新星大爆炸(大招):世界輪先鎖住時間,星核壓縮成一點;恢復時全場每隻怪短亮一下,子彈清除用碎星表示(不純白遮屏) ═════════ */
  S.tSupernova = {
    cast(G) {
      const K = D.K, h = K.hero();
      F.orbits(G, 'tSupernova');
      worldLock(G, h.x, h.z, 1.5, { r: 6, nums: ['XVII', 'XIX', 'XVIII', 'XXI'] });
      const core = K.mesh(K.geo('sph16', () => new (T3().SphereGeometry)(1, 20, 14)), K.glow({ c: 0xffb040, e: 0xffffff, a: 1, ov: 0.25, core: 0.8 }));
      F.follow(core, 1.6, F.heroPos, (k, dt, it, o, t) => { core.position.y = 2.4; const s = t < 1.3 ? 1.4 - t * 0.9 : 0.2 + (t - 1.3) * 6; core.scale.setScalar(Math.max(0.05, s)); K.alpha(core, t < 1.5 ? 1 : 1 - (t - 1.5) * 10);
        if (t < 1.4 && Math.random() < 0.8) { const a = Math.random() * TAU, d = 2.5; K.p({ x: G.p.x + Math.sin(a) * d, y: 2.4 + (Math.random() - 0.5) * 2, z: G.p.z + Math.cos(a) * d, vx: -Math.sin(a) * d * 3, vy: 0, vz: -Math.cos(a) * d * 3, cell: 'twinkle', color: 0xffffff, color1: 0xffc060, size: 0.3, size1: 0.05, life: 0.32 }); } });
    },
    shock(x, z, r) { const K = D.K; F.ring(x, z, Math.min(r, 9), { c: 0xffa040, e: 0xfff8e0, life: 0.5, ov: 0.25 }); K.spray(x, 2, z, { n: 24, cell: 'star', color: 0xffffff, color1: 0xffc060, speed: 9, size: 0.35, size1: 0.05, life: 0.7, grav: -4 }); K.shake(0.5); K.stop(0.06); K.light(x, z, 0xffd080, 2, 0.4); },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xfff0c0, size: 1.5, size1: 0.3, life: 0.14 }); K.spray(e.x, K.eh(e), e.z, { n: 4, cell: 'star', color: 0xffffff, color1: 0xffc060, speed: 3, size: 0.25, size1: 0.05, life: 0.4 }); }
  };

});
