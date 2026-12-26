"""12/26 細緻化(不加新款):在地下城常用的聖光綻放、暗影荊棘、煙霧團原本的樣子上多加細節。
只疊在原本畫面上面,長度、格數、大小都不變,遊戲那邊的設定不用改。"""
import math
import numpy as np
from core import TAU, hexc, smooth, ease_out, layer, add
from effects_polish import upgrade, aura


def _dots(img, c, pts, col, a=1.0):
    for x, y, r, k in pts:
        img = add(img, layer(hexc(col) * 1.2, smooth(r, 0.0, np.hypot(c.X - x, c.Y - y)) * k * a), 1.0)
    return img


@upgrade("holy_burst")
def holy_burst(c, t, st, old):
    img = old(c, t, st)
    a = 1 - smooth(0.55, 1.0, t)
    k = ease_out(t / 0.4, 3)
    # 轉動的刻度光環:一圈細線加 24 個小刻度,像聖光法陣
    rr = 0.18 + 0.5 * k
    ang = np.arctan2(c.Y, c.X) + 0.9 * t
    tick = (np.abs(((ang * 24 / TAU) % 1) - 0.5) > 0.42) * smooth(0.035, 0.0, np.abs(c.R - rr - 0.03))
    line = smooth(0.006, 0.0, np.abs(c.R - rr))
    img = add(img, layer(hexc("#fff0b8"), (tick * 0.8 + line * 0.7) * a), 1.0)
    # 中間一道往上的細光柱
    beam = smooth(0.05 * (1 - 0.5 * t), 0.0, np.abs(c.X)) * smooth(-0.1, 0.0, c.Y) * smooth(0.95, 0.3, c.Y)
    img = add(img, layer(hexc("#fff6d8"), beam * 0.55 * a * smooth(0.0, 0.15, t)), 1.0)
    # 往下飄的小光羽
    if "fd" not in st:
        r = np.random.default_rng(4201)
        st["fd"] = [(r.uniform(-0.6, 0.6), r.uniform(0.2, 0.7), r.uniform(0.15, 0.45), r.uniform(0, TAU)) for _ in range(14)]
    pts = []
    for x0, y0, dl, ph in st["fd"]:
        q = (t - dl) / 0.55
        if 0 < q < 1:
            pts.append((x0 + 0.06 * math.sin(ph + q * 5), y0 - 0.35 * q, 0.02 * (1 - 0.4 * q) + 0.006, math.sin(math.pi * q)))
    return _dots(img, c, pts, "#fff2c0")


@upgrade("dark_burst")
def dark_burst(c, t, st, old):
    img = old(c, t, st)
    # 地面上的細裂痕,荊棘刺出時一起裂開,最後跟著淡掉
    g = ease_out(t / 0.25, 3) * (1 - smooth(0.5, 0.95, t))
    ang = np.arctan2(c.Y, c.X)
    crack = np.clip(np.cos(ang * 13 + 0.7 * np.sin(c.R * 9)), 0, 1) ** 40
    crack *= smooth(0.08, 0.12, c.R) * smooth(0.75 * g + 0.05, 0.6 * g, c.R)
    img = add(img, layer(hexc("#d070ff"), crack * 0.6 * g), 1.0)
    # 內側一道紫色細環
    if 0.05 < t < 0.55:
        q = (t - 0.05) / 0.5
        img = add(img, layer(hexc("#e8b0ff"), smooth(0.007, 0.0, np.abs(c.R - (0.1 + 0.5 * ease_out(q, 2)))) * (1 - q) * 0.8), 1.0)
    # 往上飄的紫色魂光
    if "wp" not in st:
        r = np.random.default_rng(5203)
        st["wp"] = [(r.uniform(-0.45, 0.45), r.uniform(-0.2, 0.15), r.uniform(0.3, 0.6), r.uniform(0.25, 0.55), r.uniform(0, TAU)) for _ in range(16)]
    pts = []
    for x0, y0, sp, dl, ph in st["wp"]:
        q = (t - dl) / 0.45
        if 0 < q < 1:
            pts.append((x0 + 0.05 * math.sin(ph + q * 7), y0 + sp * q, 0.02 * (1 - q) + 0.007, math.sin(math.pi * q)))
    return _dots(img, c, pts, "#e0a0ff")


@upgrade("smoke_puff")
def smoke_puff(c, t, st, old):
    img = old(c, t, st)
    # 煙團外圍一層淡淡的藍灰霧氣,邊緣不會太硬
    img = aura(img, c, "#aab4d8", sig=8, k=0.8, a=0.45 * (1 - smooth(0.4, 1.0, t)))
    # 往上捲走的小煙絲與飛散的細塵
    if "ws" not in st:
        r = np.random.default_rng(10103)
        st["ws"] = [(r.uniform(-0.5, 0.5), r.uniform(-0.2, 0.2), r.uniform(0.3, 0.6), r.uniform(0.15, 0.45), r.uniform(0, TAU)) for _ in range(18)]
    pts = []
    for x0, y0, sp, dl, ph in st["ws"]:
        q = (t - dl) / 0.5
        if 0 < q < 1:
            pts.append((x0 * (1 + 0.6 * q) + 0.05 * math.sin(ph + q * 6), y0 + sp * q, 0.022 * (1 - q) + 0.006, math.sin(math.pi * q) * 0.8))
    return _dots(img, c, pts, "#e8eeff")
