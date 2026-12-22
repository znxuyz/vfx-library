/* ============================================
   秘儀地城 · 特效工具組(五拍節奏)
   ────────────────────────────────────────────
   每一招的打擊畫面照五拍來排:
     預備(聚氣)→ 預告(地上亮出範圍)→ 衝擊(輪廓清楚的主體 + 一下強光)
     → 持續(留在場上的東西)→ 餘波(焦痕、碎片、慢慢散掉的煙)
   這個檔案只放「零件」,每一招怎麼組在各流派的 04f~04k。

   ArcVfxSig[fx]:這一招有自己的「招牌」時登記在這裡,
     登記了以後,這一招不再套共用的法陣、光球、衝擊波、命中火花,
     改用它自己的:{ hit, shock, puff, spike, orb, zone, keepMark }
     (引擎會用 ArcVfx._cur 記著「現在是哪一招」,延遲的爆炸、
      子彈命中、地形每一跳也記得,所以都能用到同一招的樣子)

   效能:實體零件(地刺、碎石、晶體)全部用預先配好的 InstancedMesh,
   不會每招新建幾何;省電模式(G.low 或自動降畫質)數量打對折、不開燈。
============================================ */

const ArcVfxSig = {};

(() => {
  const V = ArcVfx;
  const TAU = Math.PI * 2;
  const ease = { out: k => 1 - Math.pow(1 - k, 3), back: k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }, in: k => k * k };
  V.ease = ease;

  /* ═════════ 共用小工具 ═════════ */
  /* 固定種子的亂數(同一招每次長得一樣、不會抖) */
  V.seed = (s) => { let a = (s | 0) || 7; return () => { a = (a * 1664525 + 1013904223) | 0; return (a >>> 0) / 4294967296; }; };
  V.lk = () => ((V.q < 1 || (V.G && V.G.low)) ? 0.55 : 1);
  V.N = (n) => Math.max(1, Math.round(n * V.lk()));
  V.seq = (list) => list.forEach(([t, fn]) => (t <= 0 ? (() => { try { fn(); } catch (e) { console.warn('vfx', e); } })() : V.later(t, fn)));
  V.sig = () => (V._cur != null ? ArcVfxSig[V._cur] : null);

  /* 打擊停頓:怪物與敵彈慢下來一瞬間(主角不受影響),大招與爆擊用 */
  V.hitstop = (dur, k) => {
    const G = V.G;
    if (!G || G.bt > 0) return;
    G.bt = dur || 0.06; G.btK = k == null ? 0.85 : k;
  };
  V.kick = (s) => { const G = V.G; if (G) G.shake = Math.max(G.shake || 0, s); };

  /* GLSL 小雜訊 */
  const NOISE = `
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p){ return vn(p) * 0.6 + vn(p * 2.1 + 3.7) * 0.3 + vn(p * 4.3 + 1.3) * 0.1; }`;
  const VS_UV = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
  const ADD = () => ({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  /* 預乘混合:uOv=0 是純加亮(暗地板上發光),uOv=1 是蓋上去(亮地板上也看得到顏色)。
     主體用 0.5~0.75,讓輪廓在任何地板上都看得清楚,再由白芯負責「亮」。 */
  const pre = (mat, ov) => {
    mat.blending = THREE.CustomBlending;
    mat.blendEquation = THREE.AddEquation;
    mat.blendSrc = THREE.OneFactor;
    mat.blendDst = THREE.OneMinusSrcAlphaFactor;
    mat.uniforms.uOv = { value: ov };
    mat.fragmentShader = 'uniform float uOv;\n' + mat.fragmentShader.replace(/}\s*$/, '  gl_FragColor.a *= uOv;\n}');
    return mat;
  };

  /* ═════════ 實體零件(地刺、晶體、碎石):預先配好的 InstancedMesh ═════════ */
  const solidMat = (o) => new THREE.ShaderMaterial({
    uniforms: { uTip: { value: o.tip || 0 }, uRim: { value: o.rim == null ? 0.9 : o.rim } },
    vertexShader: `
      varying vec3 vN; varying vec3 vW; varying float vH; varying vec3 vC;
      void main(){
        mat4 im = mat4(1.0);
        #ifdef USE_INSTANCING
          im = instanceMatrix;
        #endif
        vC = vec3(1.0);
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #endif
        vec4 wp = modelMatrix * im * vec4(position, 1.0);
        vN = normalize(mat3(modelMatrix * im) * normal);
        vW = wp.xyz; vH = position.y;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTip; uniform float uRim;
      varying vec3 vN; varying vec3 vW; varying float vH; varying vec3 vC;
      void main(){
        vec3 n = normalize(vN);
        float d = max(dot(n, normalize(vec3(-0.45, 1.0, 0.55))), 0.0);
        vec3 vv = normalize(cameraPosition - vW);
        float fr = pow(1.0 - abs(dot(n, vv)), 2.4);
        vec3 hot = mix(vC, vec3(1.0), 0.55);
        vec3 col = vC * (0.32 + 0.78 * d) + hot * fr * uRim + hot * uTip * smoothstep(0.45, 1.0, vH) * 1.4;
        gl_FragColor = vec4(col, 1.0);
      }`
  });
  const flat = (g) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };
  const KINDS = {
    rock:  { n: 140, geo: () => flat(new THREE.IcosahedronGeometry(0.5, 0)), tip: 0 },
    spire: { n: 110, geo: () => { const g = new THREE.ConeGeometry(0.5, 1, 5, 1); g.translate(0, 0.5, 0); return flat(g); }, tip: 0.6 },
    shard: { n: 90, geo: () => { const g = new THREE.OctahedronGeometry(0.5, 0); g.scale(0.55, 1, 0.55); g.translate(0, 0.5, 0); return flat(g); }, tip: 0.8 },
    coin:  { n: 60, geo: () => { const g = new THREE.CylinderGeometry(0.5, 0.5, 0.14, 12); g.rotateX(Math.PI / 2); return flat(g); }, tip: 0, metal: 1 },
    slab:  { n: 40, geo: () => { const g = new THREE.BoxGeometry(1, 1, 0.2); g.translate(0, 0.5, 0); return flat(g); }, tip: 0.2 }
  };
  V.kitInit = function () {
    if (this._kit || !this.scene) return;
    const K = this._kit = { pools: {}, ribbons: [] };
    const m4 = new THREE.Matrix4().makeScale(0, 0, 0), white = new THREE.Color(1, 1, 1);
    for (const k in KINDS) {
      const D = KINDS[k];
      const geo = D.geo(); geo.userData.shared = true;
      const mat = solidMat({ tip: D.tip }); mat.userData.shared = true;
      const im = new THREE.InstancedMesh(geo, mat, D.n);
      for (let i = 0; i < D.n; i++) { im.setMatrixAt(i, m4); im.setColorAt(i, white); }
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.frustumCulled = false;
      im.renderOrder = 8;
      this.scene.add(im);
      K.pools[k] = { im, list: [], free: Array.from({ length: D.n }, (_, i) => D.n - 1 - i), dirty: false };
    }
  };
  V.kitReset = function () {
    const K = this._kit;
    if (!K) return;
    const m4 = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const k in K.pools) {
      const P = K.pools[k];
      P.list.forEach(s => { P.im.setMatrixAt(s.i, m4); P.free.push(s.i); });
      P.list = []; P.im.instanceMatrix.needsUpdate = true;
    }
  };
  /* 放一個實體零件。o:
     kind(rock/spire/shard/slab) x y z color
     mode 'grow':從地裡長出來(h 高、w 粗、t 長出來的秒數、hold 停留、sink 沉下去)
     mode 'phys':拋出去的碎塊(vx vy vz、size、spin、bounce)
     tilt(往外傾)、ang(朝向) */
  V.solid = function (o) {
    const K = this._kit;
    if (!K) return null;
    const P = K.pools[o.kind || 'rock'];
    if (!P || !P.free.length) return null;
    const s = Object.assign({ i: P.free.pop(), x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1,
      spin: 0, age: 0, life: 1, mode: 'phys', w: 0.4, h: 1.5, t: 0.12, hold: 0.4, sink: 0.3 }, o);
    s.ry = o.ang == null ? Math.random() * TAU : o.ang;
    if (s.mode === 'phys') { s.rx = Math.random() * TAU; s.rz = Math.random() * TAU; s.life = o.life || 0.9; }
    else s.life = s.t + s.hold + s.sink;
    P.im.setColorAt(s.i, new THREE.Color(o.color == null ? 0xbfae90 : o.color));
    P.im.instanceColor.needsUpdate = true;
    P.list.push(s);
    return s;
  };
  /* three.js 是用到才載入的,暫存物件等第一次更新時再建,載入時不能碰 THREE */
  let _m, _q, _e, _p, _s;
  V.kitUpdate = function (dt) {
    if (!_m) { _m = new THREE.Matrix4(); _q = new THREE.Quaternion(); _e = new THREE.Euler(); _p = new THREE.Vector3(); _s = new THREE.Vector3(); }
    const K = this._kit;
    if (!K) return;
    for (const k in K.pools) {
      const P = K.pools[k];
      if (!P.list.length && !P.dirty) continue;
      P.dirty = false;
      for (let j = P.list.length - 1; j >= 0; j--) {
        const s = P.list[j];
        s.age += dt;
        let sy = 1, sxz = 1, y = s.y;
        if (s.mode === 'grow') {
          const g = Math.min(1, s.age / s.t);
          sy = s.h * Math.max(0.001, ease.back(g));
          sxz = s.w * (0.6 + 0.4 * Math.min(1, g * 2));
          const sk = s.age - s.t - s.hold;
          if (sk > 0) { const kk = Math.min(1, sk / s.sink); y = s.y - s.h * kk * 1.05; sxz *= 1 - kk * 0.3; }
          if (s.track) { const p = s.track(); if (p) { s.x = p.x; s.z = p.z; } }
        } else {
          s.vy -= (s.grav == null ? 16 : s.grav) * dt;
          s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
          if (s.y < s.size * 0.3) { s.y = s.size * 0.3; s.vy = Math.abs(s.vy) * (s.bounce == null ? 0.3 : s.bounce); s.vx *= 0.6; s.vz *= 0.6; s.spin *= 0.6; }
          s.rx += s.spin * dt; s.rz += s.spin * 0.7 * dt;
          y = s.y;
          const left = s.life - s.age;
          sxz = sy = s.size * Math.min(1, left / 0.25);
        }
        if (s.age >= s.life) {
          P.im.setMatrixAt(s.i, _m.makeScale(0, 0, 0));
          P.free.push(s.i); P.list.splice(j, 1);
          P.dirty = true;
          continue;
        }
        _e.set(s.rx, s.ry, s.rz, 'YXZ');
        _q.setFromEuler(_e);
        _p.set(s.x, y, s.z);
        _s.set(sxz * s.sx, sy * s.sy, sxz * s.sz);
        P.im.setMatrixAt(s.i, _m.compose(_p, _q, _s));
      }
      P.im.instanceMatrix.needsUpdate = true;
    }
    for (let i = K.ribbons.length - 1; i >= 0; i--) if (K.ribbons[i].dead) K.ribbons.splice(i, 1);
  };

  /* 一圈地刺 / 一叢晶體從地面竄出,根部噴土 */
  V.spires = function (x, z, o) {
    o = o || {};
    const n = V.N(o.n || 6), R = o.r == null ? 0.6 : o.r, rnd = V.seed(o.seed || (x * 31 + z * 17) * 100);
    for (let i = 0; i < n; i++) {
      const a = (o.a0 || 0) + (o.ring ? i / n * TAU : rnd() * TAU), d = o.ring ? R : Math.sqrt(rnd()) * R;
      const px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
      const lean = (o.lean == null ? 0.35 : o.lean) * (o.ring ? 1 : d / Math.max(0.01, R)), ry = rnd() * TAU;
      const hh = (o.h || 1.4) * (0.7 + rnd() * 0.5), ww = (o.w || 0.42) * (0.75 + rnd() * 0.5);
      const go = () => V.solid({ kind: o.kind || 'spire', mode: 'grow', x: px, y: 0, z: pz, color: o.color,
        h: hh, w: ww, t: o.t || 0.1, hold: o.hold == null ? 0.45 : o.hold, sink: o.sink || 0.3,
        ang: ry, rx: Math.cos(a - ry) * lean, rz: -Math.sin(a - ry) * lean });
      if (o.stagger) V.later(i * o.stagger, go); else go();
    }
    if (o.dust !== false) V.burst(x, 0.25, z, { n: 6 * (o.dustK || 1), cell: 'smoke', color: o.dustColor || 0x7a6a58, speed: 1.6, up: 0.9, size: 0.8, size1: 1.5, life: 0.6, alpha: 0.45, blend: 1, grav: 0.3, drag: 2.5 });
  };
  /* 碎塊往外噴 */
  V.debris = function (x, y, z, o) {
    o = o || {};
    const n = V.N(o.n || 6);
    for (let i = 0; i < n; i++) {
      const a = (o.ang == null ? Math.random() * TAU : o.ang + (Math.random() - 0.5) * (o.spread || 1.2)), sp = (o.speed || 5) * (0.5 + Math.random() * 0.6);
      V.solid({ kind: o.kind || 'rock', mode: 'phys', x, y, z, color: o.color, size: (o.size || 0.22) * (0.6 + Math.random() * 0.8),
        vx: Math.sin(a) * sp, vy: (o.up == null ? 5 : o.up) * (0.5 + Math.random() * 0.7), vz: Math.cos(a) * sp,
        spin: (Math.random() - 0.5) * 16, life: (o.life || 0.9) * (0.8 + Math.random() * 0.4), grav: o.grav, bounce: o.bounce });
    }
  };

  /* ═════════ 發光的零件 ═════════ */
  /* 一束光(兩點之間,永遠面向鏡頭):雷射、射線、鎖鏈、光矛 */
  const beamMat = (c, h, o) => new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(c) }, uH: { value: new THREE.Color(h == null ? 0xffffff : h) }, uT: { value: 0 }, uF: { value: 1 },
      uL: { value: 1 }, uS: { value: o.scroll == null ? 6 : o.scroll }, uN: { value: o.noise == null ? 0.5 : o.noise }, uGrow: { value: 1 } },
    vertexShader: VS_UV,
    fragmentShader: NOISE + `
      uniform vec3 uC; uniform vec3 uH; uniform float uT; uniform float uF; uniform float uL; uniform float uS; uniform float uN; uniform float uGrow;
      varying vec2 vUv;
      void main(){
        if (vUv.x > uGrow) discard;
        float d = abs(vUv.y - 0.5) * 2.0;
        float n = fbm(vec2(vUv.x * uL * 1.4 - uT * uS, vUv.y * 2.5 + uT * 0.7));
        float core = smoothstep(0.3, 0.0, d);
        float body = smoothstep(1.0, 0.15, d) * mix(1.0, 0.35 + n, uN);
        float ends = smoothstep(0.0, 0.05, vUv.x) * smoothstep(uGrow, uGrow - 0.06, vUv.x);
        float a = clamp((core * 1.1 + body * 0.75) * ends * uF, 0.0, 1.0);
        gl_FragColor = vec4(mix(uC, uH, core) * a * 1.4, a);
      }`,
    ...ADD()
  });
  V.beam = function (x1, y1, z1, x2, y2, z2, o) {
    o = o || {};
    const mat = pre(beamMat(o.color == null ? 0xffffff : o.color, o.hot, o), o.ov == null ? 0.45 : o.ov);
    const m = new THREE.Mesh(this.plane(), mat);
    m.renderOrder = 24;
    const A = new THREE.Vector3(x1, y1, z1), B = new THREE.Vector3(x2, y2, z2);
    const len = A.distanceTo(B);
    mat.uniforms.uL.value = len;
    const w = o.w || 0.6, life = o.life || 0.4, grow = o.grow || 0;
    const set = () => {
      const cam = this.G && this.G.camera, mid = A.clone().add(B).multiplyScalar(0.5);
      const dir = B.clone().sub(A).normalize();
      const toC = cam ? cam.position.clone().sub(mid).normalize() : new THREE.Vector3(0, 1, 0);
      const side = toC.clone().cross(dir).normalize(), nrm = dir.clone().cross(side).normalize();
      m.matrixAutoUpdate = false;
      m.matrix.makeBasis(dir.clone().multiplyScalar(len), side.clone().multiplyScalar(w * m.userData.wk), nrm);
      m.matrix.setPosition(mid);
    };
    m.userData.wk = 1;
    const it = this.add(m, life, (k, dt, it) => {
      const el = it.max - it.life;
      mat.uniforms.uT.value += dt;
      mat.uniforms.uGrow.value = grow ? Math.min(1, el / grow) : 1;
      const out = o.fade == null ? 0.45 : o.fade;
      mat.uniforms.uF.value = (o.op == null ? 1 : o.op) * Math.min(1, it.life / (life * out));
      m.userData.wk = o.pulse ? 1 + Math.sin(el * 40) * 0.12 : (k > 1 - out ? 0.4 + 0.6 * it.life / (life * out) : 1);
      if (o.track) { const r = o.track(); if (r) { A.set(r[0], r[1], r[2]); B.set(r[3], r[4], r[5]); } }
      set();
    }, { mat });
    set();
    return it;
  };

  /* 往上的光牆 / 漩渦 / 光柱(圓筒,外表流動) */
  const wallMat = (c, h, o) => new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(c) }, uH: { value: new THREE.Color(h == null ? 0xffffff : h) }, uT: { value: 0 }, uF: { value: 1 },
      uRep: { value: o.rep || 6 }, uTw: { value: o.twist || 0 }, uS: { value: o.scroll == null ? 2 : o.scroll }, uPow: { value: o.pow || 1.6 }, uBand: { value: o.bands || 0 } },
    vertexShader: VS_UV,
    fragmentShader: NOISE + `
      uniform vec3 uC; uniform vec3 uH; uniform float uT; uniform float uF; uniform float uRep; uniform float uTw; uniform float uS; uniform float uPow; uniform float uBand;
      varying vec2 vUv;
      void main(){
        float v = vUv.y;
        float n = fbm(vec2(vUv.x * uRep + v * uTw, v * 2.2 - uT * uS));
        float fade = pow(1.0 - v, uPow);
        float streak = mix(1.0, 0.5 + 0.5 * sin((vUv.x * uRep + v * uTw) * 6.2831 + uT * 3.0), step(0.5, uBand));
        float a = clamp(fade * (0.35 + 0.9 * n) * streak * uF, 0.0, 1.0);
        float hot = pow(1.0 - v, 9.0) * 0.8 + smoothstep(0.7, 0.95, n) * 0.35;
        gl_FragColor = vec4(mix(uC, uH, clamp(hot, 0.0, 1.0)) * a * 1.1, a);
      }`,
    ...ADD()
  });
  const cyl = {};
  const cylGeo = (top) => {
    const key = top.toFixed(2);
    if (!cyl[key]) { const g = new THREE.CylinderGeometry(top, 1, 1, 36, 1, true); g.translate(0, 0.5, 0); g.userData.shared = true; cyl[key] = g; }
    return cyl[key];
  };
  /* o: r0 r1(半徑從 r0 長到 r1)h top(頂部半徑比例,>1 往外開的漏斗)color hot life spin twist scroll rep pow bands follow track */
  V.wall = function (x, z, o) {
    o = o || {};
    const mat = pre(wallMat(o.color == null ? 0xffffff : o.color, o.hot, o), o.ov == null ? 0.65 : o.ov);
    const m = new THREE.Mesh(cylGeo(o.top == null ? 1 : o.top), mat);
    m.position.set(x, o.y || 0, z);
    m.renderOrder = 21;
    const life = o.life || 0.5, r0 = o.r0 == null ? 0.2 : o.r0, r1 = o.r1 == null ? 2 : o.r1, h = o.h || 1.2;
    const G = this.G;
    return this.add(m, life, (k, dt, it) => {
      mat.uniforms.uT.value += dt;
      const e = (o.ease || ease.out)(Math.min(1, k / (o.grow || 1)));
      const r = r0 + (r1 - r0) * e;
      const hk = o.rise ? Math.min(1, k / o.rise) : 1;
      m.scale.set(r, h * hk * (o.hShrink ? 1 - k * 0.6 : 1), r);
      const inK = o.fin ? Math.min(1, (it.max - it.life) / o.fin) : 1;
      mat.uniforms.uF.value = (o.op == null ? 1 : o.op) * inK * Math.min(1, it.life / (life * (o.fade == null ? 0.6 : o.fade)));
      m.rotation.y += (o.spin || 0) * dt;
      if (o.follow && G) m.position.set(G.p.x, m.position.y, G.p.z);
      if (o.track) { const p = o.track(); if (p) m.position.set(p.x, m.position.y, p.z); }
    }, { mat });
  };

  /* 往外脹的光球殼(爆炸的「體積感」) */
  let _sph = null;
  const novaMat = (c, h) => new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(c) }, uH: { value: new THREE.Color(h == null ? 0xffffff : h) }, uF: { value: 1 }, uT: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vW; varying vec3 vP;
      void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vN = normalize(mat3(modelMatrix) * normal); vW = wp.xyz; vP = position; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: NOISE + `uniform vec3 uC; uniform vec3 uH; uniform float uF; uniform float uT; varying vec3 vN; varying vec3 vW; varying vec3 vP;
      void main(){
        float fr = 1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW)));
        float n = fbm(vP.xz * 3.0 + vP.y * 2.0 + uT * 2.0);
        float a = clamp((pow(fr, 2.2) * 0.85 + 0.04) * (0.6 + 0.6 * n) * uF, 0.0, 1.0);
        gl_FragColor = vec4(mix(uC, uH, pow(fr, 6.0) * 0.6) * a * 1.05, a);
      }`,
    ...ADD()
  });
  V.nova = function (x, y, z, o) {
    o = o || {};
    if (!_sph) { _sph = new THREE.SphereGeometry(1, 28, 18); _sph.userData.shared = true; }
    const mat = pre(novaMat(o.color == null ? 0xffffff : o.color, o.hot), o.ov == null ? 0.55 : o.ov);
    const m = new THREE.Mesh(_sph, mat);
    m.position.set(x, y, z);
    m.renderOrder = 23;
    const r = o.r || 2, life = o.life || 0.4, flatY = o.flatY == null ? 0.6 : o.flatY;
    return this.add(m, life, (k, dt) => {
      mat.uniforms.uT.value += dt;
      const e = ease.out(k), rr = (o.r0 || 0.2) + (r - (o.r0 || 0.2)) * e;
      m.scale.set(rr, rr * flatY, rr);
      mat.uniforms.uF.value = (o.op == null ? 1 : o.op) * (1 - k * k);
    }, { mat });
  };

  /* ═════════ 地上的預告 / 痕跡 ═════════ */
  /* 預告:圓、直線、扇形。從起點往外「填滿」,填滿那一刻就是打下去的時候。
     o: shape('circle'|'line'|'cone') r len w ang arc color dur(填滿時間) hold(填滿後再亮多久) track */
  const teleMat = (c, shape, arc) => new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(c) }, uP: { value: 0 }, uF: { value: 1 }, uFlash: { value: 0 }, uArc: { value: arc || 0.6 }, uT: { value: 0 } },
    vertexShader: VS_UV,
    fragmentShader: `
      uniform vec3 uC; uniform float uP; uniform float uF; uniform float uFlash; uniform float uArc; uniform float uT;
      varying vec2 vUv;
      void main(){
        float mask, edge, r;
        ${shape === 'line' ? `
          r = vUv.y; float u = abs(vUv.x - 0.5) * 2.0;
          mask = step(u, 1.0);
          edge = smoothstep(0.86, 1.0, u) + smoothstep(0.04, 0.0, abs(r - 0.995)) * 0.0;` : shape === 'cone' ? `
          vec2 p = vUv * 2.0 - 1.0; r = length(p); float ang = abs(atan(p.x, p.y));
          mask = step(r, 1.0) * step(ang, uArc);
          edge = smoothstep(0.05, 0.0, abs(r - 0.975)) + smoothstep(0.035, 0.0, abs(ang - uArc + 0.02)) * step(0.08, r);` : `
          vec2 p = vUv * 2.0 - 1.0; r = length(p);
          mask = step(r, 1.0);
          edge = smoothstep(0.06, 0.0, abs(r - 0.96));`}
        float fill = step(r, uP) * 0.16;
        float front = smoothstep(0.09, 0.0, abs(r - uP)) * step(r, 1.0) * 0.9 * step(uP, 0.999);
        float a = mask * (edge * 0.8 + fill + front * 0.8 + uFlash * 0.3) * uF;
        vec3 col = mix(uC, vec3(1.0), clamp(front * 0.45 + uFlash * 0.25, 0.0, 1.0));
        gl_FragColor = vec4(col * a, clamp(a, 0.0, 1.0));
      }`,
    ...ADD()
  });
  V.tele = function (x, z, o) {
    o = o || {};
    const shape = o.shape || 'circle';
    const mat = pre(teleMat(o.color == null ? 0xffffff : o.color, shape, o.arc), o.ov == null ? 0.6 : o.ov);
    const geo = shape === 'line' ? (this._lineGeo || (this._lineGeo = (() => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.5, 0); g.userData.shared = true; return g; })())) : this.plane();
    const m = new THREE.Mesh(geo, mat);
    m.rotation.order = 'YXZ';
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, o.y == null ? 0.065 : o.y, z);
    m.renderOrder = 7;
    if (shape === 'line') { m.rotation.y = o.ang || 0; m.rotation.z = Math.PI; m.scale.set(o.w || 1, o.len || 6, 1); }
    else if (shape === 'cone') { m.rotation.y = o.ang || 0; m.rotation.z = Math.PI; m.scale.setScalar((o.r || 4) * 2); }
    else m.scale.setScalar((o.r || 2) * 2);
    const dur = o.dur || 0.12, hold = o.hold == null ? 0.18 : o.hold, life = dur + hold;
    return this.add(m, life, (k, dt, it) => {
      const el = it.max - it.life;
      mat.uniforms.uT.value += dt;
      mat.uniforms.uP.value = Math.min(1, el / dur);
      mat.uniforms.uFlash.value = el >= dur ? Math.max(0, 1 - (el - dur) / Math.max(0.05, hold * 0.6)) : 0;
      mat.uniforms.uF.value = (o.op == null ? 1 : o.op) * Math.min(1, it.life / Math.max(0.05, hold * 0.7));
      if (o.track) { const p = o.track(); if (p) m.position.set(p.x, m.position.y, p.z); }
    }, { mat });
  };

  /* 自己畫的地面貼圖 */
  const tex = {};
  V.ktex = function (name) {
    if (tex[name]) return tex[name];
    const S = 128, c = this.canvas(S), g = c.getContext('2d'), R = S / 2, rnd = V.seed(name.length * 97 + 13);
    g.translate(R, R);
    if (name === 'scorch') {
      for (let i = 0; i < 26; i++) {
        const a = rnd() * TAU, d = rnd() * R * 0.55, r = R * (0.18 + rnd() * 0.3);
        const gr = g.createRadialGradient(Math.sin(a) * d, Math.cos(a) * d, 0, Math.sin(a) * d, Math.cos(a) * d, r);
        gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(Math.sin(a) * d, Math.cos(a) * d, r, 0, TAU); g.fill();
      }
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        let a = rnd() * TAU, x = 0, y = 0; g.beginPath(); g.moveTo(0, 0);
        for (let s = 0; s < 5; s++) { a += (rnd() - 0.5) * 0.9; x += Math.sin(a) * R * 0.14; y += Math.cos(a) * R * 0.14; g.lineTo(x, y); }
        g.stroke();
      }
    } else if (name === 'rays') {
      for (let i = 0; i < 18; i++) {
        const a = i / 18 * TAU + rnd() * 0.2, w = 0.04 + rnd() * 0.07, L = R * (0.6 + rnd() * 0.4);
        const gr = g.createLinearGradient(0, 0, Math.sin(a) * L, Math.cos(a) * L);
        gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0);
        g.lineTo(Math.sin(a - w) * L, Math.cos(a - w) * L); g.lineTo(Math.sin(a + w) * L, Math.cos(a + w) * L); g.closePath(); g.fill();
      }
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.35);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(-R, -R, S, S);
    } else if (name === 'frost') {
      g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineCap = 'round';
      const branch = (x, y, a, L, w, dep) => {
        if (dep > 3 || L < 3) return;
        const x2 = x + Math.sin(a) * L, y2 = y + Math.cos(a) * L;
        g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
        for (let i = 1; i <= 3; i++) {
          const t = i / 4, bx = x + (x2 - x) * t, by = y + (y2 - y) * t;
          branch(bx, by, a + 0.9, L * 0.35, w * 0.6, dep + 1); branch(bx, by, a - 0.9, L * 0.35, w * 0.6, dep + 1);
        }
      };
      for (let i = 0; i < 6; i++) branch(0, 0, i / 6 * TAU, R * 0.85, 3, 0);
    } else if (name === 'swirl') {
      g.lineCap = 'round';
      for (let arm = 0; arm < 4; arm++) {
        g.beginPath();
        for (let s = 0; s <= 60; s++) { const t = s / 60, a = arm / 4 * TAU + t * 4.2, r = t * R * 0.95; g.lineTo(Math.sin(a) * r, Math.cos(a) * r); }
        g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 5; g.stroke();
      }
    } else if (name === 'cracks') {
      g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        let a = i / 8 * TAU + rnd() * 0.4, x = 0, y = 0;
        g.beginPath(); g.moveTo(0, 0);
        for (let s = 0; s < 7; s++) { a += (rnd() - 0.5) * 0.8; x += Math.sin(a) * R * 0.13; y += Math.cos(a) * R * 0.13; g.lineWidth = 4 - s * 0.5; g.lineTo(x, y); }
        g.stroke();
      }
    } else if (name === 'hexgrid') {
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 2;
      const s = 12;
      for (let yy = -R; yy < R; yy += s * 1.5) for (let xx = -R; xx < R; xx += s * 1.732) {
        const ox = xx + ((Math.round(yy / (s * 1.5)) & 1) ? s * 0.866 : 0);
        if (Math.hypot(ox, yy) > R * 0.92) continue;
        g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * TAU; g.lineTo(ox + Math.sin(a) * s * 0.9, yy + Math.cos(a) * s * 0.9); } g.stroke();
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    tex[name] = t;
    return t;
  };
  /* 留在地上的痕跡(焦痕、霜花、裂縫):o: map(名字) r color life alpha normal(深色,用一般混合) rot grow */
  V.mark = function (x, z, o) {
    o = o || {};
    const mat = this.basic(this.ktex(o.map || 'scorch'), o.color == null ? 0xffffff : o.color, o.normal ? { blending: THREE.NormalBlending } : null);
    const m = new THREE.Mesh(this.plane(), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = o.rot == null ? Math.random() * TAU : o.rot;
    m.position.set(x, o.y == null ? 0.055 : o.y, z);
    m.renderOrder = 5;
    const r = o.r || 1, a0 = o.alpha == null ? 0.8 : o.alpha, life = o.life || 2;
    m.scale.setScalar(r * 2);
    return this.add(m, life, (k, dt, it) => {
      const el = it.max - it.life;
      // grow 正數:從 0.4 倍長到原大;負數:從原大往內收到 0.4 倍(舊寫法負數會算出巨大比例)
      const g = o.grow ? Math.min(1, el / Math.abs(o.grow)) : 1;
      m.scale.setScalar(r * 2 * (0.4 + 0.6 * (o.grow < 0 ? 1 - ease.out(g) : ease.out(g))));
      mat.opacity = a0 * Math.min(1, it.life / (life * 0.5)) * (o.fin ? Math.min(1, el / o.fin) : 1);
      if (o.spin) m.rotation.z += o.spin * dt;
      if (o.track) { const p = o.track(); if (p) m.position.set(p.x, m.position.y, p.z); }
    });
  };

  /* 放射狀的光芒(大爆炸那一下的「亮」) */
  V.rays = function (x, y, z, o) {
    o = o || {};
    const mat = new THREE.SpriteMaterial({ map: this.ktex('rays'), color: o.color == null ? 0xffffff : o.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const s = new THREE.Sprite(mat);
    s.position.set(x, y, z);
    s.renderOrder = 26;
    const sz = o.size || 4, life = o.life || 0.35, spin = o.spin == null ? 1.2 : o.spin;
    mat.rotation = Math.random() * TAU;
    return this.add(s, life, (k, dt) => {
      s.scale.setScalar(sz * (0.35 + 0.65 * ease.out(Math.min(1, k * 2.2))));
      mat.opacity = (o.op == null ? 1 : o.op) * (1 - k);
      mat.rotation += spin * dt;
    }, { mat });
  };

  /* 聚氣:粒子從四周往中心收(預備那一拍) */
  V.gather = function (x, y, z, o) {
    o = o || {};
    const n = o.n || 14, r = o.r || 1.6, dur = o.dur || 0.16;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, h = (Math.random() - 0.3) * (o.h || 0.8), d = r * (0.7 + Math.random() * 0.4);
      const sx = Math.sin(a) * d, sz = Math.cos(a) * d;
      this.emit({ x: x + sx, y: y + h, z: z + sz, vx: -sx / dur, vy: -h / dur, vz: -sz / dur, life: dur, cell: o.cell || 'spark', stretch: o.cell == null || o.cell === 'spark',
        color: o.c0 == null ? 0xffffff : o.c0, color1: o.color, size: o.size || 0.35, size1: (o.size || 0.35) * 0.4, alpha: 0.9, fadeIn: 0.3 });
    }
    if (o.core !== false) this.emit({ x, y, z, cell: 'glow', color: o.color, size: 0.4, size1: o.coreSize || 1.6, life: dur, alpha: 0.8, fadeIn: 0.6 });
  };

  /* 拖尾光帶:跟著一個會動的東西(子彈、衝刺的人、隕石)
     o: track()→{x,y,z} 或 null(結束)color hot w n(節數)life(主體結束後尾巴收掉的時間) */
  const ribbonMat = (c, h) => new THREE.ShaderMaterial({
    uniforms: { uC: { value: new THREE.Color(c) }, uH: { value: new THREE.Color(h == null ? 0xffffff : h) }, uF: { value: 1 }, uT: { value: 0 } },
    vertexShader: VS_UV,
    fragmentShader: NOISE + `uniform vec3 uC; uniform vec3 uH; uniform float uF; uniform float uT; varying vec2 vUv;
      void main(){
        float d = abs(vUv.y - 0.5) * 2.0;
        float u = vUv.x;
        float n = vn(vec2(u * 8.0 - uT * 9.0, vUv.y * 3.0));
        float core = smoothstep(0.35, 0.0, d) * u;
        float a = clamp(smoothstep(1.0, 0.0, d) * pow(u, 1.3) * (0.55 + 0.6 * n) * uF + core * uF, 0.0, 1.0);
        gl_FragColor = vec4(mix(uC, uH, clamp(core * 1.2, 0.0, 1.0)) * a * 1.4, a);
      }`,
    ...ADD()
  });
  V.ribbon = function (o) {
    const n = o.n || 14, pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx = [];
    for (let i = 0; i < n; i++) {
      uv[i * 4] = i / (n - 1); uv[i * 4 + 1] = 0; uv[i * 4 + 2] = i / (n - 1); uv[i * 4 + 3] = 1;
      if (i < n - 1) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    const mat = pre(ribbonMat(o.color == null ? 0xffffff : o.color, o.hot), o.ov == null ? 0.6 : o.ov);
    const m = new THREE.Mesh(geo, mat);
    m.frustumCulled = false;
    m.renderOrder = 22;
    const hist = [];
    const first = o.track();
    if (!first) return null;
    for (let i = 0; i < n; i++) hist.push({ x: first.x, y: first.y, z: first.z });
    let ended = false, endT = 0;
    const w = o.w || 0.5, every = o.every || 0.016;
    let acc = 0;
    const tmp = new THREE.Vector3(), cp = new THREE.Vector3();
    return this.add(m, 60, (k, dt, it) => {
      mat.uniforms.uT.value += dt;
      const p = ended ? null : o.track();
      if (!p && !ended) { ended = true; endT = o.life || 0.25; }
      acc += dt;
      if (acc >= every) {
        acc = 0;
        hist.shift();
        const last = hist[hist.length - 1];
        hist.push(p ? { x: p.x, y: p.y, z: p.z } : { x: last.x, y: last.y, z: last.z });
      } else if (p) { const last = hist[hist.length - 1]; last.x = p.x; last.y = p.y; last.z = p.z; }
      if (ended) {
        endT -= dt;
        mat.uniforms.uF.value = Math.max(0, endT / (o.life || 0.25));
        if (endT <= 0) it.dead = true;
      }
      const cam = this.G && this.G.camera;
      if (cam) cp.copy(cam.position);
      for (let i = 0; i < n; i++) {
        const a = hist[Math.max(0, i - 1)], b = hist[Math.min(n - 1, i + 1)], h = hist[i];
        tmp.set(b.x - a.x, b.y - a.y, b.z - a.z);
        const dir = tmp.lengthSq() > 1e-8 ? tmp.normalize() : tmp.set(0, 0, 1);
        const vx = cp.x - h.x, vy = cp.y - h.y, vz = cp.z - h.z;
        let sx = dir.y * vz - dir.z * vy, sy = dir.z * vx - dir.x * vz, sz = dir.x * vy - dir.y * vx;
        const L = Math.hypot(sx, sy, sz) || 1, ww = w * (o.taper === false ? 1 : i / (n - 1)) / L;
        sx *= ww; sy *= ww; sz *= ww;
        pos[i * 6] = h.x - sx; pos[i * 6 + 1] = h.y - sy; pos[i * 6 + 2] = h.z - sz;
        pos[i * 6 + 3] = h.x + sx; pos[i * 6 + 4] = h.y + sy; pos[i * 6 + 5] = h.z + sz;
      }
      geo.attributes.position.needsUpdate = true;
    }, { mat });
  };

  /* 從天而降的東西(隕石、冰雹、金幣、光矛):t 秒後落在 (x, z) 呼叫 o.land()
     o: h(高度)lean(斜著落下的水平距離)ang(從哪個方向來)size color hot kind(帶一顆實體)trail(拖尾寬) */
  V.meteor = function (x, z, t, o) {
    o = o || {};
    const h = o.h || 8, lean = o.lean == null ? 2.5 : o.lean, ang = o.ang == null ? Math.PI * 0.8 : o.ang;
    const sx = x + Math.sin(ang) * lean, sz = z + Math.cos(ang) * lean;
    const S = { x: sx, y: h, z: sz, done: false };
    const holder = new THREE.Group();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex('glow'), color: o.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar((o.size || 0.6) * 3);
    const core = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex('glow'), color: o.hot == null ? 0xffffff : o.hot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    core.scale.setScalar((o.size || 0.6) * 1.2);
    holder.add(glow); holder.add(core);
    holder.renderOrder = 25;
    let rock = null;
    if (o.kind) rock = this.solid({ kind: o.kind, mode: 'phys', x: sx, y: h, z: sz, size: o.size || 0.6, grav: 0, color: o.rockColor || o.color, spin: 6, life: t + 0.02 });
    if (o.trail !== false) this.ribbon({ track: () => S.done ? null : S, color: o.color, hot: o.hot, w: o.trail || (o.size || 0.6) * 1.1, n: 12, life: 0.2 });
    this.add(holder, t, (k, dt, it) => {
      const kk = ease.in(k);
      S.x = sx + (x - sx) * kk; S.y = h + (0.4 - h) * kk; S.z = sz + (z - sz) * kk;
      holder.position.set(S.x, S.y, S.z);
      if (rock) { rock.x = S.x; rock.y = S.y; rock.z = S.z; rock.vx = rock.vy = rock.vz = 0; }
      if (o.sparkle && Math.random() < 0.6) this.emit({ x: S.x, y: S.y, z: S.z, vx: (Math.random() - 0.5), vy: 1, vz: (Math.random() - 0.5), cell: o.sparkle, color: o.hot == null ? 0xffffff : o.hot, color1: o.color, size: 0.35, life: 0.35 });
    }, { end: () => { S.done = true; if (o.land) { try { o.land(); } catch (e) { console.warn('vfx', e); } } } });
  };

  /* 子彈換裝:藏掉共用的光球,換成這一招自己的樣子
     o: color hot core(白芯大小)halo(外光大小)model({kind, size, len}實體模型,朝飛行方向)
        ribbon({w, color}拖尾光帶)spin trail(fn(b, dt))end(fn(b))flare(保留星芒) */
  V.orb = function (b, o) {
    o = o || {};
    if (!b || !b.mesh || b._kit) return;
    b._kit = true;
    b.mesh.children.forEach(c => { if (c !== b._flare || !o.flare) c.visible = false; });
    const s = b.size || 0.8, add = (map, color, sz) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex(map), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.scale.setScalar(sz);
      b.mesh.add(sp);
      return sp;
    };
    if (o.halo !== 0) {
      b._halo = add('glow', o.color == null ? b.color : o.color, s * (o.halo || 1.9));
      if (!o.haloAdd) { b._halo.material.blending = THREE.NormalBlending; b._halo.material.opacity = 0.9; }
    }
    if (o.core !== 0) b._core = add('glow', o.hot == null ? 0xffffff : o.hot, s * (o.core || 0.7));
    if (o.model) {
      const P = this._kit && this._kit.pools[o.model.kind || 'shard'];
      if (P) {
        const sd = this.solid({ kind: o.model.kind || 'shard', mode: 'phys', x: b.x, y: 0.8, z: b.z, size: 1, grav: 0, color: o.model.color == null ? b.color : o.model.color, life: 99 });
        if (sd) {
          sd.size = o.model.size || s * 0.5;
          b._solid = sd;
          sd.sx = sd.sz = o.model.w || 0.7; sd.sy = o.model.len || 1.8;
        }
      }
    }
    if (o.ribbon) this.ribbon({ track: () => (b.dead ? null : { x: b.x, y: 0.8, z: b.z }), color: o.ribbon.color == null ? b.color : o.ribbon.color, hot: o.hot, w: (o.ribbon.w || 0.45) * s, n: o.ribbon.n || 14, life: 0.22 });
    const t0 = this.G ? this.G.time : 0;
    b.vfxTrail = (bb, dt) => {
      if (b._solid) {
        const sd = b._solid, ang = Math.atan2(b.vx, b.vz);
        sd.x = b.x; sd.y = 0.8; sd.z = b.z; sd.age = 0; sd.vx = sd.vy = sd.vz = 0;
        sd.rx = Math.PI / 2; sd.ry = ang; sd.rz = 0;
      }
      if (b._halo && o.pulse) b._halo.scale.setScalar(s * (o.halo || 1.9) * (1 + Math.sin(((this.G ? this.G.time : 0) - t0) * o.pulse) * 0.15));
      if (o.trail) o.trail(bb, dt);
    };
    b.vfxEnd = (bb) => {
      if (b._solid) { b._solid.life = 0; }
      if (o.end) o.end(bb);
    };
  };

  /* ═════════ 把共用的那一層換成這一招的招牌 ═════════ */
  const base = {
    castMark: V.castMark, shock: V.shock, puff: V.puff, hit: V.hit, bullet: V.bullet,
    zoneLook: V.zoneLook, zoneTick: V.zoneTick, slash: V.slash, spike: V.spike, zap: V.zap, init: V.init, reset: V.reset, update: V.update, trail: V.trail, bulletEnd: V.bulletEnd
  };
  /* 卡牌 id → 那張牌的 fx(命中時找招牌用) */
  let cardFx = null;
  const fxOfCard = (id) => {
    if (!id) return null;
    if (!cardFx) {
      cardFx = {};
      const add = (list) => (list || []).forEach(c => { if (c && c.id && c.fx) cardFx[c.id] = c.fx; });
      if (typeof ARC_RUNES !== 'undefined') add(ARC_RUNES);
      if (typeof ARC_RUNE_COMBOS !== 'undefined') add(ARC_RUNE_COMBOS);
      if (typeof ARC_DECKS !== 'undefined') for (const k in ARC_DECKS) { add(ARC_DECKS[k].cards); add(ARC_DECKS[k].combos); }
    }
    const fx = cardFx[id] || null;
    return fx && fx !== id && (ArcVfxSig[id] || (typeof ArcVfxSkill !== 'undefined' && ArcVfxSkill[id])) ? id : fx;
  };
  V.fxOfCard = fxOfCard;
  /* 好幾張牌共用同一個 fx(星座、三合局…)時,特效用牌自己的 id 當記號,各張長得不一樣 */
  V.keyOf = (def) => {
    if (!def) return null;
    const id = def.id;
    return id && id !== def.fx && (ArcVfxSig[id] || (typeof ArcVfxSkill !== 'undefined' && ArcVfxSkill[id])) ? id : def.fx;
  };
  /* 招牌裡要用「共用版」的斬擊、閃電時用這些(直接叫 V.slash 會又回到招牌,無限迴圈) */
  V.slashBase = (o) => base.slash.call(V, o);
  V.zapBase = (x1, y1, z1, x2, y2, z2, color, o) => base.zap.call(V, x1, y1, z1, x2, y2, z2, color, o);
  const relicCtx = () => V.G && V.G._inRelic;

  Object.assign(V, {
    init(G) { base.init.call(this, G); this._kit = null; this.kitInit(); },
    reset() { base.reset.call(this); this.kitReset(); },
    update(dt) { base.update.call(this, dt); this.kitUpdate(dt); },

    castMark(G, ctx) {
      const fx = ctx && V.keyOf(ctx.def), S = fx && ArcVfxSig[fx];
      if (!S || S.keepMark) return base.castMark.call(this, G, ctx);
      /* 有招牌的招:不放共用法陣,只留大招的打光(各招自己做預備與預告) */
      if (ctx.def.ult) this.light(G.p.x, G.p.z, S.ultLight || 0xffe0a0, 1.8, 0.8);
    },
    shock(x, z, r, color, o) {
      const S = !relicCtx() && this.sig();
      if (!S) return base.shock.call(this, x, z, r, color, o);
      if (S.shock) return S.shock(x, z, r, color);
      if (S.shock === false) return;
      /* 預設:只留一圈細的範圍提示,讓招牌本身說話 */
      this.decal(x, z, { tex: 'ring', r, r0: r * 0.6, color, life: 0.3, alpha: 0.55 });
    },
    puff(x, z, color, size) {
      const S = !relicCtx() && this.sig();
      if (!S) return base.puff.call(this, x, z, color, size);
      if (S.puff) return S.puff(x, z, color, size);
    },
    spike(x, z, color) {
      const S = !relicCtx() && this.sig();
      if (!S || !S.spike) return base.spike.call(this, x, z, color);
      S.spike(x, z, color);
      return true;
    },
    zap(x1, y1, z1, x2, y2, z2, color, o) {
      const S = !relicCtx() && this.sig();
      if (S && S.zap) return S.zap(x1, y1, z1, x2, y2, z2, color, o);
      return base.zap.call(this, x1, y1, z1, x2, y2, z2, color, o);
    },
    slash(o) {
      const S = !relicCtx() && this.sig();
      if (S && S.slash) return S.slash(o);
      if (S && S.slash === false) return;
      return base.slash.call(this, o);
    },
    hit(e, info) {
      if (info && info.src !== 'relic') {
        const fx = this._cur != null ? this._cur : fxOfCard(info.card), S = fx != null && ArcVfxSig[fx];
        if (S && S.hit) {
          if (++this._frameHits > 10) return;
          S.hit(e, info);
          if (info.crit) {
            this.flash(e.x, 0.9, e.z, 0xffffff, 2.4, 0.16, 'flare');
            this.rays(e.x, 0.9, e.z, { size: 2.6, life: 0.22, color: S.critColor || 0xffffff });
          }
          return;
        }
      }
      return base.hit.call(this, e, info);
    },
    bullet(b) {
      base.bullet.call(this, b);
      const S = b.src === 'card' && b.cx != null && ArcVfxSig[b.cx];
      if (S && S.orb) this.orb(b, typeof S.orb === 'function' ? S.orb(b) : S.orb);
    },
    zoneLook(z) {
      const S = z.cx != null && !z.relic && ArcVfxSig[z.cx];
      if (S && S.zone && S.zone.circle === false) {
        if (S.zone.init) this.later(0, () => S.zone.init(z));
        const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
        mat.visible = false;
        return mat;
      }
      const mat = base.zoneLook.call(this, z);
      if (S && S.zone && S.zone.op != null) mat.userData.op = S.zone.op;
      if (S && S.zone && S.zone.init) this.later(0, () => S.zone.init(z));
      return mat;
    },
    zoneTick(z, dt) {
      const S = z.cx != null && !z.relic && ArcVfxSig[z.cx];
      if (!S || !S.zone) return base.zoneTick.call(this, z, dt);
      if (z.vfxTick) z.vfxTick(z, dt);
      const m = z.mesh && z.mesh.material;
      if (m && m.uniforms) {
        m.uniforms.uT.value += dt;
        m.uniforms.uRev.value = Math.min(1, (this.G.time - z.t0) / 0.3);
        m.uniforms.uOp.value = m.opacity * (m.userData.op == null ? 1 : m.userData.op);
      }
      if (S.zone.tick) S.zone.tick(z, dt);
    }
  });
  ['castMark', 'hit', 'bullet', 'zoneTick', 'spike', 'update', 'puff', 'shock', 'zap', 'kitUpdate', 'zoneLook', 'slash'].forEach(k => {
    const f = V[k];
    V[k] = function () {
      try { return f.apply(this, arguments); }
      catch (e) {
        if (!this._warnedKit) { this._warnedKit = true; console.warn('vfx kit', k, e); }
        if (k === 'zoneLook') return base.zoneLook.apply(this, arguments);
      }
    };
  });
})();

/* ═════════ 遺物發動(3.18.3,使用者 12/22:「遺物效果觸發畫面上不太明顯」) ═════════
   以前只有右上角那一小格圖示閃一下、頭上 13px 的小字,戰鬥中幾乎看不到。
   現在在主角腳下做一次「遺物光環」:稀有度顏色的光環往外擴、一圈光點往上竄、頭上亮一顆 ✦、
   一下放射光;幻彩多一圈別的顏色。只在 ArcUI.relicPing 飄名字的那一次做(同一件 3 秒一次、
   全部合計 0.6 秒一個),所以不會洗版。只改長相,不碰判定。
   V.relicSpark:同一件 0.5 秒內第二次以後(只閃圖示那幾次)在主角身上冒幾顆小光點。 */
const ARC_RELIC_FX_COLOR = { 1: 0xe6a464, 2: 0xd6e6ff, 3: 0xffd060, 4: 0xd7a2ff };
(() => {
  const V = ArcVfx;
  V.relicBurst = function (tier) {
    const G = this.G;
    if (!G || !G.p || !this.P) return;
    const c = ARC_RELIC_FX_COLOR[tier] || ARC_RELIC_FX_COLOR[3];
    const x = G.p.x, z = G.p.z, big = tier >= 3;
    const follow = () => G.p;
    /* 腳下:亮環往外擴 + 淡淡的底盤 */
    this.decal(x, z, { tex: 'ring', r: big ? 2.2 : 1.8, r0: 0.3, color: c, life: 0.6, alpha: 1, track: follow });
    this.decal(x, z, { tex: 'disc', r: 1.2, r0: 0.4, color: c, life: 0.45, alpha: 0.35, track: follow });
    if (tier === 4) this.decal(x, z, { tex: 'ring', r: 2.8, r0: 0.6, color: 0x7fe0f0, life: 0.75, alpha: 0.8, track: follow });
    /* 一圈光點往上竄 */
    const n = this.N ? this.N(big ? 18 : 12) : 12;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, r = 0.55;
      this.emit({ x: x + Math.sin(a) * r, y: 0.15, z: z + Math.cos(a) * r,
        vx: Math.sin(a) * 0.6, vy: 3 + Math.random() * 1.6, vz: Math.cos(a) * 0.6,
        cell: 'spark', stretch: true, color: 0xffffff, color1: tier === 4 && i % 2 ? 0x7fe0f0 : c,
        size: 0.42, size1: 0.12, life: 0.55, drag: 1.5 });
    }
    /* 頭上一顆 ✦ 跟著主角往上飄,再一下放射光 */
    this.glyph(x, 1.7, z, '✦', c, { size: big ? 1.5 : 1.2, life: 0.9, rise: 0.9, track: follow });
    if (this.rays) this.rays(x, 1.2, z, { color: c, size: big ? 3.6 : 2.8, life: 0.4, op: 0.8 });
    this.flash(x, 1.0, z, c, big ? 2.6 : 2, 0.3);
    if (this.light) this.light(x, z, c, big ? 2.6 : 1.8, 0.35);
  };
  V.relicSpark = function (tier) {
    const G = this.G;
    if (!G || !G.p || !this.P) return;
    const c = ARC_RELIC_FX_COLOR[tier] || ARC_RELIC_FX_COLOR[3];
    this.burst(G.p.x, 1.1, G.p.z, { n: this.N ? this.N(6) : 6, cell: 'twinkle', color: 0xffffff, color1: c,
      size: 0.35, size1: 0.1, speed: 1.6, up: 1, life: 0.45 });
  };
})();
