/* ============================================
   秘儀地城 · 特效引擎 ArcVfx
   ────────────────────────────────────────────
   技能特效全部是程式即時算的,沒有用圖:
     · 粒子(火花、餘燼、冰晶、煙、金幣、葉子、愛心…)── 一張程式畫的
       4×4 小圖集 + 一個 GPU 點精靈系統,一次最多幾千顆
     · 地上的法陣 ── 每個流派一張(盧恩字、羅馬數字、八卦、黃道、
       干支、煉金符號),會「一筆一筆畫出來」再轉動
     · 斬擊的弧光、光柱、閃電、衝擊波、護盾泡泡
     · 真的光源:大招與爆炸會把地板照亮(4 盞共用的點光源輪流用)

   用法:技能效果裡叫 ArcVfx.xxx(…);引擎的 puff / shock / zone /
   bolt / spikeFx / arcFx / 子彈 / 受傷 / 死亡也都改走這裡,
   所以六個流派全部一起變好看,專屬的再各自加。
   太慢的電腦會自動減半粒子、關掉光源(見 update 的 perf)。
   特效只是畫面,不影響傷害與判定。
============================================ */

const ARC_VFX_CELL = {
  glow: 0, flare: 1, spark: 2, smoke: 3, shard: 4, flame: 5, ring: 6, coin: 7,
  leaf: 8, heart: 9, snow: 10, dot: 11, wisp: 12, petal: 13, star: 14, twinkle: 15,
  /* 流派專屬的形狀 */
  card: 16, ink: 17, splash: 18, yang: 19, yin: 20, talisman: 21, cloud: 22, bubble: 23,
  gear: 24, drop: 25, moon: 26, rose: 27, planet: 28, swirl: 29, feather: 30, hex: 31
};

/* 每種元素的長相:主色、最亮的芯、拖尾用哪種粒子 */
const ARC_VFX_ELEM = {
  fire:    { c: 0xff6a20, hot: 0xffe6a0, trail: 'flame', bit: 'spark', smoke: 0x3a2418, light: 0xff7a30 },
  ice:     { c: 0x7fd4ff, hot: 0xf4fdff, trail: 'snow',  bit: 'shard', light: 0x80d4ff },
  thunder: { c: 0x8fb4ff, hot: 0xffffff, trail: 'twinkle', bit: 'spark', light: 0x9ab8ff },
  holy:    { c: 0xffe080, hot: 0xffffff, trail: 'flare', bit: 'star', light: 0xfff0b0 },
  dark:    { c: 0x9a5cff, hot: 0xead8ff, trail: 'wisp',  bit: 'dot', smoke: 0x1a0c2a, light: 0xa060ff },
  wind:    { c: 0x9ff0c0, hot: 0xf0fff6, trail: 'wisp',  bit: 'leaf', light: 0xa0f0c0 },
  gold:    { c: 0xffc23a, hot: 0xfff6c8, trail: 'twinkle', bit: 'coin', light: 0xffc850 },
  phys:    { c: 0xffdcae, hot: 0xffffff, trail: 'spark', bit: 'spark', smoke: 0x5a4a3a, light: 0xffe0b0 },
  water:   { c: 0x4aa8ff, hot: 0xe0f4ff, trail: 'drop',  bit: 'drop', light: 0x60b0ff },
  poison:  { c: 0x8ad040, hot: 0xeaffc0, trail: 'bubble', bit: 'bubble', smoke: 0x22380e, light: 0x9ae050 },
  none:    { c: 0xc8b8ff, hot: 0xffffff, trail: 'twinkle', bit: 'star', light: 0xd0c0ff },
  true:    { c: 0xffffff, hot: 0xffffff, trail: 'twinkle', bit: 'star', light: 0xffffff }
};

const ArcVfx = {
  THEMES: {},         // 流派風格:{ cast(G, ctx, color), hit(x, y, z, info), trail(b), zone(z) }(各派的檔案自己登記)
  MAX: 3000,          // 粒子上限(依畫質檔)
  POOL: 3000,         // 粒子陣列大小(固定 = 最高檔的上限)
  SIZE: 1.9,          // 粒子整體放大(鏡頭在高處,太小看不到)
  q: 1,               // 品質:1 正常,0.5 省電
  GLAM: 2,          // 華麗度(3.19 起):1 = 舊版,越大光越亮、粒子越多、留越久(04n、04q 讀這個)
  tier: 'high',       // 畫質檔:'high' 高、'mid' 中、'low' 低(setTier 換;太慢時會自己往下降一檔)
  TIERS: {            // 每一檔的設定:GLAM 華麗度、q 粒子留下的比例、MAX 粒子上限、gpu 後製光暈層(04q)、light 動態燈
    high: { GLAM: 2,   q: 1,    MAX: 3000, gpu: true,  light: true,  items: 240 },
    mid:  { GLAM: 1.4, q: 1,    MAX: 2000, gpu: true,  light: false, items: 160 },
    low:  { GLAM: 1,   q: 0.5,  MAX: 1200, gpu: false, light: false, items: 100 }
  },
  /* 換畫質檔(之後設定頁的「畫質 低 / 中 / 高」就呼叫這個);auto = 由效能自動降檔時傳 true */
  setTier(t, auto) {
    const T = this.TIERS[t] || this.TIERS.high;
    this.tier = this.TIERS[t] ? t : 'high';
    this.GLAM = T.GLAM; this.q = T.q; this.MAX = Math.min(T.MAX, this.POOL); this.gpuOn = T.gpu; this.lightOn = T.light; this.itemCap = T.items;
    if (!T.light && this.lights) this.lights.forEach(L => { L.t = 0; L.l.intensity = 0; });
    if (!auto) this._autoDrops = 0;
  },
  /* 玩家自己選的特效等級(地下城「特效」滑桿,ClassroomSystem-plus 的 js/arcade/08e-levels.js);null = 沒選過,照裝置決定。
     只管特效,跟場地外觀的 arc-gfx 分開記 */
  picked: null,
  /* 量過很慢的電腦(G.low)特效本來就用省的那一套;玩家自己選過等級就照玩家選的 */
  lowPC(G) { G = G || this.G; return !!(G && G.low && !this.picked); },
  onPick: [],         // 換等級時要跟著做事的(04q、04s、04u 登記:重新試、換圖、加粒子)
  /* 玩家拉滑桿:馬上換(下一招就是新的樣子)。之前因為太慢被關掉、降下來的都重新試一次;還是太慢會再自動降 */
  pickTier(t) {
    if (!this.TIERS[t]) return;
    this.picked = t;
    if (!this.P) return;          // 還沒開局:init 會照 picked 設
    this.setTier(t);
    this._perf = { t: 0, n: 0, slow: 0 };
    this.onPick.forEach(fn => { try { fn(t); } catch (e) { console.warn('vfx pick', e); } });
  },
  gpuOn: true,
  lightOn: true,

  /* ═════════ 程式畫的圖 ═════════ */
  canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; },

  atlas() {
    if (this._atlas) return this._atlas;
    const S = 256, c = this.canvas(S * 8, S * 4), g = c.getContext('2d');
    const cell = (i, fn) => {
      g.save();
      g.translate((i % 8) * S + S / 2, Math.floor(i / 8) * S + S / 2);
      g.beginPath(); g.rect(-S / 2, -S / 2, S, S); g.clip();
      fn(g, S / 2);
      g.restore();
    };
    const radial = (g, r, stops) => {
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
      stops.forEach(([k, a]) => gr.addColorStop(k, `rgba(255,255,255,${a})`));
      g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2);
    };
    const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
    const C = ARC_VFX_CELL;
    cell(C.glow, (g, R) => radial(g, R, [[0, 1], [0.2, 0.75], [0.5, 0.22], [1, 0]]));
    cell(C.flare, (g, R) => {
      radial(g, R * 0.5, [[0, 1], [0.3, 0.5], [1, 0]]);
      g.globalCompositeOperation = 'lighter';
      [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4].forEach((a, i) => {
        g.save(); g.rotate(a);
        const L = i < 2 ? R * 0.98 : R * 0.5, W = i < 2 ? R * 0.07 : R * 0.04;
        const gr = g.createLinearGradient(-L, 0, L, 0);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -W, L, 0); g.quadraticCurveTo(0, W, -L, 0); g.fill();
        g.restore();
      });
    });
    cell(C.spark, (g, R) => {
      /* 水平的一道光痕(方向由 shader 依速度轉) */
      const gr = g.createLinearGradient(-R, 0, R, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.65, 'rgba(255,255,255,.7)');
      gr.addColorStop(0.92, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(0, 0, R * 0.98, R * 0.075, 0, 0, Math.PI * 2); g.fill();
      g.globalCompositeOperation = 'lighter';
      g.translate(R * 0.8, 0); radial(g, R * 0.16, [[0, 1], [1, 0]]);
    });
    cell(C.smoke, (g, R) => {
      for (let i = 0; i < 26; i++) {
        const a = rnd() * Math.PI * 2, d = rnd() * R * 0.42, r = R * (0.22 + rnd() * 0.3);
        g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d);
        radial(g, r, [[0, 0.22], [0.6, 0.1], [1, 0]]);
        g.restore();
      }
    });
    cell(C.shard, (g, R) => {
      const p = [[0, -R * 0.95], [R * 0.32, -R * 0.1], [0, R * 0.95], [-R * 0.32, -R * 0.1]];
      g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath();
      const gr = g.createLinearGradient(-R * 0.3, 0, R * 0.3, 0);
      gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,.35)');
      g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 4; g.stroke();
      g.beginPath(); g.moveTo(0, -R * 0.95); g.lineTo(0, R * 0.95); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.stroke();
    });
    cell(C.flame, (g, R) => {
      g.save(); g.translate(0, R * 0.25);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.6);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(0, -R * 1.05);
      g.bezierCurveTo(R * 0.5, -R * 0.4, R * 0.6, R * 0.25, 0, R * 0.55);
      g.bezierCurveTo(-R * 0.6, R * 0.25, -R * 0.5, -R * 0.4, 0, -R * 1.05);
      g.fill(); g.restore();
    });
    cell(C.ring, (g, R) => {
      const gr = g.createRadialGradient(0, 0, R * 0.6, 0, 0, R * 0.98);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, 'rgba(255,255,255,.5)');
      gr.addColorStop(0.88, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(-R, -R, R * 2, R * 2);
    });
    cell(C.coin, (g, R) => {
      g.beginPath(); g.ellipse(0, 0, R * 0.62, R * 0.7, 0, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,255,255,1)'; g.fill();
      g.lineWidth = R * 0.08; g.strokeStyle = 'rgba(150,150,150,1)';
      g.beginPath(); g.ellipse(0, 0, R * 0.46, R * 0.54, 0, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(170,170,170,1)'; g.font = `bold ${R * 0.7}px serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ᚠ', 0, R * 0.04);
    });
    cell(C.leaf, (g, R) => {
      g.rotate(-0.5);
      g.beginPath(); g.moveTo(0, -R * 0.9); g.quadraticCurveTo(R * 0.55, 0, 0, R * 0.9); g.quadraticCurveTo(-R * 0.55, 0, 0, -R * 0.9);
      g.fillStyle = 'rgba(255,255,255,.95)'; g.fill();
      g.strokeStyle = 'rgba(160,160,160,1)'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -R * 0.8); g.lineTo(0, R * 0.85); g.stroke();
    });
    cell(C.heart, (g, R) => {
      radial(g, R, [[0, 0.5], [0.6, 0.15], [1, 0]]);
      g.fillStyle = 'rgba(255,255,255,1)';
      g.beginPath(); g.moveTo(0, R * 0.55);
      g.bezierCurveTo(-R * 0.95, -R * 0.05, -R * 0.45, -R * 0.75, 0, -R * 0.3);
      g.bezierCurveTo(R * 0.45, -R * 0.75, R * 0.95, -R * 0.05, 0, R * 0.55); g.fill();
    });
    cell(C.snow, (g, R) => {
      radial(g, R * 0.5, [[0, 0.8], [1, 0]]);
      g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = R * 0.07; g.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        g.save(); g.rotate(i * Math.PI / 3);
        g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R * 0.85);
        g.moveTo(0, -R * 0.5); g.lineTo(R * 0.2, -R * 0.7); g.moveTo(0, -R * 0.5); g.lineTo(-R * 0.2, -R * 0.7);
        g.stroke(); g.restore();
      }
    });
    cell(C.dot, (g, R) => radial(g, R * 0.6, [[0, 1], [0.35, 1], [0.6, 0.4], [1, 0]]));
    cell(C.wisp, (g, R) => {
      g.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        g.strokeStyle = `rgba(255,255,255,${0.9 - k * 0.25})`; g.lineWidth = R * (0.09 - k * 0.02);
        g.beginPath(); g.arc(0, R * 0.2, R * (0.55 + k * 0.12), Math.PI * 1.05, Math.PI * 1.75); g.stroke();
      }
    });
    cell(C.petal, (g, R) => {
      g.beginPath(); g.ellipse(0, 0, R * 0.35, R * 0.75, 0.4, 0, Math.PI * 2);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.75);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,.55)');
      g.fillStyle = gr; g.fill();
    });
    cell(C.star, (g, R) => {
      radial(g, R, [[0, 0.6], [0.4, 0.15], [1, 0]]);
      g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? R * 0.22 : R * 0.6;
        g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.closePath(); g.fill();
    });
    cell(C.twinkle, (g, R) => {
      radial(g, R * 0.35, [[0, 1], [1, 0]]);
      g.globalCompositeOperation = 'lighter';
      [0, Math.PI / 2].forEach(a => {
        g.save(); g.rotate(a);
        const gr = g.createLinearGradient(-R, 0, R, 0);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(-R, -R * 0.03, R * 2, R * 0.06); g.restore();
      });
    });
    this.drawSchoolCells(cell, radial, rnd);
    const t = new THREE.CanvasTexture(c);
    t.flipY = false;
    t.generateMipmaps = true;
    this._atlas = t;
    return t;
  },

  /* 流派專屬的粒子形狀(圖集第 16~31 格) */
  drawSchoolCells(cell, radial, rnd) {
    const C = ARC_VFX_CELL, W = 'rgba(255,255,255,1)';
    const rr = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    cell(C.card, (g, R) => {
      rr(g, -R * 0.55, -R * 0.85, R * 1.1, R * 1.7, R * 0.1);
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fill(); g.strokeStyle = W; g.lineWidth = R * 0.07; g.stroke();
      rr(g, -R * 0.42, -R * 0.72, R * 0.84, R * 1.44, R * 0.06); g.lineWidth = R * 0.03; g.stroke();
      g.fillStyle = W; g.beginPath();
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? R * 0.1 : R * 0.3; g.lineTo(Math.sin(a) * r, -Math.cos(a) * r); }
      g.closePath(); g.fill();
    });
    cell(C.ink, (g, R) => {
      for (let i = 0; i < 18; i++) {
        const a = rnd() * 6.283, d = rnd() * R * 0.35, r = R * (0.25 + rnd() * 0.3);
        g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d); radial(g, r, [[0, 0.5], [0.7, 0.35], [1, 0]]); g.restore();
      }
    });
    cell(C.splash, (g, R) => {
      g.fillStyle = W;
      g.beginPath(); g.arc(0, 0, R * 0.3, 0, 6.283); g.fill();
      for (let i = 0; i < 14; i++) {
        const a = rnd() * 6.283, d = R * (0.35 + rnd() * 0.55), r = R * (0.03 + rnd() * 0.09);
        g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, 6.283); g.fill();
        g.lineWidth = r * 1.2; g.strokeStyle = W; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.25, Math.sin(a) * R * 0.25); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); g.stroke();
      }
    });
    cell(C.yang, (g, R) => { g.fillStyle = W; rr(g, -R * 0.9, -R * 0.13, R * 1.8, R * 0.26, R * 0.06); g.fill(); });
    cell(C.yin, (g, R) => { g.fillStyle = W; rr(g, -R * 0.9, -R * 0.13, R * 0.75, R * 0.26, R * 0.06); g.fill(); rr(g, R * 0.15, -R * 0.13, R * 0.75, R * 0.26, R * 0.06); g.fill(); });
    cell(C.talisman, (g, R) => {
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(-R * 0.3, -R * 0.9, R * 0.6, R * 1.8);
      g.strokeStyle = 'rgba(120,120,120,1)'; g.lineWidth = R * 0.05;
      g.strokeRect(-R * 0.24, -R * 0.82, R * 0.48, R * 1.64);
      g.lineWidth = R * 0.06; g.beginPath();
      g.moveTo(0, -R * 0.7); g.lineTo(0, R * 0.6);
      g.moveTo(-R * 0.15, -R * 0.45); g.lineTo(R * 0.15, -R * 0.45);
      g.moveTo(-R * 0.15, -R * 0.1); g.quadraticCurveTo(0, R * 0.05, R * 0.15, -R * 0.1);
      g.moveTo(-R * 0.15, R * 0.25); g.lineTo(R * 0.15, R * 0.35);
      g.stroke();
    });
    cell(C.cloud, (g, R) => {
      g.strokeStyle = W; g.lineWidth = R * 0.09; g.lineCap = 'round';
      [[-R * 0.35, 0, R * 0.28], [R * 0.2, -R * 0.12, R * 0.36], [R * 0.55, R * 0.12, R * 0.2]].forEach(([x, y, r]) => {
        g.beginPath(); g.arc(x, y, r, Math.PI * 0.9, Math.PI * 2.1); g.stroke();
        g.beginPath(); g.arc(x + r * 0.35, y, r * 0.45, Math.PI, Math.PI * 2.2); g.stroke();
      });
      g.beginPath(); g.moveTo(-R * 0.8, R * 0.25); g.lineTo(R * 0.8, R * 0.25); g.stroke();
    });
    cell(C.bubble, (g, R) => {
      const gr = g.createRadialGradient(0, 0, R * 0.4, 0, 0, R * 0.7);
      gr.addColorStop(0, 'rgba(255,255,255,.05)'); gr.addColorStop(0.85, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 0.7, 0, 6.283); g.fill();
      g.fillStyle = W; g.beginPath(); g.ellipse(-R * 0.25, -R * 0.28, R * 0.14, R * 0.08, -0.7, 0, 6.283); g.fill();
    });
    cell(C.gear, (g, R) => {
      g.fillStyle = W; g.beginPath();
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * 6.283, r = (i % 2 ? R * 0.62 : R * 0.8);
        g.lineTo(Math.cos(a - 0.08) * r, Math.sin(a - 0.08) * r); g.lineTo(Math.cos(a + 0.08) * r, Math.sin(a + 0.08) * r);
      }
      g.closePath(); g.fill();
      g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.arc(0, 0, R * 0.32, 0, 6.283); g.fill();
      g.globalCompositeOperation = 'source-over';
    });
    cell(C.drop, (g, R) => {
      const gr = g.createRadialGradient(-R * 0.1, R * 0.15, 0, 0, R * 0.2, R * 0.6);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,.5)');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(0, -R * 0.85); g.bezierCurveTo(R * 0.25, -R * 0.35, R * 0.55, R * 0.05, R * 0.5, R * 0.35);
      g.arc(0, R * 0.35, R * 0.5, 0, Math.PI); g.bezierCurveTo(-R * 0.55, R * 0.05, -R * 0.25, -R * 0.35, 0, -R * 0.85); g.fill();
    });
    cell(C.moon, (g, R) => {
      radial(g, R, [[0, 0.3], [0.7, 0.1], [1, 0]]);
      g.fillStyle = W; g.beginPath(); g.arc(0, 0, R * 0.6, 0, 6.283); g.fill();
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(R * 0.28, -R * 0.12, R * 0.52, 0, 6.283); g.fill();
      g.globalCompositeOperation = 'source-over';
    });
    cell(C.rose, (g, R) => {
      g.fillStyle = W;
      for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * 6.283 / 5); g.beginPath(); g.ellipse(0, -R * 0.38, R * 0.24, R * 0.4, 0, 0, 6.283); g.fill(); g.restore(); }
      g.fillStyle = 'rgba(170,170,170,1)'; g.beginPath(); g.arc(0, 0, R * 0.18, 0, 6.283); g.fill();
    });
    cell(C.planet, (g, R) => {
      const gr = g.createRadialGradient(-R * 0.15, -R * 0.15, 0, 0, 0, R * 0.45);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(190,190,190,1)');
      g.fillStyle = gr; g.beginPath(); g.arc(0, 0, R * 0.42, 0, 6.283); g.fill();
      g.strokeStyle = W; g.lineWidth = R * 0.06; g.beginPath(); g.ellipse(0, 0, R * 0.85, R * 0.22, -0.4, 0, 6.283); g.stroke();
    });
    cell(C.swirl, (g, R) => {
      g.strokeStyle = W; g.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        g.save(); g.rotate(k * 6.283 / 3); g.beginPath();
        for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * 4, r = R * 0.85 * t; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        g.lineWidth = R * 0.08; g.stroke(); g.restore();
      }
    });
    cell(C.feather, (g, R) => {
      g.rotate(0.6); g.fillStyle = 'rgba(255,255,255,.9)';
      g.beginPath(); g.moveTo(0, -R * 0.9); g.quadraticCurveTo(R * 0.35, -R * 0.2, R * 0.05, R * 0.7); g.quadraticCurveTo(-R * 0.3, -R * 0.1, 0, -R * 0.9); g.fill();
      g.strokeStyle = 'rgba(150,150,150,1)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -R * 0.85); g.lineTo(R * 0.04, R * 0.9); g.stroke();
    });
    cell(C.hex, (g, R) => {
      g.strokeStyle = W; g.lineWidth = R * 0.1; g.beginPath();
      for (let i = 0; i <= 6; i++) { const a = i / 6 * 6.283; g.lineTo(Math.cos(a) * R * 0.7, Math.sin(a) * R * 0.7); }
      g.stroke(); radial(g, R * 0.5, [[0, 0.5], [1, 0]]);
    });
  },

  /* 單張的小圖(給 Sprite 與地面用) */
  tex(name) {
    this._tex = this._tex || {};
    if (this._tex[name]) return this._tex[name];
    const S = 256, c = this.canvas(S), g = c.getContext('2d');
    g.translate(S / 2, S / 2);
    const R = S / 2;
    const stops = (r0, r1, list) => {
      const gr = g.createRadialGradient(0, 0, r0, 0, 0, r1);
      list.forEach(([k, a]) => gr.addColorStop(k, `rgba(255,255,255,${a})`));
      g.fillStyle = gr; g.fillRect(-R, -R, S, S);
    };
    if (name === 'glow') stops(0, R, [[0, 1], [0.15, 0.8], [0.45, 0.25], [1, 0]]);
    if (name === 'ring') stops(R * 0.55, R, [[0, 0], [0.7, 0.25], [0.86, 1], [0.93, 0.6], [1, 0]]);
    if (name === 'disc') stops(0, R, [[0, 0.9], [0.7, 0.5], [0.95, 0.15], [1, 0]]);
    if (name === 'flare') {
      stops(0, R * 0.45, [[0, 1], [0.3, 0.55], [1, 0]]);
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 8; i++) {
        g.save(); g.rotate(i * Math.PI / 4);
        const L = i % 2 ? R * 0.55 : R, W = i % 2 ? 3 : 6;
        const gr = g.createLinearGradient(0, 0, L, 0);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, -W); g.lineTo(L, 0); g.lineTo(0, W); g.fill(); g.restore();
      }
    }
    if (name === 'ink') {
      const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(5);
      for (let i = 0; i < 40; i++) {
        const a = rnd() * 6.283, d = rnd() * R * 0.5, r = R * (0.15 + rnd() * 0.3);
        const gr = g.createRadialGradient(Math.cos(a) * d, Math.sin(a) * d, 0, Math.cos(a) * d, Math.sin(a) * d, r);
        gr.addColorStop(0, 'rgba(255,255,255,.35)'); gr.addColorStop(0.8, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.fillRect(-R, -R, S, S);
      }
      for (let i = 0; i < 20; i++) {
        const a = rnd() * 6.283, d = R * (0.6 + rnd() * 0.35);
        g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 2 + rnd() * 6, 0, 6.283); g.fill();
      }
    }
    if (name === 'gear') {
      g.strokeStyle = 'rgba(255,255,255,1)'; g.fillStyle = 'rgba(255,255,255,1)';
      const gearAt = (x, y, r, n, w) => {
        g.save(); g.translate(x, y); g.lineWidth = w; g.beginPath();
        for (let i = 0; i < n; i++) {
          const a = i / n * 6.283, d = 6.283 / n / 4;
          g.lineTo(Math.cos(a - d) * r, Math.sin(a - d) * r); g.lineTo(Math.cos(a - d * 0.6) * r * 1.15, Math.sin(a - d * 0.6) * r * 1.15);
          g.lineTo(Math.cos(a + d * 0.6) * r * 1.15, Math.sin(a + d * 0.6) * r * 1.15); g.lineTo(Math.cos(a + d) * r, Math.sin(a + d) * r);
        }
        g.closePath(); g.stroke();
        g.beginPath(); g.arc(0, 0, r * 0.35, 0, 6.283); g.stroke();
        for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35); g.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85); g.stroke(); }
        g.restore();
      };
      gearAt(0, 0, R * 0.72, 18, 7);
      g.beginPath(); g.arc(0, 0, R * 0.97, 0, 6.283); g.lineWidth = 4; g.stroke();
    }
    if (name === 'crack') {
      /* 地面裂痕:從中心往外的折線 */
      const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11);
      g.strokeStyle = 'rgba(255,255,255,1)'; g.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        let a = i / 9 * Math.PI * 2 + rnd() * 0.4, x = 0, y = 0, w = 7;
        g.beginPath(); g.moveTo(0, 0);
        for (let k = 0; k < 6; k++) {
          a += (rnd() - 0.5) * 0.8; const d = R * (0.1 + rnd() * 0.12);
          x += Math.cos(a) * d; y += Math.sin(a) * d; g.lineWidth = w; g.lineTo(x, y); w *= 0.75;
        }
        g.stroke();
      }
      stops(0, R * 0.35, [[0, 0.8], [1, 0]]);
    }
    const t = new THREE.CanvasTexture(c);
    this._tex[name] = t;
    return t;
  },

  /* 每個流派自己的法陣(白線,用的時候再上色) */
  circleTex(school) {
    this._circ = this._circ || {};
    const key = school || 'rune';
    if (this._circ[key]) return this._circ[key];
    const S = 512, c = this.canvas(S), g = c.getContext('2d'), R = S / 2;
    g.translate(R, R);
    g.strokeStyle = '#fff'; g.fillStyle = '#fff';
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.shadowColor = '#fff'; g.shadowBlur = 10;
    const ring = (r, w) => { g.lineWidth = (w || 3) * 2; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke(); };
    const text = (list, r, size, font) => {
      g.font = `bold ${Math.round(size * 1.25)}px ${font || 'serif'}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      list.forEach((ch, i) => {
        const a = i / list.length * Math.PI * 2;
        g.save(); g.rotate(a); g.translate(0, -r); g.fillText(ch, 0, 0); g.restore();
      });
    };
    const poly = (n, r, step, rot) => {
      g.lineWidth = 5; g.beginPath();
      for (let i = 0; i <= n; i++) {
        const a = ((i * (step || 1)) % n) / n * Math.PI * 2 + (rot || 0) - Math.PI / 2;
        i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      g.stroke();
    };
    const ticks = (n, r0, r1, w) => {
      g.lineWidth = (w || 2) * 2;
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2;
        g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke();
      }
    };
    ring(R - 6, 5); ring(R - 18, 2);
    if (key === 'rune') {
      text('ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛋᛏᛒᛖᛗᛚᛜᛞᛟ'.split(''), R - 44, 34);
      ring(R - 70, 3); ring(R - 78, 1.5);
      poly(3, R - 80, 1, 0); poly(3, R - 80, 1, Math.PI);
      ring(R * 0.36, 3);
      /* 中間八向的分岔符(北境的方位印) */
      g.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        g.save(); g.rotate(i * Math.PI / 4);
        g.beginPath(); g.moveTo(0, -R * 0.1); g.lineTo(0, -R * 0.34);
        g.moveTo(-10, -R * 0.28); g.lineTo(0, -R * 0.34); g.lineTo(10, -R * 0.28);
        g.stroke(); g.restore();
      }
      ring(R * 0.1, 3);
    } else if (key === 'tarot') {
      text(['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'], R - 42, 22);
      ring(R - 64, 3);
      poly(8, R - 66, 3); ring(R * 0.42, 2);
      poly(4, R * 0.42, 1, Math.PI / 4); poly(4, R * 0.42, 1);
      ring(R * 0.2, 3);
      g.beginPath(); g.arc(0, 0, R * 0.14, -1.2, 1.2); g.arc(R * 0.06, 0, R * 0.12, 1.25, -1.25, true); g.fill();
    } else if (key === 'iching') {
      ring(R - 30, 2); ticks(64, R - 30, R - 18, 1.5);
      const tri = ['111', '011', '101', '001', '110', '010', '100', '000'];
      tri.forEach((t, i) => {
        g.save(); g.rotate(i * Math.PI / 4);
        for (let k = 0; k < 3; k++) {
          const y = -(R - 60 - k * 16), yang = t[k] === '1';
          g.lineWidth = 8;
          g.beginPath();
          if (yang) { g.moveTo(-34, y); g.lineTo(34, y); }
          else { g.moveTo(-34, y); g.lineTo(-7, y); g.moveTo(7, y); g.lineTo(34, y); }
          g.stroke();
        }
        g.restore();
      });
      ring(R * 0.52, 3); poly(8, R * 0.52);
      /* 太極(描邊 + 半邊實心) */
      const r = R * 0.3;
      ring(r, 4);
      g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); g.arc(0, r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true);
      g.arc(0, -r / 2, r / 2, Math.PI / 2, -Math.PI / 2); g.closePath(); g.globalAlpha = 0.6; g.fill(); g.globalAlpha = 1;
      g.beginPath(); g.arc(0, -r / 2, r * 0.12, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(0, r / 2, r * 0.12, 0, Math.PI * 2); g.fill();
    } else if (key === 'astro') {
      text('♈♉♊♋♌♍♎♏♐♑♒♓'.split('').map(s => s + '︎'), R - 44, 32, 'serif');
      ticks(12, R - 18, R - 70, 2); ring(R - 70, 3);
      ticks(72, R - 70, R - 80, 1);
      ring(R * 0.5, 1.5); ring(R * 0.34, 1.5);
      [[R * 0.5, 0.4], [R * 0.34, 2.3], [R * 0.5, 3.6], [R * 0.34, 5.1]].forEach(([r, a]) => {
        g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 9, 0, Math.PI * 2); g.fill();
      });
      poly(6, R * 0.5, 2); poly(6, R * 0.5, 2, Math.PI / 6);
      g.font = '54px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('☉︎', 0, 2);
    } else if (key === 'ganzhi') {
      text('甲乙丙丁戊己庚辛壬癸'.split(''), R - 44, 32, 'serif');
      ring(R - 68, 3);
      text('子丑寅卯辰巳午未申酉戌亥'.split(''), R - 96, 26, 'serif');
      ring(R - 120, 2);
      poly(5, R - 124, 2); ring(R * 0.28, 3);
      ticks(24, R * 0.28, R * 0.2, 2);
    } else if (key === 'alchemy') {
      text(['☉', '☽', '☿', '♀', '♂', '♃', '♄'].map(s => s + '︎'), R - 44, 32);
      ring(R - 70, 3);
      poly(3, R - 72); poly(4, (R - 72) * 0.5 * Math.SQRT2 * 0.98, 1, Math.PI / 4);
      ring((R - 72) * 0.5, 2.5);
      poly(3, (R - 72) * 0.5, 1, Math.PI);
      ring(R * 0.1, 3);
      g.lineWidth = 2; g.beginPath(); g.moveTo(0, -(R - 72)); g.lineTo(0, R * 0.35); g.stroke();
    } else {
      ring(R * 0.6, 3); poly(6, R * 0.6, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    this._circ[key] = t;
    return t;
  },

  /* ═════════ 開場 ═════════ */
  init(G) {
    const T = THREE;
    this.G = G;
    /* 玩家在「特效」滑桿選過就用那個;沒選過跟場地外觀用同一個選擇(ArcRoomDecor.tier:學生自己選的 arc-gfx,沒選就省電低、觸控中、電腦高) */
    if (this.picked) this.setTier(this.picked);
    else try { this.setTier(typeof ArcRoomDecor !== 'undefined' && ArcRoomDecor.tier ? ArcRoomDecor.tier(G) : (G && G.low ? 'low' : 'high')); } catch (e) { this.setTier('high'); }
    this.scene = G.scene;
    this.items = [];
    this.n = 0;
    this._frameHits = 0;
    const N = this.POOL;   // 粒子陣列一開始就開到最大檔的大小,換畫質檔只改上限 MAX
    this.P = {
      pos: new Float32Array(N * 3), vel: new Float32Array(N * 3), col: new Float32Array(N * 4),
      size: new Float32Array(N), rot: new Float32Array(N), cell: new Float32Array(N), str: new Float32Array(N),
      life: new Float32Array(N), max: new Float32Array(N), s0: new Float32Array(N), s1: new Float32Array(N),
      a0: new Float32Array(N), spin: new Float32Array(N), drag: new Float32Array(N), grav: new Float32Array(N),
      c0: new Float32Array(N * 3), c1: new Float32Array(N * 3), blend: new Uint8Array(N), fadeIn: new Float32Array(N)
    };
    /* 兩組:加亮(火花、光)與一般(煙、葉子、金幣) */
    this.sys = [0, 1].map(k => {
      const geo = new T.BufferGeometry();
      const at = (arr, n) => { const a = new T.BufferAttribute(new Float32Array(arr.length), n); a.setUsage(T.DynamicDrawUsage); return a; };
      geo.setAttribute('position', at(new Float32Array(N * 3), 3));
      geo.setAttribute('aVel', at(new Float32Array(N * 3), 3));
      geo.setAttribute('aCol', at(new Float32Array(N * 4), 4));
      geo.setAttribute('aSize', at(new Float32Array(N), 1));
      geo.setAttribute('aRot', at(new Float32Array(N), 1));
      geo.setAttribute('aCell', at(new Float32Array(N), 1));
      geo.setAttribute('aStr', at(new Float32Array(N), 1));
      geo.boundingSphere = new T.Sphere(new T.Vector3(), 1e4);
      geo.setDrawRange(0, 0);
      const mat = new T.ShaderMaterial({
        uniforms: { uMap: { value: this.atlas() }, uScale: { value: 400 }, uAspect: { value: 1.6 } },
        vertexShader: `
          uniform float uScale; uniform float uAspect;
          attribute vec3 aVel; attribute vec4 aCol; attribute float aSize; attribute float aRot; attribute float aCell; attribute float aStr;
          varying vec4 vCol; varying float vRot; varying float vCell;
          void main() {
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            float r = aRot;
            if (aStr > 0.0) {
              vec4 q = projectionMatrix * (modelViewMatrix * vec4(position + aVel * 0.05, 1.0));
              vec2 d = q.xy / q.w - gl_Position.xy / gl_Position.w;
              d.x *= uAspect;
              if (dot(d, d) > 1e-9) r = atan(d.y, d.x);
            }
            gl_PointSize = aSize * uScale / max(0.1, -mv.z);
            vCol = aCol; vRot = r; vCell = aCell;
          }`,
        fragmentShader: `
          uniform sampler2D uMap;
          varying vec4 vCol; varying float vRot; varying float vCell;
          void main() {
            vec2 p = gl_PointCoord - 0.5; p.y = -p.y;
            float c = cos(vRot), s = sin(vRot);
            vec2 q = vec2(c * p.x + s * p.y, -s * p.x + c * p.y) + 0.5;
            if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) discard;
            float cx = mod(vCell, 8.0), cy = floor(vCell / 8.0 + 0.01);
            vec2 uv = (vec2(cx, cy) + vec2(clamp(q.x, 0.01, 0.99), clamp(1.0 - q.y, 0.01, 0.99))) / vec2(8.0, 4.0);
            vec4 t = texture2D(uMap, uv);
            gl_FragColor = vec4(vCol.rgb * t.rgb, t.a * vCol.a);
          }`,
        transparent: true, depthWrite: false,
        blending: k === 0 ? T.AdditiveBlending : T.NormalBlending
      });
      mat.userData.shared = true;
      const pts = new T.Points(geo, mat);
      pts.frustumCulled = false;
      pts.renderOrder = k === 0 ? 20 : 19;
      this.scene.add(pts);
      return { geo, mat, pts, idx: new Int32Array(N), n: 0 };
    });
    /* 4 盞共用的光:開場就放進場景(之後加減燈會讓整個場景的 shader 重編) */
    this.lights = [];
    for (let i = 0; i < 4; i++) {
      const l = new T.PointLight(0xffffff, 0, 12, 1.5);
      l.position.set(0, -50, 0);
      this.scene.add(l);
      this.lights.push({ l, t: 0, max: 1, i0: 0 });
    }
    this._perf = { t: 0, n: 0, slow: 0 };
  },

  reset() {
    if (!this.G) return;
    this.n = 0;
    (this.items || []).forEach(it => this.drop(it));
    this.items = [];
    (this.lights || []).forEach(L => { L.t = 0; L.l.intensity = 0; });
  },

  /* ═════════ 粒子 ═════════ */
  rnd() { return Math.random(); },

  /* o: x y z, vx vy vz, life, size(→size1), color(→color1), alpha, cell, rot, spin,
        drag, grav, stretch, blend(0 加亮 / 1 一般) */
  emit(o) {
    if (!this.P) return;
    if (this.q < 1 && Math.random() > this.q) return;
    if (this.n >= this.MAX) return;
    const P = this.P, i = this.n++;
    P.pos[i * 3] = o.x; P.pos[i * 3 + 1] = o.y == null ? 0.6 : o.y; P.pos[i * 3 + 2] = o.z;
    P.vel[i * 3] = o.vx || 0; P.vel[i * 3 + 1] = o.vy || 0; P.vel[i * 3 + 2] = o.vz || 0;
    const c0 = new THREE.Color(o.color == null ? 0xffffff : o.color);
    const c1 = o.color1 == null ? c0 : new THREE.Color(o.color1);
    P.c0[i * 3] = c0.r; P.c0[i * 3 + 1] = c0.g; P.c0[i * 3 + 2] = c0.b;
    P.c1[i * 3] = c1.r; P.c1[i * 3 + 1] = c1.g; P.c1[i * 3 + 2] = c1.b;
    P.life[i] = P.max[i] = o.life || 0.6;
    P.s0[i] = o.size == null ? 0.4 : o.size;
    P.s1[i] = o.size1 == null ? P.s0[i] : o.size1;
    P.a0[i] = o.alpha == null ? 1 : o.alpha;
    P.cell[i] = typeof o.cell === 'string' ? ARC_VFX_CELL[o.cell] : (o.cell || 0);
    P.rot[i] = o.rot == null ? Math.random() * 6.283 : o.rot;
    P.spin[i] = o.spin || 0;
    P.drag[i] = o.drag || 0;
    P.grav[i] = o.grav || 0;
    P.str[i] = o.stretch ? 1 : 0;
    P.blend[i] = o.blend ? 1 : 0;
    P.fadeIn[i] = o.fadeIn || 0;
  },

  /* 往四面八方炸開 */
  burst(x, y, z, o) {
    const n = Math.round((o.n || 12));
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const up = o.up == null ? 0.5 : o.up;
      const sp = (o.speed || 4) * (0.35 + Math.random() * 0.65);
      const flat = o.flat ? 0 : (Math.random() * 2 - 1 + up) * sp * 0.7;
      this.emit(Object.assign({}, o, {
        x: x + (Math.random() - 0.5) * (o.spread || 0), y, z: z + (Math.random() - 0.5) * (o.spread || 0),
        vx: Math.sin(a) * sp, vy: flat, vz: Math.cos(a) * sp,
        life: (o.life || 0.5) * (0.6 + Math.random() * 0.6),
        size: (o.size || 0.3) * (0.6 + Math.random() * 0.7)
      }));
    }
  },

  /* 一個元素的命中火花 */
  elemBurst(x, y, z, elem, k) {
    const F = ARC_VFX_ELEM[elem] || ARC_VFX_ELEM.none;
    k = k || 1;
    this.emit({ x, y, z, cell: 'glow', color: F.c, size: 1.6 * k, size1: 2.4 * k, life: 0.22, alpha: 0.9 });
    this.emit({ x, y, z, cell: 'flare', color: F.hot, size: 1.2 * k, size1: 0.4 * k, life: 0.18, rot: Math.random() });
    this.burst(x, y, z, { n: 7 * k, cell: 'spark', stretch: true, color: F.hot, color1: F.c, speed: 7 * k, size: 0.5 * k, size1: 0.1, life: 0.3, drag: 3, grav: -6 });
    if (elem === 'ice') this.burst(x, y, z, { n: 5 * k, cell: 'shard', color: 0xe8fbff, color1: F.c, speed: 4, size: 0.35 * k, life: 0.5, grav: -12, spin: 8, blend: 1 });
    if (elem === 'fire') this.burst(x, y, z, { n: 5 * k, cell: 'flame', color: F.hot, color1: F.c, speed: 2, up: 1.2, size: 0.6 * k, size1: 0.1, life: 0.45, grav: 3, rot: 0 });
    if (elem === 'gold') this.burst(x, y, z, { n: 3 * k, cell: 'coin', color: 0xffd060, speed: 3, up: 1.5, size: 0.35, life: 0.6, grav: -14, spin: 10, blend: 1 });
    if (elem === 'dark') this.burst(x, y, z, { n: 4 * k, cell: 'smoke', color: 0x6a3ab0, color1: 0x200a40, speed: 1.2, size: 0.8 * k, size1: 1.4 * k, life: 0.6, alpha: 0.5 });
    if (elem === 'wind') this.burst(x, y, z, { n: 4 * k, cell: 'wisp', color: F.hot, color1: F.c, speed: 3, size: 0.7 * k, life: 0.4, spin: 6, flat: true });
    if (elem === 'thunder') this.burst(x, y, z, { n: 4 * k, cell: 'twinkle', color: 0xffffff, color1: F.c, speed: 5, size: 0.5, life: 0.25 });
    if (elem === 'holy') this.burst(x, y, z, { n: 4 * k, cell: 'star', color: 0xffffff, color1: F.c, speed: 3, up: 1.4, size: 0.35, life: 0.5, grav: 2 });
  },

  updateParticles(dt) {
    const P = this.P;
    if (!P) return;
    let n = this.n;
    for (let i = 0; i < n; i++) {
      P.life[i] -= dt;
      if (P.life[i] <= 0) {
        n--;
        if (i !== n) this.move(n, i);
        i--;
        continue;
      }
      const d = P.drag[i] ? Math.max(0, 1 - P.drag[i] * dt) : 1;
      P.vel[i * 3] *= d; P.vel[i * 3 + 1] = P.vel[i * 3 + 1] * d + P.grav[i] * dt; P.vel[i * 3 + 2] *= d;
      P.pos[i * 3] += P.vel[i * 3] * dt; P.pos[i * 3 + 1] += P.vel[i * 3 + 1] * dt; P.pos[i * 3 + 2] += P.vel[i * 3 + 2] * dt;
      if (P.pos[i * 3 + 1] < 0.03 && P.grav[i] < 0) { P.pos[i * 3 + 1] = 0.03; P.vel[i * 3 + 1] *= -0.3; P.vel[i * 3] *= 0.6; P.vel[i * 3 + 2] *= 0.6; }
      P.rot[i] += P.spin[i] * dt;
    }
    this.n = n;
    /* 寫進兩組的 buffer */
    this.sys.forEach((S, k) => {
      const A = S.geo.attributes;
      let m = 0;
      for (let i = 0; i < n; i++) {
        if (P.blend[i] !== k) continue;
        const t = 1 - P.life[i] / P.max[i];
        const fin = P.fadeIn[i] ? Math.min(1, t / P.fadeIn[i]) : 1;
        const fade = Math.min(1, (1 - t) * 2.5) * fin;
        A.position.array[m * 3] = P.pos[i * 3]; A.position.array[m * 3 + 1] = P.pos[i * 3 + 1]; A.position.array[m * 3 + 2] = P.pos[i * 3 + 2];
        A.aVel.array[m * 3] = P.vel[i * 3]; A.aVel.array[m * 3 + 1] = P.vel[i * 3 + 1]; A.aVel.array[m * 3 + 2] = P.vel[i * 3 + 2];
        A.aCol.array[m * 4] = P.c0[i * 3] + (P.c1[i * 3] - P.c0[i * 3]) * t;
        A.aCol.array[m * 4 + 1] = P.c0[i * 3 + 1] + (P.c1[i * 3 + 1] - P.c0[i * 3 + 1]) * t;
        A.aCol.array[m * 4 + 2] = P.c0[i * 3 + 2] + (P.c1[i * 3 + 2] - P.c0[i * 3 + 2]) * t;
        A.aCol.array[m * 4 + 3] = P.a0[i] * fade;
        A.aSize.array[m] = P.s0[i] + (P.s1[i] - P.s0[i]) * t;
        A.aRot.array[m] = P.rot[i];
        A.aCell.array[m] = P.cell[i];
        A.aStr.array[m] = P.str[i];
        m++;
      }
      S.geo.setDrawRange(0, m);
      ['position', 'aVel', 'aCol', 'aSize', 'aRot', 'aCell', 'aStr'].forEach(nm => {
        const at = A[nm];
        at.updateRange.offset = 0; at.updateRange.count = m * at.itemSize;
        at.needsUpdate = true;
      });
    });
  },

  move(from, to) {
    const P = this.P;
    const v3 = ['pos', 'vel', 'c0', 'c1'], v1 = ['life', 'max', 's0', 's1', 'a0', 'cell', 'rot', 'spin', 'drag', 'grav', 'str', 'blend', 'fadeIn'];
    v3.forEach(k => { P[k][to * 3] = P[k][from * 3]; P[k][to * 3 + 1] = P[k][from * 3 + 1]; P[k][to * 3 + 2] = P[k][from * 3 + 2]; });
    v1.forEach(k => { if (P[k]) P[k][to] = P[k][from]; });
  },

  /* ═════════ 有形的東西(法陣、斬擊、光柱…) ═════════ */
  add(mesh, life, update, o) {
    const it = Object.assign({ mesh, life, max: life, update }, o || {});
    /* 畫面上的特效物件太多時(依畫質檔),一秒內就會消失的裝飾先不加,每多一個就多一次繪圖;
       留比較久的(地形、陷阱圈這類跟玩法有關的)一律照加 */
    if (life < 1 && this.itemCap && this.items.length >= this.itemCap) { it.skipped = true; return it; }
    (it.parent || this.scene).add(mesh);
    this.items.push(it);
    return it;
  },
  drop(it) {
    if (it.mesh && it.mesh.parent) it.mesh.parent.remove(it.mesh);
    it.mesh && it.mesh.traverse(c => {
      if (c.material && !c.material.userData.shared) [].concat(c.material).forEach(m => m.dispose());
      if (c.geometry && !c.geometry.userData.shared) c.geometry.dispose();
    });
    if (it.end) it.end(it);
  },
  updateItems(dt) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.life -= dt;
      const k = Math.min(1, 1 - it.life / it.max);
      if (it.update) it.update(k, dt, it);
      if (it.life <= 0 || it.dead) { this.drop(it); this.items.splice(i, 1); }
    }
  },

  /* 平面(地上)用的共用幾何 */
  plane() {
    if (!this._plane) { this._plane = new THREE.PlaneGeometry(1, 1); this._plane.userData.shared = true; }
    return this._plane;
  },

  basic(map, color, o) {
    return new THREE.MeshBasicMaterial(Object.assign({ map, color, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, o || {}));
  },

  /* 地上的法陣:一筆一筆畫出來(reveal)、轉動、結束時淡出。
     o: r, color, life, school, spin, reveal(秒), y, follow(跟著主角) */
  circleMat(school, color) {
    return new THREE.ShaderMaterial({
      uniforms: { uMap: { value: this.circleTex(school) }, uColor: { value: new THREE.Color(color) },
                  uOp: { value: 1 }, uRev: { value: 0 }, uT: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform sampler2D uMap; uniform vec3 uColor; uniform float uOp; uniform float uRev; uniform float uT;
        varying vec2 vUv;
        void main(){
          vec2 p = vUv - 0.5;
          float ang = atan(p.y, p.x) / 6.2831853 + 0.5;
          float rr = length(p) * 2.0;
          float lead = uRev * 1.05;
          float vis = smoothstep(lead, lead - 0.04, ang);
          float edge = smoothstep(0.06, 0.0, abs(ang - lead + 0.02)) * step(uRev, 0.999);
          vec4 t = texture2D(uMap, vUv);
          float pulse = 0.82 + 0.18 * sin(uT * 5.0 - rr * 9.0);
          float a = t.a * vis * uOp * pulse;
          vec3 col = uColor * t.rgb * 1.9 + vec3(1.0) * t.a * edge * 1.6;
          float soft = smoothstep(1.0, 0.2, rr) * 0.16 * vis * uOp;
          gl_FragColor = vec4(col * a + uColor * soft, a + soft);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
  },

  circle(x, z, o) {
    o = o || {};
    const r = o.r || 2, life = o.life || 1;
    const mat = this.circleMat(o.school || (this.G && this.G.opt && this.G.opt.school) || 'rune', o.color == null ? 0xffd070 : o.color);
    const m = new THREE.Mesh(this.plane(), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, o.y == null ? 0.06 : o.y, z);
    m.scale.setScalar(r * 2);
    m.renderOrder = 5;
    const rev = o.reveal == null ? 0.25 : o.reveal, spin = o.spin == null ? 0.8 : o.spin;
    const G = this.G;
    return this.add(m, life, (k, dt, it) => {
      const el = it.max - it.life;
      mat.uniforms.uRev.value = rev > 0 ? Math.min(1, el / rev) : 1;
      mat.uniforms.uT.value += dt;
      m.rotation.z += spin * dt;
      const out = o.fadeOut == null ? 0.3 : o.fadeOut;
      mat.uniforms.uOp.value = (o.op == null ? 1 : o.op) * Math.min(1, it.life / out);
      if (o.grow) m.scale.setScalar(r * 2 * (1 + o.grow * k));
      if (o.follow && G) m.position.set(G.p.x, m.position.y, G.p.z);
      if (o.track) { const p = o.track(); if (p) m.position.set(p.x, m.position.y, p.z); }
    }, { mat });
  },

  /* 一般的地面圖(衝擊波、焦痕、光圈) */
  decal(x, z, o) {
    const mat = this.basic(this.tex(o.tex || 'ring'), o.color == null ? 0xffffff : o.color,
      o.normal ? { blending: THREE.NormalBlending } : null);
    const m = new THREE.Mesh(this.plane(), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = o.rot == null ? Math.random() * 6.28 : o.rot;
    m.position.set(x, o.y == null ? 0.07 : o.y, z);
    m.renderOrder = 6;
    const r0 = o.r0 == null ? (o.r || 1) * 0.3 : o.r0, r1 = o.r || 1, a0 = o.alpha == null ? 1 : o.alpha;
    m.scale.setScalar(r0 * 2);
    const G = this.G;
    return this.add(m, o.life || 0.5, (k, dt) => {
      const e = o.ease === 'lin' ? k : 1 - Math.pow(1 - k, 3);
      m.scale.setScalar((r0 + (r1 - r0) * e) * 2);
      if (o.sx) m.scale.x *= o.sx;
      mat.opacity = a0 * (o.hold ? Math.min(1, (1 - k) / 0.35) * Math.min(1, k / 0.08) : 1 - k);
      if (o.spin) m.rotation.z += o.spin * dt;
      if (o.follow && G) m.position.set(G.p.x, m.position.y, G.p.z);
      if (o.track) { const p = o.track(); if (p) m.position.set(p.x, m.position.y, p.z); }
    });
  },

  /* 衝擊波:亮環 + 一圈地上的碎光 + 一閃 */
  shock(x, z, r, color, o) {
    o = o || {};
    this.decal(x, z, { tex: 'ring', r, r0: r * 0.15, color, life: o.life || 0.45, alpha: 1 });
    this.decal(x, z, { tex: 'disc', r: r * 0.9, r0: r * 0.3, color, life: (o.life || 0.45) * 0.6, alpha: 0.35 });
    const n = Math.min(40, Math.round(r * 9 * (o.k || 1)));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + Math.random() * 0.2, sp = r * 2.6 * (0.7 + Math.random() * 0.5);
      this.emit({ x: x + Math.sin(a) * r * 0.2, y: 0.15, z: z + Math.cos(a) * r * 0.2, vx: Math.sin(a) * sp, vy: 0.4 + Math.random(), vz: Math.cos(a) * sp,
        cell: 'spark', stretch: true, color: 0xffffff, color1: color, size: 0.55, size1: 0.15, life: 0.35, drag: 4 });
    }
    if (!o.noLight) this.light(x, z, color, Math.min(4, 1 + r * 0.6), 0.35);
  },

  /* 斬擊:弧形的光刃從一端掃到另一端,刃口最亮、尾巴漸細 */
  slashMat(color, hot) {
    return new THREE.ShaderMaterial({
      uniforms: { uP: { value: 0 }, uF: { value: 1 }, uSoft: { value: 0 }, uC: { value: new THREE.Color(color) }, uH: { value: new THREE.Color(hot == null ? 0xffffff : hot) } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uP; uniform float uF; uniform float uSoft; uniform vec3 uC; uniform vec3 uH;
        varying vec2 vUv;
        void main(){
          float d = uP - vUv.x;
          if (d < 0.0) discard;
          float tail = exp(-d * 1.8);
          float w = mix(0.1, 1.0, tail);
          float r = vUv.y;
          float a;
          vec3 col;
          if (uSoft > 0.5) {
            /* 外層的光暈:整片柔柔的顏色 */
            float body = smoothstep(1.0 - w, 1.0 - w * 0.4, r) * smoothstep(1.0, 0.7, r);
            a = body * tail * uF * 0.55;
            col = uC;
          } else {
            float body = smoothstep(1.0 - w * 0.7, 1.0 - w * 0.2, r) * smoothstep(1.0, 0.93, r);
            float streak = 0.85 + 0.15 * sin(vUv.x * 40.0 + r * 9.0);
            a = body * tail * uF * streak;
            col = mix(uC, uH, clamp(smoothstep(0.9, 1.0, r) * tail, 0.0, 1.0));
          }
          gl_FragColor = vec4(col * 1.5, clamp(a, 0.0, 1.0));
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
  },
  arcGeo(r, thick, wide, seg) {
    const T = THREE, n = seg || 40, pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = -wide / 2 + wide * u;
      [r * (1 - thick), r].forEach((rr, j) => { pos.push(Math.sin(a) * rr, 0, Math.cos(a) * rr); uv.push(u, j); });
      if (i < n) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  },
  /* o: x z ang r wide color hot thick y tilt dur(掃過的時間) life flip(反方向掃) sparks */
  slash(o) {
    const wide = o.wide || 1.6, r = o.r || 2.5;
    const mat = this.slashMat(o.color == null ? 0xffd890 : o.color, o.hot);
    const m = new THREE.Mesh(this.arcGeo(r, o.thick || 0.42, wide), mat);
    const gmat = this.slashMat(o.color == null ? 0xffd890 : o.color, o.hot);
    gmat.uniforms.uSoft.value = 1;
    const gm = new THREE.Mesh(this.arcGeo(r * 1.08, Math.min(0.9, (o.thick || 0.42) * 1.7), wide), gmat);
    m.add(gm);
    const g = new THREE.Group();
    g.add(m);
    g.position.set(o.x, o.y == null ? 0.7 : o.y, o.z);
    g.rotation.y = o.ang;
    m.rotation.z = o.tilt || 0;
    if (o.flip) m.scale.x = -1;
    g.renderOrder = 22;
    const dur = o.dur || 0.14, life = o.life || 0.5;
    let lastU = 0;
    this.add(g, life, (k, dt, it) => {
      const el = it.max - it.life;
      mat.uniforms.uP.value = gmat.uniforms.uP.value = Math.min(1.6, el / dur);
      mat.uniforms.uF.value = gmat.uniforms.uF.value = el < dur ? 1 : Math.max(0, 1 - (el - dur) / (life - dur));
      g.scale.setScalar(1 + 0.12 * k);
      /* 刃口一路撒火花 */
      const u = Math.min(1, el / dur);
      if (o.sparks !== false && u > lastU) {
        for (let s = 0; s < 3; s++) {
          const uu = lastU + (u - lastU) * Math.random();
          const a = o.ang + (o.flip ? -1 : 1) * (-wide / 2 + wide * uu);
          const px = o.x + Math.sin(a) * r, pz = o.z + Math.cos(a) * r;
          const ta = a + (o.flip ? -1 : 1) * Math.PI / 2;
          this.emit({ x: px, y: g.position.y, z: pz, vx: Math.sin(ta) * 6 + Math.sin(a) * 3, vy: Math.random() * 2, vz: Math.cos(ta) * 6 + Math.cos(a) * 3,
            cell: 'spark', stretch: true, color: o.hot == null ? 0xffffff : o.hot, color1: o.color, size: 0.6, size1: 0.1, life: 0.3, drag: 4 });
        }
        lastU = u;
      }
    });
    return g;
  },

  /* 光柱(從地面往上),o: r h color life */
  pillarMat(color) {
    return new THREE.ShaderMaterial({
      uniforms: { uC: { value: new THREE.Color(color) }, uT: { value: 0 }, uF: { value: 1 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform vec3 uC; uniform float uT; uniform float uF; varying vec2 vUv;
        void main(){
          float v = vUv.y;
          float stripe = 0.55 + 0.45 * sin(vUv.x * 6.2831 * 4.0 + uT * 7.0 + v * 9.0);
          float flow = 0.7 + 0.3 * sin(v * 22.0 - uT * 14.0);
          float a = pow(1.0 - v, 1.6) * stripe * flow * uF;
          vec3 col = mix(uC, vec3(1.0), pow(1.0 - v, 4.0) * 0.6);
          gl_FragColor = vec4(col * a, a);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
  },
  pillar(x, z, o) {
    o = o || {};
    const r = o.r || 1, h = o.h || 6, life = o.life || 0.9;
    const geo = new THREE.CylinderGeometry(r, r * (o.taper || 1), h, 28, 1, true);
    geo.translate(0, h / 2, 0);
    const mat = this.pillarMat(o.color == null ? 0xfff0b0 : o.color);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, 0, z);
    m.renderOrder = 21;
    const G = this.G;
    return this.add(m, life, (k, dt) => {
      mat.uniforms.uT.value += dt;
      const inK = Math.min(1, k / 0.12);
      mat.uniforms.uF.value = inK * Math.min(1, (1 - k) / 0.4);
      m.scale.set(0.3 + 0.7 * inK, 1, 0.3 + 0.7 * inK);
      if (o.follow && G) m.position.set(G.p.x, 0, G.p.z);
    });
  },

  /* 護盾泡泡(邊緣亮、中間透) */
  dome(x, z, o) {
    o = o || {};
    const r = o.r || 1.4;
    const mat = new THREE.ShaderMaterial({
      uniforms: { uC: { value: new THREE.Color(o.color == null ? 0xffe080 : o.color) }, uT: { value: 0 }, uF: { value: 0 }, uHit: { value: 0 } },
      vertexShader: `
        varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main(){
          vec4 wp = modelMatrix * vec4(position,1.0);
          vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - wp.xyz); vP = position;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        uniform vec3 uC; uniform float uT; uniform float uF; uniform float uHit;
        varying vec3 vN; varying vec3 vV; varying vec3 vP;
        void main(){
          float fr = pow(1.0 - abs(dot(vN, vV)), 3.0);
          float hex = 0.5 + 0.5 * sin(vP.x * 14.0 + uT * 2.0) * sin(vP.y * 14.0 - uT * 1.5) * sin(vP.z * 14.0);
          float band = smoothstep(0.08, 0.0, abs(fract(vP.y * 0.8 - uT * 0.6) - 0.5) - 0.42);
          float a = (fr * 0.55 + hex * 0.05 + band * 0.15 + uHit * 0.6) * uF;
          gl_FragColor = vec4(mix(uC, vec3(1.0), fr * 0.5) * a, a);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
    });
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.55), mat);
    m.position.set(x, 0, z);
    m.renderOrder = 23;
    const G = this.G, life = o.life || 3;
    return this.add(m, life, (k, dt, it) => {
      mat.uniforms.uT.value += dt;
      const el = it.max - it.life;
      const inK = Math.min(1, el / 0.25);
      mat.uniforms.uF.value = inK * Math.min(1, it.life / 0.3) * (o.op == null ? 1 : o.op);
      mat.uniforms.uHit.value = Math.max(0, mat.uniforms.uHit.value - dt * 3);
      m.scale.setScalar(0.6 + 0.4 * (1 - Math.pow(1 - inK, 3)));
      if (o.follow && G) m.position.set(G.p.x, 0, G.p.z);
    }, { mat });
  },

  /* 閃電:中點位移的折線 + 分岔,做成對著鏡頭的光帶 */
  zap(x1, y1, z1, x2, y2, z2, color, o) {
    o = o || {};
    const T = THREE, cam = this.G && this.G.camera;
    const pts = [new T.Vector3(x1, y1, z1), new T.Vector3(x2, y2, z2)];
    const L = pts[0].distanceTo(pts[1]);
    let list = pts;
    for (let it = 0; it < (o.straight ? 0 : 5); it++) {
      const nl = [];
      const amp = L * 0.16 / Math.pow(1.8, it);
      for (let i = 0; i < list.length - 1; i++) {
        const a = list[i], b = list[i + 1];
        const mid = a.clone().add(b).multiplyScalar(0.5);
        mid.x += (Math.random() - 0.5) * amp * 2; mid.y += (Math.random() - 0.5) * amp; mid.z += (Math.random() - 0.5) * amp * 2;
        nl.push(a, mid);
      }
      nl.push(list[list.length - 1]);
      list = nl;
    }
    const strands = [{ p: list, w: o.w || 0.32 }];
    const nb = o.straight ? 0 : (o.branches == null ? 2 : o.branches);
    for (let b = 0; b < nb; b++) {
      const s = 4 + Math.floor(Math.random() * (list.length - 8));
      const from = list[s], dir = list[s + 1].clone().sub(from).normalize();
      dir.applyAxisAngle(new T.Vector3(0, 1, 0), (Math.random() - 0.5) * 1.6);
      const bl = [from.clone()];
      let cur = from.clone();
      const segs = 6;
      for (let i = 0; i < segs; i++) {
        cur = cur.clone().add(dir.clone().multiplyScalar(L * 0.05)).add(new T.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.15, (Math.random() - 0.5) * 0.3));
        bl.push(cur);
      }
      strands.push({ p: bl, w: (o.w || 0.32) * 0.55 });
    }
    const pos = [], uv = [], idx = [];
    const camP = cam ? cam.position : new T.Vector3(0, 20, 10);
    strands.forEach(st => {
      const base = pos.length / 3;
      st.p.forEach((p, i) => {
        const nx = st.p[Math.min(i + 1, st.p.length - 1)], pv = st.p[Math.max(i - 1, 0)];
        const dir = nx.clone().sub(pv).normalize();
        const side = dir.clone().cross(camP.clone().sub(p).normalize()).normalize();
        const taper = st.w * (1 - 0.6 * i / st.p.length);
        pos.push(p.x - side.x * taper, p.y - side.y * taper, p.z - side.z * taper, p.x + side.x * taper, p.y + side.y * taper, p.z + side.z * taper);
        uv.push(i / (st.p.length - 1), 0, i / (st.p.length - 1), 1);
        if (i < st.p.length - 1) { const b = base + i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
      });
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const mat = new T.ShaderMaterial({
      uniforms: { uC: { value: new T.Color(color) }, uF: { value: 1 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        uniform vec3 uC; uniform float uF; varying vec2 vUv;
        void main(){
          float d = abs(vUv.y - 0.5) * 2.0;
          float core = smoothstep(0.35, 0.0, d);
          float glow = smoothstep(1.0, 0.0, d);
          float a = (core + glow * 0.55) * uF;
          gl_FragColor = vec4(mix(uC, vec3(1.0), core) * a * 1.5, a);
        }`,
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide
    });
    const m = new T.Mesh(geo, mat);
    m.renderOrder = 24;
    const life = o.life || 0.25;
    this.add(m, life, k => { mat.uniforms.uF.value = (1 - k) * (o.straight ? 1 : 0.6 + 0.4 * Math.random()); });
    if (o.quiet) return m;
    this.emit({ x: x2, y: y2, z: z2, cell: 'flare', color: 0xffffff, size: 1.8, size1: 0.6, life: 0.2 });
    this.burst(x2, y2, z2, { n: 6, cell: 'spark', stretch: true, color: 0xffffff, color1: color, speed: 6, size: 0.45, life: 0.25, drag: 3 });
    if (!o.noLight) this.light(x2, z2, color, 2.4, 0.22, y2);
  },

  /* 一張浮起來再淡掉的字(盧恩字、羅馬數字…) */
  glyph(x, y, z, ch, color, o) {
    o = o || {};
    if (!this.G || !this.G.glyphTex) return;
    const mat = new THREE.SpriteMaterial({ map: this.G.glyphTex(ch), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const s = new THREE.Sprite(mat);
    s.position.set(x, y, z);
    s.renderOrder = 25;
    const sz = o.size || 1.2;
    return this.add(s, o.life || 0.8, k => {
      s.scale.setScalar(sz * (k < 0.15 ? 0.6 + k / 0.15 * 0.6 : 1.2 - (k - 0.15) * 0.25));
      s.position.y = y + (o.rise == null ? 0.8 : o.rise) * k;
      if (o.track) { const p = o.track(); if (p) { s.position.x = p.x; s.position.z = p.z; } }
      mat.opacity = k < 0.7 ? 1 : (1 - k) / 0.3;
    });
  },

  /* 自己畫的貼圖(牌面、符紙…),同一個 key 只畫一次 */
  paint(key, w, h, fn) {
    this._paint = this._paint || {};
    if (this._paint[key]) return this._paint[key];
    const c = this.canvas(w, h), g = c.getContext('2d');
    fn(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    this._paint[key] = t;
    return t;
  },
  /* 一張會動的圖(Sprite):o.update(k, dt, s, it) 決定它怎麼動 */
  sprite(tex, x, y, z, o) {
    const mat = new THREE.SpriteMaterial({ map: tex, color: o.color == null ? 0xffffff : o.color, transparent: true, depthWrite: false,
      blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const s = new THREE.Sprite(mat);
    s.position.set(x, y, z);
    s.scale.set(o.w || 1, o.h || 1, 1);
    s.renderOrder = 27;
    return this.add(s, o.life || 1, (k, dt, it) => o.update && o.update(k, dt, s, it), { mat });
  },

  /* 大的光(Sprite,不受點大小限制) */
  flash(x, y, z, color, size, life, tex) {
    const mat = new THREE.SpriteMaterial({ map: this.tex(tex || 'glow'), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const s = new THREE.Sprite(mat);
    s.position.set(x, y, z);
    s.renderOrder = 26;
    s.material.rotation = Math.random() * 6.28;
    return this.add(s, life || 0.3, k => { s.scale.setScalar(size * (0.5 + 0.7 * Math.pow(k, 0.4))); mat.opacity = 1 - k; });
  },

  /* 真的光源:把地板照亮 */
  light(x, z, color, intensity, dur, y) {
    if (!this.lights || this.q < 1 || this.lightOn === false) return;
    let L = this.lights[0];
    this.lights.forEach(c => { if (c.l.intensity < L.l.intensity) L = c; });
    L.l.color.setHex(color);
    L.l.position.set(x, y == null ? 1.4 : y + 0.6, z);
    intensity *= 2.2;
    L.i0 = intensity; L.t = L.max = dur || 0.3;
    L.l.intensity = intensity;
  },

  /* 晚一點再做(特效出錯不能拖垮遊戲迴圈,所以包起來) */
  later(t, fn) {
    if (!this.G) return;
    this.G.later.push({ t, fn: () => { try { fn(); } catch (e) { console.warn('vfx', e); } } });
  },
  soon(o) { this.later(o.t, o.fn); },

  /* 一段時間內一直噴東西(跟著主角或固定一點)。fn(x, z, dt, k) */
  aura(o) {
    const G = this.G, holder = new THREE.Object3D();
    let acc = 0;
    return this.add(holder, o.life || 1, (k, dt) => {
      acc += dt;
      const every = o.every || 0.05;
      while (acc >= every) {
        acc -= every;
        const p = o.track ? o.track() : o.follow === false ? o : G.p;
        if (p) o.fn(p.x, p.z, every, k);
      }
    });
  },

  /* 地上一道直的光痕(衝刺、射線走過的地方) */
  streak(x, z, ang, len, color, o) {
    o = o || {};
    const mat = this.basic(this.tex('glow'), color);
    const m = new THREE.Mesh(this.plane(), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = ang;
    m.scale.set(o.w || 1.1, len, 1);
    m.position.set(x + Math.sin(ang) * len / 2, o.y == null ? 0.08 : o.y, z + Math.cos(ang) * len / 2);
    m.renderOrder = 6;
    return this.add(m, o.life || 0.6, k => { mat.opacity = (o.alpha || 0.9) * (1 - k); m.scale.x = (o.w || 1.1) * (1 - 0.6 * k); });
  },

  /* 每一招出手的共同記號:腳下一圈流派法陣、那張牌的字浮起來。
     大招:更大的法陣 + 光柱 + 把地板照亮。 */
  castMark(G, ctx) {
    const def = ctx.def || {}, ult = !!def.ult, combo = ctx.kind === 'combo';
    const sch = G.opt.school;
    const deck = typeof arcDeck === 'function' ? arcDeck(sch) : null;
    const cat = deck && deck.cats && def.cat ? deck.cats[def.cat] : null;
    let color = cat ? cat.color : 0xffd070;
    if (combo && deck) {
      const first = (ctx.cards || [])[0];
      const cd = first && deck.cards.find(c => c.id === first);
      if (cd && deck.cats[cd.cat]) color = deck.cats[cd.cat].color;
    }
    const r = ult ? 2.3 : combo ? 1.9 : 1.25;
    this.circle(G.p.x, G.p.z, { r, color, life: ult ? 1.1 : 0.75, reveal: ult ? 0.35 : 0.16, spin: ult ? 1.4 : 2.4, school: sch, follow: !ult, op: ult ? 1 : 0.85 });
    const glyph = def.glyph || (combo && deck ? (ctx.cards || []).map(id => (deck.cards.find(c => c.id === id) || {}).glyph || '').join('') : '');
    if (glyph && glyph.length <= 6) this.glyph(G.p.x, 2.0, G.p.z, glyph.replace('\uFE0E', ''), color, { size: ult ? 1.8 : 1.1, life: ult ? 1.1 : 0.7, rise: 0.9 });
    this.burst(G.p.x, 0.2, G.p.z, { n: ult ? 30 : 10, cell: 'twinkle', color: 0xffffff, color1: color, speed: ult ? 5 : 2.5, up: 2, size: 0.3, life: 0.6, drag: 2 });
    const th = this.THEMES[sch];
    if (th && th.cast) { try { th.cast(G, ctx, color); } catch (e) { console.warn(e); } }
    if (ult) {
      this.pillar(G.p.x, G.p.z, { r: 1.2, h: 9, color, life: 1.2 });
      this.decal(G.p.x, G.p.z, { tex: 'ring', r: 6, r0: 0.5, color, life: 0.7 });
      this.light(G.p.x, G.p.z, color, 4, 1.0);
    }
  },

  /* ═════════ 給引擎用的(元素自己判斷) ═════════ */
  elemOf(color) {
    if (color == null) return 'none';
    for (const k in ARC_ELEM_COLOR) if (ARC_ELEM_COLOR[k] === color) return k;
    const c = new THREE.Color(color), hsl = {};
    c.getHSL(hsl);
    if (hsl.s < 0.2) return hsl.l > 0.8 ? 'holy' : 'phys';
    const h = hsl.h * 360;
    if (h < 40 || h > 340) return 'fire';
    if (h < 65) return 'gold';
    if (h < 170) return 'wind';
    if (h < 215) return 'ice';
    if (h < 250) return 'thunder';
    return 'dark';
  },

  /* 一團光(引擎的 puff) */
  puff(x, z, color, size) {
    const elem = this.elemOf(color), F = ARC_VFX_ELEM[elem];
    const k = Math.max(0.5, Math.min(3, size || 1));
    this.emit({ x, y: 0.7, z, cell: 'glow', color, size: 2 * k, size1: 3.2 * k, life: 0.35, alpha: 0.6 });
    if (k >= 1) this.emit({ x, y: 0.7, z, cell: 'flare', color: F.hot, size: 1.5 * k, size1: 0.3, life: 0.25, alpha: 0.8 });
    this.burst(x, 0.7, z, { n: 8 * k, cell: F.bit === 'coin' ? 'twinkle' : F.bit, stretch: F.bit === 'spark', color: F.hot, color1: color, speed: 4 * k, size: 0.35 * Math.sqrt(k), size1: 0.08, life: 0.45, drag: 3, grav: elem === 'holy' ? 2 : -3 });
    if (F.smoke) this.burst(x, 0.5, z, { n: 3 * k, cell: 'smoke', color: F.smoke, speed: 0.8, up: 1.5, size: 1 * k, size1: 1.8 * k, life: 0.8, alpha: 0.45, blend: 1, grav: 0.6 });
  },

  /* 怪物被打到 */
  hit(e, info) {
    if (++this._frameHits > 10) return;
    const elem = info.elem || 'phys';
    this.elemBurst(e.x, 0.7, e.z, elem, info.crit ? 1.5 : 0.8);
    const th = this.G && this.THEMES[this.G.opt.school];
    if (th && th.hit && info.src !== 'relic') th.hit(e.x, 0.8, e.z, info);
    if (info.crit) {
      this.flash(e.x, 0.9, e.z, 0xffffff, 2.6, 0.18, 'flare');
      this.light(e.x, e.z, (ARC_VFX_ELEM[elem] || ARC_VFX_ELEM.none).light, 2, 0.2);
    }
  },

  /* 怪物倒下:碎成光點 + 一圈煙 */
  death(e) {
    const c = e.def.color, k = Math.max(0.8, e.r * 2);
    this.emit({ x: e.x, y: 0.7, z: e.z, cell: 'glow', color: c, size: 2.2 * k, size1: 3.4 * k, life: 0.35, alpha: 0.9 });
    this.burst(e.x, 0.7, e.z, { n: 14 * k, cell: 'dot', color: 0xffffff, color1: c, speed: 4.5, up: 1, size: 0.22, size1: 0.05, life: 0.7, grav: -5, drag: 1.5 });
    this.burst(e.x, 0.4, e.z, { n: 5 * k, cell: 'smoke', color: 0x2a2236, speed: 1.5, up: 0.8, size: 1.1 * k, size1: 2 * k, life: 0.9, alpha: 0.5, blend: 1, grav: 0.5, drag: 2 });
    this.decal(e.x, e.z, { tex: 'ring', r: 1.6 * k, r0: 0.3, color: c, life: 0.35, alpha: 0.7 });
  },

  /* 子彈:頭上加一顆旋轉的星芒,飛行時一路掉元素粒子 */
  bullet(b) {
    const F = ARC_VFX_ELEM[b.elem] || ARC_VFX_ELEM.none;
    const mat = new THREE.SpriteMaterial({ map: this.tex('flare'), color: F.hot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 });
    const s = new THREE.Sprite(mat);
    s.scale.setScalar(b.size * 2.2);
    b.mesh.add(s);
    b._flare = s;
    b._em = 0;
  },
  trail(b, dt) {
    if (!b._flare) return;
    if (b.vfxTrail) b.vfxTrail(b, dt);
    else if (b.src === 'card') { const th = this.THEMES[this.G.opt.school]; if (th && th.trail && Math.random() < 0.35) th.trail(b); }
    b._flare.material.rotation += dt * 5;
    b._em -= dt;
    if (b._em > 0) return;
    b._em = b.src === 'card' ? 0.022 : 0.05;
    const F = ARC_VFX_ELEM[b.elem] || ARC_VFX_ELEM.none;
    const back = Math.atan2(-b.vx, -b.vz);
    const s = b.size || 0.8;
    const cell = b.coin ? 'coin' : F.trail;
    this.emit({ x: b.x + (Math.random() - 0.5) * 0.15, y: 0.8 + (Math.random() - 0.5) * 0.15, z: b.z + (Math.random() - 0.5) * 0.15,
      vx: Math.sin(back) * 1.5 + (Math.random() - 0.5), vy: cell === 'flame' ? 1.2 : (Math.random() - 0.5), vz: Math.cos(back) * 1.5 + (Math.random() - 0.5),
      cell, color: F.hot, color1: b.color, size: s * (cell === 'flame' ? 0.9 : 0.5), size1: 0.05, life: 0.35,
      rot: cell === 'flame' ? 0 : undefined, spin: cell === 'coin' || cell === 'snow' ? 6 : 0, blend: cell === 'coin' ? 1 : 0 });
    this.emit({ x: b.x, y: 0.8, z: b.z, cell: 'glow', color: b.color, size: s * 1.4, size1: s * 0.4, life: 0.18, alpha: 0.6 });
  },
  bulletEnd(b) {
    b.dead = true;            // 跟著子彈跑的圖(大字、行星)看到這個就收掉
    if (!b._flare) return;
    if (b.vfxEnd) { b.vfxEnd(b); return; }
    this.elemBurst(b.x, 0.8, b.z, b.elem || 'none', Math.min(1.4, (b.size || 0.8) * 0.9));
  },

  /* 地形:地上換成流派法陣 + 元素的環境粒子 */
  zoneLook(z) {
    const mat = this.circleMat(this.G.opt.school, z.color);
    mat.userData.vfx = true;
    return mat;
  },
  zoneTick(z, dt) {
    if (z.vfxTick) z.vfxTick(z, dt);
    if (z.mech) return;   // 出手方式的判定區(光束、印記…)不冒地形的粒子
    const th = this.THEMES[this.G.opt.school];
    if (th && th.zone && !z.relic && Math.random() < dt * 5) th.zone(z);
    const m = z.mesh && z.mesh.material;
    if (m && m.uniforms) {
      m.uniforms.uT.value += dt;
      m.uniforms.uRev.value = Math.min(1, (this.G.time - z.t0) / 0.3);
      m.uniforms.uOp.value = m.opacity;
    }
    z._em = (z._em || 0) - dt;
    if (z._em > 0) return;
    z._em = 0.07 / Math.max(0.6, z.r * 0.5);
    const elem = this.elemOf(z.color), F = ARC_VFX_ELEM[elem];
    const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * z.r;
    const x = z.x + Math.sin(a) * d, zz = z.z + Math.cos(a) * d;
    const cell = { fire: 'flame', ice: 'snow', gold: 'twinkle', holy: 'star', dark: 'smoke', wind: 'wisp', thunder: 'twinkle' }[elem] || 'dot';
    this.emit({ x, y: 0.1, z: zz, vx: 0, vy: 0.8 + Math.random(), vz: 0, cell, color: F.hot, color1: z.color,
      size: cell === 'smoke' ? 0.9 : 0.35, size1: cell === 'smoke' ? 1.5 : 0.05, life: 0.9, rot: cell === 'flame' ? 0 : undefined,
      alpha: cell === 'smoke' ? 0.4 : 0.9, spin: cell === 'snow' || cell === 'wisp' ? 2 : 0, fadeIn: 0.2 });
  },

  /* 地刺:冒出來時噴土 + 地上一道裂痕 */
  spike(x, z, color) {
    this.burst(x, 0.2, z, { n: 5, cell: 'smoke', color: 0x6a5a48, speed: 1.4, up: 1, size: 0.6, size1: 1.1, life: 0.55, alpha: 0.5, blend: 1, grav: 0.3, drag: 2 });
    this.burst(x, 0.3, z, { n: 6, cell: 'dot', color: 0xffffff, color1: color, speed: 3, up: 2, size: 0.16, life: 0.5, grav: -12 });
    this.decal(x, z, { tex: 'crack', r: 0.9, r0: 0.6, color, life: 0.9, alpha: 0.75, hold: true });
  },

  /* ═════════ 每一格 ═════════ */
  update(dt) {
    if (!this.P) return;
    this._frameHits = 0;
    const G = this.G;
    if (G && G.renderer && G.camera) {
      const h = G.renderer.getContext().drawingBufferHeight, w = G.renderer.getContext().drawingBufferWidth;
      const sc = h * G.camera.projectionMatrix.elements[5] / 2 * this.SIZE;
      this.sys.forEach(S => { S.mat.uniforms.uScale.value = sc; S.mat.uniforms.uAspect.value = w / Math.max(1, h); });
    }
    this.updateParticles(dt);
    this.updateItems(dt);
    this.lights.forEach(L => {
      if (L.t <= 0) { L.l.intensity = 0; return; }
      L.t -= dt;
      L.l.intensity = L.i0 * Math.max(0, L.t / L.max);
    });
    /* 太慢就自動省電:連續 2 秒每格超過 28ms */
    const P = this._perf;
    P.t += dt; P.n++;
    if (P.t >= 2) {
      const avg = P.t / P.n;
      /* 太慢就往下降一檔(高 → 中 → 低),一局最多降兩次;已經是低檔就維持 */
      if (avg > 0.028 && this.tier !== 'low') { this._autoDrops = (this._autoDrops || 0) + 1; this.setTier(this.tier === 'high' ? 'mid' : 'low', true); }
      P.t = 0; P.n = 0;
    }
  }
};

/* 特效只是畫面:任何一個出錯都不能讓遊戲卡住,所以引擎會呼叫的入口都包一層 */
['castMark', 'hit', 'death', 'bullet', 'trail', 'bulletEnd', 'zoneTick', 'spike', 'update', 'puff', 'shock', 'zap', 'slash'].forEach(k => {
  const f = ArcVfx[k];
  ArcVfx[k] = function () {
    try { return f.apply(this, arguments); }
    catch (e) { if (!this._warned) { this._warned = true; console.warn('vfx', k, e); } }
  };
});
