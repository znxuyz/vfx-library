"""Class skills added from batch 10 onward, merged into classes.SKILLS.

Each batch appends to EXTRA so the six classes keep growing with the library.
"""

F_FWD, F_UP, F_GND, F_BUFF, F_SLASH, F_SHOOT = 15, 19, 16, 17, 10, 19


def fx(eid, frame, at="target", dx=0, dy=0, scale=0.8, **kw):
    d = {"fx": eid, "frame": frame, "at": at, "dx": dx, "dy": dy, "scale": scale}
    d.update(kw)
    return d


EXTRA = {k: [] for k in ("hero", "mage", "priest", "rogue", "archer", "taoist")}

# ---- batch 11: advanced elements
EXTRA["mage"] += [
    dict(id="fire_tornado", name="火焰龍捲", anim="cast_up",
         fx=[fx("fire_tornado", F_UP - 2, at="target_ground", dy=4, scale=0.85)],
         screen=[{"screen": "shake", "frame": F_UP + 4, "power": 2, "dur": 0.8}]),
    dict(id="chain", name="連鎖閃電", anim="cast_forward",
         fx=[fx("chain_lightning", F_FWD, at="tip", scale=0.85)],
         screen=[{"screen": "flash", "frame": F_FWD + 1, "color": "#cfeaff", "alpha": 0.3, "dur": 0.15}]),
    dict(id="magma", name="岩漿噴發", anim="cast_ground",
         fx=[fx("magma_eruption", F_GND, at="target_ground", dy=6, scale=0.85)],
         screen=[{"screen": "shake", "frame": F_GND + 8, "power": 5, "dur": 0.6}]),
    dict(id="ice_spikes", name="冰刺突襲", anim="cast_ground",
         fx=[fx("ice_spikes", F_GND, at="tip_ground", dx=10, dy=6, scale=0.85)]),
]
EXTRA["taoist"] += [
    dict(id="thunder_orb", name="掌心雷", anim="cast_forward",
         fx=[fx("thunder_orb", F_FWD, at="tip", scale=0.35, travel={"to": "target", "speed": 560},
                hit=fx("lightning_burst", 0, scale=0.6))]),
    dict(id="tidal", name="翻江倒海", anim="cast_forward",
         fx=[fx("tidal_wave", F_FWD, at="tip_ground", dx=10, dy=6, scale=0.85)]),
]
EXTRA["archer"] += [
    dict(id="vine", name="荊棘藤鞭", anim="slash", fx=[fx("vine_whip", F_SLASH - 4, at="self", dx=6, scale=0.75)]),
    dict(id="sandstorm", name="沙塵暴", anim="buff",
         fx=[fx("sandstorm", F_BUFF, at="target", scale=0.9, dur=2.4, alphaTo=0)]),
]

# ---- batch 12: Eastern wuxia
EXTRA["hero"] += [
    dict(id="sword_qi", name="劍氣斬", anim="slash", fx=[fx("sword_qi", F_SLASH, at="tip", dx=-10, scale=0.8)]),
    dict(id="ten_k_swords", name="萬劍歸宗", anim="cast_up",
         fx=[fx("flying_swords", F_UP - 8, at="target_ground", dy=6, scale=0.9)],
         screen=[{"screen": "shake", "frame": F_UP + 10, "power": 4, "dur": 0.7}]),
    dict(id="golden_bell", name="金鐘罩", anim="buff", fx=[fx("golden_bell", F_BUFF - 4, at="self_ground", dy=6, scale=0.8)]),
]
EXTRA["rogue"] += [
    dict(id="palm", name="降龍掌", anim="cast_forward", fx=[fx("palm_wave", F_FWD - 2, at="tip", scale=0.8)],
         screen=[{"screen": "slow", "frame": F_FWD + 10, "factor": 0.35, "dur": 0.15}]),
]
EXTRA["priest"] += [
    dict(id="lotus", name="蓮華淨化", anim="cast_ground", fx=[fx("lotus_bloom", F_GND - 2, at="self_ground", dy=4, scale=0.8)]),
]
EXTRA["taoist"] += [
    dict(id="seal", name="封印符", anim="cast_forward", fx=[fx("seal_stamp", F_FWD, at="target", scale=0.7)]),
    dict(id="qi", name="運功調息", anim="buff", fx=[fx("qi_aura", F_BUFF - 6, at="self_ground", dy=4, scale=0.8, dur=2.4)]),
    dict(id="dragon", name="神龍現身", anim="cast_up",
         fx=[fx("dragon_spirit", F_UP - 6, at="target_ground", dy=6, scale=0.9)],
         screen=[{"screen": "flash", "frame": F_UP + 20, "color": "#fff2b0", "alpha": 0.3, "dur": 0.3}]),
]
