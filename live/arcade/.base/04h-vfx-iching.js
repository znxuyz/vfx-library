/* ============================================
   秘儀地城 · 易經卜卦的特效
   ────────────────────────────────────────────
   調性:水墨 —— 黑墨、宣紙白、一點朱砂紅。出手時頭上蓋一枚朱紅的
   卦印(三爻;組合是六爻),地上暈開一灘墨;打中時濺墨點;
   招式是一筆一筆的筆刷、旋轉的太極與八卦、水墨畫的山。
   墨是「一般混合」(會蓋住地板變暗),光是「加亮」,兩種一起才有水墨感。
============================================ */

(() => {
  const V = ArcVfx;
  const rand = (a, b) => a + Math.random() * (b - a);
  const INK = 0x101018, PAPER = 0xf4eedc, VERM = 0xe8432e, GOLD = 0xe8c070, JADE = 0x6ac8a0;
  const FIRE = 0xff6a30, WATER = 0x4aa8ff, ICE = 0x8fdcff, THUNDER = 0xa8c0ff, WIND = 0xa0f0c8, POISON = 0x8ad040;

  /* 每一卦的三爻(由下往上,1 陽 0 陰) */
  const LINES = { qian: '111', kun: '000', zhen: '100', kan: '010', gen: '001', xun: '011', li: '101', dui: '110' };

  /* ─── 畫出來的圖 ─── */
  /* 朱紅卦印:方形、邊有點毛,中間用宣紙白刻出爻(3 或 6 條) */
  const sealTex = lines => V.paint('iseal:' + lines, 128, 128, (g, w, h) => {
    const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(lines.length * 7 + parseInt(lines || '0', 2) + 3);
    g.fillStyle = '#d23a26';
    g.beginPath();
    const m = 8;
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, side = Math.min(3, Math.floor(t * 4)), f = t * 4 - side;
      const pts = [[m, m], [w - m, m], [w - m, h - m], [m, h - m], [m, m]];
      const [x0, y0] = pts[side], [x1, y1] = pts[side + 1];
      g.lineTo(x0 + (x1 - x0) * f + (rnd() - 0.5) * 4, y0 + (y1 - y0) * f + (rnd() - 0.5) * 4);
    }
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 30; i++) { g.globalAlpha = 0.25; g.beginPath(); g.arc(rnd() * w, rnd() * h, 1 + rnd() * 3, 0, 6.283); g.fill(); }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.strokeStyle = '#f8f0dc'; g.lineWidth = 3; g.strokeRect(16, 16, w - 32, h - 32);
    if (lines === 'taiji') {
      const r = 34, cx = w / 2, cy = h / 2;
      g.fillStyle = '#f8f0dc';
      g.beginPath(); g.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2); g.arc(cx, cy + r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true);
      g.arc(cx, cy - r / 2, r / 2, Math.PI / 2, -Math.PI / 2); g.fill();
      g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r, 0, 6.283); g.stroke();
      return;
    }
    const n = lines.length, gap = n === 3 ? 22 : 12, th = n === 3 ? 12 : 7, top = h / 2 - (n - 1) * gap / 2;
    g.fillStyle = '#f8f0dc';
    for (let i = 0; i < n; i++) {
      const y = top + (n - 1 - i) * gap - th / 2;
      if (lines[i] === '1') g.fillRect(30, y, w - 60, th);
      else { g.fillRect(30, y, (w - 60) * 0.42, th); g.fillRect(w - 30 - (w - 60) * 0.42, y, (w - 60) * 0.42, th); }
    }
  });

  /* 太極:兩色(預設黑白),邊緣有一圈淡淡的墨暈 */
  const taijiTex = (a, b) => V.paint('itaiji:' + a + b, 256, 256, (g, w) => {
    const R = w / 2 - 10, c = w / 2;
    const gr = g.createRadialGradient(c, c, R * 0.9, c, c, R + 10);
    gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    g.fillStyle = b; g.beginPath(); g.arc(c, c, R, 0, 6.283); g.fill();
    g.fillStyle = a;
    g.beginPath(); g.arc(c, c, R, -Math.PI / 2, Math.PI / 2); g.arc(c, c + R / 2, R / 2, Math.PI / 2, -Math.PI / 2, true);
    g.arc(c, c - R / 2, R / 2, Math.PI / 2, -Math.PI / 2); g.fill();
    g.fillStyle = b; g.beginPath(); g.arc(c, c - R / 2, R * 0.13, 0, 6.283); g.fill();
    g.fillStyle = a; g.beginPath(); g.arc(c, c + R / 2, R * 0.13, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(20,20,24,.9)'; g.lineWidth = 4; g.beginPath(); g.arc(c, c, R, 0, 6.283); g.stroke();
  });

  /* 八卦圈:八組爻圍成一圈(白色,拿來染色) */
  const baguaTex = () => V.paint('ibagua', 512, 512, (g, w) => {
    const c = w / 2, R = w / 2;
    g.translate(c, c);
    g.strokeStyle = '#fff'; g.fillStyle = '#fff';
    g.lineWidth = 5; g.beginPath(); g.arc(0, 0, R - 12, 0, 6.283); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R - 24, 0, 6.283); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R * 0.5, 0, 6.283); g.stroke();
    ['111', '110', '101', '100', '000', '001', '010', '011'].forEach((t, i) => {
      g.save(); g.rotate(i * Math.PI / 4);
      for (let k = 0; k < 3; k++) {
        const y = -(R * 0.58 + k * 26), L = 40 + k * 8;
        if (t[k] === '1') g.fillRect(-L, y - 6, L * 2, 12);
        else { g.fillRect(-L, y - 6, L * 0.8, 12); g.fillRect(L * 0.2, y - 6, L * 0.8, 12); }
      }
      g.restore();
    });
  });

  /* 一筆墨:長條、兩端尖、中間有乾筆的飛白(沿著 y 方向畫) */
  const brushTex = () => V.paint('ibrush', 128, 512, (g, w, h) => {
    const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11);
    for (let i = 0; i < 46; i++) {
      const x = w / 2 + (rnd() - 0.5) * w * 0.62;
      const y0 = h * (0.02 + rnd() * 0.12), y1 = h * (0.86 + rnd() * 0.12);
      const lw = 2 + rnd() * 7;
      g.strokeStyle = `rgba(255,255,255,${0.35 + rnd() * 0.6})`;
      g.lineWidth = lw; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, y0);
      g.quadraticCurveTo(x + (rnd() - 0.5) * 10, h / 2, x + (rnd() - 0.5) * 6, y1);
      g.stroke();
    }
    /* 兩端收細 */
    g.globalCompositeOperation = 'destination-in';
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.12, 'rgba(0,0,0,1)'); gr.addColorStop(0.8, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const gx = g.createLinearGradient(0, 0, w, 0);
    gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.2, 'rgba(0,0,0,1)'); gx.addColorStop(0.8, 'rgba(0,0,0,1)'); gx.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gx; g.fillRect(0, 0, w, h);
  });

  /* 水墨山:三層遠近的山,近的深、遠的淡,山腳有一層白霧(暗地板上也看得出來) */
  const mountainTex = () => V.paint('imount', 256, 160, (g, w, h) => {
    const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(29);
    [[0.25, 30, '200,205,215', 0.55, 0.35], [0.45, 44, '120,125,140', 0.75, 0.7], [0.62, 56, '30,30,40', 0.95, 0.5]].forEach(([base, amp, rgb, a, px]) => {
      const gr = g.createLinearGradient(0, h * base, 0, h);
      gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(0, h);
      for (let x = 0; x <= w; x += 6) {
        const peak = Math.exp(-Math.pow((x - w * px) / 42, 2)) + 0.6 * Math.exp(-Math.pow((x - w * (1 - px)) / 34, 2));
        g.lineTo(x, h * base + amp * (1 - peak) + (rnd() - 0.5) * 5);
      }
      g.lineTo(w, h); g.fill();
    });
    const mist = g.createLinearGradient(0, h * 0.7, 0, h);
    mist.addColorStop(0, 'rgba(244,238,220,0)'); mist.addColorStop(1, 'rgba(244,238,220,.8)');
    g.fillStyle = mist; g.fillRect(0, h * 0.7, w, h * 0.3);
    /* 四邊都淡出去,不要看出是一張方形的圖 */
    g.globalCompositeOperation = 'destination-in';
    g.save(); g.translate(w / 2, h * 0.62); g.scale(1, 0.62);
    const mk = g.createRadialGradient(0, 0, 0, 0, 0, w * 0.5);
    mk.addColorStop(0, 'rgba(0,0,0,1)'); mk.addColorStop(0.65, 'rgba(0,0,0,1)'); mk.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = mk; g.fillRect(-w, -h * 2, w * 2, h * 4);
    g.restore();
  });

  /* 一灘墨:中間濃、邊緣暈開,外緣一圈比較深(墨滲進紙的那一圈) */
  const blotTex = () => V.paint('iblot', 256, 256, (g, w) => {
    const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(41);
    const c = w / 2;
    for (let i = 0; i < 26; i++) {
      const a = rnd() * 6.283, d = rnd() * c * 0.38, r = c * (0.22 + rnd() * 0.3);
      const x = c + Math.cos(a) * d, y = c + Math.sin(a) * d;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,.85)'); gr.addColorStop(0.75, 'rgba(255,255,255,.75)'); gr.addColorStop(0.9, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    }
    for (let i = 0; i < 26; i++) {
      const a = rnd() * 6.283, d = c * (0.62 + rnd() * 0.3);
      g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, 2 + rnd() * 7, 0, 6.283); g.fill();
    }
  });

  /* ─── 小工具 ─── */
  /* 地上的一張圖(太極、八卦、印):o: r r0 life spin color add alpha follow track hold y */
  const ground = (tex, x, z, o) => {
    const mat = V.basic(tex, o.color == null ? 0xffffff : o.color, o.add ? null : { blending: THREE.NormalBlending });
    const m = new THREE.Mesh(V.plane(), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = o.rot || 0;
    m.position.set(x, o.y == null ? 0.08 : o.y, z);
    m.renderOrder = o.order || 7;
    const r = o.r || 1, r0 = o.r0 == null ? r * 0.6 : o.r0, a0 = o.alpha == null ? 1 : o.alpha, G = V.G;
    return V.add(m, o.life || 1, (k, dt) => {
      const e = 1 - Math.pow(1 - Math.min(1, k / (o.grow || 0.25)), 3);
      m.scale.setScalar((r0 + (r - r0) * e) * 2);
      m.rotation.z += (o.spin || 0) * dt;
      mat.opacity = a0 * Math.min(1, k / 0.1) * Math.min(1, (1 - k) / (o.fade || 0.3));
      if (o.follow && G) m.position.set(G.p.x, m.position.y, G.p.z);
      if (o.track) { const p = o.track(); if (p) m.position.set(p.x, m.position.y, p.z); }
    }, { mat });
  };

  /* 墨暈開:先一層淡淡的宣紙光(讓墨在暗地板上看得出來),再一灘墨,再濺幾點 */
  const bloom = (x, z, r, o) => {
    o = o || {};
    const life = o.life || 1.2, ink = o.ink == null ? INK : o.ink;
    V.decal(x, z, { tex: 'disc', r: r * 1.3, r0: r * 0.5, color: o.wash == null ? PAPER : o.wash, alpha: o.washA == null ? 0.35 : o.washA, life, hold: true });
    ground(blotTex(), x, z, { r, r0: r * 0.25, grow: Math.min(0.5, 0.35 / life), color: ink, alpha: o.alpha == null ? 0.95 : o.alpha, life, rot: rand(0, 6.28), order: 7 });
    V.burst(x, 0.3, z, { n: o.n == null ? 8 + r * 4 : o.n, cell: 'splash', color: ink, speed: 2 + r * 1.6, up: 0.8, size: 0.35 + r * 0.06, life: 0.55, grav: -10, drag: 2, blend: 1 });
    if (o.verm) V.burst(x, 0.3, z, { n: 3, cell: 'dot', color: VERM, speed: 2 + r, up: 1, size: 0.3, life: 0.6, grav: -10, blend: 1 });
  };

  /* 一筆墨畫過地面:從 (x,z) 往 ang 方向寫出去。o: w life color add dur alpha */
  const stroke = (x, z, ang, len, o) => {
    o = o || {};
    const mat = V.basic(brushTex(), o.color == null ? INK : o.color, o.add ? null : { blending: THREE.NormalBlending });
    const m = new THREE.Mesh(V.plane(), mat);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = ang + Math.PI;   /* 平躺的面(rotation.x = -90°)要轉 ang + 180°,+y 才會朝 (sin ang, cos ang)。以前寫 -ang,正上下左右看不出來,斜的方向筆畫就左右相反 */
    m.renderOrder = 8;
    const w = o.w || 1, dur = o.dur || 0.15, a0 = o.alpha == null ? 0.9 : o.alpha, y = o.y == null ? 0.09 : o.y;
    const sx = Math.sin(ang), sz = Math.cos(ang);
    return V.add(m, o.life || 0.9, (k, dt, it) => {
      const el = it.max - it.life, f = Math.min(1, el / dur);
      const L = Math.max(0.01, len * (1 - Math.pow(1 - f, 2)));
      m.scale.set(w, L, 1);
      m.position.set(x + sx * L / 2, y, z + sz * L / 2);
      mat.opacity = a0 * Math.min(1, (1 - k) / 0.4);
    }, { mat });
  };

  /* 頭上蓋一枚卦印:從大縮小、「啪」一聲蓋下,停一下再淡出 */
  const seal = (x, z, lines, o) => {
    o = o || {};
    const size = o.size || 1, life = o.life || 0.85, y0 = o.y == null ? 2.5 : o.y;
    const G = V.G;
    return V.sprite(sealTex(lines), x, y0, z, { w: size, h: size, life, update: (k, dt, s, it) => {
      const f = Math.min(1, k / 0.14);
      s.scale.setScalar(size * (1.9 - 0.9 * (1 - Math.pow(1 - f, 3))));
      if (o.follow && G) s.position.set(G.p.x + (o.dx || 0), y0 + 0.3 * k, G.p.z);
      else s.position.y = y0 + 0.3 * k;
      it.mat.opacity = Math.min(1, k / 0.06) * (k > 0.7 ? (1 - k) / 0.3 : 1);
      if (!it._b && f >= 1) {
        it._b = true;
        V.burst(s.position.x, s.position.y, s.position.z, { n: 8 * size, cell: 'splash', color: INK, speed: 2.5, size: 0.25, life: 0.45, grav: -8, blend: 1 });
        V.emit({ x: s.position.x, y: s.position.y, z: s.position.z, cell: 'ring', color: VERM, size: size * 2.2, size1: size * 3.2, life: 0.25, alpha: 0.7 });
      }
    } });
  };

  /* 爻條往外飛(破卦、炸開的時候) */
  const barsOut = (x, z, n, color, o) => {
    o = o || {};
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + rand(-0.15, 0.15), sp = (o.speed || 5) * rand(0.7, 1.1);
      V.emit({ x, y: o.y || 0.8, z, vx: Math.sin(a) * sp, vy: rand(0.5, 2), vz: Math.cos(a) * sp, cell: Math.random() < 0.5 ? 'yang' : 'yin',
        color: o.c0 == null ? 0xffffff : o.c0, color1: color, size: o.size || 0.7, size1: 0.3, life: o.life || 0.6, rot: rand(-0.4, 0.4), spin: rand(-4, 4), drag: 2 });
    }
  };

  /* 跟著某一點跑的一灘墨(主角衝刺、魚) */
  const inkDot = (x, y, z, s, o) => {
    o = o || {};
    V.emit({ x: x + rand(-0.2, 0.2), y, z: z + rand(-0.2, 0.2), vx: rand(-0.3, 0.3), vy: o.vy == null ? 0.3 : o.vy, vz: rand(-0.3, 0.3),
      cell: 'ink', color: o.color == null ? INK : o.color, size: s, size1: s * 1.6, life: o.life || 0.7, alpha: o.alpha == null ? 0.55 : o.alpha, blend: 1 });
  };

  V.ink = { bloom, stroke, seal, ground, blotTex, mountainTex };   // 給除錯用

  const linesOf = id => LINES[id] || (id === 'taiji' ? 'taiji' : '111');

  /* ═════════ 流派風格 ═════════ */
  V.THEMES.iching = {
    cast(G, ctx) {
      const def = ctx.def || {};
      if (ctx.kind === 'combo') {
        const ids = ctx.cards || [];
        const lo = linesOf(ids[0]), hi = linesOf(ids[ids.length - 1]);
        const six = lo === 'taiji' || hi === 'taiji' ? 'taiji' : lo + hi;
        seal(G.p.x, G.p.z, six, { size: def.ult ? 1.5 : 1.2, life: def.ult ? 1.2 : 0.95, follow: true });
        bloom(G.p.x, G.p.z, def.ult ? 2.6 : 1.8, { life: def.ult ? 1.4 : 1, verm: true });
      } else {
        seal(G.p.x, G.p.z, linesOf(def.id), { follow: true });
        bloom(G.p.x, G.p.z, 1.2, { life: 0.8, n: 6 });
      }
    },
    hit(x, y, z) {
      V.burst(x, y, z, { n: 4, cell: 'splash', color: INK, speed: 3, size: 0.3, life: 0.4, grav: -10, drag: 2, blend: 1 });
      if (Math.random() < 0.3) V.emit({ x, y, z, vx: rand(-2, 2), vy: 2, vz: rand(-2, 2), cell: 'dot', color: VERM, size: 0.25, life: 0.45, grav: -10, blend: 1 });
    },
    trail(b) {
      inkDot(b.x, 0.7, b.z, 0.4, { alpha: 0.4, life: 0.5 });
    },
    zone(z) {
      const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * z.r;
      V.emit({ x: z.x + Math.sin(a) * d, y: 0.2, z: z.z + Math.cos(a) * d, vx: rand(-0.3, 0.3), vy: 0.5, vz: rand(-0.3, 0.3),
        cell: 'ink', color: INK, size: 0.6, size1: 1.2, life: 1.2, alpha: 0.3, blend: 1, fadeIn: 0.3 });
    }
  };

  /* ═════════ 每一招 ═════════ */
  Object.assign(ArcVfxSkill, {
    /* 乾・天:一筆金色的「一」橫掃出去,打中時三條陽爻炸開 */
    iQian(G, c, m) {
      stroke(G.p.x, G.p.z, c.aim, 3, { color: GOLD, add: true, w: 0.9, life: 0.5, alpha: 0.7 });
      m.bullets.forEach(b => {
        b.vfxTrail = b => {
          V.emit({ x: b.x, y: 0.8, z: b.z, vx: rand(-0.5, 0.5), vy: rand(0, 0.6), vz: rand(-0.5, 0.5), cell: 'yang', color: 0xffffff, color1: GOLD, size: 0.5, size1: 0.1, life: 0.35, rot: -c.aim + Math.PI / 2 });
          inkDot(b.x, 0.6, b.z, 0.35, { alpha: 0.35, life: 0.4 });
        };
        b.vfxEnd = b => {
          V.nova(b.x, 0.8, b.z, { r: 1.2, color: GOLD, hot: 0xfff6d8, life: 0.25, op: 0.5 });
          barsOut(b.x, b.z, 3, GOLD, { size: 0.8 });
          bloom(b.x, b.z, 0.9, { life: 0.8, n: 5 });
        };
      });
    },
    /* 坤・地:地上暈開一大灘土色的墨,三條陰爻從地底浮起,圍住替身 */
    iKun(G, c, m) {
      m.decoys.forEach(d => {
        bloom(d.x, d.z, 1.6, { ink: 0x2a2010, wash: 0xe8c890, life: 1.4 });
        ground(baguaTex(), d.x, d.z, { r: 1.4, r0: 0.6, color: 0xc8a050, add: true, life: d.t || 4, spin: 0.4, alpha: 0.6, track: () => d.hp > 0 ? d : null });
        for (let i = 0; i < 3; i++) {
          const a = i / 3 * Math.PI * 2;
          V.emit({ x: d.x + Math.sin(a) * 1, y: 0, z: d.z + Math.cos(a) * 1, vy: 2.5, cell: 'yin', color: 0xfff0c0, color1: 0xc8a050, size: 0.9, life: 0.8, drag: 3, rot: 0 });
        }
        V.burst(d.x, 0.2, d.z, { n: 12, cell: 'smoke', color: 0xc8a878, speed: 2, size: 0.8, size1: 1.4, life: 0.8, alpha: 0.3, flat: true });
      });
    },
    /* 離・火:朱紅的離卦印蓋在地上,墨裡竄出火 */
    iLi(G, c, m) {
      m.fx.forEach(f => {
        const p = f.mesh.position;
        f.mesh.visible = false;
        V.tele(p.x, p.z, { r: 1.2, color: FIRE, dur: 0.25, hold: 0.05, op: 0.65 });
        V.later(0.25, () => {
          bloom(p.x, p.z, 1.5, { ink: 0x2a0800, wash: 0xffb080, life: 1.1, verm: true });
          ground(sealTex('101'), p.x, p.z, { r: 0.9, r0: 1.6, life: 0.9, alpha: 0.9, grow: 0.15 });
          V.burst(p.x, 0.3, p.z, { n: 20, cell: 'flame', color: 0xffe0a0, color1: FIRE, speed: 2.5, up: 2, size: 0.9, size1: 0.2, life: 0.7, grav: 4, rot: 0 });
          V.light(p.x, p.z, FIRE, 2, 0.4);
        });
      });
    },
    /* 坎・水:一道藍墨的水浪穿過去,沿路留下水痕 */
    iKan(G, c, m) {
      m.bullets.forEach(b => {
        b.vfxTrail = b => {
          V.emit({ x: b.x, y: 0.15, z: b.z, cell: 'ink', color: 0x0a2a50, size: 1, size1: 1.6, life: 0.9, alpha: 0.45, blend: 1 });
          V.emit({ x: b.x + rand(-0.3, 0.3), y: 0.8, z: b.z + rand(-0.3, 0.3), vy: rand(1, 2.5), cell: 'drop', color: 0xe0f4ff, color1: WATER, size: 0.35, life: 0.5, grav: -10, rot: 0 });
        };
        b.vfxEnd = b => {
          V.decal(b.x, b.z, { tex: 'ring', r: 2, r0: 0.3, color: WATER, life: 0.6 });
          V.burst(b.x, 0.5, b.z, { n: 12, cell: 'drop', color: 0xe0f4ff, color1: WATER, speed: 4, up: 2, size: 0.4, life: 0.6, grav: -14, rot: 0 });
        };
      });
    },
    /* 震・雷:身體化成一道墨雷劈過去,沿路是焦黑的筆跡與電光 */
    iZhen(G, c, m) {
      stroke(G.p.x, G.p.z, c.aim, 3.5, { w: 1.1, life: 1.1, dur: 0.18 });
      stroke(G.p.x, G.p.z, c.aim, 3.5, { w: 0.5, color: THUNDER, add: true, life: 0.5, dur: 0.18 });
      const sx = G.p.x, sz = G.p.z;
      V.later(0.18, () => {
        V.zap(sx, 1, sz, G.p.x, 1, G.p.z, THUNDER, { life: 0.25 });
        V.zap(G.p.x, 6, G.p.z, G.p.x, 0.2, G.p.z, 0xffffff, { life: 0.2 });
        bloom(G.p.x, G.p.z, 1.3, { life: 0.9 });
        barsOut(G.p.x, G.p.z, 3, THUNDER);
        try { if (V.sheetFx) V.sheetFx('thunder_pulse', G.p.x, 0.4, G.p.z, { size: 3.4, add: true, life: 0.8 }); } catch (_) {}
      });
    },
    /* 巽・風:身邊一圈墨色的風捲著竹葉轉 */
    iXun(G) {
      /* 3.34.3:特效庫的旋風護身圈跟著繞身的小旋風走(只改長相;低畫質不載) */
      try { if (V.sheetFx) V.sheetFx('whirl_aura', G.p.x, 0.35, G.p.z, { size: 2.6, add: true, loop: true, life: 3, alpha: 0.85,
        track: () => { const z = G.zones.find(q => q.xunSwirl && q.life > 0); return z ? { x: z.x, z: z.z } : null; } }); } catch (_) {}
      V.aura({ life: 3, every: 0.03, track: () => G.zones.find(z => z.xunSwirl), fn: (x, z, dt, k) => {
        const a = G.time * 7 + rand(0, 0.6), r = 1;
        V.emit({ x: x + Math.sin(a) * r, y: rand(0.3, 1.4), z: z + Math.cos(a) * r, vx: Math.cos(a) * 5, vz: -Math.sin(a) * 5,
          cell: Math.random() < 0.6 ? 'wisp' : 'leaf', color: 0xf0fff6, color1: WIND, size: 0.5, life: 0.35, spin: 6, blend: Math.random() < 0.5 ? 1 : 0 });
        if (Math.random() < 0.4) inkDot(x + Math.sin(a + 3) * r, 0.5, z + Math.cos(a + 3) * r, 0.4, { alpha: 0.3, life: 0.4 });
      } });
    },
    /* 艮・山:一座水墨山從地上浮出來,鎮住那一塊地 */
    iGen(G, c, m) {
      m.zones.forEach(z => {
        bloom(z.x, z.z, z.r, { ink: 0x1a1608, wash: 0xd8c8a0, life: z.life, alpha: 0.6 });
        ground(sealTex('001'), z.x, z.z, { r: 0.8, r0: 1.4, life: 0.9, grow: 0.15 });
        V.sprite(mountainTex(), z.x, 1, z.z - 0.4, { w: z.r * 2.4, h: z.r * 1.5, life: z.life, update: (k, dt, s, it) => {
          const f = Math.min(1, k * z.life / 0.4);
          s.position.y = -0.3 + 1.2 * (1 - Math.pow(1 - f, 3));
          it.mat.opacity = 0.9 * Math.min(1, (1 - k) * z.life / 0.4) * f;
        } });
        V.burst(z.x, 0.2, z.z, { n: 14, cell: 'smoke', color: 0xd8c8a0, speed: 2.5, size: 0.9, size1: 1.6, life: 0.9, alpha: 0.3, flat: true });
        z.vfxTick = (z, dt) => {
          if (Math.random() < dt * 5) {
            const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * z.r;
            V.emit({ x: z.x + Math.sin(a) * d, y: 2.5, z: z.z + Math.cos(a) * d, vy: -3, cell: 'dot', color: 0x8a7a5a, size: 0.25, life: 0.8, grav: -4, blend: 1 });
          }
        };
      });
    },
    /* 兌・澤:地上一片墨綠的湖,一圈圈漣漪,冒著毒泡 */
    iDui(G, c, m) {
      m.zones.forEach(z => {
        bloom(z.x, z.z, z.r, { ink: 0x0e2a10, wash: 0xb0e090, life: z.life, alpha: 0.65 });
        ground(sealTex('110'), z.x, z.z, { r: 0.8, r0: 1.4, life: 0.9, grow: 0.15 });
        z.vfxTick = (z, dt) => {
          z._rp = (z._rp || 0) - dt;
          if (z._rp <= 0) { z._rp = 0.5; V.decal(z.x + rand(-0.6, 0.6), z.z + rand(-0.6, 0.6), { tex: 'ring', r: z.r * 0.9, r0: 0.2, color: JADE, life: 1, alpha: 0.6, ease: 'lin' }); }
          if (Math.random() < dt * 8) {
            const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * z.r;
            V.emit({ x: z.x + Math.sin(a) * d, y: 0.1, z: z.z + Math.cos(a) * d, vy: rand(0.4, 1), cell: 'bubble', color: 0xeaffc0, color1: POISON, size: 0.35, size1: 0.5, life: 0.8 });
          }
        };
      });
    },
    /* 太極:腳下一個黑白太極轉一圈,黑白兩股氣往身上收 */
    iTaiji(G) {
      ground(taijiTex('#f4eedc', '#121218'), G.p.x, G.p.z, { r: 1.5, r0: 0.4, life: 1.2, spin: 5, follow: true, alpha: 0.9 });
      V.decal(G.p.x, G.p.z, { tex: 'disc', r: 2, r0: 1, color: PAPER, alpha: 0.25, life: 1.2, hold: true, follow: true });
      V.aura({ life: 0.8, every: 0.02, fn: (x, z) => {
        const a = rand(0, 6.28), d = 2.2, white = Math.random() < 0.5;
        V.emit({ x: x + Math.sin(a) * d, y: rand(0.3, 1.5), z: z + Math.cos(a) * d, vx: -Math.sin(a) * d / 0.4 + Math.cos(a) * 2, vz: -Math.cos(a) * d / 0.4 - Math.sin(a) * 2,
          cell: white ? 'wisp' : 'ink', color: white ? 0xffffff : INK, color1: white ? PAPER : INK, size: white ? 0.45 : 0.4, size1: 0.1, life: 0.4, blend: white ? 0 : 1, alpha: white ? 1 : 0.7 });
      } });
      V.emit({ x: G.p.x, y: 1, z: G.p.z, cell: 'glow', color: PAPER, size: 3, size1: 4, life: 0.6, alpha: 0.35 });
      V.light(G.p.x, G.p.z, 0xfff6e0, 1.5, 0.6);
    },

    /* ═══ 組合 ═══ */
    /* 天崩地裂:一大筆墨橫劈下去,地面裂開,七道金光從裂縫裡射出 */
    icSplit(G, c, m) {
      const nx = Math.cos(c.aim), nz = -Math.sin(c.aim);
      const cx = G.p.x + Math.sin(c.aim) * 1.4, cz = G.p.z + Math.cos(c.aim) * 1.4;
      stroke(cx - nx * 2.6, cz - nz * 2.6, c.aim + Math.PI / 2, 5.2, { w: 1.4, life: 1.2, dur: 0.12 });
      stroke(cx - nx * 2.6, cz - nz * 2.6, c.aim + Math.PI / 2, 5.2, { w: 0.4, color: GOLD, add: true, life: 0.7, dur: 0.12 });
      V.decal(cx, cz, { tex: 'crack', r: 2.4, r0: 2, color: GOLD, life: 1.4, hold: true });
      V.burst(cx, 0.3, cz, { n: 16, cell: 'splash', color: INK, speed: 5, up: 1, size: 0.4, life: 0.6, grav: -12, blend: 1 });
      m.bullets.forEach(b => {
        b.vfxTrail = b => V.emit({ x: b.x, y: 0.7, z: b.z, cell: 'spark', stretch: true, vx: Math.sin(b.ang || c.aim) * 4, vz: Math.cos(b.ang || c.aim) * 4, color: 0xffffff, color1: GOLD, size: 0.45, life: 0.2 });
      });
      V.light(cx, cz, GOLD, 1.5, 0.4);
    },
    /* 乾坤挪移(大招):一個巨大的太極在地上狂轉,八卦圈收緊,把敵人捲進去後炸成墨 */
    icShift(G, c, m) {
      m.zones.forEach(z => {
        const L = z.life;
        V.decal(z.x, z.z, { tex: 'disc', r: z.r * 1.3, r0: z.r, color: PAPER, alpha: 0.3, life: L + 0.3, hold: true });
        ground(taijiTex('#f4eedc', '#121218'), z.x, z.z, { r: z.r * 0.8, r0: 0.5, life: L + 0.2, spin: 7, alpha: 0.9, grow: 0.3 });
        const ring = ground(baguaTex(), z.x, z.z, { r: z.r * 1.15, r0: z.r * 1.6, life: L + 0.2, spin: -2, color: GOLD, add: true, grow: L * 0.8 / (L + 0.2) });
        z.vfxTick = (z, dt) => {
          for (let i = 0; i < 2; i++) {
            const a = rand(0, 6.28), d = z.r * rand(1, 1.6), white = Math.random() < 0.5;
            V.emit({ x: z.x + Math.sin(a) * d, y: rand(0.2, 1.2), z: z.z + Math.cos(a) * d,
              vx: -Math.sin(a) * d / 0.5 + Math.cos(a) * 5, vz: -Math.cos(a) * d / 0.5 - Math.sin(a) * 5,
              cell: white ? 'wisp' : 'ink', color: white ? 0xffffff : INK, color1: white ? GOLD : INK, size: 0.55, size1: 0.15, life: 0.45, blend: white ? 0 : 1, alpha: white ? 1 : 0.6 });
          }
        };
        V.later(L, () => {
          bloom(z.x, z.z, z.r * 1.2, { life: 1.6, verm: true });
          V.shock(z.x, z.z, z.r + 1, GOLD);
          barsOut(z.x, z.z, 16, GOLD, { speed: 9, size: 1, life: 0.8 });
          V.emit({ x: z.x, y: 1, z: z.z, cell: 'flare', color: 0xfff6e0, size: 6, size1: 2, life: 0.3 });
          V.light(z.x, z.z, GOLD, 2.5, 0.6);
        });
      });
    },
    /* 蒸汽大爆炸:朱墨與藍墨撞在一起,一團白霧往上衝 */
    icSteam(G, c, m) {
      m.zones.forEach(z => {
        bloom(z.x - 0.7, z.z, 1.6, { ink: 0x3a0a00, wash: 0xffb080, life: 1 });
        bloom(z.x + 0.7, z.z, 1.6, { ink: 0x001a3a, wash: 0x9ad0ff, life: 1 });
        V.emit({ x: z.x, y: 1, z: z.z, cell: 'flare', color: 0xffffff, size: 4, size1: 1, life: 0.25 });
        V.burst(z.x, 0.5, z.z, { n: 24, cell: 'cloud', color: 0xffffff, color1: 0xc8d8e8, speed: 4, up: 2, size: 1.2, size1: 2.4, life: 1.2, alpha: 0.5, drag: 2, blend: 1 });
        z.vfxTick = (z, dt) => {
          if (Math.random() < dt * 6) {
            const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * z.r;
            V.emit({ x: z.x + Math.sin(a) * d, y: 0.3, z: z.z + Math.cos(a) * d, vy: rand(0.8, 1.6), cell: 'cloud', color: 0xffffff, color1: 0xd0dce8, size: 1, size1: 2, life: 1.4, alpha: 0.35, blend: 1, fadeIn: 0.2 });
          }
        };
      });
    },
    /* 冰火兩重天(大招):地上一個紅藍的太極,一半燒著火、一半下著雪 */
    icDual(G, c, m) {
      m.zones.forEach(z => {
        V.decal(z.x, z.z, { tex: 'disc', r: z.r * 1.15, r0: z.r, color: PAPER, alpha: 0.2, life: z.life, hold: true });
        const disc = ground(taijiTex('#ff7a40', '#2a7ad0'), z.x, z.z, { r: z.r, r0: 0.6, life: z.life, spin: 1.2, alpha: 0.55, grow: 0.12 });
        ground(baguaTex(), z.x, z.z, { r: z.r * 1.12, r0: z.r * 1.4, life: z.life, spin: -0.6, color: PAPER, add: true, alpha: 0.5 });
        z.vfxTick = (z, dt) => {
          const rot = disc.mesh.rotation.z;
          for (let i = 0; i < 2; i++) {
            const fire = i === 0, a = rand(0, Math.PI) + (fire ? 0 : Math.PI) - rot, d = Math.sqrt(Math.random()) * z.r * 0.9;
            const x = z.x + Math.cos(a) * d, zz = z.z - Math.sin(a) * d;
            if (fire) V.emit({ x, y: 0.2, z: zz, vy: rand(1.5, 2.5), cell: 'flame', color: 0xffe0a0, color1: FIRE, size: 0.7, size1: 0.15, life: 0.6, rot: 0 });
            else V.emit({ x, y: 3, z: zz, vx: rand(-0.4, 0.4), vy: -2, cell: 'snow', color: 0xffffff, color1: ICE, size: 0.4, life: 1.2, spin: 2 });
          }
        };
      });
    },
    /* 風馳電掣:一筆又長又快的飛白,沿路雷光與竹葉 */
    icRush(G, c) {
      stroke(G.p.x, G.p.z, c.aim, 7, { w: 1.3, life: 1.3, dur: 0.3 });
      stroke(G.p.x, G.p.z, c.aim, 7, { w: 0.6, color: WIND, add: true, life: 0.6, dur: 0.3 });
      const sx = G.p.x, sz = G.p.z;
      V.aura({ life: 0.32, every: 0.02, fn: (x, z) => {
        V.emit({ x, y: rand(0.4, 1.4), z, vx: rand(-2, 2), vy: rand(0, 1), vz: rand(-2, 2), cell: 'leaf', color: 0xf0fff6, color1: WIND, size: 0.4, life: 0.6, spin: 8, drag: 2, blend: 1 });
        if (Math.random() < 0.3) V.zap(x + rand(-1, 1), 0.3, z + rand(-1, 1), x, 1, z, THUNDER, { life: 0.12, quiet: true });
      } });
      V.later(0.32, () => { bloom(G.p.x, G.p.z, 1.5, { life: 1 }); V.zap(sx, 1, sz, G.p.x, 1, G.p.z, THUNDER, { life: 0.3 }); });
    },
    /* 九天玄雷巨捲風(大招):頭上壓著一片墨雲,地上一根捲風,雷從雲裡打下來 */
    icThunder(G, c, m) {
      m.zones.forEach(z => {
        const L = z.life;
        bloom(z.x, z.z, z.r, { life: L, alpha: 0.5 });
        for (let i = 0; i < 14; i++) {
          const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * z.r;
          V.emit({ x: z.x + Math.sin(a) * d, y: 4.6 + rand(-0.3, 0.3), z: z.z + Math.cos(a) * d, vx: Math.cos(a) * 0.6, vz: -Math.sin(a) * 0.6, cell: 'cloud', color: 0x4a5068, color1: 0x2a2e40, size: 1.8, size1: 2.2, life: L, alpha: 0.45, blend: 1, fadeIn: 0.15, spin: 0.3 });
        }
        z.vfxTick = (z, dt) => {
          for (let i = 0; i < 3; i++) {
            const h = rand(0, 5), a = G.time * 9 + h * 1.3 + rand(0, 0.5), r = 0.3 + h * 0.45;
            V.emit({ x: z.x + Math.sin(a) * r, y: h, z: z.z + Math.cos(a) * r, vx: Math.cos(a) * 6, vz: -Math.sin(a) * 6, vy: 1.5,
              cell: Math.random() < 0.5 ? 'wisp' : 'ink', color: 0xe8f0ff, color1: Math.random() < 0.5 ? INK : WIND, size: 0.6, size1: 0.2, life: 0.3, blend: 1, alpha: 0.7 });
          }
          if (Math.random() < dt * 2.5) {
            const a = rand(0, 6.28), d = rand(0, z.r);
            const x = z.x + Math.sin(a) * d, zz = z.z + Math.cos(a) * d;
            V.zap(x, 5.5, zz, x, 0.1, zz, THUNDER, { life: 0.2 });
            bloom(x, zz, 0.8, { life: 0.6, n: 4 });
          }
        };
      });
    },
    /* 重力毒殺:一圈圈墨環往中心收,地上一片沉沉的墨綠 */
    icGravity(G, c, m) {
      m.zones.forEach(z => {
        bloom(z.x, z.z, z.r, { ink: 0x0e2a10, wash: 0xb0e090, life: z.life, alpha: 0.6 });
        z.vfxTick = (z, dt) => {
          z._rp = (z._rp || 0) - dt;
          if (z._rp <= 0) {
            z._rp = 0.35;
            V.decal(z.x, z.z, { tex: 'ring', r: 0.2, r0: z.r * 1.1, color: POISON, life: 0.7, alpha: 0.7, ease: 'lin' });
          }
          if (Math.random() < dt * 10) {
            const a = rand(0, 6.28), d = rand(0.3, 1) * z.r;
            V.emit({ x: z.x + Math.sin(a) * d, y: 2.2, z: z.z + Math.cos(a) * d, vy: -5, cell: 'yin', color: 0xeaffc0, color1: POISON, size: 0.5, life: 0.4, rot: 0 });
          }
        };
      });
    },
    /* 大地萬劫陣(大招):整片地面被墨染黑,每隻敵人腳下暈開墨與毒泡,一個巨大的八卦壓下來 */
    icSwamp(G) {
      V.decal(G.p.x, G.p.z, { tex: 'ink', r: 16, r0: 4, color: 0x0a1a06, normal: true, alpha: 0.55, life: 4, hold: true });
      ground(baguaTex(), G.p.x, G.p.z, { r: 6, r0: 12, life: 2.2, spin: 0.8, color: 0x9ad060, add: true, grow: 0.3, alpha: 0.8 });
      G.enemies.forEach(e => {
        if (e.spawn > 0) return;
        bloom(e.x, e.z, 1.2, { ink: 0x0e2a10, wash: 0xb0e090, life: 1.6 });
        V.burst(e.x, 0.3, e.z, { n: 6, cell: 'bubble', color: 0xeaffc0, color1: POISON, speed: 1.5, up: 2, size: 0.4, life: 0.8 });
        for (let i = 0; i < 2; i++) V.emit({ x: e.x + rand(-0.3, 0.3), y: 3.5, z: e.z, vy: -6, cell: 'yin', color: 0xeaffc0, color1: POISON, size: 0.8, life: 0.5, rot: 0 });
      });
      V.light(G.p.x, G.p.z, POISON, 2, 0.8);
    },
    /* 兩儀:一黑一白兩條魚繞著身體游,各自拖著墨與光的尾巴 */
    icTwo(G) {
      const fish = G.orbit.filter(o => o.group === 'twofish').slice(-2);
      V.aura({ life: 5, every: 0.025, fn: () => {
        fish.forEach((o, i) => {
          if (o.life <= 0) return;
          if (i === 0) V.emit({ x: o.x, y: 0.8, z: o.z, cell: 'wisp', color: 0xffffff, color1: PAPER, size: 0.6, size1: 0.1, life: 0.35, spin: 4 });
          else V.emit({ x: o.x, y: 0.8, z: o.z, cell: 'ink', color: INK, size: 0.6, size1: 0.9, life: 0.45, alpha: 0.7, blend: 1 });
        });
      } });
      ground(taijiTex('#f4eedc', '#121218'), G.p.x, G.p.z, { r: 0.9, r0: 0.3, life: 5, spin: 3.2, follow: true, alpha: 0.35, fade: 0.1 });
    },

    /* ═══ v2.9.6 重卦 ═══ */
    /* 火天大有:一團朱墨的火從天上墜下,落地暈開一大灘紅墨 */
    icDayou(G, c, m) {
      m.fx.slice(0, 1).forEach(f => {
        const p = f.mesh.position;
        V.emit({ x: p.x, y: 7, z: p.z, vy: -7 / 0.3, cell: 'flare', color: 0xfff0c0, size: 2.4, life: 0.3 });
        for (let i = 1; i <= 6; i++) V.emit({ x: p.x, y: 7 + i * 0.5, z: p.z, vy: -7 / 0.3, cell: 'flame', rot: 0, color: 0xffe0a0, color1: FIRE, size: 1.6 - i * 0.18, life: 0.3 + i * 0.02 });
        V.later(0.3, () => {
          bloom(p.x, p.z, 3, { ink: 0x3a0a00, wash: 0xffb080, life: 1.4, verm: true });
          V.burst(p.x, 0.4, p.z, { n: 30, cell: 'flame', rot: 0, color: 0xfff0b0, color1: FIRE, speed: 7, up: 1.5, size: 1, size1: 0.1, life: 0.7, grav: 2 });
          V.light(p.x, p.z, FIRE, 2.5, 0.6);
        });
      });
    },
    /* 地水師:一道土牆浮出來,三筆水墨鞭從牆後抽出去 */
    icShi(G, c, m) {
      m.decoys.forEach(d => {
        bloom(d.x, d.z, 1.2, { ink: 0x1a1608, wash: 0xd8c8a0, life: 4, alpha: 0.6 });
        V.sprite(mountainTex(), d.x, 0.8, d.z, { w: 2.4, h: 1.5, life: 4, update: (k, dt, s, it) => {
          s.position.set(d.x, -0.2 + Math.min(1, k * 16) * 0.9, d.z);
          it.mat.opacity = 0.9 * Math.min(1, (1 - k) * 8);
        } });
      });
      m.bullets.forEach(b => {
        stroke(G.p.x, G.p.z, b.ang, 7, { w: 0.6, color: WATER, add: true, life: 0.6, dur: 0.28 });
        b.vfxTrail = b => inkDot(b.x, 0.6, b.z, 0.5, { color: 0x0a2040, alpha: 0.5, life: 0.5 });
      });
    },
    /* 雷火豐:雷光裹著人衝出去,身後一筆燒紅的墨 */
    icFeng(G, c, m) {
      stroke(m.from.x, m.from.z, c.aim, 4.5, { w: 1.2, life: 2.4, dur: 0.22 });
      stroke(m.from.x, m.from.z, c.aim, 4.5, { w: 0.7, color: FIRE, add: true, life: 2.4, dur: 0.22 });
      V.aura({ life: 0.25, every: 0.02, fn: (x, z) => {
        if (Math.random() < 0.5) V.zap(x + rand(-0.8, 0.8), 0.3, z + rand(-0.8, 0.8), x, 1.1, z, THUNDER, { life: 0.12, quiet: true });
      } });
      m.zones.forEach(z => {
        z.vfxTick = (z, dt) => {
          if (Math.random() < dt * 14) {
            const d = rand(0, 4.5);
            V.emit({ x: z.x + Math.sin(c.aim) * d + rand(-0.4, 0.4), y: 0.15, z: z.z + Math.cos(c.aim) * d + rand(-0.4, 0.4), vy: rand(1.2, 2.2), cell: 'flame', rot: 0, color: 0xffe0a0, color1: FIRE, size: 0.6, size1: 0.1, life: 0.5 });
          }
        };
      });
    },
    /* 水風井:身邊一圈水墨旋渦,水滴與竹葉繞著轉 */
    icJing(G) {
      ground(sealTex('011010'), G.p.x, G.p.z, { r: 0.9, r0: 0.4, life: 4, follow: true, alpha: 0.3, spin: 2, fade: 0.1 });
      V.aura({ life: 4, every: 0.025, fn: (x, z) => {
        const a = G.time * 8 + rand(0, 0.6), r = 1.8;
        V.emit({ x: x + Math.sin(a) * r, y: rand(0.2, 1.2), z: z + Math.cos(a) * r, vx: Math.cos(a) * 5, vz: -Math.sin(a) * 5,
          cell: Math.random() < 0.6 ? 'drop' : 'leaf', color: 0xe8f6ff, color1: WATER, size: 0.45, life: 0.35, spin: 6 });
        if (Math.random() < 0.3) inkDot(x + Math.sin(a + 3) * r, 0.4, z + Math.cos(a + 3) * r, 0.4, { color: 0x0a2040, alpha: 0.3, life: 0.4 });
      } });
    },
    /* 山天大畜:金色的天光壓著一座小山落下,山影把那塊地鎮住 */
    icDaxu(G, c, m) {
      m.zones.forEach(z => {
        V.pillar(z.x, z.z, { r: 1.4, h: 7, color: GOLD, life: 0.5 });
        bloom(z.x, z.z, z.r, { ink: 0x1a1608, wash: 0xd8c8a0, life: z.life, alpha: 0.55 });
        V.sprite(mountainTex(), z.x, 1, z.z - 0.4, { w: z.r * 2, h: z.r * 1.2, life: z.life, update: (k, dt, s, it) => {
          s.position.y = 3 - 2.4 * Math.min(1, k * z.life / 0.25);
          it.mat.opacity = 0.85 * Math.min(1, (1 - k) * z.life / 0.4);
        } });
        z.vfxTick = (z, dt) => {
          z._rp = (z._rp || 0) - dt;
          if (z._rp <= 0) { z._rp = 0.5; V.decal(z.x, z.z, { tex: 'ring', r: 0.3, r0: z.r, color: GOLD, life: 0.6, alpha: 0.6, ease: 'lin' }); }
        };
      });
    },
    /* 澤風大過:墨綠的毒旋風往前走,捲著水泡與落葉 */
    icDaguo(G, c, m) {
      m.zones.forEach(z => {
        z.vfxTick = (z, dt) => {
          for (let i = 0; i < 2; i++) {
            const h = rand(0, 3), a = G.time * 10 + h * 1.5 + rand(0, 0.5), r = 0.3 + h * 0.4;
            V.emit({ x: z.x + Math.sin(a) * r, y: h, z: z.z + Math.cos(a) * r, vx: Math.cos(a) * 5, vz: -Math.sin(a) * 5, vy: 1,
              cell: Math.random() < 0.5 ? 'bubble' : 'leaf', color: 0xeaffc0, color1: POISON, size: 0.45, life: 0.35, spin: 6 });
          }
          if (Math.random() < dt * 5) inkDot(z.x, 0.3, z.z, 0.8, { color: 0x0e2a10, alpha: 0.4, life: 0.8 });
        };
      });
    },
    /* 無極生太極‧兩儀陣(大招):腳下鋪開一個大太極加八卦,黑白兩股氣一直往陣心轉 */
    icLiangyi(G, c, m) {
      m.zones.forEach(z => {
        const L = z.life;
        V.decal(z.x, z.z, { tex: 'disc', r: z.r * 1.2, r0: z.r, color: PAPER, alpha: 0.25, life: L, hold: true });
        ground(taijiTex('#f4eedc', '#121218'), z.x, z.z, { r: z.r * 0.85, r0: 0.5, life: L, spin: 0.8, alpha: 0.6, grow: 0.08 });
        ground(baguaTex(), z.x, z.z, { r: z.r * 1.1, r0: z.r * 1.5, life: L, spin: -0.5, color: GOLD, add: true, alpha: 0.7 });
        barsOut(z.x, z.z, 12, GOLD, { speed: 7, size: 0.9, life: 0.7 });
        z.vfxTick = (z, dt) => {
          if (Math.random() < dt * 12) {
            const a = rand(0, 6.28), d = z.r * rand(0.6, 1), white = Math.random() < 0.5;
            V.emit({ x: z.x + Math.sin(a) * d, y: 0.4, z: z.z + Math.cos(a) * d, vx: Math.cos(a) * 3, vz: -Math.sin(a) * 3, vy: 0.4,
              cell: white ? 'yang' : 'yin', color: white ? 0xffffff : INK, color1: white ? PAPER : INK, size: 0.5, life: 0.6, blend: white ? 0 : 1, rot: rand(-1, 1) });
          }
        };
        V.light(z.x, z.z, 0xfff6e0, 1.5, 0.8);
      });
    },
    /* 重艮‧泰山壓頂(大招):一座巨大的水墨山從天上壓下來,落地墨浪四濺 */
    icTaishan(G, c, m) {
      m.fx.slice(0, 1).forEach(f => {
        const p = f.mesh.position;
        seal(p.x, p.z, '001001', { size: 1.4, y: 4 });
        V.sprite(mountainTex(), p.x, 8, p.z, { w: 9, h: 5.6, life: 1.4, update: (k, dt, s, it) => {
          const t = k * 1.4;
          s.position.y = t < 0.5 ? 8 - 7.6 * Math.pow(t / 0.5, 2) : 0.4 + 2.4;
          it.mat.opacity = Math.min(1, k * 6) * (t > 1 ? (1.4 - t) / 0.4 : 1);
        } });
        V.later(0.5, () => {
          bloom(p.x, p.z, 4.4, { ink: 0x1a1608, wash: 0xd8c8a0, life: 1.8, verm: true });
          V.decal(p.x, p.z, { tex: 'crack', r: 4.6, r0: 3.6, color: GOLD, life: 2, hold: true });
          V.burst(p.x, 0.3, p.z, { n: 30, cell: 'splash', color: INK, speed: 9, up: 1.5, size: 0.5, life: 0.7, grav: -12, blend: 1 });
          V.burst(p.x, 0.4, p.z, { n: 16, cell: 'smoke', color: 0xd8c8a0, speed: 4, size: 1.4, size1: 2.6, life: 1.2, alpha: 0.35, flat: true });
          V.light(p.x, p.z, GOLD, 2.5, 0.7);
        });
      });
    },
    /* 重巽‧風雨大作(大招):整片天壓著墨雲,斜斜的雨絲一直下,身邊一圈捲風 */
    icFengyu(G, c, m) {
      const big = m.zones.find(z => z.r > 5);
      if (big) {
        V.decal(G.p.x, G.p.z, { tex: 'disc', r: 16, r0: 10, color: 0x0a1a30, normal: true, alpha: 0.35, life: big.life, hold: true });
        big.vfxTick = (z, dt) => {
          const n = Math.round(dt * 110);
          for (let i = 0; i < n; i++) {
            const x = G.p.x + rand(-12, 12), zz = G.p.z + rand(-8, 8);
            V.emit({ x, y: rand(3, 5), z: zz, vx: 3, vy: -12, vz: 0, cell: 'spark', stretch: true, color: 0xe8f6ff, color1: WATER, size: 0.35, life: 0.35 });
          }
          if (Math.random() < dt * 3) V.emit({ x: G.p.x + rand(-10, 10), y: 4.8, z: G.p.z + rand(-6, 6), vx: 1, cell: 'cloud', color: 0x4a5068, color1: 0x2a2e40, size: 2.4, size1: 3, life: 2, alpha: 0.4, blend: 1, fadeIn: 0.2 });
        };
      }
      V.aura({ life: 5, every: 0.03, fn: (x, z) => {
        const a = G.time * 9 + rand(0, 0.5), r = 1.8;
        V.emit({ x: x + Math.sin(a) * r, y: rand(0.2, 1.4), z: z + Math.cos(a) * r, vx: Math.cos(a) * 5, vz: -Math.sin(a) * 5,
          cell: 'wisp', color: 0xf0fff6, color1: WIND, size: 0.5, life: 0.35, spin: 6 });
      } });
    }
  });

  /* ═════════ 招牌(v2.9.7):取代共用的印章、光圈、元素爆炸 ═════════
     水墨的底 + 每一卦自己的實體:土盾是石板、離是火柱、坎是水鞭、
     震是落雷、艮是山石、巽是風牆、兌是毒沼。 */
  const TAU = Math.PI * 2;
  const chip = (e, o) => {
    V.emit({ x: e.x, y: 0.8, z: e.z, cell: 'glow', color: o.color, size: 1, size1: 1.7, life: 0.15, alpha: 0.75 });
    const cell = o.cell || 'splash';
    V.burst(e.x, 0.8, e.z, { n: o.n || 6, cell, stretch: cell === 'spark', color: o.hot == null ? 0xffffff : o.hot, color1: o.color, speed: o.speed || 5, up: o.up == null ? 0.8 : o.up,
      size: o.size || 0.4, size1: 0.06, life: o.life || 0.4, drag: 3, grav: o.grav == null ? -8 : o.grav, spin: o.spin || 0, rot: 0, blend: o.blend === false ? 0 : 1 });
    if (o.kind) V.debris(e.x, 0.7, e.z, { kind: o.kind, n: o.kn || 2, color: o.kc == null ? o.color : o.kc, speed: 3.5, up: 4, size: 0.15, life: 0.7 });
    if (Math.random() < 0.5) inkDot(e.x, 0.6, e.z, 0.5, { alpha: 0.35, life: 0.5 });
  };
  const inkHit = (color, cell, o) => (e) => chip(e, Object.assign({ color, cell }, o || {}));
  /* 土盾:三塊石板從地底頂起,面向主角 */
  const earthWall = (x, z, hold) => {
    const p = V.G.p, a = Math.atan2(x - p.x, z - p.z);
    for (let i = -1; i <= 1; i++) {
      const sx = x + Math.cos(a) * i * 0.75, sz = z - Math.sin(a) * i * 0.75;
      V.later((i + 1) * 0.03, () => V.solid({ kind: 'slab', mode: 'grow', x: sx, y: 0, z: sz, ang: a, color: 0xa08a60, h: 1.4 - Math.abs(i) * 0.25, w: 0.75, t: 0.1, hold, sink: 0.4 }));
    }
    V.mark(x, z, { map: 'cracks', r: 1.4, color: 0x2a1c0c, alpha: 0.55, normal: true, life: hold + 0.5 });
    V.debris(x, 0.3, z, { n: 6, color: 0x8a7458, speed: 3, up: 5, size: 0.16 });
    V.burst(x, 0.2, z, { n: 8, cell: 'smoke', color: 0xc8a878, speed: 2.5, flat: true, size: 0.9, size1: 1.6, life: 0.8, alpha: 0.4, blend: 1, drag: 2 });
    V.kick(0.12);
  };
  /* 地上的一根火柱 */
  const firePillar = (x, z, r, h) => {
    V.wall(x, z, { r0: r * 0.5, r1: r * 0.8, h, color: FIRE, hot: 0xffe0a0, life: 0.6, rise: 0.12, twist: 2, scroll: 4, op: 0.6, hShrink: true });
    V.nova(x, 0.5, z, { r: r * 1.2, color: FIRE, hot: 0xfff0b0, life: 0.3, op: 0.55 });
    V.burst(x, 0.3, z, { n: 16, cell: 'flame', rot: 0, color: 0xffc060, color1: 0xc8300a, speed: 2.5, up: h * 1.2, size: 0.8, size1: 0.1, life: 0.6, grav: 2, blend: 1 });
    V.mark(x, z, { map: 'scorch', r: r * 1.1, color: 0x1a0804, alpha: 0.6, normal: true, life: 2.5 });
    V.light(x, z, FIRE, 1.5, 0.4);
  };
  /* 一圈風牆(跟著主角) */
  const windWall = (r, life, color, op) => V.wall(V.G.p.x, V.G.p.z, { r0: r * 0.85, r1: r, h: 1.5, color, hot: 0xffffff, life, twist: 4, spin: 7, scroll: 2, op, follow: true, fin: 0.2, fade: 0.15 });
  /* 落雷:墨雲下一道電 */
  const strike = (x, z) => {
    V.zapBase(x + (Math.random() - 0.5) * 1.2, 6, z + (Math.random() - 0.5) * 1.2, x, 0.2, z, THUNDER, { w: 0.24, branches: 2 });
    V.mark(x, z, { map: 'cracks', r: 0.9, color: 0x101018, alpha: 0.6, normal: true, life: 1.5 });
    V.burst(x, 0.3, z, { n: 6, cell: 'spark', stretch: true, color: 0xffffff, color1: THUNDER, speed: 5, up: 2, size: 0.35, life: 0.25 });
  };
  /* 泰山、山天大畜的山:一圈石柱 + 石塊噴開 */
  const quake = (x, z, r, k) => {
    V.wall(x, z, { r0: 0.6, r1: r, h: 0.8 * k, color: 0xc8a060, hot: 0xfff0c8, life: 0.45, op: 0.5 });
    V.spires(x, z, { n: Math.round(6 * k + 4), r: r * 0.8, ring: true, kind: 'spire', color: 0x8a7a5a, h: 1.3 * k, w: 0.45, lean: 0.4, hold: 0.7, dustColor: 0x8a7458, dustK: 2 });
    V.debris(x, 0.5, z, { n: Math.round(8 * k), color: 0x7a6a50, speed: 5 * k, up: 6, size: 0.22 });
    V.mark(x, z, { map: 'cracks', r: r * 1.05, color: 0x1a1208, alpha: 0.6, normal: true, life: 2.5 });
    V.kick(0.25 * k); V.hitstop(0.05 + 0.04 * k, 0.88);
  };
  const waterOrb = { color: WATER, hot: 0xe8f6ff, halo: 1.2, core: 0.45, ribbon: { w: 0.9, color: 0x2a7ad0 } };

  Object.assign(ArcVfxSig, {
    iQian: { hit: inkHit(GOLD, 'yang', { n: 4, speed: 4, blend: false }) },
    iKun: { spike: (x, z) => earthWall(x, z, 3.6) },
    iLi: { shock: false, puff: (x, z) => firePillar(x, z, 1.2, 4.5), hit: inkHit(FIRE, 'flame', { grav: 2, up: 2 }) },
    iKan: { orb: waterOrb, hit: (e) => { chip(e, { color: WATER, cell: 'drop', n: 7, speed: 5 }); V.hitstop(0.03, 0.8); } },
    iZhen: {
      puff: (x, z) => { V.zapBase(x, 0.2, z, x + (Math.random() - 0.5) * 1.6, 0.9, z + (Math.random() - 0.5) * 1.6, THUNDER, { w: 0.12, branches: 0 }); V.mark(x, z, { map: 'scorch', r: 0.5, color: 0x101018, alpha: 0.5, normal: true, life: 1.4 }); },
      hit: (e) => { chip(e, { color: THUNDER, cell: 'spark', n: 8, speed: 7, blend: false }); V.hitstop(0.05, 0.8); }
    },
    /* 3.19.2:小旋風繞著主角轉,風牆跟著旋風走 */
    iXun: { zone: { circle: false, init: (z) => V.wall(z.x, z.z, { r0: 0.3, r1: z.r, h: 1.8, color: WIND, hot: 0xffffff, life: z.life, twist: 4, spin: 9, scroll: 2, op: 0.45, track: () => z, fin: 0.2, fade: 0.15 }) } },
    iGen: { zone: { circle: false, init: (z) => { V.spires(z.x, z.z, { n: 6, r: z.r * 0.9, ring: true, kind: 'rock', color: 0x8a7a5a, h: 0.6, w: 0.5, lean: 0.2, hold: z.life - 0.3, dust: false }); V.mark(z.x, z.z, { map: 'cracks', r: z.r, color: 0x2a1c0c, alpha: 0.45, normal: true, life: z.life }); } } },
    iDui: { zone: { circle: false }, hit: inkHit(POISON, 'bubble', { n: 4, speed: 2, grav: 1 }) },
    iTaiji: { shock: (x, z) => { V.wall(x, z, { r0: 0.4, r1: 1.8, h: 1, color: PAPER, hot: 0xffffff, life: 0.45, twist: 3, spin: 10, op: 0.5 }); V.rays(x, 1, z, { color: 0xfff6e0, size: 2.6, life: 0.35, op: 0.5 }); } },

    icSplit: { orb: { color: 0xd8b070, hot: 0xfff0c8, halo: 1.1, core: 0.4, ribbon: { w: 0.5 }, end: (b) => V.debris(b.x, 0.7, b.z, { n: 3, color: 0x8a7458, speed: 3, up: 4, size: 0.14 }) },
      hit: (e) => { chip(e, { color: 0xd8b070, cell: 'spark', n: 6, speed: 7, blend: false, kind: 'rock', kc: 0x8a7458 }); V.hitstop(0.03, 0.8); } },
    icShift: {
      zone: { circle: false },
      shock: (x, z, r) => { V.nova(x, 0.6, z, { r: r * 1.1, color: 0x3a3a48, hot: PAPER, life: 0.45, op: 0.35 }); quake(x, z, r, 1.3); V.rays(x, 1.2, z, { color: GOLD, size: 5, life: 0.4, op: 0.3 }); },
      hit: inkHit(GOLD, 'ink', { n: 5, speed: 4 }), ultLight: 0xfff0d0
    },
    icSteam: {
      zone: { circle: false },
      shock: (x, z, r) => {
        V.nova(x, 0.6, z, { r: r * 1.1, color: 0xd0e8ff, hot: 0xffffff, life: 0.4, op: 0.45 });
        V.wall(x, z, { r0: 0.4, r1: r, h: 2.4, color: 0xe8f4ff, hot: 0xffffff, life: 0.6, rise: 0.15, op: 0.4, twist: 1 });
        V.burst(x, 0.6, z, { n: 14, cell: 'smoke', color: 0xf4f8ff, speed: 3, up: 4, size: 1.4, size1: 3, life: 1.4, alpha: 0.6, blend: 1, drag: 1.5, grav: 1 });
        V.kick(0.2); V.hitstop(0.06);
      },
      puff: (x, z) => V.burst(x, 0.3, z, { n: 2, cell: 'smoke', color: 0xf0f6ff, speed: 0.6, up: 1.6, size: 1, size1: 2.2, life: 1.2, alpha: 0.4, blend: 1, grav: 0.6 }),
      hit: inkHit(0xe0f0ff, 'drop', { n: 4 })
    },
    icDual: {
      zone: { circle: false },
      puff: (x, z, color) => {
        if (color === ARC_ELEM_COLOR.ice) {
          V.solid({ kind: 'shard', mode: 'phys', x, y: 5, z, vx: 0, vy: -14, vz: 0, grav: 0, size: 0.45, color: 0xd8f4ff, life: 0.34, spin: 4 });
          V.later(0.34, () => { V.burst(x, 0.3, z, { n: 8, cell: 'snow', color: 0xffffff, color1: ICE, speed: 3, up: 2, size: 0.3, life: 0.5, blend: 1 }); V.mark(x, z, { map: 'frost', r: 0.9, color: 0x5aa8e0, alpha: 0.5, normal: true, life: 1.6 }); V.debris(x, 0.3, z, { kind: 'shard', n: 3, color: 0xd8f4ff, speed: 3, up: 3, size: 0.1 }); });
        } else {
          V.wall(x, z, { r0: 0.3, r1: 0.5, h: 2, color: FIRE, hot: 0xffe0a0, life: 0.45, rise: 0.1, twist: 2, scroll: 4, op: 0.55, hShrink: true });
          V.mark(x, z, { map: 'scorch', r: 0.8, color: 0x1a0804, alpha: 0.5, normal: true, life: 1.6 });
        }
      },
      hit: (e) => chip(e, Math.random() < 0.5 ? { color: FIRE, cell: 'flame', grav: 2 } : { color: ICE, cell: 'snow' }),
      ultLight: 0xffc0a0
    },
    icRush: {
      puff: (x, z) => V.burst(x, 0.4, z, { n: 3, cell: 'leaf', color: 0xe0fff0, color1: WIND, speed: 3, up: 1.5, size: 0.35, life: 0.6, spin: 8, blend: 1, drag: 2 }),
      zap: (x1, y1, z1, x2, y2, z2, color, o) => V.zapBase(x1, y1, z1, x2, y2, z2, THUNDER, Object.assign({ w: 0.14 }, o)),
      hit: (e) => { chip(e, { color: THUNDER, cell: 'spark', n: 9, speed: 8, blend: false }); V.hitstop(0.06, 0.85); }
    },
    icThunder: {
      zone: { circle: false, init: (z) => {
        V.wall(z.x, z.z, { r0: 0.9, r1: 1.4, top: 2.4, h: 7, color: 0x5a6a90, hot: 0xd8e4ff, life: z.life, twist: 5, spin: 8, scroll: 3, op: 0.3, rise: 0.4, fin: 0.3, fade: 0.15 });
        V.mark(z.x, z.z, { map: 'swirl', r: z.r, color: 0x1a1c2a, alpha: 0.45, normal: true, life: z.life, grow: 0.4, spin: 2 });
      }, tick: (z, dt) => {
        if (Math.random() < dt * 30) { const a = Math.random() * TAU, h = Math.random() * 6, r = 1 + h * 0.25; V.emit({ x: z.x + Math.sin(a) * r, y: h, z: z.z + Math.cos(a) * r, vx: Math.cos(a) * 6, vy: 1.5, vz: -Math.sin(a) * 6, cell: Math.random() < 0.5 ? 'leaf' : 'wisp', color: 0xe8f0ff, color1: 0x8a9ac0, size: 0.4, life: 0.4, spin: 8, blend: 1 }); }
      } },
      zap: (x1, y1, z1, x2, y2, z2) => strike(x2, z2),
      hit: (e) => chip(e, { color: THUNDER, cell: 'spark', n: 6, speed: 6, blend: false }),
      ultLight: 0xb0c0ff
    },
    icGravity: {
      zone: { circle: false, tick: (z, dt) => { z._g = (z._g || 0) - dt; if (z._g <= 0) { z._g = 0.7; V.wall(z.x, z.z, { r0: z.r, r1: 0.3, h: 0.35, color: POISON, hot: 0xeaffc0, life: 0.7, op: 0.4, ease: (k) => k * k }); } } },
      hit: inkHit(POISON, 'bubble', { n: 4, speed: 2, grav: 1 })
    },
    icSwamp: {
      zone: { circle: false },
      puff: (x, z) => {
        V.mark(x, z, { map: 'swirl', r: 1.2, color: 0x1a3010, alpha: 0.6, normal: true, life: 3.5, grow: 0.3, spin: 1 });
        V.spires(x, z, { n: 4, r: 0.6, ring: true, kind: 'spire', color: 0x3a5a20, h: 1.1, w: 0.3, lean: -0.6, hold: 3.6, dust: false });
        V.burst(x, 0.2, z, { n: 8, cell: 'bubble', color: 0xeaffc0, color1: POISON, speed: 1.5, up: 2, size: 0.35, life: 0.9, grav: 0.5 });
      },
      hit: inkHit(POISON, 'bubble', { n: 3, speed: 2, grav: 1 }), ultLight: 0xc0f0a0
    },
    icTwo: { hit: (e) => chip(e, Math.random() < 0.5 ? { color: PAPER, cell: 'wisp', blend: false } : { color: INK, cell: 'ink' }) },
    icDayou: { shock: (x, z, r) => { firePillar(x, z, r * 0.6, 6); V.wall(x, z, { r0: 0.5, r1: r, h: 0.8, color: FIRE, hot: 0xffe0a0, life: 0.4, op: 0.5 }); V.kick(0.25); V.hitstop(0.07); }, hit: inkHit(FIRE, 'flame', { grav: 2, up: 2 }) },
    icShi: { spike: (x, z) => earthWall(x, z, 3.6), orb: waterOrb, hit: (e) => chip(e, { color: WATER, cell: 'drop', n: 7, speed: 5 }) },
    icFeng: {
      zone: { circle: false },
      puff: (x, z) => { V.burst(x, 0.2, z, { n: 3, cell: 'flame', rot: 0, color: 0xffc060, color1: 0xc8300a, speed: 1.5, up: 2, size: 0.6, size1: 0.05, life: 0.5, blend: 1 }); V.mark(x, z, { map: 'scorch', r: 0.6, color: 0x1a0804, alpha: 0.55, normal: true, life: 2.4 }); },
      zap: (x1, y1, z1, x2, y2, z2, color, o) => V.zapBase(x1, y1, z1, x2, y2, z2, THUNDER, Object.assign({ w: 0.12 }, o)),
      hit: (e) => { chip(e, { color: FIRE, cell: 'flame', n: 6, grav: 2 }); V.hitstop(0.05, 0.8); }
    },
    /* 3.19.2:每秒一圈水波往外擴 */
    icJing: { zone: { circle: false, init: (z) => { for (let k = 0; k < Math.ceil(z.life); k++) V.later(k, () => V.decal(z.x, z.z, { tex: 'ring', r0: 0.8, r: 3.4, color: WATER, alpha: 0.9, life: 1, ease: 'lin', follow: true })); } }, hit: inkHit(WATER, 'drop', { n: 5 }) },
    icDaxu: {
      zone: { circle: false },
      shock: (x, z, r) => { V.beam(x, 8, z, x, 0.2, z, { w: 0.9, color: GOLD, hot: 0xfff6d8, life: 0.3, grow: 0.05, scroll: -16, op: 0.55 }); quake(x, z, r, 0.8); },
      spike: () => {},
      hit: (e) => chip(e, { color: GOLD, cell: 'spark', n: 6, speed: 6, blend: false, kind: 'rock', kc: 0x8a7458 })
    },
    icDaguo: {
      zone: { circle: false, tick: (z, dt) => {
        z._w = (z._w || 0) - dt;
        if (z._w <= 0) { z._w = 0.22; V.wall(z.x, z.z, { r0: 0.6, r1: z.r, h: 2.2, top: 1.5, color: 0x5a9a30, hot: 0xeaffc0, life: 0.4, twist: 4, spin: 9, op: 0.35 }); }
        if (Math.random() < dt * 20) { const a = Math.random() * TAU; V.emit({ x: z.x + Math.sin(a) * z.r, y: Math.random() * 2, z: z.z + Math.cos(a) * z.r, vx: Math.cos(a) * 5, vy: 1, vz: -Math.sin(a) * 5, cell: Math.random() < 0.5 ? 'bubble' : 'leaf', color: 0xeaffc0, color1: POISON, size: 0.35, life: 0.4, spin: 6, blend: 1 }); }
      } },
      hit: inkHit(POISON, 'bubble', { n: 3, speed: 2, grav: 1 })
    },
    icLiangyi: {
      zone: { circle: false },
      shock: (x, z, r) => {
        V.wall(x, z, { r0: 0.5, r1: r, h: 1, color: PAPER, hot: 0xffffff, life: 0.45, op: 0.32, twist: 3, spin: 6 });
        V.wall(x, z, { r0: 0.3, r1: r * 0.8, h: 0.7, color: 0x202028, hot: 0x606070, life: 0.5, op: 0.6, ov: 1, twist: -3, spin: -6 });
        V.kick(0.3); V.hitstop(0.08);
      },
      hit: (e) => chip(e, Math.random() < 0.5 ? { color: PAPER, cell: 'wisp', blend: false } : { color: INK, cell: 'ink' }), ultLight: 0xfff6e0
    },
    icTaishan: {
      shock: (x, z, r) => { quake(x, z, r, 1.6); V.nova(x, 0.5, z, { r: r * 1.1, color: 0xc8a060, hot: 0xfff0c8, life: 0.45, op: 0.45 }); },
      spike: (x, z) => V.spires(x, z, { n: 3, r: 0.5, kind: 'spire', color: 0x8a7a5a, h: 2, w: 0.55, lean: 0.25, hold: 0.9, dustColor: 0x8a7458 }),
      hit: (e) => chip(e, { color: 0xd8b070, cell: 'spark', n: 7, speed: 7, blend: false, kind: 'rock', kn: 3, kc: 0x8a7458 }), ultLight: 0xffe0b0
    },
    icFengyu: {
      zone: { circle: false, init: (z) => { if (z.r < 5) windWall(1.9, z.life, WIND, 0.35); } },
      puff: (x, z) => { V.mark(x, z, { map: 'swirl', r: 0.7, color: 0x0a2040, alpha: 0.4, normal: true, life: 1 }); V.burst(x, 0.2, z, { n: 5, cell: 'drop', color: 0xe8f6ff, color1: WATER, speed: 2, up: 2.5, size: 0.25, life: 0.45, grav: -12, blend: 1 }); },
      hit: inkHit(WATER, 'drop', { n: 4 }), ultLight: 0xa0c8ff
    }
  });
})();
