/* vfx-rig.js — plays "vfx-rig/1" bone rigs from vfx-library on a 2D canvas.
 *
 *   const rig  = await VFXRig.load("library/rigs/hero.json");
 *   const hero = rig.player({ x: 200, y: 300, scale: 1, flipX: false, fx: lib }); // lib from VFX.load
 *   hero.play("combo3", { onEnd: () => hero.play("idle") });
 *   function tick(dt) { hero.update(dt); lib.update(dt); hero.draw(ctx); lib.draw(ctx); }
 *
 * Coordinates in the rig file are pixels, y down, angles in degrees
 * (positive = clockwise on screen). Each animation is a list of keys
 * {t (0..1), pose {bone: relative angle}, root [dx, dy], ease}. Events
 * {fx, t} spawn a sheet from the library at the character's position: the
 * rig's slash sheets share its frame and anchor, so they line up with the
 * sword when spawned at the same x, y and scale.
 * Skills (classes.json) add cues: { fx, frame, at, dx, dy, scale, ... } and
 * optional screen cues { screen: "shake" | "flash" | "slow", frame, dur, ... }.
 * Cue extras: count + every (repeat every N frames), jitter (px) + jscale
 * (random spread), alpha, blend, grow, alphaTo, spin, rot, off (muted), and
 * travel.arc (height of a curved flight). The page calls player.update(dt),
 * feeds lib.update() the time it returns, and may use player.shake() and
 * player.drawScreen() for camera shake and flashes.
 * No dependencies; works in browsers and in Node (for tests).
 */
(function (root) {
  "use strict";

  function ease(u, kind) {
    u = Math.min(1, Math.max(0, u));
    switch (kind) {
      case "linear": return u;
      case "out": return 1 - Math.pow(1 - u, 3);
      case "in": return u * u * u;
      case "hold": return u < 1 ? 0 : 1;
      default: return u * u * (3 - 2 * u); // "inout"
    }
  }

  function Rig(data) {
    if (data.format !== "vfx-rig/1") throw new Error("vfx-rig: unknown format " + data.format);
    this.data = data;
    this.bones = data.bones;
    this.anims = data.anims;
    this.parts = data.parts.slice().sort(function (a, b) { return a.z - b.z; });
  }

  Rig.prototype._key = function (k) {
    var pose = {};
    for (var i = 0; i < this.bones.length; i++) pose[this.bones[i].name] = this.bones[i].angle;
    var p = k.pose || {};
    for (var n in p) pose[n] = p[n];
    var r = k.root || [0, 0];
    return { pose: pose, root: [r[0], r[1]] };
  };

  /** t in 0..1 along the animation -> { pose, root } */
  Rig.prototype.sample = function (anim, t) {
    var a = this.anims[anim];
    if (!a) throw new Error("vfx-rig: no animation " + anim);
    var keys = a.keys;
    if (a.loop) t = t - Math.floor(t);
    if (t <= keys[0].t) return this._key(keys[0]);
    for (var i = 1; i < keys.length; i++) {
      var k0 = keys[i - 1], k1 = keys[i];
      if (t <= k1.t) {
        var u = ease((t - k0.t) / Math.max(k1.t - k0.t, 1e-6), k1.ease || "inout");
        var a0 = this._key(k0), a1 = this._key(k1), pose = {};
        for (var n in a0.pose) pose[n] = a0.pose[n] + (a1.pose[n] - a0.pose[n]) * u;
        return { pose: pose, root: [a0.root[0] + (a1.root[0] - a0.root[0]) * u, a0.root[1] + (a1.root[1] - a0.root[1]) * u] };
      }
    }
    return this._key(keys[keys.length - 1]);
  };

  /** forward kinematics -> { bone: [x, y, angleDeg] } relative to origin [ox, oy] */
  Rig.prototype.world = function (s, origin) {
    var out = {}, ox = origin ? origin[0] : 0, oy = origin ? origin[1] : 0;
    for (var i = 0; i < this.bones.length; i++) {
      var b = this.bones[i];
      var a = s.pose[b.name] == null ? b.angle : s.pose[b.name];
      if (b.parent == null) { out[b.name] = [ox + s.root[0] + b.x, oy + s.root[1] + b.y, a]; continue; }
      var p = out[b.parent], r = p[2] * Math.PI / 180, ca = Math.cos(r), sa = Math.sin(r);
      out[b.name] = [p[0] + b.x * ca - b.y * sa, p[1] + b.x * sa + b.y * ca, p[2] + a];
    }
    return out;
  };

  function point(w, bone, lx, ly) {
    var q = w[bone], r = q[2] * Math.PI / 180;
    return [q[0] + lx * Math.cos(r) - ly * Math.sin(r), q[1] + lx * Math.sin(r) + ly * Math.cos(r)];
  }
  Rig.point = point;

  function hex(h) {
    h = h.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function colour(h, tint, map) {
    if (map) { var k = h.toLowerCase(); if (map[k]) h = map[k]; }
    var c = hex(h);
    if (tint) {
      var t = hex(tint[0]), m = tint[1];
      c = [c[0] * (1 - m) + t[0] * m, c[1] * (1 - m) + t[1] * m, c[2] * (1 - m) + t[2] * m];
    }
    return "rgb(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + ")";
  }

  /** Draw one pose. w from world(); o = { tint: ["#hex", mix], alpha, colors: { "#old": "#new" } } */
  Rig.prototype.drawPose = function (ctx, w, o) {
    o = o || {};
    var d = this.data, ol = d.outline == null ? 2.5 : d.outline, oc = d.outlineColor || "#1b1730";
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (var i = 0; i < this.parts.length; i++) {
      var p = this.parts[i], b = p.bone;
      var fill = colour(p.fill, o.tint, o.colors), line = colour(p.line || oc, o.tint, o.colors);
      var out = p.outline == null ? ol : p.outline;
      if (p.shape === "capsule") {
        var A = point(w, b, p.a[0], p.a[1]), B = point(w, b, p.b[0], p.b[1]);
        var layers = out > 0 ? [[p.r + out, line], [p.r, fill]] : [[p.r, fill]];
        for (var j = 0; j < layers.length; j++) {
          ctx.strokeStyle = layers[j][1];
          ctx.lineWidth = layers[j][0] * 2;
          ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0] + 0.01, B[1]); ctx.stroke();
        }
      } else if (p.shape === "circle" || p.shape === "ellipse") {
        var C = point(w, b, p.at[0], p.at[1]);
        var rx = p.rx == null ? p.r : p.rx, ry = p.ry == null ? p.r : p.ry;
        var ring = out > 0 ? [[out, line], [0, fill]] : [[0, fill]];
        for (var k = 0; k < ring.length; k++) {
          ctx.fillStyle = ring[k][1];
          ctx.beginPath(); ctx.ellipse(C[0], C[1], rx + ring[k][0], ry + ring[k][0], 0, 0, Math.PI * 2); ctx.fill();
        }
      } else if (p.shape === "poly") {
        ctx.beginPath();
        for (var m = 0; m < p.pts.length; m++) {
          var q = point(w, b, p.pts[m][0], p.pts[m][1]);
          if (m === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1]);
        }
        ctx.closePath();
        if (out > 0) { ctx.strokeStyle = line; ctx.lineWidth = out * 2; ctx.stroke(); }
        ctx.fillStyle = fill; ctx.fill();
      }
    }
    ctx.restore();
  };

  /** A character on screen: plays animations and fires their events. */
  function Player(rig, o) {
    o = o || {};
    this.rig = rig;
    this.x = o.x || 0;
    this.y = o.y || 0; // feet / anchor point on screen
    this.scale = o.scale == null ? 1 : o.scale;
    this.flipX = !!o.flipX;
    this.fx = o.fx || null; // a VFX Library, for events
    this.speed = 1;
    this.colors = o.colors || null; // { "#oldhex": "#newhex" }, e.g. from rig.recolorMap(palette)
    this.target = o.target || { dx: 230, height: 60 };
    this.tip = o.tip || [60, 0];
    this.tracked = [];
    this.screens = [];
    this.sk = null;
    this.play(o.anim || Object.keys(rig.anims)[0]);
  }

  // repeatable pseudo-random numbers, so a skill looks the same every time it plays
  function rnd(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  /** cues with count/every expanded into single cues; muted (off) cues dropped */
  function expand(cues) {
    var out = [];
    for (var i = 0; i < cues.length; i++) {
      var c = cues[i];
      if (!c || c.off) continue;
      var n = Math.max(1, Math.min(50, c.count | 0));
      for (var k = 0; k < n; k++) {
        var q = {};
        for (var key in c) q[key] = c[key];
        q.frame = (c.frame || 0) + k * (c.every == null ? 4 : c.every);
        q._r = [rnd(i * 31 + k * 7 + 1), rnd(i * 31 + k * 7 + 2), rnd(i * 31 + k * 7 + 3)];
        out.push(q);
      }
    }
    return out;
  }

  Player.prototype.play = function (anim, o) {
    o = o || {};
    this.anim = anim;
    this.a = this.rig.anims[anim];
    this.t = 0;
    this.fired = {};
    this.onEnd = o.onEnd || null;
    this.onEvent = o.onEvent || null;
    this.trail = o.afterimages || 0; // number of ghost copies, e.g. 3 for a dash
    this.done = false;
    if (o.cues) this._skill(o.cues, o.screen);
    return this;
  };

  // a skill's cues run on their own clock, so they keep firing after the animation returns to idle
  Player.prototype._skill = function (cues, screen) {
    var sc = [];
    for (var i = 0; screen && i < screen.length; i++) if (screen[i] && !screen[i].off) sc.push(screen[i]);
    this.sk = { cues: expand(cues || []), screen: sc, fired: {}, sfired: {}, clock: 0, fps: this.a.fps || 30 };
    this.screens = [];
  };

  /** Play a skill from classes.json: its animation plus its effects and screen cues. */
  Player.prototype.cast = function (skill, o) {
    o = o || {};
    this.play(skill.anim, { onEnd: o.onEnd, onEvent: o.onEvent, afterimages: skill.afterimages || 0 });
    this._skill(skill.fx || [], skill.screen || []);
    return this;
  };

  /** Seconds since the last cast (0 when no skill is running). */
  Player.prototype.skillTime = function () { return this.sk ? this.sk.clock : 0; };

  /** Current time factor from "slow" screen cues (1 = normal). */
  Player.prototype.timeScale = function () {
    var k = 1;
    for (var i = 0; i < this.screens.length; i++) {
      var s = this.screens[i];
      if (s.screen !== "slow") continue;
      var u = s.age / Math.max(0.01, s.dur || 0.3), f = s.factor == null ? 0.3 : s.factor;
      k *= f + (1 - f) * Math.max(0, (u - 0.7) / 0.3);
    }
    return Math.max(0.05, k);
  };

  /** Camera offset in screen px from "shake" screen cues. */
  Player.prototype.shake = function () {
    var x = 0, y = 0;
    for (var i = 0; i < this.screens.length; i++) {
      var s = this.screens[i];
      if (s.screen !== "shake") continue;
      var p = (s.power == null ? 6 : s.power) * this.scale * (1 - s.age / Math.max(0.01, s.dur || 0.4));
      x += p * Math.sin(s.age * 93 + i * 1.7);
      y += p * 0.7 * Math.cos(s.age * 71 + i * 2.3);
    }
    return [x, y];
  };

  /** Draw "flash" screen cues over a w x h canvas. */
  Player.prototype.drawScreen = function (ctx, w, h) {
    for (var i = 0; i < this.screens.length; i++) {
      var s = this.screens[i];
      if (s.screen !== "flash") continue;
      var a = (s.alpha == null ? 0.5 : s.alpha) * (1 - s.age / Math.max(0.01, s.dur || 0.2));
      if (a <= 0) continue;
      ctx.save();
      ctx.globalAlpha *= a;
      ctx.fillStyle = s.color || "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
  };

  /** A named point in rig px relative to the feet, +x = facing direction. */
  Player.prototype.point = function (name, w) {
    w = w || this.pose();
    var tg = this.target, px = (w.pelvis || w.root)[0];
    switch (name) {
      case "tip": return point(w, "sword", this.tip[0], this.tip[1]);
      case "tip_ground": return [point(w, "sword", this.tip[0], this.tip[1])[0], 0];
      case "self": return [px, -(this.rig.data.center || 62)];
      case "self_ground": return [px, 0];
      case "target_ground": return [tg.dx, 0];
      default: return [tg.dx, -tg.height];
    }
  };

  Player.prototype.toScreen = function (p) {
    return [this.x + p[0] * this.scale * (this.flipX ? -1 : 1), this.y + p[1] * this.scale];
  };

  // effect angle for a direction on screen, matching how a flipped sheet is mirrored
  Player.prototype._dirRot = function (dx, dy) {
    return this.flipX ? -Math.atan2(dy, -dx) : Math.atan2(dy, dx);
  };

  // spawn options shared by cues and hits; at = screen position
  Player.prototype._opts = function (c, at, r) {
    r = r || [0.5, 0.5, 0.5];
    var f = this.flipX ? -1 : 1;
    var sc = (c.scale == null ? 1 : c.scale) * this.scale * (1 + (r[2] * 2 - 1) * (c.jscale || 0));
    return { x: at[0], y: at[1], scale: sc, scaleY: c.scaleY, flipX: this.flipX, alpha: c.alpha, blend: c.blend,
      speed: (c.speed || 1) * this.speed, look: c.look, grow: c.grow, alphaTo: c.alphaTo,
      spin: c.spin ? c.spin * f : 0, rot: c.rot ? c.rot * f : 0, life: c.dur || undefined,
      loop: c.dur ? true : undefined };
  };

  Player.prototype._start = function (id, o, tr) {
    var e = this.fx.spawnSync ? this.fx.spawnSync(id, o) : null;
    if (e) { tr.e = e; return; }
    this.fx.spawn(id, o).then(function (e) { tr.e = e; if (tr.dead) e.stop(); }, function () { tr.dead = true; });
  };

  Player.prototype._spawnCue = function (c, w, from) {
    if (!this.fx) return;
    var r = c._r || [0.5, 0.5, 0.5], j = c.jitter || 0;
    var p = from || this.point(c.at || "target", w);
    var at = this.toScreen([p[0] + (c.dx || 0) + (r[0] * 2 - 1) * j, p[1] + (c.dy || 0) + (r[1] * 2 - 1) * j]);
    var o = this._opts(c, at, r);
    var tr = { cue: c, age: 0 };
    if (c.travel) {
      var tp = this.point(c.travel.to || "target", w);
      var to = this.toScreen([tp[0] + (c.travel.dx || 0), tp[1] + (c.travel.dy || 0)]);
      var dist = Math.hypot(to[0] - at[0], to[1] - at[1]);
      tr.from = at; tr.to = to; tr.time = Math.max(0.08, dist / ((c.travel.speed || 600) * this.scale));
      tr.arc = (c.travel.arc || 0) * this.scale;
      o.loop = true; o.life = tr.time;
      o.rotation = this._dirRot(to[0] - at[0], to[1] - at[1] - tr.arc * 4);
    }
    this.tracked.push(tr);
    this._start(c.fx, o, tr);
  };

  Player.prototype._updateTracked = function (dt) {
    var keep = [];
    for (var i = 0; i < this.tracked.length; i++) {
      var tr = this.tracked[i], c = tr.cue;
      tr.age += dt;
      if (tr.from) {
        var u = Math.min(1, tr.age / tr.time);
        if (tr.e) {
          tr.e.x = tr.from[0] + (tr.to[0] - tr.from[0]) * u;
          tr.e.y = tr.from[1] + (tr.to[1] - tr.from[1]) * u - tr.arc * 4 * u * (1 - u);
          if (tr.arc) tr.e.opts.rotation = this._dirRot(tr.to[0] - tr.from[0], tr.to[1] - tr.from[1] - tr.arc * 4 * (1 - 2 * u));
        }
        if (u >= 1) {
          if (tr.e) tr.e.stop(); else tr.dead = true;
          if (c.hit && !c.hit.off) {
            var h = c.hit, pos = h.at && h.at !== "target" ? null : [tr.to[0], tr.to[1]];
            if (pos) this._spawnScreen(h, pos); else this._spawnCue(h, this.pose());
          }
          continue;
        }
      } else if (c.dur) {
        var fade = 0.3, left = c.dur - tr.age;
        if (tr.e) tr.e.opts.alpha = (c.alpha == null ? 1 : c.alpha) * Math.max(0, Math.min(1, left / fade));
        if (left <= 0) { if (tr.e) tr.e.stop(); else tr.dead = true; continue; }
      } else if (tr.e && tr.e.done) continue;
      else if (tr.age > 10) continue;
      keep.push(tr);
    }
    this.tracked = keep;
  };

  Player.prototype._spawnScreen = function (c, pos) {
    if (!this.fx) return;
    var dir = this.flipX ? -1 : 1;
    var o = this._opts(c, [pos[0] + (c.dx || 0) * this.scale * dir, pos[1] + (c.dy || 0) * this.scale]);
    var tr = { cue: { dur: c.dur, alpha: c.alpha }, age: 0 };
    if (c.dur) this.tracked.push(tr);
    this._start(c.fx, o, tr);
  };

  /** Stop every effect this character started. */
  Player.prototype.clearFx = function () {
    for (var i = 0; i < this.tracked.length; i++) { var tr = this.tracked[i]; if (tr.e) tr.e.stop(); else tr.dead = true; }
    this.tracked = [];
    this.screens = [];
    this.sk = null;
  };

  Player.prototype.progress = function () {
    return Math.min(1, this.t * this.a.fps / Math.max(1, this.a.loop ? this.a.frames : this.a.frames - 1));
  };

  /** Advance by dt seconds. Returns the time the effects library should advance by. */
  Player.prototype.update = function (dt) {
    var live = [];
    for (var q = 0; q < this.screens.length; q++) {
      var sc = this.screens[q];
      sc.age += dt;
      if (sc.age < (sc.dur || 0.3)) live.push(sc);
    }
    this.screens = live;
    var e = dt * this.speed * this.timeScale();
    this._updateTracked(e);
    if (this.sk) {
      var sk = this.sk, fr = (sk.clock += e) * sk.fps, w = null;
      for (var j = 0; j < sk.cues.length; j++) {
        if (!sk.fired[j] && fr >= (sk.cues[j].frame || 0)) {
          sk.fired[j] = true;
          w = w || this.pose();
          this._spawnCue(sk.cues[j], w);
        }
      }
      for (var m = 0; m < sk.screen.length; m++) {
        var s = sk.screen[m];
        if (!sk.sfired[m] && fr >= (s.frame || 0)) {
          sk.sfired[m] = true;
          var c = { age: 0 };
          for (var k in s) c[k] = s[k];
          this.screens.push(c);
        }
      }
    }
    if (this.done) return e;
    this.t += e;
    var a = this.a, u = this.t * a.fps / (a.loop ? a.frames : Math.max(1, a.frames - 1));
    var evs = a.events || [];
    for (var i = 0; i < evs.length; i++) {
      var ev = evs[i], key = (a.loop ? Math.floor(u) : 0) + ":" + i;
      var when = ev.frame != null ? ev.frame / (a.loop ? a.frames : Math.max(1, a.frames - 1)) : ev.t;
      if (a.loop) when += Math.floor(u);
      if (u >= when && !this.fired[key]) {
        this.fired[key] = true;
        if (this.fx) this.fx.spawn(ev.fx, { x: this.x, y: this.y, scale: this.scale, flipX: this.flipX, speed: this.speed });
        if (this.onEvent) this.onEvent(ev);
      }
    }
    if (!a.loop && u >= 1) {
      this.done = true;
      if (this.onEnd) { var f = this.onEnd; this.onEnd = null; f(this); }
    }
    return e;
  };

  Player.prototype.pose = function (t) {
    var fr = this.rig.data.frame;
    var u = t == null ? this.progress() : t;
    if (this.a.loop && t == null) u = this.t * this.a.fps / this.a.frames;
    var s = this.rig.sample(this.anim, u);
    return this.rig.world(s, [0, 0]);
  };

  /** Draw the current animation at progress u (0..1), e.g. for onion skins. */
  Player.prototype.drawAt = function (ctx, u, o) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(this.scale * (this.flipX ? -1 : 1), this.scale);
    this.rig.drawPose(ctx, this.pose(u), o);
    ctx.restore();
  };

  Player.prototype.draw = function (ctx) {
    var self = this;
    function at(w, o) {
      ctx.save();
      ctx.translate(self.x, self.y);
      ctx.scale(self.scale * (self.flipX ? -1 : 1), self.scale);
      self.rig.drawPose(ctx, w, o);
      ctx.restore();
    }
    if (this.trail) {
      var p = this.progress();
      for (var k = this.trail; k >= 1; k--) {
        var tg = p - k * 0.04;
        if (tg > 0.1 && p < 0.75) at(this.pose(tg), { tint: ["#7fd0ff", 0.75], alpha: 0.62 * (1 - k / 4.5), colors: this.colors });
      }
    }
    at(this.pose(), { colors: this.colors });
  };

  Rig.prototype.player = function (o) { return new Player(this, o); };

  /** palette edits { key: "#new" } -> colour map for Player.colors */
  Rig.prototype.recolorMap = function (edits) {
    var pal = this.data.palette || {}, map = {};
    for (var k in edits) if (pal[k] && edits[k]) map[pal[k].color.toLowerCase()] = edits[k];
    return map;
  };

  /** Load classes.json and every rig it names. -> { doc, rigs: { id: Rig } } */
  function loadClasses(url) {
    var base = url.replace(/[^/]*$/, "");
    // library/rigs.json holds every rig in one file (tools/bundle.sh makes it); fall back to one file per rig.
    var all = fetch(base + "rigs.json").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    return Promise.all([fetch(url).then(function (r) { return r.json(); }), all]).then(function (x) {
      var doc = x[0], pack = x[1];
      return Promise.all(doc.classes.map(function (c) {
        return pack && pack[c.rig] ? Promise.resolve(new Rig(pack[c.rig])) : load(base + c.rig);
      })).then(function (rs) {
        var rigs = {};
        doc.classes.forEach(function (c, i) { rigs[c.id] = rs[i]; });
        return { doc: doc, rigs: rigs };
      });
    });
  }

  function load(url) {
    return fetch(url).then(function (r) { return r.json(); }).then(function (d) { return new Rig(d); });
  }

  var api = { Rig: Rig, Player: Player, load: load, loadClasses: loadClasses, ease: ease };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.VFXRig = api;
})(typeof self !== "undefined" ? self : this);
