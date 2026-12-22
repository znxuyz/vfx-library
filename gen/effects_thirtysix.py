"""Batch 36 (2026-12-23 night): two effects for the bounce and multi-dash skill ideas —
a ricocheting bolt (彈射) and a three-dash rush of slashes (連續突進斬)."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, ease_in, hexc, layer, add, over
from fxkit import Particles, draw_sparks, stroke_mask
from shine import hot, shock, rays, glint, light_dots, taper_mask, comet

TAU = math.tau
ARC = ("#ffffff", "#dcf8ff", "#5ad0ff", "#2a70c0")
STEEL = ("#ffffff", "#eef6ff", "#8ab8ff", "#3a60c0")
GOLDX = ("#ffffff", "#fff2c0", "#ffb83a", "#6a3a08")


def _lerp(a, b, u):
    return (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)


# ===================================================================== ricochet bolt
@fx("ricochet_bolt", "彈射光彈", "projectile", frames=44, fps=30, w=512, h=320, seed=3601, anchor=(0.06, 0.6),
    tags=("投射", "彈射", "電", "多目標", "連鎖"),
    desc="一顆藍白色的電光彈從左邊射出，打中第一個敵人時炸出一圈電光和火花，接著折向下一個敵人、再下一個，一共彈三次，路徑留下漸漸淡掉的光痕，最後一下炸得最大。適合「在數個敵人之間彈射 X 次」的技能。")
def ricochet_bolt(c, t, st):
    img = c.blank()
    pts = [(-0.92, -0.2), (-0.38, 0.16), (0.1, -0.2), (0.52, 0.1)]
    seg_t = [0.0, 0.2, 0.42, 0.66]  # arrival time at each point
    # trails of segments already flown
    for k in range(3):
        a, b = pts[k], pts[k + 1]
        t0, t1 = seg_t[k], seg_t[k + 1]
        if t < t0:
            continue
        u = min(1.0, (t - t0) / (t1 - t0))
        head = _lerp(a, b, ease_in(u, 1.3))
        age = max(0.0, t - t1)
        fade = 1 - smooth(0.0, 0.3, age)
        if fade <= 0.01:
            continue
        tail = _lerp(a, b, max(0.0, ease_in(u, 1.3) - 0.9)) if u < 1 else a
        trail = stroke_mask(c, [([tail, head], 1.0)], 0.012)
        img = add(img, hot(c, trail, ARC, sig=4, a=0.55 * fade), 1.0)
        if u < 1:
            hx, hy = head
            dx, dy = b[0] - a[0], b[1] - a[1]
            L = math.hypot(dx, dy)
            img = add(img, comet(c, hx, hy, hx - dx / L * 0.28, hy - dy / L * 0.28, 0.05, ARC, sig=6), 1.0)
            img = add(img, glint(c, hx, hy, 0.16, "#e8fbff", a=0.8, rot=t * 20), 1.0)
    # hits
    for k in range(1, 4):
        q = (t - seg_t[k]) / (0.34 if k == 3 else 0.26)
        if 0 < q < 1:
            x, y = pts[k]
            big = 1.35 if k == 3 else 1.0
            img = add(img, hot(c, smooth(0.09 * big * (1 - q) + 0.01, 0.0, np.hypot(c.X - x, c.Y - y)), ARC, sig=7,
                               a=(1 - q) ** 0.7), 1.0)
            img = add(img, shock(c, x, y, (0.05 + 0.25 * ease_out(q, 2)) * big, 0.012, ARC, a=(1 - q) ** 1.2, sig=4), 1.0)
            img = add(img, rays(c, x, y, 7, 0.03, (0.12 + 0.22 * ease_out(q, 2)) * big, 8, 3601 + k, q, "#bff0ff",
                                a=(1 - q) * 0.9), 1.0)
            rng = np.random.default_rng(3601 + k)
            paths = []
            for j in range(4):
                ang = rng.uniform(0, TAU)
                L = (0.1 + 0.08 * rng.random()) * big * (0.4 + 0.6 * ease_out(q, 2))
                pp = [(x, y)]
                for s in range(1, 4):
                    pp.append((x + math.cos(ang) * L * s / 3 + rng.uniform(-0.02, 0.02),
                               y + math.sin(ang) * L * s / 3 + rng.uniform(-0.02, 0.02)))
                paths.append((pp, 1.0))
            img = add(img, hot(c, stroke_mask(c, paths, 0.006), ARC, sig=3, a=(1 - q) * 0.9), 1.0)
    if "p" not in st:
        st["p"] = [Particles(np.random.default_rng(3610 + k), 12, origin=pts[k], speed=(0.5, 1.2), size=(0.005, 0.01),
                             life=(0.2, 0.4), delay=(seg_t[k], seg_t[k] + 0.02), drag=2.5) for k in range(1, 4)]
    for P in st["p"]:
        draw_sparks(img, c, P, t, hexc("#7adcff") * 1.3, "#ffffff", tail=0.03)
    return img


# ===================================================================== rush slashes
@fx("rush_slashes", "連段突進斬", "impact", frames=40, fps=30, w=512, h=320, seed=3602, anchor=(0.06, 0.55),
    tags=("近戰", "突進", "多段", "斬擊", "連擊"),
    desc="角色化成一道銀藍色殘影，連續三次鋸齒狀突進，每次停下都留下一道交叉的斬痕和火花，殘影線一條條拖在後面，第三次突進最遠、最後在終點炸出一個金色的大十字斬。適合「連續多段突進斬擊」的技能。")
def rush_slashes(c, t, st):
    img = c.blank()
    pts = [(-0.9, -0.05), (-0.45, 0.17), (-0.02, -0.15), (0.5, 0.04)]
    seg_t = [0.0, 0.14, 0.3, 0.5]
    for k in range(3):
        a, b = pts[k], pts[k + 1]
        t0, t1 = seg_t[k], seg_t[k + 1]
        if t < t0:
            continue
        u = min(1.0, (t - t0) / (t1 - t0 - 0.04))
        head = _lerp(a, b, ease_out(u, 3))
        age = max(0.0, t - t1)
        fade = 1 - smooth(0.0, 0.35, age)
        if fade > 0.01:
            # afterimage streaks: a few parallel thin lines behind the dash
            dx, dy = b[0] - a[0], b[1] - a[1]
            L = math.hypot(dx, dy)
            nx, ny = -dy / L, dx / L
            paths = []
            for j, off in enumerate((-0.05, -0.02, 0.0, 0.025, 0.05)):
                s0 = 0.1 + 0.15 * (j % 2)
                tail = _lerp(a, head, s0)
                paths.append(([(tail[0] + nx * off, tail[1] + ny * off), (head[0] + nx * off, head[1] + ny * off)],
                              1.0 if off == 0 else 0.45))
            img = add(img, hot(c, stroke_mask(c, paths, 0.012), STEEL, sig=4, a=0.7 * fade), 1.0)
            img = add(img, hot(c, taper_mask(c, head[0], head[1], head[0] - dx / L * 0.35, head[1] - dy / L * 0.35, 0.045),
                               STEEL, sig=5, a=fade * (1 - smooth(0.7, 1.0, u) * 0.5)), 1.0)
    # slash marks at each stop
    for k in range(1, 4):
        q = (t - seg_t[k] + 0.03) / (0.45 if k == 3 else 0.3)
        if 0 < q < 1:
            x, y = pts[k]
            big = 1.5 if k == 3 else 1.0
            cols = GOLDX if k == 3 else STEEL
            draw = ease_out(min(1.0, q / 0.25), 2)
            for j, ang in enumerate((0.7, -0.7) if k < 3 else (0.785, -0.785, 0.0)):
                L = 0.24 * big * draw
                ca, sa = math.cos(ang + k), math.sin(ang + k)
                if k == 3:
                    ca, sa = math.cos(ang + math.pi / 2), math.sin(ang + math.pi / 2)
                p0, p1 = (x - ca * L, y - sa * L), (x + ca * L, y + sa * L)
                m = np.maximum(taper_mask(c, x, y, p0[0], p0[1], 0.018 * big), taper_mask(c, x, y, p1[0], p1[1], 0.018 * big))
                img = add(img, hot(c, m, cols, sig=5, a=(1 - smooth(0.4, 1.0, q))), 1.0)
            img = add(img, shock(c, x, y, (0.06 + 0.22 * ease_out(q, 2)) * big, 0.012, cols, a=(1 - q) ** 1.3 * 0.8, sig=4), 1.0)
            if k == 3:
                img = add(img, rays(c, x, y, 10, 0.05, 0.42 * ease_out(q, 2), 8, 3602, q, "#ffe08a", a=(1 - q) * 0.9), 1.0)
                img = add(img, glint(c, x, y, 0.5 * (1 - q * 0.5), "#fff6e0", a=(1 - q), rot=0.3), 1.0)
    if "p" not in st:
        st["p"] = [Particles(np.random.default_rng(3620 + k), 14 if k < 3 else 26, origin=pts[k], speed=(0.6, 1.6),
                             size=(0.005, 0.012), life=(0.25, 0.5), delay=(seg_t[k] - 0.02, seg_t[k]), drag=2.5,
                             grav=(0, -1.0)) for k in range(1, 4)]
    for k, P in enumerate(st["p"]):
        draw_sparks(img, c, P, t, hexc("#ffc060" if k == 2 else "#a8d0ff") * 1.3, "#ffffff", tail=0.04)
    return img
