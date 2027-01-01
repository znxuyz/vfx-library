/* ============================================
   秘儀地城 · 典藏層:塔羅(04u2)
   XIII 死神(單卡)、星光審判(組合技)、宇宙超新星大爆炸(大招)
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, TAU = Math.PI * 2;
  const st = (k) => D.state(k);

  /* 新月形刀刃(鐮刀、月刃):外弧到內弧的扁平彎刃,尖端收細 */
  const crescentGeo = (R, w, arc) => {
    if (!arc) arc = 2.6;   /* 沒給弧度時以前算出來全是 NaN,月亮的月刃整個畫不出來 */
    const s = new THREE.Shape(), n = 28;
    for (let i = 0; i <= n; i++) { const k = i / n, an = -arc / 2 + arc * k; s[i ? 'lineTo' : 'moveTo'](Math.cos(an) * R, Math.sin(an) * R); }
    for (let i = n; i >= 0; i--) { const k = i / n, an = -arc / 2 + arc * k, ww = w * Math.sin(k * Math.PI) ** 0.7; s.lineTo(Math.cos(an) * (R - ww), Math.sin(an) * (R - ww)); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1, curveSegments: 4 });
    g.translate(0, 0, -0.02); g.computeVertexNormals();
    return g;
  };
  X.crescentGeo = crescentGeo;

  /* ═════════ XIII 死神(單卡) ═════════
     主體:收割者的巨鐮 —— 黑曜刃身、紫色魂火刃口,從頭頂掄出一整圈
     節奏:0.12 秒舉鐮(刃口聚魂火)→ 0.2 秒重掃 → 被掃到的怪身上飄出靈魂,螺旋飛回鐮刃 → 鐮刀化成黑煙
     材質:黑曜石(深色金屬 + 紫色 Fresnel)、魂火(流動條帶)、地上虛空漩渦 */
  X.def('death', {
    slash(o) {
      const h = X.hero(), a = o && o.ang != null ? o.ang : h.a, R = (o && o.r) || 3.2, wide = (o && o.wide) || 2.4;
      const s = st('death'); Object.assign(s, { a, souls: 0, h });
      const piv = new THREE.Group(); piv.position.set(h.x, 1.1, h.z); piv.rotation.order = 'YXZ';
      const arm = new THREE.Group(); piv.add(arm);
      /* 長柄 */
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, R * 0.95, 8), X.solid({ c: 0x2a1a40, e: 0xb070ff, metal: 0.6, rimK: 2.4, I: 1.3, glow: 0.25 }));
      shaft.rotation.z = Math.PI / 2; shaft.position.x = R * 0.45; arm.add(shaft);
      /* 刃:新月,刃尖朝掃的方向 */
      const bladeG = crescentGeo(2.3, 0.62, 2.4);
      const bm = X.solid({ c: 0x161020, e: 0xb06aff, h: 0xe8d8ff, metal: 0.95, rimK: 2.6, I: 1.2, vein: 0.6, ns: 3 });
      const bl = new THREE.Mesh(bladeG, bm); bl.rotation.x = -Math.PI / 2; bl.position.set(R * 0.92, 0.05, -1.6); bl.rotation.z = 0.2; arm.add(bl);
      const glowM = X.energy({ c: 0x6a20d0, e: 0xd8b0ff, I: 1.2, rim: 1.4, core: 0.1, flow: 2.5, ns: 3, side: THREE.BackSide });
      const gl = new THREE.Mesh(bladeG, glowM); gl.rotation.copy(bl.rotation); gl.position.copy(bl.position); gl.scale.set(1.06, 1.06, 2.2); arm.add(gl);
      const tipW = new THREE.Vector3(), baseW = new THREE.Vector3();
      const a0 = a + wide * 0.7 + 0.5, a1 = a - wide * 0.7 - 0.4;
      const dis = (v) => [bm, glowM].forEach(m => { m.uniforms.uDis.value = v; });
      dis(1);
      X.put(piv, 0.75, (k, t) => {
        const raise = X.ease.out(X.seg(t, 0, 0.12)), sw = X.ease.inOut(X.seg(t, 0.1, 0.32));
        piv.rotation.set(-0.25 + 0.25 * raise, a0 + (a1 - a0) * sw - Math.PI / 2, 0.15 * (1 - sw), 'YXZ');
        dis(t < 0.08 ? 1 - t / 0.08 : X.ease.in(X.seg(t, 0.45, 0.72)));
        glowM.uniforms.uI.value = 0.8 + 1.4 * Math.sin(Math.min(1, sw) * Math.PI);
        if (t > 0.45 && Math.random() < 0.8 * X.q()) {
          bl.localToWorld(tipW.set(Math.random() * 2, 0, 0));
          X.p({ x: tipW.x, y: tipW.y, z: tipW.z, vx: 0, vy: 0.6, vz: 0, life: 0.9, c: 0x3a1a50, c1: 0x0a0410, I: 0.5, size: 0.4, size1: 0.9, shape: 'smoke', turb: 0.4 });
        }
      });
      X.sweep(() => {
        bl.localToWorld(tipW.set(2.3, 0, 0)); bl.localToWorld(baseW.set(1.2, 0, 0));
        return [baseW.clone(), tipW.clone()];
      }, { c: 0x5a10c0, core: 0xf0d8ff, I: 1.6, dur: 0.16, life: 0.5, edge: 2.6, fill: 0.3, cw: 4, ns: 4, flow: 3, n: 26 });
      /* 地上:扇形的虛空漩渦,冥紫光慢慢收進去 */
      const c = X.at(h.x, h.z, a, R * 0.55);
      X.ground(c.x, c.z, R * 0.75, 4, { c: 0x7a30ff, e: 0xe0b8ff, d: 0x05020a, I: 1.1, life: 1.4, hold: 0.5 });
      X.circle(h.x, h.z, 1.4, { c: 0x4a10a0, e: 0xd0a8ff, I: 1.0, n: 13, k: 5, runes: 'XIIIXIIIXIIIXIII', spin: -0.6, life: 0.9, open: 0.12, close: 0.3, rings: 1, font: 'serif' });
    },
    hit(e, info) {
      const s = st('death'), y = X.eh(e);
      X.p({ x: e.x, y, z: e.z, life: 0.14, c: 0xf0e0ff, c1: 0x8a40ff, I: 2.2, size: 0.8, size1: 0.2, shape: 'star' });
      X.burst(e.x, y, e.z, { n: 8, speed: 5, el: 0.3, c: 0xe8d0ff, c1: 0x6a20d0, I: 2.6, size: 0.05, shape: 'spark', stretch: 1.4, life: 0.35, grav: -6, drag: 2 });
      /* 靈魂:從怪身上抽出,繞一圈回到英雄身邊消失 */
      if ((s.souls = (s.souls || 0) + 1) > 6) return;
      const h = X.hero(), wisp = X.trail((t) => {
        const k = Math.min(1, t / 0.9), sp = Math.sin(k * Math.PI);
        const x = e.x + (h.x - e.x) * X.ease.inOut(k) + Math.cos(t * 9) * 0.6 * sp, z = e.z + (h.z - e.z) * X.ease.inOut(k) + Math.sin(t * 9) * 0.6 * sp;
        return new THREE.Vector3(x, y + sp * 1.4, z);
      }, { w: 0.14, c: 0x6a30e0, core: 0xf4e8ff, I: 1.8, dur: 0.3, life: 1.0, cw: 10, fill: 0.7, n: 20 });
      void wisp;
    }
  });

  /* ═════════ 星光審判(組合技) ═════════
     主體:審判之星 —— 天上先畫出星座連線,星核(結晶多角星 + 能量殼)拖著長尾從天而降
     節奏:0~0.5 星座點亮、隕星加速落下 → 撞擊:放射星芒、三圈星環、星塵地面 → 1.2 秒星屑上升
           另外一把光之劍(審判)落在血最多的那隻頭上 */
  X.def('tStarJudge', {
    cast(G, ctx) {
      const h = X.hero(), a = X.aim(G, ctx);
      let tgt = null, best = -1;
      (G.enemies || []).forEach(e => { if (e.hp > 0) { const d = Math.hypot(e.x - h.x, e.z - h.z); if (d < 9 && e.hp > best) { best = e.hp; tgt = e; } } });
      const c = X.front(G, ctx, 3.4);
      const s = st('tStarJudge'); Object.assign(s, { c, tgt });
      const GOLD = 0xffd060, STAR = 0xfff4d0, BLUE = 0x6a8aff;
      /* 星座:目標上空 6 顆星,0.3 秒內一條條連起來 */
      const pts = [];
      for (let i = 0; i < 6; i++) { const an = i / 6 * TAU + Math.random() * 0.5, r = 1.4 + Math.random() * 1.2; pts.push(new THREE.Vector3(c.x + Math.sin(an) * r, 4.2 + Math.random() * 0.8, c.z + Math.cos(an) * r * 0.6)); }
      const lm = X.ribbonMat({ c: BLUE, core: STAR, I: 1.6, flow: 1, ns: 2, cw: 12, fill: 0.8 }), lines = X.strip(2, lm);
      const lg = new THREE.Group();
      const segs = []; for (let i = 0; i < 5; i++) { const m = X.strip(2, lm); lg.add(m); segs.push(m); }
      void lines;
      const cam = () => V().G.camera;
      X.put(lg, 1.1, (k, t) => {
        segs.forEach((m, i) => {
          const f = X.seg(t, i * 0.05, i * 0.05 + 0.12), p0 = pts[i], p1 = p0.clone().lerp(pts[i + 1], f);
          const d = p1.clone().sub(p0), vd = cam().position.clone().sub(p0), sd = d.cross(vd).normalize().multiplyScalar(0.03);
          m.set([[p1.x + sd.x, p1.y + sd.y, p1.z + sd.z, p1.x - sd.x, p1.y - sd.y, p1.z - sd.z], [p0.x + sd.x, p0.y + sd.y, p0.z + sd.z, p0.x - sd.x, p0.y - sd.y, p0.z - sd.z]]);
        });
        lm.uniforms.uA.value = 1 - X.seg(t, 0.6, 1.1);
        if (t < 0.5 && Math.random() < 0.5) { const p = pts[Math.floor(Math.random() * 6)]; X.p({ x: p.x, y: p.y, z: p.z, life: 0.25, c: STAR, c1: BLUE, I: 3, size: 0.4, size1: 0.1, shape: 'star' }); }
      });
      pts.forEach((p, i) => X.later(i * 0.05, () => X.p({ x: p.x, y: p.y, z: p.z, life: 0.9, c: STAR, c1: GOLD, I: 3.2, size: 0.55, size1: 0.2, shape: 'star' })));
      /* 隕星:結晶星核 + 能量殼 + 長尾 */
      const star = new THREE.Group();
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), X.solid({ c: 0xfff0c0, e: GOLD, h: 0xffffff, metal: 0.3, I: 1.6, rimK: 2, glow: 0.6 }));
      const spikes = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), X.energy({ c: GOLD, e: 0xffffff, I: 1.4, rim: 1.2, core: 0.3, flow: 4 }));
      spikes.scale.set(0.5, 1.4, 0.5);
      star.add(core, spikes);
      const from = new THREE.Vector3(c.x - Math.sin(a) * 4, 11, c.z - Math.cos(a) * 4)   /* 跟基本層的流星(04g tcStarJudge)同一條路線,以前從右上角另外飛一顆,看起來像兩道 */, to = new THREE.Vector3(c.x, 0.6, c.z);
      const pos = new THREE.Vector3();
      X.put(star, 0.52, (k, t) => {
        const e = X.ease.in(k);
        pos.copy(from).lerp(to, e); star.position.copy(pos);
        star.rotation.set(t * 6, t * 9, 0); star.scale.setScalar(0.6 + 0.6 * k);
        if (Math.random() < 0.9) X.p({ x: pos.x, y: pos.y, z: pos.z, vx: (Math.random() - 0.5), vy: 0.5, vz: (Math.random() - 0.5), life: 0.5, c: STAR, c1: BLUE, I: 2.6, size: 0.12, shape: 'star' });
      });
      X.trail((t) => (t < 0.52 ? star.position.clone() : null), { w: 0.55, c: 0x3a5aff, core: 0xfff0c0, I: 1.8, dur: 0.3, life: 0.9, cw: 5, fill: 0.6, ns: 3, flow: 5, n: 24 });
      X.later(0.52, () => {
        X.p({ x: c.x, y: 0.9, z: c.z, life: 0.22, c: 0xffffff, c1: GOLD, I: 2.6, size: 2.6, size1: 0.8, shape: 'star' });
        X.burst(c.x, 0.5, c.z, { n: 70, el: 0.35, elS: 0.9, speed: 9, c: STAR, c1: GOLD, I: 3.4, size: 0.06, shape: 'spark', stretch: 1.8, life: 0.7, grav: -6, drag: 1.6 });
        X.burst(c.x, 0.6, c.z, { n: 30, el: 1, elS: 1.2, speed: 3, c: STAR, c1: BLUE, I: 2.8, size: 0.12, shape: 'star', life: 1.2, grav: -1, drag: 1.2 });
        [2.4, 3.6, 5].forEach((r, i) => X.later(i * 0.07, () => X.shock(c.x, c.z, r, { c: i === 1 ? BLUE : GOLD, e: STAR, I: 1.6 - i * 0.3, life: 0.5 + i * 0.1, w: 0.06, ds: 1.2 - i * 0.3 })));
        X.ground(c.x, c.z, 2.8, 5, { c: 0x5a6aff, e: STAR, d: 0x02030a, I: 1.2, life: 1.8, hold: 0.5 });
        X.circle(c.x, c.z, 2.2, { c: 0x2a3aa0, e: 0xffe8a0, I: 1.0, n: 5, k: 2, runes: '★☆★☆★☆★☆★☆', spin: 0.4, life: 1.5, open: 0.15, close: 0.4 });
        X.wave(c.x, c.z, 0.8, 0.3, 0.45); X.bloom(0.45); X.shake(0.25); X.light(c.x, c.z, 0xfff0c0, 2.4, 0.35);
        const up = new THREE.Group();
        X.put(up, 1.2, (k) => { for (let i = 0; i < Math.round(3 * X.q() * (1 - k)); i++) { const r = Math.sqrt(Math.random()) * 2.4, an = Math.random() * TAU; X.p({ x: c.x + Math.sin(an) * r, y: 0.1, z: c.z + Math.cos(an) * r, vx: 0, vy: 1.4 + Math.random(), vz: 0, life: 0.9, c: STAR, c1: BLUE, I: 2.4, size: 0.08, shape: 'star', turb: 0.2 }); } });
        /* 審判:一把光劍落在血最多的那隻 */
        const e = s.tgt;
        if (e && e.hp > 0) {
          const sw = new THREE.Mesh(new THREE.ConeGeometry(0.18, 2.6, 4), X.energy({ c: GOLD, e: 0xffffff, I: 2, rim: 0.9, core: 0.8, flow: 6 }));
          sw.rotation.x = Math.PI;
          X.put(sw, 0.7, (k, t) => {
            const f = X.ease.in(X.seg(t, 0, 0.12));
            sw.position.set(e.x, 4 - 2.7 * f + 1.3, e.z);
            sw.material.uniforms.uA.value = 1 - X.seg(t, 0.35, 0.7);
            if (t > 0.12 && !sw._h) { sw._h = 1; X.shock(e.x, e.z, 1.4, { c: GOLD, e: 0xffffff, I: 1.8, life: 0.35, w: 0.1, dist: false }); X.burst(e.x, 0.3, e.z, { n: 16, speed: 4, el: 1, c: STAR, c1: GOLD, I: 3, size: 0.05, shape: 'spark', stretch: 1.2, life: 0.4, grav: -8 }); }
          });
          const gm = X.glyphMat('XX', { c: GOLD, e: 0xffffff, I: 1.6, font: 'serif' }), gp = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), gm);
          X.put(gp, 0.9, (k) => { gp.position.set(e.x, 2.6 + k * 0.6, e.z); gp.quaternion.copy(V().G.camera.quaternion); gm.uniforms.uA.value = Math.sin(k * Math.PI); });
        }
      });
    },
    hit(e) {
      const y = X.eh(e);
      X.p({ x: e.x, y, z: e.z, life: 0.14, c: 0xffffff, c1: 0xffd060, I: 2, size: 0.7, size1: 0.2, shape: 'star' });
    }
  });
  const V = () => ArcVfx;

  /* ═════════ 宇宙超新星大爆炸(大招) ═════════
     主體:時間停止的「宇宙鐘」—— 地上巨大鐘面法陣(羅馬數字、指針逆轉),
           整片戰場罩在透鏡球裡(空間微微折射),中央一顆原恆星吸積盤越轉越快
     節奏:0~1.5 時停(凍結的星塵懸在空中、指針倒走、原恆星脈動越來越急)
           1.5 超新星:三層殼往外炸(溶解邊緣)、三道衝擊環 + 折射、放射光束、星雲殘骸
           之後 1 秒星雲緩緩散去 */
  X.def('tSupernova', {
    cast(G, ctx) {
      const h = X.hero(), c = { x: h.x, z: h.z - 0.0 };
      const VIO = 0x8a5aff, CY = 0x5ad8ff, HOT = 0xfff4e0, PINK = 0xff6ac0;
      const R = 6;
      /* 鐘面 */
      X.circle(c.x, c.z, R, { c: 0x2a2a80, e: 0xd8e0ff, I: 0.9, n: 12, k: 5, runes: 'XII I II III IV V VI VII VIII IX X XI ', spin: -0.35, life: 2.6, open: 0.4, close: 0.6, rings: 2, tick: 1 });
      X.circle(c.x, c.z, R * 0.45, { c: 0x5a2aa0, e: 0xffe0ff, I: 1.0, n: 7, k: 3, runes: '☉☽☿♀♂♃♄☉☽☿♀♂', spin: 1.2, life: 2.4, open: 0.3, close: 0.5, rings: 1, y: 0.09 });
      /* 指針(兩根光棒,倒著轉) */
      const hands = new THREE.Group(); hands.position.set(c.x, 0.12, c.z);
      [[R * 0.8, 0.07], [R * 0.55, 0.12]].forEach(([L, w], i) => {
        const g = new THREE.BoxGeometry(w, 0.02, L); g.translate(0, 0, L / 2);
        const m = new THREE.Mesh(g, X.energy({ c: 0x6a7aff, e: HOT, I: 1.6, rim: 0.8, core: 0.9, flow: 3 })); m.userData.sp = i ? -0.8 : -3.2; hands.add(m);
      });
      X.put(hands, 1.6, (k, t) => { hands.children.forEach(m => { m.rotation.y = t * m.userData.sp; m.material.uniforms.uA.value = Math.min(1, t / 0.2) * (1 - X.seg(t, 1.4, 1.6)); }); });
      /* 透鏡罩 + 凍結的星塵 */
      X.lens(c.x, 0, c.z, R * 0.95, 1.6, 0.9, { upd: (k, t, m) => { m.scale.setScalar(R * 0.95 * X.ease.out(X.seg(t, 0, 0.3))); } });
      for (let i = 0; i < X.n(140); i++) {
        const an = Math.random() * TAU, r = Math.sqrt(Math.random()) * R * 0.9;
        X.p({ x: c.x + Math.sin(an) * r, y: 0.3 + Math.random() * 3, z: c.z + Math.cos(an) * r, vx: 0, vy: 0.03, vz: 0, life: 1.55, c: Math.random() < 0.5 ? HOT : CY, c1: VIO, I: 2.4, size: 0.05 + Math.random() * 0.05, shape: Math.random() < 0.3 ? 'star' : 'dot', fadeIn: 0.15, delay: Math.random() * 0.25 });
      }
      /* 原恆星 + 吸積盤 */
      const proto = new THREE.Group(); proto.position.set(c.x, 2.4, c.z);
      const sph = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 20), X.energy({ c: 0xffa040, e: HOT, I: 1.6, rim: 1.2, core: 1.2, flow: 2, ns: 3 }));
      proto.add(sph);
      X.put(proto, 1.55, (k, t) => {
        const beat = Math.pow(Math.max(0, Math.sin(t * (6 + t * 14))), 6);
        sph.scale.setScalar(0.4 + 0.5 * X.ease.out(k) + beat * 0.12);
        sph.material.uniforms.uI.value = 1.2 + 1.2 * k + beat;
        if (Math.random() < 0.7) X.gather(c.x, 2.4, c.z, 2.6, { n: 2, c: HOT, c1: VIO, I: 2.4, size: 0.04, shape: 'spark', life: 0.4, swirl: 4 });
      });
      X.orbits(c.x, 2.4, c.z, { n: 3, r: 1.3, c: VIO, e: CY, I: 1.8, life: 1.55, grow: 0.3, spark: 0.5, sp: 3.5, tilts: [1.35, 1.5, 1.25], rk: (k) => 1 - 0.55 * X.ease.in(k) });
      /* 1.5 秒:超新星 */
      X.later(1.5, () => {
        const shells = [[0xff8040, 0.45, 7], [VIO, 0.38, 8.5], [CY, 0.3, 9.5]];
        shells.forEach(([col, I, Rm], i) => {
          const m = X.energy({ c: col, e: HOT, I, rim: 1.6, core: 0.05, flow: 4, ns: 2.2 }), sh = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), m);
          sh.position.set(c.x, 0.5, c.z);
          X.put(sh, 0.75 + i * 0.1, (k) => { sh.scale.set(Rm * X.ease.out(k), Rm * 0.55 * X.ease.out(k), Rm * X.ease.out(k)); m.uniforms.uDis.value = X.ease.out(X.seg(k, 0.15, 0.85)); });
        });
        [5, 8, 11].forEach((r, i) => X.later(i * 0.08, () => X.shock(c.x, c.z, r, { c: i === 1 ? VIO : 0xffa050, e: HOT, I: 1.6 - i * 0.3, life: 0.6 + i * 0.12, w: 0.05, ds: 1.4 - i * 0.3 })));
        for (let i = 0; i < X.n(46); i++) { const an = Math.random() * TAU, el = (Math.random() - 0.2) * 0.9; X.p({ x: c.x, y: 1.6, z: c.z, vx: Math.sin(an) * Math.cos(el) * 18, vy: Math.sin(el) * 10, vz: Math.cos(an) * Math.cos(el) * 18, life: 0.5, c: HOT, c1: Math.random() < 0.5 ? PINK : CY, I: 3.5, size: 0.1, shape: 'spark', stretch: 3, drag: 2.5 }); }
        X.burst(c.x, 1.2, c.z, { n: 90, speed: 7, el: 0.4, elS: 1.4, c: HOT, c1: VIO, I: 2.8, size: 0.08, shape: 'star', life: 1.4, drag: 1.4, turb: 0.3 });
        X.ground(c.x, c.z, 7, 5, { c: 0x6a4aff, e: HOT, d: 0x020110, I: 1.1, life: 2.2, hold: 0.45 });
        X.ground(c.x, c.z, 4.2, 4, { c: PINK, e: CY, d: 0x05020c, I: 0.9, life: 1.8, hold: 0.35 });
        X.wave(c.x, c.z, 1.2, 0.55, 0.7); X.flash(0xb090ff, 0.05); X.bloom(0.6); X.shake(0.4); X.light(c.x, c.z, 0xc0a0ff, 3, 0.5);
        /* 星雲殘骸:慢慢飄、慢慢暗 */
        const neb = new THREE.Group();
        X.put(neb, 1.4, (k) => { for (let i = 0; i < Math.round(3 * X.q() * (1 - k)); i++) { const an = Math.random() * TAU, r = 2 + Math.random() * 5; X.p({ x: c.x + Math.sin(an) * r, y: 0.4 + Math.random() * 2, z: c.z + Math.cos(an) * r, vx: Math.sin(an) * 0.6, vy: 0.2, vz: Math.cos(an) * 0.6, life: 1.4, c: Math.random() < 0.5 ? VIO : PINK, c1: 0x0a0420, I: 0.7, size: 0.9, size1: 1.8, shape: 'smoke', turb: 0.3 }); } });
      });
    },
    hit(e) {
      const y = X.eh(e);
      X.p({ x: e.x, y, z: e.z, life: 0.16, c: 0xffffff, c1: 0x9a70ff, I: 2.2, size: 0.9, size1: 0.2, shape: 'star' });
    }
  });
});
