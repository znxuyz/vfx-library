/* ============================================
   秘儀地城 · 新出手方式的長相(v3.0)
   ────────────────────────────────────────────
   04p-casts.js 改了出手方式的招式,在這裡換上配合新打法的特效:
   反彈的金幣、埋在地上的荊棘、三段冰雹、持續的寒冰光束、會爆的詛咒印記、
   穿身衝撞、分裂火球、符文屏障牆、繞身小太陽、蓄力風波、三段地刺、
   蓄力巨斬、三段雷、旋風、白馬躍起。
   另外:所有大招出手時都加上電影黑邊、招式名牌、鏡頭推近與集中線
   (已經自己做了這一套的大招列在 V.ultSelf)。
   只改畫面,不碰傷害與判定。省電模式數量減半。
============================================ */

(() => {
  if (typeof ArcVfx === 'undefined') return;
  const V = ArcVfx;
  const SK = ArcVfxSkill;
  const SG = ArcVfxSig;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const ahead = (G, a, d) => ({ x: G.p.x + Math.sin(a) * d, z: G.p.z + Math.cos(a) * d });
  const alive = (G, e) => () => (e && e.hp > 0 && G.enemies.includes(e) ? e : null);
  const rings = (x, z, r, c, h, o) => V.shockRings && V.shockRings(x, z, r, c, h, o);

  /* ═════════ 所有大招:黑邊、名牌、推鏡、集中線 ═════════ */
  const SCHOOL = { rune: '盧恩', tarot: '塔羅', iching: '易經', astro: '占星', ganzhi: '干支', alchemy: '鍊金' };
  V.ultSelf = { aSunThrone: 1 };
  V.ultCine = function (G, def, color) {
    const parts = String(def.name || '').split(' · ');
    const title = parts[parts.length - 1];
    const sch = SCHOOL[G.opt && G.opt.school] || '';
    const sub = (parts.length > 1 ? parts[0] + '　' : '') + (sch ? sch + ' · ' : '') + '大招';
    V.letterbox(1.35, 0.085);
    V.banner(title, color, 1.3, { sub });
    V.push(0.87, 0.22, 0.06, 0.36);
    V.speedLines(color, 0.55, 0.5);
    V.later(0.05, () => V.speedLines(0xffffff, 0.3, 0.4));
  };
  const baseCast = V.castMark;
  V.castMark = function (G, ctx) {
    baseCast.call(this, G, ctx);
    try {
      const def = ctx && ctx.def;
      if (!def || !def.ult || V.ultSelf[def.id]) return;
      const key = V.keyOf ? V.keyOf(def) : def.fx;
      const S = SG[key] || SG[def.fx] || {};
      V.ultCine(G, def, S.ultLight || 0xffd070);
    } catch (e) { if (!this._warnCine) { this._warnCine = true; console.warn('vfx cine', e); } }
  };

  /* ═════════ 盧恩 ═════════ */
  const GOLD = 0xffc23a, ICE = 0x8fdcff, FIRE = 0xff6a20, HOLY = 0xffe9a0, DARK = 0x9a5cff, WIND = 0x9ff0c0;
  const MOSS = 0x6a9a48, FATE = 0xc0a0ff, PINK = 0xff9ad0, STORM = 0x9ab8ff;
  const base = {};
  ['goldBolt', 'curse', 'charge', 'fireball'].forEach(k => { base[k] = SK[k]; });

  Object.assign(SK, {
    /* 財富 ᚠ(反彈彈):金幣打中一隻就翻個身、拖著金光彈向下一隻 */
    goldBolt(G, c, m) {
      if (base.goldBolt) base.goldBolt(G, c, m);
      const onB = (b, nb, e) => {
        nb.onBounce = onB;
        V.streak(e.x, 0.9, e.z, GOLD, 1.4, 0.25);
        V.flash(e.x, 0.9, e.z, 0xfff0b0, 1.6, 0.12);
        rings(e.x, e.z, 0.9, GOLD, 0xffffff, { life: 0.25, y: 0.5 });
        V.burst(e.x, 0.9, e.z, { n: V.N(8), cell: 'twinkle', color: 0xffffff, color1: GOLD, speed: 4, up: 1, size: 0.35, life: 0.4, drag: 3 });
        V.glyph(e.x, 1.7, e.z, nb.hop === 1 ? '×2' : '×3', GOLD, { size: 0.7, life: 0.45, rise: 0.5 });
        /* 兩點之間先閃一道細金線,看得出往哪彈 */
        const t = nb.homing;
        if (t) V.beam(e.x, 0.85, e.z, t.x, 0.85, t.z, { w: 0.14, color: GOLD, hot: 0xffffff, life: 0.18, grow: 0.05, scroll: 18, op: 0.8 });
      };
      m.bullets.forEach(b => { b.onBounce = onB; });
    },

    /* 收穫 ᛃ(陷阱):地上埋著一枚會呼吸的綠色符文,怪一踩,一圈荊棘破土 */
    thorns(G, c, m) {
      m.zones.filter(z => z.cast === 'trap').forEach(z => {
        const on = () => (z.fired || z.life <= 0 ? null : z);
        V.tele(z.x, z.z, { r: z.r, color: MOSS, dur: 0.12, hold: 0.25, op: 0.7 });
        V.mark(z.x, z.z, { map: 'swirl', r: z.r * 1.15, color: 0x2a4a18, alpha: 0.6, normal: true, life: z.life + 0.3, grow: 0.3, spin: 0.25, track: on });
        V.glyph(z.x, 0.12, z.z, 'ᛃ', 0x9be070, { size: 1.4, life: z.life, rise: 0, track: () => { const p = on(); return p ? { x: p.x, z: p.z } : null; } });
        V.halo({ track: () => { const p = on(); return p ? { x: p.x, y: 0.15, z: p.z } : null; }, color: MOSS, hot: 0xc8ff90, size: 2.2, layers: [[1, 0.25], [0.45, 0.45]], life: z.life, pulse: 4 });
        V.burst(z.x, 0.2, z.z, { n: V.N(10), cell: 'leaf', color: 0xcfff9a, color1: MOSS, speed: 2, up: 1.5, size: 0.35, life: 0.7, grav: -4, spin: 5, blend: 1 });
        const prev = z.onTrigger;
        z.onTrigger = (zz, e) => {
          if (prev) prev(zz, e);
          V.spires(zz.x, zz.z, { n: V.N(12), r: 1.6, ring: true, kind: 'spire', color: 0x4a7a2a, h: 1.5, w: 0.26, lean: 0.55, hold: 0.7, dustColor: 0x5a4a30 });
          try { if (V.sheetFx) V.sheetFx('trap_snap', zz.x, 0.5, zz.z, { size: 3.6, add: true, life: 0.7, from: 0.4 }); } catch (_) {}
          V.spires(zz.x, zz.z, { n: 4, r: 0.5, kind: 'spire', color: 0x5a8a34, h: 2.2, w: 0.34, lean: 0.25, hold: 0.7, dust: false });
          V.nova(zz.x, 0.4, zz.z, { r: 1.9, color: 0x8ad050, life: 0.28, flatY: 0.4 });
          V.streak(zz.x, 0.6, zz.z, 0xb8ff80, 1.6, 0.3);
          rings(zz.x, zz.z, 2, MOSS, 0xe0ffc0);
          V.burst(zz.x, 0.4, zz.z, { n: V.N(20), cell: 'leaf', color: 0xe0ffb0, color1: MOSS, speed: 5, up: 3, size: 0.42, life: 0.9, grav: -5, spin: 6, blend: 1 });
          V.mark(zz.x, zz.z, { map: 'cracks', r: 1.8, color: 0x2a2010, alpha: 0.6, normal: true, life: 3 });
          V.glyph(zz.x, 1.6, zz.z, 'ᛃ', 0xc8ff90, { size: 1.8, life: 0.6, rise: 0.6 });
          V.light(zz.x, zz.z, 0x9be070, 1.6, 0.4);
          V.kick(0.14);
          V.hitstop(0.05);
        };
      });
    },

    /* 冰雹 ᚺ(三段):同一點連砸三塊冰,一塊比一塊大,最後一下冰晶炸開 */
    hail(G, c) {
      const pt = G._hailPt || ahead(G, c.aim, 4);
      const T = ArcCast.T.hagalaz, R = [0.8, 1.05, 1.45];
      V.mark(pt.x, pt.z, { map: 'frost', r: 1.7, color: 0x5aa8e0, alpha: 0.4, normal: true, life: T[2] + 1.6, grow: 0.8 });
      T.forEach((t, i) => {
        V.tele(pt.x, pt.z, { r: R[i], color: ICE, dur: t, hold: 0.1, op: 0.5 + i * 0.2 });
        V.meteor(pt.x, pt.z, t, { h: 6 + i * 2, lean: 1.8, ang: c.aim + Math.PI + (i - 1) * 0.5, kind: 'shard', size: 0.45 + i * 0.25, color: ICE, hot: 0xffffff, rockColor: 0xd8f4ff, trail: 0.4 + i * 0.25, sparkle: 'snow',
          land: () => {
            const r = R[i];
            V.nova(pt.x, 0.4, pt.z, { r: r * 1.5, color: ICE, hot: 0xffffff, life: 0.28, flatY: 0.4 });
            rings(pt.x, pt.z, r * 1.6, 0x5aa8e0, 0xffffff, { life: 0.25 + i * 0.05 });
            V.debris(pt.x, 0.5, pt.z, { kind: 'shard', n: V.N(5 + i * 3), color: 0xd8f4ff, speed: 4 + i, up: 4 + i, size: 0.16 + i * 0.05 });
            V.burst(pt.x, 0.3, pt.z, { n: 4 + i * 2, cell: 'smoke', color: 0xe0f6ff, speed: 1.6 + i, size: 0.8, size1: 1.8, life: 0.7, alpha: 0.35, flat: true });
            V.glyph(pt.x, 1.6 + i * 0.3, pt.z, ['一', '二', '三'][i], 0xd8f4ff, { size: 0.8 + i * 0.25, life: 0.45, rise: 0.4 });
            V.kick(0.06 + i * 0.06);
            if (i === 2) {
              V.spires(pt.x, pt.z, { n: V.N(9), r: 1.3, kind: 'shard', color: 0xbfeaff, h: 1.5, w: 0.4, lean: 0.55, hold: 0.9, sink: 0.4, dustColor: 0xd8f4ff });
              V.spires(pt.x, pt.z, { n: 3, r: 0.3, kind: 'shard', color: 0xe8f8ff, h: 2.4, w: 0.6, lean: 0.2, hold: 0.9, sink: 0.4, dust: false });
              V.streak(pt.x, 0.8, pt.z, ICE, 2.2, 0.35);
              V.flash(pt.x, 1, pt.z, 0xe8f8ff, 3.5, 0.15);
              V.light(pt.x, pt.z, 0x80d4ff, 2, 0.5);
              V.hitstop(0.07);
            }
          } });
      });
    },

    /* 冰 ᛁ(持續光束):一道寒冰光束從手上射出、左右掃過,沿路結冰、末端噴霜 */
    iceRay(G, c, m) {
      const z = m.zones.find(q => q.cast === 'beam');
      if (!z) return;
      const live = z.max + 0.12;
      const ends = () => {
        if (z.life <= -0.1) return null;
        const a = z.ang, h = 0.85;
        return [G.p.x + Math.sin(a) * 0.6, h, G.p.z + Math.cos(a) * 0.6, G.p.x + Math.sin(a) * z.len, h, G.p.z + Math.cos(a) * z.len];
      };
      const e0 = ends();
      V.gather(e0[0], 0.9, e0[2], { color: ICE, n: 10, r: 0.9, dur: 0.1, cell: 'snow' });
      V.beam(e0[0], e0[1], e0[2], e0[3], e0[4], e0[5], { w: 0.45, color: ICE, hot: 0xffffff, life: live, grow: 0.08, scroll: 16, track: ends, fade: 0.15 });
      V.beam(e0[0], e0[1], e0[2], e0[3], e0[4], e0[5], { w: 1.3, color: 0x3a8ac8, hot: ICE, life: live, grow: 0.08, noise: 0.9, track: ends, fade: 0.15, op: 0.8 });
      V.halo({ track: () => { const p = ends(); return p ? { x: p[0], y: p[1], z: p[2] } : null; }, color: ICE, hot: 0xffffff, size: 1.6, layers: [[1, 0.35], [0.4, 0.9]], life: live, fade: 0.15 });
      V.halo({ track: () => { const p = ends(); return p ? { x: p[3], y: p[4], z: p[5] } : null; }, color: 0x5aa8e0, hot: 0xe8f8ff, size: 2.2, layers: [[1, 0.3], [0.35, 0.8]], life: live, fade: 0.15, pulse: 16 });
      let acc = 0;
      z.vfxTick = (zz, dt) => {
        const p = ends();
        if (!p) return;
        acc += dt;
        V.emit({ x: p[3] + rand(-0.3, 0.3), y: 0.85, z: p[5] + rand(-0.3, 0.3), vx: rand(-2, 2), vy: rand(0.5, 2.5), vz: rand(-2, 2), cell: 'snow', color: 0xffffff, color1: ICE, size: 0.35, life: 0.5, spin: 4 });
        if (acc > 0.07) {
          acc = 0;
          const k = rand(0.2, 0.95), px = p[0] + (p[3] - p[0]) * k, pz = p[2] + (p[5] - p[2]) * k;
          V.solid({ kind: 'shard', mode: 'grow', x: px + rand(-0.3, 0.3), y: 0, z: pz + rand(-0.3, 0.3), color: 0xbfeaff, h: rand(0.4, 0.8), w: 0.24, t: 0.06, hold: 0.45, sink: 0.4, rx: rand(-0.4, 0.4), rz: rand(-0.4, 0.4) });
          V.mark(p[3], p[5], { map: 'frost', r: 0.9, color: 0x5aa8e0, alpha: 0.5, normal: true, life: 1.2, grow: 0.1 });
        }
      };
    },

    /* 匱乏 ᚾ(標記後引爆):印記纏在目標身上,時間一到黑紫色的符文炸開 */
    curse(G, c, m) {
      if (base.curse) base.curse(G, c, m);
      m.zones.filter(z => z.cast === 'mark').forEach(z => {
        const t = z.target;
        V.halo({ track: () => { const e = alive(G, t)(); return e && z.life > 0 ? { x: e.x, y: 0.9, z: e.z } : null; }, color: DARK, hot: 0xe0c8ff, size: 1.8, layers: [[1, 0.25], [0.4, 0.5]], life: z.life, pulse: 5 });
        const prev = z.onBoom;
        z.onBoom = (zz) => {
          if (prev) prev(zz);
          const x = zz.x, y = zz.z;
          V.gather(x, 0.9, y, { color: DARK, c0: 0xe0c8ff, n: 10, r: 1.4, dur: 0.06, cell: 'wisp' });
          /* 3.28.0:特效庫的印記引爆圖平貼地上,從爆炸那一刻開始播後半段 */
          try { if (V.sheetFx) V.sheetFx('mark_rune_detonate', x, 0.12, y, { size: 4, flat: true, add: true, life: 0.6, from: 0.55 }); } catch (_) {}
          V.nova(x, 0.8, y, { r: 2.1, color: DARK, hot: 0xe8d8ff, life: 0.3 });
          V.wall(x, y, { r0: 0.4, r1: 1.9, h: 2, color: 0x6a2ab0, hot: 0xe0c8ff, life: 0.45, twist: 3, spin: -6, op: 0.75 });
          rings(x, y, 2.1, DARK, 0xf0e0ff);
          V.streak(x, 0.9, y, 0xc8a0ff, 1.8, 0.3);
          V.glyph(x, 1.8, y, 'ᚾ', 0xe0c8ff, { size: 2, life: 0.5, rise: 0.7 });
          V.burst(x, 0.8, y, { n: V.N(16), cell: 'wisp', color: 0xe0c8ff, color1: DARK, speed: 5, up: 1, size: 0.6, life: 0.6, spin: 5, drag: 2 });
          V.mark(x, y, { map: 'cracks', r: 1.8, color: 0x2a0a40, alpha: 0.7, normal: true, life: 2.5 });
          V.light(x, y, 0xa070ff, 1.8, 0.4);
          V.kick(0.15);
          V.hitstop(0.05);
        };
      });
    },

    /* 野牛 ᚢ(穿身突刺):衝過一排怪,衝完後整條路一起炸起土浪 */
    charge(G, c, m) {
      if (base.charge) base.charge(G, c, m);
      const from = m.from || G.p, d = G.p.dash;
      V.streak(from.x, 0.8, from.z, 0xffe0b0, 1.6, 0.25);
      V.aura({ life: 0.4, every: 0.025, fn: (x, z) => {
        if (!G.p.dash) return;
        const s = c.aim + Math.PI / 2;
        [-0.6, 0.6].forEach(o => V.emit({ x: x + Math.sin(s) * o, y: 0.3, z: z + Math.cos(s) * o, vx: Math.sin(s) * o * 6, vy: rand(1, 2.5), vz: Math.cos(s) * o * 6, cell: 'smoke', color: 0x9a8060, size: 0.6, size1: 1.3, life: 0.45, alpha: 0.5, blend: 1, drag: 3 }));
      } });
      if (!d) return;
      const old = d.end;
      d.end = () => {
        if (old) old();
        const ex = G.p.x, ez = G.p.z;
        V.later(0.12, () => {
          const len = Math.hypot(ex - from.x, ez - from.z), n = V.N(Math.max(3, Math.floor(len / 0.7)));
          for (let i = 0; i <= n; i++) {
            const k = i / n, px = from.x + (ex - from.x) * k, pz = from.z + (ez - from.z) * k;
            V.later(k * 0.08, () => {
              V.spires(px, pz, { n: 2, r: 0.6, kind: 'spire', color: 0x8a7458, h: 0.9, w: 0.4, lean: 0.8, hold: 0.25, dustColor: 0x7a6a50 });
              V.debris(px, 0.3, pz, { n: 2, color: 0x8a7458, speed: 3, up: 4, size: 0.14 });
            });
          }
          V.tele(from.x, from.z, { shape: 'line', ang: c.aim, w: 1.8, len, color: 0xffd8a0, dur: 0.04, hold: 0.2 });
          V.mark((from.x + ex) / 2, (from.z + ez) / 2, { map: 'cracks', r: len * 0.55, color: 0x3a2a18, alpha: 0.5, normal: true, life: 1.8 });
          V.glyph(ex, 1.9, ez, 'ᚢ', 0xffe0b0, { size: 1.4, life: 0.5, rise: 0.5 });
          V.kick(0.18);
        });
      };
    },

    /* 火炬 ᚲ(分裂彈):大火球撞上去炸開,裂成三顆小火流星往前散 */
    fireball(G, c, m) {
      if (base.fireball) base.fireball(G, c, m);
      m.bullets.forEach(b => {
        b.childCx = 'kenazMini';
        b.onSplit = (bb, x, z) => {
          V.streak(x, 0.9, z, 0xffa040, 2, 0.3);
          rings(x, z, 1.6, FIRE, 0xfff0b0, { life: 0.25 });
          V.flash(x, 0.9, z, 0xffe0a0, 2.6, 0.12);
          V.glyph(x, 1.7, z, 'ᚲ', 0xffc060, { size: 1.2, life: 0.4, rise: 0.5 });
          V.hitstop(0.04);
        };
      });
    },

    /* 保護 ᛉ(屏障牆):前方升起一面刻滿 ᛉ 的金色符文牆,子彈打上去濺出金光 */
    aegis(G, c, m) {
      m.zones.filter(z => z.cast === 'wall').forEach(z => {
        const a = z.ang, sa = Math.cos(a), ca = -Math.sin(a), L = z.len;
        V.later(0, () => runeWall(z, a, L));
        const n = 5;
        for (let i = 0; i < n; i++) {
          const k = (i / (n - 1) - 0.5) * L;
          V.later(i * 0.03, () => V.solid({ kind: 'slab', mode: 'grow', x: z.x + sa * k, y: 0, z: z.z + ca * k, ang: a, color: 0x9a8a6a, h: 0.55, w: 0.6, t: 0.12, hold: Math.max(0.3, z.life - 0.5), sink: 0.4 }));
        }
        V.tele(z.x - sa * L / 2, z.z - ca * L / 2, { shape: 'line', ang: a + Math.PI / 2, w: 0.7, len: L, color: 0xffd880, dur: 0.06, hold: 0.25 });
        V.burst(z.x, 0.3, z.z, { n: V.N(14), cell: 'twinkle', color: 0xffffff, color1: 0xffd880, speed: 3, up: 3, size: 0.32, life: 0.6, drag: 2 });
        V.glyph(G.p.x, 0.25, G.p.z, 'ᛉ', HOLY, { size: 1.8, life: 0.5, rise: 0.15 });
        z.onBlock = (zz, b) => {
          V.flash(b.x, 0.8, b.z, 0xfff0c0, 1.4, 0.12);
          V.burst(b.x, 0.8, b.z, { n: V.N(8), cell: 'spark', stretch: true, color: 0xffffff, color1: 0xffc040, speed: 5, up: 1, size: 0.35, life: 0.3, drag: 3 });
          V.decal(b.x, b.z, { tex: 'ring', r: 0.9, r0: 0.2, color: 0xffe080, life: 0.25, alpha: 0.8, y: 0.8 });
        };
      });
    },

    /* 太陽 ᛋ(繞身):三顆小太陽拖著火尾繞身轉,地上照出一輪日紋 */
    sunAura(G) {
      const suns = G.orbit.filter(o => o.group === 'sowilo' && !o._vfx);
      suns.forEach(o => {
        o._vfx = true;
        const on = () => (o.life > 0 && !o.dead && G.orbit.includes(o) ? { x: o.x, y: 0.8, z: o.z } : null);
        V.halo({ track: on, color: 0xff9a30, hot: 0xfff0c0, size: 1.6, layers: [[1, 0.35], [0.5, 0.6], [0.22, 1]], life: o.life + 0.1, fade: 0.2 });
        V.ribbon({ track: on, color: 0xff7a20, hot: 0xffe0a0, w: 0.5, n: 14, life: 0.22 });
        V.aura({ life: o.life, every: 0.04, track: on, fn: (x, z) => V.emit({ x, y: 0.8, z, vx: rand(-0.5, 0.5), vy: rand(0.6, 1.4), vz: rand(-0.5, 0.5), cell: 'flame', rot: 0, color: 0xffc040, color1: 0xc8300a, size: 0.5, size1: 0.05, life: 0.35, blend: 1 }) });
      });
      if (!suns.length) return;
      const life = suns[0].life;
      V.mark(G.p.x, G.p.z, { map: 'rays', r: 2.1, color: 0xffb040, alpha: 0.4, life, spin: 1.5, grow: 0.2, track: () => G.p });
      V.wall(G.p.x, G.p.z, { r0: 1.7, r1: 1.75, h: 0.35, color: 0xff9a30, hot: 0xfff0b0, life, follow: true, op: 0.35, spin: 4, rep: 8, fade: 0.15, fin: 0.15 });
      V.rays(G.p.x, 1.2, G.p.z, { color: 0xffd070, size: 4, life: 0.35 });
    },

    /* 信使 ᚨ(蓄力重擊):風往手上收、身邊捲起氣旋,0.35 秒後放出一道大風波 */
    gust(G, c) {
      const t = 0.35, a = c.aim;
      const hand = () => { const h = ahead(G, a, 0.7); return { x: h.x, y: 0.9, z: h.z }; };
      V.wall(G.p.x, G.p.z, { r0: 1.6, r1: 0.6, h: 1.6, color: WIND, hot: 0xf0fff6, life: t + 0.05, twist: 3, spin: 10, follow: true, op: 0.55, grow: 1 });
      V.halo({ track: hand, color: WIND, hot: 0xffffff, size: 1.8, layers: [[1, 0.3], [0.4, 0.8]], life: t + 0.04, pulse: 20 });
      V.aura({ life: t, every: 0.02, fn: (x, z) => {
        const aa = rand(0, TAU), r = rand(1.4, 2.2), h = hand();
        V.emit({ x: x + Math.sin(aa) * r, y: rand(0.3, 1.4), z: z + Math.cos(aa) * r, vx: (h.x - x - Math.sin(aa) * r) * 5, vy: 0, vz: (h.z - z - Math.cos(aa) * r) * 5, cell: 'wisp', color: 0xffffff, color1: WIND, size: 0.6, life: 0.2, spin: 8 });
      } });
      V.glyph(G.p.x, 2, G.p.z, 'ᚨ', WIND, { size: 1.2, life: t + 0.2, rise: 0.3 });
      V.later(t + 0.02, () => {
        const b = G.bullets.filter(x => x.card === 'ansuz' && x.cast === 'charged').pop();
        const h = hand();
        V.streak(h.x, 0.9, h.z, WIND, 2, 0.3);
        V.nova(h.x, 0.8, h.z, { r: 1.6, color: WIND, life: 0.25 });
        V.tele(G.p.x, G.p.z, { shape: 'line', ang: a, w: 2.8, len: 9, color: WIND, dur: 0.05, hold: 0.15, op: 0.6 });
        V.kick(0.12);
        if (!b) return;
        const sa = a + Math.PI / 2;
        [-1, -0.5, 0, 0.5, 1].forEach(off => V.ribbon({ track: () => (b.dead || b.life <= 0 ? null : { x: b.x + Math.sin(sa) * off, y: 0.5 + Math.abs(off) * 0.4, z: b.z + Math.cos(sa) * off }), color: 0x4ab888, hot: WIND, w: 0.3, n: 16, life: 0.22, ov: 0.45 }));
      });
    },

    /* 命運突刺暴劫(大招,三段):八方紫晶 → 外圈紫晶 → 中心一根巨大命運之晶衝天 */
    fateSpikes(G) {
      const x = G.p.x, z = G.p.z, T = ArcCast.T.fateSpikes, R = ['ᛈ', 'ᚦ', 'ᚺ'];
      V.gather(x, 1, z, { color: FATE, n: 20, r: 2.5, dur: 0.12 });
      V.mark(x, z, { map: 'swirl', r: 6, color: 0x3a2460, alpha: 0.45, normal: true, life: 1.8, grow: 0.3, spin: 0.8 });
      for (let i = 0; i < 8; i++) V.tele(x, z, { shape: 'line', ang: i / 8 * TAU, w: 0.8, len: 4.2, color: 0x8a60e0, dur: 0.06, hold: 0.25, op: 0.5 });
      T.forEach((t, k) => V.later(t + 0.02, () => {
        V.glyph(x, 2.4 + k * 0.3, z, R[k], 0xd8c0ff, { size: 1.4 + k * 0.4, life: 0.55, rise: 0.5 });
        V.nova(x, 0.6, z, { r: 2 + k * 1.4, color: FATE, life: 0.3, flatY: 0.4 });
        rings(x, z, 2.5 + k * 1.5, 0x8a60e0, 0xf0e0ff);
        if (k === 1) for (let i = 0; i < 8; i++) V.tele(x, z, { shape: 'line', ang: (i + 0.5) / 8 * TAU, w: 0.8, len: 6.4, color: 0x8a60e0, dur: 0.04, hold: 0.2, op: 0.5 });
        if (k === 2) {
          V.spires(x, z, { n: 5, r: 0.5, kind: 'shard', color: 0xc0a0ff, h: 4.2, w: 1.1, lean: 0.12, hold: 0.9, sink: 0.5, dust: false });
          V.spires(x, z, { n: V.N(10), r: 2.2, ring: true, kind: 'shard', color: 0x9a70e0, h: 1.8, w: 0.5, lean: 0.6, hold: 0.7, sink: 0.4, dust: false });
          V.wall(x, z, { r0: 0.4, r1: 3.2, h: 2.4, color: 0x8a60e0, hot: 0xffffff, life: 0.5, pow: 2.2, op: 0.7 });
          V.streak(x, 1, z, 0xd8c0ff, 3, 0.4);
          V.flash(x, 1.5, z, 0xf0e0ff, 5, 0.18, 'flare');
          V.rays(x, 1.2, z, { color: 0x9a70ff, size: 7, life: 0.45, op: 0.7 });
          V.rain(x, z, { n: 24, r: 4, dur: 0.5, cell: 'twinkle', color: 0xffffff, color1: FATE, size: 0.4 });
          V.light(x, z, 0xb090ff, 3, 0.7);
          V.kick(0.45);
          V.hitstop(0.1, 0.9);
        } else { V.kick(0.15 + k * 0.08); V.hitstop(0.04); }
      }));
    },

    /* 諸神黃昏‧曜日斬(大招,蓄力):背後升起巨大的 ᛏ,火往刀上聚,0.4 秒後一刀燒穿扇形 */
    ragnarok(G, c) {
      const x = G.p.x, z = G.p.z, a = c.aim, t = 0.4;
      V.glyph(x - Math.sin(a) * 1.2, 3, z - Math.cos(a) * 1.2, 'ᛏ', 0xffb040, { size: 3.6, life: 1.3, rise: 0.8 });
      V.gather(x, 1.2, z, { color: FIRE, c0: 0xffc060, n: 28, r: 3, dur: t, cell: 'flame', size: 0.6, core: false });
      V.wall(x, z, { r0: 2.4, r1: 0.7, h: 3, color: FIRE, hot: 0xfff0b0, life: t + 0.05, twist: 2.5, spin: 6, follow: true, op: 0.6, grow: 1 });
      V.halo({ track: () => ({ x: G.p.x, y: 1.2, z: G.p.z }), color: 0xff7a20, hot: 0xfff0c0, size: 3.2, layers: [[1, 0.25], [0.45, 0.5], [0.2, 0.9]], life: t + 0.05, pulse: 22 });
      V.tele(x, z, { shape: 'cone', ang: a, r: 5.6, arc: 1.2, color: 0xe04010, dur: t, hold: 0.35, op: 0.75 });
      V.later(t + 0.06, () => {
        for (let i = 0; i < V.N(9); i++) {
          const aa = a + (i / 8 - 0.5) * 2.1, d = rand(2, 5.2), px = G.p.x + Math.sin(aa) * d, pz = G.p.z + Math.cos(aa) * d;
          V.later(i * 0.015, () => {
            V.wall(px, pz, { r0: 0.2, r1: 0.7, h: 2.6, color: FIRE, hot: 0xfff0b0, life: 0.6, twist: 2, scroll: 4, rise: 0.25 });
            V.mark(px, pz, { map: 'scorch', r: 1.1, color: 0x1a0a04, alpha: 0.7, normal: true, life: 2.5 });
          });
        }
        const cx = G.p.x + Math.sin(a) * 3, cz = G.p.z + Math.cos(a) * 3;
        V.debris(cx, 0.3, cz, { n: 14, ang: a, spread: 1.6, color: 0xff7a20, speed: 7, up: 6, size: 0.22 });
        V.streak(cx, 1, cz, 0xffa040, 3.5, 0.4);
        rings(cx, cz, 4, FIRE, 0xfff0b0);
        V.rays(cx, 1, cz, { color: 0xff8030, size: 7, life: 0.45, op: 0.6 });
        V.light(cx, cz, 0xff6a20, 2.4, 0.8);
        V.rain(cx, cz, { n: 30, r: 4, dur: 0.6, cell: 'spark', color: 0xffe0a0, color1: FIRE, size: 0.35 });
        V.kick(0.55);
        V.hitstop(0.13, 0.95);
      });
    },

    /* 連鎖風暴交響曲(大招,三段):雷雲越壓越低,三道天雷一道比一道粗 */
    stormSym(G) {
      const x = G.p.x, z = G.p.z, T = ArcCast.T.stormSym, R = ['ᚨ', 'ᚱ', 'ᛗ'];
      V.mark(x, z, { map: 'swirl', r: 5, color: 0x6a80d0, alpha: 0.25, life: 1.4, grow: 0.3, spin: 1.5 });
      V.gather(x, 1, z, { color: STORM, n: 16, r: 2, dur: 0.12 });
      V.aura({ life: T[2] + 0.4, every: 0.05, fn: (px, pz) => { const aa = rand(0, TAU), d = rand(1, 6); V.emit({ x: px + Math.sin(aa) * d, y: 5.5, z: pz + Math.cos(aa) * d, vx: rand(-1, 1), vz: rand(-1, 1), cell: 'smoke', color: 0x8a9ad8, color1: 0x4a5a98, size: 2.2, size1: 3, life: 0.8, alpha: 0.18 }); } });
      T.forEach((t, k) => V.later(t + 0.02, () => {
        V.glyph(G.p.x, 2.4, G.p.z, R[k], 0xd8e4ff, { size: 1.2 + k * 0.35, life: 0.45, rise: 0.5 });
        V.flash(G.p.x, 5, G.p.z, 0xa8b8ff, 3 + k * 1.5, 0.1, 'flare');
        V.light(G.p.x, G.p.z, 0x9ab8ff, 2 + k, 0.3);
        if (k === 2) { V.speedLines(0xc8d8ff, 0.45, 0.35); V.hitstop(0.08, 0.9); }
        V.kick(0.12 + k * 0.1);
      }));
    },

    /* 歡愉的饋贈(吸入):前方捲起粉色旋風,緞帶和花瓣把怪捲進中心,最後綁成一朵花炸開 */
    joyGift(G, c, m) {
      m.zones.filter(z => z.cast === 'vortex').forEach(z => {
        V.tele(z.x, z.z, { r: z.r, color: PINK, dur: 0.08, hold: 0.2, op: 0.6 });
        V.wall(z.x, z.z, { r0: z.r, r1: 0.7, h: 2.2, top: 1.3, color: PINK, hot: 0xffffff, life: z.life + 0.05, twist: 3.5, spin: 9, op: 0.6, grow: 1, rep: 7 });
        V.mark(z.x, z.z, { map: 'swirl', r: z.r, color: 0xff70b0, alpha: 0.45, life: z.life + 0.2, spin: 4, grow: 0.15 });
        V.aura({ life: z.life, every: 0.02, follow: false, x: z.x, z: z.z, fn: (px, pz) => {
          const aa = rand(0, TAU), r = rand(1.5, z.r);
          const tx = Math.cos(aa), tz = -Math.sin(aa);
          V.emit({ x: px + Math.sin(aa) * r, y: rand(0.2, 1.5), z: pz + Math.cos(aa) * r, vx: -Math.sin(aa) * r * 2 + tx * 5, vy: 0.5, vz: -Math.cos(aa) * r * 2 + tz * 5, cell: Math.random() < 0.5 ? 'petal' : 'heart', color: 0xffe0f0, color1: PINK, size: 0.4, life: 0.45, spin: 6, blend: 1, drag: 1 });
        } });
        const prev = z.end;
        z.end = (zz) => {
          if (prev) prev(zz);
          V.nova(zz.x, 0.8, zz.z, { r: 2.4, color: PINK, hot: 0xffffff, life: 0.3 });
          rings(zz.x, zz.z, 2.4, PINK, 0xffffff);
          V.streak(zz.x, 0.9, zz.z, 0xffb0d8, 1.8, 0.3);
          V.rays(zz.x, 1, zz.z, { color: PINK, size: 4.5, life: 0.4 });
          V.burst(zz.x, 1, zz.z, { n: V.N(14), cell: 'heart', color: 0xffffff, color1: PINK, speed: 4, up: 2, size: 0.5, life: 0.9, grav: -1, blend: 1 });
          V.burst(zz.x, 1, zz.z, { n: V.N(12), cell: 'petal', color: 0xffe0f0, color1: PINK, speed: 5, size: 0.42, life: 0.9, spin: 6, blend: 1, grav: -2 });
          V.glyph(zz.x, 1.9, zz.z, 'ᚷᚹ', 0xffd0e8, { size: 1.3, life: 0.6, rise: 0.5 });
          V.kick(0.12);
        };
      });
    },

    /* 白馬躍遷(躍起砸地):化成白光躍起,羽毛一路飄落,落地一記踏地震開 */
    whiteHorse(G, c, m) {
      const d = G.p.dash, from = m.from || G.p;
      V.gather(from.x, 0.8, from.z, { color: 0xf0f4ff, n: 12, r: 1.3, dur: 0.08, cell: 'twinkle' });
      V.nova(from.x, 0.5, from.z, { r: 1.4, color: 0xffffff, life: 0.25, flatY: 0.4 });
      V.wall(from.x, from.z, { r0: 0.3, r1: 1.4, h: 0.5, color: 0xe0e8ff, hot: 0xffffff, life: 0.3, pow: 2.5 });
      const on = () => (G.p.dash === d && d ? { x: G.p.x, y: (G.p.lift || 0) + 0.8, z: G.p.z } : null);
      V.ribbon({ track: on, color: 0xe0e8ff, hot: 0xffffff, w: 1.1, n: 16, life: 0.3 });
      V.halo({ track: on, color: 0xd8e4ff, hot: 0xffffff, size: 2.4, layers: [[1, 0.3], [0.4, 0.8]], life: 0.6 });
      V.aura({ life: 0.5, every: 0.03, track: on, fn: (x, z) => V.emit({ x: x + rand(-0.4, 0.4), y: (G.p.lift || 0) + 0.8, z: z + rand(-0.4, 0.4), vx: rand(-1, 1), vy: -0.5, vz: rand(-1, 1), cell: 'feather', color: 0xffffff, color1: 0xe0e8ff, size: 0.4, life: 1, grav: -1.2, spin: 3, blend: 1, drag: 1.5 }) });
      if (!d) return;
      const old = d.end;
      d.end = () => {
        if (old) old();
        const x = G.p.x, z = G.p.z;
        V.wall(x, z, { r0: 0.3, r1: 2.4, h: 0.8, color: 0xf0f4ff, hot: 0xffffff, life: 0.45, pow: 2.5 });
        V.nova(x, 0.6, z, { r: 2.4, color: 0xffffff, life: 0.28, flatY: 0.4 });
        rings(x, z, 2.6, 0xc8d8ff, 0xffffff);
        V.streak(x, 0.7, z, 0xffffff, 2.2, 0.3);
        V.mark(x, z, { map: 'cracks', r: 2, color: 0xe8f0ff, alpha: 0.6, life: 1 });
        V.mark(x, z, { map: 'cracks', r: 2, color: 0x2a2a3a, alpha: 0.5, normal: true, life: 2 });
        V.debris(x, 0.3, z, { n: V.N(10), color: 0x9a9aa8, speed: 5, up: 5, size: 0.16 });
        V.burst(x, 1, z, { n: V.N(14), cell: 'feather', color: 0xffffff, color1: 0xe0e8ff, speed: 3.5, up: 2, size: 0.45, life: 1.1, grav: -1.5, spin: 3, blend: 1, drag: 1.5 });
        V.glyph(x, 1.9, z, 'ᛖ', 0xf0f4ff, { size: 1.5, life: 0.55, rise: 0.5 });
        V.light(x, z, 0xe8f0ff, 1.8, 0.4);
        V.kick(0.22);
        V.hitstop(0.06);
      };
    }
  });

  /* 保護 ᛉ 的符文牆:一面直立的光幕,上面一排 ᛉ 慢慢流動,邊緣是兩根光柱 */
  let wallTex = null;
  const runeWallTex = () => {
    if (wallTex) return wallTex;
    const W = 512, H = 256, cv = V.canvas(W, H), g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, 'rgba(255,220,140,0)'); gr.addColorStop(0.55, 'rgba(255,210,120,0.35)'); gr.addColorStop(1, 'rgba(255,240,190,0.85)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.font = 'bold 120px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#ffd070'; g.shadowBlur = 24; g.fillStyle = 'rgba(255,250,230,0.95)';
    for (let i = 0; i < 4; i++) g.fillText('ᛉ', W * (i + 0.5) / 4, H * 0.58);
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(0, H - 6, W, 6);
    wallTex = new THREE.CanvasTexture(cv);
    wallTex.wrapS = THREE.RepeatWrapping;
    return wallTex;
  };
  const runeWall = (z, a, L) => {
    const tex = runeWallTex();
    const mat = new THREE.MeshBasicMaterial({ map: tex, color: 0xffd890, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, opacity: 0 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 1.9), mat);
    m.position.set(z.x, 0.95, z.z);
    m.rotation.y = a;
    m.renderOrder = 22;
    const life = Math.max(0.4, z.life + 0.05);
    V.add(m, life, (k, dt, it) => {
      const el = it.max - it.life;
      const up = Math.min(1, el / 0.16);
      m.scale.y = 0.2 + 0.8 * V.ease.out(up);
      m.position.y = 0.95 * m.scale.y;
      mat.opacity = Math.min(up, it.life / 0.3) * (0.75 + Math.sin(el * 7) * 0.1) * (z.blockedFlash > 0 ? 1.3 : 1);
      tex.offset.x = el * 0.08;
    });
    const sa = Math.cos(a), ca = -Math.sin(a);
    [-1, 1].forEach(s => V.wall(z.x + sa * s * L / 2, z.z + ca * s * L / 2, { r0: 0.22, r1: 0.26, h: 2.2, color: 0xffc040, hot: 0xffffff, life, op: 0.7, rep: 3, scroll: 2, fin: 0.12, fade: 0.1 }));
    V.light(z.x, z.z, 0xffd880, 1.2, life);
  };

  /* ═════════ 招牌 ═════════ */
  Object.assign(SG, {
    /* 分裂出來的小火流星:比大火球小一號,炸開也小 */
    kenazMini: {
      orb: { color: FIRE, hot: 0xffe6a0, halo: 1.1, core: 0.45, ribbon: { w: 0.35 },
        trail: (b) => { if (Math.random() < 0.5) V.emit({ x: b.x, y: 0.8, z: b.z, vx: -b.vx * 0.05, vy: rand(0.8, 1.6), vz: -b.vz * 0.05, cell: 'flame', rot: 0, color: 0xffc040, color1: 0xc8300a, size: 0.5, size1: 0.05, life: 0.28, blend: 1 }); },
        end: (b) => {
          V.nova(b.x, 0.6, b.z, { r: 0.9, color: FIRE, hot: 0xfff0b0, life: 0.22 });
          V.burst(b.x, 0.6, b.z, { n: 6, cell: 'flame', rot: 0, color: 0xffd060, color1: 0xd8380c, speed: 3, up: 1.2, size: 0.6, size1: 0.1, life: 0.35, grav: 2, blend: 1 });
          V.mark(b.x, b.z, { map: 'scorch', r: 0.7, color: 0x140804, alpha: 0.6, normal: true, life: 1.8 });
        } },
      hit: (e) => V.burst(e.x, 0.8, e.z, { n: 5, cell: 'flame', rot: 0, color: 0xffe6a0, color1: FIRE, speed: 3, up: 1.4, size: 0.5, size1: 0.05, life: 0.3, grav: 3 })
    },
    /* 太陽改成繞身之後,地上不再有地形圈 */
    sunAura: Object.assign({}, SG.sunAura, { zone: undefined }),
    /* 白馬躍遷落地的震波在 d.end 自己畫 */
    whiteHorse: Object.assign({}, SG.whiteHorse, { shock: false }),
    /* 歡愉的饋贈:收尾的爆開自己畫 */
    joyGift: Object.assign({}, SG.joyGift, { puff: () => {} }),
    ultLightDefault: 0xffd070
  });
  delete SG.ultLightDefault;
})();

/* ═════════ 塔羅:配合新出手方式的長相 ═════════ */
(() => {
  if (typeof ArcVfx === 'undefined') return;
  const V = ArcVfx, SK = ArcVfxSkill, SG = ArcVfxSig, TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const ahead = (G, a, d) => ({ x: G.p.x + Math.sin(a) * d, z: G.p.z + Math.cos(a) * d });
  const rings = (x, z, r, c, h, o) => V.shockRings && V.shockRings(x, z, r, c, h, o);
  const GOLD = 0xf2c85a, PINK = 0xff8ac0, PURPLE = 0xa98cff, RED = 0xff5a6a, MOON = 0x8090d0;
  const EL = { fire: 0xff6a20, ice: 0x8fdcff, thunder: 0x9ab8ff };
  const base = {};
  ['tMagician', 'tEmperor', 'tLovers', 'tcScepter', 'tcCrown', 'tcIron', 'tcKarma', 'tcReaper', 'tcSupernova', 'tcDoom', 'tDevil'].forEach(k => { base[k] = SK[k]; });
  const call = (k, G, c, m) => { if (base[k]) base[k](G, c, m); };

  /* 死神的鐮刀刃(畫成一彎月牙,轉著飛) */
  const bladeTex = () => V.paint('reaperBlade', 128, 128, (g, w, h) => {
    g.translate(w / 2, h / 2);
    const gr = g.createRadialGradient(0, 0, 10, 0, 0, 60);
    gr.addColorStop(0, 'rgba(255,220,240,1)'); gr.addColorStop(0.6, 'rgba(220,80,150,0.95)'); gr.addColorStop(1, 'rgba(120,20,60,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(0, 0, 58, -0.2, Math.PI * 1.15); g.arc(-10, -6, 46, Math.PI * 1.1, -0.35, true); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 3;
    g.beginPath(); g.arc(0, 0, 57, -0.15, Math.PI * 1.1); g.stroke();
  });

  Object.assign(SK, {
    /* 魔術師 I(三段):每一段手上先聚一團該元素的光,一顆一顆打出去 */
    tMagician(G, c) {
      ['fire', 'ice', 'thunder'].forEach((el, i) => V.later(ArcCast.T.magician[i] + 0.02, () => {
        const h = ahead(G, c.aim, 0.8), col = EL[el];
        V.flash(h.x, 0.9, h.z, col, 1.6, 0.12);
        V.streak(h.x, 0.9, h.z, col, 1.2 + i * 0.3, 0.22);
        V.burst(h.x, 0.9, h.z, { n: V.N(6), cell: el === 'fire' ? 'flame' : el === 'ice' ? 'snow' : 'spark', rot: 0, stretch: el === 'thunder', color: 0xffffff, color1: col, speed: 3, up: 1, size: 0.35, life: 0.3, drag: 3 });
        V.glyph(h.x, 1.8, h.z, ['I', 'II', 'III'][i], col, { size: 0.6 + i * 0.15, life: 0.4, rise: 0.4 });
        V.kick(0.05 + i * 0.03);
      }));
      V.glyph(G.p.x, 2.4, G.p.z, '∞', GOLD, { size: 1, life: 0.7, rise: 0.3 });
    },

    /* 皇帝 IV(躍起砸地):權杖高舉、金光拖尾躍起,落地四塊石板敲開 */
    tEmperor(G, c) {
      const d = G.p.dash, f = G.p;
      const land = ahead(G, c.aim, 2.4);
      V.tele(land.x, land.z, { r: 2.2, color: GOLD, dur: 0.3, hold: 0.1, op: 0.7 });
      V.glyph(f.x, 0.2, f.z, 'IV', GOLD, { size: 1.2, life: 0.4, rise: 0.1 });
      V.wall(f.x, f.z, { r0: 0.3, r1: 1.2, h: 0.5, color: GOLD, hot: 0xfff2c0, life: 0.3, pow: 2.5 });
      const on = () => (G.p.dash === d && d ? { x: G.p.x, y: (G.p.lift || 0) + 0.9, z: G.p.z } : null);
      V.ribbon({ track: on, color: GOLD, hot: 0xfff2c0, w: 1, n: 14, life: 0.28 });
      V.halo({ track: on, color: 0xffb040, hot: 0xfff2c0, size: 2, layers: [[1, 0.3], [0.4, 0.8]], life: 0.5 });
      if (!d) return;
      const old = d.end;
      d.end = () => {
        if (old) old();
        const x = G.p.x, z = G.p.z;
        rings(x, z, 2.4, GOLD, 0xfff2c0);
        V.streak(x, 0.6, z, 0xffe080, 2, 0.3);
        if (V.hotCracks) V.hotCracks(x, z, 2, 0xffb040);
        V.rays(x, 1, z, { color: GOLD, size: 4, life: 0.35, op: 0.6 });
        V.hitstop(0.06);
      };
    },

    /* 教皇 V(印記):金鍊把目標鎖住,頭上一個 V 慢慢燒完,燒完炸成十字金光 */
    tHierophant(G, c, m) {
      m.zones.filter(z => z.cast === 'mark').forEach(z => {
        const t = z.target;
        const on = () => (z.life > 0 && t.hp > 0 && G.enemies.includes(t) ? { x: t.x, y: 1, z: t.z } : null);
        V.halo({ track: on, color: 0xffd860, hot: 0xfff6c8, size: 2, layers: [[1, 0.25], [0.4, 0.5]], life: z.life, pulse: 6 });
        V.mark(t.x, t.z, { map: 'hexgrid', r: 1.2, color: 0xffd860, alpha: 0.5, life: z.life, spin: 0.6, track: () => { const p = on(); return p ? { x: p.x, z: p.z } : null; } });
        z.onBoom = (zz) => {
          const x = zz.x, y = zz.z;
          V.beam(x, 6, y, x, 0, y, { w: 1.1, color: 0xffd860, hot: 0xffffff, life: 0.35, grow: 0.05, scroll: -20 });
          [0, Math.PI / 2].forEach(a => V.beam(x - Math.sin(a) * 1.6, 1, y - Math.cos(a) * 1.6, x + Math.sin(a) * 1.6, 1, y + Math.cos(a) * 1.6, { w: 0.5, color: 0xffd860, hot: 0xffffff, life: 0.3, grow: 0.05 }));
          rings(x, y, 1.9, 0xffd860, 0xffffff);
          V.streak(x, 1, y, 0xfff0b0, 1.8, 0.3);
          V.burst(x, 1, y, { n: V.N(12), cell: 'twinkle', color: 0xffffff, color1: 0xffd860, speed: 4, up: 2, size: 0.4, life: 0.6, drag: 2 });
          V.glyph(x, 2.2, y, 'V', 0xfff0b0, { size: 1.4, life: 0.5, rise: 0.6 });
          V.light(x, y, 0xffe080, 1.6, 0.35);
          V.kick(0.12);
          V.hitstop(0.05);
        };
      });
    },

    /* 戀人 VI(分裂):愛心碰到就裂成兩顆,一左一右追出去 */
    tLovers(G, c, m) {
      call('tLovers', G, c, m);
      m.bullets.forEach(b => {
        b.childCx = 'loversMini';
        b.onSplit = (bb, x, z) => {
          V.streak(x, 1, z, 0xffb0d8, 1.6, 0.25);
          rings(x, z, 1.4, PINK, 0xffffff, { life: 0.25, y: 0.5 });
          V.burst(x, 1, z, { n: V.N(10), cell: 'heart', color: 0xffffff, color1: PINK, speed: 4, up: 1.5, size: 0.4, life: 0.7, rot: 0, blend: 1 });
          V.glyph(x, 1.8, z, 'VI', 0xffd0e8, { size: 0.8, life: 0.45, rise: 0.4 });
        };
      });
    },

    /* 正義 VIII(直線光束):天秤一揮,一把光劍從手上筆直刺穿整排 */
    tJustice(G, c) {
      const a = c.aim, L = G._lineLen || 10, x = G.p.x, z = G.p.z;
      const sx = x + Math.sin(a) * 0.6, sz = z + Math.cos(a) * 0.6, ex = x + Math.sin(a) * L, ez = z + Math.cos(a) * L;
      V.gather(sx, 1, sz, { color: 0xfff2a0, n: 10, r: 1.1, dur: 0.06 });
      V.glyph(x, 2.6, z, '⚖', 0xfff2a0, { size: 1.3, life: 0.6, rise: 0.4 });
      V.beam(sx, 1, sz, ex, 1, ez, { w: 1.5, color: GOLD, hot: 0xffffff, life: 0.4, grow: 0.04, scroll: 30, noise: 0.5 });
      V.beam(sx, 1, sz, ex, 1, ez, { w: 0.45, color: 0xfff6c8, hot: 0xffffff, life: 0.5, grow: 0.03, scroll: 40 });
      V.streak(x, z, a, L, 0xfff2a0, { w: 1.6, life: 0.6, y: 0.1 });
      V.streak(sx, 1, sz, 0xffffff, 2.4, 0.25);
      V.rays(sx, 1, sz, { color: GOLD, size: 3.6, life: 0.3, op: 0.7 });
      for (let d = 2; d < L; d += 2) V.later(d * 0.012, () => V.burst(x + Math.sin(a) * d, 1, z + Math.cos(a) * d, { n: 3, cell: 'twinkle', color: 0xffffff, color1: GOLD, speed: 2.5, up: 1.5, size: 0.35, life: 0.5, drag: 2 }));
      V.flash(ex, 1, ez, 0xfff2c0, 2.4, 0.2);
      V.light(x + Math.sin(a) * L / 2, z + Math.cos(a) * L / 2, 0xffe080, 1.8, 0.35);
      V.speedLines(0xfff2a0, 0.25, 0.25);
      V.kick(0.15);
      V.hitstop(0.05);
    },

    /* 惡魔 XV(持續光束):暗紅鎖鏈連住前方 1 秒,血一路被抽回身上 */
    tDevil(G, c, m) {
      call('tDevil', G, c, m);
      const z = m.zones.find(q => q.cast === 'beam');
      if (!z) return;
      const live = z.max + 0.1;
      const ends = () => {
        if (z.life <= -0.1) return null;
        const a = z.ang;
        return [G.p.x + Math.sin(a) * 0.5, 0.9, G.p.z + Math.cos(a) * 0.5, G.p.x + Math.sin(a) * z.len, 0.9, G.p.z + Math.cos(a) * z.len];
      };
      const e0 = ends();
      V.beam(e0[0], e0[1], e0[2], e0[3], e0[4], e0[5], { w: 0.35, color: 0xc04060, hot: 0xffc0d0, life: live, grow: 0.06, scroll: -14, track: ends, fade: 0.15 });
      V.beam(e0[0], e0[1], e0[2], e0[3], e0[4], e0[5], { w: 1, color: 0x601020, hot: 0xc04060, life: live, grow: 0.06, noise: 1, scroll: -8, track: ends, fade: 0.15, op: 0.75 });
      V.halo({ track: () => { const p = ends(); return p ? { x: p[3], y: p[4], z: p[5] } : null; }, color: 0xc04060, hot: 0xffc0d0, size: 1.8, layers: [[1, 0.3], [0.4, 0.8]], life: live, pulse: 12 });
      V.glyph(G.p.x, 2.4, G.p.z, 'XV', 0xff6080, { size: 1, life: 1.1, rise: 0.4 });
      let acc = 0;
      z.vfxTick = (zz, dt) => {
        const p = ends();
        if (!p) return;
        acc += dt;
        if (acc < 0.03) return;
        acc = 0;
        const k = rand(0.6, 1), px = p[0] + (p[3] - p[0]) * k, pz = p[2] + (p[5] - p[2]) * k;
        V.emit({ x: px, y: 0.9, z: pz, vx: (p[0] - px) * 3, vy: 0, vz: (p[2] - pz) * 3, cell: 'drop', color: 0xff8090, color1: 0x901030, size: 0.32, life: 0.33, rot: 0, blend: 1 });
      };
    },

    /* 帝國權杖(二段):權杖砸地 → 隔一拍元素沿地面炸成一圈牆 */
    tcScepter(G, c, m) {
      call('tcScepter', G, c, m);
      const p = ahead(G, c.aim, 1.4);
      V.glyph(p.x, 2.2, p.z, 'IV', GOLD, { size: 1, life: 0.4, rise: 0.4 });
      V.later(ArcCast.T.tScepter[1] + 0.02, () => {
        const col = EL[G._scepterEl] || GOLD;
        V.wall(p.x, p.z, { r0: 0.6, r1: 3.6, h: 1.6, color: col, hot: 0xffffff, life: 0.5, pow: 2, op: 0.75 });
        V.nova(p.x, 0.5, p.z, { r: 3.6, color: col, life: 0.3, flatY: 0.4 });
        rings(p.x, p.z, 3.8, col, 0xffffff);
        V.streak(p.x, 0.8, p.z, col, 2.4, 0.3);
        V.glyph(p.x, 2.4, p.z, 'I·IV', col, { size: 1.1, life: 0.5, rise: 0.5 });
        V.kick(0.2);
        V.hitstop(0.05);
      });
    },

    /* 三位一體‧聖王加冕(三段):護盾 → 天降三道金柱 → 一頂金冠落在頭上 */
    tcCrown(G, c, m) {
      call('tcCrown', G, c, m);
      const T = ArcCast.T.tCrown;
      V.later(0.02, () => { V.glyph(G.p.x, 2.6, G.p.z, 'III', 0xffe070, { size: 1, life: 0.4, rise: 0.4 }); rings(G.p.x, G.p.z, 3.2, GOLD, 0xffffff); });
      V.later(T[1] + 0.02, () => {
        const x = G.p.x, z = G.p.z;
        for (let i = 0; i < 3; i++) {
          const a = i / 3 * TAU, px = x + Math.sin(a) * 2.4, pz = z + Math.cos(a) * 2.4;
          V.beam(px, 8, pz, px, 0, pz, { w: 1, color: GOLD, hot: 0xffffff, life: 0.5, grow: 0.05, scroll: -18 });
          V.nova(px, 0.4, pz, { r: 1.4, color: GOLD, life: 0.3, flatY: 0.4 });
        }
        V.wall(x, z, { r0: 0.8, r1: 5.2, h: 2, color: 0xffe070, hot: 0xffffff, life: 0.5, pow: 2.2, op: 0.7 });
        rings(x, z, 5.4, GOLD, 0xffffff);
        V.glyph(x, 2.8, z, 'IV', 0xffe070, { size: 1.4, life: 0.45, rise: 0.5 });
        V.flash(x, 1.5, z, 0xfff2c0, 5, 0.18, 'flare');
        V.kick(0.35);
        V.hitstop(0.08);
      });
      V.later(T[2] + 0.02, () => {
        const x = G.p.x, z = G.p.z;
        for (let i = 0; i < 8; i++) {
          const a = i / 8 * TAU;
          V.solid({ kind: 'spire', mode: 'grow', x: x + Math.sin(a) * 0.55, y: 2.1, z: z + Math.cos(a) * 0.55, color: 0xe8b830, h: i % 2 ? 0.35 : 0.6, w: 0.16, t: 0.08, hold: 0.9, sink: 0.3 });
        }
        V.halo({ track: () => ({ x: G.p.x, y: 2.3, z: G.p.z }), color: GOLD, hot: 0xfff2c0, size: 2.2, layers: [[1, 0.3], [0.4, 0.8]], life: 1.2, fade: 0.3 });
        V.glyph(x, 3.2, z, 'V', 0xffe070, { size: 1.2, life: 0.6, rise: 0.4 });
        V.rain(x, z, { n: 26, r: 4, dur: 0.6, cell: 'twinkle', color: 0xffffff, color1: GOLD, size: 0.4 });
        V.rays(x, 2.2, z, { color: GOLD, size: 5, life: 0.5, op: 0.6 });
      });
    },

    /* 鋼鐵戰車(穿身):銀色衝鋒穿過一整排,衝完身後一整條路再碾一次 */
    tcIron(G, c, m) {
      call('tcIron', G, c, m);
      const d = G.p.dash, from = m.from || G.p;
      if (!d) return;
      const old = d.end;
      d.end = () => {
        if (old) old();
        const ex = G.p.x, ez = G.p.z;
        V.later(0.15, () => {
          const len = Math.hypot(ex - from.x, ez - from.z), n = V.N(Math.max(3, Math.floor(len / 0.8)));
          for (let i = 0; i <= n; i++) {
            const k = i / n, px = from.x + (ex - from.x) * k, pz = from.z + (ez - from.z) * k;
            V.later(k * 0.1, () => {
              V.solid({ kind: 'slab', mode: 'grow', x: px, y: 0, z: pz, ang: c.aim + Math.PI / 2, color: 0x9aa8c8, h: 0.5, w: 1.4, t: 0.06, hold: 0.25, sink: 0.3 });
              V.burst(px, 0.4, pz, { n: 3, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xc8d0e0, speed: 5, up: 2, size: 0.3, life: 0.3 });
            });
          }
          V.mark((from.x + ex) / 2, (from.z + ez) / 2, { map: 'cracks', r: len * 0.55, color: 0x2a2a38, alpha: 0.5, normal: true, life: 1.6 });
          V.glyph(ex, 2, ez, 'VII', 0xe0e8ff, { size: 1.2, life: 0.5, rise: 0.5 });
          V.kick(0.2);
        });
      };
    },

    /* 審判日的因果報應(蓄力):天秤在頭上越來越亮,0.5 秒後紅金光柱貫穿全場 */
    tcKarma(G, c, m) {
      call('tcKarma', G, c, m);
      const t = 0.5, x = G.p.x, z = G.p.z;
      V.glyph(x, 3.6, z, '⚖', 0xffd0a0, { size: 2.4, life: t + 0.5, rise: 0.4 });
      V.gather(x, 1.2, z, { color: RED, c0: 0xfff0c0, n: 24, r: 4, dur: t });
      V.wall(x, z, { r0: 4, r1: 0.8, h: 2.4, color: RED, hot: 0xfff0c0, life: t + 0.05, twist: 2, spin: 5, follow: true, op: 0.5, grow: 1 });
      V.halo({ track: () => ({ x: G.p.x, y: 1.4, z: G.p.z }), color: RED, hot: 0xfff0c0, size: 3, layers: [[1, 0.25], [0.4, 0.7]], life: t + 0.05, pulse: 20 });
      V.later(t + 0.02, () => {
        const px = G.p.x, pz = G.p.z;
        V.beam(px, 10, pz, px, 0, pz, { w: 3, color: RED, hot: 0xfff0c0, life: 0.6, grow: 0.05, scroll: -25 });
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * TAU + 0.3, bx = px + Math.sin(a) * 4, bz = pz + Math.cos(a) * 4;
          V.later(i * 0.03, () => V.beam(bx, 8, bz, bx, 0, bz, { w: 0.8, color: 0xff9a6a, hot: 0xffffff, life: 0.4, grow: 0.04, scroll: -20 }));
        }
        rings(px, pz, 6.5, RED, 0xfff0c0, { life: 0.4 });
        V.flash(px, 1.5, pz, 0xffe0c0, 7, 0.2, 'flare');
        V.speedLines(0xffb090, 0.45, 0.4);
        V.light(px, pz, 0xff8a6a, 3, 0.8);
        V.kick(0.5);
        V.hitstop(0.12, 0.9);
      });
    },

    /* 靈魂死神(迴旋):一把深紅鐮刀轉著飛出去,拖著黑羽,轉個彎又回到手上 */
    tcReaper(G, c, m) {
      call('tcReaper', G, c, m);
      m.bullets.filter(b => b.cast === 'boomerang').forEach(b => {
        if (b.mesh) b.mesh.visible = false;
        const on = () => (b.dead || b.done || !G.bullets.includes(b) ? null : { x: b.x, y: 0.9, z: b.z });
        let spin = 0;
        V.sprite(bladeTex(), b.x, 0.9, b.z, { add: true, color: 0xffffff, w: 2.6, h: 2.6, life: 2.2, update: (k, dt, s, it) => {
          const p = on();
          if (!p) { it.dead = true; return; }
          spin += dt * 16;
          s.position.set(p.x, p.y, p.z);
          s.material.rotation = -spin;
        } });
        V.halo({ track: on, color: 0xc04080, hot: 0xffc0e0, size: 2.4, layers: [[1, 0.3], [0.35, 0.6]], life: 2.2 });
        V.ribbon({ track: on, color: 0x601040, hot: 0xff80c0, w: 1.6, n: 16, life: 0.25 });
        V.aura({ life: 2, every: 0.05, track: on, fn: (x, z) => V.emit({ x, y: 0.9, z, vx: rand(-1, 1), vy: rand(0, 0.6), vz: rand(-1, 1), cell: 'feather', color: 0x3a1840, size: 0.4, life: 0.8, grav: -1, spin: 4, blend: 1 }) });
        b.onTurn = (bb) => {
          V.flash(bb.x, 0.9, bb.z, 0xff90c8, 2.2, 0.15);
          rings(bb.x, bb.z, 1.4, 0xc04080, 0xffc0e0, { life: 0.25, y: 0.6 });
          V.glyph(bb.x, 1.8, bb.z, 'XIII', 0xff90c8, { size: 0.8, life: 0.4, rise: 0.4 });
        };
      });
    },

    /* 倒懸之鐮(二段):先倒吊 —— 星星倒著往上掉、紫光把周圍定住;再十字鐮刀環掃 */
    tcGallows(G) {
      const x = G.p.x, z = G.p.z, t2 = ArcCast.T.tGallows[1];
      V.tele(x, z, { r: 3.5, color: PURPLE, dur: t2, hold: 0.05, op: 0.6 });
      V.glyph(x, 2.6, z, 'XII', 0xd0c0ff, { size: 1, life: t2 + 0.2, rise: -0.3 });
      V.dome(x, z, { r: 1, color: PURPLE, life: t2 + 0.1, follow: true, op: 0.4 });
      V.wall(x, z, { r0: 3.4, r1: 3.5, h: 1.4, color: PURPLE, hot: 0xffffff, life: t2, op: 0.4, scroll: 2, fin: 0.1 });
      V.aura({ life: t2, every: 0.025, fn: (px, pz) => { const a = rand(0, TAU), d = rand(0.5, 3.4); V.emit({ x: px + Math.sin(a) * d, y: 0.2, z: pz + Math.cos(a) * d, vy: rand(2, 4), cell: 'twinkle', color: 0xffffff, color1: PURPLE, size: 0.32, life: 0.6 }); } });
      V.later(t2 + 0.02, () => {
        V.wall(G.p.x, G.p.z, { r0: 0.4, r1: 3.8, h: 1.2, color: 0x8a70e0, hot: 0xffffff, life: 0.4, pow: 2.2, op: 0.7 });
        rings(G.p.x, G.p.z, 3.9, PURPLE, 0xffffff);
        V.glyph(G.p.x, 2.4, G.p.z, 'XIII', 0xd0c0ff, { size: 1.2, life: 0.45, rise: 0.5 });
        V.kick(0.25);
        V.hitstop(0.06);
      });
    },

    /* 宇宙超新星大爆炸(蓄力):時停的 1.5 秒裡,身上一顆太陽越縮越小、越來越亮,最後炸滿全場 */
    tcSupernova(G, c, m) {
      call('tcSupernova', G, c, m);
      const T = 1.5;
      let el = 0;
      V.halo({ track: () => { el += 1 / 60; return { x: G.p.x, y: 1.4, z: G.p.z }; }, color: 0xffa040, hot: 0xffffff, size: 4, layers: [[1, 0.35], [0.5, 0.6], [0.2, 1]], life: T, pulse: 30 });
      V.wall(G.p.x, G.p.z, { r0: 6, r1: 0.6, h: 3, color: 0xffc060, hot: 0xffffff, life: T, twist: 1.5, spin: 3, follow: true, op: 0.35, grow: T });
      V.later(T + 0.02, () => {
        const x = G.p.x, z = G.p.z;
        V.nova(x, 1, z, { r: 12, color: 0xffd070, hot: 0xffffff, life: 0.5 });
        V.wall(x, z, { r0: 1, r1: 12, h: 3, color: 0xffb040, hot: 0xffffff, life: 0.6, pow: 2, op: 0.7 });
        rings(x, z, 12, 0xffc060, 0xffffff, { life: 0.5 });
        V.rays(x, 1.5, z, { color: 0xffd070, size: 12, life: 0.6, op: 0.7 });
        V.flash(x, 1.5, z, 0xfff6e0, 12, 0.25, 'flare');
        V.speedLines(0xfff0c0, 0.55, 0.45, { out: true });
        V.rain(x, z, { n: 40, r: 8, dur: 0.8, cell: 'spark', color: 0xffffff, color1: 0xffc060, size: 0.4 });
        V.light(x, z, 0xffd070, 4, 1);
        V.kick(0.6);
        V.hitstop(0.14, 0.95);
      });
    },

    /* 末日審判‧月蝕(印記):時停時每隻怪頭上升起一輪黑月,時間一動黑月一起墜落爆開 */
    tcDoom(G, c, m) {
      call('tcDoom', G, c, m);
      m.zones.filter(z => z.cast === 'mark').forEach((z, i) => {
        const t = z.target;
        const on = () => (z.life > 0 && t.hp > 0 && G.enemies.includes(t) ? { x: t.x, y: 2.2, z: t.z } : null);
        V.later(i * 0.04, () => V.glyph(t.x, 2.2, t.z, '☾', 0xc8d0ff, { size: 1, life: Math.max(0.3, z.life - i * 0.04), rise: 0, track: () => { const p = on(); return p ? { x: p.x, z: p.z } : null; } }));
        V.halo({ track: on, color: MOON, hot: 0x1a1430, size: 1.6, layers: [[1, 0.35], [0.45, 0.9]], life: z.life });
        V.mark(t.x, t.z, { map: 'swirl', r: 1, color: 0x30285a, alpha: 0.5, normal: true, life: z.life, spin: 1, track: () => { const p = on(); return p ? { x: p.x, z: p.z } : null; } });
        z.onBoom = (zz) => {
          const x = zz.x, y = zz.z;
          V.beam(x, 5, y, x, 0, y, { w: 0.9, color: MOON, hot: 0xfff2a0, life: 0.4, grow: 0.04, scroll: -20 });
          V.nova(x, 0.8, y, { r: 1.8, color: 0xc8d0ff, hot: 0xfff2a0, life: 0.3 });
          rings(x, y, 1.8, MOON, 0xfff2a0);
          V.burst(x, 1, y, { n: V.N(8), cell: 'twinkle', color: 0xfff2a0, color1: MOON, speed: 4, up: 2, size: 0.4, life: 0.5 });
        };
      });
      V.later(1.52, () => { V.speedLines(0xc8d0ff, 0.4, 0.35); V.hitstop(0.1, 0.9); });
    }
  });

  Object.assign(SG, {
    /* 戀人分裂出來的小愛心 */
    loversMini: {
      orb: { color: PINK, hot: 0xffffff, halo: 1, core: 0.4, pulse: 12,
        trail: (b) => { if (Math.random() < 0.5) V.emit({ x: b.x, y: 0.8, z: b.z, vy: rand(0.4, 1), cell: 'heart', color: 0xffd0e8, color1: PINK, size: 0.25, life: 0.45, rot: 0, blend: 1 }); },
        end: (b) => V.burst(b.x, 0.9, b.z, { n: 6, cell: 'heart', color: 0xffd0e8, color1: PINK, speed: 2.5, up: 1, size: 0.35, life: 0.6, rot: 0, blend: 1 }) },
      hit: (e) => V.burst(e.x, 1.2, e.z, { n: 4, cell: 'heart', color: 0xffffff, color1: PINK, speed: 1.5, up: 1.5, size: 0.4, life: 0.8, rot: 0, blend: 1 })
    }
  });
})();

/* ═════════ 易經:配合新出手方式的長相(水墨、金、硃砂) ═════════ */
(() => {
  if (typeof ArcVfx === 'undefined') return;
  const V = ArcVfx, SK = ArcVfxSkill, TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const ahead = (G, a, d) => ({ x: G.p.x + Math.sin(a) * d, z: G.p.z + Math.cos(a) * d });
  const rings = (x, z, r, c, h, o) => V.shockRings && V.shockRings(x, z, r, c, h, o);
  const GOLD = 0xe8c070, INK = 0x101018, EARTH = 0xc8a050, THUNDER = 0xa8c0ff, POISON = 0x8ad040, ICE = 0x8fdcff, FIRE = 0xff6a30, WATER = 0x4aa8ff;
  const base = {};
  ['iQian', 'iZhen', 'iDui', 'icSplit', 'icDual', 'icShi', 'icDaxu'].forEach(k => { base[k] = SK[k]; });
  const call = (k, G, c, m) => { if (base[k]) try { base[k](G, c, m); } catch (e) { console.warn('vfx', k, e); } };
  const M = (o) => Object.assign({ bullets: [], zones: [], fx: [], decoys: [], from: null }, o);
  const newest = (G, card, n) => G.bullets.filter(b => b.card === card).slice(-(n || 1));

  Object.assign(SK, {
    /* 乾 ☰(三段):三掌一掌比一掌大,每掌前一道金色筆鋒,第三掌震出一圈陽爻 */
    iQian(G, c) {
      ArcCast.T.qian.forEach((t, i) => V.later(t + 0.02, () => {
        call('iQian', G, c, M({ bullets: newest(G, 'qian') }));
        const h = ahead(G, c.aim, 0.9);
        V.flash(h.x, 0.9, h.z, 0xfff0c0, 1.4 + i * 0.5, 0.12);
        V.streak(h.x, 0.9, h.z, GOLD, 1.2 + i * 0.4, 0.22);
        V.glyph(h.x, 1.9, h.z, ['一', '二', '三'][i], GOLD, { size: 0.7 + i * 0.2, life: 0.4, rise: 0.4 });
        V.kick(0.05 + i * 0.05);
        if (i === 2) { rings(h.x, h.z, 1.6, GOLD, 0xfff6d8, { y: 0.8 }); V.speedLines(GOLD, 0.25, 0.22); }
      }));
    },

    /* 坤 ☷(屏障牆):大地隆起一排黃土石板,牆面浮著坤卦,子彈打上去濺起土塵 */
    iKun(G, c, m) {
      m.zones.filter(z => z.cast === 'wall').forEach(z => {
        const a = z.ang, sa = Math.cos(a), ca = -Math.sin(a), L = z.len, n = 6;
        for (let i = 0; i < n; i++) {
          const k = (i / (n - 1) - 0.5) * L;
          V.later(i * 0.035, () => {
            V.solid({ kind: 'slab', mode: 'grow', x: z.x + sa * k, y: 0, z: z.z + ca * k, ang: a, color: 0xb8945a, h: 1.3 + (i % 2) * 0.25, w: 0.66, t: 0.12, hold: Math.max(0.4, z.life - 0.5), sink: 0.4 });
            V.burst(z.x + sa * k, 0.3, z.z + ca * k, { n: 3, cell: 'smoke', color: 0xc8a878, speed: 1.5, size: 0.8, size1: 1.4, life: 0.7, alpha: 0.35, flat: true });
          });
        }
        V.glyph(z.x, 2.1, z.z, '☷', 0xfff0c0, { size: 1.4, life: z.life, rise: 0.1 });
        V.mark(z.x, z.z, { map: 'cracks', r: L * 0.6, color: 0x2a2010, alpha: 0.5, normal: true, life: z.life + 0.5 });
        V.kick(0.12);
        z.onBlock = (zz, b) => {
          V.burst(b.x, 0.8, b.z, { n: V.N(6), cell: 'smoke', color: 0xd8c098, speed: 2.5, size: 0.5, size1: 1, life: 0.45, alpha: 0.5, blend: 1 });
          V.debris(b.x, 0.8, b.z, { n: 3, color: 0x8a7458, speed: 3, up: 2, size: 0.1 });
          V.flash(b.x, 0.8, b.z, 0xfff0c0, 1.1, 0.1);
        };
      });
    },

    /* 震 ☳(穿身):化成一道雷衝過去,衝完每隻被穿過的怪頭上再劈一道 */
    iZhen(G, c, m) {
      call('iZhen', G, c, m);
      const d = G.p.dash;
      V.ribbon({ track: () => (G.p.dash === d && d ? { x: G.p.x, y: 0.8, z: G.p.z } : null), color: THUNDER, hot: 0xffffff, w: 0.9, n: 14, life: 0.25 });
      V.halo({ track: () => (G.p.dash === d && d ? { x: G.p.x, y: 0.8, z: G.p.z } : null), color: THUNDER, hot: 0xffffff, size: 2, layers: [[1, 0.3], [0.4, 0.9]], life: 0.4 });
      V.glyph(G.p.x, 2.2, G.p.z, '☳', THUNDER, { size: 1.2, life: 0.5, rise: 0.4 });
    },

    /* 兌 ☱(陷阱):地上埋一顆會鼓動的毒囊,怪一踩就破成毒沼 */
    iDui(G, c, m) {
      m.zones.filter(z => z.cast === 'trap').forEach(z => {
        const on = () => (z.fired || z.life <= 0 ? null : { x: z.x, y: 0.35, z: z.z });
        V.tele(z.x, z.z, { r: z.r, color: POISON, dur: 0.12, hold: 0.2, op: 0.6 });
        V.halo({ track: on, color: POISON, hot: 0xeaffc0, size: 1.6, layers: [[1, 0.3], [0.45, 0.7]], life: z.life, pulse: 5 });
        V.mark(z.x, z.z, { map: 'swirl', r: z.r, color: 0x1a3010, alpha: 0.5, normal: true, life: z.life + 0.2, spin: 0.4, track: () => { const p = on(); return p ? { x: p.x, z: p.z } : null; } });
        V.glyph(z.x, 0.15, z.z, '☱', 0xc8f0a0, { size: 1.2, life: z.life, rise: 0, track: () => { const p = on(); return p ? { x: p.x, z: p.z } : null; } });
        V.aura({ life: z.life, every: 0.2, track: on, fn: (x, zz) => V.emit({ x: x + rand(-0.4, 0.4), y: 0.1, z: zz + rand(-0.4, 0.4), vy: rand(0.3, 0.8), cell: 'bubble', color: 0xeaffc0, color1: POISON, size: 0.3, size1: 0.45, life: 0.7 }) });
        const n0 = { v: 0 };
        z.onTrigger = (zz) => {
          const pool = G.zones.filter(q => !q.mech && Math.hypot(q.x - zz.x, q.z - zz.z) < 0.1).slice(-1);
          call('iDui', G, c, M({ zones: pool }));
          V.nova(zz.x, 0.5, zz.z, { r: 2.2, color: POISON, hot: 0xeaffc0, life: 0.3, flatY: 0.4 });
          rings(zz.x, zz.z, 2.2, POISON, 0xeaffc0);
          V.burst(zz.x, 0.5, zz.z, { n: V.N(16), cell: 'splash', color: 0xd8ffb0, color1: POISON, speed: 5, up: 4, size: 0.4, life: 0.7, grav: -10, blend: 1 });
          V.streak(zz.x, 0.6, zz.z, 0xc8ff90, 1.6, 0.25);
          V.kick(0.12);
          V.hitstop(0.04);
        };
      });
    },

    /* 天崩地裂(分裂):一大塊金邊岩石砸出去,撞上就崩成五塊碎石扇開 */
    icSplit(G, c, m) {
      call('icSplit', G, c, m);
      m.bullets.forEach(b => {
        const on = () => (b.dead || b.done || !G.bullets.includes(b) ? null : { x: b.x, y: 0.8, z: b.z });
        V.halo({ track: on, color: GOLD, hot: 0xfff0c0, size: 2.2, layers: [[1, 0.3], [0.4, 0.8]], life: 0.7 });
        b.onSplit = (bb, x, z) => {
          V.nova(x, 0.6, z, { r: 1.8, color: GOLD, hot: 0xfff6d8, life: 0.25 });
          rings(x, z, 1.8, GOLD, 0xfff6d8, { y: 0.4 });
          V.debris(x, 0.6, z, { n: V.N(10), color: 0x8a7458, speed: 5, up: 4, size: 0.16 });
          V.mark(x, z, { map: 'cracks', r: 1.4, color: 0x2a2010, alpha: 0.6, normal: true, life: 2 });
          V.glyph(x, 1.8, z, '☷', GOLD, { size: 1, life: 0.4, rise: 0.4 });
          G.bullets.filter(q => q.parentB === bb).forEach(q => {
            q.vfxTrail = q2 => V.emit({ x: q2.x, y: 0.7, z: q2.z, cell: 'spark', stretch: true, vx: Math.sin(q2.ang) * 4, vz: Math.cos(q2.ang) * 4, color: 0xffffff, color1: GOLD, size: 0.35, life: 0.18 });
          });
          V.kick(0.14);
          V.hitstop(0.04);
        };
      });
    },

    /* 水火既濟(大招,二段):天上先砸下一片冰雹,隔一拍太極翻面,地火燒起來 */
    icDual(G, c) {
      const pt = G._dualPt || ahead(G, c.aim, 4);
      V.mark(pt.x, pt.z, { map: 'frost', r: 4.6, color: 0x5aa8e0, alpha: 0.4, normal: true, life: 1.2, grow: 0.3 });
      for (let i = 0; i < V.N(14); i++) {
        const a = rand(0, TAU), d = Math.sqrt(Math.random()) * 4, x = pt.x + Math.sin(a) * d, z = pt.z + Math.cos(a) * d;
        V.meteor(x, z, rand(0.05, 0.35), { h: 6, lean: 0.8, kind: 'shard', size: rand(0.25, 0.45), color: ICE, hot: 0xffffff, rockColor: 0xd8f4ff, trail: 0.3,
          land: () => V.burst(x, 0.2, z, { n: 3, cell: 'snow', color: 0xffffff, color1: ICE, speed: 2, up: 2, size: 0.3, life: 0.5 }) });
      }
      V.glyph(pt.x, 2.6, pt.z, '☵', ICE, { size: 1.3, life: 0.5, rise: 0.4 });
      V.later(ArcCast.T.iDual[1] + 0.02, () => {
        const z = G.zones.filter(q => !q.mech && Math.hypot(q.x - pt.x, q.z - pt.z) < 0.1).slice(-1);
        call('icDual', G, c, M({ zones: z }));
        V.wall(pt.x, pt.z, { r0: 0.6, r1: 4.6, h: 2.2, color: FIRE, hot: 0xfff0b0, life: 0.5, pow: 2, op: 0.7 });
        rings(pt.x, pt.z, 4.8, FIRE, 0xfff0b0);
        V.glyph(pt.x, 2.8, pt.z, '☲', 0xffb070, { size: 1.5, life: 0.5, rise: 0.5 });
        V.flash(pt.x, 1.2, pt.z, 0xffe0b0, 5, 0.16, 'flare');
        V.light(pt.x, pt.z, FIRE, 2.4, 0.6);
        V.kick(0.3);
        V.hitstop(0.07);
      });
    },

    /* 地水師(二段):土盾隆起,隔一拍盾後甩出三道水鞭 */
    icShi(G, c, m) {
      call('icShi', G, c, M({ decoys: m.decoys }));
      const pt = ahead(G, c.aim, 1.4);
      V.glyph(pt.x, 2.3, pt.z, '☷', 0xfff0c0, { size: 1, life: 0.4, rise: 0.3 });
      V.later(ArcCast.T.iShi[1] + 0.02, () => {
        call('icShi', G, c, M({ bullets: newest(G, 'iShi', 3) }));
        V.wall(pt.x, pt.z, { r0: 0.4, r1: 1.6, h: 1.4, color: WATER, hot: 0xe0f4ff, life: 0.35, pow: 2.4, op: 0.7 });
        V.burst(pt.x, 0.8, pt.z, { n: V.N(14), cell: 'splash', color: 0xe0f4ff, color1: WATER, speed: 5, up: 3, size: 0.4, life: 0.6, grav: -10, blend: 1 });
        V.glyph(pt.x, 2.5, pt.z, '☵', 0xa8d8ff, { size: 1.2, life: 0.45, rise: 0.4 });
        V.kick(0.12);
      });
    },

    /* 山天大畜(躍起砸地):人躍起,頭上壓著一座山,砸下時山落在落點 */
    icDaxu(G, c) {
      const d = G.p.dash, f = G.p;
      V.wall(f.x, f.z, { r0: 0.3, r1: 1.2, h: 0.5, color: GOLD, hot: 0xfff0c0, life: 0.3, pow: 2.5 });
      const on = () => (G.p.dash === d && d ? { x: G.p.x, y: (G.p.lift || 0) + 0.9, z: G.p.z } : null);
      V.ribbon({ track: on, color: GOLD, hot: 0xfff6d8, w: 1, n: 14, life: 0.3 });
      V.ribbon({ track: () => { const p = on(); return p ? { x: p.x, y: p.y + 0.4, z: p.z } : null; }, color: INK, hot: 0x5a5040, w: 0.6, n: 14, life: 0.4, ov: 0.4 });
      V.glyph(f.x, 2.4, f.z, '☶', GOLD, { size: 1.2, life: 0.5, rise: 0.6 });
      if (!d) return;
      const old = d.end;
      d.end = () => {
        const n0 = G.zones.length;
        if (old) old();
        call('icDaxu', G, c, M({ zones: G.zones.slice(n0).filter(q => !q.mech) }));
        const x = G.p.x, z = G.p.z;
        rings(x, z, 2.6, GOLD, 0xfff6d8);
        if (V.hotCracks) V.hotCracks(x, z, 2.2, GOLD);
        V.debris(x, 0.3, z, { n: V.N(10), color: 0x8a7458, speed: 5, up: 5, size: 0.16 });
        V.glyph(x, 2.6, z, '大畜', GOLD, { size: 1.2, life: 0.55, rise: 0.5 });
        V.kick(0.25);
        V.hitstop(0.06);
      };
    }
  });
})();

/* ═════════ 西洋占星:配合新出手方式的長相(星空、銀白、紫) ═════════ */
(() => {
  if (typeof ArcVfx === 'undefined' || !ArcVfx.astro) return;
  const V = ArcVfx, SK = ArcVfxSkill, A = V.astro, TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const rings = (x, z, r, c, h, o) => V.shockRings && V.shockRings(x, z, r, c, h, o);
  const SILVER = 0xdce6ff, VIOLET = 0x9a70ff, CYAN = 0x7fe0ff, EARTH = 0xd8b070, STING = 0xb070ff, GOLD = 0xffc040;
  const base = {};
  ['aWater', 'aEarth', 'pPluto', 'acSunMoon', 'acNova', 'acTide'].forEach(k => { base[k] = SK[k]; });
  const call = (k, G, c, m) => { if (base[k]) try { base[k](G, c, m); } catch (e) { console.warn('vfx', k, e); } };
  const M = (o) => Object.assign({ bullets: [], zones: [], fx: [], decoys: [], from: null }, o);
  const alive = (G, e) => e && e.hp > 0 && G.enemies.includes(e);

  Object.assign(SK, {
    /* 天蠍(三連刺):頭上亮起天蠍座,尾針從星座的尾巴彎下來連刺三下,第三下最大 */
    scorpio(G, c) {
      A.constellation(G.p.x, G.p.z, 'scorpio', { follow: true, size: 2, life: 1, color: STING });
      A.sky(G.p.x, G.p.z, 1.6, { life: 0.9, alpha: 0.5, follow: true });
      ArcCast.T.scorpio.forEach((t, i) => V.later(t + 0.02, () => {
        const e = G._sting && G._sting[i];
        if (!e) return;
        const big = i === 2, sx = G.p.x + 0.6, sz = G.p.z;
        V.beam(sx, 3, sz, e.x, 0.9, e.z, { w: big ? 0.34 : 0.2, color: STING, hot: 0xf8e8ff, life: big ? 0.4 : 0.28, grow: 0.05, scroll: 14, op: 0.8 });
        V.streak(e.x, 0.9, e.z, 0xf0d8ff, big ? 1.8 : 1.1, 0.2);
        V.flash(e.x, 0.9, e.z, 0xf0d8ff, big ? 2.4 : 1.3, 0.12);
        V.burst(e.x, 0.9, e.z, { n: big ? 14 : 7, cell: 'bubble', color: 0xf0d8ff, color1: 0x9050d0, speed: big ? 4 : 2.5, up: 2, size: 0.35, life: 0.7, grav: 1 });
        V.mark(e.x, e.z, { map: 'swirl', r: big ? 1.1 : 0.7, color: 0x2a1040, alpha: 0.5, normal: true, life: 1.4 });
        if (big) {
          V.glyph(e.x, 2.2, e.z, '♏', 0xe0c0ff, { size: 1.2, life: 0.5, rise: 0.5 });
          rings(e.x, e.z, 1.4, STING, 0xf8e8ff, { y: 0.6 });
          V.hitstop(0.06, 0.8);
          V.kick(0.12);
        } else V.hitstop(0.025, 0.85);
      }));
    },

    /* 金牛(蓄力):頭上的金牛座一顆顆亮起、地上畫出落點,力氣滿了一腳踏碎地面 */
    taurus(G, c) {
      const pt = G._taurusPt || { x: G.p.x, z: G.p.z }, t = ArcCast.T.taurus;
      A.constellation(G.p.x, G.p.z, 'taurus', { follow: true, size: 2.2, life: t + 0.5, color: EARTH });
      V.gather(G.p.x, 1, G.p.z, { color: EARTH, c0: 0xfff0c8, n: 20, r: 3, dur: t });
      V.halo({ track: () => ({ x: G.p.x, y: 1, z: G.p.z }), color: EARTH, hot: 0xfff0c8, size: 2.4, layers: [[1, 0.25], [0.4, 0.7]], life: t + 0.05, pulse: 16 });
      V.tele(pt.x, pt.z, { r: 2.6, color: EARTH, dur: t, hold: 0.05, op: 0.7 });
      A.sky(pt.x, pt.z, 2.2, { life: t + 0.3, alpha: 0.45, open: t });
      V.later(t + 0.02, () => {
        const zs = G.zones.filter(q => !q.mech && Math.hypot(q.x - pt.x, q.z - pt.z) < 0.1).slice(-1);
        zs.forEach(z => A.earthZone(G, z, 'taurus'));
        A.rockStomp(pt.x, pt.z, 2.2);
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + rand(-0.3, 0.3), d = rand(1, 2.2); A.rockStomp(pt.x + Math.sin(a) * d, pt.z + Math.cos(a) * d, 0.9); }
        if (V.hotCracks) V.hotCracks(pt.x, pt.z, 2.6, GOLD);
        rings(pt.x, pt.z, 3, EARTH, 0xfff0c8);
        V.wall(pt.x, pt.z, { r0: 0.4, r1: 2.8, h: 0.9, color: EARTH, hot: 0xfff6d8, life: 0.4, pow: 2.5, op: 0.6 });
        V.glyph(pt.x, 2.4, pt.z, '♉', 0xfff0c8, { size: 1.5, life: 0.55, rise: 0.6 });
        V.flash(pt.x, 1, pt.z, 0xfff0c8, 4, 0.14, 'flare');
        V.light(pt.x, pt.z, GOLD, 2.4, 0.5);
        V.kick(0.35);
        V.hitstop(0.08, 0.85);
      });
    },

    /* 摩羯(陷阱):地上藏一枚發光的羊角星印,怪踩到時一圈石角破土 */
    capricorn(G, c, m) {
      A.constellation(G.p.x, G.p.z, 'capricorn', { follow: true, size: 1.8, life: 0.9, color: EARTH });
      if (V.dome) V.dome(G.p.x, G.p.z, { r: 1.2, color: EARTH, life: 1, op: 0.6 });
      m.zones.filter(z => z.cast === 'trap').forEach(z => {
        const on = () => (z.fired || z.life <= 0 ? null : { x: z.x, y: 0.3, z: z.z });
        V.tele(z.x, z.z, { r: z.r, color: EARTH, dur: 0.12, hold: 0.2, op: 0.6 });
        A.sky(z.x, z.z, z.r, { life: z.life, alpha: 0.4, track: () => on() });
        V.glyph(z.x, 0.12, z.z, '♑', 0xfff0c8, { size: 1.1, life: z.life, rise: 0, track: () => { const p = on(); return p ? { x: p.x, z: p.z } : null; } });
        V.halo({ track: on, color: EARTH, hot: 0xfff0c8, size: 1.4, layers: [[1, 0.25], [0.45, 0.6]], life: z.life, pulse: 4 });
        V.aura({ life: z.life, every: 0.25, track: on, fn: (x, zz) => V.emit({ x: x + rand(-0.6, 0.6), y: 0.1, z: zz + rand(-0.6, 0.6), vy: 0.8, cell: 'twinkle', color: 0xffffff, color1: EARTH, size: 0.35, life: 0.6 }) });
        z.onTrigger = (zz) => {
          V.spires(zz.x, zz.z, { n: 8, r: 1.5, ring: true, kind: 'spire', color: 0x8a7a5a, h: 1.4, w: 0.32, lean: 0.4, hold: 0.6 });
          V.spires(zz.x, zz.z, { n: 3, r: 0.4, kind: 'spire', color: 0xa89470, h: 1.9, w: 0.4, lean: 0.2, hold: 0.6 });
          A.rockStomp(zz.x, zz.z, 1.4);
          rings(zz.x, zz.z, 2.2, EARTH, 0xfff0c8);
          V.glyph(zz.x, 2.4, zz.z, '♑', 0xfff0c8, { size: 1.3, life: 0.5, rise: 0.5 });
          G.zones.filter(q => !q.mech && Math.hypot(q.x - zz.x, q.z - zz.z) < 0.1).slice(-1).forEach(q => A.earthZone(G, q, 'capricorn'));
          V.kick(0.2);
          V.hitstop(0.05);
        };
      });
    },

    /* 冥王星(印記):死光打中後,怪頭上掛一枚冥王印,外圈一直縮,縮到底向內塌陷再炸開 */
    pPluto(G, c, m) {
      call('pPluto', G, c, m);
      V.aura({ life: 0.7, every: 0.02, follow: false, x: 0, z: 0, fn: () => {
        G.zones.filter(z => z.tag === 'pluto' && !z._v).forEach(z => {
          z._v = 1;
          const t = z.target, on = () => (alive(G, t) && z.life > 0 ? { x: t.x, y: 0, z: t.z } : null), life = z.life;
          V.decal(z.x, z.z, { tex: 'ring', r: 1.6, r0: 0.2, color: VIOLET, life, alpha: 0.8, ease: 'lin', track: on });
          V.decal(z.x, z.z, { tex: 'ring', r: 0.9, r0: 0.7, color: 0xe8d8ff, life, hold: true, spin: 4, alpha: 0.6, track: on });
          V.glyph(z.x, 2.1, z.z, '♇', 0xe8d8ff, { size: 0.9, life, rise: 0, track: () => { const p = on(); return p ? { x: p.x, z: p.z } : null; } });
          V.halo({ track: () => { const p = on(); return p ? { x: p.x, y: 1, z: p.z } : null; }, color: VIOLET, hot: 0xe8d8ff, size: 1.6, layers: [[1, 0.2], [0.4, 0.5]], life, pulse: 6 });
          z.onBoom = zz => {
            if (zz.lost) return;
            V.emit({ x: zz.x, y: 0.9, z: zz.z, cell: 'glow', color: 0x000000, size: 2.4, size1: 0.2, life: 0.18, blend: 1, alpha: 0.9 });
            V.later(0.12, () => {
              V.nova(zz.x, 0.9, zz.z, { r: 1.9, color: VIOLET, hot: 0xf0e0ff, life: 0.35 });
              rings(zz.x, zz.z, 1.8, VIOLET, 0xf0e0ff, { y: 0.5 });
              V.burst(zz.x, 0.9, zz.z, { n: V.N(16), cell: 'spark', stretch: true, color: 0xffffff, color1: VIOLET, speed: 7, size: 0.45, life: 0.3 });
              V.flash(zz.x, 1, zz.z, 0xf0e0ff, 2.6, 0.14);
              V.kick(0.12);
              V.hitstop(0.04);
            });
          };
        });
      } });
    },

    /* 日月同輝(迴旋):金色太陽輪轉著飛出去,在盡頭翻面變成銀色月輪飛回來 */
    acSunMoon(G, c, m) {
      call('acSunMoon', G, c, m);
      m.bullets.forEach(b => {
        const on = () => (b.dead || b.done || !G.bullets.includes(b) ? null : { x: b.x, y: 1, z: b.z });
        V.halo({ track: on, color: GOLD, hot: 0xfff6d8, size: 3, layers: [[1, 0.2], [0.45, 0.5]], life: 2.6 });
        V.decal(b.x, b.z, { tex: 'ring', r: 1.6, r0: 1.2, color: GOLD, life: 2.6, hold: true, spin: 10, alpha: 0.7, track: on });
        V.ribbon({ track: on, color: GOLD, hot: 0xfff6d8, w: 1.4, n: 16, life: 0.3 });
        b.onTurn = bb => {
          V.flash(bb.x, 1, bb.z, 0xffffff, 3.6, 0.16, 'flare');
          V.rays(bb.x, 1, bb.z, { color: SILVER, size: 3.5, life: 0.4, spin: 2 });
          rings(bb.x, bb.z, 2.2, SILVER, 0xffffff, { y: 0.6 });
          V.glyph(bb.x, 2.4, bb.z, '☾', 0xe8f0ff, { size: 1.4, life: 0.5, rise: 0.5 });
          V.ribbon({ track: on, color: SILVER, hot: 0xffffff, w: 1.2, n: 16, life: 0.35 });
          V.halo({ track: on, color: 0xa8c0ff, hot: 0xffffff, size: 2.6, layers: [[1, 0.25], [0.45, 0.6]], life: 1.5 });
          V.kick(0.12);
        };
      });
    },

    /* 重力超新星(二段):先是黑洞吸怪,1.4 秒後黑洞塌縮、炸成一顆超新星 */
    acNova(G, c, m) {
      call('acNova', G, c, m);
      const pt = G._novaPt || { x: G.p.x, z: G.p.z }, t = ArcCast.T.aNova[1];
      A.sky(pt.x, pt.z, 3.4, { life: t + 0.6, alpha: 0.55, open: 0.4, spin: 0.4 });
      V.glyph(pt.x, 3, pt.z, '♅', 0xd8c8ff, { size: 1.1, life: t, rise: 0.3 });
      V.later(t - 0.15, () => V.emit({ x: pt.x, y: 1, z: pt.z, cell: 'glow', color: 0xffffff, size: 0.5, size1: 3, life: 0.15, alpha: 0.9 }));
      V.later(t + 0.02, () => {
        V.flash(pt.x, 1.2, pt.z, 0xfff0d8, 7, 0.2, 'flare');
        V.rays(pt.x, 1.2, pt.z, { color: 0xffb070, size: 8, life: 0.55, spin: 1.5 });
        V.nova(pt.x, 1, pt.z, { r: 3.6, color: 0xff7040, hot: 0xfff0d8, life: 0.45 });
        rings(pt.x, pt.z, 4.2, 0xff7040, 0xfff0d8);
        V.later(0.08, () => rings(pt.x, pt.z, 3, VIOLET, 0xf0e0ff, { y: 0.8 }));
        V.wall(pt.x, pt.z, { r0: 0.5, r1: 3.6, h: 2.4, color: 0xff7040, hot: 0xfff0d8, life: 0.5, pow: 2, op: 0.6 });
        V.mark(pt.x, pt.z, { map: 'scorch', r: 3.2, color: 0x1a0a18, alpha: 0.6, normal: true, life: 2.5 });
        V.speedLines(0xffc0a0, 0.4, 0.35);
        V.light(pt.x, pt.z, 0xffa060, 3.2, 0.8);
        V.kick(0.45);
        V.hitstop(0.1, 0.85);
      });
    },

    /* 潮汐死光破(二段):巨浪推出去,浪頭停下時冥王星從浪裡升起,紫色死光在怪之間連跳 */
    acTide(G, c, m) {
      call('acTide', G, c, m);
      V.later(ArcCast.T.aTide[1] + 0.02, () => {
        const f = G._tideFrom;
        if (!f) return;
        A.planet('pPluto', f.x, 2.2, f.z, { size: 1.1, life: 0.9 });
        V.nova(f.x, 1, f.z, { r: 1.8, color: VIOLET, hot: 0xf0e0ff, life: 0.3 });
        V.burst(f.x, 0.4, f.z, { n: V.N(18), cell: 'drop', color: 0xe0f4ff, color1: 0x6ab8ff, speed: 5, up: 5, size: 0.45, life: 0.7, grav: -14, rot: 0 });
        rings(f.x, f.z, 1.8, VIOLET, 0xf0e0ff, { y: 0.6 });
        V.glyph(f.x, 3.2, f.z, '♇', 0xe8d8ff, { size: 1.2, life: 0.6, rise: 0.4 });
        V.kick(0.15);
      });
    }
  });
})();

/* ═════════ 天干地支:配合新出手方式的長相(黃符、朱紅、金、大字光影) ═════════ */
(() => {
  if (typeof ArcVfx === 'undefined' || !ArcVfx.gz) return;
  const V = ArcVfx, SK = ArcVfxSkill, Z = V.gz, C = Z.C, TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const rings = (x, z, r, c, h, o) => V.shockRings && V.shockRings(x, z, r, c, h, o);
  const GOLD = Z.GOLD, VERM = Z.VERM, DOG = 0x9a7ad8;
  const base = {};
  ['gzDing', 'gzHorse', 'gzDog', 'gcHeMetal', 'gcHeWood', 'gcQi'].forEach(k => { base[k] = SK[k]; });
  const call = (k, G, c, m) => { if (base[k]) try { base[k](G, c, m); } catch (e) { console.warn('vfx', k, e); } };
  const alive = (G, e) => e && e.hp > 0 && G.enemies.includes(e);
  const big = (x, z, ch, color, o) => {
    o = o || {};
    const size = o.size || 2.2, life = o.life || 0.6, y = o.y || 1.8;
    V.sprite(Z.charTex(ch), x, y, z, { add: true, color, w: size, h: size, life, update: (k, dt, s, it) => {
      s.scale.setScalar(size * (0.7 + 0.4 * Math.min(1, k / 0.2)));
      it.mat.opacity = Math.min(1, k / 0.1) * (k > 0.5 ? (1 - k) / 0.5 : 1);
    } });
  };

  Object.assign(SK, {
    /* 丁火 · 燭龍(光束):燭龍的巨眼在身後睜開,吐出一道左右掃的火光,地上燒出一道焦痕 */
    gzDing(G, c, m) {
      const z = m.zones.find(q => q.cast === 'beam');
      Z.shadow(G.p.x, G.p.z, '燭', C.fire, { follow: true, size: 3, life: 1.8 });
      Z.fu(G.p.x, G.p.z, '丁', { follow: true, dx: -0.7, life: 0.8 });
      if (!z) return;
      const live = z.max + 0.1;
      const ends = () => {
        if (z.life <= -0.1) return null;
        const a = z.ang;
        return [G.p.x + Math.sin(a) * 0.5, 1, G.p.z + Math.cos(a) * 0.5, G.p.x + Math.sin(a) * z.len, 0.8, G.p.z + Math.cos(a) * z.len];
      };
      const e0 = ends();
      V.beam(e0[0], e0[1], e0[2], e0[3], e0[4], e0[5], { w: 1.3, color: C.fire, hot: 0xffe0a0, life: live, grow: 0.08, noise: 1, scroll: -18, track: ends, fade: 0.2, op: 0.85 });
      V.beam(e0[0], e0[1], e0[2], e0[3], e0[4], e0[5], { w: 0.45, color: 0xfff0c0, hot: 0xffffff, life: live, grow: 0.06, scroll: -26, track: ends, fade: 0.2 });
      V.halo({ track: () => { const p = ends(); return p ? { x: p[0], y: 1, z: p[2] } : null; }, color: C.fire, hot: 0xfff0c0, size: 2, layers: [[1, 0.3], [0.4, 0.8]], life: live, pulse: 10 });
      V.halo({ track: () => { const p = ends(); return p ? { x: p[3], y: 0.6, z: p[5] } : null; }, color: VERM, hot: 0xffe0a0, size: 2.2, layers: [[1, 0.3], [0.4, 0.7]], life: live, pulse: 14 });
      V.light(G.p.x, G.p.z, C.fire, 2, live);
      let acc = 0;
      z.vfxTick = (zz, dt) => {
        const p = ends();
        if (!p) return;
        acc += dt;
        if (acc < 0.04) return;
        acc = 0;
        V.emit({ x: p[3] + rand(-0.3, 0.3), y: 0.3, z: p[5] + rand(-0.3, 0.3), vy: rand(1.5, 3), cell: 'flame', color: 0xffe0a0, color1: C.fire, size: 0.8, size1: 0.1, life: 0.45, rot: 0 });
        V.mark(p[3], p[5], { map: 'scorch', r: 0.7, color: 0x1a0804, alpha: 0.4, normal: true, life: 1.6 });
        const k = rand(0.2, 1);
        V.emit({ x: p[0] + (p[3] - p[0]) * k, y: 0.9, z: p[2] + (p[5] - p[2]) * k, vy: rand(0.5, 1.5), cell: 'spark', color: 0xffffff, color1: C.fire, size: 0.3, life: 0.35 });
      };
    },

    /* 午火 · 天馬(穿身):化成一匹火焰天馬穿過怪群,蹄下留一條燒著的火路 */
    gzHorse(G, c) {
      const d = G.p.dash, on = () => (G.p.dash === d && d ? { x: G.p.x, y: 0.8, z: G.p.z } : null);
      Z.fu(G.p.x, G.p.z, '午', { follow: true, dx: -0.7, life: 0.7 });
      V.ribbon({ track: on, color: C.fire, hot: 0xfff0c0, w: 1.1, n: 16, life: 0.35 });
      V.halo({ track: on, color: C.fire, hot: 0xfff0c0, size: 2.4, layers: [[1, 0.3], [0.4, 0.8]], life: 0.4 });
      V.sprite(Z.charTex('馬'), G.p.x, 1.4, G.p.z, { add: true, color: 0xffa060, w: 2.2, h: 2.2, life: 0.45, update: (k, dt, s, it) => {
        const p = on();
        if (p) s.position.set(p.x, 1.4, p.z);
        it.mat.opacity = 0.8 * (1 - k);
      } });
      V.aura({ life: 0.3, every: 0.015, track: on, fn: (x, z) => V.emit({ x: x + rand(-0.3, 0.3), y: 0.3, z: z + rand(-0.3, 0.3), vy: rand(1, 2.5), cell: 'flame', color: 0xffe0a0, color1: C.fire, size: 0.8, size1: 0.1, life: 0.45, rot: 0 }) });
      V.later(0.3, () => G.zones.filter(q => q.horseTrail && !q._v).forEach(q => {
        q._v = 1;
        V.mark(q.x, q.z, { map: 'scorch', r: 0.9, color: 0x1a0804, alpha: 0.5, normal: true, life: q.life + 0.5 });
        q.vfxTick = (qq, dt) => { if (Math.random() < dt * 10) V.emit({ x: qq.x + rand(-0.5, 0.5), y: 0.1, z: qq.z + rand(-0.5, 0.5), vy: rand(1, 2), cell: 'flame', color: 0xffe0a0, color1: C.fire, size: 0.6, size1: 0.05, life: 0.5, rot: 0 }); };
      }));
      if (d) {
        const old = d.end;
        d.end = () => {
          if (old) old();
          V.flash(G.p.x, 0.9, G.p.z, 0xfff0c0, 2.4, 0.12);
          rings(G.p.x, G.p.z, 1.6, C.fire, 0xfff0c0, { y: 0.4 });
          V.kick(0.12);
        };
      }
    },

    /* 戌土 · 天狗(印記):天狗咬下去留一枚紫月牙印,這隻怪下一次挨打時月牙裂開炸出月蝕 */
    gzDog(G, c, m) {
      call('gzDog', G, c, m);
      V.aura({ life: 1.9, every: 0.03, follow: false, x: 0, z: 0, fn: () => {
        G.zones.filter(z => z.tag === 'dog' && !z._v).forEach(z => {
          z._v = 1;
          const t = z.target, on = () => (alive(G, t) && z.life > 0 ? { x: t.x, z: t.z } : null), life = z.life;
          V.glyph(z.x, 2, z.z, '戌', 0xe8d8ff, { size: 0.8, life, rise: 0, track: on });
          V.decal(z.x, z.z, { tex: 'ring', r: 1, r0: 0.75, color: DOG, life, hold: true, spin: 3, alpha: 0.7, track: on });
          V.aura({ life, every: 0.2, follow: false, x: 0, z: 0, fn: () => { const p = on(); if (p) V.emit({ x: p.x, y: 1.4, z: p.z, cell: 'moon', color: 0xe8d8ff, color1: DOG, size: 0.6, size1: 0.9, life: 0.35, spin: 4, alpha: 0.7 }); } });
          z.onBoom = zz => {
            if (zz.lost) return;
            V.emit({ x: zz.x, y: 1.2, z: zz.z, cell: 'moon', color: 0xffffff, color1: DOG, size: 2.4, size1: 0.6, life: 0.4, spin: 10 });
            V.emit({ x: zz.x, y: 0.9, z: zz.z, cell: 'glow', color: 0x000000, size: 2.2, size1: 0.3, life: 0.2, blend: 1, alpha: 0.8 });
            V.nova(zz.x, 0.9, zz.z, { r: 1.7, color: DOG, hot: 0xf0e8ff, life: 0.3 });
            rings(zz.x, zz.z, 1.7, DOG, 0xf0e8ff, { y: 0.5 });
            big(zz.x, zz.z, '犬', DOG, { size: 1.8, life: 0.45, y: 2 });
            V.kick(0.12);
            V.hitstop(0.04);
          };
        });
      } });
    },

    /* 萬劍歸宗(反彈):八把飛劍射出去,撞牆時迸出火花彈回來,彈越多次越亮 */
    gcHeMetal(G, c, m) {
      call('gcHeMetal', G, c, m);
      rings(G.p.x, G.p.z, 2.4, C.metal, 0xffffff, { y: 0.6 });
      m.bullets.forEach(b => {
        V.ribbon({ track: () => (b.dead || b.done || !G.bullets.includes(b) ? null : { x: b.x, y: 0.8, z: b.z }), color: 0x8ab0ff, hot: 0xffffff, w: 0.35, n: 12, life: 0.2 });
        b.onRebound = bb => {
          V.flash(bb.x, 0.8, bb.z, 0xffffff, 1.2 + bb.rb * 0.4, 0.1);
          V.burst(bb.x, 0.8, bb.z, { n: 8, cell: 'spark', stretch: true, color: 0xffffff, color1: 0x8ab0ff, speed: 6, size: 0.4, life: 0.22 });
          V.mark(bb.x, bb.z, { map: 'cracks', r: 0.5, color: 0x202030, alpha: 0.4, normal: true, life: 1 });
          if (bb.rb === 2) V.glyph(bb.x, 1.6, bb.z, '劍', 0xe8f0ff, { size: 0.8, life: 0.4, rise: 0.4 });
        };
      });
    },

    /* 萬木森羅(三段):左一排、右一排竹林先後破土,最後正中一排最長最粗 */
    gcHeWood(G, c) {
      const [t1, t2, t3] = ArcCast.T.gzHeWood, x = G.p.x, z = G.p.z;
      Z.shadow(x, z, '木', C.wood, { follow: true, life: 1.2 });
      Z.fu(x, z, '合', { follow: true, dx: -0.7, life: 0.8 });
      Z.ground(Z.wuxingTex(), x, z, { r: 2.4, r0: 0.8, life: 1.1, spin: 1, color: C.wood });
      [[t1, -0.4], [t2, 0.4], [t3, 0]].forEach(([t, d], i) => V.later(t + 0.02, () => {
        const a = c.aim + d, L = i === 2 ? 8 : 5.6;
        V.tele(x + Math.sin(a) * 0.6, z + Math.cos(a) * 0.6, { shape: 'line', ang: a, len: L, w: i === 2 ? 1.2 : 0.8, color: C.wood, dur: 0.06, hold: 0.25, op: 0.6 });
        V.glyph(x + Math.sin(a) * 1.5, 1.6, z + Math.cos(a) * 1.5, ['甲', '乙', '森'][i], i === 2 ? 0xd8ffd0 : 0xa8f0b0, { size: i === 2 ? 1.2 : 0.8, life: 0.45, rise: 0.4 });
        if (i === 2) {
          V.later(0.35, () => { const ex = x + Math.sin(a) * L * 0.8, ez = z + Math.cos(a) * L * 0.8; rings(ex, ez, 1.6, C.wood, 0xeaffd8); V.burst(ex, 0.6, ez, { n: V.N(14), cell: 'leaf', color: 0xeaffd8, color1: C.wood, speed: 4, up: 3, size: 0.4, life: 0.9, spin: 6, grav: -4 }); });
          V.kick(0.16);
        }
      }));
    },

    /* 人中三奇(三段):北冥巨浪 → 鯤化為鵬(金色羽翼護身) → 莫邪六劍出鞘 */
    gzQiHuman(G, c, m) {
      call('gcQi', G, c, m);
      const [, t2, t3] = ArcCast.T.gzQiHuman;
      V.later(t2 + 0.02, () => {
        big(G.p.x, G.p.z - 0.5, '鵬', GOLD, { size: 3, life: 0.8, y: 2.6 });
        V.wall(G.p.x, G.p.z, { r0: 0.4, r1: 1.8, h: 2.4, color: GOLD, hot: 0xfff6d8, life: 0.5, twist: 2, spin: 5, op: 0.6, follow: true });
        V.burst(G.p.x, 1.4, G.p.z, { n: V.N(18), cell: 'feather', color: 0xfff6d0, color1: GOLD, speed: 4, up: 2, size: 0.5, life: 1, spin: 5, grav: -2 });
        rings(G.p.x, G.p.z, 2.4, GOLD, 0xfff6d8);
        V.light(G.p.x, G.p.z, GOLD, 2.2, 0.6);
        V.kick(0.15);
      });
      V.later(t3 + 0.02, () => {
        big(G.p.x, G.p.z - 0.5, '劍', C.metal, { size: 2.6, life: 0.6, y: 2.6 });
        V.flash(G.p.x, 1.4, G.p.z, 0xffffff, 3, 0.14, 'flare');
        rings(G.p.x, G.p.z, 2, C.metal, 0xffffff, { y: 0.8 });
        V.speedLines(0xd8e8ff, 0.35, 0.3);
      });
    },

    /* 天上三奇(三段):建木 → 不周山 → 干將;每段一個大字,段與段之間地上的三奇盤轉一格 */
    gzQiHeaven(G, c, m) {
      call('gcQi', G, c, m);
      const T = ArcCast.T.gzQiHeaven;
      ['建', '山', '劍'].forEach((ch, i) => V.later(T[i] + 0.02, () => {
        const col = [C.wood, C.earth, C.metal][i];
        big(G.p.x, G.p.z - 0.5, ch, col, { size: 2.4 + i * 0.3, life: 0.5, y: 2.8 });
        rings(G.p.x, G.p.z, 1.6 + i * 0.6, col, 0xffffff, { y: 0.3 });
        V.kick(0.1 + i * 0.08);
        if (i === 2) { V.speedLines(0xe8f0ff, 0.35, 0.3); V.hitstop(0.08, 0.85); }
      }));
    }
  });
})();

/* ═════════ 煉金術:配合新出手方式的長相(燒瓶、齒輪、藥水、金屬、鳳火) ═════════ */
(() => {
  if (typeof ArcVfx === 'undefined' || !ArcVfx.al) return;
  const V = ArcVfx, SK = ArcVfxSkill, A = V.al, TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const rings = (x, z, r, c, h, o) => V.shockRings && V.shockRings(x, z, r, c, h, o);
  const { GOLD, LEAD, RED, FIRE, PURPLE, AMBER } = A;
  const base = {};
  ['alLead', 'alCalcine', 'alMultiply', 'alProject', 'acPewter', 'acOpus'].forEach(k => { base[k] = SK[k]; });
  const call = (k, G, c, m) => { if (base[k]) try { base[k](G, c, m); } catch (e) { console.warn('vfx', k, e); } };
  const live = (G, b) => () => (b.dead || b.done || !G.bullets.includes(b) ? null : { x: b.x, y: 0.8, z: b.z });

  Object.assign(SK, {
    /* 鉛(反彈):沉重的鉛球撞牆時砸出裂痕、碎石亂飛,彈越多次地面越裂 */
    alLead(G, c, m) {
      call('alLead', G, c, m);
      A.flask(G.p.x, G.p.z, LEAD, { follow: true, size: 0.8, life: 0.6 });
      m.bullets.forEach(b => {
        V.ribbon({ track: live(G, b), color: 0x5a6070, hot: 0xd8e0f0, w: 0.9, n: 14, life: 0.25 });
        b.onRebound = bb => {
          V.flash(bb.x, 0.8, bb.z, 0xe8f0ff, 1.6, 0.1);
          V.mark(bb.x, bb.z, { map: 'cracks', r: 0.9 + bb.rb * 0.3, color: 0x101218, alpha: 0.6, normal: true, life: 1.8 });
          V.debris(bb.x, 0.6, bb.z, { kind: 'rock', n: V.N(4), color: 0x6a7080, speed: 4, up: 4, size: 0.16 });
          V.burst(bb.x, 0.6, bb.z, { n: V.N(10), cell: 'spark', stretch: true, color: 0xffffff, color1: 0xa8b0c0, speed: 6, size: 0.4, life: 0.22 });
          rings(bb.x, bb.z, 1.1, LEAD, 0xe8f0ff, { y: 0.5 });
          V.glyph(bb.x, 1.6, bb.z, '♄', 0xd8e0f0, { size: 0.7, life: 0.4, rise: 0.5 });
          V.kick(0.12 + bb.rb * 0.04);
        };
      });
    },

    /* 煅燒(二段):先是腳下一圈火環 → 燒剩的黑灰帶著餘燼往外炸開 */
    alCalcine(G, c, m) {
      call('alCalcine', G, c, m);
      const [, t2] = ArcCast.T.alCalcine;
      A.flask(G.p.x, G.p.z, FIRE, { follow: true, size: 0.9, life: 0.7 });
      A.ringFire(G.p.x, G.p.z, 2.4, FIRE, { n: 18 });
      V.mark(G.p.x, G.p.z, { map: 'scorch', r: 2.4, color: 0x1a0804, alpha: 0.5, normal: true, life: 2 });
      A.gear(G.p.x, G.p.z, { r: 1.6, life: 0.9, spin: 5, color: FIRE, follow: true, alpha: 0.6 });
      V.later(t2 + 0.02, () => {
        const x = G.p.x, z = G.p.z;
        V.glyph(x, 2.2, z, '煅', 0xffd0a0, { size: 1.1, life: 0.45, rise: 0.4 });
        V.nova(x, 0.5, z, { r: 3.5, color: 0x3a2a24, hot: 0xff8040, life: 0.35, op: 0.5, flatY: true });
        rings(x, z, 3.4, FIRE, 0xffe0a0, { y: 0.4 });
        const n = V.N(28);
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU + rand(-0.1, 0.1), sp = rand(7, 10);
          V.emit({ x, y: 0.5, z, vx: Math.sin(a) * sp, vy: rand(1, 3), vz: Math.cos(a) * sp, cell: i % 3 ? 'dot' : 'spark', stretch: !(i % 3) ? true : undefined,
            color: i % 3 ? 0x2a2020 : 0xffe0a0, color1: i % 3 ? 0x100808 : FIRE, size: i % 3 ? 0.25 : 0.4, life: 0.45, drag: 2.5, blend: i % 3 ? 1 : undefined });
        }
        V.burst(x, 0.4, z, { n: V.N(12), cell: 'smoke', color: 0x4a3a34, color1: 0x1a1210, speed: 4, up: 1, size: 0.9, size1: 1.8, life: 0.9, alpha: 0.4, blend: 1 });
        V.light(x, z, FIRE, 1.6, 0.4);
        V.kick(0.15);
      });
    },

    /* 增殖(分裂):頭上燒瓶倒出一顆大紅丹,打中時「啵」地裂成四顆小紅丹,各自拖著紅光去追 */
    alMultiply(G, c, m) {
      if (c.def && c.def.id !== 'multiply') return call('alMultiply', G, c, m);
      A.flask(G.p.x, G.p.z, RED, { follow: true, size: 0.9, life: 0.6 });
      m.bullets.forEach(b => {
        V.ribbon({ track: live(G, b), color: 0xa01818, hot: 0xffb0b0, w: 0.7, n: 14, life: 0.22 });
        b.onSplit = (bb, x, z) => {
          V.flash(x, 0.9, z, 0xffd0d0, 2, 0.12);
          V.glyph(x, 1.8, z, '殖', 0xffc0c0, { size: 0.9, life: 0.45, rise: 0.4 });
          V.burst(x, 0.8, z, { n: V.N(14), cell: 'drop', color: 0xffffff, color1: RED, speed: 4, up: 2, size: 0.35, life: 0.6, grav: -10, rot: 0 });
          V.burst(x, 0.8, z, { n: V.N(6), cell: 'shard', color: 0xffffff, color1: 0xffc0c0, speed: 4, up: 1.5, size: 0.3, life: 0.45, grav: -12, spin: 12, blend: 1 });
          rings(x, z, 1.2, RED, 0xffd0d0, { y: 0.6 });
          G.bullets.filter(k => k.parentB === bb).forEach(k => {
            V.ribbon({ track: live(G, k), color: RED, hot: 0xffe0e0, w: 0.35, n: 10, life: 0.2 });
            k.vfxTrail = k => { if (Math.random() < 0.4) V.emit({ x: k.x, y: 0.8, z: k.z, cell: 'glow', color: 0xff7070, size: 0.5, size1: 0.1, life: 0.25 }); };
          });
          V.kick(0.08);
        };
      });
    },

    /* 投射(二段):燒紅的酊劑穿過去在盡頭炸開 → 同一點地面裂開,噴出一道紅色火柱 */
    alProject(G, c, m) {
      call('alProject', G, c, m);
      A.flask(G.p.x, G.p.z, RED, { follow: true, size: 0.9, life: 0.6 });
      m.bullets.forEach(b => {
        V.ribbon({ track: live(G, b), color: 0xff3020, hot: 0xfff0c0, w: 0.9, n: 14, life: 0.25 });
        const old = b.vfxEnd;
        b.vfxEnd = bb => {
          if (old) old(bb);
          const x = bb.x, z = bb.z;
          A.splash(x, z, 1.6, FIRE, { map: 'scorch', mc: 0x1a0804, normal: true });
          V.tele(x, z, { r: 2.2, color: RED, dur: ArcCast.T.alProject, hold: 0.05, op: 0.7 });
          V.mark(x, z, { map: 'cracks', r: 1.6, color: 0xff5020, alpha: 0.6, life: 1.4 });
          V.later(ArcCast.T.alProject, () => {
            V.wall(x, z, { r0: 0.3, r1: 1.4, h: 4.5, color: FIRE, hot: 0xfff0c0, life: 0.55, twist: 3, spin: 6, op: 0.75 });
            V.flash(x, 1.2, z, 0xfff0c0, 3, 0.14, 'flare');
            A.ringFire(x, z, 2.2, RED, { n: 18 });
            rings(x, z, 2.2, FIRE, 0xfff0c0);
            V.glyph(x, 3, z, '投', 0xffd0a0, { size: 1.1, life: 0.5, rise: 0.6 });
            V.burst(x, 0.5, z, { n: V.N(16), cell: 'flame', color: 0xfff0b0, color1: FIRE, speed: 2, up: 9, size: 0.8, size1: 0.1, life: 0.6, rot: 0 });
            V.light(x, z, FIRE, 2.2, 0.5);
            V.kick(0.18);
            V.hitstop(0.04, 0.86);
          });
        };
      });
    },

    /* 灰錫重錘(蓄力):齒輪陣在落點越轉越快、光往中間收,然後一顆巨大的鉛錘從天砸下 */
    acPewter(G, c) {
      const pt = G._pewterPt || arcTargetPoint(G, c.aim, 4), T = ArcCast.T.alPewter;
      V.dome(G.p.x, G.p.z, { r: 1.2, color: 0xb8c4d8, life: 0.9, op: 0.55, follow: true });
      A.gear(pt.x, pt.z, { r: 2.4, life: T + 0.3, spin: 7, color: LEAD, alpha: 0.7 });
      A.gear(pt.x, pt.z, { r: 1.2, life: T + 0.3, spin: -10, color: 0xd8e0f0, alpha: 0.6 });
      V.tele(pt.x, pt.z, { r: 2.4, color: 0xb8c4d8, dur: T, hold: 0.06, op: 0.8 });
      V.aura({ life: T, every: 0.05, follow: false, x: pt.x, z: pt.z, fn: (x, z) => V.gather(x, 0.4, z, { n: V.N(5), r: 2.4, color: 0xb8c4d8, dur: 0.2, core: false }) });
      V.aura({ life: T, every: 0.03, fn: (x, z) => V.emit({ x: x + rand(-0.6, 0.6), y: 0.3, z: z + rand(-0.6, 0.6), vy: 2, cell: 'spark', color: 0xffffff, color1: 0xa8b0c0, size: 0.3, life: 0.3 }) });
      V.meteor(pt.x, pt.z, T, { h: 9, lean: 0.6, kind: 'rock', size: 1.1, color: 0x9098a8, hot: 0xe8f0ff, rockColor: 0x6a7080, trail: 1.4, land: () => {
        V.flash(pt.x, 0.8, pt.z, 0xffffff, 3.5, 0.14, 'flare');
        V.mark(pt.x, pt.z, { map: 'cracks', r: 2.6, color: 0x101218, alpha: 0.7, normal: true, life: 2.2 });
        V.debris(pt.x, 0.5, pt.z, { kind: 'rock', n: V.N(10), color: 0x6a7080, speed: 6, up: 6, size: 0.22 });
        V.burst(pt.x, 0.3, pt.z, { n: V.N(16), cell: 'smoke', color: 0x9098a8, color1: 0x404650, speed: 5, size: 1, size1: 2, life: 0.9, alpha: 0.4, flat: true });
        rings(pt.x, pt.z, 2.6, LEAD, 0xffffff);
        V.glyph(pt.x, 2.6, pt.z, '錫', 0xe8f0ff, { size: 1.2, life: 0.5, rise: 0.4 });
        V.kick(0.3);
        V.hitstop(0.07, 0.85);
      } });
    },

    /* 腐土(陷阱):丟出一瓶黑藥埋在地上,紫色的漩渦慢慢轉;有怪踩到就噗地炸開,冒出一大片黑泥與渡鴉羽毛 */
    alNigredo2(G, c, m) {
      const z = m.zones.find(q => q.cast === 'trap');
      if (!z) return;
      A.flask(G.p.x, G.p.z, PURPLE, { follow: true, size: 0.9, life: 0.5 });
      A.throwFlask(G.p.x, G.p.z, z.x, z.z, PURPLE, 0.25);
      const its = [
        V.decal(z.x, z.z, { tex: 'ring', r: z.r, r0: 0.3, color: PURPLE, life: z.life, hold: true, spin: 1.5, alpha: 0.8 }),
        V.decal(z.x, z.z, { tex: 'ink', r: z.r * 0.9, r0: 0.4, color: 0x140a20, normal: true, life: z.life, hold: true, alpha: 0.6 })
      ];
      z.vfxTick = (q, dt) => {
        if (Math.random() < dt * 6) V.emit({ x: q.x + rand(-0.7, 0.7), y: 0.1, z: q.z + rand(-0.7, 0.7), vy: rand(0.4, 1), cell: 'bubble', color: 0xffffff, color1: PURPLE, size: 0.2, size1: 0.45, life: 0.7 });
        if (Math.random() < dt * 1.5) V.glyph(q.x, 0.8, q.z, '腐', 0xd8c0ff, { size: 0.6, life: 0.6, rise: 0.5 });
      };
      z.onTrigger = q => {
        its.forEach(it => { if (it) it.life = Math.min(it.life, 0.15); });
        V.flash(q.x, 0.8, q.z, 0xd8c0ff, 2.6, 0.12);
        V.nova(q.x, 0.6, q.z, { r: 2.2, color: PURPLE, hot: 0xf0e0ff, life: 0.35 });
        rings(q.x, q.z, 2.2, PURPLE, 0xe8d8ff);
        V.burst(q.x, 0.4, q.z, { n: V.N(18), cell: 'bubble', color: 0xffffff, color1: PURPLE, speed: 4, up: 3, size: 0.4, life: 0.8, grav: -6 });
        V.burst(q.x, 0.5, q.z, { n: V.N(12), cell: 'feather', color: 0x302040, color1: 0x0a0614, speed: 4, up: 3, size: 0.5, life: 1.2, grav: 1, spin: 4, blend: 1 });
        V.kick(0.15);
        const pz = G.zones.filter(k => k !== q && k.r === 3 && Math.hypot(k.x - q.x, k.z - q.z) < 0.01 && !k._v).pop();
        if (!pz) return;
        pz._v = 1;
        V.decal(pz.x, pz.z, { tex: 'ink', r: pz.r, r0: 0.8, color: 0x140a20, normal: true, alpha: 0.7, life: pz.life, hold: true });
        V.mark(pz.x, pz.z, { map: 'swirl', r: pz.r, color: PURPLE, alpha: 0.4, life: pz.life, spin: 0.6 });
        A.bubbling(pz, PURPLE, { vapor: 0x4a3a60 });
        const t0 = pz.vfxTick;
        pz.vfxTick = (k, dt) => {
          if (t0) t0(k, dt);
          if (Math.random() < dt * 3) V.emit({ x: k.x + rand(-2.5, 2.5), y: 2, z: k.z + rand(-2.5, 2.5), vy: -1, cell: 'feather', color: 0x302040, color1: 0x0a0614, size: 0.45, life: 1.4, spin: 2, blend: 1 });
        };
      };
    },

    /* 不死鳥(穿身):整個人化成一隻火鳳穿過怪群,身後一路鳳火,衝到盡頭張翅炸開;之後腳下燃著鳳火 5 秒 */
    alRubedo3(G, c) {
      const d = G.p.dash, on = () => (G.p.dash === d && d ? { x: G.p.x, y: 1, z: G.p.z } : null);
      V.ribbon({ track: on, color: 0xff3010, hot: 0xfff0c0, w: 1.8, n: 18, life: 0.4 });
      V.halo({ track: on, color: FIRE, hot: 0xfff0c0, size: 3, layers: [[1, 0.3], [0.4, 0.8]], life: 0.5 });
      V.sprite(A.birdTex(), G.p.x, 1.4, G.p.z, { add: true, color: 0xff7030, w: 3.4, h: 2.1, life: 0.55, update: (k, dt, s, it) => {
        const p = on();
        if (p) s.position.set(p.x, 1.4, p.z);
        s.scale.y = 2.1 * (0.6 + 0.4 * Math.abs(Math.sin(k * 18)));
        it.mat.opacity = 0.9 * Math.min(1, (1 - k) / 0.3);
      } });
      V.aura({ life: 0.4, every: 0.012, track: on, fn: (x, z) => {
        V.emit({ x: x + rand(-0.5, 0.5), y: 0.4, z: z + rand(-0.5, 0.5), vy: rand(1.5, 3), cell: 'flame', color: 0xffe0a0, color1: 0xff4020, size: 1, size1: 0.1, life: 0.5, rot: 0 });
        if (Math.random() < 0.3) V.emit({ x, y: 1.2, z, vx: rand(-2, 2), vy: rand(0, 2), vz: rand(-2, 2), cell: 'feather', color: 0xfff0c0, color1: FIRE, size: 0.4, life: 0.6, spin: 5 });
      } });
      V.later(0.45, () => G.zones.filter(q => q.phoenixTrail && !q._v).forEach(q => {
        q._v = 1;
        V.mark(q.x, q.z, { map: 'scorch', r: 1, color: 0x1a0804, alpha: 0.55, normal: true, life: q.life + 0.5 });
        q.vfxTick = (qq, dt) => { if (Math.random() < dt * 12) V.emit({ x: qq.x + rand(-0.6, 0.6), y: 0.1, z: qq.z + rand(-0.6, 0.6), vy: rand(1.5, 2.5), cell: 'flame', color: 0xffe0a0, color1: 0xff4020, size: 0.7, size1: 0.05, life: 0.55, rot: 0 }); };
      }));
      if (d) {
        const old = d.end;
        d.end = () => {
          if (old) old();
          const x = G.p.x, z = G.p.z;
          V.flash(x, 1, z, 0xfff0c0, 4, 0.16, 'flare');
          V.nova(x, 0.8, z, { r: 2.6, color: FIRE, hot: 0xfff0c0, life: 0.35 });
          A.ringFire(x, z, 2.4, FIRE, { n: 22 });
          rings(x, z, 2.6, FIRE, 0xfff0c0);
          A.feathers(x, z, 18, FIRE, 6);
          V.rays(x, 1.2, z, { color: 0xffb060, size: 4, life: 0.45 });
          V.light(x, z, FIRE, 2.6, 0.6);
          V.kick(0.3);
          V.hitstop(0.08, 0.85);
        };
      }
      V.aura({ life: 5, every: 0.03, fn: (x, z) => {
        const a = rand(0, TAU);
        V.emit({ x: x + Math.sin(a) * 0.8, y: 0.3, z: z + Math.cos(a) * 0.8, vy: rand(1.5, 2.5), cell: 'flame', color: 0xffe0a0, color1: 0xff4020, size: 0.6, size1: 0.1, life: 0.5, rot: 0 });
      } });
    },

    /* 大業(二段):鉛鍊把全場的怪往你身邊拖 → 一秒後金光從天而降,全場化成金 */
    acOpus(G, c, m) {
      call('acOpus', G, c, m);
      const x = G.p.x, z = G.p.z;
      V.glyph(x, 2.8, z, '鉛', 0xd8e0f0, { size: 1.4, life: 0.7, rise: 0.3 });
      G.enemies.forEach(e => {
        if (e.spawn > 0) return;
        V.beam(e.x, 0.8, e.z, x, 0.8, z, { w: 0.25, color: LEAD, hot: 0xd8e0f0, life: 0.5, scroll: 8, op: 0.6 });
      });
      V.later(ArcCast.T.alOpus[1] + 0.02, () => {
        V.glyph(G.p.x, 3, G.p.z, '金', 0xfff0b0, { size: 1.8, life: 0.7, rise: 0.4 });
        V.flash(G.p.x, 1.5, G.p.z, 0xfff6d8, 5, 0.18, 'flare');
        V.rays(G.p.x, 1.5, G.p.z, { color: GOLD, size: 7, life: 0.6, spin: 0.5 });
        rings(G.p.x, G.p.z, 4, GOLD, 0xffffff);
        A.coins(G.p.x, G.p.z, 24, 1.6);
        V.hitstop(0.08, 0.85);
      });
    }
  });
})();
