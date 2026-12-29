/* ============================================
   秘儀地城 · 典藏加強第二輪:煉金(04uCb)
   每招一個 1.5~4 格大的實體主角,都是真正的煉金器物或金屬:
   硫磺晶簇、汞珠、鹽晶方塊、鉛球、錫盾、鐵釘、赤銅鏡、月銀、金錠、坩堝、燒瓶、蒸餾器、鐘罩、研缽、酒桶、琥珀晶塊、
   鋼針、青銅巨人、汞齊、渡鴉、白鴿、黃金螺旋、紅丹、賢者之石、煉金爐、日王月后。
============================================ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on || !ArcDirector.X.pop) return;
  const D = ArcDirector, X = D.X, V = ArcVfx, M = X.M, Gm = X.G, add2 = X.add2, TAU = Math.PI * 2;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const H = () => X.hero(), fc = X.faceCam;
  const once = (k, gap) => { const s = D.state('aug2:' + k); if (s.t != null && X.now - s.t < (gap || 0.5)) return false; s.t = X.now; return true; };
  const chrome = (o) => M.silver(Object.assign({ c: 0xe0e4f0, e: 0xffffff, metal: 0.7, rimK: 2.4, glow: 0.16 }, o || {}));
  /* 0.86:玻璃改用真正透明的材質(淡色、低粗糙、不寫深度),看得到瓶裡的液體;原本的實體材質加亮邊後整瓶不透明、像白色球拍 */
  const glassM = (c, e, o) => { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(c), emissive: new THREE.Color(e || 0xffffff), emissiveIntensity: 0.06, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide }); m.userData.glass = 1; return m; };
  const liquid = (c, e) => M.red({ c, e, glow: 0.45, metal: 0.1 });
  const brass = (o) => M.gold(Object.assign({ c: 0xb08a40, e: 0xffd890, metal: 0.55, glow: 0.15 }, o || {}));
  const lead = (o) => M.silver(Object.assign({ c: 0x5a5e68, e: 0x9aa0c0, metal: 0.5, glow: 0.04 }, o || {}));
  const copperM = (o) => M.gold(Object.assign({ c: 0xb86a40, e: 0x80ffd0, metal: 0.6, glow: 0.12 }, o || {}));
  const goldM = (o) => M.gold(Object.assign({ c: 0xe0a830, e: 0xfff0a0, glow: 0.3 }, o || {}));
  const rubyM = (o) => M.red(Object.assign({ c: 0xc01828, e: 0xff8090, glow: 0.5, metal: 0.3, rimK: 2.6 }, o || {}));
  const ceramic = (o) => M.stone(Object.assign({ c: 0xc0a080, e: 0xffa060, vein: 0.3, metal: 0 }, o || {}));
  const flask = (r, neck, liq) => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), glassM(0xc0e8ff, 0xffffff))); const n = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.25, r * 0.28, neck, 14, 1, true), glassM(0xc0e8ff, 0xffffff)); n.position.y = r + neck / 2 - r * 0.1; g.add(n); const l = new THREE.Mesh(new THREE.SphereGeometry(r * 0.85, 18, 10, 0, TAU, Math.PI * 0.45, Math.PI * 0.55), liq); g.add(l); const cork = Gm.rod(r * 0.2, r * 0.22, M.wood()); cork.position.y = r + neck; g.add(cork); return g; };
  const sigilM = (ch, s, c, e) => new THREE.Mesh(new THREE.PlaneGeometry(s, s), X.glyphMat(ch, { c, e, I: 1.6 }));
  const follow = (b, y, obj, upd, life) => { const f = X.ofB(b, y); X.put(obj, life || 2.2, (k, t) => { const p = f(); if (!p) { obj.visible = false; return; } obj.position.copy(p); if (upd) upd(t); }); };
  /* 0.86 第二版:這五招(腐化、黑化二三、白化二三)已由建模層換成實體渡鴉、白鴿;這裡的舊球體鳥連同羽翼不再畫(原本身體被隱藏但羽翼還在,疊出一對淺色假翅膀) */
  const bird = (m, wc, we, span) => { if (X.creature) return new THREE.Group(); const g = new THREE.Group(), b = Gm.ball(0.45, m); b.scale.set(0.8, 0.8, 1.3); g.add(b); const hd = Gm.ball(0.26, m); hd.position.set(0, 0.35, 0.5); g.add(hd); const bk = Gm.cone(0.08, 0.3, m, 6); bk.rotation.x = Math.PI / 2; bk.position.set(0, 0.32, 0.8); g.add(bk); const w = X.wings({ span: span || 2.4, c: wc, e: we, I: 0.95, n: 8 }); w.position.y = 0.25; w.rotation.x = -0.2; g.add(w); g.userData.w = w; for (let i = 0; i < 5; i++) { const t = Gm.box(0.08, 0.04, 0.9, m); t.position.set((i - 2) * 0.09, 0.05, -0.9); t.rotation.y = (i - 2) * 0.18; g.add(t); } return g; };
  const sunDisc = (r, m) => { const g = new THREE.Group(); g.add(Gm.disc(r, 0.18, m)); for (let i = 0; i < 16; i++) { const c = Gm.cone(r * 0.14, r * (i % 2 ? 0.5 : 0.8), m, 4), a = i / 16 * TAU; c.position.set(Math.cos(a) * r * (i % 2 ? 1.2 : 1.35), Math.sin(a) * r * (i % 2 ? 1.2 : 1.35), 0); c.rotation.z = a - Math.PI / 2; g.add(c); } return g; };
  const ingot = (m) => { const sh = new THREE.Shape(); sh.moveTo(-0.5, 0); sh.lineTo(0.5, 0); sh.lineTo(0.38, 0.3); sh.lineTo(-0.38, 0.3); sh.lineTo(-0.5, 0); const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 1 }); geo.translate(0, -0.15, -0.22); return new THREE.Mesh(geo, m); };

  /* 🜍 硫:落點冒出一叢 1.8 格的硫磺晶簇(黃色八面晶體),晶尖燃火 */
  add2('sulfur', { zone(z) { if (!once('sulfur', 0.8)) return; const g = new THREE.Group(), m = M.gold({ c: 0xe8d040, e: 0xffa020, metal: 0.2, glow: 0.3, rimK: 2.2 }); for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.35 + (i % 3) * 0.12, 0), m), a = i / 8 * TAU, r = i ? 0.5 : 0; c.scale.set(0.6, 1.6, 0.6); c.position.set(Math.cos(a) * r, 0.4 + (i ? 0 : 0.3), Math.sin(a) * r); c.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.5); g.add(c); }
    X.pop(g, Math.min(2.2, z.life || 2), () => { g.position.set(z.x, 0, z.z); }, { s: 1.5, in: 0.15 }); } });

  /* ☿ 汞:三顆汞珠是 0.9 格的鏡面水銀珠(實體、會晃動變形) */
  add2('azoth', { bullet(b) { const d = Gm.ball(0.4, chrome()); follow(b, 0.9, d, (t) => { d.scale.set(1 + 0.15 * Math.sin(t * 30), 1 - 0.15 * Math.sin(t * 30), 1.4); d.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); }); } });

  /* 🜔 鹽:身邊 2 格處立起八塊 0.7 格的白鹽立方晶,圍成鹽圈 */
  add2('salt', { zone(z) { if (!once('salt', 1)) return; const life = Math.min(3.2, z.life || 3); X.circlePts(z.x, z.z, 2.0, 8).forEach((p, i) => { const c = Gm.box(0.6, 0.6, 0.6, M.silver({ c: 0xf4f2ee, e: 0xd0f0ff, metal: 0.1, rimK: 2.4, glow: 0.1 })); X.pop(c, life, (t) => { c.position.set(p.x, 0.5 + 0.1 * Math.sin(t * 3 + i), p.z); c.rotation.set(0.6, t * 0.8 + i, 0.6); }, { s: 1.2, d: i * 0.03 }); }); } });

  /* ♄ 鉛:慢速鉛球是一顆 1.4 格的暗灰鉛球(刻 ♄) */
  add2('lead', { cast() { const g = new THREE.Group(); g.add(Gm.ball(0.8, lead({ c: 0x50545e, glow: 0.08, metal: 0.35, rimK: 2.8 }))); const s0 = sigilM('♄', 0.9, 0x202030, 0xe0e8ff); s0.position.z = 0.82; g.add(s0); X.pop(g, 0.5, (t) => { const h = H(); g.position.set(h.x, 2.6 - 1.4 * X.ease.in(X.seg(t, 0.15, 0.5)), h.z - 0.5); fc(s0); }, { s: 1.5, in: 0.12, out: 0.1 }); },
    bullet(b) { const g = new THREE.Group(); g.add(Gm.ball(0.75, lead({ c: 0x7a7e88, glow: 0.2, metal: 0.35, rimK: 2.6 }))); const s = sigilM('♄', 0.8, 0x303040, 0xc0c8ff); s.position.z = 0.72; g.add(s); follow(b, 0.8, g, (t) => { g.rotation.set(-t * 5, Math.atan2(b.vx || 0, b.vz || -1), 0, 'YXZ'); }, 4); } });

  /* ♃ 錫:身前一面 2 格的圓形錫盾(盾面 ♃、鉚釘一圈) */
  add2('tin', { cast() { const g = new THREE.Group(), m = M.silver({ c: 0xb8bcc4, e: 0xe0f0ff, metal: 0.7 }); g.add(Gm.disc(0.95, 0.12, m)); g.add(Gm.ring(0.95, 0.07, m)); for (let i = 0; i < 12; i++) { const r = Gm.ball(0.05, m), a = i / 12 * TAU; r.position.set(Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0.08); g.add(r); } const s = sigilM('♃', 0.9, 0x404858, 0xe0f0ff); s.position.z = 0.08; g.add(s);
    X.pop(g, 1.6, (t) => { const h = H(); g.position.set(h.x + Math.sin(h.a) * 0.8, 1.3, h.z + Math.cos(h.a) * 0.8); fc(g); }, { s: 1.2 }); } });

  /* ♂ 鐵:每一發霰彈是一根 0.9 格的鐵釘(釘帽 + 四稜釘身) */
  add2('iron', { bullet(b) { const g = new THREE.Group(), m = M.silver({ c: 0x7a6a60, e: 0xff8040, metal: 0.8 }); const n = Gm.cone(0.06, 0.8, m, 4); n.rotation.x = Math.PI / 2; g.add(n); const hd = Gm.disc(0.12, 0.05, m); hd.position.z = -0.4; hd.rotation.x = 0; g.add(hd); follow(b, 0.9, g, (t) => { g.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); g.rotateZ(t * 10); g.scale.setScalar(2.4); }, 1.5); } });

  /* ♀ 銅:頭頂一面 2 格的赤銅手鏡(邊緣銅綠、柄下十字) */
  add2('copper', { cast() { const g = new THREE.Group(), m = copperM(); g.add(Gm.ring(0.6, 0.1, m)); g.add(Gm.disc(0.56, 0.05, M.gold({ c: 0xe8a080, e: 0xfff0e0, metal: 0.95, glow: 0.2 }))); const st = Gm.box(0.12, 0.8, 0.1, m); st.position.y = -1.0; g.add(st); const cr = Gm.box(0.55, 0.12, 0.1, m); cr.position.y = -1.0; g.add(cr);
    X.pop(g, 1.3, () => { const h = H(); g.position.set(h.x + 0.6, 2.4, h.z - 0.4); fc(g); }, { s: 1.3 }); } });

  /* ☽ 銀:凍結處綻開一枚 1.6 格的月銀晶冠(銀色新月 + 一圈冰晶) */
  add2('silver', { hit(e) { if (!once('silver', 0.5)) return; const g = new THREE.Group(); g.add(Gm.crescent(0.6, 0.1, 0.12, chrome())); for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), M.ice()), a = i / 6 * TAU; c.scale.set(0.6, 1.8, 0.6); c.position.set(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0); c.rotation.z = a - Math.PI / 2; g.add(c); }
    X.pop(g, 1.5, (t) => { g.position.set(e.x, 1.6, e.z + 0.4); fc(g); g.rotateZ(t * 0.6); }, { s: 1.2 }); } });

  add2('iron', { cast(G, ctx) { const a = X.aim(G, ctx), g = new THREE.Group(), m = M.silver({ c: 0x4a3a34, e: 0xff7030, metal: 0.4, glow: 0.05, rimK: 2.6 }); for (let i = 0; i < 7; i++) { const n = new THREE.Group(), sp = Gm.cone(0.09, 1.3, m, 4); sp.rotation.x = Math.PI / 2; n.add(sp); const hd = Gm.disc(0.18, 0.07, m); hd.rotation.x = 0; hd.position.z = -0.65; n.add(hd); n.rotation.y = (i - 3) * 0.16; n.position.set(Math.sin((i - 3) * 0.16) * 0.6, 0, Math.cos((i - 3) * 0.16) * 0.6); g.add(n); }
    X.pop(g, 0.45, (t) => { const h = H(); g.position.set(h.x + Math.sin(a) * (1.4 + 2 * t) + 1.2, 1.8, h.z + Math.cos(a) * (1.4 + 2 * t) + 0.8); g.rotation.y = a; }, { s: 2.0, in: 0.06, out: 0.15 }); } });

  /* ☉ 金:穿透金光的前端是一塊 1.2 格的金錠翻轉著飛 */
  add2('gold', { cast(G, ctx) { const a = X.aim(G, ctx), ig = ingot(goldM({ glow: 0.4 })); X.pop(ig, 0.55, (t) => { const h = H(), k = X.ease.in(X.seg(t, 0.15, 0.5)); ig.position.set(h.x + Math.sin(a) * 3 * k, 2.2 - 1.2 * k, h.z + Math.cos(a) * 3 * k); ig.rotation.set(t * 3, a, 0, 'YXZ'); }, { s: 2.4, in: 0.1, out: 0.1 }); },
    bullet(b) { const g = ingot(goldM()); follow(b, 1.0, g, (t) => { g.rotation.set(t * 8, Math.atan2(b.vx || 0, b.vz || -1), 0, 'YXZ'); g.scale.setScalar(2.2); }, 1.6); } });

  /* 煅燒:腳下架起一只 1.8 格的陶土坩堝(三足、坩堝內燒紅) */
  add2('calcine', { cast() { const h = H(), g = new THREE.Group(), cer = ceramic(); const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.4, 0.9, 20, 1, true), M.stone({ c: 0xc0a080, e: 0xffa060, vein: 0.3, metal: 0, side: THREE.DoubleSide })); pot.position.y = 1.0; g.add(pot); const hot = new THREE.Mesh(new THREE.CircleGeometry(0.62, 20), M.red({ c: 0xff5010, e: 0xffd060, glow: 1.2 })); hot.rotation.x = -Math.PI / 2; hot.position.y = 1.3; g.add(hot); [0, 1, 2].forEach(i => { const a = i / 3 * TAU, l = Gm.rod(0.6, 0.06, lead()); l.position.set(Math.cos(a) * 0.45, 0.3, Math.sin(a) * 0.45); g.add(l); });
    X.pop(g, 1.0, () => { g.position.set(h.x + 1.6, 0, h.z - 0.6); }, { s: 1.8, in: 0.12 }); } });

  /* 溶解:王水池上方一只 1.8 格的圓底燒瓶翻倒,綠色王水往下倒 */
  add2('dissolve', { zone(z) { if (!once('dissolve', 1)) return; const f = flask(0.6, 0.7, liquid(0x40c040, 0xd0ff80)); X.pop(f, Math.min(3.2, z.life || 3), (t) => { f.position.set(z.x - 0.5, 2.6, z.z + 0.6); f.rotation.z = -2.2 * X.ease.inOut(X.seg(t, 0, 0.5)); }, { s: 1.4 }); } });

  /* 腐化:黑霧彈前端是一隻 1.8 格展翼的黑渡鴉 */
  add2('putrefy', { bullet(b) { const g = bird(M.dark({ c: 0x18141c, e: 0x90ff60, glow: 0 }), 0x201828, 0xa0ff80, 2.2); follow(b, 1.1, g, (t) => { g.rotation.y = Math.atan2(b.vx || 0, b.vz || -1); g.userData.w.flap(Math.sin(t * 16) * 0.5, 0); g.scale.setScalar(1.8); }); } });

  /* 分離:頭頂一只 2 格的蒸餾曲頸瓶從中間被拉開成兩半(兩只燒瓶往兩邊飛) */
  add2('separate', { cast() { const h = H(); [-1, 1].forEach(sd => { const f = flask(0.45, 0.5, liquid(sd < 0 ? 0x4080ff : 0xff6040, 0xffffff)); X.pop(f, 1.0, (t) => { const k = X.ease.out(X.seg(t, 0.1, 0.5)); f.position.set(h.x + sd * (0.4 + 1.4 * k), 2.4, h.z - 0.5); f.rotation.z = -sd * 0.8 * k; }, { s: 1.4 }); }); } });

  /* 蒸餾:身邊立起一座 2.4 格的銅製蒸餾器(鍋身 + 圓頂 + 彎管),管口滴出蒸餾液 */
  const alembic = () => { const g = new THREE.Group(), m = copperM({ e: 0xffd0a0 }); const pot = Gm.ball(0.55, m); pot.position.y = 0.6; pot.scale.y = 0.9; g.add(pot); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 10, 0, TAU, 0, Math.PI / 2), m); dome.position.y = 1.15; g.add(dome); const pts = [V3(0, 1.5, 0), V3(0.3, 1.7, 0), V3(0.9, 1.5, 0), V3(1.4, 0.9, 0)]; g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.06, 6, false), m)); const rc = flask(0.25, 0.2, liquid(0x80d0ff, 0xffffff)); rc.position.set(1.45, 0.4, 0); g.add(rc); return g; };
  add2('distill', { cast() { const h = H(), g = alembic(); X.pop(g, 1.4, () => { g.position.set(h.x - 1.4, 0, h.z - 0.3); }, { s: 1.4, in: 0.2 }); } });

  /* 昇華:閃現起點罩下一個 2 格高的玻璃鐘罩,裡面的人影化成煙 */
  add2('sublime', { cast() { const h = H(), g = new THREE.Group(); const bell = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 12, 0, TAU, 0, Math.PI / 2), glassM(0xa0c8f0, 0xffffff, { a: 0.6, rimK: 3 })); bell.scale.y = 1.8; g.add(bell); const knob = Gm.ball(0.12, brass()); knob.position.y = 1.5; g.add(knob); const base = Gm.disc(0.9, 0.1, brass()); base.rotation.x = Math.PI / 2; g.add(base);
    X.pop(g, 1.1, () => { g.position.set(h.x, 0, h.z); }, { s: 1.9, in: 0.1 }); } });

  /* 結合:鎖定處一只 1.6 格的石研缽 + 杵,把怪「搗」在一起 */
  add2('conjoin', { cast(G, ctx) { const f = X.front(G, ctx, 3), e = X.nearest(f.x, f.z, 1, 4)[0], p = e ? e : f, g = new THREE.Group(), m = M.stone({ c: 0xb8b0a8, e: 0xd0a0ff, vein: 0.5, glow: 0.12, rimK: 2 }); const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.8, 18, 10, 0, TAU, Math.PI / 2, Math.PI / 2), M.stone({ c: 0xc8c0b8, e: 0xd0a0ff, vein: 0.5, glow: 0.15, rimK: 2, side: THREE.DoubleSide })); bowl.position.y = 0.8; g.add(bowl); const lip = Gm.ring(0.8, 0.09, m); lip.rotation.x = Math.PI / 2; lip.position.y = 0.8; g.add(lip); const mix = new THREE.Mesh(new THREE.CircleGeometry(0.7, 28), X.energy({ c: 0xa040ff, e: 0xffc0ff, I: 1.1, flow: 3 })); mix.rotation.x = -Math.PI / 2; mix.position.y = 0.55; g.add(mix); const pe = Gm.rod(1.4, 0.13, m); g.add(pe);
    X.pop(g, 1.0, (t) => { g.position.set(p.x, 0, p.z + 1.3); mix.rotation.z = t * 4; pe.position.set(0.2, 1.3 - 0.4 * Math.abs(Math.sin(t * 12)), 0); pe.rotation.z = 0.4; }, { s: 1.9 }); } });

  /* 發酵:鎖定處一只 1.6 格的木酒桶越脹越大,桶箍繃緊 */
  add2('ferment', { zone(z) { if (!once('ferment', 1)) return; const life = Math.min(3.2, z.life || 3), g = new THREE.Group(), w = M.wood({ c: 0x8a5a30, e: 0xd0ff80 }); const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 18), w); body.position.y = 0.6; g.add(body); const belly = Gm.ball(0.66, w); belly.scale.y = 0.75; belly.position.y = 0.6; g.add(belly); [0.15, 0.6, 1.05].forEach(y => { const r = Gm.ring(y === 0.6 ? 0.68 : 0.57, 0.04, lead()); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); });
    X.pop(g, life, (t) => { g.position.set(z.x, 0, z.z); const sw = 1 + 0.35 * (t / life) + 0.04 * Math.sin(t * 14); body.scale.set(sw, 1, sw); belly.scale.set(sw, 0.75, sw); }, { s: 1.3 }); } });

  /* 凝結:被凝固的怪罩在一塊 1.6 格的琥珀晶塊裡 */
  add2('coagulate', { hit(e) { const c = Gm.box(1, 1.1, 1, M.gold({ c: 0xd08a20, e: 0xffe0a0, metal: 0.3, a: 0.6, glow: 0.2, side: THREE.DoubleSide, rimK: 2.4 })); X.pop(c, 1.3, () => { if (e.hp <= 0) return; c.position.set(e.x, X.eh(e), e.z); c.rotation.y = 0.5; }, { s: 1.4, in: 0.1 }); } });

  /* 固定:身邊打下四根 1.6 格的鐵樁,樁頂一圈鐵鏈相連 */
  add2('fixate', { cast() { const h = H(); X.circlePts(h.x, h.z, 2.4, 4, Math.PI / 4).forEach((p, i) => { const s = new THREE.Group(), m = M.silver({ c: 0x6a6a70, e: 0xffa060, metal: 0.8 }); const rod = Gm.rod(1.6, 0.1, m); rod.position.y = 0.8; s.add(rod); const cap = Gm.disc(0.22, 0.1, m); cap.rotation.x = Math.PI / 2; cap.position.y = 1.6; s.add(cap);
      X.pop(s, 2.0, (t) => { s.position.set(p.x, 1.6 * (1 - X.ease.in(X.seg(t, i * 0.04, 0.1 + i * 0.04))), p.z); }, { s: 1, in: 0.02 }); });
    const ring = Gm.ring(2.4, 0.06, M.silver({ c: 0x6a6a70, metal: 0.8 })); X.pop(ring, 2.0, () => { ring.position.set(h.x, 1.5, h.z); ring.rotation.x = Math.PI / 2; }, { s: 1, d: 0.15 }); } });

  /* 增殖:紅丹是一顆 1 格的紅寶石色丹珠(多面體),裂開後每顆小丹也是實體 */
  add2('multiply', { cast() { const g = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), rubyM({ glow: 0.6 })); X.pop(g, 0.5, (t) => { const h = H(); g.position.set(h.x, 2.4, h.z - 0.5); g.rotation.set(t * 4, t * 5, 0); }, { s: 1.8, in: 0.1, out: 0.12 }); },
    bullet(b) { const big = (b.r || 0.3) > 0.25, g = new THREE.Mesh(new THREE.IcosahedronGeometry(big ? 0.62 : 0.42, 0), rubyM()); follow(b, 1.0, g, (t) => { g.rotation.set(t * 5, t * 3, 0); }); } });

  /* 投射:紅色酊劑是一支 1.2 格的封蠟小瓶(紅液 + 金蓋)旋轉飛出 */
  add2('project', { cast(G, ctx) { const a = X.aim(G, ctx), g = new THREE.Group(); const v = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.85, 14), glassM(0xffc0c0, 0xffffff, { a: 0.6 })); g.add(v); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.6, 14), liquid(0xd01020, 0xff8080)); l.position.y = -0.1; g.add(l); const cap = Gm.rod(0.18, 0.24, goldM()); cap.position.y = 0.5; g.add(cap);
    X.pop(g, 0.5, (t) => { const h = H(), k = X.seg(t, 0.1, 0.45); g.position.set(h.x + Math.sin(a) * 2.5 * k, 1.8 + Math.sin(k * Math.PI) * 1.2, h.z + Math.cos(a) * 2.5 * k); g.rotation.set(t * 10, a, 0, 'YXZ'); }, { s: 2.2, in: 0.06, out: 0.1 }); },
    bullet(b) { const g = new THREE.Group(); const v = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.7, 14), glassM(0xffd0d0, 0xffffff, { a: 0.55 })); g.add(v); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.5, 14), liquid(0xd01020, 0xff8080)); l.position.y = -0.08; g.add(l); const cap = Gm.rod(0.15, 0.2, goldM()); cap.position.y = 0.42; g.add(cap); follow(b, 1.0, g, (t) => { g.rotation.set(Math.PI / 2, Math.atan2(b.vx || 0, b.vz || -1), t * 10, 'YXZ'); g.scale.setScalar(2.2); }); } });

  /* 鉛錫嬗變‧灰錫重錘:一柄 3 格長的灰錫大錘(錘頭 ♄♃)舉起、0.45 秒砸下 */
  add2('alPewter', { cast(G, ctx) { const a = X.aim(G, ctx), g = new THREE.Group(), m = M.silver({ c: 0x8a8e98, e: 0xc0d0ff, metal: 0.7 }); const sh = Gm.rod(2.6, 0.08, M.wood({ c: 0x4a3020 })); sh.position.y = 1.3; g.add(sh); const hd = Gm.box(1.2, 0.7, 0.7, m); hd.position.y = 2.7; g.add(hd); [-1, 1].forEach(sd => { const s = sigilM(sd < 0 ? '♄' : '♃', 0.5, 0x303040, 0xe0f0ff); s.position.set(0, 2.7, sd * 0.36); if (sd < 0) s.rotation.y = Math.PI; g.add(s); });
    X.pop(g, 1.0, (t) => { const h = H(), sw = t < 0.45 ? -0.6 * X.ease.out(t / 0.45) : -0.6 + 2.2 * X.ease.in(X.seg(t, 0.45, 0.55)); g.position.set(h.x, 0.2, h.z); g.rotation.set(sw, a, 0, 'YXZ'); }, { s: 1.1 }); } });

  /* 錫鐵嬗變‧百煉鋼:每一發是一根 1.2 格的亮鋼長針 */
  add2('alSteel', { cast(G, ctx) { const a = X.aim(G, ctx), g = new THREE.Group(), m = chrome({ c: 0x6a7288, e: 0x70a8ff, glow: 0.08 }); for (let i = 0; i < 12; i++) { const n = Gm.cone(0.07, 1.6, m, 4); n.rotation.x = Math.PI / 2; const an = (i - 5.5) * 0.09; n.position.set(Math.sin(an) * 0.8, (i % 3) * 0.15, Math.cos(an) * 0.8); n.rotation.y = an; g.add(n); }
    X.pop(g, 0.45, (t) => { const h = H(); g.position.set(h.x + Math.sin(a) * (1.2 + 2.5 * t) - 1.2, 1.8, h.z + Math.cos(a) * (1.2 + 2.5 * t) + 0.8); g.rotation.y = a; }, { s: 2.1, in: 0.05, out: 0.12 }); },
    bullet(b) { const g = Gm.cone(0.05, 1.2, chrome({ e: 0xa0d0ff }), 4); follow(b, 0.9, g, () => { g.rotation.set(Math.PI / 2, Math.atan2(b.vx || 0, b.vz || -1), 0, 'YXZ'); g.scale.setScalar(2.2); }, 1.5); } });

  /* 鐵銅嬗變‧青銅巨人:身後立起一尊 3.2 格高的青銅巨人上半身(胸甲、頭盔、雙臂) */
  add2('alBronze', { cast() { const life = 5, g = new THREE.Group(), m = M.gold({ c: 0x8a6a38, e: 0xffc080, metal: 0.7, glow: 0.08, vein: 0.6 }); const chest = Gm.box(1.6, 1.4, 0.9, m); chest.position.y = 1.9; g.add(chest); const helm = Gm.ball(0.45, m); helm.position.y = 2.95; g.add(helm); const vis = Gm.box(0.6, 0.12, 0.1, M.red({ c: 0xff8040, glow: 1 })); vis.position.set(0, 2.95, 0.42); g.add(vis);
    [-1, 1].forEach(sd => { const sh = Gm.ball(0.38, m); sh.position.set(sd * 1.0, 2.4, 0); g.add(sh); const arm = Gm.rod(1.3, 0.22, m); arm.position.set(sd * 1.15, 1.6, 0.1); arm.rotation.z = sd * 0.15; g.add(arm); const fist = Gm.box(0.4, 0.4, 0.4, m); fist.position.set(sd * 1.25, 0.9, 0.15); g.add(fist); });
    X.pop(g, life, (t) => { const h = H(); g.position.set(h.x, 0, h.z - 0.9); g.rotation.y = 0.1 * Math.sin(t); }, { s: 1, in: 0.4 }); } });

  /* 銅汞嬗變‧汞齊:每一跳的落點濺起一顆 1 格的鏡面汞珠 */
  add2('alAmalgam', { zap(x1, y1, z1, x2, y2, z2) { const d = Gm.ball(0.45, chrome({ c: 0xe0c8a8 })); X.pop(d, 0.5, (t) => { d.position.set(x2, 0.9 + 0.6 * Math.sin(Math.min(1, t / 0.4) * Math.PI), z2); d.scale.set(1 + 0.3 * Math.sin(t * 30), 1, 1); }, { s: 1.2, in: 0.05, out: 0.15 }); } });

  /* 汞銀嬗變‧月華:頭頂一輪 2.6 格的銀月(實體新月 + 一圈冰晶) */
  add2('alLunar', { cast() { const g = new THREE.Group(); g.add(Gm.crescent(1.0, 0.1, 0.16, chrome({ c: 0xd8e0f0 }))); for (let i = 0; i < 8; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), M.ice()), a = i / 8 * TAU; c.scale.set(0.6, 1.8, 0.6); c.position.set(Math.cos(a) * 1.5, Math.sin(a) * 1.5, 0); c.rotation.z = a - Math.PI / 2; g.add(c); }
    X.pop(g, 1.6, (t) => { const h = H(); g.position.set(h.x, 2.7, h.z - 0.5); fc(g); g.rotateZ(t * 0.5); }, { s: 1.1 }); } });

  /* 銀金嬗變‧琥珀金:頭頂一面 3 格的琥珀金圓盤(半金半銀)跟著雙光束轉 */
  add2('alElectrum', { zone(z) { if (!once('alElectrum', 3)) return; const life = Math.min(4, z.life || 4), g = new THREE.Group(); [[goldM(), 0], [chrome(), Math.PI]].forEach(([m, r]) => { const half = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.14, 32, 1, false, r, Math.PI), m); half.rotation.x = Math.PI / 2; g.add(half); }); g.add(Gm.ring(1.32, 0.06, brass())); g.add(Gm.ring(0.85, 0.04, brass())); const ln = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.2), brass()); g.add(ln); for (let i = 0; i < 16; i++) { const st = Gm.ball(0.07, brass({ glow: 0.4 })), an = i / 16 * TAU; st.position.set(Math.cos(an) * 1.32, Math.sin(an) * 1.32, 0.06); g.add(st); }
    const su = sigilM('☉', 0.9, 0x6a4a00, 0xfff0a0), mo = sigilM('☽', 0.9, 0x303848, 0xe0f0ff); su.position.set(0, 0.55, 0.09); mo.position.set(0, -0.55, 0.09); g.add(su, mo);
    X.pop(g, life, (t) => { const h = H(); g.position.set(h.x, 2.6, h.z - 0.6); fc(g); g.rotateZ(t * 1.6); }, { s: 1.15 }); } });

  /* 黑化反應‧腐土:腐土堆上站著一隻 1.6 格的黑渡鴉,有怪踩到就飛起 */
  add2('alNigredo2', { zone(z) { if (!once('alNigredo2', 2)) return; const life = Math.min(8, z.life || 8), g = bird(M.dark({ c: 0x2a2434, e: 0x90ff60, glow: 0.12, rimK: 2.6 }), 0x302840, 0xb0ff90, 2.4); X.pop(g, life, (t) => { g.position.set(z.x, 0.9, z.z); g.rotation.y = Math.PI + 0.3 * Math.sin(t); g.userData.w.flap(0.1 + 0.08 * Math.sin(t * 3), 0.8); }, { s: 1.9 }); } });

  /* 白化反應‧淨化:頭頂一隻 2 格展翼的白鴿 */
  add2('alAlbedo2', { cast() { const g = bird(M.silver({ c: 0xf8f8f4, e: 0xd0e8ff, metal: 0.05, glow: 0.15 }), 0xffffff, 0xd0e8ff, 2.6); X.pop(g, 1.3, (t) => { const h = H(); g.position.set(h.x, 2.6, h.z - 0.4); g.rotation.set(-0.8, Math.PI, 0); g.userData.w.flap(Math.sin(t * 10) * 0.5 + 0.2, 0); }, { s: 1.3 }); } });

  /* 黃化反應‧黃金比例:吸怪的鎖定處上空一條 2.6 格的黃金螺旋(實體金管) */
  add2('alCitrin2', { cast(G, ctx) { const f = X.front(G, ctx, 3), pts = []; for (let i = 0; i <= 60; i++) { const k = i / 60, a = k * TAU * 2.2, r = 0.08 * Math.pow(1.618, a / (Math.PI / 2)); pts.push(V3(Math.cos(a) * r, Math.sin(a) * r, 0)); } const g = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.07, 6, false), goldM());
    X.pop(g, 1.2, (t) => { g.position.set(f.x, 2.3, f.z + 0.6); fc(g); g.rotateZ(-t * 3); }, { s: 1.1 }); } });

  /* 紅化反應‧硃砂:六顆紅丹各是一顆實體硃砂丹珠 */
  add2('alRubedo2', { cast() { for (let i = 0; i < 6; i++) { const g = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), rubyM({ glow: 0.6 })), a0 = i / 6 * TAU; X.pop(g, 0.5, (t) => { const h = H(), a = a0 + t * 6; g.position.set(h.x + Math.sin(a) * 1.4, 1.5, h.z + Math.cos(a) * 1.4); g.rotation.set(t * 5, t * 3, 0); }, { s: 1.4, in: 0.08, out: 0.12 }); } },
    bullet(b) { const g = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 0), rubyM()); follow(b, 1.0, g, (t) => { g.rotation.set(t * 5, t * 3, 0); g.scale.setScalar(1.6); }); } });

  /* 賢者之石:頭頂一顆 1.6 格的紅寶賢者之石,外框是煉金「化圓為方」符(圓 + 方 + 三角 + 大圓) */
  add2('alStone', { cast() { const g = new THREE.Group(), m = brass({ glow: 0.4 }); g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), rubyM({ glow: 0.7 }))); g.add(Gm.ring(0.75, 0.04, m)); const sq = new THREE.Group(); [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([x, y]) => { const b = Gm.box(x ? 0.05 : 2.1, x ? 2.1 : 0.05, 0.05, m); b.position.set(x * 1.05, y * 1.05, 0); sq.add(b); }); g.add(sq); const tri = new THREE.Group(); for (let i = 0; i < 3; i++) { const a0 = i / 3 * TAU + Math.PI / 2, a1 = (i + 1) / 3 * TAU + Math.PI / 2, p0 = [Math.cos(a0) * 1.5, Math.sin(a0) * 1.5], p1 = [Math.cos(a1) * 1.5, Math.sin(a1) * 1.5], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), b = Gm.box(L, 0.05, 0.05, m); b.position.set((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 0); b.rotation.z = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]); tri.add(b); } g.add(tri); g.add(Gm.ring(1.6, 0.05, m));
    X.pop(g, 1.8, (t) => { const h = H(); g.position.set(h.x, 2.8, h.z - 0.6); fc(g); g.children[0].rotation.set(t, t * 1.3, 0); tri.rotation.z = t * 0.5; sq.rotation.z = -t * 0.3; }, { s: 1.15 }); } });

  /* 黑化大成‧渡鴉之夜:全場上空盤旋一隻 5 格展翼的巨渡鴉 */
  add2('alNigredo3', { zone(z) { if (!once('alNigredo3', 3)) return; const life = Math.min(5, z.life || 5), h = H(), g = bird(M.dark({ c: 0x18141c, e: 0x90ff60, glow: 0 }), 0x201828, 0xa0ff80, 5); X.pop(g, life, (t) => { const a = t * 0.9; g.position.set(h.x + Math.sin(a) * 3, 3.8, h.z - 1 + Math.cos(a) * 2); g.rotation.set(0, a + Math.PI / 2, 0.3); g.userData.w.flap(Math.sin(t * 4) * 0.4, 0); }, { s: 1.1, in: 0.4 }); } });

  /* 白化大成‧白鴿聖光:頭頂一隻 4 格展翼的白鴿,聖光從羽翼灑下 */
  add2('alAlbedo3', { cast() { const g = bird(M.silver({ c: 0xf8f8f4, e: 0xd0e8ff, metal: 0.05, glow: 0.18 }), 0xffffff, 0xd0e8ff, 4); X.pop(g, 1.8, (t) => { const h = H(); g.position.set(h.x, 3.0, h.z - 0.8); g.rotation.set(-0.9, Math.PI, 0); g.userData.w.flap(Math.sin(t * 6) * 0.4 + 0.3, 0); }, { s: 1.3 }); } });

  /* 黃化大成‧黃金日輪:身邊繞著一輪 2.4 格的實體金日輪 */
  add2('alCitrin3', { cast() { const s = sunDisc(0.8, goldM({ glow: 0.35 })); X.pop(s, 6, (t) => { const h = H(), a = t * 1.5; s.position.set(h.x + Math.sin(a) * 2.2, 1.6, h.z + Math.cos(a) * 2.2); fc(s); s.rotateZ(t * 2); }, { s: 1, in: 0.3 }); } });

  /* 大業‧鉛化黃金:身後升起一座 3.6 格高的煉金爐(塔爐 + 爐門火光),第二段時金錠從天落下 */
  add2('alOpus', { cast() { const h = H(), g = new THREE.Group(), m = M.stone({ c: 0x8a6a50, e: 0xffa040, vein: 0.8 }); const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.95, 3, 14), m); tw.position.y = 1.5; g.add(tw); const dome = new THREE.Mesh(new THREE.SphereGeometry(0.72, 16, 10, 0, TAU, 0, Math.PI / 2), m); dome.position.y = 3.0; g.add(dome); const door = Gm.box(0.6, 0.7, 0.1, M.red({ c: 0xff6010, e: 0xffd060, glow: 1.2 })); door.position.set(0, 0.7, 0.93); g.add(door); const ch = Gm.rod(0.8, 0.15, lead()); ch.position.y = 3.6; g.add(ch);
    X.pop(g, 2.2, (t) => { g.position.set(h.x - 1.8, -3.6 * (1 - X.ease.out(X.seg(t, 0, 0.35))), h.z - 1.2); }, { s: 1, in: 0 });
    X.later(1.0, () => { for (let i = 0; i < 6; i++) { const ig = ingot(goldM()), x = h.x + (Math.random() - 0.5) * 6, z = h.z - 1 - Math.random() * 3; X.pop(ig, 0.7, (t) => { ig.position.set(x, 0.3 + 5 * (1 - X.ease.in(Math.min(1, t / 0.3))), z); ig.rotation.set(t * 4, i, 0); }, { s: 1.3, in: 0.02, out: 0.2, d: i * 0.05 }); } }); } });

  /* 化學婚禮:日王(金日輪)與月后(銀新月)沿 8 字形交錯飛,各 2 格 */
  add2('alWedding', { zone(z) { if (!once('alWedding', 3)) return; const life = Math.min(6, z.life || 6), sun = sunDisc(0.6, goldM({ glow: 0.35 })), moon = Gm.crescent(0.9, 0.1, 0.16, chrome({ c: 0xd8e0f0 }));
    [[sun, 0], [moon, Math.PI]].forEach(([o, ph]) => X.pop(o, life, (t) => { const h = H(), a = t * 1.6 + ph; o.position.set(h.x + Math.sin(a) * 2.6, 1.8 + 0.3 * Math.sin(t * 3 + ph), h.z + Math.sin(a * 2) * 1.2); fc(o); o.rotateZ(t * (ph ? -1 : 1)); }, { s: 1.2, in: 0.3 })); } });
});
