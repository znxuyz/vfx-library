/* ============================================
   大招 GPU 特效層(v3.0):只給 42 個大招用
   ────────────────────────────────────────────
   遊戲本來就是 WebGL(three.js)。這一層補上原本沒有的四樣東西:
   · 後製:泛光(bloom)、衝擊波扭曲、色差、閃白、暗角,只在大招那 2~3 秒開
   · GPU 粒子:幾千顆粒子的運動全部在顯示卡算,一次噴出也不卡
   · 序列爆炸:一張 4×4 的火球序列圖(當場用程式畫,不載圖檔)
   · 著色器形體:法陣、光柱、衝擊環、結界穹頂、雷電、光芒
   以及大招音效(只有「音效」開著的時候,學生端預設關)。

   ── 退路 ──
   · 沒有 renderer、省電模式、原本的自動省電已經啟動 → 整層不做,大招照舊
   · 大招期間實際每格太慢(平均 > 34ms)→ 這一局關掉,原本的大招特效照常;
     同一台裝置連兩局都太慢,之後就直接不開
   · 任何一步出錯 → 整層關掉,不影響遊戲
   單招與組合技完全不經過這裡。
============================================ */
(function () {
  if (typeof ArcVfx === 'undefined' || typeof ArcGame === 'undefined') return;
  const V = ArcVfx;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const OFF_KEY = 'arc_ultgl_slow';

  const U = {
    dead: false,      // 出錯或太慢,這一局不再做
    now: 0,           // 這一層自己的時鐘(真實時間,不受子彈時間影響)
    items: [], timers: [],
    act: 0,           // 後製還要開幾秒
    actMax: 0,
    pal: null,
    waves: [], dim: 0,        // 螢幕衝擊波 {x,z,t,max,str}
    flash: [0, 0, 0], flashK: 0,
    bloomK: 0, vig: 0, ca: 0,
    perf: { t: 0, n: 0 },
    scene: null
  };
  V.ultGL = U;

  const slowCount = () => { try { return +(localStorage.getItem(OFF_KEY) || 0); } catch (e) { return 0; } };
  const markSlow = () => { try { localStorage.setItem(OFF_KEY, String(slowCount() + 1)); } catch (e) { } };
  /* 玩家自己把特效選到中或高:以前因為太慢關掉的這一層重新試一次(出錯關掉的不算) */
  V.onPick.push(t => {
    if (t === 'low') return;
    try { localStorage.removeItem(OFF_KEY); } catch (e) { }
    U.perf.t = U.perf.n = 0;
    if (U.slow) { U.slow = U.dead = false; }
  });
  const allowed = (G) => !U.dead && G && G.renderer && G.scene && G.camera && !V.lowPC(G) && V.q === 1 && V.gpuOn !== false && slowCount() < 2
    && !!(G.renderer.properties && typeof G.renderer.properties.get === 'function')   // 真的 WebGL 才做(測試用的假畫面沒有)
    && typeof THREE !== 'undefined';

  /* ═════════ 共用 GLSL ═════════ */
  const NOISE = `
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
    float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 1.7; a *= .5; } return s; }
  `;
  const VS_UV = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
  const col3 = (c) => new THREE.Color(c);
  const addMat = (o) => {
    const m = new THREE.ShaderMaterial(Object.assign({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, o));
    return m;
  };

  /* ═════════ 共用幾何 ═════════ */
  let GEO = null;
  const geo = () => {
    if (GEO) return GEO;
    const T = THREE;
    const plane = new T.PlaneGeometry(1, 1);
    const ground = new T.PlaneGeometry(1, 1); ground.rotateX(-Math.PI / 2);
    const cyl = new T.CylinderGeometry(1, 1, 1, 40, 8, true); cyl.translate(0, 0.5, 0);
    const sph = new T.SphereGeometry(1, 40, 24);
    GEO = { plane, ground, cyl, sph };
    Object.values(GEO).forEach(g => { g.userData.shared = true; });
    return GEO;
  };

  /* ═════════ 物件生命週期 ═════════ */
  const add = (obj, life, upd, end) => {
    const it = { obj, life, el: 0, upd, end };
    /* 同 04e:物件太多時(依畫質檔),一秒內就消失的裝飾先不加 */
    if (life < 1 && V.itemCap && U.items.length >= V.itemCap * 0.6) { it.skipped = true; return it; }
    obj.frustumCulled = false;
    obj._tamed = true;
    U.scene.add(obj);
    U.items.push(it);
    if (upd) upd(0, 0, 0, it);
    return it;
  };
  const drop = (it) => {
    if (it.obj.parent) it.obj.parent.remove(it.obj);
    it.obj.traverse(o => {
      if (o.material && !o.material.userData.shared) o.material.dispose();
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    });
    if (it.end) try { it.end(); } catch (e) { }
  };
  const at = (t, fn) => U.timers.push({ t: U.now + t, fn });

  /* ═════════ 地上法陣(各派紋樣不同) ═════════
     motif: 0 符文(斜刻痕) 1 卦爻(長短橫) 2 星點 3 幾何(煉金多邊形) */
  const circleMat = (pal, o) => addMat({
    uniforms: { uC: { value: col3(pal[0]) }, uH: { value: col3(pal[2]) }, uT: { value: 0 }, uRev: { value: 0 }, uA: { value: 1 },
      uN: { value: o.n || 8 }, uG: { value: o.g || 16 }, uM: { value: o.motif || 0 }, uSpin: { value: o.spin || 0.4 } },
    vertexShader: VS_UV,
    fragmentShader: NOISE + `
      uniform vec3 uC, uH; uniform float uT, uRev, uA, uN, uG, uM, uSpin; varying vec2 vUv;
      float ring(float r, float rr, float w){ return smoothstep(w, 0., abs(r - rr)); }
      float poly(float r, float a, float n, float R, float w){
        float s = 6.2832 / n; float x = mod(a, s) - s * .5;
        return smoothstep(w, 0., abs(r * cos(x) - R * cos(s * .5))); }
      void main(){
        vec2 p = vUv * 2. - 1.; float r = length(p); if (r > 1.) discard;
        float a0 = atan(p.y, p.x);
        float a = a0 + uT * uSpin, b = a0 - uT * uSpin * 1.6;
        float m = ring(r, .965, .014) + ring(r, .925, .006) + ring(r, .64, .01) + ring(r, .6, .005) + ring(r, .3, .009);
        float tk = step(.86, fract(a / 6.2832 * uG * 4.)) * step(.925, r) * step(r, .965);
        m += tk * .9;
        float band = step(.66, r) * step(r, .9);
        float cell = floor(a / 6.2832 * uG), f = fract(a / 6.2832 * uG), h = h21(vec2(cell, 3.1));
        float rb = (r - .66) / .24;
        float g = 0.;
        if (uM < .5) {          /* 符文刻痕:一直線加一斜劃 */
          g = smoothstep(.07, .02, abs(f - .5)) * step(.12, rb) * step(rb, .88);
          g += smoothstep(.07, .02, abs(f - .5 - (rb - .5) * (h > .5 ? .7 : -.7))) * step(.3, rb) * step(rb, .75);
        } else if (uM < 1.5) {  /* 卦爻:三條橫,陰爻中間斷開 */
          for (int i = 0; i < 3; i++) { float y = .2 + float(i) * .3; float bit = step(.5, h21(vec2(cell, float(i))));
            g += smoothstep(.07, .03, abs(rb - y)) * step(.18, f) * step(f, .82) * (1. - (1. - bit) * step(.42, f) * step(f, .58)); }
        } else if (uM < 2.5) {  /* 星點連線 */
          vec2 c = vec2(.5, .3 + .4 * h); g = smoothstep(.12, .04, length(vec2((f - c.x) * 1.6, rb - c.y)));
          g += smoothstep(.04, .01, abs(rb - c.y)) * .35;
        } else {                /* 煉金:小三角與圓 */
          vec2 q = vec2((f - .5) * 1.4, rb - .5); float tri = max(abs(q.x) * .87 + q.y * .5, -q.y) ;
          g = smoothstep(.04, .0, abs(tri - .22)) + (h > .6 ? smoothstep(.04, .0, abs(length(q) - .12)) : 0.);
        }
        m += g * band;
        m += poly(r, a, uN, .6, .012) + poly(r, a + 3.1416 / uN, uN, .6, .012) * .8;
        m += poly(r, b, max(3., uN * .5), .3, .01) * .9;
        float sp = abs(sin(b * uN * .5)); m += smoothstep(.05, 0., sp * r) * step(.3, r) * step(r, .6) * .5;
        float fl = .65 + .7 * fbm(p * 3. + vec2(uT * .7, -uT * .4));
        float aa = (a0 + 3.1416) / 6.2832;
        float rev = smoothstep(uRev, uRev - .04, aa) ;
        float edge = smoothstep(.05, 0., abs(aa - uRev)) * step(.001, uRev) * step(uRev, .999) * step(.55, r);
        float fill = (1. - r) * .12;
        float v = (m * fl * rev + edge * 1.5) ;
        vec3 col = mix(uC, uH, clamp(m * .6 + edge, 0., 1.));
        gl_FragColor = vec4(col, clamp(v + fill * uRev, 0., 1.6) * uA);
      }`
  });
  const circle = (x, z, R, pal, o) => {
    o = o || {};
    const mat = circleMat(pal, o);
    const m = new THREE.Mesh(geo().ground, mat);
    m.position.set(x, 0.07, z); m.scale.setScalar(R * 2); m.renderOrder = 6;
    const life = o.life || 2.6, tin = o.tin || 0.35;
    add(m, life, (k, el, dt) => {
      mat.uniforms.uT.value = el;
      mat.uniforms.uRev.value = clamp(el / tin, 0, 1);
      mat.uniforms.uA.value = el > life - 0.5 ? (life - el) / 0.5 : 1;
      m.scale.setScalar(R * 2 * (1 + 0.04 * Math.sin(el * 3)));
    });
    return m;
  };

  /* ═════════ 光柱 ═════════ */
  const pillar = (x, z, r, h, pal, o) => {
    o = o || {};
    const mat = addMat({
      side: THREE.DoubleSide,
      uniforms: { uC: { value: col3(pal[0]) }, uH: { value: col3(pal[2]) }, uT: { value: 0 }, uA: { value: 0 } },
      vertexShader: `varying vec2 vUv; varying vec3 vN, vV;
        void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: NOISE + `uniform vec3 uC, uH; uniform float uT, uA; varying vec2 vUv; varying vec3 vN, vV;
        void main(){
          float n = fbm(vec2(vUv.x * 7., vUv.y * 2.5 - uT * 3.5));
          float st = pow(vn(vec2(vUv.x * 30., vUv.y * 1.2 - uT * 5.)), 4.) * 1.6;
          float fr = 1. - abs(dot(normalize(vN), normalize(vV)));
          float fade = smoothstep(0., .06, vUv.y) * (1. - smoothstep(.35, 1., vUv.y));
          float m = (.25 + .75 * n) * fade * (.45 + fr * fr * 1.6) + st * fade;
          vec3 col = mix(uC, uH, clamp((1. - fr) * n * .8, 0., 1.));
          gl_FragColor = vec4(col, m * uA * .55);
        }`
    });
    const m = new THREE.Mesh(geo().cyl, mat);
    m.position.set(x, 0, z); m.renderOrder = 30;
    const life = o.life || 1.6, tin = o.tin || 0.12;
    add(m, life, (k, el) => {
      mat.uniforms.uT.value = el;
      const a = el < tin ? el / tin : el > life - 0.45 ? (life - el) / 0.45 : 1;
      mat.uniforms.uA.value = a * (o.op || 1);
      const w = r * (el < tin ? 0.3 + 0.7 * el / tin : 1 - 0.75 * Math.max(0, (el - life + 0.45) / 0.45));
      m.scale.set(w, h * (o.grow ? clamp(el / 0.25, 0.15, 1) : 1), w);
      m.rotation.y = el * 2;
    });
    return m;
  };

  /* ═════════ 地上衝擊環 ═════════ */
  const shockRing = (x, z, R, pal, o) => {
    o = o || {};
    const mat = addMat({
      uniforms: { uC: { value: col3(pal[o.c2 ? 1 : 0]) }, uH: { value: col3(pal[2]) }, uR: { value: 0 }, uA: { value: 1 }, uT: { value: 0 } },
      vertexShader: VS_UV,
      fragmentShader: NOISE + `uniform vec3 uC, uH; uniform float uR, uA, uT; varying vec2 vUv;
        void main(){ vec2 p = vUv * 2. - 1.; float r = length(p); if (r > 1.) discard;
          float n = fbm(vec2(atan(p.y, p.x) * 3., r * 4. - uT * 6.));
          float w = .05 + .06 * uR;
          float ring = smoothstep(w, 0., abs(r - uR)) ;
          float trail = smoothstep(uR, uR - .35, r) * step(r, uR) * .35;
          float m = (ring * (1.2 + n) + trail * n) ;
          gl_FragColor = vec4(mix(uC, uH, ring * .6), m * uA * .7); }`
    });
    const m = new THREE.Mesh(geo().ground, mat);
    m.position.set(x, 0.09 + (o.y || 0), z); m.scale.setScalar(R * 2); m.renderOrder = 8;
    const life = o.life || 0.55;
    add(m, life, (k, el) => {
      const e = 1 - Math.pow(1 - k, 2.6);
      mat.uniforms.uR.value = 0.08 + 0.9 * e; mat.uniforms.uT.value = el;
      mat.uniforms.uA.value = (1 - k) * (o.op || 1);
    });
  };

  /* ═════════ 結界穹頂 ═════════ */
  const dome = (x, z, R, pal, o) => {
    o = o || {};
    const mat = addMat({
      uniforms: { uC: { value: col3(pal[0]) }, uH: { value: col3(pal[2]) }, uT: { value: 0 }, uA: { value: 0 } },
      vertexShader: `varying vec2 vUv; varying vec3 vN, vV;
        void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: NOISE + `uniform vec3 uC, uH; uniform float uT, uA; varying vec2 vUv; varying vec3 vN, vV;
        void main(){
          float fr = 1. - abs(dot(normalize(vN), normalize(vV)));
          vec2 g = vec2(vUv.x * 36., vUv.y * 18.);
          float grid = max(smoothstep(.08, 0., abs(fract(g.x) - .5) - .42), smoothstep(.08, 0., abs(fract(g.y) - .5) - .42));
          float n = fbm(vUv * vec2(12., 6.) + vec2(uT * .5, -uT * .8));
          float sweep = smoothstep(.06, 0., abs(fract(vUv.y * 2. - uT * .9) - .5) - .44);
          float m = pow(fr, 3.) * 1.4 + grid * fr * fr * n * .6 + sweep * fr * .3;
          gl_FragColor = vec4(mix(uC, uH, clamp(fr * fr + sweep * .5, 0., 1.)), m * uA * step(.5, 1. - vUv.y + .5));
        }`
    });
    const m = new THREE.Mesh(geo().sph, mat);
    m.position.set(x, 0, z); m.renderOrder = 29;
    const life = o.life || 2, tin = 0.3; o.op = o.op || 0.45;
    add(m, life, (k, el) => {
      mat.uniforms.uT.value = el;
      const e = el < tin ? 1 - Math.pow(1 - el / tin, 3) : 1;
      m.scale.set(R * e, R * 0.62 * e, R * e);
      mat.uniforms.uA.value = (el > life - 0.4 ? (life - el) / 0.4 : 1) * o.op;
    });
  };

  /* ═════════ 雷電(面向鏡頭的鋸齒帶) ═════════ */
  const boltMat = (pal) => addMat({
    uniforms: { uC: { value: col3(pal[0]) }, uA: { value: 1 } },
    vertexShader: VS_UV,
    fragmentShader: `uniform vec3 uC; uniform float uA; varying vec2 vUv;
      void main(){ float d = abs(vUv.y - .5) * 2.; float core = exp(-d * d * 30.); float glow = exp(-d * d * 4.) * .55;
        gl_FragColor = vec4(mix(uC, vec3(1.), core), (core + glow) * uA); }`
  });
  const bolt = (x0, y0, z0, x1, y1, z1, pal, o) => {
    o = o || {};
    const cam = V.G.camera, n = 14, w = o.w || 0.35;
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, j = (i === 0 || i === n) ? 0 : (o.jit || 0.7) * Math.sin(t * Math.PI);
      pts.push(new THREE.Vector3(x0 + (x1 - x0) * t + rand(-j, j), y0 + (y1 - y0) * t, z0 + (z1 - z0) * t + rand(-j, j)));
    }
    const pos = [], uv = [], idx = [];
    const vd = new THREE.Vector3(), sd = new THREE.Vector3(), side = new THREE.Vector3();
    pts.forEach((p, i) => {
      const q = pts[Math.min(n, i + 1)], r = pts[Math.max(0, i - 1)];
      sd.subVectors(q, r).normalize(); vd.subVectors(cam.position, p).normalize();
      side.crossVectors(sd, vd).normalize().multiplyScalar(w * (1 - 0.5 * i / n));
      pos.push(p.x - side.x, p.y - side.y, p.z - side.z, p.x + side.x, p.y + side.y, p.z + side.z);
      uv.push(i / n, 0, i / n, 1);
      if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const mat = boltMat(pal), m = new THREE.Mesh(g, mat);
    m.renderOrder = 40;
    const life = o.life || 0.28;
    add(m, life, (k) => { mat.uniforms.uA.value = (1 - k) * (0.6 + 0.4 * Math.random()) * (o.op || 1); });
    /* 分岔 */
    if (!o.branch) for (let b = 0; b < 2; b++) {
      const p = pts[3 + Math.floor(Math.random() * 7)];
      bolt(p.x, p.y, p.z, p.x + rand(-1.6, 1.6), Math.max(0.2, p.y - rand(1, 2.5)), p.z + rand(-1.6, 1.6), pal, { w: w * 0.45, life, branch: true, jit: 0.4 });
    }
  };

  /* ═════════ 光芒(面向鏡頭的放射光) ═════════ */
  const rays = (x, y, z, s, pal, o) => {
    o = o || {};
    const mat = addMat({
      uniforms: { uC: { value: col3(pal[o.c || 0]) }, uH: { value: col3(pal[2]) }, uT: { value: 0 }, uA: { value: 0 }, uN: { value: o.n || 14 } },
      vertexShader: VS_UV, depthTest: false,
      fragmentShader: NOISE + `uniform vec3 uC, uH; uniform float uT, uA, uN; varying vec2 vUv;
        void main(){ vec2 p = vUv * 2. - 1.; float r = length(p); float a = atan(p.y, p.x);
          float s = pow(abs(sin(a * uN * .5 + uT * .6)), 6.) + pow(abs(sin(a * uN * .25 - uT * .4 + 1.)), 10.) * .7;
          float n = vn(vec2(a * 4., r * 3. - uT * 2.));
          float m = s * (1. - smoothstep(0., 1., r)) * (.6 + .6 * n) + exp(-r * r * 30.) * .7;
          gl_FragColor = vec4(mix(uC, uH, exp(-r * r * 9.)), m * uA); }`
    });
    const m = new THREE.Mesh(geo().plane, mat);
    m.position.set(x, y, z); m.renderOrder = 45;
    const life = o.life || 1.2;
    add(m, life, (k, el) => {
      m.quaternion.copy(V.G.camera.quaternion);
      mat.uniforms.uT.value = el;
      mat.uniforms.uA.value = (el < 0.12 ? el / 0.12 : 1 - Math.pow(k, 1.6)) * (o.op || 1) * 0.45;
      m.scale.setScalar(s * (0.7 + 0.3 * Math.min(1, el / 0.3)));
    });
  };

  /* ═════════ 序列爆炸(當場畫一張 4×4 火球圖) ═════════ */
  let ATLAS = null;
  const atlas = () => {
    if (ATLAS) return ATLAS;
    const S = 128, N = 4, c = V.canvas ? V.canvas(S * N) : (() => { const e = document.createElement('canvas'); e.width = e.height = S * N; return e; })();
    if (c.width !== S * N) { c.width = c.height = S * N; }
    const g = c.getContext('2d'), img = g.createImageData(S * N, S * N), d = img.data;
    const hash = (x, y, z) => { let h = x * 374761393 + y * 668265263 + z * 2147483647; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    const vn3 = (x, y, z) => {
      const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
      let fx = x - xi, fy = y - yi, fz = z - zi;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
      const L = (a, b, t) => a + (b - a) * t;
      const c00 = L(hash(xi, yi, zi), hash(xi + 1, yi, zi), fx), c10 = L(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), fx);
      const c01 = L(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), fx), c11 = L(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), fx);
      return L(L(c00, c10, fy), L(c01, c11, fy), fz);
    };
    const fbm3 = (x, y, z) => vn3(x, y, z) * 0.5 + vn3(x * 2.1, y * 2.1, z * 2.1) * 0.27 + vn3(x * 4.3, y * 4.3, z * 4.3) * 0.15;
    for (let f = 0; f < N * N; f++) {
      const s = f / (N * N - 1), ox = (f % N) * S, oy = Math.floor(f / N) * S;
      const R = 0.3 + 0.62 * Math.sqrt(s);
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const px = (x + 0.5) / S * 2 - 1, py = (y + 0.5) / S * 2 - 1, r = Math.hypot(px, py);
        const n = fbm3(px * 2.6 + 5, py * 2.6 + 9, s * 2.2), n2 = fbm3(px * 5 + 1, py * 5 + 3, s * 3 + 7);
        const dd = r / R + (n - 0.5) * 0.75;
        let den = clamp((1 - dd) / 0.4, 0, 1);
        den *= 1 - s * 0.55;
        if (s > 0.35) den *= clamp((n2 - (s - 0.35) * 0.9) / 0.18, 0, 1);    // 後段破成一團團
        const heat = clamp((1 - dd) * (1.7 - s * 1.6) + (n2 - 0.5) * 0.5, 0, 1);
        const i = ((oy + y) * S * N + ox + x) * 4;
        d[i] = den * 255; d[i + 1] = heat * den * 255; d[i + 2] = 0; d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    ATLAS = new THREE.CanvasTexture(c);
    ATLAS.minFilter = THREE.LinearFilter; ATLAS.generateMipmaps = false;
    return ATLAS;
  };
  const boom = (x, y, z, s, pal, o) => {
    o = o || {};
    const mat = addMat({
      depthTest: o.top ? false : true,
      uniforms: { tA: { value: atlas() }, uF: { value: 0 }, uC1: { value: col3(pal[2]) }, uC2: { value: col3(pal[o.c2 ? 1 : 0]) }, uA: { value: 1 }, uR: { value: Math.random() * TAU } },
      vertexShader: VS_UV,
      fragmentShader: `uniform sampler2D tA; uniform float uF, uA, uR; uniform vec3 uC1, uC2; varying vec2 vUv;
        vec2 cell(float f, vec2 uv){ return (vec2(mod(f, 4.), 3. - floor(f / 4.)) + uv) * .25; }
        void main(){
          vec2 q = vUv - .5; float c = cos(uR), s = sin(uR); vec2 uv = vec2(c * q.x - s * q.y, s * q.x + c * q.y) + .5;
          if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) discard;
          float f0 = floor(uF), t = uF - f0;
          vec4 a = texture2D(tA, cell(f0, uv)), b = texture2D(tA, cell(min(15., f0 + 1.), uv));
          vec2 v = mix(a.rg, b.rg, t);
          float den = v.r, heat = v.g / max(.001, v.r);
          vec3 col = mix(uC2 * .7, uC2, smoothstep(.1, .45, heat));
          col = mix(col, uC1, smoothstep(.5, .9, heat));
          col = mix(col, vec3(1.), smoothstep(.9, 1., heat) * .35);
          gl_FragColor = vec4(col * (.42 + .55 * heat), den * uA * .55);
        }`
    });
    const m = new THREE.Mesh(geo().plane, mat);
    m.position.set(x, y, z); m.renderOrder = 42;
    const life = o.life || 0.9;
    add(m, life, (k) => {
      m.quaternion.copy(V.G.camera.quaternion);
      mat.uniforms.uF.value = Math.min(14.999, Math.pow(k, 0.8) * 15);
      mat.uniforms.uA.value = (k > 0.7 ? (1 - k) / 0.3 : 1) * (o.op || 1);
      m.scale.setScalar(s * (0.75 + 0.35 * Math.pow(k, 0.5)));
    });
  };

  /* ═════════ GPU 粒子 ═════════ */
  const PN = 4096;
  let PS = null;
  const pool = () => {
    if (PS) { PS.pts._tamed = true; if (PS.pts.parent !== U.scene) U.scene.add(PS.pts); return PS; }
    const T = THREE, gg = new T.BufferGeometry();
    const A = (n) => new T.BufferAttribute(new Float32Array(PN * n), n).setUsage(T.DynamicDrawUsage);
    const at0 = { position: A(3), aV: A(3), aO: A(3), aT: A(4), aC: A(3), aC2: A(3), aK: A(4) };
    for (let i = 0; i < PN; i++) at0.aT.array[i * 4] = -1e4;
    Object.keys(at0).forEach(k => gg.setAttribute(k, at0[k]));
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { uNow: { value: 0 }, uScale: { value: 300 } },
      vertexShader: `attribute vec3 aV, aO, aC, aC2; attribute vec4 aT, aK; uniform float uNow, uScale;
        varying vec3 vC; varying float vA, vK;
        void main(){
          float age = uNow - aT.x, k = age / aT.y;
          if (age < 0. || k > 1.) { gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 0.; return; }
          float d = max(aK.y, .001), fd = (1. - exp(-d * age)) / d;
          vec3 p = position + aV * fd; p.y -= .5 * aK.x * age * age;
          vec2 q = p.xz - aO.xz; float an = aK.z * age; float c = cos(an), s = sin(an);
          p.xz = aO.xz + vec2(c * q.x - s * q.y, s * q.x + c * q.y);
          p.y = max(p.y, .03);
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          float sz = aT.z * min(1., k / .08) * (1. - k * .55);
          gl_PointSize = clamp(sz * uScale / -mv.z, 0., 110.);
          vC = mix(aC, aC2, k); vA = 1. - k * k; vK = aK.w;
        }`,
      fragmentShader: `varying vec3 vC; varying float vA, vK;
        void main(){
          vec2 p = gl_PointCoord * 2. - 1.; float r2 = dot(p, p); if (r2 > 1.) discard;
          float a;
          if (vK < .5) a = exp(-r2 * 4.5);
          else if (vK < 1.5) a = exp(-r2 * 14.) + (max(0., 1. - abs(p.x) * 14.) * (1. - abs(p.y)) + max(0., 1. - abs(p.y) * 14.) * (1. - abs(p.x))) * .9;
          else a = smoothstep(1., .25, sqrt(r2));
          float hot = exp(-r2 * 18.);
          gl_FragColor = vec4(mix(vC, vec3(1.), hot * .25), a * vA * .45);
        }`
    });
    const pts = new T.Points(gg, mat);
    pts.frustumCulled = false; pts.renderOrder = 44;
    gg.userData.shared = true; mat.userData.shared = true;
    pts._tamed = true;
    U.scene.add(pts);
    PS = { pts, gg, mat, a: at0, i: 0, dirty: false };
    return PS;
  };
  /* o: n x y z, mode sphere|up|ring|in|disc|down, sp[a,b], r(半徑), life[a,b], size[a,b], c1 c2, grav drag swirl kind, spread(秒) */
  const burst = (o) => {
    const P = pool(), A = P.a, n = Math.floor((o.n || 100) * (V.q || 1));
    const c1 = col3(o.c1), c2 = col3(o.c2 == null ? o.c1 : o.c2);
    const sp = o.sp || [2, 6], li = o.life || [0.5, 1.2], si = o.size || [0.12, 0.3];
    for (let j = 0; j < n; j++) {
      const i = P.i; P.i = (P.i + 1) % PN;
      const th = Math.random() * TAU, u = rand(-1, 1), s = rand(sp[0], sp[1]);
      let px = o.x, py = o.y == null ? 0.5 : o.y, pz = o.z, vx = 0, vy = 0, vz = 0;
      const R = o.r || 0;
      const m = o.mode || 'sphere';
      if (m === 'sphere') { const q = Math.sqrt(1 - u * u); vx = Math.cos(th) * q * s; vy = Math.abs(u) * s * (o.upK || 1); vz = Math.sin(th) * q * s; }
      else if (m === 'up') { const q = rand(0, o.cone || 0.35); vx = Math.cos(th) * q * s; vy = s; vz = Math.sin(th) * q * s; px += Math.cos(th) * R * Math.random(); pz += Math.sin(th) * R * Math.random(); }
      else if (m === 'ring') { vx = Math.cos(th) * s; vz = Math.sin(th) * s; vy = rand(0, 0.6) * s * (o.upK || 0.3); px += Math.cos(th) * R; pz += Math.sin(th) * R; }
      else if (m === 'in') { const rr = R * rand(0.7, 1.15); px += Math.cos(th) * rr; pz += Math.sin(th) * rr; py += rand(0, o.h || 1.5); vx = -Math.cos(th) * s; vz = -Math.sin(th) * s; vy = (o.y == null ? 0.5 : o.y) - py; }
      else if (m === 'disc') { const rr = R * Math.sqrt(Math.random()); px += Math.cos(th) * rr; pz += Math.sin(th) * rr; vy = s; vx = rand(-0.3, 0.3); vz = rand(-0.3, 0.3); }
      else if (m === 'dir') { const th2 = (o.ang || 0) + rand(-1, 1) * (o.cone || 0.5); vx = Math.cos(th2) * s; vz = Math.sin(th2) * s; vy = rand(0.1, 0.7) * s * (o.upK || 0.5); }
      else if (m === 'down') { const rr = R * Math.sqrt(Math.random()); px += Math.cos(th) * rr; pz += Math.sin(th) * rr; py = rand(5, 9); vy = -s; vx = (o.wind || 0) * s; vz = rand(-0.2, 0.2); }
      A.position.array.set([px, py, pz], i * 3);
      A.aV.array.set([vx, vy, vz], i * 3);
      A.aO.array.set([o.ox == null ? o.x : o.ox, 0, o.oz == null ? o.z : o.oz], i * 3);
      A.aT.array.set([U.now + (o.spread ? Math.random() * o.spread : 0) + (o.delay || 0), rand(li[0], li[1]), rand(si[0], si[1]), Math.random()], i * 4);
      const mix = Math.random() * (o.mix == null ? 0.5 : o.mix);
      A.aC.array.set([c1.r + (c2.r - c1.r) * mix, c1.g + (c2.g - c1.g) * mix, c1.b + (c2.b - c1.b) * mix], i * 3);
      A.aC2.array.set([c2.r, c2.g, c2.b], i * 3);
      A.aK.array.set([o.grav || 0, o.drag == null ? 1.5 : o.drag, (o.swirl || 0) * rand(0.7, 1.3), o.kind || 0], i * 4);
    }
    P.dirty = true;
  };

  /* ═════════ 後製 ═════════ */
  let PO = null;
  const VS_Q = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy * 2., 0., 1.); }`;
  const post = (R) => {
    const T = THREE, sz = R.getDrawingBufferSize(new T.Vector2());
    const w = Math.max(2, Math.floor(sz.x)), h = Math.max(2, Math.floor(sz.y));
    if (PO && PO.w === w && PO.h === h) return PO;
    if (PO) { R.getContext().deleteTexture(PO.glt); [PO.a, PO.b, PO.c, PO.d].forEach(t => t.dispose()); }
    else {
      const qs = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      const mk = (fs, uni) => new T.ShaderMaterial({ uniforms: uni, vertexShader: VS_Q, fragmentShader: fs, depthTest: false, depthWrite: false });
      const bright = mk(`uniform sampler2D tS; uniform vec2 uTx; uniform float uTh; varying vec2 vUv;
        void main(){ vec3 c = (texture2D(tS, vUv + uTx * vec2(-1., -1.)).rgb + texture2D(tS, vUv + uTx * vec2(1., -1.)).rgb
            + texture2D(tS, vUv + uTx * vec2(-1., 1.)).rgb + texture2D(tS, vUv + uTx * vec2(1., 1.)).rgb) * .25;
          float m = max(c.r, max(c.g, c.b)); float w = max(m - uTh, 0.) / max(m, 1e-3) / (1. - uTh);
          gl_FragColor = vec4(c * w, 1.); }`, { tS: { value: null }, uTx: { value: new T.Vector2() }, uTh: { value: (V.GLAM == null ? 2 : V.GLAM) > 1.5 ? 0.66 : 0.88 } });   // 華麗度高時門檻放低:有顏色的光也會泛光
      const blur = mk(`uniform sampler2D tS; uniform vec2 uD; varying vec2 vUv;
        void main(){ vec3 c = texture2D(tS, vUv).rgb * .227;
          c += (texture2D(tS, vUv + uD * 1.385).rgb + texture2D(tS, vUv - uD * 1.385).rgb) * .316;
          c += (texture2D(tS, vUv + uD * 3.231).rgb + texture2D(tS, vUv - uD * 3.231).rgb) * .07;
          gl_FragColor = vec4(c, 1.); }`, { tS: { value: null }, uD: { value: new T.Vector2() } });
      const comp = mk(`uniform sampler2D tS, tB1, tB2; uniform float uBl, uCA, uVig, uAsp, uDim; uniform vec3 uFl, uTint; uniform vec4 uW[4];
        varying vec2 vUv;
        void main(){
          vec2 off = vec2(0.); float ca = uCA;
          for (int i = 0; i < 4; i++) { vec4 w = uW[i]; if (w.w > 0.) {
            vec2 d = vUv - w.xy; d.x *= uAsp; float r = length(d);
            float band = .03 + w.z * .18; float x = (r - w.z) / band; float s = x * exp(-x * x);
            vec2 n = d / max(r, 1e-4); n.x /= uAsp;
            off -= n * s * w.w * .045; ca += abs(s) * w.w * 1.4; } }
          vec2 u = vUv + off, dir = (u - .5) * ca * .012;
          vec3 c = vec3(texture2D(tS, u + dir).r, texture2D(tS, u).g, texture2D(tS, u - dir).b);
          vec3 bl = texture2D(tB1, u).rgb * 1.1 + texture2D(tB2, u).rgb * .6;
          float mx = max(c.r, max(c.g, c.b)), keep = smoothstep(.45, .92, mx);
          c *= mix(1. - uDim, 1., keep);
          float lu = dot(c, vec3(.299, .587, .114)); c = max(mix(vec3(lu), c, 1. + uDim * keep * .9), 0.);
          c += bl * uBl * uTint;
          c += uFl;
          vec2 q = vUv - .5; q.x *= uAsp * .8;
          c *= 1. - uVig * smoothstep(.15, .75, length(q));
          vec3 e = max(c - .74, 0.); c = min(c, vec3(.74)) + (1. - exp(-e * 2.5)) * .26;
          gl_FragColor = vec4(c, 1.); }`,
      { tS: { value: null }, tB1: { value: null }, tB2: { value: null }, uBl: { value: 0 }, uDim: { value: 0 }, uCA: { value: 0 }, uVig: { value: 0 }, uAsp: { value: 1 },
        uFl: { value: new T.Vector3() }, uTint: { value: new T.Vector3(1, 1, 1) }, uW: { value: [0, 1, 2, 3].map(() => new T.Vector4()) } });
      const quad = new T.Mesh(new T.PlaneGeometry(1, 1), bright);
      quad.frustumCulled = false;
      qs.add(quad);
      PO = { qs, cam, quad, bright, blur, comp };
    }
    const rt = (k) => new T.WebGLRenderTarget(Math.max(2, Math.floor(w / k)), Math.max(2, Math.floor(h / k)),
      { minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, stencilBuffer: false });
    PO.w = w; PO.h = h;
    /* 畫面複製用的貼圖自己建:畫面緩衝沒有 alpha(RGB),three 的貼圖只收 RGBA,直接複製會失敗 */
    const gl = R.getContext();
    PO.tex = new T.Texture();
    PO.glt = gl.createTexture();
    const tp = R.properties.get(PO.tex);
    tp.__webglTexture = PO.glt; tp.__webglInit = true;
    R.state.bindTexture(gl.TEXTURE_2D, PO.glt);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, w, h, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
    R.state.unbindTexture();
    PO.a = rt(4); PO.b = rt(4); PO.c = rt(8); PO.d = rt(8);
    return PO;
  };
  const pass = (R, mat, target) => { PO.quad.material = mat; R.setRenderTarget(target); R.render(PO.qs, PO.cam); };
  const compose = (G) => {
    const R = G.renderer, P = post(R), T = THREE;
    const prevAuto = R.autoClear, prevT = R.getRenderTarget();
    const gl = R.getContext();
    R.state.bindTexture(gl.TEXTURE_2D, P.glt);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, P.w, P.h);
    R.state.unbindTexture();
    R.autoClear = true;
    const B = P.bright.uniforms, L = P.blur.uniforms;
    /* 泛光門檻:華麗度高時放低(有顏色的光也發亮);淡色系的招放回高一點,免得整片白 */
    if ((V.GLAM == null ? 2 : V.GLAM) > 1.5) { const q = U.pal ? col3(U.pal[0]) : null, lum = q ? 0.3 * q.r + 0.59 * q.g + 0.11 * q.b : 0;
      B.uTh.value = lum > 0.55 ? Math.min(0.88, 0.66 + (lum - 0.55) * 1.1) : 0.66; }
    B.tS.value = P.tex; B.uTx.value.set(1 / P.w, 1 / P.h); pass(R, P.bright, P.a);
    L.tS.value = P.a.texture; L.uD.value.set(1 / P.a.width, 0); pass(R, P.blur, P.b);
    L.tS.value = P.b.texture; L.uD.value.set(0, 1 / P.a.height); pass(R, P.blur, P.a);
    L.tS.value = P.a.texture; L.uD.value.set(2 / P.a.width, 0); pass(R, P.blur, P.c);
    L.tS.value = P.c.texture; L.uD.value.set(0, 1 / P.c.height); pass(R, P.blur, P.d);
    L.tS.value = P.d.texture; L.uD.value.set(1.5 / P.c.width, 0); pass(R, P.blur, P.c);
    L.tS.value = P.c.texture; L.uD.value.set(0, 1.5 / P.c.height); pass(R, P.blur, P.d);
    const C = P.comp.uniforms;
    C.tS.value = P.tex; C.tB1.value = P.a.texture; C.tB2.value = P.d.texture;
    C.uBl.value = U.bloomK; C.uDim.value = U.dim; C.uCA.value = U.ca; C.uVig.value = U.vig; C.uAsp.value = P.w / P.h;
    C.uFl.value.set(U.flash[0] * U.flashK, U.flash[1] * U.flashK, U.flash[2] * U.flashK);
    const tint = U.pal ? col3(U.pal[0]).lerp(new T.Color(1, 1, 1), 0.12) : new T.Color(1, 1, 1);
    C.uTint.value.set(tint.r, tint.g, tint.b);
    const cam = G.camera, pv = new T.Vector3();
    for (let i = 0; i < 4; i++) {
      const w = U.waves[i], o = C.uW.value[i];
      if (!w) { o.set(0, 0, 0, 0); continue; }
      pv.set(w.x, 0.3, w.z).project(cam);
      const k = clamp(w.t / w.max, 0, 1);
      o.set(pv.x * 0.5 + 0.5, pv.y * 0.5 + 0.5, 0.02 + k * w.size, w.str * (1 - k) * Math.min(1, w.t / 0.05));
    }
    pass(R, P.comp, null);
    R.setRenderTarget(prevT);
    R.autoClear = prevAuto;
  };

  /* ═════════ 音效(只在音效開著時) ═════════ */
  /* 地下城自己的聲音(08-audio.js)開著時,大招的聲音由那邊的組合技音效負責,這幾聲讓開,不疊兩次 */
  const AU = { ok: () => !(typeof ArcAudio !== 'undefined' && ArcAudio.on()) &&
                         typeof SFX !== 'undefined' && SFX.enabled && SFX.enabled() && SFX.ctx && SFX.ctx(), noise: null };
  const noiseBuf = (ctx) => {
    if (AU.noise) return AU.noise;
    const b = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return (AU.noise = b);
  };
  const snd = {
    boom(vol) {
      const ctx = AU.ok(); if (!ctx) return;
      const t = ctx.currentTime, src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = noiseBuf(ctx); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(60, t + 0.9);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32 * (vol || 1), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      src.connect(lp).connect(g).connect(ctx.destination); src.start(t); src.stop(t + 1.2);
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.7);
      og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(0.28 * (vol || 1), t + 0.015); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
      o.connect(og).connect(ctx.destination); o.start(t); o.stop(t + 0.85);
    },
    whoosh(dur, up) {
      const ctx = AU.ok(); if (!ctx) return;
      const t = ctx.currentTime, src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = noiseBuf(ctx); bp.type = 'bandpass'; bp.Q.value = 1.4;
      bp.frequency.setValueAtTime(up ? 250 : 2200, t); bp.frequency.exponentialRampToValueAtTime(up ? 2600 : 300, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(bp).connect(g).connect(ctx.destination); src.start(t); src.stop(t + dur + 0.05);
    },
    shimmer(base) {
      const ctx = AU.ok(); if (!ctx) return;
      const t = ctx.currentTime;
      [1, 1.5, 2, 2.52].forEach((m, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = (base || 880) * m;
        g.gain.setValueAtTime(0.0001, t + i * 0.05); g.gain.exponentialRampToValueAtTime(0.05, t + i * 0.05 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
        o.connect(g).connect(ctx.destination); o.start(t + i * 0.05); o.stop(t + 1.25);
      });
    },
    zap() {
      const ctx = AU.ok(); if (!ctx) return;
      const t = ctx.currentTime, src = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = noiseBuf(ctx); hp.type = 'highpass'; hp.frequency.value = 1800;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.2, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      src.connect(hp).connect(g).connect(ctx.destination); src.start(t); src.stop(t + 0.2);
    }
  };
  const S = (name, ...a) => { try { snd[name](...a); } catch (e) { } };

  /* ═════════ 演出零件 ═════════ */
  const wave = (x, z, str, size, max) => {
    U.waves.push({ x, z, t: 0, max: max || 0.7, str: (str || 1) * 0.55, size: size || 0.45 });
    if (U.waves.length > 4) U.waves.shift();
  };
  const flash = (c, k) => { const q = col3(c); U.flash = [q.r, q.g, q.b]; U.flashK = Math.min(0.12, Math.max(U.flashK, k || 0.1)); };
  const punch = (x, z, s, pal, o) => {       // 一次大爆:序列火球 + 環 + 粒子 + 扭曲 + 閃 + 晃
    o = o || {};
    boom(x, 0.9 * s, z, 2.6 * s, pal, { life: 0.95 });
    boom(x + rand(-0.4, 0.4) * s, 0.7 * s, z + rand(-0.3, 0.3) * s, 1.8 * s, pal, { life: 0.8, c2: 1, op: 0.8 });
    shockRing(x, z, 3.6 * s, pal, { life: 0.6 });
    if (s > 0.8) shockRing(x, z, 5.4 * s, pal, { life: 0.85, c2: 1, op: 0.6 });
    const G2 = V.GLAM == null ? 2 : V.GLAM, gk = 1 + 0.35 * (G2 - 1);
    burst({ x, y: 0.6, z, n: 260 * s * gk, mode: 'sphere', sp: [3, 11 * s], life: [0.4, 1.1], size: [0.1, 0.26], c1: pal[2], c2: pal[0], drag: 2.2, grav: 4, kind: 1 });
    burst({ x, y: 0.4, z, n: 120 * s * gk, mode: 'ring', sp: [5, 9 * s], life: [0.35, 0.7], size: [0.25, 0.5], c1: pal[0], c2: pal[1], drag: 3.5, kind: 0 });
    burst({ x, y: 0.3, z, n: 80 * s * gk, mode: 'up', r: 1.2 * s, sp: [2, 6], life: [0.8, 1.6 * gk], size: [0.06, 0.14], c1: pal[2], c2: pal[1], drag: 0.6, grav: -0.5, kind: 2 });
    if (G2 > 1.5) {   // 大招的一爆:白熱芯、大四芒星、一圈慢慢升起的餘燼、地上一道細光柱
      rays(x, 1.2, z, 7 * s, [pal[2], pal[2], 0xffffff], { life: 0.22, n: 4, op: 0.9 });
      rays(x, 1.0, z, 5 * s, pal, { life: 0.6, n: 12, op: 0.5 });
      pillar(x, z, 0.7 * s, 5 * s, pal, { life: 0.7, tin: 0.06, op: 0.8 });
      burst({ x, y: 0.3, z, n: 60 * s, mode: 'disc', r: 2.6 * s, sp: [0.4, 1.4], life: [1.4, 2.4], size: [0.06, 0.14], c1: pal[2], c2: pal[0], drag: 0.4, grav: -0.2, kind: 2, spread: 0.8 });
    }
    wave(x, z, o.str || 1, 0.32 + 0.2 * s, 0.75);
    flash(pal[2], (o.fl == null ? 0.45 : o.fl) * 0.35);
    U.bloomK = Math.max(U.bloomK, U.weak ? 0.4 : 0.52);
    if (s >= 1.1 && !U.kicked) { U.kicked = true; U.shk = 0.1; }   // 只在主要那一下輕晃一次
    S('boom', 0.6 + 0.5 * s);
  };
  const gather = (x, z, R, pal, dur) => {
    burst({ x, y: 0.8, z, n: 140, mode: 'in', r: R * 1.6, h: 2.5, sp: [R * 1.6 / dur, R * 2.2 / dur], life: [dur * 0.8, dur], size: [0.1, 0.22], c1: pal[0], c2: pal[1], drag: 0.01, kind: 1, swirl: 2.5 });
    S('whoosh', dur, true);
  };

  /* ═════════ 八種演出 ═════════
     每個大招 = 一種演出 + 自己的顏色、法陣紋樣與造型 */
  const ARC = {
    nova(x, z, R, pal, C) {
      gather(x, z, R, pal, 0.5);
      rays(x, 1.4, z, R * 2.4, pal, { life: 0.9, n: C.n || 16 });
      at(0.5, () => { punch(x, z, 1.25, pal, { str: 1.3, fl: 0.6 }); rays(x, 1.2, z, R * 3, pal, { life: 1.3, n: C.n || 16, c: 1 }); });
      at(0.75, () => punch(x + rand(-1, 1), z + rand(-1, 1), 0.8, pal));
      at(1.05, () => { shockRing(x, z, R * 2.6, pal, { life: 1, c2: 1, op: 0.7 }); wave(x, z, 0.8, 0.7, 1); });
      at(1.3, () => burst({ x, y: 0.2, z, n: 200, mode: 'disc', r: R * 1.4, sp: [0.6, 2.2], life: [1, 1.8], size: [0.06, 0.14], c1: pal[2], c2: pal[0], drag: 0.4, kind: 2 }));
    },
    pillar(x, z, R, pal, C) {
      gather(x, z, R, pal, 0.35);
      at(0.3, () => {
        pillar(x, z, R * 0.32, 11, pal, { life: 1.7, grow: true });
        pillar(x, z, R * 0.55, 9, pal, { life: 1.4, op: 0.35 });
        punch(x, z, 1, pal, { str: 1.1 });
        rays(x, 2.5, z, R * 2.6, pal, { life: 1.6, n: C.n || 12 });
        S('shimmer', C.tone || 660);
      });
      for (let i = 0; i < 10; i++) at(0.35 + i * 0.12, () => burst({ x, y: 0.2, z, n: 50, mode: 'up', r: R * 0.5, sp: [5, 10], cone: 0.15, life: [0.6, 1.1], size: [0.1, 0.24], c1: pal[2], c2: pal[0], drag: 0.4, swirl: 3, kind: i % 2 }));
      for (let i = 0; i < 3; i++) at(0.5 + i * 0.35, () => shockRing(x, z, R * 1.9, pal, { life: 0.6, c2: i % 2 }));
      at(1.75, () => punch(x, z, 0.9, pal, { fl: 0.3 }));
    },
    rain(x, z, R, pal, C) {
      gather(x, z, R, pal, 0.3);
      const n = C.n || 8;
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + rand(-0.3, 0.3), rr = i === n - 1 ? 0 : R * rand(0.35, 1);
        const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr * 0.8, t = 0.28 + i * 0.13;
        at(t - 0.16, () => { pillar(px, pz, 0.16, 12, pal, { life: 0.22, op: 0.9 }); burst({ x: px, z: pz, n: 30, mode: 'down', r: 0.2, sp: [24, 30], life: [0.25, 0.3], size: [0.14, 0.24], c1: pal[2], c2: pal[0], drag: 0, kind: 1 }); });
        at(t, () => { punch(px, pz, i === n - 1 ? 1.15 : 0.62, pal, { str: 0.8, fl: 0.22 }); });
      }
    },
    vortex(x, z, R, pal, C) {
      const dual = C.dual;
      for (let i = 0; i < 14; i++) at(i * 0.1, () => {
        const pc = (dual && i % 2) ? [pal[1], pal[0], pal[2]] : pal;
        burst({ x, y: 0.4, z, n: 70, mode: 'ring', r: R * 1.3, sp: [-R * 1.1, -R * 0.6], upK: 0.2, life: [0.9, 1.3], size: [0.12, 0.3], c1: pc[0], c2: pc[2], drag: 0.8, swirl: C.sw || 4.5, kind: i % 3 === 0 ? 1 : 0 });
        burst({ x, y: 0.3, z, n: 20, mode: 'up', r: 0.6, sp: [4, 8], life: [0.6, 1], size: [0.08, 0.18], c1: pc[2], c2: pc[0], drag: 0.5, swirl: 6, kind: 2 });
      });
      pillar(x, z, R * 0.22, 8, pal, { life: 1.5, op: 0.7, grow: true });
      S('whoosh', 1.4, true);
      for (let i = 0; i < 4; i++) at(0.2 + i * 0.3, () => shockRing(x, z, R * 2.2, dual && i % 2 ? [pal[1], pal[0], pal[2]] : pal, { life: 0.5, op: 0.6 }));
      at(1.45, () => { punch(x, z, 1.25, pal, { str: 1.3, fl: 0.55 }); if (dual) boom(x, 1, z, 4, [pal[1], pal[0], pal[2]], { life: 0.9 }); rays(x, 1, z, R * 3.6, pal, { life: 1, n: C.n || 10 }); });
    },
    domain(x, z, R, pal, C) {
      gather(x, z, R, pal, 0.3);
      at(0.25, () => { dome(x, z, R * 1.45, pal, { life: 2.1 }); shockRing(x, z, R * 3, pal, { life: 0.7 }); wave(x, z, 0.9, 0.55, 0.8); flash(pal[0], 0.3); S('boom', 0.6); });
      const k = C.n || 6;
      for (let i = 0; i < k; i++) {
        const a = i / k * TAU;
        at(0.45 + i * 0.07, () => { const px = x + Math.cos(a) * R * 1.35, pz = z + Math.sin(a) * R * 1.35; pillar(px, pz, 0.3, 6, pal, { life: 1.5, grow: true, op: 0.9 }); burst({ x: px, y: 0.2, z: pz, n: 40, mode: 'up', r: 0.3, sp: [3, 7], life: [0.6, 1], size: [0.08, 0.18], c1: pal[2], c2: pal[0], kind: 1 }); });
      }
      for (let i = 0; i < 8; i++) at(0.5 + i * 0.15, () => burst({ x, y: 0.1, z, n: 40, mode: 'disc', r: R * 1.3, sp: [0.5, 2], life: [0.8, 1.4], size: [0.1, 0.22], c1: pal[0], c2: pal[2], drag: 0.3, kind: 0, swirl: 1 }));
      at(1.9, () => punch(x, z, 1.2, pal, { str: 1.2, fl: 0.5 }));
    },
    storm(x, z, R, pal, C) {
      U.vig = Math.max(U.vig, 0.5);
      const n = C.n || 12;
      for (let i = 0; i < n; i++) at(0.15 + i * 0.12 + rand(0, 0.05), () => {
        const a = Math.random() * TAU, rr = R * Math.sqrt(Math.random()) * 1.2;
        const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr * 0.8;
        bolt(px + rand(-2, 2), 10, pz - 2, px, 0.1, pz, i % 3 === 2 ? [pal[1], pal[0], pal[2]] : pal, { w: 0.4 });
        boom(px, 0.6, pz, 1.4, pal, { life: 0.45, op: 0.6 });
        shockRing(px, pz, 2, pal, { life: 0.4 });
        burst({ x: px, y: 0.2, z: pz, n: 60, mode: 'sphere', sp: [3, 8], life: [0.3, 0.7], size: [0.08, 0.18], c1: pal[2], c2: pal[0], drag: 2, grav: 6, kind: 1 });
        flash(pal[2], 0.08); U.bloomK = Math.max(U.bloomK, 0.55); wave(px, pz, 0.5, 0.25, 0.4);
        S('zap');
      });
      if (C.rainy) for (let i = 0; i < 12; i++) at(i * 0.13, () => burst({ x, z, n: 50, mode: 'down', r: R * 1.8, sp: [12, 16], wind: 0.25, life: [0.4, 0.6], size: [0.05, 0.1], c1: pal[0], c2: pal[2], drag: 0, kind: 0 }));
      at(0.15 + n * 0.12, () => punch(x, z, 1.1, pal, { str: 1.1 }));
    },
    slash(x, z, R, pal, C) {
      gather(x, z, R, pal, 0.25);
      const cuts = C.n || 1;
      for (let c = 0; c < cuts; c++) at(0.25 + c * 0.32, () => {
        const ang = (C.ang || -0.5) + c * 1.15;
        const dx = Math.cos(ang), dz = Math.sin(ang);
        const L = R * 2.6;
        const pc = c % 2 ? [pal[1], pal[0], pal[2]] : pal;
        bolt(x - dx * L, 0.8, z - dz * L, x + dx * L, 0.8, z + dz * L, pc, { w: 0.45, jit: 0.06, life: 0.4, branch: true });
        bolt(x - dx * L, 0.9, z - dz * L, x + dx * L, 0.9, z + dz * L, pc, { w: 0.9, jit: 0.02, life: 0.25, branch: true, op: 0.5 });
        for (let i = 0; i < 6; i++) at(0.03 * i, () => { const t = (i / 5) * 2 - 1; boom(x + dx * L * t * 0.8, 0.6, z + dz * L * t * 0.8, 1.4, pc, { life: 0.6, op: 0.7 }); });
        burst({ x, y: 0.7, z, n: 200, mode: 'sphere', sp: [4, 12], life: [0.3, 0.8], size: [0.08, 0.2], c1: pc[2], c2: pc[0], drag: 2.5, kind: 1 });
        wave(x, z, 1.1, 0.5, 0.6); flash(pc[2], 0.12); U.bloomK = Math.max(U.bloomK, 0.6);
        S('whoosh', 0.25, false); S('boom', 0.7);
      });
      at(0.3 + cuts * 0.32, () => punch(x, z, 1.1, pal, { str: 1.2 }));
    },
    summon(x, z, R, pal, C) {
      gather(x, z, R, pal, 0.4);
      const shape = C.shape || 'bird';
      const by = 2.6, bz = z + 1.6;
      const body = V.form && V.form({ shape, x, y: by, z: bz, s: 3.2 * (C.s || 1), color: pal[0], hot: pal[2], life: 1.5, fin: 0.25, fout: 0.3,
        rx: C.rx == null ? -0.9 : C.rx, ro: 41,
        anim: (k, el, m) => {
          const d = el < 0.9 ? 0 : Math.min(1, (el - 0.9) / 0.4);
          m.position.y = by + Math.sin(el * 3) * 0.2 - d * d * (by - 0.4); m.position.z = bz - d * 1.6;
          m.rotation.y = Math.sin(el * 1.4) * 0.3;
        } });
      rays(x, by, bz - 0.3, 6.5 * (C.s || 1), pal, { life: 1.4, n: C.n || 14, op: 0.8 });
      for (let i = 0; i < 9; i++) at(0.15 + i * 0.1, () => burst({ x, y: by, z: bz, n: 40, mode: 'sphere', sp: [1, 3], life: [0.6, 1], size: [0.12, 0.26], c1: pal[2], c2: pal[0], drag: 1, grav: 1.5, kind: i % 2 }));
      S('shimmer', C.tone || 520);
      at(1.25, () => { punch(x, z, 1.35, pal, { str: 1.4, fl: 0.6 }); pillar(x, z, R * 0.35, 8, pal, { life: 0.8 }); });
      at(1.55, () => punch(x + rand(-1, 1), z + rand(-1, 1), 0.7, pal));
      return body;
    },
    meteor(x, z, R, pal, C) {
      U.vig = Math.max(U.vig, 0.35);
      const sx = x - 4, sy = 12, sz = z - 6, T0 = 0.75;
      const o = new THREE.Object3D();
      add(o, T0, (k, el) => {
        const e = k * k;
        const px = sx + (x - sx) * e, py = sy + (0.6 - sy) * e, pz = sz + (z - sz) * e;
        o.position.set(px, py, pz);
        burst({ x: px, y: py, z: pz, n: 14, mode: 'sphere', sp: [0.2, 1.2], life: [0.3, 0.6], size: [0.35, 0.7], c1: pal[2], c2: pal[0], drag: 1, kind: 0 });
        burst({ x: px, y: py, z: pz, n: 6, mode: 'sphere', sp: [1, 3], life: [0.4, 0.8], size: [0.08, 0.16], c1: pal[2], c2: pal[1], drag: 1, kind: 2 });
      });
      if (V.form) V.form({ shape: C.shape || 'sphere', x: sx, y: sy, z: sz, s: 1.3 * (C.s || 1), color: pal[0], hot: pal[2], life: T0, fin: 0.05, fout: 0.02, ro: 41,
        anim: (k, el, m) => { m.position.copy(o.position); m.rotation.x += 0.1; m.rotation.z += 0.07; } });
      rays(sx, sy, sz, 3, pal, { life: T0, op: 0.9, n: 8 });
      S('whoosh', T0, false);
      at(T0 - 0.05, () => {
        punch(x, z, 1.5, pal, { str: 1.6, fl: 0.7 });
        boom(x, 1.6, z, 6, pal, { life: 1.3, c2: 1 });
        shockRing(x, z, R * 3.2, pal, { life: 1.1, c2: 1 });
        burst({ x, y: 0.3, z, n: 150, mode: 'sphere', sp: [5, 10], upK: 1.4, life: [0.8, 1.4], size: [0.12, 0.26], c1: pal[1], c2: 0x221a14, drag: 0.6, grav: 9, kind: 2 });
      });
      at(T0 + 0.35, () => punch(x + rand(-1, 1), z + rand(-1, 1), 0.7, pal));
    },
    aura(x, z, R, pal, C) {
      const G = V.G, p = G.p;
      gather(p.x, p.z, 2, pal, 0.3);
      at(0.25, () => { pillar(p.x, p.z, 0.9, 7, pal, { life: 1.6, grow: true }); punch(p.x, p.z, 1, pal, { str: 1.1 }); rays(p.x, 1.2, p.z, 7, pal, { life: 1.4, n: 18 }); });
      for (let i = 0; i < 14; i++) at(0.3 + i * 0.1, () => burst({ x: G.p.x, y: 0.2, z: G.p.z, n: 40, mode: 'up', r: 1, sp: [3, 7], life: [0.5, 0.9], size: [0.12, 0.26], c1: pal[2], c2: pal[0], drag: 0.6, swirl: 5, kind: i % 3 === 0 ? 1 : 2 }));
      for (let i = 0; i < 3; i++) at(0.4 + i * 0.4, () => { shockRing(G.p.x, G.p.z, 6, pal, { life: 0.55, c2: i % 2 }); wave(G.p.x, G.p.z, 0.7, 0.35, 0.5); S('boom', 0.4); });
    }
  };

  /* ═════════ 42 個大招的設定 ═════════
     a 演出  c [主色, 副色, 最亮]  m 法陣紋樣(0 符文 1 卦 2 星 3 煉金)  n 每派細節數 */
  const R_ = 0, IC = 1, AS = 2, AL = 3;
  const ULT = {
    /* 符文:北歐石刻,法陣八輻 */
    berserk:     { a: 'aura',   c: [0xff3a1a, 0xffa020, 0xfff0c0], m: R_, n: 8 },
    blizzard:    { a: 'storm',  c: [0x6fc8ff, 0x3a6cff, 0xd8f4ff], m: R_, n: 8, rainy: true },
    earthDomain: { a: 'domain', c: [0xffb020, 0x8a5a20, 0xfff0b0], m: R_, n: 8 },
    fateSpikes:  { a: 'rain',   c: [0xc040ff, 0xff3060, 0xffe0ff], m: R_, n: 9 },
    nirvana:     { a: 'pillar', c: [0x5cff8a, 0xffd040, 0xf0fff0], m: R_, n: 12, tone: 784 },
    ragnarok:    { a: 'slash',  c: [0xff7a10, 0xffd040, 0xfff4d0], m: R_, n: 2, ang: -0.35 },
    stormSym:    { a: 'storm',  c: [0x6ab8ff, 0xb070ff, 0xf0f8ff], m: R_, n: 14 },
    /* 塔羅:神秘學金紫 */
    tBabel:      { a: 'pillar', c: [0xa070ff, 0x6a6a90, 0xf4e8ff], m: AL, n: 7, tone: 440 },
    tCrown:      { a: 'summon', c: [0xffc030, 0xff7aa0, 0xfff6d0], m: AL, n: 7, shape: 'crest', tone: 660 },
    tDoom:       { a: 'domain', c: [0xff2a40, 0x2a0a40, 0xffc0c0], m: AL, n: 7 },
    tGenesis:    { a: 'vortex', c: [0x50b0ff, 0xff60c8, 0xfff0ff], m: AL, n: 14, dual: true },
    tKarma:      { a: 'slash',  c: [0xffd060, 0xff60a0, 0xfff6e0], m: AL, n: 2, ang: -0.8 },
    tReverse:    { a: 'vortex', c: [0x40e0ff, 0xffc040, 0xf0ffff], m: AL, n: 10, sw: -5 },
    tSupernova:  { a: 'nova',   c: [0x6aa8ff, 0xffa030, 0xfff0c8], m: AL, n: 20 },
    /* 易經:卦爻,法陣八卦 */
    iDual:       { a: 'vortex', c: [0xff4a20, 0x40c0ff, 0xfff0e0], m: IC, n: 8, dual: true },
    iFengyu:     { a: 'storm',  c: [0x60ffd0, 0x4080ff, 0xf0fff8], m: IC, n: 10, rainy: true },
    iLiangyi:    { a: 'domain', c: [0xd0c8ff, 0x302850, 0xfff4d0], m: IC, n: 8 },
    iShift:      { a: 'vortex', c: [0xffd040, 0x5040ff, 0xfff8e0], m: IC, n: 8, dual: true, sw: 5.5 },
    iSwamp:      { a: 'rain',   c: [0xd0a040, 0x40c080, 0xfff0c0], m: IC, n: 9 },
    iTaishan:    { a: 'meteor', c: [0xffa030, 0x8a6a40, 0xfff0c0], m: IC, n: 8, shape: 'crest', s: 1.6 },
    iThunder:    { a: 'storm',  c: [0xb070ff, 0x60d0ff, 0xf8f0ff], m: IC, n: 15 },
    /* 星象:十二宮星圖 */
    aMoonTide:   { a: 'summon', c: [0x9ac8ff, 0x4070ff, 0xf4f8ff], m: AS, n: 12, shape: 'sphere', rx: 0, s: 0.4, tone: 523 },
    aNine:       { a: 'rain',   c: [0xb070ff, 0xffc850, 0xfff0d8], m: AS, n: 9 },
    aRealmAir:   { a: 'vortex', c: [0x50f0c0, 0x80c0ff, 0xe0fff4], m: AS, n: 12, sw: 6 },
    aRealmEarth: { a: 'meteor', c: [0xd0a050, 0x70c060, 0xfff0d0], m: AS, n: 12, shape: 'crest' },
    aRealmFire:  { a: 'nova',   c: [0xff5010, 0xffb020, 0xfff0c0], m: AS, n: 12 },
    aRealmWater: { a: 'vortex', c: [0x30a0ff, 0x30ffd0, 0xe8f8ff], m: AS, n: 12, sw: -4.5 },
    aSunThrone:  { a: 'pillar', c: [0xffb020, 0xff6010, 0xfff8d0], m: AS, n: 12, tone: 880 },
    /* 干支:天干地支 */
    gzQiEarth:   { a: 'pillar', c: [0xff7a20, 0x8040ff, 0xfff0c0], m: AS, n: 10, tone: 392 },
    gzQiHeaven:  { a: 'slash',  c: [0xffd860, 0xff9a20, 0xfff4d0], m: AS, n: 1, ang: -1.2 },
    gzQiHuman:   { a: 'summon', c: [0x40a0ff, 0x80ffff, 0xf0ffff], m: AS, n: 10, shape: 'fish', tone: 587 },
    gzSanFire:   { a: 'summon', c: [0xff6010, 0xffc020, 0xfff4c0], m: AS, n: 12, shape: 'bird', tone: 698 },
    gzSanMetal:  { a: 'rain',   c: [0xb8c8ff, 0xffc850, 0xf0f4ff], m: AS, n: 10 },
    gzSanWater:  { a: 'vortex', c: [0x2080ff, 0x20e0ff, 0xe0f4ff], m: AS, n: 12, sw: -5 },
    gzSanWood:   { a: 'domain', c: [0x50ff70, 0xb0ff40, 0xf0fff0], m: AS, n: 12 },
    /* 煉金:多邊形符號 */
    alAlbedo3:   { a: 'summon', c: [0xc8dcff, 0x80c0ff, 0xf4f8ff], m: AL, n: 6, shape: 'bird', tone: 988 },
    alCitrin3:   { a: 'nova',   c: [0xffd020, 0xff9010, 0xfffae0], m: AL, n: 16 },
    alNigredo3:  { a: 'domain', c: [0x9040ff, 0x1a1030, 0xe0c0ff], m: AL, n: 6 },
    alOpus:      { a: 'meteor', c: [0xffc030, 0x707080, 0xfff6d0], m: AL, n: 6, shape: 'star' },
    alRubedo3:   { a: 'summon', c: [0xff3020, 0xffa020, 0xfff0c0], m: AL, n: 6, shape: 'bird', tone: 740 },
    alStone:     { a: 'nova',   c: [0xff2050, 0xffc040, 0xfff0f0], m: AL, n: 6 },
    alWedding:   { a: 'vortex', c: [0xff4040, 0xf0f0ff, 0xfff8f0], m: AL, n: 6, dual: true }
  };
  U.ULT = ULT;

  /* 大招打在哪:這一招新生的最大地形 → 敵人重心 → 主角前方 */
  const target = (G, ctx, z0) => {
    const zs = G.zones.slice(z0).filter(z => !z.relic && z.r > 0.3).sort((a, b) => b.r - a.r);
    if (zs.length) return { x: zs[0].x, z: zs[0].z, R: clamp(zs[0].r, 2.2, 4.2) };
    const p = G.p, es = (G.enemies || []).filter(e => e.hp > 0 && e.mesh && Math.hypot(e.x - p.x, e.z - p.z) < 10);
    if (es.length) {
      let x = 0, z = 0; es.forEach(e => { x += e.x; z += e.z; });
      return { x: x / es.length, z: z / es.length, R: 3 };
    }
    const a = ctx && ctx.aim != null ? ctx.aim : p.face;
    return { x: p.x + Math.sin(a) * 4, z: p.z - Math.cos(a) * 4, R: 3 };
  };

  const hookScene = (G) => {
    if (!G.scene._ultAdd) {          // 引擎直接丟進場景的特效(衝擊環、光球)也一起收
      G.scene._ultAdd = true;
      const sa = G.scene.add;
      G.scene.add = function (o) {
        const r = sa.apply(this, arguments);
        if ((U.orig > 0 || U.act > 0) && o && !o._tamed && !U.dead) try { tame(o); } catch (e) { }
        return r;
      };
    }
  };
  const play = (G, def, ctx, z0) => {
    const C = ULT[def.id];
    if (!C || !allowed(G)) return;
    U.scene = G.scene;
    geo(); pool(); atlas();
    const T = target(G, ctx, z0), pal = C.c;
    const cx = C.a === 'aura' ? G.p.x : T.x, cz = C.a === 'aura' ? G.p.z : T.z;
    U.pal = pal;
    /* 鏡頭往大招中心挪一點(主角在畫面下方,敵人在上緣,不挪的話爆點會被切掉) */
    let bx = cx - G.p.x, bz = cz - G.p.z; const bl = Math.hypot(bx, bz), bm = 3.2;
    if (bl > bm) { bx *= bm / bl; bz *= bm / bl; }
    U.cam = { x: bx * 0.45, z: bz * 0.5 };
    patchRender(G.renderer);
    U.act = U.actMax = 3.2;
    U.vig = 0.42; U.bloomK = 0.35; U.dim = 0;
    U.perf.t = 0; U.perf.n = 0;
    circle(cx, cz, T.R * 1.25, pal, { motif: C.m, n: C.n, g: C.m === IC ? 8 : C.m === AS ? 12 : 16, life: 2.8, spin: C.sw ? 0.5 * Math.sign(C.sw) : 0.4 });
    U.kicked = false; U.shk = 0; U.weak = !!WEAK[def.id];
    ARC[C.a](cx, cz, T.R, pal, C);
  };
  V.ultPlay = (G, id) => play(G, { id }, { aim: G.p.face }, G.zones.length);   // 測試用

  /* ═════════ 單招與組合技(分派開放):輕量版 ═════════
     出手:腳下一小圈本派法陣 + 粒子往身上收;彈幕:GPU 粒子拖尾,消失時小爆;
     命中與爆炸:序列火球 + 衝擊環 + 火星 + 一下泛光(0.6 秒),不暗場、不晃。 */
  const SK_ON = { rune: 1, tarot: 1, iching: 1, astro: 1, ganzhi: 1, alchemy: 1 };                                    // 已經做好的派(一批一批開)
  const SCH = {
    rune:    { m: R_, k: [0, 1], spark: 1 },
    tarot:   { m: AL, k: [1, 0], spark: 1 },
    iching:  { m: IC, k: [2, 0], spark: 0 },
    astro:   { m: AS, k: [1, 1], spark: 1 },
    ganzhi:  { m: AS, k: [0, 2], spark: 0 },
    alchemy: { m: AL, k: [2, 1], spark: 0 }
  };
  const ELC = { fire: [0xff5a10, 0xffb040, 0xffe8c0], ice: [0x48b8ff, 0x2a6cff, 0xe0f6ff], water: [0x3a90ff, 0x20c8e0, 0xd8f4ff],
    thunder: [0x9a7aff, 0x5ab0ff, 0xf0ecff], wind: [0x30d8c0, 0x90ffb0, 0xe0fff8], earth: [0xd08a30, 0x8a5a20, 0xfff0c8],
    holy: [0xffc040, 0xffe080, 0xfff8e0], dark: [0x8a40ff, 0x401870, 0xead8ff], wood: [0x5ab838, 0xb0e040, 0xe8ffd0],
    gold: [0xffb020, 0xffe070, 0xfff4d0], metal: [0xc8d0e0, 0x8090b0, 0xf4f8ff], poison: [0x80e040, 0x40a020, 0xe8ffd0],
    none: [0xa0a8ff, 0x7080e0, 0xeef0ff] };
  const KS = {};                                                  // key → { pal, sch, combo }
  const skIndex = () => {
    if (KS._done || typeof ARC_DECKS === 'undefined' || !V.keyOf) return;
    KS._done = true;
    const cfg = V.luxCfg || {};
    for (const sch in ARC_DECKS) {
      const D = ARC_DECKS[sch];
      [[D.cards, 0], [D.combos, 1]].forEach(([list, combo]) => (list || []).forEach(def => {
        if (!def || !def.fx || def.ult) return;
        const k = V.keyOf(def), C = cfg[def.id], E = ELC[def.el || def.elem] || ELC.none;
        let pal = E;
        if (C && C.c != null) {
          const c2 = col3(C.c).lerp(col3(E[1]), 0.45).getHex();
          pal = [C.c, c2, C.h != null ? C.h : E[2]];
        }
        if (pal[2] === 0xffffff) pal = [pal[0], pal[1], col3(pal[0]).lerp(col3(0xffffff), 0.75).getHex()];
        if (k != null && !KS[k]) KS[k] = { pal, sch, combo, id: def.id };
        if (!KS[def.fx]) KS[def.fx] = KS[k];
      }));
    }
  };
  const skOn = (key) => {
    const G = V.G;
    if (key == null || U.dead || !G || !G.opt || !SK_ON[G.opt.school] || !allowed(G)) return null;
    skIndex();
    const k = KS[key];
    return k && SK_ON[k.sch] ? k : null;
  };
  const skReady = (G) => { U.scene = G.scene; geo(); pool(); atlas(); patchRender(G.renderer); };
  /* 華麗度(vfx-library 3.19 起):1 = 舊版;1.6 = 光更亮、粒子更多、留更久。V.GLAM 可以整體調 */
  const GL = () => clamp(V.GLAM == null ? 2 : V.GLAM, 0.5, 2.5);
  const gn = (n) => Math.round(n * GL());
  /* 淡色系(銀、白、粉)疊太多光會變成一團白:越淡越收 */
  const paleK = (pal) => { const c = col3(pal[0]), lum = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; return lum > 0.55 ? clamp(1 - (lum - 0.55) * 2.2, 0.3, 1) : 1; };
  const skPulse = (pal, b) => { if (!(U.sk > 0) && U.act <= 0) { U.perf.t = 0; U.perf.n = 0; } U.sk = Math.max(U.sk || 0, 1.1 + 0.25 * (GL() - 1)); U.bloomK = Math.max(U.bloomK, Math.min(0.62, b * (0.6 + 0.4 * GL()) * 1.25 * paleK(pal))); if (U.act <= 0) U.pal = pal; };
  const skImpact = (x, z, r, K, big) => {
    const pal = K.pal, Sx = SCH[K.sch], s = clamp(r / 1.4, 0.75, 1.3) * (big ? 1.15 : 1);
    /* 淡色系(塔羅的粉紫、白色系)的火球很容易變成一大片白霧,透明度跟著顏色亮度往下調 */
    const lum = (K.lum != null) ? K.lum : (K.lum = (() => { const c = col3(pal[0]); return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; })());
    const pale = lum > 0.62 ? clamp(1 - (lum - 0.62) * 1.6, 0.5, 1) : 1, rr = Math.min(r, 3);
    /* 同一招 0.8 秒內又打到(持續光束、一跳一跳的區域):只留小火花和光環,不再每下爆一團光 */
    const t = V.G ? V.G.time : 0, rep = K._lt != null && t >= K._lt && t - K._lt < 0.8;
    K._lt = t;
    if (rep) {
      boom(x, 0.5, z, 0.8, pal, { life: 0.35, op: 0.35 * pale });
      shockRing(x, z, 1.4 + rr * 0.2, pal, { life: 0.35, op: 0.6 * pale });
      burst({ x, y: 0.5, z, n: 30, mode: 'sphere', sp: [3, 7], life: [0.25, 0.6], size: [0.08, 0.2], c1: pal[0], c2: pal[1], mix: 0.8, drag: 2.4, grav: 3.5, kind: Sx.k[0] });
      return;
    }
    const g = GL(), gs = 1 + 0.25 * (g - 1), gl = 1 + 0.3 * (g - 1);
    /* 命中第一格:一下白熱的芯 + 四芒星(很短,讓打擊有「啪」的感覺) */
    if (g > 1.5) {
      if (V.flash && pale > 0.8) V.flash(x, 0.9, z, 0xffffff, 2.4 * s * pale, 0.09);
      rays(x, 1.0, z, 4.4 * s, [pal[2], pal[2], 0xffffff], { life: 0.16, n: 4, op: 0.9 * pale });
    }
    boom(x, 0.6 * s, z, 1.6 * s * gs, pal, { life: 0.55 * gl, op: 0.85 * pale });
    boom(x + rand(-0.3, 0.3), 0.45 * s, z + rand(-0.3, 0.3), 1.1 * s * gs, pal, { life: 0.45 * gl, c2: 1, op: 0.7 * pale });
    shockRing(x, z, (2.2 * s + rr * 0.4) * gs, pal, { life: 0.45 * gl, op: pale });
    if (big || g > 1.2) shockRing(x, z, (3.0 * s + rr * 0.5) * gs, pal, { life: 0.55 * gl, c2: 1, op: (big ? 0.5 : 0.35) * pale });
    if (big || K.combo || g > 1.2) rays(x, 0.9, z, 2.4 * s * gs, pal, { life: 0.3 * gl, n: 8 + (K.combo ? 4 : 0) + (big ? 2 : 0), op: (big || K.combo ? 0.5 : 0.38) * pale });
    /* 華麗:打中的地方竄起一道細光柱,周圍留一圈慢慢往上飄的光點 */
    if (g > 1.2) pillar(x, z, 0.28 * s, 2.4 * s, pal, { life: 0.42, tin: 0.06, op: 0.75 * pale });
    circle(x, z, (0.9 * s + rr * 0.35) * gs, pal, { motif: Sx.m, n: 6, g: 10, life: 0.7 * gl, tin: 0.08, spin: 2 });
    burst({ x, y: 0.5, z, n: gn((big ? 120 : 75) * s), mode: 'sphere', sp: [3, 9 * s * gs], life: [0.3, 0.8 * gl], size: [0.1, 0.24 * gs], c1: pal[0], c2: pal[1], mix: 0.8, drag: 2.4, grav: 3.5, kind: Sx.k[0] });
    burst({ x, y: 0.3, z, n: gn(40 * s), mode: 'ring', sp: [4, 7 * s * gs], life: [0.25, 0.5 * gl], size: [0.22, 0.42 * gs], c1: pal[0], c2: pal[1], drag: 3.5, kind: Sx.k[1] });
    burst({ x, y: 0.2, z, n: gn(24 * s), mode: 'up', r: 0.8 * s, sp: [2, 5], life: [0.6, 1.1 * gl], size: [0.06, 0.14], c1: pal[2], c2: pal[1], drag: 0.8, grav: -0.4, kind: 2 });
    if (g > 1.2) burst({ x, y: 0.4, z, n: gn(14 * s), mode: 'disc', r: 1.2 * s + rr * 0.3, sp: [0.4, 1.2], life: [0.9, 1.6], size: [0.05, 0.12], c1: pal[2], c2: pal[0], drag: 0.4, grav: -0.2, kind: 2, spread: 0.4 });
    if (V.light && g > 1.2) V.light(x, z, pal[0], (big ? 3.2 : 2.2) * gs, 0.3 + 0.2 * (g - 1));
    if (g > 1.5) {
      /* 光污染等級:餘光留久一點 —— 一團慢慢散的光暈、地上一圈發亮的符文、往上飄很久的火星 */
      boom(x, 0.7 * s, z, 2.4 * s * (0.6 + 0.4 * pale), pal, { life: 1.0, op: 0.45 * pale * pale, c2: 1 });
      circle(x, z, (1.3 * s + rr * 0.4), pal, { motif: Sx.m, n: 8, g: 12, life: 1.3, tin: 0.1, spin: -1.2 });
      burst({ x, y: 0.3, z, n: gn(18 * s), mode: 'up', r: 1.1 * s, cone: 0.25, sp: [0.8, 2.2], life: [1.2, 2.0], size: [0.06, 0.14], c1: pal[2], c2: pal[0], drag: 0.6, grav: -0.15, kind: 2, spread: 0.6 });
      rays(x, 1.0, z, 3.6 * s, pal, { life: 0.5, n: 6, c: 1, op: 0.3 * pale });
    }
    wave(x, z, (big ? 0.45 : 0.3) * gs, 0.2, 0.42);
    skPulse(pal, big ? 0.3 : 0.22);
  };
  /* 舊特效在大範圍招式會鋪出整片發亮的地面貼圖、漩渦和光球,把畫面洗成一片白。
     新特效層開著時(不是大招期間),把這些「會發光的大片東西」收小、調淡;深色的地面痕跡不動。 */
  const skWashOn = () => { const G = V.G; return U.act <= 0 && !U.dead && G && G.opt && SK_ON[G.opt.school] && allowed(G); };
  const capWrap = (name, fix) => {
    const f = V[name];
    if (typeof f !== 'function') return;
    V[name] = function () {
      const a = Array.prototype.slice.call(arguments);
      if (skWashOn()) { const i = a.findIndex(v => v && typeof v === 'object'); if (i >= 0) { const o = fix(a[i]); if (o) a[i] = o; } }
      return f.apply(this, a);
    };
  };
  capWrap('mark', (o) => {
    if (o.normal) return null;
    const r = o.r || 1, al = o.alpha == null ? 1 : o.alpha;
    if (o.map === 'swirl') return Object.assign({}, o, { r: Math.min(r, 2.6), alpha: al * 0.45 });
    if (r > 3.2) return Object.assign({}, o, { r: 3.2 + (r - 3.2) * 0.3, alpha: al * 0.55 });
    return null;
  });
  capWrap('nova', (o) => (o.r || 0) > 3.5 ? Object.assign({}, o, { r: 3.5 + (o.r - 3.5) * 0.3, op: (o.op == null ? 1 : o.op) * 0.6 }) : null);
  capWrap('halo', (o) => (o.size || 0) > 3.2 ? Object.assign({}, o, { size: 3.2 + (o.size - 3.2) * 0.3 }) : null);
  capWrap('decal', (o) => !o.normal && (o.r || 0) > 3.2 ? Object.assign({}, o, { r: 3.2 + (o.r - 3.2) * 0.3, alpha: (o.alpha == null ? 1 : o.alpha) * 0.55 }) : null);
  capWrap('rays', (o) => (o.size || 0) > 3.2 ? Object.assign({}, o, { size: 3.2 + (o.size - 3.2) * 0.3, op: (o.op == null ? 1 : o.op) * 0.7 }) : null);
  if (typeof V.flash === 'function') {       // 大顆的閃光貼片:收小
    const origFlash = V.flash;
    V.flash = function (x, y, z, color, size, life, tex) {
      if (size > 3 && skWashOn()) size = 3 + (size - 3) * 0.35;
      return origFlash.call(this, x, y, z, color, size, life, tex);
    };
  }
  if (typeof V.screen === 'function') {      // 整個畫面加亮的閃光:新層開著時減半
    const origScreen = V.screen;
    V.screen = function (color, op, life, o) {
      if (o && o.add && skWashOn()) op = op * 0.5;
      return origScreen.call(this, color, op, life, o);
    };
  }
  const skLast = {};
  let skPend = [];
  const skTrails = new Map();
  const skZones = [];
  const skHook = (name, fn) => {
    const f = V[name];
    if (typeof f !== 'function') return;
    V[name] = function () {
      const r = f.apply(this, arguments);
      if (!U.dead) try { fn.apply(this, arguments); } catch (e) { console.warn('skillGL', name, e); }
      return r;
    };
  };
  skHook('castMark', (G, ctx) => {
    const def = ctx && ctx.def;
    if (!def || def.ult) return;
    const K = skOn(V.keyOf(def));
    if (!K) return;
    skReady(G);
    const g = GL(), p = G.p, Sx = SCH[K.sch], R = (K.combo ? 1.6 : 1.15) * (1 + 0.2 * (g - 1));
    circle(p.x, p.z, R, K.pal, { motif: Sx.m, n: K.combo ? 8 : 6, g: 12, life: (K.combo ? 0.9 : 0.6) * (1 + 0.3 * (g - 1)), tin: 0.15, spin: 1.2 });
    burst({ x: p.x, y: 0.8, z: p.z, n: gn(K.combo ? 60 : 35), mode: 'in', r: R * 1.4, h: 1.6, sp: [4, 7], life: [0.22, 0.32], size: [0.08, 0.18], c1: K.pal[0], c2: K.pal[2], drag: 0.01, kind: Sx.k[0], swirl: 2 });
    /* 華麗:出手時腳下往上噴一圈光點,組合技再多一道光柱與放射光 */
    if (g > 1.2) {
      const pk = paleK(K.pal);
      burst({ x: p.x, y: 0.1, z: p.z, n: Math.round(gn(K.combo ? 40 : 22) * (0.4 + 0.6 * pk)), mode: 'up', r: R * 0.9, cone: 0.15, sp: [3, 6], life: [0.35, 0.7], size: [0.05, 0.12], c1: K.pal[2], c2: K.pal[0], drag: 1.2, kind: 2 });
      shockRing(p.x, p.z, R * 1.6, K.pal, { life: 0.4, op: 0.55 * pk });
      if (K.combo) { pillar(p.x, p.z, 0.55, 3.2, K.pal, { life: 0.55, tin: 0.08, op: 0.6 * pk }); rays(p.x, 1.2, p.z, 3.2, K.pal, { life: 0.35, n: 10, op: 0.45 * pk }); }
      else if (g > 1.5) { pillar(p.x, p.z, 0.35, 2.4, K.pal, { life: 0.4, tin: 0.06, op: 0.5 * pk }); rays(p.x, 1.1, p.z, 2.2, K.pal, { life: 0.25, n: 8, op: 0.35 * pk }); }
    }
    skPulse(K.pal, K.combo ? 0.32 : 0.24);
    /* 沒有打擊的牌(增益、護盾、補血、隱身…):0.3 秒內這一招沒有任何命中或爆開,就在主角身上放一個「加持」演出,
       不然這類牌只有腳下一圈,看起來像沒放出來 */
    if (g > 1.5 && !K.combo) {
      const key = V.keyOf(def), t0 = G.time;
      at(0.3, () => {
        if (!V.G || V.G !== G || (skLast[key] != null && skLast[key] >= t0)) return;
        if ([...skTrails.values()].some(T => T && T.K === K)) return;
        skBuff(G.p.x, G.p.z, K);
      });
    }
  });
  const skBuff = (x, z, K) => {
    const pal = K.pal, Sx = SCH[K.sch], pk = paleK(pal);
    circle(x, z, 1.5, pal, { motif: Sx.m, n: 8, g: 12, life: 1.5, tin: 0.12, spin: 1.6 });
    pillar(x, z, 0.9, 3.8, pal, { life: 1.0, tin: 0.1, op: 0.6 * pk, grow: true });
    shockRing(x, z, 2.4, pal, { life: 0.5, op: 0.8 * pk });
    at(0.25, () => shockRing(x, z, 3.0, pal, { life: 0.55, c2: 1, op: 0.5 * pk }));
    burst({ x, y: 0.1, z, n: gn(40), mode: 'up', r: 1.1, cone: 0.1, sp: [2, 4.5], life: [0.7, 1.3], size: [0.06, 0.14], c1: pal[2], c2: pal[0], drag: 0.6, kind: 2, swirl: 3, spread: 0.5 });
    burst({ x, y: 1.0, z, n: gn(20), mode: 'sphere', sp: [1, 2.5], life: [0.5, 0.9], size: [0.12, 0.26], c1: pal[0], c2: pal[1], drag: 2, kind: Sx.k[0] });
    rays(x, 1.3, z, 3.0, pal, { life: 0.45, n: 10, op: 0.5 * pk });
    if (V.light) V.light(x, z, pal[0], 3 * pk, 0.6);
    skPulse(pal, 0.3);
  };
  skHook('trail', (b) => {
    if (!b || b.src !== 'card') return;
    let T = skTrails.get(b);
    if (T === undefined) {
      const K = skOn(b.cx);
      T = K && skTrails.size < 40 ? { K, acc: 0 } : null;
      skTrails.set(b, T);
      if (T) skReady(V.G);
      /* 上市遊戲的拖尾:子彈後面拉一條會漸細的光帶(04e 的 ribbon) */
      if (T && GL() > 1.5 && b.mesh && !b.relicTier) {   // 子彈本體外面多一層有顏色的光暈與白芯
        const bs = b.size || 0.8, sp = (map, c, k) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: V.tex(map), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 })); q.scale.setScalar(bs * k); b.mesh.add(q); };
        try { sp('glow', T.K.pal[0], 2.9); sp('glow', 0xffffff, 0.9); } catch (e) { }
      }
      if (T && GL() > 1.5 && V.ribbon) V.ribbon({ track: () => (b.dead || !b.mesh || !b.mesh.parent ? null : { x: b.x, y: 0.8, z: b.z }),
        color: T.K.pal[0], hot: T.K.pal[2], w: Math.min(0.7, 0.35 + (b.size || 0.8) * 0.25), n: 16, life: 0.3 });
    }
    if (!T) return;
    T.acc += 1;
    const pal = T.K.pal;
    if (GL() > 1.2 && T.acc % 2) {   // 華麗:每一格都多一顆亮芯與細碎火花,拖尾更連續
      burst({ x: b.x, y: 0.8, z: b.z, n: 1, mode: 'sphere', sp: [0, 0.2], life: [0.1, 0.16], size: [0.5, 0.7], c1: pal[2], c2: pal[0], drag: 3, kind: 0 });
      burst({ x: b.x, y: 0.8, z: b.z, n: 3, mode: 'sphere', sp: [0.8, 2.4], life: [0.2, 0.4], size: [0.04, 0.08], c1: pal[2], c2: pal[1], drag: 2, kind: 2 });
      return;
    }
    if (T.acc % 2) return;
    burst({ x: b.x, y: 0.8, z: b.z, n: gn(5), mode: 'sphere', sp: [0.2, 1], life: [0.25, 0.45], size: [0.3, 0.5], c1: pal[0], c2: pal[1], drag: 3, kind: 0 });
    burst({ x: b.x, y: 0.8, z: b.z, n: 1, mode: 'sphere', sp: [0, 0.2], life: [0.08, 0.12], size: [0.7, 0.9], c1: pal[2], c2: pal[0], drag: 3, kind: 0 });
    burst({ x: b.x, y: 0.8, z: b.z, n: 1, mode: 'sphere', sp: [0.5, 1.5], life: [0.3, 0.5], size: [0.05, 0.1], c1: pal[2], c2: pal[0], drag: 2, kind: SCH[T.K.sch].k[1] });
  });
  skHook('bulletEnd', (b) => {
    const T = skTrails.get(b);
    skTrails.delete(b);
    if (!T) return;
    const pal = T.K.pal, g = GL();
    boom(b.x, 0.8, b.z, 1.1 * (1 + 0.3 * (g - 1)), pal, { life: 0.4 });
    burst({ x: b.x, y: 0.8, z: b.z, n: gn(30), mode: 'sphere', sp: [1.5, 5], life: [0.2, 0.45], size: [0.08, 0.18], c1: pal[2], c2: pal[0], drag: 3, grav: 2, kind: SCH[T.K.sch].k[0] });
    if (g > 1.2) { shockRing(b.x, b.z, 1.6, pal, { life: 0.35, op: 0.6 }); rays(b.x, 0.9, b.z, 1.8, pal, { life: 0.22, n: 8, op: 0.4 }); }
    skPulse(pal, 0.3);
  });
  skHook('shock', (x, z, r) => {
    const key = V._cur, K = skOn(key);
    if (!K) return;
    const t = V.G.time;
    if (t - (skLast[key] == null ? -9 : skLast[key]) < 0.25) return;
    skLast[key] = t;
    skReady(V.G);
    skImpact(x, z, r || 1.5, K, (r || 1.5) >= 2.2);
  });
  const flareT = new WeakMap();
  skHook('hit', (e, info) => {
    if (!info || info.src !== 'card' || !e || skPend.length > 24) return;
    const key = V._cur != null ? V._cur : (V.fxOfCard ? V.fxOfCard(info.card) : null);
    /* 光污染等級:每隻被打到的怪身上閃一顆星芒(同一隻 0.25 秒內只閃一次) */
    if (GL() > 1.5 && V.G) {
      const K0 = skOn(key), t = V.G.time;
      if (K0 && !(t - (flareT.get(e) || -9) < 0.25)) {
        flareT.set(e, t); skReady(V.G);
        const P0 = V.G.p, ang = Math.atan2(e.z - P0.z, e.x - P0.x);
        rays(e.x, 1.0, e.z, info.crit ? 3.4 : 2.4, K0.pal, { life: 0.24, n: 8, op: 0.6 });
        rays(e.x, 1.05, e.z, info.crit ? 4.2 : 3.0, [K0.pal[2], K0.pal[2], 0xffffff], { life: 0.1, n: 4, op: 0.85 });
        if (V.flash) V.flash(e.x, 0.95, e.z, K0.pal[2], info.crit ? 2.2 : 1.6, 0.1);
        /* 打中的火花往「被打飛的方向」噴,有方向感 */
        burst({ x: e.x, y: 0.9, z: e.z, n: info.crit ? 34 : 20, mode: 'dir', ang, cone: 0.55, sp: [4, 9], life: [0.15, 0.35], size: [0.04, 0.09], c1: K0.pal[2], c2: K0.pal[0], drag: 3, grav: 6, kind: 2 });
        burst({ x: e.x, y: 0.9, z: e.z, n: info.crit ? 18 : 10, mode: 'sphere', sp: [2, 5], life: [0.18, 0.4], size: [0.05, 0.1], c1: K0.pal[2], c2: K0.pal[0], drag: 2.5, kind: 2 });
      }
    }
    if (skOn(key)) skPend.push({ x: e.x, z: e.z, key, amt: info.amt || 0, crit: info.crit });
  });
  skHook('zoneLook', (z) => {
    if (!z || z.mech || z.relic) return;
    const K = skOn(z.cx);
    if (!K) return;
    skReady(V.G);
    const life = Math.min(z.life || 2, 3);
    circle(z.x, z.z, z.r * 1.05, K.pal, { motif: SCH[K.sch].m, n: 8, g: 14, life, tin: 0.25, spin: 0.6 });
    shockRing(z.x, z.z, z.r * 1.8, K.pal, { life: 0.4, op: 0.55 });
    if (skZones.length < 12) skZones.push({ z, K, acc: 0 });
  });
  const skUpdate = (dt) => {
    const G = V.G;
    if (!G) return;
    if (skPend.length) {
      const groups = {};
      skPend.forEach(h => (groups[h.key] = groups[h.key] || []).push(h));
      skPend = [];
      for (const key in groups) {
        const hs = groups[key], K = skOn(key);
        if (!K || G.time - (skLast[key] == null ? -9 : skLast[key]) < 0.35) continue;
        skLast[key] = G.time;
        let x = 0, z = 0; hs.forEach(h => { x += h.x; z += h.z; }); x /= hs.length; z /= hs.length;
        const sum = hs.reduce((a, h) => a + h.amt, 0);
        const r = clamp(Math.max(...hs.map(h => Math.hypot(h.x - x, h.z - z))) + 1, 1.1, 3.5);
        skReady(G);
        skImpact(x, z, hs.length < 2 && !hs[0].crit ? 1.1 : r, K, sum >= 40 || hs.length >= 3);
      }
    }
    for (let i = skZones.length - 1; i >= 0; i--) {
      const Z = skZones[i], z = Z.z;
      if (!(z.life > 0) || G.zones.indexOf(z) < 0) { skZones.splice(i, 1); continue; }
      Z.acc += dt * Math.min(30, 8 + z.r * 6) * GL();
      const n = Math.floor(Z.acc); Z.acc -= n;
      if (n > 0) burst({ x: z.x, y: 0.15, z: z.z, n, mode: 'disc', r: z.r * 0.95, sp: [0.6, 1.6], life: [0.6, 1.1], size: [0.06, 0.16], c1: Z.K.pal[0], c2: Z.K.pal[2], drag: 0.5, kind: SCH[Z.K.sch].k[1] });
    }
    if (skTrails.size > 60) skTrails.clear();
  };
  V.skillGL = { on: SK_ON, keys: KS, index: skIndex };

  /* ═════════ 接上引擎 ═════════ */
  const origCastFx = ArcGame.castFx;
  ArcGame.castFx = function (fx, ctx) {
    const def = ctx && ctx.def, z0 = this.zones ? this.zones.length : 0;
    const will = def && def.ult && ctx.kind === 'combo' && ULT[def.id] && allowed(this);
    let r;
    if (will) {
      U.tameF = def.id === 'iLiangyi' ? 1 : HARD[def.id] != null ? HARD[def.id] : WEAK[def.id] ? 0.38 : 0.62; U.tamePal = ULT[def.id].c;
      if (this.scene) hookScene(this);
      U.orig++;
      try { r = origCastFx.apply(this, arguments); } finally { U.orig--; }
    } else {
      const K = def && !def.ult && V.keyOf ? skOn(V.keyOf(def)) : null;   // 單招:原本那層白光也染成本招顏色
      if (K) {
        if (this.scene) hookScene(this);
        U.tameF = 0.8; U.tamePal = K.pal;
        U.orig++;
        try { r = origCastFx.apply(this, arguments); } finally { U.orig--; }
      } else r = origCastFx.apply(this, arguments);
    }
    if (def && def.ult && ctx.kind === 'combo') {
      try { play(this, def, ctx, z0); } catch (e) { U.dead = true; console.warn('ultGL', e); }
    }
    return r;
  };

  /* 原本那層大招特效在新版底下調暗一些、把偏白的顏色染成本派主色,不然疊上泛光整片發白 */
  const WEAK = { blizzard: 1, nirvana: 1, tKarma: 1, tSupernova: 1, iDual: 1, iLiangyi: 1, iThunder: 1, gzQiEarth: 1, gzQiHuman: 1, gzSanMetal: 1, alOpus: 1 };
  const HARD = { tSupernova: 0.05, gzQiHuman: 0.12, gzSanMetal: 0.12 };
  U.orig = 0;
  let tmpC = null;   // three.js 用到才載入,第一次用時再建
  const tame = (obj) => {
    const f = U.tameF, tint = col3(U.tamePal[0]);
    if (obj._tamed && !obj.material) return;
    obj.traverse(o => {
      if (!o.material || o._tamed) return;
      o._tamed = true;
      const ms = [].concat(o.material);
      if (!ms.some(m => m.transparent)) return;
      const b0 = o.onBeforeRender, a0 = o.onAfterRender;
      o.onBeforeRender = function (r, sc, cam, g, m) {
        if (b0) b0.apply(this, arguments);
        if (!m || !m.transparent) return;
        if (m.blending !== THREE.AdditiveBlending && !(m.color && m.color.r + m.color.g + m.color.b > 1.5) && !m.uniforms) return;   // 深色的(陰陽魚的黑)不動
        m._tO = m.opacity; m.opacity *= f;
        const u = m.uniforms;
        if (u) {             // 舊特效的著色器用 uOp / uF 當淡入淡出、uH / uC 當顏色
          m._tU = {};
          ['uOp', 'uF', 'uFlash'].forEach(n => { if (u[n] && typeof u[n].value === 'number') { m._tU[n] = u[n].value; u[n].value *= f; } });
          ['uH', 'uC'].forEach(n => { const c = u[n] && u[n].value; if (c && c.isColor && c.r + c.g + c.b > 2.3) { m._tU[n] = c.getHex(); c.lerp(tint, 0.55); } });
        }
        if (m.color && m.color.r + m.color.g + m.color.b > 2.3) { m._tC = m.color.getHex(); (tmpC = tmpC || new THREE.Color()).copy(m.color).lerp(tint, 0.55); m.color.copy(tmpC); }
      };
      o.onAfterRender = function (r, sc, cam, g, m) {
        if (m && m._tO != null) {
          m.opacity = m._tO; m._tO = null;
          if (m._tU && m.uniforms) { for (const n in m._tU) { const v = m.uniforms[n]; if (v) { if (v.value && v.value.isColor) v.value.setHex(m._tU[n]); else v.value = m._tU[n]; } } m._tU = null; }
          if (m._tC != null) { m.color.setHex(m._tC); m._tC = null; }
        }
        if (a0) a0.apply(this, arguments);
      };
    });
  };
  const origAdd = V.add;
  V.add = function (mesh) {
    const r = origAdd.apply(this, arguments);
    if ((U.orig > 0 || U.act > 0) && mesh && !U.dead) try { tame(mesh); } catch (e) { }   // 大招期間其他特效(含命中、拖尾)也一起收一點
    return r;
  };
  const origEmit = V.emit;           // 舊特效的粒子池:大招期間也收一點、白色染成本派色
  V.emit = function (o) {
    if ((U.orig > 0 || U.act > 0) && o && !U.dead && U.tameF < 1 && U.tamePal) {
      const f = U.tameF, tint = U.tamePal[0];
      const w = (c) => c == null || (c & 0xff) + ((c >> 8) & 0xff) + ((c >> 16) & 0xff) > 590;
      o = Object.assign({}, o, { alpha: (o.alpha == null ? 1 : o.alpha) * (0.4 + 0.6 * f) });
      if (w(o.color)) o.color = col3(o.color == null ? 0xffffff : o.color).lerp(col3(tint), 0.5).getHex();
      if (o.color1 != null && w(o.color1)) o.color1 = col3(o.color1).lerp(col3(tint), 0.5).getHex();
    }
    return origEmit.call(this, o);
  };
  const origLater = V.later;
  V.later = function (t, fn) {
    if (U.orig > 0) { const f0 = fn; fn = function () { U.orig++; try { return f0.apply(this, arguments); } finally { U.orig--; } }; }
    return origLater.call(this, t, fn);
  };

  const origUpdate = V.update;
  V.update = function (dt) {
    const r = origUpdate.apply(this, arguments);
    if (U.dead) return r;
    try { skUpdate(dt); } catch (e) { console.warn('skillGL', e); }
    if (!U.scene) return r;
    try {
      U.now += dt;
      for (let i = U.timers.length - 1; i >= 0; i--) {
        const t = U.timers[i];
        if (U.now >= t.t) { U.timers.splice(i, 1); t.fn(); }
      }
      for (let i = U.items.length - 1; i >= 0; i--) {
        const it = U.items[i];
        it.el += dt;
        const k = Math.min(1, it.el / it.life);
        if (it.upd) it.upd(k, it.el, dt, it);
        if (it.el >= it.life) { U.items.splice(i, 1); drop(it); }
      }
      U.waves.forEach(w => { w.t += dt; });
      U.waves = U.waves.filter(w => w.t < w.max);
      U.flashK = Math.max(0, U.flashK - dt * 2.6);
      if (U.shk > 0) U.shk = Math.max(0, U.shk - dt);
      if (U.act > 0) {
        U.act -= dt;
        const fade = U.act < 0.5 ? Math.max(0, U.act / 0.5) : 1;
        U.bloomK = Math.max(0.3 * fade, U.bloomK - dt * 2.5);
        U.vig = Math.max(0.42 * fade, U.vig - dt * 0.6);
        U.ca = 0.15 * fade;
        U.dim = 0.42 * fade * Math.min(1, (U.actMax - U.act) / 0.25);
        /* 太慢就關:大招期間平均每格超過 34ms(低於 30fps) */
        U.perf.t += dt; U.perf.n++;
        if (U.perf.n >= 24 && U.perf.t / U.perf.n > 0.034) { U.dead = U.slow = true; markSlow(); U.act = 0; }
      } else if (U.sk > 0) {         // 單招的泛光:很短,不暗場
        U.sk -= dt;
        U.bloomK = Math.max(0, U.bloomK - dt * 0.9);
        /* 暗場平滑地進出,避免整個畫面一閃一閃 */
        const tgt = U.sk > 0.45 ? 1 : Math.max(0, U.sk / 0.45);
        U.skDim = (U.skDim || 0) + (tgt - (U.skDim || 0)) * Math.min(1, dt * (tgt > (U.skDim || 0) ? 5 : 2.5));
        U.dim = 0.24 * U.skDim; U.vig = 0.12 * U.skDim; U.ca = 0;
        if (U.sk <= 0 && U.skDim > 0.015) U.sk = 1e-4;   // 等暗場退乾淨才切回一般畫面
        U.perf.t += dt; U.perf.n++;
        if (U.perf.n >= 40 && U.perf.t / U.perf.n > 0.034) { U.dead = U.slow = true; markSlow(); U.sk = 0; }
      }
      const G = this.G;
      if (PS) {
        PS.mat.uniforms.uNow.value = U.now;
        if (G && G.renderer && G.camera) {
          const h = G.renderer.getContext().drawingBufferHeight;
          PS.mat.uniforms.uScale.value = h * G.camera.projectionMatrix.elements[5] / 2;
        }
        if (PS.dirty) { Object.values(PS.a).forEach(a => { a.needsUpdate = true; }); PS.dirty = false; }
      }
    } catch (e) { U.dead = true; console.warn('ultGL', e); }
    return r;
  };

  const origReset = V.reset;
  V.reset = function () {
    const r = origReset.apply(this, arguments);
    try {
      U.items.forEach(drop); U.items = []; U.timers = []; U.waves = []; U.act = 0; U.flashK = 0; U.sk = 0; U.skDim = 0; skPend = []; skTrails.clear(); skZones.length = 0;
      if (PS) { for (let i = 0; i < PN; i++) PS.a.aT.array[i * 4] = -1e4; PS.dirty = true; PS.a.aT.needsUpdate = true; }
    } catch (e) { }
    return r;
  };

  /* 只在大招期間、只對遊戲鏡頭:畫之前把鏡頭平移,整個 draw(含傷害數字定位、後製)結束後還原 */
  const patchRender = (R) => {
    if (!R || R._ultPatched) return;
    R._ultPatched = true;
    const orig = R.render;
    R.render = function (scene, cam) {
      const G = V.G;
      if (U.act > 0 && U.cam && !U._saved && G && cam === G.camera && !U.dead) {
        const el = U.actMax - U.act, e = Math.min(1, el / 0.6, U.act / 1.0);
        const k = e * e * (3 - 2 * e);
        U._saved = cam.position.clone();
        cam.position.x += U.cam.x * k; cam.position.z += U.cam.z * k;
        cam.updateMatrixWorld();
      }
      return orig.apply(this, arguments);
    };
  };
  const origDraw = ArcGame.draw;
  ArcGame.draw = function () {
    if (U.act > 0 && !U.dead) {        // 大招期間不晃、不推鏡頭,只留主要那一下的輕晃
      this._camPush = 1;
      this.shake = U.shk > 0 ? U.shk : 0;
    } else if (!U.dead && this.opt && SK_ON[this.opt.school] && this.shake > 0.06) this.shake = 0.06;   // 單招也只輕輕晃
    const r = origDraw.apply(this, arguments);
    if ((U.act > 0 || U.sk > 0) && !U.dead && this.renderer && this.scene) {
      try { compose(this); } catch (e) { U.dead = true; U.act = 0; console.warn('ultGL post', e); }
    }
    if (U._saved && this.camera) { this.camera.position.copy(U._saved); this.camera.updateMatrixWorld(); U._saved = null; }
    return r;
  };
  /* 第一次放技能會卡一下:這一層的共用幾何、GPU 粒子池、紋樣貼圖、後製畫布都是第一次用到才建,
     three.js 也是第一次畫到某種材質才編譯著色器(手機、舊電腦一次要好幾百毫秒)。
     每一層開頭由 ArcGame.warmVfx 叫這裡:先建好,放一組樣本讓 three 一起編好,
     樣本在同一格就被 ArcVfx.reset 收掉,畫面上看不到。 */
  U.warm = (G) => {
    if (!allowed(G)) return;
    skReady(G);
    const p = G.p || { x: 0, z: 0 }, pal = ELC.fire;
    circle(p.x, p.z, 1.2, pal, { life: 0.5 });
    shockRing(p.x, p.z, 2, pal, { life: 0.4 });
    boom(p.x, 0.6, p.z, 1.2, pal, { life: 0.4 });
    rays(p.x, 0.9, p.z, 2, pal, { life: 0.3, n: 8 });
    pillar(p.x, p.z, 1, 6, pal, { life: 0.5 });
    dome(p.x, p.z, 2, pal, { life: 0.5 });
    bolt(p.x, 1, p.z, p.x + 2, 1, p.z - 2, pal, { life: 0.3, branch: 1 });
    burst({ x: p.x, y: 0.5, z: p.z, n: 2, life: [0.05, 0.1] });
    const R = G.renderer;
    if (!R.properties || typeof R.properties.get !== 'function' || !R.state) return;   // 不是真的 WebGL(測試用的替身)
    const P = post(R), q0 = P.quad.material;
    [P.bright, P.blur, P.comp].forEach(m => { P.quad.material = m; R.compile(P.qs, P.cam); });
    P.quad.material = q0;
  };
})();
