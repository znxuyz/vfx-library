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
 * tier: "high" | "mid" | "low" picks the quality (unless you give one), how many
 * effects may play at once, and how much of the live look extras (trail, sparks,
 * mirror) to draw; lib.setTier(t) changes it later.
 *
 * spawn options: x, y, scale, scaleY, flipX, rotation, alpha, blend, speed,
 * loop, onEnd, and look, which changes how the effect itself looks:
 *   baked once per look (cached): hue (degrees), sat, light, contrast
 *   (1 = as is), tint: ["#dark", "#mid", "#light"] + tintMix (0..1) to repaint
 *   it with a new colour ramp, glow (0..2) for an extra soft halo;
 *   drawn live: trail (afterimages) + trailGap (frames), mirror ("x", "y" or
 *   a number of radial copies), from / to (play only part, 0..1), and
 *   sparks: { n, color, size, speed, spread } for extra glowing particles.
 * Over the effect's life (one play, or `life` seconds for loops):
 * grow (scale at the end, 1 = same), alphaTo (alpha at the end), spin
 * (degrees per second) and rot (a fixed turn in degrees).
 */
(function (root) {
  "use strict";

  // one image; a failed load is tried again twice (slow or busy hosts drop some requests)
  function loadImage(src, tries) {
    tries = tries == null ? 2 : tries;
    return new Promise(function (ok, fail) {
      var im = new Image();
      im.decoding = "async";
      im.onload = function () { ok(im); };
      im.onerror = function () {
        if (tries > 0) setTimeout(function () { loadImage(src, tries - 1).then(ok, fail); }, 700);
        else fail(new Error("vfx: cannot load " + src));
      };
      im.src = src;
    });
  }

  // a sheet that is one part of a bigger picture (meta.crop = [x, y, w, h] in that picture's pixels):
  // copy that part out once, so drawing, recolouring and exporting work the same as for any other sheet
  function cropImg(img, c) {
    if (!c || typeof document === "undefined") return img;
    var w = img.naturalWidth || img.width, k = c[0] + c[2] <= w ? 1 : w / (c[0] + c[2]);
    var cv = document.createElement("canvas");
    cv.width = Math.round(c[2] * k); cv.height = Math.round(c[3] * k);
    cv.getContext("2d").drawImage(img, c[0] * k, c[1] * k, c[2] * k, c[3] * k, 0, 0, cv.width, cv.height);
    return cv;
  }

  // two sheets that sit side by side in one picture (left half starts at 0, right half at x0): one sheet whose every
  // frame shows the two versions next to each other (variant.side = x0), for 改前 / 改後 comparisons
  function sideBySide(img, m, x0) {
    if (typeof document === "undefined") return img;
    var fw = m.frameWidth, fh = m.frameHeight, c = m.cols, cv = document.createElement("canvas");
    cv.width = fw * 2 * c; cv.height = fh * m.rows;
    var g = cv.getContext("2d");
    for (var i = 0; i < m.frames; i++) {
      var sx = (i % c) * fw, sy = Math.floor(i / c) * fh, dx = (i % c) * fw * 2;
      g.drawImage(img, sx, sy, fw, fh, dx, sy, fw, fh);
      g.drawImage(img, x0 + sx, sy, fw, fh, dx + fw, sy, fw, fh);
    }
    return cv;
  }

  function Sheet(meta, img, half) {
    this.meta = meta;
    this.img = img;
    // source pixels per frame pixel: read from the picture itself, so a half-size sheet works whatever it was loaded as
    var full = meta.cols * meta.frameWidth, w = img && (img.naturalWidth || img.width);
    this.k = w && full ? Math.round((w / full) * 100) / 100 : (half ? 0.5 : 1);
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
    var L = o.look || {}, n = sheet.meta.frames;
    this.f0 = Math.max(0, Math.min(n - 1, Math.floor((L.from || 0) * n)));
    this.f1 = Math.max(this.f0 + 1, Math.min(n, Math.ceil((L.to == null ? 1 : L.to) * n)));
    this.x = o.x || 0;
    this.y = o.y || 0;
    this.opts = o;
    this.speed = o.speed == null ? 1 : o.speed;
    this.loop = o.loop == null ? sheet.meta.loop : o.loop;
    this.t = 0;
    this.done = false;
    this.onEnd = o.onEnd || null;
  }

  Effect.prototype.frame = function (back) {
    var m = this.sheet.meta, N = this.f1 - this.f0;
    var f = Math.floor(this.t * m.fps) - (back || 0);
    if (this.loop) return this.f0 + (((f % N) + N) % N);
    return f < 0 ? -1 : this.f0 + Math.min(f, N - 1);
  };

  Effect.prototype.update = function (dt) {
    if (this.done) return;
    this.t += dt * this.speed;
    var m = this.sheet.meta;
    if (!this.loop && this.t * m.fps >= this.f1 - this.f0) {
      this.done = true;
      if (this.onEnd) this.onEnd(this);
    }
  };

  /** 0..1 through the effect's life: one play, or opts.life seconds (0 if a loop has no life). */
  Effect.prototype.life = function () {
    var m = this.sheet.meta, L = this.opts.life || (this.loop ? 0 : (this.f1 - this.f0) / m.fps);
    return L ? Math.min(1, this.t / L) : 0;
  };

  Effect.prototype.draw = function (ctx) {
    if (this.done) return;
    var o = this.opts;
    if (o.grow != null || o.alphaTo != null || o.spin || o.rot) {
      var u = this.life(), q = {};
      for (var k in o) q[k] = o[k];
      if (o.grow != null) q.scale = (o.scale == null ? 1 : o.scale) * (1 + (o.grow - 1) * u);
      if (o.alphaTo != null) q.alpha = (o.alpha == null ? 1 : o.alpha) * (1 + (o.alphaTo - 1) * u);
      q.rotation = (o.rotation || 0) + ((o.rot || 0) + (o.spin || 0) * this.t) * Math.PI / 180;
      o = q;
    }
    drawLooked(ctx, this.sheet, this, this.x, this.y, o);
  };

  // copies for look.mirror: "x", "y" or a number of radial copies
  function mirrors(o) {
    var M = o.look && o.look.mirror;
    if (!M) return [o];
    var out = [o], q;
    if (M === "x" || M === "y") {
      q = {}; for (var k in o) q[k] = o[k];
      if (M === "x") q.flipX = !o.flipX; else q.scaleY = -(o.scaleY == null ? 1 : o.scaleY);
      out.push(q);
      return out;
    }
    var n = Math.max(1, Math.min(12, M | 0));
    for (var i = 1; i < n; i++) {
      q = {}; for (var k2 in o) q[k2] = o[k2];
      q.rotation = (o.rotation || 0) + i * 2 * Math.PI / n;
      out.push(q);
    }
    return out;
  }

  function rnd(seed) { var x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }

  /** Extra glowing particles around the anchor (look.sparks). */
  // one soft round spark per colour, drawn once and reused (a gradient per spark per frame was the slow part)
  var sparkCache = {};
  function sparkImg(col) {
    if (sparkCache[col]) return sparkCache[col];
    if (typeof document === "undefined" || !document.createElement) return null;
    try {
      var c = document.createElement("canvas"); c.width = c.height = 64;
      var g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.25, hexA(col, 1)); gr.addColorStop(1, hexA(col, 0));
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
      return (sparkCache[col] = c);
    } catch (e) { return null; }
  }

  function drawSparks(ctx, x, y, o, t, life) {
    var S = o.look.sparks, n = Math.min(80, S.n || 12), sc = Math.abs(o.scale == null ? 1 : o.scale);
    var col = S.color || "#ffe08a", size = (S.size || 4) * sc, speed = (S.speed || 160) * sc, spread = (S.spread || 360) * Math.PI / 180;
    var span = life || 1, base = (o.rotation || 0) - Math.PI / 2, img = sparkImg(col), a0 = ctx.globalAlpha * (o.alpha == null ? 1 : o.alpha);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = col;
    for (var i = 0; i < n; i++) {
      var born = rnd(i + 1) * span * 0.7, lt = 0.35 + rnd(i + 7) * 0.5, age = (t - born) / lt;
      if (age < 0 || age > 1) continue;
      var a = base + (rnd(i + 3) - 0.5) * spread, v = speed * (0.5 + rnd(i + 5));
      var d = v * lt * (1 - Math.pow(1 - age, 2)), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      var r = size * (0.6 + rnd(i + 9) * 0.8) * (1 - age * 0.7), al = 1 - age;
      ctx.globalAlpha = a0 * al;
      if (img) ctx.drawImage(img, px - r * 3, py - r * 3, r * 6, r * 6);
      else { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha = a0 * al * 0.8; ctx.lineWidth = r * 0.8;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - Math.cos(a) * r * 4, py - Math.sin(a) * r * 4); ctx.stroke();
    }
    ctx.restore();
  }

  function hexA(h, a) {
    var v = parseInt(h.slice(1), 16);
    return "rgba(" + (v >> 16 & 255) + "," + (v >> 8 & 255) + "," + (v & 255) + "," + Math.max(0, a).toFixed(3) + ")";
  }

  /* Quality tiers (low / mid / high). Each says which sheets to load, how many effects may play at once,
     and how much of the drawn-live look extras to keep: trail copies, spark count (share) and mirror copies.
     Measured with tools/perf-2d.mjs; see README. */
  var TIERS = {
    high: { quality: "full", maxLive: 96, trail: 8, sparks: 1, mirror: true, maxSheets: 48 },
    mid:  { quality: "half", maxLive: 48, trail: 3, sparks: 0.5, mirror: true, maxSheets: 64 },
    low:  { quality: "half", maxLive: 24, trail: 0, sparks: 0, mirror: false, maxSheets: 32 }
  };

  /** Draw an effect's current frame with look.trail, look.mirror and look.sparks. */
  function drawLooked(ctx, sheet, e, x, y, o) {
    var T = (e && e.tier) || TIERS.high, L = o.look || {};
    var list = T.mirror ? mirrors(o) : [o], tr = Math.min(T.trail, L.trail | 0), gap = Math.max(1, L.trailGap || 2);
    for (var k = tr; k >= 1; k--) {
      var fb = e.frame(k * gap);
      if (fb < 0) continue;
      for (var j = 0; j < list.length; j++) {
        var q = {}; for (var kk in list[j]) q[kk] = list[j][kk];
        q.alpha = (q.alpha == null ? 1 : q.alpha) * 0.55 * (1 - k / (tr + 1));
        sheet.drawFrame(ctx, fb, x, y, q);
      }
    }
    var f = e.frame();
    for (var i = 0; i < list.length; i++) sheet.drawFrame(ctx, f, x, y, list[i]);
    if (L.sparks && L.sparks.n && T.sparks > 0) {
      var so = o;
      if (T.sparks < 1) { so = {}; for (var sk in o) so[sk] = o[sk]; so.look = {}; for (var lk in L) so.look[lk] = L[lk];
        so.look.sparks = {}; for (var pk in L.sparks) so.look.sparks[pk] = L.sparks[pk]; so.look.sparks.n = Math.max(1, Math.round(L.sparks.n * T.sparks)); }
      drawSparks(ctx, x, y, so, e.t, e.loop ? (e.opts.life || 1) : (e.f1 - e.f0) / sheet.meta.fps);
    }
  }

  Effect.prototype.stop = function () { this.done = true; };

  /** Recolour an image: hue rotation (degrees), saturation and brightness factors.
   *  Returns a canvas; works the same in every browser (no ctx.filter). */
  function hex3(h) { var v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; }

  function recolor(img, look, cell) {
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    var cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    var cx = cv.getContext("2d");
    cx.drawImage(img, 0, 0);
    var d = cx.getImageData(0, 0, w, h), p = d.data;
    var a = (look.hue || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    var sat = look.sat == null ? 1 : look.sat, li = look.light == null ? 1 : look.light;
    var con = look.contrast == null ? 1 : look.contrast;
    var T = look.tint && look.tintMix ? look.tint.map(hex3) : null, tm = look.tintMix || 0;
    // hue rotation matrix (as in SVG feColorMatrix hueRotate)
    var m = [0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
      0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.140, 0.072 - c * 0.072 - s * 0.283,
      0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072];
    for (var i = 0; i < p.length; i += 4) {
      if (!p[i + 3]) continue;
      var r = p[i], g = p[i + 1], b = p[i + 2];
      var R = m[0] * r + m[1] * g + m[2] * b, G = m[3] * r + m[4] * g + m[5] * b, B = m[6] * r + m[7] * g + m[8] * b;
      var L = 0.2126 * R + 0.7152 * G + 0.0722 * B;
      R = (L + (R - L) * sat) * li; G = (L + (G - L) * sat) * li; B = (L + (B - L) * sat) * li;
      if (con !== 1) { R = 128 + (R - 128) * con; G = 128 + (G - 128) * con; B = 128 + (B - 128) * con; }
      if (T) {
        var u = Math.pow(Math.max(0, Math.min(1, (0.2126 * R + 0.7152 * G + 0.0722 * B) / 255)), 1.6), A0, A1, v;
        if (u < 0.5) { A0 = T[0]; A1 = T[1]; v = u * 2; } else { A0 = T[1]; A1 = T[2]; v = u * 2 - 1; }
        R += (A0[0] + (A1[0] - A0[0]) * v - R) * tm;
        G += (A0[1] + (A1[1] - A0[1]) * v - G) * tm;
        B += (A0[2] + (A1[2] - A0[2]) * v - B) * tm;
      }
      p[i] = R; p[i + 1] = G; p[i + 2] = B;
    }
    if (look.glow && cell) addGlow(p, w, h, cell[0], cell[1], look.glow);
    cx.putImageData(d, 0, 0);
    return cv;
  }

  // soft halo per frame cell: blur a quarter-size copy of each cell and add it back
  function addGlow(p, w, h, cw, ch, amt) {
    var k = 4, sw = Math.max(1, Math.round(cw / k)), shh = Math.max(1, Math.round(ch / k));
    var rad = Math.max(2, Math.round(Math.min(sw, shh) * 0.05));
    var buf = new Float32Array(sw * shh * 4), tmp = new Float32Array(sw * shh * 4);
    function box(src, dst, horiz) {
      var len = horiz ? sw : shh, lines = horiz ? shh : sw;
      for (var ln = 0; ln < lines; ln++) for (var c = 0; c < 4; c++) {
        var acc = 0, cnt = 0, idx = function (j) { return ((horiz ? ln * sw + j : j * sw + ln) * 4) + c; };
        for (var j = -rad; j <= rad; j++) if (j >= 0 && j < len) { acc += src[idx(j)]; cnt++; }
        for (var j2 = 0; j2 < len; j2++) {
          dst[idx(j2)] = acc / (2 * rad + 1);
          var jo = j2 - rad, ji = j2 + rad + 1;
          if (jo >= 0) acc -= src[idx(jo)];
          if (ji < len) acc += src[idx(ji)];
        }
      }
    }
    for (var y0 = 0; y0 + ch <= h + 1; y0 += ch) for (var x0 = 0; x0 + cw <= w + 1; x0 += cw) {
      buf.fill(0);
      for (var y = 0; y < shh; y++) for (var x = 0; x < sw; x++) {
        var sx = Math.min(w - 1, x0 + x * k + 1), sy = Math.min(h - 1, y0 + y * k + 1), si = (sy * w + sx) * 4, a = p[si + 3] / 255;
        var bi = (y * sw + x) * 4;
        buf[bi] = p[si] * a; buf[bi + 1] = p[si + 1] * a; buf[bi + 2] = p[si + 2] * a; buf[bi + 3] = a;
      }
      for (var pass = 0; pass < 2; pass++) { box(buf, tmp, true); box(tmp, buf, false); }
      for (var yy = 0; yy < ch && y0 + yy < h; yy++) for (var xx = 0; xx < cw && x0 + xx < w; xx++) {
        // bilinear sample of the small blurred copy, so the halo has no blocks
        var fx = Math.max(0, Math.min(sw - 1.001, xx / k - 0.5)), fy = Math.max(0, Math.min(shh - 1.001, yy / k - 0.5));
        var bx = fx | 0, by = fy | 0, ux = fx - bx, uy = fy - by, bx1 = Math.min(sw - 1, bx + 1), by1 = Math.min(shh - 1, by + 1);
        var i00 = (by * sw + bx) * 4, i10 = (by * sw + bx1) * 4, i01 = (by1 * sw + bx) * 4, i11 = (by1 * sw + bx1) * 4;
        var w00 = (1 - ux) * (1 - uy), w10 = ux * (1 - uy), w01 = (1 - ux) * uy, w11 = ux * uy;
        var sa = buf[i00 + 3] * w00 + buf[i10 + 3] * w10 + buf[i01 + 3] * w01 + buf[i11 + 3] * w11;
        var ga = Math.min(1, sa * amt * 1.6);
        if (ga < 0.003) continue;
        var di = ((y0 + yy) * w + x0 + xx) * 4, da = p[di + 3] / 255, inv = 1 / Math.max(1e-4, sa);
        var gr = (buf[i00] * w00 + buf[i10] * w10 + buf[i01] * w01 + buf[i11] * w11) * inv;
        var gg = (buf[i00 + 1] * w00 + buf[i10 + 1] * w10 + buf[i01 + 1] * w01 + buf[i11 + 1] * w11) * inv;
        var gb = (buf[i00 + 2] * w00 + buf[i10 + 2] * w10 + buf[i01 + 2] * w01 + buf[i11 + 2] * w11) * inv;
        // add the halo light under the existing pixel ("screen"-like), keep colours saturated
        var na = da + ga * (1 - da);
        var cr = (p[di] * da + gr * ga * (1 - da * 0.5)) / Math.max(1e-4, na);
        var cg = (p[di + 1] * da + gg * ga * (1 - da * 0.5)) / Math.max(1e-4, na);
        var cb = (p[di + 2] * da + gb * ga * (1 - da * 0.5)) / Math.max(1e-4, na);
        p[di] = Math.min(255, cr); p[di + 1] = Math.min(255, cg); p[di + 2] = Math.min(255, cb); p[di + 3] = Math.min(255, na * 255);
      }
    }
  }

  // only the parts of a look that are baked into the image
  function lookKey(look) {
    if (!look) return "";
    var h = Math.round(look.hue || 0), s = look.sat == null ? 1 : +look.sat, l = look.light == null ? 1 : +look.light;
    var c = look.contrast == null ? 1 : +look.contrast, g = +(look.glow || 0);
    var t = look.tint && look.tintMix ? look.tint.join(",") + "@" + (+look.tintMix).toFixed(2) : "";
    if (!h && s === 1 && l === 1 && c === 1 && !g && !t) return "";
    return h + "/" + s.toFixed(2) + "/" + l.toFixed(2) + (c !== 1 || g || t ? "/" + c.toFixed(2) + "/" + g.toFixed(2) + "/" + t : "");
  }

  function Library(manifest, base, quality, tier) {
    this.manifest = manifest;
    this.base = base;
    this.quality = quality;
    this.tierName = TIERS[tier] ? tier : "high";
    this.tier = TIERS[this.tierName];
    this.byId = {};
    for (var i = 0; i < manifest.effects.length; i++) this.byId[manifest.effects[i].id] = manifest.effects[i];
    this.sheets = {};
    this.ready = {}; // sheets already decoded, by id or id@look: lets spawnSync start an effect this frame
    this.live = [];
  }

  /** Change the quality tier ("low" | "mid" | "high"). Sheets already loaded are kept; new ones load at the tier's quality
      unless the library was opened with an explicit quality. */
  Library.prototype.setTier = function (t) {
    if (!TIERS[t]) return;
    this.tierName = t; this.tier = TIERS[t];
    if (!this.fixedQuality && this.quality !== TIERS[t].quality) { this.quality = TIERS[t].quality; this.sheets = {}; this.ready = {}; }
    for (var i = 0; i < this.live.length; i++) this.live[i].tier = this.tier;
    this._cap();
  };

  // decoded sheets take a lot of memory (a full one is about 8 MB): keep the most recently loaded tier.maxSheets,
  // never one that is playing right now; a dropped sheet just loads again when it is next asked for
  Library.prototype._keep = function (id) {
    var u = this._used || (this._used = []), i = u.indexOf(id);
    if (i >= 0) u.splice(i, 1);
    u.push(id);
    var max = (this.tier && this.tier.maxSheets) || 48, self = this;
    for (var k = 0; u.length > max && k < u.length; ) {
      var old = u[k], busy = this.live.some(function (e) { return e.sheet === self.ready[old]; });
      if (busy) { k++; continue; }
      u.splice(k, 1); delete this.sheets[old]; delete this.ready[old];
    }
  };

  // keep at most tier.maxLive effects playing: the oldest one-shot effects go first, loops stay
  Library.prototype._cap = function () {
    var max = this.tier.maxLive;
    while (this.live.length > max) {
      var k = -1;
      for (var i = 0; i < this.live.length; i++) if (!this.live[i].loop) { k = i; break; }
      if (k < 0) k = 0;
      this.live.splice(k, 1);
    }
  };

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
    this._used = this._used || [];
    this.sheets[id] = loadImage(this.base + file).then(function (img) { self._keep(id); return (self.ready[id] = new Sheet(m, cropImg(img, m.crop), half)); },
      function (e) { delete self.sheets[id]; throw e; });   // forget a failed load so the next ask tries again
    return this.sheets[id];
  };

  /** One of an effect's other versions (meta.variants[k]: another picture or another part of one, e.g. 升級前 / 中畫質).
      Cached like a sheet; draws with the effect's own frame size. */
  Library.prototype.variant = function (id, k) {
    var m = this.byId[id], v = m && m.variants && m.variants[k];
    if (!v) return this.sheet(id);
    var key = id + "#" + k, self = this;
    if (this.sheets[key]) return this.sheets[key];
    this.sheets[key] = loadImage(this.base + v.image).then(function (img) {
      self._keep(key);
      if (v.side) return (self.ready[key] = new Sheet(Object.assign({}, m, { frameWidth: m.frameWidth * 2 }), sideBySide(img, m, v.side), false));
      return (self.ready[key] = new Sheet(m, cropImg(img, v.crop), false));
    },
      function (e) { delete self.sheets[key]; throw e; });
    return this.sheets[key];
  };

  /** The same sheet with a look's baked parts applied; cached per look. */
  Library.prototype.sheetLook = function (id, look) {
    var k = lookKey(look);
    if (!k) return this.sheet(id);
    var key = id + "@" + k;
    if (this.sheets[key]) { this._touch(key); return this.sheets[key]; }
    var self = this;
    this._touch(key);
    this.sheets[key] = this.sheet(id).then(function (sh) {
      var cell = [Math.round(sh.meta.frameWidth * sh.k), Math.round(sh.meta.frameHeight * sh.k)];
      return (self.ready[key] = new Sheet(sh.meta, recolor(sh.img, look, cell), sh.k !== 1));
    });
    return this.sheets[key];
  };

  // keep only the last few recoloured sheets: each one is a full-size image in memory
  Library.prototype._touch = function (key) {
    var q = this._looks || (this._looks = []), i = q.indexOf(key);
    if (i >= 0) q.splice(i, 1);
    q.push(key);
    while (q.length > (this.maxLooks || 24)) { var old = q.shift(); delete this.sheets[old]; delete this.ready[old]; }
  };

  /** Start an effect now if its sheet (and look) is already loaded; null otherwise. */
  Library.prototype.spawnSync = function (id, o) {
    o = o || {};
    var k = lookKey(o.look), sh = this.ready[k ? id + "@" + k : id];
    if (!sh) return null;
    var e = new Effect(sh, o);
    e.tier = this.tier;
    this.live.push(e);
    this._cap();
    return e;
  };

  /** Preload [[id, look], ...] so spawnSync works for every one of them. */
  Library.prototype.preloadLooks = function (pairs) {
    var self = this;
    return Promise.all(pairs.map(function (p) { return self.sheetLook(p[0], p[1]).catch(function () {}); }));
  };

  /** Start an effect. Returns a promise of the Effect (already in the play list). */
  Library.prototype.spawn = function (id, o) {
    var self = this;
    o = o || {};
    return this.sheetLook(id, o.look).then(function (sh) {
      var e = new Effect(sh, o);
      e.tier = self.tier;
      self.live.push(e);
      self._cap();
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
      return mk(m, base, o);
    });
  }

  // quality: an explicit o.quality wins; otherwise the tier's (default tier "high" = full sheets)
  function mk(m, base, o) {
    var t = TIERS[o.tier] ? o.tier : "high", lib = new Library(m, base, o.quality || TIERS[t].quality, t);
    lib.fixedQuality = !!o.quality;
    return lib;
  }

  /** Build a library from a manifest object you already have (no fetch). */
  function fromManifest(manifest, base, o) {
    return mk(manifest, base || "", o || {});
  }

  root.VFX = { load: load, fromManifest: fromManifest, recolor: recolor, lookKey: lookKey, drawLooked: drawLooked,
    Sheet: Sheet, Effect: Effect, Library: Library, TIERS: TIERS };
})(typeof window !== "undefined" ? window : globalThis);
