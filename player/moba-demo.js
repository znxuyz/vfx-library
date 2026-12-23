/* 施放方式提案:參考 MOBA 電腦遊戲和手遊常見的施放方式(只參考玩法和手感,不照抄任何遊戲的名字和長相)。
   - 手機的操作:按住右下的放招鈕拖曳瞄準、放開出招;拖到右上「取消」放開就不出;輕點一下 = 快速施放(自動找最近的怪)。
   - 十招各用一種施放方式:蓄力、向量(兩點)、定點延遲、再按一次、充能、鉤爪、引導、遠距狙擊、跳躍落點、開關。
   這只是給人看手感的試作,數值照「改前大約打多少」去配;真的放進秘儀地城要照遊戲的韌性、抗性、連擊重新調。
   需要 vfx-sprite.js(window.VFX)。頁面上要有 #moba 區塊(見 index.html)。 */
(() => {
  const $q = s => document.querySelector(s);
  const box = $q("#moba");
  if (!box || !window.VFX) return;
  const cv = $q("#mobacv"), g = cv.getContext("2d");
  const W = cv.width, H = cv.height, U = 48;           // 1 格 = 48 像素(跟地上的格線一樣)
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* mode:charge 蓄力 / vector 向量 / loc 定點 / recast 再按一次 / ammo 充能 / hook 鉤爪 / channel 引導 / snipe 狙擊 / leap 跳躍 / toggle 開關 */
  const SK = [
    { id: "ox", mode: "charge", school: "干支", name: "鐵牛衝鋒 → 蓄力衝鋒", col: "#ffcf7a", range: 7,
      how: "按住放招鈕蓄力(最多 1 秒),衝刺距離從 3 格拉長到 7 格;拖曳決定方向,放開就衝。",
      now: "鐵牛往前衝 5 格,撞到的怪 24 點並撞飛。",
      next: "蓄力越久衝越遠、越痛:18 點(3 格)到 30 點(7 格),撞飛照舊。",
      bal: "蓄 0.5 秒時約 5 格 24 點,跟改前一樣;想撞遠處的怪要先停一下蓄力。" },
    { id: "kun", mode: "vector", school: "易經", name: "黃土牆 → 兩點立牆", col: "#e0c070", range: 6,
      how: "拖到要立牆的地方停一下(定住起點),再往旁邊拖決定牆的方向;放開立牆。輕點一下就在最近的怪前面橫著立。",
      now: "前方隆起一道 3.6 格長的黃土牆 4 秒,擋子彈,碰到牆的怪記一陰。",
      next: "牆可以立在 6 格內的任何地方、轉任何方向:可以把怪圍在牆邊,也可以斜著擋住一排子彈。",
      bal: "長度、時間、記陰都不變,只是位置和方向自己決定。" },
    { id: "star", mode: "loc", school: "塔羅", name: "星星 → 定點流星", col: "#ffe89a", range: 8,
      how: "拖曳移動地上的落點圈(8 格內),放開後落點先出現影子,0.6 秒後流星砸下。",
      now: "流星砸向目標區域 28 點(2~5 段)。",
      next: "落點自己選,砸下前有 0.6 秒的影子:可以預判怪會走到哪裡,也看得出會打到誰。",
      bal: "傷害不變;多了 0.6 秒延遲,換來可以砸在遠處的怪群。" },
    { id: "ehwaz", mode: "recast", school: "盧恩", name: "馬 Ehwaz → 瞬移再返回", col: "#9fe0ff", range: 4,
      how: "第一次:往拖的方向瞬移 4 格,原地留一枚符文。3 秒內再按一次:飛回符文,路上的怪各 10 點。",
      now: "向前瞬移 4 格。",
      next: "可以衝進怪群放招、再按一次退回安全的地方;回程會打穿路上的怪。",
      bal: "改前沒有傷害;回程 10 點是給「進去又出來」的獎勵,不按第二次就跟改前一樣。" },
    { id: "azoth", mode: "ammo", school: "煉金", name: "靈汞 → 三發充能", col: "#d8e8ff", range: 8,
      how: "放招鈕上有 3 格充能,每按一下射一顆汞珠;每 1.2 秒補回 1 格。可以連點也可以拖曳瞄準。",
      now: "一次射出三發高速汞珠,各 10 點,每發可再穿 1 隻。",
      next: "三發拆開成 3 格充能,一顆一顆瞄,可以打三個方向的怪;每發 10 點、穿 1 隻照舊。",
      bal: "三發全打總量一樣 30 點,差別是分開瞄得準、但要多按兩下。" },
    { id: "gebo", mode: "hook", school: "盧恩", name: "禮物 Gebo → 鉤爪直線", col: "#7ad0ff", range: 7,
      how: "拖曳看一條直線指示,放開丟出鉤爪;打到第一隻小怪把牠拉過來,打到精英或 Boss 改成把你拉過去。",
      now: "勾索 5 點,自動把最近的怪拉近 3 格。",
      next: "鉤爪要瞄準,7 格內打到的第一隻:小怪拉到身邊並 8 點,大怪把你拉過去。沒打到就收回。",
      bal: "會打空,所以打中時傷害從 5 提到 8,並且拉到身邊而不是 3 格。" },
    { id: "ding", mode: "channel", school: "干支", name: "燭龍 → 引導火光", col: "#ff9a4a", range: 6,
      how: "按住放招鈕就一直噴火(最多 2 秒),拖曳轉方向;放開就停。噴火時走路變慢。",
      now: "燭龍吐出 1.5 秒火光束,自動左右掃過前方 6 格,同一隻怪每 0.25 秒 5 點。",
      next: "火光跟著你拖的方向轉,可以一直燒同一隻,也可以掃一圈;最多 2 秒,想停隨時放開。",
      bal: "每 0.25 秒 5 點不變;最長從 1.5 秒變 2 秒,但要一直按著、走不快。" },
    { id: "sag", mode: "snipe", school: "占星", name: "射手 → 遠距神箭", col: "#ffb070", range: 14,
      how: "拖曳時畫出一條很長的瞄準線(14 格);放開射出穿透神箭,飛越遠越痛。",
      now: "射出 10 點追蹤火箭,遠處落下火雨,火海每秒 8 點 3 秒。",
      next: "神箭不追蹤、會穿透一排怪:近處 10 點,每飛 1 格 +1 點(最多 22 點);落地的地方照舊下火雨。",
      bal: "近身打跟改前一樣 10 點;站遠、瞄得準才拿得到多的。" },
    { id: "emperor", mode: "leap", school: "塔羅", name: "皇帝 → 跳躍落點", col: "#ffd060", range: 5,
      how: "拖曳選落點(5 格內),放開跳過去;飛在空中 0.4 秒不會被打,落地前地上先畫出落地圈。",
      now: "皇帝躍向前方 2.4 格砸下,22 點並把周圍的怪震開。",
      next: "落點自己選,最遠 5 格;落地圈先畫出來,看得到會震到誰。",
      bal: "傷害和震開不變;多了選位置和空中 0.4 秒無敵。" },
    { id: "xun", mode: "toggle", school: "易經", name: "巽 → 旋風開關", col: "#b8ffd0", range: 2,
      how: "點一下打開旋風、再點一下關掉;開著的時候每秒用掉 6 點能量(試玩場有 60 點)。",
      now: "小旋風在身邊 1.8 格外繞轉 3 秒,彈開子彈,掃到的怪記一陰並推開。",
      next: "旋風想開多久就開多久,能量用完自己關;掃到的怪每 0.5 秒記一陰並推開。",
      bal: "能量 60 點最多開 10 秒,但開著就不能存能量放大招。" },
  ];

  let lib = null;
  VFX.load("library/manifest.json", { quality: "half" }).then(l => {
    lib = l;
    lib.preload(["hit_spark", "rock_burst", "meteor_shower", "summon_flash", "dust_ring", "wind_slash", "fire_burst",
      "ground_crack", "defeat_poof", "crit_flash", "quake_stomp", "water_splash"]).catch(() => {});
  }).catch(() => {});
  const fx = (id, x, y, s, o) => { if (lib) lib.spawn(id, Object.assign({ x, y, scale: s || 0.5 }, o || {})).catch(() => {}); };

  /* ---- 場上 ---- */
  const P = { x: 200, y: H / 2, tx: 200, ty: H / 2, r: 16, dash: null, trail: [], air: 0, energy: 60, slow: 0 };
  let foes = [], pops = [], bolts = [], later = [], walls = [], marks = [], beams = [], t = 0;
  const spawnFoe = (elite) => ({ hx: rand(460, W - 80), hy: rand(80, H - 140), x: 0, y: 0, vx: rand(-20, 20), vy: rand(-20, 20),
    r: elite ? 30 : 20, hp: elite ? 400 : 120, max: elite ? 400 : 120, elite: !!elite, hit: 0, yin: 0, kb: null, dead: 0, burn: 0 });
  const place = e => { e.x = e.hx; e.y = e.hy; return e; };
  const reset = () => { foes = []; for (let i = 0; i < 6; i++) foes.push(place(spawnFoe(i === 0))); bolts = []; later = []; walls = []; marks = []; beams = []; };
  reset();
  const alive = () => foes.filter(e => !e.dead);
  const nearest = (from, range) => alive().filter(e => !range || dist(from, e) < range).sort((a, b) => dist(from, a) - dist(from, b))[0];
  const after = (s, fn) => later.push({ at: t + s, fn });
  const pop = (x, y, txt, col, big) => pops.push({ x, y, txt, col, big, t: 0 });
  function damage(e, n, col, big) {
    if (!e || e.dead) return;
    n = Math.max(1, Math.round(n)); e.hp -= n; e.hit = 0.15;
    pop(e.x + rand(-8, 8), e.y - e.r - 6, String(n), col || "#fff", big);
    if (e.hp <= 0) { e.dead = 1; fx("defeat_poof", e.x, e.y, 0.45); after(1.3, () => Object.assign(e, place(spawnFoe(e.elite)))); }
  }
  const knock = (e, from, d) => { const a = Math.atan2(e.y - from.y, e.x - from.x); e.kb = { vx: Math.cos(a) * d * 6, vy: Math.sin(a) * d * 6, t: 0.16 }; };
  /* 點到線段的距離 */
  const segD = (p, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1, k = clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / l2, 0, 1);
    return Math.hypot(p.x - a.x - vx * k, p.y - a.y - vy * k); };

  /* ---- 瞄準狀態(放招鈕) ---- */
  const BTN = { x: W - 150, y: H - 110, r: 52 }, CANCEL = { x: W - 80, y: 60, r: 36 };
  const A = { on: false, sx: 0, sy: 0, px: 0, py: 0, t0: 0, ang: 0, k: 0, moved: false, cancel: false, lockT: 0, vecStart: null, charge: 0 };
  let cur = SK[0];
  const ST = {};     // 每招自己的狀態:充能、再按一次、開關
  const st = id => ST[id] || (ST[id] = { ammo: 3, refill: 0, recast: 0, rune: null, on: false });
  /* 從瞄準狀態算出方向和距離;沒拖(輕點)就自動找最近的怪(目標寬容) */
  function aimInfo(s) {
    const R = s.range * U;
    if (!A.moved) {
      const e = nearest(P, R * 1.2) || nearest(P);
      const a = e ? Math.atan2(e.y - P.y, e.x - P.x) : 0, d = e ? Math.min(R, dist(P, e)) : R * 0.6;
      return { ang: a, d, pt: { x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d }, auto: e };
    }
    const d = R * clamp(A.k, 0, 1);
    return { ang: A.ang, d, pt: { x: P.x + Math.cos(A.ang) * d, y: P.y + Math.sin(A.ang) * d } };
  }

  /* ---- 每一招 ---- */
  function release(s, ai) {
    const S = st(s.id);
    switch (s.mode) {
      case "charge": {
        const k = clamp(A.charge, 0, 1), len = (3 + 4 * k) * U, dmg = Math.round(18 + 12 * k);
        const to = { x: clamp(P.x + Math.cos(ai.ang) * len, 30, W - 30), y: clamp(P.y + Math.sin(ai.ang) * len, 30, H - 30) };
        const from = { x: P.x, y: P.y }, hit = new Set();
        P.dash = { fx: P.x, fy: P.y, tx: to.x, ty: to.y, t: 0, d: 0.22, on: () => alive().forEach(e => {
          if (!hit.has(e) && segD(e, from, P) < e.r + 22) { hit.add(e); damage(e, dmg, s.col, true); knock(e, P, 90); fx("rock_burst", e.x, e.y, 0.32); }
        }) };
        fx("dust_ring", P.x, P.y, 0.35);
        pop(P.x, P.y - 40, "蓄力 " + Math.round(k * 100) + "%", s.col, true);
        break;
      }
      case "vector": {
        const c = A.vecStart || ai.pt, a = A.vecStart ? A.vecAng : ai.ang + Math.PI / 2, L = 3.6 * U;
        const p1 = { x: c.x - Math.cos(a) * L / 2, y: c.y - Math.sin(a) * L / 2 }, p2 = { x: c.x + Math.cos(a) * L / 2, y: c.y + Math.sin(a) * L / 2 };
        walls.push({ a: p1, b: p2, end: t + 4, col: s.col, touched: new Set() });
        fx("ground_crack", c.x, c.y, 0.45, { rotation: a });
        break;
      }
      case "loc": {
        const c = ai.pt;
        marks.push({ x: c.x, y: c.y, r: 1.6 * U, end: t + 0.6, col: s.col, kind: "shadow" });
        after(0.6, () => {
          fx("meteor_shower", c.x, c.y - 30, 0.5); fx("crit_flash", c.x, c.y, 0.45);
          const seg = 2 + Math.floor(Math.random() * 4);
          alive().filter(e => dist(e, c) < 1.6 * U + e.r).forEach(e => damage(e, 28 * seg / 3.5, s.col, true));
          pop(c.x, c.y - 60, seg + " 段", s.col, true);
        });
        break;
      }
      case "recast": {
        if (S.recast > t && S.rune) {                  // 第二次:飛回符文,路上打穿
          const from = { x: P.x, y: P.y }, to = S.rune, hit = new Set();
          P.dash = { fx: P.x, fy: P.y, tx: to.x, ty: to.y, t: 0, d: 0.18, on: () => alive().forEach(e => {
            if (!hit.has(e) && segD(e, from, P) < e.r + 20) { hit.add(e); damage(e, 10, s.col); fx("wind_slash", e.x, e.y, 0.3); }
          }) };
          S.recast = 0; S.rune = null;
        } else {                                       // 第一次:瞬移,原地留符文
          S.rune = { x: P.x, y: P.y };
          fx("summon_flash", P.x, P.y, 0.35);
          const to = { x: clamp(P.x + Math.cos(ai.ang) * 4 * U, 30, W - 30), y: clamp(P.y + Math.sin(ai.ang) * 4 * U, 30, H - 30) };
          P.trail.push({ x: P.x, y: P.y, a: 1 });
          P.x = P.tx = to.x; P.y = P.ty = to.y;
          fx("summon_flash", P.x, P.y, 0.3);
          S.recast = t + 3;
        }
        break;
      }
      case "ammo": {
        if (S.ammo <= 0) { pop(P.x, P.y - 40, "充能用完了", "#ff9a9a"); return; }
        S.ammo--;
        bolts.push({ x: P.x, y: P.y, vx: Math.cos(ai.ang) * 900, vy: Math.sin(ai.ang) * 900, life: s.range * U / 900, col: s.col, pierce: 1, dmg: 10, hit: new Set(), r: 8 });
        break;
      }
      case "hook": {
        bolts.push({ x: P.x, y: P.y, vx: Math.cos(ai.ang) * 1000, vy: Math.sin(ai.ang) * 1000, life: s.range * U / 1000, col: s.col, hook: true, hit: new Set(), r: 12 });
        break;
      }
      case "snipe": {
        bolts.push({ x: P.x, y: P.y, ox: P.x, oy: P.y, vx: Math.cos(ai.ang) * 1300, vy: Math.sin(ai.ang) * 1300, life: s.range * U / 1300, col: s.col,
          pierce: 99, snipe: true, hit: new Set(), r: 10, onEnd: b => { marks.push({ x: b.x, y: b.y, r: 1.2 * U, end: t + 3, col: "#ff7a3a", kind: "burn" }); fx("fire_burst", b.x, b.y, 0.4); } });
        break;
      }
      case "leap": {
        const c = { x: clamp(ai.pt.x, 30, W - 30), y: clamp(ai.pt.y, 30, H - 30) };
        marks.push({ x: c.x, y: c.y, r: 1.8 * U, end: t + 0.4, col: s.col, kind: "land" });
        P.dash = { fx: P.x, fy: P.y, tx: c.x, ty: c.y, t: 0, d: 0.4, arc: true };
        P.air = t + 0.4;
        after(0.4, () => {
          fx("quake_stomp", c.x, c.y, 0.5);
          alive().filter(e => dist(e, c) < 1.8 * U + e.r).forEach(e => { damage(e, 22, s.col, true); knock(e, c, 80); });
        });
        break;
      }
      case "toggle": {
        S.on = !S.on;
        pop(P.x, P.y - 40, S.on ? "旋風 開" : "旋風 關", s.col, true);
        break;
      }
    }
  }
  /* 引導:按著的每一格 */
  let chanAcc = 0, chanT = 0;
  function channelTick(s, dt) {
    chanT += dt; chanAcc += dt;
    const ai = aimInfo(s), R = s.range * U;
    const end = { x: P.x + Math.cos(ai.ang) * R, y: P.y + Math.sin(ai.ang) * R };
    beams = [{ a: { x: P.x, y: P.y }, b: end, col: s.col, life: 0.06 }];
    if (chanAcc >= 0.25) {
      chanAcc -= 0.25;
      alive().filter(e => segD(e, P, end) < e.r + 18).forEach(e => { damage(e, 5, s.col); e.burn = 0.3; });
    }
    if (chanT >= 2) endAim(true);
  }

  /* ---- 輸入 ---- */
  const toArena = ev => { const r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height }; };
  function startAim(p) {
    Object.assign(A, { on: true, sx: p.x, sy: p.y, px: p.x, py: p.y, t0: t, moved: false, cancel: false, lockT: 0, vecStart: null, charge: 0, k: 0 });
    chanAcc = 0.25; chanT = 0;
    if (cur.mode === "toggle") { release(cur, aimInfo(cur)); A.on = false; }
  }
  function moveAim(p) {
    if (!A.on) return;
    A.px = p.x; A.py = p.y;
    const dx = p.x - BTN.x, dy = p.y - BTN.y, d = Math.hypot(dx, dy);
    if (d > 10) { A.moved = true; A.ang = Math.atan2(dy, dx); A.k = clamp(d / 110, 0, 1); }
    A.cancel = Math.hypot(p.x - CANCEL.x, p.y - CANCEL.y) < CANCEL.r + 8;
  }
  function endAim(force) {
    if (!A.on) return;
    A.on = false; beams = [];
    if (A.cancel && !force) { pop(BTN.x, BTN.y - 70, "取消", "#ffb0b0", true); return; }
    if (cur.mode === "channel") return;          // 引導:放開就停
    release(cur, aimInfo(cur));
  }
  cv.addEventListener("pointerdown", ev => {
    const p = toArena(ev);
    if (Math.hypot(p.x - BTN.x, p.y - BTN.y) < BTN.r + 10) { cv.setPointerCapture(ev.pointerId); startAim(p); ev.preventDefault(); return; }
    P.tx = p.x; P.ty = p.y;                      // 點場地 = 走過去
  });
  cv.addEventListener("pointermove", ev => moveAim(toArena(ev)));
  cv.addEventListener("pointerup", () => endAim());
  cv.addEventListener("pointercancel", () => { A.cancel = true; endAim(); });
  document.addEventListener("keydown", ev => {
    if (ev.target.closest && ev.target.closest("input,textarea,select")) return;
    const r = box.getBoundingClientRect();
    if (ev.key === "q" || ev.key === "Q") if (r.top < innerHeight && r.bottom > 0) { ev.preventDefault(); A.moved = false; A.charge = 1; release(cur, aimInfo(cur)); }
  });

  /* ---- 介面 ---- */
  const list = $q("#mobalist"), info = $q("#mobainfo");
  function show(s) {
    cur = s; A.on = false; beams = [];
    for (const b of list.children) b.setAttribute("aria-pressed", String(b.dataset.id === s.id));
    info.textContent = "";
    const add = (lab, txt) => { const p = document.createElement("p"); const b = document.createElement("b"); b.textContent = lab; p.append(b, txt); info.append(p); };
    add("流派：", s.school); add("怎麼放：", s.how); add("現在：", s.now); add("提案：", s.next); add("數值：", s.bal);
  }
  SK.forEach(s => { const b = document.createElement("button"); b.textContent = s.name; b.dataset.id = s.id; b.onclick = () => show(s); list.append(b); });
  show(SK[0]);
  $q("#mobareset").onclick = () => { reset(); Object.keys(ST).forEach(k => delete ST[k]); P.energy = 60; };

  /* ---- 迴圈 ---- */
  let last = performance.now();
  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    later.filter(l => l.at <= t).forEach(l => { later.splice(later.indexOf(l), 1); l.fn(); });
    if (A.on) {
      if (cur.mode === "charge") A.charge = clamp((t - A.t0) / 1, 0, 1);
      if (cur.mode === "channel" && !A.cancel) channelTick(cur, dt);
      if (cur.mode === "vector") {                 // 拖到一個地方停 0.35 秒 = 定住起點,接著拖的是方向
        const sp = Math.hypot(A.px - (A.lx || A.px), A.py - (A.ly || A.py)); A.lx = A.px; A.ly = A.py;
        if (!A.vecStart && A.moved) { A.lockT = sp < 1.5 ? A.lockT + dt : 0; if (A.lockT > 0.35) { A.vecStart = aimInfo(cur).pt; A.vecBase = { x: A.px, y: A.py }; A.vecAng = A.ang + Math.PI / 2; } }
        else if (A.vecStart) { const dx = A.px - A.vecBase.x, dy = A.py - A.vecBase.y; if (Math.hypot(dx, dy) > 12) A.vecAng = Math.atan2(dy, dx); }
      }
    }
    // 充能、開關
    const az = st("azoth"); if (az.ammo < 3) { az.refill += dt; if (az.refill >= 1.2) { az.refill = 0; az.ammo++; } } else az.refill = 0;
    const xu = st("xun");
    if (xu.on) {
      P.energy -= 6 * dt; if (P.energy <= 0) { P.energy = 0; xu.on = false; pop(P.x, P.y - 40, "能量用完,旋風關了", "#b8ffd0"); }
      xu.acc = (xu.acc || 0) + dt;
      if (xu.acc >= 0.5) { xu.acc = 0; alive().filter(e => dist(e, P) < 2 * U + e.r).forEach(e => { e.yin = Math.min(3, e.yin + 1); damage(e, 3, "#b8ffd0"); knock(e, P, 40); fx("wind_slash", e.x, e.y, 0.25, { rotation: Math.random() * TAU }); }); }
    } else P.energy = Math.min(60, P.energy + 3 * dt);
    // 玩家
    const slowK = A.on && cur.mode === "channel" ? 0.45 : 1;
    if (P.dash) {
      const d = P.dash; d.t += dt; const k = Math.min(1, d.t / d.d);
      P.trail.push({ x: P.x, y: P.y, a: 0.6 });
      P.x = d.fx + (d.tx - d.fx) * k; P.y = d.fy + (d.ty - d.fy) * k;
      P.lift = d.arc ? Math.sin(k * Math.PI) * 60 : 0;
      if (d.on) d.on();
      if (k >= 1) { P.dash = null; P.tx = P.x; P.ty = P.y; P.lift = 0; }
    } else {
      const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy);
      if (d > 2) { const s = Math.min(d, 260 * slowK * dt); P.x += dx / d * s; P.y += dy / d * s; }
    }
    P.trail.forEach(q => q.a -= dt * 2.5); P.trail = P.trail.filter(q => q.a > 0);
    // 怪
    alive().forEach(e => {
      if (e.kb) { e.x += e.kb.vx * dt; e.y += e.kb.vy * dt; e.kb.t -= dt; if (e.kb.t <= 0) e.kb = null; }
      else if (e.pull) { const k = Math.min(1, dt * 9); e.x += (e.pull.x - e.x) * k; e.y += (e.pull.y - e.y) * k; if (dist(e, e.pull) < 4) e.pull = null; }
      else { e.x += (e.vx + (e.hx - e.x) * 0.4) * dt; e.y += (e.vy + (e.hy - e.y) * 0.4) * dt; if (Math.random() < dt * 0.5) { e.vx = rand(-25, 25); e.vy = rand(-25, 25); } }
      walls.forEach(w => { const d = segD(e, w.a, w.b); if (d < e.r + 6) { if (!w.touched.has(e)) { w.touched.add(e); e.yin = Math.min(3, e.yin + 1); pop(e.x, e.y - 40, "陰", "#9ad0ff"); }
        const vx = w.b.y - w.a.y, vy = -(w.b.x - w.a.x), l = Math.hypot(vx, vy) || 1, side = Math.sign((e.x - w.a.x) * vx + (e.y - w.a.y) * vy) || 1;
        e.x += vx / l * side * (e.r + 6 - d); e.y += vy / l * side * (e.r + 6 - d); } });
      e.x = clamp(e.x, 40, W - 30); e.y = clamp(e.y, 40, H - 30);
      e.hit = Math.max(0, e.hit - dt); e.burn = Math.max(0, e.burn - dt);
    });
    marks.forEach(m => { if (m.kind === "burn") { m.acc = (m.acc || 0) + dt; if (m.acc >= 1) { m.acc = 0; alive().filter(e => dist(e, m) < m.r + e.r).forEach(e => damage(e, 8, "#ff7a3a")); } } });
    marks = marks.filter(m => m.end > t);
    walls = walls.filter(w => w.end > t);
    // 子彈
    bolts.forEach(b => {
      if (b.back) {                                  // 鉤爪收回
        const dx = P.x - b.x, dy = P.y - b.y, d = Math.hypot(dx, dy);
        if (d < 20) { b.done = 1; return; }
        b.x += dx / d * 1400 * dt; b.y += dy / d * 1400 * dt; return;
      }
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      for (const e of alive()) {
        if (b.hit.has(e) || dist(b, e) > e.r + b.r) continue;
        b.hit.add(e);
        if (b.hook) {
          if (e.elite) { const a = Math.atan2(e.y - P.y, e.x - P.x), to = { x: e.x - Math.cos(a) * (e.r + 22), y: e.y - Math.sin(a) * (e.r + 22) };
            P.dash = { fx: P.x, fy: P.y, tx: to.x, ty: to.y, t: 0, d: 0.2 }; damage(e, 8, b.col, true); pop(e.x, e.y - 56, "大怪:拉你過去", b.col, true); }
          else { const a = Math.atan2(e.y - P.y, e.x - P.x); e.pull = { x: P.x + Math.cos(a) * (P.r + e.r + 6), y: P.y + Math.sin(a) * (P.r + e.r + 6) }; damage(e, 8, b.col, true); }
          fx("hit_spark", e.x, e.y, 0.35); b.back = true; return;
        }
        let n = b.dmg || 10;
        if (b.snipe) n = Math.min(22, 10 + Math.hypot(b.x - b.ox, b.y - b.oy) / U);
        damage(e, n, b.col, b.snipe); fx("hit_spark", e.x, e.y, 0.3);
        if (b.hit.size > b.pierce) { b.done = 1; return; }
      }
      // 牆擋子彈:這裡只有玩家的子彈,牆不擋自己人;試玩看的是牆的位置
      if (b.life <= 0) { if (b.hook) b.back = true; else { b.done = 1; if (b.onEnd) b.onEnd(b); } }
    });
    bolts = bolts.filter(b => !b.done);
    beams.forEach(bm => bm.life -= dt);
    pops.forEach(p => p.t += dt); pops = pops.filter(p => p.t < 0.9);
    if (lib) lib.update(dt);
    draw();
    requestAnimationFrame(step);
  }

  function glow(x, y, r, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = a == null ? 1 : a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1;
  }
  function indicator() {
    if (!A.on && !(cur.mode === "recast" && st(cur.id).recast > t)) return;
    const s = cur, R = s.range * U, ai = aimInfo(s), red = A.cancel;
    const line = red ? "rgba(255,120,120,.9)" : "rgba(255,255,255,.85)", fill = red ? "rgba(255,80,80,.16)" : "rgba(255,255,255,.12)";
    g.save();
    if (A.on && s.mode !== "toggle") { g.strokeStyle = "rgba(255,255,255,.18)"; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.arc(P.x, P.y, R, 0, TAU); g.stroke(); g.setLineDash([]); }
    const lineInd = (len, w) => { g.translate(P.x, P.y); g.rotate(ai.ang); g.fillStyle = fill; g.fillRect(0, -w / 2, len, w); g.strokeStyle = line; g.lineWidth = 2; g.strokeRect(0, -w / 2, len, w);
      g.beginPath(); g.moveTo(len - 16, -w / 2 - 6); g.lineTo(len, 0); g.lineTo(len - 16, w / 2 + 6); g.stroke(); g.setTransform(1, 0, 0, 1, 0, 0); };
    const circ = (c, r) => { g.fillStyle = fill; g.beginPath(); g.arc(c.x, c.y, r, 0, TAU); g.fill(); g.strokeStyle = line; g.lineWidth = 2; g.stroke(); };
    if (A.on) switch (s.mode) {
      case "charge": lineInd((3 + 4 * A.charge) * U, 44); break;
      case "hook": case "ammo": lineInd(R, s.mode === "hook" ? 26 : 18); break;
      case "snipe": lineInd(R, 10); break;
      case "channel": lineInd(R, 36); break;
      case "loc": circ(ai.pt, 1.6 * U); break;
      case "leap": circ(ai.pt, 1.8 * U); g.strokeStyle = line; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(ai.pt.x, ai.pt.y); g.stroke(); g.setLineDash([]); break;
      case "recast": lineInd(4 * U, 30); break;
      case "vector": {
        const c = A.vecStart || ai.pt, a = A.vecStart ? A.vecAng : ai.ang + Math.PI / 2, L = 3.6 * U;
        g.translate(c.x, c.y); g.rotate(a); g.fillStyle = fill; g.fillRect(-L / 2, -10, L, 20); g.strokeStyle = line; g.lineWidth = 2; g.strokeRect(-L / 2, -10, L, 20); g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = line; g.font = "bold 13px sans-serif"; g.textAlign = "center";
        g.fillText(A.vecStart ? "起點定住了,拖曳轉方向" : "停一下定住起點", c.x, c.y - 26);
        break;
      }
    }
    if (s.mode === "recast" && st(s.id).rune) { const r = st(s.id).rune; glow(r.x, r.y, 30, "rgba(160,224,255,.9)", 0.9); g.strokeStyle = "rgba(160,224,255,.7)"; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(r.x, r.y); g.stroke(); g.setLineDash([]); }
    g.restore();
  }
  function draw() {
    g.fillStyle = "#17142a"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,255,255,.04)"; g.lineWidth = 1;
    for (let x = 0; x < W; x += U) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += U) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    // 地上的東西
    marks.forEach(m => {
      if (m.kind === "burn") { glow(m.x, m.y, m.r, "rgba(255,122,58,.55)", 0.8); return; }
      const k = clamp(1 - (m.end - t) / (m.kind === "land" ? 0.4 : 0.6), 0, 1);
      g.fillStyle = m.kind === "shadow" ? "rgba(0,0,0,.35)" : "rgba(255,208,96,.18)"; g.beginPath(); g.arc(m.x, m.y, m.r * (0.4 + 0.6 * k), 0, TAU); g.fill();
      g.strokeStyle = m.col; g.lineWidth = 3; g.beginPath(); g.arc(m.x, m.y, m.r, 0, TAU); g.stroke();
    });
    walls.forEach(w => { g.strokeStyle = "#8a6a30"; g.lineWidth = 18; g.lineCap = "round"; g.beginPath(); g.moveTo(w.a.x, w.a.y); g.lineTo(w.b.x, w.b.y); g.stroke();
      g.strokeStyle = w.col; g.lineWidth = 8; g.stroke(); g.lineCap = "butt"; });
    indicator();
    g.globalCompositeOperation = "lighter";
    beams.forEach(b => { g.strokeStyle = b.col; g.lineWidth = 22; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(b.a.x, b.a.y); g.lineTo(b.b.x, b.b.y); g.stroke();
      g.strokeStyle = "#fff"; g.lineWidth = 6; g.globalAlpha = 1; g.stroke(); });
    bolts.forEach(b => { if (b.hook || b.back) { g.strokeStyle = "rgba(122,208,255,.8)"; g.lineWidth = 3; g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(b.x, b.y); g.stroke(); } glow(b.x, b.y, b.r * 2.2, b.col, 1); });
    if (st("xun").on) { for (let i = 0; i < 3; i++) { const a = t * 6 + i * TAU / 3; glow(P.x + Math.cos(a) * 2 * U, P.y + Math.sin(a) * 2 * U * 0.8, 26, "rgba(184,255,208,.8)", 0.9); } }
    P.trail.forEach(q => glow(q.x, q.y, 22, "rgba(255,210,122,.8)", q.a));
    g.globalCompositeOperation = "source-over";
    alive().forEach(e => {
      g.fillStyle = e.hit > 0 ? "#ffffff" : e.burn > 0 ? "#ffb070" : e.elite ? "#b0507a" : "#8a6ab8";
      g.beginPath(); g.ellipse(e.x, e.y, e.r, e.r * 0.9, 0, 0, TAU); g.fill();
      g.fillStyle = "#2a1a40"; g.beginPath(); g.arc(e.x - 6, e.y - 3, 3, 0, TAU); g.arc(e.x + 6, e.y - 3, 3, 0, TAU); g.fill();
      g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(e.x - 22, e.y + e.r + 6, 44, 5); g.fillStyle = "#ff6a7a"; g.fillRect(e.x - 22, e.y + e.r + 6, 44 * Math.max(0, e.hp / e.max), 5);
      g.font = "12px sans-serif"; g.textAlign = "center";
      if (e.elite) { g.fillStyle = "#ffb0d0"; g.fillText("精英", e.x, e.y - e.r - 8); }
      if (e.yin) { g.fillStyle = "#9ad0ff"; g.fillText("陰".repeat(e.yin), e.x, e.y + e.r + 22); }
    });
    // 玩家(跳起來時畫影子)
    const ly = P.lift || 0;
    if (ly) { g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(P.x, P.y + 6, 18, 8, 0, 0, TAU); g.fill(); }
    glow(P.x, P.y - ly, 34, "rgba(255,240,200,.6)", 0.7);
    g.fillStyle = "#fff3d6"; g.beginPath(); g.arc(P.x, P.y - ly, P.r, 0, TAU); g.fill(); g.strokeStyle = "#ffb020"; g.lineWidth = 3; g.stroke();
    if (lib) lib.draw(g);
    // 放招鈕、取消、充能、能量
    const S = st(cur.id), held = A.on;
    g.fillStyle = held ? "rgba(255,255,255,.22)" : "rgba(255,255,255,.12)"; g.beginPath(); g.arc(BTN.x, BTN.y, BTN.r, 0, TAU); g.fill();
    g.strokeStyle = cur.col; g.lineWidth = 3; g.stroke();
    if (cur.mode === "charge" && held) { g.strokeStyle = "#fff"; g.lineWidth = 6; g.beginPath(); g.arc(BTN.x, BTN.y, BTN.r + 6, -Math.PI / 2, -Math.PI / 2 + TAU * A.charge); g.stroke(); }
    if (cur.mode === "channel" && held) { g.strokeStyle = "#ff9a4a"; g.lineWidth = 6; g.beginPath(); g.arc(BTN.x, BTN.y, BTN.r + 6, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - chanT / 2)); g.stroke(); }
    if (held && A.moved) { const k = clamp(A.k, 0, 1); glow(BTN.x + Math.cos(A.ang) * BTN.r * k, BTN.y + Math.sin(A.ang) * BTN.r * k, 22, "rgba(255,255,255,.9)", 1); }
    g.fillStyle = "#fff"; g.font = "bold 15px sans-serif"; g.textAlign = "center";
    const lab = cur.mode === "recast" && S.recast > t ? "再按一次 " + Math.ceil(S.recast - t) : cur.mode === "toggle" ? (S.on ? "關旋風" : "開旋風") : "放招";
    g.fillText(lab, BTN.x, BTN.y + 5);
    if (cur.mode === "ammo") for (let i = 0; i < 3; i++) { g.fillStyle = i < S.ammo ? "#d8e8ff" : "rgba(255,255,255,.2)"; g.beginPath(); g.arc(BTN.x - 22 + i * 22, BTN.y + 32, 6, 0, TAU); g.fill(); }
    if (cur.mode === "toggle") { g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(BTN.x - 50, BTN.y - BTN.r - 24, 100, 8); g.fillStyle = "#b8ffd0"; g.fillRect(BTN.x - 50, BTN.y - BTN.r - 24, P.energy / 60 * 100, 8); }
    if (held) { g.fillStyle = A.cancel ? "rgba(255,90,90,.6)" : "rgba(255,90,90,.25)"; g.beginPath(); g.arc(CANCEL.x, CANCEL.y, CANCEL.r, 0, TAU); g.fill();
      g.fillStyle = "#fff"; g.font = "bold 14px sans-serif"; g.fillText("取消", CANCEL.x, CANCEL.y + 5); }
    pops.forEach(p => { const k = p.t / 0.9; g.globalAlpha = 1 - k * k; g.font = (p.big ? "bold 20px" : "bold 15px") + " sans-serif"; g.textAlign = "center";
      g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.7)"; g.strokeText(p.txt, p.x, p.y - k * 34); g.fillStyle = p.col; g.fillText(p.txt, p.x, p.y - k * 34); g.globalAlpha = 1; });
  }
  requestAnimationFrame(step);
})();
