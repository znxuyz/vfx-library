/*!
 * arena3d.js: plays one vfx-library effect in a small 3D dungeon room, the way the game shows it:
 * a hero casts, three monsters take the hit, damage numbers float up.
 * Needs window.THREE (r128 or later UMD build). Arena3D.create(canvas, { speed: () => 1 }) → { play(meta, sheet), replay(), pause(b) }.
 * sheet is a vfx-sprite.js Sheet (sheet.img is the picture, sheet.meta the manifest entry).
 */
(function (root) {
  "use strict";
  var THREE = root.THREE;

  /* ── how an effect is placed, read from its manifest entry ── */
  /* 00GameDevs 的飛彈圖畫成朝右飛:照鏡頭看到的飛行方向轉,跟遊戲裡一樣 */
  function scrRot(C, ax, az, bx, bz) {
    var p = new THREE.Vector3(ax, 1.1, az).project(C), q = new THREE.Vector3(bx, 1.1, bz).project(C);
    return Math.atan2(q.y - p.y, (q.x - p.x) * (C.aspect || 1));
  }
  function has(m, words) { var t = (m.tags || []).join(" ") + " " + (m.name || ""); return words.some(function (w) { return t.indexOf(w) >= 0; }); }
  function modeOf(m) {
    var asp = m.frameWidth / m.frameHeight;
    if (m.billboard) return has(m, ["護盾", "結界", "治療", "回復", "聖遺物", "復甦"]) ? "self" : "target";
    if (m.category === "projectile" || has(m, ["投射物", "飛行道具", "子彈"])) return "shot";
    if (asp >= 2.2 || has(m, ["光束", "直線", "鎖鏈", "連線"])) return "line";
    if (m.category === "support" || has(m, ["護盾", "治療", "回復", "增益", "輔助", "防禦", "光環"])) return "self";
    if (m.category === "status" || has(m, ["狀態", "暈眩"])) return "status";
    if (m.category === "circle" || has(m, ["俯視", "地面", "法陣", "陷阱", "平貼"])) return "ground";
    if (m.category === "impact" || has(m, ["命中", "斬擊"])) return "each";
    return "target";
  }

  /* ── little canvas textures ── */
  function cnv(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function floorTex() {
    var c = cnv(512, 512), g = c.getContext("2d"), n = 4, s = 512 / n, r = 7;
    g.fillStyle = "#1c1826"; g.fillRect(0, 0, 512, 512);
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var v = 44 + ((x * 37 + y * 61) % 17), off = (y % 2) * s / 2;
      g.fillStyle = "rgb(" + (v - 8) + "," + (v - 12) + "," + (v + 2) + ")";
      g.fillRect(x * s + 3 + (off % s), y * s + 3, s - 6, s - 6);
      if (off) { g.fillRect(-s / 2 + 3, y * s + 3, s - 6, s - 6); }
      for (var k = 0; k < 18; k++) {
        g.fillStyle = "rgba(" + (k % 2 ? "255,255,255,0.035" : "0,0,0,0.08") + ")";
        g.fillRect(x * s + 6 + ((k * 53 + x * 13) % (s - 20)), y * s + 6 + ((k * 31 + y * 19) % (s - 20)), r + (k % 5) * 3, r);
      }
    }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 3); t.generateMipmaps = true; t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    return t;
  }
  function glowTex(stops) {
    var c = cnv(64, 64), g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); });
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  function textSprite(txt, color) {
    var c = cnv(256, 96), g = c.getContext("2d");
    g.font = "900 64px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.lineWidth = 10; g.strokeStyle = "rgba(20,10,30,0.9)"; g.strokeText(txt, 128, 50);
    g.fillStyle = color; g.fillText(txt, 128, 50);
    var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false }));
    s.scale.set(1.3, 0.49, 1); s.renderOrder = 20; return s;
  }

  /* ── characters (low-poly, flat shaded) ── */
  function mat(c, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, metalness: 0.05, flatShading: true }, o || {})); }
  function hero() {
    var g = new THREE.Group(), robe = mat(0x3d63c9), trim = mat(0xf0c860, { metalness: 0.4, roughness: 0.4 }), skin = mat(0xf3c9a4);
    var body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.44, 0.9, 8), robe); body.position.y = 0.55; g.add(body);
    var belt = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.08, 8), trim); belt.position.y = 0.62; g.add(belt);
    var head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), skin); head.position.y = 1.2; g.add(head);
    var hood = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.5, 8), robe); hood.position.set(0, 1.43, -0.02); hood.rotation.x = -0.15; g.add(hood);
    [-0.09, 0.09].forEach(function (x) { var e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), mat(0x1a1424)); e.position.set(x, 1.22, 0.21); g.add(e); });
    var cape = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.9), mat(0x8a2f4e, { side: THREE.DoubleSide })); cape.position.set(0, 0.62, -0.3); cape.rotation.x = 0.18; g.add(cape);
    var arm = new THREE.Group(); arm.position.set(0.34, 0.85, 0.05); g.add(arm);
    var staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 6), mat(0x7a5232)); staff.position.y = 0.1; arm.add(staff);
    var orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), mat(0x9fe8ff, { emissive: 0x58c8ff, emissiveIntensity: 1.2 })); orb.position.y = 0.9; arm.add(orb);
    var glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex([[0, "rgba(160,230,255,1)"], [1, "rgba(160,230,255,0)"]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.set(0.8, 0.8, 1); orb.add(glow);
    g.userData = { arm: arm, orb: orb, glow: glow, body: body };
    return g;
  }
  var FOES = [
    { c: 0x5ccf6a, eye: 0x10220f, kind: "slime" },
    { c: 0xd8504a, eye: 0x2a0a08, kind: "imp" },
    { c: 0x9a7ae0, eye: 0x1a1030, kind: "ghost" }
  ];
  function foe(d) {
    var g = new THREE.Group(), m = mat(d.c, { emissive: 0xffffff, emissiveIntensity: 0 }), body;
    if (d.kind === "slime") { body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), m); body.scale.set(1, 0.72, 1); body.position.y = 0.36; }
    else if (d.kind === "imp") {
      body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), m); body.position.y = 0.55;
      [-1, 1].forEach(function (s) { var h = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 6), mat(0xf2e6c8)); h.position.set(0.2 * s, 0.36, 0); h.rotation.z = -0.4 * s; body.add(h); });
    } else { body = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.1, 10, 1, true), m); body.position.y = 0.7; body.rotation.x = Math.PI;
      var top = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m); top.position.y = -0.55; top.rotation.x = Math.PI; body.add(top); }
    g.add(body);
    var ey = d.kind === "slime" ? 0.42 : d.kind === "imp" ? 0.6 : 1.12;
    [-0.14, 0.14].forEach(function (x) {
      var w = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), mat(0xffffff, { flatShading: false })); w.position.set(x, ey, 0.38); g.add(w);
      var p = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 4), mat(d.eye)); p.position.set(x - 0.02, ey, 0.45); g.add(p);
    });
    /* hp bar: a sprite, so it always faces the camera */
    var bc = cnv(128, 20), bt = new THREE.CanvasTexture(bc); bt.encoding = THREE.sRGBEncoding;
    var bar = new THREE.Sprite(new THREE.SpriteMaterial({ map: bt, transparent: true, depthTest: false, depthWrite: false }));
    bar.position.y = d.kind === "ghost" ? 1.7 : 1.3; bar.scale.set(0.95, 0.15, 1); bar.renderOrder = 15; g.add(bar);
    g.userData = { body: body, mat: m, bar: bar, bc: bc, bt: bt, hpShown: -1, hp: 1, flash: 0, kick: 0, kx: 0, kz: 0, by: body.position.y, home: null };
    return g;
  }

  function buildRoom(S) {
    S.add(new THREE.HemisphereLight(0x8f9cff, 0x1a1024, 0.55));
    var sun = new THREE.DirectionalLight(0xffe6c8, 0.55); sun.position.set(-4, 10, 6); S.add(sun);

    var floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 12), new THREE.MeshStandardMaterial({ map: floorTex(), roughness: 0.92 }));
    floor.rotation.x = -Math.PI / 2; S.add(floor);
    /* back wall, pillars, torches */
    var stone = mat(0x2a2436, { flatShading: true });
    var wall = new THREE.Mesh(new THREE.BoxGeometry(16, 2.4, 0.6), stone); wall.position.set(0, 1.2, -4.4); S.add(wall);
    var torches = [];
    [-5.6, -1.9, 1.9, 5.6].forEach(function (x, i) {
      var p = new THREE.Mesh(new THREE.BoxGeometry(0.7, 3, 0.7), mat(0x3a3348)); p.position.set(x, 1.5, -3.9); S.add(p);
      var cap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.9), mat(0x463e56)); cap.position.set(x, 3.05, -3.9); S.add(cap);
      if (i === 0 || i === 3) return;
      var fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex([[0, "rgba(255,240,180,1)"], [0.35, "rgba(255,150,40,0.85)"], [1, "rgba(255,80,0,0)"]]), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      fl.position.set(x, 2.3, -3.45); fl.scale.set(0.7, 0.9, 1); S.add(fl);
      var L = new THREE.PointLight(0xff9a40, 2.2, 11, 2); L.position.set(x, 2.3, -3.2); S.add(L);
      torches.push({ fl: fl, L: L, ph: i * 1.7 });
    });
    var shadowTex = glowTex([[0, "rgba(0,0,0,0.55)"], [1, "rgba(0,0,0,0)"]]);
    function blob(o, r) { var s = new THREE.Mesh(new THREE.PlaneGeometry(r, r), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = 0.02; o.add(s); }

    var H = hero(); H.position.set(-3.4, 0, 1.0); blob(H, 1.2); S.add(H);
    var FS = FOES.map(function (d, i) { var f = foe(d); var p = [[2.0, -0.5], [3.3, 0.9], [1.7, 1.9]][i]; f.position.set(p[0], 0, p[1]); f.userData.home = p; blob(f, 1.1); S.add(f); return f; });
    function center() { var x = 0, z = 0; FS.forEach(function (f) { x += f.position.x; z += f.position.z; }); return { x: x / FS.length, z: z / FS.length }; }
    var aim = center(); H.rotation.y = Math.atan2(aim.x - H.position.x, aim.z - H.position.z);
    return { H: H, FS: FS, torches: torches, center: center };
  }

  function create(canvas, opt) {
    opt = opt || {};
    if (!THREE) throw new Error("arena3d: THREE missing");
    var dpr = Math.min(root.devicePixelRatio || 1, 2);
    var R = new THREE.WebGLRenderer({ canvas: canvas, antialias: dpr < 2, alpha: false, powerPreference: "high-performance" });
    R.setPixelRatio(dpr); R.outputEncoding = THREE.sRGBEncoding; R.setClearColor(0x0d0a16, 1);
    var S = new THREE.Scene(); S.fog = new THREE.Fog(0x0d0a16, 14, 26);
    var C = new THREE.PerspectiveCamera(40, 4 / 3, 0.1, 60);
    C.position.set(0, 9.2, 7.2); C.lookAt(0, 0, 0.5);

    var RM = buildRoom(S), H = RM.H, FS = RM.FS, torches = RM.torches, center = RM.center;

    /* ── effect instances ── */
    var live = [], nums = [], cur = null, curSheet = null, curMode = "target", t = 0, cycle = 2.6, hits = [], paused = false;
    function texFor(sheet) {
      var tx = new THREE.Texture(sheet.img); tx.needsUpdate = true; tx.encoding = THREE.sRGBEncoding;
      tx.minFilter = THREE.LinearFilter; tx.generateMipmaps = false;
      tx.repeat.set(1 / sheet.meta.cols, 1 / sheet.meta.rows); return tx;
    }
    function setFrame(tx, m, i) {
      i = Math.max(0, Math.min(m.frames - 1, i | 0));
      tx.offset.set((i % m.cols) / m.cols, 1 - (Math.floor(i / m.cols) + 1) / m.rows);
    }
    function clearLive() { live.forEach(function (o) { S.remove(o.obj); o.tex.dispose(); o.obj.material.dispose(); if (o.obj.geometry && o.geo) o.obj.geometry.dispose(); }); live = []; }
    function spawn(kind, x, y, z, size, o) {
      var m = cur, tx = texFor(curSheet), asp = m.frameWidth / m.frameHeight, obj, geo = false;
      var blend = m.blend === "add" || (o && o.add) ? THREE.AdditiveBlending : THREE.NormalBlending;
      if (kind === "bill") {
        obj = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, blending: blend }));
        var an = m.anchor || [0.5, 0.5]; obj.center.set(an[0], 1 - an[1]);
        obj.scale.set(size * asp, size, 1);
      } else {
        obj = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, blending: blend, side: THREE.DoubleSide }));
        obj.rotation.x = -Math.PI / 2; geo = true;
        if (o && o.len) { obj.scale.set(o.len, o.len / asp, 1); obj.rotation.z = o.rot || 0; }
        else obj.scale.set(size * asp, size, 1);
      }
      obj.position.set(x, y, z); obj.renderOrder = 5; S.add(obj);
      var it = Object.assign({ obj: obj, tex: tx, geo: geo, t0: t, life: o && o.life || dur(), from: null, to: null, travel: 0 }, o || {});
      setFrame(tx, m, 0); live.push(it); return it;
    }
    function dur() { var m = cur; return m.loop ? 2.2 : m.frames / m.fps; }
    function hit(f, amt, col) {
      var u = f.userData; if (!u) return;
      u.flash = 1; u.kick = 1;
      var dx = f.position.x - H.position.x, dz = f.position.z - H.position.z, L = Math.hypot(dx, dz) || 1; u.kx = dx / L; u.kz = dz / L;
      u.hp = Math.max(0.05, u.hp - amt);
      var s = textSprite(String(Math.round(amt * 260)), col || "#ffe066"); s.position.set(f.position.x + (Math.random() - 0.5) * 0.4, 1.6, f.position.z); S.add(s);
      nums.push({ s: s, t: 0, vy: 1.4 });
    }
    function heal(amt) { var s = textSprite("+" + amt, "#7dffa8"); s.position.set(H.position.x, 1.9, H.position.z); S.add(s); nums.push({ s: s, t: 0, vy: 1.2 }); }

    /* the cast: plan what spawns when, for this effect's mode */
    function start() {
      clearLive(); hits = [];
      if (!cur || !curSheet) return;
      t = 0;
      FS.forEach(function (f) { if (f.userData.hp < 0.3) f.userData.hp = 1; });
      var m = cur, D = dur(), c = center(), mode = curMode, big = m.category === "ultimate" || has(m, ["大招", "終極"]);
      var hx = H.position.x, hz = H.position.z, ang = Math.atan2(c.x - hx, c.z - hz);
      var base = m.billboard ? 3.4 : big ? 5.2 : 3.2;
      var go = 0.32;   // wind-up before the effect appears
      if (mode === "self") {
        hits.push({ at: go, fn: function () { spawn("bill", hx, 0.9, hz, 2.6, { life: D }); if (has(m, ["治療", "回復", "復甦"])) heal(24); } });
      } else if (mode === "shot") {
        var fly = 0.5;
        FS.forEach(function (f, i) { hits.push({ at: go + i * 0.12, fn: function () {
          var it = spawn("bill", hx, 1.1, hz, 1.4, { life: fly, loopFrames: true });
          it.from = { x: hx, z: hz }; it.to = f; it.travel = fly;
          if (/^gd_/.test(m.id || "")) it.obj.material.rotation = scrRot(C, hx, hz, f.position ? f.position.x : f.x, f.position ? f.position.z : f.z);
          hits.push({ at: t + fly, fn: function () { hit(f, 0.2); } });
        } }); });
      } else if (mode === "line") {
        var L = Math.hypot(c.x - hx, c.z - hz) + 0.8, mx = (hx + c.x) / 2, mz = (hz + c.z) / 2;
        hits.push({ at: go, fn: function () { spawn("flat", mx, 0.5, mz, 0, { len: L, rot: ang - Math.PI / 2, life: D }); } });
        FS.forEach(function (f, i) { hits.push({ at: go + D * 0.3 + i * 0.05, fn: function () { hit(f, 0.18); } }); });
      } else if (mode === "ground") {
        hits.push({ at: go, fn: function () { spawn("flat", c.x, 0.05, c.z, big ? 5.4 : 4.2, { life: D }); } });
        for (var k = 0; k < 3; k++) (function (k) { hits.push({ at: go + 0.35 + k * Math.max(0.4, D / 4), fn: function () { FS.forEach(function (f) { hit(f, 0.08, "#ffd2a0"); }); } }); })(k);
      } else if (mode === "status") {
        FS.forEach(function (f, i) { hits.push({ at: go + i * 0.1, fn: function () { spawn("bill", f.position.x, 1.5, f.position.z, 1.4, { life: D, follow: f }); hit(f, 0.06, "#c8b8ff"); } }); });
      } else if (mode === "each") {
        FS.forEach(function (f, i) { hits.push({ at: go + i * 0.16, fn: function () { spawn("bill", f.position.x, 0.7, f.position.z, 2, { life: D, follow: f }); hit(f, 0.15); } }); });
      } else {
        var sz = base, y0 = m.billboard ? sz * 0.42 : sz * 0.4;
        hits.push({ at: go, fn: function () { spawn("bill", c.x, y0, c.z, sz, { life: D }); } });
        FS.forEach(function (f, i) { hits.push({ at: go + Math.max(0.15, D * 0.35) + i * 0.06, fn: function () { hit(f, big ? 0.3 : 0.18); } }); });
      }
      cycle = Math.max(2.4, go + D + 0.9);
    }

    var last = 0, vis = true;
    function tick(now) {
      requestAnimationFrame(tick);
      if (!vis || paused || document.hidden) { last = now; return; }
      var dt = Math.max(0, Math.min(0.05, (now - (last || now)) / 1000)); last = now;
      var sp = opt.speed ? opt.speed() : 1; dt *= sp;
      t += dt;
      if (cur && t > cycle) start();
      for (var i = hits.length - 1; i >= 0; i--) if (t >= hits[i].at) { var h = hits[i]; hits.splice(i, 1); h.fn(); }
      /* effects */
      for (var j = live.length - 1; j >= 0; j--) {
        var it = live[j], a = t - it.t0, m = cur;
        if (a > it.life) { S.remove(it.obj); it.tex.dispose(); it.obj.material.dispose(); if (it.geo) it.obj.geometry.dispose(); live.splice(j, 1); continue; }
        var fi = m.loop || it.loopFrames ? Math.floor(a * m.fps) % m.frames : Math.floor(a * m.fps);
        setFrame(it.tex, m, fi);
        if (m.loop && !it.loopFrames) it.obj.material.opacity = Math.min(1, (it.life - a) / 0.3);
        if (it.travel && it.to) { var k = Math.min(1, a / it.travel); it.obj.position.x = it.from.x + (it.to.position.x - it.from.x) * k; it.obj.position.z = it.from.z + (it.to.position.z - it.from.z) * k; }
        if (it.follow) { it.obj.position.x = it.follow.position.x; it.obj.position.z = it.follow.position.z; }
      }
      /* hero: idle bob, cast swing in the wind-up */
      var u = H.userData, cs = t < 0.32 ? Math.sin(t / 0.32 * Math.PI) : 0;
      u.arm.rotation.x = -cs * 1.4; u.arm.rotation.z = -0.15 - cs * 0.2;
      H.position.y = Math.abs(Math.sin(now / 420)) * 0.04 + cs * 0.12;
      u.glow.material.opacity = 0.5 + cs * 0.5; u.glow.scale.setScalar(0.8 + cs * 1.4);
      /* foes */
      FS.forEach(function (f, n) {
        var q = f.userData;
        q.flash = Math.max(0, q.flash - dt * 4); q.mat.emissiveIntensity = q.flash * 0.9;
        q.kick = Math.max(0, q.kick - dt * 3);
        var push = Math.sin(q.kick * Math.PI) * 0.35;
        f.position.x = q.home[0] + q.kx * push; f.position.z = q.home[1] + q.kz * push;
        var sq = 1 + Math.sin(now / 300 + n * 2) * 0.04 - q.flash * 0.18;
        q.body.scale.y = (q.body.userData.sy || (q.body.userData.sy = q.body.scale.y)) * sq;
        q.body.position.y = q.by + (n === 2 ? Math.sin(now / 500) * 0.12 : 0);
        if (Math.abs(q.hpShown - q.hp) > 0.004) {
          q.hpShown += (q.hp - q.hpShown) * (q.hpShown < 0 ? 1 : Math.min(1, dt * 10));
          if (q.hpShown < 0) q.hpShown = q.hp;
          var bg2 = q.bc.getContext("2d"); bg2.clearRect(0, 0, 128, 20);
          bg2.fillStyle = "rgba(16,8,24,0.9)"; bg2.fillRect(0, 0, 128, 20);
          bg2.fillStyle = "#ffd75a"; bg2.fillRect(3, 3, 122 * Math.max(q.hp, q.hpShown), 14);
          bg2.fillStyle = "#ff4d5e"; bg2.fillRect(3, 3, 122 * q.hp, 14);
          q.bt.needsUpdate = true;
        }
        f.rotation.y = Math.atan2(H.position.x - f.position.x, H.position.z - f.position.z) * 0.6;
      });
      for (var w = nums.length - 1; w >= 0; w--) {
        var nn = nums[w]; nn.t += dt; nn.s.position.y += nn.vy * dt; nn.vy *= 0.94;
        nn.s.material.opacity = Math.max(0, 1 - Math.max(0, nn.t - 0.5) / 0.5);
        if (nn.t > 1) { S.remove(nn.s); nn.s.material.map.dispose(); nn.s.material.dispose(); nums.splice(w, 1); }
      }
      torches.forEach(function (o) { var f = 0.85 + Math.sin(now / 90 + o.ph) * 0.08 + Math.sin(now / 37 + o.ph) * 0.05; o.L.intensity = 1.4 * f; o.fl.scale.set(0.7 * f, 0.9 * f, 1); });
      R.render(S, C);
    }
    function size() {
      var w = canvas.clientWidth || 800, h = canvas.clientHeight || 600;
      R.setSize(w, h, false); C.aspect = w / h;
      C.fov = w / h < 1.1 ? 52 : 40; C.updateProjectionMatrix();
    }
    size();
    if (root.ResizeObserver) { var ro = new ResizeObserver(size); ro.observe(canvas); }
    if (root.IntersectionObserver) { var io = new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }); io.observe(canvas); }
    requestAnimationFrame(tick);

    return {
      play: function (meta, sheet) { cur = meta; curSheet = sheet; curMode = modeOf(meta); start(); },
      replay: function () { start(); },
      pause: function (b) { paused = !!b; },
      mode: function () { return curMode; },
      _tick: function (ms, steps) { for (var i = 0; i < (steps || 1); i++) tick(ms + i * 16.7); },
      _r: R, _live: function () { return live; }, _dbg: function () { return { t: t, live: live.map(function (o) { return [o.obj.type, o.obj.position.toArray().map(function (v) { return +v.toFixed(2); }), o.obj.scale.toArray(), o.tex.offset.toArray(), o.obj.material.opacity]; }), hits: hits.length }; }
    };
  }


  /* ── tiles: one shared WebGL canvas draws every small tile in turn (iPads allow few WebGL canvases) ──
     T = Arena3D.tiles(); T.draw(ctx2d, w, h, meta, sheet, t) renders that effect at cycle time t and copies it into the tile */
  function tiles() {
    if (!THREE) throw new Error("arena3d: THREE missing");
    var cv = document.createElement("canvas"), PX = 256;
    cv.width = PX; cv.height = PX;
    var R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: "low-power" });
    R.setPixelRatio(1); R.setSize(PX, PX, false); R.outputEncoding = THREE.sRGBEncoding; R.setClearColor(0x0d0a16, 1);
    var S = new THREE.Scene(); S.fog = new THREE.Fog(0x0d0a16, 12, 22);
    var C = new THREE.PerspectiveCamera(56, 1, 0.1, 60);
    C.position.set(0, 6.4, 7.4); C.lookAt(0, 0.4, 0.05);
    var RM = buildRoom(S), H = RM.H, FS = RM.FS, c0 = RM.center();
    RM.torches.forEach(function (o) { o.L.intensity = 1.9; });
    var texs = [], slots = [];
    function texFor(sheet) {
      for (var i = 0; i < texs.length; i++) if (texs[i].sheet === sheet) { var hit = texs.splice(i, 1)[0]; texs.push(hit); return hit.tex; }
      var tx = new THREE.Texture(sheet.img); tx.needsUpdate = true; tx.encoding = THREE.sRGBEncoding;
      tx.minFilter = THREE.LinearFilter; tx.generateMipmaps = false;
      tx.repeat.set(1 / sheet.meta.cols, 1 / sheet.meta.rows);
      texs.push({ sheet: sheet, tex: tx });
      if (texs.length > 18) texs.shift().tex.dispose();   // keep GPU memory small
      return tx;
    }
    var bill = [0, 1, 2].map(function () { var o = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); o.visible = false; o.renderOrder = 5; S.add(o); return o; });
    var flat = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    flat.rotation.order = "YXZ"; flat.visible = false; flat.renderOrder = 5; S.add(flat);
    function setMat(o, tx, add) {
      var mm = o.material;
      if (mm.map !== tx || mm._add !== add) { mm.map = tx; mm.blending = add ? THREE.AdditiveBlending : THREE.NormalBlending; mm._add = add; mm.needsUpdate = true; }
      mm.opacity = 1;
    }
    function pose(t, hitAt) {
      var cs = t < 0.32 ? Math.sin(t / 0.32 * Math.PI) : 0, u = H.userData;
      u.arm.rotation.x = -cs * 1.4; u.arm.rotation.z = -0.15 - cs * 0.2; H.position.y = cs * 0.12;
      u.glow.material.opacity = 0.5 + cs * 0.5; u.glow.scale.setScalar(0.8 + cs * 1.4);
      FS.forEach(function (f, n) {
        var q = f.userData, a = hitAt == null ? -1 : t - hitAt - n * 0.06, fl = a >= 0 && a < 0.35 ? 1 - a / 0.35 : 0;
        q.mat.emissiveIntensity = fl * 0.9;
        var push = a >= 0 && a < 0.33 ? Math.sin(a / 0.33 * Math.PI) * 0.3 : 0;
        var dx = f.position.x - H.position.x, dz = f.position.z - H.position.z, L = Math.hypot(dx, dz) || 1;
        f.position.x = q.home[0] + dx / L * push; f.position.z = q.home[1] + dz / L * push;
        q.bar.visible = false;
      });
    }
    return {
      /* t is seconds since this tile's cast began; returns how long one cast takes, so the caller can loop it */
      draw: function (ctx, w, h, meta, sheet, t) {
        var m = meta, mode = modeOf(m), tx = texFor(sheet), add = m.blend === "add";
        var D = m.loop ? 2.2 : m.frames / m.fps, go = 0.32, cyc = Math.max(2.4, go + D + 0.8);
        t = t % cyc;
        var a = t - go, fi = a < 0 || a > D ? -1 : (m.loop ? Math.floor(a * m.fps) % m.frames : Math.min(m.frames - 1, Math.floor(a * m.fps)));
        var asp = m.frameWidth / m.frameHeight, big = m.category === "ultimate" || has(m, ["大招", "終極"]);
        bill.forEach(function (o) { o.visible = false; }); flat.visible = false;
        var hx = H.position.x, hz = H.position.z, hitAt = null;
        if (fi >= 0) {
          tx.offset.set((fi % m.cols) / m.cols, 1 - (Math.floor(fi / m.cols) + 1) / m.rows);
          var put = function (o, x, y, z, sz) { sz *= 1.15; setMat(o, tx, add); var an = m.anchor || [0.5, 0.5]; o.center.set(an[0], 1 - an[1]); o.scale.set(sz * asp, sz, 1); o.position.set(x, y, z); o.material.rotation = 0; o.visible = true; };
          if (mode === "self") put(bill[0], hx, 0.9, hz, 2.6);
          else if (mode === "shot") {
            FS.forEach(function (f, i) { var k = Math.min(1, Math.max(0, (a - i * 0.12) / 0.5)); if (a - i * 0.12 < 0) return;
              put(bill[i], hx + (f.userData.home[0] - hx) * k, 1.1, hz + (f.userData.home[1] - hz) * k, 1.4);
              bill[i].material.rotation = /^gd_/.test(m.id || "") ? scrRot(C, hx, hz, f.userData.home[0], f.userData.home[1]) : 0; });
            hitAt = go + 0.5;
          } else if (mode === "line" || mode === "ground") {
            setMat(flat, tx, add); flat.visible = true;
            if (mode === "line") {
              var L = Math.hypot(c0.x - hx, c0.z - hz) + 0.8;
              flat.position.set((hx + c0.x) / 2, 0.5, (hz + c0.z) / 2); flat.rotation.set(-Math.PI / 2, Math.atan2(c0.x - hx, c0.z - hz) - Math.PI / 2, 0, "YXZ");
              flat.scale.set(L, L / asp, 1); hitAt = go + D * 0.3;
            } else {
              var gs = big ? 5.4 : 4.2; flat.position.set(c0.x, 0.05, c0.z); flat.rotation.set(-Math.PI / 2, 0, 0, "YXZ"); flat.scale.set(gs * asp, gs, 1); hitAt = go + 0.35;
            }
          } else if (mode === "status" || mode === "each") {
            FS.forEach(function (f, i) { put(bill[i], f.userData.home[0], mode === "status" ? 1.5 : 0.7, f.userData.home[1], mode === "status" ? 1.4 : 2); });
            hitAt = go;
          } else {
            var sz = m.billboard ? 3.4 : big ? 5.2 : 3.2;
            put(bill[0], c0.x, m.billboard ? sz * 0.42 : sz * 0.4, c0.z, sz); hitAt = go + Math.max(0.15, D * 0.35);
          }
        } else if (a > D) hitAt = mode === "self" ? null : go + Math.max(0.15, D * 0.35);
        pose(t, hitAt);
        R.render(S, C);
        ctx.drawImage(cv, 0, 0, PX, PX, 0, 0, w, h);
        return cyc;
      }
    };
  }

  root.Arena3D = { create: create, tiles: tiles, modeOf: modeOf };
})(typeof window !== "undefined" ? window : this);
