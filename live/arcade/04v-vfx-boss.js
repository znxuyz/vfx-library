/* ============================================
   地下城 · Boss 典藏級特效(3.72.0,使用者 12/29 大型改版第五階段)
   ────────────────────────────────────────────
   用 04u 典藏層的工具組(ArcDirector.X:粒子、法陣、衝擊環 + 折射、能量柱、地印、發光字、補光、閃光、震動)
   把 Boss 的四個時刻做成多層特效,每一隻有自己的顏色、符文字、粒子形狀和地面質感:
     1. 必殺技蓄力(ArcBossKit.onUlt):腳下兩層反向旋轉的法陣 + 頭上浮起的符文字 + 往身上吸的能量流
        + 地面一圈往上飄的光點 + 一根細能量柱慢慢長高 + 一明一暗的補光(越接近放招越亮)
     2. 必殺技放出(ArcBossKit.onRelease):全畫面閃一下、泛光、震動、兩道衝擊環(帶空氣折射)、
        形狀粒子爆散、往外一圈碎片、地面燒出質感印記、一根粗光柱炸開後散掉;放招期間身上一層能量殼
     3. 破綻(ArcBossKit.onRest):金色弱點準星圈、身上冒灰煙(喘氣)、地面裂紋;被打斷的話先碎一圈
     4. 換階段(包在 bossAI 外面看 e.phase):光柱 + 兩道衝擊環 + 地印,第 100 層更大
   規則:
     · 3.72.1 看過雲端真的截圖後調整:能量柱改細、中間透明(只亮邊)、能量殼和法陣調暗(原本霧影騎士整隻被白光蓋掉、沉鐘守門者被粗光柱蓋住)
     · 特效只在 Boss 身邊(法陣半徑 = 身體 + 1.8 格、地印身體 + 2.6 格),不蓋住地上的預告圈 / 線:
       預告是別的物件、畫在上面;衝擊環 0.6~0.8 秒就散,地印半透明
     · 不靠「更多、更亮、更大、換顏色」:每一隻的符文字、粒子形狀、地面質感都不一樣(見 THEME)
     · 畫質:低 = 粒子 0.3 倍、不放第二層法陣 / 能量柱 / 能量殼;中 0.6 倍;高全部。04u 的物件上限一樣管著
     · 新版特效關掉(備戰「操作」換成原本的,或 04uY 自動退回)時這一支不裝,Boss 照舊用預告圈與看板圖
   ============================================ */
arcVfx2Defer(function () {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on || typeof THREE === 'undefined') return;
  if (typeof ArcBossKit === 'undefined' || typeof ArcGame === 'undefined') return;
  const X = ArcDirector.X, TAU = Math.PI * 2;

  /* 每一隻 Boss 的長相:c 主色、e 亮色、d 地印暗色、ch 符文字、sh 粒子形狀、gr 地面質感(0 焦土 1 冰霜 2 熔金 3 水紋 4 虛空 5 星塵)、
     runes 法陣外圈的字、n 法陣分瓣數、grav 爆散粒子的重力(負的往上飄) */
  const THEME = {
    knight:      { c: 0x3a58c8, e: 0xa8c4ff, d: 0x101828, ch: '月', sh: 'shard',   gr: 1, runes: '殘月霧影千刃霧王',   n: 8,  grav: 4 },
    treant:      { c: 0x3c9a4a, e: 0xd8ffb0, d: 0x0c2010, ch: '木', sh: 'feather', gr: 0, runes: '荊棘種子世界之樹',   n: 6,  grav: 2 },
    warden:      { c: 0x9a40d0, e: 0xffd0ff, d: 0x14061e, ch: '混', sh: 'rune',    gr: 4, runes: '混沌星核裂隙終焉',   n: 7,  grav: 0 },
    whale:       { c: 0x2a8ad8, e: 0xc8f4ff, d: 0x04182a, ch: '潮', sh: 'bubble',  gr: 3, runes: '深海潮嘯鯨歌',       n: 6,  grav: -1 },
    bellwarden:  { c: 0xc8a050, e: 0xfff4c8, d: 0x2a1c08, ch: '鐘', sh: 'ring',    gr: 2, runes: '沉鐘鎮魂一響百年',   n: 12, grav: 3 },
    clockmaster: { c: 0xb88a3a, e: 0xffe8a8, d: 0x201408, ch: '時', sh: 'spark',   gr: 2, runes: 'ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩⅪⅫ', n: 12, grav: 2 },
    mechwarden:  { c: 0xe08a30, e: 0xfff0c0, d: 0x1a1008, ch: '機', sh: 'shard',   gr: 0, runes: '萬機齒輪蒸汽鋼鐵',   n: 10, grav: 6 },
    mushqueen:   { c: 0xe070b0, e: 0xffe0f4, d: 0x24081a, ch: '菇', sh: 'bubble',  gr: 4, runes: '孢子女皇之舞',       n: 6,  grav: -2 },
    sporewarden: { c: 0x40b8a0, e: 0xd0fff0, d: 0x061e18, ch: '孢', sh: 'smoke',   gr: 4, runes: '萬孢歸一菌絲',       n: 8,  grav: -2 },
    drumbeast:   { c: 0xd84a3a, e: 0xffe0a0, d: 0x200806, ch: '鼓', sh: 'spark',   gr: 0, runes: '雷神鼓陣咚咚',       n: 8,  grav: 5 },
    skywarden:   { c: 0x4a90d8, e: 0xb8e0ff, d: 0x18202a, ch: '羽', sh: 'feather', gr: 1, runes: '天穹裂羽長風',       n: 9,  grav: -0.5 },
    owlsage:     { c: 0x5a5ad0, e: 0xe0e0ff, d: 0x0a0a24, ch: '智', sh: 'star',    gr: 5, runes: '星辰預言夜梟',       n: 7,  grav: -0.5 },
    starwarden:  { c: 0x7a50e0, e: 0xf0e0ff, d: 0x08041c, ch: '星', sh: 'star',    gr: 5, runes: '群星墜落銀河',       n: 10, grav: 1 },
    prismdragon: { c: 0xf0a0ff, e: 0xffffff, d: 0x1a0a24, ch: '虹', sh: 'shard',   gr: 5, runes: '曙光審判七彩稜鏡',   n: 7,  grav: 1 },
    chaostrue:   { c: 0xe0b040, e: 0xfff8e0, d: 0x0a0604, ch: '源', sh: 'rune',    gr: 4, runes: '混沌原初群主歸位起源開闢終焉', n: 12, grav: 0 }
  };
  /* 稜鏡龍放招時粒子輪流換七色(只有牠);第 100 層每一階段主色不一樣 */
  const RAINBOW = [0xff5a5a, 0xffa040, 0xffe060, 0x60e080, 0x50b0ff, 0x7a70ff, 0xd070ff];
  const FINAL = [{ c: 0xe0b040, e: 0xfff8e0 }, { c: 0xb04acd, e: 0xffd8ff }, { c: 0xffffff, e: 0xfff0c0 }];
  const th = e => {
    const t = Object.assign({}, THEME[e.type] || THEME.warden);
    if (e.type === 'chaostrue') Object.assign(t, FINAL[Math.max(0, Math.min(2, (e.phase || 1) - 1))]);
    return t;
  };
  const low = () => X.tier() === 'low', high = () => X.tier() === 'high';
  const eh = e => e._fitY || (0.6 + (e.r || 1) * 0.9);        // 身體中心高度(0.99:04x 挑出來修的那幾隻用模型真正的中心)
  const R = e => (e.r || 1.2);
  const alive = e => e && e.hp > 0 && ArcGame.enemies && ArcGame.enemies.indexOf(e) >= 0;
  const follow = e => () => (alive(e) ? { x: e.x, z: e.z } : null);
  const stick = e => (k, t, mesh) => { if (alive(e)) { mesh.position.x = e.x; mesh.position.z = e.z; } };
  const every = (dur, step, fn) => { for (let t = 0; t < dur; t += step) X.later(t, () => fn(t / dur)); };

  /* 身上的能量殼:跟著 Boss,呼吸一樣明暗(放招期間、換階段) */
  function shell(e, T, life, o) {
    o = o || {};
    if (low() && !o.force) return null;
    const m = X.energy({ c: T.c, e: T.e, I: o.I == null ? 0.4 : o.I, rim: 2.0, core: 0.05, flow: 2.5, ns: 2.5, band: 0.35 });
    const g = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), m), r = R(e) * (o.s || 1.35);
    g.scale.set(r, r * 1.15, r); g.renderOrder = 18;
    X.put(g, life, (k, t) => {
      if (!alive(e)) { m.uniforms.uA.value = 0; return; }
      g.position.set(e.x, eh(e), e.z);
      m.uniforms.uA.value = Math.min(1, t / 0.2) * (1 - X.seg(t, life - 0.4, life)) * (0.7 + 0.3 * Math.sin(t * 5));
    });
    return g;
  }

  /* ═════ 1. 必殺技蓄力 ═════ */
  function onUlt(G, e, key, name) {
    const T = th(e), U = ArcBossKit.ULT[e.type] || {}, dur = Math.max(0.6, U.charge || 1.5), r = R(e) + 1.8;
    const big = e.type === 'chaostrue' && key === 'last';
    /* 腳下兩層法陣:外圈慢轉帶這隻的字,內圈反轉;越接近放招越亮 */
    X.circle(e.x, e.z, r * (big ? 1.4 : 1), { c: T.c, e: T.e, life: dur + 0.35, spin: 0.7, n: T.n, rings: 3, runes: T.runes, I: 0.85, pulse: 0.25, open: 0.35, close: 0.3,
      upd: (k, t, mesh, m) => { stick(e)(k, t, mesh); m.uniforms.uI.value = 1.0 + 1.4 * Math.min(1, t / dur); } });
    if (!low()) X.circle(e.x, e.z, r * 0.62, { c: T.c, e: T.e, life: dur + 0.3, spin: -1.6, n: Math.max(3, Math.round(T.n / 2)), rings: 1, I: 0.65, open: 0.4, upd: stick(e) });
    /* 頭上浮起這隻的符文字 */
    X.sigil(T.ch, e.x, eh(e) + R(e) + 0.9, e.z, { c: T.c, e: T.e, life: dur + 0.2, s: big ? 2.2 : 1.5, rise: 0.5, grow: 0.25, follow: follow(e) });
    /* 能量往身上吸(形狀粒子 + 拉長的流光),最後 0.3 秒最密 */
    every(dur, low() ? 0.3 : 0.16, k => {
      if (!alive(e)) return;
      X.gather(e.x, eh(e), e.z, r + 1.6, { n: 6 + Math.round(k * 10), c: T.c, c1: T.e, size: 0.18, size1: 0.04, shape: T.sh, life: 0.45, I: 2 + k * 1.5, stretch: 1.4 });
      if (high() && Math.random() < 0.5) X.gather(e.x, eh(e), e.z, r + 3, { n: 4, c: T.e, size: 0.08, shape: 'spark', life: 0.55, I: 3, stretch: 2.4 });
    });
    /* 地面一圈光點往上飄 */
    X.ringRise(e.x, e.z, r, { n: 26, c: T.c, c1: T.e, up: 2.4, life: 0.9, spreadT: dur * 0.85, size: 0.12, shape: 'spark', I: 2.2 });
    /* 細能量柱慢慢長高(放招前最後一刻最亮) */
    if (!low()) X.pillar(e.x, e.z, 0.16 + R(e) * 0.06, 4.5 + R(e), { c: T.c, e: T.e, life: dur + 0.1, grow: dur * 0.9, I: 0.45, core: 0.1, upd: stick(e) });
    /* 補光:一明一暗,越來越快 */
    every(dur, 0.3, k => { if (alive(e)) X.light(e.x, e.z, T.c, 1 + k * 2.2, 0.22); });
    if (big) { X.later(dur * 0.5, () => X.bloom(0.35)); every(dur, 0.5, () => alive(e) && X.shock(e.x, e.z, r * 1.3, { c: T.c, e: T.e, life: 0.5, I: 0.6, dist: false })); }
  }

  /* ═════ 2. 必殺技放出 ═════ */
  function onRelease(G, e, key, name, dur) {
    if (!alive(e)) return;
    const T = th(e), x = e.x, z = e.z, y = eh(e), big = e.type === 'chaostrue';
    const rb = e.type === 'prismdragon';
    X.flash(T.e, big ? 0.08 : 0.05);
    X.bloom(big ? 0.7 : 0.45);
    X.shake(big ? 0.45 : 0.3);
    X.light(x, z, T.e, big ? 4 : 3, 0.5);
    X.shock(x, z, R(e) + 4, { c: T.c, e: T.e, life: 0.55, I: 1.5 });
    X.later(0.12, () => X.shock(x, z, R(e) + 7, { c: T.e, e: 0xffffff, life: 0.8, I: 0.8, dist: !low() }));
    /* 形狀粒子爆散(稜鏡龍一顆一個顏色) */
    if (rb) RAINBOW.forEach((c, i) => X.burst(x, y, z, { n: 9, c, c1: 0xffffff, speed: 9, shape: T.sh, size: 0.26, size1: 0.05, life: 0.9, drag: 1.6, grav: -(T.grav || 0), a: i / 7 * TAU, spread: 1.2, I: 2.6 }));
    else X.burst(x, y, z, { n: big ? 80 : 56, c: T.c, c1: T.e, speed: 9, shape: T.sh, size: 0.26, size1: 0.05, life: 0.9, drag: 1.6, grav: -(T.grav || 0), I: 2.4 });
    X.ring(x, 0.35, z, { n: 28, c: T.e, c1: T.c, shape: T.sh === 'smoke' ? 'ember' : T.sh, speed: 7.5, life: 0.7, size: 0.3, size1: 0.06, drag: 2, I: 2.2 });
    /* 地面燒出這隻的質感 */
    X.ground(x, z, R(e) + 2.6, T.gr, { c: T.c, e: T.e, d: T.d, life: 2.4, I: 1.4, hold: 0.55 });
    /* 一根光柱往上衝、很快散掉(細的,不蓋住 Boss 本體:3.72.1 截圖看到粗柱把 Boss 整隻蓋掉) */
    if (!low()) X.pillar(x, z, 0.3 + R(e) * 0.1, 7 + (big ? 4 : 0), { c: T.c, e: T.e, life: 0.4, widen: 0.2, I: 0.8, core: 0.08 });
    X.sigil(T.ch, x, y + R(e) + 1.2, z, { c: T.e, e: 0xffffff, life: 0.6, s: big ? 3 : 2.1, rise: 1.2, grow: 0.8 });
    /* 放招期間:身上一層能量殼 + 不時冒出光點 */
    const life = Math.max(1, Math.min(8, dur || 3));
    shell(e, T, life);
    every(life, low() ? 0.6 : 0.3, () => { if (alive(e)) X.ringRise(e.x, e.z, R(e) + 0.3, { n: 6, c: T.c, c1: T.e, up: 2, life: 0.7, size: 0.1, shape: T.sh, I: 2 }); });
    if (big && key === 'last') {
      /* 終焉:四道往外推的光環 + 天上落下的光柱 */
      [0.3, 0.7, 1.1, 1.5].forEach((t, i) => X.later(t, () => X.shock(x, z, 6 + i * 3, { c: T.c, e: T.e, life: 0.9, I: 1.1 - i * 0.15 })));
      if (!low()) for (let i = 0; i < 6; i++) X.later(0.2 + i * 0.15, () => { const a = i / 6 * TAU; X.pillar(x + Math.sin(a) * 5, z + Math.cos(a) * 5, 0.5, 10, { c: T.e, e: 0xffffff, life: 0.5, widen: 0.2, I: 0.9, core: 0.1 }); });
    }
  }

  /* ═════ 3. 破綻 ═════ */
  function onRest(G, e, dur, why) {
    if (!alive(e)) return;
    const T = th(e), GOLD = 0xffe08a;
    if (why === 'broken') {
      /* 打斷:法陣碎掉 —— 一圈碎片往外飛、白閃 */
      X.burst(e.x, eh(e), e.z, { n: 40, c: T.c, c1: 0xffffff, speed: 8, shape: 'shard', size: 0.28, size1: 0.06, life: 0.8, drag: 1.4, grav: -7, I: 2.4 });
      X.shock(e.x, e.z, R(e) + 3, { c: GOLD, e: 0xffffff, life: 0.5, I: 1.3 });
      X.flash(0xffffff, 0.04); X.shake(0.2);
    }
    /* 金色弱點準星:四瓣、慢轉、一閃一閃,告訴你「現在打」 */
    X.circle(e.x, e.z, R(e) + 0.8, { c: GOLD, e: 0xfff0b0, life: dur, spin: -0.5, n: 4, rings: 1, I: 0.8, pulse: 0.6, open: 0.2, close: 0.4, upd: stick(e) });
    X.sigil('破', e.x, eh(e) + R(e) + 0.8, e.z, { c: GOLD, e: 0xffffff, life: Math.min(1.4, dur), s: 1.2, rise: 0.4, follow: follow(e) });
    /* 喘氣:身上冒灰煙、地面裂紋 */
    every(dur, low() ? 0.5 : 0.25, () => { if (alive(e)) X.p({ x: e.x + (Math.random() - 0.5) * R(e), y: eh(e) + R(e) * 0.5, z: e.z + (Math.random() - 0.5) * R(e), vy: 1.2, vx: (Math.random() - 0.5) * 0.4, vz: (Math.random() - 0.5) * 0.4, c: 0x8a8a9a, c1: 0x30303a, size: 0.5, size1: 1.1, life: 1.2, shape: 'smoke', I: 0.5, fadeIn: 0.2 }); });
    X.ground(e.x, e.z, R(e) + 1.4, 0, { c: GOLD, e: 0xffffff, d: 0x1a1408, life: dur + 0.3, I: 0.9, hold: 0.7 });
  }

  /* ═════ 4. 換階段 ═════ */
  function onPhase(G, e) {
    if (!alive(e)) return;
    const T = th(e), big = e.type === 'chaostrue', x = e.x, z = e.z;
    X.flash(T.e, 0.04); X.bloom(big ? 0.3 : 0.35); X.shake(big ? 0.5 : 0.35); X.light(x, z, T.e, 3.5, 0.6);
    if (!low()) X.pillar(x, z, 0.35 + R(e) * 0.12, big ? 14 : 9, { c: T.c, e: T.e, life: 0.8, grow: 0.25, widen: 0.2, I: 0.75, core: 0.08 });
    X.shock(x, z, R(e) + 5, { c: T.c, e: T.e, life: 0.7, I: 1.4 });
    X.later(0.25, () => X.shock(x, z, R(e) + 9, { c: T.e, e: 0xffffff, life: 0.9, I: 0.8 }));
    X.circle(x, z, R(e) + 2.6, { c: T.c, e: T.e, life: 1.6, spin: 1.2, n: T.n, rings: 3, runes: T.runes, I: 1.0, open: 0.25, close: 0.5, upd: stick(e) });
    X.ground(x, z, R(e) + 3.2, T.gr, { c: T.c, e: T.e, d: T.d, life: 3, I: 1.5, hold: 0.6 });
    /* 第 100 層原本 90 顆、亮度 2.5:截圖整片粉白蓋住 Boss → 調成 64 顆、1.8,而且往外飛快一點 */
    X.burst(x, eh(e), z, { n: big ? 64 : 60, c: T.c, c1: T.e, speed: big ? 12 : 10, shape: T.sh, size: 0.28, size1: 0.05, life: 1.1, drag: 1.4, grav: -(T.grav || 0), I: big ? 1.8 : 2.2 });
    X.sigil(T.ch, x, eh(e) + R(e) + 1.2, z, { c: T.c, e: T.e, life: 1.4, s: big ? 3 : 2.2, rise: 0.8, grow: 0.4, follow: follow(e) });
    shell(e, T, 1.6, { I: 0.55, s: 1.5 });
  }

  /* 第 100 層換相性(03b affApply):身上一圈金光,提醒「現在怕的流派變了」 */
  function onAff(G, e) {
    if (!alive(e)) return;
    const T = th(e);
    X.shock(e.x, e.z, R(e) + 2.5, { c: T.c, e: T.e, life: 0.45, I: 0.9, dist: false });
    X.ringRise(e.x, e.z, R(e) + 0.6, { n: 18, c: T.e, c1: T.c, up: 3, life: 0.7, size: 0.12, shape: 'rune', I: 2 });
  }

  /* 都包在 ArcDirector.draw 裡:出錯記進導演層的錯誤表(04uY 累積到 6 個就自動換回原本的特效),遊戲不停 */
  const D = ArcDirector, on = () => D.on && X.on;
  ArcBossKit.onUlt = (G, e, key, name) => { if (on()) D.draw(() => onUlt(G, e, key, name)); };
  ArcBossKit.onRelease = (G, e, key, name, dur) => { if (on()) D.draw(() => onRelease(G, e, key, name, dur)); };
  ArcBossKit.onRest = (G, e, dur, why) => { if (on()) D.draw(() => onRest(G, e, dur, why)); };
  ArcBossKit.onAff = (G, e) => { if (on()) D.draw(() => onAff(G, e)); };

  /* 換階段:包在 bossAI 外面看 e.phase(第一次看到只記下來) */
  const G = ArcGame, ai0 = G.bossAI;
  if (typeof ai0 === 'function' && !ai0._vfxBoss) {
    G.bossAI = function (e, dt) {
      const r = ai0.apply(this, arguments);
      if (e && e.def && e.def.phases > 1) {
        if (e._vfxPh == null) e._vfxPh = e.phase || 1;
        else if (e._vfxPh !== e.phase) { e._vfxPh = e.phase; if (on()) D.draw(() => onPhase(this, e)); }
      }
      return r;
    };
    G.bossAI._vfxBoss = true;
  }
  ArcBossKit.vfx = { THEME, onUlt, onRelease, onRest, onPhase, onAff };
});
