/* ============================================
   秘儀地城 · 典藏層(04u):六大流派代表招的「傳說/典藏級」演出
   ────────────────────────────────────────────
   跟導演層(04t)最大的不同:**不取代**原本的特效。
   原本做得漂亮的多層特效(法陣、泛光、光環、粒子)全部照畫,
   典藏層用導演層的「疊加模式」(D.keep)把每張牌的獨特主體與專屬演出疊上去。

   這一層自己多了四樣東西:
   · HDR 後製:場景先畫進浮點畫布(亮度可以超過 1),多階泛光(mip 鏈)、
     色相保留的色調映射(亮的地方保留顏色,不整片變白)、熱浪/折射扭曲、
     大招的衝擊波與色差(沿用 04q 的參數,不重複做兩次)
   · GPU 粒子:位置、阻力、重力、漩渦、亂流、速度拉伸全部在顯示卡算
   · 材質:Fresnel 邊緣光能量殼、流動紋理光帶、溶解、程式繪製的多層法陣、
     刀光/拖尾條帶、羽翼、雷電、地面環境(焦土、冰霜、熔金、水紋)
   · 扭曲層:畫在第 7 層的物件只寫進「扭曲畫布」,不出現在畫面上,
     合成時把畫面往那個方向推(熱浪、衝擊折射、時空球)

   畫質:高 = 全解析度 HDR + 5 階泛光 + 扭曲 + 全量粒子;
         中 = HDR + 4 階泛光 + 扭曲 + 六成粒子;
         低 = 不開後製(原本的畫面),典藏層只留主體、粒子三成。
   太慢(連續 2 秒平均每格 > 30ms)會自己降一檔,再慢就關後製。

   特效庫試招台 ?leg=1、錄招時 ARC_LEGEND 開;正式遊戲 3.68.0 起由 04s2-vfx-v2.js 決定(預設開,設定可換回原本的)。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || typeof ArcVfx === 'undefined') return;
  const D = ArcDirector, V = ArcVfx;
  let on = false;
  try { on = /[?&]leg=1/.test(location.search); } catch (e) { }
  if (typeof ARC_LEGEND !== 'undefined' && ARC_LEGEND) on = true;
  const X = D.X = { on, defs: {}, ids: {}, now: 0, n0: 0 };
  if (!on) return;
  D.on = true;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  X.rnd = rnd; X.clamp = clamp;

  /* ── 登記:X.def(牌 id, 導演事件) ──
     真正掛在哪個 key 要等 V.init(那時才知道原本的 keyOf),
     不在名單上的招全部回到原本的樣子(典藏 DEMO 只比較這幾招) */
  X.def = (id, h) => { X.defs[id] = h; };
  const defOf = (id) => {
    if (typeof ARC_DECKS === 'undefined') return null;
    for (const s in ARC_DECKS) { const d = ARC_DECKS[s]; for (const l of [d.cards, d.combos, d.ults]) for (const c of (l || [])) if (c && c.id === id) return c; }
    return null;
  };
  /* 疊加註冊:典藏層 18 招用典藏版;其餘的招先接 0.7x 導演層的主體(照牌名做的造型),
     再疊上 X.aug 的典藏加強。全部用「原本的 keyOf」掛,原本的特效一層都不會被換掉。
     好幾張牌共用同一個 fx 時,用 router 依出手那張牌分派。 */
  X.aug = {};
  const merge = (h, a) => {
    if (!a) return h;
    const o = {};
    new Set([...Object.keys(h || {}), ...Object.keys(a)]).forEach(e => { if (typeof (a[e] || (h && h[e])) !== 'function') return;
      o[e] = function () { let r; if (h && h[e]) r = h[e].apply(h, arguments); if (a[e]) { const pk = X._ak; X._ak = a.k || X.augK; let r2; try { r2 = a[e].apply(a, arguments); } finally { X._ak = pk; } if (r === undefined) r = r2; } return r; };
    });
    return o;
  };
  const router = (m) => {
    const R = {}, ids = Object.keys(m); let cur = ids[0];
    const evs = new Set(); ids.forEach(id => Object.keys(m[id]).forEach(e => evs.add(e)));
    evs.forEach(e => { R[e] = function () { const c = arguments[1]; if ((e === 'mark' || e === 'cast') && c && c.def && m[c.def.id]) cur = c.def.id; const h = m[cur]; return h && h[e] ? h[e].apply(h, arguments) : undefined; }; });
    R._ids = ids;
    return R;
  };
  /* 0.86:X.noSolid 裡的招,導演層(0.79)的實體主體不畫,它的光效照舊 */
  /* 導演層的實心物件:有新模型取代的招,建立時就藏起來(D.K 在導演 setup 後才有,所以每次呼叫前補掛一次) */
  const dirPatch = () => {
    const K = D.K; if (K && K.solid && !K._hs) { const s0 = K.solid; K.solid = function () { const m = s0.apply(this, arguments); if (D._hideSolid) m.visible = false; return m; }; K._hs = true; }
    /* 導演層用 K.mesh 直接做的實心物(石拳、方塊獸身)一樣藏起來;發光的加算材質不動 */
    if (K && K.mesh && !K._hm) { const m0 = K.mesh; K.mesh = function (g, mat) { const r = m0.apply(this, arguments); if (D._hideSolid && r && r.material && r.material.blending !== THREE.AdditiveBlending) r.visible = false; return r; }; K._hm = true; }
  };
  const dirWrap = (id, h) => {
    if (!h) return h;
    const o = {}; Object.keys(h).forEach(e => { const f = h[e]; o[e] = typeof f !== 'function' ? f : function () { dirPatch(); const p = D._hideSolid; if (X.noSolid && X.noSolid[id]) D._hideSolid = true; try { return f.apply(h, arguments); } finally { D._hideSolid = p; } }; });
    return o;
  };
  const init0 = V.init;
  V.init = function () {
    if (!X._reg) {
      X._reg = true;
      const orig = Object.assign({}, D.S);
      Object.keys(D.S).forEach(k => { delete D.S[k]; });
      const by = {}, solo = typeof ARC_LEG_SOLO !== 'undefined' && ARC_LEG_SOLO, only = typeof ARC_LEG_ONLY !== 'undefined' ? ARC_LEG_ONLY : null;
      if (typeof ARC_DECKS !== 'undefined') for (const s in ARC_DECKS) { const dk = ARC_DECKS[s]; for (const l of [dk.cards, dk.combos]) for (const def of (l || [])) {
        if (!def || !def.id) continue;
        if (only && !only[def.id]) continue;
        const h = merge(X.defs[def.id] || dirWrap(def.id, orig[def.id]), X.defs[def.id] ? null : X.aug[def.id]);
        if (!h || !Object.keys(h).length) continue;
        const key = (V.keyOf && V.keyOf(def)) || def.fx;
        (by[key] = by[key] || {})[def.id] = h;
      } }
      Object.keys(by).forEach(key => {
        const ids = Object.keys(by[key]);
        D.S[key] = ids.length === 1 ? by[key][ids[0]] : router(by[key]);
        D.keep[key] = !solo; X.ids[key] = ids.join(',');
      });
      /* 導演層裡互相呼叫的(例如 S.tDoom.burst)還要找得到:沒被拿去當事件鍵的原名照樣放回 */
      Object.keys(orig).forEach(k => { if (!(k in D.S)) Object.defineProperty(D.S, k, { value: orig[k], enumerable: false, writable: true, configurable: true }); });   // 不可列舉:不會被當成招牌登記進 ArcVfxSkill(那會改掉 keyOf)
      /* 放回去的原名只給互相呼叫用,不算「導演層接手」:不然那個鍵的原本特效會被藏掉 */
      const own0 = D.own; D.own = (k) => own0(k) && X.ids[k] != null;
    }
    return init0.apply(this, arguments);
  };

  /* ═════════ 時鐘與畫質 ═════════ */
  X.tier = () => (V.tier === 'low' || V.lowPC()) ? 'low' : V.tier === 'mid' ? 'mid' : 'high';
  /* 玩家在滑桿自己選「高」、而且沒有因為太慢降下來:比自動判斷的高再多一層(04uE-rich.js) */
  X.rich = () => V.picked === 'high' && X.tier() === 'high' && X.LP.lvl === 0;
  X.q = () => X.rich() ? 1.35 : ({ high: 1, mid: 0.6, low: 0.3 })[X.tier()];
  X.n = (n) => Math.max(1, Math.round(n * X.q()));
  const up0 = V.update;
  V.update = function (dt) {
    X.now += dt;
    try { tick(dt); } catch (e) { if (!X._warn) { X._warn = 1; console.warn('legend', e); } }
    return up0.apply(this, arguments);
  };

  let T = null;
  const NOISE = `
    float sq(float x){ return x * x; }
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p){ return vn(p) * 0.5 + vn(p * 2.03 + 3.7) * 0.27 + vn(p * 4.07 + 1.3) * 0.15 + vn(p * 8.1 - 2.1) * 0.08; }
    float rdg(vec2 p){ return clamp(1.0 - abs(fbm(p) * 2.0 - 1.0), 0.0, 1.0); }`;
  const VS_Q = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy * 2., 0., 1.); }`;

  /* ═════════════════ HDR 後製 ═════════════════ */
  const LP = X.LP = { ok: null, type: null, frame: false, dist: 0, perf: { t: 0, n: 0 }, lvl: 0 };
  const lpType = (R) => {
    const gl = R.getContext();
    for (const ty of [THREE.HalfFloatType, THREE.FloatType]) {
      try {
        const rt = new THREE.WebGLRenderTarget(4, 4, { type: ty, depthBuffer: true });
        rt.isXRRenderTarget = true; rt.texture.encoding = THREE.sRGBEncoding;
        while (gl.getError()) { }
        R.setRenderTarget(rt);
        const okk = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && !gl.getError();
        R.setRenderTarget(null); rt.dispose();
        if (okk) return ty;
      } catch (e) { try { R.setRenderTarget(null); } catch (e2) { } }
    }
    return null;
  };
  const lpMats = () => {
    const mk = (fs, uni, o) => Object.assign(new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VS_Q, fragmentShader: fs, depthTest: false, depthWrite: false }), o || {});
    const V2 = () => ({ value: new THREE.Vector2() });
    LP.pre = mk(`uniform sampler2D tS; uniform vec2 uTx; uniform float uTh, uKn; varying vec2 vUv;
      vec3 q(vec2 o){ vec3 c = texture2D(tS, vUv + uTx * o).rgb;
        /* 壞掉的像素(NaN、無限大)不能進泛光:一顆就會被模糊擴成一大塊方框 */
        if (!(c.r < 1e4) || !(c.g < 1e4) || !(c.b < 1e4) || !(c.r > -1.) || !(c.g > -1.) || !(c.b > -1.)) c = vec3(0.);
        c = min(c, vec3(64.));
        float b = max(c.r, max(c.g, c.b));
        float s = clamp(b - uTh + uKn, 0., 2. * uKn); s = s * s / (4. * uKn + 1e-4);
        float w = max(s, b - uTh) / max(b, 1e-4); return c * w / (1. + max(b - 6., 0.) * .25); }
      void main(){ vec3 a = q(vec2(-1., -1.)), b = q(vec2(1., -1.)), c = q(vec2(-1., 1.)), d = q(vec2(1., 1.));
        /* Karis 平均:一顆超亮的點不會閃成一大塊 */
        float wa = 1. / (1. + max(a.r, max(a.g, a.b))), wb = 1. / (1. + max(b.r, max(b.g, b.b))), wc = 1. / (1. + max(c.r, max(c.g, c.b))), wd = 1. / (1. + max(d.r, max(d.g, d.b)));
        gl_FragColor = vec4((a * wa + b * wb + c * wc + d * wd) / (wa + wb + wc + wd), 1.); }`,
      { tS: { value: null }, uTx: V2(), uTh: { value: 1 }, uKn: { value: 0.5 } });
    LP.down = mk(`uniform sampler2D tS; uniform vec2 uTx; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tS, vUv).rgb * .5;
        c += (texture2D(tS, vUv + uTx * vec2(-1., -1.)).rgb + texture2D(tS, vUv + uTx * vec2(1., -1.)).rgb
            + texture2D(tS, vUv + uTx * vec2(-1., 1.)).rgb + texture2D(tS, vUv + uTx * vec2(1., 1.)).rgb) * .125;
        gl_FragColor = vec4(c, 1.); }`, { tS: { value: null }, uTx: V2() });
    LP.upm = mk(`uniform sampler2D tS; uniform vec2 uTx; uniform float uK; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tS, vUv).rgb * 4.;
        c += (texture2D(tS, vUv + uTx * vec2(-1., 0.)).rgb + texture2D(tS, vUv + uTx * vec2(1., 0.)).rgb
            + texture2D(tS, vUv + uTx * vec2(0., -1.)).rgb + texture2D(tS, vUv + uTx * vec2(0., 1.)).rgb) * 2.;
        c += texture2D(tS, vUv + uTx * vec2(-1., -1.)).rgb + texture2D(tS, vUv + uTx * vec2(1., -1.)).rgb
           + texture2D(tS, vUv + uTx * vec2(-1., 1.)).rgb + texture2D(tS, vUv + uTx * vec2(1., 1.)).rgb;
        gl_FragColor = vec4(c / 16. * uK, 1.); }`, { tS: { value: null }, uTx: V2(), uK: { value: 1 } },
      { blending: THREE.AdditiveBlending, transparent: true });
    /* 曝光適應(像眼睛):量畫面上超亮的部分有多大一片,平滑跟隨;整片爆白時自動收光,小亮點不受影響 */
    LP.adm = mk(`uniform sampler2D tL, tP; uniform float uK; varying vec2 vUv;
      void main(){ float L = 0.;
        for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) { vec3 c = texture2D(tL, vec2(.2 + .3 * float(i), .2 + .3 * float(j))).rgb; if (!(c.r < 1e4) || !(c.g < 1e4) || !(c.b < 1e4)) c = vec3(0.); L += max(c.r, max(c.g, c.b)); }
        L /= 9.; float p = texture2D(tP, vec2(.5)).r; if (!(p < 1e4) || !(p >= 0.)) p = 0.;
        gl_FragColor = vec4(mix(p, L, uK), 0., 0., 1.); }`, { tL: { value: null }, tP: { value: null }, uK: { value: 0.2 } });
    LP.comp = mk(`uniform sampler2D tS, tB, tD, tA; uniform float uBl, uCA, uVig, uAsp, uDim, uUseD, uT, uHdr, uAT, uAK, uAM; uniform vec3 uFl; uniform vec4 uW[4];
      varying vec2 vUv;
      float hh(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
      void main(){
        vec2 off = vec2(0.); float ca = uCA;
        if (uUseD > .5) { vec2 d = texture2D(tD, vUv).xy; if (!(abs(d.x) < 1.) || !(abs(d.y) < 1.)) d = vec2(0.); d = clamp(d, vec2(-.05), vec2(.05)); off += d; ca += length(d) * 18.; }
        for (int i = 0; i < 4; i++) { vec4 w = uW[i]; if (w.w > 0.) {
          vec2 d = vUv - w.xy; d.x *= uAsp; float r = length(d);
          float band = .03 + w.z * .18; float x = (r - w.z) / band; float s = x * exp(-x * x);
          vec2 n = d / max(r, 1e-4); n.x /= uAsp;
          off -= n * s * w.w * .045; ca += abs(s) * w.w * 1.4; } }
        vec2 u = clamp(vUv + off, vec2(.001), vec2(.999)), dir = (u - .5) * ca * .012;
        vec3 c = vec3(texture2D(tS, u + dir).r, texture2D(tS, u).g, texture2D(tS, u - dir).b);
        vec3 bl = texture2D(tB, u).rgb;
        if (!(c.r < 1e4) || !(c.g < 1e4) || !(c.b < 1e4) || !(c.r > -1.) || !(c.g > -1.) || !(c.b > -1.)) c = vec3(0.);
        if (!(bl.r < 1e4) || !(bl.g < 1e4) || !(bl.b < 1e4) || !(bl.r > -1.) || !(bl.g > -1.) || !(bl.b > -1.)) bl = vec3(0.);
        c = min(c, vec3(64.));
        float mx = max(c.r, max(c.g, c.b)), keep = smoothstep(.45, .92, mx);
        c *= mix(1. - uDim, 1., keep);
        c += bl * uBl;
        c += uFl;
        { float L = texture2D(tA, vec2(.5)).r; if (!(L < 1e4) || !(L >= 0.)) L = 0.; c *= max(uAM, 1. / (1. + max(0., L - uAT) * uAK)); }
        vec2 q = vUv - .5; q.x *= uAsp * .8;
        c *= 1. - uVig * smoothstep(.15, .75, length(q));
        /* 肩部:和原本畫面一樣每個通道各自往 1 收(火焰疊亮會變黃白,這是原本的味道),
           但用柔和的曲線取代硬截斷:超亮的地方還留著層次,不會一整片死白 */
        vec3 e = max(c - .8, 0.); c = min(c, vec3(.8)) + (1. - exp(-e * 2.2)) * .2;
        c += (hh(gl_FragCoord.xy + uT) - .5) / 255.;
        gl_FragColor = vec4(c, 1.); }`,
      { tS: { value: null }, tB: { value: null }, tD: { value: null }, tA: { value: null }, uAT: { value: 0.025 }, uAK: { value: 9 }, uAM: { value: 0.42 }, uBl: { value: 0 }, uCA: { value: 0 }, uVig: { value: 0 }, uAsp: { value: 1 },
        uDim: { value: 0 }, uUseD: { value: 0 }, uT: { value: 0 }, uHdr: { value: 1 }, uFl: { value: new THREE.Vector3() },
        uW: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) } });
    LP.qs = new THREE.Scene(); LP.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    LP.quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), LP.down); LP.quad.frustumCulled = false; LP.qs.add(LP.quad);
  };
  const lpSize = (R) => {
    const sz = R.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.max(4, Math.floor(sz.x)), h = Math.max(4, Math.floor(sz.y)), tier = X.tier(), lv = LP.lvl;
    const key = w + 'x' + h + tier + lv;
    if (LP.key === key) return;
    LP.key = key;
    [LP.rt, LP.dt].concat(LP.mips || []).forEach(t => t && t.dispose());
    const ty = LP.type, opt = { type: ty, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, stencilBuffer: false };
    LP.rt = new THREE.WebGLRenderTarget(w, h, { type: ty, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, stencilBuffer: false });
    /* 讓 three 把一般材質照「畫到螢幕」的方式編碼(sRGB),畫布裡的數值和螢幕上看到的一樣,只是可以超過 1 */
    LP.rt.isXRRenderTarget = true; LP.rt.texture.encoding = THREE.sRGBEncoding;
    if (R.capabilities.isWebGL2) LP.rt.samples = tier === 'high' && lv === 0 ? 4 : 2;
    LP.hasD = lv < 2;
    LP.dt = LP.hasD ? new THREE.WebGLRenderTarget(Math.max(2, w >> 1), Math.max(2, h >> 1), Object.assign({}, opt)) : null;
    const nl = tier === 'high' && lv === 0 ? 5 : 4;
    LP.mips = [];
    let mw = w >> 1, mh = h >> 1;
    if (!(tier === 'high' && lv === 0)) { mw >>= 1; mh >>= 1; }
    for (let i = 0; i < nl; i++) { LP.mips.push(new THREE.WebGLRenderTarget(Math.max(2, mw), Math.max(2, mh), opt)); mw >>= 1; mh >>= 1; }
    if (!LP.ad) LP.ad = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { type: ty, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false }));
    LP.w = w; LP.h = h;
  };
  const pass = (R, mat, target) => { LP.quad.material = mat; R.setRenderTarget(target); R.render(LP.qs, LP.cam); };
  LP.active = (G) => {
    if (LP.ok === false || !G || !G.renderer || !G.scene || !G.camera || X.tier() === 'low' || LP.lvl >= 3) return false;
    const R = G.renderer;
    if (!R.properties || typeof R.properties.get !== 'function' || !R.capabilities) return false;
    if (LP.ok == null) {
      try { LP.type = lpType(R); if (!LP.type) { LP.ok = false; return false; } lpMats(); LP.dscene = new THREE.Scene(); LP.ok = true; } catch (e) { LP.ok = false; console.warn('legend post', e); return false; }
    }
    return true;
  };
  const DL = 7;                               // 扭曲層
  X.DL = DL;
  const render = (R, orig, scene, cam) => {
    lpSize(R);
    const prevT = R.getRenderTarget(), ac = R.autoClear, mask = cam.layers.mask;
    /* 1 扭曲畫布(只畫第 7 層) */
    let useD = 0;
    if (LP.hasD && LP.dist > 0) {
      const cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha();
      R.setClearColor(0x000000, 0);
      R.setRenderTarget(LP.dt); R.autoClear = true;
      orig.call(R, LP.dscene, cam);
      R.setClearColor(cc, ca);
      useD = 1;
    }
    void mask;
    /* 2 主畫面 → HDR 畫布 */
    R.setRenderTarget(LP.rt); R.autoClear = true;
    orig.call(R, scene, cam);
    /* 3 泛光鏈 */
    const P = LP.pre.uniforms, Dn = LP.down.uniforms, Up = LP.upm.uniforms, m = LP.mips;
    P.tS.value = LP.rt.texture; P.uTx.value.set(1 / LP.w, 1 / LP.h);
    P.uTh.value = 1.0; P.uKn.value = 0.45;
    pass(R, LP.pre, m[0]);
    for (let i = 1; i < m.length; i++) { Dn.tS.value = m[i - 1].texture; Dn.uTx.value.set(1 / m[i - 1].width, 1 / m[i - 1].height); pass(R, LP.down, m[i]); }
    R.autoClear = false;
    for (let i = m.length - 1; i > 0; i--) { Up.tS.value = m[i].texture; Up.uTx.value.set(1 / m[i].width, 1 / m[i].height); Up.uK.value = 0.85; pass(R, LP.upm, m[i - 1]); }
    R.autoClear = true;
    /* 3b 曝光適應:最小一層泛光(還沒被往上疊)就是「亮的部分有多大一片」 */
    { const Am = LP.adm.uniforms, a0 = LP.ad[LP.adi = (LP.adi ? 0 : 1)], a1 = LP.ad[LP.adi ? 0 : 1];
      Am.tL.value = m[m.length - 1].texture; Am.tP.value = a1.texture; Am.uK.value = Math.min(1, 1 - Math.exp(-(LP.dt0 || 1 / 60) * 9));
      pass(R, LP.adm, a0); LP.comp.uniforms.tA.value = a0.texture; }
    /* 4 合成 → 螢幕 */
    const U = V.ultGL || {}, C = LP.comp.uniforms;
    C.tS.value = LP.rt.texture; C.tB.value = m[0].texture; C.tD.value = useD ? LP.dt.texture : m[0].texture; C.uUseD.value = useD;
    C.uBl.value = 0.26 + Math.min(0.3, (U.bloomK || 0) * 0.4); C.uCA.value = U.ca || 0; C.uVig.value = Math.max(0.08, U.vig || 0); C.uDim.value = U.dim || 0;
    if (typeof ARC_ADP !== 'undefined' && ARC_ADP) { C.uAT.value = ARC_ADP[0]; C.uAK.value = ARC_ADP[1]; C.uAM.value = ARC_ADP[2]; }
    C.uAsp.value = LP.w / LP.h; C.uT.value = (X.now * 60) % 97; C.uHdr.value = 1;
    const fk = U.flashK || 0, fl = U.flash || [0, 0, 0];
    C.uFl.value.set(fl[0] * fk, fl[1] * fk, fl[2] * fk);
    const pv = new THREE.Vector3(), W = U.waves || [];
    for (let i = 0; i < 4; i++) {
      const w = W[i], o = C.uW.value[i];
      if (!w) { o.set(0, 0, 0, 0); continue; }
      pv.set(w.x, 0.3, w.z).project(cam);
      const k = clamp(w.t / w.max, 0, 1);
      o.set(pv.x * 0.5 + 0.5, pv.y * 0.5 + 0.5, 0.02 + k * w.size, w.str * (1 - k) * Math.min(1, w.t / 0.05));
    }
    pass(R, LP.comp, prevT);
    R.autoClear = ac;
  };
  const patch = (R) => {
    if (R._legPatched) return;
    R._legPatched = true;
    const orig = R.render;
    const raw = THREE.WebGLRenderer.prototype.render;
    R.render = function (scene, cam) {
      const G = V.G;
      if (LP.frame && G && scene === G.scene && cam === G.camera && !LP.busy && scene !== LP.dscene) {
        LP.busy = true;
        try { render(this, orig === raw ? raw : orig, scene, cam); LP.done = true; }
        catch (e) { LP.ok = false; console.warn('legend post', e); try { this.setRenderTarget(null); } catch (e2) { } orig.apply(this, arguments); }
        finally { LP.busy = false; }
        return;
      }
      return orig.apply(this, arguments);
    };
  };
  if (typeof ArcGame !== 'undefined') {
    const d0 = ArcGame.draw;
    ArcGame.draw = function () {
      LP.frame = LP.active(this);
      if (LP.frame) patch(this.renderer);
      LP.done = false;
      const U = V.ultGL, ud = U ? U.dead : null;
      /* 04q 的後製(拷貝螢幕再泛光)這一格不要再做一次:它的衝擊波、閃光、色差已經併進典藏層的合成 */
      let r;
      try {
        if (LP.frame && U) {
          const self = this, R = this.renderer, rr = R.render;
          R.render = function () { const out = rr.apply(this, arguments); if (LP.done && U) U.dead = true; return out; };
          try { r = d0.apply(self, arguments); } finally { R.render = rr; if (U) U.dead = ud; }
        } else r = d0.apply(this, arguments);
      } finally { LP.frame = false; }
      return r;
    };
  }
  const perf = (dt) => {
    if (!LP.ok) return;
    LP.perf.t += dt; LP.perf.n++;
    if (LP.perf.t > 2) {
      const avg = LP.perf.t / LP.perf.n;
      LP.perf.t = 0; LP.perf.n = 0;
      if (avg > 0.03 && !X.noAuto) { LP.lvl++; LP.key = null; }
    }
  };

  /* ═════════════════ GPU 粒子(速度拉伸的四邊形) ═════════════════ */
  const PS = X.PS = { n: 0 };
  const SHAPE = { dot: 0, spark: 1, star: 2, ring: 3, ember: 4, smoke: 5, feather: 6, shard: 7, rune: 8, bubble: 9 };
  X.SHAPE = SHAPE;
  /* 特效選到高:粒子陣列從 5000 加到 9000,畫面上的粒子照留 */
  const psGrow = () => {
    if (!PS.mesh || PS.N >= 9000 || X.tier() !== 'high') return;
    const N = 9000, old = PS.mesh.geometry, g = new THREE.InstancedBufferGeometry(), nm = { A: 'aA', B: 'aB', C: 'aC', Dd: 'aD', E: 'aE', F: 'aF', Gg: 'aG' };
    g.setAttribute('position', old.attributes.position.clone()); g.setIndex(old.index.clone());
    for (const k in nm) { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); a.array.set(PS.a[k].array); g.setAttribute(nm[k], a); PS.a[k] = a; }
    for (let i = PS.N; i < N; i++) PS.a.B.array[i * 4 + 3] = -1;
    g.instanceCount = N; PS.N = N; PS.lo = 1e9; PS.hi = -1; PS.mesh.geometry = g; old.dispose();
  };
  /* 玩家自己選特效等級:因為太慢收起來的後製(LP.lvl)重新從頭試 */
  V.onPick.push(() => { LP.lvl = 0; LP.key = null; LP.perf.t = LP.perf.n = 0; psGrow(); });
  const psInit = () => {
    if (PS.mesh) { psGrow(); return PS; }
    const N = PS.N = X.tier() === 'high' ? 9000 : 5000;
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; };
    PS.a = { A: at('aA'), B: at('aB'), C: at('aC'), Dd: at('aD'), E: at('aE'), F: at('aF'), Gg: at('aG') };
    for (let i = 0; i < N; i++) PS.a.B.array[i * 4 + 3] = -1;  // life < 0:沒在用
    g.instanceCount = N;
    const mat = new THREE.ShaderMaterial({
      uniforms: { uNow: { value: 0 } },
      vertexShader: `
        attribute vec4 aA, aB, aC, aD, aE, aF, aG;
        uniform float uNow;
        varying vec2 vQ; varying vec4 vC; varying float vS; varying float vK; varying float vSeed;
        vec3 at(float t){
          vec3 p = aA.xyz; vec3 v = aB.xyz; float dr = aE.z;
          vec3 disp = dr > 0.001 ? v * (1. - exp(-dr * t)) / dr : v * t;
          p += disp; p.y += .5 * aE.w * t * t;
          if (aF.y != 0. || aG.z != 0.) { vec2 r = p.xz - aG.xy; float an = aF.y * t; float cs = cos(an), sn = sin(an);
            r = vec2(r.x * cs - r.y * sn, r.x * sn + r.y * cs) * max(0., 1. + aG.z * t); p.xz = aG.xy + r; }
          if (aF.w > 0.) { float s = aG.w * 6.28; p += aF.w * vec3(sin(t * 3.1 + s), sin(t * 2.3 + s * 1.7) * .6, cos(t * 2.7 + s * 2.3)) * min(1., t * 2.); }
          return p; }
        void main(){
          float t = uNow - aA.w, life = aB.w, k = t / max(life, 1e-3);
          if (life <= 0. || k < 0. || k > 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
          vec3 p = at(t);
          vec4 vp = modelViewMatrix * vec4(p, 1.);
          float sz = mix(aE.x, aE.y, k);
          vec2 ax = vec2(0., 1.); float L = 0.;
          if (aF.x > 0.) { vec4 vq = modelViewMatrix * vec4(at(max(0., t - .045 * aF.x)), 1.); vec2 dv = vp.xy - vq.xy; L = length(dv); if (L > 1e-4) ax = dv / L; }
          vec2 px = vec2(ax.y, -ax.x);
          vp.xy += px * position.x * sz + ax * (position.y * (sz + L * .5) - L * .5);
          gl_Position = projectionMatrix * vp;
          vQ = position.xy; vK = k; vS = aD.w; vSeed = aG.w;
          float fi = aF.z > 0. ? smoothstep(0., aF.z, k) : 1.;
          float fo = 1. - smoothstep(.55, 1., k);
          vC = vec4(mix(aC.rgb, aD.rgb, k) * aC.w, fi * fo);
        }`,
      fragmentShader: `
        varying vec2 vQ; varying vec4 vC; varying float vS; varying float vK; varying float vSeed;
        float sq(float x){ return x * x; }
        void main(){
          vec2 q = vQ; float r = length(q), a = 0.;
          if (vS < .5) a = exp(-r * r * 3.2) * (1. - smoothstep(.9, 1., r));
          else if (vS < 1.5) { a = exp(-q.x * q.x * 14.) * (1. - smoothstep(.55, 1., abs(q.y))) ; a += exp(-r * r * 8.) * .6; }
          else if (vS < 2.5) { a = exp(-r * r * 9.) + exp(-abs(q.x) * 18.) * exp(-abs(q.y) * 2.4) * .8 + exp(-abs(q.y) * 18.) * exp(-abs(q.x) * 2.4) * .8; a *= 1. - smoothstep(.85, 1., r); }
          else if (vS < 3.5) { a = exp(-sq((r - .72) * 9.)); }
          else if (vS < 4.5) { a = exp(-r * r * 5.) * (.75 + .25 * sin(vK * 40. + vSeed * 30.)); }
          else if (vS < 5.5) { a = smoothstep(1., .1, r) * .35; }
          else if (vS < 6.5) { float sp = exp(-q.x * q.x * 90.); float ba = exp(-sq(abs(q.x) * 2.2 - (1. - abs(q.y)) * .9) * 6.) * smoothstep(1., .2, abs(q.y)); a = (sp * .9 + ba * .55) * (1. - smoothstep(.8, 1., abs(q.y))); }
          else if (vS < 7.5) { float d = abs(q.x) * 1.8 + abs(q.y); a = smoothstep(1., .75, d) * (.55 + .45 * smoothstep(.4, 0., abs(q.x))); }
          else if (vS < 8.5) { float d = max(abs(q.x), abs(q.y)); a = smoothstep(.95, .8, d) * (step(.6, d) + step(abs(q.x), .12) + step(abs(q.y + q.x * .4), .1)) ; a = min(a, 1.) + exp(-r * r * 4.) * .3; }
          else { a = exp(-sq((r - .8) * 7.)) + exp(-sq(length(q - vec2(-.3, .3)) * 5.)) * .8; }
          a *= vC.a;
          if (a < .004) discard;
          gl_FragColor = vec4(vC.rgb * a, 0.);
        }`,
      transparent: true, depthWrite: false, depthTest: true, blending: THREE.CustomBlending,
      blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor
    });
    safe(mat);
    PS.mat = mat;
    PS.mesh = new THREE.Mesh(g, mat);
    PS.mesh.frustumCulled = false; PS.mesh.renderOrder = 40;
    PS.i = 0; PS.lo = 1e9; PS.hi = -1;
    return PS;
  };
  const C3 = new (typeof THREE !== 'undefined' ? THREE.Color : Object)();
  /* X.p({x,y,z, vx,vy,vz, life, c, c1, I, shape, size, size1, drag, grav, stretch, swirl, cx, cz, radial, turb, fadeIn}) */
  X.p = (o) => {
    if (!PS.mesh) return;
    const i = PS.i, A = PS.a;
    PS.i = (PS.i + 1) % PS.N;
    const s4 = i * 4;
    A.A.array.set([o.x || 0, o.y || 0, o.z || 0, X.now + (o.delay || 0)], s4);
    A.B.array.set([o.vx || 0, o.vy || 0, o.vz || 0, o.life || 0.6], s4);
    C3.set(o.c == null ? 0xffffff : o.c);
    A.C.array.set([C3.r, C3.g, C3.b, (o.I == null ? 2 : o.I) * (X._ak || 1)], s4);
    C3.set(o.c1 == null ? (o.c == null ? 0xffffff : o.c) : o.c1);
    A.Dd.array.set([C3.r, C3.g, C3.b, typeof o.shape === 'string' ? SHAPE[o.shape] : (o.shape || 0)], s4);
    A.E.array.set([o.size == null ? 0.15 : o.size, o.size1 == null ? (o.size == null ? 0.15 : o.size) * 0.3 : o.size1, o.drag || 0, o.grav || 0], s4);
    A.F.array.set([o.stretch || 0, o.swirl || 0, o.fadeIn || 0, o.turb || 0], s4);
    A.Gg.array.set([o.cx == null ? (o.x || 0) : o.cx, o.cz == null ? (o.z || 0) : o.cz, o.radial || 0, Math.random()], s4);
    if (i < PS.lo) PS.lo = i; if (i > PS.hi) PS.hi = i;
  };
  const psFlush = () => {
    if (!PS.mesh || PS.hi < 0) return;
    const lo = PS.lo, cnt = PS.hi - lo + 1;
    Object.values(PS.a).forEach(a => { a.updateRange.offset = lo * 4; a.updateRange.count = cnt * 4; a.needsUpdate = true; });
    PS.lo = 1e9; PS.hi = -1;
  };
  /* 常用的噴法 */
  X.burst = (x, y, z, o) => {
    const n = X.n(o.n || 20);
    for (let i = 0; i < n; i++) {
      const a = o.a != null ? o.a + (Math.random() - 0.5) * (o.spread == null ? TAU : o.spread) : Math.random() * TAU;
      const el = o.el != null ? o.el + (Math.random() - 0.5) * (o.elS || 0.6) : Math.random() * 1.2 - 0.1;
      const sp = (o.speed || 5) * (o.sv == null ? 0.35 + Math.random() * 0.65 : 1 - o.sv * Math.random());
      const ce = Math.cos(el);
      X.p(Object.assign({}, o, { x: x + (Math.random() - 0.5) * (o.jit || 0), y: y + (Math.random() - 0.5) * (o.jitY || 0), z: z + (Math.random() - 0.5) * (o.jit || 0),
        vx: Math.sin(a) * ce * sp, vy: Math.sin(el) * sp + (o.vy0 || 0), vz: Math.cos(a) * ce * sp,
        life: (o.life || 0.6) * (0.65 + Math.random() * 0.5), size: (o.size || 0.15) * (0.6 + Math.random() * 0.7),
        size1: o.size1 == null ? undefined : o.size1 * (0.6 + Math.random() * 0.7), delay: (o.delay || 0) + Math.random() * (o.spreadT || 0) }));
    }
  };
  /* 地面一圈往上升(聚能、火海、冰霧) */
  X.ringRise = (x, z, r, o) => {
    const n = X.n(o.n || 20);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, rr = r * (o.fill ? Math.sqrt(Math.random()) : 0.85 + Math.random() * 0.3);
      X.p(Object.assign({}, o, { x: x + Math.sin(a) * rr, y: o.y || 0.05, z: z + Math.cos(a) * rr, vx: Math.sin(a) * (o.out || 0), vy: (o.up || 2) * (0.6 + Math.random() * 0.6), vz: Math.cos(a) * (o.out || 0),
        cx: x, cz: z, life: (o.life || 0.8) * (0.7 + Math.random() * 0.5), delay: Math.random() * (o.spreadT || 0) }));
    }
  };
  /* 往中心吸(聚能) */
  X.gather = (x, y, z, r, o) => {
    const n = X.n(o.n || 24), life = o.life || 0.5;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, el = (Math.random() - 0.3) * 1.2, rr = r * (0.7 + Math.random() * 0.5);
      const px = x + Math.sin(a) * Math.cos(el) * rr, py = Math.max(0.1, y + Math.sin(el) * rr), pz = z + Math.cos(a) * Math.cos(el) * rr;
      const L = life * (0.7 + Math.random() * 0.4);
      X.p(Object.assign({}, o, { x: px, y: py, z: pz, vx: (x - px) / L, vy: (y - py) / L, vz: (z - pz) / L, life: L, stretch: o.stretch == null ? 1.2 : o.stretch, swirl: o.swirl || 0, cx: x, cz: z, delay: Math.random() * (o.spreadT || 0) }));
    }
  };

  /* ═════════════════ 物件(各自有壽命,每格更新) ═════════════════ */
  const items = [];
  X.items = items;
  let root = null;
  const scene = () => (V.G && V.G.scene) || null;
  const ensure = () => {
    const sc = scene();
    if (!sc) return false;
    if (!root || root.parent !== sc) {
      root = new THREE.Group(); root.name = 'legend'; sc.add(root);
      psInit(); root.add(PS.mesh);
    }
    return true;
  };
  /* X.put(obj, life, upd(k, t, dt, it), o{dist:true}) */
  /* 「只是光效」:沒有實體材質(X.solid 的 uMetal、建模用的 MeshStandardMaterial)的物件 —— 光環、條帶、法陣、地印、殘光 */
  const isGlowOnly = (obj) => { let solid = false, any = false;
    obj.traverse(c => { const ms = c.material ? [].concat(c.material) : null; if (!ms) return; any = true;
      ms.forEach(m => { if (m && ((m.uniforms && m.uniforms.uMetal) || m.isMeshStandardMaterial)) solid = true; }); });
    return any && !solid; };
  const disposeObj = (obj) => { try { obj.traverse(c => { if (c.geometry && !(c.geometry.userData && c.geometry.userData.shared)) c.geometry.dispose(); }); } catch (e) { } };
  X.put = (obj, life, upd, o) => {
    if (!ensure()) return { dead: true };
    o = o || {};
    /* 3.68.0 畫質上限:場上的典藏物件太多時(低 40、中 120、高 260 個),只是光效的物件(光環、條帶、法陣、地印)先不放,
       實體主體(神獸、道具、建模)照放 —— 好幾招同時放時不會被光效拖慢;一次放一兩招碰不到上限 */
    if (items.length > (X.tier() === 'low' ? 40 : X.tier() === 'mid' ? 120 : 260) && isGlowOnly(obj)) { disposeObj(obj); return { dead: true }; }
    const dist = !!o.dist && !!LP.dscene;
    if (o.dist && !dist) return { dead: true };
    (dist ? LP.dscene : root).add(obj);
    const it = { obj, life, t: 0, upd, dist, end: o.end, ak: X._ak };
    if (it.dist) LP.dist++;
    obj.traverse(c => { c.frustumCulled = false; });
    items.push(it);
    return it;
  };
  X.kill = (it) => { if (it) it.t = it.life + 1; };
  const drop = (it) => {
    if (it.dist) LP.dist = Math.max(0, LP.dist - 1);
    if (it.end) try { it.end(); } catch (e) { }
    if (it.obj.parent) it.obj.parent.remove(it.obj);
    it.obj.traverse(c => {
      if (c.geometry && !(c.geometry.userData && c.geometry.userData.shared)) c.geometry.dispose();
      if (c.material) [].concat(c.material).forEach(m => { if (!(m.userData && m.userData.shared)) m.dispose(); });
    });
  };
  X.later = (t, fn) => { X.timers.push({ t: X.now + t, fn, ak: X._ak }); };
  X.timers = [];
  function tick(dt) {
    if (PS.mat) PS.mat.uniforms.uNow.value = X.now;
    for (let i = X.timers.length - 1; i >= 0; i--) {
      const tm = X.timers[i];
      if (X.now >= tm.t) { X.timers.splice(i, 1); const pk = X._ak; X._ak = tm.ak; try { D.draw(tm.fn); } catch (e) { } X._ak = pk; }
    }
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.t += dt;
      const k = Math.min(1, it.t / it.life);
      if (it.upd && it.t <= it.life) { const pk = X._ak; X._ak = it.ak; try { it.upd(k, it.t, dt, it); } catch (e) { it.t = it.life + 1; if (D.errs.length < 20) D.errs.push('legend: ' + String(e && e.stack || e).slice(0, 300)); } finally { X._ak = pk; } }
      if (it.obj.traverse) it.obj.traverse(c => { const m = c.material; if (m && m.uniforms && m.uniforms.uT) m.uniforms.uT.value = it.t; });
      if (it.t > it.life) { items.splice(i, 1); drop(it); }
    }
    psFlush();
    perf(dt);
  }
  const rs0 = V.reset;
  X.clear = () => {
    items.splice(0).forEach(drop); X.timers.length = 0;
    if (PS.a) { for (let i = 0; i < PS.N; i++) PS.a.B.array[i * 4 + 3] = -1; PS.a.B.needsUpdate = true; }
  };
  V.reset = function () { X.clear(); return rs0.apply(this, arguments); };

  /* ═════════════════ 材質 ═════════════════ */
  /* 每支典藏層的著色器最後都把輸出夾在 0~64:手機 GPU 算出的壞值(NaN、無限大)不會流進泛光 */
  const safe = (m) => { m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace(/\}\s*$/, '  gl_FragColor = clamp(gl_FragColor, vec4(0.), vec4(64.));\n}'); }; return m; };
  const add = (m) => { safe(m); m.transparent = true; m.depthWrite = false; m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneFactor; return m; };
  const pre = (m) => { safe(m); m.transparent = true; m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; return m; };
  const col = (c) => new THREE.Color(c == null ? 0xffffff : c);
  X.col = col;
  const VS_N = `varying vec3 vN; varying vec3 vV; varying vec3 vL; varying vec2 vUv; varying vec3 vW;
    void main(){ vUv = uv; vL = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz;
      vec4 mv = viewMatrix * w; vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`;

  /* 能量殼:Fresnel 邊緣光 + 流動噪聲 + 溶解(邊緣燒亮)
     o: c 內色、e 邊色、I 亮度(可 > 1 → 泛光)、core 中心透出量、flow 流速、ns 噪聲密度、rim 邊緣冪、dis 溶解 0..1、a 透明度 */
  X.energy = (o) => {
    o = o || {};
    return add(new THREE.ShaderMaterial({
      vertexShader: VS_N, side: o.side || THREE.DoubleSide,
      fragmentShader: `uniform vec3 uC, uE; uniform float uI, uCore, uFlow, uNs, uRim, uDis, uA, uT, uBand;
        varying vec3 vN; varying vec3 vV; varying vec3 vL; varying vec2 vUv; varying vec3 vW;
        ${NOISE}
        void main(){
          vec3 n = normalize(vN), v = normalize(vV);
          float fr = pow(max(1. - abs(dot(n, v)), 1e-4), uRim);
          vec2 p = vL.xy * uNs + vec2(vL.z * uNs * .7, -uT * uFlow);
          float g = fbm(p), g2 = rdg(p * 1.7 + vec2(uT * uFlow * .3, 0.));
          float body = fr * (.65 + .7 * g) + uCore * (.4 + .9 * g2 * g2);
          if (uBand > 0.) body += smoothstep(.82, .98, g2) * uBand;
          vec3 c = mix(uC, uE, clamp(fr * 1.2 + g2 * .25, 0., 1.)) * uI * body;
          float a = uA;
          if (uDis > 0.) { float d = fbm(vL.xy * 2.4 + vL.z * 1.3 + 7.); if (d < uDis) discard; float e = 1. - smoothstep(0., .07, d - uDis); c += uE * e * uI * 2.5; }
          gl_FragColor = vec4(c * a, 0.);
        }`,
      uniforms: { uC: { value: col(o.c) }, uE: { value: col(o.e == null ? o.c : o.e) }, uI: { value: o.I == null ? 1.5 : o.I }, uCore: { value: o.core == null ? 0.15 : o.core },
        uFlow: { value: o.flow == null ? 1 : o.flow }, uNs: { value: o.ns == null ? 2 : o.ns }, uRim: { value: o.rim == null ? 2.2 : o.rim }, uDis: { value: o.dis || 0 },
        uA: { value: o.a == null ? 1 : o.a }, uT: { value: 0 }, uBand: { value: o.band || 0 } }
    }));
  };
  /* 實體(刀身、金屬、晶體):打光 + Fresnel 亮邊 + 自發光紋路 + 溶解 */
  X.solid = (o) => {
    o = o || {};
    const m = new THREE.ShaderMaterial({
      vertexShader: VS_N, side: o.side || THREE.FrontSide, transparent: true, depthWrite: true,
      fragmentShader: `uniform vec3 uC, uE, uH; uniform float uI, uGl, uMetal, uDis, uA, uT, uVein, uNs, uRimK, uFul, uFulI, uVp;
        varying vec3 vN; varying vec3 vV; varying vec3 vL; varying vec2 vUv; varying vec3 vW;
        ${NOISE}
        void main(){
          vec3 n = normalize(vN), v = normalize(vV), l = normalize(vec3(-.35, .85, .45));
          if (!gl_FrontFacing) n = -n;
          float ndl = clamp(dot(n, l), 0., 1.), fr = pow(max(1. - clamp(dot(n, v), 0., 1.), 1e-4), 2.6);
          vec3 h = normalize(v + l);
          float sp = pow(max(clamp(dot(n, h), 0., 1.), 1e-4), mix(10., 70., uMetal)) * (.2 + uMetal * 1.6);
          /* 金屬:假環境反射(上亮下暗的漸層) */
          vec3 r = reflect(-v, n); float env = smoothstep(-.2, .9, r.y);
          vec3 base = uC * (.3 + .7 * ndl) * mix(1., .35 + env * 1.1, uMetal);
          float vein = 0.;
          if (uVein > 0.) { float q = rdg(vL.xy * uNs + vec2(vL.z * uNs, -uT * .8)); vein = pow(max(max(q, 0.), 1e-4), uVp) * uVein; }
          float ful = 0.;
          if (uFulI > 0.) { float fx = exp(-sq(vL.x / uFul)); float run = .55 + .45 * sin(vL.y * 7. - uT * 14.); ful = fx * run * uFulI * (.6 + .4 * fbm(vec2(vL.y * 3. - uT * 4., 0.))); }
          vec3 c = base + uH * sp * uI + uE * (fr * uRimK + uGl + vein + ful) * uI;
          float a = uA;
          if (uDis > 0.) { float d = fbm(vL.xy * 2.6 + vL.z * 1.9 + 3.); if (d < uDis) discard; float e = 1. - smoothstep(0., .08, d - uDis); c = mix(c, uE * uI * 3., e); }
          gl_FragColor = vec4(c * a, a);
        }`,
      uniforms: { uC: { value: col(o.c == null ? 0x888888 : o.c) }, uE: { value: col(o.e) }, uH: { value: col(o.h) }, uI: { value: o.I == null ? 1.2 : o.I },
        uGl: { value: o.glow || 0 }, uMetal: { value: o.metal == null ? 0.6 : o.metal }, uDis: { value: o.dis || 0 }, uA: { value: o.a == null ? 1 : o.a },
        uT: { value: 0 }, uVein: { value: o.vein || 0 }, uVp: { value: o.vp || 6 }, uNs: { value: o.ns == null ? 3 : o.ns }, uRimK: { value: o.rimK == null ? 1.2 : o.rimK },
        uFul: { value: o.ful || 0.05 }, uFulI: { value: o.fulI || 0 } }
    });
    return pre(m);
  };
  /* 條帶(刀光、拖尾、光束):uv.x 沿長度(0 頭 → 1 尾),uv.y 橫向 0..1
     o: c 外色、core 核心色、I、flow 流速、ns 紋理密度、soft 邊緣柔、tailFade、dis */
  X.ribbonMat = (o) => {
    o = o || {};
    return add(new THREE.ShaderMaterial({
      vertexShader: `attribute float aK; varying vec2 vUv; varying float vK; varying vec3 vL; void main(){ vUv = uv; vK = aK; vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      side: THREE.DoubleSide,
      fragmentShader: `uniform vec3 uC, uCore; uniform float uI, uFlow, uNs, uSoft, uA, uT, uDis, uEdge, uCw, uFill;
        varying vec2 vUv; varying float vK; varying vec3 vL;
        ${NOISE}
        void main(){
          float x = vUv.x, y = vUv.y, cy = abs(y - .5) * 2.;
          float n = fbm(vec2(x * uNs - uT * uFlow, y * 2.5 + uT * .3)), n2 = rdg(vec2(x * uNs * 2.1 - uT * uFlow * 1.6, y * 4.));
          float core = exp(-cy * cy * uCw) * (1. - x * .6);
          float edge = (1. - smoothstep(1. - uSoft, 1., cy)) * (.35 + .9 * n) * (1. - x);
          float streak = pow(max(max(n2, 0.), 1e-4), 5.) * (1. - x) * 1.4;
          float a = ((edge * .8 + core) * uFill + streak) * smoothstep(0., .05, x) * (1. - smoothstep(.75, 1., x)) * uA * vK;
          if (uEdge > 0.) { float eg = exp(-sq((1. - y) * 14.)) * uEdge * (1. - x) * smoothstep(0., .04, x); a += eg; }
          if (uDis > 0.) { float d = fbm(vec2(x * 3., y * 3.) + 9.); a *= smoothstep(uDis - .05, uDis + .1, d + (1. - x) * .2); }
          vec3 c = mix(uC, uCore, clamp(core * 1.2 + streak * .6, 0., 1.)) * uI;
          gl_FragColor = vec4(c * a, 0.);
        }`,
      uniforms: { uC: { value: col(o.c) }, uCore: { value: col(o.core == null ? 0xffffff : o.core) }, uI: { value: o.I == null ? 2 : o.I }, uFlow: { value: o.flow == null ? 2 : o.flow },
        uNs: { value: o.ns == null ? 4 : o.ns }, uSoft: { value: o.soft == null ? 0.5 : o.soft }, uA: { value: o.a == null ? 1 : o.a }, uT: { value: 0 }, uDis: { value: 0 },
        uEdge: { value: o.edge || 0 }, uCw: { value: o.cw == null ? 6 : o.cw }, uFill: { value: o.fill == null ? 1 : o.fill } }
    }));
  };
  /* 扭曲材質(只畫進扭曲畫布,不出現在畫面上)
     mode 0 熱浪(往上飄的噪聲)、1 衝擊環(徑向推)、2 透鏡球(Fresnel 往外推) */
  X.distMat = (mode, o) => {
    o = o || {};
    return add(new THREE.ShaderMaterial({
      vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec4 vP; varying vec4 vC; uniform vec3 uCtr;
        void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = -mv.xyz;
          gl_Position = projectionMatrix * mv; vP = gl_Position; vC = projectionMatrix * viewMatrix * vec4(uCtr, 1.); }`,
      side: THREE.DoubleSide, depthTest: false,
      fragmentShader: `uniform float uMode, uS, uT, uK, uR0, uR1; varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec4 vP; varying vec4 vC;
        ${NOISE}
        void main(){
          vec2 off = vec2(0.);
          vec2 sp = vP.xy / vP.w, cp = vC.xy / vC.w; vec2 rd = sp - cp; float rl = length(rd); vec2 rn = rl > 1e-4 ? rd / rl : vec2(0.);
          if (uMode < .5) {
            vec2 p = vUv * vec2(3., 4.) + vec2(0., -uT * 1.6);
            float e = .02;
            vec2 g = vec2(fbm(p + vec2(e, 0.)) - fbm(p - vec2(e, 0.)), fbm(p + vec2(0., e)) - fbm(p - vec2(0., e))) / (2. * e);
            float m = sin(vUv.x * 3.1416) * smoothstep(0., .25, vUv.y) * (1. - smoothstep(.55, 1., vUv.y));
            off = g * .004 * uS * m;
          } else if (uMode < 1.5) {
            float r = length(vUv - .5) * 2.;
            float x = (r - uK) / .12; float s = x * exp(-x * x);
            off = rn * s * .03 * uS * (1. - uK);
          } else {
            vec3 n = normalize(vN), v = normalize(vV);
            float fr = pow(max(1. - abs(dot(n, v)), 1e-4), 1.5);
            off = -rn * fr * .025 * uS + vec2(fbm(vUv * 8. + uT) - .5) * .006 * uS;
          }
          gl_FragColor = vec4(off * .5, 0., 0.);
        }`,
      uniforms: { uMode: { value: mode }, uS: { value: o.s == null ? 1 : o.s }, uT: { value: 0 }, uK: { value: 0 }, uR0: { value: 0 }, uR1: { value: 1 }, uCtr: { value: new THREE.Vector3() } }
    }));
  };

  /* ═════════════════ 貼圖(程式畫,快取) ═════════════════ */
  const TEX = {};
  X.tex = (name, w, h, draw) => {
    if (TEX[name]) return TEX[name];
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); draw(g, w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    t.userData = { shared: true };
    return (TEX[name] = t);
  };
  /* 一條環形符文帶(法陣用):字串排成一排 */
  X.runeBand = (str, o) => X.tex('band:' + str, 1024, 128, (g, W, H) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const chars = [...str], n = chars.length;
    g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `bold ${Math.round(H * 0.62)}px "Noto Sans Runic","Segoe UI Symbol","Noto Sans TC",serif`;
    for (let i = 0; i < n; i++) g.fillText(chars[i], (i + 0.5) * W / n, H * 0.54);
    g.fillRect(0, 4, W, 3); g.fillRect(0, H - 7, W, 3);
  });
  X.featherTex = () => X.tex('feather', 64, 256, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,0.2)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0.75)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(W / 2, H - 2);
    g.bezierCurveTo(W * 0.02, H * 0.65, W * 0.08, H * 0.18, W / 2, 2);
    g.bezierCurveTo(W * 0.92, H * 0.18, W * 0.98, H * 0.65, W / 2, H - 2); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) { const y = H * (0.1 + i * 0.033); g.beginPath(); g.moveTo(W / 2, y); g.lineTo(i % 2 ? W * 0.05 : W * 0.95, y - H * 0.06); g.stroke(); }
    g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(255,255,255,1)'; g.fillRect(W / 2 - 1.5, 6, 3, H - 10);
  });

  /* ═════════════════ 組件 ═════════════════ */
  const plane = (() => { let g = null; return () => g || (g = (() => { const p = new THREE.PlaneGeometry(1, 1); p.rotateX(-Math.PI / 2); p.userData.shared = true; return p; })()); })();
  X.plane = plane;

  /* 多層法陣(程式繪製):環、刻度、符文帶、星形多角、放射線;展開(掃開)與溶解收掉
     o: r 半徑、c 底色、e 線色、I、runes 字串、n 角數、k 星形跳角、spin、y、style */
  X.circleMat = (o) => {
    o = o || {};
    return add(new THREE.ShaderMaterial({
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      side: THREE.DoubleSide,
      fragmentShader: `uniform vec3 uC, uE; uniform float uI, uRev, uOut, uT, uSpin, uN, uK, uRings, uA, uTick, uRad;
        uniform sampler2D uBand;
        varying vec2 vUv;
        ${NOISE}
        float ln(float d, float w){ return exp(-d * d / (w * w)); }
        void main(){
          vec2 p = (vUv - .5) * 2.; float r = length(p), an = atan(p.y, p.x + 1e-5);
          if (r > 1.02) discard;
          float a0 = an + uT * uSpin, a1 = an - uT * uSpin * 1.7, a2 = an + uT * uSpin * .6;
          float L = 0.;
          L += ln(r - .97, .010) * 1.2 + ln(r - .93, .006) * .8;
          if (uTick > 0.) { float tk = abs(fract(a1 / 6.2832 * 72.) - .5); L += ln(tk, .08) * step(.93, r) * step(r, .97) * .9; }
          /* 符文帶 */
          float bv = (r - .70) / .20;
          if (bv > 0. && bv < 1.) { float bu = fract(a0 / 6.2832 * 2.); vec3 tx = texture2D(uBand, vec2(bu, 1. - bv)).rgb; L += tx.r * 1.1; }
          L += ln(r - .68, .006) * .9 + ln(r - .55, .005) * .7;
          if (uRings > 1.5) L += ln(r - .34, .006) * .8 + ln(r - .30, .004) * .5;
          /* 星形多角(n 角、跳 k) */
          float best = 9.;
          for (int i = 0; i < 12; i++) { if (float(i) >= uN) break;
            float t0 = a2 + 6.2832 * float(i) / uN, t1 = a2 + 6.2832 * mod(float(i) + uK, uN) / uN;
            vec2 A = vec2(cos(-uT * uSpin * .6 + 6.2832 * float(i) / uN), sin(-uT * uSpin * .6 + 6.2832 * float(i) / uN)) * .66;
            vec2 B = vec2(cos(-uT * uSpin * .6 + 6.2832 * mod(float(i) + uK, uN) / uN), sin(-uT * uSpin * .6 + 6.2832 * mod(float(i) + uK, uN) / uN)) * .66;
            vec2 pa = p - A, ba = B - A; float h = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.);
            best = min(best, length(pa - ba * h)); }
          L += ln(best, .006) * 1.1 * step(r, .68);
          if (uRad > 0.) { float rr = abs(fract(a2 / 6.2832 * uN * 2.) - .5); L += ln(rr, .03) * step(.34, r) * step(r, .55) * .5 * uRad; }
          float glow = exp(-sq((r - .8) * 4.)) * .05 + exp(-r * r * 4.) * .03;
          /* 展開:從 0 度掃一圈 */
          float sweep = fract((an + 3.1416) / 6.2832 + .25);
          float rev = smoothstep(uRev, uRev - .04, sweep) * smoothstep(0., .15, uRev);
          float scale = smoothstep(0., 1., uRev);
          float m = rev * scale;
          float n = fbm(p * 3.5 + uT * .2);
          float a = (L * (.75 + .5 * n) + glow) * m;
          if (uOut > 0.) { float d = fbm(p * 2.6 + 5.); a *= smoothstep(uOut - .06, uOut + .06, d); a += exp(-sq((d - uOut) * 22.)) * L * m * 1.5; }
          vec3 c = mix(uC, uE, clamp(L, 0., 1.)) * uI;
          gl_FragColor = vec4(c * a * uA, 0.);
        }`,
      uniforms: { uC: { value: col(o.c) }, uE: { value: col(o.e == null ? 0xffffff : o.e) }, uI: { value: o.I == null ? 1.6 : o.I }, uRev: { value: 0 }, uOut: { value: 0 },
        uT: { value: 0 }, uSpin: { value: o.spin == null ? 0.5 : o.spin }, uN: { value: o.n || 6 }, uK: { value: o.k || 2 }, uRings: { value: o.rings == null ? 2 : o.rings },
        uA: { value: 1 }, uTick: { value: o.tick == null ? 1 : o.tick }, uRad: { value: o.rad == null ? 1 : o.rad }, uBand: { value: X.runeBand(o.runes || 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ') } }
    }));
  };
  /* 放一個法陣:life 秒內 展開(open)→ 持續 → 溶解(close) */
  X.circle = (x, z, r, o) => {
    o = o || {};
    const m = X.circleMat(o), mesh = new THREE.Mesh(plane(), m);
    mesh.position.set(x, o.y == null ? 0.07 : o.y, z); mesh.scale.set(r * 2, 1, r * 2); mesh.renderOrder = o.ro || 7;
    if (o.tilt) mesh.rotation.x = o.tilt;
    const life = o.life || 1.2, op = o.open == null ? 0.25 : o.open, cl = o.close == null ? 0.3 : o.close;
    const it = X.put(mesh, life, (k, t) => {
      m.uniforms.uRev.value = clamp(t / op, 0, 1);
      m.uniforms.uOut.value = t > life - cl ? (t - (life - cl)) / cl : 0;
      if (o.pulse) m.uniforms.uI.value = (o.I == null ? 1.6 : o.I) * (1 + o.pulse * Math.max(0, Math.sin(t * 9)));
      if (o.upd) o.upd(k, t, mesh, m);
    });
    it.mesh = mesh; it.m = m;
    return it;
  };

  /* 條帶網格(刀光、拖尾、光束、雷電共用):給一串左右點對 */
  X.strip = (n, mat) => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), ak = new Float32Array(n * 2);
    const idx = [];
    for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setIndex(idx);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aK', new THREE.BufferAttribute(ak, 1).setUsage(THREE.DynamicDrawUsage));
    const mesh = new THREE.Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.set = (pairs, ks) => {           // pairs: [[ax,ay,az,bx,by,bz], …] 頭 → 尾
      const m = Math.min(n, pairs.length);
      for (let i = 0; i < n; i++) {
        const pr = pairs[Math.min(i, m - 1)] || [0, 0, 0, 0, 0, 0];
        pos.set(pr, i * 6);
        const u = m > 1 ? Math.min(i, m - 1) / (m - 1) : 0;
        uv[i * 4] = u; uv[i * 4 + 1] = 0; uv[i * 4 + 2] = u; uv[i * 4 + 3] = 1;
        const kk = ks ? ks[Math.min(i, m - 1)] : 1; ak[i * 2] = kk; ak[i * 2 + 1] = kk;
      }
      g.attributes.position.needsUpdate = true; g.attributes.uv.needsUpdate = true; g.attributes.aK.needsUpdate = true;
      g.boundingBox = null; g.boundingSphere = null;   /* 點換了,外框作廢(要用的人自己重算;特效與判定對位檢查靠它) */
    };
    return mesh;
  };
  /* 揮砍刀光:get() 回傳 [刀根, 刀尖](THREE.Vector3)或 null;保留 dur 秒的歷史 */
  X.sweep = (get, o) => {
    o = o || {};
    const N = o.n || 28, mat = X.ribbonMat(o), mesh = X.strip(N, mat), H = [], dur = o.dur || 0.18;
    mesh.renderOrder = o.ro || 30;
    const it = X.put(mesh, o.life || 1, (k, t) => {
      const p = get(t, k);
      if (p) H.unshift({ t, a: p[0].clone(), b: p[1].clone() });
      while (H.length && t - H[H.length - 1].t > dur) H.pop();
      if (H.length > N) H.length = N;
      if (H.length < 2) { mesh.visible = false; return; }
      mesh.visible = true;
      /* 曲線補點:取樣不夠密時用 Catmull-Rom 補,高速揮動也是圓弧 */
      const pts = [];
      for (let i = 0; i < H.length; i++) pts.push(H[i]);
      mesh.set(pts.map(h => [h.a.x, h.a.y, h.a.z, h.b.x, h.b.y, h.b.z]), pts.map(h => 1 - clamp((t - h.t) / dur, 0, 1)));
      if (o.upd) o.upd(k, t, mat);
    });
    it.mat = mat; it.mesh = mesh;
    return it;
  };
  /* 面向鏡頭的拖尾:get() 回傳位置 Vector3 */
  const _v = typeof THREE !== 'undefined' ? [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] : [];
  X.trail = (get, o) => {
    o = o || {};
    const w = o.w || 0.4;
    const H = [];
    return X.sweep((t, k) => {
      const p = get(t, k);
      if (!p) return null;
      const cam = V.G && V.G.camera;
      H.unshift(p.clone()); if (H.length > 3) H.length = 3;
      const d = H.length > 1 ? _v[0].copy(H[0]).sub(H[1]) : _v[0].set(0, 0, 1);
      if (d.lengthSq() < 1e-8) d.set(0, 0, 1);
      const vd = cam ? _v[1].copy(cam.position).sub(p) : _v[1].set(0, 1, 0);
      const s = _v[2].copy(d).cross(vd).normalize().multiplyScalar(w * (o.wk ? o.wk(t, k) : 1));
      return [p.clone().add(s), p.clone().sub(s)];
    }, o);
  };
  /* 雷電:p0 → p1 中點位移,branches 分岔;每 flick 秒重新長一次 */
  X.bolt = (p0, p1, o) => {
    o = o || {};
    const segs = o.segs || 18, N = segs + 1, mat = X.ribbonMat(Object.assign({ c: 0x6aa0ff, core: 0xffffff, I: 3, flow: 6, ns: 8, soft: 0.6, cw: 14 }, o));
    const g = new THREE.Group();
    const main = X.strip(N, mat); g.add(main);
    const br = [];
    for (let i = 0; i < (o.branches == null ? 3 : o.branches); i++) { const m = X.strip(8, mat); g.add(m); br.push(m); }
    const cam = () => V.G && V.G.camera;
    const build = (a, b, nseg, jag, w) => {
      const pts = [];
      for (let i = 0; i <= nseg; i++) {
        const k = i / nseg, p = a.clone().lerp(b, k);
        if (i > 0 && i < nseg) { const env = Math.sin(k * Math.PI); p.x += (Math.random() - 0.5) * jag * env; p.y += (Math.random() - 0.5) * jag * env * 0.6; p.z += (Math.random() - 0.5) * jag * env; }
        pts.push(p);
      }
      const c = cam();
      return pts.map((p, i) => {
        const q = pts[Math.min(pts.length - 1, i + 1)], r = pts[Math.max(0, i - 1)];
        const d = q.clone().sub(r); if (d.lengthSq() < 1e-8) d.set(0, 1, 0);
        const vd = c ? c.position.clone().sub(p) : new THREE.Vector3(0, 1, 0);
        const s = d.cross(vd).normalize().multiplyScalar(w * (1 - 0.5 * Math.abs(i / (pts.length - 1) - 0.5)));
        return [p.x + s.x, p.y + s.y, p.z + s.z, p.x - s.x, p.y - s.y, p.z - s.z];
      });
    };
    let last = -1, A = p0.clone(), B = p1.clone();
    const jag = o.jag == null ? A.distanceTo(B) * 0.18 : o.jag, w = o.w || 0.12;
    const it = X.put(g, o.life || 0.35, (k, t) => {
      if (o.from) A.copy(o.from()); if (o.to) B.copy(o.to());
      if (t - last > (o.flick || 0.05)) {
        last = t;
        main.set(build(A, B, segs, jag, w));
        br.forEach((m) => {
          const s = 0.2 + Math.random() * 0.6, st = A.clone().lerp(B, s);
          const en = st.clone().add(new THREE.Vector3((Math.random() - 0.5) * jag * 2.5, (Math.random() - 0.3) * jag, (Math.random() - 0.5) * jag * 2.5));
          m.set(build(st, en, 7, jag * 0.5, w * 0.5));
        });
      }
      mat.uniforms.uA.value = (1 - k * k) * (0.6 + 0.4 * Math.random());
    });
    it.mat = mat;
    return it;
  };
  /* 地面環境:style 0 焦土裂紋、1 冰霜結晶、2 熔金脈、3 水紋、4 虛空、5 星塵
     地上一片會隨時間「冷卻/結凍/流動」的材質 */
  X.groundMat = (style, o) => {
    o = o || {};
    return pre(new THREE.ShaderMaterial({
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      depthWrite: false,
      fragmentShader: `uniform float uS, uK, uT, uA, uI, uSeed; uniform vec3 uC, uE, uD; varying vec2 vUv;
        ${NOISE}
        void main(){
          vec2 p = (vUv - .5) * 2.; float r = length(p);
          float edge = 1. - smoothstep(.55, 1., r + (fbm(p * 3. + uSeed) - .5) * .35);
          if (edge <= 0.) discard;
          vec3 c = vec3(0.); float a = 0.;
          if (uS < .5) {                    // 焦土:黑色焦痕 + 會冷卻的紅熱裂紋
            float cr = pow(max(rdg(p * 3.2 + uSeed), 1e-4), 8.) + pow(max(rdg(p * 6.5 + uSeed * 2.), 1e-4), 10.) * .6;
            float heat = 1. - uK;
            c = uD * (.5 + .5 * fbm(p * 5.)) + mix(uC, uE, cr) * cr * uI * (.3 + heat * 2.2);
            a = edge * (.75 + cr * .25);
          } else if (uS < 1.5) {            // 冰霜:結晶脈 + 白霜
            float cr = pow(max(rdg(p * 2.6 + uSeed), 1e-4), 6.), fr = fbm(p * 9. + uSeed);
            float sp = step(.985, h21(floor((p + 2.) * 60.))) * (.5 + .5 * sin(uT * 6. + h21(floor((p + 2.) * 60.)) * 40.));
            c = uD * fr * .6 + uC * cr * uI * .9 + uE * sp * uI * 2.;
            a = edge * (.45 + fr * .3 + cr * .3);
          } else if (uS < 2.5) {            // 熔金
            float v = rdg(p * 2.2 + vec2(uT * .15, uSeed)); float v2 = pow(max(max(v, 0.), 1e-4), 5.);
            c = uD * .6 + mix(uC, uE, v2) * (v2 * 1.6 + .25) * uI;
            a = edge * (.55 + v2 * .45);
          } else if (uS < 3.5) {            // 水紋:同心漣漪 + 焦散
            float rp = sin(r * 26. - uT * 7.) * .5 + .5, ca = pow(max(rdg(p * 4. + vec2(uT * .3, -uT * .2)), 1e-4), 7.);
            c = uD * .4 + uC * rp * .35 * uI + uE * ca * uI * 1.6;
            a = edge * (.3 + rp * .2 + ca * .4);
          } else if (uS < 4.5) {            // 虛空:暗紫漩渦
            float an = atan(p.y, p.x + 1e-5); float sw = fbm(vec2(an * 2. + r * 4. - uT * 1.2, r * 3.));
            c = uD * .2 + uC * pow(max(max(sw, 0.), 1e-4), 3.) * uI + uE * exp(-sq((r - .9) * 8.)) * uI;
            a = edge * (.55 + sw * .4);
          } else {                          // 星塵
            float st = step(.975, h21(floor((p + 2.) * 45.))) * (.5 + .5 * sin(uT * 4. + h21(floor((p + 2.) * 45.)) * 50.));
            float neb = fbm(p * 2.5 + uT * .1);
            c = uD * .3 + uC * sq(neb) * uI * .7 + uE * st * uI * 2.5;
            a = edge * (.3 + neb * .4);
          }
          a *= uA;
          gl_FragColor = vec4(c * a, a * .85);
        }`,
      uniforms: { uS: { value: style }, uK: { value: 0 }, uT: { value: 0 }, uA: { value: 1 }, uI: { value: o.I == null ? 1.6 : o.I }, uSeed: { value: Math.random() * 10 },
        uC: { value: col(o.c) }, uE: { value: col(o.e == null ? 0xffffff : o.e) }, uD: { value: col(o.d == null ? 0x000000 : o.d) } }
    }));
  };
  X.ground = (x, z, r, style, o) => {
    o = o || {};
    const m = X.groundMat(style, o), mesh = new THREE.Mesh(plane(), m);
    mesh.position.set(x, o.y == null ? 0.045 : o.y, z); mesh.scale.set(r * 2, 1, (o.h || r * 2)); mesh.renderOrder = o.ro || 5; if (o.rot) mesh.rotation.y = o.rot;
    if (o.rot) mesh.rotation.y = o.rot;
    const life = o.life || 2, fi = o.fadeIn || 0.12;
    const it = X.put(mesh, life, (k, t) => {
      m.uniforms.uK.value = k;
      m.uniforms.uA.value = Math.min(1, t / fi) * (1 - X.ease.inQ(clamp((k - (o.hold || 0.6)) / (1 - (o.hold || 0.6)), 0, 1)));
      if (o.upd) o.upd(k, t, mesh, m);
    });
    it.mesh = mesh; it.m = m;
    return it;
  };
  /* 衝擊環:一圈 HDR 光帶 + 同一圈的折射 */
  X.ringMat = (o) => add(new THREE.ShaderMaterial({
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    side: THREE.DoubleSide,
    fragmentShader: `uniform vec3 uC, uE; uniform float uI, uK, uT, uW, uA, uNs; varying vec2 vUv;
      ${NOISE}
      void main(){
        vec2 p = (vUv - .5) * 2.; float r = length(p), an = atan(p.y, p.x + 1e-5);
        float w = uW * (1. - uK * .5);
        float x = (r - (.15 + .85 * uK)) / w;
        float band = exp(-x * x) ;
        float n = fbm(vec2(an * uNs, r * 4. - uT * 2.));
        float inner = smoothstep(0., -2.5, x) * exp(x * .8) * .25;
        float a = (band * (.55 + .9 * n) + inner * n) * (1. - uK) * uA;
        vec3 c = mix(uC, uE, band * band) * uI;
        gl_FragColor = vec4(c * a, 0.);
      }`,
    uniforms: { uC: { value: col(o.c) }, uE: { value: col(o.e == null ? 0xffffff : o.e) }, uI: { value: o.I == null ? 2.5 : o.I }, uK: { value: 0 }, uT: { value: 0 },
      uW: { value: o.w == null ? 0.08 : o.w }, uA: { value: 1 }, uNs: { value: o.ns == null ? 5 : o.ns } }
  }));
  X.shock = (x, z, r, o) => {
    o = o || {};
    const m = X.ringMat(o), mesh = new THREE.Mesh(plane(), m), life = o.life || 0.5;
    mesh.position.set(x, o.y == null ? 0.12 : o.y, z); mesh.scale.set(r * 2, 1, r * 2); mesh.renderOrder = o.ro || 20;
    if (o.tilt) { mesh.rotation.x = o.tilt; mesh.rotation.y = o.yaw || 0; }
    const ease = o.ease || ((k) => 1 - Math.pow(1 - k, 3));
    X.put(mesh, life, (k) => { m.uniforms.uK.value = ease(k); }, { });
    if (o.dist !== false && LP.hasD !== false) {
      const dm = X.distMat(1, { s: o.ds == null ? 1.2 : o.ds }), dmesh = new THREE.Mesh(plane(), dm);
      dmesh.position.copy(mesh.position); dmesh.scale.copy(mesh.scale); dmesh.rotation.copy(mesh.rotation);
      dm.uniforms.uCtr.value.set(x, mesh.position.y, z);
      X.put(dmesh, life, (k) => { dm.uniforms.uK.value = 0.15 + 0.85 * ease(k); }, { dist: true });
    }
  };
  /* 熱浪柱:扭曲層的一根往上飄的空氣 */
  X.heat = (x, z, r, h, life, s, o) => {
    o = o || {};
    const g = new THREE.CylinderGeometry(r, r * 0.8, h, 20, 1, true);
    g.translate(0, h / 2, 0);
    const m = X.distMat(0, { s: s || 1 }), mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, 0, z);
    return X.put(mesh, life, (k, t) => { m.uniforms.uS.value = (s || 1) * Math.min(1, t / 0.2) * (1 - X.ease.inQ(clamp((k - 0.6) / 0.4, 0, 1))); if (o.upd) o.upd(k, t, mesh); }, { dist: true });
  };
  /* 透鏡球(時空停止、能量護盾):扭曲層的一顆球 */
  X.lens = (x, y, z, r, life, s, o) => {
    o = o || {};
    const m = X.distMat(2, { s: s || 1 }), mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m);
    mesh.position.set(x, y, z); mesh.scale.setScalar(r);
    m.uniforms.uCtr.value.set(x, y, z);
    return X.put(mesh, life, (k, t) => { if (o.upd) o.upd(k, t, mesh, m); }, { dist: true });
  };
  /* 羽翼:一邊 n 根羽毛排成扇,兩層(飛羽+覆羽);flap(t) 回傳拍動角 */
  X.featherMat = (o) => add(new THREE.ShaderMaterial({
    vertexShader: `varying vec2 vUv; varying vec3 vL; void main(){ vUv = uv; vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    side: THREE.DoubleSide,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uC, uE; uniform float uI, uA, uDis, uT; varying vec2 vUv; varying vec3 vL;
      ${NOISE}
      void main(){
        vec4 tx = texture2D(uMap, vUv);
        float n = fbm(vUv * vec2(3., 8.) + vec2(0., -uT * 1.5));
        vec3 c = mix(uC, uE, pow(max(clamp(vUv.y, 0., 1.), 1e-4), 1.4)) * uI * (.55 + .7 * n);
        float a = tx.a * uA;
        if (uDis > 0.) { float d = fbm(vUv * vec2(4., 10.) + 2.); a *= smoothstep(uDis - .05, uDis + .1, d); c += uE * exp(-sq((d - uDis) * 18.)) * uI * 2.; }
        gl_FragColor = vec4(c * a, 0.);
      }`,
    uniforms: { uMap: { value: X.featherTex() }, uC: { value: col(o.c) }, uE: { value: col(o.e) }, uI: { value: o.I == null ? 1.8 : o.I }, uA: { value: 1 }, uDis: { value: 0 }, uT: { value: 0 } }
  }));
  X.wings = (o) => {
    o = o || {};
    const g = new THREE.Group(), mat = X.featherMat(o), n = o.n || 11, span = o.span || 2.4;
    const fg = new THREE.PlaneGeometry(1, 1); fg.translate(0, 0.5, 0);
    const sides = [];
    for (const sd of [-1, 1]) {
      const sh = new THREE.Group(); sh.position.x = sd * (o.gap || 0.18); g.add(sh);
      const arm = new THREE.Group(); sh.add(arm);
      for (let row = 0; row < 2; row++) {
        const cnt = row === 0 ? n : Math.round(n * 0.7);
        for (let i = 0; i < cnt; i++) {
          const k = i / (cnt - 1);
          const f = new THREE.Mesh(fg, mat);
          const L = (row === 0 ? 0.55 + 0.75 * Math.sin(k * Math.PI * 0.85 + 0.25) : 0.45 + 0.3 * Math.sin(k * Math.PI)) * span * 0.5;
          f.scale.set(L * 0.26, L, 1);
          f.position.set(sd * k * span * 0.5 * (row === 0 ? 1 : 0.75), row * 0.06, -0.01 * row);
          f.rotation.z = sd * (-0.35 - k * 1.25 + (row === 0 ? 0 : 0.25));
          f.renderOrder = 31 - row;
          arm.add(f);
        }
      }
      sides.push({ sh, arm, sd });
    }
    g.mat = mat; g.sides = sides;
    g.flap = (ang, fold) => sides.forEach(s => { s.sh.rotation.y = s.sd * -(ang || 0); s.sh.rotation.z = s.sd * (fold || 0); });
    return g;
  };
  /* 一條光柱(天降、沖天):圓柱 + 能量殼材質 */
  X.pillar = (x, z, r, h, o) => {
    o = o || {};
    const g = new THREE.CylinderGeometry(r * (o.top == null ? 1 : o.top), r, h, 28, 6, true); g.translate(0, h / 2, 0);
    const m = X.energy(Object.assign({ rim: 1.2, core: 0.6, flow: 3, ns: 1.6 }, o)), mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, o.y || 0, z); mesh.renderOrder = o.ro || 25;
    const life = o.life || 0.6;
    const it = X.put(mesh, life, (k, t) => {
      const e = o.grow ? Math.min(1, t / o.grow) : 1;
      mesh.scale.set(1 + (o.widen || 0) * k, e, 1 + (o.widen || 0) * k);
      m.uniforms.uA.value = Math.min(1, t / 0.06) * (1 - X.ease.inQ(clamp((k - 0.5) / 0.5, 0, 1)));
      if (o.upd) o.upd(k, t, mesh, m);
    });
    it.mesh = mesh; it.m = m;
    return it;
  };
  /* 環繞軌道:幾條立體軌道(傾斜的圓)上跑著光點與符文 */
  X.orbits = (cx, cy, cz, o) => {
    o = o || {};
    const g = new THREE.Group(); g.position.set(cx, cy, cz);
    const n = o.n || 3, r = o.r || 1.6, life = o.life || 1.5;
    const rmat = X.ribbonMat({ c: o.c, core: o.e == null ? 0xffffff : o.e, I: o.I == null ? 2 : o.I, flow: 3, ns: 6, cw: 10, soft: 0.7 });
    const rings = [];
    for (let i = 0; i < n; i++) {
      const tilt = (o.tilts && o.tilts[i]) != null ? o.tilts[i] : 0.5 + i * 0.6, yaw = i * TAU / n;
      const m = X.strip(40, rmat); g.add(m);
      rings.push({ m, tilt, yaw, sp: (i % 2 ? -1 : 1) * (o.sp || 2.4) * (1 + i * 0.2), ph: Math.random() * TAU });
    }
    const pt = new THREE.Vector3(), eul = new THREE.Euler();
    const it = X.put(g, life, (k, t) => {
      if (o.follow) { const f = o.follow(); if (f) g.position.set(f.x, cy, f.z); }
      const gr = o.grow ? Math.min(1, t / o.grow) : 1, rr = r * gr * (o.rk ? o.rk(k, t) : 1);
      rings.forEach((R, ri) => {
        eul.set(R.tilt, R.yaw + t * 0.4, 0);
        const head = R.ph + t * R.sp, pairs = [], ks = [];
        for (let j = 0; j < 40; j++) {
          const a = head - j * 0.09 * Math.sign(R.sp);
          pt.set(Math.cos(a) * rr, 0, Math.sin(a) * rr).applyEuler(eul);
          const w = 0.06 * (1 - j / 40);
          pairs.push([pt.x, pt.y + w, pt.z, pt.x, pt.y - w, pt.z]); ks.push(1 - j / 40);
        }
        R.m.set(pairs, ks);
        if (o.spark && Math.random() < o.spark * X.q()) {
          const a = head; pt.set(Math.cos(a) * rr, 0, Math.sin(a) * rr).applyEuler(eul);
          X.p({ x: g.position.x + pt.x, y: g.position.y + pt.y, z: g.position.z + pt.z, vx: 0, vy: 0.3, vz: 0, life: 0.35, c: o.e == null ? 0xffffff : o.e, c1: o.c, I: 2.5, size: 0.09, shape: 'star' });
        }
      });
      rmat.uniforms.uA.value = Math.min(1, t / 0.15) * (1 - X.ease.inQ(clamp((k - 0.7) / 0.3, 0, 1)));
    });
    it.g = g;
    return it;
  };
  /* 浮著的字(符文、卦、星座):canvas 字 + HDR 外發光 */
  X.glyphMat = (ch, o) => {
    o = o || {};
    const t = X.tex('gl:' + ch + (o.font || ''), 128, 128, (g, W) => {
      g.clearRect(0, 0, W, W); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = `bold ${Math.round(W * 0.72)}px ${o.font || '"Noto Sans Runic","Segoe UI Symbol","Noto Sans TC",serif'}`;
      g.shadowColor = '#fff'; g.shadowBlur = 10; g.fillText(ch, W / 2, W * 0.54);
    });
    return add(new THREE.ShaderMaterial({
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
      side: THREE.DoubleSide,
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uC, uE; uniform float uI, uA; varying vec2 vUv;
        void main(){ float a = texture2D(uMap, vUv).a; vec3 c = mix(uC, uE, a * a) * uI; gl_FragColor = vec4(c * a * uA, 0.); }`,
      uniforms: { uMap: { value: t }, uC: { value: col(o.c) }, uE: { value: col(o.e == null ? 0xffffff : o.e) }, uI: { value: o.I == null ? 2 : o.I }, uA: { value: 1 } }
    }));
  };
  X.ease = {
    out: k => 1 - Math.pow(1 - k, 3), in: k => k * k * k, inQ: k => k * k, inOut: k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
    back: k => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }
  };
  X.seg = (k, a, b) => clamp((k - a) / (b - a), 0, 1);
  X.hero = () => { const G = V.G; return G ? { x: G.p.x, z: G.p.z, a: G.p.face } : { x: 0, z: 0, a: 0 }; };
  X.aim = (G, ctx) => { G = G || V.G; return ctx && ctx.aim != null ? ctx.aim : G ? G.p.face : 0; };
  X.at = (x, z, a, d, side) => ({ x: x + Math.sin(a) * d + Math.cos(a) * (side || 0), z: z + Math.cos(a) * d - Math.sin(a) * (side || 0) });
  X.v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  X.eh = (e) => 0.55 + (e && e.r ? e.r * 0.6 : 0.3);
  /* 大招的整體後製參數(沿用 04q 的那一組:合成時讀) */
  X.wave = (x, z, str, size, max) => { const U = V.ultGL; if (U && U.waves) { U.waves.push({ x, z, t: 0, str, size: size || 0.4, max: max || 0.5 }); if (U.waves.length > 4) U.waves.shift(); } };
  X.flash = (c, k) => { const U = V.ultGL; if (!U) return; const q = col(c); U.flash = [q.r, q.g, q.b]; U.flashK = Math.min(0.1, Math.max(U.flashK || 0, k || 0.06)); };
  X.bloom = (k) => { const U = V.ultGL; if (U) U.bloomK = Math.max(U.bloomK || 0, k); };
  X.shake = (s) => { const G = V.G; if (G) G.shake = Math.max(G.shake || 0, s); };
  X.light = (x, z, c, i, d) => V.light && D.draw(() => V.light(x, z, c, i == null ? 1.6 : i, d == null ? 0.3 : d));

  /* ═════════════════ 加強用的高階組件(其餘 209 招共用底層,演出各自組) ═════════════════ */
  const camQ = () => V.G && V.G.camera ? V.G.camera.quaternion : null;
  /* 浮在空中的發光字(符文、卦、星座、干支、煉金符號):放大進場、上浮、淡出 */
  X.sigil = (ch, x, y, z, o) => {
    o = o || {};
    const m = X.glyphMat(ch, { c: o.c, e: o.e, I: o.I == null ? 1.8 : o.I }), g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m), life = o.life || 0.8, S0 = o.s || 1.2;
    X.put(g, life, (k, t) => {
      const f = o.follow ? o.follow() : null;
      g.position.set(f ? f.x : x, y + (o.rise == null ? 0.6 : o.rise) * X.ease.out(k), f ? f.z : z);
      const q = camQ(); if (q) g.quaternion.copy(q);
      g.scale.setScalar(S0 * (0.6 + 0.4 * X.ease.back(X.seg(t, 0, 0.18))) * (1 + (o.grow || 0) * k));
      m.uniforms.uA.value = Math.min(1, t / 0.08) * (1 - X.ease.inQ(X.seg(k, 0.55, 1)));
    });
    return g;
  };
  /* 地上的發光字印:燒進地面再淡掉 */
  X.stamp = (ch, x, z, r, o) => {
    o = o || {};
    const m = X.glyphMat(ch, { c: o.c, e: o.e, I: o.I == null ? 1.6 : o.I }), g = new THREE.Mesh(X.plane(), m);
    g.position.set(x, 0.09, z); g.rotation.y = o.rot || 0; g.renderOrder = 9;
    X.put(g, o.life || 1, (k, t) => { const s = r * 2 * (0.7 + 0.3 * X.ease.out(X.seg(t, 0, 0.15)) + (o.grow || 0.15) * k); g.scale.set(s, 1, s); m.uniforms.uA.value = (1 - X.ease.inQ(k)); });
  };
  /* 能量球(子彈主體):Fresnel 外殼 + 亮核 + 拖尾;follow() 給位置,回傳 null 就收 */
  X.orb = (follow, o) => {
    o = o || {};
    const g = new THREE.Group(), r = o.r || 0.3;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), X.energy({ c: o.c, e: o.e, I: o.I == null ? 1.3 : o.I, rim: 1.4, core: 0.4, flow: o.flow || 4, ns: 3, band: o.band || 0 }));
    const core = new THREE.Mesh(new THREE.SphereGeometry(r * 0.45, 12, 8), X.energy({ c: o.e, e: 0xffffff, I: (o.I || 1.3) * 1.6, rim: 0.6, core: 1.2 }));
    g.add(shell, core);
    let gone = 0;
    X.put(g, o.life || 2, (k, t) => {
      const p = follow(t); if (!p) { if (!gone) { gone = t; } g.visible = false; return; }
      g.position.copy(p); shell.rotation.y = t * 4; const pul = 1 + 0.12 * Math.sin(t * 22); shell.scale.setScalar(pul);
      if (o.spark && Math.random() < o.spark * X.q()) X.p({ x: p.x, y: p.y, z: p.z, vx: (Math.random() - 0.5) * 1.2, vy: (Math.random() - 0.3) * 1.2, vz: (Math.random() - 0.5) * 1.2, life: 0.4, c: o.e, c1: o.c, I: 2.4, size: o.sparkS || 0.06, shape: o.sparkShape || 'spark', stretch: 0.8, drag: 1.5 });
    });
    if (o.trail !== false) X.trail((t) => { const p = follow(t); return p ? p.clone() : null; }, { w: o.tw || r * 0.9, c: o.c, core: o.e, I: o.tI || 1.6, dur: o.dur || 0.22, life: o.life || 2, cw: 7, fill: 0.65, ns: 4, flow: 6, n: 18 });
    return g;
  };
  /* 跟著子彈:回傳一個 follow 函式(子彈結束就回 null) */
  X.ofB = (b, y) => () => (b && !b.dead ? new THREE.Vector3(b.x, y == null ? 0.9 : y, b.z) : null);
  /* 英雄身上的增益光環:能量殼 + 環繞軌道 + 往上飄的粒子;life 秒,跟著英雄 */
  X.aura = (o) => {
    o = o || {};
    const life = o.life || 3, g = new THREE.Group();
    const shM = X.energy({ c: o.c, e: o.e, I: o.I == null ? 0.7 : o.I, rim: 1.8, core: 0.05, flow: o.flow || 2, ns: 2.5, band: o.band || 0.4 });
    const sh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), shM); sh.scale.set(o.r || 0.9, (o.r || 0.9) * 1.25, o.r || 0.9); sh.position.y = 0.9;
    if (o.shell !== false) g.add(sh);
    X.put(g, life, (k, t) => {
      const h = X.hero(); g.position.set(h.x, 0, h.z);
      shM.uniforms.uA.value = Math.min(1, t / 0.2) * (1 - X.seg(t, life - 0.4, life)) * (0.75 + 0.25 * Math.sin(t * 4));
      if (o.rise && Math.random() < o.rise * X.q()) { const an = Math.random() * TAU, r = (o.r || 0.9) * (0.6 + Math.random() * 0.5); X.p({ x: h.x + Math.sin(an) * r, y: 0.1 + Math.random() * 0.4, z: h.z + Math.cos(an) * r, vx: 0, vy: o.up || 1.6, vz: 0, life: 0.8, c: o.e, c1: o.c, I: o.pI || 2.2, size: o.ps || 0.06, shape: o.shape || 'star', turb: 0.2 }); }
      if (o.upd) o.upd(k, t, h);
    });
    if (o.orbit !== false) X.orbits(0, o.oy || 1.0, 0, { n: o.on || 2, r: o.or || (o.r || 0.9) * 1.25, c: o.c, e: o.e, I: o.oI || 1.6, life, grow: 0.25, spark: o.spark == null ? 0.3 : o.spark, sp: o.osp || 2.4, tilts: o.tilts, follow: () => X.hero() });
    return g;
  };
  /* 一圈往外的花瓣/羽毛/碎片爆:shape 決定材質感 */
  X.ring = (x, y, z, o) => {
    const n = X.n(o.n || 16);
    for (let i = 0; i < n; i++) { const an = i / n * TAU + Math.random() * 0.2, sp = (o.speed || 4) * (0.8 + Math.random() * 0.4);
      X.p(Object.assign({}, o, { x, y, z, vx: Math.sin(an) * sp, vy: o.vy == null ? 0.6 : o.vy, vz: Math.cos(an) * sp, life: (o.life || 0.6) * (0.8 + Math.random() * 0.4) })); }
  };
  /* 敵人身上的狀態圖記(暈、發呆、易傷、弱攻、致盲…):頭頂浮一個字,慢慢轉 */
  X.mark = (e, ch, o) => {
    o = o || {};
    const m = X.glyphMat(ch, { c: o.c, e: o.e, I: o.I == null ? 1.6 : o.I }), g = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m), life = o.life || 1.5;
    X.put(g, life, (k, t) => {
      if (e.hp > 0) g.position.set(e.x, X.eh(e) + 0.9 + 0.08 * Math.sin(t * 5), e.z);
      const q = camQ(); if (q) g.quaternion.copy(q);
      g.scale.setScalar((o.s || 0.6) * X.ease.back(X.seg(t, 0, 0.2)));
      m.uniforms.uA.value = Math.min(1, t / 0.1) * (1 - X.seg(t, life - 0.3, life)) * (e.hp > 0 ? 1 : 0);
    });
  };
  /* 一條實體鏈條(勾索、枷鎖):環節沿線排,材質金屬 */
  X.chain = (from, to, o) => {
    o = o || {};
    const n = o.n || 14, g = new THREE.Group(), mat = X.solid({ c: o.c || 0x6a6a78, e: o.e || 0xffc060, h: 0xffffff, metal: 0.95, rimK: 1.4, I: 1.2, glow: o.glow || 0.1 });
    const geo = new THREE.TorusGeometry(o.lr || 0.13, (o.lr || 0.13) * 0.28, 6, 12);
    const links = []; for (let i = 0; i < n; i++) { const l = new THREE.Mesh(geo, mat); g.add(l); links.push(l); }
    const A = new THREE.Vector3(), B = new THREE.Vector3();
    X.put(g, o.life || 0.6, (k, t) => {
      A.copy(from(t)); B.copy(to(t)); const sag = o.sag == null ? 0.25 : o.sag;
      links.forEach((l, i) => { const f = i / (n - 1); l.position.copy(A).lerp(B, f); l.position.y -= Math.sin(f * Math.PI) * sag; l.lookAt(B); l.rotateZ(i % 2 ? Math.PI / 2 : 0); l.rotateX(Math.PI / 2); l.scale.set(1, 1.45, 1); });   /* 0.86:環面要沿著鏈條方向、相鄰兩環互相垂直扣住(原本每環都正對鏈條方向,像一疊墊圈) */
      mat.uniforms.uA.value = 1 - X.seg(k, 0.8, 1);
    });
    return g;
  };
  /* 地刺(岩、冰、晶、荊棘):一排或一圈尖錐從地裡頂出、停一下、縮回 */
  X.spikes = (pts, o) => {
    o = o || {};
    const g = new THREE.Group(), mat = o.mat || X.solid({ c: o.c || 0x5a5048, e: o.e || 0xffa040, h: 0xfff0d0, metal: o.metal == null ? 0.2 : o.metal, rimK: 1.4, I: 1.1, vein: o.vein == null ? 0.8 : o.vein, ns: 4 });
    const list = pts.map((p, i) => { const h = (o.h || 1.1) * (p.h || (0.7 + Math.random() * 0.6)), m = new THREE.Mesh(new THREE.ConeGeometry((o.r || 0.18) * (p.s || 1), h, o.sides || 5), mat); m.geometry.translate(0, h / 2, 0); m.position.set(p.x, 0, p.z); m.rotation.set((Math.random() - 0.5) * 0.4, Math.random() * TAU, (Math.random() - 0.5) * 0.4); m.scale.setScalar(0.01); g.add(m); return { m, d: p.d || i * (o.step || 0.03) }; });
    const life = o.life || 1.2;
    X.put(g, life, (k, t) => { list.forEach(L => { const up = X.ease.back(X.seg(t, L.d, L.d + 0.1)), dn = X.seg(t, life - 0.35, life); L.m.scale.set(1, Math.max(0.01, up * (1 - dn)), 1); }); });
    list.forEach(L => X.later(L.d, () => { X.burst(L.m.position.x, 0.1, L.m.position.z, { n: 5, speed: 2.5, el: 1, c: o.dust || 0xa08a70, c1: 0x2a2018, I: 0.9, size: 0.08, shape: 'shard', life: 0.5, grav: -9, drag: 0.6 }); }));
    return g;
  };
  X.line = (x0, z0, a, L, n) => { const out = []; for (let i = 0; i < n; i++) { const d = (i + 0.5) / n * L; out.push(Object.assign(X.at(x0, z0, a, d), { d: i * 0.025 })); } return out; };
  X.circlePts = (x, z, r, n, ph) => { const out = []; for (let i = 0; i < n; i++) { const an = (ph || 0) + i / n * TAU; out.push({ x: x + Math.sin(an) * r, z: z + Math.cos(an) * r }); } return out; };
  /* 治癒、護盾、能量回流:光點從某處飛回英雄身上 */
  X.toHero = (x, y, z, o) => {
    const n = X.n(o.n || 10);
    for (let i = 0; i < n; i++) X.later(Math.random() * (o.spread || 0.2), () => {
      const s = new THREE.Vector3(x + (Math.random() - 0.5) * (o.jit || 1), y + Math.random() * 0.5, z + (Math.random() - 0.5) * (o.jit || 1)), dur = o.dur || 0.45, ph = Math.random() * TAU;
      X.trail((t) => { if (t > dur) return null; const h = X.hero(), k = X.ease.inOut(t / dur); return new THREE.Vector3(s.x + (h.x - s.x) * k + Math.sin(ph + t * 9) * 0.3 * (1 - k), s.y + (1.0 - s.y) * k + Math.sin(k * Math.PI) * 0.8, s.z + (h.z - s.z) * k + Math.cos(ph + t * 9) * 0.3 * (1 - k)); },
        { w: o.w || 0.06, c: o.c, core: o.e, I: o.I || 2, dur: 0.18, life: dur + 0.25, cw: 10, fill: 0.8, n: 12 });
    });
  };
  /* 英雄當下的瞄準方向與前方點 */
  /* 出手點前方 d 格。這一招有鎖定落點(arcTargetPoint)的話,就用真正的落點,不用固定的 d:
     以前固定放在前面 3 格左右,敵人站得遠一點,砸下來的東西就和傷害圈分成兩處(3.93.1) */
  X.front = (G, ctx, d) => { const h = X.hero(), a = X.aim(G, ctx), g = G || V.G, tp = d >= 2.8 && g && g._tp && Math.abs(g._tp.t - g.time) < 0.001 ? g._tp : null;
    if (tp) return { x: tp.x, z: tp.z, a, hx: h.x, hz: h.z };
    return Object.assign(X.at(h.x, h.z, a, d || 3), { a, hx: h.x, hz: h.z }); };
  X.nearest = (x, z, n, r) => { const G = V.G; return (G && G.enemies || []).filter(e => e.hp > 0 && (r == null || Math.hypot(e.x - x, e.z - z) < r)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, n || 99); };
  /* 加強層的亮度:疊在原本特效上面時整體壓低,保住層次不刷白(首批 18 招不受影響) */
  X.augK = 0.62;
  ['energy', 'ribbonMat', 'circleMat', 'groundMat', 'glyphMat', 'ringMat', 'featherMat'].forEach(nm => { const f = X[nm]; if (!f) return; X[nm] = function () { const m = f.apply(this, arguments); if (X._ak && m && m.uniforms && m.uniforms.uI) m.uniforms.uI.value *= X._ak; return m; }; });
  X.add = add; X.pre = pre;
});
