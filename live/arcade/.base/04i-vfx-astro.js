/* ============================================
   秘儀地城 · 西洋占星的特效
   ────────────────────────────────────────────
   調性:深夜的星空 —— 深藍、銀白、青色。出手時頭上亮起那個星座的
   連線(行星就是一顆小行星繞身體一圈);地上打開一片「星空」
   (像地板破了一個洞看到夜空);招式是星軌、流星、行星、黑洞。
============================================ */

(() => {
  const V = ArcVfx;
  const rand = (a, b) => a + Math.random() * (b - a);
  const NAVY = 0x0a1030, SILVER = 0xdce6ff, CYAN = 0x7fe0ff, VIOLET = 0x9a70ff;
  const FIRE = 0xff7a4a, WATER = 0x6ab8ff, AIR = 0xb8f0d0, EARTH = 0xd8b070;
  const EL = { fire: FIRE, water: WATER, air: AIR, earth: EARTH };

  /* 星座的星星位置(0~1)與連線 —— 簡化過的樣子,認得出來就好 */
  const SIGNS = {
    aries:       { p: [[0.15, 0.45], [0.45, 0.35], [0.7, 0.42], [0.85, 0.6]], l: [[0, 1], [1, 2], [2, 3]] },
    leo:         { p: [[0.2, 0.7], [0.35, 0.45], [0.5, 0.3], [0.68, 0.32], [0.75, 0.5], [0.6, 0.62], [0.85, 0.75]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1], [4, 6]] },
    sagittarius: { p: [[0.2, 0.75], [0.4, 0.55], [0.6, 0.4], [0.8, 0.2], [0.55, 0.65], [0.72, 0.55], [0.68, 0.25]], l: [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [5, 2], [3, 6]] },
    cancer:      { p: [[0.5, 0.5], [0.3, 0.25], [0.2, 0.8], [0.75, 0.75], [0.55, 0.15]], l: [[0, 1], [0, 2], [0, 3], [1, 4]] },
    scorpio:     { p: [[0.15, 0.2], [0.25, 0.35], [0.35, 0.45], [0.45, 0.55], [0.58, 0.68], [0.72, 0.72], [0.82, 0.6], [0.78, 0.45]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]] },
    pisces:      { p: [[0.15, 0.25], [0.3, 0.4], [0.45, 0.6], [0.6, 0.8], [0.75, 0.6], [0.88, 0.45], [0.2, 0.12]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [0, 6]] },
    gemini:      { p: [[0.3, 0.15], [0.3, 0.5], [0.25, 0.85], [0.65, 0.15], [0.65, 0.5], [0.7, 0.85]], l: [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [1, 4]] },
    libra:       { p: [[0.5, 0.2], [0.2, 0.5], [0.8, 0.5], [0.3, 0.8], [0.7, 0.8]], l: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4]] },
    aquarius:    { p: [[0.15, 0.3], [0.32, 0.45], [0.48, 0.3], [0.62, 0.45], [0.8, 0.3], [0.5, 0.7], [0.7, 0.85]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [5, 6]] },
    taurus:      { p: [[0.2, 0.2], [0.4, 0.45], [0.5, 0.6], [0.8, 0.25], [0.6, 0.45], [0.55, 0.8]], l: [[0, 1], [1, 2], [3, 4], [4, 2], [2, 5]] },
    virgo:       { p: [[0.15, 0.3], [0.32, 0.4], [0.5, 0.35], [0.65, 0.5], [0.85, 0.45], [0.5, 0.7], [0.7, 0.85]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6]] },
    capricorn:   { p: [[0.15, 0.3], [0.5, 0.75], [0.85, 0.3], [0.55, 0.35], [0.3, 0.4]], l: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] }
  };

  /* ─── 畫出來的圖 ─── */
  /* 星座圖:銀色的細線 + 亮點 */
  const signTex = sign => V.paint('asign:' + sign, 256, 256, (g, w) => {
    const S = SIGNS[sign];
    g.strokeStyle = 'rgba(220,235,255,.75)'; g.lineWidth = 3; g.lineCap = 'round';
    S.l.forEach(([a, b]) => { g.beginPath(); g.moveTo(S.p[a][0] * w, S.p[a][1] * w); g.lineTo(S.p[b][0] * w, S.p[b][1] * w); g.stroke(); });
    S.p.forEach(([x, y], i) => {
      const r = i % 3 === 0 ? 14 : 10;
      const gr = g.createRadialGradient(x * w, y * w, 0, x * w, y * w, r);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(220,240,255,.9)'); gr.addColorStop(1, 'rgba(160,200,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x * w, y * w, r, 0, 6.283); g.fill();
    });
  });

  /* 一小片夜空:深藍的圓,邊緣暈開,裡面散著星星與一條淡淡的銀河 */
  const skyTex = () => V.paint('asky', 512, 512, (g, w) => {
    const c = w / 2;
    const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(17);
    const gr = g.createRadialGradient(c, c, 0, c, c, c);
    gr.addColorStop(0, 'rgba(14,22,64,1)'); gr.addColorStop(0.7, 'rgba(8,12,40,.95)'); gr.addColorStop(0.9, 'rgba(8,12,40,.5)'); gr.addColorStop(1, 'rgba(8,12,40,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
    g.save(); g.translate(c, c); g.rotate(-0.6);
    const mw = g.createLinearGradient(0, -60, 0, 60);
    mw.addColorStop(0, 'rgba(120,140,255,0)'); mw.addColorStop(0.5, 'rgba(150,170,255,.22)'); mw.addColorStop(1, 'rgba(120,140,255,0)');
    g.fillStyle = mw; g.fillRect(-c, -60, w, 120);
    g.restore();
    for (let i = 0; i < 220; i++) {
      const a = rnd() * 6.283, d = Math.sqrt(rnd()) * c * 0.85, x = c + Math.cos(a) * d, y = c + Math.sin(a) * d;
      const r = rnd() < 0.08 ? 2.6 : 0.6 + rnd() * 1.2;
      g.fillStyle = `rgba(${200 + rnd() * 55 | 0},${220 + rnd() * 35 | 0},255,${0.5 + rnd() * 0.5})`;
      g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    }
  });

  /* 行星:有光影的球,可以有環 */
  const planetTex = (key, c1, c2, ring) => V.paint('aplanet:' + key, 256, 256, (g, w) => {
    const c = w / 2, R = ring ? 62 : 96;
    const ringDraw = front => {
      if (!ring) return;
      g.save(); g.translate(c, c); g.scale(1, 0.32);
      g.strokeStyle = ring; g.lineWidth = 16;
      g.beginPath(); g.arc(0, 0, 112, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); g.stroke();
      g.restore();
    };
    ringDraw(false);
    const gr = g.createRadialGradient(c - R * 0.35, c - R * 0.35, R * 0.1, c, c, R);
    gr.addColorStop(0, c1); gr.addColorStop(0.8, c2); gr.addColorStop(1, 'rgba(0,0,0,.9)');
    g.fillStyle = gr; g.beginPath(); g.arc(c, c, R, 0, 6.283); g.fill();
    g.save(); g.beginPath(); g.arc(c, c, R, 0, 6.283); g.clip();
    g.globalAlpha = 0.18; g.fillStyle = '#000';
    for (let i = -3; i <= 3; i++) g.fillRect(c - R, c + i * R * 0.28 - 4, R * 2, 6);
    g.restore();
    ringDraw(true);
  });
  const PLANETS = {
    pSun:     ['#fff6c0', '#ff9a30', null],
    pMoon:    ['#f4f6ff', '#9aa4c8', null],
    pMercury: ['#e8fbff', '#6ab0d0', null],
    pVenus:   ['#fff0f6', '#ff8ac0', null],
    pMars:    ['#ffc0a0', '#c83a20', null],
    pJupiter: ['#ffe8c8', '#c08048', null],
    pSaturn:  ['#fff0c8', '#c0a060', 'rgba(240,220,170,.85)'],
    pUranus:  ['#e0fff8', '#50b8c0', 'rgba(200,250,255,.5)'],
    pNeptune: ['#d8e8ff', '#2a5ad0', null],
    pPluto:   ['#e8d8ff', '#6040a0', null]
  };
  const planetOf = id => { const P = PLANETS[id] || PLANETS.pMoon; return planetTex(id, P[0], P[1], P[2]); };

  /* ─── 小工具 ─── */
  /* 地上一片夜空(一般混合,會蓋住地板) */
  const sky = (x, z, r, o) => {
    o = o || {};
    const mat = V.basic(skyTex(), 0xffffff, { blending: THREE.NormalBlending });
    const m = new THREE.Mesh(V.plane(), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.065, z);
    m.renderOrder = 4;
    const life = o.life || 1.5, a0 = o.alpha == null ? 0.85 : o.alpha, G = V.G;
    return V.add(m, life, (k, dt, it) => {
      const el = it.max - it.life;
      const f = Math.min(1, el / (o.open || 0.25));
      m.scale.setScalar(r * 2 * (0.3 + 0.7 * (1 - Math.pow(1 - f, 3))));
      m.rotation.z += (o.spin == null ? 0.15 : o.spin) * dt;
      mat.opacity = a0 * Math.min(1, it.life / 0.35);
      if (o.follow && G) m.position.set(G.p.x, m.position.y, G.p.z);
      if (o.track) { const p = o.track(); if (p) m.position.set(p.x, m.position.y, p.z); }
    }, { mat });
  };

  /* 頭上亮起的星座 */
  const constellation = (x, z, sign, o) => {
    o = o || {};
    if (!SIGNS[sign]) return;
    const size = o.size || 2.2, life = o.life || 1.1, y = o.y == null ? 2.8 : o.y, G = V.G;
    const S = SIGNS[sign];
    S.p.forEach(([px, py], i) => {
      V.later(i * 0.04, () => {
        const p = o.follow && G ? G.p : { x, z };
        V.emit({ x: p.x + (px - 0.5) * size, y: y + (0.5 - py) * size, z: p.z, cell: 'twinkle', color: 0xffffff, color1: o.color || CYAN, size: 0.9, size1: 0.2, life: life * 0.8 });
      });
    });
    return V.sprite(signTex(sign), x, y, z, { add: true, color: o.color || SILVER, w: size, h: size, life, update: (k, dt, s, it) => {
      if (o.follow && G) s.position.set(G.p.x, y + 0.2 * k, G.p.z);
      it.mat.opacity = Math.min(1, k / 0.2) * (k > 0.7 ? (1 - k) / 0.3 : 1);
    } });
  };

  /* 一顆行星的圖(Sprite)。o: size life track(位置) update */
  const planet = (id, x, y, z, o) => {
    o = o || {};
    const size = o.size || 1;
    return V.sprite(planetOf(id), x, y, z, { w: size, h: size, life: o.life || 1, update: (k, dt, s, it) => {
      if (o.move) o.move(k, s);
      it.mat.opacity = Math.min(1, k / 0.12) * (k > 0.8 ? (1 - k) / 0.2 : 1);
    } });
  };

  /* 流星:從天上斜斜砸到 (x,z),t 秒後落地 */
  const meteor = (x, z, t, color, size) => {
    const H = 9, ox = x - 2.5, vx = 2.5 / t, vy = -H / t;
    V.emit({ x: ox, y: H, z, vx, vy, cell: 'flare', color: 0xffffff, color1: color, size: 1.8 * size, life: t });
    V.emit({ x: ox, y: H, z, vx, vy, cell: 'glow', color, size: 2.8 * size, life: t, alpha: 0.8 });
    for (let i = 1; i <= 8; i++) {
      const d = i * 0.06;
      V.emit({ x: ox - vx * d, y: H - vy * d, z, vx, vy, cell: 'spark', stretch: true, color: 0xffffff, color1: color, size: (1.2 - i * 0.1) * size, life: t + d, alpha: 0.9 - i * 0.08 });
    }
  };

  /* 黑洞:中間全黑、外面一圈發光的吸積盤,粒子被吸進去 */
  const blackHole = (x, z, r, life, color) => {
    V.decal(x, z, { tex: 'disc', r: r * 2.2, r0: r, color: color || VIOLET, alpha: 0.35, life, hold: true });
    V.decal(x, z, { tex: 'disc', r: r * 0.9, r0: 0.2, color: 0x000000, normal: true, alpha: 0.95, life, hold: true });
    V.decal(x, z, { tex: 'ring', r: r * 1.25, r0: r * 0.6, color: 0xffb070, life, hold: true, spin: 6, alpha: 0.9 });
    V.decal(x, z, { tex: 'ring', r: r * 1.6, r0: r, color: color || VIOLET, life, hold: true, spin: -3, alpha: 0.6 });
    V.aura({ life, every: 0.02, follow: false, x, z, fn: (px, pz) => {
      const a = rand(0, 6.28), d = r * rand(2.2, 3.5), sp = d / 0.45;
      V.emit({ x: px + Math.sin(a) * d, y: rand(0.2, 1.2), z: pz + Math.cos(a) * d,
        vx: -Math.sin(a) * sp + Math.cos(a) * sp * 0.6, vy: -0.6, vz: -Math.cos(a) * sp - Math.sin(a) * sp * 0.6,
        cell: Math.random() < 0.5 ? 'twinkle' : 'spark', stretch: true, color: 0xffffff, color1: Math.random() < 0.5 ? CYAN : 0xffb070, size: 0.45, size1: 0.05, life: 0.45 });
    } });
  };

  /* 星軌:地上一圈細細的軌道 */
  const orbitLine = (x, z, r, o) => V.decal(x, z, Object.assign({ tex: 'ring', r, r0: r * 0.92, color: SILVER, life: 1, alpha: 0.5, hold: true }, o || {}));


  /* ═════════ 流派風格 ═════════ */
  V.THEMES.astro = {
    cast(G, ctx) {
      const def = ctx.def || {};
      const deck = arcDeck('astro');
      const ids = ctx.kind === 'combo' ? (ctx.cards || []) : [def.id];
      const signs = ids.map(id => (deck.cards.find(c => c.id === id) || {}).sign).filter(Boolean);
      const planets = ids.filter(id => PLANETS[id]);
      if (signs.length) constellation(G.p.x, G.p.z, signs[0], { follow: true, size: def.ult ? 3 : 2.2, life: def.ult ? 1.5 : 1.1, color: EL[(deck.cards.find(c => c.sign === signs[0]) || {}).cat] || SILVER });
      planets.slice(0, 3).forEach((id, i, a) => {
        const a0 = i / a.length * Math.PI * 2;
        planet(id, G.p.x, 1.4, G.p.z, { size: 0.7, life: 0.9, move: (k, s) => {
          const ang = a0 + k * Math.PI * 2;
          s.position.set(G.p.x + Math.sin(ang) * 1.3, 1.4 + Math.cos(ang) * 0.25, G.p.z + Math.cos(ang) * 1.3);
        } });
      });
      sky(G.p.x, G.p.z, def.ult ? 3 : ctx.kind === 'combo' ? 2.2 : 1.5, { life: def.ult ? 1.4 : 0.9, follow: !def.ult, alpha: 0.7 });
      orbitLine(G.p.x, G.p.z, 1.3, { life: 0.8, follow: true, spin: 2 });
    },
    hit(x, y, z) {
      V.emit({ x, y, z, cell: 'twinkle', color: 0xffffff, color1: CYAN, size: 0.8, size1: 0.1, life: 0.3 });
      if (Math.random() < 0.4) {
        const a = rand(0, 6.28);
        V.emit({ x, y, z, vx: Math.sin(a) * 6, vy: 1, vz: Math.cos(a) * 6, cell: 'spark', stretch: true, color: 0xffffff, color1: SILVER, size: 0.5, life: 0.2 });
      }
    },
    trail(b) {
      V.emit({ x: b.x + rand(-0.2, 0.2), y: 0.8, z: b.z + rand(-0.2, 0.2), cell: 'twinkle', color: 0xffffff, color1: CYAN, size: 0.35, size1: 0.05, life: 0.6 });
    },
    zone(z) {
      const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * z.r;
      V.emit({ x: z.x + Math.sin(a) * d, y: 0.2, z: z.z + Math.cos(a) * d, vy: 0.6, cell: 'twinkle', color: 0xffffff, color1: SILVER, size: 0.3, life: 1.1, fadeIn: 0.3 });
    }
  };

  /* ─── 四象的地形(單張與共鳴共用) ─── */
  const fireZone = (G, z, sign, big) => {
    sky(z.x, z.z, z.r * 1.1, { life: z.life, alpha: 0.55 });
    if (sign === 'aries') {
      meteor(z.x, z.z, 0.22, FIRE, 1.2);
      V.later(0.22, () => V.decal(z.x, z.z, { tex: 'crack', r: z.r, r0: z.r * 0.8, color: FIRE, life: 1.5, hold: true }));
    } else if (sign === 'leo') {
      /* 獅子:身邊一圈像鬃毛的火焰往外放射 */
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * Math.PI * 2;
        V.emit({ x: z.x + Math.sin(a) * 0.6, y: 0.4, z: z.z + Math.cos(a) * 0.6, vx: Math.sin(a) * 5, vy: 1.2, vz: Math.cos(a) * 5, cell: 'flame', color: 0xffe0a0, color1: FIRE, size: 0.9, size1: 0.2, life: 0.5, drag: 3, rot: 0 });
      }
      V.decal(z.x, z.z, { tex: 'ring', r: z.r * 1.2, r0: 0.4, color: 0xffc060, life: 0.6 });
      V.light(z.x, z.z, 0xffa040, 2, 0.5);
    } else {
      /* 射手:遠處下一陣小流星雨 */
      for (let i = 0; i < 4; i++) {
        const a = rand(0, 6.28), d = rand(0, z.r), t = 0.2 + i * 0.12;
        meteor(z.x + Math.sin(a) * d, z.z + Math.cos(a) * d, t, FIRE, 0.7);
      }
    }
    z.vfxTick = (z, dt) => {
      if (Math.random() < dt * 10) {
        const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * z.r;
        V.emit({ x: z.x + Math.sin(a) * d, y: 0.2, z: z.z + Math.cos(a) * d, vy: rand(1.2, 2.2), cell: 'flame', color: 0xffe0a0, color1: FIRE, size: 0.6, size1: 0.1, life: 0.6, rot: 0 });
      }
      if (big && Math.random() < dt * 2) { const a = rand(0, 6.28), d = rand(0, z.r); meteor(z.x + Math.sin(a) * d, z.z + Math.cos(a) * d, 0.3, FIRE, 0.6); }
    };
  };
  const earthZone = (G, z, sign) => {
    sky(z.x, z.z, z.r * 1.1, { life: z.life, alpha: 0.5 });
    V.burst(z.x, 0.2, z.z, { n: 14, cell: 'hex', color: 0xfff0c8, color1: EARTH, speed: 3, up: 2.5, size: 0.5, life: 0.9, grav: -10, spin: 6, blend: 1 });
    if (sign === 'virgo') V.burst(G.p.x, 0.3, G.p.z, { n: 12, cell: 'leaf', color: 0xfff6c0, color1: 0xd8c060, speed: 1.5, up: 3, size: 0.4, life: 1.2, grav: 1, spin: 3, blend: 1 });
    if (sign === 'capricorn') V.dome(G.p.x, G.p.z, { r: 1.2, color: EARTH, life: 1, op: 0.6 });
    z.vfxTick = (z, dt) => {
      if (Math.random() < dt * 4) {
        const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * z.r;
        V.emit({ x: z.x + Math.sin(a) * d, y: 0.1, z: z.z + Math.cos(a) * d, vy: 2, cell: 'shard', color: 0xfff0c8, color1: EARTH, size: 0.6, size1: 0.2, life: 0.5, drag: 3, rot: 0, blend: 1 });
      }
    };
  };
  const waterWave = (G, R, sign, big) => {
    /* 只有巨蟹(和共鳴、大招)是一圈一圈的潮水;天蠍是毒針,雙魚是兩條魚 */
    if (big || sign === 'cancer') {
      for (let i = 0; i < 3; i++) V.later(i * 0.12, () => V.decal(G.p.x, G.p.z, { tex: 'ring', r: R, r0: 0.5, color: WATER, life: 0.7, alpha: 0.8 - i * 0.2 }));
      V.burst(G.p.x, 0.3, G.p.z, { n: 20, cell: 'drop', color: 0xe0f4ff, color1: WATER, speed: R * 1.4, up: 1, size: 0.4, life: 0.6, grav: -10, rot: 0 });
    }
    G.enemies.forEach(e => {
      if (e.spawn > 0 || Math.hypot(e.x - G.p.x, e.z - G.p.z) > R) return;
      if (sign === 'scorpio' && e._sting !== G.time) return;
      V.emit({ x: e.x, y: 1.4, z: e.z, cell: 'drop', color: 0xe0f4ff, color1: WATER, size: 0.6, life: 0.7, vy: 0.5, rot: 0 });
      if (sign === 'scorpio') V.burst(e.x, 0.8, e.z, { n: 5, cell: 'bubble', color: 0xe8c0ff, color1: VIOLET, speed: 1.5, up: 2, size: 0.35, life: 0.7 });
    });
    if (sign === 'cancer') V.dome(G.p.x, G.p.z, { r: 1.3, color: WATER, life: 1.2, op: 0.7 });
    if (sign === 'pisces') {
      /* 3.34.4:兩條特效庫的追蹤水魚沿著同一條螺旋游出去,頭朝游的方向(只改長相;低畫質不載) */
      const t0 = G.time;
      for (let f = 0; f < 2; f++) {
        try { if (V.sheetFx) V.sheetFx('water_fish_bolt', G.p.x, 1, G.p.z, { size: 0.9, add: true, loop: true, life: 1.2,
          track: () => {
            const k = Math.min(1, (G.time - t0) / 1.2), a = k * 9 + f * Math.PI, rr = 1 + k * 2.5;
            const vx = Math.cos(a) * 9 * rr + Math.sin(a) * 2.5, vz = -Math.sin(a) * 9 * rr + Math.cos(a) * 2.5;
            return { x: G.p.x + Math.sin(a) * rr, z: G.p.z + Math.cos(a) * rr, rot: Math.atan2(-vz, vx) };
          } }); } catch (_) {}
      }
      V.aura({ life: 1.2, every: 0.02, fn: (x, z, dt, k) => {
        for (let f = 0; f < 2; f++) {
          const a = k * 9 + f * Math.PI, rr = 1 + k * 2.5;
          V.emit({ x: x + Math.sin(a) * rr, y: 1, z: z + Math.cos(a) * rr, cell: Math.random() < 0.3 ? 'drop' : 'wisp', color: 0xffffff, color1: f ? WATER : 0x9affe0, size: 0.6, size1: 0.1, life: 0.4 });
        }
      } });
    }
  };
  const airBuff = (G, dur, sign, big) => {
    V.aura({ life: dur, every: big ? 0.03 : 0.05, fn: (x, z) => {
      const a = G.time * 6 + rand(0, 6.28), r = rand(0.8, 1.4);
      V.emit({ x: x + Math.sin(a) * r, y: rand(0.2, 1.6), z: z + Math.cos(a) * r, vx: Math.cos(a) * 3, vz: -Math.sin(a) * 3, vy: 0.5,
        cell: Math.random() < 0.5 ? 'wisp' : 'twinkle', color: 0xffffff, color1: AIR, size: 0.4, size1: 0.05, life: 0.4 });
    } });
    if (sign === 'gemini') G.decoys.slice(-1).forEach(d => { constellation(d.x, d.z, 'gemini', { size: 1.6, life: 0.9 }); sky(d.x, d.z, 1.1, { life: 0.8, track: () => d }); });
    if (sign === 'libra') V.dome(G.p.x, G.p.z, { r: 1.2, color: AIR, life: 0.9, op: 0.6 });
    if (sign === 'aquarius') {
      V.burst(G.p.x, 0.4, G.p.z, { n: 16, cell: 'drop', color: 0xffffff, color1: WATER, speed: 6, up: 1.5, size: 0.4, life: 0.5, grav: -10, rot: 0 });
    }
  };

  /* ═════════ 每一招 ═════════ */
  Object.assign(ArcVfxSkill, {
    /* 火象(牡羊/獅子/射手):地上開一片星空,火從星空裡竄出來 */
    aFire(G, c, m) {
      const sign = c.def.sign;
      signConst(sign, FIRE);
      m.zones.forEach(z => fireZone(G, z, sign, false));
      m.bullets.forEach(b => {
        b.vfxTrail = b => {
          V.emit({ x: b.x, y: 0.8, z: b.z, cell: 'flame', color: 0xffe0a0, color1: FIRE, size: 0.6, size1: 0.1, life: 0.35, rot: 0 });
          V.emit({ x: b.x, y: 0.8, z: b.z, vx: rand(-1, 1), vz: rand(-1, 1), cell: 'twinkle', color: 0xffffff, color1: CYAN, size: 0.3, life: 0.5 });
        };
      });
    },
    /* 水象(巨蟹/天蠍/雙魚):三圈水波從身上擴散出去 */
    aWater(G, c) { signConst(c.def.sign, WATER); waterWave(G, 5, c.def.sign, false); },
    /* 風象(雙子/天秤/水瓶):身邊捲起一圈帶著星光的風 */
    aAir(G, c) { signConst(c.def.sign, AIR); airBuff(G, 4, c.def.sign, false); },
    /* 土象(金牛/處女/摩羯):星空裡長出金色的晶石 */
    aEarth(G, c, m) { signConst(c.def.sign, EARTH); m.zones.forEach(z => earthZone(G, z, c.def.sign)); },

    /* 太陽:一顆小太陽慢慢飛,日冕的火焰一直往外噴 */
    pSun(G, c, m) {
      m.bullets.forEach(b => {
        const s = planet('pSun', b.x, 0.9, b.z, { size: 1.5, life: 2.4, move: (k, sp) => { sp.position.set(b.x, 0.9, b.z); if (b.dead) sp.visible = false; } });
        b.vfxTrail = b => {
          const a = rand(0, 6.28);
          V.emit({ x: b.x, y: 0.9, z: b.z, vx: Math.sin(a) * 2.5, vy: Math.cos(a) * 2.5, vz: rand(-0.5, 0.5), cell: 'flame', color: 0xffe0a0, color1: 0xff8a30, size: 0.6, size1: 0.1, life: 0.35 });
        };
        b.vfxEnd = b => {
          s.dead = true;
          V.nova(b.x, 0.9, b.z, { r: 2.4, color: 0xffb040, hot: 0xfff6d0, life: 0.4, op: 0.5 });
          V.wall(b.x, b.z, { r0: 0.4, r1: 0.9, h: 3, color: 0xff8a30, hot: 0xffe0a0, life: 0.5, rise: 0.1, twist: 2, scroll: 5, op: 0.5, hShrink: true });
          V.mark(b.x, b.z, { map: 'scorch', r: 1.6, color: 0x1a0804, alpha: 0.55, normal: true, life: 2 });
          V.light(b.x, b.z, 0xffa040, 2, 0.4); V.kick(0.15);
        };
      });
    },
    /* 月亮:頭上一彎銀色的月亮,銀色的月光一個一個彈過去 */
    pMoon(G) {
      V.emit({ x: G.p.x, y: 2.8, z: G.p.z, cell: 'moon', color: 0xdce6ff, color1: SILVER, size: 1.5, life: 1, rot: -0.4, alpha: 0.8 });
      V.rays(G.p.x, 2.8, G.p.z, { color: SILVER, size: 1.6, life: 0.5, op: 0.18 });
      V.burst(G.p.x, 2.6, G.p.z, { n: 10, cell: 'twinkle', color: 0xffffff, color1: SILVER, speed: 2, size: 0.35, life: 0.7 });
    },
    /* 水星:原地留下一個殘影,一瞬間閃到前面,中間一道青色的光 */
    pMercury(G, c, m) {
      const f = m.from;
      V.streak(f.x, f.z, Math.atan2(G.p.x - f.x, G.p.z - f.z), Math.hypot(G.p.x - f.x, G.p.z - f.z), CYAN, { w: 0.8, life: 0.5 });
      [f, G.p].forEach(p => {
        V.burst(p.x, 0.6, p.z, { n: 12, cell: 'snow', color: 0xffffff, color1: CYAN, speed: 3, size: 0.4, life: 0.6, spin: 4 });
        V.emit({ x: p.x, y: 0.9, z: p.z, cell: 'flare', color: 0xffffff, color1: CYAN, size: 2, size1: 0.4, life: 0.25 });
      });
      planet('pMercury', f.x, 1, f.z, { size: 0.8, life: 0.5 });
      V.decal(G.p.x, G.p.z, { tex: 'ring', r: 1.8, r0: 0.3, color: CYAN, life: 0.45 });
    },
    /* 金星:一道粉紅色的光穿過去,沿路開出玫瑰 */
    pVenus(G, c, m) {
      V.streak(G.p.x, G.p.z, c.aim, 10, 0xff9ac8, { w: 0.6, life: 0.5 });
      m.bullets.forEach(b => {
        b.vfxTrail = b => {
          if (Math.random() < 0.5) V.emit({ x: b.x + rand(-0.4, 0.4), y: 0.3, z: b.z + rand(-0.4, 0.4), vy: 0.6, cell: 'rose', color: 0xffd0e0, color1: 0xff6aa8, size: 0.1, size1: 0.5, life: 0.9, blend: 1 });
          V.emit({ x: b.x, y: 0.8, z: b.z, cell: 'heart', color: 0xffffff, color1: 0xff9ac8, size: 0.35, size1: 0.05, life: 0.4, rot: 0 });
        };
      });
    },
    /* 火星:五顆紅色的小火箭拖著尾巴追敵人 */
    pMars(G, c) {
      planet('pMars', G.p.x, 2.4, G.p.z, { size: 0.9, life: 0.6, move: (k, s) => s.position.set(G.p.x, 2.4 + k * 0.4, G.p.z) });
      const n0 = G.bullets.length;
      V.later(0.32, () => G.bullets.slice(n0).forEach(b => {
        if (b.card !== 'pMars' || b.vfxTrail) return;
        b.vfxTrail = b => {
          V.emit({ x: b.x, y: 0.8, z: b.z, vx: rand(-0.4, 0.4), vy: rand(0, 0.5), vz: rand(-0.4, 0.4), cell: 'smoke', color: 0x8a6a6a, color1: 0x3a2a2a, size: 0.4, size1: 0.9, life: 0.5, alpha: 0.4 });
          V.emit({ x: b.x, y: 0.8, z: b.z, cell: 'flame', color: 0xffe0a0, color1: 0xff4020, size: 0.5, size1: 0.1, life: 0.2 });
        };
        b.vfxEnd = b => { V.nova(b.x, 0.8, b.z, { r: 0.9, color: 0xff6040, hot: 0xfff0d0, life: 0.25, op: 0.5 }); V.decal(b.x, b.z, { tex: 'crack', r: 0.7, r0: 0.6, color: 0xff6040, life: 0.8, hold: true }); };
      }));
    },
    /* 木星:身後浮出一顆巨大的木星,身上罩一層琥珀色的護盾 */
    pJupiter(G) {
      planet('pJupiter', G.p.x, 3.6, G.p.z, { size: 2, life: 4, move: (k, s) => s.position.set(G.p.x - 1.2, 3.6 + Math.sin(k * 8) * 0.08, G.p.z + 0.4) });
      V.dome(G.p.x, G.p.z, { r: 1.3, color: 0xffb060, life: 4, op: 0.55, follow: true });
      orbitLine(G.p.x, G.p.z, 2, { life: 4, follow: true, color: 0xffd0a0, alpha: 0.4, spin: 0.5 });
      V.burst(G.p.x, 0.3, G.p.z, { n: 20, cell: 'twinkle', color: 0xffffff, color1: 0xffc080, speed: 4, up: 2, size: 0.4, life: 0.7 });
    },
    /* 土星:地上一道環從外往內收,四顆碎石沿著環轉 */
    pSaturn(G) {
      /* 3.10.6:碎石由外往內收網,地上的土星環跟著從 4.2 格收到 1.4 格 */
      orbitLine(G.p.x, G.p.z, 1.4, { r0: 4.2, life: 4, follow: true, color: 0xf0dcaa, alpha: 0.75, sx: 1 });
      orbitLine(G.p.x, G.p.z, 1.7, { r0: 4.5, life: 4, follow: true, color: 0xc0a060, alpha: 0.4 });
      const rocks = G.orbit.filter(o => o.group === 'saturn').slice(-4);
      V.aura({ life: 4, every: 0.04, fn: () => rocks.forEach(o => {
        if (o.life <= 0) return;
        V.emit({ x: o.x, y: 0.8, z: o.z, cell: 'dot', color: 0xfff0c8, color1: 0xc0a060, size: 0.35, size1: 0.05, life: 0.4 });
      }) });
      planet('pSaturn', G.p.x, 2.6, G.p.z, { size: 1.4, life: 0.9, move: (k, s) => s.position.set(G.p.x, 2.6 + k * 0.4, G.p.z) });
    },
    /* 天王星:前面打開一個小黑洞,把敵人吸過去 */
    pUranus(G, c, m) {
      m.zones.forEach(z => blackHole(z.x, z.z, 0.6, z.life, 0x50b8c0));
    },
    /* 海王星:一大團深藍的海浪推過去,浪花一路往兩邊濺 */
    pNeptune(G, c, m) {
      m.bullets.forEach(b => {
        b.vfxTrail = b => {
          const nx = Math.cos(c.aim), nz = -Math.sin(c.aim), s = Math.random() < 0.5 ? 1 : -1;
          V.emit({ x: b.x + nx * s * 0.9, y: 0.4, z: b.z + nz * s * 0.9, vx: nx * s * 3, vy: rand(1.5, 3), vz: nz * s * 3, cell: 'drop', color: 0xe0f4ff, color1: WATER, size: 0.45, life: 0.5, grav: -12, rot: 0 });
          V.emit({ x: b.x, y: 0.2, z: b.z, cell: 'glow', color: 0x2a5ad0, size: 2.4, size1: 3, life: 0.5, alpha: 0.4 });
        };
        b.vfxEnd = b => {
          V.burst(b.x, 0.5, b.z, { n: 18, cell: 'drop', color: 0xe0f4ff, color1: WATER, speed: 5, up: 2, size: 0.45, life: 0.6, grav: -14, rot: 0 });
          V.decal(b.x, b.z, { tex: 'ring', r: 2.5, r0: 0.6, color: WATER, life: 0.6 });
        };
      });
    },
    /* 冥王星:一道很快的紫黑色光,打中的敵人身上被吸出一個小洞 */
    pPluto(G, c, m) {
      m.bullets.forEach(b => {
        b.vfxTrail = b => V.emit({ x: b.x, y: 0.8, z: b.z, cell: 'smoke', color: 0x6040a0, color1: 0x140828, size: 0.6, size1: 1, life: 0.4, alpha: 0.6 });
        b.vfxEnd = b => {
          V.decal(b.x, b.z, { tex: 'ring', r: 0.2, r0: 1.6, color: VIOLET, life: 0.4, ease: 'lin' });
          V.emit({ x: b.x, y: 0.8, z: b.z, cell: 'glow', color: 0x000000, size: 1.6, size1: 0.2, life: 0.4, blend: 1, alpha: 0.8 });
          V.burst(b.x, 0.8, b.z, { n: 10, cell: 'spark', stretch: true, color: 0xffffff, color1: VIOLET, speed: 5, size: 0.4, life: 0.25 });
        };
      });
    },

    /* ═══ 組合 ═══ */
    /* 星象共鳴:兩個星座一起亮,單張的效果放大一倍 */
    acRes(G, c, m) {
      const el = c.def.el, sign = { fire: 'leo', water: 'cancer', air: 'libra', earth: 'taurus' }[el];
      sky(G.p.x, G.p.z, 3, { life: 1.4, alpha: 0.7 });
      if (el === 'fire') m.zones.forEach(z => fireZone(G, z, sign, true));
      if (el === 'earth') m.zones.forEach(z => earthZone(G, z, sign));
      if (el === 'water') waterWave(G, 10, sign, true);
      if (el === 'air') airBuff(G, 8, sign, true);
    },
    /* 星河結界(大招):整個房間變成星空,一個巨大的黃道盤在腳下轉,四象各自降下天災 */
    acRealm(G, c, m) {
      const el = c.def.el, col = EL[el];
      m.zones.forEach(z => {
        sky(G.p.x, G.p.z, 13, { life: z.life, alpha: 0.6, open: 0.6, spin: 0.05 });
        V.circle(G.p.x, G.p.z, { r: 8, color: col, life: z.life, school: 'astro', spin: 0.25, reveal: 0.8, op: 0.7 });
        z.vfxTick = (z, dt) => {
          if (Math.random() > dt * 8) return;
          const x = rand(-1, 1) * G.W, zz = rand(-1, 1) * G.H;
          if (el === 'fire') meteor(x, zz, 0.35, FIRE, 0.8);
          else if (el === 'water') { V.decal(x, zz, { tex: 'ring', r: 2.5, r0: 0.3, color: WATER, life: 0.8, alpha: 0.7 }); V.burst(x, 0.3, zz, { n: 4, cell: 'bubble', color: 0xe0f4ff, color1: WATER, speed: 1, up: 2, size: 0.4, life: 0.8 }); }
          else if (el === 'air') V.emit({ x, y: rand(0.5, 2), z: zz, vx: 8, vz: rand(-1, 1), cell: 'wisp', stretch: true, color: 0xffffff, color1: AIR, size: 1.2, size1: 0.3, life: 0.5 });
          else V.emit({ x, y: 0.1, z: zz, vy: 2.5, cell: 'shard', color: 0xfff0c8, color1: EARTH, size: 0.9, size1: 0.3, life: 0.5, drag: 3, rot: 0, blend: 1 });
        };
      });
    },
    /* 日月同輝:一金一銀兩顆光球互相繞著,一起往前飛 */
    acSunMoon(G, c, m) {
      m.bullets.forEach(b => {
        const twin = (id, ph) => planet(id, b.x, 1, b.z, { size: 1.2, life: 2.6, move: (k, s) => {
          const a = G.time * 8 + ph;
          s.position.set(b.x + Math.cos(a) * 0.7 * Math.cos(c.aim), 1 + Math.sin(a) * 0.3, b.z - Math.cos(a) * 0.7 * Math.sin(c.aim));
          if (b.dead) s.visible = false;
        } });
        twin('pSun', 0); twin('pMoon', Math.PI);
        b.vfxTrail = b => {
          V.emit({ x: b.x, y: 1, z: b.z, cell: 'flare', color: 0xfff0c0, size: 1.2, size1: 0.2, life: 0.3 });
          V.emit({ x: b.x + rand(-0.6, 0.6), y: 1, z: b.z + rand(-0.6, 0.6), cell: 'twinkle', color: 0xffffff, color1: Math.random() < 0.5 ? 0xffc040 : SILVER, size: 0.4, life: 0.6 });
        };
        b.vfxEnd = b => { V.nova(b.x, 1, b.z, { r: 2.2, color: 0xffc040, hot: 0xffffff, life: 0.4, op: 0.5 }); V.wall(b.x, b.z, { r0: 0.3, r1: 2, h: 0.8, color: SILVER, hot: 0xffffff, life: 0.45, op: 0.4, twist: 3, spin: 6 }); };
      });
    },
    /* 重力超新星:先是黑洞把敵人吸進去,火星彈飛進黑洞裡,最後炸成一顆超新星 */
    acNova(G, c, m) {
      m.zones.forEach(z => {
        blackHole(z.x, z.z, 0.9, z.life, VIOLET);
        V.later(z.life, () => {
          V.burst(z.x, 1, z.z, { n: V.N(40), cell: 'twinkle', color: 0xffffff, color1: 0xff9040, speed: 10, size: 0.5, life: 0.8, drag: 1.5 });
          V.light(z.x, z.z, 0xffa060, 2.2, 0.6);
        });
      });
    },
    /* 潮汐死光破:一道巨浪推出去,紫色的死光在敵人之間連鎖 */
    acTide(G, c, m) {
      sky(G.p.x, G.p.z, 2.2, { life: 1, alpha: 0.6 });
      planet('pNeptune', G.p.x - 0.7, 2.6, G.p.z, { size: 0.9, life: 1 });
      planet('pPluto', G.p.x + 0.7, 2.6, G.p.z, { size: 0.7, life: 1 });
      m.bullets.forEach(b => {
        b.vfxTrail = b => {
          for (let s = -1; s <= 1; s += 2) {
            const nx = Math.cos(c.aim) * s, nz = -Math.sin(c.aim) * s;
            V.emit({ x: b.x + nx * 1.2, y: 0.3, z: b.z + nz * 1.2, vx: nx * 4, vy: rand(2, 3.5), vz: nz * 4, cell: 'drop', color: 0xe0f4ff, color1: WATER, size: 0.5, life: 0.55, grav: -12, rot: 0 });
          }
          V.emit({ x: b.x, y: 0.9, z: b.z, cell: 'wisp', color: 0xe8d8ff, color1: VIOLET, size: 1.2, size1: 0.3, life: 0.35 });
        };
      });
    },
    /* 九星連珠(大招):九顆行星沿著瞄準的方向排成一直線,一道金色的天罰光柱橫掃過去 */
    acNine(G, c) {
      const ids = Object.keys(PLANETS).slice(0, 9);
      const sx = Math.sin(c.aim), sz = Math.cos(c.aim);
      /* 3.62.0:光柱是固定型(傷害定在放招的地方),行星、光痕、光柱全部用放招那一刻的起點,
         晚一點才出來的也一樣,不跟著主角走 */
      const x0 = G.p.x, z0 = G.p.z;
      ids.forEach((id, i) => {
        const d = 1.2 + i * 1.45;
        V.later(i * 0.05, () => planet(id, x0 + sx * d, 2.2, z0 + sz * d, { size: 0.9, life: 3 - i * 0.05 }));
      });
      V.streak(x0, z0, c.aim, 14, 0xffe08a, { w: 1.6, life: 3, alpha: 0.6 });
      V.streak(x0, z0, c.aim, 14, 0xffffff, { w: 0.7, life: 3, alpha: 0.8 });
      V.aura({ life: 3, every: 0.02, follow: false, x: x0, z: z0, fn: (x, z) => {
        const d = rand(0, 14), off = rand(-0.8, 0.8);
        V.emit({ x: x + sx * d + sz * off, y: rand(0.2, 2), z: z + sz * d - sx * off, vx: sx * 3, vy: 1, vz: sz * 3, cell: 'twinkle', color: 0xffffff, color1: 0xffe08a, size: 0.45, life: 0.5 });
      } });
      for (let i = 0; i < 6; i++) V.later(i * 0.5, () => V.pillar(x0 + sx * 7, z0 + sz * 7, { r: 0.6, h: 7, color: 0xffe08a, life: 0.5 }));
      V.light(x0 + sx * 6, z0 + sz * 6, 0xffe08a, 2, 3);
    },

    /* ═══ v2.9.6 補的組合與大招 ═══ */
    /* 金火相會:金星與火星在頭上相會,一串粉紅與火紅的心形火箭追出去 */
    acVenusMars(G, c) {
      planet('pVenus', G.p.x - 0.6, 2.6, G.p.z, { size: 0.8, life: 0.9 });
      planet('pMars', G.p.x + 0.6, 2.6, G.p.z, { size: 0.8, life: 0.9 });
      /* 火箭是一枚一枚排隊射出的,這段時間裡新冒出來的都換上愛心拖尾 */
      const heart = b => V.emit({ x: b.x, y: 0.8, z: b.z, cell: Math.random() < 0.6 ? 'heart' : 'flame', rot: 0, color: 0xffe0f0, color1: b.color, size: 0.4, size1: 0.05, life: 0.3 });
      V.aura({ life: 0.6, every: 0.02, fn: () => {
        G.bullets.forEach(b => { if (b.card === 'aVenusMars' && !b.vfxTrail) b.vfxTrail = heart; });
      } });
    },
    /* 木土大合相:木星與土星疊在頭上,身體變大,六顆隕石分內外兩圈反方向轉 */
    acGreatConj(G) {
      planet('pJupiter', G.p.x, 3.8, G.p.z, { size: 2.2, life: 5, move: (k, s) => s.position.set(G.p.x - 0.5, 3.8 + Math.sin(k * 8) * 0.08, G.p.z + 0.3) });
      planet('pSaturn', G.p.x, 3.8, G.p.z, { size: 1.6, life: 5, move: (k, s) => s.position.set(G.p.x + 0.9, 3.4, G.p.z + 0.4) });
      V.dome(G.p.x, G.p.z, { r: 1.6, color: 0xffc080, life: 5, op: 0.5, follow: true });
      orbitLine(G.p.x, G.p.z, 1.4, { life: 5, follow: true, color: 0xffd0a0, alpha: 0.6 });     // 內圈(木星)
      orbitLine(G.p.x, G.p.z, 3.4, { life: 5, follow: true, color: 0xf0dcaa, alpha: 0.6, spin: -0.5 });   // 外圈(土星),反方向
      const rocks = G.orbit.filter(o => o.group === 'greatConj').slice(-6);
      V.aura({ life: 5, every: 0.04, fn: () => rocks.forEach(o => {
        if (o.life <= 0) return;
        V.emit({ x: o.x, y: 0.8, z: o.z, cell: 'shard', color: 0xfff0c8, color1: 0xc0a060, size: 0.4, size1: 0.05, life: 0.35, rot: 0 });
      }) });
      ArcVfxSig.acGreatConj.shock(G.p.x, G.p.z, 2.4);
    },
    /* 水星入雙子:原地亮起雙子座,兩個分身各自站在星空裡,冰晶炸開 */
    acMercGemini(G, c, m) {
      if (ArcVfxSkill.pMercury) ArcVfxSkill.pMercury(G, c, m);
      constellation(m.from.x, m.from.z, 'gemini', { size: 2, life: 1.2, color: CYAN });
      m.decoys.forEach(d => sky(d.x, d.z, 0.9, { life: 3, track: () => d, alpha: 0.7 }));
      V.burst(m.from.x, 0.6, m.from.z, { n: 20, cell: 'shard', color: 0xffffff, color1: CYAN, speed: 5, up: 1.5, size: 0.4, life: 0.6, grav: -8, spin: 6 });
    },
    /* 冥王入天蠍:頭上亮起天蠍座,三道紫黑死光像蠍尾一樣刺出去 */
    acPlutoScorp(G, c, m) {
      constellation(G.p.x, G.p.z, 'scorpio', { size: 2.4, life: 1.1, color: VIOLET });
      if (ArcVfxSkill.pPluto) ArcVfxSkill.pPluto(G, c, m);
      m.bullets.forEach(b => V.streak(G.p.x, G.p.z, b.ang, 12, VIOLET, { w: 0.5, life: 0.4 }));
    },
    /* 烈日王座‧太陽歸位(大招):太陽落在頭上,獅子座與牡羊座一左一右亮起,全場燒紅,腳下一圈火海 */
    acSunThrone(G, c, m) {
      planet('pSun', G.p.x, 4, G.p.z, { size: 3, life: 1.6, move: (k, s) => s.position.set(G.p.x, 4 + k * 0.4, G.p.z) });
      constellation(G.p.x - 2, G.p.z, 'leo', { size: 2.4, life: 1.4, color: FIRE });
      constellation(G.p.x + 2, G.p.z, 'aries', { size: 2, life: 1.4, color: FIRE });
      V.rays(G.p.x, 3, G.p.z, { color: 0xffd080, size: 5, life: 0.6, op: 0.35 });
      G.enemies.forEach(e => { if (e.spawn <= 0) meteor(e.x, e.z, 0.3, FIRE, 0.7); });
      m.zones.forEach(z => {
        sky(G.p.x, G.p.z, z.r, { life: z.life, alpha: 0.45, follow: true });
        z.vfxTick = (z, dt) => {
          if (Math.random() < dt * 22) {
            const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * z.r;
            V.emit({ x: z.x + Math.sin(a) * d, y: 0.15, z: z.z + Math.cos(a) * d, vy: rand(1.5, 2.6), cell: 'flame', rot: 0, color: 0xfff0b0, color1: FIRE, size: rand(0.6, 1), size1: 0.1, life: 0.55 });
          }
        };
      });
      V.light(G.p.x, G.p.z, 0xffa040, 2.2, 1.2);
    },
    /* 滿月潮汐‧月神降臨(大招):一輪滿月升起,潮水往外推三圈,銀色月刃在敵人之間彈跳 */
    acMoonTide(G) {
      planet('pMoon', G.p.x, 4.2, G.p.z, { size: 2.6, life: 2.2, move: (k, s) => s.position.set(G.p.x, 3.6 + k * 0.8, G.p.z) });
      constellation(G.p.x - 1.8, G.p.z, 'cancer', { size: 1.8, life: 1.3, color: WATER });
      constellation(G.p.x + 1.8, G.p.z, 'taurus', { size: 1.8, life: 1.3, color: EARTH });
      sky(G.p.x, G.p.z, 12, { life: 1.8, alpha: 0.45, open: 0.5 });
      waterWave(G, 12, 'cancer', true);
      V.aura({ life: 1.4, every: 0.06, fn: () => {
        const e = G.enemies[Math.floor(Math.random() * G.enemies.length)];
        if (e) V.burst(e.x, 1, e.z, { n: 4, cell: 'moon', color: 0xffffff, color1: SILVER, speed: 2.5, size: 0.5, life: 0.5, spin: 8 });
      } });
      V.light(G.p.x, G.p.z, 0xc8d0ff, 2, 1.2);
    }
  });

  /* ═════════ 招牌(v2.9.7):每個星座、每顆行星各有自己的衝擊 ═════════
     以前十二星座只分四種(火海、水波、風、石地),同一象長得一樣;
     現在每個星座有自己的形狀:羊角、獅鬃、火箭、蟹殼、毒針、雙魚、
     分身、秤盤、水瓶、踏地、晶田、石角。 */
  const K = ArcVfxSig, TAU = Math.PI * 2;
  const chip = (e, o) => {
    V.emit({ x: e.x, y: 0.8, z: e.z, cell: 'glow', color: o.color, size: 1, size1: 1.6, life: 0.15, alpha: 0.7 });
    const cell = o.cell || 'twinkle';
    V.burst(e.x, 0.8, e.z, { n: o.n || 6, cell, stretch: cell === 'spark', color: 0xffffff, color1: o.color, speed: o.speed || 5, up: o.up == null ? 0.8 : o.up,
      size: o.size || 0.4, size1: 0.05, life: o.life || 0.4, drag: 3, grav: o.grav == null ? -6 : o.grav, spin: o.spin || 0, rot: 0 });
    if (o.kind) V.debris(e.x, 0.7, e.z, { kind: o.kind, n: 2, color: o.kc || o.color, speed: 3.5, up: 4, size: 0.15, life: 0.7 });
  };
  const hitOf = (color, cell, o) => (e) => chip(e, Object.assign({ color, cell }, o || {}));
  const jet = (x, z, h, color) => V.wall(x, z, { r0: 0.2, r1: 0.4, h, color: color || FIRE, hot: 0xffe0a0, life: 0.4, rise: 0.08, twist: 2, scroll: 4, op: 0.55, hShrink: true });
  const fireZone2 = { circle: false, init: (z) => V.mark(z.x, z.z, { map: 'scorch', r: z.r, color: 0x1a0804, alpha: 0.5, normal: true, life: z.life, grow: 0.3 }) };
  const firePuff = (x, z) => { jet(x, z, 1.4); V.burst(x, 0.2, z, { n: 3, cell: 'twinkle', color: 0xffffff, color1: FIRE, speed: 1.5, up: 2, size: 0.3, life: 0.5 }); };
  const tide = (x, z, r, col, o) => {
    o = o || {};
    V.wall(x, z, { r0: 0.6, r1: r, h: o.h || 1.4, top: 0.5, color: col, hot: 0xe8f6ff, life: o.life || 0.6, op: 0.45, scroll: -3, pow: 2 });
    V.nova(x, 0.4, z, { r: r * 0.9, color: col, hot: 0xffffff, life: 0.4, op: 0.35, flatY: true });
    V.burst(x, 0.3, z, { n: V.N(18), cell: 'drop', color: 0xe8f6ff, color1: col, speed: r * 1.4, up: 2.5, size: 0.4, life: 0.6, grav: -12, rot: 0 });
  };
  const windRing = (x, z, r, col, o) => {
    o = o || {};
    V.wall(x, z, { r0: 0.5, r1: r, h: o.h || 1.2, color: col, hot: 0xffffff, life: 0.45, twist: 4, spin: 9, op: o.op || 0.4 });
    V.burst(x, 0.6, z, { n: V.N(12), cell: Math.random() < 0.5 ? 'wisp' : 'leaf', color: 0xffffff, color1: col, speed: r * 2, up: 1, size: 0.45, life: 0.45, spin: 8, drag: 2 });
  };
  const rockStomp = (x, z, k) => {
    V.solid({ kind: 'slab', mode: 'grow', x, y: 0, z, ang: Math.random() * TAU, color: 0x9a8460, h: 0.7 * k, w: 0.9, t: 0.3, hold: 0.5, sink: 0.3 });
    V.debris(x, 0.3, z, { n: 4, color: 0x8a7458, speed: 3, up: 4, size: 0.16 });
    V.mark(x, z, { map: 'cracks', r: 0.9 * k, color: 0x2a1c0c, alpha: 0.55, normal: true, life: 1.6 });
  };
  const signConst = (sign, col) => constellation(V.G.p.x, V.G.p.z, sign, { follow: true, size: 1.8, life: 0.9, color: col });

  Object.assign(K, {
    /* ─── 火象 ─── */
    aries: {
      zone: fireZone2, puff: firePuff,
      shock: (x, z, r) => {
        const p = V.G.p, a = Math.atan2(x - p.x, z - p.z);
        /* 兩支彎彎的火焰羊角從主角往前撞出去 */
        for (const s of [-1, 1]) V.slashBase({ x: p.x, z: p.z, ang: a + s * 0.35, r: Math.hypot(x - p.x, z - p.z) + r * 0.6, wide: 0.5, color: FIRE });
        V.nova(x, 0.6, z, { r: r * 1.2, color: FIRE, hot: 0xfff0b0, life: 0.35, op: 0.5 });
        V.debris(x, 0.4, z, { n: 6, color: 0x5a3a2a, speed: 5, up: 4, size: 0.16 });
        V.burst(x, 0.5, z, { n: V.N(16), cell: 'flame', rot: 0, color: 0xffe0a0, color1: FIRE, speed: 6, up: 2, size: 0.7, size1: 0.1, life: 0.45, drag: 2 });
        V.kick(0.25); V.hitstop(0.06, 0.85);
      },
      hit: hitOf(FIRE, 'flame', { grav: 2, up: 2 })
    },
    leo: {
      zone: { circle: false, init: (z) => {
        V.wall(z.x, z.z, { r0: 0.4, r1: z.r * 1.1, h: 1.6, color: 0xffa040, hot: 0xfff0b0, life: 0.55, rise: 0.1, twist: 1.5, scroll: 5, op: 0.55, pow: 2 });
        V.rays(z.x, 1.2, z.z, { color: 0xffc060, size: 4, life: 0.5, op: 0.2, spin: 1 });
        fireZone2.init(z);
      } },
      puff: firePuff, hit: hitOf(0xffa040, 'flame', { grav: 2, up: 2 })
    },
    sagittarius: {
      orb: { color: FIRE, hot: 0xfff0b0, halo: 1, core: 0.35, ribbon: { w: 0.4, color: 0xff5020 } },
      zone: fireZone2, puff: firePuff,
      hit: (e) => { chip(e, { color: FIRE, cell: 'spark', n: 7, speed: 7 }); jet(e.x, e.z, 1.6); V.hitstop(0.03, 0.8); }
    },
    /* ─── 水象 ─── */
    cancer: {
      shock: (x, z, r) => {
        tide(x, z, r, WATER);
        V.later(0.1, () => V.wall(V.G.p.x, V.G.p.z, { r0: 1.1, r1: 1.3, h: 1.6, top: 0.6, color: 0x6ab8ff, hot: 0xe8f6ff, life: 1.1, op: 0.4, follow: true, fin: 0.2, scroll: 1 }));
      },
      hit: hitOf(WATER, 'drop', { n: 4 })
    },
    scorpio: {
      shock: (x, z) => {
        const G = V.G;
        /* 毒針從頭上的天蠍座彎下來,一根一根刺進被選中的怪 */
        G.enemies.filter(e => e._sting === G.time).forEach((e, i) => V.later(i * 0.08, () => {
          V.beam(x, 3, z, e.x, 0.9, e.z, { w: 0.18, color: 0xb070ff, hot: 0xf0d8ff, life: 0.3, grow: 0.06, scroll: 12, op: 0.7 });
          V.burst(e.x, 0.9, e.z, { n: 8, cell: 'bubble', color: 0xf0d8ff, color1: 0x9050d0, speed: 2.5, up: 2, size: 0.35, life: 0.7, grav: 1 });
          V.mark(e.x, e.z, { map: 'swirl', r: 0.7, color: 0x2a1040, alpha: 0.5, normal: true, life: 1.4 });
          V.hitstop(0.03, 0.8);
        }));
      },
      hit: hitOf(0x9050d0, 'bubble', { n: 4, speed: 2, grav: 1 })
    },
    pisces: {
      shock: (x, z, r) => {
        V.nova(x, 0.4, z, { r: r * 0.8, color: WATER, hot: 0xe0fff4, life: 0.45, op: 0.3, flatY: true });
        V.mark(x, z, { map: 'swirl', r: 2, color: 0x0a3050, alpha: 0.4, normal: true, life: 1.2, spin: 3 });
        V.burst(x, 0.3, z, { n: V.N(10), cell: 'heart', color: 0xe0fff0, color1: 0x5ae0a0, speed: 0.8, up: 2.5, size: 0.3, life: 1, grav: 1.5, rot: 0 });
      },
      hit: hitOf(WATER, 'drop', { n: 4 })
    },
    /* ─── 風象 ─── */
    gemini: {
      puff: (x, z) => {
        windRing(x, z, 1.5, AIR);
        V.G.decoys.slice(-1).forEach(d => { V.wall(d.x, d.z, { r0: 0.5, r1: 0.7, h: 2, color: CYAN, hot: 0xffffff, life: 0.6, rise: 0.1, op: 0.5, scroll: 4 }); V.beam(x, 1, z, d.x, 1, d.z, { w: 0.15, color: CYAN, hot: 0xffffff, life: 0.3, op: 0.6 }); });
      }
    },
    libra: {
      puff: (x, z) => {
        windRing(x, z, 1.4, AIR, { op: 0.3 });
        V.mark(x, z, { map: 'hexgrid', r: 1.4, color: 0xffe8a0, alpha: 0.5, life: 1, grow: 0.2, track: () => V.G.p });
        for (const s of [-1, 1]) V.emit({ x: x + s * 0.9, y: 1.6, z, cell: 'ring', color: 0xffffff, color1: 0xffe08a, size: 0.9, size1: 0.5, life: 0.8, vy: s * 0.6 });
      }
    },
    aquarius: {
      puff: (x, z) => V.burst(x, 1.8, z, { n: V.N(14), cell: 'drop', color: 0xe8f6ff, color1: WATER, speed: 3, up: 3, size: 0.35, life: 0.7, grav: -12, rot: 0 }),
      shock: (x, z, r) => { windRing(x, z, r, AIR); tide(x, z, r, 0x80d8ff, { h: 0.8 }); V.hitstop(0.04, 0.85); },
      hit: hitOf(AIR, 'wisp')
    },
    /* ─── 土象 ─── */
    taurus: {
      zone: { circle: false, init: (z) => { V.mark(z.x, z.z, { map: 'cracks', r: z.r, color: 0x2a1c0c, alpha: 0.55, normal: true, life: z.life }); rockStomp(z.x, z.z, 1.6); V.kick(0.3); V.hitstop(0.05); } },
      spike: (x, z) => rockStomp(x, z, 1),
      hit: hitOf(EARTH, 'spark', { kind: 'rock', kc: 0x8a7458 })
    },
    virgo: {
      zone: { circle: false, init: (z) => V.mark(z.x, z.z, { map: 'hexgrid', r: z.r, color: 0xd8b060, alpha: 0.45, life: z.life, grow: 0.3 }) },
      spike: (x, z) => {
        V.solid({ kind: 'shard', mode: 'grow', x, y: 0, z, color: 0xffe090, h: 0.9, w: 0.3, hold: 0.6, sink: 0.3 });
        V.burst(x, 0.3, z, { n: 5, cell: 'leaf', color: 0xfff6c0, color1: 0xd8c060, speed: 1.5, up: 2.5, size: 0.35, life: 0.8, spin: 4 });
      },
      hit: hitOf(0xffe090, 'twinkle', { kind: 'shard', kc: 0xffe090 })
    },
    capricorn: {
      zone: { circle: false, init: (z) => V.mark(z.x, z.z, { map: 'cracks', r: z.r, color: 0x2a1c0c, alpha: 0.5, normal: true, life: z.life }) },
      spike: (x, z) => {
        const a = Math.random() * TAU;
        for (const s of [-1, 1]) V.solid({ kind: 'spire', mode: 'grow', x: x + Math.sin(a) * s * 0.25, y: 0, z: z + Math.cos(a) * s * 0.25, rx: s * 0.45, color: 0x8a7a5a, h: 1.2, w: 0.3, hold: 0.5, sink: 0.4 });
        V.debris(x, 0.3, z, { n: 3, color: 0x8a7458, speed: 2.5, up: 3, size: 0.14 });
      },
      hit: hitOf(EARTH, 'spark', { kind: 'rock', kc: 0x8a7458 })
    },

    /* ─── 行星 ─── */
    pSun: { orb: { color: 0xffb040, hot: 0xfff6d0, halo: 1.6, core: 0.6 }, hit: hitOf(0xffb040, 'flame', { grav: 2, up: 2 }) },
    pMoon: { zap: (x1, y1, z1, x2, y2, z2) => {
      V.zapBase(x1, 1.2, z1, x2, 0.9, z2, SILVER, { w: 0.22, branches: 0 });
      V.emit({ x: x2, y: 1.1, z: z2, cell: 'moon', color: 0xffffff, color1: SILVER, size: 1.1, size1: 0.4, life: 0.35, spin: 10 });
    }, hit: hitOf(SILVER, 'moon', { n: 3, spin: 8 }) },
    pMercury: { shock: (x, z, r) => {
      V.nova(x, 0.6, z, { r: r * 1.1, color: CYAN, hot: 0xffffff, life: 0.35, op: 0.45 });
      V.spires(x, z, { n: 6, r: r * 0.6, ring: true, kind: 'shard', color: 0xd8f4ff, h: 0.9, w: 0.25, lean: 0.5, hold: 0.5, dust: false });
      V.mark(x, z, { map: 'frost', r: r, color: 0x5aa8e0, alpha: 0.5, normal: true, life: 1.6 });
    }, hit: hitOf(CYAN, 'snow', { kind: 'shard', kc: 0xd8f4ff }) },
    pVenus: { orb: { color: 0xff9ac8, hot: 0xffffff, halo: 0.9, core: 0.3, ribbon: { w: 0.35 } }, hit: hitOf(0xff9ac8, 'heart', { n: 5, grav: 1 }) },
    pMars: { orb: { color: 0xff6040, hot: 0xfff0d0, halo: 0.7, core: 0.25 }, hit: (e) => { chip(e, { color: 0xff6040, cell: 'spark', n: 5, speed: 6 }); jet(e.x, e.z, 0.9, 0xff6040); } },
    pJupiter: {},
    pSaturn: { hit: (e) => { chip(e, { color: 0xd8c090, cell: 'spark', n: 6, speed: 6, kind: 'rock', kc: 0x8a7458 }); V.kick(0.08); } },
    pUranus: { zone: { circle: false } },
    pNeptune: { orb: { color: WATER, hot: 0xe8f6ff, halo: 2.2, core: 0.7, ribbon: { w: 2, color: 0x2a5ad0 } }, hit: (e) => { chip(e, { color: WATER, cell: 'drop', n: 7 }); V.hitstop(0.03, 0.8); } },
    pPluto: { orb: { color: 0x9050d0, hot: 0xe8d0ff, halo: 0.8, core: 0.25, ribbon: { w: 0.3, color: 0x3a1060 } }, hit: hitOf(0x9050d0, 'spark', { speed: 7 }) },

    /* ─── 星象共鳴:同一象的星座疊在一起,比單張大一號 ─── */
    aResFire: { zone: { circle: false, init: (z) => { fireZone2.init(z); V.wall(z.x, z.z, { r0: 0.4, r1: z.r, h: 2, color: 0xffa040, hot: 0xfff0b0, life: 0.6, rise: 0.12, twist: 2, scroll: 5, op: 0.5, pow: 2 }); } }, puff: (x, z) => { firePuff(x, z); if (Math.random() < 0.3) V.meteor(x, z, 0.3, { color: FIRE, size: 0.5 }); }, hit: hitOf(FIRE, 'flame', { grav: 2, up: 2 }), ultLight: 0xffb080 },
    aResWater: { shock: (x, z, r) => { tide(x, z, Math.min(r, 9), WATER, { h: 2, life: 0.9 }); V.later(0.25, () => tide(x, z, 6, 0x3a80d0, { h: 1 })); V.kick(0.2); }, hit: hitOf(WATER, 'drop', { n: 4 }) },
    aResAir: { puff: (x, z) => windRing(x, z, 2, AIR), shock: (x, z, r) => windRing(x, z, r, AIR, { h: 1.6, op: 0.35 }), hit: hitOf(AIR, 'wisp') },
    aResEarth: { zone: { circle: false, init: (z) => { V.mark(z.x, z.z, { map: 'cracks', r: z.r, color: 0x2a1c0c, alpha: 0.55, normal: true, life: z.life }); V.spires(z.x, z.z, { n: 8, r: z.r * 0.85, ring: true, kind: 'spire', color: 0x8a7a5a, h: 1.3, w: 0.4, lean: 0.4, hold: 1, dustColor: 0x8a7458 }); V.kick(0.3); } },
      spike: (x, z) => rockStomp(x, z, 1.2), hit: hitOf(EARTH, 'spark', { kind: 'rock', kc: 0x8a7458 }) },

    /* ─── 星河結界:各自降下不同的天災 ─── */
    aRealmFire: { zone: { circle: false }, puff: (x, z) => V.meteor(x, z, 0.4, { color: FIRE, size: 0.8, land: () => { V.mark(x, z, { map: 'scorch', r: 1.2, color: 0x1a0804, alpha: 0.6, normal: true, life: 2.5 }); jet(x, z, 2.4); } }), hit: hitOf(FIRE, 'flame', { grav: 2 }), ultLight: 0xff9060 },
    aRealmWater: { zone: { circle: false }, puff: (x, z) => {
      V.mark(x, z, { map: 'swirl', r: 1.6, color: 0x0a2a50, alpha: 0.5, normal: true, life: 1.5, spin: 4 });
      V.wall(x, z, { r0: 1.4, r1: 0.3, h: 0.6, color: WATER, hot: 0xe8f6ff, life: 0.8, twist: 4, spin: 8, op: 0.45 });
    }, hit: hitOf(WATER, 'drop', { n: 4 }), ultLight: 0x80b8ff },
    aRealmAir: { zone: { circle: false }, zap: (x1, y1, z1, x2, y2, z2) => {
      V.zapBase(x2 + (Math.random() - 0.5), 7, z2 + (Math.random() - 0.5), x2, 0.2, z2, 0xc0d8ff, { w: 0.25, branches: 2 });
      V.mark(x2, z2, { map: 'cracks', r: 0.8, color: 0x101018, alpha: 0.5, normal: true, life: 1.2 });
    }, hit: hitOf(0xc0d8ff, 'spark', { speed: 7 }), ultLight: 0xc0e0ff },
    aRealmEarth: { zone: { circle: false }, spike: (x, z) => {
      V.spires(x, z, { n: 3, r: 0.5, kind: 'spire', color: 0x8a7a5a, h: 1.6, w: 0.45, lean: 0.3, hold: 0.8, dustColor: 0x8a7458 });
      V.mark(x, z, { map: 'cracks', r: 1, color: 0x2a1c0c, alpha: 0.5, normal: true, life: 1.6 });
    }, hit: hitOf(EARTH, 'spark', { kind: 'rock', kc: 0x8a7458 }), ultLight: 0xffd8a0 },

    /* ─── 組合 ─── */
    acSunMoon: { orb: { color: 0xfff0c0, hot: 0xffffff, halo: 1.6, core: 0.5, ribbon: { w: 1, color: 0xffc040 } }, hit: (e) => chip(e, Math.random() < 0.5 ? { color: 0xffc040, cell: 'flame', grav: 2 } : { color: SILVER, cell: 'moon' }) },
    acNova: {
      zone: { circle: false },
      shock: (x, z, r) => {
        V.nova(x, 1, z, { r: r * 1.3, color: 0xff8040, hot: 0xfff0d0, life: 0.5, op: 0.55 });
        V.wall(x, z, { r0: 0.5, r1: r * 1.4, h: 1.2, color: 0xff9040, hot: 0xffffff, life: 0.5, op: 0.45 });
        V.rays(x, 1.2, z, { color: 0xffd0a0, size: 6, life: 0.45, op: 0.35 });
        V.mark(x, z, { map: 'scorch', r: r * 1.2, color: 0x1a0804, alpha: 0.6, normal: true, life: 2.5 });
        V.kick(0.35); V.hitstop(0.08);
      },
      puff: () => {}, orb: { color: 0xff6040, hot: 0xfff0d0, halo: 0.7, core: 0.25 },
      hit: hitOf(0xff8040, 'spark', { speed: 7 })
    },
    acTide: {
      orb: { color: WATER, hot: 0xe8f6ff, halo: 2.4, core: 0.8, ribbon: { w: 2.4, color: 0x2a5ad0 } },
      zap: (x1, y1, z1, x2, y2, z2) => V.zapBase(x1, 0.9, z1, x2, 0.9, z2, 0x9050d0, { w: 0.24, branches: 1 }),
      shock: (x, z, r) => { V.nova(x, 0.8, z, { r: r * 1.2, color: 0x9050d0, hot: 0xe8d0ff, life: 0.35, op: 0.5 }); V.mark(x, z, { map: 'swirl', r, color: 0x2a1040, alpha: 0.5, normal: true, life: 1.2 }); },
      hit: hitOf(WATER, 'drop', { n: 5 })
    },
    acNine: { hit: hitOf(0xffe08a, 'twinkle', { n: 5 }), ultLight: 0xffe8a0 },
    acVenusMars: { orb: { color: 0xff7aa0, hot: 0xffffff, halo: 0.7, core: 0.25 }, hit: (e) => chip(e, { color: 0xff7aa0, cell: Math.random() < 0.5 ? 'heart' : 'flame', grav: 1 }) },
    acGreatConj: {
      shock: (x, z, r) => { V.nova(x, 0.8, z, { r: r * 1.1, color: 0xffc080, hot: 0xfff6e0, life: 0.4, op: 0.4 }); V.spires(x, z, { n: 6, r: r * 0.8, ring: true, kind: 'rock', color: 0xc0a060, h: 0.6, w: 0.45, hold: 0.4, dust: false }); V.kick(0.2); },
      hit: (e) => { chip(e, { color: 0xd8c090, cell: 'spark', n: 6, speed: 6, kind: 'rock', kc: 0x8a7458 }); V.kick(0.08); }
    },
    acMercGemini: { shock: (...a) => K.pMercury.shock(...a), hit: hitOf(CYAN, 'snow', { kind: 'shard', kc: 0xd8f4ff }) },
    acPlutoScorp: { orb: { color: 0x9050d0, hot: 0xe8d0ff, halo: 0.8, core: 0.25, ribbon: { w: 0.4, color: 0x3a1060 } }, hit: (e) => { chip(e, { color: 0x9050d0, cell: 'bubble', n: 6, speed: 3, grav: 1 }); V.hitstop(0.03, 0.8); } },
    acSunThrone: {
      shock: (x, z, r) => { V.nova(x, 1, z, { r: Math.min(r, 8), color: 0xffb040, hot: 0xfff6d0, life: 0.6, op: 0.45 }); V.wall(x, z, { r0: 1, r1: Math.min(r, 8), h: 1.6, color: FIRE, hot: 0xffe0a0, life: 0.6, op: 0.4, scroll: 4 }); V.kick(0.4); V.hitstop(0.08); },
      zone: { circle: false, init: (z) => V.wall(z.x, z.z, { r0: z.r * 0.9, r1: z.r, h: 0.9, color: FIRE, hot: 0xffe0a0, life: z.life, twist: 2, spin: 2, scroll: 3, op: 0.4, follow: true, fin: 0.3, fade: 0.2 }) },
      puff: firePuff, hit: hitOf(0xffb040, 'flame', { grav: 2, up: 2 }), ultLight: 0xffc080
    },
    acMoonTide: {
      shock: (x, z, r) => { tide(x, z, Math.min(r, 9), WATER, { h: 1.8, life: 0.9 }); V.later(0.3, () => tide(x, z, 6, SILVER, { h: 0.8 })); V.kick(0.3); },
      zap: (...a) => K.pMoon.zap(...a), hit: hitOf(SILVER, 'moon', { n: 3, spin: 8 }), ultLight: 0xc8d0ff
    }
  });
  /* 給 04m(新出手方式)借用的星空小工具 */
  V.astro = { sky, constellation, planet, meteor, blackHole, orbitLine, rockStomp, earthZone, SIGNS };
})();
