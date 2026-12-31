/* ============================================
   秘儀地城 · 遺物打出來的東西的樣子(3.18.3)
   ────────────────────────────────────────────
   使用者 12/22:「假設遺物說會額外發射子彈,但是這個子彈不明顯,是技能特效的問題」。
   原因:卡牌的子彈、爆炸、地形都有各招的招牌特效(ArcVfxSig、04n 的 lux),
   遺物打出來的(src:'relic')一律走最基本的樣子 —— 子彈只有 0.55 大小的一顆小光點、
   拖尾稀(0.05 秒一顆),遺物的爆炸與地形看起來跟一般攻擊一樣,混在一起就看不到。

   做法:遺物做事的時候引擎記著是哪一件(G._relicNow,03-engine.js 的 emit 與 later),
   子彈帶著 b.relicTier。這支檔案在共用特效外面包一層「遺物樣式」:
     · 子彈:最小 0.85、稀有度色的光暈 + 旋轉的 ✦ + 一條光帶拖尾 + 密的小星點,打中再一圈環
     · 遺物的衝擊波 / 雷擊 / 煙 / 地刺:多一圈稀有度色的環和星點
     · 遺物的地形:邊上一圈慢慢轉的稀有度色環
     · 遺物打到怪(src:'relic'):怪身上冒星點
   全部只改長相,不碰判定(判定半徑照舊 b.r);每 0.1 秒最多加 8 次,不會洗版。
   顏色表 ARC_RELIC_FX_COLOR 在 04e2-vfx-kit.js(銅 / 銀 / 金 / 幻彩)。
   之後特效庫升級時,換掉這一支的樣子就好(入口都在這裡)。
============================================ */
(() => {
  const V = ArcVfx;
  const COL = t => (typeof ARC_RELIC_FX_COLOR !== 'undefined' && ARC_RELIC_FX_COLOR[t]) || 0xffd060;
  const tierOf = R => (R && R.def ? arcRelicTier(R.def, R.lv) : 0);
  const tierNow = () => tierOf(V.G && V.G._relicNow);
  let bT = -9, bN = 0;
  const take = () => {
    const t = V.G ? V.G.time : 0;
    if (t - bT > 0.1 || t < bT) { bT = t; bN = 0; }
    return ++bN <= 8;
  };
  let busy = false;
  /* 3.36.18:遺物子彈依屬性跟哪一張飛彈圖(特效庫的 00GameDevs 款,照飛行方向轉) */
  const RELIC_SHOT = { thunder: 'gd_plasma_bolt', fire: 'gd_plasma_bolt', holy: 'gd_electric_magic_arrow_strike', dark: 'gd_shadow_glaive', wind: 'gd_arcane_missile' };
  const wrap = (k, fn) => {
    const f = V[k];
    if (typeof f !== 'function') return;
    V[k] = function () {
      const r = f.apply(this, arguments);
      if (!busy && this.P) {
        busy = true;
        /* 特效 3.1(04w5~):這件遺物有自己的子彈 / 衝擊 / 地形樣子就交給它,不畫共用的遺物樣式 */
        try { if (!(V.relicOwnFx && V.relicOwnFx(k, [].slice.call(arguments)))) fn.apply(this, [r].concat([].slice.call(arguments))); } catch (e) { /* 特效出錯不影響遊戲 */ }
        busy = false;
      }
      return r;
    };
  };

  /* 共用的「遺物印記」:一圈稀有度色的環 + 幾顆往上的星點 */
  V.relicMark = function (x, z, r, tier, o) {
    o = o || {};
    const c = COL(tier);
    const gm = this.GLAM > 1.5;
    this.decal(x, z, { tex: 'ring', r: Math.max(0.9, r * 1.15), r0: Math.max(0.3, r * 0.3), color: c, life: o.life || 0.45, alpha: 1 });
    if (gm) this.decal(x, z, { tex: 'ring', r: Math.max(1.3, r * 1.6), r0: Math.max(0.5, r * 0.5), color: c, life: 0.6, alpha: 0.6 });
    this.burst(x, 0.5, z, { n: this.N(Math.round((o.n || 6) * (gm ? 1.8 : 1))), cell: 'twinkle', color: 0xffffff, color1: c, size: 0.42, size1: 0.08,
      speed: 2 + r, up: 1.2, life: gm ? 0.65 : 0.45, drag: 2 });
    if ((o.rays || gm) && this.rays) this.rays(x, 0.9, z, { color: c, size: Math.min(4, 1.6 + r), life: 0.3, op: o.rays ? 0.7 : 0.5 });
    if (gm) this.flash(x, 0.9, z, 0xffffff, Math.min(2.6, 1.2 + r * 0.6), 0.1);
  };

  /* ── 子彈 ── */
  wrap('bullet', function (_, b) {
    if (!b || !b.relicTier || !b.mesh) return;
    const c = COL(b.relicTier), s = b.size || 0.85;
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex('glow'), color: c, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 }));
    halo.scale.setScalar(s * (V.GLAM > 1.5 ? 4.2 : 2.8));
    b.mesh.add(halo);
    if (this.G && this.G.glyphTex) {
      const st = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.G.glyphTex('✦'), color: c, transparent: true,
        depthWrite: false, blending: THREE.AdditiveBlending }));
      st.scale.setScalar(s * (V.GLAM > 1.5 ? 2.2 : 1.6));
      b.mesh.add(st);
      b._relicStar = st;
    }
    if (this.ribbon) {
      this.ribbon({ track: () => (b.dead || !b.mesh || !b.mesh.parent ? null : { x: b.x, y: 0.8, z: b.z }),
        color: c, hot: 0xffffff, w: Math.min(0.7, 0.36 + s * 0.16), n: 16, life: V.GLAM > 1.5 ? 0.34 : 0.25 });
    }
    this.flash(b.x, 0.8, b.z, c, s * 2.2, 0.16);
    /* 3.36.18:遺物子彈本體再跟一張特效庫的飛彈圖,照飛行方向轉、染稀有度色(只改長相;一樣受每 0.1 秒 8 次的上限) */
    const G = this.G;
    if (G && this.sheetFx && take()) {
      const id = RELIC_SHOT[b.elem] || 'gd_arcane_missile';
      const rotOf = () => { const a = b.vx != null && (b.vx || b.vz) ? Math.atan2(b.vx, b.vz) : (b.ang || 0); return Math.atan2(-Math.cos(a) * 0.85, Math.sin(a)); };
      this.sheetFx(id, b.x, 0.9, b.z, { size: Math.max(1.6, s * 2.2), loop: true, life: (b.life || 1.5) + 0.1, color: c, rot: rotOf(),
        track: () => (G.bullets.indexOf(b) >= 0 ? { x: b.x, z: b.z, rot: rotOf() } : null) });
    }
  });
  wrap('trail', function (_, b, dt) {
    if (!b || !b.relicTier) return;
    if (b._relicStar) b._relicStar.material.rotation += (dt || 0.016) * 6;
    b._rEm = (b._rEm || 0) - (dt || 0.016);
    if (b._rEm > 0) return;
    b._rEm = 0.035;
    const c = COL(b.relicTier);
    this.emit({ x: b.x + (Math.random() - 0.5) * 0.25, y: 0.8 + (Math.random() - 0.5) * 0.2, z: b.z + (Math.random() - 0.5) * 0.25,
      vx: (Math.random() - 0.5) * 0.8, vy: 0.4 + Math.random() * 0.6, vz: (Math.random() - 0.5) * 0.8,
      cell: 'twinkle', color: 0xffffff, color1: c, size: 0.45, size1: 0.05, life: 0.4 });
  });
  wrap('bulletEnd', function (_, b) {
    if (!b || !b.relicTier || !take()) return;
    this.relicMark(b.x, b.z, 0.8, b.relicTier, { n: 7 });
  });

  /* ── 遺物做事時的衝擊波、雷擊、煙、地刺 ── */
  wrap('shock', function (_, x, z, r) {
    const t = tierNow();
    if (t && take()) {
      this.relicMark(x, z, r || 1.2, t, { rays: true, n: 8 });
      if (this.sheetFx) this.sheetFx('gd_shockwave', x, 0.4, z, { size: Math.min(9, (r || 1.2) * 2.6), life: 0.7, color: COL(t) });   // 3.36.18:特效庫的震波(只改長相)
    }
  });
  wrap('zap', function (_, x1, y1, z1, x2, y2, z2) {
    const t = tierNow();
    if (!t || !take()) return;
    this.flash(x2, 0.9, z2, COL(t), 1.8, 0.2);
    this.relicMark(x2, z2, 0.7, t, { n: 5 });
  });
  wrap('puff', function (_, x, z, color, size) {
    const t = tierNow();
    if (t && take()) this.relicMark(x, z, Math.min(2, (size || 1) * 0.7), t, { n: 5 });
  });
  wrap('spike', function (_, x, z) {
    const t = tierNow();
    if (t && take()) this.relicMark(x, z, 0.7, t, { n: 4 });
  });

  /* ── 遺物的地形:邊上一圈慢慢轉的環,跟一般流派地形分得出來 ── */
  wrap('zoneLook', function (_, z) {
    if (!z || !z.relic || z.mech) return;
    const t = tierNow() || 3, c = COL(t);
    this.later(0, () => {
      if (!z.mesh) return;
      this.decal(z.x, z.z, { tex: 'ring', r: z.r * 1.08, r0: z.r * 1.08, color: c, life: Math.max(0.4, z.life || 1), alpha: 0.75,
        hold: true, spin: 0.9, ease: 'lin', track: () => (z.mesh && z.mesh.parent ? z : null) });
      this.relicMark(z.x, z.z, z.r, t, { n: 6 });
    });
  });

  /* ── 遺物打到怪:怪身上冒星點 ── */
  wrap('hit', function (_, e, info) {
    if (!e || !info || info.src !== 'relic' || !take()) return;
    const t = tierNow() || 3, c = COL(t);
    this.burst(e.x, 0.9, e.z, { n: this.N(5), cell: 'twinkle', color: 0xffffff, color1: c, size: 0.5, size1: 0.08, speed: 2.4, up: 1, life: 0.4 });
    this.flash(e.x, 0.9, e.z, c, 1.6, 0.16);
    /* 華麗度高時(高畫質檔):多一圈稀有度色的環和放射光,遺物打中的跟卡牌打中的分得出來 */
    if (this.GLAM > 1.5) {
      this.decal(e.x, e.z, { tex: 'ring', r: 1.1, r0: 0.3, color: c, life: 0.35, alpha: 0.9 });
      if (this.rays) this.rays(e.x, 0.9, e.z, { color: c, size: 1.8, life: 0.22, op: 0.6 });
    }
  });
})();
