"""Shared painterly building blocks used by the effect recipes."""
import math
import numpy as np
from core import (F32, TAU, hexc, smooth, layer, over, toon, gradmag, splat, jagged_path,
                  ease_out, blur)


def shift(a, dx, dy):
    """Shift a field by (dx, dy) supersampled pixels (x right, y up)."""
    return np.roll(np.roll(a, int(round(-dy)), axis=0), int(round(dx)), axis=1)


def cel_volume(c, d, cols, light=(-0.55, 0.8), depth=0.05, rim=None, alpha=1.0,
               lit_lo=0.0, lit_hi=0.05, soft=0.0):
    """Hand-painted volume look: a density field d (edge at 0) shaded in
    hard bands by comparing it with itself nudged towards the light.

    cols = (shadow, mid, light[, highlight])
    """
    L = np.array(light, F32)
    L /= np.linalg.norm(L)
    k = depth / c.px
    ds = blur(d, soft / c.px) if soft > 0 else d
    dl = ds - shift(ds, -L[0] * k, -L[1] * k)
    gm = gradmag(d, 1)
    w = np.clip(gm * 1.0, 1e-4, 0.1)
    a = smooth(-w, w, d) * alpha
    lit = dl
    col = np.broadcast_to(hexc(cols[0]), d.shape + (3,)).copy()
    wl = np.clip(gradmag(lit, 1), 2e-3, 0.05)
    m1 = smooth(lit_lo - wl, lit_lo + wl, lit)[..., None]
    col += (hexc(cols[1]) - col) * m1
    m2 = smooth(lit_hi - wl, lit_hi + wl, lit)[..., None]
    col += (hexc(cols[2]) - col) * m2
    if len(cols) > 3:
        m3 = smooth(lit_hi * 2.2 - wl, lit_hi * 2.2 + wl, lit)[..., None]
        col += (hexc(cols[3]) - col) * m3
    if rim is not None:
        # thin darker contour like an ink line, only on the outer edge
        edge = smooth(0.0, w * 4 + 0.02, d)
        col *= (1 - (1 - edge[..., None]) * (1 - hexc(rim)))
    return layer(col, a)


def puff_field(c, cx, cy, r, t_noise, seed=0, lumps=1.0, s=3.0, X=None, Y=None):
    X = c.X if X is None else X
    Y = c.Y if Y is None else Y
    R = np.hypot(X - cx, Y - cy)
    n = c.warp_noise(s, t_noise, t_noise * 0.7, 0.6, seed, X=X, Y=Y)
    return (1 - R / max(r, 1e-3)) + (n - 0.5) * lumps


class Particles:
    """Simple ballistic particle set evaluated in closed form at time t."""

    def __init__(self, rng, n, origin=(0, 0), speed=(0.6, 1.4), angle=(0, TAU),
                 size=(0.01, 0.03), life=(0.5, 1.0), delay=(0, 0.1), drag=3.0,
                 grav=(0, 0), spread_r=0.0):
        self.n = n
        a = rng.uniform(*angle, n)
        sp = rng.uniform(*speed, n)
        self.vx, self.vy = np.cos(a) * sp, np.sin(a) * sp
        o = np.array(origin, F32)
        rr = rng.uniform(0, spread_r, n)
        self.x0 = o[0] + np.cos(a) * rr
        self.y0 = o[1] + np.sin(a) * rr
        self.size = rng.uniform(*size, n)
        self.life = rng.uniform(*life, n)
        self.delay = rng.uniform(*delay, n)
        self.drag = drag
        self.g = grav
        self.r = rng.random(n)

    def at(self, t):
        tt = np.clip(t - self.delay, 0, None)
        k = self.drag
        f = (1 - np.exp(-k * tt)) / k if k > 0 else tt
        x = self.x0 + self.vx * f + 0.5 * self.g[0] * tt ** 2
        y = self.y0 + self.vy * f + 0.5 * self.g[1] * tt ** 2
        vxx = self.vx * np.exp(-k * tt) + self.g[0] * tt
        vyy = self.vy * np.exp(-k * tt) + self.g[1] * tt
        age = tt / self.life
        alive = (t >= self.delay) & (age < 1)
        return x, y, vxx, vyy, age, alive


def draw_sparks(img, c, P, t, col, core="#ffffff", tail=0.05, fade=1.0, grow=0.0):
    x, y, vx, vy, age, alive = P.at(t)
    for i in np.nonzero(alive)[0]:
        a = (1 - age[i]) ** fade
        r = P.size[i] * (1 - age[i] * 0.6) * (1 + grow * age[i])
        tx, ty = x[i] - vx[i] * tail, y[i] - vy[i] * tail
        splat(img, c, x[i], y[i], r, hexc(col) if isinstance(col, str) else col, a,
              soft=0.35, tail=(tx, ty), core=hexc(core) if core else None)


def ring(c, r, width, soft=0.5, cx=0.0, cy=0.0):
    R = np.hypot(c.X - cx, c.Y - cy)
    d = np.abs(R - r)
    return smooth(width, width * (1 - soft), d)


def radial_rays(c, n, sharp=6.0, seed=0, phase=0.0):
    """Angular pattern of n uneven god-rays, 0..1."""
    rng = np.random.default_rng(seed)
    acc = np.zeros_like(c.X)
    for k in (n, n * 2 + 1):
        ph = rng.uniform(0, TAU)
        acc += (0.5 + 0.5 * np.cos(c.A * k + ph + phase)) ** sharp
    return np.clip(acc, 0, 1)


def flash(c, r, col="#ffffff", a=1.0, cx=0.0, cy=0.0, soft=0.9):
    R = np.hypot(c.X - cx, c.Y - cy)
    return layer(hexc(col), smooth(r, r * (1 - soft), R) * a)


def star_burst(c, n, r_in, r_out, width, rot=0.0, seed=0, jitter=0.3):
    """Sharp anime 'hit spark': n tapered spikes. Returns 0..1 mask."""
    rng = np.random.default_rng(seed)
    m = np.zeros_like(c.X)
    lens = r_out * (1 - jitter + jitter * rng.random(n))
    for i in range(n):
        a = rot + TAU * i / n + rng.uniform(-0.12, 0.12)
        ca, sa = math.cos(a), math.sin(a)
        u = c.X * ca + c.Y * sa
        v = -c.X * sa + c.Y * ca
        L = lens[i] * (1.35 if i % 2 == 0 else 0.8)
        prof = np.clip(1 - (u - r_in) / (L - r_in + 1e-6), 0, 1)
        prof = np.where(u > r_in * 0.3, prof, 0) ** 0.9
        w = width * prof + 1e-4
        m = np.maximum(m, smooth(w, w * 0.4, np.abs(v)) * (u > 0))
    core = smooth(r_in * 1.2, r_in * 0.4, c.R)
    return np.maximum(m, core)


def draw_rgba(c, fn):
    """fn(draw, P, scale) paints on a supersampled RGBA canvas; returns a
    premultiplied layer. P(x, y) maps effect space to canvas pixels."""
    from PIL import Image, ImageDraw
    im = Image.new("RGBA", (c.W, c.H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    fn(d, lambda x, y: c.to_px(x, y), c.W / 2)
    a = np.asarray(im, F32) / 255
    a[..., :3] *= a[..., 3:4]
    return a


def rgb8(h, a=1.0):
    v = hexc(h)
    return tuple(int(x * 255) for x in v) + (int(a * 255),)


def shard_faces(cx, cy, ang, L, W, back=0.4, skew=0.0):
    ca, sa = math.cos(ang), math.sin(ang)
    nx, ny = -sa, ca
    tip = (cx + ca * L, cy + sa * L)
    tail = (cx - ca * L * back, cy - sa * L * back)
    s1 = (cx + nx * W + ca * L * skew, cy + ny * W + sa * L * skew)
    s2 = (cx - nx * W + ca * L * skew, cy - ny * W + sa * L * skew)
    return [tip, s1, tail], [tip, tail, s2], (nx, ny), tip, tail


def rock_poly(rng, k=7, jit=0.35):
    a = np.sort(rng.uniform(0, TAU, k))
    r = 1 - jit * rng.random(k)
    return np.stack([np.cos(a) * r, np.sin(a) * r], 1)


def lightning_tree(rng, a, b, depth=6, rough=0.3, branches=3, blen=0.45):
    """Main bolt plus a few forks: list of (points, width_scale)."""
    main = jagged_path(rng, a, b, depth, rough)
    out = [(main, 1.0)]
    n = len(main)
    for _ in range(branches):
        i = rng.integers(n // 6, n * 3 // 4)
        p = main[i]
        d = main[min(n - 1, i + 4)] - main[max(0, i - 4)]
        ang = math.atan2(d[1], d[0]) + rng.choice([-1, 1]) * rng.uniform(0.35, 0.9)
        L = blen * float(np.hypot(*(np.array(b) - np.array(a)))) * rng.uniform(0.4, 1.0)
        q = (p[0] + math.cos(ang) * L, p[1] + math.sin(ang) * L)
        out.append((jagged_path(rng, p, q, depth - 1, rough), 0.5))
    return out


def stroke_mask(c, paths, width):
    """Rasterise polylines (effect space) at width (effect units) -> 0..1."""
    from PIL import Image, ImageDraw
    im = Image.new("L", (c.W, c.H), 0)
    d = ImageDraw.Draw(im)
    for pts, ws in paths:
        w = max(1, int(width * ws * c.W / 2))
        xy = [c.to_px(float(x), float(y)) for x, y in pts]
        d.line(xy, fill=255, width=w, joint="curve")
        r = w / 2
        for x, y in (xy[0], xy[-1]):
            d.ellipse([x - r, y - r, x + r, y + r], fill=255)
    return np.asarray(im, F32) / 255


def energy(c, m, core, mid, outer, glow_sigma=8, glow_gain=1.2, a=1.0):
    """Line-art mask -> bright energy stroke (white core, coloured body, glow)."""
    body = blur(m, 1.5)
    wide = blur(m, glow_sigma)
    g = layer(hexc(outer), np.clip(wide * glow_gain * 1.4, 0, 1) * a)
    g[..., 3] *= 0.8
    fringe = layer(hexc(outer), smooth(0.0, 0.12, blur(m, 3.0)) * a)
    mid_l = layer(hexc(mid), smooth(0.08, 0.35, body) * a)
    core_l = layer(hexc(core), smooth(0.62, 0.92, body) * a)
    return over(over(over(g, fringe), mid_l), core_l)


def dust_ring_puffs(c, img, t, gy, seed, sc=1.0, n=9, cols=("#4e3e34", "#76604e", "#a08668", "#c8b090"),
                    rim="#2a1c12", alpha=0.88, sy=0.3, disk=False, cx=0.0):
    """Ground-impact dust: separate cel puffs thrown outward in a ring and rising,
    drawn back to front, plus a short-lived central plume."""
    rng = np.random.default_rng(seed)
    g = 1 - (1 - min(max(t, 0.0), 1.0)) ** 2
    shrink = smooth(0.45, 1.0, t)
    fade = (1 - smooth(0.42, 0.92, t)) * alpha
    if fade <= 0.01:
        return img
    pf = []
    for i in range(n):
        a = i / n * TAU + rng.uniform(-0.25, 0.25)
        R = (0.08 + 0.5 * g * rng.uniform(0.8, 1.1)) * sc
        if disk:
            R *= 0.25 + 0.85 * math.sqrt(rng.random())
        x = cx + math.cos(a) * R
        y = gy + math.sin(a) * R * sy + (0.05 + 0.18 * g * rng.uniform(0.6, 1.2)) * sc
        r = (0.12 + 0.06 * rng.random()) * sc * (0.5 + 0.8 * g) * (1 - 0.55 * shrink)
        pf.append((y, x, r, i))
    if t < 0.5:
        k = t / 0.5
        pf.append((gy + (0.12 + 0.3 * k) * sc, cx, 0.16 * sc * (0.6 + 0.6 * k) * (1 - k * 0.5), n))
    for y, x, r, i in sorted(pf, key=lambda e: -e[0]):
        d = puff_field(c, x, y, r, t * 0.5 + i, seed + i, 0.5, 2.0) - shrink * 0.5
        img = over(img, cel_volume(c, d * 0.6, cols, depth=0.05, soft=0.06, rim=rim, alpha=fade))
    return img
