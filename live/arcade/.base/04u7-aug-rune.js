/* ============================================
   秘儀地城 · 典藏加強:盧恩其餘 37 招(04u7)
   每一招:原本的特效 + 0.7x 依牌名做的主體(照畫)+ 這裡疊上的典藏層。
   共用的是底層(材質、粒子、後製),每招的主體、節奏、爆發方式各自不同。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, A = X.aug, TAU = Math.PI * 2;
  const st = (k) => D.state('aug:' + k);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const GOLD = 0xffc040, HOT = 0xfff0d0, ICE = 0x6ac8ff, FROST = 0xe8f8ff, FIRE = 0xff4a10, EARTH = 0xc08a40, WIND = 0x60e0c0, HOLY = 0xffe08a, DARK = 0x8a40ff, LEAF = 0x7ad050;
  const K = { sunShield: 0.4, nirvana: 0.45, dawnCycle: 0.45, fateSpikes: 0.5, stormSym: 0.5, blizzard: 0.5, windTrail: 0.5, eihwaz: 0.5, whiteHorse: 0.55, earthDomain: 0.55, wealthField: 0.55, othala: 0.55 };
  const runeCircle = (x, z, r, ch, c, e, o) => X.circle(x, z, r, Object.assign({ c, e, I: 1.0, n: 6, k: 2, runes: (ch + ' ').repeat(10), spin: 0.6, life: 1.0, open: 0.15, close: 0.35, rings: 1 }, o || {}));

  /* ᚠ 財富:旋轉的厚金幣子彈,拖金色光尾;撞擊時金屑沿折射方向噴,地上一圈金色鑄印 */
  A.fehu = {
    cast(G, ctx) { const h = X.hero(); runeCircle(h.x, h.z, 1.2, 'ᚠ', 0x8a5a10, GOLD); X.sigil('ᚠ', h.x, 1.8, h.z, { c: 0xc08010, e: HOT, s: 0.9, life: 0.5 }); },
    bullet(b) {
      const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 28), X.solid({ c: 0xd8a020, e: 0xffd060, h: 0xfff8e0, metal: 1, rimK: 1.4, I: 1.5 }));
      const f = X.ofB(b, 1.0), g = new THREE.Group(); g.add(coin);
      X.put(g, 2, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } g.position.copy(p); coin.rotation.set(Math.PI / 2, t * 18, 0); });
      X.trail(() => { const p = f(); return p; }, { w: 0.2, c: 0xd08a10, core: HOT, I: 1.8, dur: 0.18, life: 2, cw: 7, fill: 0.6, n: 14 });
    },
    end(b) { X.burst(b.x, 1, b.z, { n: 14, speed: 5, c: HOT, c1: 0xc08010, I: 1.8, size: 0.06, shape: 'ring', life: 0.45, grav: -10, drag: 1 }); X.stamp('ᚠ', b.x, b.z, 0.7, { c: 0xc08010, e: HOT, life: 0.7 }); },
    hit(e) { X.burst(e.x, X.eh(e), e.z, { n: 10, speed: 4, c: 0xfff0b0, c1: 0xc08010, I: 1.8, size: 0.05, shape: 'spark', stretch: 1.2, life: 0.3, drag: 2 }); }
  };

  /* ᛃ 收穫:麥穗符先埋進地面(金色雙弧緩緩呼吸);踩中時荊棘爆長、綠毒刺脈動 */
  A.jera = {
    zone(z) {
      const s = st('jera');
      if (!s.trap) { s.trap = 1; X.stamp('ᛃ', z.x, z.z, 0.9, { c: 0x7a8a20, e: 0xe0f080, life: Math.min(6, z.life || 6), grow: 0.05, I: 1.1 }); X.ground(z.x, z.z, 1.3, 2, { c: 0x8aa030, e: 0xf0ff90, d: 0x0a0a02, I: 0.6, life: Math.min(6, z.life || 6), hold: 0.9 }); return; }
      s.trap = 0;
      const pts = X.circlePts(z.x, z.z, 0.9, 9, Math.random()).concat(X.circlePts(z.x, z.z, 0.4, 5));
      X.spikes(pts, { c: 0x3a5a20, e: 0xa0ff40, h: 0.8, r: 0.07, sides: 4, life: z.life || 3, step: 0.02, vein: 1.4, dust: 0x5a8a30 });
      X.ground(z.x, z.z, 1.7, 4, { c: 0x5a9a20, e: 0xd0ff70, d: 0x020600, I: 0.8, life: z.life || 3, hold: 0.8 });
    },
    tick(z) { X.ring(z.x, 0.4, z.z, { n: 10, speed: 2, c: 0xd0ff60, c1: 0x2a6a10, I: 2.2, size: 0.05, shape: 'spark', stretch: 1, life: 0.35, drag: 2 }); },
    hit(e) { X.mark(e, 'ᛃ', { c: 0x6a9a20, e: 0xe0ff80, life: 1.2 }); }
  };

  /* ᛟ 領土:四角石界碑立在領域四角,石面符紋慢慢亮,邊界織成一圈護壁;到期界碑沉回地面 */
  A.othala = {
    zone(z) {
      const R = z.r || 2.8, life = z.life || 5;
      X.circle(z.x, z.z, R, { c: 0x6a4a20, e: 0xffe0a0, I: 0.9, n: 4, k: 1, runes: 'ᛟᛟᛟᛟᛟᛟᛟᛟᛟᛟᛟᛟ', spin: 0.12, life, open: 0.4, close: 0.6, rings: 2 });
      const stoneM = X.solid({ c: 0x6a6258, e: 0xffc060, h: 0xfff0d0, metal: 0.1, rimK: 1, I: 1, vein: 1.2, ns: 5 });
      const g = new THREE.Group();
      const stones = X.circlePts(z.x, z.z, R, 4, Math.PI / 4).map(p => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.5, 0.3), stoneM); m.geometry.translate(0, 0.75, 0); m.position.set(p.x, -1.6, p.z); m.lookAt(z.x, 0, z.z); g.add(m); return m; });
      X.put(g, life, (k, t) => { const up = X.ease.back(X.seg(t, 0, 0.35)), dn = X.seg(t, life - 0.5, life); stones.forEach((m, i) => { m.position.y = -1.6 * (1 - up) - 1.6 * dn + 0.02 * Math.sin(t * 3 + i); }); stoneM.uniforms.uVein.value = 0.6 + 0.8 * X.seg(t, 0, 2); });
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.4, 48, 1, true), X.energy({ c: 0xa07020, e: 0xffe8b0, I: 0.4, rim: 0.8, core: 0.25, flow: -1.5, ns: 3, band: 0.8 }));
      wall.geometry.translate(0, 0.7, 0); wall.position.set(z.x, 0, z.z);
      X.put(wall, life, (k, t) => { wall.material.uniforms.uA.value = Math.min(1, t / 0.4) * (1 - X.seg(t, life - 0.5, life)); wall.scale.y = X.ease.out(X.seg(t, 0.1, 0.5)); });
    },
    hit(e) { X.p({ x: e.x, y: X.eh(e), z: e.z, life: 0.2, c: HOT, c1: GOLD, I: 2, size: 0.7, size1: 0.2, shape: 'star' }); }
  };

  /* ᚺ 冰雹:三顆有冰晶核心的冰雹從天而降,一顆比一顆大;第三顆砸出裂冰地面 */
  A.hagalaz = {
    cast(G, ctx) {
      const f = X.front(G, ctx, 3.2), es = X.nearest(f.x, f.z, 1, 4), c = es[0] ? { x: es[0].x, z: es[0].z } : f;
      const s = st('hagalaz'); s.n = 0; s.c = c;
      runeCircle(c.x, c.z, 1.6, 'ᚺ', 0x2a6aa0, FROST, { life: 1.3, spin: 1 });
      [0.37, 0.65 - 0.28 + 0.28, 0.93].forEach((tt, i) => {
        const sc = 0.22 + i * 0.12, drop = 0.28;
        X.later(Math.max(0, tt - drop), () => {
          const m = new THREE.Mesh(new THREE.IcosahedronGeometry(sc, 0), X.solid({ c: 0x7ab0d8, e: 0xc8f0ff, h: 0xffffff, metal: 0.3, rimK: 2.2, I: 1.2, a: 0.85 }));
          const from = V3(c.x + 1.2, 7, c.z - 1), to = V3(c.x, 0.3, c.z);
          X.put(m, drop, (k) => { m.position.copy(from).lerp(to, X.ease.in(k)); m.rotation.set(k * 8, k * 6, 0); });
          X.trail((t) => (t < drop ? from.clone().lerp(to, X.ease.in(t / drop)) : null), { w: sc * 0.8, c: 0x3a8adf, core: FROST, I: 1.6, dur: 0.12, life: drop + 0.2, cw: 6, n: 12 });
          X.later(drop, () => {
            X.burst(c.x, 0.3, c.z, { n: 10 + i * 8, speed: 3 + i * 1.5, el: 0.8, c: FROST, c1: ICE, I: 2.2, size: 0.07 + i * 0.03, shape: 'shard', life: 0.6, grav: -12, drag: 0.5 });
            X.shock(c.x, c.z, 1 + i * 0.6, { c: ICE, e: FROST, I: 1.2 + i * 0.3, life: 0.3 + i * 0.1, w: 0.08, dist: i === 2 });
            if (i === 2) { X.ground(c.x, c.z, 1.6, 1, { c: 0x5ab0ff, e: FROST, d: 0x0a1a2a, I: 1.2, life: 1.6, hold: 0.5 }); X.shake(0.15); }
          });
        });
      });
    }
  };

  /* ᛁ 冰:冰稜鏡展開 → 一道銳利霜白射線(條帶 + 晶片),依實際方向掃過;穿過處留霜 */
  A.isa = {
    cast(G, ctx) {
      const f = X.front(G, ctx, 0.8), a0 = f.a;
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), X.solid({ c: 0x8ac8f0, e: FROST, metal: 0.3, rimK: 2.4, I: 1.4, a: 0.85 }));
      X.put(prism, 1.1, (k, t) => { const h = X.hero(); prism.position.set(h.x + Math.sin(a0) * 0.7, 1.1, h.z + Math.cos(a0) * 0.7); prism.rotation.set(t * 3, t * 5, 0); prism.scale.setScalar(X.ease.back(X.seg(t, 0, 0.12)) * (1 - X.seg(t, 0.95, 1.1))); });
      const m = X.ribbonMat({ c: 0x4aa8ff, core: 0xffffff, I: 2.2, flow: 8, ns: 7, cw: 9, fill: 0.9, soft: 0.6 }), beam = X.strip(2, m);
      /* 3.68.0:寒冰射線跟著真的光束走(3.62.0 起光束會自動轉向扇形裡最近的怪、碰牆變短):
         讀那一條光束判定區的角度與長度;找不到才照原本左右擺 */
      let bz = null;
      X.put(beam, 1.05, (k, t) => {
        const GG = ArcVfx.G;
        if (!bz && GG && GG.zones) for (let i = GG.zones.length - 1; i >= 0; i--) { const zz = GG.zones[i]; if (zz && zz.cast === 'beam' && zz.life > 0 && zz.ang != null) { bz = zz; break; } }
        const live = bz && bz.life > 0, h = X.hero(), sw = Math.sin(t / 1.0 * Math.PI * 2) * 0.55, a = live ? bz.ang : a0 + sw, L = live ? Math.max(1.2, (bz.len || 9) - 0.3) : 6.5;
        const p0 = V3(h.x + Math.sin(a) * 0.8, 1.05, h.z + Math.cos(a) * 0.8), p1 = V3(h.x + Math.sin(a) * L, 0.7, h.z + Math.cos(a) * L);
        const cam = ArcVfx.G && ArcVfx.G.camera; if (!cam) return;
        const d = p1.clone().sub(p0), sd = d.cross(cam.position.clone().sub(p0)).normalize().multiplyScalar(0.16);
        beam.set([[p1.x + sd.x, p1.y + sd.y, p1.z + sd.z, p1.x - sd.x, p1.y - sd.y, p1.z - sd.z], [p0.x + sd.x, p0.y + sd.y, p0.z + sd.z, p0.x - sd.x, p0.y - sd.y, p0.z - sd.z]]);
        m.uniforms.uA.value = Math.min(1, t / 0.06) * (1 - X.seg(t, 0.9, 1.05));
        if (Math.random() < 0.9 * X.q()) { const q = Math.random(); X.p({ x: p0.x + (p1.x - p0.x) * q, y: 0.9, z: p0.z + (p1.z - p0.z) * q, vx: (Math.random() - 0.5), vy: 0.5, vz: (Math.random() - 0.5), life: 0.5, c: 0xffffff, c1: ICE, I: 2.4, size: 0.06, shape: 'shard' }); }
      });
    },
    hit(e) { X.p({ x: e.x, y: X.eh(e), z: e.z, life: 0.2, c: FROST, c1: ICE, I: 1.8, size: 0.6, size1: 0.2, shape: 'star' }); X.ring(e.x, 0.2, e.z, { n: 6, speed: 1.4, c: FROST, c1: ICE, I: 1.6, size: 0.06, shape: 'shard', life: 0.4, vy: 0.5 }); }
  };

  /* ᚾ 匱乏:缺口符文束縛目標,枯枝(暗紫條帶)交叉爬上,五秒內印記越縮越緊,結束時由內向外碎裂 */
  A.nauthiz = {
    zone(z) {
      const life = z.life || 5;
      const ring = X.circleMat({ c: 0x4a1a6a, e: 0xd0a0ff, I: 1.0, n: 2, k: 1, rings: 1, runes: 'ᚾᚾᚾᚾᚾᚾᚾᚾᚾᚾ', spin: 1.2, rad: 0 }), rm = new THREE.Mesh(X.plane(), ring);
      X.put(rm, life, (k, t) => { const G = ArcVfx.G, e = z.tg || (G && G.enemies.find(q => Math.hypot(q.x - z.x, q.z - z.z) < 1.2)); const px = e && e.hp > 0 ? e.x : z.x, pz = e && e.hp > 0 ? e.z : z.z; rm.position.set(px, 0.1, pz); const r = 1.6 - 0.9 * k; rm.scale.set(r * 2, 1, r * 2); ring.uniforms.uRev.value = X.seg(t, 0, 0.2); ring.uniforms.uOut.value = X.seg(t, life - 0.2, life); });
      for (let i = 0; i < 2; i++) X.trail((t) => { if (t > life) return null; const an = i * Math.PI + t * 2.2, r = 0.55, h = (t * 0.6) % 1.4; return V3(z.x + Math.sin(an) * r, 0.2 + h, z.z + Math.cos(an) * r); }, { w: 0.05, c: 0x3a1a50, core: 0xb080ff, I: 1.6, dur: 0.6, life, cw: 10, fill: 0.8, n: 20 });
      X.later(life - 0.05, () => { X.burst(z.x, 0.8, z.z, { n: 30, speed: 5, el: 0.5, elS: 1.2, c: 0xd8b0ff, c1: 0x3a0a60, I: 2.6, size: 0.08, shape: 'shard', life: 0.6, drag: 1.2 }); X.shock(z.x, z.z, 1.8, { c: DARK, e: 0xe0c8ff, I: 1.6, life: 0.35, w: 0.08 }); });
    },
    zap(x1, y1, z1, x2, y2, z2) { X.bolt(V3(x1, Math.max(0.8, y1), z1), V3(x2, Math.max(0.8, y2), z2), { life: 0.25, w: 0.07, branches: 2, c: 0x7a30c0, core: 0xf0e0ff, I: 2.2, jag: 0.4 }); }
  };

  /* ᚦ 巨人:半透明巨人石臂從空中砸下的預示,一列岩刺沿方向逐節頂出,收尾落石塵 */
  A.thurisaz = {
    cast(G, ctx) {
      const f = X.front(G, ctx, 0); const pts = X.line(f.hx, f.hz, f.a, 5.2, 9).map((p, i) => Object.assign(p, { d: 0.02 + i * 0.03, s: 1 + i * 0.06 }));
      X.spikes(pts, { c: 0x5a5048, e: 0xff9a40, h: 1.3, r: 0.24, life: 1.0, vein: 0.9 });
      const fist = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 1.1), X.energy({ c: 0x8a6a40, e: 0xffd090, I: 0.8, rim: 1.4, core: 0.2, flow: 2 }));
      const tgt = X.at(f.hx, f.hz, f.a, 2.2);
      X.put(fist, 0.3, (k) => { fist.position.set(tgt.x, 4 - 3.3 * X.ease.in(Math.min(1, k * 1.4)), tgt.z); fist.rotation.y = f.a; fist.material.uniforms.uA.value = 1 - X.seg(k, 0.7, 1); });
      X.later(0.08, () => { X.shock(tgt.x, tgt.z, 2.2, { c: EARTH, e: HOT, I: 1.4, life: 0.4, w: 0.08, ds: 1.2 }); X.shake(0.18); X.sigil('ᚦ', tgt.x, 1.8, tgt.z, { c: 0x8a5a20, e: HOT, s: 1.1, life: 0.6 }); });
      const dust = new THREE.Group(); X.put(dust, 0.9, (k) => { if (k < 0.5) return; const q = X.at(f.hx, f.hz, f.a, Math.random() * 5.2); X.p({ x: q.x, y: 1.5, z: q.z, vx: 0, vy: -2, vz: 0, life: 0.5, c: 0x8a7a68, c1: 0x2a2018, I: 0.7, size: 0.08, shape: 'shard', grav: -6 }); });
    },
    hit(e) { X.mark(e, '✦', { c: 0xffa040, e: HOT, life: 0.6, s: 0.4 }); }
  };

  /* ᛈ 命運之杯:翻轉的杯口湧出符文星點,抽中的那張符文在杯上亮一下(之後接那張牌自己的演出) */
  A.perthro = {
    cast(G, ctx) {
      const h = X.hero();
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.14, 0.45, 16, 1, true), X.solid({ c: 0x6a4a20, e: GOLD, metal: 0.9, rimK: 1.4, I: 1.2, side: THREE.DoubleSide }));
      X.put(cup, 0.7, (k, t) => { cup.position.set(h.x, 2 + 0.2 * k, h.z); cup.rotation.z = Math.PI * X.ease.inOut(X.seg(t, 0, 0.3)); cup.material.uniforms.uA.value = 1 - X.seg(k, 0.75, 1); });
      X.later(0.25, () => { X.burst(h.x, 1.8, h.z, { n: 18, speed: 2, el: -0.6, elS: 0.8, c: HOT, c1: GOLD, I: 2.6, size: 0.1, shape: 'rune', life: 0.6, grav: -4, drag: 1 }); X.sigil('ᛈ', h.x, 2.6, h.z, { c: 0xa07020, e: HOT, s: 0.9, life: 0.5 }); });
    }
  };

  /* ᚢ 野牛:半透明公牛(雙角 + 身形能量殼)貼著衝撞方向成形,牛蹄拖痕,兩側掀起窄石浪 */
  A.uruz = {
    cast(G, ctx) {
      const s = st('uruz'), h = X.hero(), a = X.aim(G, ctx); s.sx = h.x; s.sz = h.z; s.a = a;
      const g = new THREE.Group(), m = X.energy({ c: 0x8a5020, e: 0xffd090, I: 0.9, rim: 1.6, core: 0.25, flow: 4 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), m); body.scale.set(0.9, 0.8, 1.4); body.position.y = 0.9; g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), m); head.position.set(0, 1.0, 0.85); g.add(head);
      [-1, 1].forEach(sd => { const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.7, 6), X.solid({ c: 0xe0d0b0, e: 0xffe0a0, metal: 0.4, rimK: 1.6, I: 1.3 })); horn.position.set(sd * 0.3, 1.25, 0.95); horn.rotation.set(0.6, 0, sd * -1.1); g.add(horn); });
      X.put(g, 0.55, (k, t) => { const p = X.hero(); g.position.set(p.x, 0, p.z); g.rotation.y = a; m.uniforms.uA.value = Math.min(1, t / 0.08) * (1 - X.seg(k, 0.6, 1)); g.scale.setScalar(1.3); if (Math.random() < 0.6) X.p({ x: p.x, y: 0.1, z: p.z, vx: -Math.sin(a) * 2, vy: 1, vz: -Math.cos(a) * 2, life: 0.6, c: 0x9a8268, c1: 0x2a2018, I: 0.6, size: 0.3, size1: 0.8, shape: 'smoke' }); });
      X.later(0.2, () => {
        const p = X.hero(), L = Math.max(2, Math.hypot(p.x - s.sx, p.z - s.sz));
        X.ground((s.sx + p.x) / 2, (s.sz + p.z) / 2, 0.5, 0, { h: L + 0.6, rot: a, c: 0xa06020, e: 0xffc080, d: 0x100804, I: 1, life: 1.2, hold: 0.4 });
        for (const sd of [-1, 1]) { const pts = X.line(s.sx + Math.cos(a) * sd * 0.9, s.sz - Math.sin(a) * sd * 0.9, a, L, 7); X.spikes(pts, { c: 0x6a5a48, e: 0xffa050, h: 0.55, r: 0.16, life: 0.7, step: 0.02 }); }
        X.shock(p.x, p.z, 1.6, { c: EARTH, e: HOT, I: 1.2, life: 0.35, w: 0.09, dist: false });
      });
    },
    hit(e) { X.burst(e.x, X.eh(e), e.z, { n: 10, speed: 4, c: HOT, c1: EARTH, I: 2.6, size: 0.05, shape: 'spark', stretch: 1.2, life: 0.3, drag: 2 }); }
  };

  /* ᚲ 火炬:火炬聚成燃芯火球(熔岩核心 + 火焰殼),命中後裂成三顆清楚可數的小火球,各自拖火尾 */
  A.kenaz = {
    cast(G, ctx) { const h = X.hero(); X.gather(h.x, 1, h.z, 1.4, { n: 24, c: HOT, c1: FIRE, I: 2.6, size: 0.04, shape: 'spark', life: 0.18, swirl: 3 }); X.sigil('ᚲ', h.x, 1.9, h.z, { c: 0xc04010, e: HOT, s: 0.9, life: 0.5 }); },
    bullet(b) {
      const small = (b.r || 0.3) < 0.31 && st('kenaz').split;
      X.orb(X.ofB(b), { r: small ? 0.17 : 0.3, c: FIRE, e: 0xffd080, I: 1.4, spark: 0.9, sparkShape: 'ember', tw: small ? 0.14 : 0.26, tI: 1.8, life: 1.7 });
      X.heat(b.x, b.z, 0.4, 1.4, 0.4, 0.6);
    },
    end(b) { const s = st('kenaz'); s.split = 1; X.later(0.6, () => { s.split = 0; }); X.burst(b.x, 0.9, b.z, { n: 18, speed: 5, c: HOT, c1: FIRE, I: 3, size: 0.06, shape: 'ember', life: 0.45, grav: -6, drag: 1.5 }); X.shock(b.x, b.z, 1.1, { c: FIRE, e: HOT, I: 1.4, life: 0.3, w: 0.1, dist: false }); X.ground(b.x, b.z, 0.6, 0, { c: FIRE, e: HOT, d: 0x100402, I: 1.4, life: 1, hold: 0.4 }); }
  };

  /* ᛉ 保護:鹿角狀符文連成前方實體石木屏障(石板 + 木紋能量牆),子彈打到才在碰點泛起波紋 */
  A.algiz = {
    zone(z) {
      const life = z.life || 4, h = X.hero(), a = Math.atan2(z.x - h.x, z.z - h.z);
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.0, 1, 1), X.energy({ c: 0x3a8a60, e: 0xd0ffe0, I: 0.6, rim: 0.6, core: 0.4, flow: -1, ns: 3, band: 1 }));
      wall.position.set(z.x, 1.0, z.z); wall.rotation.y = a;
      X.put(wall, life, (k, t) => { wall.scale.y = X.ease.back(X.seg(t, 0, 0.25)) * (1 - X.seg(t, life - 0.3, life)); wall.material.uniforms.uI.value = 0.6 + 0.2 * Math.sin(t * 3); });
      const pts = []; for (let i = -3; i <= 3; i++) pts.push(Object.assign(X.at(z.x, z.z, a, 0, i * 0.55), { h: 1.2 + (3 - Math.abs(i)) * 0.15, d: 0.02 * Math.abs(i) }));
      X.spikes(pts, { c: 0x5a6a50, e: 0x90ffb0, h: 1.1, r: 0.12, sides: 4, life, vein: 1 });
      X.sigil('ᛉ', z.x, 2.4, z.z, { c: 0x2a8a50, e: 0xe0ffe8, s: 1.2, life: 0.8 });
    },
    hit(e) { X.ring(e.x, X.eh(e), e.z, { n: 8, speed: 2.5, c: 0xd0ffe0, c1: 0x2a8a50, I: 2, size: 0.05, shape: 'spark', life: 0.3 }); }
  };

  /* ᛋ 太陽:三顆有日冕的小太陽繞身(各自一圈旋轉的日輪),命中時那一顆拖著火尾脫軌撞過去 */
  A.sowilo = {
    cast(G, ctx) {
      const s = st('sowilo'); s.n = 0;
      const g = new THREE.Group(), suns = [0, 1, 2].map(i => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), X.energy({ c: 0xff7a10, e: 0xfff0b0, I: 1.6, rim: 1.0, core: 1.0, flow: 3 })); g.add(m); return m; });
      X.put(g, 3.1, (k, t) => { const h = X.hero(); suns.forEach((m, i) => { const an = t * 3 + i * TAU / 3; m.position.set(h.x + Math.sin(an) * 1.3, 1.0 + 0.15 * Math.sin(t * 5 + i), h.z + Math.cos(an) * 1.3); m.visible = i >= s.n; }); });
      for (let i = 0; i < 3; i++) X.trail(() => { const m = suns[i]; return m.visible ? m.position.clone() : null; }, { w: 0.13, c: FIRE, core: HOT, I: 1.6, dur: 0.25, life: 3.1, cw: 6, n: 14 });
    },
    hit(e) { const s = st('sowilo'); s.n = Math.min(3, (s.n || 0) + 1); X.burst(e.x, X.eh(e), e.z, { n: 16, speed: 4.5, c: HOT, c1: FIRE, I: 3, size: 0.06, shape: 'ember', life: 0.4, drag: 1.5 }); X.shock(e.x, e.z, 1.0, { c: FIRE, e: HOT, I: 1.4, life: 0.28, w: 0.1, dist: false }); X.stamp('ᛋ', e.x, e.z, 0.5, { c: 0xc04010, e: HOT, life: 0.5 }); }
  };

  /* ᚨ 信使:風羽聚向前方(0.35 秒蓄力),噴出一道可見方向的壓縮風波(弧形氣流條帶 + 沙塵) */
  A.ansuz = {
    cast(G, ctx) { const f = X.front(G, ctx, 1); X.gather(f.x, 1, f.z, 1.6, { n: 26, c: 0xe8fff8, c1: WIND, I: 2, size: 0.14, size1: 0.06, shape: 'feather', life: 0.33, swirl: 2, stretch: 0.6 }); X.sigil('ᚨ', f.x, 1.8, f.z, { c: 0x20a080, e: 0xe8fff8, s: 0.9, life: 0.4 }); },
    bullet(b) {
      const a = Math.atan2(b.vx, b.vz), W = (b.r || 1.4) * 1.6, f = X.ofB(b, 0.8);
      const geo = new THREE.TorusGeometry(W, 0.12, 6, 28, Math.PI * 0.7); geo.rotateX(Math.PI / 2); geo.rotateY(Math.PI * 0.65);
      const m = X.energy({ c: WIND, e: 0xf0fff8, I: 1, rim: 1, core: 0.6, flow: 8, ns: 4 }), arc = new THREE.Mesh(geo, m);
      X.put(arc, 0.9, (k, t) => { const p = f(); if (!p) { arc.visible = false; return; } arc.position.copy(p).add(V3(-Math.sin(a) * W * 0.8, 0, -Math.cos(a) * W * 0.8)); arc.rotation.y = a; arc.scale.setScalar(0.7 + k * 0.6); });
      X.put(new THREE.Group(), 0.9, () => { const p = f(); if (!p) return; for (let i = 0; i < Math.round(3 * X.q()); i++) X.p({ x: p.x + (Math.random() - 0.5) * W, y: 0.3, z: p.z + (Math.random() - 0.5) * W, vx: Math.sin(a) * 4, vy: 0.6, vz: Math.cos(a) * 4, life: 0.5, c: 0xc8b898, c1: 0x5a4a38, I: 0.5, size: 0.25, size1: 0.6, shape: 'smoke', drag: 1.5 }); });
    },
    hit(e) { X.burst(e.x, X.eh(e), e.z, { n: 8, speed: 3, c: 0xf0fff8, c1: WIND, I: 2, size: 0.13, size1: 0.06, shape: 'feather', life: 0.5, drag: 1.5, turb: 0.4 }); }
  };

  /* ᚱ 旅行:鞋底流光 + 方向性足跡(輪印),整段加速期間低亮 */
  A.raidho = {
    cast(G, ctx) {
      const h0 = X.hero(), a0 = X.aim(G, ctx);
      X.sigil('ᚱ', h0.x, 1.8, h0.z, { c: 0x2a8ab0, e: 0xe0f8ff, s: 0.8, life: 0.5, follow: () => X.hero() });
      X.circle(h0.x, h0.z, 0.9, { c: 0x1a6a90, e: 0xe0f8ff, I: 0.9, n: 8, k: 3, runes: 'ᚱᚱᚱᚱᚱᚱᚱᚱᚱᚱ', spin: 3, life: 0.7, rings: 1 });
      for (let i = 0; i < X.n(14); i++) { const sd = (Math.random() - 0.5) * 1.4; const q = X.at(h0.x, h0.z, a0, 0.3, sd); X.p({ x: q.x, y: 0.2 + Math.random() * 1.2, z: q.z, vx: -Math.sin(a0) * 5, vy: 0, vz: -Math.cos(a0) * 5, life: 0.35, c: 0xe0f8ff, c1: 0x2a8ab0, I: 2, size: 0.05, shape: 'spark', stretch: 2.5, drag: 1 }); }
      let last = null, n = 0;
      X.put(new THREE.Group(), 3, (k, t) => {
        const h = X.hero();
        if (!last || Math.hypot(h.x - last.x, h.z - last.z) > 0.55) { const sd = (n++ % 2) ? 1 : -1, a = last ? Math.atan2(h.x - last.x, h.z - last.z) : h.a; X.stamp('ᚱ', h.x + Math.cos(a) * sd * 0.15, h.z - Math.sin(a) * sd * 0.15, 0.22, { c: 0x2a8ab0, e: 0xe0f8ff, life: 0.9, rot: a + Math.PI, I: 1.4 }); last = { x: h.x, z: h.z }; }
        if (Math.random() < 0.5 * X.q()) X.p({ x: h.x, y: 0.1, z: h.z, vx: 0, vy: 0.3, vz: 0, life: 0.4, c: 0xe0f8ff, c1: 0x2a8ab0, I: 2, size: 0.05, shape: 'spark' });
      });
      X.trail(() => { const h = X.hero(); return V3(h.x, 0.25, h.z); }, { w: 0.14, c: 0x2a8ab0, core: 0xe0f8ff, I: 1.4, dur: 0.35, life: 3, cw: 6, fill: 0.6, n: 20 });
    }
  };

  /* ᚷ 禮物:交叉的雙環勾索(實體鏈條)真的連到被拉的怪,回收時拉緊 */
  A.gebo = {
    zap(x1, y1, z1, x2, y2, z2) {
      const G = ArcVfx.G, e = X.nearest(x2, z2, 1, 1.5)[0];
      X.chain(() => { const h = X.hero(); return V3(h.x, 1, h.z); }, () => (e && e.hp > 0 ? V3(e.x, X.eh(e), e.z) : V3(x2, 0.9, z2)), { life: 0.55, n: 16, c: 0x8a7050, e: GOLD, sag: 0.15 });
      X.sigil('ᚷ', x2, 2, z2, { c: 0xa07020, e: HOT, s: 0.8, life: 0.5 });
      [0, 1].forEach(i => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.04, 6, 24), X.energy({ c: GOLD, e: HOT, I: 1.6, core: 0.8, rim: 0.8 })); X.put(r, 0.5, (k) => { const p = e && e.hp > 0 ? e : { x: x2, z: z2 }; r.position.set(p.x, 1, p.z); r.rotation.set(i ? 0.8 : -0.8, k * 6, 0); r.scale.setScalar(1.4 - 0.6 * k); r.material.uniforms.uA.value = 1 - X.seg(k, 0.7, 1); }); });
    }
  };

  /* ᚹ 快樂:金色旋律(音符形光點 + 小羽片)灑出去,受影響的怪頭頂冒迷思圖記 */
  A.wunjo = {
    slash(o) {
      const h = X.hero(), a = o && o.ang != null ? o.ang : h.a;
      for (let i = 0; i < X.n(20); i++) { const an = a + (Math.random() - 0.5) * 1.6, sp = 3 + Math.random() * 3; X.p({ x: h.x, y: 1.2, z: h.z, vx: Math.sin(an) * sp, vy: 0.8, vz: Math.cos(an) * sp, life: 0.8, c: 0xfff0b0, c1: 0xff9ad0, I: 2.4, size: 0.12, size1: 0.08, shape: i % 2 ? 'star' : 'feather', drag: 1.8, turb: 0.5 }); }
      X.trail((t) => (t < 0.6 ? V3(h.x + Math.sin(a) * t * 7, 1.2 + Math.sin(t * 20) * 0.25, h.z + Math.cos(a) * t * 7) : null), { w: 0.06, c: 0xffa0d0, core: HOT, I: 1.8, dur: 0.3, life: 0.8, cw: 10, n: 16 });
      X.sigil('ᚹ', h.x, 1.9, h.z, { c: 0xd07090, e: HOT, s: 0.8, life: 0.5 });
    },
    hit(e) { X.mark(e, '♪', { c: 0xffa0d0, e: HOT, life: 1.5, s: 0.5 }); }
  };

  /* ᛗ 人類:分身由地面凝成 —— 石雕輪廓(能量殼人形)+ 符文骨架線,消失時剝落成符文 */
  A.mannaz = {
    cast(G, ctx) {
      const d = (G.decoys || [])[G.decoys ? G.decoys.length - 1 : 0];
      const x = d ? d.x : X.hero().x + 1, z = d ? d.z : X.hero().z;
      const g = new THREE.Group(), m = X.energy({ c: 0x8a8070, e: 0xffe8c0, I: 0.7, rim: 1.8, core: 0.15, flow: -2, ns: 3, band: 0.8 });
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.28, 0.6, 4, 12) : new THREE.CylinderGeometry(0.28, 0.25, 0.9, 12), m); torso.position.y = 0.85; g.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), m); head.position.y = 1.5; g.add(head);
      let dd = null; g.position.set(x, 0, z);
      X.put(g, 3.2, (k, t) => { if (!dd && G.decoys && G.decoys.length) dd = G.decoys[G.decoys.length - 1]; const live = dd && G.decoys.indexOf(dd) >= 0; if (live) g.position.set(dd.x, 0, dd.z); else if (t > 0.3) m.uniforms.uDis.value = Math.min(1, m.uniforms.uDis.value + 0.04); g.scale.setScalar(1.25); g.scale.y = 1.25 * X.ease.out(X.seg(t, 0, 0.3)); });
      X.ringRise(x, z, 0.6, { n: 20, c: 0xffe8c0, c1: 0x8a7050, I: 2, size: 0.1, shape: 'rune', up: 1.4, life: 0.8 });
      runeCircle(x, z, 0.9, 'ᛗ', 0x6a5a40, 0xffe8c0, { life: 1.2 });
    }
  };

  /* ᛇ 紅豆杉:暗紫生命絲線收進根部,一次向外刺出根冠波(暗紫根刺一圈),能量光點回到玩家 */
  A.eihwaz = {
    cast(G, ctx) {
      const h = X.hero();
      X.gather(h.x, 1, h.z, 2.6, { n: 26, c: 0xd0a0ff, c1: 0x5a1a80, I: 2.2, size: 0.04, shape: 'spark', life: 0.25, swirl: 2 });
      X.spikes(X.circlePts(h.x, h.z, 1.4, 12).concat(X.circlePts(h.x, h.z, 2.2, 16, 0.2)).map((p, i) => Object.assign(p, { d: i < 12 ? 0.05 : 0.11 })), { c: 0x3a2048, e: 0xc070ff, h: 0.9, r: 0.1, sides: 4, life: 0.8, vein: 1.4, dust: 0x5a3a70 });
      X.shock(h.x, h.z, 2.6, { c: DARK, e: 0xe0c0ff, I: 1.4, life: 0.4, w: 0.08, ds: 1 });
      X.later(0.3, () => X.toHero(h.x, 0.5, h.z, { n: 8, jit: 4, c: 0x6a8aff, e: 0xe8f0ff, I: 2.2 }));
      X.sigil('ᛇ', h.x, 2, h.z, { c: 0x6a2aa0, e: 0xe8d8ff, s: 0.9, life: 0.5 });
    }
  };

  /* ᛖ 馬:起點與終點各一個白馬光影,中間一道奔馬輪廓的殘影;終點蹄塵 */
  A.ehwaz = {
    cast(G, ctx) {
      const s = st('ehwaz'), h = X.hero(), a = X.aim(G, ctx); s.sx = h.x; s.sz = h.z;
      X.later(0.06, () => {
        const p = X.hero(), L = Math.hypot(p.x - s.sx, p.z - s.sz) > 1 ? 1 : 0, e = L ? p : X.at(s.sx, s.sz, a, 4);
        X.trail((t) => (t < 0.18 ? V3(s.sx + (e.x - s.sx) * t / 0.18, 1 + Math.sin(t / 0.18 * Math.PI) * 0.7, s.sz + (e.z - s.sz) * t / 0.18) : null), { w: 0.35, c: 0xa8c0ff, core: 0xffffff, I: 1.8, dur: 0.2, life: 0.5, cw: 5, fill: 0.7, n: 16 });
        [s, e].forEach((q, i) => { X.sigil('ᛖ', q.x != null ? q.x : q.sx, 1.4, q.z != null ? q.z : q.sz, { c: 0x6a80c0, e: 0xffffff, s: 1, life: 0.6 }); });
        X.ring(e.x, 0.1, e.z, { n: 12, speed: 2, c: 0xd8d0c0, c1: 0x5a5048, I: 0.8, size: 0.3, size1: 0.7, shape: 'smoke', life: 0.6, vy: 0.3 });
        X.shock(e.x, e.z, 1.0, { c: 0xa8c0ff, e: 0xffffff, I: 1.2, life: 0.3, w: 0.1, dist: false });
      });
    }
  };

  /* ᛒ 樺樹:雙芽嫩枝從腳邊往上舒展(綠色條帶捲上),葉脈光絲回到角色,花瓣散開 */
  A.berkano = {
    cast(G, ctx) {
      const h = X.hero();
      [0, 1].forEach(i => X.trail((t) => (t < 0.7 ? V3(h.x + Math.sin(i * Math.PI + t * 6) * (0.5 - t * 0.3), 0.1 + t * 2.2, h.z + Math.cos(i * Math.PI + t * 6) * (0.5 - t * 0.3)) : null), { w: 0.07, c: LEAF, core: 0xf0ffd0, I: 1.8, dur: 0.6, life: 1.1, cw: 8, fill: 0.8, n: 20 }));
      X.later(0.55, () => { X.ring(h.x, 2, h.z, { n: 14, speed: 1.6, c: 0xffe0f0, c1: 0x90e070, I: 1.8, size: 0.12, size1: 0.08, shape: 'feather', life: 1.1, vy: -0.3, turb: 0.6 }); X.pillar(h.x, h.z, 0.6, 2.4, { c: 0x5ab040, e: 0xf0ffd0, I: 0.6, life: 0.7, rim: 1.6, core: 0.3, flow: 2, grow: 0.2 }); });
      X.circle(h.x, h.z, 1.2, { c: 0x3a7a20, e: 0xe8ffd0, I: 0.9, n: 5, k: 2, runes: 'ᛒᛒᛒᛒᛒᛒᛒᛒᛒᛒ', spin: 0.5, life: 1.1, rings: 1 });
    }
  };

  /* ᛞ 黎明:兩個三角連成曙光符記,由內往外掃除異常,留下一層薄護盾;橙白地平線一閃 */
  A.dagaz = {
    cast(G, ctx) {
      const h = X.hero();
      X.circle(h.x, h.z, 1.5, { c: 0xa04a10, e: 0xfff0c0, I: 1.0, n: 6, k: 2, runes: 'ᛞᛞᛞᛞᛞᛞᛞᛞᛞᛞ', spin: 0.9, life: 0.9, open: 0.12, rings: 1 });
      X.shock(h.x, h.z, 2.4, { c: 0xffa040, e: HOT, I: 1.4, life: 0.4, w: 0.06, dist: false });
      X.aura({ c: 0xffa040, e: HOT, I: 0.45, life: 1.6, rise: 0.5, on: 1, oI: 1.2, shape: 'spark' });
      X.sigil('ᛞ', h.x, 2.1, h.z, { c: 0xc06020, e: HOT, s: 1, life: 0.6, follow: () => X.hero() });
    }
  };

  /* 金幣雨:鑄幣符文雲層打開,一枚枚實體金幣沿重力落下(旋轉、反光),落地跳出金屑 */
  A.goldRain = {
    zone(z) {
      const R = z.r || 2.6, life = Math.min(3.2, z.life || 3);
      const cloud = new THREE.Mesh(X.plane(), X.groundMat(2, { c: 0xc08a20, e: HOT, d: 0x100a02, I: 0.7 })); cloud.position.set(z.x, 5, z.z); cloud.scale.set(R * 2.4, 1, R * 2.4);
      X.put(cloud, life, (k, t) => { cloud.rotation.y = t * 0.5; cloud.material.uniforms.uA.value = Math.min(1, t / 0.3) * (1 - X.seg(t, life - 0.4, life)); });
      const coinM = X.solid({ c: 0xd8a020, e: 0xffd060, h: 0xffffff, metal: 1, rimK: 1.3, I: 1.5 }), cg = new THREE.CylinderGeometry(0.13, 0.13, 0.035, 16);
      let nx = 0;
      X.put(new THREE.Group(), life, (k, t) => {
        if (t < nx) return; nx = t + 0.06 / X.q();
        const an = Math.random() * TAU, r = Math.sqrt(Math.random()) * R, x = z.x + Math.sin(an) * r, zz = z.z + Math.cos(an) * r, c = new THREE.Mesh(cg, coinM), sp = V3(Math.random() * 12, 0, Math.random() * 12);
        X.put(c, 0.42, (kk, tt) => { c.position.set(x, 5 - 4.9 * X.ease.in(kk), zz); c.rotation.set(tt * sp.x, 0, tt * sp.z); });
        X.later(0.42, () => X.burst(x, 0.1, zz, { n: 4, speed: 2, el: 1, c: HOT, c1: GOLD, I: 2.4, size: 0.04, shape: 'spark', life: 0.3, grav: -8 }));
      });
      X.circle(z.x, z.z, R, { c: 0x7a5010, e: HOT, I: 0.85, n: 8, k: 3, runes: 'ᚠᛃᚠᛃᚠᛃᚠᛃᚠᛃ', spin: 0.3, life, open: 0.3, close: 0.4, rings: 2 });
    }
  };

  /* 財富領域:界碑圍出金色商道,石面嵌入財富符文;場內金光慢慢流動,到期界碑收束 */
  A.wealthField = {
    zone(z) {
      const R = z.r || 3.2, life = z.life || 6;
      X.ground(z.x, z.z, R, 2, { c: 0xc08a20, e: HOT, d: 0x0a0602, I: 0.6, life, hold: 0.9, fadeIn: 0.4 });
      X.circle(z.x, z.z, R, { c: 0x7a5010, e: HOT, I: 0.85, n: 8, k: 3, runes: 'ᚠᛟᚠᛟᚠᛟᚠᛟᚠᛟ', spin: 0.15, life, open: 0.4, close: 0.6, rings: 2 });
      const stoneM = X.solid({ c: 0x6a5a40, e: GOLD, metal: 0.4, rimK: 1.2, I: 1.1, vein: 1.2, ns: 5 }), g = new THREE.Group();
      const ms = X.circlePts(z.x, z.z, R, 6, 0.3).map(p => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.1, 0.3), stoneM); m.geometry.translate(0, 0.55, 0); m.position.set(p.x, 0, p.z); g.add(m); return m; });
      X.put(g, life, (k, t) => { const s = X.ease.back(X.seg(t, 0, 0.3)) * (1 - X.seg(t, life - 0.4, life)); ms.forEach(m => m.scale.set(1, Math.max(0.01, s), 1)); });
      X.put(new THREE.Group(), life, () => { if (Math.random() < 0.3 * X.q()) { const an = Math.random() * TAU, r = Math.random() * R; X.p({ x: z.x + Math.sin(an) * r, y: 0.1, z: z.z + Math.cos(an) * r, vx: 0, vy: 0.9, vz: 0, life: 1, c: HOT, c1: GOLD, I: 2, size: 0.07, shape: 'ring' }); } });
    }
  };

  /* 大地的絕對領地:厚重石碑環立成王座,中心岩盤沉降再上抬,金色守護光層準確撐住無敵 2 秒 */
  A.earthDomain = {
    cast(G, ctx) {
      const h = X.hero(), R = 4.4;
      X.circle(h.x, h.z, R, { c: 0x6a4010, e: 0xffd890, I: 1.0, n: 8, k: 3, runes: 'ᛟᚦᛟᚦᛟᚦᛟᚦᛟᚦ', spin: 0.2, life: 2.4, open: 0.3, close: 0.5, rings: 2 });
      X.spikes(X.circlePts(h.x, h.z, R * 0.92, 12).map(p => Object.assign(p, { s: 2.2, h: 1.6 })), { c: 0x6a6258, e: 0xffb050, h: 1.6, r: 0.22, sides: 4, life: 2.2, step: 0.02, vein: 1 });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(2, 2.2, 0.35, 32), X.solid({ c: 0x5a5048, e: 0xffa040, metal: 0.1, rimK: 1, I: 1, vein: 1.5, ns: 3 }));
      X.put(disc, 1.4, (k, t) => { disc.position.set(h.x, -0.45 + 0.6 * X.ease.back(X.seg(t, 0, 0.18)) - 0.5 * X.seg(t, 1.0, 1.4), h.z); });
      X.later(0.02, () => { X.shock(h.x, h.z, R + 1, { c: EARTH, e: HOT, I: 1.6, life: 0.55, w: 0.06, ds: 1.4 }); X.wave(h.x, h.z, 1, 0.45, 0.55); X.shake(0.32); X.burst(h.x, 0.3, h.z, { n: 40, speed: 6, el: 0.6, c: 0xc0a080, c1: 0x3a2a18, I: 1, size: 0.1, shape: 'shard', life: 0.8, grav: -10, drag: 0.6 }); });
      X.aura({ c: 0xc08020, e: 0xffe8b0, I: 0.7, life: 2.0, rise: 0.6, on: 2, shape: 'rune', ps: 0.09 });
    },
    hit(e) { X.mark(e, '✶', { c: 0xffb040, e: HOT, life: 3, s: 0.45 }); }
  };

  /* 地刺冰霜:先由地面裂縫冒冷霧,再升起棱柱冰刺,被刺中的怪身上附著細霜 */
  A.frostSpike = {
    spike(x, z) {
      X.ground(x, z, 0.8, 1, { c: 0x5ab0ff, e: FROST, d: 0x0a1a2a, I: 1, life: 1.6, hold: 0.5 });
      X.ring(x, 0.1, z, { n: 6, speed: 0.8, c: 0xc8eeff, c1: 0x3a80c0, I: 0.5, size: 0.4, size1: 0.9, shape: 'smoke', life: 0.7, vy: 0.4 });
      X.spikes([{ x, z, h: 1.4, s: 1.6, d: 0.06 }, { x: x + 0.35, z: z + 0.1, d: 0.1 }, { x: x - 0.3, z: z - 0.2, d: 0.12 }], { mat: X.solid({ c: 0x7ab8e0, e: FROST, h: 0xffffff, metal: 0.3, rimK: 2.2, I: 1.2, a: 0.8 }), h: 1, r: 0.16, sides: 6, life: 1.1, dust: 0xd8f0ff });
    },
    hit(e) { X.ring(e.x, X.eh(e), e.z, { n: 8, speed: 1.4, c: FROST, c1: ICE, I: 1.8, size: 0.05, shape: 'shard', life: 0.5 }); X.mark(e, '❄', { c: ICE, e: FROST, life: 2.5, s: 0.4 }); }
  };

  /* 末日寒冬暴風雪:冰晶風眼(旋轉的雪環條帶)+ 低亮旋雪,邊界清楚;易傷的怪掛專用冰裂圖記 */
  A.blizzard = {
    zone(z) {
      const R = z.r || 4.6, life = z.life || 5;
      X.ground(z.x, z.z, R, 1, { c: 0x4aa0ff, e: FROST, d: 0x081420, I: 0.8, life, hold: 0.9, fadeIn: 0.5 });
      X.circle(z.x, z.z, R, { c: 0x1a5aa0, e: FROST, I: 0.9, n: 6, k: 1, runes: 'ᚺᛁᚺᛁᚺᛁᚺᛁᚺᛁ', spin: -0.4, life, open: 0.4, close: 0.6, rings: 2 });
      X.orbits(z.x, 1.4, z.z, { n: 3, r: R * 0.6, c: 0x6ab8ff, e: FROST, I: 1.2, life, grow: 0.4, spark: 0.5, sp: 3, tilts: [0.1, 0.25, -0.15] });
      X.put(new THREE.Group(), life, (k, t) => { for (let i = 0; i < Math.round(5 * X.q()); i++) { const an = Math.random() * TAU, r = Math.sqrt(Math.random()) * R; X.p({ x: z.x + Math.sin(an) * r, y: 2.5 + Math.random() * 1.5, z: z.z + Math.cos(an) * r, vx: 0, vy: -2.5, vz: 0, cx: z.x, cz: z.z, swirl: 1.4, life: 1.1, c: 0xffffff, c1: ICE, I: 1.6, size: 0.05, shape: 'star' }); } });
      X.lens(z.x, 1, z.z, R * 0.6, life, 0.35);
    },
    hit(e) { X.mark(e, '✕', { c: ICE, e: FROST, life: 1.2, s: 0.4 }); }
  };

  /* 命運突刺暴劫:八方符文尖刺依序破土 → 外圈收攏 → 中心巨岩柱最後迸出,與擊飛同步 */
  A.fateSpikes = {
    cast(G, ctx) {
      const h = X.hero();
      X.circle(h.x, h.z, 3.6, { c: 0x6a4010, e: 0xffd090, I: 1.0, n: 8, k: 3, runes: 'ᛈᚦᛈᚦᛈᚦᛈᚦᛈᚦ', spin: 0.5, life: 2.0, open: 0.25, close: 0.5, rings: 2 });
      X.spikes(X.circlePts(h.x, h.z, 1.8, 8).map((p, i) => Object.assign(p, { d: i * 0.03 })), { c: 0x5a5048, e: 0xffa040, h: 1.3, r: 0.2, life: 0.8 });
      X.later(0.45, () => X.spikes(X.circlePts(h.x, h.z, 3.2, 14, 0.2).map(p => Object.assign(p, { d: 0 })), { c: 0x5a5048, e: 0xffa040, h: 1.0, r: 0.16, life: 0.7 }));
      X.later(0.9, () => { X.spikes([{ x: h.x, z: h.z, h: 3.2, s: 3.2, d: 0 }], { c: 0x6a6258, e: 0xffc060, h: 1, r: 0.3, sides: 6, life: 0.9, vein: 1.4 }); X.shock(h.x, h.z, 3.6, { c: EARTH, e: HOT, I: 1.6, life: 0.45, w: 0.07, ds: 1.4 }); X.wave(h.x, h.z, 0.8, 0.35, 0.45); X.shake(0.3); X.sigil('ᛈ', h.x, 3.8, h.z, { c: 0x8a5a20, e: HOT, s: 1.3, life: 0.7 }); });
    }
  };

  /* 烈火戰車:火焰雙輪(旋轉的輪輻)貼著玩家衝出,雙輪留下灼熱車轍,炭化紋脈動後熄 */
  A.fireChariot = {
    cast(G, ctx) {
      const s = st('fireChariot'), h = X.hero(), a = X.aim(G, ctx); s.sx = h.x; s.sz = h.z; s.a = a;
      const wheelM = X.energy({ c: FIRE, e: 0xffd090, I: 0.7, rim: 0.9, core: 0.5, flow: 5 });
      const wheels = [-1, 1].map(sd => { const w = new THREE.Group(); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 24), wheelM); w.add(rim); for (let i = 0; i < 4; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.8, 0.04), wheelM); sp.rotation.z = i * Math.PI / 4; w.add(sp); } w.userData.sd = sd; return w; });
      const g = new THREE.Group(); wheels.forEach(w => g.add(w));
      X.put(g, 0.7, (k, t) => { const p = X.hero(); g.position.set(p.x, 0, p.z); wheels.forEach(w => { w.position.set(Math.cos(a) * w.userData.sd * 0.7, 0.45, -Math.sin(a) * w.userData.sd * 0.7); w.rotation.set(-t * 25, a + Math.PI / 2, 0, 'YXZ'); w.rotation.order = 'YXZ'; }); wheelM.uniforms.uA.value = 1 - X.seg(k, 0.7, 1); });
      wheels.forEach(w => X.trail(() => { const p = X.hero(); return V3(p.x + Math.cos(a) * w.userData.sd * 0.7, 0.1, p.z - Math.sin(a) * w.userData.sd * 0.7); }, { w: 0.15, c: FIRE, core: HOT, I: 1.6, dur: 0.5, life: 0.7, cw: 6, n: 20 }));
      X.heat(h.x, h.z, 1, 2, 0.8, 1.2);
    },
    zone(z) {
      const s = st('fireChariot'), a = s.a || 0;
      for (const sd of [-1, 1]) X.ground(z.x + Math.cos(a) * sd * 0.7, z.z - Math.sin(a) * sd * 0.7, 0.28, 0, { h: 0.55, rot: a, c: FIRE, e: HOT, d: 0x120402, I: 0.85, life: z.life || 3, hold: 0.7 });
    },
    zoneTick(z) { if (Math.random() < 0.3 * X.q()) X.p({ x: z.x + (Math.random() - 0.5), y: 0.1, z: z.z + (Math.random() - 0.5), vx: 0, vy: 1.3, vz: 0, life: 0.6, c: 0xffd080, c1: FIRE, I: 2.2, size: 0.06, shape: 'ember', turb: 0.3 }); },
    hit(e) { X.burst(e.x, X.eh(e), e.z, { n: 12, speed: 4, c: HOT, c1: FIRE, I: 2.6, size: 0.05, shape: 'ember', life: 0.4, drag: 1.5 }); }
  };

  /* 曜日護盾:圓盾中心嵌曜日輪(立起的日輪法陣)+ 半透明日冕殼;怪頭頂掛日食符號 */
  A.sunShield = {
    cast(G, ctx) {
      const disc = X.circleMat({ c: 0xb05010, e: 0xfff0b0, I: 1.1, n: 12, k: 5, rings: 2, runes: 'ᛋᛋᛋᛋᛋᛋᛋᛋᛋᛋᛋᛋ', spin: 1.2 }), dm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), disc);
      X.put(dm, 4, (k, t) => { const h = X.hero(); dm.position.set(h.x, 1.1, h.z + 0.6); const q = ArcVfx.G && ArcVfx.G.camera; if (q) dm.quaternion.copy(q.quaternion); dm.scale.setScalar(1.45 * X.ease.back(X.seg(t, 0, 0.25))); disc.uniforms.uRev.value = X.seg(t, 0, 0.3); disc.uniforms.uOut.value = X.seg(t, 3.5, 4); });
      X.aura({ c: 0xff8a20, e: 0xfff0c0, I: 0.6, life: 4, rise: 0.3, on: 1, oI: 1.3 });
      const h = X.hero(); X.shock(h.x, h.z, 3, { c: 0xffa030, e: HOT, I: 1.6, life: 0.4, w: 0.07, dist: false }); X.flash(0xffd080, 0.04);
    },
    hit(e) { X.mark(e, '◐', { c: 0xffb040, e: HOT, life: 2, s: 0.55 }); }
  };

  /* 戰神狂暴怒火:神格戰神冠(頭頂的符文光冠)、雙臂符文鎧、短火披風;6 秒持續低亮符紋 */
  A.berserk = {
    cast(G, ctx) {
      const crown = X.circleMat({ c: 0xb02000, e: 0xffd080, I: 1.2, n: 7, k: 3, rings: 1, runes: 'ᛏᛏᛏᛏᛏᛏᛏᛏᛏᛏ', spin: 1.6 }), cm = new THREE.Mesh(X.plane(), crown);
      X.put(cm, 6, (k, t) => { const h = X.hero(); cm.position.set(h.x, 2.0 + 0.05 * Math.sin(t * 4), h.z); cm.scale.setScalar(1.1); crown.uniforms.uRev.value = X.seg(t, 0, 0.3); crown.uniforms.uOut.value = X.seg(t, 5.5, 6); });
      X.aura({ c: 0xff3000, e: 0xffd080, I: 0.65, life: 6, rise: 0.8, up: 2.2, shape: 'ember', on: 3, oI: 1.4, osp: 3.2, tilts: [0.3, 1.2, -0.6] });
      const h = X.hero(); X.shock(h.x, h.z, 2.6, { c: FIRE, e: HOT, I: 1.8, life: 0.45, w: 0.08, ds: 1.2 }); X.heat(h.x, h.z, 0.9, 2.5, 6, 0.8, { upd: (k, t, m) => { const p = X.hero(); m.position.set(p.x, 0, p.z); } }); X.sigil('ᛏ', h.x, 2.6, h.z, { c: 0xc02000, e: HOT, s: 1.3, life: 0.7, follow: () => X.hero() });
    }
  };

  /* 風之軌跡:風符沿前進軌跡編成羽流(綠白條帶),每半秒推擊時從玩家周圍擴一圈風帶 */
  A.windTrail = {
    cast(G, ctx) {
      X.trail(() => { const h = X.hero(); return V3(h.x, 0.6, h.z); }, { w: 0.35, c: WIND, core: 0xf0fff8, I: 1.3, dur: 0.6, life: 4, cw: 5, fill: 0.5, ns: 5, flow: 6, n: 26 });
      let nx = 0; X.put(new THREE.Group(), 4, (k, t) => { if (t < nx) return; nx = t + 0.5; const h = X.hero(); X.shock(h.x, h.z, 1.8, { c: WIND, e: 0xf0fff8, I: 1.1, life: 0.3, w: 0.07, ds: 0.6 }); X.ring(h.x, 0.6, h.z, { n: 10, speed: 4, c: 0xf0fff8, c1: WIND, I: 1.8, size: 0.13, size1: 0.06, shape: 'feather', life: 0.4, drag: 2 }); });
    }
  };

  /* 連鎖風暴交響曲:三束雷雲蓄電依序落下 —— 第一纖細、第二分叉、第三主雷飽滿;每道鏈雷真的連跳轉目標 */
  A.stormSym = {
    cast(G, ctx) { const s = st('stormSym'); s.n = 0; const h = X.hero(); X.circle(h.x, h.z, 2.2, { c: 0x2a3a90, e: 0xd8e4ff, I: 1, n: 3, k: 1, runes: 'ᛋᚺᛋᚺᛋᚺᛋᚺ', spin: 0.8, life: 1.6, rings: 2 }); },
    zap(x1, y1, z1, x2, y2, z2) {
      const s = st('stormSym'), n = s.n = (s.n || 0) + 1, lvl = n <= 2 ? 0 : n <= 5 ? 1 : 2;
      const p1 = V3(x1, Math.max(0.8, y1), z1), p2 = V3(x2, Math.max(0.6, y2), z2);
      X.bolt(p1, p2, { life: 0.22 + lvl * 0.06, w: 0.06 + lvl * 0.05, branches: lvl * 2 + 1, c: 0x5a7aff, core: 0xffffff, I: 2.2 + lvl * 0.6 });
      if (y1 > 3 || n === 1) X.bolt(V3(x2 + 0.4, 7.5, z2 - 0.4), V3(x2, 0.3, z2), { life: 0.2 + lvl * 0.05, w: 0.08 + lvl * 0.06, branches: 2 + lvl, c: 0x6a80ff, core: 0xffffff, I: 2.6 + lvl * 0.5 });
      X.shock(x2, z2, 0.9 + lvl * 0.5, { c: 0x5a7aff, e: 0xf0f4ff, I: 1.3 + lvl * 0.3, life: 0.3, w: 0.09, dist: lvl === 2 });
      X.burst(x2, p2.y, z2, { n: 8 + lvl * 6, speed: 4 + lvl, c: 0xffffff, c1: 0x5a7aff, I: 3, size: 0.04, shape: 'spark', stretch: 1.4, life: 0.3, drag: 2 });
    }
  };

  /* 巨人的枷鎖:地刺成列升起,巨人鐵鏈從被命中者頭上垂下,掛上弱攻符記 */
  A.giantChain = {
    cast(G, ctx) { const f = X.front(G, ctx, 0); X.spikes(X.line(f.hx, f.hz, f.a, 5.2, 9), { c: 0x4a4a52, e: 0xff9040, h: 1.1, r: 0.2, life: 1.0, metal: 0.6 }); },
    hit(e) {
      X.chain(() => V3(e.x + 0.3, 3.5, e.z), () => (e.hp > 0 ? V3(e.x, X.eh(e) + 0.3, e.z) : V3(e.x, 0.5, e.z)), { life: 1.6, n: 12, c: 0x4a4a52, e: 0xff9040, sag: 0.05, glow: 0.05 });
      X.mark(e, '▼', { c: 0xff7040, e: HOT, life: 4, s: 0.4 });
    }
  };

  /* 歡愉的饋贈:風羽絲帶旋攏敵人(螺旋條帶往中心收),中心綻開禮物符文 */
  A.joyGift = {
    zone(z) {
      const R = z.r || 3.6;
      for (let i = 0; i < 3; i++) X.trail((t) => { if (t > 0.7) return null; const an = i * TAU / 3 + t * 9, r = R * (1 - t / 0.7); return V3(z.x + Math.sin(an) * r, 0.5 + Math.sin(t * 8 + i) * 0.3, z.z + Math.cos(an) * r); }, { w: 0.12, c: 0xffa0d0, core: HOT, I: 1.6, dur: 0.3, life: 0.9, cw: 7, n: 18 });
      X.circle(z.x, z.z, R, { c: 0x8a3a6a, e: 0xffe8f8, I: 0.9, n: 5, k: 2, runes: 'ᚷᚹᚷᚹᚷᚹᚷᚹᚷᚹ', spin: -1.2, life: 1.2, open: 0.2, close: 0.3, rings: 1 });
      X.later(0.7, () => { X.sigil('ᚷ', z.x, 1.4, z.z, { c: 0xd04080, e: HOT, s: 1.4, life: 0.7, grow: 0.4 }); X.ring(z.x, 1, z.z, { n: 20, speed: 4, c: 0xffe0f0, c1: 0xffa040, I: 2.4, size: 0.12, size1: 0.07, shape: 'star', life: 0.7, drag: 1.5 }); X.shock(z.x, z.z, 2.4, { c: 0xff70b0, e: HOT, I: 1.5, life: 0.4, w: 0.08, ds: 1 }); });
    },
    hit(e) { X.mark(e, '♥', { c: 0xff80c0, e: HOT, life: 2, s: 0.45 }); }
  };

  /* 破曉輪迴:生命光絲收向紅豆杉根,根冠迸出晨曦環;聖擊、清除、護盾、能量各有不同落點 */
  A.dawnCycle = {
    cast(G, ctx) {
      const h = X.hero();
      X.gather(h.x, 0.6, h.z, 1.8, { n: 20, c: 0xffc0d0, c1: 0xa02040, I: 2, size: 0.04, shape: 'spark', life: 0.22 });
      X.later(0.0, () => {
        X.shock(h.x, h.z, 3.2, { c: 0xffb050, e: HOT, I: 1.8, life: 0.45, w: 0.07, ds: 1.2 });
        X.spikes(X.circlePts(h.x, h.z, 1.6, 10).map(p => Object.assign(p, { d: 0 })), { c: 0x5a3a28, e: 0xffd090, h: 0.8, r: 0.08, sides: 4, life: 0.7 });
        X.circle(h.x, h.z, 3, { c: 0xa06010, e: 0xfff4d0, I: 1.1, n: 6, k: 2, runes: 'ᛞᛇᛞᛇᛞᛇᛞᛇᛞᛇ', spin: 0.8, life: 1.2, rings: 2 });
        X.aura({ c: 0xffb050, e: HOT, I: 0.5, life: 1.6, rise: 0.4, on: 1 });
        X.toHero(h.x, 0.5, h.z, { n: 8, jit: 5, c: 0x5a8aff, e: 0xe8f0ff, I: 2 });
      });
    },
    hit(e) { X.pillar(e.x, e.z, 0.25, 2.8, { c: 0xffa040, e: HOT, I: 1.2, life: 0.4, rim: 1, core: 0.7, flow: 6, grow: 0.06 }); }
  };

  /* 白馬躍遷:白馬光影沿躍遷起終點跨越(弧形光軌),落地蹄印展開成與震暈範圍一致的短波;治癒葉光回身 */
  A.whiteHorse = {
    cast(G, ctx) {
      const s = st('whiteHorse'), h = X.hero(), a = X.aim(G, ctx); s.sx = h.x; s.sz = h.z;
      const e = X.at(h.x, h.z, a, 4);
      X.trail((t) => (t < 0.38 ? V3(h.x + (e.x - h.x) * t / 0.38, 0.9 + Math.sin(t / 0.38 * Math.PI) * 1.6, h.z + (e.z - h.z) * t / 0.38) : null), { w: 0.5, c: 0xc8d8ff, core: 0xffffff, I: 1.6, dur: 0.3, life: 0.7, cw: 4, fill: 0.6, ns: 3, flow: 4, n: 22 });
      X.sigil('ᛖ', h.x, 1.6, h.z, { c: 0x8aa0e0, e: 0xffffff, s: 1.1, life: 0.6 });
      X.later(0.38, () => {
        const p = X.hero();
        X.stamp('ᛖ', p.x, p.z, 1.0, { c: 0x8aa0e0, e: 0xffffff, life: 0.9 });
        X.shock(p.x, p.z, 2.2, { c: 0xc8d8ff, e: 0xffffff, I: 1.6, life: 0.4, w: 0.08, ds: 1.2 }); X.shake(0.15);
        X.ring(p.x, 0.1, p.z, { n: 14, speed: 3, c: 0xe0d8c8, c1: 0x5a5048, I: 0.8, size: 0.3, size1: 0.8, shape: 'smoke', life: 0.6, vy: 0.3 });
        X.ring(p.x, 1.6, p.z, { n: 10, speed: 1.2, c: 0xe8ffd0, c1: 0x6ab040, I: 1.8, size: 0.1, shape: 'feather', life: 1, vy: -0.6, turb: 0.5 });
      });
    },
    hit(e) { X.mark(e, '✦', { c: 0xc8d8ff, e: 0xffffff, life: 1, s: 0.4 }); }
  };

  /* 世界樹之涅槃:世界樹由籽核展出樹幹(螺旋上長的金綠條帶)與冠葉(上方一大片葉光),
     全場每一隻怪的位置落下神聖葉光,生命回流後巨樹化成細葉飄散 */
  A.nirvana = {
    cast(G, ctx) {
      const h = X.hero();
      X.circle(h.x, h.z, 5, { c: 0x4a7a10, e: 0xfff8c0, I: 1.0, n: 9, k: 4, runes: 'ᛇᛒᛇᛒᛇᛒᛇᛒᛇᛒ', spin: 0.25, life: 2.6, open: 0.4, close: 0.6, rings: 2 });
      for (let i = 0; i < 5; i++) X.trail((t) => { if (t > 1.2) return null; const k = Math.min(1, t / 0.7), an = i * TAU / 5 + k * 4, r = 0.35 + 0.15 * Math.sin(k * 5); return V3(h.x + Math.sin(an) * r, 0.1 + k * 4.5, h.z + Math.cos(an) * r); }, { w: 0.12, c: 0x8ab030, core: 0xfff8d0, I: 1.6, dur: 0.9, life: 1.6, cw: 6, fill: 0.8, n: 24 });
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, TAU, 0, Math.PI * 0.6), X.energy({ c: 0x3a8a20, e: 0xd8ff90, I: 0.32, rim: 2.2, core: 0.08, flow: 2, ns: 3, band: 0.5 }));
      X.put(crown, 2.4, (k, t) => { crown.position.set(h.x, 4.2, h.z); const s = 2.6 * X.ease.back(X.seg(t, 0.5, 1.0)); crown.scale.set(s, s * 0.55, s); crown.material.uniforms.uDis.value = X.seg(t, 1.8, 2.4); });
      X.wave(h.x, h.z, 0.8, 0.6, 0.7);
      X.later(0.5, () => X.toHero(h.x, 3, h.z, { n: 12, jit: 3, c: 0x8ad040, e: 0xf8ffe0, I: 2 }));
      X.later(1.8, () => X.ring(h.x, 4, h.z, { n: 40, speed: 3, c: 0xf0ffc0, c1: 0x5a9a20, I: 1.8, size: 0.12, size1: 0.08, shape: 'feather', life: 1.6, vy: -1, turb: 0.8 }));
    },
    hit(e) { X.pillar(e.x, e.z, 0.35, 5, { c: 0xa0d040, e: 0xfffff0, I: 1.1, life: 0.6, rim: 1.2, core: 0.6, flow: -4, grow: 0.08 }); X.ring(e.x, 1.5, e.z, { n: 8, speed: 1.4, c: 0xf0ffc0, c1: 0x6ab030, I: 2, size: 0.1, shape: 'feather', life: 0.9, vy: -0.4, turb: 0.5 }); }
  };
  Object.keys(K).forEach(id => { if (A[id]) A[id].k = K[id]; });
});
