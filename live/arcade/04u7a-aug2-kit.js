/* ============================================
   秘儀地城 · 典藏加強第二輪的共用工具(04u7a)
   第二輪每招要有一個在遊戲鏡頭下看得見的實體主體(1.5~4 格),這裡放共用的材質和進出場:
   X.M.gold/silver/stone/wood/...  實體材質(打光、邊緣光、金屬)
   X.pop(g, life, upd, o)           彈出 → 每格 upd(t,k) 擺位置 → 結尾溶解
   X.faceCam(g)                     讓平面主體正對鏡頭(遊戲鏡頭是後上方 58 度)
   X.add2(id, h)                    在第一輪加強層後面再接一層(同名事件都跑)
============================================ */
(() => {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, A = X.aug, V = ArcVfx, TAU = Math.PI * 2;
  X.faceCam = (g) => { const c = V.G && V.G.camera; if (c) g.quaternion.copy(c.quaternion); return g; };
  X.add2 = (id, h) => {
    const a = A[id] || {}, o = Object.assign({}, a);
    Object.keys(h).forEach(e => { const f0 = a[e], f1 = h[e]; o[e] = f0 ? function () { const r = f0.apply(this, arguments); f1.apply(this, arguments); return r; } : f1; });
    if (a.k) o.k = a.k; A[id] = o;
  };
  const S = (o) => X.solid(o);
  X.M = {
    gold: (o) => S(Object.assign({ c: 0xd0a030, e: 0xffd070, h: 0xfff8e0, metal: 0.55, rimK: 1.7, I: 1.25, glow: 0.22 }, o || {})),
    silver: (o) => S(Object.assign({ c: 0xb8c0d0, e: 0xd8e8ff, h: 0xffffff, metal: 0.6, rimK: 1.8, I: 1.2, glow: 0.15 }, o || {})),
    stone: (o) => S(Object.assign({ c: 0x8a8278, e: 0xffb060, h: 0xfff0d0, metal: 0.08, rimK: 1.4, I: 1.1, vein: 1.1, ns: 4 }, o || {})),
    wood: (o) => S(Object.assign({ c: 0x7a5430, e: 0xffc080, metal: 0, rimK: 1.2, I: 1.1, vein: 0.5, ns: 5, glow: 0.05 }, o || {})),
    dark: (o) => S(Object.assign({ c: 0x30203a, e: 0xc070ff, metal: 0.4, rimK: 2.2, I: 1.2, vein: 1, glow: 0.08 }, o || {})),
    red: (o) => S(Object.assign({ c: 0xd83050, e: 0xffa0c0, metal: 0.2, rimK: 1.8, I: 1.3, glow: 0.25 }, o || {})),
    glass: (o) => S(Object.assign({ c: 0x90c8e0, e: 0xe0fbff, h: 0xffffff, metal: 0.3, rimK: 2.6, I: 1.15, a: 0.6, side: THREE.DoubleSide }, o || {})),
    jade: (o) => S(Object.assign({ c: 0x40a080, e: 0xb0ffe0, metal: 0.3, rimK: 1.8, I: 1.2, glow: 0.15, vein: 0.6 }, o || {})),
    ice: (o) => S(Object.assign({ c: 0x8ac8f0, e: 0xe8f8ff, h: 0xffffff, metal: 0.3, rimK: 2.6, I: 1.25, a: 0.85 }, o || {}))
  };
  /* 彈出、擺位、溶解:o.s 大小、o.in 進場秒數、o.out 溶解秒數、o.d 延遲 */
  X.pop = (g, life, upd, o) => {
    o = o || {}; const s = o.s || 1, tin = o.in == null ? 0.2 : o.in, tout = o.out == null ? 0.3 : o.out, mats = [];
    g.traverse(c => { if (c.material && c.material.uniforms && c.material.uniforms.uDis && mats.indexOf(c.material) < 0) mats.push(c.material); });
    const run = () => X.put(g, life, (k, t) => {
      if (upd) upd(t, k, g);
      const sc = s * (tin > 0 ? X.ease.back(X.seg(t, 0, tin)) : 1) + 0.001; g.scale.setScalar(sc);
      const dis = X.seg(t, life - tout, life); mats.forEach(m => { m.uniforms.uDis.value = dis; });
    });
    if (o.d) X.later(o.d, run); else run();
    return g;
  };
  /* 常用造型 */
  X.G = {
    disc: (r, th, m, seg) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, th, seg || 40), m); q.rotation.x = Math.PI / 2; return q; },
    ring: (r, tube, m, arc) => new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 40, arc || TAU), m),
    star: (n, r0, r1, depth, m) => { const sh = new THREE.Shape(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU + Math.PI / 2, r = i % 2 ? r1 : r0; if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); } const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: r0 * 0.05, bevelSegments: 1 }); g.translate(0, 0, -depth / 2); return new THREE.Mesh(g, m); },
    heart: (s, depth, m) => { const sh = new THREE.Shape(); sh.moveTo(0, -s); sh.bezierCurveTo(s * 1.3, -s * 0.2, s * 1.1, s * 0.9, 0, s * 0.45); sh.bezierCurveTo(-s * 1.1, s * 0.9, -s * 1.3, -s * 0.2, 0, -s); const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: depth * 0.5, bevelSize: s * 0.08, bevelSegments: 2 }); g.translate(0, 0, -depth / 2); return new THREE.Mesh(g, m); },
    crescent: (r, th, depth, m) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r, Math.PI * 0.15, Math.PI * 1.85, false); sh.absarc(r * 0.35, 0, r * 0.78, Math.PI * 1.75, Math.PI * 0.25, true); const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: r * 0.04, bevelSegments: 1, curveSegments: 24 }); g.translate(0, 0, -depth / 2); return new THREE.Mesh(g, m); },
    /* 刀刃:o.len 長、o.w 寬,刀尖朝 +y */
    blade: (len, w, m, o) => { o = o || {}; const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(-w / 2, len * 0.8); sh.lineTo(0, len); sh.lineTo(w / 2, len * 0.8); sh.lineTo(w / 2, 0); sh.lineTo(-w / 2, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: o.th || w * 0.12, bevelEnabled: true, bevelThickness: w * 0.05, bevelSize: w * 0.12, bevelSegments: 1 }); g.translate(0, 0, -(o.th || w * 0.12) / 2); return new THREE.Mesh(g, m); },
    /* 鐮刀刃:彎月形 */
    scythe: (r, m) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r, 0, Math.PI * 0.75, false); sh.absarc(r * 0.2, -r * 0.15, r * 0.88, Math.PI * 0.72, 0.05, true); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.04, bevelSegments: 1, curveSegments: 20 }); return new THREE.Mesh(g, m); },
    rod: (len, r, m) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), m); return q; },
    ball: (r, m) => new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m),
    box: (x, y, z, m) => new THREE.Mesh(new THREE.BoxGeometry(x, y, z), m),
    cone: (r, h, m, seg) => new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 12), m),
    cup: (r, h, m) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.45, h, 22, 1, true), m); b.position.y = h * 0.5; g.add(b); const st = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.12, r * 0.12, h * 0.6, 8), m); st.position.y = -h * 0.3; g.add(st); const ft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.6, h * 0.08, 20), m); ft.position.y = -h * 0.6; g.add(ft); return g; },
    /* 戰車:車廂 + 兩輪,車頭朝 +z */
    chariot: (mb, mw) => { const g = new THREE.Group(); const box = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.8, 18, 1, true, -Math.PI / 2, Math.PI), mb); box.position.y = 0.75; g.add(box); const floor = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.9), mb); floor.position.set(0, 0.38, -0.3); g.add(floor); const wh = [-1, 1].map(sd => { const w = new THREE.Group(); w.add(new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.08, 8, 28), mw)); for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, 0.05), mw); sp.rotation.z = i * Math.PI / 6; w.add(sp); } w.position.set(sd * 0.95, 0.62, -0.2); w.rotation.y = Math.PI / 2; g.add(w); return w; }); g.userData.wheels = wh; return g; }
  };
})();
