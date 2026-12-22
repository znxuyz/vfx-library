"""Tenth batch: more monster effects.

ghost wail, web shot, poison bubbles, spore cloud, slime splat, shadow tendrils,
bat swarm, frost breath.
"""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, add, toon, bloom, ease_out, ease_in, splat, sdf_capsule
from fxkit import flash, Particles, draw_sparks, ring, cel_volume, puff_field, stroke_mask
from registry import fx
from sprites import Canvas
from effects_ui import _projectile
from effects_status import loop_noise, phases


def _ghost(cv, x, y, s, a, look=1.0, alpha=1.0, body="#eef0ff", line="#5a4f8a"):
    """A little sheet ghost: round head, wavy hem, two eyes and an 'o' mouth."""
    pts = [(-0.7, 0.2), (-0.62, 0.6), (-0.3, 0.92), (0.1, 1.0), (0.5, 0.82), (0.72, 0.4), (0.72, -0.5)]
    for i in range(6):  # hem
        u = 0.72 - (i + 1) * 1.42 / 6
        pts.append((u + 0.12, -0.75 + 0.12 * math.sin(i * 2 + a * 9)))
        pts.append((u, -0.5))
    cv.sprite(pts, x, y, s, fill=body, line=line, hi="#ffffff", alpha=alpha, lw=0.12)
    cv.ellipse(x + s * 0.12 * look, y + s * 0.38, s * 0.11, fill="#2a2148", alpha=alpha, sy=1.4)
    cv.ellipse(x + s * 0.42 * look, y + s * 0.38, s * 0.1, fill="#2a2148", alpha=alpha, sy=1.4)
    cv.ellipse(x + s * 0.28 * look, y + s * 0.02, s * 0.1, fill="#2a2148", alpha=alpha, sy=1.3)


# ================================================================= ghost wail
@fx("ghost_wail", "幽魂哀嚎", "dark", frames=36, fps=30, w=320, seed=1201,
    tags=("幽靈", "暗影", "恐懼", "範圍"),
    desc="淡紫色的音波圈一圈圈擴散，幾隻小幽靈一邊打轉一邊往外飄走，適合幽靈、亡靈系怪物的恐懼技能。")
def ghost_wail(c, t, st):
    img = c.blank()
    img = over(img, layer(hexc("#8a6fd6"), smooth(0.7, 0.0, c.R) * 0.22 * math.sin(math.pi * t)))
    for i in range(4):
        q = (t - i * 0.12) / 0.6
        if 0 < q < 1:
            r = 0.12 + 0.8 * ease_out(q, 2)
            wob = 0.02 * np.sin(c.A * 9 + q * 8 + i)
            img = over(img, layer(hexc("#d8ccff"), ring(c, r + wob, 0.02 + 0.03 * (1 - q)) * (1 - q) * 0.8))
    cv = Canvas(c)
    for i in range(5):
        a0 = TAU * i / 5 + 0.4
        q = np.clip((t - 0.06 * i) / 0.8, 0, 1)
        if q <= 0 or q >= 1:
            continue
        rr = 0.08 + 0.62 * ease_out(q, 1.6)
        ang = a0 + 1.6 * q
        x, y = math.cos(ang) * rr, math.sin(ang) * rr * 0.8 + 0.1 * q
        _ghost(cv, x, y, 0.1 + 0.05 * q, q + i, look=1 if math.cos(ang) > 0 else -1,
               alpha=math.sin(math.pi * q) ** 0.6)
    img = over(img, cv.layer())
    return bloom(img, (3, 8, 18), 0.35, 0.8)


# ================================================================== web shot
@fx("web_shot", "蛛網束縛", "status", frames=36, fps=30, w=320, seed=1202,
    tags=("蜘蛛", "束縛", "定身", "狀態"),
    desc="白色蛛絲從中心射出八條，再一圈圈繞成蜘蛛網，最後淡掉，適合蜘蛛怪的定身技或陷阱。")
def web_shot(c, t, st):
    img = c.blank()
    out = ease_out(np.clip(t / 0.25, 0, 1), 2.5)
    wrap = np.clip((t - 0.15) / 0.45, 0, 1)
    fade = 1 - smooth(0.75, 1.0, t)
    rng = np.random.default_rng(5)
    n = 8
    angs = [TAU * i / n + rng.uniform(-0.15, 0.15) for i in range(n)]
    lens = [0.78 * rng.uniform(0.85, 1.0) for _ in range(n)]
    paths = [([(0, 0), (math.cos(a) * L * out, math.sin(a) * L * out)], 1.0) for a, L in zip(angs, lens)]
    m = stroke_mask(c, paths, 0.011)
    spirals = []
    rings = 6
    for k in range(rings):
        rk = 0.12 + k * 0.11
        if wrap * rings < k:
            break
        part = min(1.0, wrap * rings - k)
        pts = []
        for i in range(int(n * part) + 1):
            j = i % n
            sag = 0.88
            a1 = angs[j]
            pts.append((math.cos(a1) * rk, math.sin(a1) * rk))
            if i < int(n * part):
                a2 = angs[(j + 1) % n] + (TAU if j == n - 1 else 0)
                am = (a1 + a2) / 2
                pts.append((math.cos(am) * rk * sag, math.sin(am) * rk * sag))
        if len(pts) > 1:
            spirals.append((pts, 1.0))
    if spirals:
        m = np.maximum(m, stroke_mask(c, spirals, 0.008))
    from shine import hot, shock, glint, light_dots
    SILK = ("#ffffff", "#ece6ff", "#9a7aff", "#3a1a7a")
    img = add(img, hot(c, m, SILK, sig=5, a=fade * 0.55), 1.0)
    img = over(img, layer(hexc("#6a6488"), np.roll(m, 3, axis=0) * 0.4 * fade))
    img = over(img, layer(hexc("#f4f2ff"), m * fade))
    if t < 0.12:
        img = add(img, flash(c, 0.25, "#ffffff", 1 - t / 0.12), 1)
    sq = smooth(0.0, 0.35, t)
    if sq < 1:
        img = add(img, shock(c, 0, 0, 0.05 + 0.85 * ease_out(sq, 2.5), 0.01, SILK, a=(1 - sq), sig=4), 1.0)
    # glowing tips while the strands shoot out
    if out < 1:
        light_dots(img, c, [(math.cos(a) * L * out, math.sin(a) * L * out, 0.014) for a, L in zip(angs, lens)],
                   "#c8b8ff", a=1.0)
    # dew drops on the finished rings, with a light that runs round the web
    run = (t * 1.5) % 1.0
    for k in range(rings):
        rk = 0.12 + k * 0.11
        if wrap * rings < k + 1:
            break
        for j, a1 in enumerate(angs):
            if (j + k) % 2:
                continue
            x, y = math.cos(a1) * rk, math.sin(a1) * rk
            tw = 0.55 + 0.45 * math.sin(t * 18 + j * 2 + k)
            light_dots(img, c, [(x, y, 0.011)], "#c8e8ff", a=fade * tw)
            if abs(((j / n) - run + 0.5) % 1.0 - 0.5) < 0.04 and k % 2 == 0:
                img = add(img, glint(c, x, y, 0.13, "#ffffff", a=fade, rot=0.4), 1.0)
    if 0.55 < t < 0.75:
        img = add(img, glint(c, 0, 0, 0.35, "#ffffff", a=math.sin((t - 0.55) / 0.2 * math.pi), rot=0.2), 1.0)
    return img


# ============================================================ poison bubbles
@fx("poison_bubbles", "毒泡泡", "status", frames=40, fps=24, loop=True, w=256, seed=1203,
    tags=("毒", "泡泡", "狀態", "持續", "沼澤"),
    desc="紫綠色的毒泡泡從下面冒出來慢慢往上飄，到頂端啪一聲破掉，可循環，適合中毒狀態、毒沼澤或毒系怪物。",
    anchor=(0.5, 0.75))
def poison_bubbles(c, t, st):
    img = c.blank()
    base = 1 - np.hypot(c.X / 0.55, (c.Y + 0.52) / 0.12)
    img = over(img, layer(hexc("#7a3fb0"), smooth(0.0, 0.8, base) * 0.45))
    if "b" not in st:
        st["b"] = phases(c.seed, 16)
    cv = Canvas(c)
    for x0, ph, k, r in st["b"]:
        a = (t * k + ph) % 1
        y = -0.5 + a * 1.25
        x = x0 * 0.4 + 0.04 * math.sin(TAU * (a * 2 + r))
        s = 0.04 + 0.05 * r
        if a < 0.85:
            col = "#9be05a" if r > 0.4 else "#c58aff"
            cv.ellipse(x, y, s, fill=col, line="#3a2160", width=0.006, alpha=0.85 * smooth(0.0, 0.08, a))
            cv.ellipse(x - s * 0.35, y + s * 0.35, s * 0.28, fill="#ffffff", alpha=0.8 * smooth(0.0, 0.08, a))
        else:
            q = (a - 0.85) / 0.15
            for j in range(5):
                ang = TAU * j / 5 + r * 3
                cv.ellipse(x + math.cos(ang) * s * (1 + q * 1.5), y + math.sin(ang) * s * (1 + q * 1.5),
                           s * 0.18 * (1 - q), fill="#c8ff8a", alpha=1 - q)
    img = over(img, cv.layer())
    return img


# ================================================================ spore cloud
@fx("spore_cloud", "孢子雲", "smoke", frames=36, fps=30, w=320, seed=1204,
    tags=("蘑菇", "孢子", "毒", "睡眠", "範圍"),
    desc="一團黃褐色的孢子煙噴開，煙裡和四周飄著發亮的小孢子點，慢慢散掉，適合蘑菇怪、植物系怪物的催眠或中毒技。")
def spore_cloud(c, t, st):
    img = c.blank()
    k = ease_out(t / 0.4, 2)
    erode = ease_in(np.clip((t - 0.35) / 0.65, 0, 1), 1.5) * 1.2
    for i, (cx, cy, rr) in enumerate(((0, -0.05, 0.4), (-0.32, -0.12, 0.26), (0.33, -0.1, 0.27),
                                      (-0.1, 0.25, 0.25), (0.2, 0.22, 0.22))):
        X = c.X - cx * (0.4 + 0.8 * k)
        Y = c.Y - cy * (0.4 + 0.8 * k) - 0.15 * t
        d = puff_field(c, 0, 0, rr * (0.35 + 0.65 * k), t * 0.25 + i, 21 + i, 0.5, 1.6, X=X, Y=Y) - erode
        img = over(img, cel_volume(c, d * 0.5, ("#7a8a3a", "#b4c25a", "#e0ec8a", "#f8ffd0"),
                                   depth=0.08, soft=0.07, alpha=0.62))
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(c.seed), 40, speed=(0.4, 1.1), size=(0.008, 0.016),
                            life=(0.6, 1.0), delay=(0.0, 0.25), drag=2.0, grav=(0, 0.25), spread_r=0.2)
    x, y, vx, vy, age, alive = st["p"].at(t)
    for i in np.nonzero(alive)[0]:
        tw = 0.6 + 0.4 * math.sin(age[i] * 20 + i)
        splat(img, c, x[i], y[i], st["p"].size[i], hexc("#e6ff7a"), (1 - age[i]) * tw, soft=0.5, core=hexc("#ffffff"))
    return bloom(img, (3, 8, 16), 0.3, 0.8)


# ================================================================ slime splat
@fx("slime_splat", "黏液四濺", "water", frames=26, fps=30, w=320, seed=1205,
    tags=("史萊姆", "黏液", "命中", "減速"),
    desc="綠色黏液啪地一聲在中心炸開，濺出一圈水滴和地上的一灘黏液，慢慢縮回去，適合史萊姆命中或減速陷阱。",
    anchor=(0.5, 0.62))
def slime_splat(c, t, st):
    img = c.blank()
    gy = -0.25
    k = ease_out(t / 0.25, 2.5)
    shrink = smooth(0.5, 1.0, t)
    puddle = 1 - np.hypot(c.X / (0.62 * k + 0.02), (c.Y - gy) / (0.13 * k + 0.01)) \
        + (c.noise(4, 0, 0, 3) - 0.5) * 0.5 - shrink * 1.2
    img = over(img, cel_volume(c, puddle * 0.4, ("#2f8a3c", "#4fc25e", "#9ff0a8", "#e8fff0"),
                               depth=0.04, soft=0.01, rim="#1b4a26"))
    blob = 1 - np.hypot(c.X, (c.Y - gy - 0.1) * 1.2) / (0.28 * (1 - ease_in(t / 0.45, 2)) + 1e-3)
    if t < 0.45:
        img = over(img, cel_volume(c, blob * 0.5 + (c.noise(5, t, 0, 4) - 0.5) * 0.4,
                                   ("#2f8a3c", "#4fc25e", "#9ff0a8", "#ffffff"), depth=0.06, soft=0.02, rim="#1b4a26"))
    if "d" not in st:
        st["d"] = Particles(np.random.default_rng(c.seed), 22, origin=(0, gy + 0.08), speed=(1.0, 2.2),
                            angle=(0.15, math.pi - 0.15), size=(0.035, 0.065), life=(0.5, 0.8), drag=0.6,
                            grav=(0, -4.5))
    x, y, vx, vy, age, alive = st["d"].at(t)
    for i in np.nonzero(alive)[0]:
        if y[i] < gy - 0.05:
            continue
        r = st["d"].size[i] * (1 - age[i] * 0.4)
        splat(img, c, x[i], y[i], r, hexc("#4fc25e"), 1.0, soft=0.15, tail=(x[i] - vx[i] * 0.04, y[i] - vy[i] * 0.04),
              core=hexc("#bff5c6"))
        splat(img, c, x[i] - r * 0.35, y[i] + r * 0.35, r * 0.28, hexc("#ffffff"), 0.9, soft=0.3)
    from shine import shock, glint, light_dots
    GOO = ("#ffffff", "#c8ffb0", "#4fd84a", "#1a6a20")
    # splat impact: flash and a squashed ring on the ground
    img = add(img, flash(c, 0.3, "#e8ffd0", (1 - smooth(0.0, 0.18, t)) * 0.8, 0, gy + 0.1), 1.0)
    sq = smooth(0.0, 0.45, t)
    if sq < 1:
        img = add(img, shock(c, 0, gy, 0.08 + 0.8 * ease_out(sq, 2.5), 0.014, GOO, sy=0.25, a=(1 - sq) * 1.1, sig=4), 1.0)
    # wet shine on the puddle: a moving highlight streak and little bubbles
    pa = (1 - shrink) * smooth(0.05, 0.2, t)
    hl = smooth(0.04, 0.0, np.abs(c.Y - gy - 0.04 - 0.02 * np.sin(c.X * 6))) * smooth(0.45 * k, 0.1 * k, np.abs(c.X + 0.1 - 0.15 * t))
    img = add(img, layer(hexc("#f4fff0"), hl * 0.7 * pa), 1.0)
    for i in range(7):
        ph = (t * 2.2 + i / 7) % 1.0
        bx = (i / 6 - 0.5) * 0.9 * k
        r = 0.012 + 0.018 * ph
        if pa > 0.05:
            light_dots(img, c, [(bx, gy + 0.03 + 0.03 * math.sin(i), r)], "#9ff0a8", a=pa * (1 - ph) * 0.9)
    if 0.12 < t < 0.4:
        img = add(img, glint(c, -0.12, gy + 0.18, 0.2, "#ffffff", a=math.sin((t - 0.12) / 0.28 * math.pi), rot=0.3), 1.0)
    return img


# ============================================================ shadow tendrils
@fx("shadow_tendrils", "暗影觸手", "dark", frames=36, fps=30, w=320, h=288, seed=1206,
    tags=("暗影", "觸手", "束縛", "地面", "首領"),
    desc="地上裂開一圈紫黑色的影子，五條暗影觸手扭動著竄出來甩一下，再縮回地裡，適合暗黑系首領或召喚束縛。",
    anchor=(0.5, 0.82))
def shadow_tendrils(c, t, st):
    img = c.blank()
    gy = -c.ar * 0.68
    open_ = ease_out(np.clip(t / 0.18, 0, 1), 2) * (1 - smooth(0.82, 1.0, t))
    pool = 1 - np.hypot(c.X / (0.7 * open_ + 0.01), (c.Y - gy) / (0.14 * open_ + 0.01)) + (c.noise(4, t, 0, 2) - 0.5) * 0.3
    img = over(img, layer(hexc("#9a5aff"), smooth(-0.3, 0.1, pool) * 0.5 * open_))
    img = over(img, toon(pool, [(0.0, "#2a1048"), (0.3, "#14062a")]))
    up = ease_out(np.clip((t - 0.12) / 0.2, 0, 1), 2) * (1 - ease_in(np.clip((t - 0.62) / 0.28, 0, 1), 2))
    field = np.full_like(c.X, -1.0)
    for i, (x0, L, ph) in enumerate(((-0.45, 0.55, 0.0), (-0.22, 0.85, 1.3), (0.0, 1.05, 2.1), (0.24, 0.8, 3.0),
                                     (0.46, 0.6, 4.2))):
        h = L * up
        if h < 0.02:
            continue
        n = 10
        prev = (x0, gy)
        for j in range(1, n + 1):
            s = j / n
            sway = 0.16 * s * s * math.sin(TAU * t * 1.4 + ph + s * 3)
            p = (x0 + sway, gy + h * s)
            w = 0.07 * (1 - s) + 0.012
            d = sdf_capsule(c.X, c.Y, prev[0], prev[1], p[0], p[1])
            field = np.maximum(field, 1 - d / w)
            prev = p
    img = over(img, layer(hexc("#b47aff"), smooth(-0.6, 0.0, field) * 0.35))
    img = over(img, toon(field, [(0.0, "#1e0a3a"), (0.25, "#3e1a6e"), (0.65, "#7a42c8")]))
    if "p" not in st:
        st["p"] = Particles(np.random.default_rng(c.seed), 24, origin=(0, gy), speed=(0.3, 0.8),
                            angle=(1.2, 1.9), size=(0.008, 0.016), life=(0.5, 1.0), delay=(0.1, 0.5),
                            drag=0.8, spread_r=0.6)
    draw_sparks(img, c, st["p"], t, hexc("#c89aff"), "#ffffff", tail=0.03)
    return bloom(img, (3, 8, 16), 0.3, 0.8)


# ================================================================== bat swarm
@fx("bat_swarm", "蝙蝠群", "projectile", frames=32, fps=30, w=512, h=256, seed=1207,
    tags=("蝙蝠", "暗影", "召喚", "飛行"),
    desc="一群紫黑色的小蝙蝠從左邊拍著翅膀成群飛向右邊，邊飛邊上下亂竄，適合吸血鬼、蝙蝠王召喚或暗影衝鋒。",
    anchor=(0.12, 0.5))
def bat_swarm(c, t, st):
    img = c.blank()
    if "b" not in st:
        r = np.random.default_rng(c.seed)
        st["b"] = [(r.uniform(-0.45, 0.45), r.uniform(0.0, 0.4), r.uniform(0.13, 0.19), r.uniform(0, TAU),
                    r.uniform(1.6, 2.2)) for _ in range(12)]
    cv = Canvas(c)
    for y0, dl, s, ph, sp in st["b"]:
        q = t - dl
        if q <= 0:
            continue
        x = -0.85 + q * sp
        if x > 0.95:
            continue
        y = y0 + 0.06 * math.sin(q * 14 + ph)
        flap = math.sin(q * 40 + ph)
        wing = [(0, 0.1), (0.5, 0.35 + 0.5 * flap), (0.95, 0.2 + 0.4 * flap), (0.75, -0.05), (0.5, 0.05),
                (0.3, -0.15), (0, -0.2), (-0.3, -0.15), (-0.5, 0.05), (-0.75, -0.05), (-0.95, 0.2 + 0.4 * flap),
                (-0.5, 0.35 + 0.5 * flap)]
        a = 1 - smooth(0.82, 0.95, x)
        cv.sprite(wing, x, y, s, fill="#6a43a8", line="#1b1030", alpha=a, lw=0.12)
        cv.ellipse(x + s * 0.12, y + s * 0.05, s * 0.07, fill="#ffdf5a", alpha=a)
    img = over(img, cv.layer())
    return img


# ================================================================ frost breath
@fx("frost_breath", "冰霜吐息", "ice", frames=32, fps=30, w=512, h=256, seed=1208,
    tags=("冰", "吐息", "龍", "首領", "範圍"),
    desc="從左邊往右噴出的冰藍色寒氣，越往外越寬，裡面夾著旋轉的冰晶和雪花，適合冰龍、雪怪或冰系首領，左邊對準嘴巴。",
    anchor=(0.06, 0.5))
def frost_breath(c, t, st):
    X, Y = c.X + 0.9, c.Y
    img = c.blank()
    reach = 1.85 * ease_out(np.clip(t / 0.35, 0, 1), 2)
    fade = 1 - smooth(0.65, 1.0, t)
    tailcut = smooth(0.6, 1.0, t) * 1.8
    width = 0.05 + 0.2 * np.clip(X, 0, 2)
    n = c.warp_noise(2.5, -t * 3, 0, 0.6, 7, X=X, Y=Y)
    v = 1 - np.abs(Y) / width - smooth(reach - 0.4, reach, X) * 2 + (n - 0.5) * 0.9 - smooth(tailcut, tailcut - 0.3, X) * 2
    v = v - (1 - fade) * (1.0 + n * 1.5)
    v = v - smooth(0.6, 0.95, c.X + (n - 0.5) * 0.4) * 3 - smooth(0.36, 0.49, np.abs(Y)) * 3
    v = np.where(X > -0.02, v, -3)
    img = over(img, layer(hexc("#8fd8ff"), smooth(-0.8, 0.2, v) * 0.3 * fade))
    img = over(img, toon(v, [(0.0, "#2f7fd0"), (0.4, "#6ac4ff"), (0.85, "#c8f0ff"), (1.2, "#ffffff")]))
    cv = Canvas(c)
    if "f" not in st:
        r = np.random.default_rng(c.seed)
        st["f"] = [(r.uniform(-1, 1), r.uniform(0, 0.4), r.uniform(0.03, 0.06), r.uniform(-6, 6)) for _ in range(16)]
    for side, dl, s, spin in st["f"]:
        q = (t - dl) / 0.6
        if q <= 0 or q >= 1:
            continue
        x = 0.05 + q * 1.7
        if x > reach:
            continue
        y = side * (0.05 + 0.22 * x) * 0.8
        cv.sprite("flake", x - 0.9, y, s * (0.6 + 0.6 * q), ang=spin * q, fill="#ffffff", line="#3a8ad6",
                  alpha=math.sin(math.pi * q))
    img = over(img, cv.layer())
    return bloom(img, (3, 9, 20), 0.4, 0.8)
