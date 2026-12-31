/* ============================================
   地下城 · 特效 3.0 · 遺物(特效庫 vfx-library 0.90 起)
   ────────────────────────────────────────────
   以前:遺物發動只有畫面角落的圖示閃一下(ArcUI.relicPing),拿到遺物腳下一道光柱(relic_gain)。
   場上看不出「哪一件遺物剛剛做了事」。

   新版:每一件遺物有自己的「遺物徽章」—— 用遺物自己的圖示畫在一枚徽章上,
   外框依稀有度換材質(銅 → 銀 → 金 → 幻彩),內面依所屬換顏色與符文(通用、盧恩、塔羅牌框、易經、占星、天干、煉金)。
     · 發動:徽章翻出來浮在主角頭上,再化成光點收進身體;依遺物說明的意思加一個專屬動作
       (護盾 → 六角殼、回復 → 綠色愛心往上飄、子彈 → 往前噴、暴擊 → 金星、金幣 → 金環、擊敗 → 靈魂、
        雷電 → 小閃電、火 → 火星、冰 → 冰晶、毒 → 泡泡、無敵 → 金色光罩、抽牌 → 卡片、召喚 → 環繞軌道…)
     · 稀有度越高層數越多:銀多一圈地面環;金多腳下符文法陣與星芒;幻彩(頂級)背後展開一對光羽、星影環繞。
     · 拿到 / 升級:徽章從天上落下 + 光柱 + 法陣;升級頭上出現 Ⅱ / Ⅲ;升到頂級是一整套典藏演出。
     · 連鎖:0.3 秒內有兩件不同的遺物發動,兩枚徽章之間連一道光(特效庫「特殊連鎖及組合效果」)。
   效能:只改長相、不碰發動判定與數值。每件遺物最多 0.45 秒一次(只改屬性的被動 1.6 秒一次),
   被省下來的次數併進下一次(徽章大一點),同一時間最多 5 枚。低畫質只留徽章與最主要的一個動作。
============================================ */
arcVfx2Defer(function () {
  const F = typeof ArcFx3 !== 'undefined' ? ArcFx3 : null, X = typeof ArcDirector !== 'undefined' ? ArcDirector.X : null;
  if (!F || !F.on || !X || !F.K || typeof THREE === 'undefined') return;
  const K = F.K, G = ArcGame, V = ArcVfx, TAU = Math.PI * 2, R = Math.random;

  /* 所屬的樣子:內面顏色、亮色、地面法陣的符文 */
  const POOL = {
    gen:     { c: 0xffd27a, e: 0xfff6d8, in0: '#3a2a10', in1: '#120a04', runes: '✦✧✦✧✦✧✦✧', zh: '通用' },
    rune:    { c: 0x5ab8ff, e: 0xe0f4ff, in0: '#0e2a48', in1: '#040a16', runes: 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾ', zh: '盧恩符文' },
    tarot:   { c: 0xd8a0ff, e: 0xfbeaff, in0: '#2e1446', in1: '#0c0414', runes: 'ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩ', zh: '塔羅牌', card: true },
    iching:  { c: 0x8ee0b0, e: 0xeafff2, in0: '#0e3424', in1: '#030e08', runes: '☰☱☲☳☴☵☶☷', zh: '易經' },
    astro:   { c: 0x8aa0ff, e: 0xe8ecff, in0: '#141e4a', in1: '#04060e', runes: '♈♉♊♋♌♍♎♏♐♑♒♓', zh: '西洋占星' },
    ganzhi:  { c: 0xffa860, e: 0xfff0e0, in0: '#3e1c08', in1: '#100602', runes: '甲乙丙丁戊己庚辛壬癸', zh: '天干地支' },
    alchemy: { c: 0x9cff7a, e: 0xf0ffe8, in0: '#183a10', in1: '#050e03', runes: '☿♀♁♂♃♄☉☽', zh: '煉金術' }
  };
  const poolOf = d => POOL[d && d.pool] || POOL.gen;
  const TIERC = { 1: 0xe6a464, 2: 0xd6e6ff, 3: 0xffd060, 4: 0xd7a2ff };
  const tierOf = R0 => { try { return R0 ? arcRelicTier(R0.def, R0.lv) : 1; } catch (e) { return 1; } };
  const defOf = id => (typeof ARC_RELICS !== 'undefined' ? ARC_RELICS.find(d => d.id === id) : null);

  /* ── 遺物說明 → 專屬動作 ── */
  const MOTIFS = [
    ['invuln', /無敵/], ['shield', /護盾|Armor|護甲|格擋|減傷/], ['heal', /回復|回血|治療|吸血|補血/],
    ['kill', /擊敗|擊殺/], ['crit', /暴擊|爆擊|會心/], ['gold', /金幣|金錢|商店/], ['summon', /召喚|分身|環繞|守護靈/],
    ['thunder', /雷|電|閃電/], ['fire', /火|燃燒|灼|焰/], ['ice', /冰|凍|寒|霜/], ['poison', /毒|腐蝕|酸/],
    ['shot', /子彈|飛彈|月刃|發射|彈出|飛刀|箭|射/], ['boom', /爆炸|爆裂|衝擊|震/], ['speed', /速度|衝刺|閃避|位移|移動/],
    ['energy', /能量|抽牌|手牌|卡牌|費用/]
  ];
  const motifOf = d => { const t = (d && (d.text || '')) + ' ' + (d && d.name || ''); for (const [k, re] of MOTIFS) if (re.test(t)) return k; return 'spark'; };

  /* ── 徽章貼圖(每件遺物一張,快取) ── */
  const TEX = new Map();
  function medalTex(d, tier) {
    const key = (d ? d.id : '?') + ':' + tier;
    if (TEX.has(key)) return TEX.get(key);
    const S = 160, cv = document.createElement('canvas'); cv.width = cv.height = S;
    const g = cv.getContext('2d'), P = poolOf(d), c = S / 2;
    const rim = g.createLinearGradient(0, 0, S, S);
    const RIM = { 1: ['#ffd2a0', '#b06a30', '#5a2e10'], 2: ['#ffffff', '#a8b8cc', '#4a5a70'], 3: ['#fff4b0', '#e0a830', '#7a4a08'] }[Math.min(3, tier)];
    if (tier >= 4) ['#ffb0e0', '#b0a0ff', '#80e0ff', '#a0ffc0', '#fff0a0', '#ffb0e0'].forEach((s, i, a) => rim.addColorStop(i / (a.length - 1), s));
    else { rim.addColorStop(0, RIM[0]); rim.addColorStop(0.5, RIM[1]); rim.addColorStop(1, RIM[2]); }
    const shape = (r) => {
      g.beginPath();
      if (P.card) { const w = r * 0.78, h = r, q = r * 0.16; g.moveTo(c - w + q, c - h); g.lineTo(c + w - q, c - h); g.quadraticCurveTo(c + w, c - h, c + w, c - h + q); g.lineTo(c + w, c + h - q); g.quadraticCurveTo(c + w, c + h, c + w - q, c + h); g.lineTo(c - w + q, c + h); g.quadraticCurveTo(c - w, c + h, c - w, c + h - q); g.lineTo(c - w, c - h + q); g.quadraticCurveTo(c - w, c - h, c - w + q, c - h); }
      else g.arc(c, c, r, 0, TAU);
      g.closePath();
    };
    /* 外框 */
    shape(76); g.fillStyle = rim; g.fill();
    g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,0.45)'; g.stroke();
    /* 外框刻痕(稀有度越高越多) */
    if (!P.card) { const n = [0, 12, 16, 24, 32][tier] || 16; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2; for (let i = 0; i < n; i++) { const a = i / n * TAU; g.beginPath(); g.moveTo(c + Math.cos(a) * 70, c + Math.sin(a) * 70); g.lineTo(c + Math.cos(a) * 75, c + Math.sin(a) * 75); g.stroke(); } }
    /* 內面琺瑯 */
    const en = g.createRadialGradient(c, c - 14, 6, c, c, 64); en.addColorStop(0, P.in0); en.addColorStop(1, P.in1);
    shape(62); g.fillStyle = en; g.fill();
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.25)'; g.stroke();
    /* 內圈符文 */
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.font = '13px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (!P.card) { const rs = [...P.runes]; for (let i = 0; i < rs.length; i++) { const a = i / rs.length * TAU - Math.PI / 2; g.fillText(rs[i], c + Math.cos(a) * 52, c + Math.sin(a) * 52); } }
    /* 遺物自己的圖示 */
    g.font = '62px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    g.fillStyle = '#ffffff'; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 6;
    g.fillText((d && d.icon) || '✦', c, c + 4);
    g.shadowBlur = 0;
    /* 上緣高光 */
    const hl = g.createLinearGradient(0, c - 70, 0, c);
    hl.addColorStop(0, 'rgba(255,255,255,0.35)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    shape(60); g.save(); g.clip(); g.fillStyle = hl; g.fillRect(0, c - 70, S, 62); g.restore();
    const t = new THREE.CanvasTexture(cv);
    if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
    TEX.set(key, t);
    return t;
  }
  const PLANE = new THREE.PlaneGeometry(1, 1); PLANE.userData.shared = true;
  let glowTex = null;
  const glowMap = () => glowTex || (glowTex = (V.tex && V.tex('glow')) || null);

  /* ── 主角頭上的位置(最多 5 枚,輪流放) ── */
  const SLOTS = [[0, 0], [-0.95, -0.15], [0.95, -0.15], [-0.55, 0.55], [0.55, 0.55]];
  const live = [];  // { id, it, x, y, z, t }
  function slotPos(id) {
    const p = G.p; if (!p) return null;
    for (let i = live.length - 1; i >= 0; i--) if (live[i].dead()) live.splice(i, 1);
    const used = new Set(live.map(l => l.slot));
    let s = 0; while (used.has(s) && s < SLOTS.length - 1) s++;
    return { s, dx: SLOTS[s][0], dy: SLOTS[s][1] };
  }
  const camQ = () => G.camera && G.camera.quaternion;

  /* 一枚徽章:翻出來 → 浮著 → 化成光點收進主角 */
  function medal(d, tier, o) {
    const p = G.p; if (!p || !K.budget(2)) return null;
    const sl = slotPos(d.id); if (!sl) return null;
    const P = poolOf(d), tc = TIERC[tier] || P.c;
    const life = o.life, S0 = o.s;
    const m = new THREE.MeshBasicMaterial({ map: medalTex(d, tier), transparent: true, depthWrite: false, depthTest: false, opacity: 0 });
    const mesh = new THREE.Mesh(PLANE, m); mesh.renderOrder = 60;
    const grp = new THREE.Group(); grp.add(mesh);
    let halo = null;
    if (glowMap()) {
      const hm = new THREE.SpriteMaterial({ map: glowMap(), color: tier >= 4 ? P.e : tc, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0 });
      halo = new THREE.Sprite(hm); halo.renderOrder = 59; grp.add(halo);
    }
    const rec = { id: d.id, slot: sl.s, x: p.x, y: 0, z: p.z, born: K.now() };
    const q = new THREE.Quaternion(), yAxis = new THREE.Vector3(0, 1, 0), qq = new THREE.Quaternion();
    const it = X.put(grp, life, (k, t) => {
      const pp = G.p || p, out = X.seg(k, 0.72, 1), fall = o.drop ? 1 - X.ease.out(X.seg(t, 0, 0.5)) : 0;
      const x = pp.x + sl.dx * (1 - out), y = 2.55 + sl.dy + (o.drop ? fall * 5 : 0.35 * X.ease.out(X.seg(t, 0, 0.3))) - out * 1.5, z = pp.z;
      grp.position.set(x, y, z);
      rec.x = x; rec.y = y; rec.z = z;
      const cq = camQ(); if (cq) grp.quaternion.copy(cq);
      /* 翻面:一開始轉一整圈(像硬幣翻出來),之後慢慢擺 */
      const flip = (1 - X.ease.out(X.seg(t, 0, o.drop ? 0.9 : 0.4))) * TAU * (o.drop ? 2 : 1) + Math.sin(t * 2.4) * 0.18;
      qq.setFromAxisAngle(yAxis, flip); mesh.quaternion.copy(qq);
      const sc = S0 * X.ease.back(X.seg(t, 0, 0.2)) * (1 - 0.75 * X.ease.inQ(out));
      mesh.scale.setScalar(Math.max(0.001, sc));
      m.opacity = Math.min(1, t / 0.08) * (1 - out);
      if (halo) { halo.scale.setScalar(sc * (1.9 + 0.25 * Math.sin(t * 9))); halo.material.opacity = 0.55 * Math.min(1, t / 0.1) * (1 - out); }
    });
    if (!it || it.dead) return null;
    rec.dead = () => it.t > it.life;
    live.push(rec);
    /* 收進主角的那一下:光點往身上落 */
    X.later(life * 0.74, () => { const pp = G.p; if (!pp) return; K.burst(rec.x, rec.y, rec.z, { c: P.e, c1: tc, shape: tier >= 3 ? 'star' : 'spark', n: 8 + tier * 3, speed: 2.2, life: 0.35, I: 1.6, grav: 7 }); });
    return rec;
  }

  /* ── 每一種意思的專屬動作(在主角身上) ── */
  const ACT = {
    shield: (p, P, c, big) => { K.shell(p, { c: 0x6ab8ff, e: 0xe8f6ff, I: 0.9, k: 2.3 * big, life: 0.9, band: 0.5, ns: 6 }); K.ring(p.x, p.z, 1.3 * big, { c: 0x6ab8ff, e: 0xffffff, I: 1.2 }); },
    invuln: (p, P, c, big) => { K.shell(p, { c: 0xffd060, e: 0xfff8e0, I: 1.1, k: 2.8 * big, life: 1.3, band: 0.6, ns: 4, pulse: 10 }); K.rise(p.x, p.z, 1.2, { c: 0xfff4c0, c1: 0xffc040, shape: 'star', n: 14, up: 2.2 }); },
    heal: (p, P, c, big) => { K.cells(p.x, 0.8, p.z, { cell: 'heart', c: 0x8affa8, c1: 0x30c060, n: 6 * big, speed: 0.8, up: 2.2, size: 0.32, grav: -1.2, jit: 0.8, life: 1 }); K.rise(p.x, p.z, 1, { c: 0xd8ffe0, c1: 0x40d070, shape: 'dot', n: 12, up: 2 }); },
    kill: (p, P, c, big) => { K.cells(p.x, 1.2, p.z, { cell: 'wisp', c: 0xd8c0ff, c1: 0x6a40c0, n: 5 * big, speed: 1.2, up: 1.4, size: 0.4, grav: -0.8, jit: 1.2, life: 0.9, add: true }); },
    crit: (p, P, c, big, at) => { K.burst(at.x, at.y, at.z, { c: 0xfff6c0, c1: 0xffb020, shape: 'star', n: 14 * big, speed: 4, life: 0.5, I: 2, size: 0.11 }); },
    gold: (p, P, c, big, at) => { K.burst(at.x, at.y, at.z, { c: 0xfff0a0, c1: 0xe0a020, shape: 'ring', n: 10 * big, speed: 2.6, life: 0.7, I: 1.6, grav: 6, size: 0.1 }); },
    summon: (p, P, c, big) => { if (!K.low() && X.orbits && K.budget(1)) X.orbits(p.x, 1.1, p.z, { n: 2, r: 1.1 * big, c, e: P.e, life: 1.1, I: 1.4 }); },
    thunder: (p, P, c, big, at) => { if (!X.bolt || !K.budget(1)) return; for (let i = 0; i < (K.low() ? 1 : 2); i++) { const a = R() * TAU; X.bolt(new THREE.Vector3(at.x, at.y, at.z), new THREE.Vector3(p.x + Math.sin(a) * 0.9, 0.2, p.z + Math.cos(a) * 0.9), { c: 0x7ab8ff, core: 0xffffff, w: 0.06, life: 0.25, branches: 1 }); } },
    fire: (p, P, c, big) => { K.burst(p.x, 0.6, p.z, { c: 0xffd8a0, c1: 0xff5020, shape: 'ember', n: 16 * big, speed: 2.4, life: 0.7, grav: -3, I: 1.8 }); },
    ice: (p, P, c, big) => { K.burst(p.x, 0.8, p.z, { c: 0xf0fcff, c1: 0x60c8ff, shape: 'shard', n: 14 * big, speed: 3, life: 0.6, I: 1.6, grav: 3 }); },
    poison: (p, P, c, big) => { K.burst(p.x, 0.6, p.z, { c: 0xe0ffd0, c1: 0x60d040, shape: 'bubble', n: 12 * big, speed: 1.6, life: 0.9, grav: -1.5, I: 1.3 }); },
    shot: (p, P, c, big, at) => { const a = (p.face != null ? p.face : (p.ang || 0)); K.burst(at.x, at.y, at.z, { c: P.e, c1: c, shape: 'spark', n: 12 * big, speed: 6, a, spread: 0.7, el: 0.1, life: 0.35, I: 2, stretch: 1.6 }); },
    boom: (p, P, c, big) => { K.ring(p.x, p.z, 2 * big, { c, e: P.e, I: 1.5, w: 0.08 }); },
    speed: (p, P, c, big) => { K.burst(p.x, 0.5, p.z, { c: 0xffffff, c1: c, shape: 'spark', n: 12 * big, speed: 5, el: 0, life: 0.3, I: 1.4, stretch: 2.4 }); },
    energy: (p, P, c, big) => { K.cells(p.x, 1, p.z, { cell: 'card', c: P.e, c1: c, n: 4 * big, speed: 1.2, up: 2, size: 0.4, grav: -0.5, jit: 0.8, life: 0.9, add: true }); },
    spark: (p, P, c, big, at) => { K.burst(at.x, at.y, at.z, { c: P.e, c1: c, shape: 'spark', n: 10 * big, speed: 3, life: 0.4, I: 1.6 }); }
  };

  /* 稀有度加的層:銀 → 地面環、金 → 腳下符文法陣 + 星芒、幻彩 → 光羽 + 星影 */
  function tierLayers(d, tier, rec, P, c, big) {
    const p = G.p; if (!p || K.low()) return;
    if (tier >= 2) K.ring(p.x, p.z, 1.1 * big, { c, e: P.e, I: 1, w: 0.04, life: 0.5 });
    if (tier >= 3) { K.circle(p.x, p.z, 1.5 * big, { c: P.c, e: P.e, n: 6, k: 2, rings: 2, runes: P.runes, life: 0.9, I: 0.9, spin: 1.3 }); K.burst(rec.x, rec.y, rec.z, { c: 0xffffff, c1: c, shape: 'star', n: 8, speed: 2.2, life: 0.45, I: 2, size: 0.12 }); }
    if (tier >= 4) { wings(rec, P, big, 1.4); if (X.orbits && K.budget(1)) X.orbits(p.x, 1.2, p.z, { n: 3, r: 1.3, c: 0xd7a2ff, e: 0xffffff, life: 1.3, I: 1.6 }); }
  }
  /* 一對光羽,在徽章後面(離鏡頭遠的那一邊)展開 */
  function wings(rec, P, big, life) {
    if (!X.wings || !K.budget(1)) return;
    const w = X.wings({ c: P.c, e: 0xffffff, I: 1.5, n: K.high() ? 11 : 8, span: 2.4 * big }); w.userData.mats = [w.mat];
    X.put(w, life, (k, t) => { w.position.set(rec.x, rec.y - 0.15, rec.z - 0.25); X.faceCam(w); const op = X.ease.out(X.seg(t, 0, 0.35)); w.flap(0.25 + Math.sin(t * 6) * 0.2 * op, (1 - op) * 1.3); w.mat.uniforms.uA.value = op * (1 - X.seg(k, 0.7, 1)); });
  }

  /* ── 發動 ── */
  const last = new Map(), owed = new Map();
  let lastAny = null;
  function fire(id, hook, quiet) {
    const d = defOf(id), p = G.p; if (!d || !p || !F.on) return;
    const R0 = G.ownedRelic ? G.ownedRelic(id) : null, tier = tierOf(R0) || d.rarity || 1;
    const t = K.now(), gap = quiet ? 1.6 : tier >= 4 ? 0.35 : 0.45, l = last.get(id);
    if (l != null && t - l < gap && t >= l) { owed.set(id, (owed.get(id) || 0) + 1); return; }
    last.set(id, t);
    const extra = owed.get(id) || 0; owed.delete(id);
    const P = poolOf(d), c = TIERC[tier] || P.c, big = Math.min(1.5, 1 + extra * 0.06);
    const id3 = 'relic.' + id + '.' + (hook || 'direct');
    /* 特效 3.1(04w5~):這件遺物有自己的演出就用它的,不畫徽章 */
    if (K.relicOwn) { let own = false; F.as(id3, () => { own = K.relicOwn(id, 'fire', { d, id, hook: hook || 'direct', tier, lv: R0 ? R0.lv : 1, big, quiet, a0: argNow[0], a1: argNow[1], a2: argNow[2] }); if (own) F.played(id3); }); if (own) { lastAny = null; return; } }
    F.as(id3, () => {
      const rec = medal(d, tier, { life: quiet ? 0.75 : [0, 0.95, 1.1, 1.35, 1.8][tier] || 1, s: (quiet ? 0.5 : 0.62 + tier * 0.05) * big });
      if (!rec) return;
      if (!quiet) { const f = ACT[motifOf(d)] || ACT.spark; f(p, P, c, big, rec); tierLayers(d, tier, rec, P, c, big); }
      F.played(id3);
      /* 連鎖:另一件遺物剛剛也發動了,兩枚徽章之間連一道光 */
      if (lastAny && lastAny.id !== id && t - lastAny.t < 0.3 && t >= lastAny.t && lastAny.rec && !lastAny.rec.dead() && X.bolt && !K.low() && K.budget(1)) {
        const a = lastAny.rec, b = rec;
        F.as('chain.relics', () => {
          X.later(0.12, () => X.bolt(new THREE.Vector3(a.x, a.y, a.z), new THREE.Vector3(b.x, b.y, b.z), { c: 0xffe0a0, core: 0xffffff, w: 0.05, life: 0.4, branches: 0, jag: 0.15 }));
          K.burst((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, { c: 0xffffff, c1: 0xffd060, shape: 'star', n: 6, speed: 1.6, life: 0.4, I: 2 });
          F.played('chain.relics');
        });
      }
      lastAny = { id, t, rec };
    });
  }

  /* ── 拿到 / 升級 / 升到頂級 ── */
  function gain(id, lv0) {
    const d = defOf(id), p = G.p; if (!d || !p || !F.on || K.relicMute) return;
    const R0 = G.ownedRelic(id), lv = R0 ? R0.lv : 0, tier = tierOf(R0) || d.rarity || 1, P = poolOf(d), c = TIERC[tier] || P.c;
    const peak = d.up && lv >= 3 && lv0 != null && lv0 < 3, up = lv0 != null && lv > lv0;
    const id3 = 'relic.' + id + (peak ? '.peak' : '.get');
    if (K.relicOwn) { let own = false; F.as(id3, () => { own = K.relicOwn(id, 'get', { d, id, hook: 'get', tier, lv, big: 1, peak, up, a0: null }); if (own) F.played(id3); }); if (own) return; }
    F.as(id3, () => {
      const rec = medal(d, tier, { life: peak ? 2.6 : 2, s: peak ? 1.05 : 0.9, drop: true });
      if (!rec) return;
      if (K.budget(1)) X.pillar(p.x, p.z, 0.55, 7, { c, e: P.e, I: 0.8, life: 1.1, grow: 0.25, top: 0.55, core: 0.2 });
      X.later(0.5, () => {
        const pp = G.p || p;
        K.ring(pp.x, pp.z, 2.4, { c, e: P.e, I: 1.6, w: 0.08, life: 0.6 });
        K.circle(pp.x, pp.z, 2, { c: P.c, e: P.e, n: 8, k: 2, rings: tier >= 3 ? 3 : 2, runes: P.runes, life: 1.4, I: 1.1, spin: 1 });
        K.burst(rec.x, rec.y, rec.z, { c: 0xffffff, c1: c, shape: 'star', n: 10 + tier * 4, speed: 3, life: 0.6, I: 2, size: 0.12 });
        if (up || peak) K.glyph(lv >= 3 ? 'Ⅲ' : 'Ⅱ', rec.x + 0.9, rec.y + 0.4, rec.z, { c, e: 0xffffff, s: 0.7, life: 1.1, rise: 0.4, I: 1.6 });
        const f = ACT[motifOf(d)]; if (f && !K.low()) f(pp, P, c, 1, rec);
      });
      if (tier >= 4 && !K.low()) {
        X.later(0.45, () => wings(rec, P, peak ? 1.5 : 1.15, peak ? 2 : 1.4));
        if (peak) X.later(0.6, () => {
          const pp = G.p || p;
          if (X.orbits && K.budget(1)) X.orbits(pp.x, 1.3, pp.z, { n: 3, r: 1.6, c: 0xd7a2ff, e: 0xffffff, life: 1.8, I: 1.8 });
          K.circle(pp.x, pp.z, 3, { c: 0xd7a2ff, e: 0xffffff, n: 12, k: 3, rings: 3, runes: P.runes, life: 1.8, I: 1.2, spin: -0.9 });
          K.rise(pp.x, pp.z, 2.6, { c: 0xffffff, c1: 0xd7a2ff, shape: 'star', n: 30, up: 1.4, life: 1.6, size: 0.08 });
        });
      }
      F.played(id3);
    });
  }

  /* ── 掛勾 ── */
  let hookNow = null, argNow = [];
  /* 不在 emit 裡、由招式程式直接叫的那幾件:算回牠自己的時機 */
  const LATE = { liCore: 'ember', kanVase: 'onShoot', gzKeRing: 'onCast' };
  const emit0 = G.emit;
  G.emit = function (hook, a, b, c) { const h0 = hookNow, g0 = argNow; hookNow = hook; argNow = [a, b, c]; try { return emit0.apply(this, arguments); } finally { hookNow = h0; argNow = g0; } };
  const rf0 = G.relicFired;
  G.relicFired = function (id, quiet) { const r = rf0.apply(this, arguments); try { fire(id, hookNow || LATE[id], quiet); } catch (er) { if (F.errs.length < 20) F.errs.push('relic ' + id + ': ' + ((er && er.message) || er)); } return r; };
  const ar0 = G.addRelic;
  G.addRelic = function (id) {
    const R0 = this.ownedRelic ? this.ownedRelic(id) : null, lv0 = R0 ? R0.lv : null;
    const r = ar0.apply(this, arguments);
    try { if (this.p && this.running !== false) gain(id, lv0); } catch (er) { if (F.errs.length < 20) F.errs.push('relic get ' + id + ': ' + ((er && er.message) || er)); }
    return r;
  };

  /* ── 登記 ── */
  const MZ = { invuln: '金色光罩', shield: '六角護盾殼', heal: '綠色愛心往上飄', kill: '靈魂往上飄', crit: '金星迸裂', gold: '金環灑落', summon: '環繞軌道', thunder: '小閃電劈下', fire: '火星', ice: '冰晶', poison: '毒泡泡', shot: '往前噴的光', boom: '腳下衝擊環', speed: '風痕', energy: '卡片往上飄', spark: '星點' };
  const TZ = { 1: '銅框', 2: '銀框 + 地面環', 3: '金框 + 腳下符文法陣 + 星芒', 4: '幻彩框 + 光羽 + 星影環繞' };
  (typeof ARC_RELICS !== 'undefined' ? ARC_RELICS : []).forEach(d => {
    const P = poolOf(d), r1 = d.up ? 1 : (d.rarity || 1), mz = MZ[motifOf(d)];
    const base = '「' + d.name + '」徽章(' + P.zh + '的內面與符文、遺物自己的圖示)';
    F.def('relic.' + d.id + '.get', base + '從天上翻落 + 光柱 + ' + P.zh + '法陣 + ' + mz + (d.up ? ';升級頭上出現 Ⅱ / Ⅲ' : '') + ';稀有度:' + TZ[r1], (g) => gain(d.id, null));
    if (d.up) F.def('relic.' + d.id + '.peak', base + '升到頂級:幻彩框、光羽展開、三層星影軌道、三環法陣、星塵', (g) => { const R0 = g.ownedRelic(d.id); if (R0) gain(d.id, 2); });
    const hooks = Object.keys((typeof ArcRelicFx !== 'undefined' && ArcRelicFx[d.id]) || {}).filter(k => k !== 'init');
    hooks.concat(['direct']).forEach(h => F.def('relic.' + d.id + '.' + h, base + '翻出、浮在頭上再收進身體 + ' + mz + ';' + TZ[r1] + (d.up ? '(升級後框跟著換)' : '') + ';只改屬性的被動用小徽章、1.6 秒最多一次', (g) => fire(d.id, h, false)));
  });
  K.relicDefs = (d) => d;
  F.def('chain.relics', '兩件遺物 0.3 秒內一起發動:兩枚徽章之間連一道金光、中間迸星');
  K.relicFire = fire; K.relicGain = gain;
  /* 3.2(04wC):補放引擎沒算到的那一下,帶著那一下的對象(怪、子彈、地形) */
  K.relicFireAt = (id, hook, quiet, a) => { const g0 = argNow; argNow = [a]; try { fire(id, hook, quiet); } finally { argNow = g0; } };
});
