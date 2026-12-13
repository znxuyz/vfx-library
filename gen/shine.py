"""Bright, layered light helpers for the high-glam effects (v0.21+).

Everything here returns premultiplied RGBA layers meant to be stacked with
core.add (light adds up) or core.over.  Colours may go above 1: finish()
turns that over-bright light towards white, which is what makes the look
"hot".
"""
import math
import numpy as np
from core import F32, TAU, hexc, smooth, blur, layer, add, over


def _bbox(m, pad, H, W):
    rows = np.flatnonzero(m.max(axis=1) > 1e-3)
    if rows.size == 0:
        return None
    cols = np.flatnonzero(m.max(axis=0) > 1e-3)
    i0, i1 = max(0, rows[0] - pad), min(H, rows[-1] + 1 + pad)
    j0, j1 = max(0, cols[0] - pad), min(W, cols[-1] + 1 + pad)
    # blur() downsamples by 4 for wide sigmas, so keep the crop a multiple of 4
    def fit(a0, a1, n):
        L = min(n, ((a1 - a0 + 3) // 4) * 4)
        a0 = min(a0, n - L)
        return a0, a0 + L
    i0, i1 = fit(i0, i1, H)
    j0, j1 = fit(j0, j1, W)
    return i0, i1, j0, j1


def hot(c, m, cols, sig=6.0, gain=1.0, a=1.0, hdr=1.3, core_m=None):
    """Mask -> hot light: bright core, saturated body, wide coloured halo.

    cols = (core, mid, outer[, far]).  core_m limits the white core (eg to a
    comet's head)."""
    core, mid, outer = cols[:3]
    far = cols[3] if len(cols) > 3 else outer
    out = np.zeros((c.H, c.W, 4), F32)
    m = np.clip(m, 0, 1)
    bb = _bbox(m, int(sig * 2.2 * 3) + 4, c.H, c.W)
    if bb is None:
        return out
    i0, i1, j0, j1 = bb
    mm = m[i0:i1, j0:j1]
    o = layer(hexc(far), np.clip(blur(mm, sig * 2.2) * 1.6 * gain, 0, 1) * a * 0.7)
    o = add(o, layer(hexc(outer), np.clip(blur(mm, sig) * 1.8 * gain, 0, 1) * a * 0.8), 0.8)
    body = blur(mm, max(1.0, sig * 0.18))
    o = over(o, layer(hexc(mid), smooth(0.05, 0.45, body) * a))
    cm = body if core_m is None else body * (np.clip(core_m[i0:i1, j0:j1], 0, 1) if np.ndim(core_m) else core_m)
    o = add(o, layer(hexc(core) * hdr, smooth(0.45, 0.9, cm) * a), 1.0)
    out[i0:i1, j0:j1] = o
    return out


def taper_mask(c, hx, hy, tx, ty, r, power=0.8, pad=0.02):
    """Teardrop / comet shape: round head of radius r at (hx, hy) tapering to
    a point at (tx, ty).  Evaluated only in its bounding box."""
    m = np.zeros_like(c.X)
    x0, x1 = min(hx, tx) - r - pad, max(hx, tx) + r + pad
    y0, y1 = min(hy, ty) - r - pad, max(hy, ty) + r + pad
    (px0, py1), (px1, py0) = c.to_px(x0, y0), c.to_px(x1, y1)
    i0, i1 = max(0, int(py0)), min(c.H, int(py1) + 1)
    j0, j1 = max(0, int(px0)), min(c.W, int(px1) + 1)
    if i1 <= i0 or j1 <= j0:
        return m
    X, Y = c.X[i0:i1, j0:j1], c.Y[i0:i1, j0:j1]
    vx, vy = tx - hx, ty - hy
    L2 = vx * vx + vy * vy + 1e-9
    s = np.clip(((X - hx) * vx + (Y - hy) * vy) / L2, 0, 1)
    d = np.hypot(X - hx - vx * s, Y - hy - vy * s)
    rad = r * (1 - s) ** power
    edge = c.px * 1.5
    m[i0:i1, j0:j1] = smooth(rad + edge, rad - edge, d) * (rad > 0)
    return m


def comet(c, hx, hy, tx, ty, r, cols, sig=5.0, a=1.0, sparks=None):
    """Glowing comet: tapered tail + very hot head."""
    m = taper_mask(c, hx, hy, tx, ty, r)
    dh = np.hypot(c.X - hx, c.Y - hy)
    head = smooth(r * 2.2, r * 0.6, dh)
    out = hot(c, m, cols, sig=sig, a=a, core_m=head)
    L = math.hypot(tx - hx, ty - hy)
    # tail cools from the head colour towards the outer colour
    tint = m * smooth(r * 1.5, L * 0.8, dh) * 0.85 * a
    out[..., :3] = out[..., :3] * (1 - tint[..., None]) + hexc(cols[2]) * tint[..., None]
    return out


def shock(c, cx, cy, R, w, cols, sy=1.0, a=1.0, sig=5.0):
    """Glowing shock ring (ellipse squashed by sy)."""
    D = np.hypot(c.X - cx, (c.Y - cy) / sy)
    m = smooth(w, 0.0, np.abs(D - R))
    return hot(c, m, cols, sig=sig, a=a)


def rays(c, cx, cy, n, r_in, r_out, sharp, seed, phase, col, a=1.0, hdr=1.3):
    rng = np.random.default_rng(abs(int(seed)))
    A = np.arctan2(c.Y - cy, c.X - cx)
    R = np.hypot(c.X - cx, c.Y - cy)
    acc = np.zeros_like(c.X)
    for k in (n, n * 2 + 1):
        ph = rng.uniform(0, TAU)
        acc += (0.5 + 0.5 * np.cos(A * k + ph + phase)) ** sharp
    m = np.clip(acc, 0, 1) * smooth(r_in * 0.5, r_in, R) * smooth(r_out, r_out * 0.3, R)
    return layer(hexc(col) * hdr, m * a)


def glint(c, x, y, size, col="#ffffff", a=1.0, rot=0.0, hdr=1.5):
    """Four-point lens star at (x, y)."""
    m = np.zeros_like(c.X)
    r = size
    (px0, py1), (px1, py0) = c.to_px(x - r, y - r), c.to_px(x + r, y + r)
    i0, i1 = max(0, int(py0)), min(c.H, int(py1) + 1)
    j0, j1 = max(0, int(px0)), min(c.W, int(px1) + 1)
    if i1 <= i0 or j1 <= j0:
        return layer(hexc(col), m)
    X, Y = c.X[i0:i1, j0:j1] - x, c.Y[i0:i1, j0:j1] - y
    cr, sr = math.cos(rot), math.sin(rot)
    u, v = (X * cr + Y * sr) / size, (-X * sr + Y * cr) / size
    th = 0.035
    s = np.exp(-np.abs(u) * 4) * np.exp(-(v / th) ** 2) + np.exp(-np.abs(v) * 4) * np.exp(-(u / th) ** 2)
    s += np.exp(-(u * u + v * v) / 0.01)
    m[i0:i1, j0:j1] = np.clip(s, 0, 1.5)
    return layer(hexc(col) * hdr, m * a)


def light_dots(img, c, pts, col, core="#ffffff", a=1.0):
    """Bright round dots with a soft halo; pts = [(x, y, r), ...]."""
    from core import splat
    for x, y, r in pts:
        splat(img, c, x, y, r * 2.6, hexc(col) * 0.6, a * 0.35, soft=1.0)
        splat(img, c, x, y, r, hexc(col) * 1.3, a, soft=0.4, core=hexc(core) * 1.5)


class Sub:
    """A window of a Ctx: same coordinates, fewer pixels.  Draw an effect
    piece into sub.blank() with the usual helpers, then put() it back."""

    def __init__(self, c, x0, y0, x1, y1):
        self.parent = c
        (px0, py1), (px1, py0) = c.to_px(x0, y0), c.to_px(x1, y1)

        def fit(a0, a1, n):
            a0, a1 = max(0, int(a0)), min(n, int(math.ceil(a1)))
            L = min(n, max(4, ((a1 - a0 + 3) // 4) * 4))
            a0 = max(0, min(a0, n - L))
            return a0, a0 + L
        self.i0, self.i1 = fit(py0, py1, c.H)
        self.j0, self.j1 = fit(px0, px1, c.W)
        sl = (slice(self.i0, self.i1), slice(self.j0, self.j1))
        self.sl = sl
        self.X, self.Y = c.X[sl], c.Y[sl]
        self.R, self.A = c.R[sl], c.A[sl]
        self.H, self.W = self.i1 - self.i0, self.j1 - self.j0
        self.px, self.ar, self.seed, self.ss = c.px, c.ar, c.seed, c.ss
        self.rng = c.rng

    def blank(self):
        return np.zeros((self.H, self.W, 4), F32)

    def to_px(self, x, y):
        px, py = self.parent.to_px(x, y)
        return px - self.j0, py - self.i0

    def noise(self, s=1.0, ox=0.0, oy=0.0, seed=0, beta=3.0, X=None, Y=None):
        return self.parent.noise(s, ox, oy, seed, beta, self.X if X is None else X, self.Y if Y is None else Y)

    def warp_noise(self, s=1.0, ox=0.0, oy=0.0, warp=0.5, seed=0, beta=3.0, X=None, Y=None):
        return self.parent.warp_noise(s, ox, oy, warp, seed, beta, self.X if X is None else X,
                                      self.Y if Y is None else Y)

    def put(self, img, L, mode="over", gain=0.8):
        if mode == "add":
            img[self.sl] = add(img[self.sl], L, gain)
        else:
            img[self.sl] = over(img[self.sl], L)
        return img
