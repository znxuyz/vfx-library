"""Batch 43 (2026-12-24): top-down effects drawn for three 易經 moves in the dungeon:
a heaven trigram disc that flies with the shot (乾), a fire trigram seal that flares then bursts (離)
and a bubbling marsh pool (兌). Lay them flat on the ground."""
import math
import numpy as np
from registry import fx
from core import smooth, ease_out, hexc, layer, add, over
from shine import hot

TAU = math.tau
GOLD = ("#ffffff", "#fff4c8", "#f0c050", "#7a4a10")
FIRE = ("#ffffff", "#fff0b0", "#ff8a20", "#8a1a00")
MARSH = ("#ffffff", "#e8ffd0", "#8ad040", "#2a4a10")


def _bars(c, pattern, cx=0.0, cy=0.0, w=0.5, gap=0.2, th=0.06, rot=0.0):
    """Mask of a trigram: three horizontal bars (1 = solid, 0 = broken), top to bottom."""
    ca, sa = math.cos(rot), math.sin(rot)
    X = (c.X - cx) * ca + (c.Y - cy) * sa
    Y = -(c.X - cx) * sa + (c.Y - cy) * ca
    m = np.zeros_like(c.X)
    for k, solid in enumerate(pattern):
        yy = gap * (1 - k)
        band = smooth(th, th * 0.6, np.abs(Y - yy)) * smooth(w, w - 0.04, np.abs(X))
        if not solid:
            band = band * smooth(0.07, 0.12, np.abs(X))
        m = np.maximum(m, band)
    return m


# ===================================================================== heaven trigram disc (loop)
@fx("qian_disc", "乾卦金輪", "light", frames=24, fps=30, loop=True, w=256, h=256, seed=4301, anchor=(0.5, 0.5),
    tags=("易經", "乾", "金", "投射物", "旋轉", "循環", "俯視"),
    desc="俯視的一面金色輪盤:外圈一圈刻紋一直轉,中間浮著乾卦三條實線,邊上拖著幾道金光。平貼跟著投射物飛、循環播,適合易經乾卦、金屬性的飛行招。")
def qian_disc(c, t, st):
    img = c.blank()
    ph = t * TAU
    R, A = c.R, c.A
    img = over(img, layer(hexc("#3a2408"), smooth(0.8, 0.5, R) * 0.5))
    rim = smooth(0.03, 0.0, np.abs(R - 0.72))
    img = add(img, hot(c, rim, GOLD, sig=4, a=1.0), 1.0)
    teeth = (0.5 + 0.5 * np.cos((A - ph / 4) * 24)) ** 8 * smooth(0.05, 0.0, np.abs(R - 0.62))
    img = add(img, layer(hexc("#ffd870"), teeth * 0.9), 1.0)
    swish = (0.5 + 0.5 * np.cos(A - ph)) ** 10 * smooth(0.06, 0.0, np.abs(R - 0.85))
    img = add(img, layer(hexc("#fff0c0") * 1.2, swish * 0.8), 1.0)
    bars = _bars(c, (1, 1, 1), w=0.36, gap=0.17, th=0.045)
    img = add(img, hot(c, bars, GOLD, sig=3, a=0.9 + 0.1 * math.sin(ph * 2)), 1.0)
    return img


# ===================================================================== fire trigram seal → burst (one-shot)
@fx("li_fire_seal", "離卦火印", "fire", frames=28, fps=30, loop=False, w=320, h=320, seed=4302, anchor=(0.5, 0.5),
    tags=("易經", "離", "火", "爆炸", "預警", "俯視"),
    desc="俯視的離卦火印:地上先亮出一圈火紋和離卦(中間斷開的三條線),一下子收緊,接著從中心炸開一團火光和一圈火環,最後剩幾點火星。平貼地上播一次,適合先預警再爆炸的火系招。")
def li_fire_seal(c, t, st):
    img = c.blank()
    R, A = c.R, c.A
    pre = 1.0 - smooth(0.3, 0.42, t)
    k = ease_out(min(1.0, t / 0.3))
    ring = smooth(0.02, 0.0, np.abs(R - (0.8 - 0.15 * k))) * pre
    img = add(img, hot(c, ring, FIRE, sig=4, a=0.9), 1.0)
    runes = (0.5 + 0.5 * np.cos(A * 12 + t * 8)) ** 6 * smooth(0.04, 0.0, np.abs(R - (0.68 - 0.12 * k))) * pre
    img = add(img, layer(hexc("#ffb040"), runes * 0.8), 1.0)
    bars = _bars(c, (1, 0, 1), w=0.32 * (0.6 + 0.4 * k), gap=0.15, th=0.04)
    img = add(img, hot(c, bars, FIRE, sig=3, a=0.95 * pre), 1.0)
    u = np.clip((t - 0.32) / 0.68, 0, 1)
    if u > 0:
        e = ease_out(u)
        ball = smooth(0.55 * e + 0.05, 0.0, R) * (1 - smooth(0.2, 0.7, u))
        img = add(img, layer(hexc("#ffcf70") * 1.3, ball * 0.9), 1.0)
        img = add(img, layer(hexc("#ff5a10"), smooth(0.75 * e + 0.05, 0.2 * e, R) * (1 - smooth(0.3, 0.9, u)) * 0.6), 1.0)
        shock = smooth(0.04, 0.0, np.abs(R - 0.9 * e)) * (1 - u)
        img = add(img, hot(c, shock, FIRE, sig=4, a=1.0), 1.0)
        rng = np.random.default_rng(4302)
        for _ in range(14):
            a = rng.uniform(0, TAU); s = rng.uniform(0.5, 0.95)
            px, py = math.cos(a) * s * e, math.sin(a) * s * e
            d = np.hypot(c.X - px, c.Y - py)
            img = add(img, layer(hexc("#ffe0a0") * 1.2, smooth(0.025, 0.0, d) * (1 - u)), 1.0)
    return img


# ===================================================================== bubbling marsh (loop)
@fx("marsh_bubbles", "兌澤毒沼", "poison", frames=36, fps=30, loop=True, w=384, h=384, seed=4303, anchor=(0.5, 0.5),
    tags=("易經", "兌", "毒", "沼澤", "地面", "循環", "俯視"),
    desc="俯視的一池黃綠色毒沼:邊緣不規則地輕輕起伏,水面一圈圈慢慢流動,泡泡此起彼落冒上來又破掉。平貼地上循環播,適合毒沼、持續傷害的地面區域。")
def marsh_bubbles(c, t, st):
    img = c.blank()
    ph = t * TAU
    R, A = c.R, c.A
    edge = 0.82 + 0.05 * np.sin(A * 5 + ph) + 0.03 * np.sin(A * 9 - ph * 2)
    pool = smooth(edge, edge - 0.08, R)
    img = over(img, layer(hexc("#34521a"), pool * 0.6))
    flow = (0.5 + 0.5 * np.cos(R * 18 - ph + 2 * c.noise(3, seed=4))) ** 4 * pool
    img = add(img, layer(hexc("#a8e050"), flow * 0.35), 1.0)
    rim = smooth(0.02, 0.0, np.abs(R - edge + 0.02))
    img = add(img, layer(hexc("#9ad048"), rim * 0.55), 1.0)
    if "b" not in st:
        rng = np.random.default_rng(4303)
        bs = []
        while len(bs) < 18:
            x, y = rng.uniform(-0.7, 0.7, 2)
            if math.hypot(x, y) < 0.68:
                bs.append((x, y, rng.uniform(0, 1), rng.uniform(0.03, 0.06)))
        st["b"] = bs
    for x, y, off, sz in st["b"]:
        u = (t + off) % 1.0
        d = np.hypot(c.X - x, c.Y - y)
        if u < 0.7:
            r = sz * ease_out(u / 0.7)
            img = over(img, layer(hexc("#c8f070"), smooth(r, r - 0.012, d) * 0.6))
            img = add(img, layer(hexc("#f0ffd0"), smooth(0.01, 0.0, np.hypot(c.X - x + r * 0.35, c.Y - y - r * 0.35)) * 0.9), 1.0)
        else:
            k = (u - 0.7) / 0.3
            img = add(img, layer(hexc("#d8ff90"), smooth(0.008, 0.0, np.abs(d - sz - 0.05 * k)) * (1 - k)), 1.0)
    return img
