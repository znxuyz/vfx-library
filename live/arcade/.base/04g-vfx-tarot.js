/* ============================================
   秘儀地城 · 大阿爾克納(塔羅)的特效(v2.9.7 重做)
   ────────────────────────────────────────────
   調性:優雅的占卜 —— 紫、金、粉、星光。每一招有自己的「牌意」:
   皇帝是石板敲地、教皇是天降的金鍊、死神是黑羽鐮刀、塔是落雷與碎石、
   星星是流星、太陽是燒灼的光束、世界是停下來的鐘面……
   大招才翻開一張大牌當預備;平常的招不再共用翻牌與光圈。
   ArcVfxSkill[fx] 是「預備 / 持續」,ArcVfxSig[fx] 是「衝擊 / 命中 / 餘波」
   (見 04e2-vfx-kit.js),都只管長相,不碰傷害與判定。
============================================ */

(() => {
  const V = ArcVfx;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const PURPLE = 0xa98cff, GOLD = 0xf2c85a, PINK = 0xff8ac0, SKY = 0x7fd8ff, RED = 0xff5a6a;

  /* 牌面:深紫底、金框、中間是羅馬數字 */
  const cardTex = glyph => V.paint('tarot:' + glyph, 128, 192, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#2a1d52'); gr.addColorStop(1, '#120c2a');
    const r = 12;
    const path = (x, y, ww, hh, rr) => { g.beginPath(); g.moveTo(x + rr, y); g.arcTo(x + ww, y, x + ww, y + hh, rr); g.arcTo(x + ww, y + hh, x, y + hh, rr); g.arcTo(x, y + hh, x, y, rr); g.arcTo(x, y, x + ww, y, rr); g.closePath(); };
    path(3, 3, w - 6, h - 6, r); g.fillStyle = gr; g.fill();
    g.lineWidth = 5; g.strokeStyle = '#f2c85a'; g.stroke();
    path(12, 12, w - 24, h - 24, 6); g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#f2c85a';
    [[24, 24], [w - 24, 24], [24, h - 24], [w - 24, h - 24]].forEach(([x, y]) => {
      g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, rr = i % 2 ? 2 : 6; g.lineTo(x + Math.sin(a) * rr, y - Math.cos(a) * rr); } g.fill();
    });
    g.beginPath(); g.arc(w / 2, h / 2 - 8, 30, 0, Math.PI * 2); g.strokeStyle = 'rgba(242,200,90,.5)'; g.lineWidth = 2; g.stroke();
    g.font = `bold ${glyph.length > 3 ? 26 : 38}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#f2c85a'; g.shadowBlur = 10;
    g.fillText(glyph, w / 2, h / 2 - 8);
    g.shadowBlur = 0;
    g.font = '14px serif'; g.fillText('✦', w / 2, h - 34);
  });

  /* 一張牌:翻開 → 浮著 → 化成星塵。o: y size life color rise tx tz(飛向哪) spin */
  const card = (x, z, glyph, o) => {
    o = o || {};
    const size = o.size || 1, life = o.life || 0.9, y0 = o.y == null ? 2.4 : o.y;
    const color = o.color || GOLD;
    V.flash(x, y0, z, color, 1.3 * size, 0.25);
    return V.sprite(cardTex(glyph || '✶'), x, y0, z, { w: 0.8 * size, h: 1.2 * size, life, update: (k, dt, s, it) => {
      const flip = Math.min(1, k / 0.22);
      s.scale.x = 0.8 * size * Math.max(0.05, Math.abs(Math.cos((1 - flip) * Math.PI / 2 + (o.spin ? k * o.spin : 0))));
      s.position.y = y0 + (o.rise == null ? 0.5 : o.rise) * k;
      if (o.tx != null) { s.position.x = x + (o.tx - x) * Math.pow(k, 2); s.position.z = z + (o.tz - z) * Math.pow(k, 2); s.position.y = y0 * (1 - k) + 0.6 * k; }
      it.mat.opacity = k < 0.75 ? 1 : (1 - k) / 0.25;
      if (!it._b && k > 0.75) {
        it._b = true;
        V.burst(s.position.x, s.position.y, s.position.z, { n: 14 * size, cell: 'star', color: 0xffffff, color1: color, speed: 2.5, size: 0.3, life: 0.6, drag: 2 });
      }
    } });
  };

  /* 繞著某一點轉的一圈牌(命運之輪、大招) */
  const cardRing = (x, z, n, r, o) => {
    o = o || {};
    const life = o.life || 1.2;
    const glyphs = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
    for (let i = 0; i < n; i++) {
      const a0 = i / n * Math.PI * 2;
      V.sprite(cardTex(glyphs[(i * 3) % 22]), x, 1.2, z, { w: 0.6, h: 0.9, life, update: (k, dt, s, it) => {
        const a = a0 + k * (o.turns || 2) * Math.PI;
        const rr = r * Math.min(1, k / 0.2) * (o.close ? 1 - Math.max(0, (k - 0.7) / 0.3) : 1);
        const p = o.track ? o.track() : { x, z };
        s.position.set(p.x + Math.sin(a) * rr, (o.y || 1.2) + Math.sin(k * 6 + i) * 0.15, p.z + Math.cos(a) * rr);
        s.scale.x = 0.6 * Math.abs(Math.cos(a * 0.5));
        it.mat.opacity = Math.min(1, k / 0.1) * (k > 0.85 ? (1 - k) / 0.15 : 1);
      } });
    }
  };

  /* ═════════ 流派風格(聖物與沒有招牌的情況才會用到) ═════════ */
  V.THEMES.tarot = {
    cast(G, ctx, color) {
      const def = ctx.def || {};
      const deck = arcDeck('tarot');
      if (ctx.kind === 'combo') {
        (ctx.cards || []).forEach((id, i, a) => {
          const cd = deck.cards.find(c => c.id === id) || {};
          const off = (i - (a.length - 1) / 2) * 0.9;
          card(G.p.x + off, G.p.z, cd.glyph, { color, y: 2.4 + Math.abs(off) * -0.15, life: def.ult ? 1.2 : 0.9 });
        });
      } else card(G.p.x, G.p.z, def.glyph, { color });
    },
    hit(x, y, z, info) {
      if (Math.random() < 0.5) V.emit({ x, y, z, vx: rand(-2, 2), vy: rand(1.5, 3), vz: rand(-2, 2), cell: 'card', color: 0xffffff, color1: PURPLE, size: 0.35, life: 0.6, spin: 10, grav: -6, blend: 1 });
      V.emit({ x, y, z, cell: 'star', color: 0xffffff, color1: GOLD, size: 0.6, size1: 0.1, life: 0.35 });
    },
    trail(b) {
      V.emit({ x: b.x, y: 0.8, z: b.z, vx: rand(-0.5, 0.5), vy: rand(0, 0.8), vz: rand(-0.5, 0.5), cell: 'star', color: 0xffffff, color1: PURPLE, size: 0.32, size1: 0.05, life: 0.5, spin: 3 });
    },
    zone(z) {
      const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * z.r;
      V.emit({ x: z.x + Math.sin(a) * d, y: 0.1, z: z.z + Math.cos(a) * d, vy: 1, cell: Math.random() < 0.5 ? 'star' : 'petal', color: 0xffffff, color1: z.color, size: 0.3, life: 1, spin: 2, fadeIn: 0.2 });
    }
  };


  /* ═════════ 小零件 ═════════ */
  const ahead = (G, a, d) => ({ x: G.p.x + Math.sin(a) * d, z: G.p.z + Math.cos(a) * d });
  const hasBuff = (G, id) => (G.p.buffs || []).some(b => b.id === id);
  /* 命中的碎片:一團光 + 這一招自己的粒子 */
  const chip = (e, o) => {
    V.emit({ x: e.x, y: 0.8, z: e.z, cell: 'glow', color: o.color, size: 1, size1: 1.8, life: 0.16, alpha: 0.8 });
    const cell = o.cell || 'star';
    V.burst(e.x, 0.8, e.z, { n: o.n || 7, cell, stretch: cell === 'spark', color: o.hot == null ? 0xffffff : o.hot, color1: o.color, speed: o.speed || 5, up: o.up == null ? 0.8 : o.up,
      size: o.size || 0.4, size1: 0.06, life: o.life || 0.4, drag: 3, grav: o.grav == null ? -5 : o.grav, spin: o.spin || 0, blend: o.blend ? 1 : 0 });
    if (o.kind) V.debris(e.x, 0.7, e.z, { kind: o.kind, n: o.kn || 2, color: o.kc == null ? o.color : o.kc, speed: 3.5, up: 4, size: o.ks || 0.15, life: 0.7 });
  };
  /* 牌從手裡甩出去:幾張牌扇形散開、翻轉、化成光 */
  const fling = (x, z, ang, n, color, o) => {
    o = o || {};
    for (let i = 0; i < n; i++) {
      const a = ang + (i - (n - 1) / 2) * (o.fan || 0.35);
      V.emit({ x, y: 1, z, vx: Math.sin(a) * (o.speed || 7), vy: 1.2, vz: Math.cos(a) * (o.speed || 7), cell: 'card', color: 0xffffff, color1: color, size: 0.55, life: o.life || 0.35, spin: 14, drag: 2, blend: 1 });
    }
  };
  /* 從天上落下的一道光(審判、教皇、正義) */
  const skyLance = (x, z, color, o) => {
    o = o || {};
    V.beam(x, o.h || 8, z, x, 0.2, z, { w: o.w || 0.55, color, hot: o.hot || 0xfff6d8, life: o.life || 0.4, grow: 0.06, scroll: -14, op: o.op == null ? 0.6 : o.op });
    V.mark(x, z, { map: 'rays', r: o.r || 1.1, color, alpha: 0.6, life: 0.8 });
  };

  /* ═════════ 每一招的「預備」與「持續」(ArcFx 做完才叫) ═════════ */
  Object.assign(ArcVfxSkill, {
    /* 愚者 0:翻開一張牌,幸運就是一陣金色的順風,不幸就是腳下一團灰雲 */
    tFool(G) {
      card(G.p.x, G.p.z, '0', { color: GOLD, size: 0.8, life: 0.8 });
      if (hasBuff(G, 'foolUp')) {
        V.wall(G.p.x, G.p.z, { r0: 0.4, r1: 1.4, h: 1.4, color: 0xffd870, hot: 0xffffff, life: 0.5, twist: 3, spin: 10, op: 0.5, follow: true });
        V.aura({ life: 2, every: 0.04, fn: (x, z) => V.emit({ x: x + rand(-0.4, 0.4), y: rand(0.2, 1), z: z + rand(-0.4, 0.4), vx: rand(-1, 1), vy: 1.2, vz: rand(-1, 1), cell: 'feather', color: 0xffffff, color1: GOLD, size: 0.35, life: 0.7, spin: 4, blend: 1, drag: 1 }) });
      } else {
        V.burst(G.p.x, 1.4, G.p.z, { n: 8, cell: 'smoke', color: 0x7a7090, speed: 0.8, up: 0.3, size: 0.8, size1: 1.4, life: 1, alpha: 0.5, blend: 1, grav: 0.2 });
        V.aura({ life: 2, every: 0.12, fn: (x, z) => V.emit({ x: x + rand(-0.3, 0.3), y: 1.7, z: z + rand(-0.3, 0.3), vy: -1.5, cell: 'drop', color: 0x9a90c0, size: 0.22, life: 0.4, blend: 1 }) });
      }
    },
    /* 魔術師 I:四元素在手邊繞一圈收成一顆球 */
    tMagician(G, c) {
      const h = ahead(G, c.aim, 0.8);
      [0xff6a20, 0x7fd4ff, 0x9ab8ff, GOLD].forEach(col => V.gather(h.x, 0.9, h.z, { color: col, n: 4, r: 1.1, dur: 0.12, core: false }));
    },
    /* 女祭司 II:頭上一彎月亮,藍色的帷幕從月亮垂下來包住自己 */
    tPriestess(G) {
      V.emit({ x: G.p.x, y: 3, z: G.p.z, cell: 'moon', color: 0xe8f0ff, color1: 0x9ab8ff, size: 1.5, life: 1.4, rot: -0.4, fadeIn: 0.2 });
      V.wall(G.p.x, G.p.z, { r0: 1.1, r1: 1.2, h: 3, color: 0x7a9ae8, hot: 0xe8f0ff, life: 1.2, scroll: -1.2, rise: 0.25, op: 0.45, follow: true, fin: 0.15 });
      V.aura({ life: 1.2, every: 0.03, fn: (x, z) => {
        const a = rand(0, TAU);
        V.emit({ x: x + Math.sin(a) * 1.15, y: 3, z: z + Math.cos(a) * 1.15, vy: -2.6, cell: 'spark', stretch: true, color: 0xffffff, color1: 0x9ab8ff, size: 0.4, life: 1 });
      } });
    },
    /* 皇后 III:地上冒出藤蔓,一株向日葵開在面前 */
    tEmpress() {},
    /* 皇帝 IV:權杖敲地 —— 先亮出方形的範圍,再敲出四塊石板 */
    tEmperor(G, c) {
      const p = ahead(G, c.aim, 1.4);
      V.tele(p.x, p.z, { r: 2.2, color: GOLD, dur: 0.06, hold: 0.12, op: 0.7 });
    },
    /* 教皇 V:天降金光把目標釘住,四條光鍊鎖住牠 */
    tHierophant() {},
    /* 戀人 VI:手心捧起一顆愛心 */
    tLovers(G, c) {
      const h = ahead(G, c.aim, 0.8);
      V.gather(h.x, 0.9, h.z, { color: PINK, n: 10, r: 1, dur: 0.12, cell: 'heart', size: 0.3 });
    },
    /* 戰車 VII:前方畫出衝鋒的路,金色車輪在地上犁出兩道痕 */
    tChariot(G, c, m) {
      const f = m.from || G.p;
      V.tele(f.x, f.z, { shape: 'line', ang: c.aim, w: 1.4, len: 5.4, color: GOLD, dur: 0.05, hold: 0.2, op: 0.6 });
      V.ribbon({ track: () => (G.p.dash ? { x: G.p.x, y: 0.7, z: G.p.z } : null), color: GOLD, hot: 0xfff2c0, w: 1.1, n: 14, life: 0.25 });
    },
    /* 正義 VIII:天上落下一把光劍 */
    tJustice() {},
    /* 隱士 IX:提燈的光一閃,人化進紫色的霧裡 */
    tHermit(G) {
      V.aura({ life: 2, every: 0.05, fn: (x, z) => {
        V.emit({ x: x + 0.4, y: 1.3, z, cell: 'glow', color: 0xffc860, size: 0.7, life: 0.12, alpha: 0.7 });
        if (Math.random() < 0.35) V.emit({ x: x + rand(-0.5, 0.5), y: 0.3, z: z + rand(-0.5, 0.5), vy: 0.6, cell: 'smoke', color: 0x5a4a90, size: 0.8, size1: 1.4, life: 0.8, alpha: 0.4, blend: 1 });
      } });
    },
    /* 命運之輪 X:一圈牌繞著身體飛轉,收回來洗成新的一手 */
    tWheel() {},
    /* 力量 XI:獅吼 —— 紅金色的焰在身上燃 4 秒 */
    tStrength(G) {
      V.aura({ life: 4, every: 0.05, fn: (x, z) => {
        const a = rand(0, TAU);
        V.emit({ x: x + Math.sin(a) * 0.5, y: rand(0.3, 1.1), z: z + Math.cos(a) * 0.5, vx: Math.sin(a) * 0.6, vy: rand(1.2, 2), vz: Math.cos(a) * 0.6, cell: 'flame', rot: 0, color: 0xffb040, color1: 0xd03018, size: 0.5, size1: 0.05, life: 0.5, blend: 1 });
      } });
    },
    /* 倒吊人 XII:星星倒著往上掉,身上罩一層紫色的殼 */
    tHanged() {},
    /* 死神 XIII:鐮刀揮出前,黑羽先從身後散開 */
    tDeath(G, c) {
      V.burst(G.p.x - Math.sin(c.aim) * 0.4, 1.2, G.p.z - Math.cos(c.aim) * 0.4, { n: 8, cell: 'feather', color: 0x2a1840, speed: 2, up: 1, size: 0.5, life: 1.2, grav: -1.2, spin: 3, blend: 1 });
    },
    /* 節制 XIV:藍色的護盾像水一樣倒進身體,變成綠色的生命 */
    tTemperance(G) {
      const x = G.p.x, z = G.p.z;
      for (let i = 0; i < 18; i++) {
        const a = i / 18 * TAU, d = 1.6;
        V.emit({ x: x + Math.sin(a) * d, y: 1.8, z: z + Math.cos(a) * d, vx: -Math.sin(a) * d * 2.5, vy: -1.5, vz: -Math.cos(a) * d * 2.5, cell: 'drop', color: 0x6ac0f0, color1: 0x5ac050, size: 0.35, life: 0.4, rot: 0, blend: 1 });
      }
      V.mark(x, z, { map: 'swirl', r: 1.6, color: 0x4a9a60, alpha: 0.5, normal: true, life: 1.2, grow: 0.3, spin: 2 });
      V.later(0.38, () => {
        V.wall(G.p.x, G.p.z, { r0: 0.5, r1: 0.9, h: 2.6, color: 0x6ad070, hot: 0xe8ffd8, life: 0.6, rise: 0.15, op: 0.5 });
        V.burst(G.p.x, 0.6, G.p.z, { n: 10, cell: 'leaf', color: 0xd8ffc8, color1: 0x5ab050, speed: 2, up: 3, size: 0.35, life: 0.9, grav: -2, spin: 5, blend: 1 });
      });
    },
    /* 惡魔 XV:吸完血,身上留一層暗紅的煙(受傷加重的那 3 秒) */
    tDevil(G) {
      V.aura({ life: 3, every: 0.09, fn: (x, z) => V.emit({ x: x + rand(-0.5, 0.5), y: 0.2, z: z + rand(-0.5, 0.5), vy: 1, cell: 'smoke', color: 0x601020, size: 0.7, size1: 1.2, life: 0.7, alpha: 0.4, blend: 1 }) });
    },
    /* 塔 XVI:天空一暗,雷一道道劈下來,塔的碎石跟著掉 */
    tTower(G) {
      V.mark(G.p.x, G.p.z, { map: 'swirl', r: 7, color: 0x1a1830, alpha: 0.35, normal: true, life: 0.9, grow: 0.2, spin: 1 });
      V.burst(G.p.x, 0.5, G.p.z, { n: 6, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xc04040, speed: 3, up: 2, size: 0.3, life: 0.3 });
    },
    /* 星星 XVII:地上先亮出落點,一顆藍色的流星斜斜砸下來 */
    tStar(G, c, m) {
      m.fx.forEach(f => {
        if (!f.mesh) return;
        const p = f.mesh.position, t = f.life;
        f.mesh.visible = false;
        V.tele(p.x, p.z, { r: 1.6, color: SKY, dur: t, hold: 0.1, op: 0.65 });
        V.meteor(p.x, p.z, t, { h: 9, lean: 3, ang: c.aim + Math.PI, size: 0.5, color: SKY, hot: 0xffffff, trail: 0.7, sparkle: 'star' });
      });
    },
    /* 月亮 XVIII:大大的月亮升起,藍色的霧鋪滿場地 */
    tMoon(G) {
      V.emit({ x: G.p.x, y: 4.5, z: G.p.z - 1, cell: 'moon', color: 0xe8f0ff, color1: 0x8090d0, size: 3.6, life: 2.2, rot: -0.4, fadeIn: 0.2 });
    },
    /* 太陽 XIX:身前升起一輪太陽,射出燒灼的光束,地上一路焦黑 */
    tSun(G, c, m) {
      m.fx.forEach(f => { if (f.mesh) f.mesh.visible = false; });
      const x = G.p.x, z = G.p.z, a = c.aim, L = 9;
      const ex = x + Math.sin(a) * L, ez = z + Math.cos(a) * L;
      V.tele(x, z, { shape: 'line', ang: a, w: 1.1, len: L, color: 0xffb040, dur: 0.08, hold: 0.1, op: 0.6 });
      V.later(0.08, () => {
        V.beam(x + Math.sin(a) * 0.6, 0.9, z + Math.cos(a) * 0.6, ex, 0.9, ez, { w: 1, color: 0xff9a30, hot: 0xfff0c0, life: 2.4, grow: 0.12, scroll: 10, noise: 0.6, op: 0.6 });
        V.beam(x + Math.sin(a) * 0.6, 0.9, z + Math.cos(a) * 0.6, ex, 0.9, ez, { w: 0.35, color: 0xffd070, hot: 0xffffff, life: 2.4, grow: 0.1, scroll: 16, noise: 0.2, op: 0.7 });
        V.emit({ x: x + Math.sin(a) * 0.6, y: 0.9, z: z + Math.cos(a) * 0.6, cell: 'glow', color: 0xffb040, size: 1.6, life: 2.4, alpha: 0.7 });
        V.rays(x + Math.sin(a) * 0.6, 0.9, z + Math.cos(a) * 0.6, { color: 0xffb040, size: 2.6, life: 2.4, spin: 1.5, op: 0.6 });
        for (let d = 1.5; d < L; d += 1.5) V.later(d * 0.03, () => V.mark(x + Math.sin(a) * d, z + Math.cos(a) * d, { map: 'scorch', r: 0.8, color: 0x2a1408, alpha: 0.5, normal: true, life: 3 }));
      });
      V.aura({ life: 2.5, every: 0.03, follow: false, x, z, fn: () => {
        const d = rand(0.8, L);
        V.emit({ x: x + Math.sin(a) * d + rand(-0.4, 0.4), y: 0.6, z: z + Math.cos(a) * d + rand(-0.4, 0.4), vy: rand(0.8, 1.8), cell: 'flame', rot: 0, color: 0xffc040, color1: 0xd04010, size: 0.45, size1: 0.05, life: 0.5, blend: 1 });
      } });
      V.light(x + Math.sin(a) * 4, z + Math.cos(a) * 4, 0xffa040, 1.5, 2.5);
    },
    /* 審判 XX:天使的號角 —— 金色光柱落在血最多的怪身上 */
    tJudgement() {},
    /* 世界 XXI:世界之環畫滿整個場地,時間停下來 */
    tWorld(G) {
      cardRing(G.p.x, G.p.z, 12, 3.2, { life: 1.5, turns: 0.4, y: 1.6 });
    },

    /* ═══ 組合 ═══ */
    /* 帝國權杖:權杖從天上砸進地面,隨機元素沿地面炸開 */
    tcScepter(G, c) {
      const p = ahead(G, c.aim, 1.4);
      V.tele(p.x, p.z, { r: 3.4, color: GOLD, dur: 0.06, hold: 0.15, op: 0.6 });
    },
    /* 皇家溫室:藤蔓纏住一圈的怪,花開在身邊 */
    tcGarden(G) {
      V.tele(G.p.x, G.p.z, { r: 3.6, color: 0x7ac050, dur: 0.08, hold: 0.2, op: 0.6 });
    },
    /* 愚者創世物語:五張牌從腳下飛起,金色的創世之光往上捲 */
    tcGenesis(G) {
      ['0', 'I', 'III', 'XVII', 'XXI'].forEach((g, i) => card(G.p.x + (i - 2) * 0.8, G.p.z, g, { color: GOLD, y: 2.2 + (2 - Math.abs(i - 2)) * 0.25, life: 1.2, size: 0.8 }));
      V.gather(G.p.x, 1, G.p.z, { color: GOLD, n: 20, r: 2.4, dur: 0.18, cell: 'star' });
    },
    /* 鋼鐵戰車:銀色的衝鋒,擋在前面的全被撞飛 */
    tcIron(G, c, m) {
      const f = m.from || G.p;
      V.tele(f.x, f.z, { shape: 'line', ang: c.aim, w: 1.6, len: 7.4, color: 0xc8d0e0, dur: 0.05, hold: 0.25, op: 0.6 });
      V.ribbon({ track: () => (G.p.dash ? { x: G.p.x, y: 0.7, z: G.p.z } : null), color: 0x9aa8c8, hot: 0xffffff, w: 1.4, n: 16, life: 0.3 });
      V.dome(G.p.x, G.p.z, { r: 0.9, color: 0xd0d8f0, life: 0.6, follow: true, op: 0.4 });
    },
    /* 隱密之輪:人化進霧裡,霧裡有牌在轉 */
    tcHidden(G) {
      ArcVfxSkill.tHermit(G);
      cardRing(G.p.x, G.p.z, 6, 1.2, { life: 2, turns: 1.5, track: () => G.p, y: 1 });
    },
    /* 審判日的因果報應:天秤的金紅光柱貫穿全場,之後身上一圈報應之光 */
    tcKarma(G) {
      const x = G.p.x, z = G.p.z;
      card(x, z, 'XX', { color: RED, size: 1.2, life: 1.2, y: 3 });
      V.tele(x, z, { r: 6, color: RED, dur: 0.1, hold: 0.2, op: 0.6 });
      V.mark(x, z, { map: 'rays', r: 1.8, color: 0xff7a5a, alpha: 0.6, life: 5, track: () => G.p, spin: 1 });
      V.aura({ life: 5, every: 0.12, fn: (px, pz) => { const a = rand(0, TAU); V.emit({ x: px + Math.sin(a) * 1.4, y: 0.2, z: pz + Math.cos(a) * 1.4, vy: 1.6, cell: 'twinkle', color: 0xffffff, color1: RED, size: 0.3, life: 0.6 }); } });
    },
    /* 靈魂死神:深紅的大鐮刀 */
    tcReaper(G, c) { ArcVfxSkill.tDeath(G, c); },
    /* 節制天平之塔:腳下立起一座光塔,雷從塔頂分六路劈出 */
    tcBalance(G) {
      V.beam(G.p.x, 0.1, G.p.z, G.p.x, 6, G.p.z, { w: 0.7, color: 0x8a9aff, hot: 0xffffff, life: 0.5, grow: 0.1, scroll: 12, op: 0.6 });
      V.dome(G.p.x, G.p.z, { r: 1, color: 0x8fdcff, life: 0.8, follow: true, op: 0.4 });
    },
    /* 巴別塔之大崩壞:天塌下來 —— 地面裂開冒出暗紫地獄火,碎石滿天掉 */
    tcBabel(G) {
      const x = G.p.x, z = G.p.z;
      card(x, z, 'XVI', { color: 0xa040ff, size: 1.2, life: 1.1, y: 3 });
      V.dome(x, z, { r: 1.1, color: 0xc0a0ff, life: 2, follow: true, op: 0.45 });
      for (let i = 0; i < 18; i++) {
        V.later(0.1 + i * 0.05, () => {
          const a = rand(0, TAU), d = rand(1.5, 9), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
          V.solid({ kind: 'rock', mode: 'phys', x: px, y: 7, z: pz, color: 0x5a4a70, size: rand(0.25, 0.5), vx: 0, vy: -6, vz: 0, spin: 6, life: 1, grav: 18 });
          V.later(0.45, () => { V.mark(px, pz, { map: 'cracks', r: 0.9, color: 0x1a0828, alpha: 0.6, normal: true, life: 2 }); V.burst(px, 0.3, pz, { n: 4, cell: 'flame', rot: 0, color: 0xc080ff, color1: 0x401070, speed: 2, up: 2, size: 0.6, size1: 0.05, life: 0.5, blend: 1 }); });
        });
      }
    },
    /* 日月交輝:月亮吃掉太陽 —— 頭上一圈日蝕,地上一圈火 */
    tcEclipse(G) {
      const sun = V.sprite(V.tex('glow'), G.p.x, 3.6, G.p.z, { add: true, color: 0xff7a3a, w: 3, h: 3, life: 4, update: (k, dt, s, it) => { s.position.set(G.p.x, 3.6, G.p.z); it.mat.opacity = Math.min(1, k * 10) * (k > 0.85 ? (1 - k) / 0.15 : 1) * 0.8; } });
      V.sprite(V.tex('glow'), G.p.x, 3.6, G.p.z, { color: 0x140a20, w: 1.5, h: 1.5, life: 4, update: (k, dt, s, it) => { s.position.set(G.p.x, 3.62, G.p.z + 0.01); it.mat.opacity = Math.min(1, k * 6) * (k > 0.85 ? (1 - k) / 0.15 : 1); } });
    },
    /* 星光審判:比星星大三倍的流星 */
    tcStarJudge(G, c, m) {
      m.fx.forEach(f => {
        if (!f.mesh) return;
        const p = f.mesh.position, t = f.life;
        f.mesh.visible = false;
        V.tele(p.x, p.z, { r: 2.8, color: SKY, dur: t, hold: 0.1, op: 0.65 });
        V.meteor(p.x, p.z, t, { h: 11, lean: 4, ang: c.aim + Math.PI, kind: 'shard', size: 1.1, color: SKY, hot: 0xffffff, rockColor: 0xe0f4ff, trail: 1.4, sparkle: 'star' });
      });
    },
    /* 宇宙超新星大爆炸:時間停住的 1.5 秒裡,一顆太陽在身上越縮越亮,最後炸開 */
    tcSupernova(G) {
      const x = G.p.x, z = G.p.z;
      card(x, z, 'XIX', { color: 0xffd070, size: 1.2, life: 1.2, y: 3 });
      V.aura({ life: 1.45, every: 0.03, follow: false, x, z, fn: (px, pz, dt, k) => {
        const a = rand(0, TAU), d = rand(4, 8);
        V.emit({ x: px + Math.sin(a) * d, y: rand(0.4, 2.5), z: pz + Math.cos(a) * d, vx: -Math.sin(a) * d / 0.5, vy: 0, vz: -Math.cos(a) * d / 0.5, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xffc060, size: 0.4, life: 0.5, alpha: 0.9 });
      } });
      V.tele(x, z, { r: 12, color: 0xffc060, dur: 1.45, hold: 0.05, op: 0.45 });
    },
    /* 天真的啟示:牌化成一道星光,人跟著瞬移 */
    tcRevelation(G, c, m) {
      const f = m.from || G.p;
      V.beam(f.x, 0.8, f.z, G.p.x, 0.8, G.p.z, { w: 0.9, color: GOLD, hot: 0xffffff, life: 0.35, scroll: -12, op: 0.6 });
      card(G.p.x, G.p.z, '0', { color: GOLD, size: 0.8, life: 0.8 });
      V.wall(G.p.x, G.p.z, { r0: 1.1, r1: 1.2, h: 2.6, color: 0x7a9ae8, hot: 0xe8f0ff, life: 1, scroll: -1.2, rise: 0.25, op: 0.4, follow: true, fin: 0.12 });
    },
    /* 三位一體‧聖王加冕:三道金光從天上降下,在身邊圍成一頂王冠 */
    tcCrown(G) {
      const x = G.p.x, z = G.p.z;
      card(x, z, 'IV', { color: GOLD, size: 1.2, life: 1.2, y: 3 });
      V.tele(x, z, { r: 5, color: GOLD, dur: 0.1, hold: 0.2, op: 0.6 });
      V.dome(x, z, { r: 1.2, color: GOLD, life: 1.5, follow: true, op: 0.5 });
    },
    /* 愛的誓約:粉紅的扇形一劃,緞帶綁住被打中的怪 */
    tcVow(G, c) {
      V.tele(G.p.x, G.p.z, { shape: 'cone', ang: c.aim, r: 4.2, arc: 2, color: PINK, dur: 0.06, hold: 0.15, op: 0.6 });
    },
    /* 命運逆轉‧王者之輪:一圈牌倒著轉,人消失在牌陣裡 */
    tcReverse(G) {
      cardRing(G.p.x, G.p.z, 10, 2.4, { life: 1.4, turns: -2.5, close: true, track: () => G.p });
      V.aura({ life: 6, every: 0.08, fn: (x, z) => { const a = rand(0, TAU); V.emit({ x: x + Math.sin(a) * 0.5, y: rand(0.3, 1), z: z + Math.cos(a) * 0.5, vy: 1.4, cell: 'twinkle', color: 0xffffff, color1: GOLD, size: 0.3, life: 0.5 }); } });
    },
    /* 倒懸之鐮:倒吊 1 秒蓄力(地上的圈慢慢填滿),然後鐮刀十字環掃 */
    tcGallows(G) {
      V.tele(G.p.x, G.p.z, { r: 3.5, color: 0xa98cff, dur: 1, hold: 0.05, op: 0.6 });
      ArcVfxSig.tHanged.shock(G.p.x, G.p.z);
    },
    /* 末日審判‧月蝕:時間停住,一輪黑月升起;時間一動,月光審判全場 */
    tcDoom(G) {
      const x = G.p.x, z = G.p.z;
      card(x, z, 'XVIII', { color: 0x8090d0, size: 1.2, life: 1.3, y: 3 });
      V.tele(x, z, { r: 12, color: 0x8090d0, dur: 1.45, hold: 0.05, op: 0.4 });
    }
  });

  /* ═════════ 招牌:取代共用的光圈、爆炸、斬擊、閃電 ═════════ */
  /* 皇帝的石板敲地 */
  const stomp = (x, z, r, color) => {
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * TAU + Math.PI / 4;
      V.later(i * 0.02, () => V.solid({ kind: 'slab', mode: 'grow', x: x + Math.sin(a) * r * 0.75, y: 0, z: z + Math.cos(a) * r * 0.75, ang: a, color: 0x9a8a6a, h: 1, w: 0.7, t: 0.08, hold: 0.35, sink: 0.3 }));
    }
    V.mark(x, z, { map: 'cracks', r: r * 1.1, color: 0x2a1c0c, alpha: 0.6, normal: true, life: 2 });
    V.wall(x, z, { r0: 0.3, r1: r, h: 0.5, color, hot: 0xfff2c0, life: 0.3, op: 0.6 });
    V.debris(x, 0.3, z, { n: 7, color: 0x8a7a60, speed: 5, up: 4, size: 0.16 });
    V.burst(x, 0.2, z, { n: 8, cell: 'smoke', color: 0x7a6a58, speed: 3, flat: true, size: 0.9, size1: 1.8, life: 0.7, alpha: 0.45, blend: 1, drag: 2 });
    V.kick(0.2); V.hitstop(0.06, 0.85);
  };
  /* 一張大牌砸在地上:元素波 */
  const ELEM = { fire: [0xff6a20, 0xfff0b0, 'flame'], ice: [0x6ac0f0, 0xe8f8ff, 'snow'], thunder: [0x8a9aff, 0xffffff, 'spark'] };
  const elemOf = (color) => color === ARC_ELEM_COLOR.fire ? 'fire' : color === ARC_ELEM_COLOR.ice ? 'ice' : 'thunder';
  const elemWave = (x, z, r, el) => {
    const [c, h, cell] = ELEM[el];
    V.wall(x, z, { r0: 0.5, r1: r, h: 0.9, color: c, hot: h, life: 0.45, op: 0.6 });
    V.burst(x, 0.4, z, { n: 18, cell, stretch: cell === 'spark', color: h, color1: c, speed: r * 2, flat: true, size: 0.45, size1: 0.05, life: 0.45, drag: 2, rot: 0, blend: el === 'thunder' ? 0 : 1 });
    if (el === 'fire') V.mark(x, z, { map: 'scorch', r: r * 0.8, color: 0x1a0804, alpha: 0.55, normal: true, life: 2.5 });
    if (el === 'ice') V.mark(x, z, { map: 'frost', r: r * 0.9, color: 0x5aa8e0, alpha: 0.55, normal: true, life: 2.5 });
    if (el === 'thunder') for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + rand(0, 1); V.zapBase(x, 0.5, z, x + Math.sin(a) * r, 0.3, z + Math.cos(a) * r, c, { w: 0.18, branches: 1 }); }
  };
  /* 鐮刀:兩層弧光 + 黑羽 */
  const scythe = (o, color, hot, k) => {
    V.slashBase(Object.assign({}, o, { color, hot, thick: 0.5 * k, r: o.r * 1.05, dur: 0.1, life: 0.45, y: 0.9, tilt: -0.2 }));
    V.slashBase(Object.assign({}, o, { color: 0x1a1024, hot: color, thick: 0.25 * k, r: o.r * 0.85, dur: 0.13, life: 0.4, y: 0.5, sparks: false }));
    const cx = o.x + Math.sin(o.ang) * o.r * 0.6, cz = o.z + Math.cos(o.ang) * o.r * 0.6;
    V.burst(cx, 1, cz, { n: 10, cell: 'feather', color: 0x2a1840, speed: 3, up: 1, size: 0.5, life: 1.2, grav: -1.2, spin: 3, blend: 1, spread: 2 });
    V.mark(cx, cz, { map: 'cracks', r: o.r * 0.5, color: 0x1a0828, alpha: 0.5, normal: true, life: 1.4 });
    V.kick(0.15);
  };
  /* 時間停住時的鐘面 */
  const clock = (x, z, r, color, life) => {
    V.mark(x, z, { map: 'hexgrid', r, color, alpha: 0.3, life, grow: 0.3, spin: 0.15 });
    V.wall(x, z, { r0: r, r1: r, h: 0.35, color, hot: 0xffffff, life, op: 0.4, fin: 0.2 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; V.later(i * 0.02, () => V.glyph(x + Math.sin(a) * r * 0.85, 0.3, z + Math.cos(a) * r * 0.85, i % 3 ? '·' : '✦', color, { size: 0.9, life: life - 0.1, rise: 0 })); }
  };

  Object.assign(ArcVfxSig, {
    tFool: { shock: false, puff: false },
    tMagician: {
      orb: (b) => ({ color: b.color, hot: 0xffffff, halo: 1.5, core: 0.55, ribbon: { w: 0.5 }, pulse: 14,
        trail: (bb) => { if (Math.random() < 0.6) V.emit({ x: bb.x, y: 0.8, z: bb.z, vx: rand(-1, 1), vy: rand(0, 1.2), vz: rand(-1, 1), cell: bb.elem === 'fire' ? 'flame' : bb.elem === 'ice' ? 'snow' : 'spark', rot: 0, color: 0xffffff, color1: bb.color, size: 0.35, size1: 0.05, life: 0.35, blend: bb.elem === 'thunder' ? 0 : 1 }); },
        end: (bb) => elemWave(bb.x, bb.z, 1.4, bb.elem) }),
      puff: () => {},
      hit: (e) => { chip(e, { color: 0xc0a0ff, cell: 'card', n: 4, speed: 3, blend: true, spin: 9 }); V.glyph(e.x, 1.8, e.z, 'I', GOLD, { size: 0.7, life: 0.5, rise: 0.3 }); }
    },
    tPriestess: {
      puff: (x, z) => {
        V.mark(x, z, { map: 'hexgrid', r: 1.4, color: 0x9ab8ff, alpha: 0.45, life: 1.2, grow: 0.2 });
        V.burst(x, 2.6, z, { n: 10, cell: 'twinkle', color: 0xffffff, color1: 0x9ab8ff, speed: 1.5, size: 0.3, life: 0.8, grav: 1 });
      }
    },
    tEmpress: {
      spike: (x, z) => {
        V.mark(x, z, { map: 'swirl', r: 1.2, color: 0x3a6a22, alpha: 0.55, normal: true, life: 2, grow: 0.3, spin: 0.5 });
        V.spires(x, z, { n: 5, r: 0.8, ring: true, kind: 'spire', color: 0x4a7a2a, h: 0.8, w: 0.18, lean: 0.7, hold: 0.8, dust: false });
        V.beam(x, 0.1, z, x, 1.5, z, { w: 0.18, color: 0x5aa040, hot: 0xc8f0a0, life: 1.2, grow: 0.2, noise: 0, scroll: 0, op: 0.8 });
        V.later(0.15, () => {
          for (let i = 0; i < 12; i++) {
            const a = i / 12 * TAU;
            V.emit({ x, y: 1.5, z, vx: Math.sin(a) * 2, vy: 0.3, vz: Math.cos(a) * 2, cell: 'petal', color: 0xfff0a0, color1: 0xffb020, size: 0.5, life: 1, rot: -a, drag: 4, blend: 1 });
          }
          V.emit({ x, y: 1.5, z, cell: 'rose', color: 0x8a5a20, size: 0.6, life: 1, blend: 1 });
          V.rays(x, 1.5, z, { color: 0xffd040, size: 2.2, life: 0.5, op: 0.6 });
        });
      }
    },
    tEmperor: {
      shock: (x, z, r) => { stomp(x, z, r, GOLD); V.glyph(x, 1.8, z, 'IV', GOLD, { size: 1.1, life: 0.7 }); },
      hit: (e) => chip(e, { color: GOLD, cell: 'spark', n: 8, speed: 7, kind: 'rock', kc: 0x8a7a60 })
    },
    tHierophant: {
      zap: (x1, y1, z1, x2, y2, z2) => {
        skyLance(x2, z2, 0xffd860, { w: 0.5 });
        for (let i = 0; i < 4; i++) {
          const a = i / 4 * TAU + 0.785, sx = x2 + Math.sin(a) * 1.8, sz = z2 + Math.cos(a) * 1.8;
          V.later(0.08 + i * 0.04, () => V.beam(sx, 1.6, sz, x2, 0.8, z2, { w: 0.12, color: 0xd8b040, hot: 0xfff6c8, life: 1.3, grow: 0.08, noise: 0, scroll: 4, op: 0.8 }));
        }
        V.glyph(x2, 2.4, z2, 'V', 0xffe070, { size: 1, life: 1.4, rise: 0 });
        V.hitstop(0.05);
      },
      hit: (e) => chip(e, { color: 0xffe070, cell: 'twinkle', n: 6 })
    },
    tLovers: {
      orb: { color: PINK, hot: 0xffffff, halo: 1.6, core: 0.5, pulse: 10,
        trail: (b) => V.emit({ x: b.x, y: 0.8, z: b.z, vx: rand(-0.5, 0.5), vy: rand(0.5, 1.2), vz: rand(-0.5, 0.5), cell: 'heart', color: 0xffd0e8, color1: PINK, size: 0.32, life: 0.6, rot: 0, blend: 1 }),
        end: (b) => V.burst(b.x, 0.9, b.z, { n: 10, cell: 'heart', color: 0xffd0e8, color1: PINK, speed: 3, up: 1.5, size: 0.42, life: 0.8, rot: 0, blend: 1 }) },
      puff: (x, z) => {
        V.mark(x, z, { map: 'rays', r: 0.9, color: PINK, alpha: 0.6, life: 0.6 });
        V.burst(x, 1.6, z, { n: 3, cell: 'heart', color: 0xffffff, color1: PINK, speed: 0.6, up: 1, size: 0.4, life: 1.6, rot: 0, grav: 0.4, blend: 1 });
      },
      hit: (e) => chip(e, { color: PINK, cell: 'heart', n: 5, speed: 3, blend: true })
    },
    tChariot: {
      puff: (x, z) => {
        V.mark(x, z, { map: 'scorch', r: 0.5, color: 0x3a2a10, alpha: 0.45, normal: true, life: 1.6 });
        V.burst(x, 0.2, z, { n: 3, cell: 'spark', stretch: true, color: 0xffffff, color1: GOLD, speed: 4, up: 2, size: 0.4, life: 0.25, grav: -8 });
        V.burst(x, 0.2, z, { n: 2, cell: 'smoke', color: 0x8a7458, speed: 1.2, up: 0.5, size: 0.7, size1: 1.4, life: 0.5, alpha: 0.4, blend: 1 });
      },
      hit: (e) => { chip(e, { color: GOLD, cell: 'spark', n: 9, speed: 8, kind: 'rock', kc: 0x8a7458 }); V.nova(e.x, 0.7, e.z, { r: 1, color: 0xffd060, life: 0.18 }); V.hitstop(0.05, 0.8); }
    },
    tJustice: {
      zap: (x1, y1, z1, x2, y2, z2) => {
        V.solid({ kind: 'shard', mode: 'phys', x: x2, y: 6, z: z2, vx: 0, vy: -40, vz: 0, grav: 0, size: 0.9, color: 0xfff0b0, life: 0.14, spin: 0 });
        V.later(0.12, () => {
          skyLance(x2, z2, 0xffe070, { w: 0.35, life: 0.3 });
          V.slashBase({ x: x2, z: z2, ang: 0, r: 1.2, wide: TAU, color: 0xffe070, hot: 0xffffff, thick: 0.2, dur: 0.06, life: 0.3, y: 0.3 });
        });
      },
      shock: (x, z) => {
        V.later(0.12, () => {
          V.glyph(x, 2.4, z, '⚖︎', 0xffe070, { size: 1.2, life: 0.8 });
          V.mark(x, z, { map: 'cracks', r: 1.1, color: 0x3a2a10, alpha: 0.5, normal: true, life: 1.4 });
          V.hitstop(0.07);
        });
      },
      hit: (e) => chip(e, { color: 0xffe070, cell: 'star', n: 9, speed: 6 })
    },
    tHermit: {
      puff: (x, z) => {
        V.burst(x, 0.6, z, { n: 12, cell: 'smoke', color: 0x6a5aa0, color1: 0x2a1840, speed: 1.5, size: 1.1, size1: 2.2, life: 1.2, alpha: 0.55, blend: 1 });
        V.emit({ x: x + 0.4, y: 1.3, z, cell: 'glow', color: 0xffc860, size: 2.4, size1: 0.6, life: 0.3, alpha: 0.8 });
      }
    },
    tWheel: {
      shock: (x, z) => {
        cardRing(x, z, 8, 1.6, { life: 0.9, turns: 2.5, close: true, track: () => V.G.p });
        V.mark(x, z, { map: 'hexgrid', r: 1.8, color: GOLD, alpha: 0.4, life: 0.9, spin: 4 });
        V.later(0.85, () => { const p = V.G.p; V.burst(p.x, 1.2, p.z, { n: 16, cell: 'star', color: 0xffffff, color1: GOLD, speed: 4, size: 0.32, life: 0.6 }); V.rays(p.x, 1.2, p.z, { color: GOLD, size: 2.6, life: 0.3, op: 0.6 }); });
      }
    },
    tStrength: {
      shock: (x, z) => {
        V.nova(x, 0.8, z, { r: 1.8, color: 0xe04020, hot: 0xffc080, life: 0.3, op: 0.6 });
        V.wall(x, z, { r0: 0.4, r1: 2.2, h: 0.6, color: 0xff6a30, hot: 0xffd0a0, life: 0.35, op: 0.6 });
        V.glyph(x, 2.2, z, 'XI', 0xff8a50, { size: 1, life: 0.7 });
        V.kick(0.12);
      }
    },
    tHanged: {
      shock: (x, z) => {
        V.dome(x, z, { r: 1.1, color: PURPLE, life: 1.5, follow: true, op: 0.5 });
        V.aura({ life: 1.5, every: 0.04, fn: (px, pz) => V.emit({ x: px + rand(-0.8, 0.8), y: 0.1, z: pz + rand(-0.8, 0.8), vy: rand(2, 3.5), cell: 'star', color: 0xffffff, color1: PURPLE, size: 0.28, life: 0.8, spin: 3 }) });
        V.mark(x, z, { map: 'hexgrid', r: 1.3, color: PURPLE, alpha: 0.4, life: 1.5, track: () => V.G.p });
      }
    },
    tDeath: {
      slash: (o) => scythe(o, 0x7a50c0, 0xe0d0ff, 1),
      hit: (e) => { chip(e, { color: 0x9070d0, cell: 'wisp', n: 4, speed: 2, up: 2, grav: 1 }); V.hitstop(0.05, 0.8); }
    },
    tTemperance: {},
    tDevil: {
      zap: (x1, y1, z1, x2, y2, z2) => {
        V.beam(x1, 0.8, z1, x2, 0.8, z2, { w: 0.16, color: 0xa01030, hot: 0xff8090, life: 0.5, grow: 0.08, noise: 0, scroll: -10, op: 0.85 });
        for (let i = 0; i < 10; i++) {
          const k = i / 10;
          V.emit({ x: x1 + (x2 - x1) * k, y: 0.8, z: z1 + (z2 - z1) * k, vx: (x2 - x1) * 1.6, vz: (z2 - z1) * 1.6, cell: 'drop', color: 0xff6080, color1: 0x800020, size: 0.3, life: 0.5 * (1 - k) + 0.05, blend: 1 });
        }
        V.mark(x1, z1, { map: 'swirl', r: 0.9, color: 0x500818, alpha: 0.5, normal: true, life: 1 });
      },
      hit: (e) => chip(e, { color: 0xc02040, cell: 'drop', n: 6, speed: 3, blend: true })
    },
    tTower: {
      zap: (x1, y1, z1, x2, y2, z2) => {
        V.zapBase(x2 + rand(-0.6, 0.6), 7, z2 + rand(-0.6, 0.6), x2, 0.3, z2, 0x8a7aff, { w: 0.22, branches: 2 });
        V.mark(x2, z2, { map: 'cracks', r: 0.9, color: 0x1a1430, alpha: 0.55, normal: true, life: 1.4 });
        V.solid({ kind: 'rock', mode: 'phys', x: x2 + rand(-0.3, 0.3), y: 4, z: z2 + rand(-0.3, 0.3), color: 0x6a5a80, size: 0.3, vx: 0, vy: -3, vz: 0, spin: 8, life: 0.7 });
        V.debris(x2, 0.4, z2, { n: 3, color: 0x6a5a80, speed: 3, up: 3, size: 0.12 });
      },
      hit: (e) => chip(e, { color: 0x9a8aff, cell: 'spark', n: 6, speed: 6 })
    },
    tStar: {
      puff: (x, z) => {
        V.nova(x, 0.5, z, { r: 2, color: SKY, hot: 0xffffff, life: 0.35, op: 0.6 });
        V.rays(x, 0.8, z, { color: SKY, size: 3.6, life: 0.3, op: 0.7 });
        V.burst(x, 0.6, z, { n: 18, cell: 'star', color: 0xffffff, color1: SKY, speed: 6, up: 1.5, size: 0.4, life: 0.7, grav: -4, drag: 1 });
        V.debris(x, 0.4, z, { kind: 'shard', n: 5, color: 0xc8ecff, speed: 4, up: 5, size: 0.14 });
        V.mark(x, z, { map: 'cracks', r: 1.6, color: 0x1a3050, alpha: 0.55, normal: true, life: 2 });
        V.kick(0.15); V.hitstop(0.06);
      },
      shock: false,
      hit: (e) => chip(e, { color: SKY, cell: 'star', n: 6 })
    },
    tMoon: {
      shock: (x, z) => {
        V.mark(x, z, { map: 'swirl', r: 8, color: 0x2a3060, alpha: 0.3, normal: true, life: 4, grow: 0.8, spin: 0.2 });
        for (let i = 0; i < V.N(34); i++) {
          const a = rand(0, TAU), d = rand(0, 9);
          V.emit({ x: x + Math.sin(a) * d, y: 0.3, z: z + Math.cos(a) * d, vx: rand(-0.4, 0.4), vz: rand(-0.4, 0.4), cell: 'smoke', color: 0x8090d0, size: 2, size1: 3.4, life: 3.8, alpha: 0.3, fadeIn: 0.3, blend: 1 });
        }
      }
    },
    tSun: {
      zone: { circle: false },
      hit: (e) => chip(e, { color: 0xff8a30, cell: 'flame', n: 3, speed: 2, up: 1.5, grav: 2, blend: true })
    },
    tJudgement: {
      zap: (x1, y1, z1, x2, y2, z2) => {
        skyLance(x2, z2, 0xffd040, { w: 0.9, h: 10, life: 0.6, r: 1.4 });
        V.burst(x2, 4, z2, { n: 10, cell: 'feather', color: 0xffffff, color1: 0xfff0c0, speed: 1.5, size: 0.5, life: 1.4, grav: -1, spin: 3, blend: 1, spread: 1.5 });
      },
      shock: (x, z) => { V.glyph(x, 3, z, 'XX', 0xffd040, { size: 1.2, life: 1 }); V.rays(x, 1, z, { color: 0xffd040, size: 3, life: 0.35, op: 0.6 }); V.hitstop(0.06); },
      hit: (e) => chip(e, { color: 0xffd040, cell: 'twinkle', n: 6 })
    },
    tWorld: {
      shock: (x, z) => { clock(x, z, 8, 0xc8b8ff, 1.5); V.wall(x, z, { r0: 0.5, r1: 9, h: 0.4, color: 0xc8b8ff, hot: 0xffffff, life: 0.5, op: 0.45 }); }
    },

    tcScepter: {
      shock: (x, z, r, color) => {
        if (r < 4) {
          V.beam(x, 7, z, x, 0.2, z, { w: 0.7, color: GOLD, hot: 0xfff2c0, life: 0.25, grow: 0.05, scroll: -18, op: 0.6 });
          stomp(x, z, r, GOLD);
        } else elemWave(x, z, r, elemOf(color));
      },
      hit: (e) => chip(e, { color: GOLD, cell: 'spark', n: 8, speed: 7, kind: 'rock', kc: 0x8a7a60 })
    },
    tcGarden: {
      shock: (x, z, r) => {
        V.spires(x, z, { n: 12, r: r * 0.85, ring: true, kind: 'spire', color: 0x4a7a2a, h: 1.2, w: 0.22, lean: 0.6, hold: 1.6, dustColor: 0x5a4a30 });
        V.mark(x, z, { map: 'swirl', r, color: 0x3a6a22, alpha: 0.5, normal: true, life: 2.2, grow: 0.3, spin: 0.3 });
        V.burst(x, 0.3, z, { n: 20, cell: 'petal', color: 0xffe0f0, color1: 0xff8ac0, speed: 4, up: 2, size: 0.4, life: 1, grav: -2, spin: 4, blend: 1 });
      },
      hit: (e) => { chip(e, { color: 0x7ac050, cell: 'leaf', n: 5, speed: 2, blend: true }); V.spires(e.x, e.z, { n: 3, r: 0.5, ring: true, kind: 'spire', color: 0x4a7a2a, h: 0.9, w: 0.15, lean: -0.5, hold: 1.6, dust: false }); }
    },
    tcGenesis: {
      shock: (x, z) => {
        V.wall(x, z, { r0: 0.8, r1: 1, h: 6, color: 0xffc040, hot: 0xfff6d0, life: 0.9, scroll: 2, twist: 1.5, op: 0.5, fin: 0.1 });
        V.rays(x, 2, z, { color: GOLD, size: 5, life: 0.6, op: 0.5 });
        V.aura({ life: 6, every: 0.1, fn: (px, pz) => V.emit({ x: px + rand(-0.5, 0.5), y: 0.2, z: pz + rand(-0.5, 0.5), vy: 1.5, cell: 'star', color: 0xffffff, color1: GOLD, size: 0.25, life: 0.6 }) });
      }
    },
    tcIron: {
      puff: (x, z) => {
        V.mark(x, z, { map: 'scorch', r: 0.6, color: 0x202430, alpha: 0.5, normal: true, life: 1.8 });
        V.burst(x, 0.2, z, { n: 4, cell: 'spark', stretch: true, color: 0xffffff, color1: 0x9ab0e0, speed: 5, up: 2, size: 0.4, life: 0.25, grav: -8 });
      },
      hit: (e) => { chip(e, { color: 0xc8d0e0, cell: 'spark', n: 10, speed: 9, kind: 'shard', kc: 0xb0b8c8 }); V.rays(e.x, 0.9, e.z, { color: 0xd8e0ff, size: 2.2, life: 0.2 }); V.hitstop(0.07, 0.85); V.kick(0.1); }
    },
    tcHidden: { puff: (x, z) => ArcVfxSig.tHermit.puff(x, z) },
    tcKarma: {
      shock: (x, z, r) => {
        V.later(0.1, () => {
          V.nova(x, 0.6, z, { r, color: 0xe04030, hot: 0xffd0a0, life: 0.45, op: 0.5 });
          V.wall(x, z, { r0: 0.5, r1: r, h: 1.4, color: 0xff6a4a, hot: 0xffe0c0, life: 0.5, op: 0.55 });
          for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; V.later(i * 0.03, () => skyLance(x + Math.sin(a) * r * 0.7, z + Math.cos(a) * r * 0.7, 0xff7a5a, { w: 0.4, life: 0.35, op: 0.5 })); }
          V.glyph(x, 3, z, '⚖︎', 0xffb090, { size: 1.6, life: 1.2 });
          V.mark(x, z, { map: 'cracks', r: r * 0.8, color: 0x2a0c08, alpha: 0.5, normal: true, life: 2.5 });
          V.kick(0.3); V.hitstop(0.1, 0.9);
        });
      },
      hit: (e) => chip(e, { color: 0xff7a5a, cell: 'twinkle', n: 6 }),
      ultLight: 0xff9a7a
    },
    tcReaper: {
      slash: (o) => { scythe(o, 0xc03060, 0xffd0e0, 1.3); V.later(0.05, () => scythe(Object.assign({}, o, { ang: o.ang + 0.25 }), 0x801040, 0xffa0c0, 0.8)); },
      hit: (e) => {
        chip(e, { color: 0xc03060, cell: 'wisp', n: 4, speed: 2, up: 2, grav: 1 });
        if (e.hp <= 0 && V.G) { const p = V.G.p; V.emit({ x: e.x, y: 1, z: e.z, vx: (p.x - e.x) * 2, vy: 1, vz: (p.z - e.z) * 2, cell: 'wisp', color: 0xffffff, color1: 0x60e090, size: 0.6, life: 0.5 }); }
        V.hitstop(0.05, 0.8);
      }
    },
    tcBalance: {
      shock: (x, z, r) => {
        V.nova(x, 0.6, z, { r, color: 0x6a7aff, hot: 0xffffff, life: 0.35, op: 0.5 });
        V.mark(x, z, { map: 'cracks', r: r * 0.9, color: 0x1a1a3a, alpha: 0.5, normal: true, life: 2 });
        V.kick(0.2);
      },
      zap: (x1, y1, z1, x2, y2, z2) => V.zapBase(x1, 5, z1, x2, 0.3, z2, 0x8a9aff, { w: 0.22, branches: 2 }),
      hit: (e) => chip(e, { color: 0x9aaaff, cell: 'spark', n: 7, speed: 7 })
    },
    tcBabel: {
      shock: (x, z, r) => {
        if (r > 8) {
          V.wall(x, z, { r0: 0.6, r1: r, h: 2.2, color: 0x6020a0, hot: 0xd0a0ff, life: 0.7, op: 0.5, twist: 1 });
          V.mark(x, z, { map: 'cracks', r: r * 0.7, color: 0x14061e, alpha: 0.6, normal: true, life: 3 });
          V.kick(0.45); V.hitstop(0.12, 0.9);
        } else {
          V.nova(x, 0.6, z, { r, color: 0x8030d0, hot: 0xe0c0ff, life: 0.5, op: 0.5 });
          V.rays(x, 1, z, { color: 0xa060ff, size: 6, life: 0.5, op: 0.5 });
        }
      },
      hit: (e) => chip(e, { color: 0x9040e0, cell: 'flame', n: 4, speed: 2, up: 2, grav: 2, blend: true }),
      ultLight: 0xb080ff
    },
    tcEclipse: {
      zone: { circle: false,
        init: (z) => {
          V.mark(z.x, z.z, { map: 'scorch', r: z.r, color: 0x1a0c14, alpha: 0.35, normal: true, life: z.life, grow: 0.3, track: () => V.G.p });
          V.wall(z.x, z.z, { r0: z.r * 0.6, r1: z.r, h: 0.8, color: 0xff7a3a, hot: 0xffd0a0, life: 0.5, op: 0.5 });
        },
        tick: (z, dt) => {
          if (Math.random() < dt * 22) { const a = rand(0, TAU), p = V.G.p; V.emit({ x: p.x + Math.sin(a) * z.r, y: 0.15, z: p.z + Math.cos(a) * z.r, vy: rand(1.5, 2.5), cell: 'flame', rot: 0, color: 0xffa040, color1: 0x8a2010, size: 0.6, size1: 0.05, life: 0.5, blend: 1 }); }
          if (Math.random() < dt * 5) { const a = rand(0, TAU), d = rand(0, z.r), p = V.G.p; V.emit({ x: p.x + Math.sin(a) * d, y: 0.3, z: p.z + Math.cos(a) * d, vy: 0.5, cell: 'smoke', color: 0x3a2030, size: 1.2, size1: 2, life: 1.2, alpha: 0.35, blend: 1 }); }
        } },
      hit: (e) => chip(e, { color: 0xff7a3a, cell: 'flame', n: 3, speed: 2, up: 1.5, grav: 2, blend: true })
    },
    tcStarJudge: {
      puff: (x, z) => {
        V.nova(x, 0.5, z, { r: 3.2, color: SKY, hot: 0xffffff, life: 0.45, op: 0.6 });
        V.wall(x, z, { r0: 0.6, r1: 3.4, h: 1, color: 0x6ac0f0, hot: 0xffffff, life: 0.45, op: 0.55 });
        V.rays(x, 1, z, { color: SKY, size: 6, life: 0.4, op: 0.6 });
        V.spires(x, z, { n: 8, r: 2.2, ring: true, kind: 'shard', color: 0xc8ecff, h: 1.4, w: 0.35, lean: 0.6, hold: 0.8, dust: false });
        V.burst(x, 0.6, z, { n: 24, cell: 'star', color: 0xffffff, color1: SKY, speed: 8, up: 2, size: 0.45, life: 0.8, grav: -4, drag: 1 });
        V.mark(x, z, { map: 'cracks', r: 2.8, color: 0x1a3050, alpha: 0.55, normal: true, life: 2.5 });
        V.kick(0.3); V.hitstop(0.1, 0.9);
      },
      shock: false,
      hit: (e) => chip(e, { color: SKY, cell: 'star', n: 7 })
    },
    tcSupernova: {
      shock: (x, z, r) => {
        V.nova(x, 0.8, z, { r: r * 0.7, color: 0xffb040, hot: 0xffffff, life: 0.6, op: 0.55 });
        V.wall(x, z, { r0: 1, r1: r, h: 1.6, color: 0xffc060, hot: 0xffffff, life: 0.6, op: 0.5 });
        V.rays(x, 2, z, { color: 0xffd070, size: 10, life: 0.6, op: 0.55 });
        V.mark(x, z, { map: 'scorch', r: 5, color: 0x1a0c04, alpha: 0.5, normal: true, life: 3 });
        V.burst(x, 1, z, { n: 30, cell: 'star', color: 0xffffff, color1: 0xffc060, speed: 12, up: 1, size: 0.5, life: 0.9, drag: 1.5 });
        V.kick(0.5); V.hitstop(0.12, 0.9);
      },
      hit: (e) => { skyLance(e.x, e.z, 0xffd070, { w: 0.4, life: 0.35, op: 0.5 }); chip(e, { color: 0xffc060, cell: 'star', n: 5 }); },
      ultLight: 0xffe0a0
    },
    tcRevelation: { puff: (x, z) => V.burst(x, 1, z, { n: 10, cell: 'star', color: 0xffffff, color1: GOLD, speed: 3, size: 0.3, life: 0.5 }) },
    tcCrown: {
      shock: (x, z, r) => {
        for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; V.later(i * 0.06, () => skyLance(x + Math.sin(a) * 1.4, z + Math.cos(a) * 1.4, 0xffd040, { w: 0.6, h: 9, life: 0.5 })); }
        V.later(0.2, () => {
          V.wall(x, z, { r0: 0.8, r1: r, h: 1.2, color: 0xffc040, hot: 0xfff6d0, life: 0.5, op: 0.55 });
          for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; V.solid({ kind: 'shard', mode: 'grow', x: x + Math.sin(a) * 1.5, y: 0, z: z + Math.cos(a) * 1.5, ang: a, color: 0xffd060, h: 1.1, w: 0.3, t: 0.08, hold: 1, sink: 0.3, rx: 0.3 }); }
          V.mark(x, z, { map: 'rays', r: r * 0.8, color: 0xffd040, alpha: 0.45, life: 1.4 });
          V.kick(0.3); V.hitstop(0.1, 0.9);
        });
      },
      hit: (e) => chip(e, { color: 0xffd040, cell: 'twinkle', n: 6 }),
      ultLight: 0xffe070
    },
    tcVow: {
      slash: (o) => {
        V.slashBase(Object.assign({}, o, { color: PINK, hot: 0xffffff, thick: 0.45, dur: 0.12, life: 0.45, y: 0.8 }));
        const cx = o.x + Math.sin(o.ang) * o.r * 0.6, cz = o.z + Math.cos(o.ang) * o.r * 0.6;
        V.burst(cx, 1, cz, { n: 16, cell: 'heart', color: 0xffd0e8, color1: PINK, speed: 4, up: 1, size: 0.4, life: 0.9, rot: 0, spread: 2, blend: 1 });
      },
      hit: (e) => { chip(e, { color: PINK, cell: 'heart', n: 4, speed: 2, blend: true }); V.mark(e.x, e.z, { map: 'swirl', r: 0.7, color: 0xd04080, alpha: 0.5, normal: true, life: 3, track: () => (e.hp > 0 ? e : null), spin: 3 }); }
    },
    tcReverse: {
      shock: (x, z, r) => {
        V.wall(x, z, { r0: r, r1: 0.6, h: 1, color: GOLD, hot: 0xfff2c0, life: 0.45, op: 0.55, twist: -3, spin: -8 });
        V.mark(x, z, { map: 'hexgrid', r, color: GOLD, alpha: 0.4, life: 1, spin: -3 });
        V.rays(x, 1, z, { color: GOLD, size: 4, life: 0.4, spin: -3, op: 0.5 });
        V.kick(0.25);
      },
      hit: (e) => chip(e, { color: GOLD, cell: 'card', n: 4, speed: 3, blend: true, spin: 9 }),
      ultLight: 0xffe0a0
    },
    tcGallows: {
      shock: false,
      slash: (o) => {
        V.slashBase(Object.assign({}, o, { color: 0x8a60d0, hot: 0xe8dcff, thick: 0.4, dur: 0.08, life: 0.4, y: 0.7 }));
        if (!o.ang) {
          const p = V.G.p;
          V.wall(p.x, p.z, { r0: 0.5, r1: o.r, h: 0.7, color: 0x8a60d0, hot: 0xe8dcff, life: 0.35, op: 0.55, twist: 2, spin: 14 });
          V.mark(p.x, p.z, { map: 'cracks', r: o.r, color: 0x1a0828, alpha: 0.5, normal: true, life: 1.6 });
          V.kick(0.2); V.hitstop(0.08, 0.85);
        }
      },
      hit: (e) => chip(e, { color: 0x9a70e0, cell: 'wisp', n: 4, speed: 2, up: 2, grav: 1 })
    },
    tcDoom: {
      shock: (x, z, r) => {
        if (r < 10) {
          clock(x, z, 8, 0x8090d0, 1.5);
          V.emit({ x, y: 5, z: z - 1.5, cell: 'moon', color: 0x302848, color1: 0x8090d0, size: 4, life: 1.8, rot: -0.4, fadeIn: 0.3, blend: 1 });
        } else {
          V.nova(x, 0.6, z, { r: 9, color: 0x8070d0, hot: 0xfff0c0, life: 0.6, op: 0.45 });
          V.wall(x, z, { r0: 0.8, r1: r, h: 1.4, color: 0x9a8ae0, hot: 0xfff2a0, life: 0.6, op: 0.5 });
          V.rays(x, 2, z, { color: 0xfff2a0, size: 8, life: 0.5, op: 0.5 });
          V.kick(0.45); V.hitstop(0.12, 0.9);
        }
      },
      hit: (e) => { skyLance(e.x, e.z, 0xc8b8ff, { w: 0.4, life: 0.4, op: 0.5 }); chip(e, { color: 0x9a8ae0, cell: 'star', n: 5 }); },
      ultLight: 0xc0b0ff
    }
  });
})();
