/* 畫質壓力測試:在自己的平板或電腦上,同時放很多特效,看低 / 中 / 高三種畫質各跑多順。
   需要 vfx-sprite.js(window.VFX)。頁面上要有 #stress 區塊(見 index.html)。 */
(() => {
  const $s = q => document.querySelector(q);
  const box = $s("#stress");
  if (!box || !window.VFX) return;
  const cv = $s("#stresscv"), g = cv.getContext("2d"), W = cv.width, H = cv.height;
  const info = $s("#stressinfo");
  const POOL = ["fire_burst", "hit_spark", "hit_slash_x", "explosion_big", "lightning_burst", "ice_shatter", "holy_burst",
    "water_splash", "wind_slash", "rock_burst", "dark_burst", "frost_nova", "heal_bloom", "crit_flash", "mana_burst",
    "heavy_smash", "explosion_electric", "explosion_frost", "holy_nova", "thorn_burst", "smoke_bomb", "coin_pop"];
  let lib = null, tier = "mid", want = 20, running = false, last = 0, times = [], spawning = 0, ready = false;

  VFX.load("library/manifest.json", { tier }).then(l => {
    const have = new Set(l.manifest.effects.map(e => e.id));
    for (let i = POOL.length - 1; i >= 0; i--) if (!have.has(POOL[i])) POOL.splice(i, 1);
    lib = l; ready = true; show();
  }).catch(() => { info.textContent = "特效清單載入失敗,重新整理頁面再試一次。"; });

  function setTier(t) {
    tier = t;
    for (const b of $s("#stresstier").children) b.setAttribute("aria-pressed", String(b.dataset.t === t));
    if (lib) lib.setTier(t);
    times = [];
    show();
  }
  for (const b of $s("#stresstier").children) b.onclick = () => setTier(b.dataset.t);
  for (const b of $s("#stressn").children) b.onclick = () => {
    want = +b.dataset.n;
    for (const y of $s("#stressn").children) y.setAttribute("aria-pressed", String(y === b));
    times = [];
  };
  $s("#stressgo").onclick = e => {
    running = !running;
    e.currentTarget.textContent = running ? "停止" : "開始";
    e.currentTarget.setAttribute("aria-pressed", String(running));
    times = []; last = performance.now();
    if (running) requestAnimationFrame(step);
  };

  function spawnOne() {
    if (!lib || spawning > 6) return;
    spawning++;
    const id = POOL[(Math.random() * POOL.length) | 0];
    lib.spawn(id, { x: 60 + Math.random() * (W - 120), y: 60 + Math.random() * (H - 120), scale: 0.35 + Math.random() * 0.3 })
      .catch(() => {}).then(() => { spawning--; });
  }

  function show(fps, p95) {
    const T = VFX.TIERS[tier];
    const name = { high: "高", mid: "中", low: "低" }[tier];
    const n = lib ? lib.live.length : 0;
    info.textContent = !ready ? "載入中…" :
      name + "畫質(" + (T.quality === "full" ? "全解析度" : "半解析度") + ",最多同時 " + T.maxLive + " 個)" +
      " · 畫面上 " + n + " 個" + (fps ? " · 每秒 " + fps.toFixed(0) + " 格 · 最慢的 5% 每格 " + p95.toFixed(0) + " 毫秒" +
      (fps >= 50 ? " · 很順" : fps >= 30 ? " · 還可以" : " · 會卡,換低一級") : "");
  }

  let shown = 0;
  function step(now) {
    if (!running) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    times.push(dt * 1000); if (times.length > 120) times.shift();
    if (lib) {
      const n = lib.live.length;
      for (let i = n; i < want; i++) spawnOne();
      lib.update(dt);
    }
    g.fillStyle = "#17142a"; g.fillRect(0, 0, W, H);
    if (lib) lib.draw(g);
    if (now - shown > 500 && times.length > 20) {
      shown = now;
      const avg = times.reduce((a, b) => a + b, 0) / times.length;
      const s = times.slice().sort((a, b) => a - b);
      show(1000 / avg, s[Math.floor(s.length * 0.95)]);
    }
    requestAnimationFrame(step);
  }
})();
