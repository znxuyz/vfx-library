/* ============================================
   地下城 · 特效 3.1 · 占星流派遺物 30 件(特效庫 vfx-library 0.95 起;第五批)
   ────────────────────────────────────────────
   跟 04w5 同一套掛法(F.RS.sig)。行星與星座各取自己的實物與天象:
   火星的紅沙、金星的手鏡、冥王星的紫晶、雙子的雙星、巨蟹的月殼、射手的彗星弓、木星的條紋、土星的環、天王星的磁力線、
   海王星的潮汐…。同一顆星有兩件的(冥王星、土星、海王星、天蠍)刻意分開造型與動作。只改長相,不碰數值、觸發機率、判定。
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
  const cvs = (name, w, h, draw) => tex('as:' + name, w, h, draw);
  const flat = (map, s, c, op) => { const m = add(new T.MeshBasicMaterial({ map, color: c == null ? 0xffffff : c, side: T.DoubleSide, opacity: op == null ? 1 : op })); const p = new T.Mesh(plane('asFlat', 1, 1), m); p.scale.setScalar(s); return p; };
  const flatGround = (map, s, c, op) => { const p = flat(map, s, c, op); p.rotation.x = -Math.PI / 2; return p; };
  const glyphT = (ch, col, px) => cvs('g' + ch + col, 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = col; g2.shadowColor = col; g2.shadowBlur = 12; g2.font = 'bold ' + (px || 84) + 'px serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(ch, W / 2, H / 2 + 4); });
  const zoneNear = (c) => { if (c.a0 && c.a0.r != null && c.a0.x != null) return c.a0; const pp = P(); let b = null, bd = 1e9; (G.zones || []).forEach(z => { if (!z || z.relic || !z.r) return; const d = Math.hypot(z.x - pp.x, z.z - pp.z); if (d < bd) { bd = d; b = z; } }); return b; };
  const zp = (c) => { const z = zoneNear(c); if (z) return { x: z.x, z: z.z, r: z.r }; const p = tp(c); return { x: p.x, z: p.z, r: 1.6 }; };
  const planetT = (name, draw) => cvs('pl' + name, 128, 64, draw);
  const bands = (cols) => (g2, W, H) => { cols.forEach((c, i) => { g2.fillStyle = c; g2.fillRect(0, i * H / cols.length, W, H / cols.length + 1); }); };

  /* 1 火星赤紅徽章:火星火箭命中時多炸一圈 —— 一枚赤紅圓徽章(中間 ♂、邊上一圈鐵鏽紋);
     發動時火箭炸開的地方再往外翻起一圈赤紅色的火星沙塵環,沙粒是紅褐色的、往外滾 */
  D('marsBadge', {
    z: '中間 ♂、邊上一圈鐵鏽紋的赤紅圓徽章 → 火箭炸開處再往外翻起一圈赤紅火星沙塵環 → 紅褐沙粒往外滾',
    c: 0xc03018, c1: 0xff8040, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(cyl('mbD', 0.28, 0.28, 0.05, 26), solid({ c: 0xb02818, e: 0xff6030, h: 0xffc0a0, metal: 0.5, rimK: 0.7, I: 1, vein: 0.8, vp: 9, ns: 6, glow: 0.05 }), [0, 0, 0], [Math.PI / 2, 0, 0])); const f = flat(glyphT('♂', '#ffd0a0'), 0.4); f.position.z = 0.03; g.add(f); return g; },
    idle: (g, t) => { faceCam(g); g.rotateY(Math.sin(t * 1.5) * 0.4); },
    fire(c) {
      const p = tp(c), s = c.sc;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => { faceCam(g); g.scale.setScalar(s * 0.8); }); }
      ring(p.x, p.z, 1.5 * s / BIG, { c: 0xd04020, life: 0.45, w: 0.14, I: 1.1 }); decal(p.x, p.z, 1.3 * s / BIG, 0, { c: 0xa03010, life: 0.9 });
      for (let i = 0; i < (lowQ() ? 8 : 18); i++) { const a = i / 18 * TAU + R() * 0.2; pt({ x: p.x + Math.sin(a) * 0.4, y: 0.15, z: p.z + Math.cos(a) * 0.4, vx: Math.sin(a) * 3.5, vz: Math.cos(a) * 3.5, vy: 0.8, life: 0.55, c: 0xd06030, c1: 0x6a2010, shape: 'smoke', size: 0.12, size1: 0.28, drag: 2.5, grav: 1 }); }
    }
  });

  /* 2 金星晨昏鏡:占星技能命中時機率得護盾 —— 一把粉金色的長柄手鏡(鏡框刻 ♀、鏡面映著一顆亮星);
     發動時手鏡在主角身邊轉過來照一下,鏡面「叮」地閃出一顆粉色的晨星,幾片粉色光瓣落到主角身上 */
  D('venusMirror', {
    z: '鏡框刻 ♀、鏡面映一顆亮星的粉金長柄手鏡 → 在主角身邊轉過來一照、閃出一顆粉色晨星 → 粉色光瓣落到主角身上',
    c: 0xf0a0c0, c1: 0xffffff, arrive: 'form',
    model: () => { const g = group(), gm = M.gold({ c: 0xe8b090, rimK: 0.9, glow: 0.08 }); g.add(mesh(tor('vmFr', 0.2, 0.025, 6, 26), gm)); g.add(mesh(gc('vmGl', () => new T.CircleGeometry(0.19, 26)), solid({ c: 0xf8e0f0, e: 0xffffff, h: 0xffffff, metal: 0.95, rimK: 1, I: 1.1, glow: 0.15 })));
      g.add(mesh(cyl('vmH', 0.02, 0.025, 0.32, 8), gm, [0, -0.36, 0])); g.add(mesh(oct('vmStar', 0.04, 1.2), glow({ c: 0xffc0e0, e: 0xffffff, I: 2 }), [0.06, 0.06, 0.02])); return g; },
    idle: (g, t) => { faceCam(g); g.rotateY(Math.sin(t * 2) * 0.6); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 0.7, (t) => { followHero(g, 1.4, 0.3, 0.45); faceCam(g); g.rotateY(Math.PI * (1 - ease.out(seg(t, 0, 0.3)))); g.scale.setScalar(s * 0.7); }, { out: 0.2 }); }
      later(0.3, () => { const h = heroAt(1.4, 0.3, 0.45); burst(h.x, h.y, h.z, { n: 6, c: 0xffffff, c1: 0xff90c0, shape: 'star', speed: 1.5, life: 0.35, size: 0.12 }); light(h.x, h.z, 0xffa0d0, 1, 0.2);
        for (let i = 0; i < (lowQ() ? 3 : 7); i++) pt({ x: h.x + rnd(-0.3, 0.3), y: 1.6, z: h.z + rnd(-0.3, 0.3), vy: -1.2, vx: rnd(-0.3, 0.3), life: 0.7, c: 0xffc0e0, c1: 0xff6090, shape: 'feather', size: 0.08, swirl: 1.5, I: 1.4, delay: i * 0.03 }); });
    },
    fx: { puff: false }
  });

  /* 3 冥王星冥火晶:占星技能擊殺時射出冥火追蹤彈 —— 一根紫黑色的尖晶柱(六面、晶面裡有冰冷的紫火);
     子彈是一枚旋轉的紫晶碎片,四周纏著幽紫色的冷火(往下沉的冷煙,不是往上飄的火) */
  D('plutoGem', {
    z: '晶面裡燒著冰冷紫火的六面紫黑尖晶柱 → 子彈是旋轉的紫晶碎片 → 四周纏幽紫冷火(往下沉的冷煙)',
    c: 0x5a2a8a, c1: 0xc080ff, arrive: 'rise',
    shard: (s) => mesh(oct('pgS', 0.14, 2.2), solid({ c: 0x3a1a5a, e: 0xc080ff, h: 0xf0d8ff, metal: 0.4, rimK: 1, I: 1.1, vein: 0.6, vp: 6, ns: 4, glow: 0.3 }), null, null, s || 1),
    model() { const g = group(this.shard(1.6)); g.add(halo(0x8040c0, 0.7, 0.5)); return g; },
    idle: (g, t) => { g.rotation.y = t * 1.3; },
    fire(c) { const s = c.sc, p = tp(c);
      /* 怪倒下的地方冒出一叢紫黑晶簇(冥王星的冰冷結晶),晶簇頂端一枚碎片「喀」地斷下、貼地平射出去 */
      if (ok()) { const pts = []; for (let i = 0; i < (lowQ() ? 4 : 7); i++) { const a = R() * TAU, d = R() * 0.5; pts.push({ x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d, h: 0.6 + R() * 0.6, s: 1 }); } X.spikes(pts, { mat: solid({ c: 0x3a1a5a, e: 0xc080ff, h: 0xf0d8ff, metal: 0.4, rimK: 1, I: 1.05, vein: 0.6, vp: 6, ns: 4, glow: 0.25 }), h: 0.9 * s / BIG, r: 0.12, sides: 6, life: 0.9 }); }
      decal(p.x, p.z, 0.9, 4, { c: 0x6030a0, life: 1 }); burst(p.x, 0.2, p.z, { n: 8, c: 0xc080ff, c1: 0x200830, shape: 'smoke', speed: 0.8, life: 0.7, size: 0.15, size1: 0.3, grav: 1.5 });
      later(0.35, () => { if (!ok()) return; const sh = group(this.shard(1.1)), a = face(); show(sh, 0.4, (t) => { const f = at(p.x, p.z, a, t * 9); sh.position.set(f.x, 0.35, f.z); sh.rotation.set(Math.PI / 2, 0, -a); sh.children[0].rotation.y = t * 12; }, { in: 0, out: 0.05 }); }); },
    fx: { bullet(b) { if (!ok()) return; const g = group(SIG.plutoGem.shard(1.1)); K2.onBullet(b, g, { upd: (t, o) => { o.children[0].rotation.set(t * 6, t * 9, 0); if (R() < 0.5) pt({ x: b.x + rnd(-0.1, 0.1), y: 0.9, z: b.z + rnd(-0.1, 0.1), vy: -0.6, life: 0.5, c: 0xb070f0, c1: 0x200830, shape: 'smoke', size: 0.1, size1: 0.22, I: 1 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 8, c: 0xe0c0ff, c1: 0x5020a0, shape: 'shard', speed: 2.2, life: 0.35, size: 0.06 }); } }
  });

  /* 4 雙子座鏡像星:單發技能施放後,從背後再射一枚鏡像彈 —— 兩顆互相繞著轉的星(一金一銀,中間一條光線連著);
     發動時主角背後浮出雙子星,銀星留在原地、金星往前飛;鏡像彈就是一顆金星帶著一顆銀色的小影子,邊飛邊互繞 */
  D('twinStar', {
    z: '一金一銀、互相繞轉、中間光線相連的雙子星 → 在主角背後浮出 → 鏡像彈是一顆金星帶著銀色小影子邊飛邊互繞',
    c: 0xffe080, c1: 0xd0e0ff, arrive: 'form',
    pair: (s) => { const g = group(mesh(oct('tsG', 0.12, 1), glow({ c: 0xffe080, e: 0xffffff, I: 1.9 })), mesh(oct('tsS', 0.1, 1), glow({ c: 0xd0e0ff, e: 0xffffff, I: 1.8 })), mesh(cyl('tsLink', 0.008, 0.008, 1, 4), add(new T.MeshBasicMaterial({ color: 0xfff0d0, opacity: 0.6 }))), halo(0xffe0a0, 0.4, 0.6), halo(0xc0d0ff, 0.35, 0.6)); g.scale.setScalar(s || 1); return g; },
    spin: (g, t, r) => { const a = t * 6; g.children[0].position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.children[1].position.set(-Math.cos(a) * r, 0, -Math.sin(a) * r); g.children[3].position.copy(g.children[0].position); g.children[4].position.copy(g.children[1].position); const L = g.children[2]; L.scale.set(1, r * 2, 1); L.rotation.set(Math.PI / 2, 0, -a + Math.PI / 2); },
    model() { return this.pair(1.4); },
    idle: (g, t) => { SIG.twinStar.spin(g, t, 0.25); },
    fire(c) { const s = c.sc; if (ok()) { const g = this.pair(1); show(g, 0.6, (t) => { followHero(g, 1.6, -0.6, 0); SIG.twinStar.spin(g, t, 0.3); g.scale.setScalar(s * 0.9); }, { out: 0.2 }); } },
    fx: { bullet(b) { if (!ok()) return; const g = SIG.twinStar.pair(1); K2.onBullet(b, g, { upd: (t, o) => { SIG.twinStar.spin(o, t, 0.22); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 8, c: 0xffffff, c1: 0xffe080, shape: 'star', speed: 2, life: 0.3, size: 0.07 }); } }
  });

  /* 5 巨蟹座月殼:護盾歸零時生成月殼 —— 一片銀白色的蟹殼(扇形甲殼、兩側小尖刺、上面一彎月紋);
     發動時一塊塊甲殼片從主角腳邊豎起,往上合攏成一個銀白的半球月殼,殼上一彎新月亮起 */
  D('crabShell', {
    z: '扇形甲殼、兩側小尖刺、刻一彎月紋的銀白蟹殼 → 甲殼片一塊塊從主角腳邊豎起 → 往上合攏成銀白半球月殼、新月亮起',
    c: 0xd8e0f0, c1: 0xa0c0ff, arrive: 'drop',
    model: () => { const g = group(), sm = solid({ c: 0xd0d8e8, e: 0xa0c0ff, h: 0xffffff, metal: 0.4, rimK: 0.8, I: 1, vein: 0.5, vp: 10, ns: 3, glow: 0.05, side: T.DoubleSide });
      g.add(mesh(sph('csS', 0.32, 20, 10, 0, TAU, 0, Math.PI * 0.4), sm, [0, -0.1, 0], null, [1.2, 0.7, 0.9])); [-1, 1].forEach(sd => g.add(mesh(cone('csSp', 0.03, 0.12, 5), sm, [sd * 0.4, -0.05, 0], [0, 0, -sd * 1.3])));
      const m = flat(glyphT('☾', '#d0e0ff'), 0.25); m.rotation.x = -Math.PI / 2 + 0.6; m.position.y = 0.12; g.add(m); return g; },
    idle: (g, t) => { g.rotation.set(0.3, t * 0.7, 0); },
    fire(c) {
      const s = c.sc, n = lowQ() ? 5 : 9;
      if (!ok(2)) return; const g = group(), sm = solid({ c: 0x8a96b0, e: 0x80a0e0, h: 0xd0e0ff, metal: 0.5, rimK: 0.6, I: 0.85, vein: 0.7, vp: 10, ns: 3, glow: 0.03, side: T.DoubleSide, a: 0.6 });
      for (let i = 0; i < n; i++) { const a = i / n * TAU, pl = group(mesh(sph('csPlate', 0.95, 8, 6, 0, TAU / n * 1.05, 0, Math.PI / 2), sm)); pl.rotation.y = a; g.add(pl); }
      show(g, 1.1, (t) => { followHero(g, 0, 0, 0); g.children.forEach((pl, i) => { const q = ease.back(seg(t, i * 0.025, 0.25 + i * 0.025)); pl.children[0].rotation.x = (1 - q) * 1.4; }); g.scale.setScalar(s / BIG); }, { in: 0, out: 0.35 });
      later(0.3, () => { const h = heroAt(1.1); sig('☾', h.x, 1.05, h.z, { c: 0xd0e0ff, e: 0xffffff, s: 0.5, life: 0.7, rise: 0.1, I: 1.4, follow: () => heroAt(0) }); });
    },
    fx: { puff: false }
  });

  /* 6 射手座彗星弓:追加攻擊會穿透 —— 一把弓臂彎成新月形的星弓(弓弦是一道光、弓臂鑲星);
     發動時星弓在主角身前拉滿,一支彗星箭(藍白箭頭 + 長長的彗尾)射出,穿過怪的時候彗尾分出一道往後延伸 */
  D('cometBow', {
    z: '弓臂彎成新月、弓弦是一道光的星弓 → 在身前拉滿射出一支藍白彗星箭(長彗尾)→ 穿過怪時彗尾分出一道往後延伸',
    c: 0xa0c0ff, c1: 0xffffff, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(tor('cbArm', 0.45, 0.022, 6, 28, Math.PI * 0.85), M.silver({ c: 0xc0d0f0 }), [0, 0, 0], [0, 0, Math.PI * 0.575])); for (let i = 0; i < 5; i++) { const a = Math.PI * 0.575 + i / 4 * Math.PI * 0.85; g.add(mesh(oct('cbStar', 0.03, 1), glow({ c: 0xd0e0ff, e: 0xffffff, I: 1.8 }), [Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0])); }
      g.add(mesh(cyl('cbStr', 0.006, 0.006, 0.8, 4), add(new T.MeshBasicMaterial({ color: 0xe0f0ff })), [-0.36, 0, 0])); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t) * 0.2); },
    fire(c) {
      const s = c.sc, a = face(), pp = P();
      if (ok()) { const g = this.model(c); show(g, 0.55, (t) => { const h = heroAt(1.1, 0.6); g.position.copy(h); g.rotation.set(-Math.PI / 2, 0, a + Math.PI); g.scale.setScalar(s * 1.2); }, { out: 0.15 }); }
      later(0.15, () => { if (!ok()) return; const ar = group(mesh(cone('cbTip', 0.07, 0.25, 6), glow({ c: 0xd0e8ff, e: 0xffffff, I: 2, core: 0.8 })), halo(0x80a0ff, 0.6, 0.8)); ar.children[0].rotation.x = Math.PI / 2;
        show(ar, 0.45, (t) => { const f = at(pp.x, pp.z, a, 0.6 + t * 14); ar.position.set(f.x, 1, f.z); ar.rotation.y = a; for (let j = 0; j < 2; j++) pt({ x: f.x, y: 1, z: f.z, vx: -Math.sin(a) * 2, vz: -Math.cos(a) * 2, life: 0.5, c: 0xd0e8ff, c1: 0x4060ff, shape: 'dot', size: 0.14, size1: 0.02, I: 1.6 }); }, { in: 0, out: 0.05 }); });
    }
  });

  /* 7 星體引力核心:占星技能命中時把小怪吸過來 —— 一顆深藍黑的引力核心(四周一圈被扭曲的光環、外面一盤吸積光帶);
     發動時核心在命中點出現,周圍的小星點、塵粒沿著螺旋被吸進去,光環一縮 */
  D('gravCore', {
    z: '四周光環被扭曲、外面一盤吸積光帶的深藍黑引力核心 → 在命中點出現 → 周圍星點塵粒沿螺旋被吸進去、光環一縮',
    c: 0x203060, c1: 0x80a0ff, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(sph('gcC', 0.18, 18, 12), new T.MeshBasicMaterial({ color: 0x05060c }))); g.add(mesh(tor('gcRing', 0.3, 0.03, 6, 32), glow({ c: 0x80a0ff, e: 0xffffff, I: 1.4, flow: 6 }), [0, 0, 0], [Math.PI / 2 - 0.3, 0, 0])); g.add(mesh(tor('gcDisk', 0.42, 0.06, 3, 32), glow({ c: 0x4060c0, e: 0xa0c0ff, I: 0.8, flow: 3 }), [0, 0, 0], [Math.PI / 2 - 0.3, 0, 0], [1, 1, 0.2])); return g; },
    idle: (g, t) => { g.children[1].rotation.z = t * 3; g.children[2].rotation.z = -t * 1.5; },
    fire(c) {
      const p = tp(c), s = c.sc, r = 2.2;
      if (ok()) { const g = this.model(c); atPt(g, 0.7, p, 0.9, (t) => { g.scale.setScalar(s * 0.8 * (1 - seg(t, 0.4, 0.7) * 0.5)); SIG.gravCore.idle(g, t * 2); }, { out: 0.2 }); }
      for (let i = 0; i < (lowQ() ? 8 : 20); i++) { const a = R() * TAU, d = r * (0.6 + R() * 0.5); pt({ x: p.x + Math.sin(a) * d, y: 0.5 + R() * 0.8, z: p.z + Math.cos(a) * d, cx: p.x, cz: p.z, swirl: 4, radial: -3.5, life: 0.6, c: 0xc0d0ff, c1: 0x2040a0, shape: 'dot', size: 0.06, I: 1.5, delay: R() * 0.15 }); }
      ring(p.x, p.z, r, { c: 0x6080d0, life: 0.5, w: 0.04, I: 0.8 });
    }
  });

  /* 8 黃道守護星圖:每施法幾次得護盾 —— 一張捲軸星圖(深藍紙上畫著星座連線與一圈黃道);
     發動時星圖在主角頭頂攤開,星座的點一顆顆亮起、連線一段段畫上,畫完整張星圖化成一面星光護盾落在主角身上 */
  const chartT = () => cvs('chart', 256, 160, (g2, W, H) => { g2.fillStyle = '#16204a'; g2.fillRect(0, 0, W, H); g2.strokeStyle = 'rgba(220,200,120,0.7)'; g2.lineWidth = 2; g2.beginPath(); g2.ellipse(W / 2, H / 2, 110, 60, 0.1, 0, TAU); g2.stroke(); g2.fillStyle = '#fff6c0'; g2.strokeStyle = 'rgba(200,220,255,0.8)'; g2.lineWidth = 1.5;
    const st = [[40, 50], [70, 40], [95, 62], [130, 45], [160, 70], [190, 52], [215, 90], [150, 110], [100, 100], [60, 115]]; g2.beginPath(); st.forEach((p, i) => i ? g2.lineTo(p[0], p[1]) : g2.moveTo(p[0], p[1])); g2.stroke(); st.forEach(p => { g2.beginPath(); g2.arc(p[0], p[1], 3, 0, TAU); g2.fill(); }); });
  D('zodiacMap', {
    z: '深藍紙上畫星座連線與一圈黃道的捲軸星圖 → 在頭頂攤開、星點一顆顆亮、連線一段段畫上 → 化成一面星光護盾落在主角身上',
    c: 0x203080, c1: 0xfff0b0, arrive: 'drop',
    model: () => { const g = group(), m = std({ map: chartT(), side: T.DoubleSide, roughness: 1, emissive: 0x202850, emissiveIntensity: 0.6 }); g.add(mesh(plane('zmP', 0.8, 0.5), m)); [-1, 1].forEach(sd => g.add(mesh(cyl('zmRod', 0.03, 0.03, 0.56, 8), M.gold(), [sd * 0.42, 0, 0]))); g.userData.mats = [m]; return g; },
    idle: (g, t) => { faceCam(g); g.position.y = Math.sin(t * 2) * 0.05; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); above(g, 1.1, 2.4, (t) => { faceCam(g); g.scale.set(s * 0.8 * lerp(0.15, 1, ease.out(seg(t, 0, 0.3))), s * 0.8, s * 0.8); }, { out: 0.3 }); }
      for (let i = 0; i < (lowQ() ? 4 : 8); i++) later(0.2 + i * 0.05, () => { const h = heroAt(2.4); pt({ x: h.x + rnd(-0.4, 0.4), y: 2.4 + rnd(-0.2, 0.2), z: h.z, life: 0.4, c: 0xfff6c0, c1: 0xffd060, shape: 'star', size: 0.1, I: 2 }); });
      later(0.7, () => { if (!ok()) return; const sh = mesh(sph('zmShield', 0.8, 18, 12), glow({ c: 0x6080ff, e: 0xfff0c0, I: 0.6, rim: 2.6, core: 0, flow: 2 })); show(sh, 0.6, (t) => { followHero(sh, lerp(2.4, 0.9, ease.out(seg(t, 0, 0.25))), 0, 0); sh.scale.setScalar(s / BIG); }, { in: 0.1, out: 0.3 }); });
    }
  });

  /* 9 土星的隕石碎片:命中時機率追加隕石 —— 一塊焦黑的隕石(表面一個個坑、裂縫裡透出橘光);
     發動時一顆隕石從天上斜斜砸下、拖著一條煙火尾,落地砸出一個冒煙的小坑 */
  D('saturnShard', {
    z: '一個個坑、裂縫透橘光的焦黑隕石 → 從天上斜斜砸下、拖著煙火尾 → 落地砸出一個冒煙的小坑',
    c: 0x3a3028, c1: 0xffa040, arrive: 'drop',
    rock: () => mesh(ico('ssR', 0.25, 1), solid({ c: 0x2a2420, e: 0xff8030, h: 0xffc080, metal: 0.2, rimK: 0.5, I: 1, vein: 1.3, vp: 5, ns: 7, glow: 0.15 }), null, null, [1, 0.85, 0.9]),
    model() { return group(this.rock()); },
    idle: (g, t) => { g.rotation.set(t * 0.5, t, 0); },
    fire(c) {
      const p = tp(c), s = c.sc;
      if (!ok()) return; const m = group(this.rock()); m.scale.setScalar(s * 0.8);
      fly(m, { x: p.x - 2.5, y: 6, z: p.z - 1.5 }, { x: p.x, y: 0.2, z: p.z }, 0.32, 0, (q, t, o) => { o.rotation.x += 0.2; for (let j = 0; j < 2; j++) pt({ x: o.position.x, y: o.position.y, z: o.position.z, life: 0.5, c: 0xffb060, c1: 0x4a3a30, shape: j ? 'smoke' : 'ember', size: j ? 0.25 : 0.14, size1: j ? 0.5 : 0.02, I: j ? 0.8 : 1.8 }); }, (b) => {
        X.shake && X.shake(0.07); decal(b.x, b.z, 0.9, 0, { c: 0x6a3010, life: 1.4 }); burst(b.x, 0.2, b.z, { n: lowQ() ? 6 : 12, c: 0x8a7a68, c1: 0x3a3028, shape: 'shard', speed: 3, life: 0.45, size: 0.07, grav: 5 }); burst(b.x, 0.3, b.z, { n: 8, c: 0xb0a090, c1: 0x403830, shape: 'smoke', speed: 1, life: 0.9, size: 0.2, size1: 0.45, vy0: 0.6 }); light(b.x, b.z, 0xff8030, 1.4, 0.3); }, { face: false });
    },
    fx: { shock: false }
  });

  /* 10 獅子座的曜日鬃毛:施放組合技後,日冕火球從外往內收、繞身 —— 一圈金紅色的獅鬃(一根根火焰狀的鬃毛圍成太陽);
     環繞物是一顆顆日冕火球:每顆外面一圈像鬃毛一樣往外翹的火舌,繞著主角轉 */
  D('lionMane', {
    z: '一根根火焰狀鬃毛圍成太陽的金紅獅鬃 → 環繞物是一顆顆日冕火球 → 每顆外面一圈像鬃毛往外翹的火舌',
    c: 0xffa020, c1: 0xffe080, arrive: 'form',
    ballG: (n) => { const g = group(mesh(sph('lmB', 0.15, 14, 10), glow({ c: 0xff8020, e: 0xffe080, I: 1.6, core: 0.6, flow: 5 }))); for (let i = 0; i < n; i++) { const a = i / n * TAU; g.add(mesh(cone('lmTongue', 0.04, 0.16, 5), glow({ c: 0xffa030, e: 0xffe0a0, I: 1.5 }), [Math.sin(a) * 0.19, Math.cos(a) * 0.19, 0], [0, 0, -a])); } return g; },
    model() { const g = group(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; g.add(mesh(taper('lmHair' + (i % 3), [[0, 0, 0], [0.05, 0.12, 0], [0, 0.26, 0]], [0.05, 0.035, 0.005], 5), glow({ c: i % 2 ? 0xffa020 : 0xff6010, e: 0xffe080, I: 1.3 }), [Math.sin(a) * 0.2, Math.cos(a) * 0.2, 0], [0, 0, -a])); } g.add(mesh(sph('lmCore', 0.17, 14, 10), M.gold({ c: 0xf0b030 }))); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(t * 0.8); },
    fire(c) { const s = c.sc; if (ok()) { const g = this.model(c); above(g, 1, 2.4, (t) => { faceCam(g); g.rotateZ(t * 2); g.scale.setScalar(s * 0.9); }, { out: 0.3 }); } },
    orbit(it) { const g = SIG.lionMane.ballG(lowQ() ? 5 : 8); K2.onOrbit(it, g, { y: 0.9, upd: (t, o) => { faceCam(o); o.rotateZ(t * 4); o.scale.setScalar(1.2); if (R() < 0.25) pt({ x: o.position.x, y: 0.9, z: o.position.z, vy: 0.6, life: 0.35, c: 0xffe080, c1: 0xff4000, shape: 'ember', size: 0.07, I: 1.6 }); } }); }
  });

  /* 11 水星逆行羅盤:占星追蹤彈打中後會折返 —— 一面小銀羅盤(針是 ☿、盤面一圈倒走的刻度);
     子彈打中後,原地畫出一道往回勾的銀色弧線(像回力鏢的路線),弧線末端一個 ☿ 小印 */
  D('mercuryRetro', {
    z: '針是 ☿、盤面一圈倒走刻度的小銀羅盤 → 子彈打中後原地畫出一道往回勾的銀色弧線(回力鏢路線)→ 弧線末端一個 ☿ 小印',
    c: 0xc0c8d8, c1: 0xa0e0ff, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(cyl('mrC', 0.26, 0.26, 0.05, 24), M.silver(), [0, 0, 0], [Math.PI / 2, 0, 0])); const f = flat(glyphT('☿', '#a0e0ff'), 0.36); f.position.z = 0.03; g.add(f); return g; },
    idle: (g, t) => { faceCam(g); g.children[1].rotation.z = -t * 2; },
    fire(c) {
      const p = tp(c), s = c.sc, a = face();
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => { faceCam(g); g.scale.setScalar(s * 0.8); }); }
      if (!ok()) return; const arc = mesh(tor('mrArc', 0.9, 0.025, 4, 30, Math.PI * 1.3), glow({ c: 0xd0e8ff, e: 0xffffff, I: 1.5, flow: 6 }));
      atPt(arc, 0.55, p, 0.9, (t) => { arc.rotation.set(-Math.PI / 2, 0, a + Math.PI * 0.35 - ease.out(seg(t, 0, 0.35)) * Math.PI * 1.2); arc.scale.setScalar(s * 0.8); fadeEn(arc.material, 1 - seg(t, 0.35, 0.55)); }, { in: 0, out: 0 });
      later(0.3, () => { const q = at(p.x, p.z, a + Math.PI, 0.9); sig('☿', q.x, 1, q.z, { c: 0xa0e0ff, e: 0xffffff, s: 0.4, life: 0.6, rise: 0.2, I: 1.3 }); });
    }
  });

  /* 12 木星擴張核心:占星地形每存在 1 秒半徑 +5% —— 一顆橘白條紋的木星(大紅斑在一側);
     地形上一圈圈木星雲帶色(橘、白、褐)的環慢慢往外擴,每擴一次邊上亮一下 */
  D('jupiterCore', {
    z: '橘白條紋、一側大紅斑的木星 → 地形上一圈圈雲帶色(橘白褐)的環慢慢往外擴 → 每擴一次邊上亮一下',
    c: 0xd09060, c1: 0xfff0e0, arrive: 'form',
    jT: () => planetT('jup', (g2, W, H) => { bands(['#e8d8c0', '#c89060', '#f0e8d8', '#b87848', '#e0c8a0', '#a86838', '#f0e0c8', '#c08858'])(g2, W, H); g2.fillStyle = '#b04020'; g2.beginPath(); g2.ellipse(W * 0.7, H * 0.62, 12, 6, 0, 0, TAU); g2.fill(); }),
    model() { const g = group(); g.add(mesh(sph('jcP', 0.3, 24, 16), std({ map: this.jT(), roughness: 0.8, emissive: 0x403020, emissiveIntensity: 0.4 }))); return g; },
    idle: (g, t) => { g.rotation.set(0.2, t * 0.6, 0); },
    fire(c) {
      const z = zp(c), s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 1.2, (t) => { g.position.set(z.x, 2 + Math.sin(t * 2) * 0.05, z.z); g.rotation.y = t; g.scale.setScalar(s * 0.8); }, { out: 0.3 }); }
      [0xe8d8c0, 0xc89060, 0xb87848].forEach((cc, i) => later(i * 0.2, () => ring(z.x, z.z, z.r * (0.8 + i * 0.12), { c: cc, life: 0.7, w: 0.08, I: 0.9 })));
    },
    fx: { zoneLook: false }
  });

  /* 13 土星環帶碎片:熱度每秒降得比較慢 —— 一段土星環(一弧扁平的冰岩碎帶,一塊塊小碎冰在上面排著);
     發動時一圈傾斜的土星環碎帶在主角腰邊轉起來,碎冰反射淡藍光,熱度條附近的熱氣被環帶慢慢「刮」成冷霧 */
  D('saturnRing', {
    z: '一弧扁平冰岩碎帶(上面排著一塊塊碎冰)→ 一圈傾斜的土星環在主角腰邊轉起來、碎冰反射淡藍光 → 身上的熱氣被刮成冷霧',
    c: 0xd8c8a0, c1: 0xc0e0ff, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(gc('srBand', () => new T.RingGeometry(0.3, 0.45, 40, 1, 0, Math.PI * 0.9)), std({ color: 0xd8c8a0, side: T.DoubleSide, transparent: true, opacity: 0.7, emissive: 0x403828, emissiveIntensity: 0.5 }), [0, 0, 0], [-Math.PI / 2, 0, 0]));
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 0.9, r = 0.33 + R() * 0.1; g.add(mesh(ico('srIce', 0.03, 0), M.ice({ c: 0xd0e8ff }), [Math.cos(a) * r, 0.01, -Math.sin(a) * r])); } return g; },
    idle: (g, t) => { g.rotation.set(0.4, t * 0.8, 0); },
    fire(c) {
      const s = c.sc;
      if (ok(2)) { const g = group(); const band = mesh(gc('srFull', () => new T.RingGeometry(0.85, 1.15, 48)), std({ color: 0xd8c8a0, side: T.DoubleSide, transparent: true, opacity: 0.45, depthWrite: false, emissive: 0x504030, emissiveIntensity: 0.6 }), [0, 0, 0], [-Math.PI / 2, 0, 0]); g.add(band);
        for (let i = 0; i < (lowQ() ? 8 : 18); i++) { const a = i / 18 * TAU, r = 0.9 + R() * 0.2; g.add(mesh(ico('srIce', 0.045, 0), M.ice({ c: 0xd0e8ff }), [Math.cos(a) * r, 0, Math.sin(a) * r])); } g.userData.mats = [band.material];
        show(g, 1.3, (t) => { followHero(g, 0.9, 0, 0); g.rotation.set(0.35, t * 1.5, 0.1); g.scale.setScalar(s / BIG); }, { in: 0.2, out: 0.4 }); }
      for (let i = 0; i < (lowQ() ? 4 : 10); i++) later(0.2 + i * 0.08, () => { const h = heroAt(1.2); pt({ x: h.x + rnd(-0.4, 0.4), y: 1.4, z: h.z + rnd(-0.4, 0.4), vy: -0.4, vx: rnd(-0.5, 0.5), life: 0.8, c: 0xe0f0ff, c1: 0x80a0c0, shape: 'smoke', size: 0.15, size1: 0.35, I: 0.7 }); });
    },
    fx: { zap: false }
  });

  /* 14 天王星磁暴石:雷傷打中時吸掉附近一枚敵方子彈 —— 一塊淡青藍的磁石(兩端一紅一藍、表面一圈圈磁力線);
     發動時磁石在主角身邊浮起,一圈圈淡青的磁力線從兩極拉成弧形,附近飛過來的光點沿著磁力線被吸進石頭裡 */
  D('uranusStone', {
    z: '兩端一紅一藍、表面一圈圈磁力線的淡青藍磁石 → 浮起、從兩極拉出一圈圈弧形磁力線 → 附近的光點沿磁力線被吸進石頭',
    c: 0x80e0e0, c1: 0xe0ffff, arrive: 'rise',
    model: () => { const g = group(); g.add(mesh(cyl('usB', 0.12, 0.12, 0.5, 14), solid({ c: 0x70c0c8, e: 0xc0ffff, h: 0xffffff, metal: 0.6, rimK: 0.8, I: 1, vein: 0.5, vp: 12, ns: 2, glow: 0.1 }), [0, 0, 0], [0, 0, Math.PI / 2]));
      g.add(mesh(cyl('usP', 0.125, 0.125, 0.08, 14), solid({ c: 0xc02020, e: 0xff6060, metal: 0.5, rimK: 0.7, I: 1 }), [0.25, 0, 0], [0, 0, Math.PI / 2])); g.add(mesh(cyl('usP', 0.125, 0.125, 0.08, 14), solid({ c: 0x2040c0, e: 0x6080ff, metal: 0.5, rimK: 0.7, I: 1 }), [-0.25, 0, 0], [0, 0, Math.PI / 2])); return g; },
    idle: (g, t) => { g.rotation.set(0, t * 0.9, Math.sin(t) * 0.2); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 1, (t) => { followHero(g, 1.6, 0.2, 0.6); g.rotation.y = face() + Math.PI / 2; g.scale.setScalar(s * 0.75); }, { out: 0.3 }); }
      if (!lowQ()) for (let i = 0; i < 3; i++) { if (!ok()) continue; const ln = mesh(tor('usField', 0.35 + i * 0.15, 0.01, 3, 30, Math.PI), glow({ c: 0xa0ffff, e: 0xffffff, I: 1.2, flow: 5 })); show(ln, 0.8, (t) => { const h = heroAt(1.6, 0.2, 0.6); ln.position.copy(h); ln.rotation.set(0, face(), 0); ln.rotateZ(Math.PI / 2 * (i % 2 ? 1 : -1) + Math.PI / 2); fadeEn(ln.material, 0.9 * (1 - seg(t, 0.5, 0.8))); ln.scale.setScalar(s / BIG); }, { in: 0.1, out: 0 }); }
      for (let i = 0; i < (lowQ() ? 4 : 9); i++) later(0.1 + i * 0.04, () => { const h = heroAt(1.6, 0.2, 0.6), a = R() * TAU; pt({ x: h.x + Math.sin(a) * 1.6, y: 1.6 + rnd(-0.5, 0.5), z: h.z + Math.cos(a) * 1.6, cx: h.x, cz: h.z, radial: -3.5, swirl: 2, life: 0.45, c: 0xe0ffff, c1: 0x40a0c0, shape: 'spark', size: 0.06, stretch: 2, I: 1.8 }); });
    },
    fx: { zap: false }
  });

  /* 15 海王星潮汐瓶:占星命中後生成潮汐圈,把怪拉向中心 —— 一個深藍玻璃瓶(瓶裡的水一直在漲退、瓶口三叉戟封蠟);
     發動時瓶子在命中點一倒,地上冒出一個深藍的漩渦潮池,水面的浪花一圈圈往中心捲進去 */
  D('neptuneVial', {
    z: '瓶裡水一直漲退、瓶口三叉戟封蠟的深藍玻璃瓶 → 在命中點一倒、地上冒出深藍漩渦潮池 → 浪花一圈圈往中心捲進去',
    c: 0x2050a0, c1: 0x80d0ff, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(lathe('nvB', [[0, -0.25], [0.14, -0.22], [0.16, 0], [0.08, 0.15], [0.05, 0.22]], 18), M.glass({ c: 0x4070c0, a: 0.55 }))); g.add(mesh(lathe('nvW', [[0, -0.24], [0.13, -0.21], [0.15, -0.02], [0, -0.02]], 18), glow({ c: 0x2060c0, e: 0x80d0ff, I: 1.2, flow: 3 })));
      const tr = group(mesh(cyl('nvTs', 0.008, 0.008, 0.14, 4), M.gold())); [-1, 0, 1].forEach(x => tr.add(mesh(cone('nvTp', 0.012, 0.05, 4), M.gold(), [x * 0.025, 0.08, 0]))); tr.position.y = 0.3; g.add(tr); return g; },
    idle: (g, t) => { g.rotation.set(0.2, t * 0.8, 0); g.children[1].scale.y = 0.8 + Math.sin(t * 2) * 0.2; },
    fire(c) {
      const p = tp(c), s = c.sc, r = 1.4;
      if (ok()) { const g = this.model(c); atPt(g, 0.5, p, 2, (t) => { g.scale.setScalar(s * 0.7); g.rotation.set(0, face(), Math.min(1, t / 0.2) * 2.3); }, { out: 0.15 }); }
      later(0.2, () => { decal(p.x, p.z, r, 3, { c: 0x2060c0, life: 1.6, I: 1 }); if (!ok()) return; const sw = mesh(tor('nvSwirl', r * 0.8, 0.04, 4, 36, Math.PI * 1.5), glow({ c: 0x80d0ff, e: 0xffffff, I: 1.3, flow: 5 })); atPt(sw, 1.5, p, 0.12, (t) => { sw.rotation.set(-Math.PI / 2, 0, t * 5); sw.scale.setScalar(lerp(1.1, 0.3, seg(t, 0, 1.5)) * s / BIG); fadeEn(sw.material, 1 - seg(t, 1.1, 1.5)); }, { in: 0.1, out: 0 });
        for (let i = 0; i < (lowQ() ? 6 : 14); i++) { const a = R() * TAU; pt({ x: p.x + Math.sin(a) * r, y: 0.15, z: p.z + Math.cos(a) * r, cx: p.x, cz: p.z, swirl: 3, radial: -1.2, life: 1, c: 0xd0f0ff, c1: 0x2060c0, shape: 'bubble', size: 0.06, delay: R() * 0.4 }); } });
    }
  });

  /* 16 月球潮汐護符:每 9 秒生成潮汐護盾,擋傷害並放水傷 —— 一枚滿月形的銀護符(月面有灰色的月海紋);
     發動時一層淡藍的水膜護罩從主角腳下漲上來包住全身,水面上映著一輪滿月,擋到攻擊時水膜「啵」地濺開 */
  const moonT = () => cvs('fullmoon', 128, 128, (g2, W, H) => { const r = g2.createRadialGradient(W / 2 - 10, H / 2 - 10, 10, W / 2, H / 2, 60); r.addColorStop(0, '#fafaf8'); r.addColorStop(1, '#c8c8d0'); g2.fillStyle = r; g2.beginPath(); g2.arc(W / 2, H / 2, 58, 0, TAU); g2.fill(); g2.fillStyle = 'rgba(120,120,140,0.45)'; [[44, 50, 14], [78, 44, 10], [70, 80, 16], [40, 84, 8]].forEach(([x, y, rr]) => { g2.beginPath(); g2.arc(x, y, rr, 0, TAU); g2.fill(); }); });
  D('moonTide', {
    z: '月面有灰色月海紋的滿月銀護符 → 淡藍水膜護罩從主角腳下漲上來包住全身、水面映一輪滿月 → 擋到攻擊時水膜啵地濺開',
    c: 0xe0e8f0, c1: 0x60a0e0, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(cyl('mtD', 0.28, 0.28, 0.04, 28), M.silver(), [0, 0, 0], [Math.PI / 2, 0, 0])); const f = new T.Mesh(gc('mtF', () => new T.CircleGeometry(0.26, 28)), new T.MeshBasicMaterial({ map: moonT() })); f.position.z = 0.025; g.add(f); return g; },
    idle: (g, t) => { faceCam(g); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const sh = mesh(sph('mtShell', 0.85, 20, 14), glow({ c: 0x4090e0, e: 0xd0f0ff, I: 0.65, rim: 2.4, core: 0.05, flow: 2, ns: 4 })); show(sh, 1.2, (t) => { followHero(sh, 0.9, 0, 0); sh.scale.set(s / BIG, s / BIG * ease.out(seg(t, 0, 0.3)) + 0.01, s / BIG); }, { in: 0, out: 0.35 }); }
      if (ok()) { const mo = flat(moonT(), 0.45, 0xffffff, 0.8); mo.material.blending = T.NormalBlending; show(mo, 1.1, (t) => { const h = heroAt(1.5, 0.5); mo.position.copy(h); faceCam(mo); mo.material.opacity = 0.8 * Math.min(1, t / 0.3); }, { in: 0.15, out: 0.3 }); }
      later(0.2, () => { const h = heroAt(0); for (let i = 0; i < (lowQ() ? 6 : 12); i++) { const a = i / 12 * TAU; pt({ x: h.x + Math.sin(a) * 0.85, y: 0.1, z: h.z + Math.cos(a) * 0.85, vy: 2, life: 0.4, c: 0xd0f0ff, c1: 0x3080e0, shape: 'bubble', size: 0.06, grav: 3 }); } });
    }
  });

  /* 17 太陽耀斑核心:超新星傷害 +30%、範圍大 1 格 —— 一顆白金色的恆星核心(表面一直有光斑翻湧);
     發動時超新星的外圈再多炸開一層白金色的耀斑環,環上一道道放射光芒往外刺 */
  D('sunFlare', {
    z: '表面光斑一直翻湧的白金色恆星核心 → 超新星外圈再多炸開一層白金耀斑環 → 環上一道道放射光芒往外刺',
    c: 0xfff0c0, c1: 0xffa030, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(sph('sfC', 0.24, 20, 14), glow({ c: 0xffd080, e: 0xffffff, I: 1.4, core: 0.7, flow: 4, ns: 7 }))); g.add(halo(0xffc060, 1.1, 0.6)); return g; },
    idle: (g, t) => { g.rotation.y = t * 1.5; },
    fire(c) {
      const p = tp(c), s = c.sc, r = 2.6 * s / BIG;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      ring(p.x, p.z, r, { c: 0xfff0c0, life: 0.5, w: 0.12, I: 1.2 });
      if (!lowQ()) for (let i = 0; i < 12; i++) { if (!ok()) continue; const a = i / 12 * TAU, ray = mesh(cone('sfRay', 0.06, 0.8, 4), glow({ c: 0xffe0a0, e: 0xffffff, I: 1.5 })); show(ray, 0.4, (t) => { const d = r * lerp(0.6, 1.1, ease.out(t / 0.4)); ray.position.set(p.x + Math.sin(a) * d, 0.3, p.z + Math.cos(a) * d); ray.rotation.set(Math.PI / 2, 0, -a); ray.rotateX(0); ray.lookAt(p.x + Math.sin(a) * 9, 0.3, p.z + Math.cos(a) * 9); ray.rotateX(Math.PI / 2); fadeEn(ray.material, 1 - seg(t, 0.2, 0.4)); }, { in: 0, out: 0 }); }
      light(p.x, p.z, 0xffd080, 1.5, 0.3);
    }
  });

  /* 18 黃道十二宮星盤:熱度 70 以上施法時,追加攻擊多 2 次 —— 一面青銅星盤(外圈十二宮符號 ♈♉♊…、內圈一根轉動的指針);
     發動時星盤在主角腳下展開轉動,指針停住時兩個宮位符號從盤上飛起,各化成一道追加的光擊落向前方 */
  const zodT = () => cvs('zodDisk', 256, 256, (g2, W, H) => { g2.clearRect(0, 0, W, H); const c0 = W / 2; g2.strokeStyle = '#e8c070'; g2.lineWidth = 4; g2.beginPath(); g2.arc(c0, c0, 122, 0, TAU); g2.stroke(); g2.beginPath(); g2.arc(c0, c0, 86, 0, TAU); g2.stroke();
    g2.fillStyle = '#ffe8b0'; g2.font = 'bold 22px serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; '♈♉♊♋♌♍♎♏♐♑♒♓'.split('').forEach((ch, i) => { const a = i / 12 * TAU - Math.PI / 2; g2.fillText(ch, c0 + Math.cos(a) * 104, c0 + Math.sin(a) * 104); g2.beginPath(); g2.moveTo(c0 + Math.cos(a + Math.PI / 12) * 86, c0 + Math.sin(a + Math.PI / 12) * 86); g2.lineTo(c0 + Math.cos(a + Math.PI / 12) * 122, c0 + Math.sin(a + Math.PI / 12) * 122); g2.stroke(); }); });
  D('zodiacDisk', {
    z: '外圈十二宮符號、內圈轉動指針的青銅星盤 → 在主角腳下展開轉動、指針停住 → 兩個宮位符號飛起、各化成一道追加光擊',
    c: 0xc09848, c1: 0xffe8b0, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(cyl('zdD', 0.32, 0.32, 0.03, 30), M.gold({ c: 0xa08040, rimK: 0.8 }), [0, 0, 0], [Math.PI / 2, 0, 0])); const f = flat(zodT(), 0.66); f.position.z = 0.02; g.add(f); g.add(mesh(box('zdNeedle', 0.015, 0.3, 0.01), M.gold({ c: 0xffd060 }), [0, 0.1, 0.03])); return g; },
    idle: (g, t) => { faceCam(g); g.children[2].rotation.z = t * 2; },
    fire(c) {
      const s = c.sc, h0 = heroAt(0), p = tp(c), sy = '♈♉♊♋♌♍♎♏♐♑♒♓';
      if (ok()) { const d = flatGround(zodT(), 2.4 * s / BIG, 0xffe8b0, 0.6); show(d, 1, (t) => { d.position.set(h0.x, 0.06, h0.z); d.rotation.z = ease.out(seg(t, 0, 0.5)) * Math.PI * 1.5; d.material.opacity = 0.6 * (1 - seg(t, 0.7, 1)); }, { in: 0.15, out: 0 }); }
      for (let i = 0; i < 2; i++) later(0.5 + i * 0.12, () => { const ch = sy[(R() * 12) | 0], A = at(h0.x, h0.z, face() + (i ? 0.6 : -0.6), 1.1); sig(ch, A.x, 0.3, A.z, { c: 0xffe8b0, e: 0xffffff, s: 0.45, life: 0.35, rise: 1.4, I: 1.5 });
        later(0.3, () => { const q = at(p.x, p.z, 0, 0, (i ? 0.5 : -0.5)); bolt(v3(A.x, 1.8, A.z), v3(q.x, 0.8, q.z), { c: 0xffe8b0, w: 0.05, life: 0.18, jag: 0.15 }); burst(q.x, 0.8, q.z, { n: 6, c: 0xffffff, c1: 0xffd060, shape: 'star', speed: 2, life: 0.3, size: 0.07 }); }); });
    }
  });

  /* 19 處女座星塵掃帚:進房間時清掉子彈;每 6 秒掃一次身邊 —— 一把麥稈紮成的長柄掃帚(掃尾沾滿星塵、柄上纏一圈麥穗);
     發動時掃帚繞著主角掃一圈,掃尾拖出一道彎彎的星塵弧,地上的光點被掃開、往外散 */
  D('virgoBroom', {
    z: '麥稈紮成、掃尾沾滿星塵、柄纏麥穗的長柄掃帚 → 繞主角掃一圈、掃尾拖出彎彎的星塵弧 → 地上光點被掃開往外散',
    c: 0xe0c070, c1: 0xfff0c0, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(cyl('vbH', 0.025, 0.025, 1, 8), M.wood({ c: 0x8a6a3a }), [0, 0.3, 0])); g.add(mesh(cone('vbBr', 0.16, 0.45, 12, true), std({ color: 0xe0c070, roughness: 1, side: T.DoubleSide, emissive: 0x403010, emissiveIntensity: 0.4 }), [0, -0.38, 0]));
      for (let i = 0; i < 6; i++) g.add(mesh(oct('vbDust', 0.02, 1), glow({ c: 0xfff0c0, e: 0xffffff, I: 1.8 }), [rnd(-0.12, 0.12), -0.55 + rnd(0, 0.1), rnd(-0.12, 0.12)])); return g; },
    idle: (g, t) => { g.rotation.set(0.4, t * 1.3, 0); },
    fire(c) {
      const s = c.sc, r = 1.5 * s / BIG;
      if (ok()) { const g = this.model(c); show(g, 0.7, (t) => { const h = heroAt(0), a = face() + ease.inOut(seg(t, 0, 0.55)) * TAU; g.position.set(h.x + Math.sin(a) * r * 0.75, 0.5, h.z + Math.cos(a) * r * 0.75); g.rotation.set(0.9, a + Math.PI / 2, 0, 'YXZ'); g.scale.setScalar(s * 1.25); for (let i = 0; i < (lowQ() ? 1 : 2); i++) pt({ x: g.position.x + rnd(-0.15, 0.15), y: 0.12, z: g.position.z + rnd(-0.15, 0.15), life: 0.7, c: 0xfff0c0, c1: 0xd0a040, shape: 'star', size: 0.13, I: 1.6 }); }, { out: 0.15 }); }
      later(0.3, () => { const h = heroAt(0); for (let i = 0; i < (lowQ() ? 6 : 14); i++) { const a = R() * TAU; pt({ x: h.x + Math.sin(a) * r * 0.8, y: 0.1, z: h.z + Math.cos(a) * r * 0.8, vx: Math.sin(a) * 2.5, vz: Math.cos(a) * 2.5, life: 0.4, c: 0xfff6d0, c1: 0xc0a040, shape: 'spark', size: 0.05, I: 1.5 }); } });
    }
  });

  /* 20 天秤座平衡星:生命低時命中回護盾、生命高時傷害提升 —— 天秤座的星座本身(四、五顆星連成一個秤,中間一顆最亮);
     發動時主角頭上亮出天秤座的星座連線:生命低時連線是藍色、往下落成護盾光點;生命高時是紅金色、星點往前射 */
  D('libraStar', {
    z: '四五顆星連成秤形、中間一顆最亮的天秤座星座 → 主角頭上亮出星座連線 → 生命低時藍色、落成護盾光點;生命高時紅金、星點往前射',
    c: 0xe0d0ff, c1: 0xffd080, arrive: 'form',
    stars: [[0, 0.3], [-0.35, 0.05], [0.35, 0.05], [-0.42, -0.3], [0.42, -0.3], [0, -0.05]],
    model() { const g = group(); this.stars.forEach(([x, y], i) => g.add(mesh(oct('lsSt', i === 0 ? 0.06 : 0.04, 1), glow({ c: 0xfff0e0, e: 0xffffff, I: 1.9 }), [x, y, 0])));
      [[0, 5], [5, 1], [5, 2], [1, 3], [2, 4]].forEach(([a, b]) => { const A = this.stars[a], B = this.stars[b], L = Math.hypot(B[0] - A[0], B[1] - A[1]); g.add(mesh(box('lsLine', 0.008, 1, 0.008), add(new T.MeshBasicMaterial({ color: 0xd0c8ff, opacity: 0.7 })), [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 0], [0, 0, Math.atan2(B[0] - A[0], B[1] - A[1]) * -1], [1, L, 1])); }); return g; },
    idle: (g, t) => { faceCam(g); },
    fire(c) {
      const s = c.sc, low = G.p && (G.p.hp + (G.p.shield || 0)) < (G.stat ? G.stat('Max_HP') : 100) * 0.4, col = low ? 0x80b0ff : 0xffb060;
      if (!ok()) return; const g = this.model(c); g.traverse(o => { if (o.material && o.material.color && o.geometry && o.geometry.type === 'BoxGeometry') o.material.color.set(col); });
      above(g, 1, 2.5, (t) => { faceCam(g); g.scale.setScalar(s * 0.9); }, { in: 0.1, out: 0.3 });
      later(0.35, () => { const h = heroAt(2.5); for (let i = 0; i < (lowQ() ? 3 : 6); i++) { const st = this.stars[i]; if (low) pt({ x: h.x + st[0], y: 2.5 + st[1], z: h.z, vy: -2.5, life: 0.6, c: 0xd0e0ff, c1: 0x4070ff, shape: 'star', size: 0.08, I: 1.8 });
        else { const f = at(0, 0, face(), 3); pt({ x: h.x + st[0], y: 2.5 + st[1], z: h.z, vx: f.x, vy: -1.5, vz: f.z, life: 0.5, c: 0xffe0a0, c1: 0xff6010, shape: 'star', size: 0.08, I: 1.8 }); } } });
    }
  });

  /* 21 天蠍座毒尾:同一個敵人連中 3 次,中星毒 —— 一段節節分明的黑紫蠍尾(末端彎鉤毒刺、每節縫隙透綠光);
     發動時一條大蠍尾從怪腳邊的地裡彎起來、高高舉起,往下一螫,毒刺打進去的地方冒出一團星點綠毒霧 */
  D('scorpioTail', {
    z: '節節分明、每節縫隙透綠光、末端彎鉤毒刺的黑紫蠍尾 → 從怪腳邊地裡彎起高高舉起 → 往下一螫、冒出一團星點綠毒霧',
    c: 0x2a1a30, c1: 0x80ff60, arrive: 'rise',
    tail: () => { const g = group(), m = solid({ c: 0x2a1a30, e: 0x80ff60, h: 0xc0ffa0, metal: 0.5, rimK: 0.7, I: 1, vein: 0.4, vp: 8, ns: 3, glow: 0.1 }); const segs = [];
      for (let i = 0; i < 7; i++) { const sg = mesh(sph('stSeg', 0.11 - i * 0.008, 10, 8), m, null, null, [1, 0.8, 1.2]); g.add(sg); segs.push(sg); } const st = mesh(cone('stSting', 0.05, 0.22, 6), m); g.add(st); segs.push(st); g.userData.segs = segs; return g; },
    pose: (g, k) => { const sg = g.userData.segs, n = sg.length; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = u * Math.PI * (0.9 + k * 0.5); sg[i].position.set(0, Math.sin(a) * 0.7, -Math.cos(a) * 0.45 + 0.45); if (i === n - 1) sg[i].rotation.x = -a - Math.PI * 0.3; } },
    model() { const g = this.tail(); this.pose(g, 0); return g; },
    idle: (g, t) => { SIG.scorpioTail.pose(g, 0.3 + Math.sin(t * 2) * 0.2); g.rotation.y = t * 0.5; },
    fire(c) {
      const p = tp(c), s = c.sc;
      if (ok()) { const g = this.tail(); atPt(g, 0.8, p, 0, (t) => { const e = p.e && alive(p.e) ? p.e : null, b = at(e ? e.x : p.x, e ? e.z : p.z, face() + Math.PI * 0.7, 0.6); g.position.set(b.x, lerp(-0.8, 0, ease.out(seg(t, 0, 0.2))), b.z); g.rotation.y = face() + Math.PI * 0.7 + Math.PI; SIG.scorpioTail.pose(g, t < 0.35 ? 0.6 * ease.out(t / 0.35) : 0.6 - ease.inQ(seg(t, 0.35, 0.45)) * 0.9); g.scale.setScalar(s * 0.9); }, { out: 0.25 }); }
      later(0.45, () => { burst(p.x, 0.8, p.z, { n: lowQ() ? 6 : 14, c: 0xa0ff80, c1: 0x204010, shape: 'smoke', speed: 1, life: 0.8, size: 0.18, size1: 0.35, vy0: 0.4 }); burst(p.x, 0.8, p.z, { n: 6, c: 0xe0ffd0, c1: 0x60ff40, shape: 'star', speed: 1.5, life: 0.5, size: 0.06 }); });
    }
  });

  /* 22 摩羯座山羊角:被近身攻擊時,星盾向前撞出 —— 一對往後彎的山羊角(角上一圈圈年輪紋,角尖鑲星);
     發動時主角前方浮出一面羊頭形的星盾(兩支彎角在上),盾往前「頂」出去一段、撞到怪時迸出星屑 */
  D('capricornHorn', {
    z: '往後彎、一圈圈年輪紋、角尖鑲星的一對山羊角 → 主角前方浮出羊頭形星盾(兩支彎角在上)→ 盾往前頂出去、撞到怪迸出星屑',
    c: 0xc8b890, c1: 0xa0c0ff, arrive: 'drop',
    horns: (m) => { const g = group(); [-1, 1].forEach(sd => g.add(mesh(taper('chH' + sd, [[sd * 0.06, 0, 0], [sd * 0.16, 0.18, -0.08], [sd * 0.22, 0.3, -0.25], [sd * 0.18, 0.28, -0.42]], [0.06, 0.05, 0.035, 0.01], 8), m || solid({ c: 0xb8a880, e: 0xe0d0a0, h: 0xfff0d0, metal: 0.05, rimK: 0.5, I: 0.95, vein: 1.2, vp: 18, ns: 2, glow: 0 })))); return g; },
    model() { return this.horns(); },
    idle: (g, t) => { g.rotation.y = t * 0.8; },
    fire(c) {
      const s = c.sc, a = face(), pp = P();
      if (!ok(2)) return; const g = group(); g.add(mesh(sph('chShield', 0.5, 18, 10, 0, Math.PI, 0, Math.PI), glow({ c: 0x6080d0, e: 0xd0e0ff, I: 0.9, rim: 2, core: 0.1, flow: 3 }), [0, 0, 0], [0, -Math.PI / 2, 0], [1, 1.1, 0.5])); const hn = this.horns(); hn.position.y = 0.35; g.add(hn);
      show(g, 0.6, (t) => { const d = 0.8 + ease.out(seg(t, 0.1, 0.3)) * 1.2 - seg(t, 0.35, 0.6) * 0.6, f = at(pp.x, pp.z, a, d); g.position.set(f.x, 0.9, f.z); g.rotation.y = a; g.scale.setScalar(s * 0.85); }, { in: 0.1, out: 0.2 });
      later(0.3, () => { const f = at(pp.x, pp.z, a, 2.1); burst(f.x, 0.9, f.z, { n: lowQ() ? 6 : 12, c: 0xffffff, c1: 0xa0c0ff, shape: 'star', speed: 3, life: 0.35, size: 0.07, a, spread: 1.5 }); X.shake && X.shake(0.05); });
    }
  });

  /* 23 水瓶座星泉:撿到金幣或愛心時原地冒出星泉 —— 一個傾斜的水瓶(瓶口一直流出帶星光的水);
     發動時撿東西的地方「咕嘟」冒出一道往上噴的星泉,水柱頂端開花落下星光水滴,落地成一小灘發亮的水 */
  D('aquaSpring', {
    z: '瓶口一直流出帶星光的水的傾斜水瓶 → 撿東西的地方咕嘟冒出往上噴的星泉 → 水柱頂端開花落下星光水滴、落地成發亮小水灘',
    c: 0x60c0f0, c1: 0xfff0c0, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(lathe('asJar', [[0, -0.2], [0.12, -0.18], [0.15, 0], [0.1, 0.14], [0.06, 0.18], [0.08, 0.2]], 18), solid({ c: 0x4080c0, e: 0xa0e0ff, h: 0xffffff, metal: 0.3, rimK: 0.7, I: 1, glow: 0.1 }), [0, 0, 0], [0, 0, -0.6]));
      g.add(mesh(tube('asFlow', [[0.14, 0.12, 0], [0.24, 0.02, 0], [0.28, -0.2, 0], [0.28, -0.4, 0]], 0.02, 5), glow({ c: 0x80d0ff, e: 0xffffff, I: 1.5, flow: 7 }))); return g; },
    idle: (g, t) => { g.rotation.y = Math.sin(t) * 0.5; },
    fire(c) {
      const p = c.a1 && c.a1.x != null ? { x: c.a1.x, z: c.a1.z } : heroAt(0), s = c.sc;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      decal(p.x, p.z, 0.8, 3, { c: 0x60c0f0, life: 2, I: 1 });
      if (ok()) { const col = mesh(cyl('asCol', 0.08, 0.14, 1, 10, true), glow({ c: 0x60c0ff, e: 0xffffff, I: 1.2, flow: 8, core: 0.3 })); show(col, 1, (t) => { const hgt = 1.6 * ease.out(seg(t, 0, 0.25)) * (1 - seg(t, 0.7, 1)); col.position.set(p.x, hgt / 2, p.z); col.scale.set(1, hgt + 0.01, 1); }, { in: 0, out: 0 }); }
      for (let i = 0; i < (lowQ() ? 6 : 14); i++) later(0.2 + i * 0.03, () => { const a = R() * TAU; pt({ x: p.x, y: 1.6, z: p.z, vx: Math.sin(a) * 1.2, vz: Math.cos(a) * 1.2, vy: 1, grav: 6, life: 0.7, c: 0xe0f8ff, c1: 0x60c0ff, shape: i % 3 ? 'bubble' : 'star', size: 0.06, I: 1.5 }); });
    }
  });

  /* 24 雙魚座夢境泡:占星命中機率把敵人困進泡泡 —— 一顆七彩薄膜的大泡泡(泡裡浮著小星星與淡淡的雲);
     發動時一顆大泡泡把那隻怪包進去、輕輕浮起,泡膜上的彩虹紋一直流動,1 秒多後「啵」地破成一圈水珠 */
  D('piscesBubble', {
    z: '七彩薄膜、裡面浮著小星星和淡雲的大泡泡 → 把那隻怪包進去輕輕浮起、膜上彩虹紋流動 → 1 秒多後啵地破成一圈水珠',
    c: 0xd0c0ff, c1: 0xa0f0ff, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(sph('pbB', 0.3, 20, 14), glow({ c: 0xc0b0ff, e: 0xa0ffff, I: 0.8, rim: 2.6, core: 0, flow: 3, ns: 3, band: 0.8 }))); for (let i = 0; i < 5; i++) g.add(mesh(oct('pbSt', 0.025, 1), glow({ c: 0xfff0c0, e: 0xffffff, I: 1.8 }), [rnd(-0.15, 0.15), rnd(-0.15, 0.15), rnd(-0.15, 0.15)])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.5; g.position.y = Math.sin(t * 2) * 0.05; },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (ok()) { const g = this.model(c); atPt(g, 1.3, p, y, (t) => { g.position.y = y + Math.min(t, 1) * 0.35; g.scale.setScalar(s * 1.6 * ease.back(seg(t, 0, 0.25))); g.rotation.y = t; }, { in: 0, out: 0.1 }); }
      later(1.25, () => { burst(p.x, y + 0.35, p.z, { n: lowQ() ? 8 : 16, c: 0xe0f8ff, c1: 0xa080ff, shape: 'bubble', speed: 2.5, life: 0.45, size: 0.06, el: 0.3 }); ring(p.x, p.z, 1, { c: 0xc0e0ff, life: 0.3, w: 0.04 }); });
    },
    fx: { puff: false }
  });

  /* 25 九星連珠的軌道:光束類技能每一下傷害提升 —— 一條細細的金色軌道環,上面串著九顆大小不一的行星珠;
     發動時九顆行星珠沿著主角面向排成一直線(連珠),光束沿著這排珠子打過去時每顆珠子亮一下 */
  D('nineOrbit', {
    z: '細金軌道環上串著九顆大小不一的行星珠 → 九顆珠沿主角面向排成一直線(連珠)→ 光束沿這排珠子打過去時每顆亮一下',
    c: 0xffd070, c1: 0xa0c0ff, arrive: 'form',
    COL: [0xb0b0b0, 0xf0c080, 0x4080ff, 0xd04020, 0xd8a070, 0xe0d0a0, 0x80e0e0, 0x3060d0, 0xa080c0],
    model() { const g = group(); g.add(mesh(tor('noR', 0.38, 0.008, 4, 40), M.gold())); this.COL.forEach((cc, i) => { const a = i / 9 * TAU; g.add(mesh(sph('noP', 0.03 + (i === 4 ? 0.025 : (i % 3) * 0.008), 10, 8), std({ color: cc, emissive: cc, emissiveIntensity: 0.5, roughness: 0.5 }), [Math.cos(a) * 0.38, 0, Math.sin(a) * 0.38])); }); return g; },
    idle: (g, t) => { g.rotation.set(0.5, t * 0.8, 0); },
    fire(c) {
      const s = c.sc, pp = P(), a = face();
      this.COL.forEach((cc, i) => { if (!ok()) return; const b = mesh(sph('noBig', 0.08 + (i === 4 ? 0.05 : (i % 3) * 0.015), 12, 8), std({ color: cc, emissive: cc, emissiveIntensity: 0.6, roughness: 0.5 }));
        show(b, 0.9, (t) => { const q = ease.out(seg(t, 0, 0.3)), f = at(pp.x, pp.z, a, 0.8 + i * 0.5); b.position.set(lerp(pp.x, f.x, q), 1.2 + Math.sin(i + t * 3) * 0.04, lerp(pp.z, f.z, q)); b.scale.setScalar(s / BIG * (1 + (t > 0.35 + i * 0.03 && t < 0.45 + i * 0.03 ? 0.5 : 0))); }, { in: 0.05, out: 0.25 }); });
      later(0.35, () => { const A = at(pp.x, pp.z, a, 0.8), B = at(pp.x, pp.z, a, 4.8); bolt(v3(A.x, 1.2, A.z), v3(B.x, 1.2, B.z), { c: 0xfff0c0, w: 0.04, life: 0.35, jag: 0.02 }); });
    }
  });

  /* 26 牡羊座的戰火火種:火星火箭爆炸後再分出小火箭 —— 一顆被一對捲曲公羊角護著的火種(角裡夾著一團紅焰);
     小火箭(子彈)是一枚枚帶公羊角形尾焰的紅色小火箭:兩道彎彎的火焰尾從尾部往兩側捲 */
  D('ariesSpark', {
    z: '一對捲曲公羊角護著的一團紅焰火種 → 小火箭是一枚枚紅色小火箭 → 尾部兩道彎彎的火焰尾往兩側捲(公羊角形)',
    c: 0xe04020, c1: 0xffc060, arrive: 'form',
    model: () => { const g = group(), hm = solid({ c: 0xd8c090, e: 0xffb060, h: 0xfff0d0, metal: 0.1, rimK: 0.6, I: 1, vein: 1, vp: 14, ns: 2, glow: 0 });
      [-1, 1].forEach(sd => { const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10, a = u * TAU * 0.85; pts.push([sd * (0.08 + Math.cos(a) * 0.12 * (1 - u * 0.5) + u * 0.08), 0.1 + Math.sin(a) * 0.12 * (1 - u * 0.5), 0]); } g.add(mesh(taper('asHorn' + sd, pts, [0.05, 0.04, 0.025, 0.01], 8), hm)); });
      g.add(mesh(sph('asFlame', 0.09, 12, 8), glow({ c: 0xff4010, e: 0xffd080, I: 1.7, core: 0.6, flow: 6 }))); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t * 2) * 0.2); },
    fire(c) { const p = tp(c), s = c.sc; if (ok()) { const g = this.model(c); atPt(g, 0.5, p, 1.4, (t) => { faceCam(g); g.scale.setScalar(s * 0.8); }, { out: 0.15 }); } burst(p.x, 1.2, p.z, { n: lowQ() ? 5 : 10, c: 0xffd080, c1: 0xff3000, shape: 'ember', speed: 3, life: 0.4, size: 0.06 }); },
    fx: { bullet(b) { if (!ok()) return; const g = group(mesh(cone('asRk', 0.06, 0.24, 8), solid({ c: 0xc02010, e: 0xff8040, h: 0xffd0a0, metal: 0.5, rimK: 0.7, I: 1.1, glow: 0.2 }), [0, 0, 0.06], [Math.PI / 2, 0, 0]));
        [-1, 1].forEach(sd => g.add(mesh(tor('asTail', 0.12, 0.022, 4, 12, Math.PI * 0.9), glow({ c: 0xff5010, e: 0xffd080, I: 1.6, flow: 6 }), [sd * 0.1, 0, -0.12], [Math.PI / 2, 0, sd > 0 ? -0.3 : Math.PI + 0.3])));
        K2.onBullet(b, g, { upd: (t) => { if (R() < 0.6) pt({ x: b.x, y: 0.9, z: b.z, life: 0.3, c: 0xffd080, c1: 0xff3000, shape: 'ember', size: 0.07, I: 1.7 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 8, c: 0xffd080, c1: 0xff3000, shape: 'ember', speed: 2.5, life: 0.35, size: 0.06 }); ring(b.x, b.z, 0.6, { c: 0xff6020, life: 0.25 }); } }
  });

  /* 27 天蠍座的致命毒針:同一目標被打中幾次後中星毒 —— 一根細長的毒針(針尖一滴懸著的綠毒、針尾三片小翼);
     每打中一次,怪頭上亮一格毒滴計數;滿了時毒針從天上直直刺進去,一滴綠毒在怪身上化開成星形毒紋 */
  D('scorpioNeedle', {
    z: '針尖懸一滴綠毒、針尾三片小翼的細長毒針 → 怪頭上一格格毒滴計數亮起 → 滿了時毒針從天直刺下去、綠毒化開成星形毒紋',
    c: 0x60c040, c1: 0xe0ffc0, arrive: 'drop',
    needle: () => { const g = group(); g.add(mesh(cyl('snN2', 0.012, 0.034, 0.9, 8), M.silver({ c: 0xd0d8e0 }))); g.add(mesh(sph('snDrop2', 0.065, 10, 8), glow({ c: 0x60ff40, e: 0xe0ffc0, I: 1.8 }), [0, -0.5, 0], null, [1, 1.4, 1])); for (let i = 0; i < 3; i++) g.add(mesh(plane('snFin2', 0.16, 0.24), std({ color: 0x40a030, side: T.DoubleSide, emissive: 0x204010, emissiveIntensity: 0.5 }), [0, 0.4, 0], [0, i / 3 * TAU, 0])); return g; },
    model() { return this.needle(); },
    idle: (g, t) => { g.rotation.set(0.3, t * 1.5, 0); },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      for (let i = 0; i < 3; i++) later(i * 0.08, () => sig('●', p.x + (i - 1) * 0.25, y + 0.8, p.z, { c: 0x60ff40, e: 0xe0ffc0, s: 0.32, life: 0.6, rise: 0.05, I: 1.4 }));
      later(0.3, () => { if (!ok()) return; const n = this.needle(); atPt(n, 0.5, p, 0, (t) => { n.position.y = lerp(3.5, y, ease.inQ(seg(t, 0, 0.12))); n.scale.setScalar(s * 1.35); }, { out: 0.2 });
        later(0.12, () => { const st = flatGround(cvs('poisonStar', 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = 'rgba(100,255,60,0.85)'; g2.shadowColor = '#60ff40'; g2.shadowBlur = 10; g2.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i % 2 ? 18 : 56; g2.lineTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); } g2.fill(); }), 1.2 * s / BIG, 0xffffff, 0.8);
          if (ok()) atPt(st, 0.9, p, 0.07, (t) => { st.rotation.z = t; st.material.opacity = 0.8 * (1 - seg(t, 0.5, 0.9)); }, { in: 0.1, out: 0 }); burst(p.x, y, p.z, { n: 8, c: 0xc0ff90, c1: 0x204010, shape: 'bubble', speed: 1.5, life: 0.5, size: 0.06 }); }); });
    }
  });

  /* 28 天王星的黑洞核心:每施放幾次占星技能生成黑洞,牽引後爆炸 —— 一顆被一圈光環「彎折」的黑洞(事件視界是純黑、外圈一道歪掉的光弧);
     地形就是這個黑洞:地上一盤橘白色的吸積盤在旋轉,中心純黑,最後收成一點、炸開一圈白光 */
  D('blackHole', {
    z: '純黑事件視界、外圈一道被彎折的光弧的黑洞 → 地形是地上一盤旋轉的橘白吸積盤、中心純黑 → 最後收成一點、炸開一圈白光',
    c: 0x101018, c1: 0xffc080, arrive: 'form',
    diskT: () => cvs('accretion', 256, 256, (g2, W, H) => { g2.clearRect(0, 0, W, H); const c0 = W / 2; for (let i = 0; i < 3; i++) { g2.strokeStyle = ['rgba(255,220,160,0.85)', 'rgba(255,150,60,0.7)', 'rgba(200,90,40,0.5)'][i]; g2.lineWidth = 10 - i * 2; g2.beginPath(); for (let k = 0; k < 120; k++) { const a = k / 120 * TAU * 1.6 + i * 2, r = 40 + k * 0.7; g2.lineTo(c0 + Math.cos(a) * r, c0 + Math.sin(a) * r); } g2.stroke(); } g2.fillStyle = '#000'; g2.beginPath(); g2.arc(c0, c0, 34, 0, TAU); g2.fill(); }),
    model() { const g = group(); g.add(mesh(sph('bhC', 0.2, 18, 12), new T.MeshBasicMaterial({ color: 0x000000 }))); g.add(mesh(tor('bhArc', 0.28, 0.025, 6, 36), glow({ c: 0xffd0a0, e: 0xffffff, I: 1.5, flow: 6 }), [0, 0, 0], [0.3, 0, 0], [1, 0.6, 1])); g.add(mesh(tor('bhArc2', 0.33, 0.04, 3, 36), glow({ c: 0xff9040, e: 0xffd0a0, I: 1, flow: 4 }), [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 0.3])); return g; },
    idle: (g, t) => { g.children[2].rotation.z = t * 2; },
    fire(c) { const s = c.sc; if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); } const z = zp(c); this.disk(z.x, z.z, 1.6, 1.4, s); },
    disk(x, z, r, life, s) { if (!ok()) return; const d = flatGround(this.diskT(), r * 2.2 * (s || BIG) / BIG, 0xffffff, 0.9), core = mesh(sph('bhCore', 0.35, 16, 12), new T.MeshBasicMaterial({ color: 0x000000 }));
      show(d, life, (t) => { d.position.set(x, 0.07, z); d.rotation.z = t * 4; d.scale.setScalar(r * 2.2 * (1 - seg(t, life - 0.35, life - 0.05) * 0.95)); }, { in: 0.2, out: 0.05 });
      show(core, life, (t) => { core.position.set(x, 0.4, z); core.scale.setScalar(1 - seg(t, life - 0.35, life - 0.05) * 0.95); }, { in: 0.2, out: 0.05 });
      later(life - 0.05, () => { ring(x, z, r * 1.3, { c: 0xffffff, life: 0.4, w: 0.12, I: 1.3 }); burst(x, 0.5, z, { n: lowQ() ? 8 : 16, c: 0xffffff, c1: 0xffa050, shape: 'spark', speed: 5, life: 0.4, size: 0.07, el: 0.2 }); light(x, z, 0xfff0d0, 1.6, 0.3); X.shake && X.shake(0.08); }); },
    fx: { zoneLook(z) { if (!z || !z.mesh) return; later(0, () => SIG.blackHole.disk(z.x, z.z, z.r || 1.6, Math.max(0.8, z.life || 1.5))); } }
  });

  /* 29 海王星的潮汐御守:占星地形每秒放出潮汐波 —— 一個藍綢小御守(上面繡著三叉戟與浪,繫著白繩結);
     陣地上每一秒從中心往外推出一道浪頭:一圈白色浪花在前、後面跟著深藍水面,浪花推過去的地方濺起水沫 */
  D('neptuneCharm', {
    z: '繡著三叉戟與浪、繫白繩結的藍綢小御守 → 陣地每秒從中心往外推一道浪頭 → 白浪花在前、深藍水面在後、推過去濺水沫',
    c: 0x2050a0, c1: 0xffffff, arrive: 'drop',
    omT: () => cvs('omamori', 96, 144, (g2, W, H) => { g2.fillStyle = '#1e4a98'; g2.fillRect(8, 20, W - 16, H - 28); g2.strokeStyle = '#e8d080'; g2.lineWidth = 3; g2.strokeRect(12, 24, W - 24, H - 36); g2.strokeStyle = '#ffffff'; g2.lineWidth = 3; g2.beginPath(); g2.moveTo(W / 2, 40); g2.lineTo(W / 2, 100); g2.moveTo(W / 2 - 14, 52); g2.lineTo(W / 2 - 14, 40); g2.moveTo(W / 2 + 14, 52); g2.lineTo(W / 2 + 14, 40); g2.moveTo(W / 2 - 14, 52); g2.lineTo(W / 2 + 14, 52); g2.stroke(); g2.beginPath(); for (let x = 14; x < W - 14; x += 4) g2.lineTo(x, 116 + Math.sin(x * 0.3) * 5); g2.stroke(); }),
    model() { const g = group(), m = std({ map: this.omT(), side: T.DoubleSide, transparent: true, roughness: 0.8, emissive: 0x102040, emissiveIntensity: 0.5 }); g.add(mesh(plane('ncP', 0.3, 0.45), m)); g.add(mesh(tor('ncKnot', 0.04, 0.01, 4, 10), std({ color: 0xffffff }), [0, 0.25, 0])); g.userData.mats = [m]; return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t * 1.5) * 0.15); },
    fire(c) {
      const z = zp(c), s = c.sc;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => { faceCam(g); g.scale.setScalar(s * 0.8); }); }
      if (!ok()) return; const w = mesh(tor('ncWave', 1, 0.05, 4, 40), glow({ c: 0xe0f8ff, e: 0xffffff, I: 1.3, flow: 4 }));
      show(w, 0.7, (t) => { const q = ease.out(t / 0.7); w.position.set(z.x, 0.15, z.z); w.rotation.x = Math.PI / 2; w.scale.setScalar(lerp(0.3, z.r * 1.1, q)); fadeEn(w.material, 1 - seg(t, 0.4, 0.7)); }, { in: 0, out: 0 });
      decal(z.x, z.z, z.r, 3, { c: 0x2050a0, life: 0.8, I: 0.8 });
      for (let i = 0; i < (lowQ() ? 5 : 12); i++) later(0.1 + R() * 0.4, () => { const a = R() * TAU, d = z.r * (0.4 + R() * 0.6); pt({ x: z.x + Math.sin(a) * d, y: 0.15, z: z.z + Math.cos(a) * d, vy: 1.5, vx: Math.sin(a) * 0.6, vz: Math.cos(a) * 0.6, grav: 5, life: 0.4, c: 0xffffff, c1: 0x60a0e0, shape: 'bubble', size: 0.05 }); });
    },
    fx: { shock: false }
  });

  /* 30 冥王星的冥府魂晶:占星技能擊殺時生成冥府魂彈追蹤另一敵人 —— 一顆像冰一樣透明、裡面封著一張幽魂臉的藍黑晶石;
     魂彈(子彈)是一縷拖著長尾的青白幽魂(前面一張小骷髏臉、尾巴像煙一樣飄),跟冥火晶的紫晶碎片完全不同 */
  const ghostT = () => cvs('ghostFace', 64, 64, (g2, W, H) => { g2.clearRect(0, 0, W, H); const r = g2.createRadialGradient(W / 2, H / 2, 4, W / 2, H / 2, 30); r.addColorStop(0, 'rgba(220,255,255,1)'); r.addColorStop(1, 'rgba(80,200,220,0)'); g2.fillStyle = r; g2.beginPath(); g2.arc(W / 2, H / 2, 30, 0, TAU); g2.fill(); g2.fillStyle = '#0a2030'; g2.beginPath(); g2.arc(24, 28, 5, 0, TAU); g2.arc(40, 28, 5, 0, TAU); g2.fill(); g2.beginPath(); g2.ellipse(32, 42, 4, 6, 0, 0, TAU); g2.fill(); });
  D('plutoSoul', {
    z: '透明如冰、裡面封著一張幽魂臉的藍黑晶石 → 魂彈是一縷拖長尾的青白幽魂(前面一張小骷髏臉、尾巴像煙)→ 追向另一個敵人',
    c: 0x60c0d0, c1: 0xe0ffff, arrive: 'rise',
    model: () => { const g = group(); g.add(mesh(ico('psC', 0.26, 1), M.glass({ c: 0x304860, a: 0.55 }), null, null, [0.85, 1.2, 0.85])); const sp = new T.Sprite(new T.SpriteMaterial({ map: ghostT(), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); sp.scale.setScalar(0.3); g.add(sp); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.9; },
    fire(c) { const p = tp(c), s = c.sc; burst(p.x, 0.9, p.z, { n: lowQ() ? 5 : 10, c: 0xc0ffff, c1: 0x204050, shape: 'smoke', speed: 1, life: 0.6, size: 0.15, size1: 0.3, vy0: 0.8 }); if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      /* 怪倒下的地方,一縷幽魂從地上升起、在空中轉個彎飛向另一隻怪(就是魂彈要去的方向) */
      const o = p.e ? (G.enemies || []).filter(e => e !== p.e && alive(e)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0] : null;
      if (!ok()) return; const sp = new T.Sprite(new T.SpriteMaterial({ map: ghostT(), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); sp.scale.setScalar(0.6 * s / BIG); const g = group(sp), B = o ? { x: o.x, y: eh(o), z: o.z } : { x: p.x + 1.5, y: 1.5, z: p.z };
      fly(g, { x: p.x, y: 0.3, z: p.z }, B, 0.6, 1.2, () => { for (let j = 0; j < 2; j++) pt({ x: g.position.x, y: g.position.y, z: g.position.z, vy: 0.2, life: 0.5, c: 0xc0ffff, c1: 0x104050, shape: 'smoke', size: 0.12, size1: 0.3, I: 1.2 }); }, null, { face: false }); },
    fx: { bullet(b) { if (!ok()) return; const sp = new T.Sprite(new T.SpriteMaterial({ map: ghostT(), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); sp.scale.setScalar(0.55); const g = group(sp);
        K2.onBullet(b, g, { upd: (t) => { for (let j = 0; j < 2; j++) pt({ x: b.x + rnd(-0.05, 0.05), y: 0.9 + rnd(-0.05, 0.05), z: b.z + rnd(-0.05, 0.05), vy: 0.3, life: 0.55, c: 0xc0ffff, c1: 0x104050, shape: 'smoke', size: 0.12, size1: 0.3, I: 1.2 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 8, c: 0xe0ffff, c1: 0x206080, shape: 'smoke', speed: 1.5, life: 0.5, size: 0.12, size1: 0.25 }); } }
  });

  RS.batch5 = Object.keys(SIG).length;
  if (RS.reg) RS.reg();
});
