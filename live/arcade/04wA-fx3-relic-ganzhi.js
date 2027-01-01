/* ============================================
   地下城 · 特效 3.1 · 干支流派遺物 30 件(特效庫 vfx-library 0.96 起;第六批)
   ────────────────────────────────────────────
   跟 04w5 同一套掛法(F.RS.sig)。干支是五行、天干地支、生肖與神話器物:
   五行輪、相剋玉環、建木、金烏、息壤、干將、鯤鱗、銅鈴、硃筆、紅繩、同心鎖、三合羅盤、生肖器物、燭龍、四象…
   跟前面幾批題材相近的(錢袋、羽扇、龜甲、印、羅盤、鈴、羽毛)刻意換成這一派自己的樣子與動作。
   只改長相,不碰數值、觸發機率、判定。
============================================ */
arcVfx2Defer(function () {
  const F = typeof ArcFx3 !== 'undefined' ? ArcFx3 : null, X = typeof ArcDirector !== 'undefined' ? ArcDirector.X : null;
  if (!F || !F.on || !X || !F.K || !F.RS || !F.RS.kit || !F.RS.kit.show || typeof THREE === 'undefined') return;
  const K = F.K, G = ArcGame, TAU = Math.PI * 2, R = Math.random, rnd = (a, b) => a + R() * (b - a), T = THREE;
  const RS = F.RS, SIG = RS.sig, K2 = RS.kit;
  const { v3, P, ok, face, at, nearest, alive, eh, tp, gc, lathe, shape, ext, taper, tube, box, cyl, sph, tor, ico, oct, plane, cone, solid, glow, std, add, tex, mesh, group, faceCam, halo, fadeSpr, fadeEn,
    burst, pt, ring, decal, bolt, trail, later, light, fly, heroAt, followHero, sig, lerp, seg, ease, lowQ, highQ, M } = K2;
  const show = (g, life, upd, o) => K2.show(g, life, upd, Object.assign({ s: g && g.scale ? g.scale.x : 1 }, o || {}));
  const BIG = 1.35;
  const D = (id, S) => { const f0 = S.fire; if (f0) S.fire = function (c) { return f0.call(this, Object.assign({}, c, { sc: (c.sc || 1) * BIG })); }; SIG[id] = S; };
  const above = (g, life, y, upd, o) => show(g, life, (t, k) => { followHero(g, y, 0, 0); if (upd) upd(t, k); }, o);
  const atPt = (g, life, p, y, upd, o) => show(g, life, (t, k) => { const e = p.e && alive(p.e) ? p.e : null; g.position.set(e ? e.x : p.x, y, e ? e.z : p.z); if (upd) upd(t, k); }, o);
  const cvs = (name, w, h, draw) => tex('gz:' + name, w, h, draw);
  const flat = (map, s, c, op) => { const m = add(new T.MeshBasicMaterial({ map, color: c == null ? 0xffffff : c, side: T.DoubleSide, opacity: op == null ? 1 : op })); const p = new T.Mesh(plane('gzFlat', 1, 1), m); p.scale.setScalar(s); return p; };
  const flatGround = (map, s, c, op) => { const p = flat(map, s, c, op); p.rotation.x = -Math.PI / 2; return p; };
  const flatN = (map, s, op) => { const p = new T.Mesh(plane('gzFlatN', 1, 1), new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide, depthWrite: false, opacity: op == null ? 1 : op })); p.scale.setScalar(s); return p; };
  const charT = (ch, col, px, font) => cvs('ch' + ch + col + (px || 80), 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = col; g2.shadowColor = col; g2.shadowBlur = 10; g2.font = 'bold ' + (px || 80) + 'px ' + (font || 'serif'); g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(ch, W / 2, H / 2 + 4); });
  /* 五行:木火土金水的顏色(相生順序) */
  const WX = [['木', 0x50c050, '#70e070'], ['火', 0xff5020, '#ff8040'], ['土', 0xc09040, '#e8c070'], ['金', 0xe8e0c0, '#ffffff'], ['水', 0x3080e0, '#60b0ff']];
  const ZOD = '鼠牛虎兔龍蛇馬羊猴雞狗豬'.split('');
  const CROW_OPT = { legs3: true, slim: true, tail: 'long', wing: { c: 0x18181e, c2: 0x22222a, e: 0xffa020, eI: 0.4 } }, COCK_OPT = { crest: true, wattle: true, tail: 'sickle', wing: { c: 0xffa040, c2: 0xe8b040, e: 0xfff0c0, eI: 0.35 } };
  /* 這一派用到的生物形狀先丟給背景執行緒算好,第一次觸發不會卡一下 */
  if (typeof setTimeout !== 'undefined') setTimeout(() => { try { if (X.prewarm) X.prewarm([['bird', CROW_OPT], ['bird', COCK_OPT], ['bull', null], ['rabbit', null], ['dog', null], ['cat', null]]); } catch (e) { } }, 3000);

  /* 1 五行輪盤:五行連擊加成提高 —— 一個五角形的轉盤,五個角各一顆五行色的珠(木綠、火紅、土黃、金白、水藍),珠與珠之間是相生的箭頭;
     發動時轉盤在主角頭上轉一格,五顆珠依相生順序一顆接一顆亮,最後一圈五色光環 */
  D('gzWheel', {
    z: '五角各一顆五行色珠、珠間畫相生箭頭的五角轉盤 → 在主角頭上轉一格、五顆珠依相生順序一顆接一顆亮 → 一圈五色光環',
    c: 0xe8c070, c1: 0x50c050, arrive: 'form',
    model: () => { const g = group(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2, b = (i + 1) / 5 * TAU - Math.PI / 2; g.add(mesh(sph('gwB', 0.07, 12, 8), glow({ c: WX[i][1], e: 0xffffff, I: 1.5 }), [Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0]));
      const mx = (Math.cos(a) + Math.cos(b)) * 0.15, my = (Math.sin(a) + Math.sin(b)) * 0.15; g.add(mesh(box('gwEdge', 0.015, 0.33, 0.015), M.gold({ c: 0xc0a050 }), [mx, my, 0], [0, 0, Math.atan2(Math.sin(b) - Math.sin(a), Math.cos(b) - Math.cos(a)) - Math.PI / 2])); } return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(t * 0.6); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); above(g, 1, 2.4, (t) => { faceCam(g); g.rotateZ(-ease.out(seg(t, 0, 0.3)) * TAU / 5); g.children.forEach((ch, i) => { if (i % 2 === 0) ch.scale.setScalar(1 + (t > 0.1 + i * 0.04 && t < 0.25 + i * 0.04 ? 0.8 : 0)); }); g.scale.setScalar(s * 1.5); }, { out: 0.3 }); }
      later(0.5, () => { const h = heroAt(0); WX.forEach((w, i) => ring(h.x, h.z, 1 + i * 0.15, { c: w[1], life: 0.4, w: 0.04 })); });
    }
  });

  /* 2 相剋玉環:這次的五行剋上一次的,對最近的怪追加 —— 一個青玉圓環,環內刻著五芒星(相剋的路線);
     發動時一個大大的五芒星從主角腳下畫到怪身上(五條剋線依序點亮),剋線末端一道光打在最近的怪身上 */
  const pentT = () => cvs('pentagram', 192, 192, (g2, W, H) => { g2.clearRect(0, 0, W, H); const c0 = W / 2; g2.lineWidth = 6; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU - Math.PI / 2, b = (i + 2) / 5 * TAU - Math.PI / 2; g2.strokeStyle = WX[i][2]; g2.shadowColor = WX[i][2]; g2.shadowBlur = 10; g2.beginPath(); g2.moveTo(c0 + Math.cos(a) * 84, c0 + Math.sin(a) * 84); g2.lineTo(c0 + Math.cos(b) * 84, c0 + Math.sin(b) * 84); g2.stroke(); } });
  D('gzKeRing', {
    z: '環內刻五芒星(相剋路線)的青玉圓環 → 一個大五芒星從主角腳下畫出、五條剋線依序點亮 → 剋線末端一道光打在最近的怪身上',
    c: 0x60c0a0, c1: 0xffffff, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(tor('gkR', 0.3, 0.045, 10, 32), M.jade({ c: 0x50b090, e: 0xc0ffe0 }))); const f = flatN(pentT(), 0.55); g.add(f); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(t * 0.4); },
    fire(c) {
      const s = c.sc, h = heroAt(0), p = tp(c);
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => { faceCam(g); g.scale.setScalar(s * 0.8); }); }
      if (ok()) { const st = flatGround(pentT(), 2.4 * s / BIG, 0xffffff, 0.9); show(st, 0.8, (t) => { st.position.set(h.x, 0.07, h.z); st.rotation.z = t * 1.2; st.material.opacity = 0.9 * Math.min(1, t / 0.2) * (1 - seg(t, 0.5, 0.8)); }, { in: 0.05, out: 0 }); }
      WX.forEach((w, i) => later(0.04 * i, () => { const a = i / 5 * TAU - Math.PI / 2 + 1.2 * 0.3, r = 1.2 * s / BIG, x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r; if (ok()) { const o = mesh(sph('gkOrb', 0.12, 12, 8), glow({ c: w[1], e: 0xffffff, I: 1.6 })); show(o, 0.6, (t) => { o.position.set(x, 0.25 + t * 0.9, z); fadeEn(o.material, 1 - seg(t, 0.35, 0.6)); }, { in: 0.05, out: 0 }); } pt({ x, y: 0.1, z, vy: 2, life: 0.4, c: w[1], c1: w[1], shape: 'spark', size: 0.07, stretch: 3, I: 1.5 }); }));
      if (ok()) { const jr = mesh(tor('gkJade', 1.25, 0.05, 6, 40), M.jade({ c: 0x50b090, e: 0xc0ffe0 })); show(jr, 0.8, (t) => { jr.position.set(h.x, 0.1, h.z); jr.rotation.set(Math.PI / 2, 0, -t * 1.5); jr.scale.setScalar(s / BIG); }, { in: 0.1, out: 0.3 }); }
      later(0.3, () => { bolt(v3(h.x, 0.3, h.z), v3(p.x, p.e ? eh(p.e) : 0.9, p.z), { c: 0xc0ffe0, w: 0.08, life: 0.25, jag: 0.1 }); if (ok()) { const k = flatN(charT('剋', '#c0ffe0', 90), 0.9); atPt(k, 0.5, p, (p.e ? eh(p.e) : 0.9) + 0.5, () => faceCam(k), { in: 0.05, out: 0.2 }); } burst(p.x, 0.9, p.z, { n: 8, c: 0xffffff, c1: 0x60c0a0, shape: 'star', speed: 2, life: 0.3, size: 0.07 }); });
    },
    fx: { zap: false }
  });

  /* 3 建木種子:施放木屬性的牌後,腳下長出藤蔓 —— 一顆青銅色的神樹種子(外殼裂開、冒出一根嫩芽);
     發動時主角腳下一圈藤蔓從地裡捲出來、沿地面往外爬,藤上一片片嫩葉張開(踩到的怪被纏住變慢) */
  D('gzSeed', {
    z: '外殼裂開冒出一根嫩芽的青銅神樹種子 → 主角腳下一圈藤蔓從地裡捲出、沿地面往外爬 → 藤上一片片嫩葉張開',
    c: 0x60b040, c1: 0xc0ff80, arrive: 'rise',
    model: () => { const g = group(); g.add(mesh(sph('gsS', 0.2, 16, 12), solid({ c: 0x5a6a3a, e: 0xa0e060, h: 0xd0ffa0, metal: 0.5, rimK: 0.6, I: 1, vein: 1, vp: 8, ns: 3, glow: 0.05 }), null, null, [1, 1.2, 1]));
      g.add(mesh(taper('gsSprout', [[0, 0.2, 0], [0.04, 0.35, 0], [0.02, 0.5, 0.03]], [0.025, 0.018, 0.008], 6), std({ color: 0x70c040, emissive: 0x204010, emissiveIntensity: 0.5 }))); g.add(mesh(sph('gsLeaf', 0.06, 8, 6), std({ color: 0x80d050, emissive: 0x204010, emissiveIntensity: 0.5 }), [0.06, 0.5, 0.03], null, [1.6, 0.3, 0.8])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; },
    fire(c) {
      const s = c.sc, h0 = heroAt(0), n = lowQ() ? 3 : 6, vm = std({ color: 0x5a9a32, roughness: 0.7, emissive: 0x2a5010, emissiveIntensity: 0.7 });
      for (let i = 0; i < n; i++) { if (!ok()) continue; const a = i / n * TAU + R() * 0.3, pts = []; for (let k = 0; k <= 6; k++) { const u = k / 6, r = 0.3 + u * 1.8 * s / BIG, aa = a + Math.sin(u * 5) * 0.3; pts.push([Math.sin(aa) * r, 0.05 + Math.sin(u * Math.PI) * 0.15, Math.cos(aa) * r]); }
        const v = mesh(tube('gsVine' + i, pts, 0.055, 5), vm); v.geometry.setDrawRange(0, 0); const cnt = v.geometry.index ? v.geometry.index.count : 0;
        show(v, 2, (t) => { v.position.set(h0.x, 0, h0.z); v.geometry.setDrawRange(0, Math.floor(cnt * ease.out(seg(t, 0, 0.5)) / 6) * 6); }, { in: 0, out: 0.4 });
        later(0.3, () => { const q = pts[4]; burst(h0.x + q[0], 0.15, h0.z + q[2], { n: 3, c: 0xa0f060, c1: 0x408020, shape: 'feather', speed: 0.6, life: 0.6, size: 0.07, grav: -0.3 }); }); }
    }
  });

  /* 4 金烏之羽:火屬性技能命中時機率點燃 —— 一根黑亮的烏鴉羽(羽根處一枚小小的金色太陽);
     發動時一隻三足金烏(黑羽金邊、背後一輪小太陽)從怪頭上啄一下,啄的地方綻開兩圈火環(兩層燃燒) */
  D('gzCrowFeather', {
    z: '羽根一枚金色小太陽的黑亮烏鴉羽 → 三足金烏(黑羽金邊、背後一輪小太陽)從怪頭上啄一下 → 啄的地方綻開兩圈火環',
    c: 0x1a1a20, c1: 0xffb020, arrive: 'drop',
    model: () => { const L = [], g = group(mesh(plane('gcF', 0.24, 0.9), K2.featherM ? K2.featherM(0x14141a, L) : std({ color: 0x14141a, side: T.DoubleSide }, L))); g.add(mesh(sph('gcSun', 0.06, 10, 8), glow({ c: 0xffb020, e: 0xffffff, I: 1.8 }), [0, -0.42, 0.01])); g.userData.mats = L; return g; },
    idle: (g, t) => { g.rotation.set(0, t * 1.3, Math.sin(t * 2) * 0.3); },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (ok(2) && X.beast) { const b = X.beast('bird', { pal: { base: 0x14141a, breast: 0x1a1a22, head: 0x14141a, beak: 0xd8a020, eye: 0xffd040, leg: 0xd8a020 }, opt: CROW_OPT });
        const sun = halo(0xffb020, 0.9, 0.7); b.add(sun); sun.position.set(0, 0.6, -0.3);
        atPt(b, 0.6, p, 0, (t) => { const q = seg(t, 0, 0.3); b.position.y = y + 0.9 - Math.sin(q * Math.PI) * 0.4; b.rotation.set(Math.sin(q * Math.PI) * 0.6, face(), 0, 'YXZ'); b.scale.setScalar(s * 0.55); if (b.run) b.run(t, 0.6); }, { out: 0.2 }); }
      [0, 1].forEach(i => later(0.2 + i * 0.12, () => { if (!ok()) return; const r0 = mesh(tor('gcRing', 0.5, 0.04, 4, 24), glow({ c: 0xff5010, e: 0xffd080, I: 1.6, flow: 6 })); atPt(r0, 0.5, p, y - 0.2 + i * 0.3, (t) => { r0.rotation.x = Math.PI / 2; r0.scale.setScalar(s * 0.7 * (0.6 + t)); fadeEn(r0.material, 1 - seg(t, 0.3, 0.5)); }, { in: 0.05, out: 0 }); burst(p.x, y, p.z, { n: 6, c: 0xffe0a0, c1: 0xff3000, shape: 'ember', speed: 2, life: 0.35, size: 0.06 }); }));
    }
  });

  /* 5 息壤陶罐:施放土屬性的牌得護盾 —— 一個灰陶小罐(罐口封著一團會自己長大的土);
     發動時罐口的土「噗」地湧出,在主角腳邊漲成一圈小土丘把主角圍住,土丘表面一層黃色的護盾光 */
  D('gzSoilJar', {
    z: '罐口封著一團會自己長大的土的灰陶小罐 → 罐口的土噗地湧出 → 在主角腳邊漲成一圈小土丘圍住主角、土丘表面一層黃色護盾光',
    c: 0x9a8070, c1: 0xe8c070, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(lathe('sjJar', [[0, -0.25], [0.15, -0.22], [0.2, -0.05], [0.16, 0.12], [0.1, 0.18], [0.12, 0.22]], 18), M.stone({ c: 0x8a7a6a, rimK: 0.5 }))); g.add(mesh(sph('sjSoil', 0.12, 12, 8), M.stone({ c: 0x7a5a30, e: 0xe0b060, vein: 1.5 }), [0, 0.26, 0], null, [1, 0.7, 1])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.7; g.children[1].scale.setScalar(1 + Math.sin(t * 3) * 0.08); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 0.6, () => { followHero(g, 1.4, 0.2, 0.45); g.scale.setScalar(s * 0.7); }, { out: 0.2 }); }
      later(0.15, () => { if (!ok(2)) return; const mound = mesh(gc('la:sjMound', () => new T.LatheGeometry([[0.55, 0], [0.75, 0.15], [0.85, 0.3], [0.95, 0.15], [1.05, 0]].map(p => new T.Vector2(p[0], p[1])), 28)), M.stone({ c: 0x8a6a40, e: 0xe0b060, vein: 1.4, rimK: 0.5 }));
        show(mound, 1, (t) => { followHero(mound, 0, 0, 0); mound.scale.set(s / BIG, ease.back(seg(t, 0, 0.25)) * s / BIG + 0.01, s / BIG); }, { in: 0, out: 0.35 });
        const sh = mesh(tor('sjShield', 0.85, 0.05, 4, 32), glow({ c: 0xe8c070, e: 0xfff0c0, I: 1.2 })); show(sh, 0.9, (t) => { followHero(sh, 0.35 + t * 0.4, 0, 0); sh.rotation.x = Math.PI / 2; sh.scale.setScalar(s / BIG); fadeEn(sh.material, 1 - seg(t, 0.5, 0.9)); }, { in: 0.1, out: 0 });
        burst(heroAt(0).x, 0.2, heroAt(0).z, { n: lowQ() ? 5 : 10, c: 0xc0a070, c1: 0x5a4020, shape: 'shard', speed: 2, life: 0.4, size: 0.06, grav: 5 }); });
    }
  });

  /* 6 干將劍柄:施放金屬性的牌時,多射一把飛劍 —— 一截古劍柄(纏著黑色絲繩、劍格是一對龜蛇紋),劍身斷了只剩一截;
     子彈是一把完整的青銅飛劍(劍身有龜裂紋、劍尖一點寒光),筆直地飛、後面拖一道細細的金色劍氣 */
  D('gzHilt', {
    z: '纏黑絲繩、劍格龜蛇紋、劍身只剩一截的古劍柄 → 子彈是一把完整的青銅飛劍(劍身龜裂紋、劍尖一點寒光)→ 後面拖細細的金色劍氣',
    c: 0x8a8060, c1: 0xfff0c0, arrive: 'drop',
    sword: () => { const g = group(); g.add(mesh(ext('ghBlade', () => shape([[-0.04, 0], [0.04, 0], [0.035, 0.6], [0, 0.7], [-0.035, 0.6]]), 0.012, 0.004), solid({ c: 0x8a9070, e: 0xffe0a0, h: 0xffffff, metal: 0.85, rimK: 0.8, I: 1, vein: 0.8, vp: 12, ns: 5, glow: 0.05 })));
      g.add(mesh(box('ghGuard', 0.16, 0.03, 0.04), M.gold({ c: 0x8a7040 }), [0, -0.02, 0])); g.add(mesh(cyl('ghGrip', 0.018, 0.02, 0.18, 6), std({ color: 0x1a1a1a, roughness: 1 }), [0, -0.12, 0])); return g; },
    model() { const g = this.sword(); g.children[0].scale.y = 0.35; return g; },
    idle: (g, t) => { g.rotation.set(0, t * 1.2, 0.2); },
    fire(c) { const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 0.8, () => { const h = heroAt(1.3, 0.75); g.position.copy(h); g.rotation.set(0, face(), 0); g.scale.setScalar(s * 1.6); }, { out: 0.2 }); }
      if (ok()) { const gb = mesh(ext('ghGhost', () => shape([[-0.045, 0], [0.045, 0], [0.04, 0.6], [0, 0.72], [-0.04, 0.6]]), 0.01, 0.004), glow({ c: 0xffd060, e: 0xffffff, I: 1.3, core: 0.3, flow: 4 }));
        show(gb, 0.75, (t) => { const h = heroAt(1.3, 0.75); gb.position.set(h.x, h.y + 0.18 * s, h.z); gb.rotation.set(0, face(), 0); gb.scale.set(s * 1.6, s * 1.6 * ease.out(seg(t, 0.05, 0.35)) + 0.01, s * 1.6); fadeEn(gb.material, 1 - seg(t, 0.5, 0.75)); }, { in: 0, out: 0 }); }
      for (let i = 0; i < (lowQ() ? 4 : 9); i++) later(i * 0.04, () => { const h = heroAt(1.3, 0.75), a = i * 1.4; pt({ x: h.x + Math.sin(a) * 0.35, y: h.y, z: h.z + Math.cos(a) * 0.35, vy: 2.2, cx: h.x, cz: h.z, radial: -0.6, life: 0.4, c: 0xfff0c0, c1: 0xd0a040, shape: 'spark', size: 0.06, stretch: 2.5, I: 1.7 }); });
      later(0.35, () => { const h = heroAt(0); ring(h.x, h.z, 0.9 * s / BIG, { c: 0xffe0a0, life: 0.35, w: 0.04 }); }); },
    fx: { bullet(b) { if (!ok()) return; const sw = SIG.gzHilt.sword(), g = group(sw); sw.rotation.x = Math.PI / 2; sw.position.z = -0.3; K2.onBullet(b, g, { upd: (t) => { if (R() < 0.6) pt({ x: b.x, y: 0.9, z: b.z, life: 0.25, c: 0xfff0c0, c1: 0xd0a040, shape: 'spark', size: 0.05, stretch: 2, I: 1.6 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 6, c: 0xffffff, c1: 0xffe0a0, shape: 'spark', speed: 2.5, life: 0.25, size: 0.05 }); } }
  });

  /* 7 北冥鯤鱗:水屬性技能命中的怪潮濕 —— 一片巨大的深藍魚鱗(鯤的鱗,上面一圈圈年輪般的水紋,邊緣泛銀);
     發動時一片大鯤鱗的虛影浮在怪頭上,鱗片邊緣一直往下滴水,怪身上掛滿一層亮晶晶的水珠 */
  D('gzKunScale', {
    z: '一圈圈年輪般水紋、邊緣泛銀的巨大深藍鯤鱗 → 大鱗片虛影浮在怪頭上、邊緣一直往下滴水 → 怪身上掛滿一層亮晶晶的水珠',
    c: 0x2050a0, c1: 0xc0e0ff, arrive: 'form',
    scaleT: () => cvs('kunScale', 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = '#1e4a90'; g2.beginPath(); g2.moveTo(W / 2, 8); g2.quadraticCurveTo(W - 6, H * 0.4, W / 2, H - 6); g2.quadraticCurveTo(6, H * 0.4, W / 2, 8); g2.fill(); g2.strokeStyle = 'rgba(200,230,255,0.7)'; g2.lineWidth = 2; for (let i = 1; i < 5; i++) { g2.beginPath(); g2.ellipse(W / 2, H * 0.62, i * 10, i * 12, 0, Math.PI, TAU); g2.stroke(); } g2.strokeStyle = '#e0f0ff'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(W / 2, 8); g2.quadraticCurveTo(W - 6, H * 0.4, W / 2, H - 6); g2.quadraticCurveTo(6, H * 0.4, W / 2, 8); g2.stroke(); }),
    model() { const g = group(flatN(this.scaleT(), 0.7)); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t) * 0.2); },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (ok()) { const sc = flatN(this.scaleT(), 1.5 * s / BIG, 0.95); K.decal && K.decal(p.x, p.z, 1.1 * s / BIG, 3, { life: 1.2 }); atPt(sc, 1, p, y + 1, (t) => { faceCam(sc); sc.rotateZ(Math.sin(t * 3) * 0.15); }, { in: 0.15, out: 0.3 }); }
      for (let i = 0; i < (lowQ() ? 5 : 12); i++) later(i * 0.06, () => pt({ x: p.x + rnd(-0.3, 0.3), y: y + 0.7, z: p.z + rnd(-0.1, 0.1), vy: -2, life: 0.45, c: 0xd0f0ff, c1: 0x3080e0, shape: 'bubble', size: 0.05, grav: 4, I: 1.4 }));
      later(0.2, () => burst(p.x, y, p.z, { n: lowQ() ? 5 : 10, c: 0xe0f8ff, c1: 0x60a0e0, shape: 'star', speed: 0.6, life: 0.8, size: 0.05, jit: 0.5, jitY: 0.6 }));
    }
  });

  /* 8 生肖銅鈴:照五行相生順序出牌時,機率敲響銅鈴 —— 一顆圓圓的銅鈴鐺(球形、下面一道開口,紅繩上掛著十二生肖小木牌);
     發動時銅鈴在主角頭上一晃,一圈十二生肖字繞著主角排成一環、往外擴到 2.5 格,擴過去的怪被震暈 */
  D('gzBell', {
    z: '球形、下面一道開口、紅繩掛十二生肖小木牌的圓銅鈴 → 在主角頭上一晃 → 十二生肖字排成一環往外擴到 2.5 格',
    c: 0xc09040, c1: 0xffe0a0, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(sph('gbB', 0.2, 18, 12), solid({ c: 0xb08838, e: 0xffd080, h: 0xffffff, metal: 0.7, rimK: 0.7, I: 1, glow: 0.05 }))); g.add(mesh(box('gbSlit', 0.3, 0.02, 0.04), new T.MeshBasicMaterial({ color: 0x201008 }), [0, -0.08, 0.17]));
      g.add(mesh(cyl('gbCord', 0.012, 0.012, 0.3, 5), std({ color: 0xc02020 }), [0, 0.32, 0])); for (let i = 0; i < 3; i++) g.add(mesh(box('gbTag', 0.06, 0.1, 0.01), M.wood({ c: 0xb08850 }), [(i - 1) * 0.08, 0.4 - Math.abs(i - 1) * 0.05, 0.02])); return g; },
    idle: (g, t) => { g.rotation.z = Math.sin(t * 5) * 0.25; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); above(g, 0.8, 2.4, (t) => { g.rotation.z = Math.sin(t * 30) * 0.4 * (1 - seg(t, 0.2, 0.6)); g.scale.setScalar(s * 0.8); }, { out: 0.2 }); }
      later(0.15, () => { const h = heroAt(0), n = lowQ() ? 6 : 12; ZOD.slice(0, n).forEach((ch, i) => { if (!ok()) return; const a = i / n * TAU, gl = flat(charT(ch, '#ffe0a0', 70), 0.4); show(gl, 0.55, (t) => { const d = lerp(0.5, 2.5 * s / BIG, ease.out(t / 0.55)); gl.position.set(h.x + Math.sin(a) * d, 0.8, h.z + Math.cos(a) * d); faceCam(gl); gl.material.opacity = 1 - seg(t, 0.35, 0.55); }, { in: 0.05, out: 0 }); }); ring(h.x, h.z, 2.5 * s / BIG, { c: 0xffd080, life: 0.5, w: 0.06 }); });
    },
    fx: { shock: false }
  });

  /* 9 天干硃筆:連擊每到 5 的倍數,下一張牌傷害提升 —— 一支硃砂毛筆(竹桿、筆尖飽沾紅墨);
     發動時毛筆在主角面前的空中寫下一道又粗又亮的紅色筆畫(由細到粗、收筆時甩出墨點),筆畫一閃化進主角身上 */
  D('gzBrush', {
    z: '竹桿、筆尖飽沾紅墨的硃砂毛筆 → 在主角面前空中寫下一道又粗又亮的紅色筆畫(由細到粗、收筆甩墨點)→ 筆畫一閃化進主角身上',
    c: 0xc02010, c1: 0xffd0a0, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(cyl('gbrS', 0.025, 0.025, 0.7, 8), M.wood({ c: 0xc0a060 }), [0, 0.15, 0])); g.add(mesh(cone('gbrTip', 0.05, 0.2, 10), std({ color: 0xc01810, roughness: 0.6, emissive: 0x600000, emissiveIntensity: 0.5 }), [0, -0.3, 0], [Math.PI, 0, 0])); g.add(mesh(tor('gbrBand', 0.03, 0.008, 4, 10), M.gold(), [0, -0.18, 0], [Math.PI / 2, 0, 0])); return g; },
    idle: (g, t) => { g.rotation.set(0.4, t * 0.9, 0); },
    fire(c) {
      const s = c.sc, a = face();
      if (ok()) { const g = this.model(c); show(g, 0.6, (t) => { const q = ease.inOut(seg(t, 0, 0.4)), h = heroAt(1.2 + Math.sin(q * Math.PI) * 0.4, 0.8, lerp(-0.6, 0.6, q)); g.position.copy(h); g.rotation.set(-0.8, a, -0.3, 'YXZ'); g.scale.setScalar(s * 0.75); }, { out: 0.15 }); }
      if (ok()) { const st = mesh(taper('gbrStroke', [[-0.6, 0, 0], [-0.2, 0.25, 0], [0.2, 0.2, 0], [0.6, -0.05, 0]], [0.01, 0.06, 0.09, 0.03], 6), glow({ c: 0xff2010, e: 0xffd0a0, I: 1.6, core: 0.4 }));
        show(st, 0.7, (t) => { const h = heroAt(1.3, 0.8); st.position.copy(h); faceCam(st); st.scale.set(1.6 * s / BIG * ease.out(seg(t, 0, 0.4)) + 0.01, 1.6 * s / BIG, 1.6 * s / BIG); fadeEn(st.material, 1 - seg(t, 0.45, 0.7)); }, { in: 0, out: 0 }); }
      later(0.4, () => { const h = heroAt(1.2, 0.8, 0.6); burst(h.x, h.y, h.z, { n: 6, c: 0xff3020, c1: 0x600000, shape: 'bubble', speed: 2, life: 0.4, size: 0.05, grav: 4, a: a + Math.PI / 2, spread: 1 }); });
    }
  });

  /* 10 六合紅繩:施放地支六合後回血 —— 一條紅絲繩,中間編成一個中國結(盤長結);
     發動時一條紅繩從主角身上往外繞一大圈再收回來,在主角胸前打成一個發光的中國結,結裡飄出幾顆紅色的回血光點 */
  D('gzRedCord', {
    z: '中間編成盤長中國結的紅絲繩 → 從主角身上往外繞一大圈再收回 → 在胸前打成發光的中國結、結裡飄出紅色回血光點',
    c: 0xd02020, c1: 0xffd080, arrive: 'form',
    knot: () => { const g = group(), m = glow({ c: 0xd02020, e: 0xff8060, I: 1.2, core: 0.3, flow: 2 }); g.add(mesh(gc('rcKnot', () => new T.TorusKnotGeometry(0.15, 0.025, 80, 6, 3, 4)), m)); for (let i = 0; i < 4; i++) g.add(mesh(cyl('rcTas', 0.008, 0.004, 0.25, 4), std({ color: 0xd02020 }), [(i - 1.5) * 0.02, -0.3, 0])); return g; },
    model() { return this.knot(); },
    idle: (g, t) => { faceCam(g); g.children[0].rotation.z = t * 0.6; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const lp = mesh(tor('rcLoop', 1, 0.02, 4, 40), glow({ c: 0xd02020, e: 0xff8060, I: 1.3 })); show(lp, 0.5, (t) => { followHero(lp, 1, 0, 0); lp.rotation.x = Math.PI / 2; lp.scale.setScalar(s / BIG * (t < 0.2 ? ease.out(t / 0.2) * 1.4 : 1.4 - ease.inQ(seg(t, 0.2, 0.5)) * 1.3)); }, { in: 0, out: 0.05 }); }
      later(0.45, () => { if (ok()) { const k = this.knot(); show(k, 0.8, () => { followHero(k, 1.1, 0.35, 0); faceCam(k); k.scale.setScalar(s * 0.8); }, { in: 0.15, out: 0.3 }); }
        for (let i = 0; i < (lowQ() ? 3 : 7); i++) pt({ x: heroAt(0).x + rnd(-0.3, 0.3), y: 1.1, z: heroAt(0).z + rnd(-0.3, 0.3), vy: 1, life: 0.7, c: 0xff8080, c1: 0xd02020, shape: 'dot', size: 0.08, I: 1.6, delay: i * 0.04 }); });
    },
    fx: { puff: false }
  });

  /* 11 五合同心鎖:施放天干五合後得護盾 —— 一把金色的心形長命鎖(鎖面兩顆心合在一起,下面垂三個小鈴);
     發動時兩半心形金片從主角左右飛來、「喀」地扣在主角胸前,鎖面一亮,一層金色的心形護盾光往外撐開 */
  D('gzLock', {
    z: '鎖面兩顆心合在一起、下垂三個小鈴的金色心形長命鎖 → 兩半心形金片從左右飛來扣在主角胸前 → 鎖面一亮、金色心形護盾光撐開',
    c: 0xe8b040, c1: 0xfff0c0, arrive: 'form',
    halfH: (sd) => { const m = mesh(gc('ex:glHalf' + sd, () => { const s0 = new T.Shape(); s0.moveTo(0, -0.2); s0.bezierCurveTo(sd * 0.24, -0.02, sd * 0.22, 0.2, 0, 0.1); s0.lineTo(0, -0.2); const g = new T.ExtrudeGeometry(s0, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }); g.translate(0, 0, -0.025); return g; }), M.gold({ c: 0xe8b040, rimK: 0.9 })); return m; },
    model() { const g = group(this.halfH(-1), this.halfH(1)); for (let i = 0; i < 3; i++) g.add(mesh(sph('glBell', 0.025, 8, 6), M.gold(), [(i - 1) * 0.06, -0.27, 0])); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t * 1.5) * 0.15); },
    fire(c) {
      const s = c.sc;
      [-1, 1].forEach(sd => { if (!ok()) return; const hf = this.halfH(sd); show(hf, 0.9, (t) => { const q = ease.inQ(seg(t, 0, 0.25)), h = heroAt(1.1, 0.35, sd * lerp(1.4, 0, q)); hf.position.copy(h); faceCam(hf); hf.scale.setScalar(s * 1.15); }, { in: 0.05, out: 0.3 }); });
      later(0.25, () => { const h = heroAt(1.1, 0.35); burst(h.x, h.y, h.z, { n: 6, c: 0xffffff, c1: 0xffd060, shape: 'star', speed: 1.5, life: 0.3, size: 0.08 }); if (ok()) { const hs = mesh(gc('ex:glHeartBig', () => { const s0 = new T.Shape(); s0.moveTo(0, -0.6); s0.bezierCurveTo(0.7, -0.05, 0.65, 0.55, 0, 0.25); s0.bezierCurveTo(-0.65, 0.55, -0.7, -0.05, 0, -0.6); return new T.ShapeGeometry(s0); }), glow({ c: 0xffc040, e: 0xfff0c0, I: 1.1, rim: 1.2, core: 0.1 }));
        show(hs, 0.6, (t) => { const hh = heroAt(1, 0.1); hs.position.copy(hh); faceCam(hs); hs.scale.setScalar(s / BIG * lerp(0.5, 1.6, ease.out(t / 0.6))); fadeEn(hs.material, 0.8 * (1 - seg(t, 0.3, 0.6))); }, { in: 0, out: 0 }); } });
    }
  });

  /* 12 三合羅盤:施放三合局大招後返還能量 —— 一面三角形的銅羅盤(三個角各刻一個地支、中間一根三叉指針);
     發動時地上亮出一個大三角形,三個角各一個生肖字,三條邊依序點亮,一股藍色能量從三個角流回主角 */
  D('gzLuopan', {
    z: '三個角各刻一個地支、中間三叉指針的三角形銅羅盤 → 地上亮出大三角形、三個角各一個生肖字、三條邊依序點亮 → 藍色能量從三角流回主角',
    c: 0xb08848, c1: 0x60a0ff, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(ext('glTri', () => shape([[0, 0.34], [0.3, -0.18], [-0.3, -0.18]]), 0.04, 0.01), M.gold({ c: 0xa08040, rimK: 0.7 }))); ['申', '子', '辰'].forEach((ch, i) => { const a = i / 3 * TAU + Math.PI / 2; const f = flat(charT(ch, '#ffe0a0', 70), 0.12); f.position.set(Math.cos(a) * 0.2, Math.sin(a) * 0.2 - 0.02, 0.03); g.add(f); }); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(t * 0.5); },
    fire(c) {
      const s = c.sc, h = heroAt(0), r = 1.8 * s / BIG, pick = [0, 4, 8].map(i => (i + ((R() * 4) | 0)) % 12);
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => { faceCam(g); g.scale.setScalar(s * 0.8); }); }
      const V = [0, 1, 2].map(i => { const a = face() + i / 3 * TAU; return at(h.x, h.z, a, r); });
      V.forEach((v, i) => { sig(ZOD[pick[i]], v.x, 0.3, v.z, { c: 0xffe0a0, e: 0xffffff, s: 0.5, life: 1, rise: 0.2, I: 1.4 }); later(0.1 + i * 0.12, () => { const w = V[(i + 1) % 3]; bolt(v3(v.x, 0.12, v.z), v3(w.x, 0.12, w.z), { c: 0xffd080, w: 0.04, life: 0.5, jag: 0.02 }); }); });
      later(0.5, () => V.forEach(v => { for (let j = 0; j < (lowQ() ? 2 : 4); j++) pt({ x: v.x, y: 0.4, z: v.z, cx: h.x, cz: h.z, radial: -4, vy: 1, life: 0.45, c: 0xa0d0ff, c1: 0x3060ff, shape: 'spark', size: 0.07, stretch: 2, I: 1.8, delay: j * 0.04 }); }));
    }
  });

  /* 13 靈鼠錢袋:撿到金幣時機率多拿一枚 —— 一個繡著小老鼠的紅布荷包(袋口探出一隻銀色小鼠頭、兩撇鬍子);
     發動時荷包口的小鼠一縮一探,叼出一枚方孔銅錢「叮」地丟到主角腳邊(跟貪婪錢袋的皮錢袋吐金幣不同) */
  D('gzRatPurse', {
    z: '繡小老鼠、袋口探出銀色小鼠頭的紅布荷包 → 小鼠一縮一探、叼出一枚方孔銅錢 → 叮地丟到主角腳邊',
    c: 0xc02020, c1: 0xffd060, arrive: 'drop',
    coin: () => { const g = group(mesh(gc('ex:rpCoin', () => { const s0 = new T.Shape(); s0.absarc(0, 0, 0.12, 0, TAU, false); const h = new T.Path(); h.moveTo(-0.035, -0.035); h.lineTo(0.035, -0.035); h.lineTo(0.035, 0.035); h.lineTo(-0.035, 0.035); h.lineTo(-0.035, -0.035); s0.holes.push(h); const g2 = new T.ExtrudeGeometry(s0, { depth: 0.02, bevelEnabled: false, curveSegments: 18 }); g2.center(); return g2; }), M.gold({ c: 0xb08830 }))); return g; },
    model() { const g = group(); g.add(mesh(sph('rpBag', 0.22, 16, 12), std({ color: 0xc02020, roughness: 0.8, emissive: 0x400808, emissiveIntensity: 0.3 }), [0, -0.05, 0], null, [1, 0.85, 0.9])); g.add(mesh(cyl('rpNeck', 0.08, 0.12, 0.1, 12), std({ color: 0xc02020, roughness: 0.8 }), [0, 0.17, 0])); g.add(mesh(tor('rpTie', 0.085, 0.015, 4, 12), M.gold(), [0, 0.18, 0], [Math.PI / 2, 0, 0]));
      const head = group(mesh(sph('rpHead', 0.07, 12, 8), M.silver({ c: 0xc0c0c8, rimK: 0.6 }), null, null, [1, 0.9, 1.3])); [-1, 1].forEach(sd => head.add(mesh(sph('rpEar', 0.03, 8, 6), M.silver({ c: 0xd0c0c8 }), [sd * 0.05, 0.05, -0.02]))); head.position.set(0, 0.27, 0.04); g.add(head); g.userData.head = head; return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; g.userData.head.position.y = 0.25 + Math.max(0, Math.sin(t * 3)) * 0.06; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 0.9, (t) => { followHero(g, 1.4, 0.2, 0.5); g.rotation.y = face() + Math.PI; g.userData.head.position.y = 0.22 + (t > 0.1 && t < 0.35 ? 0.1 : 0); g.scale.setScalar(s * 1.1); }, { out: 0.25 }); }
      later(0.3, () => { if (!ok()) return; const cn = this.coin(); cn.scale.setScalar(s * 1.8); const A = heroAt(1.6, 0.2, 0.5); fly(cn, { x: A.x, y: A.y, z: A.z }, heroAt(0.06, 0.6, 0.3), 0.4, 0.4, (q, t, o) => { o.rotation.x = t * 15; }, (B) => { burst(B.x, 0.15, B.z, { n: lowQ() ? 5 : 10, c: 0xfff0a0, c1: 0xc08020, shape: 'star', speed: 1.6, life: 0.4, size: 0.08 }); ring(B.x, B.z, 0.5, { c: 0xffd060, life: 0.35, w: 0.04 }); light(B.x, B.z, 0xffd060, 0.8, 0.25); }, { face: false }); });
    }
  });

  /* 14 鐵牛軛:衝刺撞到的怪暈眩 —— 一副黑鐵牛軛(彎木橫梁、兩個 U 形鐵環);
     發動時主角身前浮出一個黑鐵牛頭的衝撞虛影(兩支粗角往前),撞到的怪頭上冒出一圈轉圈的星星 */
  D('gzYoke', {
    z: '彎木橫梁、兩個 U 形鐵環的黑鐵牛軛 → 主角身前浮出黑鐵牛頭衝撞虛影(兩支粗角往前)→ 撞到的怪頭上冒一圈轉圈的星星',
    c: 0x3a3a40, c1: 0xffd060, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(tube('gyBeam', [[-0.4, 0, 0], [-0.2, 0.08, 0], [0.2, 0.08, 0], [0.4, 0, 0]], 0.04, 8), M.wood({ c: 0x6a4a2a }))); [-1, 1].forEach(sd => g.add(mesh(tor('gyU', 0.1, 0.02, 6, 14, Math.PI), M.dark({ c: 0x3a3a40, e: 0xffb060 }), [sd * 0.22, -0.02, 0], [0, 0, Math.PI]))); return g; },
    idle: (g, t) => { g.rotation.set(0.2, t * 0.8, 0); },
    fire(c) {
      const s = c.sc, a = face(), p = tp(c);
      if (ok(2) && X.beast) { const ox = X.beast('bull', { pal: { base: 0x2a2a30, belly: 0x3a3a40, horn: 0xd8c8a0 }, mat: { rim: 0xffc060, rimK: 1.6, em: 0x5a3a18, emI: 0.8 } }); show(ox, 0.5, (t) => { const f = at(P().x, P().z, a, 0.6 + ease.out(seg(t, 0, 0.3)) * 1.2); ox.position.set(f.x, 0, f.z); ox.rotation.set(0.15, a, 0, 'YXZ'); ox.scale.setScalar(s * 1.05); if (t > 0.1 && R() < 0.5) pt({ x: ox.position.x + rnd(-0.3, 0.3), y: 0.1, z: ox.position.z + rnd(-0.3, 0.3), vy: 0.5, life: 0.5, c: 0xc0a080, c1: 0x5a4a3a, shape: 'smoke', size: 0.12, size1: 0.3, I: 0.6 }); if (ox.run) ox.run(t, 1); }, { in: 0.05, out: 0.2 }); }
      later(0.3, () => { const y = p.e ? eh(p.e) + 0.7 : 1.6; for (let i = 0; i < (lowQ() ? 3 : 5); i++) { if (!ok()) continue; const st = mesh(oct('gyStar', 0.1, 1), glow({ c: 0xffe080, e: 0xffffff, I: 1.6 })), a0 = i / 5 * TAU; atPt(st, 0.7, p, y, (t) => { st.position.x += Math.sin(a0 + t * 8) * 0.35; st.position.z += Math.cos(a0 + t * 8) * 0.35; }, { in: 0.1, out: 0.2 }); } });
    }
  });

  /* 15 兵符虎符:生命低於 40% 時傷害提升 —— 一枚青銅虎符(一隻伏著的老虎,從中間縱向剖成兩半,身上刻錯金銘文);
     發動時兩半虎符在主角頭上「合符」,合起來的老虎一亮,主角背後一聲虎嘯的金色虎頭虛影,主角身上一層紅金色的戰氣 */
  D('gzTiger', {
    z: '伏虎形、縱向剖成兩半、刻錯金銘文的青銅虎符 → 兩半在頭上合符、合起來的老虎一亮 → 背後一聲虎嘯的金色虎頭虛影、身上一層紅金戰氣',
    c: 0x8a7040, c1: 0xff6030, arrive: 'form',
    half: (sd) => { const g = group(), m = solid({ c: 0x6a7a50, e: 0xffd080, h: 0xfff0c0, metal: 0.6, rimK: 0.6, I: 1, vein: 1, vp: 12, ns: 6, glow: 0.05 }); g.add(mesh(sph('gtBody', 0.14, 14, 10, sd > 0 ? 0 : Math.PI, Math.PI), m, [0, 0, 0], null, [2, 0.8, 1])); g.add(mesh(sph('gtHead', 0.08, 12, 8, sd > 0 ? 0 : Math.PI, Math.PI), m, [0.28, 0.05, 0])); return g; },
    model() { return group(this.half(1), this.half(-1)); },
    idle: (g, t) => { g.rotation.y = t * 0.7; },
    fire(c) {
      const s = c.sc;
      [-1, 1].forEach(sd => { if (!ok()) return; const hf = this.half(sd); show(hf, 0.8, (t) => { const q = ease.inQ(seg(t, 0, 0.25)), h = heroAt(2.3); hf.position.set(h.x, 2.3, h.z + sd * lerp(0.8, 0, q)); hf.rotation.y = face() + Math.PI / 2; hf.scale.setScalar(s * 0.8); }, { in: 0.05, out: 0.25 }); });
      later(0.25, () => { const h = heroAt(2.3); burst(h.x, 2.3, h.z, { n: 8, c: 0xfff0c0, c1: 0xffd060, shape: 'star', speed: 2, life: 0.3, size: 0.08 }); light(h.x, h.z, 0xff8040, 1.2, 0.3);
        if (ok(2) && X.beast) { const tg = X.beast('cat', { pal: { base: 0xe8a040, belly: 0xfff0d0, stripe: 0x201008 }, mat: { rim: 0xffd080, rimK: 1, em: 0x6a3008, emI: 0.6 } }); show(tg, 0.6, (t) => { const b = at(P().x, P().z, face(), -0.9); tg.position.set(b.x, 0, b.z); tg.rotation.set(-0.3 * Math.sin(seg(t, 0, 0.4) * Math.PI), face(), 0, 'YXZ'); tg.scale.setScalar(s * 0.7); }, { in: 0.1, out: 0.3 }); }
        if (ok()) { const aura = mesh(cyl('gtAura', 0.55, 0.45, 1.6, 16, true), glow({ c: 0xff4020, e: 0xffa040, I: 0.6, rim: 0.5, core: 0, flow: 6, ns: 4 })); show(aura, 0.9, (t) => { followHero(aura, 0.8, 0, 0); aura.rotation.y = t * 3; aura.scale.setScalar(s / BIG); fadeEn(aura.material, 0.8 * (1 - seg(t, 0.5, 0.9))); }, { in: 0.1, out: 0 }); } });
    }
  });

  /* 16 月兔搗藥杵:每層第一次生命低於 50% 時回血 —— 一根白玉藥杵(配一個小石臼),杵頭沾著白色藥粉;
     發動時月兔的身影在主角旁邊搗三下臼(每下濺一團白藥粉),頭上一輪淡淡的明月,藥粉化成綠色回血光往主角身上飄 */
  D('gzPestle', {
    z: '白玉藥杵配小石臼、杵頭沾白藥粉 → 月兔身影在主角旁搗三下臼、每下濺一團白藥粉 → 頭上一輪淡淡明月、藥粉化成綠色回血光飄向主角',
    c: 0xf0f0e8, c1: 0x80ff90, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(lathe('gpMortar', [[0, -0.15], [0.16, -0.14], [0.18, 0.02], [0.14, 0.04], [0, -0.06]], 18), M.stone({ c: 0x8a8890 }))); g.add(mesh(cyl('gpPestle', 0.035, 0.05, 0.45, 10), M.jade({ c: 0xf0f4f0 }), [0.02, 0.2, 0], [0, 0, 0.2])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.6; g.children[1].position.y = 0.2 + Math.abs(Math.sin(t * 4)) * 0.08; },
    fire(c) {
      const s = c.sc, f = heroAt(0, 0.2, 0.9);
      if (ok()) { const g = this.model(c); show(g, 1.1, (t) => { const ff = heroAt(0.15, 0.2, 0.9); g.position.copy(ff); g.scale.setScalar(s * 1.3); g.children[1].position.y = 0.2 + Math.abs(Math.sin(t * 8.5)) * 0.15; }, { out: 0.3 }); }
      if (ok(2) && X.beast) { const rb = X.beast('rabbit', { pal: { base: 0xf4f4f8, belly: 0xffffff, ear: 0xf0d0d8 }, mat: { rim: 0xc0e0ff, rimK: 0.9, em: 0x303040, emI: 0.4 } }); show(rb, 1.1, (t) => { const ff = heroAt(0, 0.2, 1.3); rb.position.copy(ff); rb.rotation.y = face() - Math.PI / 2; rb.scale.setScalar(s * 0.65); if (rb.run) rb.run(t * 0.5, 0.3); }, { in: 0.15, out: 0.3 }); }
      [0.15, 0.5, 0.85].forEach(d => later(d, () => { const ff = heroAt(0.3, 0.2, 0.9); burst(ff.x, 0.3, ff.z, { n: lowQ() ? 3 : 6, c: 0xffffff, c1: 0xc0c0c0, shape: 'smoke', speed: 0.8, life: 0.4, size: 0.08, size1: 0.18 }); }));
      if (ok()) { const mo = halo(0xe8f0ff, 1, 0.5); show(mo, 1.1, () => { const hh = heroAt(2.8, 0.2, 0.9); mo.position.copy(hh); }, { in: 0.2, out: 0.3 }); }
      later(0.9, () => { const h = heroAt(0.9); for (let i = 0; i < (lowQ() ? 4 : 8); i++) pt({ x: h.x + rnd(-0.4, 0.4), y: 0.3, z: h.z + rnd(-0.4, 0.4), vy: 1.4, life: 0.6, c: 0xa0ffb0, c1: 0x30c050, shape: 'dot', size: 0.07, I: 1.6, delay: i * 0.03 }); });
    }
  });

  /* 17 天狗項圈:擊敗敵人時機率,天狗撲向最近的怪 —— 一個鑲銅釘的紅皮項圈(掛一個小金鈴);
     發動時一隻赤紅毛、金眼的天狗從倒下的怪身上躍起,弧線撲到最近的怪身上一咬,咬的地方一圈紅金色的爪痕 */
  D('gzCollar', {
    z: '鑲銅釘、掛小金鈴的紅皮項圈 → 赤紅毛金眼的天狗從倒下的怪身上躍起 → 弧線撲到最近的怪身上一咬、一圈紅金爪痕',
    c: 0xb02818, c1: 0xffd060, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(tor('gcoR', 0.25, 0.04, 6, 28), std({ color: 0xa02018, roughness: 0.7 }))); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.add(mesh(sph('gcoStud', 0.018, 6, 5), M.gold(), [Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.035])); } g.add(mesh(sph('gcoBell', 0.05, 10, 8), M.gold(), [0, -0.31, 0])); return g; },
    idle: (g, t) => { g.rotation.set(0.5, t * 0.9, 0); },
    fire(c) {
      const p = tp(c), s = c.sc, o = (G.enemies || []).filter(e => alive(e) && e !== p.e).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      K.decal && K.decal(p.x, p.z, 0.8 * s / BIG, 0, { life: 0.8 }); ring(p.x, p.z, 0.9, { c: 0xff5020, life: 0.35, w: 0.05 });
      if (!ok(2) || !X.beast) return; const d = X.beast('dog', { pal: { base: 0xc02818, belly: 0xff8040, ear: 0x801008 }, mat: { rim: 0xffd060, rimK: 1, em: 0x601008, emI: 0.5 } }), B = o ? { x: o.x, y: 0, z: o.z } : { x: p.x + 1.5, y: 0, z: p.z };
      fly(d, { x: p.x, y: 0, z: p.z }, B, 0.5, 1.8, (q, t, ob) => { ob.scale.setScalar(s * 0.95); if (ob.run) ob.run(t, 1); if (R() < 0.5) pt({ x: ob.position.x, y: ob.position.y + 0.5, z: ob.position.z, life: 0.3, c: 0xffd060, c1: 0xff3010, shape: 'ember', size: 0.06, I: 1.6 }); }, (b) => { ring(b.x, b.z, 1.1, { c: 0xffb040, life: 0.4, w: 0.06 }); burst(b.x, 0.8, b.z, { n: lowQ() ? 5 : 10, c: 0xffd060, c1: 0xc02010, shape: 'ember', speed: 2.5, life: 0.4, size: 0.07 }); for (let i = 0; i < 3; i++) { if (!ok()) continue; const cl = mesh(box('gcoClaw', 0.07, 0.8, 0.01), glow({ c: 0xff4020, e: 0xffd060, I: 1.7 })); show(cl, 0.4, (t) => { cl.position.set(b.x + (i - 1) * 0.14, o ? eh(o) : 0.9, b.z); faceCam(cl); cl.rotateZ(0.5); fadeEn(cl.material, 1 - seg(t, 0.2, 0.4)); }, { in: 0.03, out: 0 }); } }, { face: true });
    }
  });

  /* 18 金雞冠:每進一個房間,怪物出現後全部暈眩 —— 一片火紅的雞冠(邊緣鋸齒狀、底下一圈金色羽毛);
     發動時主角頭上一隻金雞的身影昂首一啼,一圈圈金色的聲波往外擴滿整個房間,每隻怪頭上亮一顆小金星 */
  D('gzCrest', {
    z: '鋸齒邊、底下一圈金羽的火紅雞冠 → 主角頭上一隻金雞身影昂首一啼 → 一圈圈金色聲波擴滿房間、每隻怪頭上亮一顆小金星',
    c: 0xe02818, c1: 0xffd060, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(ext('gcrComb', () => shape([[-0.25, 0], [-0.2, 0.2], [-0.12, 0.08], [-0.05, 0.28], [0.03, 0.1], [0.1, 0.3], [0.17, 0.1], [0.25, 0.22], [0.27, 0]]), 0.06, 0.02), solid({ c: 0xd02018, e: 0xff6040, h: 0xffc0a0, metal: 0.05, rimK: 0.6, I: 1, glow: 0.1 })));
      for (let i = 0; i < 7; i++) g.add(mesh(cone('gcrF', 0.025, 0.12, 4), M.gold({ c: 0xe8b040 }), [-0.24 + i * 0.08, -0.04, 0], [0, 0, Math.PI])); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t * 2) * 0.1); },
    fire(c) {
      const s = c.sc;
      if (ok(2) && X.creature) { const ck = X.beast ? X.beast('bird', { pal: { base: 0xe8b040, breast: 0xf0c050, head: 0xe8b040, beak: 0xf0c040, leg: 0xf0c040, crest: 0xd82018 }, opt: COCK_OPT }) : null;
        if (ck) show(ck, 0.8, (t) => { followHero(ck, 1.8, 0, 0); ck.rotation.set(-0.4 * Math.sin(seg(t, 0.1, 0.5) * Math.PI), face(), 0, 'YXZ'); ck.scale.setScalar(s * 0.5); }, { in: 0.1, out: 0.25 }); }
      later(0.25, () => { const h = heroAt(0); [0, 0.15, 0.3].forEach((d, i) => later(d, () => ring(h.x, h.z, 3 + i * 1.5, { c: 0xffd060, life: 0.5, w: 0.06 }))); (G.enemies || []).filter(alive).slice(0, lowQ() ? 4 : 10).forEach((e, i) => later(0.2 + i * 0.03, () => sig('★', e.x, eh(e) + 0.6, e.z, { c: 0xffe080, e: 0xffffff, s: 0.3, life: 0.6, rise: 0.15, I: 1.5 }))); });
    },
    fx: { shock: false }
  });

  /* 19 福豬撲滿:每撿 20 枚金幣得護盾 —— 一隻圓滾滾的粉紅陶瓷豬撲滿(背上一道投幣口、肚子上一個「福」字);
     發動時撲滿在主角頭上一晃,投幣口噴出一串金幣,金幣落下時變成一片片金色的鱗甲貼在主角身上(護盾) */
  D('gzPiggy', {
    z: '背上投幣口、肚子一個「福」字的粉紅陶瓷豬撲滿 → 在頭上一晃、投幣口噴出一串金幣 → 金幣落下變成一片片金色鱗甲貼在主角身上',
    c: 0xf0a0b0, c1: 0xffd060, arrive: 'drop',
    model: () => { const g = group(), pm = solid({ c: 0xf0a0b0, e: 0xffd0d8, h: 0xffffff, metal: 0.2, rimK: 0.6, I: 1, glow: 0.05 }); g.add(mesh(sph('ppB', 0.25, 18, 14), pm, null, null, [1.2, 1, 1])); g.add(mesh(cyl('ppSnout', 0.08, 0.09, 0.08, 12), pm, [0.3, 0, 0], [0, 0, Math.PI / 2]));
      [[0.15, 0.12], [0.15, -0.12], [-0.15, 0.12], [-0.15, -0.12]].forEach(([x, z]) => g.add(mesh(cyl('ppLeg', 0.04, 0.04, 0.1, 8), pm, [x, -0.25, z]))); g.add(mesh(box('ppSlot', 0.14, 0.02, 0.02), new T.MeshBasicMaterial({ color: 0x301010 }), [0, 0.25, 0]));
      const fu = flat(charT('福', '#d02020', 80), 0.18); fu.material.blending = T.NormalBlending; fu.position.set(0, 0, 0.252); g.add(fu); return g; },
    idle: (g, t) => { g.rotation.set(0, t * 0.8, Math.sin(t * 3) * 0.08); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); above(g, 0.9, 2.4, (t) => { g.scale.setScalar(s * 1.1); g.rotation.set(0, face() + Math.PI / 2, Math.sin(t * 20) * 0.2 * (1 - seg(t, 0.2, 0.5))); }, { out: 0.25 }); }
      for (let i = 0; i < (lowQ() ? 4 : 8); i++) later(0.2 + i * 0.04, () => { if (!ok()) return; const cn = mesh(cyl('ppCoin', 0.11, 0.11, 0.02, 14), M.gold()), a = i / 8 * TAU; fly(cn, heroAt(2.6), () => { const h = heroAt(0.9); return { x: h.x + Math.sin(a) * 0.45, y: 0.6 + (i % 3) * 0.25, z: h.z + Math.cos(a) * 0.45 }; }, 0.35, 0.8, (q, t, o) => { o.rotation.x = t * 14; }, (B) => burst(B.x, B.y, B.z, { n: 3, c: 0xfff0a0, c1: 0xffc040, shape: 'star', speed: 0.8, life: 0.3, size: 0.06 }), { face: false }); });
    }
  });

  /* 20 燭龍之眼:每 10 秒燭龍睜眼,朝最近的怪噴出火線 —— 一隻巨大的金色豎瞳龍眼(眼皮是赤紅的鱗);
     發動時主角背後的半空睜開一隻巨大龍眼(眼皮從中間往上下分開),瞳孔一縮,一道又細又直的白熱火線射到最近的怪身上 */
  const eyeT = () => cvs('dragonEye', 128, 64, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = '#ffd040'; g2.beginPath(); g2.ellipse(W / 2, H / 2, 58, 26, 0, 0, TAU); g2.fill(); const r = g2.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, 26); r.addColorStop(0, '#fff8d0'); r.addColorStop(1, 'rgba(255,140,0,0.9)'); g2.fillStyle = r; g2.beginPath(); g2.ellipse(W / 2, H / 2, 40, 24, 0, 0, TAU); g2.fill(); g2.fillStyle = '#100400'; g2.beginPath(); g2.ellipse(W / 2, H / 2, 6, 22, 0, 0, TAU); g2.fill(); });
  D('gzCandle', {
    z: '眼皮是赤紅鱗片的巨大金色豎瞳龍眼 → 主角背後半空睜開(眼皮從中間往上下分開)、瞳孔一縮 → 一道細直的白熱火線射到最近的怪身上',
    c: 0xffb020, c1: 0xff4010, arrive: 'form',
    model: () => { const g = group(); const e = flat(eyeT(), 1, 0xffffff, 1); e.material.blending = T.NormalBlending; e.scale.set(0.6, 0.3, 1); g.add(e); [-1, 1].forEach(sd => g.add(mesh(sph('gceLid', 0.32, 16, 8, 0, Math.PI, 0, Math.PI / 2), solid({ c: 0xa02010, e: 0xff6030, h: 0xffc080, metal: 0.4, rimK: 0.6, I: 1, vein: 1, vp: 10, ns: 4, glow: 0.05, side: T.DoubleSide }), [0, sd * 0.01, 0.02], [sd > 0 ? 0 : Math.PI, 0, 0], [1, 0.5, 0.3]))); g.userData.lids = g.children.slice(1); return g; },
    idle: (g, t) => { faceCam(g); const o = 0.6 + Math.sin(t * 2) * 0.3; g.userData.lids.forEach((l, i) => { l.position.y = (i ? 1 : -1) * 0.02 * o; l.scale.y = 0.5 * (1 - o * 0.6); }); },
    fire(c) {
      const s = c.sc, p = tp(c, 12), y = p.e ? eh(p.e) : 0.9;
      if (!ok(2)) return; const g = this.model(c); show(g, 0.9, (t) => { const h = heroAt(2.6, -0.7); g.position.copy(h); faceCam(g); const o = ease.out(seg(t, 0, 0.2)) * (1 - seg(t, 0.7, 0.9)); g.userData.lids.forEach((l, i) => { l.position.y = (i ? -1 : 1) * 0.12 * o; l.scale.y = 0.5 * (1 - o * 0.85) + 0.01; }); g.scale.setScalar(s * 1.6); }, { out: 0.1 });
      later(0.3, () => { const h = heroAt(2.6, -0.7); bolt(h, v3(p.x, y, p.z), { c: 0xfff0c0, w: 0.06, life: 0.35, jag: 0.01 }); bolt(h, v3(p.x, y, p.z), { c: 0xff6010, w: 0.14, life: 0.3, jag: 0.01 }); burst(p.x, y, p.z, { n: lowQ() ? 6 : 12, c: 0xffe0a0, c1: 0xff3000, shape: 'ember', speed: 3, life: 0.4, size: 0.07 }); light(p.x, p.z, 0xff8030, 1.5, 0.3); });
    }
  });

  /* 21 青帝春芽:木屬性技能命中時機率回血 —— 一枝青翠的嫩芽(兩片新葉、葉尖一顆露珠);
     發動時主角腳邊冒出一小叢新芽,葉子張開時葉尖的露珠彈起、化成一顆綠色的回血光點飛進主角身上 */
  D('gzSpringBud', {
    z: '兩片新葉、葉尖一顆露珠的青翠嫩芽 → 主角腳邊冒出一小叢新芽 → 葉子張開時露珠彈起、化成綠色回血光點飛進主角身上',
    c: 0x60d060, c1: 0xe0ffe0, arrive: 'rise',
    sprout: () => { const g = group(), lm = std({ color: 0x70d050, side: T.DoubleSide, emissive: 0x204010, emissiveIntensity: 0.5 }); g.add(mesh(taper('sbStem', [[0, 0, 0], [0.02, 0.12, 0], [0, 0.25, 0]], [0.015, 0.012, 0.008], 5), lm)); [-1, 1].forEach(sd => g.add(mesh(sph('sbLeaf', 0.07, 8, 6), lm, [sd * 0.07, 0.25, 0], [0, 0, sd * 0.6], [1.4, 0.2, 0.7]))); g.add(mesh(sph('sbDew', 0.022, 8, 6), glow({ c: 0xe0fff0, e: 0xffffff, I: 1.6 }), [0.13, 0.29, 0])); g.userData.mats = [lm]; return g; },
    model() { const g = this.sprout(); g.scale.setScalar(1.6); return group(g); },
    idle: (g, t) => { g.rotation.y = t * 0.8; },
    fire(c) {
      const s = c.sc;
      for (let i = 0; i < (lowQ() ? 2 : 4); i++) { if (!ok()) continue; const sp = this.sprout(), a = i / 4 * TAU + R(), d = 0.6; show(sp, 0.8, (t) => { const h = heroAt(0); sp.position.set(h.x + Math.sin(a) * d, 0, h.z + Math.cos(a) * d); sp.scale.setScalar(s * 1.7 * ease.back(seg(t, 0, 0.3))); }, { in: 0, out: 0.25 }); }
      later(0.05, () => { const h = heroAt(0); burst(h.x, 0.2, h.z, { n: lowQ() ? 4 : 9, c: 0xc0ff90, c1: 0x40a030, shape: 'feather', speed: 1.2, life: 0.7, size: 0.09, grav: -0.4, el: 0.4 }); ring(h.x, h.z, 0.75, { c: 0x90f070, life: 0.5, w: 0.04 }); });
      later(0.3, () => { const h = heroAt(0); for (let i = 0; i < (lowQ() ? 2 : 4); i++) pt({ x: h.x + rnd(-0.4, 0.4), y: 0.35, z: h.z + rnd(-0.4, 0.4), cx: h.x, cz: h.z, radial: -1, vy: 2, life: 0.45, c: 0xc0ffc0, c1: 0x30c040, shape: 'dot', size: 0.08, I: 1.7 }); });
    }
  });

  /* 22 朱雀羽扇:火屬性技能命中的怪疊燃燒 —— 一把朱紅色的長尾羽扇(每根羽毛末端一個像眼睛的金色火紋);
     發動時羽扇在怪身上一搧,幾根朱雀尾羽像火箭一樣插在怪身上,每根羽毛燒起一小簇火(一根就是一層燃燒) */
  D('gzVermilion', {
    z: '每根羽末端一個像眼睛的金色火紋的朱紅長尾羽扇 → 在怪身上一搧 → 幾根朱雀尾羽插在怪身上、每根燒起一小簇火(一根一層燃燒)',
    c: 0xe03018, c1: 0xffd060, arrive: 'drop',
    plume: () => { const g = group(), L = []; g.add(mesh(plane('gvF', 0.12, 0.7), K2.featherM ? K2.featherM(0xe03018, L) : std({ color: 0xe03018, side: T.DoubleSide }, L))); g.add(mesh(gc('gvEye', () => new T.CircleGeometry(0.04, 12)), glow({ c: 0xffd060, e: 0xffffff, I: 1.6 }), [0, 0.28, 0.005])); g.userData.mats = L; return g; },
    model() { const g = group(); for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 1.4, pl = this.plume(); pl.position.set(Math.sin(a) * 0.3, Math.cos(a) * 0.3 - 0.1, 0); pl.rotation.z = -a; g.add(pl); } g.add(mesh(cyl('gvH', 0.02, 0.025, 0.25, 6), M.gold(), [0, -0.25, 0])); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t * 2) * 0.25); },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9, n = lowQ() ? 2 : 3;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => { faceCam(g); g.scale.setScalar(s * 0.8); }); }
      if (ok()) { const fan = this.model(c); atPt(fan, 0.5, p, y + 1.3, (t) => { faceCam(fan); fan.rotateZ(lerp(0.9, -0.9, ease.inOut(seg(t, 0, 0.35)))); fan.scale.setScalar(s * 1.1); }, { in: 0.05, out: 0.15 }); }
      K.decal && K.decal(p.x, p.z, 0.8 * s / BIG, 0, { life: 1 });
      for (let i = 0; i < n; i++) later(0.2 + i * 0.08, () => { if (!ok()) return; const pl = this.plume(), a = (i - (n - 1) / 2) * 0.5; atPt(pl, 0.9, p, y, (t) => { const q = ease.inQ(seg(t, 0, 0.12)); pl.position.y = y + lerp(1.4, 0.15, q); pl.position.x += Math.sin(a) * 0.15; pl.rotation.set(0, face(), a); pl.scale.setScalar(s * 1.05); if (t > 0.12 && R() < 0.5) pt({ x: pl.position.x, y: pl.position.y + 0.2, z: pl.position.z, vy: 1.6, life: 0.3, c: 0xffe0a0, c1: 0xff3000, shape: 'ember', size: 0.08, I: 1.7 }); }, { in: 0, out: 0.3 }); });
    }
  });

  /* 23 黃龍土印:施放土屬性的牌或組合得護盾 —— 一方黃玉大印(印鈕是一條盤著的黃龍,印面陽刻「土」);
     發動時主角腳下升起一座四方形的黃土台(邊緣刻雲紋),土台四邊立起四道金黃色的光牆把主角圍在中間 */
  D('gzYellowSeal', {
    z: '印鈕盤一條黃龍、印面刻「土」的黃玉大印 → 主角腳下升起四方黃土台(邊緣刻雲紋)→ 土台四邊立起四道金黃光牆圍住主角',
    c: 0xe0b030, c1: 0xfff0b0, arrive: 'drop',
    model: () => { const g = group(), jm = M.jade({ c: 0xe0c050, e: 0xfff0b0, rimK: 0.7 }); g.add(mesh(box('ysB', 0.34, 0.2, 0.34), jm)); g.add(mesh(tor('ysDragon', 0.1, 0.035, 8, 20), jm, [0, 0.17, 0], [Math.PI / 2, 0, 0])); g.add(mesh(sph('ysDHead', 0.05, 10, 8), jm, [0.1, 0.22, 0])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.7; },
    fire(c) {
      const s = c.sc, r = 0.8 * s / BIG;
      if (!ok(2)) return; const plat = mesh(box('ysPlat', 2, 0.18, 2), M.stone({ c: 0x8a6a34, e: 0xa07020, vein: 1.4, rimK: 0.5, I: 0.8 })); show(plat, 1.2, (t) => { followHero(plat, lerp(-0.2, 0.05, ease.back(seg(t, 0, 0.2))), 0, 0); plat.rotation.y = face(); plat.scale.set(r, 1, r); }, { in: 0, out: 0.35 });
      later(0.15, () => { for (let i = 0; i < 4; i++) { if (!ok()) continue; const w = mesh(plane('ysWall', 1, 1), add(new T.MeshBasicMaterial({ map: wallT(), color: 0xffd060, opacity: 0.6, side: T.DoubleSide }))), a = i / 4 * TAU; show(w, 0.9, (t) => { const h = heroAt(0), aa = face() + a; w.position.set(h.x + Math.sin(aa) * r, 0.55 * ease.out(seg(t, 0, 0.25)), h.z + Math.cos(aa) * r); w.rotation.y = aa; w.scale.set(r * 2, 1.1 * ease.out(seg(t, 0, 0.25)) + 0.01, 1); w.material.opacity = 0.6 * (1 - seg(t, 0.5, 0.9)); }, { in: 0, out: 0 }); } });
    }
  });

  /* 24 白虎金牙:金屬性技能命中時機率再斬一刀 —— 一顆白虎的長犬齒(銀白、齒根包金);
     發動時怪身上「唰」地多出三道交叉的銀白爪痕(像被白虎一掌拍過),爪痕邊緣迸出金屬火花 */
  D('gzWhiteFang', {
    z: '銀白、齒根包金的白虎長犬齒 → 怪身上唰地多出三道交叉的銀白爪痕(白虎一掌)→ 爪痕邊緣迸出金屬火花',
    c: 0xf0f0f8, c1: 0xffd060, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(taper('wfT', [[0, -0.32, 0], [0.03, -0.05, 0.02], [0, 0.2, 0]], [0.008, 0.06, 0.07], 10), M.silver({ c: 0xf0f0f8 }))); g.add(mesh(tor('wfB', 0.07, 0.018, 5, 14), M.gold(), [0, 0.17, 0], [Math.PI / 2, 0, 0])); return g; },
    idle: (g, t) => { g.rotation.set(0, t * 1.4, 0.3); },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      for (let i = 0; i < 3; i++) later(i * 0.04, () => { if (!ok()) return; const cl = mesh(taper('wfClaw2', [[0, -0.75, 0], [0.12, 0, 0], [0, 0.75, 0]], [0.008, 0.075, 0.008], 4), glow({ c: 0xe0f0ff, e: 0xffffff, I: 1.6, core: 0.3 })); atPt(cl, 0.55, p, y, (t) => { cl.position.x += (i - 1) * 0.24; faceCam(cl); cl.rotateZ(-0.6); cl.scale.set(1.2, 1.2 * s / BIG * ease.out(seg(t, 0, 0.08)) + 0.01, 1); fadeEn(cl.material, 1 - seg(t, 0.25, 0.55)); }, { in: 0, out: 0 }); });
      later(0.06, () => burst(p.x, y, p.z, { n: lowQ() ? 6 : 14, c: 0xffffff, c1: 0xffd060, shape: 'spark', speed: 4, life: 0.35, size: 0.06, stretch: 2.5 }));
      if (ok()) { const paw = flatN(pawT(), 1.4 * s / BIG, 0.85); atPt(paw, 0.6, p, y + 0.2, (t) => { faceCam(paw); paw.material.opacity = 0.85 * (1 - seg(t, 0.3, 0.6)); paw.scale.setScalar(1.4 * c.sc / BIG * lerp(1.3, 1, ease.out(seg(t, 0, 0.12)))); }, { in: 0, out: 0 }); }
    }
  });

  /* 25 玄武水甲:施放水屬性的牌後,受到的傷害降低 —— 一面圓形水甲(龜甲紋是水做的、一條黑蛇盤在甲緣);
     發動時主角身邊冒出一圈水牆往上捲,一條水蛇沿水牆繞主角一圈,最後水牆化成一層薄薄的水甲貼在身上(跟玄武龜甲的硬甲板不同) */
  D('gzTortoise', {
    z: '龜甲紋是水做的、甲緣盤一條黑蛇的圓形水甲 → 主角身邊一圈水牆往上捲、一條水蛇沿水牆繞一圈 → 水牆化成薄水甲貼在身上',
    c: 0x2060a0, c1: 0x80e0ff, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(sph('gtW', 0.3, 18, 10, 0, TAU, 0, Math.PI * 0.45), glow({ c: 0x3080d0, e: 0xa0e0ff, I: 1, flow: 3, ns: 5, rim: 2 }), [0, -0.1, 0])); g.add(mesh(tor('gtSnake', 0.3, 0.03, 6, 30), solid({ c: 0x1a1a24, e: 0x60a0e0, h: 0xc0e0ff, metal: 0.3, rimK: 0.7, I: 1, glow: 0.05 }), [0, -0.08, 0], [Math.PI / 2, 0, 0])); return g; },
    idle: (g, t) => { g.rotation.set(0.4, t * 0.7, 0); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const wall = mesh(cyl('gtWall', 0.85, 0.85, 1, 24, true), glow({ c: 0x3080d0, e: 0xa0e0ff, I: 0.8, rim: 0.4, core: 0, flow: 5, ns: 4 })); show(wall, 1, (t) => { const hgt = 1.6 * ease.out(seg(t, 0, 0.3)) * (1 - seg(t, 0.6, 1) * 0.9); followHero(wall, hgt / 2, 0, 0); wall.scale.set(s / BIG * (1 - seg(t, 0.5, 1) * 0.4), hgt + 0.01, s / BIG * (1 - seg(t, 0.5, 1) * 0.4)); wall.rotation.y = t * 2; }, { in: 0, out: 0.3 }); }
      if (ok()) { const sn = group(mesh(sph('gtSH', 0.08, 10, 8), solid({ c: 0x1a1a24, e: 0x60a0e0, metal: 0.3, rimK: 0.7, I: 1 }), null, null, [1, 0.8, 1.4])); show(sn, 0.8, (t) => { const h = heroAt(0), a = face() + t * 9; sn.position.set(h.x + Math.sin(a) * 0.85 * s / BIG, 0.3 + t * 1.2, h.z + Math.cos(a) * 0.85 * s / BIG); sn.rotation.y = a + Math.PI / 2; for (let j = 0; j < 2; j++) pt({ x: sn.position.x, y: sn.position.y, z: sn.position.z, life: 0.4, c: 0x80c0ff, c1: 0x102040, shape: 'bubble', size: 0.07, I: 1.3 }); }, { in: 0.05, out: 0.2 }); }
    }
  });

  /* 26 甲子輪迴:連續幾次五行相生,身邊爆出五色光 —— 一個六十格的輪(一圈天干、一圈地支,中間一個 ♾ 形的凹槽);
     發動時主角腳下的六十甲子輪轉一圈,接著木火土金水五道顏色的光柱依序從輪上衝起、合成一朵五色光爆 */
  const jiaziT = () => cvs('jiazi', 256, 256, (g2, W, H) => { g2.clearRect(0, 0, W, H); const c0 = W / 2; g2.strokeStyle = '#e8c070'; g2.lineWidth = 3; [122, 98, 74].forEach(r => { g2.beginPath(); g2.arc(c0, c0, r, 0, TAU); g2.stroke(); });
    g2.fillStyle = '#ffe8b0'; g2.font = 'bold 13px serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; '甲乙丙丁戊己庚辛壬癸'.split('').forEach((ch, i) => { const a = i / 10 * TAU; g2.fillText(ch, c0 + Math.cos(a) * 110, c0 + Math.sin(a) * 110); }); ZOD.forEach((ch, i) => { const a = i / 12 * TAU; g2.fillText(ch, c0 + Math.cos(a) * 86, c0 + Math.sin(a) * 86); }); });
  D('gzJiazi', {
    z: '一圈天干、一圈地支、中間 ♾ 凹槽的六十甲子輪 → 主角腳下的輪轉一圈 → 木火土金水五道光柱依序從輪上衝起、合成一朵五色光爆',
    c: 0xe8c070, c1: 0xffffff, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(cyl('jzD', 0.34, 0.34, 0.04, 30), M.gold({ c: 0xa08040, rimK: 0.8 }), [0, 0, 0], [Math.PI / 2, 0, 0])); const f = flat(jiaziT(), 0.7); f.position.z = 0.025; g.add(f); return g; },
    idle: (g, t) => { faceCam(g); g.children[1].rotation.z = t * 0.5; },
    fire(c) {
      const s = c.sc, h0 = heroAt(0), r = 1.2 * s / BIG;
      if (ok()) { const w = flatGround(jiaziT(), 2.6 * s / BIG, 0xffe8b0, 0.6); show(w, 1.2, (t) => { w.position.set(h0.x, 0.06, h0.z); w.rotation.z = ease.out(seg(t, 0, 0.5)) * TAU; w.material.opacity = 0.6 * (1 - seg(t, 0.8, 1.2)); }, { in: 0.1, out: 0 }); }
      WX.forEach((wx, i) => later(0.3 + i * 0.08, () => { const a = face() + i / 5 * TAU, q = at(h0.x, h0.z, a, r); if (ok()) X.pillar(q.x, q.z, 0.18, 2.5, { c: wx[1], e: 0xffffff, I: 0.6, life: 0.45, grow: 0.05, top: 0.5, core: 0.12 }); }));
      later(0.75, () => { burst(h0.x, 1.2, h0.z, { n: 5, c: 0xffffff, c1: 0xffffff, shape: 'star', speed: 2, life: 0.3, size: 0.1 }); WX.forEach(wx => burst(h0.x, 1, h0.z, { n: lowQ() ? 2 : 4, c: wx[1], c1: wx[1], shape: 'spark', speed: 4, life: 0.4, size: 0.06, el: 0.3 })); light(h0.x, h0.z, 0xfff0d0, 1.4, 0.3); });
    }
  });

  /* 27 十二生肖符:每施放幾張生肖牌,召喚一隻追蹤生肖 —— 一張紅底金字的長條符(上面依序寫著十二生肖);
     子彈是那一隻生肖的金色剪紙(扁扁的紅金色剪紙動物,邊飛邊翻),拖著紅色紙屑 */
  const zodCutT = (ch) => cvs('cut' + ch, 96, 96, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = '#d02818'; g2.beginPath(); g2.arc(W / 2, H / 2, 44, 0, TAU); g2.fill(); g2.strokeStyle = '#ffd060'; g2.lineWidth = 4; g2.beginPath(); g2.arc(W / 2, H / 2, 40, 0, TAU); g2.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g2.beginPath(); g2.arc(W / 2 + Math.cos(a) * 40, H / 2 + Math.sin(a) * 40, 3, 0, TAU); g2.fillStyle = '#ffd060'; g2.fill(); } g2.fillStyle = '#ffe080'; g2.font = 'bold 48px serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(ch, W / 2, H / 2 + 3); });
  D('gzZodiac', {
    z: '紅底金字、依序寫著十二生肖的長條符 → 子彈是那一隻生肖的紅金剪紙(扁扁的剪紙圓花、中間生肖字,邊飛邊翻)→ 拖著紅色紙屑',
    c: 0xd02818, c1: 0xffd060, arrive: 'drop',
    model: () => { const g = group(), m = std({ map: cvs('zodStrip', 48, 256, (g2, W, H) => { g2.fillStyle = '#c02010'; g2.fillRect(0, 0, W, H); g2.fillStyle = '#ffd060'; g2.font = 'bold 18px serif'; g2.textAlign = 'center'; ZOD.forEach((ch, i) => g2.fillText(ch, W / 2, 16 + i * 20)); }), side: T.DoubleSide, roughness: 1, emissive: 0x401008, emissiveIntensity: 0.4 }); g.add(mesh(plane('gzStrip', 0.16, 0.8), m)); g.userData.mats = [m]; return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t * 2) * 0.1); },
    fire(c) { const s = c.sc, ch = ZOD[(R() * 12) | 0];
      if (ok()) { const g = this.model(c); show(g, 0.8, (t) => { followHero(g, 1.6, 0.3, 0.55); faceCam(g); g.scale.set(s * 1.1, s * 1.1 * ease.out(seg(t, 0, 0.25)) + 0.01, s * 1.1); }, { in: 0, out: 0.25 }); }
      later(0.2, () => { if (!ok()) return; const cut = flatN(zodCutT(ch), 0.9 * s / BIG); show(cut, 0.6, (t) => { const h = heroAt(2.5, 0.3, 0.55); cut.position.copy(h); faceCam(cut); cut.rotateY(t * 6); cut.scale.setScalar(0.9 * s / BIG * ease.back(seg(t, 0, 0.2))); }, { in: 0, out: 0.2 }); const h = heroAt(2.5, 0.3, 0.55); burst(h.x, h.y, h.z, { n: lowQ() ? 5 : 10, c: 0xffd060, c1: 0xd02818, shape: 'shard', speed: 1.5, life: 0.5, size: 0.06, grav: 2 }); }); },
    fx: { bullet(b) { if (!ok()) return; const ch = ZOD[(Math.abs((b.ang || 0) * 7) | 0) % 12], cut = new T.Mesh(plane('gzCut', 0.5, 0.5), new T.MeshBasicMaterial({ map: zodCutT(ch), transparent: true, side: T.DoubleSide, depthWrite: false })), g = group(cut);
        K2.onBullet(b, g, { upd: (t) => { cut.rotation.set(-Math.PI / 2 + Math.sin(t * 8) * 0.6, 0, t * 4); if (R() < 0.4) pt({ x: b.x, y: 0.9, z: b.z, vy: -0.3, life: 0.5, c: 0xff4030, c1: 0xa01008, shape: 'shard', size: 0.05, grav: 1, I: 1.2 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 8, c: 0xffd060, c1: 0xd02818, shape: 'shard', speed: 2, life: 0.4, size: 0.06, grav: 3 }); } }
  });

  /* 28 十干冠:每施放幾張天干牌,下一招傷害提升 —— 一頂金冠,冠邊立著十片小金牌(甲乙丙丁戊己庚辛壬癸);
     發動時十個天干字從主角身邊升起、排成一圈浮在頭上變成一頂光冠,冠一轉、往下一沉戴在主角頭上 */
  D('gzStemCrown', {
    z: '冠邊立著十片小金牌(甲乙丙丁…)的金冠 → 十個天干字從主角身邊升起、排成一圈浮在頭上變成光冠 → 冠一轉、往下一沉戴在主角頭上',
    c: 0xe8c050, c1: 0xffffff, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(cyl('scBand', 0.26, 0.26, 0.08, 24, true), M.gold())); '甲乙丙丁戊己庚辛壬癸'.split('').forEach((ch, i) => { const a = i / 10 * TAU, t2 = flat(charT(ch, '#fff0b0', 70), 0.11); t2.position.set(Math.sin(a) * 0.27, 0.1, Math.cos(a) * 0.27); t2.rotation.y = a; g.add(t2); }); return g; },
    idle: (g, t) => { g.rotation.set(0.25, t * 0.8, 0); },
    fire(c) {
      const s = c.sc, CH = '甲乙丙丁戊己庚辛壬癸'.split('');
      CH.slice(0, lowQ() ? 5 : 10).forEach((ch, i) => { if (!ok()) return; const gl = flat(charT(ch, '#ffe8a0', 70), 0.45), a = i / 10 * TAU; show(gl, 1.1, (t) => { const h = heroAt(0), up = ease.out(seg(t, 0, 0.4)), dn = ease.inQ(seg(t, 0.6, 0.9)), rr = lerp(1.2, 0.45, up), aa = a + t * 3; gl.position.set(h.x + Math.sin(aa) * rr, lerp(0.3, 2.6, up) - dn * 0.6, h.z + Math.cos(aa) * rr); faceCam(gl); }, { in: 0.05, out: 0.2 }); });
      later(0.6, () => { if (!ok()) return; const cr = mesh(tor('scCrown', 0.45, 0.04, 6, 30), glow({ c: 0xffd060, e: 0xfff0c0, I: 1.4 })); show(cr, 0.55, (t) => { followHero(cr, lerp(2.3, 1.95, ease.inQ(t / 0.55)), 0, 0); cr.rotation.x = Math.PI / 2; cr.scale.setScalar(s / BIG); fadeEn(cr.material, 1 - seg(t, 0.35, 0.55)); }, { in: 0.1, out: 0 }); });
      later(0.85, () => { const h = heroAt(2); burst(h.x, 2, h.z, { n: 8, c: 0xffffff, c1: 0xffd060, shape: 'star', speed: 1.5, life: 0.35, size: 0.08 }); });
    }
  });

  /* 29 太歲令:對精英與 Boss 的傷害提升 —— 一塊黑漆描金的令牌(上面一個大大的「令」字、四角包金);
     發動時令牌從天上直直立在精英的頭上,一個朱紅的「令」字大印「蓋」在精英身上,印文一圈一圈往內收緊 */
  D('gzTaisui', {
    z: '黑漆描金、一個大「令」字、四角包金的令牌 → 從天上直直立在精英頭上 → 朱紅「令」字大印蓋在精英身上、印文一圈圈往內收緊',
    c: 0x1a1a1a, c1: 0xe02818, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(box('tsT', 0.3, 0.5, 0.05), solid({ c: 0x14141a, e: 0xffd060, h: 0xffffff, metal: 0.5, rimK: 0.6, I: 1, glow: 0.02 }))); const t2 = flat(charT('令', '#ffd060', 90), 0.26); t2.position.z = 0.03; g.add(t2); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, y]) => g.add(mesh(box('tsCorner', 0.05, 0.05, 0.06), M.gold(), [x * 0.13, y * 0.23, 0]))); return g; },
    idle: (g, t) => { faceCam(g); g.rotateY(Math.sin(t * 1.5) * 0.4); },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (ok()) { const g = this.model(c); atPt(g, 0.8, p, 0, (t) => { g.position.y = lerp(4, y + 1.1, ease.inQ(seg(t, 0, 0.15))); faceCam(g); g.scale.setScalar(s * 1.25); }, { out: 0.25 }); }
      later(0.15, () => { if (!ok()) return; const st = flat(charT('令', '#ff3020', 96), 1.7 * s / BIG, 0xffffff, 0.95); K.decal && K.decal(p.x, p.z, 0.9 * s / BIG, 0, { life: 0.9 }); st.material.blending = T.NormalBlending; atPt(st, 0.7, p, y, (t) => { faceCam(st); st.scale.setScalar(1.7 * c.sc / BIG * lerp(1.6, 1, ease.out(seg(t, 0, 0.15)))); st.material.opacity = 0.95 * (1 - seg(t, 0.4, 0.7)); }, { in: 0, out: 0 });
        for (let i = 0; i < 3; i++) later(i * 0.08, () => ring(p.x, p.z, 1.4 - i * 0.4, { c: 0xe02818, life: 0.35, w: 0.06 })); });
    }
  });

  /* 30 歲星木杖:每次五行相生回能量 —— 一根青綠的桑木長杖(杖頭一顆木星般的綠色條紋球,杖身長著幾片小葉);
     發動時木杖在主角身邊一頓地,杖頭的綠球放出一圈圈綠色的年輪光往外,一股藍綠色的能量從年輪光流回主角 */
  D('gzJupiterStaff', {
    z: '杖頭一顆綠色條紋球、杖身長著小葉的青綠桑木長杖 → 在主角身邊一頓地、綠球放出一圈圈綠色年輪光 → 藍綠能量從年輪流回主角',
    c: 0x50a050, c1: 0x80e0d0, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(cyl('jsS', 0.025, 0.035, 1.1, 8), M.wood({ c: 0x5a7a3a }))); g.add(mesh(sph('jsOrb', 0.12, 16, 12), std({ map: cvs('jsBand', 64, 32, bandsF(['#a0e080', '#408030', '#c0f0a0', '#306020', '#90d070'])), roughness: 0.6, emissive: 0x204010, emissiveIntensity: 0.6 }), [0, 0.62, 0]));
      for (let i = 0; i < 4; i++) g.add(mesh(sph('jsLeaf', 0.04, 6, 4), std({ color: 0x70c040, emissive: 0x204010, emissiveIntensity: 0.4 }), [Math.sin(i * 2) * 0.05, -0.2 + i * 0.15, Math.cos(i * 2) * 0.05], null, [1.6, 0.3, 0.7])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 0.9, (t) => { followHero(g, lerp(1.2, 0.7 * s / BIG, ease.inQ(seg(t, 0, 0.15))), 0.2, 0.6); g.scale.setScalar(s * 1.2); }, { out: 0.25 }); }
      later(0.15, () => { const q = heroAt(0, 0.2, 0.6); [0, 0.12, 0.24].forEach((d, i) => later(d, () => ring(q.x, q.z, 0.8 + i * 0.6, { c: [0xc0ff90, 0x80e060, 0x50b040][i], life: 0.55, w: 0.07 })));
        later(0.4, () => { const h = heroAt(0); for (let i = 0; i < (lowQ() ? 4 : 9); i++) { const a = R() * TAU; pt({ x: q.x + Math.sin(a) * 1.3, y: 0.3, z: q.z + Math.cos(a) * 1.3, cx: h.x, cz: h.z, radial: -3, vy: 1.2, life: 0.45, c: 0x80ffe0, c1: 0x208060, shape: 'spark', size: 0.07, stretch: 2, I: 1.7 }); } }); });
    }
  });
  function wallT() { return cvs('ysWallG', 64, 64, (g2, W, H) => { const gr = g2.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, 'rgba(255,220,120,0.9)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, W, H); g2.strokeStyle = 'rgba(255,240,180,0.9)'; g2.lineWidth = 2; for (let x = 4; x < W; x += 12) { g2.beginPath(); g2.moveTo(x, H); g2.lineTo(x, H * 0.3); g2.stroke(); } }); }
  function pawT() { return cvs('tigerPaw', 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = 'rgba(235,245,255,0.9)'; g2.shadowColor = '#c0e0ff'; g2.shadowBlur = 12; g2.beginPath(); g2.ellipse(64, 80, 26, 22, 0, 0, TAU); g2.fill(); [[34, 44], [54, 32], [76, 32], [96, 44]].forEach(([x, y]) => { g2.beginPath(); g2.ellipse(x, y, 10, 13, 0, 0, TAU); g2.fill(); }); }); }
  function bandsF(cols) { return (g2, W, H) => { cols.forEach((c, i) => { g2.fillStyle = c; g2.fillRect(0, i * H / cols.length, W, H / cols.length + 1); }); }; }

  RS.batch6 = Object.keys(SIG).length;
  if (RS.reg) RS.reg();
});
