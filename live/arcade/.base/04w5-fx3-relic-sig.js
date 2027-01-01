/* ============================================
   地下城 · 特效 3.1 · 每一件遺物自己的特效(特效庫 vfx-library 0.91 起)
   ────────────────────────────────────────────
   使用者 12/30「全遺物專屬特效重製與同質化稽核」:
   0.90 的遺物特效是一個模板 —— 每件遺物都是「同一枚徽章(只換圖示和框色)+ 16 種動作之一 + 依稀有度加的同一套光環」,
   遺物打出來的子彈也全部是同一款(稀有度色光暈 + ✦ + 一張共用的飛彈圖)。遮住名字就認不出是哪一件。

   這一層:每一件遺物有自己的
     1 核心造型(這件遺物本身的 3D 模型:龜甲、骨笛、捕夢網、沙漏、戰鼓……)
     2 能量材質  3 動畫節奏  4 空間構圖  5 觸發演出  6 粒子運動方式  7 消散方式  8 一眼認得出的特徵
   全部照遺物的名稱、圖示、說明、實際效果、稀有度、所屬流派設計;遺物打出來的子彈、地形、打中的那一下也換成這件遺物自己的樣子。
   共用的只有底層工具(粒子、材質、著色器、建模、動畫),沒有兩件遺物共用一整套演出。

   掛法:04w3 的 fire / gain 先問 K.relicOwn(id, 'fire' | 'get', ctx),這裡有那一件就由這裡演出(不畫 0.90 的徽章);
         04r 的子彈、衝擊波、雷擊、煙、地刺、地形、命中先問 V.relicOwnFx(種類, …),這裡有那一件就由這裡畫。
   只改長相,不碰遺物的數值、觸發機率、判定。每件遺物的演出在 04w3 的冷卻(0.45 秒)之內,一次最多幾個物件(K.budget 控管)。
   低畫質:只留核心造型與最主要的一個動作。
   這一支只放「通用遺物」(第一批,50 件);六大流派的遺物在 04w6~04wB。
============================================ */
arcVfx2Defer(function () {
  const F = typeof ArcFx3 !== 'undefined' ? ArcFx3 : null, X = typeof ArcDirector !== 'undefined' ? ArcDirector.X : null;
  if (!F || !F.on || !X || !F.K || !X.solid || typeof THREE === 'undefined') return;
  const K = F.K, G = ArcGame, V = ArcVfx, TAU = Math.PI * 2, R = Math.random, rnd = (a, b) => a + R() * (b - a);
  const T = THREE;

  /* ═════════ 共用工具(04w6~04wB 也用:F.RS) ═════════ */
  const RS = F.RS = F.RS || { sig: {}, kit: {} };
  const SIG = RS.sig;
  const v3 = (x, y, z) => new T.Vector3(x, y, z);
  const P = () => G.p;
  const lowQ = () => K.low(), highQ = () => K.high();
  const ok = (n) => K.budget(n || 1);
  const face = () => (G.p && G.p.face) || 0;
  const at = (x, z, a, d, side) => X.at(x, z, a, d, side);
  const nearest = (x, z, max) => { let b = null, bd = (max || 99) * (max || 99); (G.enemies || []).forEach(e => { if (!(e.hp > 0)) return; const d = (e.x - x) * (e.x - x) + (e.z - z) * (e.z - z); if (d < bd) { bd = d; b = e; } }); return b; };
  const alive = e => K.alive(e);
  const eh = e => K.eh(e);
  /* 遺物這一下的目標:事件給的怪 → 最近的怪 → 主角前方 3 格 */
  const tgt = (c, max) => (c.e && alive(c.e) ? c.e : nearest(P().x, P().z, max || 9));
  const tp = (c, max) => { const e = tgt(c, max); if (e) return { x: e.x, z: e.z, y: eh(e), e }; const p = P(), f = at(p.x, p.z, face(), 3); return { x: f.x, z: f.z, y: 0.9, e: null }; };
  const seg = X.seg, ease = X.ease;
  const lerp = (a, b, k) => a + (b - a) * k;

  /* 幾何快取(同一種形狀只建一次) */
  const GC = {};
  const gc = (key, mk) => { if (GC[key]) return GC[key]; const g = mk(); g.userData.shared = true; return (GC[key] = g); };
  const lathe = (key, pts, n) => gc('la:' + key, () => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n || 28));
  const shape = (pts, holes) => { const s = new T.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); (holes || []).forEach(h => { const hp = new T.Path(); h.forEach((p, i) => (i ? hp.lineTo(p[0], p[1]) : hp.moveTo(p[0], p[1]))); s.holes.push(hp); }); return s; };
  const ext = (key, mkShape, depth, bev, curve) => gc('ex:' + key, () => { const g = new T.ExtrudeGeometry(mkShape(), { depth, bevelEnabled: !!bev, bevelThickness: bev || 0, bevelSize: (bev || 0) * 0.8, bevelSegments: 2, curveSegments: curve || 10 }); g.center(); return g; });
  /* 粗細會變的管子(角、骨笛、羽軸、尾巴):沿點、每一點一個半徑 */
  const taper = (key, pts, radii, rad) => gc('tp:' + key, () => {
    const curve = new T.CatmullRomCurve3(pts.map(p => v3(p[0], p[1], p[2]))), n = Math.max(8, pts.length * 6), rs = rad || 10;
    const pos = [], nor = [], uv = [], idx = [], fr = curve.computeFrenetFrames(n, false);
    for (let i = 0; i <= n; i++) {
      const u = i / n, P0 = curve.getPointAt(u), f = u * (radii.length - 1), i0 = Math.floor(f), r = lerp(radii[i0], radii[Math.min(radii.length - 1, i0 + 1)], f - i0);
      for (let j = 0; j <= rs; j++) { const a = j / rs * TAU, N = fr.normals[i].clone().multiplyScalar(Math.cos(a)).add(fr.binormals[i].clone().multiplyScalar(Math.sin(a))); pos.push(P0.x + N.x * r, P0.y + N.y * r, P0.z + N.z * r); nor.push(N.x, N.y, N.z); uv.push(u, j / rs); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < rs; j++) { const a = i * (rs + 1) + j, b = a + rs + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  });
  const tube = (key, pts, r, rad, closed) => gc('tu:' + key, () => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => v3(p[0], p[1], p[2])), !!closed), Math.max(12, pts.length * 8), r, rad || 8, !!closed));
  const box = (key, w, h, d) => gc('bx:' + key, () => new T.BoxGeometry(w, h, d));
  const cyl = (key, r0, r1, h, n, open) => gc('cy:' + key, () => new T.CylinderGeometry(r0, r1, h, n || 24, 1, !!open));
  const sph = (key, r, w, h, ps, pl, ts, tl) => gc('sp:' + key, () => new T.SphereGeometry(r, w || 24, h || 16, ps || 0, pl == null ? TAU : pl, ts || 0, tl == null ? Math.PI : tl));
  const tor = (key, r, t, a, b, arc) => gc('to:' + key, () => new T.TorusGeometry(r, t, a || 10, b || 32, arc == null ? TAU : arc));
  const ico = (key, r, d) => gc('ic:' + key, () => new T.IcosahedronGeometry(r, d || 0));
  const oct = (key, r, sy) => gc('oc:' + key, () => { const g = new T.OctahedronGeometry(r, 0); if (sy) g.scale(1, sy, 1); return g; });
  const plane = (key, w, h) => gc('pl:' + key, () => new T.PlaneGeometry(w, h));
  const cone = (key, r, h, n) => gc('co:' + key, () => new T.ConeGeometry(r, h, n || 16));

  /* 材質(每次出場新做一份,溶解才不會互相影響;著色器程式共用) */
  const M = X.M;
  const solid = o => X.solid(o);
  const glow = o => X.energy(Object.assign({ rim: 1.6, core: 0.3, flow: 2, ns: 2.5 }, o));
  const std = (o, list) => { const m = new T.MeshStandardMaterial(Object.assign({ roughness: 0.55, metalness: 0.1, transparent: true }, o)); if (list) list.push(m); return m; };
  const add = (m) => { m.transparent = true; m.depthWrite = false; m.blending = T.AdditiveBlending; return m; };
  const tex = (name, w, h, draw) => X.tex('rs:' + name, w, h, draw);
  const mesh = (g, m, pos, rot, sc) => { const o = new T.Mesh(g, m); if (pos) o.position.set(pos[0], pos[1], pos[2]); if (rot) o.rotation.set(rot[0], rot[1], rot[2]); if (sc != null) (typeof sc === 'number' ? o.scale.setScalar(sc) : o.scale.set(sc[0], sc[1], sc[2])); return o; };
  const group = (...ch) => { const g = new T.Group(); ch.forEach(c => c && g.add(c)); return g; };
  const camQ = () => G.camera && G.camera.quaternion;
  const faceCam = (o) => { const q = camQ(); if (q) o.quaternion.copy(q); return o; };
  /* 一張面向鏡頭的光片(加亮) */
  const GLOWT = () => tex('glow', 128, 128, (g, W, H) => { const r = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.55)'); r.addColorStop(0.6, 'rgba(255,255,255,0.12)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H); });
  const halo = (c, s, op) => { const m = new T.SpriteMaterial({ map: GLOWT(), color: c, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: op == null ? 0.8 : op }); const sp = new T.Sprite(m); sp.scale.setScalar(s); sp.userData.op = m.opacity; return sp; };

  /* 擺出來:X.pop(彈出 + 結束時實體材質溶解、建模材質淡出);upd(t, k, g) */
  /* (X.pop 會在 upd 之後把大小蓋掉,這裡自己做:upd 先設好這一格的大小,再乘上彈出的係數) */
  const show = (g, life, upd, o) => {
    if (!g) return null; o = o || {};
    const tin = o.in == null ? 0.18 : o.in, tout = o.out == null ? 0.3 : o.out, S0 = o.s || 1, mats = [];
    g.traverse(c => { if (c.material) [].concat(c.material).forEach(m => { if (m && m.uniforms && m.uniforms.uDis && mats.indexOf(m) < 0) mats.push(m); }); });
    const um = g.userData.mats || []; um.forEach(m => { if (m.userData.op0 == null) m.userData.op0 = m.opacity; });
    const run = () => X.put(g, life, (k, t) => {
      g.scale.setScalar(S0); um.forEach(m => { m.opacity = m.userData.op0; });
      if (upd) upd(t, k, g);
      g.scale.multiplyScalar((tin > 0 ? X.ease.back(X.seg(t, 0, tin)) : 1) + 0.001);
      const dis = X.seg(t, life - tout, life);
      mats.forEach(m => { m.uniforms.uDis.value = dis; });
      um.forEach(m => { m.opacity *= (1 - dis); m.depthWrite = dis < 0.4 && m.blending !== T.AdditiveBlending; });
      if (dis > 0) fadeSpr(g, 1 - dis);
    });
    if (o.d) X.later(o.d, run); else run();
    return g;
  };
  /* 光片類一起淡出 */
  const fadeSpr = (g, a) => g.traverse(c => { if (c.isSprite) c.material.opacity = (c.userData.op == null ? 0.8 : c.userData.op) * a; });
  const fadeEn = (m, a) => { if (m && m.uniforms && m.uniforms.uA) m.uniforms.uA.value = a; };
  /* 正的往下掉、負的往上飄(見 04w1 的 K.burst) */
  const burst = (x, y, z, o) => X.burst(x, y, z, Object.assign({ n: 14, speed: 3, life: 0.6, I: 1.5, size: 0.08, shape: 'spark', drag: 1.2 }, o, o && o.grav ? { grav: -o.grav } : null));
  const pt = (o) => K.pt(o);
  const ring = (x, z, r, o) => K.ring(x, z, r, o);
  const decal = (x, z, r, style, o) => K.decal(x, z, r, style, o);
  const bolt = (a, b, o) => (ok() ? X.bolt(a, b, o) : null);
  const trail = (get, o) => X.trail(get, Object.assign({ cw: 8, fill: 0.7, n: 18 }, o));
  const later = (t, fn) => X.later(t, fn);
  const light = (x, z, c, i, d) => X.light(x, z, c, i, d);
  const lx = X.ease.out;
  /* 從 A 飛到 B 的一個物件(拋物線高 h),到了呼叫 done */
  const fly = (obj, A, B, dur, h, upd, done, o) => {
    o = o || {};
    X.put(obj, dur + 0.02, (k, t) => {
      const q = Math.min(1, t / dur), qq = o.ease ? o.ease(q) : q;
      const Bp = typeof B === 'function' ? B() : B;
      obj.position.set(lerp(A.x, Bp.x, qq), lerp(A.y, Bp.y, qq) + Math.sin(qq * Math.PI) * (h || 0), lerp(A.z, Bp.z, qq));
      if (o.face !== false) { const a = Math.atan2(Bp.x - A.x, Bp.z - A.z); obj.rotation.y = a; }
      if (upd) upd(q, t, obj);
      if (q >= 1 && !obj.userData.done) { obj.userData.done = 1; if (done) done(Bp); }
    });
    return obj;
  };
  /* 主角身上一個點:頭頂 / 胸口 / 手邊(右手 = 面向的右邊) */
  const heroAt = (y, fwdD, side) => { const p = P(), a = face(); const f = at(p.x, p.z, a, fwdD || 0, side || 0); return v3(f.x, y, f.z); };
  /* 跟著主角走的物件位置(每格更新) */
  const followHero = (obj, y, fwdD, side) => { const h = heroAt(y, fwdD, side); obj.position.copy(h); return h; };
  /* 面向鏡頭的文字/符號(地上用 stamp、空中用 sigil) */
  const sig = (ch, x, y, z, o) => K.glyph(ch, x, y, z, o);

  /* ── 稀有度:只決定「規模」(大小、層數、持續),不決定長相 ── */
  const SCALE = { 1: 1.3, 2: 1.45, 3: 1.6, 4: 1.75 };   /* 地下城的鏡頭在高處往下看,遺物本體至少要比主角的頭大才看得清楚 */
  RS.kit = { v3, P, ok, face, at, nearest, alive, eh, tgt, tp, gc, lathe, shape, ext, taper, tube, box, cyl, sph, tor, ico, oct, plane, cone, solid, glow, std, add, tex, mesh, group, faceCam, halo, show, fadeSpr, fadeEn,
    burst, pt, ring, decal, bolt, trail, later, light, fly, heroAt, followHero, sig, lerp, seg, ease, lowQ, highQ, rnd, SCALE, GLOWT, M };

  /* ── 拿到 / 升級:這件遺物的造型從上方落下(或從地面長出、由光點聚成),接著放一次它自己的演出 ── */
  function present(c, S) {
    const p = P(); if (!p) return;
    const sc = (SCALE[c.tier] || 1) * (c.peak ? 1.25 : 1);
    if (S.model && ok(2)) {
      const g = S.model(c), inner = group(g), o = group(inner), how = S.arrive || 'drop', life = 2.1;
      const y0 = how === 'rise' ? -0.6 : how === 'form' ? 2.6 : 6, y1 = 2.6;
      if (how === 'form') K.gather(p.x, y1, p.z, 2.2, { c: S.c || 0xffffff, c1: S.c1 || S.c || 0xffd070, n: 26, life: 0.5, shape: S.shape || 'spark' });
      show(o, life, (t, k) => {
        const pp = P() || p, land = ease.out(seg(t, 0, 0.55));
        o.position.set(pp.x, how === 'form' ? y1 : lerp(y0, y1, land), pp.z);
        inner.scale.setScalar(sc * (S.gs || 1.3) * (how === 'form' ? ease.back(seg(t, 0.15, 0.5)) : 1) + 0.001);
        if (S.idle) S.idle(g, t, k, c); else inner.rotation.y = t * 1.6;
        const out = seg(t, 1.55, life); inner.position.y = -out * 1.2;
      }, { in: how === 'form' ? 0 : 0.2, out: 0.45 });
      /* 稀有度只換光柱的顏色與粗細(不是造型) */
      const tc = { 1: 0xe6a464, 2: 0xd6e6ff, 3: 0xffd060, 4: 0xd7a2ff }[c.tier] || 0xffd060;
      if (!lowQ() && ok()) X.pillar(p.x, p.z, 0.3 + c.tier * 0.08, 6, { c: tc, e: 0xffffff, I: 0.55, life: 0.9, grow: 0.25, top: 0.6, core: 0.15 });
      if (c.up || c.peak) later(0.6, () => sig(c.lv >= 3 ? 'Ⅲ' : 'Ⅱ', p.x + 1, 3.1, p.z, { c: tc, e: 0xffffff, s: 0.6, life: 1.1, rise: 0.4, I: 1.4 }));
    }
    later(0.75, () => { try { S.fire(Object.assign({}, c, { big: (c.big || 1) * 1.15, get: true })); } catch (e) { if (F.errs.length < 20) F.errs.push('relic sig get ' + c.id + ': ' + (e && e.message || e)); } });
  }

  /* ── 04w3 來問 ── */
  K.relicOwn = function (id, kind, c) {
    const S = SIG[id]; if (!S || !F.on) return false;
    c.S = S; c.big = c.big || 1; c.sc = (SCALE[c.tier] || 1) * c.big;
    if (c.a0 && typeof c.a0 === 'object' && c.a0.hp != null && c.a0.x != null) c.e = c.a0;
    try {
      if (kind === 'get') present(c, S);
      else if (c.quiet && S.quiet) S.quiet(c);
      else S.fire(c);
    } catch (e) { if (F.errs.length < 20) F.errs.push('relic sig ' + id + ': ' + (e && e.stack ? String(e.stack).slice(0, 240) : e)); }
    return true;
  };

  /* ── 04r 來問:遺物打出來的子彈 / 衝擊波 / 雷擊 / 煙 / 地刺 / 地形 / 命中 ── */
  const relNow = () => (G._relicNow && G._relicNow.def ? G._relicNow : null);
  V.relicOwnFx = function (kind, a) {
    if (!F.on) return false;
    let id = null, R0 = relNow();
    if (kind === 'bullet' || kind === 'trail' || kind === 'bulletEnd') id = a[0] && a[0].relicId;
    else if (kind === 'zoneLook') id = a[0] && (a[0].relicId || (R0 && R0.def.id));
    else id = R0 && R0.def.id;
    if (kind === 'hit' && !(a[1] && a[1].src === 'relic')) return false;
    const S = id && SIG[id]; if (!S) return false;
    const fx = S.fx && S.fx[kind];
    if (fx === false) return true;          /* 這件遺物這一種不畫(主體已經表達) */
    if (!fx) return !!S.fxAll;               /* 沒寫的:fxAll 就不畫共用的,否則照舊 */
    try { fx.apply(null, a); } catch (e) { if (F.errs.length < 20) F.errs.push('relic fx ' + id + '.' + kind + ': ' + (e && e.message || e)); }
    return true;
  };
  /* 給子彈掛一個造型(跟著子彈,朝飛行方向) */
  RS.kit.onBullet = (b, obj, o) => {
    o = o || {}; if (!b || !obj) return;
    const life = (b.life || 1.6) + 0.2, y = o.y == null ? 0.9 : o.y;
    X.put(obj, life, (k, t) => {
      if (b.dead || !G.bullets || G.bullets.indexOf(b) < 0) { obj.visible = false; return; }
      obj.position.set(b.x, y, b.z); obj.rotation.y = Math.atan2(b.vx || 0, b.vz || 1);
      if (o.upd) o.upd(t, obj, b);
    });
    if (b.mesh) b.mesh.visible = !!o.keepCore;
  };

  /* 遺物生成的環繞物(鏡片、鱗片、金磚、陀螺…):把這件遺物的造型掛上去 */
  RS.kit.onOrbit = (it, obj, o) => {
    o = o || {}; if (!it || !obj) return;
    X.put(obj, Math.min(60, (it.life || 5) + 0.3), (k, t, dt, ent) => {
      if (it.dead || !G.orbit || G.orbit.indexOf(it) < 0) { ent.t = ent.life + 1; return; }
      const mp = it.mesh ? it.mesh.position : null; obj.position.set(mp ? mp.x : it.x, (o.y == null ? 0.85 : o.y), mp ? mp.z : it.z);
      if (o.upd) o.upd(t, obj, it);
    });
    if (it.mesh && !o.keepCore) it.mesh.visible = false;
  };
  if (typeof G.orbitAdd === 'function') {
    const oa0 = G.orbitAdd;
    G.orbitAdd = function () { const it = oa0.apply(this, arguments); try { const R0 = relNow(), S = R0 && SIG[R0.def.id]; if (S && S.orbit && F.on && it) S.orbit(it, R0); } catch (e) { if (F.errs.length < 20) F.errs.push('relic orbit: ' + (e && e.message || e)); } return it; };
  }
  /* 拿到有專屬演出的遺物時,不放共用的「拿到遺物」光柱(relic_gain):取得的演出由這件遺物自己來 */
  if (typeof G.addRelic === 'function') { const ar0 = G.addRelic; G.addRelic = function (id) { const p0 = RS.adding; RS.adding = id; try { return ar0.apply(this, arguments); } finally { RS.adding = p0; } }; }
  if (V.sheetFx) { const sf0 = V.sheetFx; V.sheetFx = function (name) { if (name === 'relic_gain' && F.on && (K.relicMute || (RS.adding && SIG[RS.adding]))) return null; return sf0.apply(this, arguments); }; }
  /* 跟著子彈的拖尾(子彈不在了就收) */
  RS.kit.bTrail = (b, o) => trail(() => (b.dead || !G.bullets || G.bullets.indexOf(b) < 0 ? null : v3(b.x, o.y == null ? 0.9 : o.y, b.z)), Object.assign({ life: (b.life || 1.6) + 0.3 }, o));

  /* ═════════ 第一批:通用遺物 50 件 ═════════ */
  const D = (id, S) => { SIG[id] = S; };
  const K2 = RS.kit;

  /* 1 破曉生命石:致命一擊時保住 1 血 + 無敵 3 秒 —— 晨光。
     長條多面水晶(內部玫瑰到金的漸層)在胸前碎開,地平線一道半圓的日出光扇從主角背後升起,
     三秒的「晨幕」:一圈由下往上捲的金色光簾,碎晶慢慢化成往上飄的玫瑰金光點。 */
  D('dawnStone', {
    z: '多面晨曦水晶在胸前碎開 → 背後升起半圓日出光扇 → 三秒金色晨幕由下往上捲,碎晶化成玫瑰金光點',
    c: 0xffc0a0, c1: 0xffd060, arrive: 'form',
    model: () => { const g = group(mesh(oct('dawn', 0.32, 2.1), solid({ c: 0xe86a8a, e: 0xffc070, h: 0xfff0e0, metal: 0.25, rimK: 1.1, I: 1.05, glow: 0.12, a: 0.92 })),
      mesh(oct('dawnIn', 0.16, 2.2), glow({ c: 0xff7a40, e: 0xffd890, I: 1.1, core: 0.8 }))); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.9; g.children[1].scale.setScalar(1 + 0.15 * Math.sin(t * 6)); },
    fire(c) {
      const p = P(), s = c.sc, a = face();
      /* 晶石 → 裂 */
      if (ok(2)) { const g = this.model(c); show(g, 0.7, (t) => { followHero(g, 1.4, 0.45); g.rotation.y = t * 3; g.scale.setScalar(s * (1 + 0.25 * seg(t, 0.35, 0.55))); }, { out: 0.2 });
        later(0.45, () => { const h = heroAt(1.4, 0.45); burst(h.x, h.y, h.z, { n: 18, c: 0xffe0f0, c1: 0xff9ab0, shape: 'shard', speed: 3.2, life: 0.9, size: 0.12, grav: -0.6, drag: 1.6 }); }); }
      /* 日出光扇:背後一片半圓(只朝上半),光芒由下往上展開 */
      later(0.4, () => { if (!ok()) return; const tx = tex('dawnFan', 256, 128, (g2, W, H) => { const cx = W / 2, cy = H; for (let i = 0; i < 19; i++) { const an = Math.PI + (i + 0.5) / 19 * Math.PI, L = (i % 2 ? 0.75 : 1) * H; const gr = g2.createLinearGradient(cx, cy, cx + Math.cos(an) * L, cy + Math.sin(an) * L); gr.addColorStop(0, 'rgba(255,240,200,0.95)'); gr.addColorStop(0.5, 'rgba(255,170,120,0.55)'); gr.addColorStop(1, 'rgba(255,120,140,0)'); g2.fillStyle = gr; g2.beginPath(); g2.moveTo(cx, cy); g2.lineTo(cx + Math.cos(an - 0.06) * L, cy + Math.sin(an - 0.06) * L); g2.lineTo(cx + Math.cos(an + 0.06) * L, cy + Math.sin(an + 0.06) * L); g2.fill(); }
          const rg = g2.createRadialGradient(cx, cy, 0, cx, cy, H * 0.45); rg.addColorStop(0, 'rgba(255,250,230,1)'); rg.addColorStop(1, 'rgba(255,190,120,0)'); g2.fillStyle = rg; g2.fillRect(0, 0, W, H); });
        const m = add(new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0 })), fan = mesh(gc('pl:fanB', () => { const g2 = new T.PlaneGeometry(4, 2); g2.translate(0, 1, 0); return g2; }), m); fan.renderOrder = 22;
        X.put(fan, 3.2, (k, t) => { const pp = P(); fan.position.set(pp.x, 0.2, pp.z - 0.3); faceCam(fan); fan.scale.set(s * (0.55 + 0.45 * ease.out(seg(t, 0, 0.8))), s * ease.out(seg(t, 0, 0.6)) + 0.01, 1); m.opacity = 0.8 * seg(t, 0, 0.25) * (1 - seg(t, 2.4, 3.2)); }); light(p.x, p.z, 0xffc080, 2, 0.5); });
      /* 三秒晨幕 */
      later(0.55, () => { if (!ok()) return; const rt = tex('dawnRays', 256, 128, (g2, W2, H2) => { g2.clearRect(0, 0, W2, H2); for (let i = 0; i < 46; i++) { const x = R() * W2, w = rnd(1.5, 5), h = rnd(0.45, 1) * H2; const gr = g2.createLinearGradient(0, H2, 0, H2 - h); gr.addColorStop(0, 'rgba(255,220,200,0)'); gr.addColorStop(0.15, 'rgba(255,190,170,0.9)'); gr.addColorStop(0.6, 'rgba(255,230,160,0.55)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g2.fillStyle = gr; g2.fillRect(x, H2 - h, w, h); } });
        const tx2 = rt.clone(); tx2.needsUpdate = true; tx2.wrapS = T.RepeatWrapping; tx2.repeat.set(2, 1); const m = add(new T.MeshBasicMaterial({ map: tx2, transparent: true, opacity: 0, side: T.DoubleSide })), cur = mesh(cyl('veil', 0.95, 1.15, 2.4, 40, true), m); cur.renderOrder = 24;
        X.put(cur, 3, (k, t) => { const pp = P(); cur.position.set(pp.x, 1.2, pp.z); cur.rotation.y = t * 0.6; tx2.offset.x = t * 0.05; cur.scale.set(s * 0.85, ease.out(seg(t, 0, 0.5)) * s * 0.85 + 0.01, s * 0.85); m.opacity = (0.75 + 0.25 * Math.sin(t * 5)) * (1 - seg(t, 2.4, 3)) * seg(t, 0, 0.2); if (R() < 0.6 * X.q()) { const an = R() * TAU; pt({ x: pp.x + Math.sin(an) * 0.9 * s, y: 0.2, z: pp.z + Math.cos(an) * 0.9 * s, vy: rnd(1.2, 2.4), life: 0.9, c: 0xfff0d0, c1: 0xff8aa0, size: 0.07, I: 1.6, shape: 'dot' }); } }); });
    }
  });

  /* 2 玄武龜甲:受傷時向攻擊者彈出龜甲碎片 —— 黑綠色龜殼(六角盾片、金邊),受擊處的盾片一圈一圈亮起,
     三片六角甲片翻轉著飛向攻擊者,打中後碎成黑水珠(玄武屬水)。 */
  const hexS = (r) => shape([0, 1, 2, 3, 4, 5].map(i => [Math.cos(i / 6 * TAU + Math.PI / 6) * r, Math.sin(i / 6 * TAU + Math.PI / 6) * r]));
  D('turtle', {
    z: '黑綠龜殼六角甲片從受擊點一圈圈亮起 → 三片六角甲片翻轉飛向攻擊者 → 碎成黑色水珠',
    c: 0x2a5a48, c1: 0xd8c070, arrive: 'drop',
    model: () => { const g = group(), dm = solid({ c: 0x23463c, e: 0x9af0c8, h: 0xe8ffe8, metal: 0.35, rimK: 1.4, I: 1.1, glow: 0.05, vein: 0.5, ns: 5 }), gm = M.gold({ glow: 0.15 });
      g.add(mesh(sph('shell', 0.6, 24, 12, 0, TAU, 0, Math.PI * 0.5), dm, [0, 0, 0], null, [1, 0.62, 1.15]));
      for (let i = 0; i < 7; i++) { const a = i === 0 ? 0 : (i - 1) / 6 * TAU, rr = i === 0 ? 0 : 0.36, pl = mesh(ext('hexP', () => hexS(0.16), 0.03, 0.012), i === 0 ? gm : dm.clone()); pl.position.set(Math.sin(a) * rr, i === 0 ? 0.37 : 0.29, Math.cos(a) * rr * 1.15); pl.lookAt(pl.position.clone().multiplyScalar(2.2).add(v3(0, 0.2, 0))); g.add(pl); }
      g.add(mesh(tor('shellRim', 0.6, 0.035, 6, 32), gm, [0, 0.02, 0], [Math.PI / 2, 0, 0], [1, 1.15, 1])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; },
    fire(c) {
      const p = P(), s = c.sc, from = c.a1 && c.a1.x != null ? c.a1 : tgt(c, 8);
      if (ok(2)) { const g = this.model(c); show(g, 0.9, (t) => { followHero(g, 1.0, -0.15); g.rotation.y = face() + Math.PI; g.scale.setScalar(s * 1.25); g.children.forEach((ch, i) => { if (ch.material && ch.material.uniforms && ch.material.uniforms.uGl) ch.material.uniforms.uGl.value = 0.05 + 0.9 * Math.max(0, Math.sin(t * 10 - i * 0.8)) * (1 - seg(t, 0.5, 0.9)); }); }, { out: 0.25 }); }
      ring(p.x, p.z, 1.1 * s, { c: 0x40a080, e: 0xd0ffe8, I: 1.1, w: 0.05, life: 0.4 });
      for (let i = 0; i < 8; i++) pt({ x: p.x + rnd(-0.6, 0.6), y: rnd(0.5, 1.4), z: p.z + rnd(-0.6, 0.6), vy: -0.6, life: 0.6, c: 0x6ac0a0, c1: 0x0a2a24, shape: 'bubble', size: 0.06, I: 1, delay: R() * 0.3 });
    },
    plate: () => group(mesh(ext('hexF', () => hexS(0.2), 0.05, 0.015), solid({ c: 0x2a5848, e: 0xa8ffd8, metal: 0.4, rimK: 1.6, I: 1.2, glow: 0.2 })), mesh(tor('hexFr', 0.2, 0.02, 4, 6), M.gold({ glow: 0.2 }), [0, 0, 0.03])),
    fx: { bullet(b) { if (!ok()) return; const pl = SIG.turtle.plate(); K2.onBullet(b, pl, { upd: (t, o) => { o.children[0].rotation.set(t * 14, 0, t * 6); o.children[1].rotation.set(t * 14, 0, t * 6); if (R() < 0.35) pt({ x: b.x, y: 0.85, z: b.z, vy: -0.8, life: 0.4, c: 0x6ac0a0, c1: 0x0a2a24, shape: 'bubble', size: 0.05, I: 1 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 12, c: 0x8ad0c0, c1: 0x0a2a24, shape: 'bubble', speed: 2.6, life: 0.6, size: 0.1, grav: 6 }); burst(b.x, 0.9, b.z, { n: 5, c: 0x2a5848, c1: 0x0a1a14, shape: 'shard', speed: 2, life: 0.5, size: 0.08, grav: 8 }); } }
  });

  /* 3 月蝕鏡片:每擊敗 4 隻 → 下次施法多一枚追蹤月刃。
     一片圓透鏡裡有一顆明月,擊敗一隻怪,黑影就從邊上滑進來一格(四格刻度);集滿時全蝕 → 鑽石環一閃,
     日冕剝下一枚月刃飛出(月刃 = 黑心銀邊的新月,後面拖日冕的銀光)。 */
  const crescentS = (r, w) => () => { const s = new T.Shape(); s.absarc(0, 0, r, Math.PI * 0.15, Math.PI * 1.85, false); s.absarc(r * w, 0, r * 0.82, Math.PI * 1.75, Math.PI * 0.25, true); return s; };
  D('eclipse', {
    z: '透鏡裡的明月被黑影一格格吞進(四格刻度)→ 全蝕鑽石環一閃 → 日冕剝下一枚黑心銀邊新月刃,拖銀色日冕光',
    c: 0xd8e0ff, c1: 0x30304a, arrive: 'form',
    model: (c) => { const g = group(); g.add(mesh(cyl('lens', 0.42, 0.42, 0.06, 36), M.glass({ c: 0x9aa8d8, a: 0.45 }), null, [Math.PI / 2, 0, 0]));
      g.add(mesh(tor('lensRim', 0.43, 0.035, 8, 40), M.silver({ glow: 0.2 })));
      const moon = mesh(sph('moon', 0.26, 20, 14), glow({ c: 0xe8ecff, e: 0xffffff, I: 1.2, core: 0.9, rim: 1 })); g.add(moon);
      const sh = mesh(sph('umbra', 0.27, 20, 14), new T.MeshBasicMaterial({ color: 0x07060e, transparent: true, opacity: 0.96 })); sh.position.set(-0.55, 0, 0.04); g.add(sh); g.userData.sh = sh; g.userData.mats = [sh.material];
      for (let i = 0; i < 4; i++) { const tk = mesh(box('tick', 0.03, 0.09, 0.02), M.silver({ glow: 0.4 })); const an = Math.PI / 2 + i * 0.32 - 0.48; tk.position.set(Math.cos(an) * 0.52, Math.sin(an) * 0.52, 0); tk.rotation.z = an - Math.PI / 2; g.add(tk); }
      return g; },
    idle: (g, t) => { faceCam(g); if (g.userData.sh) g.userData.sh.position.x = -0.55 + 0.55 * seg(t, 0.2, 1.2); },
    fire(c) {
      const p = P(), s = c.sc, full = c.hook === 'onCast' || c.hook === 'direct' || c.get;
      if (ok(2)) { const g = this.model(c), st = full ? 1 : ((c.d && G.ownedRelic && G.ownedRelic('eclipse') && G.ownedRelic('eclipse').kills) || 1) % 4 / 4 || 0.25;
        show(g, full ? 1.1 : 0.8, (t) => { followHero(g, 2.5, 0, 0.9); faceCam(g); g.scale.setScalar(s * 1.05); g.userData.sh.position.x = -0.55 + 0.55 * (full ? ease.inOut(seg(t, 0, 0.4)) : st * ease.out(seg(t, 0, 0.35))); }, { out: 0.3 });
        if (!full) return;
        later(0.42, () => { const h = heroAt(2.5, 0, 0.9); if (ok()) { const r = mesh(tor('corona', 0.3, 0.02, 6, 48), glow({ c: 0xd8e0ff, e: 0xffffff, I: 2.2, rim: 0.6, core: 1 })); X.put(r, 0.5, (k) => { r.position.copy(h); faceCam(r); r.scale.setScalar(s * (1 + k * 0.6)); fadeEn(r.material, 1 - k); }); }
          burst(h.x + 0.25, h.y + 0.25, h.z, { n: 10, c: 0xffffff, c1: 0xb8c8ff, shape: 'star', speed: 1.2, life: 0.5, size: 0.12, I: 2.4 }); light(h.x, h.z, 0xc8d0ff, 1.6, 0.25); }); }
    },
    shotModel: () => { const m = solid({ c: 0x141420, e: 0xe0e8ff, h: 0xffffff, metal: 0.8, rimK: 3, I: 1.4, glow: 0.1, side: T.DoubleSide }); const g = group(mesh(ext('cres', crescentS(0.34, 0.42), 0.05, 0.02, 24), m, null, [Math.PI / 2, 0, 0]), halo(0xc8d4ff, 1.2, 0.5)); return g; },
    fx: {
      bullet(b) { if (!ok()) return; const g = SIG.eclipse.shotModel(); K2.onBullet(b, g, { upd: (t, o) => { o.children[0].rotation.y = t * 18; } }); trail(() => (b.dead || G.bullets.indexOf(b) < 0 ? null : v3(b.x, 0.9, b.z)), { w: 0.22, c: 0x8090d0, core: 0xf0f4ff, I: 1.6, dur: 0.25, life: (b.life || 1.6) + 0.3 }); },
      trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 10, c: 0xe8ecff, c1: 0x30304a, shape: 'shard', speed: 2.4, life: 0.45, size: 0.08 }); ring(b.x, b.z, 0.7, { c: 0x8090d0, e: 0xffffff, I: 1, w: 0.03, life: 0.3 }); },
      hit(e) { burst(e.x, eh(e), e.z, { n: 6, c: 0xffffff, c1: 0x8090d0, shape: 'spark', speed: 3, life: 0.3 }); }
    }
  });

  /* 4 回聲骨笛:施法 0.6 秒後在原方向重播一道殘響 —— 象牙骨笛(有指孔)在手邊吹響,
     聲波是朝施法方向一層層的「直立弧面」;0.6 秒後同方向再推出一層淡藍的殘響弧(較淡、有重影)。 */
  D('echoFlute', {
    z: '象牙骨笛(有指孔)在手邊吹響 → 朝施法方向推出一層層直立聲波弧面 → 0.6 秒後同方向淡藍殘響弧帶重影',
    c: 0xf0e6d0, c1: 0x9ad8ff, arrive: 'rise',
    model: () => { const g = group(), bm = solid({ c: 0xeadfc4, e: 0xfff4dc, h: 0xffffff, metal: 0.05, rimK: 1.3, I: 1.05, vein: 0.35, ns: 7 });
      g.add(mesh(taper('flute', [[0, 0, -0.55], [0, 0.02, -0.2], [0, 0, 0.2], [0, -0.02, 0.55]], [0.075, 0.06, 0.055, 0.07], 12), bm));
      [[-0.55], [0.55]].forEach(([z]) => g.add(mesh(sph('knuckle', 0.1, 14, 10), bm, [0, 0, z], null, [1, 0.8, 0.7])));
      for (let i = 0; i < 5; i++) g.add(mesh(cyl('hole', 0.022, 0.022, 0.02, 10), new T.MeshBasicMaterial({ color: 0x2a1e10 }), [0, 0.065, -0.3 + i * 0.15], null, null));
      return g; },
    idle: (g, t) => { g.rotation.set(0.3, t * 1.2, 0.2); },
    wave(x, z, a, d0, s, col, I, life, n) {
      for (let i = 0; i < n; i++) later(i * 0.08, () => { if (!ok()) return; const m = glow({ c: col, e: 0xffffff, I: I * (1 - i * 0.15), rim: 0.7, core: 0.6, flow: 4, ns: 4, side: T.DoubleSide }), w = mesh(cyl('waveArc', 1, 1, 0.9, 28, true), m); w.geometry = gc('cy:waveArc2', () => new T.CylinderGeometry(1, 1, 0.9, 24, 1, true, -0.6, 1.2)); w.renderOrder = 26;
        X.put(w, life, (k) => { const r = d0 + k * 3.2 * s; w.position.set(x, 0.9, z); w.rotation.y = a - Math.PI / 2 + Math.PI; w.scale.set(r, 0.6 + k * 0.5, r); fadeEn(m, (1 - k) * 0.9); }); });
    },
    fire(c) {
      const p = P(), a = face(), s = c.sc, h = heroAt(1.25, 0.25, 0.45);
      if (ok()) { const g = this.model(c); show(g, 0.9, (t) => { followHero(g, 1.25, 0.25, 0.45); g.rotation.set(0, a + Math.PI / 2, 0.25 + Math.sin(t * 20) * 0.04); g.scale.setScalar(s); }, { out: 0.25 }); }
      for (let i = 0; i < 6; i++) pt({ x: h.x, y: h.y + 0.1, z: h.z, vx: Math.sin(a) * rnd(1, 2) + rnd(-0.3, 0.3), vy: rnd(0.4, 1), vz: Math.cos(a) * rnd(1, 2), life: 0.8, c: 0xfff4dc, c1: 0xc8b8a0, shape: 'feather', size: 0.12, size1: 0.02, I: 1.1 });
      this.wave(p.x, p.z, a, 0.6, s, 0xfff0d8, 1.4, 0.55, 3);
    },
    /* 0.6 秒後的殘響(真的那一發子彈):一片淡藍的直立聲波弧,後面拖兩層越來越淡的重影 */
    fx: { bullet(b) { if (!ok()) return; const mk = (I, z0) => { const m = glow({ c: 0x8ad0ff, e: 0xffffff, I, rim: 0.7, core: 0.6, flow: 4, ns: 4, side: T.DoubleSide }), w = mesh(gc('cy:echoArc', () => new T.CylinderGeometry(0.7, 0.7, 0.8, 20, 1, true, -0.55, 1.1)), m); w.position.z = z0 - 0.7; return w; };
        const g = group(mk(1.4, 0), mk(0.7, -0.45), mk(0.35, -0.9)); K2.onBullet(b, g, { upd: (t, o) => { o.children.forEach((w, i) => { w.scale.setScalar(1 + 0.08 * Math.sin(t * 20 - i)); }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 8, c: 0xd8f0ff, c1: 0x5aa8ff, shape: 'ring', speed: 1.6, life: 0.4, size: 0.12 }); } }
  });

  /* 5 灰燼心臟:生命低於 35% 時,火焰命中留下灰燼地帶 —— 炭黑心臟(兩心房 + 主動脈,裂縫透出餘火)
     在頭上「咚、咚」跳兩下,每跳一下抖落灰燼;命中處:焦黑灰堆地印 + 灰燼往下飄 + 餘火明滅。 */
  D('ashHeart', {
    z: '炭黑心臟(裂縫透餘火)頭上跳兩下抖落灰燼 → 命中處焦黑灰堆、灰燼往下飄、餘火明滅',
    c: 0x3a2a24, c1: 0xff6a20, arrive: 'drop',
    model: () => { const hm = solid({ c: 0x241612, e: 0xff4a08, h: 0xa07060, metal: 0.15, rimK: 0.5, I: 0.95, vein: 0.9, vp: 10, ns: 5, glow: 0 }), g = group();
      g.add(mesh(sph('hL', 0.22, 18, 12), hm, [-0.13, 0.08, 0])); g.add(mesh(sph('hL', 0.22, 18, 12), hm, [0.13, 0.08, 0])); g.add(mesh(cone('hB', 0.3, 0.45, 18), hm, [0, -0.2, 0], [Math.PI, 0, 0]));
      g.add(mesh(taper('aorta', [[0.05, 0.22, 0], [0.08, 0.42, 0], [0.2, 0.46, 0], [0.26, 0.38, 0]], [0.07, 0.065, 0.06, 0.055], 8), hm));
      g.add(mesh(taper('vena', [[-0.08, 0.22, 0.02], [-0.12, 0.42, 0.02]], [0.05, 0.045], 8), hm)); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.7; const b = 1 + 0.12 * Math.max(0, Math.sin(t * 8)); g.scale.setScalar(b); },
    fire(c) {
      const s = c.sc, T0 = tp(c, 9);
      if (ok()) { const g = this.model(c); show(g, 1, (t) => { followHero(g, 2.6, 0, 0.0); g.rotation.y = t; const beat = Math.max(Math.exp(-sq(t - 0.2) * 300), Math.exp(-sq(t - 0.5) * 300)); g.scale.setScalar(s * (0.85 + 0.25 * beat)); }, { out: 0.25 });
        [0.2, 0.5].forEach(tt => later(tt, () => { const h = heroAt(2.6, 0); burst(h.x, h.y, h.z, { n: 9, c: 0x5a4a44, c1: 0x1a1210, shape: 'ember', speed: 1.4, life: 1, size: 0.09, grav: 1.2, I: 0.8 }); burst(h.x, h.y, h.z, { n: 4, c: 0xffa060, c1: 0xff3a00, shape: 'ember', speed: 1, life: 0.6, size: 0.05, grav: 0.5, I: 1.8 }); })); }
      later(0.15, () => { decal(T0.x, T0.z, 1.2 * s, 0, { c: 0x3a2a20, e: 0xff6a20, d: 0x0a0604, life: 2.2, I: 0.8, hold: 0.7 });
        for (let i = 0; i < (lowQ() ? 6 : 14); i++) pt({ x: T0.x + rnd(-0.9, 0.9) * s, y: rnd(1.4, 2.4), z: T0.z + rnd(-0.9, 0.9) * s, vx: rnd(-0.2, 0.2), vy: rnd(-0.6, -0.3), vz: rnd(-0.2, 0.2), life: rnd(1, 1.6), c: 0x6a5a52, c1: 0x201814, shape: 'ember', size: 0.08, I: 0.7, turb: 1, delay: R() * 0.4 });
        for (let i = 0; i < 6; i++) pt({ x: T0.x + rnd(-0.7, 0.7) * s, y: 0.08, z: T0.z + rnd(-0.7, 0.7) * s, vy: rnd(0.2, 0.6), life: rnd(0.6, 1.2), c: 0xffb060, c1: 0xff3000, shape: 'dot', size: 0.06, I: 2, delay: R() * 1.2 }); });
    },
    fx: { zoneLook(z) { if (!z || !z.mesh) return; decal(z.x, z.z, z.r, 0, { c: 0x2a201a, e: 0xff5a10, d: 0x080402, life: Math.max(1, z.life || 2), I: 0.9, hold: 0.85 }); }, puff: false }
  });
  const sq = x => x * x;

  /* 6 琥珀捕夢網:每 6 秒攔下一枚子彈並反射 —— 琥珀圓環 + 蛛網絲 + 垂下的羽毛與珠子,
     在主角前方展開、網絲震一下(光沿絲跑),反射出一顆拖著網絲的琥珀珠。 */
  const webTex = () => tex('web', 256, 256, (g, W, H) => { g.clearRect(0, 0, W, H); g.strokeStyle = 'rgba(255,230,170,0.95)'; g.lineWidth = 2; const cx = W / 2, cy = H / 2, R0 = W * 0.47; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0); g.stroke(); } for (let r = 0.12; r < 1; r += 0.11) { g.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU, rr = R0 * r * (i % 2 ? 0.94 : 1); i ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.stroke(); } g.fillStyle = 'rgba(255,210,120,1)'; g.beginPath(); g.arc(cx, cy, 6, 0, TAU); g.fill(); });
  D('dreamNet', {
    z: '琥珀圓環 + 蛛網 + 垂羽與木珠在前方展開 → 攔下子彈時光沿網絲跑一圈 → 反射一顆拖網絲的琥珀珠',
    c: 0xffc060, c1: 0x8a5a20, arrive: 'drop',
    model: () => { const g = group(), am = solid({ c: 0xd88a20, e: 0xffd080, h: 0xfff0c0, metal: 0.15, rimK: 2, I: 1.25, glow: 0.3, a: 0.95 });
      g.add(mesh(tor('dnRing', 0.5, 0.04, 8, 40), am)); const wm = add(new T.MeshBasicMaterial({ map: webTex(), transparent: true, opacity: 0.9, side: T.DoubleSide })); g.add(mesh(plane('dnWeb', 0.96, 0.96), wm)); g.userData.wm = wm; g.userData.mats = [wm];
      [-0.3, 0, 0.3].forEach((x, i) => { const yy = -0.5 - (i === 1 ? 0.12 : 0); g.add(mesh(cyl('dnStr', 0.006, 0.006, 0.35, 4), am, [x, yy - 0.12, 0])); g.add(mesh(sph('dnBead', 0.045, 10, 8), M.wood(), [x, yy - 0.25, 0]));
        const f = mesh(plane('dnFeather', 0.11, 0.38), std({ map: X.featherTex ? X.featherTex() : null, color: 0xf8eedd, side: T.DoubleSide, alphaTest: 0.1 }, g.userData.mats), [x, yy - 0.48, 0]); g.add(f); });
      return g; },
    idle: (g, t) => { faceCam(g); g.rotation.z = Math.sin(t * 2) * 0.08; },
    fire(c) {
      const s = c.sc, a = face(), T0 = tp(c, 9);
      if (ok(2)) { const g = this.model(c); show(g, 0.9, (t) => { followHero(g, 1.6, 1.1); faceCam(g); g.rotateZ(Math.sin(t * 30) * 0.05 * (1 - seg(t, 0, 0.5))); g.scale.setScalar(s); g.userData.wm.opacity = 0.6 + 0.4 * Math.max(0, Math.sin(t * 14)); }, { out: 0.3 });
        later(0.12, () => { const h = heroAt(1.4, 1.1); for (let i = 0; i < 12; i++) { const an = i / 12 * TAU; pt({ x: h.x, y: h.y, z: h.z, vx: Math.cos(a) * Math.cos(an) * 1.6, vy: Math.sin(an) * 1.6, vz: -Math.sin(a) * Math.cos(an) * 1.6, life: 0.35, c: 0xfff0c0, c1: 0xffa030, shape: 'spark', size: 0.06, stretch: 1.5, I: 2 }); } }); }
    },
    fx: { puff: false,
      bullet(b) { if (!ok()) return; const bead = group(mesh(sph('amberBead', 0.13, 16, 12), solid({ c: 0xe09020, e: 0xffe0a0, metal: 0.1, rimK: 2.4, I: 1.4, glow: 0.4, a: 0.9 })), halo(0xffb040, 0.8, 0.6)); K2.onBullet(b, bead); K2.bTrail(b, { w: 0.035, c: 0xffc060, core: 0xfff4d0, I: 1.4, dur: 0.35 }); K2.bTrail(b, { w: 0.02, c: 0xffe0a0, core: 0xffffff, I: 1.2, dur: 0.5, y: 1.0 }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 12, c: 0xffe0a0, c1: 0xb06010, shape: 'spark', speed: 3, life: 0.4 }); } }
  });

  /* 7 獵星者箭袋:每施法 3 次追加 3 支星矢 —— 背上的皮革箭袋(露出羽尾的箭),三支箭往上抽出、
     劃一道弧再朝目標落下;箭本體:木桿 + 星形箭頭 + 三片羽,拖一串小星。打中:星芒 + 一小段星座連線。 */
  D('quiver', {
    z: '背上皮革箭袋 → 三支星矢往上抽出劃弧落向目標(木桿、星形箭頭、三羽)→ 拖小星,打中星芒與星座連線',
    c: 0x9a6a3a, c1: 0xfff0a0, arrive: 'drop',
    arrow: () => { const g = group(), wm = M.wood({ c: 0x8a6034 }); g.add(mesh(cyl('arShaft', 0.018, 0.018, 0.9, 6), wm, [0, 0, 0], [Math.PI / 2, 0, 0]));
      g.add(mesh(oct('arTip', 0.07, 1.6), glow({ c: 0xfff0a0, e: 0xffffff, I: 2, core: 1 }), [0, 0, 0.5], [Math.PI / 2, 0, 0]));
      for (let i = 0; i < 3; i++) g.add(mesh(plane('arFl', 0.07, 0.18), std({ color: 0xf0e8f8, side: T.DoubleSide, emissive: 0x6a5a8a, emissiveIntensity: 0.4 }), [0, 0, -0.38], [0, 0, i / 3 * TAU]));
      g.children.slice(2).forEach(f => { f.rotation.order = 'ZYX'; f.rotation.y = Math.PI / 2; }); return g; },
    model() { const g = group(), lm = std({ color: 0x6a4024, roughness: 0.8 }); g.add(mesh(cyl('qv', 0.16, 0.13, 0.75, 16), lm)); g.add(mesh(tor('qvBand', 0.16, 0.02, 6, 20), M.gold(), [0, 0.3, 0], [Math.PI / 2, 0, 0])); g.add(mesh(tor('qvBand', 0.16, 0.02, 6, 20), M.gold(), [0, -0.25, 0], [Math.PI / 2, 0, 0]));
      for (let i = 0; i < 5; i++) { const a = this.arrow(); a.rotation.x = -Math.PI / 2; a.scale.setScalar(0.7); a.position.set(rnd(-0.07, 0.07), 0.55, rnd(-0.07, 0.07)); g.add(a); } g.userData.mats = [lm]; return g; },
    idle: (g, t) => { g.rotation.set(0.25, t * 1.1, 0); },
    fire(c) {
      const s = c.sc, a = face();
      if (ok()) { const g = this.model(c); show(g, 0.8, (t) => { followHero(g, 1.3, -0.35, -0.15); g.rotation.set(-0.35, a, 0.25, 'YXZ'); g.scale.setScalar(s * 0.9); }, { out: 0.2 }); }
      for (let i = 0; i < (lowQ() ? 1 : 3); i++) later(0.05 + i * 0.07, () => { if (!ok()) return; const ar = this.arrow(); ar.scale.setScalar(s * 0.9); show(ar, 0.45, (t) => { const h = heroAt(1.55 + 1.6 * ease.out(seg(t, 0, 0.3)), -0.35, (i - 1) * 0.12); ar.position.copy(h); ar.rotation.set(-Math.PI / 2, 0, 0); if (t > 0.3 && !ar.userData.f) { ar.userData.f = 1; burst(h.x, h.y, h.z, { n: 6, c: 0xffffff, c1: 0xffd060, shape: 'star', speed: 1.4, life: 0.4, size: 0.08, I: 2.2 }); } }, { in: 0.05, out: 0.12 }); });
    },
    fx: { bullet(b) { if (!ok()) return; const ar = SIG.quiver.arrow(); K2.onBullet(b, ar, { upd: (t) => { if (R() < 0.5) pt({ x: b.x, y: 0.9, z: b.z, vy: 0.2, life: 0.4, c: 0xfff6c0, c1: 0xffc040, shape: 'star', size: 0.06, I: 2 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 8, c: 0xffffff, c1: 0xffd060, shape: 'star', speed: 2.2, life: 0.4, size: 0.09 }); } }
  });

  /* 8 銅鐘碎片:每 6 秒震盪周圍 2.5 公尺並打斷 —— 缺了一角的青銅古鐘(銅綠鏽斑)在頭上擺一下、敲響,
     聲波是「立起來的一圈圈波紋」(在腰的高度往外擴到 2.5 格,不是地上的環),地面跟著微震、銅綠碎屑抖落。 */
  D('bell', {
    z: '缺角青銅古鐘(銅綠鏽)頭上一擺敲響 → 腰高立起的聲波環一圈圈擴到 2.5 格 → 地面微震、銅綠碎屑抖落',
    c: 0x8a7040, c1: 0x70c0a0, arrive: 'drop',
    model: () => { const g = group(), bm = solid({ c: 0x8a6028, e: 0xe0a850, h: 0xffe0a0, metal: 0.55, rimK: 0.6, I: 0.95, vein: 0.35, vp: 9, ns: 7, glow: 0, side: T.DoubleSide });
      const prof = [[0.04, 0.44], [0.14, 0.42], [0.19, 0.34], [0.2, 0.15], [0.23, -0.05], [0.3, -0.2], [0.42, -0.32], [0.44, -0.36], [0.38, -0.35]];
      g.add(mesh(gc('la:bellCut', () => new T.LatheGeometry(prof.map(p => new T.Vector2(p[0], p[1])), 28, 0, TAU * 0.82)), bm));
      g.add(mesh(tor('bellHook', 0.06, 0.018, 6, 14), M.gold({ c: 0x7a5a2a }), [0, 0.47, 0]));
      g.add(mesh(sph('clapper', 0.07, 12, 10), M.silver({ c: 0x6a6050 }), [0, -0.22, 0])); return g; },
    idle: (g, t) => { g.rotation.z = Math.sin(t * 3) * 0.3; g.rotation.y = t * 0.5; },
    fire(c) {
      const p = P(), s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 0.9, (t) => { followHero(g, 2.8, 0); g.rotation.set(0, face(), Math.sin(t * 9) * 0.4 * (1 - seg(t, 0.2, 0.9))); g.scale.setScalar(s); }, { out: 0.25 }); }
      later(0.12, () => { const pp = P() || p; for (let i = 0; i < (lowQ() ? 2 : 4); i++) later(i * 0.11, () => { if (!ok()) return; const m = glow({ c: 0xd8b070, e: 0xe8fff0, I: 1.2 - i * 0.2, rim: 0.6, core: 0.5, flow: 5, ns: 6, side: T.DoubleSide }), w = mesh(cyl('bellWave', 1, 1, 0.5, 40, true), m); w.renderOrder = 26;
          X.put(w, 0.55, (k) => { const r = 0.4 + k * 2.3 * s; w.position.set(pp.x, 0.75, pp.z); w.scale.set(r, 1 - k * 0.6, r); fadeEn(m, (1 - k) * 0.85); }); });
        X.wave(pp.x, pp.z, 0.5, 0.5, 0.4); for (let i = 0; i < 14; i++) { const an = R() * TAU, rr = rnd(0.5, 2.4) * s; pt({ x: pp.x + Math.sin(an) * rr, y: 0.05, z: pp.z + Math.cos(an) * rr, vy: rnd(0.8, 1.8), life: 0.5, c: 0x9ad8b8, c1: 0x4a6a40, shape: 'shard', size: 0.06, grav: 5, I: 0.9, delay: rr * 0.08 }); }
        const h = heroAt(2.6, 0); burst(h.x, h.y, h.z, { n: 8, c: 0x8ad0b0, c1: 0x3a5a30, shape: 'shard', speed: 1, life: 0.9, size: 0.05, grav: 4, I: 0.8 }); });
    },
    fx: { puff: false }
  });

  /* 9 靜默面具:靜止 0.8 秒後下一擊必定爆擊 —— 白瓷面具(閉眼細縫、沒有嘴)浮到臉前,
     周圍的光點與灰塵「靜止」並往面具收進去(反向收縮的灰環),眼縫亮成一條細金線;那一擊時面具裂一道縫。 */
  const maskTex = () => tex('mask', 128, 160, (g, W, H) => { g.fillStyle = '#f2eee8'; g.beginPath(); g.ellipse(W / 2, H / 2, W * 0.46, H * 0.47, 0, 0, TAU); g.fill(); const gr = g.createRadialGradient(W / 2, H * 0.45, 4, W / 2, H / 2, W * 0.6); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(150,140,160,0.45)'); g.fillStyle = gr; g.fill(); g.strokeStyle = '#2a2430'; g.lineWidth = 3; g.lineCap = 'round'; [[0.3], [0.7]].forEach(([x]) => { g.beginPath(); g.moveTo(W * (x - 0.13), H * 0.43); g.quadraticCurveTo(W * x, H * 0.48, W * (x + 0.13), H * 0.43); g.stroke(); }); g.fillStyle = 'rgba(200,190,210,0.6)'; g.fillRect(W * 0.47, H * 0.5, W * 0.06, H * 0.16); g.strokeStyle = 'rgba(160,150,170,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(W * 0.42, H * 0.76); g.lineTo(W * 0.58, H * 0.76); g.stroke(); });
  D('mask', {
    z: '閉眼無嘴的白瓷面具浮到臉前 → 周圍光點靜止並被反向收縮的灰環吸進去 → 眼縫亮成金線;爆擊那一下面具裂縫',
    c: 0xf2eee8, c1: 0x6a6070, arrive: 'form',
    model: () => { const g = group(), mm = std({ map: maskTex(), color: 0xd8d4d0, roughness: 0.3, metalness: 0.05, side: T.DoubleSide, alphaTest: 0.05, emissive: 0x2a2630, emissiveIntensity: 0.2 });
      const geo = gc('maskG', () => { const p = new T.PlaneGeometry(0.5, 0.62, 12, 12), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i); a.setZ(i, -(x * x) * 1.6 - (y * y) * 0.5 + (Math.abs(x) < 0.05 && y > -0.05 && y < 0.12 ? 0.03 : 0)); } p.computeVertexNormals(); return p; });
      g.add(mesh(geo, mm)); g.userData.mats = [mm]; return g; },
    idle: (g, t) => { faceCam(g); },
    fire(c) {
      const s = c.sc, crit = c.hook === 'onHurt' ? false : c.hook !== 'tick';
      if (ok(2)) { const g = this.model(c); show(g, 1.1, (t) => { const h = heroAt(1.95, 0.35); g.position.copy(h); g.rotation.y = face(); g.scale.setScalar(s); }, { out: 0.35 });
        later(0.3, () => { const h = heroAt(1.85, 0.42); const m = glow({ c: 0xffd070, e: 0xffffff, I: 2.2, core: 1 }); [-1, 1].forEach(sd => { const ln = mesh(box('maskEye', 0.13, 0.012, 0.012), m); X.put(ln, 0.7, (k) => { const hh = heroAt(1.92, 0.5, sd * 0.1); ln.position.copy(hh); ln.rotation.y = face(); ln.scale.x = ease.out(seg(k, 0, 0.3)); fadeEn(m, 1 - seg(k, 0.6, 1)); }); }); }); }
      const p = P(); if (ok()) { const m = glow({ c: 0x8a8098, e: 0xe8e0f0, I: 0.9, rim: 0.5, core: 0.4, flow: -3, ns: 5 }), r = mesh(cyl('hush', 1, 1, 0.08, 40, true), m); X.put(r, 0.8, (k) => { const pp = P(); r.position.set(pp.x, 0.4, pp.z); const rr = (2.4 - 2.1 * ease.inQ(k)) * s; r.scale.set(rr, 1, rr); fadeEn(m, 0.8 * (1 - seg(k, 0.85, 1))); }); }
      for (let i = 0; i < (lowQ() ? 6 : 16); i++) { const an = R() * TAU, rr = rnd(1.4, 2.4) * s, y = rnd(0.3, 2), L = 0.8; pt({ x: p.x + Math.sin(an) * rr, y, z: p.z + Math.cos(an) * rr, vx: -Math.sin(an) * rr / L, vy: (1.9 - y) / L, vz: -Math.cos(an) * rr / L, life: L, c: 0xd8d0e8, c1: 0x6a6080, shape: 'dot', size: 0.05, I: 1, delay: 0.1 }); }
      if (crit && c.hook !== 'direct') later(0.9, () => { const h = heroAt(1.95, 0.4); burst(h.x, h.y, h.z, { n: 8, c: 0xffffff, c1: 0xb8b0c8, shape: 'shard', speed: 1.6, life: 0.5, size: 0.06 }); });
    },
    fx: { puff: false }
  });

  /* 10 雷鳴指環:爆擊時跳一道雷電 —— 粗金指環鑲著一顆裝著暴風雲的寶石,直立在手邊轉,
     寶石一閃,一道有分岔的立體雷從指環的寶石跳到目標;指環四周繞著幾條小電弧。打中:星形電火花。 */
  D('thunderRing', {
    z: '粗金指環鑲暴風雲寶石、直立在手邊轉 → 寶石一閃,分岔立體雷從寶石跳向目標 → 指環繞小電弧,打中星形電火花',
    c: 0xffd060, c1: 0x9ab0ff, arrive: 'form',
    model: () => { const g = group(); g.add(mesh(tor('tRing', 0.26, 0.07, 12, 32), M.gold({ glow: 0.2 }))); const gm = mesh(oct('tGem', 0.12, 1.2), solid({ c: 0x3a4aa0, e: 0xc0d0ff, h: 0xffffff, metal: 0.3, rimK: 2.4, I: 1.4, glow: 0.4, vein: 1.2, vp: 3, ns: 8 }), [0, 0.35, 0]); g.add(gm);
      g.add(mesh(cyl('tSet', 0.1, 0.08, 0.06, 6), M.gold(), [0, 0.3, 0])); g.userData.gem = gm; return g; },
    idle: (g, t) => { g.rotation.y = t * 2.2; },
    fire(c) {
      const s = c.sc, T0 = tp(c, 9), side = 0.75;
      if (ok(2)) { const g = this.model(c); show(g, 0.75, (t) => { followHero(g, 1.4, 0.2, side); g.rotation.y = t * 7; g.scale.setScalar(s * 0.95); g.userData.gem.material.uniforms.uGl.value = 0.4 + 2 * Math.exp(-sq(t - 0.12) * 120); }, { out: 0.2 });
        const A = () => heroAt(1.4 + 0.33 * s, 0.2, side); later(0.1, () => { bolt(A(), v3(T0.x, T0.y, T0.z), { c: 0x8aa0ff, core: 0xffffff, w: 0.09, life: 0.32, branches: highQ() ? 3 : 1, I: 3 }); const B = T0; burst(B.x, B.y, B.z, { n: 12, c: 0xffffff, c1: 0x8aa0ff, shape: 'star', speed: 3.4, life: 0.35, size: 0.1, I: 2.4 }); light(B.x, B.z, 0x9ab0ff, 2, 0.2); });
        if (!lowQ()) for (let i = 0; i < 3; i++) later(i * 0.12, () => { const c0 = A(), an = R() * TAU; bolt(c0, v3(c0.x + Math.cos(an) * 0.4, c0.y + rnd(-0.3, 0.3), c0.z + Math.sin(an) * 0.4), { c: 0xb0c0ff, core: 0xffffff, w: 0.025, life: 0.12, branches: 0, segs: 5, jag: 0.12 }); }); }
    },
    fx: { zap: false, hit(e) { burst(e.x, eh(e), e.z, { n: 6, c: 0xffffff, c1: 0x8aa0ff, shape: 'spark', speed: 3.5, life: 0.25, stretch: 1.4 }); } }
  });

  /* 11 鏡面甲片:每 5 秒一面鏡片擋子彈並反射光彈 —— 三片疊成鱗甲的長方鏡片(銀邊),在前方翻轉到位,
     一道高光從左到右掃過鏡面(會移動的反光帶),擋下的那一下迸成光彈射回去:白芯、邊緣帶一點虹色的稜光彈。 */
  const glintTex = () => tex('glint', 128, 32, (g, W, H) => { const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.2)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); });
  D('mirror', {
    z: '三片疊成鱗甲的長方鏡片在前方翻轉到位 → 一道會移動的高光從左到右掃過鏡面 → 擋下時迸出白芯帶虹邊的稜光彈',
    c: 0xe0e8f0, c1: 0xb0c8ff, arrive: 'form',
    model: () => { const g = group(); [-0.24, 0, 0.24].forEach((x, i) => { const pl = mesh(box('mirP', 0.24, 0.5, 0.02), M.glass({ c: 0xc8d8e8, e: 0xffffff, a: 0.85, rimK: 3 }), [x, i === 1 ? 0.04 : 0, i === 1 ? 0.02 : 0], [0, (i - 1) * -0.18, 0]); g.add(pl); g.add(mesh(box('mirF', 0.27, 0.53, 0.012), M.silver({ glow: 0.25 }), [x, i === 1 ? 0.04 : 0, (i === 1 ? 0.02 : 0) - 0.012], [0, (i - 1) * -0.18, 0])); });
      const gm = add(new T.MeshBasicMaterial({ map: glintTex(), transparent: true, opacity: 0.9 })), gl = mesh(plane('mirGl', 0.8, 0.55), gm, [0, 0.02, 0.04]); g.add(gl); g.userData.gl = gm; g.userData.mats = [gm]; return g; },
    idle: (g, t) => { faceCam(g); g.userData.gl.map.offset.x = ((t * 0.8) % 2) - 1; },
    fire(c) {
      const s = c.sc, a = face(), T0 = tp(c, 9);
      if (ok(2)) { const g = this.model(c); g.userData.gl.map = glintTex().clone(); g.userData.gl.map.needsUpdate = true; g.userData.gl.map.wrapS = T.ClampToEdgeWrapping;
        show(g, 0.85, (t) => { followHero(g, 1.4, 0.9); faceCam(g); g.rotateY((1 - ease.out(seg(t, 0, 0.25))) * Math.PI); g.scale.setScalar(s); g.userData.gl.map.offset.x = 0.9 - 1.8 * seg(t, 0.2, 0.55); }, { out: 0.25 }); }
      later(0.4, () => { const h = heroAt(1.2, 0.95); burst(h.x, h.y, h.z, { n: 14, c: 0xffffff, c1: 0xa0c0ff, shape: 'star', speed: 2.4, life: 0.35, size: 0.09, I: 2.4 }); light(h.x, h.z, 0xe0f0ff, 1.8, 0.2); });
    },
    orbit(it) { if (!ok()) return; const g = SIG.mirror.model(); g.userData.gl.map = glintTex().clone(); g.userData.gl.map.needsUpdate = true; g.scale.setScalar(0.65); K2.onOrbit(it, g, { y: 1.0, upd: (t, o) => { const pp = P(); o.rotation.y = Math.atan2(o.position.x - pp.x, o.position.z - pp.z); o.userData.gl.map.offset.x = ((t * 0.7) % 2.4) - 1.2; } }); },
    fx: { bullet(b) { if (!ok()) return; const bl = group(mesh(oct('prism', 0.12, 2), glow({ c: 0xd8e8ff, e: 0xffffff, I: 2.4, core: 1.2 }), null, [Math.PI / 2, 0, 0]), halo(0xc8e0ff, 0.7, 0.6)); K2.onBullet(b, bl, { upd: (t, o) => { o.children[0].rotation.y = t * 20; } }); K2.bTrail(b, { w: 0.07, c: 0xb0c8ff, core: 0xffffff, I: 2, dur: 0.16 }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 10, c: 0xffffff, c1: 0xffa0e0, shape: 'shard', speed: 3, life: 0.3 }); } }
  });

  /* 12 寒霜羅盤:每 5 秒定身最近的敵人 —— 結霜的航海羅盤(玻璃面、指針、羅經花),平攤在腳邊,
     指針轉幾圈後「卡」地指向敵人,一條冰晶從羅盤沿地面長到敵人腳下,冰晶牢籠(一圈冰柱)把牠包住。 */
  const roseTex = () => tex('rose', 256, 256, (g, W, H) => { const c = W / 2; g.fillStyle = '#18324a'; g.beginPath(); g.arc(c, c, c - 2, 0, TAU); g.fill(); g.strokeStyle = 'rgba(200,240,255,0.9)'; g.lineWidth = 2; for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, r0 = c * (i % 8 ? 0.86 : 0.78); g.beginPath(); g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * c * 0.94, c + Math.sin(a) * c * 0.94); g.stroke(); } g.fillStyle = 'rgba(190,235,255,0.85)'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, L = c * (i % 2 ? 0.45 : 0.72); g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a - 0.12) * L * 0.3, c + Math.sin(a - 0.12) * L * 0.3); g.lineTo(c + Math.cos(a) * L, c + Math.sin(a) * L); g.lineTo(c + Math.cos(a + 0.12) * L * 0.3, c + Math.sin(a + 0.12) * L * 0.3); g.fill(); } g.fillStyle = 'rgba(255,255,255,0.35)'; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(R() * W, R() * H, R() * 3, 0, TAU); g.fill(); } });
  D('frostCompass', {
    z: '結霜航海羅盤平攤腳邊、指針轉幾圈後卡向敵人 → 冰晶沿地面長到敵人腳下 → 一圈冰柱牢籠包住',
    c: 0x9ad8ff, c1: 0xffffff, arrive: 'drop',
    model: () => { const g = group(), rm = std({ map: roseTex(), color: 0xffffff, roughness: 0.4, emissive: 0x1a3a5a, emissiveIntensity: 0.5 }); g.add(mesh(cyl('cmpBody', 0.42, 0.44, 0.1, 36), M.silver({ c: 0xa0b8c8, e: 0xd8f4ff, glow: 0.15 })));
      g.add(mesh(cyl('cmpFace', 0.38, 0.38, 0.01, 36), rm, [0, 0.055, 0])); g.add(mesh(sph('cmpGlass', 0.39, 24, 8, 0, TAU, 0, Math.PI * 0.18), M.ice({ a: 0.35 }), [0, -0.3, 0]));
      const nd = group(mesh(cone('needle', 0.04, 0.34, 4), glow({ c: 0x6ad0ff, e: 0xffffff, I: 1.8, core: 1 }), [0, 0, 0.17], [Math.PI / 2, 0, 0]), mesh(cone('needle', 0.04, 0.34, 4), M.silver(), [0, 0, -0.17], [-Math.PI / 2, 0, 0])); nd.position.y = 0.09; g.add(nd); g.userData.nd = nd; g.userData.mats = [rm]; return g; },
    idle: (g, t) => { g.rotation.x = 0.6; g.userData.nd.rotation.y = t * 6; },
    fire(c) {
      const s = c.sc, p = P(), e = tgt(c, 9); const ang = e ? Math.atan2(e.x - p.x, e.z - p.z) : face();
      if (ok(2)) { const g = this.model(c); show(g, 1.2, (t) => { const pp = P(); const f = at(pp.x, pp.z, ang, 0.7); g.position.set(f.x, 0.12, f.z); g.scale.setScalar(s); const spin = t < 0.45 ? t * 26 : 0; g.userData.nd.rotation.y = t < 0.45 ? spin : lerp(ang + Math.sin((t - 0.45) * 40) * 0.2 * Math.exp(-(t - 0.45) * 10), ang, 0) ; }, { out: 0.3 }); }
      if (!e) return;
      later(0.5, () => { const A = at(p.x, p.z, ang, 1), L = Math.hypot(e.x - A.x, e.z - A.z), n = Math.min(10, Math.max(3, Math.round(L / 0.45))); const pts = []; for (let i = 0; i < n; i++) { const k = (i + 1) / n; pts.push({ x: lerp(A.x, e.x, k) + rnd(-0.12, 0.12), z: lerp(A.z, e.z, k) + rnd(-0.12, 0.12), d: i * 0.03, h: 0.35 + 0.2 * R(), s: 0.6 }); }
        if (ok()) X.spikes(pts, { mat: M.ice({ a: 0.85 }), h: 0.5, r: 0.09, sides: 4, life: 1.2, dust: 0xd8f4ff });
        later(n * 0.03 + 0.05, () => { if (!ok() || !alive(e)) return; const cage = []; for (let i = 0; i < (lowQ() ? 5 : 8); i++) { const an = i / 8 * TAU, rr = (e.r || 0.5) * 1.2; cage.push({ x: e.x + Math.sin(an) * rr, z: e.z + Math.cos(an) * rr, d: i * 0.02, h: 1.2 + 0.3 * R(), s: 1.1 }); } X.spikes(cage, { mat: M.ice({ a: 0.75 }), h: 1.3, r: 0.13, sides: 5, life: 1.5, dust: 0xffffff });
          decal(e.x, e.z, 1.1, 1, { c: 0x9ad8ff, e: 0xffffff, life: 1.6, I: 0.9 }); burst(e.x, eh(e), e.z, { n: 10, c: 0xffffff, c1: 0x8ad0ff, shape: 'shard', speed: 2, life: 0.6, size: 0.08 }); }); });
    },
    fx: { puff: false }
  });

  /* 13 貪婪錢袋:金幣掉落 20% 多一枚 —— 紫色絨布錢袋(金繩束口、袋口像在笑),在金幣掉落處彈出來,
     擠一下(壓扁再拉長)「噗」地吐出一枚實體金幣,金幣在空中翻轉、落地叮一聲。 */
  const coinMesh = (r, faceTxt, col) => { const ch = 'coinFace:' + faceTxt; const tx = tex(ch, 128, 128, (g, W, H) => { const c = W / 2, gr = g.createRadialGradient(c * 0.7, c * 0.7, 4, c, c, c); gr.addColorStop(0, '#fff6c0'); gr.addColorStop(0.6, '#e0a830'); gr.addColorStop(1, '#8a5a10'); g.fillStyle = gr; g.beginPath(); g.arc(c, c, c - 2, 0, TAU); g.fill(); g.strokeStyle = 'rgba(120,70,10,0.9)'; g.lineWidth = 5; g.beginPath(); g.arc(c, c, c - 9, 0, TAU); g.stroke(); g.fillStyle = 'rgba(110,60,8,0.95)'; g.font = 'bold 64px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(faceTxt, c, c + 4); });
    const fm = std({ map: tx, color: col || 0xffffff, metalness: 0.75, roughness: 0.3, emissive: 0x4a2a00, emissiveIntensity: 0.35 }), em = std({ color: col || 0xd0a030, metalness: 0.85, roughness: 0.3, emissive: 0x3a2000, emissiveIntensity: 0.3 });
    const m = new T.Mesh(cyl('coin' + r, r, r, r * 0.16, 28), [em, fm, fm]); m.rotation.x = Math.PI / 2; const g = group(m); g.userData.mats = [fm, em]; return g; };
  RS.kit.coinMesh = coinMesh;
  D('greedPurse', {
    z: '紫絨金繩錢袋(袋口在笑)在掉金處彈出 → 壓扁再拉長「噗」地吐出一枚實體金幣 → 金幣翻轉落地、叮一聲閃光',
    c: 0x7a3aa0, c1: 0xffd060, arrive: 'drop',
    model: () => { const g = group(), vm = std({ color: 0x6a2a90, roughness: 0.9, emissive: 0x2a0a40, emissiveIntensity: 0.3 }); g.add(mesh(sph('purse', 0.32, 20, 14), vm, [0, 0, 0], null, [1, 0.9, 1]));
      g.add(mesh(cyl('purseNeck', 0.1, 0.16, 0.16, 16), vm, [0, 0.3, 0])); g.add(mesh(tor('purseRope', 0.12, 0.025, 6, 20), M.gold({ glow: 0.2 }), [0, 0.3, 0], [Math.PI / 2, 0, 0]));
      g.add(mesh(cone('purseFlare', 0.2, 0.14, 16), vm, [0, 0.43, 0], [Math.PI, 0, 0])); g.add(mesh(tor('purseSmile', 0.12, 0.018, 4, 16, Math.PI), M.gold({ glow: 0.5 }), [0, 0.02, 0.3], [0, 0, Math.PI])); g.userData.mats = [vm]; return g; },
    idle: (g, t) => { g.rotation.y = t * 1.3; g.scale.set(1 + 0.08 * Math.sin(t * 9), 1 - 0.08 * Math.sin(t * 9), 1 + 0.08 * Math.sin(t * 9)); },
    fire(c) {
      const s = c.sc, o = c.a0 && c.a0.x != null ? c.a0 : (c.e || tp(c, 9));
      const x = o.x != null ? o.x : P().x, z = o.z != null ? o.z : P().z;
      if (ok()) { const g = this.model(c); show(g, 0.85, (t) => { g.position.set(x, 0.35 + 0.5 * ease.out(seg(t, 0, 0.2)), z); faceCam(g); const sq2 = t < 0.3 ? 1 : t < 0.38 ? 1 - (t - 0.3) * 4 : 0.7 + Math.min(0.5, (t - 0.38) * 6); g.scale.set(s * (2 - sq2), s * sq2, s * (2 - sq2)); }, { out: 0.25 }); }
      later(0.4, () => { if (!ok()) return; const cn = coinMesh(0.16, '¤'); const A = v3(x, 0.95, z), B = v3(x + rnd(-0.8, 0.8), 0.12, z + rnd(-0.8, 0.8));
        fly(cn, A, B, 0.45, 0.9, (q, t, o2) => { o2.rotation.x = t * 16; }, (Bp) => { burst(Bp.x, 0.2, Bp.z, { n: 10, c: 0xffffff, c1: 0xffc030, shape: 'star', speed: 2, life: 0.4, size: 0.08, I: 2.2 }); later(0.3, () => { cn.visible = false; }); }, { face: false }); });
    }
  });

  /* 14 戰場號角:房間剩 3 隻以下時震波 —— 彎曲的獸角號(象牙色、兩道銅箍、吹口),往上舉、斜吹,
     一圈圈「圓錐形」的音爆往前推,接著落地成一道揚起塵牆的大震波。 */
  D('warHorn', {
    z: '象牙彎角號(兩道銅箍)往上舉斜吹 → 一圈圈圓錐形音爆往前推 → 落地成揚起塵牆的大震波',
    c: 0xe8dcc0, c1: 0xc08040, arrive: 'rise',
    model: () => { const g = group(), im = solid({ c: 0xb8a684, e: 0xd8c8a0, h: 0xfff0d8, metal: 0.08, rimK: 0.5, I: 0.9, vein: 0.3, vp: 10, ns: 8 }), bm = M.gold({ c: 0x8a5a24, glow: 0.05, rimK: 0.8 });
      const pts = [[0, -0.1, -0.7], [0.08, 0.02, -0.4], [0.1, 0.18, -0.05], [0, 0.4, 0.25], [-0.18, 0.62, 0.38], [-0.3, 0.72, 0.3]]; g.add(mesh(taper('horn2', pts, [0.025, 0.045, 0.075, 0.12, 0.18, 0.24], 16), im));
      [[0.05, 0.08, -0.2], [0.03, 0.3, 0.2]].forEach((q, i) => g.add(mesh(tor('hornBand' + i, i ? 0.13 : 0.07, 0.02, 6, 20), bm, q, [Math.PI / 2 - i * 0.6, 0, 0])));
      g.add(mesh(cyl('hornMouth', 0.025, 0.035, 0.08, 10), bm, [0, 0, -0.52], [Math.PI / 2, 0, 0])); return g; },
    idle: (g, t) => { g.rotation.y = t * 0.9; },
    fire(c) {
      const p = P(), a = face(), s = c.sc * 1.15;
      if (ok()) { const g = this.model(c); show(g, 1.1, (t) => { followHero(g, 1.6, 0.3, 0.45); g.rotation.set(-0.5 - 0.3 * ease.out(seg(t, 0, 0.3)), a, 0, 'YXZ'); g.scale.setScalar(s); g.position.y += Math.sin(t * 40) * 0.01 * seg(t, 0.3, 0.8); }, { out: 0.3 }); }
      /* 音爆:往前一層層扇形的聲波(平放在胸口高度,從上面看是一把張開的扇) */
      const fanT = tex('hornFan', 128, 16, (g2, W2, H2) => { const gr = g2.createLinearGradient(0, 0, 0, H2); gr.addColorStop(0, 'rgba(255,240,210,0)'); gr.addColorStop(0.5, 'rgba(255,230,190,1)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, W2, H2); });
      for (let i = 0; i < (lowQ() ? 2 : 5); i++) later(0.3 + i * 0.09, () => { if (!ok()) return; const m = add(new T.MeshBasicMaterial({ map: fanT, color: 0xffe8c0, transparent: true, opacity: 0.9, side: T.DoubleSide })), fn = mesh(gc('rg:hornFan', () => { const r2 = new T.RingGeometry(0.86, 1, 28, 1, -0.55, 1.1); r2.rotateX(-Math.PI / 2); return r2; }), m); fn.renderOrder = 27;
        X.put(fn, 0.55, (k) => { const pp = P(); fn.position.set(pp.x, 1.3 - k * 0.6, pp.z); fn.rotation.y = a - Math.PI / 2; const r = 0.6 + k * 4.2 * s; fn.scale.set(r, 1, r); m.opacity = 0.9 * (1 - k) * (1 - i * 0.12); }); });
      later(0.62, () => { const pp = P() || p; ring(pp.x, pp.z, 4.2 * s, { c: 0xc89850, e: 0xffe8c0, I: 1.0, w: 0.06, life: 0.6 }); X.shake(0.25); X.wave(pp.x, pp.z, 0.8, 0.7, 0.6);
        for (let i = 0; i < (lowQ() ? 14 : 36); i++) { const an = i / 36 * TAU, rr = 1; pt({ x: pp.x + Math.sin(an) * rr, y: 0.1, z: pp.z + Math.cos(an) * rr, vx: Math.sin(an) * 7 * s, vy: rnd(1.5, 3), vz: Math.cos(an) * 7 * s, life: 0.7, c: 0xc8a878, c1: 0x5a4430, shape: 'smoke', size: 0.5, size1: 0.9, drag: 3, grav: 2, I: 0.6 }); } });
    },
    fx: { shock: false }
  });

  /* 15 守夜燭台:生命低於 50% 時技能命中回 2 血 —— 銅燭台 + 白蠟燭 + 一朵燭火(在主角身旁),
     命中處飄起一朵小燭火,慢慢漂回燭台,燭火「呼」地竄高一下,一滴蠟淚沿燭身流下,溫暖的橘光照在主角身上。 */
  const flameTex = () => tex('flame', 64, 128, (g, W, H) => { const gr = g.createRadialGradient(W / 2, H * 0.7, 2, W / 2, H * 0.62, H * 0.5); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.25, 'rgba(255,220,120,0.95)'); gr.addColorStop(0.6, 'rgba(255,130,30,0.5)'); gr.addColorStop(1, 'rgba(255,80,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(W / 2, 2); g.quadraticCurveTo(W * 0.95, H * 0.6, W / 2, H - 4); g.quadraticCurveTo(W * 0.05, H * 0.6, W / 2, 2); g.fill(); });
  const flameSpr = (s) => { const m = new T.SpriteMaterial({ map: flameTex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending }); const sp = new T.Sprite(m); sp.scale.set(s * 0.5, s, 1); sp.userData.op = 1; return sp; };
  RS.kit.flameSpr = flameSpr;
  D('candle', {
    z: '銅燭台白蠟燭在身旁 → 命中處飄起一朵小燭火慢慢漂回燭台 → 燭火竄高、蠟淚沿燭身流下、暖橘光照在主角身上',
    c: 0xffd8a0, c1: 0xff9030, arrive: 'rise',
    model: () => { const g = group(), bm = M.gold({ c: 0xb08040, glow: 0.12 }); g.add(mesh(lathe('candleStand', [[0, -0.4], [0.2, -0.4], [0.22, -0.37], [0.06, -0.33], [0.05, -0.1], [0.12, -0.06], [0.13, -0.03], [0, -0.03]]), bm));
      g.add(mesh(cyl('wax', 0.07, 0.075, 0.42, 16), std({ color: 0xf4ecdc, roughness: 0.6, emissive: 0x6a4a20, emissiveIntensity: 0.25 }), [0, 0.18, 0])); const f = flameSpr(0.3); f.position.y = 0.48; g.add(f); g.userData.f = f; g.userData.mats = [g.children[1].material]; return g; },
    idle: (g, t) => { g.rotation.y = t * 0.6; g.userData.f.scale.set(0.15 + 0.02 * Math.sin(t * 13), 0.3 + 0.04 * Math.sin(t * 17), 1); },
    fire(c) {
      const s = c.sc, T0 = tp(c, 9), side = -0.75;
      const C0 = () => heroAt(1.25, 0.1, side);
      if (ok()) { const g = this.model(c); show(g, 1.4, (t) => { const h = C0(); g.position.copy(h); g.scale.setScalar(s); const flare = 1 + 1.2 * Math.exp(-sq(t - 0.95) * 30); g.userData.f.scale.set(0.15 * flare, 0.3 * flare + 0.03 * Math.sin(t * 17), 1); }, { out: 0.3 }); }
      if (!ok()) return; const w = group(flameSpr(0.28), halo(0xffa040, 0.6, 0.5)); const A = v3(T0.x, T0.y + 0.2, T0.z);
      fly(w, A, () => { const h = C0(); return v3(h.x, h.y + 0.5 * s, h.z); }, 0.85, 0.6, (q, t) => { if (R() < 0.4) pt({ x: w.position.x, y: w.position.y, z: w.position.z, vy: 0.5, life: 0.5, c: 0xffe0a0, c1: 0xff6010, shape: 'ember', size: 0.05, I: 1.8 }); }, () => { w.visible = false; const h = heroAt(1, 0); light(h.x, h.z, 0xffa050, 1.8, 0.5); const pp = P(); for (let i = 0; i < 8; i++) { const an = R() * TAU; pt({ x: pp.x + Math.sin(an) * 0.5, y: rnd(0.4, 1.6), z: pp.z + Math.cos(an) * 0.5, vy: 0.6, life: 0.8, c: 0xfff0c0, c1: 0xff9040, shape: 'dot', size: 0.06, I: 1.4 }); } });
      later(1.0, () => { const h = C0(); pt({ x: h.x + 0.07, y: h.y + 0.35 * s, z: h.z, vy: -0.35, life: 0.9, c: 0xfffaf0, c1: 0xe8dcc8, shape: 'dot', size: 0.04, size1: 0.04, I: 0.9 }); });
    },
    fx: { puff: false }
  });

  /* 16 奧丁的殘缺眼罩:移動 1 秒後,下次施法多一發追蹤眼光彈 —— 皮革眼罩掀開,底下一隻刻著盧恩虹膜的金眼睜開,
     看向目標;射出的彈 = 一顆會轉向目標的眼珠(虹膜朝前),後面拖一道紫金色「視線」光痕。 */
  const irisTex = () => tex('iris', 128, 128, (g, W, H) => { const c = W / 2; g.fillStyle = '#f4f0e8'; g.fillRect(0, 0, W, H); const gr = g.createRadialGradient(c, c, 4, c, c, c * 0.48); gr.addColorStop(0, '#120a02'); gr.addColorStop(0.3, '#ffcc40'); gr.addColorStop(0.75, '#b06010'); gr.addColorStop(1, '#3a1a00'); g.fillStyle = gr; g.beginPath(); g.arc(c, c, c * 0.48, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,240,180,0.9)'; g.lineWidth = 2; g.font = 'bold 18px serif'; g.fillStyle = 'rgba(255,240,190,0.95)'; g.textAlign = 'center'; g.textBaseline = 'middle'; 'ᚨᛟᚱᛞᛁᚾ'.split('').forEach((ch, i) => { const a = i / 6 * TAU; g.fillText(ch, c + Math.cos(a) * c * 0.36, c + Math.sin(a) * c * 0.36); }); g.fillStyle = '#000'; g.beginPath(); g.arc(c, c, c * 0.14, 0, TAU); g.fill(); });
  const eyeball = (r, lst) => { const m = std({ map: irisTex(), color: 0xffffff, roughness: 0.2, emissive: 0x6a4a10, emissiveIntensity: 0.5 }, lst); const e = mesh(sph('eye', r, 24, 16), m); e.rotation.y = -Math.PI / 2; return group(e); };
  D('odinEye', {
    z: '皮革眼罩掀開 → 盧恩虹膜金眼睜開看向目標 → 射出會轉向的眼珠彈(虹膜朝前),拖紫金色視線光痕',
    c: 0xffcc40, c1: 0x6a40a0, arrive: 'form',
    model: () => { const L = [], g = group(eyeball(0.2, L)); const pm = std({ color: 0x3a2418, roughness: 0.8 }, L); const patch = mesh(sph('patch', 0.24, 18, 10, 0, Math.PI, 0, Math.PI * 0.5), pm, [0, 0, 0.02], [Math.PI / 2, 0, 0]); g.add(patch); g.userData.patch = patch;
      g.add(mesh(tor('patchStrap', 0.3, 0.015, 4, 30), std({ color: 0x2a1a10 }, L), [0, 0.02, 0], [0, 0, 0])); g.userData.mats = L; return g; },
    idle: (g, t) => { faceCam(g); g.userData.patch.rotation.x = Math.PI / 2 + 1.6 * ease.out(seg(t, 0.3, 0.7)); },
    fire(c) {
      const s = c.sc, T0 = tp(c, 10), ready = c.hook === 'tick' || c.hook === 'direct' || c.get;
      if (ok(2)) { const g = this.model(c); show(g, 0.95, (t) => { followHero(g, 2.6, 0.1); g.scale.setScalar(s); g.userData.patch.rotation.x = Math.PI / 2 + 1.6 * ease.out(seg(t, 0.1, 0.4)); const tt = T0.e && T0.e.hp > 0 ? T0.e : T0; g.lookAt(tt.x, eh(tt) || 1, tt.z); }, { out: 0.3 });
        later(0.4, () => { const h = heroAt(2.6, 0.1); burst(h.x, h.y, h.z, { n: 8, c: 0xffe080, c1: 0x7a40c0, shape: 'rune', speed: 1.2, life: 0.7, size: 0.12, I: 1.6 }); }); }
    },
    fx: { bullet(b) { if (!ok()) return; const L = [], e = eyeball(0.16, L); e.userData.mats = L; const g = group(e, halo(0xffcc60, 0.7, 0.5)); K2.onBullet(b, g); trail(() => (b.dead || G.bullets.indexOf(b) < 0 ? null : v3(b.x, 0.9, b.z)), { w: 0.12, c: 0x8a50d0, core: 0xffe080, I: 1.5, dur: 0.3, life: (b.life || 1.6) + 0.3 }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 9, c: 0xffe080, c1: 0x7a40c0, shape: 'rune', speed: 2, life: 0.45, size: 0.1 }); } }
  });

  /* 17 命運的三女神之線:命中累積線 → 射出命運剪刃 —— 金、銀、紅三股線從主角連到目標(每累積一層多一股、扭在一起),
     集滿時一把巨大的金色剪刀在目標前「喀嚓」剪下,斷掉的線頭往兩邊甩開化成光絲。 */
  D('norns', {
    z: '金銀紅三股命運線從主角連到目標(每命中一次多一股、扭成一束)→ 集滿時射出張開的金色命運剪刃(拖紅線)→ 打中時剪刃喀嚓闔上、斷線甩開化光絲',
    c: 0xffd060, c1: 0xd04050, arrive: 'form',
    shears: () => { const g = group(), gm = M.gold({ glow: 0.25, metal: 0.9 }); const blade = () => mesh(ext('shBlade', () => shape([[0, 0], [0.05, 0.04], [0.62, 0.02], [0.66, 0], [0.62, -0.015], [0.05, -0.03]]), 0.02, 0.006), gm);
      const ringH = () => mesh(tor('shRing', 0.09, 0.02, 6, 16), gm, [-0.14, 0, 0]); const A = group(blade(), ringH()), B = group(blade(), ringH()); B.rotation.x = Math.PI; g.add(A, B); g.add(mesh(cyl('shPin', 0.025, 0.025, 0.06, 10), M.silver(), [0, 0, 0], [Math.PI / 2, 0, 0])); g.userData.A = A; g.userData.B = B; return g; },
    model() { const g = this.shears(); g.userData.A.rotation.z = 0.4; g.userData.B.rotation.z = -0.4; return g; },
    idle: (g, t) => { faceCam(g); const o = 0.4 * Math.abs(Math.sin(t * 2.5)); g.userData.A.rotation.z = o; g.userData.B.rotation.z = -o; },
    threads(e, n, life, cut) {
      const cols = [0xffd060, 0xe8ecff, 0xff5060];
      for (let i = 0; i < n; i++) { if (!ok()) break; const m = X.ribbonMat({ c: cols[i], core: 0xffffff, I: 1.6, flow: 2, ns: 6, soft: 0.7, cw: 12 }), st = X.strip(16, m); st.renderOrder = 28;
        X.put(st, life, (k, t) => { if (!alive(e)) { st.visible = false; return; } const pp = P(), A = v3(pp.x, 1.2, pp.z), B = v3(e.x, eh(e), e.z), L = A.distanceTo(B), cu = cut ? seg(k, 0.3, 1) : 0, pairs = [];
          for (let j = 0; j < 16; j++) { const u = j / 15, ph = u * L * 3 + i * TAU / 3 + t * 4; const P0 = A.clone().lerp(B, u); P0.y += Math.cos(ph) * 0.07; P0.x += Math.sin(ph) * 0.07; if (cu && u > 0.5) { P0.y += cu * (u - 0.5) * 3 * (i - 1); P0.x += cu * 0.5 * (i - 1) * (u - 0.5); } pairs.push([P0.x, P0.y + 0.015, P0.z, P0.x, P0.y - 0.015, P0.z]); }
          st.set(pairs); if (m.uniforms.uA) m.uniforms.uA.value = 1 - seg(k, 0.7, 1); }); }
    },
    fire(c) {
      const e = tgt(c, 10); if (!e) return;
      const R0 = G.ownedRelic && G.ownedRelic('norns'), n = R0 && R0.st ? R0.st.n || 0 : 1;
      if (c.hook === 'onHit' && n > 0) { this.threads(e, Math.min(3, n), 0.55, false); return; }
      this.threads(e, 3, 0.8, true);
      const h = heroAt(1.2, 0.3); burst(h.x, h.y, h.z, { n: 8, c: 0xfff0c0, c1: 0xff5060, shape: 'spark', speed: 2, life: 0.3, stretch: 1.4 });
    },
    fx: { bullet(b) { if (!ok()) return; const g = SIG.norns.shears(); g.scale.setScalar(1.1); g.userData.A.rotation.z = 0.55; g.userData.B.rotation.z = -0.55; K2.onBullet(b, group(g), { upd: (t, o) => { g.rotation.set(Math.PI / 2, 0, -Math.PI / 2); g.rotation.x = Math.PI / 2 + t * 6; } }); K2.bTrail(b, { w: 0.03, c: 0xff5060, core: 0xffe0e0, I: 1.4, dur: 0.4 }); K2.bTrail(b, { w: 0.025, c: 0xffd060, core: 0xffffff, I: 1.4, dur: 0.3, y: 1.0 }); }, trail: false,
      bulletEnd(b) { if (ok()) { const g = SIG.norns.shears(); show(g, 0.35, (t) => { g.position.set(b.x, 0.95, b.z); faceCam(g); g.scale.setScalar(1.3); const o = 0.55 * (1 - ease.inQ(seg(t, 0, 0.1))); g.userData.A.rotation.z = o; g.userData.B.rotation.z = -o; }, { in: 0, out: 0.15 }); }
        burst(b.x, 0.95, b.z, { n: 14, c: 0xffffff, c1: 0xffd060, shape: 'spark', speed: 3.5, life: 0.4, stretch: 1.6, I: 2.4 }); for (let i = 0; i < 6; i++) pt({ x: b.x, y: 0.95, z: b.z, vx: rnd(-2, 2), vy: rnd(0.5, 2), vz: rnd(-2, 2), life: 0.6, c: [0xffd060, 0xe8ecff, 0xff5060][i % 3], c1: 0xffffff, shape: 'spark', size: 0.04, stretch: 3, I: 2 }); } }
  });

  /* 18 銜尾蛇之環:施法後一發彈繞回來 —— 一條咬著自己尾巴的金綠鱗蛇(環形身體帶鱗紋 + 蛇頭),在主角腰間水平轉,
     接著鬆口、整條展開成一條往前飛又繞回來的蛇(蛇頭領頭、身體是一條有鱗紋的帶子)。 */
  const scaleTex = () => tex('scales', 128, 64, (g, W, H) => { g.fillStyle = '#2a5a2a'; g.fillRect(0, 0, W, H); for (let y = 0; y < 5; y++) for (let x = 0; x < 9; x++) { const cx = x * 16 + (y % 2) * 8, cy = y * 14; const gr = g.createRadialGradient(cx, cy, 1, cx, cy + 4, 12); gr.addColorStop(0, '#e8d070'); gr.addColorStop(0.6, '#5a9a3a'); gr.addColorStop(1, '#1a3a1a'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy + 6, 9, Math.PI, 0); g.fill(); } });
  const snakeHead = (L) => { const sm = std({ map: scaleTex(), color: 0xffffff, roughness: 0.4, metalness: 0.3, emissive: 0x2a4a10, emissiveIntensity: 0.3 }, L); const g = group(mesh(sph('snHead', 0.12, 16, 12), sm, [0, 0, 0], null, [0.9, 0.6, 1.4])); [-1, 1].forEach(sd => g.add(mesh(sph('snEye', 0.025, 8, 6), new T.MeshBasicMaterial({ color: 0xffd040 }), [sd * 0.06, 0.05, 0.07]))); return g; };
  D('ouroboros', {
    z: '金綠鱗蛇咬著自己的尾巴、在腰間水平轉一圈 → 鬆口時那一發回返彈變成一條蛇頭領頭、鱗紋身體的蛇,沿原方向飛出',
    c: 0x6ab04a, c1: 0xe8d070, arrive: 'form',
    model: () => { const L = [], g = group(); const sm = std({ map: scaleTex(), color: 0xffffff, roughness: 0.4, metalness: 0.3, emissive: 0x1a3a0a, emissiveIntensity: 0.35 }, L); sm.map.wrapS = sm.map.wrapT = T.RepeatWrapping; sm.map.repeat.set(6, 1);
      g.add(mesh(tor('ouro', 0.42, 0.07, 10, 40, TAU * 0.92), sm, null, [Math.PI / 2, 0, 0])); const h = snakeHead(L); h.position.set(0.42, 0, 0.03); h.rotation.y = Math.PI; g.add(h); g.userData.mats = L; return g; },
    idle: (g, t) => { g.rotation.y = t * 1.6; },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 0.75, (t) => { followHero(g, 1.0, 0); g.rotation.y = t * 9; g.scale.setScalar(s * 1.6 * (1 - 0.3 * seg(t, 0.5, 0.75))); }, { out: 0.2 }); }
      const pp = P(); for (let i = 0; i < 10; i++) { const an = i / 10 * TAU; pt({ x: pp.x + Math.sin(an) * 0.65 * s, y: 1, z: pp.z + Math.cos(an) * 0.65 * s, cx: pp.x, cz: pp.z, swirl: 6, vy: 0, life: 0.5, c: 0xe8f0a0, c1: 0x3a8a2a, shape: 'spark', size: 0.05, I: 1.6 }); }
    },
    fx: { bullet(b) { if (!ok(2)) return; const L = [], head = snakeHead(L); head.userData.mats = L; head.scale.setScalar(1.5); K2.onBullet(b, head, { upd: (t, o) => { o.position.x += Math.cos(o.rotation.y) * Math.sin(t * 14) * 0.12; o.position.z -= Math.sin(o.rotation.y) * Math.sin(t * 14) * 0.12; } });
        const m = X.ribbonMat({ c: 0x5aa03a, core: 0xe8d070, I: 1.3, flow: 3, ns: 10, soft: 0.4, cw: 6, fill: 0.9 }), body = X.strip(18, m), H = []; body.renderOrder = 28;
        X.put(body, (b.life || 1.6) + 0.3, (k, t) => { if (!(b.dead || G.bullets.indexOf(b) < 0)) H.unshift(head.position.clone()); else H.pop(); if (H.length > 18) H.length = 18; if (H.length < 2) { body.visible = false; return; } body.visible = true; const pr = H.map((p0, j) => { const w = 0.09 * (1 - j / 20); return [p0.x, p0.y + w, p0.z, p0.x, p0.y - w, p0.z]; }); body.set(pr); }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 10, c: 0xe8f0a0, c1: 0x2a6a1a, shape: 'shard', speed: 2.4, life: 0.4, size: 0.07 }); } }
  });

  /* 19 世界樹之果:每擊敗 N 隻回血(滿血轉護盾) —— 主角背後長出一小段世界樹枝(樹皮枝條 + 嫩葉),
     一顆金綠色的果實由小長大、熟透落進主角手裡,化成往上冒的樹汁光點;滿血時果皮展開成一層金色護殼。 */
  D('yggFruit', {
    z: '背後長出世界樹枝(樹皮 + 嫩葉)→ 金綠果實由小長大、熟透落進手裡 → 化成樹汁光點;滿血時果皮展開成金色護殼',
    c: 0x9ad050, c1: 0xffd060, arrive: 'rise',
    fruit: () => { const g = group(mesh(lathe('apple', [[0, -0.2], [0.12, -0.19], [0.2, -0.1], [0.21, 0.05], [0.16, 0.15], [0.06, 0.17], [0, 0.13]]), solid({ c: 0xb8d040, e: 0xffe080, h: 0xffffff, metal: 0.1, rimK: 2, I: 1.25, glow: 0.35 })));
      g.add(mesh(cyl('stem', 0.012, 0.016, 0.1, 6), M.wood(), [0, 0.19, 0], [0, 0, 0.2])); g.add(mesh(plane('leafP', 0.12, 0.06), std({ color: 0x4aa030, side: T.DoubleSide, emissive: 0x204010, emissiveIntensity: 0.4 }), [0.06, 0.22, 0], [0, 0, -0.5])); g.userData.mats = [g.children[2].material]; return g; },
    model() { return this.fruit(); },
    idle: (g, t) => { g.rotation.y = t * 1.2; },
    fire(c) {
      const s = c.sc, shield = c.hook === 'onKill' && G.p && G.p.hp >= G.p.maxHp;
      if (ok()) { const bm = M.wood({ c: 0x6a4a2a }), br = group(mesh(taper('ygBranch', [[0, 0, 0], [0.1, 0.5, -0.1], [0.05, 0.95, 0.05], [0.3, 1.25, 0.1]], [0.08, 0.06, 0.04, 0.02], 8), bm), mesh(taper('ygTwig', [[0.05, 0.7, 0], [-0.25, 0.95, 0.05], [-0.35, 1.05, 0.1]], [0.03, 0.02, 0.01], 6), bm));
        for (let i = 0; i < 6; i++) br.add(mesh(plane('ygLeaf', 0.16, 0.08), std({ color: 0x5ab03a, side: T.DoubleSide, emissive: 0x2a5010, emissiveIntensity: 0.5 }), [rnd(-0.3, 0.3), rnd(0.6, 1.2), rnd(-0.1, 0.15)], [rnd(-1, 1), rnd(0, 3), rnd(-1, 1)]));
        br.userData.mats = br.children.slice(2).map(x => x.material); show(br, 1.4, (t) => { const pp = P(); const b = at(pp.x, pp.z, face(), -0.45, 0.25); br.position.set(b.x, 0.6, b.z); br.rotation.y = face(); br.scale.set(s, s * ease.out(seg(t, 0, 0.4)) + 0.01, s); }, { in: 0, out: 0.35 }); }
      if (!ok()) return; const f = this.fruit(); const F0 = () => { const pp = P(); const b = at(pp.x, pp.z, face(), -0.45, 0.25); return v3(b.x + 0.3 * s, 0.6 + 1.2 * s, b.z); };
      show(f, 1.2, (t) => { const k = seg(t, 0.4, 0.75); const A = F0(), B = heroAt(1, 0.25); f.position.copy(A.clone().lerp(B, ease.inQ(k))); f.scale.setScalar(s * (0.2 + 0.8 * ease.out(seg(t, 0, 0.4))) * (1 - 0.6 * seg(t, 0.75, 0.85))); }, { in: 0, out: 0.15 });
      later(0.9, () => { const pp = P(); for (let i = 0; i < 14; i++) { const an = R() * TAU; pt({ x: pp.x + Math.sin(an) * 0.3, y: 0.9, z: pp.z + Math.cos(an) * 0.3, vx: Math.sin(an) * 0.8, vy: rnd(1.2, 2.2), vz: Math.cos(an) * 0.8, life: 0.8, c: 0xe8ffb0, c1: 0x60c030, shape: 'dot', size: 0.07, I: 1.5 }); }
        if (shield && ok()) { const m = solid({ c: 0xc8a030, e: 0xfff0a0, h: 0xffffff, metal: 0.5, rimK: 2, I: 1.1, glow: 0.3, a: 0.55, side: T.DoubleSide }), sh = group(); for (let i = 0; i < 6; i++) sh.add(mesh(sph('rind', 0.95, 12, 8, i / 6 * TAU, TAU / 6 - 0.05, 0.2, Math.PI - 0.4), m));
          show(sh, 1.2, (t) => { const p2 = P(); sh.position.set(p2.x, 0.95, p2.z); sh.rotation.y = t; sh.children.forEach((q, i) => { q.rotation.y = (1 - ease.out(seg(t, 0, 0.4))) * 0.8 * (i % 2 ? 1 : -1); }); sh.scale.setScalar(s); }, { out: 0.35 }); } });
    }
  });

  /* 20 英靈殿的戰鼓:連續放不同技能 → 追加音波 —— 一面北歐戰鼓(獸皮鼓面、交叉繩、銅釘鼓框)+ 一根鼓槌,
     槌子敲下、鼓面一圈漣漪,往前飛出的是「一片片新月形的聲波前緣」,越飛越寬。 */
  const drumTex = () => tex('drumSide', 256, 64, (g, W, H) => { g.fillStyle = '#6a3a1a'; g.fillRect(0, 0, W, H); g.strokeStyle = '#e8d8b0'; g.lineWidth = 3; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(i * W / 12, 4); g.lineTo((i + 0.5) * W / 12, H - 4); g.lineTo((i + 1) * W / 12, 4); g.stroke(); } g.fillStyle = '#c8a040'; for (let i = 0; i < 24; i++) { g.beginPath(); g.arc(i * W / 24 + 5, 4, 3, 0, TAU); g.fill(); g.beginPath(); g.arc(i * W / 24 + 5, H - 4, 3, 0, TAU); g.fill(); } });
  D('drum', {
    z: '北歐戰鼓(獸皮鼓面、交叉繩、銅釘鼓框)+ 鼓槌敲下 → 鼓面一圈漣漪 → 音波彈是一片片越飛越寬的新月形聲波前緣(會微微震)',
    c: 0xc89050, c1: 0xffe0a0, arrive: 'drop',
    model: () => { const L = [], g = group(), sm = std({ map: drumTex(), color: 0xffffff, roughness: 0.7 }, L), hm = std({ color: 0xe8d8b8, roughness: 0.85, emissive: 0x3a2a10, emissiveIntensity: 0.2 }, L);
      g.add(new T.Mesh(cyl('drum', 0.38, 0.38, 0.34, 28), [sm, hm, hm])); const st = group(mesh(cyl('stick', 0.02, 0.025, 0.55, 8), M.wood()), mesh(sph('stickHead', 0.06, 10, 8), std({ color: 0xd8c8a0 }, L), [0, 0.28, 0])); st.position.set(0.25, 0.4, 0); g.add(st); g.userData.st = st; g.userData.mats = L; return g; },
    idle: (g, t) => { g.rotation.set(0.5, t * 0.8, 0); g.userData.st.rotation.z = -0.6 + Math.max(0, Math.sin(t * 6)) * 0.9; },
    fire(c) {
      const s = c.sc, a = face();
      if (ok()) { const g = this.model(c); show(g, 0.9, (t) => { followHero(g, 1.4, 0.7); g.rotation.set(1.1, a, 0, 'YXZ'); g.scale.setScalar(s * 0.9); g.userData.st.rotation.z = t < 0.18 ? -0.9 + t * 5 : 0.05 + (t - 0.18) * 0.5; }, { out: 0.25 });
        later(0.18, () => { const h = heroAt(1.55, 0.7); if (ok()) { const m = glow({ c: 0xffe0a0, e: 0xffffff, I: 1.6, rim: 0.6, core: 0.8 }), r = mesh(tor('drumRip', 0.2, 0.012, 4, 32), m); X.put(r, 0.35, (k) => { r.position.copy(h); r.rotation.set(Math.PI / 2 - 1.1, 0, 0); r.rotation.order = 'YXZ'; r.rotation.y = a; r.scale.setScalar(1 + k * 0.8); fadeEn(m, 1 - k); }); } X.shake(0.06); }); }
    },
    fx: { bullet(b) { if (!ok()) return; const m = glow({ c: 0xe8b070, e: 0xfff4d8, I: 1.4, rim: 0.5, core: 0.7, flow: 6, ns: 5, side: T.DoubleSide }), w = mesh(gc('cy:drumArc', () => new T.CylinderGeometry(1, 1, 0.5, 20, 1, true, -0.5, 1)), m); w.renderOrder = 27; const g = group(w);
        K2.onBullet(b, g, { upd: (t, o) => { const r = 0.4 + Math.min(1.2, t * 1.6); w.position.z = -r; w.scale.set(r, 0.8 + 0.4 * Math.min(1, t * 2), r); w.position.y = Math.sin(t * 40) * 0.02; fadeEn(m, 0.95); } }); }, trail: false,
      bulletEnd(b) { ring(b.x, b.z, 0.8, { c: 0xe8b070, e: 0xffffff, I: 1, w: 0.04, life: 0.3 }); burst(b.x, 0.9, b.z, { n: 6, c: 0xfff4d8, c1: 0xc08040, shape: 'ring', speed: 2, life: 0.3, size: 0.1 }); } }
  });

  /* 21 雷神索爾的腰帶:受傷時放出雷弧 —— 力量腰帶 Megingjörð:一圈厚皮帶(銀扣、刻盧恩的金屬片)套在主角腰上,
     受傷那一下腰帶整圈通電發亮,雷從腰帶上好幾個點同時往外劈向敵人;腰帶留著亂竄的小電。 */
  D('thorBelt', {
    z: '力量腰帶(厚皮帶、銀扣、盧恩金屬片)套在主角腰上 → 受傷時整圈通電 → 從腰帶多點同時往外劈雷,腰帶留亂竄小電',
    c: 0x6a4a2a, c1: 0x9ab8ff, arrive: 'form',
    model: () => { const L = [], g = group(), lm = std({ color: 0x5a3a20, roughness: 0.7, emissive: 0x101030, emissiveIntensity: 0.2 }, L); g.add(mesh(cyl('belt', 0.5, 0.5, 0.16, 32, true), lm)); g.children[0].material.side = T.DoubleSide;
      for (let i = 0; i < 8; i++) { const an = i / 8 * TAU, pl = mesh(box('beltPl', 0.12, 0.12, 0.02), M.silver({ glow: 0.2, vein: 0.6 }), [Math.sin(an) * 0.51, 0, Math.cos(an) * 0.51], [0, an, 0]); g.add(pl); }
      g.add(mesh(tor('buckle', 0.08, 0.025, 6, 4), M.silver({ glow: 0.3 }), [0, 0, 0.53], [0, 0, Math.PI / 4])); g.userData.mats = L; return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; },
    fire(c) {
      const s = c.sc, n = lowQ() ? 2 : 5;
      if (ok()) { const g = this.model(c); show(g, 0.8, (t) => { const pp = P(); g.position.set(pp.x, 0.95, pp.z); g.rotation.y = face(); g.scale.setScalar(s * 1.05); g.children.forEach(ch => { const u = ch.material && ch.material.uniforms; if (u && u.uGl) u.uGl.value = 0.2 + 1.6 * Math.max(0, Math.sin(t * 30)) * (1 - seg(t, 0.4, 0.8)); }); }, { out: 0.2 }); }
      const es = (G.enemies || []).filter(e => e.hp > 0); const pp = P();
      for (let i = 0; i < n; i++) later(0.06 + i * 0.03, () => { const an = i / n * TAU + face(), A = v3(pp.x + Math.sin(an) * 0.5 * s, 0.95, pp.z + Math.cos(an) * 0.5 * s); const e = es.length ? es[i % es.length] : null;
        const B = e ? v3(e.x, eh(e), e.z) : v3(pp.x + Math.sin(an) * 2.6, 0.1, pp.z + Math.cos(an) * 2.6); bolt(A, B, { c: 0x7a9aff, core: 0xffffff, w: 0.07, life: 0.28, branches: 1, I: 2.8 }); burst(B.x, B.y, B.z, { n: 6, c: 0xffffff, c1: 0x8ab0ff, shape: 'spark', speed: 3, life: 0.25, stretch: 1.5 }); });
      light(pp.x, pp.z, 0x8ab0ff, 2.2, 0.25);
    },
    fx: { zap: false }
  });

  /* 22 芙蕾雅的羽衣:生命低於 40% 時得護盾並散射羽刃 —— 鷹羽披風:主角肩後一圈褐金色鷹羽像鷹張翅那樣展開,
     接著一片片鷹羽旋轉著往外螺旋射出;護盾是羽毛疊成的半透明繭。 */
  const featherM = (c, L) => std({ map: X.featherTex ? X.featherTex() : null, color: c, side: T.DoubleSide, alphaTest: 0.08, emissive: 0x2a1a08, emissiveIntensity: 0.35, roughness: 0.6 }, L);
  RS.kit.featherM = featherM;
  D('freyaRobe', {
    z: '鷹羽披風在肩後像鷹張翅展開(褐金鷹羽)→ 鷹羽旋轉著往外螺旋射出 → 羽毛疊成的半透明繭護住主角',
    c: 0xb08048, c1: 0xfff0c8, arrive: 'form',
    model: () => { const L = [], g = group(); for (let i = 0; i < 13; i++) { const k = i / 12 - 0.5, f = mesh(plane('fyFea', 0.18, 0.7), featherM(i % 3 ? 0xc89458 : 0xf0e0c0, L)); f.geometry = gc('pl:fyFea2', () => { const p = new T.PlaneGeometry(0.18, 0.7); p.translate(0, 0.35, 0); return p; }); f.rotation.z = k * 2.6; f.position.set(0, 0, -0.02 * Math.abs(k)); g.add(f); } g.userData.mats = L; return g; },
    idle: (g, t) => { faceCam(g); g.children.forEach((f, i) => { f.rotation.z = (i / 12 - 0.5) * (1.6 + 1 * Math.sin(t * 2)); }); },
    fire(c) {
      const s = c.sc, a = face();
      if (ok()) { const g = this.model(c); show(g, 1.1, (t) => { followHero(g, 1.3, -0.3); g.rotation.set(0, a, 0); g.scale.setScalar(s * 1.5); const op = ease.back(seg(t, 0, 0.4)); g.children.forEach((f, i) => { f.rotation.z = (i / 12 - 0.5) * (0.6 + 2.4 * op); }); }, { out: 0.3 }); }
      later(0.55, () => { if (!ok()) return; const m = glow({ c: 0xd8a868, e: 0xfff4d8, I: 0.75, rim: 1.4, core: 0.1, flow: 1.5, ns: 7, band: 0.4 }), sh = mesh(sph('fyCoc', 1, 24, 16), m); X.put(sh, 1.2, (k, t) => { const pp = P(); sh.position.set(pp.x, 0.95, pp.z); sh.scale.set(0.95 * s, 1.15 * s, 0.95 * s); sh.rotation.y = t; fadeEn(m, ease.out(seg(t, 0, 0.3)) * (1 - seg(k, 0.7, 1))); }); });
    },
    fx: { bullet(b) { if (!ok()) return; const L = [], f = mesh(plane('fyFea', 0.18, 0.7), featherM(0xd8a868, L)); const g = group(f); g.userData.mats = L; K2.onBullet(b, g, { upd: (t) => { f.rotation.set(-Math.PI / 2, 0, t * 14); if (R() < 0.3) pt({ x: b.x, y: 0.9, z: b.z, vy: 0.2, life: 0.4, c: 0xfff0c8, c1: 0xb08040, shape: 'feather', size: 0.08, I: 1.2 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 8, c: 0xfff0c8, c1: 0xb08040, shape: 'feather', speed: 1.8, life: 0.6, size: 0.1, grav: 2 }); } }
  });

  /* 23 獨眼巨人的鍛錘:命中精英或 Boss 時追加落錘 —— 目標上方天空先睜開一隻巨大的單眼(橘紅虹膜),
     一把燒紅錘頭的鍛造大錘從眼睛下方掉下來砸中,鐵砧般的火花往四面噴、地上熔紅的裂紋。 */
  D('cyclops', {
    z: '目標上空睜開一隻巨大單眼(橘紅虹膜)→ 燒紅錘頭的鍛造大錘落下砸中 → 鐵砧火花四濺、地上熔紅裂紋',
    c: 0xff6a20, c1: 0x4a3a30, arrive: 'drop',
    hammer: () => { const g = group(), hm = solid({ c: 0x2e2a30, e: 0xff5010, h: 0xd0c0b8, metal: 0.45, rimK: 0.45, I: 0.95, vein: 0.7, vp: 9, ns: 4, glow: 0 }); g.add(mesh(box('cyHead', 0.7, 0.4, 0.4), hm, [0, 0, 0])); g.add(mesh(box('cyFace', 0.05, 0.42, 0.42), solid({ c: 0xc84010, e: 0xff9a40, metal: 0.4, rimK: 0.6, I: 1.1, glow: 0.45 }), [0.37, 0, 0]));
      g.add(mesh(box('cyFace', 0.05, 0.42, 0.42), solid({ c: 0xc84010, e: 0xff9a40, metal: 0.4, rimK: 0.6, I: 1.1, glow: 0.45 }), [-0.37, 0, 0])); [-0.2, 0.2].forEach(x => g.add(mesh(box('cyBand', 0.05, 0.42, 0.42), M.silver({ c: 0x5a5658, glow: 0, rimK: 0.6 }), [x, 0, 0]))); g.add(mesh(cyl('cyHandle', 0.05, 0.06, 1.3, 10), M.wood({ c: 0x5a3a20 }), [0, 0.85, 0])); return g; },
    model() { return this.hammer(); },
    idle: (g, t) => { g.rotation.set(0, t * 1.1, 0.3); },
    fire(c) {
      const s = c.sc, T0 = tp(c, 10), x = T0.x, z = T0.z;
      if (ok()) { const L = [], ey = eyeball(0.5, L); ey.userData.mats = L; ey.children[0].material.map = irisTex(); ey.children[0].material.color = new T.Color(0xffd0b0); ey.children[0].material.emissive = new T.Color(0xff4000);
        show(ey, 0.9, (t) => { ey.position.set(x, 4.2, z); ey.lookAt(x, 0, z); ey.scale.set(s, s * (0.15 + 0.85 * ease.out(seg(t, 0, 0.2))) * (1 - 0.85 * seg(t, 0.7, 0.9)), s); }, { out: 0.2 }); }
      later(0.2, () => { if (!ok()) return; const h = this.hammer(); show(h, 0.7, (t) => { const k = ease.inQ(seg(t, 0, 0.25)); h.position.set(x, lerp(3.8, 0.3, k), z); h.rotation.set(0, face(), Math.PI / 2 * (1 - k) * 0.4); h.scale.setScalar(s * 1.1); }, { in: 0, out: 0.25 });
        later(0.25, () => { X.shake(0.22); ring(x, z, 1.6 * s, { c: 0xff7020, e: 0xffe0a0, I: 1.6, w: 0.08, life: 0.5 }); decal(x, z, 1.3 * s, 2, { c: 0xff5010, e: 0xffd080, d: 0x200800, life: 1.8, I: 1, hold: 0.6 }); light(x, z, 0xff8030, 2.6, 0.3);
          for (let i = 0; i < (lowQ() ? 10 : 26); i++) { const an = R() * TAU, sp = rnd(3, 7); pt({ x, y: 0.4, z, vx: Math.sin(an) * sp, vy: rnd(2, 6), vz: Math.cos(an) * sp, life: rnd(0.5, 0.9), c: 0xfff0b0, c1: 0xff5000, shape: 'spark', size: 0.05, grav: 12, stretch: 2, I: 2.4 }); } }); });
    },
    fx: { shock: false }
  });

  /* 24 命運之神的時間沙漏:每 5 秒得護盾 —— 木框玻璃沙漏(兩根雕花柱、金沙)在頭上翻轉一圈,
     沙子往下流,流出來的金沙繞著主角轉成一圈「沙粒護盾」(很多細沙點沿圓環流動),最後沉降到腳邊。 */
  D('hourglass', {
    z: '木框雕柱玻璃沙漏頭上翻轉 → 金沙往下流 → 流出的金沙繞主角轉成一圈細沙護盾,最後沉到腳邊',
    c: 0xe8c070, c1: 0x8a5a2a, arrive: 'drop',
    model: () => { const g = group(), wm = M.wood({ c: 0x7a4a24, glow: 0.05 }); const gl = lathe('hgGlass', [[0.02, -0.34], [0.2, -0.3], [0.22, -0.18], [0.12, -0.05], [0.025, 0], [0.12, 0.05], [0.22, 0.18], [0.2, 0.3], [0.02, 0.34]]);
      g.add(mesh(gl, M.glass({ c: 0xb8d0e0, a: 0.4 }))); g.add(mesh(cyl('hgCap', 0.28, 0.28, 0.06, 20), wm, [0, 0.38, 0])); g.add(mesh(cyl('hgCap', 0.28, 0.28, 0.06, 20), wm, [0, -0.38, 0]));
      for (let i = 0; i < 3; i++) { const an = i / 3 * TAU; g.add(mesh(cyl('hgPost', 0.025, 0.025, 0.72, 8), wm, [Math.sin(an) * 0.24, 0, Math.cos(an) * 0.24])); }
      const sand = mesh(cone('hgSand', 0.15, 0.14, 16), solid({ c: 0xe0b050, e: 0xfff0a0, metal: 0.2, I: 1.3, glow: 0.5 }), [0, -0.27, 0]); g.add(sand); g.userData.sand = sand; return g; },
    idle: (g, t) => { g.rotation.set(0, t * 0.7, Math.PI * ease.inOut(seg(t, 0.2, 0.9))); },
    fire(c) {
      const s = c.sc;
      if (ok()) { const g = this.model(c); show(g, 1.0, (t) => { followHero(g, 2.7, 0); g.rotation.set(0, t * 0.8, Math.PI * ease.inOut(seg(t, 0, 0.45))); g.scale.setScalar(s); }, { out: 0.3 }); }
      later(0.4, () => { const pp = P(); const n = lowQ() ? 30 : 80; for (let i = 0; i < n; i++) { const an = i / n * TAU, rr = 0.95 * s; pt({ x: pp.x + Math.sin(an) * rr, y: 0.5 + 0.9 * R(), z: pp.z + Math.cos(an) * rr, cx: pp.x, cz: pp.z, swirl: 3.5, vy: -0.25, life: 1.6, c: 0xfff0b0, c1: 0xc89030, shape: 'dot', size: 0.035, size1: 0.02, I: 1.6, delay: i / n * 0.35 }); }
        for (let i = 0; i < 10; i++) { const h = heroAt(2.5, 0); pt({ x: h.x, y: h.y, z: h.z, vy: -2.2, life: 0.5, c: 0xfff0b0, c1: 0xd09030, shape: 'dot', size: 0.03, I: 1.6, delay: i * 0.03 }); } });
    },
    fx: { shock: false }
  });

  /* 水面三種不同的樣子(不共用一張水紋地印):泉水漣漪、海水漩渦、水下光網 */
  const rippleRings = (x, z, r, n, c, life) => { for (let i = 0; i < n; i++) later(i * 0.14, () => { if (!ok()) return; const m = glow({ c, e: 0xffffff, I: 1.2 - i * 0.15, rim: 0.4, core: 0.9, flow: 3, ns: 3 }), w = mesh(tor('ripple', 1, 0.018, 4, 48), m, null, [Math.PI / 2, 0, 0]); X.put(w, life || 0.9, (k) => { w.position.set(x, 0.06, z); const rr = 0.15 + k * r; w.scale.set(rr, rr, 1 + k); fadeEn(m, 1 - k); }); }); };
  const vortexT = () => tex('vortex', 128, 128, (g, W, H) => { g.clearRect(0, 0, W, H); const c = W / 2; for (let a = 0; a < 3; a++) { g.strokeStyle = 'rgba(160,255,230,' + (0.9 - a * 0.2) + ')'; g.lineWidth = 6 - a * 1.5; g.beginPath(); for (let t = 0; t < 1; t += 0.01) { const an = t * TAU * 1.6 + a * TAU / 3, rr = t * c * 0.95; t ? g.lineTo(c + Math.cos(an) * rr, c + Math.sin(an) * rr) : g.moveTo(c, c); } g.stroke(); } });
  const vortex = (x, z, r, life) => { if (!ok()) return; const m = add(new T.MeshBasicMaterial({ map: vortexT(), color: 0x6af0d0, transparent: true, opacity: 0 })), v = mesh(X.plane(), m); v.renderOrder = 7; X.put(v, life, (k, t) => { v.position.set(x, 0.07, z); v.rotation.y = -t * 2.4; const sc = r * 2 * ease.out(seg(t, 0, 0.3)); v.scale.set(sc, 1, sc); m.opacity = 0.8 * seg(t, 0, 0.15) * (1 - seg(k, 0.7, 1)); }); };
  const causticT = () => tex('caustic', 128, 128, (g, W, H) => { g.clearRect(0, 0, W, H); g.strokeStyle = 'rgba(200,250,255,0.85)'; g.lineWidth = 2; for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * H, r = rnd(8, 20); g.beginPath(); for (let k = 0; k <= 6; k++) { const an = k / 6 * TAU + R() * 0.4; k ? g.lineTo(x + Math.cos(an) * r, y + Math.sin(an) * r) : g.moveTo(x + Math.cos(an) * r, y + Math.sin(an) * r); } g.stroke(); } const rg = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 2); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(0.8, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = rg; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; });
  const caustics = (x, z, r, life) => { if (!ok()) return; const tx = causticT().clone(); tx.needsUpdate = true; const m = add(new T.MeshBasicMaterial({ map: tx, color: 0x8ae8ff, transparent: true, opacity: 0 })), v = mesh(X.plane(), m); v.renderOrder = 7; X.put(v, life, (k, t) => { const pp = P(); v.position.set(pp.x, 0.07, pp.z); tx.offset.set(Math.sin(t * 0.7) * 0.1, t * 0.08); v.scale.set(r * 2, 1, r * 2); m.opacity = 0.75 * seg(t, 0, 0.2) * (1 - seg(k, 0.75, 1)); }); };
  RS.kit.rippleRings = rippleRings; RS.kit.vortex = vortex; RS.kit.caustics = caustics;

  /* 25 命運泉水的容器:每 N 次組合技回能量 —— 一只刻盧恩的石陶甕,傾斜、倒出一道泛藍光的泉水(水流帶 + 水珠),
     注進主角腳下,地上一圈水紋往外漾,能量化成藍白色的泡泡往上冒。 */
  D('urdWell', {
    z: '刻盧恩的石陶甕傾斜 → 倒出泛藍光的泉水(水流帶 + 水珠)注到腳下 → 水紋往外漾、藍白泡泡往上冒',
    c: 0x6ab0e8, c1: 0xd8f4ff, arrive: 'rise',
    model: () => { const g = group(), sm = M.stone({ c: 0x6a6258, e: 0x5ab0e0, h: 0xd0c8c0, vein: 0.45, rimK: 0.5, I: 0.95 }); g.add(mesh(lathe('urn', [[0, -0.32], [0.18, -0.3], [0.28, -0.12], [0.27, 0.08], [0.14, 0.22], [0.1, 0.3], [0.15, 0.36], [0.13, 0.38]]), sm));
      g.add(mesh(cyl('urnWater', 0.12, 0.12, 0.01, 16), glow({ c: 0x4a9ad8, e: 0xd8f4ff, I: 1.4, core: 1 }), [0, 0.36, 0])); g.add(mesh(tor('urnHandle', 0.08, 0.02, 6, 14, Math.PI), sm.clone(), [0.24, 0.12, 0], [0, 0, -Math.PI / 2])); return g; },
    idle: (g, t) => { g.rotation.set(0, t * 0.9, 0.2 * Math.sin(t * 2)); },
    fire(c) {
      const s = c.sc, side = 0.6;
      if (ok()) { const g = this.model(c); show(g, 1.2, (t) => { followHero(g, 1.9, 0.2, side); g.rotation.set(0, face(), -1.1 * ease.inOut(seg(t, 0, 0.35))); g.scale.setScalar(s); }, { out: 0.3 }); }
      later(0.3, () => { if (!ok()) return; const m = X.ribbonMat({ c: 0x4aa0e8, core: 0xe8faff, I: 1.6, flow: -5, ns: 8, soft: 0.6, cw: 6, fill: 0.8 }), st = X.strip(14, m); st.renderOrder = 28;
        X.put(st, 0.8, (k) => { const A = heroAt(2.0, 0.2, side - 0.25), B = heroAt(0.1, 0.2, 0.1), pr = []; for (let j = 0; j < 14; j++) { const u = j / 13, P0 = A.clone().lerp(B, u); P0.y = lerp(A.y, B.y, u * u); const w = 0.05 + 0.04 * u; pr.push([P0.x - w, P0.y, P0.z, P0.x + w, P0.y, P0.z]); } st.set(pr); if (m.uniforms.uA) m.uniforms.uA.value = 1 - seg(k, 0.75, 1); }); });
      later(0.5, () => { const pp = P(); rippleRings(pp.x, pp.z, 1.7 * s, lowQ() ? 2 : 4, 0x6ab8ff, 1);
        for (let i = 0; i < 12; i++) { const an = R() * TAU, rr = R() * 0.8; pt({ x: pp.x + Math.sin(an) * rr, y: 0.1, z: pp.z + Math.cos(an) * rr, vy: rnd(0.8, 1.8), life: 1, c: 0xe8faff, c1: 0x6ab8ff, shape: 'bubble', size: 0.08, I: 1.2, delay: R() * 0.4, turb: 0.6 }); } });
    }
  });

  /* 26 塵世巨蟒的鱗片:生成鱗片排成一條蛇繞身 —— 一片片海藍綠、帶虹光的大鱗片(葉形、有中脊)從主角腳下的海水漣漪裡浮起,
     一片接一片扣成一條蛇形繞身;撲出去的鱗片後面拖一道海水光痕。 */
  const scaleS = () => shape([[0, 0.24], [0.13, 0.12], [0.15, -0.05], [0.08, -0.2], [0, -0.24], [-0.08, -0.2], [-0.15, -0.05], [-0.13, 0.12]]);
  D('serpent', {
    z: '海藍綠帶虹光的葉形大鱗片(有中脊)從腳下海水漣漪裡浮起 → 一片扣一片成蛇形繞身 → 撲出的鱗片拖海水光痕',
    c: 0x2aa0a0, c1: 0xc0fff0, arrive: 'rise',
    scale: () => { const g = group(mesh(ext('srScale', scaleS, 0.03, 0.012), solid({ c: 0x1a7a80, e: 0x9affe8, h: 0xffffff, metal: 0.7, rimK: 2.4, I: 1.3, glow: 0.15, vein: 0.6, vp: 4, ns: 6 })), mesh(box('srRidge', 0.015, 0.42, 0.02), M.silver({ c: 0x8ad8d0, glow: 0.3 }), [0, 0, 0.025])); return g; },
    model() { return this.scale(); },
    idle: (g, t) => { faceCam(g); g.rotation.z = Math.sin(t * 2) * 0.3; },
    fire(c) {
      const s = c.sc, n = lowQ() ? 4 : 8, pp = P();
      vortex(pp.x, pp.z, 1.3 * s, 1.5);
      for (let i = 0; i < 10; i++) pt({ x: pp.x + rnd(-1, 1), y: 0.1, z: pp.z + rnd(-1, 1), vy: rnd(0.6, 1.4), life: 0.7, c: 0xc0fff0, c1: 0x1a8a90, shape: 'bubble', size: 0.07, I: 1.1, delay: R() * 0.3 });
    },
    /* 每一片鱗(引擎的環繞物)掛上鱗片造型;繞身時鱗片沿著前進方向立起來、一片扣一片 */
    orbit(it) { if (!ok()) return; const sc0 = SIG.serpent.scale(); sc0.scale.setScalar(1.05); const prev = new T.Vector3(); K2.onOrbit(it, sc0, { y: 0.95, upd: (t, o) => { const d = o.position.clone().sub(prev); if (d.lengthSq() > 1e-6) { o.rotation.set(0, Math.atan2(d.x, d.z), 0); o.rotateX(Math.PI / 2); } prev.copy(o.position); if (R() < 0.15) pt({ x: o.position.x, y: o.position.y, z: o.position.z, vy: -0.2, life: 0.4, c: 0xc0fff0, c1: 0x1a8a90, shape: 'bubble', size: 0.05, I: 1 }); } }); }
  });

  /* 27 死之國的黑紗:擊殺時生成靈魂追蹤彈 —— 一片半透明的黑紗從空中飄落,蓋在倒下的敵人身上,
     再掀起來時底下露出一團青白魂火,魂火飛向下一個敵人(後面拖著黑紗的長尾)。 */
  const veilM = (L) => { const m = new T.MeshBasicMaterial({ color: 0x0a0812, transparent: true, opacity: 0.75, side: T.DoubleSide, depthWrite: false }); L.push(m); return m; };
  D('helVeil', {
    z: '半透明黑紗從空中飄落蓋住倒下的敵人 → 掀起時露出青白魂火 → 魂火飛向下一個敵人、後面拖黑紗長尾',
    c: 0x1a1424, c1: 0xb0e8ff, arrive: 'form',
    veil: () => { const L = [], g = group(); const geo = gc('pl:veil', () => new T.PlaneGeometry(1.4, 1.4, 10, 10)); const m = veilM(L); const v = mesh(geo, m); v.rotation.x = -Math.PI / 2; g.add(v); g.userData.v = v; g.userData.mats = L; return g; },
    model() { return this.veil(); },
    idle: (g, t) => { faceCam(g); },
    fire(c) {
      const s = c.sc, e0 = c.e || (c.a0 && c.a0.x != null ? c.a0 : null), x = e0 ? e0.x : P().x, z = e0 ? e0.z : P().z;
      if (ok()) { const g = this.veil(), pos = g.userData.v.geometry.attributes.position, base = Float32Array.from(pos.array); g.userData.v.geometry = g.userData.v.geometry.clone(); const pa = g.userData.v.geometry.attributes.position;
        X.put(g, 1.3, (k, t) => { const drop = ease.out(seg(t, 0, 0.45)), lift = ease.inQ(seg(t, 0.7, 1.3)); g.position.set(x, lerp(2.6, 0.35, drop) + lift * 2.5, z); g.scale.setScalar(s); for (let i = 0; i < pa.count; i++) { const bx = base[i * 3], by = base[i * 3 + 1]; pa.setZ(i, Math.sin(bx * 3 + t * 5) * 0.12 + Math.cos(by * 4 + t * 4) * 0.1 - (bx * bx + by * by) * 0.25 * drop); } pa.needsUpdate = true; g.userData.mats[0].opacity = 0.8 * (1 - seg(t, 0.9, 1.3)); }); }
      later(0.8, () => { burst(x, 0.6, z, { n: 10, c: 0xd8f4ff, c1: 0x2a2440, shape: 'smoke', speed: 1, life: 0.7, size: 0.15, I: 1.1, grav: -1 }); });
    },
    fx: { bullet(b) { if (!ok()) return; const w = group(halo(0xb0e8ff, 0.9, 0.9), halo(0xffffff, 0.35, 1)); K2.onBullet(b, w, { upd: (t) => { if (R() < 0.5) pt({ x: b.x, y: 0.95, z: b.z, vy: 0.3, life: 0.5, c: 0xd8f4ff, c1: 0x4a6aa0, shape: 'smoke', size: 0.1, I: 1.2 }); } }); K2.bTrail(b, { w: 0.16, c: 0x1a1428, core: 0x6a7aa0, I: 0.9, dur: 0.4 }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 10, c: 0xd8f4ff, c1: 0x2a2440, shape: 'smoke', speed: 1.6, life: 0.6, size: 0.15, I: 1.2 }); } }
  });

  /* 28 旅者羅盤:進房間標出最近的精英;第一次打中多 20 點 —— 掀蓋黃銅懷錶式羅盤(蓋內有手繪地圖)在手上打開,
     從腳下沿地面畫出一條「虛線航路」到精英腳下,精英頭上插一根紅頭地圖釘;打中那一下,地圖釘炸成紙屑。 */
  const mapTex = () => tex('map', 128, 128, (g, W, H) => { g.fillStyle = '#e8d8b0'; g.fillRect(0, 0, W, H); g.strokeStyle = '#8a6a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, 90); g.bezierCurveTo(40, 40, 70, 110, 118, 30); g.stroke(); g.setLineDash([4, 4]); g.strokeStyle = '#b03020'; g.beginPath(); g.moveTo(20, 100); g.lineTo(60, 60); g.lineTo(100, 40); g.stroke(); g.fillStyle = '#b03020'; g.font = 'bold 22px serif'; g.fillText('✕', 92, 46); });
  D('compass', {
    z: '掀蓋黃銅懷錶式羅盤(蓋內手繪地圖)在手上打開 → 從腳下畫一條虛線航路到精英腳下 → 精英頭上插紅頭地圖釘;打中時釘子炸成紙屑',
    c: 0xd0a050, c1: 0xb03020, arrive: 'form',
    model: () => { const L = [], g = group(), bm = M.gold({ c: 0xc09040, glow: 0.1 }); g.add(mesh(cyl('pkBody', 0.28, 0.28, 0.08, 28), bm)); g.add(mesh(cyl('pkFace', 0.25, 0.25, 0.01, 28), std({ map: roseTex(), color: 0xf0e0c0 }, L), [0, 0.045, 0]));
      const lid = group(mesh(cyl('pkBody', 0.28, 0.28, 0.04, 28), bm.clone(), [0, 0, 0.28]), mesh(cyl('pkMap', 0.24, 0.24, 0.005, 28), std({ map: mapTex(), color: 0xffffff }, L), [0, -0.025, 0.28])); lid.position.set(0, 0.04, -0.28); g.add(lid); g.userData.lid = lid; g.userData.mats = L; return g; },
    idle: (g, t) => { g.rotation.x = 0.8; g.userData.lid.rotation.x = -1.8 * ease.out(seg(t, 0.2, 0.6)); },
    pin: () => { const L = [], g = group(mesh(cyl('pin', 0.012, 0.004, 0.5, 6), M.silver(), [0, -0.25, 0]), mesh(sph('pinHead', 0.08, 12, 10), std({ color: 0xd02a20, roughness: 0.3, emissive: 0x600000, emissiveIntensity: 0.5 }, L))); g.userData.mats = L; return g; },
    fire(c) {
      const s = c.sc, hit = c.hook === 'onHit';
      if (hit) { const e = tgt(c, 10); if (!e) return; burst(e.x, eh(e) + 1, e.z, { n: 16, c: 0xf0e0c0, c1: 0xb08a50, shape: 'feather', speed: 2.4, life: 0.7, size: 0.1, grav: 3, I: 1 }); burst(e.x, eh(e) + 1, e.z, { n: 6, c: 0xff5040, c1: 0x800000, shape: 'spark', speed: 3, life: 0.3, I: 2 }); return; }
      const pp = P(), es = (G.enemies || []).filter(e => e.hp > 0), el = es.find(e => e.elite || e.boss) || nearest(pp.x, pp.z, 30);
      if (ok()) { const g = this.model(c); show(g, 1.3, (t) => { followHero(g, 1.2, 0.5, 0.4); g.rotation.set(0.9, face(), 0, 'YXZ'); g.userData.lid.rotation.x = -1.8 * ease.out(seg(t, 0, 0.3)); g.scale.setScalar(s); }, { out: 0.3 }); }
      if (!el) return; const L = Math.hypot(el.x - pp.x, el.z - pp.z), n = Math.min(18, Math.max(4, Math.round(L / 0.5)));
      for (let i = 0; i < n; i++) later(0.3 + i * 0.035, () => { const k = (i + 0.5) / n; const x = lerp(pp.x, el.x, k), z = lerp(pp.z, el.z, k); if (ok()) { const d = mesh(box('dash', 0.08, 0.01, 0.22), new T.MeshBasicMaterial({ color: 0xd04030, transparent: true, opacity: 0.9, depthWrite: false })); X.put(d, 1.6, (kk) => { d.position.set(x, 0.06, z); d.rotation.y = Math.atan2(el.x - pp.x, el.z - pp.z); d.material.opacity = 0.9 * (1 - seg(kk, 0.7, 1)); }); } });
      later(0.3 + n * 0.035, () => { if (!ok() || !alive(el)) return; const pn = this.pin(); show(pn, 2.5, (t) => { pn.position.set(el.x, eh(el) + 1.2 + 0.6 * (1 - ease.out(seg(t, 0, 0.2))), el.z); pn.rotation.y = t * 1.5; pn.scale.setScalar(1.6); }, { out: 0.3 }); sig('✕', el.x, 0.1, el.z, { c: 0xd04030, e: 0xffd0c0, s: 0.6, life: 1, rise: 0 }); });
    },
    fx: { puff: false }
  });

  /* 29 破碎王冠:被 Boss 打到得王冠印記,3 層時下一招 +60% —— 一頂缺了碎片的紫金王冠;每得一層,一片碎片從遠處飛回來嵌上,
     集滿三片王冠完整、在頭上一亮(紫色王權光);下一招放出時王冠碎片往前爆開。 */
  D('brokenCrown', {
    z: '缺碎片的紫金王冠在頭上 → 每得一層一片碎片飛回嵌上 → 集滿完整一亮(紫色王權光)→ 下一招時碎片往前爆開',
    c: 0xd0a030, c1: 0x9a40d0, arrive: 'drop',
    model: () => { const g = group(), gm = M.gold({ glow: 0.2 }); g.add(mesh(cyl('crownBand', 0.3, 0.3, 0.14, 28, true), gm)); g.children[0].material.side = T.DoubleSide;
      for (let i = 0; i < 6; i++) { const an = i / 6 * TAU; const sp = mesh(cone('crownSpk', 0.06, 0.2, 4), gm.clone(), [Math.sin(an) * 0.3, 0.16, Math.cos(an) * 0.3]); sp.userData.i = i; g.add(sp); g.add(mesh(oct('crownGem', 0.035), solid({ c: 0x7a20b0, e: 0xe0a0ff, metal: 0.2, rimK: 2.4, I: 1.5, glow: 0.6 }), [Math.sin(an) * 0.31, 0.02, Math.cos(an) * 0.31])); } return g; },
    idle: (g, t) => { g.rotation.y = t * 0.9; },
    fire(c) {
      const s = c.sc, use = c.hook === 'preCast';
      const g = ok() ? this.model(c) : null;
      if (g) { const miss = use ? 0 : 2; g.children.forEach(ch => { if (ch.userData.i != null && ch.userData.i < miss) ch.visible = false; });
        show(g, use ? 0.6 : 1.1, (t) => { followHero(g, 2.4, 0); g.rotation.y = t * 1.2; g.scale.setScalar(s * (use ? 1 + 0.4 * seg(t, 0.2, 0.5) : 1)); }, { out: 0.25 }); }
      if (use) { later(0.4, () => { const h = heroAt(2.4, 0); for (let i = 0; i < 8; i++) { const an = face() + rnd(-0.5, 0.5); pt({ x: h.x, y: h.y, z: h.z, vx: Math.sin(an) * rnd(3, 6), vy: rnd(-0.5, 1), vz: Math.cos(an) * rnd(3, 6), life: 0.5, c: 0xffe080, c1: 0x9a40d0, shape: 'shard', size: 0.1, I: 2 }); } light(h.x, h.z, 0xc080ff, 2, 0.3); }); return; }
      later(0.2, () => { if (!ok()) return; const pc = mesh(cone('crownSpk', 0.06, 0.2, 4), M.gold({ glow: 0.5 })); const an = face() + Math.PI + rnd(-1, 1), A = heroAt(1.5, -3, rnd(-2, 2));
        fly(pc, A, () => heroAt(2.55, 0), 0.5, 1, (q, t, o) => { o.rotation.x = t * 10; }, (B) => { pc.visible = false; burst(B.x, B.y, B.z, { n: 10, c: 0xffe080, c1: 0x9a40d0, shape: 'star', speed: 1.5, life: 0.5, size: 0.09, I: 2 }); }, { face: false }); });
    },
    fx: { puff: false }
  });

  /* 30 深海肺囊:站在水 / 冰地形裡加速、每秒加盾 —— 一對半透明的氣囊(像兩片肺,看得到裡面的氣泡)在胸前一鼓一縮,
     每吐一口氣就冒出一串往上的大氣泡,腳下水面泛起一圈海藍的光紋(水下光影)。 */
  D('deepLung', {
    z: '一對半透明肺囊(看得到裡面的氣泡)在胸前一鼓一縮 → 每吐一口冒一串往上的大氣泡 → 腳下泛海藍水下光紋',
    c: 0x4ab0d0, c1: 0xd8ffff, arrive: 'form',
    model: () => { const g = group(); [-1, 1].forEach(sd => { g.add(mesh(sph('lung', 0.2, 18, 14), glow({ c: 0x2a7aa0, e: 0x9ae8ff, I: 0.55, rim: 1.8, core: 0.12, flow: 1, ns: 4, band: 0.25 }), [sd * 0.14, 0, 0], [0, 0, sd * 0.2], [0.8, 1.2, 0.7])); }); g.add(mesh(cyl('trachea', 0.035, 0.035, 0.24, 8), glow({ c: 0x6ac8e0, e: 0xffffff, I: 0.9 }), [0, 0.28, 0])); return g; },
    idle: (g, t) => { faceCam(g); const b = 1 + 0.15 * Math.sin(t * 3); g.scale.set(b, b, b); },
    fire(c) {
      const s = c.sc * (c.quiet ? 0.7 : 1);
      if (ok()) { const g = this.model(c); show(g, 1, (t) => { followHero(g, 1.45, 0.45); faceCam(g); const b = 1 + 0.2 * Math.sin(t * 7); g.scale.setScalar(s * b); }, { out: 0.3 }); }
      later(0.3, () => { const h = heroAt(1.75, 0.45); for (let i = 0; i < (lowQ() ? 4 : 9); i++) pt({ x: h.x + rnd(-0.06, 0.06), y: h.y, z: h.z + rnd(-0.06, 0.06), vy: rnd(1, 1.8), life: 1, c: 0xf0ffff, c1: 0x6ac8e0, shape: 'bubble', size: rnd(0.08, 0.16), I: 1.2, delay: i * 0.05, turb: 0.5 });
        caustics(0, 0, 1.1 * s, 1.3); });
    }
  });

  /* 31 影縫披肩:閃避或位移後原地留下影子 —— 一條墨紫的披肩(布邊有一道道白色縫線),位移起點留下主角的黑影剪影,
     影子被幾根發光的大針「縫」在地上;敵人碰到時針線一抽、影子把牠刺一下。 */
  D('shadowCloak', {
    z: '墨紫披肩(布邊白縫線)→ 位移起點留下主角黑影剪影 → 被幾根發光大針縫在地上;碰到時針線一抽刺一下',
    c: 0x2a1a3a, c1: 0xe0d8ff, arrive: 'form',
    model: () => { const L = [], g = group(); const m = std({ color: 0x3a2458, roughness: 0.95, side: T.DoubleSide, emissive: 0x0a0414, emissiveIntensity: 0.4 }, L); const cl = mesh(gc('cy:shawlW2', () => { const c2 = new T.CylinderGeometry(0.2, 0.62, 0.8, 28, 5, true, Math.PI * 0.6, Math.PI * 1.8), a = c2.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), an = Math.atan2(x, z), k = (0.31 - y) / 0.62; a.setY(i, y - Math.sin(an * 5) * 0.06 * k); const rr = 1 + Math.cos(an * 7) * 0.06 * k; a.setX(i, x * rr); a.setZ(i, z * rr); } c2.computeVertexNormals(); return c2; }), m); g.add(cl);
      for (let i = 0; i < 12; i++) { const an = Math.PI * 0.65 + i / 11 * Math.PI * 1.7; g.add(mesh(box('stitch', 0.012, 0.1, 0.012), new T.MeshBasicMaterial({ color: 0xf0ecff }), [Math.sin(an) * 0.6, -0.36, Math.cos(an) * 0.6], [0.5, an, 0])); } g.add(mesh(tor('shawlCol', 0.2, 0.04, 6, 20), std({ color: 0x3a2050, roughness: 0.9 }, L), [0, 0.4, 0], [Math.PI / 2, 0, 0])); g.userData.mats = L; return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; },
    fire(c) {
      const s = c.sc, x = c.a0 && c.a0.x != null ? c.a0.x : P().x, z = c.a0 && c.a0.z != null ? c.a0.z : P().z, a = face();
      if (ok()) { const sm = glow({ c: 0x0a0414, e: 0x6a40a0, I: 0.6, rim: 1, core: 0.9, flow: 1.5, ns: 3 }), sil = X.creature ? X.beast('human', { mat: {} }) : null; const g = group();
        if (sil) { sil.traverse(o2 => { if (o2.isMesh) o2.material = sm; }); g.add(sil); } else g.add(mesh(cyl('shSil', 0.25, 0.35, 1.7, 12), sm, [0, 0.85, 0]));
        X.put(g, 2, (k, t) => { g.position.set(x, 0, z); g.rotation.y = a; g.scale.set(s * 1.7, s * 1.7 * (1 - 0.8 * seg(t, 1.6, 2)), s * 0.3); fadeEn(sm, 0.85 * (1 - seg(t, 1.5, 2))); }); }
      decal(x, z, 0.9 * s, 4, { c: 0x2a1040, e: 0xb090ff, d: 0x000000, life: 2, I: 0.8, hold: 0.8 });
      for (let i = 0; i < 4; i++) later(0.1 + i * 0.07, () => { if (!ok()) return; const an = a + i / 4 * TAU + 0.4, nx = x + Math.sin(an) * 0.45 * s, nz = z + Math.cos(an) * 0.45 * s; const nd = group(mesh(cyl('shNeedle', 0.02, 0.004, 0.8, 6), M.silver({ glow: 0.6, e: 0xd0c0ff }))); show(nd, 1.8, (t) => { nd.position.set(nx, 0.25 + 0.6 * (1 - ease.inQ(seg(t, 0, 0.12))), nz); nd.rotation.set(0.5 * Math.cos(an), 0, 0.5 * Math.sin(an)); }, { out: 0.3 });
        later(0.12, () => burst(nx, 0.08, nz, { n: 5, c: 0xe0d8ff, c1: 0x4a2a80, shape: 'spark', speed: 1.4, life: 0.3 })); });
    }
  });

  /* 32 赤銅骰子:每房間第一次施法隨機強化 45% —— 一顆赤銅骰子(圓角、凹點)被擲出,在地上彈跳翻滾幾下、停住,
     朝上那一面化成一個發光的徽記升起:劍(傷害)、圓圈(範圍)或沙漏(持續)。 */
  const diceTex = () => tex('dice', 128, 128, (g, W, H) => { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#e8a070'); gr.addColorStop(1, '#8a3a1a'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.fillStyle = '#3a1406'; [[0.3, 0.3], [0.7, 0.7], [0.5, 0.5], [0.7, 0.3], [0.3, 0.7]].forEach(([x, y]) => { g.beginPath(); g.arc(x * W, y * H, 9, 0, TAU); g.fill(); }); });
  D('copperDice', {
    z: '赤銅骰子(圓角、凹點)擲出 → 在地上彈跳翻滾停住 → 朝上那面化成發光徽記升起:劍、圓圈或沙漏',
    c: 0xd07040, c1: 0xffe0a0, arrive: 'drop',
    model: () => { const L = [], m = std({ map: diceTex(), color: 0xffffff, metalness: 0.7, roughness: 0.35, emissive: 0x3a1000, emissiveIntensity: 0.3 }, L), g = group(mesh(gc('rb:dice', () => { const b = new T.BoxGeometry(0.3, 0.3, 0.3, 3, 3, 3); const p = b.attributes.position, v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize().multiplyScalar(0.19); v.lerp(n, 0.25); p.setXYZ(i, v.x, v.y, v.z); } b.computeVertexNormals(); return b; }), m)); g.userData.mats = L; return g; },
    idle: (g, t) => { g.rotation.set(t * 3, t * 2, 0); },
    fire(c) {
      const s = c.sc, a = face(), pp = P(), x0 = pp.x, z0 = pp.z, B = at(x0, z0, a, 1.8), pick = ['⚔', '◎', '⌛'][Math.floor(R() * 3)];
      if (ok()) { const g = this.model(c); X.put(g, 1.6, (k, t) => { const q = Math.min(1, t / 0.8); const d = ease.out(q); g.position.set(lerp(x0, B.x, d), 0.17 + Math.abs(Math.sin(q * Math.PI * 3)) * 0.8 * (1 - q), lerp(z0, B.z, d)); g.rotation.set((1 - q) * 14, a, (1 - q) * 9, 'YXZ'); g.scale.setScalar(s * 1.2); fadeSpr(g, 1); g.userData.mats[0].opacity = 1 - seg(t, 1.3, 1.6); });
        later(0.8, () => { burst(B.x, 0.2, B.z, { n: 8, c: 0xffd0a0, c1: 0x8a3a1a, shape: 'shard', speed: 1.5, life: 0.4, size: 0.06 }); sig(pick, B.x, 0.8, B.z, { c: 0xffa060, e: 0xffffff, s: 0.9, life: 1.1, rise: 0.8, I: 1.8 }); ring(B.x, B.z, 0.8, { c: 0xff9050, e: 0xffffff, I: 1.2, w: 0.04, life: 0.4 }); }); }
    }
  });

  /* 33 白骨骰盅:擊殺精英掉骨骰;撿到後下次施法多射 6 枚骨刺 —— 骨頭做的骰盅(有裂紋)倒扣砸在地上、再掀起,
     底下是兩顆骨骰;撿到時骰盅在身邊搖一搖,扇形射出 6 枚骨刺(象牙色、尖端帶暗紅)。 */
  const boneSpike = (L) => { const g = group(mesh(taper('bSpike', [[0, 0, -0.3], [0, 0, 0], [0, 0, 0.3]], [0.05, 0.04, 0.005], 6), solid({ c: 0xe8dcc0, e: 0xffe8c8, metal: 0.05, rimK: 1.4, I: 1.1, vein: 0.4 })), mesh(sph('bKnob', 0.06, 8, 6), solid({ c: 0xd8c8a8, e: 0xfff0d0, metal: 0.05, I: 1.05 }), [0, 0, -0.3])); return g; };
  RS.kit.boneSpike = boneSpike;
  D('boneCup', {
    z: '有裂紋的骨製骰盅倒扣砸地再掀起、露出兩顆骨骰 → 撿到時骰盅在身邊搖一搖 → 扇形射出 6 枚尖端暗紅的骨刺',
    c: 0xe8dcc0, c1: 0x8a2020, arrive: 'drop',
    model: () => { const g = group(mesh(lathe('boneCup', [[0.18, -0.2], [0.2, -0.05], [0.17, 0.15], [0.12, 0.2], [0, 0.21]]), solid({ c: 0xc8b898, e: 0xe8d8b8, h: 0xfff0d8, metal: 0.05, rimK: 0.45, I: 0.9, vein: 0.6, vp: 7, ns: 6, side: T.DoubleSide }))); return g; },
    idle: (g, t) => { g.rotation.set(Math.PI, t, Math.sin(t * 12) * 0.2); },
    fire(c) {
      const s = c.sc, h = c.hook;
      if (h === 'onKill') { const e0 = c.e || tp(c); const x = e0.x, z = e0.z; if (ok()) { const g = this.model(c); show(g, 1.2, (t) => { g.position.set(x, lerp(1.5, 0.2, ease.inQ(seg(t, 0, 0.2))) + 0.6 * ease.out(seg(t, 0.55, 0.8)), z); g.rotation.set(Math.PI, 0, 0); g.scale.setScalar(s * 1.2); }, { out: 0.25 });
        later(0.2, () => { X.shake(0.08); burst(x, 0.1, z, { n: 10, c: 0xd8c8a8, c1: 0x4a3a2a, shape: 'smoke', speed: 1.6, life: 0.5, size: 0.2 }); }); later(0.6, () => { for (let i = 0; i < 2; i++) { if (!ok()) break; const d = mesh(box('bDie', 0.14, 0.14, 0.14), M.stone({ c: 0xe8dcc0, vein: 0.3 }), [x + (i - 0.5) * 0.2, 0.08, z], [0, i, 0]); show(group(d), 0.8, null, { out: 0.3 }); } }); } return; }
      if (ok()) { const g = this.model(c); show(g, 0.7, (t) => { followHero(g, 1.4, 0.3, 0.6); g.rotation.set(0.6 + Math.sin(t * 30) * 0.4, face(), 0, 'YXZ'); g.scale.setScalar(s); }, { out: 0.2 }); }
    },
    fx: { bullet(b) { if (!ok()) return; const sp = boneSpike(); sp.scale.setScalar(1.3); K2.onBullet(b, sp); K2.bTrail(b, { w: 0.04, c: 0x8a2020, core: 0xe8dcc0, I: 1, dur: 0.12 }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 6, c: 0xe8dcc0, c1: 0x8a2020, shape: 'shard', speed: 2.2, life: 0.35, size: 0.06, grav: 6 }); } }
  });

  /* 34 熔岩護符:火焰命中累積 5 次 → 目標腳下裂出熔岩 —— 黑曜石圓護符(中間熔岩芯、表面五道裂紋),每命中一次多亮一道裂紋;
     第五下目標腳下地面裂開、熔岩湧出(地上有一塊塊浮動的黑色岩殼)、岩塊往上噴。 */
  D('lavaCharm', {
    z: '黑曜石圓護符(熔岩芯、五道裂紋),每命中多亮一道 → 第五下目標腳下地面裂開、熔岩湧出、黑色岩殼浮動、岩塊往上噴',
    c: 0x1a1214, c1: 0xff5010, arrive: 'drop',
    model: () => { const g = group(mesh(cyl('lavaAm', 0.3, 0.3, 0.07, 6), solid({ c: 0x141018, e: 0xff5a10, h: 0xffc080, metal: 0.6, rimK: 1.6, I: 1.3, vein: 1.6, vp: 3.5, ns: 3.5, glow: 0.06 }), null, [Math.PI / 2, 0, 0])); g.add(mesh(sph('lavaCore', 0.1, 14, 10), glow({ c: 0xff5010, e: 0xffe0a0, I: 2, core: 1.2 }), [0, 0, 0.03])); g.add(mesh(tor('lavaRim', 0.3, 0.02, 4, 6), M.gold({ c: 0x6a4020 }), null, [0, 0, Math.PI / 6])); return g; },
    idle: (g, t) => { faceCam(g); g.children[1].scale.setScalar(1 + 0.2 * Math.sin(t * 5)); },
    fire(c) {
      const s = c.sc, T0 = tp(c, 9), big = c.hook === 'tick' || c.hook === 'onEnemy' || c.hook === 'direct' || c.get;
      if (ok()) { const g = this.model(c); show(g, big ? 0.9 : 0.55, (t) => { followHero(g, 2.4, 0, -0.6); faceCam(g); g.scale.setScalar(s * 0.9); g.children[0].material.uniforms.uVein.value = 1.6 * (big ? 1.5 : 0.6 + 0.2 * Math.random()); }, { out: 0.2 }); }
      if (!big) { burst(T0.x, T0.y, T0.z, { n: 5, c: 0xffa040, c1: 0x2a0a00, shape: 'ember', speed: 1.5, life: 0.4 }); return; }
      later(0.2, () => { const x = T0.x, z = T0.z; decal(x, z, 1.5 * s, 2, { c: 0xff4000, e: 0xffd080, d: 0x100400, life: 3, I: 1.1, hold: 0.8 }); X.shake(0.12); light(x, z, 0xff5010, 2.2, 0.6);
        for (let i = 0; i < (lowQ() ? 3 : 7); i++) { if (!ok()) break; const cr = mesh(ico('crust', 0.18, 0), solid({ c: 0x1a1210, e: 0xff4a00, metal: 0.3, I: 1.1, vein: 1.2, vp: 3, ns: 4 })); const ox = rnd(-1, 1) * s, oz = rnd(-1, 1) * s; show(group(cr), 3, (t) => { cr.position.set(x + ox, 0.02 + 0.03 * Math.sin(t * 2 + ox), z + oz); cr.scale.set(1.4, 0.3, 1.2); cr.rotation.y = t * 0.2; }, { out: 0.5 }); }
        if (ok()) K.frags(x, 0.3, z, { n: 6, k: 'rock', m: 'stone', mo: { c: 0x2a1a14, e: 0xff5010, vein: 1 }, speed: 2.5, up: 5, s: 0.2, life: 1.2 });
        for (let i = 0; i < 12; i++) pt({ x: x + rnd(-1, 1) * s, y: 0.05, z: z + rnd(-1, 1) * s, vy: rnd(0.5, 1.5), life: 0.8, c: 0xffd080, c1: 0xff3000, shape: 'bubble', size: 0.08, I: 2, delay: R() * 2 }); });
    },
    fx: { zoneLook: false }
  });

  /* 35 霜羽胸針:冰傷打中已減速的敵人 → 散射 5 枚冰羽 —— 銀胸針上別著一根冰晶羽毛;冰羽從目標身上
     像孔雀開屏一樣扇形彈開(半透明冰藍羽片、邊緣結霜),落地碎成雪粉。 */
  const iceFeather = () => { const g = group(mesh(gc('ex:iceF', () => { const s = new T.Shape(); s.moveTo(0, 0.3); s.quadraticCurveTo(0.09, 0.1, 0.03, -0.25); s.lineTo(-0.03, -0.25); s.quadraticCurveTo(-0.09, 0.1, 0, 0.3); const g2 = new T.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false }); g2.center(); return g2; }), M.ice({ a: 0.8, glow: 0.3 })), mesh(box('iceFS', 0.008, 0.55, 0.012), M.silver({ glow: 0.5 }))); return g; };
  RS.kit.iceFeather = iceFeather;
  D('frostPin', {
    z: '銀胸針別著一根冰晶羽毛 → 冰羽從目標身上像孔雀開屏扇形彈開(半透明冰藍羽片、結霜邊)→ 落地碎成雪粉',
    c: 0x9ad8ff, c1: 0xffffff, arrive: 'form',
    model: () => { const g = group(mesh(tor('pinRing', 0.12, 0.02, 6, 20), M.silver({ glow: 0.3 })), iceFeather()); g.children[1].position.set(0.1, 0.12, 0.02); g.children[1].rotation.z = -0.6; return g; },
    idle: (g, t) => { faceCam(g); },
    fire(c) {
      const s = c.sc, e = tgt(c, 8); if (!e) return; const x = e.x, z = e.z, y = eh(e);
      for (let i = 0; i < (lowQ() ? 3 : 5); i++) later(i * 0.03, () => { if (!ok()) return; const f = iceFeather(); f.scale.setScalar(s * 1.4); const an = (i - 2) * 0.45 + R() * 0.1; const A = v3(x, y, z), B = v3(x + Math.sin(an + face()) * 2.2, 0.1, z + Math.cos(an + face()) * 2.2);
        show(f, 0.8, (t) => { const k = Math.min(1, t / 0.55); f.position.copy(A.clone().lerp(B, ease.out(k))); f.position.y = y + Math.sin(k * Math.PI) * 0.6 - k * (y - 0.1); f.rotation.set(0, an + face(), -0.6 * k); f.scale.setScalar(s * 1.4 * (1 - 0.3 * seg(t, 0, 0.15) + 0.3)); if (k >= 1 && !f.userData.d) { f.userData.d = 1; burst(f.position.x, 0.1, f.position.z, { n: 7, c: 0xffffff, c1: 0x9ad8ff, shape: 'dot', speed: 1, life: 0.6, size: 0.05, grav: 1 }); } }, { in: 0.05, out: 0.2 }); });
      burst(x, y, z, { n: 8, c: 0xffffff, c1: 0x8ad0ff, shape: 'shard', speed: 2, life: 0.4, size: 0.07 });
    }
  });

  /* 36 深淵墨滴:施法時 25% 在目標處生成墨池 —— 一顆大墨滴(水滴形、黑亮、邊緣紫光)從目標上空落下,
     「啪」地濺開成不規則的墨池,墨花四濺;墨池裡有慢慢擺動的墨絲。 */
  const inkTex = () => tex('ink', 128, 128, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = 'rgba(8,4,16,0.95)'; g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * TAU, r = W * (0.3 + 0.12 * Math.sin(a * 5) + 0.06 * Math.sin(a * 11)); const x = W / 2 + Math.cos(a) * r, y = H / 2 + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.fill(); for (let i = 0; i < 9; i++) { const a = R() * TAU, r = W * rnd(0.38, 0.48); g.beginPath(); g.arc(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r, rnd(3, 7), 0, TAU); g.fill(); } g.strokeStyle = 'rgba(140,90,220,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(W / 2, H / 2, W * 0.33, 0, TAU); g.stroke(); });
  D('inkDrop', {
    z: '黑亮水滴形大墨滴(紫邊)從目標上空落下 → 啪地濺開成不規則墨池、墨花四濺 → 墨池裡墨絲慢慢擺動',
    c: 0x0a0612, c1: 0x9a60e0, arrive: 'drop',
    drop: () => group(mesh(lathe('inkDropG', [[0, -0.2], [0.12, -0.16], [0.16, -0.04], [0.1, 0.1], [0.03, 0.22], [0, 0.26]]), solid({ c: 0x0a0612, e: 0xa070ff, h: 0xffffff, metal: 0.4, rimK: 2.6, I: 1.3, glow: 0.05 }))),
    model() { return this.drop(); },
    idle: (g, t) => { g.rotation.y = t; g.scale.set(1, 1 + 0.08 * Math.sin(t * 6), 1); },
    pool(x, z, r, life) { if (!ok()) return; const m = new T.MeshBasicMaterial({ map: inkTex(), transparent: true, depthWrite: false }); const p = mesh(X.plane(), m); p.renderOrder = 6;
      X.put(p, life, (k, t) => { p.position.set(x, 0.05, z); p.rotation.y = t * 0.1; const sc = r * 2 * ease.out(seg(t, 0, 0.18)); p.scale.set(sc, 1, sc); m.opacity = 1 - seg(k, 0.85, 1); }); },
    fire(c) {
      const s = c.sc, T0 = tp(c, 9), x = T0.x, z = T0.z;
      if (ok()) { const d = this.drop(); show(d, 0.42, (t) => { d.position.set(x, lerp(3.2, 0.2, ease.inQ(seg(t, 0, 0.35))), z); d.scale.set(s, s * (1 + 0.4 * seg(t, 0, 0.35)), s); }, { in: 0.05, out: 0.05 }); }
      later(0.36, () => { this.pool(x, z, 1.1 * s, 3); for (let i = 0; i < (lowQ() ? 8 : 18); i++) { const an = R() * TAU, sp = rnd(1.5, 4); pt({ x, y: 0.15, z, vx: Math.sin(an) * sp, vy: rnd(1.5, 3.5), vz: Math.cos(an) * sp, life: 0.6, c: 0x2a1a40, c1: 0x050208, shape: 'dot', size: 0.09, grav: 12, I: 0.7 }); }
        if (ok()) for (let i = 0; i < 4; i++) { const m = X.ribbonMat({ c: 0x6a40b0, core: 0xc0a0ff, I: 0.9, flow: 1, ns: 4, soft: 0.6, cw: 5 }), st = X.strip(10, m), an0 = R() * TAU; st.renderOrder = 8; X.put(st, 2.6, (k, t) => { const pr = []; for (let j = 0; j < 10; j++) { const u = j / 9, an = an0 + Math.sin(t * 1.5 + u * 3) * 0.6, r = u * 0.95 * s; const px = x + Math.sin(an) * r, pz = z + Math.cos(an) * r; pr.push([px - 0.03, 0.07, pz, px + 0.03, 0.07, pz]); } st.set(pr); if (m.uniforms.uA) m.uniforms.uA.value = (1 - seg(k, 0.8, 1)) * seg(t, 0.1, 0.4); }); } });
    },
    fx: { zoneLook(z) { if (z && z.mesh) SIG.inkDrop.pool(z.x, z.z, z.r, Math.max(1, z.life || 3)); } }
  });

  /* 37 銀線縫針:每累積 200 傷害,銀線連住最近敵人、持續真實傷害 —— 一根細長的銀縫針(針眼穿著線)飛到敵人身上,
     來回縫了幾針,留下一條 Z 字形的銀線把主角跟敵人縫在一起;每一跳傷害,一顆小光珠沿線滑過去。 */
  D('silverNeedle', {
    z: '細長銀縫針(針眼穿線)飛到敵人身上來回縫幾針 → 留下 Z 字形銀線把主角與敵人縫在一起 → 每跳一下光珠沿線滑過',
    c: 0xe0e8f8, c1: 0xffffff, arrive: 'form',
    needle: () => group(mesh(cyl('sNeedle', 0.012, 0.004, 0.7, 6), M.silver({ glow: 0.4 }), null, [Math.PI / 2, 0, 0]), mesh(tor('sEye', 0.02, 0.006, 4, 10), M.silver({ glow: 0.4 }), [0, 0, -0.34], [0, Math.PI / 2, 0])),
    model() { return this.needle(); },
    idle: (g, t) => { g.rotation.set(t * 2, t, 0.4); },
    fire(c) {
      const s = c.sc, e = tgt(c, 9); if (!e) return; const tick = c.hook === 'tick';
      if (!tick && ok()) { const nd = this.needle(); nd.scale.setScalar(s * 1.3); const A = heroAt(1.2, 0.3); fly(nd, A, () => v3(e.x, eh(e), e.z), 0.25, 0.4, null, () => { const B = v3(e.x, eh(e), e.z); X.put(nd, 0.4, (k, t) => { nd.position.set(B.x + Math.sin(t * 30) * 0.25, B.y + Math.cos(t * 30) * 0.1, B.z); nd.rotation.y = t * 30; if (k >= 1) nd.visible = false; }); burst(B.x, B.y, B.z, { n: 8, c: 0xffffff, c1: 0xb8c8e8, shape: 'spark', speed: 2, life: 0.3 }); }); }
      if (!ok()) return; const m = X.ribbonMat({ c: 0xc8d4f0, core: 0xffffff, I: 1.6, flow: tick ? 8 : 2, ns: 5, soft: 0.5, cw: 14 }), st = X.strip(24, m); st.renderOrder = 28; const life = tick ? 0.35 : 1.2;
      X.put(st, life, (k, t) => { if (!alive(e)) { st.visible = false; return; } const pp = P(), A = v3(pp.x, 1.1, pp.z), B = v3(e.x, eh(e), e.z), pr = []; const grow = tick ? 1 : seg(t, 0.25, 0.6); for (let j = 0; j < 24; j++) { const u = j / 23 * grow, P0 = A.clone().lerp(B, u); P0.y += (j % 2 ? 0.1 : -0.1) * Math.sin(u * Math.PI); pr.push([P0.x, P0.y + 0.012, P0.z, P0.x, P0.y - 0.012, P0.z]); } st.set(pr); if (m.uniforms.uA) m.uniforms.uA.value = 1 - seg(k, 0.7, 1); });
      if (tick) { const bead = halo(0xffffff, 0.35, 1); X.put(bead, 0.3, (k) => { if (!alive(e)) return; const pp = P(); bead.position.set(lerp(pp.x, e.x, k), lerp(1.1, eh(e), k), lerp(pp.z, e.z, k)); }); }
    },
    fx: { zap: false }
  });

  /* 38 風行者羽靴:連續移動得疾風層數;位移時留下風刃 —— 一雙腳踝長著小白翅的靴子,小翅膀在主角腳邊拍動,
     地面一圈往上旋的淡綠風痕(螺旋上升的線);位移時身後留下一道半透明的新月風刃。 */
  D('windBoots', {
    z: '腳踝長小白翅的靴子在腳邊拍動 → 地面一圈淡綠風痕螺旋往上旋 → 位移時身後留下一道半透明新月風刃',
    c: 0xa0f0c8, c1: 0xffffff, arrive: 'rise',
    model: () => { const L = [], g = group(), bm = std({ color: 0x8a5a34, roughness: 0.7 }, L); [-1, 1].forEach(sd => { const b = group(mesh(cyl('boot', 0.08, 0.09, 0.32, 12), bm, [0, 0.16, 0]), mesh(sph('bootToe', 0.1, 12, 8, 0, TAU, 0, Math.PI / 2), bm, [0, 0, 0.06], null, [1, 0.6, 1.5]));
      const w = X.featherWings ? X.featherWings({ c: 0xffffff, c2: 0xe8fff4, e: 0x6ad0a0, eI: 0.3, span: 0.4 }) : null; if (w) { w.position.set(0, 0.25, -0.05); w.rotation.y = Math.PI / 2 * sd; b.add(w); L.push(...(w.userData.mats || [])); b.userData.w = w; }
      b.position.x = sd * 0.14; g.add(b); }); g.userData.mats = L; return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; g.children.forEach(b => b.userData.w && b.userData.w.flap(0.2 + 0.5 * Math.sin(t * 12), 0)); },
    fire(c) {
      const s = c.sc, dash = c.hook === 'onDash', pp = P(), a = face();
      if (ok()) { const g = this.model(c); show(g, 0.8, (t) => { const p2 = P(); g.position.set(p2.x, 0.05, p2.z); g.rotation.y = face(); g.scale.setScalar(s * 1.2); g.children.forEach(b => b.userData.w && b.userData.w.flap(0.2 + 0.6 * Math.sin(t * 22), 0)); }, { out: 0.25 }); }
      for (let i = 0; i < (lowQ() ? 6 : 14); i++) { const an = i / 14 * TAU; pt({ x: pp.x + Math.sin(an) * 0.6, y: 0.08, z: pp.z + Math.cos(an) * 0.6, cx: pp.x, cz: pp.z, swirl: 5, vy: 1.6, life: 0.6, c: 0xe8fff4, c1: 0x6ad0a0, shape: 'spark', size: 0.05, stretch: 2, I: 1.4, delay: i * 0.01 }); }
    },
    fx: { bullet(b) { if (!ok()) return; const m = glow({ c: 0x8af0c0, e: 0xffffff, I: 1.3, rim: 0.8, core: 0.6, flow: 6, ns: 6, side: T.DoubleSide }), w = mesh(ext('windBlade', crescentS(0.6, 0.35), 0.02, 0, 20), m, null, [Math.PI / 2, 0, Math.PI / 2]); K2.onBullet(b, group(w), { upd: (t) => { w.rotation.y = Math.sin(t * 9) * 0.15; if (R() < 0.5) pt({ x: b.x + rnd(-0.4, 0.4), y: 0.6, z: b.z + rnd(-0.4, 0.4), vy: 0.4, life: 0.35, c: 0xe8fff4, c1: 0x6ad0a0, shape: 'spark', size: 0.04, stretch: 2, I: 1.4 }); } }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.7, b.z, { n: 8, c: 0xe8fff4, c1: 0x6ad0a0, shape: 'spark', speed: 3, life: 0.3, stretch: 2 }); } }
  });

  /* 39 冥河渡幣:受傷後得渡幣;撿金幣時用掉回血 —— 一枚古希臘銀幣(暗銀、印著小船),得到時浮在主角身邊,
     周圍飄著暗青色的冥河霧;用掉時銀幣翻轉落進一圈黑水漣漪裡,化成往上的青白治癒光。 */
  D('styxCoin', {
    z: '暗銀古銀幣(印著小船)浮在身邊、周圍飄暗青色冥河霧 → 用掉時翻轉落進一圈黑水漣漪 → 化成往上的青白治癒光',
    c: 0x6a8a90, c1: 0x0a2a30, arrive: 'form',
    obol: () => { const g = coinMesh(0.15, '⛵', 0x9aa8b0); g.children[0].material.forEach && g.children[0].material.forEach(m => { m.emissive = new T.Color(0x0a2a30); }); return g; },
    model() { return this.obol(); },
    idle: (g, t) => { g.rotation.set(0, t * 2, 0.3); },
    fire(c) {
      const s = c.sc, use = c.hook === 'onPickup', pp = P();
      if (ok()) { const g = this.obol(); show(g, use ? 0.9 : 1.2, (t) => { if (use) { const k = seg(t, 0, 0.5); const h = heroAt(lerp(1.8, 0.1, ease.inQ(k)), 0.4, 0.3); g.position.copy(h); g.rotation.set(t * 14, 0, 0); } else { followHero(g, 1.8, 0.3, 0.6); g.rotation.set(0, t * 3, 0.3); } g.scale.setScalar(s * 1.3); }, { out: 0.25 }); }
      for (let i = 0; i < (lowQ() ? 4 : 10); i++) pt({ x: pp.x + rnd(-0.9, 0.9), y: rnd(0.3, 1.5), z: pp.z + rnd(-0.9, 0.9), vx: rnd(-0.3, 0.3), vy: 0.15, vz: rnd(-0.3, 0.3), life: 1.4, c: 0x4a7a80, c1: 0x0a1a20, shape: 'smoke', size: 0.4, size1: 0.7, I: 0.5, delay: R() * 0.3 });
      if (!use) return; later(0.5, () => { const h = heroAt(0.05, 0.4, 0.3); decal(h.x, h.z, 0.9 * s, 3, { c: 0x0a2228, e: 0x6ab8c0, d: 0x000000, life: 1.2, I: 0.8 }); ring(h.x, h.z, 0.9, { c: 0x2a6a70, e: 0xd8ffff, I: 1, w: 0.03, life: 0.5 }); for (let i = 0; i < 12; i++) { const an = R() * TAU; pt({ x: h.x + Math.sin(an) * 0.3, y: 0.1, z: h.z + Math.cos(an) * 0.3, vy: rnd(1.2, 2.2), life: 0.9, c: 0xe0ffff, c1: 0x5ab0b8, shape: 'dot', size: 0.07, I: 1.5 }); } });
    }
  });

  /* 40 赤曜火種:擊殺燃燒中的敵人,火種跳向最近敵人 —— 一顆帶刺的赤紅火種(像熔岩做的種莢、中間是火芯),
     一跳一跳地彈到下一個敵人身上,每落一處就開出一朵火焰花(花瓣是火焰)。 */
  D('emberSeed', {
    z: '帶刺赤紅火種(熔岩種莢、火芯)一跳一跳彈向下一個敵人 → 每落一處開出一朵花瓣是火焰的火花',
    c: 0xff4010, c1: 0xffd080, arrive: 'form',
    seed: () => { const g = group(mesh(ico('seedPod', 0.12, 1), solid({ c: 0x7a1a08, e: 0xff6010, h: 0xffd0a0, metal: 0.3, rimK: 1.6, I: 1.3, vein: 1.3, vp: 3, ns: 6, glow: 0.2 }), null, null, [1, 1.3, 1]), mesh(sph('seedCore', 0.07, 10, 8), glow({ c: 0xff6010, e: 0xffffd0, I: 2.4, core: 1.4 })));
      for (let i = 0; i < 8; i++) { const an = i / 8 * TAU, el = (i % 2 ? 0.5 : -0.4); const sp = mesh(cone('seedSp', 0.025, 0.12, 4), M.red({ c: 0x8a2010, e: 0xff8040 }), [Math.cos(an) * 0.12 * Math.cos(el), Math.sin(el) * 0.15, Math.sin(an) * 0.12 * Math.cos(el)]); sp.lookAt(sp.position.clone().multiplyScalar(3)); sp.rotateX(Math.PI / 2); g.add(sp); } return g; },
    model() { return this.seed(); },
    idle: (g, t) => { g.rotation.set(t, t * 1.4, 0); },
    flower(x, z, s) { if (!ok()) return; const g = group(); for (let i = 0; i < 6; i++) { const f = flameSpr(0.5 * s); f.position.set(Math.sin(i / 6 * TAU) * 0.18 * s, 0.25 * s, Math.cos(i / 6 * TAU) * 0.18 * s); g.add(f); } const ctr = halo(0xffd080, 0.6 * s, 0.9); ctr.position.y = 0.2; g.add(ctr);
      X.put(g, 0.7, (k, t) => { g.position.set(x, 0.05, z); g.children.forEach((f, i) => { if (i < 6) { const op = ease.out(seg(t, 0, 0.2)); f.position.set(Math.sin(i / 6 * TAU) * 0.3 * s * op, 0.25 * s, Math.cos(i / 6 * TAU) * 0.3 * s * op); f.material.rotation = -i / 6 * TAU; } }); fadeSpr(g, 1 - seg(k, 0.6, 1)); }); decal(x, z, 0.5 * s, 0, { c: 0x3a1408, e: 0xff6020, life: 1, I: 0.8 }); },
    fire(c) {
      const s = c.sc, e0 = c.e || (c.a0 && c.a0.x != null ? c.a0 : null); const x0 = e0 ? e0.x : P().x, z0 = e0 ? e0.z : P().z;
      const nx = nearest(x0, z0, 8); this.flower(x0, z0, s);
      if (!nx || nx === e0 || !ok()) return; const sd = this.seed(); sd.scale.setScalar(s * 1.2);
      fly(sd, v3(x0, 0.5, z0), () => (nx.hp > 0 ? v3(nx.x, 0.4, nx.z) : v3(x0, 0.4, z0)), 0.45, 1.3, (q, t, o) => { o.rotation.x = t * 9; if (R() < 0.6) pt({ x: o.position.x, y: o.position.y, z: o.position.z, vy: 0.3, life: 0.5, c: 0xffd080, c1: 0xff3000, shape: 'ember', size: 0.06, I: 2 }); }, (B) => { sd.visible = false; this.flower(B.x, B.z, s); }, { face: false });
    },
    fx: { zap: false }
  });

  /* 41 空間折頁:每房間第一次位移在起點留下裂隙,碰到能傳回去 —— 一張發黃的書頁在位移起點自己摺起來(摺紙動畫:沿摺線翻摺),
     摺成一個立著的紙框,框裡是星空的裂隙;傳送時紙頁「啪」地闔上、摺回一張紙飄走。 */
  const pageTex = () => tex('page2', 128, 160, (g, W, H) => { const gr = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W); gr.addColorStop(0, '#e8d8b0'); gr.addColorStop(1, '#a88a58'); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(70,45,20,0.75)'; g.lineWidth = 1.5; for (let y = 52; y < H - 10; y += 8) { g.beginPath(); g.moveTo(12, y); g.lineTo(W - 12 - (y % 24 ? 0 : 30), y); g.stroke(); } g.strokeStyle = 'rgba(90,40,120,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(W / 2, 28, 16, 0, TAU); g.stroke(); g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU * 2 / 5; g.lineTo(W / 2 + Math.cos(a) * 14, 28 + Math.sin(a) * 14); } g.closePath(); g.stroke(); g.strokeStyle = 'rgba(80,50,20,0.9)'; g.strokeRect(4, 4, W - 8, H - 8); });
  const voidTex = () => tex('void', 128, 160, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#120a30'); gr.addColorStop(1, '#2a1060'); g.fillStyle = gr; g.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,' + R() + ')'; g.fillRect(R() * W, R() * H, 2, 2); } });
  D('foldPage', {
    z: '發黃書頁在位移起點自己沿摺線翻摺 → 摺成立著的紙框、框裡是星空裂隙 → 傳送時紙頁啪地闔上摺回一張紙飄走',
    c: 0xefe4c8, c1: 0x6a40d0, arrive: 'form',
    model: () => { const L = [], g = group(), pm = std({ map: pageTex(), color: 0xd8c8a8, side: T.DoubleSide, roughness: 0.95, emissive: 0x1a1006, emissiveIntensity: 0.15 }, L);
      const lp = group(mesh(gc('pl:pageHalf', () => { const p = new T.PlaneGeometry(0.4, 1); p.translate(-0.2, 0, 0); return p; }), pm)), rp = group(mesh(gc('pl:pageHalfR', () => { const p = new T.PlaneGeometry(0.4, 1); p.translate(0.2, 0, 0); return p; }), pm)); g.add(lp, rp); g.userData.lp = lp; g.userData.rp = rp;
      const vm = std({ map: voidTex(), color: 0xffffff, emissive: 0x6a40d0, emissiveIntensity: 0.6, side: T.DoubleSide }, L); const vd = mesh(plane('pageVoid', 0.66, 0.86), vm, [0, 0, -0.01]); g.add(vd); g.userData.vd = vd; g.userData.mats = L; return g; },
    idle: (g, t) => { faceCam(g); const o = ease.inOut(seg(t, 0.1, 0.6)); g.userData.lp.rotation.y = -Math.PI * 0.5 * (1 - o); g.userData.rp.rotation.y = Math.PI * 0.5 * (1 - o); },
    fire(c) {
      const s = c.sc, close = c.hook === 'tick', x = c.a0 && c.a0.x != null ? c.a0.x : P().x, z = c.a0 && c.a0.z != null ? c.a0.z : P().z;
      if (!ok()) return; const g = this.model(c);
      show(g, close ? 0.8 : 2.4, (t) => { g.position.set(x, 1.0, z); faceCam(g); g.scale.setScalar(s * 1.6); const o = close ? 1 - ease.inQ(seg(t, 0, 0.3)) : ease.inOut(seg(t, 0, 0.5)); g.userData.lp.rotation.y = Math.PI * 0.95 * (1 - o); g.userData.rp.rotation.y = -Math.PI * 0.95 * (1 - o); g.userData.vd.scale.set(o, o, 1); if (close) g.position.y += seg(t, 0.35, 0.8) * 1.4; }, { in: 0.05, out: 0.3 });
      burst(x, 1, z, { n: 10, c: 0xd8c8ff, c1: 0x4a2a90, shape: 'star', speed: 1.2, life: 0.6, size: 0.07, I: 1.8 });
    },
    fx: { puff: false }
  });

  /* 42 命運碎片:每次出招 15% → 這一招傷害 ×2 —— 一片紫色的球形碎殼(玻璃般、內有星點)在主角前方一閃,
     碎片「分裂」成兩片重疊的鏡像(一左一右滑開),兩片之間有命運的金紫細線交織,最後兩片合回主角的手上。 */
  D('fateShard', {
    z: '紫色球殼碎片(內有星點)在前方一閃 → 分裂成左右滑開的兩片鏡像、中間金紫命運細線交織 → 兩片合回手上',
    c: 0x9a50e0, c1: 0xffd070, arrive: 'form',
    model: () => group(mesh(sph('fateSh', 0.3, 18, 12, 0, 1.4, 0.5, 1.2), solid({ c: 0x5a2a90, e: 0xe0b0ff, h: 0xffffff, metal: 0.3, rimK: 2.8, I: 1.35, glow: 0.3, vein: 0.8, vp: 6, ns: 10, side: T.DoubleSide, a: 0.9 }))),
    idle: (g, t) => { g.rotation.set(0.3, t * 1.5, 0); },
    fire(c) {
      const s = c.sc, a = face();
      for (let k2 = 0; k2 < 2; k2++) { if (!ok()) break; const g = this.model(c); const sd = k2 ? 1 : -1; show(g, 0.9, (t) => { const sl = 0.55 * ease.out(seg(t, 0.15, 0.45)) * (1 - ease.inQ(seg(t, 0.6, 0.85))); followHero(g, 1.5, 0.8, sd * sl); g.rotation.set(0.2, a + sd * 0.4, 0, 'YXZ'); g.scale.set(s * sd * -1 || s, s, s); g.scale.x = s * (k2 ? -1 : 1); }, { out: 0.2 }); }
      for (let i = 0; i < (lowQ() ? 2 : 5); i++) later(0.15 + i * 0.05, () => { if (!ok()) return; const m = X.ribbonMat({ c: i % 2 ? 0xffd070 : 0xb070ff, core: 0xffffff, I: 1.6, flow: 3, ns: 5, soft: 0.6, cw: 14 }), st = X.strip(12, m); st.renderOrder = 29;
        X.put(st, 0.6, (k, t) => { const A = heroAt(1.5 + (i - 2) * 0.08, 0.8, -0.5), B = heroAt(1.5 - (i - 2) * 0.08, 0.8, 0.5), pr = []; for (let j = 0; j < 12; j++) { const u = j / 11, P0 = A.clone().lerp(B, u); P0.y += Math.sin(u * Math.PI * 2 + t * 6 + i) * 0.12; pr.push([P0.x, P0.y + 0.01, P0.z, P0.x, P0.y - 0.01, P0.z]); } st.set(pr); if (m.uniforms.uA) m.uniforms.uA.value = 1 - seg(k, 0.6, 1); }); });
      later(0.75, () => { const h = heroAt(1.1, 0.4, 0.3); burst(h.x, h.y, h.z, { n: 10, c: 0xffffff, c1: 0xb070ff, shape: 'star', speed: 1.2, life: 0.4, size: 0.08, I: 2.2 }); });
    },
    fx: { puff: false }
  });

  /* 43 無底的布袋:每用掉 N 張牌吐能量 —— 一只粗布口袋,袋口裡是看不見底的黑暗星空;
     用掉的牌(一張張發光的卡片)被捲成漩渦吸進袋口,袋子打了個嗝,吐出一團藍色能量光點。 */
  D('bottomless', {
    z: '粗布口袋、袋口裡是看不見底的星空 → 用掉的牌捲成漩渦吸進袋口 → 袋子打嗝吐出一團藍色能量光點',
    c: 0xa08860, c1: 0x6ab0ff, arrive: 'drop',
    model: () => { const L = [], g = group(), sm = std({ color: 0x9a8058, roughness: 0.95 }, L); g.add(mesh(lathe('sack', [[0.05, -0.32], [0.26, -0.28], [0.32, -0.08], [0.28, 0.12], [0.16, 0.24], [0.2, 0.3], [0.21, 0.31]]), sm)); g.children[0].material.side = T.DoubleSide;
      const vm = std({ map: voidTex(), color: 0xffffff, emissive: 0x3a2a90, emissiveIntensity: 0.8 }, L); g.add(mesh(cyl('sackMouth', 0.19, 0.19, 0.01, 20), vm, [0, 0.3, 0])); g.add(mesh(tor('sackTie', 0.17, 0.02, 4, 18), std({ color: 0x5a3a20 }, L), [0, 0.23, 0], [Math.PI / 2, 0, 0])); g.userData.mats = L; return g; },
    idle: (g, t) => { g.rotation.y = t * 0.8; },
    fire(c) {
      const s = c.sc, side = 0.7;
      if (ok()) { const g = this.model(c); show(g, 1.1, (t) => { followHero(g, 1.2, 0.3, side); g.rotation.set(-0.4, face(), 0, 'YXZ'); const burp = 1 + 0.25 * Math.exp(-sq(t - 0.75) * 80); g.scale.set(s * burp, s / burp, s * burp); }, { out: 0.3 }); }
      for (let i = 0; i < (lowQ() ? 2 : 4); i++) later(0.05 * i, () => { if (!ok()) return; const cd = mesh(plane('card', 0.18, 0.26), add(new T.MeshBasicMaterial({ color: 0x8ab0ff, transparent: true, opacity: 0.85, side: T.DoubleSide }))); const an0 = R() * TAU;
        X.put(cd, 0.6, (k, t) => { const C0 = heroAt(1.45, 0.3, side), r = (1 - ease.inQ(k)) * 1.2, an = an0 + t * 9; cd.position.set(C0.x + Math.sin(an) * r, C0.y + (1 - k) * 0.6, C0.z + Math.cos(an) * r); cd.rotation.set(t * 5, an, 0, 'YXZ'); cd.scale.setScalar(1 - k * 0.8); }); });
      later(0.75, () => { const h = heroAt(1.55, 0.3, side); burst(h.x, h.y, h.z, { n: 14, c: 0xd8ecff, c1: 0x4a80ff, shape: 'dot', speed: 2.2, life: 0.6, size: 0.08, I: 1.8, grav: -1 }); });
    },
    fx: { puff: false }
  });

  /* 44 尼伯龍根的指環:撿到金幣後下次施法追加金幣彈 —— 盤著一條小龍的紅金指環(受詛咒的暗紅光),
     撿到金幣時一串金幣被吸進指環;施法時指環一轉,金幣以「龍紋紅金幣」的樣子扇形射出(翻轉、拖紅金光)。 */
  D('nibelung', {
    z: '盤著小龍的紅金指環(受詛咒的暗紅光)→ 撿到金幣時一串金幣被吸進指環 → 施法時射出翻轉的龍紋紅金幣、拖紅金光',
    c: 0xd09030, c1: 0xa01020, arrive: 'form',
    model: () => { const g = group(mesh(tor('nbRing', 0.24, 0.05, 10, 32), M.gold({ c: 0xc08020, e: 0xff6040, glow: 0.3 }))); g.add(mesh(taper('nbDragon', [[0.24, 0, 0], [0.18, 0.08, 0.17], [0, 0.1, 0.25], [-0.17, 0.06, 0.18], [-0.24, 0, 0]], [0.035, 0.04, 0.035, 0.03, 0.02], 8), M.gold({ c: 0xa06010, e: 0xff4020, glow: 0.4 }))); g.add(mesh(sph('nbHead', 0.05, 10, 8), M.red({ c: 0x9a1010, e: 0xff5050 }), [0.24, 0.02, 0])); return g; },
    idle: (g, t) => { g.rotation.set(0.4, t * 1.6, 0); },
    fire(c) {
      const s = c.sc, gold = c.hook === 'onGold';
      if (ok()) { const g = this.model(c); show(g, 0.9, (t) => { followHero(g, 1.5, 0.3, 0.6); g.rotation.set(0.5, t * (gold ? 3 : 10), 0); g.scale.setScalar(s); }, { out: 0.25 }); }
      if (gold) for (let i = 0; i < (lowQ() ? 2 : 5); i++) later(0.05 * i, () => { if (!ok()) return; const cn = coinMesh(0.08, '¤'); const an = R() * TAU; fly(cn, heroAt(0.5, Math.sin(an) * 1.5, Math.cos(an) * 1.5), () => heroAt(1.5, 0.3, 0.6), 0.4, 0.4, (q, t, o) => { o.rotation.x = t * 12; }, () => { cn.visible = false; }, { face: false }); });
    },
    fx: { bullet(b) { if (!ok()) return; const cn = coinMesh(0.15, '龍', 0xe0a050); K2.onBullet(b, cn, { upd: (t, o) => { o.children[0].rotation.z = t * 18; } }); trail(() => (b.dead || G.bullets.indexOf(b) < 0 ? null : v3(b.x, 0.9, b.z)), { w: 0.1, c: 0xc02010, core: 0xffd060, I: 1.5, dur: 0.2, life: (b.life || 1.6) + 0.3 }); }, trail: false,
      bulletEnd(b) { burst(b.x, 0.9, b.z, { n: 9, c: 0xffe080, c1: 0xa01020, shape: 'star', speed: 2.4, life: 0.4, size: 0.08 }); } }
  });

  /* 45 洛基的欺詐假面:每 N 秒生成幻影吸引敵人,消失時爆暗影傷害 —— 一張頭上長彎角、半綠半金的弄臣面具,
     面具一分為二,其中一半落在地上變成主角的幻影(綠色火焰描邊的半透明分身);幻影消失時面具嘴巴一咧,爆出綠黑色的煙觸手。 */
  const lokiTex = () => tex('loki', 128, 160, (g, W, H) => { g.fillStyle = '#2a8a3a'; g.fillRect(0, 0, W / 2, H); g.fillStyle = '#d8a830'; g.fillRect(W / 2, 0, W / 2, H); g.fillStyle = '#0a0a0a'; g.beginPath(); g.ellipse(W * 0.3, H * 0.42, 14, 8, -0.3, 0, TAU); g.fill(); g.beginPath(); g.ellipse(W * 0.7, H * 0.42, 14, 8, 0.3, 0, TAU); g.fill(); g.strokeStyle = '#0a0a0a'; g.lineWidth = 5; g.beginPath(); g.arc(W / 2, H * 0.6, W * 0.25, 0.2, Math.PI - 0.2); g.stroke(); });
  D('lokiMask', {
    z: '頭長彎角、半綠半金的弄臣面具一分為二 → 一半落地變成綠火描邊的半透明幻影分身 → 消失時面具咧嘴、爆出綠黑煙觸手',
    c: 0x2a9a3a, c1: 0xd8a830, arrive: 'form',
    model: () => { const L = [], g = group(), mm = std({ map: lokiTex(), color: 0xffffff, roughness: 0.4, side: T.DoubleSide, emissive: 0x103a10, emissiveIntensity: 0.3 }, L); g.add(mesh(sph('lokiS', 0.3, 20, 14, Math.PI * 0.55, Math.PI * 0.9, 0.15, Math.PI * 0.75), mm, null, [0, Math.PI, 0], [1, 1.2, 0.7]));
      [-1, 1].forEach(sd => g.add(mesh(taper('lokiHorn' + sd, [[sd * 0.15, 0.25, 0], [sd * 0.3, 0.45, -0.05], [sd * 0.24, 0.62, -0.1]], [0.05, 0.035, 0.008], 8), M.gold({ c: sd > 0 ? 0xd8a830 : 0x2a8a3a })))); g.userData.mats = L; return g; },
    idle: (g, t) => { faceCam(g); g.rotation.z = Math.sin(t * 3) * 0.15; },
    fire(c) {
      const s = c.sc, pp = P(), a = face(), dq = G.decoys && G.decoys.length ? G.decoys[G.decoys.length - 1] : null;
      const dp = dq && dq.x != null ? { x: dq.x, z: dq.z } : at(pp.x, pp.z, a, 1.5);
      if (ok()) { const g = this.model(c); show(g, 1, (t) => { followHero(g, 2.3, 0.2); faceCam(g); g.scale.setScalar(s); g.rotation.z = Math.sin(t * 9) * 0.3; }, { out: 0.3 }); }
      if (!ok()) return; const sm = glow({ c: 0x30a040, e: 0xc0ff80, I: 0.9, rim: 1.2, core: 0.1, flow: 4, ns: 6, band: 0.5 }), sil = X.beast ? X.beast('human', {}) : null, g2 = group();
      if (sil) { sil.traverse(o2 => { if (o2.isMesh) o2.material = sm; }); g2.add(sil); }
      X.put(g2, 2.2, (k, t) => { g2.position.set(dp.x, 0, dp.z); g2.rotation.y = a; g2.scale.setScalar(s * 1.7); fadeEn(sm, 0.8 * seg(t, 0.2, 0.5) * (1 - seg(t, 1.8, 2.2)) * (0.8 + 0.2 * Math.sin(t * 13))); if (R() < 0.4 * X.q()) pt({ x: dp.x + rnd(-0.3, 0.3), y: rnd(0.2, 1.6), z: dp.z + rnd(-0.3, 0.3), vy: 1, life: 0.5, c: 0x8aff60, c1: 0x0a3a0a, shape: 'ember', size: 0.07, I: 1.6 }); });
      later(2.1, () => { burst(dp.x, 0.9, dp.z, { n: 18, c: 0x3a8a3a, c1: 0x050a05, shape: 'smoke', speed: 3, life: 0.8, size: 0.3, I: 0.8 }); if (ok()) for (let i = 0; i < 5; i++) { const m = X.ribbonMat({ c: 0x1a4a1a, core: 0x8aff60, I: 1, flow: 3, ns: 5, soft: 0.6, cw: 6 }), st = X.strip(10, m), an0 = i / 5 * TAU; X.put(st, 0.6, (k) => { const pr = []; for (let j = 0; j < 10; j++) { const u = j / 9, r = u * 2.2 * k, an = an0 + u * 1.5; pr.push([dp.x + Math.sin(an) * r - 0.04, 0.3 + u * 0.4, dp.z + Math.cos(an) * r, dp.x + Math.sin(an) * r + 0.04, 0.3 + u * 0.4, dp.z + Math.cos(an) * r]); } st.set(pr); if (m.uniforms.uA) m.uniforms.uA.value = 1 - k; }); } });
    },
    fx: { aoe: false }
  });

  /* 46 瓦爾基里之翼:每次位移留下殘影 —— 位移時主角背後展開一對大白羽翼,沿著位移的路線留下幾個「有翅膀的殘影」
     (半透明、羽翼張開的輪廓,一個比一個淡),殘影周圍落下白羽。 */
  D('valkyrie', {
    z: '位移時背後展開一對大白羽翼 → 沿位移路線留下幾個張翅的半透明殘影(一個比一個淡)→ 殘影周圍飄落白羽',
    c: 0xffffff, c1: 0xd8e8ff, arrive: 'form',
    model: () => { const w = X.featherWings({ c: 0xffffff, c2: 0xe8f0ff, e: 0xa0c0ff, eI: 0.35, span: 2 }); return w; },
    idle: (g, t) => { faceCam(g); g.flap && g.flap(0.3 + 0.3 * Math.sin(t * 4), 0); },
    fire(c) {
      const s = c.sc, pp = P(), a = face(), n = lowQ() ? 2 : 4;
      if (ok()) { const w = this.model(c); show(w, 0.8, (t) => { const b = at(P().x, P().z, face(), -0.15); w.position.set(b.x, 1.4, b.z); w.rotation.y = face() + Math.PI; w.scale.setScalar(s * 1.1); w.flap && w.flap(0.2 + 0.7 * ease.out(seg(t, 0, 0.3)), 0); }, { out: 0.25 }); }
      for (let i = 0; i < n; i++) later(i * 0.06, () => { if (!ok()) return; const w = X.wings({ c: 0xd8e8ff, e: 0xffffff, I: 1 - i * 0.18, n: 9, span: 2.2 * s }); const b = at(pp.x, pp.z, a, -0.6 - i * 0.7);
        X.put(w, 0.9, (k, t) => { w.position.set(b.x, 1.4, b.z); w.rotation.y = a + Math.PI; w.flap(0.6, 0); w.mat.uniforms.uA.value = (1 - k) * (0.8 - i * 0.15); });
        for (let j = 0; j < 3; j++) pt({ x: b.x + rnd(-0.8, 0.8), y: rnd(1, 1.8), z: b.z + rnd(-0.8, 0.8), vy: -0.5, vx: rnd(-0.3, 0.3), life: 1.2, c: 0xffffff, c1: 0xc8d8ff, shape: 'feather', size: 0.12, I: 1.1, turb: 0.8 }); });
    }
  });

  /* 47 提爾的斷臂繃帶:護盾吸收的傷害累積到 20 點時向外爆發 —— 一捲沾血的白麻繃帶,一圈圈纏在主角手臂上,
     每吸收一次繃帶就纏緊、紅色滲出來;累積滿了繃帶「啪」地崩開,一條條布條往四面甩出去,中間一圈紅色衝擊。 */
  D('tyrBandage', {
    z: '沾血白麻繃帶一圈圈纏在手臂上 → 每吸收一次纏緊、紅色滲出 → 累積滿時繃帶崩開,布條四面甩出,中間一圈紅色衝擊',
    c: 0xf0e8d8, c1: 0xa01818, arrive: 'form',
    model: () => { const L = [], g = group(), btx = tex('bandageT', 64, 256, (g2, W2, H2) => { g2.fillStyle = '#efe6d2'; g2.fillRect(0, 0, W2, H2); g2.strokeStyle = 'rgba(160,140,110,0.5)'; for (let y = 0; y < H2; y += 6) { g2.beginPath(); g2.moveTo(0, y); g2.lineTo(W2, y + 3); g2.stroke(); } for (let i = 0; i < 6; i++) { const gr = g2.createRadialGradient(R() * W2, R() * H2, 2, R() * W2, R() * H2, 18); gr.addColorStop(0, 'rgba(150,20,20,0.85)'); gr.addColorStop(1, 'rgba(150,20,20,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, W2, H2); } });
      const m = std({ map: btx, color: 0xffffff, roughness: 0.95, side: T.DoubleSide, emissive: 0x3a0808, emissiveIntensity: 0.15 }, L);
      const geo = gc('bandageG', () => { const pos = [], uv = [], idx = [], n = 80; for (let i = 0; i <= n; i++) { const u = i / n, an = u * TAU * 3.2, r = 0.135 + 0.008 * Math.sin(u * 40), y = -0.32 + u * 0.64; [-1, 1].forEach(sd => { pos.push(Math.sin(an) * r, y + sd * 0.07, Math.cos(an) * r); uv.push(sd > 0 ? 1 : 0, u * 4); }); if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g2.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g2.setIndex(idx); g2.computeVertexNormals(); return g2; });
      g.add(mesh(cyl('tyrArm', 0.12, 0.11, 0.7, 14), M.silver({ c: 0x3a3634, e: 0x8a7a70, glow: 0, rimK: 0.4, metal: 0.4 }))); g.add(mesh(geo, m)); g.userData.mats = L; return g; },
    idle: (g, t) => { g.rotation.set(0.3, t * 1.4, 0); },
    fire(c) {
      const s = c.sc, burst2 = c.hook !== 'onShieldAbsorb';
      if (ok()) { const g = this.model(c); show(g, burst2 ? 0.5 : 0.8, (t) => { followHero(g, 1.15, 0.2, 0.42); g.rotation.set(0.2, face(), 0.3, 'YXZ'); g.scale.set(s * (1 - 0.15 * Math.sin(t * 20)), s, s * (1 - 0.15 * Math.sin(t * 20))); g.userData.mats[0].emissiveIntensity = 0.15 + 0.6 * seg(t, 0, 0.5); }, { out: 0.2 }); }
      if (!burst2) return; const pp = P();
      later(0.3, () => { ring(pp.x, pp.z, 2.6 * s, { c: 0xc02020, e: 0xffd0c0, I: 1.5, w: 0.08, life: 0.45 }); X.shake(0.12);
        if (ok()) for (let i = 0; i < (lowQ() ? 4 : 8); i++) { const m = X.ribbonMat({ c: 0xe8dcc8, core: 0xfff8f0, I: 0.9, flow: 2, ns: 3, soft: 0.3, cw: 3, fill: 0.95 }), st = X.strip(8, m), an = i / 8 * TAU + R() * 0.3; st.renderOrder = 28;
          X.put(st, 0.7, (k) => { const pr = [], r0 = 0.3 + k * 2.4 * s; for (let j = 0; j < 8; j++) { const u = j / 7, r = r0 * (0.6 + 0.4 * u), aa = an + u * 0.4 + Math.sin(k * 8 + u * 3) * 0.1; const px = pp.x + Math.sin(aa) * r, pz = pp.z + Math.cos(aa) * r, py = 1.1 - k * 0.6 + Math.sin(u * 6 + k * 10) * 0.08; pr.push([px, py + 0.05, pz, px, py - 0.05, pz]); } st.set(pr); if (m.uniforms.uA) m.uniforms.uA.value = 1 - seg(k, 0.6, 1); }); } });
    },
    fx: { aoe: false }
  });

  /* 48 彩虹橋的碎片:連續放不同元素,第二次追加彩虹碎片 —— 一塊三稜鏡(三角柱水晶),光照進去在後面拆成一道彩虹;
     彩虹從主角拱到目標上方(一座彩虹橋),碎片沿著橋飛過去。 */
  const rainbowTex = () => tex('rainbow', 8, 128, (g, W, H) => { ['#ff4040', '#ff9a30', '#ffe040', '#50e060', '#40a0ff', '#6a50ff', '#c050ff'].forEach((cc, i, a) => { g.fillStyle = cc; g.fillRect(0, i * H / a.length, W, H / a.length + 1); }); });
  D('bifrost', {
    z: '三稜鏡把光拆成彩虹 → 彩虹從主角拱到目標上方成一座彩虹橋 → 三角柱彩虹碎片沿橋飛過去',
    c: 0xd8f0ff, c1: 0xff60c0, arrive: 'form',
    prism: () => { const g = group(mesh(cyl('prism3b', 0.22, 0.22, 0.62, 3), M.glass({ c: 0xa8c8e8, e: 0xd8e8ff, a: 0.55, rimK: 1.2 }))); const rb = mesh(plane('prismRb2', 0.2, 0.56), add(new T.MeshBasicMaterial({ map: rainbowTex(), transparent: true, opacity: 0.85, side: T.DoubleSide }))); g.add(rb); g.userData.mats = [rb.material]; return g; },
    model() { return this.prism(); },
    idle: (g, t) => { g.rotation.set(0.4, t * 1.5, 0.2); },
    fire(c) {
      const s = c.sc, T0 = tp(c, 10);
      if (ok()) { const g = this.prism(); show(g, 1, (t) => { followHero(g, 1.6, 0.4, 0.3); g.rotation.set(0.5, t * 4, 0.3); g.scale.setScalar(s); }, { out: 0.25 }); }
      if (!ok()) return; const tx = rainbowTex(), m = add(new T.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0, side: T.DoubleSide })), st = X.strip(24, m); st.renderOrder = 27; const A = heroAt(1.6, 0.4, 0.3), B = v3(T0.x, T0.y, T0.z);
      const arcP = (u) => { const P0 = A.clone().lerp(B, u); P0.y += Math.sin(u * Math.PI) * (1.6 + A.distanceTo(B) * 0.15); return P0; };
      X.put(st, 1.1, (k, t) => { const grow = ease.out(seg(t, 0, 0.35)), pr = []; for (let j = 0; j < 24; j++) { const u = j / 23 * grow, P0 = arcP(u); pr.push([P0.x, P0.y + 0.18, P0.z, P0.x, P0.y - 0.18, P0.z]); } st.set(pr); m.opacity = 0.75 * (1 - seg(k, 0.7, 1)); });
    },
    fx: { bullet(b) { if (!ok()) return; const sh = SIG.bifrost.prism(); sh.scale.setScalar(0.7); K2.onBullet(b, sh, { upd: (t, o) => { o.children[0].rotation.set(t * 10, 0, t * 7); } });
        const m = add(new T.MeshBasicMaterial({ map: rainbowTex(), transparent: true, opacity: 0.8, side: T.DoubleSide })); const st = X.strip(14, m), H = []; st.renderOrder = 27;
        X.put(st, (b.life || 1.6) + 0.4, (k, t) => { if (!(b.dead || G.bullets.indexOf(b) < 0)) H.unshift(v3(b.x, 0.9, b.z)); else H.pop(); if (H.length > 14) H.length = 14; if (H.length < 2) { st.visible = false; return; } st.visible = true; st.set(H.map((p0, j) => [p0.x, p0.y + 0.12 * (1 - j / 16), p0.z, p0.x, p0.y - 0.12 * (1 - j / 16), p0.z])); }); }, trail: false,
      bulletEnd(b) { [0xff4040, 0xffe040, 0x40a0ff, 0xc050ff].forEach(cc => burst(b.x, 0.9, b.z, { n: 3, c: 0xffffff, c1: cc, shape: 'shard', speed: 2.6, life: 0.4 })); } }
  });

  /* 49 金宮的黃金磚:每撿 N 枚金幣生成金磚擋在你和怪之間 —— 金幣一枚枚飛到主角身前疊起來,熔成一塊刻著宮殿紋的金磚,
     金磚「咚」一聲立在怪與你之間,表面一道金光掃過。 */
  D('goldBrick', {
    z: '金幣一枚枚飛到身前疊起 → 熔成一塊刻宮殿紋的金磚 → 咚一聲立在怪與你之間,表面一道金光掃過',
    c: 0xe8b830, c1: 0xfff0b0, arrive: 'drop',
    model: () => group(mesh(gc('rb:brick', () => { const b = new T.BoxGeometry(0.6, 0.3, 0.32, 2, 2, 2); return b; }), M.gold({ glow: 0.25, metal: 0.95, vein: 0.3 })), mesh(box('brickStamp', 0.3, 0.12, 0.01), M.gold({ c: 0xa07810, glow: 0.1 }), [0, 0, 0.165])),
    idle: (g, t) => { g.rotation.y = t * 1.1; },
    fire(c) {
      const s = c.sc, pp = P(), e = nearest(pp.x, pp.z, 10), ang = e ? Math.atan2(e.x - pp.x, e.z - pp.z) : face(), B = at(pp.x, pp.z, ang, 1.4);
      for (let i = 0; i < (lowQ() ? 3 : 6); i++) later(i * 0.05, () => { if (!ok()) return; const cn = coinMesh(0.1, '¤'); const an = R() * TAU; fly(cn, v3(pp.x + Math.sin(an) * 1.5, 0.6, pp.z + Math.cos(an) * 1.5), v3(B.x, 0.3 + i * 0.05, B.z), 0.35, 0.6, (q, t, o) => { o.rotation.x = t * 10; }, () => { cn.visible = false; }, { face: false }); });
      later(0.4, () => burst(B.x, 0.35, B.z, { n: 10, c: 0xfff0b0, c1: 0xc08010, shape: 'star', speed: 1.8, life: 0.4, size: 0.08, I: 2 }));
    },
    /* 擋在你與怪之間的那一塊(引擎的環繞物):掛上金磚,表面一道金光來回掃 */
    orbit(it) { if (!ok()) return; const g = SIG.goldBrick.model(); const gl = mesh(plane('brickGl', 0.2, 0.32), add(new T.MeshBasicMaterial({ color: 0xfff4c0, transparent: true, opacity: 0.6 })), [0, 0, 0.17]); g.add(gl); g.userData.mats = [gl.material]; g.scale.setScalar(1.3);
      K2.onOrbit(it, g, { y: 0.35, upd: (t, o) => { const pp = P(); o.rotation.y = Math.atan2(o.position.x - pp.x, o.position.z - pp.z); gl.position.x = Math.sin(t * 2.2) * 0.25; } }); }
  });

  /* 50 巨狼芬里爾的鎖鏈:命中有機率鎖住普通敵人 —— 細如絲帶卻發著冷光的魔繩 Gleipnir 從敵人腳下的地裡竄出,
     螺旋纏上敵人身體;敵人背後浮現一個灰狼頭的剪影,張口咬合一下。 */
  D('fenrir', {
    z: '細如絲帶卻發冷光的魔繩 Gleipnir 從敵人腳下竄出、螺旋纏上身體 → 敵人背後浮現灰狼頭剪影張口咬合一下',
    c: 0xb8c8d8, c1: 0x6a7a8a, arrive: 'rise',
    model: () => { const g = group(); for (let i = 0; i < 5; i++) g.add(mesh(tor('fnLink', 0.1, 0.025, 6, 14), M.silver({ c: 0x8a9aa8, glow: 0.2 }), [0, -0.3 + i * 0.15, 0], [0, i % 2 ? Math.PI / 2 : 0, 0])); return g; },
    idle: (g, t) => { g.rotation.set(0.3, t * 1.4, 0); },
    fire(c) {
      const s = c.sc, e = tgt(c, 9); if (!e) return;
      if (ok()) { const m = X.ribbonMat({ c: 0xa8c0d8, core: 0xffffff, I: 1.8, flow: 4, ns: 6, soft: 0.6, cw: 12 }), st = X.strip(30, m); st.renderOrder = 29;
        X.put(st, 1.4, (k, t) => { if (!alive(e)) { st.visible = false; return; } const grow = ease.out(seg(t, 0, 0.35)), pr = [], r = (e.r || 0.5) * 0.9 + 0.1; for (let j = 0; j < 30; j++) { const u = j / 29 * grow, an = u * TAU * 3 + t; const px = e.x + Math.sin(an) * r, pz = e.z + Math.cos(an) * r, py = u * eh(e) * 1.6; pr.push([px, py + 0.02, pz, px, py - 0.02, pz]); } st.set(pr); if (m.uniforms.uA) m.uniforms.uA.value = 1 - seg(k, 0.75, 1); }); }
      decal(e.x, e.z, 0.8, 4, { c: 0x2a3a4a, e: 0xc0d8f0, life: 1.2, I: 0.8 });
      later(0.3, () => { if (!ok() || !alive(e)) return; const w = X.beast ? X.beast('dog', { pal: { base: 0x5a6068, belly: 0x8a9098 } }) : null; if (!w) return; const sm = glow({ c: 0x4a5a6a, e: 0xc8d8e8, I: 0.9, rim: 1.3, core: 0.2 }); w.traverse(o2 => { if (o2.isMesh) o2.material = sm; });
        const pp = P(), ang = Math.atan2(pp.x - e.x, pp.z - e.z), b = at(e.x, e.z, ang, -0.6); X.put(w, 0.8, (k, t) => { w.position.set(b.x, 0.3, b.z); w.rotation.y = ang; w.scale.setScalar(1.8 * s); fadeEn(sm, 0.8 * seg(t, 0, 0.2) * (1 - seg(k, 0.6, 1))); w.position.y = 0.3 + Math.sin(t * 12) * 0.05; });
        later(0.3, () => burst(e.x, eh(e), e.z, { n: 8, c: 0xffffff, c1: 0x6a7a8a, shape: 'shard', speed: 2.4, life: 0.35 })); });
    },
    fx: { puff: false }
  });

  RS.batch1 = Object.keys(SIG).length;
  RS.reg = () => {
    /* 特效總表的說明換成這件遺物自己的設計(04w3 先登記的是徽章版) */
    (typeof ARC_RELICS !== 'undefined' ? ARC_RELICS : []).forEach(d => {
      const S = SIG[d.id]; if (!S || S._reg) return; S._reg = 1;
      F.def('relic.' + d.id + '.get', '「' + d.name + '」' + (S.arrive === 'rise' ? '從地面長出' : S.arrive === 'form' ? '由光點聚成' : '從上方落下') + '本體造型,接著放一次它自己的演出:' + S.z, (g) => K.relicGain && K.relicGain(d.id, null));
      if (d.up) F.def('relic.' + d.id + '.peak', '「' + d.name + '」升到頂級:本體放大 1.25 倍、光柱與 Ⅲ,演出照它自己的(' + S.z + ')', (g) => { const R0 = g.ownedRelic(d.id); if (R0) K.relicGain(d.id, 2); });
      const hooks = Object.keys((typeof ArcRelicFx !== 'undefined' && ArcRelicFx[d.id]) || {}).filter(k => k !== 'init');
      hooks.concat(['direct']).forEach(h => F.def('relic.' + d.id + '.' + h, S.z, (g) => K.relicFire && K.relicFire(d.id, h)));
    });
  };
  RS.reg();
});
