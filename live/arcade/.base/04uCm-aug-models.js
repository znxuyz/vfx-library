/* ============================================
   秘儀地城 · 0.86 模型重做(04uCm)
   0.82~0.85 的動物、神獸、人物、巨手用球和膠囊拼起來,看不出物種,方向也不一致。
   這裡用 04u7c 的建模工具重做,並用 X.swap2 換掉那幾招前幾輪的主體(第一輪的光效、粒子、地面圈全部保留)。
   方向規範:模型臉朝 +Z;出場時 rotation.y = 施法方向(或飛行方向),所以衝鋒、飛行、攻擊都朝真正的目標。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on || !ArcDirector.X.beast) return;
  const D = ArcDirector, X = D.X, V = ArcVfx, M = X.M, Gm = X.G, TAU = Math.PI * 2, sw = X.swap2;
  const H = () => X.hero(), fc = X.faceCam, B = X.beast;
  /* 這些招前幾輪的基本幾何體主體(角、球身、方塊拳…)不畫,只留新模型與光效 */
  ['uruz', 'ehwaz', 'whiteHorse', 'fireChariot', 'thurisaz', 'mannaz', 'chariot', 'tIron', 'lovers', 'strength', 'kan', 'iTwo', 'iDaxu', 'qian', 'aries', 'leo', 'cancer', 'scorpio', 'aPlutoScorp', 'pisces', 'taurus', 'capricorn',
    'putrefy', 'alNigredo2', 'alNigredo3', 'alAlbedo2', 'alAlbedo3', 'alBronze', 'alWedding', 'bing', 'ding', 'ren', 'gzSanWater', 'rat', 'ox', 'tiger', 'rabbit', 'horse', 'goat', 'rooster', 'dog', 'pig', 'snake', 'gzRatOx', 'gzTigerPig', 'gzRabbitDog', 'gzQiEarth', 'gzQiHuman', 'monkey', 'gzSnakeMonkey'].forEach(id => { X.noSolid[id] = true; });
  /* 這幾招第一輪用能量殼做的動物輪廓(半透明牛身、火焰羊角、能量馬)跟新模型重複,一併不畫 */
  ['uruz', 'aries', 'taurus', 'ehwaz', 'whiteHorse', 'thurisaz'].forEach(id => { X.noEnergy[id] = true; });
  const once = (k, gap) => { const s = D.state('aug3:' + k); if (s.t != null && X.now - s.t < (gap || 0.5)) return false; s.t = X.now; return true; };
  const head = (b) => Math.atan2(b.vx || 0, b.vz || -1);
  /* 從主角沿施法方向衝出去:sx 起點、ex 終點(格),y(k) 高度曲線 */
  /* 神獸外面一層流動光暈(星座、元素的光),掛在模型底下跟著動;顏色照牌的元素 */
  /* 0.86 第二版:獅子(太陽守護的獅子座、力量牌)身後的金色太陽鬃光:一張一直正對鏡頭的放射狀光芒,
     跟著獅頭走、慢慢轉、呼吸般明暗。原本典藏版的金色太陽紋章是整片發光的,換成真的獅子模型後把這份華麗補回來。 */
  const sunTex = () => X.tex('sunMane', 256, 256, (g, W, H) => {
    g.clearRect(0, 0, W, H); const cx = W / 2, cy = H / 2;
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, L = (i % 2 ? 0.62 : 0.98) * W / 2, w = i % 2 ? 0.07 : 0.1;
      const gr = g.createLinearGradient(cx, cy, cx + Math.cos(a) * L, cy + Math.sin(a) * L); gr.addColorStop(0, 'rgba(255,248,210,1)'); gr.addColorStop(0.55, 'rgba(255,200,80,1)'); gr.addColorStop(0.85, 'rgba(230,130,20,0.9)'); gr.addColorStop(1, 'rgba(200,90,10,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(cx + Math.cos(a - w) * W * 0.12, cy + Math.sin(a - w) * W * 0.12); g.quadraticCurveTo(cx + Math.cos(a - w * 0.3) * L * 0.7, cy + Math.sin(a - w * 0.3) * L * 0.7, cx + Math.cos(a) * L, cy + Math.sin(a) * L);
      g.quadraticCurveTo(cx + Math.cos(a + w * 0.3) * L * 0.7, cy + Math.sin(a + w * 0.3) * L * 0.7, cx + Math.cos(a + w) * W * 0.12, cy + Math.sin(a + w) * W * 0.12); g.fill(); }
    const rg = g.createRadialGradient(cx, cy, 0, cx, cy, W * 0.3); rg.addColorStop(0, 'rgba(255,250,220,0.95)'); rg.addColorStop(0.5, 'rgba(255,200,90,0.55)'); rg.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = rg; g.fillRect(0, 0, W, H);
  });
  const sunMane = (g, life, R, I, d) => {
    /* 外層用一般混色(金色光芒有實體輪廓,不會被泛光洗白),內層用加亮 */
    const mk = (r, o, sp, add) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(r, r), new THREE.MeshBasicMaterial({ map: sunTex(), transparent: true, opacity: o, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, toneMapped: false })); m.userData.sp = sp; m.userData.glow = true; return m; };
    const L = [mk(R * 2, 0.85 * (I || 1), 0.35, 0), mk(R * 1.45, 0.7 * (I || 1), -0.6, 1)], hd = g.userData.N && (g.userData.N.head || g.userData.N.neck), v = new THREE.Vector3();
    L.forEach((m, i) => X.put(m, life, (k, t) => { const src = hd || g; src.getWorldPosition(v); const cam = V.G && V.G.camera; m.position.copy(v); m.position.y = Math.max(m.position.y + 0.5, R * 0.75); if (cam) { m.quaternion.copy(cam.quaternion); m.translateZ(-0.5); } m.rotateZ(t * m.userData.sp);
      const fi = X.seg(t, d || 0.1, (d || 0.1) + 0.3) * (1 - X.seg(t, life - 0.35, life)); m.material.opacity = (i ? 0.7 : 0.9) * (I || 1) * fi * (0.82 + 0.18 * Math.sin(t * 7 + i)); m.scale.setScalar(0.85 + 0.15 * fi); }));
  };
  const aura = (g, c, e, y, sx, sy, sz, I) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 14), X.energy({ c, e, I: I || 1.2, rim: 1.8, core: 0.08, flow: 4, ns: 5, side: THREE.BackSide })); m.position.y = y; m.scale.set(sx, sy, sz); g.add(m); return m; };
  const charge = (g, life, a, sx, ex, o) => { o = o || {}; const h = H(); return X.pop(g, life, (t, k) => { const q = Math.min(1, t / (o.dur || life * 0.8)), d = sx + (ex - sx) * (o.ease ? o.ease(q) : q); g.position.set(h.x + Math.sin(a) * d, o.y ? o.y(q) : 0, h.z + Math.cos(a) * d); g.rotation.set(o.pitch ? o.pitch(q) : 0, a, 0, 'YXZ'); if (g.run) g.run(t * (o.f || 1), 1); }, { s: o.s || 1.6, in: o.in == null ? 0.08 : o.in, out: o.out == null ? 0.15 : o.out }); };

  /* ─── 盧恩 ─── */
  /* ᚢ 野牛:一頭隆肩野牛從主角身後低頭衝到前方 4.5 格 */
  sw('uruz', { cast(G, ctx) { const a = X.aim(G, ctx), g = B('bull', { opt: { hump: 1, gait: 'charge' }, pal: { base: 0x4a2a14, hump: 0x2a160a, belly: 0x6a4024 }, mat: { rim: 0xffc070, rimK: 0.7 } }); charge(g, 0.65, a, -1, 4.5, { s: 1.7, pitch: () => 0.12 }); } });
  /* ᛖ 駿馬:一匹銀白駿馬從主角身邊奔出 4 格,蹄子沿施法方向 */
  sw('ehwaz', { cast(G, ctx) { const a = X.aim(G, ctx), g = B('horse', { pal: { base: 0xc8d4f0, mane: 0xf0f6ff, nose: 0x8090b0 }, mat: { rim: 0xa0c8ff, rimK: 0.8 } }); charge(g, 0.55, a, 0, 4.2, { s: 1.9, y: (q) => Math.sin(q * Math.PI) * 0.35 }); } });
  /* 白馬:白馬躍起,沿施法方向畫一道弧落在 4 格外 */
  sw('whiteHorse', { cast(G, ctx) { const a = X.aim(G, ctx), g = B('horse', { pal: { base: 0xf8f8ff, mane: 0xffffff, nose: 0xc0c0d0, hoof: 0x8a8070 }, mat: { rim: 0xd0e0ff, rimK: 0.9, em: 0x404860, emI: 0.4 } }); charge(g, 0.6, a, 0, 4, { s: 2.1, dur: 0.45, y: (q) => Math.sin(q * Math.PI) * 1.5, pitch: (q) => -0.45 * Math.cos(q * Math.PI) }); } });
  /* 戰車:車廂(前欄板 + 扶手 + 底板)+ 兩個輻條輪 + 車轅;前面兩匹馬 / 兩隻斯芬克斯拉車 */
  const cart = (mb, mw, spikes) => {
    const g = new THREE.Group(), cab = new THREE.Group(); g.add(cab);
    const front = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.62, 20, 1, true, -Math.PI * 0.62, Math.PI * 1.24), mb); front.position.set(0, 0.92, 0.05); cab.add(front);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 6, 24, Math.PI * 1.24), mb); rail.rotation.set(Math.PI / 2, 0, -Math.PI * 0.62 + Math.PI / 2); rail.position.set(0, 1.23, 0.05); cab.add(rail);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 0.08, 20), mb); floor.position.set(0, 0.62, 0.05); cab.add(floor);
    const axle = Gm.rod(1.7, 0.05, mw); axle.rotation.z = Math.PI / 2; axle.position.y = 0.55; g.add(axle);
    const pole = Gm.rod(2.2, 0.05, mb); pole.rotation.x = Math.PI / 2 - 0.12; pole.position.set(0, 0.72, 1.6); g.add(pole);
    const yoke = Gm.rod(1.2, 0.045, mb); yoke.rotation.z = Math.PI / 2; yoke.position.set(0, 0.86, 2.6); g.add(yoke);
    const wheels = [-1, 1].map(sd => { const w = new THREE.Group(); w.add(new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 8, 28), mw)); w.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 12), mw).rotateX(Math.PI / 2)); for (let i = 0; i < 8; i++) { const sp = Gm.rod(1.06, 0.025, mw); sp.rotation.z = i * Math.PI / 8; w.add(sp); } if (spikes) for (let i = 0; i < 8; i++) { const b = Gm.cone(0.06, 0.4, mw, 4), an = i / 8 * TAU; b.position.set(Math.cos(an) * 0.68, Math.sin(an) * 0.68, 0); b.rotation.z = an - Math.PI / 2; w.add(b); } w.position.set(sd * 0.8, 0.55, 0); w.rotation.y = Math.PI / 2; g.add(w); return w; });
    g.userData.wheels = wheels; return g;
  };
  const team = (g, kind, o1, o2) => { const L = [B(kind, o1), B(kind, o2 || o1)]; L.forEach((q, i) => { q.position.set(i ? -0.48 : 0.48, 0, 2.95); q.scale.setScalar(kind === 'horse' ? 1.75 : 1.3); g.add(q); }); g.userData.team = L; g.userData.mats = [].concat(...L.map(q => q.userData.mats)); return L; };
  const drive = (g, life, a, sx, ex) => { const h = H(); X.pop(g, life, (t) => { const q = Math.min(1, t / (life * 0.85)), d = sx + (ex - sx) * q; g.position.set(h.x + Math.sin(a) * d, 0, h.z + Math.cos(a) * d); g.rotation.y = a; g.userData.wheels.forEach(w => { w.rotation.x = -t * 18; }); g.userData.team.forEach((q2, i) => q2.run(t + i * 0.13, 1)); }, { s: 1, in: 0.1, out: 0.18 }); };
  sw('fireChariot', { cast(G, ctx) { const a = X.aim(G, ctx), g = cart(M.gold({ c: 0x8a4a18, e: 0xff8040, glow: 0.1, metal: 0.5 }), M.gold({ c: 0x5a3018, e: 0xff9030, glow: 0.12, metal: 0.5 }));
    team(g, 'horse', { pal: { base: 0x8a2a10, mane: 0xffa030, nose: 0x3a1008, hoof: 0x2a1408 }, mat: { rim: 0xffa040, rimK: 0.9, em: 0x7a1a00, emI: 0.5 } }); drive(g, 0.75, a, -0.5, 3.5); } }, ['zone']);
  /* ᛏ 風之軌跡:主角背後長出一對有翼根、關節、三層羽毛的風之羽翼 */
  sw('windTrail', { cast() { const w = X.featherWings({ span: 1.9, c: 0x40c0a0, c2: 0x9af0d8, e: 0x30c0a0, eI: 0.45, gap: 0.12 }); X.pop(w, 4, (t) => { const h = H(); w.position.set(h.x - Math.sin(h.a) * 0.25, 1.25, h.z - Math.cos(h.a) * 0.25); w.rotation.set(0.25, h.a, 0, 'YXZ'); w.flap(0.15 + Math.sin(t * 5) * 0.4, 0.15); }, { s: 1, in: 0.35 }); } });
  /* ᚦ 巨人(Thurisaz 也是雷神索爾之符):一把巨大的雷神戰鎚從主角後上方掄起,鎚面朝下砸在前方 2.2 格,
     柄朝回主角那一側;砸地瞬間打雷、地刺沿施法方向竄出,鎚身兩側刻著發光的 ᚦ */
  sw('thurisaz', { cast(G, ctx) { const f = X.front(G, ctx, 0), a = f.a, tgt = X.at(f.hx, f.hz, a, 2.2), g = new THREE.Group(), sw2 = new THREE.Group();
    const c = X.creature('hammer', { opt: { len: 1.15, head: 0.5 }, pal: { head: 0x7a828c, band: 0xd0a040, wood: 0x4a3020, grip: 0x2a1a12 }, mat: { rim: 0x9ac8ff, rimK: 0.9, rough: 0.45, metal: 0.6 } });
    const rm = new THREE.MeshBasicMaterial({ color: 0xbfe0ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      alphaMap: X.tex('thur:rune', 128, 128, (cx, w, h) => { cx.fillStyle = '#000'; cx.fillRect(0, 0, w, h); cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.shadowColor = '#fff'; cx.shadowBlur = 8; cx.font = 'bold 100px "Noto Sans Runic","Segoe UI Historic",serif'; cx.fillText('ᚦ', w / 2, h * 0.54); }) });
    [-1, 1].forEach(sd => { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), rm); pl.position.set(0, 0.62 * 1.15, sd * 0.255); if (sd < 0) pl.rotation.y = Math.PI; c.add(pl); });
    c.rotation.z = Math.PI / 2; c.position.set(-0.577, 0, 0); sw2.add(c); g.add(sw2);
    /* 鎚頭外面一層流動的電光殼(雷神之鎚帶電),揮動時在鎚頭上爬電弧 */
    const aura = new THREE.Mesh(new THREE.SphereGeometry(0.5, 20, 14), X.energy({ c: 0x3a7aff, e: 0xd8f0ff, I: 1.3, rim: 1.6, core: 0.12, flow: 7, ns: 6, side: THREE.BackSide })); aura.scale.set(0.75, 1.35, 0.7); aura.position.set(-1.29, 0, 0); sw2.add(aura);   /* sw2 = 巨人握柄的點,鎚頭在它前方 1.29 */ g.userData.mats = c.userData.mats.concat([rm]);
    const S = 1.9, hit = 0.26; let boomed = false;
    X.pop(g, 0.95, (t) => {
      /* 掄起 → 砸下(後段加速)→ 撞地微彈 → 收回往上消失 */
      const k = X.ease.in(Math.min(1, t / hit)), back = X.seg(t, 0.62, 0.95);
      g.position.set(tgt.x, 0, tgt.z); g.rotation.y = a + Math.PI / 2;
      const wob = t > hit ? 0.07 * Math.sin((t - hit) * 30) * Math.exp(-(t - hit) * 10) : 0, th = 0.2 - (1 - k) * 1.75 + wob - back * 0.7;
      if (Math.random() < 0.5 * X.q()) { const hp = aura.getWorldPosition(new THREE.Vector3()), r = () => new THREE.Vector3((Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.6); X.bolt(hp.clone().add(r()), hp.clone().add(r()), { life: 0.08, w: 0.05, branches: 0, c: 0x6ab0ff }); }
      sw2.rotation.z = th; sw2.position.set(1.29 + (1 - k) * 0.4, 0.5 + 1.29 * Math.sin(0.2) + (1 - k) * 1.3 + back * 1.6, 0);
      if (!boomed && t >= hit) { boomed = true; X.shake && X.shake(0.35); const top = new THREE.Vector3(tgt.x, 7, tgt.z), dn = new THREE.Vector3(tgt.x, 0.3, tgt.z);
        X.bolt && X.bolt(top, dn, { c: 0x7ab0ff, life: 0.3, w: 0.22 }); X.sigil && X.sigil('ᚦ', tgt.x, 0.06, tgt.z, { c: 0x9ac8ff, e: 0xffffff, life: 0.7, s: 2.2, flat: 1 }); } }, { s: S, in: 0.04, out: 0.18 });
    X.spikes(X.line(f.hx, f.hz, a, 5.4, 7).map((p, i) => Object.assign(p, { d: hit + i * 0.03, s: 1.6, h: 1.8 })), { c: 0x5a5048, e: 0xff9a40, h: 1.4, r: 0.3, life: 1.0, vein: 1 }); } });
  /* ᛗ 人類:替身處站著一男一女兩座石像(人形比例:頭、頸、肩、手臂、腿),牽著手 */
  sw('mannaz', { cast(G, ctx) { const g = new THREE.Group(); const man = X.creature('human', { pal: { skin: 0x9a9284, cloth: 0x8a8274, leg: 0x7a7266, hair: 0x6a6258 }, opt: { hair: 1 }, mat: { rim: 0xffe0b0, rough: 0.9 } }), wom = X.creature('human', { pal: { skin: 0xa09888, cloth: 0x948c7e, trim: 0xb8a070, hair: 0x6a6258 }, opt: { robe: 1, hair: 1, long: 1 }, mat: { rim: 0xffe0b0, rough: 0.9 } });
    man.position.x = 0.32; wom.position.x = -0.32; man.rotation.y = -0.15; wom.rotation.y = 0.15; g.add(man, wom); g.userData.mats = man.userData.mats.concat(wom.userData.mats);
    const a = X.aim(G, ctx); let dd = null; X.pop(g, 3.2, (t) => { g.rotation.y = a; if (!dd && G.decoys && G.decoys.length) dd = G.decoys[G.decoys.length - 1]; if (dd) g.position.set(dd.x, 0, dd.z); else { const h = H(); g.position.set(h.x + 1, 0, h.z); } }, { s: 1.1, in: 0.35 }); } });

  /* ─── 塔羅 ─── */
  sw('chariot', { cast(G, ctx) { const a = X.aim(G, ctx), g = cart(M.gold({ c: 0xb08a30, e: 0xffe0a0, glow: 0.15 }), M.silver({ c: 0xc0c8d8 }));
    team(g, 'sphinx', { pal: { base: 0x1e1e24, belly: 0x2a2a32, skin: 0x2a2a30, cloth: 0xe0c060 }, mat: { rim: 0xc0a0ff } }, { pal: { base: 0xe8e4dc, belly: 0xf4f0e8, skin: 0xe8e0d0, cloth: 0x3a5ac0 }, mat: { rim: 0xffe0a0 } }); drive(g, 0.8, a, -0.5, 2.5); } });
  sw('tIron', { cast(G, ctx) { const a = X.aim(G, ctx), g = cart(M.silver({ c: 0x5a6070, e: 0xff9040, glow: 0.08 }), M.silver({ c: 0x707888, e: 0xffa060 }), true);
    team(g, 'horse', { pal: { base: 0x3a3c44, mane: 0x8a1a10, nose: 0x1a1a20, hoof: 0x101014 }, mat: { rim: 0xff8040, rimK: 0.8 } }); drive(g, 0.85, a, -0.5, 4); } });
  /* 戀人:有翼之心(紅寶石心 + 一對真正的羽翼)沿彈道飛 */
  sw('lovers', { bullet(b) { if (!once('lovers', 0.25)) return; const f = X.ofB(b, 1.2), g = new THREE.Group(), ht = Gm.heart(0.6, 0.32, M.red({ c: 0xe02050, e: 0xffa0c0, glow: 0.35 })); g.add(ht); const w = X.featherWings({ span: 1.5, c: 0xfff0f4, c2: 0xffc8d8, e: 0xff90b0, eI: 0.4, gap: 0.2 }); w.rotation.x = -Math.PI / 2; w.position.z = -0.12; g.add(w);
    X.put(g, 1.6, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } g.position.copy(p); fc(g); w.flap(0.2 + Math.sin(t * 12) * 0.45, 0); g.scale.setScalar(1 + 0.06 * Math.sin(t * 12)); }); } });
  /* 力量:一頭雄獅站在主角身旁,朝施法方向仰頭咆哮 */
  sw('strength', { cast(G, ctx) { const a = X.aim(G, ctx), g = B('cat', { opt: { lion: 1, gait: 'walk' } , mat: { rim: 0xffd080, rimK: 0.7 } }); sunMane(g, 1.6, 2.7, 1, 0.15); X.pop(g, 1.6, (t) => { const h = H(), roar = X.ease.out(X.seg(t, 0.15, 0.4)) * (1 - X.seg(t, 1.1, 1.5)); g.position.set(h.x + Math.cos(a) * 1.1 + Math.sin(a) * 0.6, 0, h.z - Math.sin(a) * 1.1 + Math.cos(a) * 0.6); g.rotation.set(-0.25 * roar, a, 0, 'YXZ'); g.run(t, 0); }, { s: 1.7, in: 0.25 });
    /* 獅身外一層金色光暈(力量),咆哮那一刻朝施法方向推出三圈金色聲浪 */
    const au = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 14), X.energy({ c: 0xffa020, e: 0xfff0b0, I: 1.25, rim: 1.8, core: 0.08, flow: 4, ns: 5, side: THREE.BackSide }));
    X.pop(au, 1.6, (t) => { const h = H(); au.position.set(h.x + Math.cos(a) * 1.1 + Math.sin(a) * 0.6, 0.95, h.z - Math.sin(a) * 1.1 + Math.cos(a) * 0.6); au.scale.set(0.95, 0.85, 1.35); au.rotation.y = a; }, { s: 1.7, in: 0.25 });
    /* 聲浪只是氣勢(力量是增益牌,不打人),環保持小於命中衝擊環的大小,往外擴散,不會讓人以為打中了 */
    [0, 1, 2].forEach(i => X.later(0.22 + i * 0.09, () => { const h = H(), p = { x: h.x + Math.cos(a) * 1.1 + Math.sin(a) * 1.9, z: h.z - Math.sin(a) * 1.1 + Math.cos(a) * 1.9 }; X.shock(p.x, p.z, 0.9 + i * 0.25, { c: 0xffa020, e: 0xfff4c0, I: 1.1, life: 0.5, w: 0.06, ds: 1.8 }); })); } });

  /* ─── 易經 ─── */
  /* 坎:水龍頭(長吻、上下顎、牙、角、鬚、鬃)帶著一串水身沿彈道游;命中時張口咬住 */
  const waterDragon = () => X.creature('dragonHead', { pal: { base: 0x1a5aa8, scale: 0x0e3a6a, belly: 0xd8e8f0, horn: 0xe8e0c0, mane: 0x80d8ff, whisker: 0xd0f0ff }, mat: { rim: 0x90e0ff, rimK: 0.9 } });
  sw('kan', { hit(e) { if (!once('kanHit', 0.8)) return; const g = waterDragon(), h = H(), a = Math.atan2(e.x - h.x, e.z - h.z); X.showCreature(g, 0.7, (t) => { const k = X.ease.out(X.seg(t, 0, 0.2)); g.position.set(h.x + (e.x - h.x) * (0.3 + 0.45 * k), 1.6, h.z + (e.z - h.z) * (0.3 + 0.45 * k)); g.rotation.set(0.35, a, 0, 'YXZ'); g.userData.anim(t, 1); }, { s: 1.6, in: 0.08 }); },
    bullet(b) { const f = X.ofB(b, 1.0), g = waterDragon(), m = g.userData.mats[0], segs = [], hist = [], grp = new THREE.Group(); grp.add(g); grp.userData.mats = g.userData.mats;
      for (let i = 0; i < 9; i++) { const q = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: 0x1a5aa8, roughness: 0.4, transparent: true, emissive: 0x103a70, emissiveIntensity: 0.5 })); q.scale.setScalar(0.26 - i * 0.022); grp.add(q); segs.push(q); grp.userData.mats.push(q.material); }
      X.put(grp, 1.4, (k, t) => { const p = f(); if (!p) { grp.visible = false; return; } hist.unshift(p.clone()); if (hist.length > 40) hist.pop(); g.position.copy(p); g.rotation.y = head(b); g.scale.setScalar(1.05); g.userData.anim(t, 1); segs.forEach((q, i) => { const hp = hist[Math.min(hist.length - 1, i + 2)]; q.position.copy(hp); q.position.y += Math.sin(t * 14 - i * 0.7) * 0.08; }); }); } });
  /* 兩儀:一白一黑兩尾錦鯉繞主角游,頭朝游動方向 */
  sw('iTwo', { cast() { const life = 5; [{ base: 0xf4f0ea, spot: 0xe0401a, head: 0xf4f0ea, fin: 0xf8e8d8 }, { base: 0x18181e, spot: 0xf0f0f0, head: 0x18181e, belly: 0x2a2a30, fin: 0x404048 }].forEach((pal, i) => { const g = B('fish', { pal, opt: { koi: 1, barbel: 1, len: 1 }, mat: { rim: i ? 0xc0c0ff : 0xffe0c0, rimK: 0.7 } });
    X.pop(g, life, (t) => { const h = H(), a = t * 2.2 + i * Math.PI; g.position.set(h.x + Math.sin(a) * 1.7, 0.9 + 0.2 * Math.sin(t * 3 + i), h.z + Math.cos(a) * 1.7); g.rotation.y = a + Math.PI / 2; g.run(t, 1); }, { s: 1.3 }); }); } });
  /* 大畜:一頭被韁繩套住的青銅公牛落在區域上(大畜 = 蓄養大物) */
  sw('iDaxu', { zone(z) { if (!once('iDaxu', 1.5)) return; const a = X.zoneA(z), g = B('bull', { pal: { base: 0x7a5a30, belly: 0x8a6a3a, horn: 0xe8d8a8, hump: 0x6a4a28 }, mat: { rim: 0xffc060, rimK: 0.7, metal: 0.4, rough: 0.45 } }); const rope = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 6, 20), new THREE.MeshStandardMaterial({ color: 0xc8a060, transparent: true })); rope.position.set(0, 0.62, 0.82); rope.rotation.x = 0.4; g.userData.c.add(rope); g.userData.mats.push(rope.material);
    X.pop(g, 1.4, (t) => { g.position.set(z.x, 2.2 * (1 - X.ease.in(X.seg(t, 0, 0.06))), z.z); g.rotation.y = a; g.run(0, 0); }, { s: 1.8, in: 0.02 });
    /* 青銅牛落地時全身一層金光(大畜 = 蓄積),落地瞬間金色衝擊環 */
    const au = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 14), X.energy({ c: 0xffa020, e: 0xfff0b0, I: 1.2, rim: 1.8, core: 0.08, flow: 3, ns: 5, side: THREE.BackSide }));
    X.pop(au, 1.4, (t) => { au.position.set(z.x, 0.8 + 2.2 * (1 - X.ease.in(X.seg(t, 0, 0.06))), z.z); au.scale.set(0.9, 0.85, 1.45); au.rotation.y = 0.5; }, { s: 1.8, in: 0.05 });
    /* 落地和傷害同一刻(0.86 第二版:原本晚 0.14 秒落地,衝擊環比傷害晚) */
    X.later(0.05, () => { X.shock(z.x, z.z, 2.6, { c: 0xffa020, e: 0xfff4c0, I: 1.5, life: 0.5, w: 0.08, ds: 1.2 }); }); } });
  /* 乾:青銅巨掌,掌心朝前、五指向上,沿彈道推出去 */
  sw('qian', { bullet(b) { const s = D.state('aug3:qian'); s.n = (X.now - (s.t || -9) < 0.6 ? (s.n || 0) + 1 : 0); s.t = X.now; const f = X.ofB(b, 1.0), g = new THREE.Group(), c = X.creature('hand', { pal: { base: 0xa07838, knuckle: 0xb88a40, nail: 0xd8b060 }, mat: { rim: 0xffd080, rimK: 0.8, metal: 0.45, rough: 0.4 } }); c.rotation.x = -Math.PI / 2; c.position.y = 0.1; g.add(c); g.userData.mats = c.userData.mats; const big = s.n >= 2 ? 1.5 : 1.05;
    X.put(g, 0.9, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } g.position.copy(p); g.rotation.y = head(b); g.scale.setScalar(big * X.ease.back(X.seg(t, 0, 0.1))); }); } });

  /* ─── 占星 ─── */
  /* 牡羊:金角牡羊從主角身邊低頭衝出 3.5 格 */
  sw('aries', { cast(G, ctx) { const a = X.aim(G, ctx), g = B('ram', { pal: { base: 0xd8c8a8, face: 0xc8b090, horn: 0xe0a840 }, opt: { gait: 'charge' }, mat: { rim: 0xff8040, rimK: 0.8 } }); aura(g, 0xff4a10, 0xffd080, 0.55, 0.55, 0.55, 0.95, 0.8); sunMane(g, 0.7, 2.0, 0.75, 0.05); charge(g, 0.7, a, 0, 3.5, { s: 1.8, pitch: () => 0.15 }); } });
  /* 獅子:雄獅撲向前方 3 格 */
  sw('leo', { cast(G, ctx) { const a = X.aim(G, ctx), g = B('cat', { opt: { lion: 1, gait: 'pounce' }, pal: { base: 0xe0a848, mane: 0xa04a10 }, mat: { rim: 0xffb040, rimK: 0.9, em: 0x6a2a00, emI: 0.35 } }); aura(g, 0xff8a10, 0xfff0a0, 0.55, 0.55, 0.6, 1.0, 1.35); sunMane(g, 0.9, 2.6, 1, 0.02); charge(g, 0.75, a, 0, 3, { s: 1.8, dur: 0.5, y: (q) => Math.sin(q * Math.PI) * 0.9, pitch: (q) => -0.35 * Math.cos(q * Math.PI) }); } });
  /* 巨蟹:一隻甲殼巨蟹擋在主角前方,兩隻大鉗開合 */
  sw('cancer', { cast(G, ctx) { const a = X.aim(G, ctx), g = B('crab', { pal: { base: 0xc8401a, shell: 0xe86a3a }, mat: { rim: 0x90e0ff, rimK: 0.6 } }); X.pop(g, 1.6, (t) => { const h = H(); g.position.set(h.x + Math.sin(a) * 0.9, 0, h.z + Math.cos(a) * 0.9); g.rotation.y = a; g.run(t, 1); }, { s: 1.6, in: 0.25 }); } });
  /* 天蠍 / 冥王天蠍:一條真正的蠍尾(甲殼節 + 毒囊 + 彎鉤)從主角身後翻過頭頂,往施法方向螫下去 */
  const scorp = (pal, life, s) => (G, ctx) => { const a = X.aim(G, ctx), g = B('scorpTail', { pal, mat: { rim: pal.rim, rimK: 0.9 } }), c = g.userData.c; aura(g, pal.bulb, pal.rim, 0.5, 0.45, 0.6, 0.6, 1.0); X.pop(g, life, (t) => { const h = H(), k = Math.max(0, Math.sin(Math.min(1, t / (life * 0.7)) * Math.PI)); g.position.set(h.x - Math.sin(a) * 0.7 + Math.cos(a) * 0.8, 0, h.z - Math.cos(a) * 0.7 - Math.sin(a) * 0.8); g.rotation.y = a; c.userData.curl = 0.6 + 0.9 * k; g.run(t, 1); }, { s, in: 0.15 }); };
  sw('scorpio', { cast: scorp({ base: 0x6a3a8a, plate: 0x9a5ab8, bulb: 0x70e040, tip: 0x1a3008, rim: 0x90ff60 }, 1.3, 3.2) });
  sw('aPlutoScorp', { cast: scorp({ base: 0x5a2070, plate: 0x8a30a8, bulb: 0xc040ff, tip: 0x200820, rim: 0xff80ff }, 1.4, 3.5) });
  /* 雙魚:兩尾魚(頭、背鰭、胸鰭、尾鰭)繞主角游 */
  sw('pisces', { cast() { [{ base: 0x3a8ad0, belly: 0xd0f0ff, head: 0x3a8ad0, fin: 0x90d0ff }, { base: 0x40a090, belly: 0xd0fff0, head: 0x40a090, fin: 0xa0f0d8 }].forEach((pal, i) => { const g = B('fish', { pal, opt: { scales: 1, len: 1 }, mat: { rim: 0xc0f0ff, rimK: 0.7 } }); X.pop(g, 1.8, (t) => { const h = H(), a = t * 3 + i * Math.PI; g.position.set(h.x + Math.sin(a) * 1.6, 1.0, h.z + Math.cos(a) * 1.6); g.rotation.y = a + Math.PI / 2; g.run(t, 1); }, { s: 1.3 }); }); } });
  /* 金牛:金色公牛低頭衝出 4 格 */
  sw('taurus', { cast(G, ctx) { const a = X.aim(G, ctx), g = B('bull', { pal: { base: 0x987028, belly: 0xa8822e, hump: 0x7a5618, horn: 0xf0e8d0 }, mat: { rim: 0xffd080, rimK: 0.8, metal: 0.4, rough: 0.45 } }); aura(g, 0xc08020, 0xffe8a0, 0.55, 0.6, 0.6, 1.0, 0.85); charge(g, 0.7, a, -0.5, 4, { s: 1.8, pitch: () => 0.18 }); } });
  /* 摩羯:山羊前身 + 魚尾的摩羯獸從敵人腳下躍出 */
  sw('capricorn', { hit(e) { if (!once('capricorn', 1)) return; const h = H(), g = B('capricorn', { mat: { rim: 0xc0ffd0, rimK: 0.8 } }); X.pop(g, 1.0, (t) => { g.position.set(e.x, -1.4 * (1 - X.ease.back(X.seg(t, 0, 0.2))), e.z); g.rotation.set(-0.3, Math.atan2(e.x - h.x, e.z - h.z), 0, 'YXZ'); g.run(t, 1); }, { s: 1.8, in: 0.02 }); } });

  /* ─── 煉金 ─── */
  const raven = (span) => { const g = new THREE.Group(), c = X.creature('bird', { pal: { base: 0x14121a, breast: 0x1c1a24, head: 0x14121a, beak: 0x2a2830, leg: 0x2a2830 }, opt: { hook: 1, wing: { c: 0x18161f, c2: 0x23212c, e: 0x1a2a14, eI: 0.25 } }, mat: { rim: 0x90ff60, rimK: 0.8 } }); c.scale.setScalar(span / 1.5); c.position.y = -0.55 * span / 1.5; g.add(c); g.userData.mats = c.userData.mats; g.userData.c = c; return g; };
  const dove = (span) => { const g = new THREE.Group(), c = X.creature('bird', { pal: { base: 0xf6f6f2, breast: 0xffffff, head: 0xf6f6f2, beak: 0xe0b090, leg: 0xe08080 }, opt: { beakL: 0.66, wing: { c: 0xffffff, c2: 0xeef4ff, e: 0xb0d0ff, eI: 0.3 } }, mat: { rim: 0xd0e8ff, rimK: 0.8 } }); c.scale.setScalar(span / 1.5); c.position.y = -0.55 * span / 1.5; g.add(c); g.userData.mats = c.userData.mats; g.userData.c = c; return g; };
  sw('putrefy', { bullet(b) { const f = X.ofB(b, 1.1), g = raven(2.0); X.put(g, 1.6, (k, t) => { const p = f(); if (!p) { g.visible = false; return; } g.position.copy(p); g.rotation.y = head(b); g.userData.c.userData.anim(t, 1); }); } });
  sw('alNigredo2', { zone(z) { if (!once('aug3alNigredo2', 2)) return; const life = Math.min(8, z.life || 8), a = X.zoneA(z), g = raven(2.2); aura(g, 0x2a9a20, 0xb8ff80, 0.15, 1.25, 0.55, 0.9, 1.0);   /* 0.86 第二版:黑鴉外圍一層腐綠光(黑化),原本只有黑鴉會被白光吃掉 */
    [0, 1, 2, 3].forEach(i => X.later(0.3 + i * 1.6, () => X.shock(z.x, z.z, 2.2, { c: 0x3aa020, e: 0xc8ff90, I: 1.2, life: 0.9, w: 0.06, ds: 0.6 })));
    X.pop(g, life, (t) => { g.position.set(z.x, 2.1 + 0.15 * Math.sin(t * 1.7), z.z);   /* 盤旋在毒區正上方,不再站在怪群裡穿模 */ g.rotation.y = a + 0.4 * Math.sin(t * 0.8); g.userData.c.userData.anim(t * 0.7, 1); }, { s: 1.1 }); } });
  sw('alNigredo3', { zone(z) { if (!once('aug3alNigredo3', 3)) return; const life = Math.min(5, z.life || 5), h = H(), g = raven(4.5); X.pop(g, life, (t) => { const a = t * 0.9; g.position.set(h.x + Math.sin(a) * 3, 3.6, h.z - 1 + Math.cos(a) * 2); g.rotation.set(0, a + Math.PI / 2, -0.25, 'YXZ'); g.userData.c.userData.anim(t * 0.6, 1); }, { s: 1, in: 0.4 }); } });
  sw('alAlbedo2', { cast(G, ctx) { const a = X.aim(G, ctx), g = dove(2.4); X.pop(g, 1.3, (t) => { const h = H(), d = 0.5 + t * 2.4; g.position.set(h.x + Math.sin(a) * d, 2.0 + t * 0.6, h.z + Math.cos(a) * d); g.rotation.set(-0.15, a, 0, 'YXZ'); g.userData.c.userData.anim(t, 1); }, { s: 1 }); } });
  sw('alAlbedo3', { cast(G, ctx) { const a = X.aim(G, ctx); [0, 1, 2].forEach(i => { const g = dove(i ? 2.2 : 3.4); X.pop(g, 1.8, (t) => { const h = H(), d = 0.5 + t * 2.2, sd = i === 1 ? 1.4 : i === 2 ? -1.4 : 0; g.position.set(h.x + Math.sin(a) * d + Math.cos(a) * sd, 2.6 + t * 0.5 - Math.abs(sd) * 0.3, h.z + Math.cos(a) * d - Math.sin(a) * sd); g.rotation.set(-0.15, a, 0, 'YXZ'); g.userData.c.userData.anim(t + i * 0.2, 1); }, { s: 1, d: i * 0.08 }); }); } });
  /* 青銅魔像:厚肩、桶胸、長臂、短腿、發光眼的青銅魔像站在主角身後 */
  sw('alBronze', { cast() { const g = B('golem', { pal: { base: 0x5a3c20, plate: 0x8a6430, rivet: 0xc8a050 }, mat: { rim: 0xffa060, rimK: 0.5, metal: 0.35, rough: 0.55 } });   /* 0.86 第二版:青銅色壓暗、反光降低,三格高的魔像離鏡頭近,原本反光加泛光過曝 */ X.pop(g, 5, (t) => { const h = H(); g.position.set(h.x - Math.sin(h.a) * 0.9, 0, h.z - Math.cos(h.a) * 0.9); g.rotation.y = h.a + 0.08 * Math.sin(t); }, { s: 3, in: 0.4 }); } });
  /* 化學婚禮:日王(金冠紅袍)與月后(銀冠藍袍、長髮)兩尊半身像立在主角兩側,身後各一輪日、月 */
  sw('alWedding', { zone(z) { if (!once('aug3alWedding', 3)) return; const life = Math.min(6, z.life || 6), a0 = X.hero().a;
    [[1, { skin: 0xf0c8a0, cloth: 0xb02818, trim: 0xf0c040, hair: 0x6a3a10, crown: 0xf0c040 }, {}, 0xffc040], [-1, { skin: 0xf0dccc, cloth: 0x3a5ab0, trim: 0xd0d8e8, hair: 0x2a2a3a, crown: 0xd8e0f0 }, { long: 1 }, 0xc0d8ff]].forEach(([sd, pal, o2, rc]) => {
      const g = X.creature('human', { pal, opt: Object.assign({ robe: 1, crown: 1, hair: 1 }, o2), mat: { rim: rc, rimK: 0.8 } }); const disc = sd > 0 ? Gm.disc(0.62, 0.06, M.gold({ c: 0xf0b030, glow: 0.5 })) : Gm.crescent(0.62, 0.08, 0.12, M.silver({ c: 0xd8e0f0, glow: 0.4 })); disc.position.set(0, 1.8, -0.22); g.add(disc);   /* 日輪像光環一樣立在國王頭後(面朝前),月牙立在王后頭後 */
      const at = X.beside(a0, sd * 1.5, -0.2); X.showCreature(g, life, (t) => { const h = at(); g.position.set(h.x, 0, h.z); g.rotation.y = h.a - sd * 0.35; if (sd < 0) disc.rotation.z = 0.3 * Math.sin(t * 0.8); }, { s: 1.1, in: 0.4 }); }); } });
});
