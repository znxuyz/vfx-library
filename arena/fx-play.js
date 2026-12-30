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
  P.stop = () => { timers.forEach(clearTimeout); timers = []; };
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
  const tough = () => { const g = G(); g.p.hp = Math.max(g.p.hp, 9999); g.p.maxHp = Math.max(g.p.maxHp, 9999); g.p.energy = 999; };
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
    const g = G(); tough();
    g.enemies.forEach(e => {
      if (e._fxImmortal && e.hp < e.maxHp * 0.25) e.hp = e.maxHp * 0.6;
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
    if (p.act === 'hit') { P.freeze = true; later(0.5, () => es.forEach(e => { g.damage(e, 6, { elem: (def.weak || ['phys'])[0], src: 'card' }); })); later(1.0, () => es.forEach(e => g.damage(e, 9, { elem: 'phys', src: 'card', crit: true }))); }
    if (p.act === 'death') { P.freeze = true; later(0.6, () => es.forEach(e => { e._fxImmortal = false; e.hp = 1; g.damage(e, 999, { elem: 'phys', src: 'card' }); })); }
    return FOE_ACTS[p.act] || 6;
  }
  function elite(it) {
    const p = it.play, g = G();
    P.freeze = false; clear(); floorFor(45);
    const e = spawn('brute', { elite: true, delay: p.act === 'spawn' ? 0.8 : 0.01 });
    if (p.aff) { e.affix = [p.aff]; if (p.aff === 'shield') e.shield = e.shieldMax = e.maxHp * 0.3; }
    e.cd = 2;
    if (p.act === 'tick') { for (let t = 0.4; t < 6; t += 0.35) later(t, () => { try { g.damage(e, 3, { elem: 'phys', src: 'card' }); } catch (er) { } }); }
    if (p.act === 'death' || p.aff === 'split' || p.aff === 'bomb') later(p.act === 'death' ? 0.8 : 3, () => { e._fxImmortal = false; e.hp = 1; g.damage(e, 9999, { elem: 'phys', src: 'card' }); });
    return p.act === 'spawn' ? 1.2 : 6.5;
  }
  function boss(it) {
    const p = it.play, g = G(), K = ArcBossKit;
    P.freeze = false; clear();
    floorFor(p.f || 3);
    const kind = g.floorKind(g.floor) || 'boss';
    try { g.spawnBoss(kind === 'gate' ? 'gate' : kind === 'mini' ? 'mini' : 'boss'); } catch (er) { const e0 = spawn(p.type, { boss: true, delay: 0.6 }); g.boss = e0; }
    const e = g.boss; if (!e) return 2;
    e._fxImmortal = true; e.cd = 1.2;
    const P0 = K.patternOf && e.kit ? K.patternOf(e) : null;
    const a = p.act;
    if (/^move\./.test(a) && P0 && e.kit) { const k = a.slice(5), i = P0.indexOf(k); if (i >= 0) e.kit.pi = i; e.cd = 0.6; }
    else if (a === 'ultCharge' || a === 'ultRelease') later(0.9, () => K.castUlt(g, e, 'h60'));
    else if (a === 'rest') later(0.9, () => K.startRest(g, e, 3, 'done'));
    else if (a === 'phase') later(1.0, () => { e.hpFloor = 0; e.hp = e.maxHp * (e.def.phases === 3 ? 0.62 : 0.48); });
    else if (a === 'aff') later(1.0, () => { try { K.onAff && K.onAff(g, e); } catch (er) { } });
    else if (a === 'death') later(1.2, () => { e._fxImmortal = false; e.hpFloor = 0; e.hp = 1; g.damage(e, 1e7, { elem: 'true', src: 'card' }); });
    return { spawn: 2.5, ultCharge: 4, ultRelease: 6, rest: 4.5, phase: 4, aff: 3, death: 4 }[a] || 7;
  }
  /* 遺物:裝上(取得那一下的特效就是真的取得),再把會讓它發動的情況做出來 */
  function relic(it) {
    const p = it.play, g = G(), def = ARC_RELICS.find(r => r.id === p.id);
    if (!def) return 1;
    P.freeze = true; clear();
    g.relics.length = 0;
    const sch = def.pool && def.pool !== 'gen' ? def.pool : (g.opt.school || 'rune');
    if (g.opt.school !== sch) try { g.setSchool(sch); g.opt.school = sch; } catch (e) { }
    if (p.act !== 'get') { g.addRelic(p.id); if (p.act === 'peak' || P.relicLv >= 3) { g.addRelic(p.id); g.addRelic(p.id); } }
    for (let i = 0; i < 3; i++) { const e = spawn('wisp', null, dist() + (i % 2), (i - 1) * 1.6); e.hp = e.maxHp = 90; }
    if (p.act === 'get') { later(0.2, () => { g.addRelic(p.id); if (P.relicLv >= 3) { g.addRelic(p.id); g.addRelic(p.id); } }); return 2.2; }
    const D = arcDeck(sch), c = D.cards[0];
    const castCard = (id) => { while (g.hand.length < 1) g.hand.push({ id: null, t: 9 }); g.hand[0] = { id, t: 0 }; g.sel = [0]; const a0 = g.aim; g.aim = () => P.aim || Math.PI; try { g.cast(); } finally { g.aim = a0; } };
    const H = p.act;
    const t0 = 0.4;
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
  function school(it) {
    const p = it.play, g = G();
    P.freeze = true; clear();
    try { g.setSchool(p.s); g.opt.school = p.s; } catch (e) { }
    for (let i = 0; i < 3; i++) { const e = spawn('brute', null, dist(), (i - 1) * 1.8); e.hp = e.maxHp = 600; }
    const D = arcDeck(p.s);
    D.cards.slice(0, 6).forEach((c, i) => later(0.3 + i * 0.55, () => { g.hand[0] = { id: c.id, t: 0 }; g.sel = [0]; const a0 = g.aim; g.aim = () => P.aim || Math.PI; try { g.cast(); } finally { g.aim = a0; } }));
    if (p.id === 'status.break' || p.id === 'school.rune.superBreak') later(1.5, () => g.enemies.forEach(e => { if (e.tough) { e.tough.v = 0; ArcCombat.breakEnemy(g, e, 'phys'); } }));
    if (p.id === 'school.alchemy.detonate') later(2.6, () => g.enemies.forEach(e => { try { ArcCombat.addDot(e, 'burn', 3, 9); ArcCombat.addDot(e, 'poison', 3, 9); ArcCombat.detonate(g, e, ['burn', 'poison'], {}); } catch (er) { } }));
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
    ['echoFlute', 'drum', 'quiver', 'bell', 'eclipse'].forEach(id => { try { g.addRelic(id); } catch (e) { } });
    for (let i = 0; i < 4; i++) { const e = spawn('wisp', null, dist(), (i - 1.5) * 1.5); e.hp = e.maxHp = 90; }
    const c = arcDeck(g.opt.school || 'rune').cards[0];
    [0.3, 0.9, 1.5, 2.1].forEach(t => later(t, () => { g.hand[0] = { id: c.id, t: 0 }; g.sel = [0]; g.cast(); }));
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
