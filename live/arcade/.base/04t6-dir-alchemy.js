/* ============================================
   秘儀地城 · 導演層:煉金術(04t6)
   ────────────────────────────────────────────
   材質語言:玻璃瓶、液態金屬、晶析、坩堝;動作:加熱、溶解、分離、相變、催化。
   黑化 / 白化 / 黃化 / 紅化是不同的物態與過程,不只是換色。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined') return;
  const D = ArcDirector, S = D.S;
  const TAU = Math.PI * 2;

  /* 煉金符號的貼圖(♄ 鉛 / 土星、☉ 金 / 太陽…) */
  const sym = (ch) => D.K.glyphTex(ch, { k: 0.7, ring: true, font: `bold 150px "Segoe UI Symbol","Noto Sans Symbols","DejaVu Sans",serif` });

  /* ═════════ 大業 · 鉛化黃金(大招・標竿) ═════════
     引擎:一拍 全場 20 點、減速 60% 3 秒、往主角拉(shock 灰色,半徑 12);
     1 秒後二拍 金光灑落全場 90 點、打倒的掉 3 枚金幣(shock 金色)。
     演出:一拍 每隻怪被一層沉鉛薄殼裹住、殼上一道牽引線拉向主角,頭上土星(鉛)符號;
     二拍 殼面裂出金箔,金光沿每隻怪的位置往外擴,真的掉落的金幣由遊戲自己生(不畫假的)。 */
  S.alOpus = {
    mark() { },
    cast() { },
    shock(x, z, r, color) {
      const K = D.K, st = D.state('alOpus');
      const gold = color != null && ((color >> 16) & 255) > 200 && ((color >> 8) & 255) > 150;
      if (!gold) { if (!st.lead) { st.lead = 1; S.alOpus.lead(x, z, r); } }
      else if (!st.gold) { st.gold = 1; S.alOpus.gold(x, z, r); }
    },
    lead(x, z, r) {
      const K = D.K, P = D.P, st = D.state('alOpus');
      const G = K.G();
      st.shells = new Map();
      /* 主角頭上:♄ 鉛 */
      const s = K.board(sym('♄'), { w: 1.6, h: 1.6, c: 0x505868, e: 0xe0e8ff, a: 0, ov: 0.6 });
      s.position.set(x, 3, z);
      K.put(s, 1.4, (k, dt, it, obj, t) => { K.face(s); K.alpha(s, Math.min(1, t / 0.15) * (1 - K.seg(k, 0.6, 1))); s.position.y = 3 + t * 0.3; });
      /* 地上一圈沉下去的灰:從主角往外擴到 12 */
      const ring = K.decal(K.ringTex(), x, z, { r: 1, c: 0x202430, e: 0x9aa0b8, a: 0.8, ov: 0.6 });
      K.put(ring, 0.7, (k) => { const R = 0.5 + (r - 0.5) * K.ease.out(k); ring.scale.set(R * 2, 1, R * 2); K.alpha(ring, 0.8 * (1 - k)); });
      G.enemies.filter(e => e.spawn <= 0 && e.hp > 0).forEach((e, i) => {
        const sh = K.mesh(P.shellGeo(), K.solid({ c: 0x4a505c, e: 0xa8b0c8, h: 0xffffff, metal: 0.85, rim: 1.0, ns: 5, dis: 1 }), { ro: 4 });
        const tether = K.mesh(K.geo('tether', () => { const g = new THREE.BoxGeometry(0.05, 0.05, 1); g.translate(0, 0, 0.5); return g; }), K.glow({ c: 0x8a92a8, e: 0xe8ecff, a: 0.8, ov: 0.3, core: 1 }));
        const gg = K.group(); gg.add(sh); gg.add(tether);
        st.shells.set(e, { sh, gg });
        const dl = Math.min(0.3, i * 0.03), sz = Math.max(0.9, (e.r || 0.5) * 2.4);
        K.put(gg, 1.6, (k, dt, it, obj, t) => {
          const alive = e.hp > 0 && G.enemies.indexOf(e) >= 0;
          const ex = e.x, ez = e.z, hh = K.hero();
          sh.position.set(ex, K.eh(e) * 0.9, ez);
          sh.scale.setScalar(sz * (1 + 0.06 * Math.sin(t * 9)));
          /* 殼從腳往上包住(溶解反過來) */
          if (!st.cracked) K.U(sh, 'uDis', Math.max(0, 1 - K.clamp((t - dl) / 0.25, 0, 1)));
          /* 牽引線:怪 → 主角,線越拉越細 */
          const dx = hh.x - ex, dz = hh.z - ez, L = Math.hypot(dx, dz);
          tether.position.set(ex, 0.7, ez); tether.rotation.y = Math.atan2(dx, dz);
          tether.scale.set(1 - 0.6 * K.clamp(t / 0.9, 0, 1), 1, L);
          K.alpha(tether, st.cracked ? 0 : 0.8 * K.clamp((t - dl) / 0.2, 0, 1) * (1 - K.seg(t, 0.6, 1.0)));
          if (!alive && !st.cracked) it.dead = true;
          if (st.cracked && G.time - st.crackT > 0.35) it.dead = true;
        });
      });
      K.shake(0.25);
    },
    gold(x, z, r) {
      const K = D.K, P = D.P, st = D.state('alOpus');
      const G = K.G();
      st.cracked = true; st.crackT = G.time;
      /* ☉ 金 */
      const s = K.board(sym('☉'), { w: 1.8, h: 1.8, c: 0xa06010, e: 0xfff0a0, a: 0, ov: 0.5 });
      s.position.set(x, 3.2, z);
      K.put(s, 1.0, (k, dt, it, obj, t) => { K.face(s); K.alpha(s, Math.min(1, t / 0.1) * (1 - K.seg(k, 0.5, 1))); s.scale.setScalar(1.8 * (1 + k * 0.3)); });
      (st.shells || new Map()).forEach((o, e) => {
        const p = { x: e.x, z: e.z }, y = K.eh(e) * 0.9;
        /* 殼裂開:金邊溶解 + 金箔片往外翻 */
        const m = o.sh.material;
        m.uniforms.uE.value.setHex(0xffd040);
        K.put(K.group(), 0.35, (k) => { m.uniforms.uDis.value = K.ease.out(k); });
        const nLeaf = K.n(7);
        for (let i = 0; i < nLeaf; i++) {
          const leaf = K.mesh(P.leafGeo(), K.solid({ c: 0xd8a020, e: 0xfff0a0, h: 0xffffff, metal: 1, glow: 0.4, side: THREE.DoubleSide }), { x: p.x, y, z: p.z, s: 1.6 + Math.random() });
          const a = Math.random() * TAU, v = 2 + Math.random() * 2.5, vy = 2 + Math.random() * 2;
          K.put(leaf, 0.9, (k, dt, it, obj, t) => {
            leaf.position.set(p.x + Math.sin(a) * v * t, y + vy * t - 4.5 * t * t, p.z + Math.cos(a) * v * t);
            leaf.rotation.x += dt * 9; leaf.rotation.y += dt * 6;
            K.U(leaf, 'uA', 1 - K.seg(k, 0.6, 1));
          });
        }
        /* 金光柱:細,只在每隻怪身上一下 */
        const col = K.mesh(K.geo('cyl6', () => { const g = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true); g.translate(0, 0.5, 0); return g; }), K.glow({ c: 0xffb020, e: 0xfff6c0, a: 1, ov: 0.25, core: 0.3 }), { x: p.x, y: 0, z: p.z });
        K.put(col, 0.55, (k) => { col.scale.set(0.5 * (1 - k * 0.6), 6 * K.ease.out(K.clamp(k / 0.2, 0, 1)), 0.5 * (1 - k * 0.6)); K.alpha(col, 1 - k); });
        K.p({ x: p.x, y, z: p.z, cell: 'glow', color: 0xffc040, size: 2.2, size1: 3, life: 0.2, alpha: 0.7 });
      });
      /* 金光沿地面從主角往外擴 */
      const ring = K.decal(K.ringTex(), x, z, { r: 1, c: 0x805000, e: 0xffe890, a: 0.9, ov: 0.4 });
      K.put(ring, 0.6, (k) => { const R = 0.5 + (r - 0.5) * K.ease.out(k); ring.scale.set(R * 2, 1, R * 2); K.alpha(ring, 0.9 * (1 - k)); });
      K.light(x, z, 0xffc040, 2, 0.4);
      K.shake(0.35);
    },
    hit(e, info) {
      const K = D.K;
      if (info.elem === 'holy') K.spray(e.x, K.eh(e), e.z, { n: 5, cell: 'twinkle', color: 0xffffff, color1: 0xffc040, speed: 3, up: 1.2, size: 0.35, life: 0.4, grav: -2 });
    },
    puff() { }, zap() { }, slash() { }
  };

  /* ═════════════════ 煉金其餘 39 招(0.79.0) ═════════════════ */
  const F = D.F, P = D.P, T3 = () => THREE;
  const zoneAlive = F.zoneAlive, enemyAt = F.enemyAt;
  const throttle = (e, k, gap) => { const t = D.K.G().time; if ((e[k] || -9) > t) return false; e[k] = t + gap; return true; };
  const buffOn = (G, id) => (G.p.buffs || []).some(b => b.id === id && b.t > 0);
  const inView = (x, z, r) => { const G = D.K.G(); return Math.hypot(x - G.p.x, z - G.p.z) < (r || 9); };
  const once = (key) => { const st = D.state(key); return !(st.n++); };
  const sph = () => D.K.geo('lsph', () => new (T3().SphereGeometry)(1, 18, 14));
  const metal = (c, e, o) => D.K.solid(Object.assign({ c, e, h: 0xffffff, metal: 1, rim: 1.3, glow: 0.2, ns: 2 }, o || {}));
  const glass = (c) => D.K.solid({ c: c || 0xa0c8e0, e: 0xffffff, h: 0xffffff, rim: 1.8, glow: 0.1, ov: 0.5, metal: 0.2 });
  const glyphB = (ch, o) => D.K.board(D.K.glyphTex(ch, { ring: true }), { w: o.s || 0.8, h: o.s || 0.8, c: o.c || 0x302010, e: o.e || 0xffffff, ov: 0.35 });
  const glyphAt = (ch, x, y, z, o) => { const K = D.K, b = glyphB(ch, o); b.position.set(x, y, z); K.put(b, o.life || 0.6, (k) => { K.face(b); b.scale.setScalar(K.ease.back(K.seg(k, 0, 0.25))); K.alpha(b, 1 - K.seg(k, 0.6, 1)); }); return b; };
  const castGlyph = (ch, c, e) => { const K = D.K, h = K.hero(); glyphAt(ch, h.x, 2.3, h.z + 0.3, { c, e, s: 0.75 }); };
  const flaskGeo = () => D.K.geo('lflask', () => D.K.lathe([[0, 0], [0.26, 0.02], [0.34, 0.16], [0.32, 0.34], [0.12, 0.48], [0.1, 0.66], [0.13, 0.7]], 18));
  const shatter = (x, y, z, c) => { const K = D.K; K.spray(x, y, z, { n: 10, cell: 'shard', color: 0xe8f8ff, color1: c || 0x80a0c0, speed: 5, size: 0.22, size1: 0.06, life: 0.4, grav: -12, blend: 1, spin: 12 }); };
  const icon = (e, map, dur, o) => F.icon(e, map, Object.assign({ dur, w: 0.38 }, o || {}));
  const gIcon = (ch) => D.K.glyphTex(ch, {});
  const shell = (e, dur, o) => F.shell(e, Object.assign({ dur, s: 1.35, a: 0.8, ov: 0.6 }, o || {}));
  const gainGold = (x, z) => { const K = D.K, G = K.G(), n0 = (G.pickups || []).length; K.later(0.05, () => (G.pickups || []).slice(n0).filter(q => q.kind === 'gold').forEach(p => { K.p({ x: p.x, y: 0.5, z: p.z, cell: 'glow', color: 0xffd040, size: 1.1, size1: 0.3, life: 0.4 }); K.spray(p.x, 0.4, p.z, { n: 4, cell: 'coin', color: 0xffe080, speed: 1.5, up: 2, size: 0.25, size1: 0.1, life: 0.5, grav: -8 }); })); };
  /* 液滴在兩點間拋一道弧(流銀、汞齊) */
  const dropArc = (x1, z1, x2, z2, o) => { const K = D.K, m = K.mesh(sph(), metal(o.c || 0xc8d0e0, o.e || 0xffffff, { rim: 1.8 }), { s: o.s || 0.22 }), L = Math.hypot(x2 - x1, z2 - z1);
    K.put(m, o.life || 0.12, (k) => { const y = 0.8 + Math.sin(k * Math.PI) * Math.min(1.2, L * 0.25); m.position.set(x1 + (x2 - x1) * k, y, z1 + (z2 - z1) * k); const st = 1 + Math.sin(k * Math.PI) * 1.4; m.scale.set(o.s || 0.22, o.s || 0.22, (o.s || 0.22) * st); m.lookAt(x2, 0.8, z2); });
    const ln = K.decal(P.lineTex(), (x1 + x2) / 2, (z1 + z2) / 2, { w: 0.12, h: L, rot: Math.atan2(x2 - x1, z2 - z1), c: o.lc || 0x8090a8, e: 0xffffff, a: 0.8, ov: 0.25, y: 0.8 }); K.put(ln, 0.3, (k) => K.alpha(ln, 0.8 * (1 - k))); };

  /* ═════════ 硫 焚魂硫:玻璃硫瓶在鎖定處破開炸出黃焰,之後兩秒矮矮的殘火 ═════════ */
  S.sulfur = {
    cast() { castGlyph('硫', 0x403000, 0xfff0a0); },
    shock(x, z, r) { if (!once('sulfur')) return; const K = D.K, f = K.mesh(flaskGeo(), glass(0xe0d060), { x, y: 0.6, z, s: 1.2 }); K.put(f, 0.08, () => { }); shatter(x, 0.7, z, 0xd0b030);
      K.p({ x, y: 0.7, z, cell: 'glow', color: 0xffd040, size: r * 1.3, size1: r * 1.8, life: 0.2, alpha: 0.7 }); K.spray(x, 0.4, z, { n: 14, cell: 'flame', color: 0xfff4a0, color1: 0xffa010, speed: 4, up: 1.5, size: 0.7, size1: 0.1, life: 0.45, rot: 0 }); K.spray(x, 0.4, z, { n: 8, cell: 'dot', color: 0xffe060, speed: 5, size: 0.15, size1: 0.04, life: 0.5, grav: -8 }); F.ring(x, z, r, { c: 0xd09010, e: 0xfff0a0, life: 0.3 }); K.shake(0.12); },
    zone(z) { F.fireSea(z, { n: Math.round(5 + z.r * 3), c: 0xffa010, e: 0xfff0a0, pattern: P.crackTex(8), pc: 0x402000, pe: 0xffd040 }); }, tick(z) { F.pulse(z); },
    hit() { }
  };

  /* ═════════ 汞 靈汞:同一坩堝裂出三顆銀汞液滴,各自拖著短重尾追向真的目標;穿透那一下液滴拉長再縮回 ═════════ */
  S.azoth = {
    cast(G) { const K = D.K, cr = K.mesh(K.geo('lcruc', () => K.lathe([[0, 0], [0.3, 0.02], [0.38, 0.3], [0.34, 0.36]], 16)), metal(0x4a4038, 0xffb060), { s: 1 }); K.put(cr, 0.4, (k) => { const q = K.at(G.p.x, G.p.z, G.p.face, 0.6); cr.position.set(q.x, 0.9, q.z); K.U(cr, 'uDis', K.seg(k, 0.5, 1)); }); },
    bullet(b) { const K = D.K, g = K.group(), m = K.mesh(sph(), metal(0xc8d0e0, 0xffffff, { rim: 1.8 }), { s: [0.22, 0.22, 0.4] }); g.add(m); g.userData.m = m; b._body = g; b.mesh.add(g); },
    trail(b, dt) { const K = D.K, g = b._body; if (!g) return; const u = g.userData; u.st = Math.max(0, (u.st || 0) - dt * 6); u.m.scale.set(0.22, 0.22, 0.4 + u.st * 0.8); if (Math.random() < dt * 40) K.p({ x: b.x - b.vx * 0.02, y: 0.8, z: b.z - b.vz * 0.02, cell: 'dot', color: 0xe8f0ff, size: 0.16, size1: 0.03, life: 0.18 }); },
    end(b) { D.K.spray(b.x, 0.8, b.z, { n: 6, cell: 'drop', color: 0xe8f0ff, color1: 0x8090a8, speed: 3, size: 0.15, size1: 0.04, life: 0.35, grav: -10, blend: 1 }); },
    hit(e) { const K = D.K; (K.G().bullets || []).forEach(b => { if (b._dir && b.cx === 'azoth' && b._body && Math.hypot(b.x - e.x, b.z - e.z) < 1.2) b._body.userData.st = 1; }); K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xe8f0ff, size: 0.7, size1: 0.1, life: 0.08 }); }
  };

  /* ═════════ 鹽 結晶鹽:半透明六角鹽晶護殼包住主角,腳下兩格鹽圈有晶析紋;圈裡身上有持續傷害的怪冒細小鹽晶 ═════════ */
  const hexTex = () => D.K.tex('lHex', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 3; const s = W / 6; for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) { const cx = i * s + (j % 2) * s / 2, cy = j * s * 0.87; g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * TAU + Math.PI / 6; g.lineTo(cx + Math.cos(a) * s * 0.45, cy + Math.sin(a) * s * 0.45); } g.stroke(); } g.globalCompositeOperation = 'destination-in'; const gr = g.createRadialGradient(W / 2, W / 2, W * 0.3, W / 2, W / 2, W * 0.5); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); });
  const shieldShell = (G, amt, o) => {
    const K = D.K, sh0 = G.p.shield, m = K.mesh(K.geo(o.geoKey || 'lSaltShell', o.geo || (() => new (T3().IcosahedronGeometry)(1, 1))), K.solid({ c: o.c || 0xb8c8d8, e: 0xe8f4ff, h: 0xffffff, rim: 1.1, ov: o.ov || 0.38, glow: 0, ns: 1 }), { y: 0.9 });
    F.follow(m, o.dur || 8, F.heroPos, (k, dt, it, ob, t) => { const left = K.clamp((G.p.shield - (sh0 - amt)) / amt, 0, 1); if (left <= 0.02 && t > 0.3 && it._e == null) { it._e = t; shatter(G.p.x, 0.9, G.p.z, o.c); } const f = it._e == null ? K.ease.back(K.clamp(t / 0.25, 0, 1)) : 1 - (t - it._e) / 0.25; if (f <= 0) { it.dead = true; return; } m.position.y = 0.9; m.scale.setScalar((o.s || 1) * f); m.rotation.y = t * 0.3; K.alpha(m, (0.12 + 0.22 * left) * f); });
  };
  S.salt = {
    cast(G) { castGlyph('鹽', 0x304050, 0xf0f8ff); shieldShell(G, 14, {}); },
    zone(z) { const K = D.K, d = K.decal(hexTex(), z.x, z.z, { r: z.r, c: 0x506070, e: 0xf8fcff, a: 0, ov: 0.4 });
      K.put(d, (z.max || 3) + 0.4, (k, dt, it, o, t) => { const live = zoneAlive(z); d.position.x = z.x; d.position.z = z.z; d.rotation.y = t * 0.2; K.alpha(d, live ? 0.6 * Math.min(1, t * 4) : Math.max(0, d.material.uniforms.uA.value - dt * 2)); if (!live && d.material.uniforms.uA.value <= 0) it.dead = true; }); },
    tick(z) { const K = D.K; (K.G().enemies || []).forEach(e => { if (e.spawn <= 0 && e.dot && Object.keys(e.dot).length && Math.hypot(e.x - z.x, e.z - z.z) < z.r + (e.r || 0.4)) K.spray(e.x, K.eh(e), e.z, { n: 3, cell: 'shard', color: 0xffffff, color1: 0xc0d0e0, speed: 1, up: 1, size: 0.14, size1: 0.05, life: 0.5, blend: 1 }); }); }
  };

  /* ═════════ ♄ 沉鉛:慢、重的暗灰鉛球;撞牆折返時被壓扁、亮一道弧;每一次真的重擊沉下灰塵 ═════════ */
  S.lead = {
    bullet(b) { const K = D.K, g = K.group(), m = K.mesh(sph(), metal(0x5a5e68, 0xc8d0e0, { rim: 1, glow: 0.05 }), { s: 0.55 }); const gl = glyphB('♄', { s: 0.6, c: 0x303440, e: 0xe0e8ff }); gl.position.y = 0.9; g.add(m); g.add(gl); g.userData = { m, gl }; b._body = g; b.mesh.add(g);
      const ob = b.onBounce; b.onBounce = function (bb) { if (ob) ob.apply(this, arguments); g.userData.sq = 1; D.draw(() => { const K2 = D.K; K2.spray(bb.x, 0.7, bb.z, { n: 8, cell: 'spark', stretch: true, color: 0xffffff, color1: 0x8090a0, speed: 5, size: 0.25, size1: 0.03, life: 0.25 }); F.ring(bb.x, bb.z, 0.9, { c: 0x5a6070, e: 0xe0e8ff, life: 0.2 }); K2.shake(0.08); }); }; },
    trail(b, dt) { const K = D.K, u = b._body && b._body.userData; if (!u) return; K.face(u.gl); u.sq = Math.max(0, (u.sq || 0) - dt * 5); u.m.scale.set(0.55 * (1 + u.sq * 0.4), 0.55 * (1 - u.sq * 0.35), 0.55 * (1 - u.sq * 0.3)); u.m.rotation.x += dt * b.speed; if (Math.random() < dt * 8) K.p({ x: b.x, y: 0.15, z: b.z, cell: 'smoke', color: 0x606470, size: 0.4, size1: 0.8, life: 0.5, alpha: 0.3, blend: 1 }); },
    end(b) { D.K.spray(b.x, 0.3, b.z, { n: 6, cell: 'smoke', color: 0x707480, speed: 1, size: 0.5, size1: 1, life: 0.5, alpha: 0.35, blend: 1 }); },
    hit(e) { const K = D.K; K.p({ x: e.x, y: 0.2, z: e.z, cell: 'smoke', color: 0x606470, size: 0.8, size1: 1.4, life: 0.5, alpha: 0.4, blend: 1 }); if (throttle(e, '_ldI', 1)) icon(e, gIcon('♄'), 3, { c: 0x303440, e: 0xd0d8e8 }); }
  };

  /* ═════════ ♃ 錫盾:薄薄的銀亮錫箔一片片折成盾;下一次引爆加大的催化符只在那個效果還在時掛在頭上 ═════════ */
  const foilShield = (G, amt, o) => {
    const K = D.K, sh0 = G.p.shield, g = K.group(), n = 6, mm = metal(0xc8ccd4, 0xffffff, { rim: 1.6, glow: 0.15 }), ps = [];
    for (let i = 0; i < n; i++) { const p = K.mesh(K.geo('lFoil', () => new (T3().BoxGeometry)(0.6, 0.9, 0.02)), mm); g.add(p); ps.push(p); }
    F.follow(g, o.dur || 8, F.heroPos, (k, dt, it, ob, t) => { const left = K.clamp((G.p.shield - (sh0 - amt)) / amt, 0, 1); if (left <= 0.02 && t > 0.3) { if (it._e == null) { it._e = t; shatter(G.p.x, 0.9, G.p.z, 0xc0c8d0); } it.dead = true; return; } const f = K.ease.out(K.clamp(t / 0.3, 0, 1));
      ps.forEach((p, i) => { const a = i / n * TAU + t * 0.4, r = 0.75; p.position.set(Math.sin(a) * r, 0.9, Math.cos(a) * r); p.rotation.set(0, a, (1 - f) * 1.5); p.scale.set(f, f, 1); p.visible = i < Math.ceil(left * n); }); });
  };
  S.tin = {
    cast(G) { castGlyph('♃', 0x303440, 0xf0f4ff); foilShield(G, 16, {}); const K = D.K, cat = glyphB('♃', { s: 0.42, c: 0x404858, e: 0xfff0c0 }); F.follow(cat, 20.5, F.heroPos, (k, dt, it, o, t) => { cat.position.y = 2.05; K.face(cat); if (!ArcCombat.alcTin && t > 0.3) { it.dead = true; return; } K.alpha(cat, 0.6 + Math.sin(t * 3) * 0.15); }); }
  };

  /* ═════════ ♂ 鐵屑:手裡的鐵片剝成七條真的霰彈方向的鐵磁屑;打中時迸出彎折的金屬屑 ═════════ */
  S.iron = {
    cast(G) { castGlyph('♂', 0x402010, 0xffd0b0); },
    bullet(b) { const K = D.K, m = K.mesh(K.geo('lShard', () => { const g = F.jitter(new (T3().TetrahedronGeometry)(0.18, 0)); g.scale(0.6, 0.6, 2.4); return g; }), metal(0x7a5040, 0xffb080, { rim: 1.2 })); const g = K.group(); g.add(m); b._body = g; b.mesh.add(g); },
    trail(b, dt) { if (Math.random() < dt * 25) D.K.p({ x: b.x, y: 0.8, z: b.z, cell: 'dot', color: 0xc08060, size: 0.1, size1: 0.02, life: 0.2 }); },
    end(b) { D.K.spray(b.x, 0.8, b.z, { n: 3, cell: 'spark', stretch: true, color: 0xffd0a0, color1: 0x804020, speed: 4, size: 0.2, size1: 0.03, life: 0.2 }); },
    hit(e) { D.K.spray(e.x, D.K.eh(e), e.z, { n: 4, cell: 'shard', color: 0xd8b090, color1: 0x6a4030, speed: 3.5, size: 0.16, size1: 0.05, life: 0.35, grav: -10, blend: 1, spin: 14 }); }
  };

  /* ═════════ ♀ 赤銅:紅銅花紋在主角身上化成回復脈絡;最近那隻真的被魅惑的怪頭上有玫瑰銅印,兩秒熄 ═════════ */
  S.copper = {
    zap(x1, y1, z1, x2, y2, z2) { const K = D.K; F.rope(() => ({ x: x1, y: 1, z: z1 }), () => ({ x: x2, y: 1, z: z2 }), { c: 0xc06040, e: 0xffd0b0, glow: 1, w: 0.04, life: 0.4, wk: (t) => 1 - t }); const e = enemyAt(x2, z2, 1); if (e) icon(e, K.tex('lRose', 128, 128, (g, W) => { g.clearRect(0, 0, W, W); g.fillStyle = 'rgba(0,255,0,1)'; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.beginPath(); g.ellipse(W / 2 + Math.cos(a) * W * 0.16, W / 2 + Math.sin(a) * W * 0.16, W * 0.2, W * 0.13, a, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.arc(W / 2, W / 2, W * 0.12, 0, TAU); g.fill(); }), 2, { c: 0x803020, e: 0xffc0a0, w: 0.5 }); },
    puff() { if (!once('copperP')) return; const K = D.K, G = K.G(), v = K.decal(K.tex('lVein', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 3; const br = (x, y, a, l, d) => { if (d > 4) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); br(x2, y2, a - 0.5, l * 0.7, d + 1); br(x2, y2, a + 0.5, l * 0.7, d + 1); }; for (let i = 0; i < 5; i++) br(W / 2, W / 2, i / 5 * TAU, W * 0.14, 0); }), G.p.x, G.p.z, { r: 1.2, c: 0x803020, e: 0xa0ffb0, a: 0.9, ov: 0.4 });
      K.put(v, 0.8, (k) => { v.position.set(G.p.x, 0.07, G.p.z); K.alpha(v, 0.9 * (1 - K.seg(k, 0.5, 1))); }); }
  };

  /* ═════════ ☿ 流銀:高反射的銀珠一跳一跳,尾巴在每一跳拉成液態弧;照四次真的跳點流過去,最後一滴收回 ═════════ */
  S.quick = {
    zap(x1, y1, z1, x2, y2, z2) { dropArc(x1, z1, x2, z2, {}); const st = D.state('quick'); if ((st.z = (st.z || 0) + 1) >= 4) D.K.later(0.12, () => dropArc(x2, z2, D.K.G().p.x, D.K.G().p.z, { s: 0.12, life: 0.3 })); },
    hit(e) { D.K.later(0.1, () => D.K.spray(e.x, D.K.eh(e), e.z, { n: 5, cell: 'drop', color: 0xf0f4ff, color1: 0x8090a8, speed: 3, size: 0.15, size1: 0.04, life: 0.3, grav: -10, blend: 1 })); }
  };

  /* ═════════ ☽ 月銀:透明月銀棱晶凝在鎖定處,像銀鈴一樣裂開;真的被凍住的怪附上冰晶殼,融掉的時間一致 ═════════ */
  S.silver = {
    shock(x, z, r) { if (!once('silver')) return; const K = D.K, pr = K.mesh(K.geo('lPrism', () => { const g = new (T3().OctahedronGeometry)(0.5, 0); g.scale(0.7, 1.6, 0.7); return g; }), K.solid({ c: 0xc0d0f0, e: 0xffffff, h: 0xffffff, rim: 2, ov: 0.55, glow: 0.3, ns: 1 }), { x, y: 1.1, z });
      K.put(pr, 0.4, (k) => { pr.rotation.y = k * 3; pr.scale.setScalar(1 + k * 0.3); K.U(pr, 'uDis', K.seg(k, 0.4, 1)); }); K.later(0.12, () => { shatter(x, 1.1, z, 0xa0b8e0); F.ring(x, z, r, { c: 0x8090c0, e: 0xffffff, life: 0.3 }); K.spray(x, 0.8, z, { n: 10, cell: 'snow', color: 0xffffff, color1: 0xa0c0ff, speed: 3, size: 0.25, size1: 0.05, life: 0.5 }); }); },
    hit(e) { const K = D.K; K.later(0.12, () => { if (e.st && e.st.freeze && e.st.freeze.t > 0 && throttle(e, '_svS', 1.4)) shell(e, e.st.freeze.t, { c: 0xc0d0f0, e: 0xffffff }); }); }
  };

  /* ═════════ ☉ 太陽金:金色的金屬光束,線芯是日輪、兩側有刻度;穿過的怪金箔翻開;只有真的打倒時才出金幣光 ═════════ */
  const goldLance = (b, o) => { const K = D.K, g = K.group(), core = K.mesh(K.geo('lLance', () => { const c = new (T3().CylinderGeometry)(0.08, 0.02, 1, 8); c.rotateX(Math.PI / 2); c.translate(0, 0, -0.5); return c; }), K.glow({ c: o.c || 0xffb020, e: 0xfffbe0, a: 1, ov: 0.3, core: 1 }), { s: [1.4, 1.4, o.len || 2.4] });
    const sun = K.board(P.sunTex(), { w: o.sw || 0.9, h: o.sw || 0.9, c: 0xff8010, e: 0xfff0a0, ov: 0.3 }); g.add(core); g.add(sun); g.userData.sun = sun; b._body = g; b.mesh.add(g); };
  S.gold = {
    bullet(b) { goldLance(b, {}); },
    trail(b, dt) { const K = D.K, u = b._body && b._body.userData; if (u) { K.face(u.sun); u.sun.rotateZ(K.G().time * 4); } if (Math.random() < dt * 30) { const a = Math.atan2(b.vx, b.vz) + Math.PI / 2, s = Math.random() < 0.5 ? -1 : 1; K.p({ x: b.x + Math.sin(a) * s * 0.3, y: 0.8, z: b.z + Math.cos(a) * s * 0.3, cell: 'dot', color: 0xfff0a0, size: 0.12, size1: 0.02, life: 0.3 }); } },
    end() { },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 5, cell: 'card', color: 0xffe080, color1: 0xc08010, speed: 2.5, up: 1, size: 0.25, size1: 0.1, life: 0.5, spin: 10, grav: -4 }); gainGold(e.x, e.z); }
  };

  /* ═════════ 煅 煅燒:紅熱的坩堝環先在腳下燒,第二拍氧化火焰化成灰,灰環再往外擴;兩個真的半徑都看得到 ═════════ */
  S.calcine = {
    shock(x, z, r, c) {
      const K = D.K, st = D.state('calcine'), i = st.n++;
      if (i === 0) { const ring = K.mesh(K.geo('lCrucRing', () => { const t = new (T3().TorusGeometry)(1, 0.08, 6, 40); t.rotateX(Math.PI / 2); return t; }), metal(0x802010, 0xffa040, { glow: 0.9 })); K.put(ring, 0.5, (k) => { const G = K.G(); ring.position.set(G.p.x, 0.1, G.p.z); ring.scale.setScalar(r * K.ease.out(K.clamp(k * 3, 0, 1))); K.U(ring, 'uDis', K.seg(k, 0.6, 1)); }); F.fireSea({ x, z, r: r * 0.9, life: 0.45, max: 0.45 }, { n: 14, c: 0xff4a10, e: 0xffd070 }); K.light(x, z, 0xff6020, 1.6, 0.3); }
      else if (i === 1) { F.ring(x, z, r, { r0: 0.8, c: 0x303030, e: 0xa0a0a0, life: 0.5, a: 0.8 }); for (let j = 0; j < K.n(20); j++) { const a = Math.random() * TAU; K.p({ x, y: 0.3, z, vx: Math.sin(a) * r * 2.5, vy: 1 + Math.random(), vz: Math.cos(a) * r * 2.5, cell: 'smoke', color: 0x504848, size: 0.5, size1: 1, life: 0.6, alpha: 0.5, blend: 1, drag: 2 }); } K.spray(x, 0.3, z, { n: 10, cell: 'dot', color: 0xff8040, speed: 4, size: 0.12, size1: 0.02, life: 0.4 }); }
    },
    hit() { }
  };

  /* ═════════ 溶 溶解:瓶中酸液落地成有液面張力的王水池,邊緣有矮刻線;只有真的受傷時氣泡才破,易傷印掛在怪頭上 ═════════ */
  const pool = (z, o) => { const K = D.K, d = K.decal(K.soft(), z.x, z.z, { r: z.r, c: o.c, e: o.e, a: 0, ov: 0.45 }), rim = K.decal(K.ringTex(), z.x, z.z, { r: z.r, c: o.c, e: o.re || 0xffffff, a: 0, ov: 0.4 });
    K.put(d, (z.max || 3) + 0.5, (k, dt, it, ob, t) => { const live = zoneAlive(z); [d, rim].forEach(m => { m.position.x = z.x; m.position.z = z.z; const s = z.r * 2 * (1 + Math.sin(t * 4) * 0.015); m.scale.set(s, 1, s); }); const a = live ? Math.min(1, t * 4) : Math.max(0, 1 - (t - (it._e = it._e == null ? t : it._e)) / 0.5); K.alpha(d, (o.a || 0.6) * a); K.alpha(rim, 0.6 * a); if (!live && a <= 0) { it.dead = true; rim.visible = false; } });
    K.put(rim, (z.max || 3) + 0.5, () => { }); };
  S.dissolve = {
    cast(G) { const K = D.K, h = K.hero(); const f = K.mesh(flaskGeo(), glass(0x90e060), { s: 1 }); K.put(f, 0.3, (k) => { f.position.set(h.x + Math.sin(G.p.face) * (0.6 + k * 3), 1.2 + Math.sin(k * Math.PI) * 0.8, h.z + Math.cos(G.p.face) * (0.6 + k * 3)); f.rotation.z = k * 6; }); },
    zone(z) { pool(z, { c: 0x2a5010, e: 0xc8ff80, re: 0xe8ffc0 }); },
    hit(e) { const K = D.K; if (throttle(e, '_dsB', 0.45)) K.p({ x: e.x + (Math.random() - 0.5) * 0.4, y: 0.15, z: e.z + (Math.random() - 0.5) * 0.4, cell: 'bubble', color: 0xd8ff90, color1: 0x5a9020, size: 0.3, size1: 0.45, life: 0.35, blend: 1 }); if (throttle(e, '_dsV', 1)) icon(e, F.iconTex('vuln'), 0.8, { c: 0x305010, e: 0xd8ffb0 }); }
  };

  /* ═════════ 腐 腐化:密封黑瓶逸出腐霧凝成彈芯;命中放出煙絲,頭上三層毒印 ═════════ */
  const poison3 = () => D.K.tex('lPoison3', 128, 128, (g, W) => { g.clearRect(0, 0, W, W); g.fillStyle = 'rgba(0,255,0,1)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(W * (0.2 + i * 0.3), W * 0.55, W * 0.13, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,1)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(W * (0.17 + i * 0.3), W * 0.5, W * 0.04, 0, TAU); g.fill(); } });
  S.putrefy = {
    bullet(b) { const K = D.K, g = K.group(), f = K.mesh(flaskGeo(), K.solid({ c: 0x1a1020, e: 0xb090ff, rim: 1.5, glow: 0.2 }), { s: 0.8, y: -0.25 }); const c = K.mesh(sph(), K.glow({ c: 0x6040a0, e: 0xd0b0ff, a: 0.9, ov: 0.3, core: 0.7 }), { s: 0.2, y: 0.15 }); g.add(f); g.add(c); b._body = g; b.mesh.add(g); },
    trail(b, dt) { if (Math.random() < dt * 20) D.K.p({ x: b.x, y: 1, z: b.z, vx: 0, vy: 0.6, vz: 0, cell: 'smoke', color: 0x3a2850, size: 0.4, size1: 0.9, life: 0.5, alpha: 0.45, blend: 1 }); },
    end(b) { const K = D.K; shatter(b.x, 0.8, b.z, 0x302040); for (let i = 0; i < K.n(8); i++) { const a = i / 8 * TAU; K.p({ x: b.x, y: 0.8, z: b.z, vx: Math.sin(a) * 2, vy: 0.8, vz: Math.cos(a) * 2, cell: 'wisp', color: 0x504070, color1: 0x201030, size: 0.6, size1: 0.2, life: 0.6, rot: a, blend: 1, alpha: 0.6 }); } },
    hit(e) { if (throttle(e, '_ptI', 2)) icon(e, poison3(), 3, { c: 0x305010, e: 0xc8ff80, w: 0.5 }); }
  };

  /* ═════════ 離 分離:像離心機的轉環先環住身上層數最多的那隻怪,再往四周甩細滴;推開時有短短的離心線 ═════════ */
  S.separate = {
    shock(x, z, r) { if (!once('separate')) return; const K = D.K, G = K.G(), sum = (e) => Object.values(e.dot || {}).reduce((a, d) => a + (d.n || 0), 0), near = (G.enemies || []).filter(e => e.spawn <= 0 && Math.hypot(e.x - x, e.z - z) < r + (e.r || 0.4)), src = near.slice().sort((a, b) => sum(b) - sum(a))[0];
      const cx = src ? src.x : x, cz = src ? src.z : z;
      [0, 1].forEach(i => { const rg = K.mesh(K.geo('lCent' + i, () => { const t = new (T3().TorusGeometry)(0.7 + i * 0.25, 0.04, 6, 32, Math.PI * 1.5); return t; }), metal(0xa0b0c0, 0xffffff, { glow: 0.5 })); K.put(rg, 0.5, (k) => { rg.position.set(cx, 1, cz); rg.rotation.set(Math.PI / 2 + (i ? 0.3 : -0.3), 0, k * (i ? -20 : 20)); K.alpha(rg, 1 - K.seg(k, 0.6, 1)); }); });
      near.forEach(e => { if (e === src) return; const a = Math.atan2(e.x - cx, e.z - cz); for (let j = 0; j < 3; j++) K.p({ x: cx, y: 1, z: cz, vx: Math.sin(a) * 9, vy: 0, vz: Math.cos(a) * 9, cell: 'drop', color: [0xc8ff80, 0xffa050, 0xa0c0ff][j], size: 0.18, size1: 0.08, life: Math.hypot(e.x - cx, e.z - cz) / 9, blend: 1 }); });
      for (let j = 0; j < K.n(14); j++) { const a = j / 14 * TAU; K.p({ x: x + Math.sin(a) * 0.5, y: 0.5, z: z + Math.cos(a) * 0.5, vx: Math.sin(a) * r * 3 + Math.cos(a) * 3, vy: 0, vz: Math.cos(a) * r * 3 - Math.sin(a) * 3, cell: 'spark', stretch: true, color: 0xe8f4ff, color1: 0x8090a0, size: 0.3, size1: 0.05, life: 0.3 }); } },
    zap() { }, hit() { }
  };

  /* ═════════ 餾 蒸餾:頭上的蒸餾玻璃管往上冒蒸汽、往下滴冷凝水;被打到的怪有潮濕印,治癒是一顆水珠回到身上 ═════════ */
  S.distill = {
    shock(x, z, r) { if (!once('distill')) return; const K = D.K, G = K.G(), tube = K.mesh(K.geo('lTube', () => { const T = T3(), a = new T.CylinderGeometry(0.09, 0.09, 1.2, 10, 1, true); const b2 = new T.SphereGeometry(0.3, 12, 10); b2.translate(0, -0.7, 0); return K.merge([a, b2]); }), glass(0xb0d8f0));
      K.put(tube, 1, (k, dt, it, o, t) => { tube.position.set(G.p.x + 0.5, 2.3, G.p.z - 0.2); tube.rotation.z = -0.4; K.U(tube, 'uDis', K.seg(k, 0.75, 1)); if (Math.random() < dt * 25) K.p({ x: G.p.x + 0.8, y: 2.9, z: G.p.z - 0.2, vx: 0, vy: 1.5, vz: 0, cell: 'smoke', color: 0xf0f8ff, size: 0.3, size1: 0.9, life: 0.5, alpha: 0.4, blend: 1 }); if (t > 0.3 && Math.random() < dt * 8) K.p({ x: G.p.x + 0.3, y: 1.7, z: G.p.z - 0.2, vx: 0, vy: -4, vz: 0, cell: 'drop', color: 0xe0f4ff, size: 0.2, size1: 0.12, life: 0.35, blend: 1 }); });
      for (let j = 0; j < K.n(12); j++) { const a = Math.random() * TAU; K.p({ x, y: 0.4, z, vx: Math.sin(a) * r * 2.5, vy: 1.5, vz: Math.cos(a) * r * 2.5, cell: 'smoke', color: 0xf0f8ff, size: 0.6, size1: 1.4, life: 0.4, alpha: 0.35, blend: 1, drag: 2 }); } },
    puff(x, z) { const K = D.K; K.later(0.4, () => K.p({ x, y: 1.8, z, vx: 0, vy: -5, vz: 0, cell: 'drop', color: 0xe8fff0, color1: 0x80ffb0, size: 0.35, size1: 0.2, life: 0.35, blend: 1 })); },
    hit(e) { if (throttle(e, '_diI', 1)) icon(e, D.K.tex('lDrop', 128, 128, (g, W) => { g.clearRect(0, 0, W, W); g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.moveTo(W / 2, W * 0.1); g.quadraticCurveTo(W * 0.85, W * 0.6, W / 2, W * 0.88); g.quadraticCurveTo(W * 0.15, W * 0.6, W / 2, W * 0.1); g.fill(); }), 4, { c: 0x2060c0, e: 0xd8f0ff, w: 0.3 }); }
  };

  /* ═════════ 昇 昇華:主角散成昇華煙粒、在閃現終點重新凝成人形;起點才爆散符塵 ═════════ */
  S.sublime = {
    shock(x, z, r) { if (!once('sublime')) return; const K = D.K, G = K.G();
      for (let i = 0; i < K.n(16); i++) { const a = Math.random() * TAU; K.p({ x: x + (Math.random() - 0.5) * 0.5, y: 0.3 + Math.random() * 1.4, z: z + (Math.random() - 0.5) * 0.5, vx: Math.sin(a) * 2 + (G.p.x - x) * 3, vy: 0.5, vz: Math.cos(a) * 2 + (G.p.z - z) * 3, cell: 'smoke', color: 0xe0e8f0, size: 0.35, size1: 0.1, life: 0.32, alpha: 0.7, blend: 1 }); }
      K.later(0.05, () => { K.spray(x, 0.6, z, { n: 12, cell: 'talisman', color: 0xf0f0ff, color1: 0x8090c0, speed: 4, size: 0.3, size1: 0.1, life: 0.5, spin: 8 }); F.ring(x, z, r, { c: 0x8090b0, e: 0xffffff, life: 0.3 }); });
      K.later(0.25, () => { for (let i = 0; i < K.n(14); i++) { const a = Math.random() * TAU, d = 1 + Math.random(); K.p({ x: G.p.x + Math.sin(a) * d, y: 0.3 + Math.random() * 1.4, z: G.p.z + Math.cos(a) * d, vx: -Math.sin(a) * d * 4, vy: 0, vz: -Math.cos(a) * d * 4, cell: 'smoke', color: 0xe0e8f0, size: 0.1, size1: 0.35, life: 0.25, alpha: 0.7, blend: 1 }); } }); },
    puff() { }, hit() { }
  };

  /* ═════════ 合 結合:兩種顏色的液滴沿匯聚線流向鎖定處,把真的被吸的小怪聚在一起;合滴那一刻亮一次相交的雙環 ═════════ */
  S.conjoin = {
    shock(x, z, r) { if (!once('conjoin')) return; const K = D.K; [[-1, 0xff7040], [1, 0x60a0ff]].forEach(([s, c]) => { for (let i = 0; i < K.n(8); i++) { const a = s * 1.2 + (Math.random() - 0.5) * 0.6, d = 3.5; K.p({ x: x + Math.cos(a) * d * s, y: 0.6, z: z + Math.sin(a) * d * 0.5, vx: -Math.cos(a) * d * s / 0.2, vy: 0, vz: -Math.sin(a) * d * 0.5 / 0.2, cell: 'drop', color: c, size: 0.3, size1: 0.15, life: 0.2, blend: 1 }); } });
      K.later(0.18, () => { [-0.35, 0.35].forEach((dx, i) => F.ring(x + dx, z, r * 0.7, { r0: 0.2, c: i ? 0x2050a0 : 0xa03010, e: 0xffffff, life: 0.35 })); K.p({ x, y: 0.6, z, cell: 'flare', color: 0xfff0c0, size: 1.6, size1: 0.3, life: 0.15 }); }); },
    hit() { }
  };

  /* ═════════ 酵 發酵:瓶蓋一開,鎖定處的氣泡液照真的時間脹到真的大小;每半秒局部泡破 ═════════ */
  S.ferment = {
    zone(z) { pool(z, { c: 0x5a4a10, e: 0xfff090, re: 0xfff8c0, a: 0.5 }); const K = D.K; K.put(K.group(), (z.max || 3) + 0.2, (k, dt, it) => { if (!zoneAlive(z)) { it.dead = true; return; } for (let q = 0; q < 2; q++) if (Math.random() < dt * (6 + z.r * 4)) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * z.r; K.p({ x: z.x + Math.sin(a) * d, y: 0.1, z: z.z + Math.cos(a) * d, vx: 0, vy: 0.4, vz: 0, cell: 'bubble', color: 0xfff4b0, color1: 0xc0a020, size: 0.15 + z.r * 0.06, size1: 0.3 + z.r * 0.1, life: 0.5, blend: 1 }); } }); },
    tick(z) { const K = D.K; for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * z.r * 0.8; K.p({ x: z.x + Math.sin(a) * d, y: 0.25, z: z.z + Math.cos(a) * d, cell: 'ring', color: 0xfff0a0, size: 0.2, size1: 0.7, life: 0.2, alpha: 0.8 }); } },
    hit() { }
  };

  /* ═════════ 凝 凝結:液體小球落地冷凝成硬晶膠;真的被暈的怪身上附一層凝結晶殼,下一次引爆加成的殼緣比較亮 ═════════ */
  S.coagulate = {
    shock(x, z, r) { if (!once('coagulate')) return; const K = D.K, b = K.mesh(sph(), K.glow({ c: 0xd0a020, e: 0xfff0b0, a: 1, ov: 0.3, core: 0.6 }), { x, z, s: 0.3 }); K.put(b, 0.12, (k) => { b.position.y = 2 * (1 - k) + 0.3; });
      K.later(0.1, () => { const g = K.decal(D.F.runeTex ? K.tex('lGel', 256, 256, (gg, W) => { gg.clearRect(0, 0, W, W); gg.strokeStyle = 'rgba(255,255,255,1)'; gg.lineWidth = 4; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; gg.beginPath(); gg.moveTo(W / 2, W / 2); gg.lineTo(W / 2 + Math.cos(a) * W * 0.45, W / 2 + Math.sin(a) * W * 0.45); gg.stroke(); } gg.beginPath(); gg.arc(W / 2, W / 2, W * 0.45, 0, TAU); gg.stroke(); }) : K.ringTex(), x, z, { r, c: 0x806010, e: 0xfff0b0, a: 0.9, ov: 0.45 }); K.put(g, 0.9, (k) => K.alpha(g, 0.9 * (1 - K.seg(k, 0.4, 1)))); K.spray(x, 0.4, z, { n: 10, cell: 'shard', color: 0xfff0b0, color1: 0xc09020, speed: 3, size: 0.2, life: 0.4, grav: -8, blend: 1 }); }); },
    hit(e) { const K = D.K; K.later(0.02, () => { if (e.st && e.st.stun && e.st.stun.t > 0 && throttle(e, '_cgS', 1.1)) shell(e, e.st.stun.t, { c: 0xd8b040, e: 0xfff4c0, a: 0.75 }); }); }
  };

  /* ═════════ 固 固定:煉金釘與封印方框釘在真的範圍內每隻怪腳下,兩秒;主角身上另外掛幾片金屬護甲 ═════════ */
  const sealTex = () => D.K.tex('lSeal', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = W * 0.035; g.strokeRect(W * 0.15, W * 0.15, W * 0.7, W * 0.7); g.strokeStyle = 'rgba(0,255,0,1)'; g.lineWidth = W * 0.02; g.beginPath(); g.moveTo(W * 0.15, W * 0.15); g.lineTo(W * 0.85, W * 0.85); g.moveTo(W * 0.85, W * 0.15); g.lineTo(W * 0.15, W * 0.85); g.stroke(); });
  const armorPlates = (G, id, dur, o) => { const K = D.K, g = K.group(), mm = metal(o.c || 0x9098a8, o.e || 0xffffff, { glow: 0.2 }); for (let i = 0; i < 4; i++) { const p = K.mesh(K.geo('lPlate', () => new (T3().BoxGeometry)(0.45, 0.35, 0.05)), mm); const a = i / 4 * TAU + 0.4; p.position.set(Math.sin(a) * 0.5, 0.95 + (i % 2) * 0.25, Math.cos(a) * 0.5); p.rotation.y = a; g.add(p); }
    F.follow(g, dur + 0.3, F.heroPos, (k, dt, it, ob, t) => { if (!buffOn(G, id) && t > 0.3) { if (it._e == null) { it._e = t; K.spray(G.p.x, 1, G.p.z, { n: 6, cell: 'shard', color: 0xd0d8e8, speed: 3, size: 0.18, life: 0.35, grav: -10, blend: 1 }); } it.dead = true; return; } g.scale.setScalar(K.ease.back(K.clamp(t / 0.25, 0, 1))); }); };
  S.fixate = {
    ringMark(x, z, r, color, dur) { const K = D.K, G = K.G(); armorPlates(G, 'fixate', 3, {}); (G.enemies || []).filter(e => e.spawn <= 0 && Math.hypot(e.x - x, e.z - z) < r + (e.r || 0.4)).forEach(e => { const s = K.decal(sealTex(), e.x, e.z, { r: (e.r || 0.5) + 0.35, c: 0x6a2010, e: 0xffc0a0, a: 0.9, ov: 0.5 }); F.follow(s, 2, K.trackE(e), (k, dt, it, ob, t, f) => { s.position.y = 0.07; K.alpha(s, 0.9 * f * (1 - K.seg(k, 0.85, 1))); });
        for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.78, nl = K.mesh(K.geo('lNail', () => { const c = new (T3().ConeGeometry)(0.06, 0.6, 6); c.rotateX(Math.PI); c.translate(0, 0.3, 0); return c; }), metal(0x8a6a50, 0xffd0a0)); F.follow(nl, 2, () => { const ok = e.hp > 0 && G.enemies.indexOf(e) >= 0; return ok ? { x: e.x + Math.sin(a) * ((e.r || 0.5) + 0.25), z: e.z + Math.cos(a) * ((e.r || 0.5) + 0.25) } : null; }, (k, dt, it, ob, t, f) => { nl.position.y = Math.max(0, 1.5 * (1 - t / 0.1)); K.alpha(nl, f * (1 - K.seg(k, 0.85, 1))); }); } }); }
  };

  /* ═════════ 殖 增殖:硃砂結晶面的紅丹,命中或到盡頭裂成四顆小紅丹,各自跟著真的追蹤;疊層印一層層加上去 ═════════ */
  const cinnabar = (b, s) => { const K = D.K, m = K.mesh(K.geo('lCinn', () => new (T3().OctahedronGeometry)(0.3, 0)), K.solid({ c: 0xb01810, e: 0xffb0a0, h: 0xffffff, rim: 1.6, glow: 0.4, ns: 1, metal: 0.5 }), { s }); const g = K.group(); g.add(m); g.userData.m = m; b._body = g; b.mesh.add(g); };
  const stackTex = () => D.K.tex('lStack', 128, 128, (g, W) => { g.clearRect(0, 0, W, W); g.fillStyle = 'rgba(0,255,0,1)'; for (let i = 0; i < 3; i++) g.fillRect(W * 0.2, W * (0.62 - i * 0.2), W * 0.6, W * 0.14); g.fillStyle = 'rgba(255,255,255,1)'; g.fillRect(W * 0.45, W * 0.05, W * 0.1, W * 0.25); g.fillRect(W * 0.375, W * 0.125, W * 0.25, W * 0.1); });
  S.multiply = {
    bullet(b) { cinnabar(b, b.cast === 'splitChild' ? 0.6 : 1.1); if (b.cast !== 'splitChild') { const ob = b.onSplit; b.onSplit = function (bb, x, z) { if (ob) ob.apply(this, arguments); D.draw(() => { D.K.spray(x, 0.8, z, { n: 8, cell: 'shard', color: 0xff9080, color1: 0x801010, speed: 4, size: 0.2, life: 0.35, grav: -8, blend: 1 }); D.K.p({ x, y: 0.8, z, cell: 'flare', color: 0xff8070, size: 1.2, size1: 0.2, life: 0.12 }); }); }; } },
    trail(b, dt) { const K = D.K, u = b._body && b._body.userData; if (u) u.m.rotation.y += dt * 8; if (Math.random() < dt * 20) K.p({ x: b.x, y: 0.8, z: b.z, cell: 'dot', color: 0xff8070, size: 0.15, size1: 0.03, life: 0.25 }); },
    end() { },
    hit(e) { if (throttle(e, '_mlI', 0.3)) icon(e, stackTex(), 1.2, { c: 0x801010, e: 0xffc0b0, w: 0.36 }); }
  };

  /* ═════════ 投 投射:紅色酊劑成一支流體銳矛貫穿;落點先裂開,0.35 秒後同一點催化噴出火柱 ═════════ */
  S.project = {
    bullet(b) { const K = D.K, g = K.group(), sp = K.mesh(K.geo('lSpear', () => { const c = new (T3().ConeGeometry)(0.16, 1.6, 10); c.rotateX(Math.PI / 2); return c; }), K.solid({ c: 0xa01010, e: 0xffa080, h: 0xffffff, rim: 1.6, glow: 0.5, ov: 0.85, stripe: 0.6 })); g.add(sp); b._body = g; b.mesh.add(g); },
    trail(b, dt) { if (Math.random() < dt * 30) D.K.p({ x: b.x - b.vx * 0.05, y: 0.8, z: b.z - b.vz * 0.05, cell: 'drop', color: 0xff6050, color1: 0x801010, size: 0.2, size1: 0.06, life: 0.3, grav: -6, blend: 1 }); },
    end() { },
    shock(x, z, r) { const K = D.K, st = D.state('project'), i = st.n++; if (i === 0) { K.spray(x, 0.6, z, { n: 12, cell: 'splash', color: 0xff8070, color1: 0x801010, speed: 4, size: 0.35, size1: 0.1, life: 0.4, grav: -10, blend: 1 }); F.ring(x, z, r, { c: 0x901010, e: 0xffc0a0, life: 0.25 }); }
      else if (i === 1) { for (let j = 0; j < K.n(18); j++) K.p({ x: x + (Math.random() - 0.5) * 0.6, y: 0.3, z: z + (Math.random() - 0.5) * 0.6, vx: (Math.random() - 0.5), vy: 8 + Math.random() * 5, vz: (Math.random() - 0.5), cell: 'flame', color: 0xffe0a0, color1: 0xff2010, size: 1, size1: 0.15, life: 0.45, rot: 0 }); F.ring(x, z, r, { c: 0xff3010, e: 0xfff0b0, life: 0.3 }); K.light(x, z, 0xff4020, 1.8, 0.3); K.shake(0.15); } },
    hit(e) { D.K.p({ x: e.x, y: D.K.eh(e), z: e.z, cell: 'flare', color: 0xff9080, size: 0.9, size1: 0.2, life: 0.1 }); }
  };

  /* ═════════ 鉛錫嬗變 · 灰錫重錘:錫箔先包住身體,鉛灰重錘在鎖定處上方升起、蓄 0.45 秒後砸下;金屬裂紋和減速印同一刻 ═════════ */
  const hammerGeo = () => D.K.geo('lHammer', () => { const T = T3(), h = new T.BoxGeometry(1.4, 0.8, 0.8); h.translate(0, 1.6, 0); const s = new T.CylinderGeometry(0.1, 0.1, 1.6, 8); s.translate(0, 0.8, 0); return D.K.merge([h, s]); });
  S.alPewter = {
    mark() { },
    cast(G) { foilShield(G, 12, {}); const K = D.K, pt = G._pewterPt || K.at(G.p.x, G.p.z, G.p.face, 4), hm = K.mesh(hammerGeo(), metal(0x6a6e78, 0xd0d8e8, { rim: 1.2, glow: 0.1 }), { x: pt.x, z: pt.z - 0.6, s: 1.1 });
      K.put(hm, 0.75, (k, dt, it, o, t) => { const up = K.clamp(t / 0.45, 0, 1); hm.rotation.x = t < 0.45 ? -0.2 - up * 1.0 : -1.2 + K.clamp((t - 0.45) / 0.06, 0, 1) * 2.75; hm.position.y = 0.2; K.U(hm, 'uDis', K.seg(t, 0.6, 0.75)); });
      const ring = K.decal(K.ringTex(), pt.x, pt.z, { r: 2.4, c: 0x404650, e: 0xd8e0f0, a: 0, ov: 0.4 }); K.put(ring, 0.47, (k) => K.alpha(ring, 0.6 * k)); },
    shock(x, z, r) { if (!once('alPewter')) return; const K = D.K, c = K.decal(P.crackTex(10), x, z, { r, c: 0x202430, e: 0xc0c8d8, a: 1, ov: 0.6 }); K.put(c, 1.2, (k) => K.alpha(c, 1 - K.seg(k, 0.4, 1))); K.spray(x, 0.3, z, { n: 14, cell: 'spark', stretch: true, color: 0xffffff, color1: 0x8090a0, speed: 7, size: 0.3, size1: 0.04, life: 0.35, grav: -10 }); K.p({ x, y: 0.3, z, cell: 'smoke', color: 0x707480, size: 2, size1: 3.6, life: 0.6, alpha: 0.4, blend: 1 }); K.shake(0.35); K.stop(0.06); },
    hit(e) { if (throttle(e, '_pwI', 1)) icon(e, gIcon('♄'), 3, { c: 0x303440, e: 0xd0d8e8 }); }
  };

  /* ═════════ 錫鐵嬗變 · 百煉鋼:錫鐵合金在噴口淬成鋼針束,十二發沿真的扇面飛出,尖針拖短短的冷白拖影 ═════════ */
  S.alSteel = {
    bullet(b) { const K = D.K, m = K.mesh(K.geo('lNeedle', () => { const c = new (T3().CylinderGeometry)(0.015, 0.04, 0.9, 6); c.rotateX(Math.PI / 2); return c; }), metal(0xd0d8e8, 0xffffff, { rim: 1.8, glow: 0.3 })); const g = K.group(); g.add(m); b._body = g; b.mesh.add(g); },
    trail(b, dt) { if (Math.random() < dt * 40) D.K.p({ x: b.x - b.vx * 0.02, y: 0.8, z: b.z - b.vz * 0.02, vx: -b.vx * 0.1, vy: 0, vz: -b.vz * 0.1, cell: 'spark', stretch: true, color: 0xf0f8ff, color1: 0x8090b0, size: 0.18, size1: 0.03, life: 0.1 }); },
    end(b) { D.K.p({ x: b.x, y: 0.8, z: b.z, cell: 'flare', color: 0xf0f8ff, size: 0.4, size1: 0.05, life: 0.06 }); },
    shock() { }, hit() { }
  };

  /* ═════════ 鐵銅嬗變 · 青銅巨人:主角覆上鑄造青銅戰甲;兩枚青銅齒輪沿真的反向軌道滾轉,碰到怪才迸齒火碎屑 ═════════ */
  const gearGeo = () => D.K.geo('lGear', () => { const T = T3(), parts = [new T.CylinderGeometry(0.55, 0.55, 0.16, 20)]; for (let i = 0; i < 12; i++) { const b = new T.BoxGeometry(0.18, 0.16, 0.2); b.translate(0, 0, 0.62); b.rotateY(i / 12 * TAU); parts.push(b); } const hole = new T.CylinderGeometry(0.15, 0.15, 0.2, 10); parts.push(hole); return D.K.merge(parts); });
  S.alBronze = {
    cast(G) { armorPlates(G, 'bronze', 5, { c: 0xa06a30, e: 0xffd8a0 }); const K = D.K; F.orbits(G, 'alBronze').forEach((ob, i) => { const gm = K.mesh(gearGeo(), metal(0x9a6430, 0xffd0a0, { glow: 0.2 }), { s: 1.1 }); gm.rotation.x = Math.PI / 2 - 0.4;
      K.put(gm, (ob.life || 5) + 0.3, (k, dt, it, o2, t) => { if (G.orbit.indexOf(ob) < 0) { if (it._e == null) { it._e = t; shatter(ob.x, 0.8, ob.z, 0xd08a50); } it.dead = true; return; } gm.position.set(ob.x, 0.8, ob.z); gm.rotation.z += dt * (i ? 6 : -6); gm.scale.setScalar(1.1 * K.clamp(t / 0.2, 0, 1)); }); }); },
    hit(e) { D.K.spray(e.x, D.K.eh(e), e.z, { n: 6, cell: 'spark', stretch: true, color: 0xffe0a0, color1: 0xc06020, speed: 5, size: 0.25, size1: 0.03, life: 0.3 }); },
    shock() { }
  };

  /* ═════════ 銅汞嬗變 · 汞齊:赤銅液滴混進汞流成鏡面汞齊,照六次真的跳點轉弧;每一跳一點治癒光回到主角 ═════════ */
  S.alAmalgam = {
    zap(x1, y1, z1, x2, y2, z2) { dropArc(x1, z1, x2, z2, { c: 0xc8a090, e: 0xffd8c0, lc: 0x906050 }); },
    puff() { const K = D.K, G = K.G(); K.p({ x: G.p.x, y: 1.6, z: G.p.z, vx: 0, vy: -3, vz: 0, cell: 'dot', color: 0xa0ffb0, size: 0.2, size1: 0.05, life: 0.3 }); },
    hit(e) { D.K.later(0.1, () => D.K.spray(e.x, D.K.eh(e), e.z, { n: 4, cell: 'drop', color: 0xf0e0d8, color1: 0x907060, speed: 3, size: 0.15, size1: 0.04, life: 0.3, grav: -10, blend: 1 })); },
    shock() { }
  };

  /* ═════════ 汞銀嬗變 · 月華:銀汞月牙雙弧往三格外掃開;真的被凍的怪結一層銀霜殼,兩秒後崩碎 ═════════ */
  S.alLunar = {
    shock(x, z, r) { if (!once('alLunar')) return; const K = D.K; [0, Math.PI].forEach((a0, i) => { const m = K.mesh(P.crescentGeo(), metal(0xc0c8e0, 0xffffff, { glow: 0.5, rim: 1.8 }), { s: 1.2 }); m.rotation.x = -Math.PI / 2; K.put(m, 0.4, (k) => { const a = a0 + k * Math.PI * 1.2, d = 0.5 + (r - 0.5) * K.ease.out(k); m.position.set(x + Math.sin(a) * d, 0.8, z + Math.cos(a) * d); m.rotation.z = -a; K.alpha(m, 1 - K.seg(k, 0.6, 1)); }); });
      F.ring(x, z, r, { c: 0x8090c0, e: 0xffffff, life: 0.4 }); K.spray(x, 0.6, z, { n: 14, cell: 'snow', color: 0xffffff, color1: 0xa0c0ff, speed: 4, size: 0.25, size1: 0.05, life: 0.5 }); },
    hit(e) { const K = D.K; K.later(0.02, () => { if (e.st && e.st.freeze && e.st.freeze.t > 0 && throttle(e, '_luS', 1.9)) shell(e, e.st.freeze.t, { c: 0xc0c8e0, e: 0xffffff }); }); }
  };

  /* ═════════ 銀金嬗變 · 琥珀金:琥珀金與冷銀兩道細長旋光各沿相反方向繞完一圈;交會時只有材質亮一下,不多出判定 ═════════ */
  S.alElectrum = {
    lineMark(x, z, a0, len, w, color, dur) {
      const K = D.K, G = K.G(), st = D.state('alElectrum'), i = st.n++, dir = i === 0 ? -1 : 1, gold = i === 0;
      const beam = K.mesh(K.geo('lEBeam', () => { const c = new (T3().CylinderGeometry)(0.12, 0.12, 1, 10, 1, true); c.rotateX(Math.PI / 2); c.translate(0, 0, 0.5); return c; }), K.glow({ c: gold ? 0xffb020 : 0xa0c0ff, e: 0xffffff, a: 1, ov: 0.3, core: 0.8 }));
      const core = K.mesh(K.geo('lEBeamC', () => { const c = new (T3().CylinderGeometry)(0.035, 0.035, 1, 6); c.rotateX(Math.PI / 2); c.translate(0, 0, 0.5); return c; }), K.glow({ c: 0xffffff, e: 0xffffff, a: 1, ov: 0.3, core: 1 }));
      const g = K.group(); g.add(beam); g.add(core);
      K.put(g, dur + 0.3, (k, dt, it, o, t) => { const a = a0 + dir * TAU * Math.min(1, t / dur), f = K.clamp(t / 0.15, 0, 1) * (1 - K.seg(t, dur - 0.1, dur + 0.3)); g.position.set(G.p.x, 0.75, G.p.z); g.rotation.y = a;
        const other = a0 - dir * TAU * Math.min(1, t / dur), cross = Math.abs(Math.sin((a - other) / 2)) < 0.12 ? 1 : 0; beam.scale.set(f * (1 + cross * 0.8), f * (1 + cross * 0.8), len * f); core.scale.set(f, f, len * f);
        if (Math.random() < dt * 20) { const q = K.at(G.p.x, G.p.z, a, len * Math.random()); K.p({ x: q.x, y: 0.75, z: q.z, cell: 'dot', color: gold ? 0xfff0a0 : 0xe0ecff, size: 0.15, size1: 0.03, life: 0.3 }); } });
    },
    zone() { },
    hit(e) { const K = D.K; if (throttle(e, '_elH', 0.3)) K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: Math.random() < 0.5 ? 0xffe090 : 0xd8e8ff, size: 1, size1: 0.2, life: 0.12 }); },
    shock() { }
  };

  /* ═════════ 點石成金:金酊從細玻璃管成一支琥珀矛,沿真的貫穿線一隻隻點亮金化圖記;真的掉幣處出金光 ═════════ */
  S.alMidas = {
    bullet(b) { goldLance(b, { c: 0xd08010, len: 3.2, sw: 1.2 }); },
    trail(b, dt) { S.gold.trail(b, dt); }, end() { },
    hit(e) { const K = D.K; if (!throttle(e, '_mdI', 1)) return; icon(e, K.tex('lCoinI', 128, 128, (g, W) => { g.clearRect(0, 0, W, W); g.fillStyle = 'rgba(0,255,0,1)'; g.beginPath(); g.arc(W / 2, W / 2, W * 0.4, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = W * 0.06; g.beginPath(); g.arc(W / 2, W / 2, W * 0.28, 0, TAU); g.stroke(); }), 1.5, { c: 0xa06010, e: 0xfff0a0, w: 0.45, spin: 1 }); K.spray(e.x, K.eh(e), e.z, { n: 5, cell: 'card', color: 0xffe080, color1: 0xc08010, speed: 2.5, up: 1, size: 0.25, size1: 0.1, life: 0.5, spin: 10, grav: -4 }); gainGold(e.x, e.z); },
    shock() { }
  };

  /* ═════════ 黑化反應 · 腐土:黑化腐土埋成一個裂泥坑等八秒;有怪踩到才湧出低矮毒沼,黑綠蝕印標示易傷 ═════════ */
  S.alNigredo2 = {
    zone(z) {
      const K = D.K;
      if (z.cast === 'trap') { const d = K.decal(P.crackTex(6), z.x, z.z, { r: z.r, c: 0x1a1010, e: 0x8a60c0, a: 0, ov: 0.6 }); K.put(d, (z.max || 8) + 0.3, (k, dt, it, o, t) => { const live = zoneAlive(z); K.alpha(d, live ? 0.6 + Math.sin(t * 2) * 0.1 : Math.max(0, d.material.uniforms.uA.value - dt * 4)); if (!live && d.material.uniforms.uA.value <= 0) it.dead = true; }); return; }
      pool(z, { c: 0x101810, e: 0x60a040, re: 0x90d060, a: 0.65 });
      K.put(K.group(), (z.max || 4) + 0.2, (k, dt, it) => { if (!zoneAlive(z)) { it.dead = true; return; } if (Math.random() < dt * 10) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * z.r; K.p({ x: z.x + Math.sin(a) * d, y: 0.15, z: z.z + Math.cos(a) * d, vx: 0, vy: 0.3, vz: 0, cell: 'smoke', color: 0x304020, size: 0.6, size1: 1.2, life: 0.8, alpha: 0.35, blend: 1 }); } });
    },
    shock(x, z, r) { if (!once('alNigredo2')) return; const K = D.K; K.spray(x, 0.3, z, { n: 14, cell: 'splash', color: 0x504060, color1: 0x101010, speed: 5, size: 0.35, size1: 0.1, life: 0.45, grav: -12, blend: 1, up: 1 }); F.ring(x, z, r, { c: 0x302040, e: 0xa080d0, life: 0.3 }); },
    hit(e) { if (throttle(e, '_ngI', 1)) icon(e, F.iconTex('vuln'), 0.8, { c: 0x203018, e: 0xa0e080 }); }
  };

  /* ═════════ 白化反應 · 淨化:白化聖杯舉起,白羽往外洗開四格;真的被打到的怪細粉散開;回復光流回主角 ═════════ */
  S.alAlbedo2 = {
    shock(x, z, r) { if (!once('alAlbedo2')) return; const K = D.K, G = K.G(), cup = K.mesh(F.cupGeo(), metal(0xe8ecf4, 0xffffff, { glow: 0.4 }), { s: 1.1 }); K.put(cup, 0.7, (k) => { cup.position.set(G.p.x, 1.9 + k * 0.3, G.p.z - 0.2); K.U(cup, 'uDis', K.seg(k, 0.6, 1)); });
      for (let i = 0; i < K.n(20); i++) { const a = i / 20 * TAU; K.p({ x: x + Math.sin(a) * 0.4, y: 0.7, z: z + Math.cos(a) * 0.4, vx: Math.sin(a) * r * 3, vy: 0.3, vz: Math.cos(a) * r * 3, cell: 'feather', color: 0xffffff, color1: 0xd0e0f0, size: 0.45, size1: 0.15, life: 0.4, rot: a, spin: 3, drag: 1.5, blend: 1 }); } F.ring(x, z, r, { c: 0xa0b0c0, e: 0xffffff, life: 0.35 }); },
    puff() { const K = D.K, G = K.G(); F.ring(G.p.x, G.p.z, 0.3, { r0: 1.4, c: 0x30a060, e: 0xe8fff0, life: 0.45, a: 0.6 }); },
    hit(e) { D.K.spray(e.x, D.K.eh(e), e.z, { n: 6, cell: 'dot', color: 0xffffff, speed: 2.5, size: 0.15, size1: 0.03, life: 0.4 }); }
  };

  /* ═════════ 黃化反應 · 黃金比例:黃金比例的螺旋線引向鎖定中心,真的被吸進來的小怪聚攏後,中心金晶一層層裂爆 ═════════ */
  const phiTex = () => D.K.tex('lPhi', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 3; for (let s = 0; s < 3; s++) { g.beginPath(); for (let j = 0; j <= 80; j++) { const k = j / 80, a = s / 3 * TAU + k * 3.4 * Math.PI, r = W * 0.48 * Math.pow(0.618, k * 4); g.lineTo(W / 2 + Math.cos(a) * r, W / 2 + Math.sin(a) * r); } g.stroke(); } });
  S.alCitrin2 = {
    cast(G, ctx) { const K = D.K, a = ctx && ctx.aim != null ? ctx.aim : G.p.face, pt = K.at(G.p.x, G.p.z, a, 4), d = K.decal(phiTex(), pt.x, pt.z, { r: 5, c: 0x6a5010, e: 0xfff0a0, a: 0, ov: 0.4 }); D.state('alCitrin2').pt = pt;
      K.put(d, 0.5, (k, dt, it, o, t) => { d.rotation.y = -t * 6; const s = 10 * (1 - k * 0.6); d.scale.set(s, 1, s); K.alpha(d, 0.8 * Math.min(1, t * 8) * (1 - K.seg(k, 0.5, 1))); }); },
    shock(x, z, r) { if (!once('alCitrin2S')) return; const K = D.K; for (let i = 0; i < 3; i++) K.later(i * 0.06, () => { K.spray(x, 0.8, z, { n: 8, cell: 'shard', color: 0xfff0a0, color1: 0xc09010, speed: 4 + i * 2, size: 0.28, size1: 0.08, life: 0.45, grav: -8, blend: 1 }); F.ring(x, z, r * (0.5 + i * 0.25), { c: 0xa07010, e: 0xfff0b0, life: 0.25 }); }); K.p({ x, y: 0.8, z, cell: 'flare', color: 0xfff0b0, size: 1.8, size1: 0.3, life: 0.15 }); K.shake(0.15); },
    hit() { }
  };

  /* ═════════ 紅化反應 · 硃砂:六顆硃砂晶丹從紅化環飛出,各自追蹤命中;每一顆回一小道紅金光繫回主角 ═════════ */
  S.alRubedo2 = {
    cast(G) { const K = D.K, r = K.decal(K.ringTex(), G.p.x, G.p.z, { r: 1.2, c: 0x801010, e: 0xffc0a0, a: 0.9, ov: 0.4 }); K.put(r, 0.5, (k) => { r.position.set(G.p.x, 0.08, G.p.z); r.rotation.y = k * 4; K.alpha(r, 0.9 * (1 - k)); }); },
    bullet(b) { cinnabar(b, 0.75); }, trail(b, dt) { S.multiply.trail(b, dt); }, end() { },
    puff() { const K = D.K, G = K.G(), b = (G.bullets || []).find(x => x._dir && x.cx === 'alRubedo2'); const sx = b ? b.x : G.p.x + (Math.random() - 0.5) * 3, sz = b ? b.z : G.p.z - 2; F.rope(() => ({ x: sx, y: 0.9, z: sz }), () => ({ x: G.p.x, y: 1, z: G.p.z }), { c: 0xd04020, e: 0xffe0a0, glow: 1, w: 0.03, life: 0.35, wk: (t) => 1 - t }); },
    hit(e) { D.K.p({ x: e.x, y: D.K.eh(e), z: e.z, cell: 'flare', color: 0xff9080, size: 0.8, size1: 0.2, life: 0.1 }); }
  };

  /* ═════════ 賢者之石(大招):外方內圓的賢者之石由黑、白、黃、紅四階材質匯成紅金寶石;第一拍回血加盾,金色新星一圈圈掃過全場 ═════════ */
  const stoneTex = () => D.K.tex('lStone', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = W * 0.02; g.beginPath(); g.arc(W / 2, W / 2, W * 0.46, 0, TAU); g.stroke(); g.strokeRect(W * 0.18, W * 0.18, W * 0.64, W * 0.64); g.beginPath(); g.moveTo(W / 2, W * 0.2); g.lineTo(W * 0.78, W * 0.72); g.lineTo(W * 0.22, W * 0.72); g.closePath(); g.stroke(); g.beginPath(); g.arc(W / 2, W * 0.55, W * 0.14, 0, TAU); g.stroke(); });
  S.alStone = {
    ringMark(x, z, r, color, dur) { const K = D.K, G = K.G(), d = K.decal(stoneTex(), x, z, { r: 2.2, c: 0x6a4010, e: 0xfff0b0, a: 0.9, ov: 0.4 }); K.put(d, 1.2, (k) => { d.position.set(G.p.x, 0.08, G.p.z); d.rotation.y = k * 1.5; K.alpha(d, 0.9 * (1 - K.seg(k, 0.6, 1))); });
      const gem = K.mesh(K.geo('lGem', () => new (T3().OctahedronGeometry)(0.4, 0)), K.solid({ c: 0x101010, e: 0xffffff, h: 0xffffff, rim: 2, glow: 0.4, ns: 1, metal: 0.6 }));
      const cols = [0x202020, 0xe8ecf0, 0xe0b020, 0xc01810]; K.put(gem, 1.4, (k, dt, it, o, t) => { gem.position.set(G.p.x, 2.2, G.p.z); gem.rotation.y = t * 4; const ph = Math.min(3, Math.floor(t / 0.18)); gem.material.uniforms.uC.value.setHex(cols[ph]); gem.scale.setScalar(K.ease.back(K.clamp(t / 0.2, 0, 1)) * (1 + (ph === 3 ? 0.2 : 0))); K.U(gem, 'uDis', K.seg(k, 0.8, 1)); }); },
    puff() { const K = D.K, G = K.G(); jadeShell(G); K.spray(G.p.x, 1, G.p.z, { n: 8, cell: 'dot', color: 0xa0ffb0, speed: 2, up: 1.5, size: 0.2, size1: 0.04, life: 0.5 }); },
    shock(x, z, r) { const K = D.K; if (r < 3.5 && !once('alStoneR')) return; F.ring(x, z, Math.min(r, 12), { r0: Math.max(0.5, r - 4), c: 0xa07010, e: 0xfff0b0, life: 0.35, a: 0.6 }); },
    hit(e) { if (throttle(e, '_stH', 0.5)) D.K.p({ x: e.x, y: D.K.eh(e), z: e.z, cell: 'flare', color: 0xfff0b0, size: 1, size1: 0.2, life: 0.12 }); }
  };
  const jadeShell = (G) => shieldShell(G, 30, { c: 0xe0c070, geoKey: 'lStoneShell', geo: () => new (T3().OctahedronGeometry)(1, 1), ov: 0.32, s: 1.1 });

  /* ═════════ 黑化大成 · 渡鴉之夜(大招):渡鴉剪影掠過遠景,地上的黑化蝕紋一層層長;每秒真的毒傷處閃一個靛綠印;五秒後霧退 ═════════ */
  const ravenTex = () => D.K.tex('lRaven', 256, 128, (g, W, H) => { H = 128; g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(0,255,0,1)'; g.beginPath(); g.moveTo(W * 0.5, H * 0.55); g.quadraticCurveTo(W * 0.3, H * 0.1, W * 0.02, H * 0.35); g.quadraticCurveTo(W * 0.25, H * 0.4, W * 0.42, H * 0.7); g.lineTo(W * 0.58, H * 0.7); g.quadraticCurveTo(W * 0.75, H * 0.4, W * 0.98, H * 0.35); g.quadraticCurveTo(W * 0.7, H * 0.1, W * 0.5, H * 0.55); g.fill(); g.beginPath(); g.ellipse(W / 2, H * 0.6, W * 0.05, H * 0.2, 0, 0, TAU); g.fill(); });
  S.alNigredo3 = {
    zone(z) { const K = D.K, G = K.G(), d = K.decal(P.crackTex(16), G.p.x, G.p.z, { r: 8, c: 0x100818, e: 0x6040a0, a: 0, ov: 0.45 });
      K.put(d, (z.max || 5) + 0.5, (k, dt, it, o, t) => { const live = zoneAlive(z); d.position.set(G.p.x, 0.05, G.p.z); const s = 16 * (0.4 + 0.6 * K.clamp(t / 4, 0, 1)); d.scale.set(s, 1, s); K.alpha(d, live ? 0.3 : Math.max(0, d.material.uniforms.uA.value - dt)); if (!live && d.material.uniforms.uA.value <= 0) it.dead = true; });
      for (let i = 0; i < 3; i++) K.later(i * 1.2, () => { const rv = K.board(ravenTex(), { w: 2.4, h: 1.2, c: 0x100818, e: 0x8060c0, ov: 0.3 }); const y = 3 + i * 0.6; K.put(rv, 2, (k) => { rv.position.set(G.p.x - 7 + 14 * k, y + Math.sin(k * 12) * 0.2, G.p.z - 5 - i); K.face(rv); rv.scale.y = 1.2 * (0.7 + 0.3 * Math.abs(Math.sin(k * 14))); K.alpha(rv, 0.6 * Math.sin(k * Math.PI)); }); }); },
    hit(e) { if (!throttle(e, '_n3H', 0.9)) return; const K = D.K, m = K.decal(K.ringTex(), e.x, e.z, { r: (e.r || 0.5) + 0.3, c: 0x102040, e: 0x60e0a0, a: 0.8, ov: 0.4 }); K.put(m, 0.5, (k) => K.alpha(m, 0.8 * (1 - k))); },
    shock() { }
  };

  /* ═════════ 白化大成 · 白鴿聖光(大招):白鴿翼片化成低亮的白光條,從上面落到每隻真的被打到的怪;被凍住的附霜殼;綠白療癒光回身 ═════════ */
  S.alAlbedo3 = {
    shock(x, z, r) { if (!once('alAlbedo3')) return; F.ring(x, z, Math.min(r, 9), { r0: 1, c: 0x8090a0, e: 0xffffff, life: 0.5, a: 0.4 }); },
    hit(e) { const K = D.K; if (!throttle(e, '_a3H', 1)) return; const col = K.mesh(K.geo('lLightCol', () => { const c = new (T3().CylinderGeometry)(0.3, 0.3, 4, 10, 1, true); c.translate(0, 2, 0); return c; }), K.glow({ c: 0xc0d0e0, e: 0xffffff, a: 0.7, ov: 0.3, core: 0.3 }), { x: e.x, z: e.z });
      K.put(col, 0.45, (k) => { col.scale.set(1 - k * 0.6, 1, 1 - k * 0.6); K.alpha(col, 0.7 * (1 - k)); }); K.spray(e.x, 2.5, e.z, { n: 3, cell: 'feather', color: 0xffffff, color1: 0xd0e0f0, speed: 1, size: 0.4, size1: 0.15, life: 0.6, grav: -3, spin: 4, blend: 1 });
      K.later(0.02, () => { if (e.st && e.st.freeze && e.st.freeze.t > 0) shell(e, e.st.freeze.t, { c: 0xd8e4f0, e: 0xffffff }); }); },
    puff() { const K = D.K, G = K.G(); F.ring(G.p.x, G.p.z, 0.3, { r0: 1.6, c: 0x30a060, e: 0xf0fff8, life: 0.5, a: 0.6 }); }
  };

  /* ═════════ 黃化大成 · 黃金日輪(大招):八枚數得出的光刃繞身,照真的半徑一內一外伸縮;實際推開時出金色弧波 ═════════ */
  S.alCitrin3 = {
    cast(G) { const K = D.K, wheel = K.decal(P.sunTex(), G.p.x, G.p.z, { r: 1, c: 0x804010, e: 0xfff0a0, a: 0.6, ov: 0.3 }); F.follow(wheel, 6.3, F.heroPos, (k, dt, it, o, t) => { wheel.position.y = 0.07; wheel.rotation.y = t; K.alpha(wheel, 0.55 * K.clamp(t / 0.3, 0, 1) * (1 - K.seg(t, 5.8, 6.3))); });
      F.orbits(G, 'alCitrin3').forEach(ob => { const bl = K.mesh(K.geo('lSunBlade', () => { const T = T3(), s = new T.Shape(); s.moveTo(0, -0.35); s.quadraticCurveTo(0.22, 0, 0, 0.45); s.quadraticCurveTo(-0.08, 0, 0, -0.35); const g = new T.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g; }), metal(0xd8a020, 0xfff4c0, { glow: 0.6 }), { s: 1.4 });
        let lx = ob.x, lz = ob.z; K.put(bl, (ob.life || 6) + 0.3, (k, dt, it, o2, t) => { if (G.orbit.indexOf(ob) < 0) { if (it._e == null) { it._e = t; K.p({ x: ob.x, y: 0.8, z: ob.z, cell: 'flare', color: 0xfff0b0, size: 0.6, size1: 0.1, life: 0.1 }); } it.dead = true; return; } bl.position.set(ob.x, 0.8, ob.z); bl.rotation.y = Math.atan2(ob.x - G.p.x, ob.z - G.p.z); bl.scale.setScalar(1.4 * K.clamp(t / 0.2, 0, 1)); lx = ob.x; lz = ob.z; }); }); },
    hit(e) { const K = D.K, G = K.G(); if (!throttle(e, '_c3H', 0.3)) return; const a = Math.atan2(e.x - G.p.x, e.z - G.p.z), m = K.mesh(P.crescentGeo(), K.glow({ c: 0xffb020, e: 0xffffff, a: 0.9, ov: 0.3, core: 0.6 }), { s: 0.7 }); m.rotation.x = -Math.PI / 2; K.put(m, 0.25, (k) => { m.position.set(e.x + Math.sin(a) * k * 0.6, 0.8, e.z + Math.cos(a) * k * 0.6); m.rotation.z = -a + Math.PI; K.alpha(m, 0.9 * (1 - k)); }); gainGold(e.x, e.z); },
    shock() { }
  };

  /* ═════════ 紅化大成 · 不死鳥(大招):紅金不死鳥的翅膀跟著真的七格衝刺張開,尾巴留下真的火路;盡頭羽冠炸開 ═════════ */
  const phoenixTex = () => D.K.tex('lPhoenix', 256, 256, (g, W) => { g.clearRect(0, 0, W, W); g.fillStyle = 'rgba(0,255,0,1)'; [-1, 1].forEach(s => { g.beginPath(); g.moveTo(W / 2, W * 0.45); g.quadraticCurveTo(W / 2 + s * W * 0.25, W * 0.15, W / 2 + s * W * 0.48, W * 0.25); g.quadraticCurveTo(W / 2 + s * W * 0.3, W * 0.4, W / 2 + s * W * 0.4, W * 0.5); g.quadraticCurveTo(W / 2 + s * W * 0.2, W * 0.5, W / 2, W * 0.6); g.fill(); }); g.beginPath(); g.ellipse(W / 2, W * 0.45, W * 0.07, W * 0.16, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = W * 0.03; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(W / 2, W * 0.6); g.quadraticCurveTo(W / 2 + i * W * 0.1, W * 0.8, W / 2 + i * W * 0.2, W * 0.95); g.stroke(); } });
  S.alRubedo3 = {
    cast(G) { const K = D.K, m = K.mesh(K.geo('gzPlaneL', () => { const g = new (T3().PlaneGeometry)(1, 1); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); return g; }), K.flat(phoenixTex(), { c: 0xa02008, e: 0xffe080, a: 1, ov: 0.35 }), { s: 3.4, y: 0.9 });
      F.follow(m, 0.8, F.heroPos, (k, dt, it, o, t) => { const d = G.p.dash; m.rotation.y = d ? d.ang : G.p.face; m.scale.set(3.4 * (0.8 + 0.2 * Math.sin(t * 20)), 1, 3.4); if (Math.random() < dt * 60) K.p({ x: G.p.x + (Math.random() - 0.5) * 1.5, y: 0.8, z: G.p.z + (Math.random() - 0.5) * 1.5, cell: 'flame', color: 0xffe0a0, color1: 0xff3010, size: 0.7, size1: 0.1, life: 0.35, rot: 0 }); if (t > 0.45) K.alpha(m, 1 - (t - 0.45) / 0.35); }); },
    zone(z) { if (!z.phoenixTrail) return; F.fireSea(z, { n: 4, c: 0xff5010, e: 0xffd070 }); }, tick(z) { F.pulse(z); },
    shock(x, z, r) { if (!once('alRubedo3')) return; const K = D.K; for (let i = 0; i < K.n(18); i++) { const a = i / 18 * TAU; K.p({ x, y: 0.8, z, vx: Math.sin(a) * r * 4, vy: 1.5, vz: Math.cos(a) * r * 4, cell: 'feather', color: 0xffe0a0, color1: 0xff3010, size: 0.55, size1: 0.1, life: 0.45, rot: a, drag: 2 }); } F.ring(x, z, r, { c: 0xff4010, e: 0xfff0b0, life: 0.35 }); K.p({ x, y: 0.8, z, cell: 'glow', color: 0xff6020, size: r * 1.3, size1: r * 2, life: 0.2, alpha: 0.65 }); K.shake(0.3); },
    hit(e) { if (throttle(e, '_r3H', 0.4)) D.K.spray(e.x, D.K.eh(e), e.z, { n: 4, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, speed: 3, size: 0.4, size1: 0.05, life: 0.3 }); }
  };

  /* ═════════ 化學婚禮 · 雌雄同體(大招):日王金冠與月后銀冠化成兩個光靈,沿真的 8 字軌道交錯;輪流朝真的目標射出日炎、月霜 ═════════ */
  S.alWedding = {
    cast(G) { const K = D.K; F.orbits(G, 'alWedding').forEach((ob, i) => { const sun = ob.color === 0xffb040, g = K.group(), core = K.mesh(sph(), K.glow({ c: sun ? 0xffa020 : 0x8090c0, e: 0xffffff, a: 1, ov: 0.3, core: 0.9 }), { s: 0.3 }); const crown = K.mesh(K.geo('lCrown', () => { const T = T3(), parts = [new T.CylinderGeometry(0.28, 0.28, 0.1, 16, 1, true)]; for (let j = 0; j < 5; j++) { const c = new T.ConeGeometry(0.05, 0.2, 4); c.translate(0, 0.15, 0.28); c.rotateY(j / 5 * TAU); parts.push(c); } return K.merge(parts); }), metal(sun ? 0xd8a020 : 0xc0c8e0, 0xffffff, { glow: 0.5 }), { y: 0.42 });
        const halo = K.board(sun ? P.sunTex() : K.ringTex(), { w: 1.4, h: 1.4, c: sun ? 0xff8010 : 0x6070a0, e: 0xffffff, ov: 0.3 }); g.add(halo); g.add(core); g.add(crown);
        K.put(g, (ob.life || 6) + 0.3, (k, dt, it, o2, t) => { if (G.orbit.indexOf(ob) < 0) { if (it._e == null) it._e = t; const f = 1 - (t - it._e) / 0.3; if (f <= 0) { it.dead = true; return; } g.scale.setScalar(f); return; } g.position.set(ob.x, 1, ob.z); K.face(halo); halo.rotateZ(t * (sun ? 1 : -1)); crown.rotation.y = t; g.scale.setScalar(K.clamp(t / 0.25, 0, 1)); if (Math.random() < dt * 20) K.p({ x: ob.x, y: 1, z: ob.z, cell: sun ? 'flame' : 'snow', color: sun ? 0xffe0a0 : 0xe8f0ff, color1: sun ? 0xff5010 : 0x8090c0, size: 0.35, size1: 0.05, life: 0.35 }); }); }); },
    bullet(b) { const K = D.K, sun = b.elem === 'fire', g = K.group(); g.add(K.mesh(sph(), K.glow({ c: sun ? 0xff8020 : 0x90b0ff, e: 0xffffff, a: 1, ov: 0.3, core: 1 }), { s: 0.22 })); if (!sun) { const m = K.mesh(P.crescentGeo(), metal(0xc0c8e0, 0xffffff, { glow: 0.5 }), { s: 0.6 }); m.rotation.x = -Math.PI / 2; g.add(m); g.userData.m = m; } b._body = g; b.mesh.add(g); },
    trail(b, dt) { const K = D.K, sun = b.elem === 'fire'; if (b._body && b._body.userData.m) b._body.userData.m.rotation.z += dt * 12; if (Math.random() < dt * 30) K.p({ x: b.x, y: 0.8, z: b.z, cell: sun ? 'flame' : 'snow', color: sun ? 0xffe0a0 : 0xe8f0ff, color1: sun ? 0xff4010 : 0x8090c0, size: 0.4, size1: 0.05, life: 0.25 }); },
    end(b) { D.K.p({ x: b.x, y: 0.8, z: b.z, cell: 'flare', color: b.elem === 'fire' ? 0xffc070 : 0xd8e4ff, size: 0.9, size1: 0.1, life: 0.12 }); },
    puff() { const K = D.K, G = K.G(); F.ring(G.p.x, G.p.z, 0.3, { r0: 1.4, c: 0x30a060, e: 0xf0fff8, life: 0.45, a: 0.6 }); },
    zone() { }, shock() { }, hit() { }
  };

});
