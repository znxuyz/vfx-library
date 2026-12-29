/* ============================================
   秘儀地城 · 典藏層:占星(04u4)
   ♄ 土星(單卡)、潮汐死光破(組合技)、滿月潮汐‧月神降臨(大招)
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, TAU = Math.PI * 2;
  const st = (k) => D.state(k);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const cam = () => ArcVfx.G && ArcVfx.G.camera;
  const NOISE = `
    float sq(float x){ return x * x; }
    float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
    float fbm(vec2 p){ return vn(p) * 0.5 + vn(p * 2.03 + 3.7) * 0.27 + vn(p * 4.07 + 1.3) * 0.15 + vn(p * 8.1 - 2.1) * 0.08; }`;
  const VSU = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;

  /* 行星環:徑向的細環帶(卡西尼縫)、亮塵閃爍 */
  const ringBandMat = (o) => X.add(new THREE.ShaderMaterial({
    vertexShader: VSU, side: THREE.DoubleSide,
    fragmentShader: `uniform vec3 uC, uE; uniform float uI, uA, uT, uR0; varying vec2 vUv;
      ${NOISE}
      void main(){
        vec2 p = (vUv - .5) * 2.; float r = length(p), an = atan(p.y, p.x + 1e-5);
        if (r > 1. || r < uR0) discard;
        float k = (r - uR0) / (1. - uR0);
        float bands = .55 + .45 * sin(k * 46. + fbm(vec2(k * 9., 0.)) * 6.);
        float gap = smoothstep(.02, .0, abs(k - .62)) ;
        float dust = step(.988, h21(floor(vec2(an * 60. + uT * 2., k * 30.)))) * 3.;
        float edge = smoothstep(0., .08, k) * smoothstep(1., .9, k);
        float a = (bands * (1. - gap * .9) * .55 + dust) * edge * uA;
        vec3 c = mix(uC, uE, bands) * uI;
        gl_FragColor = vec4(c * a, 0.);
      }`,
    uniforms: { uC: { value: X.col(o.c) }, uE: { value: X.col(o.e) }, uI: { value: o.I || 1 }, uA: { value: 1 }, uT: { value: 0 }, uR0: { value: o.r0 || 0.7 } }
  }));
  const rockGeo = () => { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = 0.75 + Math.random() * 0.45; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.85, p.getZ(i) * f); } g.computeVertexNormals(); return g; };

  /* ═════════ ♄ 土星(單卡) ═════════
     主體:繞身的土星環 —— 傾斜的金色行星環(有環帶與卡西尼縫)+ 一圈真實的岩塊在環上公轉,
           岩塊裂縫透著熔光;撞到怪時岩塊炸成碎石
     節奏:0.35 秒從外往內收緊 → 4 秒緩慢公轉(呼吸般的光)→ 結束時岩塊往外散開淡出
     材質:岩石(粗糙、暖色亮邊、熔岩細紋)、行星環(半透明環帶、亮塵) */
  X.def('pSaturn', {
    cast(G, ctx) {
      const s = st('pSaturn'); s.t0 = X.now;
      const life = 4.1, g = new THREE.Group();
      const tilt = new THREE.Group(); tilt.rotation.set(0.32, 0, 0.18); g.add(tilt);
      const rings = [[2.9, 0.62, 0xc8a060, 0xfff0c8, 0.9], [3.4, 0.86, 0x8a7050, 0xe0c890, 0.55]].map(([R, r0, c, e, I]) => {
        const m = ringBandMat({ c, e, I, r0 }), mesh = new THREE.Mesh(X.plane(), m); mesh.scale.set(R * 2, 1, R * 2); mesh.userData.R = R; tilt.add(mesh); return mesh;
      });
      const rockM = X.solid({ c: 0x6a5a4a, e: 0xff8a30, h: 0xffe0b0, metal: 0.15, I: 1.0, rimK: 0.9, vein: 1.4, ns: 3.5 });
      const rocks = [], n = X.n(16);
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(rockGeo(), rockM); const sc = 0.12 + Math.random() * 0.16; m.scale.setScalar(sc);
        rocks.push({ m, a: i / n * TAU + Math.random() * 0.3, r: 2.4 + (Math.random() - 0.5) * 0.4, y: (Math.random() - 0.5) * 0.15, sp: 0.9 + Math.random() * 0.3, spin: V3(Math.random(), Math.random(), Math.random()) });
        tilt.add(m);
      }
      X.put(g, life, (k, t) => {
        const h = X.hero(); g.position.set(h.x, 0.75, h.z);
        const inK = X.ease.out(X.seg(t, 0, 0.35)), outK = X.seg(t, life - 0.4, life);
        rings.forEach((m, i) => { const R = m.userData.R * (1.5 - 0.5 * inK + outK * 0.5); m.scale.set(R * 2, 1, R * 2); m.rotation.y = t * (i ? -0.15 : 0.25); m.material.uniforms.uA.value = inK * (1 - outK) * (0.8 + 0.2 * Math.sin(t * 2)); });
        rocks.forEach(R => {
          const r = R.r * (1.8 - 0.8 * inK + outK * 1.2), an = R.a + t * R.sp;
          R.m.position.set(Math.cos(an) * r, R.y, Math.sin(an) * r);
          R.m.rotation.set(t * R.spin.x * 3, t * R.spin.y * 3, t * R.spin.z * 3);
          R.m.visible = !R.dead && outK < 0.95;
        });
        rockM.uniforms.uA.value = 1 - outK;
        rockM.uniforms.uVein.value = 0.8 + 0.6 * Math.sin(t * 3);
        if (Math.random() < 0.5 * X.q()) { const R = rocks[Math.floor(Math.random() * rocks.length)]; const w = R.m.getWorldPosition(new THREE.Vector3()); X.p({ x: w.x, y: w.y, z: w.z, vx: 0, vy: 0.1, vz: 0, life: 0.6, c: 0xffe8b0, c1: 0xa07040, I: 1.6, size: 0.05, shape: 'star' }); }
      });
      s.rocks = rocks;
      const h = X.hero();
      X.circle(h.x, h.z, 1.3, { c: 0x6a5030, e: 0xffe0a0, I: 0.9, n: 6, k: 1, runes: '♄♄♄♄♄♄♄♄♄♄', spin: 0.5, life: 0.9, open: 0.2, close: 0.4, rings: 1 });
    },
    hit(e) {
      const s = st('pSaturn'), y = X.eh(e);
      if (s.rocks) { const R = s.rocks.find(r => !r.dead); if (R && Math.random() < 0.5) { R.dead = 1; } }
      X.burst(e.x, y, e.z, { n: 12, speed: 4.5, el: 0.6, c: 0xa08060, c1: 0x3a2a20, I: 1.1, size: 0.1, shape: 'shard', life: 0.6, grav: -10, drag: 0.6 });
      X.burst(e.x, y, e.z, { n: 8, speed: 5, el: 0.4, c: 0xffe0a0, c1: 0xff7020, I: 3, size: 0.04, shape: 'spark', stretch: 1.3, life: 0.3, drag: 2 });
      X.shock(e.x, e.z, 1.1, { c: 0xc8a060, e: 0xfff0c8, I: 1.3, life: 0.3, w: 0.1, dist: false });
      X.p({ x: e.x, y, z: e.z, life: 0.5, c: 0x8a7a68, c1: 0x2a2420, I: 0.5, size: 0.4, size1: 1, shape: 'smoke' });
    }
  });

  /* ═════════ 潮汐死光破(組合技) ═════════
     主體:一道捲起來的巨浪(半透明水牆、浪頭白色泡沫、水花)往前推,
           浪頭一停,冥王 ♇ 在浪尖亮起,四道暗紫色死光一條接一條鎖過去
     節奏:浪 0.6 秒(推、浪頭碎)→ 停一拍 → 死光 0.08 秒間隔連鎖(銳利、短)
     材質:流動的水(流動紋理、Fresnel、泡沫)、死光(黑紫核心、亮紫外緣) */
  X.def('aTide', {
    bullet(b) {
      const s = st('aTide'); s.b = b; s.path = [{ x: b.x, z: b.z }];
      const a = Math.atan2(b.vx, b.vz), W = (b.r || 1.5) * 2.2;
      const g = new THREE.Group();
      const geo = new THREE.CylinderGeometry(1, 1, W, 24, 4, true, -Math.PI * 0.05, Math.PI * 0.75); geo.rotateZ(Math.PI / 2);
      const wm = X.energy({ c: 0x1a5ae0, e: 0xd8f4ff, I: 0.9, rim: 1.3, core: 0.35, flow: 3, ns: 2.2, band: 0.7 });
      const wave = new THREE.Mesh(geo, wm); wave.scale.set(1, 1.1, 1.2); wave.position.y = 0.2; g.add(wave);
      const foam = X.energy({ c: 0xb8e8ff, e: 0xffffff, I: 1.1, rim: 0.8, core: 0.8, flow: 6, ns: 5 });
      const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, W, 10, 1, true), foam); lip.rotation.z = Math.PI / 2; lip.position.set(0, 1.4, 0.5); g.add(lip);
      g.rotation.y = a;
      s.g = g; s.a = a;
      X.put(g, 1.2, (k, t) => {
        if (!s.ended) { g.position.set(b.x, 0, b.z); s.path.push({ x: b.x, z: b.z }); }
        const crash = s.ended ? X.seg(X.now - s.ended, 0, 0.3) : 0;
        g.scale.set(1, 1 - crash * 0.8, 1 + crash * 0.6);
        wm.uniforms.uDis.value = crash; foam.uniforms.uDis.value = crash;
        if (!s.ended) for (let i = 0; i < Math.round(5 * X.q()); i++) {
          const side = (Math.random() - 0.5) * W;
          X.p({ x: b.x + Math.cos(a) * side, y: 1.4 + Math.random() * 0.3, z: b.z - Math.sin(a) * side, vx: Math.sin(a) * 6 + (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 2, vz: Math.cos(a) * 6 + (Math.random() - 0.5) * 2,
            life: 0.5, c: 0xf0faff, c1: 0x3a8aff, I: 1.6, size: 0.07, shape: Math.random() < 0.6 ? 'dot' : 'bubble', grav: -12, drag: 0.8 });
        }
      });
    },
    end(b) {
      const s = st('aTide'); if (s.ended) return; s.ended = X.now;
      const a = s.a || 0, p0 = s.path && s.path[0] || { x: b.x, z: b.z }, L = Math.hypot(b.x - p0.x, b.z - p0.z);
      X.ground((p0.x + b.x) / 2, (p0.z + b.z) / 2, (b.r || 1.5) * 1.3, 3, { h: L + 2, rot: a, c: 0x2a6ae0, e: 0x9ac8ff, d: 0x020810, I: 0.55, life: 1.8, hold: 0.5 });
      X.burst(b.x, 0.6, b.z, { n: 50, a, spread: 2.4, el: 0.9, elS: 0.8, speed: 7, c: 0xf0faff, c1: 0x2a7aff, I: 1.8, size: 0.08, shape: 'dot', life: 0.8, grav: -14, drag: 0.6 });
      X.shock(b.x, b.z, 2.6, { c: 0x2a80ff, e: 0xe0f8ff, I: 1.5, life: 0.45, w: 0.08, ds: 1.2 });
      /* 冥王死光 */
      const G = ArcVfx.G, es = (G && G.enemies || []).filter(e => e.hp > 0).sort((u, v) => Math.hypot(u.x - b.x, u.z - b.z) - Math.hypot(v.x - b.x, v.z - b.z)).slice(0, 4);
      const gm = X.glyphMat('♇', { c: 0x7a30ff, e: 0xffd8ff, I: 2 }), gp = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), gm);
      X.put(gp, 0.7, (k) => { gp.position.set(b.x, 2.2, b.z); if (cam()) gp.quaternion.copy(cam().quaternion); gp.scale.setScalar(1.3 + 0.4 * k); gm.uniforms.uA.value = Math.sin(Math.min(1, k * 1.3) * Math.PI); });
      let prev = V3(b.x, 2.0, b.z);
      es.forEach((e, i) => {
        const from = prev.clone(); prev = V3(e.x, X.eh(e), e.z);
        const to = prev.clone();
        X.later(0.12 + i * 0.08, () => {
          const m = X.ribbonMat({ c: 0xa040ff, core: 0xffd8ff, I: 2.6, flow: 10, ns: 6, cw: 10, fill: 1, soft: 0.5 }), beam = X.strip(2, m);
          X.put(beam, 0.28, (k) => {
            const c = cam(); if (!c) return;
            const d = to.clone().sub(from), vd = c.position.clone().sub(from), sd = d.cross(vd).normalize().multiplyScalar(0.26 * (1 - k * 0.6));
            beam.set([[to.x + sd.x, to.y + sd.y, to.z + sd.z, to.x - sd.x, to.y - sd.y, to.z - sd.z], [from.x + sd.x, from.y + sd.y, from.z + sd.z, from.x - sd.x, from.y - sd.y, from.z - sd.z]]);
            m.uniforms.uA.value = 1 - X.ease.inQ(k);
          });
          X.bolt(from, to, { life: 0.2, w: 0.05, branches: 0, c: 0xc070ff, core: 0xffe8ff, I: 2.4, jag: 0.25 });
          X.p({ x: to.x, y: to.y, z: to.z, life: 0.2, c: 0xffe0ff, c1: 0x7a20ff, I: 2.4, size: 1, size1: 0.3, shape: 'star' });
          X.burst(to.x, to.y, to.z, { n: 12, speed: 4, c: 0xe8c0ff, c1: 0x4a10a0, I: 2.6, size: 0.05, shape: 'spark', stretch: 1.3, life: 0.35, drag: 2 });
          X.shock(e.x, e.z, 1.0, { c: 0x7a30ff, e: 0xf0d0ff, I: 1.4, life: 0.3, w: 0.1, dist: false });
        });
      });
    },
    hit(e) { X.p({ x: e.x, y: X.eh(e), z: e.z, life: 0.12, c: 0xf0faff, c1: 0x3a8aff, I: 1.8, size: 0.7, size1: 0.2, shape: 'star' }); }
  });

  /* ═════════ 滿月潮汐‧月神降臨(大招) ═════════
     主體:滿月從英雄身後升起(有坑紋的月面、月暈、柔光),整片戰場漲起銀色潮水,
           月刃(銀色新月)在怪之間彈跳,每一跳拖著月光尾巴;英雄身上落下治癒的銀羽
     節奏:0.6 秒月升 → 5 秒潮汐(水面緩緩流動、月光柱輪流落下)→ 月落淡出
     材質:月面(漫反射、坑紋、邊緣暈光)、潮水(水紋、焦散)、拋光銀刃 */
  const moonMat = () => X.add(new THREE.ShaderMaterial({
    vertexShader: VSU, side: THREE.DoubleSide,
    fragmentShader: `uniform float uA, uT, uI; varying vec2 vUv;
      ${NOISE}
      void main(){
        vec2 p = (vUv - .5) * 2.; float r = length(p);
        float disc = smoothstep(.62, .6, r);
        vec3 n = vec3(p / .61, sqrt(max(0., 1. - dot(p / .61, p / .61))));
        float lit = clamp(dot(n, normalize(vec3(-.4, .3, .85))), 0., 1.);
        float cr = fbm(p * 5. + 3.) * .55 + fbm(p * 13.) * .25;
        float spots = smoothstep(.55, .62, fbm(p * 3.2 + 9.));
        vec3 surf = mix(vec3(.92, .95, 1.), vec3(.55, .6, .72), spots * .7 + cr * .35) * (.35 + .8 * lit);
        float halo = exp(-sq((r - .6) * 6.)) * .8 + exp(-r * 1.8) * .25 * (1. - disc);
        vec3 c = surf * disc * uI + vec3(.65, .78, 1.) * halo * uI * .7;
        float a = (disc + halo) * uA;
        gl_FragColor = vec4(c * uA, 0.);
      }`,
    uniforms: { uA: { value: 0 }, uT: { value: 0 }, uI: { value: 1.1 } }
  }));
  X.def('aMoonTide', {
    cast(G, ctx) {
      const s = st('aMoonTide'); s.n = 0;
      const h = X.hero(), SIL = 0xe8f0ff, BLU = 0x5a8aff;
      /* 滿月 */
      const mm = moonMat(), moon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mm);
      X.put(moon, 5.4, (k, t) => {
        const c = cam(); if (!c) return;
        const rise = X.ease.out(X.seg(t, 0, 0.7)), out = X.seg(t, 4.8, 5.4);
        moon.position.set(h.x, 2.2 + 2.6 * rise, h.z - 3.2);
        moon.quaternion.copy(c.quaternion);
        moon.scale.setScalar(4.2);
        mm.uniforms.uA.value = rise * (1 - out);
      });
      X.circle(h.x, h.z, 3.0, { c: 0x2a4a9a, e: 0xe8f0ff, I: 0.95, n: 8, k: 3, runes: '☽○☾●☽○☾●☽○☾●', spin: 0.3, life: 2.2, open: 0.4, close: 0.6, rings: 2 });
      /* 漲潮的銀色水面 */
      X.ground(h.x, h.z - 2, 8.5, 3, { c: 0x4a7ae0, e: 0xa8c8ff, d: 0x020814, I: 0.32, life: 5.2, hold: 0.85, fadeIn: 0.6 });
      X.shock(h.x, h.z, 9, { c: 0x5a8aff, e: SIL, I: 1.1, life: 0.9, w: 0.04, ds: 1 });
      X.wave(h.x, h.z, 0.7, 0.6, 0.8); X.bloom(0.35);
      /* 月光柱:輪流從天而降的柔光 */
      let nx = 0.5;
      const beams = new THREE.Group();
      X.put(beams, 5, (k, t) => {
        if (t < nx) return; nx = t + 0.45;
        const an = Math.random() * TAU, r = 1.5 + Math.random() * 5;
        X.ground(h.x + Math.sin(an) * r, h.z - 2 + Math.cos(an) * r, 1.1, 5, { c: 0x6a8ae0, e: 0xf0f6ff, d: 0x000000, I: 0.9, life: 1.0, hold: 0.3 });
        X.ringRise(h.x + Math.sin(an) * r, h.z - 2 + Math.cos(an) * r, 0.5, { n: 6, c: SIL, c1: BLU, I: 2, size: 0.05, shape: 'star', up: 1.4, life: 0.8 });
      });
      /* 治癒:銀羽落在英雄身上 */
      const heal = new THREE.Group();
      X.put(heal, 1.4, (k, t) => {
        const p = X.hero();
        if (Math.random() < 0.8 * X.q()) X.p({ x: p.x + (Math.random() - 0.5) * 1.6, y: 2.6 + Math.random(), z: p.z + (Math.random() - 0.5) * 1.6, vx: 0, vy: -1.1, vz: 0, life: 1.4, c: 0xffffff, c1: 0x8ab8ff, I: 1.8, size: 0.16, size1: 0.1, shape: 'feather', turb: 0.5, drag: 0.5 });
      });
      X.pillar(h.x, h.z, 0.9, 3.2, { c: 0x6a9aff, e: 0xffffff, I: 0.7, life: 1.2, rim: 1.4, core: 0.3, flow: 2, grow: 0.25 });
    },
    zap(x1, y1, z1, x2, y2, z2) {
      const s = st('aMoonTide'); if ((s.n = (s.n || 0) + 1) > 14) return;
      const p1 = V3(x1, Math.max(0.6, y1), z1), p2 = V3(x2, Math.max(0.6, y2), z2);
      const blade = new THREE.Mesh(X.crescentGeo ? X.crescentGeo(0.55, 0.2, 2.6) : new THREE.TorusGeometry(0.4, 0.06, 6, 20, Math.PI), X.solid({ c: 0xc8d4e8, e: 0x8ab8ff, h: 0xffffff, metal: 0.95, rimK: 2.2, I: 1.3 }));
      const g = new THREE.Group(); g.add(blade); blade.rotation.x = -Math.PI / 2;
      X.put(g, 0.16, (k, t) => { g.position.copy(p1).lerp(p2, X.ease.out(k)); g.rotation.y = t * 30; });
      X.trail((t) => (t < 0.16 ? p1.clone().lerp(p2, X.ease.out(Math.min(1, t / 0.16))) : null), { w: 0.22, c: 0x4a7aff, core: 0xf4f8ff, I: 1.8, dur: 0.14, life: 0.35, cw: 8, fill: 0.6, n: 14 });
      X.later(0.16, () => {
        X.p({ x: x2, y: p2.y, z: z2, life: 0.14, c: 0xffffff, c1: 0x8ab8ff, I: 2, size: 0.8, size1: 0.2, shape: 'star' });
        X.burst(x2, p2.y, z2, { n: 8, speed: 4, c: 0xffffff, c1: 0x6a9aff, I: 2.6, size: 0.04, shape: 'spark', stretch: 1.3, life: 0.3, drag: 2 });
        X.shock(x2, z2, 0.9, { c: 0x6a9aff, e: 0xf4f8ff, I: 1.2, life: 0.25, w: 0.1, dist: false });
      });
    },
    hit(e) { }
  });
});
