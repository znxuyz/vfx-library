/* 特效庫試招台:播放「特效總表」(fx-catalog.json)裡的一項
   ────────────────────────────────────────────
   跑的是真的地下城引擎(index.html 從地下城網站載進來的同一份程式),這裡只負責「把那個情況叫出來」:
   怪物真的出場、真的出招,Boss 真的放必殺技,遺物真的裝上、真的觸發,狀態真的掛上。
   試招台的主角不會死、能量用不完;怪物除了「打倒」那一項以外打不死。
   不會碰任何存檔(試招台用的是訪客存檔、onSave 什麼都不做)。

   ArcFxPlay.play(項目, { aim, lay, done })   回傳這一項大概要看幾秒
   ArcFxPlay.stress(項目陣列)               同時播好幾項(壓力測試) */
(function () {
  const P = {};
  const G = () => ArcGame;
  const TAU = Math.PI * 2;
  let timers = [];
  const later = (t, fn) => { const h = setTimeout(() => { try { fn(); } catch (e) { console.warn('fx-play', e); } }, t * 1000 / Math.max(0.2, P.slow || 1)); timers.push(h); return h; };
  /* 暫時加屬性(覺醒、天賦那幾項要真的點了才會發動):只加在試招台這一場的屬性表上,停下來就還原 */
  let modBack = null;
  const mod = m => { const b = G().base; modBack = modBack || {}; Object.keys(m).forEach(k => { if (!(k in modBack)) modBack[k] = b[k]; b[k] = (b[k] || 0) + m[k]; }); };
  const unmod = () => { if (!modBack) return; const b = G().base; Object.keys(modBack).forEach(k => { if (modBack[k] == null) delete b[k]; else b[k] = modBack[k]; }); modBack = null; };
  P.mod = mod; P.unmod = unmod;
  P.stop = () => { timers.forEach(clearTimeout); timers = []; unmod(); P.watch = null; gate = null; if (P.cond && P.cond.move) try { const k = G().keys; k.a = k.d = false; } catch (e) { } P.cond = null; };
  P.slow = 1;
  /* 試招台自己的狀態:freeze = 怪物不動不攻擊(放技能時用);mortal = 這一隻可以被打倒 */
  P.freeze = true;
  const clear0 = () => {
    const g = G();
    g.enemies.forEach(e => { try { g.removeMesh(e.mesh); g.removeMesh(e.tele); if (e.lineMark) g.removeMesh(e.lineMark); } catch (er) { } });
    g.enemies.length = 0; g.boss = null;
    try { g.ebullets && g.ebullets.forEach(b => g.removeMesh(b.mesh)); g.ebullets && (g.ebullets.length = 0); } catch (e) { }
    try { if (typeof ArcUI !== 'undefined' && ArcUI.bossBar) ArcUI.bossBar(null); } catch (e) { }
  };
  P.clear = clear0;
  const clear = () => P.clear();
  /* 平常主角不會死、能量用不完;要測「血量低」的遺物時(P.cond.frac)把生命維持在那個比例 */
  P.cond = null;
  const tough = () => { const g = G(), c = P.cond; if (c && c.frac) { const m = g.stat('Max_HP'); if (g.p.hp > m * c.frac + 12 || g.p.hp < m * c.frac * 0.6) g.p.hp = Math.max(1, m * c.frac); } else { g.p.hp = Math.max(g.p.hp, 9999); g.p.maxHp = Math.max(g.p.maxHp, 9999); } if (!(c && c.energy)) g.p.energy = 999;
    if (c && g.keys) { const mv = c.move && (g.time || 0) < c.t0 + c.move; ['a', 'd'].forEach(k => { if (c.move) g.keys[k] = false; }); if (mv) g.keys[Math.floor(((g.time || 0) - c.t0) / 0.8) % 2 ? 'a' : 'd'] = true; } };
  const ahead = (d, side) => { const g = G(), a = P.aim || Math.PI; return { x: g.p.x + Math.sin(a) * d + Math.cos(a) * (side || 0), z: g.p.z + Math.cos(a) * d - Math.sin(a) * (side || 0) }; };
  const dist = () => ({ near: 4.5, far: 8.5, crowd: 5, empty: 5, wall: 4 })[P.lay || 'near'] || 4.5;
  const spawn = (kind, o, d, side) => {
    const g = G(), pos = ahead(d == null ? dist() : d, side || 0);
    const e = g.spawnAt(pos, kind, Object.assign({ delay: 0.01 }, o || {}));
    e._fxImmortal = true;
    return e;
  };
  /* 打不死(只有「打倒」那一項會拿掉) */
  P.tick = function () {
    const g = G(); tough(); tickWatch();
    /* 怪全打倒了:試招台不換波、不過關 */
    if (!g.enemies.length && g.phase === 'fight') g.phase = 'gap';
    g.enemies.forEach(e => {
      if (e._labHp) { if (e._fxImmortal && e.hp < e._labHp) e.hp = e._labHp; }   /* Boss 測試:停在那個階段的血量 */
      else if (e._fxImmortal && e.hp < e.maxHp * 0.25) e.hp = e.maxHp * 0.6;
      if (P.freeze) { e.speed = 0; e.cd = 999; }
    });
  };
  const floorFor = f => { const g = G(); g.floor = Math.max(1, f | 0); };

  /* ── 各種項目 ── */
  const FOE_ACTS = { spawn: 0.8, death: 2, hit: 2 };
  function foe(it, o) {
    const p = it.play, g = G(), def = ARC_ENEMIES[p.kind];
    P.freeze = false; clear();
    floorFor((ARC_ENEMY_FROM[p.kind] || 1) + 1);
    const n = P.lay === 'crowd' ? 4 : 1;
    const es = [];
    for (let i = 0; i < n; i++) {
      const e = spawn(p.kind, { elite: !!p.elite, delay: p.act === 'spawn' ? 0.8 : 0.01 }, p.act === 'attack' ? 1.6 : null, (i - (n - 1) / 2) * 1.8);
      e.cd = 0.4 + i * 0.25; es.push(e);
    }
    if (p.act === 'spawn') later(0.9, () => { P.freeze = true; });
    else if (!/^(hit|death)$/.test(p.act)) watch(it, () => { later(1.2, () => { P.freeze = true; }); }, 8);
    if (p.act === 'hit') { P.freeze = true; later(0.5, () => es.forEach(e => { g.damage(e, 6, { elem: (def.weak || ['phys'])[0], src: 'card' }); })); later(1.0, () => es.forEach(e => g.damage(e, 9, { elem: 'phys', src: 'card', crit: true }))); }
    if (p.act === 'death') { P.freeze = true; later(0.6, () => es.forEach(e => { e._fxImmortal = false; e.hp = 1; g.damage(e, 999, { elem: 'phys', src: 'card' }); })); }
    return FOE_ACTS[p.act] || 6;
  }
  function elite(it) {
    const p = it.play, g = G();
    P.freeze = false; clear(); floorFor(45);
    const e = spawn('brute', { elite: true, delay: p.act === 'spawn' ? 0.8 : 0.01 });
    e.affix = [];
    if (p.aff) { e.affix = [p.aff]; if (p.aff === 'shield') e.shield = e.shieldMax = e.maxHp * 0.3; }
    e.cd = 2;
    if (p.act === 'spawn') later(1, () => { P.freeze = true; });
    if (p.act === 'slam' || /blink/.test(it.id)) watch(it, () => { later(1.6, () => { P.freeze = true; }); }, 9);
    if (p.act === 'tick') { for (let t = 0.4; t < 6; t += 0.35) later(t, () => { try { g.damage(e, 3, { elem: 'phys', src: 'card' }); } catch (er) { } }); }
    if (p.act === 'death' || p.aff === 'split' || p.aff === 'bomb') later(p.act === 'death' ? 0.8 : 3, () => { e._fxImmortal = false; e.hp = 1; g.damage(e, 9999, { elem: 'phys', src: 'card' }); });
    return p.act === 'spawn' ? 1.2 : 6.5;
  }
  /* ── 只播選到的那一段 ──
     使用者 12/30:「我選擇要看 boss 特定技能時他只播放特定部分而不是全部」。
     Boss 的 AI 照樣是真的,但被「閘門」管著:hold = 不准開始新的動作(手上正在做的照樣做完);
     allow = 還可以開始幾個新動作;watch = 等這一項的特效足跡真的出現(新舊兩邊都看得到足跡),出現了就 hold。 */
  let gate = null;
  function installGate() {
    const g = G();
    if (g.bossAI && g.bossAI.__fxGate) return;
    const f = g.bossAI;
    g.bossAI = function (e, dt) {
      const q = gate;
      if (q && q.e === e) {
        if (q.cutUlt && e.kit && e.kit.ult && this.time >= e.kit.ult.until - 0.03) { e.kit.ult = null; if (e.act && e.act.keep) e.act = null; q.cutUlt = false; q.frozen = true; e.cd = 99; return; }
        if (q.frozen && !e.act) { const p = this.p; e.face = Math.atan2(p.x - e.x, p.z - e.z); return; }
        if (q.base) { e.kitOff = true; e.cd = Math.max(e.cd || 0, q.cdHold ? 999 : 0); }
      }
      return f.apply(this, arguments);
    };
    g.bossAI.__fxGate = true;
  }
  /* 這一項的特效足跡(試招台開著 ArcFxTrace)次數 */
  const traced = ids => { const T = typeof ArcFxTrace !== 'undefined' ? ArcFxTrace : null; if (!T || !T.log) return 0; let n = 0; ids.forEach(c => { const m = T.log[c]; if (m) Object.keys(m).forEach(k => n += m[k]); }); return n; };
  P.watch = null;
  const watch = (it, then, maxT) => { const ids = (it.trace && it.trace.length ? it.trace : [it.id]); P.watch = { ids, n0: traced(ids), then, t0: G().time || 0, max: maxT || 9 }; };
  const tickWatch = () => { const w = P.watch; if (!w) return; if (traced(w.ids) > w.n0 || (G().time || 0) - w.t0 > w.max || (G().time || 0) < w.t0) { P.watch = null; try { w.then(); } catch (e) { } } };
  /* 原本那一層 AI 的第幾步會出哪一種招(e.step 除以 3 的餘數;特效庫 0.90.1 在 Node 裡逐隻量的),選一般招式時直接從那一步開始 */
  const BOSS_STEP = {"knight":{"lunge":0,"shot":1},"treant":{"shot":0,"tele":2},"warden":{"shot":0},"whale":{"lunge":0,"tele":1,"ability":1},"bellwarden":{"tele":0},"clockmaster":{"arc":0,"lunge":1},"mechwarden":{"shot":0,"lunge":1},"mushqueen":{"tele":0,"shot":1},"sporewarden":{"lunge":0},"drumbeast":{"tele":0},"skywarden":{"tele":0,"shot":1},"owlsage":{"tele":0,"shot":1},"starwarden":{"tele":0,"lunge":1},"prismdragon":{"lunge":0,"tele":1,"ability":1,"shot":2},"chaostrue":{"shot":0}};
  /* 跟 03g-boss-kit.js 的 h0 一樣的出招工具(直接叫某一招時用) */
  const mkH = (g, e) => {
    const S = g.scale(g.floor).dmg, dmgK = g.weak(e), aTo = Math.atan2(g.p.x - e.x, g.p.z - e.z);
    const shotKind = { knight: 'blade', treant: 'thorn', warden: 'chaos', clockmaster: 'gear', mechwarden: 'gear', whale: 'bubble', mushqueen: 'bubble', sporewarden: 'thorn', skywarden: 'blade', owlsage: 'page', prismdragon: 'shard', chaostrue: 'chaos' }[e.type] || 'orb';
    const shotR = { blade: 0.3, thorn: 0.2, chaos: 0.3, gear: 0.24, bubble: 0.42 }[shotKind] || 0.22;
    const shot = (a, speed, dmg, color, extra) => g.enemyShot(e.x, e.z, a, speed, dmg * S * dmgK, color, Object.assign({ kind: shotKind, boss: true, r: shotR }, extra));
    const ring = (n, speed, dmg, color, off) => { for (let i = 0; i < n; i++) shot((off || 0) + i / n * TAU, speed, dmg, color); };
    return { S, dmgK, aTo, shot, ring, D: e.dmg * dmgK };
  };
  function boss(it) {
    const p = it.play, g = G(), K = ArcBossKit;
    P.freeze = false; clear(); installGate(); gate = null; P.watch = null;
    floorFor(p.f || 3);
    const kind = g.floorKind(g.floor) || 'boss';
    const a = p.act;
    /* 不是「登場」那一項:登場的演出不放(怪照樣出現;叫出來的那一下先關掉 3.0) */
    const F3 = typeof ArcFx3 !== 'undefined' ? ArcFx3 : null, on0 = F3 && a !== 'spawn' ? F3.on : null;
    if (on0) F3.on = false;
    try { g.spawnBoss(kind === 'gate' ? 'gate' : kind === 'mini' ? 'mini' : 'boss'); } catch (er) { const e0 = spawn(p.type, { boss: true, delay: 0.6 }); g.boss = e0; }
    finally { if (on0) F3.on = true; }
    const e = g.boss; if (!e) return 2;
    e._fxImmortal = true; e.cd = 99;
    const q = gate = { e, frozen: true };
    const hold = () => { q.frozen = true; q.base = false; e.cd = 99; };
    const P0 = K.patternOf && e.kit ? K.patternOf(e) : null;
    if (a === 'spawn') return 2.5;
    if (/^move\./.test(a)) {
      /* 直接叫那一招(這一層的節奏表裡不一定有它),叫完就不再出別的招 */
      const k = a.slice(5);
      later(0.8, () => { const f = K.MOVES && K.MOVES[k]; if (f) { e.face = Math.atan2(g.p.x - e.x, g.p.z - e.z); try { f(g, e, mkH(g, e)); } catch (er) { console.warn('fx-play move', k, er); } } hold(); });
      return 5;
    }
    if (a === 'ultCharge' || a === 'ultRelease') {
      if (a === 'ultCharge') {
        later(0.8, () => { q.frozen = false; K.castUlt(g, e, 'h60'); });
        /* 只看蓄力:蓄力快結束時把這一招收掉,不放出來 */
        const U = (K.ULT || {})[e.type] || {}, c = Math.max(0.6, (U.charge || 2) - 0.08);
        later(0.8 + c, () => { if (e.kit) { e.kit.charge = null; e.kit.ult = null; } if (e.act && e.act.ult) e.act = null; if (e.mesh && e.mesh.userData) e.mesh.userData.ultGlow = 0; hold(); });
        return 1 + c + 0.6;
      }
      /* 只看放出:不蓄力,直接放;放完(必殺技的持續時間)就停,不接著放破綻 */
      later(0.8, () => {
        const U = (K.ULT || {})[e.type] || {}, name = U.name || '';
        let dur = 3;
        try { dur = K.ULTS[e.type](g, e, mkH(g, e)) || 3; } catch (er) { console.warn('fx-play ult', er); }
        if (e.kit) e.kit.ult = { until: g.time + dur, name };
        try { if (K.onRelease) K.onRelease(g, e, 'h60', name, dur); } catch (er) { }
        q.frozen = false; q.cutUlt = true;
      });
      return 6;
    }
    if (a === 'rest') { later(0.8, () => { q.frozen = false; K.startRest(g, e, 3, 'done'); }); later(4, hold); return 4.2; }
    if (a === 'phase') { later(0.8, () => { q.frozen = false; q.base = true; q.cdHold = true; e.hpFloor = 0; e.hp = e.maxHp * (e.def.phases === 3 ? 0.62 : 0.48); watch(it, hold, 4); }); return 3.5; }
    if (a === 'aff') { later(0.8, () => { try { K.onAff && K.onAff(g, e); } catch (er) { } }); return 3; }
    if (a === 'death') { later(0.8, () => { e._fxImmortal = false; e.hpFloor = 0; e.hp = 1; g.damage(e, 1e7, { elem: 'true', src: 'card' }); }); return 4; }
    /* 一般招式(預警、衝鋒、遠程、閃電、衝擊、光束、專屬能力…):原本那一層的 AI 出招,出現這一項就停 */
    later(0.8, () => { const st = (BOSS_STEP[e.type] || {})[a]; if (st != null) e.step = st; q.frozen = false; q.base = true; e.cd = 0; watch(it, hold, 8); });
    return e.type === 'prismdragon' && a === 'shot' ? 7 : 5;
  }
  /* 遺物:裝上(取得那一下的特效就是真的取得),再把會讓它發動的情況做出來 */
  /* 遺物劇本(relic-cases.js)用的小工具:全部走遊戲自己的入口 */
  function helper(R, sch) {
    const g = G();
    const H = {
      G: g, R, at: (t, fn) => later(0.4 + t, fn), sch,
      st: (k, v) => { R.st[k] = v; }, soon: (k, v) => later(0.35, () => { R.st[k] = v == null ? 0.06 : v; }),
      e: i => g.enemies[Math.min(i || 0, g.enemies.length - 1)], each: fn => g.enemies.forEach(fn),
      lucky: fn => { const r0 = g.rand; g.rand = () => 0; try { return fn(); } finally { g.rand = r0; } },
      hit: (i, o, n) => { const e = H.e(i); if (e) g.damage(e, n || 6, Object.assign({ src: 'card' }, o || { elem: 'phys' })); },
      aoe: (o, r) => { const e = H.e(1) || H.e(0); if (e) g.aoe(e.x, e.z, r || 2.6, 6, Object.assign({ src: 'card' }, o)); },
      low: (i, k) => { const e = H.e(i); if (e) { e._fxImmortal = false; e.hp = e.maxHp * k; } },
      kill: () => { const e = g.enemies.find(x => !x.boss) || g.enemies[0]; if (e) { e._fxImmortal = false; e.hp = 1; g.damage(e, 99, { elem: 'phys', src: 'card' }); } },
      hurt: (n, o) => { g.phase = 'fight'; g.p.iframe = 0; g.p.invuln = 0; g.hurt(n, Object.assign({ from: g.enemies[0] }, o || {})); },
      cast: id => castAny(id || arcDeck(sch).cards[0].id),
      dash: d => g.dash(P.aim || Math.PI, d || 3.4, 18),
      pick: (kind, color) => { g.pickup(g.p.x + 0.5, g.p.z, kind, 1, { color }); const k = g.pickups[g.pickups.length - 1]; k.vx = k.vz = 0; k.age = 0.3; },
      /* 撿金幣;now = 這一下就撿到(要「一定中」的機率時用) */
      gold: (n, now) => { for (let i = 0; i < n; i++) H.pick('gold'); if (now) { const k = g.pickups[g.pickups.length - 1]; k.x = g.p.x; k.z = g.p.z; k.age = 1; k.y = 0.3; k.vy = 0; g.updatePickups(0.001); } },
      room: () => g.emit('onRoom'),
      brk: i => { const e = H.e(i); if (e && e.tough) { e.tough.v = 0; ArcCombat.breakEnemy(g, e, 'phys'); } else if (e) g.emit('onBreak', e, 'phys'); },
      fire: hk => { const K = ArcFx3.K; if (K && K.relicFire) K.relicFire(R.def.id, hk); },
      bullets: (n, r, at) => { const o = at || g.p; for (let i = 0; i < n; i++) { const a = i / n * TAU; g.enemyShot(o.x + Math.sin(a) * (r || 2.4), o.z + Math.cos(a) * (r || 2.4), a + Math.PI / 2, 1.2, 1, 0xff8060, { life: 3 }); } },
      /* 自己的地形(陣法):放在怪腳下或主角腳下 */
      field: o => { const e = H.e(0) || g.p, at = o.at === 'hero' ? g.p : e; return g.zone({ x: at.x + (o.dx || 0), z: at.z, r: o.r || 2, life: o.life || 3, tick: 0.5, color: o.color ? ARC_ELEM_COLOR[o.color] : 0xd8b070, field: true, onEnemy: () => { } }); }
    };
    return H;
  }
  /* 放一張牌或一個組合(大招也行);瞄準照試招台的方向 */
  function castAny(id) {
    const g = G(), D = arcDeck(g.opt.school || 'rune'), card = D.cards.find(c => c.id === id), combo = D.combos.find(c => c.id === id);
    if (!card && !combo) { console.warn('fx-play 沒有這張牌', id); return; }
    const ids = card ? [id] : (combo.cards || D.cards.filter(r => r.cat === combo.need.cat).slice(0, combo.need.n).map(r => r.id));
    while (g.hand.length < ids.length) g.hand.push({ id: null, t: 9 });
    ids.forEach((x, i) => { g.hand[i] = { id: x, t: 0 }; }); g.sel = ids.map((_, i) => i);
    g.phase = 'fight'; g.p.energy = 999;
    const a0 = g.aim; g.aim = () => P.aim || Math.PI; try { g.cast(); } finally { g.aim = a0; }
  }
  P.castAny = castAny; P.helper = helper;
  function relic(it) {
    const p = it.play, g = G(), def = ARC_RELICS.find(r => r.id === p.id);
    if (!def) return 1;
    P.cond = null;
    const CASE = typeof ArcRelicCases !== 'undefined' && ArcRelicCases.C[p.id + '.' + p.act];
    if (CASE) return relicCase(it, def, CASE);
    P.freeze = true; clear();
    g.relics.length = 0;
    const sch = def.pool && def.pool !== 'gen' ? def.pool : (g.opt.school || 'rune');
    if (g.opt.school !== sch) try { g.setSchool(sch); g.opt.school = sch; } catch (e) { }
    /* 選的不是「取得」那一項:裝上遺物時不放取得的演出(只播選到的那一段) */
    const K3 = typeof ArcFx3 !== 'undefined' && ArcFx3.K ? ArcFx3.K : {};
    if (p.act !== 'get') { K3.relicMute = true; try { g.addRelic(p.id); if (p.act === 'peak' || P.relicLv >= 3) { g.addRelic(p.id); if (p.act === 'peak') K3.relicMute = false; g.addRelic(p.id); } } finally { K3.relicMute = false; } }
    for (let i = 0; i < 3; i++) { const e = spawn('wisp', null, dist() + (i % 2), (i - 1) * 1.6); e.hp = e.maxHp = 90; }
    if (p.act === 'get') { later(0.2, () => { g.addRelic(p.id); if (P.relicLv >= 3) { g.addRelic(p.id); g.addRelic(p.id); } }); return 2.2; }
    const D = arcDeck(sch), c = D.cards[0];
    const castCard = (id) => { while (g.hand.length < 1) g.hand.push({ id: null, t: 9 }); g.hand[0] = { id, t: 0 }; g.sel = [0]; const a0 = g.aim; g.aim = () => P.aim || Math.PI; try { g.cast(); } finally { g.aim = a0; } };
    const H = p.act;
    const t0 = 0.4;
    /* 直接放這件遺物的演出(遺物相似度比較、驗收用):不等條件成立 */
    if (H === 'direct' || H === 'idle') { if (H === 'direct') later(t0, () => { try { K3.relicFire && K3.relicFire(p.id, p.hook || 'direct'); } catch (e) { } }); return 2.6; }
    const run = {
      onCast: () => [0, 0.7, 1.4].forEach(t => later(t0 + t, () => castCard(c.id))),
      preCast: () => run.onCast(), onHit: () => run.onCast(), onAoe: () => run.onCast(), onShoot: () => run.onCast(), onCC: () => run.onCast(), onKnock: () => run.onCast(), onBreak: () => run.onCast(), onSuper: () => run.onCast(), onZone: () => run.onCast(), onZoneEnd: () => run.onCast(),
      onKill: () => later(t0, () => { const e = g.enemies[0]; if (e) { e._fxImmortal = false; e.hp = 1; g.damage(e, 99, { elem: 'phys', src: 'card' }); } }),
      onHurt: () => later(t0, () => g.hurt(8, { from: g.enemies[0] })),
      onShieldBreak: () => later(t0, () => { g.addShield(5); g.hurt(20, { from: g.enemies[0] }); }),
      onShieldAbsorb: () => later(t0, () => { g.addShield(30); g.hurt(8, { from: g.enemies[0] }); }),
      onLethal: () => later(t0, () => { g.p.hp = 5; g.hurt(50, { from: g.enemies[0] }); }),
      onDash: () => later(t0, () => g.dash(P.aim || Math.PI, 3.5, 18)),
      tick: () => { }, later: () => run.onCast(), peak: () => { const hk = Object.keys(ArcRelicFx[p.id] || {}).find(k => run[k] && k !== 'peak' && k !== 'init'); (run[hk] || run.onCast)(); }
    };
    if (run[H]) run[H]();
    else later(t0, () => { try { g.emit(H, g.enemies[0]); } catch (e) { } });
    return 3.5;
  }
  function relicCase(it, def, C) {
    const p = it.play, g = G();
    P.freeze = true; clear(); g.relics.length = 0; g.zones.slice().forEach(z => { z.life = 0; }); g.phase = 'fight';
    const sch = C.school || (def.pool && def.pool !== 'gen' ? def.pool : 'rune');
    if (g.opt.school !== sch) try { g.setSchool(sch); g.opt.school = sch; } catch (e) { }
    const K3 = typeof ArcFx3 !== 'undefined' && ArcFx3.K ? ArcFx3.K : {}, lv = def.up ? Math.max(C.lv || 1, P.relicLv || 1) : 1;
    K3.relicMute = true; try { for (let i = 0; i < lv; i++) g.addRelic(p.id); } finally { K3.relicMute = false; }
    const R = g.ownedRelic(p.id), d = C.d || dist(), n = C.n || 3, kd = C.kind || 'brute';
    g.p.still = 0; g.p.iframe = 0; g.p.shield = 0;
    if (C.boss) { const e = spawn('brute', { delay: 0.01 }, d); e.boss = true; e._fxFakeBoss = true; e.hp = e.maxHp = 1e6; }
    else for (let i = 0; i < n; i++) { const e = spawn(kd, C.elite && i === 0 ? { elite: true } : null, d + (i % 2) * 0.9, (i - (n - 1) / 2) * 1.5); e.hp = e.maxHp = kd === 'wisp' ? 90 : 4000; e.affix = []; }
    P.cond = { frac: C.frac || 0, move: C.move || 0, t0: (g.time || 0) + 0.35 };
    const H = helper(R, sch);
    try { C.fn(H); } catch (e) { console.warn('relic case', it.id, e); }
    return (C.dur || 3) + 0.4;
  }
  function status(it) {
    const k = it.play.k, g = G();
    P.freeze = true; clear();
    const e = spawn('brute');
    later(0.4, () => {
      if (/^dot\./.test(k)) ArcCombat.addDot(e, k.slice(4), 4, 9);
      else if (k === 'dot') { ArcCombat.addDot(e, 'burn', 3, 9); ArcCombat.addDot(e, 'poison', 3, 9); }
      else if (k === 'heal') { g.p.hp = g.p.maxHp * 0.5; g.heal(40); }
      else if (k === 'shield') g.addShield(40);
      else if (k === 'invuln') { g.p.invuln = 3; if (ArcFx3.play) ArcFx3.play('status.invuln', g, {}); }
      else if (k === 'lifesteal') { g.p.hp = g.p.maxHp * 0.5; [0, 0.6, 1.2].forEach(t => later(t, () => { if (ArcFx3.play('status.lifesteal', g, {})) g.heal(4); })); }
      else if (k === 'knock') g.knock(e, P.aim || Math.PI, 8);
      else if (k === 'interrupt') ArcCombat.interrupt(g, e);
      else if (k === 'toughRecover') { if (e.tough) { e.tough.v = 0; ArcCombat.breakEnemy(g, e, 'phys'); } }
      else g.status(e, k, 3.5);
    });
    return 4.5;
  }
  function hit(it) {
    const id = it.play.id, g = G();
    P.freeze = true; clear();
    const e = spawn('brute');
    const n = P.lay === 'crowd' ? 3 : 1;
    for (let i = 1; i < n; i++) spawn('brute', null, dist(), i * 1.8 - 2.7);
    const go = {
      'hit.card': () => g.enemies.forEach(x => g.damage(x, 8, { elem: 'fire', src: 'card' })),
      'hit.crit': () => g.enemies.forEach(x => g.damage(x, 8, { elem: 'holy', src: 'card', crit: true })),
      'hit.relic': () => g.enemies.forEach(x => g.damage(x, 8, { elem: 'thunder', src: 'relic' })),
      'hit.other': () => g.enemies.forEach(x => g.damage(x, 8, { elem: 'phys', src: 'other' })),
      'hit.player': () => g.hurt(10, { from: e }),
      'hit.dash': () => g.dash(P.aim || Math.PI, 3.2, 16),
      'hit.dodge': () => { g.p.iframe = 0.4; g.p.invuln = 0; g.hurt(8, { from: e }); },
      'hit.block': () => { g.addShield(30); g.hurt(8, { from: e }); }
    }[id];
    [0.4, 1.2, 2.0].forEach(t => later(t, () => go && go()));
    return 3;
  }
  function summon(it) {
    const id = it.play.id, g = G();
    P.freeze = true; clear(); for (let i = 0; i < 3; i++) spawn('wisp', null, dist(), (i - 1) * 1.6);
    later(0.3, () => {
      if (id === 'summon.decoy') { const D = arcDeck('tarot'); const c = D.cards.find(x => /fool|hermit/i.test(x.id)) || D.cards[0]; try { g.setSchool('tarot'); g.opt.school = 'tarot'; } catch (e) { } g.hand[0] = { id: c.id, t: 0 }; g.sel = [0]; g.cast(); }
      else if (id === 'summon.orbit') { const D = arcDeck('astro'); try { g.setSchool('astro'); g.opt.school = 'astro'; } catch (e) { } g.hand[0] = { id: D.cards[0].id, t: 0 }; g.sel = [0]; g.cast(); }
      else if (id === 'summon.ally') { g.fmod = g.fmod || {}; g.fmod.ally = { rooms: 1, cd: 0.05 }; g.phase = 'fight'; later(4.5, () => { if (g.fmod) g.fmod.ally = null; }); }
    });
    return 5;
  }
  /* 流派被動、覺醒、天賦:把那個條件真的做出來(點了那一階覺醒 → 出牌 / 引爆 / 撿錢 / 打倒),不是直接叫特效 */
  function realSchool(p) {
    const g = G(), H = helper(null, p.s), D = arcDeck(p.s), C = ArcCombat, id = p.id;
    const wake = /^wake\.(w_\w+)$/.exec(id), n = wake && ARC_SCHOOL_TALENTS.find(x => x.id === wake[1]); if (n) mod(n.mod);
    const E = i => g.enemies[Math.min(i || 0, g.enemies.length - 1)], ult = D.combos.find(c => c.kind === 'ult' || c.ult) || D.combos[D.combos.length - 1];
    const setHex = (e, y, q) => { e.hex = { yang: y, yin: q, until: g.time + 7 }; C.hexed.add(e); };
    const boomHex = t => H.at(t, () => { const e = E(0); setHex(e, 3, 3); e.hex.boom = true; C.explodeHex(g, e); });
    const dots = t => H.at(t, () => { const e = E(0); C.addDot(e, 'burn', 3, 9); C.addDot(e, 'poison', 3, 9); });
    const R = {
      'wake.w_rune0': () => { [0.1, 1.6].forEach(t => H.at(t, () => H.brk(0))); return 3; },
      'wake.w_rune1': () => { g.p.gold = 40; H.at(0.05, () => H.gold(1)); [0.4, 1.7].forEach(t => H.at(t, () => { g.p.gold = (Math.floor(g.p.gold / 50) + 1) * 50; })); return 3.2; },
      'wake.w_rune3': () => { [0.1, 1.6].forEach(t => H.at(t, () => H.brk(0))); return 3; },
      'wake.w_tarot0': () => { [0.1, 1.7].forEach(t => H.at(t, () => H.lucky(() => { H.cast(); }))); mod({ T_tarot_Extra: 1 }); return 3.2; },
      'wake.w_tarot2': () => { H.at(0.1, () => H.cast(ult.id)); return 4; },
      'wake.w_iching1': () => { boomHex(0.1); boomHex(1.7); return 3.2; }, 'wake.w_iching3': () => { boomHex(0.1); boomHex(1.7); return 3.2; },
      'school.iching.hex': () => { boomHex(0.1); boomHex(1.7); return 3.2; },
      'school.iching.yao': () => { [0, 0.9, 1.8].forEach((t, i) => H.at(t, () => H.cast(D.cards[i].id))); return 3.4; },
      'school.iching.pass': () => { H.at(0.1, () => { const e = E(1); setHex(e, 3, 2); e._fxImmortal = false; e.hp = 1; g.damage(e, 99, { elem: 'phys', src: 'card' }); }); return 2.6; },
      'school.split': () => { [0, 0.9, 1.8].forEach(t => H.at(t, () => H.cast(D.cards[1].id))); return 3.4; },
      'wake.w_astro2': () => { H.at(0.05, () => { C.heatLock = 0; C.heat = 95; H.cast(); }); return 3; },
      'wake.w_astro3': () => { H.at(0.05, () => { C.heatLock = 0; C.heat = 95; H.cast(); }); return 3; },
      'wake.w_ganzhi3': () => { H.at(0.05, () => { g._gzKeep = true; g._gzChain = 8; }); H.at(0.7, () => { g._gzChain = 4; }); H.at(1.6, () => { g._gzChain = 0; g._gzKeep = false; }); return 3; },
      'wake.w_alchemy3': () => { [0, 1.4].forEach(t => { dots(t); H.at(t + 0.5, () => C.detonate(g, E(0), ['burn', 'poison'], { k: 1.5 })); }); return 3.2; },
      'talent.onKill': () => { mod({ T_UltRefund: 4 }); g.enemies.forEach(e => { e._fxImmortal = false; }); P.cond = { energy: 1, t0: 0 }; [0.1, 0.8, 1.5].forEach(t => H.at(t, () => { g.p.energy = 20; g._ultEcho = { until: g.time + 3, got: 0 }; H.kill(); })); return 2.8; },
      'talent.shieldBurst': () => { mod({ T_ShieldBurst: 20 }); g.enemies.forEach((e, i) => { const a = (P.aim || Math.PI) + (i - 1) * 0.8; e.x = g.p.x + Math.sin(a) * 1.9; e.z = g.p.z + Math.cos(a) * 1.9; }); [0.1, 1.7].forEach(t => H.at(t, () => { g.p.shield = 0; g.addShield(5); H.hurt(30); })); return 3.2; }
    }[id];
    return R ? R() : 0;
  }
  function school(it) {
    const p = it.play, g = G();
    P.freeze = true; clear();
    try { g.setSchool(p.s); g.opt.school = p.s; } catch (e) { }
    for (let i = 0; i < 3; i++) { const e = spawn('brute', null, dist(), (i - 1) * 1.8); e.hp = e.maxHp = 600; }
    const REAL = realSchool(p);
    if (REAL) return REAL;
    const D = arcDeck(p.s);
    D.cards.slice(0, 6).forEach((c, i) => later(0.3 + i * 0.55, () => { g.hand[0] = { id: c.id, t: 0 }; g.sel = [0]; const a0 = g.aim; g.aim = () => P.aim || Math.PI; try { g.cast(); } finally { g.aim = a0; } }));
    if (p.id === 'status.break' || p.id === 'school.rune.superBreak') later(1.5, () => g.enemies.forEach(e => { if (e.tough) { e.tough.v = 0; ArcCombat.breakEnemy(g, e, 'phys'); } }));
    if (p.id === 'school.alchemy.detonate') later(2.6, () => g.enemies.forEach(e => { try { ArcCombat.addDot(e, 'burn', 3, 9); ArcCombat.addDot(e, 'poison', 3, 9); ArcCombat.detonate(g, e, ['burn', 'poison'], { k: 1.5 }); } catch (er) { } }));
    if (/^wake\./.test(p.id) && ArcFx3.play) [0.6, 1.8, 3].forEach(t => later(t, () => ArcFx3.play(p.id, g, {})));
    return 4.2;
  }
  function env(it) {
    const id = it.play.id, g = G();
    P.freeze = true; clear();
    const rooms = g.maze ? Object.values(g.maze.rooms) : [];
    const go = {
      'env.room': () => { const r = rooms.find(x => x.kind === 'fight' && x.id !== g.room.id) || g.room; g.enterRoom(r.id, 'n'); },
      'env.portal': () => { const r = rooms.find(x => x.kind === 'portal'); if (r) g.enterRoom(r.id, 's'); },
      'env.door': () => g.enterRoom(g.room.id, 'n'),
      'env.floor': () => g.enterRoom(g.room.id, 'n'),
      'env.gold': () => { for (let i = 0; i < 4; i++) g.dropGold(g.p.x + Math.sin(i) * 2, g.p.z - 3, 3); },
      'env.heart': () => g.dropHeart && g.dropHeart(g.p.x, g.p.z - 3),
      'env.pickup': () => { g.dropGold(g.p.x, g.p.z - 1.2, 2); },
      'env.hazard': () => g.hazard(g.p.x, g.p.z - 3, 1.4, 3, 0, 0xff6a3a, 'fire'),
      'env.trial': () => g.startTrial && g.startTrial()
    }[id];
    later(0.3, () => go && go());
    return 3;
  }
  function chain(it) {
    const g = G(); P.freeze = true; clear();
    g.relics.length = 0;
    /* 真的裝上這幾件(都會在「命中」那一下發動),出牌打中就會一起發動 */
    const K3 = typeof ArcFx3 !== 'undefined' && ArcFx3.K ? ArcFx3.K : {};
    try { g.setSchool('rune'); g.opt.school = 'rune'; } catch (e) { }
    K3.relicMute = true; try { ['thunderRing', 'surtr', 'jeraRing', 'magicHat'].forEach(id => { try { g.addRelic(id); } catch (e) { } }); } finally { K3.relicMute = false; }
    for (let i = 0; i < 4; i++) { const e = spawn('wisp', null, dist(), (i - 1.5) * 1.5); e.hp = e.maxHp = 90; }
    g.enemies.forEach(e => { e.hp = e.maxHp = 4000; });
    const H = helper(null, 'rune');
    [0, 1.4].forEach(t => { H.at(t, () => H.lucky(() => H.hit(0, { elem: 'thunder', crit: true }))); H.at(t + 0.08, () => H.hit(1, { elem: 'fire', card: 'kenaz' })); H.at(t + 0.16, () => H.lucky(() => H.hit(2, { elem: 'phys', card: 'jera' }))); H.at(t + 0.24, () => H.hit(1, { elem: 'phys', card: 'magician' })); });
    return 4;
  }
  const MODES = { foe, elite, boss, relic, status, hit, summon, school, env, chain };
  P.play = function (it, o) {
    o = o || {};
    P.stop();
    P.aim = o.aim != null ? o.aim : Math.PI; P.lay = o.lay || 'near'; P.relicLv = o.relicLv || 1; P.slow = o.slow || 1;
    const f = MODES[it.play.mode];
    if (!f) return 0;
    try { return f(it, o); } catch (e) { console.warn('fx-play', it.id, e); return 1; }
  };
  /* 壓力測試:同時叫很多項(每 0.15 秒一項) */
  P.stress = function (list, o) {
    P.stop();
    const g = G(); P.freeze = false; clear();
    list.forEach((it, i) => later(i * 0.15, () => {
      const f = MODES[it.play.mode]; if (!f) return;
      const keep = g.enemies.slice(); const c0 = clear; P.clear = () => { };
      try { const save = P.stop; P.stop = () => { }; f(it, o || {}); P.stop = save; } catch (e) { }
      P.clear = c0;
    }));
    return 8;
  };
  window.ArcFxPlay = P;
})();
