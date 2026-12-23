/* 施放方式提案:參考 MOBA 電腦遊戲和手遊常見的施放方式(只參考玩法和手感,不照抄任何遊戲的名字和長相)。
   使用者 12/23 定的規則(地下城設計文件〈0. 改之前先知道〉第 17 點):
   卡牌出一次就放完,不能壓著蓄力、不能再按一次發動或返回、沒有充能格;都自動瞄準;
   盡量讓角色邊走邊打,也可以有「跟著角色、範圍內自動攻擊」的招。
   所以這裡每一招都是按一下就放完,後面的動作(返回、連射、再衝、引爆)全部自動接上;
   需要方向的自動對準怪(最近的、最密的一群,或最遠的那隻),出手前地上閃一下這招的範圍。
   二十五招各用一種施放方式(最後三招:跟隨靈狐、連鎖閃電、邊走邊撒地雷)。這只是給人看手感的試作,數值照「改前大約打多少」去配;
   真的放進秘儀地城要照遊戲的韌性、抗性、連擊重新調。
   需要 vfx-sprite.js(window.VFX)。頁面上要有 #moba 區塊(見 index.html)。 */
(() => {
  const $q = s => document.querySelector(s);
  const box = $q("#moba");
  if (!box || !window.VFX) return;
  const cv = $q("#mobacv"), g = cv.getContext("2d");
  const W = cv.width, H = cv.height, U = 48;           // 1 格 = 48 像素(跟地上的格線一樣)
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* aim:怎麼自動對準。near 最近、dense 最密的一群、far 射程內最遠、self 自己 */
  const SK = [
    { id: "ox", mode: "charge", aim: "near", school: "干支", name: "鐵牛衝鋒 → 照距離衝鋒", col: "#ffcf7a", range: 7,
      how: "出牌就衝:自動衝到剛好穿過最近那隻怪的距離(3~7 格),不用蓄力、不會停下來。",
      now: "鐵牛往前衝 5 格,撞到的怪 24 點並撞飛。",
      next: "怪越遠衝越遠、越痛:18 點(3 格)到 30 點(7 格),撞飛照舊。",
      bal: "怪在 5 格左右時跟改前一樣 24 點;遠一點的怪打得痛一點。" },
    { id: "kun", mode: "vector", aim: "near", school: "易經", name: "黃土牆 → 自動擋線立牆", col: "#e0c070", range: 6,
      how: "按一下:在你和最近的怪中間、橫著立起一道牆,把牠和牠的子彈擋在外面。",
      now: "前方隆起一道 3.6 格長的黃土牆 4 秒,擋子彈,碰到牆的怪記一陰。",
      next: "牆自動立在你和最近那隻怪的中間、正對著牠,剛好擋住牠衝過來和射過來的方向。",
      bal: "長度、時間、記陰都不變,只是位置自動對準。" },
    { id: "star", mode: "loc", aim: "dense", school: "塔羅", name: "星星 → 自動找怪群落下", col: "#ffe89a", range: 8,
      how: "按一下:流星自動砸向 8 格內怪最密的那一群,先出現 0.6 秒的影子再砸下。",
      now: "流星砸向目標區域 28 點(2~5 段)。",
      next: "自動挑一次能砸到最多隻的地方;砸下前有影子,看得出會打到誰。",
      bal: "傷害不變;多了 0.6 秒延遲,換來每次都砸在怪最多的地方。" },
    { id: "ehwaz", mode: "recast", aim: "near", school: "盧恩", name: "馬 Ehwaz → 瞬移後自動返回", col: "#9fe0ff", range: 4,
      how: "出牌:朝最近的怪瞬移最多 4 格,原地留一枚符文;2.5 秒後自動飛回符文,路上的怪各 10 點。",
      now: "向前瞬移 4 格。",
      next: "衝進怪群打一下,不用再按就會自己退回原本安全的地方;回程會打穿路上的怪。",
      bal: "改前沒有傷害;回程 10 點是「進去又出來」的獎勵,但 2.5 秒後一定會被拉回去。" },
    { id: "azoth", mode: "ammo", aim: "near", school: "煉金", name: "靈汞 → 三發自動分射", col: "#d8e8ff", range: 8,
      how: "出牌後 0.6 秒內自動連射三顆汞珠,每顆挑不同的怪打(最近的三隻),邊走邊射。",
      now: "一次射出三發高速汞珠,各 10 點,每發可再穿 1 隻。",
      next: "三發分開對準不同的怪,不會三發都打在同一隻身上;射的時候可以繼續走。",
      bal: "總量一樣 30 點,只是分給三隻。" },
    { id: "gebo", mode: "hook", aim: "near", school: "盧恩", name: "禮物 Gebo → 鉤爪", col: "#7ad0ff", range: 7,
      how: "按一下:鉤爪丟向 7 格內最近的怪;小怪拉到身邊,精英或 Boss 改成把你拉過去。",
      now: "勾索 5 點,把最近的怪拉近 3 格。",
      next: "鉤中小怪拉到身邊並 8 點;鉤中大怪就把你拉過去,變成突進招。",
      bal: "多了「拉自己過去」的用法;傷害從 5 提到 8。" },
    { id: "ding", mode: "channel", aim: "near", school: "干支", name: "燭龍 → 邊走邊噴的追蹤火光", col: "#ff9a4a", range: 6,
      how: "出牌:燭龍跟著你噴火 1.5 秒,火光自動慢慢轉向最近的怪;噴火時照常走路。",
      now: "燭龍吐出 1.5 秒火光束,自動左右掃過前方 6 格,同一隻怪每 0.25 秒 5 點。",
      next: "火光會追著怪轉,不會掃空;你可以邊走邊噴。",
      bal: "時間和每 0.25 秒 5 點都不變,只是不會掃空。" },
    { id: "sag", mode: "snipe", aim: "far", school: "占星", name: "射手 → 遠距神箭", col: "#ffb070", range: 14,
      how: "按一下:神箭自動對準 14 格內最遠的那隻怪,穿透路上的每一隻,飛越遠越痛。",
      now: "射出 10 點追蹤火箭,遠處落下火雨,火海每秒 8 點 3 秒。",
      next: "神箭穿透一排:近處 10 點,每飛 1 格 +1 點(最多 22 點);落地的地方照舊下火雨。",
      bal: "近身打跟改前一樣 10 點;站遠一點打才拿得到多的。" },
    { id: "emperor", mode: "leap", aim: "dense", school: "塔羅", name: "皇帝 → 跳進怪群", col: "#ffd060", range: 5,
      how: "按一下:自動跳到 5 格內怪最密的地方,飛在空中 0.4 秒不會被打,落地前地上先畫出落地圈。",
      now: "皇帝躍向前方 2.4 格砸下,22 點並把周圍的怪震開。",
      next: "自動跳到最划算的地方,最遠 5 格;落地圈先畫出來。",
      bal: "傷害和震開不變;多了選位置和空中 0.4 秒無敵。" },
    { id: "xun", mode: "toggle", aim: "self", school: "易經", name: "巽 → 跟著走的旋風圈", col: "#b8ffd0", range: 2,
      how: "出牌:身邊 2 格圍起一圈旋風,跟著你走 4 秒,圈裡的怪每 0.5 秒自動挨 3 點、記一陰並被推開。",
      now: "小旋風在身邊 1.8 格外繞轉 3 秒,彈開子彈,掃到的怪記一陰並推開。",
      next: "從 3 秒變 4 秒,範圍變成整圈都算;你走到哪、圈就跟到哪,走進怪群就會自己打。",
      bal: "每秒 6 點,4 秒共 24 點;多出來的 1 秒換掉「只掃到外圈」。" },
    /* ── 第二批:再多八種 ── */
    { id: "jera", mode: "trap", aim: "near", school: "盧恩", name: "收穫 Jera → 預判陷阱", col: "#a8e070", range: 6,
      how: "按一下:陷阱自動丟到最近那隻怪「1 秒後會走到的地方」,落地 0.3 秒後生效。",
      now: "前方埋下荊棘陷阱(6 秒),怪踩到就長出荊棘:8 點並纏住,之後每秒 5 點 3 秒。",
      next: "陷阱丟在怪的前進路線上,幾乎一定會被踩到;傷害照舊。",
      bal: "傷害不變,命中率變高;只能埋一個,舊的會消失。" },
    { id: "mars", mode: "summon", aim: "near", school: "占星", name: "火星 → 跟著飛的火箭砲台", col: "#ff7a5a", range: 7,
      how: "出牌:一座火星小砲台飛在你肩膀旁邊 5 秒,跟著你走,每 1 秒自動對最近的怪射一枚火箭(6 點)。",
      now: "連發 5 枚微型火箭,每枚 6 點;熱度每 20 點多 1 枚。",
      next: "5 枚火箭變成跟著你的砲台,你走到哪就打到哪;熱度多 1 枚的規則照舊(砲台多射 1 秒)。",
      bal: "總量一樣 30 點,只是分 5 秒打完。" },
    { id: "nauthiz", mode: "detonate", aim: "near", school: "盧恩", name: "匱乏 Nauthiz → 標記後自動連爆", col: "#c890ff", range: 6,
      how: "出牌:詛咒最近的 3 隻怪,1.5 秒後印記一起自動炸開,每多一個印記每個多炸 4 點。",
      now: "詛咒前方目標:攻擊力減半、抗性 -25% 5 秒,印記結束時炸開 14 點。",
      next: "一次詛咒 3 隻,1.5 秒後一起炸;攻擊力減半照舊(只到爆炸為止)。",
      bal: "3 隻一起炸每隻 22 點;只有 1 隻時跟改前一樣 14 點;減攻擊從 5 秒縮成 1.5 秒來平衡。" },
    { id: "horse", mode: "reset", aim: "near", school: "干支", name: "天馬 → 打倒就自動再衝", col: "#ff9a3a", range: 5,
      how: "出牌:穿過最近的怪衝 4.5 格,沿路 16 點;這一衝打倒了怪,就自動轉向 5 格內最近的下一隻再衝(最多連 3 衝)。",
      now: "天馬穿過一排怪衝 4.5 格,沿路 16 點,身後火路燒 2 秒。",
      next: "收掉殘血的怪會自己接著衝下一隻,不用再出牌。",
      bal: "每衝一次傷害不變;只有打倒怪才會再衝,打不倒就跟改前一樣。" },
    { id: "tower", mode: "global", aim: "self", school: "塔羅", name: "塔 → 全場依序落雷", col: "#c0d8ff", range: 99,
      how: "按一下:全場每隻怪腳下先出現雷圈,從最近到最遠一隻一隻劈下來(每隻隔 0.08 秒)。",
      now: "自己受 5 點傷,全場怪物受 30 點雷擊(同時)。",
      next: "全場一樣 30 點,但改成由近到遠一道一道劈,看得到是一個一個打到的。",
      bal: "傷害不變,只是分開劈,最遠那隻晚不到 1 秒。" },
    { id: "thurisaz", mode: "knockup", aim: "near", school: "盧恩", name: "巨人 Thurisaz → 地刺擊飛", col: "#d8b080", range: 6,
      how: "按一下:地刺朝最近的怪一路往前竄出 6 格,被刺到的怪 15 點並擊飛 0.6 秒(浮在空中不能動、不能打)。",
      now: "前方地面一排地刺,15 點,削韌 ×2。",
      next: "地刺一節一節往前竄,打到的怪被擊飛 0.6 秒;削韌照舊。",
      bal: "傷害不變;多了 0.6 秒擊飛,讓你接下一招。" },
    { id: "rabbit", mode: "escape", aim: "self", school: "干支", name: "月兔 → 自動跳離怪群", col: "#f0e8ff", range: 6,
      how: "出牌:自動往「遠離 6 格內怪群中心」的方向跳開 3.5 格(會避開場地邊緣),原地留下月兔替身 2.5 秒把怪吸過去。",
      now: "往後跳 3.5 格,原地留下月兔替身吸引怪物 2.5 秒。",
      next: "方向改成看整群怪,不是只看最近的一隻;後期怪聚成一團跟著你跑時,一定是往沒有怪的那邊逃。(使用者 12/23:跟怪換位置不適合,怪聚在一起時換過去會直接吃大量傷害,已拿掉)",
      bal: "沒有傷害,跟改前一樣是逃跑招。" },
    { id: "devil", mode: "tether", aim: "near", school: "塔羅", name: "惡魔 → 拉不斷的鎖鏈", col: "#ff6a8a", range: 5,
      how: "按一下:鎖鏈連住最近的怪,每 0.25 秒吸 4 點血;牠撐 1.5 秒都沒跑出 5 格,鎖鏈收緊暈 1 秒並再 12 點;跑出去鎖鏈就斷。",
      now: "惡魔鎖鏈連住前方 1 秒,每 0.25 秒吸 4 點血;之後 3 秒受到的傷害 +30%。",
      next: "連住的時間拉長到 1.5 秒,撐滿多一下暈和 12 點;受傷 +30% 照舊。",
      bal: "撐滿比改前多 12 點和 1 秒暈;怪跑掉就少拿。" },
    /* ── 第三批:邊走邊打(跟著角色、範圍內自動攻擊) ── */
    { id: "pisces", mode: "barrage", aim: "self", school: "占星", name: "雙魚 → 邊走邊自動連射", col: "#8ad8ff", range: 5,
      how: "出牌:3 秒內每 0.3 秒自動朝 5 格內隨機一隻怪射一條追蹤水魚(4 點),你照常走路;怪越多分得越散。",
      now: "(新招提案,參考 MOBA 裡「放了之後角色範圍內自動攻擊」的大招)",
      next: "走進怪群就會一直打,不用對準;適合拿來當占星的熱度來源(每條 +1 熱度)。",
      bal: "3 秒共 10 條、40 點,跟一般大招同級;分散打很多隻時每隻比較少。" },
    { id: "sowilo", mode: "orbit", aim: "self", school: "盧恩", name: "太陽 Sowilo → 環繞符石", col: "#ffe070", range: 1.6,
      how: "出牌:三顆太陽符石繞著你轉 4 秒(半徑 1.6 格),碰到的怪每 0.5 秒 6 點並削韌。",
      now: "(新招提案)",
      next: "繞著走進怪群就會一直磨,適合盧恩的擊破:削韌多、單次傷害低。",
      bal: "貼著一隻怪 4 秒最多 48 點,但要自己走過去貼。" },
    { id: "sulfur", mode: "trail", aim: "self", school: "煉金", name: "硫磺 → 走過的路燒起來", col: "#ffb040", range: 0.8,
      how: "出牌:4 秒內你走過的地方留下一條硫磺火路(每段燒 2.5 秒),踩到的怪每 0.5 秒 4 點並疊一層燃燒。",
      now: "(新招提案)",
      next: "繞著怪跑一圈就把牠們圍在火裡;煉金的疊層引爆可以拿來配。",
      bal: "站著不動火路很短;要一直走才划算。" },
    { id: "zhen", mode: "pulse", aim: "self", school: "易經", name: "震 → 跟著走的雷圈", col: "#c0b0ff", range: 2.2,
      how: "出牌:3 秒內每 0.75 秒以你為中心炸一圈雷(2.2 格),圈裡的怪各 10 點並記一陽。",
      now: "(新招提案)",
      next: "4 次雷圈都跟著你的位置炸,走到怪多的地方再炸;一隻怪最多記 4 陽,剛好湊成卦象。",
      bal: "4 次共 40 點,跟其他大招同級;只打得到身邊 2.2 格。" },
    { id: "moon", mode: "pet", aim: "self", school: "塔羅", name: "月亮 → 跟著走的靈狐", col: "#d0c8ff", range: 2.5,
      how: "出牌:召喚一隻月光靈狐跟在你身邊 5 秒,每 0.6 秒自動撲咬 2.5 格內最近的怪(8 點),你走到哪牠跟到哪。",
      now: "(新招提案)",
      next: "像寵物一樣幫你打,你可以專心走位閃子彈。",
      bal: "5 秒最多 8 口、64 點;怪不在身邊就咬不到,要帶牠走進去。" },
    { id: "uranus", mode: "chain", aim: "near", school: "占星", name: "天王星 → 連鎖閃電", col: "#9ae0ff", range: 6,
      how: "出牌:閃電自動打最近的怪,再跳到 3 格內下一隻沒被打過的怪,最多跳 5 隻,一隻比一隻少 2 點(12、10、8、6、4)。",
      now: "(新招提案,使用者 12/22 提過「在數個敵人身上彈射 X 次」)",
      next: "怪擠在一起時一張牌打一整串;不用瞄準。",
      bal: "全中共 40 點;怪散開就跳不過去。" },
    { id: "powder", mode: "mines", aim: "self", school: "煉金", name: "爆裂粉 → 邊走邊撒地雷", col: "#ffcf5a", range: 1,
      how: "出牌:3 秒內每 0.5 秒在你腳下留一顆地雷(最多 6 顆,放 6 秒),怪碰到就炸,1 格內 12 點。",
      now: "(新招提案)",
      next: "被怪追的時候一邊跑一邊撒,追在後面的怪會一路踩雷。",
      bal: "6 顆全踩到 72 點,但要怪跟在你後面才踩得到。" },
  ];

  let lib = null;
  VFX.load("library/manifest.json", { quality: "half" }).then(l => {
    lib = l;
    lib.preload(["hit_spark", "rock_burst", "meteor_shower", "summon_flash", "dust_ring", "wind_slash", "fire_burst",
      "ground_crack", "defeat_poof", "crit_flash", "quake_stomp", "lightning_strike", "spike_trap", "dark_burst",
      "global_lightning_strike", "mark_rune_detonate", "trap_snap", "dash_afterimage_trail",
      "whirl_aura", "sulfur_flames", "thunder_pulse", "spirit_fox_bite", "chain_lightning_hop", "powder_mine"]).catch(() => {});
  }).catch(() => {});
  /* 低畫質不畫地上一格一格的循環裝飾(火路、地雷),只留程式畫的小光點,省掉一堆同時在播的圖 */
  const rich = () => lib && lib.tier && lib.tier.trail > 0;
  /* 跟著角色走的循環特效(光環):每一格把位置設成角色腳下,時間到就停 */
  let follows = [];
  const follow = (id, s, dur) => { if (lib && lib.byId[id]) lib.spawn(id, { x: P.x, y: P.y, scale: s, loop: true }).then(e => follows.push({ e, end: t + dur })).catch(() => {}); };
  const fx = (id, x, y, s, o) => { if (lib && lib.byId[id]) lib.spawn(id, Object.assign({ x, y, scale: s || 0.5 }, o || {})).catch(() => {}); };

  /* ---- 場上 ---- */
  const P = { x: 200, y: H / 2, tx: 200, ty: H / 2, r: 16, dash: null, trail: [], lift: 0 };
  let decoy = null, beamsLater = [], foes = [], pops = [], bolts = [], later = [], walls = [], marks = [], beams = [], flashes = [], turrets = [], tethers = [], t = 0;
  const spawnFoe = (elite) => ({ hx: rand(460, W - 80), hy: rand(80, H - 80), x: 0, y: 0, vx: rand(-20, 20), vy: rand(-20, 20),
    r: elite ? 30 : 20, hp: elite ? 400 : 120, max: elite ? 400 : 120, elite: !!elite, hit: 0, yin: 0, kb: null, dead: 0, burn: 0, air: 0, curse: 0, stun: 0 });
  const place = e => { e.x = e.hx; e.y = e.hy; return e; };
  const reset = () => { foes = []; for (let i = 0; i < 6; i++) foes.push(place(spawnFoe(i === 0))); bolts = []; later = []; walls = []; marks = []; beams = []; turrets = []; tethers = []; };
  reset();
  const alive = () => foes.filter(e => !e.dead);
  const nearest = (from, range, skip) => alive().filter(e => (!range || dist(from, e) < range) && !(skip && skip.includes(e))).sort((a, b) => dist(from, a) - dist(from, b))[0];
  const after = (s, fn) => later.push({ at: t + s, fn });
  const pop = (x, y, txt, col, big) => pops.push({ x, y, txt, col, big, t: 0 });
  let killed = 0;
  function damage(e, n, col, big) {
    if (!e || e.dead) return;
    n = Math.max(1, Math.round(n)); e.hp -= n; e.hit = 0.15;
    pop(e.x + rand(-8, 8), e.y - e.r - 6, String(n), col || "#fff", big);
    if (e.hp <= 0) { e.dead = 1; killed++; fx("defeat_poof", e.x, e.y, 0.45); after(1.3, () => Object.assign(e, place(spawnFoe(e.elite)))); }
  }
  const knock = (e, from, d) => { const a = Math.atan2(e.y - from.y, e.x - from.x); e.kb = { vx: Math.cos(a) * d * 6, vy: Math.sin(a) * d * 6, t: 0.16 }; };
  const segD = (p, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, l2 = vx * vx + vy * vy || 1, k = clamp(((p.x - a.x) * vx + (p.y - a.y) * vy) / l2, 0, 1);
    return Math.hypot(p.x - a.x - vx * k, p.y - a.y - vy * k); };
  const inArena = p => ({ x: clamp(p.x, 30, W - 30), y: clamp(p.y, 30, H - 30) });

  /* ---- 自動對準 ---- */
  function target(s) {
    const R = s.range * U;
    if (s.aim === "self") return { pt: { x: P.x, y: P.y }, ang: 0, d: 0 };
    let e = null;
    if (s.aim === "far") e = alive().filter(f => dist(P, f) < R).sort((a, b) => dist(P, b) - dist(P, a))[0];
    else if (s.aim === "dense") {
      let best = -1;
      alive().filter(f => dist(P, f) < R + 1.5 * U).forEach(f => { const n = alive().filter(o => dist(o, f) < 1.7 * U).length; if (n > best) { best = n; e = f; } });
      if (e) { const grp = alive().filter(o => dist(o, e) < 1.7 * U); e = { x: grp.reduce((a, o) => a + o.x, 0) / grp.length, y: grp.reduce((a, o) => a + o.y, 0) / grp.length, group: grp }; }
    } else e = nearest(P, R) || nearest(P);
    if (!e) return { pt: { x: P.x + R * 0.6, y: P.y }, ang: 0, d: R * 0.6, e: null };
    const ang = Math.atan2(e.y - P.y, e.x - P.x), d = Math.min(R, dist(P, e));
    return { pt: { x: P.x + Math.cos(ang) * d, y: P.y + Math.sin(ang) * d }, ang, d, e };
  }
  /* 出手前地上閃一下這招的範圍(遊戲裡也是這樣讓人看懂打哪裡) */
  const flashShape = (o) => flashes.push(Object.assign({ t0: t, life: 0.3 }, o));

  /* ---- 每一招 ---- */
  const ST = {};
  const st = id => ST[id] || (ST[id] = { until: 0, acc: 0 });
  function cast(s, o) {
    const S = st(s.id), ai = target(s);
    switch (s.mode) {
      case "charge": {
        const len = clamp(ai.d + 0.6 * U, 3 * U, 7 * U), k = (len - 3 * U) / (4 * U), dmg = Math.round(18 + 12 * k);
        flashShape({ kind: "line", x: P.x, y: P.y, ang: ai.ang, len, w: 44, col: s.col, life: 0.2 });
        after(0.05, () => {
          const to = inArena({ x: P.x + Math.cos(ai.ang) * len, y: P.y + Math.sin(ai.ang) * len }), from = { x: P.x, y: P.y }, hit = new Set();
          P.dash = { fx: P.x, fy: P.y, tx: to.x, ty: to.y, t: 0, d: 0.22, on: () => alive().forEach(e => {
            if (!hit.has(e) && segD(e, from, P) < e.r + 22) { hit.add(e); damage(e, dmg, s.col, true); knock(e, P, 90); fx("rock_burst", e.x, e.y, 0.32); } }) };
          fx("dust_ring", from.x, from.y, 0.35);
        });
        break;
      }
      case "vector": {
        const c = ai.e ? { x: P.x + Math.cos(ai.ang) * ai.d * 0.55, y: P.y + Math.sin(ai.ang) * ai.d * 0.55 } : ai.pt, a = ai.ang + Math.PI / 2, L = 3.6 * U;
        walls.push({ a: { x: c.x - Math.cos(a) * L / 2, y: c.y - Math.sin(a) * L / 2 }, b: { x: c.x + Math.cos(a) * L / 2, y: c.y + Math.sin(a) * L / 2 }, end: t + 4, col: s.col, touched: new Set() });
        fx("ground_crack", c.x, c.y, 0.45, { rotation: a });
        break;
      }
      case "loc": {
        const c = ai.e ? { x: ai.e.x, y: ai.e.y } : ai.pt;
        marks.push({ x: c.x, y: c.y, r: 1.6 * U, end: t + 0.6, dur: 0.6, col: s.col, kind: "shadow" });
        after(0.6, () => {
          fx("meteor_shower", c.x, c.y - 30, 0.5); fx("crit_flash", c.x, c.y, 0.45);
          const seg = 2 + Math.floor(Math.random() * 4);
          alive().filter(e => dist(e, c) < 1.6 * U + e.r).forEach(e => damage(e, 28 * seg / 3.5, s.col, true));
          pop(c.x, c.y - 60, seg + " 段", s.col, true);
        });
        break;
      }
      case "recast": {
        const rune = { x: P.x, y: P.y }; fx("summon_flash", P.x, P.y, 0.35);
        const go = Math.min(4 * U, Math.max(0, ai.d - 40));
        const to = inArena({ x: P.x + Math.cos(ai.ang) * go, y: P.y + Math.sin(ai.ang) * go });
        P.trail.push({ x: P.x, y: P.y, a: 1 }); P.x = P.tx = to.x; P.y = P.ty = to.y; fx("summon_flash", P.x, P.y, 0.3);
        S.rune = rune; S.back = t + 2.5;
        marks.push({ x: rune.x, y: rune.y, r: 22, end: t + 2.5, dur: 2.5, col: s.col, kind: "rune" });
        after(2.5, () => {
          const from = { x: P.x, y: P.y }, hit = new Set();
          P.dash = { fx: P.x, fy: P.y, tx: rune.x, ty: rune.y, t: 0, d: 0.18, on: () => alive().forEach(e => {
            if (!hit.has(e) && segD(e, from, P) < e.r + 20) { hit.add(e); damage(e, 10, s.col); fx("wind_slash", e.x, e.y, 0.3); } }) };
          S.rune = null; S.back = 0;
        });
        break;
      }
      case "ammo": {
        const L = alive().filter(f => dist(P, f) < s.range * U).sort((a, b) => dist(P, a) - dist(P, b)).slice(0, 3);
        for (let i = 0; i < 3; i++) after(i * 0.2, () => {
          const e = L.length ? (L[i % L.length].dead ? nearest(P, s.range * U) : L[i % L.length]) : nearest(P);
          const a = e ? Math.atan2(e.y - P.y, e.x - P.x) : ai.ang;
          flashShape({ kind: "line", x: P.x, y: P.y, ang: a, len: s.range * U, w: 18, col: s.col, life: 0.2 });
          bolts.push({ x: P.x, y: P.y, vx: Math.cos(a) * 900, vy: Math.sin(a) * 900, life: s.range * U / 900, col: s.col, pierce: 1, dmg: 10, hit: new Set(), r: 8 });
        });
        break;
      }
      case "hook":
        flashShape({ kind: "line", x: P.x, y: P.y, ang: ai.ang, len: s.range * U, w: 26, col: s.col });
        bolts.push({ x: P.x, y: P.y, vx: Math.cos(ai.ang) * 1000, vy: Math.sin(ai.ang) * 1000, life: s.range * U / 1000, col: s.col, hook: true, hit: new Set(), r: 12 });
        break;
      case "channel":
        S.chan = { t0: t, ang: ai.ang, acc: 0.25 };
        break;
      case "snipe":
        flashShape({ kind: "line", x: P.x, y: P.y, ang: ai.ang, len: s.range * U, w: 10, col: s.col });
        bolts.push({ x: P.x, y: P.y, ox: P.x, oy: P.y, vx: Math.cos(ai.ang) * 1300, vy: Math.sin(ai.ang) * 1300, life: s.range * U / 1300, col: s.col,
          pierce: 99, snipe: true, hit: new Set(), r: 10, onEnd: b => { marks.push({ x: b.x, y: b.y, r: 1.2 * U, end: t + 3, col: "#ff7a3a", kind: "burn" }); fx("fire_burst", b.x, b.y, 0.4); } });
        break;
      case "leap": {
        const c = inArena(ai.e ? { x: ai.e.x, y: ai.e.y } : ai.pt);
        marks.push({ x: c.x, y: c.y, r: 1.8 * U, end: t + 0.4, dur: 0.4, col: s.col, kind: "land" });
        P.dash = { fx: P.x, fy: P.y, tx: c.x, ty: c.y, t: 0, d: 0.4, arc: true };
        after(0.4, () => { fx("quake_stomp", c.x, c.y, 0.5); alive().filter(e => dist(e, c) < 1.8 * U + e.r).forEach(e => { damage(e, 22, s.col, true); knock(e, c, 80); }); });
        break;
      }
      case "toggle":
        S.until = t + 4; S.acc = 0.5; follow("whirl_aura", 0.62, 4);
        break;
      case "trap": {
        const e = ai.e, c = inArena(e ? { x: e.x + e.vx * 1 + (e.hx - e.x) * 0.4, y: e.y + e.vy * 1 + (e.hy - e.y) * 0.4 } : ai.pt);
        marks = marks.filter(m => m.kind !== "trap");
        marks.push({ x: c.x, y: c.y, r: 0.9 * U, end: t + 6, armed: t + 0.3, col: s.col, kind: "trap" });
        flashShape({ kind: "circle", x: c.x, y: c.y, r: 0.9 * U, col: s.col });
        break;
      }
      case "summon":
        turrets.push({ x: P.x + 30, y: P.y - 30, end: t + 5, next: t + 0.3, col: s.col, follow: true });
        fx("summon_flash", P.x + 30, P.y - 30, 0.35);
        break;
      case "detonate": {
        const L = alive().filter(e => dist(P, e) < s.range * U).sort((a, b) => dist(P, a) - dist(P, b)).slice(0, 3);
        L.forEach(e => { e.curse = t + 1.5; flashShape({ kind: "circle", x: e.x, y: e.y, r: e.r + 10, col: s.col }); });
        after(1.5, () => {
          const live = L.filter(e => !e.dead), n = live.length;
          live.forEach(e => { damage(e, 14 + 4 * (n - 1), s.col, true); e.curse = 0; fx("mark_rune_detonate", e.x, e.y, 0.35); });
          if (n) pop(P.x, P.y - 40, n + " 個印記一起炸", s.col, true);
        });
        break;
      }
      case "reset": {
        const n = (o && o.n) || 1;
        const from = { x: P.x, y: P.y }, len = 4.5 * U, to = inArena({ x: P.x + Math.cos(ai.ang) * len, y: P.y + Math.sin(ai.ang) * len }), hit = new Set(), k0 = killed;
        P.dash = { fx: P.x, fy: P.y, tx: to.x, ty: to.y, t: 0, d: 0.2, on: () => alive().forEach(e => {
          if (!hit.has(e) && segD(e, from, P) < e.r + 22) { hit.add(e); damage(e, 16, s.col, true); fx("fire_burst", e.x, e.y, 0.3); } }) };
        marks.push({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, r: 0, end: t + 2, col: "#ff7a3a", kind: "fireroad", a: from, b: to });
        fx("dash_afterimage_trail", from.x, from.y, 0.4, { rotation: ai.ang });
        after(0.25, () => {
          if (killed > k0 && n < 3 && nearest(P, 5 * U)) { pop(P.x, P.y - 46, "打倒了!自動再衝", s.col, true); after(0.1, () => cast(s, { n: n + 1 })); }
        });
        break;
      }
      case "global": {
        const L = alive().sort((a, b) => dist(P, a) - dist(P, b));
        L.forEach((e, i) => { marks.push({ x: e.x, y: e.y, r: e.r + 14, end: t + 0.3 + i * 0.08, dur: 0.3 + i * 0.08, col: s.col, kind: "land", follow: e });
          after(0.3 + i * 0.08, () => { if (!e.dead) { damage(e, 30, s.col, true); fx("global_lightning_strike", e.x, e.y, 0.4); } }); });
        pop(P.x, P.y - 40, "-5", "#ff6a6a");
        break;
      }
      case "knockup": {
        const n = 8;
        for (let i = 1; i <= n; i++) after(i * 0.05, () => {
          const x = P.x + Math.cos(ai.ang) * i * 0.75 * U, y = P.y + Math.sin(ai.ang) * i * 0.75 * U;
          flashShape({ kind: "spike", x, y, r: 0.6 * U, col: s.col, life: 0.4 });
          alive().filter(e => dist(e, { x, y }) < e.r + 0.6 * U && !(e.upT > t - 0.4)).forEach(e => { e.upT = t; e.air = t + 0.6; damage(e, 15, s.col, true); fx("rock_burst", e.x, e.y, 0.3); });
        });
        break;
      }
      case "escape": {
        const L = alive().filter(e => dist(P, e) < s.range * U);
        let ang;
        if (L.length) { const cx = L.reduce((a, e) => a + e.x, 0) / L.length, cy = L.reduce((a, e) => a + e.y, 0) / L.length; ang = Math.atan2(P.y - cy, P.x - cx); }
        else ang = Math.PI;
        /* 撞牆就轉一點,找一個跳得滿的方向 */
        let to = null;
        for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) { const q = { x: P.x + Math.cos(ang + da) * 3.5 * U, y: P.y + Math.sin(ang + da) * 3.5 * U };
          if (q.x > 30 && q.x < W - 30 && q.y > 30 && q.y < H - 30) { to = q; break; } }
        to = to || inArena({ x: P.x + Math.cos(ang) * 3.5 * U, y: P.y + Math.sin(ang) * 3.5 * U });
        marks.push({ x: P.x, y: P.y, r: 18, end: t + 2.5, col: s.col, kind: "decoy" });
        decoy = { x: P.x, y: P.y, end: t + 2.5 };
        fx("summon_flash", P.x, P.y, 0.35);
        P.dash = { fx: P.x, fy: P.y, tx: to.x, ty: to.y, t: 0, d: 0.22 };
        break;
      }
      case "tether": {
        const e = ai.e; if (!e || dist(P, e) > s.range * U) { pop(P.x, P.y - 40, "5 格內沒有怪", "#ffb0b0"); break; }
        tethers.push({ e, t0: t, acc: 0, col: s.col });
        break;
      }
      case "barrage": {
        for (let i = 0; i < 10; i++) after(i * 0.3, () => {
          const L = alive().filter(f => dist(P, f) < s.range * U); if (!L.length) return;
          const e = L[Math.floor(Math.random() * L.length)], a = Math.atan2(e.y - P.y, e.x - P.x) + rand(-0.8, 0.8);
          bolts.push({ x: P.x, y: P.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, life: 1.4, col: s.col, pierce: 0, dmg: 4, hit: new Set(), r: 7, home: e });
        });
        S.until = t + 3;
        if (!nearest(P, s.range * U)) pop(P.x, P.y - 44, "走近怪群就會自己打", s.col, true);
        break;
      }
      case "orbit": S.until = t + 4; S.hitT = new Map(); break;
      case "pet": S.until = t + 5; S.pet = { x: P.x - 30, y: P.y + 20, next: t + 0.3, bite: 0 }; fx("summon_flash", P.x - 30, P.y + 20, 0.3); break;
      case "chain": {
        let from = { x: P.x, y: P.y }, e = ai.e && dist(P, ai.e) < s.range * U ? ai.e : null; const done = [];
        for (let i = 0; i < 5 && e; i++) {
          const a = from, b = e, n = 12 - 2 * i;
          done.push(e);
          after(i * 0.09, () => { beamsLater.push({ a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y }, end: t + 0.18, col: s.col }); damage(b, n, s.col, true); fx("hit_spark", b.x, b.y, 0.3);
            fx("chain_lightning_hop", a.x, a.y, Math.max(0.15, dist(a, b) / 440), { rotation: Math.atan2(b.y - a.y, b.x - a.x) }); });
          from = e; e = nearest(e, 3 * U, done);
        }
        if (!done.length) pop(P.x, P.y - 40, "6 格內沒有怪", "#ffb0b0");
        break;
      }
      case "mines":
        for (let i = 0; i < 6; i++) after(i * 0.5, () => { const m = { x: P.x, y: P.y, r: 0.35 * U, end: t + 6, armed: t + 0.3, col: s.col, kind: "mine" }; marks.push(m);
          if (rich() && lib.byId.powder_mine) lib.spawn("powder_mine", { x: m.x, y: m.y, scale: 0.28, loop: true }).then(e => follows.push({ e, end: m.end, still: true, mark: m })).catch(() => {}); });
        break;
      case "trail": S.until = t + 4; S.last = { x: P.x, y: P.y }; break;
      case "pulse":
        for (let i = 0; i < 4; i++) after(i * 0.75, () => {
          flashShape({ kind: "circle", x: P.x, y: P.y, r: 2.2 * U, col: s.col, life: 0.35 });
          fx("thunder_pulse", P.x, P.y, 0.62);
          alive().filter(e => dist(e, P) < 2.2 * U + e.r).forEach(e => { damage(e, 10, s.col, true); e.yang = Math.min(4, (e.yang || 0) + 1); });
        });
        break;
    }
  }

  /* ---- 介面:點招式名字 = 選這招並放一次;放招鈕 = 再放一次;Q 也可以 ---- */
  const list = $q("#mobalist"), info = $q("#mobainfo");
  let cur = SK[0];
  function show(s) {
    cur = s;
    for (const b of list.children) b.setAttribute("aria-pressed", String(b.dataset.id === s.id));
    info.textContent = "";
    const add = (lab, txt) => { const p = document.createElement("p"); const b = document.createElement("b"); b.textContent = lab; p.append(b, txt); info.append(p); };
    add("流派：", s.school); add("怎麼放：", s.how); add("現在：", s.now); add("提案：", s.next); add("數值：", s.bal);
  }
  SK.forEach(s => { const b = document.createElement("button"); b.textContent = s.name; b.dataset.id = s.id; b.onclick = () => { show(s); cast(s); }; list.append(b); });
  show(SK[0]);
  $q("#mobacast").onclick = () => cast(cur);
  let autoWalk = false;
  const walkBtn = $q("#mobawalk");
  if (walkBtn) walkBtn.onclick = () => { autoWalk = !autoWalk; walkBtn.setAttribute("aria-pressed", String(autoWalk)); walkBtn.textContent = autoWalk ? "停止自動走" : "讓角色自己走(看邊走邊打)"; };
  $q("#mobareset").onclick = () => { reset(); Object.keys(ST).forEach(k => delete ST[k]); };
  const BTN = { x: W - 120, y: H - 90, r: 50 };
  const toArena = ev => { const r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height }; };
  cv.addEventListener("pointerdown", ev => {
    const p = toArena(ev);
    if (Math.hypot(p.x - BTN.x, p.y - BTN.y) < BTN.r + 10) { cast(cur); ev.preventDefault(); return; }
    P.tx = p.x; P.ty = p.y;
  });
  document.addEventListener("keydown", ev => {
    if (ev.target.closest && ev.target.closest("input,textarea,select")) return;
    const r = box.getBoundingClientRect();
    if ((ev.key === "q" || ev.key === "Q") && r.top < innerHeight && r.bottom > 0) { ev.preventDefault(); cast(cur); }
  });

  /* ---- 迴圈 ---- */
  let last = performance.now();
  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    later.filter(l => l.at <= t).forEach(l => { later.splice(later.indexOf(l), 1); l.fn(); });
    const xu = st("xun");
    if (xu.until > t) {
      xu.acc += dt;
      if (xu.acc >= 0.5) { xu.acc = 0; alive().filter(e => dist(e, P) < 2 * U + e.r).forEach(e => { e.yin = Math.min(3, e.yin + 1); damage(e, 3, "#b8ffd0"); knock(e, P, 40); }); }
    }
    const so = st("sowilo");
    if (so.until > t) for (let i = 0; i < 3; i++) {
      const a = t * 3.2 + i * TAU / 3, q = { x: P.x + Math.cos(a) * 1.6 * U, y: P.y + Math.sin(a) * 1.6 * U };
      alive().filter(e => dist(e, q) < e.r + 16).forEach(e => { if ((so.hitT.get(e) || 0) <= t) { so.hitT.set(e, t + 0.5); damage(e, 6, "#ffe070"); fx("hit_spark", e.x, e.y, 0.25); } });
    }
    const mo = st("moon");
    if (mo.until > t && mo.pet) { const q = mo.pet; q.x += (P.x - 34 - q.x) * Math.min(1, dt * 5); q.y += (P.y + 24 - q.y) * Math.min(1, dt * 5);
      if (t >= q.next) { const e = nearest(P, 2.5 * U); if (e) { q.next = t + 0.6; q.bite = t; q.bx = e.x; q.by = e.y; damage(e, 8, "#d0c8ff"); fx("spirit_fox_bite", e.x, e.y, 0.3); } } }
    else if (mo.pet) mo.pet = null;
    const su = st("sulfur");
    if (su.until > t && dist(P, su.last) > 14) { marks.push({ x: P.x, y: P.y, r: 0.6 * U, end: t + 2.5, col: "#ffb040", kind: "sulfur" }); su.last = { x: P.x, y: P.y };
      if (rich() && lib.byId.sulfur_flames && (su.n = (su.n || 0) + 1) % 2) lib.spawn("sulfur_flames", { x: P.x, y: P.y, scale: 0.3, loop: true, life: 2.5, alphaTo: 0 }).then(e => follows.push({ e, end: t + 2.5, still: true })).catch(() => {}); }
    // 引導(燭龍):火光慢慢轉向最近的怪
    const dg = st("ding");
    beams = [];
    if (dg.chan) {
      const c = dg.chan, e = nearest(P, 6 * U);
      if (e) { const want = Math.atan2(e.y - P.y, e.x - P.x); const d = ((want - c.ang + Math.PI * 3) % TAU) - Math.PI; c.ang += clamp(d, -3 * dt, 3 * dt); }
      const end = { x: P.x + Math.cos(c.ang) * 6 * U, y: P.y + Math.sin(c.ang) * 6 * U };
      beams.push({ a: { x: P.x, y: P.y }, b: end, col: "#ff9a4a" });
      c.acc += dt;
      if (c.acc >= 0.25) { c.acc -= 0.25; alive().filter(f => segD(f, P, end) < f.r + 18).forEach(f => { damage(f, 5, "#ff9a4a"); f.burn = 0.3; }); }
      if (t - c.t0 >= 1.5) dg.chan = null;
    }
    // 砲台
    turrets.forEach(T => { if (T.follow) { T.x += (P.x + 34 - T.x) * Math.min(1, dt * 6); T.y += (P.y - 34 - T.y) * Math.min(1, dt * 6); }
      if (t >= T.next && T.end > t) { T.next = t + 1; const e = nearest(T, 7 * U); if (e) { const a = Math.atan2(e.y - T.y, e.x - T.x);
      bolts.push({ x: T.x, y: T.y, vx: Math.cos(a) * 700, vy: Math.sin(a) * 700, life: 1.2, col: T.col, pierce: 0, dmg: 6, hit: new Set(), r: 7 }); } } });
    turrets = turrets.filter(T => T.end > t);
    // 鎖鏈
    beamsLater = beamsLater.filter(b => b.end > t);
    beamsLater.forEach(b => { g.strokeStyle = b.col; g.lineWidth = 6; g.beginPath(); g.moveTo(b.a.x, b.a.y);
      for (let k = 1; k < 6; k++) { const u = k / 6; g.lineTo(b.a.x + (b.b.x - b.a.x) * u + rand(-10, 10), b.a.y + (b.b.y - b.a.y) * u + rand(-10, 10)); }
      g.lineTo(b.b.x, b.b.y); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); });
    const pet = st("moon").pet;
    if (pet) { glow(pet.x, pet.y, 26, "rgba(208,200,255,.9)", 1); if (t - pet.bite < 0.15) { g.strokeStyle = "#e8e0ff"; g.lineWidth = 3; g.beginPath(); g.moveTo(pet.x, pet.y); g.lineTo(pet.bx, pet.by); g.stroke(); } }
    tethers.forEach(L => {
      const e = L.e;
      if (e.dead || dist(P, e) > 5 * U) { L.done = 1; pop((P.x + e.x) / 2, (P.y + e.y) / 2 - 20, "鎖鏈斷了", "#ffb0c0", true); return; }
      L.acc += dt; if (L.acc >= 0.25) { L.acc -= 0.25; damage(e, 4, L.col); }
      if (t - L.t0 >= 1.5) { L.done = 1; e.stun = t + 1; damage(e, 12, L.col, true); fx("dark_burst", e.x, e.y, 0.4); pop(e.x, e.y - 56, "收緊!暈 1 秒", L.col, true); }
    });
    tethers = tethers.filter(L => !L.done);
    // 玩家(自動走:在場地中間繞 8 字,看邊走邊打)
    if (autoWalk && !P.dash) { const w = t * 0.55; P.tx = W * 0.5 + Math.sin(w) * W * 0.3; P.ty = H * 0.5 + Math.sin(w * 2) * H * 0.25; }
    const slowK = 1;   // 規則:放招時角色不停、不變慢
    if (P.dash) {
      const d = P.dash; d.t += dt; const k = Math.min(1, d.t / d.d);
      P.trail.push({ x: P.x, y: P.y, a: 0.6 });
      P.x = d.fx + (d.tx - d.fx) * k; P.y = d.fy + (d.ty - d.fy) * k;
      P.lift = d.arc ? Math.sin(k * Math.PI) * 60 : 0;
      if (d.on) d.on();
      if (k >= 1) { P.dash = null; P.tx = P.x; P.ty = P.y; P.lift = 0; }
    } else {
      const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy);
      if (d > 2) { const s = Math.min(d, 260 * slowK * dt); P.x += dx / d * s; P.y += dy / d * s; }
    }
    P.trail.forEach(q => q.a -= dt * 2.5); P.trail = P.trail.filter(q => q.a > 0);
    // 怪
    alive().forEach(e => {
      if (e.kb) { e.x += e.kb.vx * dt; e.y += e.kb.vy * dt; e.kb.t -= dt; if (e.kb.t <= 0) e.kb = null; }
      else if (e.pull) { const k = Math.min(1, dt * 9); e.x += (e.pull.x - e.x) * k; e.y += (e.pull.y - e.y) * k; if (dist(e, e.pull) < 4) e.pull = null; }
      else if (e.air > t || e.stun > t || e.root > t) { /* 擊飛、暈、纏住:不動 */ }
      else if (decoy && decoy.end > t) { const a = Math.atan2(decoy.y - e.y, decoy.x - e.x); if (dist(e, decoy) > 30) { e.x += Math.cos(a) * 70 * dt; e.y += Math.sin(a) * 70 * dt; } }
      else { e.x += (e.vx + (e.hx - e.x) * 0.4) * dt; e.y += (e.vy + (e.hy - e.y) * 0.4) * dt; if (Math.random() < dt * 0.5) { e.vx = rand(-25, 25); e.vy = rand(-25, 25); } }
      walls.forEach(w => { const d = segD(e, w.a, w.b); if (d < e.r + 6) { if (!w.touched.has(e)) { w.touched.add(e); e.yin = Math.min(3, e.yin + 1); pop(e.x, e.y - 40, "陰", "#9ad0ff"); }
        const vx = w.b.y - w.a.y, vy = -(w.b.x - w.a.x), l = Math.hypot(vx, vy) || 1, side = Math.sign((e.x - w.a.x) * vx + (e.y - w.a.y) * vy) || 1;
        e.x += vx / l * side * (e.r + 6 - d); e.y += vy / l * side * (e.r + 6 - d); } });
      e.x = clamp(e.x, 40, W - 30); e.y = clamp(e.y, 40, H - 30);
      e.hit = Math.max(0, e.hit - dt); e.burn = Math.max(0, e.burn - dt);
    });
    // 地上的東西:火海、陷阱、火路
    marks.forEach(m => {
      if (m.follow && !m.follow.dead) { m.x = m.follow.x; m.y = m.follow.y; }
      m.acc = (m.acc || 0) + dt;
      if (m.kind === "burn" && m.acc >= 1) { m.acc = 0; alive().filter(e => dist(e, m) < m.r + e.r).forEach(e => damage(e, 8, "#ff7a3a")); }
      if (m.kind === "mine" && t > m.armed && !m.sprung) { const e = alive().find(f => dist(f, m) < m.r + f.r);
        if (e) { m.sprung = 1; m.end = t; fx("fire_burst", m.x, m.y, 0.35); alive().filter(f => dist(f, m) < U + f.r).forEach(f => damage(f, 12, "#ffcf5a", true)); } }
      if (m.kind === "sulfur" && m.acc >= 0.5) { m.acc = 0; alive().filter(e => dist(e, m) < m.r + e.r).forEach(e => damage(e, 4, "#ffb040")); }
      if (m.kind === "fireroad" && m.acc >= 0.5) { m.acc = 0; alive().filter(e => segD(e, m.a, m.b) < e.r + 16).forEach(e => damage(e, 4, "#ff7a3a")); }
      if (m.kind === "trap" && t > m.armed && !m.sprung) { const e = alive().find(f => dist(f, m) < m.r + f.r);
        if (e) { m.sprung = 1; m.end = t + 0.4; e.root = t + 3; damage(e, 8, "#a8e070", true); fx("trap_snap", m.x, m.y, 0.35);
          for (let i = 1; i <= 3; i++) after(i, () => damage(e, 5, "#a8e070")); pop(e.x, e.y - 56, "纏住", "#a8e070", true); } }
    });
    marks = marks.filter(m => m.end > t);
    walls = walls.filter(w => w.end > t);
    flashes = flashes.filter(f => t - f.t0 < f.life);
    // 子彈
    bolts.forEach(b => {
      if (b.back) { const dx = P.x - b.x, dy = P.y - b.y, d = Math.hypot(dx, dy); if (d < 20) { b.done = 1; return; } b.x += dx / d * 1400 * dt; b.y += dy / d * 1400 * dt; return; }
      if (b.home && !b.home.dead) { const a = Math.atan2(b.home.y - b.y, b.home.x - b.x), sp = Math.hypot(b.vx, b.vy), k = Math.min(1, dt * 7);
        b.vx += (Math.cos(a) * sp - b.vx) * k; b.vy += (Math.sin(a) * sp - b.vy) * k; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      for (const e of alive()) {
        if (b.hit.has(e) || dist(b, e) > e.r + b.r) continue;
        b.hit.add(e);
        if (b.hook) {
          if (e.elite) { const a = Math.atan2(e.y - P.y, e.x - P.x), to = { x: e.x - Math.cos(a) * (e.r + 22), y: e.y - Math.sin(a) * (e.r + 22) };
            P.dash = { fx: P.x, fy: P.y, tx: to.x, ty: to.y, t: 0, d: 0.2 }; damage(e, 8, b.col, true); pop(e.x, e.y - 56, "大怪:拉你過去", b.col, true); }
          else { const a = Math.atan2(e.y - P.y, e.x - P.x); e.pull = { x: P.x + Math.cos(a) * (P.r + e.r + 6), y: P.y + Math.sin(a) * (P.r + e.r + 6) }; damage(e, 8, b.col, true); }
          fx("hit_spark", e.x, e.y, 0.35); b.back = true; return;
        }
        const n = b.snipe ? Math.min(22, 10 + Math.hypot(b.x - b.ox, b.y - b.oy) / U) : (b.dmg || 10);
        damage(e, n, b.col, b.snipe); fx("hit_spark", e.x, e.y, 0.3);
        if (b.hit.size > b.pierce) { b.done = 1; return; }
      }
      if (b.life <= 0) { if (b.hook) b.back = true; else { b.done = 1; if (b.onEnd) b.onEnd(b); } }
    });
    bolts = bolts.filter(b => !b.done);
    pops.forEach(p => p.t += dt); pops = pops.filter(p => p.t < 0.9);
    follows = follows.filter(f => { if (t >= f.end || (f.mark && f.mark.sprung)) { f.e.stop(); return false; } if (!f.still) { f.e.x = P.x; f.e.y = P.y; } return true; });
    if (lib) lib.update(dt);
    draw();
    requestAnimationFrame(step);
  }

  function glow(x, y, r, col, a) {
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.globalAlpha = a == null ? 1 : a; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.globalAlpha = 1;
  }
  function draw() {
    g.fillStyle = "#17142a"; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(255,255,255,.04)"; g.lineWidth = 1;
    for (let x = 0; x < W; x += U) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += U) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    // 自動對準時閃一下的範圍
    flashes.forEach(f => {
      const k = (t - f.t0) / f.life;
      g.save(); g.globalAlpha = Math.max(0, 0.5 * (1 - k)); g.fillStyle = "rgba(255,255,255,.35)"; g.strokeStyle = f.col; g.lineWidth = 3;
      if (f.kind === "line") { g.translate(f.x, f.y); g.rotate(f.ang); g.fillRect(0, -f.w / 2, f.len, f.w); g.strokeRect(0, -f.w / 2, f.len, f.w); }
      else if (f.kind === "circle") { g.beginPath(); g.arc(f.x, f.y, f.r, 0, TAU); g.fill(); g.stroke(); }
      else if (f.kind === "spike") { g.globalAlpha = 1 - k; g.fillStyle = f.col; for (let i = 0; i < 3; i++) { const a2 = i / 3 * TAU + f.x; g.beginPath(); g.moveTo(f.x + Math.cos(a2) * 14, f.y + Math.sin(a2) * 8);
        g.lineTo(f.x + Math.cos(a2) * 4, f.y - 34 * (1 - k * 0.5)); g.lineTo(f.x + Math.cos(a2 + 1) * 14, f.y + Math.sin(a2 + 1) * 8); g.fill(); } }
      g.restore();
    });
    marks.forEach(m => {
      if (m.kind === "burn") { glow(m.x, m.y, m.r, "rgba(255,122,58,.55)", 0.8); return; }
      if (m.kind === "mine") { g.fillStyle = "#5a4020"; g.beginPath(); g.arc(m.x, m.y, 9, 0, TAU); g.fill(); glow(m.x, m.y, 14, "rgba(255,207,90,.9)", (Math.sin(t * 12) > 0 && t > m.armed) ? 1 : 0.3); return; }
      if (m.kind === "sulfur") { glow(m.x, m.y, m.r * 1.3, "rgba(255,176,64,.5)", clamp((m.end - t) / 2.5, 0, 1)); return; }
      if (m.kind === "rune") { glow(m.x, m.y, 26, "rgba(159,224,255,.9)", 0.9); g.strokeStyle = m.col; g.lineWidth = 2; g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(m.x, m.y); g.setLineDash([4, 6]); g.stroke(); g.setLineDash([]);
        g.fillStyle = "#dff6ff"; g.font = "12px sans-serif"; g.textAlign = "center"; g.fillText(Math.ceil(m.end - t) + " 秒後回來", m.x, m.y - 26); return; }
      if (m.kind === "fireroad") { g.strokeStyle = "rgba(255,122,58,.45)"; g.lineWidth = 24; g.lineCap = "round"; g.beginPath(); g.moveTo(m.a.x, m.a.y); g.lineTo(m.b.x, m.b.y); g.stroke(); g.lineCap = "butt"; return; }
      if (m.kind === "trap") { g.strokeStyle = t > m.armed ? m.col : "rgba(168,224,112,.4)"; g.lineWidth = 3; g.setLineDash([6, 5]); g.beginPath(); g.arc(m.x, m.y, m.r, 0, TAU); g.stroke(); g.setLineDash([]);
        g.fillStyle = "rgba(168,224,112,.18)"; g.fill(); return; }
      if (m.kind === "decoy") { glow(m.x, m.y, 34, "rgba(240,232,255,.8)", 0.8); g.fillStyle = "#f0e8ff"; g.font = "bold 13px sans-serif"; g.textAlign = "center"; g.fillText("替身", m.x, m.y - 26); return; }
      const k = clamp(1 - (m.end - t) / (m.dur || 0.6), 0, 1);
      g.fillStyle = m.kind === "shadow" ? "rgba(0,0,0,.35)" : "rgba(255,208,96,.18)"; g.beginPath(); g.arc(m.x, m.y, m.r * (0.4 + 0.6 * k), 0, TAU); g.fill();
      g.strokeStyle = m.col; g.lineWidth = 3; g.beginPath(); g.arc(m.x, m.y, m.r, 0, TAU); g.stroke();
    });
    walls.forEach(w => { g.strokeStyle = "#8a6a30"; g.lineWidth = 18; g.lineCap = "round"; g.beginPath(); g.moveTo(w.a.x, w.a.y); g.lineTo(w.b.x, w.b.y); g.stroke();
      g.strokeStyle = w.col; g.lineWidth = 8; g.stroke(); g.lineCap = "butt"; });
    g.globalCompositeOperation = "lighter";
    beams.forEach(b => { g.strokeStyle = b.col; g.lineWidth = 22; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(b.a.x, b.a.y); g.lineTo(b.b.x, b.b.y); g.stroke();
      g.strokeStyle = "#fff"; g.lineWidth = 6; g.globalAlpha = 1; g.stroke(); });
    beamsLater = beamsLater.filter(b => b.end > t);
    beamsLater.forEach(b => { g.strokeStyle = b.col; g.lineWidth = 6; g.beginPath(); g.moveTo(b.a.x, b.a.y);
      for (let k = 1; k < 6; k++) { const u = k / 6; g.lineTo(b.a.x + (b.b.x - b.a.x) * u + rand(-10, 10), b.a.y + (b.b.y - b.a.y) * u + rand(-10, 10)); }
      g.lineTo(b.b.x, b.b.y); g.stroke(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); });
    const pet = st("moon").pet;
    if (pet) { glow(pet.x, pet.y, 26, "rgba(208,200,255,.9)", 1); if (t - pet.bite < 0.15) { g.strokeStyle = "#e8e0ff"; g.lineWidth = 3; g.beginPath(); g.moveTo(pet.x, pet.y); g.lineTo(pet.bx, pet.by); g.stroke(); } }
    tethers.forEach(L => { const k = (t - L.t0) / 1.5; g.strokeStyle = L.col; g.lineWidth = 3 + 5 * k; g.setLineDash([10, 6]); g.lineDashOffset = -t * 80;
      g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(L.e.x, L.e.y); g.stroke(); g.setLineDash([]); });
    bolts.forEach(b => { if (b.hook || b.back) { g.strokeStyle = "rgba(122,208,255,.8)"; g.lineWidth = 3; g.beginPath(); g.moveTo(P.x, P.y); g.lineTo(b.x, b.y); g.stroke(); } glow(b.x, b.y, b.r * 2.2, b.col, 1); });
    turrets.forEach(T => glow(T.x, T.y, 26, "rgba(255,122,90,.8)", 0.9));
    if (st("xun").until > t) { g.strokeStyle = "rgba(184,255,208,.35)"; g.lineWidth = 3; g.beginPath(); g.arc(P.x, P.y, 2 * U, 0, TAU); g.stroke();
      for (let i = 0; i < 6; i++) { const a = t * 6 + i * TAU / 6; glow(P.x + Math.cos(a) * 2 * U, P.y + Math.sin(a) * 2 * U, 22, "rgba(184,255,208,.8)", 0.8); } }
    if (st("sowilo").until > t) for (let i = 0; i < 3; i++) { const a = t * 3.2 + i * TAU / 3; glow(P.x + Math.cos(a) * 1.6 * U, P.y + Math.sin(a) * 1.6 * U, 24, "rgba(255,224,112,.95)", 1); }
    if (st("pisces").until > t) glow(P.x, P.y, 5 * U, "rgba(138,216,255,.10)", 1);
    P.trail.forEach(q => glow(q.x, q.y, 22, "rgba(255,210,122,.8)", q.a));
    g.globalCompositeOperation = "source-over";
    turrets.forEach(T => { g.fillStyle = "#5a3a30"; g.fillRect(T.x - 10, T.y - 6, 20, 16); g.fillStyle = "#ff7a5a"; g.fillRect(T.x - 4, T.y - 14, 8, 10);
      g.fillStyle = "#fff"; g.font = "11px sans-serif"; g.textAlign = "center"; g.fillText(Math.ceil(T.end - t) + "s", T.x, T.y + 24); });
    alive().forEach(e => {
      const up = e.air > t ? 26 * Math.sin(Math.min(1, (e.air - t) / 0.6) * Math.PI) : 0;
      if (up) { g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(e.x, e.y + 6, e.r, e.r * 0.4, 0, 0, TAU); g.fill(); }
      const y = e.y - up;
      g.fillStyle = e.hit > 0 ? "#ffffff" : e.burn > 0 ? "#ffb070" : e.stun > t ? "#ffe080" : e.elite ? "#b0507a" : "#8a6ab8";
      g.beginPath(); g.ellipse(e.x, y, e.r, e.r * 0.9, 0, 0, TAU); g.fill();
      g.fillStyle = "#2a1a40"; g.beginPath(); g.arc(e.x - 6, y - 3, 3, 0, TAU); g.arc(e.x + 6, y - 3, 3, 0, TAU); g.fill();
      if (e.curse > t) { g.strokeStyle = "#c890ff"; g.lineWidth = 3; g.beginPath(); g.arc(e.x, y, e.r + 8, t * 3, t * 3 + 4.5); g.stroke(); }
      if (e.root > t) { g.strokeStyle = "#a8e070"; g.lineWidth = 2; g.beginPath(); g.ellipse(e.x, e.y + e.r * 0.6, e.r + 6, 8, 0, 0, TAU); g.stroke(); }
      g.fillStyle = "rgba(0,0,0,.5)"; g.fillRect(e.x - 22, e.y + e.r + 6, 44, 5); g.fillStyle = "#ff6a7a"; g.fillRect(e.x - 22, e.y + e.r + 6, 44 * Math.max(0, e.hp / e.max), 5);
      g.font = "12px sans-serif"; g.textAlign = "center";
      if (e.elite) { g.fillStyle = "#ffb0d0"; g.fillText("精英", e.x, y - e.r - 8); }
      if (e.yin || e.yang) { g.fillStyle = "#9ad0ff"; g.fillText("陰".repeat(e.yin || 0) + "陽".repeat(e.yang || 0), e.x, e.y + e.r + 22); }
      if (e.air > t) { g.fillStyle = "#ffe0b0"; g.fillText("擊飛", e.x, y - e.r - 20); }
    });
    const ly = P.lift || 0;
    if (ly) { g.fillStyle = "rgba(0,0,0,.35)"; g.beginPath(); g.ellipse(P.x, P.y + 6, 18, 8, 0, 0, TAU); g.fill(); }
    glow(P.x, P.y - ly, 34, "rgba(255,240,200,.6)", 0.7);
    g.fillStyle = "#fff3d6"; g.beginPath(); g.arc(P.x, P.y - ly, P.r, 0, TAU); g.fill(); g.strokeStyle = "#ffb020"; g.lineWidth = 3; g.stroke();
    if (lib) lib.draw(g);
    // 放招鈕(按一下就放)
    const S = st(cur.id);
    g.fillStyle = "rgba(255,255,255,.14)"; g.beginPath(); g.arc(BTN.x, BTN.y, BTN.r, 0, TAU); g.fill(); g.strokeStyle = cur.col; g.lineWidth = 3; g.stroke();
    g.fillStyle = "#fff"; g.font = "bold 15px sans-serif"; g.textAlign = "center";
    g.fillText("出牌", BTN.x, BTN.y + 5);
    pops.forEach(p => { const k = p.t / 0.9; g.globalAlpha = 1 - k * k; g.font = (p.big ? "bold 20px" : "bold 15px") + " sans-serif"; g.textAlign = "center";
      g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.7)"; g.strokeText(p.txt, p.x, p.y - k * 34); g.fillStyle = p.col; g.fillText(p.txt, p.x, p.y - k * 34); g.globalAlpha = 1; });
  }
  requestAnimationFrame(step);
})();
