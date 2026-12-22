/* ============================================
   秘儀地城 · 造型級特效(v2.9.8 樣品 6 招)
   ────────────────────────────────────────────
   之前的特效每招顏色、符號不同,但出手方式多半是同幾種
   (發射、斬擊、繞身、地面圈),輪廓和節奏看起來還是很像。
   這一層加上「造型技能」常用的手法:
     · 專屬形體:每招有自己的實體(巨劍、火鳥、雙魚、星晶、藥瓶、太陽),
       用程式畫出輪廓再擠出厚度,表面有流動的光,出現、消失時邊緣會燒開
     · 分段節奏:蓄力 → 出手 → 命中 → 收尾
     · 命中停頓、鏡頭震動、整個畫面一閃或暗下來
     · 殘影、地上發亮後慢慢冷掉的裂痕
   只改畫面,不碰傷害與判定。省電模式數量減半。
============================================ */

(() => {
  if (typeof ArcVfx === 'undefined') return;
  const V = ArcVfx;
  const SK = ArcVfxSkill;
  const SG = ArcVfxSig;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const ease = V.ease;
  const lerp = (a, b, k) => a + (b - a) * k;

  /* ═════════ 形體的材質:能量體(流光 + 邊緣亮 + 燒開的溶解邊) ═════════ */
  const NOISE = `
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p){ return vn(p) * 0.6 + vn(p * 2.1 + 3.7) * 0.3 + vn(p * 4.3 + 1.3) * 0.1; }`;
  const energyMat = (o) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uC: { value: new THREE.Color(o.color == null ? 0xffffff : o.color) },
        uH: { value: new THREE.Color(o.hot == null ? 0xffffff : o.hot) },
        uE: { value: new THREE.Color(o.edge == null ? (o.hot == null ? 0xffffff : o.hot) : o.edge) },
        uF: { value: 1 }, uT: { value: 0 }, uDis: { value: 0 },
        uY0: { value: o.y0 == null ? -0.2 : o.y0 }, uY1: { value: o.y1 == null ? 1 : o.y1 },
        uGrad: { value: o.grad == null ? 0.5 : o.grad }, uFlow: { value: o.flow == null ? 1.6 : o.flow },
        uNs: { value: o.ns == null ? 4 : o.ns }, uBody: { value: o.body == null ? 0.5 : o.body },
        uRim: { value: o.rim == null ? 0.9 : o.rim }, uOv: { value: o.ov == null ? 0.7 : o.ov }
      },
      vertexShader: `varying vec3 vN; varying vec3 vW; varying vec3 vP;
        void main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vW = wp.xyz; vP = position;
          gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: NOISE + `
        uniform vec3 uC; uniform vec3 uH; uniform vec3 uE; uniform float uF; uniform float uT; uniform float uDis;
        uniform float uY0; uniform float uY1; uniform float uGrad; uniform float uFlow; uniform float uNs; uniform float uBody; uniform float uRim; uniform float uOv;
        varying vec3 vN; varying vec3 vW; varying vec3 vP;
        void main(){
          vec3 n = normalize(vN);
          float fr = pow(1.0 - abs(dot(n, normalize(cameraPosition - vW))), 2.0);
          float flow = fbm(vec2(vP.x * uNs + vP.z * 2.0, vP.y * uNs - uT * uFlow));
          float dn = fbm(vP.xy * 5.3 + vP.z * 3.1 + 7.0);
          if (dn < uDis) discard;
          float edge = smoothstep(uDis + 0.09, uDis, dn) * step(0.002, uDis);
          float gy = clamp((vP.y - uY0) / max(0.001, uY1 - uY0), 0.0, 1.0);
          float lit = max(dot(n, normalize(vec3(-0.4, 1.0, 0.5))), 0.0);
          vec3 col = mix(uC, uH, clamp(fr * uRim + gy * uGrad * 0.6 + smoothstep(0.62, 0.9, flow) * 0.5, 0.0, 1.0));
          col *= 0.6 + 0.35 * lit + 0.45 * flow;
          col += uE * edge * 2.2;
          float a = clamp((uBody + fr * 0.6 + edge + smoothstep(0.6, 0.95, flow) * 0.25) * uF, 0.0, 1.0);
          gl_FragColor = vec4(col * a, a * uOv);
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide
    });
    mat.blending = THREE.CustomBlending;
    mat.blendEquation = THREE.AddEquation;
    mat.blendSrc = THREE.OneFactor;
    mat.blendDst = THREE.OneMinusSrcAlphaFactor;
    return mat;
  };

  /* ═════════ 輪廓:程式畫出來再擠出厚度(同一種只做一次) ═════════ */
  const S2 = () => new THREE.Shape();
  const SHAPES = {
    /* 巨劍:劍尖朝 +Y,護手在原點附近 */
    blade() {
      const s = S2();
      s.moveTo(0, -0.34);
      s.lineTo(0.06, -0.27); s.lineTo(0.035, -0.22); s.lineTo(0.035, 0.05);
      s.lineTo(0.2, 0.06); s.quadraticCurveTo(0.34, 0.08, 0.36, 0.17); s.quadraticCurveTo(0.26, 0.12, 0.13, 0.13);
      s.lineTo(0.12, 0.2); s.lineTo(0.105, 0.82); s.lineTo(0, 1.0);
      s.lineTo(-0.105, 0.82); s.lineTo(-0.12, 0.2);
      s.lineTo(-0.13, 0.13); s.quadraticCurveTo(-0.26, 0.12, -0.36, 0.17); s.quadraticCurveTo(-0.34, 0.08, -0.2, 0.06);
      s.lineTo(-0.035, 0.05); s.lineTo(-0.035, -0.22); s.lineTo(-0.06, -0.27); s.lineTo(0, -0.34);
      return { s, depth: 0.05, bevel: 0.03 };
    },
    /* 劍身中央的血槽(疊在巨劍上的一道亮線) */
    fuller() {
      const s = S2();
      s.moveTo(0, 0.18); s.lineTo(0.025, 0.24); s.lineTo(0.02, 0.76); s.lineTo(0, 0.84); s.lineTo(-0.02, 0.76); s.lineTo(-0.025, 0.24); s.lineTo(0, 0.18);
      return { s, depth: 0.02, bevel: 0.01 };
    },
    /* 翅膀:從根部 (0,0) 往 +X 展開,後緣一片一片的羽毛 */
    wing() {
      const s = S2();
      s.moveTo(0, 0.08);
      s.bezierCurveTo(0.3, 0.32, 0.7, 0.42, 1.0, 0.3);
      const fs = [[0.9, 0.12, 0.98, -0.02], [0.78, 0.02, 0.84, -0.14], [0.62, -0.06, 0.68, -0.22], [0.46, -0.12, 0.5, -0.26], [0.3, -0.14, 0.32, -0.26], [0.14, -0.12, 0.14, -0.22]];
      fs.forEach(([cx, cy, x, y], i) => { s.quadraticCurveTo(cx + 0.06, cy, x, y); s.quadraticCurveTo(x - 0.04, y + 0.05, i === fs.length - 1 ? 0.02 : fs[i + 1][0] + 0.02, (i === fs.length - 1 ? -0.08 : fs[i + 1][1])); });
      s.lineTo(0, -0.06);
      s.lineTo(0, 0.08);
      return { s, depth: 0.03, bevel: 0.02 };
    },
    /* 火鳥身體:頭朝 +Y,尖嘴,尾巴收細 */
    bird() {
      const s = S2();
      s.moveTo(0, 0.62);
      s.lineTo(0.05, 0.48); s.quadraticCurveTo(0.14, 0.44, 0.13, 0.34);
      s.quadraticCurveTo(0.2, 0.14, 0.15, -0.08); s.quadraticCurveTo(0.1, -0.3, 0.03, -0.44); s.lineTo(0, -0.5);
      s.lineTo(-0.03, -0.44); s.quadraticCurveTo(-0.1, -0.3, -0.15, -0.08); s.quadraticCurveTo(-0.2, 0.14, -0.13, 0.34);
      s.quadraticCurveTo(-0.14, 0.44, -0.05, 0.48); s.lineTo(0, 0.62);
      return { s, depth: 0.1, bevel: 0.05 };
    },
    /* 鳥冠(頭頂三根火羽) */
    crest() {
      const s = S2();
      s.moveTo(0, 0); s.quadraticCurveTo(0.08, 0.2, 0.02, 0.42); s.quadraticCurveTo(0.0, 0.25, -0.04, 0.12);
      s.quadraticCurveTo(-0.1, 0.24, -0.16, 0.32); s.quadraticCurveTo(-0.08, 0.12, -0.06, 0.0); s.lineTo(0, 0);
      return { s, depth: 0.02, bevel: 0.015 };
    },
    /* 魚:頭朝 +Y,身體圓,不含尾巴 */
    fish() {
      const s = S2();
      s.moveTo(0, 0.5);
      s.bezierCurveTo(0.17, 0.47, 0.24, 0.2, 0.2, 0.0);
      s.bezierCurveTo(0.16, -0.2, 0.08, -0.34, 0.04, -0.4);
      s.lineTo(-0.04, -0.4);
      s.bezierCurveTo(-0.08, -0.34, -0.16, -0.2, -0.2, 0.0);
      s.bezierCurveTo(-0.24, 0.2, -0.17, 0.47, 0, 0.5);
      return { s, depth: 0.12, bevel: 0.06 };
    },
    /* 魚尾:根部在 (0,0),往 -Y 展開成分岔的大尾鰭 */
    fishTail() {
      const s = S2();
      s.moveTo(0, 0.04);
      s.bezierCurveTo(0.12, -0.08, 0.3, -0.22, 0.34, -0.42);
      s.quadraticCurveTo(0.16, -0.3, 0.0, -0.2);
      s.quadraticCurveTo(-0.16, -0.3, -0.34, -0.42);
      s.bezierCurveTo(-0.3, -0.22, -0.12, -0.08, 0, 0.04);
      return { s, depth: 0.02, bevel: 0.015 };
    },
    /* 胸鰭 */
    fin() {
      const s = S2();
      s.moveTo(0, 0); s.quadraticCurveTo(0.2, 0.02, 0.3, -0.16); s.quadraticCurveTo(0.12, -0.1, 0, -0.08); s.lineTo(0, 0);
      return { s, depth: 0.01, bevel: 0.01 };
    },
    /* 五角星晶 */
    star() {
      const s = S2();
      for (let i = 0; i <= 10; i++) {
        const a = i / 10 * TAU, r = i % 2 ? 0.42 : 1;
        const x = Math.sin(a) * r, y = Math.cos(a) * r;
        if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
      }
      return { s, depth: 0.12, bevel: 0.14, bs: 0.06 };
    },
    /* 火舌(太陽的日珥):底部寬、往 +Y 扭成尖 */
    flame() {
      const s = S2();
      s.moveTo(-0.16, 0);
      s.bezierCurveTo(-0.2, 0.3, 0.04, 0.5, -0.04, 0.72);
      s.bezierCurveTo(0.02, 0.86, 0.1, 0.92, 0.06, 1.0);
      s.bezierCurveTo(0.22, 0.78, 0.1, 0.56, 0.16, 0.34);
      s.bezierCurveTo(0.2, 0.18, 0.18, 0.06, 0.16, 0);
      s.lineTo(-0.16, 0);
      return { s, depth: 0.02, bevel: 0.02 };
    }
  };
  const GEO = {};
  const geoOf = (name) => {
    if (GEO[name]) return GEO[name];
    let g;
    if (name === 'sphere') g = new THREE.SphereGeometry(1, 32, 20);
    else if (name === 'flask') {
      /* 圓底燒瓶:旋轉體 */
      const pts = [[0, -0.5], [0.22, -0.47], [0.4, -0.36], [0.5, -0.16], [0.49, 0.04], [0.4, 0.22], [0.24, 0.34], [0.13, 0.4], [0.12, 0.72], [0.16, 0.76], [0.16, 0.8], [0.1, 0.8]]
        .map(([x, y]) => new THREE.Vector2(x, y));
      g = new THREE.LatheGeometry(pts, 28);
    } else if (name === 'liquid') {
      const pts = [[0, -0.44], [0.2, -0.42], [0.36, -0.32], [0.44, -0.14], [0.43, 0.0], [0, 0.0]].map(([x, y]) => new THREE.Vector2(x, y));
      g = new THREE.LatheGeometry(pts, 24);
    } else {
      const D = SHAPES[name]();
      g = new THREE.ExtrudeGeometry(D.s, { depth: D.depth, bevelEnabled: true, bevelThickness: D.bevel, bevelSize: D.bs == null ? D.bevel * 0.6 : D.bs, bevelSegments: 2, curveSegments: 10 });
      g.translate(0, 0, -D.depth / 2);
      g.computeVertexNormals();
    }
    g.userData.shared = true;
    GEO[name] = g;
    return g;
  };

  /* 一個形體。o:
     shape  color hot edge  x y z  rx ry rz  s(或 sx sy sz)  life
     fin(出現:溶解從 1 收到 0 的秒數)  fout(消失:最後幾秒燒開)
     parent(掛在別的東西上)  anim(k, el, m, mat, it)  其餘傳給材質 */
  V.form = function (o) {
    const mat = energyMat(o);
    const m = new THREE.Mesh(geoOf(o.shape), mat);
    m.position.set(o.x || 0, o.y || 0, o.z || 0);
    m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ');
    if (o.s != null) m.scale.setScalar(o.s); else m.scale.set(o.sx || 1, o.sy || 1, o.sz || 1);
    m.renderOrder = o.ro || 23;
    const life = o.life || 0.6, fin = o.fin == null ? 0.08 : o.fin, fout = o.fout == null ? Math.min(0.25, life * 0.4) : o.fout;
    const it = this.add(m, life, (k, dt, it) => {
      const el = it.max - it.life;
      mat.uniforms.uT.value += dt;
      let dis = 0;
      if (fin > 0 && el < fin) dis = 1 - el / fin;
      if (fout > 0 && it.life < fout) dis = Math.max(dis, 1 - it.life / fout);
      mat.uniforms.uDis.value = Math.min(0.98, dis * dis * 0.2 + dis * 0.8);
      mat.uniforms.uF.value = o.op == null ? 1 : o.op;
      if (o.anim) o.anim(k, el, m, mat, it);
    }, { mat, parent: o.parent, end: o.end });
    mat.uniforms.uDis.value = fin > 0 ? 0.98 : 0;
    return { m, mat, it };
  };
  /* 放在地上「平躺」的容器:子物件用輪廓座標(X 右、Y 前、Z 上),整組朝 ang 方向 */
  const flat = (x, y, z, ang, parent) => {
    const outer = new THREE.Group(), inner = new THREE.Group();
    outer.position.set(x, y, z);
    outer.rotation.y = ang + Math.PI;
    inner.rotation.x = -Math.PI / 2;
    outer.add(inner);
    (parent || V.scene).add(outer);
    return { outer, inner };
  };
  const holder = (g, life, fn, end) => V.add(g, life, fn, { end, parent: g.parent || V.scene });

  /* 整個畫面的一閃 / 暗下來(貼在鏡頭前) */
  let _vig = null;
  const vigTex = () => {
    if (_vig) return _vig;
    const S = 256, c = V.canvas(S), g = c.getContext('2d');
    const gr = g.createRadialGradient(S / 2, S / 2, S * 0.12, S / 2, S / 2, S * 0.72);
    gr.addColorStop(0, 'rgba(255,255,255,0.25)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    _vig = new THREE.CanvasTexture(c);
    return _vig;
  };
  V.screen = function (color, op, life, o) {
    o = o || {};
    const G = this.G;
    if (!G || !G.camera) return;
    const mat = hudMat(color, o.vignette ? vigTex() : null, o.add);
    const fin = o.fin == null ? 0.04 : o.fin;
    /* 剛好蓋滿畫面,暗角才會落在畫面邊緣;暗下來的那種畫在特效底下(場景變暗,招式本身照樣亮) */
    return hud(mat, life, (k, el, it) => {
      const a = el < fin ? el / fin : Math.pow(it.life / Math.max(0.001, it.max - fin), o.pow || 1.4);
      mat.opacity = op * Math.min(1, a);
      return { w: 1.02, h: 1.02 };
    }, o.under ? 4 : 99);
  };
  /* 地上發亮的裂痕,亮一下再慢慢冷成焦黑 */
  const hotCracks = (x, z, r, hot, o) => {
    o = o || {};
    const rot = Math.random() * TAU;
    V.mark(x, z, { map: o.map || 'cracks', r, color: hot, alpha: 0.95, life: o.hot || 0.7, rot, grow: 0.08 });
    V.mark(x, z, { map: o.map || 'cracks', r, color: o.cool || 0x1a1008, alpha: 0.6, normal: true, life: o.life || 2.2, rot, grow: 0.08 });
  };

  /* ═════════ 華麗層(v2.9.9):高價造型常用的演出手法 ═════════
     鏡頭推近、上下黑邊、速度線、大招名牌、橫向鏡頭光、跟著走的多層光暈、天上落下的火星 */
  /* 貼在鏡頭前的一張平面(掛在鏡頭底下,鏡頭晃、推近都跟著走)。
     fn 回傳 {x, y, w, h, rot},單位是畫面寬高的比例(中心 0,0) */
  const hud = (mat, life, fn, ro, end) => {
    const G = V.G;
    if (!G || !G.camera) return null;
    const cam = G.camera;
    if (!cam.parent && V.scene) V.scene.add(cam);
    const m = new THREE.Mesh(V.plane(), mat);
    m.renderOrder = ro || 98;
    m.frustumCulled = false;
    const place = (k, el, it) => {
      const hh = 2 * Math.tan(cam.fov * Math.PI / 360), hw = hh * cam.aspect;
      const r = fn(k, el, it, cam) || {};
      m.position.set((r.x || 0) * hw, (r.y || 0) * hh, -1);
      m.rotation.set(0, 0, r.rot || 0);
      m.scale.set((r.w == null ? 1 : r.w) * hw * 1.02, (r.h == null ? 1 : r.h) * hh * 1.02, 1);
    };
    const it = V.add(m, life, (k, dt, it) => place(k, it.max - it.life, it), { mat, end, parent: cam });
    place(0, 0, it);
    return it;
  };
  const hudMat = (color, map, add) => new THREE.MeshBasicMaterial({ color, map: map || null, transparent: true, depthTest: false, depthWrite: false,
    blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0 });
  /* 鏡頭推近再拉回(f < 1 是推近) */
  V.push = function (f, tin, hold, tout) {
    const G = this.G;
    if (!G) return;
    const o = new THREE.Object3D();
    this.add(o, tin + hold + tout, (k, dt, it) => {
      const el = it.max - it.life;
      const a = el < tin ? ease.out(el / tin) : el < tin + hold ? 1 : 1 - ease.out((el - tin - hold) / tout);
      G._camPush = lerp(1, f, a);
    }, { end: () => { G._camPush = 1; } });
  };
  /* 電影黑邊:上下各滑進一條 */
  V.letterbox = function (life, h) {
    const H = h || 0.1;
    [1, -1].forEach(s => {
      const mat = hudMat(0x000000);
      hud(mat, life, (k, el, it) => {
        const a = el < 0.12 ? ease.out(el / 0.12) : it.life < 0.2 ? it.life / 0.2 : 1;
        mat.opacity = 0.9;
        return { y: s * (0.5 - H * a / 2), h: H * a + 0.002 };
      }, 97);
    });
  };
  /* 速度線:從畫面邊緣往中心集中的一條條光(漫畫的集中線) */
  let _sl = null;
  const slTex = () => {
    if (_sl) return _sl;
    const S = 512, c = V.canvas(S), g = c.getContext('2d');
    g.translate(S / 2, S / 2);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 110; i++) {
      const a = Math.random() * TAU, r0 = S * rand(0.2, 0.36), r1 = S * 0.74, w = rand(0.8, 3.2);
      g.save(); g.rotate(a);
      const gr = g.createLinearGradient(r0, 0, r1, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, `rgba(255,255,255,${rand(0.25, 0.85).toFixed(2)})`); gr.addColorStop(1, 'rgba(255,255,255,0.15)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(r0, 0); g.lineTo(r1, -w); g.lineTo(r1, w); g.fill(); g.restore();
    }
    _sl = new THREE.CanvasTexture(c);
    return _sl;
  };
  V.speedLines = function (color, op, life, o) {
    o = o || {};
    const mat = hudMat(color, slTex(), true), rot = Math.random() * TAU;
    hud(mat, life, (k, el, it, cam) => {
      mat.opacity = op * Math.min(1, el / 0.04) * (1 - k) * (1 - k);
      const s = o.out ? lerp(0.95, 1.5, ease.out(k)) : lerp(1.7, 1.05, ease.out(k));
      return { w: s * 1.25, h: s * 1.25 * cam.aspect, rot: rot + el * (o.spin || 0.4) };
    }, 96);
  };
  /* 大招名牌:一條暗色緞帶從左邊滑進來,上面是招式名 */
  V.banner = function (text, color, life, o) {
    o = o || {};
    const W = 1024, H = 200, c = this.canvas(W, H), g = c.getContext('2d');
    const hex = '#' + new THREE.Color(color).getHexString();
    const gr = g.createLinearGradient(0, 0, W, 0);
    gr.addColorStop(0, 'rgba(8,4,2,0)'); gr.addColorStop(0.18, 'rgba(8,4,2,0.78)'); gr.addColorStop(0.82, 'rgba(8,4,2,0.78)'); gr.addColorStop(1, 'rgba(8,4,2,0)');
    g.fillStyle = gr; g.fillRect(0, H * 0.16, W, H * 0.68);
    const ln = g.createLinearGradient(0, 0, W, 0);
    ln.addColorStop(0, 'rgba(255,255,255,0)'); ln.addColorStop(0.3, hex); ln.addColorStop(0.7, hex); ln.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = ln; g.fillRect(0, H * 0.16, W, 5); g.fillRect(0, H * 0.84 - 5, W, 5);
    g.font = `bold ${Math.round(H * 0.44)}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = hex; g.shadowBlur = 28; g.fillStyle = '#ffffff';
    g.fillText(text, W / 2, H / 2 + 3); g.fillText(text, W / 2, H / 2 + 3);
    g.shadowBlur = 0;
    if (o.sub) { g.font = `bold ${Math.round(H * 0.16)}px serif`; g.fillStyle = hex; g.fillText(o.sub, W / 2, H * 0.84 + 16); }
    const tex = new THREE.CanvasTexture(c), mat = hudMat(0xffffff, tex);
    hud(mat, life, (k, el, it, cam) => {
      const tin = 0.16, u = Math.min(1, el / tin);
      mat.opacity = Math.min(u * 1.5, it.life < 0.22 ? it.life / 0.22 : 1);
      const x = el < tin ? lerp(-0.4, 0, ease.out(u)) : (el - tin) * 0.03;
      const w = 0.6;
      return { x, y: o.y == null ? -0.33 : o.y, w, h: w * cam.aspect * H / W };
    }, 99, () => tex.dispose());
  };
  /* 橫向鏡頭光:一條細長的光掃過命中點(高價造型命中時最常見的那一道) */
  V.streak = function (x, y, z, color, size, life) {
    const mat = new THREE.SpriteMaterial({ map: this.tex('glow'), color, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    const s = new THREE.Sprite(mat);
    s.position.set(x, y, z);
    s.renderOrder = 27;
    return this.add(s, life || 0.3, (k) => {
      const e = ease.out(Math.min(1, k * 3));
      s.scale.set(size * (1.5 + 6.5 * e), size * 0.16 * (1 - k * 0.5), 1);
      mat.opacity = (1 - k) * (1 - k) * 0.9;
    });
  };
  /* 跟著東西走的多層光暈:外層大而淡、內層小而亮,會呼吸 */
  V.halo = function (o) {
    const layers = o.layers || [[1, 0.5], [0.4, 0.9]];
    layers.forEach(([sz, op], i) => {
      const mat = new THREE.SpriteMaterial({ map: this.tex('glow'), color: i === layers.length - 1 && o.hot != null ? o.hot : o.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
      const s = new THREE.Sprite(mat);
      s.renderOrder = 22 + i;
      let t = Math.random() * 6;
      this.add(s, o.life || 6, (k, dt, it) => {
        const p = o.track();
        if (!p) { it.dead = true; return; }
        t += dt;
        const el = it.max - it.life;
        s.position.set(p.x, p.y, p.z);
        s.scale.setScalar(o.size * sz * (1 + Math.sin(t * (o.pulse || 9) + i) * 0.08));
        mat.opacity = op * (o.op == null ? 1 : o.op) * Math.min(1, el / 0.08) * (o.fade ? Math.min(1, it.life / o.fade) : 1);
      });
    });
  };
  /* 從天上落下的火星 / 星屑(只是一陣,不會一直下) */
  V.rain = function (x, z, o) {
    const n = V.N(o.n || 30), R = o.r || 4;
    for (let i = 0; i < n; i++) {
      V.later(rand(0, o.dur || 0.6), () => {
        const a = rand(0, TAU), d = Math.sqrt(Math.random()) * R;
        V.emit({ x: x + Math.sin(a) * d, y: rand(3, 5), z: z + Math.cos(a) * d, vx: o.vx || 0, vy: -rand(4, 7), vz: 0, cell: o.cell || 'spark', stretch: true, color: o.color, color1: o.color1 == null ? o.color : o.color1, size: o.size || 0.35, size1: 0.05, life: rand(0.5, 0.8) });
      });
    }
  };
  /* 一圈往外擴散、會變細的光環(兩道,有前後) */
  const shockRings = (x, z, r, color, hot, o) => {
    o = o || {};
    V.decal(x, z, { tex: 'ring', r: r, r0: 0.3, color: hot, life: o.life || 0.3, alpha: 0.9, y: o.y });
    V.later(0.06, () => V.decal(x, z, { tex: 'ring', r: r * 1.5, r0: 0.4, color, life: (o.life || 0.3) * 1.4, alpha: 0.6, y: o.y }));
  };
  /* 給其他檔案(04m-vfx-casts.js)共用 */
  V.shockRings = shockRings;
  V.hotCracks = hotCracks;

  /* ═════════ 盧恩 · 戰神 ᛏ:背後浮出一把符文巨劍,掃過整個扇形,劍光後留下殘影 ═════════ */
  const GOLD = 0xffc23a;
  SK.slash = function (G, c) {
    V.gather(G.p.x, 1.1, G.p.z, { color: 0xffc060, n: V.N(14), r: 1.6, dur: 0.08 });
    V.glyph(G.p.x, 2.8, G.p.z - 0.4, 'ᛏ', GOLD, { size: 1.1, life: 0.35, rise: 0.4 });
    V.speedLines(0xffb040, 0.3, 0.24);
    V.halo({ track: () => ({ x: G.p.x, y: 1.1, z: G.p.z }), color: 0xff9a20, hot: 0xffe0a0, size: 3, life: 0.3, fade: 0.2 });
  };
  /* 一把實體大劍掃過扇形(戰神、干將共用):劍身、殘影、劍光,停下那一下劈開地面
     c: L(劍長) y col hot edge arc(劍光顏色) flip(反方向掃) sweep(秒) glyph impact(fn(cx, cz)) */
  const bladeSweep = (o, c) => {
    const r = o.r || 2.8, wide = o.wide || 1.7, x = o.x, z = o.z, f = c.flip ? -1 : 1;
    const a0 = o.ang - f * (wide / 2 + 0.35), a1 = o.ang + f * (wide / 2 + 0.12), sweep = c.sweep || 0.13;
    const L = c.L || r * 1.1, Y = c.y || 1.2;
    const piv = new THREE.Group();
    piv.position.set(x, 0, z);
    V.scene.add(piv);
    const arm = flat(0, Y, 0, 0, piv);
    if (c.flip) arm.inner.scale.x = -1;
    const look = { color: c.col, hot: c.hot, edge: c.edge || 0xffffff, body: 0.55, rim: 1, flow: 4, ns: 2.5 };
    const bl = V.form(Object.assign({ shape: 'blade', parent: arm.inner, y: 0.45, s: L, life: 0.34, fin: 0.06, fout: 0.16 }, look));
    V.form({ shape: 'fuller', parent: arm.inner, y: 0.45, z: 0.06, s: L, color: 0xfff6e8, hot: 0xffffff, life: 0.34, fin: 0.06, fout: 0.16, body: 0.9, ov: 0.3, ro: 24 });
    let lastG = -1;
    /* 劍尖一團多層光暈跟著掃,沿路甩出火星 */
    const tip = { x, y: Y, z }, tipD = 0.45 + L * 0.86;
    V.halo({ track: () => (piv.parent ? tip : null), color: c.arc, hot: c.hot, size: 2.2, layers: [[1, 0.45], [0.45, 0.8], [0.18, 1]], life: 0.34, fade: 0.16 });
    holder(piv, 0.34, (k, dt, it) => {
      const el = it.max - it.life, u = Math.min(1, el / sweep), e = ease.out(u);
      const ang = lerp(a0, a1, e);
      piv.rotation.y = ang;
      tip.x = x + Math.sin(ang) * tipD; tip.z = z + Math.cos(ang) * tipD;
      if (u < 1) for (let i = 0; i < 3; i++) {
        const d = rand(0.4, 1) * tipD;
        V.emit({ x: x + Math.sin(ang) * d, y: Y + rand(-0.15, 0.15), z: z + Math.cos(ang) * d, vx: Math.sin(ang) * rand(1, 4), vy: rand(0.5, 2.5), vz: Math.cos(ang) * rand(1, 4), cell: 'spark', stretch: true, color: 0xffffff, color1: c.arc, size: rand(0.25, 0.45), size1: 0.04, life: rand(0.2, 0.35), drag: 3 });
      }
      arm.inner.rotation.y = (1 - e) * 0.5 * f;
      const gi = Math.floor(u * 5);
      if (u < 1 && gi !== lastG && V.lk() > 0.6) {
        lastG = gi;
        const ghost = flat(x, Y, z, ang);
        V.form(Object.assign({ shape: 'blade', parent: ghost.inner, y: 0.45, s: L, life: 0.16, fin: 0, fout: 0.16, op: 0.55 }, look, { body: 0.25, rim: 0.6 }));
        holder(ghost.outer, 0.16, () => {});
      }
    });
    bl.it.end = () => { if (piv.parent) piv.parent.remove(piv); };
    V.slashBase({ x, z, ang: o.ang, r: r * 1.02, wide: wide + 0.3, color: c.arc, hot: c.hot, thick: 0.45, dur: sweep, life: 0.4, y: 0.9, tilt: 0.12, sparks: false, flip: c.flip });
    V.slashBase({ x, z, ang: o.ang, r: r * 0.86, wide: wide + 0.2, color: c.hot, hot: 0xfff8f0, thick: 0.1, dur: sweep * 0.9, life: 0.3, y: 1.0, sparks: false, flip: c.flip });
    /* 劍氣:同一刀再推出去一道更遠、更細的光弧 */
    V.later(sweep * 0.7, () => V.slashBase({ x, z, ang: o.ang, r: r * 1.35, wide: wide + 0.1, color: c.arc, hot: c.hot, thick: 0.18, dur: sweep * 0.8, life: 0.3, y: 0.7, sparks: false, flip: c.flip }));
    V.later(sweep, () => c.impact(x + Math.sin(o.ang) * r * 0.62, z + Math.cos(o.ang) * r * 0.62, o.ang));
  };
  SG.slash = Object.assign({}, SG.slash, {
    slash: (o) => bladeSweep(o, { col: 0xd89a30, hot: 0xfff2c0, arc: 0xff9020, impact: (cx, cz, ang) => {
      hotCracks(cx, cz, 1.9, 0xffb040, { cool: 0x2a1c0c });
      V.debris(cx, 0.3, cz, { n: 9, ang, spread: 1.6, color: 0x8a7a60, speed: 6, up: 5, size: 0.2 });
      V.rays(cx, 1, cz, { color: 0xffb050, size: 3.6, life: 0.28, op: 0.6 });
      V.nova(cx, 0.6, cz, { r: 1.6, color: 0xffa030, hot: 0xffe0a0, life: 0.25, op: 0.3, flatY: 0.35 });
      V.light(cx, cz, 0xffc060, 1.6, 0.25);
      V.mark(cx, cz, { map: 'rays', r: 2.2, color: 0xffd080, alpha: 0.6, life: 0.5, grow: 0.1 });
      V.glyph(cx, 0.4, cz, 'ᛏ', 0xffe8a0, { size: 2.2, life: 0.9, rise: 0.1 });
      V.burst(cx, 0.4, cz, { n: V.N(14), cell: 'twinkle', color: 0xffffff, color1: GOLD, speed: 2, up: 3, size: 0.35, life: 1, grav: -2, drag: 2 });
      V.screen(0x402810, 0.12, 0.14, { add: true, vignette: true });
      V.streak(cx, 0.9, cz, 0xffb040, 1.6, 0.32);
      shockRings(cx, cz, 1.6, 0xff9020, 0xffe0a0);
      V.burst(cx, 0.5, cz, { n: V.N(18), cell: 'spark', stretch: true, color: 0xffffff, color1: 0xffa030, speed: 11, up: 3, size: 0.45, life: 0.32, drag: 2.5 });
      V.later(0.1, () => V.nova(cx, 0.4, cz, { r: 2.6, color: 0xff8a20, hot: 0xffd080, life: 0.3, op: 0.18, flatY: 0.25 }));
      V.kick(0.24);
    } }),
    hit: (e) => {
      V.burst(e.x, 0.9, e.z, { n: V.N(6), cell: 'spark', stretch: true, color: 0xffe0a0, color1: 0xff9020, speed: 8, up: 2, size: 0.5, life: 0.22, drag: 3 });
      V.flash(e.x, 0.9, e.z, 0xff9a30, 0.9, 0.12, 'flare');
      V.hitstop(0.07, 0.9);
    }
  });

  /* ═════════ 干支 · 丙火 金烏:三足金烏展翅追過去,撞上時雙翼張開成一輪烈日 ═════════ */
  const SUN = 0xffb040, EMBER = 0xff6020;
  const firebird = (b) => {
    const R = flat(b.x, 1.0, b.z, Math.atan2(b.vx || 0, b.vz || -1));
    const S = 1.6;
    const live = 6;
    V.form({ shape: 'bird', parent: R.inner, s: S, color: 0xff8a20, hot: 0xfff0b0, edge: 0xffffff, life: live, fin: 0.1, fout: 0, body: 0.6, rim: 1.1, flow: 5, ns: 3, y0: -0.5, y1: 0.6 });
    V.form({ shape: 'crest', parent: R.inner, y: 0.46 * S, z: 0.05, rx: 0.3, s: S * 0.9, color: 0xffd060, hot: 0xffffff, life: live, fin: 0.1, fout: 0, body: 0.7 });
    const wings = [1, -1].map(side => {
      const p = new THREE.Group();
      p.position.set(side * 0.1 * S, 0.12 * S, 0);
      p.scale.x = side;
      R.inner.add(p);
      V.form({ shape: 'wing', parent: p, s: S * 1.05, color: 0xff7018, hot: 0xffe8a0, edge: 0xffffff, life: live, fin: 0.12, fout: 0, body: 0.45, rim: 1.2, flow: 6, ns: 3, y0: -0.3, y1: 0.4 });
      return p;
    });
    /* 三根長尾羽:拖在後面像緞帶一樣擺 */
    const tails = [-0.35, 0, 0.35].map((off, i) => {
      const P = { x: b.x, y: 1, z: b.z };
      V.ribbon({ track: () => (b.dead ? null : P), color: i === 1 ? 0xff9a30 : EMBER, hot: 0xfff0b0, w: i === 1 ? 0.55 : 0.38, n: 18, life: 0.3 });
      return { P, off, ph: i * 1.7 };
    });
    const t0 = V.G.time;
    let t = 0;
    V.halo({ track: () => (b.dead ? null : { x: b.x, y: 1.05, z: b.z }), color: 0xff7a18, hot: 0xffe8a0, size: 3.6, layers: [[1, 0.4], [0.5, 0.6], [0.2, 0.9]], life: live, pulse: 14 });
    holder(R.outer, live, (k, dt, it) => {
      t += dt;
      if (b.dead) { it.dead = true; return; }
      const ang = Math.atan2(b.vx, b.vz);
      /* 翅尖甩出的小火星 */
      if (Math.random() < 0.8) { const sd = Math.random() < 0.5 ? 1 : -1; V.emit({ x: b.x + Math.cos(ang) * sd * 1.4, y: 1.05, z: b.z - Math.sin(ang) * sd * 1.4, vx: -b.vx * 0.2 + rand(-1, 1), vy: rand(0, 1.5), vz: -b.vz * 0.2 + rand(-1, 1), cell: 'spark', stretch: true, color: 0xfff0c0, color1: EMBER, size: 0.3, size1: 0.03, life: 0.3, drag: 2 }); }
      R.outer.position.set(b.x, 1.0 + Math.sin(t * 9) * 0.06, b.z);
      R.outer.rotation.y = ang + Math.PI;
      /* 拍翅:往上收、往下壓,壓下去時快 */
      const ph = (t * 7) % 1, f = ph < 0.4 ? lerp(0.9, -0.5, ease.out(ph / 0.4)) : lerp(-0.5, 0.9, (ph - 0.4) / 0.6);
      wings.forEach(w => { w.rotation.y = -f; });
      /* 身體隨轉彎傾斜 */
      R.inner.rotation.y = Math.sin(t * 4) * 0.12;
      const sx = Math.cos(ang), sz = -Math.sin(ang);
      tails.forEach(tl => {
        const wob = Math.sin(t * 10 + tl.ph) * 0.18;
        tl.P.x = b.x - Math.sin(ang) * 0.5 + sx * (tl.off + wob);
        tl.P.z = b.z - Math.cos(ang) * 0.5 + sz * (tl.off + wob);
        tl.P.y = 1.0 + (tl.off === 0 ? 0.05 : -0.05);
      });
      if (Math.random() < 0.7) V.emit({ x: b.x - Math.sin(ang) * 0.4 + rand(-0.3, 0.3), y: rand(0.7, 1.2), z: b.z - Math.cos(ang) * 0.4 + rand(-0.3, 0.3), vx: -b.vx * 0.15, vy: rand(0.4, 1.2), vz: -b.vz * 0.15, cell: 'flame', rot: 0, color: 0xffe0a0, color1: EMBER, size: rand(0.5, 0.8), size1: 0.05, life: 0.35 });
      if (Math.random() < 0.18) V.emit({ x: b.x, y: 1, z: b.z, vx: rand(-1.5, 1.5), vy: rand(0.5, 1.5), vz: rand(-1.5, 1.5), cell: 'feather', color: 0xffe8b0, color1: 0xff8a30, size: 0.4, life: 0.7, spin: 4, grav: -1 });
    });
    return t0;
  };
  SK.gzBing = function (G, c, m) {
    /* 出手:身後亮出一輪金色日盤,金烏從日盤裡衝出來 */
    const bx = G.p.x - Math.sin(c.aim) * 0.6, bz = G.p.z - Math.cos(c.aim) * 0.6;
    V.rays(bx, 1.8, bz, { color: 0xffa030, size: 3.4, life: 0.4, op: 0.55 });
    V.flash(bx, 1.8, bz, 0xff9020, 1.3, 0.25);
    V.decal(G.p.x, G.p.z, { tex: 'ring', r: 1.6, r0: 0.4, color: SUN, life: 0.35, alpha: 0.5 });
    V.glyph(bx, 2.6, bz - 0.4, '丙', 0xffe0a0, { size: 1, life: 0.35, rise: 0.5 });
    V.speedLines(0xff9030, 0.28, 0.22, { out: true });
    V.streak(bx, 1.8, bz, 0xffa040, 1.4, 0.28);
    m.bullets.forEach(b => {
      V.orb(b, { halo: 0, core: 0 });
      firebird(b);
      b.vfxEnd = () => {};
    });
  };
  SG.gzBing = Object.assign({}, SG.gzBing, {
    orb: { halo: 0, core: 0 },
    shock: (x, z, r) => {
      /* 雙翼往上張開成一輪烈日,再燒散 */
      const R = flat(x, 0.3, z, Math.random() * TAU);
      R.inner.rotation.x = -Math.PI / 2 + 1.1;   // 立起來一點,從鏡頭看得到整對翅膀
      [1, -1].forEach(side => {
        const p = new THREE.Group(); p.scale.x = side; R.inner.add(p);
        V.form({ shape: 'wing', parent: p, s: 2.4, color: 0xff8a20, hot: 0xfff0c0, edge: 0xffffff, life: 0.6, fin: 0.04, fout: 0.35, body: 0.4, rim: 1.2, flow: 8, ns: 3,
          anim: (k, el, mm) => { mm.scale.setScalar(2.4 * (0.6 + 0.5 * ease.out(Math.min(1, el / 0.18)))); p.rotation.y = -0.5 + 0.7 * ease.out(Math.min(1, el / 0.2)); } });
      });
      holder(R.outer, 0.6, (k) => { R.outer.position.y = 0.3 + k * 0.9; });
      V.nova(x, 0.7, z, { r: r * 1.2, color: EMBER, hot: 0xffd080, life: 0.32, op: 0.35 });
      V.wall(x, z, { r0: 0.3, r1: 0.7, h: 3, color: EMBER, hot: 0xffe0a0, life: 0.45, rise: 0.06, scroll: 6, op: 0.55, hShrink: true });
      V.rays(x, 1.2, z, { color: 0xffa040, size: 4, life: 0.35, op: 0.6 });
      V.mark(x, z, { map: 'rays', r: r * 1.3, color: 0xffb040, alpha: 0.7, life: 0.7, grow: 0.1, spin: 1 });
      hotCracks(x, z, r, 0xff9a30, { map: 'scorch', cool: 0x1a0804 });
      V.burst(x, 0.8, z, { n: V.N(16), cell: 'feather', color: 0xfff0c0, color1: 0xff8a30, speed: 5, up: 3, size: 0.5, life: 1, spin: 6, grav: -2, drag: 1.5 });
      V.burst(x, 0.5, z, { n: V.N(20), cell: 'flame', color: 0xffe0a0, color1: EMBER, speed: 4, up: 3, size: 0.7, size1: 0.1, life: 0.5, drag: 2 });
      V.light(x, z, 0xffa040, 3.5, 0.4);
      V.streak(x, 1.2, z, 0xffa040, 2, 0.35);
      shockRings(x, z, r, EMBER, 0xffe0a0);
      V.halo({ track: () => ({ x, y: 1.4, z }), color: 0xff7a18, hot: 0xfff0c0, size: 5, layers: [[1, 0.45], [0.4, 0.8]], life: 0.45, fade: 0.35 });
      V.rain(x, z, { n: 16, r: r * 1.2, dur: 0.4, color: 0xfff0c0, color1: EMBER, size: 0.3 });
      V.kick(0.2); V.hitstop(0.05);
    }
  });

  /* ═════════ 易經 · 兩儀:一黑一白兩條錦鯉繞身游,身後拖著墨與霧 ═════════ */
  const INK = 0x16161e, PAPER = 0xf6f0de;
  const koi = (o, dark) => {
    const R = flat(o.x, 0.75, o.z, 0);
    const col = dark ? INK : PAPER, hot = dark ? 0x5a5a78 : 0xffffff, edge = dark ? 0xc8c8ff : 0xffe8b0;
    const mk = { color: col, hot, edge, ov: dark ? 1 : 0.8, body: dark ? 0.85 : 0.6, rim: dark ? 0.6 : 1, flow: 2, ns: 3, fin: 0.25, fout: 0.3, life: o.life + 0.1 };
    const S = 1.25;
    V.form(Object.assign({ shape: 'fish', parent: R.inner, s: S }, mk));
    const tail = new THREE.Group(); tail.position.y = -0.38 * S; R.inner.add(tail);
    V.form(Object.assign({ shape: 'fishTail', parent: tail, s: S }, mk));
    const fins = [1, -1].map(side => { const p = new THREE.Group(); p.position.set(side * 0.15 * S, 0.12 * S, 0); p.scale.x = side; R.inner.add(p); V.form(Object.assign({ shape: 'fin', parent: p, s: S }, mk)); return p; });
    /* 眼睛:黑魚是白點,白魚是黑點(陰中有陽、陽中有陰) */
    const eyeMat = new THREE.SpriteMaterial({ map: V.tex('glow'), color: dark ? 0xffffff : 0x101018, transparent: true, depthWrite: false, blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending });
    const eye = new THREE.Sprite(eyeMat); eye.scale.setScalar(0.3); eye.position.set(0, 0.28 * S, 0.12); eye.renderOrder = 26; R.inner.add(eye);
    const P = { x: o.x, y: 0.75, z: o.z };
    /* 白魚一身柔光;黑魚帶一圈紫色的月暈,黑白在畫面上都看得清楚 */
    V.halo({ track: () => (o.life <= 0 ? null : { x: o.x, y: 0.8, z: o.z }), color: dark ? 0x5040a0 : 0xffe8c0, hot: dark ? 0x9080ff : 0xffffff, size: dark ? 2.2 : 2.4, layers: [[1, dark ? 0.35 : 0.4], [0.4, dark ? 0.4 : 0.7]], life: o.life + 0.2, pulse: 6 });
    V.ribbon({ track: () => (o.life <= 0 ? null : P), color: dark ? 0x1a1a24 : 0xffffff, hot: dark ? 0x2a2a3a : 0xffffff, w: 0.55, n: 20, life: 0.35, ov: dark ? 1 : 0.6 });
    let t = Math.random() * 3;
    holder(R.outer, o.life + 0.2, (k, dt, it) => {
      t += dt;
      if (o.life <= 0) { it.dead = true; return; }
      if (o.mesh) o.mesh.visible = false;
      const head = o.ang + Math.PI / 2 * Math.sign(o.speed || 1);
      const wig = Math.sin(t * 12);
      R.outer.position.set(o.x, 0.75 + Math.sin(t * 3) * 0.05, o.z);
      R.outer.rotation.y = head + Math.PI;
      R.inner.rotation.z = wig * 0.12;                 // 身體左右扭
      R.inner.rotation.y = -0.35;                      // 往圓心側傾
      tail.rotation.z = -wig * 0.55;                   // 尾巴甩得比身體大
      fins.forEach((f, i) => { f.rotation.z = Math.sin(t * 9 + i) * 0.3; });
      const back = 0.5;
      P.x = o.x - Math.sin(head) * back; P.z = o.z - Math.cos(head) * back;
      if (Math.random() < 0.3) V.emit({ x: o.x + rand(-0.4, 0.4), y: rand(0.5, 1.1), z: o.z + rand(-0.4, 0.4), vy: 0.6, cell: 'twinkle', color: 0xffffff, color1: dark ? 0x9080ff : 0xffe0a0, size: 0.28, life: 0.4 });
      if (Math.random() < dt * 3) V.mark(P.x, P.z, { map: 'swirl', r: 0.7, color: dark ? 0x0e0e14 : 0xffffff, alpha: dark ? 0.35 : 0.25, normal: dark, life: 0.8, spin: 2, grow: 0.6 });
      if (Math.random() < 0.5) {
        if (dark) V.emit({ x: P.x, y: 0.7, z: P.z, cell: 'ink', color: INK, size: 0.5, size1: 1.1, life: 0.6, alpha: 0.55, blend: 1 });
        else V.emit({ x: P.x, y: 0.8, z: P.z, cell: 'wisp', color: 0xffffff, color1: PAPER, size: 0.6, size1: 0.1, life: 0.45, spin: 3 });
      }
    });
  };
  SK.icTwo = function (G) {
    const fish = G.orbit.filter(o => o.group === 'twofish').slice(-2);
    /* 先在腳下鋪開一張太極,雙魚從圖裡躍出 */
    V.decal(G.p.x, G.p.z, { tex: 'ring', r: 2.2, r0: 0.3, color: 0xffffff, life: 0.45, alpha: 0.8 });
    V.burst(G.p.x, 0.5, G.p.z, { n: V.N(10), cell: 'ink', color: INK, speed: 3, up: 1, size: 0.6, size1: 1.2, life: 0.6, alpha: 0.6, blend: 1 });
    V.burst(G.p.x, 0.6, G.p.z, { n: V.N(10), cell: 'wisp', color: 0xffffff, color1: PAPER, speed: 3, up: 1.5, size: 0.7, life: 0.5, spin: 4 });
    fish.forEach((o, i) => koi(o, i === 1));
    V.speedLines(0xf0ecff, 0.22, 0.3, { spin: -2 });
    shockRings(G.p.x, G.p.z, 2.2, 0x6a6a90, 0xffffff);
    V.streak(G.p.x, 1, G.p.z, 0xe8e0ff, 1.4, 0.3);
    if (SK._icTwoGround) SK._icTwoGround(G);
  };
  /* 地上的太極圖沿用易經檔裡的畫法(見 04h):這裡只畫一圈墨暈 */
  SK._icTwoGround = (G) => {
    V.mark(G.p.x, G.p.z, { map: 'swirl', r: 2.1, color: 0x0e0e14, alpha: 0.35, normal: true, life: 5, spin: -3.2, grow: 0.3, track: () => G.p });
    V.mark(G.p.x, G.p.z, { map: 'swirl', r: 1.9, color: 0xffffff, alpha: 0.25, life: 5, spin: -3.2, grow: 0.3, track: () => G.p, rot: Math.PI / 4 });
  };
  SG.icTwo = Object.assign({}, SG.icTwo, {
    hit: (e) => {
      const dark = Math.random() < 0.5;
      V.burst(e.x, 0.9, e.z, dark ? { n: V.N(7), cell: 'ink', color: INK, speed: 3.5, up: 1, size: 0.5, size1: 1, life: 0.5, alpha: 0.7, blend: 1 }
        : { n: V.N(7), cell: 'wisp', color: 0xffffff, color1: PAPER, speed: 4, up: 1.5, size: 0.6, life: 0.4, spin: 6 });
      V.decal(e.x, e.z, { tex: 'ring', r: 1, r0: 0.2, color: dark ? 0x8080a0 : 0xffffff, life: 0.25, alpha: 0.8 });
    }
  });

  /* ═════════ 鍊金 · 溶解:燒瓶翻滾著丟過去,砸碎在地上,王水一路吃穿地面 ═════════ */
  const ACID = 0xa0e060;
  SK.alDissolve = function (G, c, m) {
    m.zones.forEach(z => {
      const fx = G.p.x, fz = G.p.z, T = 0.3;
      V.tele(z.x, z.z, { r: z.r, color: ACID, dur: T, hold: 0.1, op: 0.55 });
      const flask = new THREE.Group();
      V.scene.add(flask);
      V.form({ shape: 'flask', parent: flask, s: 1.3, color: 0x9ad8e8, hot: 0xffffff, edge: 0xe0fff0, life: T + 0.02, fin: 0, fout: 0, body: 0.3, rim: 1.6, flow: 0.5, ns: 2, ov: 0.85 });
      V.form({ shape: 'liquid', parent: flask, s: 1.3, color: 0x7ad030, hot: 0xe0ffa0, life: T + 0.02, fin: 0, fout: 0, body: 0.75, rim: 0.8, flow: 4, ns: 5 });
      V.halo({ track: () => (flask.parent ? flask.position : null), color: 0x70d040, hot: 0xe0ffc0, size: 2.2, layers: [[1, 0.4], [0.4, 0.7]], life: T + 0.05 });
      holder(flask, T, (k) => {
        flask.position.set(lerp(fx, z.x, k), 1 + Math.sin(k * Math.PI) * 2.4 - k * 0.6, lerp(fz, z.z, k));
        flask.rotation.set(k * 7, 0.4, k * 3);
        if (Math.random() < 0.5) V.emit({ x: flask.position.x, y: flask.position.y + 0.5, z: flask.position.z, vy: 0.5, cell: 'wisp', color: 0xe0ffc0, color1: ACID, size: 0.4, size1: 0.8, life: 0.4, alpha: 0.6 });
      }, () => {
        if (flask.parent) flask.parent.remove(flask);
        const x = z.x, zz = z.z, r = z.r;
        /* 玻璃碎片 + 一圈酸液濺起 */
        for (let i = 0; i < V.N(10); i++) {
          const a = rand(0, TAU), sp = rand(3, 6);
          V.solid({ kind: 'shard', mode: 'phys', x, y: 0.5, z: zz, color: 0xbfeaf4, size: rand(0.1, 0.2), vx: Math.sin(a) * sp, vy: rand(3, 6), vz: Math.cos(a) * sp, spin: rand(-14, 14), life: rand(0.6, 1), bounce: 0.25 });
        }
        const n = V.N(22);
        for (let i = 0; i < n; i++) {
          const a = i / n * TAU + rand(-0.1, 0.1);
          V.emit({ x: x + Math.sin(a) * 0.4, y: 0.25, z: zz + Math.cos(a) * 0.4, vx: Math.sin(a) * rand(2, 3.5), vy: rand(4, 6.5), vz: Math.cos(a) * rand(2, 3.5), cell: 'drop', rot: 0, color: 0xeaffc0, color1: ACID, size: 0.45, life: 0.6, grav: -16 });
        }
        V.wall(x, zz, { r0: 0.3, r1: r * 0.7, h: 1.2, top: 1.4, color: 0x60b020, hot: 0xc0f080, life: 0.35, op: 0.35, scroll: -4, rep: 10, bands: 1 });
        V.flash(x, 0.6, zz, 0x80d040, 1.4, 0.18);
        V.decal(x, zz, { tex: 'ring', r: r * 1.15, r0: 0.3, color: ACID, life: 0.4, alpha: 0.6 });
        /* 池子邊緣一圈鍊金法陣,慢慢轉 */
        if (V.circle) V.circle(x, zz, { school: 'alchemy', r: r * 1.05, color: ACID, life: z.life - 0.2, spin: 0.4, alpha: 0.55 });
        hotCracks(x, zz, r * 0.95, 0xc8ff60, { cool: 0x182808, hot: 1.2, life: z.life });
        V.light(x, zz, 0xa0ff60, 1.4, 0.3);
        V.streak(x, 0.7, zz, 0xa0f060, 1.5, 0.3);
        shockRings(x, zz, r * 0.9, 0x60b020, 0xeaffc0);
        /* 第二波:毒雲往上冒成一朵,酸液再濺一圈 */
        V.later(0.08, () => {
          for (let i = 0; i < V.N(10); i++) V.emit({ x: x + rand(-0.5, 0.5), y: 0.4, z: zz + rand(-0.5, 0.5), vx: rand(-0.6, 0.6), vy: rand(2.5, 4), vz: rand(-0.6, 0.6), cell: 'smoke', color: 0xd0ff90, color1: 0x2a4a10, size: 0.8, size1: 2, life: 0.9, alpha: 0.45, blend: 1, drag: 1.5 });
          const n2 = V.N(14);
          for (let i = 0; i < n2; i++) { const a = rand(0, TAU); V.emit({ x, y: 0.3, z: zz, vx: Math.sin(a) * rand(4, 6), vy: rand(2, 4), vz: Math.cos(a) * rand(4, 6), cell: 'drop', rot: 0, color: 0xf0ffd0, color1: ACID, size: 0.35, life: 0.5, grav: -16 }); }
        });
        V.burst(x, 0.5, zz, { n: V.N(12), cell: 'twinkle', color: 0xffffff, color1: ACID, speed: 4, up: 3, size: 0.3, life: 0.6, grav: -2 });
        V.kick(0.1);
      });
    });
  };
  SG.alDissolve = Object.assign({}, SG.alDissolve, {
    zone: { circle: false, init: (z) => {
      /* 酸池本體:深色的蝕痕 + 會流動的螢光綠液面 */
      V.mark(z.x, z.z, { map: 'swirl', r: z.r, color: 0x1a3008, alpha: 0.65, normal: true, life: z.life, spin: 0.5, grow: 0.5 });
      V.mark(z.x, z.z, { map: 'swirl', r: z.r * 0.92, color: ACID, alpha: 0.45, life: z.life, spin: -0.8, grow: 0.6, rot: 1 });
      V.wall(z.x, z.z, { r0: z.r * 0.85, r1: z.r * 0.95, h: 0.35, color: ACID, hot: 0xeaffc0, life: z.life, op: 0.35, scroll: 1.5, rep: 12, fin: 0.4, fade: 0.2 });
    }, tick: (z, dt) => {
      const rr = () => { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * z.r * 0.9; return [z.x + Math.sin(a) * d, z.z + Math.cos(a) * d]; };
      /* 冒泡、破掉的小圈、往上飄的毒霧 */
      if (Math.random() < dt * 14) { const [x, zz] = rr(); V.emit({ x, y: 0.12, z: zz, vy: rand(0.3, 0.8), cell: 'bubble', color: 0xeaffc0, color1: ACID, size: rand(0.25, 0.5), size1: 0.6, life: 0.6, alpha: 0.9 }); }
      if (Math.random() < dt * 4) { const [x, zz] = rr(); V.decal(x, zz, { tex: 'ring', r: 0.45, r0: 0.05, color: 0xd0ff90, life: 0.3, alpha: 0.8 }); }
      if (Math.random() < dt * 6) { const [x, zz] = rr(); V.emit({ x, y: 0.3, z: zz, vy: rand(1, 1.8), cell: 'smoke', color: 0xc0f080, color1: 0x406020, size: 0.6, size1: 1.6, life: 1, alpha: 0.35, blend: 1 }); }
    } }
  });

  /* ═════════ 塔羅 · 星星 XVII:天上一筆一筆連出星座,收成一顆星晶砸下來 ═════════ */
  const SKY = 0x7fd8ff;
  SK.tStar = function (G, c, m) {
    m.fx.forEach(f => {
      if (!f.mesh) return;
      const p = f.mesh.position, T = f.life, x = p.x, z = p.z;
      f.mesh.visible = false;
      V.tele(x, z, { r: 1.6, color: SKY, dur: T, hold: 0.1, op: 0.6 });
      /* 五顆星亮起,照五角星的筆順連線 */
      const H = 3.6, R = 1.5, pts = [];
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; pts.push([x + Math.sin(a) * R, H + Math.cos(a) * R * 0.5, z - 0.6 + Math.cos(a) * R * 0.3]); }
      pts.forEach((q, i) => V.later(i * 0.025, () => {
        V.flash(q[0], q[1], q[2], 0xe8f8ff, 1.1, 0.35, 'flare');
        V.halo({ track: () => ({ x: q[0], y: q[1], z: q[2] }), color: 0x4aa0ff, hot: 0xffffff, size: 1.4, layers: [[1, 0.5], [0.35, 1]], life: 0.3, fade: 0.12, pulse: 20 });
      }));
      const order = [0, 2, 4, 1, 3, 0];
      for (let i = 0; i < 5; i++) {
        const A = pts[order[i]], B = pts[order[i + 1]];
        V.later(0.03 + i * 0.03, () => V.beam(A[0], A[1], A[2], B[0], B[1], B[2], { w: 0.16, color: SKY, hot: 0xffffff, life: 0.26, grow: 0.05, noise: 0.2, scroll: 3, fade: 0.5 }));
      }
      /* 星座收成一顆星晶,翻轉著砸到地上 */
      const t1 = Math.min(0.2, T * 0.45), fall = T - t1;
      V.later(t1, () => {
        V.flash(x, H, z - 0.6, 0x9ad8ff, 2, 0.22, 'flare');
        const g = new THREE.Group();
        V.scene.add(g);
        V.form({ shape: 'star', parent: g, s: 0.8, color: 0x58b8ff, hot: 0xffffff, edge: 0xffffff, life: fall + 0.02, fin: 0.05, fout: 0, body: 0.55, rim: 1.3, flow: 3, ns: 3, y0: -1, y1: 1 });
        const S = { x, y: H, z: z - 0.6 };
        V.halo({ track: () => (S.done ? null : S), color: 0x3a8aff, hot: 0xe8f8ff, size: 2.2, layers: [[1, 0.35], [0.45, 0.55], [0.18, 0.9]], life: fall + 0.05 });
        V.ribbon({ track: () => (S.done ? null : S), color: SKY, hot: 0xffffff, w: 1.1, n: 14, life: 0.25 });
        holder(g, fall, (k) => {
          const e = ease.in(k);
          S.x = x; S.y = lerp(H, 0.5, e); S.z = lerp(z - 0.6, z, e);
          g.position.set(S.x, S.y, S.z);
          g.rotation.set(-0.9, 0, k * 9);
          if (Math.random() < 0.8) V.emit({ x: S.x + rand(-0.4, 0.4), y: S.y, z: S.z + rand(-0.4, 0.4), vy: 1, cell: 'star', color: 0xffffff, color1: SKY, size: 0.3, life: 0.4, spin: 4 });
        }, () => { S.done = true; if (g.parent) g.parent.remove(g); });
      });
    });
  };
  SG.tStar = Object.assign({}, SG.tStar, {
    puff: (x, z) => {
      /* 星晶碎成五顆小星,沿著星芒的方向飛出去 */
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * TAU + 0.3, g = new THREE.Group();
        V.scene.add(g);
        V.form({ shape: 'star', parent: g, s: 0.32, color: 0x58b8ff, hot: 0xffffff, edge: 0xffffff, life: 0.55, fin: 0, fout: 0.3, body: 0.6, rim: 1.3 });
        holder(g, 0.55, (k) => { const d = 0.3 + ease.out(k) * 2.2; g.position.set(x + Math.sin(a) * d, 0.5 + Math.sin(k * Math.PI) * 1.2, z + Math.cos(a) * d); g.rotation.set(-1, 0, k * 8); }, () => g.parent && g.parent.remove(g));
      }
      V.nova(x, 0.5, z, { r: 2.2, color: 0x3a90e0, hot: 0xa0e0ff, life: 0.35, op: 0.35, flatY: 0.4 });
      V.rays(x, 0.9, z, { color: 0x70c0ff, size: 4, life: 0.35, op: 0.6 });
      V.mark(x, z, { map: 'rays', r: 2.4, color: SKY, alpha: 0.7, life: 0.6, grow: 0.08, spin: 0.6 });
      hotCracks(x, z, 1.7, 0x9ae0ff, { cool: 0x10203a });
      V.burst(x, 0.6, z, { n: V.N(22), cell: 'star', color: 0xffffff, color1: SKY, speed: 6, up: 2, size: 0.4, life: 0.8, grav: -3, drag: 1 });
      V.debris(x, 0.4, z, { kind: 'shard', n: 6, color: 0xc8ecff, speed: 4.5, up: 5, size: 0.15 });
      V.light(x, z, 0x9ad8ff, 2, 0.3);
      V.screen(0x102040, 0.15, 0.16, { add: true, vignette: true });
      V.streak(x, 0.8, z, 0x8ad0ff, 1.8, 0.35);
      V.speedLines(0x9ad8ff, 0.25, 0.25, { out: true });
      shockRings(x, z, 2, 0x3a90e0, 0xe0f4ff);
      /* 五道星光柱從碎星落點立起來 */
      for (let i = 0; i < 5; i++) {
        const a = i / 5 * TAU + 0.3, px = x + Math.sin(a) * 2.2, pz = z + Math.cos(a) * 2.2;
        V.later(0.12 + i * 0.03, () => { V.beam(px, 0, pz, px, 3.2, pz, { w: 0.22, color: SKY, hot: 0xffffff, life: 0.3, grow: 0.05, noise: 0.15, scroll: 4, fade: 0.5 }); V.flash(px, 0.3, pz, 0xc8ecff, 1, 0.25, 'flare'); });
      }
      V.rain(x, z, { n: 14, r: 2.6, dur: 0.5, cell: 'star', color: 0xffffff, color1: SKY, size: 0.3 });
      V.kick(0.18); V.hitstop(0.06);
    }
  });

  /* ═════════ 占星 · 烈日王座(大招):畫面暗下,十二道火柱圍成王座,太陽從天上降臨砸下 ═════════ */
  const FIRE = 0xff7a20;
  SK.acSunThrone = function (G, c, m) {
    const x = G.p.x, z = G.p.z, DROP = 0.32, H0 = 8, H1 = 2.4;
    V.screen(0x08040a, 0.85, 1.3, { vignette: true, under: true, fin: 0.06, pow: 2 });
    /* 大招演出:電影黑邊、招式名牌、鏡頭推近,太陽落地那一下再彈回去 */
    V.letterbox(1.5, 0.09);
    V.banner('烈日王座', 0xffa040, 1.4, { sub: '占星 · 大招' });
    V.push(0.84, 0.26, 0.04, 0.35);
    V.speedLines(0xffb050, 0.4, 0.36);
    /* 王座:十二道火柱一根接一根升起 */
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU;
      V.later(i * 0.018, () => {
        const px = x + Math.sin(a) * 3.2, pz = z + Math.cos(a) * 3.2;
        V.wall(px, pz, { r0: 0.15, r1: 0.32, h: 2.8, color: FIRE, hot: 0xffe0a0, life: 0.9, rise: 0.08, scroll: 5, op: 0.6, fade: 0.4 });
        V.flash(px, 0.4, pz, 0xffc060, 1.2, 0.3);
      });
    }
    V.decal(x, z, { tex: 'ring', r: 3.4, r0: 3.0, color: 0xff7a20, life: 0.9, alpha: 0.45 });
    /* 太陽本體:球 + 一圈會轉的日珥 + 光芒,整組面向鏡頭 */
    const sun = new THREE.Group();
    sun.position.set(x, H0, z);
    V.scene.add(sun);
    V.form({ shape: 'sphere', parent: sun, s: 1.1, color: 0xff8a20, hot: 0xfff6d0, edge: 0xffffff, life: DROP + 0.05, fin: 0.12, fout: 0, body: 0.75, rim: 1.4, flow: 2, ns: 2.5, y0: -1, y1: 1 });
    const corona = new THREE.Group();
    sun.add(corona);
    const nf = V.N(12);
    for (let i = 0; i < nf; i++) {
      const p = new THREE.Group(); p.rotation.z = i / nf * TAU; corona.add(p);
      V.form({ shape: 'flame', parent: p, y: 1.0, s: rand(0.9, 1.4), color: 0xff6a10, hot: 0xffe0a0, life: DROP + 0.05, fin: 0.1, fout: 0, body: 0.5, rim: 1, flow: 7, ns: 4,
        anim: (k, el, mm) => { mm.scale.y = mm.scale.x * (1 + Math.sin(el * 30 + i) * 0.15); } });
    }
    V.flash(x, H0, z, 0xff9030, 4, DROP + 0.1);
    V.halo({ track: () => (sun.parent ? sun.position : null), color: 0xff6a10, hot: 0xfff0c0, size: 5.5, layers: [[1, 0.22], [0.5, 0.35], [0.25, 0.6]], life: DROP + 0.05, pulse: 18 });
    holder(sun, DROP, (k, dt) => {
      const e = ease.in(k);
      sun.position.set(x, lerp(H0, H1, e) - (k > 0.85 ? (k - 0.85) / 0.15 * 1.6 : 0), z);
      if (G.camera) sun.quaternion.copy(G.camera.quaternion);
      corona.rotation.z += dt * 2.5;
      sun.scale.setScalar(1 + k * 0.5);
      if (Math.random() < 0.9) V.emit({ x: x + rand(-1, 1), y: sun.position.y + rand(-1, 1), z: z + rand(-1, 1), vy: rand(1, 3), cell: 'flame', rot: 0, color: 0xfff0b0, color1: FIRE, size: rand(0.6, 1.1), size1: 0.1, life: 0.4 });
    }, () => {
      if (sun.parent) sun.parent.remove(sun);
      /* 砸下來:全畫面一白、熱浪掃過全場、地面裂開冒出岩漿光 */
      V.screen(0x6a4020, 0.5, 0.35, { add: true, fin: 0.02, pow: 2, vignette: true });
      V.nova(x, 1, z, { r: 9, color: 0xff6a10, hot: 0xffc060, life: 0.7, op: 0.28, flatY: 0.45 });
      V.wall(x, z, { r0: 1, r1: 10, h: 1.8, color: FIRE, hot: 0xffe0a0, life: 0.6, op: 0.45, scroll: 4, rep: 10 });
      V.rays(x, 1.5, z, { color: 0xffa040, size: 9, life: 0.6, op: 0.55 });
      hotCracks(x, z, 5.5, 0xff8a20, { cool: 0x1a0804, hot: 1.4, life: 3 });
      V.mark(x, z, { map: 'rays', r: 4, color: 0xffb040, alpha: 0.6, life: 5, spin: 0.5, grow: 0.15, track: () => G.p });
      V.debris(x, 0.4, z, { n: 14, color: 0x6a4a30, speed: 8, up: 6, size: 0.25 });
      V.burst(x, 0.6, z, { n: V.N(26), cell: 'flame', color: 0xffc060, color1: FIRE, speed: 10, up: 2, size: 0.8, size1: 0.2, life: 0.6, drag: 2 });
      V.light(x, z, 0xffa040, 2.5, 1);
      /* 每隻怪腳下噴出一根火柱 */
      G.enemies.forEach((e, i) => { if (e.spawn <= 0) V.later(0.03 + i * 0.02, () => { V.wall(e.x, e.z, { r0: 0.2, r1: 0.6, h: 3.2, color: FIRE, hot: 0xffe0a0, life: 0.5, rise: 0.05, scroll: 6, op: 0.55, hShrink: true }); V.flash(e.x, 0.8, e.z, 0xffc060, 2, 0.25); }); });
      V.streak(x, 1.4, z, 0xff9a30, 4, 0.5);
      V.speedLines(0xffc060, 0.45, 0.4, { out: true });
      shockRings(x, z, 6, FIRE, 0xfff0c0, { life: 0.45 });
      V.halo({ track: () => ({ x, y: 1.6, z }), color: 0xff5a10, hot: 0xffc060, size: 8, layers: [[1, 0.2], [0.4, 0.35]], life: 0.7, fade: 0.55 });
      /* 餘震:再一波熱浪,天上落下一陣火星 */
      V.later(0.22, () => { V.nova(x, 0.6, z, { r: 11, color: 0xff5010, hot: 0xffa040, life: 0.5, op: 0.18, flatY: 0.3 }); V.kick(0.25); });
      V.rain(x, z, { n: 40, r: 7, dur: 0.9, color: 0xfff0c0, color1: FIRE, size: 0.4 });
      V.kick(0.5); V.hitstop(0.1, 0.9);
    });
    /* 火海:地上一圈慢慢轉的火 */
    m.zones.forEach(zn => {
      zn.vfxTick = (zz, dt) => {
        if (Math.random() < dt * 24) {
          const a = rand(0, TAU), d = Math.sqrt(Math.random()) * zz.r;
          V.emit({ x: zz.x + Math.sin(a) * d, y: 0.15, z: zz.z + Math.cos(a) * d, vy: rand(1.5, 2.6), cell: 'flame', rot: 0, color: 0xfff0b0, color1: FIRE, size: rand(0.6, 1), size1: 0.1, life: 0.55 });
        }
      };
    });
  };
  SG.acSunThrone = Object.assign({}, SG.acSunThrone, { shock: false });

  /* ═════════ 新出手方式 1 · 三段技 · 干將:橫斬 → 回斬 → 突刺 ═════════ */
  const STEEL = 0xbfd0ff, STEEL_HOT = 0xf4f8ff;
  SK.gzGeng = function (G, c) {
    V._gengN = 1;   // 第一段已經在出手時掃過了
    /* 一、二、三:三段各亮一個小字,玩家看得出這招還沒打完 */
    ['一', '二', '三'].forEach((ch, i) => V.later([0, 0.22, 0.5][i], () => V.glyph(G.p.x + 1.7, 1.5, G.p.z + 0.2, ch, i === 2 ? 0xffffff : 0xc8d8ff, { size: i === 2 ? 1 : 0.8, life: 0.3, rise: 0.3 })));
    V.gather(G.p.x, 1.1, G.p.z, { color: STEEL, n: V.N(12), r: 1.5, dur: 0.08 });
    V.glyph(G.p.x, 2.8, G.p.z - 0.4, '庚', 0xe6eeff, { size: 1.1, life: 0.35, rise: 0.4 });
  };
  const steelImpact = (cx, cz, ang, big) => {
    hotCracks(cx, cz, big ? 2 : 1.5, 0xa8c8ff, { cool: 0x1a2030 });
    V.burst(cx, 0.8, cz, { n: V.N(big ? 16 : 10), cell: 'spark', stretch: true, color: 0xffffff, color1: STEEL, speed: 9, up: 2, size: 0.45, life: 0.25, drag: 3 });
    V.rays(cx, 1, cz, { color: 0x9ab8ff, size: big ? 4 : 3, life: 0.25, op: 0.55 });
    V.kick(big ? 0.28 : 0.14);
  };
  SG.gzGeng = Object.assign({}, SG.gzGeng, {
    slash: (o) => {
      if (o.wide < 0.5) {
        V._gengN = 0;
        /* 第三段:劍往前直直刺出去,劍尖前面推出一圈圈音爆 */
        const x = o.x, z = o.z, a = o.ang, L = o.r, sx = Math.sin(a), sz = Math.cos(a);
        const R = flat(x, 1.0, z, a);
        V.form({ shape: 'blade', parent: R.inner, y: -0.2, s: 2.8, color: 0x8aa0d8, hot: STEEL_HOT, edge: 0xffffff, life: 0.42, fin: 0.04, fout: 0.2, body: 0.6, rim: 1.2, flow: 6, ns: 2.5 });
        holder(R.outer, 0.42, (k, dt, it) => {
          const el = it.max - it.life, d = ease.out(Math.min(1, el / 0.1)) * (L - 2.2);
          R.outer.position.set(x + sx * d, 1.0, z + sz * d);
        });
        V.speedLines(0xc8d8ff, 0.3, 0.22);
        V.push(0.93, 0.06, 0.04, 0.2);
        V.halo({ track: () => (R.outer.parent ? { x: R.outer.position.x + sx * 2.3, y: 1, z: R.outer.position.z + sz * 2.3 } : null), color: 0x6a8ae0, hot: 0xffffff, size: 2.2, layers: [[1, 0.45], [0.3, 1]], life: 0.3, fade: 0.15 });
        V.beam(x, 1, z, x + sx * L, 1, z + sz * L, { w: 0.5, color: 0x6a8ae0, hot: 0xeef4ff, life: 0.22, grow: 0.08, noise: 0.3, scroll: -10 });
        for (let i = 0; i < 3; i++) V.later(0.03 + i * 0.035, () => {
          const d = 1.6 + i * 1.2;
          V.decal(x + sx * d, z + sz * d, { tex: 'ring', r: 0.9 + i * 0.25, r0: 0.2, color: 0xc8d8ff, life: 0.25, alpha: 0.7, y: 1 });
        });
        V.later(0.1, () => {
          steelImpact(x + sx * (L - 0.6), z + sz * (L - 0.6), a, true);
          V.debris(x + sx * (L - 0.6), 0.3, z + sz * (L - 0.6), { n: 8, ang: a, spread: 0.8, color: 0x7a8090, speed: 8, up: 4, size: 0.2 });
          V.glyph(x + sx * 2.2, 0.4, z + sz * 2.2, '劍', 0xe6eeff, { size: 2, life: 0.8, rise: 0.1 });
          V.screen(0x20304a, 0.14, 0.16, { add: true, vignette: true });
          V.streak(x + sx * (L - 0.6), 1, z + sz * (L - 0.6), 0xa8c8ff, 1.8, 0.35);
          shockRings(x + sx * (L - 0.6), z + sz * (L - 0.6), 1.6, 0x6a8ae0, 0xeef4ff);
          V.hitstop(0.08, 0.9);
        });
        return;
      }
      /* 第一、二段:實體雄劍一左一右橫掃 */
      bladeSweep(o, { col: 0x8aa0d8, hot: STEEL_HOT, edge: 0xffffff, arc: 0x6a8ae0, flip: V._gengN === 1, sweep: 0.11, L: o.r * 1.05,
        impact: (cx, cz, ang) => steelImpact(cx, cz, ang, false) });
      V._gengN = V._gengN === 1 ? 2 : 1;
    },
    hit: (e) => {
      V.burst(e.x, 0.9, e.z, { n: V.N(6), cell: 'spark', stretch: true, color: 0xffffff, color1: STEEL, speed: 8, up: 2, size: 0.45, life: 0.2, drag: 3 });
      V.flash(e.x, 0.9, e.z, 0x9ab8ff, 0.9, 0.12, 'flare');
      V.hitstop(0.05, 0.85);
    }
  });

  /* ═════════ 新出手方式 2 · 迴旋 · 莫邪:兩把雌劍旋轉著飛出去,繞一圈回到手上 ═════════ */
  const MOYE = 0x9ac0ff;
  const spinSword = (b, G) => {
    const g = new THREE.Group();
    V.scene.add(g);
    const R = flat(0, 0, 0, 0, g);
    V.form({ shape: 'blade', parent: R.inner, y: -0.3, s: 1.5, color: 0x6a90d8, hot: 0xf0f6ff, edge: 0xffffff, life: 3, fin: 0.08, fout: 0, body: 0.55, rim: 1.3, flow: 5, ns: 3 });
    V.halo({ track: () => (b.dead || b.done ? null : { x: b.x, y: 0.9, z: b.z }), color: 0x5a80e0, hot: 0xf0f6ff, size: 2, layers: [[1, 0.4], [0.35, 0.8]], life: 3, pulse: 16 });
    V.ribbon({ track: () => (b.dead || b.done ? null : { x: b.x, y: 0.9, z: b.z }), color: MOYE, hot: 0xffffff, w: 0.7, n: 18, life: 0.25 });
    let t = 0, wasBack = false;
    holder(g, 3, (k, dt, it) => {
      t += dt;
      if (b.dead || b.done || !G.bullets.includes(b)) {
        if (b.done) {
          /* 回到手上:一圈銀光收進主角身上 */
          V.flash(G.p.x, 1, G.p.z, 0xc8dcff, 1.3, 0.2, 'flare');
          shockRings(G.p.x, G.p.z, 1.2, 0x5a80e0, 0xe8f0ff);
          V.streak(G.p.x, 1, G.p.z, 0xc8dcff, 1.2, 0.25);
        }
        it.dead = true; return;
      }
      g.position.set(b.x, 0.9, b.z);
      R.outer.rotation.y = t * 26 * (b.side || 1);
      if (b.back && !wasBack) {
        wasBack = true;
        V.flash(b.x, 0.9, b.z, 0xc8dcff, 1.2, 0.18, 'flare');
        V.decal(b.x, b.z, { tex: 'ring', r: 0.9, r0: 0.1, color: MOYE, life: 0.22, alpha: 0.7 });
      }
      if (Math.random() < 0.7) { const a = t * 26 * (b.side || 1); V.emit({ x: b.x + Math.sin(a) * 0.9, y: 0.9, z: b.z + Math.cos(a) * 0.9, vx: Math.cos(a) * 3, vz: -Math.sin(a) * 3, vy: 0.5, cell: 'spark', stretch: true, color: 0xffffff, color1: MOYE, size: 0.28, size1: 0.03, life: 0.2, drag: 3 }); }
      if (Math.random() < 0.6) V.emit({ x: b.x + rand(-0.3, 0.3), y: rand(0.7, 1.1), z: b.z + rand(-0.3, 0.3), cell: 'twinkle', color: 0xffffff, color1: MOYE, size: 0.3, life: 0.35 });
    });
  };
  SK.gzXin = function (G, c, m) {
    V.glyph(G.p.x, 2.6, G.p.z - 0.4, '辛', 0xe6eeff, { size: 1, life: 0.35, rise: 0.4 });
    V.decal(G.p.x, G.p.z, { tex: 'ring', r: 1.3, r0: 0.4, color: MOYE, life: 0.3, alpha: 0.6 });
    m.bullets.forEach(b => { V.orb(b, { halo: 0, core: 0 }); b.vfxTrail = () => {}; b.vfxEnd = () => {}; spinSword(b, G); });
    if (V.dome) V.dome(G.p.x, G.p.z, { r: 1.2, color: 0xd8e8ff, life: 0.9, op: 0.45, follow: true });
  };
  SG.gzXin = Object.assign({}, SG.gzXin, {
    orb: { halo: 0, core: 0 },
    hit: (e) => {
      V.burst(e.x, 0.9, e.z, { n: V.N(7), cell: 'spark', stretch: true, color: 0xffffff, color1: MOYE, speed: 8, up: 1.5, size: 0.45, life: 0.2, drag: 3 });
      V.flash(e.x, 0.9, e.z, MOYE, 0.8, 0.12, 'flare');
    }
  });

  /* ═════════ 新出手方式 3 · 吸入 · 北冥:海面捲起漩渦把怪吸進去,鯤從漩渦中心躍出 ═════════ */
  const SEA = 0x2a78d8, FOAM = 0xd8f0ff;
  SK.gzRen = function (G, c) {
    V.glyph(G.p.x, 2.6, G.p.z - 0.4, '壬', 0xd8f0ff, { size: 1, life: 0.35, rise: 0.4 });
  };
  SG.gzRen = Object.assign({}, SG.gzRen, {
    zone: { circle: false, init: (z) => {
      const L = z.life + 0.3;
      /* 漩渦:深色水面 + 兩層反向轉的白浪 + 一圈往上捲的水牆 */
      V.mark(z.x, z.z, { map: 'swirl', r: z.r * 1.05, color: 0x0a2a58, alpha: 0.7, normal: true, life: L, spin: -7, grow: 0.15 });
      V.mark(z.x, z.z, { map: 'swirl', r: z.r * 0.95, color: 0x60b0ff, alpha: 0.7, life: L, spin: -9, grow: 0.15, rot: 1 });
      V.mark(z.x, z.z, { map: 'swirl', r: z.r * 0.6, color: FOAM, alpha: 0.6, life: L, spin: -13, grow: 0.15, rot: 2 });
      V.speedLines(0x8ac8ff, 0.22, Math.min(0.6, z.life), { spin: -3 });
      V.halo({ track: () => ({ x: z.x, y: 0.4, z: z.z }), color: 0x1a60c0, hot: 0x9ad8ff, size: z.r * 2.2, layers: [[1, 0.3], [0.35, 0.5]], life: L, fade: 0.25, pulse: 5 });
      V.wall(z.x, z.z, { r0: z.r * 0.2, r1: z.r * 0.95, h: 1.1, top: 0.3, color: SEA, hot: FOAM, life: L, op: 0.4, twist: -3, scroll: 3, spin: -4, rep: 8, fin: 0.12, fade: 0.25 });
    }, tick: (z, dt) => {
      /* 白浪沿著螺旋往中心捲 */
      const n = Math.random() < dt * 40 ? 1 : 0;
      for (let i = 0; i < n; i++) {
        const a = rand(0, TAU), d = z.r * rand(0.6, 1);
        const px = z.x + Math.sin(a) * d, pz = z.z + Math.cos(a) * d;
        const ta = a - Math.PI / 2;
        V.emit({ x: px, y: 0.2, z: pz, vx: Math.sin(ta) * 4 - Math.sin(a) * 3, vz: Math.cos(ta) * 4 - Math.cos(a) * 3, vy: 0.3, cell: 'drop', rot: 0, color: 0xffffff, color1: 0x60b0ff, size: 0.35, life: 0.4, drag: 1 });
      }
    } },
    shock: (x, z, r) => {
      /* 鯤:一條巨大的深藍色魚從漩渦中心躍出,翻過去再潛回水裡 */
      const R = flat(x, 0, z, Math.random() * TAU);
      const S = 3.2;
      const mk = { color: 0x123a78, hot: 0x6ac0ff, edge: FOAM, ov: 1, body: 0.85, rim: 1, flow: 2, ns: 3, fin: 0.1, fout: 0.25, life: 0.8 };
      V.form(Object.assign({ shape: 'fish', parent: R.inner, s: S }, mk));
      const tail = new THREE.Group(); tail.position.y = -0.38 * S; R.inner.add(tail);
      V.form(Object.assign({ shape: 'fishTail', parent: tail, s: S }, mk));
      holder(R.outer, 0.8, (k) => {
        /* 往上翻成弧線:頭先出水,身體立起來,再往前倒回去 */
        R.outer.position.y = Math.sin(k * Math.PI) * 2.2;
        R.inner.rotation.x = -Math.PI / 2 + lerp(1.3, -1.5, k);
        tail.rotation.z = Math.sin(k * 30) * 0.5;
      });
      V.wall(x, z, { r0: 0.4, r1: 1, h: 3.4, color: 0x3a90e0, hot: FOAM, life: 0.5, rise: 0.06, scroll: -6, op: 0.5, hShrink: true });
      const n = V.N(26);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + rand(-0.1, 0.1), sp = rand(3, 6);
        V.emit({ x, y: 0.4, z, vx: Math.sin(a) * sp, vy: rand(5, 9), vz: Math.cos(a) * sp, cell: 'drop', rot: 0, color: 0xffffff, color1: 0x60b0ff, size: 0.5, life: 0.8, grav: -16 });
      }
      for (let i = 0; i < 3; i++) V.later(i * 0.12, () => V.decal(x, z, { tex: 'ring', r: r * (0.8 + i * 0.4), r0: 0.4, color: 0x9ad0ff, life: 0.45, alpha: 0.6 }));
      V.mark(x, z, { map: 'swirl', r: r, color: 0x2a6ab0, alpha: 0.4, life: 1.2, spin: -2, grow: 0.2 });
      V.nova(x, 0.5, z, { r: r * 1.1, color: SEA, hot: 0xa0d8ff, life: 0.3, op: 0.3, flatY: 0.4 });
      V.glyph(x, 1.2, z, '鯤', FOAM, { size: 2.2, life: 0.8, rise: 0.5 });
      V.streak(x, 1.2, z, 0x8ad0ff, 2, 0.4);
      shockRings(x, z, r, SEA, FOAM);
      V.halo({ track: () => ({ x, y: 1.5, z }), color: 0x2a78d8, hot: 0xd8f0ff, size: 5, layers: [[1, 0.35], [0.4, 0.6]], life: 0.6, fade: 0.45 });
      V.rain(x, z, { n: 18, r: r * 1.3, dur: 0.6, cell: 'drop', color: 0xffffff, color1: 0x60b0ff, size: 0.35 });
      V.kick(0.2); V.hitstop(0.05);
    }
  });
})();
