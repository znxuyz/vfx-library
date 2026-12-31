/* ============================================
   地下城 · 特效 3.0 · 戰鬥狀態、命中回饋、場景、召喚物、流派機制與覺醒(特效庫 vfx-library 0.90 起)
   ────────────────────────────────────────────
   以前:怪被減速、暈眩、致盲、魅惑…只有身上顏色變一下(冰凍有藍色),持續傷害只有跳字;
   閃避、格擋、無敵、吸血、韌性恢復、傳送門、金幣掉落、召喚物出場都沒有專屬特效。

   新版(只改長相、不碰判定與數值):
   · 狀態掛在怪身上,狀態還在就一直在,結束就收:
       減速 腳下慢轉的藍灰水泥圈 + 往下掉的沙;暈眩 頭上三顆金星繞圈;潮濕 水滴往下滴 + 腳下水窪;
       虛弱 頭上往下的箭頭 + 灰煙;易傷 身上紅色裂紋準星;冰凍 冰晶殼 + 腳下霜,解凍時碎開;
       倒戈 粉紅愛心往上飄 + 粉紅腳圈;魅惑 頭上粉紅愛心繞圈;致盲 頭部一圈黑霧帶
   · 持續傷害:燃燒 火舌與火星;中毒 綠色泡泡;流血 紅色血滴往下掉;腐蝕 黃綠酸液滴 + 冒煙
   · 一次的:治療 綠十字、護盾 六角殼、格擋 六角碎片、閃避 殘影、無敵 金色光罩、吸血 紅色靈氣流回主角、
     擊退 塵土拖痕、打斷 ✕ 與碎片、韌性恢復 藍色護甲重新拼回、爆擊 金色星芒、主角受傷 紅色碎光、
     衝刺 地面塵土與風痕
   · 場景:過關 金色光柱與法陣、金幣 金環閃光、愛心 粉紅光、撿到東西 星點收進主角、進房間 主角腳下的抵達環、
     試煉開始 試煉法陣、地面危險區域 邊上一圈警示火星
   · 召喚物:分身 鏡面閃光、環繞物 光環、小水獺 水花泡泡
   · 流派:干支五行連擊 頭上出現這一下的五行字(木火土金水)、塔羅多段 頭上展開對應張數的牌、
     占星熱度 到 40 熱度一圈星火、滿 100 超新星環、易經成卦 八卦環、煉金引爆 煉金法陣、盧恩超擊破 大符文印、擊破 地面裂痕
   · 流派覺醒:點了那一階,對應的時刻多一個專屬小演出(例:超擊破 多一圈金色符文、八卦連環 成卦時連線到旁邊的怪)
   · 「減少閃光」「減少畫面晃動」:備戰 →「操作」分頁,記在這台裝置(不管新版或原本的特效都有用)。
     閃光壓到很淡、畫面晃動關掉;技能、預告圈、危險區域全部照樣顯示。
============================================ */
(function () {
  const G = typeof ArcGame !== 'undefined' ? ArcGame : null;
  if (!G) return;
  const F = typeof ArcFx3 !== 'undefined' ? ArcFx3 : null;
  if (typeof window === 'undefined') return;

  /* ═══════ 減少閃光 / 減少畫面晃動(一定裝,跟新版舊版無關) ═══════ */
  const CALM_KEY = 'arc_fx_calm';
  const calm = (() => { try { return JSON.parse(localStorage.getItem(CALM_KEY) || '{}') || {}; } catch (e) { return {}; } })();
  const saveCalm = () => { try { localStorage.setItem(CALM_KEY, JSON.stringify(calm)); } catch (e) { } };
  if (F) F.calm = calm;
  const calmTick = () => {
    if (calm.shake) { G.shake = 0; const U = typeof ArcVfx !== 'undefined' && ArcVfx.ultGL; if (U && U.sk) U.sk = 0; }
    if (calm.flash) { const U = typeof ArcVfx !== 'undefined' && ArcVfx.ultGL; if (U && U.flashK > 0.015) U.flashK = 0.015; }
  };
  const up0 = G.update;
  G.update = function () { calmTick(); const r = up0.apply(this, arguments); calmTick(); return r; };
  window.ArcFxCalm = {
    get: () => Object.assign({}, calm),
    set: (k, v) => { calm[k] = !!v; saveCalm(); const n = document.getElementById('arcCalmNote'); if (n) n.textContent = v ? (k === 'flash' ? '閃光已經壓淡。' : '畫面晃動已經關掉。') : '恢復原本的樣子。'; }
  };
  (function installRow() {
    if (typeof ArcLobby === 'undefined' || !ArcLobby.controlTab || ArcLobby.controlTab.__calm) return;
    const t0 = ArcLobby.controlTab;
    ArcLobby.controlTab = function () {
      const h = t0.apply(this, arguments);
      const sel = (k, a, b) => `<select id="arcCalm_${k}" onchange="ArcFxCalm.set('${k}', this.value === '1')">
            <option value="0" ${calm[k] ? '' : 'selected'}>${a}</option><option value="1" ${calm[k] ? 'selected' : ''}>${b}</option></select>`;
      const row = `<div class="arc-sound-row arc-calm-row"><label for="arcCalm_flash">閃光</label>${sel('flash', '正常', '減少閃光')}</div>
        <div class="arc-sound-row arc-calm-row"><label for="arcCalm_shake">畫面晃動</label>${sel('shake', '正常', '減少晃動')}</div>
        <p class="arc-home-sub" id="arcCalmNote">怕刺眼或容易頭暈可以選「減少」;技能、預告圈、危險區域都照樣看得到。</p>`;
      const i = h.lastIndexOf('<p class="arc-home-sub">');
      return i < 0 ? h : h.slice(0, i) + row + h.slice(i);
    };
    ArcLobby.controlTab.__calm = true;
  })();

})();

arcVfx2Defer(function () {
  const G = typeof ArcGame !== 'undefined' ? ArcGame : null;
  if (!G) return;
  const F = typeof ArcFx3 !== 'undefined' ? ArcFx3 : null;
  const X = typeof ArcDirector !== 'undefined' ? ArcDirector.X : null;
  if (!F || !F.on || !X || !F.K || typeof THREE === 'undefined') return;
  const K = F.K, V = ArcVfx, C = typeof ArcCombat !== 'undefined' ? ArcCombat : null, TAU = Math.PI * 2, R = Math.random;
  const eh = K.eh, safe = (tag, fn) => { try { fn(); } catch (er) { if (F.errs.length < 20) F.errs.push('world ' + tag + ': ' + ((er && er.message) || er)); } };
  const as = (id, fn) => F.as(id, () => { fn(); F.played(id); });
  const P = () => G.p;

  /* ═══════ 狀態:掛在怪身上,狀態結束就收 ═══════ */
  const stOn = (e, k) => e && e.st && e.st[k] && e.st[k].t > 0;
  const mat = (kind, o) => K.mat(kind, o);
  /* 一個跟著怪、狀態還在就一直在的物件 */
  function hold(e, k, obj, upd, o) {
    o = o || {};
    const it = K.follow(e, obj, 120, (kk, t, dt, it2) => {
      const on = o.on ? o.on() : stOn(e, k);
      if (!on) { if (it2._end == null) { it2._end = t; if (o.end) safe('end ' + k, () => o.end(obj)); } }
      const fade = it2._end != null ? Math.max(0, 1 - (t - it2._end) / (o.fadeOut || 0.25)) : Math.min(1, t / 0.15);
      if (it2._end != null && fade <= 0) { it2.t = it2.life + 1; return; }
      upd(t, fade, dt || 0.016);
    });
    return it;
  }
  const glowSprite = (c, s) => { const m = new THREE.SpriteMaterial({ map: V.tex ? V.tex('glow') : null, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 }); const sp = new THREE.Sprite(m); sp.scale.setScalar(s); return sp; };
  const fadeAll = (g, a) => g.traverse(o => { const m = o.material; if (!m) return; [].concat(m).forEach(q => { if (q.uniforms && q.uniforms.uA) q.uniforms.uA.value = a * (q.userData.a0 == null ? 1 : q.userData.a0); else { if (q.userData.a0 == null) q.userData.a0 = q.opacity; q.opacity = q.userData.a0 * a; q.transparent = true; } }); });

  const ST = {
    slow: (e) => {
      const g = new THREE.Group(), r = (e.r || 0.5) * 1.3;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.045, 6, 40), new THREE.MeshBasicMaterial({ color: 0x8aa8c8, transparent: true, opacity: 0.8, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; g.add(ring);
      const tick = []; for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.05), ring.material); const a = i / 6 * TAU; b.position.set(Math.sin(a) * r, 0.09, Math.cos(a) * r); b.rotation.y = a; g.add(b); tick.push(b); }
      let em = 0;
      return hold(e, 'slow', g, (t, f, dt) => { g.rotation.y = t * 0.6; fadeAll(g, f * 0.85); em -= dt; if (em <= 0 && f > 0.9) { em = 0.35; K.cells(e.x, eh(e) + 0.2, e.z, { cell: 'dot', c: 0xb8c8d8, c1: 0x607080, n: 2, speed: 0.3, up: -0.4, size: 0.1, grav: 4, jit: e.r || 0.5, life: 0.5 }); } });
    },
    stun: (e) => {
      const g = new THREE.Group(), m = mat('gold', { c: 0xffd040, e: 0xffe890 }), stars = [];
      for (let i = 0; i < 3; i++) { const s = X.G.star(5, 0.16, 0.07, 0.05, m); g.add(s); stars.push(s); }
      const y = eh(e) + (e.r || 0.5) + 0.45;
      return hold(e, 'stun', g, (t, f) => { stars.forEach((s, i) => { const a = t * 4 + i / 3 * TAU; s.position.set(Math.sin(a) * 0.45, y + Math.sin(t * 6 + i) * 0.05, Math.cos(a) * 0.45); s.rotation.y = t * 5; s.scale.setScalar(f); }); });
    },
    wet: (e) => {
      const g = new THREE.Group();
      const pud = new THREE.Mesh(new THREE.CircleGeometry((e.r || 0.5) * 1.3, 28), new THREE.MeshBasicMaterial({ color: 0x4aa0e0, transparent: true, opacity: 0.35, depthWrite: false }));
      pud.rotation.x = -Math.PI / 2; pud.position.y = 0.06; g.add(pud);
      let em = 0;
      return hold(e, 'wet', g, (t, f, dt) => { pud.material.opacity = 0.32 * f; pud.scale.setScalar(1 + Math.sin(t * 3) * 0.04); em -= dt; if (em <= 0 && f > 0.9) { em = 0.22; K.cells(e.x, eh(e) + 0.5, e.z, { cell: 'drop', c: 0xa0d8ff, c1: 0x4090d0, n: 1, speed: 0.2, up: -0.2, size: 0.16, grav: 9, jit: (e.r || 0.5) * 1.2, life: 0.45, spin: 0 }); } });
    },
    weaken: (e) => {
      const g = new THREE.Group(), y = eh(e) + (e.r || 0.5) + 0.5;
      const m = new THREE.MeshBasicMaterial({ color: 0xa098b0, transparent: true, opacity: 0.85, depthWrite: false });
      const sh = new THREE.Shape(); sh.moveTo(0, -0.22); sh.lineTo(0.18, 0); sh.lineTo(0.07, 0); sh.lineTo(0.07, 0.2); sh.lineTo(-0.07, 0.2); sh.lineTo(-0.07, 0); sh.lineTo(-0.18, 0); sh.closePath();
      const ar = new THREE.Mesh(new THREE.ShapeGeometry(sh), m); g.add(ar);
      let em = 0;
      return hold(e, 'weaken', g, (t, f, dt) => { ar.position.y = y - ((t * 0.6) % 0.3); const q = G.camera && G.camera.quaternion; if (q) ar.quaternion.copy(q); m.opacity = 0.85 * f; em -= dt; if (em <= 0 && f > 0.9) { em = 0.5; K.cells(e.x, eh(e), e.z, { cell: 'smoke', c: 0x8a8098, c1: 0x3a3440, n: 2, speed: 0.3, up: 0.5, size: 0.5, grav: -0.3, alpha: 0.4, life: 0.9 }); } });
    },
    vuln: (e) => {
      const g = new THREE.Group(), r = (e.r || 0.5) * 1.15, m = new THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
      const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.92, r, 36), m); g.add(ring);
      for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.06, r * 0.5), m); const a = i / 4 * TAU; b.position.set(Math.sin(a) * r, Math.cos(a) * r, 0); b.rotation.z = -a; g.add(b); }
      const y = eh(e);
      return hold(e, 'vuln', g, (t, f) => { g.position.y = y; const q = G.camera && G.camera.quaternion; if (q) g.quaternion.copy(q); g.rotateZ(t * 1.5); m.opacity = (0.55 + 0.35 * Math.sin(t * 8)) * f; });
    },
    freeze: (e) => {
      const g = new THREE.Group(), m = mat('ice', { c: 0xbfe8ff, e: 0xffffff }), r = e.r || 0.5, cs = [];
      const n = K.high() ? 9 : 6;
      for (let i = 0; i < n; i++) { const c = new THREE.Mesh(K.geo('crystal'), m); const a = i / n * TAU + R() * 0.4; c.position.set(Math.sin(a) * r * 0.8, 0.25 + R() * r * 1.2, Math.cos(a) * r * 0.8); c.rotation.set((R() - 0.5) * 0.9, a, (R() - 0.5) * 0.9 + Math.sin(a) * 0.5); c.scale.setScalar(r * (0.5 + R() * 0.5)); g.add(c); cs.push(c); }
      if (!K.low()) K.decal(e.x, e.z, r * 1.6, 1, { c: 0x9ad8ff, e: 0xffffff, d: 0x204060, life: 2.5, I: 0.8, hold: 0.8 });
      return hold(e, 'freeze', g, (t, f) => { cs.forEach(c => c.scale.setScalar(Math.max(0.001, r * 0.8 * Math.min(1, t / 0.2)))); }, {
        end: () => { as('status.freeze', () => { K.burst(e.x, eh(e), e.z, { c: 0xf0fcff, c1: 0x7ac8ff, shape: 'shard', n: 16, speed: 3.6, life: 0.55, I: 1.6, grav: 6 }); K.frags(e.x, eh(e), e.z, { n: 5, k: 'crystal', m: 'ice', mo: { c: 0xbfe8ff, e: 0xffffff }, up: 3, speed: 2.5, s: 0.16, life: 0.9 }); }); },
        fadeOut: 0.05
      });
    },
    turn: (e) => {
      const g = new THREE.Group(), r = (e.r || 0.5) * 1.25;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 6, 40), new THREE.MeshBasicMaterial({ color: 0xff7ab8, transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.09; g.add(ring);
      let em = 0;
      return hold(e, 'turn', g, (t, f, dt) => { ring.material.opacity = 0.8 * f; em -= dt; if (em <= 0 && f > 0.9) { em = 0.4; K.cells(e.x, eh(e) + 0.4, e.z, { cell: 'heart', c: 0xffb0d8, c1: 0xff5aa0, n: 1, speed: 0.3, up: 1.4, size: 0.28, grav: -0.8, life: 0.9, add: true }); } });
    },
    charm: (e) => {
      const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xff7ab8, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }), hs = [];
      for (let i = 0; i < 3; i++) { const h = X.G.heart(0.13, 0.04, m); g.add(h); hs.push(h); }
      const y = eh(e) + (e.r || 0.5) + 0.45;
      return hold(e, 'charm', g, (t, f) => { hs.forEach((h, i) => { const a = -t * 3 + i / 3 * TAU; h.position.set(Math.sin(a) * 0.42, y + Math.sin(t * 5 + i * 2) * 0.06, Math.cos(a) * 0.42); h.rotation.y = a; h.scale.setScalar(f * (1 + 0.15 * Math.sin(t * 9 + i))); }); });
    },
    blind: (e) => {
      const g = new THREE.Group(), y = eh(e) + (e.r || 0.5) * 0.5;
      const band = new THREE.Mesh(new THREE.TorusGeometry((e.r || 0.5) * 0.95, 0.12, 8, 32), new THREE.MeshBasicMaterial({ color: 0x18121e, transparent: true, opacity: 0.75, depthWrite: false }));
      band.rotation.x = Math.PI / 2; band.position.y = y; g.add(band);
      let em = 0;
      return hold(e, 'blind', g, (t, f, dt) => { band.material.opacity = 0.7 * f; band.rotation.z = t * 1.2; em -= dt; if (em <= 0 && f > 0.9) { em = 0.3; K.cells(e.x, y, e.z, { cell: 'smoke', c: 0x40384a, c1: 0x100c14, n: 2, speed: 0.5, up: 0.3, size: 0.45, grav: -0.1, alpha: 0.5, life: 0.7, jit: 0.4 }); } });
    }
  };
  const STZ = { slow: '減速', stun: '暈眩', wet: '潮濕', weaken: '虛弱', vuln: '易傷', freeze: '冰凍', turn: '倒戈(魅惑)', charm: '魅惑發呆', blind: '致盲' };
  const DOT = {
    burn: (e, n) => { K.cells(e.x, eh(e), e.z, { cell: 'flame', c: 0xffd070, c1: 0xff4010, n: 1 + Math.min(2, n >> 2), speed: 0.4, up: 1.6, size: 0.4, grav: -1.6, jit: (e.r || 0.5), life: 0.5, add: true }); K.burst(e.x, eh(e), e.z, { c: 0xffd8a0, c1: 0xff5020, shape: 'ember', n: 3, speed: 1.2, life: 0.6, grav: -2, I: 1.6, size: 0.05 }); },
    poison: (e, n) => { K.burst(e.x, eh(e) - 0.1, e.z, { c: 0xd8ffb0, c1: 0x50c030, shape: 'bubble', n: 2 + Math.min(3, n >> 2), speed: 0.6, life: 0.8, grav: -1.2, I: 1.2, size: 0.07 }); },
    bleed: (e, n) => { K.cells(e.x, eh(e), e.z, { cell: 'drop', c: 0xff5a5a, c1: 0x8a0a14, n: 1 + Math.min(2, n >> 2), speed: 0.5, up: 0.4, size: 0.16, grav: 9, jit: (e.r || 0.5) * 0.8, life: 0.5, spin: 0 }); },
    corrode: (e, n) => { K.cells(e.x, eh(e) + 0.2, e.z, { cell: 'drop', c: 0xeaff60, c1: 0x7a9a10, n: 1, speed: 0.2, up: -0.2, size: 0.15, grav: 8, jit: (e.r || 0.5), life: 0.5, spin: 0 }); K.cells(e.x, 0.25, e.z, { cell: 'smoke', c: 0xd0e080, c1: 0x506010, n: 1, speed: 0.3, up: 0.8, size: 0.45, grav: -0.3, alpha: 0.4, life: 0.8, jit: (e.r || 0.5) }); }
  };
  const DOTZ = { burn: '燃燒', poison: '中毒', bleed: '流血', corrode: '腐蝕' };

  const shown = new WeakMap();
  let scanT = 0, dotT = 0, prev = { invuln: 0, heat: 0, gz: 0 };
  const near = () => { const p = P(); if (!p || !G.enemies) return []; const L = G.enemies.filter(e => e.hp > 0 && !(e.spawn > 0) && Math.hypot(e.x - p.x, e.z - p.z) < 17); return L.length > 14 ? L.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 14) : L; };
  function scan() {
    const L = near(), cap = K.low() ? 4 : K.high() ? 14 : 8;
    let used = 0;
    for (const e of L) {
      let s = shown.get(e); if (!s) { s = {}; shown.set(e, s); }
      for (const k in ST) {
        if (stOn(e, k)) {
          if ((!s[k] || s[k].t > s[k].life) && used < cap) safe('st ' + k, () => F.as('status.' + k, () => { s[k] = ST[k](e); if (s[k]) F.played('status.' + k); }));
          used++;
        }
      }
      /* 韌性恢復:擊破結束、韌性條回滿那一下 */
      const T = e.tough;
      if (T) { if (T.broken) s._brk = true; else if (s._brk) { s._brk = false; safe('tough', () => as('status.toughRecover', () => toughBack(e))); } }
    }
  }
  function dots() {
    for (const e of near()) {
      if (!e.dot) continue;
      for (const tp in DOT) { const d = e.dot[tp]; if (d && d.n > 0 && d.t > 0 && K.budget(1)) safe('dot ' + tp, () => as('status.dot.' + tp, () => DOT[tp](e, d.n))); }
    }
  }
  function toughBack(e) {
    const r = (e.r || 0.5) * 1.4;
    K.gather(e.x, eh(e), e.z, r * 1.6, { c: 0xe0f0ff, c1: 0x5a90ff, shape: 'shard', n: 14, life: 0.4, I: 1.4 });
    X.later(0.35, () => { if (!K.alive(e)) return; K.shell(e, { c: 0x5a90ff, e: 0xe0f0ff, I: 0.9, k: 1.9, life: 0.6, band: 0.5, ns: 6 }); K.ring(e.x, e.z, r * 1.4, { c: 0x5a90ff, e: 0xffffff, I: 1.2 }); });
  }

  /* 每格:狀態、持續傷害、無敵、熱度、干支連擊 */
  const up1 = G.update;
  G.update = function (dt) {
    const r = up1.apply(this, arguments);
    if (!F.on) return r;
    try {
      const t = K.now();
      if (t - scanT > 0.1 || t < scanT) { scanT = t; safe('scan', scan); }
      if (t - dotT > 0.3 || t < dotT) { dotT = t; safe('dots', dots); }
      const p = P();
      if (p) {
        if (p.invuln > 0 && !(prev.invuln > 0)) safe('inv', () => as('status.invuln', () => K.shell(p, { c: 0xffd060, e: 0xfff8e0, I: 0.8, k: 2.4, life: Math.min(6, p.invuln + 0.2), band: 0.6, ns: 4, hold: 0.9, pulse: 6, upd: (k2, t2, s) => { if (!(G.p && G.p.invuln > 0) && t2 > 0.3) s.visible = false; } })));
        prev.invuln = p.invuln;
      }
      if (C && typeof C.heat === 'number' && G.opt && G.opt.school === 'astro') {
        const h = C.heat;
        if (h >= 40 && prev.heat < 40) safe('heat40', () => as('school.astro.heat', () => { K.ring(p.x, p.z, 1.6, { c: 0xff9a40, e: 0xffe0a0, I: 1.3 }); K.rise(p.x, p.z, 1.2, { c: 0xffe0a0, c1: 0xff7020, shape: 'ember', n: 14, up: 2 }); awake('w_astro1', p); }));
        prev.heat = h;
      }
      const gz = G._gzChain || 0;
      if (gz > prev.gz && G.opt && G.opt.school === 'ganzhi' && p && K.th('gz', 0.25)) safe('gz', () => as('school.ganzhi.chain', () => gzStep(p, gz)));
      if (gz > 0 && gz < prev.gz && G._gzKeep && p) awake('w_ganzhi3', p);
      prev.gz = gz;
    } catch (er) { if (F.errs.length < 20) F.errs.push('world tick: ' + ((er && er.message) || er)); }
    return r;
  };
  const WX = { wood: ['木', 0x5ac060], fire: ['火', 0xff6030], earth: ['土', 0xc89a50], metal: ['金', 0xe8e0c0], water: ['水', 0x4aa0ff] };
  function gzStep(p, n) {
    const w = WX[G._gzLast] || WX.earth;
    K.glyph(w[0], p.x, 2.6, p.z, { c: w[1], e: 0xffffff, s: 0.75, life: 0.7, rise: 0.5, I: 1.5 });
    if (!K.low()) K.ring(p.x, p.z, 1 + Math.min(1.6, n * 0.06), { c: w[1], e: 0xffffff, I: 0.9, w: 0.04, life: 0.4 });
    if (n >= 10 && n - 1 < 10) awake('w_ganzhi2', p);
    if (G.stat && G.stat('T_ganzhi_Chain')) awake('w_ganzhi1', p, true);
    if (G.stat && G.stat('T_ganzhi_Window')) awake('w_ganzhi0', p, true);
  }

  /* ═══════ 流派覺醒:點了那一階,在對應的時刻多一個小演出 ═══════ */
  const AWK = {}, AWN = {};
  (typeof ARC_SCHOOL_TALENTS !== 'undefined' ? ARC_SCHOOL_TALENTS : []).forEach(n => { AWK[n.id] = Object.keys(n.mod || {})[0]; AWN[n.id] = n; });
  const SCH = { rune: [0x5ab8ff, 'ᛊ'], tarot: [0xd8a0ff, '✦'], iching: [0x8ee0b0, '☯'], astro: [0xff9a40, '★'], ganzhi: [0xffa860, '卍'], alchemy: [0x9cff7a, '☿'] };
  function awake(id, at, quiet, force) {
    const k = AWK[id], n = AWN[id]; if (!k || !n || (!force && (!G.stat || !G.stat(k)))) return;
    if (!force && !K.th('awk' + id, quiet ? 2 : 0.6)) return;
    const s = SCH[n.school] || [0xffffff, '✦'], x = at.x, z = at.z;
    F.as('wake.' + id, () => {
      if (!quiet) { K.stamp(s[1], x, z, 0.9, { c: s[0], e: 0xffffff, life: 0.9, I: 1.2 }); K.burst(x, 1.2, z, { c: 0xffffff, c1: s[0], shape: 'star', n: 8, speed: 2.4, life: 0.45, I: 1.8, size: 0.09 }); }
      else K.rise(x, z, 0.9, { c: 0xffffff, c1: s[0], shape: 'dot', n: 6, up: 1.4, size: 0.05 });
      F.played('wake.' + id);
    });
  }
  /* 進房間:點了覺醒的流派,腳下亮一次流派印 + 頭上幾顆覺醒星(幾階就幾顆) */
  function roomAwake() {
    const p = P(), sc = G.opt && G.opt.school; if (!p || !sc || typeof ArcMeta === 'undefined' || !ArcMeta.awakenLv) return;
    let lv = 0; try { lv = ArcMeta.awakenLv(); } catch (e) { }
    if (!lv) return;
    const s = SCH[sc] || [0xffffff, '✦'];
    F.as('wake.room', () => {
      K.circle(p.x, p.z, 1.6, { c: s[0], e: 0xffffff, n: 6, k: 2, rings: 2, runes: { rune: 'ᚠᚢᚦᚨᚱᚲᚷᚹ', tarot: 'ⅠⅡⅢⅣⅤⅥⅦⅧ', iching: '☰☱☲☳☴☵☶☷', astro: '♈♉♊♋♌♍♎♏', ganzhi: '甲乙丙丁戊己庚辛', alchemy: '☿♀♁♂♃♄☉☽' }[sc], life: 1.4, I: 0.9, spin: 1 });
      for (let i = 0; i < Math.min(4, lv); i++) X.later(0.15 + i * 0.12, () => { const pp = G.p || p, a = (i - (Math.min(4, lv) - 1) / 2) * 0.5; K.glyph('★', pp.x + Math.sin(a) * 0.8, 2.4 + Math.cos(a) * 0.2, pp.z, { c: s[0], e: 0xffffff, s: 0.4, life: 1, rise: 0.3, I: 1.6 }); });
      ARC_SCHOOL_TALENTS.filter(n => n.school === sc && n.tier < lv).forEach(n => { if (n.id === 'w_astro0') awake('w_astro0', p, true); });
      F.played('wake.room');
    });
  }

  /* ═══════ 一次的狀態與命中回饋 ═══════ */
  const wrap = (obj, k, fn, pre) => { const f = obj && obj[k]; if (typeof f !== 'function') return; obj[k] = function () { let s0; try { if (pre) s0 = pre.apply(this, arguments); } catch (er) { } const r = f.apply(this, arguments); if (F.on) safe(k, () => fn.call(this, arguments, r, s0)); return r; }; };
  let inDmg = null;
  const steal = (e) => as('status.lifesteal', () => { X.toHero(e.x, eh(e), e.z, { n: K.low() ? 3 : 6, c: 0xe01838, e: 0xffc0c8, I: 1.7, w: 0.11, jit: 0.6, spread: 0.16, dur: 0.42 }); K.burst(e.x, eh(e), e.z, { c: 0xffb0b0, c1: 0xb00820, shape: 'dot', n: 8, speed: 2, life: 0.4, I: 1.5, size: 0.12, grav: 5 }); X.later(0.45, () => { const pp = G.p; if (pp) K.ring(pp.x, pp.z, 0.9, { c: 0xff4060, e: 0xffd8e0, I: 1.1, w: 0.05, life: 0.35 }); }); });
  wrap(G, 'heal', (a, r, s0) => {
    const p = P(); if (!p || !(p.hp > s0)) return;
    if (inDmg && K.alive(inDmg) && K.th('steal', 0.4)) { steal(inDmg); return; }
    if (!K.th('heal', 0.5)) return;
    as('status.heal', () => { K.glyph('✚', p.x, 2.3, p.z, { c: 0x5ae080, e: 0xe8ffe8, s: 0.55, life: 0.8, rise: 0.5, I: 1.5 }); K.cells(p.x, 0.6, p.z, { cell: 'leaf', c: 0xa8ffb0, c1: 0x40b050, n: 5, speed: 0.8, up: 1.8, size: 0.25, grav: -0.8, jit: 0.7, life: 1 }); K.ring(p.x, p.z, 1, { c: 0x5ae080, e: 0xe8ffe8, I: 1, w: 0.04 }); });
  }, function () { return G.p ? G.p.hp : 0; });
  wrap(G, 'addShield', (a, r, s0) => { const p = P(); if (!p || !(p.shield > s0) || !K.th('shield', 0.6)) return; as('status.shield', () => K.shell(p, { c: 0x6ab8ff, e: 0xd8ecff, I: 0.6, k: 2.2, life: 0.7, band: 0.5, ns: 7 })); }, function () { return G.p ? G.p.shield : 0; });
  const dmg0 = G.damage;
  G.damage = function (e, amt, o) { const prevD = inDmg; inDmg = e; try { return dmg0.apply(this, arguments); } finally { inDmg = prevD; } };
  /* 受傷 / 閃避 / 格擋 */
  const hurt0 = G.hurt;
  G.hurt = function (amt, o) {
    const p = this.p, hp0 = p ? p.hp : 0, sh0 = p ? p.shield : 0, ifr = p && (p.iframe > 0) && !(p.invuln > 0);
    const r = hurt0.apply(this, arguments);
    safe('hurt', () => {
      if (!p || !(amt > 0) || !F.on) return;
      if (ifr && p.hp === hp0 && p.shield === sh0) { if (K.th('dodge', 0.5)) as('hit.dodge', () => { K.cells(p.x, 0.9, p.z, { cell: 'wisp', c: 0xe8f0ff, c1: 0x8aa0d0, n: 3, speed: 1.4, up: 0.2, size: 0.6, grav: 0, alpha: 0.6, life: 0.4, add: true }); K.glyph('閃', p.x, 2.4, p.z, { c: 0xc0d8ff, e: 0xffffff, s: 0.45, life: 0.55, rise: 0.3 }); }); return; }
      if (sh0 > 0 && p.shield < sh0 && p.hp === hp0) { if (K.th('block', 0.3)) as('hit.block', () => { K.burst(p.x, 1, p.z, { c: 0xe8f6ff, c1: 0x6ab8ff, shape: 'shard', n: 10, speed: 3, life: 0.4, I: 1.6 }); K.shell(p, { c: 0x6ab8ff, e: 0xd8ecff, I: 0.55, k: 2, life: 0.35, band: 0.7, ns: 7 }); }); return; }
      if (p.hp < hp0 && K.th('phurt', 0.25)) as('hit.player', () => { K.burst(p.x, 1, p.z, { c: 0xffb0a0, c1: 0xff3020, shape: 'shard', n: 8, speed: 3.2, life: 0.35, I: 1.4, grav: 4 }); if (!K.low()) K.ring(p.x, p.z, 1, { c: 0xff4030, e: 0xffd0c0, I: 0.9, w: 0.05, life: 0.3 }); });
    });
    return r;
  };
  /* 爆擊:金色星芒(每 0.12 秒最多一次) */
  wrap(G, 'damage', (a, r) => { const e = a[0], o = a[2] || {}; if (!o.crit || !(r > 0) || !e || !K.th('crit', 0.12)) return; as('hit.crit', () => { K.burst(e.x, eh(e), e.z, { c: 0xfff6c0, c1: 0xffb020, shape: 'star', n: 7, speed: 3.4, life: 0.35, I: 2, size: 0.1 }); awake('w_tarot1', e, true); awake('w_tarot3', e, true); }); });
  wrap(G, 'knock', (a) => { const e = a[0]; if (!e || !K.th('kn' + (e.id || ''), 0.2)) return; as('status.knock', () => { K.cells(e.x, 0.2, e.z, { cell: 'smoke', c: 0xc8b8a0, c1: 0x5a4a38, n: 4, speed: 1.2, up: 0.4, size: 0.5, grav: -0.2, alpha: 0.5, life: 0.6, a: (a[1] || 0) + Math.PI, spread: 0.8 }); }); });
  wrap(G, 'dash', () => { const p = P(); if (!p || !K.th('dash', 0.2)) return; as('hit.dash', () => { K.cells(p.x, 0.2, p.z, { cell: 'smoke', c: 0xd8d0c0, c1: 0x605848, n: 4, speed: 1.5, up: 0.3, size: 0.55, grav: -0.2, alpha: 0.45, life: 0.5 }); K.burst(p.x, 0.6, p.z, { c: 0xffffff, c1: 0xa0c0ff, shape: 'spark', n: 8, speed: 4, el: 0, life: 0.25, I: 1.4, stretch: 2 }); }); });
  if (C) {
    wrap(C, 'interrupt', (a) => { const e = a[1]; if (!e) return; as('status.interrupt', () => { K.glyph('✕', e.x, eh(e) + 0.9, e.z, { c: 0xff6040, e: 0xffffff, s: 0.6, life: 0.6, rise: 0.3, I: 1.8 }); K.burst(e.x, eh(e), e.z, { c: 0xffe0d0, c1: 0xff6040, shape: 'shard', n: 10, speed: 3.4, life: 0.4, I: 1.6 }); }); });
    wrap(C, 'breakEnemy', (a) => { const e = a[1]; if (!e) return; as('status.break', () => { if (!K.low()) K.decal(e.x, e.z, (e.r || 0.5) * 2, 0, { c: 0x8a7a6a, e: 0xffd0a0, d: 0x100804, life: 2, I: 0.6, hold: 0.7 }); K.frags(e.x, eh(e), e.z, { n: 6, k: 'plate', m: 'stone', mo: { c: 0x8a96a8, e: 0xd0e0ff }, up: 3, speed: 3, s: 0.18, life: 1 }); }); awake('w_rune0', e); if (G.stat && G.stat('T_rune_Break')) F.as('wake.w_rune3', () => { const p = P(); if (!p) return; for (let i = 0; i < 4; i++) X.later(i * 0.06, () => { const pp = G.p; if (pp) K.pt({ x: e.x, y: eh(e), z: e.z, vx: (pp.x - e.x) / 0.45, vy: 2, vz: (pp.z - e.z) / 0.45, life: 0.45, c: 0xa0e0ff, c1: 0x3a80ff, I: 1.8, size: 0.1, shape: 'spark', grav: 9 }); }); F.played('wake.w_rune3'); }); });
    wrap(C, 'explodeHex', (a, r) => { const e = a[1]; if (!e || !(r > 0)) return; as('school.iching.hex', () => { K.circle(e.x, e.z, (e.r || 0.5) * 2.6, { c: 0x8ee0b0, e: 0xffffff, n: 8, k: 2, rings: 2, runes: '☰☱☲☳☴☵☶☷', life: 0.9, I: 1.1, spin: 2 }); }); awake('w_iching1', e); if (G.stat && G.stat('T_iching_Chain')) F.as('wake.w_iching3', () => { near().filter(o => o !== e && Math.hypot(o.x - e.x, o.z - e.z) < 3).slice(0, 4).forEach(o => X.bolt && X.bolt(new THREE.Vector3(e.x, eh(e), e.z), new THREE.Vector3(o.x, eh(o), o.z), { c: 0x8ee0b0, core: 0xffffff, w: 0.04, life: 0.3, branches: 0 })); F.played('wake.w_iching3'); }); });
    wrap(C, 'passYao', (a) => { awake('w_iching2', a[1] || P()); });
    wrap(C, 'touchYao', (a) => { if (G.stat && G.stat('T_iching_Time') && a[1]) awake('w_iching0', a[1], true); });
    wrap(C, 'detonate', (a, r, kinds) => { const e = a[1]; if (!e || !kinds) return; as('school.alchemy.detonate', () => { K.circle(e.x, e.z, (e.r || 0.5) * 2.4, { c: 0x9cff7a, e: 0xf0ffe8, n: 6, k: 2, rings: 2, runes: '☿♀♁♂♃♄☉☽', life: 0.8, I: 1.1, spin: -2 }); K.burst(e.x, eh(e), e.z, { c: 0xf0ffe0, c1: 0x60d040, shape: 'bubble', n: 12, speed: 3, life: 0.6, I: 1.4 }); }); awake('w_alchemy1', e); if (G.stat && G.stat('T_alch_Spread')) awake('w_alchemy2', e, true); if (G.stat && G.stat('T_alch_Stone') && kinds >= 2) awake('w_alchemy3', e); }, (g, e, types) => (e && e.dot ? (types || []).filter(k => e.dot[k] && e.dot[k].n).length : 0));   /* 回傳值是「有沒有打倒」,不是「有沒有引爆」; 引爆後疊層就清掉了,要在引爆前數有幾種 */
    /* 超新星:熱度在出牌那一下加到 100 就立刻歸零(或變 40),每格看一次熱度永遠看不到 100 —— 1.0 起直接看出牌那一下 */
    wrap(C, 'astroCast', (a, r, nova) => { const p = P(); if (!nova || !p) return; as('school.astro.heat', () => { K.ring(p.x, p.z, 3.2, { c: 0xffd060, e: 0xffffff, I: 1.6, w: 0.09, life: 0.6 }); K.circle(p.x, p.z, 2.4, { c: 0xff9a40, e: 0xfff0c0, n: 12, k: 2, rings: 2, runes: '♈♉♊♋♌♍♎♏♐♑♒♓', life: 1.1, I: 1.1, spin: 1.6 }); }); X.later(0.55, () => { const q = P(); if (q) awake('w_astro2', q); }); X.later(1.1, () => { const q = P(); if (q) awake('w_astro3', q); }); }, function (g, cx) { return Math.min(100, C.heat + (G.time >= C.heatLock ? ({ single: 10, combo: 20, ult: 35 }[cx && cx.kind] || 10) : 0)) >= 100; });
    wrap(C, 'addDot', (a) => { if (G.stat && G.stat('T_alch_Slow') && a[1]) awake('w_alchemy0', a[1], true); });
    wrap(C, 'tarotRoll', (a, r) => { const p = P(); if (!p || !r || !(r.n > 1) || !K.th('tarot', 0.3)) return; as('school.tarot.multi', () => { const n = Math.min(7, r.n); for (let i = 0; i < n; i++) X.later(i * 0.05, () => { const pp = G.p || p, ang = (i - (n - 1) / 2) * 0.35; K.glyph('ⅠⅡⅢⅣⅤⅥⅦ'[i], pp.x + Math.sin(ang) * 0.9, 2.3 + Math.cos(ang) * 0.3, pp.z, { c: 0xd8a0ff, e: 0xffffff, s: 0.45, life: 0.6, rise: 0.2, I: 1.4 }); }); }); if (G.stat && G.stat('T_tarot_Extra')) awake('w_tarot0', p, true); if (a[1] && a[1].kind === 'ult') awake('w_tarot2', p); });
  }
  /* 超擊破(盧恩):地上燒一個大符文 */
  wrap(G, 'damage', (a, r) => { const o = a[2] || {}, e = a[0]; if (!(o.src === 'super' || o._super) || !e || !K.th('super', 0.2)) return; as('school.rune.superBreak', () => { K.stamp('ᛊ', e.x, e.z, (e.r || 0.5) * 2.4, { c: 0x5ab8ff, e: 0xffffff, life: 1.2, I: 1.3 }); K.ring(e.x, e.z, (e.r || 0.5) * 3, { c: 0x5ab8ff, e: 0xffffff, I: 1.4 }); }); awake('w_rune2', e); });

  /* ═══════ 場景 ═══════ */
  wrap(G, 'floorCleared', () => { const p = P(); if (!p) return; as('env.portal', () => { if (K.budget(1)) X.pillar(p.x, p.z, 0.6, 8, { c: 0xffc040, e: 0xffe8b0, I: 0.4, life: 1.6, grow: 0.4, top: 0.7, core: 0.05 }); K.circle(p.x, p.z, 2.6, { c: 0xffd060, e: 0xffe8b0, n: 10, k: 3, rings: 3, runes: '通關前往下一層', life: 2, I: 0.8, spin: 0.7 }); K.rise(p.x, p.z, 3, { c: 0xffffff, c1: 0xffd060, shape: 'star', n: 30, up: 2.4, life: 1.6, size: 0.08 }); }); });
  wrap(G, 'dropGold', (a) => { if (!K.th('gold', 0.15)) return; as('env.gold', () => K.burst(a[0], 0.5, a[1], { c: 0xfff0a0, c1: 0xe0a020, shape: 'ring', n: 6, speed: 2, life: 0.5, I: 1.6, grav: 5, size: 0.08 })); });
  wrap(G, 'dropHeart', (a) => { as('env.heart', () => { K.cells(a[0], 0.6, a[1], { cell: 'heart', c: 0xffb0c8, c1: 0xff4a7a, n: 3, speed: 0.8, up: 1.6, size: 0.3, grav: -0.5, life: 0.8, add: true }); K.ring(a[0], a[1], 0.8, { c: 0xff7aa0, e: 0xffffff, I: 1 }); }); });
  /* 撿到:那個東西不見的那一下,星點收進主角 */
  const up2 = G.update;
  G.update = function () {
    const before = Array.isArray(this.pickups) ? this.pickups.slice() : null;
    const r = up2.apply(this, arguments);
    if (F.on && before && this.pickups && this.pickups.length < before.length) safe('picked', () => {
      const gone = before.filter(o => this.pickups.indexOf(o) < 0), p = this.p;
      gone.slice(0, 3).forEach(o => { if (!p || Math.hypot(o.x - p.x, o.z - p.z) > 3 || !K.th('pk', 0.08)) return; as('env.pickup', () => { const c = o.kind === 'heart' ? 0xff7aa0 : o.kind === 'gold' ? 0xffd060 : 0x8ae0ff; K.burst(o.x, 0.6, o.z, { c: 0xffffff, c1: c, shape: 'star', n: 6, speed: 2, life: 0.35, I: 1.8, size: 0.07 }); }); });
    });
    return r;
  };
  wrap(G, 'enterRoom', () => { const p = P(); if (!p) return; X.later(0.2, () => { const pp = G.p; if (!pp) return; as('env.room', () => { K.ring(pp.x, pp.z, 1.8, { c: 0xb8c8ff, e: 0xffffff, I: 1, w: 0.05, life: 0.6 }); K.rise(pp.x, pp.z, 1.4, { c: 0xffffff, c1: 0x9ab0ff, shape: 'dot', n: 12, up: 1.6, size: 0.05 }); }); roomAwake(); }); });
  wrap(G, 'startTrial', () => { const p = P(); if (!p) return; as('env.trial', () => { K.circle(p.x, p.z, 3, { c: 0xd8b0ff, e: 0xffffff, n: 8, k: 3, rings: 2, runes: '試煉開始堅持到底', life: 1.8, I: 1, spin: -0.8 }); K.glyph('試', p.x, 2.8, p.z, { c: 0xd8b0ff, e: 0xffffff, s: 1, life: 1.2, rise: 0.5, I: 1.6 }); }); });
  wrap(G, 'hazard', (a) => { if (K.low() || !K.th('hz', 0.3)) return; const x = a[0], z = a[1], r = a[2] || 1; as('env.hazard', () => { const n = K.high() ? 10 : 6; for (let i = 0; i < n; i++) { const an = i / n * TAU; K.burst(x + Math.sin(an) * r, 0.15, z + Math.cos(an) * r, { c: 0xffd0a0, c1: 0xff5030, shape: 'spark', n: 1, speed: 0.6, life: 0.4, I: 1.4, grav: -2, size: 0.05 }); } }); });

  /* ═══════ 召喚物 ═══════ */
  wrap(G, 'decoy', (a, r) => { const d = r && r.x != null ? r : (G.decoys && G.decoys[G.decoys.length - 1]); if (!d) return; as('summon.decoy', () => { K.burst(d.x, 1, d.z, { c: 0xffffff, c1: 0x9ab0ff, shape: 'shard', n: 12, speed: 2.6, life: 0.45, I: 1.6 }); K.circle(d.x, d.z, 1.2, { c: 0x9ab0ff, e: 0xffffff, n: 6, k: 2, runes: 'ᛗᛗᛗᛗᛗᛗ', life: 0.9, I: 1, spin: 1.5 }); }); });
  wrap(G, 'orbitAdd', () => { const p = P(); if (!p || !K.th('orbit', 0.4)) return; as('summon.orbit', () => { if (X.orbits && !K.low()) X.orbits(p.x, 1, p.z, { n: 1, r: 1.3, c: 0xffd060, e: 0xffffff, life: 0.8, I: 1.4 }); K.ring(p.x, p.z, 1.3, { c: 0xffd060, e: 0xffffff, I: 1, w: 0.04 }); }); });
  /* 小水獺(同伴):每次出手,主角身邊冒水花、打到的怪身上一圈水環 */
  const ua0 = G.updateAlly;
  if (typeof ua0 === 'function') G.updateAlly = function () {
    const A = this.fmod && this.fmod.ally, cd0 = A ? A.cd : null;
    const r = ua0.apply(this, arguments);
    safe('ally', () => { if (!F.on || !A || !(A.cd === 2 && cd0 !== 2)) return; const p = this.p, e = this.nearest ? this.nearest(p.x, p.z, 14) : null; as('summon.ally', () => { K.burst(p.x + 0.6, 0.5, p.z, { c: 0xe0f4ff, c1: 0x4aa0e0, shape: 'bubble', n: 10, speed: 1.8, life: 0.6, I: 1.3, grav: -1 }); if (e) { K.ring(e.x, e.z, (e.r || 0.5) * 1.8, { c: 0x4aa0e0, e: 0xffffff, I: 1.1 }); K.cells(e.x, eh(e), e.z, { cell: 'drop', c: 0xc0e8ff, c1: 0x3a90d0, n: 5, speed: 2, up: 2, size: 0.16, grav: 9, life: 0.6, spin: 0 }); } }); });
    return r;
  };

  /* ═══════ 登記 ═══════ */
  const D = (id, z, fn) => F.def(id, z, fn);
  Object.keys(STZ).forEach(k => D('status.' + k, STZ[k] + ':' + {
    slow: '腳下慢轉的藍灰圈(六道刻痕)+ 往下掉的沙粒,狀態還在就一直在', stun: '頭上三顆實體金星繞圈', wet: '腳下水窪 + 水滴一直往下滴',
    weaken: '頭上往下沉的箭頭 + 灰煙', vuln: '身上紅色準星(四道刻線)一閃一閃慢轉', freeze: '一圈實體冰晶包住 + 腳下霜,解凍時冰晶碎開',
    turn: '粉紅腳圈 + 愛心往上飄', charm: '頭上三顆粉紅愛心繞圈', blind: '頭部一圈黑霧帶 + 黑煙'
  }[k]));
  Object.keys(DOTZ).forEach(k => D('status.dot.' + k, DOTZ[k] + ':' + { burn: '火舌 + 往上飄的火星(層數越多越旺)', poison: '綠色毒泡泡往上冒', bleed: '紅色血滴往下掉', corrode: '黃綠酸液往下滴 + 腳下冒煙' }[k]));
  D('status.heal', '治療:頭上綠十字 + 葉子往上飄 + 綠環');
  D('status.shield', '護盾:六角能量殼包住主角');
  D('status.invuln', '無敵:金色光罩,無敵結束就收');
  D('status.lifesteal', '吸血:紅色血光從被打的怪流回主角', (g) => { const e = near()[0]; if (e) steal(e); });
  D('status.knock', '擊退:往反方向噴的塵土');
  D('status.interrupt', '打斷:頭上紅色 ✕ + 碎片');
  D('status.toughRecover', '韌性恢復:藍色碎片往怪身上聚,再拼回一層藍色護甲');
  D('status.break', '擊破:04 的擊破特效 + 地面裂痕 + 甲片崩落');
  D('hit.crit', '爆擊:金色星芒');
  D('hit.player', '主角受傷:紅色碎光 + 紅環');
  D('hit.dash', '衝刺:腳下塵土 + 風痕');
  D('hit.dodge', '閃避:殘影 + 頭上「閃」');
  D('hit.block', '格擋:護盾吸收那一下,六角殼一閃 + 碎片');
  D('env.portal', '過關:金色光柱 + 三環法陣 + 星塵往上飄');
  D('env.gold', '金幣掉落:金環閃光');
  D('env.heart', '愛心掉落:粉紅愛心 + 光環');
  D('env.pickup', '撿到東西:星點迸開(顏色看是什麼)');
  D('env.room', '進房間:主角腳下的抵達環 + 光點;點了覺醒的話再亮一次流派印');
  D('env.trial', '試煉開始:紫色試煉法陣 + 頭上「試」');
  D('env.hazard', '地面危險區域:邊上一圈警示火星(低畫質不加,危險區域本身照舊)');
  D('summon.decoy', '分身:鏡面碎光 + 人形符文法陣');
  D('summon.orbit', '環繞物:主角身邊一條金色軌道');
  D('summon.ally', '小水獺:每次出手主角身邊冒水花、打到的怪身上一圈水環 + 水滴');
  D('school.ganzhi.chain', '干支五行連擊:每接一段,頭上出現這一下的五行字(木火土金水各自的顏色)+ 腳下一圈');
  D('school.tarot.multi', '塔羅多段:打幾段,頭上就展開幾張牌');
  D('school.astro.heat', '占星熱度:到 40 一圈星火、滿 100 超新星環 + 黃道十二宮法陣');
  D('school.iching.hex', '易經成卦:八卦環');
  D('school.alchemy.detonate', '煉金引爆:煉金法陣 + 綠色泡泡');
  D('school.rune.superBreak', '盧恩超擊破:地上燒出大符文 ᛊ + 藍環');
  Object.keys(AWN).forEach(id => { const n = AWN[id]; D('wake.' + id, '覺醒「' + n.name + '」:' + (n.text || n.desc || '') + ' —— 在那個時刻多一個流派印與星點', (g) => { const e = near()[0] || P(); if (e) awake(id, e, false, true); }); });
  D('wake.room', '流派覺醒(共通):進房間時腳下亮一次流派印,頭上幾階就幾顆覺醒星', () => roomAwake());
  K.toughBack = toughBack;
});
