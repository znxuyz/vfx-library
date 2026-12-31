/* ============================================
   守護神獸 · 秘儀地城 — 敵人的特效(vfx-library 0.31 起)
   ────────────────────────────────────────────
   使用者 12/23:「敵人的特效也一起」。這一支只加長相、不碰判定:
     · 預告圈 ringMark / 預告線 lineMark:亮邊、往內收的掃描圈、快到時加快閃爍、時間到一下亮環;
       線上有往前跑的箭頭。範圍一律不超過原本的圈與線(預告 = 判定)
     · 地上會燙人的東西(預告圈但留很久,例如熔岩蛞蝓的岩漿):換成慢慢呼吸的熔岩光
     · 敵人的子彈:白熱芯 + 顏色外框 + 地上一點光(看得出在哪),一路掉一點粒子;射出時槍口一閃
     · 敵人的爆炸 boom(爆裂菇、影刺客、自爆):閃光、火球、碎屑、地上一圈衝擊環
     · 敵人倒下 death:白光一閃、身體顏色的碎片往外噴、地上一圈、靈魂光往上飄;精英和 Boss 更大
     · 蓄力、引信時身上閃紅光;岩甲蟲衝撞揚起塵土;霜翼蝠留下冰晶;主角受傷時紅光一閃、火花往被打的反方向噴
     · 命中、倒下、爆炸疊上特效庫畫好的序列圖(assets/vfx/,半解析度):斬痕、星芒、煙團、火爆
     · 打中怪物的手感 hit:命中點白光一閃、順著打過去的方向噴火花;重擊和爆擊多一下很短的停頓(只有怪物和敵彈慢下來)
   畫質:低畫質只加不花粒子的亮邊和外框;粒子數一律經過 V.N(依畫質檔打折)。
   每一個入口都包 try/catch:特效出錯也不會讓遊戲停下來。
============================================ */
/* 3.42.0:three.js 是進遊戲時才載的(PetRoom.loadThree),網頁剛載完時還沒有 THREE。
   以前這一支在載入當下就判斷「沒有 THREE 就整支不裝」,所以正式網站上這一整層(特效庫序列圖、
   敵人預告與子彈長相、記憶體上限)其實都沒裝上 —— 測試先載了 three.js 才沒抓到。
   現在改成一個裝一次的函式:有 THREE 就馬上裝,沒有就等 ArcGame.buildScene 在 ArcVfx.init 之前叫它。 */
function arcFoeVfxSetup() {
  if (arcFoeVfxSetup.done) return true;
  if (typeof ArcVfx === 'undefined' || typeof ArcGame === 'undefined' || typeof THREE === 'undefined') return false;
  arcFoeVfxSetup.done = true;
  const V = ArcVfx, G = ArcGame, T = THREE;
  const low = () => V.tier === 'low' || V.lowPC(G);
  const safe = fn => function () { try { return fn.apply(this, arguments); } catch (e) { return undefined; } };
  const col = c => new T.Color(c);
  const hotOf = c => { const k = col(c); k.lerp(new T.Color(0xffffff), 0.65); return k.getHex(); };

  /* 共用的形狀和材質(userData.shared:removeMesh 不會把它們丟掉) */
  const S = {};
  const shared = o => { o.userData.shared = true; return o; };
  const geo = () => {
    if (S.ring) return;
    S.ring = shared(new T.RingGeometry(0.9, 1, 48));
    S.thin = shared(new T.RingGeometry(0.965, 1, 48));
    S.disc = shared(new T.CircleGeometry(1, 40));
    S.plane = shared(new T.PlaneGeometry(1, 1));
  };
  const addMat = (color, op, map) => new T.MeshBasicMaterial({ color, map: map || null, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending });
  const spMats = {};
  const spMat = (tex, color, op) => {
    const k = tex + color + '/' + op;
    return spMats[k] || (spMats[k] = shared(new T.SpriteMaterial({ map: V.tex(tex), color, transparent: true, opacity: op, depthWrite: false, blending: T.AdditiveBlending })));
  };
  const flat = (m, y) => { m.rotation.x = -Math.PI / 2; m.position.y = y; return m; };

  /* 箭頭貼圖(預告線上往前跑) */
  let chevTex = null;
  const chev = () => {
    if (chevTex) return chevTex;
    const c = V.canvas(64, 128), g = c.getContext('2d');
    g.strokeStyle = '#fff'; g.lineWidth = 10; g.lineCap = 'round'; g.lineJoin = 'round';
    g.globalAlpha = 0.9;
    g.beginPath(); g.moveTo(10, 92); g.lineTo(32, 64); g.lineTo(54, 92); g.stroke();
    chevTex = new T.CanvasTexture(c);
    chevTex.wrapS = chevTex.wrapT = T.RepeatWrapping;
    return chevTex;
  };

  /* 包住 fx 清單最後一筆的 update(預告圈、預告線剛放進去的那一筆) */
  const hookLast = (g, fn, end) => {
    const it = G.fx[G.fx.length - 1];
    if (!it || it.mesh !== g) return;
    const up = it.update;
    it.update = (f, k, dt) => {
      if (up) up(f, k, dt);
      try { fn(k, dt || 1 / 60); } catch (e) { }
      if (end && f.life <= 0 && g.parent) { try { end(); } catch (e) { } }
    };
  };

  /* ═════════ 手繪序列圖(使用者的特效庫 vfx-library 的半解析度圖,放在 assets/vfx/) ═════════
     命中、倒下、爆炸用特效庫裡畫好形狀的序列圖,補程式粒子做不出來的「形狀」。
     一張圖一個貼圖,每一個播放中的特效只有自己的小 ShaderMaterial(共用同一張貼圖,不會重傳)。
     低畫質只載三張小的;同時在畫面上的張數依畫質檔限制。 */
  const SHEET_BASE = 'assets/vfx/';
  const SH = {   // id: [cols, rows, frames, 寬/高]
    hit_spark: [10, 2, 14, 1], hit_slash_x: [10, 2, 16, 1], hit_shock: [10, 2, 18, 1],
    slash_fire: [6, 4, 24, 192 / 176], slash_ice: [6, 4, 24, 192 / 176], slash_thunder: [6, 4, 24, 192 / 176], slash_dark: [6, 4, 24, 192 / 176],
    defeat_poof: [10, 3, 30, 1], smoke_puff: [10, 3, 24, 1], explosion_big: [8, 5, 40, 1], dark_burst: [10, 3, 30, 1], holy_burst: [10, 3, 28, 1],
    /* 3.28.0 特效庫第 37 批(配合自動施放):預警落雷、印記引爆、荊棘陷阱觸發 */
    global_lightning_strike: [8, 5, 36, 320 / 512], mark_rune_detonate: [6, 7, 40, 1], trap_snap: [6, 6, 36, 1],
    dash_afterimage_trail: [4, 8, 30, 640 / 256],
    /* 3.34.3 第 38 批:旋風護身圈(循環)、雷圈脈衝 */
    whirl_aura: [6, 6, 36, 1], thunder_pulse: [5, 6, 26, 1],
    water_fish_bolt: [8, 3, 24, 320 / 192],
    /* 3.34.5:硫磺火路(循環)、靈狐撲咬 */
    sulfur_flames: [10, 4, 32, 1], spirit_fox_bite: [10, 2, 18, 1],
    /* 3.35.2:連鎖閃電一跳、鎖鏈連結 */
    chain_lightning_hop: [5, 3, 14, 512 / 192], tether_chain: [4, 11, 44, 640 / 256],
    /* 3.35.3 第 40 批(為這幾招畫的,俯視平貼):重力井、結晶鹽圈、寒冰射線 */
    gravity_well: [6, 7, 40, 1], salt_crystal_ring: [6, 7, 40, 1], frost_beam: [4, 6, 24, 4],
    /* 3.35.4 第 41 批(干支水木三招,俯視平貼循環):纏龍藤、北冥漩渦、甘霖雨圈 */
    vine_patch: [6, 7, 40, 1], abyss_whirlpool: [6, 6, 36, 1], rain_circle: [6, 5, 30, 1],
    /* 3.35.5 第 42 批(俯視平貼):海王三叉浪、向日葵綻放、冥王死印 */
    trident_wave: [6, 4, 24, 1.5], sunflower_bloom: [10, 3, 30, 1], death_brand: [10, 3, 30, 1],
    /* 3.35.6 第 43 批(易經三卦,俯視平貼):乾卦金輪、離卦火印、兌澤毒沼 */
    qian_disc: [10, 3, 24, 1], li_fire_seal: [8, 4, 28, 1], marsh_bubbles: [6, 6, 36, 1],
    /* 3.35.8 第 44 批(盧恩三招,俯視平貼):三段冰雹、信使風刃、保護符文牆 */
    hail_burst: [6, 6, 36, 1], wind_crescent: [6, 4, 24, 1.5], rune_wall: [5, 6, 30, 4],
    /* 3.35.9 第 45 批(塔羅三招,俯視平貼):皇帝砸地、教皇封印、正義審判之刃 */
    emperor_slam: [6, 5, 26, 1], papal_seal: [10, 3, 30, 1], justice_blade: [4, 5, 20, 5],
    /* 3.35.10 第 46 批(俯視平貼):天王風暴漩渦、溶解酸池、凝結琥珀 */
    storm_vortex: [6, 6, 32, 1], acid_pool: [6, 6, 36, 1], amber_set: [6, 5, 28, 1],
    /* 3.35.11 第 47 批(煉金三招,俯視平貼):結合金線、鉛球、昇華白霧 */
    conjoin_pull: [6, 5, 26, 1], lead_orb: [10, 3, 24, 1], sublime_vapor: [6, 5, 26, 1],
    /* 3.35.12 第 48 批(俯視平貼):息壤、天柱砸落、水銀飛濺 */
    living_soil: [6, 7, 40, 1], pillar_crater: [6, 5, 26, 1], quicksilver_splash: [6, 4, 24, 1],
    /* 3.35.13 第 49 批(干支金系,俯視平貼):干將劍弧、干將突刺、莫邪飛劍 */
    sword_arc_slash: [6, 3, 14, 1], sword_thrust: [5, 4, 16, 4], spinning_sword: [10, 2, 16, 1],
    /* 3.35.14 第 50 批(俯視平貼):星星墜落、三足金烏、金星緞帶 */
    falling_star: [6, 5, 30, 1], sun_crow_flame: [8, 3, 24, 1.25], venus_ribbon: [6, 4, 20, 3],
    /* 3.35.15 第 51 批(組合技,俯視平貼):絞刑鎖鏈、末日裂隙、重力透鏡 */
    gallows_chains: [6, 5, 28, 1], doom_rift: [6, 5, 28, 1], gravity_lens: [6, 6, 36, 1],
    /* 3.35.16 00GameDevs VFX Library(MIT,Copyright (c) 2026 00GameDevs (@00vchannel))的立體特效,特效庫用遊戲鏡頭角度錄成的看板圖 */
    gd_thunder_strike: [7, 7, 48, 1], gd_thorn_crown: [7, 7, 48, 1], gd_revival_bloom: [7, 7, 44, 1], gd_healing_field: [7, 7, 48, 1], gd_fire_explosion: [7, 7, 48, 1],
    gd_magic_barrier: [7, 7, 48, 1], gd_burning_ground: [7, 7, 48, 1], gd_binding_curse: [7, 7, 48, 1], gd_smoke_puff: [7, 7, 48, 1],
    gd_meteor_strike: [7, 7, 48, 1], gd_hellfire_pillar: [7, 7, 48, 1], gd_wind_vortex: [7, 7, 48, 1], gd_energy_vortex: [7, 7, 48, 1],
    gd_dust_devil: [7, 7, 48, 1], gd_starblade_explosion: [7, 7, 43, 1], gd_shockwave: [7, 7, 48, 1],
    gd_celestial_arrow_rain: [7, 7, 48, 1], gd_fire_vortex: [7, 7, 48, 1], gd_rolling_fireburst: [7, 7, 43, 1],
    gd_quicksand_seal: [7, 7, 48, 1], gd_tidal_surge: [7, 7, 48, 1], gd_venom_pool: [7, 7, 48, 1],
    gd_golden_chain_rain: [7, 7, 48, 1], gd_ice_shatter: [7, 7, 48, 1], gd_energy_burst: [7, 7, 48, 1], gd_sacred_relic_descent: [7, 7, 48, 1],
    gd_arcane_matrix: [7, 7, 48, 1], gd_flame_surge: [7, 7, 48, 1], gd_darkchain_detonation: [7, 7, 48, 1], gd_fireworks_bloom: [7, 7, 48, 1], gd_frost_field: [7, 7, 48, 1], gd_dark_pillar_burst: [7, 7, 48, 1], gd_ice_pillar_skill: [7, 7, 48, 1],
    gd_lightning_fire_tornado: [7, 7, 48, 1], gd_thousand_slashes: [7, 7, 48, 1], gd_energy_blade_flying_slash: [7, 7, 48, 1], gd_dark_gravity_sphere: [7, 7, 48, 1], gd_energy_sword_wave: [6, 6, 31, 1],
    gd_smoke_column: [7, 7, 48, 1], gd_steam_jet: [7, 7, 48, 1], gd_azure_sweep: [5, 4, 17, 1], gd_rainbow_flame: [7, 7, 48, 1], gd_spiral_gale: [7, 7, 48, 1], gd_shadow_glaive: [7, 7, 48, 1], gd_rainbow_black_hole: [7, 7, 48, 1], gd_plasma_bolt: [7, 7, 48, 1], gd_starblade_cataclysm: [7, 7, 48, 1], tough_break: [6, 4, 24, 1], super_break: [6, 4, 24, 1], dot_detonate: [6, 4, 24, 1], hex_burst: [6, 4, 24, 1], star_strike: [6, 4, 20, 1], wuxing_flow: [6, 4, 24, 1], fate_slash: [6, 4, 24, 1], relic_gain: [6, 5, 30, 1], heal_rise: [6, 4, 24, 1], shield_up: [6, 4, 24, 1], ult_ready: [6, 4, 24, 1], arrive_warp: [6, 4, 20, 1], gd_arcane_missile: [7, 7, 48, 1], gd_electric_magic_arrow_strike: [7, 7, 48, 1],
    orbit_rocks: [6, 6, 36, 1.2], sun_runes_orbit: [6, 7, 40, 1], laser_beam: [5, 5, 24, 4], coin_rain: [10, 5, 48, 0.667], heart_pop: [10, 4, 32, 1]
  };
  const LOW_SHEETS = { hit_spark: 1, defeat_poof: 1, smoke_puff: 1 };
  const shTex = {};
  let shLive = 0;
  /* 3.36.21:序列圖越來越多(全部解開約 300 MB),一次全載 iPad 會吃不消。改成:
       · 開場只先載常用的(命中、倒下、爆炸);選好流派時再預載這一派的卡牌與組合技用得到的圖
       · 其他第一次用到才載;總量超過畫質檔的上限就先丟最久沒用、現在沒在播的圖(之後用到再載)
       · 圖傳上顯示卡以後,畫布那一份就縮掉,不再多佔記憶體 */
  const shBytes = {}, shLast = {}, shOn = {}, shPool = [], shFrom = {};   // shFrom:這張是從哪個資料夾載的('' 原圖、'm/' 0.7 倍)
  let shUsed = 0;
  const shBudget = () => (V.tier === 'low' ? 24e6 : V.tier === 'mid' ? 80e6 : 160e6);
  const CORE = { hit_spark: 1, defeat_poof: 1, smoke_puff: 1, hit_slash_x: 1, slash_fire: 1, slash_ice: 1, slash_thunder: 1, slash_dark: 1, holy_burst: 1, hit_shock: 1, explosion_big: 1, dark_burst: 1, tough_break: 1, super_break: 1, relic_gain: 1, heal_rise: 1, shield_up: 1, ult_ready: 1, arrive_warp: 1 };
  function shEvict(need) {
    const now = (G && G.time) || 0;
    const ids = Object.keys(shTex).filter(k => shTex[k] && !shOn[k] && !CORE[k]).sort((a, b) => (shLast[a] || 0) - (shLast[b] || 0));
    while (shUsed + need > shBudget() && ids.length) {
      const k = ids.shift();
      if (now - (shLast[k] || 0) < 2) continue;
      try { shTex[k].dispose(); } catch (e) { }
      delete shTex[k]; shUsed -= shBytes[k] || 0; delete shBytes[k];
    }
  }
  const shCap = () => (V.tier === 'low' ? 4 : V.tier === 'mid' ? 10 : 18);
  /* 換下來的圖:還有特效在播就等播完再丟 */
  const retire = (id, t) => { if (shOn[id]) setTimeout(() => retire(id, t), 1000); else try { t.dispose(); } catch (e) { } };
  /* again:玩家把特效選到高,之前載的 0.7 倍圖換成原圖(新的載好才換,中間照用舊的) */
  function loadSheet(id, again) {
    if ((shTex[id] !== undefined && !again) || typeof Image === 'undefined') return;
    if (!again) shTex[id] = null;
    const from = V.tier === 'high' ? '' : 'm/';
    const im = new Image();
    im.onload = () => {
      try {
        const bytes = im.width * im.height * 4;
        shEvict(bytes);
        const c = V.canvas(im.width, im.height);
        c.getContext('2d').drawImage(im, 0, 0);
        const t = new T.CanvasTexture(c);
        /* 傳上顯示卡以後就把畫布縮成 1×1,不再多佔一份記憶體(iPad 的畫布記憶體有上限) */
        t.onUpdate = () => { try { if (typeof document !== 'undefined' && c.width > 1) { c.width = 1; c.height = 1; } } catch (e) { } };
        if (again && shTex[id]) { shUsed -= shBytes[id] || 0; retire(id, shTex[id]); }
        shBytes[id] = bytes; shUsed += bytes; shFrom[id] = from;
        t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.magFilter = T.LinearFilter;
        t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
        shTex[id] = t;
      } catch (e) { shTex[id] = false; }
    };
    im.onerror = () => { if (!again) shTex[id] = false; };
    /* 3.36.23:高畫質用原圖;中畫質(觸控裝置預設)用 0.7 倍的圖(assets/vfx/m/),記憶體約一半,一派的圖都裝得進上限 */
    im.src = SHEET_BASE + from + id + '.webp?v=12';
  }
  const preload = () => { for (const id in CORE) if (SH[id] && (!low() || LOW_SHEETS[id])) loadSheet(id); };
  /* 這一派的卡牌與組合技用得到哪些圖:讀它們特效函式裡寫的圖名 */
  const warmSchool = S => {
    if (!S || low() || typeof ArcFx === 'undefined') return;
    const want = {};
    [].concat(S.cards || [], S.combos || [], S.ults || []).forEach(c => {
      const f = c && ArcFx[c.fx];
      if (typeof f !== 'function') return;
      const src = String(f);
      for (const m of src.matchAll(/'([a-z0-9_]+)'/g)) if (SH[m[1]]) want[m[1]] = 1;
    });
    if (typeof ARC_DECKS !== 'undefined') { if (S === ARC_DECKS.alchemy) want.dot_detonate = 1; if (S === ARC_DECKS.iching) want.hex_burst = 1; if (S === ARC_DECKS.astro) { want.star_strike = 1; want.gd_starblade_explosion = 1; } if (S === ARC_DECKS.ganzhi) want.wuxing_flow = 1; if (S === ARC_DECKS.tarot) want.fate_slash = 1; }
    Object.keys(want).slice(0, 34).forEach(loadSheet);
  };
  /* 玩家換特效等級:往上補還沒載的圖(選高再換成原圖);往下只把超過上限、現在沒在播的丟掉 */
  V.onPick.push(t => {
    if (t === 'high') Object.keys(shTex).forEach(id => { if (shTex[id] && shFrom[id] === 'm/') loadSheet(id, true); });
    if (t === 'low') shEvict(0); else { preload(); warmSchool(G.S); shEvict(0); }
  });
  const setSchool0 = G.setSchool;
  if (typeof setSchool0 === 'function') G.setSchool = function (id) { const r = setSchool0.apply(this, arguments); try { warmSchool(this.S); } catch (e) { } return r; };
  /* 3.36.33:序列圖兩格之間淡入淡出(遊戲 60 格、圖多半 20~30 格,不補的話看得出一格一格跳),多讀一次貼圖,記憶體不變 */
  const SH_VS = 'uniform vec4 uRect; uniform vec4 uRect2; varying vec2 vUv; varying vec2 vUv2; void main(){ vUv = uRect.xy + uv * uRect.zw; vUv2 = uRect2.xy + uv * uRect2.zw; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const SH_FS = 'uniform sampler2D tMap; uniform vec3 uCol; uniform float uOp; uniform float uMix; varying vec2 vUv; varying vec2 vUv2; void main(){ vec4 c = mix(texture2D(tMap, vUv), texture2D(tMap, vUv2), uMix); gl_FragColor = vec4(c.rgb * uCol, c.a * uOp); }';
  /* 在 (x, y, z) 播一次。o:size 世界大小、rot 轉角、color 染色、life 播多久、flat 平貼地上、top 蓋在最上面、alpha、from 從第幾成開始播(0~1)、
     loop 循環播(每 frames/30 秒一輪,直到 life)、track 每一格叫一次拿 {x, z[, rot, size]} 跟著走(size 是新的世界大小,3.62.0)(回傳 null 就提早收掉;rot 是畫面上的轉角) */
  function sheet(id, x, y, z, o) {
    o = o || {};
    if (low() && !LOW_SHEETS[id]) return false;
    const t = shTex[id], d = SH[id];
    if (!t || !d) { if (t === undefined) loadSheet(id); return false; }
    if (shLive >= shCap()) return false;
    shLast[id] = (G && G.time) || 0;
    geo();
    const [cols, rows, frames, asp] = d;
    /* 3.36.29:材質用完放回池子重用,不再每張都新建、用完丟掉(丟光時顯示卡程式會被收掉,下一張又要重編,手機上會頓一下) */
    const mat = shPool.pop() || shared(new T.ShaderMaterial({ vertexShader: SH_VS, fragmentShader: SH_FS, transparent: true, depthWrite: false,
      uniforms: { tMap: { value: null }, uRect: { value: new T.Vector4() }, uRect2: { value: new T.Vector4() }, uMix: { value: 0 }, uCol: { value: new T.Color() }, uOp: { value: 1 } } }));
    mat.uniforms.tMap.value = t;
    mat.uniforms.uRect.value.set(0, 1 - 1 / rows, 1 / cols, 1 / rows);
    mat.uniforms.uRect2.value.copy(mat.uniforms.uRect.value);
    mat.uniforms.uMix.value = 0;
    mat.uniforms.uCol.value.setHex(o.color == null ? 0xffffff : o.color);
    mat.uniforms.uOp.value = o.alpha == null ? 1 : o.alpha;
    mat.depthTest = !o.top;
    mat.blending = o.add ? T.AdditiveBlending : T.NormalBlending;
    const m = new T.Mesh(S.plane, mat);
    const sz = o.size || 1.5;
    m.scale.set(sz * asp, sz, 1);
    m.position.set(x, y, z);
    m.renderOrder = o.top ? 30 : 5;
    if (o.flat) m.rotation.set(-Math.PI / 2, 0, o.rot || 0);
    const life = o.life || frames / 30;
    let rotNow = o.rot || 0;
    shLive++; shOn[id] = (shOn[id] || 0) + 1;
    const it = V.add(m, life, (k) => {
      if (o.track) { const p = o.track(); if (!p) { mat.uniforms.uOp.value = 0; return; } m.position.x = p.x; m.position.z = p.z; if (p.size != null) m.scale.set(p.size * asp, p.size, 1); if (p.rot != null) { rotNow = p.rot; if (o.flat) m.rotation.set(-Math.PI / 2, 0, rotNow); } }
      const u = o.loop ? ((k * life * 30 / frames) % 1) : ((o.from || 0) + k * (1 - (o.from || 0)));
      const fp = u * frames, f = Math.min(frames - 1, Math.floor(fp)), cc = f % cols, rr = Math.floor(f / cols);
      mat.uniforms.uRect.value.set(cc / cols, 1 - (rr + 1) / rows, 1 / cols, 1 / rows);
      const f2 = o.loop ? (f + 1) % frames : Math.min(frames - 1, f + 1), c2 = f2 % cols, r2 = Math.floor(f2 / cols);
      mat.uniforms.uRect2.value.set(c2 / cols, 1 - (r2 + 1) / rows, 1 / cols, 1 / rows);
      mat.uniforms.uMix.value = f2 === f ? 0 : Math.min(1, fp - f);
      if (!o.flat && V.G && V.G.camera) { m.quaternion.copy(V.G.camera.quaternion); if (rotNow) m.rotateZ(rotNow); }
    }, { end: () => { shLive = Math.max(0, shLive - 1); shOn[id] = Math.max(0, (shOn[id] || 1) - 1); mat.uniforms.tMap.value = null; if (shPool.length < 40) shPool.push(mat); else mat.dispose(); } });
    if (it && it.skipped) { shLive--; shOn[id] = Math.max(0, (shOn[id] || 1) - 1); mat.uniforms.tMap.value = null; shPool.push(mat); return false; }
    if (!o.flat && V.G && V.G.camera) { m.quaternion.copy(V.G.camera.quaternion); if (o.rot) m.rotateZ(o.rot); }
    return true;
  }
  V.sheetFx = sheet;
  V.sheetStat = () => ({ used: Math.round(shUsed / 1e6), loaded: Object.keys(shTex).filter(k => shTex[k]).length, budget: Math.round(shBudget() / 1e6) });   // 除錯用:現在載了多少圖
  /* 兩點之間鋪一張「從左畫到右」的長條圖(連鎖一跳、鎖鏈):a0/a1 是圖裡起點和終點在寬度上的位置(0~1) */
  V.sheetLink = function (id, ax, az, bx, bz, o) {
    const d = SH[id]; if (!d) return false;
    o = o || {};
    const L = Math.hypot(bx - ax, bz - az); if (L < 0.3) return false;
    const a0 = o.a0 == null ? 0.06 : o.a0, a1 = o.a1 == null ? 0.92 : o.a1, W = L / (a1 - a0), ang = Math.atan2(bx - ax, bz - az);
    const off = (0.5 - a0) * W;
    return sheet(id, ax + Math.sin(ang) * off, o.y == null ? 0.9 : o.y, az + Math.cos(ang) * off,
      Object.assign({}, o, { size: W / d[3], flat: true, rot: ang - Math.PI / 2 }));
  };   // 其他特效檔也可以用:ArcVfx.sheetFx('hit_spark', x, y, z, { size: 2 })
  /* 3.62.0:兩頭會動的鎖鏈(使用者 12/28:鎖定敵人的鏈條沒有鎖在同一個敵人上)。
     ends() 每一格回傳 [ax, az, bx, bz](回傳 null 就收掉),圖的位置、方向、長度每一格照兩頭重算 */
  V.sheetTether = function (id, ends, o) {
    const d = SH[id]; if (!d) return false;
    o = o || {};
    const a0 = o.a0 == null ? 0.06 : o.a0, a1 = o.a1 == null ? 0.92 : o.a1;
    const at = () => {
      const e = ends(); if (!e) return null;
      const [ax, az, bx, bz] = e, L = Math.max(0.3, Math.hypot(bx - ax, bz - az)), W = L / (a1 - a0), ang = Math.atan2(bx - ax, bz - az), off = (0.5 - a0) * W;
      return { x: ax + Math.sin(ang) * off, z: az + Math.cos(ang) * off, rot: ang - Math.PI / 2, size: W / d[3] };
    };
    const p0 = at(); if (!p0) return false;
    return sheet(id, p0.x, o.y == null ? 0.9 : o.y, p0.z, Object.assign({}, o, { size: p0.size, flat: true, rot: p0.rot, track: at }));
  };
  const init0 = V.init;
  V.init = function () { const r = init0.apply(this, arguments); try { shLive = 0; preload(); } catch (e) { } return r; };
  const HIT_SHEET = { fire: 'slash_fire', ice: 'slash_ice', thunder: 'slash_thunder', dark: 'slash_dark', holy: 'holy_burst', water: 'hit_shock', wind: 'hit_slash_x' };
  /* 敵人爆炸換哪一張:紫色系的(影刺客)用暗爆,其他用火爆 */
  const boomSheet = c => { const k = col(c), h = {}; k.getHSL(h); return h.h > 0.62 && h.h < 0.92 ? 'dark_burst' : 'explosion_big'; };

  /* ═════════ 預告圈 ═════════ */
  const ringMark0 = G.ringMark;
  G.ringMark = function (x, z, r, color, dur) {
    const g = ringMark0.apply(this, arguments);
    try { decorRing(g, x, z, r, color, dur); } catch (e) { }
    return g;
  };
  function decorRing(g, x, z, r, color, dur) {
    geo();
    const hot = hotOf(color);
    if (dur >= 1.5) {
      /* 留很久的:燙人的地面(岩漿)。慢慢呼吸的光 + 亮邊,偶爾冒火星 */
      const glow = flat(new T.Mesh(S.disc, addMat(color, 0.6, V.tex('glow'))), 0.07);
      glow.scale.setScalar(r * 1.15);
      const edge = flat(new T.Mesh(S.thin, addMat(hot, 0.6)), 0.075);
      edge.scale.setScalar(r);
      g.add(glow, edge);
      let em = 0;
      hookLast(g, (k, dt) => {
        const fade = k > 0.85 ? (1 - k) / 0.15 : Math.min(1, k * 8);
        const br = 0.75 + 0.25 * Math.sin(G.time * 5 + x);
        glow.material.opacity = 0.7 * br * fade; edge.material.opacity = 0.55 * br * fade;
        em -= dt;
        if (!low() && em <= 0) {
          em = 0.22;
          const a = Math.random() * 6.283, d = Math.random() * r * 0.8;
          V.emit({ x: x + Math.sin(a) * d, y: 0.15, z: z + Math.cos(a) * d, vy: 1.2 + Math.random(), cell: 'spark', color: hot, color1: color, size: 0.22, size1: 0.04, life: 0.6, grav: -1 });
        }
      });
      return;
    }
    /* 預告:亮邊(就在原本的邊上)、往內收的掃描圈、最後 30% 閃得更快 */
    const edge = flat(new T.Mesh(S.thin, addMat(hot, 0.9)), 0.075);
    edge.scale.setScalar(r);
    const halo = flat(new T.Mesh(S.disc, addMat(color, 0.0, V.tex('ring'))), 0.072);
    halo.scale.setScalar(r * 1.0);
    const scan = flat(new T.Mesh(S.ring, addMat(color, 0.5)), 0.074);
    g.add(edge, halo, scan);
    hookLast(g, (k) => {
      const fast = k > 0.7;
      const blink = 0.6 + 0.4 * Math.sin(G.time * (fast ? 40 : 16));
      edge.material.opacity = 0.65 + 0.35 * blink;
      halo.material.opacity = 0.25 + 0.5 * k;
      const s = ((k * (fast ? 3 : 2)) % 1);
      scan.scale.setScalar(Math.max(0.05, r * (1 - s * 0.9)));
      scan.material.opacity = 0.55 * (1 - s);
    }, () => {
      /* 時間到:原本的邊上亮一下(不往外擴,範圍跟判定一樣) */
      const m = flat(new T.Mesh(S.thin, addMat(0xffffff, 1)), 0.08);
      m.position.x = x; m.position.z = z; m.scale.setScalar(r);
      const f = flat(new T.Mesh(S.disc, addMat(color, 0.5, V.tex('glow'))), 0.078);
      f.position.x = x; f.position.z = z; f.scale.setScalar(r);
      V.add(m, 0.16, (kk) => { m.material.opacity = 1 - kk; });
      V.add(f, 0.2, (kk) => { f.material.opacity = 0.5 * (1 - kk); });
    });
  }

  /* ═════════ 預告線(衝撞、雷射) ═════════ */
  const lineMark0 = G.lineMark;
  G.lineMark = function (x, z, ang, len, w, color, dur) {
    const g = lineMark0.apply(this, arguments);
    try { decorLine(g, len, w, color, dur); } catch (e) { }
    return g;
  };
  function decorLine(g, len, w, color, dur) {
    geo();
    const hot = hotOf(color);
    /* 原本那一片的座標:從 0 往 +z(lineMark 裡轉過);我們的東西放在同一個 group、同一個方向 */
    const mk = (mat, ww, ll, off) => {
      const m = new T.Mesh(S.plane, mat);
      m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI;
      m.scale.set(ww, ll, 1);
      m.position.set(off, 0.012, ll / 2);
      return m;
    };
    const ex = w / 2 - 0.04;
    const e1 = mk(addMat(hot, 0.9), 0.07, len, -ex), e2 = mk(addMat(hot, 0.9), 0.07, len, ex);
    const tex = chev().clone(); tex.needsUpdate = true; tex.repeat.set(1, Math.max(1, len / Math.max(0.6, w)));
    const ar = mk(addMat(hot, 0.0, tex), w * 0.8, len, 0);
    const sweep = mk(addMat(0xffffff, 0.0, V.tex('glow')), w, Math.min(len, w * 2.2), 0);
    g.add(e1, e2, ar, sweep);
    hookLast(g, (k) => {
      const fast = k > 0.7, blink = 0.6 + 0.4 * Math.sin(G.time * (fast ? 40 : 14));
      e1.material.opacity = e2.material.opacity = 0.6 + 0.4 * blink;
      ar.material.opacity = 0.25 + 0.45 * k;
      tex.offset.y -= (fast ? 0.09 : 0.05);
      const sl = sweep.scale.y, p = (k * (fast ? 3 : 2)) % 1;
      sweep.position.z = sl / 2 + (len - sl) * p;
      sweep.material.opacity = 0.35 * Math.sin(p * Math.PI);
    });
    const it = G.fx[G.fx.length - 1];
    if (it && it.mesh === g) { const up = it.update; it.update = (f, k, dt) => { up(f, k, dt); if (f.life <= 0) tex.dispose(); }; }
  }

  /* ═════════ 敵人的子彈 ═════════ */
  const enemyShot0 = G.enemyShot;
  let shotFrame = -1, shotN = 0;
  G.enemyShot = function (x, z, ang, speed, dmg, color) {
    const b = enemyShot0.apply(this, arguments);
    if (b) try { decorShot(b, color, x, z, ang); } catch (e) { }
    return b;
  };
  function decorShot(b, color, x, z, ang) {
    const m = b.mesh; if (!m) return;
    const hot = hotOf(color), k = b.boss ? 1.25 : 1;
    const rim = new T.Sprite(spMat('ring', color, 0.95)); rim.scale.setScalar(0.85 * k);
    const core = new T.Sprite(spMat('glow', 0xffffff, 0.9)); core.scale.setScalar(0.42 * k);
    m.add(rim, core);
    geo();
    if (!low()) {
      const gl = new T.Mesh(S.disc, addMat(color, 0.4, V.tex('glow')));
      gl.userData.ownMat = true;
      gl.rotation.x = -Math.PI / 2; gl.position.y = -0.62; gl.scale.setScalar(0.55 * k);
      m.add(gl);
    }
    b._rim = rim; b._hot = hot; b._em = Math.random() * 0.05;
    /* 槍口一閃:同一格裡最多 6 發有(Boss 一次射一圈時不會整片白) */
    const fr = Math.floor((G.time || 0) * 60);
    if (fr !== shotFrame) { shotFrame = fr; shotN = 0; }
    if (++shotN <= 6) {
      V.emit({ x: x + Math.sin(ang) * 0.35, y: 0.7, z: z + Math.cos(ang) * 0.35, cell: 'glow', color, size: 0.9 * k, size1: 1.4 * k, life: 0.14, alpha: 0.85 });
      if (shotN <= 2) V.emit({ x: x + Math.sin(ang) * 0.35, y: 0.7, z: z + Math.cos(ang) * 0.35, cell: 'flare', color: hot, size: 1.1 * k, size1: 0.3, life: 0.12 });
    }
  }
  const pose0 = G.poseEnemyShot;
  G.poseEnemyShot = function (b, dt) {
    pose0.apply(this, arguments);
    try {
      if (!b._rim) return;
      b._rim.material.rotation += dt * 4;
      const pulse = 0.85 + 0.15 * Math.sin((G.time || 0) * 18 + b.x);
      b._rim.scale.setScalar(0.85 * (b.boss ? 1.25 : 1) * pulse);
      if (low()) return;
      b._em -= dt;
      if (b._em > 0) return;
      b._em = V.tier === 'mid' ? 0.08 : 0.05;
      V.emit({ x: b.x, y: 0.7, z: b.z, vx: -b.vx * 0.12, vz: -b.vz * 0.12, cell: 'glow', color: b.color || b._hot, size: 0.38, size1: 0.08, life: 0.22, alpha: 0.55 });
    } catch (e) { }
  };

  /* ═════════ 敵人的爆炸 ═════════ */
  const boom0 = G.boom;
  G.boom = function (x, z, r, dmg, color) {
    const out = boom0.apply(this, arguments);
    try { foeBoom(x, z, r, color); } catch (e) { }
    return out;
  };
  function foeBoom(x, z, r, color) {
    const hot = hotOf(color);
    V.flash(x, 0.8, z, 0xffffff, Math.min(4, 1.2 + r), 0.12, 'flare');
    V.emit({ x, y: 0.7, z, cell: 'glow', color, size: r * 1.6, size1: r * 2.6, life: 0.32, alpha: 0.9 });
    V.decal(x, z, { tex: 'ring', r: r, r0: r * 0.2, color: hot, life: 0.32, alpha: 0.95 });   // 衝擊環就到判定的邊
    sheet(boomSheet(color), x, 1, z, { size: r * 2.1, life: 0.9, rot: Math.random() * 0.6 - 0.3 });
    if (low()) return;
    V.burst(x, 0.6, z, { n: V.N(Math.round(10 + r * 6)), cell: 'spark', stretch: true, color: hot, color1: color, speed: 5 + r * 2, up: 2, size: 0.34, size1: 0.05, life: 0.55, drag: 2.2, grav: 6 });
    V.burst(x, 0.4, z, { n: V.N(Math.round(4 + r * 2)), cell: 'smoke', color: 0x4a3c44, speed: 1.6, up: 1.4, size: r * 0.7, size1: r * 1.5, life: 0.8, alpha: 0.3, blend: 1, grav: 0.6, drag: 2 });
    V.decal(x, z, { tex: 'glow', r: r * 0.9, color, life: 0.7, alpha: 0.45 });   // 燒焦的地面
    V.light && V.light(x, z, color, 3, 0.25);
    if (r >= 2) V.kick && V.kick(0.12);
  }

  /* ═════════ 敵人倒下 ═════════ */
  const death0 = V.death;
  V.death = safe(function (e) {
    death0.call(this, e);
    const c = e.def.color, hot = hotOf(c), big = e.boss ? 3 : e.elite ? 1.7 : 1, k = Math.max(0.8, e.r * 2) * big;
    V.flash(e.x, 0.9, e.z, 0xffffff, 1.6 * k, 0.1, 'flare');
    sheet(e.boss ? 'explosion_big' : 'defeat_poof', e.x, 0.9, e.z, { size: (e.boss ? 3.2 : 1.6) * Math.sqrt(k), life: e.boss ? 1.2 : 0.8 });
    /* 3.36.20:Boss 倒下再噴一陣特效庫新錄的星劍焚界金色星屑(只改長相) */
    if (e.boss) sheet('gd_starblade_cataclysm', e.x, 1.2, e.z, { size: 7.5, life: 2.4, from: 0.1 });
    if (e.elite && !e.boss) sheet('dark_burst', e.x, 0.8, e.z, { size: 2.4 * Math.sqrt(k), life: 0.7, color: c });
    V.decal(e.x, e.z, { tex: 'ring', r: 1.1 * k, r0: 0.2, color: hot, life: 0.45, alpha: 0.85 });
    if (low()) return;
    /* 碎片:身體顏色,往外噴、會掉下來 */
    V.burst(e.x, 0.8, e.z, { n: V.N(Math.round(10 * k)), cell: 'shard', color: hot, color1: c, speed: 5 * Math.sqrt(k), up: 3, size: 0.32, size1: 0.12, life: 0.8, grav: 9, drag: 1.2, spin: 8 });
    V.burst(e.x, 0.8, e.z, { n: V.N(Math.round(8 * k)), cell: 'spark', stretch: true, color: 0xffffff, color1: c, speed: 6 * Math.sqrt(k), up: 1, size: 0.3, size1: 0.04, life: 0.4, drag: 3 });
    /* 靈魂光往上飄 */
    V.emit({ x: e.x, y: 0.9, z: e.z, vy: 2.2, cell: 'glow', color: hot, size: 0.9 * Math.sqrt(k), size1: 0.2, life: 0.8, alpha: 0.75 });
    if (e.elite || e.boss) {
      V.light && V.light(e.x, e.z, c, e.boss ? 5 : 3, e.boss ? 0.6 : 0.3);
      if (V.rays) V.rays(e.x, 1, e.z, { color: c, size: 2.5 * k, life: e.boss ? 0.8 : 0.4, op: 0.7 });
      if (e.boss) {
        V.hitstop && V.hitstop(0.12, 0.85); V.kick && V.kick(0.6);
        V.decal(e.x, e.z, { tex: 'ring', r: 5, r0: 0.5, color: c, life: 0.8, alpha: 0.8 });
        V.burst(e.x, 1, e.z, { n: V.N(60), cell: 'twinkle', color: 0xffffff, color1: c, speed: 7, up: 4, size: 0.4, size1: 0.06, life: 1.4, drag: 1.4, grav: 2 });
      }
    }
  });
  /* ═════════ 打中怪物的手感 ═════════ */
  const hit0 = V.hit;
  let hitFrame = -1, hitN = 0, stopT = -9;
  V.hit = safe(function (e, info) {
    hit0.call(this, e, info);
    const fr = Math.floor((G.time || 0) * 60);
    if (fr !== hitFrame) { hitFrame = fr; hitN = 0; }
    if (++hitN > 6) return;
    const p = G.p, a = Math.atan2(e.x - p.x, e.z - p.z), amt = info.amt || 0;
    const heavy = info.crit || amt >= 30, k = heavy ? 1.5 : Math.min(1.2, 0.7 + amt / 40);
    const F = ARC_VFX_ELEM[info.elem || 'phys'] || ARC_VFX_ELEM.none;
    const y = 0.75 + (e.r || 0.4) * 0.4;
    /* 命中點白光一閃(兩格) */
    V.emit({ x: e.x - Math.sin(a) * e.r * 0.5, y, z: e.z - Math.cos(a) * e.r * 0.5, cell: 'flare', color: 0xffffff, size: 1.3 * k, size1: 0.2, life: 0.08, rot: Math.random() * 3 });
    /* 特效庫畫好的命中圖:屬性斬痕(火、冰、雷、暗)、聖光爆、水環;物理用星芒,爆擊用十字斬 */
    const sid = info.crit ? 'hit_slash_x' : (HIT_SHEET[info.elem] || 'hit_spark');
    if (heavy || hitN <= 2) sheet(sid, e.x, y + 0.1, e.z, { size: (sid.startsWith('slash') ? 2.6 : 2.0) * k, rot: sid.startsWith('slash') ? -a + Math.PI / 2 + (Math.random() - 0.5) * 0.8 : Math.random() * 6.283, top: true, life: sid.startsWith('slash') ? 0.42 : 0.4 });
    if (low()) return;
    /* 順著打的方向噴出去的火花 */
    const n = heavy ? 6 : 3;
    for (let i = 0; i < n; i++) {
      const b = a + (Math.random() - 0.5) * 1.2, sp = 7 + Math.random() * 5;
      V.emit({ x: e.x, y, z: e.z, vx: Math.sin(b) * sp, vy: (Math.random() - 0.3) * 3, vz: Math.cos(b) * sp, cell: 'spark', stretch: true,
        color: 0xffffff, color1: F.c, size: 0.3 * k, size1: 0.04, life: 0.16 + Math.random() * 0.08, drag: 4 });
    }
    if (heavy) {
      V.emit({ x: e.x, y, z: e.z, cell: 'glow', color: F.c, size: 1.6 * k, size1: 2.4 * k, life: 0.14, alpha: 0.7 });
      const now = G.time || 0;
      if (now - stopT > 0.25 && !e.boss) { stopT = now; V.hitstop && V.hitstop(0.04, 0.8); }
    }
  });
  /* ═════════ 每一格:蓄力、衝撞、引信、主角受傷 ═════════ */
  const upd0 = V.update;
  let tick = 0;
  V.update = function (dt) {
    upd0.apply(this, arguments);
    try {
      if (!G.enemies || low()) return;
      tick -= dt;
      if (tick > 0) return;
      tick = V.tier === 'mid' ? 0.07 : 0.045;
      let n = 0;
      for (const e of G.enemies) {
        if (n > 8) break;
        if (e.charging) {        // 岩甲蟲衝撞:身後揚起塵土和速度線
          n++;
          const a = e.charging.a;
          V.emit({ x: e.x - Math.sin(a) * e.r, y: 0.25, z: e.z - Math.cos(a) * e.r, vx: -Math.sin(a) * 2 + (Math.random() - 0.5) * 2, vy: 0.8, vz: -Math.cos(a) * 2 + (Math.random() - 0.5) * 2,
            cell: 'smoke', color: 0x8a7a6a, size: 0.7, size1: 1.5, life: 0.5, alpha: 0.35, blend: 1, drag: 2 });
          V.emit({ x: e.x + (Math.random() - 0.5) * e.r, y: 0.6, z: e.z, vx: -Math.sin(a) * 9, vz: -Math.cos(a) * 9, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xff8a6a, size: 0.35, size1: 0.05, life: 0.14 });
        } else if (e.winding || (e.fuse != null && e.fuse > 0)) {   // 蓄力 / 引信:身上一閃一閃的紅光
          n++;
          const on = Math.sin((G.time || 0) * 30) > 0;
          if (on) V.emit({ x: e.x, y: 0.8, z: e.z, cell: 'glow', color: 0xff4a3a, size: e.r * 2.6, size1: e.r * 2.2, life: 0.08, alpha: 0.8 });
        } else if (e.type === 'frostbat' && Math.random() < 0.4) {  // 霜翼蝠:飛過留下冰晶
          n++;
          V.emit({ x: e.x, y: 0.9, z: e.z, vy: -0.6, cell: 'snow', color: 0xffffff, color1: 0x9fe0ff, size: 0.22, size1: 0.05, life: 0.5, spin: 4 });
        }
      }
    } catch (e) { }
  };
  const hurt0 = G.hurt;
  let hurtT = -9;
  G.hurt = function (amt, o) {
    const p = this.p, hp = p && p.hp, sh = p && p.shield;
    const out = hurt0.apply(this, arguments);
    try {
      if (!p || ((p.hp >= hp) && (p.shield === sh))) return out;   // 沒扣到(閃避、無敵)就不演
      const now = G.time || 0;
      if (now - hurtT < 0.12) return out;
      hurtT = now;
      const from = o && o.from, a = from ? Math.atan2(p.x - from.x, p.z - from.z) : Math.random() * 6.283;
      V.flash(p.x, 0.9, p.z, 0xff3a3a, 2.2, 0.12, 'flare');
      V.decal(p.x, p.z, { tex: 'ring', r: 1.3, r0: 0.3, color: 0xff4a4a, life: 0.3, alpha: 0.8 });
      if (!low()) for (let i = 0; i < 6; i++) {
        const b = a + (Math.random() - 0.5) * 1.6, sp = 5 + Math.random() * 4;
        V.emit({ x: p.x, y: 0.9, z: p.z, vx: Math.sin(b) * sp, vy: Math.random() * 2, vz: Math.cos(b) * sp, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xff3a3a, size: 0.3, size1: 0.04, life: 0.22, drag: 3 });
      }
      V.kick && V.kick(0.15);
    } catch (e) { }
    return out;
  };
  return true;
}
arcFoeVfxSetup();
