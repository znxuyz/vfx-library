/* 0.85 第五輪:命中收尾三段(共用底層,不是複製演出)
   首批 18 招每次命中都有「亮點 → 衝擊環+碎片 → 地面餘印+上升餘燼」三段,其餘 209 招少了後兩段。
   這裡在每招真的命中時補上後兩段,但每招的內容都不同:
   - 地面餘印用的是那張牌自己名字前面的符號(ᚠ、♄、☵、甲、VII…),
   - 顏色照牌名與美術說明裡的元素字(火、水、雷、木、金、土、月、血…)決定,
   - 碎片形狀照流派(盧恩石屑、塔羅卡片、易經爻條、占星星點、干支墨點、煉金液滴),
   - 規模照單卡/組合技/大招放大。
   典藏 18 招本身不加。每招每 0.45 秒最多一次;低畫質只留餘印和一半的碎片。 */
arcVfx2Defer(function () {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on) return;
  const D = ArcDirector, X = D.X, TAU = Math.PI * 2;
  const PAL = [
    [/火|焰|炎|烈|燃|焚|日|陽|太陽|金烏|丙|丁|午|巳|硫|紅化|赤/, 0xff7a20, 0xffe0a0],
    [/冰|霜|雪|寒|isa/i, 0x80c8ff, 0xf0fbff],
    [/水|海|雨|潮|浪|坎|子|亥|壬|癸|汞|鯉|鯨|魚|蟹|月/, 0x3aa0ff, 0xc0f0ff],
    [/雷|電|震|霹|閃/, 0x9a80ff, 0xe8e0ff],
    [/木|藤|葉|草|春|甲|乙|寅|卯|巽|風/, 0x58d060, 0xe0ffc0],
    [/鐵|鋼|錫|銀|白化|庚|辛|申|酉|劍/, 0xb8c8e8, 0xffffff],
    [/金|錠|黃金|財|收穫/, 0xf0b830, 0xfff0b0],
    [/土|山|石|岩|艮|坤|戊|己|丑|辰|未|戌|鉛|鹽/, 0xc08040, 0xffe0b0],
    [/暗|夜|影|死|黑|冥|毒|惡魔|腐|黑化|蝕/, 0x9040e0, 0xf0c0ff],
    [/血|愛|戀|心|玫瑰|紅寶/, 0xff3a60, 0xffc0d0],
    [/星|光|聖|天|乾|審判|世界/, 0xffe070, 0xffffff]
  ];
  const ELEM = { fire: [0xff7a20, 0xffe0a0], water: [0x3aa0ff, 0xc0f0ff], ice: [0x80c8ff, 0xf0fbff], thunder: [0x9a80ff, 0xe8e0ff], elec: [0x9a80ff, 0xe8e0ff], wood: [0x58d060, 0xe0ffc0], wind: [0x60e0b0, 0xe0fff0], air: [0x60e0b0, 0xe0fff0], metal: [0xb8c8e8, 0xffffff], earth: [0xc08040, 0xffe0b0], dark: [0x9040e0, 0xf0c0ff], poison: [0x80e040, 0xe8ffc0], light: [0xffe070, 0xffffff], holy: [0xffe070, 0xffffff] };
  const SCHOOL = {
    rune: { c: 0x5ab0ff, e: 0xe0f4ff, sh: 'shard', g: 0.7 },
    tarot: { c: 0xd070ff, e: 0xffe8ff, sh: 'card', g: 0.6 },
    iching: { c: 0x40d0b0, e: 0xe0fff4, sh: 'bar', g: 0.65 },
    astro: { c: 0x7a90ff, e: 0xffffff, sh: 'star', g: 0.6 },
    ganzhi: { c: 0xff5040, e: 0xffe0c0, sh: 'ink', g: 0.6 },
    alchemy: { c: 0xc060ff, e: 0xffd0ff, sh: 'drop', g: 0.6 }
  };
  const colorOf = (def, nm, txt) => {
    const EL = ELEM[def.elem || def.el];
    if (EL) return { c: EL[0], e: EL[1] };
    for (const t of [nm, txt]) for (const [re, c, e] of PAL) if (re.test(t)) return { c, e };
    return { c: null, e: null };
  };
  /* 任何一招的主色(04uE 也用) */
  X.palOf = (def) => {
    const nm = String(def.name || '') + ' ' + (def.zh || ''), r = colorOf(def, nm, nm + ' ' + (def.desc || ''));
    return r.c == null ? { c: 0xffb060, e: 0xfff0d0 } : r;
  };
  const info = {};
  const build = () => {
    if (X._finB || typeof ARC_DECKS === 'undefined') return;
    X._finB = true;
    let meta = {};
    try { if (typeof ARC_SKILL_META !== 'undefined') meta = ARC_SKILL_META; } catch (e) { }
    for (const s in ARC_DECKS) { const dk = ARC_DECKS[s]; [['card', dk.cards], ['combo', dk.combos], ['ult', dk.ults]].forEach(([kind, l]) => (l || []).forEach(def => {
      if (!def || !def.id || X.defs[def.id]) return;
      const nm = String(def.name || '') + ' ' + (def.zh || ''), txt = nm + ' ' + (def.desc || '') + ' ' + ((meta[def.id] || {}).art || '');
      const hm = /化(.)/.exec(nm), sy = String(def.glyph || (hm && hm[1]) || (def.zh || nm.trim()).charAt(0)).replace(/[\uFE0E\uFE0F]/g, '');
      const { c, e } = colorOf(def, nm, txt);
      const big = def.ult || /大招|究極|終極/.test(nm) || kind === 'ult' ? 'ult' : (kind === 'combo' || /組合|合|\+|＋/.test(nm) ? 'combo' : 'card');
      info[def.id] = { s, sy, c, e, big };
    })); }
    Object.keys(info).forEach(id => X.add2(id, { hit(en) { fin(id, en); } }));
  };
  const last = {};
  const fin = (id, en) => {
    const I = info[id]; if (!I || !en) return;
    if (last[id] != null && X.now - last[id] < 0.45) return; last[id] = X.now;
    const S = SCHOOL[I.s] || SCHOOL.rune, c = I.c == null ? S.c : I.c, e = I.e == null ? S.e : I.e;
    const sc = I.big === 'ult' ? 1.7 : I.big === 'combo' ? 1.3 : 1, x = en.x, z = en.z, y = X.eh ? X.eh(en) : 0.8, low = X.tier() === 'low' || (X.items && X.items.length > 70);   // 很多招同時在畫面上時只留餘印和一半碎片,不加負擔
    /* 第二段:衝擊環 + 照流派的碎片 */
    const ult = I.big === 'ult';   // 大招本身已經滿版,不再疊衝擊環和碎片,免得白成一片
    if (!low && !ult) X.shock(x, z, 1.5 * sc, { c, e, I: 1.6, life: 0.4 + 0.1 * sc, w: 0.09, dist: sc > 1 }); X.shock(x, z, 0.8 * sc, { c: e, e: 0xffffff, I: 1.2, life: 0.25, w: 0.12, dist: false, y: y * 0.6, tilt: -0.9 });
    const sp = { shard: 'shard', card: 'shard', bar: 'spark', star: 'star', ink: 'smoke', drop: 'bubble' }[S.sh];
    X.burst(x, y, z, { n: Math.round((low || ult ? 8 : 16) * sc), speed: 4 * sc, el: 0.5, elS: 1.1, c: e, c1: c, I: 2.2, size: (S.sh === 'ink' ? 0.16 : 0.1) * sc, shape: sp, life: 0.5, grav: S.sh === 'drop' ? -9 : -4, drag: 1.4, stretch: S.sh === 'bar' ? 2.2 : undefined });
    if (!low && !ult && (S.sh === 'card' || S.sh === 'bar')) shards(x, y, z, c, e, S.sh, sc);
    /* 第三段:那張牌自己的符號留在地上,加上升餘燼 */
    if (I.sy) X.stamp(I.sy, x, z + 0.4, (S.g + 0.35) * sc, { c, e, I: 1.8, life: 0.9 + 0.2 * sc, rot: Math.random() * 0.6 - 0.3 });
    if (!low) X.ringRise(x, z, 0.55 * sc, { n: Math.round(14 * sc), c: e, c1: c, I: 2, size: 0.07, shape: S.sh === 'star' ? 'star' : 'ember', up: 1.4, life: 0.7, spreadT: 0.15 });
  };
  /* 塔羅的卡片、易經的爻條:幾片真的小平板往外翻飛後溶掉 */
  const shards = (x, y, z, c, e, kind, sc) => {
    const n = X.n(kind === 'card' ? 5 : 6), m = X.solid({ c, e, metal: 0.3, rimK: 1.8, I: 1.2, glow: 0.35, side: THREE.DoubleSide });
    for (let i = 0; i < n; i++) {
      const geo = kind === 'card' ? new THREE.BoxGeometry(0.22, 0.34, 0.015) : new THREE.BoxGeometry(i % 2 ? 0.16 : 0.38, 0.06, 0.06);
      const g = new THREE.Mesh(geo, m), a = i / n * TAU + Math.random() * 0.5, v = (1.8 + Math.random()) * sc, vy = 2 + Math.random() * 1.5, sp = (Math.random() - 0.5) * 14;
      if (kind === 'bar' && i % 2) { const g2 = g.clone(); g2.position.x = 0.24; g.add(g2); }
      X.pop(g, 0.55, (t) => { g.position.set(x + Math.sin(a) * v * t, y + vy * t - 6 * t * t, z + Math.cos(a) * v * t); g.rotation.set(t * sp, a, t * sp * 0.6, 'YXZ'); }, { s: sc, in: 0.04, out: 0.25 });
    }
  };
  const init0 = ArcVfx.init;
  ArcVfx.init = function () { try { build(); } catch (er) { console.warn('finish', er); } return init0.apply(this, arguments); };
});
