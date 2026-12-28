/* ============================================
   秘儀地城 · 導演層:煉金術(04t6)
   ────────────────────────────────────────────
   材質語言:玻璃瓶、液態金屬、晶析、坩堝;動作:加熱、溶解、分離、相變、催化。
   黑化 / 白化 / 黃化 / 紅化是不同的物態與過程,不只是換色。
============================================ */
(() => {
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
})();
