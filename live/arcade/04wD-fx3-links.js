/* ============================================
   地下城 · 特效 3.2 · 補完最後幾項(特效庫 vfx-library 1.0 起)
   ────────────────────────────────────────────
   12/31 使用者:「1-4補完」。這一支補的是「有這個機制、畫面上卻沒有自己的演出」的幾項:
     · chain.relics        0.3 秒內兩件以上的遺物一起發動:主角頭上一道弧,一起發動的遺物圖示一格一格接上去,
                           中間用光連起來,最後一起亮一下。以前只有「徽章版」遺物會連,每件遺物換成專屬演出後就沒有了。
     · school.split        塔羅分段:每一段在怪身上劃一道牌痕,第幾段就轉一個角度,看得出打了幾段。
     · school.iching.yao   記一爻:陽爻(一條長線)金色、陰爻(斷開的兩段)藍色,從主角飛去貼到怪身上。
     · school.iching.pass  爻氣流轉:剩下的爻從倒下的怪連成一串飛到下一隻。
     · talent.onKill       大招餘威回能量:倒下的怪身上一串藍光回到主角。
     · talent.shieldBurst  護盾碎裂反震:護盾的六角片真的炸出去,推到 2.6 格(跟原本的震退範圍一樣大)。
     · wake.w_rune1        覺醒「金符」:金幣加成升一格(每 50 金幣)的那一刻。
   只看狀態、不改狀態;範圍、傷害、機率都沒有動。
============================================ */
arcVfx2Defer(function () {
  const F = typeof ArcFx3 !== 'undefined' ? ArcFx3 : null, X = typeof ArcDirector !== 'undefined' ? ArcDirector.X : null;
  if (!F || !F.on || !X || !F.K || !F.RS || !F.RS.kit || typeof THREE === 'undefined') return;
  const K = F.K, G = ArcGame, k2 = F.RS.kit, T = THREE, TAU = Math.PI * 2, C = typeof ArcCombat !== 'undefined' ? ArcCombat : null;
  const eh = e => K.eh(e), P = () => G.p;
  const safe = (n, fn) => { try { fn(); } catch (er) { if (F.errs.length < 20) F.errs.push('links ' + n + ': ' + (er && er.message || er)); } };
  const as = (id, fn) => F.as(id, () => { fn(); F.played(id); });
  const wrap = (obj, k, fn, pre) => { const f = obj && obj[k]; if (typeof f !== 'function') return; obj[k] = function () { let s0; if (F.on && pre) try { s0 = pre.apply(this, arguments); } catch (er) { } const r = f.apply(this, arguments); if (F.on) safe(k, () => fn.call(this, arguments, r, s0)); return r; }; };
  const geo = (id, mk) => { const g = GEO[id] || (GEO[id] = mk()); g.userData.shared = true; return g; }, GEO = {};
  const flat = (o) => new T.MeshBasicMaterial(Object.assign({ transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false }, o));

  /* ═══════ 多件遺物一起發動 ═══════ */
  const POOLC = { gen: 0xffd27a, rune: 0x5ab8ff, tarot: 0xd8a0ff, iching: 0x8ee0b0, astro: 0x8aa0ff, ganzhi: 0xffa860, alchemy: 0x9cff7a };
  const recent = []; let link = null;
  const SPAN = 0.44, RAD = 2.5;
  function node(L, id) {
    const d = ARC_RELICS.find(q => q.id === id) || {}, c = POOLC[d.pool] || POOLC.gen, g = new T.Group();
    const back = new T.Mesh(geo('disc', () => new T.CircleGeometry(0.54, 28)), flat({ color: 0x1a1428 })); back.renderOrder = 62; g.add(back);
    const rim = new T.Mesh(geo('rim', () => new T.RingGeometry(0.51, 0.59, 32)), flat({ color: new T.Color(c).lerp(new T.Color(0xffffff), 0.3) })); rim.renderOrder = 63; g.add(rim);
    const mats = [[back.material, 0.82], [rim.material, 1]], ic = K.relicIcon && K.relicIcon(id);
    if (ic) { const m = flat({ map: ic.tex }), pl = new T.Mesh(geo('ico', () => new T.PlaneGeometry(0.98, 0.98)), m); pl.renderOrder = 64; pl.visible = !!ic.tex; if (!ic.tex) ic.on.push(t => { m.map = t; m.needsUpdate = true; pl.visible = true; }); g.add(pl); mats.push([m, 1]); }
    L.g.add(g); L.nodes.push({ id, c, g, mats, t: L.t, x: 0 });
    if (L.nodes.length > 1) { const m = flat({ color: 0xffe6a8, blending: T.AdditiveBlending }), ln = new T.Mesh(geo('line', () => new T.PlaneGeometry(1, 0.09)), m); ln.renderOrder = 61; L.g.add(ln); L.lines.push({ ln, m, t: L.t }); }
  }
  function chain(id, t) {
    for (let i = recent.length - 1; i >= 0; i--) if (t - recent[i].t > 0.3 || t < recent[i].t) recent.splice(i, 1);
    const other = recent.find(r => r.id !== id);
    recent.push({ id, t }); if (recent.length > 8) recent.shift();
    if (link && (link.dead || t < link.born)) link = null;
    if (link && link.t < link.close) {
      if (!link.nodes.some(n => n.id === id) && link.nodes.length < (K.low() ? 3 : 5)) { node(link, id); link.close = link.t + 0.42; link.end = link.close + 0.5; }
      return;
    }
    if (link || !other || !K.th('chainRel', 1.1) || !K.budget(3)) return;
    as('chain.relics', () => {
      const L = link = { g: new T.Group(), nodes: [], lines: [], t: 0, close: 0.42, end: 0.92, born: t, dead: false, flash: false };
      node(L, other.id); node(L, id);
      const it = k2.show(L.g, 3.2, (tt, k) => {
        const dt = Math.max(0, tt - L.t); L.t = tt; const p = P(), q = G.camera && G.camera.quaternion; if (!p || !q) return;
        const out = X.seg(tt, L.end - 0.25, L.end), n = L.nodes.length;
        if (tt >= L.end) { L.dead = true; L.g.visible = false; return; }
        L.g.position.set(p.x, 1.1, p.z); L.g.quaternion.copy(q);
        L.nodes.forEach((o, i) => { const want = (i - (n - 1) / 2) * SPAN; if (o.a == null) o.a = want; o.a += (want - o.a) * Math.min(1, dt * 14); const s = X.ease.out(X.seg(tt - o.t, 0, 0.16)), pop = 1 + 0.5 * (1 - X.seg(tt - o.t, 0.05, 0.3)) * s, fl = L.flash ? 0.25 * (1 - X.seg(tt, L.close, L.close + 0.3)) : 0; o.g.position.set(Math.sin(o.a) * RAD, Math.cos(o.a) * RAD, 0); o.g.scale.setScalar(Math.max(0.01, s) * (pop + fl)); o.mats.forEach(([m, op]) => { m.opacity = op * s * (1 - out); }); });
        L.lines.forEach((o, i) => { const a = L.nodes[i].g.position, b = L.nodes[i + 1].g.position, dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 0.01, gr = X.ease.out(X.seg(tt - o.t, 0.05, 0.22)); o.ln.position.set(a.x + dx * gr / 2, a.y + dy * gr / 2, 0); o.ln.rotation.z = Math.atan2(dy, dx); o.ln.scale.set(Math.max(0.01, len * gr), 1 + (L.flash ? 1.2 * (1 - X.seg(tt, L.close, L.close + 0.3)) : 0), 1); o.m.opacity = 0.9 * (1 - out); });
        if (!L.flash && tt >= L.close) { L.flash = true; K.ring(p.x, p.z, 1.2 + n * 0.35, { c: 0xffd070, e: 0xffffff, I: 1.3, w: 0.06, life: 0.45 }); L.nodes.forEach(o => K.burst(p.x + Math.sin(o.a) * RAD, 1.1 + Math.cos(o.a) * RAD * 0.75, p.z - Math.cos(o.a) * RAD * 0.6, { c: 0xffffff, c1: o.c, shape: 'star', n: 4, speed: 1.6, life: 0.4, I: 1.7, size: 0.09 })); }
      }, { in: 0, out: 0 });
      if (!it) link = null;
    });
  }
  const own0 = K.relicOwn;
  if (own0) K.relicOwn = function (id, kind) { const r = own0.apply(this, arguments); if (r && kind === 'fire' && F.on) safe('chain', () => chain(id, K.now())); return r; };
  F.def('chain.relics', '0.3 秒內兩件以上遺物一起發動:主角頭上一道弧,一起發動的遺物圖示接成一串、用光連起來,最後一起亮一下');

  /* ═══════ 塔羅:每一段一道牌痕 ═══════ */
  if (C) {
    const slashT = () => k2.tex('segSlash', 128, 32, (c, W, H) => { const g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.35, 'rgba(255,240,255,1)'); g.addColorStop(0.7, 'rgba(230,180,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, H / 2); c.quadraticCurveTo(W / 2, 0, W, H / 2); c.quadraticCurveTo(W / 2, H, 0, H / 2); c.fill(); });
    wrap(G, 'damage', (a, r) => {
      const e = a[0], o = a[2] || {}; if (!o.seg || !(r > 0) || !e || K.low()) return;
      const t = K.now(); if (!(t - e._sgT < 0.35)) e._sgN = 0; e._sgT = t; const n = e._sgN = (e._sgN || 0) + 1;
      if (!K.th('seg', 0.05) || !K.budget(1)) return;
      as('school.split', () => {
        const m = flat({ map: slashT(), color: o.segCrit ? 0xffe080 : 0xd8a0ff, blending: T.AdditiveBlending, depthTest: true }), s = new T.Mesh(geo('slash', () => new T.PlaneGeometry(1, 0.2)), m), ang = -0.6 + (n % 5) * 0.62 + (n % 2) * 0.35, R0 = (e.r || 0.5) * 2 + 0.9, g = new T.Group(); s.rotation.z = ang; g.add(s);
        k2.show(g, 0.26, (tt, k) => { g.position.set(e.x, eh(e) + 0.1, e.z); if (G.camera) g.quaternion.copy(G.camera.quaternion); s.scale.set(R0 * X.ease.out(Math.min(1, k * 2.4)), 1.5 * (1 - k * 0.7), 1); s.position.set(Math.cos(ang) * (k - 0.3) * 0.3, Math.sin(ang) * (k - 0.3) * 0.3, 0.6); m.opacity = 0.85 * (1 - X.seg(k, 0.45, 1)); }, { in: 0, out: 0 });
      });
    });
    F.def('school.split', '塔羅分段傷害:每一段在怪身上劃一道牌痕,第幾段轉一個角度;爆擊多出來的那一段是金色');

    /* ═══════ 易經:一爻一爻貼到怪身上 ═══════ */
    const YC = [0xffd98a, 0x8ab8ff];
    const yaoG = (yang) => { const g = new T.Group(), m = flat({ color: new T.Color(YC[yang ? 0 : 1]).lerp(new T.Color(0xffffff), 0.25) }); (yang ? [[0, 0.72]] : [[-0.21, 0.3], [0.21, 0.3]]).forEach(([x, w]) => { const q = new T.Mesh(geo('bar', () => new T.PlaneGeometry(1, 0.13)), m); q.position.x = x; q.scale.x = w; q.renderOrder = 60; g.add(q); }); g.userData.m = m; return g; };
    /* from、to 都是會動的東西;飛到了貼一下就散 */
    function yaoFly(from, to, yang, i, life) {
      if (!K.budget(1)) return; const g = yaoG(yang), m = g.userData.m, sx = from.x, sz = from.z, sy = from === P() ? 1.5 : eh(from);
      k2.show(g, life, (tt, k) => { const f = X.ease.inOut ? X.ease.inOut(X.seg(k, 0, 0.6)) : X.seg(k, 0, 0.6), hy = eh(to) + 0.55 + i * 0.2; g.position.set(sx + (to.x - sx) * f, sy + (hy - sy) * f + Math.sin(f * Math.PI) * 0.6, sz + (to.z - sz) * f); if (G.camera) g.quaternion.copy(G.camera.quaternion); const hit = X.seg(k, 0.6, 0.72) * (1 - X.seg(k, 0.72, 0.95)); g.scale.setScalar(0.85 + 0.6 * hit); m.opacity = Math.min(1, k * 8) * (1 - X.seg(k, 0.78, 1)); }, { in: 0, out: 0 });
      if (!K.low()) X.later(life * 0.6, () => { if (K.alive(to)) K.burst(to.x, eh(to) + 0.55 + i * 0.2, to.z, { c: 0xffffff, c1: YC[yang ? 0 : 1], shape: 'dot', n: 5, speed: 1.4, life: 0.3, I: 1.4, size: 0.06 }); });
    }
    wrap(C, 'addYao', (a, r, h0) => {
      const e = a[1], h = e && e.hex, p = P(); if (!h || !p) return; const y = Math.max(0, h.yang - h0[0]), n = Math.max(0, h.yin - h0[1]); if (!(y + n) || !K.th('yao' + (e.id || e._yk || (e._yk = Math.random())), 0.12)) return;
      as('school.iching.yao', () => { let i = 0; for (let j = 0; j < Math.min(3, y); j++) yaoFly(p, e, true, i++, 0.55); for (let j = 0; j < Math.min(3, n); j++) yaoFly(p, e, false, i++, 0.55); });
    }, (g, e) => (e && e.hex && G.time < e.hex.until ? [e.hex.yang, e.hex.yin] : [0, 0]));
    F.def('school.iching.yao', '記爻:陽爻(一條長線)金色、陰爻(斷開兩段)藍色,從主角飛去貼到怪頭上,一次記幾爻就飛幾條');
    let passTo = null;
    wrap(C, 'passYao', (a, r) => {
      const e = a[1], t = passTo; passTo = null; if (!e || !t) return; const y = Math.max(0, t.h.yang - t.y), n = Math.max(0, t.h.yin - t.n); if (!(y + n)) return;
      as('school.iching.pass', () => { let i = 0; for (let j = 0; j < y; j++, i++) X.later(i * 0.07, () => { if (K.alive(t.e)) yaoFly(e, t.e, true, j, 0.7); }); for (let j = 0; j < n; j++, i++) X.later(i * 0.07, () => { if (K.alive(t.e)) yaoFly(e, t.e, false, y + j, 0.7); }); K.ring(e.x, e.z, (e.r || 0.5) * 1.8, { c: 0x8ee0b0, e: 0xffffff, I: 1, w: 0.05, life: 0.4 }); });
    }, (g, e, h) => { passTo = null; if (!h || h.boom || !(h.yang + h.yin)) return; const t = G.nearest(e.x, e.z, 4, o => o !== e && o.hp > 0 && o.spawn <= 0); if (!t) return; const live = t.hex && G.time < t.hex.until; passTo = { e: t, y: live ? t.hex.yang : 0, n: live ? t.hex.yin : 0, get h() { return t.hex || { yang: 0, yin: 0 }; } }; });
    F.def('school.iching.pass', '爻氣流轉:倒下的怪身上剩下的爻一條接一條飛到旁邊的怪頭上,看得出流過去幾陽幾陰');
  }

  /* ═══════ 天賦 ═══════ */
  let dying = null;
  const kill0 = G.kill;
  G.kill = function (e) { const p = dying; dying = e; try { return kill0.apply(this, arguments); } finally { dying = p; } };
  const back = (e, c, c1, n) => X.toHero(e.x, eh(e), e.z, { n, c, e: c1, I: 1.7, w: 0.11, jit: 0.7, spread: 0.18, dur: 0.42 });
  wrap(G, 'talOnKill', (a, r, s0) => {
    const p = P(), e = dying; if (!p || !e || !s0) return; const en = p.energy > s0[0] + 0.01, hp = p.hp > s0[1] + 0.01; if (!en && !hp) return;
    if (!K.th('talKill', 0.12)) return;
    as('talent.onKill', () => { back(e, hp ? 0x40d070 : 0x3a9aff, hp ? 0xe8ffe8 : 0xe0f6ff, K.low() ? 3 : 6); K.ring(e.x, e.z, (e.r || 0.5) * 1.6, { c: hp ? 0x5ae080 : 0x5ab8ff, e: 0xffffff, I: 1.1, w: 0.05, life: 0.35 }); X.later(0.42, () => { const q = P(); if (q) K.burst(q.x, 1, q.z, { c: 0xffffff, c1: hp ? 0x5ae080 : 0x5ab8ff, shape: 'star', n: 6, speed: 1.8, life: 0.35, I: 1.6, size: 0.08 }); }); });
  }, function () { const p = G.p; return p ? [p.energy, p.hp] : null; });
  F.def('talent.onKill', '天賦擊殺效果:回能量是藍光、回生命是綠光,從倒下的怪流回主角');
  const hexG = () => geo('hexp', () => { const g = new T.CylinderGeometry(0.3, 0.3, 0.05, 6); g.rotateX(Math.PI / 2); return g; });
  wrap(G, 'talShieldBurst', () => {
    const p = P(); if (!p || !(G.stat && G.stat('T_ShieldBurst'))) return;
    as('talent.shieldBurst', () => {
      const x = p.x, z = p.z, n = K.low() ? 6 : K.high() ? 14 : 10;
      if (K.budget(1)) { const g = new T.Group(), m = K.mat('ice'), L = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + (i % 2) * 0.2, q = new T.Mesh(hexG(), m); g.add(q); L.push([q, a, 0.5 + (i % 3) * 0.45, 0.85 + Math.random() * 0.3]); }
        k2.show(g, 0.62, (tt, k) => { const f = X.ease.out(k); L.forEach(([q, a, y, s]) => { const R0 = 0.7 + 1.9 * f * s; q.position.set(x + Math.sin(a) * R0, y + Math.sin(k * Math.PI) * 0.35, z + Math.cos(a) * R0); q.rotation.set(k * 4 * s, a, k * 3, 'YXZ'); q.scale.setScalar(Math.max(0.01, 1.15 * (1 - X.seg(k, 0.55, 1)))); }); }, { in: 0, out: 0 }); }
      K.ring(x, z, 2.6, { c: 0x6ab8ff, e: 0xffffff, I: 1.5, w: 0.08, life: 0.42 });
      K.burst(x, 0.9, z, { c: 0xffffff, c1: 0x5aa8ff, shape: 'shard', n: 16, speed: 5, el: 0.25, life: 0.4, I: 1.6 });
    });
  });
  F.def('talent.shieldBurst', '護盾破裂反震:六角護盾片往外炸到 2.6 格(跟原本的震退範圍一樣大)');

  /* ═══════ 覺醒「金符」:金幣加成升一格的那一刻 ═══════ */
  let gStep = null, gRun = null;
  const up0 = G.update;
  G.update = function () {
    const r = up0.apply(this, arguments);
    if (F.on && this.opt && this.opt.school === 'rune' && this.p) {
      const s = Math.min(20, Math.floor((this.p.gold || 0) / 50));
      if (gRun === this.run && gStep != null && s > gStep && this.stat && this.stat('T_rune_Gold')) safe('gold', () => { const p = P(); as('wake.w_rune1', () => {
        K.stamp('ᚠ', p.x, p.z, 1.5, { c: 0xff9a10, e: 0xffc850, life: 1.2, I: 1.1 }); K.glyph('ᚠ', p.x, 2.7, p.z, { c: 0xff9a10, e: 0xffc850, s: 1.05, life: 1, rise: 0.35, I: 1.1 }); K.ring(p.x, p.z, 1.6, { c: 0xffa820, e: 0xffd870, I: 0.95, w: 0.06, life: 0.5 });
        const n = K.low() ? 5 : 10; for (let i = 0; i < n; i++) { const a = i / n * TAU; K.pt({ x: p.x + Math.sin(a) * 1.5, y: 0.2, z: p.z + Math.cos(a) * 1.5, vx: -Math.sin(a) * 1.9, vy: 2.6, vz: -Math.cos(a) * 1.9, life: 0.7, c: 0xffc840, c1: 0xe08a10, I: 1.1, size: 0.24, size1: 0.09, shape: 'ring', grav: 1.5 }); }
      }); });
      gStep = s; gRun = this.run;
    } else gStep = null;
    return r;
  };
});
