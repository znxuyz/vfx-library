/* ============================================
   地下城 · 特效 3.0:普通敵人與精英(特效庫 0.90)
   ────────────────────────────────────────────
   使用者 12/30:「每個敵人都必須具有自己的視覺語言 …… 必須依照現有敵人的實際設定製作,不可任意套用」。
   每一種怪一套自己的材質與動態(SPEC):出場怎麼冒出來、攻擊前怎麼蓄力、打出去帶什麼、被打到噴什麼、倒下怎麼消散。
     霧魂 霧氣聚形、靈光散去 │ 骨弓手 骨屑、羽箭尾、碎骨 │ 岩甲蟲 岩層裂開、碎石、衝撞揚塵
     咒術師 六角咒印繞身、咒文散落 │ 爆裂菇 菇傘鼓脹、孢子蕈狀雲 │ 霜翼蝠 冰晶、霜霧、碎冰
     熔岩蛞蝓 岩漿泡、冷卻結殼 │ 影刺客 影子殘像、影縫 │ 泡泡水母 氣泡折射、觸手光帶
     螺殼鐵蟹 螺殼碎片、水花 │ 發條兵 齒輪、彈簧、蒸汽 │ 齒輪砲蛛 齒輪、火花、排熱
     孢子蟾蜍 落地衝擊、孢子霧 │ 紫藤食人花 根鬚破土、花瓣 │ 雷雲寶寶 雲團、電弧、雨絲
     疾風隼 風痕、落羽 │ 飛書怪 書頁翻飛 │ 墨水羽筆偶 墨滴、墨跡 │ 稜鏡精靈 七彩折射碎晶 │ 光影雙子 光與影兩半
   精英:出場金冠法陣、身上一圈精英光環、12 種詞綴各自的演出(硬殼、疾風、分裂、護盾、反射、吸血、召喚、狂暴、治療光環、爆炸遺言、元素護體、閃現),
   以及所有精英共用的「蓄力砸地」。
   規則:
     · 只加長相,不碰判定;預告圈、預告線還是原本那一套(04s),這裡的東西都比預告暗、不蓋住預告。
     · 一隻怪的特效跟在那隻怪身上;同一隻、同一種演出有冷卻,同一畫面的數量照畫質有上限(K.budget)。
     · 畫質:低 = 粒子 0.3 倍、不放實體碎片;中 0.6 倍;高全部。04u 的物件上限一樣管著。
   每一項都用 ArcFx3.def 登記(id 跟特效庫的項目一樣),特效庫試招台與覆蓋率檢查看得到。
============================================ */
arcVfx2Defer(function () {
  if (typeof ArcFx3 === 'undefined' || !ArcFx3.on) return;
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on || typeof THREE === 'undefined' || typeof ArcGame === 'undefined') return;
  const G = ArcGame, V = ArcVfx, X = ArcDirector.X, F = ArcFx3, TAU = Math.PI * 2;
  const R = Math.random, rnd = (a, b) => a + R() * (b - a);

  /* ═══════ 共用工具(04w2~04w4 也用) ═══════ */
  const K = F.K = {};
  K.tier = () => X.tier();
  K.low = () => X.tier() === 'low';
  K.high = () => X.tier() === 'high';
  K.n = n => X.n(n);
  K.now = () => G.time || 0;
  /* 冷卻:同一個 key 在 sec 秒內只做一次 */
  const TH = new Map();
  K.th = (key, sec) => { const t = K.now(), v = TH.get(key); if (v != null && t - v < sec && t >= v) return false; TH.set(key, t); if (TH.size > 600) TH.clear(); return true; };
  /* 同一秒內的新物件預算(低 18、中 40、高 80):超過就只放粒子,不放物件 */
  let bT = 0, bN = 0;
  K.budget = (n) => { const t = K.now(); if (t - bT > 1 || t < bT) { bT = t; bN = 0; } const cap = { low: 18, mid: 40, high: 80 }[X.tier()]; if (bN + (n || 1) > cap) return false; bN += n || 1; return true; };
  K.alive = e => e && e.hp > 0 && G.enemies && G.enemies.indexOf(e) >= 0;
  /* 0.99:04x-mon-fit 挑出來修的那幾隻(會飛的)用模型真正的身體中心,特效才不會落在身體下面 */
  K.eh = e => e._fitY || (0.5 + (e.r || 0.5) * 0.9);
  /* 原本寫死在 0.6~0.8 高的那幾種(書頁、羽毛、齒輪、槍口):有量過中心的怪跟著抬高 */
  K.my = (e, y) => (e._fitY ? Math.max(y, e._fitY - 0.1) : y);
  /* 舊引擎粒子(有齒輪、葉子、花瓣、墨滴、書頁、雪花、六角這些形狀) */
  K.cells = (x, y, z, o) => {
    if (!V.emit) return;
    const n = K.n(o.n || 10);
    for (let i = 0; i < n; i++) {
      const a = o.a != null ? o.a + (R() - 0.5) * (o.spread == null ? TAU : o.spread) : R() * TAU, sp = (o.speed || 3) * rnd(0.4, 1);
      V.emit({ x: x + (R() - 0.5) * (o.jit || 0), y: y + (R() - 0.5) * (o.jitY || 0), z: z + (R() - 0.5) * (o.jit || 0), vx: Math.sin(a) * sp, vy: (o.up == null ? 1.5 : o.up) * rnd(0.5, 1.2), vz: Math.cos(a) * sp,
        color: o.c, color1: o.c1 == null ? o.c : o.c1, life: (o.life || 0.8) * rnd(0.7, 1.2), size: (o.size || 0.35) * rnd(0.7, 1.3), size1: o.size1 == null ? (o.size || 0.35) * 0.4 : o.size1,
        cell: o.cell || 'dot', grav: o.grav == null ? 3 : o.grav, drag: o.drag == null ? 1 : o.drag, spin: o.spin == null ? rnd(-6, 6) : o.spin, alpha: o.alpha == null ? 0.95 : o.alpha, blend: !!o.add });
    }
  };
  /* 實體碎片(岩石、冰晶、骨片、齒輪、螺殼、晶片):共用幾何,一次一組,會落地彈一下再溶解 */
  const GEO = {};
  const geo = (k) => {
    if (GEO[k]) return GEO[k];
    let g;
    if (k === 'rock') g = new THREE.DodecahedronGeometry(0.5, 0);
    else if (k === 'shard') g = new THREE.TetrahedronGeometry(0.5, 0);
    else if (k === 'crystal') { g = new THREE.OctahedronGeometry(0.5, 0); g.scale(0.55, 1.4, 0.55); }
    else if (k === 'bone') { g = new THREE.CylinderGeometry(0.12, 0.16, 1, 6); }
    else if (k === 'gear') { g = new THREE.CylinderGeometry(0.5, 0.5, 0.16, 10); }
    else if (k === 'plate') g = new THREE.BoxGeometry(1, 0.18, 0.7);
    else if (k === 'shell') { g = new THREE.SphereGeometry(0.5, 8, 6, 0, TAU, 0, Math.PI * 0.45); }
    else if (k === 'petal') { g = new THREE.CircleGeometry(0.5, 7); g.scale(0.55, 1, 1); }
    else if (k === 'page') g = new THREE.PlaneGeometry(0.8, 1);
    else g = new THREE.IcosahedronGeometry(0.5, 0);
    g.userData.shared = true;
    return (GEO[k] = g);
  };
  K.geo = geo;
  const MATC = {};
  K.mat = (kind, o) => {
    const key = kind + JSON.stringify(o || {});
    if (MATC[key]) return MATC[key];
    const m = (X.M[kind] || X.M.stone)(o);
    m.userData.shared = true;
    return (MATC[key] = m);
  };
  K.frags = (x, y, z, o) => {
    if (K.low() || !K.budget(1)) return null;
    const n = Math.max(2, Math.round((o.n || 6) * X.q())), g = new THREE.Group(), mat = o.mat || K.mat(o.m || 'stone', o.mo), gk = geo(o.k || 'rock');
    const L = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(gk, mat), a = R() * TAU, sp = (o.speed || 3) * rnd(0.5, 1.1), s = (o.s || 0.22) * rnd(0.6, 1.4);
      m.scale.setScalar(s); m.position.set(x + (R() - 0.5) * (o.jit || 0.3), y, z + (R() - 0.5) * (o.jit || 0.3));
      m.rotation.set(R() * 6, R() * 6, R() * 6);
      L.push({ m, v: new THREE.Vector3(Math.sin(a) * sp, (o.up || 3.5) * rnd(0.6, 1.2), Math.cos(a) * sp), w: new THREE.Vector3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)), s });
      g.add(m);
    }
    const life = o.life || 1.1, grav = o.grav == null ? 14 : o.grav;
    X.put(g, life, (k, t, dt) => {
      L.forEach(p => {
        p.v.y -= grav * dt; p.m.position.addScaledVector(p.v, dt);
        if (p.m.position.y < p.s * 0.4) { p.m.position.y = p.s * 0.4; p.v.y *= -0.3; p.v.x *= 0.6; p.v.z *= 0.6; p.w.multiplyScalar(0.7); }
        p.m.rotation.x += p.w.x * dt; p.m.rotation.y += p.w.y * dt; p.m.rotation.z += p.w.z * dt;
        const f = 1 - X.seg(k, 0.65, 1); p.m.scale.setScalar(p.s * Math.max(0.01, f));
      });
    });
    return g;
  };
  /* 跟著一隻怪的物件:怪不在了就收 */
  K.follow = (e, obj, life, upd, o) => {
    if (!K.budget(1)) return null;
    o = o || {};
    return X.put(obj, life, (k, t, dt, it) => {
      if (!K.alive(e) && !o.keep) { it.t = it.life + 1; return; }
      obj.position.set(e.x, o.y || 0, e.z);
      if (upd) upd(k, t, dt, it);
    });
  };
  /* 地上一層質感印(焦土 0、冰霜 1、熔金 2、水紋 3、虛空 4、星塵 5) */
  K.decal = (x, z, r, style, o) => { if (!K.budget(1)) return; X.ground(x, z, r, style, Object.assign({ life: 1.6, I: 0.9, hold: 0.5 }, o || {})); };
  K.ring = (x, z, r, o) => { if (!K.budget(1)) return; X.shock(x, z, r, Object.assign({ life: 0.45, I: 1.4, w: 0.07, dist: false }, o || {})); };
  K.glyph = (ch, x, y, z, o) => { if (!K.budget(1)) return; X.sigil(ch, x, y, z, Object.assign({ life: 0.8, I: 1.3, s: 0.8, rise: 0.4 }, o || {})); };
  K.stamp = (ch, x, z, r, o) => { if (!K.budget(1)) return; X.stamp(ch, x, z, r, Object.assign({ life: 1.1, I: 1.2 }, o || {})); };
  K.circle = (x, z, r, o) => { if (!K.budget(1)) return null; return X.circle(x, z, r, Object.assign({ life: 1, I: 1.1, open: 0.2, close: 0.3 }, o || {})); };
  /* 往中心聚、往外炸、地面往上飄的 GPU 粒子(X.p 那一套,帶泛光) */
  K.gather = (x, y, z, r, o) => X.gather(x, y, z, r, Object.assign({ n: 18, life: 0.45, I: 1.6, size: 0.07, shape: 'spark' }, o));
  /* 重力的正負號:這裡(04w 系列)寫的是「正的往下掉、負的往上飄」,導演層 X.p 是反過來(負的往下)。
     1.0 以前直接傳過去,碎片往天上飛、煙往地下鑽;現在在這裡轉一次 */
  K.burst = (x, y, z, o) => X.burst(x, y, z, Object.assign({ n: 16, speed: 4, life: 0.55, I: 1.6, size: 0.08, shape: 'spark', drag: 1.2 }, o, o && o.grav ? { grav: -o.grav } : null));
  K.pt = o => X.p(o.grav ? Object.assign({}, o, { grav: -o.grav }) : o);
  K.rise = (x, z, r, o) => X.ringRise(x, z, r, Object.assign({ n: 14, life: 0.8, I: 1.3, size: 0.07, shape: 'dot', up: 1.6 }, o));
  /* 能量殼泡泡(護盾、氣泡、光繭):跟著怪 */
  K.shell = (e, o) => {
    const m = X.energy({ c: o.c, e: o.e, I: o.I == null ? 0.9 : o.I, rim: o.rim || 2, core: o.core || 0.05, flow: o.flow || 1.5, ns: o.ns || 3, band: o.band || 0.3 });
    const s = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 14), m), r = (e.r || 0.5) * (o.k || 1.6);
    s.scale.set(r, r * (o.ky || 1.1), r); s.position.y = K.eh(e);
    const g = new THREE.Group(); g.add(s);
    const it = K.follow(e, g, o.life || 1, (k, t) => { m.uniforms.uA.value = Math.min(1, t / 0.12) * (1 - X.seg(k, o.hold || 0.7, 1)) * (o.pulse ? 0.75 + 0.25 * Math.sin(t * o.pulse) : 1); s.rotation.y = t * 0.8; if (o.upd) o.upd(k, t, s, m); });
    if (it) { it.m = m; it.s = s; }
    return it;
  };
  K.hot = c => { const k = new THREE.Color(c); k.lerp(new THREE.Color(0xffffff), 0.6); return k.getHex(); };

  /* ═══════ 每一種怪的視覺語言 ═══════ */
  /* c 主色、e 亮色、d 暗色、sh GPU 粒子形狀、cell 舊引擎粒子形狀、fk 實體碎片(k 形狀 m 材質)、gr 地印質感、ch 地上的印記字 */
  const SP = {
    wisp:     { c: 0x8a7cff, e: 0xe6e0ff, d: 0x1a1430, sh: 'smoke', cell: 'wisp', gr: 4, ch: '靈', spawn: 'mist', die: 'soul' },
    archer:   { c: 0xd9d2c0, e: 0xfff4d8, d: 0x2a2418, sh: 'shard', cell: 'shard', fk: { k: 'bone', m: 'stone', mo: { c: 0xd8d0b8, e: 0xfff0c0, vein: 0.2 } }, gr: 0, ch: '骨', spawn: 'bones', die: 'bones' },
    brute:    { c: 0x8a6a4a, e: 0xffc080, d: 0x241a10, sh: 'shard', cell: 'shard', fk: { k: 'rock', m: 'stone', mo: { c: 0x7a6248, e: 0xffa050 } }, gr: 0, ch: '岩', spawn: 'quake', die: 'rubble' },
    caster:   { c: 0x5ad0b0, e: 0xd0fff0, d: 0x062018, sh: 'rune', cell: 'hex', gr: 4, ch: '咒', spawn: 'hexes', die: 'hexes' },
    bomber:   { c: 0xe0704a, e: 0xffd0a0, d: 0x2a120a, sh: 'smoke', cell: 'smoke', gr: 0, ch: '菇', spawn: 'sprout', die: 'spores' },
    frostbat: { c: 0x9fe0ff, e: 0xf4fdff, d: 0x0a1a2a, sh: 'shard', cell: 'snow', fk: { k: 'crystal', m: 'ice' }, gr: 1, ch: '霜', spawn: 'frost', die: 'ice' },
    lavaslug: { c: 0xff7a3a, e: 0xffe0a0, d: 0x200804, sh: 'ember', cell: 'flame', fk: { k: 'rock', m: 'stone', mo: { c: 0x3a2418, e: 0xff6020, vein: 1.4 } }, gr: 2, ch: '熔', spawn: 'magma', die: 'magma' },
    shade:    { c: 0x5a3a8a, e: 0xd8c0ff, d: 0x0a0414, sh: 'smoke', cell: 'wisp', gr: 4, ch: '影', spawn: 'rift', die: 'shadow' },
    jelly:    { c: 0x7fe6f0, e: 0xeaffff, d: 0x04202a, sh: 'bubble', cell: 'bubble', gr: 3, ch: '泡', spawn: 'bubbles', die: 'pop' },
    hermit:   { c: 0xff8a6a, e: 0xffe0d0, d: 0x2a100a, sh: 'shard', cell: 'drop', fk: { k: 'shell', m: 'red', mo: { c: 0xe07a5a, e: 0xffd0b0 } }, gr: 3, ch: '殼', spawn: 'splash', die: 'shell' },
    windup:   { c: 0xd84a3a, e: 0xffe0a0, d: 0x200a06, sh: 'spark', cell: 'gear', fk: { k: 'gear', m: 'gold', mo: { c: 0xb08a40 } }, gr: 0, ch: '條', spawn: 'gears', die: 'gears' },
    gearspider: { c: 0xe0b050, e: 0xfff0c0, d: 0x1a1006, sh: 'spark', cell: 'gear', fk: { k: 'gear', m: 'gold' }, gr: 2, ch: '機', spawn: 'gears', die: 'gears' },
    sporetoad: { c: 0x8a5ab0, e: 0xf0d8ff, d: 0x14081e, sh: 'bubble', cell: 'smoke', gr: 4, ch: '孢', spawn: 'sprout', die: 'spores' },
    chomper:  { c: 0xc04a9a, e: 0xffd0f0, d: 0x1a0612, sh: 'feather', cell: 'petal', fk: { k: 'petal', m: 'red', mo: { c: 0xc04a9a, e: 0xffb0e0, side: THREE.DoubleSide } }, gr: 0, ch: '藤', spawn: 'roots', die: 'petals' },
    thundercloud: { c: 0xd8dce4, e: 0xffffff, d: 0x20242c, sh: 'smoke', cell: 'cloud', gr: 5, ch: '雷', spawn: 'cloud', die: 'rain' },
    galefalcon: { c: 0x7a90b0, e: 0xe8f4ff, d: 0x101824, sh: 'feather', cell: 'feather', gr: 1, ch: '風', spawn: 'gust', die: 'feathers' },
    bookmon:  { c: 0x6a3a8a, e: 0xfff4d8, d: 0x14081a, sh: 'rune', cell: 'card', fk: { k: 'page', m: 'wood', mo: { c: 0xf0e4c8, e: 0xfff8e0, side: THREE.DoubleSide, vein: 0.1 } }, gr: 5, ch: '書', spawn: 'pages', die: 'pages' },
    inkquill: { c: 0x2a2a4a, e: 0xb8b0ff, d: 0x020208, sh: 'smoke', cell: 'ink', gr: 4, ch: '墨', spawn: 'ink', die: 'ink' },
    prismling: { c: 0xe8f4ff, e: 0xffffff, d: 0x18202a, sh: 'shard', cell: 'twinkle', fk: { k: 'crystal', m: 'glass' }, gr: 5, ch: '晶', spawn: 'prism', die: 'prism', rainbow: true },
    twins:    { c: 0xfff0c0, e: 0xffffff, d: 0x2a2010, sh: 'star', cell: 'flare', gr: 5, ch: '雙', spawn: 'twin', die: 'twin' }
  };
  const RAINBOW = [0xff5a5a, 0xffa040, 0xffe060, 0x60e080, 0x50b0ff, 0x7a70ff, 0xd070ff];
  const spOf = e => {
    const s = SP[e.type]; if (!s) return null;
    if (e.type === 'twins' && e.shadow) return Object.assign({}, s, { c: 0x4a2a70, e: 0xd0a0ff, d: 0x06020c, ch: '影' });
    return s;
  };
  K.SP = SP;
  const colOf = (s) => s.rainbow ? RAINBOW[(R() * RAINBOW.length) | 0] : s.c;

  /* ── 出場:每一種自己的冒出方式 ── */
  const SPAWN = {
    mist: (e, s) => { K.gather(e.x, K.eh(e), e.z, 1.8, { c: s.e, c1: s.c, shape: 'smoke', size: 0.45, size1: 0.1, n: 26, life: 0.55, I: 1.4, swirl: 3 }); K.cells(e.x, 0.3, e.z, { cell: 'wisp', c: s.c, c1: s.d, n: 8, speed: 1.2, up: 0.8, life: 1, size: 0.6, grav: -0.5, add: true, alpha: 0.6 }); },
    bones: (e, s) => { K.decal(e.x, e.z, e.r * 2, 0, { c: 0x4a3a28, e: 0xd8c8a0, d: 0x120c06, life: 1.4 }); K.frags(e.x, 0.1, e.z, Object.assign({ n: 5, up: 4, speed: 1.2, s: 0.14, life: 0.7, grav: 18 }, s.fk)); K.burst(e.x, 0.2, e.z, { c: s.e, c1: s.c, shape: 'shard', n: 12, speed: 2.4, el: 1, life: 0.5, grav: -6 }); },
    quake: (e, s) => { K.decal(e.x, e.z, e.r * 2.4, 0, { c: 0x5a4028, e: 0xffa040, d: 0x140a04, life: 1.8 }); K.frags(e.x, 0.15, e.z, Object.assign({ n: 7, up: 3, speed: 2.2, s: 0.2 }, s.fk)); K.ring(e.x, e.z, e.r * 2.2, { c: 0xa08060, e: 0xffd0a0, I: 0.9 }); X.shake && X.shake(0.06); },
    hexes: (e, s) => { K.circle(e.x, e.z, e.r * 2, { c: s.c, e: s.e, n: 6, k: 3, runes: '咒禁封縛蝕詛', life: 1.1, I: 1.2, spin: 1.2 }); K.rise(e.x, e.z, e.r * 1.6, { c: s.e, c1: s.c, shape: 'rune', size: 0.12, n: 10, up: 1.8 }); },
    sprout: (e, s) => { K.burst(e.x, 0.15, e.z, { c: s.e, c1: s.c, shape: 'bubble', n: 14, speed: 1.6, el: 1.2, life: 0.8, size: 0.1, grav: 1, I: 1.1 }); K.cells(e.x, 0.3, e.z, { cell: 'smoke', c: s.c, c1: s.d, n: 6, speed: 1, up: 1, size: 0.7, grav: -0.3, alpha: 0.5 }); },
    frost: (e, s) => { K.decal(e.x, e.z, e.r * 2.2, 1, { c: 0x6aa8d8, e: 0xe8f8ff, d: 0x0a1a2a, life: 1.6 }); K.frags(e.x, 0.2, e.z, Object.assign({ n: 5, up: 3, speed: 1.4, s: 0.16, life: 0.8 }, s.fk)); K.cells(e.x, 0.6, e.z, { cell: 'snow', c: 0xffffff, c1: s.c, n: 12, speed: 1.6, up: 1, size: 0.25, grav: 1, add: true }); },
    magma: (e, s) => { K.decal(e.x, e.z, e.r * 2.2, 2, { c: 0xff6020, e: 0xffe0a0, d: 0x200804, life: 2, I: 1.1 }); K.burst(e.x, 0.15, e.z, { c: 0xffe0a0, c1: 0xff4010, shape: 'ember', n: 16, speed: 2.4, el: 1.1, life: 0.7, grav: 6, I: 1.8 }); X.heat && X.heat(e.x, e.z, e.r * 1.2, 2, 1, 0.6); },
    rift: (e, s) => { K.decal(e.x, e.z, e.r * 2, 4, { c: s.c, e: s.e, d: 0x000000, life: 1.2 }); K.gather(e.x, K.eh(e), e.z, 1.4, { c: s.e, c1: s.d, shape: 'smoke', size: 0.3, n: 16, I: 0.8, swirl: -4 }); },
    bubbles: (e, s) => { K.burst(e.x, 0.3, e.z, { c: s.e, c1: s.c, shape: 'bubble', n: 16, speed: 1.2, el: 1.3, life: 1.1, size: 0.14, grav: -1.2, I: 1.2 }); K.ring(e.x, e.z, e.r * 1.8, { c: s.c, e: s.e, I: 0.8 }); },
    splash: (e, s) => { K.decal(e.x, e.z, e.r * 2, 3, { c: 0x3a8ad8, e: 0xd0f0ff, d: 0x041a2a, life: 1.4 }); K.cells(e.x, 0.2, e.z, { cell: 'drop', c: 0xd0f0ff, c1: 0x3a8ad8, n: 14, speed: 2.6, up: 3, size: 0.25, grav: 9 }); },
    gears: (e, s) => { K.cells(e.x, 0.6, e.z, { cell: 'gear', c: s.c, c1: s.e, n: 8, speed: 2, up: 2, size: 0.4, grav: 6 }); K.burst(e.x, 0.5, e.z, { c: 0xffe0a0, c1: 0xff8030, shape: 'spark', n: 14, speed: 3.5, life: 0.35, stretch: 1.2 }); K.cells(e.x, 0.8, e.z, { cell: 'smoke', c: 0xe8e8f0, c1: 0x606070, n: 4, speed: 0.6, up: 1.4, size: 0.6, grav: -0.5, alpha: 0.45 }); },
    roots: (e, s) => { K.decal(e.x, e.z, e.r * 2.4, 0, { c: 0x3a2418, e: 0xc04a9a, d: 0x0a0604, life: 1.8 }); if (!K.low()) X.spikes(X.circlePts(e.x, e.z, e.r * 1.2, 6, R()), { c: 0x3a5a28, e: 0xc04a9a, h: 0.9, r: 0.08, life: 0.9, vein: 0.3, dust: 0x4a3020 }); K.cells(e.x, 0.6, e.z, { cell: 'petal', c: s.c, c1: s.e, n: 10, speed: 2, up: 2, size: 0.3, grav: 2 }); },
    cloud: (e, s) => { K.cells(e.x, K.eh(e) + (e._fitY ? 0 : 0.4), e.z, { cell: 'cloud', c: 0xb8c4d8, c1: 0x5a6478, n: 8, speed: 1.2, up: 0.3, size: 0.9, grav: 0, alpha: 0.55 }); K.burst(e.x, K.eh(e), e.z, { c: 0xffffff, c1: 0x9ab8ff, shape: 'spark', n: 10, speed: 4, life: 0.25, stretch: 2 }); },
    gust: (e, s) => { K.ring(e.x, e.z, e.r * 2.4, { c: s.c, e: s.e, I: 0.9, w: 0.05 }); K.cells(e.x, K.my(e, 0.8), e.z, { cell: 'feather', c: s.e, c1: s.c, n: 8, speed: 2.6, up: 1, size: 0.35, grav: 0.8 }); },
    pages: (e, s) => { K.frags(e.x, K.my(e, 0.8), e.z, Object.assign({ n: 6, up: 2.4, speed: 2, s: 0.28, grav: 4, life: 1.2 }, s.fk)); K.cells(e.x, K.my(e, 0.8), e.z, { cell: 'card', c: 0xfff4d8, c1: s.c, n: 8, speed: 2, up: 1.4, size: 0.4, grav: 1.2 }); },
    ink: (e, s) => { K.decal(e.x, e.z, e.r * 2.4, 4, { c: 0x1a1a3a, e: 0x8a80ff, d: 0x000000, life: 1.8 }); K.cells(e.x, 0.3, e.z, { cell: 'ink', c: 0x2a2a4a, c1: 0x000000, n: 10, speed: 2.4, up: 2.4, size: 0.4, grav: 8 }); },
    prism: (e, s) => { K.frags(e.x, K.my(e, 0.4), e.z, Object.assign({ n: 6, up: 3, speed: 1.6, s: 0.14, life: 0.9 }, s.fk)); for (let i = 0; i < 7; i++) K.burst(e.x, K.eh(e), e.z, { c: RAINBOW[i], c1: 0xffffff, shape: 'shard', n: 3, speed: 3, life: 0.5, a: i / 7 * TAU, spread: 0.6, el: 0.3 }); },
    twin: (e, s) => { K.rise(e.x, e.z, e.r * 1.4, { c: s.e, c1: s.c, shape: 'star', size: 0.1, n: 14, up: 2.2 }); K.ring(e.x, e.z, e.r * 2, { c: s.c, e: s.e, I: 1 }); }
  };
  /* ── 倒下:每一種自己的消散方式 ── */
  const DIE = {
    soul: (e, s) => { K.decal(e.x, e.z, e.r * 2, 4, { c: s.c, e: s.e, d: s.d, life: 1.3 }); K.burst(e.x, K.eh(e), e.z, { c: s.e, c1: s.c, shape: 'smoke', n: 22, speed: 2.4, life: 0.9, size: 0.4, size1: 0.06, I: 1.4, grav: -1.5 }); K.cells(e.x, K.eh(e), e.z, { cell: 'wisp', c: s.e, c1: s.c, n: 3, speed: 0.3, up: 2.6, size: 0.8, grav: -1, add: true, life: 1.4 }); },
    bones: (e, s) => { K.frags(e.x, K.eh(e), e.z, Object.assign({ n: 7, up: 4, speed: 2.6, s: 0.16, life: 1.2 }, s.fk)); K.burst(e.x, K.eh(e), e.z, { c: s.e, c1: 0x6a5a40, shape: 'shard', n: 12, speed: 3, life: 0.5, grav: -8 }); K.decal(e.x, e.z, e.r * 1.8, 0, { c: 0x3a3020, e: 0xb0a080, d: 0x0a0804, life: 1.4 }); },
    rubble: (e, s) => { K.frags(e.x, K.eh(e), e.z, Object.assign({ n: 9, up: 4.5, speed: 3, s: 0.26, life: 1.3 }, s.fk)); K.cells(e.x, 0.4, e.z, { cell: 'smoke', c: 0xa08a70, c1: 0x3a3028, n: 8, speed: 2, up: 0.8, size: 0.9, grav: -0.3, alpha: 0.6 }); K.decal(e.x, e.z, e.r * 2.6, 0, { c: 0x4a3420, e: 0xffa040, d: 0x100804, life: 2 }); X.shake && X.shake(0.08); },
    hexes: (e, s) => { K.burst(e.x, K.eh(e), e.z, { c: s.e, c1: s.c, shape: 'rune', n: 16, speed: 3, life: 0.7, size: 0.14, grav: 2 }); K.stamp('咒', e.x, e.z, e.r * 1.6, { c: s.c, e: s.e, life: 0.9 }); K.ring(e.x, e.z, e.r * 2, { c: s.c, e: s.e, I: 1 }); },
    spores: (e, s) => { K.cells(e.x, 0.6, e.z, { cell: 'smoke', c: s.c, c1: s.d, n: 10, speed: 2.2, up: 1.6, size: 1, grav: -0.6, alpha: 0.55 }); K.burst(e.x, 0.5, e.z, { c: s.e, c1: s.c, shape: 'bubble', n: 20, speed: 2.6, el: 0.8, life: 1, size: 0.08, grav: -0.5 }); },
    ice: (e, s) => { K.frags(e.x, K.eh(e), e.z, Object.assign({ n: 8, up: 3, speed: 2.6, s: 0.16 }, s.fk)); K.burst(e.x, K.eh(e), e.z, { c: 0xffffff, c1: s.c, shape: 'shard', n: 14, speed: 3.4, life: 0.5, I: 1.8 }); K.decal(e.x, e.z, e.r * 2, 1, { c: 0x6aa8d8, e: 0xe8f8ff, d: 0x0a1a2a }); },
    magma: (e, s) => { K.cells(e.x, 0.3, e.z, { cell: 'flame', c: 0xffd080, c1: 0xff3010, n: 12, speed: 2.4, up: 2.6, size: 0.4, grav: 5, add: true }); K.frags(e.x, 0.3, e.z, Object.assign({ n: 6, up: 3, speed: 2, s: 0.18 }, s.fk)); K.decal(e.x, e.z, e.r * 2.6, 2, { c: 0xff5010, e: 0xffd090, d: 0x180402, life: 2.4 }); X.heat && X.heat(e.x, e.z, e.r * 1.3, 2.4, 1.2, 0.7); },
    shadow: (e, s) => { K.gather(e.x, K.eh(e), e.z, 0.4, { c: s.d, c1: s.c, shape: 'smoke', size: 0.4, n: 10, life: 0.3, I: 0.6 }); X.later(0.28, () => { K.burst(e.x, K.eh(e), e.z, { c: s.e, c1: s.c, shape: 'smoke', n: 18, speed: 3.2, life: 0.6, size: 0.3, grav: -1 }); K.decal(e.x, e.z, e.r * 2, 4, { c: s.c, e: s.e, d: 0, life: 1.2 }); }); },
    pop: (e, s) => { for (let i = 0; i < 3; i++) X.later(i * 0.07, () => K.ring(e.x + rnd(-0.4, 0.4), e.z + rnd(-0.4, 0.4), 0.6 + i * 0.4, { c: s.c, e: s.e, I: 1, life: 0.3 })); K.cells(e.x, 0.6, e.z, { cell: 'drop', c: s.e, c1: s.c, n: 12, speed: 2.4, up: 2, size: 0.25, grav: 7 }); },
    shell: (e, s) => { K.frags(e.x, 0.5, e.z, Object.assign({ n: 6, up: 3.6, speed: 2.4, s: 0.3 }, s.fk)); K.cells(e.x, 0.3, e.z, { cell: 'drop', c: 0xd0f0ff, c1: 0x3a8ad8, n: 12, speed: 2.6, up: 3, size: 0.25, grav: 9 }); K.decal(e.x, e.z, e.r * 2, 3, { c: 0x3a8ad8, e: 0xd0f0ff, d: 0x041a2a }); },
    gears: (e, s) => { K.frags(e.x, K.eh(e), e.z, Object.assign({ n: 7, up: 4, speed: 3, s: 0.22 }, s.fk)); K.burst(e.x, K.eh(e), e.z, { c: 0xffe0a0, c1: 0xff6020, shape: 'spark', n: 22, speed: 5, life: 0.4, stretch: 1.4, I: 2 }); K.cells(e.x, 0.8, e.z, { cell: 'smoke', c: 0x9a9aa8, c1: 0x303038, n: 6, speed: 1.4, up: 1.6, size: 0.8, grav: -0.5, alpha: 0.5 }); },
    petals: (e, s) => { K.frags(e.x, K.eh(e), e.z, Object.assign({ n: 8, up: 2.4, speed: 2, s: 0.22, grav: 3, life: 1.4 }, s.fk)); K.cells(e.x, 0.8, e.z, { cell: 'petal', c: s.c, c1: s.d, n: 14, speed: 2.6, up: 2, size: 0.35, grav: 1.4 }); K.decal(e.x, e.z, e.r * 2, 0, { c: 0x2a1a10, e: 0xc04a9a, d: 0x080402 }); },
    rain: (e, s) => { K.cells(e.x, K.eh(e) + 0.4, e.z, { cell: 'cloud', c: 0xd8dce4, c1: 0x5a6070, n: 8, speed: 1.6, up: 0.2, size: 1, grav: 0, alpha: 0.5 }); K.cells(e.x, K.eh(e) + 0.2, e.z, { cell: 'drop', c: 0xc8e0ff, c1: 0x6a8ab0, n: 16, speed: 0.4, up: -2, size: 0.18, grav: 9, jit: 1.2 }); K.burst(e.x, K.eh(e), e.z, { c: 0xffffff, c1: 0x9ab8ff, shape: 'spark', n: 8, speed: 5, life: 0.2, stretch: 2.5 }); },
    feathers: (e, s) => { K.cells(e.x, K.eh(e), e.z, { cell: 'feather', c: s.e, c1: s.c, n: 16, speed: 3, up: 1.4, size: 0.4, grav: 0.8, life: 1.4 }); K.ring(e.x, e.z, e.r * 2.6, { c: s.c, e: s.e, I: 0.9, w: 0.05 }); },
    pages: (e, s) => { K.frags(e.x, K.eh(e), e.z, Object.assign({ n: 8, up: 3, speed: 2.4, s: 0.3, grav: 3, life: 1.5 }, s.fk)); K.burst(e.x, K.eh(e), e.z, { c: 0xfff4d8, c1: s.c, shape: 'rune', n: 12, speed: 2, life: 0.8, size: 0.12, grav: -1 }); },
    ink: (e, s) => { K.cells(e.x, K.eh(e), e.z, { cell: 'ink', c: 0x2a2a4a, c1: 0x000000, n: 14, speed: 3, up: 2.6, size: 0.45, grav: 8 }); K.decal(e.x, e.z, e.r * 2.8, 4, { c: 0x10102a, e: 0x8a80ff, d: 0x000000, life: 2.2 }); },
    prism: (e, s) => { K.frags(e.x, K.eh(e), e.z, Object.assign({ n: 9, up: 3.4, speed: 3, s: 0.14 }, s.fk)); for (let i = 0; i < 7; i++) K.burst(e.x, K.eh(e), e.z, { c: RAINBOW[i], c1: 0xffffff, shape: 'shard', n: 4, speed: 4, life: 0.55, a: i / 7 * TAU, spread: 0.5, el: 0.4, I: 1.8 }); },
    twin: (e, s) => { if (e.shadow) DIE.shadow(e, s); else { K.burst(e.x, K.eh(e), e.z, { c: 0xffffff, c1: s.c, shape: 'star', n: 16, speed: 3, life: 0.7, grav: -2 }); K.rise(e.x, e.z, e.r * 1.2, { c: s.e, c1: s.c, shape: 'star', n: 10, up: 3 }); } }
  };
  /* ── 攻擊的味道:疊在原本的預告、子彈、爆炸上(不改範圍) ── */
  const ACT = {
    /* 蓄力預警(ringMark):在怪身上聚能,顏色是自己的 */
    tele: (e, s, a) => { if (!K.th(e, 0.6) && !a.force) return; K.gather(e.x, K.eh(e), e.z, (e.r || 0.5) * 2.4, { c: s.e, c1: colOf(s), shape: s.sh, size: 0.08, n: 14, life: 0.5, I: 1.1 });
      if (e.type === 'bomber') K.shell(e, { c: s.c, e: s.e, I: 0.7, k: 1.3, life: 1, pulse: 18 });
      if (e.type === 'thundercloud') K.burst(e.x, K.eh(e) + 0.3, e.z, { c: 0xffffff, c1: 0x9ab8ff, shape: 'spark', n: 8, speed: 2, life: 0.3, stretch: 2 });
      if (e.type === 'chomper') K.cells(a.x, 0.2, a.z, { cell: 'leaf', c: 0x4a7a30, c1: 0x1a2a10, n: 6, speed: 1.2, up: 1.6, size: 0.3, grav: 4 });
      if (e.type === 'inkquill') K.cells(a.x, 0.15, a.z, { cell: 'ink', c: 0x2a2a4a, c1: 0, n: 4, speed: 0.8, up: 1, size: 0.3, grav: 6 }); },
    /* 衝鋒(lineMark):沿線先裂開/結霜/起風 */
    lunge: (e, s, a) => { if (!K.th(e, 0.8)) return;
      const st = { brute: 0, galefalcon: 1, prismling: 5, inkquill: 4 }[e.type];
      if (st != null && !K.low()) K.decal(a.x + Math.sin(a.ang) * a.len * 0.5, a.z + Math.cos(a.ang) * a.len * 0.5, Math.max(0.5, a.w * 0.6), st, { h: a.len, rot: a.ang, c: s.c, e: s.e, d: s.d, life: (a.dur || 1) + 0.6, I: 0.7, hold: 0.7 });
      K.gather(e.x, K.eh(e), e.z, 1.6, { c: s.e, c1: colOf(s), shape: s.sh, n: 12, life: 0.4, I: 1 });
      if (e.type === 'brute') K.frags(e.x, 0.1, e.z, Object.assign({ n: 4, up: 2, speed: 1, s: 0.12, life: 0.7 }, s.fk));
      if (e.type === 'galefalcon') K.cells(e.x, K.my(e, 1), e.z, { cell: 'feather', c: s.e, c1: s.c, n: 6, speed: 1.6, up: 0.6, size: 0.3, grav: 0.6 }); },
    /* 遠程攻擊(enemyShot):槍口那一下是自己的材質 */
    shot: (e, s, a) => { if (!K.th(e, 0.25)) return;
      const mx = e.x + Math.sin(a.ang) * (e.r || 0.5), mz = e.z + Math.cos(a.ang) * (e.r || 0.5);
      K.burst(mx, K.my(e, 0.75), mz, { c: s.e, c1: colOf(s), shape: s.sh, n: 8, speed: 3, a: a.ang, spread: 1.1, el: 0.2, life: 0.3, size: 0.07, I: 1.3 });
      if (e.type === 'archer') K.cells(mx, 0.8, mz, { cell: 'shard', c: 0xfff0d0, c1: 0x8a7a60, n: 3, speed: 1, up: 0.6, size: 0.18, grav: 6 });
      if (e.type === 'caster') K.glyph('咒', e.x, K.eh(e) + 0.6, e.z, { c: s.c, e: s.e, s: 0.55, life: 0.5 });
      if (e.type === 'windup' || e.type === 'gearspider') K.cells(mx, 0.8, mz, { cell: 'smoke', c: 0xe8e8f0, c1: 0x505060, n: 2, speed: 0.6, up: 1, size: 0.5, grav: -0.6, alpha: 0.4 });
      if (e.type === 'bookmon') K.cells(mx, K.my(e, 0.8), mz, { cell: 'card', c: 0xfff4d8, c1: s.c, n: 2, speed: 1, up: 0.6, size: 0.3, grav: 1 });
      if (e.type === 'jelly') K.cells(mx, 0.8, mz, { cell: 'bubble', c: s.e, c1: s.c, n: 3, speed: 0.8, up: 0.8, size: 0.2, grav: -1 });
      if (e.type === 'chomper') K.cells(mx, 0.8, mz, { cell: 'petal', c: s.c, c1: s.e, n: 3, speed: 1.4, up: 0.6, size: 0.25, grav: 2 }); },
    /* 爆炸(boom):爆裂菇蕈狀雲、影刺客影爆 */
    blast: (e, s, a) => {
      if (e.type === 'bomber' || e.type === 'sporetoad') { K.cells(a.x, 0.4, a.z, { cell: 'smoke', c: s.c, c1: s.d, n: 10, speed: a.r * 0.9, up: 2.4, size: 1, grav: -1, alpha: 0.6 }); K.burst(a.x, 0.5, a.z, { c: s.e, c1: s.c, shape: 'bubble', n: 22, speed: a.r * 1.6, el: 0.9, life: 0.9, size: 0.08 }); K.cells(a.x, 1.6, a.z, { cell: 'smoke', c: s.e, c1: s.c, n: 6, speed: a.r * 0.5, up: 0.4, size: 1.4, grav: -0.2, alpha: 0.5 }); K.decal(a.x, a.z, a.r * 0.9, 0, { c: 0x5a2a10, e: s.e, d: 0x100402, life: 1.8 }); }
      else if (e.type === 'shade') { K.burst(a.x, 0.6, a.z, { c: s.e, c1: s.d, shape: 'smoke', n: 20, speed: a.r * 1.8, life: 0.5, size: 0.3, I: 0.8 }); K.decal(a.x, a.z, a.r, 4, { c: s.c, e: s.e, d: 0, life: 1.4 }); }
      else K.burst(a.x, 0.5, a.z, { c: s.e, c1: colOf(s), shape: s.sh, n: 14, speed: a.r * 1.6, life: 0.5 }); },
    /* 地面危險(hazard):熔岩泡、孢子霧、墨跡 */
    hazard: (e, s, a) => { if (!K.th('hz' + e.type + Math.round(a.x) + ',' + Math.round(a.z), 0.5)) return;
      if (e.type === 'lavaslug') { K.burst(a.x, 0.1, a.z, { c: 0xffe0a0, c1: 0xff4010, shape: 'ember', n: 5, speed: 1.2, el: 1.3, life: 0.6, grav: 5, I: 1.5 }); if (R() < 0.35) K.cells(a.x, 0.1, a.z, { cell: 'bubble', c: 0xffa040, c1: 0xff3010, n: 2, speed: 0.4, up: 0.8, size: 0.3, grav: 2, add: true }); }
      else if (e.type === 'sporetoad') K.cells(a.x, 0.2, a.z, { cell: 'smoke', c: s.c, c1: s.d, n: 3, speed: 0.6, up: 0.6, size: 0.8, grav: -0.2, alpha: 0.45 });
      else if (e.type === 'inkquill') K.cells(a.x, 0.1, a.z, { cell: 'ink', c: 0x2a2a4a, c1: 0, n: 3, speed: 1.6, up: 1.4, size: 0.3, grav: 8 });
      else K.burst(a.x, 0.1, a.z, { c: s.e, c1: s.c, shape: s.sh, n: 4, speed: 1, el: 1.2, life: 0.5 }); },
    /* 雷擊(bolt):雷雲寶寶、稜鏡 */
    bolt: (e, s, a) => { if (!K.th(e, 0.3)) return; K.burst(a.x1, 0.3, a.z1, { c: 0xffffff, c1: colOf(s), shape: 'spark', n: 10, speed: 4, life: 0.3, stretch: 2, I: 1.8 }); if (e.type === 'thundercloud') K.cells(a.x1, 0.15, a.z1, { cell: 'drop', c: 0xc8e0ff, c1: 0x6a8ab0, n: 6, speed: 1.4, up: 1, size: 0.15, grav: 9 }); K.decal(a.x1, a.z1, 0.7, 5, { c: s.c, e: 0xffffff, d: s.d, life: 0.9, I: 0.8 }); },
    /* 衝擊波(shock):孢子蟾蜍落地、食人花破土 */
    shock: (e, s, a) => { if (!K.th(e, 0.4)) return; if (e.type === 'sporetoad') { K.frags(a.x, 0.1, a.z, { n: 4, k: 'rock', m: 'stone', mo: { c: 0x5a4a5a }, up: 2.4, speed: 2, s: 0.12, life: 0.7 }); K.cells(a.x, 0.3, a.z, { cell: 'smoke', c: s.c, c1: s.d, n: 6, speed: 2.4, up: 0.5, size: 0.8, grav: -0.2, alpha: 0.5 }); } else K.burst(a.x, 0.2, a.z, { c: s.e, c1: s.c, shape: s.sh, n: 10, speed: 3, el: 0.3, life: 0.4 }); },
    /* 光束(beamMesh):光影雙子之間的連線 */
    beam: (e, s, a) => { if (!K.th(e, 0.5)) return; K.burst(e.x, K.eh(e), e.z, { c: 0xffffff, c1: s.c, shape: 'star', n: 6, speed: 1.4, life: 0.5 }); },
    /* 專屬能力(puff 等):影刺客瞬移殘影、霧魂撲擊 */
    ability: (e, s, a) => { if (!K.th(e, 0.35)) return;
      if (e.type === 'shade') { K.gather(a.x, K.eh(e), a.z, 1, { c: s.e, c1: s.d, shape: 'smoke', n: 10, size: 0.25, I: 0.7, life: 0.3 }); K.decal(a.x, a.z, 0.9, 4, { c: s.c, e: s.e, d: 0, life: 0.9, I: 0.7 }); }
      else if (e.type === 'wisp') K.burst(a.x, K.eh(e), a.z, { c: s.e, c1: s.c, shape: 'smoke', n: 10, speed: 2, life: 0.5, size: 0.25, I: 0.8 });
      else if (e.type === 'inkquill') { K.cells(a.x, 0.5, a.z, { cell: 'ink', c: 0x3a3a6a, c1: 0x050510, n: 9, speed: 2.4, up: 2.4, size: 0.34, grav: 8 }); K.burst(a.x, 0.8, a.z, { c: 0xffffff, c1: 0x8a80ff, shape: 'rune', n: 8, speed: 2, life: 0.6, size: 0.12, I: 1.3 }); if (!K.low()) K.decal(a.x, a.z, 1.1, 4, { c: 0x10102a, e: 0x8a80ff, d: 0, life: 1.4, I: 0.8 }); }
      else K.burst(a.x, K.eh(e), a.z, { c: s.e, c1: colOf(s), shape: s.sh, n: 8, speed: 2, life: 0.4 }); },
    /* 普通攻擊(貼身打到主角):咬痕、撲擊 */
    attack: (e, s, a) => { if (!K.th(e, 0.4)) return; const h = X.hero(), mx = (e.x + h.x) / 2, mz = (e.z + h.z) / 2, an = Math.atan2(h.x - e.x, h.z - e.z);
      K.burst(mx, 0.8, mz, { c: s.e, c1: colOf(s), shape: s.sh === 'smoke' ? 'spark' : s.sh, n: 10, speed: 3.5, a: an, spread: 0.9, el: 0.3, life: 0.3, I: 1.4, stretch: 1 });
      if (s.cell) K.cells(mx, 0.8, mz, { cell: s.cell, c: s.e, c1: s.c, n: 4, speed: 2, a: an, spread: 1, up: 1, size: 0.28, grav: 3 }); }
  };
  /* 受擊:照怪的材質噴(岩甲蟲碎石、霜翼蝠冰屑、發條兵火花…) */
  const HIT = (e, s, info) => {
    if (!K.th('h' + (e._fid || (e._fid = (R() * 1e9) | 0)), 0.14)) return;
    const y = K.eh(e), h = X.hero(), an = Math.atan2(e.x - h.x, e.z - h.z), crit = info && info.crit;
    K.burst(e.x, y, e.z, { c: s.e, c1: colOf(s), shape: s.sh === 'smoke' ? 'dot' : s.sh, n: crit ? 12 : 6, speed: crit ? 4.2 : 3, a: an, spread: 1.4, el: 0.4, life: 0.32, size: 0.07, I: 1.3 });
    if (s.cell && R() < 0.6) K.cells(e.x, y, e.z, { cell: s.cell, c: s.e, c1: s.c, n: crit ? 4 : 2, speed: 2.2, a: an, spread: 1.4, up: 1.2, size: 0.25, grav: 4 });
  };

  /* ═══════ 掛勾 ═══════ */
  let actor = null;
  const wrap = (obj, k, fn) => { const f = obj[k]; if (typeof f !== 'function') return; obj[k] = function () { const r = f.apply(this, arguments); if (F.on) try { fn.call(this, arguments, r); } catch (er) { if (F.errs.length < 20) F.errs.push('foe ' + k + ': ' + ((er && er.message) || er)); } return r; }; };
  /* 誰在出手:敵人 AI 的這一格(Boss 交給 04w2) */
  const ai0 = G.enemyAI;
  G.enemyAI = function (e) { const p = actor; actor = e; try { return ai0.apply(this, arguments); } finally { actor = p; } };
  /* 晚一點才發生的(預告完才爆、才打雷):排進 later 那一刻的出手者跟著走 */
  const up0 = G.update;
  G.update = function () {
    const L = this.later;
    if (L && !L._fx3) { const push0 = L.push; L.push = function () { if (actor) for (let i = 0; i < arguments.length; i++) { const it = arguments[i], e = actor; if (it && typeof it.fn === 'function') { const f0 = it.fn; it.fn = function () { const p = actor; actor = e; try { return f0.apply(this, arguments); } finally { actor = p; } }; } } return push0.apply(this, arguments); }; try { Object.defineProperty(L, '_fx3', { value: true }); } catch (er) { } }
    return up0.apply(this, arguments);
  };
  K.actor = () => actor;
  /* Boss 的 AI 也記出手者(04w2 用),later 一樣帶著走 */
  K.withActor = (e, fn) => { const p = actor; actor = e; try { return fn(); } finally { actor = p; } };
  const bai0 = G.bossAI;
  if (typeof bai0 === 'function') G.bossAI = function (e) { const p = actor; actor = e; try { return bai0.apply(this, arguments); } finally { actor = p; } };
  const foeNow = () => (actor && !actor.boss ? actor : null);
  let play = (id, e, a) => { const s = spOf(e); if (!s) return; const k = id.split('.')[2]; const f = k === 'spawn' ? SPAWN[s.spawn] : k === 'death' ? DIE[s.die] : ACT[k]; if (!f) return;
    if (k === 'spawn') { K.stamp(s.ch, e.x, e.z, (e.r || 0.5) * 1.5, { c: s.c, e: e._fitStamp ? s.c : s.e, life: 1.2, I: 1.1 * (e._fitStamp || 1) }); K.burst(e.x, K.eh(e), e.z, { c: s.e, c1: s.c, shape: s.sh === 'smoke' ? 'dot' : s.sh, n: 12, speed: 2.6, life: 0.5, size: 0.09, I: 1.6 }); }
    if (k === 'death') { K.burst(e.x, K.eh(e), e.z, { c: K.hot(s.c), c1: s.c, shape: 'spark', n: 10, speed: 4.5, life: 0.35, size: 0.08, I: 2, stretch: 1.2 }); }
    if (k === 'spawn' || k === 'death') f(e, s); else f(e, s, a || {}); F.played(id); };
  const play0 = play;
  play = (id, e, a) => { if (F.on) F.as(id, () => play0(id, e, a)); };
  K.playFoe = play;

  /* 出場:怪真的現身那一刻(預告圈結束) */
  wrap(G, 'spawnAt', function (a, e) {
    if (!e || e.boss) return;
    const d = Math.max(0.01, e.spawn || 0);
    V.later(d, () => { if (!K.alive(e)) return; play('foe.' + e.type + '.spawn', e); if (e.elite) F.as('elite.spawn', () => eliteSpawn(e)); });
  });
  /* 倒下 */
  const kill0 = G.kill;
  G.kill = function (e, silent) {
    const live = e && this.enemies.indexOf(e) >= 0 && !silent && !e.boss;
    const pos = live ? { x: e.x, z: e.z } : null;
    const r = kill0.apply(this, arguments);
    if (live && F.on) try {
      const ghost = Object.assign({}, e, { x: pos.x, z: pos.z, hp: 0 });
      play('foe.' + e.type + '.death', ghost);
      if (e.elite) F.as('elite.death', () => eliteDeath(ghost, e));
    } catch (er) { }
    return r;
  };
  /* 受擊 */
  wrap(G, 'damage', function (a) {
    const e = a[0], o = a[2] || {};
    if (!e || e.boss || !e.def || e.hp <= 0 || o.dot) return;
    const s = spOf(e); if (!s) return;
    HIT(e, s, o); F.played('foe.' + e.type + '.hit');
    if (e.elite && e.affix && e.affix.includes('hard') && K.th('hd' + e._fid, 0.3)) K.frags(e.x, K.eh(e), e.z, { n: 3, k: 'plate', m: 'stone', mo: { c: 0x8a8070, e: 0xffd070 }, up: 2.4, speed: 2, s: 0.16, life: 0.7 });
  });
  /* 主角被貼身打到:是哪一隻打的 */
  wrap(G, 'hurt', function (a) { const o = a[1] || {}, e = o.from; if (e && e.def && !e.boss && SP[e.type] && !o.bullet) { play('foe.' + e.type + '.attack', e); if (e.elite && e.affix && e.affix.includes('leech')) eliteLeech(e); } });
  /* 預告、衝鋒、子彈、爆炸、地面危險、雷擊、衝擊波、光束、撲擊 */
  wrap(G, 'ringMark', function (a) { const e = foeNow(); if (e && Math.hypot(a[0] - e.x, a[1] - e.z) < 12) play('foe.' + e.type + '.tele', e, { x: a[0], z: a[1], r: a[2], dur: a[4] }); });
  wrap(G, 'lineMark', function (a) { const e = foeNow(); if (e) play('foe.' + e.type + '.lunge', e, { x: a[0], z: a[1], ang: a[2], len: a[3], w: a[4], dur: a[6] }); });
  wrap(G, 'enemyShot', function (a, b) { const e = foeNow(); if (e) { if (b) b._fx3 = e.type; play('foe.' + e.type + '.shot', e, { ang: a[2] }); } });
  wrap(G, 'boom', function (a) { const e = foeNow(); if (e) play('foe.' + e.type + '.blast', e, { x: a[0], z: a[1], r: a[2] }); });
  wrap(G, 'hazard', function (a) { const e = foeNow(); if (e) play('foe.' + e.type + '.hazard', e, { x: a[0], z: a[1], r: a[2] }); });
  wrap(G, 'bolt', function (a) { const e = foeNow(); if (e) play('foe.' + e.type + '.bolt', e, { x0: a[0], z0: a[1], x1: a[2], z1: a[3] }); });
  wrap(G, 'shock', function (a) { const e = foeNow(); if (e) play('foe.' + e.type + '.shock', e, { x: a[0], z: a[1], r: a[2] }); });
  wrap(G, 'beamMesh', function (a) { const e = foeNow(); if (e) play('foe.' + e.type + '.beam', e, {}); });
  /* 只以精英出場的怪(墨水羽筆偶、光影雙子)自己的瞬移、潑墨也要算;精英詞綴的那一下由精英那一段管 */
  wrap(G, 'puff', function (a) { const e = foeNow(); if (e && (!e.elite || (e.def && e.def.eliteOnly))) play('foe.' + e.type + '.ability', e, { x: a[0], z: a[1] }); });
  /* 敵彈飛行:每 0.06 秒掉一點自己材質的尾巴(GPU 粒子,很便宜) */
  wrap(G, 'poseEnemyShot', function (a) {
    const b = a[0]; if (!b || !b._fx3 || K.low()) return;
    const s = SP[b._fx3]; if (!s) return;
    b._ft = (b._ft || 0) + (a[1] || 0.016); if (b._ft < 0.06) return; b._ft = 0;
    F.as('foe.' + b._fx3 + '.shot', () => X.p({ x: b.x, y: 0.72, z: b.z, vx: -(b.vx || 0) * 0.08, vy: 0.2, vz: -(b.vz || 0) * 0.08, life: 0.35, c: s.e, c1: colOf(s), I: 1.1, size: 0.07, size1: 0.01, shape: s.sh === 'smoke' ? 'dot' : s.sh, drag: 2 }));
  });

  /* ═══════ 精英 ═══════ */
  const GOLD = 0xffc040, GOLDE = 0xfff0b0;
  /* 精英出場:金冠法陣 + 往上衝的金光 + 一圈光環一直跟著 */
  function eliteSpawn(e) {
    K.circle(e.x, e.z, e.r * 2.4, { c: GOLD, e: GOLDE, n: 8, k: 2, runes: '精英王冠威壓強襲', life: 1.3, I: 1.3, spin: 1.6 });
    K.rise(e.x, e.z, e.r * 1.6, { c: GOLDE, c1: GOLD, shape: 'star', size: 0.1, n: 18, up: 3.2, life: 0.9, I: 1.6 });
    K.ring(e.x, e.z, e.r * 3, { c: GOLD, e: GOLDE, I: 1.3 });
    K.glyph('♛', e.x, K.eh(e) + 0.9, e.z, { c: GOLD, e: GOLDE, s: 0.9, life: 1.1, I: 1.6 });
    F.played('elite.spawn');
    eliteAura(e);
    (e.affix || []).forEach(k => { const f = AFF_ON[k]; if (f) { f(e); F.played('elite.' + k); } });
  }
  /* 腳下一圈慢轉的精英光環(一隻一個物件,跟到牠倒下;低畫質沒有) */
  function eliteAura(e) {
    if (K.low()) return;
    const m = X.circleMat({ c: GOLD, e: GOLDE, n: 6, k: 2, rings: 1, I: 0.55, spin: 0.6, runes: '♛✦♛✦♛✦' });
    const mesh = new THREE.Mesh(X.plane(), m); mesh.position.y = 0.06; mesh.renderOrder = 6;
    const s = e.r * 2.6; mesh.scale.set(s, 1, s); m.uniforms.uRev.value = 1;
    const g = new THREE.Group(); g.add(mesh);
    K.follow(e, g, 600, (k, t) => { m.uniforms.uI.value = 0.45 + 0.15 * Math.sin(t * 3); if (e.affix && e.affix.includes('rage') && e._raged) { m.uniforms.uC.value.setHex(0xff4020); } });
  }
  function eliteDeath(g, e) {
    K.ring(g.x, g.z, g.r * 3.2, { c: GOLD, e: GOLDE, I: 1.5 });
    K.burst(g.x, K.eh(g), g.z, { c: GOLDE, c1: GOLD, shape: 'star', n: 26, speed: 4.2, life: 0.8, grav: -1, I: 1.7 });
    K.decal(g.x, g.z, g.r * 2.6, 5, { c: GOLD, e: GOLDE, d: 0x1a1004, life: 2 });
    K.glyph('♛', g.x, K.eh(g) + 0.6, g.z, { c: GOLD, e: GOLDE, s: 1, life: 0.9, grow: 0.4 });
    X.shake && X.shake(0.1);
    F.played('elite.death');
    if (e.affix && e.affix.includes('split')) { F.played('elite.split'); K.gather(g.x, K.eh(g), g.z, 0.5, { c: 0xffffff, c1: spOf(e) ? spOf(e).c : GOLD, n: 12, life: 0.25 }); X.later(0.22, () => { K.burst(g.x, K.eh(g), g.z, { c: 0xfff0f0, c1: 0xff80a0, shape: 'bubble', n: 16, speed: 3, life: 0.5 }); K.ring(g.x, g.z, 1.6, { c: 0xff80a0, e: 0xffffff }); }); }
    if (e.affix && e.affix.includes('bomb')) { F.played('elite.bomb'); fuse(g); }
  }
  /* 爆炸遺言:倒下的地方冒火花引信、符文倒數 1 秒 */
  function fuse(g) {
    for (let i = 0; i < 4; i++) X.later(i * 0.25, () => { K.burst(g.x, 0.4, g.z, { c: 0xffe0a0, c1: 0xff4020, shape: 'ember', n: 6, speed: 1.6, el: 1.2, life: 0.4, I: 1.8 }); K.glyph(['三', '二', '一', '爆'][i], g.x, 1.4, g.z, { c: 0xff6030, e: 0xffe0a0, s: 0.7, life: 0.3, rise: 0.15 }); });
    X.later(1.0, () => { K.cells(g.x, 0.6, g.z, { cell: 'smoke', c: 0x5a3a2a, c1: 0x100806, n: 8, speed: 3, up: 1.6, size: 1.1, grav: -0.5, alpha: 0.6 }); K.decal(g.x, g.z, 2.4, 0, { c: 0x5a2a10, e: 0xff8030, d: 0x100402, life: 2.4 }); });
  }
  function eliteLeech(e) {
    if (!K.th('lc' + e._fid, 0.5)) return;
    F.played('elite.leech');
    const h = X.hero();
    X.trail((t) => { if (t > 0.4 || !K.alive(e)) return null; const k = t / 0.4; return new THREE.Vector3(h.x + (e.x - h.x) * k, 0.9 + Math.sin(k * Math.PI) * 0.6, h.z + (e.z - h.z) * k); }, { w: 0.07, c: 0xc01030, core: 0xff8090, I: 1.6, dur: 0.2, life: 0.6, n: 12 });
    X.later(0.38, () => K.alive(e) && K.burst(e.x, K.eh(e), e.z, { c: 0xff8090, c1: 0xc01030, shape: 'dot', n: 8, speed: 1.2, life: 0.5, grav: -1 }));
  }
  /* 詞綴一上身就看得到的樣子 */
  const AFF_ON = {
    hard: e => { K.frags(e.x, 0.2, e.z, { n: 5, k: 'plate', m: 'stone', mo: { c: 0x8a8070, e: 0xffd070 }, up: 2, speed: 0.6, s: 0.2, life: 0.8, grav: -2 }); K.glyph('堅', e.x, K.eh(e) + 0.5, e.z, { c: 0xb0a080, e: 0xfff0c0, s: 0.6 }); },
    swift: e => { K.ring(e.x, e.z, e.r * 2.2, { c: 0x9ff0c0, e: 0xffffff, I: 0.9, w: 0.04 }); },
    split: e => { K.glyph('裂', e.x, K.eh(e) + 0.5, e.z, { c: 0xff80a0, e: 0xffffff, s: 0.6 }); },
    shield: e => { shieldBubble(e); },
    reflect: e => { },
    leech: e => { K.glyph('吸', e.x, K.eh(e) + 0.5, e.z, { c: 0xc01030, e: 0xff8090, s: 0.6 }); },
    summon: e => { },
    rage: e => { },
    aura: e => { },
    bomb: e => { K.glyph('爆', e.x, K.eh(e) + 0.5, e.z, { c: 0xff6030, e: 0xffe0a0, s: 0.6 }); },
    ward: e => { const c = { fire: 0xff6a20, ice: 0x7fd4ff, thunder: 0x8fb4ff, holy: 0xffe080, dark: 0x9a5cff, wind: 0x9ff0c0, water: 0x4aa8ff, poison: 0x8ad040, phys: 0xffdcae }[(e.resist || [])[(e.resist || []).length - 1]] || 0xd0c0ff; K.shell(e, { c, e: 0xffffff, I: 0.6, k: 1.8, life: 1.4, band: 0.8 }); K.glyph('護', e.x, K.eh(e) + 0.5, e.z, { c, e: 0xffffff, s: 0.6 }); },
    blink: e => { }
  };
  /* 護盾:六角能量泡,盾破的時候碎成光片 */
  function shieldBubble(e) {
    const it = K.shell(e, { c: 0x60a0ff, e: 0xd8f0ff, I: 0.75, k: 1.7, life: 600, hold: 0.999, band: 0.9, pulse: 2.4, ns: 5,
      upd: (k, t, s, m) => { if (!(e.shield > 0)) { m.uniforms.uA.value = 0; if (!e._shBroke) { e._shBroke = true; F.played('elite.shield'); K.burst(e.x, K.eh(e), e.z, { c: 0xd8f0ff, c1: 0x60a0ff, shape: 'shard', n: 22, speed: 4, life: 0.6, I: 1.8 }); K.ring(e.x, e.z, e.r * 2.6, { c: 0x60a0ff, e: 0xffffff, I: 1.4 }); } } } });
    return it;
  }
  /* 詞綴的時機:比較 eliteTick 前後的狀態 */
  if (typeof ArcCombat !== 'undefined' && ArcCombat.eliteTick) {
    const et0 = ArcCombat.eliteTick;
    ArcCombat.eliteTick = function (g, e) {
      const s0 = e.slam, refl = e.reflOn, sum = e.sumCd, aur = e.auraCd, rg = e._raged;
      const r = et0.apply(this, arguments);
      if (F.on) try {
        const has = k => e.affix && e.affix.includes(k);
        /* 精英共用的蓄力砸地:開始蓄力 → 聚能、裂紋;砸下去 → 碎石、衝擊 */
        if (!s0 && e.slam) { F.played('elite.slam'); K.gather(e.x, K.eh(e), e.z, e.slam.r, { c: 0xffd0a0, c1: 0xff5a3a, shape: 'spark', n: 20, life: 0.9, I: 1.2 }); if (!K.low()) K.decal(e.x, e.z, e.slam.r, 0, { c: 0x5a2a10, e: 0xff7040, d: 0x100402, life: 1.4, I: 0.6, hold: 0.85 }); }
        if (s0 && !e.slam) { F.played('elite.slam'); K.frags(e.x, 0.15, e.z, { n: 8, k: 'rock', m: 'stone', mo: { c: 0x6a5040, e: 0xff7040 }, up: 4, speed: s0.r * 1.4, s: 0.2, life: 1.1 }); K.cells(e.x, 0.4, e.z, { cell: 'smoke', c: 0xa08a70, c1: 0x3a3028, n: 8, speed: s0.r * 1.2, up: 0.6, size: 1, grav: -0.2, alpha: 0.55 }); }
        if (has('reflect') && e.reflOn !== refl && e.reflOn > g.time) { F.played('elite.reflect'); mirror(e); }
        if (has('summon') && sum != null && e.sumCd > sum + 1) { F.played('elite.summon'); K.circle(e.x, e.z, 2.2, { c: 0x9a5cff, e: 0xe8d8ff, n: 5, k: 2, runes: '召喚亡靈群集', life: 1.2, I: 1.2, spin: -1.4 }); K.rise(e.x, e.z, 1.8, { c: 0xe8d8ff, c1: 0x9a5cff, shape: 'smoke', size: 0.2, n: 14, up: 2 }); }
        if (has('aura') && aur != null && e.auraCd > aur + 0.5) { F.played('elite.aura'); K.ring(e.x, e.z, 3.5 + e.r, { c: 0x40d070, e: 0xd0ffd8, I: 0.9, w: 0.05, life: 0.8 }); K.rise(e.x, e.z, 2.6, { c: 0xd0ffd8, c1: 0x40d070, shape: 'dot', size: 0.06, n: 10, up: 1.2 }); }
        if (has('rage') && !rg && e._raged) { F.played('elite.rage'); K.shell(e, { c: 0xff3010, e: 0xffd0a0, I: 1, k: 1.6, life: 1.2 }); K.burst(e.x, K.eh(e), e.z, { c: 0xffd0a0, c1: 0xff3010, shape: 'ember', n: 24, speed: 3.6, life: 0.7, grav: -2, I: 1.8 }); K.glyph('怒', e.x, K.eh(e) + 0.8, e.z, { c: 0xff3010, e: 0xffe0a0, s: 0.9, life: 1 }); }
        if (has('rage') && e._raged && K.th('rg' + e._fid, 0.5)) K.cells(e.x, K.eh(e) + 0.3, e.z, { cell: 'smoke', c: 0xff8060, c1: 0x401008, n: 2, speed: 0.4, up: 1.6, size: 0.5, grav: -0.8, alpha: 0.45 });
        if (has('swift') && (Math.abs(e.vx || 0) + Math.abs(e.vz || 0) > 0.5 || e.charging) && K.th('sw' + (e._fid || (e._fid = (R() * 1e9) | 0)), 0.12) && !K.low()) X.p({ x: e.x, y: K.eh(e), z: e.z, vx: 0, vy: 0.2, vz: 0, life: 0.4, c: 0xd0fff0, c1: 0x40c090, I: 0.9, size: 0.3, size1: 0.02, shape: 'smoke' });
      } catch (er) { }
      return r;
    };
    /* 閃現:原地留一個影子,落點冒出來 */
    const bh0 = ArcCombat.blinkHit;
    ArcCombat.blinkHit = function (g, e) {
      const x0 = e.x, z0 = e.z; const r = bh0.apply(this, arguments);
      if (F.on) try { if (e.x !== x0 || e.z !== z0) { F.played('elite.blink'); K.gather(x0, K.eh(e), z0, 0.3, { c: 0xc0a0ff, c1: 0x2a1040, shape: 'smoke', size: 0.3, n: 12, life: 0.25 }); K.decal(x0, z0, e.r * 1.8, 4, { c: 0x6a4aaa, e: 0xd8c0ff, d: 0, life: 1 }); K.burst(e.x, K.eh(e), e.z, { c: 0xd8c0ff, c1: 0x6a4aaa, shape: 'smoke', n: 16, speed: 2.4, life: 0.5, size: 0.22 }); K.ring(e.x, e.z, e.r * 2.2, { c: 0xa080ff, e: 0xffffff, I: 1 }); } } catch (er) { }
      return r;
    };
  }
  /* 反射:身上轉一圈鏡面碎片 1 秒 */
  function mirror(e) {
    if (K.low() || !K.budget(1)) { K.ring(e.x, e.z, e.r * 2, { c: 0xe0e8ff, e: 0xffffff }); return; }
    const g = new THREE.Group(), mat = K.mat('glass', { c: 0xc8d8f0, e: 0xffffff, a: 0.75 }), gk = geo('plate');
    const n = 8, L = [];
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(gk, mat); m.scale.set(0.32, 0.5, 0.05); g.add(m); L.push(m); }
    K.follow(e, g, 1.1, (k, t) => { L.forEach((m, i) => { const a = i / n * TAU + t * 3; m.position.set(Math.sin(a) * e.r * 1.5, K.eh(e) + Math.sin(a * 2 + t * 4) * 0.15, Math.cos(a) * e.r * 1.5); m.rotation.y = a; m.scale.setScalar(1); m.scale.set(0.32 * X.ease.back(X.seg(t, 0, 0.2)) * (1 - X.seg(k, 0.8, 1)), 0.5, 0.05); }); });
    K.ring(e.x, e.z, e.r * 2.2, { c: 0xe0e8ff, e: 0xffffff, I: 1.2 });
  }

  /* ═══════ 登記(id 跟特效庫的項目一樣) ═══════ */
  const foeIds = [];
  Object.keys(SP).forEach(k => {
    const s = SP[k];
    foeIds.push(['foe.' + k + '.spawn', SPAWN[s.spawn]], ['foe.' + k + '.death', DIE[s.die]], ['foe.' + k + '.hit', 1]);
    Object.keys(ACT).forEach(a => foeIds.push(['foe.' + k + '.' + a, ACT[a]]));
  });
  const DESC = {
    spawn: '照這種怪的材質冒出來(霧聚形、骨屑、岩層裂、咒印、菇芽、冰晶、岩漿、影縫、氣泡、水花、齒輪、根鬚、雲團、風痕、書頁、墨跡、稜鏡、光影)',
    death: '照這種怪的材質消散(靈光、碎骨、碎石揚塵、咒文、孢子、碎冰、岩漿冷卻、影爆、泡破、螺殼、齒輪火花、花瓣、雨雲、落羽、書頁、墨跡、七彩碎晶)',
    hit: '被打到噴這種怪自己的碎屑(往打過來的反方向),同一隻 0.14 秒一次',
    tele: '預告圈出現時,在怪身上聚自己顏色的能量(爆裂菇菇傘鼓脹、雷雲劈啪、食人花葉子、墨跡)', lunge: '衝鋒預告線沿路裂開/結霜/起風,身上聚能', shot: '槍口那一下是自己的材質,子彈一路掉自己的尾巴',
    blast: '爆裂菇與孢子蟾蜍的蕈狀孢子雲、影刺客的影爆', hazard: '熔岩泡、孢子霧、墨跡', bolt: '落雷點的火花、雨滴、星塵地印', shock: '落地衝擊的碎石與孢子霧', beam: '光影雙子連線兩端的星光', ability: '影刺客瞬移的影縫、霧魂撲擊的霧', attack: '貼身打到主角時,咬痕方向噴自己的碎屑'
  };
  foeIds.forEach(([id, f]) => { const fn = f === 1 ? null : (G0, c) => { const e = (c && c.e) || foeNow(); if (e) play(id, e, c || {}); }; F.def(id, DESC[id.split('.')[2]] || '', fn); });
  F.def('elite.spawn', '金冠法陣、往上衝的金光、王冠字,腳下一圈精英光環跟到牠倒下', (g, c) => c && c.e && eliteSpawn(c.e));
  F.def('elite.death', '金色衝擊環、星光爆散、星塵地印、王冠字放大散去', (g, c) => c && c.e && eliteDeath(c.e, c.e));
  F.def('elite.slam', '蓄力:往身上聚的火光 + 地面裂紋;砸下:碎石飛濺、揚塵');
  F.def('elite.hard', '上身時石板浮起;被打時掉石片');
  F.def('elite.swift', '上身一圈風環;移動時拖一道風痕');
  F.def('elite.split', '倒下時先往中心縮一下,再分裂成粉紅泡泡爆開');
  F.def('elite.shield', '六角能量泡一直罩著,盾破時碎成光片');
  F.def('elite.reflect', '反射的那一秒身上轉一圈鏡面碎片');
  F.def('elite.leech', '打到主角時一條紅色血線吸回去');
  F.def('elite.summon', '召喚時腳下紫色召喚陣、亡靈霧往上冒');
  F.def('elite.rage', '血量低於 30% 一次爆發:紅色能量殼、火星、「怒」字;之後身上一直冒熱氣');
  F.def('elite.aura', '每次治療一圈綠色光環往外、光點往上飄');
  F.def('elite.bomb', '倒下後引信火花、符文倒數三二一,爆完留焦痕');
  F.def('elite.ward', '上身時一層多出來那種抗性顏色的護體殼');
  F.def('elite.blink', '原地留一個影縫,落點影霧爆開、一圈光環');
});
