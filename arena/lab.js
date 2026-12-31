/* 特效庫試招台:Boss 測試、遺物測試(特效庫 1.0,使用者 12/31「1-4補完」)
   ────────────────────────────────────────────
   Boss 測試:選第 1~100 層真的有 Boss 的樓層 → 單獨出每一招、強制必殺技、切換階段、破防、狂暴、擊敗,
     可以疊上「預警」「實際命中區域」「傷害發生的時間點」。
   遺物測試:自選幾件一起裝、選 I/II/III、強制觸發、調疊層、持續型被動、幾件一起觸發,
     跟流派被動、覺醒、技能連在一起放。

   【實際命中區域怎麼來】不是另外畫一套。遊戲判定「有沒有打到」的那段程式(later 裡的爆點、addFoeFx 的每一格、
     e.act 的 run / end)本來就是拿「主角現在的位置」去算,算到了就呼叫 G.hurt / G.foeHit。
     這裡把主角換成一個假的(只有位置不同),在旁邊的格子上一格一格重問同一段程式「站這裡會不會受傷」,
     會受傷的格子就塗紅。重問的時候所有會改東西的入口(生怪、射子彈、畫特效、扣血)都先換成空的,Boss 的狀態也先存後還。
     子彈和身體碰撞直接讀遊戲的半徑(b.r + p.r、e.r + p.r)。
   【不碰存檔】試招台是訪客存檔,onSave 什麼都不做;這一頁所有寫進瀏覽器儲存空間的動作也都擋掉(index.html)。 */
(function () {
  const L = {}; window.ArcLab = L;
  const G = () => ArcGame, P = () => ArcFxPlay, TAU = Math.PI * 2;
  const el = (tag, o, ...kids) => { const e = document.createElement(tag); if (o) for (const k in o) { if (k === 'on') Object.entries(o.on).forEach(([t, f]) => e.addEventListener(t, f)); else if (k === 'style') e.style.cssText = o[k]; else if (k in e) e[k] = o[k]; else e.setAttribute(k, o[k]); } kids.flat().forEach(c => e.append(c)); return e; };
  const btn = (t, fn, cls) => el('button', { className: 'btn' + (cls ? ' ' + cls : ''), textContent: t, type: 'button', on: { click: fn } });
  const row = (...k) => el('div', { className: 'row' }, ...k);
  const h3 = t => el('h3', { textContent: t });

  /* ═══════════════ 判定探測 ═══════════════ */
  const show = L.show = { warn: true, hit: true, shot: true, time: true };
  let T0 = 0, events = [], warns = [], report = [], onEvents = null, contin = 0;
  const now = () => G().time || 0;
  const log = (kind, text, o) => { events.push(Object.assign({ t: now() - T0, kind, text }, o || {})); if (events.length > 60) events.shift(); if (onEvents) onEvents(); };
  let layer = null, hitOnce = null, hitLive = null, bul = null;
  const mat = (c, op) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
  function ensure() {
    if (layer && layer.parent === G().scene) return;
    layer = new THREE.Group(); layer.renderOrder = 900; G().scene.add(layer);
    const cell = new THREE.PlaneGeometry(1, 1); cell.rotateX(-Math.PI / 2);
    const mk = (c, op) => { const m = new THREE.InstancedMesh(cell, mat(c, op), 4200); m.count = 0; m.frustumCulled = false; m.renderOrder = 901; layer.add(m); return m; };
    hitOnce = mk(0xff2030, 0.55); hitLive = mk(0xff7020, 0.42);
    const rg = new THREE.RingGeometry(0.86, 1, 28); rg.rotateX(-Math.PI / 2); bul = new THREE.InstancedMesh(rg, mat(0xff4060, 0.9), 400); bul.count = 0; bul.frustumCulled = false; bul.renderOrder = 902; layer.add(bul);
  }
  const M4 = () => new THREE.Matrix4();
  function paintCells(mesh, cells, s) { const m = M4(); const n = Math.min(4200, cells.length); for (let i = 0; i < n; i++) { m.makeScale(s * 0.92, 1, s * 0.92); m.setPosition(cells[i][0], 0.13, cells[i][1]); mesh.setMatrixAt(i, m); } mesh.count = n; mesh.instanceMatrix.needsUpdate = true; }

  const MUTE = ['shock', 'puff', 'bolt', 'enemyShot', 'zone', 'hazard', 'spawnAt', 'callAdds', 'removeMesh', 'ringMark', 'lineMark', 'fanMark', 'floorPlane', 'addFoeFx', 'areaFx', 'dropCircle', 'strikeLines', 'burstLines', 'sweepRing', 'waveSweep', 'vortex', 'spinBeams', 'originLight', 'beamMesh', 'arcFx', 'rootFx', 'bulletTime', 'damage', 'kill', 'knock', 'status', 'heal', 'addShield', 'moveCircle', 'clearEnemyBullets', 'emit'];
  let probing = false;
  /* 問一次「站在 (x,z) 會不會受傷」:fn 是遊戲自己的那一段 */
  function probe(fn, e, step) {
    const g = G(), p0 = g.p, out = [], keep = {}, own = {}; if (!p0 || probing) return out;
    probing = true;
    const snap = e ? Object.assign({}, e) : null, scene = g.scene, add0 = scene.add, later0 = g.later, rand0 = g.rand, dec0 = g.decoys, F = typeof ArcFx3 !== 'undefined' ? ArcFx3 : null, fon = F && F.on, V = ArcVfx, sheet0 = V.sheetFx, U = ArcUI, un = {};
    const zero = () => null;
    MUTE.concat(['hurt', 'foeHit']).forEach(k => { if (typeof g[k] === 'function') { own[k] = Object.prototype.hasOwnProperty.call(g, k); keep[k] = g[k]; g[k] = zero; } });
    let hit = false; g.hurt = () => { hit = true; }; g.foeHit = () => { hit = true; };
    scene.add = () => scene; g.later = { push() { }, length: 0 }; g.rand = () => 0.5; g.decoys = []; if (F) F.on = false; V.sheetFx = zero;
    ['dmgNum', 'toast', 'banner', 'floatText', 'hurtFlash'].forEach(k => { if (typeof U[k] === 'function') { un[k] = U[k]; U[k] = zero; } });
    const gh = Object.assign(Object.create(Object.getPrototypeOf(p0)), p0, { dash: null, iframe: 0, invuln: 0 }), R = step > 0.45 ? 11.5 : 11, cx = Math.max(-g.W + R, Math.min(g.W - R, p0.x)), cz = Math.max(-g.H + R * 0.9, Math.min(g.H - R * 0.9, p0.z - 1.5));
    g.p = gh;
    try {
      for (let x = cx - R; x <= cx + R; x += step) for (let z = cz - R * 0.9; z <= cz + R * 0.9; z += step) {
        if (Math.abs(x) > g.W || Math.abs(z) > g.H) continue;
        gh.x = x; gh.z = z; hit = false; try { fn(); } catch (er) { } if (hit) out.push([x, z]);
      }
    } finally {
      g.p = p0; Object.keys(keep).forEach(k => { if (own[k]) g[k] = keep[k]; else delete g[k]; if (!own[k] && g[k] !== keep[k]) g[k] = keep[k]; });
      if (Object.prototype.hasOwnProperty.call(scene, 'add')) delete scene.add; if (scene.add !== add0) scene.add = add0;
      g.later = later0; g.rand = rand0; g.decoys = dec0; if (F) F.on = fon; V.sheetFx = sheet0; Object.keys(un).forEach(k => { U[k] = un[k]; });
      if (e) Object.keys(snap).forEach(k => { e[k] = snap[k]; });
      probing = false;
    }
    return out;
  }
  L.probe = probe;
  const inWarn = (w, x, z, m) => {
    const dx = x - w.x, dz = z - w.z;
    if (w.k === 'ring') return Math.hypot(dx, dz) < w.r + m;
    if (w.k === 'line') { const al = dx * Math.sin(w.a) + dz * Math.cos(w.a), ac = Math.abs(dx * Math.cos(w.a) - dz * Math.sin(w.a)); return al > -m && al < w.len + m && ac < w.w / 2 + m; }
    if (w.k === 'fan') { const d = Math.hypot(dx, dz); if (d > w.r + m) return false; if (d < m * 1.5) return true; let da = Math.atan2(dx, dz) - w.a; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))); return da < w.wide / 2 + Math.asin(Math.min(1, m / d)); }
    return Math.abs(dx) < w.w / 2 + m && Math.abs(dz) < w.h / 2 + m;
  };
  /* 命中的格子有幾成在預警裡(主角身體半徑算進去:身體碰到就算中) */
  function covered(cells) {
    const t = now(), live = warns.filter(w => w.t0 <= t && t - (w.t0 + w.dur) < 0.12), m = G().p.r + 0.16; if (!live.length || !cells.length) return null;
    const out = cells.filter(([x, z]) => !live.some(w => inWarn(w, x, z, m))).length, lead = t - Math.min(...live.filter(w => cells.some(([x, z]) => inWarn(w, x, z, m))).map(w => w.t0));
    return { pct: Math.round((1 - out / cells.length) * 100), lead };
  }
  function outline(w) {
    const pts = [], push = (x, z) => pts.push(new THREE.Vector3(x, 0.16, z));
    if (w.k === 'ring') for (let i = 0; i <= 40; i++) push(w.x + Math.sin(i / 40 * TAU) * w.r, w.z + Math.cos(i / 40 * TAU) * w.r);
    else if (w.k === 'fan') { push(w.x, w.z); for (let i = 0; i <= 24; i++) { const a = w.a - w.wide / 2 + i / 24 * w.wide; push(w.x + Math.sin(a) * w.r, w.z + Math.cos(a) * w.r); } push(w.x, w.z); }
    else if (w.k === 'line') { const s = Math.sin(w.a), c = Math.cos(w.a), h = w.w / 2; [[0, -h], [w.len, -h], [w.len, h], [0, h], [0, -h]].forEach(([l, q]) => push(w.x + s * l + c * q, w.z + c * l - s * q)); }
    else [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].forEach(([a, b]) => push(w.x + a * w.w / 2, w.z + b * w.h / 2));
    const ln = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 1, depthTest: false })); ln.renderOrder = 905; return ln;
  }
  let hooked = false;
  function hook() {
    if (hooked) return; hooked = true; const g = G();
    const bossNow = () => { const K = typeof ArcFx3 !== 'undefined' && ArcFx3.K, a = K && K.actor && K.actor(); return (a && a.boss) || (g.boss && L.on); };
    const mark = (k, mk) => { const f = g[k]; if (typeof f !== 'function') return; g[k] = function () { const r = f.apply(this, arguments); if (!probing && L.on && bossNow()) { const w = mk(arguments); if (w) { w.t0 = now(); warns.push(w); if (warns.length > 60) warns.splice(0, 20).forEach(q => q.ln && q.ln.parent && q.ln.parent.remove(q.ln)); ensure(); w.ln = outline(w); w.ln.visible = show.warn; layer.add(w.ln); const last = events[events.length - 1]; if (!(last && last.kind === 'warn' && w.t0 - T0 - last.t < 0.03)) log('warn', '預警出現(' + { ring: '圓圈', line: '直線', fan: '扇形', rect: '區塊' }[w.k] + ',亮 ' + w.dur.toFixed(2) + ' 秒)', { dur: w.dur }); } } return r; }; };
    mark('ringMark', a => a[3] === 0xffd27a || a[3] === 0xffe08a ? null : { k: 'ring', x: a[0], z: a[1], r: a[2], dur: a[4] || 1 });
    mark('lineMark', a => ({ k: 'line', x: a[0], z: a[1], a: a[2], len: a[3], w: a[4], dur: a[6] || 1 }));
    mark('fanMark', a => ({ k: 'fan', x: a[0], z: a[1], a: a[2], r: a[3], wide: a[4], dur: a[6] || 1 }));
    mark('floorPlane', a => (a[4] === 0xff5a6a ? { k: 'rect', x: a[0], z: a[1], w: a[2], h: a[3], dur: 1.2 } : null));
    const es = g.enemyShot; g.enemyShot = function () { const r = es.apply(this, arguments); if (!probing && L.on) { const e = events[events.length - 1]; if (!(e && e.kind === 'shot' && now() - T0 - e.t < 0.2)) log('shot', '射出子彈'); } return r; };
    const hurt0 = g.hurt; g.hurt = function (n) { const r = hurt0.apply(this, arguments); if (!probing && L.on) log('dmg', '主角受到傷害 ' + Math.round(n)); return r; };
    const up0 = g.update; g.update = function () { pre(); const r = up0.apply(this, arguments); try { frame(); } catch (e) { console.warn('lab', e); } return r; };
  }
  const HURT = /\.(hurt|foeHit)\(/;
  function oneShot(fn, e, cov) {
    const cells = probe(fn, e, 0.36); if (!cells.length) return;
    ensure(); paintCells(hitOnce, cells, 0.36); hitOnce.userData.t = now(); hitOnce.visible = show.hit;
    const c = cov ? covered(cells) : null; log('hit', '傷害判定' + (c ? '(預警後 ' + c.lead.toFixed(2) + ' 秒;命中範圍 ' + c.pct + '% 在預警裡)' : ''), c || {}); report.push(Object.assign({ n: cells.length }, c || {}));
  }
  function pre() {
    const g = G(), LL = g.later; if (!L.on || !LL) return;
    if (!LL._lab) { LL._lab = true; const p0 = LL.push; LL.push = function () { for (let i = 0; i < arguments.length; i++) { const it = arguments[i]; if (it && typeof it.fn === 'function' && !it._lab && !probing) { it._lab = true; const src = String(it.fn); if (HURT.test(src) && !/\+\+|addFoeFx/.test(src)) { const f0 = it.fn, e = g.boss; it.fn = function () { const r = f0.apply(this, arguments); if (L.on && show.hit) oneShot(f0, e, true); return r; }; } } } return p0.apply(this, arguments); }; }
    const e = g.boss, A = e && e.act;
    if (A && !A._lab) { A._lab = true; if (typeof A.end === 'function' && HURT.test(String(A.end)) && !/e\.act = /.test(String(A.end))) { const f0 = A.end; A.end = function () { const r = f0.apply(this, arguments); if (L.on && show.hit) oneShot(f0, e, true); return r; }; } }
  }
  let fr = 0;
  function frame() {
    const g = G(), t = now(); if (!L.on) { if (layer) layer.visible = false; return; } ensure(); layer.visible = true;
    warns.forEach(w => { if (!w.ln) return; const k = (t - w.t0) / w.dur; w.ln.visible = show.warn && k <= 1.02; if (w.ln.visible) w.ln.material.color.setHex(k > 0.85 ? 0xff8020 : 0xffe14a); if (k > 1.1 || t < w.t0) { layer.remove(w.ln); w.ln.geometry.dispose(); w.ln.material.dispose(); w.ln = null; } });
    warns = warns.filter(w => w.ln || t - w.t0 - w.dur < 0.3);
    if (hitOnce.count) { const k = (t - (hitOnce.userData.t || 0)) / 0.7; hitOnce.material.opacity = 0.6 * Math.max(0, 1 - k); hitOnce.visible = show.hit && k < 1 && k >= 0; if (k > 1 || k < 0) hitOnce.count = 0; }
    /* 持續型(鐘聲環、浪牆、旋轉光線、衝撞、毒霧):每 3 格重問一次 */
    if (show.hit && ++fr % 3 === 0) {
      const e = g.boss, L1 = e ? (g.foeFx || []).map(o => () => o.tick(0, o)) : [];
      if (e && e.act && HURT.test(String(e.act.run))) { const A = e.act; L1.push(() => A.run(0)); }
      const cells = L1.length ? probe(() => L1.forEach(f => f()), e, 0.5) : [];
      paintCells(hitLive, cells, 0.5); hitLive.visible = true;
      if (cells.length && !contin) log('hit', '持續判定開始(碰到就受傷)', { live: 1 }); if (!cells.length && contin) log('end', '持續判定結束'); contin = cells.length;
    } else if (!show.hit) hitLive.visible = false;
    /* 子彈、身體碰撞、地上燙人的東西:遊戲的半徑 */
    const m = M4(), p = g.p; let n = 0; const put = (x, z, r) => { if (n >= 400) return; m.makeScale(r, 1, r); m.setPosition(x, 0.15, z); bul.setMatrixAt(n++, m); };
    if (show.shot) { (g.ebullets || []).forEach(b => put(b.x, b.z, b.r + p.r)); if (g.boss) put(g.boss.x, g.boss.z, g.boss.r + p.r); (g.hazards || []).forEach(h => put(h.x, h.z, h.r + p.r * 0.5)); }
    bul.count = n; bul.instanceMatrix.needsUpdate = true;
  }
  L.reset = () => { T0 = now(); events = []; report = []; contin = 0; warns.forEach(w => { if (w.ln && w.ln.parent) w.ln.parent.remove(w.ln); }); warns = []; if (hitOnce) { hitOnce.count = 0; hitLive.count = 0; } if (onEvents) onEvents(); };
  L.events = () => events; L.report = () => report;

  /* ═══════════════ Boss 測試 ═══════════════ */
  /* 原本那幾招(數字)的名字:照 03-engine.js / 03f-deep-foes.js 每一招的說明 */
  const BASIC = {
    knight: ['霧影衝鋒', '彎刃彈環', '扇形彎刃連射'], treant: ['叫霧魂', '螺旋荊棘彈', '樹根竄出'], warden: ['混沌螺旋彈', '叫小怪 / 二階旋轉雷射', '雙層混沌彈環'],
    whale: ['潮浪(留缺口)', '噴泉連發', '叫泡泡水母'], bellwarden: ['鐘聲三環', '落水滴', '叫泡泡水母', '漩渦(二階)'], clockmaster: ['鐘擺掃擊', '十二點鐘光線', '叫發條小兵'],
    mechwarden: ['齒輪飛盤', '蒸汽十字 / 米字', '叫發條小兵 / 二階衝撞'], mushqueen: ['孢子圈(留出口)', '彈跳菇菇', '叫孢子蟾蜍'], sporewarden: ['毒霧之牆 / 二階安全圈', '菌絲線', '叫小怪'],
    drumbeast: ['鼓聲震波', '導雷針 / 雷線', '落雷步道'], owlsage: ['星座連線', '書頁風暴', '小黑洞'], starwarden: ['流星雨', '星環光線', '星座牢籠'],
    prismdragon: ['稜鏡吐息', '水晶雨', '鏡片環'], chaostrue: ['借群主的招(二、三階)', '借群主的招(二、三階)', '雙層混沌彈環'], skywarden: ['天柱', '羽刃 / 雷雲', '叫疾風隼']
  };
  const MOVEZ = { crescent: '殘月斬', clones: '霧影分身', vines: '荊棘鞭', seeds: '種子爆彈', orbs: '混沌星', rift: '裂隙', geysers: '噴泉列', tide: '潮線', gears: '齒輪軌道', press: '鍛造壓床', mycel: '菌絲星', cross: '雷十字', feathers: '裂羽', starfall: '星落', mirror: '鏡面六角' };
  const KINDZ = { mini: '小 Boss', boss: '大 Boss', gate: '守門者' };
  L.floors = () => { const out = []; for (let f = 1; f <= 100; f++) { const g = G(), k = g.floorKind(f); if (k === 'normal') continue; const t = g.bossType(f), b = ARC_BOSSES[t]; out.push({ f, kind: k, type: t, name: b.name, phases: b.phases || 1 }); } return out; };
  const B = L.boss = { f: 3, phase: 1, last: null };
  let gate = null;
  function installGate() { const g = G(); if (g.bossAI && g.bossAI.__labGate) return; const f = g.bossAI; g.bossAI = function (e) { const q = gate; if (q && q.e === e && L.on) { if (q.frozen && !e.act) { e.face = Math.atan2(this.p.x - e.x, this.p.z - e.z); return; } if (q.basic) { e.kitOff = true; if (q.fired && !e.act) { q.frozen = true; q.basic = false; e.kitOff = false; return; } const s0 = e.step; const r = f.apply(this, arguments); if (e.step !== s0) q.fired = true; return r; } } return f.apply(this, arguments); }; g.bossAI.__labGate = true; }
  /* 換到那一層的場地(地板、牆、燈光),看預警在每個地區的地板上清不清楚 */
  let placed = 0;
  function place(g, f) { const r = g.region(f); if (r === placed || !g.room) return; placed = r; try { g.floor = f; g.buildFloor(); g.clearArena(); g.buildRoom(); const im = g.floorImg && g.floorImg(r + 1); if (im && !im.complete) im.addEventListener('load', () => { if (placed === r && g.floor && g.region(g.floor) === r) g.buildRoom(); }, { once: true }); } catch (er) { console.warn('lab place', er); } }
  L.spawn = function (f, phase) {
    hook(); place(G(), f); installGate(); L.on = true; const g = G(), F3 = typeof ArcFx3 !== 'undefined' ? ArcFx3 : null;
    P().stop(); P().clear(); P().freeze = false; g.floor = f; g.phase = 'fight'; g.p.x = 0; g.p.z = 2; (g.foeFx || []).slice().forEach(o => (o.meshes || []).forEach(m => g.removeMesh(m))); g.foeFx = []; g.hazards = []; g.later.length = 0; g.zones.forEach(z => { z.life = 0; });
    const on = F3 && F3.on; if (F3) F3.on = false; try { g.spawnBoss(g.floorKind(f)); } finally { if (F3) F3.on = on; }
    const e = g.boss; if (!e) return null; e._fxImmortal = true; e.cd = 99; if (e.spawn > 0) e.spawn = 0.01; e.x = 0; e.z = -4.5; if (e.mesh) e.mesh.position.set(e.x, 0, e.z); gate = { e, frozen: true };
    const M = e.def.phases || 1, ph = Math.min(M, phase || 1); if (ph > 1) { e.phase = ph; e.hp = e.maxHp * (1 - (ph - 1) / M) * 0.92; if (e.mesh && e.mesh.userData) e.mesh.userData.enrage = true; }
    e._labHp = e.hp;
    if (e.kit) for (const k of ['p1', 'p2', 'p3', 'h80', 'h60', 'h50', 'h25']) e.kit.done[k] = true;
    B.f = f; B.phase = ph; L.reset(); return e;
  };
  const alive = () => { const e = G().boss; return e && e.hp > 0 && G().enemies.includes(e) ? e : L.spawn(B.f, B.phase); };
  const kit = e => { if (!e.kit) { const a = e.act, q = gate; gate = null; e.cd = 99; try { G().bossAI(e, 0); } catch (er) { } gate = q; e.act = a; } return e.kit; };
  const hAt = e => { const g = G(), S = g.scale(g.floor).dmg, dmgK = g.weak(e), aTo = Math.atan2(g.p.x - e.x, g.p.z - e.z), kind = { knight: 'blade', treant: 'thorn', warden: 'chaos', clockmaster: 'gear', mechwarden: 'gear', whale: 'bubble', mushqueen: 'bubble', sporewarden: 'thorn', skywarden: 'blade', owlsage: 'page', prismdragon: 'shard', chaostrue: 'chaos' }[e.type] || 'orb', r = { blade: 0.3, thorn: 0.2, chaos: 0.3, gear: 0.24, bubble: 0.42 }[kind] || 0.22; const shot = (a, sp, d, c, x) => g.enemyShot(e.x, e.z, a, sp, d * S * dmgK, c, Object.assign({ kind, boss: true, r }, x)); return { S, dmgK, aTo, shot, ring: (n, sp, d, c, off) => { for (let i = 0; i < n; i++) shot((off || 0) + i / n * TAU, sp, d, c); }, D: e.dmg * dmgK }; };
  const asBoss = (e, fn) => { const K = typeof ArcFx3 !== 'undefined' && ArcFx3.K; return K && K.withActor ? K.withActor(e, fn) : fn(); };
  /* a:'0'~'3' 原本的招;'move.xxx' 新招;ult / phase / break / rage / rest / death / spawn / all(照這一層的節奏一直打) */
  L.act = function (a) {
    const g = G(); let e = alive(); if (!e) return 0; kit(e); g.foeFx = g.foeFx || [];
    if (a === 'spawn') { P().stop(); P().clear(); g.floor = B.f; L.on = true; g.spawnBoss(g.floorKind(B.f)); e = g.boss; e._fxImmortal = true; e.cd = 99; gate = { e, frozen: true }; L.reset(); return 3; }
    e.act = null; e.rest = 0; e.lineMark = null; if (e.kit) { e.kit.ult = null; e.kit.charge = null; } gate = { e, frozen: true }; L.reset(); B.last = a; e.face = Math.atan2(g.p.x - e.x, g.p.z - e.z);
    if (/^\d$/.test(a)) { e.step = +a; e.cd = 0; gate = { e, frozen: false, basic: true }; return 6; }
    if (/^move\./.test(a)) { asBoss(e, () => ArcBossKit.MOVES[a.slice(5)](g, e, hAt(e))); return 5; }
    if (a === 'ult') { gate.frozen = true; const M = e.def.phases || 1; const key = e.type === 'chaostrue' ? (e.phase === 1 ? 'p1' : e.phase === 2 ? 'p2' : B.lastUlt === 'p3' ? 'last' : 'p3') : M > 1 ? 'p' + e.phase : 'h60'; B.lastUlt = key; log('warn', '必殺技開始蓄力(可以打斷)'); asBoss(e, () => ArcBossKit.castUlt(g, e, key)); return 12; }
    if (a === 'phase') { const M = e.def.phases || 1; if (M < 2 || e.phase >= M) { L.spawn(B.f, 1); if (M < 2) return 0; e = g.boss; kit(e); L.reset(); } e.kit.done['p' + e.phase] = true; e.hpFloor = 0; gate = { e, frozen: false }; e.kitOff = true; e.hp = e._labHp = e.maxHp * (1 - e.phase / M) - 1; e.cd = 9; const f1 = e.phase; const iv = setInterval(() => { if (!e || e.phase !== f1 || g.boss !== e) { clearInterval(iv); e.kitOff = false; gate = { e, frozen: true }; B.phase = e.phase; log('end', '換到第 ' + e.phase + ' 階段'); } }, 60); return 3; }
    if (a === 'break') { if (e.tough) e.tough.v = 0; asBoss(e, () => ArcCombat.breakEnemy(g, e, 'phys')); log('hit', '韌性打光:破防(停止出招、受傷增加)'); return 4; }
    if (a === 'breakUlt') { asBoss(e, () => ArcBossKit.castUlt(g, e, 'h60')); gate.frozen = false; e.cd = 99; setTimeout(() => { if (g.boss !== e) return; if (e.tough) e.tough.v = 0; ArcCombat.breakEnemy(g, e, 'phys'); log('hit', '蓄力中被擊破:必殺技取消、露出破綻'); }, 900); setTimeout(() => { if (g.boss === e) gate = { e, frozen: true }; }, 5200); return 6; }
    if (a === 'rest') { asBoss(e, () => ArcBossKit.startRest(g, e, 3, 'done')); log('hit', '破綻:3 秒內受傷 +30%'); return 4; }
    if (a === 'rage') { const M = e.def.phases || 1; e.phase = M; e.hp = e.maxHp * (M > 1 ? (1 / M) * 0.4 : 0.3); if (e.mesh && e.mesh.userData) e.mesh.userData.enrage = M > 1; ['p1', 'p2', 'p3', 'last', 'h80', 'h60', 'h50', 'h25'].forEach(k => { e.kit.done[k] = true; }); gate = { e, frozen: false }; e.cd = 0.2; e._labHp = e.hp; log('warn', '狂暴狀態:生命低於一半的加強版招式,照節奏一直出'); return 20; }
    if (a === 'all') { gate = { e, frozen: false }; e.cd = 0.2; return 20; }
    if (a === 'death') { e._fxImmortal = false; e._labHp = 0; e.hpFloor = 0; if (e.kit) e.kit.done.last = true; e.hp = 1; g.damage(e, 1e7, { elem: 'true', src: 'card' }); return 4; }
    return 0;
  };
  L.stop = () => { L.on = false; gate = null; if (layer) layer.visible = false; };
  L.moves = function (e) { const base = (BASIC[e.type] || []).map((z, i) => ({ a: String(i), zh: z })), K = ArcBossKit.patternOf, own = new Set(); [1, 2].forEach(ph => { const q = Object.assign({}, e, { phase: ph, kit: e.kit || { tier: 0 } }); [0, 1, 2, 3, 4].forEach(t => { try { q.kit = Object.assign({}, q.kit, { tier: t }); (K(q) || []).forEach(m => { if (typeof m === 'string') own.add(m); }); } catch (er) { } }); });
    const mine = new Set(); [1, 2].forEach(ph => { try { (K(Object.assign({}, e, { phase: ph })) || []).forEach(m => mine.add(String(m))); } catch (er) { } }); return base.concat([...own].map(m => ({ a: 'move.' + m, zh: MOVEZ[m] || m }))).map(m => Object.assign(m, { here: e.type === 'chaostrue' || mine.has(m.a.replace('move.', '')) })); };

  function drawTime(cv) {
    const r = cv.getBoundingClientRect(), w = cv.width = Math.max(200, r.width * (window.devicePixelRatio || 1)), h = cv.height = 74 * (window.devicePixelRatio || 1), c = cv.getContext('2d'), s = window.devicePixelRatio || 1; c.clearRect(0, 0, w, h);
    const span = Math.max(3, ...events.map(e => e.t + (e.dur || 0))) + 0.3, X = t => t / span * (w - 12 * s) + 6 * s; c.font = 10 * s + 'px sans-serif'; c.fillStyle = '#8a83a8'; for (let t = 0; t <= span; t += span > 12 ? 2 : 1) { c.fillRect(X(t), 0, 1, h); c.fillText(t + 's', X(t) + 2 * s, h - 3 * s); }
    events.forEach(e => { if (e.kind === 'warn') { c.fillStyle = 'rgba(255,225,74,.55)'; c.fillRect(X(e.t), 6 * s, Math.max(2, X(e.t + (e.dur || 0.05)) - X(e.t)), 12 * s); } else if (e.kind === 'hit') { c.fillStyle = '#ff3040'; c.fillRect(X(e.t) - s, 20 * s, 3 * s, 16 * s); } else if (e.kind === 'dmg') { c.fillStyle = '#fff'; c.beginPath(); c.arc(X(e.t), 46 * s, 3.4 * s, 0, 7); c.fill(); } else if (e.kind === 'shot') { c.fillStyle = '#ff9ab0'; c.fillRect(X(e.t), 24 * s, 1.5 * s, 8 * s); } });
  }
  L.paintBoss = function (box, info) {
    if (!L._fl) L._fl = L.floors(); box.textContent = '';
    const sel = el('select', { style: 'flex:1;background:#211d31;border:1px solid #3a3456;border-radius:9px;min-height:38px;color:inherit', 'aria-label': '選 Boss 樓層' }); L._fl.forEach(x => sel.append(el('option', { value: x.f, textContent: `第 ${x.f} 層 · ${x.name} · ${KINDZ[x.kind]}` }))); sel.value = B.f;
    const cur = L._fl.find(x => x.f === B.f) || L._fl[0];
    sel.onchange = () => { L.spawn(+sel.value, 1); L.paintBoss(box, info); };
    const e = G().boss && L.on && G().floor === B.f ? G().boss : L.spawn(B.f, B.phase); kit(e);
    box.append(row(sel));
    const act = (a) => () => { L.act(a); if (/phase|spawn/.test(a)) setTimeout(() => L.paintBoss(box, info), 700); };
    box.append(h3('單獨出一招(灰字 = 這一層的節奏表裡沒有,別的型態才會用)'));
    box.append(row(...L.moves(e).map(m => { const b = btn(m.zh, act(m.a)); if (!m.here) b.style.opacity = 0.55; return b; })));
    box.append(h3('強制'));
    const U = (ArcBossKit.ULT || {})[e.type] || {}; box.append(row(btn('必殺技「' + (U.name || '') + '」', act('ult'), 'on'), btn('蓄力中打斷', act('breakUlt')), btn('破防', act('break')), btn('破綻', act('rest')), btn('狂暴', act('rage')), btn('擊敗', act('death')), btn('登場', act('spawn'))));
    if (cur.phases > 1) { box.append(h3('戰鬥階段(這一隻有 ' + cur.phases + ' 個)')); box.append(row(...Array.from({ length: cur.phases }, (_, i) => btn('第 ' + (i + 1) + ' 階段', () => { L.spawn(B.f, i + 1); L.paintBoss(box, info); }, B.phase === i + 1 ? 'on' : '')), btn('播換階段', act('phase')))); }
    box.append(row(btn('照節奏一直打', act('all')), btn('停', () => { L.spawn(B.f, B.phase); })));
    box.append(h3('疊上去看'));
    const tg = (k, t, c) => { const b = btn(t, () => { show[k] = !show[k]; b.setAttribute('aria-pressed', show[k]); b.style.opacity = show[k] ? 1 : 0.45; }); b.style.borderColor = c; b.style.opacity = show[k] ? 1 : 0.45; b.setAttribute('aria-pressed', show[k]); return b; };
    box.append(row(tg('warn', '預警範圍', '#ffe14a'), tg('hit', '實際命中區域', '#ff3040'), tg('shot', '子彈與身體碰撞圈', '#ff4060')));
    box.append(row(btn('主角站到 Boss 前面', () => { const g = G(), b = g.boss; if (b) { g.p.x = b.x; g.p.z = b.z + 3.2; } }), btn('主角站到旁邊', () => { const g = G(), b = g.boss; if (b) { g.p.x = b.x + 7; g.p.z = b.z + 3; } }), btn('回中間', () => { G().p.x = 0; G().p.z = 2; })));
    info.textContent = ''; const cv = el('canvas', { style: 'width:100%;height:74px;display:block' }), ol = el('div', { style: 'font-size:12.5px;line-height:1.55;white-space:pre-line' });
    info.append(el('b', { textContent: '傷害發生的時間點' }), el('div', { className: 'k', style: 'font-size:12px', textContent: '黃 = 預警亮著 · 紅 = 傷害判定的那一刻 · 粉紅 = 射子彈 · 白點 = 主角真的扣血' }), cv, ol);
    let pend = 0; onEvents = () => { if (pend) return; pend = setTimeout(() => { pend = 0; if (!cv.isConnected) return; drawTime(cv); ol.textContent = events.slice(-9).map(e => e.t.toFixed(2) + ' 秒 ' + e.text).join('\n'); }, 90); }; onEvents();
  };

  /* ═══════════════ 遺物測試 ═══════════════ */
  const R0 = L.relic = { pick: [], school: 'rune', wake: 0, pool: 'all', q: '' };
  const HZ = { onCast: '施法時', preCast: '施法前', onHit: '命中時', onKill: '擊殺時', onHurt: '受傷時', tick: '持續生效', onRoom: '進房間', onDash: '衝刺時', onDodge: '閃避時', onShieldBreak: '護盾破裂', onShieldAbsorb: '護盾吸收', onLethal: '致命傷害', onFew: '剩少量敵人', onGold: '撿金幣', onGoldDrop: '掉金幣', onPickup: '撿東西', onZone: '地形出現', onZoneEnd: '地形結束', onBreak: '擊破時', onSuper: '超擊破時', onAoe: '範圍命中', onCC: '控場時', onKnock: '擊退時', onShoot: '射出子彈', onDraw: '抽牌時', ember: '餘燼', direct: '直接放' };
  const def = id => ARC_RELICS.find(d => d.id === id);
  /* 說明:可升級的遺物照這一階的數字(遊戲自己的 relicText) */
  const textOf = x => { try { return G().relicText(def(x.id), x.lv || 1) || ''; } catch (e) { return ''; } };
  L.hooks = id => [...new Set(Object.keys(ArcRelicCases.C).filter(k => k.startsWith(id + '.')).map(k => k.split('.')[1]).concat(Object.keys(ArcRelicFx[id] || {}).filter(k => HZ[k] && !ArcRelicCases.NA[id + '.' + k])))];
  /* 疊層:遺物自己的狀態(R.st)裡的那個數字,上限照遊戲的規則 */
  L.stack = id => { const T = ArcFx3.K && ArcFx3.K.relicChargeTable && ArcFx3.K.relicChargeTable[id], R = G().ownedRelic(id); if (!T || !R) return null; const hk = Object.keys(T).find(k => T[k].kind === 'stack'); if (!hk || id === 'arTriad') return null; let mx = 0; try { mx = T[hk].max(R); } catch (e) { } if (id === 'boneCup') mx = 20; return mx > 1 ? { hook: hk, max: mx, n: R.st.n || 0 } : null; };
  L.equip = function () {
    const g = G(); L.stop(); P().stop(); P().clear(); P().freeze = true; g.relics.length = 0; g.zones.forEach(z => { z.life = 0; }); g.phase = 'fight'; g.p.x = 0; g.p.z = 0;
    if (g.opt.school !== R0.school) { g.setSchool(R0.school); g.opt.school = R0.school; }
    P().unmod(); if (R0.wake) { const m = {}; ARC_SCHOOL_TALENTS.filter(n => n.school === R0.school && n.tier < R0.wake).forEach(n => Object.assign(m, n.mod)); P().mod(m); ArcMeta.data.awaken = R0.wake; } else ArcMeta.data.awaken = 0;
    const K = ArcFx3.K || {}; K.relicMute = true; try { R0.pick.forEach(x => { for (let i = 0; i < (def(x.id).up ? x.lv : 1); i++) g.addRelic(x.id); }); } finally { K.relicMute = false; }
    L.foes('brute', 5);
  };
  L.foes = (kind, n) => { const g = G(); P().clear(); for (let i = 0; i < n; i++) { const a = Math.PI + (i - (n - 1) / 2) * 0.42, d = 4 + (i % 2) * 0.9; const e = g.spawnAt({ x: g.p.x + Math.sin(a) * d, z: g.p.z + Math.cos(a) * d }, kind, { delay: 0.01 }); e.hp = e.maxHp = kind === 'wisp' ? 60 : 4000; e._fxImmortal = kind !== 'wisp'; e.affix = []; } };
  /* 用這件遺物自己的劇本觸發(真的湊條件),不重裝、不清掉其他遺物 */
  L.fire = function (id, hook) { const g = G(), R = g.ownedRelic(id); if (!R) return false; if (!g.enemies.length) L.foes('brute', 5); const C = ArcRelicCases.C[id + '.' + hook]; if (hook === 'direct') { ArcFx3.K.relicFire(id, 'direct'); return true; } if (!C) { const r = g.rand; g.rand = () => 0; try { g.emit(hook, g.enemies[0]); } catch (e) { } finally { g.rand = r; } return true; } if (C.frac || C.move) { P().cond = { frac: C.frac || 0, move: C.move || 0, t0: now() + 0.35 }; setTimeout(() => { if (P().cond) { P().cond = null; const k = g.keys; if (k) k.a = k.d = false; } }, 4200); } if (C.elite && g.enemies[0]) g.enemies[0].elite = true; const key = 'relic.' + id + '.' + hook, cnt = () => (typeof ArcFxTrace !== 'undefined' && ArcFxTrace.fx3log && ArcFxTrace.fx3log[key]) || 0, n0 = cnt();
    try { C.fn(P().helper(R, g.opt.school)); } catch (e) { console.warn('relic lab', id, hook, e); }
    /* 跟別件一起裝、或還在冷卻時條件可能沒湊到:直接放給你看,並且說清楚 */
    setTimeout(() => { if (cnt() > n0 || g.ownedRelic(id) !== R) return; ArcFx3.K.relicFireAt(id, hook, false, g.enemies[0]); if (L.note) L.note(def(id).name + '「' + (HZ[hook] || hook) + '」這一次條件沒湊到(冷卻中或被別的遺物搶走),改成直接放給你看。'); }, ((C.dur || 3) + 0.2) * 1000 / Math.max(0.35, P().slow || 1)); return true; };
  L.fireAll = () => R0.pick.forEach((x, i) => setTimeout(() => L.fire(x.id, L.hooks(x.id).find(h => h !== 'tick') || L.hooks(x.id)[0] || 'direct'), i * 60));
  L.castRun = (what) => { const D = arcDeck(R0.school), ult = (D.combos || []).filter(c => c.kind === 'ult' || c.ult), com = (D.combos || []).filter(c => !(c.kind === 'ult' || c.ult)), any = a => a[Math.floor(Math.random() * a.length)]; if (!G().enemies.length) L.foes('brute', 5); if (what === 'card') P().castAny(any(D.cards).id); else if (what === 'combo') P().castAny(any(com.length ? com : D.combos).id); else if (what === 'ult') P().castAny(any(ult.length ? ult : D.combos).id); else D.cards.slice(0, 10).forEach((c, i) => setTimeout(() => P().castAny(c.id), i * 420)); };
  L.paintRelic = function (box, info) {
    const SC = ARC_SCHOOLS, again = () => L.paintRelic(box, info), g = G(); box.textContent = '';
    box.append(h3('流派、覺醒點到第幾階')); box.append(row(el('div', { className: 'seg' }, SC.map(s => el('button', { textContent: { rune: '盧恩', tarot: '塔羅', iching: '易經', astro: '占星', ganzhi: '干支', alchemy: '煉金' }[s.id] || s.name, type: 'button', 'aria-pressed': R0.school === s.id, on: { click: () => { R0.school = s.id; L.equip(); again(); } } })))));
    box.append(row(el('div', { className: 'seg' }, [0, 1, 2, 3, 4].map(n => el('button', { textContent: n ? n + ' 階' : '沒覺醒', type: 'button', 'aria-pressed': R0.wake === n, on: { click: () => { R0.wake = n; L.equip(); again(); } } })))));
    box.append(h3('裝上的遺物(' + R0.pick.length + ' 件,可以一起裝好幾件)'));
    R0.pick.forEach((x, i) => {
      const d = def(x.id), st = L.stack(x.id), w = el('div', { style: 'border:1px solid #3a3456;border-radius:9px;padding:6px 8px;margin:0 0 6px;background:#1d1a2b' });
      const lv = d.up ? el('div', { className: 'seg' }, [1, 2, 3].map(n => el('button', { textContent: 'I'.repeat(n), type: 'button', 'aria-pressed': x.lv === n, on: { click: () => { x.lv = n; L.equip(); again(); } } }))) : el('span', { className: 'k', style: 'font-size:12px;color:#a9a2c4', textContent: '不能升級' });
      w.append(el('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap' }, el('b', { textContent: d.icon + ' ' + d.name, style: 'flex:1' }), lv, btn('拿掉', () => { R0.pick.splice(i, 1); L.equip(); again(); })));
      w.append(el('div', { style: 'font-size:12.5px;color:#a9a2c4;margin:3px 0', textContent: textOf(x) }));
      w.append(el('div', { style: 'display:flex;gap:5px;flex-wrap:wrap' }, L.hooks(x.id).concat('direct').map(h => { const b = btn((HZ[h] || h) + (h === 'tick' ? '(被動)' : ''), () => { L.fire(x.id, h); setTimeout(() => { if (st) again(); }, 1500); }); b.style.minHeight = '32px'; b.style.fontSize = '13px'; return b; })));
      if (st) { const out = el('span', { textContent: st.n + ' / ' + st.max, style: 'min-width:52px;font-variant-numeric:tabular-nums' }), rg = el('input', { type: 'range', min: 0, max: st.max, value: st.n, style: 'flex:1', 'aria-label': d.name + ' 疊層' }); rg.oninput = () => { const R = g.ownedRelic(x.id); R.st.n = +rg.value; out.textContent = rg.value + ' / ' + st.max; if (ArcFx3.K.relicCue) ArcFx3.K.relicCue(x.id, st.hook, +rg.value >= st.max ? 'ready' : 'stack', +rg.value, st.max); if (ArcUI.refresh) ArcUI.refresh(); }; w.append(el('div', { style: 'display:flex;gap:8px;align-items:center;margin-top:4px;font-size:13px' }, '疊層', rg, out)); }
      box.append(w);
    });
    box.append(row(btn('這幾件一起觸發', L.fireAll, 'on'), btn('全部拿掉', () => { R0.pick = []; L.equip(); again(); })));
    box.append(h3('跟技能連在一起')); box.append(row(btn('出一張牌', () => L.castRun('card')), btn('組合技', () => L.castRun('combo')), btn('大招', () => L.castRun('ult')), btn('連打 10 張', () => L.castRun('run'))));
    box.append(h3('把狀況做出來')); const H = () => P().helper(g.relics[0] || { st: {}, def: {} }, R0.school); box.append(row(btn('主角受傷', () => H().hurt(12)), btn('給護盾再打破', () => { g.addShield(8); H().hurt(40); }), btn('打倒一隻', () => H().kill()), btn('擊破韌性', () => H().brk(0)), btn('衝刺', () => H().dash()), btn('撿 5 枚金幣', () => H().gold(5)), btn('進新房間', () => H().room()), btn('怪換成小怪', () => L.foes('wisp', 6)), btn('怪補滿', () => L.foes('brute', 5))));
    box.append(h3('加一件遺物(共 ' + ARC_RELICS.length + ' 件)'));
    const list = el('div'), q = el('input', { type: 'search', placeholder: '搜尋名稱、效果', value: R0.q, style: 'flex:1;min-width:120px;background:#211d31;border:1px solid #3a3456;border-radius:9px;min-height:36px;color:inherit;padding:0 8px' }), ps = el('select', { style: 'background:#211d31;border:1px solid #3a3456;border-radius:9px;min-height:36px;color:inherit', 'aria-label': '遺物分類' }, [['all', '全部'], ['gen', '通用']].concat(SC.map(s => [s.id, s.name])).map(([v, t]) => el('option', { value: v, textContent: t }))); ps.value = R0.pool;
    const fill = () => { list.textContent = ''; ARC_RELICS.filter(d => (R0.pool === 'all' || (d.pool || 'gen') === R0.pool) && (!R0.q || (d.name + textOf({ id: d.id, lv: 1 }) + d.id).includes(R0.q))).slice(0, 60).forEach(d => { const on = R0.pick.some(x => x.id === d.id), b = el('button', { className: 'sk', type: 'button', 'aria-current': on, on: { click: () => { if (on) R0.pick = R0.pick.filter(x => x.id !== d.id); else { if (R0.pick.length >= 8) R0.pick.shift(); R0.pick.push({ id: d.id, lv: 1 }); if (d.pool && d.pool !== 'gen') R0.school = d.pool; } L.equip(); again(); } } }, el('span', { textContent: d.icon + ' ' + d.name }), el('span', { className: 'st' + (on ? ' ok' : ''), textContent: on ? '已裝' : L.hooks(d.id).map(h => HZ[h] || h).slice(0, 2).join('、') || '數值' })); list.append(b); }); };
    q.oninput = () => { R0.q = q.value.trim(); fill(); }; ps.onchange = () => { R0.pool = ps.value; fill(); }; box.append(row(ps, q), list); fill();
    const base = '這裡的觸發都是把條件真的做出來(真的受傷、真的打倒、真的撿到),跟遊戲用同一份程式。測試用的是空白的訪客資料,不會寫進任何學生的存檔、積分或進度。'; info.textContent = base; L.note = t => { info.textContent = t; clearTimeout(L._nt); L._nt = setTimeout(() => { if (info.isConnected) info.textContent = base; }, 6000); };
  };
})();
