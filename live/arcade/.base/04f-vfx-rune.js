/* ============================================
   秘儀地城 · 盧恩符文的專屬特效(v2.9.7 重做)
   ────────────────────────────────────────────
   ArcVfxSkill[fx](G, ctx, made):牌的效果(ArcFx)做完之後才叫,
   made = 這一招新生的 { bullets, zones, fx, decoys, from }。
   ArcVfxSig[fx]:這一招的招牌(命中、爆炸、地刺、斬擊、閃電的樣子),
   登記了就不再套共用的法陣與光球(見 04e2-vfx-kit.js)。
   這裡只管「長相」,不碰傷害與判定。

   盧恩的調性:北境的金與石 —— 刻在地上的符文、石碑與石刺、
   冰晶、火炬、風。每一招照「預備 → 預告 → 衝擊 → 持續 → 餘波」排。
============================================ */

const ArcVfxSkill = {};

(() => {
  const V = ArcVfx;
  const S = ArcVfxSig;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const ahead = (G, a, d) => ({ x: G.p.x + Math.sin(a) * d, z: G.p.z + Math.cos(a) * d });
  const GOLD = 0xffc23a, ICE = 0x8fdcff, FIRE = 0xff6a20, HOLY = 0xffe9a0, DARK = 0x9a5cff, WIND = 0x9ff0c0;
  const STONE = 0xa89878, MOSS = 0x6a9a48, BLOOD = 0xc0303a, FATE = 0xc0a0ff, PINK = 0xff9ad0, STORM = 0x9ab8ff;

  /* 刻在地上 / 浮在空中的一個符文 */
  const carve = (x, z, ch, color, o) => {
    o = o || {};
    V.glyph(x, o.y == null ? 0.25 : o.y, z, ch, color, { size: o.size || 1.6, life: o.life || 0.6, rise: o.rise == null ? 0.15 : o.rise });
  };

  Object.assign(ArcVfxSkill, {
    /* ═══ 物質豐盛 ═══ */
    /* 財富 ᚠ:手上聚起金光,射出一枚翻轉的金幣,命中時金幣與碎金四散 */
    goldBolt(G, c) {
      const h = ahead(G, c.aim, 0.8);
      V.gather(h.x, 0.9, h.z, { color: GOLD, n: 10, r: 1, dur: 0.12, cell: 'twinkle' });
    },
    /* 收穫 ᛃ:地上亮起一圈綠,荊棘破土圍成一圈,之後一叢叢地冒 */
    thorns(G, c, m) {
      m.zones.forEach(z => {
        V.tele(z.x, z.z, { r: z.r, color: MOSS, dur: 0.1, hold: 0.2 });
        V.later(0.08, () => {
          V.spires(z.x, z.z, { n: 9, r: z.r * 0.95, ring: true, kind: 'spire', color: 0x5a7a34, h: 1.1, w: 0.22, lean: 0.5, hold: 0.5, dustColor: 0x5a4a30 });
          V.burst(z.x, 0.2, z.z, { n: 16, cell: 'leaf', color: 0xcfff9a, color1: MOSS, speed: 3, up: 2.5, size: 0.4, life: 0.9, grav: -4, spin: 5, blend: 1 });
        });
        V.mark(z.x, z.z, { map: 'swirl', r: z.r, color: 0x3a5a22, alpha: 0.55, normal: true, life: z.life, grow: 0.3, spin: 0.3 });
      });
    },
    /* 領土 ᛟ:邊界上立起一圈石碑,罩子罩住領地 */
    ward(G, c, m) {
      m.zones.forEach(z => {
        V.tele(z.x, z.z, { r: z.r, color: GOLD, dur: 0.14, hold: 0.3 });
        V.dome(z.x, z.z, { r: z.r, color: GOLD, life: z.life, op: 0.55 });
        V.mark(z.x, z.z, { map: 'hexgrid', r: z.r, color: GOLD, alpha: 0.35, life: z.life, grow: 0.25 });
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * TAU;
          V.later(0.05 + i * 0.03, () => V.solid({ kind: 'slab', mode: 'grow', x: z.x + Math.sin(a) * z.r, y: 0, z: z.z + Math.cos(a) * z.r, ang: a,
            color: 0x9a8a6a, h: 1.3, w: 0.55, t: 0.14, hold: Math.max(0.3, z.life - 0.6), sink: 0.4 }));
        }
        carve(z.x, z.z, 'ᛟ', GOLD, { y: 2.4, size: 1.8, life: 1.1, rise: 0.5 });
      });
    },

    /* ═══ 環境挑戰 ═══ */
    /* 冰雹 ᚺ:地上先亮出落點,三塊冰晶斜斜砸下,碎成冰片、留下霜花 */
    hail(G, c, m) {
      m.fx.forEach((f, i) => {
        if (!f.mesh) return;
        const p = f.mesh.position, t = f.life;
        f.mesh.visible = false;
        V.tele(p.x, p.z, { r: 0.95, color: ICE, dur: t, hold: 0.12 });
        V.meteor(p.x, p.z, t, { h: 7, lean: 2.2, ang: c.aim + Math.PI + (i - 1) * 0.4, kind: 'shard', size: 0.55, color: ICE, hot: 0xffffff, rockColor: 0xd8f4ff, trail: 0.5, sparkle: 'snow' });
      });
    },
    /* 冰 ᛁ:一道寒冰射線瞬間貫穿,沿路結出一排冰晶 */
    iceRay(G, c, m) {
      const b = m.bullets[0];
      const L = b ? b.speed * b.life : 14;
      let d = L;
      while (d > 1 && G.blocked(G.p.x + Math.sin(c.aim) * d, G.p.z + Math.cos(c.aim) * d, 0.05)) d -= 0.5;
      const e = ahead(G, c.aim, d);
      V.gather(G.p.x + Math.sin(c.aim) * 0.7, 0.9, G.p.z + Math.cos(c.aim) * 0.7, { color: ICE, n: 8, r: 0.8, dur: 0.08, cell: 'snow' });
      V.beam(G.p.x, 0.85, G.p.z, e.x, 0.85, e.z, { w: 0.55, color: ICE, hot: 0xffffff, life: 0.38, grow: 0.06, scroll: 14 });
      V.beam(G.p.x, 0.85, G.p.z, e.x, 0.85, e.z, { w: 1.4, color: 0x3a8ac8, hot: ICE, life: 0.3, grow: 0.06, noise: 0.9 });
      const n = V.N(Math.floor(d / 1.1));
      for (let i = 1; i <= n; i++) {
        const k = i / (n + 1), px = G.p.x + (e.x - G.p.x) * k, pz = G.p.z + (e.z - G.p.z) * k;
        V.later(0.02 + k * 0.06, () => V.solid({ kind: 'shard', mode: 'grow', x: px + rand(-0.25, 0.25), y: 0, z: pz + rand(-0.25, 0.25), color: 0xbfeaff,
          h: rand(0.5, 0.9), w: 0.28, t: 0.06, hold: 0.5, sink: 0.4, rx: rand(-0.4, 0.4), rz: rand(-0.4, 0.4) }));
      }
      V.mark(e.x, e.z, { map: 'frost', r: 1, color: 0x5aa8e0, alpha: 0.6, normal: true, life: 1.2, grow: 0.1 });
    },
    /* 匱乏 ᚾ:黑紫的射線纏上目標,煙往牠身上收,頭上浮著 ᚾ,腳下地面龜裂 */
    curse(G) {
      const t = G.enemies.find(e => e._cursed && e.st && e.st.weaken && e.st.weaken.t > 4.8);
      if (!t) return;
      const alive = () => (t.hp > 0 && G.enemies.includes(t) ? t : null);
      V.gather(t.x, 0.8, t.z, { color: DARK, c0: 0xd8b8ff, n: 16, r: 2, dur: 0.22, cell: 'wisp', size: 0.6 });
      V.mark(t.x, t.z, { map: 'cracks', r: 1.1, color: 0x2a0a40, alpha: 0.7, normal: true, life: 5, grow: 0.2, track: alive });
      V.glyph(t.x, 2.0, t.z, 'ᚾ', DARK, { size: 1.1, life: 5, rise: 0, track: alive });
      V.aura({ life: 5, every: 0.12, track: alive, fn: (x, z) => {
        V.emit({ x: x + rand(-0.4, 0.4), y: 0.3, z: z + rand(-0.4, 0.4), vy: 1, cell: 'wisp', color: 0xc8a0ff, color1: DARK, size: 0.5, life: 0.7, spin: 3 });
      } });
    },
    /* 巨人 ᚦ:地上先刻出一道線,巨石之刺沿線一根根衝出 */
    spikes(G, c) {
      V.tele(G.p.x, G.p.z, { shape: 'line', ang: c.aim, w: 1.3, len: 6.6, color: 0xc89860, dur: 0.1, hold: 0.35, op: 0.7 });
      carve(G.p.x + Math.sin(c.aim) * 0.8, G.p.z + Math.cos(c.aim) * 0.8, 'ᚦ', 0xffd8a0, { size: 1.2, life: 0.5 });
    },
    /* 命運之杯 ᛈ:符文在身邊轉成一圈收攏,選中的那招接著出手 */
    random(G) {
      const list = (typeof ARC_RUNES !== 'undefined' ? ARC_RUNES : []).filter(r => r.id !== 'perthro').slice(0, 12);
      list.forEach((r, i) => {
        const a0 = i / list.length * TAU;
        V.sprite(G.glyphTex(r.glyph), G.p.x, 1, G.p.z, { w: 0.7, h: 0.7, add: true, color: FATE, life: 0.45, update: (k, dt, sp) => {
          const a = a0 + k * 5, rr = 1.8 - k * 0.6;
          sp.position.set(G.p.x + Math.sin(a) * rr, 1 + k * 0.4, G.p.z + Math.cos(a) * rr);
          sp.material.opacity = 1 - k;
        } });
      });
      V.wall(G.p.x, G.p.z, { r0: 1.8, r1: 1.2, h: 1.2, color: FATE, life: 0.45, twist: 3, spin: 6, op: 0.6 });
      V.rays(G.p.x, 1.2, G.p.z, { color: FATE, size: 3.5, life: 0.4 });
    },

    /* ═══ 行動力量 ═══ */
    /* 野牛 ᚢ:先亮出衝撞的路線,一路犁開地面衝過去,撞到底再震一下 */
    charge(G, c, m) {
      const from = m.from || G.p;
      V.tele(from.x, from.z, { shape: 'line', ang: c.aim, w: 1.4, len: 5, color: 0xffd8a0, dur: 0.06, hold: 0.25 });
      V.nova(from.x, 0.5, from.z, { r: 1.4, color: 0xe8c890, life: 0.25, flatY: 0.4 });
      V.ribbon({ track: () => (G.p.dash ? { x: G.p.x, y: 0.5, z: G.p.z } : null), color: 0xd8b080, hot: 0xfff0d0, w: 1.1, n: 12, life: 0.3 });
      const done = () => {
        V.wall(G.p.x, G.p.z, { r0: 0.3, r1: 2.2, h: 0.7, color: 0xc8a070, hot: 0xfff0d0, life: 0.4, pow: 2.5 });
        V.debris(G.p.x, 0.3, G.p.z, { n: 8, color: 0x8a7458, speed: 5, up: 5, size: 0.2 });
        V.mark(G.p.x, G.p.z, { map: 'cracks', r: 1.4, color: 0x3a2a18, alpha: 0.6, normal: true, life: 1.6 });
        V.kick(0.15);
      };
      const d = G.p.dash;
      if (d) { const old = d.end; d.end = () => { if (old) old(); try { done(); } catch (e) {} }; } else done();
    },
    /* 火炬 ᚲ:手上的火越聚越旺,射出帶著火舌的火球,炸開留下焦痕 */
    fireball(G, c) {
      const h = ahead(G, c.aim, 0.8);
      V.gather(h.x, 0.9, h.z, { color: FIRE, c0: 0xffe0a0, n: 12, r: 1.1, dur: 0.12, cell: 'flame', size: 0.5 });
      V.flash(h.x, 0.9, h.z, 0xffb060, 1.8, 0.12);
    },
    /* 保護 ᛉ:地上刻出 ᛉ,一道符文光牆升起把自己圍住 */
    aegis(G) {
      carve(G.p.x, G.p.z, 'ᛉ', HOLY, { size: 2.2, life: 0.6 });
      V.wall(G.p.x, G.p.z, { r0: 0.4, r1: 1.25, h: 2.2, color: 0xffd880, hot: 0xffffff, life: 4, grow: 0.06, follow: true, op: 0.45, bands: 1, rep: 4, scroll: 0.6, fade: 0.1, fin: 0.12 });
      V.nova(G.p.x, 0.8, G.p.z, { r: 1.6, color: 0xffc040, life: 0.3, op: 0.7 });
    },
    /* 戰神 ᛏ:舉刀蓄力,一記厚重的斬擊劈開地面,碎石往前飛 */
    slash(G, c) {
      V.gather(G.p.x, 1.1, G.p.z, { color: 0xffc060, n: 12, r: 1.4, dur: 0.1 });
      V.tele(G.p.x, G.p.z, { shape: 'cone', ang: c.aim, r: 2.9, arc: 0.95, color: 0xffc060, dur: 0.07, hold: 0.25 });
    },
    /* 太陽 ᛋ:身邊升起一圈日冕火環,地上照出一輪太陽 */
    sunAura(G, c, m) {
      m.zones.forEach(z => {
        V.wall(z.x, z.z, { r0: 0.5, r1: z.r, h: 0.9, color: 0xff9a30, hot: 0xfff0b0, life: z.life, grow: 0.06, follow: true, op: 0.7, twist: 1.5, spin: 2, rep: 8, fade: 0.15, scroll: 3 });
        V.mark(z.x, z.z, { map: 'rays', r: z.r * 1.1, color: 0xffb040, alpha: 0.5, life: z.life, spin: 1.2, grow: 0.2, track: () => G.p });
        V.rays(z.x, 1.4, z.z, { color: 0xffd070, size: 5, life: 0.4 });
      });
    },

    /* ═══ 人際溝通 ═══ */
    /* 信使 ᚨ:一道寬的風刃往前推,三條氣流拖在後面 */
    gust(G, c, m) {
      const b = m.bullets[0];
      if (!b) return;
      V.tele(G.p.x, G.p.z, { shape: 'line', ang: c.aim, w: 2, len: 7.5, color: WIND, dur: 0.06, hold: 0.15, op: 0.6 });
      const sa = c.aim + Math.PI / 2;
      [-0.7, 0, 0.7].forEach(off => {
        V.ribbon({ track: () => (b.dead ? null : { x: b.x + Math.sin(sa) * off, y: 0.6 + Math.abs(off) * 0.3, z: b.z + Math.cos(sa) * off }), color: WIND, hot: 0xf0fff6, w: 0.35, n: 16, life: 0.2 });
      });
    },
    /* 旅行 ᚱ:腳下兩道速度線一路拖著,身邊的風往後掠 */
    haste(G) {
      const t0 = G.time;
      [-0.35, 0.35].forEach(off => {
        V.ribbon({ track: () => (G.time - t0 > 3 ? null : { x: G.p.x + Math.cos(G.p.face) * off, y: 0.15, z: G.p.z - Math.sin(G.p.face) * off }), color: 0xffe0a0, hot: 0xffffff, w: 0.22, n: 16, life: 0.3 });
      });
      V.aura({ life: 3, every: 0.05, fn: (x, z) => {
        const a = G.p.face + Math.PI + rand(-0.5, 0.5);
        V.emit({ x: x + rand(-0.4, 0.4), y: rand(0.3, 1.3), z: z + rand(-0.4, 0.4), vx: Math.sin(a) * 5, vz: Math.cos(a) * 5, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xffd080, size: 0.45, life: 0.22 });
      } });
      V.nova(G.p.x, 0.6, G.p.z, { r: 1.5, color: 0xffd890, life: 0.25, flatY: 0.3 });
    },
    /* 禮物 ᚷ:金色鎖鏈甩出去勾住目標,往回一扯(長相在招牌 zap) */
    hook() {},
    /* 快樂 ᚹ:粉色的扇形光往前灑,被迷住的怪頭上冒愛心 */
    charm(G, c) {
      V.tele(G.p.x, G.p.z, { shape: 'cone', ang: c.aim, r: 6, arc: 0.6, color: PINK, dur: 0.12, hold: 0.3 });
      for (let i = 0; i < V.N(14); i++) {
        const a = c.aim + rand(-0.55, 0.55), sp = rand(5, 10);
        V.emit({ x: G.p.x, y: 0.8, z: G.p.z, vx: Math.sin(a) * sp, vy: rand(0, 1), vz: Math.cos(a) * sp, cell: 'heart', color: 0xffffff, color1: PINK, size: 0.45, life: 0.6, drag: 2.5, blend: 1 });
      }
    },
    /* 人類 ᛗ:光的輪廓從地面長出一個分身,身邊繞著微光 */
    decoy(G, c, m) {
      m.decoys.forEach(d => {
        const x = d.x, z = d.z;
        carve(x, z, 'ᛗ', 0x9be8ff, { size: 1.4, life: 0.6 });
        V.wall(x, z, { r0: 0.9, r1: 0.5, h: 2.2, color: 0x9be8ff, life: 0.6, bands: 1, rep: 3, scroll: -3, fin: 0.1 });
        V.gather(x, 0.9, z, { color: 0x9be8ff, n: 12, r: 1.3, dur: 0.2, cell: 'twinkle' });
        V.aura({ life: d.t || 3, every: 0.1, track: () => (d.hp > 0 && d.t > 0 && G.decoys.includes(d) ? d : null), fn: (px, pz) => {
          const a = rand(0, TAU);
          V.emit({ x: px + Math.sin(a) * 0.5, y: rand(0.2, 1.2), z: pz + Math.cos(a) * 0.5, vy: 0.8, cell: 'twinkle', color: 0xffffff, color1: 0x9be8ff, size: 0.3, life: 0.6 });
        } });
      });
    },

    /* ═══ 靈性循環 ═══ */
    /* 紅豆杉 ᛇ:血色的符文把一點生命收進來,化成一張新牌往上飛 */
    sacrifice(G) {
      carve(G.p.x, G.p.z, 'ᛇ', BLOOD, { size: 1.6, life: 0.5 });
      V.gather(G.p.x, 0.8, G.p.z, { color: BLOOD, c0: 0xff9090, n: 16, r: 1.6, dur: 0.2, cell: 'drop', size: 0.35 });
      V.later(0.2, () => {
        V.sprite(V.tex('glow'), G.p.x, 1, G.p.z, { w: 0.6, h: 0.9, add: true, color: 0xffd0a0, life: 0.45, update: (k, dt, s) => {
          s.position.set(G.p.x, 1 + k * 1.8, G.p.z); s.scale.set(0.6 * (1 - k * 0.5), 0.9 * (1 - k * 0.5), 1); s.material.opacity = 1 - k;
        } });
        V.burst(G.p.x, 1, G.p.z, { n: 10, cell: 'leaf', color: 0xff8080, color1: 0x601020, speed: 2.5, up: 1.5, size: 0.35, life: 0.7, spin: 6, blend: 1 });
      });
    },
    /* 馬 ᛖ:身影化成一道紫光衝過去,原地留下殘影 */
    blink(G, c, m) {
      const from = m.from || G.p;
      V.beam(from.x, 0.8, from.z, G.p.x, 0.8, G.p.z, { w: 1.2, color: 0xb890f0, hot: 0xffffff, life: 0.3, scroll: -12 });
      V.sprite(V.tex('glow'), from.x, 0.8, from.z, { w: 1.2, h: 1.8, add: true, color: 0xc9a2f0, life: 0.45, update: (k, dt, s) => { s.material.opacity = 0.8 * (1 - k); s.scale.set(1.2 * (1 - k * 0.6), 1.8, 1); } });
      V.nova(G.p.x, 0.7, G.p.z, { r: 1.6, color: 0xc9a2f0, life: 0.3, flatY: 0.5 });
      V.mark(G.p.x, G.p.z, { map: 'rays', r: 1.3, color: 0xc9a2f0, alpha: 0.6, life: 0.6 });
      carve(G.p.x, G.p.z, 'ᛖ', 0xe0c8ff, { size: 1.2, life: 0.45, y: 1.8, rise: 0.4 });
    },
    /* 樺樹 ᛒ:一圈白樺嫩枝從腳邊長出,綠葉沿著身體往上捲 */
    heal(G) {
      V.spires(G.p.x, G.p.z, { n: 7, r: 1.1, ring: true, kind: 'shard', color: 0xe8f0d8, h: 0.9, w: 0.2, lean: 0.25, hold: 0.5, dust: false, stagger: 0.03 });
      V.wall(G.p.x, G.p.z, { r0: 1.1, r1: 0.6, h: 2.4, color: 0x9fe07a, hot: 0xf0ffe0, life: 0.8, twist: 2, spin: 3, follow: true, op: 0.6 });
      let a = 0;
      V.aura({ life: 0.8, every: 0.02, fn: (x, z) => {
        a += 0.45;
        for (let k = 0; k < 2; k++) {
          const aa = a + k * Math.PI;
          V.emit({ x: x + Math.sin(aa) * 0.8, y: 0.1, z: z + Math.cos(aa) * 0.8, vx: Math.cos(aa) * 0.7, vy: 3, vz: -Math.sin(aa) * 0.7, cell: 'leaf', color: 0xf0ffe0, color1: 0x7ac050, size: 0.36, life: 0.8, spin: 4, blend: 1 });
        }
      } });
    },
    /* 黎明 ᛞ:地平線般的一圈金光往外推開,身上的黑煙散掉 */
    cleanse(G) {
      V.wall(G.p.x, G.p.z, { r0: 0.4, r1: 2.4, h: 0.6, color: 0xffd890, hot: 0xffffff, life: 0.55, pow: 2 });
      V.rays(G.p.x, 1.1, G.p.z, { color: 0xfff0c0, size: 5, life: 0.5, spin: 0.6 });
      V.burst(G.p.x, 0.8, G.p.z, { n: 10, cell: 'smoke', color: 0x504060, speed: 3, up: 0.5, size: 0.6, size1: 1.4, life: 0.5, alpha: 0.4, blend: 1, drag: 2 });
      carve(G.p.x, G.p.z, 'ᛞ', 0xfff0c0, { size: 1.4, life: 0.6, y: 2, rise: 0.4 });
    },

    /* ═══ 組合技 ═══ */
    /* 金幣雨:頭上一片金色的雲,金幣一枚枚砸下來彈開 */
    goldRain(G, c, m) {
      m.zones.forEach(z => {
        V.tele(z.x, z.z, { r: z.r, color: GOLD, dur: 0.14, hold: 0.2 });
        V.mark(z.x, z.z, { map: 'rays', r: z.r, color: GOLD, alpha: 0.35, life: z.life, spin: 0.4 });
      });
    },
    /* 財富領域:金幣立成一圈籬笆,罩子上浮著 ᚠ ᛟ */
    wealthField(G, c, m) {
      m.zones.forEach(z => {
        V.tele(z.x, z.z, { r: z.r, color: GOLD, dur: 0.16, hold: 0.3 });
        V.dome(z.x, z.z, { r: z.r, color: GOLD, life: z.life, op: 0.5 });
        V.mark(z.x, z.z, { map: 'hexgrid', r: z.r, color: 0xffd060, alpha: 0.4, life: z.life, grow: 0.3, spin: -0.2 });
        const n = V.N(12);
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU;
          V.later(i * 0.02, () => V.solid({ kind: 'coin', mode: 'grow', x: z.x + Math.sin(a) * z.r, y: 0, z: z.z + Math.cos(a) * z.r, ang: a + Math.PI / 2, color: 0xffc940, h: 0.9, w: 0.9, t: 0.12, hold: Math.max(0.3, z.life - 0.5), sink: 0.4 }));
        }
        carve(z.x - 0.6, z.z, 'ᚠ', GOLD, { y: 2.5, size: 1.4, life: 1.2, rise: 0.4 });
        carve(z.x + 0.6, z.z, 'ᛟ', GOLD, { y: 2.5, size: 1.4, life: 1.2, rise: 0.4 });
      });
    },
    /* 大地的絕對領地(大招):大地聚力,整圈石牆與巨刺一口氣衝出,地面裂開 */
    earthDomain(G) {
      const x = G.p.x, z = G.p.z;
      V.gather(x, 0.6, z, { color: 0xd8b060, n: 24, r: 3, dur: 0.14, cell: 'smoke', size: 0.6 });
      V.tele(x, z, { r: 5.5, color: 0xd89030, dur: 0.12, hold: 0.4, op: 0.6 });
      carve(x, z, 'ᛟ', 0xffd880, { size: 3, life: 0.9, y: 0.3, rise: 0 });
      V.later(0.1, () => {
        const n = V.N(14);
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU;
          V.solid({ kind: 'slab', mode: 'grow', x: x + Math.sin(a) * 5.3, y: 0, z: z + Math.cos(a) * 5.3, ang: a, color: 0x8a7a5a, h: 1.8, w: 1.3, t: 0.12, hold: 1.2, sink: 0.5 });
        }
        V.wall(x, z, { r0: 0.5, r1: 5.6, h: 1.4, color: 0xb08040, hot: 0xffe0a0, life: 0.6, pow: 2.2, twist: 1, op: 0.6 });
        V.mark(x, z, { map: 'cracks', r: 5, color: 0x2a1c0c, alpha: 0.75, normal: true, life: 3, grow: 0.15 });
        V.mark(x, z, { map: 'cracks', r: 4.6, color: 0xffb040, alpha: 0.55, life: 1.2, grow: 0.15, rot: 0.4 });
        V.debris(x, 0.4, z, { n: 22, color: 0x8a7458, speed: 7, up: 7, size: 0.28 });
        V.rays(x, 1, z, { color: 0xffc060, size: 7, life: 0.45, op: 0.6 });
        V.light(x, z, 0xffc060, 3, 0.8);
        V.kick(0.4);
        V.hitstop(0.1, 0.9);
      });
    },
    /* 絕對零度:冷氣往一點收縮,冰晶叢瞬間凍起,地上一大片霜花 */
    absZero(G, c) {
      const pt = arcTargetPoint(G, c.aim, 3);
      V.gather(pt.x, 0.6, pt.z, { color: ICE, n: 20, r: 3.2, dur: 0.14, cell: 'snow', size: 0.45 });
      V.tele(pt.x, pt.z, { r: 2.9, color: ICE, dur: 0.12, hold: 0.3 });
      V.later(0.1, () => {
        V.spires(pt.x, pt.z, { n: 14, r: 2.6, kind: 'shard', color: 0xbfeaff, h: 1.4, w: 0.5, lean: 0.55, hold: 1.6, sink: 0.4, dustColor: 0xd8f4ff });
        V.spires(pt.x, pt.z, { n: 3, r: 0.4, kind: 'shard', color: 0xe8f8ff, h: 2.6, w: 0.8, lean: 0.2, hold: 1.6, sink: 0.4, dust: false });
        V.mark(pt.x, pt.z, { map: 'frost', r: 3.2, color: 0x5aa8e0, alpha: 0.6, normal: true, life: 2.4, grow: 0.12 });
        V.nova(pt.x, 0.5, pt.z, { r: 3.2, color: 0x4aa0e0, life: 0.35, flatY: 0.45, op: 0.7 });
        V.burst(pt.x, 0.4, pt.z, { n: 14, cell: 'smoke', color: 0xe0f6ff, speed: 3, up: 0.4, size: 1.2, size1: 2.4, life: 1.2, alpha: 0.35, drag: 2 });
        V.light(pt.x, pt.z, 0x80d4ff, 2, 0.5);
        V.hitstop(0.06);
      });
    },
    /* 地刺冰霜:先亮出一條線,冰錐一路從地底刺出,沿路結霜 */
    frostSpike(G, c) {
      V.tele(G.p.x, G.p.z, { shape: 'line', ang: c.aim, w: 1.3, len: 7.4, color: ICE, dur: 0.1, hold: 0.35 });
    },
    /* 末日寒冬暴風雪(大招):冰霜漩渦捲起,雪片斜斜掃過整片地 */
    blizzard(G, c, m) {
      m.zones.forEach(z => {
        V.tele(z.x, z.z, { r: z.r, color: ICE, dur: 0.15, hold: 0.3 });
        V.wall(z.x, z.z, { r0: z.r * 0.3, r1: z.r, h: 3.2, top: 1.35, color: 0x9ad8ff, hot: 0xffffff, life: z.life, grow: 0.08, twist: 3, spin: 2.2, rep: 7, scroll: 1.5, op: 0.45, fade: 0.12, fin: 0.2 });
        V.mark(z.x, z.z, { map: 'frost', r: z.r, color: 0x5aa8e0, alpha: 0.45, normal: true, life: z.life, grow: 0.5 });
        V.later(0.15, () => { V.spires(z.x, z.z, { n: 10, r: z.r * 0.9, kind: 'shard', color: 0xcff0ff, h: 1, w: 0.35, lean: 0.4, hold: 1, dust: false }); V.kick(0.25); });
        V.light(z.x, z.z, 0x80c8ff, 2, 1);
      });
    },
    /* 命運突刺暴劫(大招):八道命運之線同時亮起,紫水晶沿線爆出 */
    fateSpikes(G) {
      const x = G.p.x, z = G.p.z;
      for (let i = 0; i < 8; i++) V.tele(x, z, { shape: 'line', ang: i / 8 * TAU, w: 0.9, len: 6.6, color: 0x8a60e0, dur: 0.1, hold: 0.3, op: 0.45 });
      V.gather(x, 1, z, { color: FATE, n: 20, r: 2.5, dur: 0.12 });
      (typeof ARC_RUNES !== 'undefined' ? ARC_RUNES : []).slice(0, 8).forEach((r, i) => {
        const a = i / 8 * TAU;
        V.glyph(x + Math.sin(a) * 1.6, 1.6, z + Math.cos(a) * 1.6, r.glyph, 0x9a70ff, { size: 0.8, life: 0.9, rise: 0.6 });
      });
      V.later(0.1, () => { V.rays(x, 1.2, z, { color: 0x9a70ff, size: 6, life: 0.4, op: 0.6 }); V.light(x, z, 0xb090ff, 2.5, 0.6); V.hitstop(0.08); });
    },
    /* 烈火戰車:火輪拖著長長的火焰衝過去,兩道車轍一路燃燒 */
    fireChariot(G, c, m) {
      const from = m.from || G.p;
      V.tele(from.x, from.z, { shape: 'line', ang: c.aim, w: 1.6, len: 6.5, color: FIRE, dur: 0.06, hold: 0.25 });
      V.gather(from.x, 0.7, from.z, { color: FIRE, n: 14, r: 1.2, dur: 0.08, cell: 'flame', size: 0.5 });
      V.ribbon({ track: () => (G.p.dash ? { x: G.p.x, y: 0.6, z: G.p.z } : null), color: FIRE, hot: 0xffe0a0, w: 1.4, n: 14, life: 0.35 });
      const s = c.aim + Math.PI / 2;
      V.aura({ life: 0.6, every: 0.02, fn: (x, z) => {
        if (!G.p.dash) return;
        [-0.55, 0.55].forEach(o => V.emit({ x: x + Math.sin(s) * o, y: 0.15, z: z + Math.cos(s) * o, vx: -Math.sin(c.aim) * 4 + rand(-1, 1), vy: rand(1, 3), vz: -Math.cos(c.aim) * 4 + rand(-1, 1),
          cell: 'spark', stretch: true, color: 0xffffff, color1: FIRE, size: 0.4, life: 0.3, grav: -6 }));
      } });
    },
    /* 曜日護盾:身上一圈日光護罩,頭頂一顆小太陽;同時一道日焰往外炸開 */
    sunShield(G) {
      V.wall(G.p.x, G.p.z, { r0: 0.9, r1: 1, h: 2, color: 0xffc040, hot: 0xffffff, life: 6, follow: true, op: 0.35, bands: 1, rep: 5, scroll: 0.8, fade: 0.08, fin: 0.15 });
      V.sprite(V.ktex('rays'), G.p.x, 2.4, G.p.z, { w: 1.6, h: 1.6, add: true, color: 0xffe080, life: 6, update: (k, dt, s) => { s.position.set(G.p.x, 2.4, G.p.z); s.material.rotation += dt * 1.5; s.material.opacity = Math.min(1, (1 - k) * 8) * 0.8; } });
    },
    /* 諸神黃昏‧曜日斬(大招):背後升起巨大的 ᛏ,一刀燒穿整片扇形,火柱沿刀路爆起 */
    ragnarok(G, c) {
      const x = G.p.x, z = G.p.z;
      V.gather(x, 1.2, z, { color: FIRE, c0: 0xffc060, n: 24, r: 2.6, dur: 0.12, cell: 'flame', size: 0.6, core: false });
      V.glyph(x - Math.sin(c.aim) * 1.2, 3, z - Math.cos(c.aim) * 1.2, 'ᛏ', 0xffb040, { size: 3.4, life: 1.1, rise: 0.8 });
      V.tele(x, z, { shape: 'cone', ang: c.aim, r: 5.6, arc: 1.2, color: 0xe04010, dur: 0.08, hold: 0.5, op: 0.7 });
      V.later(0.06, () => {
        for (let i = 0; i < V.N(9); i++) {
          const a = c.aim + (i / 8 - 0.5) * 2.1, d = rand(2, 5.2), px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
          V.later(i * 0.015, () => {
            V.wall(px, pz, { r0: 0.2, r1: 0.7, h: 2.6, color: FIRE, hot: 0xfff0b0, life: 0.6, twist: 2, scroll: 4, rise: 0.25 });
            V.mark(px, pz, { map: 'scorch', r: 1.1, color: 0x1a0a04, alpha: 0.7, normal: true, life: 2.5 });
          });
        }
        V.debris(x + Math.sin(c.aim) * 3, 0.3, z + Math.cos(c.aim) * 3, { n: 14, ang: c.aim, spread: 1.6, color: 0xff7a20, speed: 7, up: 6, size: 0.22 });
        V.rays(x + Math.sin(c.aim) * 2.5, 1, z + Math.cos(c.aim) * 2.5, { color: 0xff8030, size: 7, life: 0.45, op: 0.6 });
        V.light(x + Math.sin(c.aim) * 3, z + Math.cos(c.aim) * 3, 0xff6a20, 2, 0.8);
        V.kick(0.5);
        V.hitstop(0.12, 0.95);
      });
    },
    /* 戰神狂暴怒火(大招):一聲怒吼,紅色的氣浪炸開,全身冒怒焰 6 秒 */
    berserk(G) {
      V.wall(G.p.x, G.p.z, { r0: 0.4, r1: 1.2, h: 3.2, color: 0xff3020, hot: 0xffc0a0, life: 0.7, twist: 2.5, spin: 4, follow: true });
      V.aura({ life: 6, every: 0.03, fn: (x, z) => {
        const a = rand(0, TAU);
        V.emit({ x: x + Math.sin(a) * 0.55, y: rand(0.1, 0.6), z: z + Math.cos(a) * 0.55, vy: rand(1.8, 3), cell: 'flame', rot: 0, color: 0xff7040, color1: 0x900808, size: rand(0.5, 0.9), size1: 0.05, life: 0.5, blend: 1 });
      } });
      V.hitstop(0.08, 0.9);
      V.kick(0.25);
    },
    /* 風之軌跡:身邊捲起一圈綠色旋風,每半秒往外颳一次 */
    windTrail(G) {
      V.aura({ life: 4, every: 0.025, fn: (x, z) => {
        const a = G.time * 9 + rand(0, 0.4);
        V.emit({ x: x + Math.sin(a) * 1.6, y: rand(0.2, 1.2), z: z + Math.cos(a) * 1.6, vx: Math.cos(a) * 4, vz: -Math.sin(a) * 4, vy: 0.6, cell: 'wisp', color: 0xffffff, color1: WIND, size: 0.9, life: 0.35, spin: -8 });
      } });
    },
    /* 連鎖風暴交響曲(大招):頭上雷雲翻騰,天雷先劈到第一隻,再一隻接一隻跳 */
    stormSym(G) {
      const x = G.p.x, z = G.p.z;
      V.mark(x, z, { map: 'swirl', r: 6, color: 0x20243a, alpha: 0.4, normal: true, life: 1.4, grow: 0.3, spin: 1.5, fin: 0.15 });
      V.gather(x, 1, z, { color: STORM, n: 16, r: 2, dur: 0.12 });
    },
    /* 巨人的枷鎖:石刺一路冒出,一根根之間拉起鎖鏈 */
    giantChain(G, c) {
      V.tele(G.p.x, G.p.z, { shape: 'line', ang: c.aim, w: 1.3, len: 7.4, color: 0xb8a070, dur: 0.1, hold: 0.35 });
      const pts = [];
      for (let i = 0; i < 8; i++) pts.push(ahead(G, c.aim, 1 + i * 0.8));
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        V.later(i * 0.05 + 0.04, () => V.beam(a.x, 0.9, a.z, b.x, 0.9, b.z, { w: 0.18, color: 0x9a9080, hot: 0xfff0c0, life: 0.7, noise: 0, scroll: 0 }));
      }
    },
    /* 歡愉的饋贈:粉色緞帶一條條把怪捲到身前,綁成一個蝴蝶結 */
    joyGift(G, c) {
      V.tele(G.p.x, G.p.z, { shape: 'cone', ang: c.aim, r: 7, arc: 0.9, color: PINK, dur: 0.1, hold: 0.25, op: 0.7 });
    },
    /* 破曉輪迴:先把一點生命收進來,再化成金光往外炸開 */
    dawnCycle(G) {
      V.gather(G.p.x, 0.8, G.p.z, { color: BLOOD, c0: 0xffa0a0, n: 14, r: 1.6, dur: 0.16, cell: 'drop' });
      carve(G.p.x, G.p.z, 'ᛞ', 0xffd0a0, { size: 2, life: 0.7 });
    },
    /* 白馬躍遷:白光衝過去,羽毛落下,落地一記踏地 */
    whiteHorse(G, c, m) {
      const from = m.from || G.p;
      V.beam(from.x, 0.8, from.z, G.p.x, 0.8, G.p.z, { w: 1.4, color: 0xf0f4ff, hot: 0xffffff, life: 0.35, scroll: -12 });
      V.burst(G.p.x, 1.2, G.p.z, { n: 14, cell: 'feather', color: 0xffffff, color1: 0xe0e8ff, speed: 3, up: 1.6, size: 0.45, life: 1, grav: -1.5, spin: 3, blend: 1, drag: 1.5 });
    },
    /* 世界樹之涅槃(大招):腳下長出光的世界樹,枝葉往外開,每隻怪身上都落下一道聖光 */
    nirvana(G) {
      const x = G.p.x, z = G.p.z;
      V.gather(x, 1, z, { color: 0xc8ffb0, n: 26, r: 3, dur: 0.14, cell: 'leaf', size: 0.45 });
      V.later(0.1, () => {
        V.wall(x, z, { r0: 0.9, r1: 0.7, h: 11, color: 0x7ad050, hot: 0xf0ffd0, life: 1.6, twist: 1.5, scroll: 2.5, fin: 0.15, op: 0.55 });
        V.wall(x, z, { r0: 0.5, r1: 10, h: 1.2, color: 0x9ad070, hot: 0xf0ffd0, life: 0.8, pow: 2.4, op: 0.5 });
        V.spires(x, z, { n: 10, r: 2, ring: true, kind: 'shard', color: 0xd8ffc8, h: 1.6, w: 0.3, lean: 0.6, hold: 0.8, dust: false });
        V.rays(x, 3, z, { color: 0x9ad070, size: 7, life: 0.7, spin: 0.4, op: 0.35 });
        V.mark(x, z, { map: 'swirl', r: 4, color: 0x4a8a30, alpha: 0.5, normal: true, life: 2, grow: 0.4, spin: 0.5 });
        let a = 0;
        V.aura({ life: 1.2, every: 0.016, follow: false, x, z, fn: (px, pz) => {
          a += 0.5;
          for (let k = 0; k < 3; k++) {
            const aa = a + k * TAU / 3;
            V.emit({ x: px + Math.sin(aa) * 1.2, y: 0.2, z: pz + Math.cos(aa) * 1.2, vx: Math.cos(aa) * 1.5, vy: 6, vz: -Math.sin(aa) * 1.5, cell: 'leaf', color: 0xf0ffe0, color1: 0x7ac050, size: 0.5, life: 1, spin: 4, blend: 1 });
          }
        } });
        V.light(x, z, 0xc8f0a0, 2.2, 1.2);
        V.hitstop(0.1, 0.9);
      });
    }
  });

  /* ═════════ 招牌:命中、爆炸、地刺、斬擊、閃電的樣子 ═════════ */
  /* 碎屑型的命中:o: color hot cell n speed up grav spin blend,kind/kn/kc/ks 帶實體碎塊 */
  const chip = (e, o) => {
    V.emit({ x: e.x, y: 0.8, z: e.z, cell: 'glow', color: o.color, size: 1.1, size1: 1.9, life: 0.16, alpha: 0.85 });
    const cell = o.cell || 'spark';
    V.burst(e.x, 0.8, e.z, { n: o.n || 7, cell, stretch: cell === 'spark', color: o.hot == null ? 0xffffff : o.hot, color1: o.color, speed: o.speed || 6, up: o.up == null ? 0.6 : o.up,
      size: o.size || 0.45, size1: 0.08, life: o.life || 0.32, drag: 3, grav: o.grav == null ? -6 : o.grav, spin: o.spin || 0, blend: o.blend ? 1 : 0 });
    if (o.kind) V.debris(e.x, 0.7, e.z, { kind: o.kind, n: o.kn || 3, color: o.kc == null ? o.color : o.kc, speed: 3.5, up: 4, size: o.ks || 0.16, life: 0.7 });
  };
  /* 火球的爆炸(子彈結束與 G.puff 都會叫到,同一幀只炸一次) */
  let lastBoom = -1;
  const fireBoom = (x, z) => {
    const now = V.G ? V.G.time : 0;
    if (Math.abs(now - lastBoom) < 0.02) return;
    lastBoom = now;
    V.nova(x, 0.6, z, { r: 1.7, color: FIRE, hot: 0xfff0b0, life: 0.3 });
    V.rays(x, 0.8, z, { color: 0xffa040, size: 3.6, life: 0.28 });
    V.burst(x, 0.6, z, { n: 12, cell: 'flame', rot: 0, color: 0xffd060, color1: 0xd8380c, speed: 4, up: 1.4, size: 0.9, size1: 0.1, life: 0.45, grav: 2, blend: 1 });
    V.burst(x, 0.7, z, { n: 6, cell: 'flame', rot: 0, color: 0xffffff, color1: 0xffa040, speed: 2.5, up: 1.4, size: 0.6, size1: 0.1, life: 0.3, grav: 2 });
    V.debris(x, 0.5, z, { n: 5, color: 0xff6a20, speed: 4, up: 5, size: 0.14, life: 0.8 });
    V.burst(x, 0.5, z, { n: 4, cell: 'smoke', color: 0x3a2418, speed: 0.8, up: 1.5, size: 1.1, size1: 2, life: 1, alpha: 0.45, blend: 1, grav: 0.6 });
    V.mark(x, z, { map: 'scorch', r: 1.2, color: 0x140804, alpha: 0.7, normal: true, life: 2.5 });
    V.light(x, z, 0xff7a30, 1.5, 0.35);
  };

  Object.assign(S, {
    goldBolt: {
      orb: { color: GOLD, hot: 0xfff6c8, halo: 1.6, core: 0.5, model: { kind: 'coin', size: 0.75, w: 1, len: 1 }, ribbon: { w: 0.4 },
        trail: (b) => V.emit({ x: b.x, y: 0.8, z: b.z, vx: rand(-1, 1), vy: rand(0, 1.5), vz: rand(-1, 1), cell: 'twinkle', color: 0xffffff, color1: GOLD, size: 0.32, size1: 0.05, life: 0.45 }),
        end: (b) => { V.debris(b.x, 0.8, b.z, { kind: 'coin', n: 5, color: 0xffc940, speed: 3, up: 5, size: 0.2, life: 1 }); V.rays(b.x, 0.8, b.z, { color: GOLD, size: 2.4, life: 0.25 }); } },
      hit: (e) => chip(e, { color: GOLD, hot: 0xfff6c8, cell: 'twinkle', n: 8, kind: 'coin', kn: 2, kc: 0xffc940 })
    },
    thorns: {
      zone: { circle: false, tick: (z, dt) => { if (Math.random() < dt * 6) { const a = rand(0, TAU), d = Math.sqrt(Math.random()) * z.r; V.emit({ x: z.x + Math.sin(a) * d, y: 0.1, z: z.z + Math.cos(a) * d, vy: rand(0.8, 1.6), cell: 'leaf', color: 0xd8ffa8, color1: 0x5aa040, size: 0.32, life: 1, spin: 3, blend: 1 }); } } },
      spike: (x, z) => { V.spires(x, z, { n: 3, r: 0.35, kind: 'spire', color: 0x4a6a2a, h: 0.9, w: 0.16, lean: 0.5, hold: 0.25, dust: false }); V.burst(x, 0.3, z, { n: 3, cell: 'leaf', color: 0xcfff9a, color1: MOSS, speed: 2, up: 2, size: 0.3, life: 0.6, grav: -4, spin: 5, blend: 1 }); },
      hit: (e) => chip(e, { color: 0x7ab040, hot: 0xe0ffc0, cell: 'leaf', blend: true, n: 5, speed: 3, spin: 6 })
    },
    ward: { zone: { circle: false } },
    hail: {
      puff: (x, z, color, size) => {
        const r = (size || 1.4) * 0.65;
        V.debris(x, 0.5, z, { kind: 'shard', n: 6, color: 0xd8f4ff, speed: 4.5, up: 4, size: 0.18 });
        V.mark(x, z, { map: 'frost', r: r * 1.2, color: 0x5aa8e0, alpha: 0.6, normal: true, life: 1.6, grow: 0.08 });
        V.nova(x, 0.3, z, { r: r * 1.3, color: ICE, life: 0.25, flatY: 0.35 });
        V.burst(x, 0.3, z, { n: 5, cell: 'smoke', color: 0xd8f4ff, speed: 1.6, size: 0.8, size1: 1.6, life: 0.7, alpha: 0.35, flat: true });
        V.kick(0.08);
      },
      hit: (e) => chip(e, { color: ICE, cell: 'shard', n: 6, speed: 4, grav: -12, spin: 10, blend: true })
    },
    iceRay: {
      orb: { color: ICE, halo: 1.2, core: 0.5 },
      hit: (e) => {
        chip(e, { color: ICE, cell: 'snow', n: 5, speed: 3, spin: 6 });
        V.spires(e.x, e.z, { n: 3, r: 0.4, kind: 'shard', color: 0xcfefff, h: 0.7, w: 0.22, lean: 0.4, hold: 0.6, dust: false });
      }
    },
    curse: {
      zap: (x1, y1, z1, x2, y2, z2) => {
        V.beam(x1, y1, z1, x2, y2, z2, { w: 0.3, color: DARK, hot: 0xe0c8ff, life: 0.45, grow: 0.1, scroll: -8, noise: 0.9 });
        V.beam(x1, y1, z1, x2, y2, z2, { w: 0.9, color: 0x3a1460, hot: DARK, life: 0.35, grow: 0.1, noise: 1 });
      },
      puff: (x, z) => V.nova(x, 0.6, z, { r: 1.4, color: DARK, life: 0.3 }),
      hit: (e) => { chip(e, { color: DARK, hot: 0xe8d8ff, cell: 'wisp', n: 5, speed: 2, grav: 0, spin: 4 }); V.rays(e.x, 0.9, e.z, { color: DARK, size: 2.2, life: 0.3 }); }
    },
    spikes: {
      spike: (x, z) => {
        V.spires(x, z, { n: 3, r: 0.45, kind: 'spire', color: 0x8a7a62, h: 1.4, w: 0.62, lean: 0.3, hold: 0.35, dustColor: 0x7a6a50 });
        V.mark(x, z, { map: 'cracks', r: 0.9, color: 0x2a2014, alpha: 0.6, normal: true, life: 1.4 });
        V.debris(x, 0.3, z, { n: 3, color: 0x8a7a60, speed: 2.5, up: 4, size: 0.14 });
      },
      hit: (e) => chip(e, { color: 0xd8c0a0, cell: 'dot', n: 6, kind: 'rock', kn: 3, kc: 0x8a7a60 })
    },
    random: {},
    charge: {
      puff: (x, z) => {
        V.burst(x, 0.25, z, { n: 3, cell: 'smoke', color: 0x8a7458, speed: 1.4, up: 0.6, size: 0.7, size1: 1.5, life: 0.6, alpha: 0.5, blend: 1, drag: 2 });
        V.debris(x, 0.2, z, { n: 1, color: 0x8a7458, speed: 2, up: 3, size: 0.12 });
      },
      hit: (e) => { chip(e, { color: 0xffd8a0, cell: 'spark', n: 9, speed: 8, kind: 'rock', kn: 2, kc: 0x8a7458 }); V.nova(e.x, 0.7, e.z, { r: 1, color: 0xffe0b0, life: 0.18 }); V.hitstop(0.05, 0.8); }
    },
    fireball: {
      orb: { color: FIRE, hot: 0xffe6a0, halo: 2.2, core: 0.8, ribbon: { w: 0.8 }, pulse: 18,
        trail: (b) => { if (Math.random() < 0.7) V.emit({ x: b.x + rand(-0.15, 0.15), y: 0.8, z: b.z + rand(-0.15, 0.15), vx: -b.vx * 0.08, vy: rand(1, 2), vz: -b.vz * 0.08, cell: 'flame', rot: 0, color: 0xffc040, color1: 0xc8300a, size: 0.8, size1: 0.1, life: 0.35, blend: 1 }); },
        end: (b) => fireBoom(b.x, b.z) },
      puff: (x, z) => fireBoom(x, z),
      hit: (e) => chip(e, { color: FIRE, hot: 0xffe6a0, cell: 'flame', n: 6, speed: 3, up: 1.4, grav: 3 })
    },
    aegis: {},
    slash: {
      slash: (o) => {
        V.slashBase(Object.assign({}, o, { color: 0xffb040, hot: 0xffffff, thick: 0.55, r: o.r * 1.05, dur: 0.1, life: 0.42, y: 0.8, tilt: 0.15 }));
        V.slashBase(Object.assign({}, o, { color: 0xff8a20, hot: 0xffe0a0, thick: 0.3, r: o.r * 0.8, dur: 0.12, life: 0.35, y: 0.4, sparks: false }));
        const cx = o.x + Math.sin(o.ang) * o.r * 0.7, cz = o.z + Math.cos(o.ang) * o.r * 0.7;
        V.mark(cx, cz, { map: 'cracks', r: 1.6, color: 0x2a1c0c, alpha: 0.6, normal: true, life: 1.6 });
        V.debris(cx, 0.3, cz, { n: 7, ang: o.ang, spread: 1.4, color: 0x8a7a60, speed: 5, up: 4, size: 0.16 });
        V.rays(cx, 0.9, cz, { color: 0xffd080, size: 3.5, life: 0.25 });
        V.kick(0.18);
      },
      hit: (e) => { chip(e, { color: 0xffc060, cell: 'spark', n: 10, speed: 9 }); V.hitstop(0.06, 0.85); }
    },
    sunAura: {
      zone: { circle: false, tick: (z, dt) => { if (Math.random() < dt * 14) { const a = rand(0, TAU); V.emit({ x: z.x + Math.sin(a) * z.r, y: 0.15, z: z.z + Math.cos(a) * z.r, vy: rand(1.5, 2.6), cell: 'flame', rot: 0, color: 0xffb030, color1: 0xd84010, size: 0.6, size1: 0.05, life: 0.5, blend: 1 }); } } },
      hit: (e) => { V.rays(e.x, 0.9, e.z, { color: 0xffc040, size: 1.8, life: 0.22 }); chip(e, { color: 0xffa040, cell: 'flame', n: 3, speed: 2, up: 1.5, grav: 2 }); }
    },
    gust: {
      orb: { color: WIND, halo: 2.4, core: 0.4, trail: (b) => { if (Math.random() < 0.6) V.emit({ x: b.x + rand(-0.6, 0.6), y: rand(0.3, 1.2), z: b.z + rand(-0.6, 0.6), vx: b.vx * 0.3, vz: b.vz * 0.3, cell: 'wisp', color: 0xffffff, color1: WIND, size: 0.8, life: 0.3, spin: 8 }); } },
      hit: (e) => { chip(e, { color: WIND, cell: 'leaf', n: 6, speed: 4, spin: 8, blend: true, grav: -2 }); V.wall(e.x, e.z, { r0: 0.2, r1: 0.9, h: 1.2, color: WIND, life: 0.3, twist: 3, spin: 10, op: 0.6 }); }
    },
    haste: {},
    hook: {
      zap: (x1, y1, z1, x2, y2, z2) => {
        /* 3.62.0:金鏈兩頭跟著主角和被勾住的那隻怪(怪被扯回來時鏈條也跟著縮短,不留在原地) */
        const G = V.G, t = G && G.enemies.find(e => Math.abs(e.x - x2) < 0.05 && Math.abs(e.z - z2) < 0.05);
        const ends = t ? () => (t.hp > 0 && G.enemies.includes(t) ? [G.p.x, y1, G.p.z, t.x, y2, t.z] : null) : null;
        V.beam(x1, y1, z1, x2, y2, z2, Object.assign({ w: 0.22, color: 0xd8b060, hot: 0xfff0c0, life: 0.35, grow: 0.07, noise: 0, scroll: 0 }, ends ? { track: ends } : {}));
        V.glyph(x2, 1.6, z2, 'ᚷ', GOLD, { size: 1, life: 0.5, rise: 0.4 });
        V.burst(x2, 0.6, z2, { n: 5, cell: 'smoke', color: 0x8a7458, speed: 1.5, up: 0.5, size: 0.6, size1: 1.2, life: 0.5, alpha: 0.4, blend: 1 });
      },
      hit: (e) => chip(e, { color: GOLD, cell: 'twinkle', n: 6, speed: 3 })
    },
    charm: {
      slash: false,
      puff: (x, z) => { V.burst(x, 1.4, z, { n: 5, cell: 'heart', color: 0xffffff, color1: PINK, speed: 1.2, up: 2.5, size: 0.4, life: 0.9, grav: 1, blend: 1 }); V.nova(x, 0.8, z, { r: 0.9, color: PINK, life: 0.25 }); }
    },
    decoy: {},
    sacrifice: { puff: () => {} },
    blink: { puff: () => {} },
    heal: {},
    cleanse: { puff: () => {} },
    goldRain: {
      zone: { circle: false, tick: (z, dt) => { if (Math.random() < dt * 8) { const a = rand(0, TAU), d = Math.sqrt(Math.random()) * z.r; V.emit({ x: z.x + Math.sin(a) * d, y: 4.5, z: z.z + Math.cos(a) * d, vx: rand(-0.5, 0.5), vz: rand(-0.5, 0.5), cell: 'cloud', color: 0xfff0b0, color1: 0xffc23a, size: 1.6, size1: 2.4, life: 1, alpha: 0.35, blend: 1 }); } } },
      puff: (x, z) => V.meteor(x, z, 0.14, { h: 4, lean: 0.5, kind: 'coin', size: 0.32, color: GOLD, hot: 0xfff6c8, rockColor: 0xffc940, trail: 0.25, land: () => {
        V.debris(x, 0.4, z, { kind: 'coin', n: 2, color: 0xffc940, speed: 2.5, up: 4, size: 0.16 });
        V.emit({ x, y: 0.5, z, cell: 'glow', color: GOLD, size: 1, size1: 1.8, life: 0.18 });
      } }),
      hit: (e) => chip(e, { color: GOLD, cell: 'twinkle', n: 5, speed: 3 })
    },
    wealthField: { zone: { circle: false, tick: (z, dt) => { if (Math.random() < dt * 5) { const a = rand(0, TAU), d = Math.sqrt(Math.random()) * z.r; V.emit({ x: z.x + Math.sin(a) * d, y: 0.2, z: z.z + Math.cos(a) * d, vy: 1.4, cell: 'coin', color: 0xffe080, size: 0.32, life: 1.1, spin: 5, blend: 1, fadeIn: 0.2 }); } } } },
    earthDomain: {
      shock: false,
      spike: (x, z) => V.spires(x, z, { n: 4, r: 0.6, kind: 'spire', color: 0x9a8058, h: 2.4, w: 0.6, lean: 0.4, hold: 1, sink: 0.5, dust: false }),
      hit: (e) => chip(e, { color: 0xffd080, cell: 'star', n: 6, speed: 4, kind: 'rock', kn: 3, kc: 0x8a7458 }),
      ultLight: 0xffc060
    },
    absZero: {
      shock: false, puff: () => {},
      hit: (e) => { chip(e, { color: ICE, cell: 'shard', n: 5, speed: 3, grav: -12, spin: 8, blend: true }); V.spires(e.x, e.z, { n: 4, r: 0.5, kind: 'shard', color: 0xd8f4ff, h: 1, w: 0.3, lean: 0.5, hold: 1.5, sink: 0.3, dust: false }); }
    },
    frostSpike: {
      spike: (x, z) => {
        V.spires(x, z, { n: 3, r: 0.4, kind: 'shard', color: 0xbfeaff, h: 1.4, w: 0.32, lean: 0.35, hold: 0.45, dust: false });
        V.mark(x, z, { map: 'frost', r: 0.9, color: 0x5aa8e0, alpha: 0.6, normal: true, life: 1.6, grow: 0.08 });
        V.burst(x, 0.3, z, { n: 3, cell: 'smoke', color: 0xe0f6ff, speed: 1.2, size: 0.7, size1: 1.3, life: 0.6, alpha: 0.35, flat: true });
      },
      hit: (e) => chip(e, { color: ICE, cell: 'snow', n: 6, speed: 4, spin: 6 })
    },
    blizzard: {
      zone: { circle: false, tick: (z, dt) => {
        const n = dt * 30 * V.lk();
        for (let i = 0; i < n; i++) {
          const a = rand(0, TAU), d = Math.sqrt(Math.random()) * z.r;
          V.emit({ x: z.x + Math.sin(a) * d - 1.5, y: rand(2, 4), z: z.z + Math.cos(a) * d - 1, vx: 4, vy: -5, vz: 2.5, cell: 'snow', color: 0xffffff, color1: 0xbfe6ff, size: 0.3, life: 0.6, spin: 4 });
        }
      } },
      puff: (x, z) => V.burst(x, 0.4, z, { n: 3, cell: 'wisp', color: 0xffffff, color1: ICE, speed: 3, size: 0.7, life: 0.35, spin: 6, flat: true }),
      hit: (e) => { chip(e, { color: ICE, cell: 'shard', n: 4, speed: 3, grav: -10, spin: 8, blend: true }); V.mark(e.x, e.z, { map: 'frost', r: 0.6, color: 0x5aa8e0, alpha: 0.6, normal: true, life: 0.8 }); },
      ultLight: 0x80c8ff
    },
    fateSpikes: {
      spike: (x, z) => { V.spires(x, z, { n: 2, r: 0.3, kind: 'shard', color: 0x9a70e0, h: 1.6, w: 0.5, lean: 0.25, hold: 0.4, dust: false }); V.emit({ x, y: 0.3, z, cell: 'glow', color: 0x8a60e0, size: 0.6, size1: 1, life: 0.15, alpha: 0.6 }); },
      hit: (e) => { chip(e, { color: FATE, cell: 'star', n: 6, speed: 4, up: 2 }); V.debris(e.x, 0.6, e.z, { kind: 'shard', n: 2, color: 0xc0a0ff, speed: 2, up: 6, size: 0.14 }); },
      ultLight: 0xb090ff
    },
    fireChariot: {
      zone: { circle: false,
        init: (z) => V.mark(z.x, z.z, { map: 'scorch', r: 0.9, color: 0x1a0a04, alpha: 0.6, normal: true, life: z.life }),
        tick: (z, dt) => { if (Math.random() < dt * 9) V.emit({ x: z.x + rand(-0.5, 0.5), y: 0.1, z: z.z + rand(-0.5, 0.5), vy: rand(1.2, 2.2), cell: 'flame', rot: 0, color: 0xffa030, color1: 0xc83008, size: 0.6, size1: 0.05, life: 0.5, blend: 1 }); } },
      hit: (e) => { chip(e, { color: FIRE, cell: 'flame', n: 6, speed: 4, up: 1.4, grav: 3 }); V.nova(e.x, 0.7, e.z, { r: 1, color: FIRE, life: 0.2 }); V.hitstop(0.05); }
    },
    sunShield: {
      shock: (x, z, r) => {
        V.wall(x, z, { r0: 0.4, r1: r, h: 0.9, color: 0xffd060, hot: 0xffffff, life: 0.45, pow: 2.2 });
        V.rays(x, 1.4, z, { color: 0xfff0b0, size: r * 2.4, life: 0.45 });
        V.flash(x, 1.2, z, 0xfff0c0, 6, 0.25, 'flare');
        V.light(x, z, 0xfff0b0, 2.5, 0.5);
      }
    },
    ragnarok: {
      slash: (o) => {
        V.slashBase(Object.assign({}, o, { color: 0xff6a1a, hot: 0xffc060, thick: 0.6, r: o.r * 1.05, dur: 0.14, life: 0.7, y: 0.9, tilt: 0.12 }));
        V.slashBase(Object.assign({}, o, { color: 0xffb040, hot: 0xffffff, thick: 0.3, r: o.r * 0.75, dur: 0.16, life: 0.55, y: 0.5, sparks: false, flip: true }));
      },
      hit: (e) => { chip(e, { color: FIRE, hot: 0xfff0b0, cell: 'flame', n: 10, speed: 6, up: 1.4, grav: 3 }); V.nova(e.x, 0.8, e.z, { r: 1.4, color: 0xffa040, life: 0.22 }); },
      critColor: 0xffc060,
      ultLight: 0xff7a30
    },
    berserk: {
      shock: (x, z, r) => { V.wall(x, z, { r0: 0.3, r1: r, h: 1, color: 0xff3020, hot: 0xffb090, life: 0.4, twist: 2 }); V.rays(x, 1, z, { color: 0xff4030, size: 4, life: 0.35 }); },
      ultLight: 0xff4020
    },
    windTrail: {
      shock: (x, z, r) => {
        V.wall(x, z, { r0: 0.5, r1: r, h: 0.8, color: WIND, hot: 0xf0fff6, life: 0.35, twist: 3, spin: 9, op: 0.7 });
        V.burst(x, 0.5, z, { n: 5, cell: 'leaf', color: 0xe0ffe8, color1: 0x5ab070, speed: 5, flat: true, size: 0.35, life: 0.5, spin: 10, blend: 1, drag: 2 });
      },
      hit: (e) => chip(e, { color: WIND, cell: 'wisp', n: 3, speed: 3, grav: 0, spin: 8 })
    },
    stormSym: {
      zap: (x1, y1, z1, x2, y2, z2) => {
        V.zapBase(x1, y1, z1, x2, y2, z2, 0x5a78f0, { w: 0.26, branches: 2 });
        V.beam(x2, 7, z2, x2, 0.4, z2, { w: 0.3, color: 0x5a78f0, hot: 0xd8e4ff, life: 0.2, grow: 0.05, scroll: -20, op: 0.55 });
        V.mark(x2, z2, { map: 'cracks', r: 0.9, color: 0xc0d8ff, alpha: 0.7, life: 0.8 });
        V.flash(x2, 0.6, z2, 0x6a88f0, 1.2, 0.12);
      },
      hit: (e) => { chip(e, { color: STORM, cell: 'twinkle', n: 6, speed: 5 }); V.hitstop(0.04, 0.8); },
      ultLight: 0x9ab8ff
    },
    giantChain: {
      spike: (x, z) => {
        V.spires(x, z, { n: 3, r: 0.4, kind: 'spire', color: 0x7a7060, h: 1.6, w: 0.4, lean: 0.3, hold: 0.6, dustColor: 0x6a5a48 });
        V.mark(x, z, { map: 'cracks', r: 0.9, color: 0x2a2014, alpha: 0.6, normal: true, life: 1.6 });
      },
      hit: (e) => { chip(e, { color: 0xb8a070, cell: 'dot', n: 5, kind: 'rock', kn: 2, kc: 0x6a6050 }); V.glyph(e.x, 1.8, e.z, 'ᚦ', 0xb8a890, { size: 0.9, life: 0.8, rise: 0.3 }); }
    },
    joyGift: {
      zap: (x1, y1, z1, x2, y2, z2) => V.beam(x1, y1, z1, x2, y2, z2, { w: 0.35, color: PINK, hot: 0xffffff, life: 0.4, grow: 0.08, scroll: 10, noise: 0.3 }),
      puff: (x, z) => {
        V.rays(x, 1, z, { color: PINK, size: 4, life: 0.4 });
        V.burst(x, 1, z, { n: 12, cell: 'heart', color: 0xffffff, color1: PINK, speed: 3, up: 1.5, size: 0.45, life: 0.8, grav: -1, blend: 1 });
        V.burst(x, 1, z, { n: 8, cell: 'petal', color: 0xffe0f0, color1: PINK, speed: 4, size: 0.4, life: 0.8, spin: 6, blend: 1, grav: -2 });
      },
      hit: (e) => chip(e, { color: PINK, cell: 'heart', blend: true, n: 4, speed: 2, up: 2, grav: 0 })
    },
    dawnCycle: {
      shock: (x, z, r) => V.later(0.12, () => {
        V.wall(x, z, { r0: 0.3, r1: r, h: 1, color: 0xffc8a0, hot: 0xffffff, life: 0.5, pow: 2 });
        V.rays(x, 1.2, z, { color: 0xffe0b0, size: 5, life: 0.5 });
        V.nova(x, 0.8, z, { r: 1.5, color: 0xfff0d0, life: 0.3 });
      })
    },
    whiteHorse: {
      puff: () => {},
      shock: (x, z, r) => {
        V.wall(x, z, { r0: 0.3, r1: r, h: 0.6, color: 0xf0f4ff, hot: 0xffffff, life: 0.4, pow: 2.5 });
        V.mark(x, z, { map: 'cracks', r: r * 0.8, color: 0xe8f0ff, alpha: 0.6, life: 0.9 });
        V.nova(x, 0.6, z, { r, color: 0xffffff, life: 0.25, flatY: 0.4 });
        V.kick(0.15);
      },
      hit: (e) => chip(e, { color: 0xffffff, hot: 0xffffff, cell: 'star', n: 5, speed: 3, up: 2 })
    },
    nirvana: {
      shock: false,
      hit: (e) => {
        V.beam(e.x, 6, e.z, e.x, 0.3, e.z, { w: 0.35, color: 0xf0b030, hot: 0xffe8a0, life: 0.35, grow: 0.08, scroll: -10, op: 0.45 });
        chip(e, { color: HOLY, cell: 'star', n: 6, speed: 3, up: 2, grav: 2 });
        V.mark(e.x, e.z, { map: 'rays', r: 0.9, color: HOLY, alpha: 0.6, life: 0.6 });
      },
      ultLight: 0xe8ffd0
    }
  });
})();
