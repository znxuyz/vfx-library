/* 特效滑桿選「高」才有的一層(1.1.0)
   中和高原本只差粒子多寡,在手機的鏡頭距離看不出來,所以選「高」再加一層大塊的,都跟著那一招自己的顏色和符號:
   - 出手:外圍多一圈轉動的法陣(單卡小、組合技中、大招大),餘燼往上飄;大招再升起一圈光柱、慢慢落下光點
   - 命中:敵人腳下一個小法陣、一道淡淡的光柱、往下掉的長火花
   全部是加亮的薄光、不加白光也不閃(大招本來就滿亮了);怪物的危險圈、預告線一亮就自動變暗讓開。
   只有玩家自己選了高才開;畫面上東西太多、或這台太慢降下來(X.rich)就不加。 */
arcVfx2Defer(function () {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, TAU = Math.PI * 2;
  const last = {}, pal = {};
  const busy = () => X.items.length > 110;
  /* 怪物的危險圈、預告線一亮,這一層就自動變暗讓開,看得清楚要往哪躲 */
  let warnT = -9, dim = 1;
  const quiet = () => warnT > X.now && warnT - X.now <= 3.1;
  const watch = () => {
    const G = ArcVfx.G; if (!G || G._richW) return; G._richW = true;
    ['ringMark', 'lineMark'].forEach(n => { const f0 = G[n]; if (typeof f0 !== 'function') return;
      G[n] = function () { const d = +arguments[arguments.length === 5 ? 4 : 6] || 1; warnT = Math.max(quiet() ? warnT : 0, X.now + Math.min(3, d)); return f0.apply(this, arguments); }; });
  };
  const soft = (I) => (k, t, mesh, m) => { dim += ((quiet() ? 0.22 : 1) - dim) * 0.2; m.uniforms.uI.value = I * dim; };
  const cast = (key, ctx) => {
    const def = ctx && ctx.def; if (!def) return;
    const P = pal[key] = Object.assign({ big: def.ult ? 2 : def.cards || def.need ? 1 : 0 }, X.palOf(def)), h = X.hero(), g = P.big;
    P.ru = String(def.glyph || '✦').replace(/[\uFE0E\uFE0F]/g, '') + '✦'; while (P.ru.length < 12) P.ru += P.ru;
    const R = [2.3, 3.1, 4.4][g], life = [1.1, 1.5, 2.3][g];
    X.circle(h.x, h.z, R, { c: P.c, e: P.c, I: 0.8, n: [8, 9, 12][g], k: [3, 4, 5][g], runes: P.ru, spin: 0.5, life, open: 0.3, close: 0.5, rings: 1, tick: 1, y: 0.04, ro: 4, upd: soft(0.8) });
    X.ringRise(h.x, h.z, R * 0.9, { n: [22, 34, 50][g], c: P.e, c1: P.c, I: 1.6, size: 0.17, shape: 'ember', up: 1.9, life: 1.3, spreadT: 0.4, turb: 0.5 });
    if (g < 2) return;
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; X.later(0.12 + i * 0.05, () => quiet() || X.pillar(h.x + Math.sin(a) * R, h.z + Math.cos(a) * R, 0.34, 2.6, { c: P.c, e: P.c, I: 0.32, life: 1.2, grow: 0.3, rim: 0.5, core: 0.1, upd: soft(0.32) })); }
    X.put(new THREE.Group(), 1.8, (k) => {
      for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 6;
        X.p({ x: h.x + Math.sin(a) * r, y: 2.4 + Math.random() * 1.6, z: h.z - 1.5 + Math.cos(a) * r, vx: (Math.random() - 0.5) * 0.6, vy: -1.3 - Math.random(), vz: (Math.random() - 0.5) * 0.6,
          life: 1.5, c: P.e, c1: P.c, I: 1.5 * (1 - 0.5 * k), size: 0.18, shape: 'ember', fadeIn: 0.2, turb: 0.5 }); }
    });
  };
  const hit = (key, e) => {
    const P = pal[key]; if (!P || !e) return;
    if (last[key] != null && X.now >= last[key] && X.now - last[key] < 0.12) return; last[key] = X.now;
    const g = P.big, k = [1, 1.2, 1.35][g];
    X.circle(e.x, e.z, 1.05 * k, { c: P.c, e: P.c, I: 0.85, n: 6, k: 2, runes: P.ru, spin: -0.9, life: 1.1, open: 0.12, close: 0.45, rings: 1, y: 0.045, ro: 4, upd: soft(0.85) });
    if (!quiet()) X.pillar(e.x, e.z, 0.3 * k, 2.8, { c: P.c, e: P.c, I: 0.4, life: 0.6, grow: 0.1, rim: 0.5, core: 0.1 });
    X.burst(e.x, X.eh(e), e.z, { n: 12 * k, speed: 6.5, el: 0.8, elS: 0.9, c: P.e, c1: P.c, I: 1.8, size: 0.13, shape: 'spark', stretch: 1.8, grav: -10, drag: 0.6, life: 0.85 });
  };
  X.richQuiet = quiet;
  const run0 = D.run;
  D.run = function (key, ev, args) {
    watch();
    const r = run0.apply(this, arguments);
    try { if ((ev === 'cast' || ev === 'hit') && X.rich() && !busy()) { if (ev === 'cast') cast(key, args[1]); else hit(key, args[0]); } }
    catch (er) { if (!D._richErr) { D._richErr = true; console.warn('rich', er); } }
    return r;
  };
});
