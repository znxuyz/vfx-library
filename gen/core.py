"""Core toolkit for baking stylised 2D VFX into sprite sheets.

Everything works on premultiplied RGBA float32 layers of shape (H, W, 4),
rendered at `ss`x supersampling and box-filtered down when a frame is saved.
Coordinates: X runs -1..1 left to right, Y runs up (-H/W..H/W).
"""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFont

TAU = 2 * math.pi
F32 = np.float32

FONT_DIR = "/usr/share/fonts/truetype"
FONTS = {
    "serif": f"{FONT_DIR}/freefont/FreeSerif.ttf",
    "serif_b": f"{FONT_DIR}/freefont/FreeSerifBold.ttf",
    "sans": f"{FONT_DIR}/freefont/FreeSans.ttf",
    "cjk": f"{FONT_DIR}/wqy/wqy-zenhei.ttc",
}


# ----------------------------------------------------------------- colour
def hexc(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], F32)


def smooth(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0 + 1e-9), 0, 1)
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def ease_out(t, p=3):
    return 1 - (1 - np.clip(t, 0, 1)) ** p


def ease_in(t, p=2):
    return np.clip(t, 0, 1) ** p


def env(t, a, b, c=None, d=None):
    """0 -> 1 between a..b, then 1 -> 0 between c..d."""
    up = smooth(a, b, t)
    if c is None:
        return up
    return up * (1 - smooth(c, d, t))


# ----------------------------------------------------------------- noise
_TEX = {}


def fbm_tex(seed=0, beta=2.0, n=256, lo=1.0):
    """Tileable fractal noise by spectral synthesis, values 0..1."""
    key = ("fbm", seed, beta, n, lo)
    if key in _TEX:
        return _TEX[key]
    rng = np.random.default_rng(seed)
    w = rng.standard_normal((n, n))
    f = np.fft.fft2(w)
    k = np.fft.fftfreq(n) * n
    kx, ky = np.meshgrid(k, k)
    kk = np.sqrt(kx ** 2 + ky ** 2)
    amp = np.where(kk < lo, 0, 1 / np.maximum(kk, 1e-6) ** (beta / 2))
    t = np.real(np.fft.ifft2(f * amp))
    t = (t - t.mean()) / (t.std() + 1e-9)
    t = 0.5 + 0.5 * np.tanh(t / 1.6)
    _TEX[key] = t.astype(F32)
    return _TEX[key]


def worley_tex(seed=0, cells=8, n=256):
    """Tileable cellular noise -> (F1, F2) normalised by cell size."""
    key = ("wor", seed, cells, n)
    if key in _TEX:
        return _TEX[key]
    rng = np.random.default_rng(seed)
    pts = (np.arange(cells)[:, None, None] * 0 + 0)
    jit = rng.random((cells, cells, 2))
    c = (np.arange(n) + 0.5) / n * cells
    gx, gy = np.meshgrid(c, c)
    f1 = np.full((n, n), 9.0)
    f2 = np.full((n, n), 9.0)
    ix = np.floor(gx).astype(int)
    iy = np.floor(gy).astype(int)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            cx = ix + dx
            cy = iy + dy
            j = jit[cy % cells, cx % cells]
            d = np.hypot(cx + j[..., 0] - gx, cy + j[..., 1] - gy)
            f2 = np.where(d < f1, f1, np.minimum(f2, d))
            f1 = np.minimum(f1, d)
    _TEX[key] = (f1.astype(F32), f2.astype(F32))
    return _TEX[key]


def sample(tex, u, v):
    """Bilinear wrap sampling; u, v in texture repeats (1.0 = one tile)."""
    n = tex.shape[0]
    x = u * n - 0.5
    y = v * n - 0.5
    x0 = np.floor(x).astype(np.int64)
    y0 = np.floor(y).astype(np.int64)
    fx = (x - x0).astype(F32)
    fy = (y - y0).astype(F32)
    x0 %= n
    y0 %= n
    x1 = (x0 + 1) % n
    y1 = (y0 + 1) % n
    a = tex[y0, x0]
    b = tex[y0, x1]
    c = tex[y1, x0]
    d = tex[y1, x1]
    return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy


def loop_off(t, r=1.0, phase=0.0):
    """A circular offset that comes back to start at t=1 (for seamless loops)."""
    a = TAU * t + phase
    return r * math.cos(a), r * math.sin(a)


# ----------------------------------------------------------------- canvas
class Ctx:
    def __init__(self, w, h=None, ss=2, seed=0):
        h = h or w
        self.w, self.h, self.ss = w, h, ss
        self.W, self.H = w * ss, h * ss
        xs = ((np.arange(self.W) + 0.5) / self.W * 2 - 1).astype(F32)
        ar = self.H / self.W
        ys = ((np.arange(self.H) + 0.5) / self.H * 2 - 1).astype(F32) * ar
        self.X, self.Y = np.meshgrid(xs, -ys)
        self.R = np.hypot(self.X, self.Y)
        self.A = np.arctan2(self.Y, self.X)
        self.px = F32(2 / self.W)
        self.ar = ar
        self.seed = seed
        self.rng = np.random.default_rng(seed)
        # keep every effect off the frame border so sheets never show cut edges
        ex = np.abs(self.X)
        ey = np.abs(self.Y) / ar
        self.edge_fade = (smooth(1.0, 0.93, ex) * smooth(1.0, 0.93, ey)).astype(F32)

    def blank(self):
        return np.zeros((self.H, self.W, 4), F32)

    def to_px(self, x, y):
        return ((x + 1) / 2 * self.W, (self.ar - y) / (2 * self.ar) * self.H)

    def noise(self, s=1.0, ox=0.0, oy=0.0, seed=0, beta=3.0, X=None, Y=None):
        X = self.X if X is None else X
        Y = self.Y if Y is None else Y
        return sample(fbm_tex(self.seed * 31 + seed, beta), X * s * 0.25 + ox, Y * s * 0.25 + oy)

    def warp_noise(self, s=1.0, ox=0.0, oy=0.0, warp=0.5, seed=0, beta=3.0, X=None, Y=None):
        X = self.X if X is None else X
        Y = self.Y if Y is None else Y
        wx = self.noise(s * 0.7, ox * 0.6 + 0.37, oy * 0.6, seed + 101, 3.4, X, Y) - 0.5
        wy = self.noise(s * 0.7, ox * 0.6, oy * 0.6 + 0.71, seed + 202, 3.4, X, Y) - 0.5
        return self.noise(s, ox, oy, seed, beta, X + wx * warp, Y + wy * warp)


def gradmag(v, px):
    gy, gx = np.gradient(v)
    return np.sqrt(gx * gx + gy * gy)


def layer(rgb, alpha):
    """Premultiplied layer from colour (H,W,3 or 3,) and alpha (H,W)."""
    a = np.clip(alpha, 0, 1).astype(F32)
    rgb = np.broadcast_to(rgb, a.shape + (3,))
    out = np.empty(a.shape + (4,), F32)
    out[..., :3] = rgb * a[..., None]
    out[..., 3] = a
    return out


def over(dst, src):
    return src + dst * (1 - src[..., 3:4])


def add(dst, src, alpha_gain=0.6):
    """Light-like add: brightens dark and light grounds alike."""
    out = dst.copy()
    out[..., :3] += src[..., :3]
    out[..., 3] = np.clip(dst[..., 3] + src[..., 3] * alpha_gain, 0, 1)
    return out


def toon(v, bands, aa=1.0, gm=None, jitter=None):
    """Cel-shaded colour ramp.

    bands: [(threshold, hex), ...] ascending. Below the first threshold is
    transparent; each later threshold switches colour with a crisp,
    anti-aliased edge (width follows the field's gradient, ~1px).
    """
    if gm is None:
        gm = gradmag(v, 1)
    w = np.clip(gm * aa, 1e-4, 0.12)
    th0, c0 = bands[0]
    col = np.broadcast_to(hexc(c0), v.shape + (3,)).copy()
    for th, c in bands[1:]:
        m = smooth(th - w, th + w, v)[..., None]
        col = col + (hexc(c) - col) * m
    if jitter is not None:
        col = col * (1 + (jitter[..., None] - 0.5) * 0.18)
    alpha = smooth(th0 - w, th0 + w, v)
    return layer(np.clip(col, 0, 1.6), alpha)


# ----------------------------------------------------------------- blur
def _box(a, r, axis):
    if r < 1:
        return a
    n = a.shape[axis]
    pad = [(0, 0)] * a.ndim
    pad[axis] = (r + 1, r)
    c = np.cumsum(np.pad(a, pad), axis=axis, dtype=np.float64)
    hi = np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=axis)
    lo = np.take(c, np.arange(0, n), axis=axis)
    return ((hi - lo) / (2 * r + 1)).astype(F32)


def blur(a, sigma):
    """Approx. gaussian (three box passes). sigma in supersampled pixels."""
    if sigma < 0.5:
        return a
    if sigma > 10:
        f = 4 if sigma > 24 else 2
        h, w = a.shape[:2]
        small = a.reshape(h // f, f, w // f, f, *a.shape[2:]).mean(axis=(1, 3))
        small = blur(small, sigma / f)
        return np.repeat(np.repeat(small, f, 0), f, 1)
    r = max(1, int(round(math.sqrt(12 * sigma * sigma / 3 + 1) - 1) // 2))
    for _ in range(3):
        a = _box(a, r, 0)
        a = _box(a, r, 1)
    return a


def glow(src, sigma, gain=1.0, alpha_gain=0.5):
    g = blur(src, sigma) * gain
    g[..., 3] *= alpha_gain
    return g


def bloom(img, sigmas=(4, 14, 34), gain=0.55, thresh=0.6):
    """Bloom from bright pixels of img; returns img with glow added under it."""
    lum = img[..., :3].max(axis=2)
    m = smooth(thresh, 1.0, lum)[..., None]
    bright = img * m
    g = np.zeros_like(img)
    for i, s in enumerate(sigmas):
        g += blur(bright, s) * (gain / (i + 1) ** 0.5)
    g[..., 3] *= 0.45
    return over_glow(img, g)


def over_glow(img, g):
    out = img.copy()
    out[..., :3] += g[..., :3] * (1 - img[..., 3:4] * 0.5)
    out[..., 3] = np.clip(img[..., 3] + g[..., 3] * (1 - img[..., 3]), 0, 1)
    return out


# ----------------------------------------------------------------- shapes
def sdf_capsule(X, Y, ax, ay, bx, by):
    px, py = X - ax, Y - ay
    vx, vy = bx - ax, by - ay
    h = np.clip((px * vx + py * vy) / (vx * vx + vy * vy + 1e-9), 0, 1)
    return np.hypot(px - vx * h, py - vy * h)


def splat(img, ctx, x, y, r, rgb, a=1.0, soft=0.6, tail=None, core=None):
    """Draw a soft disc (or a streak if tail=(tx,ty) end point) into img."""
    rr = r + (0 if tail is None else 0)
    xs = [x] + ([tail[0]] if tail else [])
    ys = [y] + ([tail[1]] if tail else [])
    pad = r * 1.2 + ctx.px * 2
    x0, y0 = ctx.to_px(min(xs) - pad, max(ys) + pad)
    x1, y1 = ctx.to_px(max(xs) + pad, min(ys) - pad)
    i0, i1 = max(0, int(y0)), min(ctx.H, int(y1) + 1)
    j0, j1 = max(0, int(x0)), min(ctx.W, int(x1) + 1)
    if i0 >= i1 or j0 >= j1 or a <= 0.002:
        return
    X = ctx.X[i0:i1, j0:j1]
    Y = ctx.Y[i0:i1, j0:j1]
    if tail is None:
        d = np.hypot(X - x, Y - y)
    else:
        d = sdf_capsule(X, Y, x, y, tail[0], tail[1])
    e = max(r * soft, ctx.px * 1.2)
    m = smooth(r, r - e, d) * a
    col = np.asarray(rgb, F32)
    if core is not None:
        k = smooth(r * 0.55, r * 0.1, d)[..., None]
        col = col + (np.asarray(core, F32) - col) * k
    src = layer(col, m)
    img[i0:i1, j0:j1] = over(img[i0:i1, j0:j1], src)


def mask_from_pil(ctx, draw_fn, mode="L"):
    """Run draw_fn(ImageDraw, to_px, scale) on a supersampled PIL canvas."""
    im = Image.new(mode, (ctx.W, ctx.H), 0)
    d = ImageDraw.Draw(im)

    def P(x, y):
        return ctx.to_px(x, y)

    draw_fn(d, P, ctx.W / 2)
    a = np.asarray(im, F32) / 255
    return a


def rgba_from_pil(im):
    a = np.asarray(im, F32) / 255
    out = a.copy()
    out[..., :3] *= out[..., 3:4]
    return out


def rotate_mask(m, deg):
    if abs(deg) < 1e-3:
        return m
    im = Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8))
    return np.asarray(im.rotate(deg, resample=Image.BICUBIC), F32) / 255


def scale_mask(m, s):
    """Scale a centred mask by s (keeps canvas size)."""
    if abs(s - 1) < 1e-3:
        return m
    h, w = m.shape
    im = Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8))
    nw, nh = max(1, int(w * s)), max(1, int(h * s))
    im = im.resize((nw, nh), Image.BICUBIC)
    out = Image.new("L", (w, h), 0)
    out.paste(im, ((w - nw) // 2, (h - nh) // 2))
    return np.asarray(out, F32) / 255


def jagged_path(rng, a, b, depth=6, rough=0.28, decay=0.55):
    """Midpoint-displacement polyline from a to b (lightning, cracks)."""
    pts = [np.array(a, F32), np.array(b, F32)]
    amp = rough * float(np.hypot(b[0] - a[0], b[1] - a[1]))
    for _ in range(depth):
        new = [pts[0]]
        for p, q in zip(pts[:-1], pts[1:]):
            m = (p + q) / 2
            d = q - p
            n = np.array([-d[1], d[0]], F32)
            n /= (np.linalg.norm(n) + 1e-9)
            m = m + n * rng.uniform(-1, 1) * amp
            new += [m, q]
        pts = new
        amp *= decay
    return np.array(pts)


# ----------------------------------------------------------------- output
def downsample(img, ss):
    if ss == 1:
        return img
    h, w = img.shape[:2]
    return img.reshape(h // ss, ss, w // ss, ss, 4).mean(axis=(1, 3))


def finish(img):
    """Premultiplied float -> straight-alpha uint8 RGBA, soft-clipping HDR."""
    a = np.clip(img[..., 3:4], 0, 1)
    rgb = img[..., :3]
    # Over-bright light turns towards white instead of clipping in hue.
    peak = rgb.max(axis=2, keepdims=True)
    spill = np.clip(peak - 1, 0, None)
    rgb = np.minimum(rgb + spill * 0.6, 1)
    # Light brighter than its own coverage becomes coverage, so it still
    # reads with ordinary alpha blending.
    a = np.maximum(a, np.minimum(rgb.max(axis=2, keepdims=True), 1) * 0.92)
    straight = np.where(a > 1e-4, rgb / np.maximum(a, 1e-4), 0)
    straight = np.clip(straight, 0, 1)
    out = np.concatenate([straight, a], axis=2)
    return (out * 255 + 0.5).astype(np.uint8)
