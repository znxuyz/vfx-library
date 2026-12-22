/* 新招式試玩:幾種新的施放方式,在一個小競技場上直接玩。
   這只是給人看手感的試作,不是遊戲本體;數值照「改前大約打多少」去配,
   真的放進秘儀地城時,還要照遊戲裡的韌性、抗性、連擊重新調。
   需要 vfx-sprite.js(window.VFX)。頁面上要有 #mech 區塊(見 index.html)。 */
(() => {
  const $m = s => document.querySelector(s);
  const box = $m("#mech");
  if (!box || !window.VFX) return;
  const cv = $m("#mechcv"), g = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  /* 提案清單:每招一筆。now = 遊戲現在、next = 提案、bal = 傷害怎麼對齊 */
  const SK = [
    { id: "gebo", school: "盧恩", name: "禮物 Gebo → 羈絆鎖鏈", col: "#7ad0ff",
      now: "勾索 5 點，把一隻怪拉近 3 格。",
      next: "鎖鏈連住前方最近的 3 隻怪 4 秒（各 5 點）。打其中一隻，另外兩隻各分到 35%。",
      bal: "只放大你接著打的傷害；分到的傷害不會再分出去。" },
    { id: "ansuz", school: "盧恩", name: "信使 Ansuz → 疾風信使", col: "#b8ffe0",
      now: "蓄力後大風波 12 點，擊退 2.5 格。",
      next: "風之信使飛向最近的怪，在怪之間彈 4 次，每次 8 點，最後一下擊退。",
      bal: "打 3 隻時：改前約 36 點、提案 32 點。" },
    { id: "judge", school: "塔羅", name: "審判 Judgement → 審判帳本", col: "#ffe08a",
      now: "削去全場血最多的怪目前生命的 15%。",
      next: "替血最多的怪記帳 4 秒，記下牠受到的所有傷害；結束時照段數再打一次：1 段 30%、2 段 40%、3 段 50%（Boss 減半，最少 10 點）。",
      bal: "4 秒內打牠 60～100 點時，結算約 20～50 點，和改前差不多，但要你集火。" },
    { id: "kan", school: "易經", name: "陰爻 Kan → 水鞭連環", col: "#6ab8ff",
      now: "高壓水鞭 12 點打一隻，擊退 3 格；每有 1 陰 +4 點。",
      next: "水鞭打中後連甩到附近另外 2 隻，每下 8 點並各記一陰；最後一下擊退。每有 1 陰 +4 點照舊。",
      bal: "改前單體 12 點，提案三隻共 24 點起。" },
    { id: "gemini", school: "占星", name: "雙子 Gemini → 星影回放", col: "#c8a8ff",
      now: "移速 +25% 4 秒，原地留一個分身吸引怪。",
      next: "分身留在原地 4 秒；這段時間你接下來放的 2 招，分身會在 0.6 秒後從它的位置重放一次，傷害 35%。",
      bal: "加的傷害是兩招的 35%，所以分身招本身不打人。" },
    { id: "geng", school: "干支", name: "干將 Geng → 干將三連突", col: "#ffd27a",
      now: "原地三段劍：橫斬、回斬各 8 點，最後突刺 12 點並擊退。",
      next: "連續突進：衝到最近的怪斬 8 點，再衝到下一隻斬 8 點，最後衝刺突刺 12 點並擊退；怪不夠就回頭砍同一隻。",
      bal: "總傷害一樣 28 點，只是會移動、能一次掃三隻。" },
    { id: "fixate", school: "煉金", name: "固定 Fixate → 封存結算", col: "#ff9ad8",
      now: "3 格內的怪定住 2 秒，期間持續傷害不倒數；自己 Armor +3。",
      next: "3 格內的怪封進結晶 2 秒；這 2 秒裡牠們身上的持續傷害照扣並記下來，封印碎掉時一次再打 50%。（試玩時沒中毒的怪會先上毒）",
      bal: "改前是把持續傷害拖長，提案是把一段持續傷害提前 +50% 打出來，總量接近。" },
    { id: "death", school: "塔羅", name: "死神 Death → 殘影雙鐮", col: "#c8a0ff",
      now: "鐮刀往前橫掃 40 點，斬殺生命低於 15% 的小怪。",
      next: "鐮刀先橫掃 30 點；0.5 秒後留在原地的殘影再掃一次 15 點。兩下都會斬殺生命低於 15% 的小怪，所以第一下打殘、第二下收頭。",
      bal: "總量 45 點，比改前多 5 點，但第二下要等 0.5 秒、而且只打原來的扇形。" },
    { id: "gravity", school: "易經", name: "重力毒殺 → 引力毒井", col: "#9be060",
      now: "一塊 4 秒的毒區：區內的怪移速 -80%，每 0.5 秒 8 點毒傷。",
      next: "毒區改成引力井：把區內的怪慢慢吸到中心，毒傷照舊；4 秒到時井口塌陷，每隻還在裡面的怪再吃「6 點 × 被吸住的怪數」（最多 24 點）。",
      bal: "毒傷不變（每隻 64 點）；塌陷是多吸幾隻才有的獎勵，1 隻只多 6 點、4 隻以上每隻多 24 點。" },
    { id: "saturn", school: "占星", name: "土星 Saturn → 星環收束", col: "#d8c090",
      now: "隕石星環繞身 4 秒、從外往內收緊，每顆撞到怪 14 點並推開。",
      next: "星環照樣繞身收緊，但每顆撞到只打 8 點、在怪身上疊 1 層「引力」（最多 5 層）；4 秒到時星環收成一點，每隻怪照層數再吃 6 點 × 層數。",
      bal: "撞到的次數一樣時：改前每下 14，提案每下 8 加收尾每層 6，合計同樣 14；差別是要讓怪一直待在環裡才拿得滿。" },
  ];

  let lib = null;
  VFX.load("library/manifest.json", { quality: "half" }).then(l => {
    lib = l;
    lib.preload(["hit_spark", "hit_slash_x", "wind_slash", "holy_pillar", "water_splash", "sword_slash_a", "sword_slash_b",
      "sword_slash_c", "freeze_encase", "shield_break", "poison_bubbles", "defeat_poof", "summon_flash", "crit_flash",
      "shadow_claw", "explosion_toxic", "rock_burst"]).catch(() => {});
  }).catch(() => {});
  const fx = (id, x, y, s, o) => { if (lib) lib.spawn(id, Object.assign({ x, y, scale: s || 0.5 }, o || {})).catch(() => {}); };

  /* ---- 場上的東西 ---- */
  const P = { x: 170, y: H / 2, tx: 170, ty: H / 2, r: 16, dash: null, trail: [] };
  let foes = [], pops = [], links = [], shots = [], later = [], fans = [], wells = [], rings = [], twin = null, autoOn = true, autoT = 0, t = 0;
  const spawnFoe = () => ({ hx: rand(420, W - 90), hy: rand(90, H - 80), x: 0, y: 0, vx: rand(-20, 20), vy: rand(-20, 20), r: 20,
    hp: 120, max: 120, hit: 0, yin: 0, mark: null, tether: 0, frozen: 0, dot: null, kb: null, dead: 0 });
  const place = e => { e.x = e.hx; e.y = e.hy; return e; };
  for (let i = 0; i < 6; i++) foes.push(place(spawnFoe()));
  const alive = () => foes.filter(e => !e.dead);
  const nearest = (from, n, skip, range) => alive().filter(e => !(skip && skip.includes(e)) && (!range || dist(from, e) < range))
    .sort((a, b) => dist(from, a) - dist(from, b)).slice(0, n || 1);
  const after = (s, fn) => later.push({ at: t + s, fn });
  let scaleNow = 1;                       // 分身重放時 = 0.35

  function pop(x, y, txt, col, big) { pops.push({ x, y, txt, col, big, t: 0 }); }
  function damage(e, n, o) {
    o = o || {};
    if (!e || e.dead) return;
    n = Math.max(1, Math.round(n * (o.noScale ? 1 : scaleNow)));
    e.hp -= n; e.hit = 0.15;
    if (e.mark && t < e.mark.end) e.mark.rec += n;
    if (e.seal && t < e.seal.end && o.dot) e.seal.rec += n;
    pop(e.x + rand(-8, 8), e.y - e.r - 6, String(n), o.col || "#ffffff", o.big);
    if (e.tether > t && !o.share) {
      links.filter(L => L.end > t && L.list.includes(e)).forEach(L => L.list.forEach(f => {
        if (f !== e && !f.dead) { damage(f, n * 0.35, { share: true, col: "#7ad0ff", noScale: true }); L.flash = 0.2; }
      }));
    }
    if (e.hp <= 0) {
      e.dead = 1; fx("defeat_poof", e.x, e.y, 0.45);
      after(1.3, () => Object.assign(e, place(spawnFoe())));
    }
  }
  function knock(e, from, d) {
    const a = Math.atan2(e.y - from.y, e.x - from.x);
    e.kb = { vx: Math.cos(a) * d * 6, vy: Math.sin(a) * d * 6, t: 0.16 };
  }

  /* ---- 每一招 ---- */
  const CAST = {
    gebo(o) {
      const L = nearest(o, 3, null, 460);
      if (!L.length) return;
      L.forEach(e => { e.tether = t + 4; damage(e, 5, { col: "#7ad0ff" }); fx("hit_spark", e.x, e.y, 0.35); });
      links.push({ list: L, end: t + 4, flash: 0.3 });
    },
    ansuz(o) {
      const first = nearest(o, 1, null, 520)[0];
      if (!first) return;
      shots.push({ x: o.x, y: o.y, tgt: first, hits: 0, max: 4, seen: [], col: "#b8ffe0", sp: 900, trail: [],
        onHit(s, e) {
          const last = s.hits === s.max;
          damage(e, 8, { col: "#b8ffe0" }); fx("wind_slash", e.x, e.y, 0.32, { rotation: Math.random() * TAU });
          if (last) { knock(e, s, 70); return null; }
          s.seen.push(e);
          return nearest(e, 1, s.seen, 300)[0] || nearest(e, 1, [e], 300)[0] || null;
        } });
    },
    judge() {
      const e = alive().sort((a, b) => b.hp - a.hp)[0];
      if (!e) return;
      const seg = 1 + Math.floor(Math.random() * 3), pct = [0, 0.3, 0.4, 0.5][seg];
      e.mark = { rec: 0, end: t + 4, seg, pct };
      pop(e.x, e.y - 52, seg + " 段 → " + Math.round(pct * 100) + "%", "#ffe08a", true);
      fx("summon_flash", e.x, e.y, 0.4);
      after(4, () => {
        if (e.dead || !e.mark) return;
        const n = Math.max(10, Math.round(e.mark.rec * e.mark.pct));
        damage(e, n, { col: "#ffe08a", big: true, noScale: true });
        fx("holy_pillar", e.x, e.y - 40, 0.55); fx("crit_flash", e.x, e.y, 0.5);
        e.mark = null;
      });
    },
    kan(o) {
      const a = nearest(o, 1, null, 480)[0];
      if (!a) return;
      const chain = [a];
      while (chain.length < 3) { const n = nearest(chain[chain.length - 1], 1, chain, 260)[0]; if (!n) break; chain.push(n); }
      let prev = { x: o.x, y: o.y };
      chain.forEach((e, i) => {
        const from = prev; prev = e;
        after(i * 0.12, () => {
          if (e.dead) return;
          shots.push({ beam: true, a: { x: from.x, y: from.y }, b: e, life: 0.22, col: "#6ab8ff" });
          damage(e, 8 + 4 * e.yin, { col: "#6ab8ff" }); e.yin = Math.min(3, e.yin + 1);
          fx("water_splash", e.x, e.y, 0.34);
          if (i === chain.length - 1) knock(e, from, 80);
        });
      });
    },
    gemini(o) {
      twin = { x: o.x, y: o.y, end: t + 4, left: 2 };
      fx("summon_flash", o.x, o.y, 0.4);
    },
    geng() {
      let hit = [];
      const step = (k) => {
        const tgt = nearest(P, 1, hit, 340)[0] || hit[hit.length - 1] || nearest(P, 1, null, 340)[0];
        if (!tgt || tgt.dead) return;
        const a = Math.atan2(tgt.y - P.y, tgt.x - P.x);
        const to = { x: tgt.x - Math.cos(a) * (tgt.r + 14), y: tgt.y - Math.sin(a) * (tgt.r + 14) };
        P.dash = { fx: P.x, fy: P.y, tx: to.x, ty: to.y, t: 0, d: 0.1 };
        after(0.1, () => {
          const last = k === 2;
          damage(tgt, last ? 12 : 8, { col: "#ffd27a", big: last });
          fx(["sword_slash_a", "sword_slash_b", "sword_slash_c"][k], tgt.x, tgt.y, 0.4, { rotation: a, flipX: k === 1 });
          if (last) knock(tgt, P, 90);
          hit.push(tgt);
          if (k < 2) after(0.12, () => step(k + 1));
        });
      };
      step(0);
    },
    fixate(o) {
      let c = o;
      if (!alive().some(e => dist(o, e) < 240)) c = nearest(o, 1)[0] || o;   // 身邊沒怪時,試玩改用最近那隻當中心
      const L = alive().filter(e => dist(c, e) < 240);
      L.forEach(e => {
        if (!e.dot || e.dot.end < t) e.dot = { dps: 6, end: t + 4, acc: 0 };
        e.frozen = t + 2; e.seal = { rec: 0, end: t + 2 };
        fx("freeze_encase", e.x, e.y, 0.32);
        after(2, () => {
          if (e.dead || !e.seal) return;
          const n = Math.max(1, Math.round(e.seal.rec * 0.5));
          damage(e, n, { col: "#ff9ad8", big: true, noScale: true }); fx("shield_break", e.x, e.y, 0.4);
          e.seal = null;
        });
      });
    },
  };

  CAST.death = (o) => {
    const tgt = nearest(o, 1, null, 520)[0];
    const a = tgt ? Math.atan2(tgt.y - o.y, tgt.x - o.x) : 0;
    const R = 210, half = 1.1, sc = scaleNow;
    let ox = o.x, oy = o.y, wait = 0;
    if (o === P && tgt && dist(P, tgt) > R * 0.7) {          // 試玩場比較大:先往前衝到鐮刀搆得到的地方
      ox = tgt.x - Math.cos(a) * R * 0.55; oy = tgt.y - Math.sin(a) * R * 0.55;
      P.dash = { fx: P.x, fy: P.y, tx: ox, ty: oy, t: 0, d: 0.12 }; wait = 0.12;
    }
    const sweep = (n, ghost) => {
      fans.push({ x: ox, y: oy, a, R, half, life: 0.3, ghost });
      alive().forEach(e => {
        const d = Math.hypot(e.x - ox, e.y - oy), da = Math.abs(((Math.atan2(e.y - oy, e.x - ox) - a + Math.PI * 3) % TAU) - Math.PI);
        if (d > R + e.r || da > half) return;
        const cut = () => { if (!e.dead && e.hp < e.max * 0.15) { damage(e, e.hp + 99, { col: "#ff6aff", big: true, noScale: true }); pop(e.x, e.y - 50, "斬殺", "#ff6aff", true); } };
        cut(); if (e.dead) return;
        damage(e, n, { col: ghost ? "#a890ff" : "#e0c8ff", big: !ghost });
        fx("shadow_claw", e.x, e.y, ghost ? 0.3 : 0.38, { rotation: a });
        cut();
      });
    };
    after(wait, () => { const k = scaleNow; scaleNow = sc; try { sweep(30, false); } finally { scaleNow = k; } });
    after(wait + 0.5, () => { const k = scaleNow; scaleNow = sc; try { sweep(15, true); } finally { scaleNow = k; } });
  };
  CAST.gravity = (o) => {
    const tgt = nearest(o, 1, null, 520)[0];
    let c = { x: o.x + 200, y: o.y };
    if (tgt) { const g3 = [tgt, ...nearest(tgt, 2, [tgt], 300)]; c = { x: g3.reduce((s, e) => s + e.x, 0) / g3.length, y: g3.reduce((s, e) => s + e.y, 0) / g3.length }; }
    wells.push({ x: c.x, y: c.y, r: 190, end: t + 4, acc: 0, caught: new Set() });
    fx("summon_flash", c.x, c.y, 0.4);
  };

  CAST.saturn = (o) => {
    const tgt = nearest(o, 1, null, 900)[0];
    if (o === P && tgt && dist(P, tgt) > 120) { P.tx = tgt.x - 40; P.ty = tgt.y; }   // 試玩場比較大:自動走進怪群
    rings.push({ c: o, t0: t, end: t + 4, hit: new Map() });
    fx("summon_flash", o.x, o.y, 0.35);
  };

  function cast(id, from) {
    from = from || P;
    CAST[id](from);
    if (id !== "gemini" && twin && twin.end > t && twin.left > 0) {
      twin.left--;
      const tw = { x: twin.x, y: twin.y };
      after(0.6, () => { scaleNow = 0.35; try { CAST[id](tw); } finally { scaleNow = 1; } fx("summon_flash", tw.x, tw.y, 0.25); });
    }
  }

  /* ---- 介面 ---- */
  const list = $m("#mechlist"), info = $m("#mechinfo");
  let cur = SK[0];
  function show(s) {
    cur = s;
    for (const b of list.children) b.setAttribute("aria-pressed", String(b.dataset.id === s.id));
    info.textContent = "";
    const add = (lab, txt) => { const p = document.createElement("p"); const b = document.createElement("b"); b.textContent = lab; p.append(b, txt); info.append(p); };
    add("流派：", s.school);
    add("現在：", s.now);
    add("提案：", s.next);
    add("數值：", s.bal);
  }
  SK.forEach(s => {
    const b = document.createElement("button");
    b.textContent = s.name; b.dataset.id = s.id;
    b.onclick = () => { show(s); cast(s.id); };
    list.append(b);
  });
  show(SK[0]);
  $m("#mechcast").onclick = () => cast(cur.id);
  $m("#mechauto").onclick = e => { autoOn = !autoOn; e.currentTarget.setAttribute("aria-pressed", String(autoOn)); };
  $m("#mechreset").onclick = () => { foes = []; for (let i = 0; i < 6; i++) foes.push(place(spawnFoe())); links = []; shots = []; later = []; fans = []; wells = []; rings = []; twin = null; };
  const toArena = ev => { const r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height }; };
  cv.addEventListener("pointerdown", ev => { const p = toArena(ev); P.tx = p.x; P.ty = p.y; });
  document.addEventListener("keydown", ev => {
    if (ev.target.closest && ev.target.closest("input,textarea,select")) return;
    if (ev.key === " " && box.getBoundingClientRect().top < innerHeight && box.getBoundingClientRect().bottom > 0) { ev.preventDefault(); cast(cur.id); }
  });

  /* ---- 迴圈 ---- */
  let last = performance.now();
  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    later.filter(l => l.at <= t).forEach(l => { later.splice(later.indexOf(l), 1); l.fn(); });
    // 玩家
    if (P.dash) {
      const d = P.dash; d.t += dt; const k = Math.min(1, d.t / d.d);
      P.trail.push({ x: P.x, y: P.y, a: 0.6 });
      P.x = d.fx + (d.tx - d.fx) * k; P.y = d.fy + (d.ty - d.fy) * k;
      if (k >= 1) { P.dash = null; P.tx = P.x; P.ty = P.y; }
    } else {
      const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy);
      if (d > 2) { const s = Math.min(d, 260 * dt); P.x += dx / d * s; P.y += dy / d * s; }
    }
    P.trail.forEach(q => q.a -= dt * 2.5); P.trail = P.trail.filter(q => q.a > 0);
    // 普攻
    autoT -= dt;
    if (autoOn && autoT <= 0) {
      autoT = 0.55;
      const pri = alive().find(f => f.mark) || alive().find(f => f.seal) || alive().find(f => f.tether > t);
      const e = pri || nearest(P, 1, null, 560)[0];
      if (e) shots.push({ x: P.x, y: P.y, tgt: e, hits: 0, max: 1, seen: [], col: "#ffffff", sp: 800, small: true, trail: [],
        onHit(s, f) { damage(f, 10, { col: "#ffffff" }); fx("hit_spark", f.x, f.y, 0.25); return null; } });
    }
    // 怪
    alive().forEach(e => {
      if (e.kb) { e.x += e.kb.vx * dt; e.y += e.kb.vy * dt; e.kb.t -= dt; if (e.kb.t <= 0) e.kb = null; }
      else if (e.frozen < t) {
        e.x += (e.vx + (e.hx - e.x) * 0.4) * dt; e.y += (e.vy + (e.hy - e.y) * 0.4) * dt;   // 在自己的位置附近晃
        if (Math.random() < dt * 0.5) { e.vx = rand(-25, 25); e.vy = rand(-25, 25); }
      }
      e.x = Math.max(40, Math.min(W - 30, e.x)); e.y = Math.max(40, Math.min(H - 30, e.y));
      e.hit = Math.max(0, e.hit - dt);
      if (e.dot && e.dot.end > t) { e.dot.acc += dt; if (e.dot.acc >= 0.5) { e.dot.acc -= 0.5; damage(e, e.dot.dps / 2, { col: "#c070ff", dot: true, noScale: true }); } }
    });
    // 子彈
    shots.forEach(s => {
      if (s.beam) { s.life -= dt; return; }
      if (!s.tgt || s.tgt.dead) { s.done = 1; return; }
      const dx = s.tgt.x - s.x, dy = s.tgt.y - s.y, d = Math.hypot(dx, dy), st = s.sp * dt;
      s.trail.push({ x: s.x, y: s.y }); if (s.trail.length > 10) s.trail.shift();
      if (d <= st + s.tgt.r * 0.5) { s.x = s.tgt.x; s.y = s.tgt.y; s.hits++; const n = s.onHit(s, s.tgt); if (n) s.tgt = n; else s.done = 1; }
      else { s.x += dx / d * st; s.y += dy / d * st; }
    });
    shots = shots.filter(s => !s.done && !(s.beam && s.life <= 0));
    links = links.filter(L => L.end > t); links.forEach(L => L.flash = Math.max(0, L.flash - dt));
    fans.forEach(f => f.life -= dt); fans = fans.filter(f => f.life > 0);
    wells.forEach(w => {
      w.acc += dt;
      const tick = w.acc >= 0.5; if (tick) w.acc -= 0.5;
      alive().forEach(e => {
        const d = Math.hypot(e.x - w.x, e.y - w.y);
        if (d > w.r) return;
        w.caught.add(e);
        if (!e.kb) { e.x += (w.x - e.x) * dt * 1.6; e.y += (w.y - e.y) * dt * 1.6; }
        if (tick) damage(e, 8, { col: "#9be060", dot: true, noScale: true });
      });
      if (w.end <= t && !w.done) {
        w.done = 1;
        const n = [...w.caught].filter(e => !e.dead).length, bonus = Math.min(24, 6 * n);
        fx("explosion_toxic", w.x, w.y, 0.6);
        pop(w.x, w.y - 70, "吸住 " + n + " 隻 → 每隻 +" + bonus, "#c8ff8a", true);
        alive().filter(e => Math.hypot(e.x - w.x, e.y - w.y) <= w.r).forEach(e => damage(e, bonus, { col: "#c8ff8a", big: true, noScale: true }));
      }
    });
    wells = wells.filter(w => !w.done);
    rings.forEach(R => {
      const k = Math.min(1, (t - R.t0) / 4), rad = 170 - 110 * k, cx = R.c.x, cy = R.c.y;
      R.rad = rad;
      for (let i = 0; i < 4; i++) {
        const a = i / 4 * TAU + (t - R.t0) * 2.6, rx = cx + Math.cos(a) * rad, ry = cy + Math.sin(a) * rad * 0.8;
        alive().forEach(e => {
          const key = e, last = R.hit.get(key) || { t: -9, n: 0 };
          if (Math.hypot(e.x - rx, e.y - ry) < e.r + 14 && t - last.t > 0.5) {
            last.t = t; last.n = Math.min(5, last.n + 1); R.hit.set(key, last); e.grav = last.n;
            damage(e, 8, { col: "#e8d8a8" }); fx("rock_burst", e.x, e.y, 0.25); knock(e, { x: rx, y: ry }, 30);
          }
        });
      }
      if (R.end <= t && !R.done) {
        R.done = 1;
        fx("explosion_big", cx, cy, 0.4);
        R.hit.forEach((v, e) => { if (!e.dead) { damage(e, 6 * v.n, { col: "#ffe8a8", big: true, noScale: true }); } e.grav = 0; });
      }
    });
    rings = rings.filter(R => !R.done);
    if (twin && twin.end < t) twin = null;
    pops.forEach(p => p.t += dt); pops = pops.filter(p => p.t < 0.9);
    if (lib) lib.update(dt);
    draw();
    requestAnimationFrame(step);
  }

  function glowDot(x, y, r, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = a == null ? 1 : a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1;
  }
  function draw() {
    g.fillStyle = "#17142a"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,255,255,.04)"; g.lineWidth = 1;
    for (let x = 0; x < W; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    // 鎖鏈
    g.globalCompositeOperation = "lighter";
    links.forEach(L => {
      const a = 0.55 + L.flash * 2;
      for (let i = 0; i < L.list.length; i++) for (let j = i + 1; j < L.list.length; j++) {
        const p = L.list[i], q = L.list[j]; if (p.dead || q.dead) continue;
        g.strokeStyle = "rgba(122,208,255," + Math.min(1, a) + ")"; g.lineWidth = 3 + L.flash * 10; g.setLineDash([10, 6]);
        g.lineDashOffset = -t * 60; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke();
      }
      g.setLineDash([]);
    });
    // 星環
    rings.forEach(R => {
      const cx = R.c.x, cy = R.c.y;
      g.strokeStyle = "rgba(216,192,144,.35)"; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, R.rad || 170, (R.rad || 170) * 0.8, 0, 0, TAU); g.stroke();
      for (let i = 0; i < 4; i++) {
        const a = i / 4 * TAU + (t - R.t0) * 2.6;
        glowDot(cx + Math.cos(a) * (R.rad || 170), cy + Math.sin(a) * (R.rad || 170) * 0.8, 18, "rgba(255,224,160,.9)", 1);
      }
    });
    // 毒井和鐮刀
    wells.forEach(w => {
      const k = Math.max(0, (w.end - t) / 4);
      glowDot(w.x, w.y, w.r, "rgba(155,224,96,.35)", 0.7);
      g.strokeStyle = "rgba(190,255,140,.8)"; g.lineWidth = 3;
      for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(w.x, w.y, w.r * (0.35 + 0.3 * i) * (0.6 + 0.4 * k), t * (3 - i) + i * 2, t * (3 - i) + i * 2 + 4); g.stroke(); }
    });
    fans.forEach(f => {
      g.globalAlpha = Math.min(1, f.life / 0.3); g.fillStyle = f.ghost ? "rgba(150,120,255,.35)" : "rgba(220,190,255,.45)";
      g.beginPath(); g.moveTo(f.x, f.y); g.arc(f.x, f.y, f.R, f.a - f.half, f.a + f.half); g.closePath(); g.fill();
      g.strokeStyle = f.ghost ? "#a890ff" : "#ffffff"; g.lineWidth = 4; g.beginPath(); g.arc(f.x, f.y, f.R, f.a - f.half, f.a + f.half); g.stroke();
      g.globalAlpha = 1;
    });
    // 分身
    if (twin) { glowDot(twin.x, twin.y, 40, "rgba(200,168,255,.7)", 0.8); g.fillStyle = "rgba(200,168,255,.55)"; g.beginPath(); g.arc(twin.x, twin.y, P.r, 0, TAU); g.fill();
      g.globalCompositeOperation = "source-over"; g.fillStyle = "#efe6ff"; g.font = "bold 13px sans-serif"; g.textAlign = "center";
      g.fillText("分身 剩 " + twin.left + " 次", twin.x, twin.y - 28); g.globalCompositeOperation = "lighter"; }
    // 子彈和水鞭
    shots.forEach(s => {
      if (s.beam) { g.strokeStyle = s.col; g.globalAlpha = Math.max(0, s.life / 0.22); g.lineWidth = 6; g.beginPath(); g.moveTo(s.a.x, s.a.y); g.lineTo(s.b.x, s.b.y); g.stroke();
        g.lineWidth = 2; g.strokeStyle = "#ffffff"; g.stroke(); g.globalAlpha = 1; return; }
      s.trail.forEach((q, i) => glowDot(q.x, q.y, (s.small ? 5 : 10) * (i + 1) / s.trail.length, s.col, 0.5 * (i + 1) / s.trail.length));
      glowDot(s.x, s.y, s.small ? 10 : 22, s.col, 1);
    });
    P.trail.forEach(q => glowDot(q.x, q.y, 22, "rgba(255,210,122,.8)", q.a));
    g.globalCompositeOperation = "source-over";
    // 怪
    alive().forEach(e => {
      if (e.mark) glowDot(e.x, e.y, 46, "rgba(255,224,138,.55)", 0.9);
      g.fillStyle = e.frozen > t ? "#8fd6ff" : e.hit > 0 ? "#ffffff" : "#8a6ab8";
      g.beginPath(); g.ellipse(e.x, e.y, e.r, e.r * 0.9, 0, 0, TAU); g.fill();
      g.fillStyle = "#2a1a40"; g.beginPath(); g.arc(e.x - 6, e.y - 3, 3, 0, TAU); g.arc(e.x + 6, e.y - 3, 3, 0, TAU); g.fill();
      if (e.frozen > t) { g.strokeStyle = "rgba(220,245,255,.9)"; g.lineWidth = 2; g.strokeRect(e.x - e.r - 4, e.y - e.r - 4, e.r * 2 + 8, e.r * 2 + 8); }
      g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(e.x - 22, e.y + e.r + 6, 44, 5);
      g.fillStyle = "#ff6a7a"; g.fillRect(e.x - 22, e.y + e.r + 6, 44 * Math.max(0, e.hp / e.max), 5);
      g.font = "12px sans-serif"; g.textAlign = "center";
      if (e.yin) { g.fillStyle = "#9ad0ff"; g.fillText("陰".repeat(e.yin), e.x, e.y + e.r + 22); }
      if (e.mark) { g.fillStyle = "#ffe08a"; g.font = "bold 13px sans-serif"; g.fillText("帳 " + e.mark.rec, e.x, e.y - e.r - 20); }
      if (e.seal) { g.fillStyle = "#ff9ad8"; g.font = "bold 13px sans-serif"; g.fillText("封存 " + e.seal.rec, e.x, e.y + e.r + 36); }
      if (e.dot && e.dot.end > t) { g.fillStyle = "#c070ff"; g.fillText("毒", e.x + e.r + 8, e.y - e.r); }
      if (e.grav) { g.fillStyle = "#e8d8a8"; g.font = "bold 13px sans-serif"; g.fillText("引力 " + e.grav, e.x, e.y - e.r - 34); }
    });
    // 玩家
    glowDot(P.x, P.y, 34, "rgba(255,240,200,.6)", 0.7);
    g.fillStyle = "#fff3d6"; g.beginPath(); g.arc(P.x, P.y, P.r, 0, TAU); g.fill();
    g.strokeStyle = "#ffb020"; g.lineWidth = 3; g.stroke();
    if (lib) lib.draw(g);
    // 數字
    pops.forEach(p => {
      const k = p.t / 0.9;
      g.globalAlpha = 1 - k * k; g.font = (p.big ? "bold 22px" : "bold 15px") + " sans-serif"; g.textAlign = "center";
      g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.7)"; g.strokeText(p.txt, p.x, p.y - k * 34);
      g.fillStyle = p.col; g.fillText(p.txt, p.x, p.y - k * 34); g.globalAlpha = 1;
    });
  }
  requestAnimationFrame(step);
})();
