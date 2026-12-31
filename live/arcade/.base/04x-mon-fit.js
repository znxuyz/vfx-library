/* ============================================
   地下城 · 怪物與 Boss 模型對齊新特效(特效庫 0.99)
   ────────────────────────────────────────────
   使用者 12/31:模型是自己用別的程式做好的,不重置、不重做,「挑不搭的幾隻修」。
   35 隻全部在真的瀏覽器裡配上特效看過(待機、走路、出招、蓄力、必殺、破綻、受擊、倒下),19 隻保留不動,
   下面 FIT 表裡的 16 隻才修,原因分三類:
     1. 顏色發灰:遊戲替每一隻補一層灰紫自發光(03-engine useMonModel 的 0x16141f),暗色與金屬的模型被洗成同一種灰,
        跟鮮豔的特效接不起來 → 改成乘亮原本的貼圖、金屬感調低,再加一圈跟自己特效同色的邊光
        (影刺客、霧影騎士、熔岩蛞蝓、齒輪砲蛛、大鐘匠、萬機守門者、沉鐘守門者)
     2. 特效落在身體下面:會飛的怪模型浮在 1.3~1.65 高,特效的高度是用碰撞半徑猜的(約 0.9)
        → 量模型真正的中心(e._fitY),04v / 04w1 / 04w2 的特效都對準那裡(雷雲寶寶、疾風隼、飛書怪、稜鏡精靈)
     3. Boss 的特效蓋住或穿過身體、石造的身體像橡皮一樣彎、第二階段整隻變粉紅
        → 04w2 的招牌實體移到身邊或背後;石拱門的骨頭不彎;第二階段改成自己的顏色
        (潮汐鯨王、沉鐘守門者、天穹守門者、星門守門者、萬機守門者、孢林守門者、混沌守門者·真身)
   另外這幾隻(除了孢林守門者):蓄力往後仰、出手往前壓、破綻時垂下來、被打到往後一頓(原本出招時身體不動,只有特效在動)。

   規則:
     · 模型檔(guardian-art site/arcade3d/mon-*.js)一個位元組都沒改;全部是載入後在這一支調的,拿掉這一支就回到原樣。
     · 只改長相:碰撞半徑 e.r、傷害、血量、速度、判定都不碰。
     · 每種畫質都一樣用:只多一小段著色器(共用同一支程式),不多畫東西、不多貼圖。
     · localStorage arc_monfit = '0' 可以整個關掉(對照用)。
============================================ */
(function () {
  if (typeof ArcGame === 'undefined') return;   // three.js 進地下城才載入,這裡不能先檢查它
  let off = false; try { off = localStorage.getItem('arc_monfit') === '0'; } catch (e) { }
  const G = ArcGame, M = window.ArcMonFit = { on: !off, errs: [] };
  if (!G.useMonModel || !G.poseEnemy) return;

  /* col 貼圖乘多少(可以大於 1)、em 墊底的自發光、metal 金屬感、rough 粗糙度
     rim 邊光顏色、ri 邊光強度、rp 邊光寬度(越小越寬)
     glow 會發光的部位:sel 用哪個顏色去挑(貼圖 rgb 的加權)、lo/hi 門檻、c 發光色、i 強度、pulse 明滅
     y 身體中心高度(特效對準這裡)、size 放大幾倍、cy 放大時的中心高度、dy 往下放多少、stamp 出場時地上的字要多亮
     rig 骨頭擺動的幅度(0 = 不彎)、rigAll 其他骨頭的幅度、rage 第二階段的顏色、lean 身體前後仰的幅度 */
  const ARCH = /^Bone_0(16|17|18|19|36|37|38|39|40|41|42|43|44|45)$/;
  const FIT = {
    /* ── 小怪 ── */
    shade:     { col: [3.4, 2.7, 4.2], em: 0x04020a, rim: 0x7a3cff, ri: 0.9, rp: 2.2, glow: { sel: [1, -1, -1], lo: 0.15, hi: 0.5, c: 0xff2030, i: 2.2 }, lean: 1.2 },
    lavaslug:  { col: [1.5, 1.35, 1.3], em: 0x060201, rim: 0xff5a18, ri: 0.35, rp: 2.6, glow: { sel: [1, -1, 0], lo: 0.12, hi: 0.5, c: 0xff5a10, i: 1.5, pulse: 0.35 }, lean: 0.6 },
    gearspider: { col: [1.45, 1.25, 1], em: 0x0a0602, metal: 0.45, rough: 0.8, rim: 0xffc050, ri: 0.4, rp: 2.6, glow: { sel: [1, -1, -1], lo: 0.35, hi: 0.7, c: 0xff3010, i: 1.6, pulse: 0.4 }, size: 1.22, cy: 0, y: 1.05, stamp: 0.45, lean: 0.8 },
    thundercloud: { col: [0.62, 0.68, 0.82], em: 0x04060a, rim: 0x9ab8ff, ri: 0.5, rp: 2.4, glow: { sel: [1, 0, -1], lo: 0.25, hi: 0.6, c: 0xffd020, i: 0.8, pulse: 0.3 }, y: 1.62, size: 1.2, cy: 1.05, stamp: 0.4, lean: 0.7 },
    galefalcon: { col: [1.35, 1.35, 1.4], em: 0x05070c, rim: 0xa8d0ff, ri: 0.4, rp: 2.6, y: 1.58, stamp: 0.4, lean: 1.1 },
    bookmon:   { col: [1.3, 1.25, 1.25], em: 0x05030a, rim: 0xb070ff, ri: 0.45, rp: 2.4, y: 1.3, size: 1.75, cy: 0.8, stamp: 0.4, lean: 1 },
    prismling: { col: [0.8, 0.82, 0.88], em: 0x05060a, rim: 0xc8a0ff, ri: 0.55, rp: 2.2, y: 1.46, stamp: 0.4, lean: 0.8 },
    /* ── Boss ── */
    knight:    { col: [2.5, 2.3, 2.9], em: 0x03030a, metal: 0.35, rim: 0x4a78ff, ri: 0.7, rp: 2.6, y: 1.47, rage: 0x050c26, lean: 1 },
    whale:     { col: [1.1, 1.1, 1.15], em: 0x06080e, y: 1.85, rage: 0x041426, lean: 0.7 },
    bellwarden: { col: [1.25, 1.12, 0.98], em: 0x080603, metal: 0.5, rough: 0.85, rim: 0xffb040, ri: 0.3, rp: 2.8, y: 2.3, rigAll: 0.45, rig: [[/^Bone_0(01|02|03|20|21)$/, 0.2]], rage: 0x1c0c01, lean: 0.6 },
    clockmaster: { col: [1.45, 1.25, 1], em: 0x080502, metal: 0.45, rough: 0.8, rim: 0xffc860, ri: 0.4, rp: 2.6, y: 1.6, dy: -0.28, rage: 0x1c0c01, lean: 0.9 },
    mechwarden: { col: [1.35, 1.15, 0.98], em: 0x080502, metal: 0.45, rough: 0.8, rim: 0xff9a30, ri: 0.35, rp: 2.8, y: 2.38, rage: 0x240a02, lean: 0.6 },
    skywarden: { col: [0.72, 0.8, 0.94], em: 0x04070c, rim: 0x70b8ff, ri: 0.4, rp: 2.6, y: 2.38, rigAll: 0.6, rig: [[ARCH, 0], [/^Bone_0(01|02|15)$/, 0.3]], rage: 0x041838, lean: 0.6 },
    sporewarden: { rage: 0x02200f },   // 只改第二階段的顏色(原本整隻粉紅,跟青綠色的孢子特效打架),其他保留
    starwarden: { col: [1.25, 1.2, 1.25], em: 0x05040c, metal: 0.5, rim: 0x9a70ff, ri: 0.4, rp: 2.6, y: 2.38, rigAll: 0.5, rig: [[/^Bone_0(01|02|25|26)$/, 0.15]], rage: 0x120830, lean: 0.6 },
    chaostrue: { col: [1, 1, 1.05], em: 0x07060c, rim: 0xc070ff, ri: 0.4, rp: 2.4, y: 2.9, rigAll: 0.4, rig: [[/^Bone_0(01|02|03|20)$/, 0.2]], rage: 0x170524, lean: 0.55 }
  };
  M.FIT = FIT;

  /* ── 材質:乘亮貼圖 + 邊光 + 指定部位發光(共用同一支著色器,只差數字) ── */
  const T0 = { value: 0 }, lin = h => new THREE.Color(h).convertSRGBToLinear();
  const KEY = () => 'arc-monfit-1';
  function dress(mt, f) {
    mt.color.setRGB(f.col[0], f.col[1], f.col[2]);
    if (mt.emissive) mt.emissive.setHex(f.em);
    if (f.metal != null) mt.metalness = f.metal;
    if (f.rough != null) mt.roughness = f.rough;
    const g = f.glow, U = mt.userData.fitU = {
      uFitT: T0, uFitRim: { value: lin(f.rim || 0).multiplyScalar(f.rim ? f.ri : 0) }, uFitP: { value: f.rp || 2.5 },
      uFitSel: { value: new THREE.Vector3().fromArray(g ? g.sel : [0, 0, 0]) }, uFitM: { value: new THREE.Vector3(g ? g.lo : 1, g ? g.hi : 2, g && g.pulse || 0) },
      uFitG: { value: g ? lin(g.c).multiplyScalar(g.i) : new THREE.Color(0) }
    };
    mt.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.fragmentShader = 'uniform float uFitT, uFitP; uniform vec3 uFitRim, uFitSel, uFitM, uFitG;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        #ifdef USE_MAP
        { vec3 fb = texture2D( map, vUv ).rgb; float fm = smoothstep( uFitM.x, uFitM.y, dot( fb, uFitSel ) );
          totalEmissiveRadiance += uFitG * fm * ( 1.0 - uFitM.z * ( 0.5 + 0.5 * sin( uFitT * 3.4 + vViewPosition.y * 2.0 ) ) ); }
        #endif
        totalEmissiveRadiance += uFitRim * pow( 1.0 - clamp( abs( dot( normal, normalize( vViewPosition ) ) ), 0.0, 1.0 ), uFitP );`);
    };
    mt.customProgramCacheKey = KEY;
    mt.needsUpdate = true;
  }

  const use0 = G.useMonModel;
  G.useMonModel = function (body, md, e) {
    const r = use0.apply(this, arguments), f = M.on && FIT[e.type];
    if (!f) return r;
    try {
      if (f.col) body.traverse(o => { if (o.isMesh && o.material && o.material.color) { dress(o.material, f); o.userData.em = f.em; } });
      const m = body.children[0], s = f.size || 1;
      if (m && s !== 1) { m.scale.multiplyScalar(s); m.position.set(m.position.x * s, m.position.y * s + (1 - s) * (f.cy || 0), m.position.z * s); }
      if (m && f.dy) m.position.y += f.dy;
      if (f.y) e._fitY = f.y * (e.elite ? 1.25 : 1) * (e.mini ? 0.88 : 1);
      if (f.stamp) e._fitStamp = f.stamp;
      e._fit = f;
      if (e.rig && (f.rig || f.rigAll != null)) e.rig.list.forEach(b => { const h = (f.rig || []).find(x => x[0].test(b.o.name)); b.amp = h ? h[1] : f.rigAll == null ? 1 : f.rigAll; });
    } catch (err) { if (M.errs.length < 10) M.errs.push(e.type + ': ' + (err && err.message)); }
    return r;
  };

  /* 著色器先編好:模型一載好就編(不等怪出場那一格),而且留一份材質不丟,最後一隻倒下之後也不用重編。
     同一種組合(有沒有骨架、有哪些貼圖)只編一次。 */
  const pins = { R: null, k: {} };
  function pin(k, md) {
    const R = G.renderer, f = FIT[k]; if (!R || !R.compile || !G.scene || !G.camera || !f || !f.col) return;
    if (pins.R !== R) { pins.R = R; pins.k = {}; }
    const add = [];
    md.scene.traverse(o => {
      if (!o.isMesh || !o.material || !o.material.color) return;
      const m = o.material, key = [o.isSkinnedMesh, m.type, m.side, m.vertexColors, ...['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap'].map(q => !!m[q])].join();
      if (pins.k[key]) return;
      const mt = m.clone(); dress(mt, f); pins.k[key] = mt;
      const q = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, mt) : new THREE.Mesh(o.geometry, mt);
      if (o.isSkinnedMesh) q.bind(o.skeleton, o.bindMatrix);
      q.receiveShadow = o.receiveShadow; q.castShadow = o.castShadow; q.frustumCulled = false; add.push(q);
    });
    if (!add.length) return;
    add.forEach(q => G.scene.add(q));
    try { R.compile(G.scene, G.camera); } finally { add.forEach(q => G.scene.remove(q)); }
  }
  M.pins = pins;
  const load0 = G.loadMonsters;
  if (load0) G.loadMonsters = function () {
    const r = load0.apply(this, arguments);
    if (M.on && typeof setTimeout !== 'undefined') {
      let n = 0; const left = new Set(Object.keys(FIT));
      const look = () => { try { left.forEach(k => { const md = this._mon && this._mon[k]; if (md && md.scene) { left.delete(k); pin(k, md); } else if (!md) left.delete(k); }); } catch (err) { if (M.errs.length < 10) M.errs.push('pin: ' + (err && err.message)); left.clear(); } if (left.size && ++n < 60) setTimeout(look, 250); };
      setTimeout(look, 50);
    }
    return r;
  };

  /* 骨頭:石造的部分少彎一點(先照原本擺,再往原本的姿勢收回來) */
  const rig0 = G.poseRig;
  G.poseRig = function (e) {
    const r = rig0.apply(this, arguments);
    if (e._fit && (e._fit.rig || e._fit.rigAll != null)) e.rig.list.forEach(b => { if (b.amp < 1) b.o.quaternion.slerp(b.q0, 1 - b.amp); });
    return r;
  };

  /* ── 身體跟著出招動 ── */
  function lean(e, f, dt) {
    const S = e._fitP || (e._fitP = { x: 0, y: 0, kick: 0, hit: 0, cd: e.cd, fl: 0, s0: e.mesh.userData.body.scale.x }), b = e.mesh.userData.body;
    let tx = 0, ty = 0;
    if (e.boss) {
      const a = e.act, k = e.kit;
      if (a && a.rest) { tx = 0.2; }                                                              // 破綻:垂下來喘
      else if (k && k.charge) { tx = -0.17; ty = 0.1 + 0.05 * Math.sin(e.t * 9); }                 // 蓄力:往後仰、微微浮起
      else if (k && k.ult) tx = 0.1;
      else if (a) tx = 0.08;
    } else if (e.windup || e.winding) tx = -0.26;
    else if (e.charging || e.diving) tx = 0.3;
    if (S.cd != null && e.cd > S.cd + 0.5 && e.cd < 50) S.kick = 1;                                // 冷卻重算 = 剛出手
    S.cd = e.cd;
    if (e.flash > 0 && S.fl <= 0) S.hit = 1;
    S.fl = e.flash || 0;
    S.kick = Math.max(0, S.kick - dt * 3.2); S.hit = Math.max(0, S.hit - dt * 6);
    const q = 1 - Math.exp(-dt * 11);
    S.x += (tx + 0.3 * S.kick * (e.boss ? 0.6 : 1) - S.x) * q; S.y += (ty - S.y) * q;
    b.rotation.x = (S.x - 0.12 * S.hit) * f.lean;
    b.position.y += S.y * (e.boss ? 1.4 : 1);
    const sq = 0.05 * S.hit + 0.04 * S.kick;
    b.scale.set(S.s0 * (1 + sq * 0.6), S.s0 * (1 - sq), S.s0 * (1 + sq * 0.6));
  }
  const pose0 = G.poseEnemy;
  G.poseEnemy = function (e, frozen) {
    const r = pose0.apply(this, arguments), f = e._fit;
    if (!f) return r;
    try {
      const t = this.time || 0, dt = Math.max(0, Math.min(0.05, t - (e._fitT == null ? t : e._fitT)));
      e._fitT = t; T0.value = t;
      if (!frozen && f.lean) lean(e, f, dt);
      /* 第二階段:用自己的顏色,不要整隻粉紅(打中閃白、冰凍的藍照舊) */
      if (f.rage && e.mesh.userData.enrage && !(e.flash > 0) && !(e.st.freeze && e.st.freeze.t > 0)) e.mesh.userData.body.traverse(m => {
        if (!m.isMesh || m.userData.em === undefined) return;
        m.material.emissive.setHex(f.rage);
        const U = m.material.userData.fitU;
        if (U && !m.userData.fitRage) { m.userData.fitRage = true; U.uFitRim.value.multiplyScalar(2.2); }
      });
    } catch (err) { if (M.errs.length < 10) M.errs.push('pose ' + e.type + ': ' + (err && err.message)); }
    return r;
  };

  /* 會飛的怪射出來的東西:從嘴邊出去,0.35 秒內落到原本的高度(判定是平面的,不受影響) */
  const shot0 = G.enemyShot;
  if (shot0) G.enemyShot = function (x, z) {
    const b = shot0.apply(this, arguments);
    try { if (b && M.on) { const e = this.enemies.find(q => q._fit && !q.boss && q._fitY > 1.2 && Math.abs(q.x - x) < 0.01 && Math.abs(q.z - z) < 0.01); if (e) { b._fy = e._fitY - 0.15; b._ft0 = this.time || 0; } } } catch (e) { }
    return b;
  };
  const ps0 = G.poseEnemyShot;
  if (ps0) G.poseEnemyShot = function (b) {
    const r = ps0.apply(this, arguments);
    if (b && b._fy && b.mesh) { const k = 1 - Math.min(1, ((this.time || 0) - b._ft0) / 0.35); if (k > 0) b.mesh.position.y += (b._fy - 0.7) * k * k; }
    return r;
  };
})();
