"""Ninth batch: effects for monsters, bosses, traps, items and scenes.

laser beam, muzzle flash, energy charge, roar wave, defeat poof, loot beam,
shield break, acid spit, spike trap, chest burst, monster bite, enrage aura.
"""
import math
import numpy as np
from core import TAU, hexc, smooth, layer, over, add, toon, bloom, ease_out, ease_in, splat, blur
from fxkit import flash, Particles, draw_sparks, ring, radial_rays, star_burst, cel_volume, puff_field, rock_poly
from registry import fx
from sprites import Canvas
from effects_ui import _projectile
from effects_status import loop_noise, phases


# ================================================================ laser beam
@fx("laser_beam", "雷射光束", "projectile", frames=24, fps=30, loop=True, w=512, h=128, seed=1101,
    tags=("光束", "雷射", "砲台", "首領", "持續"),
    desc="往右射出的粗光束，白色核心外包青藍光，光束上有流動的波紋和小火花，可循環，左邊對準發射口。",
    anchor=(0.06, 0.5))
def laser_beam(c, t, st):
    X, Y = c.X, c.Y
    img = c.blank()
    x0 = -0.88
    u = np.clip((X - x0) / 1.9, 0, 1)
    flow = c.noise(1.0, t * 3, 0, 3, X=X * 3.0, Y=Y * 4.0)
    wob = 0.012 * np.sin(X * 14 - TAU * t * 3)
    w = 0.075 * (0.85 + 0.15 * np.sin(TAU * t * 2)) * (0.6 + 0.4 * smooth(0, 0.08, u))
    v = 1 - np.abs(Y + wob) / w + (flow - 0.5) * 0.5
    v = np.where(X > x0, v, 1 - np.hypot(X - x0, Y) / w)
    img = over(img, layer(hexc("#2fa8ff"), smooth(-0.8, 0.2, v) * 0.35))
    img = over(img, toon(v, [(0.0, "#1d6fe0"), (0.3, "#4fd2ff"), (0.6, "#c8f6ff"), (0.8, "#ffffff")]))
    # muzzle flare
    img = add(img, flash(c, 0.16 + 0.02 * math.sin(TAU * t * 4), "#e8fbff", 1.0, x0 + 0.02, 0, 1.0), 1)
    if "sp" not in st:
        r = np.random.default_rng(c.seed)
        st["sp"] = [(r.random(), r.uniform(-1, 1), r.uniform(0.006, 0.012), int(r.choice([1, 2]))) for _ in range(22)]
    for ph, side, sz, k in st["sp"]:
        a = (t * k + ph) % 1
        x = x0 + 0.1 + a * 1.8
        y = side * (0.05 + 0.1 * a)
        splat(img, c, x, y, sz, hexc("#7fe4ff"), 1 - a, soft=0.4, tail=(x - 0.06, y * 0.9), core=hexc("#ffffff"))
    return bloom(img, (3, 8, 18), 0.5, 0.75)


# =============================================================== muzzle flash
@fx("muzzle_flash", "砲口火光", "impact", frames=12, fps=30, w=256, h=192, seed=1102,
    tags=("砲台", "射擊", "火光", "命中"),
    desc="砲口一瞬間噴出的星形火光和一小團煙，往右開，左邊對準砲口，適合砲台、槍械或大砲。",
    anchor=(0.12, 0.5))
def muzzle_flash(c, t, st):
    img = c.blank()
    k = ease_out(t / 0.35, 2)
    fade = 1 - smooth(0.25, 0.6, t)
    X, Y = c.X + 0.72, c.Y
    cone = 1 - np.abs(Y) / (0.08 + 0.5 * np.clip(X, 0, 1.5) * k) - X / (1.6 * k + 0.05)
    cone = np.where(X > -0.05, cone, -2)
    n = c.noise(5, t * 2, 0, 4)
    d = cone + (n - 0.5) * 0.6 - (1 - fade) * 1.5
    img = over(img, toon(d, [(0.0, "#d8461e"), (0.2, "#ffa23a"), (0.5, "#fff0a8"), (0.75, "#ffffff")]))
    if 0.05 < t < 0.4:
        m = star_burst(c, 6, 0.05, 0.45 * k + 0.05, 0.05, rot=0.0, seed=2)
        m = np.roll(m, int(-0.72 / c.px), axis=1)
        img = add(img, layer(hexc("#fff6c8"), m * fade), 1)
    from fxkit import dust_ring_puffs
    smoke = dust_ring_puffs(c, c.blank(), t, 0.04 + 0.12 * t, 7, sc=0.65, n=7, cols=("#5d6684", "#8c97b3", "#c4cce0", "#eef2fa"),
                            rim="#3a4058", alpha=0.85, sy=0.7, disk=True, cx=-0.4 + 0.5 * t)
    img = over(smoke, img)
    return bloom(img, (3, 8, 16), 0.45, 0.75)


# =============================================================== energy charge
@fx("energy_charge", "蓄力集氣", "arcane", frames=32, fps=30, loop=True, w=256, seed=1103,
    tags=("蓄力", "集氣", "大招前", "首領", "持續"),
    desc="光點和細光線從四周往中心吸進來，中間的光球慢慢鼓起、脈動，可循環，放在大招出手前或首領準備攻擊時。")
def energy_charge(c, t, st):
    img = c.blank()
    pulse = 0.5 + 0.5 * math.sin(TAU * t * 2)
    img = over(img, layer(hexc("#ffcf5a"), smooth(0.55, 0.0, c.R) * 0.25))
    for r0, w in ((0.62 - 0.4 * ((t * 2) % 1), 0.012), (0.62 - 0.4 * ((t * 2 + 0.5) % 1), 0.012)):
        img = over(img, layer(hexc("#ffe6a0"), ring(c, r0, w) * smooth(0.2, 0.45, r0) * 0.8))
    if "p" not in st:
        r = np.random.default_rng(c.seed)
        st["p"] = [(r.uniform(0, TAU), r.random(), int(r.choice([1, 2])), r.uniform(0.008, 0.016)) for _ in range(30)]
    for ang, ph, k, sz in st["p"]:
        a = (t * k + ph) % 1
        rr = 0.85 * (1 - ease_in(a, 1.6)) + 0.12
        x, y = math.cos(ang) * rr, math.sin(ang) * rr
        tx, ty = math.cos(ang) * (rr + 0.12), math.sin(ang) * (rr + 0.12)
        splat(img, c, x, y, sz, hexc("#ffb43a"), math.sin(math.pi * a), soft=0.35, tail=(tx, ty), core=hexc("#fffbe0"))
    core = 1 - c.R / (0.16 + 0.03 * pulse) + (loop_noise(c, 6, t, 3) - 0.5) * 0.4
    img = over(img, toon(core, [(0.0, "#ff8a1f"), (0.25, "#ffd25a"), (0.55, "#fff6d0"), (0.8, "#ffffff")]))
    return bloom(img, (3, 9, 20), 0.5, 0.75)


# ================================================================== roar wave
@fx("roar_wave", "怒吼震波", "impact", frames=28, fps=30, w=320, seed=1104,
    tags=("首領", "怒吼", "震波", "範圍"),
    desc="從中心一圈圈往外推的半透明震波，帶著扭曲的波紋線和一點塵土，適合怪物怒吼、首領登場或範圍擊退。")
def roar_wave(c, t, st):
    from shine import hot, shock, rays, glint
    img = c.blank()
    # roaring core: hot orange-white burst that pulses
    pulse = (1 - smooth(0.0, 0.5, t)) * (0.8 + 0.2 * math.sin(t * 60))
    img = add(img, flash(c, 0.4, "#ff7a2a", 0.6 * pulse), 1.0)
    img = add(img, hot(c, smooth(0.16, 0.0, c.R) * pulse, ("#ffffff", "#ffd07a", "#ff5a1a", "#8a1a0a"), sig=8), 1.0)
    # shockwave rings, each with a distortion halo and a hot crest
    for i in range(4):
        q = (t - i * 0.11) / 0.68
        if q <= 0 or q >= 1:
            continue
        k = ease_out(q, 2)
        r = 0.08 + 0.88 * k
        wob = (c.noise(3, i, q, 5 + i) - 0.5) * 0.05
        a = (1 - q) ** 1.1
        D = np.abs(c.R - r + wob)
        img = add(img, layer(hexc("#ff9a5a"), smooth(0.22, 0.0, D) * 0.22 * a), 1.0)
        w = 0.03 * (1 - k) + 0.008
        cols = ("#ffffff", "#ffd8a0", "#ff6a2a", "#7a1a0a") if i % 2 == 0 else ("#fff4e0", "#ffb0a0", "#ff3a3a", "#5a0a1a")
        img = add(img, hot(c, smooth(w, 0.0, D), cols, sig=6, a=a, hdr=1.15), 1.0)
    # speed lines streaming outward
    if t < 0.75:
        img = add(img, rays(c, 0, 0, 13, 0.15 + 0.6 * t, 0.45 + 0.8 * t, 14, c.seed, t * 3, "#ffe0c0",
                            a=0.55 * (1 - smooth(0.4, 0.75, t)), hdr=1.1), 1.0)
    # flying grit and embers
    if "p" not in st:
        rng = np.random.default_rng(c.seed)
        st["p"] = Particles(rng, 26, speed=(1.0, 2.0), size=(0.008, 0.016), life=(0.4, 0.8), drag=2.5, spread_r=0.15)
        st["e"] = Particles(rng, 40, speed=(1.2, 2.6), size=(0.006, 0.014), life=(0.3, 0.7), drag=2.0, spread_r=0.1)
    draw_sparks(img, c, st["p"], t, hexc("#c9b08a"), None, tail=0.04)
    draw_sparks(img, c, st["e"], t, hexc("#ff8a3a") * 1.3, "#fff2d0", tail=0.06)
    if t < 0.14:
        img = add(img, flash(c, 0.55, "#fff2e0", 1 - t / 0.14), 1)
        img = add(img, glint(c, 0, 0, 0.5, "#fff4e0", a=1 - t / 0.14, rot=0.3), 1.0)
    return img


# ================================================================ defeat poof
@fx("defeat_poof", "擊倒消散", "smoke", frames=30, fps=30, w=256, seed=1105,
    tags=("擊敗", "怪物", "消失", "煙"),
    desc="怪物被打倒時噴出一團白煙，夾著小星星和閃光往上散掉，卡通遊戲最常見的敵人消失效果。")
def defeat_poof(c, t, st):
    img = c.blank()
    k = ease_out(t / 0.35, 2.5)
    erode = ease_in(np.clip((t - 0.3) / 0.7, 0, 1), 1.5) * 1.3
    for i, (cx, cy, rr) in enumerate(((0, 0, 0.36), (-0.3, -0.05, 0.24), (0.3, -0.02, 0.26), (-0.12, 0.28, 0.22),
                                     (0.16, 0.3, 0.2))):
        X = c.X - cx * (0.3 + 0.9 * k)
        Y = c.Y - cy * (0.3 + 0.9 * k) - 0.3 * t
        d = puff_field(c, 0, 0, rr * (0.3 + 0.7 * k), t * 0.3 + i, 11 + i, 0.4, 1.5, X=X, Y=Y) - erode
        img = over(img, cel_volume(c, d * 0.6, ("#8a90b0", "#c2c8de", "#eef0fa", "#ffffff"),
                                   depth=0.09, soft=0.03, rim="#4a4f6a"))
    cv = Canvas(c)
    if "s" not in st:
        r = np.random.default_rng(c.seed)
        st["s"] = [(r.uniform(0, TAU), r.uniform(0.5, 0.85), r.uniform(0.05, 0.08), r.uniform(-3, 3)) for _ in range(7)]
    for ang, dist, sz, spin in st["s"]:
        q = np.clip((t - 0.05) / 0.75, 0, 1)
        if q <= 0 or q >= 1:
            continue
        rr = dist * ease_out(q, 2.5)
        cv.sprite("star5", math.cos(ang) * rr, math.sin(ang) * rr + 0.2 * q, sz * (1 - q * 0.5), ang=spin * q,
                  fill="#ffd84a", line="#9a5a00", hi="#fff6c0", alpha=1 - smooth(0.6, 1.0, q))
    img = over(img, cv.layer())
    if t < 0.15:
        img = add(img, flash(c, 0.45, "#ffffff", 1 - t / 0.15), 1)
    # 12/26 細緻化:一開始的細衝擊環、煙散時往上飄的小光點
    if t < 0.4:
        k = t / 0.4
        img = add(img, layer(hexc("#fff4d0"), ring(c, 0.15 + 0.7 * ease_out(k, 2.5), 0.02 * (1 - k) + 0.003) * (1 - k)), 0.9)
    if "mo" not in st:
        r2 = np.random.default_rng(c.seed + 3)
        st["mo"] = [(r2.uniform(-0.4, 0.4), r2.uniform(-0.1, 0.25), r2.uniform(0.3, 0.6), r2.uniform(0.2, 0.5), r2.uniform(0, TAU)) for _ in range(14)]
    for x0, y0, sp, dl, ph in st["mo"]:
        qq = (t - dl) / 0.5
        if 0 < qq < 1:
            px = x0 + 0.04 * math.sin(ph + qq * 7); py = y0 + sp * qq
            dot = smooth(0.024 * (1 - qq) + 0.008, 0.0, np.hypot(c.X - px, c.Y - py))
            img = add(img, layer(hexc("#fff2b0") * 1.2, dot * math.sin(math.pi * qq)), 1.0)
    return img


# =================================================================== loot beam
@fx("loot_beam", "寶物光柱", "reward", frames=40, fps=24, loop=True, w=192, h=512, seed=1106,
    tags=("寶物", "掉落", "稀有", "光柱", "持續"),
    desc="掉寶時從地面往上的細長光柱，地上一圈光暈，光點沿著光柱往上飄，可循環。金色是傳說級，換色就能做紫色史詩、藍色稀有。",
    anchor=(0.5, 0.92))
def loot_beam(c, t, st):
    X, Y = c.X, c.Y
    img = c.blank()
    gy = -c.ar * 0.84
    h = np.clip((Y - gy) / (c.ar * 1.8), 0, 1)
    breathe = 0.5 + 0.5 * math.sin(TAU * t)
    streak = loop_noise(c, 2.0, t, 5, X=X * 4, Y=Y * 0.5)
    w = 0.2 * (1 - 0.55 * h) * (0.9 + 0.1 * breathe)
    v = 1 - np.abs(X) / w - h * 0.9 + (streak - 0.5) * 0.5
    v = np.where(Y > gy - 0.05, v, -3)
    img = over(img, layer(hexc("#ffcf3a"), smooth(-1.2, 0.2, v) * 0.3 * (1 - h)))
    img = over(img, toon(v, [(0.0, "#e89a1c"), (0.25, "#ffd25a"), (0.55, "#fff2b0"), (0.8, "#ffffff")]))
    gx = np.hypot(X, (Y - gy) * 3.2)
    img = over(img, layer(hexc("#ffcf3a"), smooth(0.7, 0.2, gx) * (0.35 + 0.15 * breathe)))
    img = over(img, layer(hexc("#fff6d0"), smooth(0.03, 0.0, np.abs(gx - 0.45 - 0.05 * breathe))))
    cv = Canvas(c)
    if "p" not in st:
        st["p"] = phases(c.seed, 14)
    for x0, ph, k, r in st["p"]:
        a = (t * k + ph) % 1
        y = gy + 0.1 + a * c.ar * 1.6
        x = x0 * 0.22 * (1 - a * 0.5)
        cv.sprite("star4", x, y, 0.035 + 0.02 * r, ang=a * 3, fill="#fffbe0", line="#d08a00", alpha=math.sin(math.pi * a))
    img = over(img, cv.layer())
    return bloom(img, (3, 9, 20), 0.4, 0.8)


# ================================================================ shield break
@fx("shield_break", "護盾破碎", "status", frames=28, fps=30, w=320, seed=1107,
    tags=("護盾", "破碎", "防禦", "命中"),
    desc="藍色護盾先一閃，裂成一片片六角形碎片往外飛散後消失，適合護盾被打破或首領破防。")
def shield_break(c, t, st):
    img = c.blank()
    if "sh" not in st:
        r = np.random.default_rng(c.seed)
        sh = []
        for i in range(22):
            ang = r.uniform(0, TAU)
            rr = r.uniform(0.25, 0.6)
            sh.append((math.cos(ang) * rr, math.sin(ang) * rr, ang + r.uniform(-0.3, 0.3), r.uniform(0.6, 1.2),
                       r.uniform(0.08, 0.14), r.uniform(-6, 6), rock_poly(r, 6, 0.25)))
        st["sh"] = sh
    if t < 0.22:
        q = t / 0.22
        bub = 1 - np.abs(c.R - 0.6) / 0.05
        img = over(img, layer(hexc("#7fc8ff"), smooth(0.62, 0.0, c.R) * 0.25 * (1 - q)))
        img = over(img, layer(hexc("#e8f8ff"), smooth(0.0, 0.6, bub) * (1 - q * 0.5)))
        rng = np.random.default_rng(3)
        paths = []
        for _ in range(6):
            a = rng.uniform(0, TAU)
            paths.append([(0.05 * math.cos(a), 0.05 * math.sin(a)), (0.6 * math.cos(a + 0.2), 0.6 * math.sin(a + 0.2))])
        from fxkit import stroke_mask
        m = stroke_mask(c, [(p, 1.0) for p in paths], 0.012 * q * 2)
        img = add(img, layer(hexc("#ffffff"), m), 1)
    cv = Canvas(c)
    q = np.clip((t - 0.15) / 0.85, 0, 1)
    if q > 0:
        for x, y, ang, sp, sz, spin, poly in st["sh"]:
            d = sp * ease_out(q, 2.2) * 0.7
            px = x + math.cos(ang) * d
            py = y + math.sin(ang) * d - 0.3 * q * q
            cv.sprite([tuple(p) for p in poly], px, py, sz * (1 - q * 0.4), ang=spin * q, fill="#9fdcff", line="#1d5fa8",
                      hi="#ffffff", alpha=1 - smooth(0.55, 1.0, q), lw=0.12)
    img = over(img, cv.layer())
    if 0.14 < t < 0.3:
        img = add(img, flash(c, 0.7, "#e8f8ff", 1 - (t - 0.14) / 0.16), 1)
    return bloom(img, (3, 8, 18), 0.35, 0.8)


# =================================================================== acid spit
@fx("acid_spit", "酸液彈", "projectile", frames=24, fps=30, loop=True, w=320, h=160, seed=1108,
    tags=("飛行道具", "毒", "酸液", "怪物", "持續"),
    desc="往右飛的黃綠色酸液團，後面拖著滴落的黏液和小泡泡，原地循環，適合史萊姆、蜘蛛或植物怪吐酸。",
    anchor=(0.75, 0.5))
def acid_spit(c, t, st):
    img = _projectile(c, t, st, [(0.0, "#3f7a12"), (0.25, "#8fd61e"), (0.55, "#d6ff6a"), (0.82, "#f8ffd0")],
                      "#8fd61e", "#e8ff9a", "#3f7a12", r=0.15, tail=1.0, seed=17, shape="disc")
    if "d" not in st:
        r = np.random.default_rng(c.seed)
        st["d"] = [(r.random(), r.uniform(0.012, 0.022)) for _ in range(6)]
    for ph, sz in st["d"]:
        a = (t + ph) % 1
        x = 0.35 - a * 0.9
        y = -0.06 - 0.35 * a * a
        splat(img, c, x, y, sz * (1 - a * 0.5), hexc("#8fd61e"), 1 - a, soft=0.3, tail=(x + 0.02, y + 0.05),
              core=hexc("#e8ff9a"))
    return img


# =================================================================== spike trap
@fx("spike_trap", "地刺陷阱", "earth", frames=30, fps=30, w=320, h=256, seed=1109,
    tags=("陷阱", "地刺", "大地", "地面"),
    desc="地面先出現裂縫和塵土，一排尖石刺猛地從地裡竄出，停一下再縮回去，適合陷阱機關或土系怪物的範圍攻擊。",
    anchor=(0.5, 0.8))
def spike_trap(c, t, st):
    gy = -c.ar * 0.6
    img = c.blank()
    up = ease_out(np.clip((t - 0.15) / 0.12, 0, 1), 3) * (1 - ease_in(np.clip((t - 0.7) / 0.25, 0, 1), 2))
    # ground crack shadow
    crack = 1 - np.hypot(c.X / 0.8, (c.Y - gy) / 0.07)
    img = over(img, layer(hexc("#3a2a1e"), smooth(0.0, 0.4, crack) * 0.55 * smooth(0.0, 0.12, t)
                          * (1 - smooth(0.85, 1.0, t))))
    cv = Canvas(c)
    spikes = [(-0.55, 0.5, 0.09), (-0.32, 0.75, 0.11), (-0.1, 0.95, 0.12), (0.12, 0.85, 0.12), (0.34, 0.65, 0.1),
              (0.55, 0.45, 0.08)]
    for i, (x, hh, w) in enumerate(sorted(spikes, key=lambda s: -s[1])):
        lag = np.clip(up * 1.15 - abs(x) * 0.25, 0, 1)
        top = gy + hh * lag
        if lag <= 0.02:
            continue
        S = max(top - gy, w * 1.2)
        pts = [(-w / S, 0), (0, (top - gy) / S), (w / S, 0), (w * 0.4 / S, -0.03 / S), (-w * 0.4 / S, -0.03 / S)]
        cv.sprite(pts, x, gy, S, fill="#a6907a", line="#3a2a1e", hi="#e6d6c0", lw=0.04 / S)
    img = over(img, cv.layer())
    if "pb" not in st:
        st["pb"] = Particles(np.random.default_rng(c.seed), 20, origin=(0, gy), speed=(0.8, 1.6),
                             angle=(0.4, math.pi - 0.4), size=(0.01, 0.02), life=(0.3, 0.6), delay=(0.14, 0.2),
                             drag=1.5, grav=(0, -3.0), spread_r=0.5)
    draw_sparks(img, c, st["pb"], t, hexc("#8a7058"), None, tail=0.02)
    dust = 1 - np.hypot(c.X / (0.5 + 0.5 * up), (c.Y - gy - 0.05) / 0.16) + (c.noise(3, t, 0, 4) - 0.5) * 0.8 \
        - smooth(0.3, 0.9, t) * 1.3 - smooth(0.2, 0.1, t) * 2
    img = over(img, cel_volume(c, dust * 0.5, ("#6e5a46", "#9c8466", "#c9b08a"), depth=0.06, soft=0.02, alpha=0.8))
    return img


# ================================================================ chest burst
@fx("chest_burst", "寶箱開啟", "reward", frames=36, fps=30, w=320, seed=1110,
    tags=("寶箱", "獎勵", "開箱", "光芒"),
    desc="從一個點往上噴出扇形金光，夾著金幣、寶石和星星往上跳再落下，放在寶箱打開或抽獎開出好東西的瞬間。",
    anchor=(0.5, 0.72))
def chest_burst(c, t, st):
    X, Y = c.X, c.Y - (-0.45)
    img = c.blank()
    A = np.arctan2(Y, X)
    R = np.hypot(X, Y)
    k = ease_out(t / 0.3, 2.5)
    fade = 1 - smooth(0.55, 1.0, t)
    fan = smooth(0.75, 0.35, np.abs(A - math.pi / 2)) * (Y > -0.02)
    rays = radial_rays(c, 9, 5.0, seed=4, phase=t * 1.5)
    rays = np.roll(rays, int(0.45 / c.px), axis=0)
    img = over(img, layer(hexc("#ffd25a"), fan * smooth(1.25 * k + 0.01, 0.0, R) * k * (0.5 + 0.7 * rays) * fade))
    img = add(img, flash(c, 0.25 + 0.1 * k, "#fff6d0", fade, 0, -0.45, 1.0), 1)
    cv = Canvas(c)
    if "it" not in st:
        r = np.random.default_rng(c.seed)
        st["it"] = [(r.uniform(-0.6, 0.6), r.uniform(1.4, 2.1), r.choice(["disc", "diamond", "star5"]),
                     r.uniform(0.05, 0.075), r.uniform(-5, 5), r.uniform(0, 0.12)) for _ in range(12)]
    cols = {"disc": ("#ffcf3a", "#8a4b00"), "diamond": ("#6fe0ff", "#1d5fa8"), "star5": ("#ffd84a", "#9a5a00")}
    for vx, vy, shape, sz, spin, dl in st["it"]:
        q = t - 0.05 - dl
        if q <= 0:
            continue
        x = vx * q
        y = -0.45 + vy * q - 2.6 * q * q
        fill, line = cols[shape]
        if shape == "diamond" and vx < 0:
            fill, line = "#ff6a9a", "#8a1d4a"
        cv.sprite(shape, x, y, sz, ang=spin * q, fill=fill, line=line, hi="#ffffff",
                  sx=abs(math.cos(spin * q * 2)) * 0.6 + 0.4 if shape == "disc" else 1.0, alpha=1 - smooth(0.75, 1.0, t))
    img = over(img, cv.layer())
    return bloom(img, (3, 9, 20), 0.4, 0.8)


# ================================================================ monster bite
@fx("monster_bite", "怪物咬擊", "impact", frames=18, fps=30, w=256, seed=1111,
    tags=("咬", "怪物", "命中", "野獸"),
    desc="上下兩排白色尖牙的殘影猛地咬合，咬合瞬間噴出紅色衝擊光和碎星，適合野獸、龍或怪物的近戰攻擊。")
def monster_bite(c, t, st):
    from shine import hot, shock, rays, glint
    img = c.blank()
    close = ease_in(np.clip(t / 0.3, 0, 1), 2.5)
    gap = 0.55 * (1 - close) + 0.02
    fade = 1 - smooth(0.45, 0.85, t)
    # menacing red glow between the jaws as they close
    pre = smooth(0.0, 0.25, t) * (1 - smooth(0.3, 0.5, t))
    img = add(img, layer(hexc("#ff1a2a"), smooth(0.7, 0.0, np.hypot(c.X / 1.1, c.Y / max(gap, 0.08))) * 0.5 * pre), 1.0)
    # speed streaks behind each jaw
    for side in (1, -1):
        if t < 0.32:
            for k in range(3):
                gk = 0.55 * (1 - ease_in(np.clip((t - 0.03 * (k + 1)) / 0.3, 0, 1), 2.5)) + 0.02
                m = smooth(0.02, 0.0, np.abs(c.Y - side * (gk + 0.05))) * smooth(0.62, 0.4, np.abs(c.X))
                img = add(img, layer(hexc("#ff6a6a"), m * 0.25 * (1 - k / 3)), 1.0)
    # glowing jaw outline
    jaw = np.zeros_like(c.X)
    for side in (1, -1):
        y0 = side * gap
        yy = y0 + side * 0.08 * (1 - (c.X / 0.6) ** 2) + side * 0.05
        jaw = np.maximum(jaw, smooth(0.025, 0.0, np.abs(c.Y - yy)) * (np.abs(c.X) < 0.62))
    img = add(img, hot(c, jaw * fade, ("#ffd0c0", "#ff3a3a", "#a00a2a", "#3a0010"), sig=6, a=0.9, hdr=1.0, core_m=0.4), 1.0)
    cv = Canvas(c)
    for side in (1, -1):
        y0 = side * gap
        arc = [(x, y0 + side * 0.08 * (1 - (x / 0.6) ** 2)) for x in np.linspace(-0.6, 0.6, 7)]
        cv.polyline([(x, y + side * 0.06) for x, y in arc], 0.045, "#5a1020", fade)
        for i, x in enumerate(np.linspace(-0.48, 0.48, 6)):
            yb = y0 + side * 0.08 * (1 - (x / 0.6) ** 2)
            L = 0.28 if i in (0, 5) else 0.2
            pts = [(-0.075 / L, 0), (0, -side), (0.075 / L, 0)]
            cv.sprite(pts, float(x), yb, L, fill="#fff8f0", line="#5a1020", hi="#ffffff", alpha=fade, lw=0.03 / L,
                      shine=-0.6 + 1.4 * smooth(0.15, 0.35, t))
    img = over(img, cv.layer())
    # tooth-tip glints
    if t < 0.32:
        for x in (-0.48, 0.48):
            for side in (1, -1):
                img = add(img, glint(c, x, side * (gap - 0.06), 0.09, "#ffe0e0", a=0.8 * (1 - t / 0.32), rot=0.4), 1.0)
    # the snap: hot crimson burst, shock ring, rays, sparks
    if 0.26 < t < 0.85:
        q = (t - 0.26) / 0.59
        m = star_burst(c, 9, 0.05, 0.4 + 0.35 * ease_out(q, 2), 0.06, rot=0.3, seed=9)
        img = add(img, hot(c, m * (1 - q), ("#ffffff", "#ffb0a0", "#ff2a2a", "#7a0018"), sig=7, hdr=1.2), 1.0)
        img = add(img, flash(c, 0.45, "#ff5a4a", 0.7 * (1 - q) ** 2), 1)
        img = add(img, flash(c, 0.22, "#fff4ea", (1 - q) ** 2), 1)
        img = add(img, shock(c, 0, 0, 0.15 + 0.7 * ease_out(q, 2), 0.02, ("#ffffff", "#ff8a7a", "#d0102a", "#4a0010"),
                             sy=0.55, a=(1 - q), sig=5), 1.0)
        img = add(img, rays(c, 0, 0, 9, 0.1, 0.7 + 0.3 * q, 10, c.seed, 0.3, "#ffb0a0", a=(1 - q) * 0.8), 1.0)
        img = add(img, glint(c, 0, 0, 0.45 * (1 - q * 0.5), "#fff0f0", a=1 - q, rot=0.2), 1.0)
        if "p" not in st:
            st["p"] = Particles(np.random.default_rng(c.seed), 34, speed=(1.2, 2.6), size=(0.008, 0.02),
                                life=(0.25, 0.55), drag=2.5, spread_r=0.05)
        draw_sparks(img, c, st["p"], q * 0.6, hexc("#ff5a3a") * 1.3, "#fff0d0", tail=0.06)
    return img


# ================================================================ enrage aura
@fx("enrage_aura", "狂暴紅氣", "status", frames=40, fps=24, loop=True, w=256, h=320, seed=1112,
    tags=("首領", "狂暴", "憤怒", "增益", "持續"),
    desc="角色身邊竄起紅黑色的火焰狀氣，帶怒氣符號似的火花往上冒，可循環，適合首領血量變低進入狂暴。",
    anchor=(0.5, 0.85))
def enrage_aura(c, t, st):
    X, Y = c.X, c.Y
    img = c.blank()
    gy = -c.ar * 0.7
    h = np.clip((Y - gy) / (c.ar * 1.5), 0, 1.3)
    n = loop_noise(c, 3.5, t, 6, X=X * 1.4, Y=Y * 0.7 - 0, warp=0.8)
    shell = 1 - np.abs(np.abs(X) - 0.38 * (1 - 0.4 * h)) / (0.16 * (1 - 0.5 * h) + 0.02)
    v = shell + (n - 0.5) * 1.1 - h * 1.1 + 0.15
    v = np.where(Y > gy - 0.05, v, -3)
    img = over(img, layer(hexc("#ff2a1a"), smooth(-1.0, 0.0, v) * 0.25))
    img = over(img, toon(v, [(0.0, "#3a0610"), (0.15, "#a8121e"), (0.4, "#ff3a2a"), (0.7, "#ffb08a")]))
    gx = np.hypot(X, (Y - gy) * 3.0)
    img = over(img, layer(hexc("#c8161e"), smooth(0.6, 0.3, gx) * 0.4))
    if "p" not in st:
        st["p"] = phases(c.seed, 16)
    for x0, ph, k, r in st["p"]:
        a = (t * k + ph) % 1
        y = gy + 0.05 + a * c.ar * 1.5
        x = x0 * 0.5 + 0.05 * math.sin(TAU * (a + r))
        splat(img, c, x, y, 0.012 + 0.008 * r, hexc("#ff5a2a"), math.sin(math.pi * a), soft=0.35,
              tail=(x, y - 0.08), core=hexc("#ffe0c0"))
    return bloom(img, (3, 9, 20), 0.35, 0.75)
