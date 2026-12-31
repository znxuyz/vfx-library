/* ============================================
   地下城 · 特效 3.0:Boss(特效庫 0.90)
   ────────────────────────────────────────────
   使用者 12/30:「Boss 的特效也必須與本身名稱、外觀、能力及戰鬥機制一致」,
   一般 Boss 傳說級、高階 Boss 典藏級、第 100 層神話級。
   3.72 的 04v-vfx-boss.js(必殺技蓄力、放出、破綻、換階段的多層特效)整套保留,這一支在它上面加每一隻自己的「招牌實體」:
     霧影騎士 八把殘月靈刃落地成陣 │ 深淵樹妖 巨根破土、落葉 │ 混沌守門者 混沌裂隙、紫晶環
     潮汐鯨王 水柱、漣漪、鯨歌水環 │ 沉鐘守門者 一口巨鐘落下、鐘聲環 │ 大鐘匠 鐘面十二時辰與指針
     萬機守門者 大小齒輪咬合轉動 │ 菌菇女王 一圈菇傘冒出、孢子 │ 孢林守門者 孢子風暴 │ 雷神鼓獸 鼓面與落雷
     天穹守門者 身後展開巨羽 │ 星辰鴞賢者 星座連線 │ 星門守門者 星門光環、墜星 │ 曙光稜龍 稜晶與七色折射
     混沌守門者·真身 以上的總和:多層法陣、原初碎晶、光柱、全場星塵(神話級)
   用在:登場、必殺技放出(疊在 04v 上)、換階段、擊敗;一般招式的預告、衝鋒、子彈加這一隻自己的顏色與粒子。
   規則:只加長相,不碰判定;預告圈 / 線(必殺技的粉紅預告)畫在最上層,這裡的東西都在 Boss 身邊、比預告暗;
   畫質低 = 不放實體道具,只放粒子與地印;中 = 道具數量減半。
============================================ */
arcVfx2Defer(function () {
  if (typeof ArcFx3 === 'undefined' || !ArcFx3.on || !ArcFx3.K) return;
  if (typeof ArcBossKit === 'undefined' || typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const G = ArcGame, V = ArcVfx, X = ArcDirector.X, F = ArcFx3, K = F.K, TAU = Math.PI * 2, R = Math.random, rnd = (a, b) => a + R() * (b - a);
  const THEME = (ArcBossKit.vfx && ArcBossKit.vfx.THEME) || {};
  const T = e => { const t = Object.assign({ c: 0xb04acd, e: 0xffd0ff, d: 0x14061e, ch: '王', sh: 'rune', gr: 4, runes: 'ᚠᚢᚦᚨᚱᚲ', n: 8 }, THEME[e.type] || {}); return t; };
  const Rb = e => e.r || 1.3;
  const eh = e => e._fitY || (0.6 + Rb(e) * 0.9);   // 0.99:04x 挑出來修的那幾隻用模型真正的中心
  const big = e => (e.def && e.def.gate) || ['whale', 'clockmaster', 'mushqueen', 'drumbeast', 'owlsage', 'prismdragon'].includes(e.type);
  const myth = e => e.type === 'chaostrue';
  const KS = e => myth(e) ? 1.6 : big(e) ? 1.25 : 1;
  const props = () => !K.low();
  const half = n => Math.max(1, Math.round(n * (K.high() ? 1 : 0.5)));
  const RAINBOW = [0xff5a5a, 0xffa040, 0xffe060, 0x60e080, 0x50b0ff, 0x7a70ff, 0xd070ff];

  /* 實體道具:彈出、跟著 Boss 或釘在地上、溶解(X.pop) */
  const pop = (g, life, upd, o) => { if (!K.budget(2)) return null; return X.pop(g, life, upd, Object.assign({ in: 0.25, out: 0.4 }, o || {})); };

  /* ── 每一隻的招牌 sig(e, k):k = 1 登場、1.3 必殺技、0.8 換階段 ── */
  const SIG = {
    /* 八把殘月靈刃從空中落下插成一圈 */
    knight: (e, k, t) => {
      if (!props()) return;
      const n = half(8), mat = K.mat('silver', { c: 0x8aa0d0, e: 0xd8e8ff, glow: 0.35 });
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU, r = Rb(e) * 2.2 * k, x = e.x + Math.sin(a) * r, z = e.z + Math.cos(a) * r, d = i * 0.05;
        const g = new THREE.Group(), b = X.G.blade(1.6, 0.26, mat); b.rotation.x = Math.PI; g.add(b); g.rotation.y = a;
        pop(g, 1.8, (tt) => { const f = X.ease.in(X.seg(tt, 0, 0.35)); g.position.set(x, 4 - f * 3.4, z); if (tt > 0.35 && !g.userData.hit) { g.userData.hit = 1; K.burst(x, 0.2, z, { c: t.e, c1: t.c, shape: 'shard', n: 8, speed: 2.6, el: 0.9, life: 0.4 }); K.decal(x, z, 0.6, 1, { c: t.c, e: t.e, d: t.d, life: 1.4 }); } }, { d, s: 1 });
      }
    },
    /* 巨根從地裡頂出一圈 + 落葉 */
    treant: (e, k, t) => {
      const pts = X.circlePts(e.x, e.z, Rb(e) * 1.9 * k, half(10), R());
      if (props()) X.spikes(pts, { c: 0x3a2a18, e: 0x9aff70, h: 1.8 * k, r: 0.22, life: 1.6, vein: 0.6, sides: 6, dust: 0x4a3a20 });
      K.cells(e.x, eh(e) + 1, e.z, { cell: 'leaf', c: 0x6ab040, c1: 0x2a4a18, n: 18, speed: 3, up: 1.6, size: 0.4, grav: 1.4, jit: 2 });
    },
    /* 混沌裂隙:地上黑紫漩渦 + 一圈紫晶繞身 */
    warden: (e, k, t) => {
      K.decal(e.x, e.z, Rb(e) * 2.6 * k, 4, { c: t.c, e: t.e, d: 0, life: 2.2, I: 1.1 });
      K.gather(e.x, eh(e), e.z, Rb(e) * 3, { c: t.e, c1: t.c, shape: 'rune', n: 30, life: 0.6, swirl: 5, I: 1.4 });
      if (props()) orbitCrystals(e, half(7), t.c, t.e, 2.2 * k);
    },
    /* 水柱 + 三圈漣漪 + 水花(0.99:原本一根粗水柱從鯨王身上衝出來,整隻被蓋住;改成五根細的繞著牠噴) */
    whale: (e, k, t) => {
      for (let i = 0; i < 3; i++) X.later(i * 0.18, () => K.ring(e.x, e.z, Rb(e) * (2 + i) * k, { c: 0x2a8ad8, e: 0xc8f4ff, I: 1.1, life: 0.7, w: 0.05 }));
      if (props()) { const n = half(5); for (let i = 0; i < n; i++) X.later(i * 0.07, () => { if (!K.budget(1)) return; const a = (i + 0.5) / n * TAU + Math.PI, r = Rb(e) * 1.9 * k, x = e.x + Math.sin(a) * r, z = e.z + Math.cos(a) * r;
        X.pillar(x, z, Rb(e) * 0.2, 3.4 * k, { c: 0x2a8ad8, e: 0xc8f4ff, I: 0.8, life: 1.1, grow: 0.3, widen: 0.6, top: 0.6, core: 0.3 });
        K.cells(x, 1.8, z, { cell: 'drop', c: 0xd0f0ff, c1: 0x2a6ab0, n: 5, speed: 1.8, up: 3, size: 0.26, grav: 9 }); }); }
      K.cells(e.x, 2.5, e.z, { cell: 'drop', c: 0xd0f0ff, c1: 0x2a6ab0, n: 24, speed: 3.5, up: 3, size: 0.3, grav: 9, jit: 1 });
      K.decal(e.x, e.z, Rb(e) * 2.6 * k, 3, { c: 0x2a8ad8, e: 0xc8f4ff, d: 0x04182a, life: 2 });
    },
    /* 巨鐘從天而降,落地鐘聲環(0.99:原本一口大鐘直接罩在 Boss 身上;改成左右各一口,落地後往兩邊晃) */
    bellwarden: (e, k, t) => {
      if (props()) {
        const mat = K.mat('gold', { c: 0xc87a1c, e: 0xffd070 });
        [-1, 1].forEach(sd => {
          const g = new THREE.Group(), bl = new THREE.Group(); g.add(bl);
          const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.1, 1.7, 24, 1, true), mat); bell.position.y = -0.85; bl.add(bell);
          const lip = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.1, 8, 28), mat); lip.rotation.x = Math.PI / 2; lip.position.y = -1.7; bl.add(lip);
          const top = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 8, 0, TAU, 0, Math.PI / 2), mat); bl.add(top);
          bl.position.y = 1.8;
          pop(g, 1.8, (tt) => { const f = X.ease.in(X.seg(tt, 0, 0.4)), t2 = Math.max(0, tt - 0.4); g.position.set(e.x + sd * Rb(e) * 2.5, 5 - f * 4.6, e.z + 0.3); bl.rotation.z = sd * Math.sin(t2 * 9) * 0.38 * Math.exp(-t2 * 1.6);
            if (tt > 0.4 && !g.userData.hit) { g.userData.hit = 1; K.burst(g.position.x, 0.4, g.position.z, { c: t.e, c1: t.c, shape: 'ring', n: 5, speed: 2, life: 0.6, size: 0.16 }); if (sd > 0) { for (let i = 0; i < 3; i++) X.later(i * 0.22, () => K.ring(e.x, e.z, Rb(e) * (2.2 + i * 1.1) * k, { c: t.c, e: t.e, I: 1.2, life: 0.7 })); X.shake && X.shake(0.2); } } }, { s: k * 0.85 });
        });
      } else K.ring(e.x, e.z, Rb(e) * 2.6 * k, { c: t.c, e: t.e, I: 1.2 });
      K.burst(e.x, eh(e), e.z, { c: t.e, c1: t.c, shape: 'ring', n: 10, speed: 2.4, life: 0.8, size: 0.2 });
    },
    /* 鐘面:十二時辰的法陣 + 時針分針轉一圈 */
    clockmaster: (e, k, t) => {
      K.circle(e.x, e.z, Rb(e) * 2.8 * k, { c: t.c, e: t.e, n: 12, k: 2, rings: 2, runes: 'ⅠⅡⅢⅣⅤⅥⅦⅧⅨⅩⅪⅫ', life: 2, I: 1.2, spin: 0.3, tick: 12 });
      if (props()) {
        const mat = K.mat('gold', { c: 0x8a6a30, e: 0xffe8a8 }), g = new THREE.Group();
        const hh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, Rb(e) * 1.4), mat); hh.geometry.translate(0, 0, Rb(e) * 0.7); g.add(hh);
        const mh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, Rb(e) * 2.2), mat); mh.geometry.translate(0, 0, Rb(e) * 1.1); g.add(mh);
        pop(g, 2, (tt) => { g.position.set(e.x, 0.15, e.z); mh.rotation.y = -tt * TAU * 0.9; hh.rotation.y = -tt * TAU * 0.08; }, { s: k });
      }
    },
    /* 大小齒輪咬合轉動,蒸汽(0.99:齒輪原本是整片翻跟斗、還插進身體;改成站在背後照自己的軸轉) */
    mechwarden: (e, k, t) => {
      if (props()) {
        const mat = K.mat('gold', { c: 0xb8641a, e: 0xffb050 });
        [[0, 2.5, 1.5, 1], [2.1, 1.3, 0.95, -1.6], [-2.0, 1.4, 1.0, -1.5]].slice(0, K.high() ? 3 : 2).forEach(([dx, dy, r, sp]) => {
          const g = gear(r, mat); g.rotation.x = Math.PI / 2;
          pop(g, 1.9, (tt) => { g.position.set(e.x + dx * k, dy * k + Rb(e) * 0.6, e.z - 1.5); g.rotation.y = tt * sp * 2.4; }, { s: k });
        });
      }
      K.cells(e.x, 1.6, e.z, { cell: 'smoke', c: 0xf0f0f4, c1: 0x606070, n: 10, speed: 1.6, up: 2, size: 1, grav: -0.6, alpha: 0.5 });
      K.burst(e.x, eh(e), e.z, { c: 0xfff0c0, c1: 0xff8030, shape: 'spark', n: 30, speed: 6, life: 0.4, stretch: 1.6, I: 1.35 });
    },
    /* 一圈菇傘冒出來 + 孢子 */
    mushqueen: (e, k, t) => {
      if (props()) {
        const capM = K.mat('red', { c: 0xd84a7a, e: 0xffd0e8 }), stM = K.mat('wood', { c: 0xe8d8c0, e: 0xffffff, vein: 0.1 });
        const n = half(7);
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU + 0.3, r = Rb(e) * 2 * k, x = e.x + Math.sin(a) * r, z = e.z + Math.cos(a) * r, g = new THREE.Group();
          const st = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.6, 8), stM); st.position.y = 0.3; g.add(st);
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 8, 0, TAU, 0, Math.PI / 2), capM); cap.position.y = 0.55; cap.scale.y = 0.7; g.add(cap);
          pop(g, 1.8, () => { g.position.set(x, 0, z); }, { d: i * 0.06, s: rnd(0.8, 1.3) * k });
        }
      }
      K.cells(e.x, 1, e.z, { cell: 'bubble', c: 0xffd0f0, c1: t.c, n: 24, speed: 2.4, up: 1.6, size: 0.25, grav: -0.6, jit: 2 });
    },
    /* 孢子風暴:往身上捲的孢子 + 地上菌絲 */
    sporewarden: (e, k, t) => {
      K.gather(e.x, eh(e), e.z, Rb(e) * 3.4, { c: t.e, c1: t.c, shape: 'bubble', n: 40, life: 0.8, swirl: 6, size: 0.1, I: 1.2 });
      K.decal(e.x, e.z, Rb(e) * 2.8 * k, 4, { c: t.c, e: t.e, d: t.d, life: 2.4 });
      K.cells(e.x, 0.5, e.z, { cell: 'smoke', c: t.c, c1: t.d, n: 14, speed: 3, up: 1, size: 1.2, grav: -0.3, alpha: 0.45 });
    },
    /* 鼓面 + 一圈落雷 */
    drumbeast: (e, k, t) => {
      if (props()) {
        const mat = K.mat('red', { c: 0xc84030, e: 0xffe0a0 }), skin = K.mat('wood', { c: 0xf0e0c0, e: 0xffffff, vein: 0.2 });
        [-1, 1].forEach(sd => { const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.6, 20), mat); g.add(body); const top = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.62, 20, 1, false), skin); top.scale.y = 0.05; top.position.y = 0.31; g.add(top);
          pop(g, 1.7, (tt) => { g.position.set(e.x + sd * Rb(e) * 1.6, 1.4 + Math.sin(tt * 18) * 0.06, e.z); g.rotation.z = sd * 0.5; }, { s: k }); });
      }
      const n = half(6);
      for (let i = 0; i < n; i++) X.later(i * 0.12, () => { const a = R() * TAU, r = Rb(e) * rnd(1.6, 3) * k, x = e.x + Math.sin(a) * r, z = e.z + Math.cos(a) * r; if (X.bolt && K.budget(1)) X.bolt(new THREE.Vector3(x, 6, z), new THREE.Vector3(x, 0.1, z), { c: 0xffe14a, core: 0xffffff, w: 0.12, life: 0.25, branches: 2 }); K.burst(x, 0.2, z, { c: 0xffffff, c1: 0xffe14a, shape: 'spark', n: 10, speed: 4, life: 0.3, stretch: 2 }); K.decal(x, z, 0.8, 5, { c: 0xffe14a, e: 0xffffff, d: 0x201008, life: 1.2 }); });
    },
    /* 身後展開一對巨羽 + 風環 */
    skywarden: (e, k, t) => {
      if (props() && K.budget(1)) {
        const w = X.wings({ c: 0x5a9ae0, e: 0xb8dcff, I: 0.7, n: K.high() ? 13 : 9, span: 5 * k });
        w.userData.mats = [w.mat];
        X.put(w, 2.2, (kk, tt) => { w.position.set(e.x, eh(e) + 0.4, e.z - 1.6); X.faceCam(w); const op = X.ease.out(X.seg(tt, 0, 0.5)); w.flap(0.3 + Math.sin(tt * 5) * 0.25 * op, (1 - op) * 1.2); w.mat.uniforms.uA.value = op * (1 - X.seg(kk, 0.8, 1)); });
      }
      for (let i = 0; i < 2; i++) X.later(i * 0.2, () => K.ring(e.x, e.z, Rb(e) * (2.6 + i) * k, { c: t.c, e: t.e, I: 1, w: 0.04, life: 0.7 }));
      K.cells(e.x, 2, e.z, { cell: 'feather', c: 0xffffff, c1: t.c, n: 22, speed: 4, up: 1.4, size: 0.45, grav: 0.6, jit: 1.5 });
    },
    /* 星座:頭頂一圈星點,彼此連線 */
    owlsage: (e, k, t) => {
      const n = half(9), pts = [];
      for (let i = 0; i < n; i++) { const a = i / n * TAU, r = Rb(e) * rnd(1.4, 2.6) * k; pts.push(new THREE.Vector3(e.x + Math.sin(a) * r, eh(e) + 1.2 + rnd(-0.4, 0.6), e.z + Math.cos(a) * r)); }
      pts.forEach((p, i) => { X.later(i * 0.06, () => { K.burst(p.x, p.y, p.z, { c: 0xffffff, c1: t.c, shape: 'star', n: 4, speed: 0.6, life: 1.6, size: 0.2, grav: 0, I: 1.35 }); }); });
      if (props()) pts.forEach((p, i) => { const q = pts[(i + 2) % n]; X.later(0.5 + i * 0.05, () => { if (X.bolt && K.budget(1)) X.bolt(p, q, { c: t.c, core: 0xffffff, w: 0.03, life: 1.1, jag: 0.02, branches: 0 }); }); });
      K.stamp('智', e.x, e.z, Rb(e) * 2 * k, { c: t.c, e: t.e, life: 1.8 });
    },
    /* 星門光環立起 + 墜星(0.99:光環原本繞著直軸轉,一直從 Boss 身上掃過去;改成立在背後當光輪,只在自己的平面裡轉) */
    starwarden: (e, k, t) => {
      if (props() && K.budget(1)) {
        const m = X.energy({ c: t.c, e: t.e, I: 1.2, rim: 1.2, core: 0.5, flow: 3, band: 0.8 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(Rb(e) * 2.1 * k, 0.12, 10, 56), m);
        X.put(ring, 2, (kk, tt) => { ring.position.set(e.x, eh(e) + 0.7, e.z - 1.7); ring.rotation.z = tt * 0.8; ring.scale.setScalar(X.ease.back(X.seg(tt, 0, 0.4)) + 0.001); m.uniforms.uA.value = 1 - X.seg(kk, 0.75, 1); });
      }
      const n = half(8);
      for (let i = 0; i < n; i++) X.later(0.2 + i * 0.1, () => { const a = R() * TAU, r = Rb(e) * rnd(1.5, 3.2) * k, x = e.x + Math.sin(a) * r, z = e.z + Math.cos(a) * r;
        X.p({ x: x - 1.5, y: 7, z: z - 1.5, vx: 1.5 / 0.45, vy: -7 / 0.45, vz: 1.5 / 0.45, life: 0.45, c: 0xffffff, c1: t.c, I: 1.5, size: 0.25, size1: 0.1, shape: 'star', stretch: 2 });
        X.later(0.45, () => { K.burst(x, 0.2, z, { c: t.e, c1: t.c, shape: 'star', n: 8, speed: 3, life: 0.5 }); K.decal(x, z, 0.7, 5, { c: t.c, e: t.e, d: t.d, life: 1.2 }); }); });
    },
    /* 稜晶一圈立起,七色光往外折射 */
    prismdragon: (e, k, t) => {
      if (props()) {
        const n = half(7);
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU, r = Rb(e) * 2 * k, x = e.x + Math.sin(a) * r, z = e.z + Math.cos(a) * r, mat = K.mat('glass', { c: RAINBOW[i % 7], e: 0xffffff, a: 0.7 });
          const m = new THREE.Mesh(K.geo('crystal'), mat); m.scale.set(0.8, 1.6, 0.8);
          pop(m, 1.8, (tt) => { m.position.set(x, 0.8, z); m.rotation.y = tt * 1.5; }, { d: i * 0.05, s: k });
          X.later(0.3 + i * 0.05, () => K.burst(x, 0.9, z, { c: RAINBOW[i % 7], c1: 0xffffff, shape: 'shard', n: 6, speed: 4, a, spread: 0.4, el: 0.2, life: 0.5, I: 1.35 }));
        }
      } else for (let i = 0; i < 7; i++) K.burst(e.x, eh(e), e.z, { c: RAINBOW[i], c1: 0xffffff, shape: 'shard', n: 4, speed: 4, a: i / 7 * TAU, spread: 0.5, life: 0.5 });
    },
    /* 第 100 層:神話級 —— 三層反轉法陣、原初碎晶環、光柱、全場星塵 */
    chaostrue: (e, k, t) => {
      K.circle(e.x, e.z, Rb(e) * 2.8 * k, { c: t.c, e: t.e, n: 12, k: 3, rings: 3, runes: t.runes || '混沌原初起源開闢終焉', life: 2.4, I: 0.95, spin: 0.8 });
      if (!K.low()) K.circle(e.x, e.z, Rb(e) * 2.2 * k, { c: t.e, e: 0xffffff, n: 8, k: 2, rings: 2, runes: '源始終歸一', life: 2.2, I: 0.8, spin: -1.4 });
      if (props()) orbitCrystals(e, half(10), t.c, t.e, 2.6 * k);
      if (props() && K.budget(1)) X.pillar(e.x, e.z, Rb(e) * 0.35, 7, { c: t.c, e: t.e, I: 0.7, life: 1.3, grow: 0.3, top: 0.4, core: 0.15 });
      K.rise(e.x, e.z, 9, { c: t.e, c1: t.c, shape: 'star', n: 40, up: 1.2, fill: true, life: 2, size: 0.08 });
      X.flash && X.flash(t.e, 0.03);
    }
  };
  /* 小道具 */
  function gear(r, mat) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.18, 24), mat); g.add(body);
    const n = Math.max(8, Math.round(r * 12));
    for (let i = 0; i < n; i++) { const a = i / n * TAU, tooth = new THREE.Mesh(K.geo('plate'), mat); tooth.scale.set(0.16, 1, 0.22); tooth.position.set(Math.sin(a) * r * 1.04, 0, Math.cos(a) * r * 1.04); tooth.rotation.y = a; g.add(tooth); }
    const hub = new THREE.Mesh(new THREE.TorusGeometry(r * 0.35, 0.06, 6, 16), mat); hub.rotation.x = Math.PI / 2; g.add(hub);
    return g;
  }
  function orbitCrystals(e, n, c, ce, rk) {
    const mat = K.mat('glass', { c, e: ce, a: 0.75 });
    const g = new THREE.Group(), L = [];
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(K.geo('crystal'), mat); m.scale.set(0.35, 0.7, 0.35); g.add(m); L.push(m); }
    pop(g, 2.2, (tt) => { g.position.set(e.x, 0, e.z); L.forEach((m, i) => { const a = i / n * TAU + tt * 1.6; m.position.set(Math.sin(a) * Rb(e) * rk * 0.8, eh(e) + Math.sin(a * 2 + tt * 3) * 0.4, Math.cos(a) * Rb(e) * rk * 0.8); m.rotation.y = tt * 3; }); });
  }
  const sig = (e, k) => { const f = SIG[e.type]; if (f) try { f(e, k, T(e)); } catch (er) { if (F.errs.length < 20) F.errs.push('boss sig ' + e.type + ': ' + er.message); } };

  /* ── 登場:預告圈結束、Boss 現身那一刻 ── */
  function entrance(e) {
    const t = T(e), s = KS(e);
    sig(e, 1);
    K.circle(e.x, e.z, Rb(e) * 2.6 * s, { c: t.c, e: t.e, n: t.n || 8, k: 2, rings: 2, runes: t.runes, life: 1.8, I: 0.9, spin: 1 });
    K.burst(e.x, eh(e), e.z, { c: t.e, c1: t.c, shape: t.sh || 'spark', n: 36, speed: 5, life: 0.8, I: 1.3, grav: t.grav || 1 });
    K.ring(e.x, e.z, Rb(e) * 3.4 * s, { c: t.c, e: t.e, I: 1.5, life: 0.7 });
    K.decal(e.x, e.z, Rb(e) * 2.8 * s, t.gr || 4, { c: t.c, e: t.e, d: t.d, life: 2.6, I: 1 });
    K.glyph(t.ch, e.x, eh(e) + 1.4, e.z, { c: t.c, e: t.e, s: 1.6 * s, life: 1.6, rise: 0.6, I: 1.2 });
    X.shake && X.shake(0.18 * s);
    F.played('boss.' + e.type + '.spawn');
  }
  /* ── 擊敗:多段 —— 先往身上縮、再炸開、地上一大片印、主題碎片、光慢慢散 ── */
  const DEATHF = { knight: { k: 'shard', m: 'silver' }, treant: { k: 'rock', m: 'wood' }, warden: { k: 'crystal', m: 'dark' }, whale: { k: 'shell', m: 'ice' }, bellwarden: { k: 'shell', m: 'gold' },
    clockmaster: { k: 'gear', m: 'gold' }, mechwarden: { k: 'gear', m: 'gold' }, mushqueen: { k: 'petal', m: 'red' }, sporewarden: { k: 'petal', m: 'jade' }, drumbeast: { k: 'plate', m: 'red' },
    skywarden: { k: 'petal', m: 'silver' }, owlsage: { k: 'crystal', m: 'glass' }, starwarden: { k: 'crystal', m: 'glass' }, prismdragon: { k: 'crystal', m: 'glass' }, chaostrue: { k: 'crystal', m: 'gold' } };
  function defeat(g) {
    const t = T(g), s = KS(g), x = g.x, z = g.z, df = DEATHF[g.type] || { k: 'rock', m: 'stone' };
    K.gather(x, eh(g), z, Rb(g) * 3, { c: t.e, c1: t.c, shape: t.sh || 'spark', n: 40, life: 0.45, I: 1.2 });
    X.later(0.42, () => {
      K.burst(x, eh(g), z, { c: t.e, c1: t.c, shape: t.sh || 'spark', n: 60, speed: 7 * s, life: 1, I: myth(g) ? 1.4 : 1.8, grav: 1 });
      K.frags(x, eh(g), z, { n: 12, k: df.k, m: df.m, mo: { c: t.c, e: t.e }, up: 6, speed: 4.5 * s, s: 0.3, life: 1.8 });
      for (let i = 0; i < 3; i++) X.later(i * 0.15, () => K.ring(x, z, Rb(g) * (2.4 + i * 1.6) * s, { c: t.c, e: t.e, I: myth(g) ? 1.15 : 1.5, life: 0.8 }));
      K.decal(x, z, Rb(g) * 3.6 * s, t.gr || 4, { c: t.c, e: t.e, d: t.d, life: 4, I: 1.1, hold: 0.7 });
      K.glyph(t.ch, x, eh(g) + 1, z, { c: t.c, e: t.e, s: 2 * s, life: 2, rise: 1.2, grow: 0.5, I: 1.3 });
      if (!K.low() && K.budget(1)) X.pillar(x, z, Rb(g) * 0.3, 6, { c: t.c, e: t.e, I: 0.7, life: 1.4, grow: 0.2, widen: 2.5, top: 1.6, core: 0.1 });
      X.flash && X.flash(t.e, myth(g) ? 0.035 : 0.04);
      X.shake && X.shake(0.3 * s);
      sig(g, myth(g) ? 0.9 : 1.2);
      if (myth(g)) for (let i = 1; i <= 3; i++) X.later(i * 0.55, () => { K.ring(x, z, 6 + i * 2, { c: t.c, e: t.e, I: 1, life: 1 }); K.rise(x, z, 6 + i * 2, { c: 0xffffff, c1: t.c, shape: 'star', n: 30, up: 3, life: 1.6 }); });
    });
    F.played('boss.' + g.type + '.death');
  }
  /* ── 必殺技放出:疊在 04v 上,放這一隻的招牌 ── */
  const rel0 = ArcBossKit.onRelease;
  ArcBossKit.onRelease = function (g, e) { const r = rel0 ? rel0.apply(this, arguments) : undefined; try { if (F.on && e && e.hp > 0) { sig(e, 1.3); F.played('boss.' + e.type + '.ultRelease'); } } catch (er) { } return r; };
  const ult0 = ArcBossKit.onUlt;
  ArcBossKit.onUlt = function (g, e) { const r = ult0 ? ult0.apply(this, arguments) : undefined; try { if (F.on && e && e.hp > 0) { const t = T(e); K.stamp(t.ch, e.x, e.z, Rb(e) * 1.6, { c: t.c, e: t.e, life: 1.6, I: 1 }); F.played('boss.' + e.type + '.ultCharge'); } } catch (er) { } return r; };
  const rest0 = ArcBossKit.onRest;
  ArcBossKit.onRest = function (g, e) { const r = rest0 ? rest0.apply(this, arguments) : undefined; try { if (F.on && e && e.hp > 0) { const t = T(e); K.cells(e.x, eh(e) + 0.4, e.z, { cell: 'smoke', c: 0xc8c0b8, c1: 0x403830, n: 8, speed: 0.8, up: 1.6, size: 0.8, grav: -0.6, alpha: 0.5 }); K.burst(e.x, eh(e), e.z, { c: t.e, c1: t.c, shape: t.sh || 'spark', n: 14, speed: 2, life: 0.6, grav: 4 }); F.played('boss.' + e.type + '.rest'); } } catch (er) { } return r; };
  /* 第 100 層換相性:六派的顏色在身邊轉一圈,再收成新的「怕 / 抗」兩色 */
  const aff0 = ArcBossKit.onAff;
  ArcBossKit.onAff = function (g, e) { const r = aff0 ? aff0.apply(this, arguments) : undefined; try { if (F.on && e && e.hp > 0) F.as('boss.' + e.type + '.aff', () => {
    const C6 = [0x5ab8ff, 0xd8a0ff, 0x8ee0b0, 0xff9a40, 0xffa860, 0x9cff7a], r0 = Rb(e) * 2.4;
    C6.forEach((c, i) => X.later(i * 0.06, () => { const a = i / 6 * Math.PI * 2; K.burst(e.x + Math.sin(a) * r0, eh(e), e.z + Math.cos(a) * r0, { c: 0xffffff, c1: c, shape: 'star', n: 6, speed: 1.6, life: 0.5, I: 1.3 }); }));
    K.circle(e.x, e.z, r0, { c: 0xd8c8ff, e: 0xffffff, n: 6, k: 2, rings: 2, runes: 'ᚱ✦☯★卍☿', life: 1.4, I: 1, spin: 2.2 });
    F.played('boss.' + e.type + '.aff');
  }); } catch (er) { } return r; };
  /* ── 換階段:招牌 0.8 倍 + 一圈主題符文 ── */
  const bai = G.bossAI;
  G.bossAI = function (e) {
    const ph = e.phase;
    const r = bai.apply(this, arguments);
    try { if (F.on && e.phase !== ph && e.hp > 0 && ph != null) F.as('boss.' + e.type + '.phase', () => { sig(e, 0.85); const t = T(e); K.circle(e.x, e.z, Rb(e) * 3, { c: t.c, e: t.e, n: t.n || 8, k: 3, rings: 3, runes: t.runes, life: 1.6, I: 1.3, spin: -1.2 }); F.played('boss.' + e.type + '.phase'); }); } catch (er) { }
    return r;
  };
  /* ── 一般招式:預告、衝鋒、子彈、雷擊加這一隻自己的顏色與粒子 ── */
  const bossNow = () => { const a = K.actor && K.actor(); return a && a.boss ? a : null; };
  /* 落點招牌:潮汐鯨王的噴泉水柱、曙光稜龍的水晶雨(預告圈、範圍、傷害都照原本的,只補落下那一下看到什麼) */
  const RB7 = [0xff6a7a, 0xffb050, 0xfff080, 0x80f0a0, 0x70d8ff, 0x8a90ff, 0xe090ff];
  const LAND = {
    whale: (x, z, r) => { K.cells(x, 0.2, z, { cell: 'drop', c: 0xf0fcff, c1: 0x3a9ae0, n: 16, speed: 1.3, up: 7, size: 0.42, grav: 12, life: 1.1, spin: 0 }); if (!K.low() && K.budget(1)) X.pillar(x, z, r * 0.34, 3.2, { c: 0x58b8f0, e: 0xf0fcff, I: 0.8, life: 0.6, grow: 0.12, widen: 1.3, top: 0.9, core: 0.35 }); K.ring(x, z, r, { c: 0x58b8f0, e: 0xffffff, I: 1.1, w: 0.07, life: 0.45 }); },
    prismdragon: (x, z, r) => { K.frags(x, 0.4, z, { n: K.low() ? 3 : 6, k: 'shard', m: 'ice', up: 4, speed: 2.2, s: 0.2, life: 0.9 }); RB7.forEach((c, i) => { if (K.low() && i % 2) return; K.burst(x, 0.4, z, { c, c1: c, shape: 'shard', n: 4, speed: r * 3, a: i / 7 * Math.PI * 2, spread: 0.45, el: 0.7, life: 0.65, size: 0.2, I: 1.2, grav: 5 }); }); }
  };
  const wrap = (k, fn) => { const f = G[k]; if (typeof f !== 'function') return; G[k] = function () { const r = f.apply(this, arguments); try { const e = bossNow(); if (e && F.on) fn(e, arguments, r); } catch (er) { } return r; }; };
  /* 轉一陣子才放的招(曙光稜龍的鏡片環轉 4 秒再射出去):每一格也記得是哪一隻放的 */
  const aff = G.addFoeFx;
  if (typeof aff === 'function' && K.withActor) G.addFoeFx = function (o) { const e = bossNow(); if (e && o && typeof o.tick === 'function' && !o._fxA) { const t0 = o.tick; o._fxA = true; o._t0 = t0; o.tick = function () { const a = arguments, me = this; return F.on ? K.withActor(e, () => t0.apply(me, a)) : t0.apply(me, a); }; } return aff.apply(this, arguments); };
  wrap('ringMark', (e, a) => { if (!K.th('bt' + e.type, 0.5)) return; const t = T(e); K.gather(e.x, eh(e), e.z, Rb(e) * 2.2, { c: t.e, c1: t.c, shape: t.sh || 'spark', n: 16, life: 0.5, I: 1.2 }); F.played('boss.' + e.type + '.tele'); });
  wrap('lineMark', (e, a) => { if (!K.th('bl' + e.type, 0.4)) return; const t = T(e); K.burst(e.x, eh(e), e.z, { c: t.e, c1: t.c, shape: t.sh || 'spark', n: 12, speed: 3, a: a[2], spread: 0.8, el: 0.2, life: 0.4 }); if (!K.low()) K.decal(a[0] + Math.sin(a[2]) * a[3] * 0.5, a[1] + Math.cos(a[2]) * a[3] * 0.5, Math.max(0.5, a[4] * 0.5), t.gr || 4, { h: a[3], rot: a[2], c: t.c, e: t.e, d: t.d, life: (a[6] || 1) + 0.5, I: 0.6, hold: 0.7 }); F.played('boss.' + e.type + '.lunge'); });
  wrap('enemyShot', (e, a, b) => { if (b) b._fx3b = e.type; if (!K.th('bs' + e.type, 0.2)) return; const t = T(e); K.burst(e.x + Math.sin(a[2]) * Rb(e), eh(e), e.z + Math.cos(a[2]) * Rb(e), { c: t.e, c1: t.c, shape: t.sh || 'spark', n: 8, speed: 3, a: a[2], spread: 0.9, el: 0.2, life: 0.3 }); F.played('boss.' + e.type + '.shot'); });
  wrap('bolt', (e, a) => { if (!K.th('bb' + e.type, 0.2)) return; const t = T(e); K.burst(a[2], 0.3, a[3], { c: 0xffffff, c1: t.c, shape: 'spark', n: 10, speed: 4, life: 0.3, stretch: 2 }); F.played('boss.' + e.type + '.bolt'); });
  wrap('shock', (e, a) => { if (!K.th('bk' + e.type, 0.3)) return; const t = T(e); K.burst(a[0], 0.2, a[1], { c: t.e, c1: t.c, shape: t.sh || 'spark', n: 14, speed: (a[2] || 2) * 1.6, el: 0.2, life: 0.5 }); F.played('boss.' + e.type + '.shock'); const L = LAND[e.type]; if (L && K.th('land' + e.type, 0.16)) F.as('boss.' + e.type + '.ability', () => { L(a[0], a[1], a[2] || 1.3); F.played('boss.' + e.type + '.ability'); }); });
  wrap('beamMesh', (e) => { if (!K.th('bm' + e.type, 0.4)) return; const t = T(e); K.burst(e.x, eh(e), e.z, { c: t.e, c1: t.c, shape: t.sh || 'spark', n: 10, speed: 2, life: 0.5 }); F.played('boss.' + e.type + '.beam'); });
  wrap('puff', (e, a) => { if (!K.th('bp' + e.type, 0.3)) return; const t = T(e); K.burst(a[0], eh(e), a[1], { c: t.e, c1: t.c, shape: t.sh || 'spark', n: 8, speed: 2, life: 0.4 }); F.played('boss.' + e.type + '.ability'); });
  wrap('rootFx', (e, a) => { F.played('boss.' + e.type + '.root'); K.cells(a[0], 0.3, a[1], { cell: 'leaf', c: 0x6ab040, c1: 0x2a4a18, n: 6, speed: 1.6, up: 1.6, size: 0.3, grav: 3 }); });
  wrap('arcFx', (e) => { if (!K.th('ba' + e.type, 0.3)) return; const t = T(e); K.burst(e.x, eh(e), e.z, { c: t.e, c1: t.c, shape: 'shard', n: 10, speed: 3, life: 0.35 }); F.played('boss.' + e.type + '.arc'); });
  /* 特殊招(MOVES):出招那一下在身上放一個主題字、聚能 */
  Object.keys(ArcBossKit.MOVES || {}).forEach(k => {
    const f = ArcBossKit.MOVES[k];
    ArcBossKit.MOVES[k] = function (g, e) { const r = f.apply(this, arguments); try { if (F.on && e && e.hp > 0) { const t = T(e); K.gather(e.x, eh(e), e.z, Rb(e) * 2.6, { c: t.e, c1: t.c, shape: t.sh || 'spark', n: 22, life: 0.55, I: 1.4 }); K.stamp(t.ch, e.x, e.z, Rb(e) * 1.4, { c: t.c, e: t.e, life: 1, I: 0.9 }); F.played('boss.' + e.type + '.move.' + k); } } catch (er) { } return r; };
  });
  /* Boss 子彈飛行的尾巴 */
  const pes = G.poseEnemyShot;
  G.poseEnemyShot = function (b, dt) { const r = pes.apply(this, arguments); try { if (F.on && b && b._fx3b && !K.low()) { b._ft = (b._ft || 0) + (dt || 0.016); if (b._ft > 0.05) { b._ft = 0; const t = THEME[b._fx3b] || {}; F.as('boss.' + b._fx3b + '.shot', () => X.p({ x: b.x, y: 0.75, z: b.z, vx: -(b.vx || 0) * 0.08, vy: 0.25, vz: -(b.vz || 0) * 0.08, life: 0.4, c: t.e || 0xffffff, c1: t.c || 0xb04acd, I: 1.2, size: 0.09, size1: 0.01, shape: t.sh === 'smoke' || t.sh === 'feather' ? 'dot' : (t.sh || 'spark'), drag: 2 })); } } } catch (er) { } return r; };

  /* 登場 / 擊敗的掛勾 */
  const sb0 = G.spawnBoss;
  G.spawnBoss = function () { const r = sb0.apply(this, arguments); try { const e = this.boss; if (e && F.on) V.later(Math.max(0.05, e.spawn || 0.6), () => { if (K.alive(e)) F.as('boss.' + e.type + '.spawn', () => entrance(e)); }); } catch (er) { } return r; };
  const kill0 = G.kill;
  G.kill = function (e, silent) {
    const live = e && e.boss && this.enemies.indexOf(e) >= 0 && !silent;
    const ghost = live ? Object.assign({}, e) : null;
    const r = kill0.apply(this, arguments);
    if (live && F.on) try { F.as('boss.' + ghost.type + '.death', () => defeat(ghost)); } catch (er) { if (F.errs.length < 20) F.errs.push('boss death ' + ghost.type + ': ' + ((er && er.message) || er)); }
    return r;
  };

  /* 登記 */
  Object.keys(ARC_BOSSES).forEach(b => {
    const nm = ARC_BOSSES[b].name;
    F.def('boss.' + b + '.spawn', nm + '登場:專屬招牌實體 + 主題法陣、衝擊環、地印、頭頂主題字', (g, c) => { const e = c && c.e || g.boss; if (e) entrance(e); });
    F.def('boss.' + b + '.death', nm + '擊敗:先收縮再炸開、主題碎片、三道衝擊環、大地印、光柱散開' + (b === 'chaostrue' ? ',再三段全場星塵' : ''), (g, c) => { const e = c && c.e || g.boss; if (e) defeat(e); });
    F.def('boss.' + b + '.ultRelease', nm + '必殺技放出:04v 的多層特效 + 這一隻的招牌實體(1.3 倍)');
    F.def('boss.' + b + '.ultCharge', nm + '必殺技蓄力:04v 的法陣與能量 + 地上燒出主題字');
    F.def('boss.' + b + '.rest', nm + '破綻:04v 的弱點準星 + 喘氣的灰煙、主題碎屑往下掉');
    F.def('boss.' + b + '.phase', nm + '階段轉換:04v 的光柱 + 招牌實體(0.85 倍)+ 三層主題符文法陣');
    ['tele', 'lunge', 'shot', 'bolt', 'shock', 'beam', 'ability', 'root', 'arc'].forEach(a => F.def('boss.' + b + '.' + a, nm + '一般招式:疊上這一隻的顏色與粒子形狀(預告聚能、衝鋒沿線主題地印、槍口與子彈尾巴)'));
    if (b === 'chaostrue') F.def('boss.' + b + '.aff', nm + '換相性:六派顏色的星點在身邊轉一圈 + 六派符文法陣', (g, c) => { const e = c && c.e || g.boss; if (e) ArcBossKit.onAff(g, e); });
    Object.keys(ArcBossKit.MOVES || {}).forEach(k => F.def('boss.' + b + '.move.' + k, nm + '特殊招「' + k + '」:出招時往身上聚主題粒子、地上燒主題字'));
  });
  K.bossSig = sig; K.bossEntrance = entrance; K.bossDefeat = defeat;
});
