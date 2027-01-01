/* ============================================
   秘儀地城 · 導演層的道具(04t0)
   ────────────────────────────────────────────
   招牌主體用的形狀:符文刻條(24 個古弗薩克符文)、劍、角、弓箭、月、卦爻、
   鯤鵬、莫邪劍、鉛殼與金箔、裂縫與日冕貼圖……全部是程式畫的原創幾何,
   第一次用到才建、之後共用(不會每招新建幾何)。
   ArcDirector.P.xxx(o) 回傳一個 THREE.Group(或材質、貼圖),由各流派的導演放進場景。
============================================ */

arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined') return;
  const D = ArcDirector, P = D.P = {};
  const K = () => D.K;
  const TAU = Math.PI * 2;

  /* ═════════ 古弗薩克符文:線段(0..1 方框,y 往上) ═════════ */
  P.RUNES = {
    fehu: [[0.35, 0, 0.35, 1], [0.35, 0.55, 0.75, 0.8], [0.35, 0.78, 0.72, 1]],
    uruz: [[0.3, 0, 0.3, 1], [0.3, 1, 0.72, 0.72], [0.72, 0.72, 0.72, 0]],
    thurisaz: [[0.35, 0, 0.35, 1], [0.35, 0.78, 0.7, 0.5], [0.7, 0.5, 0.35, 0.22]],
    ansuz: [[0.35, 0, 0.35, 1], [0.35, 1, 0.72, 0.76], [0.35, 0.74, 0.72, 0.5]],
    raidho: [[0.32, 0, 0.32, 1], [0.32, 1, 0.7, 0.8], [0.7, 0.8, 0.32, 0.56], [0.36, 0.56, 0.72, 0]],
    kenaz: [[0.68, 1, 0.3, 0.5], [0.3, 0.5, 0.68, 0]],
    gebo: [[0.22, 0, 0.78, 1], [0.78, 0, 0.22, 1]],
    wunjo: [[0.34, 0, 0.34, 1], [0.34, 1, 0.7, 0.8], [0.7, 0.8, 0.34, 0.58]],
    hagalaz: [[0.3, 0, 0.3, 1], [0.7, 0, 0.7, 1], [0.3, 0.66, 0.7, 0.36]],
    nauthiz: [[0.5, 0, 0.5, 1], [0.28, 0.66, 0.72, 0.4]],
    isa: [[0.5, 0, 0.5, 1]],
    jera: [[0.46, 0.96, 0.2, 0.72], [0.2, 0.72, 0.46, 0.48], [0.54, 0.52, 0.8, 0.28], [0.8, 0.28, 0.54, 0.04]],
    eihwaz: [[0.5, 0, 0.5, 1], [0.5, 1, 0.76, 0.8], [0.5, 0, 0.24, 0.2]],
    perthro: [[0.32, 0, 0.32, 1], [0.32, 0.86, 0.6, 0.66], [0.6, 0.66, 0.76, 0.88], [0.32, 0.14, 0.6, 0.34], [0.6, 0.34, 0.76, 0.12]],
    algiz: [[0.5, 0, 0.5, 1], [0.5, 0.55, 0.18, 0.95], [0.5, 0.55, 0.82, 0.95]],
    sowilo: [[0.66, 1, 0.3, 0.66], [0.3, 0.66, 0.7, 0.36], [0.7, 0.36, 0.34, 0]],
    tiwaz: [[0.5, 0, 0.5, 1], [0.5, 1, 0.18, 0.7], [0.5, 1, 0.82, 0.7]],
    berkano: [[0.34, 0, 0.34, 1], [0.34, 1, 0.7, 0.76], [0.7, 0.76, 0.34, 0.5], [0.34, 0.5, 0.7, 0.26], [0.7, 0.26, 0.34, 0]],
    ehwaz: [[0.24, 0, 0.24, 1], [0.76, 0, 0.76, 1], [0.24, 1, 0.5, 0.7], [0.5, 0.7, 0.76, 1]],
    mannaz: [[0.24, 0, 0.24, 1], [0.76, 0, 0.76, 1], [0.24, 1, 0.76, 0.6], [0.76, 1, 0.24, 0.6]],
    dagaz: [[0.2, 0, 0.2, 1], [0.8, 0, 0.8, 1], [0.2, 1, 0.8, 0], [0.2, 0, 0.8, 1]],
    othala: [[0.5, 1, 0.25, 0.64], [0.25, 0.64, 0.5, 0.3], [0.5, 0.3, 0.75, 0.64], [0.75, 0.64, 0.5, 1], [0.38, 0.47, 0.78, 0], [0.62, 0.47, 0.22, 0]]
  };
  /* 刻好的符文(厚度 d、線寬 w),已經把 0..1 移到中心 */
  P.runeGeo = (name, w, d) => K().geo('rune:' + name + ':' + (w || 0.12) + ':' + (d || 0.1), () => K().strokes(P.RUNES[name] || P.RUNES.isa, w || 0.12, d || 0.1));

  /* ═════════ 劍 ═════════
     刃沿 +Y,護手在 y=0,握柄往 -Y。L 刃長、W 刃寬。回傳 { g, blade, glyph } */
  P.swordGeo = (L, W, key) => K().geo('sword:' + key + ':' + L + ':' + W, () => {
    const h = W / 2, pts = [[-h, 0], [-h * 0.92, L * 0.62], [-h * 0.55, L * 0.88], [0, L], [h * 0.55, L * 0.88], [h * 0.92, L * 0.62], [h, 0]];
    const g = K().extrude(pts, W * 0.16, W * 0.06); if (g && g.userData) g.userData.tipY = L;   /* 劍尖在 +y:朝向檢查(tools/audit-facing.mjs)用 */
    return g;
  });
  P.sword = (o) => {
    const k = K(), T = THREE, g = new T.Group();
    const L = o.L || 2, W = o.W || 0.3;
    const steel = k.solid({ c: o.c || 0x46424e, e: o.e || 0xff8a30, h: 0xffffff, metal: 0.85, rim: 1.2, ns: 1.4, stripe: o.stripe || 0, glow: o.glow || 0 });
    const blade = k.mesh(P.swordGeo(L, W, o.key || 'a'), steel);
    g.add(blade);
    /* 刃口:一圈比刃大一點的亮邊(背面畫),在任何地板上都看得出刀形 */
    const edgeM = k.glow({ c: o.e || 0xff8a30, e: 0xfff0c0, a: o.edge == null ? 0.9 : o.edge, ov: 0.25, core: 0.6, side: THREE.BackSide });
    const edge = k.mesh(P.swordGeo(L, W, o.key || 'a'), edgeM, { s: [1.18, 1.03, 1.6] });
    edge.position.y = -L * 0.01;
    g.add(edge);
    const brass = k.solid({ c: o.hilt || 0x6a5030, e: 0xc08040, metal: 0.8, rim: 0.5 });
    const guard = k.mesh(k.geo('guard:' + W, () => k.boxes([[0, 0, 0, W * 4.2, W * 0.42, W * 0.6], [-W * 2.1, W * 0.2, 0, W * 0.5, W * 0.9, W * 0.62], [W * 2.1, W * 0.2, 0, W * 0.5, W * 0.9, W * 0.62]])), brass);
    g.add(guard);
    const grip = k.mesh(k.geo('grip:' + W, () => { const gg = new T.CylinderGeometry(W * 0.22, W * 0.26, W * 2.6, 8); gg.translate(0, -W * 1.5, 0); return gg; }), k.solid({ c: 0x2a1c14, e: 0x5a3020, rim: 0.4 }));
    g.add(grip);
    const pom = k.mesh(k.geo('pom:' + W, () => { const gg = new T.SphereGeometry(W * 0.42, 10, 8); gg.translate(0, -W * 3, 0); return gg; }), brass);
    g.add(pom);
    let glyph = null;
    if (o.rune) {
      glyph = k.mesh(P.runeGeo(o.rune, 0.13, 0.08), k.solid({ c: 0xffd890, e: o.e || 0xff8a30, glow: 1.4, rim: 0.4 }), { s: [W * 1.5, W * 1.5 * 1.3, W * 2.2] });
      glyph.position.set(0, L * 0.3, 0);
      g.add(glyph);
    }
    return { g, blade, edge, glyph, mats: [steel, brass] };
  };

  /* 揮劍的弧光扇:在 pivot 的 YZ 平面上,從角度 a0 到 a1、半徑 r0..r1 */
  P.fanTex = () => K().tex('fan', 64, 256, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.55, 'rgba(120,160,0,0.35)'); gr.addColorStop(0.86, 'rgba(255,255,0,0.9)'); gr.addColorStop(0.95, 'rgba(255,255,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
  });
  P.fanGeo = (r0, r1, a0, a1) => {
    const T = THREE, seg = 18, pos = [], uv = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (a1 - a0) * i / seg;
      const c = Math.cos(a), s = Math.sin(a);
      pos.push(0, c * r0, s * r0, 0, c * r1, s * r1);
      uv.push(i / seg, 0, i / seg, 1);
      if (i < seg) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  };

  /* ═════════ 地上的貼圖 ═════════ */
  /* 直線裂縫(灼熱直裂):r = 熱芯、g = 亮度;長條,往 +V 方向 */
  P.crackTex = (seed) => K().tex('crack:' + seed, 128, 512, (g, W, H) => {
    let s = seed * 9301 + 49297; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    g.clearRect(0, 0, W, H);
    const path = [];
    for (let y = H * 0.02; y < H * 0.98; y += H * 0.04) path.push([W / 2 + (rnd() - 0.5) * W * 0.22, y]);
    const stroke = (w, col, blur) => { g.shadowBlur = blur; g.shadowColor = col; g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); path.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); };
    stroke(W * 0.36, 'rgba(0,60,0,0.45)', W * 0.2);
    stroke(W * 0.16, 'rgba(120,160,0,0.95)', W * 0.08);
    stroke(W * 0.06, 'rgba(255,255,0,1)', 0);
    for (let i = 0; i < 9; i++) {
      const p = path[1 + Math.floor(rnd() * (path.length - 2))], sd = rnd() < 0.5 ? -1 : 1;
      g.shadowBlur = 0; g.strokeStyle = 'rgba(200,120,0,0.85)'; g.lineWidth = W * 0.035;
      g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + sd * W * (0.18 + rnd() * 0.2), p[1] + (rnd() - 0.5) * H * 0.06); g.stroke();
    }
  });
  /* 一條柔亮的直線(斬痕的熱芯、光刃) */
  P.lineTex = () => K().tex('line', 64, 256, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.42, 'rgba(160,140,0,0.7)'); gr.addColorStop(0.5, 'rgba(255,255,0,1)'); gr.addColorStop(0.58, 'rgba(160,140,0,0.7)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'destination-in';
    const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.08, 'rgba(0,0,0,1)'); v.addColorStop(0.9, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = v; g.fillRect(0, 0, W, H);
  });
  /* 日冕:圓盤 + 放射焰舌 */
  P.sunTex = () => K().tex('sun', 256, 256, (g, W) => {
    g.clearRect(0, 0, W, W); g.translate(W / 2, W / 2);
    for (let i = 0; i < 16; i++) {
      g.save(); g.rotate(i * TAU / 16 + (i % 2) * 0.1);
      const L = W * (i % 2 ? 0.36 : 0.48);
      const gr = g.createLinearGradient(0, 0, 0, -L); gr.addColorStop(0, 'rgba(255,255,0,1)'); gr.addColorStop(1, 'rgba(120,80,0,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(-W * 0.035, -W * 0.18); g.quadraticCurveTo(0, -L * 1.05, W * 0.035, -W * 0.18); g.fill(); g.restore();
    }
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, W * 0.22); gr.addColorStop(0, 'rgba(255,255,0,1)'); gr.addColorStop(0.7, 'rgba(255,220,0,0.9)'); gr.addColorStop(1, 'rgba(140,60,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, W * 0.24, 0, TAU); g.fill();
  });

  /* ═════════ 月(末日審判:黑月、月蝕印) ═════════ */
  P.eclipseTex = () => K().tex('eclipse', 256, 256, (g, W) => {
    g.clearRect(0, 0, W, W); g.translate(W / 2, W / 2);
    const gr = g.createRadialGradient(0, 0, W * 0.2, 0, 0, W * 0.5);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.32, 'rgba(255,255,0,0.95)'); gr.addColorStop(0.5, 'rgba(160,120,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(-W / 2, -W / 2, W, W);
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,1)'; g.beginPath(); g.arc(0, 0, W * 0.27, 0, TAU); g.fill();
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(0,40,0,0.96)'; g.beginPath(); g.arc(0, 0, W * 0.27, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,0,1)'; g.lineWidth = W * 0.012; g.beginPath(); g.arc(0, 0, W * 0.275, 0, TAU); g.stroke();
  });
  /* 羅馬數字鐘環(時間定格):十二格刻度 + 數字 */
  P.clockTex = () => K().tex('clock', 512, 512, (g, W) => {
    g.clearRect(0, 0, W, W); g.translate(W / 2, W / 2);
    g.strokeStyle = 'rgba(255,255,0,0.9)'; g.lineWidth = W * 0.008;
    [0.46, 0.4].forEach(r => { g.beginPath(); g.arc(0, 0, W * r, 0, TAU); g.stroke(); });
    const NUM = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    g.fillStyle = 'rgba(255,255,0,1)'; g.font = `bold ${Math.round(W * 0.045)}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 60; i++) {
      const a = i * TAU / 60, big = i % 5 === 0;
      g.beginPath(); g.moveTo(Math.sin(a) * W * 0.4, -Math.cos(a) * W * 0.4); g.lineTo(Math.sin(a) * W * (big ? 0.37 : 0.385), -Math.cos(a) * W * (big ? 0.37 : 0.385)); g.stroke();
      if (big) g.fillText(NUM[i / 5], Math.sin(a) * W * 0.43, -Math.cos(a) * W * 0.43);
    }
  });
  P.crescentGeo = () => K().geo('crescent', () => {
    const T = THREE, s = new T.Shape();
    s.absarc(0, 0, 0.5, Math.PI * 0.5, Math.PI * 1.5, false);
    s.absarc(0.18, 0, 0.4, Math.PI * 1.5, Math.PI * 0.5, true);
    return K().extrude(s, 0.08, 0.02);
  });

  /* ═════════ 角(牡羊)、鬃(獅子)、弓箭(射手) ═════════ */
  /* 羊角:往外捲的螺旋管,side = ±1 */
  P.hornGeo = (side) => K().geo('ramhorn:' + side, () => {
    const pts = [];
    for (let i = 0; i <= 22; i++) {
      const k = i / 22, a = k * Math.PI * 1.55, r = 0.55 * (1 - k * 0.55);
      pts.push(new THREE.Vector3(side * (0.15 + Math.sin(a) * r), 0.25 + (1 - Math.cos(a)) * r * 0.55 - k * 0.15, 0.25 - k * 0.6 + Math.cos(a) * 0.12));
    }
    return K().taper(pts, 0.17, 0.035, 40, 8);
  });
  /* 鬃毛焰瓣:一片往外翹的火舌 */
  P.flameBladeGeo = () => K().geo('flameblade', () => K().extrude(K().smooth([[0, 0], [0.16, 0.25], [0.12, 0.6], [0.28, 0.95], [0.02, 0.75], [-0.1, 0.45], [-0.14, 0.18]], 5), 0.05, 0.015));
  /* 獅頭側影 */
  P.lionGeo = () => K().geo('lion', () => K().extrude(K().smooth([
    [0, 1.0], [0.35, 0.95], [0.62, 0.8], [0.82, 0.55], [0.9, 0.25], [0.82, -0.05], [0.95, -0.3], [0.7, -0.55], [0.4, -0.62], [0.32, -0.85],
    [0.1, -0.9], [-0.1, -0.85], [-0.25, -0.62], [-0.55, -0.45], [-0.8, -0.2], [-0.92, 0.12], [-0.85, 0.45], [-0.65, 0.75], [-0.35, 0.95]], 4), 0.1, 0.03));
  /* 獅頭線稿(金色,r = 亮線):一圈火焰鬃、臉、耳、眼、鼻、嘴 */
  P.lionTex = () => K().tex('lionhead', 512, 512, (g, W) => {
    g.clearRect(0, 0, W, W); g.translate(W / 2, W / 2);
    const n = 22;
    g.beginPath();
    for (let i = 0; i <= n * 2; i++) {
      const a = i / (n * 2) * TAU, r = W * (i % 2 ? 0.3 : 0.47) * (1 + (i % 4 === 0 ? 0.04 : 0));
      const px = Math.sin(a) * r, py = -Math.cos(a) * r * 1.02;
      i ? g.lineTo(px, py) : g.moveTo(px, py);
    }
    const gr = g.createRadialGradient(0, 0, W * 0.15, 0, 0, W * 0.48); gr.addColorStop(0, 'rgba(200,120,0,0.9)'); gr.addColorStop(1, 'rgba(120,40,0,0.85)');
    g.fillStyle = gr; g.fill();
    g.strokeStyle = 'rgba(255,255,0,1)'; g.lineWidth = W * 0.012; g.lineJoin = 'round'; g.stroke();
    g.fillStyle = 'rgba(70,20,0,0.95)'; g.beginPath(); g.ellipse(0, W * 0.03, W * 0.22, W * 0.25, 0, 0, TAU); g.fill();
    g.stroke();
    [-1, 1].forEach(s => {
      g.beginPath(); g.moveTo(s * W * 0.12, -W * 0.2); g.lineTo(s * W * 0.2, -W * 0.3); g.lineTo(s * W * 0.22, -W * 0.15); g.stroke();
      g.save(); g.fillStyle = 'rgba(255,255,0,1)'; g.beginPath(); g.ellipse(s * W * 0.085, -W * 0.03, W * 0.035, W * 0.018, s * 0.35, 0, TAU); g.fill(); g.restore();
    });
    g.beginPath(); g.moveTo(-W * 0.04, W * 0.07); g.lineTo(W * 0.04, W * 0.07); g.lineTo(0, W * 0.11); g.closePath(); g.fillStyle = 'rgba(255,255,0,1)'; g.fill();
    g.beginPath(); g.moveTo(0, W * 0.11); g.lineTo(0, W * 0.16); g.moveTo(-W * 0.07, W * 0.19); g.quadraticCurveTo(0, W * 0.15, W * 0.07, W * 0.19); g.stroke();
  });
  /* 弓:半月弧管 + 弦 */
  P.bowGeo = () => K().geo('bow', () => {
    const pts = []; for (let i = 0; i <= 16; i++) { const a = -1.1 + 2.2 * i / 16; pts.push(new THREE.Vector3(Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.55 + 0.3)); }
    return K().taper(pts, 0.06, 0.06, 32, 6);
  });
  P.arrowGeo = () => K().geo('arrow', () => {
    const T = THREE;
    const shaft = new T.CylinderGeometry(0.035, 0.035, 1.3, 6); shaft.rotateX(Math.PI / 2);
    const head = new T.ConeGeometry(0.11, 0.32, 6); head.rotateX(Math.PI / 2); head.translate(0, 0, 0.8);
    const f1 = new T.BoxGeometry(0.02, 0.18, 0.28); f1.translate(0, 0.06, -0.55);
    const f2 = new T.BoxGeometry(0.18, 0.02, 0.28); f2.translate(0.06, 0, -0.55);
    return K().merge([shaft, head, f1, f2]);
  });

  /* ═════════ 卦爻(易經):陽爻一條、陰爻斷成兩段 ═════════ */
  P.trigramGeo = (lines) => K().geo('tri:' + lines.join(''), () => {
    const b = [];
    lines.forEach((yang, i) => {
      const y = (i - 1) * 0.34;   // 由下往上
      if (yang) b.push([0, y, 0, 1, 0.18, 0.12]);
      else { b.push([-0.3, y, 0, 0.4, 0.18, 0.12]); b.push([0.3, y, 0, 0.4, 0.18, 0.12]); }
    });
    return K().boxes(b);
  });
  P.TRI = { qian: [1, 1, 1], kun: [0, 0, 0], zhen: [1, 0, 0], xun: [0, 1, 1], kan: [0, 1, 0], li: [1, 0, 1], gen: [0, 0, 1], dui: [1, 1, 0] };
  /* 冰裂(地上):放射裂紋 */
  P.iceCrackTex = () => K().tex('icecrack', 512, 512, (g, W) => {
    g.clearRect(0, 0, W, W); g.translate(W / 2, W / 2);
    let s = 7; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    const branch = (x, y, a, L, w, d) => {
      if (d > 3 || L < W * 0.02) return;
      let px = x, py = y; g.lineWidth = w; g.beginPath(); g.moveTo(px, py);
      const n = 5;
      for (let i = 0; i < n; i++) { a += (rnd() - 0.5) * 0.5; px += Math.cos(a) * L / n; py += Math.sin(a) * L / n; g.lineTo(px, py); }
      g.stroke();
      if (rnd() < 0.8) branch(px, py, a + (rnd() - 0.5) * 1.4, L * 0.55, w * 0.65, d + 1);
      if (rnd() < 0.5) branch(px, py, a + (rnd() - 0.5) * 1.4, L * 0.45, w * 0.6, d + 1);
    };
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(80,200,0,0.6)'; g.shadowColor = 'rgba(0,120,0,1)'; g.shadowBlur = W * 0.02;
    for (let i = 0; i < 11; i++) branch(0, 0, i * TAU / 11 + rnd() * 0.3, W * (0.28 + rnd() * 0.16), W * 0.014, 0);
    g.shadowBlur = 0; g.strokeStyle = 'rgba(255,255,0,0.95)'; s = 7;
    for (let i = 0; i < 11; i++) branch(0, 0, i * TAU / 11 + rnd() * 0.3, W * (0.28 + rnd() * 0.16), W * 0.005, 0);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, W * 0.5); gr.addColorStop(0, 'rgba(60,140,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalCompositeOperation = 'destination-over'; g.fillStyle = gr; g.beginPath(); g.arc(0, 0, W * 0.5, 0, TAU); g.fill();
  });
  /* 冰雹:不規則的冰晶塊 */
  P.hailGeo = (i) => K().geo('hail:' + i, () => {
    const g = new THREE.IcosahedronGeometry(0.5, 0);
    const P2 = g.attributes.position; let s = 3 + i * 11; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let k = 0; k < P2.count; k++) { const f = 0.75 + rnd() * 0.5; P2.setXYZ(k, P2.getX(k) * f, P2.getY(k) * f * 1.2, P2.getZ(k) * f); }
    g.computeVertexNormals(); return g;
  });
  /* 火舌(從裂縫竄起):一片細長的扭曲焰 */
  P.tongueGeo = () => K().geo('tongue', () => K().extrude(K().smooth([[0, 0], [0.12, 0.2], [0.07, 0.55], [0.16, 0.85], [0, 1.25], [-0.06, 0.8], [-0.13, 0.45], [-0.1, 0.15]], 5), 0.03, 0.01));

  /* ═════════ 鯤、鵬、莫邪(天干地支) ═════════ */
  P.kunGeo = () => K().geo('kun', () => K().extrude(K().smooth([
    [1.0, 0.02], [0.88, 0.3], [0.6, 0.45], [0.25, 0.5], [0.05, 0.72], [-0.12, 0.5], [-0.45, 0.36], [-0.72, 0.18], [-0.86, 0.12], [-1.18, 0.6], [-1.05, 0.05],
    [-1.18, -0.5], [-0.86, -0.1], [-0.6, -0.2], [-0.3, -0.36], [-0.1, -0.52], [0.05, -0.36], [0.4, -0.4], [0.75, -0.3], [0.95, -0.15]], 3), 0.22, 0.04));
  P.wingGeo = () => K().geo('pengwing', () => K().extrude(K().smooth([
    [0, 0], [0.4, 0.22], [0.9, 0.46], [1.45, 0.62], [1.9, 0.6], [1.7, 0.4], [1.95, 0.3], [1.65, 0.18], [1.85, 0.04], [1.5, -0.04], [1.6, -0.18], [1.2, -0.16], [0.75, -0.12], [0.3, -0.08]], 4), 0.05, 0.02));
  /* 莫邪:細長、刃上有水紋的劍(刃沿 +Z,方便當子彈) */
  P.moyeGeo = () => K().geo('moye', () => {
    const g = P.swordGeo(1.35, 0.17, 'moye').clone();
    const T = THREE;
    const guard = new T.BoxGeometry(0.42, 0.06, 0.08);
    const grip = new T.CylinderGeometry(0.035, 0.04, 0.32, 6); grip.translate(0, -0.18, 0);
    const m = K().merge([g, guard, grip]);
    m.rotateX(Math.PI / 2);
    return m;
  });
  P.waveTex = () => K().tex('wave', 512, 128, (g, W, H) => {
    g.clearRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,0,1)'); gr.addColorStop(0.25, 'rgba(180,220,0,0.9)'); gr.addColorStop(0.7, 'rgba(40,140,0,0.55)'); gr.addColorStop(1, 'rgba(0,60,0,0)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 4) g.lineTo(x, H * 0.18 + Math.sin(x / W * TAU * 6) * H * 0.07 + Math.sin(x / W * TAU * 17) * H * 0.03);
    g.lineTo(W, H); g.fill();
  });

  /* ═════════ 煉金:鉛殼、金箔、土星符號 ═════════ */
  P.shellGeo = () => K().geo('leadshell', () => {
    const g = new THREE.IcosahedronGeometry(0.62, 2);
    const p = g.attributes.position; let s = 5; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
    for (let i = 0; i < p.count; i++) { const f = 0.94 + rnd() * 0.12; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 1.12, p.getZ(i) * f); }
    g.computeVertexNormals(); return g;
  });
  P.leafGeo = () => K().geo('goldleaf', () => K().extrude([[0, 0], [0.12, 0.03], [0.16, 0.14], [0.05, 0.2], [-0.06, 0.13]], 0.01, 0));
});

/* ═════════ 共用的演出段落(各派拿來組合,不是通用層) ═════════ */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined') return;
  const D = ArcDirector, P = D.P, F = D.F = {};
  const K = () => D.K;
  const TAU = Math.PI * 2;
  /* 地上的焰舌叢:跟著地形 z 活多久就燒多久;每一跳(tick)整片竄高一下;結束時縮回、留焦痕。
     o: { n, c, e, pattern(貼圖,焦痕的形狀), lines(焰舌沿著放射線長) } */
  F.fireSea = (z, o) => {
    o = o || {};
    const k = K(), T = THREE, g = k.group();
    g.position.set(z.x, 0, z.z);
    const n = k.n(o.n || Math.round(6 + z.r * 4));
    const mat = k.glow({ c: o.c || 0xff5010, e: o.e || 0xffd060, a: 0.95, ov: 0.45, core: 0.55 });
    const tongues = [];
    for (let i = 0; i < n; i++) {
      const a = o.lines ? (Math.floor(Math.random() * o.lines) / o.lines) * TAU + (Math.random() - 0.5) * 0.12 : Math.random() * TAU;
      const d = Math.sqrt(0.08 + Math.random() * 0.92) * z.r * 0.92;
      const m = k.mesh(P.tongueGeo(), mat, { x: Math.sin(a) * d, y: 0, z: Math.cos(a) * d, ro: 7 });
      m.rotation.order = 'YXZ'; m.rotation.set(0.75, (Math.random() - 0.5) * 0.7, 0);
      m.userData.s = 0.9 + Math.random() * 0.8; m.userData.ph = Math.random() * TAU; m.userData.d0 = Math.random() * 0.25;
      m.scale.setScalar(0.01);
      g.add(m); tongues.push(m);
    }
    /* 地面的熔光(火海的範圍就是這一片) */
    const glow = k.decal(k.soft(), 0, 0, { r: z.r * 1.15, c: o.c || 0xff4a10, e: o.e || 0xffb050, a: 0.0, ov: 0.25, y: 0.05 });
    g.add(glow);
    let pat = null;
    if (o.pattern) { pat = k.decal(o.pattern, 0, 0, { r: z.r, c: o.pc || 0x401000, e: o.pe || 0xff8030, a: 0.85, ov: 0.6, scroll: 1.2, rot: o.rot || 0 }); g.add(pat); }
    const st = { pulse: 0 };
    z._sea = st;
    const life = (z.max || z.life || 3) + 0.5;
    k.put(g, life, (kk, dt, it, obj, t) => {
      if (!st.end && (z.life <= 0 || !k.G().zones.includes(z))) st.end = t;
      const live = st.end == null;
      st.pulse = Math.max(0, st.pulse - dt * 3.2);
      const grow = k.ease.out(k.clamp(t / 0.35, 0, 1)), fade = live ? 1 : 1 - k.clamp((t - st.end) / 0.45, 0, 1);
      tongues.forEach(m => {
        const u = m.userData, w = k.clamp((t - u.d0) / 0.3, 0, 1);
        const fl = 1 + Math.sin(t * 11 + u.ph) * 0.12 + st.pulse * 0.55;
        m.scale.set(u.s * w * fade, u.s * w * fade * fl * (1.1 + st.pulse * 0.5), u.s * w * fade);
      });
      if (pat) { k.alpha(pat, 0.85 * grow * (live ? 1 : fade)); }
      k.alpha(glow, (0.55 + 0.25 * st.pulse + Math.sin(t * 7) * 0.05) * grow * fade);
      if (live) for (let q = 0; q < 2; q++) if (Math.random() < dt * (8 + z.r * 5)) {
        const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * z.r;
        k.p({ x: z.x + Math.sin(a) * d, y: 0.25, z: z.z + Math.cos(a) * d, vx: 0, vy: 1.4 + Math.random() * 1.6, vz: 0, cell: 'flame', color: 0xffe8b0, color1: o.c || 0xff4010, size: 0.9 + st.pulse * 0.5, size1: 0.1, life: 0.55, rot: 0 });
      }
      if (!live && t - st.end < dt * 1.5) for (let i = 0; i < k.n(6); i++) {
        const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * z.r;
        k.p({ x: z.x + Math.sin(a) * d, y: 0.3, z: z.z + Math.cos(a) * d, vx: 0, vy: 0.5, vz: 0, cell: 'smoke', color: 0x3a3030, size: 0.9, size1: 1.8, life: 1, alpha: 0.4, blend: 1, fadeIn: 0.1 });
      }
      if (!live && t - st.end > 0.5) it.dead = true;
    });
    return st;
  };
  F.pulse = (z) => { if (z && z._sea) z._sea.pulse = 1; };
  /* 一圈往外的碎片(破碎、裂開) */
  F.shards = (x, y, z, o) => {
    const k = K();
    k.spray(x, y, z, Object.assign({ n: 8, cell: 'shard', color: 0xffffff, color1: 0x8080ff, speed: 5, size: 0.4, size1: 0.15, life: 0.5, grav: -10, spin: 10, blend: 1, up: 0.6 }, o || {}));
  };
});

/* ═════════ 共用演出段落 · 二(0.74):跟隨、地刺、冰殼、頭頂圖記、閃電、繩索、地面波 ═════════
   這些是「零件」,每一招自己決定用哪幾個、怎麼排拍子、配什麼主體形狀;不是一個萬用特效。 */
arcVfx2Defer(() => {
  if (typeof ArcDirector === 'undefined') return;
  const D = ArcDirector, P = D.P, F = D.F;
  const K = () => D.K;
  const TAU = Math.PI * 2;

  /* 跟著位置走:pos() 回 {x,z}(或 null 代表目標沒了,0.25 秒內收掉)。upd(k,dt,it,obj,t,fade) */
  F.follow = (obj, life, pos, upd, out) => {
    const k = K(); let gone = null;
    const p0 = pos(); if (p0) { obj.position.x = p0.x; obj.position.z = p0.z; }
    return k.put(obj, life, (kk, dt, it, o, t) => {
      const p = gone == null ? pos() : null;
      if (p) { obj.position.x = p.x; obj.position.z = p.z; } else if (gone == null) gone = t;
      const f = gone == null ? 1 : 1 - (t - gone) / (out || 0.25);
      if (f <= 0) { it.dead = true; return; }
      if (upd) upd(kk, dt, it, o, t, f);
    });
  };
  F.heroPos = () => { const G = K().G(); return G ? { x: G.p.x, z: G.p.z } : null; };

  /* ── 地刺的形狀(四種,各自有輪廓) ── */
  const jit = (g, amt, seed) => {
    const P0 = g.attributes.position; let s = seed * 9301 + 49297;
    const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const map = new Map();
    for (let i = 0; i < P0.count; i++) {
      const key = P0.getX(i).toFixed(3) + P0.getY(i).toFixed(3) + P0.getZ(i).toFixed(3);
      let d = map.get(key); if (!d) { d = [(rnd() - 0.5) * amt, (rnd() - 0.5) * amt * 0.5, (rnd() - 0.5) * amt]; map.set(key, d); }
      if (P0.getY(i) > 0.01) P0.setXYZ(i, P0.getX(i) + d[0], P0.getY(i) + d[1], P0.getZ(i) + d[2]);
    }
    g.computeVertexNormals(); return g;
  };
  P.spikeGeo = (kind, v) => K().geo('spk:' + kind + ':' + (v || 0), () => {
    const T = THREE; v = v || 0;
    if (kind === 'ice') {            // 六角冰棱柱 + 尖頭(稍微歪)
      const a = new T.CylinderGeometry(0.22, 0.3, 1.0, 6, 1); a.translate(0, 0.5, 0);
      const b = new T.ConeGeometry(0.22, 0.8, 6, 1); b.translate(0, 1.4, 0);
      const g = K().merge([a, b]); g.rotateZ((v - 1) * 0.08); return jit(g, 0.06, v + 3);
    }
    if (kind === 'stele') {          // 石碑:方柱、頂端斜切
      const g = new T.BoxGeometry(0.62, 2.0, 0.32, 1, 3, 1); g.translate(0, 1.0, 0);
      const P0 = g.attributes.position; for (let i = 0; i < P0.count; i++) if (P0.getY(i) > 1.9) P0.setY(i, P0.getY(i) + P0.getX(i) * 0.35);
      return jit(g, 0.05, v + 7);
    }
    if (kind === 'rune') {           // 符文尖碑:四稜尖柱,細長
      const g = new T.ConeGeometry(0.28, 2.2, 4, 3); g.translate(0, 1.1, 0); g.rotateY(Math.PI / 4);
      return jit(g, 0.08, v + 11);
    }
    const g = new T.ConeGeometry(0.34, 1.5, 7, 3); g.translate(0, 0.75, 0);   // 岩刺:不規則、粗糙
    return jit(g, 0.22, v + 1);
  });
  const SPK = {
    rock: { c: 0xa08c74, e: 0xffd090, h: 0xffffff, rim: 0.7, ns: 4 },
    ice: { c: 0x8ec8f0, e: 0xe8fbff, h: 0xffffff, rim: 1.4, ns: 2, ov: 0.85, metal: 0.6 },
    stele: { c: 0x8a867e, e: 0xffc860, h: 0xffffff, rim: 0.6, ns: 3 },
    rune: { c: 0x6c58a0, e: 0xe0c8ff, h: 0xf0e8ff, rim: 1.3, ns: 3 }
  };
  /* 一根地刺:破土(0.09 秒彈出)、停、縮回並溶解。o: kind, s, c, e, glow, hold, tilt, rune(刻在正面的符文) */
  F.spike = (x, z, o) => {
    o = o || {};
    const k = K(), kind = o.kind || 'rock', base = SPK[kind];
    const g = k.group(); g.position.set(x, 0, z);
    const mat = k.solid(Object.assign({}, base, { c: o.c || base.c, e: o.e || base.e, glow: o.glow || 0 }));
    const m = k.mesh(P.spikeGeo(kind, Math.floor(Math.random() * 3)), mat);
    m.rotation.order = 'YXZ'; m.rotation.set(o.tilt == null ? (Math.random() - 0.5) * 0.35 : o.tilt, o.ry != null ? o.ry : Math.random() * TAU, (Math.random() - 0.5) * 0.25);
    g.add(m);
    if (o.rune) {
      const r = k.mesh(P.runeGeo(o.rune, 0.12, 0.06), k.solid({ c: 0x201810, e: o.re || 0xffc860, glow: 1.2, rim: 0 }), { s: 0.42 });
      r.position.set(0, kind === 'stele' ? 1.05 : 0.9, kind === 'stele' ? 0.17 : 0.2); m.add(r);
    }
    const S0 = o.s || 1, hold = o.hold == null ? 0.35 : o.hold, life = 0.09 + hold + 0.35;
    m.scale.set(S0, 0.01, S0);
    k.put(g, life, (kk, dt, it, obj, t) => {
      const up = k.clamp(t / 0.09, 0, 1), down = k.clamp((t - 0.09 - hold) / 0.35, 0, 1);
      m.scale.set(S0 * (1 - down * 0.3), S0 * Math.max(0.01, k.ease.back(up) * (1 - down * 0.6)), S0 * (1 - down * 0.3));
      m.position.y = -down * 0.9 * S0;
      k.U(m, 'uDis', down * 0.9);
      if (o.glowT) k.U(m, 'uGlow', (o.glow || 0) + Math.max(0, 1 - t / 0.25) * o.glowT);
    });
    /* 破土:碎石往外、一小團塵 */
    if (!o.quiet) {
      k.spray(x, 0.15, z, { n: o.dn || 5, cell: kind === 'ice' ? 'shard' : 'shard', color: kind === 'ice' ? 0xe8f8ff : 0x9a8468, color1: kind === 'ice' ? 0x80b8e0 : 0x4a3a2a, speed: 3.5, size: 0.22, size1: 0.08, life: 0.45, grav: -12, spin: 9, blend: 1, up: 0.9 });
      k.p({ x, y: 0.2, z, vx: 0, vy: 0.4, vz: 0, cell: 'smoke', color: kind === 'ice' ? 0xd8ecf8 : 0x8a7a64, size: 0.8 * S0, size1: 1.6 * S0, life: 0.6, alpha: 0.4, blend: 1, fadeIn: 0.05 });
    }
    return m;
  };

  /* 冰殼(或任何殼):包住一隻怪、跟著牠,dur 秒後碎掉。o: c, e, a, dur, shatter(碎時回呼) */
  P.shellGeo2 = () => K().geo('shell2', () => { const g = new THREE.IcosahedronGeometry(1, 1); return jit(g, 0.25, 5); });
  F.shell = (e, o) => {
    o = o || {};
    const k = K(), r = (e.r || 0.5) * (o.s || 1.35);
    const g = k.group();
    const m = k.mesh(P.shellGeo2(), k.solid({ c: o.c || 0x9fd4f4, e: o.e || 0xf0ffff, h: 0xffffff, rim: 1.6, ov: o.ov == null ? 0.55 : o.ov, a: o.a == null ? 0.8 : o.a, metal: 0.7, ns: 1.5, depth: false }), { y: k.eh(e) * 0.8, ro: 8 });
    m.scale.set(r, r * 1.15, r); g.add(m);
    const dur = o.dur || 2;
    F.follow(g, dur + 0.05, k.trackE(e), (kk, dt, it, obj, t, f) => {
      const inK = k.clamp(t / 0.12, 0, 1);
      k.U(m, 'uDis', (1 - inK) * 0.8 + (1 - f) * 0.9);
      m.scale.set(r * (0.6 + 0.4 * k.ease.back(inK)), r * 1.15 * (0.6 + 0.4 * k.ease.back(inK)), r * (0.6 + 0.4 * k.ease.back(inK)));
      if (kk >= 0.98 && !it._sh) { it._sh = 1; F.shards(obj.position.x, k.eh(e), obj.position.z, { n: 9, color: o.e || 0xf0ffff, color1: o.c || 0x80c0f0, speed: 4.5 }); if (o.shatter) o.shatter(obj.position); }
    });
    return g;
  };

  /* 頭頂圖記:怪頭上的小圖(發呆、致盲、弱攻、易傷…),跟著同一隻怪,dur 秒 */
  F.icon = (e, map, o) => {
    o = o || {};
    const k = K(), b = k.board(map, { c: o.c || 0xffffff, e: o.e || 0xffffff, ov: o.ov == null ? 0.8 : o.ov, ro: 14, w: o.w || 0.8, h: o.w || 0.8 });
    const g = k.group(); g.add(b);
    const y0 = k.eh(e) + (o.y || 1.0);
    F.follow(g, o.dur || 1.5, k.trackE(e), (kk, dt, it, obj, t, f) => {
      k.face(b);
      const inK = k.ease.back(k.clamp(t / 0.18, 0, 1)), outK = k.seg(kk, 0.85, 1);
      b.position.y = y0 + Math.sin(t * (o.bob || 4)) * 0.06;
      const s = (o.w || 0.8) * inK * (1 - outK * 0.5);
      b.scale.set(s, s, 1); if (o.spin) b.rotateZ(t * o.spin);
      k.alpha(b, f * (1 - outK));
    });
    return b;
  };

  /* 閃電(有粗細的鋸齒管):w 粗細、fork 分岔數、life 存在時間、jag 抖動 */
  F.bolt = (x1, y1, z1, x2, y2, z2, o) => {
    o = o || {};
    const k = K(), T = THREE;
    /* 3.73.0:目標已經不在(座標是 NaN)時不畫 —— 以前會在 TubeGeometry 裡出錯,累積 6 次就讓整個 2.0 退回原本的 */
    if (![x1, y1, z1, x2, y2, z2].every(Number.isFinite)) return k.group();
    const mk = (ax, ay, az, bx, by, bz, w, jag) => {
      const L = Math.hypot(bx - ax, by - ay, bz - az), n = Math.max(3, Math.round(L * 2.2));
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, j = (i === 0 || i === n) ? 0 : jag;
        pts.push(new T.Vector3(ax + (bx - ax) * t + (Math.random() - 0.5) * j, ay + (by - ay) * t + (Math.random() - 0.5) * j * 0.6, az + (bz - az) * t + (Math.random() - 0.5) * j));
      }
      return { geo: k.taper(pts, w, w * 0.45, n * 2, 5), pts };
    };
    const g = k.group();
    const mat = k.glow({ c: o.c || 0x6080ff, e: o.e || 0xf0f4ff, a: 1, ov: 0.15, core: 1 });
    const main = mk(x1, y1, z1, x2, y2, z2, o.w || 0.08, o.jag == null ? 0.5 : o.jag);
    g.add(k.mesh(main.geo, mat, { ro: 15 }));
    for (let f = 0; f < (o.fork || 0); f++) {
      const p = main.pts[1 + Math.floor(Math.random() * (main.pts.length - 2))];
      const a = Math.random() * TAU, L = 0.8 + Math.random() * 1.4;
      g.add(k.mesh(mk(p.x, p.y, p.z, p.x + Math.sin(a) * L, p.y - Math.random() * 0.8, p.z + Math.cos(a) * L, (o.w || 0.08) * 0.5, 0.35).geo, mat, { ro: 15 }));
    }
    k.put(g, o.life || 0.22, (kk) => { k.alpha(g, (1 - kk) * (0.65 + Math.random() * 0.35)); });
    return g;
  };

  /* 繩索/鏈:每格從 a() 拉到 b() 的一根圓管(勾索、鎖鏈、絲線) */
  F.rope = (a, b, o) => {
    o = o || {};
    const k = K(), T = THREE;
    const geo = k.geo('ropeUnit', () => { const g = new T.CylinderGeometry(1, 1, 1, 6, 1, true); g.translate(0, 0.5, 0); g.rotateX(Math.PI / 2); return g; });
    const m = k.mesh(geo, o.mat || k.solid({ c: o.c || 0xc8a060, e: o.e || 0xffe0a0, glow: o.glow || 0.3, rim: 0.8, stripe: o.stripe || 0 }), { ro: 9 });
    const v = new T.Vector3();
    k.put(m, o.life || 0.5, (kk, dt, it, obj, t) => {
      const A = a(t, kk), B = b(t, kk);
      if (!A || !B) { it.dead = true; return; }
      m.position.set(A.x, A.y, A.z); v.set(B.x, B.y, B.z); m.lookAt(v);
      const L = Math.hypot(B.x - A.x, B.y - A.y, B.z - A.z), w = (o.w || 0.05) * (o.wk ? o.wk(t, kk) : 1);
      m.scale.set(w, w, Math.max(0.01, L));
      if (o.upd) o.upd(t, kk, m);
    });
    return m;
  };

  /* 地面往外的一圈波(一律有明確的內外邊,用來對齊真實半徑) */
  F.ring = (x, z, r, o) => {
    o = o || {};
    const k = K(), d = k.decal(o.map || k.ringTex(), x, z, { r: 1, c: o.c || 0xffffff, e: o.e || 0xffffff, a: 1, ov: o.ov == null ? 0.3 : o.ov, y: o.y || 0.08, rot: o.rot || 0 });
    const r0 = o.r0 == null ? r * 0.3 : o.r0;
    k.put(d, o.life || 0.4, (kk) => { const s = r0 + (r - r0) * k.ease.out(kk); d.scale.set(s * 2, 1, s * 2); k.alpha(d, (o.a || 1) * (1 - k.ease.in(kk))); });
    return d;
  };

  /* 引擎的繞身物(orbitAdd)長相藏起來,交給導演畫:回傳這一招的那幾顆 */
  F.orbits = (G, key) => (G.orbit || []).filter(o => o.cx === key && !o._dirSeen && (o._dirSeen = 1)).map(o => { if (o.mesh) o.mesh.visible = false; return o; });
  /* 分身(decoy)也一樣 */
  F.decoys = (G, made) => ((made && made.decoys) || []).map(d => { if (d.mesh) d.mesh.visible = false; return d; });
  /* 符文刻條變成會發光的物件 */
  F.rune = (name, o) => {
    o = o || {};
    const k = K();
    return k.mesh(P.runeGeo(name, o.w || 0.12, o.d || 0.08), k.solid({ c: o.c || 0x2a2018, e: o.e || 0xffc860, glow: o.glow == null ? 1 : o.glow, rim: o.rim == null ? 0.6 : o.rim, dis: o.dis || 0 }), { s: o.s || 1, ro: o.ro });
  };
});
