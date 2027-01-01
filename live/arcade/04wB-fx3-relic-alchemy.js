/* ============================================
   地下城 · 特效 3.1 · 煉金流派遺物 30 件(特效庫 vfx-library 0.97 起;第七批,最後一批)
   ────────────────────────────────────────────
   跟 04w5 同一套掛法(F.RS.sig)。煉金是玻璃器皿、七金屬(鉛錫鐵銅銀金汞)、四道工序(黑白黃紅)、
   三原質(硫汞鹽)與煉金寓言動物(銜尾蛇、渡鴉、白鴿、鵜鶘、鳳凰)。
   跟前面幾批題材相近的(渡鴉羽、銀鏡、銅鈴、冠、輪、天秤、羽毛)刻意換成這一派自己的材質與動作:
   液體、玻璃、熔融金屬、結晶、煙霧為主。只改長相,不碰數值、觸發機率、判定。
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
  const cvs = (name, w, h, draw) => tex('ar:' + name, w, h, draw);
  const flat = (map, s, c, op) => { const m = add(new T.MeshBasicMaterial({ map, color: c == null ? 0xffffff : c, side: T.DoubleSide, opacity: op == null ? 1 : op })); const p = new T.Mesh(plane('arFlat', 1, 1), m); p.scale.setScalar(s); return p; };
  const flatN = (map, s, op) => { const p = new T.Mesh(plane('arFlatN', 1, 1), new T.MeshBasicMaterial({ map, transparent: true, side: T.DoubleSide, depthWrite: false, opacity: op == null ? 1 : op })); p.scale.setScalar(s); return p; };
  const flatGround = (map, s, c, op) => { const p = flat(map, s, c, op); p.rotation.x = -Math.PI / 2; return p; };
  const charT = (ch, col, px, font) => cvs('ch' + ch + col + (px || 80), 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = col; g2.shadowColor = col; g2.shadowBlur = 10; g2.font = 'bold ' + (px || 80) + 'px ' + (font || 'serif'); g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(ch, W / 2, H / 2 + 4); });
  /* 玻璃、液體、熔融金屬 */
  const glass = (c) => M.glass({ c: c || 0x6a98b8, a: 0.4, I: 0.85, rimK: 1.7 });
  const liquid = (c, e) => glow({ c, e: e || 0xffffff, I: 1.1, rim: 1.2, core: 0.25, flow: 3, ns: 5 });
  const molten = () => solid({ c: 0xb84010, e: 0xff8020, h: 0xffc060, metal: 0.25, rimK: 0.6, I: 0.95, vein: 1.8, vp: 6, ns: 6, glow: 0.12 });
  const flask = (c, neck) => { const g = group(); g.add(mesh(lathe('arFlask' + (neck || 0), [[0, -0.22], [0.16, -0.2], [0.2, -0.06], [0.15, 0.08], [0.05, 0.14], [0.045, 0.14 + (neck || 0.14)], [0.06, 0.16 + (neck || 0.14)]], 18), glass()));
    g.add(mesh(sph('arFlLiq', 0.17, 16, 10, 0, TAU, Math.PI * 0.42, Math.PI * 0.58), liquid(c), [0, -0.04, 0])); return g; };
  /* 七金屬的行星符號 */
  const METAL = [['♄', 0x6a6a72, '#a0a0b0'], ['♃', 0xb0b8c0, '#e0e8f0'], ['♂', 0x8a4a3a, '#e08060'], ['♀', 0xc07040, '#ffb080'], ['☿', 0xc8d0e0, '#ffffff'], ['☽', 0xd8e0f0, '#e8f0ff'], ['☉', 0xe8b030, '#ffe080']];

  /* 1 煉金坩堝:引爆傷害提高 —— 一只黑鐵坩堝(三隻腳、缽裡一層熔金);
     發動時坩堝在主角頭上傾倒,一道熔金流倒到地上,地上攤開一圈熔金、冒泡與火星 */
  D('arCrucible', {
    z: '三隻腳、缽裡一層熔金的黑鐵坩堝 → 在主角頭上傾倒、一道熔金流倒到地上 → 地上攤開一圈熔金、冒泡與火星',
    c: 0x3a3a40, c1: 0xffa030, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(lathe('acPot', [[0, -0.18], [0.2, -0.16], [0.27, 0.02], [0.28, 0.16], [0.3, 0.18]], 20), M.dark({ c: 0x2a2a30, e: 0xff9040 })));
      g.add(mesh(cyl('acMelt', 0.25, 0.25, 0.02, 20), molten(), [0, 0.13, 0])); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; g.add(mesh(cyl('acLeg', 0.02, 0.015, 0.16, 5), M.dark({ c: 0x2a2a30 }), [Math.sin(a) * 0.16, -0.24, Math.cos(a) * 0.16])); } return g; },
    idle: (g, t) => { g.rotation.y = t * 0.6; },
    fire(c) {
      const s = c.sc, f = heroAt(0, 0.9);
      if (ok()) { const g = this.model(c); show(g, 1, (t) => { const h = heroAt(1.9, 0.5); g.position.copy(h); g.rotation.set(-ease.out(seg(t, 0, 0.25)) * 1.4, face(), 0, 'YXZ'); g.scale.setScalar(s * 1.1); }, { out: 0.3 }); }
      if (ok()) { const st = mesh(cyl('acStream', 0.06, 0.09, 1, 10, true), molten()); show(st, 0.75, (t) => { const q = seg(t, 0.15, 0.3) * (1 - seg(t, 0.6, 0.75)); const h = heroAt(0, 0.9); st.position.set(h.x, 0.8, h.z); st.scale.set(s / BIG * (0.4 + q * 0.6), 1.6 * q + 0.01, s / BIG * (0.4 + q * 0.6)); }, { in: 0, out: 0 }); }
      later(0.3, () => { if (ok()) { const pool = mesh(gc('acPool', () => new T.CircleGeometry(0.9, 28)), molten()); pool.rotation.x = -Math.PI / 2; show(pool, 1.2, (t) => { pool.position.set(f.x, 0.04, f.z); pool.scale.setScalar(s / BIG * (0.3 + ease.out(seg(t, 0, 0.3)) * 0.7)); }, { in: 0, out: 0.4 }); } light(f.x, f.z, 0xff7020, 0.6, 0.4);
        for (let i = 0; i < (lowQ() ? 4 : 9); i++) later(i * 0.06, () => pt({ x: f.x + rnd(-0.6, 0.6), y: 0.05, z: f.z + rnd(-0.6, 0.6), vy: 0.6, life: 0.5, c: 0xffe0a0, c1: 0xff5010, shape: 'bubble', size: 0.08, I: 1.5 }));
        burst(f.x, 0.2, f.z, { n: lowQ() ? 5 : 8, c: 0xffb040, c1: 0xff4000, shape: 'ember', speed: 3, life: 0.5, size: 0.06, grav: 4 }); });
    }
  });

  /* 2 蒸餾器:施放白化工序後回血 —— 一具玻璃蒸餾器(下面燒瓶、上面帽蓋、長長的出液管);
     發動時燒瓶裡白霧往上冒,霧在帽蓋裡凝成水滴,一滴一滴沿出液管滴到主角身上變成綠色回血光 */
  D('arAlembic', {
    z: '下面燒瓶、上面帽蓋、長長出液管的玻璃蒸餾器 → 燒瓶白霧上冒、在帽蓋凝成水滴 → 一滴滴沿出液管滴到主角身上變綠色回血光',
    c: 0x9ad0e8, c1: 0x80ff90, arrive: 'form',
    model: () => { const g = flask(0xe0f0ff, 0.12); g.add(mesh(sph('aaCap', 0.13, 14, 10, 0, TAU, 0, Math.PI / 2), glass(), [0, 0.34, 0])); g.add(mesh(tube('aaBeak', [[0.08, 0.38, 0], [0.3, 0.32, 0], [0.5, 0.1, 0]], 0.02, 6), glass())); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.5; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 1.2, () => { const h = heroAt(2, 0, -0.55); g.position.copy(h); g.rotation.y = face() + Math.PI / 2; g.scale.setScalar(s * 1.3); }, { out: 0.3 }); }
      for (let i = 0; i < (lowQ() ? 3 : 6); i++) later(i * 0.07, () => { const h = heroAt(1.7, 0, -0.55); pt({ x: h.x, y: h.y, z: h.z, vy: 0.9, life: 0.5, c: 0xffffff, c1: 0xc0d8e0, shape: 'smoke', size: 0.06, size1: 0.16, I: 0.8 }); });
      [0.45, 0.65, 0.85].forEach(d => later(d, () => { if (!ok()) return; const dr = mesh(sph('aaDrop', 0.05, 10, 8), liquid(0xc0ffd0), null, null, [1, 1.4, 1]); const A = heroAt(1.95, 0, -0.55 + 0.68 * s / BIG / 1.3), B = heroAt(1.1); fly(dr, A, B, 0.25, 0, null, (q) => { burst(q.x, q.y, q.z, { n: 4, c: 0xb0ffb0, c1: 0x30c040, shape: 'dot', speed: 0.8, life: 0.4, size: 0.06 }); }, { face: false }); }));
      later(1, () => { const h = heroAt(0.9); for (let i = 0; i < (lowQ() ? 3 : 6); i++) pt({ x: h.x + rnd(-0.3, 0.3), y: 0.6, z: h.z + rnd(-0.3, 0.3), vy: 1.2, life: 0.6, c: 0xa0ffb0, c1: 0x30c050, shape: 'dot', size: 0.07, I: 1.6 }); });
    },
    fx: { puff: false }
  });

  /* 3 賢者爐:施放大招後護甲提升 —— 一座小小的磚砌塔爐(圓塔、拱形爐門、門裡橘紅的火);
     發動時塔爐在主角背後升起、爐門大亮,熱浪往上扭,四片燒紅的鐵甲片從爐門飛出貼到主角身邊轉 */
  D('arAthanor', {
    z: '圓塔、拱形爐門、門裡橘紅火光的小磚塔爐 → 在主角背後升起、爐門大亮、熱浪往上扭 → 四片燒紅鐵甲片從爐門飛出、貼在主角身邊轉',
    c: 0x8a5a40, c1: 0xff7020, arrive: 'rise',
    model: () => { const g = group(); g.add(mesh(cyl('atTower', 0.22, 0.26, 0.7, 12), M.stone({ c: 0x8a5a40, e: 0xff8040, vein: 1.6, ns: 8 }))); g.add(mesh(cone('atRoof', 0.27, 0.22, 12), M.stone({ c: 0x5a3a2a }), [0, 0.46, 0]));
      g.add(mesh(gc('atDoor', () => new T.CircleGeometry(0.1, 14, 0, Math.PI)), glow({ c: 0xff6010, e: 0xffd080, I: 1.8 }), [0, -0.25, 0.262])); g.add(mesh(plane('atDoorB', 0.2, 0.1), glow({ c: 0xff6010, e: 0xffd080, I: 1.8 }), [0, -0.3, 0.262])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.5; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 1.2, (t) => { const h = heroAt(0, -1.1); g.position.set(h.x, lerp(-0.6, 0.45, ease.out(seg(t, 0, 0.25))) * s / BIG + 0.1, h.z); g.rotation.y = face(); g.scale.setScalar(s * 1.4); }, { in: 0, out: 0.3 }); }
      later(0.25, () => { const h = heroAt(0.6, -0.8); light(h.x, h.z, 0xff7020, 1.3, 0.4); for (let i = 0; i < (lowQ() ? 3 : 7); i++) pt({ x: h.x + rnd(-0.2, 0.2), y: 1.2, z: h.z + rnd(-0.2, 0.2), vy: 1.8, life: 0.6, c: 0xffa060, c1: 0x602010, shape: 'smoke', size: 0.1, size1: 0.3, I: 0.6 }); });
      for (let i = 0; i < 4; i++) later(0.35 + i * 0.05, () => { if (!ok()) return; const pl = mesh(ext('atPlate', () => shape([[-0.12, -0.16], [0.12, -0.16], [0.14, 0.1], [0, 0.18], [-0.14, 0.1]]), 0.02, 0.01), solid({ c: 0x6a3020, e: 0xff6020, h: 0xffd0a0, metal: 0.7, rimK: 0.7, I: 1, glow: 0.2 })), a0 = i / 4 * TAU;
        show(pl, 1.1, (t) => { const q = ease.out(seg(t, 0, 0.3)), h = heroAt(0), a = a0 + t * 3; const from = heroAt(0.35, -0.85); pl.position.set(lerp(from.x, h.x + Math.sin(a) * 0.7, q), lerp(0.4, 0.9, q), lerp(from.z, h.z + Math.cos(a) * 0.7, q)); pl.rotation.y = a; pl.scale.setScalar(s / BIG * 1.3); }, { in: 0.05, out: 0.3 }); });
    }
  });

  /* 4 銜尾蛇環:引爆打倒敵人時,層數整包傳給最近的怪 —— 一條咬著自己尾巴的青綠色蛇環(鱗片細密、蛇眼金色);
     發動時蛇環從倒下的怪身上立起來,像輪子一樣沿地面滾到最近的怪腳下,滾過的地面留下一串毒綠光點,最後蛇環躺平收緊套住那隻怪 */
  D('arOuroboros', {
    z: '鱗片細密、金色蛇眼、咬著自己尾巴的青綠蛇環 → 從倒下的怪身上立起、像輪子沿地面滾到最近的怪腳下(留一串毒綠光點)→ 躺平收緊套住那隻怪',
    c: 0x30a060, c1: 0xc0ff60, arrive: 'form',
    model: () => { const g = group(), m = solid({ c: 0x2a7a4a, e: 0xa0ff80, h: 0xe0ffc0, metal: 0.3, rimK: 0.8, I: 1, vein: 1.4, vp: 10, ns: 14, glow: 0.08 }); g.add(mesh(tor('aoBody', 0.28, 0.05, 8, 36, TAU * 0.94), m)); g.add(mesh(sph('aoHead', 0.075, 10, 8), m, [0.28, -0.03, 0], null, [1.3, 1, 0.9])); g.add(mesh(sph('aoEye', 0.016, 6, 4), glow({ c: 0xffd040, e: 0xffffff, I: 2 }), [0.32, 0.02, 0.05])); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(t * 0.8); },
    fire(c) {
      const p = tp(c), s = c.sc, o = (G.enemies || []).filter(e => alive(e) && e !== p.e).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0], B = o ? { x: o.x, z: o.z } : { x: p.x + 2, z: p.z };
      if (!ok()) return; const g = this.model(c), dir = Math.atan2(B.x - p.x, B.z - p.z), dist = Math.hypot(B.x - p.x, B.z - p.z), S1 = 1.6;
      show(g, 1.1, (t) => { const q = ease.inOut(seg(t, 0.1, 0.6)), lay = ease.out(seg(t, 0.6, 0.8)), sc0 = s * S1 * (1 - seg(t, 0.8, 1.1) * 0.35);
        g.position.set(lerp(p.x, B.x, q), 0.38 * sc0 * (1 - lay) + 0.08, lerp(p.z, B.z, q)); g.rotation.set(lay * Math.PI / 2, dir + Math.PI / 2, -q * dist * 3, 'YXZ'); g.scale.setScalar(sc0);
        if (q > 0 && q < 1 && R() < 0.6) pt({ x: g.position.x, y: 0.08, z: g.position.z, vy: 0.4, life: 0.6, c: 0xc0ff60, c1: 0x208040, shape: 'dot', size: 0.07, I: 1.5 }); }, { in: 0.15, out: 0.2 });
      later(0.85, () => { ring(B.x, B.z, 0.6, { c: 0xa0ff60, life: 0.35, w: 0.05 }); burst(B.x, 0.5, B.z, { n: lowQ() ? 5 : 10, c: 0xd0ff80, c1: 0x30a040, shape: 'bubble', speed: 1.5, life: 0.4, size: 0.06 }); });
    },
    fx: { shock: false }
  });

  /* 5 翡翠石板:金屬嬗變與點石成金傷害提高 —— 一塊直立的翡翠石板(上面刻滿細密的銘文,頂端圓弧);
     發動時石板在主角背後升起,銘文一行一行由上往下亮起,最後從石板射出一扇綠色光芒往前鋪開 */
  const tabletT = () => cvs('emerald', 96, 160, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = 'rgba(30,140,90,0.95)'; g2.beginPath(); g2.moveTo(6, H - 4); g2.lineTo(6, 40); g2.quadraticCurveTo(W / 2, -10, W - 6, 40); g2.lineTo(W - 6, H - 4); g2.closePath(); g2.fill(); g2.strokeStyle = '#c0ffe0'; g2.lineWidth = 3; g2.stroke(); g2.fillStyle = '#d0ffe8'; for (let r = 0; r < 9; r++) for (let k = 0; k < 6; k++) if ((r * 7 + k * 3) % 5) g2.fillRect(14 + k * 12, 44 + r * 12, 8, 3); });
  D('arTablet', {
    z: '頂端圓弧、刻滿細密銘文的直立翡翠石板 → 在主角背後升起、銘文一行行由上往下亮起 → 從石板射出一扇綠色光芒往前鋪開',
    c: 0x30a070, c1: 0xc0ffe0, arrive: 'rise',
    model: () => { const g = group(); g.add(mesh(box('atBk', 0.36, 0.56, 0.05), M.jade({ c: 0x208060, e: 0x80ffc0 }), [0, 0, -0.03])); const f = flatN(tabletT(), 0.6); f.position.z = 0.0; g.add(f); return g; },
    idle: (g, t) => { faceCam(g); g.rotateY(Math.sin(t) * 0.3); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 1.1, (t) => { const h = heroAt(lerp(0.4, 1.6, ease.out(seg(t, 0, 0.3))), -0.8); g.position.copy(h); g.rotation.y = face(); g.scale.setScalar(s * 1.6); }, { out: 0.3 }); }
      for (let r = 0; r < (lowQ() ? 4 : 8); r++) later(0.2 + r * 0.05, () => { const h = heroAt(2.1 - r * 0.1 * s / BIG, -0.75); pt({ x: h.x, y: h.y, z: h.z, life: 0.3, c: 0xe0fff0, c1: 0x40c080, shape: 'spark', size: 0.12, stretch: 3, I: 1.6 }); });
      later(0.65, () => { const h = heroAt(1.4, -0.6), a = face(); for (let i = 0; i < (lowQ() ? 3 : 5); i++) { const aa = a + (i - 2) * 0.22, e = at(h.x, h.z, aa, 4 * s / BIG); bolt(h, v3(e.x, 0.3, e.z), { c: 0x80ffc0, w: 0.06, life: 0.35, jag: 0 }); } light(h.x, h.z, 0x60ffa0, 1, 0.3); });
    }
  });

  /* 6 汞瓶:DoT 每跳有機率多疊一層 —— 一個細頸小瓶,瓶裡晃著一團亮銀色的液態水銀;
     發動時一團團水銀珠從怪頭上滴下,落地彈跳、滾成一攤會反光的銀色水窪,水窪上浮出 ☿ 符號 */
  D('arMercFlask', {
    z: '細頸小瓶裡晃著一團亮銀液態水銀 → 一團團水銀珠從怪頭上滴下、落地彈跳 → 滾成一攤會反光的銀色水窪、浮出 ☿ 符號',
    c: 0xc8d0e0, c1: 0xffffff, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(lathe('amFl', [[0, -0.2], [0.13, -0.18], [0.15, -0.05], [0.06, 0.06], [0.04, 0.24], [0.055, 0.26]], 16), glass())); g.add(mesh(sph('amHg', 0.1, 16, 12), M.silver({ c: 0xd0d8e8, rimK: 2.2 }), [0, -0.1, 0], null, [1.2, 0.8, 1.2])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.7; g.children[1].scale.set(1.2 + Math.sin(t * 4) * 0.1, 0.8, 1.2); },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (c.get && ok()) { const g = this.model(c); above(g, 1, 2.4, () => g.scale.setScalar(s * 0.8)); }
      for (let i = 0; i < (lowQ() ? 3 : 6); i++) later(i * 0.06, () => { if (!ok()) return; const b = mesh(sph('amBead', 0.07 + R() * 0.04, 12, 8), M.silver({ c: 0xd8e0f0, rimK: 2.4 })), ox = rnd(-0.4, 0.4), oz = rnd(-0.4, 0.4);
        atPt(b, 0.8, p, 0, (t) => { const q = seg(t, 0, 0.3); b.position.x += ox * (0.5 + t); b.position.z += oz * (0.5 + t); b.position.y = q < 1 ? lerp(y + 0.8, 0.06, q * q) : 0.06 + Math.abs(Math.sin((t - 0.3) * 14)) * 0.12 * (1 - seg(t, 0.3, 0.7)); b.scale.set(1.3, t > 0.3 ? 0.6 : 1, 1.3); }, { in: 0, out: 0.2 }); });
      later(0.4, () => { if (!ok()) return; const pd = mesh(gc('amPud', () => new T.CircleGeometry(0.7, 24)), glow({ c: 0x6a7890, e: 0xd0e0ff, I: 0.75, rim: 1.4, core: 0.1, flow: 2, ns: 4 })); pd.rotation.x = -Math.PI / 2; atPt(pd, 0.9, p, 0.04, () => { pd.scale.setScalar(s / BIG); }, { in: 0.15, out: 0.3 }); sig('☿', p.x, 0.5, p.z, { c: 0xffffff, e: 0xd0e0ff, s: 0.6, life: 0.8, rise: 0.3, I: 1.3 }); });
    }
  });

  /* 7 硫磺火柴:火屬性技能命中時機率小爆炸 —— 一根木頭火柴,火柴頭是一顆亮黃色的硫磺球;
     發動時一根巨大的火柴在怪身邊「嚓」地劃過,火柴頭爆出一團黃綠色的硫磺火與嗆鼻的黃煙,一圈小爆炸 */
  D('arMatch', {
    z: '火柴頭是一顆亮黃硫磺球的木頭火柴 → 一根巨大火柴在怪身邊嚓地劃過 → 火柴頭爆出黃綠色硫磺火與黃煙、一圈小爆炸',
    c: 0xd0a060, c1: 0xe0f040, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(box('amStick', 0.04, 0.6, 0.04), M.wood({ c: 0xd0a868 }))); g.add(mesh(sph('amHead', 0.06, 12, 8), solid({ c: 0xe0d020, e: 0xffff80, metal: 0.05, rimK: 0.6, I: 1, vein: 1, ns: 10, glow: 0.2 }), [0, 0.32, 0], null, [1, 1.3, 1])); return g; },
    idle: (g, t) => { g.rotation.set(0.3, t, 0.4); },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (ok()) { const g = this.model(c); atPt(g, 0.6, p, y, (t) => { const q = ease.out(seg(t, 0, 0.18)); g.position.x += lerp(-0.9, 0.5, q); faceCam(g); g.rotateZ(lerp(1.1, -0.6, q)); g.scale.setScalar(s * 2.1); }, { in: 0.03, out: 0.25 }); }
      later(0.15, () => { const x = p.x + 0.5, fl = K2.flameSpr ? K2.flameSpr(1.7 * s / BIG) : null; if (fl && ok()) { fl.material.color.setHex(0xe0ff60); atPt(fl, 0.5, { x, z: p.z, e: null }, y + 0.6, (t) => { fl.material.opacity = 1 - seg(t, 0.25, 0.5); }, { in: 0.03, out: 0 }); }
        burst(x, y + 0.3, p.z, { n: lowQ() ? 6 : 12, c: 0xffff80, c1: 0xff8000, shape: 'ember', speed: 3, life: 0.35, size: 0.07 }); burst(x, y, p.z, { n: lowQ() ? 3 : 6, c: 0xe0e060, c1: 0x808020, shape: 'smoke', speed: 0.8, life: 0.7, size: 0.15, size1: 0.4 }); ring(p.x, p.z, 1.2, { c: 0xe0f040, life: 0.35, w: 0.05 }); light(p.x, p.z, 0xe0ff60, 1, 0.25); });
    },
    fx: { shock: false }
  });

  /* 8 鹽之結界:護盾破時撒出鹽圈減速 —— 一個裝滿白鹽的小木碗(碗上一堆尖尖的鹽結晶);
     發動時白鹽從主角頭上撒成一圈落到地上,地面長出一圈白色方晶(立方鹽晶),怪踩進去會被鹽晶卡住 */
  D('arSaltRing', {
    z: '堆著尖尖鹽結晶的白鹽小木碗 → 白鹽從頭上撒成一圈落到地上 → 地面長出一圈白色立方鹽晶',
    c: 0xf0f0f0, c1: 0xc0e0ff, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(lathe('asBowl', [[0, -0.08], [0.2, -0.06], [0.24, 0.06], [0.25, 0.08]], 18), M.wood({ c: 0x8a6040 }))); g.add(mesh(cone('asPile', 0.2, 0.2, 10), M.ice({ c: 0xf0f4f8, e: 0xffffff, a: 0.95 }), [0, 0.15, 0])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.7; },
    fire(c) {
      const s = c.sc, h = heroAt(0), r = 1.6 * s / BIG, n = lowQ() ? 8 : 16;
      for (let i = 0; i < n; i++) { const a = i / n * TAU; later(i * 0.015, () => pt({ x: h.x + Math.sin(a) * 0.3, y: 2, z: h.z + Math.cos(a) * 0.3, cx: h.x, cz: h.z, radial: r * 1.6, vy: 0.5, grav: 6, life: 0.4, c: 0xffffff, c1: 0xd0e0f0, shape: 'shard', size: 0.06, I: 1.3 })); }
      later(0.35, () => { if (!ok(2)) return; const pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-0.1, 0.1); pts.push({ x: h.x + Math.sin(a) * r, z: h.z + Math.cos(a) * r, h: 0.3 + R() * 0.25, s: 1 }); }
        X.spikes(pts, { mat: M.ice({ c: 0xe8ecf0, e: 0xffffff, a: 0.95 }), h: 0.7 * s / BIG, r: 0.22, sides: 4, life: 1.2 }); ring(h.x, h.z, r, { c: 0xffffff, life: 0.6, w: 0.04 }); });
    }
  });

  /* 9 鉛靴:每次受到的傷害減少 —— 一雙灰黑色的笨重鉛靴(靴面鑄著土星 ♄ 符號);
     發動時一對大鉛靴的虛影「咚」地踩在主角腳下,地上兩個深深的鞋印,一圈灰色塵土往外彈,♄ 符號沉進地裡 */
  const bootPrintT = () => cvs('bootPrint', 128, 128, (g2, W, H) => { g2.clearRect(0, 0, W, H); g2.fillStyle = 'rgba(40,40,50,0.85)'; [[40, 64], [88, 70]].forEach(([x, y]) => { g2.beginPath(); g2.ellipse(x, y - 14, 15, 24, 0, 0, TAU); g2.fill(); g2.beginPath(); g2.ellipse(x, y + 26, 11, 12, 0, 0, TAU); g2.fill(); }); });
  D('arLeadBoots', {
    z: '靴面鑄著土星 ♄ 的灰黑色笨重鉛靴 → 一對大鉛靴虛影咚地踩在主角腳下 → 地上兩個深鞋印、一圈灰塵往外彈、♄ 沉進地裡',
    c: 0x5a5a62, c1: 0xa0a0b0, arrive: 'drop',
    boot: () => { const g = group(), m = M.dark({ c: 0x4a4a52, e: 0xa0a0b0, rimK: 1.4 }); g.add(mesh(box('alShaft', 0.14, 0.28, 0.14), m, [0, 0.14, 0])); g.add(mesh(box('alFoot', 0.15, 0.1, 0.28), m, [0, 0.02, 0.07])); return g; },
    model() { const g = group(); [-1, 1].forEach(sd => { const b = this.boot(); b.position.x = sd * 0.1; g.add(b); }); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.6; },
    fire(c) {
      const s = c.sc, h0 = heroAt(0);
      if (ok()) { const g = this.model(c); show(g, 0.6, (t) => { const h = heroAt(0); g.position.set(h.x, lerp(1.6, 0, ease.inQ(seg(t, 0, 0.15))), h.z); g.rotation.y = face(); g.scale.setScalar(s * 2.2); }, { in: 0, out: 0.25 }); }
      later(0.15, () => { if (ok()) { const pr = flatGround(bootPrintT(), 1.9 * s / BIG, 0xffffff, 0.8); pr.material.blending = T.NormalBlending; show(pr, 1.1, () => { pr.position.set(h0.x, 0.05, h0.z); pr.rotation.z = -face(); }, { in: 0.02, out: 0.4 }); }
        burst(h0.x, 0.15, h0.z, { n: lowQ() ? 6 : 12, c: 0xb0b0b8, c1: 0x505058, shape: 'smoke', speed: 2.4, life: 0.5, size: 0.12, size1: 0.28, el: 0.1 }); ring(h0.x, h0.z, 1.1, { c: 0xa0a0b0, life: 0.4, w: 0.06 }); X.shake && X.shake(0.06, 0.12);
        sig('♄', h0.x, 0.5, h0.z, { c: 0xc0c0d0, e: 0xffffff, s: 0.6, life: 0.6, rise: -0.4, I: 1.2 }); });
    }
  });

  /* 10 錫冠:每進一個房間得護盾 —— 一頂淺灰的錫冠(冠邊是一圈六角形的錫片、正中木星 ♃ 符號);
     發動時錫冠從天上落到主角頭頂,冠上的六角錫片一片片飛下,在主角身邊拼成一圈六角形的護盾牆 */
  D('arTinCrown', {
    z: '冠邊一圈六角錫片、正中木星 ♃ 的淺灰錫冠 → 從天上落到主角頭頂 → 冠上的六角錫片一片片飛下、在主角身邊拼成一圈六角護盾牆',
    c: 0xb0b8c0, c1: 0xe0f0ff, arrive: 'drop',
    hex: () => mesh(cyl('atHex', 0.14, 0.14, 0.02, 6), M.silver({ c: 0xa8b0b8, e: 0xd0e8ff, rimK: 1.6 }), null, [Math.PI / 2, 0, 0]),
    model() { const g = group(mesh(cyl('atBand', 0.24, 0.26, 0.1, 20, true), M.silver({ c: 0xa8b0b8 }))); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, h = this.hex(); h.scale.setScalar(0.5); h.position.set(Math.sin(a) * 0.25, 0.1, Math.cos(a) * 0.25); h.rotation.set(0, a, 0); g.add(h); } return g; },
    idle: (g, t) => { g.rotation.set(0.25, t * 0.7, 0); },
    fire(c) {
      const s = c.sc, n = lowQ() ? 6 : 12;
      if (ok()) { const g = this.model(c); show(g, 1.1, (t) => { followHero(g, lerp(3.5, 2, ease.out(seg(t, 0, 0.25))), 0, 0); g.scale.setScalar(s * 1.1); g.rotation.y = t * 2; }, { out: 0.3 }); }
      for (let i = 0; i < n; i++) later(0.3 + i * 0.03, () => { if (!ok()) return; const hx = this.hex(), a = i / n * TAU, row = i % 2; show(hx, 0.9, (t) => { const q = ease.out(seg(t, 0, 0.2)), h = heroAt(0), r = 0.95 * s / BIG; hx.position.set(h.x + Math.sin(a) * lerp(0.2, r, q), lerp(2, 0.3 + row * 0.3, q), h.z + Math.cos(a) * lerp(0.2, r, q)); hx.rotation.set(0, a, 0); hx.scale.setScalar(s / BIG * 1.3); }, { in: 0.05, out: 0.3 }); });
      later(0.6, () => { const h = heroAt(0); ring(h.x, h.z, 1, { c: 0xd0e8ff, life: 0.4, w: 0.04 }); });
    }
  });

  /* 11 鐵砂袋:物理技能命中時機率噴出鐵砂 —— 一個繫繩的皮袋,袋口吸著一塊馬蹄形磁鐵(紅藍兩極);
     發動時怪身邊浮出一塊大磁鐵,黑色鐵砂沿著一條條彎彎的磁力線排列,接著三團鐵砂往外噴 */
  D('arIronSand', {
    z: '繫繩皮袋、袋口吸著一塊紅藍兩極馬蹄磁鐵 → 怪身邊浮出大磁鐵、黑色鐵砂沿彎彎的磁力線排列 → 三團鐵砂往外噴',
    c: 0x3a3a40, c1: 0xd04040, arrive: 'drop',
    magnet: () => { const g = group(); g.add(mesh(tor('aiU', 0.16, 0.05, 8, 18, Math.PI), M.silver({ c: 0x9098a0 }))); [[-0.16, 0xd03030], [0.16, 0x3050d0]].forEach(([x, c]) => g.add(mesh(box('aiTip', 0.1, 0.1, 0.1), solid({ c, e: 0xffffff, metal: 0.4, rimK: 0.8, I: 1, glow: 0.15 }), [x, -0.05, 0]))); return g; },
    model() { const g = group(mesh(sph('aiBag', 0.18, 14, 10), std({ color: 0x7a5a3a, roughness: 0.9 }), [0, -0.1, 0], null, [1, 1.1, 1])); const m = this.magnet(); m.position.y = 0.2; m.scale.setScalar(0.7); g.add(m); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (ok()) { const m = this.magnet(); atPt(m, 0.8, p, y + 0.9, () => { faceCam(m); m.rotateZ(Math.PI); m.scale.setScalar(s * 1.6); }, { out: 0.25 }); }
      if (ok()) for (let l = 0; l < (lowQ() ? 3 : 5); l++) { const k = (l - 2) * 0.22; for (let j = 0; j < 9; j++) { const u = j / 8, a = Math.PI * u; later(0.1 + j * 0.02, () => pt({ x: p.x + Math.cos(a) * (0.4 + Math.abs(k)) * s / BIG, y: y + 0.6 - Math.sin(a) * (0.4 + Math.abs(k)) * 0.8, z: p.z + k * 0.3, life: 0.55, c: 0xa0a0b0, c1: 0x404048, shape: 'dot', size: 0.06, I: 0.9 })); } }
      later(0.45, () => { for (let i = 0; i < 3; i++) { const a = face() + (i - 1) * 0.9; burst(p.x, y, p.z, { n: lowQ() ? 4 : 8, c: 0x6a6a72, c1: 0x202024, shape: 'shard', speed: 4, life: 0.35, size: 0.05, a, spread: 0.3 }); } burst(p.x, y, p.z, { n: 6, c: 0xffe0c0, c1: 0xff8040, shape: 'spark', speed: 3, life: 0.2, size: 0.04 }); });
    }
  });

  /* 12 赤銅鈴:對控場中的怪傷害提高 —— 一個帶木柄的赤銅手搖鈴(鈴身泛綠色銅鏽,刻金星 ♀);
     發動時手搖鈴在被控住的怪頭上搖兩下,一圈圈銅紅色的直立聲波從鈴口往下罩,銅鏽綠的碎屑往下飄 */
  D('arCopperBell', {
    z: '帶木柄、鈴身泛綠銅鏽、刻 ♀ 的赤銅手搖鈴 → 在被控住的怪頭上搖兩下 → 一圈圈銅紅色直立聲波從鈴口往下罩、銅鏽綠碎屑往下飄',
    c: 0xc06030, c1: 0x60c0a0, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(lathe('acBell', [[0, 0.2], [0.06, 0.19], [0.1, 0.1], [0.14, -0.05], [0.2, -0.14]], 18), solid({ c: 0xb06030, e: 0x60d0b0, h: 0xffc0a0, metal: 0.75, rimK: 0.8, I: 1, vein: 0.9, vp: 8, ns: 6, glow: 0.05 })));
      g.add(mesh(cyl('acHandle', 0.03, 0.035, 0.28, 8), M.wood({ c: 0x5a3a20 }), [0, 0.34, 0])); g.add(mesh(sph('acClap', 0.04, 8, 6), M.dark({ c: 0x3a2a20 }), [0, -0.14, 0])); return g; },
    idle: (g, t) => { g.rotation.z = Math.sin(t * 4) * 0.3; },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (ok()) { const g = this.model(c); atPt(g, 0.9, p, y + 1.3, (t) => { g.rotation.set(0, face(), Math.sin(t * 22) * 0.5 * (1 - seg(t, 0.4, 0.8))); g.scale.setScalar(s * 1.8); }, { out: 0.25 }); }
      [0.1, 0.3].forEach(d => later(d, () => { for (let i = 0; i < 3; i++) { if (!ok()) continue; const w = mesh(tor('acWave', 0.35, 0.03, 4, 28), glow({ c: 0xe07040, e: 0xffc0a0, I: 1.3 })); atPt(w, 0.45, p, y + 1, (t) => { const q = seg(t, i * 0.05, 0.4); w.position.y = y + 1 - q * 0.9; w.rotation.x = Math.PI / 2; w.scale.setScalar(s / BIG * (0.8 + q * 1.5)); fadeEn(w.material, 1 - q); }, { in: 0, out: 0 }); } }));
      later(0.2, () => burst(p.x, y + 1, p.z, { n: lowQ() ? 4 : 9, c: 0x80e0c0, c1: 0x307060, shape: 'shard', speed: 0.8, life: 0.7, size: 0.05, grav: 1.5 }));
    }
  });

  /* 13 銀鏡:凍結的怪被打到時碎冰爆開 —— 一面月牙形銀框的圓鏡(框上刻月亮 ☽,鏡面冷冷的藍光);
     發動時銀鏡在凍住的怪前面一閃,鏡面映出一道冷光打在冰上,冰「喀啦」裂開,一叢冰晶炸開、碎片四射 */
  D('arSilverMirror', {
    z: '月牙形銀框、刻 ☽、鏡面泛冷藍光的圓鏡 → 在凍住的怪前一閃、鏡面映出冷光打在冰上 → 冰喀啦裂開、一叢冰晶炸開碎片四射',
    c: 0xd8e0f0, c1: 0x80d0ff, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(gc('asFace', () => new T.CircleGeometry(0.22, 28)), glow({ c: 0x90c8f0, e: 0xe0f8ff, I: 1, rim: 0.4, core: 0.3, flow: 1 }))); g.add(mesh(X.G && X.G.crescent ? gc('asCres', () => X.G.crescent(0.3, 0.05, 0.03).geometry) : tor('asFr', 0.24, 0.03, 6, 28), M.silver({ c: 0xd8e0f0 }), [0, 0, -0.01])); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t) * 0.2); },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (ok()) { const g = this.model(c); atPt(g, 0.6, p, y + 0.3, (t) => { faceCam(g); g.position.y += 0.9; g.scale.setScalar(s * 1.3); }, { in: 0.1, out: 0.2 }); }
      later(0.15, () => { bolt(v3(p.x, y + 1.2, p.z), v3(p.x, y, p.z), { c: 0xe0f8ff, w: 0.06, life: 0.2, jag: 0 }); });
      later(0.25, () => { if (ok(2)) { const pts = []; for (let i = 0; i < (lowQ() ? 4 : 8); i++) { const a = R() * TAU, d = R() * 0.45; pts.push({ x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d, h: 0.5 + R() * 0.6, s: 1 }); } X.spikes(pts, { mat: M.ice(), h: 0.8 * s / BIG, r: 0.12, sides: 5, life: 0.6 }); }
        burst(p.x, y, p.z, { n: lowQ() ? 8 : 16, c: 0xe8f8ff, c1: 0x60a0e0, shape: 'shard', speed: 4.5, life: 0.45, size: 0.07, grav: 3 }); K.decal(p.x, p.z, 0.9 * s / BIG, 1, { life: 0.9 }); });
    },
    fx: { shock: false }
  });

  /* 14 金箔:撿到金幣時機率回血 —— 一疊薄如蟬翼的金箔(邊緣捲起、透光);
     發動時幾片金箔像落葉一樣在主角身邊翻飛落下,其中一片在胸前捲成一顆小小的金色愛心,化成回血光 */
  D('arGoldLeaf', {
    z: '邊緣捲起、透光、薄如蟬翼的一疊金箔 → 幾片金箔像落葉一樣在主角身邊翻飛落下 → 一片在胸前捲成小金色愛心、化成回血光',
    c: 0xf0c040, c1: 0xffe8a0, arrive: 'drop',
    leaf: () => { const m = M.gold({ c: 0xf0c040, e: 0xffe080, side: T.DoubleSide, rimK: 1.2 }); return mesh(gc('agLeaf', () => { const g = new T.PlaneGeometry(0.22, 0.22, 3, 3); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 12) * 0.02 + a.getY(i) * a.getY(i) * 0.6); g.computeVertexNormals(); return g; }), m); },
    model() { const g = group(); for (let i = 0; i < 4; i++) { const l = this.leaf(); l.position.y = i * 0.025; l.rotation.set(-Math.PI / 2, 0, i * 0.3); g.add(l); } return g; },
    idle: (g, t) => { g.rotation.y = t * 0.6; },
    fire(c) {
      const s = c.sc;
      for (let i = 0; i < (lowQ() ? 3 : 6); i++) { if (!ok()) continue; const l = this.leaf(), a0 = i / 6 * TAU, sp = rnd(2, 4); show(l, 1, (t) => { const h = heroAt(0), a = a0 + t * 2; l.position.set(h.x + Math.sin(a) * 0.7, lerp(2.4, 0.3, t) + Math.sin(t * sp * 3) * 0.1, h.z + Math.cos(a) * 0.7); l.rotation.set(t * sp, t * sp * 0.7, t * 3); l.scale.setScalar(s / BIG * 1.4); }, { in: 0.05, out: 0.3 }); }
      later(0.55, () => { if (!ok()) return; const hm = mesh(X.G && X.G.heart ? gc('agHeart', () => X.G.heart(0.14, 0.04).geometry) : sph('agHs', 0.1, 10, 8), M.gold({ c: 0xffc040, e: 0xffe0a0 })); show(hm, 0.6, (t) => { followHero(hm, 1.2 + t * 0.3, 0.35, 0); faceCam(hm); hm.scale.setScalar(s / BIG * 1.2); }, { in: 0.15, out: 0.25 });
        const h = heroAt(1.1); for (let i = 0; i < (lowQ() ? 3 : 6); i++) pt({ x: h.x + rnd(-0.25, 0.25), y: 1, z: h.z + rnd(-0.25, 0.25), vy: 1, life: 0.6, c: 0xa0ffb0, c1: 0x30c050, shape: 'dot', size: 0.07, I: 1.5, delay: 0.2 + i * 0.04 }); });
    },
    fx: { puff: false }
  });

  /* 15 渡鴉羽(黑化):毒屬性技能命中的怪減速 —— 一根浸過黑色焦油的羽毛筆(筆尖滴著黑油);
     發動時怪頭上的羽毛筆滴下一大滴黑油,落地攤成一灘冒泡的黑焦油,黑油纏上怪的腳(跟盧恩渡鴉的飛羽不同,這裡是液體) */
  D('arRaven', {
    z: '浸過黑焦油、筆尖滴黑油的羽毛筆 → 怪頭上滴下一大滴黑油 → 落地攤成一灘冒泡的黑焦油、黑油纏上怪的腳',
    c: 0x14141a, c1: 0x80ff60, arrive: 'drop',
    model: () => { const L = [], g = group(mesh(plane('arQ', 0.18, 0.7), K2.featherM ? K2.featherM(0x18181e, L) : std({ color: 0x18181e, side: T.DoubleSide }, L))); g.add(mesh(cone('arNib', 0.03, 0.14, 6), M.gold({ c: 0x806030 }), [0, -0.4, 0], [Math.PI, 0, 0])); g.add(mesh(sph('arTar', 0.035, 8, 6), glow({ c: 0x0a0a0a, e: 0x60ff40, I: 0.7, rim: 2 }), [0, -0.5, 0], null, [1, 1.4, 1])); g.userData.mats = L; return g; },
    idle: (g, t) => { g.rotation.set(0, t * 1.1, 0.4); },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (ok()) { const g = this.model(c); atPt(g, 0.7, p, y + 1.6, () => { g.rotation.set(0, face(), 0.5); g.scale.setScalar(s * 1.9); }, { out: 0.25 }); }
      later(0.12, () => bolt(v3(p.x + 0.2, y + 1.4, p.z), v3(p.x, 0.05, p.z), { c: 0x40c020, w: 0.05, life: 0.35, jag: 0.02 }));
      later(0.15, () => { if (!ok()) return; const dr = mesh(sph('arDrop', 0.1, 12, 8), glow({ c: 0x0a0a0c, e: 0x50e030, I: 0.6, rim: 2 }), null, null, [1, 1.4, 1]); fly(dr, { x: p.x + 0.2, y: y + 0.9, z: p.z }, { x: p.x, y: 0.05, z: p.z }, 0.25, 0, null, (q) => {
        const pd = mesh(gc('arPud', () => new T.CircleGeometry(1.5, 26)), glow({ c: 0x0a0a0c, e: 0x40c020, I: 0.5, rim: 0.3, core: 0, flow: 2, ns: 6 })); pd.rotation.x = -Math.PI / 2; atPt(pd, 1, p, 0.04, (t) => pd.scale.setScalar(s / BIG * ease.out(seg(t, 0, 0.2))), { in: 0, out: 0.35 }); [0, 0.25, 0.5].forEach(d => later(d, () => ring(p.x, p.z, 1.5 * s / BIG, { c: 0x60ff40, life: 0.4, w: 0.05 })));
        for (let i = 0; i < (lowQ() ? 3 : 7); i++) later(0.1 + i * 0.08, () => pt({ x: p.x + rnd(-0.5, 0.5), y: 0.06, z: p.z + rnd(-0.5, 0.5), vy: 0.5, life: 0.5, c: 0x204010, c1: 0x000000, shape: 'bubble', size: 0.08, I: 0.5 }));
        if (ok()) { const wr = mesh(cyl('arWrap', 0.38, 0.5, 1, 16, true), glow({ c: 0x101014, e: 0x40d030, I: 0.55, rim: 1.6, core: 0, flow: -3, ns: 6 })); atPt(wr, 1, p, 0, (t) => { const hh = 0.9 * ease.out(seg(t, 0.05, 0.4)); wr.position.y = hh / 2; wr.scale.set(s / BIG, hh + 0.01, s / BIG); wr.rotation.y = t * 2; }, { in: 0, out: 0.35 }); }
        if (ok(2)) { const pts = []; for (let i = 0; i < (lowQ() ? 4 : 7); i++) { const a = i / 7 * TAU + R(), d = rnd(0.25, 0.7); pts.push({ x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d, h: 0.6 + R() * 0.5, s: 1 }); } X.spikes(pts, { mat: solid({ c: 0x0c0c10, e: 0x50e030, h: 0xa0ff80, metal: 0.4, rimK: 0.8, I: 1, glow: 0.05 }), h: 0.7 * s / BIG, r: 0.06, sides: 5, life: 0.9 }); } burst(q.x, 0.1, q.z, { n: 6, c: 0x202020, c1: 0x000000, shape: 'bubble', speed: 1.5, life: 0.3, size: 0.06, grav: 4 }); }, { face: false }); });
    }
  });

  /* 16 白鴿羽:每層第一次受到的傷害變 0 —— 一根潔白的鴿羽(羽根一圈淡淡的金光);
     發動時一隻白鴿從主角身前展翅擋住,翅膀張開的一瞬間化成一片白羽,白羽四散、主角身上留一圈白色光環 */
  const DOVE_OPT = { wing: { c: 0xffffff, c2: 0xf0f4ff, e: 0xd0e0ff, eI: 0.4 } };
  D('arDove', {
    z: '羽根一圈淡淡金光的潔白鴿羽 → 一隻白鴿從主角身前展翅擋住 → 翅膀張開的瞬間化成一片白羽四散、主角身上留一圈白光環',
    c: 0xffffff, c1: 0xffe8a0, arrive: 'drop',
    model: () => { const L = [], g = group(mesh(plane('adF', 0.22, 0.8), K2.featherM ? K2.featherM(0xffffff, L) : std({ color: 0xffffff, side: T.DoubleSide }, L))); g.add(mesh(tor('adHalo', 0.08, 0.012, 4, 16), glow({ c: 0xffe080, e: 0xffffff, I: 1.4 }), [0, -0.38, 0], [Math.PI / 2, 0, 0])); g.userData.mats = L; return g; },
    idle: (g, t) => { g.rotation.set(0, t * 1.2, Math.sin(t * 2) * 0.3); },
    fire(c) {
      const s = c.sc;
      if (ok(2) && X.beast) { const b = X.beast('bird', { pal: { base: 0xffffff, breast: 0xf8f8ff, head: 0xffffff, beak: 0xe0a080, eye: 0x202020, leg: 0xe08080 }, opt: DOVE_OPT, mat: { rim: 0xffe0a0, rimK: 1.2, em: 0x808090, emI: 0.4 } });
        show(b, 0.55, (t) => { const h = heroAt(1.2, 0.7); b.position.copy(h); b.rotation.set(-0.3, face(), 0, 'YXZ'); b.scale.setScalar(s * 0.8); if (b.run) b.run(t, 1); }, { in: 0.1, out: 0.15 }); }
      later(0.45, () => { const h = heroAt(1.2, 0.7); burst(h.x, h.y, h.z, { n: lowQ() ? 6 : 14, c: 0xffffff, c1: 0xe0e8ff, shape: 'feather', speed: 2, life: 0.9, size: 0.12, grav: 0.4 }); light(h.x, h.z, 0xffffff, 0.8, 0.25);
        if (ok()) { const hr = mesh(tor('adShield', 0.7, 0.03, 4, 30), glow({ c: 0xfff4d0, e: 0xffffff, I: 1.3 })); show(hr, 0.6, (t) => { followHero(hr, 1, 0, 0); hr.rotation.x = Math.PI / 2; hr.scale.setScalar(s / BIG * (0.8 + t * 0.5)); fadeEn(hr.material, 1 - seg(t, 0.3, 0.6)); }, { in: 0.05, out: 0 }); } });
    },
    fx: { puff: false }
  });

  /* 17 鵜鶘之血:擊敗敵人時機率掉愛心 —— 一個鵜鶘形的紅玻璃小瓶(鵜鶘低頭啄著自己胸口,瓶裡是紅色的血);
     發動時倒下的怪上方一隻鵜鶘虛影低頭一啄,一滴紅色的血滴落下,落地「啵」地變成一顆紅愛心 */
  D('arPelican', {
    z: '鵜鶘低頭啄著胸口的紅玻璃小瓶(瓶裡紅血)→ 倒下的怪上方一隻鵜鶘虛影低頭一啄 → 一滴紅血滴落下、落地啵地變成一顆紅愛心',
    c: 0xd02030, c1: 0xffa0b0, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(sph('apBody', 0.17, 16, 12), M.glass({ c: 0xd04050, a: 0.55 }), null, null, [1, 1.2, 0.9])); g.add(mesh(sph('apBlood', 0.13, 14, 10), liquid(0xc01020, 0xff8080), [0, -0.04, 0])); g.add(mesh(tube('apNeck', [[0, 0.18, 0], [0.06, 0.3, 0], [0.12, 0.25, 0], [0.08, 0.12, 0.04]], 0.025, 6), M.glass({ c: 0xd04050, a: 0.6 }))); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.6; },
    fire(c) {
      const p = tp(c), s = c.sc;
      if (ok(2) && X.beast) { const b = X.beast('bird', { pal: { base: 0xf0f0f0, breast: 0xffe0e0, head: 0xf8f8f8, beak: 0xf0b040, leg: 0xf0a040 }, opt: PEL_OPT, mat: { rim: 0xffa0a0, rimK: 1, em: 0x604040, emI: 0.4 } });
        atPt(b, 0.7, p, 1.6, (t) => { b.rotation.set(Math.sin(seg(t, 0.1, 0.35) * Math.PI) * 0.8, face(), 0, 'YXZ'); b.scale.setScalar(s * 0.65); }, { in: 0.15, out: 0.2 }); }
      later(0.3, () => { if (!ok()) return; const dr = mesh(sph('apDrop', 0.06, 10, 8), liquid(0xff2030, 0xffa0a0), null, null, [1, 1.5, 1]); fly(dr, { x: p.x, y: 1.5, z: p.z }, { x: p.x, y: 0.3, z: p.z }, 0.22, 0, null, () => {
        const hm = mesh(X.G && X.G.heart ? gc('apHeart', () => X.G.heart(0.16, 0.06).geometry) : sph('apHs', 0.12, 10, 8), M.red({ c: 0xe02040 })); atPt(hm, 0.6, p, 0.5, (t) => { faceCam(hm); hm.scale.setScalar(s / BIG * 1.5 * ease.back(seg(t, 0, 0.2))); hm.position.y = 0.5 + Math.sin(t * 8) * 0.05; }, { in: 0, out: 0.2 });
        burst(p.x, 0.4, p.z, { n: 8, c: 0xffa0b0, c1: 0xd02030, shape: 'star', speed: 1.4, life: 0.35, size: 0.07 }); }, { face: false }); });
    }
  });
  const PEL_OPT = { beakL: 0.9, wing: { c: 0xf4f4f4, c2: 0xe0e0e8, e: 0xffc0c0, eI: 0.3 } };

  /* 18 鳳凰灰燼:每層第一次低血時周圍爆火並回血 —— 一小撮灰燼,灰燼中間還藏著一點紅紅的火種;
     發動時主角腳下一圈灰燼突然燃起,火圈往外炸開,一隻火做的鳳凰從火圈中央展翅衝上天,火羽灑下變成回血光 */
  const PHX_OPT = { tail: 'long', wing: { c: 0xff7020, c2: 0xffb040, e: 0xff5010, eI: 0.9 } };
  D('arAsh', {
    z: '中間藏著一點紅火種的一小撮灰燼 → 主角腳下一圈灰燼突然燃起、火圈往外炸開 → 一隻火鳳凰從火圈中央展翅衝上天、火羽灑下變回血光',
    c: 0x6a6460, c1: 0xff6020, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(cone('aaAsh', 0.25, 0.14, 14), M.stone({ c: 0x6a6460, e: 0xff6020, vein: 1.6, ns: 12 }), [0, -0.05, 0])); g.add(mesh(sph('aaEmber', 0.05, 10, 8), glow({ c: 0xff4010, e: 0xffd080, I: 2 }), [0, 0.04, 0])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.5; g.children[1].scale.setScalar(1 + Math.sin(t * 5) * 0.25); },
    fire(c) {
      const s = c.sc, h0 = heroAt(0), r = 3 * s / BIG;
      K.decal(h0.x, h0.z, 0.9 * s / BIG, 0, { life: 1.4 });
      later(0.05, () => { [0, 0.1].forEach(d => later(d, () => ring(h0.x, h0.z, r * (0.6 + d * 4), { c: 0xff6020, life: 0.5, w: 0.06 }))); burst(h0.x, 0.3, h0.z, { n: lowQ() ? 5 : 8, c: 0xff9030, c1: 0xff3000, shape: 'ember', speed: 5, life: 0.5, size: 0.08, el: 0.15 }); });
      if (ok(2) && X.beast) later(0.15, () => { const b = X.beast('bird', { pal: { base: 0xff6020, breast: 0xffa040, head: 0xff8030, beak: 0xffe080, eye: 0xffffff, leg: 0xffc040 }, opt: PHX_OPT, mat: { rim: 0xffe080, rimK: 1.5, em: 0xff4010, emI: 1 } });
        show(b, 0.9, (t) => { const h = heroAt(0); b.position.set(h.x, lerp(0.6, 3.6, ease.out(seg(t, 0, 0.7))), h.z); b.rotation.set(-0.9, face(), 0, 'YXZ'); b.scale.setScalar(s * 1); if (b.run) b.run(t, 1); if (R() < 0.6) pt({ x: b.position.x + rnd(-0.4, 0.4), y: b.position.y, z: b.position.z + rnd(-0.4, 0.4), vy: -1.5, life: 0.5, c: 0xffd060, c1: 0xff3000, shape: 'feather', size: 0.1, I: 1.5 }); }, { in: 0.1, out: 0.25 }); });
      later(0.9, () => { const h = heroAt(0); for (let i = 0; i < (lowQ() ? 4 : 8); i++) pt({ x: h.x + rnd(-0.5, 0.5), y: 2, z: h.z + rnd(-0.5, 0.5), vy: -1.6, life: 0.6, c: 0xa0ffb0, c1: 0x30c050, shape: 'dot', size: 0.08, I: 1.6, delay: i * 0.04 }); });
    },
    fx: { shock: false }
  });

  /* 19 賢者之塵:敵人掉金幣時機率多掉一枚 —— 一個小玻璃管,裡面是閃著紅金色光的細粉;
     發動時掉金幣的地方捲起一小股紅金色的粉塵旋風,旋風一收,憑空凝出一枚金幣「叮」地落地 */
  D('arDust', {
    z: '裝著閃紅金光細粉的小玻璃管 → 掉金幣的地方捲起一小股紅金粉塵旋風 → 旋風一收、憑空凝出一枚金幣叮地落地',
    c: 0xe06040, c1: 0xffd060, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(cyl('adTube', 0.06, 0.06, 0.45, 12, true), glass())); g.add(mesh(cyl('adPow', 0.055, 0.055, 0.25, 12), glow({ c: 0xe05030, e: 0xffd080, I: 1.4, flow: 4, ns: 12 }), [0, -0.09, 0])); g.add(mesh(cyl('adCork', 0.065, 0.06, 0.06, 10), M.wood({ c: 0xb08860 }), [0, 0.25, 0])); return g; },
    idle: (g, t) => { g.rotation.set(0.3, t * 0.9, 0); },
    fire(c) {
      const p = tp(c), s = c.sc;
      if (ok()) { const tw = mesh(cyl('adTw', 0.55, 0.12, 1.3, 18, true), glow({ c: 0xe05030, e: 0xffd060, I: 0.9, rim: 0.4, core: 0, flow: 8, ns: 10 })); atPt(tw, 0.6, p, 0.65, (t) => { tw.rotation.y = t * 12; tw.scale.set(s / BIG * (1 - seg(t, 0.35, 0.6) * 0.9), s / BIG, s / BIG * (1 - seg(t, 0.35, 0.6) * 0.9)); }, { in: 0.1, out: 0.05 }); }
      for (let i = 0; i < (lowQ() ? 10 : 22); i++) later(i * 0.02, () => { const a = i * 0.9, r = 0.55 - i * 0.015; pt({ x: p.x + Math.sin(a) * r, y: 0.1 + i * 0.05, z: p.z + Math.cos(a) * r, cx: p.x, cz: p.z, radial: -0.8, vy: 0.4, life: 0.45, c: 0xffe080, c1: 0xe03020, shape: 'star', size: 0.08, I: 1.7 }); });
      later(0.5, () => { if (!ok()) return; const cn = mesh(cyl('adCoin', 0.12, 0.12, 0.025, 16), M.gold()); atPt(cn, 0.7, p, 0.8, (t) => { cn.position.y = Math.max(0.05, 0.8 - t * t * 6); cn.rotation.set(Math.PI / 2, 0, t * 12); cn.scale.setScalar(s / BIG * 2 * ease.back(seg(t, 0, 0.1))); }, { in: 0, out: 0.2 }); light(p.x, p.z, 0xffd060, 0.8, 0.25); later(0.3, () => burst(p.x, 0.1, p.z, { n: 6, c: 0xfff0a0, c1: 0xc08020, shape: 'star', speed: 1.4, life: 0.3, size: 0.07 })); });
    }
  });

  /* 20 燒瓶小人:每 6 秒丟一顆追蹤藥瓶 —— 一個圓底燒瓶,裡面泡著一個綠綠的小小人(會在瓶裡揮手);
     發動時燒瓶小人浮在主角肩旁、在瓶裡揮手一甩;子彈是一個翻滾的小藥瓶(三種顏色的藥水在裡面晃),後面拖一串泡泡 */
  D('arHomunculus', {
    z: '圓底燒瓶裡泡著一個會揮手的綠色小小人 → 浮在主角肩旁、在瓶裡揮手一甩 → 子彈是翻滾的小藥瓶(三色藥水在裡面晃)、後面拖一串泡泡',
    c: 0x9be060, c1: 0xffffff, arrive: 'form',
    model: () => { const g = flask(0x9be060, 0.1); const m = std({ color: 0x70c040, emissive: 0x204010, emissiveIntensity: 0.6, roughness: 0.6 }), man = group(mesh(sph('ahHead', 0.04, 10, 8), m, [0, 0.06, 0]), mesh(cyl('ahBody', 0.03, 0.035, 0.08, 8), m, [0, 0, 0]));
      const arm = mesh(cyl('ahArm', 0.01, 0.01, 0.07, 5), m, [0.04, 0.02, 0], [0, 0, -0.8]); man.add(arm); man.position.y = -0.06; g.add(man); g.userData.arm = arm; return g; },
    idle: (g, t) => { g.rotation.y = Math.sin(t) * 0.5; g.userData.arm.rotation.z = -0.8 + Math.sin(t * 6) * 0.6; },
    potion: () => { const g = group(); g.add(mesh(lathe('ahPot', [[0, -0.12], [0.1, -0.1], [0.11, 0.02], [0.04, 0.08], [0.035, 0.14]], 12), glass(0xd0ffd0))); [0x9be060, 0xff7030, 0xc060ff].forEach((c, i) => g.add(mesh(sph('ahLq', 0.045, 8, 6), liquid(c), [Math.sin(i * 2.1) * 0.04, -0.04, Math.cos(i * 2.1) * 0.04]))); return g; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 0.9, (t) => { followHero(g, 1.6, 0.1, 0.6); g.rotation.y = face(); g.userData.arm.rotation.z = -0.8 + (t > 0.25 && t < 0.45 ? -1.6 * Math.sin(seg(t, 0.25, 0.45) * Math.PI) : 0); g.scale.setScalar(s * 1.3); }, { out: 0.25 }); }
      later(0.35, () => { const h = heroAt(1.8, 0.1, 0.6); burst(h.x, h.y, h.z, { n: lowQ() ? 4 : 8, c: 0xd0ff90, c1: 0x60a020, shape: 'bubble', speed: 1.2, life: 0.4, size: 0.06 }); });
    },
    fx: { bullet(b) { if (!ok()) return; const pot = SIG.arHomunculus.potion(), g = group(pot); g.scale.setScalar(1.6); K2.onBullet(b, g, { upd: (t) => { pot.rotation.set(t * 9, 0, t * 5); if (R() < 0.5) pt({ x: b.x, y: 0.9, z: b.z, vy: 0.4, life: 0.4, c: 0xd0ff90, c1: 0x408020, shape: 'bubble', size: 0.05, I: 1.2 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 8, c: 0xe0ffe0, c1: 0x60c040, shape: 'shard', speed: 2.5, life: 0.35, size: 0.06 }); [0x9be060, 0xff7030, 0xc060ff].forEach(c => burst(b.x, 0.9, b.z, { n: 3, c, c1: c, shape: 'bubble', speed: 1.5, life: 0.4, size: 0.07 })); } }
  });

  /* 21 黑化之甕:黑化工序命中時機率疊中毒 —— 一只黑陶甕(甕口封著蠟、甕身一圈骷髏紋…不,是一圈腐朽的藤紋);
     發動時黑甕在怪頭上傾倒,一股濃濃的黑煙倒出來罩住怪,黑煙裡一顆顆毒綠色的泡泡往上冒 */
  D('arNigredoUrn', {
    z: '甕口封蠟、甕身一圈腐朽藤紋的黑陶甕 → 在怪頭上傾倒、一股濃黑煙倒出來罩住怪 → 黑煙裡一顆顆毒綠泡泡往上冒',
    c: 0x1a1a1e, c1: 0x80ff40, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(lathe('anUrn', [[0, -0.25], [0.14, -0.24], [0.24, -0.05], [0.2, 0.12], [0.1, 0.2], [0.12, 0.24]], 18), M.dark({ c: 0x18181c, e: 0x305020, rimK: 1.4, vein: 1.4, ns: 7 }))); g.add(mesh(cyl('anWax', 0.11, 0.11, 0.04, 14), std({ color: 0x401818, roughness: 0.5 }), [0, 0.25, 0])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.6; },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (ok()) { const g = this.model(c); atPt(g, 0.9, p, y + 1.4, (t) => { g.rotation.set(0, face(), ease.out(seg(t, 0, 0.25)) * 2); g.scale.setScalar(s * 1.2); }, { out: 0.25 }); }
      for (let i = 0; i < (lowQ() ? 5 : 12); i++) later(0.2 + i * 0.04, () => pt({ x: p.x + rnd(-0.15, 0.15), y: y + 1.1, z: p.z + rnd(-0.15, 0.15), vy: -1.6, life: 0.7, c: 0x202024, c1: 0x000000, shape: 'smoke', size: 0.18, size1: 0.5, I: 0.5, grav: -0.8 }));
      for (let i = 0; i < (lowQ() ? 4 : 8); i++) later(0.45 + i * 0.07, () => pt({ x: p.x + rnd(-0.4, 0.4), y: 0.3, z: p.z + rnd(-0.4, 0.4), vy: 1.2, life: 0.6, c: 0xa0ff50, c1: 0x206010, shape: 'bubble', size: 0.08, I: 1.5 }));
      later(0.4, () => K.decal(p.x, p.z, 0.9 * s / BIG, 4, { life: 1 }));
    }
  });

  /* 22 白化紗巾:施放白化工序得護盾 —— 一條薄薄的白紗(邊緣繡著銀線,半透明會飄);
     發動時一條白紗從天上飄下,像布一樣披在主角身上、往下垂,紗一亮收成一層白色的半透明護罩 */
  D('arAlbedoVeil', {
    z: '邊緣繡銀線、半透明會飄的薄白紗 → 從天上飄下、像布一樣披在主角身上往下垂 → 紗一亮收成一層白色半透明護罩',
    c: 0xf8f8ff, c1: 0xc0d0ff, arrive: 'drop',
    veil: () => { const g0 = gc('avCloth', () => { const g = new T.CylinderGeometry(0.15, 0.6, 1.2, 24, 6, true); g.translate(0, -0.6, 0); return g; }); const m = add(new T.MeshBasicMaterial({ color: 0xf0f4ff, opacity: 0.45, side: T.DoubleSide })); const ms = mesh(g0, m); ms.userData.base = g0.attributes.position.array.slice(); return ms; },
    model() { const v = this.veil(); v.scale.setScalar(0.4); v.position.y = 0.2; return group(v); },
    idle: (g, t) => { g.rotation.y = t * 0.5; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const v = this.veil(), pos = v.geometry.attributes.position, b = v.userData.base; show(v, 1.1, (t) => { const q = ease.out(seg(t, 0, 0.45)); followHero(v, lerp(3.2, 1.9, q), 0, 0); v.scale.set(s / BIG, s / BIG * (0.3 + q * 0.7), s / BIG); v.rotation.y = t * 0.8;
        if (!lowQ()) { for (let i = 0; i < pos.count; i++) { const yy = b[i * 3 + 1]; pos.array[i * 3] = b[i * 3] * (1 + Math.sin(t * 6 + yy * 5) * 0.06 * -yy); pos.array[i * 3 + 2] = b[i * 3 + 2] * (1 + Math.cos(t * 5 + yy * 4) * 0.06 * -yy); } pos.needsUpdate = true; }
        v.material.opacity = 0.45 * (1 - seg(t, 0.7, 1.1)) + seg(t, 0.5, 0.65) * 0.3 * (1 - seg(t, 0.65, 0.9)); }, { in: 0.05, out: 0 }); }
      later(0.6, () => { if (!ok()) return; const sh = mesh(sph('avShell', 0.85, 20, 14), glow({ c: 0xe8f0ff, e: 0xffffff, I: 0.6, rim: 2, core: 0 })); show(sh, 0.6, (t) => { followHero(sh, 0.9, 0, 0); sh.scale.setScalar(s / BIG * lerp(1.15, 1, ease.out(t / 0.6))); fadeEn(sh.material, 0.7 * (1 - seg(t, 0.3, 0.6))); }, { in: 0.05, out: 0 }); });
    }
  });

  /* 23 黃化透鏡:黃化工序範圍變大 —— 一片圓形的黃水晶透鏡(黃銅框、一根短柄);
     發動時一片大透鏡懸在主角頭上,光透過透鏡聚在地上變成一個金黃色的光圈,光圈一圈圈往外撐大 */
  D('arCitrinLens', {
    z: '黃銅框、短柄的圓形黃水晶透鏡 → 大透鏡懸在主角頭上、光透過透鏡聚在地上變金黃光圈 → 光圈一圈圈往外撐大',
    c: 0xf0c020, c1: 0xfff0a0, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(sph('acLens', 0.24, 20, 12), M.glass({ c: 0xc09020, a: 0.4, I: 0.8, rimK: 1.6 }), null, null, [1, 1, 0.25])); g.add(mesh(tor('acRim', 0.24, 0.025, 6, 30), M.gold({ c: 0xb08830 }))); g.add(mesh(cyl('acStick', 0.02, 0.025, 0.25, 6), M.gold({ c: 0xb08830 }), [0, -0.37, 0])); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(Math.sin(t) * 0.2); },
    fire(c) {
      const s = c.sc, h0 = heroAt(0);
      if (ok()) { const g = this.model(c); show(g, 1, () => { followHero(g, 2.6, 0, 0); g.rotation.set(-Math.PI / 2, 0, 0); g.scale.setScalar(s * 1.3); }, { out: 0.3 }); }
      if (ok()) { const cone0 = mesh(cyl('acBeam', 0.45, 0.06, 2.3, 18, true), glow({ c: 0xffe060, e: 0xffffff, I: 0.5, rim: 0.3, core: 0 })); show(cone0, 0.8, (t) => { followHero(cone0, 1.35, 0, 0); cone0.scale.setScalar(s / BIG); fadeEn(cone0.material, 0.6 * (1 - seg(t, 0.5, 0.8))); }, { in: 0.1, out: 0 }); }
      [0.3, 0.45, 0.6].forEach((d, i) => later(d, () => { const h = heroAt(0); ring(h.x, h.z, (1 + i * 0.8) * s / BIG, { c: 0xffd040, life: 0.5, w: 0.07 }); }));
    },
    fx: { shock: false }
  });

  /* 24 紅化之滴:紅化工序傷害提高 —— 一顆懸著的紅寶石色液滴(裡面有一點金色的光核);
     發動時一顆大大的紅液滴從主角頭上落下,落地濺成一頂紅色的「皇冠」水花,水花一圈圈變成紅色光環往外 */
  D('arRubedoDrop', {
    z: '裡面一點金色光核、懸著的紅寶石色液滴 → 一顆大紅液滴從主角頭上落下 → 落地濺成一頂紅色皇冠水花、一圈圈紅光環往外',
    c: 0xc01030, c1: 0xffd060, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(gc('arDropG', () => { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12, a = u * Math.PI; pts.push(new T.Vector2(Math.sin(a) * 0.18 * (u > 0.5 ? 1 : u * 1.6 + 0.2), -Math.cos(a) * 0.25 + (u < 0.5 ? (0.5 - u) * 0.3 : 0))); } return new T.LatheGeometry(pts, 18); }), M.red({ c: 0xc01030, e: 0xff6080, a: 0.9 })));
      g.add(mesh(sph('arCore', 0.05, 10, 8), glow({ c: 0xffd060, e: 0xffffff, I: 1.8 }), [0, -0.05, 0])); return g; },
    idle: (g, t) => { g.position.y = Math.sin(t * 2) * 0.05; },
    fire(c) {
      const s = c.sc, h0 = heroAt(0, 0.6);
      if (ok()) { const g = this.model(c); show(g, 0.4, (t) => { const h = heroAt(0, 0.6); g.position.set(h.x, lerp(3, 0.2, ease.inQ(t / 0.4)), h.z); g.rotation.x = Math.PI; g.scale.setScalar(s * 1.6); }, { in: 0.05, out: 0 }); }
      later(0.38, () => { if (ok()) { const cr = mesh(gc('arCrown', () => { const g = new T.CylinderGeometry(0.5, 0.35, 0.4, 18, 1, true); const a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > 0) { const ang = Math.atan2(a.getZ(i), a.getX(i)); a.setY(i, 0.2 + Math.max(0, Math.cos(ang * 9)) * 0.25); } return g; }), M.red({ c: 0xd01030, e: 0xff8090, a: 0.8, side: T.DoubleSide }));
          show(cr, 0.5, (t) => { cr.position.set(h0.x, 0.18, h0.z); cr.scale.set(s / BIG * (0.6 + t * 1.3), s / BIG * (1 - seg(t, 0.2, 0.5)) + 0.01, s / BIG * (0.6 + t * 1.3)); }, { in: 0, out: 0.15 }); }
        burst(h0.x, 0.3, h0.z, { n: lowQ() ? 8 : 16, c: 0xff6080, c1: 0x800010, shape: 'bubble', speed: 3, life: 0.45, size: 0.06, grav: 6, el: 0.6 }); [0, 0.12, 0.24].forEach((d, i) => later(d, () => ring(h0.x, h0.z, (0.9 + i * 0.6) * s / BIG, { c: 0xe02040, life: 0.45, w: 0.06 }))); light(h0.x, h0.z, 0xff3050, 1, 0.3); });
    }
  });

  /* 25 三原質天秤:同一層用過硫汞鹽三張,全場爆炸 —— 一座黃銅天秤,三個秤盤各放一個符號(硫 🜍 三角、汞 ☿、鹽 ⊖);
     發動時天秤在主角頭上擺平,三個符號各化成一道顏色的光柱(硫黃、汞銀、鹽白)衝到天上交會,交會點炸開一圈白光往全場擴 */
  D('arTriad', {
    z: '三個秤盤各放硫 🜍、汞 ☿、鹽 ⊖ 符號的黃銅天秤 → 在主角頭上擺平、三個符號化成黃銀白三道光柱衝上天交會 → 交會點炸開一圈白光往全場擴',
    c: 0xc0a050, c1: 0xffffff, arrive: 'form',
    model: () => { const g = group(), gm = M.gold({ c: 0xb09040 }); g.add(mesh(cyl('atPost', 0.02, 0.025, 0.5, 6), gm, [0, -0.1, 0])); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; g.add(mesh(box('atArm', 0.02, 0.02, 0.3), gm, [Math.sin(a) * 0.15, 0.15, Math.cos(a) * 0.15], [0, a, 0])); g.add(mesh(cyl('atPan', 0.08, 0.06, 0.02, 12), gm, [Math.sin(a) * 0.3, 0.05, Math.cos(a) * 0.3])); } return g; },
    idle: (g, t) => { g.rotation.y = t * 0.6; },
    fire(c) {
      const s = c.sc, h0 = heroAt(0), SYM = [['🜍', 0xffd020], ['☿', 0xd0d8f0], ['⊖', 0xffffff]];
      if (ok()) { const g = this.model(c); show(g, 1.1, (t) => { followHero(g, 2.2, 0, 0); g.rotation.set(Math.sin(t * 10) * 0.2 * (1 - seg(t, 0, 0.4)), t * 1.2, 0); g.scale.setScalar(s * 1.4); }, { out: 0.3 }); }
      SYM.forEach((sy, i) => { const a = i / 3 * TAU + face(), q = at(h0.x, h0.z, a, 0.55 * s / BIG * 1.4 / 1.35); sig(sy[0], q.x, 2.4, q.z, { c: sy[1], e: 0xffffff, s: 0.4, life: 0.5, rise: 0.2, I: 1.4 }); later(0.35, () => { bolt(v3(q.x, 2.3, q.z), v3(h0.x, 5, h0.z), { c: sy[1], w: 0.1, life: 0.4, jag: 0 }); }); });
      later(0.7, () => { burst(h0.x, 5, h0.z, { n: lowQ() ? 8 : 16, c: 0xffffff, c1: 0xffe080, shape: 'star', speed: 4, life: 0.4, size: 0.1 }); [0, 0.15].forEach(d => later(d, () => ring(h0.x, h0.z, 6 + d * 20, { c: 0xfff0d0, life: 0.6, w: 0.08 }))); light(h0.x, h0.z, 0xfff0d0, 1.4, 0.35); X.shake && X.shake(0.08, 0.15); });
    },
    fx: { shock: false }
  });

  /* 26 七金屬階梯:施放金屬牌得金幣 —— 一架小小的七級梯子,每一級是不同的金屬(鉛灰、錫白、鐵紅、銅橘、汞銀、銀白、金黃);
     發動時一架七色金屬梯子從主角身邊直直立起,從最下面的鉛一級一級往上亮,爬到頂端的金那一級時掉下一枚金幣 */
  D('arLadder', {
    z: '七級分別是鉛錫鐵銅汞銀金的小梯子 → 從主角身邊直直立起、從最下面的鉛一級級往上亮 → 爬到頂端金那一級時掉下一枚金幣',
    c: 0xc0a060, c1: 0xffd060, arrive: 'rise',
    model: () => { const g = group(), rm = M.wood({ c: 0x6a4a30 }); [-1, 1].forEach(sd => g.add(mesh(box('alRail', 0.03, 0.8, 0.03), rm, [sd * 0.12, 0, 0]))); METAL.forEach((m, i) => g.add(mesh(cyl('alRung', 0.02, 0.02, 0.24, 6), solid({ c: m[1], e: 0xffffff, metal: 0.8, rimK: 0.8, I: 1, glow: 0.1 }), [0, -0.33 + i * 0.11, 0], [0, 0, Math.PI / 2]))); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.6; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 1.2, (t) => { const h = heroAt(0, 0.2, 0.7); g.position.set(h.x, lerp(-0.8, 1, ease.out(seg(t, 0, 0.2))) * s / BIG * 1.6, h.z); g.rotation.y = face(); g.scale.setScalar(s * 2.2); g.children.slice(2).forEach((r, i) => r.scale.setScalar(t > 0.2 + i * 0.07 ? 1.5 : 1)); }, { in: 0, out: 0.3 }); }
      METAL.forEach((m, i) => later(0.2 + i * 0.07, () => { const h = heroAt((-0.33 + i * 0.11) * s * 2.2 + 1 * s / BIG * 1.6, 0.2, 0.7); pt({ x: h.x, y: h.y, z: h.z, life: 0.35, c: m[1], c1: m[1], shape: 'star', size: 0.12, I: 1.6 }); }));
      later(0.75, () => { if (!ok()) return; const cn = mesh(cyl('alCoin', 0.12, 0.12, 0.025, 16), M.gold()); const A = heroAt(2.6, 0.2, 0.7); fly(cn, A, heroAt(0.08, 0.6, 0.4), 0.4, 0.5, (q, t, o) => { o.rotation.x = t * 14; o.scale.setScalar(s / BIG * 1.4); }, (B) => burst(B.x, 0.1, B.z, { n: 6, c: 0xfff0a0, c1: 0xc08020, shape: 'star', speed: 1.4, life: 0.3, size: 0.07 }), { face: false }); });
    }
  });

  /* 27 嬗變之輪:施放金屬嬗變後傷害提升 —— 一個黃銅齒輪,齒輪上七個齒各鑲一種金屬的行星符號;
     發動時一個大齒輪在主角背後直立轉動,七個金屬符號依序轉到頂端、一個個從灰變金,最後主角身上一層金色光 */
  const gearG = () => gc('awGear', () => { const s0 = new T.Shape(), n = 14; for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU, r = i % 2 ? 0.34 : 0.4; if (!i) s0.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s0.lineTo(Math.cos(a) * r, Math.sin(a) * r); } const h = new T.Path(); h.absarc(0, 0, 0.18, 0, TAU, true); s0.holes.push(h); const g = new T.ExtrudeGeometry(s0, { depth: 0.05, bevelEnabled: false }); g.center(); return g; });
  D('arWheel', {
    z: '七個齒各鑲一種金屬行星符號的黃銅齒輪 → 大齒輪在主角背後直立轉動、七個符號依序轉到頂端從灰變金 → 主角身上一層金色光',
    c: 0xb09040, c1: 0xffd060, arrive: 'form',
    model: () => { const g = group(mesh(gearG(), M.gold({ c: 0xa08038 }))); METAL.forEach((m, i) => { const a = i / 7 * TAU, f = flat(charT(m[0], m[2], 80), 0.12); f.position.set(Math.cos(a) * 0.27, Math.sin(a) * 0.27, 0.03); g.add(f); }); return g; },
    idle: (g, t) => { faceCam(g); g.rotateZ(t * 0.6); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 1.2, (t) => { const h = heroAt(2.4, -1.2); g.position.copy(h); faceCam(g); g.rotateZ(-ease.inOut(seg(t, 0, 0.9)) * TAU); g.scale.setScalar(s * 1.5); g.children.slice(1).forEach((f, i) => { f.material.color.setHex(t > 0.15 + i * 0.1 ? 0xffd060 : 0x808080); }); }, { out: 0.3 }); }
      METAL.forEach((m, i) => later(0.15 + i * 0.1, () => { const h = heroAt(2.4 + 0.4 * s, -1.2); pt({ x: h.x, y: h.y, z: h.z, life: 0.3, c: 0xffe080, c1: m[1], shape: 'star', size: 0.1, I: 1.6 }); }));
      later(0.95, () => { if (!ok()) return; const au = mesh(cyl('awAura', 0.5, 0.5, 1.6, 18, true), glow({ c: 0xffc030, e: 0xfff0b0, I: 0.6, rim: 0.4, core: 0, flow: 4, ns: 4 })); show(au, 0.6, (t) => { followHero(au, 0.8, 0, 0); au.scale.setScalar(s / BIG); fadeEn(au.material, 0.7 * (1 - seg(t, 0.3, 0.6))); }, { in: 0.1, out: 0 }); });
    }
  });

  /* 28 王水瓶:技能命中時機率讓怪受傷提高 —— 一個方形的厚玻璃瓶,裡面是會冒煙的橘黃色王水;
     發動時王水瓶在怪頭上一潑,橘黃色的酸液濺到怪身上「嘶嘶」冒黃煙,怪腳下被腐蝕出一圈坑坑洞洞的痕跡 */
  D('arAquaRegia', {
    z: '方形厚玻璃瓶裡會冒煙的橘黃王水 → 在怪頭上一潑、橘黃酸液濺到怪身上嘶嘶冒黃煙 → 怪腳下被腐蝕出一圈坑坑洞洞的痕跡',
    c: 0xf0a020, c1: 0xffe080, arrive: 'drop',
    model: () => { const g = group(); g.add(mesh(box('aqB', 0.26, 0.32, 0.26), glass(0xf0e0a0))); g.add(mesh(box('aqL', 0.22, 0.2, 0.22), liquid(0xf09020, 0xffe080), [0, -0.05, 0])); g.add(mesh(cyl('aqN', 0.05, 0.06, 0.1, 8), glass(0xf0e0a0), [0, 0.21, 0])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.7; },
    fire(c) {
      const p = tp(c), s = c.sc, y = p.e ? eh(p.e) : 0.9;
      if (ok()) { const g = this.model(c); atPt(g, 0.7, p, y + 1.3, (t) => { g.rotation.set(0, face(), -ease.out(seg(t, 0, 0.2)) * 2.2); g.scale.setScalar(s * 1.2); }, { out: 0.25 }); }
      later(0.15, () => { burst(p.x, y + 0.9, p.z, { n: lowQ() ? 8 : 16, c: 0xffd060, c1: 0xe06000, shape: 'bubble', speed: 2, life: 0.4, size: 0.07, grav: 6, a: face(), spread: 1.2 }); });
      later(0.3, () => { K.decal(p.x, p.z, 0.9 * s / BIG, 0, { life: 1.1, tint: 0xa08020 }); for (let i = 0; i < (lowQ() ? 5 : 10); i++) later(i * 0.06, () => pt({ x: p.x + rnd(-0.5, 0.5), y: 0.1 + R() * y, z: p.z + rnd(-0.5, 0.5), vy: 1, life: 0.7, c: 0xe8e060, c1: 0x806010, shape: 'smoke', size: 0.1, size1: 0.3, I: 0.6 })); });
    }
  });

  /* 29 賢者之石碎片:施放大招後回血 —— 一片尖尖的紅色晶體碎片(邊緣金色、裡面像有火在流);
     發動時碎片浮在主角頭上,周圍飛來幾塊紅色光片拼回一整顆紅色八面體的賢者之石,石頭一脈動,一圈紅金光回血 */
  D('arStoneShard', {
    z: '邊緣金色、裡面像有火在流的尖紅晶體碎片 → 浮在主角頭上、周圍飛來紅色光片拼回一整顆紅八面體賢者之石 → 石頭一脈動、一圈紅金光回血',
    c: 0xd02030, c1: 0xffd060, arrive: 'form',
    stoneM: () => solid({ c: 0xc01828, e: 0xffa060, h: 0xffffff, metal: 0.3, rimK: 1.2, I: 1.2, vein: 1, vp: 6, ns: 4, glow: 0.3 }),
    model() { return group(mesh(oct('asShard', 0.16, 0), this.stoneM(), null, null, [0.6, 1.6, 0.5])); },
    idle: (g, t) => { g.rotation.y = t * 1.2; },
    fire(c) {
      const s = c.sc;
      if (!ok()) return; const st = mesh(oct('asStone', 0.28, 0), this.stoneM()); show(st, 1.3, (t) => { followHero(st, 2.3, 0, 0); st.rotation.y = t * 2; st.scale.setScalar(s / BIG * 1.4 * (0.35 + ease.out(seg(t, 0.1, 0.5)) * 0.65) * (1 + Math.sin(seg(t, 0.6, 1) * Math.PI * 3) * 0.12)); }, { in: 0.1, out: 0.3 });
      for (let i = 0; i < (lowQ() ? 4 : 8); i++) { if (!ok()) continue; const sh = mesh(oct('asFrag', 0.07, 0), this.stoneM()), a = i / 8 * TAU; show(sh, 0.5, (t) => { const h = heroAt(2.3), q = ease.inQ(t / 0.5), r = lerp(1.5, 0.1, q); sh.position.set(h.x + Math.sin(a) * r, 2.3 + Math.cos(a * 2) * 0.4 * (1 - q), h.z + Math.cos(a) * r); sh.rotation.set(t * 6, t * 4, 0); sh.scale.setScalar(s / BIG * 1.4); }, { in: 0.05, out: 0.05 }); }
      later(0.55, () => { const h0 = heroAt(0); if (ok()) X.pillar(h0.x, h0.z, 0.12, 2.2, { c: 0xff3030, e: 0xffd060, I: 0.45, life: 0.6, grow: 0.08, top: 0.3, core: 0.1 });
        if (ok(2)) { const pts = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + face(); pts.push({ x: h0.x + Math.sin(a) * 1.1, z: h0.z + Math.cos(a) * 1.1, h: 0.5, s: 1 }); } X.spikes(pts, { mat: this.stoneM(), h: 0.45 * s / BIG, r: 0.1, sides: 4, life: 0.8 }); } });
      later(0.6, () => { const h = heroAt(2.3); light(h.x, h.z, 0xff4040, 0.9, 0.35); [0, 0.15].forEach(d => later(d, () => ring(heroAt(0).x, heroAt(0).z, 1.2 + d * 4, { c: 0xff6050, life: 0.5, w: 0.06 }))); for (let i = 0; i < (lowQ() ? 4 : 8); i++) pt({ x: h.x, y: 2.3, z: h.z, cx: heroAt(0).x, cz: heroAt(0).z, radial: 2, vy: -1.5, life: 0.6, c: 0xa0ffb0, c1: 0x30c050, shape: 'dot', size: 0.08, I: 1.6, delay: i * 0.03 }); });
    }
  });

  /* 30 黃金比例尺:身上 50 枚以上金幣時傷害提升 —— 一把黃銅三腳規(兩腳一開一合,刻著黃金比例的刻度);
     發動時地上從主角腳下畫出一條金色的黃金螺線,螺線旁邊一格格黃金矩形依序亮起,最後收在主角身上一道金光 */
  const spiralPts = (n) => { const out = [], phi = 1.618; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 3.5, r = 0.06 * Math.pow(phi, a / (Math.PI / 2)); out.push([Math.cos(a) * r, 0, Math.sin(a) * r]); } return out; };
  D('arGoldRatio', {
    z: '兩腳一開一合、刻黃金比例刻度的黃銅三腳規 → 地上從主角腳下畫出一條金色黃金螺線、旁邊一格格黃金矩形依序亮起 → 收在主角身上一道金光',
    c: 0xd0a040, c1: 0xfff0b0, arrive: 'drop',
    model: () => { const g = group(), gm = M.gold({ c: 0xc09040 }); g.add(mesh(sph('agHinge', 0.04, 10, 8), gm, [0, 0.28, 0])); [-1, 1].forEach(sd => g.add(mesh(cone('agLeg', 0.02, 0.55, 6), gm, [sd * 0.1, 0.02, 0], [Math.PI, 0, sd * 0.35]))); g.add(mesh(cyl('agLeg3', 0.012, 0.012, 0.45, 5), gm, [0, 0.05, 0.08], [0.3, 0, 0])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; g.children[1].rotation.z = 0.35 + Math.sin(t * 2) * 0.15; g.children[2].rotation.z = -0.35 - Math.sin(t * 2) * 0.15; },
    fire(c) {
      const s = c.sc, h0 = heroAt(0), a0 = face();
      if (ok()) { const g = this.model(c); show(g, 1.1, (t) => { followHero(g, 1.8, 0.3, 0.4); g.rotation.y = face(); g.scale.setScalar(s * 1.4); }, { out: 0.3 }); }
      if (ok()) { const sp = mesh(tube('agSpiral', spiralPts(40), 0.035, 5), glow({ c: 0xffd060, e: 0xfff0c0, I: 1.4 })), cnt = sp.geometry.index ? sp.geometry.index.count : 0; sp.geometry.setDrawRange(0, 0);
        show(sp, 1.1, (t) => { sp.position.set(h0.x, 0.06, h0.z); sp.rotation.y = a0; sp.scale.setScalar(s / BIG * 1.2); sp.geometry.setDrawRange(0, Math.floor(cnt * ease.out(seg(t, 0, 0.6)) / 3) * 3); }, { in: 0, out: 0.35 }); }
      const SQ = [0.12, 0.2, 0.32, 0.52, 0.84]; SQ.forEach((w, i) => later(0.1 + i * 0.1, () => { if (!ok()) return; const ls = new T.LineSegments(gc('agSq', () => new T.EdgesGeometry(new T.PlaneGeometry(1, 1))), new T.LineBasicMaterial({ color: 0xffe080, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false })), a = a0 + i * Math.PI / 2, d = w * 0.8 * s / BIG; show(ls, 0.9 - i * 0.08, (t) => { ls.position.set(h0.x + Math.sin(a) * d, 0.07, h0.z + Math.cos(a) * d); ls.rotation.set(-Math.PI / 2, 0, a); ls.scale.setScalar(w * 2 * s / BIG * 1.2); ls.material.opacity = 0.9 * (1 - seg(t, 0.5, 0.9 - i * 0.08)); }, { in: 0.05, out: 0 }); }));
      later(0.85, () => { const h = heroAt(0); bolt(v3(h.x, 0.1, h.z), v3(h.x, 2.2, h.z), { c: 0xfff0b0, w: 0.08, life: 0.3, jag: 0 }); burst(h.x, 1, h.z, { n: lowQ() ? 5 : 10, c: 0xfff0b0, c1: 0xffc040, shape: 'star', speed: 1.5, life: 0.35, size: 0.08 }); });
    }
  });

  /* 這一派用到的生物形狀先丟給背景執行緒算好,第一次觸發不會卡一下 */
  if (typeof setTimeout !== 'undefined') setTimeout(() => { try { if (X.prewarm) X.prewarm([['bird', DOVE_OPT], ['bird', PEL_OPT], ['bird', PHX_OPT]]); } catch (e) { } }, 3500);

  RS.batch7 = Object.keys(SIG).length;
  if (RS.reg) RS.reg();
});
