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
  function colour(h, tint) {
    var c = hex(h);
    if (tint) {
      var t = hex(tint[0]), m = tint[1];
      c = [c[0] * (1 - m) + t[0] * m, c[1] * (1 - m) + t[1] * m, c[2] * (1 - m) + t[2] * m];
    }
    return "rgb(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + ")";
  }

  /** Draw one pose. w from world(); o = { tint: ["#hex", mix], alpha } */
  Rig.prototype.drawPose = function (ctx, w, o) {
    o = o || {};
    var d = this.data, ol = d.outline == null ? 2.5 : d.outline, oc = d.outlineColor || "#1b1730";
    ctx.save();
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (var i = 0; i < this.parts.length; i++) {
      var p = this.parts[i], b = p.bone;
      var fill = colour(p.fill, o.tint), line = colour(p.line || oc, o.tint);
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
    this.ghosts = [];
    this.play(o.anim || Object.keys(rig.anims)[0]);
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
    return this;
  };

  Player.prototype.progress = function () {
    return Math.min(1, this.t * this.a.fps / Math.max(1, this.a.loop ? this.a.frames : this.a.frames - 1));
  };

  Player.prototype.update = function (dt) {
    if (this.done) return;
    this.t += dt * this.speed;
    var a = this.a, u = this.t * a.fps / (a.loop ? a.frames : Math.max(1, a.frames - 1));
    var evs = a.events || [];
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i], key = (a.loop ? Math.floor(u) : 0) + ":" + i;
      var when = e.frame != null ? e.frame / (a.loop ? a.frames : Math.max(1, a.frames - 1)) : e.t;
      if (a.loop) when += Math.floor(u);
      if (u >= when && !this.fired[key]) {
        this.fired[key] = true;
        if (this.fx) this.fx.spawn(e.fx, { x: this.x, y: this.y, scale: this.scale, flipX: this.flipX, speed: this.speed });
        if (this.onEvent) this.onEvent(e);
      }
    }
    if (!a.loop && u >= 1) {
      this.done = true;
      if (this.onEnd) { var f = this.onEnd; this.onEnd = null; f(this); }
    }
  };

  Player.prototype.pose = function (t) {
    var fr = this.rig.data.frame;
    var u = t == null ? this.progress() : t;
    if (this.a.loop && t == null) u = this.t * this.a.fps / this.a.frames;
    var s = this.rig.sample(this.anim, u);
    return this.rig.world(s, [0, 0]);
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
        if (tg > 0.1 && p < 0.75) at(this.pose(tg), { tint: ["#7fd0ff", 0.75], alpha: 0.62 * (1 - k / 4.5) });
      }
    }
    at(this.pose());
  };

  Rig.prototype.player = function (o) { return new Player(this, o); };

  function load(url) {
    return fetch(url).then(function (r) { return r.json(); }).then(function (d) { return new Rig(d); });
  }

  var api = { Rig: Rig, Player: Player, load: load, ease: ease };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.VFXRig = api;
})(typeof self !== "undefined" ? self : this);
