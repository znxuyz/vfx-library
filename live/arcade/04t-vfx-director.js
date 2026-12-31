/* ============================================
   秘儀地城 · 特效導演層(04t,特效庫 0.73 起)
   ────────────────────────────────────────────
   使用者 12/28:「227 招每一招都要有符合牌名的招牌輪廓、施法節奏、命中形變、
   持續效果、收尾,不准只換顏色、加粒子、光圈或爆炸交差」(規格:docs/227招特效規格.md)。

   做法:一個「導演層」統管有登記的招式。登記了的招:
     · 舊的各層(04f~04s 的流派特效、04l 造型、04m 出手長相、04n 演出層、04q GPU 層、
       序列圖)在這一招的時間裡一律不畫(閘門:V.emit / V.add / V.light / V.sheetFx);
     · 改由 ArcDirector.S[招牌 id] 自己畫:出手(cast)、子彈主體(bullet/trail/end)、
       地形(zone/tick)、命中(hit)、範圍(shock)、斬擊(slash)、閃電(zap)、地刺(spike)…
     · 這些入口全部是遊戲本來就會叫的事件,位置、範圍、方向、段數都從事件拿,
       所以特效一定跟判定對齊(固定型鎖在事件的位置,跟隨型跟著子彈或主角,
       鎖定型跟著同一隻怪)。導演層不碰傷害、判定、時間。
   沒登記的招、遺物、敵人照舊。ArcDirector.on = false(預設)時整層不作用,遊戲跟以前一模一樣
   —— 這就是回退的開關。特效庫的 DEMO 頁用 ?dir=1 打開、?dir=0 看舊版。

   效能:形狀幾何全部快取共用(userData.shared);材質同一支 shader(只編一次,進場時預編);
   不新增光源(只用既有 4 盞共用燈的 V.light,一招最多一次);低畫質主體照畫、碎屑減半、
   不畫次要的粒子。每個入口都包 try/catch,特效出錯不會讓遊戲停下來。
============================================ */

/* 3.68.1:正式網站的 three.js 是進遊戲才載的(PetRoom.loadThree),網頁剛打開時還沒有 THREE。
   04t / 04u 每一支都包在 arcVfx2Defer(...) 裡:已經有 THREE(特效庫、測試)就馬上裝;
   還沒有就排隊,等 ArcGame.buildScene 在 ArcVfx.init 之前叫 arcVfx2Defer.flush() 才照原本順序裝上。
   裝的時候出錯記在 arcVfx2Defer.errs(04uY 看到就換回原本的特效)。 */
var arcVfx2Defer = (() => {
  const q = [];
  const runOne = f => { try { f(); } catch (e) { d.errs.push(String((e && e.message) || e)); } };
  const d = f => { if (typeof THREE !== 'undefined' && !q.length) runOne(f); else q.push(f); };
  d.errs = [];
  d.pending = () => q.length;
  d.flush = () => {
    if (typeof THREE === 'undefined') return false;
    while (q.length) runOne(q.shift());
    return true;
  };
  return d;
})();

const ArcDirector = { on: false, S: {}, art: {}, ver: '0.90.0' };

arcVfx2Defer(() => {
  if (typeof ArcVfx === 'undefined') return;
  const V = ArcVfx, D = ArcDirector;
  try {
    const q = (typeof location !== 'undefined' && location.search) || '';
    const m = q.match(/[?&]dir=([01])/);
    if (m) D.on = m[1] === '1';
    else if (typeof ARC_DIR_DEFAULT !== 'undefined') D.on = !!ARC_DIR_DEFAULT;
    else { const v = localStorage.getItem('arc-vfx-dir'); if (v != null) D.on = v === '1'; }
  } catch (e) { }

  const init0 = V.init;
  V.init = function () {
    const r = init0.apply(this, arguments);
    try { if (D.on) setup(); D.reset(); } catch (e) { console.warn('director', e); }
    return r;
  };

  /* ═════════ 開門 / 關門 ═════════ */
  D.dr = 0;                                    // > 0:導演自己在畫,閘門打開
  D.sys = 0;                                   // > 0:流派機制(擊破、爻、熱度追擊、DoT 引爆…)在畫,照舊不攔
  D.own = (k) => D.on && D.sys === 0 && k != null && !!D.S[k];
  /* 檢查用(特效庫錄招):D.hideSys = true 時流派機制的畫面也藏起來,才看得清楚招式本身 */
  D.hideSys = typeof ARC_DIR_HIDESYS !== 'undefined' && !!ARC_DIR_HIDESYS;
  /* 疊加模式(典藏版用):D.keep[招] = true 的招,舊層照畫,導演的東西疊在上面(不取代、不簡化原本的特效) */
  D.keep = {};
  D.gate = () => D.on && D.dr === 0 && (D.sys === 0 ? (V._cur != null && !!D.S[V._cur] && !D.keep[V._cur] && !(V.G && V.G._inRelic)) : D.hideSys);
  D.errs = [];
  D.draw = (fn) => { D.dr++; try { return fn(); } catch (e) { if (D.errs.length < 20) D.errs.push((V._cur || '?') + ': ' + String(e && e.stack || e).slice(0, 400)); if (!D._warned) { D._warned = 1; console.warn('director', e); } } finally { D.dr--; } };
  D.run = (key, ev, args) => {
    const S = D.S[key];
    if (!S || !S[ev]) return undefined;
    const prev = V._cur; V._cur = key;
    try { return D.draw(() => S[ev].apply(S, args)); } finally { V._cur = prev; }
  };
  D.reset = () => { D.st = {}; D._fh = 0; };
  D.st = {};
  /* 每一招的狀態(出手時建,之後的事件拿來用:例如諸神黃昏的劍在出手時鑄好,劈下時用同一把) */
  D.state = (key) => (D.st[key] = D.st[key] || {});

  let done = false;
  function setup() {
    if (done || typeof THREE === 'undefined') return;
    done = true;
    const K = D.K = kit();
    /* 招牌登記進 ArcVfxSkill:keyOf 就會用牌自己的 id(同一個 fx 的不同牌各自分開) */
    D._old = {};
    Object.keys(D.S).forEach(k => {
      if (typeof ArcVfxSkill === 'undefined') return;
      D._old[k] = ArcVfxSkill[k];
      ArcVfxSkill[k] = function (G, ctx, made) {
        const st = D.state(k); if (st.t0 == null) st.t0 = G.time; st.made = made; st.ctx = ctx;
        D.last = { k, t: G.time };
        D.run(k, 'cast', [G, ctx, made || {}]);
        if (D.keep[k] && D._old[k]) return D._old[k].apply(this, arguments);
        /* 出手當下就有的地形、子彈,有自己的事件會處理;這裡只補做 dash / 增益這類沒有事件的 */
      };
    });

    /* ── 閘門:登記的招在它自己的時間裡,舊層畫不出東西 ── */
    const emit0 = V.emit;
    V.emit = function (o) { if (D.gate()) return; return emit0.call(this, o); };
    const add0 = V.add;
    V.add = function (mesh, life, update, o) {
      if (D.gate()) return Object.assign({ mesh, life, max: life, update, skipped: true }, o || {});
      return add0.call(this, mesh, life, update, o);
    };
    const light0 = V.light;
    V.light = function () { if (D.gate()) return; return light0.apply(this, arguments); };
    ['sheetFx', 'sheetLink', 'screen', 'letterbox', 'speedLines', 'banner', 'push', 'ultCine', 'hitstop'].forEach(n => {
      const f = V[n]; if (typeof f !== 'function') return;
      V[n] = function () { if (D.gate() || (D.hideSys && (n === 'sheetFx' || n === 'sheetLink'))) return false; return f.apply(this, arguments); };
    });
    /* V.later 記住是哪一招叫的(延遲的東西也走同一招的閘門) */
    const later0 = V.later;
    V.later = function (t, fn) {
      const cx = V._cur;
      if (cx == null) return later0.call(this, t, fn);
      return later0.call(this, t, () => { const p = V._cur; V._cur = cx; try { fn(); } finally { V._cur = p; } });
    };

    /* ── 事件:登記的招交給自己的導演,其他照舊 ── */
    const wrap = (name, pick, ev) => {
      const f0 = V[name];
      V[name] = function () {
        const key = pick.apply(this, arguments);
        if (D.own(key) && !(V.G && V.G._inRelic) && D.dr === 0) {
          const r = D.run(key, ev || name, [...arguments]);
          if (D.keep[key]) return f0.apply(this, arguments);
          return r;
        }
        return f0.apply(this, arguments);
      };
    };
    const cur = () => V._cur;
    /* 出手前(引擎先叫 castMark 才做效果):這一招的狀態從這裡重新開始 */
    const cm0 = V.castMark;
    V.castMark = function (G, ctx) {
      const key = ctx && ctx.def && V.keyOf(ctx.def);
      if (D.own(key) && D.dr === 0) { D.st[key] = { t0: G.time, ctx, n: 0 }; const r = D.run(key, 'mark', [G, ctx]); return D.keep[key] ? cm0.apply(this, arguments) : r; }
      return cm0.apply(this, arguments);
    };
    wrap('shock', cur); wrap('puff', cur); wrap('zap', cur); wrap('slash', cur);
    /* 地刺:導演畫了就回 true(引擎就藏起共用錐子) */
    const sp0 = V.spike;
    V.spike = function (x, z, c) {
      if (D.own(V._cur) && D.dr === 0 && !(V.G && V.G._inRelic)) { const r = D.run(V._cur, 'spike', [x, z, c]); return D.keep[V._cur] ? sp0.apply(this, arguments) : r !== false; }
      return sp0.apply(this, arguments);
    };
    const hit0 = V.hit;
    V.hit = function (e, info) {
      const key = V._cur;
      if (info && info.src !== 'relic' && D.own(key) && D.dr === 0) {
        if (D.keep[key]) { if (++D._fh <= 14) D.run(key, 'hit', [e, info]); return hit0.apply(this, arguments); }
        if (++D._fh > 14) return;
        return D.run(key, 'hit', [e, info]);
      }
      return hit0.apply(this, arguments);
    };
    /* 子彈:引擎做的光球藏起來,換成這一招的主體 */
    const b0 = V.bullet, tr0 = V.trail, be0 = V.bulletEnd;
    V.bullet = function (b) {
      if (b && D.own(b.cx) && D.keep[b.cx]) { b._lk = true; D.run(b.cx, 'bullet', [b]); return b0.apply(this, arguments); }
      if (b && D.own(b.cx)) {
        b._dir = true; b.mesh.children.forEach(c => { c.visible = false; });
        b._flare = null;
        return D.run(b.cx, 'bullet', [b]);
      }
      return b0.apply(this, arguments);
    };
    V.trail = function (b, dt) {
      if (b && b._lk) { D.run(b.cx, 'trail', [b, dt]); return tr0.apply(this, arguments); }
      if (b && b._dir) {
        if (b._body) b._body.rotation.y = (b._yaw != null ? b._yaw : Math.atan2(b.vx, b.vz)) - b.mesh.rotation.y;
        return D.run(b.cx, 'trail', [b, dt]);
      }
      return tr0.apply(this, arguments);
    };
    V.bulletEnd = function (b) {
      if (b && b._lk && !b._lkEnd) { b._lkEnd = 1; D.run(b.cx, 'end', [b]); return be0.apply(this, arguments); }
      if (b && b._dir) { b.dead = true; return D.run(b.cx, 'end', [b]); }
      return be0.apply(this, arguments);
    };
    /* 地形:地上的平面換成這一招自己的材質(或藏起來,由導演畫);每一跳通知導演 */
    const zl0 = V.zoneLook, zt0 = V.zoneTick;
    V.zoneLook = function (z) {
      if (z && !z.relic && D.own(z.cx) && D.keep[z.cx]) {
        const m = zl0.apply(this, arguments); z._lk = true;
        V.later(0, () => { if (z.mesh) D.run(z.cx, 'zone', [z]); });
        return m;
      }
      if (z && !z.relic && D.own(z.cx)) {
        z._dir = true;
        const mat = D.run(z.cx, 'zoneMat', [z]) || K.invisible();
        V.later(0, () => { if (z.mesh) D.run(z.cx, 'zone', [z]); });
        return mat;
      }
      return zl0.apply(this, arguments);
    };
    V.zoneTick = function (z, dt) {
      if (z && z._lk) {
        if (z._tt != null && z.tt > z._tt + 1e-6) D.run(z.cx, 'tick', [z]);
        z._tt = z.tt; D.run(z.cx, 'zoneTick', [z, dt]);
        return zt0.apply(this, arguments);
      }
      if (z && z._dir) {
        if (z.mesh && z.mesh.material && z.mesh.material.uniforms && z.mesh.material.uniforms.uOp) {
          const U = z.mesh.material.uniforms; U.uOp.value = z.mesh.material.opacity; if (U.uT) U.uT.value += dt; if (U.uK) U.uK.value = 1 - Math.max(0, z.life) / (z.max || 1);
        }
        if (z._tt != null && z.tt > z._tt + 1e-6) D.run(z.cx, 'tick', [z]);
        z._tt = z.tt;
        return D.run(z.cx, 'zoneTick', [z, dt]);
      }
      return zt0.apply(this, arguments);
    };
    /* 引擎的預告圈與預告線:登記的招自己畫(位置、半徑、方向、時間都照引擎) */
    const G = ArcGame;
    ['ringMark', 'lineMark'].forEach(n => {
      const f0 = G[n]; if (typeof f0 !== 'function') return;
      G[n] = function () {
        const key = V._cur;
        const g = f0.apply(this, arguments);
        if (D.own(key) && D.S[key][n] && D.dr === 0) { if (g && !D.keep[key]) g.visible = false; D.run(key, n, [...arguments]); }
        return g;
      };
    });
    /* 04q(GPU 層)包著 castFx:登記的招出手那一下把 GPU 層的「本招專屬」關掉(它看 V.gpuOn),
       泛光、扭曲這些整體後製照舊由它管,只是不替這一招畫東西 */
    const cf0 = G.castFx;
    G.castFx = function (fx, ctx) {
      const key = V.keyOf && ctx && ctx.def ? (V.keyOf(ctx.def) || fx) : fx;
      if (!D.own(key)) return cf0.apply(this, arguments);
      if (D.keep[key]) { D.st[key] = { t0: this.time, ctx, n: 0, fxRan: 1 }; return cf0.apply(this, arguments); }
      /* 每一次真的出手都從新的狀態開始(命運之杯這種「招裡再放一招」也一樣) */
      const o0 = D.st[key];
      if (!o0 || o0.ctx !== ctx || o0.fxRan) D.st[key] = { t0: this.time, ctx, n: 0 };
      D.st[key].fxRan = 1;
      const g0 = V.gpuOn; V.gpuOn = false;
      try { return cf0.apply(this, arguments); } finally { V.gpuOn = g0; }
    };
    /* 流派機制(ArcCombat:擊破、超擊破、爻與卦、熱度追擊、DoT 引爆、塔羅分段)是全派共用的系統回饋,
       不是哪一招的主體:它們自己的畫面照舊(連它們排的延遲動作也一樣) */
    if (typeof ArcCombat !== 'undefined') Object.keys(ArcCombat).forEach(n => {
      const f = ArcCombat[n];
      if (typeof f !== 'function' || n === 'reset') return;
      ArcCombat[n] = function (Gm) {
        const L = Gm && Gm.later, n0 = L ? L.length : 0;
        D.sys++;
        try { return f.apply(this, arguments); }
        finally {
          D.sys--;
          if (L) for (let i = n0; i < L.length; i++) { const l = L[i]; if (l && !l._sys) { const fn = l.fn; l._sys = 1; l.fn = function () { D.sys++; try { return fn.apply(this, arguments); } finally { D.sys--; } }; } }
        }
      };
    });
    const up0 = V.update;
    V.update = function (dt) { D._fh = 0; return up0.apply(this, arguments); };
    const rs0 = V.reset;
    V.reset = function () { const r = rs0.apply(this, arguments); D.reset(); return r; };
  }
  D.setup = setup;

  /* ═════════════════════ 工具組 ═════════════════════ */
  function kit() {
    const T = THREE, TAU = Math.PI * 2;
    const K = {};
    K.TAU = TAU;
    const shared = (o) => { if (o) { o.userData = o.userData || {}; o.userData.shared = true; } return o; };
    K.shared = shared;
    K.col = (c) => new T.Color(c);
    K.mix = (a, b, k) => K.col(a).lerp(K.col(b), k).getHex();
    K.rand = (a, b) => a + Math.random() * (b - a);
    K.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    K.ease = {
      out: k => 1 - Math.pow(1 - k, 3), in: k => k * k * k, inOut: k => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
      back: k => { const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); },
      el: k => (k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - 0.75) * (TAU / 3)) + 1)
    };
    K.seg = (k, a, b) => K.clamp((k - a) / (b - a), 0, 1);       // k 在 a..b 之間的進度
    K.low = () => V.tier === 'low' || V.q < 1 || (V.G && V.G.low);
    K.n = (n) => Math.max(1, Math.round(n * (K.low() ? 0.5 : V.tier === 'mid' ? 0.75 : 1)));
    K.G = () => V.G;
    /* 方向:引擎的 ang 往 (sin a, cos a) 走 */
    K.dir = (a) => ({ x: Math.sin(a), z: Math.cos(a) });
    K.at = (x, z, a, d, side) => ({ x: x + Math.sin(a) * d + Math.cos(a) * (side || 0), z: z + Math.cos(a) * d - Math.sin(a) * (side || 0) });

    /* ── 材質:一支 shader,全部招式共用(只編一次) ──
       uC 本體色、uE 亮邊色、uH 高光色、uGlow 自發光、uDis 溶解(0 實心 → 1 消失,邊緣發亮)、
       uOv 覆蓋率(1 一般混合看得清楚、0 純加亮)、uA 透明度、uStripe 沿著 y 流動的光紋(符文流火) */
    const NOISE = `
      float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p){ return vn(p) * 0.55 + vn(p * 2.03 + 3.7) * 0.3 + vn(p * 4.1 + 1.3) * 0.15; }`;
    const SOLID_VS = `
      varying vec3 vN; varying vec3 vV; varying vec3 vL; varying vec2 vUv;
      void main(){
        vUv = uv; vL = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`;
    const SOLID_FS = `
      uniform vec3 uC; uniform vec3 uE; uniform vec3 uH; uniform float uGlow; uniform float uDis; uniform float uA;
      uniform float uOv; uniform float uT; uniform float uStripe; uniform float uRim; uniform float uMetal; uniform float uNs;
      uniform sampler2D uMap; uniform float uUseMap;
      varying vec3 vN; varying vec3 vV; varying vec3 vL; varying vec2 vUv;
      ${NOISE}
      void main(){
        vec3 n = normalize(vN), v = normalize(vV);
        float ndl = clamp(dot(n, normalize(vec3(-0.35, 0.85, 0.45))), 0.0, 1.0);
        float fr = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.2);
        float g = fbm(vL.xz * uNs + vL.y * uNs * 0.7);
        vec3 base = uC * (0.42 + 0.58 * ndl) * (0.85 + 0.3 * g);
        vec3 hv = normalize(v + normalize(vec3(-0.35, 0.85, 0.45)));
        float spec = pow(clamp(dot(n, hv), 0.0, 1.0), mix(12.0, 48.0, uMetal)) * (0.25 + uMetal * 0.9);
        vec3 col = base + uH * spec + uE * fr * uRim;
        if (uUseMap > 0.5) { vec4 tx = texture2D(uMap, vUv); col = mix(col, tx.rgb * (0.5 + ndl * 0.6) + uE * tx.a * 0.25, tx.a * 0.85); col += uE * tx.a * uGlow * 0.6; }
        float st = 0.0;
        if (uStripe > 0.0) { float vn2 = fbm(vL.xy * vec2(5.2, 1.8) + vec2(vL.z * 4.0, -uT * 1.4)); st = smoothstep(0.62, 0.645, vn2) * (1.0 - smoothstep(0.655, 0.68, vn2)) * uStripe * 1.6; }   /* 0.86 第二版:能量紋改成細線(原本一大塊一大塊亮斑,石柱看起來像豹紋) */
        col += uE * (uGlow + st);
        float a = uA;
        if (uDis > 0.0) {
          float d = fbm(vL.xy * 2.3 + vL.z * 1.7) ;
          if (d < uDis) discard;
          float edge = 1.0 - smoothstep(0.0, 0.09, d - uDis);
          col = mix(col, uE * 2.2 + 0.35, edge);
        }
        gl_FragColor = vec4(col * a, a * uOv);
      }`;
    const GLOW_FS = `
      uniform vec3 uC; uniform vec3 uE; uniform float uA; uniform float uOv; uniform float uT; uniform float uDis; uniform float uCore;
      varying vec3 vN; varying vec3 vV; varying vec3 vL; varying vec2 vUv;
      ${NOISE}
      void main(){
        vec3 n = normalize(vN), v = normalize(vV);
        float fr = pow(1.0 - abs(dot(n, v)), 1.6);
        float g = fbm(vL.xy * 3.0 + vec2(0.0, -uT * 1.5));
        float a = (fr * 0.85 + uCore * (1.0 - fr)) * (0.7 + 0.5 * g) * uA;
        if (uDis > 0.0) { float d = fbm(vL.xy * 2.1 + vL.z); a *= smoothstep(uDis - 0.05, uDis + 0.08, d); }
        vec3 col = mix(uC, uE, fr);
        gl_FragColor = vec4(col * a, a * uOv);
      }`;
    const preBlend = (m) => { m.blending = T.CustomBlending; m.blendEquation = T.AddEquation; m.blendSrc = T.OneFactor; m.blendDst = T.OneMinusSrcAlphaFactor; return m; };
    K.solid = (o) => {
      o = o || {};
      const m = new T.ShaderMaterial({
        vertexShader: SOLID_VS, fragmentShader: SOLID_FS, transparent: true, depthWrite: o.depth !== false, side: o.side || T.FrontSide,
        uniforms: {
          uC: { value: K.col(o.c == null ? 0x888888 : o.c) }, uE: { value: K.col(o.e == null ? 0xffffff : o.e) }, uH: { value: K.col(o.h == null ? 0xffffff : o.h) },
          uGlow: { value: o.glow || 0 }, uDis: { value: o.dis || 0 }, uA: { value: o.a == null ? 1 : o.a }, uOv: { value: o.ov == null ? 1 : o.ov },
          uT: { value: 0 }, uStripe: { value: o.stripe || 0 }, uRim: { value: o.rim == null ? 0.9 : o.rim }, uMetal: { value: o.metal || 0 },
          uNs: { value: o.ns == null ? 2.5 : o.ns }, uMap: { value: o.map || null }, uUseMap: { value: o.map ? 1 : 0 }
        }
      });
      return preBlend(m);
    };
    K.glow = (o) => {
      o = o || {};
      const m = new T.ShaderMaterial({
        vertexShader: SOLID_VS, fragmentShader: GLOW_FS, transparent: true, depthWrite: false, side: o.side || T.DoubleSide,
        uniforms: { uC: { value: K.col(o.c == null ? 0xffffff : o.c) }, uE: { value: K.col(o.e == null ? 0xffffff : o.e) }, uA: { value: o.a == null ? 1 : o.a },
          uOv: { value: o.ov == null ? 0.35 : o.ov }, uT: { value: 0 }, uDis: { value: 0 }, uCore: { value: o.core == null ? 0.25 : o.core } }
      });
      return preBlend(m);
    };
    /* 貼圖平面(地上的印記、牌面、字):premultiplied,uOv 控制在亮地板上也看得清 */
    const FLAT_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
    const FLAT_FS = `
      uniform sampler2D uMap; uniform vec3 uC; uniform vec3 uE; uniform float uA; uniform float uOv; uniform float uT; uniform float uDis; uniform float uK;
      uniform float uScroll; uniform float uFill;
      varying vec2 vUv;
      ${NOISE}
      void main(){
        vec2 uv = vUv;
        vec4 tx = texture2D(uMap, uv);
        float a = tx.a * uA;
        if (uFill < 1.0) { float r = length(uv - 0.5) * 2.0; a *= smoothstep(uFill + 0.02, uFill - 0.02, r); }
        if (uDis > 0.0) { float d = fbm(uv * 7.0); float e = smoothstep(uDis - 0.02, uDis + 0.1, d); a *= e; }
        float fl = uScroll > 0.0 ? 0.75 + 0.35 * fbm(uv * 5.0 + vec2(uT * uScroll, -uT * uScroll * 0.7)) : 1.0;
        vec3 col = mix(uC, uE, tx.r) * fl * (0.6 + tx.g * 0.6);
        gl_FragColor = vec4(col * a, a * uOv);
      }`;
    K.flat = (map, o) => {
      o = o || {};
      const m = new T.ShaderMaterial({ vertexShader: FLAT_VS, fragmentShader: FLAT_FS, transparent: true, depthWrite: false, side: T.DoubleSide,
        uniforms: { uMap: { value: map }, uC: { value: K.col(o.c == null ? 0xffffff : o.c) }, uE: { value: K.col(o.e == null ? 0xffffff : o.e) },
          uA: { value: o.a == null ? 1 : o.a }, uOv: { value: o.ov == null ? 0.6 : o.ov }, uT: { value: 0 }, uDis: { value: 0 }, uK: { value: 0 },
          uScroll: { value: o.scroll || 0 }, uFill: { value: 1 }, uOp: { value: 1 } } });
      m.depthTest = o.top ? false : true;
      return preBlend(m);
    };
    K.invisible = () => { const m = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }); return m; };

    /* ── 幾何快取 ── */
    const GEO = {};
    K.geo = (name, fn) => GEO[name] || (GEO[name] = shared(fn()));
    /* 很多個方塊拼成一個幾何(符文刻痕、卦爻、刀柄…)。boxes: [cx, cy, cz, sx, sy, sz, rz] */
    K.boxes = (boxes) => {
      const parts = boxes.map(b => {
        const g = new T.BoxGeometry(b[3], b[4], b[5]);
        if (b[6]) g.rotateZ(b[6]);
        if (b[7]) g.rotateY(b[7]);
        g.translate(b[0], b[1], b[2]);
        return g;
      });
      return K.merge(parts);
    };
    K.merge = (parts) => {
      let nV = 0, nI = 0;
      parts.forEach(g => { nV += g.attributes.position.count; nI += g.index ? g.index.count : g.attributes.position.count; });
      const pos = new Float32Array(nV * 3), nor = new Float32Array(nV * 3), uv = new Float32Array(nV * 2), idx = [];
      let o = 0;
      parts.forEach(g => {
        const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
        pos.set(P.array, o * 3); if (N) nor.set(N.array, o * 3); if (U) uv.set(U.array, o * 2);
        if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.array[i] + o);
        else for (let i = 0; i < P.count; i++) idx.push(i + o);
        o += P.count; g.dispose();
      });
      const out = new T.BufferGeometry();
      out.setAttribute('position', new T.BufferAttribute(pos, 3));
      out.setAttribute('normal', new T.BufferAttribute(nor, 3));
      out.setAttribute('uv', new T.BufferAttribute(uv, 2));
      out.setIndex(idx);
      return out;
    };
    /* 符文、字形:線段 → 有厚度的刻條(座標 0..1,y 往上) */
    K.strokes = (segs, w, d) => K.boxes(segs.map(([x1, y1, x2, y2]) => {
      const L = Math.hypot(x2 - x1, y2 - y1), a = Math.atan2(y2 - y1, x2 - x1);
      return [(x1 + x2) / 2 - 0.5, (y1 + y2) / 2 - 0.5, 0, L + w * 0.9, w, d, a];
    }));
    /* 2D 外形擠出(刀、角、獸形、盾…)。pts: [[x,y]...] 或 THREE.Shape */
    K.extrude = (shape, depth, bevel) => {
      const s = Array.isArray(shape) ? new T.Shape(shape.map(p => new T.Vector2(p[0], p[1]))) : shape;
      const g = new T.ExtrudeGeometry(s, { depth: depth || 0.1, bevelEnabled: bevel !== 0, bevelThickness: (bevel || 0.03), bevelSize: (bevel || 0.03), bevelSegments: 1, curveSegments: 10 });
      g.translate(0, 0, -(depth || 0.1) / 2);
      g.computeVertexNormals();
      return g;
    };
    /* 光滑曲線外形:控制點用 Catmull-Rom 補成平滑輪廓 */
    K.smooth = (pts, n) => {
      const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], 0)), true, 'centripetal');
      return c.getPoints(n || pts.length * 6).map(v => [v.x, v.y]);
    };
    /* 漸細的管子(角、根、藤、鞭):path 是 Vector3 陣列,r0 → r1 */
    K.taper = (path, r0, r1, seg, rad) => {
      const curve = new T.CatmullRomCurve3(path.map(p => (p.isVector3 ? p : new T.Vector3(p[0], p[1], p[2]))));
      const g = new T.TubeGeometry(curve, seg || 24, 1, rad || 8, false);
      const P = g.attributes.position, N = g.attributes.normal;
      const rs = (rad || 8) + 1, ns = (seg || 24) + 1;
      const pts = curve.getSpacedPoints(ns - 1);
      for (let i = 0; i < ns; i++) {
        const k = i / (ns - 1), r = r0 + (r1 - r0) * k;
        for (let j = 0; j < rs; j++) {
          const vi = i * rs + j;
          const c = pts[i];
          P.setXYZ(vi, c.x + N.getX(vi) * r, c.y + N.getY(vi) * r, c.z + N.getZ(vi) * r);
        }
      }
      g.computeVertexNormals();
      return g;
    };
    K.lathe = (prof, seg) => { const g = new T.LatheGeometry(prof.map(p => new T.Vector2(p[0], p[1])), seg || 24); g.computeVertexNormals(); return g; };

    /* ── 畫布貼圖(符號、牌面、地上的印記) ── */
    const TEX = {};
    K.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
    K.tex = (name, w, h, draw) => {
      if (TEX[name]) return TEX[name];
      const c = K.canvas(w, h), g = c.getContext('2d');
      draw(g, w, h || w);
      const t = new T.CanvasTexture(c);
      t.anisotropy = 4;
      return (TEX[name] = shared(t));
    };
    /* 字/符號貼圖:r 通道 = 亮(邊)、a = 形 */
    K.glyphTex = (ch, o) => {
      o = o || {};
      const key = 'g:' + ch + ':' + (o.font || '') + ':' + (o.ring ? 1 : 0);
      return K.tex(key, 256, 256, (g, W) => {
        g.clearRect(0, 0, W, W);
        g.textAlign = 'center'; g.textBaseline = 'middle';
        const f = o.font || `bold ${Math.round(W * (o.k || 0.62))}px "Noto Sans Runic","Segoe UI Symbol","Noto Sans CJK TC","Microsoft JhengHei",serif`;
        g.font = f;
        if (o.ring) { g.strokeStyle = 'rgba(0,255,0,0.9)'; g.lineWidth = W * 0.035; g.beginPath(); g.arc(W / 2, W / 2, W * 0.44, 0, TAU); g.stroke(); }
        g.shadowColor = 'rgba(255,255,255,1)'; g.shadowBlur = W * 0.05;
        g.fillStyle = 'rgba(255,255,255,1)'; g.fillText(ch, W / 2, W * 0.53);
        g.shadowBlur = 0; g.fillStyle = 'rgba(0,200,0,1)'; g.fillText(ch, W / 2, W * 0.53);
      });
    };
    /* 地上的扇形預告(真實半徑與張角):a 由中心淡到邊、邊緣亮 */
    K.sectorGeo = (r, wide, seg) => {
      const key = 'sec:' + r.toFixed(2) + ':' + wide.toFixed(2);
      return K.geo(key, () => { const g = new T.RingGeometry(0.05, r, seg || 36, 1, Math.PI / 2 - wide / 2, wide); g.rotateX(-Math.PI / 2); return g; });
    };
    K.soft = () => K.tex('soft', 128, 128, (g, W) => {
      const gr = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(160,160,160,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, W);
    });
    K.ringTex = () => K.tex('ring2', 256, 256, (g, W) => {
      const gr = g.createRadialGradient(W / 2, W / 2, W * 0.36, W / 2, W / 2, W / 2);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.75, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.88, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, W);
    });

    /* ── 物件與動畫 ── */
    K.mesh = (geo, mat, o) => {
      o = o || {};
      const m = new T.Mesh(geo, mat);
      if (o.x != null) m.position.set(o.x, o.y || 0, o.z);
      if (o.s != null) { if (Array.isArray(o.s)) m.scale.set(o.s[0], o.s[1], o.s[2]); else m.scale.setScalar(o.s); }
      if (o.rx != null) m.rotation.x = o.rx; if (o.ry != null) m.rotation.y = o.ry; if (o.rz != null) m.rotation.z = o.rz;
      if (o.ro != null) m.renderOrder = o.ro;
      return m;
    };
    K.group = () => new T.Group();
    /* 放進場景,life 秒,upd(k, dt, it, obj):每格更新。回傳 item(it.dead = true 提早收) */
    K.put = (obj, life, upd, o) => {
      const mats = [];
      obj.traverse(c => { if (c.material) [].concat(c.material).forEach(m => { if (m.uniforms) mats.push(m); }); });
      let t = 0;
      return V.add(obj, life, (k, dt, it) => {
        t += dt; mats.forEach(m => { if (m.uniforms.uT) m.uniforms.uT.value = t; });
        if (upd) D.draw(() => upd(k, dt, it, obj, t));
      }, o);
    };
    K.U = (obj, name, v) => obj.traverse(c => { if (c.material) [].concat(c.material).forEach(m => { if (m.uniforms && m.uniforms[name]) m.uniforms[name].value = v; }); });
    /* 進場 0→1 溶解出現、退場溶解消失:dis(obj, k, inEnd, outStart) */
    K.disInOut = (obj, k, a, b) => K.U(obj, 'uDis', k < a ? 1 - K.ease.out(k / a) * 0.98 : k > b ? K.ease.in((k - b) / (1 - b)) : 0);
    K.alpha = (obj, v) => K.U(obj, 'uA', v);
    /* 地上的平面(印記、預告、焦痕) */
    K.decal = (map, x, z, o) => {
      o = o || {};
      const m = K.mesh(K.geo('plane1', () => { const g = new T.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; }), K.flat(map, o), { x, y: o.y == null ? 0.06 : o.y, z, ro: o.ro == null ? 6 : o.ro });
      m.scale.set((o.w || o.r * 2 || 2), 1, (o.h || o.r * 2 || 2));
      m.rotation.y = o.rot || 0;
      return m;
    };
    /* 立著面向鏡頭的平面(字、牌、符) */
    K.board = (map, o) => {
      o = o || {};
      const m = K.mesh(K.geo('plane2', () => new T.PlaneGeometry(1, 1)), K.flat(map, o), { ro: o.ro == null ? 12 : o.ro });
      m.scale.set(o.w || 1, o.h || 1, 1);
      return m;
    };
    K.face = (m) => { const G = V.G; if (G && G.camera) m.quaternion.copy(G.camera.quaternion); };

    /* ── 粒子(共用 GPU 點精靈;一律經過 K.n 依畫質打折) ── */
    K.p = (o) => V.emit(o);
    K.spray = (x, y, z, o) => {
      const n = K.n(o.n || 8);
      for (let i = 0; i < n; i++) {
        const a = (o.a != null ? o.a + (Math.random() - 0.5) * (o.spread == null ? 1 : o.spread) : Math.random() * TAU);
        const sp = (o.speed || 4) * (0.4 + Math.random() * 0.6), up = o.up == null ? 0.5 : o.up;
        V.emit(Object.assign({}, o, { x: x + (Math.random() - 0.5) * (o.jit || 0), y, z: z + (Math.random() - 0.5) * (o.jit || 0),
          vx: Math.sin(a) * sp, vy: (Math.random() * 0.6 + up) * sp * 0.6, vz: Math.cos(a) * sp,
          life: (o.life || 0.5) * (0.6 + Math.random() * 0.6), size: (o.size || 0.3) * (0.6 + Math.random() * 0.7) }));
      }
    };
    /* 沿線撒(斬痕、裂縫、車轍) */
    K.line = (x1, z1, x2, z2, o) => {
      const n = K.n(o.n || 10);
      for (let i = 0; i < n; i++) {
        const k = Math.random(), x = x1 + (x2 - x1) * k, z = z1 + (z2 - z1) * k;
        V.emit(Object.assign({}, o, { x: x + (Math.random() - 0.5) * (o.jit || 0.2), y: o.y == null ? 0.2 : o.y, z: z + (Math.random() - 0.5) * (o.jit || 0.2),
          vx: (Math.random() - 0.5) * (o.sp || 1), vy: (o.vy == null ? 1.5 : o.vy) * (0.5 + Math.random()), vz: (Math.random() - 0.5) * (o.sp || 1),
          life: (o.life || 0.6) * (0.6 + Math.random() * 0.6), size: (o.size || 0.3) * (0.6 + Math.random() * 0.7), fadeIn: o.fadeIn }));
      }
    };
    K.flash = (x, y, z, c, s, life) => V.emit({ x, y, z, cell: 'glow', color: c, size: s, size1: s * 1.4, life: life || 0.18, alpha: 0.85 });
    K.light = (x, z, c, i, d) => V.light && V.light(x, z, c, i == null ? 1.6 : i, d == null ? 0.3 : d);
    K.shake = (s) => { const G = V.G; if (G) G.shake = Math.max(G.shake || 0, s); };
    K.stop = (d) => { if (V.hitstop) D.draw(() => V.hitstop(d || 0.05, 0.85)); };
    /* 敵人身上的高度(打在胸口) */
    K.eh = (e) => (e && !e.boss && e._fitY > 1.2) ? e._fitY : 0.55 + (e && e.r ? e.r * 0.6 : 0.3);   // 0.99:會飛的怪(04x)打在牠身上,不要打在下面的空氣
    /* 跟著某隻怪(鎖定):怪死了或不見了就回 null */
    K.trackE = (e) => () => (e && e.hp > 0 && V.G && V.G.enemies.indexOf(e) >= 0 ? { x: e.x, z: e.z } : null);
    /* 導演自己排的延遲:跑的時候也要開著閘門(不然會被自己的閘門擋掉) */
    K.later = (t, fn) => V.later(t, () => D.draw(fn));
    K.hero = () => { const G = V.G; return G ? { x: G.p.x, z: G.p.z, a: G.p.face } : { x: 0, z: 0, a: 0 }; };
    return K;
  }
});
