"""Glam pass: the "light pollution" finish applied to every frame after the
effect function. Adds a hot multi-layer bloom, coloured halo, lens-star
glints on the brightest spots, and sparkle dust thrown off bright areas.

Strength per effect: @fx(..., glam=0..1.5). Default comes from the category.
Set glam=0 for effects that must stay soft (smoke, fog, UI ticks).
"""
import math
import numpy as np
from core import blur, smooth, F32

CAT_GLAM = {
    "fire": 1.0, "ice": 1.0, "lightning": 1.1, "holy": 1.1, "dark": 0.9, "arcane": 1.1,
    "ultimate": 1.3, "boss": 1.2, "explosion": 1.1, "impact": 1.0, "circle": 0.9,
    "oriental": 0.9, "scifi": 1.0, "projectile": 1.0, "reward": 1.0, "ui": 0.7,
    "status": 0.7, "support": 0.8, "pet": 0.8, "nature": 0.6, "wind": 0.7, "earth": 0.6,
    "water": 0.8, "character": 0.8, "ambient": 0.5, "smoke": 0.0,
}


def _saturate(rgb, k):
    m = rgb.mean(axis=2, keepdims=True)
    return np.clip(m + (rgb - m) * k, 0, None)


def _glints(img, ctx, k, rng, strength):
    """Four-point lens stars on the brightest local peaks."""
    H, W = img.shape[:2]
    lum = img[..., :3].max(axis=2) * np.clip(img[..., 3], 0, 1)
    cell = max(8, int(W / 18))
    hh, ww = H // cell, W // cell
    if hh < 1 or ww < 1:
        return
    L = lum[:hh * cell, :ww * cell].reshape(hh, cell, ww, cell)
    peak = L.max(axis=(1, 3))
    order = np.argsort(peak.ravel())[::-1]
    picked = []
    for idx in order[:40]:
        v = peak.ravel()[idx]
        if v < 0.85:
            break
        cy, cx = divmod(idx, ww)
        if any(abs(cy - py) + abs(cx - px) < 3 for py, px, _ in picked):
            continue
        sub = L[cy, :, cx, :]
        iy, ix = np.unravel_index(np.argmax(sub), sub.shape)
        picked.append((cy, cx, (cy * cell + iy, cx * cell + ix, v)))
        if len(picked) >= k:
            break
    for _, _, (py, px, v) in picked:
        size = W * (0.05 + 0.05 * rng.random()) * strength
        Lh, Lv = int(size), int(size * 0.7)
        y0, y1 = max(0, py - Lh), min(H, py + Lh + 1)
        x0, x1 = max(0, px - Lh), min(W, px + Lh + 1)
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(F32)
        dx, dy = (xx - px) / max(size, 1), (yy - py) / max(size, 1)
        th = 0.018
        streak = np.exp(-np.abs(dx) * 3.2) * np.exp(-(dy / th) ** 2)
        streak += np.exp(-np.abs(dy) * 4.2) * np.exp(-(dx / th) ** 2) * (Lv / max(Lh, 1))
        d1, d2 = (dx + dy) * 0.7071, (dx - dy) * 0.7071
        streak += 0.35 * (np.exp(-np.abs(d1) * 7) * np.exp(-(d2 / th) ** 2) +
                          np.exp(-np.abs(d2) * 7) * np.exp(-(d1 / th) ** 2))
        core = np.exp(-(dx * dx + dy * dy) / 0.004)
        a = np.clip((streak * 0.9 + core) * min(v, 1.5) * 0.85 * strength, 0, 1.6)
        col = img[py, px, :3] / max(img[py, px, 3], 1e-3)
        tint = np.clip(col * 0.5 + 0.6, 0, 1.2)
        patch = img[y0:y1, x0:x1]
        patch[..., :3] += (tint[None, None, :] * a[..., None]) * (1 - patch[..., 3:4] * 0.3)
        patch[..., 3] = np.clip(patch[..., 3] + a * 0.6 * (1 - patch[..., 3]), 0, 1)


def _sparkles(img, ctx, n, rng, strength):
    """Tiny twinkling 4-point sparks scattered around bright regions."""
    H, W = img.shape[:2]
    lum = img[..., :3].max(axis=2) * np.clip(img[..., 3], 0, 1)
    f = 8
    hh, ww = H // f, W // f
    small = lum[:hh * f, :ww * f].reshape(hh, f, ww, f).max(axis=(1, 3))
    halo = blur(small, 3.0)
    w = np.clip(halo - 0.25, 0, None) ** 1.5
    tot = w.sum()
    if tot < 1e-3:
        return
    p = (w / tot).ravel()
    idx = rng.choice(p.size, size=n, p=p)
    for i in idx:
        cy, cx = divmod(int(i), ww)
        y = int((cy + rng.random()) * f + rng.normal(0, f * 1.5))
        x = int((cx + rng.random()) * f + rng.normal(0, f * 1.5))
        if not (4 <= x < W - 4 and 4 <= y < H - 4):
            continue
        s = (1.5 + rng.random() * 4.5) * ctx.ss * strength
        r = int(s * 2) + 2
        y0, y1, x0, x1 = max(0, y - r), min(H, y + r + 1), max(0, x - r), min(W, x + r + 1)
        yy, xx = np.mgrid[y0:y1, x0:x1].astype(F32)
        dx, dy = (xx - x) / s, (yy - y) / s
        star = np.exp(-np.abs(dx) * 2.2) * np.exp(-(dy * 5) ** 2) + np.exp(-np.abs(dy) * 2.2) * np.exp(-(dx * 5) ** 2)
        star += np.exp(-(dx * dx + dy * dy) * 3)
        a = np.clip(star * (0.6 + 0.6 * rng.random()), 0, 1.2)
        src = img[min(H - 1, max(0, y)), min(W - 1, max(0, x))]
        col = src[:3] / max(src[3], 1e-3) if src[3] > 0.05 else np.array([1, 0.95, 0.8], F32)
        tint = np.clip(col * 0.4 + 0.7, 0, 1.2)
        patch = img[y0:y1, x0:x1]
        patch[..., :3] += tint[None, None, :] * a[..., None] * (1 - patch[..., 3:4] * 0.4)
        patch[..., 3] = np.clip(patch[..., 3] + a * 0.7 * (1 - patch[..., 3]), 0, 1)


def glam(img, ctx, frame, strength):
    if strength <= 0:
        return np.nan_to_num(img, nan=0.0, posinf=0.0, neginf=0.0)
    s = float(strength)
    img = np.nan_to_num(img, nan=0.0, posinf=0.0, neginf=0.0)
    rng = np.random.default_rng(ctx.seed * 7919 + frame)
    out = img.copy()
    rgb = out[..., :3]
    # 1) punch: push saturated mids a little brighter and more vivid
    out[..., :3] = _saturate(rgb, 1.0 + 0.2 * s)
    # 2) hot multi-layer bloom with saturated halo colour
    lum = out[..., :3].max(axis=2)
    m = smooth(0.45, 0.95, lum)[..., None]
    bright = out * m
    g = np.zeros_like(out)
    W = out.shape[1]
    for i, sg in enumerate((W * 0.006, W * 0.018, W * 0.045, W * 0.09)):
        g += blur(bright, sg) * (0.55 / (i + 1) ** 0.35)
    g[..., :3] = _saturate(g[..., :3], 1.35)
    g *= 0.5 * s
    g[..., 3] *= 0.5
    # the halo spreads around shapes; inside them it only adds a little, so
    # colours keep their hue instead of washing out to white
    a = out[..., 3:4]
    out[..., :3] += g[..., :3] * (1 - a * 0.85)
    out[..., 3] = np.clip(out[..., 3] + g[..., 3] * (1 - out[..., 3]), 0, 1)
    # 3) lens glints on the brightest peaks
    _glints(out, ctx, int(2 + 3 * s), rng, min(s, 1.3))
    # 4) sparkle dust thrown off bright areas
    area = float((lum > 0.6).mean())
    n = int(np.clip(area * 900, 4, 60) * s)
    _sparkles(out, ctx, n, rng, min(s, 1.2))
    return out
