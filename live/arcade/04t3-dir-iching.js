/* ============================================
   秘儀地城 · 導演層:易經卜卦(04t3)
   ────────────────────────────────────────────
   材質語言:黑白墨、水、玉、石、實爻 / 斷爻;動作:陰陽相合、掌勁、地形元素變化。
   用真正的卦象(P.TRI:陽爻一條、陰爻斷成兩段),同為陽爻的乾、離、震、艮也各自不同。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined') return;
  const D = ArcDirector, S = D.S;
  const TAU = Math.PI * 2;

  /* 一個浮在空中的墨玉卦象:lines 由下往上,c 本體、e 亮邊。回傳 group(要自己 put) */
  const trigram = (name, o) => {
    const K = D.K, P = D.P;
    const g = K.group();
    const body = K.mesh(P.trigramGeo(P.TRI[name]), K.solid({ c: o.c || 0x101018, e: o.e || 0x80c0ff, h: 0xffffff, rim: 1.4, metal: 0.4, glow: o.glow || 0.15, ns: 4 }));
    g.add(body);
    const halo = K.mesh(P.trigramGeo(P.TRI[name]), K.glow({ c: o.e || 0x80c0ff, e: 0xffffff, a: 0.8, ov: 0.25, core: 0.5, side: THREE.BackSide }), { s: [1.08, 1.12, 1.6] });
    g.add(halo);
    return g;
  };
  D.iTrigram = trigram;

  /* ═════════ 水火既濟‧冰火兩重天(大招・標竿) ═════════
     引擎:第一段馬上降冰雹 40 點(shock 半徑 4.5),0.5 秒後同一處地火 3.5 秒(zone,每 0.5 秒一跳)。
     演出:坎卦 ☵ 在範圍上空成形、冰雹砸下,冰裂鋪滿真實範圍;
     第二拍離卦 ☲ 接手,火舌沿著冰裂竄起、冰殘影退去,地火燒到地形結束。 */
  S.iDual = {
    mark() { },
    cast() { },
    shock(x, z, r) {
      const K = D.K, P = D.P, st = D.state('iDual');
      if (st.iced) return; st.iced = true;
      st.x = x; st.z = z; st.r = r;
      const kan = trigram('kan', { c: 0x0a1424, e: 0x6ac8ff, glow: 0.3 });
      kan.position.set(x, 4.2, z - 2.4);
      K.put(kan, 0.75, (k, dt, it, obj, t) => {
        kan.scale.setScalar(1.6 * K.ease.back(K.clamp(t / 0.15, 0, 1)));
        K.face(kan);
        K.U(kan, 'uDis', K.seg(k, 0.6, 1));
        kan.position.y = 4.2 + t * 0.5;
      });
      /* 冰雹:範圍內十來顆冰晶塊,0.1 秒內砸到地上(傷害已經在這一刻算了) */
      const n = K.n(Math.round(6 + r * 2));
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * r * 0.9, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d;
        const s = 0.35 + Math.random() * 0.35, h0 = 1.2 + Math.random() * 1.2, dl = Math.random() * 0.12;
        const m = K.mesh(P.hailGeo(i % 5), K.solid({ c: 0x9ad8ff, e: 0xe8fbff, h: 0xffffff, rim: 1.3, metal: 0.6, glow: 0.15, a: 0.95 }), { x: px, y: h0, z: pz, s });
        K.put(m, 0.9, (k, dt, it, obj, t) => {
          const f = K.clamp((t - dl) / 0.1, 0, 1);
          m.position.y = h0 * (1 - K.ease.in(f)) + s * 0.4 * f;
          m.rotation.x += dt * 4; m.rotation.z += dt * 3;
          if (f >= 1 && !m.userData.hit) {
            m.userData.hit = 1;
            D.F.shards(px, 0.4, pz, { n: 5, color: 0xffffff, color1: 0x60b0ff, speed: 4, size: 0.3 });
          }
          K.U(m, 'uDis', K.seg(k, 0.55, 1));
        });
      }
      /* 冰裂鋪滿真實範圍 */
      const crack = K.decal(P.iceCrackTex(), x, z, { r, c: 0x2060c0, e: 0xeaf8ff, a: 1, ov: 0.6, rot: Math.random() * TAU });
      st.crack = crack;
      K.put(crack, 4.6, (k, dt, it, obj, t) => {
        const sp = K.ease.out(K.clamp((t - 0.06) / 0.16, 0, 1));
        crack.scale.set(r * 2 * Math.max(0.05, sp), 1, r * 2 * Math.max(0.05, sp));
        /* 地火上來以後冰殘影慢慢退成焦黑的裂紋 */
        const melt = st.fireT != null ? K.clamp((t - st.fireT) / 0.8, 0, 1) : 0;
        crack.material.uniforms.uE.value.setHex(K.mix(0xeaf8ff, 0xffb060, melt));
        crack.material.uniforms.uC.value.setHex(K.mix(0x2060c0, 0x401008, melt));
        K.alpha(crack, st.fireEnd != null ? Math.max(0, 1 - (t - st.fireEnd) / 0.5) : 1);
        if (st.fireEnd != null && t - st.fireEnd > 0.5) it.dead = true;
        if (st.fireT == null && t > 1.2) { K.alpha(crack, Math.max(0, 1 - (t - 1.2) / 0.4)); }
      });
      st.t1 = K.G().time;
      K.light(x, z, 0x60b8ff, 1.6, 0.3);
      K.shake(0.25);
    },
    zone(z) {
      const K = D.K, P = D.P, st = D.state('iDual');
      st.fireT = st.t1 != null ? K.G().time - st.t1 + 0.06 : 0;
      const li = trigram('li', { c: 0x200804, e: 0xff9a40, glow: 0.35 });
      li.position.set(z.x, 0.5, z.z - 2.4);
      K.put(li, 1.1, (k, dt, it, obj, t) => {
        li.position.y = 0.5 + K.ease.out(K.clamp(t / 0.4, 0, 1)) * 3.7;
        li.scale.setScalar(1.6 * K.ease.back(K.clamp(t / 0.2, 0, 1)));
        K.face(li);
        K.U(li, 'uDis', K.seg(k, 0.6, 1));
      });
      /* 火舌沿著冰裂(放射線)竄起 */
      D.F.fireSea(z, { lines: 11, n: Math.round(10 + z.r * 4), c: 0xff4a10, e: 0xffd070 });
      const watch = K.group();
      K.put(watch, (z.max || 3.5) + 0.4, (k, dt, it, obj, t) => { if (st.fireEnd == null && (z.life <= 0 || !K.G().zones.includes(z))) st.fireEnd = K.G().time - st.t1 + 0.06; });
    },
    tick(z) { D.F.pulse(z); },
    hit(e, info) {
      const K = D.K;
      if (info.elem === 'ice') K.spray(e.x, K.eh(e), e.z, { n: 4, cell: 'snow', color: 0xffffff, color1: 0x80c8ff, speed: 3, size: 0.35, life: 0.4, grav: -4 });
      else K.spray(e.x, 0.5, e.z, { n: 3, cell: 'flame', color: 0xffe0a0, color1: 0xff4010, speed: 1.5, up: 1.4, size: 0.5, size1: 0.1, life: 0.4, rot: 0, grav: 3 });
    },
    puff() { }, zap() { }, slash() { }
  };

  /* ═════════════════ 0.76:易經其餘 26 招 ═════════════════
     共同語言:黑白墨、水、玉、石;實爻是一整條、陰爻斷成兩段(P.TRI),每一招用自己那一卦。 */
  const F = D.F, T3 = () => THREE;
  const tex = (n, w, h, fn) => D.K.tex(n, w, h, fn);
  const aimOf = (G, ctx) => (ctx && ctx.aim != null ? ctx.aim : G.p.face);
  const zoneAlive = (z) => F.zoneAlive(z);
  /* 卦象貼圖(地上用):三爻,由下往上;r 通道亮 */
  const triTex = (name) => tex('tri:' + name, 256, 256, (g, W) => {
    const L = D.P.TRI[name]; g.fillStyle = 'rgba(255,255,255,1)';
    L.forEach((y, i) => { const yy = W * (0.72 - i * 0.22); if (y) g.fillRect(W * 0.18, yy, W * 0.64, W * 0.11); else { g.fillRect(W * 0.18, yy, W * 0.27, W * 0.11); g.fillRect(W * 0.55, yy, W * 0.27, W * 0.11); } });
    g.strokeStyle = 'rgba(80,255,0,0.8)'; g.lineWidth = 6; g.beginPath(); g.arc(W / 2, W / 2, W * 0.46, 0, TAU); g.stroke();
  });
  const taijiTex = () => tex('taiji', 512, 512, (g, W) => {
    const c = W / 2, R = W * 0.46;
    g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.arc(c, c, R, -Math.PI / 2, Math.PI / 2); g.arc(c, c + R / 2, R / 2, Math.PI / 2, -Math.PI / 2, true); g.arc(c, c - R / 2, R / 2, Math.PI / 2, -Math.PI / 2, false); g.fill();
    g.fillStyle = 'rgba(0,80,0,0.95)'; g.beginPath(); g.arc(c, c, R, Math.PI / 2, -Math.PI / 2); g.arc(c, c - R / 2, R / 2, -Math.PI / 2, Math.PI / 2, false); g.arc(c, c + R / 2, R / 2, -Math.PI / 2, Math.PI / 2, true); g.fill();
    g.fillStyle = 'rgba(0,80,0,0.95)'; g.beginPath(); g.arc(c, c - R / 2, R * 0.13, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,1)'; g.beginPath(); g.arc(c, c + R / 2, R * 0.13, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 8; g.beginPath(); g.arc(c, c, R, 0, TAU); g.stroke();
  });
  /* 一個卦象在空中出現、停一下、溶掉 */
  const triAt = (name, x, y, z, o) => {
    const K = D.K, g = D.iTrigram(name, o); g.position.set(x, y, z); g.scale.setScalar(o.s || 1);
    K.put(g, o.life || 0.8, (k, dt, it, ob, t) => { K.face(g); K.U(g, 'uDis', t < 0.12 ? 1 - t / 0.12 : K.seg(k, 0.65, 1)); if (o.upd) o.upd(k, t, g); });
    return g;
  };
  const ink = (x, y, z, n, c) => D.K.spray(x, y, z, { n: n || 8, cell: 'ink', color: c || 0x101018, color1: 0x303040, speed: 4, size: 0.4, size1: 0.2, life: 0.6, grav: -6, blend: 1, spin: 4 });
  const splash = (x, y, z, n) => D.K.spray(x, y, z, { n: n || 8, cell: 'drop', color: 0xd8f0ff, color1: 0x4080c0, speed: 4, size: 0.25, size1: 0.1, life: 0.5, grav: -12, blend: 1, up: 0.9 });
  const rockGeo = (v) => D.K.geo('ichRock:' + v, () => F.jitter(new (T3().IcosahedronGeometry)(1, 1)));
  const inkStone = (o) => D.K.solid(Object.assign({ c: 0x4a4a52, e: 0xd8e0ff, h: 0xffffff, rim: 0.8, ns: 3 }, o || {}));
  const fishMesh = (white) => { const K = D.K; return K.mesh(D.P.kunGeo(), K.solid({ c: white ? 0xf0f0f4 : 0x141418, e: white ? 0xffffff : 0x8090c0, rim: 1.2, glow: white ? 0.2 : 0 }), { s: 0.55 }); };

  /* ═════════ ☰ 乾:三實爻化成掌背;三掌一次比一次遠,第三掌重推;只有那隻真的是三陽時第三掌符光加重 ═════════ */
  const palmGeo = () => D.K.geo('palm', () => { const K = D.K, parts = [K.extrude([[-0.3, -0.3], [0.3, -0.3], [0.32, 0.25], [-0.32, 0.25]], 0.1, 0.03)];
    [-0.24, -0.08, 0.08, 0.24].forEach((x, i) => parts.push(K.extrude([[x - 0.06, 0.22], [x + 0.06, 0.22], [x + 0.05, 0.6 - Math.abs(i - 1.5) * 0.06], [x - 0.05, 0.6 - Math.abs(i - 1.5) * 0.06]], 0.09, 0.02)));
    parts.push(K.extrude([[-0.3, -0.1], [-0.3, 0.08], [-0.52, 0.22], [-0.56, 0.12]], 0.09, 0.02));
    return K.merge(parts); });
  S.qian = {
    bullet(b) {
      const K = D.K, g = K.group(), i = b.stage || 0;
      const palm = K.mesh(palmGeo(), K.solid({ c: 0xe8d8a0, e: 0xfff0b0, rim: 1.2, glow: 0.35 + i * 0.15, ov: 0.9 }), { s: 1.1 + i * 0.35 });
      palm.rotation.x = -1.1; g.add(palm);
      const tr = D.iTrigram('qian', { c: 0x2a2010, e: 0xffd060, glow: 0.5 }); tr.scale.setScalar(0.32 + i * 0.1); tr.position.set(0, 0.25, 0.05); tr.rotation.x = -1.1; g.add(tr);
      b._body = g; b.mesh.add(g);
    },
    trail(b, dt) { if (Math.random() < dt * 20) D.K.p({ x: b.x, y: 0.8, z: b.z, cell: 'wisp', color: 0xfff0c0, color1: 0xc09040, size: 0.8 + (b.stage || 0) * 0.3, size1: 0.2, life: 0.25, rot: b.ang, alpha: 0.6 }); },
    end(b) { D.K.p({ x: b.x, y: 0.8, z: b.z, cell: 'flare', color: 0xfff0c0, size: 1, size1: 0.2, life: 0.12 }); },
    hit(e) {
      const K = D.K, pure = e.hex && e.hex.yang === 3 && e.hex.yin === 0, y = K.eh(e);
      K.p({ x: e.x, y, z: e.z, cell: 'flare', color: pure ? 0xffd040 : 0xfff0d0, size: pure ? 2 : 1.1, size1: 0.3, life: 0.14 });
      if (pure) { triAt('qian', e.x, y + 1.2, e.z, { e: 0xffd040, glow: 1, s: 0.7, life: 0.6 }); K.shake(0.15); }
      K.spray(e.x, y, e.z, { n: 5, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xd0a040, speed: 5, size: 0.25, size1: 0.03, life: 0.25, grav: -4 });
    }
  };

  /* ═════════ ☷ 坤:三條斷爻嵌進黃土長牆;真的擋到子彈的地方濺土 ═════════ */
  S.kun = {
    zone(z) {
      if (z.cast !== 'wall') return;
      const K = D.K, g = K.group(); g.position.set(z.x, 0, z.z); g.rotation.y = z.ang;
      const L = z.len || 3.6, earth = K.solid({ c: 0xa88a58, e: 0xffe0a0, h: 0xfff0d0, rim: 0.5, ns: 6 }), blocks = [];
      for (let row = 0; row < 3; row++) for (const sd of [-1, 1]) {
        const m = K.mesh(K.geo('kunBlock', () => F.jitter(new (T3().BoxGeometry)(1, 0.4, 0.55, 2, 1, 1))), earth);
        m.scale.set(L * 0.44, 1, 1); m.position.set(sd * L * 0.27, 0.22 + row * 0.44, 0); m.userData.y = m.position.y; m.userData.d = row * 0.06; g.add(m); blocks.push(m);
      }
      z.onBlock = (zz, b) => { K.spray(b.x, 0.7, b.z, { n: 6, cell: 'shard', color: 0xd8c090, color1: 0x6a5030, speed: 3, size: 0.2, life: 0.4, grav: -12, blend: 1 }); K.p({ x: b.x, y: 0.6, z: b.z, cell: 'smoke', color: 0xb8a070, size: 0.6, size1: 1.2, life: 0.4, alpha: 0.4, blend: 1 }); };
      K.put(g, (z.max || 4) + 0.6, (k, dt, it, o, t) => {
        const live = zoneAlive(z); if (!live && it._e == null) it._e = t;
        const sink = it._e == null ? 0 : K.clamp((t - it._e) / 0.4, 0, 1);
        blocks.forEach(m => { const up = K.ease.back(K.clamp((t - m.userData.d) / 0.2, 0, 1)); m.position.y = m.userData.y - (1 - up) * 1.4 - sink * 1.4; });
        if (t < 0.25 && Math.random() < 0.6) K.p({ x: z.x + Math.cos(z.ang) * (Math.random() - 0.5) * L, y: 0.2, z: z.z - Math.sin(z.ang) * (Math.random() - 0.5) * L, vx: 0, vy: 1, vz: 0, cell: 'smoke', color: 0xb8a070, size: 0.8, size1: 1.6, life: 0.6, alpha: 0.35, blend: 1 });
        if (sink >= 1) it.dead = true;
      });
    }
  };

  /* ═════════ ☲ 離:中間空的火紋先在落點地面透出;直立火柱旋著升起再收窄,底盤和命中範圍一致 ═════════ */
  const firePillar = (x, z, r, o) => {
    const K = D.K, g = K.group(); g.position.set(x, 0, z);
    const mat = K.glow({ c: 0xff4010, e: 0xffe0a0, a: 0.95, ov: 0.4, core: 0.6 });
    const blades = []; const n = K.n(o.n || 10);
    for (let i = 0; i < n; i++) { const m = K.mesh(D.P.flameBladeGeo(), mat); m.userData.a = i / n * TAU; m.userData.h = 0.4 + (i % 3) * 0.6; g.add(m); blades.push(m); }
    const core = K.mesh(K.geo('wallCyl', () => { const c = new (T3().CylinderGeometry)(1, 1, 1, 48, 1, true); c.translate(0, 0.5, 0); return c; }), K.glow({ c: 0xff7020, e: 0xfff4c0, a: 0.8, ov: 0.3, core: 0.2 }));
    g.add(core);
    K.put(g, o.life || 0.9, (k, dt, it, ob, t) => {
      const up = K.ease.out(K.clamp(t / 0.15, 0, 1)), nar = 1 - K.seg(k, 0.4, 1) * 0.7;
      core.scale.set(r * 0.6 * nar, (o.h || 4) * up, r * 0.6 * nar); K.alpha(core, 0.7 * (1 - K.seg(k, 0.6, 1)));
      blades.forEach((m, i) => { const a = m.userData.a + t * 7, rr = r * 0.75 * nar; m.position.set(Math.sin(a) * rr, m.userData.h * up * (1 + k), Math.cos(a) * rr); m.rotation.set(0, a, -0.4); m.scale.set(2, 2.6 * up * (1 - K.seg(k, 0.6, 1)), 2); });
      if (Math.random() < 0.7) K.p({ x: x + (Math.random() - 0.5) * r, y: 0.3 + Math.random() * 2, z: z + (Math.random() - 0.5) * r, vx: 0, vy: 4, vz: 0, cell: 'flame', color: 0xffe0a0, color1: 0xff3010, size: 0.8, size1: 0.1, life: 0.4 });
    });
  };
  S.li = {
    ringMark(x, z, r, color, dur) { const K = D.K, d = K.decal(triTex('li'), x, z, { r: r * 1.1, c: 0x401000, e: 0xffa040, a: 0, ov: 0.5, scroll: 1 }); K.put(d, dur + 0.5, (k, dt, it, o, t) => K.alpha(d, t < dur ? 0.3 + 0.7 * (t / dur) : 1 - (t - dur) / 0.5)); },
    shock(x, z, r) { firePillar(x, z, r, {}); F.ring(x, z, r, { c: 0xff5010, e: 0xffe0a0, life: 0.3 }); D.K.shake(0.15); },
    hit(e) { D.K.spray(e.x, D.K.eh(e), e.z, { n: 4, cell: 'flame', color: 0xffe0a0, color1: 0xff3010, speed: 3, size: 0.4, size1: 0.05, life: 0.3 }); },
    puff() { }
  };

  /* ═════════ ☵ 坎:中實爻凝成水繩,高壓水鞭照真的方向抽出去;每一層陰的加傷用一顆短水滴印表示 ═════════ */
  S.kan = {
    bullet(b) {
      const K = D.K, G = K.G(), head = K.mesh(K.geo('drop', () => new (T3().SphereGeometry)(0.3, 12, 10)), K.glow({ c: 0x3080e0, e: 0xe8f8ff, a: 1, ov: 0.3, core: 0.7 }), { s: [1, 1, 1.6] });
      b._body = head; b.mesh.add(head);
      const water = K.solid({ c: 0x4a90d8, e: 0xe0f8ff, rim: 1.4, glow: 0.3, stripe: 1, ov: 0.85 });
      const sx = G.p.x, sz = G.p.z;
      F.rope(() => ({ x: G.p.x, y: 0.9, z: G.p.z }), (t) => (b.dead ? null : { x: b.x, y: 0.8 + Math.sin(t * 40) * 0.08, z: b.z }), { mat: water, w: 0.11, life: 0.5, wk: (t) => 1 - t * 1.2 });
      triAt('kan', sx, 1.6, sz, { e: 0x60b0ff, s: 0.5, life: 0.4 });
    },
    trail(b, dt) { if (Math.random() < dt * 30) D.K.p({ x: b.x, y: 0.8, z: b.z, vx: (Math.random() - 0.5) * 2, vy: 1, vz: (Math.random() - 0.5) * 2, cell: 'drop', color: 0xd8f0ff, color1: 0x4080c0, size: 0.2, size1: 0.05, life: 0.35, grav: -10, blend: 1 }); },
    end(b) { splash(b.x, 0.6, b.z, 8); },
    hit(e) { const K = D.K, yin = e.hex && K.G().time < e.hex.until ? e.hex.yin : 0; splash(e.x, K.eh(e), e.z, 6); for (let i = 0; i < yin; i++) K.p({ x: e.x + (i - (yin - 1) / 2) * 0.25, y: K.eh(e) + 0.8, z: e.z, cell: 'drop', color: 0x80c8ff, size: 0.3, size1: 0.2, life: 0.6, blend: 1 }); }
  };

  /* ═════════ ☳ 震:雷光把主角裹成一道直線突進;衝完沿真的敵人位置逐一落雷、爆卦印 ═════════ */
  S.zhen = {
    cast(G, ctx, made) {
      const K = D.K, a = aimOf(G, ctx), from = (made && made.from) || K.hero(), g = K.group();
      F.follow(g, 0.26, F.heroPos, (k, dt) => { if (Math.random() < 0.8) F.bolt(G.p.x + (Math.random() - 0.5) * 0.8, 0.3 + Math.random(), G.p.z + (Math.random() - 0.5) * 0.8, G.p.x + (Math.random() - 0.5) * 0.8, 0.3 + Math.random() * 1.2, G.p.z + (Math.random() - 0.5) * 0.8, { w: 0.03, jag: 0.3, life: 0.08 }); });
      K.later(0.2, () => { const h = K.hero(), L = Math.hypot(h.x - from.x, h.z - from.z); const d = K.decal(D.P.lineTex(), (h.x + from.x) / 2, (h.z + from.z) / 2, { w: 0.5, h: L, rot: a, c: 0x5060ff, e: 0xffffff, a: 1, ov: 0.2, y: 0.5 }); K.put(d, 0.3, (k) => K.alpha(d, 1 - k)); });
    },
    zap(x1, y1, z1, x2, y2, z2) { const K = D.K; F.bolt(x2 + 0.2, 6, z2 - 1.5, x2, 0.2, z2, { w: 0.07, fork: 1, jag: 0.7, life: 0.2 }); triAt('zhen', x2, 1.9, z2, { e: 0x9aa8ff, s: 0.45, life: 0.45 }); K.p({ x: x2, y: 0.4, z: z2, cell: 'flare', color: 0xd0d8ff, size: 1.2, size1: 0.2, life: 0.1 }); },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 4, cell: 'spark', stretch: true, color: 0xffffff, color1: 0x8090ff, speed: 5, size: 0.25, size1: 0.03, life: 0.25 }); },
    shock() { }, puff() { }
  };

  /* ═════════ ☴ 巽:風葉組成的小旋風,側傾著照真的軌道繞;卦象倒數暫停時,頭上的刻度環凝住不動 ═════════ */
  const twisterGeo = () => D.K.geo('twister', () => { const g = new (T3().CylinderGeometry)(1, 0.25, 1, 20, 6, true); g.translate(0, 0.5, 0); const P0 = g.attributes.position; for (let i = 0; i < P0.count; i++) { const y = P0.getY(i), a = y * 4; const x = P0.getX(i), z = P0.getZ(i); P0.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), y, x * Math.sin(a) + z * Math.cos(a)); } g.computeVertexNormals(); return g; });
  const twister = (z, o) => {
    const K = D.K, g = K.group(), tw = K.mesh(twisterGeo(), K.glow({ c: o.c || 0x80d0b0, e: o.e || 0xffffff, a: 0.8, ov: 0.25, core: 0.08 }));
    tw.scale.set(z.r * (o.rs || 1), o.h || 2, z.r * (o.rs || 1)); g.add(tw);
    K.put(g, (z.max || z.life || 3) + 0.4, (k, dt, it, ob, t) => {
      const live = zoneAlive(z); if (!live && it._e == null) it._e = t; const f = it._e == null ? K.clamp(t / 0.2, 0, 1) : 1 - (t - it._e) / 0.3; if (f <= 0) { it.dead = true; return; }
      g.position.set(z.x, 0, z.z); tw.rotation.y = t * 9; tw.rotation.z = o.tilt || 0; tw.material.uniforms.uT.value = t * 4; K.alpha(tw, (o.a || 0.7) * f);
      if (Math.random() < dt * 20 * f) { const a = Math.random() * TAU, hh = Math.random() * (o.h || 2); K.p({ x: z.x + Math.sin(a) * z.r * 0.7, y: hh, z: z.z + Math.cos(a) * z.r * 0.7, vx: Math.cos(a) * 3, vy: 1, vz: -Math.sin(a) * 3, cell: o.cell || 'leaf', color: o.pc || 0xd8ffe8, color1: o.pc1 || 0x60a080, size: 0.25, size1: 0.1, life: 0.5, spin: 8 }); }
      if (o.upd) o.upd(t, f);
    });
  };
  S.xun = {
    zone(z) {
      const K = D.K, G = K.G();
      twister(z, { tilt: 0.25, h: 1.8 });
      const ticks = K.decal(D.F.runeTex('isa', { key: 'tick', ring: true, extra: (g, W) => { g.strokeStyle = 'rgba(255,255,255,1)'; g.lineWidth = 6; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(W / 2 + Math.cos(a) * W * 0.36, W / 2 + Math.sin(a) * W * 0.36); g.lineTo(W / 2 + Math.cos(a) * W * 0.45, W / 2 + Math.sin(a) * W * 0.45); g.stroke(); } } }), G.p.x, G.p.z, { r: 0.6, c: 0x204030, e: 0xd8fff0, a: 0, ov: 0.4, y: 2.1 });
      K.put(ticks, 3.2, (k, dt, it, o, t) => { const on = G.time < (ArcCombat.hexPause || 0); ticks.position.set(G.p.x, 2.1, G.p.z); K.alpha(ticks, on ? 0.7 : 0); if (!on && t > 0.3) it.dead = true; });
    },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 5, cell: 'leaf', color: 0xe0fff0, color1: 0x60a080, speed: 3, size: 0.25, size1: 0.1, life: 0.4, spin: 8 }); }
  };

  /* ═════════ ☶ 艮:懸石落到區域中心,地面下凹出一圈墨影;被壓住的怪腳下有一圈壓痕(不假裝定身) ═════════ */
  const hangRock = (z, o) => {
    const K = D.K, rock = K.mesh(rockGeo(o.v || 0), inkStone({ c: o.c || 0x6a6458 }), { s: o.s || 0.8 });
    const shadow = K.decal(K.soft(), z.x, z.z, { r: z.r, c: 0x000000, e: 0x302838, a: 0, ov: 0.7 });
    const edge = K.decal(K.ringTex(), z.x, z.z, { r: z.r, c: o.ec || 0x504838, e: o.ee || 0xd8c8a0, a: 0, ov: 0.4 });
    K.put(rock, (z.max || 2.5) + 0.5, (k, dt, it, ob, t) => {
      const live = zoneAlive(z); if (!live && it._e == null) it._e = t; const f = it._e == null ? 1 : 1 - (t - it._e) / 0.4; if (f <= 0) { it.dead = true; return; }
      const drop = K.ease.out(K.clamp(t / 0.3, 0, 1)); rock.position.set(z.x, (o.y || 2) + (1 - drop) * 5 + Math.sin(t * 2) * 0.05, z.z); rock.rotation.y = t * 0.3;
      K.alpha(shadow, 0.55 * drop * f); K.alpha(edge, 0.5 * drop * f); K.U(rock, 'uDis', 1 - f);
      if (o.upd) o.upd(t, f);
    });
    K.put(shadow, (z.max || 2.5) + 0.5, () => { }); K.put(edge, (z.max || 2.5) + 0.5, () => { });
  };
  const pressMark = (e, c) => { const K = D.K, G = K.G(); if ((e._prT || -9) > G.time - 0.9) return; e._prT = G.time; const d = K.decal(K.ringTex(), e.x, e.z, { r: (e.r || 0.5) + 0.3, c: c || 0x403020, e: 0xc8b080, a: 0.8, ov: 0.6 }); F.follow(d, 0.9, K.trackE(e), (k) => { d.position.y = 0.07; const s = ((e.r || 0.5) + 0.3) * 2 * (1.3 - 0.3 * k); d.scale.set(s, 1, s); K.alpha(d, 0.8 * (1 - k)); }); };
  S.gen = { zone(z) { hangRock(z, {}); D.K.later(0.28, () => { F.ring(z.x, z.z, z.r, { c: 0x504030, e: 0xd8c8a0, life: 0.3 }); D.K.shake(0.12); triAt('gen', z.x, 3.4, z.z, { e: 0xd8c8a0, s: 0.6, life: 0.6 }); }); }, hit(e) { pressMark(e); } };

  /* ═════════ ☱ 兌:澤紋與小毒囊埋在地表,踩中才破成低窪濃綠池;脈動對應毒傷,四秒後退去 ═════════ */
  const poolTex = () => tex('poisonPool', 256, 256, (g, W) => { const gr = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2); gr.addColorStop(0, 'rgba(40,120,0,0.9)'); gr.addColorStop(0.7, 'rgba(120,200,0,0.85)'); gr.addColorStop(0.9, 'rgba(255,255,0,0.9)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); });
  const poisonPool = (z, o) => {
    const K = D.K, d = K.decal(poolTex(), z.x, z.z, { r: z.r, c: o.c || 0x1a3a10, e: o.e || 0x9be060, a: 0, ov: 0.65 });
    z._pp = 0;
    K.put(d, (z.max || 4) + 0.5, (k, dt, it, ob, t) => {
      const live = zoneAlive(z); if (!live && it._e == null) it._e = t; const f = it._e == null ? K.clamp(t / 0.2, 0, 1) : 1 - (t - it._e) / 0.4; if (f <= 0) { it.dead = true; return; }
      z._pp = Math.max(0, z._pp - dt * 3); d.position.set(z.x, 0.06, z.z); const s = z.r * 2 * (0.6 + 0.4 * K.ease.out(K.clamp(t / 0.25, 0, 1))) * (1 + z._pp * 0.05); d.scale.set(s, 1, s); K.alpha(d, 0.85 * f);
      if (Math.random() < dt * (6 + z._pp * 20)) { const a = Math.random() * TAU, dd = Math.sqrt(Math.random()) * z.r * 0.9; K.p({ x: z.x + Math.sin(a) * dd, y: 0.1, z: z.z + Math.cos(a) * dd, vx: 0, vy: 0.6, vz: 0, cell: 'bubble', color: 0xc8ff80, color1: 0x4a8020, size: 0.25, size1: 0.35, life: 0.5, blend: 1 }); }
    });
  };
  S.dui = {
    zone(z) {
      const K = D.K;
      if (z.cast === 'trap') {
        const sg = K.decal(triTex('dui'), z.x, z.z, { r: z.r, c: 0x102008, e: 0xb0ff80, a: 0, ov: 0.45 });
        const sac = K.mesh(K.geo('sac', () => new (T3().SphereGeometry)(0.3, 12, 8, 0, TAU, 0, Math.PI / 2)), K.solid({ c: 0x5a9a30, e: 0xd8ff90, rim: 1, glow: 0.3 }), { x: z.x, y: 0, z: z.z });
        z.onTrigger = () => { z._trig = 1; };
        K.put(sg, (z.max || 6) + 0.3, (k, dt, it, o, t) => { if (z._trig || !zoneAlive(z)) { if (z._trig && !it._f) { it._f = 1; K.spray(z.x, 0.3, z.z, { n: 10, cell: 'drop', color: 0xc8ff80, color1: 0x406020, speed: 4, size: 0.25, size1: 0.1, life: 0.5, grav: -10, blend: 1 }); } it.dead = true; sac.visible = false; return; } K.alpha(sg, Math.min(1, t * 3) * 0.45); sac.scale.setScalar(1 + Math.sin(t * 5) * 0.08); });
        K.put(sac, (z.max || 6) + 0.3, (k, dt, it) => { if (!sac.visible) it.dead = true; });
        return;
      }
      poisonPool(z, {});
    },
    tick(z) { z._pp = 1; },
    hit(e) { D.K.p({ x: e.x, y: 0.15, z: e.z, vx: 0, vy: 1, vz: 0, cell: 'bubble', color: 0xc8ff80, color1: 0x4a8020, size: 0.35, size1: 0.45, life: 0.5, blend: 1 }); }
  };

  /* ═════════ ☯ 太極:黑白雙瓣在腳邊旋合成平衡圖;一瓣化成護盾、一瓣化成生命 ═════════ */
  S.taiji = {
    shock(x, z, r) {
      const K = D.K, G = K.G(), d = K.decal(taijiTex(), x, z, { r: 0.3, c: 0x101018, e: 0xf4f4f8, a: 1, ov: 0.6 });
      K.put(d, 1.2, (k, dt, it, o, t) => { d.position.set(G.p.x, 0.07, G.p.z); const s = (0.6 + 1.6 * K.ease.out(K.clamp(t / 0.3, 0, 1))) * 2; d.scale.set(s, 1, s); d.rotation.y = t * 4; K.alpha(d, 1 - K.seg(k, 0.6, 1)); });
      F.ring(x, z, r, { c: 0x404048, e: 0xffffff, life: 0.35, ov: 0.25 });
      K.later(0.45, () => {
        const sh = K.mesh(K.geo('band', () => { const t = new (T3().TorusGeometry)(0.55, 0.03, 5, 32); t.rotateX(Math.PI / 2); return t; }), K.glow({ c: 0xffffff, e: 0xffffff, a: 0.9, ov: 0.3, core: 1 }));
        F.follow(sh, 0.6, F.heroPos, (k) => { sh.position.y = 0.6 + k * 0.6; sh.scale.setScalar(1.4 - k * 0.4); K.alpha(sh, 1 - k); });
        for (let i = 0; i < K.n(8); i++) { const a = Math.random() * TAU; K.p({ x: G.p.x + Math.sin(a) * 1.2, y: 0.4, z: G.p.z + Math.cos(a) * 1.2, vx: -Math.sin(a) * 3, vy: 2, vz: -Math.cos(a) * 3, cell: 'dot', color: 0xa0ff90, size: 0.2, size1: 0.05, life: 0.4 }); }
      });
    },
    puff() { }, hit() { }
  };

  /* ═════════ 天崩地裂:乾坤兩卦開合成尖角巨石;撞上或飛到盡頭碎成五塊數得出來的岩片,照各自真的方向飛 ═════════ */
  S.iSplit = {
    bullet(b) {
      const K = D.K, child = b.cast === 'splitChild', g = K.group();
      const r = K.mesh(rockGeo(child ? 1 : 0), inkStone({ c: 0x8a8070, e: 0xffd890, glow: child ? 0 : 0.15 }), { s: child ? 0.36 : 0.85 });
      r.scale.y *= child ? 0.7 : 0.85; g.add(r); g.userData.r = r;
      if (!child) { const t1 = D.iTrigram('qian', { e: 0xffd060, glow: 0.6 }), t2 = D.iTrigram('kun', { e: 0xffd060, glow: 0.6 }); [t1, t2].forEach((t, i) => { t.scale.setScalar(0.4); t.position.set(i ? 0.65 : -0.65, 0.2, 0); g.add(t); }); g.userData.t = [t1, t2];
        b.onSplit = (bb, x, z) => { F.shards(x, 0.7, z, { n: 10, color: 0xd8c8a0, color1: 0x5a4a3a, speed: 5 }); D.K.p({ x, y: 0.7, z, cell: 'smoke', color: 0xa89878, size: 1.2, size1: 2, life: 0.5, alpha: 0.45, blend: 1 }); D.K.shake(0.15); }; }
      b._body = g; b.mesh.add(g);
    },
    trail(b, dt) { const g = b._body; if (!g) return; g.userData.r.rotation.x += dt * 8; g.userData.r.rotation.z += dt * 5; if (g.userData.t) g.userData.t.forEach((t, i) => { D.K.face(t); }); if (Math.random() < dt * 10) D.K.p({ x: b.x, y: 0.4, z: b.z, vx: 0, vy: 0.4, vz: 0, cell: 'smoke', color: 0xa89878, size: 0.5, size1: 1, life: 0.4, alpha: 0.3, blend: 1 }); },
    end(b) { F.shards(b.x, 0.6, b.z, { n: 4, color: 0xd8c8a0, color1: 0x5a4a3a, speed: 3 }); },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 4, cell: 'shard', color: 0xd8c8a0, color1: 0x5a4a3a, speed: 4, size: 0.25, life: 0.4, grav: -12, blend: 1 }); }
  };

  /* ═════════ 宇宙混沌‧乾坤挪移(大招):巨型太極雙魚鏡面旋進,八格內真的被吸的怪沿曲線拉到中心;合起來那一刻一記墨石重擊 ═════════ */
  S.iShift = {
    zone(z) {
      const K = D.K, d = K.decal(taijiTex(), z.x, z.z, { r: z.r, c: 0x101018, e: 0xf4f4f8, a: 0, ov: 0.55 });
      const fish = [fishMesh(true), fishMesh(false)];
      fish.forEach(f => K.put(f, (z.max || 1.2) + 0.1, () => { }));
      K.put(d, (z.max || 1.2) + 0.1, (k, dt, it, o, t) => {
        const c = K.clamp(t / (z.max || 1.2), 0, 1); d.rotation.y = t * (2 + c * 8); K.alpha(d, 0.75 * K.clamp(t / 0.2, 0, 1)); const s = z.r * 2 * (1.4 - c * 0.5); d.scale.set(s, 1, s);
        fish.forEach((f, i) => { const a = d.rotation.y + i * Math.PI, rr = z.r * (1.2 - c); f.position.set(z.x + Math.sin(a) * rr, 0.5, z.z + Math.cos(a) * rr); f.rotation.set(0, a + Math.PI / 2, 0); });
      });
    },
    shock(x, z, r) {
      const K = D.K, st = D.state('iShift'); if (st.n++) return;
      const st2 = K.mesh(rockGeo(2), inkStone({ c: 0x18181e, e: 0xd0d8ff, rim: 1.2 }), { s: 1.4 });
      K.put(st2, 0.6, (k, dt, it, o, t) => { st2.position.set(x, Math.max(0.6, 6 * (1 - t / 0.1)), z); K.U(st2, 'uDis', K.seg(k, 0.4, 1)); });
      ink(x, 0.5, z, 20); F.ring(x, z, r, { c: 0x181820, e: 0xffffff, life: 0.4, ov: 0.4 }); K.shake(0.4); K.stop(0.07);
    },
    hit(e) { ink(e.x, D.K.eh(e), e.z, 5); }
  };

  /* ═════════ 蒸汽大爆炸:坎水撞離火,水珠先把火芯冷下來再迸成蒸汽;之後留分散的薄燙傷霧,不遮住角色 ═════════ */
  S.iSteam = {
    shock(x, z, r) {
      const K = D.K;
      const core = K.mesh(K.geo('fcore', () => new (T3().SphereGeometry)(0.26, 12, 10)), K.glow({ c: 0xff6020, e: 0xfff0b0, a: 1, ov: 0.3, core: 1 }), { x, y: 0.8, z, s: 2 });
      K.put(core, 0.3, (k) => { core.scale.setScalar(2 * (1 - k * 0.7)); core.material.uniforms.uC.value.setHex(K.mix(0xff6020, 0x80c0ff, k)); });
      for (let i = 0; i < K.n(10); i++) { const a = i / 10 * TAU; K.p({ x: x + Math.sin(a) * 2, y: 0.8, z: z + Math.cos(a) * 2, vx: -Math.sin(a) * 9, vy: 0, vz: -Math.cos(a) * 9, cell: 'drop', color: 0xd8f0ff, size: 0.3, size1: 0.2, life: 0.2, blend: 1 }); }
      K.later(0.2, () => { for (let i = 0; i < K.n(12); i++) { const a = Math.random() * TAU; K.p({ x, y: 0.6, z, vx: Math.sin(a) * r * 2.5, vy: 1 + Math.random() * 2, vz: Math.cos(a) * r * 2.5, cell: 'smoke', color: 0xf0f4ff, size: 1.0, size1: 2.2, life: 0.7, alpha: 0.35, blend: 1, drag: 2 }); } F.ring(x, z, r, { c: 0xa0c0e0, e: 0xffffff, life: 0.35 }); K.shake(0.2); });
    },
    zone(z) { const K = D.K, d = K.decal(K.soft(), z.x, z.z, { r: z.r, c: 0x806050, e: 0xffd0b0, a: 0, ov: 0.25 }); K.put(d, (z.max || 3) + 0.4, (k, dt, it, o, t) => { const live = zoneAlive(z); K.alpha(d, live ? 0.3 * Math.min(1, t * 3) : Math.max(0, d.material.uniforms.uA.value - dt)); if (live && Math.random() < dt * 5) { const a = Math.random() * TAU, dd = Math.random() * z.r; K.p({ x: z.x + Math.sin(a) * dd, y: 0.2, z: z.z + Math.cos(a) * dd, vx: 0, vy: 0.5, vz: 0, cell: 'smoke', color: 0xf0e8e0, size: 0.6, size1: 1.2, life: 0.8, alpha: 0.2, blend: 1 }); } }); },
    puff(x, z) { D.K.p({ x, y: 0.3, z, vx: 0, vy: 0.8, vz: 0, cell: 'smoke', color: 0xffffff, size: 0.5, size1: 1.1, life: 0.6, alpha: 0.25, blend: 1 }); },
    hit(e) { D.K.p({ x: e.x, y: D.K.eh(e), z: e.z, cell: 'glow', color: 0xffa080, size: 0.7, size1: 1, life: 0.15 }); }
  };

  /* ═════════ 風馳電掣:風卦纏雷卦成流線雷羽,照加倍的距離突進;被撞的怪留一道短雷痕(不靠全場爆炸) ═════════ */
  S.iRush = {
    cast(G, ctx) {
      const K = D.K, a = aimOf(G, ctx), g = K.group();
      F.follow(g, 0.36, F.heroPos, () => { for (const sd of [-1, 1]) { const q = K.at(G.p.x, G.p.z, a, -0.4, sd * 0.35); K.p({ x: q.x, y: 0.8, z: q.z, cell: 'wisp', color: 0xe0fff8, color1: 0x60b0d0, size: 1.4, size1: 0.3, life: 0.25, rot: a, alpha: 0.8 }); }
        if (Math.random() < 0.5) F.bolt(G.p.x, 0.9, G.p.z, G.p.x - Math.sin(a) * 1.4 + (Math.random() - 0.5) * 0.6, 0.7, G.p.z - Math.cos(a) * 1.4, { w: 0.03, jag: 0.25, life: 0.08 }); });
    },
    zap(x1, y1, z1, x2, y2, z2) { F.bolt(x1, y1, z1, x2, y2, z2, { w: 0.025, jag: 0.25, life: 0.1 }); },
    hit(e) { const K = D.K, a = Math.random() * TAU, d = K.decal(D.P.lineTex(), e.x, e.z, { w: 0.15, h: 1.4, rot: a, c: 0x4050ff, e: 0xffffff, a: 1, ov: 0.3 }); F.follow(d, 0.6, K.trackE(e), (k) => { d.position.y = K.eh(e); K.alpha(d, 1 - k); }); },
    puff() { }
  };

  /* ═════════ 九天玄雷巨捲風(大招):螺旋墨風帶著藍雷沿龍捲中心往上;落雷照真的目標,中心和邊界看得清 ═════════ */
  S.iThunder = {
    zone(z) {
      const K = D.K;
      twister(z, { c: 0x203060, e: 0xa0c0ff, h: 4.5, rs: 0.8, a: 0.45, cell: 'wisp', pc: 0xc0d0ff, pc1: 0x304080 });
      const edge = K.decal(K.ringTex(), z.x, z.z, { r: z.r, c: 0x304080, e: 0xc0d0ff, a: 0, ov: 0.4 });
      K.put(edge, (z.max || 3.5) + 0.3, (k, dt, it, o, t) => { K.alpha(edge, zoneAlive(z) ? 0.6 * Math.min(1, t * 4) : Math.max(0, edge.material.uniforms.uA.value - dt * 3)); edge.rotation.y = -t * 2; if (Math.random() < dt * 6) F.bolt(z.x + (Math.random() - 0.5), 4.2, z.z, z.x + (Math.random() - 0.5) * 1.5, 1.5, z.z + (Math.random() - 0.5) * 1.5, { w: 0.03, jag: 0.4, life: 0.1 }); });
    },
    zap(x1, y1, z1, x2, y2, z2) { const K = D.K; F.bolt(x2 + (Math.random() - 0.5), 5, z2 - 1, x2, 0.2, z2, { w: 0.08, fork: 2, jag: 0.8, life: 0.2 }); K.p({ x: x2, y: 0.4, z: z2, cell: 'flare', color: 0xc0d0ff, size: 1.3, size1: 0.2, life: 0.1 }); },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e) + 0.5, e.z, { n: 3, cell: 'wisp', color: 0xd0e0ff, color1: 0x304080, speed: 3, size: 0.6, size1: 0.2, life: 0.3 }); }
  };

  /* ═════════ 重力毒殺:懸山重石把兌澤毒液擠出來;範圍裡有收縮的壓迫環與毒液流向;每秒毒傷在怪腳下冒小泡 ═════════ */
  S.iGravity = {
    zone(z) {
      const K = D.K;
      hangRock(z, { c: 0x5a6048, ec: 0x2a4010, ee: 0xb0ff70, upd: (t, f) => { if (Math.random() < 0.03) F.ring(z.x, z.z, z.r * 0.5, { r0: z.r, c: 0x405018, e: 0xc0ff80, life: 0.5, a: 0.6 * f }); } });
      poisonPool(z, { c: 0x203a10 });
    },
    tick(z) { z._pp = 1; },
    hit(e) { D.K.p({ x: e.x, y: 0.15, z: e.z, vx: 0, vy: 1, vz: 0, cell: 'bubble', color: 0xc8ff80, color1: 0x4a8020, size: 0.35, size1: 0.45, life: 0.5, blend: 1 }); pressMark(e, 0x203010); }
  };

  /* ═════════ 澤山咸‧大地萬劫陣(大招):每隻真的被打到的怪腳下長出泥鎖;傷害那一刻泥花綻開,定身期間留矮泥圈 ═════════ */
  S.iSwamp = {
    zone(z) { const K = D.K, G = K.G(), d = K.decal(K.soft(), G.p.x, G.p.z, { r: 9, c: 0x1a2a10, e: 0x6a8a30, a: 0, ov: 0.35 }); K.put(d, (z.max || 4) + 0.5, (k, dt, it, o, t) => K.alpha(d, zoneAlive(z) ? 0.25 * Math.min(1, t * 3) : Math.max(0, d.material.uniforms.uA.value - dt))); },
    puff(x, z) {
      const K = D.K, e = F.enemyAt(x, z, 0.8);
      K.spray(x, 0.3, z, { n: 10, cell: 'splash', color: 0x8aa040, color1: 0x2a3a10, speed: 4, size: 0.4, size1: 0.15, life: 0.5, grav: -12, blend: 1, up: 1 });
      if (!e) return;
      const ring = K.mesh(K.geo('mudRing', () => F.jitter(new (T3().TorusGeometry)(1, 0.25, 6, 16))), K.solid({ c: 0x4a5a28, e: 0xb0d060, rim: 0.4, ns: 6 }));
      ring.rotation.x = Math.PI / 2; const r = (e.r || 0.5) + 0.25;
      F.follow(ring, 4, K.trackE(e), (k, dt, it, o, t) => { ring.position.y = 0.1; const s = r * K.ease.back(K.clamp(t / 0.2, 0, 1)) * (1 - K.seg(k, 0.9, 1)); ring.scale.set(s, s, 0.6); });
    },
    hit() { }
  };

  /* ═════════ 兩儀:一黑一白兩條有魚身、尾鰭的墨魚照真的軌道繞;靠近目標時各自離軌撞過去,水墨散在命中點 ═════════ */
  S.iTwo = {
    cast(G) {
      const K = D.K;
      F.orbits(G, 'iTwo').forEach((o, i) => {
        const f = fishMesh(o.color !== 0x222230); let lx = o.x, lz = o.z;
        K.put(f, (o.life || 5) + 0.3, (k, dt, it, ob, t) => { const alive = G.orbit.indexOf(o) >= 0; if (!alive) { if (it._e == null) { it._e = t; ink(o.x, 0.6, o.z, 6, o.color === 0x222230 ? 0x101018 : 0xf0f0f0); } it.dead = true; return; }
          const vx = o.x - lx, vz = o.z - lz; if (Math.abs(vx) + Math.abs(vz) > 1e-4) f.rotation.y = Math.atan2(vx, vz) - Math.PI / 2; lx = o.x; lz = o.z;
          f.position.set(o.x, 0.7 + Math.sin(t * 4 + i) * 0.1, o.z); f.rotation.z = Math.sin(t * 10) * 0.15; f.scale.setScalar(0.55 * K.clamp(t / 0.2, 0, 1));
          if (Math.random() < dt * 10) K.p({ x: o.x, y: 0.7, z: o.z, cell: 'ink', color: o.color === 0x222230 ? 0x18181e : 0xf4f4f8, size: 0.35, size1: 0.1, life: 0.4, blend: 1 }); });
      });
    },
    hit(e) { ink(e.x, D.K.eh(e), e.z, 8, Math.random() < 0.5 ? 0x101018 : 0xf0f0f0); }
  };

  /* ═════════ 火天大有:乾卦金線排成天門,離火大焰從門直接降到鎖定處;三格衝擊的邊緣清楚、把怪推開,不照亮全場 ═════════ */
  S.iDayou = {
    ringMark(x, z, r, color, dur) {
      const K = D.K, gate = K.group(), gm = K.solid({ c: 0xd8a848, e: 0xfff0b0, metal: 1, glow: 0.5 });
      for (const sd of [-1, 1]) gate.add(K.mesh(K.geo('gatePost', () => { const b = new (T3().BoxGeometry)(0.14, 1.8, 0.14); b.translate(0, 0.9, 0); return b; }), gm, { x: sd * 0.9 }));
      for (let i = 0; i < 3; i++) gate.add(K.mesh(K.geo('gateBar', () => new (T3().BoxGeometry)(2.2, 0.08, 0.1)), gm, { y: 1.85 + i * 0.16 }));
      gate.position.set(x, 3.2, z - 0.5);
      K.put(gate, dur + 0.5, (k, dt, it, o, t) => { K.face(gate); K.U(gate, 'uDis', t < 0.1 ? 1 - t / 0.1 : K.seg(t, dur + 0.1, dur + 0.5)); });
      const edge = K.decal(K.ringTex(), x, z, { r, c: 0xa03010, e: 0xffd080, a: 0.5, ov: 0.35 }); K.put(edge, dur, (k) => K.alpha(edge, 0.3 + 0.6 * k));
    },
    shock(x, z, r) { firePillar(x, z, r * 0.6, { h: 5, life: 0.7, n: 14 }); F.ring(x, z, r, { c: 0xff5010, e: 0xfff0b0, life: 0.35 }); D.K.shake(0.2); },
    hit(e) { const K = D.K; K.spray(e.x, K.eh(e), e.z, { n: 4, cell: 'flame', color: 0xffe0a0, color1: 0xff3010, speed: 3.5, size: 0.4, size1: 0.05, life: 0.3 }); },
    zap() { }
  };

  /* ═════════ 地水師:坤卦先砌出土盾、看得出盾的血量;第二拍坎水從盾背甩出三鞭,每鞭各自命中 ═════════ */
  S.iShi = {
    spike(x, z) {
      const K = D.K, G = K.G(), d = G.decoys[G.decoys.length - 1], hp0 = d ? d.hp : 60;
      if (d && d.mesh) d.mesh.visible = false;
      const slab = K.mesh(K.geo('earthSlab', () => F.jitter(new (T3().BoxGeometry)(2, 1.4, 0.4, 3, 2, 1))), K.solid({ c: 0xa88a58, e: 0xffe0a0, rim: 0.5, ns: 6 }));
      const tri = D.iTrigram('kun', { c: 0x3a2a10, e: 0xffe090, glow: 0.4 }); tri.scale.setScalar(0.55); tri.position.set(0, 0.75, 0.25);
      const g = K.group(); g.add(slab); g.add(tri); g.position.set(x, 0, z); g.rotation.y = G.p.face;
      K.put(g, 4.4, (k, dt, it, o, t) => {
        const alive = d && G.decoys.indexOf(d) >= 0; if (!alive && it._e == null && t > 0.1) { it._e = t; F.shards(x, 0.8, z, { n: 12, color: 0xd8c090, color1: 0x6a5030, speed: 5, blend: 1 }); }
        const up = K.ease.back(K.clamp(t / 0.2, 0, 1)); slab.position.y = 0.7 * up - (it._e != null ? (t - it._e) * 3 : 0);
        const hurt = d ? 1 - K.clamp(d.hp / hp0, 0, 1) : 0; slab.material.uniforms.uGlow.value = hurt * 0.5; tri.visible = hurt < 0.66;
        if (it._e != null && t - it._e > 0.3) it.dead = true;
      });
      return true;
    },
    bullet(b) { const K = D.K, head = K.mesh(K.geo('drop', () => new (T3().SphereGeometry)(0.3, 12, 10)), K.glow({ c: 0x3080e0, e: 0xe8f8ff, a: 1, ov: 0.3, core: 0.7 }), { s: [0.8, 0.8, 1.6] }); b._body = head; b.mesh.add(head);
      const sx = b.x, sz = b.z, water = K.solid({ c: 0x4a90d8, e: 0xe0f8ff, rim: 1.4, glow: 0.3, stripe: 1, ov: 0.85 });
      F.rope(() => ({ x: sx, y: 0.9, z: sz }), (t) => (b.dead ? null : { x: b.x, y: 0.8 + Math.sin(t * 40) * 0.08, z: b.z }), { mat: water, w: 0.08, life: 0.55, wk: (t) => 1 - t }); },
    trail(b, dt) { if (Math.random() < dt * 20) D.K.p({ x: b.x, y: 0.8, z: b.z, vx: 0, vy: 1, vz: 0, cell: 'drop', color: 0xd8f0ff, color1: 0x4080c0, size: 0.18, size1: 0.05, life: 0.3, grav: -10, blend: 1 }); },
    end(b) { splash(b.x, 0.6, b.z, 6); },
    hit(e) { splash(e.x, D.K.eh(e), e.z, 5); }
  };

  /* ═════════ 雷火豐:雷火雙紋沿 4.5 格衝刺交錯;閃電先穿過去,暖橙的火炭沿真實路徑留兩秒 ═════════ */
  S.iFeng = {
    lineMark(x, z, a, len, w, color, dur) {
      const K = D.K, c = K.at(x, z, a, len / 2);
      const ember = K.decal(D.P.crackTex(12), c.x, c.z, { w: w, h: len, rot: a, c: 0x401000, e: 0xff8a30, a: 0, ov: 0.6, scroll: 1.2 });
      K.put(ember, dur + 0.3, (k, dt, it, o, t) => { K.alpha(ember, K.clamp(t / 0.15, 0, 1) * (1 - K.seg(t, dur - 0.3, dur + 0.3))); if (Math.random() < dt * 8) { const d = Math.random() * len, q = K.at(x, z, a, d); K.p({ x: q.x, y: 0.2, z: q.z, vx: 0, vy: 1.2, vz: 0, cell: 'flame', color: 0xffc070, color1: 0xff4010, size: 0.4, size1: 0.05, life: 0.4 }); } });
      const zig = K.decal(D.P.lineTex(), c.x, c.z, { w: 0.4, h: len, rot: a, c: 0x5060ff, e: 0xffffff, a: 1, ov: 0.2, y: 0.4 });
      K.put(zig, 0.3, (k) => K.alpha(zig, 1 - k));
      F.bolt(x, 0.6, z, x + Math.sin(a) * len, 0.6, z + Math.cos(a) * len, { w: 0.05, jag: 0.6, fork: 2, life: 0.2 });
    },
    zap(x1, y1, z1, x2, y2, z2) { F.bolt(x1, y1, z1, x2, y2, z2, { w: 0.025, jag: 0.25, life: 0.1 }); },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'flare', color: 0xffc080, size: 0.8, size1: 0.2, life: 0.1 }); },
    puff() { }, zone() { }
  };

  /* ═════════ 水風井:古玉井口在主角腳下浮現,水脈照四次真實時點擴到判定半徑 ═════════ */
  S.iJing = {
    zone(z) {
      const K = D.K, G = K.G();
      const well = K.mesh(K.geo('wellRing', () => { const t = new (T3().TorusGeometry)(0.6, 0.14, 8, 28); t.rotateX(Math.PI / 2); return t; }), K.solid({ c: 0x5a9a80, e: 0xd8fff0, h: 0xffffff, rim: 1.2, metal: 0.5, glow: 0.2 }));
      const wave = K.decal(K.ringTex(), z.x, z.z, { r: 1, c: 0x2060a0, e: 0xe0f8ff, a: 0, ov: 0.35 });
      K.put(well, (z.max || 4) + 0.4, (k, dt, it, o, t) => {
        const live = zoneAlive(z); if (!live && it._e == null) it._e = t; const f = it._e == null ? K.clamp(t / 0.2, 0, 1) : 1 - (t - it._e) / 0.3; if (f <= 0) { it.dead = true; wave.visible = false; return; }
        well.position.set(G.p.x, 0.12, G.p.z); well.scale.setScalar(f);
        wave.position.set(G.p.x, 0.07, G.p.z); const r = z.r || 1; wave.scale.set(r * 2, 1, r * 2); K.alpha(wave, f * 0.7 * (1 - K.clamp((r - 0.8) / 2.8, 0, 1) * 0.6));
        if (Math.random() < dt * 12) { const a = Math.random() * TAU; K.p({ x: G.p.x + Math.sin(a) * r, y: 0.2, z: G.p.z + Math.cos(a) * r, vx: Math.sin(a), vy: 1.5, vz: Math.cos(a), cell: 'drop', color: 0xd8f0ff, size: 0.18, size1: 0.05, life: 0.4, grav: -8, blend: 1 }); }
      });
      K.put(wave, (z.max || 4) + 0.4, () => { });
    },
    hit(e) { splash(e.x, D.K.eh(e), e.z, 5); }
  };

  /* ═════════ 山天大畜:艮山乾天的符紋凝在躍遷落點;落地石紋爆開,中心留懸石重力場,被壓慢的怪有壓痕 ═════════ */
  S.iDaxu = {
    cast(G) {
      const K = D.K, d = G.p.dash; if (!d) return;
      const L = d.left || 0, p = K.at(G.p.x, G.p.z, d.ang, L);
      const s1 = K.decal(triTex('gen'), p.x - 0.5, p.z, { r: 0.9, c: 0x302010, e: 0xffe0a0, a: 0, ov: 0.5 }), s2 = K.decal(triTex('qian'), p.x + 0.5, p.z, { r: 0.9, c: 0x302010, e: 0xffe0a0, a: 0, ov: 0.5 });
      [s1, s2].forEach(s => K.put(s, 0.6, (k) => K.alpha(s, Math.min(1, k * 4) * (1 - K.seg(k, 0.7, 1)))));
    },
    shock(x, z, r) { const K = D.K; const c = K.decal(D.P.crackTex(6), x, z, { r: r * 1.2, c: 0x302010, e: 0xffd080, a: 1, ov: 0.6 }); K.put(c, 1, (k) => K.alpha(c, 1 - K.seg(k, 0.5, 1))); K.spray(x, 0.3, z, { n: 10, cell: 'shard', color: 0xd8c8a0, color1: 0x5a4a3a, speed: 5, size: 0.28, life: 0.5, grav: -12, blend: 1, up: 0.8 }); K.shake(0.2); },
    spike() { return true; },
    zone(z) { hangRock(z, { s: 0.5, y: 1.6 }); },
    hit(e) { pressMark(e); }
  };

  /* ═════════ 澤風大過:細長的墨綠澤旋風照真的前進方向移動;風壁捲著毒滴往內吸,毒霧貼地不高過角色 ═════════ */
  S.iDaguo = {
    zone(z) { twister(z, { c: 0x2a4a20, e: 0xb0ff80, h: 2.6, rs: 0.7, cell: 'drop', pc: 0xc8ff80, pc1: 0x406020 }); poisonPool(z, { c: 0x182a10 }); },
    tick(z) { z._pp = 1; },
    hit(e) { D.K.p({ x: e.x, y: 0.2, z: e.z, cell: 'smoke', color: 0x80c040, size: 0.6, size1: 1, life: 0.5, alpha: 0.35, blend: 1 }); }
  };

  /* ═════════ 無極生太極‧兩儀陣(大招):無極的一點白墨分成太極雙魚陣;六秒內陰陽交界慢慢轉,治癒只在站進陣裡時回到身上 ═════════ */
  S.iLiangyi = {
    shock(x, z, r) {
      const K = D.K, dot = K.mesh(K.geo('sph16', () => new (T3().SphereGeometry)(1, 20, 14)), K.glow({ c: 0xffffff, e: 0xffffff, a: 1, ov: 0.3, core: 1 }), { x, y: 0.6, z, s: 0.2 });
      K.put(dot, 0.3, (k) => { dot.scale.setScalar(0.2 + k * 0.6); K.alpha(dot, 1 - k); });
      ink(x, 0.4, z, 14, 0xf0f0f0); ink(x, 0.4, z, 14, 0x101018); F.ring(x, z, r, { c: 0x404048, e: 0xffffff, life: 0.4 }); D.K.shake(0.25);
    },
    zone(z) {
      const K = D.K, d = K.decal(taijiTex(), z.x, z.z, { r: z.r, c: 0x101018, e: 0xf4f4f8, a: 0, ov: 0.45 });
      z._lp = 0;
      K.put(d, (z.max || 6) + 0.5, (k, dt, it, o, t) => { const live = zoneAlive(z); z._lp = Math.max(0, z._lp - dt * 2); d.rotation.y = t * 0.5; const s = z.r * 2 * K.ease.out(K.clamp(t / 0.35, 0, 1)); d.scale.set(s, 1, s); K.alpha(d, live ? 0.45 + z._lp * 0.25 : Math.max(0, d.material.uniforms.uA.value - dt * 1.5)); if (!live && d.material.uniforms.uA.value <= 0) it.dead = true; });
    },
    tick(z) { z._lp = 1; },
    puff() { const K = D.K, G = K.G(); for (let i = 0; i < K.n(6); i++) { const a = Math.random() * TAU; K.p({ x: G.p.x + Math.sin(a) * 0.9, y: 0.3, z: G.p.z + Math.cos(a) * 0.9, vx: -Math.sin(a), vy: 2, vz: -Math.cos(a), cell: 'dot', color: 0xa0ff90, size: 0.18, size1: 0.04, life: 0.4 }); } },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'glow', color: Math.random() < 0.5 ? 0xffffff : 0x303040, size: 0.8, size1: 1.1, life: 0.2, blend: 1 }); }
  };

  /* ═════════ 重艮‧泰山壓頂(大招):重疊的艮卦堆成山峰,準確懸在鎖定點;落地同時壓碎石紋、暈眩圖記升起 ═════════ */
  const mountainGeo = () => D.K.geo('mountain', () => { const T = T3(), K = D.K, parts = []; [[0, 0, 1.6, 2.6], [-1, 0.2, 1.0, 1.8], [1.1, 0.3, 1.1, 2.0], [0.3, 1.2, 0.8, 1.4]].forEach(([x, z, r, h]) => { const c = new T.ConeGeometry(r, h, 7, 2); c.translate(x, h / 2, z); parts.push(c); }); return F.jitter(K.merge(parts)); });
  S.iTaishan = {
    ringMark(x, z, r, color, dur) {
      const K = D.K, m = K.mesh(mountainGeo(), inkStone({ c: 0x7a7468, e: 0xffe0b0, rim: 0.7 }), { s: r * 0.3 }); const sh = K.decal(K.soft(), x, z, { r, c: 0x000000, e: 0x302820, a: 0, ov: 0.7 }); const edge = K.decal(K.ringTex(), x, z, { r, c: 0x6a5030, e: 0xffe0a0, a: 0.4, ov: 0.4 });
      K.put(m, dur + 0.5, (k, dt, it, o, t) => { const f = K.clamp(t / dur, 0, 1); m.position.set(x, t < dur ? 4.2 - 4.2 * K.ease.in(f) : -(t - dur) * 1.5, z); K.alpha(m, 0.55 + 0.45 * f); if (t > dur) K.U(m, 'uDis', K.clamp((t - dur) / 0.5, 0, 1)); K.alpha(sh, 0.6 * f); K.alpha(edge, 0.4 + 0.5 * f); });
      K.put(sh, dur + 0.3, () => { }); K.put(edge, dur + 0.1, () => { });
    },
    shock(x, z, r) { const K = D.K, st = D.state('iTaishan'); if (st.n++) return; const c = K.decal(D.P.crackTex(10), x, z, { r: r * 1.1, c: 0x201810, e: 0xffd080, a: 1, ov: 0.6 }); K.put(c, 1.4, (k) => K.alpha(c, 1 - K.seg(k, 0.5, 1))); F.ring(x, z, r, { c: 0x6a5030, e: 0xffe0a0, life: 0.45 }); K.spray(x, 0.4, z, { n: 20, cell: 'shard', color: 0xd8c8a0, color1: 0x5a4a3a, speed: 7, size: 0.35, life: 0.6, grav: -14, blend: 1, up: 0.8 }); K.shake(0.5); K.stop(0.08); },
    spike(x, z) { F.spike(x, z, { kind: 'rock', s: 1.2, hold: 0.5, tilt: 0.3 }); return true; },
    hit(e) { if ((e._tsT || -9) === D.K.G().time) return; e._tsT = D.K.G().time; F.icon(e, D.F.iconTex('daze'), { dur: 2, c: 0xd8c8a0, e: 0xffffff, w: 0.55 }); },
    zap() { }, puff() { }
  };

  /* ═════════ 重巽‧風雨大作(大招):巽卦雙風渦在場邊召來細雨;真的被影響的怪身上有水滴與風紋,主角的護身旋風另外攔彈 ═════════ */
  S.iFengyu = {
    zone(z) {
      const K = D.K, G = K.G();
      if (z.r < 5) { twister(z, { c: 0x406880, e: 0xd0f0ff, h: 1.6, rs: 1, cell: 'wisp', pc: 0xe0f8ff, pc1: 0x4080a0, }); return; }
      const v = [-1, 1].map(sd => { const b = K.board(triTex('xun'), { c: 0x204050, e: 0xd8f4ff, ov: 0.4, w: 2.2, h: 2.2 }); return b; });
      const vg = K.group(); v.forEach(b => vg.add(b));
      K.put(vg, (z.max || 5) + 0.4, (k, dt, it, o, t) => {
        const live = zoneAlive(z); v.forEach((b, i) => { b.position.set(G.p.x + (i ? 3.6 : -3.6), 2.2, G.p.z - 3); K.face(b); b.rotateZ(t * (i ? 2 : -2)); K.alpha(b, live ? 0.6 * Math.min(1, t * 3) : 0); });
        if (live) for (let q = 0; q < K.n(4); q++) if (Math.random() < dt * 30) { const rx = G.p.x + (Math.random() - 0.5) * 11, rz = G.p.z + (Math.random() - 0.5) * 9; K.p({ x: rx + 1.2, y: 3.6, z: rz, vx: -4, vy: -13, vz: 0, cell: 'spark', stretch: true, color: 0xe8f4ff, color1: 0x80a8d0, size: 0.32, size1: 0.12, life: 0.27 }); K.later(0.27, () => K.p({ x: rx, y: 0.05, z: rz, cell: 'ring', color: 0xc0e0ff, size: 0.1, size1: 0.6, life: 0.3, alpha: 0.6, flat: 1 })); }
        if (!live && t > 0.5) it.dead = true;
      });
    },
    hit(e) { const K = D.K; K.p({ x: e.x, y: K.eh(e) + 0.4, z: e.z, cell: 'drop', color: 0xa8d8ff, size: 0.3, size1: 0.15, life: 0.5, blend: 1 }); K.p({ x: e.x, y: K.eh(e), z: e.z, cell: 'wisp', color: 0xe0f8ff, size: 0.8, size1: 0.2, life: 0.3, rot: Math.random() * TAU }); },
    puff(x, z) { splash(x, 0.2, z, 3); }
  };

});
