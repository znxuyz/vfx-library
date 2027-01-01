/* ============================================
   秘儀地城 · 樣品級演出層(v3.0.1)
   ────────────────────────────────────────────
   9 招樣品用的那套做法(發光實體、多層光暈、命中一閃加光環、地上發亮的裂痕、
   天上落下的火星、命中停頓)以前只寫在那 9 招裡。這一層把同一套手法
   疊在「每一招」的出手、飛行、爆開、命中、地形上,照招式的元素換顏色、
   粒子與實體的形狀;各招原本自己的造型照樣保留,在上面再加一層。
   已經是樣品的 9 招不再重疊。只改畫面,不碰傷害與判定。
   省電模式數量減半;同一瞬間爆太多次時自動降級,避免畫面糊成一片。
============================================ */

(() => {
  if (typeof ArcVfx === 'undefined' || !ArcVfx.form || !ArcVfx.halo) return;
  const V = ArcVfx, SG = ArcVfxSig, TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rings = (x, z, r, c, h, o) => V.shockRings && V.shockRings(x, z, r, c, h, o);

  /* 元素 → 顏色、粒子、地面紋路、碎片、實體形狀 */
  const EL = {
    phys:    { c: 0xe0a050, h: 0xfff0d0, cell: 'spark', map: 'cracks', cool: 0x1a1610, deb: 'rock',  form: 'blade', grav: -10 },
    fire:    { c: 0xff6a20, h: 0xffe6a8, cell: 'flame', map: 'scorch', cool: 0x1a0804, deb: 'rock',  form: 'flame', grav: 3, rain: 'spark' },
    ice:     { c: 0x2a8cff, h: 0xc8ecff, cell: 'snow',  map: 'frost',  cool: 0x10203a, deb: 'shard', form: 'star',  grav: -4, rain: 'snow' },
    water:   { c: 0x1a70e0, h: 0xb8e0ff, cell: 'drop',  map: 'swirl',  cool: null,     deb: null,    form: 'fin',   grav: -14, rain: 'drop' },
    wind:    { c: 0x22c47a, h: 0xb8ffd8, cell: 'wisp',  map: 'swirl',  cool: null,     deb: null,    form: 'wing',  grav: 0, rain: 'leaf' },
    dark:    { c: 0x8a50ff, h: 0xeadcff, cell: 'wisp',  map: 'swirl',  cool: 0x0a0614, deb: 'shard', form: 'crest', grav: 1, rain: 'twinkle' },
    holy:    { c: 0xffaa20, h: 0xfff0b0, cell: 'twinkle', map: 'rays', cool: null,     deb: null,    form: 'star',  grav: -2, rain: 'twinkle' },
    thunder: { c: 0x4a6cff, h: 0xd0dcff, cell: 'spark', map: 'cracks', cool: 0x0a1020, deb: 'shard', form: 'blade', grav: -8, rain: 'spark' },
    gold:    { c: 0xffc040, h: 0xfff4c0, cell: 'coin',  map: 'rays',   cool: null,     deb: null,    form: 'star',  grav: -12, rain: 'twinkle' },
    poison:  { c: 0x9ad040, h: 0xf0ffc0, cell: 'bubble', map: 'swirl', cool: 0x101808, deb: null,    form: 'flame', grav: 1, rain: 'bubble' },
    earth:   { c: 0xc09050, h: 0xfff0d0, cell: 'dot',   map: 'cracks', cool: 0x1a1008, deb: 'rock',  form: 'crest', grav: -12 },
    none:    { c: 0xc080ff, h: 0xf0e0ff, cell: 'twinkle', map: 'rays', cool: null,     deb: null,    form: 'star',  grav: -2 }
  };
  const elOf = (e) => EL[e] || EL.none;
  /* 不同流派的地上紋路,讓同元素在不同流派長得不一樣 */
  const SCHOOL_MAP = { rune: 'cracks', tarot: 'rays', iching: 'swirl', astro: 'rays', ganzhi: 'hexgrid', alchemy: 'hexgrid' };

  /* 已經是樣品的招(照卡牌 id),不再疊 */
  const SAMPLE_IDS = ['tiwaz', 'bing', 'iTwo', 'dissolve', 'star', 'aSunThrone', 'geng', 'xin', 'ren'];
  let skip = null, keyElem = {};
  const skipKeys = () => {
    if (skip) return skip;
    skip = new Set();
    const look = (list) => (list || []).forEach(c => {
      if (!c || !c.fx) return;
      const k = V.keyOf(c);
      if (!keyElem[k]) keyElem[k] = c.elem || null; if (!keyElem[c.fx]) keyElem[c.fx] = c.elem || null;
      if (SAMPLE_IDS.includes(c.id)) { skip.add(c.id); skip.add(k); }
    });
    if (typeof ARC_RUNES !== 'undefined') look(ARC_RUNES);
    if (typeof ARC_RUNE_COMBOS !== 'undefined') look(ARC_RUNE_COMBOS);
    if (typeof ARC_DECKS !== 'undefined') for (const k in ARC_DECKS) { look(ARC_DECKS[k].cards); look(ARC_DECKS[k].combos); }
    return skip;
  };
  const relic = () => V.G && V.G._inRelic;
  const on = (key) => key != null && (keyElem[key] !== undefined || SG[key]) && !skipKeys().has(key) && !relic();

  /* 同一瞬間爆太多次:後面的只做輕量版 */
  let recent = [];
  const busy = () => {
    const t = V.G ? V.G.time : 0;
    recent = recent.filter(x => t - x < 0.25);
    recent.push(t);
    return recent.length > 4;
  };
  /* 同一招一直重複打(持續光束、每 0.5 秒跳一次的區域):第一下照常,0.8 秒內再打到的只做輕量版,免得每下都閃一大團白光 */
  const repT = {};
  const repeated = (key) => {
    if (key == null) return false;
    const t = V.G ? V.G.time : 0;
    const prev = repT[key];
    repT[key] = t;
    return prev != null && t >= prev && t - prev < 0.8;
  };
  let forms = 0;

  /* 一個會轉、會發亮、出現和消失時邊緣燒開的實體(樣品的「專屬形體」) */
  const body = (x, y, z, E, o) => {
    if (forms > 28) return null;
    forms++;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    V.scene.add(g);
    const life = o.life || 0.5;
    V.form({ shape: o.shape || E.form, parent: g, s: o.s || 1, color: E.c, hot: E.h, edge: 0xffffff, life: life + 0.02, fin: o.fin == null ? 0.06 : o.fin,
      fout: o.fout == null ? Math.min(0.25, life * 0.5) : o.fout, body: 0.55, rim: 1.3, flow: 4, ns: 3, y0: -1, y1: 1 });
    const spin = o.spin == null ? rand(4, 8) * (Math.random() < 0.5 ? -1 : 1) : o.spin;
    let a = Math.random() * TAU;
    V.add(g, life, (k, dt, it) => {
      a += spin * dt;
      if (o.track) { const p = o.track(); if (!p) { it.dead = true; return; } g.position.set(p.x, p.y, p.z); }
      else g.position.y = y + (o.rise || 0) * k;
      if (o.dir != null) { const d = typeof o.dir === 'function' ? o.dir() : o.dir; g.rotation.order = 'YXZ'; g.rotation.set(-Math.PI / 2 + 0.3, d + Math.PI, Math.sin(a) * 0.25); }
      else if (o.down) { g.rotation.order = 'YXZ'; g.rotation.set(Math.PI - 0.25, a, 0); }
      else g.rotation.set(-0.9, 0, a);
      if (o.grow) g.scale.setScalar(1 + o.grow * k);
    }, { end: () => { forms--; } });
    return g;
  };

  /* ═════════ 爆開:光環兩道、放射光、發亮後冷掉的裂痕、實體一閃、火星落下 ═════════ */
  const impact = (x, z, r, elem, o) => {
    o = o || {};
    const key = o.key != null ? o.key : V._cur, C = cfgOf[key];
    const rep = repeated(key);
    const E = tint(elOf(elem), C), k = clamp(r / 2, 0.5, 2.2), lite = busy() || rep;
    if (C && C.fl && !lite) C.fl.forEach(n => FL[n] && FL[n](x, z, o.small ? Math.max(r, 1.4) : r, E, C, key));
    const school = V.G && V.G.opt && V.G.opt.school;
    rings(x, z, rep ? Math.min(r, 1.4) : r, E.c, E.h, { y: 0.3 });
    const gh = V.GLAM == null ? 1 : V.GLAM;
    V.halo({ track: () => ({ x, y: 1.1, z }), color: E.c, hot: E.h, size: Math.min(rep ? 1.6 : 5.5, (1.8 + r * 1.1) * (1 + 0.15 * (gh - 1))), layers: [[1, 0.2], [0.45, 0.32], [0.16, 0.6]], life: 0.42 * (1 + 0.3 * (gh - 1)), fade: 0.32, pulse: 14 });
    const gm = V.GLAM == null ? 1 : V.GLAM;
    V.burst(x, 0.6, z, { n: V.N(Math.round((8 + 7 * k) * gm)), cell: E.cell, stretch: E.cell === 'spark', color: E.h, color1: E.c, speed: 3 + 2.5 * k, up: 2.5, size: 0.38 * (1 + 0.15 * (gm - 1)), size1: 0.06, life: 0.7 * (1 + 0.25 * (gm - 1)), grav: E.grav, drag: 1.2, spin: 4 });
    if (lite) return;
    V.rays(x, 0.9, z, { color: E.c, size: 1.8 + 1.8 * k, life: 0.32, op: 0.6 });
    if (V.nova) V.nova(x, 0.5, z, { r: r * 0.9, color: E.c, hot: E.h, life: 0.32, op: 0.32, flatY: 0.4 });
    V.streak(x, 0.8, z, E.h, 0.9 + 0.5 * k, 0.32);
    body(x, 1, z, E, { shape: (C && C.shape) || shapeOf(key || '', elem || 'none'), s: 0.6 + 0.4 * k, life: 0.45, rise: 0.9, grow: 0.5 });
    if (o.small) return;
    V.mark(x, z, { map: SCHOOL_MAP[school] || E.map, r: r * 0.95, color: E.c, alpha: 0.5, life: 0.7, grow: 0.1, spin: 0.8 });
    if (E.cool != null && V.hotCracks) V.hotCracks(x, z, r * 0.75, E.h, { cool: E.cool, map: E.map === 'frost' ? 'frost' : 'cracks', life: 1.8 });
    if (E.deb) V.debris(x, 0.4, z, { kind: E.deb, n: V.N(Math.round(2 + 2 * k)), color: E.c, speed: 3 + k, up: 4, size: 0.14 });
    V.light(x, z, E.c, 1.4 + 0.5 * k, 0.3);
    if (r >= 1.8) V.rain(x, z, { n: Math.round(10 + 6 * k), r: r * 1.15, dur: 0.45, cell: E.rain || 'spark', color: E.h, color1: E.c, size: 0.3 });
    if (o.big || r >= 2.6) {
      V.screen(E.c, 0.12, 0.16, { add: true, vignette: true });
      V.speedLines(E.c, 0.22, 0.22, { out: true });
      for (let i = 0; i < 4; i++) {
        const a = i / 4 * TAU + 0.4, px = x + Math.sin(a) * r * 0.9, pz = z + Math.cos(a) * r * 0.9;
        V.later(0.08 + i * 0.03, () => V.beam(px, 0, pz, px, 2.6, pz, { w: 0.2, color: E.c, hot: E.h, life: 0.28, grow: 0.05, noise: 0.15, scroll: 4, fade: 0.5 }));
      }
    }
    V.kick(0.06 + 0.06 * k);
    if (r >= 2.2 || o.big) V.hitstop(0.035, 0.86);
  };
  V.luxImpact = impact;

  /* ═════════ 命中:白芯一閃、橫向鏡頭光、小光環、元素碎屑 ═════════ */
  let hitT = -1, hitN = 0;
  const hitLux = (e, info) => {
    const t = V.G ? V.G.time : 0;
    if (t - hitT > 0.1) { hitT = t; hitN = 0; }
    if (++hitN > 4) return;
    const E = tint(elOf(info.elem), cfgOf[V._cur != null ? V._cur : V.fxOfCard(info.card)]), big = info.crit || info.amt >= 22;
    V.flash(e.x, 0.9, e.z, E.c, big ? 1.4 : 0.8, 0.1);
    V.streak(e.x, 0.9, e.z, E.c, big ? 1 : 0.6, 0.2);
    V.decal(e.x, e.z, { tex: 'ring', r: big ? 1.3 : 0.9, r0: 0.25, color: E.h, life: 0.22, alpha: 0.75 });
    V.burst(e.x, 0.8, e.z, { n: V.N(big ? 9 : 5), cell: E.cell, stretch: E.cell === 'spark', color: E.h, color1: E.c, speed: big ? 5 : 3.5, up: 1.5, size: 0.32, size1: 0.05, life: 0.42, grav: E.grav, drag: 2 });
    if (big) { rings(e.x, e.z, 1.2, E.c, E.h, { y: 0.6 }); V.kick(0.08); V.hitstop(0.025, 0.88); }
  };

  /* ═════════ 子彈:多層會呼吸的光暈、轉著的發光實體、沿路的元素粒子、飛完的一下光 ═════════ */
  const bulletLux = (b) => {
    const C = cfgOf[b.cx], E = tint(elOf(b.elem || keyElem[b.cx]), C), s = b.size || 0.6;
    const live = () => (b.dead || b.done || !V.G || !V.G.bullets.includes(b) ? null : { x: b.x, y: 0.8, z: b.z });
    V.halo({ track: live, color: E.c, hot: E.h, size: s * 2, layers: [[1, 0.18], [0.45, 0.35], [0.18, 0.7]], life: Math.max(0.3, (b.life || 1) + 0.1), pulse: 12 });
    if (s >= 0.4) body(b.x, 0.8, b.z, E, { shape: (C && C.shape) || shapeOf(b.cx, b.elem || keyElem[b.cx] || 'none'), s: clamp(s * 1.25, 0.6, 1.5), dir: () => Math.atan2(b.vx || 0, b.vz || 1), spin: 10, life: Math.max(0.3, Math.min(4, (b.life || 1) + 0.05)), fout: 0.08, track: live });
    let acc = 0, last = null;
    V.add(new THREE.Object3D(), Math.max(0.3, Math.min(6, (b.life || 1) + 0.2)), (k, dt, it) => {
      const p = live();
      if (!p) { it.dead = true; return; }
      last = p;
      acc += dt;
      if (acc < 0.035) return;
      acc = 0;
      V.emit({ x: p.x + rand(-0.25, 0.25) * s, y: 0.8 + rand(-0.2, 0.2), z: p.z + rand(-0.25, 0.25) * s, vx: rand(-0.6, 0.6), vy: rand(0.2, 1.2), vz: rand(-0.6, 0.6),
        cell: E.cell, color: E.h, color1: E.c, size: 0.3 * Math.max(0.8, s), size1: 0.04, life: 0.4, grav: E.grav * 0.3, spin: 3 });
    }, { end: () => {
      if (!last) return;
      V.flash(last.x, 0.8, last.z, E.c, 0.6 + s, 0.12);
      V.decal(last.x, last.z, { tex: 'ring', r: 0.6 + s, r0: 0.2, color: E.c, life: 0.25, alpha: 0.7 });
      V.burst(last.x, 0.8, last.z, { n: V.N(6), cell: E.cell, stretch: E.cell === 'spark', color: E.h, color1: E.c, speed: 3, up: 1.5, size: 0.3, life: 0.4, grav: E.grav, drag: 2 });
    } });
  };

  /* ═════════ 出手:能量往手上收、身上一圈呼吸的光、牌上的符號浮起來 ═════════ */
  const castLux = (G, def) => {
    const E = tint(elOf(def.elem || keyElem[V.keyOf(def)]), cfgOf[V.keyOf(def)]), combo = !!(def.cards || def.need);
    const me = () => ({ x: G.p.x, y: 1.1, z: G.p.z });
    V.gather(G.p.x, 1.1, G.p.z, { color: E.c, n: V.N(combo ? 18 : 12), r: combo ? 2 : 1.5, dur: 0.1 });
    V.halo({ track: me, color: E.c, hot: E.h, size: combo ? 3.2 : 2.4, layers: [[1, 0.2], [0.4, 0.45]], life: 0.35, fade: 0.25 });
    if (def.glyph) V.glyph(G.p.x, 2.7, G.p.z - 0.4, def.glyph, E.h, { size: combo ? 1.1 : 0.85, life: 0.38, rise: 0.45 });
    if (combo) { V.speedLines(E.c, 0.22, 0.22); rings(G.p.x, G.p.z, 1.6, E.c, E.h, { y: 0.2 }); }
    if (def.ult) {
      V.screen(0x000000, 0.25, 1, { under: true, vignette: true });
      V.rain(G.p.x, G.p.z, { n: 30, r: 6, dur: 0.9, cell: E.rain || 'spark', color: E.h, color1: E.c, size: 0.35 });
    }
  };

  /* ═════════ 地形:腳下的紋路慢慢轉、邊緣冒元素粒子 ═════════ */
  const zoneLux = (z) => {
    if (z.mech || z.relic || !(z.r > 0.3) || z.r > 9) return;
    const E = tint(elOf(z.elem || keyElem[z.cx] || V.elemOf(z.color)), cfgOf[z.cx]), school = V.G && V.G.opt && V.G.opt.school;
    const alive = () => (z.life > 0 && V.G && V.G.zones.includes(z) ? z : null);
    const life = Math.max(0.3, Math.min(12, z.life || 1));
    V.mark(z.x, z.z, { map: SCHOOL_MAP[school] || E.map, r: z.r, color: E.c, alpha: 0.32, life, grow: 0.25, spin: 0.5, track: alive });
    rings(z.x, z.z, z.r, E.c, E.h, { y: 0.2 });
    V.add(new THREE.Object3D(), life, (k, dt, it) => {
      const p = alive();
      if (!p) { it.dead = true; return; }
      if (Math.random() < dt * Math.min(14, 4 + p.r * 3)) {
        const a = rand(0, TAU), d = p.r * rand(0.85, 1);
        V.emit({ x: p.x + Math.sin(a) * d, y: 0.15, z: p.z + Math.cos(a) * d, vy: rand(0.8, 1.8), cell: E.cell, color: E.h, color1: E.c, size: 0.32, size1: 0.05, life: 0.6, spin: 3 });
      }
    });
  };



  /* ═════════ 每一招的專屬設定:顏色、實體造型、動作、命中時的收尾招式 ═════════
     move:sweep 從手上掃出去 / drop 從天上砸進預告圈 / rise 從地形升起 / self 在身上浮起 /
          orbit 繞身轉 / dash 貼身拖影 / none 不放主角;沒寫就照這招實際生出的東西自動挑。
     fl:命中時的收尾(可疊):pillars 光柱一圈、pillar 中央巨柱、bloom 碎成小實體飛散、
          crown 頭頂一圈小星、spikes 地上冒尖刺、glyphs 牌上的符號往外炸、coins 金幣噴泉、
          chains 地上鎖鏈往外拉、wings 一對翅膀張開、vortex 漩渦往內收。 */
  const CFG = V.luxCfg = V.luxCfg || {};
  const cfgOf = {}, defOf = {};
  const tint = (E, C) => (C && (C.c != null || C.cell || C.h != null)) ? Object.assign({}, E, { c: C.c != null ? C.c : E.c, h: C.h != null ? C.h : E.h, cell: C.cell || E.cell, rain: C.rain || C.cell || E.rain }) : E;
  const flyForm = (shape, E, s, life, fn) => {
    if (forms > 34) return;
    forms++;
    const g = new THREE.Group();
    V.scene.add(g);
    V.form({ shape, parent: g, s, color: E.c, hot: E.h, edge: 0xffffff, life: life + 0.02, fin: 0.04, fout: Math.min(0.3, life * 0.5), body: 0.6, rim: 1.3, flow: 4, ns: 3 });
    V.add(g, life, (k, dt) => fn(g, k, dt), { end: () => { forms--; } });
  };
  const FL = {
    pillars(x, z, r, E) {
      const n = 5, R = Math.max(1.2, r * 0.95);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + 0.3, px = x + Math.sin(a) * R, pz = z + Math.cos(a) * R;
        V.later(0.08 + i * 0.03, () => { V.beam(px, 0, pz, px, 3, pz, { w: 0.22, color: E.c, hot: E.h, life: 0.32, grow: 0.05, noise: 0.15, scroll: 4, fade: 0.5 }); V.flash(px, 0.3, pz, E.h, 1, 0.22, 'flare'); });
      }
    },
    pillar(x, z, r, E) {
      V.beam(x, 0, z, x, 6, z, { w: 0.5 + r * 0.25, color: E.c, hot: E.h, life: 0.42, grow: 0.06, noise: 0.25, scroll: 5, fade: 0.45 });
      V.flash(x, 1.2, z, E.h, 2.4 + r * 0.4, 0.22, 'flare');
      V.screen(E.c, 0.14, 0.18, { add: true, vignette: true });
    },
    bloom(x, z, r, E, C, key) {
      const shape = (C && C.shape) || shapeOf(key, 'none');
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * TAU + 0.3, D = 1 + r * 0.8;
        flyForm(shape, E, 0.34, 0.55, (g, k) => { const d = 0.3 + (1 - (1 - k) * (1 - k)) * D; g.position.set(x + Math.sin(a) * d, 0.5 + Math.sin(k * Math.PI) * 1.3, z + Math.cos(a) * d); g.rotation.set(-1, 0, k * 9); });
      }
    },
    crown(x, z, r, E) {
      const n = 8, R = 0.9 + r * 0.35;
      for (let i = 0; i < n; i++) {
        const a0 = i / n * TAU;
        flyForm('star', E, 0.2, 0.7, (g, k) => { const a = a0 + k * 3; g.position.set(x + Math.sin(a) * R, 1.6 + k * 0.8, z + Math.cos(a) * R * 0.8); g.rotation.set(-1, 0, k * 10); });
      }
      V.halo({ track: () => ({ x, y: 2, z }), color: E.c, hot: E.h, size: 2 + r * 0.6, layers: [[1, 0.2], [0.35, 0.5]], life: 0.6, fade: 0.3 });
    },
    spikes(x, z, r, E) {
      V.spires(x, z, { n: 7, r: Math.max(0.8, r * 0.75), ring: true, color: E.c, h: 1.2 + r * 0.25, w: 0.4, kind: 'crystal', stagger: 0.02, dustColor: E.c, lean: 0.5 });
      V.spires(x, z, { n: 3, r: 0.3, color: E.h, h: 1.8 + r * 0.3, w: 0.5, kind: 'crystal', dust: false });
    },
    glyphs(x, z, r, E, C, key) {
      const d = defOf[key], ch = d && d.glyph;
      if (!ch) return FL.crown(x, z, r, E);
      V.glyph(x, 1.4, z, ch, E.h, { size: 1.6, life: 0.5, rise: 0.5 });
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU, D = 1 + r * 0.7;
        V.later(i * 0.02, () => { const t0 = V.G.time; V.glyph(x, 1, z, ch, E.c, { size: 0.65, life: 0.55, rise: 0.9, track: () => { const k = Math.min(1, (V.G.time - t0) / 0.4); const e = 1 - (1 - k) * (1 - k); return { x: x + Math.sin(a) * D * e, z: z + Math.cos(a) * D * e }; } }); });
      }
    },
    coins(x, z, r, E) {
      V.burst(x, 0.6, z, { n: V.N(18), cell: 'coin', color: 0xfff0b0, color1: 0xffb020, speed: 3.5, up: 7, size: 0.4, life: 1, grav: -14, spin: 6 });
      V.rain(x, z, { n: 12, r: 1.6 + r * 0.5, dur: 0.5, cell: 'coin', color: 0xfff0b0, color1: 0xffb020, size: 0.32 });
    },
    chains(x, z, r, E) {
      const n = 6, R = 1.4 + r * 0.8;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + 0.2;
        V.beam(x, 0.3, z, x + Math.sin(a) * R, 0.3, z + Math.cos(a) * R, { w: 0.18, color: E.c, hot: E.h, life: 0.4, grow: 0.08, noise: 0.35, scroll: -6, fade: 0.5 });
      }
      V.mark(x, z, { map: 'hexgrid', r: R * 0.8, color: E.c, alpha: 0.45, life: 0.7, spin: -1 });
    },
    wings(x, z, r, E) {
      [-1, 1].forEach(sd => flyForm('wing', E, 0.9 + r * 0.15, 0.6, (g, k) => {
        g.position.set(x + sd * 0.2, 1.1 + k * 0.4, z);
        const open = 1 - (1 - Math.min(1, k * 2.2)) ** 2;
        g.rotation.set(-0.7, 0, sd * (0.2 + open * 1.1));
        g.scale.set(sd, 1, 1);
      }));
    },
    vortex(x, z, r, E) {
      V.mark(x, z, { map: 'swirl', r: 1.2 + r * 0.6, color: E.c, alpha: 0.6, life: 0.8, grow: -0.3, spin: 6 });
      V.gather(x, 0.8, z, { color: E.c, n: V.N(16), r: 1.5 + r * 0.6, dur: 0.3, cell: E.cell });
    }
  };

  /* ═════════ 主角形體:每招都有一個「看得見的東西」在做動作 ═════════
     樣品好看的關鍵是有一個發光的實體在動(劍掃過、星晶砸下、金烏飛撲),
     不只是粒子。照這一招實際生出的東西決定動作:
     預告圈 → 實體從天上砸進圈裡;地形 → 實體從地形中心升起盤旋;
     衝刺 → 實體貼著身體拖出殘影;什麼都沒生 → 實體從手上往瞄準方向掃出去。 */
  const SHAPES = {
    phys: ['blade', 'crest', 'blade'], fire: ['flame', 'bird', 'blade'], ice: ['star', 'crest', 'blade'],
    water: ['fish', 'fin', 'liquid'], wind: ['wing', 'bird', 'fin'], dark: ['crest', 'sphere', 'wing'],
    holy: ['star', 'wing', 'crest'], thunder: ['blade', 'star', 'crest'], gold: ['star', 'crest', 'sphere'],
    poison: ['flask', 'liquid', 'sphere'], earth: ['crest', 'blade', 'sphere'], none: ['star', 'crest', 'sphere']
  };
  const hash = (str) => { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; };
  const shapeOf = (key, elem) => { const l = SHAPES[elem] || SHAPES.none; return l[hash(String(key)) % l.length]; };
  const lerp = (a, b, t) => a + (b - a) * t;

  const heroDrop = (x, z, T, r, E, shape) => {
    const H = 4.6, t0 = Math.min(0.12, T * 0.3), fall = Math.max(0.12, T - t0);
    V.later(t0, () => {
      V.flash(x, H, z - 0.5, E.h, 1.6, 0.2, 'flare');
      const S = { x, y: H, z: z - 0.5 };
      const track = () => (S.done ? null : S);
      body(x, H, z, E, { shape, s: clamp(0.85 + r * 0.25, 0.95, 1.8), life: fall + 0.02, fin: 0.05, fout: 0, track, down: true });
      V.halo({ track, color: E.c, hot: E.h, size: 2.8, layers: [[1, 0.3], [0.45, 0.5], [0.18, 0.85]], life: fall + 0.05 });
      V.ribbon({ track, color: E.c, hot: E.h, w: 0.9, n: 12, life: 0.22 });
      V.add(new THREE.Object3D(), fall, (k) => {
        const e = k * k;
        S.x = x; S.y = lerp(H, 0.5, e); S.z = lerp(z - 0.5, z, e);
        if (Math.random() < 0.7) V.emit({ x: S.x + rand(-0.3, 0.3), y: S.y, z: S.z + rand(-0.3, 0.3), vy: 1, cell: E.cell, color: E.h, color1: E.c, size: 0.28, life: 0.4, spin: 4 });
      }, { end: () => { S.done = true; } });
    });
  };
  const heroRise = (z, E, shape) => {
    const x = z.x, zz = z.z, life = 0.75;
    const S = { x, y: 0.3, z: zz };
    const track = () => (S.done ? null : S);
    body(x, 0.3, zz, E, { shape, s: clamp(0.8 + z.r * 0.2, 0.9, 1.7), life, fin: 0.1, fout: 0.25, track });
    V.halo({ track, color: E.c, hot: E.h, size: 1.8 + z.r * 0.4, layers: [[1, 0.25], [0.4, 0.55]], life, fade: 0.25 });
    V.beam(x, 0, zz, x, 3, zz, { w: 0.3 + z.r * 0.08, color: E.c, hot: E.h, life: 0.35, grow: 0.06, noise: 0.15, scroll: 4, fade: 0.5 });
    V.add(new THREE.Object3D(), life, (k) => { S.y = 0.3 + 2 * (1 - (1 - k) * (1 - k)); }, { end: () => { S.done = true; } });
  };
  const heroDash = (G, E, shape) => {
    const S = { x: G.p.x, y: 1, z: G.p.z };
    const track = () => (S.done || !G.p.dash ? null : S);
    const life = 0.6;
    let da = (G.p.dash && G.p.dash.ang != null) ? G.p.dash.ang : G.p.face;
    body(S.x, 1, S.z, E, { shape, s: 1.1, life, fin: 0.04, fout: 0.15, track, dir: () => { if (G.p.dash && G.p.dash.ang != null) da = G.p.dash.ang; return da; } });   /* 3.93.1:貼身的造型朝衝刺方向,以前是自己亂轉 */
    V.ribbon({ track, color: E.c, hot: E.h, w: 1.1, n: 14, life: 0.3 });
    let acc = 0;
    V.add(new THREE.Object3D(), life, (k, dt, it) => {
      if (!G.p.dash) { S.done = true; it.dead = true; return; }
      S.x = G.p.x; S.z = G.p.z;
      acc += dt;
      if (acc > 0.05) { acc = 0; V.flash(S.x, 1, S.z, E.c, 1.2, 0.18); }
    }, { end: () => { S.done = true; } });
  };
  const heroSweep = (G, aim, E, shape, combo) => {
    const x0 = G.p.x, z0 = G.p.z, D = combo ? 3.4 : 2.6, life = combo ? 0.42 : 0.34;
    const sx = Math.sin(aim), sz = Math.cos(aim);
    const S = { x: x0, y: 1, z: z0 };
    const track = () => (S.done ? null : S);
    body(x0, 1, z0, E, { shape, s: combo ? 1.7 : 1.3, life, fin: 0.04, fout: 0.18, track, grow: 0.3, dir: aim, spin: 9 });
    V.halo({ track, color: E.c, hot: E.h, size: combo ? 3.2 : 2.6, layers: [[1, 0.25], [0.45, 0.5]], life, fade: 0.15 });
    V.ribbon({ track, color: E.c, hot: E.h, w: 1, n: 12, life: 0.25 });
    V.add(new THREE.Object3D(), life, (k) => {
      const e = 1 - (1 - k) * (1 - k);
      S.x = x0 + sx * D * e; S.z = z0 + sz * D * e; S.y = 1 + Math.sin(k * Math.PI) * 0.5;
    }, { end: () => { S.done = true; V.flash(S.x, 1, S.z, E.h, 1.6, 0.16, 'flare'); V.rays(S.x, 0.9, S.z, { color: E.c, size: 2.4, life: 0.25, op: 0.5 }); } });
  };
  const heroSelf = (G, E, shape, big, def) => {
    const S = { x: G.p.x, y: 0.4, z: G.p.z }, life = big ? 1.1 : 0.8;
    const track = () => (S.done ? null : S);
    body(S.x, 0.4, S.z, E, { shape, s: big ? 1.8 : 1.3, life, fin: 0.08, fout: 0.3, track, spin: 5 });
    V.halo({ track, color: E.c, hot: E.h, size: big ? 4.2 : 3, layers: [[1, 0.22], [0.45, 0.45], [0.16, 0.8]], life, fade: 0.3 });
    V.halo({ track: () => (S.done ? null : { x: G.p.x, y: 1, z: G.p.z }), color: E.c, hot: E.h, size: big ? 3.4 : 2.4, layers: [[1, 0.2], [0.4, 0.4]], life, fade: 0.3 });
    V.mark(G.p.x, G.p.z, { map: 'rays', r: big ? 2.8 : 1.9, color: E.c, alpha: 0.55, life: life + 0.2, grow: 0.15, spin: 1.2, track: () => (S.done ? null : { x: G.p.x, z: G.p.z }) });
    rings(G.p.x, G.p.z, big ? 2.6 : 1.8, E.c, E.h, { y: 0.2 });
    V.add(new THREE.Object3D(), life * 0.45, null, { end: () => { if (!S.done) rings(G.p.x, G.p.z, big ? 3.2 : 2.3, E.c, E.h, { y: 0.25 }); } });
    V.halo({ track: () => (S.done ? null : { x: G.p.x, y: 0.15, z: G.p.z }), color: E.c, hot: E.h, size: big ? 5 : 3.8, layers: [[1, 0.16], [0.5, 0.3]], life: life + 0.15, fade: 0.35 });
    V.beam(G.p.x, 0, G.p.z, G.p.x, big ? 5 : 3.4, G.p.z, { w: big ? 0.7 : 0.45, color: E.c, hot: E.h, life: 0.4, grow: 0.06, noise: 0.2, scroll: 5, fade: 0.5 });
    V.rain(G.p.x, G.p.z, { n: big ? 26 : 14, r: big ? 3 : 2, dur: 0.6, cell: E.rain || E.cell, color: E.h, color1: E.c, size: 0.32 });
    if (def && def.glyph) V.glyph(G.p.x, 2.6, G.p.z, def.glyph, E.h, { size: big ? 1.5 : 1.1, life: life, rise: 0.8, track: () => ({ x: G.p.x, z: G.p.z }) });
    if (big) { V.screen(E.c, 0.16, 0.25, { add: true, vignette: true }); V.speedLines(E.c, 0.3, 0.3, { out: true }); V.kick(0.12); }
    V.add(new THREE.Object3D(), life, (k) => { S.x = G.p.x; S.z = G.p.z; S.y = 0.4 + 2.2 * (1 - (1 - k) * (1 - k)); }, { end: () => { S.done = true; } });
  };
  const heroOrbit = (G, E, shape, n, dur) => {
    for (let i = 0; i < n; i++) {
      const a0 = i / n * TAU;
      flyForm(shape, E, 0.5, dur, (g, k) => { const a = a0 + k * dur * 6; g.position.set(G.p.x + Math.sin(a) * 1.5, 1 + Math.sin(k * 12 + i) * 0.15, G.p.z + Math.cos(a) * 1.5); g.rotation.set(-0.9, 0, k * 14); });
    }
    V.halo({ track: () => ({ x: G.p.x, y: 1, z: G.p.z }), color: E.c, hot: E.h, size: 3.4, layers: [[1, 0.18], [0.4, 0.35]], life: dur, fade: 0.3 });
  };
  const hero = (G, c, m, key) => {
    if (!on(key) || !c || !c.def) return;
    const C = cfgOf[key];
    const E = tint(elOf(c.def.elem || keyElem[key]), C), elem = (c.def.elem && EL[c.def.elem]) ? c.def.elem : 'none';
    const shape = (C && C.shape) || shapeOf(key, elem), combo = !!(c.def.cards || c.def.need || c.kind === 'combo' || c.def.ult);
    const mv = C && C.move;
    if (mv === 'none') return;
    if (mv === 'self') return heroSelf(G, E, shape, !!(c.def.ult || C.big), c.def);
    if (mv === 'orbit') return heroOrbit(G, E, shape, C.n || 3, C.dur || 1.4);
    if (mv === 'dash') { if (G.p.dash) heroDash(G, E, shape); else heroSweep(G, c.aim != null ? c.aim : G.p.face, E, shape, combo); return; }
    if (mv === 'sweep') return heroSweep(G, c.aim != null ? c.aim : G.p.face, E, shape, combo);
    let did = false;
    (m.fx || []).forEach(f => {
      if (did >= 3 || !f.mesh || f.mesh.children.length !== 2 || !(f.life > 0.12)) return;
      const ring = f.mesh.children.find(ch => ch.geometry && ch.geometry.parameters && ch.geometry.parameters.outerRadius);
      heroDrop(f.mesh.position.x, f.mesh.position.z, f.life, ring ? ring.geometry.parameters.outerRadius : 1.5, E, shape);
      did = (did || 0) + 1;
    });
    const zs = (m.zones || []).filter(z => !z.mech && !z.relic && z.r > 0.3).sort((a, b) => b.r - a.r);
    if (zs.length && !did) { heroRise(zs[0], E, shape); did = true; }
    if (G.p.dash && G.p.dash.cx === key) { heroDash(G, E, shape); did = true; }
    if (!did && !(m.bullets || []).length) heroSweep(G, c.aim != null ? c.aim : G.p.face, E, shape, combo);
  };
  /* 每張牌的特效入口都接上主角形體(原本沒有專屬入口的也補一個) */
  const installHero = () => {
    const SK = typeof ArcVfxSkill !== 'undefined' ? ArcVfxSkill : null;
    if (!SK) return;
    skipKeys();
    const seen = new Set();
    const each = (list) => (list || []).forEach(def => {
      if (!def || !def.fx) return;
      const k = V.keyOf(def);
      if (k == null || seen.has(k) || skip.has(k)) return;
      seen.add(k);
      defOf[k] = def;
      if (CFG[def.id]) cfgOf[k] = CFG[def.id];
      const f = SK[k] || SK[def.fx];
      SK[k] = function (G, c, m) {
        if (f) f.apply(this, arguments);
        try { hero(G, c, m || {}, k); } catch (e) { if (!V._warnHero) { V._warnHero = true; console.warn('vfx hero', k, e); } }
      };
    });
    if (typeof ARC_RUNES !== 'undefined') each(ARC_RUNES);
    if (typeof ARC_RUNE_COMBOS !== 'undefined') each(ARC_RUNE_COMBOS);
    if (typeof ARC_DECKS !== 'undefined') for (const d in ARC_DECKS) { each(ARC_DECKS[d].cards); each(ARC_DECKS[d].combos); }
  };
  V.luxInstall = installHero;

  /* ═════════ 接到共用流程上 ═════════ */
  const wrap = (k, after) => {
    const f = V[k];
    V[k] = function () {
      const r = f.apply(this, arguments);
      try { after.apply(this, arguments); } catch (e) { if (!this._warnLux) { this._warnLux = true; console.warn('vfx lux', k, e); } }
      return r;
    };
  };
  wrap('castMark', function (G, ctx) {
    const def = ctx && ctx.def;
    if (!def || !def.fx) return;
    const key = V.keyOf(def);
    if (on(key)) castLux(G, def);
  });
  wrap('shock', function (x, z, r, color) {
    if (!on(V._cur)) return;
    const t = V.G ? V.G.time : 0;
    if (t - (lastBoom[V._cur] == null ? -9 : lastBoom[V._cur]) < 0.25) return;
    lastBoom[V._cur] = t;
    impact(x, z, r || 1.5, keyElem[V._cur] || V.elemOf(color), { key: V._cur });
  });
  /* 命中時記下來,這一格畫完再把同一招的命中點合成一次「爆開」:
     各招自己畫的爆炸不一定經過共用流程,用實際打到的位置最準 */
  let pend = [];
  const lastBoom = {};
  wrap('hit', function (e, info) {
    if (!info || info.src !== 'card' || !e) return;
    const key = V._cur != null ? V._cur : V.fxOfCard(info.card);
    if (!on(key)) return;
    if (V._frameHits <= 10) hitLux(e, info);
    if (pend.length < 24) pend.push({ x: e.x, z: e.z, key, elem: info.elem, amt: info.amt || 0, crit: info.crit });
  });
  wrap('update', function () {
    if (!pend.length) return;
    const t = V.G ? V.G.time : 0, groups = {};
    pend.forEach(h => (groups[h.key] = groups[h.key] || []).push(h));
    pend = [];
    for (const key in groups) {
      const hs = groups[key];
      if (t - (lastBoom[key] == null ? -9 : lastBoom[key]) < 0.4) continue;
      const sum = hs.reduce((a, h) => a + h.amt, 0);
      const small = hs.length < 2 && sum < 14 && !hs[0].crit;
      lastBoom[key] = t;
      let x = 0, z = 0;
      hs.forEach(h => { x += h.x; z += h.z; });
      x /= hs.length; z /= hs.length;
      const r = clamp(Math.max(...hs.map(h => Math.hypot(h.x - x, h.z - z))) + 1, 1.2, 4.5);
      const el = (hs[0].elem && hs[0].elem !== 'true' && hs[0].elem !== 'phys') ? hs[0].elem : (keyElem[key] || hs[0].elem);
      impact(x, z, small ? 1.1 : r, el, { big: sum >= 40, small, key });
    }
  });
  wrap('bullet', function (b) {
    if (b && b.src === 'card' && on(b.cx)) bulletLux(b);
  });
  wrap('zoneLook', function (z) {
    if (z && on(z.cx)) V.later(0, () => zoneLux(z));
  });

})();
