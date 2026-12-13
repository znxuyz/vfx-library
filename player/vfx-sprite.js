/*!
 * vfx-sprite.js: plays vfx-library sprite sheets on a 2D canvas.
 * No dependencies. Load it with a plain <script> tag; it defines window.VFX.
 *
 *   const lib = await VFX.load("library/manifest.json", { quality: "full" });
 *   const fx = lib.spawn("fire_burst", { x: 200, y: 160, scale: 1 });
 *   function tick(dtSeconds) { lib.update(dtSeconds); lib.draw(ctx); }
 *
 * quality: "full" (sheets/*.webp), "half" (sheets/half/*.webp, for slow
 * tablets and Chromebooks) or "png" (lossless).
 */
(function (root) {
  "use strict";

  function loadImage(src) {
    return new Promise(function (ok, fail) {
      var im = new Image();
      im.decoding = "async";
      im.onload = function () { ok(im); };
      im.onerror = function () { fail(new Error("vfx: cannot load " + src)); };
      im.src = src;
    });
  }

  function Sheet(meta, img, half) {
    this.meta = meta;
    this.img = img;
    this.k = half ? 0.5 : 1; // source pixels per frame pixel
  }

  Sheet.prototype.drawFrame = function (ctx, i, x, y, o) {
    var m = this.meta, k = this.k;
    var fw = m.frameWidth, fh = m.frameHeight;
    i = Math.max(0, Math.min(m.frames - 1, i | 0));
    var sx = (i % m.cols) * fw * k, sy = Math.floor(i / m.cols) * fh * k;
    var s = o.scale == null ? 1 : o.scale;
    var sxs = s * (o.flipX ? -1 : 1), sys = s * (o.scaleY == null ? 1 : o.scaleY);
    var ax = m.anchor[0] * fw, ay = m.anchor[1] * fh;
    ctx.save();
    ctx.translate(x, y);
    if (o.rotation) ctx.rotate(o.rotation);
    ctx.scale(sxs, sys);
    if (o.alpha != null) ctx.globalAlpha *= o.alpha;
    if (o.blend) ctx.globalCompositeOperation = o.blend; // e.g. "lighter" on dark maps
    ctx.drawImage(this.img, sx, sy, fw * k, fh * k, -ax, -ay, fw, fh);
    ctx.restore();
  };

  function Effect(sheet, o) {
    this.sheet = sheet;
    this.x = o.x || 0;
    this.y = o.y || 0;
    this.opts = o;
    this.speed = o.speed == null ? 1 : o.speed;
    this.loop = o.loop == null ? sheet.meta.loop : o.loop;
    this.t = 0;
    this.done = false;
    this.onEnd = o.onEnd || null;
  }

  Effect.prototype.frame = function () {
    var m = this.sheet.meta;
    var f = Math.floor(this.t * m.fps);
    return this.loop ? f % m.frames : Math.min(f, m.frames - 1);
  };

  Effect.prototype.update = function (dt) {
    if (this.done) return;
    this.t += dt * this.speed;
    var m = this.sheet.meta;
    if (!this.loop && this.t * m.fps >= m.frames) {
      this.done = true;
      if (this.onEnd) this.onEnd(this);
    }
  };

  Effect.prototype.draw = function (ctx) {
    if (!this.done) this.sheet.drawFrame(ctx, this.frame(), this.x, this.y, this.opts);
  };

  Effect.prototype.stop = function () { this.done = true; };

  function Library(manifest, base, quality) {
    this.manifest = manifest;
    this.base = base;
    this.quality = quality;
    this.byId = {};
    for (var i = 0; i < manifest.effects.length; i++) this.byId[manifest.effects[i].id] = manifest.effects[i];
    this.sheets = {};
    this.live = [];
  }

  Library.prototype.preload = function (ids) {
    var self = this;
    return Promise.all(ids.map(function (id) { return self.sheet(id); }));
  };

  Library.prototype.sheet = function (id) {
    var self = this;
    if (this.sheets[id]) return this.sheets[id];
    var m = this.byId[id];
    if (!m) return Promise.reject(new Error("vfx: unknown effect " + id));
    var half = this.quality === "half";
    var file = half ? m.imageHalf : this.quality === "png" ? m.imagePng : m.image;
    this.sheets[id] = loadImage(this.base + file).then(function (img) { return new Sheet(m, img, half); });
    return this.sheets[id];
  };

  /** Start an effect. Returns a promise of the Effect (already in the play list). */
  Library.prototype.spawn = function (id, o) {
    var self = this;
    o = o || {};
    return this.sheet(id).then(function (sh) {
      var e = new Effect(sh, o);
      self.live.push(e);
      return e;
    });
  };

  Library.prototype.update = function (dt) {
    for (var i = 0; i < this.live.length; i++) this.live[i].update(dt);
    this.live = this.live.filter(function (e) { return !e.done; });
  };

  Library.prototype.draw = function (ctx) {
    for (var i = 0; i < this.live.length; i++) this.live[i].draw(ctx);
  };

  function load(manifestUrl, o) {
    o = o || {};
    var base = manifestUrl.replace(/[^/]*$/, "");
    return fetch(manifestUrl).then(function (r) { return r.json(); }).then(function (m) {
      return new Library(m, base, o.quality || "full");
    });
  }

  /** Build a library from a manifest object you already have (no fetch). */
  function fromManifest(manifest, base, o) {
    return new Library(manifest, base || "", (o && o.quality) || "full");
  }

  root.VFX = { load: load, fromManifest: fromManifest, Sheet: Sheet, Effect: Effect, Library: Library };
})(typeof window !== "undefined" ? window : globalThis);
