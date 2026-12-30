/* ============================================
   卡牌收藏 · 電影式抽卡演出 CardCine(3.81.0 起)
   ────────────────────────────────────────────
   使用者 2026-12-30「星藏」規格第三節:進入主題世界 → 鏡頭穿越 → 主題能量聚集 →
   依實際結果的稀有度演出 → 多層光影爆發 → 卡牌降臨揭曉;不同主題要有不同運鏡、
   核心物件、節奏與構圖,不是共用一套換顏色。品質底線是使用者給的星藏 DEMO。

   結果早就由伺服器決定(09-cards.js 的 draw),這裡只是把它演出來,不碰點數與收藏。

   畫法(three.js r147,PetRoom.loadThree 晚載入):
   · 背景:主題場景圖(CardTheme.sceneUrl)畫在全螢幕的四邊形上,著色器做「2.5D 鏡頭」:
     依畫面位置估一個深度(底下的台座與兩側柱子近、中間的城與天空遠),推鏡頭時近的動得多,
     有空間層次;另外有放射模糊(穿越)、調色、暗角、閃白、神話的裂光、隱藏卡的訊號干擾。
   · 前景:同一個場景裡的特效層(透視相機,跟背景的鏡頭一起動):
     粒子池(加色與一般兩種混合)、核心物件(畫在畫布上的貼圖:十二時辰天盤、漩渦棒棒糖、
     天燈與煙火彈)、衝擊環、光柱。貼圖第一次用時在畫布上畫一次,之後都用同一張。
   · 三檔畫質(和地下城同一個 arc-gfx):解析度、粒子數、模糊取樣、深度疊代次數。
     前 20 幀平均太慢(> 28ms)自動降一檔。
   · 不會卡住:WebGL 拿不到、場景圖載不到、任何一幀丟錯 → 直接 onLand(回到 3.33 的發牌),
     09-cards.js 另外有保險計時。

   用法(09-cards.js 的 beam):
     CardCine.play({ layer, pack, best, count, chain, cols, gfx, onStep, onLand })
       → 回傳 ctl:ctl.skip()(馬上結束演出、轉成待機背景)、ctl.idle()、ctl.pulse(tier)(特寫亮起來時在卡後面爆一下)、
         ctl.dispose()。onStep(i) 每升一階叫一次(聲音、微震),onLand() 演出結束。
   驗收台(js/arcade/09g-cards-bench.js)用同一支程式,指定卡包、等級、單抽十連、慢動作、逐段。
============================================ */

const CardCine = (() => {
  const TAU = Math.PI * 2;
  const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, x) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const easeIn = t => t * t * t;
  const easeOut = t => 1 - (1 - t) ** 3;
  const elastic = t => t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2 ** (-9 * t) * Math.sin((t * 9 - 0.75) * TAU / 3) * 0.9;
  const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  const hex = c => { const n = parseInt(String(c).replace('#', '').slice(0, 6), 16) || 0xffffff; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

  const Q = {
    low:  { dpr: 1,    scale: 0.8, n: 0.35, blur: 0,  depth: 1, ambient: 0.4 },
    mid:  { dpr: 1.25, scale: 1,   n: 0.65, blur: 6,  depth: 2, ambient: 0.7 },
    high: { dpr: 1.6,  scale: 1,   n: 1,    blur: 12, depth: 3, ambient: 1 }
  };

  /* ---------- 每個主題的鏡頭與構圖(圖的座標:圖高 = 1,中心 0,往右往上是正) ----------
     gate:穿越的目標(天門、城堡大門、港口天空);podium:台座上方,核心物件出現的位置。
     shots:每一段的鏡頭(zoom 推近、cam 位移、roll 旋轉),在 timeline() 裡內插。 */
  const STYLE = {
    /* flashK:爆發閃白的強度。亮的場景(糖果)要少一點,才不會整片白掉 */
    zodiac: {
      gate: [0, 0.27], podium: [0, -0.16], tint: [1.0, 0.97, 0.86],
      title: '天門開', flashK: 0.75,
      depth: [0.62, 0.36], // 地平線高度、兩側柱子範圍
      start: { zoom: 1.04, cam: [0, 0.22], roll: 0 },       // 從雲上往下降
      settle: { zoom: 1.10, cam: [0, 0.02], roll: 0 },
      dive: { zoom: 3.6, roll: 0 },
      stage: { zoom: 1.32, cam: [0, -0.04], roll: 0 },
      ease: 'smooth'
    },
    candy: {
      gate: [0, 0.18], podium: [0, -0.18], tint: [1.04, 0.95, 1.02],
      title: '甜點城堡開門囉', flashK: 0.5,
      depth: [0.6, 0.38],
      start: { zoom: 1.12, cam: [-0.22, -0.05], roll: -0.07 },   // 從左邊盪進來
      settle: { zoom: 1.12, cam: [0, 0.0], roll: 0 },
      dive: { zoom: 3.2, roll: 0.42 },                           // 轉著衝進城堡
      stage: { zoom: 1.28, cam: [0, -0.05], roll: 0 },
      ease: 'bounce'
    },
    fireworks: {
      gate: [0.12, 0.36], podium: [0, -0.14], tint: [1.02, 0.94, 0.98],
      title: '點燈 · 放煙火', flashK: 1,
      depth: [0.58, 0.4],
      start: { zoom: 1.18, cam: [0.02, -0.2], roll: 0.01 },      // 從水面往上仰
      settle: { zoom: 1.14, cam: [0.03, 0.05], roll: 0 },
      dive: { zoom: 2.5, roll: -0.04 },                          // 跟著火箭往夜空衝
      stage: { zoom: 1.22, cam: [0, 0.06], roll: 0 },
      ease: 'smooth'
    }
  };

  /* ---------- 背景著色器 ---------- */
  const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const FRAG = (blurN, depthIt) => `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D map; uniform float texA, viewA, zoom, roll, par, blur, bright, sat, flash, vig, time, rift, glitch, hasMap, horizon, sideK;
    uniform vec2 cam, focus, blurC; uniform vec3 tint, flashC, riftC;
    float depthAt(vec2 uv){
      float y = uv.y, ax = abs(uv.x - 0.5);
      float d = smoothstep(0.02, horizon, y);
      d = mix(d, 1.0, smoothstep(horizon, horizon + 0.28, y) * 0.5 + 0.0);
      float side = smoothstep(sideK - 0.08, sideK + 0.1, ax) * (1.0 - smoothstep(0.72, 0.96, y));
      return min(d, mix(1.0, 0.06, side));
    }
    vec2 toUv(vec2 p, float d){
      float k = max(viewA / texA, 1.0);
      float z = zoom * (1.0 + (zoom - 1.0) * (1.0 - d) * 0.35);       // 推鏡頭:近的放大得多
      vec2 q = p / (k * z) + focus + cam * (0.55 + (1.0 - d) * par);    // 平移:近的動得多
      return vec2(q.x / texA + 0.5, q.y + 0.5);
    }
    vec2 frameUv(vec2 sp){
      vec2 p = sp - 0.5; p.x *= viewA;
      float c = cos(roll), s = sin(roll); p = mat2(c, -s, s, c) * p;
      vec2 uv = toUv(p, 0.5);
      for (int i = 0; i < ${depthIt}; i++) uv = toUv(p, depthAt(uv));
      return uv;
    }
    vec3 tap(vec2 uv){
      uv = clamp(uv, vec2(0.001), vec2(0.999));
      return texture2D(map, uv).rgb;
    }
    void main(){
      vec2 sp = vUv;
      if (glitch > 0.0) {
        float row = floor(sp.y * 38.0 + floor(time * 24.0));
        float n = fract(sin(row * 91.7) * 4375.5);
        sp.x += (n - 0.5) * 0.08 * glitch * step(0.55, n);
      }
      vec2 uv = frameUv(sp);
      vec3 col = tap(uv);
      ${blurN > 0 ? `
      if (blur > 0.001) {
        vec2 bc = frameUv(blurC); vec3 acc = col; float w = 1.0;
        for (int i = 1; i <= ${blurN}; i++) {
          float t = float(i) / float(${blurN});
          acc += tap(mix(uv, bc, t * blur * 0.22)) * (1.0 - t * 0.5); w += 1.0 - t * 0.5;
        }
        col = acc / w;
      }` : ''}
      if (glitch > 0.0) { col.r = tap(uv + vec2(0.006 * glitch, 0.0)).r; col.b = tap(uv - vec2(0.006 * glitch, 0.0)).b; }
      if (hasMap < 0.5) col = vec3(0.05, 0.06, 0.1);
      col *= tint;
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, sat);
      col += pow(max(col - 0.62, 0.0), vec3(2.0)) * 1.6;               // 亮的地方再亮一點(像泛光)
      col *= bright;
      vec2 vp = vUv - 0.5; vp.x *= viewA * 0.8;
      col *= 1.0 - vig * smoothstep(0.35, 0.95, length(vp));
      if (rift > 0.0) {
        float x = (vUv.x - 0.5) * viewA, open = rift;
        float wob = sin(vUv.y * 40.0 + time * 9.0) * 0.004 + sin(vUv.y * 13.0 - time * 3.0) * 0.006;
        float core = exp(-abs(x + wob) / (0.004 + 0.05 * open));
        col = mix(col, col * 0.25, open * 0.75) + riftC * core * (0.6 + open * 2.4) + vec3(1.0) * pow(core, 4.0) * open;
      }
      col = mix(col, flashC, clamp(flash, 0.0, 1.0));
      gl_FragColor = vec4(col, 1.0);
    }`;

  /* ---------- 粒子:一個池子一種混合方式,位置與大小每幀在 CPU 算 ---------- */
  const PVERT = `
    attribute float size; attribute vec4 rgba; attribute float tex; attribute float rot;
    varying vec4 vC; varying float vT; varying float vR;
    uniform float px;
    void main(){
      vC = rgba; vT = tex; vR = rot;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = size * px / max(0.1, -mv.z);
      gl_Position = projectionMatrix * mv;
    }`;
  const PFRAG = `
    uniform sampler2D atlas; varying vec4 vC; varying float vT; varying float vR;
    void main(){
      vec2 p = gl_PointCoord - 0.5; float c = cos(vR), s = sin(vR); p = mat2(c, -s, s, c) * p + 0.5;
      if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) discard;     // 轉過的方塊角落不取隔壁格
      p = clamp(p, 0.02, 0.98);
      float t = floor(vT + 0.5); vec2 cell = vec2(mod(t, 4.0), 2.0 - floor(t / 4.0));
      vec4 tx = texture2D(atlas, (cell + vec2(p.x, 1.0 - p.y)) * vec2(0.25, 1.0 / 3.0));
      gl_FragColor = vec4(vC.rgb * tx.rgb, tx.a * vC.a);
      if (gl_FragColor.a < 0.003) discard;
    }`;

  class Pool {
    constructor(T, max, atlas, additive) {
      this.max = max; this.n = 0;
      this.p = new Float32Array(max * 3); this.s = new Float32Array(max); this.c = new Float32Array(max * 4);
      this.t = new Float32Array(max); this.r = new Float32Array(max);
      this.list = [];
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('size', new T.BufferAttribute(this.s, 1).setUsage(T.DynamicDrawUsage));
      g.setAttribute('rgba', new T.BufferAttribute(this.c, 4).setUsage(T.DynamicDrawUsage));
      g.setAttribute('tex', new T.BufferAttribute(this.t, 1).setUsage(T.DynamicDrawUsage));
      g.setAttribute('rot', new T.BufferAttribute(this.r, 1).setUsage(T.DynamicDrawUsage));
      this.mat = new T.ShaderMaterial({
        uniforms: { atlas: { value: atlas }, px: { value: 300 } }, vertexShader: PVERT, fragmentShader: PFRAG,
        transparent: true, depthWrite: false, depthTest: false,
        blending: additive ? T.AdditiveBlending : T.NormalBlending
      });
      this.pts = new T.Points(g, this.mat); this.pts.frustumCulled = false;
      this.g = g;
    }
    add(o) {
      if (this.list.length >= this.max) return null;
      const q = Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ax: 0, ay: 0, az: 0, drag: 0, life: 1, age: 0,
        s0: 0.3, s1: 0.3, col: [1, 1, 1], col1: null, a: 1, fin: 0.1, fout: 0.4, tex: 0, rot: 0, spin: 0, flick: 0, fn: null }, o);
      this.list.push(q); return q;
    }
    step(dt) {
      const L = this.list; let w = 0;
      for (let i = 0; i < L.length; i++) {
        const q = L[i]; q.age += dt;
        if (q.age >= q.life) continue;
        if (q.fn) q.fn(q, dt);
        const k = q.drag ? Math.exp(-q.drag * dt) : 1;
        q.vx = (q.vx + q.ax * dt) * k; q.vy = (q.vy + q.ay * dt) * k; q.vz = (q.vz + q.az * dt) * k;
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rot += q.spin * dt;
        L[w++] = q;
      }
      L.length = w;
      const n = Math.min(w, this.max);
      for (let i = 0; i < n; i++) {
        const q = L[i], u = q.age / q.life;
        let a = q.a * cl(u / Math.max(0.001, q.fin)) * cl((1 - u) / Math.max(0.001, q.fout));
        if (q.flick) a *= 1 - q.flick * (0.5 + 0.5 * Math.sin(q.age * 40 + i * 7.3));
        const c = q.col1 ? [lerp(q.col[0], q.col1[0], u), lerp(q.col[1], q.col1[1], u), lerp(q.col[2], q.col1[2], u)] : q.col;
        this.p[i * 3] = q.x; this.p[i * 3 + 1] = q.y; this.p[i * 3 + 2] = q.z;
        this.s[i] = lerp(q.s0, q.s1, u);
        this.c[i * 4] = c[0]; this.c[i * 4 + 1] = c[1]; this.c[i * 4 + 2] = c[2]; this.c[i * 4 + 3] = a;
        this.t[i] = q.tex; this.r[i] = q.rot;
      }
      this.g.setDrawRange(0, n);
      ['position', 'size', 'rgba', 'tex', 'rot'].forEach(k => { this.g.attributes[k].needsUpdate = true; });
    }
    clear() { this.list.length = 0; this.g.setDrawRange(0, 0); }
    dispose() { this.g.dispose(); this.mat.dispose(); }
  }

  /* ---------- 貼圖(畫布畫一次,之後共用) ---------- */
  const TEX = {};
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  /* 粒子圖集 4×3:0 柔光、1 十字星芒、2 細環、3 雲絲、4 彩色糖粒、5 糖晶、6 星星糖、7 火星、8 天燈 */
  function atlasCanvas() {
    const S = 256, c = canvas(S * 4, S * 3), g = c.getContext('2d');
    const cell = (i, fn) => {     // 每一格都剪在自己的框裡,畫出界不會漏到隔壁格(漏過去會變成方塊)
      const x = (i % 4) * S, y = Math.floor(i / 4) * S;
      g.save(); g.beginPath(); g.rect(x + 2, y + 2, S - 4, S - 4); g.clip(); g.translate(x + S / 2, y + S / 2); fn(g); g.restore();
    };
    const rad = (r, stops) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([o, col]) => gr.addColorStop(o, col)); return gr; };
    cell(0, g => { g.fillStyle = rad(128, [[0, 'rgba(255,255,255,1)'], [0.18, 'rgba(255,255,255,.62)'], [0.45, 'rgba(255,255,255,.16)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-128, -128, 256, 256); });
    cell(1, g => {
      g.fillStyle = rad(70, [[0, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-128, -128, 256, 256);
      g.globalCompositeOperation = 'lighter';
      [[0, 120, 7], [Math.PI / 2, 120, 7], [Math.PI / 4, 62, 4], [-Math.PI / 4, 62, 4]].forEach(([a, len, w]) => {
        g.save(); g.rotate(a);
        const gr = g.createLinearGradient(-len, 0, len, 0);
        gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(-len, 0); g.quadraticCurveTo(0, -w, len, 0); g.quadraticCurveTo(0, w, -len, 0); g.fill(); g.restore();
      });
      g.fillStyle = rad(18, [[0, '#fff'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-20, -20, 40, 40);
    });
    cell(2, g => { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 7; g.shadowColor = '#fff'; g.shadowBlur = 18; g.beginPath(); g.arc(0, 0, 104, 0, TAU); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.stroke(); });
    cell(3, g => {
      for (let i = 0; i < 26; i++) {
        const a = rnd(i, 1) * TAU, d = rnd(i, 2) * 60, r = 30 + rnd(i, 3) * 50;
        g.fillStyle = rad(r, [[0, `rgba(255,255,255,${0.16 + rnd(i, 4) * 0.12})`], [1, 'rgba(255,255,255,0)']]);
        g.save(); g.translate(Math.cos(a) * d * 1.4, Math.sin(a) * d * 0.6); g.fillRect(-r, -r, r * 2, r * 2); g.restore();
      }
    });
    cell(4, g => {   // 彩色糖粒:圓角膠囊 + 亮面
      g.rotate(0.4);
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(-70, -26, 140, 52, 26) : g.rect(-70, -26, 140, 52); g.fill();
      g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.roundRect ? g.roundRect(-70, 4, 140, 22, 12) : g.rect(-70, 4, 140, 22); g.fill();
      g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(-26, -12, 30, 6, 0, 0, TAU); g.fill();
    });
    cell(5, g => {   // 糖晶:六角切面
      const R = 96, pts = Array.from({ length: 6 }, (_, i) => [Math.cos(i / 6 * TAU) * R, Math.sin(i / 6 * TAU) * R * 1.15]);
      for (let i = 0; i < 6; i++) {
        const a = pts[i], b = pts[(i + 1) % 6], l = 0.55 + 0.45 * Math.cos(i * 1.7 + 1);
        g.fillStyle = `rgba(${Math.round(200 + 55 * l)},${Math.round(200 + 55 * l)},${Math.round(210 + 45 * l)},.92)`;
        g.beginPath(); g.moveTo(0, 0); g.lineTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.closePath(); g.fill();
      }
      g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(-30, -40, 22, 8, -0.6, 0, TAU); g.fill();
    });
    cell(6, g => {   // 五角星糖
      g.fillStyle = '#fff'; g.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 44 : 104, a = i / 10 * TAU - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.closePath(); g.lineJoin = 'round'; g.lineWidth = 18; g.strokeStyle = '#fff'; g.stroke(); g.fill();
      g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(104, -30); g.lineTo(60, 80); g.closePath(); g.fill();
    });
    cell(7, g => { g.fillStyle = rad(40, [[0, '#fff'], [0.35, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-40, -40, 80, 80); g.fillStyle = rad(128, [[0, 'rgba(255,255,255,.25)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(-128, -128, 256, 256); });
    cell(8, g => { g.drawImage(lanternTex(), -128, -128); });
    return c;
  }

  /* 十二時辰天盤:外圈十二地支與生肖、刻度、祥雲紋,內圈玉盤與龍珠 */
  function zodiacDial() {
    const S = 1024, c = canvas(S, S), g = c.getContext('2d'), R = S / 2;
    g.translate(R, R);
    const BR = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
    const AN = ['鼠', '牛', '虎', '兔', '龍', '蛇', '馬', '羊', '猴', '雞', '狗', '豬'];
    const gold = (r0, r1) => { const gr = g.createLinearGradient(-r1, -r1, r1, r1); gr.addColorStop(0, '#fff4c4'); gr.addColorStop(0.35, '#e7b85c'); gr.addColorStop(0.55, '#fff0b0'); gr.addColorStop(0.8, '#b8822f'); gr.addColorStop(1, '#f6d98a'); return gr; };
    const ring = (r, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
    // 外框:金色寬環
    g.shadowColor = 'rgba(255,220,140,.9)'; g.shadowBlur = 24;
    ring(492, 10, gold(480, 500)); g.shadowBlur = 0;
    ring(470, 3, '#f3d27a'); ring(372, 4, gold(360, 380)); ring(356, 2, '#f3d27a');
    // 十二格的底:深玉綠
    g.fillStyle = 'rgba(12,58,52,.82)'; g.beginPath(); g.arc(0, 0, 468, 0, TAU); g.arc(0, 0, 374, 0, TAU, true); g.fill();
    // 刻度
    for (let i = 0; i < 120; i++) {
      const a = i / 120 * TAU, big = i % 10 === 0, r0 = big ? 470 : 478, r1 = 490;
      g.strokeStyle = big ? '#fff1c2' : 'rgba(243,210,122,.75)'; g.lineWidth = big ? 4 : 1.6;
      g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke();
    }
    // 十二格分隔線與字
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU - Math.PI / 2, a2 = a + TAU / 24;
      g.strokeStyle = 'rgba(243,210,122,.9)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(Math.cos(a - TAU / 24) * 374, Math.sin(a - TAU / 24) * 374); g.lineTo(Math.cos(a - TAU / 24) * 468, Math.sin(a - TAU / 24) * 468); g.stroke();
      g.save(); g.rotate(a + Math.PI / 2);
      g.fillStyle = '#fff3cf'; g.shadowColor = 'rgba(255,214,120,.95)'; g.shadowBlur = 14;
      g.font = '700 64px "Noto Serif TC","Songti TC","PMingLiU",serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(BR[i], 0, -436 + 30);
      g.font = '600 30px "Noto Serif TC","Songti TC","PMingLiU",serif'; g.fillStyle = '#9fe6cf'; g.shadowBlur = 8;
      g.fillText(AN[i], 0, -386 + 8);
      g.restore();
      // 小圓珠
      g.fillStyle = '#f6dc90'; g.beginPath(); g.arc(Math.cos(a2) * 482, Math.sin(a2) * 482, 6, 0, TAU); g.fill();
    }
    // 中圈:祥雲紋
    g.strokeStyle = 'rgba(243,210,122,.85)'; g.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      g.save(); g.rotate(i / 8 * TAU); g.translate(0, -300);
      g.beginPath(); g.arc(-24, 0, 22, Math.PI * 0.1, Math.PI * 1.6); g.stroke();
      g.beginPath(); g.arc(18, 4, 16, Math.PI * 1.2, Math.PI * 2.6); g.stroke();
      g.beginPath(); g.moveTo(-46, 6); g.quadraticCurveTo(0, 30, 44, 10); g.stroke();
      g.restore();
    }
    ring(246, 3, '#f3d27a'); ring(236, 1.5, 'rgba(243,210,122,.7)');
    // 內圈玉盤
    const jade = g.createRadialGradient(-60, -70, 20, 0, 0, 234);
    jade.addColorStop(0, '#d9fff0'); jade.addColorStop(0.35, '#6cc9ab'); jade.addColorStop(0.8, '#1d6a5a'); jade.addColorStop(1, '#0f3f37');
    g.fillStyle = jade; g.beginPath(); g.arc(0, 0, 232, 0, TAU); g.fill();
    // 八道光芒刻線
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU; g.strokeStyle = i % 3 ? 'rgba(255,255,255,.18)' : 'rgba(255,240,190,.55)'; g.lineWidth = i % 3 ? 1.5 : 3;
      g.beginPath(); g.moveTo(Math.cos(a) * 120, Math.sin(a) * 120); g.lineTo(Math.cos(a) * 226, Math.sin(a) * 226); g.stroke();
    }
    ring(118, 4, gold(110, 120));
    // 龍珠
    const pearl = g.createRadialGradient(-30, -36, 6, 0, 0, 112);
    pearl.addColorStop(0, '#ffffff'); pearl.addColorStop(0.3, '#fff3c6'); pearl.addColorStop(0.75, '#f0c25a'); pearl.addColorStop(1, '#b07b22');
    g.fillStyle = pearl; g.beginPath(); g.arc(0, 0, 108, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-36, -44, 30, 14, -0.6, 0, TAU); g.fill();
    return c;
  }

  /* 外圈的光環(另一張,反方向轉):符紋 + 尖角 */
  function zodiacHalo() {
    const S = 1024, c = canvas(S, S), g = c.getContext('2d'), R = S / 2;
    g.translate(R, R);
    g.strokeStyle = 'rgba(255,233,170,.95)'; g.shadowColor = 'rgba(255,214,120,1)'; g.shadowBlur = 20;
    g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 500, 0, TAU); g.stroke();
    g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, 484, 0, TAU); g.stroke();
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * TAU; g.save(); g.rotate(a);
      g.fillStyle = i % 2 ? 'rgba(159,230,207,.9)' : 'rgba(255,240,190,.95)';
      g.beginPath(); g.moveTo(0, -506); g.lineTo(9, -486); g.lineTo(0, -470); g.lineTo(-9, -486); g.closePath(); g.fill();
      g.restore();
    }
    g.font = '600 22px serif'; g.fillStyle = 'rgba(255,240,200,.75)'; g.shadowBlur = 6;
    const TXT = '甲乙丙丁戊己庚辛壬癸';
    for (let i = 0; i < 60; i++) { g.save(); g.rotate(i / 60 * TAU); g.textAlign = 'center'; g.fillText(TXT[i % 10], 0, -456); g.restore(); }
    return c;
  }

  /* 漩渦棒棒糖:粉、白、薄荷綠的螺旋糖面 + 亮面 + 糖粉點 */
  function candySwirl() {
    const S = 1024, c = canvas(S, S), g = c.getContext('2d'), R = 480;
    g.translate(S / 2, S / 2);
    g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
    const cols = ['#ff7fb6', '#fff6fb', '#8fe8dc', '#fff6fb', '#ffb3d9', '#fff6fb'];
    const arms = 6;
    for (let k = 0; k < arms; k++) {
      g.fillStyle = cols[k % cols.length];
      g.beginPath(); g.moveTo(0, 0);
      for (let t = 0; t <= 1.0001; t += 0.01) { const r = t * R * 1.05, a = k / arms * TAU + t * 5.2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      for (let t = 1; t >= 0; t -= 0.01) { const r = t * R * 1.05, a = (k + 1) / arms * TAU + t * 5.2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.closePath(); g.fill();
    }
    // 立體:中間亮、邊緣暗
    const sh = g.createRadialGradient(-120, -150, 40, 0, 0, R);
    sh.addColorStop(0, 'rgba(255,255,255,.55)'); sh.addColorStop(0.45, 'rgba(255,255,255,.05)'); sh.addColorStop(0.85, 'rgba(120,20,80,.12)'); sh.addColorStop(1, 'rgba(90,10,60,.38)');
    g.fillStyle = sh; g.fillRect(-R, -R, R * 2, R * 2);
    for (let i = 0; i < 260; i++) {
      const a = rnd(i, 7) * TAU, r = Math.sqrt(rnd(i, 8)) * R * 0.96;
      g.fillStyle = `rgba(255,255,255,${0.35 + rnd(i, 9) * 0.6})`; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, 1.5 + rnd(i, 10) * 3, 0, TAU); g.fill();
    }
    g.restore();
    // 糖衣邊與大片反光
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 14; g.beginPath(); g.arc(0, 0, R - 6, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(255,150,200,.8)'; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, R + 6, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(-170, -220, 150, 46, -0.7, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(210, 170, 70, 20, -0.7, 0, TAU); g.fill();
    return c;
  }

  /* 拐杖糖條紋光環(轉的時候像糖果做的環) */
  function candyRing() {
    const S = 1024, c = canvas(S, S), g = c.getContext('2d');
    g.translate(S / 2, S / 2);
    const R = 470, w = 26;
    for (let i = 0; i < 72; i++) {
      const a0 = i / 72 * TAU, a1 = (i + 1) / 72 * TAU;
      g.strokeStyle = i % 2 ? '#ff6fa8' : '#ffffff'; g.lineWidth = w;
      g.beginPath(); g.arc(0, 0, R, a0, a1 + 0.002); g.stroke();
    }
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, R - 8, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(160,30,90,.35)'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, R + 9, 0, TAU); g.stroke();
    // 一圈愛心形的小星點
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU; g.save(); g.rotate(a); g.translate(0, -R + 70);
      g.fillStyle = i % 2 ? '#8fe8dc' : '#ffe9a4'; g.beginPath();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? 7 : 17, b = k / 10 * TAU - Math.PI / 2; g.lineTo(Math.cos(b) * r, Math.sin(b) * r); }
      g.closePath(); g.fill(); g.restore();
    }
    return c;
  }

  /* 天燈:暖紙燈 + 竹骨線 + 底下的火光(遠景一盞一盞往上飄) */
  function lanternTex() {
    const c = canvas(256, 256), g = c.getContext('2d');
    g.translate(128, 128);
    const halo = g.createRadialGradient(0, 10, 10, 0, 10, 126);
    halo.addColorStop(0, 'rgba(255,190,110,.55)'); halo.addColorStop(1, 'rgba(255,140,60,0)');
    g.fillStyle = halo; g.fillRect(-128, -128, 256, 256);
    const body = g.createLinearGradient(0, -70, 0, 70);
    body.addColorStop(0, '#ffd9a0'); body.addColorStop(0.55, '#ff9a4a'); body.addColorStop(1, '#e2552e');
    g.fillStyle = body; g.beginPath();
    g.moveTo(-38, -70); g.quadraticCurveTo(0, -84, 38, -70); g.lineTo(46, 52); g.quadraticCurveTo(0, 66, -46, 52); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(140,50,20,.45)'; g.lineWidth = 2;
    [-22, 0, 22].forEach(x => { g.beginPath(); g.moveTo(x * 0.85, -76); g.lineTo(x * 1.05, 60); g.stroke(); });
    g.fillStyle = 'rgba(255,255,230,.95)'; g.beginPath(); g.ellipse(0, 58, 14, 7, 0, 0, TAU); g.fill();
    return c;
  }

  function texOf(T, key, make, opt) {
    if (TEX[key]) return TEX[key];
    const t = new T.CanvasTexture(make());
    t.anisotropy = 2; if (opt && opt.mip === false) { t.generateMipmaps = false; t.minFilter = T.LinearFilter; }
    t.needsUpdate = true;
    TEX[key] = t; return t;
  }

  /* ---------- 共用:渲染器(整個網頁只建一個,iPad 上反覆建會吃光繪圖記憶體) ---------- */
  let R = null, lost = false;
  function renderer(T) {
    if (R && !lost) return R;
    const cv = document.createElement('canvas');
    cv.className = 'cg-cine';
    cv.setAttribute('aria-hidden', 'true');
    let r;
    try { r = new T.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance' }); }
    catch (e) { return null; }
    if (!r || !r.getContext()) return null;
    r.setClearColor(0x000000, 1);
    r.autoClear = false;
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
    lost = false; R = r;
    return r;
  }

  /* 場景圖:每包載一次;載不到就回 null(不演電影,回到原本的光束) */
  const SCENES = new Map();
  function sceneTex(T, url) {
    if (!url) return Promise.resolve(null);
    if (SCENES.has(url)) return SCENES.get(url);
    const p = new Promise(res => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => {
        const t = new T.Texture(img); t.needsUpdate = true;
        t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = 4;
        t.userData = { aspect: img.naturalWidth / Math.max(1, img.naturalHeight) };
        res(t);
      };
      img.onerror = () => { SCENES.delete(url); res(null); };
      img.src = url;
    });
    SCENES.set(url, p);
    return p;
  }

  /* 這一包現在能不能演(three.js、場景圖都到了) */
  function ready(pack) {
    if (typeof THREE === 'undefined' || typeof CardTheme === 'undefined') return false;
    const th = CardTheme.of(pack);
    if (!th.cine || !STYLE[th.cine]) return false;
    const p = SCENES.get(CardTheme.sceneUrl(pack));
    return !!(p && p._done);
  }

  /* ---------- 演出 ---------- */
  function play(o) {
    const T = THREE, th = CardTheme.of(o.pack), st = STYLE[th.cine];
    const r = renderer(T);
    if (!r) throw new Error('no-webgl');
    const scenePromise = SCENES.get(CardTheme.sceneUrl(o.pack));
    const map = scenePromise && scenePromise._tex;
    if (!map) throw new Error('no-scene');

    let gfx = o.gfx || 'mid', q = Q[gfx];
    const host = o.layer;
    const cv = r.domElement;
    host.insertBefore(cv, host.firstChild);
    const view = { W: 0, H: 0, A: 1 };

    /* 背景四邊形 */
    const mkBg = () => new T.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG(q.blur, q.depth), depthTest: false, depthWrite: false,
      uniforms: {
        map: { value: map }, texA: { value: (map.userData && map.userData.aspect) || 2 }, viewA: { value: 1 },
        zoom: { value: 1 }, roll: { value: 0 }, par: { value: 0.55 }, cam: { value: new T.Vector2() }, focus: { value: new T.Vector2() },
        blur: { value: 0 }, blurC: { value: new T.Vector2(0.5, 0.5) }, bright: { value: 0 }, sat: { value: 1.05 },
        tint: { value: new T.Vector3(...st.tint) }, flash: { value: 0 }, flashC: { value: new T.Vector3(1, 1, 1) }, vig: { value: 0.55 },
        time: { value: 0 }, rift: { value: 0 }, riftC: { value: new T.Vector3(1, 0.5, 0.25) }, glitch: { value: 0 }, hasMap: { value: 1 },
        horizon: { value: st.depth[0] }, sideK: { value: st.depth[1] }
      }
    });
    let bgMat = mkBg();
    const bgScene = new T.Scene(), bgCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2), bgMat); quad.frustumCulled = false; bgScene.add(quad);
    const U = () => bgMat.uniforms;

    /* 特效層 */
    const fx = new T.Scene();
    const cam = new T.PerspectiveCamera(40, 1, 0.1, 100); cam.position.set(0, 0, 10);
    const atlas = texOf(T, 'atlas', atlasCanvas, { mip: false });
    const add = new Pool(T, Math.round(2600 * q.n) + 200, atlas, true);
    const norm = new Pool(T, Math.round(900 * q.n) + 100, atlas, false);
    fx.add(norm.pts); fx.add(add.pts);
    const HH = Math.tan(20 * Math.PI / 180) * 10;     // z = 0 時,畫面半高的世界單位
    const toWorld = (sx, sy) => [(sx - 0.5) * 2 * HH * view.A, (0.5 - sy) * 2 * HH];

    /* 圖上一點 → 畫面上的位置(跟著色器同一個算法,忽略深度;給核心物件對準台座用) */
    const imgToScreen = (ix, iy, v) => {
      const k = Math.max(view.A / U().texA.value, 1);
      const z = v.zoom * (1 + (v.zoom - 1) * 0.5 * 0.35);
      let px = (ix - v.fx - v.cx * (0.55 + 0.5 * 0.55)) * k * z, py = (iy - v.fy - v.cy * (0.55 + 0.5 * 0.55)) * k * z;
      const c = Math.cos(-v.roll), s = Math.sin(-v.roll);
      const rx = px * c - py * s, ry = px * s + py * c;
      return [rx / view.A + 0.5, 0.5 - ry];
    };

    /* 核心物件(平面 + 畫布貼圖) */
    const mkPlane = (tex, size, additive, opacity) => {
      const m = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, opacity: opacity == null ? 1 : opacity,
        blending: additive ? T.AdditiveBlending : T.NormalBlending });
      const mesh = new T.Mesh(new T.PlaneGeometry(size, size), m); mesh.frustumCulled = false; mesh.visible = false;
      fx.add(mesh); return mesh;
    };
    const core = new T.Group(); fx.add(core);
    const parts = {};
    if (th.cine === 'zodiac') {
      parts.dial = mkPlane(texOf(T, 'zdial', zodiacDial), 4.2, false); core.add(parts.dial);
      parts.halo = mkPlane(texOf(T, 'zhalo', zodiacHalo), 5.6, true, 0.85); core.add(parts.halo);
      parts.glowDisc = mkPlane(atlasCell(T, 0), 7.5, true, 0.6); core.add(parts.glowDisc);
    } else if (th.cine === 'candy') {
      parts.swirl = mkPlane(texOf(T, 'cswirl', candySwirl), 3.6, false); core.add(parts.swirl);
      parts.ring = mkPlane(texOf(T, 'cring', candyRing), 5.0, false); core.add(parts.ring);
      parts.glowDisc = mkPlane(atlasCell(T, 0), 7, true, 0.5); core.add(parts.glowDisc);
    } else {
      parts.shell = mkPlane(atlasCell(T, 0), 2.2, true, 1); core.add(parts.shell);
      parts.glowDisc = mkPlane(atlasCell(T, 0), 8, true, 0.5); core.add(parts.glowDisc);
    }
    parts.glowDisc.renderOrder = -1;
    const shock = [];  // 衝擊環
    const ringTex = atlasCell(T, 2);
    const shockwave = (col, big) => {
      const m = mkPlane(ringTex, 1, true, 1); m.visible = true; m.material.color.setRGB(...col);
      m.position.copy(core.position); m.userData = { t: 0, big }; shock.push(m);
    };

    /* ---------- 時間軸 ---------- */
    const single = o.count === 1;
    const chain = o.chain || [0];
    const step = 0.42, bigHold = 0.32;
    const tEnter = single ? 0.9 : 1.3, tDive = single ? 1.25 : 1.6, tGather = single ? 1.3 : 1.6;
    const tRank = chain.length * step + (o.best >= 3 ? bigHold : 0) + (o.best >= 4 ? 0.45 : 0);
    const T0 = 0, T1 = T0 + tEnter, T2 = T1 + tDive, T3 = T2 + tGather, T4 = T3 + tRank, T5 = T4 + 1.05;
    const DUR = T5;
    const colOf = i => hex(o.cols[Math.min(i, o.cols.length - 1)] || '#ffffff');
    const glowC = hex(th.glow), accC = hex(th.accent);
    let fired = -1, burstDone = false, done = false, mode = 'play', t = 0, idleT = 0, speed = o.speed || 1, paused = false;
    const timers = [], cues = {};

    /* 這一段的鏡頭 */
    const shotAt = time => {
      const e = st.ease === 'bounce' ? elastic : easeOut;
      if (time < T1) {                                 // 1 進入主題世界
        const u = e(cl(time / tEnter));
        return { zoom: lerp(st.start.zoom, st.settle.zoom, u), cx: lerp(st.start.cam[0], st.settle.cam[0], u), cy: lerp(st.start.cam[1], st.settle.cam[1], u),
          roll: lerp(st.start.roll, st.settle.roll, u), fx: 0, fy: 0, blur: 0, bright: lerp(0.15, 1, sm(0, 0.55, time)) };
      }
      if (time < T2) {                                 // 2 穿越
        const u = easeIn(cl((time - T1) / tDive));
        return { zoom: lerp(st.settle.zoom, st.dive.zoom, u), cx: st.settle.cam[0] * (1 - u), cy: st.settle.cam[1] * (1 - u),
          roll: lerp(0, st.dive.roll, u), fx: st.gate[0] * u, fy: st.gate[1] * u, blur: u * 0.9, bright: 1 + u * 0.25 };
      }
      const g0 = cl((time - T2) / Math.max(0.01, T5 - T2));
      const z = lerp(st.stage.zoom, st.stage.zoom * 1.12, easeOut(g0));
      return { zoom: z, cx: st.stage.cam[0], cy: st.stage.cam[1], roll: 0, fx: st.podium[0] * 0.3, fy: st.podium[1] * 0.25,
        blur: lerp(0.5, 0, sm(T2, T2 + 0.35, time)), bright: 1 };
    };
    let shake = 0;

    /* ---------- 主題粒子 ---------- */
    const N = k => Math.max(1, Math.round(k * q.n));
    const corePos = new T.Vector3();
    function ambient(dt, level) {
      const rate = level * q.ambient;
      if (th.cine === 'zodiac') {
        if (Math.random() < 14 * rate * dt) add.add({ x: (Math.random() - 0.5) * 2 * HH * view.A * 1.2, y: -HH - 0.5, z: (Math.random() - 0.5) * 4, vy: 0.35 + Math.random() * 0.5, vx: (Math.random() - 0.5) * 0.2, life: 6, s0: 0.25, s1: 0.12, col: glowC, a: 0.8, tex: 7, flick: 0.4 });
        if (Math.random() < 2.2 * rate * dt) add.add({ x: -HH * view.A * 1.3, y: (Math.random() - 0.2) * HH, z: -2 - Math.random() * 3, vx: 0.6 + Math.random() * 0.4, life: 7, s0: 4, s1: 5, col: [1, 0.95, 0.85], a: 0.22, fin: 0.3, fout: 0.4, tex: 3, rot: Math.random() * 3 });
      } else if (th.cine === 'candy') {
        if (Math.random() < 10 * rate * dt) add.add({ x: (Math.random() - 0.5) * 2 * HH * view.A, y: (Math.random() - 0.5) * 2 * HH, z: (Math.random() - 0.5) * 3, vy: 0.1, life: 1.6, s0: 0.05, s1: 0.5, col: Math.random() < 0.5 ? [1, 0.85, 0.95] : [0.8, 1, 0.97], a: 0.9, fin: 0.4, fout: 0.6, tex: 1, rot: Math.random() * 3 });
        if (Math.random() < 3 * rate * dt) norm.add({ x: (Math.random() - 0.5) * 2 * HH * view.A, y: HH + 0.5, z: Math.random() * 2, vy: -0.6 - Math.random() * 0.5, vx: (Math.random() - 0.5) * 0.3, life: 8, s0: 0.22, s1: 0.22, col: pick(CANDY), a: 0.95, fin: 0.05, fout: 0.1, tex: 4, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 4 });
      } else {
        if (Math.random() < 1.4 * rate * dt) norm.add({ x: (Math.random() - 0.5) * 2 * HH * view.A * 1.1, y: -HH * 0.35 + Math.random() * HH * 0.3, z: -3 - Math.random() * 5, vy: 0.22 + Math.random() * 0.15, vx: (Math.random() - 0.5) * 0.08, life: 12, s0: 0.5, s1: 0.32, col: [1, 1, 1], a: 0.95, fin: 0.1, fout: 0.2, tex: 8, rot: 0 });
        if (Math.random() < 0.45 * rate * dt) firework(-HH * view.A * 0.9 + Math.random() * HH * view.A * 1.8, HH * (0.25 + Math.random() * 0.55), -6 - Math.random() * 4, pick(FW), N(70), 0.55);
      }
    }
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const CANDY = [[1, 0.55, 0.75], [0.56, 0.91, 0.86], [1, 0.91, 0.64], [0.74, 0.65, 1], [1, 1, 1], [1, 0.7, 0.5]];
    const FW = [[1, 0.72, 0.4], [1, 0.4, 0.5], [0.6, 0.85, 1], [1, 0.9, 0.55], [0.85, 0.55, 1]];

    /* 一發煙火:球形散開、受重力與阻力、尾端閃爍、顏色往暖色退 */
    function firework(x, y, z, col, n, scale, willow) {
      const s = scale || 1;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, b = Math.acos(2 * Math.random() - 1), v = (2.2 + Math.random() * 0.6) * s;
        add.add({ x, y, z, vx: Math.sin(b) * Math.cos(a) * v, vy: Math.sin(b) * Math.sin(a) * v, vz: Math.cos(b) * v * 0.4,
          ay: willow ? -0.9 : -1.4, drag: willow ? 0.9 : 1.6, life: willow ? 2.6 : 1.5 + Math.random() * 0.4, s0: 0.22 * s, s1: 0.05 * s,
          col, col1: willow ? [1, 0.6, 0.2] : [1, 0.85, 0.6], a: 1, fin: 0.02, fout: 0.55, tex: 7, flick: 0.35 });
      }
      add.add({ x, y, z, life: 0.5, s0: 2.4 * s, s1: 3.6 * s, col, a: 0.65, fin: 0.05, fout: 0.9, tex: 0 });
    }
    function rocket(x0, y0, x1, y1, z, col, dur, onPop) {
      const q2 = add.add({ x: x0, y: y0, z, life: dur, s0: 0.28, s1: 0.22, col: [1, 0.95, 0.8], a: 1, fin: 0.05, fout: 0.05, tex: 7,
        fn: (p, dt) => {
          const u = cl(p.age / dur), e = 1 - (1 - u) ** 2;
          p.x = lerp(x0, x1, e) + Math.sin(u * 9) * 0.05; p.y = lerp(y0, y1, e);
          if (Math.random() < 0.9) add.add({ x: p.x, y: p.y, z, vx: (Math.random() - 0.5) * 0.3, vy: -0.4 - Math.random() * 0.3, ay: -1, life: 0.6, s0: 0.14, s1: 0.02, col, col1: [1, 0.5, 0.2], a: 0.9, fin: 0.02, fout: 0.8, tex: 7, flick: 0.5 });
          if (u >= 0.999 && !p.popped) { p.popped = true; if (onPop) onPop(p.x, p.y); }
        } });
      if (!q2 && onPop) onPop(x1, y1);
    }

    /* 能量聚集:往核心收進來的流 */
    function gatherStream(dt, k, col) {
      const n = Math.random() < 60 * q.n * dt * k ? 1 : 0;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, d = 3.2 + Math.random() * 2.4, cx = corePos.x, cy = corePos.y;
        const sx = cx + Math.cos(a) * d * 1.3, sy = cy + Math.sin(a) * d;
        const swirl = th.cine === 'candy' ? 2.6 : th.cine === 'zodiac' ? 1.4 : 0;
        add.add({ x: sx, y: sy, z: 0.5, life: 0.95, s0: th.cine === 'zodiac' ? 0.7 : 0.3, s1: 0.06, col, a: 0.95, fin: 0.15, fout: 0.25,
          tex: th.cine === 'zodiac' ? 3 : th.cine === 'candy' ? 1 : 7, rot: Math.random() * 3,
          fn: (p) => { const u = cl(p.age / p.life), e = u * u; const ang = a + swirl * u; const dd = d * (1 - e);
            p.x = cx + Math.cos(ang) * dd * 1.3; p.y = cy + Math.sin(ang) * dd; } });
      }
    }

    /* 稀有度每升一階:核心跳一下、衝擊環、鏡頭震一下、顏色換 */
    function rankStep(i) {
      const col = colOf(i), big = chain[i] >= 3;
      shockwave(col, big); if (big) setTimeout(() => !done && shockwave([1, 1, 1], true), 90);
      shake = big ? 0.06 : 0.025;
      const burstN = N(big ? 90 : 40);
      for (let k = 0; k < burstN; k++) {
        const a = Math.random() * TAU, v = (big ? 3.4 : 2.2) * (0.6 + Math.random() * 0.6);
        add.add({ x: corePos.x, y: corePos.y, z: 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.2, life: 0.9, s0: big ? 0.36 : 0.24, s1: 0.04, col, a: 1, fin: 0.02, fout: 0.7, tex: th.cine === 'candy' ? (k % 3 ? 6 : 1) : 1, rot: Math.random() * 3, spin: 3 });
      }
      if (th.cine === 'fireworks') firework(corePos.x + (Math.random() - 0.5) * 3, corePos.y + 1 + Math.random() * 1.2, -2, col, N(big ? 120 : 60), big ? 1.1 : 0.7);
      if (o.onStep) try { o.onStep(i); } catch (e) { /* 聲音壞掉不影響演出 */ }
    }

    /* 大爆發:每個主題不一樣 */
    function finale() {
      const col = colOf(chain.length - 1), big = o.best >= 3;
      U().flash.value = (big ? 0.9 : 0.6) * (st.flashK || 1); U().flashC.value.set(...col.map(v => lerp(v, 1, 0.5)));
      shockwave(col, true); shockwave([1, 1, 1], big);
      shake = big ? 0.09 : 0.05;
      if (th.cine === 'zodiac') {
        for (let k = 0; k < N(big ? 46 : 26); k++) {   // 金色祥雲往外湧
          const a = k / N(big ? 46 : 26) * TAU + Math.random() * 0.2, v = 2.4 + Math.random() * 1.6;
          add.add({ x: corePos.x, y: corePos.y, z: 0.3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, drag: 1.4, life: 2.2, s0: 1.2, s1: 3.6, col: lerp3(glowC, col, 0.5), a: 0.55, fin: 0.05, fout: 0.7, tex: 3, rot: Math.random() * 6, spin: 0.4 });
        }
        for (let k = 0; k < N(big ? 220 : 120); k++) {
          const a = Math.random() * TAU, v = 3 + Math.random() * 4;
          add.add({ x: corePos.x, y: corePos.y, z: 0.6, vx: Math.cos(a) * v, vy: Math.sin(a) * v, ay: -0.6, drag: 1.8, life: 1.8, s0: 0.3, s1: 0.04, col: k % 4 ? glowC : accC, a: 1, fin: 0.02, fout: 0.6, tex: k % 5 ? 7 : 1, flick: 0.3 });
        }
      } else if (th.cine === 'candy') {
        for (let k = 0; k < N(big ? 260 : 150); k++) {  // 彩色糖粒噴出來,有重力、會翻
          const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4 + Math.PI, v = 3.5 + Math.random() * 4.5;
          norm.add({ x: corePos.x, y: corePos.y, z: 0.5, vx: Math.cos(a) * v, vy: -Math.sin(a) * v * 0.9 + 1.5, ay: -4.2, drag: 0.9, life: 2.6, s0: 0.26, s1: 0.26, col: pick(CANDY), a: 1, fin: 0.01, fout: 0.25, tex: k % 4 === 0 ? 6 : 4, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 12 });
        }
        for (let k = 0; k < N(big ? 70 : 36); k++) {
          const a = Math.random() * TAU, v = 2 + Math.random() * 3;
          add.add({ x: corePos.x, y: corePos.y, z: 0.7, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 1.2, life: 1.6, s0: 0.5, s1: 0.1, col: pick(CANDY), a: 1, fin: 0.02, fout: 0.6, tex: 5, rot: Math.random() * 3, spin: 2 });
        }
      } else {
        firework(corePos.x, corePos.y + 0.3, 0, col, N(big ? 520 : 300), big ? 1.6 : 1.15);
        if (big) setTimeout(() => !done && firework(corePos.x, corePos.y + 0.4, -0.5, [1, 0.82, 0.45], N(260), 1.9, true), 180);
        for (let k = 0; k < (big ? 4 : 2); k++) setTimeout(() => !done && firework(corePos.x + (Math.random() - 0.5) * 6, corePos.y + 1 + Math.random() * 1.5, -3, pick(FW), N(90), 0.8), 260 + k * 140);
      }
      if (o.best >= 4) U().rift.value = 1;
    }
    const lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

    /* 這一幀:鏡頭、背景、核心物件、粒子 */
    function frame(dt, noDraw) {
      const time = t;
      U().time.value += dt;
      let v;
      if (mode === 'play') {
        v = shotAt(time);
        U().blur.value = v.blur;
        U().bright.value = v.bright;
        // 穿越的終點閃一下主題色
        const dEnd = Math.abs(time - T2);
        U().flash.value = Math.max(U().flash.value * Math.exp(-dt * 4.5), dEnd < 0.18 ? (1 - dEnd / 0.18) * 0.85 * (st.flashK || 1) : 0);
        if (dEnd < 0.18) U().flashC.value.set(...lerp3(glowC, [1, 1, 1], 0.55));
        // 段落事件(聲音:09d-cards-audio.js 的主題對照)
        for (const [k, at] of [['enter', 0], ['dive', T1], ['gather', T2], ['burst', T4]]) {
          if (time >= at && !cues[k]) { cues[k] = 1; if (o.onCue) try { o.onCue(k); } catch (e) { /* 聲音壞掉不影響演出 */ } }
        }
        if (time >= T3) { const i = Math.min(chain.length - 1, Math.floor((time - T3) / step)); while (fired < i) rankStep(++fired); }
        if (time >= T4 && !burstDone) { burstDone = true; finale(); }
        if (time >= DUR && !done) { done = true; toIdle(); if (o.onLand) try { o.onLand(); } catch (e) { /* 演出外面的錯不影響這裡 */ } }
      } else {
        idleT += dt;
        const u = sm(0, 1.2, idleT);
        v = { zoom: lerp(st.stage.zoom * 1.12, 1.08, easeOut(u)), cx: Math.sin(idleT * 0.12) * 0.03, cy: lerp(st.stage.cam[1], 0, u) + Math.cos(idleT * 0.09) * 0.015, roll: 0, fx: 0, fy: lerp(st.podium[1] * 0.25, 0, u), blur: 0, bright: lerp(1, 0.42, u) };
        U().blur.value = 0; U().bright.value = v.bright;
        U().flash.value *= Math.exp(-dt * 4);
      }
      U().rift.value = Math.max(0, U().rift.value - dt * (mode === 'play' ? 0.35 : 0.9));
      const H0 = o.best === 5 && mode === 'play' && time > T4 - 0.35 && time < T4 + 0.25;
      U().glitch.value = H0 ? 1 : Math.max(0, U().glitch.value - dt * 4);
      shake *= Math.exp(-dt * 7);
      const sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake;
      U().zoom.value = v.zoom; U().roll.value = v.roll;
      U().cam.value.set(v.cx + sx, v.cy + sy); U().focus.value.set(v.fx, v.fy);
      U().blurC.value.set(...imgToScreen(st.gate[0], st.gate[1], v));
      // 特效相機跟背景一起動(平移小一點,像中景)
      cam.position.set((v.cx + sx) * 3, (v.cy + sy) * 3, 10 / Math.max(0.6, 0.65 + v.zoom * 0.35));
      cam.rotation.z = -v.roll;
      // 核心物件放在台座上方
      const [psx, psy] = imgToScreen(st.podium[0], st.podium[1] + 0.2, v);
      const [wx, wy] = toWorld(psx, psy);
      core.position.set(wx * 0.6, wy * 0.6, 0); corePos.copy(core.position);
      animateCore(time, dt, v);
      // 粒子
      const ambLevel = mode === 'idle' ? 0.6 : time < T2 ? 1 : 0.5;
      ambient(dt, ambLevel);
      if (mode === 'play' && time >= T1 && time < T2) travel(dt, (time - T1) / tDive);
      if (mode === 'play' && time >= T2 && time < T4) gatherStream(dt, time < T3 ? 1 : 1.6, time < T3 ? glowC : colOf(Math.max(0, fired)));
      for (let i = shock.length - 1; i >= 0; i--) {
        const m = shock[i], d = m.userData; d.t += dt;
        const s = 0.6 + d.t * (d.big ? 14 : 9); m.scale.set(s, s * 0.82, 1); m.material.opacity = cl(1 - d.t / 0.75);
        if (d.t > 0.75) { fx.remove(m); m.geometry.dispose(); m.material.dispose(); shock.splice(i, 1); }
      }
      add.step(dt); norm.step(dt);
      const px = view.H * r.getPixelRatio() / (2 * Math.tan(20 * Math.PI / 180));
      add.mat.uniforms.px.value = px; norm.mat.uniforms.px.value = px;
      stats.parts = add.list.length + norm.list.length;
      if (noDraw) return;
      r.clear();
      r.render(bgScene, bgCam);
      r.render(fx, cam);
      stats.calls = r.info.render.calls;
    }
    const stats = { parts: 0, calls: 0, ms: 0, worst: 0 };

    /* 穿越:主題的東西從畫面中間往外飛過鏡頭 */
    function travel(dt, u) {
      const n = Math.random() < 90 * q.n * dt * (0.4 + u) ? 2 : 0;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, rr = 0.2 + Math.random() * 0.6;
        const p = { x: Math.cos(a) * rr, y: Math.sin(a) * rr, z: -8, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, vz: 14 + u * 10, life: 0.9, fin: 0.2, fout: 0.3, rot: Math.random() * 6, spin: 2 };
        if (th.cine === 'zodiac') add.add(Object.assign(p, { s0: 1.4, s1: 3, col: lerp3([1, 1, 1], glowC, Math.random()), a: 0.3, tex: 3 }));
        else if (th.cine === 'candy') { if (i) norm.add(Object.assign(p, { s0: 0.3, s1: 0.5, col: pick(CANDY), a: 1, tex: Math.random() < 0.3 ? 6 : 4, fin: 0.05 })); else add.add(Object.assign(p, { s0: 0.25, s1: 0.9, col: [1, 0.9, 0.97], a: 0.9, tex: 1 })); }
        else add.add(Object.assign(p, { s0: 0.25, s1: 0.5, col: pick(FW), a: 1, tex: 7, flick: 0.4 }));
      }
      if (th.cine === 'fireworks' && Math.random() < 3.2 * dt) rocket((Math.random() - 0.5) * 6, -HH, (Math.random() - 0.5) * 3, HH * 0.6, -1, pick(FW), 0.7, (x, y) => firework(x, y, -1, pick(FW), N(80), 0.8));
    }

    /* 核心物件的動作 */
    function animateCore(time, dt, v) {
      const inGather = mode === 'play' && time >= T2 && time < T5;
      const appear = mode === 'play' ? sm(T2, T2 + 0.7, time) * (1 - sm(T4, T4 + 0.25, time)) : 0;
      const rankGlow = fired >= 0 ? colOf(fired) : glowC;
      const pulse = 1 + (shake > 0.02 ? shake * 2.5 : 0);
      if (th.cine === 'zodiac') {
        // 天盤從台座升起、躺著轉 → 立起來面對鏡頭;外環反向轉
        const rise = easeOut(sm(T2, T2 + 1.1, time));
        parts.dial.visible = parts.halo.visible = parts.glowDisc.visible = appear > 0.001;
        parts.dial.material.opacity = appear;
        parts.dial.rotation.set(lerp(-1.25, -0.18, rise), 0, -time * 0.5 - (time > T3 ? (time - T3) * 1.6 : 0));
        parts.dial.position.y = lerp(-1.2, 0, rise);
        const sc = lerp(0.5, 1, rise) * pulse; parts.dial.scale.set(sc, sc, 1);
        parts.halo.rotation.set(parts.dial.rotation.x, 0, time * 0.8); parts.halo.position.y = parts.dial.position.y;
        parts.halo.scale.set(sc * 1.02, sc * 1.02, 1); parts.halo.material.opacity = appear * 0.9; parts.halo.material.color.setRGB(...rankGlow);
        parts.glowDisc.material.opacity = appear * (0.45 + 0.25 * Math.sin(time * 6)); parts.glowDisc.material.color.setRGB(...rankGlow);
        parts.glowDisc.position.y = parts.dial.position.y;
        // 十二地支一顆一顆亮:環上的光點
        if (inGather && Math.random() < 30 * q.n * dt) {
          const k = Math.floor(Math.random() * 12), a = k / 12 * TAU - time * 0.5 + Math.PI / 2;
          add.add({ x: corePos.x + Math.cos(a) * 1.9 * sc, y: corePos.y + parts.dial.position.y + Math.sin(a) * 1.9 * sc * Math.cos(parts.dial.rotation.x), z: 0.4, life: 0.5, s0: 0.5, s1: 0.1, col: rankGlow, a: 1, tex: 1, fin: 0.1, fout: 0.6 });
        }
      } else if (th.cine === 'candy') {
        // 棒棒糖從台座蹦出來(彈一下)、一直轉,糖果環斜斜地繞
        const pop = elastic(cl((time - T2) / 0.9));
        parts.swirl.visible = parts.ring.visible = parts.glowDisc.visible = appear > 0.001;
        const sc = Math.max(0.001, pop) * pulse;
        parts.swirl.scale.set(sc, sc, 1); parts.swirl.rotation.set(-0.12, 0, -time * (2.6 + (time > T3 ? (time - T3) * 2.5 : 0)));
        parts.swirl.material.opacity = appear;
        parts.ring.scale.set(sc * 1.05, sc * 1.05 * 0.42, 1); parts.ring.rotation.set(0, 0, 0.3 + Math.sin(time * 1.3) * 0.12);
        parts.ring.material.opacity = appear;
        parts.ring.position.y = Math.sin(time * 2) * 0.05;
        parts.glowDisc.material.opacity = appear * 0.55; parts.glowDisc.material.color.setRGB(...rankGlow);
        if (inGather && Math.random() < 26 * q.n * dt) {
          const a = Math.random() * TAU;
          norm.add({ x: corePos.x + Math.cos(a) * 2.3, y: corePos.y + Math.sin(a) * 1.0, z: Math.sin(a) > 0 ? -0.3 : 0.4, life: 1.2, s0: 0.3, s1: 0.3, col: pick(CANDY), a: 1, tex: 5, fin: 0.2, fout: 0.3, rot: a, spin: 3,
            fn: (p) => { const ang = a + p.age * 2.2; p.x = corePos.x + Math.cos(ang) * 2.3 * (1 - p.age * 0.25); p.y = corePos.y + Math.sin(ang) * 1.0; p.z = Math.sin(ang) > 0 ? -0.3 : 0.4; } });
        }
      } else {
        // 煙火:三到五支火箭從港口兩邊射上來,在台座上方匯成一顆發光的煙火彈
        parts.shell.visible = parts.glowDisc.visible = appear > 0.001;
        const grow = sm(T2 + 0.5, T3, time);
        const sc = (0.3 + grow * 0.9 + Math.sin(time * 18) * 0.04 * grow) * pulse;
        parts.shell.scale.set(sc, sc, 1); parts.shell.material.opacity = appear * grow; parts.shell.material.color.setRGB(...lerp3([1, 1, 1], rankGlow, 0.5));
        parts.glowDisc.material.opacity = appear * grow * 0.5; parts.glowDisc.material.color.setRGB(...rankGlow);
        if (!parts.launched && mode === 'play' && time >= T2 + 0.05) {
          parts.launched = true;
          const n = 5;
          for (let k = 0; k < n; k++) {
            const sx = (k / (n - 1) - 0.5) * 2 * HH * view.A * 0.9;
            setTimeout(() => !done && rocket(sx, -HH - 0.3, corePos.x + (k - 2) * 0.08, corePos.y, 0.2, pick(FW), 0.65 + k * 0.03), k * 90);
          }
        }
        if (inGather && grow > 0.2 && Math.random() < 40 * q.n * dt) {
          const a = Math.random() * TAU;
          add.add({ x: corePos.x + Math.cos(a) * 0.3 * sc, y: corePos.y + Math.sin(a) * 0.3 * sc, z: 0.3, vx: Math.cos(a) * 0.8, vy: Math.sin(a) * 0.8, life: 0.4, s0: 0.2, s1: 0.04, col: rankGlow, a: 1, tex: 7, flick: 0.5 });
        }
      }
    }

    function toIdle() {
      mode = 'idle'; idleT = 0;
      Object.values(parts).forEach(p => { if (p && p.isMesh) p.visible = false; });
      U().glitch.value = 0;
    }

    /* 大小與畫質 */
    function fit() {
      const W = host.clientWidth || innerWidth, H = host.clientHeight || innerHeight;
      if (W === view.W && H === view.H && fit._dpr === q.dpr) return;
      view.W = W; view.H = H; view.A = W / Math.max(1, H); fit._dpr = q.dpr;
      r.setPixelRatio(Math.min(q.dpr, devicePixelRatio || 1) * q.scale);
      r.setSize(W, H, false);
      cv.style.width = '100%'; cv.style.height = '100%';
      cam.aspect = view.A; cam.updateProjectionMatrix();
      U().viewA.value = view.A;
    }
    function setQuality(g) {
      if (!Q[g] || g === gfx) return;
      gfx = g; q = Q[g];
      const old = bgMat; bgMat = mkBg(); quad.material = bgMat;
      ['zoom', 'roll', 'cam', 'focus', 'blur', 'bright', 'flash', 'rift', 'glitch', 'time'].forEach(k => { bgMat.uniforms[k].value = old.uniforms[k].value; });
      old.dispose();
      fit._dpr = -1; fit();
    }

    /* 迴圈 */
    let raf = 0, last = 0, frames = 0, spent = 0;
    const loop = now => {
      raf = 0;
      if (disposed) return;
      if (lost) { finish(); return; }
      let dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 0.016; last = now;
      if (frames < 20) {
        frames++; spent += dt;
        if (frames === 20 && spent / 20 > 0.028 && gfx !== 'low') setQuality(gfx === 'high' ? 'mid' : 'low');
      }
      try {
        fit();
        const d = paused ? 0 : dt * speed;
        if (mode === 'play') t += d;
        const t0 = performance.now();
        frame(d);
        const ms = performance.now() - t0;
        stats.ms = stats.ms ? stats.ms * 0.9 + ms * 0.1 : ms; stats.worst = Math.max(stats.worst * 0.995, ms); stats.fps = dt ? (stats.fps ? stats.fps * 0.9 + 0.1 / dt : 1 / dt) : stats.fps;
      } catch (e) { finish(); return; }
      raf = requestAnimationFrame(loop);
    };
    let disposed = false;
    function finish() {   // 出錯:直接交回去發牌
      if (!done) { done = true; if (o.onLand) try { o.onLand(); } catch (e) { /* */ } }
      dispose();
    }
    function dispose() {
      if (disposed) return;
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      add.dispose(); norm.dispose();
      shock.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
      Object.values(parts).forEach(p => { if (p && p.isMesh) { p.geometry.dispose(); p.material.dispose(); } });
      quad.geometry.dispose(); bgMat.dispose();
      if (cv.parentNode) cv.parentNode.removeChild(cv);
    }

    fit();
    U().bright.value = 0.15;
    raf = requestAnimationFrame(loop);

    return {
      get t() { return t; }, get duration() { return DUR; }, get mode() { return mode; },
      marks: { enter: T0, dive: T1, gather: T2, rank: T3, burst: T4, end: T5 },
      skip() { if (!done) { done = true; toIdle(); } },
      idle() { if (mode !== 'idle') toIdle(); },
      /* 特寫亮起來時在卡片後面爆一下(主題的樣子) */
      pulse(tier) {
        if (disposed) return;
        const i = typeof CARD_TIER_ORDER !== 'undefined' ? CARD_TIER_ORDER.indexOf(tier) : 2;
        const col = hex((o.allCols || o.cols)[Math.min(i, 5)] || th.glow), big = i >= 3;
        corePos.set(0, 0, 0);
        U().flash.value = (big ? 0.5 : 0.25) * (st.flashK || 1); U().flashC.value.set(...lerp3(col, [1, 1, 1], 0.5));
        if (i >= 4) U().rift.value = 0.6;
        if (th.cine === 'fireworks') firework(0, 0.6, -1.5, col, N(big ? 300 : 150), big ? 1.4 : 1);
        else if (th.cine === 'candy') {
          for (let k = 0; k < N(big ? 160 : 80); k++) { const a = Math.random() * TAU, v = 3 + Math.random() * 4; norm.add({ x: 0, y: 0, z: -1, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1.2, ay: -4, drag: 0.8, life: 2.2, s0: 0.24, s1: 0.24, col: pick(CANDY), a: 1, fin: 0.01, fout: 0.25, tex: k % 4 ? 4 : 6, rot: Math.random() * 6, spin: (Math.random() - 0.5) * 10 }); }
        } else {
          for (let k = 0; k < N(big ? 40 : 22); k++) { const a = k / 22 * TAU, v = 2 + Math.random() * 1.5; add.add({ x: 0, y: 0, z: -1, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, drag: 1.4, life: 1.8, s0: 1, s1: 3, col: lerp3(glowC, col, 0.5), a: 0.45, fin: 0.05, fout: 0.7, tex: 3, rot: Math.random() * 6 }); }
        }
        shockwave(col, big);
      },
      setSpeed(x) { speed = x; },
      pause(p) { paused = !!p; },
      seek(x) {   // 驗收台、截圖用:跳到某個時間(只能往前,粒子不倒帶;中間的幀不畫,最後畫一張)
        if (mode !== 'play') return;
        while (t < x - 1e-6 && !done) { const d = Math.min(0.033, x - t); t += d; frame(d, true); }
        frame(0);
      },
      stats,
      get gfx() { return gfx; },
      setQuality,
      dispose
    };
  }

  /* 從粒子圖集切一格出來當一般貼圖用(核心物件的光暈、衝擊環) */
  const CELLS = {};
  function atlasCell(T, i) {
    if (CELLS[i]) return CELLS[i];
    const src = texOf(T, 'atlas', atlasCanvas, { mip: false }).image, c = canvas(256, 256);
    c.getContext('2d').drawImage(src, (i % 4) * 256, Math.floor(i / 4) * 256, 256, 256, 0, 0, 256, 256);   // 畫布上第一列是 0~3
    const t = new T.CanvasTexture(c); t.needsUpdate = true;
    CELLS[i] = t; return t;
  }

  /* 載好的場景圖記在 promise 上,ready() 才能同步回答 */
  const origSceneTex = sceneTex;
  function sceneTexMark(T, url) {
    const p = origSceneTex(T, url);
    if (p && !p._hooked) { p._hooked = true; p.then(t => { p._done = !!t; p._tex = t; }); }
    return p;
  }

  return {
    STYLE, Q,
    warm: pack => {
      const th = typeof CardTheme !== 'undefined' ? CardTheme.of(pack) : null;
      if (!th || !th.cine || !STYLE[th.cine]) return Promise.resolve(false);
      const load = typeof THREE !== 'undefined' ? Promise.resolve(true)
        : (typeof PetRoom !== 'undefined' && PetRoom.loadThree ? PetRoom.loadThree() : Promise.resolve(false));
      return load.then(ok => ok ? sceneTexMark(THREE, CardTheme.sceneUrl(pack)).then(t => !!t) : false).catch(() => false);
    },
    ready,
    has: pack => typeof CardTheme !== 'undefined' && !!STYLE[CardTheme.of(pack).cine],
    play,
    /* 演出需要的粒子圖集也在驗收台裡看 */
    _tex: { atlasCanvas, zodiacDial, zodiacHalo, candySwirl, candyRing, lanternTex }
  };
})();
