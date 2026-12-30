/* ============================================
   地下城 · 特效 3.0 核心(特效庫 vfx-library 0.90 起,守護獸學園 3.73.0 起)
   ────────────────────────────────────────────
   使用者 12/30「秘儀地城全特效系統重製暨典藏級特效庫全面擴充工程」:
   技能以外的特效(普通敵人、精英、Boss、遺物、戰鬥狀態、命中回饋、地形環境)也要升到典藏版的水準,
   而且每一項都要登記進特效庫,能單獨預覽、新舊並排、標記驗收。

   這一支做三件事:
   1. ArcFx3:新版特效(04w1~04w4)的開關與登記。
        · 跟著「技能特效 2.0」的開關(ARC_VFX2.on;備戰「操作」可以換回原本的、04uY 出錯自動退回)。
        · 網址 ?fx3=0 只關掉 3.0 這一層(特效庫的「舊版」那一邊就是這樣開的:修改前的正式版)。
        · ArcFx3.def(id, 說明) 登記一項新版特效;ArcFx3.ids() 給特效庫與覆蓋率檢查對照。
   2. ArcFxTrace:特效足跡(只有特效庫試招台、覆蓋率檢查會打開;正式網站不裝,沒有任何額外負擔)。
        · 把「誰在做事」記成情境:skill.<招>、foe.<怪>.<動作>、elite.<詞綴>、boss.<Boss>.<招>、
          relic.<遺物>.<時機>、status.<狀態>、hit.<來源>、school.<流派機制>、summon.<召喚物>、env.<環境>
        · 包住所有畫特效的入口(ArcVfx 的每一個函式、引擎的 puff / shock / 預告圈 / 預告線 / 敵彈 / 爆炸…、
          典藏層 ArcDirector.X),每一次被叫就記下「哪個情境叫了哪個入口」。只記最外層那一次
          (入口裡面再叫入口不重複算),所以算的是「一次演出」,不是共用零件的數量。
        · 沒有情境的特效記成 orphan(連同叫它的程式位置),覆蓋率檢查會列成缺漏。
   3. 動作分類:情境是「這隻怪的 AI 在做事」時,照叫的入口分成 預警 / 衝鋒預警 / 遠程攻擊 / 爆炸 / 地面危險 / 光束 / 專屬能力,
      特效庫的一項 = 一個擁有者的一種動作(例:foe.archer.shot 骨弓手的遠程攻擊)。
   規則:特效只改長相、不碰判定;每個入口都包 try/catch。
============================================ */
var ARC_FX3_VER = '0.97.0';
var ArcFx3 = (function () {
  var on = typeof ARC_VFX2 === 'undefined' ? true : !!ARC_VFX2.on;
  try {
    var q = (typeof location !== 'undefined' && location.search) || '';
    var m = q.match(/[?&]fx3=([01])/);
    if (m) on = on && m[1] === '1';
    else if (typeof localStorage !== 'undefined' && localStorage.getItem('arc_fx3') === '0') on = false;
  } catch (e) { }
  var defs = {}, plays = {}, fns = {};
  return {
    /* 開著 = 3.0 自己開 + 2.0 還開著(04uY 出錯退回、設定換回原本的,3.0 跟著停) */
    get on() { return on && (typeof ArcDirector === 'undefined' || ArcDirector.on !== false); },
    set on(v) { on = !!v; },
    ver: ARC_FX3_VER, defs: defs, plays: plays,
    /* 登記一項新版特效(id 跟特效庫的項目 id 一樣);fn 可以不給(只登記說明) */
    def: function (id, note, fn) { defs[id] = note || ''; if (fn) fns[id] = fn; },
    /* 直接放一項(遊戲裡的掛勾和特效庫試招台叫的是同一個函式) */
    play: function (id, G, ctx) { var f = fns[id], self = this; if (!f || !this.on) return false; try { this.as(id, function () { f(G, ctx || {}); }); this.played(id); return true; } catch (e) { this.errs.push(id + ': ' + ((e && e.message) || e)); return false; } },
    has: function (id) { return !!fns[id]; },
    /* 在「這一項」的情境裡做事(特效足跡打開時才有作用;之後排進去的 later 也算這一項) */
    as: function (id, fn) { if (typeof ArcFxTrace !== 'undefined' && ArcFxTrace.on) return ArcFxTrace.with(id, fn); return fn(); },
    errs: [],
    ids: function () { return Object.keys(defs); },
    /* 新版特效真的播了一次(特效庫看這個確認「這一項正式遊戲裡有跑到新版」) */
    played: function (id) { plays[id] = (plays[id] || 0) + 1; if (typeof ArcFxTrace !== 'undefined' && ArcFxTrace.on) ArcFxTrace.fx3(id); },
    off: function () { on = false; }
  };
})();

var ArcFxTrace = (function () {
  var T = {
    on: false, installed: false,
    stack: [],        // 情境堆疊(最裡面那一層算)
    depth: 0,         // 入口裡面再叫入口不重複算
    log: {},          // 情境 → { 入口: 次數 }
    orphans: {},      // 沒有情境的:程式位置 → { 入口: 次數 }
    fx3log: {},       // 新版特效播放次數
    src: {},          // 情境 → 程式位置
    hits: 0
  };
  /* 敵人 AI 裡叫到的入口 → 動作 */
  var ACTION = {
    ringMark: 'tele', lineMark: 'lunge', enemyShot: 'shot', boom: 'blast', hazard: 'hazard', beamMesh: 'beam',
    rootFx: 'root', bolt: 'bolt', spikeFx: 'spike', shock: 'shock', arcFx: 'arc'
  };
  T.ACTION = ACTION;
  function top() { return T.stack.length ? T.stack[T.stack.length - 1] : null; }
  /* 現在的情境:包住的入口優先,其次是引擎自己記著的「現在是哪件遺物 / 哪一招」 */
  function ctxNow() {
    var c = top();
    if (c) return c;
    try {
      var G = typeof ArcGame !== 'undefined' ? ArcGame : null;
      if (G && G._relicNow && G._relicNow.def) return 'relic.' + G._relicNow.def.id + '.later';
      if (typeof ArcVfx !== 'undefined' && ArcVfx._cur) return 'skill.' + ArcVfx._cur;
    } catch (e) { }
    return null;
  }
  function where() {
    try {
      var s = (new Error().stack || '').split('\n');
      for (var i = 3; i < s.length; i++) {
        var m = s[i].match(/(0[0-9][^\/\s:]*\.js):(\d+)/);
        if (m && !/04w-fx3/.test(m[1])) return m[1] + ':' + m[2];
      }
    } catch (e) { }
    return '?';
  }
  function bump(o, k, p) { var r = o[k] || (o[k] = {}); r[p] = (r[p] || 0) + 1; }
  /* 入口自己帶的擁有者:子彈 b、地形 z 身上記著是哪一招(cx)、哪件遺物(relic)、是不是敵人的 */
  function ownerOf(a) {
    try {
      var o = a && a[0];
      if (!o || typeof o !== 'object') return null;
      if (o.enemy || o.foe) return 'foe.' + ((o.owner && o.owner.type) || o.fxo || 'bullet') + '.shot';
      if (o.relic && o.relic.def) return 'relic.' + o.relic.def.id + '.later';
      if (o.cx != null) return 'skill.' + o.cx;
      if (o.mech) return 'school.' + ((ArcGame.opt && ArcGame.opt.school) || 'x') + '.zone';
    } catch (e) { }
    return null;
  }
  function note(prim, args) {
    if (!T.on || T.depth > 0) return null;
    var c = ctxNow() || ownerOf(args);
    if (!c) { bump(T.orphans, where(), prim); return null; }
    /* 敵人 / Boss 的 AI:照入口分動作 */
    var m = c.match(/^(foe|boss)\.([^.]+)\.ai$/);
    if (m) c = m[1] + '.' + m[2] + '.' + (ACTION[prim] || 'ability');
    /* 精英共用的蓄力砸地也在 eliteTick 裡:預告圈、衝擊、爆炸算「蓄力砸地」 */
    else if (/^elite\.[a-z]+$/.test(c) && /^(ringMark|shock|boom)$/.test(prim)) c = 'elite.slam';
    bump(T.log, c, prim);
    /* 每個情境記前幾個叫特效的程式位置(特效庫「原始程式來源」那一欄) */
    var w = T.src[c] || (T.src[c] = {});
    if (Object.keys(w).length < 6) { var at = where(); w[at] = (w[at] || 0) + 1; }
    return c;
  }
  /* 包一個畫特效的入口:傳進去的回呼(update、tick、fn)和回傳物件的 update 都帶著這一刻的情境 */
  function wrapPrim(obj, k, label) {
    var f = obj && obj[k];
    if (typeof f !== 'function' || f.__fxw) return;
    var w = function () {
      var c = note(label || k, arguments), args = arguments;
      if (c && T.depth === 0) {
        args = Array.prototype.slice.call(arguments);
        for (var i = 0; i < args.length; i++) {
          if (typeof args[i] === 'function') args[i] = carryAs(c, args[i]);
          else if (args[i] && typeof args[i] === 'object' && !Array.isArray(args[i]) && Object.getPrototypeOf(args[i]) === Object.prototype) {
            ['update', 'tick', 'fn', 'upd'].forEach(function (u) { if (typeof args[i][u] === 'function') args[i][u] = carryAs(c, args[i][u]); });
          }
        }
      }
      var FX = c && typeof ArcGame !== 'undefined' && ArcGame.fx, n0 = FX ? FX.length : 0;
      T.depth++;
      var r;
      try { r = f.apply(this, args); } finally { T.depth--; }
      /* 這一次放進 G.fx 的(預告圈、預告線之後又被別的層包過 update 的)也帶著情境 */
      if (FX && T.depth === 0) for (var j = n0; j < FX.length; j++) { var it = FX[j]; if (it && typeof it.update === 'function' && !it.update.__fxl) it.update = carryAs(c, it.update); }
      if (c && r && typeof r === 'object' && typeof r.update === 'function' && !r.update.__fxl) try { r.update = carryAs(c, r.update); } catch (e) { }
      return r;
    };
    w.__fxw = true; w.__orig = f;
    obj[k] = w;
  }
  function carryAs(c, fn) {
    if (fn.__fxl) return fn;
    var w = function () { var d = T.depth; T.depth = 0; T.stack.push(c); try { return fn.apply(this, arguments); } finally { T.stack.pop(); T.depth = d; } };
    w.__fxl = true; return w;
  }
  /* 包一個「誰在做事」的入口:id 可以是字串或 (this, arguments) => 字串 */
  function wrapCtx(obj, k, id) {
    var f = obj && obj[k];
    if (typeof f !== 'function' || f.__fxc) return;
    var w = function () {
      var c = null;
      try { c = typeof id === 'function' ? id(this, arguments) : id; } catch (e) { }
      if (!c) return f.apply(this, arguments);
      /* 在畫特效的入口裡面才開始的情境(例:特效裡又叫了 damage)照樣記 */
      var d = T.depth; T.depth = 0; T.stack.push(c);
      try { return f.apply(this, arguments); } finally { T.stack.pop(); T.depth = d; }
    };
    w.__fxc = true; w.__orig = f;
    obj[k] = w;
  }
  T.wrapCtx = wrapCtx; T.wrapPrim = wrapPrim; T.ctxNow = ctxNow;
  T.with = function (c, fn) { var d = T.depth; T.depth = 0; T.stack.push(c); try { return fn(); } finally { T.stack.pop(); T.depth = d; } };
  T.fx3 = function (id) { T.fx3log[id] = (T.fx3log[id] || 0) + 1; };
  T.reset = function () { T.log = {}; T.orphans = {}; T.fx3log = {}; T.src = {}; };

  var who = function (e) { return e ? (e.boss ? 'boss.' + e.type : 'foe.' + e.type) : 'foe.?'; };
  /* 不是畫特效的 ArcVfx 函式 */
  var SKIP = /^(init|kit\w*|move|drop|update\w*|setTier|reset|rnd|tex|canvas|cell|atlas|elemOf|catch|fn|arcGeo|circleTex|circleMat|slashMat|pillarMat|paint|drawSchoolCells|keyOf|later|soon|N|K|tierOf|clearAll|dispose\w*|warm\w*|preload\w*|mat\w*|geo\w*|_.*)$/;

  /* 晚一點才做的事(G.later、敵人的持續招 foeFx、V.later / V.soon / X.later):排進去那一刻的情境跟著走 */
  function carry(fn) {
    var c = ctxNow();
    if (!c || typeof fn !== 'function' || fn.__fxl) return fn;
    return carryAs(c, fn);
  }
  function hookArr(arr, key) {
    if (!arr || arr.__fxh) return;
    var push0 = arr.push;
    arr.push = function () {
      for (var i = 0; i < arguments.length; i++) { var it = arguments[i]; if (it && typeof it[key] === 'function') it[key] = carry(it[key]); }
      return push0.apply(this, arguments);
    };
    try { Object.defineProperty(arr, '__fxh', { value: true }); } catch (e) { }
  }
  T.carry = carry;
  T.install = function () {
    if (T.installed) return;
    var G = typeof ArcGame !== 'undefined' ? ArcGame : null, V = typeof ArcVfx !== 'undefined' ? ArcVfx : null;
    if (!G || !V) return;
    T.installed = true;
    /* ── 畫特效的入口 ── */
    Object.keys(V).forEach(function (k) { if (typeof V[k] === 'function' && !SKIP.test(k)) wrapPrim(V, k, 'V.' + k); });
    ['puff', 'shock', 'ringMark', 'lineMark', 'beamMesh', 'bolt', 'spikeFx', 'arcFx', 'addFx', 'boom', 'hazard', 'rootFx', 'enemyShot']
      .forEach(function (k) { wrapPrim(G, k); });
    try { var X = typeof ArcDirector !== 'undefined' && ArcDirector.X; if (X) ['put', 'burst', 'p', 'flash', 'shake', 'light'].forEach(function (k) { wrapPrim(X, k, 'X.' + k); }); } catch (e) { }
    try { if (typeof ArcRoomArt !== 'undefined') Object.keys(ArcRoomArt).forEach(function (k) { if (/portal|door|open|fx|anim/i.test(k) && typeof ArcRoomArt[k] === 'function') wrapPrim(ArcRoomArt, k, 'room.' + k); }); } catch (e) { }

    /* ── 晚一點才做的事:情境跟著走 ── */
    var u0 = G.update;
    G.update = function () { if (T.on) { hookArr(this.later, 'fn'); hookArr(this.fx, 'update'); hookArr(V.items, 'update'); } return u0.apply(this, arguments); };
    if (typeof G.addFoeFx === 'function') { var af = G.addFoeFx; G.addFoeFx = function (o) { if (T.on && o && o.tick) o.tick = carry(o.tick); return af.apply(this, arguments); }; }
    ['later', 'soon'].forEach(function (k) { var f = V[k]; if (typeof f !== 'function') return;
      V[k] = function (a, b) { if (T.on) { if (typeof b === 'function') b = carry(b); else if (a && typeof a.fn === 'function') a.fn = carry(a.fn); } return f.call(this, a, b); }; });
    try { var X0 = typeof ArcDirector !== 'undefined' && ArcDirector.X; if (X0 && X0.later) { var xl = X0.later; X0.later = function (t, fn) { return xl.call(this, t, T.on ? carry(fn) : fn); }; } } catch (e) { }

    /* ── 誰在做事 ── */
    wrapCtx(G, 'updateEnemies', 'foe.appear');
    wrapCtx(G, 'warmVfx', 'env.warm');
    wrapCtx(G, 'enterRoom', 'env.room');
    wrapCtx(G, 'buildDoor', 'env.door');
    wrapCtx(G, 'buildFloor', 'env.floor');
    wrapCtx(G, 'startTrial', 'env.trial');
    wrapCtx(G, 'updateTrial', 'env.trial');
    wrapCtx(G, 'decoy', 'summon.decoy');
    wrapCtx(G, 'orbitAdd', 'summon.orbit');
    /* 敵彈:記下是誰射的,飛行、消失的特效算回那一隻 */
    var es = G.enemyShot;
    G.enemyShot = function () { var r = es.apply(this, arguments); try { var c = ctxNow(); if (r && c) r.fxo = c.replace(/\.(ai|shot|ability|move\.\w+|ult\w*)$/, '').replace(/^(foe|boss|elite)\./, '$1.'); } catch (e) { } return r; };
    wrapCtx(G, 'poseEnemyShot', function (g, a) { var b = a[0]; return b && b.fxo ? b.fxo + '.shot' : 'foe.bullet.shot'; });
    wrapCtx(G, 'cast', function (g) { try { var r = g.recipe(); if (r && r.ok && r.def) return 'skill.' + ((V.keyOf ? V.keyOf(r.def) : null) || r.def.fx || r.def.id); } catch (e) { } return null; });
    wrapCtx(G, 'castFx', function (g, a) { var c = a[1]; var id = (c && c.def && (V.keyOf ? V.keyOf(c.def) : c.def.id)) || a[0]; return 'skill.' + id; });
    wrapCtx(G, 'spawnAt', function (g, a) { var o = a[2] || {}; return (o.boss ? 'boss.' : o.elite ? 'elite.' : 'foe.') + a[1] + '.spawn'; });
    wrapCtx(G, 'enemyAI', function (g, a) { return who(a[0]) + '.ai'; });
    wrapCtx(G, 'bossAI', function (g, a) { return who(a[0]) + '.ai'; });
    wrapCtx(G, 'kill', function (g, a) { var e = a[0]; return e ? (e.boss ? 'boss.' + e.type + '.death' : e.elite ? 'elite.death' : 'foe.' + e.type + '.death') : null; });
    wrapCtx(G, 'damage', function (g, a) {
      var o = a[2] || {};
      if (top() && /^(boss|foe|elite)\./.test(top()) && !/\.(ai|spawn)$/.test(top())) return null;
      if (o.src === 'super' || o._super) return 'school.rune.superBreak';
      if ((!o.src || o.src === 'card') && V._cur) return 'skill.' + V._cur;
      return 'hit.' + (o.crit ? 'crit' : o.dot ? 'dot' : o.src === 'relic' || g._inRelic ? 'relic' : o.src === 'card' ? 'card' : 'other');
    });
    wrapCtx(G, 'hurt', 'hit.player');
    wrapCtx(G, 'heal', 'status.heal');
    wrapCtx(G, 'addShield', 'status.shield');
    wrapCtx(G, 'status', function (g, a) { return 'status.' + a[1]; });
    wrapCtx(G, 'knock', 'status.knock');
    wrapCtx(G, 'knockStun', 'status.stun');
    wrapCtx(G, 'addRelic', function (g, a) { return 'relic.' + a[0] + '.get'; });
    wrapCtx(G, 'updateOrbit', 'summon.orbit');
    wrapCtx(G, 'updateDecoys', 'summon.decoy');
    wrapCtx(G, 'updateAlly', 'summon.ally');
    wrapCtx(G, 'updateHazards', 'env.hazard');
    wrapCtx(G, 'dropGold', 'env.gold');
    wrapCtx(G, 'dropHeart', 'env.heart');
    wrapCtx(G, 'pickup', 'env.pickup');
    wrapCtx(G, 'floorCleared', 'env.portal');
    wrapCtx(G, 'talOnKill', 'talent.onKill');
    wrapCtx(G, 'talShieldBurst', 'talent.shieldBurst');
    wrapCtx(G, 'dash', 'hit.dash');
    if (typeof ArcCombat !== 'undefined') {
      var C = ArcCombat;
      wrapCtx(C, 'breakEnemy', 'status.break');
      wrapCtx(C, 'detonate', 'school.alchemy.detonate');
      wrapCtx(C, 'addDot', function (g, a) { return 'status.dot.' + (a[1] || 'x'); });
      wrapCtx(C, 'tickDots', 'status.dot');
      wrapCtx(C, 'explodeHex', 'school.iching.hex');
      wrapCtx(C, 'touchYao', 'school.iching.yao');
      wrapCtx(C, 'addYao', 'school.iching.yao');
      wrapCtx(C, 'passYao', 'school.iching.pass');
      wrapCtx(C, 'astroCast', 'school.astro.heat');
      wrapCtx(C, 'tarotRoll', 'school.tarot.multi');
      wrapCtx(C, 'split', 'school.split');
      wrapCtx(C, 'interrupt', 'status.interrupt');
      wrapCtx(C, 'eliteTick', function (g, a) { var e = a[1]; return 'elite.' + ((e && e.affix && e.affix[0]) || 'tick'); });
      wrapCtx(C, 'blinkHit', 'elite.blink');
      wrapCtx(C, 'affTick', 'boss.chaostrue.aff');
      wrapCtx(C, 'affApply', 'boss.chaostrue.aff');
      wrapCtx(C, 'schoolTick', function () { var G = ArcGame; return 'school.' + ((G.opt && G.opt.school) || 'x') + '.tick'; });
    }
    if (typeof ArcBossKit !== 'undefined') {
      var K = ArcBossKit;
      Object.keys(K.MOVES || {}).forEach(function (k) { wrapCtx(K.MOVES, k, function (g, a) { return who(a[1]) + '.move.' + k; }); });
      Object.keys(K.ULTS || {}).forEach(function (k) { wrapCtx(K.ULTS, k, function (g, a) { return who(a[1]) + '.ult'; }); });
      wrapCtx(K, 'castUlt', function (g, a) { return who(a[1]) + '.ultCharge'; });
      wrapCtx(K, 'startRest', function (g, a) { return who(a[1]) + '.rest'; });
      wrapCtx(K, 'onUlt', function (g, a) { return who(a[1]) + '.ultCharge'; });
      wrapCtx(K, 'onRelease', function (g, a) { return who(a[1]) + '.ultRelease'; });
      wrapCtx(K, 'onRest', function (g, a) { return who(a[1]) + '.rest'; });
      wrapCtx(K, 'onAff', function (g, a) { return who(a[1]) + '.aff'; });
      if (K.vfx) wrapCtx(K.vfx, 'onPhase', function (g, a) { return who(a[1]) + '.phase'; });
    }
    /* 41 層以後的 Boss 招式(03f DEEP_BOSS 若有) */
    try {
      if (typeof ArcDeepFoes !== 'undefined' && ArcDeepFoes.DEEP_BOSS) Object.keys(ArcDeepFoes.DEEP_BOSS).forEach(function (t) {
        var D = ArcDeepFoes.DEEP_BOSS[t]; if (D && typeof D === 'object') Object.keys(D).forEach(function (k) { if (typeof D[k] === 'function') wrapCtx(D, k, 'boss.' + t + '.move.' + k); });
      });
    } catch (e) { }
    /* 遺物:每一件的每一個時機 */
    if (typeof ArcRelicFx !== 'undefined') Object.keys(ArcRelicFx).forEach(function (id) {
      var h = ArcRelicFx[id]; if (!h) return;
      Object.keys(h).forEach(function (k) { if (typeof h[k] === 'function') wrapCtx(h, k, 'relic.' + id + '.' + k); });
    });
    T.on = true;
  };
  return T;
})();

/* 特效庫試招台與覆蓋率檢查:在 buildScene 之前設 ARC_FX_TRACE = true,裝好特效之後才包(包在最外層) */
if (typeof arcVfx2Defer === 'function') arcVfx2Defer(function () {
  if (typeof ARC_FX_TRACE !== 'undefined' && ARC_FX_TRACE) {
    /* 要在 ArcVfx.init 之後、所有特效層都裝好之後才包:等第一次 update */
    var G = ArcGame, u0 = G.update;
    G.update = function () { if (!ArcFxTrace.installed) try { ArcFxTrace.install(); } catch (e) { } return u0.apply(this, arguments); };
  }
});
