/* 自動產生(tools/bundle.sh):player/ 六支合在一起。不要直接改這一支,改原本那幾支再跑一次 bundle.sh */
;/* ── player/vfx-sprite.js ── */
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

;/* ── player/vfx-look-ui.js ── */
/* vfx-look-ui.js: the "change this effect's look" controls, shared by the
 * gallery's big stage and the skill editor. Plain DOM, no dependencies.
 * lookControls(box, get, hooks): get() gives the current look or null;
 * hooks.set(look|null) stores it, hooks.input() while dragging, hooks.commit() on release. */
(function (root) {
  "use strict";
  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
const TINTS = [["火", ["#3a0800", "#ff5a10", "#fff0a0"]], ["冰", ["#06204a", "#3aa8ff", "#e8fbff"]],
  ["毒", ["#102a04", "#6ee020", "#f0ffb0"]], ["暗", ["#12001e", "#8a2cff", "#f0c8ff"]],
  ["聖", ["#3a2400", "#ffc23a", "#fffbe8"]], ["雷", ["#0a0a40", "#5a7aff", "#f4f8ff"]],
  ["血", ["#2a0006", "#e0103a", "#ffd0d8"]], ["水", ["#001a3a", "#1a8aff", "#c8f4ff"]]];
const MIRRORS = [["", "不鏡像"], ["x", "左右對稱"], ["y", "上下對稱"], ["3", "放射 3 份"], ["4", "放射 4 份"], ["6", "放射 6 份"], ["8", "放射 8 份"]];
function tidyLook(L) {
  if (!L) return null;
  if (L.sparks && !L.sparks.n) delete L.sparks;
  if (!L.tintMix) { delete L.tint; delete L.tintMix; }
  if (!L.trail) delete L.trailGap;
  return Object.keys(L).length ? L : null;
}
/** Build look sliders into box. get() gives the current look (or null); hooks: set(look|null), input(), commit(). */
function lookControls(box, get, hooks) {
  let L = JSON.parse(JSON.stringify(get() || {}));
  const push = commit => { hooks.set(tidyLook(L)); commit ? hooks.commit() : hooks.input(); };
  const row = (label, input, out) => {
    const f = el("label", out ? "f" : "f wide"); f.append(el("span", null, label), input); if (out) f.append(out); return f;
  };
  const sl = (label, obj, key, min, max, step, dflt, fmt, after) => {
    const r = el("input"); r.type = "range"; r.min = min; r.max = max; r.step = step;
    const o = obj(); r.value = o && o[key] != null ? o[key] : dflt;
    const out = el("output", null, fmt(+r.value));
    const put = () => { const v = +r.value, t = obj(true); out.textContent = fmt(v); if (v === dflt) delete t[key]; else t[key] = v; };
    r.oninput = () => { put(); if (after) after(); push(false); };
    r.onchange = () => { put(); if (after) after(); push(true); };
    return row(label, r, out);
  };
  const top = () => L;
  const sp = mk => (mk && !L.sparks ? (L.sparks = { n: 0 }) : L.sparks);
  const pct = v => Math.round(v * 100) + "%", x2 = v => v.toFixed(2) + "×";

  box.append(el("h4", null, "顏色"));
  box.append(sl("換色", top, "hue", -180, 180, 5, 0, v => v + "°"));
  box.append(sl("鮮豔度", top, "sat", 0, 2, 0.05, 1, x2));
  box.append(sl("亮度", top, "light", 0.3, 1.6, 0.05, 1, x2));
  box.append(sl("對比", top, "contrast", 0.5, 2, 0.05, 1, x2));

  box.append(el("h4", null, "換成別的屬性（整組重新上色）"));
  const chips = el("div", "lchips");
  const cins = [0, 1, 2].map(i => { const c = el("input"); c.type = "color"; c.value = (L.tint || TINTS[0][1])[i]; return c; });
  const setTint = (t, mix) => { L.tint = t.slice(); L.tintMix = mix; cins.forEach((c, i) => (c.value = t[i])); };
  const none = el("button", "btn", "原色");
  none.onclick = () => { delete L.tint; delete L.tintMix; push(true); mixS.querySelector("input").value = 0; mixS.querySelector("output").textContent = "0%"; };
  chips.append(none);
  for (const [n, t] of TINTS) {
    const b = el("button", "btn", n); b.style.borderColor = t[1];
    b.onclick = () => { setTint(t, 1); mixS.querySelector("input").value = 1; mixS.querySelector("output").textContent = "100%"; push(true); };
    chips.append(b);
  }
  box.append(chips);
  const crow = el("div", "lcols"); crow.append(el("span", null, "自訂三色（暗→中→亮）"));
  cins.forEach(c => { c.onchange = () => { setTint(cins.map(x => x.value), L.tintMix || 1); mixS.querySelector("input").value = L.tintMix; mixS.querySelector("output").textContent = pct(L.tintMix); push(true); }; crow.append(c); });
  box.append(crow);
  const mixS = sl("新顏色比例", top, "tintMix", 0, 1, 0.05, 0, pct, () => { if (L.tintMix && !L.tint) L.tint = cins.map(x => x.value); });
  box.append(mixS);

  box.append(el("h4", null, "光暈和拖影"));
  box.append(sl("外圍光暈", top, "glow", 0, 2, 0.1, 0, v => (v ? x2(v) : "不加")));
  box.append(sl("殘影數", top, "trail", 0, 6, 1, 0, v => (v ? v + " 層" : "不加")));
  box.append(sl("殘影間隔", top, "trailGap", 1, 6, 1, 2, v => v + " 格"));

  box.append(el("h4", null, "形狀"));
  const ms = el("select");
  for (const [v, t] of MIRRORS) { const o = el("option", null, t); o.value = v; ms.append(o); }
  ms.value = L.mirror == null ? "" : String(L.mirror);
  ms.onchange = () => { const v = ms.value; if (!v) delete L.mirror; else L.mirror = /^\d$/.test(v) ? +v : v; push(true); };
  box.append(row("鏡像複製", ms));
  box.append(sl("從哪裡開始", top, "from", 0, 0.9, 0.05, 0, v => (v ? "跳過前 " + pct(v) : "從頭")));
  box.append(sl("播到哪裡", top, "to", 0.1, 1, 0.05, 1, v => (v === 1 ? "播完" : "播到 " + pct(v))));

  box.append(el("h4", null, "額外加光點粒子"));
  box.append(sl("粒子數", sp, "n", 0, 60, 2, 0, v => (v ? v + " 顆" : "不加")));
  const scol = el("input"); scol.type = "color"; scol.value = (L.sparks && L.sparks.color) || "#ffe08a";
  scol.onchange = () => { sp(true).color = scol.value; push(true); };
  box.append(row("粒子顏色", scol));
  box.append(sl("粒子大小", sp, "size", 1, 14, 1, 4, v => v + " px"));
  box.append(sl("飛多快", sp, "speed", 40, 600, 20, 160, v => String(v)));
  box.append(sl("噴射角度", sp, "spread", 20, 360, 10, 360, v => (v === 360 ? "四面八方" : v + "°")));
}

  root.VFXLook = { lookControls: lookControls, tidyLook: tidyLook, TINTS: TINTS, MIRRORS: MIRRORS };
  root.lookControls = lookControls;
})(typeof window !== "undefined" ? window : globalThis);

;/* ── player/vfx-rig.js ── */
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

;/* ── player/mech-demo.js ── */
/* 新招式試玩:幾種新的施放方式,在一個小競技場上直接玩。
   這只是給人看手感的試作,不是遊戲本體;數值照「改前大約打多少」去配,
   真的放進秘儀地城時,還要照遊戲裡的韌性、抗性、連擊重新調。
   需要 vfx-sprite.js(window.VFX)。頁面上要有 #mech 區塊(見 index.html)。 */
(() => {
  const $m = s => document.querySelector(s);
  const box = $m("#mech");
  if (!box || !window.VFX) return;
  const cv = $m("#mechcv"), g = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  /* 提案清單:每招一筆。now = 遊戲現在、next = 提案、bal = 傷害怎麼對齊 */
  const SK = [
    { id: "gebo", school: "盧恩", name: "禮物 Gebo → 羈絆鎖鏈", col: "#7ad0ff",
      now: "勾索 5 點，把一隻怪拉近 3 格。",
      next: "鎖鏈連住前方最近的 3 隻怪 4 秒（各 5 點）。打其中一隻，另外兩隻各分到 35%。",
      bal: "只放大你接著打的傷害；分到的傷害不會再分出去。" },
    { id: "ansuz", school: "盧恩", name: "信使 Ansuz → 疾風信使", col: "#b8ffe0",
      now: "蓄力後大風波 12 點，擊退 2.5 格。",
      next: "風之信使飛向最近的怪，在怪之間彈 4 次，每次 8 點，最後一下擊退。",
      bal: "打 3 隻時：改前約 36 點、提案 32 點。" },
    { id: "judge", school: "塔羅", name: "審判 Judgement → 審判帳本", col: "#ffe08a",
      now: "削去全場血最多的怪目前生命的 15%。",
      next: "替血最多的怪記帳 4 秒，記下牠受到的所有傷害；結束時照段數再打一次：1 段 30%、2 段 40%、3 段 50%（Boss 減半，最少 10 點）。",
      bal: "4 秒內打牠 60～100 點時，結算約 20～50 點，和改前差不多，但要你集火。" },
    { id: "kan", school: "易經", name: "陰爻 Kan → 水鞭連環", col: "#6ab8ff",
      now: "高壓水鞭 12 點打一隻，擊退 3 格；每有 1 陰 +4 點。",
      next: "水鞭打中後連甩到附近另外 2 隻，每下 8 點並各記一陰；最後一下擊退。每有 1 陰 +4 點照舊。",
      bal: "改前單體 12 點，提案三隻共 24 點起。" },
    { id: "gemini", school: "占星", name: "雙子 Gemini → 星影回放", col: "#c8a8ff",
      now: "移速 +25% 4 秒，原地留一個分身吸引怪。",
      next: "分身留在原地 4 秒；這段時間你接下來放的 2 招，分身會在 0.6 秒後從它的位置重放一次，傷害 35%。",
      bal: "加的傷害是兩招的 35%，所以分身招本身不打人。" },
    { id: "geng", school: "干支", name: "干將 Geng → 干將三連突", col: "#ffd27a",
      now: "原地三段劍：橫斬、回斬各 8 點，最後突刺 12 點並擊退。",
      next: "連續突進：衝到最近的怪斬 8 點，再衝到下一隻斬 8 點，最後衝刺突刺 12 點並擊退；怪不夠就回頭砍同一隻。",
      bal: "總傷害一樣 28 點，只是會移動、能一次掃三隻。" },
    { id: "fixate", school: "煉金", name: "固定 Fixate → 封存結算", col: "#ff9ad8",
      now: "3 格內的怪定住 2 秒，期間持續傷害不倒數；自己 Armor +3。",
      next: "3 格內的怪封進結晶 2 秒；這 2 秒裡牠們身上的持續傷害照扣並記下來，封印碎掉時一次再打 50%。（試玩時沒中毒的怪會先上毒）",
      bal: "改前是把持續傷害拖長，提案是把一段持續傷害提前 +50% 打出來，總量接近。" },
    { id: "death", school: "塔羅", name: "死神 Death → 殘影雙鐮", col: "#c8a0ff",
      now: "鐮刀往前橫掃 40 點，斬殺生命低於 15% 的小怪。",
      next: "鐮刀先橫掃 30 點；0.5 秒後留在原地的殘影再掃一次 15 點。兩下都會斬殺生命低於 15% 的小怪，所以第一下打殘、第二下收頭。",
      bal: "總量 45 點，比改前多 5 點，但第二下要等 0.5 秒、而且只打原來的扇形。" },
    { id: "gravity", school: "易經", name: "重力毒殺 → 引力毒井", col: "#9be060",
      now: "一塊 4 秒的毒區：區內的怪移速 -80%，每 0.5 秒 8 點毒傷。",
      next: "毒區改成引力井：把區內的怪慢慢吸到中心，毒傷照舊；4 秒到時井口塌陷，每隻還在裡面的怪再吃「6 點 × 被吸住的怪數」（最多 24 點）。",
      bal: "毒傷不變（每隻 64 點）；塌陷是多吸幾隻才有的獎勵，1 隻只多 6 點、4 隻以上每隻多 24 點。" },
    { id: "saturn", school: "占星", name: "土星 Saturn → 星環收束", col: "#d8c090",
      now: "隕石星環繞身 4 秒、從外往內收緊，每顆撞到怪 14 點並推開。",
      next: "星環照樣繞身收緊，但每顆撞到只打 8 點、在怪身上疊 1 層「引力」（最多 5 層）；4 秒到時星環收成一點，每隻怪照層數再吃 6 點 × 層數。",
      bal: "撞到的次數一樣時：改前每下 14，提案每下 8 加收尾每層 6，合計同樣 14；差別是要讓怪一直待在環裡才拿得滿。" },
  ];

  let lib = null;
  VFX.load("library/manifest.json", { quality: "half" }).then(l => {
    lib = l;
    lib.preload(["hit_spark", "hit_slash_x", "wind_slash", "holy_pillar", "water_splash", "sword_slash_a", "sword_slash_b",
      "sword_slash_c", "freeze_encase", "shield_break", "poison_bubbles", "defeat_poof", "summon_flash", "crit_flash",
      "shadow_claw", "explosion_toxic", "rock_burst"]).catch(() => {});
  }).catch(() => {});
  const fx = (id, x, y, s, o) => { if (lib) lib.spawn(id, Object.assign({ x, y, scale: s || 0.5 }, o || {})).catch(() => {}); };

  /* ---- 場上的東西 ---- */
  const P = { x: 170, y: H / 2, tx: 170, ty: H / 2, r: 16, dash: null, trail: [] };
  let foes = [], pops = [], links = [], shots = [], later = [], fans = [], wells = [], rings = [], twin = null, autoOn = true, autoT = 0, t = 0;
  const spawnFoe = () => ({ hx: rand(420, W - 90), hy: rand(90, H - 80), x: 0, y: 0, vx: rand(-20, 20), vy: rand(-20, 20), r: 20,
    hp: 120, max: 120, hit: 0, yin: 0, mark: null, tether: 0, frozen: 0, dot: null, kb: null, dead: 0 });
  const place = e => { e.x = e.hx; e.y = e.hy; return e; };
  for (let i = 0; i < 6; i++) foes.push(place(spawnFoe()));
  const alive = () => foes.filter(e => !e.dead);
  const nearest = (from, n, skip, range) => alive().filter(e => !(skip && skip.includes(e)) && (!range || dist(from, e) < range))
    .sort((a, b) => dist(from, a) - dist(from, b)).slice(0, n || 1);
  const after = (s, fn) => later.push({ at: t + s, fn });
  let scaleNow = 1;                       // 分身重放時 = 0.35

  function pop(x, y, txt, col, big) { pops.push({ x, y, txt, col, big, t: 0 }); }
  function damage(e, n, o) {
    o = o || {};
    if (!e || e.dead) return;
    n = Math.max(1, Math.round(n * (o.noScale ? 1 : scaleNow)));
    e.hp -= n; e.hit = 0.15;
    if (e.mark && t < e.mark.end) e.mark.rec += n;
    if (e.seal && t < e.seal.end && o.dot) e.seal.rec += n;
    pop(e.x + rand(-8, 8), e.y - e.r - 6, String(n), o.col || "#ffffff", o.big);
    if (e.tether > t && !o.share) {
      links.filter(L => L.end > t && L.list.includes(e)).forEach(L => L.list.forEach(f => {
        if (f !== e && !f.dead) { damage(f, n * 0.35, { share: true, col: "#7ad0ff", noScale: true }); L.flash = 0.2; }
      }));
    }
    if (e.hp <= 0) {
      e.dead = 1; fx("defeat_poof", e.x, e.y, 0.45);
      after(1.3, () => Object.assign(e, place(spawnFoe())));
    }
  }
  function knock(e, from, d) {
    const a = Math.atan2(e.y - from.y, e.x - from.x);
    e.kb = { vx: Math.cos(a) * d * 6, vy: Math.sin(a) * d * 6, t: 0.16 };
  }

  /* ---- 每一招 ---- */
  const CAST = {
    gebo(o) {
      const L = nearest(o, 3, null, 460);
      if (!L.length) return;
      L.forEach(e => { e.tether = t + 4; damage(e, 5, { col: "#7ad0ff" }); fx("hit_spark", e.x, e.y, 0.35); });
      links.push({ list: L, end: t + 4, flash: 0.3 });
    },
    ansuz(o) {
      const first = nearest(o, 1, null, 520)[0];
      if (!first) return;
      shots.push({ x: o.x, y: o.y, tgt: first, hits: 0, max: 4, seen: [], col: "#b8ffe0", sp: 900, trail: [],
        onHit(s, e) {
          const last = s.hits === s.max;
          damage(e, 8, { col: "#b8ffe0" }); fx("wind_slash", e.x, e.y, 0.32, { rotation: Math.random() * TAU });
          if (last) { knock(e, s, 70); return null; }
          s.seen.push(e);
          return nearest(e, 1, s.seen, 300)[0] || nearest(e, 1, [e], 300)[0] || null;
        } });
    },
    judge() {
      const e = alive().sort((a, b) => b.hp - a.hp)[0];
      if (!e) return;
      const seg = 1 + Math.floor(Math.random() * 3), pct = [0, 0.3, 0.4, 0.5][seg];
      e.mark = { rec: 0, end: t + 4, seg, pct };
      pop(e.x, e.y - 52, seg + " 段 → " + Math.round(pct * 100) + "%", "#ffe08a", true);
      fx("summon_flash", e.x, e.y, 0.4);
      after(4, () => {
        if (e.dead || !e.mark) return;
        const n = Math.max(10, Math.round(e.mark.rec * e.mark.pct));
        damage(e, n, { col: "#ffe08a", big: true, noScale: true });
        fx("holy_pillar", e.x, e.y - 40, 0.55); fx("crit_flash", e.x, e.y, 0.5);
        e.mark = null;
      });
    },
    kan(o) {
      const a = nearest(o, 1, null, 480)[0];
      if (!a) return;
      const chain = [a];
      while (chain.length < 3) { const n = nearest(chain[chain.length - 1], 1, chain, 260)[0]; if (!n) break; chain.push(n); }
      let prev = { x: o.x, y: o.y };
      chain.forEach((e, i) => {
        const from = prev; prev = e;
        after(i * 0.12, () => {
          if (e.dead) return;
          shots.push({ beam: true, a: { x: from.x, y: from.y }, b: e, life: 0.22, col: "#6ab8ff" });
          damage(e, 8 + 4 * e.yin, { col: "#6ab8ff" }); e.yin = Math.min(3, e.yin + 1);
          fx("water_splash", e.x, e.y, 0.34);
          if (i === chain.length - 1) knock(e, from, 80);
        });
      });
    },
    gemini(o) {
      twin = { x: o.x, y: o.y, end: t + 4, left: 2 };
      fx("summon_flash", o.x, o.y, 0.4);
    },
    geng() {
      let hit = [];
      const step = (k) => {
        const tgt = nearest(P, 1, hit, 340)[0] || hit[hit.length - 1] || nearest(P, 1, null, 340)[0];
        if (!tgt || tgt.dead) return;
        const a = Math.atan2(tgt.y - P.y, tgt.x - P.x);
        const to = { x: tgt.x - Math.cos(a) * (tgt.r + 14), y: tgt.y - Math.sin(a) * (tgt.r + 14) };
        P.dash = { fx: P.x, fy: P.y, tx: to.x, ty: to.y, t: 0, d: 0.1 };
        after(0.1, () => {
          const last = k === 2;
          damage(tgt, last ? 12 : 8, { col: "#ffd27a", big: last });
          fx(["sword_slash_a", "sword_slash_b", "sword_slash_c"][k], tgt.x, tgt.y, 0.4, { rotation: a, flipX: k === 1 });
          if (last) knock(tgt, P, 90);
          hit.push(tgt);
          if (k < 2) after(0.12, () => step(k + 1));
        });
      };
      step(0);
    },
    fixate(o) {
      let c = o;
      if (!alive().some(e => dist(o, e) < 240)) c = nearest(o, 1)[0] || o;   // 身邊沒怪時,試玩改用最近那隻當中心
      const L = alive().filter(e => dist(c, e) < 240);
      L.forEach(e => {
        if (!e.dot || e.dot.end < t) e.dot = { dps: 6, end: t + 4, acc: 0 };
        e.frozen = t + 2; e.seal = { rec: 0, end: t + 2 };
        fx("freeze_encase", e.x, e.y, 0.32);
        after(2, () => {
          if (e.dead || !e.seal) return;
          const n = Math.max(1, Math.round(e.seal.rec * 0.5));
          damage(e, n, { col: "#ff9ad8", big: true, noScale: true }); fx("shield_break", e.x, e.y, 0.4);
          e.seal = null;
        });
      });
    },
  };

  CAST.death = (o) => {
    const tgt = nearest(o, 1, null, 520)[0];
    const a = tgt ? Math.atan2(tgt.y - o.y, tgt.x - o.x) : 0;
    const R = 210, half = 1.1, sc = scaleNow;
    let ox = o.x, oy = o.y, wait = 0;
    if (o === P && tgt && dist(P, tgt) > R * 0.7) {          // 試玩場比較大:先往前衝到鐮刀搆得到的地方
      ox = tgt.x - Math.cos(a) * R * 0.55; oy = tgt.y - Math.sin(a) * R * 0.55;
      P.dash = { fx: P.x, fy: P.y, tx: ox, ty: oy, t: 0, d: 0.12 }; wait = 0.12;
    }
    const sweep = (n, ghost) => {
      fans.push({ x: ox, y: oy, a, R, half, life: 0.3, ghost });
      alive().forEach(e => {
        const d = Math.hypot(e.x - ox, e.y - oy), da = Math.abs(((Math.atan2(e.y - oy, e.x - ox) - a + Math.PI * 3) % TAU) - Math.PI);
        if (d > R + e.r || da > half) return;
        const cut = () => { if (!e.dead && e.hp < e.max * 0.15) { damage(e, e.hp + 99, { col: "#ff6aff", big: true, noScale: true }); pop(e.x, e.y - 50, "斬殺", "#ff6aff", true); } };
        cut(); if (e.dead) return;
        damage(e, n, { col: ghost ? "#a890ff" : "#e0c8ff", big: !ghost });
        fx("shadow_claw", e.x, e.y, ghost ? 0.3 : 0.38, { rotation: a });
        cut();
      });
    };
    after(wait, () => { const k = scaleNow; scaleNow = sc; try { sweep(30, false); } finally { scaleNow = k; } });
    after(wait + 0.5, () => { const k = scaleNow; scaleNow = sc; try { sweep(15, true); } finally { scaleNow = k; } });
  };
  CAST.gravity = (o) => {
    const tgt = nearest(o, 1, null, 520)[0];
    let c = { x: o.x + 200, y: o.y };
    if (tgt) { const g3 = [tgt, ...nearest(tgt, 2, [tgt], 300)]; c = { x: g3.reduce((s, e) => s + e.x, 0) / g3.length, y: g3.reduce((s, e) => s + e.y, 0) / g3.length }; }
    wells.push({ x: c.x, y: c.y, r: 190, end: t + 4, acc: 0, caught: new Set() });
    fx("summon_flash", c.x, c.y, 0.4);
  };

  CAST.saturn = (o) => {
    const tgt = nearest(o, 1, null, 900)[0];
    if (o === P && tgt && dist(P, tgt) > 120) { P.tx = tgt.x - 40; P.ty = tgt.y; }   // 試玩場比較大:自動走進怪群
    rings.push({ c: o, t0: t, end: t + 4, hit: new Map() });
    fx("summon_flash", o.x, o.y, 0.35);
  };

  function cast(id, from) {
    from = from || P;
    CAST[id](from);
    if (id !== "gemini" && twin && twin.end > t && twin.left > 0) {
      twin.left--;
      const tw = { x: twin.x, y: twin.y };
      after(0.6, () => { scaleNow = 0.35; try { CAST[id](tw); } finally { scaleNow = 1; } fx("summon_flash", tw.x, tw.y, 0.25); });
    }
  }

  /* ---- 介面 ---- */
  const list = $m("#mechlist"), info = $m("#mechinfo");
  let cur = SK[0];
  function show(s) {
    cur = s;
    for (const b of list.children) b.setAttribute("aria-pressed", String(b.dataset.id === s.id));
    info.textContent = "";
    const add = (lab, txt) => { const p = document.createElement("p"); const b = document.createElement("b"); b.textContent = lab; p.append(b, txt); info.append(p); };
    add("流派：", s.school);
    add("現在：", s.now);
    add("提案：", s.next);
    add("數值：", s.bal);
  }
  SK.forEach(s => {
    const b = document.createElement("button");
    b.textContent = s.name; b.dataset.id = s.id;
    b.onclick = () => { show(s); cast(s.id); };
    list.append(b);
  });
  show(SK[0]);
  $m("#mechcast").onclick = () => cast(cur.id);
  $m("#mechauto").onclick = e => { autoOn = !autoOn; e.currentTarget.setAttribute("aria-pressed", String(autoOn)); };
  $m("#mechreset").onclick = () => { foes = []; for (let i = 0; i < 6; i++) foes.push(place(spawnFoe())); links = []; shots = []; later = []; fans = []; wells = []; rings = []; twin = null; };
  const toArena = ev => { const r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height }; };
  cv.addEventListener("pointerdown", ev => { const p = toArena(ev); P.tx = p.x; P.ty = p.y; });
  document.addEventListener("keydown", ev => {
    if (ev.target.closest && ev.target.closest("input,textarea,select")) return;
    if (ev.key === " " && box.getBoundingClientRect().top < innerHeight && box.getBoundingClientRect().bottom > 0) { ev.preventDefault(); cast(cur.id); }
  });

  /* ---- 迴圈 ---- */
  let last = performance.now();
  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    later.filter(l => l.at <= t).forEach(l => { later.splice(later.indexOf(l), 1); l.fn(); });
    // 玩家
    if (P.dash) {
      const d = P.dash; d.t += dt; const k = Math.min(1, d.t / d.d);
      P.trail.push({ x: P.x, y: P.y, a: 0.6 });
      P.x = d.fx + (d.tx - d.fx) * k; P.y = d.fy + (d.ty - d.fy) * k;
      if (k >= 1) { P.dash = null; P.tx = P.x; P.ty = P.y; }
    } else {
      const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy);
      if (d > 2) { const s = Math.min(d, 260 * dt); P.x += dx / d * s; P.y += dy / d * s; }
    }
    P.trail.forEach(q => q.a -= dt * 2.5); P.trail = P.trail.filter(q => q.a > 0);
    // 普攻
    autoT -= dt;
    if (autoOn && autoT <= 0) {
      autoT = 0.55;
      const pri = alive().find(f => f.mark) || alive().find(f => f.seal) || alive().find(f => f.tether > t);
      const e = pri || nearest(P, 1, null, 560)[0];
      if (e) shots.push({ x: P.x, y: P.y, tgt: e, hits: 0, max: 1, seen: [], col: "#ffffff", sp: 800, small: true, trail: [],
        onHit(s, f) { damage(f, 10, { col: "#ffffff" }); fx("hit_spark", f.x, f.y, 0.25); return null; } });
    }
    // 怪
    alive().forEach(e => {
      if (e.kb) { e.x += e.kb.vx * dt; e.y += e.kb.vy * dt; e.kb.t -= dt; if (e.kb.t <= 0) e.kb = null; }
      else if (e.frozen < t) {
        e.x += (e.vx + (e.hx - e.x) * 0.4) * dt; e.y += (e.vy + (e.hy - e.y) * 0.4) * dt;   // 在自己的位置附近晃
        if (Math.random() < dt * 0.5) { e.vx = rand(-25, 25); e.vy = rand(-25, 25); }
      }
      e.x = Math.max(40, Math.min(W - 30, e.x)); e.y = Math.max(40, Math.min(H - 30, e.y));
      e.hit = Math.max(0, e.hit - dt);
      if (e.dot && e.dot.end > t) { e.dot.acc += dt; if (e.dot.acc >= 0.5) { e.dot.acc -= 0.5; damage(e, e.dot.dps / 2, { col: "#c070ff", dot: true, noScale: true }); } }
    });
    // 子彈
    shots.forEach(s => {
      if (s.beam) { s.life -= dt; return; }
      if (!s.tgt || s.tgt.dead) { s.done = 1; return; }
      const dx = s.tgt.x - s.x, dy = s.tgt.y - s.y, d = Math.hypot(dx, dy), st = s.sp * dt;
      s.trail.push({ x: s.x, y: s.y }); if (s.trail.length > 10) s.trail.shift();
      if (d <= st + s.tgt.r * 0.5) { s.x = s.tgt.x; s.y = s.tgt.y; s.hits++; const n = s.onHit(s, s.tgt); if (n) s.tgt = n; else s.done = 1; }
      else { s.x += dx / d * st; s.y += dy / d * st; }
    });
    shots = shots.filter(s => !s.done && !(s.beam && s.life <= 0));
    links = links.filter(L => L.end > t); links.forEach(L => L.flash = Math.max(0, L.flash - dt));
    fans.forEach(f => f.life -= dt); fans = fans.filter(f => f.life > 0);
    wells.forEach(w => {
      w.acc += dt;
      const tick = w.acc >= 0.5; if (tick) w.acc -= 0.5;
      alive().forEach(e => {
        const d = Math.hypot(e.x - w.x, e.y - w.y);
        if (d > w.r) return;
        w.caught.add(e);
        if (!e.kb) { e.x += (w.x - e.x) * dt * 1.6; e.y += (w.y - e.y) * dt * 1.6; }
        if (tick) damage(e, 8, { col: "#9be060", dot: true, noScale: true });
      });
      if (w.end <= t && !w.done) {
        w.done = 1;
        const n = [...w.caught].filter(e => !e.dead).length, bonus = Math.min(24, 6 * n);
        fx("explosion_toxic", w.x, w.y, 0.6);
        pop(w.x, w.y - 70, "吸住 " + n + " 隻 → 每隻 +" + bonus, "#c8ff8a", true);
        alive().filter(e => Math.hypot(e.x - w.x, e.y - w.y) <= w.r).forEach(e => damage(e, bonus, { col: "#c8ff8a", big: true, noScale: true }));
      }
    });
    wells = wells.filter(w => !w.done);
    rings.forEach(R => {
      const k = Math.min(1, (t - R.t0) / 4), rad = 170 - 110 * k, cx = R.c.x, cy = R.c.y;
      R.rad = rad;
      for (let i = 0; i < 4; i++) {
        const a = i / 4 * TAU + (t - R.t0) * 2.6, rx = cx + Math.cos(a) * rad, ry = cy + Math.sin(a) * rad * 0.8;
        alive().forEach(e => {
          const key = e, last = R.hit.get(key) || { t: -9, n: 0 };
          if (Math.hypot(e.x - rx, e.y - ry) < e.r + 14 && t - last.t > 0.5) {
            last.t = t; last.n = Math.min(5, last.n + 1); R.hit.set(key, last); e.grav = last.n;
            damage(e, 8, { col: "#e8d8a8" }); fx("rock_burst", e.x, e.y, 0.25); knock(e, { x: rx, y: ry }, 30);
          }
        });
      }
      if (R.end <= t && !R.done) {
        R.done = 1;
        fx("explosion_big", cx, cy, 0.4);
        R.hit.forEach((v, e) => { if (!e.dead) { damage(e, 6 * v.n, { col: "#ffe8a8", big: true, noScale: true }); } e.grav = 0; });
      }
    });
    rings = rings.filter(R => !R.done);
    if (twin && twin.end < t) twin = null;
    pops.forEach(p => p.t += dt); pops = pops.filter(p => p.t < 0.9);
    if (lib) lib.update(dt);
    draw();
    requestAnimationFrame(step);
  }

  function glowDot(x, y, r, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = a == null ? 1 : a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1;
  }
  function draw() {
    g.fillStyle = "#17142a"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,255,255,.04)"; g.lineWidth = 1;
    for (let x = 0; x < W; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    // 鎖鏈
    g.globalCompositeOperation = "lighter";
    links.forEach(L => {
      const a = 0.55 + L.flash * 2;
      for (let i = 0; i < L.list.length; i++) for (let j = i + 1; j < L.list.length; j++) {
        const p = L.list[i], q = L.list[j]; if (p.dead || q.dead) continue;
        g.strokeStyle = "rgba(122,208,255," + Math.min(1, a) + ")"; g.lineWidth = 3 + L.flash * 10; g.setLineDash([10, 6]);
        g.lineDashOffset = -t * 60; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke();
      }
      g.setLineDash([]);
    });
    // 星環
    rings.forEach(R => {
      const cx = R.c.x, cy = R.c.y;
      g.strokeStyle = "rgba(216,192,144,.35)"; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, R.rad || 170, (R.rad || 170) * 0.8, 0, 0, TAU); g.stroke();
      for (let i = 0; i < 4; i++) {
        const a = i / 4 * TAU + (t - R.t0) * 2.6;
        glowDot(cx + Math.cos(a) * (R.rad || 170), cy + Math.sin(a) * (R.rad || 170) * 0.8, 18, "rgba(255,224,160,.9)", 1);
      }
    });
    // 毒井和鐮刀
    wells.forEach(w => {
      const k = Math.max(0, (w.end - t) / 4);
      glowDot(w.x, w.y, w.r, "rgba(155,224,96,.35)", 0.7);
      g.strokeStyle = "rgba(190,255,140,.8)"; g.lineWidth = 3;
      for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(w.x, w.y, w.r * (0.35 + 0.3 * i) * (0.6 + 0.4 * k), t * (3 - i) + i * 2, t * (3 - i) + i * 2 + 4); g.stroke(); }
    });
    fans.forEach(f => {
      g.globalAlpha = Math.min(1, f.life / 0.3); g.fillStyle = f.ghost ? "rgba(150,120,255,.35)" : "rgba(220,190,255,.45)";
      g.beginPath(); g.moveTo(f.x, f.y); g.arc(f.x, f.y, f.R, f.a - f.half, f.a + f.half); g.closePath(); g.fill();
      g.strokeStyle = f.ghost ? "#a890ff" : "#ffffff"; g.lineWidth = 4; g.beginPath(); g.arc(f.x, f.y, f.R, f.a - f.half, f.a + f.half); g.stroke();
      g.globalAlpha = 1;
    });
    // 分身
    if (twin) { glowDot(twin.x, twin.y, 40, "rgba(200,168,255,.7)", 0.8); g.fillStyle = "rgba(200,168,255,.55)"; g.beginPath(); g.arc(twin.x, twin.y, P.r, 0, TAU); g.fill();
      g.globalCompositeOperation = "source-over"; g.fillStyle = "#efe6ff"; g.font = "bold 13px sans-serif"; g.textAlign = "center";
      g.fillText("分身 剩 " + twin.left + " 次", twin.x, twin.y - 28); g.globalCompositeOperation = "lighter"; }
    // 子彈和水鞭
    shots.forEach(s => {
      if (s.beam) { g.strokeStyle = s.col; g.globalAlpha = Math.max(0, s.life / 0.22); g.lineWidth = 6; g.beginPath(); g.moveTo(s.a.x, s.a.y); g.lineTo(s.b.x, s.b.y); g.stroke();
        g.lineWidth = 2; g.strokeStyle = "#ffffff"; g.stroke(); g.globalAlpha = 1; return; }
      s.trail.forEach((q, i) => glowDot(q.x, q.y, (s.small ? 5 : 10) * (i + 1) / s.trail.length, s.col, 0.5 * (i + 1) / s.trail.length));
      glowDot(s.x, s.y, s.small ? 10 : 22, s.col, 1);
    });
    P.trail.forEach(q => glowDot(q.x, q.y, 22, "rgba(255,210,122,.8)", q.a));
    g.globalCompositeOperation = "source-over";
    // 怪
    alive().forEach(e => {
      if (e.mark) glowDot(e.x, e.y, 46, "rgba(255,224,138,.55)", 0.9);
      g.fillStyle = e.frozen > t ? "#8fd6ff" : e.hit > 0 ? "#ffffff" : "#8a6ab8";
      g.beginPath(); g.ellipse(e.x, e.y, e.r, e.r * 0.9, 0, 0, TAU); g.fill();
      g.fillStyle = "#2a1a40"; g.beginPath(); g.arc(e.x - 6, e.y - 3, 3, 0, TAU); g.arc(e.x + 6, e.y - 3, 3, 0, TAU); g.fill();
      if (e.frozen > t) { g.strokeStyle = "rgba(220,245,255,.9)"; g.lineWidth = 2; g.strokeRect(e.x - e.r - 4, e.y - e.r - 4, e.r * 2 + 8, e.r * 2 + 8); }
      g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(e.x - 22, e.y + e.r + 6, 44, 5);
      g.fillStyle = "#ff6a7a"; g.fillRect(e.x - 22, e.y + e.r + 6, 44 * Math.max(0, e.hp / e.max), 5);
      g.font = "12px sans-serif"; g.textAlign = "center";
      if (e.yin) { g.fillStyle = "#9ad0ff"; g.fillText("陰".repeat(e.yin), e.x, e.y + e.r + 22); }
      if (e.mark) { g.fillStyle = "#ffe08a"; g.font = "bold 13px sans-serif"; g.fillText("帳 " + e.mark.rec, e.x, e.y - e.r - 20); }
      if (e.seal) { g.fillStyle = "#ff9ad8"; g.font = "bold 13px sans-serif"; g.fillText("封存 " + e.seal.rec, e.x, e.y + e.r + 36); }
      if (e.dot && e.dot.end > t) { g.fillStyle = "#c070ff"; g.fillText("毒", e.x + e.r + 8, e.y - e.r); }
      if (e.grav) { g.fillStyle = "#e8d8a8"; g.font = "bold 13px sans-serif"; g.fillText("引力 " + e.grav, e.x, e.y - e.r - 34); }
    });
    // 玩家
    glowDot(P.x, P.y, 34, "rgba(255,240,200,.6)", 0.7);
    g.fillStyle = "#fff3d6"; g.beginPath(); g.arc(P.x, P.y, P.r, 0, TAU); g.fill();
    g.strokeStyle = "#ffb020"; g.lineWidth = 3; g.stroke();
    if (lib) lib.draw(g);
    // 數字
    pops.forEach(p => {
      const k = p.t / 0.9;
      g.globalAlpha = 1 - k * k; g.font = (p.big ? "bold 22px" : "bold 15px") + " sans-serif"; g.textAlign = "center";
      g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.7)"; g.strokeText(p.txt, p.x, p.y - k * 34);
      g.fillStyle = p.col; g.fillText(p.txt, p.x, p.y - k * 34); g.globalAlpha = 1;
    });
  }
  requestAnimationFrame(step);
})();

;/* ── player/moba-demo.js ── */
/* 施放方式提案:參考 MOBA 電腦遊戲和手遊常見的施放方式(只參考玩法和手感,不照抄任何遊戲的名字和長相)。
   使用者 12/23 定的規則(地下城設計文件〈0. 改之前先知道〉第 17 點):
   卡牌出一次就放完,不能壓著蓄力、不能再按一次發動或返回、沒有充能格;都自動瞄準;
   盡量讓角色邊走邊打,也可以有「跟著角色、範圍內自動攻擊」的招。
   所以這裡每一招都是按一下就放完,後面的動作(返回、連射、再衝、引爆)全部自動接上;
   需要方向的自動對準怪(最近的、最密的一群,或最遠的那隻),出手前地上閃一下這招的範圍。
   二十五招各用一種施放方式(最後三招:跟隨靈狐、連鎖閃電、邊走邊撒地雷)。這只是給人看手感的試作,數值照「改前大約打多少」去配;
   真的放進秘儀地城要照遊戲的韌性、抗性、連擊重新調。
   需要 vfx-sprite.js(window.VFX)。頁面上要有 #moba 區塊(見 index.html)。 */
(() => {
  const $q = s => document.querySelector(s);
  const box = $q("#moba");
  if (!box || !window.VFX) return;
  const cv = $q("#mobacv"), g = cv.getContext("2d");
  const W = cv.width, H = cv.height, U = 48;           // 1 格 = 48 像素(跟地上的格線一樣)
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* aim:怎麼自動對準。near 最近、dense 最密的一群、far 射程內最遠、self 自己 */
  const SK = [
    { id: "ox", mode: "charge", aim: "near", school: "干支", name: "鐵牛衝鋒 → 照距離衝鋒", col: "#ffcf7a", range: 7,
      how: "出牌就衝:自動衝到剛好穿過最近那隻怪的距離(3~7 格),不用蓄力、不會停下來。",
      now: "鐵牛往前衝 5 格,撞到的怪 24 點並撞飛。",
      next: "怪越遠衝越遠、越痛:18 點(3 格)到 30 點(7 格),撞飛照舊。",
      bal: "怪在 5 格左右時跟改前一樣 24 點;遠一點的怪打得痛一點。" },
    { id: "kun", mode: "vector", aim: "near", school: "易經", name: "黃土牆 → 自動擋線立牆", col: "#e0c070", range: 6,
      how: "按一下:在你和最近的怪中間、橫著立起一道牆,把牠和牠的子彈擋在外面。",
      now: "前方隆起一道 3.6 格長的黃土牆 4 秒,擋子彈,碰到牆的怪記一陰。",
      next: "牆自動立在你和最近那隻怪的中間、正對著牠,剛好擋住牠衝過來和射過來的方向。",
      bal: "長度、時間、記陰都不變,只是位置自動對準。" },
    { id: "star", mode: "loc", aim: "dense", school: "塔羅", name: "星星 → 自動找怪群落下", col: "#ffe89a", range: 8,
      how: "按一下:流星自動砸向 8 格內怪最密的那一群,先出現 0.6 秒的影子再砸下。",
      now: "流星砸向目標區域 28 點(2~5 段)。",
      next: "自動挑一次能砸到最多隻的地方;砸下前有影子,看得出會打到誰。",
      bal: "傷害不變;多了 0.6 秒延遲,換來每次都砸在怪最多的地方。" },
    { id: "ehwaz", mode: "recast", aim: "near", school: "盧恩", name: "馬 Ehwaz → 瞬移後自動返回", col: "#9fe0ff", range: 4,
      how: "出牌:朝最近的怪瞬移最多 4 格,原地留一枚符文;2.5 秒後自動飛回符文,路上的怪各 10 點。",
      now: "向前瞬移 4 格。",
      next: "衝進怪群打一下,不用再按就會自己退回原本安全的地方;回程會打穿路上的怪。",
      bal: "改前沒有傷害;回程 10 點是「進去又出來」的獎勵,但 2.5 秒後一定會被拉回去。" },
    { id: "azoth", mode: "ammo", aim: "near", school: "煉金", name: "靈汞 → 三發自動分射", col: "#d8e8ff", range: 8,
      how: "出牌後 0.6 秒內自動連射三顆汞珠,每顆挑不同的怪打(最近的三隻),邊走邊射。",
      now: "一次射出三發高速汞珠,各 10 點,每發可再穿 1 隻。",
      next: "三發分開對準不同的怪,不會三發都打在同一隻身上;射的時候可以繼續走。",
      bal: "總量一樣 30 點,只是分給三隻。" },
    { id: "gebo", mode: "hook", aim: "near", school: "盧恩", name: "禮物 Gebo → 鉤爪", col: "#7ad0ff", range: 7,
      how: "按一下:鉤爪丟向 7 格內最近的怪;小怪拉到身邊,精英或 Boss 改成把你拉過去。",
      now: "勾索 5 點,把最近的怪拉近 3 格。",
      next: "鉤中小怪拉到身邊並 8 點;鉤中大怪就把你拉過去,變成突進招。",
      bal: "多了「拉自己過去」的用法;傷害從 5 提到 8。" },
    { id: "ding", mode: "channel", aim: "near", school: "干支", name: "燭龍 → 邊走邊噴的追蹤火光", col: "#ff9a4a", range: 6,
      how: "出牌:燭龍跟著你噴火 1.5 秒,火光自動慢慢轉向最近的怪;噴火時照常走路。",
      now: "燭龍吐出 1.5 秒火光束,自動左右掃過前方 6 格,同一隻怪每 0.25 秒 5 點。",
      next: "火光會追著怪轉,不會掃空;你可以邊走邊噴。",
      bal: "時間和每 0.25 秒 5 點都不變,只是不會掃空。" },
    { id: "sag", mode: "snipe", aim: "far", school: "占星", name: "射手 → 遠距神箭", col: "#ffb070", range: 14,
      how: "按一下:神箭自動對準 14 格內最遠的那隻怪,穿透路上的每一隻,飛越遠越痛。",
      now: "射出 10 點追蹤火箭,遠處落下火雨,火海每秒 8 點 3 秒。",
      next: "神箭穿透一排:近處 10 點,每飛 1 格 +1 點(最多 22 點);落地的地方照舊下火雨。",
      bal: "近身打跟改前一樣 10 點;站遠一點打才拿得到多的。" },
    { id: "emperor", mode: "leap", aim: "dense", school: "塔羅", name: "皇帝 → 跳進怪群", col: "#ffd060", range: 5,
      how: "按一下:自動跳到 5 格內怪最密的地方,飛在空中 0.4 秒不會被打,落地前地上先畫出落地圈。",
      now: "皇帝躍向前方 2.4 格砸下,22 點並把周圍的怪震開。",
      next: "自動跳到最划算的地方,最遠 5 格;落地圈先畫出來。",
      bal: "傷害和震開不變;多了選位置和空中 0.4 秒無敵。" },
    { id: "xun", mode: "toggle", aim: "self", school: "易經", name: "巽 → 跟著走的旋風圈", col: "#b8ffd0", range: 2,
      how: "出牌:身邊 2 格圍起一圈旋風,跟著你走 4 秒,圈裡的怪每 0.5 秒自動挨 3 點、記一陰並被推開。",
      now: "小旋風在身邊 1.8 格外繞轉 3 秒,彈開子彈,掃到的怪記一陰並推開。",
      next: "從 3 秒變 4 秒,範圍變成整圈都算;你走到哪、圈就跟到哪,走進怪群就會自己打。",
      bal: "每秒 6 點,4 秒共 24 點;多出來的 1 秒換掉「只掃到外圈」。" },
    /* ── 第二批:再多八種 ── */
    { id: "jera", mode: "trap", aim: "near", school: "盧恩", name: "收穫 Jera → 預判陷阱", col: "#a8e070", range: 6,
      how: "按一下:陷阱自動丟到最近那隻怪「1 秒後會走到的地方」,落地 0.3 秒後生效。",
      now: "前方埋下荊棘陷阱(6 秒),怪踩到就長出荊棘:8 點並纏住,之後每秒 5 點 3 秒。",
      next: "陷阱丟在怪的前進路線上,幾乎一定會被踩到;傷害照舊。",
      bal: "傷害不變,命中率變高;只能埋一個,舊的會消失。" },
    { id: "mars", mode: "summon", aim: "near", school: "占星", name: "火星 → 跟著飛的火箭砲台", col: "#ff7a5a", range: 7,
      how: "出牌:一座火星小砲台飛在你肩膀旁邊 5 秒,跟著你走,每 1 秒自動對最近的怪射一枚火箭(6 點)。",
      now: "連發 5 枚微型火箭,每枚 6 點;熱度每 20 點多 1 枚。",
      next: "5 枚火箭變成跟著你的砲台,你走到哪就打到哪;熱度多 1 枚的規則照舊(砲台多射 1 秒)。",
      bal: "總量一樣 30 點,只是分 5 秒打完。" },
    { id: "nauthiz", mode: "detonate", aim: "near", school: "盧恩", name: "匱乏 Nauthiz → 標記後自動連爆", col: "#c890ff", range: 6,
      how: "出牌:詛咒最近的 3 隻怪,1.5 秒後印記一起自動炸開,每多一個印記每個多炸 4 點。",
      now: "詛咒前方目標:攻擊力減半、抗性 -25% 5 秒,印記結束時炸開 14 點。",
      next: "一次詛咒 3 隻,1.5 秒後一起炸;攻擊力減半照舊(只到爆炸為止)。",
      bal: "3 隻一起炸每隻 22 點;只有 1 隻時跟改前一樣 14 點;減攻擊從 5 秒縮成 1.5 秒來平衡。" },
    { id: "horse", mode: "reset", aim: "near", school: "干支", name: "天馬 → 打倒就自動再衝", col: "#ff9a3a", range: 5,
      how: "出牌:穿過最近的怪衝 4.5 格,沿路 16 點;這一衝打倒了怪,就自動轉向 5 格內最近的下一隻再衝(最多連 3 衝)。",
      now: "天馬穿過一排怪衝 4.5 格,沿路 16 點,身後火路燒 2 秒。",
      next: "收掉殘血的怪會自己接著衝下一隻,不用再出牌。",
      bal: "每衝一次傷害不變;只有打倒怪才會再衝,打不倒就跟改前一樣。" },
    { id: "tower", mode: "global", aim: "self", school: "塔羅", name: "塔 → 全場依序落雷", col: "#c0d8ff", range: 99,
      how: "按一下:全場每隻怪腳下先出現雷圈,從最近到最遠一隻一隻劈下來(每隻隔 0.08 秒)。",
      now: "自己受 5 點傷,全場怪物受 30 點雷擊(同時)。",
      next: "全場一樣 30 點,但改成由近到遠一道一道劈,看得到是一個一個打到的。",
      bal: "傷害不變,只是分開劈,最遠那隻晚不到 1 秒。" },
    { id: "thurisaz", mode: "knockup", aim: "near", school: "盧恩", name: "巨人 Thurisaz → 地刺擊飛", col: "#d8b080", range: 6,
      how: "按一下:地刺朝最近的怪一路往前竄出 6 格,被刺到的怪 15 點並擊飛 0.6 秒(浮在空中不能動、不能打)。",
      now: "前方地面一排地刺,15 點,削韌 ×2。",
      next: "地刺一節一節往前竄,打到的怪被擊飛 0.6 秒;削韌照舊。",
      bal: "傷害不變;多了 0.6 秒擊飛,讓你接下一招。" },
    { id: "rabbit", mode: "escape", aim: "self", school: "干支", name: "月兔 → 自動跳離怪群", col: "#f0e8ff", range: 6,
      how: "出牌:自動往「遠離 6 格內怪群中心」的方向跳開 3.5 格(會避開場地邊緣),原地留下月兔替身 2.5 秒把怪吸過去。",
      now: "往後跳 3.5 格,原地留下月兔替身吸引怪物 2.5 秒。",
      next: "方向改成看整群怪,不是只看最近的一隻;後期怪聚成一團跟著你跑時,一定是往沒有怪的那邊逃。(使用者 12/23:跟怪換位置不適合,怪聚在一起時換過去會直接吃大量傷害,已拿掉)",
      bal: "沒有傷害,跟改前一樣是逃跑招。" },
    { id: "devil", mode: "tether", aim: "near", school: "塔羅", name: "惡魔 → 拉不斷的鎖鏈", col: "#ff6a8a", range: 5,
      how: "按一下:鎖鏈連住最近的怪,每 0.25 秒吸 4 點血;牠撐 1.5 秒都沒跑出 5 格,鎖鏈收緊暈 1 秒並再 12 點;跑出去鎖鏈就斷。",
      now: "惡魔鎖鏈連住前方 1 秒,每 0.25 秒吸 4 點血;之後 3 秒受到的傷害 +30%。",
      next: "連住的時間拉長到 1.5 秒,撐滿多一下暈和 12 點;受傷 +30% 照舊。",
      bal: "撐滿比改前多 12 點和 1 秒暈;怪跑掉就少拿。" },
    /* ── 第三批:邊走邊打(跟著角色、範圍內自動攻擊) ── */
    { id: "pisces", mode: "barrage", aim: "self", school: "占星", name: "雙魚 → 邊走邊自動連射", col: "#8ad8ff", range: 5,
      how: "出牌:3 秒內每 0.3 秒自動朝 5 格內隨機一隻怪射一條追蹤水魚(4 點),你照常走路;怪越多分得越散。",
      now: "(新招提案,參考 MOBA 裡「放了之後角色範圍內自動攻擊」的大招)",
      next: "走進怪群就會一直打,不用對準;適合拿來當占星的熱度來源(每條 +1 熱度)。",
      bal: "3 秒共 10 條、40 點,跟一般大招同級;分散打很多隻時每隻比較少。" },
    { id: "sowilo", mode: "orbit", aim: "self", school: "盧恩", name: "太陽 Sowilo → 環繞符石", col: "#ffe070", range: 1.6,
      how: "出牌:三顆太陽符石繞著你轉 4 秒(半徑 1.6 格),碰到的怪每 0.5 秒 6 點並削韌。",
      now: "(新招提案)",
      next: "繞著走進怪群就會一直磨,適合盧恩的擊破:削韌多、單次傷害低。",
      bal: "貼著一隻怪 4 秒最多 48 點,但要自己走過去貼。" },
    { id: "sulfur", mode: "trail", aim: "self", school: "煉金", name: "硫磺 → 走過的路燒起來", col: "#ffb040", range: 0.8,
      how: "出牌:4 秒內你走過的地方留下一條硫磺火路(每段燒 2.5 秒),踩到的怪每 0.5 秒 4 點並疊一層燃燒。",
      now: "(新招提案)",
      next: "繞著怪跑一圈就把牠們圍在火裡;煉金的疊層引爆可以拿來配。",
      bal: "站著不動火路很短;要一直走才划算。" },
    { id: "zhen", mode: "pulse", aim: "self", school: "易經", name: "震 → 跟著走的雷圈", col: "#c0b0ff", range: 2.2,
      how: "出牌:3 秒內每 0.75 秒以你為中心炸一圈雷(2.2 格),圈裡的怪各 10 點並記一陽。",
      now: "(新招提案)",
      next: "4 次雷圈都跟著你的位置炸,走到怪多的地方再炸;一隻怪最多記 4 陽,剛好湊成卦象。",
      bal: "4 次共 40 點,跟其他大招同級;只打得到身邊 2.2 格。" },
    { id: "moon", mode: "pet", aim: "self", school: "塔羅", name: "月亮 → 跟著走的靈狐", col: "#d0c8ff", range: 2.5,
      how: "出牌:召喚一隻月光靈狐跟在你身邊 5 秒,每 0.6 秒自動撲咬 2.5 格內最近的怪(8 點),你走到哪牠跟到哪。",
      now: "(新招提案)",
      next: "像寵物一樣幫你打,你可以專心走位閃子彈。",
      bal: "5 秒最多 8 口、64 點;怪不在身邊就咬不到,要帶牠走進去。" },
    { id: "uranus", mode: "chain", aim: "near", school: "占星", name: "天王星 → 連鎖閃電", col: "#9ae0ff", range: 6,
      how: "出牌:閃電自動打最近的怪,再跳到 3 格內下一隻沒被打過的怪,最多跳 5 隻,一隻比一隻少 2 點(12、10、8、6、4)。",
      now: "(新招提案,使用者 12/22 提過「在數個敵人身上彈射 X 次」)",
      next: "怪擠在一起時一張牌打一整串;不用瞄準。",
      bal: "全中共 40 點;怪散開就跳不過去。" },
    { id: "powder", mode: "mines", aim: "self", school: "煉金", name: "爆裂粉 → 邊走邊撒地雷", col: "#ffcf5a", range: 1,
      how: "出牌:3 秒內每 0.5 秒在你腳下留一顆地雷(最多 6 顆,放 6 秒),怪碰到就炸,1 格內 12 點。",
      now: "(新招提案)",
      next: "被怪追的時候一邊跑一邊撒,追在後面的怪會一路踩雷。",
      bal: "6 顆全踩到 72 點,但要怪跟在你後面才踩得到。" },
  ];

  let lib = null;
  VFX.load("library/manifest.json", { quality: "half" }).then(l => {
    lib = l;
    lib.preload(["hit_spark", "rock_burst", "meteor_shower", "summon_flash", "dust_ring", "wind_slash", "fire_burst",
      "ground_crack", "defeat_poof", "crit_flash", "quake_stomp", "lightning_strike", "spike_trap", "dark_burst",
      "global_lightning_strike", "mark_rune_detonate", "trap_snap", "dash_afterimage_trail",
      "whirl_aura", "sulfur_flames", "thunder_pulse", "spirit_fox_bite", "chain_lightning_hop", "powder_mine"]).catch(() => {});
  }).catch(() => {});
  /* 低畫質不畫地上一格一格的循環裝飾(火路、地雷),只留程式畫的小光點,省掉一堆同時在播的圖 */
  const rich = () => lib && lib.tier && lib.tier.trail > 0;
  /* 跟著角色走的循環特效(光環):每一格把位置設成角色腳下,時間到就停 */
  let follows = [];
  const follow = (id, s, dur) => { if (lib && lib.byId[id]) lib.spawn(id, { x: P.x, y: P.y, scale: s, loop: true }).then(e => follows.push({ e, end: t + dur })).catch(() => {}); };
  const fx = (id, x, y, s, o) => { if (lib && lib.byId[id]) lib.spawn(id, Object.assign({ x, y, scale: s || 0.5 }, o || {})).catch(() => {}); };

  /* ---- 場上 ---- */
  const P = { x: 200, y: H / 2, tx: 200, ty: H / 2, r: 16, dash: null, trail: [], lift: 0 };
  let decoy = null, beamsLater = [], foes = [], pops = [], bolts = [], later = [], walls = [], marks = [], beams = [], flashes = [], turrets = [], tethers = [], t = 0;
  const spawnFoe = (elite) => ({ hx: rand(460, W - 80), hy: rand(80, H - 80), x: 0, y: 0, vx: rand(-20, 20), vy: rand(-20, 20),
    r: elite ? 30 : 20, hp: elite ? 400 : 120, max: elite ? 400 : 120, elite: !!elite, hit: 0, yin: 0, kb: null, dead: 0, burn: 0, air: 0, curse: 0, stun: 0 });
  const place = e => { e.x = e.hx; e.y = e.hy; return e; };
  const reset = () => { foes = []; for (let i = 0; i < 6; i++) foes.push(place(spawnFoe(i === 0))); bolts = []; later = []; walls = []; marks = []; beams = []; turrets = []; tethers = []; };
  reset();
  const alive = () => foes.filter(e => !e.dead);
  const nearest = (from, range, skip) => alive().filter(e => (!range || dist(from, e) < range) && !(skip && skip.includes(e))).sort((a, b) => dist(from, a) - dist(from, b))[0];
  const after = (s, fn) => later.push({ at: t + s, fn });
  const pop = (x, y, txt, col, big) => pops.push({ x, y, txt, col, big, t: 0 });
  let killed = 0;
  function damage(e, n, col, big) {
    if (!e || e.dead) return;
    n = Math.max(1, Math.round(n)); e.hp -= n; e.hit = 0.15;
    pop(e.x + rand(-8, 8), e.y - e.r - 6, String(n), col || "#fff", big);
    if (e.hp <= 0) { e.dead = 1; killed++; fx("defeat_poof", e.x, e.y, 0.45); after(1.3, () => Object.assign(e, place(spawnFoe(e.elite)))); }
  }
  const knock = (e, from, d) => { const a = Math.atan2(e.y - from.y, e.x - from.x); e.kb = { vx: Math.cos(a) * d * 6, vy: Math.sin(a) * d * 6, t: 0.16 }; };
  const segD = (p, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1, k = clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / l2, 0, 1);
    return Math.hypot(p.x - a.x - vx * k, p.y - a.y - vy * k); };
  const inArena = p => ({ x: clamp(p.x, 30, W - 30), y: clamp(p.y, 30, H - 30) });

  /* ---- 自動對準 ---- */
  function target(s) {
    const R = s.range * U;
    if (s.aim === "self") return { pt: { x: P.x, y: P.y }, ang: 0, d: 0 };
    let e = null;
    if (s.aim === "far") e = alive().filter(f => dist(P, f) < R).sort((a, b) => dist(P, b) - dist(P, a))[0];
    else if (s.aim === "dense") {
      let best = -1;
      alive().filter(f => dist(P, f) < R + 1.5 * U).forEach(f => { const n = alive().filter(o => dist(o, f) < 1.7 * U).length; if (n > best) { best = n; e = f; } });
      if (e) { const grp = alive().filter(o => dist(o, e) < 1.7 * U); e = { x: grp.reduce((a, o) => a + o.x, 0) / grp.length, y: grp.reduce((a, o) => a + o.y, 0) / grp.length, group: grp }; }
    } else e = nearest(P, R) || nearest(P);
    if (!e) return { pt: { x: P.x + R * 0.6, y: P.y }, ang: 0, d: R * 0.6, e: null };
    const ang = Math.atan2(e.y - P.y, e.x - P.x), d = Math.min(R, dist(P, e));
    return { pt: { x: P.x + Math.cos(ang) * d, y: P.y + Math.sin(ang) * d }, ang, d, e };
  }
  /* 出手前地上閃一下這招的範圍(遊戲裡也是這樣讓人看懂打哪裡) */
  const flashShape = (o) => flashes.push(Object.assign({ t0: t, life: 0.3 }, o));

  /* ---- 每一招 ---- */
  const ST = {};
  const st = id => ST[id] || (ST[id] = { until: 0, acc: 0 });
  function cast(s, o) {
    const S = st(s.id), ai = target(s);
    switch (s.mode) {
      case "charge": {
        const len = clamp(ai.d + 0.6 * U, 3 * U, 7 * U), k = (len - 3 * U) / (4 * U), dmg = Math.round(18 + 12 * k);
        flashShape({ kind: "line", x: P.x, y: P.y, ang: ai.ang, len, w: 44, col: s.col, life: 0.2 });
        after(0.05, () => {
          const to = inArena({ x: P.x + Math.cos(ai.ang) * len, y: P.y + Math.sin(ai.ang) * len }), from = { x: P.x, y: P.y }, hit = new Set();
          P.dash = { fx: P.x, fy: P.y, tx: to.x, ty: to.y, t: 0, d: 0.22, on: () => alive().forEach(e => {
            if (!hit.has(e) && segD(e, from, P) < e.r + 22) { hit.add(e); damage(e, dmg, s.col, true); knock(e, P, 90); fx("rock_burst", e.x, e.y, 0.32); } }) };
          fx("dust_ring", from.x, from.y, 0.35);
        });
        break;
      }
      case "vector": {
        const c = ai.e ? { x: P.x + Math.cos(ai.ang) * ai.d * 0.55, y: P.y + Math.sin(ai.ang) * ai.d * 0.55 } : ai.pt, a = ai.ang + Math.PI / 2, L = 3.6 * U;
        walls.push({ a: { x: c.x - Math.cos(a) * L / 2, y: c.y - Math.sin(a) * L / 2 }, b: { x: c.x + Math.cos(a) * L / 2, y: c.y + Math.sin(a) * L / 2 }, end: t + 4, col: s.col, touched: new Set() });
        fx("ground_crack", c.x, c.y, 0.45, { rotation: a });
        break;
      }
      case "loc": {
        const c = ai.e ? { x: ai.e.x, y: ai.e.y } : ai.pt;
        marks.push({ x: c.x, y: c.y, r: 1.6 * U, end: t + 0.6, dur: 0.6, col: s.col, kind: "shadow" });
        after(0.6, () => {
          fx("meteor_shower", c.x, c.y - 30, 0.5); fx("crit_flash", c.x, c.y, 0.45);
          const seg = 2 + Math.floor(Math.random() * 4);
          alive().filter(e => dist(e, c) < 1.6 * U + e.r).forEach(e => damage(e, 28 * seg / 3.5, s.col, true));
          pop(c.x, c.y - 60, seg + " 段", s.col, true);
        });
        break;
      }
      case "recast": {
        const rune = { x: P.x, y: P.y }; fx("summon_flash", P.x, P.y, 0.35);
        const go = Math.min(4 * U, Math.max(0, ai.d - 40));
        const to = inArena({ x: P.x + Math.cos(ai.ang) * go, y: P.y + Math.sin(ai.ang) * go });
        P.trail.push({ x: P.x, y: P.y, a: 1 }); P.x = P.tx = to.x; P.y = P.ty = to.y; fx("summon_flash", P.x, P.y, 0.3);
        S.rune = rune; S.back = t + 2.5;
        marks.push({ x: rune.x, y: rune.y, r: 22, end: t + 2.5, dur: 2.5, col: s.col, kind: "rune" });
        after(2.5, () => {
          const from = { x: P.x, y: P.y }, hit = new Set();
          P.dash = { fx: P.x, fy: P.y, tx: rune.x, ty: rune.y, t: 0, d: 0.18, on: () => alive().forEach(e => {
            if (!hit.has(e) && segD(e, from, P) < e.r + 20) { hit.add(e); damage(e, 10, s.col); fx("wind_slash", e.x, e.y, 0.3); } }) };
          S.rune = null; S.back = 0;
        });
        break;
      }
      case "ammo": {
        const L = alive().filter(f => dist(P, f) < s.range * U).sort((a, b) => dist(P, a) - dist(P, b)).slice(0, 3);
        for (let i = 0; i < 3; i++) after(i * 0.2, () => {
          const e = L.length ? (L[i % L.length].dead ? nearest(P, s.range * U) : L[i % L.length]) : nearest(P);
          const a = e ? Math.atan2(e.y - P.y, e.x - P.x) : ai.ang;
          flashShape({ kind: "line", x: P.x, y: P.y, ang: a, len: s.range * U, w: 18, col: s.col, life: 0.2 });
          bolts.push({ x: P.x, y: P.y, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, life: s.range * U / 900, col: s.col, pierce: 1, dmg: 10, hit: new Set(), r: 8 });
        });
        break;
      }
      case "hook":
        flashShape({ kind: "line", x: P.x, y: P.y, ang: ai.ang, len: s.range * U, w: 26, col: s.col });
        bolts.push({ x: P.x, y: P.y, vx: Math.cos(ai.ang) * 1000, vy: Math.sin(ai.ang) * 1000, life: s.range * U / 1000, col: s.col, hook: true, hit: new Set(), r: 12 });
        break;
      case "channel":
        S.chan = { t0: t, ang: ai.ang, acc: 0.25 };
        break;
      case "snipe":
        flashShape({ kind: "line", x: P.x, y: P.y, ang: ai.ang, len: s.range * U, w: 10, col: s.col });
        bolts.push({ x: P.x, y: P.y, ox: P.x, oy: P.y, vx: Math.cos(ai.ang) * 1300, vy: Math.sin(ai.ang) * 1300, life: s.range * U / 1300, col: s.col,
          pierce: 99, snipe: true, hit: new Set(), r: 10, onEnd: b => { marks.push({ x: b.x, y: b.y, r: 1.2 * U, end: t + 3, col: "#ff7a3a", kind: "burn" }); fx("fire_burst", b.x, b.y, 0.4); } });
        break;
      case "leap": {
        const c = inArena(ai.e ? { x: ai.e.x, y: ai.e.y } : ai.pt);
        marks.push({ x: c.x, y: c.y, r: 1.8 * U, end: t + 0.4, dur: 0.4, col: s.col, kind: "land" });
        P.dash = { fx: P.x, fy: P.y, tx: c.x, ty: c.y, t: 0, d: 0.4, arc: true };
        after(0.4, () => { fx("quake_stomp", c.x, c.y, 0.5); alive().filter(e => dist(e, c) < 1.8 * U + e.r).forEach(e => { damage(e, 22, s.col, true); knock(e, c, 80); }); });
        break;
      }
      case "toggle":
        S.until = t + 4; S.acc = 0.5; follow("whirl_aura", 0.62, 4);
        break;
      case "trap": {
        const e = ai.e, c = inArena(e ? { x: e.x + e.vx * 1 + (e.hx - e.x) * 0.4, y: e.y + e.vy * 1 + (e.hy - e.y) * 0.4 } : ai.pt);
        marks = marks.filter(m => m.kind !== "trap");
        marks.push({ x: c.x, y: c.y, r: 0.9 * U, end: t + 6, armed: t + 0.3, col: s.col, kind: "trap" });
        flashShape({ kind: "circle", x: c.x, y: c.y, r: 0.9 * U, col: s.col });
        break;
      }
      case "summon":
        turrets.push({ x: P.x + 30, y: P.y - 30, end: t + 5, next: t + 0.3, col: s.col, follow: true });
        fx("summon_flash", P.x + 30, P.y - 30, 0.35);
        break;
      case "detonate": {
        const L = alive().filter(e => dist(P, e) < s.range * U).sort((a, b) => dist(P, a) - dist(P, b)).slice(0, 3);
        L.forEach(e => { e.curse = t + 1.5; flashShape({ kind: "circle", x: e.x, y: e.y, r: e.r + 10, col: s.col }); });
        after(1.5, () => {
          const live = L.filter(e => !e.dead), n = live.length;
          live.forEach(e => { damage(e, 14 + 4 * (n - 1), s.col, true); e.curse = 0; fx("mark_rune_detonate", e.x, e.y, 0.35); });
          if (n) pop(P.x, P.y - 40, n + " 個印記一起炸", s.col, true);
        });
        break;
      }
      case "reset": {
        const n = (o && o.n) || 1;
        const from = { x: P.x, y: P.y }, len = 4.5 * U, to = inArena({ x: P.x + Math.cos(ai.ang) * len, y: P.y + Math.sin(ai.ang) * len }), hit = new Set(), k0 = killed;
        P.dash = { fx: P.x, fy: P.y, tx: to.x, ty: to.y, t: 0, d: 0.2, on: () => alive().forEach(e => {
          if (!hit.has(e) && segD(e, from, P) < e.r + 22) { hit.add(e); damage(e, 16, s.col, true); fx("fire_burst", e.x, e.y, 0.3); } }) };
        marks.push({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, r: 0, end: t + 2, col: "#ff7a3a", kind: "fireroad", a: from, b: to });
        fx("dash_afterimage_trail", from.x, from.y, 0.4, { rotation: ai.ang });
        after(0.25, () => {
          if (killed > k0 && n < 3 && nearest(P, 5 * U)) { pop(P.x, P.y - 46, "打倒了!自動再衝", s.col, true); after(0.1, () => cast(s, { n: n + 1 })); }
        });
        break;
      }
      case "global": {
        const L = alive().sort((a, b) => dist(P, a) - dist(P, b));
        L.forEach((e, i) => { marks.push({ x: e.x, y: e.y, r: e.r + 14, end: t + 0.3 + i * 0.08, dur: 0.3 + i * 0.08, col: s.col, kind: "land", follow: e });
          after(0.3 + i * 0.08, () => { if (!e.dead) { damage(e, 30, s.col, true); fx("global_lightning_strike", e.x, e.y, 0.4); } }); });
        pop(P.x, P.y - 40, "-5", "#ff6a6a");
        break;
      }
      case "knockup": {
        const n = 8;
        for (let i = 1; i <= n; i++) after(i * 0.05, () => {
          const x = P.x + Math.cos(ai.ang) * i * 0.75 * U, y = P.y + Math.sin(ai.ang) * i * 0.75 * U;
          flashShape({ kind: "spike", x, y, r: 0.6 * U, col: s.col, life: 0.4 });
          alive().filter(e => dist(e, { x, y }) < e.r + 0.6 * U && !(e.upT > t - 0.4)).forEach(e => { e.upT = t; e.air = t + 0.6; damage(e, 15, s.col, true); fx("rock_burst", e.x, e.y, 0.3); });
        });
        break;
      }
      case "escape": {
        const L = alive().filter(e => dist(P, e) < s.range * U);
        let ang;
        if (L.length) { const cx = L.reduce((a, e) => a + e.x, 0) / L.length, cy = L.reduce((a, e) => a + e.y, 0) / L.length; ang = Math.atan2(P.y - cy, P.x - cx); }
        else ang = Math.PI;
        /* 撞牆就轉一點,找一個跳得滿的方向 */
        let to = null;
        for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const q = { x: P.x + Math.cos(ang + da) * 3.5 * U, y: P.y + Math.sin(ang + da) * 3.5 * U };
          if (q.x > 30 && q.x < W - 30 && q.y > 30 && q.y < H - 30) { to = q; break; } }
        to = to || inArena({ x: P.x + Math.cos(ang) * 3.5 * U, y: P.y + Math.sin(ang) * 3.5 * U });
        marks.push({ x: P.x, y: P.y, r: 18, end: t + 2.5, col: s.col, kind: "decoy" });
        decoy = { x: P.x, y: P.y, end: t + 2.5 };
        fx("summon_flash", P.x, P.y, 0.35);
        P.dash = { fx: P.x, fy: P.y, tx: to.x, ty: to.y, t: 0, d: 0.22 };
        break;
      }
      case "tether": {
        const e = ai.e; if (!e || dist(P, e) > s.range * U) { pop(P.x, P.y - 40, "5 格內沒有怪", "#ffb0b0"); break; }
        tethers.push({ e, t0: t, acc: 0, col: s.col });
        break;
      }
      case "barrage": {
        for (let i = 0; i < 10; i++) after(i * 0.3, () => {
          const L = alive().filter(f => dist(P, f) < s.range * U); if (!L.length) return;
          const e = L[Math.floor(Math.random() * L.length)], a = Math.atan2(e.y - P.y, e.x - P.x) + rand(-0.8, 0.8);
          bolts.push({ x: P.x, y: P.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, life: 1.4, col: s.col, pierce: 0, dmg: 4, hit: new Set(), r: 7, home: e });
        });
        S.until = t + 3;
        if (!nearest(P, s.range * U)) pop(P.x, P.y - 44, "走近怪群就會自己打", s.col, true);
        break;
      }
      case "orbit": S.until = t + 4; S.hitT = new Map(); break;
      case "pet": S.until = t + 5; S.pet = { x: P.x - 30, y: P.y + 20, next: t + 0.3, bite: 0 }; fx("summon_flash", P.x - 30, P.y + 20, 0.3); break;
      case "chain": {
        let from = { x: P.x, y: P.y }, e = ai.e && dist(P, ai.e) < s.range * U ? ai.e : null; const done = [];
        for (let i = 0; i < 5 && e; i++) {
          const a = from, b = e, n = 12 - 2 * i;
          done.push(e);
          after(i * 0.09, () => { beamsLater.push({ a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y }, end: t + 0.18, col: s.col }); damage(b, n, s.col, true); fx("hit_spark", b.x, b.y, 0.3);
            fx("chain_lightning_hop", a.x, a.y, Math.max(0.15, dist(a, b) / 440), { rotation: Math.atan2(b.y - a.y, b.x - a.x) }); });
          from = e; e = nearest(e, 3 * U, done);
        }
        if (!done.length) pop(P.x, P.y - 40, "6 格內沒有怪", "#ffb0b0");
        break;
      }
      case "mines":
        for (let i = 0; i < 6; i++) after(i * 0.5, () => { const m = { x: P.x, y: P.y, r: 0.35 * U, end: t + 6, armed: t + 0.3, col: s.col, kind: "mine" }; marks.push(m);
          if (rich() && lib.byId.powder_mine) lib.spawn("powder_mine", { x: m.x, y: m.y, scale: 0.28, loop: true }).then(e => follows.push({ e, end: m.end, still: true, mark: m })).catch(() => {}); });
        break;
      case "trail": S.until = t + 4; S.last = { x: P.x, y: P.y }; break;
      case "pulse":
        for (let i = 0; i < 4; i++) after(i * 0.75, () => {
          flashShape({ kind: "circle", x: P.x, y: P.y, r: 2.2 * U, col: s.col, life: 0.35 });
          fx("thunder_pulse", P.x, P.y, 0.62);
          alive().filter(e => dist(e, P) < 2.2 * U + e.r).forEach(e => { damage(e, 10, s.col, true); e.yang = Math.min(4, (e.yang || 0) + 1); });
        });
        break;
    }
  }

  /* ---- 介面:點招式名字 = 選這招並放一次;放招鈕 = 再放一次;Q 也可以 ---- */
  const list = $q("#mobalist"), info = $q("#mobainfo");
  let cur = SK[0];
  function show(s) {
    cur = s;
    for (const b of list.children) b.setAttribute("aria-pressed", String(b.dataset.id === s.id));
    info.textContent = "";
    const add = (lab, txt) => { const p = document.createElement("p"); const b = document.createElement("b"); b.textContent = lab; p.append(b, txt); info.append(p); };
    add("流派：", s.school); add("怎麼放：", s.how); add("現在：", s.now); add("提案：", s.next); add("數值：", s.bal);
  }
  SK.forEach(s => { const b = document.createElement("button"); b.textContent = s.name; b.dataset.id = s.id; b.onclick = () => { show(s); cast(s); }; list.append(b); });
  show(SK[0]);
  $q("#mobacast").onclick = () => cast(cur);
  let autoWalk = false;
  const walkBtn = $q("#mobawalk");
  if (walkBtn) walkBtn.onclick = () => { autoWalk = !autoWalk; walkBtn.setAttribute("aria-pressed", String(autoWalk)); walkBtn.textContent = autoWalk ? "停止自動走" : "讓角色自己走(看邊走邊打)"; };
  $q("#mobareset").onclick = () => { reset(); Object.keys(ST).forEach(k => delete ST[k]); };
  const BTN = { x: W - 120, y: H - 90, r: 50 };
  const toArena = ev => { const r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height }; };
  cv.addEventListener("pointerdown", ev => {
    const p = toArena(ev);
    if (Math.hypot(p.x - BTN.x, p.y - BTN.y) < BTN.r + 10) { cast(cur); ev.preventDefault(); return; }
    P.tx = p.x; P.ty = p.y;
  });
  document.addEventListener("keydown", ev => {
    if (ev.target.closest && ev.target.closest("input,textarea,select")) return;
    const r = box.getBoundingClientRect();
    if ((ev.key === "q" || ev.key === "Q") && r.top < innerHeight && r.bottom > 0) { ev.preventDefault(); cast(cur); }
  });

  /* ---- 迴圈 ---- */
  let last = performance.now();
  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    later.filter(l => l.at <= t).forEach(l => { later.splice(later.indexOf(l), 1); l.fn(); });
    const xu = st("xun");
    if (xu.until > t) {
      xu.acc += dt;
      if (xu.acc >= 0.5) { xu.acc = 0; alive().filter(e => dist(e, P) < 2 * U + e.r).forEach(e => { e.yin = Math.min(3, e.yin + 1); damage(e, 3, "#b8ffd0"); knock(e, P, 40); }); }
    }
    const so = st("sowilo");
    if (so.until > t) for (let i = 0; i < 3; i++) {
      const a = t * 3.2 + i * TAU / 3, q = { x: P.x + Math.cos(a) * 1.6 * U, y: P.y + Math.sin(a) * 1.6 * U };
      alive().filter(e => dist(e, q) < e.r + 16).forEach(e => { if ((so.hitT.get(e) || 0) <= t) { so.hitT.set(e, t + 0.5); damage(e, 6, "#ffe070"); fx("hit_spark", e.x, e.y, 0.25); } });
    }
    const mo = st("moon");
    if (mo.until > t && mo.pet) { const q = mo.pet; q.x += (P.x - 34 - q.x) * Math.min(1, dt * 5); q.y += (P.y + 24 - q.y) * Math.min(1, dt * 5);
      if (t >= q.next) { const e = nearest(P, 2.5 * U); if (e) { q.next = t + 0.6; q.bite = t; q.bx = e.x; q.by = e.y; damage(e, 8, "#d0c8ff"); fx("spirit_fox_bite", e.x, e.y, 0.3); } } }
    else if (mo.pet) mo.pet = null;
    const su = st("sulfur");
    if (su.until > t && dist(P, su.last) > 14) { marks.push({ x: P.x, y: P.y, r: 0.6 * U, end: t + 2.5, col: "#ffb040", kind: "sulfur" }); su.last = { x: P.x, y: P.y };
      if (rich() && lib.byId.sulfur_flames && (su.n = (su.n || 0) + 1) % 2) lib.spawn("sulfur_flames", { x: P.x, y: P.y, scale: 0.3, loop: true, life: 2.5, alphaTo: 0 }).then(e => follows.push({ e, end: t + 2.5, still: true })).catch(() => {}); }
    // 引導(燭龍):火光慢慢轉向最近的怪
    const dg = st("ding");
    beams = [];
    if (dg.chan) {
      const c = dg.chan, e = nearest(P, 6 * U);
      if (e) { const want = Math.atan2(e.y - P.y, e.x - P.x); const d = ((want - c.ang + Math.PI * 3) % TAU) - Math.PI; c.ang += clamp(d, -3 * dt, 3 * dt); }
      const end = { x: P.x + Math.cos(c.ang) * 6 * U, y: P.y + Math.sin(c.ang) * 6 * U };
      beams.push({ a: { x: P.x, y: P.y }, b: end, col: "#ff9a4a" });
      c.acc += dt;
      if (c.acc >= 0.25) { c.acc -= 0.25; alive().filter(f => segD(f, P, end) < f.r + 18).forEach(f => { damage(f, 5, "#ff9a4a"); f.burn = 0.3; }); }
      if (t - c.t0 >= 1.5) dg.chan = null;
    }
    // 砲台
    turrets.forEach(T => { if (T.follow) { T.x += (P.x + 34 - T.x) * Math.min(1, dt * 6); T.y += (P.y - 34 - T.y) * Math.min(1, dt * 6); }
      if (t >= T.next && T.end > t) { T.next = t + 1; const e = nearest(T, 7 * U); if (e) { const a = Math.atan2(e.y - T.y, e.x - T.x);
      bolts.push({ x: T.x, y: T.y, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700, life: 1.2, col: T.col, pierce: 0, dmg: 6, hit: new Set(), r: 7 }); } } });
    turrets = turrets.filter(T => T.end > t);
    // 鎖鏈
    beamsLater = beamsLater.filter(b => b.end > t);
    beamsLater.forEach(b => { g.strokeStyle = b.col; g.lineWidth = 6; g.beginPath(); g.moveTo(b.a.x, b.a.y);
      for (let k = 1; k < 6; k++) { const u = k / 6; g.lineTo(b.a.x + (b.b.x - b.a.x) * u + rand(-10, 10), b.a.y + (b.b.y - b.a.y) * u + rand(-10, 10)); }
      g.lineTo(b.b.x, b.b.y); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); });
    const pet = st("moon").pet;
    if (pet) { glow(pet.x, pet.y, 26, "rgba(208,200,255,.9)", 1); if (t - pet.bite < 0.15) { g.strokeStyle = "#e8e0ff"; g.lineWidth = 3; g.beginPath(); g.moveTo(pet.x, pet.y); g.lineTo(pet.bx, pet.by); g.stroke(); } }
    tethers.forEach(L => {
      const e = L.e;
      if (e.dead || dist(P, e) > 5 * U) { L.done = 1; pop((P.x + e.x) / 2, (P.y + e.y) / 2 - 20, "鎖鏈斷了", "#ffb0c0", true); return; }
      L.acc += dt; if (L.acc >= 0.25) { L.acc -= 0.25; damage(e, 4, L.col); }
      if (t - L.t0 >= 1.5) { L.done = 1; e.stun = t + 1; damage(e, 12, L.col, true); fx("dark_burst", e.x, e.y, 0.4); pop(e.x, e.y - 56, "收緊!暈 1 秒", L.col, true); }
    });
    tethers = tethers.filter(L => !L.done);
    // 玩家(自動走:在場地中間繞 8 字,看邊走邊打)
    if (autoWalk && !P.dash) { const w = t * 0.55; P.tx = W * 0.5 + Math.sin(w) * W * 0.3; P.ty = H * 0.5 + Math.sin(w * 2) * H * 0.25; }
    const slowK = 1;   // 規則:放招時角色不停、不變慢
    if (P.dash) {
      const d = P.dash; d.t += dt; const k = Math.min(1, d.t / d.d);
      P.trail.push({ x: P.x, y: P.y, a: 0.6 });
      P.x = d.fx + (d.tx - d.fx) * k; P.y = d.fy + (d.ty - d.fy) * k;
      P.lift = d.arc ? Math.sin(k * Math.PI) * 60 : 0;
      if (d.on) d.on();
      if (k >= 1) { P.dash = null; P.tx = P.x; P.ty = P.y; P.lift = 0; }
    } else {
      const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy);
      if (d > 2) { const s = Math.min(d, 260 * slowK * dt); P.x += dx / d * s; P.y += dy / d * s; }
    }
    P.trail.forEach(q => q.a -= dt * 2.5); P.trail = P.trail.filter(q => q.a > 0);
    // 怪
    alive().forEach(e => {
      if (e.kb) { e.x += e.kb.vx * dt; e.y += e.kb.vy * dt; e.kb.t -= dt; if (e.kb.t <= 0) e.kb = null; }
      else if (e.pull) { const k = Math.min(1, dt * 9); e.x += (e.pull.x - e.x) * k; e.y += (e.pull.y - e.y) * k; if (dist(e, e.pull) < 4) e.pull = null; }
      else if (e.air > t || e.stun > t || e.root > t) { /* 擊飛、暈、纏住:不動 */ }
      else if (decoy && decoy.end > t) { const a = Math.atan2(decoy.y - e.y, decoy.x - e.x); if (dist(e, decoy) > 30) { e.x += Math.cos(a) * 70 * dt; e.y += Math.sin(a) * 70 * dt; } }
      else { e.x += (e.vx + (e.hx - e.x) * 0.4) * dt; e.y += (e.vy + (e.hy - e.y) * 0.4) * dt; if (Math.random() < dt * 0.5) { e.vx = rand(-25, 25); e.vy = rand(-25, 25); } }
      walls.forEach(w => { const d = segD(e, w.a, w.b); if (d < e.r + 6) { if (!w.touched.has(e)) { w.touched.add(e); e.yin = Math.min(3, e.yin + 1); pop(e.x, e.y - 40, "陰", "#9ad0ff"); }
        const vx = w.b.y - w.a.y, vy = -(w.b.x - w.a.x), l = Math.hypot(vx, vy) || 1, side = Math.sign((e.x - w.a.x) * vx + (e.y - w.a.y) * vy) || 1;
        e.x += vx / l * side * (e.r + 6 - d); e.y += vy / l * side * (e.r + 6 - d); } });
      e.x = clamp(e.x, 40, W - 30); e.y = clamp(e.y, 40, H - 30);
      e.hit = Math.max(0, e.hit - dt); e.burn = Math.max(0, e.burn - dt);
    });
    // 地上的東西:火海、陷阱、火路
    marks.forEach(m => {
      if (m.follow && !m.follow.dead) { m.x = m.follow.x; m.y = m.follow.y; }
      m.acc = (m.acc || 0) + dt;
      if (m.kind === "burn" && m.acc >= 1) { m.acc = 0; alive().filter(e => dist(e, m) < m.r + e.r).forEach(e => damage(e, 8, "#ff7a3a")); }
      if (m.kind === "mine" && t > m.armed && !m.sprung) { const e = alive().find(f => dist(f, m) < m.r + f.r);
        if (e) { m.sprung = 1; m.end = t; fx("fire_burst", m.x, m.y, 0.35); alive().filter(f => dist(f, m) < U + f.r).forEach(f => damage(f, 12, "#ffcf5a", true)); } }
      if (m.kind === "sulfur" && m.acc >= 0.5) { m.acc = 0; alive().filter(e => dist(e, m) < m.r + e.r).forEach(e => damage(e, 4, "#ffb040")); }
      if (m.kind === "fireroad" && m.acc >= 0.5) { m.acc = 0; alive().filter(e => segD(e, m.a, m.b) < e.r + 16).forEach(e => damage(e, 4, "#ff7a3a")); }
      if (m.kind === "trap" && t > m.armed && !m.sprung) { const e = alive().find(f => dist(f, m) < m.r + f.r);
        if (e) { m.sprung = 1; m.end = t + 0.4; e.root = t + 3; damage(e, 8, "#a8e070", true); fx("trap_snap", m.x, m.y, 0.35);
          for (let i = 1; i <= 3; i++) after(i, () => damage(e, 5, "#a8e070")); pop(e.x, e.y - 56, "纏住", "#a8e070", true); } }
    });
    marks = marks.filter(m => m.end > t);
    walls = walls.filter(w => w.end > t);
    flashes = flashes.filter(f => t - f.t0 < f.life);
    // 子彈
    bolts.forEach(b => {
      if (b.back) { const dx = P.x - b.x, dy = P.y - b.y, d = Math.hypot(dx, dy); if (d < 20) { b.done = 1; return; } b.x += dx / d * 1400 * dt; b.y += dy / d * 1400 * dt; return; }
      if (b.home && !b.home.dead) { const a = Math.atan2(b.home.y - b.y, b.home.x - b.x), sp = Math.hypot(b.vx, b.vy), k = Math.min(1, dt * 7);
        b.vx += (Math.cos(a) * sp - b.vx) * k; b.vy += (Math.sin(a) * sp - b.vy) * k; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      for (const e of alive()) {
        if (b.hit.has(e) || dist(b, e) > e.r + b.r) continue;
        b.hit.add(e);
        if (b.hook) {
          if (e.elite) { const a = Math.atan2(e.y - P.y, e.x - P.x), to = { x: e.x - Math.cos(a) * (e.r + 22), y: e.y - Math.sin(a) * (e.r + 22) };
            P.dash = { fx: P.x, fy: P.y, tx: to.x, ty: to.y, t: 0, d: 0.2 }; damage(e, 8, b.col, true); pop(e.x, e.y - 56, "大怪:拉你過去", b.col, true); }
          else { const a = Math.atan2(e.y - P.y, e.x - P.x); e.pull = { x: P.x + Math.cos(a) * (P.r + e.r + 6), y: P.y + Math.sin(a) * (P.r + e.r + 6) }; damage(e, 8, b.col, true); }
          fx("hit_spark", e.x, e.y, 0.35); b.back = true; return;
        }
        const n = b.snipe ? Math.min(22, 10 + Math.hypot(b.x - b.ox, b.y - b.oy) / U) : (b.dmg || 10);
        damage(e, n, b.col, b.snipe); fx("hit_spark", e.x, e.y, 0.3);
        if (b.hit.size > b.pierce) { b.done = 1; return; }
      }
      if (b.life <= 0) { if (b.hook) b.back = true; else { b.done = 1; if (b.onEnd) b.onEnd(b); } }
    });
    bolts = bolts.filter(b => !b.done);
    pops.forEach(p => p.t += dt); pops = pops.filter(p => p.t < 0.9);
    follows = follows.filter(f => { if (t >= f.end || (f.mark && f.mark.sprung)) { f.e.stop(); return false; } if (!f.still) { f.e.x = P.x; f.e.y = P.y; } return true; });
    if (lib) lib.update(dt);
    draw();
    requestAnimationFrame(step);
  }

  function glow(x, y, r, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = a == null ? 1 : a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1;
  }
  function draw() {
    g.fillStyle = "#17142a"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,255,255,.04)"; g.lineWidth = 1;
    for (let x = 0; x < W; x += U) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += U) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    // 自動對準時閃一下的範圍
    flashes.forEach(f => {
      const k = (t - f.t0) / f.life;
      g.save(); g.globalAlpha = Math.max(0, 0.5 * (1 - k)); g.fillStyle = "rgba(255,255,255,.35)"; g.strokeStyle = f.col; g.lineWidth = 3;
      if (f.kind === "line") { g.translate(f.x, f.y); g.rotate(f.ang); g.fillRect(0, -f.w / 2, f.len, f.w); g.strokeRect(0, -f.w / 2, f.len, f.w); }
      else if (f.kind === "circle") { g.beginPath(); g.arc(f.x, f.y, f.r, 0, TAU); g.fill(); g.stroke(); }
      else if (f.kind === "spike") { g.globalAlpha = 1 - k; g.fillStyle = f.col; for (let i = 0; i < 3; i++) { const a2 = i / 3 * TAU + f.x; g.beginPath(); g.moveTo(f.x + Math.cos(a2) * 14, f.y + Math.sin(a2) * 8);
        g.lineTo(f.x + Math.cos(a2) * 4, f.y - 34 * (1 - k * 0.5)); g.lineTo(f.x + Math.cos(a2 + 1) * 14, f.y + Math.sin(a2 + 1) * 8); g.fill(); } }
      g.restore();
    });
    marks.forEach(m => {
      if (m.kind === "burn") { glow(m.x, m.y, m.r, "rgba(255,122,58,.55)", 0.8); return; }
      if (m.kind === "mine") { g.fillStyle = "#5a4020"; g.beginPath(); g.arc(m.x, m.y, 9, 0, TAU); g.fill(); glow(m.x, m.y, 14, "rgba(255,207,90,.9)", (Math.sin(t * 12) > 0 && t > m.armed) ? 1 : 0.3); return; }
      if (m.kind === "sulfur") { glow(m.x, m.y, m.r * 1.3, "rgba(255,176,64,.5)", clamp((m.end - t) / 2.5, 0, 1)); return; }
      if (m.kind === "rune") { glow(m.x, m.y, 26, "rgba(159,224,255,.9)", 0.9); g.strokeStyle = m.col; g.lineWidth = 2; g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(m.x, m.y); g.setLineDash([4, 6]); g.stroke(); g.setLineDash([]);
        g.fillStyle = "#dff6ff"; g.font = "12px sans-serif"; g.textAlign = "center"; g.fillText(Math.ceil(m.end - t) + " 秒後回來", m.x, m.y - 26); return; }
      if (m.kind === "fireroad") { g.strokeStyle = "rgba(255,122,58,.45)"; g.lineWidth = 24; g.lineCap = "round"; g.beginPath(); g.moveTo(m.a.x, m.a.y); g.lineTo(m.b.x, m.b.y); g.stroke(); g.lineCap = "butt"; return; }
      if (m.kind === "trap") { g.strokeStyle = t > m.armed ? m.col : "rgba(168,224,112,.4)"; g.lineWidth = 3; g.setLineDash([6, 5]); g.beginPath(); g.arc(m.x, m.y, m.r, 0, TAU); g.stroke(); g.setLineDash([]);
        g.fillStyle = "rgba(168,224,112,.18)"; g.fill(); return; }
      if (m.kind === "decoy") { glow(m.x, m.y, 34, "rgba(240,232,255,.8)", 0.8); g.fillStyle = "#f0e8ff"; g.font = "bold 13px sans-serif"; g.textAlign = "center"; g.fillText("替身", m.x, m.y - 26); return; }
      const k = clamp(1 - (m.end - t) / (m.dur || 0.6), 0, 1);
      g.fillStyle = m.kind === "shadow" ? "rgba(0,0,0,.35)" : "rgba(255,208,96,.18)"; g.beginPath(); g.arc(m.x, m.y, m.r * (0.4 + 0.6 * k), 0, TAU); g.fill();
      g.strokeStyle = m.col; g.lineWidth = 3; g.beginPath(); g.arc(m.x, m.y, m.r, 0, TAU); g.stroke();
    });
    walls.forEach(w => { g.strokeStyle = "#8a6a30"; g.lineWidth = 18; g.lineCap = "round"; g.beginPath(); g.moveTo(w.a.x, w.a.y); g.lineTo(w.b.x, w.b.y); g.stroke();
      g.strokeStyle = w.col; g.lineWidth = 8; g.stroke(); g.lineCap = "butt"; });
    g.globalCompositeOperation = "lighter";
    beams.forEach(b => { g.strokeStyle = b.col; g.lineWidth = 22; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(b.a.x, b.a.y); g.lineTo(b.b.x, b.b.y); g.stroke();
      g.strokeStyle = "#fff"; g.lineWidth = 6; g.globalAlpha = 1; g.stroke(); });
    beamsLater = beamsLater.filter(b => b.end > t);
    beamsLater.forEach(b => { g.strokeStyle = b.col; g.lineWidth = 6; g.beginPath(); g.moveTo(b.a.x, b.a.y);
      for (let k = 1; k < 6; k++) { const u = k / 6; g.lineTo(b.a.x + (b.b.x - b.a.x) * u + rand(-10, 10), b.a.y + (b.b.y - b.a.y) * u + rand(-10, 10)); }
      g.lineTo(b.b.x, b.b.y); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); });
    const pet = st("moon").pet;
    if (pet) { glow(pet.x, pet.y, 26, "rgba(208,200,255,.9)", 1); if (t - pet.bite < 0.15) { g.strokeStyle = "#e8e0ff"; g.lineWidth = 3; g.beginPath(); g.moveTo(pet.x, pet.y); g.lineTo(pet.bx, pet.by); g.stroke(); } }
    tethers.forEach(L => { const k = (t - L.t0) / 1.5; g.strokeStyle = L.col; g.lineWidth = 3 + 5 * k; g.setLineDash([10, 6]); g.lineDashOffset = -t * 80;
      g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(L.e.x, L.e.y); g.stroke(); g.setLineDash([]); });
    bolts.forEach(b => { if (b.hook || b.back) { g.strokeStyle = "rgba(122,208,255,.8)"; g.lineWidth = 3; g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(b.x, b.y); g.stroke(); } glow(b.x, b.y, b.r * 2.2, b.col, 1); });
    turrets.forEach(T => glow(T.x, T.y, 26, "rgba(255,122,90,.8)", 0.9));
    if (st("xun").until > t) { g.strokeStyle = "rgba(184,255,208,.35)"; g.lineWidth = 3; g.beginPath(); g.arc(P.x, P.y, 2 * U, 0, TAU); g.stroke();
      for (let i = 0; i < 6; i++) { const a = t * 6 + i * TAU / 6; glow(P.x + Math.cos(a) * 2 * U, P.y + Math.sin(a) * 2 * U, 22, "rgba(184,255,208,.8)", 0.8); } }
    if (st("sowilo").until > t) for (let i = 0; i < 3; i++) { const a = t * 3.2 + i * TAU / 3; glow(P.x + Math.cos(a) * 1.6 * U, P.y + Math.sin(a) * 1.6 * U, 24, "rgba(255,224,112,.95)", 1); }
    if (st("pisces").until > t) glow(P.x, P.y, 5 * U, "rgba(138,216,255,.10)", 1);
    P.trail.forEach(q => glow(q.x, q.y, 22, "rgba(255,210,122,.8)", q.a));
    g.globalCompositeOperation = "source-over";
    turrets.forEach(T => { g.fillStyle = "#5a3a30"; g.fillRect(T.x - 10, T.y - 6, 20, 16); g.fillStyle = "#ff7a5a"; g.fillRect(T.x - 4, T.y - 14, 8, 10);
      g.fillStyle = "#fff"; g.font = "11px sans-serif"; g.textAlign = "center"; g.fillText(Math.ceil(T.end - t) + "s", T.x, T.y + 24); });
    alive().forEach(e => {
      const up = e.air > t ? 26 * Math.sin(Math.min(1, (e.air - t) / 0.6) * Math.PI) : 0;
      if (up) { g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(e.x, e.y + 6, e.r, e.r * 0.4, 0, 0, TAU); g.fill(); }
      const y = e.y - up;
      g.fillStyle = e.hit > 0 ? "#ffffff" : e.burn > 0 ? "#ffb070" : e.stun > t ? "#ffe080" : e.elite ? "#b0507a" : "#8a6ab8";
      g.beginPath(); g.ellipse(e.x, y, e.r, e.r * 0.9, 0, 0, TAU); g.fill();
      g.fillStyle = "#2a1a40"; g.beginPath(); g.arc(e.x - 6, y - 3, 3, 0, TAU); g.arc(e.x + 6, y - 3, 3, 0, TAU); g.fill();
      if (e.curse > t) { g.strokeStyle = "#c890ff"; g.lineWidth = 3; g.beginPath(); g.arc(e.x, y, e.r + 8, t * 3, t * 3 + 4.5); g.stroke(); }
      if (e.root > t) { g.strokeStyle = "#a8e070"; g.lineWidth = 2; g.beginPath(); g.ellipse(e.x, e.y + e.r * 0.6, e.r + 6, 8, 0, 0, TAU); g.stroke(); }
      g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(e.x - 22, e.y + e.r + 6, 44, 5); g.fillStyle = "#ff6a7a"; g.fillRect(e.x - 22, e.y + e.r + 6, 44 * Math.max(0, e.hp / e.max), 5);
      g.font = "12px sans-serif"; g.textAlign = "center";
      if (e.elite) { g.fillStyle = "#ffb0d0"; g.fillText("精英", e.x, y - e.r - 8); }
      if (e.yin || e.yang) { g.fillStyle = "#9ad0ff"; g.fillText("陰".repeat(e.yin || 0) + "陽".repeat(e.yang || 0), e.x, e.y + e.r + 22); }
      if (e.air > t) { g.fillStyle = "#ffe0b0"; g.fillText("擊飛", e.x, y - e.r - 20); }
    });
    const ly = P.lift || 0;
    if (ly) { g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(P.x, P.y + 6, 18, 8, 0, 0, TAU); g.fill(); }
    glow(P.x, P.y - ly, 34, "rgba(255,240,200,.6)", 0.7);
    g.fillStyle = "#fff3d6"; g.beginPath(); g.arc(P.x, P.y - ly, P.r, 0, TAU); g.fill(); g.strokeStyle = "#ffb020"; g.lineWidth = 3; g.stroke();
    if (lib) lib.draw(g);
    // 放招鈕(按一下就放)
    const S = st(cur.id);
    g.fillStyle = "rgba(255,255,255,.14)"; g.beginPath(); g.arc(BTN.x, BTN.y, BTN.r, 0, TAU); g.fill(); g.strokeStyle = cur.col; g.lineWidth = 3; g.stroke();
    g.fillStyle = "#fff"; g.font = "bold 15px sans-serif"; g.textAlign = "center";
    g.fillText("出牌", BTN.x, BTN.y + 5);
    pops.forEach(p => { const k = p.t / 0.9; g.globalAlpha = 1 - k * k; g.font = (p.big ? "bold 20px" : "bold 15px") + " sans-serif"; g.textAlign = "center";
      g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.7)"; g.strokeText(p.txt, p.x, p.y - k * 34); g.fillStyle = p.col; g.fillText(p.txt, p.x, p.y - k * 34); g.globalAlpha = 1; });
  }
  requestAnimationFrame(step);
})();

;/* ── player/stress-demo.js ── */
/* 畫質壓力測試:在自己的平板或電腦上,同時放很多特效,看低 / 中 / 高三種畫質各跑多順。
   需要 vfx-sprite.js(window.VFX)。頁面上要有 #stress 區塊(見 index.html)。 */
(() => {
  const $s = q => document.querySelector(q);
  const box = $s("#stress");
  if (!box || !window.VFX) return;
  const cv = $s("#stresscv"), g = cv.getContext("2d"), W = cv.width, H = cv.height;
  const info = $s("#stressinfo");
  const POOL = ["fire_burst", "hit_spark", "hit_slash_x", "explosion_big", "lightning_burst", "ice_shatter", "holy_burst",
    "water_splash", "wind_slash", "rock_burst", "dark_burst", "frost_nova", "heal_bloom", "crit_flash", "mana_burst",
    "heavy_smash", "explosion_electric", "explosion_frost", "holy_nova", "thorn_burst", "smoke_bomb", "coin_pop"];
  let lib = null, tier = "mid", want = 20, running = false, last = 0, times = [], spawning = 0, ready = false;

  VFX.load("library/manifest.json", { tier }).then(l => {
    const have = new Set(l.manifest.effects.map(e => e.id));
    for (let i = POOL.length - 1; i >= 0; i--) if (!have.has(POOL[i])) POOL.splice(i, 1);
    lib = l; ready = true; show();
  }).catch(() => { info.textContent = "特效清單載入失敗,重新整理頁面再試一次。"; });

  function setTier(t) {
    tier = t;
    for (const b of $s("#stresstier").children) b.setAttribute("aria-pressed", String(b.dataset.t === t));
    if (lib) lib.setTier(t);
    times = [];
    show();
  }
  for (const b of $s("#stresstier").children) b.onclick = () => setTier(b.dataset.t);
  for (const b of $s("#stressn").children) b.onclick = () => {
    want = +b.dataset.n;
    for (const y of $s("#stressn").children) y.setAttribute("aria-pressed", String(y === b));
    times = [];
  };
  $s("#stressgo").onclick = e => {
    running = !running;
    e.currentTarget.textContent = running ? "停止" : "開始";
    e.currentTarget.setAttribute("aria-pressed", String(running));
    times = []; last = performance.now();
    if (running) requestAnimationFrame(step);
  };

  function spawnOne() {
    if (!lib || spawning > 6) return;
    spawning++;
    const id = POOL[(Math.random() * POOL.length) | 0];
    lib.spawn(id, { x: 60 + Math.random() * (W - 120), y: 60 + Math.random() * (H - 120), scale: 0.35 + Math.random() * 0.3 })
      .catch(() => {}).then(() => { spawning--; });
  }

  function show(fps, p95) {
    const T = VFX.TIERS[tier];
    const name = { high: "高", mid: "中", low: "低" }[tier];
    const n = lib ? lib.live.length : 0;
    info.textContent = !ready ? "載入中…" :
      name + "畫質(" + (T.quality === "full" ? "全解析度" : "半解析度") + ",最多同時 " + T.maxLive + " 個)" +
      " · 畫面上 " + n + " 個" + (fps ? " · 每秒 " + fps.toFixed(0) + " 格 · 最慢的 5% 每格 " + p95.toFixed(0) + " 毫秒" +
      (fps >= 50 ? " · 很順" : fps >= 30 ? " · 還可以" : " · 會卡,換低一級") : "");
  }

  let shown = 0;
  function step(now) {
    if (!running) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    times.push(dt * 1000); if (times.length > 120) times.shift();
    if (lib) {
      const n = lib.live.length;
      for (let i = n; i < want; i++) spawnOne();
      lib.update(dt);
    }
    g.fillStyle = "#17142a"; g.fillRect(0, 0, W, H);
    if (lib) lib.draw(g);
    if (now - shown > 500 && times.length > 20) {
      shown = now;
      const avg = times.reduce((a, b) => a + b, 0) / times.length;
      const s = times.slice().sort((a, b) => a - b);
      show(1000 / avg, s[Math.floor(s.length * 0.95)]);
    }
    requestAnimationFrame(step);
  }
})();

