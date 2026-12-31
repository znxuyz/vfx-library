/* ============================================
   地下城 · 特效 3.2 · 遺物的「蓄能、疊層、冷卻完成」(特效庫 vfx-library 1.0 起)
   ────────────────────────────────────────────
   使用者 12/30 的規格:「疊層、蓄能及冷卻完成」也要有回饋;12/31:把檢查時沒觸發到的 228 項補完。
   逐項查下來,沒觸發的有兩種:
     1. 條件沒湊齊(機率、血量、特定的牌、特定的怪)—— 特效庫的 relic-cases.js 把條件真的做出來。
     2. 那個時機只在心裡記一筆(撿到骨骰、累積金幣、戴好面具、冷卻轉完),或是做了事但引擎的
        「有沒有發動」(relicSig)看不出來(吸掉敵彈、標記精英、多穿透一隻、把怪拉過來)—— 畫面上什麼都沒有。
   這一支補第 2 種,只看狀態、不改狀態:
     · full  真的做了事,只是引擎沒算到 → 放這件遺物自己的演出(04w5~04wB 的那一份)。
     · stack 疊層 / 累積:這件遺物的圖示浮在主角左肩旁,下面一排格子亮幾格(滿了一閃)。
     · ready 蓄滿、冷卻完成、每房 / 每層重新可用:圖示彈一下、邊上一圈光合起來 + 一顆星芒。
     · off   蓄好的效果被打掉、收起來:圖示暗下去、格子熄滅、往下落。
   不洗版:同一件 0.5 秒最多一次,同一時間最多 3 個,排成一直排;低畫質只留圖示與格子。
============================================ */
arcVfx2Defer(function () {
  const F = typeof ArcFx3 !== 'undefined' ? ArcFx3 : null, X = typeof ArcDirector !== 'undefined' ? ArcDirector.X : null;
  if (!F || !F.on || !X || !F.K || !F.RS || !F.RS.kit || typeof THREE === 'undefined' || typeof ArcRelicFx === 'undefined') return;
  const K = F.K, G = ArcGame, RS = F.RS, k2 = RS.kit, T = THREE, TAU = Math.PI * 2;
  const POOLC = { gen: 0xffd27a, rune: 0x5ab8ff, tarot: 0xd8a0ff, iching: 0x8ee0b0, astro: 0x8aa0ff, ganzhi: 0xffa860, alchemy: 0x9cff7a };
  const defOf = id => ARC_RELICS.find(d => d.id === id);

  /* ── 小模型 + 格子 ── */
  const live = [];
  const last = new Map();
  let dotG = null;
  const pipGeo = () => dotG || (dotG = (() => { const g = new T.CircleGeometry(0.1, 16); g.userData.shared = true; return g; })());
  /* 底襯貼圖:中間深、邊上一圈亮、外面柔 */
  const backTex = () => k2.tex('chgBack', 128, 128, (c, W, H) => { const r = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); r.addColorStop(0, 'rgba(44,34,64,0.92)'); r.addColorStop(0.45, 'rgba(30,23,46,0.9)'); r.addColorStop(0.64, 'rgba(22,16,34,0.8)'); r.addColorStop(0.74, 'rgba(255,255,255,0.85)'); r.addColorStop(0.8, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, W, H); });
  /* 遺物本來的圖示(跟畫面角落、圖鑑同一張):學生一眼認得是哪一件;沒有圖或載不到才用小模型 */
  const icoT = new Map();
  function icon(id) {
    if (typeof ART_BASE === 'undefined' || (typeof ARC_RELIC_NOART !== 'undefined' && ARC_RELIC_NOART.includes(id))) return null;
    let o = icoT.get(id); if (o) return o.bad ? null : o;
    o = { tex: null, bad: false, on: [] }; icoT.set(id, o);
    const ld = new T.TextureLoader(); ld.setCrossOrigin && ld.setCrossOrigin('anonymous');
    ld.load(`${ART_BASE}arcade/relics/relic-${id}.webp`, t => { t.userData = { shared: true }; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; else if (T.sRGBEncoding) t.encoding = T.sRGBEncoding; o.tex = t; o.on.splice(0).forEach(f => f(t)); }, undefined, () => { o.bad = true; o.on.length = 0; });
    return o;
  }
  K.relicIcon = icon;
  function cue(id, hook, kind, n, max) {
    const d = defOf(id), S = RS.sig[id], p = G.p; if (!d || !S || !p || !F.on) return false;
    const t = K.now(), l = last.get(id);
    if (l != null && t >= l && t - l < 0.5 && kind !== 'ready') return false;
    last.set(id, t);
    for (let i = live.length - 1; i >= 0; i--) if (live[i].dead()) live.splice(i, 1);
    const si = live.findIndex(q => q.id === id); if (si >= 0) { live[si].kill(); live.splice(si, 1); }
    if (live.length >= 3 || !K.budget(2)) return false;
    const used = new Set(live.map(q => q.slot)); let slot = 0; while (used.has(slot)) slot++;
    const id3 = 'relic.' + id + '.' + hook, c0 = POOLC[d.pool] || POOLC.gen, life = kind === 'ready' ? 1.15 : 0.95;
    F.as(id3, () => {
      const R0 = G.ownedRelic ? G.ownedRelic(id) : null;
      const ctx = { d, id, hook, tier: 1, lv: R0 ? R0.lv : 1, big: 1, sc: 1, S, mini: true };
      const g = new T.Group(), inner = new T.Group(); let mod = null;
      const ic = icon(id);
      if (ic) { const im = new T.MeshBasicMaterial({ map: ic.tex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, color: kind === 'off' ? 0x6a6478 : 0xffffff, opacity: 0 }), pl = new T.Mesh(k2.plane('chgIco', 1.36, 1.36), im); pl.renderOrder = 60; pl.visible = !!ic.tex; g.userData.ico = pl; g.add(pl); if (!ic.tex) ic.on.push(t => { im.map = t; im.needsUpdate = true; pl.visible = true; }); }
      else try { mod = S.model ? S.model(ctx) : null; } catch (e) { mod = null; }
      /* 每件遺物的模型大小差很多(羽毛很細、天秤很寬):量過外框,一律放大到 1.25 格、移到正中間 */
      let fit = 1;
      /* 動的部分(月亮慢慢被吃掉、心臟跳)照原本的待機動作,方向由這裡管:正面朝鏡頭、左右輕輕擺 */
      const pose = (tt, k) => { try { if (S.idle) S.idle(mod, tt, k, ctx); } catch (e) { } mod.position.set(0, 0, 0); mod.rotation.set(0, 0, 0); mod.scale.setScalar(1); };
      if (mod) {
        pose(0.8, 0.5);
        const bx = new T.Box3(), b1 = new T.Box3(), v = new T.Vector3();
        mod.updateMatrixWorld(true);
        mod.traverse(o => { if (o.isMesh && o.geometry && o.visible) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); b1.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld); if (isFinite(b1.min.x)) bx.union(b1); } });
        if (!bx.isEmpty()) { bx.getSize(v); fit = Math.min(4, 1.25 / Math.max(0.15, v.x, v.y, v.z)); const turn = new T.Group();
          /* 扁的模型(羽毛、梯子、網子)側面對著鏡頭會變成一條線:最薄的那一面轉去朝鏡頭 */
          if (v.y < v.z * 0.6 && v.y <= v.x) turn.rotation.x = Math.PI / 2; else if (v.x < v.z * 0.6 && v.x < v.y) turn.rotation.y = Math.PI / 2;
          bx.getCenter(v); const h = new T.Group(); h.add(mod); h.position.copy(v).multiplyScalar(-1); turn.add(h); inner.add(turn); } else inner.add(mod);
      }
      /* 底襯:一片所屬顏色的深色圓光,模型在哪種地板上都看得清楚 */
      const bm = new T.MeshBasicMaterial({ map: backTex(), color: c0, transparent: true, opacity: 0, depthWrite: false }), back = new T.Mesh(k2.plane('chgBack', 1, 1), bm);
      back.renderOrder = 19; g.add(back);
      g.add(inner);
      const row = new T.Group(), mats = [], N = max > 0 ? Math.min(max, 10) : 0;
      for (let i = 0; i < N; i++) {
        const lit = kind !== 'off' && i < Math.ceil(n / max * N), m = new T.MeshBasicMaterial({ color: lit ? c0 : 0x2a2634, transparent: true, opacity: 0, depthTest: false, depthWrite: false });
        if (lit) m.color.lerp(new T.Color(0xffffff), 0.35);
        const q = new T.Mesh(pipGeo(), m); q.position.set((i - (N - 1) / 2) * 0.26, 0, 0); q.renderOrder = 61; q.userData.new = lit && i === Math.ceil(n / max * N) - 1; row.add(q); mats.push([m, lit ? 1 : 0.6, q]);
      }
      g.add(row);
      let ringM = null;
      if (kind === 'ready') { ringM = k2.glow({ c: c0, e: 0xffffff, I: 1.6, rim: 0.6, core: 1 }); const rg = k2.mesh(k2.tor('chgRing', 0.84, 0.04, 6, 44), ringM); rg.renderOrder = 60; g.add(rg); g.userData.ring = rg; }
      let killed = false;
      const s0 = fit;
      const it = k2.show(g, life, (tt, k) => {
        const pp = G.p || p, q = G.camera && G.camera.quaternion, out = X.seg(tt, life - 0.3, life);
        g.position.set(pp.x - 1.55, 2.0 + slot * 1.75 + 0.12 * X.ease.out(X.seg(tt, 0, 0.25)) - (kind === 'off' ? 0.9 * X.ease.inQ(X.seg(tt, 0.2, life)) : 0), pp.z);
        if (mod) pose(tt + 0.6, k);
        if (q) inner.quaternion.copy(q); inner.rotateX(0.18); inner.rotateY(Math.sin(tt * 3) * 0.55);
        inner.scale.setScalar(s0 * (kind === 'ready' ? 1 + 0.25 * Math.sin(Math.min(1, tt / 0.35) * Math.PI) : kind === 'off' ? 1 - 0.35 * X.seg(tt, 0.15, life) : 1));
        const pl = g.userData.ico; if (pl) { if (q) pl.quaternion.copy(q); pl.rotateZ(Math.sin(tt * 3) * 0.08); pl.material.opacity = Math.min(1, tt / 0.12) * (1 - out); pl.scale.setScalar(kind === 'ready' ? 1 + 0.28 * Math.sin(Math.min(1, tt / 0.35) * Math.PI) : kind === 'off' ? 1 - 0.35 * X.seg(tt, 0.15, life) : 1 + 0.15 * Math.sin(Math.min(1, tt / 0.25) * Math.PI)); }
        if (q) { row.quaternion.copy(q); back.quaternion.copy(q); } row.position.set(0, -0.98, 0.3); back.scale.setScalar(2.15); bm.opacity = (kind === 'off' ? 0.6 : 0.95) * Math.min(1, tt / 0.12) * (1 - out);
        mats.forEach(([m, op, mm]) => { m.opacity = op * Math.min(1, tt / 0.1) * (1 - out); if (mm.userData.new) mm.scale.setScalar(1 + 1.1 * (1 - X.seg(tt, 0.05, 0.4))); });
        if (ringM) { const rr = g.userData.ring; if (q) rr.quaternion.copy(q); rr.scale.setScalar(1.5 - 0.5 * X.ease.out(X.seg(tt, 0, 0.35))); if (ringM.uniforms && ringM.uniforms.uA) ringM.uniforms.uA.value = X.seg(tt, 0, 0.15) * (1 - X.seg(tt, 0.45, 0.95)); }
        if (killed) g.visible = false;
      }, { in: 0.14, out: 0.3 });
      const born = t;
      live.push({ id, slot, dead: () => killed || !(K.now() >= born && K.now() - born < life), kill: () => { killed = true; } });
      if (kind === 'ready') X.later(0.3, () => { const pp = G.p || p; K.burst(pp.x - 1.55, 2.0 + slot * 1.75, pp.z, { c: 0xffffff, c1: c0, shape: 'star', n: 7, speed: 1.8, life: 0.4, I: 1.9, size: 0.1 }); });
      else if (kind === 'off') K.burst(p.x - 1.55, 2.0 + slot * 1.75, p.z, { c: 0xb0a8c0, c1: 0x3a3448, shape: 'shard', n: 7, speed: 1.6, life: 0.5, I: 0.9, size: 0.08, grav: 5 });
      F.played(id3);
      return it;
    });
    return true;
  }
  K.relicCue = cue;

  /* ── 哪一件、哪一個時機、看什麼 ──
     看的都是引擎本來就有的狀態(R.st、怪身上的記號、敵彈數量),前後比一下。 */
  const st = k => (R) => R.st[k];
  const cnt = k => () => { let n = 0; (G.enemies || []).forEach(e => { if (e[k]) n++; }); return n; };
  const eb = () => (G.ebullets || []).length;
  const stack = (k, max) => ({ get: st(k), kind: 'stack', max: typeof max === 'function' ? max : () => max });
  const ready = k => ({ get: st(k), kind: 'ready' });
  const reuse = k => ({ get: st(k), kind: 'reuse' });
  const cool = k => ({ get: st(k), kind: 'cool' });
  const until = k => ({ get: st(k), kind: 'until' });
  const need = R => R.L.need;
  const CH = {
    /* 做了事、引擎沒算到 */
    compass: { tick: { get: cnt('_compass'), kind: 'more' } },
    hermitLamp: { tick: { get: cnt('_lamp'), kind: 'more' } },
    uranusStone: { onHit: { get: eb, kind: 'less' } },
    fuxiMirror: { tick: { get: eb, kind: 'less' } },
    virgoBroom: { onRoom: { kind: 'always' }, tick: { get: st('t'), kind: 'rise' } },
    bell: { tick: { get: st('t'), kind: 'rise' } },
    hourglass: { onShieldBreak: { get: st('clear'), kind: 'diff' } },
    gungnir: { onShoot: { arg: b => b && b.pierce, kind: 'diff', quiet: true } },
    mercuryRetro: { onShoot: { arg: b => b && b._retro, kind: 'diff', quiet: true } },
    gravCore: { onHit: { arg: e => e && e._grav, kind: 'diff' } },
    xunFan: { tick: { kind: 'pull' } },
    jupiterCore: { tick: { get: () => { let s = 0; (G.zones || []).forEach(z => { if (!z.relic && !z.mech) s += Math.round(z.r * 20); }); return s; }, kind: 'grow', quiet: true } },
    chronosGlass: { onCast: { get: () => G.bt || 0, kind: 'diff' } },
    foldPage: { tick: { get: () => (G.p ? G.p.x + ',' + G.p.z : ''), kind: 'diff' }, onRoom: reuse('used') },
    wheelHub: { onCast: { get: R => (R.st.n || 0) + (typeof ArcCombat !== 'undefined' && ArcCombat.tarotAdv >= 1 ? 100 : 0), kind: 'hub' } },
    gzTortoise: { onCast: { get: st('until'), kind: 'diff' } },
    vowSeal: { onCast: until('until') },
    qianPivot: { onCast: { get: R => (R.st.kanWide ? 1 : 0) + (R.st.liExtra ? 2 : 0), kind: 'ready' }, onShoot: { get: st('kanWide'), kind: 'diff' } },
    kunStele: { tick: { get: R => ((G.zones || []).some(z => z.field) ? R.st.t : 0), kind: 'rise' } },
    emperorRod: { onCC: { get: st('used'), kind: 'diff' }, onRoom: reuse('used') },
    sowiloBadge: { onHit: { get: st('n'), kind: 'drop' } },
    gzCrowFeather: { onHit: { arg: e => (e && e.dot && e.dot.burn && e.dot.burn.n) || 0, kind: 'more' } },
    gzVermilion: { onHit: { arg: e => e && e._verm, kind: 'diff' } },
    arNigredoUrn: { onHit: { arg: e => e && e._urn, kind: 'diff' } },
    scorpioTail: { onHit: { arg: e => (e && e._poison && e._poison.until) || 0, kind: 'more' } },
    scorpioNeedle: { onHit: { arg: e => (e && e._poison && e._poison.until) || 0, kind: 'more' } },
    /* 疊層、累積 */
    eclipse: { onKill: { get: R => (R.st.ready ? 4 : R.st.n), kind: 'stack', max: () => 4 } },
    yggFruit: { onKill: stack('n', need) }, urdWell: { onCast: stack('n', need) }, bragiHarp: { onCast: stack('n', need) },
    boneCup: { onPickup: stack('n', R => Math.max(1, R.st.n || 1)) }, obsidianScythe: { onPickup: stack('n', 3) },
    goldScroll: { onPickup: stack('n', 5) }, goldBrick: { onPickup: stack('n', need) }, gzPiggy: { onPickup: stack('n', 20) },
    gzZodiac: { onCast: stack('n', need) }, arLadder: { onCast: stack('n', need) }, brokenCrown: { onHurt: stack('n', 3) },
    arTriad: { onCast: { get: R => Object.keys(R.st.seen || {}).length, kind: 'stack', max: () => 3 }, onRoom: reuse('done') },
    gzStemCrown: { onCast: { get: R => (R.st.ready ? R.L.need : R.st.n || 0), kind: 'stack', max: need } },
    blackHole: { onCast: stack('n', need) }, bottomless: { onCast: stack('n', need) },
    /* 蓄好了 */
    mask: { tick: ready('on'), onHurt: { get: st('on'), kind: 'off' } },
    silverNeedle: { onHit: ready('link') },
    odinEye: { tick: ready('ready') }, nibelung: { onGold: ready('ready') }, heartMirror: { onHurt: ready('ready') }, winterHorn: { onCast: ready('ready') },
    gzBrush: { onCast: ready('ready') }, tiwazSheath: { preCast: ready('go') }, styxCoin: { onHurt: until('until') },
    windBoots: { tick: { get: st('n'), kind: 'stack', max: () => 2 } },
    moonTide: { onRoom: { get: st('on'), kind: 'off' } },
    /* 冷卻轉完 */
    dreamNet: { tick: cool('cd') }, towerStone: { tick: cool('cd') }, crabShell: { tick: cool('cd') }, capricornHorn: { tick: cool('cd') },
    /* 每間房 / 每一層重新可用(上一間真的用掉過才亮) */
    copperDice: { onRoom: reuse('used') }, blankCard: { onRoom: reuse('used') },
    gzPestle: { onRoom: reuse('used') }, arDove: { onRoom: reuse('used') }, arAsh: { onRoom: reuse('used') }
  };
  K.relicChargeTable = CH;

  /* 排隊:emit 結束才放,這一輪引擎自己已經算「發動」的那一件就不重複 */
  let queue = null, fired = null;
  const push = q => { if (queue) queue.push(q); };
  function judge(id, hook, C, v0, v1, a, R) {
    switch (C.kind) {
      case 'always': return push({ id, hook, full: true, a });
      case 'more': if (v1 > v0) push({ id, hook, full: true, a }); return;
      case 'less': if (v1 < v0) push({ id, hook, full: true, a }); return;
      case 'rise': if (v1 > v0 + 0.5) push({ id, hook, full: true, a }); return;
      case 'drop': if (v0 > 0 && !v1) push({ id, hook, full: true, a }); return;
      case 'grow': if (v1 > v0) push({ id, hook, full: true, quiet: true, a }); return;
      case 'diff': if (v1 !== v0 && v1) push({ id, hook, full: true, quiet: C.quiet, a }); else if (v0 === true && !v1) push({ id, hook, full: true, a }); return;
      case 'pull': { if (!K.th('chg-pull-' + id, 1.6)) return; const z = (G.zones || []).find(q => q.field && (G.enemies || []).some(e => !e.boss && e.hp > 0 && Math.hypot(e.x - q.x, e.z - q.z) < q.r + 0.5)); if (z) push({ id, hook, full: true, quiet: true, a: { x: z.x, z: z.z, hp: 1 } }); return; }
      case 'hub': if (v1 >= 100 && v0 < 100) push({ id, hook, full: true, a }); else if (v1 !== v0) push({ id, hook, kind: 'stack', n: v1 % 100, max: R.L.need }); return;
      case 'stack': { const mx = C.max(R), n0 = v0 || 0, n1 = v1 || 0; if (n1 > n0) push({ id, hook, kind: n1 >= mx && mx > 1 ? 'ready' : 'stack', n: n1, max: mx }); return; }
      case 'ready': if (v1 && !v0 || (typeof v1 === 'number' && v1 > (v0 || 0))) push({ id, hook, kind: 'ready', n: 1, max: 0 }); return;
      case 'until': if (v1 > G.time && !(v0 > G.time)) push({ id, hook, kind: 'ready', n: 1, max: 0 }); return;
      case 'cool': if (v0 > 0 && v1 <= 0) push({ id, hook, kind: 'ready', n: 1, max: 0 }); return;
      case 'reuse': if (v0 && !v1) push({ id, hook, kind: 'ready', n: 1, max: 0 }); return;
      case 'off': if (v0 && !v1) push({ id, hook, kind: 'off', n: 0, max: 0 }); return;
    }
  }
  Object.keys(CH).forEach(id => {
    const h = ArcRelicFx[id]; if (!h) return;
    Object.keys(CH[id]).forEach(hook => {
      const f = h[hook], C = CH[id][hook]; if (typeof f !== 'function') return;
      h[hook] = function (g, R, a) {
        if (!F.on || !queue) return f.apply(this, arguments);
        let v0, v1;
        const see = () => (C.arg ? C.arg(a) : C.get ? C.get(R) : 0);
        try { v0 = see(); } catch (e) { }
        const r = f.apply(this, arguments);
        try { v1 = see(); judge(id, hook, C, v0, v1, a, R); } catch (e) { if (F.errs.length < 20) F.errs.push('relic charge ' + id + ': ' + (e && e.message || e)); }
        return r;
      };
    });
  });
  const rf0 = G.relicFired;
  G.relicFired = function (id) { if (fired) fired.add(id); return rf0.apply(this, arguments); };
  const emit0 = G.emit;
  G.emit = function (hook) {
    const q0 = queue, f0 = fired; queue = null; 
    /* 沒有遺物、或這一輪沒有要看的,一點負擔都沒有 */
    if (!F.on || !this.relics || !this.relics.length || !this.relics.some(R => CH[R.def.id] && CH[R.def.id][hook])) { try { return emit0.apply(this, arguments); } finally { queue = q0; } }
    const q = queue = [], fs = fired = new Set();
    try { return emit0.apply(this, arguments); }
    finally {
      queue = q0; fired = f0;
      for (const o of q) {
        if (fs.has(o.id)) continue;
        try {
          if (o.full) { if (typeof ArcUI !== 'undefined' && ArcUI.relicPing) ArcUI.relicPing(this, o.id, true); K.relicFireAt ? K.relicFireAt(o.id, hook, !!o.quiet, o.a) : K.relicFire(o.id, hook, !!o.quiet); }
          else cue(o.id, hook, o.kind, o.n, o.max);
        } catch (e) { if (F.errs.length < 20) F.errs.push('relic cue ' + o.id + ': ' + (e && e.message || e)); }
      }
    }
  };
});
