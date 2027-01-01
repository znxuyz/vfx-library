/* ============================================
   地下城 · 特效 3.1 · 易經流派遺物 30 件(特效庫 vfx-library 0.94 起;第四批)
   ────────────────────────────────────────────
   跟 04w5 同一套掛法(F.RS.sig)。易經流派有好幾件題材相近(陰陽、太極、鏡、筊杯、八卦),
   這一批特別把它們分開:同樣是陰陽,一件是兩條游魚、一件是玉佩裂成兩半、一件是方印蓋地的雙色震波、
   一件是回流的漩渦盤;鏡子一件是水面、一件是戴在胸口的銅鏡、一件是八面小鏡陣;筊杯一件是兩片紅木月牙、
   一件是三足青銅爵。只改長相,不碰數值、觸發機率、判定。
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
  const cvs = (name, w, h, draw) => tex('ic:' + name, w, h, draw);
  const flat = (map, s, c, op) => { const m = add(new T.MeshBasicMaterial({ map, color: c == null ? 0xffffff : c, side: T.DoubleSide, opacity: op == null ? 1 : op })); const p = new T.Mesh(plane('icFlat', 1, 1), m); p.scale.setScalar(s); return p; };
  const flatGround = (map, s, c, op) => { const p = flat(map, s, c, op); p.rotation.x = -Math.PI / 2; return p; };
  const flatN = (map, s, op) => { const p = new T.Mesh(plane('icFlatN', 1, 1), new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide, depthWrite: false, opacity: op == null ? 1 : op })); p.scale.setScalar(s); return p; };
  /* 主角附近的易經陣法(地形):陣法類的遺物在陣法上演出 */
  const zoneNear = (c) => { if (c.a0 && c.a0.r != null && c.a0.x != null) return c.a0; const pp = P(); let b = null, bd = 1e9; (G.zones || []).forEach(z => { if (!z || z.relic || !z.r) return; const d = Math.hypot(z.x - pp.x, z.z - pp.z); if (d < bd) { bd = d; b = z; } }); return b; };
  const zp = (c) => { const z = zoneNear(c); if (z) return { x: z.x, z: z.z, r: z.r }; const p = tp(c); return { x: p.x, z: p.z, r: 1.6 }; };
  /* 卦象 */
  const TRI = { qian: [1, 1, 1], dui: [0, 1, 1], li: [1, 0, 1], zhen: [0, 0, 1], xun: [1, 1, 0], kan: [0, 1, 0], gen: [1, 0, 0], kun: [0, 0, 0] };
  const triT = (k, col) => cvs('tri' + k + col, 96, 96, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = col; g2.shadowColor = col; g2.shadowBlur = 8; TRI[k].forEach((v, i) => { const y = 70 - i * 24; if (v) g2.fillRect(12, y, 72, 12); else { g2.fillRect(12, y, 30, 12); g2.fillRect(54, y, 30, 12); } }); });
  const taijiT = (a, b) => cvs('taiji' + a + b, 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); const r = 58, c0 = 64; g2.fillStyle = a; g2.beginPath(); g2.arc(c0, c0, r, -Math.PI / 2, Math.PI / 2); g2.arc(c0, c0 + r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true); g2.arc(c0, c0 - r / 2, r / 2, Math.PI / 2, -Math.PI / 2, false); g2.fill(); g2.fillStyle = b; g2.beginPath(); g2.arc(c0, c0, r, Math.PI / 2, -Math.PI / 2); g2.arc(c0, c0 - r / 2, r / 2, -Math.PI / 2, Math.PI / 2, true); g2.arc(c0, c0 + r / 2, r / 2, -Math.PI / 2, Math.PI / 2, false); g2.fill();
    g2.fillStyle = b; g2.beginPath(); g2.arc(c0, c0 - r / 2, 8, 0, TAU); g2.fill(); g2.fillStyle = a; g2.beginPath(); g2.arc(c0, c0 + r / 2, 8, 0, TAU); g2.fill(); });

  /* 1 太極兩儀吸血魚:命中時機率生成黑白游魚、游回來回血 —— 一黑一白兩條錦鯉(長尾鰭、互相追著繞圈);
     發動時兩條魚從被打中的怪身上跳出,在空中劃一道 S 形游回主角身上,沿途灑下水珠 */
  const fishM = (col, em) => { const g = group(), m = solid({ c: col, e: em, h: 0xffffff, metal: 0.15, rimK: 0.7, I: 1, vein: 0.3, vp: 12, ns: 2, glow: 0.08 });
    g.add(mesh(sph('fpB', 0.16, 14, 10), m, [0, 0, 0], null, [0.6, 0.55, 1.4])); g.add(mesh(gc('ex:fpTail', () => { const s0 = new T.Shape(); s0.moveTo(0, 0); s0.quadraticCurveTo(0.14, -0.2, 0.2, -0.26); s0.quadraticCurveTo(0, -0.18, -0.2, -0.26); s0.quadraticCurveTo(-0.14, -0.2, 0, 0); const gg = new T.ShapeGeometry(s0); return gg; }), solid({ c: col, e: em, h: 0xffffff, metal: 0, rimK: 0.6, I: 1, glow: 0.1, side: T.DoubleSide, a: 0.85 }), [0, 0, -0.2], [Math.PI / 2, 0, 0]));
    [-1, 1].forEach(sd => g.add(mesh(sph('fpEye', 0.022, 6, 5), new T.MeshBasicMaterial({ color: col > 0x808080 ? 0x101010 : 0xffffff }), [sd * 0.07, 0.04, 0.15]))); return g; };
  D('fishPair', {
    z: '一黑一白、長尾鰭的兩條錦鯉互追繞圈 → 從被打中的怪身上跳出,空中劃 S 形游回主角身上 → 沿途灑水珠',
    c: 0xffffff, c1: 0x202028, arrive: 'form',
    model: () => { const g = group(), a = fishM(0xf4f4f0, 0x80c0ff), b = fishM(0x1a1a22, 0x6080ff); a.position.x = 0.2; b.position.x = -0.2; b.rotation.y = Math.PI; g.add(a, b); return g; },
    idle: (g, t) => { g.rotation.y = t * 2.5; g.children.forEach((f, i) => { f.rotation.z = Math.sin(t * 8 + i * 3) * 0.3; }); },
    fire(c) {
      const p = tp(c), s = c.sc * 0.8, y0 = p.e ? eh(p.e) : 0.9;
      [0, 1].forEach(i => { if (!ok()) return; const f = fishM(i ? 0x1a1a22 : 0xf4f4f0, i ? 0x6080ff : 0x80c0ff), sd = i ? 1 : -1;
        show(f, 0.75, (t) => { const q = ease.inOut(seg(t, 0, 0.7)), h = heroAt(1); const x = lerp(p.x, h.x, q), z = lerp(p.z, h.z, q), off = Math.sin(q * TAU) * 0.6 * sd; const dx = h.x - p.x, dz = h.z - p.z, L = Math.hypot(dx, dz) || 1;
          f.position.set(x - dz / L * off, y0 + Math.sin(q * Math.PI) * 1.2, z + dx / L * off); f.rotation.set(0, Math.atan2(dx, dz) + Math.cos(q * TAU) * sd * 0.8, Math.sin(t * 20) * 0.2); f.scale.setScalar(s);
          if (R() < 0.4) pt({ x: f.position.x, y: f.position.y, z: f.position.z, vy: -1, life: 0.4, c: 0xd0e8ff, c1: 0x4080c0, shape: 'bubble', size: 0.05, grav: 4 }); }, { in: 0.08, out: 0.12 }); });
      later(0.72, () => { const h = heroAt(1); burst(h.x, 1, h.z, { n: 8, c: 0xffffff, c1: 0x80c0ff, shape: 'bubble', speed: 1.4, life: 0.4, size: 0.06 }); });
    },
    fx: { puff: false }
  });

  /* 2 陰陽魚玉佩:同一隻怪先後被火、水打中,爆出陰陽爆點 —— 一塊青白玉圓佩(陰陽紋雕刻、下面垂紅流蘇);
     爆點時一個雙色陰陽紋在怪身上飛快轉起來,接著沿中間的 S 線裂成兩半,一半帶火星、一半帶水花各往一邊炸開 */
  D('yinYangJade', {
    z: '陰陽紋青白玉圓佩(垂紅流蘇)→ 雙色陰陽紋在怪身上飛快轉 → 沿 S 線裂成兩半,一半帶火星一半帶水花各往一邊炸',
    c: 0xd8f0e0, c1: 0xff5030, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(cyl('yjD', 0.28, 0.28, 0.05, 28), M.jade({ c: 0xc8e8d8, e: 0xe0fff0, rimK: 0.8 }), [0, 0, 0], [Math.PI / 2, 0, 0])); const f = flatN(taijiT('#2a5a48', '#f0fff8'), 0.5); f.position.z = 0.03; g.add(f);
      g.add(mesh(tor('yjLoop', 0.05, 0.012, 5, 12), M.jade(), [0, 0.32, 0])); for (let i = 0; i < 5; i++) g.add(mesh(cyl('yjTas', 0.008, 0.004, 0.3, 4), std({ color: 0xc02020 }), [(i - 2) * 0.015, -0.45, 0])); g.add(mesh(sph('yjKnot', 0.03, 8, 6), std({ color: 0xc02020 }), [0, -0.3, 0])); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t) * 0.25); },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => { faceCam(g); g.scale.setScalar(s * 0.8); }); }
      if (!ok(2)) return; const A = flat(taijiT('#ff5030', '#40a0ff'), 1.2 * s / BIG, 0xffffff, 0.95);
      atPt(A, 0.42, p, y, (t) => { faceCam(A); A.rotateZ(-t * 25); }, { in: 0.08, out: 0.05 });
      later(0.4, () => { [-1, 1].forEach(sd => { const hf = new T.Mesh(sph('yjHalf', 0.3, 14, 10, 0, Math.PI), glow({ c: sd > 0 ? 0xff5030 : 0x40a0ff, e: 0xffffff, I: 1.4, core: 0.4 })); const a = face() + Math.PI / 2 * sd;
          atPt(hf, 0.4, p, y, (t) => { const q = ease.out(seg(t, 0, 0.35)); hf.position.x += Math.sin(a) * q * 1.4; hf.position.z += Math.cos(a) * q * 1.4; hf.rotation.set(0, a + Math.PI / 2, t * 6); hf.scale.setScalar(s * 0.9 * (1 - q * 0.4)); fadeEn(hf.material, 1 - seg(t, 0.25, 0.4)); }, { in: 0, out: 0 }); });
        burst(p.x, y, p.z, { n: lowQ() ? 5 : 10, c: 0xffe0a0, c1: 0xff3010, shape: 'ember', speed: 3, life: 0.4, size: 0.06, a: face() + Math.PI / 2, spread: 1.2 }); burst(p.x, y, p.z, { n: lowQ() ? 5 : 10, c: 0xd0f0ff, c1: 0x2070e0, shape: 'bubble', speed: 3, life: 0.4, size: 0.06, a: face() - Math.PI / 2, spread: 1.2, grav: 3 }); });
    }
  });

  /* 3 震卦雷木:一次技能命中 2 隻以上,追加一道雷擊 —— 一截被雷劈過的焦黑木頭(裂口透出藍白雷光、刻著 ☳);
     發動時雷木在主角頭上「啪」地一裂,一道粗雷從裂口彎彎曲曲打到怪身上,木屑跟著噴出 */
  D('thunderWood', {
    z: '刻 ☳、裂口透藍白雷光的焦黑雷擊木 → 頭上「啪」一裂 → 一道粗雷從裂口彎曲打到怪身上、木屑噴出',
    c: 0x3a2a1a, c1: 0xb0d0ff, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(cyl('twLog', 0.12, 0.14, 0.7, 10), solid({ c: 0x2a1e14, e: 0x80b0ff, h: 0xe0f0ff, metal: 0, rimK: 0.5, I: 0.95, vein: 1.2, vp: 10, ns: 6, glow: 0.1 }), [0, 0, 0], [0, 0, Math.PI / 2 - 0.2]));
      const sc = flat(cvs('twScar', 128, 32, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.strokeStyle = '#d0e8ff'; g2.lineWidth = 4; g2.shadowColor = '#80b0ff'; g2.shadowBlur = 10; g2.beginPath(); g2.moveTo(0, H / 2); for (let x = 0; x <= W; x += 14) g2.lineTo(x, H / 2 + (R() - 0.5) * 18); g2.stroke(); }), 0.7); sc.scale.set(0.7, 0.18, 1); sc.position.z = 0.14; sc.rotation.z = -0.2; g.add(sc);
      const tri = flat(triT('zhen', '#c0e0ff'), 0.2); tri.position.set(0.05, 0.05, 0.15); g.add(tri); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.9; },
    fire(c) {
      const p = tp(c), s = c.sc;
      if (ok()) { const g = this.model(c); above(g, 0.6, 2.4, (t) => { g.scale.setScalar(s * 0.75); g.position.x += Math.sin(t * 60) * 0.02 * (1 - seg(t, 0, 0.15)); }, { out: 0.2 }); }
      later(0.1, () => { const h = heroAt(2.4), tg = v3(p.x, p.e ? eh(p.e) : 0.9, p.z); bolt(h, tg, { c: 0xc0e0ff, w: 0.09, life: 0.22, jag: 0.6 }); if (!lowQ()) bolt(h, tg, { c: 0xffffff, w: 0.04, life: 0.16, jag: 0.8 });
        burst(h.x, 2.4, h.z, { n: lowQ() ? 4 : 9, c: 0x8a6a40, c1: 0x2a1a10, shape: 'shard', speed: 2.5, life: 0.4, size: 0.05, grav: 5 }); burst(tg.x, tg.y, tg.z, { n: 8, c: 0xffffff, c1: 0x80b0ff, shape: 'spark', speed: 3, life: 0.25, size: 0.05, stretch: 2 }); light(tg.x, tg.z, 0xa0c8ff, 1.3, 0.2); });
    },
    fx: { zap: false }
  });

  /* 4 艮卦鎮山印:站在自己的陣法裡時 Armor +4 —— 一方青石大印(印鈕雕一座小山,印面陽刻 ☶);
     發動時大印「咚」地蓋在主角腳下(地上留下山形印文),四片山岩護甲從地面豎起、貼在主角四周 */
  D('mountSeal', {
    z: '印鈕雕小山、印面刻 ☶ 的青石大印 → 「咚」地蓋在主角腳下留下山形印文 → 四片山岩護甲從地面豎起貼在主角四周',
    c: 0x7a8a78, c1: 0xd0c090, arrive: 'drop',
    model: () => { const g = group(), sm = M.stone({ c: 0x6a7a68, e: 0xd0c090, rimK: 0.7 }); g.add(mesh(box('msBase', 0.36, 0.2, 0.36), sm)); g.add(mesh(cone('msMt', 0.16, 0.24, 5), sm, [0.04, 0.22, 0])); g.add(mesh(cone('msMt2', 0.1, 0.16, 5), sm, [-0.1, 0.18, 0.05])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.7; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); above(g, 0.5, 0, (t) => { g.position.y = lerp(3, 0.15, ease.inQ(seg(t, 0, 0.18))); g.scale.setScalar(s * 0.9); }, { out: 0.15 }); }
      later(0.18, () => { const h = heroAt(0); X.shake && X.shake(0.06); if (ok()) { const st = flatGround(triT('gen', '#d8c890'), 1.3 * s / BIG, 0xffffff, 0.8); show(st, 1, (t) => { st.position.set(h.x, 0.05, h.z); st.material.opacity = 0.8 * (1 - seg(t, 0.6, 1)); }, { in: 0.05, out: 0 }); }
        burst(h.x, 0.1, h.z, { n: lowQ() ? 5 : 10, c: 0xc0b8a0, c1: 0x605848, shape: 'smoke', speed: 1.4, life: 0.5, size: 0.15, size1: 0.3 });
        if (ok(2)) { const g = group(), sm = M.stone({ c: 0x7a8070 }); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; g.add(mesh(ext('msPlate', () => shape([[-0.22, 0], [0.22, 0], [0.16, 0.5], [0, 0.62], [-0.16, 0.5]]), 0.06, 0.02), sm, [Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62], [0, a, 0])); }
          show(g, 1.1, (t) => { followHero(g, 0, 0, 0); g.position.y = lerp(-0.6, 0, ease.back(seg(t, 0, 0.2))); g.scale.setScalar(s / BIG); }, { in: 0, out: 0.3 }); } });
    }
  });

  /* 5 無極歸元珠:成卦(3 陽 3 陰)時回 10 能量 —— 一顆灰白無紋的圓珠(無極:陰陽還沒分開之前),珠裡一團霧慢慢轉;
     發動時主角身邊的六道爻線(三長三斷)從六個方向飛進珠裡,珠子一收、一圈藍色能量往主角身上回流 */
  D('wuji', {
    z: '灰白無紋、裡面一團霧慢慢轉的無極圓珠 → 六道爻線(三長三斷)從六個方向飛進珠裡 → 珠子一收、藍色能量回流主角',
    c: 0xd8d8e0, c1: 0x60a0ff, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(sph('wjO', 0.26, 24, 16), solid({ c: 0xc8c8d0, e: 0xa0b0d0, h: 0xffffff, metal: 0.1, rimK: 1, I: 1, vein: 0.6, vp: 2, ns: 1.5, glow: 0.15, a: 0.9 }))); g.add(mesh(sph('wjFog', 0.18, 14, 10), glow({ c: 0xb0b8d0, e: 0xffffff, I: 0.8, flow: 1.5, ns: 3 }))); return g; },
    idle: (g, t) => { g.rotation.set(t * 0.3, t * 0.7, 0); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); above(g, 1.1, 2.3, (t) => { g.scale.setScalar(s * 0.8 * (1 - seg(t, 0.55, 0.7) * 0.3)); }, { out: 0.3 }); }
      for (let i = 0; i < (lowQ() ? 3 : 6); i++) later(i * 0.05, () => { if (!ok()) return; const a = i / 6 * TAU, yang = i % 2 === 0, bar = yang ? group(mesh(box('wjBar', 0.5, 0.06, 0.03), glow({ c: 0xffe080, e: 0xffffff, I: 1.5 }))) : group(mesh(box('wjHalf', 0.2, 0.06, 0.03), glow({ c: 0x80c0ff, e: 0xffffff, I: 1.5 }), [-0.15, 0, 0]), mesh(box('wjHalf', 0.2, 0.06, 0.03), glow({ c: 0x80c0ff, e: 0xffffff, I: 1.5 }), [0.15, 0, 0]));
        show(bar, 0.5, (t) => { const q = ease.inQ(seg(t, 0, 0.45)), h = heroAt(2.3), d = lerp(1.6, 0, q); bar.position.set(h.x + Math.sin(a) * d, lerp(1, 2.3, q), h.z + Math.cos(a) * d); faceCam(bar); bar.scale.setScalar(s * 0.7 * (1 - q * 0.6)); }, { in: 0.05, out: 0.05 }); });
      later(0.6, () => { const h = heroAt(2.3); for (let i = 0; i < (lowQ() ? 5 : 12); i++) pt({ x: h.x, y: 2.3, z: h.z, vx: rnd(-1, 1), vz: rnd(-1, 1), vy: -2.6, life: 0.5, c: 0xa0d0ff, c1: 0x3060ff, shape: 'spark', size: 0.07, stretch: 2, I: 1.8 }); light(h.x, h.z, 0x80b0ff, 1, 0.25); });
    }
  });

  /* 6 文王筊杯:每層第一次組合技,隨機追加火柱或水刃 —— 兩片朱紅色的木製月牙筊(一面平一面凸);
     發動時兩片筊被拋上空、翻轉落地,一平一凸(聖筊)的瞬間發亮,接著依結果冒一道火柱或甩出一道水刃 */
  D('cuplots', {
    z: '兩片朱紅木製月牙筊(一面平一面凸)被拋上空翻轉落地 → 一平一凸(聖筊)瞬間發亮 → 依結果冒火柱或甩出水刃',
    c: 0xc02818, c1: 0xffe080, arrive: 'drop',
    block: () => mesh(sph('cuB', 0.18, 14, 10, 0, Math.PI), solid({ c: 0xb02818, e: 0xff8050, h: 0xffd0b0, metal: 0.1, rimK: 0.6, I: 1, vein: 0.3, vp: 8, ns: 2, glow: 0.05, side: T.DoubleSide }), null, null, [1, 0.45, 0.6]),
    model() { const g = group(), a = this.block(), b = this.block(); a.position.x = -0.15; a.rotation.z = 0.3; b.position.x = 0.15; b.rotation.set(Math.PI, 0, -0.3); g.add(a, b); return g; },
    idle: (g, t) => { g.rotation.y = t * 1.1; },
    fire(c) {
      const s = c.sc, f = at(P().x, P().z, face(), 1.3), fire = R() < 0.5;
      [-1, 1].forEach((sd, i) => { if (!ok()) return; const b = this.block(); show(b, 0.85, (t) => { const q = seg(t, 0, 0.5); b.position.set(f.x + sd * 0.25, 0.08 + Math.sin(q * Math.PI) * 1.4, f.z); b.rotation.set(q < 1 ? t * 16 : (i ? Math.PI : 0), sd * 0.4, 0); b.scale.setScalar(s * 0.7); }, { in: 0.05, out: 0.2 }); });
      later(0.5, () => { burst(f.x, 0.2, f.z, { n: 8, c: 0xffffff, c1: 0xffd060, shape: 'star', speed: 1.4, life: 0.3, size: 0.07 }); const p = tp(c);
        if (fire) { if (ok()) X.pillar(p.x, p.z, 0.35, 3, { c: 0xff6020, e: 0xffd080, I: 0.7, life: 0.45, grow: 0.06, top: 0.5, core: 0.15 }); }
        else if (ok()) { const wb = mesh(tor('cuWave', 1, 0.05, 4, 24, Math.PI * 0.6), glow({ c: 0x40a0ff, e: 0xd0f0ff, I: 1.5, flow: 5 })); atPt(wb, 0.35, p, 0.9, (t) => { wb.rotation.set(-Math.PI / 2, 0, face() + Math.PI * 0.7 - t * 6); wb.scale.setScalar(s * 0.8); fadeEn(wb.material, 1 - seg(t, 0.2, 0.35)); }, { in: 0, out: 0 }); burst(p.x, 0.9, p.z, { n: 8, c: 0xd0f0ff, c1: 0x2070e0, shape: 'bubble', speed: 2.5, life: 0.4, size: 0.06, grav: 3 }); } });
    }
  });

  /* 7 離火內丹:火柱結束留下餘燼 —— 一顆赤金色丹丸(表面流著熔金紋、刻 ☲),裡面一團火慢慢翻;
     餘燼地形是一片紅熱的炭床:地上焦黑裂紋透紅光,幾塊燒紅的炭石,一縷縷火星斷斷續續往上冒 */
  D('liCore', {
    z: '流熔金紋、刻 ☲ 的赤金丹丸(裡面一團火翻滾)→ 餘燼地形是紅熱炭床:焦黑裂紋透紅光、燒紅炭石 → 火星斷斷續續往上冒',
    c: 0xff5020, c1: 0xffd080, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(sph('lcP', 0.2, 20, 14), solid({ c: 0xc04010, e: 0xff8030, h: 0xffe0a0, metal: 0.5, rimK: 0.7, I: 1.1, vein: 1, vp: 5, ns: 5, glow: 0.35 }))); const t2 = flat(triT('li', '#ffe0a0'), 0.18); t2.position.z = 0.21; g.add(t2); g.add(halo(0xff6020, 0.9, 0.5)); return g; },
    idle: (g, t) => { g.rotation.y = t * 1.2; },
    fire(c) { const s = c.sc; if (ok()) { const g = this.model(c); above(g, 0.9, 2.3, () => g.scale.setScalar(s * 0.8)); } },
    fx: { zoneLook(z) { if (!z || !z.mesh) return; later(0, () => { const life = Math.max(0.8, z.life || 2); decal(z.x, z.z, z.r * 1.1, 0, { c: 0xff4010, life, I: 1 });
      if (ok()) { const g = group(); for (let i = 0; i < (lowQ() ? 3 : 7); i++) { const a = R() * TAU, d = R() * z.r * 0.7; g.add(mesh(ico('lcCoal', 0.1, 0), solid({ c: 0x2a1008, e: 0xff4010, h: 0xffa060, metal: 0, rimK: 0.4, I: 1.1, vein: 1.2, vp: 4, ns: 6, glow: 0.4 }), [Math.sin(a) * d, 0.06, Math.cos(a) * d], [R(), R(), R()], 0.7 + R() * 0.8)); }
        show(g, life, () => { g.position.set(z.x, 0, z.z); }, { in: 0.1, out: 0.4 }); }
      const n = Math.min(8, Math.ceil(life / 0.4)); for (let i = 0; i < (lowQ() ? Math.ceil(n / 2) : n); i++) later(i * 0.4, () => { for (let j = 0; j < 3; j++) pt({ x: z.x + rnd(-z.r, z.r) * 0.6, y: 0.1, z: z.z + rnd(-z.r, z.r) * 0.6, vy: rnd(1, 2), life: 0.6, c: 0xffd080, c1: 0xff2000, shape: 'ember', size: 0.06, I: 1.7 }); }); }); } }
  });

  /* 8 震雷拂塵:命中時機率連鎖雷電 —— 一柄白馬尾拂塵(竹柄、一大把白色細鬃);
     發動時拂塵一甩,一把白鬃在空中散開,鬃毛末梢放出幾條細細的白電絲,一路從這隻怪跳到下一隻 */
  D('zhenWhisk', {
    z: '竹柄白馬尾拂塵一甩、一把白鬃在空中散開 → 鬃毛末梢放出幾條細白電絲 → 一路從這隻怪跳到下一隻',
    c: 0xf0f0ff, c1: 0x9ad0ff, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(cyl('zwH', 0.025, 0.03, 0.55, 8), M.wood({ c: 0x9a8040 }), [0, 0.28, 0])); g.add(mesh(tor('zwBand', 0.035, 0.01, 4, 10), M.gold(), [0, 0.02, 0], [Math.PI / 2, 0, 0]));
      const hm = std({ color: 0xf8f8ff, roughness: 0.9, emissive: 0x606a80, emissiveIntensity: 0.4 }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = 0.03 + (i % 3) * 0.012; g.add(mesh(taper('zwHair' + (i % 4), [[0, 0, 0], [Math.sin(a) * r * 2, -0.25, Math.cos(a) * r * 2], [Math.sin(a) * r * 3, -0.6, Math.cos(a) * r * 3]], [0.008, 0.006, 0.002], 3), hm, [Math.sin(a) * r, 0, Math.cos(a) * r], [0, a, 0])); } g.userData.mats = [hm]; return g; },
    idle: (g, t) => { g.rotation.set(Math.sin(t * 2) * 0.3, t, 0); },
    fire(c) {
      const p = tp(c), s = c.sc, pp = P();
      if (ok()) { const g = this.model(c); show(g, 0.65, (t) => { followHero(g, 1.6, 0.3, 0.4); g.rotation.set(0.6 - Math.sin(seg(t, 0, 0.3) * Math.PI) * 1.6, face(), 0, 'YXZ'); g.scale.setScalar(s * 0.75); }, { out: 0.2 }); }
      const list = [p.e].concat((G.enemies || []).filter(e => alive(e) && e !== p.e).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, lowQ() ? 1 : 3)).filter(Boolean);
      let prev = heroAt(1.3, 0.5, 0.4);
      list.forEach((e, i) => later(0.12 + i * 0.08, () => { const to = v3(e.x, eh(e), e.z); for (let k = 0; k < (lowQ() ? 1 : 3); k++) bolt(prev.clone().add(v3(rnd(-0.1, 0.1), rnd(-0.1, 0.1), 0)), to, { c: k ? 0xffffff : 0xa0d0ff, w: 0.02, life: 0.16, jag: 0.35 }); burst(to.x, to.y, to.z, { n: 5, c: 0xffffff, c1: 0xa0d0ff, shape: 'spark', speed: 2.5, life: 0.2, size: 0.04 }); prev = to; }));
    },
    fx: { zap: false }
  });

  /* 9 巽風羽扇:陣法會把小怪拉向中心 —— 一把白鶴羽扇(扇骨是竹、羽尖墨黑);
     陣法上一圈青綠色的風,葉片與風痕沿著漩渦往中心捲進去,中心一點青光 */
  D('xunFan', {
    z: '竹骨、羽尖墨黑的白鶴羽扇 → 陣法上一圈青綠旋風,葉片與風痕沿漩渦往中心捲 → 中心一點青光',
    c: 0x80e0b0, c1: 0xf0fff8, arrive: 'drop',
    model: () => { const L = [], g = group(); for (let i = 0; i < 11; i++) { const a = (i / 10 - 0.5) * 1.6, f = mesh(plane('xfF', 0.12, 0.6), K2.featherM ? K2.featherM(i % 2 ? 0xf8f8f4 : 0xf0f0ea, L) : std({ color: 0xffffff, side: T.DoubleSide }, L)); f.position.set(Math.sin(a) * 0.3, Math.cos(a) * 0.3 - 0.05, 0); f.rotation.z = -a; g.add(f); }
      g.add(mesh(cyl('xfH', 0.02, 0.025, 0.3, 6), M.wood({ c: 0x8a6a3a }), [0, -0.2, 0])); g.userData.mats = L; return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t * 2) * 0.3); },
    fire(c) {
      const z = zp(c), s = c.sc;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => { faceCam(g); g.scale.setScalar(s * 0.8); }); }
      decal(z.x, z.z, z.r, 5, { c: 0x80e0b0, life: 0.9, I: 0.6 });
      for (let i = 0; i < (lowQ() ? 8 : 18); i++) { const a = R() * TAU, d = z.r * (0.8 + R() * 0.3); pt({ x: z.x + Math.sin(a) * d, y: 0.3 + R() * 0.5, z: z.z + Math.cos(a) * d, cx: z.x, cz: z.z, swirl: 5, radial: -1.8, life: 0.8, c: i % 3 ? 0xc0ffe0 : 0x60c060, c1: 0x208060, shape: i % 3 ? 'smoke' : 'feather', size: i % 3 ? 0.12 : 0.08, size1: 0.04, I: 1.2, delay: R() * 0.3 }); }
      if (ok()) { const cc = halo(0x80ffc0, 0.7, 0.7); show(cc, 0.9, () => { cc.position.set(z.x, 0.4, z.z); }, { in: 0.2, out: 0.3 }); }
    },
    fx: { zoneLook: false }
  });

  /* 10 坤地石碑:陣法內每秒升起石刺 —— 一塊方頂黃土石碑(碑上刻 ☷、四邊長著乾裂的土紋);
     石刺是一根根黃褐色的土岩尖柱,從陣法地面破土而出,帶起土塊與塵 */
  D('kunStele', {
    z: '方頂、刻 ☷、四邊乾裂土紋的黃土石碑 → 一根根黃褐土岩尖柱從陣法地面破土而出 → 帶起土塊與塵',
    c: 0xb08a50, c1: 0xf0d090, arrive: 'rise',
    model: () => { const g = group(), sm = M.stone({ c: 0xa08050, e: 0xf0c070, rimK: 0.6, vein: 1.2 }); g.add(mesh(box('ksB', 0.36, 0.7, 0.12), sm)); g.add(mesh(box('ksTop', 0.42, 0.06, 0.16), sm, [0, 0.38, 0])); const t2 = flat(triT('kun', '#f0d090'), 0.24); t2.position.set(0, 0.08, 0.065); g.add(t2); return g; },
    idle: (g, t) => { g.rotation.y = Math.sin(t) * 0.6; },
    fire(c) {
      const z = zp(c), s = c.sc, n = lowQ() ? 2 : Math.min(6, 2 + (c.lv || 1));
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      if (!ok()) return; const pts = []; for (let i = 0; i < n; i++) { const a = R() * TAU, d = R() * z.r * 0.8; pts.push({ x: z.x + Math.sin(a) * d, z: z.z + Math.cos(a) * d, h: 0.8 + R() * 0.5, s: 1.1 }); }
      X.spikes(pts, { c: 0x9a7a48, e: 0xf0c070, h: 0.9, r: 0.17, sides: 5, life: 0.8, vein: 1, metal: 0.02 });
      pts.forEach(q => burst(q.x, 0.15, q.z, { n: 5, c: 0xc0a070, c1: 0x6a5030, shape: 'shard', speed: 2, life: 0.4, size: 0.06, grav: 5, el: 0.9 }));
    },
    fx: { spike: false }
  });

  /* 11 乾卦天樞:離、坎交替時強化下一招 —— 一根直立的白玉天樞柱(柱上三道完整的金色橫箍 ☰,頂上一顆北極星);
     發動時三道金箍一道一道亮起、從柱上浮出,在主角頭上疊成 ☰,北極星閃一下 */
  D('qianPivot', {
    z: '三道完整金箍 ☰、頂上一顆北極星的白玉天樞柱 → 金箍一道道亮起浮出 → 在主角頭上疊成 ☰、北極星閃一下',
    c: 0xf0f0e0, c1: 0xffd060, arrive: 'rise',
    model: () => { const g = group(); g.add(mesh(cyl('qpCol', 0.07, 0.08, 0.9, 12), M.jade({ c: 0xe8f0e8, e: 0xffffff, rimK: 0.8 }))); for (let i = 0; i < 3; i++) g.add(mesh(tor('qpBand', 0.09, 0.02, 6, 18), M.gold(), [0, -0.2 + i * 0.2, 0], [Math.PI / 2, 0, 0]));
      g.add(mesh(oct('qpStar', 0.07, 1.4), glow({ c: 0xfff0b0, e: 0xffffff, I: 1.8 }), [0, 0.55, 0])); return g; },
    idle: (g, t) => { g.rotation.y = t; },
    fire(c) {
      const s = c.sc;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      for (let i = 0; i < 3; i++) later(i * 0.1, () => { if (!ok()) return; const b = mesh(box('qpBar', 0.8, 0.08, 0.04), M.gold({ c: 0xf0c040, glow: 0.3 })); show(b, 0.9 - i * 0.1, (t) => { const h = heroAt(lerp(0.8, 2.2 + i * 0.18, ease.out(seg(t, 0, 0.25)))); b.position.copy(h); faceCam(b); b.scale.setScalar(s * 0.8); }, { in: 0.08, out: 0.25 }); });
      later(0.35, () => { const h = heroAt(2.9); burst(h.x, 2.9, h.z, { n: 6, c: 0xffffff, c1: 0xffe080, shape: 'star', speed: 1.4, life: 0.35, size: 0.1 }); light(h.x, h.z, 0xffe080, 1, 0.2); });
    }
  });

  /* 12 坤卦地脈石:陣法生成時,中心升起石柱定住敵人 —— 一塊帶著金色礦脈的黑石(礦脈排成 ☷ 六段);
     發動時陣法中心「轟」地頂出一根粗石柱,柱身礦脈發光,一圈土浪往外推,旁邊的怪被震住 */
  D('kunPillar', {
    z: '礦脈排成 ☷ 六段的黑石 → 陣法中心「轟」地頂出一根粗石柱、柱身礦脈發光 → 一圈土浪往外推',
    c: 0x3a3428, c1: 0xffd060, arrive: 'rise',
    model: () => { const g = group(); g.add(mesh(ico('kpS', 0.28, 1), solid({ c: 0x2a2620, e: 0xffc040, h: 0xffe0a0, metal: 0.2, rimK: 0.5, I: 1, vein: 1.6, vp: 6, ns: 3, glow: 0.2 }), null, null, [1, 0.8, 0.9])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; },
    fire(c) {
      const z = zp(c), s = c.sc;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      if (ok()) { const col = mesh(cyl('kpCol', 0.32, 0.42, 1.6, 8), solid({ c: 0x3a3428, e: 0xffc040, h: 0xffe0a0, metal: 0.15, rimK: 0.5, I: 1, vein: 1.5, vp: 5, ns: 3, glow: 0.25 })); show(col, 1.5, (t) => { col.position.set(z.x, lerp(-0.9, 0.8 * s / BIG, ease.back(seg(t, 0, 0.2))), z.z); col.scale.setScalar(s / BIG); }, { in: 0, out: 0.35 }); }
      X.shake && X.shake(0.08); ring(z.x, z.z, 2, { c: 0xc0a060, life: 0.5, w: 0.1 }); burst(z.x, 0.2, z.z, { n: lowQ() ? 6 : 14, c: 0xb09060, c1: 0x5a4830, shape: 'smoke', speed: 3, life: 0.6, size: 0.2, size1: 0.4, el: 0.1, drag: 2 }); burst(z.x, 0.5, z.z, { n: 8, c: 0xffe0a0, c1: 0x8a6a30, shape: 'shard', speed: 3, life: 0.45, size: 0.07, grav: 5 });
    },
    fx: { spike: false, shock: false }
  });

  /* 13 巽卦風符:站在易經陣法裡移速 +0.5 —— 一張黃紙朱砂符(畫著 ☴ 與風紋),符尾兩條紙穗;
     發動時符紙貼在主角背上一飄,主角腳邊拖出幾道青綠色的細長風線(像跑起來的風) */
  D('xunCharm', {
    z: '畫 ☴ 與風紋的黃紙朱砂符貼在主角背上一飄 → 腳邊拖出幾道青綠細長風線',
    c: 0xf0d870, c1: 0x60e0a0, arrive: 'drop',
    talT: () => cvs('xunTal', 64, 160, (g2, W, H) => { g2.fillStyle = '#f0d870'; g2.fillRect(0, 0, W, H); g2.strokeStyle = '#c02010'; g2.lineWidth = 4; g2.strokeRect(4, 4, W - 8, H - 8); g2.fillStyle = '#c02010'; [1, 1, 0].forEach((v, i) => { const y = 30 + i * 16; if (v) g2.fillRect(14, y, 36, 7); else { g2.fillRect(14, y, 14, 7); g2.fillRect(36, y, 14, 7); } }); g2.lineWidth = 3; g2.beginPath(); for (let y = 90; y < 150; y += 4) g2.lineTo(W / 2 + Math.sin(y * 0.3) * 12, y); g2.stroke(); }),
    model() { const g = group(), m = std({ map: this.talT(), side: T.DoubleSide, roughness: 1, emissive: 0x403010, emissiveIntensity: 0.3 }); const pl = new T.Mesh(new T.PlaneGeometry(0.22, 0.56, 1, 6), m); g.add(pl); g.userData.mats = [m]; g.userData.pl = pl; return g; },
    idle: (g, t) => { faceCam(g); const ps = g.userData.pl.geometry.attributes.position; for (let i = 0; i < ps.count; i++) ps.setZ(i, Math.sin(ps.getY(i) * 10 + t * 6) * 0.03); ps.needsUpdate = true; },
    fire(c) {
      const s = c.sc, a = face();
      if (ok()) { const g = this.model(c); show(g, 1, (t) => { followHero(g, 1.2, -0.3, 0); faceCam(g); g.rotateZ(Math.sin(t * 9) * 0.15); g.scale.setScalar(s * 0.85); SIG.xunCharm.idle(g, t); }, { out: 0.3 }); }
      for (let i = 0; i < (lowQ() ? 3 : 7); i++) later(i * 0.06, () => { const h = heroAt(0.15, -0.2, rnd(-0.35, 0.35)); pt({ x: h.x, y: 0.15 + R() * 0.3, z: h.z, vx: -Math.sin(a) * 3, vz: -Math.cos(a) * 3, life: 0.4, c: 0xb0ffe0, c1: 0x30a070, shape: 'spark', size: 0.1, stretch: 4, I: 1.4 }); });
      /* 巽為風:主角腳下兩道青綠風帶繞著身體往上旋 */
      [0, 1].forEach(i => { if (!ok()) return; const wb = mesh(tor('xcWind', 0.6, 0.025, 3, 30, Math.PI * 1.3), glow({ c: 0x80ffc0, e: 0xffffff, I: 1.3, flow: 6 })); show(wb, 0.8, (t) => { followHero(wb, 0.2 + t * 1.4 + i * 0.25, 0, 0); wb.rotation.set(-Math.PI / 2, 0, t * 9 + i * Math.PI); wb.scale.setScalar(c.sc / BIG * (1 - t * 0.4)); fadeEn(wb.material, 1 - seg(t, 0.5, 0.8)); }, { in: 0.05, out: 0 }); });
    }
  });

  /* 14 坎卦水鏡:水鞭打中後生成水鏡、擋子彈 —— 一面水做的圓鏡(鏡面是會晃的水、邊框是一圈浪花);
     環繞物就是這面水鏡:水面一直有漣漪,擋到子彈時水花一濺 */
  const waterT = () => cvs('waterMir', 128, 128, (g2, W, H) => { const r = g2.createRadialGradient(W / 2, H / 2, 6, W / 2, H / 2, 60); r.addColorStop(0, 'rgba(200,240,255,0.95)'); r.addColorStop(0.7, 'rgba(60,150,230,0.85)'); r.addColorStop(1, 'rgba(220,250,255,1)'); g2.fillStyle = r; g2.beginPath(); g2.arc(W / 2, H / 2, 60, 0, TAU); g2.fill(); g2.strokeStyle = 'rgba(255,255,255,0.7)'; g2.lineWidth = 2; for (let i = 1; i < 4; i++) { g2.beginPath(); g2.arc(W / 2, H / 2, i * 14, 0, TAU); g2.stroke(); } });
  D('kanMirror', {
    z: '鏡面是晃動的水、邊框一圈浪花的水鏡 → 環繞物就是這面水鏡、一直有漣漪 → 擋到子彈水花一濺',
    c: 0x60b0f0, c1: 0xe0f8ff, arrive: 'form',
    model: () => { const g = group(), f = flatN(waterT(), 0.6, 0.9); g.add(f); g.add(mesh(tor('kmFoam', 0.3, 0.03, 6, 28), glow({ c: 0xe0f8ff, e: 0xffffff, I: 1.2, flow: 3, ns: 8 }))); return g; },
    idle: (g, t) => { faceCam(g); g.children[0].scale.setScalar(0.6 + Math.sin(t * 4) * 0.02); },
    fire(c) { const p = tp(c), s = c.sc; burst(p.x, 0.9, p.z, { n: lowQ() ? 5 : 12, c: 0xe0f8ff, c1: 0x2080e0, shape: 'bubble', speed: 2.5, life: 0.5, size: 0.06, grav: 3 }); if (ok()) { const g = this.model(c); atPt(g, 0.6, p, 1.2, (t) => { faceCam(g); g.scale.setScalar(s * 0.8 * ease.back(seg(t, 0, 0.25))); }, { out: 0.2 }); } },
    orbit(it) { const g = SIG.kanMirror.model(); K2.onOrbit(it, g, { y: 1, upd: (t, o) => { faceCam(o); o.scale.setScalar(1.1); o.children[1].rotation.z = t * 2; } }); }
  });

  /* 15 離卦火種:火柱打中同一個敵人 3 次,爆出 3 枚火星 —— 一顆放在青銅小燈台上的火種(像一粒會發光的種子,外殼裂開露出火);
     發動時怪身上「噗噗噗」冒出三股小火泉,三枚火星往三個方向拋物線噴出、落地各一小朵火花 */
  D('liSpark', {
    z: '青銅小燈台上外殼裂開的發光火種 → 怪身上噗噗噗冒三股小火泉 → 三枚火星往三方向拋出、落地各一小朵火花',
    c: 0xff7020, c1: 0xffe0a0, arrive: 'rise',
    model: () => { const g = group(); g.add(mesh(lathe('lsStand', [[0, -0.3], [0.14, -0.28], [0.04, -0.2], [0.03, 0], [0.1, 0.05], [0.12, 0.08]], 16), M.gold({ c: 0x8a7040, rimK: 0.7 })));
      g.add(mesh(sph('lsSeed', 0.08, 12, 8), solid({ c: 0x4a2010, e: 0xff6020, h: 0xffd080, metal: 0.1, rimK: 0.5, I: 1, vein: 1.4, vp: 4, ns: 6, glow: 0.4 }), [0, 0.15, 0], null, [0.8, 1.2, 0.8])); if (K2.flameSpr) { const f = K2.flameSpr(0.3); f.position.y = 0.32; g.add(f); } return g; },
    idle: (g, t) => { g.rotation.y = t; },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      /* 怪腳下先燒出一個 ☲ 火紋(離卦:中間斷、上下連),三股火泉就從這個火紋冒出來 */
      decal(p.x, p.z, 0.9, 0, { c: 0xff5010, life: 1, I: 1 });
      if (ok()) { const st = flatGround(triT('li', '#ffb060'), 1.1 * s / BIG, 0xffffff, 0.95); atPt(st, 0.9, p, 0.07, (t) => { st.rotation.z = -face(); st.material.opacity = 0.95 * (1 - seg(t, 0.5, 0.9)); }, { in: 0.05, out: 0 }); }
      for (let i = 0; i < 3; i++) later(i * 0.08, () => { for (let k = 0; k < (lowQ() ? 3 : 6); k++) pt({ x: p.x, y, z: p.z, vy: rnd(2.5, 3.5), vx: rnd(-0.3, 0.3), vz: rnd(-0.3, 0.3), life: 0.3, c: 0xffe0a0, c1: 0xff3000, shape: 'ember', size: 0.12, size1: 0.03, I: 1.8 });
        if (!ok()) return; const a = face() + i / 3 * TAU, B = { x: p.x + Math.sin(a) * 1.3, y: 0.1, z: p.z + Math.cos(a) * 1.3 }, sp = group(mesh(sph('lsS', 0.07, 8, 6), glow({ c: 0xff8020, e: 0xffe0a0, I: 1.8, core: 0.8 })), halo(0xff6010, 0.4, 0.8));
        fly(sp, { x: p.x, y: y + 0.4, z: p.z }, B, 0.4, 0.8, () => pt({ x: sp.position.x, y: sp.position.y, z: sp.position.z, life: 0.3, c: 0xffc060, c1: 0xff2000, shape: 'ember', size: 0.06, I: 1.6 }), (b) => burst(b.x, 0.1, b.z, { n: 6, c: 0xffe0a0, c1: 0xff3000, shape: 'ember', speed: 1.5, life: 0.35, size: 0.05, el: 0.9 }), { face: false }); });
    },
    fx: { spike: false }
  });

  /* 16 兌卦澤音鈴:易經命中機率發出音波、打斷敵人 —— 一個銅製小手搖鈴(鈴身刻著澤水的波紋 ☱,柄上垂一條綠流蘇);
     發動時小鈴在怪的頭上一搖,怪腳下的地面像湖面一樣一圈圈盪開水紋,水紋上浮出一個個小音符 */
  D('duiBell', {
    z: '刻澤水波紋 ☱、柄垂綠流蘇的銅手搖鈴 → 在怪頭上一搖、腳下地面像湖面一圈圈盪開水紋 → 水紋上浮出小音符',
    c: 0x90b080, c1: 0xd0f0ff, arrive: 'drop',
    model: () => { const g = group(), bm = M.gold({ c: 0xa08850, rimK: 0.7 }); g.add(mesh(lathe('dbBell', [[0.02, 0.15], [0.08, 0.12], [0.1, 0], [0.14, -0.12], [0.15, -0.14]], 18), solid({ c: 0xa08850, e: 0xe0d090, h: 0xffffff, metal: 0.6, rimK: 0.7, I: 1, glow: 0.05, side: T.DoubleSide })));
      g.add(mesh(cyl('dbH', 0.02, 0.025, 0.25, 8), M.wood({ c: 0x5a3a20 }), [0, 0.28, 0])); g.add(mesh(sph('dbClap', 0.03, 8, 6), bm, [0, -0.1, 0])); for (let i = 0; i < 4; i++) g.add(mesh(cyl('dbTas', 0.006, 0.003, 0.2, 4), std({ color: 0x40a060 }), [(i - 1.5) * 0.012, 0.32, 0.03], [0.6, 0, 0])); return g; },
    idle: (g, t) => { g.rotation.set(Math.sin(t * 6) * 0.3, t * 0.6, 0); },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) + 0.9 : 1.8;
      if (ok()) { const g = this.model(c); atPt(g, 0.6, p, y, (t) => { g.scale.setScalar(s * 0.7); g.rotation.z = Math.sin(t * 30) * 0.5 * (1 - seg(t, 0.3, 0.6)); }, { out: 0.15 }); }
      decal(p.x, p.z, 1.3, 3, { c: 0x80c0e0, life: 0.9 }); [0, 0.12, 0.24].forEach((d, i) => later(d, () => ring(p.x, p.z, 0.6 + i * 0.4, { c: 0xc0e8ff, life: 0.45, w: 0.03, y: 0.06 })));
      if (!lowQ()) for (let i = 0; i < 4; i++) later(0.1 + i * 0.07, () => { const a = R() * TAU; sig(['♪', '♩'][i % 2], p.x + Math.sin(a) * 0.9, 0.3, p.z + Math.cos(a) * 0.9, { c: 0xc0f0e0, e: 0xffffff, s: 0.3, life: 0.6, rise: 0.4, I: 1.2 }); });
    },
    fx: { shock: false }
  });

  /* 17 先天八卦羅盤:施放組合技時在場邊生成卦位 —— 一面木製羅盤(一圈圈刻字、正中一根磁針);
     發動時羅盤在主角腳下展開轉一圈,磁針轉定,場邊亮起 2~4 塊發光的卦位石板(各刻一個卦) */
  const luopanT = () => cvs('luopan', 256, 256, (g2, W, H) => { const c0 = W / 2; g2.fillStyle = '#8a6030'; g2.beginPath(); g2.arc(c0, c0, 124, 0, TAU); g2.fill(); g2.strokeStyle = '#f0d090'; g2.lineWidth = 2; for (let r = 30; r <= 120; r += 18) { g2.beginPath(); g2.arc(c0, c0, r, 0, TAU); g2.stroke(); }
    g2.fillStyle = '#ffe8b0'; g2.font = 'bold 15px serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; '乾兌離震巽坎艮坤'.split('').forEach((ch, i) => { const a = i / 8 * TAU - Math.PI / 2; g2.fillText(ch, c0 + Math.cos(a) * 75, c0 + Math.sin(a) * 75); }); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; g2.beginPath(); g2.moveTo(c0 + Math.cos(a) * 102, c0 + Math.sin(a) * 102); g2.lineTo(c0 + Math.cos(a) * 118, c0 + Math.sin(a) * 118); g2.stroke(); } });
  D('baguaCompass', {
    z: '一圈圈刻字、正中一根磁針的木製羅盤 → 在主角腳下展開轉一圈、磁針轉定 → 場邊亮起 2~4 塊刻著卦的發光石板',
    c: 0x8a6030, c1: 0xffe0a0, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(cyl('bcPlate', 0.32, 0.32, 0.04, 28), M.wood({ c: 0x8a6030 }), [0, 0, 0], [Math.PI / 2, 0, 0])); const f = flatN(luopanT(), 0.64); f.position.z = 0.022; g.add(f); g.add(mesh(box('bcNeedle', 0.02, 0.36, 0.01), new T.MeshBasicMaterial({ color: 0xd02020 }), [0, 0, 0.03])); return g; },
    idle: (g, t) => { faceCam(g); g.children[2].rotation.z = Math.sin(t * 3) * 0.5; },
    fire(c) {
      const s = c.sc, h0 = heroAt(0), n = lowQ() ? 2 : 2 + ((R() * 3) | 0);
      if (ok()) { const lp = flatGround(luopanT(), 2.2 * s / BIG, 0xd8b070, 0.45); show(lp, 1, (t) => { lp.position.set(h0.x, 0.06, h0.z); lp.rotation.z = ease.out(seg(t, 0, 0.6)) * TAU; lp.material.opacity = 0.45 * (1 - seg(t, 0.7, 1)); }, { in: 0.15, out: 0 }); }
      const ks = Object.keys(TRI); for (let i = 0; i < n; i++) later(0.3 + i * 0.1, () => { if (!ok()) return; const a = face() + (i / n) * TAU + 0.4, q = at(h0.x, h0.z, a, 3.2), tb = flatGround(triT(ks[(i * 3) % 8], '#ffe0a0'), 0.8, 0xffffff, 0.9); show(tb, 1.4, (t) => { tb.position.set(q.x, 0.07, q.z); tb.material.opacity = 0.9 * (0.7 + Math.sin(t * 6) * 0.3); }, { in: 0.15, out: 0.4 }); ring(q.x, q.z, 0.55, { c: 0xffe0a0, life: 0.5, w: 0.04 }); });
    }
  });

  /* 18 河圖洛書卷:同一個陣法每累積 100 傷害,中心追加真實傷害脈衝 —— 一卷竹簡(展開的那一段畫著洛書黑白點陣);
     發動時陣法中心浮出洛書的九宮點陣(白點、黑點按數排好),點陣一收縮,一圈白金色的真實傷害脈衝往外擴 */
  const luoshuT = () => cvs('luoshu', 192, 192, (g2, W, H) => { g2.clearRect(0, 0, W, H); const N = [[4, 9, 2], [3, 5, 7], [8, 1, 6]]; for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) { const n = N[r][q], cx = 32 + q * 64, cy = 32 + r * 64, odd = n % 2; g2.fillStyle = odd ? '#ffffff' : '#20202a'; g2.strokeStyle = '#ffe8b0'; g2.lineWidth = 2;
      for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = n > 1 ? 16 : 0; g2.beginPath(); g2.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 5, 0, TAU); g2.fill(); g2.stroke(); } } });
  D('hetuScroll', {
    z: '展開一段畫著洛書黑白點陣的竹簡 → 陣法中心浮出九宮點陣(白點黑點按數排好)→ 點陣一收、一圈白金真實傷害脈衝往外擴',
    c: 0xd8c890, c1: 0xffffff, arrive: 'drop',
    model: () => { const g = group(), bm = M.wood({ c: 0xc8a860 }); for (let i = 0; i < 7; i++) g.add(mesh(box('htSlip', 0.07, 0.55, 0.015), bm, [(i - 3) * 0.075, 0, 0])); const f = flatN(luoshuT(), 0.42); f.position.z = 0.01; g.add(f); g.add(mesh(cyl('htRoll', 0.05, 0.05, 0.56, 10), bm, [0.28, 0, 0])); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t) * 0.15); },
    fire(c) {
      const z = zp(c), s = c.sc;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => { faceCam(g); g.scale.setScalar(s * 0.8); }); }
      if (ok()) { const ls = flatGround(luoshuT(), 1.6 * s / BIG, 0xffffff, 0.95); ls.material.blending = T.NormalBlending; show(ls, 0.6, (t) => { ls.position.set(z.x, 0.3 + t * 0.3, z.z); ls.scale.setScalar(1.6 * c.sc / BIG * (1 - seg(t, 0.3, 0.45) * 0.7)); ls.material.opacity = 0.95 * (1 - seg(t, 0.4, 0.6)); }, { in: 0.1, out: 0 }); }
      later(0.42, () => { ring(z.x, z.z, z.r * 1.05, { c: 0xfff6e0, life: 0.45, w: 0.1, I: 1.3 }); ring(z.x, z.z, z.r * 0.6, { c: 0xffe8b0, life: 0.35, w: 0.06 }); burst(z.x, 0.4, z.z, { n: lowQ() ? 6 : 12, c: 0xffffff, c1: 0xffe0a0, shape: 'dot', speed: 3.5, life: 0.4, size: 0.07, el: 0.1 }); light(z.x, z.z, 0xfff0d0, 1.2, 0.2); });
    }
  });

  /* 19 伏羲結繩:易經控場時,剩餘時間的一部分傳給另一個敵人 —— 一條打了好幾個結的麻繩(結繩記事,結與結間距不同);
     發動時一條麻繩從被控住的怪甩到最近另一隻怪,繩上的結一顆顆順著繩子滑過去,到了那邊一圈收緊 */
  D('fuxiKnot', {
    z: '打了好幾個結、結距不同的記事麻繩 → 從被控住的怪甩到最近另一隻 → 繩上的結一顆顆滑過去、到那邊一圈收緊',
    c: 0xc0a070, c1: 0xffe0a0, arrive: 'drop',
    model: () => { const g = group(), m = std({ color: 0xb89060, roughness: 1 }); g.add(mesh(cyl('fkR', 0.018, 0.018, 0.9, 6), m)); [0.3, 0.12, -0.02, -0.25].forEach(y => g.add(mesh(sph('fkK', 0.045, 8, 6), m, [0, y, 0]))); g.userData.mats = [m]; return g; },
    idle: (g, t) => { g.rotation.set(Math.sin(t) * 0.3, t, 0); },
    fire(c) {
      const a = c.e && alive(c.e) ? c.e : nearest(P().x, P().z, 9), b = a ? (G.enemies || []).filter(e => e !== a && alive(e)).sort((x, y) => Math.hypot(x.x - a.x, x.z - a.z) - Math.hypot(y.x - a.x, y.z - a.z))[0] : null;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(c.sc * 0.8)); }
      if (!a || !b || !ok(2)) return; const rope = mesh(cyl('fkRope', 0.02, 0.02, 1, 5), std({ color: 0xb89060, roughness: 1 }));
      show(rope, 0.8, (t) => { const q = ease.out(seg(t, 0, 0.2)), A = v3(a.x, eh(a), a.z), B = v3(b.x, eh(b), b.z), M2 = A.clone().lerp(B, q * 0.5); rope.position.copy(M2); rope.scale.set(1, A.distanceTo(B) * q + 0.01, 1); rope.lookAt(B); rope.rotateX(Math.PI / 2); }, { in: 0, out: 0.2 });
      for (let i = 0; i < (lowQ() ? 2 : 4); i++) later(0.2 + i * 0.08, () => { const k = mesh(sph('fkKnot', 0.07, 8, 6), std({ color: 0xc8a070, emissive: 0x806030, emissiveIntensity: 0.5 })); fly(k, { x: a.x, y: eh(a), z: a.z }, () => ({ x: b.x, y: eh(b), z: b.z }), 0.3, 0, null, null, { face: false }); });
      later(0.55, () => { if (ok()) { const lp = mesh(tor('fkLoop', 0.6, 0.03, 5, 20), std({ color: 0xc8a070, emissive: 0x806030, emissiveIntensity: 0.6 })); show(lp, 0.5, (t) => { lp.position.set(b.x, eh(b), b.z); lp.rotation.x = Math.PI / 2; lp.scale.setScalar(lerp(1.2, 0.5, ease.out(seg(t, 0, 0.25)))); }, { in: 0, out: 0.2 }); } });
    },
    fx: { zap: false }
  });

  /* 20 兩儀護心鏡:受到元素傷害後,下一次易經技能給護盾 —— 一面戴在胸口的圓形青銅護心鏡(背面陰陽紋、正面打磨到發亮、四角繫皮繩);
     發動時護心鏡出現在主角胸口,鏡面反射一道光掃過,一層薄薄的銅色護盾光殼包住主角 */
  D('heartMirror', {
    z: '背刻陰陽、正面磨亮、四角繫皮繩的圓形青銅護心鏡 → 出現在主角胸口、鏡面反射一道光掃過 → 一層銅色護盾光殼包住主角',
    c: 0xc09050, c1: 0xffe0b0, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(sph('hmM', 0.3, 24, 10, 0, TAU, 0, 0.6), solid({ c: 0xb08848, e: 0xffd090, h: 0xffffff, metal: 0.85, rimK: 0.8, I: 1.05, glow: 0.05, side: T.DoubleSide }), [0, 0, 0], [Math.PI / 2, 0, 0]));
      g.add(mesh(tor('hmRim', 0.17, 0.02, 6, 24), M.gold({ c: 0x8a6838 }), [0, 0, 0.02])); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, y]) => g.add(mesh(cyl('hmCord', 0.008, 0.008, 0.2, 4), std({ color: 0x5a3a20 }), [x * 0.18, y * 0.18, -0.02], [0, 0, x * y * 0.8]))); return g; },
    idle: (g, t) => { faceCam(g); g.rotateY(Math.sin(t * 1.5) * 0.4); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 1, (t) => { followHero(g, 1, 0.35, 0); faceCam(g); g.scale.setScalar(s * 0.7); }, { out: 0.3 }); }
      later(0.15, () => { if (ok()) { const sh = mesh(sph('hmShell', 0.85, 20, 14), glow({ c: 0xd8a050, e: 0xfff0c0, I: 0.7, rim: 2.6, core: 0, flow: 2 })); show(sh, 0.8, () => { followHero(sh, 0.9, 0, 0); sh.scale.setScalar(c.sc / BIG); }, { in: 0.12, out: 0.35 }); }
        const h = heroAt(1, 0.35); if (!lowQ() && ok()) { const sw = mesh(box('hmGlint', 0.04, 0.7, 0.01), add(new T.MeshBasicMaterial({ color: 0xffffff, opacity: 0.8 }))); show(sw, 0.3, (t) => { sw.position.set(h.x + lerp(-0.25, 0.25, t / 0.3), 1, h.z); faceCam(sw); sw.rotateZ(0.6); }, { in: 0, out: 0.08 }); } });
    },
    fx: { puff: false }
  });

  /* 21 八卦鎖妖鏈:敵人同時站在兩個易經陣法裡,被鎖並受傷 —— 一條粗鐵鏈,每一節都刻著一個卦;
     發動時怪腳下浮出一個八角形的八卦封印,四條刻卦的鐵鏈從四個方向的地裡竄出、交叉纏住那隻怪 */
  const baguaT = () => cvs('baguaOct', 192, 192, (g2, W, H) => { g2.clearRect(0, 0, W, H); const c0 = W / 2; g2.strokeStyle = '#ffd060'; g2.lineWidth = 4; g2.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * TAU + Math.PI / 8; g2.lineTo(c0 + Math.cos(a) * 88, c0 + Math.sin(a) * 88); } g2.stroke();
    const ks = Object.keys(TRI); ks.forEach((k, i) => { g2.save(); g2.translate(c0, c0); g2.rotate(i / 8 * TAU); g2.fillStyle = '#ffe8a0'; TRI[k].forEach((v, j) => { const y = -70 + j * 9; if (v) g2.fillRect(-18, y, 36, 5); else { g2.fillRect(-18, y, 15, 5); g2.fillRect(3, y, 15, 5); } }); g2.restore(); }); });
  D('baguaChain', {
    z: '每節刻一個卦的粗鐵鏈 → 怪腳下浮出八角八卦封印 → 四條刻卦鐵鏈從四方地裡竄出、交叉纏住那隻怪',
    c: 0x4a4a50, c1: 0xffd060, arrive: 'drop',
    model: () => { const g = group(), im = M.dark({ c: 0x404048, e: 0xffd060, rimK: 0.7, metal: 0.8 }); for (let i = 0; i < 7; i++) g.add(mesh(tor('bkL', 0.08, 0.024, 6, 12), im, [0, -0.4 + i * 0.13, 0], [0, i % 2 ? Math.PI / 2 : 0, 0], [1, 1.4, 1])); return g; },
    idle: (g, t) => { g.rotation.set(0, t, Math.sin(t) * 0.3); },
    fire(c) {
      const p = tp(c), s = c.sc;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      if (ok()) { const oc = flatGround(baguaT(), 2 * s / BIG, 0xffffff, 0.85); atPt(oc, 1.1, p, 0.06, (t) => { oc.rotation.z = t * 1.5; oc.material.opacity = 0.85 * (1 - seg(t, 0.7, 1.1)); }, { in: 0.12, out: 0 }); }
      if (X.chain) for (let i = 0; i < (lowQ() ? 2 : 4); i++) later(0.1 + i * 0.04, () => { if (!ok()) return; const a = i / 4 * TAU + 0.4; X.chain(() => { const e = p.e && alive(p.e) ? p.e : p; return v3((e.x || p.x) + Math.sin(a) * 1.4, 0, (e.z || p.z) + Math.cos(a) * 1.4); }, () => { const e = p.e && alive(p.e) ? p.e : p; return v3(e.x, p.e ? eh(p.e) : 0.9, e.z); }, { c: 0x3a3a40, e: 0xffd060, n: lowQ() ? 6 : 9, life: 1, sag: -0.1, lr: 0.09 }); });
    },
    fx: { shock: false }
  });

  /* 22 陰爻藏鋒:卦象爆炸時陰爻多,冰凍多 1 秒 —— 一把斷成兩截的黑鋼細刃(兩截並排就是一條陰爻「- -」,斷口結霜);
     發動時兩截斷刃從怪的左右兩邊合上、在怪身上咬合,冰霜從斷口往外爬,怪身上一層冰殼 */
  D('yinBlade', {
    z: '斷成兩截的黑鋼細刃(並排就是陰爻 - -、斷口結霜)→ 從怪左右兩邊合上咬合 → 冰霜從斷口往外爬、怪身上一層冰殼',
    c: 0x203040, c1: 0xa0e0ff, arrive: 'form',
    half: () => mesh(ext('ybH', () => shape([[0, -0.04], [0.42, -0.03], [0.46, 0], [0.42, 0.03], [0, 0.04], [0.02, 0]]), 0.02, 0.006), solid({ c: 0x1a2430, e: 0x80d0ff, h: 0xe0f8ff, metal: 0.9, rimK: 0.9, I: 1, glow: 0.1 })),
    model() { const g = group(), a = this.half(), b = this.half(); a.position.x = -0.5; b.rotation.z = Math.PI; b.position.x = 0.5; g.add(a, b); return g; },
    idle: (g, t) => { faceCam(g); g.children[0].position.x = -0.5 - Math.sin(t * 2) * 0.05; g.children[1].position.x = 0.5 + Math.sin(t * 2) * 0.05; },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      [-1, 1].forEach((sd) => { if (!ok()) return; const h = this.half(); if (sd > 0) h.rotation.z = Math.PI; const g = group(h); atPt(g, 0.65, p, y, (t) => { const q = ease.inQ(seg(t, 0, 0.2)); faceCam(g); h.position.x = sd * lerp(1.3, 0.05, q); g.scale.setScalar(s * 0.75); }, { out: 0.25 }); });
      later(0.2, () => { if (ok() && p.e) K.shell(p.e, { c: 0xc0e8ff, life: 1 }); burst(p.x, y, p.z, { n: lowQ() ? 5 : 10, c: 0xffffff, c1: 0x80c8ff, shape: 'shard', speed: 2, life: 0.5, size: 0.06, grav: 2 }); decal(p.x, p.z, 0.9, 1, { c: 0xd0f0ff, life: 1.2 }); });
    }
  });

  /* 23 陽爻燃魂:卦象爆炸時陽爻多,傷害 +50% 再疊燃燒 —— 一根完整燃燒的金紅火條(陽爻「—」),火條中間一顆跳動的魂火;
     發動時三根燃燒的火條從上方疊著砸在怪身上(三道陽爻),一層層火圈纏上去(疊燃燒) */
  D('yangSoul', {
    z: '中間一顆跳動魂火的完整金紅燃燒火條(陽爻 —)→ 三根火條從上方疊著砸在怪身上 → 一層層火圈纏上去(疊燃燒)',
    c: 0xff6020, c1: 0xffe080, arrive: 'form',
    bar: () => group(mesh(box('ysBar', 0.7, 0.09, 0.09), glow({ c: 0xff5010, e: 0xffd080, I: 1.5, core: 0.4, flow: 6, ns: 6 })), halo(0xff8030, 0.5, 0.6)),
    model() { const g = this.bar(); if (K2.flameSpr) { const f = K2.flameSpr(0.35); f.position.y = 0.15; g.add(f); } return g; },
    idle: (g, t) => { faceCam(g); g.position.y = Math.sin(t * 4) * 0.04; },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      for (let i = 0; i < 3; i++) later(i * 0.09, () => { if (!ok()) return; const b = this.bar(); atPt(b, 0.45, p, 0, (t) => { b.position.y = lerp(3, y + (i - 1) * 0.22, ease.inQ(seg(t, 0, 0.14))); faceCam(b); b.scale.setScalar(s * 0.7); }, { in: 0, out: 0.2 }); later(0.14, () => burst(p.x, y, p.z, { n: lowQ() ? 3 : 6, c: 0xffe0a0, c1: 0xff3000, shape: 'ember', speed: 2.5, life: 0.35, size: 0.06 })); });
      for (let i = 0; i < 3; i++) later(0.35 + i * 0.1, () => { if (!ok()) return; const rg = mesh(tor('ysRing', 0.5, 0.035, 4, 24), glow({ c: 0xff6010, e: 0xffd080, I: 1.5, flow: 6 })); atPt(rg, 0.5, p, y - 0.3 + i * 0.25, (t) => { rg.rotation.set(Math.PI / 2 + Math.sin(t * 8) * 0.2, 0, t * 5); rg.scale.setScalar(s * 0.7 * (1 - t * 0.6)); fadeEn(rg.material, 1 - seg(t, 0.3, 0.5)); }, { in: 0.05, out: 0 }); });
    }
  });

  /* 24 太極回流盤:卦象爆炸 1 秒後,同一隻怪再震一次 —— 一個淺淺的銅盤,盤裡的水一直順時針轉成漩渦;
     發動時盤子的水「倒流」:先在怪腳下逆時針轉進去、收成一點,再猛地順時針甩出一圈(再震一次) */
  D('taijiFlow', {
    z: '盤裡的水一直順轉成漩渦的淺銅盤 → 水先在怪腳下逆轉收成一點 → 再猛地順轉甩出一圈(再震一次)',
    c: 0x60a0d0, c1: 0xffffff, arrive: 'form',
    swirlT: () => cvs('swirl', 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.strokeStyle = 'rgba(160,210,255,0.9)'; g2.lineWidth = 4; for (let k = 0; k < 3; k++) { g2.beginPath(); for (let i = 0; i < 80; i++) { const a = i / 80 * TAU * 1.5 + k * TAU / 3, r = 6 + i * 0.7; g2.lineTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); } g2.stroke(); } }),
    model() { const g = group(); g.add(mesh(lathe('tfDish', [[0, -0.04], [0.28, -0.02], [0.32, 0.05], [0.3, 0.06]], 24), M.gold({ c: 0x9a7848, rimK: 0.7 }))); const w = flatGround(this.swirlT(), 0.56, 0x80c0ff, 0.9); w.position.y = 0.03; g.add(w); g.userData.w = w; return g; },
    idle: (g, t) => { g.rotation.x = 0.5; g.userData.w.rotation.z = -t * 3; },
    fire(c) {
      const p = tp(c), s = c.sc;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.3, () => g.scale.setScalar(s * 0.9)); }
      if (!ok()) return; const w = flatGround(this.swirlT(), 2 * s / BIG, 0x80c0ff, 0.9);
      atPt(w, 0.9, p, 0.07, (t) => { const inn = seg(t, 0, 0.45), out = seg(t, 0.5, 0.9); w.rotation.z = t < 0.5 ? inn * 6 : 3 - out * 9; w.scale.setScalar(2 * c.sc / BIG * (t < 0.5 ? 1 - inn * 0.85 : 0.15 + ease.out(out) * 1.2)); w.material.opacity = 0.9 * (1 - seg(t, 0.75, 0.9)); }, { in: 0.05, out: 0 });
      later(0.5, () => { ring(p.x, p.z, 1.8, { c: 0xa0d0ff, life: 0.4, w: 0.08 }); burst(p.x, 0.5, p.z, { n: lowQ() ? 6 : 12, c: 0xe0f4ff, c1: 0x3080d0, shape: 'bubble', speed: 3, life: 0.4, size: 0.06, el: 0.2, swirl: 3 }); });
    }
  });

  /* 25 兩儀太極印:離與坎交替命中後產生太極震波並擊退 —— 一方朱紅石印(印面是一個陰刻的太極);
     發動時石印在怪身上方「蓋」下,地上留下一個紅白相間的太極印,印文一圈一圈往外推成雙色螺旋震波 */
  D('taijiSeal', {
    z: '印面陰刻太極的朱紅方石印從怪上方蓋下 → 地上留紅白相間的太極印 → 印文一圈圈往外推成雙色螺旋震波',
    c: 0xc02818, c1: 0xffffff, arrive: 'drop',
    model: () => { const g = group(), m = solid({ c: 0xb02818, e: 0xff7050, h: 0xffd0c0, metal: 0.05, rimK: 0.5, I: 0.95, vein: 0.5, vp: 4, ns: 4, glow: 0.05 }); g.add(mesh(box('tsSeal', 0.36, 0.3, 0.36), m)); g.add(mesh(sph('tsKnob', 0.1, 12, 8), m, [0, 0.22, 0])); const f = flatGround(taijiT('#ffffff', '#c02818'), 0.32, 0xffffff, 0.9); f.position.y = -0.16; g.add(f); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; },
    fire(c) {
      const p = tp(c), s = c.sc;
      if (ok()) { const g = this.model(c); atPt(g, 0.5, p, 0, (t) => { g.position.y = lerp(3, 0.2, ease.inQ(seg(t, 0, 0.16))); g.scale.setScalar(s * 0.9); }, { out: 0.15 }); }
      later(0.16, () => { X.shake && X.shake(0.06); if (ok()) { const st = flatGround(taijiT('#ffffff', '#e03020'), 1.4 * s / BIG, 0xffffff, 0.9); atPt(st, 1, p, 0.06, (t) => { st.rotation.z = -t * 2; st.material.opacity = 0.9 * (1 - seg(t, 0.6, 1)); }, { in: 0.03, out: 0 }); }
        [0, 1].forEach(i => { if (!ok()) return; const sp = mesh(tor('tsSpiral', 1, 0.04, 4, 40, Math.PI), glow({ c: i ? 0xff4030 : 0xffffff, e: 0xffffff, I: 1.4, flow: 4 })); atPt(sp, 0.5, p, 0.2, (t) => { sp.rotation.set(-Math.PI / 2, 0, t * 6 + i * Math.PI); sp.scale.setScalar(lerp(0.4, 2.2, ease.out(t / 0.5)) * c.sc / BIG); fadeEn(sp.material, 1 - seg(t, 0.25, 0.5)); }, { in: 0, out: 0 }); }); });
    },
    fx: { hit: false }
  });

  /* 26 文王筶杯:施放組合技時追加爻象彈(陽多 → 火柱,陰多 → 水刃)—— 一隻三足青銅爵(長流口、兩根柱、杯身饕餮紋);
     發動時爵從主角身邊一傾,流口倒出一道道爻象:子彈是一根根飛出去的爻條(一長是陽、兩短是陰) */
  D('wenCup', {
    z: '長流口、兩根柱、饕餮紋的三足青銅爵一傾 → 流口倒出一道道爻象 → 子彈是飛出去的爻條(一長是陽、兩短是陰)',
    c: 0x5a7a60, c1: 0xffd080, arrive: 'drop',
    model: () => { const g = group(), bm = solid({ c: 0x4a6a50, e: 0xa0e0b0, h: 0xd0ffe0, metal: 0.6, rimK: 0.6, I: 0.95, vein: 0.9, vp: 8, ns: 6, glow: 0.05, side: T.DoubleSide });
      g.add(mesh(lathe('wcBody', [[0, -0.12], [0.12, -0.1], [0.14, 0.05], [0.12, 0.18], [0.13, 0.2]], 18), bm)); g.add(mesh(cone('wcSpout', 0.05, 0.28, 8, true), bm, [0.2, 0.17, 0], [0, 0, -1.3]));
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; g.add(mesh(cone('wcLeg', 0.025, 0.22, 4), bm, [Math.sin(a) * 0.09, -0.22, Math.cos(a) * 0.09], [Math.PI, 0, 0])); } [-1, 1].forEach(sd => g.add(mesh(cyl('wcPost', 0.012, 0.012, 0.12, 5), bm, [-0.05, 0.27, sd * 0.06]))); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.9; },
    fire(c) { const s = c.sc; if (ok()) { const g = this.model(c); show(g, 0.8, (t) => { followHero(g, 1.5, 0.3, 0.45); g.rotation.set(0, face() - Math.PI / 2, -Math.sin(seg(t, 0, 0.4) * Math.PI) * 0.9); g.scale.setScalar(s * 0.85); }, { out: 0.25 }); } },
    fx: { bullet(b) { if (!ok()) return; const yang = (b.elem === 'fire') || (b.color && (b.color >> 16) > 0x90), col = yang ? 0xff6020 : 0x40a0ff, g = yang ? group(mesh(box('wcYang', 0.5, 0.08, 0.08), glow({ c: col, e: 0xffffff, I: 1.6 }))) : group(mesh(box('wcYin', 0.2, 0.08, 0.08), glow({ c: col, e: 0xffffff, I: 1.6 }), [-0.15, 0, 0]), mesh(box('wcYin', 0.2, 0.08, 0.08), glow({ c: col, e: 0xffffff, I: 1.6 }), [0.15, 0, 0]));
        K2.onBullet(b, g, { upd: (t) => { if (R() < 0.4) pt({ x: b.x, y: 0.9, z: b.z, life: 0.3, c: yang ? 0xffd080 : 0xd0f0ff, c1: col, shape: yang ? 'ember' : 'bubble', size: 0.06, I: 1.5 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 6, c: 0xffffff, c1: b.color || 0xffd080, shape: 'spark', speed: 2, life: 0.25, size: 0.05 }); } }
  });

  /* 27 伏羲先天八卦鏡:每隔幾秒生成八卦鏡陣,消除周圍敵方子彈 —— 一面八角形的八卦鏡(邊上八個卦、中間凸面銅鏡);
     發動時主角四周升起八面小八角鏡圍成一圈,每面鏡子一閃,把附近的子彈「照」成碎光 */
  D('fuxiMirror', {
    z: '邊上八卦、中間凸面銅鏡的八角八卦鏡 → 主角四周升起八面小八角鏡圍成一圈 → 每面一閃,把附近子彈照成碎光',
    c: 0xd8b050, c1: 0xffffff, arrive: 'form',
    octM: (s) => { const g = group(); g.add(mesh(cyl('fmOct', 0.3, 0.3, 0.04, 8), M.wood({ c: 0xa03020 }), [0, 0, 0], [Math.PI / 2, Math.PI / 8, 0])); g.add(mesh(sph('fmConvex', 0.14, 16, 8, 0, TAU, 0, 0.7), solid({ c: 0xd0b070, e: 0xffffff, h: 0xffffff, metal: 0.9, rimK: 0.8, I: 1.1, glow: 0.1 }), [0, 0, 0.02], [Math.PI / 2, 0, 0])); const f = flatN(baguaT(), 0.62); f.position.z = 0.025; g.add(f); g.scale.setScalar(s || 1); return g; },
    model() { return this.octM(1); },
    idle: (g, t) => { faceCam(g); g.rotateZ(t * 0.5); },
    fire(c) {
      const s = c.sc, n = lowQ() ? 4 : 8;
      for (let i = 0; i < n; i++) { if (!ok()) continue; const m = this.octM(0.55), a = i / n * TAU; show(m, 0.9, (t) => { const h = heroAt(0), d = 1.4 * c.sc / BIG; m.position.set(h.x + Math.sin(a + t) * d, lerp(-0.2, 0.9, ease.back(seg(t, 0, 0.2))), h.z + Math.cos(a + t) * d); m.rotation.set(0, a + t + Math.PI, 0); m.scale.setScalar(0.55 * c.sc / BIG); }, { in: 0, out: 0.3 });
        later(0.3 + i * 0.03, () => { const h = heroAt(0), d = 1.4 * c.sc / BIG; burst(h.x + Math.sin(a + 0.3) * d, 0.9, h.z + Math.cos(a + 0.3) * d, { n: 4, c: 0xffffff, c1: 0xffe0a0, shape: 'star', speed: 1.5, life: 0.3, size: 0.07 }); }); }
    },
    fx: { shock: false }
  });

  /* 28 乾天玉符:離的火柱向前延伸 —— 一塊長方白玉符牌(陽刻 ☰,上面穿紅繩);
     發動時火柱前方一條白玉色的光道往前鋪開,上面一個接一個亮起 ☰ 的光印,光道走到哪火就燒到哪 */
  D('qianJade', {
    z: '陽刻 ☰、穿紅繩的長方白玉符牌 → 火柱前方一條白玉光道往前鋪開 → 光道上一個接一個亮起 ☰ 光印',
    c: 0xf0f8f0, c1: 0xffd060, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(box('qjP', 0.3, 0.46, 0.05), M.jade({ c: 0xeaf4ee, e: 0xffffff, rimK: 0.7 }))); const f = flat(triT('qian', '#d0a030'), 0.26); f.position.z = 0.03; g.add(f); g.add(mesh(tor('qjCord', 0.06, 0.008, 4, 10), std({ color: 0xc02020 }), [0, 0.28, 0])); return g; },
    idle: (g, t) => { faceCam(g); g.rotateY(Math.sin(t * 1.4) * 0.5); },
    fire(c) {
      const p = tp(c), s = c.sc, a = face(), n = lowQ() ? 2 : 4;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => { faceCam(g); g.scale.setScalar(s * 0.8); }); }
      if (ok()) { const rd = flatGround(cvs('qjRoad', 32, 256, (g2, W, H) => { const gr = g2.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(240,255,240,0)'); gr.addColorStop(0.2, 'rgba(240,255,240,0.8)'); gr.addColorStop(1, 'rgba(240,255,240,0.1)'); g2.fillStyle = gr; g2.fillRect(0, 0, W, H); }), 1, 0xe8fff0, 0.8);
        show(rd, 0.8, (t) => { const L = 4 * ease.out(seg(t, 0, 0.4)), q = at(p.x, p.z, a, L / 2); rd.position.set(q.x, 0.06, q.z); rd.rotation.set(-Math.PI / 2, 0, a); rd.scale.set(0.7, L + 0.01, 1); rd.material.opacity = 0.8 * (1 - seg(t, 0.5, 0.8)); }, { in: 0, out: 0 }); }
      for (let i = 0; i < n; i++) later(0.1 + i * 0.09, () => { const q = at(p.x, p.z, a, 0.8 + i * 1); if (ok()) { const st = flatGround(triT('qian', '#fff0c0'), 0.6, 0xffffff, 0.9); show(st, 0.6, (t) => { st.position.set(q.x, 0.08, q.z); st.rotation.z = -a; st.material.opacity = 0.9 * (1 - seg(t, 0.3, 0.6)); }, { in: 0.05, out: 0 }); } burst(q.x, 0.3, q.z, { n: 4, c: 0xffe0a0, c1: 0xff6010, shape: 'ember', speed: 1.5, life: 0.35, size: 0.05 }); });
    },
    fx: { zap: false }
  });

  /* 29 坎水淨瓶:坎的水鞭回流到你身邊,沿路再造成水傷 —— 一個白瓷長頸淨瓶,瓶口插著一枝青綠柳條;
     發動時淨瓶一傾,柳條一甩灑出一串水珠,一道水流從遠處沿地面回流到主角腳邊、沿路濺起水花 */
  D('kanVase', {
    z: '瓶口插青綠柳條的白瓷長頸淨瓶一傾、柳條一甩灑出水珠 → 一道水流從遠處沿地面回流到主角腳邊、沿路濺水花',
    c: 0xf0f4f8, c1: 0x60b0f0, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(lathe('kvV', [[0, -0.3], [0.12, -0.28], [0.16, -0.12], [0.1, 0.05], [0.04, 0.2], [0.035, 0.3], [0.05, 0.33]], 20), solid({ c: 0xf4f6f8, e: 0xc0e0ff, h: 0xffffff, metal: 0.2, rimK: 0.7, I: 1.05, glow: 0.05 })));
      const L = std({ color: 0x5aa040, side: T.DoubleSide, emissive: 0x204010, emissiveIntensity: 0.4 }); g.add(mesh(taper('kvW', [[0, 0.3, 0], [0.05, 0.5, 0], [0.15, 0.62, 0.02], [0.25, 0.6, 0.03]], [0.008, 0.006, 0.004, 0.002], 4), L));
      for (let i = 0; i < 5; i++) g.add(mesh(sph('kvLeaf', 0.03, 6, 4), L, [0.05 + i * 0.045, 0.5 + Math.sin(i) * 0.05, 0.01], null, [1.8, 0.4, 0.5])); g.userData.mats = [L]; return g; },
    idle: (g, t) => { g.rotation.set(0.2, t * 0.7, 0); },
    fire(c) {
      const s = c.sc, pp = P(), a = face();
      if (ok()) { const g = this.model(c); show(g, 0.8, (t) => { followHero(g, 1.5, 0.2, -0.45); g.rotation.set(0, a, Math.sin(seg(t, 0, 0.4) * Math.PI) * 0.8); g.scale.setScalar(s * 0.8); }, { out: 0.25 }); }
      later(0.2, () => { const h = heroAt(2, 0.3, -0.3); burst(h.x, 2, h.z, { n: lowQ() ? 4 : 8, c: 0xd0f0ff, c1: 0x3080e0, shape: 'bubble', speed: 2, life: 0.5, size: 0.06, grav: 5 }); });
      for (let i = 0; i < (lowQ() ? 4 : 8); i++) later(0.25 + i * 0.05, () => { const q = at(pp.x, pp.z, a, 4 - i * 0.5); burst(q.x, 0.1, q.z, { n: 4, c: 0xe0f8ff, c1: 0x2080e0, shape: 'bubble', speed: 1.4, life: 0.35, size: 0.06, el: 0.9, grav: 5 }); if (i % 2 === 0) decal(q.x, q.z, 0.4, 3, { c: 0x60b0f0, life: 0.6 }); });
    },
    fx: { bullet(b) { if (!ok()) return; const g = group(mesh(sph('kvDrop', 0.15, 14, 10), glow({ c: 0x40a0ff, e: 0xe0f8ff, I: 1.5, flow: 4, ns: 5 }), null, null, [1, 1, 1.4]), halo(0x60b0ff, 0.6, 0.6)); K2.onBullet(b, g, { y: 0.4, upd: (t) => { if (R() < 0.5) pt({ x: b.x, y: 0.15, z: b.z, vy: 0.8, life: 0.35, c: 0xe0f8ff, c1: 0x2080e0, shape: 'bubble', size: 0.05, grav: 4 }); } }); }, trail: false }
  });

  /* 30 艮山重力戒:敵人在易經陣法裡每待 1 秒累積重力,滿層時定身 —— 一枚很重的黑石戒指(戒面是一座小山 ☶,戒圈刻著同心紋);
     發動時怪頭上一圈圈暗色重力環往下壓(越壓越小、越壓越低),滿層時一塊山形岩罩「咚」地扣在怪身上 */
  D('genRing', {
    z: '戒面是一座小山 ☶、戒圈刻同心紋的重黑石戒 → 怪頭上一圈圈暗色重力環往下壓 → 滿層時一塊山形岩罩咚地扣在怪身上',
    c: 0x3a3a40, c1: 0xb0a0ff, arrive: 'drop',
    model: () => { const g = group(), sm = solid({ c: 0x2a2a30, e: 0xa090ff, h: 0xe0d8ff, metal: 0.3, rimK: 0.6, I: 0.95, vein: 0.8, vp: 10, ns: 3, glow: 0.05 }); g.add(mesh(tor('grBand', 0.22, 0.06, 10, 28), sm)); g.add(mesh(cone('grMt', 0.12, 0.18, 5), sm, [0, 0.3, 0])); return g; },
    idle: (g, t) => { g.rotation.set(0.4, t * 0.7, 0); },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      for (let i = 0; i < (lowQ() ? 2 : 3); i++) later(i * 0.12, () => { if (!ok()) return; const rg = mesh(tor('grG', 0.8, 0.05, 5, 28), glow({ c: 0x5040a0, e: 0xb0a0ff, I: 1.1, rim: 1.8, core: 0.2 })); atPt(rg, 0.5, p, 0, (t) => { const q = ease.inQ(seg(t, 0, 0.45)); rg.position.y = lerp(y + 1.6, 0.1, q); rg.rotation.x = Math.PI / 2; rg.scale.setScalar(s * lerp(1, 0.35, q)); fadeEn(rg.material, 1 - seg(t, 0.4, 0.5)); }, { in: 0.05, out: 0 }); });
      later(0.45, () => { if (ok()) { const cap = mesh(cone('grCap', 0.55, 0.9, 6, true), M.stone({ c: 0x4a4a52, rimK: 0.6 })); atPt(cap, 0.7, p, 0, (t) => { cap.position.y = lerp(2.4, 0.45, ease.inQ(seg(t, 0, 0.12))); cap.scale.setScalar(s * 0.75); }, { in: 0, out: 0.3 }); }
        later(0.12, () => { X.shake && X.shake(0.06); burst(p.x, 0.1, p.z, { n: lowQ() ? 5 : 10, c: 0xa098b0, c1: 0x403848, shape: 'smoke', speed: 1.8, life: 0.5, size: 0.15, size1: 0.3, el: 0.1 }); }); });
    }
  });

  RS.batch4 = Object.keys(SIG).length;
  if (RS.reg) RS.reg();
});
