/* ============================================
   秘儀地城 · 導演層:易經卜卦(04t3)
   ────────────────────────────────────────────
   材質語言:黑白墨、水、玉、石、實爻 / 斷爻;動作:陰陽相合、掌勁、地形元素變化。
   用真正的卦象(P.TRI:陽爻一條、陰爻斷成兩段),同為陽爻的乾、離、震、艮也各自不同。
============================================ */
(() => {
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
})();
