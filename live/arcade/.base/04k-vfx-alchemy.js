/* ============================================
   秘儀地城 · 煉金術的特效
   ────────────────────────────────────────────
   調性:實驗室 —— 翡翠綠、琥珀、紅銅。出手時頭上一個燒瓶冒泡、
   腳下齒輪在轉;打中時濺出藥水與泡泡;招式是丟出去碎掉的燒瓶、
   冒泡的池子、蒸氣、齒輪陣、金屬的火花,大成時是渡鴉、白鴿、
   黃金日輪與不死鳥。
============================================ */

(() => {
  const V = ArcVfx;
  const rand = (a, b) => a + Math.random() * (b - a);
  const EMERALD = 0x3ad89a, AMBER = 0xffb040, COPPER = 0xd8804a, GOLD = 0xffd860, SILVER = 0xd8e0f0;
  const ST = { prima: GOLD, metal: 0xb8c4d8, nigredo: 0x9a7ad8, albedo: 0xe8f4ff, citrin: 0xf0c040, rubedo: 0xff6060 };

  /* ─── 畫出來的圖 ─── */
  /* 燒瓶:玻璃(淡青描邊、反光)+ 裡面的藥水(白色,用 Sprite 的顏色染) */
  const flaskTex = () => V.paint('alflask', 128, 160, (g, w, h) => {
    const cx = w / 2, cy = h * 0.64, R = 44;
    /* 藥水 */
    g.save();
    g.beginPath(); g.arc(cx, cy, R - 4, 0, 6.283); g.clip();
    const lq = g.createLinearGradient(0, cy - 10, 0, cy + R);
    lq.addColorStop(0, 'rgba(255,255,255,.95)'); lq.addColorStop(1, 'rgba(200,200,200,.95)');
    g.fillStyle = lq; g.fillRect(cx - R, cy - 8, R * 2, R * 2);
    g.fillStyle = 'rgba(255,255,255,.7)';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(cx - 20 + i * 8, cy + 6 + (i % 3) * 8, 3 + (i % 2) * 2, 0, 6.283); g.fill(); }
    g.restore();
    /* 玻璃 */
    g.strokeStyle = 'rgba(220,250,255,.95)'; g.lineWidth = 5;
    g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2 + 0.38, Math.PI * 1.5 - 0.38); g.stroke();
    g.beginPath(); g.moveTo(cx - 16, cy - R + 6); g.lineTo(cx - 14, 22); g.moveTo(cx + 16, cy - R + 6); g.lineTo(cx + 14, 22); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 20, 20); g.lineTo(cx + 20, 20); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 4;
    g.beginPath(); g.arc(cx, cy, R - 12, Math.PI * 1.05, Math.PI * 1.35); g.stroke();
  });
  const flaskGlass = () => V.paint('alflaskglass', 128, 160, (g, w, h) => {
    const cx = w / 2, cy = h * 0.64, R = 44;
    g.strokeStyle = 'rgba(220,250,255,.95)'; g.lineWidth = 5;
    g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2 + 0.38, Math.PI * 1.5 - 0.38); g.stroke();
    g.beginPath(); g.moveTo(cx - 16, cy - R + 6); g.lineTo(cx - 14, 22); g.moveTo(cx + 16, cy - R + 6); g.lineTo(cx + 14, 22); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(cx - 20, 20); g.lineTo(cx + 20, 20); g.stroke();
  });

  /* 鳥(渡鴉、白鴿、不死鳥):展翅的剪影,白色拿來染 */
  const birdTex = () => V.paint('albird', 256, 160, (g, w, h) => {
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(w / 2, h * 0.55);
    g.bezierCurveTo(w * 0.38, h * 0.3, w * 0.2, h * 0.2, 0, h * 0.28);
    g.bezierCurveTo(w * 0.18, h * 0.38, w * 0.26, h * 0.5, w * 0.3, h * 0.62);
    g.bezierCurveTo(w * 0.38, h * 0.62, w * 0.44, h * 0.68, w * 0.47, h * 0.9);
    g.lineTo(w / 2, h * 0.78); g.lineTo(w * 0.53, h * 0.9);
    g.bezierCurveTo(w * 0.56, h * 0.68, w * 0.62, h * 0.62, w * 0.7, h * 0.62);
    g.bezierCurveTo(w * 0.74, h * 0.5, w * 0.82, h * 0.38, w, h * 0.28);
    g.bezierCurveTo(w * 0.8, h * 0.2, w * 0.62, h * 0.3, w / 2, h * 0.55);
    g.fill();
    g.beginPath(); g.arc(w / 2, h * 0.5, 10, 0, 6.283); g.fill();
  });

  /* ─── 小工具 ─── */
  /* 地上一個會轉的齒輪(o: r life spin color follow alpha) */
  const gear = (x, z, o) => {
    const mat = V.basic(V.tex('gear'), o.color == null ? COPPER : o.color);
    const m = new THREE.Mesh(V.plane(), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.07, z);
    m.renderOrder = 6;
    const r = o.r || 1, a0 = o.alpha == null ? 0.8 : o.alpha, G = V.G, ox = o.ox || 0, oz = o.oz || 0;
    return V.add(m, o.life || 1, (k, dt) => {
      m.scale.setScalar(r * 2 * (0.6 + 0.4 * Math.min(1, k / 0.15)));
      m.rotation.z += (o.spin == null ? 2 : o.spin) * dt;
      mat.opacity = a0 * Math.min(1, k / 0.1) * Math.min(1, (1 - k) / 0.25);
      if (o.follow && G) m.position.set(G.p.x + ox, 0.07, G.p.z + oz);
      if (o.track) { const p = o.track(); if (p) m.position.set(p.x, 0.07, p.z); }
    }, { mat });
  };

  /* 燒瓶在頭上冒泡,最後「啵」一聲碎掉 */
  const flask = (x, z, color, o) => {
    o = o || {};
    const size = o.size || 1, life = o.life || 0.8, y = o.y == null ? 2.4 : o.y, G = V.G;
    const glass = V.sprite(flaskGlass(), x, y, z, { add: true, color: 0xdffaff, w: 0.8 * size, h: 1 * size, life, update: (k, dt, s) => {
      if (o.follow && G) s.position.set(G.p.x + (o.dx || 0), y + 0.2 * k, G.p.z);
      s.material.rotation = Math.sin(k * 20) * 0.1;
      s.material.opacity = k > 0.8 ? 0 : 1;
    } });
    V.sprite(flaskTex(), x, y, z, { color, w: 0.8 * size, h: 1 * size, life, update: (k, dt, s, it) => {
      if (o.follow && G) s.position.set(G.p.x + (o.dx || 0), y + 0.2 * k, G.p.z);
      s.material.rotation = Math.sin(k * 20) * 0.1;
      it.mat.opacity = k > 0.8 ? 0 : 1;
      if (Math.random() < 0.5) V.emit({ x: s.position.x + rand(-0.1, 0.1), y: s.position.y + 0.4 * size, z: s.position.z, vy: rand(0.6, 1.2), cell: 'bubble', color: 0xffffff, color1: color, size: 0.22 * size, size1: 0.35 * size, life: 0.5 });
      if (!it._b && k > 0.8) {
        it._b = true;
        const p = s.position;
        V.burst(p.x, p.y, p.z, { n: 8 * size, cell: 'shard', color: 0xffffff, color1: 0xbff4ff, speed: 3.5, up: 1, size: 0.3, life: 0.5, grav: -10, spin: 10, blend: 1 });
        V.burst(p.x, p.y, p.z, { n: 8 * size, cell: 'drop', color: 0xffffff, color1: color, speed: 2.5, up: 1, size: 0.3, life: 0.5, grav: -10, rot: 0 });
        V.emit({ x: p.x, y: p.y, z: p.z, cell: 'smoke', color, size: 0.8 * size, size1: 1.6 * size, life: 0.6, alpha: 0.5 });
      }
    } });
    return glass;
  };

  /* 丟一個燒瓶到 (x1,z1):轉著飛過去、碎掉、濺出藥水。t 秒後到 */
  const throwFlask = (x0, z0, x1, z1, color, t, onHit) => {
    V.sprite(flaskTex(), x0, 1, z0, { color, w: 0.6, h: 0.75, life: t, update: (k, dt, s) => {
      s.position.set(x0 + (x1 - x0) * k, 1 + Math.sin(k * Math.PI) * 2, z0 + (z1 - z0) * k);
      s.material.rotation = k * 12;
      if (Math.random() < 0.6) V.emit({ x: s.position.x, y: s.position.y, z: s.position.z, cell: 'bubble', color: 0xffffff, color1: color, size: 0.2, life: 0.4 });
    } });
    V.later(t, () => {
      V.burst(x1, 0.6, z1, { n: 12, cell: 'shard', color: 0xffffff, color1: 0xbff4ff, speed: 5, up: 1.5, size: 0.35, life: 0.6, grav: -12, spin: 12, blend: 1 });
      V.burst(x1, 0.5, z1, { n: 16, cell: 'drop', color: 0xffffff, color1: color, speed: 4, up: 2, size: 0.4, life: 0.6, grav: -12, rot: 0 });
      V.decal(x1, z1, { tex: 'disc', r: 1.6, r0: 0.4, color, life: 1, alpha: 0.6 });
      if (onHit) onHit();
    });
  };

  /* 池子在冒泡(地形用):o: color rate vapor */
  const bubbling = (z, color, o) => {
    o = o || {};
    z.vfxTick = (z, dt) => {
      if (Math.random() < dt * (o.rate || 12)) {
        const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * z.r;
        V.emit({ x: z.x + Math.sin(a) * d, y: 0.1, z: z.z + Math.cos(a) * d, vy: rand(0.4, 1.2), cell: 'bubble', color: 0xffffff, color1: color, size: 0.25, size1: o.big || 0.6, life: rand(0.5, 1) });
      }
      if (o.vapor && Math.random() < dt * 4) {
        const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * z.r;
        V.emit({ x: z.x + Math.sin(a) * d, y: 0.3, z: z.z + Math.cos(a) * d, vy: 0.8, cell: 'smoke', color: o.vapor, size: 0.8, size1: 1.8, life: 1.2, alpha: 0.35, fadeIn: 0.2 });
      }
    };
  };

  /* 鳥(Sprite)飛過:從 (x,z) 往 ang 方向飛 d 遠 */
  const bird = (x, z, ang, d, color, o) => {
    o = o || {};
    const life = o.life || 1, y = o.y || 2, size = o.size || 1.2, add = o.add !== false;
    V.sprite(birdTex(), x, y, z, { add, color, w: size, h: size * 0.62, life, update: (k, dt, s, it) => {
      s.position.set(x + Math.sin(ang) * d * k, y + Math.sin(k * Math.PI) * 0.6, z + Math.cos(ang) * d * k);
      s.scale.y = size * 0.62 * (0.5 + 0.5 * Math.abs(Math.sin(k * 20)));
      it.mat.opacity = Math.min(1, k / 0.1) * Math.min(1, (1 - k) / 0.25);
      if (o.trail) o.trail(s.position);
    } });
  };

  const stOf = ctx => {
    const def = ctx.def || {};
    if (def.st) return def.st;
    if (ctx.kind !== 'combo') return def.cat;
    const deck = arcDeck('alchemy');
    const first = (ctx.cards || [])[0];
    return (deck.cards.find(c => c.id === first) || {}).cat;
  };

  /* ═════════ 流派風格 ═════════ */
  V.THEMES.alchemy = {
    cast(G, ctx) {
      const def = ctx.def || {};
      const col = ST[stOf(ctx)] || EMERALD;
      if (ctx.kind === 'combo') {
        const n = Math.min(3, (ctx.cards || []).length || 2);
        for (let i = 0; i < n; i++) flask(G.p.x, G.p.z, col, { follow: true, dx: (i - (n - 1) / 2) * 0.95, size: 1.15, life: def.ult ? 1.1 : 0.85 });
        gear(G.p.x, G.p.z, { r: def.ult ? 2.6 : 1.8, life: def.ult ? 1.4 : 1, spin: 2, color: COPPER, follow: true });
        gear(G.p.x, G.p.z, { r: def.ult ? 1.4 : 0.9, life: def.ult ? 1.4 : 1, spin: -4, color: AMBER, follow: true, alpha: 0.7 });
      } else {
        flask(G.p.x, G.p.z, col, { follow: true, size: 1.35 });
        gear(G.p.x, G.p.z, { r: 1.2, life: 0.8, spin: 3, color: COPPER, follow: true, alpha: 0.6 });
      }
    },
    hit(x, y, z, info) {
      V.burst(x, y, z, { n: 3, cell: 'drop', color: 0xffffff, color1: EMERALD, speed: 2.5, up: 1.5, size: 0.25, life: 0.4, grav: -10, rot: 0 });
      if (Math.random() < 0.3) V.emit({ x, y, z, vx: rand(-2, 2), vy: 2.5, vz: rand(-2, 2), cell: 'gear', color: 0xffe0c0, color1: COPPER, size: 0.35, life: 0.6, spin: 8, grav: -8, blend: 1 });
    },
    trail(b) {
      V.emit({ x: b.x + rand(-0.15, 0.15), y: 0.8, z: b.z + rand(-0.15, 0.15), vy: rand(0.2, 0.8), cell: 'bubble', color: 0xffffff, color1: b.color || EMERALD, size: 0.22, size1: 0.35, life: 0.5 });
    },
    zone(z) {
      const a = rand(0, 6.28), d = Math.sqrt(Math.random()) * z.r;
      V.emit({ x: z.x + Math.sin(a) * d, y: 0.1, z: z.z + Math.cos(a) * d, vy: rand(0.3, 0.9), cell: 'bubble', color: 0xffffff, color1: z.color || EMERALD, size: 0.2, size1: 0.45, life: 0.8 });
    }
  };

  /* ═════════ 每一招 ═════════ */
  Object.assign(ArcVfxSkill, {
    /* ═══ 三原質 ═══ */
    /* 硫:丟出一瓶黃色的硫,碎掉時起火,地上冒黃煙 */
    alSulfur(G, c, m) {
      m.zones.forEach(z => {
        throwFlask(G.p.x, G.p.z, z.x, z.z, 0xffd040, 0.2);
        bubbling(z, 0xffc030, { vapor: 0xd8c040, rate: 8 });
      });
    },
    /* 汞:三道銀色的水銀,一路滴下會滾動的銀珠 */
    alAzoth(G, c) {
      V.aura({ life: 0.4, every: 0.05, fn: () => G.bullets.forEach(b => {
        if (b.card !== 'azoth' || b.vfxTrail) return;
        b.vfxTrail = b => V.emit({ x: b.x, y: 0.8, z: b.z, vx: rand(-1, 1), vy: rand(-1, 0.5), vz: rand(-1, 1), cell: 'drop', color: 0xffffff, color1: SILVER, size: 0.3, life: 0.5, grav: -8, rot: 0 });
      }) });
    },
    /* 鹽:身邊一圈白色鹽晶,護盾像結晶一樣亮 */
    alSalt(G, c, m) {
      V.dome(G.p.x, G.p.z, { r: 1.3, color: 0xf0f4ff, life: 1, op: 0.6, follow: true });
      m.zones.forEach(z => {
        z.vfxTick = (z, dt) => {
          if (Math.random() < dt * 10) {
            const a = rand(0, 6.28);
            V.emit({ x: z.x + Math.sin(a) * z.r, y: 0.1, z: z.z + Math.cos(a) * z.r, vy: 1, cell: 'hex', color: 0xffffff, color1: 0xd8e4ff, size: 0.4, size1: 0.1, life: 0.7, spin: 2 });
          }
        };
      });
    },

    /* ═══ 七金屬 ═══ */
    /* 鉛:一顆又重又慢的灰色鉛球,拖著黑煙,落地時砸出裂痕 */
    alLead(G, c, m) {
      m.bullets.forEach(b => {
        b.vfxTrail = b => V.emit({ x: b.x, y: 0.8, z: b.z, vy: 0.4, cell: 'smoke', color: 0x707888, color1: 0x2a2e38, size: 0.7, size1: 1.3, life: 0.6, alpha: 0.5, blend: 1 });
        b.vfxEnd = b => {
          V.mark(b.x, b.z, { map: 'cracks', r: 1.4, color: 0x101218, alpha: 0.6, normal: true, life: 2 });
          V.nova(b.x, 0.5, b.z, { r: 1.5, color: 0x8890a0, hot: 0xe8f0ff, life: 0.3, op: 0.35, flatY: true });
          V.debris(b.x, 0.5, b.z, { kind: 'rock', n: V.N(5), color: 0x6a7080, speed: 4, up: 4, size: 0.18 });
          V.kick(0.15);
        };
      });
    },
    /* 錫:身上一層錫色的護罩,腳下的齒輪轉六秒 */
    alTin(G) {
      V.dome(G.p.x, G.p.z, { r: 1.3, color: 0xc8d4e8, life: 1.2, op: 0.7, follow: true });
      gear(G.p.x, G.p.z, { r: 1.4, life: 6, spin: 1.2, color: 0xb8c4d8, follow: true, alpha: 0.45 });
    },
    /* 鐵:七片鐵屑噴出去,帶著鏽紅的火花 */
    alIron(G, c, m) {
      m.bullets.forEach(b => {
        b.vfxTrail = b => V.emit({ x: b.x, y: 0.8, z: b.z, cell: 'spark', stretch: true, vx: b.vx * 0.2, vz: b.vz * 0.2, color: 0xffd0a0, color1: 0xc05a30, size: 0.5, size1: 0.1, life: 0.2 });
      });
      V.burst(G.p.x + Math.sin(c.aim) * 0.8, 0.8, G.p.z + Math.cos(c.aim) * 0.8, { n: 12, cell: 'spark', stretch: true, color: 0xffe0a0, color1: 0xff7030, speed: 7, size: 0.4, life: 0.25, drag: 3 });
    },
    /* 銅:紅銅色的光把身體補回來,最近的敵人頭上冒出愛心 */
    alCopper(G) {
      V.emit({ x: G.p.x, y: 1, z: G.p.z, cell: 'glow', color: COPPER, size: 3, size1: 4, life: 0.6, alpha: 0.6 });
      V.burst(G.p.x, 0.5, G.p.z, { n: 10, cell: 'twinkle', color: 0xffffff, color1: COPPER, speed: 1.5, up: 3, size: 0.35, life: 0.8 });
      const t = G.nearest(G.p.x, G.p.z, 7);
      if (t) {
        V.zap(G.p.x, 1, G.p.z, t.x, 1, t.z, 0xff9a70, { life: 0.3, quiet: true });
        V.aura({ life: 2, every: 0.15, follow: false, x: 0, z: 0, fn: () => { if (t.hp > 0) V.emit({ x: t.x + rand(-0.3, 0.3), y: 1.4, z: t.z, vy: 1, cell: 'heart', color: 0xffd0c0, color1: 0xff7a90, size: 0.45, life: 0.7, rot: 0 }); } });
      }
    },
    /* 水銀:一滴銀色的水銀濺開,連鎖的銀光彈過去 */
    alQuick(G) {
      V.burst(G.p.x, 1, G.p.z, { n: 12, cell: 'drop', color: 0xffffff, color1: SILVER, speed: 3, up: 2, size: 0.35, life: 0.6, grav: -10, rot: 0 });
    },
    /* 銀:一彎月亮在敵人頭上亮起,下面結出一片冰 */
    alSilver(G, c) {
      const pt = arcTargetPoint(G, c.aim, 4);
      V.emit({ x: pt.x, y: 3, z: pt.z, cell: 'moon', color: 0xffffff, color1: SILVER, size: 1.6, life: 0.9, rot: -0.4 });
      V.decal(pt.x, pt.z, { tex: 'crack', r: 1.8, r0: 1.5, color: 0xbfe8ff, life: 1.5, hold: true });
    },
    /* 金:一道太陽金的光穿過去,路上撒金粉 */
    alGold(G, c, m) {
      m.bullets.forEach(b => {
        b.vfxTrail = b => {
          V.emit({ x: b.x, y: 0.8, z: b.z, vx: rand(-1, 1), vy: rand(0, 1.5), vz: rand(-1, 1), cell: 'twinkle', color: 0xffffff, color1: GOLD, size: 0.35, life: 0.5 });
          if (Math.random() < 0.3) V.emit({ x: b.x, y: 0.8, z: b.z, vy: 2, cell: 'coin', color: 0xffe080, size: 0.3, life: 0.6, grav: -12, spin: 10, blend: 1 });
        };
      });
    },

    /* ═══ 黑化 ═══ */
    /* 煅燒:腳下一圈燒起來的火,燒剩的灰往上飄 */
    alCalcine(G) {
      V.burst(G.p.x, 0.3, G.p.z, { n: 16, cell: 'dot', color: 0x3a3030, speed: 2, up: 3, size: 0.2, life: 1.2, grav: 0.5, blend: 1 });
    },
    /* 溶解:地上一灘綠色的酸,滋滋冒泡冒煙 */
    alDissolve(G, c, m) {
      m.zones.forEach(z => {
        throwFlask(G.p.x, G.p.z, z.x, z.z, 0xa0e060, 0.2);
        bubbling(z, 0xa0e060, { vapor: 0x80c040, rate: 16 });
      });
    },
    /* 腐化:一團紫黑色的腐氣追過去 */
    alPutrefy(G, c, m) {
      m.bullets.forEach(b => {
        b.vfxTrail = b => {
          V.emit({ x: b.x, y: 0.8, z: b.z, vx: rand(-0.4, 0.4), vy: 0.3, vz: rand(-0.4, 0.4), cell: 'smoke', color: 0x6a4a90, color1: 0x1a0c2a, size: 0.7, size1: 1.4, life: 0.6, alpha: 0.6 });
          if (Math.random() < 0.3) V.emit({ x: b.x + rand(-0.5, 0.5), y: 1, z: b.z + rand(-0.5, 0.5), vx: rand(-2, 2), vz: rand(-2, 2), cell: 'dot', color: 0x101010, size: 0.15, life: 0.4, blend: 1 });
        };
        b.vfxEnd = b => V.burst(b.x, 0.8, b.z, { n: 10, cell: 'bubble', color: 0xd8c0ff, color1: 0x6a4a90, speed: 2, up: 1.5, size: 0.35, life: 0.7 });
      });
    },

    /* ═══ 白化 ═══ */
    /* 分離:白光與黑煙從身上往兩邊分開炸出去 */
    alSeparate(G) {
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * Math.PI * 2, white = i % 2 === 0, sp = white ? 8 : 5;
        V.emit({ x: G.p.x, y: 0.8, z: G.p.z, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: white ? 1 : 0, cell: white ? 'wisp' : 'smoke', color: white ? 0xffffff : 0x404050, color1: white ? 0xe8f4ff : 0x101018, size: white ? 0.6 : 0.8, size1: 0.2, life: 0.45, drag: 2, alpha: white ? 1 : 0.5 });
      }
    },
    /* 蒸餾:水氣從地上升起,在頭上凝成水滴落下來 */
    alDistill(G) {
      V.aura({ life: 0.8, every: 0.02, fn: (x, z, dt, k) => {
        const a = rand(0, 6.28), d = rand(0.5, 2.5);
        if (k < 0.6) V.emit({ x: x + Math.sin(a) * d, y: 0.2, z: z + Math.cos(a) * d, vx: -Math.sin(a) * d, vz: -Math.cos(a) * d, vy: 3, cell: 'smoke', color: 0xe0f4ff, size: 0.5, size1: 0.9, life: 0.6, alpha: 0.4 });
        else V.emit({ x: x + rand(-0.6, 0.6), y: 2.8, z: z + rand(-0.6, 0.6), vy: -2, cell: 'drop', color: 0xffffff, color1: 0x9ad8ff, size: 0.35, life: 0.6, grav: -10, rot: 0 });
      } });
    },
    /* 昇華:原地化成一股白煙往上飄,在目的地結晶出現 */
    alSublime(G, c, m) {
      const f = m.from;
      V.burst(f.x, 0.5, f.z, { n: 10, cell: 'smoke', color: 0xe8f0ff, color1: 0xb8c8e0, speed: 1.5, up: 5, size: 0.7, size1: 1.4, life: 1, alpha: 0.25 });
      V.burst(G.p.x, 0.5, G.p.z, { n: 12, cell: 'hex', color: 0xffffff, color1: 0xc8e0ff, speed: 3, up: 1, size: 0.4, life: 0.6, spin: 4 });
      V.streak(f.x, f.z, Math.atan2(G.p.x - f.x, G.p.z - f.z), Math.hypot(G.p.x - f.x, G.p.z - f.z), 0xe8f4ff, { w: 0.8, life: 0.4 });
    },

    /* ═══ 黃化 ═══ */
    /* 結合:一金一銀兩顆光球繞著轉,轉進中間合成一道閃光 */
    alConjoin(G, c) {
      const pt = arcTargetPoint(G, c.aim, 4);
      V.aura({ life: 0.4, every: 0.03, follow: false, x: pt.x, z: pt.z, fn: (x, z, dt, k) => {
        for (let i = 0; i < 2; i++) {
          const a = k * 14 + i * Math.PI, r = 2 * (1 - k);
          V.emit({ x: x + Math.sin(a) * r, y: 1, z: z + Math.cos(a) * r, cell: 'glow', color: i ? SILVER : GOLD, size: 0.8, size1: 0.2, life: 0.25 });
        }
      } });
      V.later(0.4, () => V.burst(pt.x, 1, pt.z, { n: V.N(12), cell: 'twinkle', color: 0xffffff, color1: GOLD, speed: 4, up: 2, size: 0.4, life: 0.6 }));
    },
    /* 發酵:一池黃色的泡沫越冒越大 */
    alFerment(G, c, m) {
      m.zones.forEach(z => {
        throwFlask(G.p.x, G.p.z, z.x, z.z, 0xe0d060, 0.2);
        bubbling(z, 0xe0d060, { big: 1.1, rate: 18 });
      });
    },
    /* 凝結:琥珀色的晶體從外往內長,把敵人凍在裡面 */
    alCoagulate(G, c) {
      const pt = arcTargetPoint(G, c.aim, 4);
      V.decal(pt.x, pt.z, { tex: 'ring', r: 0.3, r0: 2.4, color: AMBER, life: 0.35, ease: 'lin' });
      V.later(0.25, () => {
        V.burst(pt.x, 0.3, pt.z, { n: 18, cell: 'shard', color: 0xfff0c0, color1: AMBER, speed: 3, up: 2, size: 0.5, life: 0.8, grav: -8, spin: 6, blend: 1 });
        V.decal(pt.x, pt.z, { tex: 'disc', r: 2, r0: 1.5, color: AMBER, life: 1.2, alpha: 0.5, hold: true });
      });
    },

    /* ═══ 紅化 ═══ */
    /* 固定:地上一圈紅色的鎖鏈陣,身上一層紅色的硬殼 */
    alFixate(G) {
      gear(G.p.x, G.p.z, { r: 3, life: 1, spin: 0.6, color: 0xff6060 });
      for (let i = 0; i < 16; i++) {
        const a = i / 16 * Math.PI * 2;
        V.emit({ x: G.p.x + Math.sin(a) * 3, y: 0.3, z: G.p.z + Math.cos(a) * 3, vx: -Math.sin(a) * 4, vz: -Math.cos(a) * 4, cell: 'hex', color: 0xffd0d0, color1: 0xff5050, size: 0.45, life: 0.5, spin: 4 });
      }
      V.dome(G.p.x, G.p.z, { r: 1.2, color: 0xff7070, life: 1, op: 0.55, follow: true });
      V.mark(G.p.x, G.p.z, { map: 'hexgrid', r: 3, color: 0xff6060, alpha: 0.45, life: 2, grow: 0.25 });
      V.spires(G.p.x, G.p.z, { n: V.N(10), r: 2.9, ring: true, kind: 'shard', color: 0xff7070, h: 0.7, w: 0.22, lean: -0.6, hold: 1.4, dust: false });
    },
    /* 增殖:紅色的球一邊飛一邊分出小球 */
    alMultiply(G, c, m) {
      m.bullets.forEach(b => {
        b.vfxTrail = b => {
          V.emit({ x: b.x, y: 0.8, z: b.z, cell: 'glow', color: 0xff5050, size: 0.8, size1: 0.2, life: 0.25 });
          if (Math.random() < 0.25) V.emit({ x: b.x, y: 0.8, z: b.z, vx: rand(-2, 2), vy: rand(0, 1), vz: rand(-2, 2), cell: 'glow', color: 0xffa0a0, size: 0.4, size1: 0.1, life: 0.4 });
        };
      });
    },
    /* 投射:一顆燒紅的彈穿過去,盡頭炸開 */
    alProject(G, c, m) {
      m.bullets.forEach(b => {
        b.vfxTrail = b => V.emit({ x: b.x, y: 0.8, z: b.z, vy: 0.6, cell: 'flame', color: 0xffe0a0, color1: 0xff3030, size: 0.8, size1: 0.2, life: 0.3, rot: 0 });
              });
    },

    /* ═══ 金屬嬗變 ═══ */
    /* 灰錫重錘:一顆巨大的灰色鉛錘從天上砸下來 */
    acPewter(G, c, m) {
      m.fx.forEach(f => {
        const p = f.mesh.position;
        V.emit({ x: p.x, y: 7, z: p.z, vy: -7 / 0.25, cell: 'glow', color: 0x9098a8, size: 3, life: 0.25 });
        V.emit({ x: p.x, y: 7, z: p.z, vy: -7 / 0.25, cell: 'hex', color: 0xd8e0f0, color1: 0x8890a0, size: 2, life: 0.25, rot: 0, blend: 1 });
        V.later(0.25, () => {
          V.decal(p.x, p.z, { tex: 'crack', r: 2.4, r0: 2, color: 0x9098a8, life: 1.5, hold: true });
          V.burst(p.x, 0.3, p.z, { n: 14, cell: 'smoke', color: 0x9098a8, speed: 3, size: 0.9, size1: 1.6, life: 0.8, alpha: 0.4, flat: true });
        });
      });
      V.dome(G.p.x, G.p.z, { r: 1.2, color: 0xb8c4d8, life: 0.8, op: 0.5, follow: true });
    },
    /* 百煉鋼:身前一陣打鐵的火花,十二根鋼針連發 */
    acSteel(G, c) {
      gear(G.p.x, G.p.z, { r: 1.5, life: 0.8, spin: 6, color: 0xc8d0e0, follow: true });
      V.aura({ life: 0.5, every: 0.02, fn: (x, z) => {
        const a = c.aim + rand(-0.5, 0.5);
        V.emit({ x: x + Math.sin(c.aim) * 0.7, y: 0.9, z: z + Math.cos(c.aim) * 0.7, vx: Math.sin(a) * 9, vy: rand(0, 2), vz: Math.cos(a) * 9, cell: 'spark', stretch: true, color: 0xffffff, color1: 0xffb060, size: 0.4, life: 0.2, grav: -10 });
      } });
    },
    /* 青銅巨人:兩個大齒輪在身邊咬合轉動,一圈青銅色的護盾 */
    acBronze(G) {
      gear(G.p.x, G.p.z, { r: 1.6, life: 5, spin: 1.5, color: 0xd08a50, follow: true, alpha: 0.7 });
      /* 3.19.2:兩個齒輪跟著繞身的青銅齒輪(bronzeGear)走 */
      G.orbit.filter(o => o.group === 'bronzeGear').slice(-2).forEach((g, i) =>
        gear(g.x, g.z, { r: 0.9, life: 5, spin: i ? 3 : -3, color: AMBER, track: () => (g.dead || g.life <= 0 ? null : g), alpha: 0.85 }));
      V.dome(G.p.x, G.p.z, { r: 1.4, color: 0xd08a50, life: 1.2, op: 0.6, follow: true });
    },
    /* 汞齊:銅與汞混在一起濺開,連鎖的光比水銀更長 */
    acAmalgam(G) {
      V.burst(G.p.x, 1, G.p.z, { n: 10, cell: 'drop', color: 0xffffff, color1: SILVER, speed: 3, up: 2, size: 0.35, life: 0.6, grav: -10, rot: 0 });
      V.burst(G.p.x, 1, G.p.z, { n: 10, cell: 'drop', color: 0xffd0b0, color1: COPPER, speed: 3, up: 2, size: 0.35, life: 0.6, grav: -10, rot: 0 });
    },
    /* 月華:頭上一輪大月亮,月光一圈把敵人凍住 */
    acLunar(G) {
      V.emit({ x: G.p.x, y: 3.6, z: G.p.z, cell: 'moon', color: 0xffffff, color1: 0xd8e8ff, size: 2.6, life: 1.2, rot: -0.4 });
      V.burst(G.p.x, 0.5, G.p.z, { n: 20, cell: 'snow', color: 0xffffff, color1: 0xbfe8ff, speed: 4, up: 1, size: 0.4, life: 0.9, spin: 3 });
    },
    /* 琥珀金:金光順時針、銀光逆時針,跟著人繞一圈(角度與判定同一條公式) */
    acElectrum(G, c) {
      const t0 = G.time;
      [[-1, GOLD, 0xffb040], [1, SILVER, 0x8ab0ff]].forEach(([dir, col, edge]) => {
        const ang = () => arcSpinAng(c.aim, dir, G.time - t0, 4);
        V.aura({ life: 4, every: 0.04, fn: (x, z) => { const a = ang();
          V.beam(x + Math.sin(a) * 0.5, 0.9, z + Math.cos(a) * 0.5, x + Math.sin(a) * 10, 0.9, z + Math.cos(a) * 10,
            { w: 0.9, color: edge, hot: col, life: 0.07, scroll: 6, op: 0.4 }); } });
        V.aura({ life: 4, every: 0.03, fn: (x, z) => {
          const a = ang(), d = rand(0, 10);
          V.emit({ x: x + Math.sin(a) * d, y: 0.8, z: z + Math.cos(a) * d, vx: Math.cos(a) * dir * 3, vy: rand(0, 1), vz: -Math.sin(a) * dir * 3, cell: 'twinkle', color: 0xffffff, color1: col, size: 0.4, life: 0.4 });
        } });
      });
    },
    /* 點石成金:一個金色的「金」字穿過去,沿路的東西都閃成金色 */
    acMidas(G, c, m) {
      m.bullets.forEach(b => {
        b.vfxTrail = b => {
          V.emit({ x: b.x + rand(-0.4, 0.4), y: 0.8, z: b.z + rand(-0.4, 0.4), vy: rand(2, 4), vx: rand(-1, 1), vz: rand(-1, 1), cell: 'coin', color: 0xffe080, size: 0.4, life: 0.8, grav: -12, spin: 10, blend: 1 });
          V.emit({ x: b.x, y: 0.15, z: b.z, cell: 'glow', color: GOLD, size: 1.2, size1: 1.6, life: 0.6, alpha: 0.16 });
        };
        b.vfxEnd = b => { V.nova(b.x, 0.8, b.z, { r: 2, color: GOLD, hot: 0xffffff, life: 0.4, op: 0.4 }); V.rays(b.x, 1, b.z, { color: 0xffe080, size: 3, life: 0.4, op: 0.25 }); V.mark(b.x, b.z, { map: 'rays', r: 2, color: GOLD, alpha: 0.45, life: 1.6 }); };
      });
    },

    /* ═══ 同階段反應 ═══ */
    acStage2(G, c, m) {
      const st = c.def.st;
      if (st === 'nigredo') {
        /* 腐土:地上一片紫黑色的泥,黑色的羽毛飄起來 */
        m.zones.forEach(z => {
          V.decal(z.x, z.z, { tex: 'ink', r: z.r, r0: z.r * 0.3, color: 0x140a20, normal: true, alpha: 0.7, life: z.life, hold: true });
          bubbling(z, 0x7a5aa8, { vapor: 0x4a3a60 });
        });
      } else if (st === 'albedo') {
        /* 淨化:白光一圈推出去,白鴿往四面飛 */
        for (let i = 0; i < 4; i++) bird(G.p.x, G.p.z, i / 4 * Math.PI * 2 + 0.4, 5, 0xffffff, { life: 0.9, size: 1 });
        V.pillar(G.p.x, G.p.z, { r: 1.2, h: 5, color: 0xe8f4ff, life: 0.6 });
      } else if (st === 'citrin') {
        /* 黃金比例:一個金色的漩渦把敵人吸過去 */
        const pt = arcTargetPoint(G, c.aim, 4);
        gear(pt.x, pt.z, { r: 2.4, life: 0.8, spin: -6, color: 0xf0c040 });
        V.aura({ life: 0.3, every: 0.01, follow: false, x: pt.x, z: pt.z, fn: (x, z) => {
          const a = rand(0, 6.28), d = rand(2, 4);
          V.emit({ x: x + Math.sin(a) * d, y: 0.6, z: z + Math.cos(a) * d, vx: -Math.sin(a) * d * 3 + Math.cos(a) * 4, vz: -Math.cos(a) * d * 3 - Math.sin(a) * 4, cell: 'twinkle', color: 0xffffff, color1: 0xf0c040, size: 0.4, life: 0.3 });
        } });
      } else {
        /* 硃砂:一陣紅霧,紅球一顆顆冒出去 */
        V.burst(G.p.x, 0.6, G.p.z, { n: 14, cell: 'smoke', color: 0xff7070, color1: 0x601010, speed: 2, size: 0.9, size1: 1.6, life: 0.8, alpha: 0.4 });
        ArcVfxSkill.alMultiply(G, c, m);
      }
    },

    /* ═══ 大招 ═══ */
    /* 賢者之石:頭上浮出一顆紅色的石頭,三圈金光推出去,天上下金粉 */
    acStone(G) {
      V.sprite(V.tex('glow'), G.p.x, 3, G.p.z, { add: true, color: 0xff3030, w: 1.6, h: 1.6, life: 1.6, update: (k, dt, s, it) => { s.position.set(G.p.x, 3 + Math.sin(k * 6) * 0.1, G.p.z); it.mat.opacity = Math.min(1, k / 0.1) * (1 - k); } });
      V.emit({ x: G.p.x, y: 3, z: G.p.z, cell: 'hex', color: 0xffd0d0, color1: 0xff2020, size: 1.4, life: 1.6, spin: 2 });
      V.mark(G.p.x, G.p.z, { map: 'hexgrid', r: 4, color: GOLD, alpha: 0.5, life: 1.8, grow: 0.3, spin: 0.6 });
      gear(G.p.x, G.p.z, { r: 5.5, life: 1.6, spin: 0.8, color: COPPER, alpha: 0.5 });
      V.aura({ life: 1.4, every: 0.02, fn: (x, z) => V.emit({ x: x + rand(-7, 7), y: 5, z: z + rand(-6, 6), vy: -4, cell: 'twinkle', color: 0xffffff, color1: GOLD, size: 0.4, life: 1.2 }) });
    },
    acStage3(G, c, m) {
      const st = c.def.st;
      if (st === 'nigredo') {
        /* 渡鴉之夜:整片地面暗下來,一群渡鴉飛過 */
        m.zones.forEach(z => {
          V.decal(G.p.x, G.p.z, { tex: 'ink', r: 16, r0: 5, color: 0x0a0614, normal: true, alpha: 0.6, life: z.life, hold: true });
          z.vfxTick = (z, dt) => {
            if (Math.random() < dt * 2) bird(rand(-1, 1) * G.W - 6, rand(-1, 1) * G.H, Math.PI / 2 + rand(-0.3, 0.3), 14, 0x1a1020, { life: 1.6, size: 1.3, y: rand(2, 4), add: false });
            if (Math.random() < dt * 8) V.emit({ x: rand(-1, 1) * G.W, y: 4, z: rand(-1, 1) * G.H, vy: -1.5, cell: 'feather', color: 0x302040, color1: 0x0a0614, size: 0.5, life: 2, spin: 2, blend: 1 });
          };
        });
      } else if (st === 'albedo') {
        /* 白鴿聖光:每隻敵人頭上落下一道白光,一群白鴿飛起 */
        G.enemies.forEach(e => { if (e.spawn <= 0) V.pillar(e.x, e.z, { r: 0.8, h: 7, color: 0xffffff, life: 0.6 }); });
        for (let i = 0; i < 8; i++) bird(G.p.x, G.p.z, i / 8 * Math.PI * 2, 7, 0xffffff, { life: 1.2, size: 1.1 });
      } else if (st === 'citrin') {
        /* 黃金日輪:頭上一個金色的太陽,八顆小太陽繞著身體轉 */
        V.sprite(V.tex('flare'), G.p.x, 4, G.p.z, { add: true, color: GOLD, w: 4, h: 4, life: 6, update: (k, dt, s, it) => { s.position.set(G.p.x, 4, G.p.z); s.material.rotation += dt; it.mat.opacity = 0.42 * Math.min(1, k / 0.05) * Math.min(1, (1 - k) / 0.1); } });
        const suns = G.orbit.filter(o => o.group === 'alSun').slice(-8);
        V.aura({ life: 6, every: 0.04, fn: () => suns.forEach(o => { if (o.life > 0) V.emit({ x: o.x, y: 0.8, z: o.z, cell: 'flame', color: 0xfff0a0, color1: GOLD, size: 0.5, size1: 0.1, life: 0.3 }); }) });
        gear(G.p.x, G.p.z, { r: 2.4, life: 6, spin: 1, color: GOLD, follow: true, alpha: 0.4 });
      } else {
        /* 不死鳥:三隻火鳳凰飛出去,身上燃著鳳火五秒 */
        m.bullets.forEach(b => {
          V.sprite(birdTex(), b.x, 1.2, b.z, { add: true, color: 0xff7030, w: 2.2, h: 1.4, life: b.life || 1.8, update: (k, dt, s, it) => {
            s.position.set(b.x, 1.2, b.z);
            s.scale.y = 1.4 * (0.6 + 0.4 * Math.abs(Math.sin(k * 16)));
            if (b.dead) it.dead = true;
          } });
          b.vfxTrail = b => V.emit({ x: b.x + rand(-0.6, 0.6), y: 1, z: b.z + rand(-0.6, 0.6), vy: 1, cell: 'flame', color: 0xffe0a0, color1: 0xff4020, size: 0.9, size1: 0.2, life: 0.45, rot: 0 });
        });
        V.aura({ life: 5, every: 0.03, fn: (x, z) => {
          const a = rand(0, 6.28);
          V.emit({ x: x + Math.sin(a) * 0.8, y: 0.3, z: z + Math.cos(a) * 0.8, vy: rand(1.5, 2.5), cell: 'flame', color: 0xffe0a0, color1: 0xff4020, size: 0.6, size1: 0.1, life: 0.5, rot: 0 });
        } });
      }
    },
    /* 大業 · 鉛化黃金(大招,v2.9.6):先是灰色的鉛霧壓住全場,齒輪大陣轉一圈,接著金光從天上灑下,金幣四濺 */
    acOpus(G) {
      V.decal(G.p.x, G.p.z, { tex: 'disc', r: 16, r0: 6, color: 0x40404a, normal: true, alpha: 0.45, life: 1.2, hold: true });
      gear(G.p.x, G.p.z, { r: 6, life: 1.6, spin: 1.2, color: 0x9a9aa8, alpha: 0.6 });
      G.enemies.forEach(e => { if (e.spawn <= 0) V.burst(e.x, 0.6, e.z, { n: 6, cell: 'smoke', color: 0x8a8a98, color1: 0x30303a, speed: 1, size: 0.8, size1: 1.4, life: 0.9, alpha: 0.45, blend: 1 }); });
      V.later(1, () => {
        V.mark(G.p.x, G.p.z, { map: 'hexgrid', r: 8, color: GOLD, alpha: 0.28, life: 1.6, grow: 0.3, spin: 0.4 });
        G.enemies.forEach(e => {
          V.pillar(e.x, e.z, { r: 0.7, h: 8, color: GOLD, life: 0.6 });
          V.burst(e.x, 0.8, e.z, { n: 8, cell: 'coin', color: 0xffe080, speed: 4, up: 3, size: 0.4, life: 0.9, grav: -14, spin: 12, blend: 1 });
        });
        V.aura({ life: 1, every: 0.02, fn: (x, z) => V.emit({ x: x + rand(-8, 8), y: 6, z: z + rand(-6, 6), vy: -6, cell: 'twinkle', color: 0xffffff, color1: GOLD, size: 0.45, life: 1 }) });
        V.light(G.p.x, G.p.z, 0xffd060, 2, 0.8);
      });
    },
    /* 化學婚禮 · 雌雄同體(大招):金色的日王與銀色的月后繞著身體跳舞,腳下一個日月合一的法陣 */
    acWedding(G) {
      V.mark(G.p.x, G.p.z, { map: 'rays', r: 2.4, color: GOLD, alpha: 0.4, life: 6, spin: 0.8, track: () => G.p });
      gear(G.p.x, G.p.z, { r: 1.6, life: 6, spin: -1.4, color: SILVER, follow: true, alpha: 0.4 });
      const pair = G.orbit.filter(o => o.group === 'alWedding').slice(-2);
      pair.forEach((o, i) => V.sprite(V.tex('flare'), o.x, 1, o.z, { add: true, color: i ? SILVER : AMBER, w: 1.4, h: 1.4, life: 6, update: (k, dt, s, it) => {
        s.position.set(o.x, 1 + Math.sin(k * 30 + i * 3) * 0.15, o.z);
        it.mat.rotation += dt * (i ? -2 : 2);
        if (o.life <= 0) it.dead = true;
      } }));
      V.aura({ life: 6, every: 0.04, fn: () => pair.forEach((o, i) => {
        if (o.life > 0) V.emit({ x: o.x, y: 1, z: o.z, cell: i ? 'snow' : 'flame', rot: 0, color: 0xffffff, color1: i ? SILVER : AMBER, size: 0.5, size1: 0.1, life: 0.35, spin: i ? 4 : 0 });
      }) });
      V.burst(G.p.x, 1, G.p.z, { n: 16, cell: 'heart', color: 0xffffff, color1: GOLD, speed: 3, up: 2, size: 0.4, life: 0.8, grav: -3 });
    }
  });

  /* ═════════ 招牌(每一招自己的樣子) ═════════
     共通語彙:玻璃碎片 + 藥水飛濺 + 地上留下的反應痕跡;
     七金屬是「實心的金屬」(鉛球、鐵屑、鋼針、錘),四階段是「顏色的變化」
     (黑 → 白 → 黃 → 紅),大成時才出現鳥與日月。 */
  const TAU = Math.PI * 2, K = ArcVfxSig;
  const LEAD = 0x8890a0, ACID = 0xa0e060, PURPLE = 0x7a5aa8, RED = 0xff5050, FIRE = 0xff6030, ICE = 0xbfe8ff;
  const chip = (e, o) => {
    V.emit({ x: e.x, y: 0.8, z: e.z, cell: 'glow', color: o.color, size: 1, size1: 1.6, life: 0.15, alpha: 0.6 });
    const cell = o.cell || 'drop';
    V.burst(e.x, 0.8, e.z, { n: o.n || 6, cell, stretch: cell === 'spark', color: 0xffffff, color1: o.color, speed: o.speed || 4, up: o.up == null ? 1.5 : o.up,
      size: o.size || 0.35, size1: 0.05, life: o.life || 0.45, drag: 2, grav: o.grav == null ? -10 : o.grav, spin: o.spin || 0, rot: 0 });
    if (o.glass) V.burst(e.x, 0.9, e.z, { n: 3, cell: 'shard', color: 0xffffff, color1: 0xbff4ff, speed: 3.5, up: 1.5, size: 0.25, life: 0.45, grav: -12, spin: 12, blend: 1 });
    if (o.kind) V.debris(e.x, 0.7, e.z, { kind: o.kind, n: 2, color: o.kc || o.color, speed: 3.5, up: 4, size: o.ks || 0.15, life: 0.7 });
    if (o.stop) V.hitstop(o.stop, 0.84);
  };
  const H = (color, cell, o) => (e) => chip(e, Object.assign({ color, cell }, o || {}));
  /* 藥水炸開:玻璃 + 液體往外濺 + 地上一灘 */
  const splash = (x, z, r, color, o) => {
    o = o || {};
    V.nova(x, 0.5, z, { r: r * 1.05, color, hot: o.hot || 0xffffff, life: 0.32, op: o.op == null ? 0.35 : o.op, flatY: true });
    V.burst(x, 0.5, z, { n: V.N(10), cell: 'shard', color: 0xffffff, color1: 0xbff4ff, speed: r * 3, up: 2, size: 0.35, life: 0.6, grav: -12, spin: 12, blend: 1 });
    V.burst(x, 0.4, z, { n: V.N(18), cell: 'drop', color: 0xffffff, color1: color, speed: r * 2.6, up: 3, size: 0.4, life: 0.7, grav: -14, rot: 0 });
    if (o.map !== false) V.mark(x, z, { map: o.map || 'swirl', r: r * 0.9, color: o.mc == null ? color : o.mc, alpha: o.ma || 0.45, normal: !!o.normal, life: o.life || 1.8 });
  };
  const ringFire = (x, z, r, col, o) => {
    o = o || {};
    V.wall(x, z, { r0: o.r0 || 0.4, r1: r, h: o.h || 1.1, top: 0.6, color: col, hot: o.hot || 0xffe0a0, life: o.life || 0.45, scroll: 4, op: o.op || 0.45 });
    const n = V.N(o.n || 20);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + Math.random() * 0.2, sp = r * rand(2, 2.8);
      V.emit({ x, y: 0.3, z, vx: Math.sin(a) * sp, vy: rand(0.5, 1.5), vz: Math.cos(a) * sp, cell: 'flame', rot: 0, color: 0xfff0b0, color1: col, size: 0.5, size1: 1.1, life: 0.38, drag: 2 });
    }
  };
  const crystals = (x, z, r, col, o) => {
    o = o || {};
    V.spires(x, z, { n: V.N(o.n || 8), r, ring: o.ring !== false, kind: 'shard', color: col, h: o.h || 0.9, w: o.w || 0.3, lean: o.lean == null ? 0.35 : o.lean, hold: o.hold || 0.7, dust: false });
  };
  const coins = (x, z, n, k) => V.burst(x, 0.8, z, { n: V.N(n), cell: 'coin', color: 0xfff0b0, color1: GOLD, speed: 3 * (k || 1), up: 4, size: 0.35, life: 0.9, grav: -14, spin: 12, blend: 1 });
  const feathers = (x, z, n, col, sp) => V.burst(x, 1, z, { n: V.N(n), cell: 'feather', color: 0xffffff, color1: col, speed: sp || 4, up: 2, size: 0.45, life: 1, grav: 1.5, spin: 6 });
  const potion = (color, o) => Object.assign({ color, hot: 0xffffff, halo: 0.8, core: 0.3, ribbon: { w: 0.35, color } }, o || {});

  Object.assign(K, {
    /* ─── 三原質 ─── */
    alSulfur: {
      shock: (x, z, r) => V.later(0.2, () => {
        splash(x, z, r, 0xffd040, { map: 'scorch', mc: 0x1a0c04, normal: true, op: 0.4 });
        ringFire(x, z, r, 0xffa030, { n: 16 });
        V.burst(x, 0.5, z, { n: V.N(10), cell: 'smoke', color: 0xe8d060, color1: 0x6a5a20, speed: 1.5, up: 2, size: 0.8, size1: 1.8, life: 1, alpha: 0.35, blend: 1 });
        V.hitstop(0.04, 0.86);
      }),
      zone: { circle: false, init: (z) => V.mark(z.x, z.z, { map: 'scorch', r: z.r, color: 0x2a1a04, alpha: 0.4, normal: true, life: z.life }) },
      hit: H(0xffb030, 'flame', { grav: 2, up: 2 })
    },
    alAzoth: { orb: potion(SILVER, { halo: 0.7, core: 0.3, ribbon: { w: 0.25, color: 0x9ab0c8 } }), hit: H(SILVER, 'drop', { n: 5, glass: true }) },
    alSalt: {
      zone: { circle: false, init: (z) => {
        V.mark(z.x, z.z, { map: 'hexgrid', r: z.r, color: 0xe8f0ff, alpha: 0.28, life: z.life, grow: 0.3, track: () => V.G.p });
        V.spires(z.x, z.z, { n: V.N(8), r: z.r * 0.9, ring: true, kind: 'shard', color: 0xeef4ff, h: 0.55, w: 0.22, lean: 0.5, hold: 0.6, dust: false });
      } },
      hit: H(0xe8f0ff, 'hex', { n: 4, spin: 4 })
    },
    /* ─── 七金屬 ─── */
    alLead: { orb: { color: LEAD, hot: 0xa8b0c0, halo: 0.35, core: 0.1, model: { kind: 'rock', size: 0.55, color: 0x6a7080 } },
      hit: H(LEAD, 'spark', { n: 6, speed: 5, kind: 'rock', kc: 0x6a7080, stop: 0.06 }) },
    alTin: { ultLight: 0xc8d4e8 },
    alIron: { orb: { color: 0xc08070, hot: 0xffe0c0, halo: 0.35, core: 0.15, ribbon: { w: 0.12, color: 0xc05a30 }, model: { kind: 'shard', size: 0.22, color: 0x8a6050 } },
      hit: H(0xff8040, 'spark', { n: 5, speed: 7 }) },
    alCopper: {
      puff: (x, z) => {
        V.rays(x, 1.2, z, { color: 0xff9a70, size: 2.2, life: 0.5, op: 0.22 });
        V.burst(x, 1.2, z, { n: V.N(8), cell: 'heart', color: 0xffe0d0, color1: 0xff7a90, speed: 2, up: 2, size: 0.45, life: 0.8, grav: -2 });
        V.mark(x, z, { map: 'swirl', r: 0.9, color: COPPER, alpha: 0.4, life: 2, spin: 2 });
      }
    },
    alQuick: {
      zap: (x1, y1, z1, x2, y2, z2) => {
        V.zapBase(x1, 0.9, z1, x2, 0.8, z2, SILVER, { w: 0.18, branches: 0, quiet: true });
        V.burst(x2, 0.8, z2, { n: V.N(6), cell: 'drop', color: 0xffffff, color1: SILVER, speed: 3, up: 2, size: 0.35, life: 0.5, grav: -12, rot: 0 });
      },
      orb: potion(SILVER), hit: H(SILVER, 'drop', { n: 4 })
    },
    alSilver: {
      shock: (x, z, r) => {
        V.nova(x, 0.5, z, { r: r * 1.1, color: ICE, hot: 0xffffff, life: 0.35, op: 0.35, flatY: true });
        crystals(x, z, r * 0.8, 0xd8f0ff, { n: 9, h: 1.1, lean: 0.25, hold: 1.2 });
        V.mark(x, z, { map: 'frost', r: r * 0.9, color: 0xd8f0ff, alpha: 0.2, life: 2.2 });
        V.burst(x, 0.6, z, { n: V.N(14), cell: 'snow', color: 0xffffff, color1: ICE, speed: 4, up: 2, size: 0.35, life: 0.8, spin: 3 });
        V.hitstop(0.05, 0.85);
      },
      hit: H(ICE, 'snow', { n: 5, spin: 4 })
    },
    alGold: { orb: { color: GOLD, hot: 0xffe8a0, halo: 0.9, core: 0.3, ribbon: { w: 0.7, color: 0xffb040 } }, hit: (e) => { chip(e, { color: GOLD, cell: 'twinkle', n: 5 }); coins(e.x, e.z, 3); } },
    /* ─── 黑化 ─── */
    alCalcine: {
      shock: (x, z, r) => {
        ringFire(x, z, r, 0xff5020, { r0: 0.6, h: 1.4, n: 22, op: 0.32, hot: 0xffa050 });
        V.mark(x, z, { map: 'scorch', r: r, color: 0x140804, alpha: 0.6, normal: true, life: 2.4 });
        V.mark(x, z, { map: 'cracks', r: r * 0.9, color: 0xff6030, alpha: 0.5, life: 1.4 });
        V.kick(0.15); V.hitstop(0.04, 0.86);
      },
      hit: H(0xff6020, 'flame', { grav: 2, up: 2 })
    },
    alDissolve: {
      zone: { circle: false, init: (z) => {
        V.mark(z.x, z.z, { map: 'swirl', r: z.r, color: 0x1a3008, alpha: 0.55, normal: true, life: z.life, spin: 0.6 });
        V.mark(z.x, z.z, { map: 'cracks', r: z.r * 0.9, color: ACID, alpha: 0.35, life: z.life });
      }, tick: (z, dt) => {
        if (Math.random() < dt * 5) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * z.r; V.emit({ x: z.x + Math.sin(a) * d, y: 0.2, z: z.z + Math.cos(a) * d, vy: 1.5, cell: 'wisp', color: 0xe0ffc0, color1: ACID, size: 0.4, size1: 0.8, life: 0.7, alpha: 0.6 }); }
      } },
      hit: (e) => { chip(e, { color: ACID, cell: 'bubble', n: 4, speed: 2, grav: 1 }); V.emit({ x: e.x, y: 1, z: e.z, vy: 1.5, cell: 'smoke', color: 0xd0f0a0, size: 0.5, size1: 1, life: 0.5, alpha: 0.4 }); }
    },
    alPutrefy: { orb: { color: PURPLE, hot: 0xd8c0ff, halo: 1.3, core: 0.25, ribbon: { w: 0.8, color: 0x2a1040 } }, hit: H(PURPLE, 'bubble', { n: 6, speed: 2, grav: 1 }) },
    /* ─── 白化 ─── */
    alSeparate: {
      shock: (x, z, r) => {
        V.wall(x, z, { r0: 0.4, r1: r, h: 1.6, top: 0.8, color: 0xe8f4ff, hot: 0xffffff, life: 0.4, op: 0.4, twist: 1.5 });
        V.later(0.06, () => V.wall(x, z, { r0: 0.3, r1: r * 0.8, h: 0.8, top: 0.5, color: 0x303040, hot: 0x606070, life: 0.45, op: 0.35, twist: -1.5 }));
        V.mark(x, z, { map: 'rays', r: r, color: 0xe8f4ff, alpha: 0.4, life: 1.2 });
      },
      hit: H(0xe8f4ff, 'wisp', { n: 4, speed: 5, grav: 0 })
    },
    alDistill: {
      shock: (x, z, r) => {
        V.wall(x, z, { r0: r * 0.3, r1: r, h: 2.6, top: 1.2, color: 0xb0e0ff, hot: 0xe8f8ff, life: 0.7, rise: 0.1, scroll: 3, op: 0.22, hShrink: true });
        V.mark(x, z, { map: 'swirl', r: r, color: 0x9ad8ff, alpha: 0.4, life: 1.6, spin: 1 });
        V.burst(x, 0.3, z, { n: V.N(8), cell: 'smoke', color: 0xd8f0ff, speed: r, up: 4, size: 0.6, size1: 1.3, life: 0.9, alpha: 0.22 });
      },
      hit: H(0x9ad8ff, 'drop', { n: 5 })
    },
    alSublime: {
      shock: (x, z, r) => {
        crystals(x, z, r * 0.7, 0xe0ecff, { n: 7, h: 0.8, lean: 0.6, hold: 0.5 });
        V.nova(x, 0.5, z, { r: r * 1.1, color: 0xe8f4ff, hot: 0xffffff, life: 0.3, op: 0.2, flatY: true });
        V.mark(x, z, { map: 'hexgrid', r: r, color: 0xe8f4ff, alpha: 0.4, life: 1.4 });
      },
      hit: H(0xe8f4ff, 'hex', { n: 4, spin: 4 })
    },
    /* ─── 黃化 ─── */
    alConjoin: {
      shock: (x, z, r) => {
        V.nova(x, 0.5, z, { r: r * 1.2, color: GOLD, hot: 0xffe080, life: 0.35, op: 0.22, flatY: true });
        V.later(0.05, () => V.nova(x, 0.5, z, { r: r * 0.9, color: SILVER, hot: 0xe8f0ff, life: 0.3, op: 0.2, flatY: true }));
        V.rays(x, 1, z, { color: 0xfff0c0, size: 2.4, life: 0.4, op: 0.15 });
        V.mark(x, z, { map: 'rays', r: r * 1.2, color: 0xf0c040, alpha: 0.45, life: 1.4 });
        V.hitstop(0.05, 0.85);
      },
      hit: H(0xf0c040, 'twinkle', { n: 5 })
    },
    alFerment: {
      zone: { circle: false, init: (z) => V.mark(z.x, z.z, { map: 'swirl', r: 2.8, color: 0x5a5010, alpha: 0.4, normal: true, life: z.life, spin: 0.4, grow: z.life }),
        tick: (z, dt) => {
          if (Math.random() < dt * 6) { const a = Math.random() * TAU; V.emit({ x: z.x + Math.sin(a) * z.r * 0.9, y: 0.25, z: z.z + Math.cos(a) * z.r * 0.9, vy: 0.4, cell: 'bubble', color: 0xffffff, color1: 0xe0d060, size: 0.4, size1: 1, life: 0.7 }); }
        } },
      hit: H(0xe0d060, 'bubble', { n: 5, speed: 2, grav: 1 })
    },
    alCoagulate: {
      shock: (x, z, r) => {
        crystals(x, z, r * 0.9, AMBER, { n: 10, h: 1.2, w: 0.38, lean: -0.5, hold: 1.1 });
        V.mark(x, z, { map: 'hexgrid', r: r, color: AMBER, alpha: 0.5, life: 1.8 });
        V.nova(x, 0.5, z, { r: r, color: AMBER, hot: 0xfff0c0, life: 0.3, op: 0.3 });
        V.hitstop(0.06, 0.84);
      },
      hit: H(AMBER, 'shard', { n: 4, spin: 8, stop: 0.03 })
    },
    /* ─── 紅化 ─── */
    alFixate: { ultLight: 0xff6060 },
    alMultiply: { orb: potion(RED, { halo: 0.9, core: 0.3, ribbon: { w: 0.35, color: 0xa01818 } }), hit: H(RED, 'glow', { n: 4, size: 0.3 }) },
    alProject: {
      orb: { color: 0xff4040, hot: 0xffa060, halo: 0.8, core: 0.3, ribbon: { w: 0.6, color: FIRE } },
      shock: (x, z, r) => {
        splash(x, z, r, 0xff4040, { map: 'scorch', mc: 0x1a0604, normal: true, op: 0.4 });
        ringFire(x, z, r, FIRE, { n: 16 });
        V.kick(0.15); V.hitstop(0.05, 0.85);
      },
      hit: H(0xff5030, 'flame', { grav: 2, up: 2 })
    },
    /* ─── 金屬嬗變 ─── */
    acPewter: {
      shock: (x, z, r) => {
        V.nova(x, 0.5, z, { r: r * 1.2, color: LEAD, hot: 0xe8f0ff, life: 0.35, op: 0.35, flatY: true });
        V.spires(x, z, { n: V.N(8), r: r * 0.8, ring: true, kind: 'slab', color: 0x707888, h: 0.8, w: 0.5, lean: 0.6, hold: 0.7, dustColor: 0x9098a8 });
        V.debris(x, 0.5, z, { kind: 'rock', n: V.N(8), color: 0x707888, speed: 5, up: 5, size: 0.22 });
        V.mark(x, z, { map: 'cracks', r: r * 1.1, color: 0x101218, alpha: 0.65, normal: true, life: 2.6 });
        V.kick(0.35); V.hitstop(0.08, 0.8);
      },
      hit: H(LEAD, 'spark', { n: 6, speed: 6, kind: 'rock', kc: 0x707888 })
    },
    acSteel: { orb: { color: 0xc8d0e0, hot: 0xffffff, halo: 0.35, core: 0.15, ribbon: { w: 0.1, color: 0x8ab0ff }, model: { kind: 'shard', size: 0.2, color: 0xc8d0e0 } },
      hit: H(0xffd0a0, 'spark', { n: 5, speed: 8 }) },
    acBronze: {
      zone: { circle: false, init: (z) => {
        V.wall(z.x, z.z, { r0: 1.15, r1: 1.25, h: 1.3, top: 0.7, color: 0xd08a50, hot: 0xffe0b0, life: z.life, op: 0.28, follow: true, spin: 1.5, fade: 0.4 });
        V.mark(z.x, z.z, { map: 'hexgrid', r: 1.4, color: 0xd08a50, alpha: 0.4, life: z.life, track: () => V.G.p });
      } },
      hit: (e) => { chip(e, { color: 0xd08a50, cell: 'spark', n: 6, speed: 6, kind: 'rock', kc: 0x9a6a3a }); V.kick(0.08); }
    },
    acAmalgam: {
      zap: (x1, y1, z1, x2, y2, z2) => {
        V.zapBase(x1, 0.95, z1, x2, 0.85, z2, SILVER, { w: 0.2, branches: 1, quiet: true });
        V.zapBase(x1, 0.8, z1, x2, 0.75, z2, COPPER, { w: 0.14, branches: 0, quiet: true });
        V.burst(x2, 0.8, z2, { n: V.N(8), cell: 'drop', color: 0xffffff, color1: Math.random() < 0.5 ? SILVER : COPPER, speed: 3.5, up: 2, size: 0.35, life: 0.5, grav: -12, rot: 0 });
      },
      orb: potion(SILVER), hit: H(COPPER, 'drop', { n: 5 })
    },
    acLunar: {
      shock: (x, z, r) => {
        V.nova(x, 0.5, z, { r: r * 1.1, color: 0xd8e8ff, hot: 0xffffff, life: 0.4, op: 0.32, flatY: true });
        crystals(x, z, r * 0.85, 0xd8f0ff, { n: 12, h: 1.3, lean: 0.3, hold: 1.4 });
        crystals(x, z, r * 0.4, 0xeef6ff, { n: 6, h: 0.8, lean: 0.2, hold: 1.2 });
        V.mark(x, z, { map: 'frost', r: r, color: 0xd8f0ff, alpha: 0.22, life: 2.6 });
        V.hitstop(0.07, 0.82);
      },
      hit: H(0xd8e8ff, 'snow', { n: 5, spin: 4 })
    },
    acElectrum: { zone: { circle: false }, hit: (e, info) => chip(e, { color: info && info.elem === 'ice' ? SILVER : GOLD, cell: 'twinkle', n: 4 }) },
    acMidas: { orb: { color: GOLD, hot: 0xffe080, halo: 0.8, core: 0.3, ribbon: { w: 0.7, color: 0xffb040 }, model: { kind: 'coin', size: 0.45, color: 0xffd860 } },
      hit: (e) => { chip(e, { color: GOLD, cell: 'twinkle', n: 6, stop: 0.04 }); coins(e.x, e.z, 4); } },
    /* ─── 同階段反應(同一招 acStage2,四張牌各自的樣子) ─── */
    alNigredo2: {
      zone: { circle: false, tick: (z, dt) => {
        if (Math.random() < dt * 3) V.emit({ x: z.x + rand(-z.r, z.r), y: 2.2, z: z.z + rand(-z.r, z.r), vy: -0.6, cell: 'feather', color: 0x403050, color1: 0x0a0614, size: 0.45, life: 1.6, spin: 2, blend: 1 });
      } },
      hit: H(PURPLE, 'bubble', { n: 5, speed: 2, grav: 1 })
    },
    alAlbedo2: {
      shock: (x, z, r) => {
        V.wall(x, z, { r0: 0.5, r1: r, h: 1.8, top: 0.9, color: 0xe8f4ff, hot: 0xffffff, life: 0.5, op: 0.38 });
        feathers(x, z, 14, 0xe8f4ff, 6);
        V.mark(x, z, { map: 'rays', r: r, color: 0xffffff, alpha: 0.4, life: 1.4 });
      },
      hit: H(0xffffff, 'feather', { n: 3, spin: 6, grav: 1 })
    },
    alCitrin2: {
      shock: (x, z, r) => {
        V.nova(x, 0.8, z, { r: r * 1.2, color: 0xf0c040, hot: 0xfff6d0, life: 0.4, op: 0.4 });
        V.rays(x, 1, z, { color: 0xffe080, size: 4, life: 0.45, op: 0.25, spin: 2 });
        V.mark(x, z, { map: 'swirl', r: r * 1.3, color: 0xf0c040, alpha: 0.5, life: 1.6, spin: -2 });
        coins(x, z, 10, 1.4);
        V.kick(0.2); V.hitstop(0.07, 0.82);
      },
      hit: H(0xf0c040, 'twinkle', { n: 5 })
    },
    alRubedo2: { orb: potion(0xff4040, { halo: 1.1, core: 0.35, ribbon: { w: 0.5, color: 0xa01818 } }), hit: (e) => { chip(e, { color: RED, cell: 'glow', n: 4, size: 0.3 }); V.emit({ x: e.x, y: 1.4, z: e.z, vy: 1.2, cell: 'heart', color: 0xffd0d0, color1: RED, size: 0.3, life: 0.5 }); } },
    /* ─── 大招 ─── */
    acStone: {
      ultLight: 0xff6040,
      shock: (x, z, r) => {
        V.wall(x, z, { r0: r * 0.6, r1: r, h: 1.2, top: 0.6, color: GOLD, hot: 0xffe8a0, life: 0.45, op: 0.18 });
        V.mark(x, z, { map: 'rays', r: r, color: GOLD, alpha: 0.35, life: 1 });
        if (r > 6) coins(x, z, 14, 2);
      },
      hit: (e) => { chip(e, { color: GOLD, cell: 'twinkle', n: 5 }); coins(e.x, e.z, 2); }
    },
    alNigredo3: { ultLight: 0x9a7ad8, zone: { circle: false }, hit: H(PURPLE, 'bubble', { n: 4, speed: 2, grav: 1 }) },
    alAlbedo3: {
      ultLight: 0xe8f4ff,
      shock: (x, z, r) => {
        V.wall(x, z, { r0: 1, r1: r, h: 2.2, top: 1, color: 0xd8e8ff, hot: 0xf0f8ff, life: 0.7, op: 0.2 });
        V.mark(x, z, { map: 'rays', r: Math.min(r, 6), color: 0xe8f4ff, alpha: 0.25, life: 2.4 });
        feathers(x, z, 24, 0xe8f4ff, 8);
        V.hitstop(0.1, 0.8);
      },
      hit: (e) => { chip(e, { color: 0xe8f4ff, cell: 'snow', n: 5, spin: 4 }); crystals(e.x, e.z, 0.5, 0xeef6ff, { n: 3, h: 0.7, hold: 1 }); }
    },
    alCitrin3: { ultLight: GOLD, hit: (e) => { chip(e, { color: GOLD, cell: 'flame', n: 5, grav: 2, up: 2 }); coins(e.x, e.z, 2); } },
    alRubedo3: { ultLight: 0xff6030, orb: { color: 0xff6030, hot: 0xffb060, halo: 1.1, core: 0.35, ribbon: { w: 1.2, color: 0xff3010 } },
      hit: (e) => { chip(e, { color: FIRE, cell: 'flame', n: 7, grav: 2, up: 2, stop: 0.05 }); feathers(e.x, e.z, 3, 0xff6030, 3); } },
    acOpus: {
      ultLight: GOLD,
      shock: (x, z, r, color) => {
        if (color === 0x8a8aa0) {
          V.wall(x, z, { r0: 1, r1: r, h: 0.7, top: 0.4, color: 0x5a5a68, hot: 0x9a9aa8, life: 0.8, op: 0.3 });
          V.mark(x, z, { map: 'cracks', r: Math.min(r, 9), color: 0x101014, alpha: 0.55, normal: true, life: 2 });
          V.kick(0.2);
        } else {
          V.wall(x, z, { r0: 1, r1: r, h: 2.4, top: 1.2, color: GOLD, hot: 0xffe8a0, life: 0.7, op: 0.2 });
          V.rays(x, 2, z, { color: 0xffe080, size: 5, life: 0.6, op: 0.14, spin: 1 });
          V.mark(x, z, { map: 'rays', r: Math.min(r, 9), color: GOLD, alpha: 0.45, life: 2 });
          V.kick(0.4); V.hitstop(0.1, 0.8);
        }
      },
      hit: (e) => { chip(e, { color: GOLD, cell: 'twinkle', n: 5 }); coins(e.x, e.z, 3); }
    },
    acWedding: {
      ultLight: 0xfff0c0,
      zone: { circle: false },
      orb: (b) => b.elem === 'ice' ? { color: SILVER, hot: 0xffffff, halo: 1, core: 0.35, ribbon: { w: 0.45, color: 0x8ab0ff } } : { color: AMBER, hot: 0xffffff, halo: 1.1, core: 0.4, ribbon: { w: 0.5, color: 0xff7020 } },
      hit: (e, info) => info && info.elem === 'ice' ? chip(e, { color: SILVER, cell: 'snow', n: 5, spin: 4 }) : chip(e, { color: AMBER, cell: 'flame', n: 5, grav: 2, up: 2 })
    }
  });
  V.al = { gear, flask, throwFlask, bubbling, bird, birdTex, splash, ringFire, crystals, coins, feathers, EMERALD, AMBER, COPPER, GOLD, SILVER, LEAD, RED, FIRE, PURPLE };
})();
