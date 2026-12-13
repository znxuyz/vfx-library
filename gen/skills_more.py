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

# ---- batch 13: sci-fi
EXTRA["mage"] += [
    dict(id="emp", name="電磁脈衝", anim="cast_up", fx=[fx("emp_pulse", F_UP - 2, at="self", dy=-10, scale=0.9)],
         screen=[{"screen": "flash", "frame": F_UP, "color": "#cfeaff", "alpha": 0.3, "dur": 0.15}]),
    dict(id="warp", name="傳送術", anim="buff", fx=[fx("warp_in", F_BUFF - 8, at="self_ground", dy=4, scale=0.75)]),
]
EXTRA["archer"] += [
    dict(id="plasma", name="電漿箭", anim="shoot",
         fx=[fx("plasma_bolt", F_SHOOT, at="tip", scale=0.4, travel={"to": "target", "speed": 760},
                hit=fx("glitch_burst", 0, scale=0.5))]),
    dict(id="scan", name="鷹眼掃描", anim="cast_forward",
         fx=[fx("holo_scan", F_FWD - 4, at="target_ground", dy=4, scale=0.7)]),
]
EXTRA["rogue"] += [
    dict(id="laser_trap", name="雷射陷阱", anim="cast_ground",
         fx=[fx("laser_grid", F_GND - 4, at="target_ground", dy=6, scale=0.8)]),
    dict(id="hack", name="駭入干擾", anim="cast_forward", fx=[fx("glitch_burst", F_FWD + 2, at="target", scale=0.6)]),
]
EXTRA["priest"] += [
    dict(id="hex_shield", name="能量護盾", anim="buff", fx=[fx("hex_shield", F_BUFF - 4, at="self", dy=-6, scale=0.6, dur=2.0)]),
]
EXTRA["hero"] += [
    dict(id="missile", name="呼叫飛彈", anim="cast_up", fx=[fx("missile_strike", F_UP, at="self", dx=-20, scale=0.9)],
         screen=[{"screen": "shake", "frame": F_UP + 24, "power": 4, "dur": 0.5}]),
]

# ---- batch 14: pets and summons
EXTRA["priest"] += [
    dict(id="rainbow", name="彩虹祝福", anim="cast_up", fx=[fx("rainbow_arc", F_UP - 4, at="self_ground", dy=4, scale=0.8)]),
]
EXTRA["mage"] += [
    dict(id="bubble", name="泡泡術", anim="cast_forward", fx=[fx("bubble_pop", F_FWD - 4, at="target_ground", dy=4, scale=0.7)]),
]
EXTRA["hero"] += [
    dict(id="awaken", name="覺醒", anim="buff",
         fx=[fx("evolve_glow", F_BUFF - 14, at="self_ground", dy=4, scale=0.75)],
         screen=[{"screen": "flash", "frame": F_BUFF + 20, "color": "#ffffff", "alpha": 0.35, "dur": 0.2}]),
]
EXTRA["rogue"] += [
    dict(id="star_dash", name="星光疾走", anim="dash", afterimages=4, fx=[fx("star_dash", 2, at="self", scale=0.7)]),
]
EXTRA["taoist"] += [
    dict(id="charm", name="魅惑術", anim="cast_forward", fx=[fx("love_hearts", F_FWD, at="target", scale=0.55, dur=1.8)]),
]
EXTRA["archer"] += [
    dict(id="song", name="遊吟之歌", anim="buff", fx=[fx("music_notes", F_BUFF - 6, at="self", dy=-16, scale=0.6, dur=2.0)]),
]

# ---- batch 15: rewards and UI
EXTRA["hero"] += [
    dict(id="crit", name="會心一擊", anim="slash",
         fx=[fx("sword_slash_b", F_SLASH, at="tip", scale=0.6), fx("crit_flash", F_SLASH + 3, at="target", scale=0.6)],
         screen=[{"screen": "slow", "frame": F_SLASH + 3, "factor": 0.3, "dur": 0.15},
                 {"screen": "shake", "frame": F_SLASH + 3, "power": 4, "dur": 0.3}]),
]
EXTRA["rogue"] += [
    dict(id="crit", name="致命一擊", anim="slash",
         fx=[fx("hit_slash_x", F_SLASH + 2, at="target", scale=0.55), fx("crit_flash", F_SLASH + 4, at="target", scale=0.6)],
         screen=[{"screen": "shake", "frame": F_SLASH + 4, "power": 4, "dur": 0.3}]),
]
EXTRA["archer"] += [
    dict(id="headshot", name="爆頭", anim="shoot",
         fx=[fx("frost_arrow", F_SHOOT, at="tip", scale=0.4, look={"hue": 40}, travel={"to": "target", "speed": 900},
                hit=fx("crit_flash", 0, scale=0.55))]),
]

# ---- batch 16: nature and ambience
EXTRA["archer"] += [
    dict(id="gust", name="疾風", anim="cast_forward", fx=[fx("wind_gust", F_FWD - 2, at="tip", scale=0.8)]),
]
EXTRA["priest"] += [
    dict(id="sunbeam", name="林間聖光", anim="cast_up", fx=[fx("god_rays", F_UP - 6, at="self", dy=-40, scale=0.9, dur=2.2)]),
]
EXTRA["taoist"] += [
    dict(id="fog", name="迷霧陣", anim="cast_ground", fx=[fx("fog_drift", F_GND - 4, at="target_ground", dy=-10, scale=0.9, dur=2.4)]),
]

# ---- batch 17: status ailments on the target
EXTRA["mage"] += [
    dict(id="ignite", name="點燃", anim="cast_forward", fx=[fx("burn_status", F_FWD + 2, at="target_ground", scale=0.6, dur=2.0)]),
    dict(id="deep_freeze", name="冰封術", anim="cast_ground", fx=[fx("freeze_encase", F_GND, at="target_ground", scale=0.75)]),
    dict(id="slow", name="緩速術", anim="cast_forward", fx=[fx("slow_clock", F_FWD + 2, at="target", scale=0.7, dur=2.0)]),
]
EXTRA["priest"] += [
    dict(id="silence", name="沉默術", anim="cast_forward", fx=[fx("silence_seal", F_FWD + 2, at="target", dy=-20, scale=0.6, dur=2.0)]),
    dict(id="lullaby", name="安眠曲", anim="buff", fx=[fx("sleep_zzz", F_BUFF, at="target", dy=-50, scale=0.6, dur=2.4)]),
]
EXTRA["taoist"] += [
    dict(id="curse", name="詛咒符", anim="cast_forward", fx=[fx("curse_mark", F_FWD + 2, at="target", dy=-50, scale=0.55, dur=2.2)]),
    dict(id="confuse", name="迷魂術", anim="cast_forward", fx=[fx("confusion_swirl", F_FWD + 2, at="target", dy=-60, scale=0.55, dur=2.2)]),
]
EXTRA["rogue"] += [
    dict(id="charm", name="魅惑之吻", anim="cast_forward", fx=[fx("charm_hearts", F_FWD + 2, at="target", dy=-60, scale=0.55, dur=2.2)]),
]

# ---- batch 18: ultimates
EXTRA["mage"] += [
    dict(id="meteor", name="隕石天降", anim="cast_up", fx=[fx("meteor_impact", F_UP, at="target_ground", dy=10, scale=0.9)],
         screen=[{"screen": "shake", "frame": F_UP + 15, "power": 6, "dur": 0.8}]),
    dict(id="black_hole", name="黑洞", anim="cast_forward", fx=[fx("black_hole", F_FWD, at="target", scale=0.8)]),
    dict(id="blizzard", name="暴風雪", anim="cast_up", fx=[fx("blizzard_storm", F_UP, at="target_ground", scale=1.0)]),
]
EXTRA["hero"] += [
    dict(id="judgment", name="天罰聖劍", anim="cast_up", fx=[fx("judgment_sword", F_UP, at="target_ground", dy=10, scale=0.9)],
         screen=[{"screen": "flash", "frame": F_UP + 9, "color": "#fff6d0", "alpha": 0.5, "dur": 0.2}, {"screen": "shake", "frame": F_UP + 9, "power": 5, "dur": 0.5}]),
    dict(id="quake", name="天崩地裂", anim="cast_ground", fx=[fx("earthquake_rift", F_GND, at="tip_ground", dx=150, scale=0.9)],
         screen=[{"screen": "shake", "frame": F_GND + 4, "power": 7, "dur": 1.2}]),
]
EXTRA["priest"] += [
    dict(id="supernova", name="超新星", anim="cast_up", fx=[fx("supernova", F_UP, at="target", scale=0.9)],
         screen=[{"screen": "flash", "frame": F_UP + 13, "color": "#fffbe8", "alpha": 0.5, "dur": 0.25}]),
    dict(id="phoenix", name="鳳凰涅槃", anim="cast_up", fx=[fx("phoenix_rise", F_UP, at="self_ground", scale=0.9)]),
]
EXTRA["taoist"] += [
    dict(id="thunder_god", name="五雷轟頂", anim="cast_up", fx=[fx("thunder_god", F_UP, at="target_ground", dy=10, scale=0.9)],
         screen=[{"screen": "shake", "frame": F_UP + 30, "power": 6, "dur": 0.6}]),
]

# ---- batch 19: healing and support
EXTRA["priest"] += [
    dict(id="revive", name="復活術", anim="cast_up", fx=[fx("revive_feathers", F_UP - 4, at="target_ground", scale=0.75)]),
    dict(id="regen", name="再生祝福", anim="buff", fx=[fx("regen_leaves", F_BUFF, at="self_ground", scale=0.7, dur=2.4)]),
    dict(id="cleanse", name="淨化術", anim="cast_forward", fx=[fx("cleanse_wave", F_FWD, at="target_ground", scale=0.7)]),
    dict(id="sanctuary", name="守護結界", anim="cast_ground", fx=[fx("barrier_dome", F_GND - 4, at="self_ground", dx=40, scale=0.9)]),
]
EXTRA["mage"] += [
    dict(id="meditate", name="冥想回魔", anim="buff", fx=[fx("mana_restore", F_BUFF - 4, at="self_ground", scale=0.7)]),
    dict(id="weaken", name="弱化術", anim="cast_forward", fx=[fx("debuff_arrows", F_FWD, at="target_ground", scale=0.6)]),
]
EXTRA["archer"] += [
    dict(id="swift", name="疾行", anim="buff", fx=[fx("haste_wind", F_BUFF, at="self_ground", scale=0.7, dur=2.0)]),
]
EXTRA["hero"] += [
    dict(id="war_cry", name="戰吼", anim="buff", fx=[fx("buff_arrows", F_BUFF - 2, at="self_ground", scale=0.65)],
         screen=[{"screen": "shake", "frame": F_BUFF, "power": 2, "dur": 0.3}]),
]
EXTRA["taoist"] += [
    dict(id="blessing", name="神行符", anim="buff", fx=[fx("haste_wind", F_BUFF, at="self_ground", scale=0.7, dur=2.0),
                                                     fx("buff_arrows", F_BUFF, at="self_ground", scale=0.6)]),
]
