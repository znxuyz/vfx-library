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
 *
 * spawn options: x, y, scale, scaleY, flipX, rotation, alpha, blend, speed,
 * loop, onEnd, and look: { hue (degrees), sat (1 = as is), light (1 = as is) }
 * to recolour an effect, e.g. a blue fire with { hue: 180 }.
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

  /** Recolour an image: hue rotation (degrees), saturation and brightness factors.
   *  Returns a canvas; works the same in every browser (no ctx.filter). */
  function recolor(img, look) {
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    var cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    var cx = cv.getContext("2d");
    cx.drawImage(img, 0, 0);
    var d = cx.getImageData(0, 0, w, h), p = d.data;
    var a = (look.hue || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    var sat = look.sat == null ? 1 : look.sat, li = look.light == null ? 1 : look.light;
    // hue rotation matrix (as in SVG feColorMatrix hueRotate)
    var m = [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
      0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283,
      0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072];
    for (var i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      var r = p[i], g = p[i + 1], b = p[i + 2];
      var R = m[0] * r + m[1] * g + m[2] * b, G = m[3] * r + m[4] * g + m[5] * b, B = m[6] * r + m[7] * g + m[8] * b;
      var L = 0.2126 * R + 0.7152 * G + 0.0722 * B;
      p[i] = (L + (R - L) * sat) * li;
      p[i + 1] = (L + (G - L) * sat) * li;
      p[i + 2] = (L + (B - L) * sat) * li;
    }
    cx.putImageData(d, 0, 0);
    return cv;
  }

  function lookKey(look) {
    if (!look) return "";
    var h = Math.round(look.hue || 0), s = look.sat == null ? 1 : +look.sat, l = look.light == null ? 1 : +look.light;
    if (!h && s === 1 && l === 1) return "";
    return h + "/" + s.toFixed(2) + "/" + l.toFixed(2);
  }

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

  /** The same sheet recoloured with look { hue, sat, light }; cached per look. */
  Library.prototype.sheetLook = function (id, look) {
    var k = lookKey(look);
    if (!k) return this.sheet(id);
    var key = id + "@" + k;
    if (this.sheets[key]) return this.sheets[key];
    this.sheets[key] = this.sheet(id).then(function (sh) { return new Sheet(sh.meta, recolor(sh.img, look), sh.k !== 1); });
    return this.sheets[key];
  };

  /** Start an effect. Returns a promise of the Effect (already in the play list). */
  Library.prototype.spawn = function (id, o) {
    var self = this;
    o = o || {};
    return this.sheetLook(id, o.look).then(function (sh) {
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

  root.VFX = { load: load, fromManifest: fromManifest, recolor: recolor, Sheet: Sheet, Effect: Effect, Library: Library };
})(typeof window !== "undefined" ? window : globalThis);
