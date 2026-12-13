"""More non-character entities (batch 10 onward). Imported at the bottom of monsters.py."""
from monsters import Ent, SKILLS, OUT, WHITE, fx, star  # noqa: F401

MAKERS = []
HOOKS = []  # run after every entity exists, to add skills to older entities


def hook(f):
    HOOKS.append(f)
    return f


def maker(f):
    MAKERS.append(f)
    return f


# ================================================================== ghost
@maker
def ghost():
    e = Ent("ghost", "幽靈", "幽靈", "monster", "飄在半空的白色小幽靈，會哀嚎嚇人、召喚暗影觸手和穿牆突襲。", 70, [16, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -40, -90, 20),
        ("head", "pelvis", 0, -60, -90, 24),
        ("arm_b", "pelvis", -8, -66, 150, 16),
        ("arm_f", "pelvis", 10, -66, 30, 16),
        ("sword", "head", 16, -70, 0, 6),
    ], {"main": ("身體", "#eef0ff"), "shade": ("陰影", "#b9bde8"), "eye": ("眼睛", "#2a1d4a"),
        "mouth": ("嘴巴", "#4a2f7a")}, k=1.2)
    e.part("pelvis", "poly", "shade", 1, pts=[(-20, -66), (-22, -40), (-26, -22), (-16, -28), (-10, -18),
                                             (-2, -26), (6, -16), (12, -28), (20, -22), (20, -50)])
    e.part("head", "poly", "main", 2, pts=[(-19, -64), (-18, -84), (-8, -94), (6, -95), (17, -86), (21, -70),
                                           (21, -46), (14, -34), (8, -42), (2, -30), (-4, -40), (-12, -30),
                                           (-17, -42)])
    e.part("arm_b", "capsule", "shade", 0.5, a=(-8, -66), b=(-21, -58), r=4)
    e.part("arm_f", "capsule", "main", 3, a=(10, -66), b=(23, -58), r=4)
    e.part("head", "ellipse", "eye", 4, outline=0, at=(5, -74), rx=3, ry=5)
    e.part("head", "ellipse", "eye", 4, outline=0, at=(15, -74), rx=2.6, ry=4.6)
    e.part("head", "circle", WHITE, 5, outline=0, at=(6, -76), r=1.2)
    e.part("head", "circle", WHITE, 5, outline=0, at=(16, -76), r=1.0)
    e.part("sword", "ellipse", "mouth", 5, outline=0, at=(11, -63), rx=2.6, ry=3.4)
    e.part("head", "ellipse", "#ffc4dc", 5, outline=0, at=(-1, -66), rx=2.6, ry=1.4)
    e.anim("idle", "飄浮", 32, 24, [e.key(0), e.key(0.25, (0, -4), pelvis=-84, arm_b=140, arm_f=40),
                                  e.key(0.5, (0, -7)), e.key(0.75, (0, -4), pelvis=-96, arm_b=160, arm_f=20),
                                  e.key(1)], loop=True)
    e.anim("wail", "哀嚎", 36, 30, [e.key(0), e.key(0.3, (-4, 2), head=-100, arm_b=110, arm_f=70),
                                   e.key(0.45, (4, -8), "out", head=-80, arm_b=190, arm_f=-10),
                                   e.key(0.85, (4, -8), "linear", head=-82, arm_b=186, arm_f=-6), e.key(1)])
    e.anim("cast", "召喚", 34, 30, [e.key(0), e.key(0.35, (0, -10), arm_b=200, arm_f=-20, head=-96),
                                   e.key(0.5, (2, 4), "out", arm_b=120, arm_f=60, head=-84),
                                   e.key(0.85, (2, 4), "linear", arm_b=122, arm_f=58, head=-84), e.key(1)])
    e.anim("rush", "穿牆突襲", 30, 30, [e.key(0), e.key(0.25, (-12, -4), pelvis=-100, head=-100),
                                     e.key(0.5, (150, 0), "out", pelvis=-60, head=-70, arm_b=170, arm_f=10),
                                     e.key(0.7, (150, 0), "linear", pelvis=-66), e.key(1)])
    SKILLS["ghost"] = [
        dict(id="wail", name="恐懼哀嚎", anim="wail",
             fx=[fx("ghost_wail", 14, at="tip", dx=30, scale=0.9)],
             screen=[{"screen": "shake", "frame": 16, "power": 2, "dur": 0.6}]),
        dict(id="tendrils", name="暗影觸手", anim="cast",
             fx=[fx("shadow_tendrils", 16, at="target_ground", dy=6, scale=0.9)]),
        dict(id="rush", name="穿牆突襲", anim="rush", afterimages=4,
             fx=[fx("shadow_claw", 15, scale=0.6), fx("spirit_wisps", 2, at="self", scale=0.5)]),
        dict(id="vanish", name="消失", anim="wail", fx=[fx("soul_rise", 10, at="self_ground", scale=0.6)]),
    ]
    return e


# ================================================================== mushroom
@maker
def mushroom():
    e = Ent("mushroom", "蘑菇怪", "蘑菇怪", "monster", "紅帽白點的蘑菇怪，會噴孢子雲、冒毒泡泡和用頭撞人。", 30, [0, -6], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -2, -90, 26),
        ("head", "pelvis", 0, -28, -90, 24),
        ("leg_b", "pelvis", -6, -4, 100, 6),
        ("leg_f", "pelvis", 7, -4, 80, 6),
        ("sword", "head", 0, -52, -90, 6),
    ], {"main": ("菇帽", "#e2483e"), "dot": ("白點", "#fff4e0"), "stem": ("菇柄", "#f3dfbf"),
        "under": ("菌褶", "#c9a882")}, k=1.25)
    e.part("leg_b", "ellipse", "under", 0.5, at=(-7, -2), rx=6, ry=3.5)
    e.part("pelvis", "poly", "stem", 1, pts=[(-13, -2), (-15, -14), (-12, -28), (12, -28), (15, -14), (13, -2)])
    e.part("leg_f", "ellipse", "stem", 1.5, at=(8, -2), rx=6, ry=3.5)
    e.part("pelvis", "ellipse", OUT, 2, outline=0, at=(1, -17), rx=1.8, ry=3)
    e.part("pelvis", "ellipse", OUT, 2, outline=0, at=(9, -17), rx=1.6, ry=2.8)
    e.part("pelvis", "ellipse", "#ff9aa8", 2, outline=0, at=(13, -12), rx=2.4, ry=1.3)
    e.part("head", "poly", "under", 3, pts=[(-26, -30), (26, -30), (20, -27), (-20, -27)])
    e.part("head", "poly", "main", 4, pts=[(-28, -30), (-26, -40), (-18, -50), (-6, -56), (6, -56), (18, -50),
                                           (26, -40), (28, -30)])
    for x, y, r in ((-14, -42, 4.5), (2, -49, 3.5), (15, -40, 5), (-3, -36, 2.4), (22, -33, 2.2)):
        e.part("head", "circle", "dot", 5, outline=0, at=(x, y), r=r)
    e.anim("idle", "搖晃", 30, 24, [e.key(0), e.key(0.25, (0, 0), head=-84), e.key(0.5, (0, 1), pelvis=-92),
                                  e.key(0.75, (0, 0), head=-96), e.key(1)], loop=True)
    e.anim("puff", "噴孢子", 34, 30, [e.key(0), e.key(0.3, (0, 3), pelvis=-94, head=-100),
                                    e.key(0.45, (0, -6), "out", pelvis=-86, head=-80),
                                    e.key(0.6, (0, 0), "in", pelvis=-90, head=-90),
                                    e.key(0.85, (0, 0), "linear"), e.key(1)])
    e.anim("headbutt", "頭槌", 28, 30, [e.key(0), e.key(0.3, (-6, 0), pelvis=-104, head=-110),
                                     e.key(0.5, (60, -8), "out", pelvis=-60, head=-50),
                                     e.key(0.7, (60, 0), "linear", pelvis=-70, head=-64), e.key(1)])
    SKILLS["mushroom"] = [
        dict(id="spores", name="催眠孢子", anim="puff",
             fx=[fx("spore_cloud", 14, at="self", dy=-30, scale=0.75),
                 fx("spore_cloud", 18, scale=0.7, look={"hue": 300, "sat": 1.0, "light": 1.0})]),
        dict(id="poison", name="毒泡泡", anim="puff", fx=[fx("poison_bubbles", 16, at="target_ground", dy=4, scale=0.7,
                                                              dur=2.4)]),
        dict(id="headbutt", name="頭槌", anim="headbutt", fx=[fx("hit_spark", 14, scale=0.5),
                                                              fx("stun_stars", 16, dy=-40, scale=0.5, dur=1.4)]),
    ]
    return e


# ================================================================== spider
@maker
def spider():
    e = Ent("spider", "毒蜘蛛", "蜘蛛", "monster", "八隻腳的紫色毒蜘蛛，會吐蛛網定身、毒咬和噴毒液。", 22, [12, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", -6, -20, 180, 18),
        ("head", "pelvis", 8, -20, 0, 12),
        ("lb1", "pelvis", -10, -20, 200, 20), ("lb2", "pelvis", -4, -20, 160, 20),
        ("lf1", "pelvis", 4, -20, -20, 20), ("lf2", "pelvis", 10, -20, 20, 20),
        ("sword", "head", 20, -18, 0, 6),
    ], {"main": ("身體", "#6a3fa0"), "dark": ("腳", "#3d2360"), "mark": ("花紋", "#ff5aa8"),
        "eye": ("眼睛", "#ffdf5a")}, k=1.3)
    legs = {"lb1": [(-10, -20), (-24, -30), (-30, 0)], "lb2": [(-4, -20), (-14, -32), (-16, 0)],
            "lf1": [(4, -20), (12, -32), (14, 0)], "lf2": [(10, -20), (24, -30), (30, 0)]}
    for i, (b, p) in enumerate(legs.items()):
        e.part(b, "capsule", "dark", 0.5 + i * 0.1, a=p[0], b=p[1], r=2)
        e.part(b, "capsule", "dark", 0.55 + i * 0.1, a=p[1], b=p[2], r=1.8)
    e.part("pelvis", "ellipse", "main", 2, at=(-14, -24), rx=15, ry=12)
    e.part("pelvis", "poly", "mark", 2.5, outline=0, pts=[(-16, -32), (-12, -26), (-16, -20), (-20, -26)])
    e.part("head", "circle", "main", 3, at=(10, -20), r=9)
    for x, y, r in ((13, -24, 2.2), (18, -22, 1.8), (11, -19, 1.4), (16, -18, 1.3)):
        e.part("head", "circle", "eye", 4, outline=0, at=(x, y), r=r)
    e.part("sword", "capsule", OUT, 4, a=(17, -14), b=(21, -10), r=1.2)
    e.anim("idle", "爬動", 24, 24, [e.key(0), e.key(0.25, (0, -1), lb1=210, lf2=10), e.key(0.5),
                                  e.key(0.75, (0, -1), lb2=150, lf1=-10), e.key(1)], loop=True)
    e.anim("spit", "吐絲", 30, 30, [e.key(0), e.key(0.3, (-4, 2), head=12, pelvis=186, lf1=-40, lf2=0),
                                   e.key(0.45, (6, -6), "out", head=-18, pelvis=172),
                                   e.key(0.8, (6, -6), "linear", head=-16, pelvis=174), e.key(1)])
    e.anim("bite", "毒咬", 26, 30, [e.key(0), e.key(0.3, (-6, 0), head=16, lf1=-60, lf2=-30),
                                   e.key(0.5, (50, -6), "out", head=-10, lf1=10, lf2=40),
                                   e.key(0.7, (50, 0), "linear"), e.key(1)])
    SKILLS["spider"] = [
        dict(id="web", name="蛛網束縛", anim="spit",
             fx=[fx("acid_spit", 13, at="tip", scale=0.35, look={"hue": 0, "sat": 0.0, "light": 1.3},
                    travel={"to": "target", "speed": 640}, hit=fx("web_shot", 0, scale=0.8))]),
        dict(id="bite", name="毒牙", anim="bite",
             fx=[fx("monster_bite", 12, scale=0.5), fx("poison_bubbles", 14, at="target_ground", dy=4, scale=0.55,
                                                       dur=1.6)]),
        dict(id="acid", name="噴毒液", anim="spit",
             fx=[fx("acid_spit", 13, at="tip", scale=0.45, travel={"to": "target", "speed": 560},
                    hit=fx("slime_splat", 0, scale=0.6, look={"hue": 150, "sat": 1.0, "light": 1.0}))]),
    ]
    return e


# ================================================================== drone (batch 13)
@maker
def drone():
    e = Ent("drone", "偵察無人機", "無人機", "monster", "飄在空中的小型科幻無人機，會射電漿彈、放電磁脈衝、開六角護盾和全息掃描。", 64, [12, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -52, -90, 12),
        ("head", "pelvis", 0, -64, -90, 8),
        ("arm_b", "pelvis", -12, -60, 165, 14),
        ("arm_f", "pelvis", 12, -60, 15, 14),
        ("sword", "pelvis", 6, -44, 0, 12),
    ], {"main": ("外殼", "#dfe6ef"), "dark": ("機身", "#3a4a5e"), "eye": ("鏡頭", "#3affc8"),
        "rotor": ("旋翼", "#9fb2c8")}, k=1.2)
    e.part("arm_b", "capsule", "dark", 0.5, a=(-10, -60), b=(-26, -64), r=2.2)
    e.part("arm_b", "ellipse", "rotor", 0.6, at=(-27, -67), rx=11, ry=2)
    e.part("pelvis", "ellipse", "dark", 1, at=(0, -50), rx=16, ry=11)
    e.part("pelvis", "ellipse", "main", 1.5, at=(0, -53), rx=14, ry=8)
    e.part("sword", "capsule", "dark", 2, a=(4, -42), b=(16, -42), r=2.4)
    e.part("head", "circle", "dark", 3, at=(6, -54), r=6)
    e.part("head", "circle", "eye", 4, outline=0, at=(7, -54), r=3.6)
    e.part("head", "circle", WHITE, 5, outline=0, at=(8, -55.5), r=1.2)
    e.part("arm_f", "capsule", "dark", 3.5, a=(10, -60), b=(26, -64), r=2.2)
    e.part("arm_f", "ellipse", "rotor", 3.6, at=(27, -67), rx=11, ry=2)
    e.anim("idle", "懸停", 24, 24, [e.key(0), e.key(0.25, (0, -3), arm_b=170, arm_f=10), e.key(0.5, (0, -5)),
                                  e.key(0.75, (0, -3), arm_b=160, arm_f=20), e.key(1)], loop=True)
    e.anim("fire", "開火", 24, 30, [e.key(0), e.key(0.25, (-2, 0), pelvis=-86),
                                   e.key(0.4, (-8, 0), "out", pelvis=-98), e.key(0.7, (-2, 0)), e.key(1)])
    e.anim("cast", "充能釋放", 34, 30, [e.key(0), e.key(0.4, (0, -10), arm_b=200, arm_f=-20),
                                    e.key(0.5, (0, -4), "out", arm_b=150, arm_f=30),
                                    e.key(0.85, (0, -4), "linear", arm_b=152, arm_f=28), e.key(1)])
    SKILLS["drone"] = [
        dict(id="plasma", name="電漿彈", anim="fire",
             fx=[fx("muzzle_flash", 8, at="tip", scale=0.35, look={"hue": 160}),
                 fx("plasma_bolt", 8, at="tip", scale=0.45, travel={"to": "target", "speed": 700},
                    hit=fx("glitch_burst", 0, scale=0.5))]),
        dict(id="emp", name="電磁脈衝", anim="cast", fx=[fx("emp_pulse", 16, at="self", scale=0.9)],
             screen=[{"screen": "flash", "frame": 17, "color": "#cfeaff", "alpha": 0.3, "dur": 0.15}]),
        dict(id="shield", name="六角護盾", anim="cast", fx=[fx("hex_shield", 15, at="self", scale=0.6, dur=2.0)]),
        dict(id="scan", name="全息掃描", anim="cast", fx=[fx("holo_scan", 14, at="target_ground", dy=4, scale=0.7)]),
        dict(id="warp", name="傳送降落", anim="cast", fx=[fx("warp_in", 12, at="target_ground", dy=4, scale=0.7)]),
    ]
    SKILLS["turret"] += [
        dict(id="missile", name="飛彈攻擊", anim="fire", fx=[fx("missile_strike", 2, at="tip", scale=0.8)]),
        dict(id="laser_grid", name="雷射網陣", anim="charge",
             fx=[fx("energy_charge", 3, at="tip", scale=0.4, dur=1.0),
                 fx("laser_grid", 30, at="target_ground", dy=6, scale=0.8)],
             screen=[{"screen": "shake", "frame": 58, "power": 3, "dur": 0.4}]),
    ]
    return e


# ================================================================== bunny (batch 14)
@maker
def bunny():
    e = Ent("bunny", "小兔寵物", "小兔", "pet", "圓滾滾的白色小兔寵物，會蹦跳、唱歌、撒愛心、吹泡泡，還能進化。", 34, [10, 0], [
        ("root", None, 0, 0, 0, 0),
        ("pelvis", "root", 0, -2, -90, 16),
        ("head", "pelvis", 2, -20, -90, 16),
        ("ear_b", "head", -3, -34, -100, 16),
        ("ear_f", "head", 5, -34, -76, 16),
        ("leg_b", "pelvis", -7, -4, 100, 4),
        ("leg_f", "pelvis", 7, -4, 80, 4),
        ("sword", "head", 12, -24, 0, 6),
    ], {"main": ("毛色", "#ffffff"), "pink": ("耳內", "#ffb3cc"), "eye": ("眼睛", "#2a1d3a"),
        "cheek": ("腮紅", "#ffc4dc")}, k=1.3)
    e.part("ear_b", "capsule", "main", 0.4, a=(-3, -34), b=(-6, -50), r=4)
    e.part("leg_b", "ellipse", "main", 0.5, at=(-8, -2), rx=6, ry=3.5)
    e.part("pelvis", "ellipse", "main", 1, at=(0, -12), rx=14, ry=12)
    e.part("pelvis", "circle", "main", 1.1, at=(-14, -10), r=4)
    e.part("leg_f", "ellipse", "main", 1.5, at=(8, -2), rx=6, ry=3.5)
    e.part("head", "ellipse", "main", 2, at=(3, -26), rx=12, ry=10)
    e.part("ear_f", "capsule", "main", 2.5, a=(5, -34), b=(9, -52), r=4.2)
    e.part("ear_f", "capsule", "pink", 2.6, outline=0, a=(5.6, -36), b=(8.6, -50), r=2)
    e.part("head", "circle", "eye", 3, outline=0, at=(9, -27), r=2)
    e.part("head", "circle", WHITE, 3.1, outline=0, at=(9.6, -27.8), r=0.7)
    e.part("head", "ellipse", "cheek", 3, outline=0, at=(9, -22), rx=2.6, ry=1.4)
    e.part("head", "circle", "pink", 3, outline=0, at=(14.5, -25), r=1.2)
    e.anim("idle", "呼吸", 32, 24, [e.key(0), e.key(0.5, (0, -1), ear_b=-110, ear_f=-70), e.key(1)], loop=True)
    e.anim("hop", "蹦跳", 24, 30, [e.key(0), e.key(0.2, (0, 2), ear_b=-120, ear_f=-96),
                                  e.key(0.5, (6, -22), "out", ear_b=-80, ear_f=-56, leg_b=150, leg_f=40),
                                  e.key(0.8, (12, 0), "in"), e.key(1, (12, 0))])
    e.anim("happy", "開心轉圈", 36, 30, [e.key(0), e.key(0.25, (0, -8), head=-80, ear_b=-130, ear_f=-50),
                                     e.key(0.5, (0, 0), head=-100, ear_b=-90, ear_f=-60),
                                     e.key(0.75, (0, -8), head=-80, ear_b=-130, ear_f=-50), e.key(1)])
    SKILLS["bunny"] = [
        dict(id="hatch", name="破殼而出", anim="happy", fx=[fx("egg_hatch", 0, at="self_ground", dy=4, scale=0.6)]),
        dict(id="sing", name="唱歌", anim="happy", fx=[fx("music_notes", 4, at="self", dy=-20, scale=0.55, dur=2.0)]),
        dict(id="love", name="撒嬌", anim="happy", fx=[fx("love_hearts", 4, at="self", dy=-10, scale=0.5, dur=2.0)]),
        dict(id="dash", name="星光衝刺", anim="hop", afterimages=3, fx=[fx("star_dash", 6, at="self", scale=0.6)]),
        dict(id="bubble", name="吹泡泡", anim="happy", fx=[fx("bubble_pop", 8, at="tip", dy=-10, scale=0.55)]),
        dict(id="evolve", name="進化", anim="happy", fx=[fx("evolve_glow", 0, at="self_ground", dy=4, scale=0.6)],
             screen=[{"screen": "flash", "frame": 34, "color": "#ffffff", "alpha": 0.4, "dur": 0.2}]),
    ]
    SKILLS["fairy"].append(dict(id="rainbow", name="彩虹祝福", anim="cast_up",
                                fx=[fx("rainbow_arc", 16, at="self_ground", dy=4, scale=0.75)]))
    SKILLS["fox"].append(dict(id="track", name="追蹤足跡", anim="pounce",
                              fx=[fx("paw_prints", 4, at="self_ground", dy=-4, scale=0.7)]))
    return e


# ================================================================== batch 15: rewards on chest and scene
@hook
def _rewards():
    SKILLS["chest"] += [
        dict(id="gacha", name="稀有抽卡", anim="open",
             fx=[fx("gacha_glow", 16, at="self_ground", dy=4, scale=0.6)],
             screen=[{"screen": "flash", "frame": 40, "color": "#fff2c0", "alpha": 0.35, "dur": 0.2}]),
        dict(id="gem", name="寶石出現", anim="open", fx=[fx("gem_sparkle", 21, at="tip", dy=-30, scale=0.5, dur=2.0)]),
    ]
    SKILLS["scene"] += [
        dict(id="quest", name="任務完成", anim="cast", fx=[fx("quest_check", 4, at="target", dy=-40, scale=0.8)]),
        dict(id="rating", name="三星評價", anim="cast", fx=[fx("star_rating", 4, at="target", dy=-40, scale=0.9)]),
        dict(id="unlock", name="解鎖", anim="cast", fx=[fx("unlock_burst", 4, at="target", dy=-40, scale=0.8)]),
        dict(id="medal", name="獲得獎牌", anim="cast", fx=[fx("medal_drop", 4, at="target", dy=-40, scale=0.8)]),
        dict(id="xp", name="吸收經驗值", anim="cast", fx=[fx("xp_orbs", 4, at="target", dy=-30, scale=0.9)]),
    ]


# ================================================================== batch 16: ambience on the scene entity
@hook
def _ambience():
    mid = {"at": "target", "dx": -40}
    SKILLS["scene"] += [
        dict(id="camp", name="營地夜晚", anim="cast",
             fx=[fx("campfire", 0, at="target_ground", dx=-50, scale=0.6, dur=3.0),
                 fx("fireflies", 0, dy=-90, scale=1.0, dur=3.0, **mid)]),
        dict(id="dungeon", name="地下城走廊", anim="cast",
             fx=[fx("wall_torch", 0, at="target_ground", dx=-140, dy=-30, scale=0.5, dur=3.0),
                 fx("wall_torch", 0, at="target_ground", dx=40, dy=-30, scale=0.5, dur=3.0),
                 fx("dust_motes", 0, dy=-60, scale=0.9, dur=3.0, **mid)]),
        dict(id="aurora", name="極光夜空", anim="cast", fx=[fx("aurora", 0, dy=-170, scale=1.1, dur=3.0, **mid)]),
        dict(id="autumn", name="秋天落葉", anim="cast", fx=[fx("falling_leaves", 0, dy=-90, scale=1.0, dur=3.0, **mid)]),
        dict(id="forest", name="晨光森林", anim="cast",
             fx=[fx("god_rays", 0, dy=-100, scale=1.0, dur=3.0, **mid),
                 fx("fog_drift", 0, at="target_ground", dx=-40, dy=-20, scale=1.0, dur=3.0)]),
    ]


# ================================================================== batch 17: monsters inflict status
@hook
def _status():
    SKILLS["ghost"] += [
        dict(id="curse", name="怨靈詛咒", anim="cast", fx=[fx("curse_mark", 16, at="target", dy=-50, scale=0.55, dur=2.2)]),
        dict(id="terrify", name="驚嚇", anim="wail", fx=[fx("confusion_swirl", 16, at="target", dy=-60, scale=0.55, dur=2.0)]),
    ]
    SKILLS["mushroom"] += [
        dict(id="sleep_spore", name="催眠孢子", anim="puff", fx=[fx("sleep_zzz", 18, at="target", dy=-50, scale=0.6, dur=2.4)]),
    ]
    SKILLS["fairy"] += [
        dict(id="charm", name="妖精魅惑", anim=SKILLS["fairy"][0]["anim"],
             fx=[fx("charm_hearts", 14, at="target", dy=-60, scale=0.55, dur=2.2)]),
    ]


# ================================================================== batch 19: support on the pets
@hook
def _support():
    SKILLS["bunny"] += [
        dict(id="regen", name="小兔治癒", anim="happy", fx=[fx("regen_leaves", 8, at="self_ground", scale=0.5, dur=2.0)]),
    ]
    SKILLS["fairy"] += [
        dict(id="revive", name="妖精之羽", anim=SKILLS["fairy"][0]["anim"],
             fx=[fx("revive_feathers", 10, at="target_ground", scale=0.7)]),
    ]


# ================================================================== batch 20: demon lord boss
@maker
def demon_lord():
    e = Ent("demon_lord", "深淵魔王", "魔王", "boss",
            "披著紅色披風、頭上長角、拿著紅寶珠法杖的深淵魔王，是最終首領，會開傳送門、放毀滅光束、下火雨和收割靈魂。",
            70, [0, -4], [
                ("root", None, 0, 0, 0, 0),
                ("pelvis", "root", 0, -50, -90, 20),
                ("chest", "pelvis", 0, -66, -90, 40),
                ("head", "chest", 2, -108, -90, 24),
                ("arm_b", "chest", -22, -102, 110, 26),
                ("arm_b_lo", "arm_b", -31, -78, 95, 24),
                ("arm_f", "chest", 24, -102, 70, 26),
                ("arm_f_lo", "arm_f", 33, -78, 85, 24),
                ("sword", "arm_f_lo", 35, -54, -90, 84),
                ("leg_b", "pelvis", -10, -46, 95, 44),
                ("leg_f", "pelvis", 10, -46, 85, 44),
            ], {"robe": ("長袍", "#3a1a52"), "robe_hi": ("長袍亮面", "#5a2a78"), "cape": ("披風", "#9a1a2e"),
                "cape_in": ("披風內裏", "#4a0a1a"), "skin": ("皮膚", "#9a9ab8"), "horn": ("角", "#efe6cf"),
                "eye": ("眼睛", "#ff3a3a"), "gold": ("金飾", "#e0b04a"), "orb": ("寶珠", "#ff3a6a"),
                "staff": ("法杖", "#3a2a2a")}, k=1.25)
    e.part("chest", "poly", "cape_in", 0, pts=[(-24, -108), (24, -108), (40, -2), (-44, -2)])
    e.part("chest", "poly", "cape", 0.5, pts=[(-26, -110), (-6, -108), (-30, -2), (-48, -4)])
    e.part("arm_b", "capsule", "robe", 1, a=(-22, -102), b=(-30, -80), r=7)
    e.part("arm_b_lo", "capsule", "robe", 2, a=(-31, -78), b=(-33, -58), r=6)
    e.part("arm_b_lo", "circle", "skin", 2.5, at=(-33, -53), r=5)
    e.part("leg_b", "poly", "staff", 3, pts=[(-20, -8), (-20, 0), (-2, 0), (-4, -8)])
    e.part("leg_f", "poly", "staff", 3.2, pts=[(2, -8), (2, 0), (22, 0), (20, -8)])
    e.part("pelvis", "poly", "robe", 4, pts=[(-20, -64), (20, -64), (30, -6), (-30, -6)])
    e.part("pelvis", "poly", "robe_hi", 4.2, outline=0, pts=[(-4, -62), (6, -62), (10, -8), (-6, -8)])
    e.part("chest", "poly", "robe_hi", 5, pts=[(-22, -110), (22, -110), (20, -64), (-20, -64)])
    e.part("chest", "capsule", "gold", 5.5, a=(-20, -66), b=(20, -66), r=3)
    e.part("chest", "circle", "orb", 5.6, at=(0, -88), r=4)
    e.part("chest", "poly", "gold", 6, pts=[(-30, -116), (-14, -112), (-16, -100), (-34, -102)])
    e.part("chest", "poly", "gold", 6, pts=[(30, -116), (14, -112), (16, -100), (34, -102)])
    e.part("head", "poly", "horn", 7, pts=[(-6, -124), (-24, -150), (-12, -120)])
    e.part("head", "poly", "horn", 7, pts=[(10, -124), (30, -150), (16, -120)])
    e.part("head", "circle", "skin", 8, at=(2, -120), r=12)
    e.part("head", "poly", "cape_in", 8.5, outline=0, pts=[(-10, -128), (14, -128), (12, -133), (-8, -133)])
    e.part("head", "ellipse", "eye", 9, outline=0, at=(-2, -121), rx=3, ry=2)
    e.part("head", "ellipse", "eye", 9, outline=0, at=(9, -121), rx=3, ry=2)
    e.part("head", "capsule", OUT, 9, outline=0, a=(-1, -113), b=(7, -113), r=0.9)
    e.part("sword", "capsule", "staff", 10, a=(35, -40), b=(35, -134), r=2.6)
    e.part("sword", "poly", "gold", 10.5, pts=[(27, -132), (35, -150), (43, -132), (35, -140)])
    e.part("sword", "circle", "orb", 11, at=(35, -136), r=7)
    e.part("sword", "circle", "#ffd0dc", 11.5, outline=0, at=(33, -138), r=2.4)
    e.part("arm_f", "capsule", "robe", 12, a=(24, -102), b=(32, -80), r=7)
    e.part("arm_f_lo", "capsule", "robe", 13, a=(33, -78), b=(35, -58), r=6)
    e.part("arm_f_lo", "circle", "skin", 14, at=(35, -53), r=5)
    e.anim("idle", "威壓待機", 40, 24, [e.key(0), e.key(0.5, (0, 2), chest=-92, head=-88, arm_f=74, arm_b=106, sword=-92),
                                     e.key(1)], loop=True)
    up = dict(chest=-96, head=-100, arm_f=-50, arm_f_lo=-80, sword=-90, arm_b=150, arm_b_lo=165)
    e.anim("cast", "高舉法杖", 40, 30, [e.key(0), e.key(0.35, (-4, 0), **up),
                                     e.key(0.5, (2, -2), "out", chest=-86, head=-86, arm_f=-40, arm_f_lo=-70, sword=-85,
                                           arm_b=170, arm_b_lo=190),
                                     e.key(0.85, (2, -2), "linear", chest=-86, head=-86, arm_f=-40, arm_f_lo=-70,
                                           sword=-85, arm_b=170, arm_b_lo=190), e.key(1)])
    e.anim("point", "法杖指向", 36, 30, [e.key(0), e.key(0.35, (-6, 0), chest=-98, arm_f=-30, arm_f_lo=-40, sword=-60),
                                      e.key(0.5, (6, 0), "out", chest=-84, head=-84, arm_f=10, arm_f_lo=0, sword=-10),
                                      e.key(0.85, (6, 0), "linear", chest=-84, head=-84, arm_f=10, arm_f_lo=0, sword=-10),
                                      e.key(1)])
    e.anim("roar", "怒吼", 36, 30, [e.key(0), e.key(0.3, (-4, 2), chest=-100, head=-110, arm_b=200, arm_f=-20,
                                                         arm_f_lo=-40, sword=-80),
                                   e.key(0.45, (2, -4), "out", chest=-84, head=-70, arm_b=190, arm_b_lo=200, arm_f=-10,
                                         arm_f_lo=-30, sword=-70),
                                   e.key(0.85, (2, -4), "linear", chest=-84, head=-72, arm_b=190, arm_b_lo=200,
                                         arm_f=-10, arm_f_lo=-30, sword=-70), e.key(1)])
    e.anim("fall", "倒下", 44, 30, [e.key(0), e.key(0.3, (0, 4), chest=-80, head=-70, arm_f=90, arm_b=100),
                                   e.key(0.7, (0, 14), "in", chest=-60, head=-50, arm_f=120, arm_b=80, sword=-40),
                                   e.key(1, (0, 14), "linear", chest=-60, head=-50, arm_f=120, arm_b=80, sword=-40)])
    SKILLS["demon_lord"] = [
        dict(id="portal", name="召喚魔物", anim="cast", fx=[fx("boss_portal", 14, at="target_ground", dy=4, scale=0.7)]),
        dict(id="doom", name="末日之環", anim="roar",
             fx=[fx("danger_marker", 0, at="self_ground", dy=4, scale=0.9), fx("doom_ring", 16, at="self_ground", scale=1.0)],
             screen=[{"screen": "shake", "frame": 17, "power": 6, "dur": 0.8}]),
        dict(id="laser", name="毀滅光束", anim="point", fx=[fx("laser_sweep", 14, at="tip", dy=-10, scale=1.0)],
             screen=[{"screen": "shake", "frame": 26, "power": 3, "dur": 1.0}]),
        dict(id="fire_rain", name="天火雨", anim="cast", fx=[fx("fire_rain", 14, at="target_ground", scale=0.9)]),
        dict(id="harvest", name="靈魂收割", anim="cast", fx=[fx("soul_harvest", 12, at="tip", dy=40, scale=0.8)]),
        dict(id="shield", name="魔王護盾", anim="roar", fx=[fx("dark_shield", 14, at="self", scale=0.8, dur=2.4)]),
        dict(id="death", name="魔王倒下", anim="fall", fx=[fx("final_explosion", 6, at="self", scale=1.0)],
             screen=[{"screen": "flash", "frame": 32, "color": "#fffbe8", "alpha": 0.6, "dur": 0.3},
                     {"screen": "shake", "frame": 32, "power": 8, "dur": 1.0}]),
    ]
    return e


@hook
def _boss_more():
    SKILLS["dragon"] += [dict(id="fire_rain", name="天火雨", anim=SKILLS["dragon"][0]["anim"],
                              fx=[fx("fire_rain", 14, at="target_ground", scale=0.9)])]
    SKILLS["golem"] += [dict(id="doom", name="震地警告", anim=SKILLS["golem"][0]["anim"],
                             fx=[fx("danger_marker", 0, at="target_ground", dy=4, scale=0.8),
                                 fx("doom_ring", 20, at="target_ground", scale=0.9)])]
