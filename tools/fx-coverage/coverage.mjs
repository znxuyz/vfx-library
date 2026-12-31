/* 秘儀地城 · 特效覆蓋率檢查(特效庫 0.90 起)
   ────────────────────────────────────────────
   在 Node 的假瀏覽器裡把真的地下城打開(地下城自己的 tests/arcade-vm.mjs),打開特效足跡(04w-fx3.js 的 ArcFxTrace),
   把會出特效的每一種情況都跑一次,記下「哪個擁有者的哪個動作叫了哪些畫特效的入口」:
     1. 227 招(單卡、組合技、大招)每一招放一次
     2. 20 種怪:普通與精英各出一次,讓 AI 打 6 秒(預警、攻擊、子彈、特殊能力),再打一下、打倒
     3. 12 種精英詞綴:各掛一隻、跑 6 秒、打、打倒
     4. 15 種 Boss:在牠出現的樓層叫出來,跑 AI 20 秒,逐一強制每一招、必殺技蓄力與放出、破綻、換階段、打倒
     5. 230 件遺物:一件一件裝上,放招、打怪、殺怪、受傷、衝刺、換房間,記下每一件遺物每一個時機的特效
     6. 戰鬥狀態:對怪掛每一種狀態與持續傷害;主角治療、護盾、受傷
     7. 流派機制:六派各打一段(擊破、超擊破、爻與卦、熱度、連擊、疊層引爆)
   用法:
     bash prep.sh <地下城> /tmp/fxgame
     node coverage.mjs --root /tmp/fxgame --out trace.json [--only skills,foes,elites,bosses,relics,status,schools]
   輸出 trace.json:{ log: {情境: {入口: 次數}}, orphans: {程式位置: {入口: 次數}}, fx3: {新版 id: 次數}, errs: [...] } */
import { writeFileSync, readFileSync } from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const root = arg('root', '/tmp/fxgame');
const only = (arg('only', 'skills,foes,elites,bosses,relics,status,schools,cases')).split(',');
const { bootArcade } = await import(root + '/tests/arcade-vm.mjs');
const { run, loadErr, errs } = bootArcade();
if (loadErr.length) { console.error(loadErr); process.exit(1); }
run('var ARC_FX_TRACE = true;');
/* 8. 劇本(1.0 起):特效庫試招台的播放程式與遺物劇本,把「要湊條件」的項目一項一項真的做出來 */
if (only.includes('cases')) for (const f of ['relic-cases.js', 'fx-play.js']) run(readFileSync(new URL('../../arena/' + f, import.meta.url), 'utf8'));

const res = JSON.parse(await run(`(async () => {
  const G = ArcGame, out = { errs: [], counts: {} };
  const ONLY = ${JSON.stringify(only)}, TIER = ${JSON.stringify(arg('tier', 'high'))};
  ArcUI.toast = () => {}; ArcUI.dmgNum = () => {};
  ['shop', 'event'].forEach(k => { ArcUI[k] = (s, go) => go(); }); ArcUI.camp = go => go(); ArcUI.relicChoice = (o, done) => done(null);
  ArcMeta.data = ArcMeta.migrate(ArcMeta.blank()); ArcMeta.data.schools = ARC_SCHOOLS.map(s => s.id); ArcMeta._key = { classId: null, uid: 'guest' }; ArcMeta.save = () => {};
  let now = 0;
  const err = (w, e) => { if (out.errs.length < 80) out.errs.push(w + ': ' + String(e && e.stack || e).slice(0, 240)); };
  const step = secs => { for (let t = 0; t < secs; t += 1 / 30) { now += 33; __now = now;
    try { G.update(1 / 30); } catch (e) { err('update', e); }
    /* 一格 1/30 秒會被引擎當成太慢、自動降到低畫質;覆蓋率檢查固定用指定的畫質 */
    if (ArcVfx.tier !== TIER) ArcVfx.setTier(TIER);
    const due = __timers.filter(x => x.t <= now); __timers = __timers.filter(x => x.t > now); due.forEach(x => { try { x.fn(); } catch (e) {} }); } };
  const start = async (f, school) => { await G.start(__fake('host'), { stats: ArcMeta.startStats(), school: school || 'rune', schools: ArcMeta.data.schools, picked: true, floor: f, control: 'keys', onSave() {}, onFloorEnd: () => ({ dust: 0, got: [] }) });
    G._seed = 4242; clear(); G.phase = 'fight'; G.plan = []; };
  const clear = () => { G.enemies.slice().forEach(e => { try { G.removeMesh(e.mesh); G.removeMesh(e.tele); } catch (er) {} }); G.enemies.length = 0; G.boss = null; G.bullets && (G.bullets.length = 0); };
  const tough = () => { G.p.hp = G.p.maxHp = 99999; G.p.energy = 999; };
  const T = ArcFxTrace;
  await start(1);
  step(0.2);
  if (!T.installed) try { T.install(); } catch (e) { err('install', e); }
  out.installed = T.installed;
  T.reset();

  /* ── 1. 227 招 ── */
  const castOne = (school, id) => {
    const D = arcDeck(school);
    const card = D.cards.find(c => c.id === id), combo = (D.combos || []).find(c => c.id === id);
    const ids = card ? [card.id] : (combo.cards || D.cards.filter(r => r.cat === combo.need.cat).slice(0, combo.need.n).map(r => r.id));
    while (G.hand.length < ids.length) G.hand.push({ id: null, t: 9 });
    ids.forEach((x, i) => { G.hand[i] = { id: x, t: 0 }; });
    G.sel = ids.map((_, i) => i);
    const r = G.recipe(); if (!r.ok) return false;
    G.p.face = Math.PI; const a0 = G.aim; G.aim = () => Math.PI;
    try { G.cast(); } finally { G.aim = a0; }
    return true;
  };
  const dummies = (n, kind) => { clear(); for (let i = 0; i < n; i++) { const e = G.spawnAt({ x: (i - (n - 1) / 2) * 1.4, z: G.p.z - 3.5 - (i % 2) }, kind || 'brute', { delay: 0.01 }); e.hp = e.maxHp = 1e7; e.speed = 0; e.cd = 999; } step(0.1); };
  if (ONLY.includes('skills')) {
    out.skills = 0;
    for (const s of ARC_SCHOOLS) {
      G.setSchool(s.id); G.opt.school = s.id;
      const D = arcDeck(s.id);
      const all = D.cards.map(c => c.id).concat((D.combos || []).map(c => c.id));
      for (const id of all) { tough(); dummies(4); try { if (castOne(s.id, id)) out.skills++; } catch (e) { err('cast ' + id, e); } step(2.2); }
    }
  }

  /* ── 2. 普通怪 + 3. 精英詞綴 ── */
  const hold = e => { e.hp = e.maxHp = 1e7; };
  const fightFoe = (kind, o, secs) => {
    clear(); tough();
    const f = Math.max(1, (ARC_ENEMY_FROM[kind] || 1) + 1); G.floor = f;
    const e = G.spawnAt({ x: 0, z: G.p.z - 5 }, kind, Object.assign({ delay: 0.01 }, o || {}));
    if (o && o.affix) { e.affix = [o.affix]; try { ArcCombat.initEnemy && (e._fx3aff = true); } catch (er) {} }
    hold(e); step(0.3);
    for (let t = 0; t < secs; t += 0.5) { tough(); G.p.x = Math.sin(t) * 2; step(0.5); }
    /* 打、爆擊、打倒 */
    try { G.damage(e, 5, { elem: 'phys', src: 'card' }); G.damage(e, 5, { elem: 'fire', src: 'card', crit: true }); } catch (er) { err('hit ' + kind, er); }
    step(0.3); e.hp = 1; try { G.damage(e, 999, { elem: 'phys', src: 'card' }); } catch (er) { err('kill ' + kind, er); }
    step(1.2);
    return e;
  };
  if (ONLY.includes('foes')) for (const k of Object.keys(ARC_ENEMIES)) { try { fightFoe(k, ARC_ENEMIES[k].eliteOnly ? { elite: true } : null, 7); if (!ARC_ENEMIES[k].eliteOnly) fightFoe(k, { elite: true }, 5); } catch (e) { err('foe ' + k, e); } }
  if (ONLY.includes('elites')) for (const a of Object.keys(ARC_AFFIXES)) {
    try {
      clear(); tough(); G.floor = 45;
      const e = G.spawnAt({ x: 0, z: G.p.z - 5 }, 'brute', { delay: 0.01, elite: true });
      e.affix = [a]; hold(e); step(0.3);
      for (let t = 0; t < 9; t += 0.5) { tough(); for (let k = 0; k < 3; k++) G.damage(e, 3, { elem: 'phys', src: 'card' }); step(0.5); }
      e.hp = 1; G.damage(e, 999, { elem: 'phys', src: 'card' }); step(2.5);
    } catch (e) { err('elite ' + a, e); }
  }

  /* ── 4. Boss ── */
  if (ONLY.includes('bosses')) {
    /* 每一個 Boss 樓層都打(同一隻在不同區有不同的型、回聲),血量壓到必殺技門檻讓牠自己放 */
    const floors = []; for (let f = 1; f <= 100; f++) if (G.floorKind(f) !== 'normal') floors.push(f);
    out.bossFloors = floors.length;
    for (const f of floors) {
      try {
        await start(f); G.room = { id: 'x', kind: 'boss', links: {}, d: 10 }; G.startWave(10);
        let e = null; for (let i = 0; i < 90 && !e; i++) { step(1 / 30); e = G.boss; }
        if (!e) { err('boss f' + f, 'no boss'); continue; }
        const stages = [0.9, 0.55, 0.22, 0.08];
        for (const k of stages) {
          for (let t = 0; t < 12; t += 0.5) { tough(); if (e.hp > 0) e.hp = Math.max(Math.min(e.hp, e.maxHp * k), e.maxHp * (k - 0.04)); G.p.x = Math.sin(t) * 3; G.p.z = Math.cos(t * 0.7) * 2; step(0.5); }
        }
        e.hpFloor = 0; e.hp = 1; G.damage(e, 99999, { elem: 'true', src: 'card' }); step(3);
      } catch (e2) { err('boss f' + f, e2); }
    }
  }

  /* ── 5. 遺物 ── */
  if (ONLY.includes('relics')) {
    await start(30, 'rune');
    out.relics = 0;
    for (const def of ARC_RELICS) {
      try {
        G.relics.length = 0; tough();
        const lvs = def.up ? [1, 3] : [1];
        for (const lv of lvs) {
          G.relics.length = 0;
          for (let i = 0; i < lv; i++) G.addRelic(def.id);
          const sch = def.pool && def.pool !== 'gen' ? def.pool : 'rune';
          if (G.opt.school !== sch) { G.setSchool(sch); G.opt.school = sch; }
          dummies(3, 'wisp'); G.enemies.forEach(e => { e.hp = e.maxHp = 60; });
          const D = arcDeck(sch);
          for (const c of D.cards.slice(0, 3)) { tough(); try { castOne(sch, c.id); } catch (er) {} step(0.7); }
          try { G.emit('onRoom'); G.emit('onHurt', 5, null, {}); G.emit('onDodge'); G.emit('onShieldBreak'); G.emit('onLethal'); G.emit('onFew'); G.emit('onGold'); G.emit('onPickup', 'gold', { kind: 'gold', val: 1 }); } catch (er) {}
          try { G.hurt(6, {}); } catch (er) {}
          tough(); try { G.dash && G.dash(Math.PI); } catch (er) {}
          step(2.5);
          G.enemies.forEach(e => { e.hp = 1; try { G.damage(e, 99, { elem: 'phys', src: 'card' }); } catch (er) {} });
          step(1.5);
          /* 特效 3.1:直接放這件遺物的核心演出(遺物相似度比較、驗收用的那一項) */
          try { if (ArcFx3.K && ArcFx3.K.relicFire) { dummies(2, 'wisp'); ArcFx3.K.relicFire(def.id, 'direct'); } } catch (er) {}
          step(1.2);
        }
        out.relics++;
      } catch (e) { err('relic ' + def.id, e); }
    }
    G.relics.length = 0;
  }

  /* ── 6. 戰鬥狀態 ── */
  if (ONLY.includes('status')) {
    await start(10);
    const STS = ['slow', 'stun', 'wet', 'weaken', 'vuln', 'freeze', 'turn', 'charm', 'blind'];
    for (const k of STS) { try { dummies(1, 'brute'); G.status(G.enemies[0], k, 3); step(3.4); } catch (e) { err('status ' + k, e); } }
    const DOTS = ['burn', 'poison', 'bleed', 'corrode'];
    for (const k of DOTS) { try { dummies(1, 'brute'); ArcCombat.addDot(G.enemies[0], k, 3, 9); step(3.4); } catch (e) { err('dot ' + k, e); } }
    try { tough(); G.p.hp = 50; G.heal(20); G.addShield(30); step(1); G.hurt(10, {}); G.hurt(40, {}); step(1.5); tough(); } catch (e) { err('player status', e); }
    try { dummies(1, 'brute'); const e = G.enemies[0]; e.tough && (e.tough.v = 0); ArcCombat.breakEnemy(G, e, 'phys'); step(2); if (e.tough) { e.tough.broken = G.time + 0.2; step(1.5); } } catch (e) { err('break', e); }
    /* 3.0 新加的:閃避、格擋、無敵、爆擊、擊退、打斷、吸血、衝刺 */
    try { tough(); G.p.iframe = 0.5; G.p.shield = 0; G.hurt(10, {}); step(0.6); G.p.iframe = 0; G.p.invuln = 0; G.p.shield = 40; G.hurt(10, {}); step(0.5); G.p.invuln = 1.2; step(1.4); } catch (e) { err('player 3.0', e); }
    try { dummies(1, 'brute'); const e = G.enemies[0]; G.damage(e, 20, { elem: 'phys', src: 'card', crit: true }); G.knock(e, 0, 3); e.windup = true; ArcCombat.interrupt(G, e); step(0.8);
    } catch (e) { err('enemy 3.0', e); }
    try { tough(); G.p.hp = 50; const e = G.enemies[0]; const dm = G.damage; G.damage = function () { const r = dm.apply(this, arguments); G.heal(3); return r; }; G.damage(e, 5, { elem: 'phys', src: 'card' }); G.damage = dm; step(0.6); } catch (e) { err('lifesteal', e); }
    try { tough(); G.dash && G.dash(0, 2, 12); step(0.6); } catch (e) { err('dash', e); }
    /* 場景:掉金幣、掉愛心、撿起來、危險區域、試煉、進房間、過關 */
    try { G.dropGold(G.p.x + 0.5, G.p.z, 3); G.dropHeart(G.p.x - 0.5, G.p.z); G.hazard(G.p.x + 3, G.p.z - 2, 1.2, 2, 1, 0xff5030, 'fire'); step(2.5); } catch (e) { err('env', e); }
    try { if (G.startTrial) G.startTrial(); step(0.5); } catch (e) { err('trial', e); }
    try { G.floorCleared(); step(1); G._settled = false; G.phase = 'fight'; } catch (e) { err('floorCleared', e); }
    /* 召喚物 */
    try { G.decoy(20, 2); step(0.6); G.orbitAdd && G.orbitAdd({ n: 1, dmg: 5, r: 1.4, life: 2 }); step(0.6); G.fmod = G.fmod || {}; G.fmod.ally = { rooms: 2, cd: 0.01 }; dummies(1, 'brute'); step(0.5); G.fmod.ally = null; } catch (e) { err('summon', e); }
  }
  /* ── 遺物連鎖:兩件一起裝,同一個時機發動 ── */
  if (ONLY.includes('status') || ONLY.includes('relics')) {
    try {
      await start(5, 'rune'); G.relics.length = 0;
      const two = ARC_RELICS.filter(d => ArcRelicFx[d.id] && ArcRelicFx[d.id].onHit).slice(0, 3);
      two.forEach(d => G.addRelic(d.id)); step(2.5);
      dummies(3, 'wisp'); G.enemies.forEach(e => { e.hp = e.maxHp = 400; });
      for (let i = 0; i < 6; i++) { tough(); try { castOne('rune', arcDeck('rune').cards[i % 3].id); } catch (er) {} step(0.5); }
      G.relics.length = 0;
    } catch (e) { err('relic chain', e); }
  }

  /* ── 8. 劇本 ── */
  if (ONLY.includes('cases') && typeof ArcFxPlay !== 'undefined') {
    const P = ArcFxPlay, tick0 = G.update; G.update = function () { P.tick(); return tick0.apply(this, arguments); };
    const list = Object.keys(ArcRelicCases.C).map(k => ({ id: 'relic.' + k, play: { mode: 'relic', id: k.split('.')[0], act: k.split('.')[1] } }))
      .concat(ARC_SCHOOL_TALENTS.map(n => ({ id: 'wake.' + n.id, play: { mode: 'school', id: 'wake.' + n.id, s: n.school } })))
      .concat([['school.split', 'tarot'], ['school.iching.yao', 'iching'], ['school.iching.pass', 'iching'], ['school.iching.hex', 'iching'], ['talent.onKill', 'rune'], ['talent.shieldBurst', 'rune']].map(([id, s]) => ({ id, play: { mode: 'school', id, s } })))
      .concat([{ id: 'chain.relics', play: { mode: 'chain', id: 'relics' } }, { id: 'foe.bomber.hit', play: { mode: 'foe', kind: 'bomber', act: 'hit' } }, { id: 'foe.bomber.death', play: { mode: 'foe', kind: 'bomber', act: 'death' } }, { id: 'status.lifesteal', play: { mode: 'status', k: 'lifesteal' } }]);
    await start(5, 'rune'); G.floorCleared = () => {}; out.cases = 0; out.caseMiss = [];
    for (const it of list) { try { P.stop(); P.clear(); G.relics.length = 0; G.zones.forEach(z => { z.life = 0; }); G.phase = 'fight'; G.p.x = G.p.z = 0; step(0.6); const n0 = T.fx3log[it.id] || 0; const d = P.play(it, { aim: Math.PI }); step((d || 3) + 0.6); out.cases++; if (!((T.fx3log[it.id] || 0) > n0)) out.caseMiss.push(it.id); } catch (e) { err('case ' + it.id, e); } }
    P.stop(); G.update = tick0;
  }

  /* ── 7. 流派機制:每派用前 6 招連打一段 ── */
  if (ONLY.includes('schools')) for (const s of ARC_SCHOOLS) {
    try {
      ArcMeta.data.awaken = 4;
      await start(15, s.id);
      dummies(3, 'brute'); G.enemies.forEach(e => { e.hp = e.maxHp = 400; });
      const D = arcDeck(s.id);
      for (let r = 0; r < 3; r++) for (const c of D.cards.slice(0, 8)) { tough(); try { castOne(s.id, c.id); } catch (er) {} step(0.45); }
      /* 擊破、爆擊、引爆、熱度滿,讓每一階覺醒都有機會出場 */
      try { const e = G.enemies[0]; if (e && e.tough) { e.tough.v = 0; ArcCombat.breakEnemy(G, e, 'phys'); } G.damage(G.enemies[1] || e, 10, { elem: 'phys', src: 'card', crit: true }); if (s.id === 'astro') { ArcCombat.heat = 99; for (let i = 0; i < 3; i++) { tough(); castOne(s.id, D.cards[0].id); step(0.5); } } if (s.id === 'rune' && e) G.damage(e, 10, { src: 'super', elem: 'phys' });
        if (s.id === 'alchemy' && e) { ['burn', 'poison', 'bleed'].forEach(tp => ArcCombat.addDot(e, tp, 5, 9)); step(0.2); ArcCombat.detonate(G, e, ['burn', 'poison', 'bleed'], { k: 1.5, spread: true, r: 3.5 }); }
        if (s.id === 'iching' && e) { try { ArcCombat.passYao(G, e, { yang: 1, yin: 1 }); } catch (er2) {} }
        if (s.id === 'ganzhi') { G._gzLast = 'wood'; for (let i = 0; i < 12; i++) { G._gzChain = (G._gzChain || 0) + 1; step(0.3); } }
        if (s.id === 'tarot') { const ult = (D.combos || []).find(c => c.kind === 'ult'); if (ult) { tough(); try { castOne(s.id, ult.id); } catch (er2) {} step(1); } }
        if (s.id === 'astro') { ArcCombat.heat = 100; step(0.3); ArcCombat.heat = 40; step(0.3); }
      } catch (er) { err('awaken ' + s.id, er); }
      step(3);
      ArcMeta.data.awaken = 0;
    } catch (e) { err('school ' + s.id, e); }
  }

  out.tier = ArcDirector.X && ArcDirector.X.tier(); out.log = T.log; out.orphans = T.orphans; out.fx3 = T.fx3log;
  out.fx3ids = ArcFx3.ids(); out.fx3errs = ArcFx3.errs.slice(0, 20); out.dirErrs = (ArcDirector.errs || []).slice(0, 20); out.v2 = typeof ArcVfx2 !== 'undefined' ? { on: ArcVfx2.on !== false, fell: !!(ArcVfx2.state && ArcVfx2.state().fellBack) } : null;
  return JSON.stringify(out);
})()`));
res.consoleErrs = errs.slice(0, 40);
writeFileSync(arg('out', '/tmp/fx-trace.json'), JSON.stringify(res, null, 1));
const n = Object.keys(res.log || {}).length, o = Object.keys(res.orphans || {}).length;
console.log('installed', res.installed, 'contexts', n, 'orphans', o, 'errs', res.errs.length, 'skills', res.skills, 'relics', res.relics);
