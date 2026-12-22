# vfx-library

自己烘焙的 2D 序列幀特效素材庫。每款特效都是一張圖集（sprite sheet）加一份 JSON，任何能畫圖片的引擎都能用：純 Canvas、Phaser、PixiJS、three.js、Godot、Unity 都可以。

所有特效都是用 `gen/` 裡的 Python 程式「畫」出來的，不是從網路上的素材包剪下來的，所以不會跟別人的遊戲撞圖。想要變化，改種子或顏色重新烘焙就好。

## 怎麼看

打開 `index.html`（需要用本機伺服器，例如 `python3 -m http.server`，再開 `http://localhost:8000`），每一款都會在格子裡播放，點一下會在大舞台放大，可以換背景、調速度、標記喜歡的。

## 目錄

```
library/
  manifest.json            全部特效的清單（名稱、分類、標籤、尺寸、fps）
  sheets/<id>.webp         圖集，平常用這個
  sheets/<id>.png          同一張圖集的無損版（檔案大，不放進 GitHub，執行產生器會在本機做出來）
  sheets/half/<id>.webp    半解析度，給比較慢的平板和 Chromebook
  sheets/<id>.json         這一款的格子資料
player/vfx-sprite.js       不靠任何套件的 Canvas 播放器
library/rigs/<id>.json     骨架角色（格式 vfx-rig/1）
player/vfx-rig.js          骨架角色播放器，會在動作事件那一格自動叫出特效
gen/                       產生器（Python）
index.html                 預覽頁
```

## 圖集格式

每格大小一樣，由左到右、由上到下排列。`<id>.json` 裡有：

| 欄位 | 意思 |
| --- | --- |
| `frameWidth` / `frameHeight` | 一格的寬高（像素） |
| `frames` | 總格數 |
| `cols` / `rows` | 圖集一列幾格、共幾列 |
| `fps` | 建議播放速度 |
| `loop` | `true` 表示最後一格接回第一格是無縫的 |
| `anchor` | 對齊點（0 到 1）。光柱類是 `[0.5, 0.9]`，代表要對準角色腳下 |
| `blend` | 全部都是 `normal`，用一般的透明疊加就好 |

第 `i` 格在圖集裡的位置：`x = (i % cols) * frameWidth`、`y = floor(i / cols) * frameHeight`。用半解析度版時，兩個數字都除以 2。

圖片是一般的透明度（不是預乘），在淺色地板上也看得清楚。在很暗的地圖上想要更亮，可以改用加色混合（Canvas 的 `lighter`、Phaser 的 `ADD`）。

## 在網頁裡用

```html
<script src="player/vfx-sprite.js"></script>
<script>
  VFX.load("library/manifest.json", { quality: "half" }).then(async (lib) => {
    await lib.preload(["fire_burst", "circle_ganzhi"]);
    lib.spawn("fire_burst", { x: 320, y: 200, scale: 1.2 });

    let last = performance.now();
    function tick(now) {
      const dt = (now - last) / 1000; last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      lib.update(dt);
      lib.draw(ctx);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
</script>
```

`spawn` 的選項：`x`、`y`、`scale`、`scaleY`（法陣想要躺在地上時設 0.5 左右）、`rotation`、`alpha`、`flipX`、`speed`、`loop`、`blend`、`onEnd`。

Phaser 3 可以直接用 JSON 的數字：

```js
this.load.spritesheet("fire_burst", "library/sheets/fire_burst.webp", { frameWidth: 256, frameHeight: 256 });
this.anims.create({ key: "fire_burst", frames: this.anims.generateFrameNumbers("fire_burst"), frameRate: 30 });
this.add.sprite(x, y, "fire_burst").play("fire_burst");
```

## 骨架角色（vfx-rig/1）

除了一張張烘好的圖集，素材庫也收「骨架角色」：角色用十幾根骨頭和簡單形狀組成，動作是幾個關鍵姿勢，播放器在中間自動補動作。好處是同一套動作可以換衣服顏色、換角色，也能在遊戲裡即時播放，不用每個角色每個動作都烘一張大圖。

`manifest.json` 的 `rigs` 列出所有角色、每段動作的格數、fps 和事件。示範角色是 `hero`（小劍士），有 `idle` 待機、`combo3` 劍技三連擊、`dash` 衝刺三段。

```html
<script src="player/vfx-sprite.js"></script>
<script src="player/vfx-rig.js"></script>
<script>
Promise.all([VFXRig.load("library/rigs/hero.json"), VFX.load("library/manifest.json")]).then(([rig, lib]) => {
  const hero = rig.player({ x: 300, y: 400, scale: 1.5, fx: lib });   // x, y 是腳底的位置
  hero.play("combo3", { onEnd: () => hero.play("idle") });
  // 每一格：hero.update(dt); lib.update(dt); hero.draw(ctx); lib.draw(ctx);
});
</script>
```

骨架檔的重點：

- 座標是像素、y 往下，角度是順時針的度數。每根骨頭寫父骨頭、接在父骨頭上的位置和自己的長度。
- `parts` 是要畫的形狀：膠囊（四肢）、圓、橢圓、多邊形，各自綁在一根骨頭上，用 `z` 決定前後。
- `anims` 的每段動作是幾個關鍵姿勢 `{t, pose, root, ease}`，`pose` 只寫有變的骨頭（相對父骨頭的角度）。`ease` 可用 `inout`、`out`（出招用，起手快）、`in`、`linear`、`hold`。
- `events` 寫在哪一格叫出哪個特效。劍光圖集 `sword_slash_a/b/c` 跟角色同一個畫框（320×256）和錨點，所以放在角色同一個位置、同樣大小就會對準劍。
- 不想用即時骨架的話，`hero_idle`、`sword_combo_3hit`、`hero_dash` 也有烘好的圖集，角色和特效畫在同一張。

要新增角色，照 `gen/hero.py` 寫一份骨頭、形狀和姿勢，再在 `gen/build.py` 匯出即可。

## 職業、怪物和招式（vfx-classes/1）

`library/classes.json` 的 `groups` 列出七個種類：職業、怪物、首領、寵物召喚獸、機關陷阱、道具寶物、場景環境。每個角色的 `group` 寫它屬於哪一種。

非人物角色共 17 個：史萊姆、蝙蝠、幽靈、蘑菇怪、毒蜘蛛、偵察無人機（怪物），石巨人、火龍、深淵魔王（首領），精靈、靈狐、小兔（寵物召喚獸），砲台、圖騰（機關陷阱），寶箱、魔法水晶（道具寶物），以及沒有身體、只放天氣和全畫面效果的「場景」。前 11 個寫在 `gen/monsters.py`，第十批以後的寫在 `gen/monsters_more.py`：用 `@maker` 加新角色，用 `@hook` 幫已經存在的角色補招式。它們的 `tip` 是嘴巴、砲口或發光點，骨架檔多一個 `center`（身體中心離地多高，`self` 會用它）。

職業部分把特效分給六個職業，每個職業有自己的骨架角色和施法動作：劍士（小劍士）、法師、牧師、刺客、弓手、道士。第八批的 38 招寫在 `gen/classes.py`，第十批以後的新招寫在 `gen/skills_more.py` 的 `EXTRA`，建置時會合併。角色檔在 `library/rigs/`，每個都有待機、向前施法、舉杖向天、敲地、強化自己、揮砍、衝刺，弓手多一個拉弓射箭。

每一招寫：用哪段動作，以及在第幾格、從哪裡叫出哪些特效。

```json
{ "id": "fireball", "name": "火球術", "anim": "cast_forward",
  "fx": [{ "fx": "fireball", "frame": 15, "at": "tip", "scale": 0.55,
           "travel": { "to": "target", "speed": 520 },
           "hit": { "fx": "fire_burst", "at": "target", "scale": 0.75 } }] }
```

- `at` 是出現位置：`tip` 武器尖端、`tip_ground` 武器下方地面、`self` 自己身上、`self_ground` 自己腳下、`target` 目標、`target_ground` 目標腳下。目標預設在角色前方 230 px、高 60 px。
- `dx`、`dy` 再微調位置（往角色面向的方向為正），`scale`、`scaleY` 是大小，`speed` 是播放速度。
- `look: {hue, sat, light}` 幫特效換色（色相轉幾度、鮮豔度、亮度）。
- `dur` 讓特效循環幾秒；`travel` 讓它從出現位置飛到目標，`hit` 是打中時叫出的特效。`travel.arc` 讓它走拋物線（正數往上拱），圖會跟著飛行方向轉。
- 連發和散開：`count` 叫幾次、`every` 每隔幾格、`jitter` 每次位置亂數幾 px、`jscale` 大小亂數比例。亂數是固定的，同一招每次播都一樣。
- 隨時間變化：`grow` 播完時變成幾倍大、`alphaTo` 播完時的透明度、`spin` 每秒轉幾度、`rot` 固定轉幾度。`alpha` 是整體透明度，`blend: "lighter"` 是發光疊加。
- `off: true` 先把這個特效關掉，不用刪。
- 畫面效果寫在招式的 `screen`：`{ "screen": "shake", "frame": 18, "power": 6, "dur": 0.4 }` 畫面震動，`flash` 全畫面閃光（`color`、`alpha`），`slow` 慢動作（`factor` 放慢到幾倍）。在遊戲裡用 `p.shake()` 取得鏡頭位移、`p.drawScreen(ctx, w, h)` 畫閃光，`lib.update(p.update(dt))` 會自動套用慢動作。
- 角色換衣服顏色：骨架檔的 `palette` 列出可換的顏色，用 `rig.recolorMap({ main: "#ff5577" })` 產生對照表，傳給 `rig.player({ colors })`。

```js
VFXRig.loadClasses("library/classes.json").then(({ doc, rigs }) => {
  const mage = doc.classes.find(c => c.id === "mage");
  const p = rigs.mage.player({ x: 300, y: 400, scale: 1.5, fx: lib, tip: mage.tip, target: doc.target });
  p.cast(mage.skills[0], { onEnd: () => p.play("idle") });
});
```

預覽頁的「角色和技能」先選種類再選角色，可以直接播每一招。下方有時間軸，可以暫停、拖動、一格一格看，橘色記號是特效出現的格，紅色是畫面效果。還有洋蔥皮（看前幾格的殘影）、鏡頭遠近、目標距離和背景切換。按「做成序列圖」會把這招一格格畫成一張透明背景的 PNG，可以選要不要連角色一起畫。

按「編輯這招」能改特效種類、出現的格數、位置、大小、換色、持續時間、連發、散開、變大變小、旋轉、飛行弧線和打中的特效，也能加畫面震動、閃光和慢動作、複製或暫時隱藏一個特效、複製整招、上一步／下一步，還能換角色顏色。改的內容存在瀏覽器裡，按「複製設定」會得到一段 `vfx-classes/1` 格式的文字，只含改過的職業，交回來就能收進 `classes.json`。每個特效底下還有「特效外觀」可以改特效本身的樣子，見下一段。特效的基本形狀還是要回到 `gen/` 重畫。

### 改特效外觀（v0.25 起）

大舞台的「改這款的外觀」和招式編輯器的「特效外觀」用同一組設定，存在 `look` 裡：

- 調色：`hue` 換色、`sat` 鮮豔度、`light` 亮度、`contrast` 對比
- 換屬性：`tint`（暗、中、亮三個顏色）加 `tintMix`（0 到 1），整組依亮度重新上色，內建火、冰、毒、暗、聖、雷、血、水八組
- `glow`：在原本的形狀外面加一圈柔光
- `trail` 和 `trailGap`：拖出幾層殘影、每層隔幾格
- `mirror`：`"x"` 左右對稱、`"y"` 上下對稱，或數字 3、4、6、8 做放射複製
- `from` 和 `to`（0 到 1）：只播其中一段
- `sparks`：`{ n, color, size, speed, spread }` 額外噴出的光點粒子

調色、換屬性和光暈會在載入時重新烘一次圖（同一組設定只烘一次，最多留 24 組），其他幾項是播放時即時畫的。大舞台改好可以按「存成序列圖」得到透明背景的新圖集，或按「複製設定」交回來收進素材庫。播放器 `player/vfx-sprite.js` 的 `spawn(id, { look })` 直接吃這些設定，控制面板在 `player/vfx-look-ui.js`。

招式表在 `gen/classes.py` 的 `SKILLS` 和 `gen/skills_more.py` 的 `EXTRA`，改完執行 `python3 gen/build.py` 或只重建清單。

## 重新產生

需要 Python 3、numpy、Pillow。

```
python3 gen/build.py                       # 全部重做
python3 gen/build.py fire_burst tornado    # 只做這幾款
python3 gen/build.py fire_burst --review   # 另外輸出 _review/ 對照圖（深色、地板紫、白底）
```

每款特效是 `gen/effects_*.py` 裡一個加了 `@fx(...)` 的函式。改 `seed` 會得到同一種特效的不同變化；法陣的顏色在 `gen/effects_circles.py` 的 `SCHOOLS` 裡。烘焙完會自動更新 `manifest.json`。

### 華麗化處理（光污染模式，v0.21 起）

每一格烘焙完會再過一道 `gen/glam.py`：多層光暈（bloom）、亮點上的四芒光星、亮處周圍的細小閃光，顏色會稍微飽和一點但不會整片變白。強度依分類調整（終極技、首領最強，煙霧類關掉），表格在 `glam.py` 的 `CAT_GLAM`。

- 單款想調強弱：在 `@fx(...)` 加 `glam=0.5`（0 是關掉，1.3 左右是最亮）。
- 想要舊版比較素的樣子：`VFX_GLAM=0 python3 gen/build.py ...`。
- 做新特效時可用 `gen/shine.py` 的工具：`hot()` 把形狀變成中心白熱、外圈帶色光暈，`comet()` 拖尾彗星，`shock()` 發光衝擊環，`rays()` 放射光芒，`glint()` 光星，`Sub` 只在一小塊範圍算圖（快很多）。

### 平板效能

圖檔大小沒變（每格像素一樣），只是光暈讓 webp 檔變大約三成：全解析度共約 139 MB、半解析度約 62 MB，遊戲只會下載用到的那幾款。真正吃記憶體的是解開後的圖：大部分特效 13 MB 左右，最大的終極技（首領大爆炸、雷神降臨、鳳凰涅槃、天火雨、隕石）解開要 35～48 MB。舊平板或 Chromebook 請用 `quality: "half"`，同一批大招只要 9～12 MB，畫面在小螢幕上看起來差不多。同一時間畫很多個大招（加亮混色疊很多層）才會開始掉格，一般戰鬥一兩個同時放沒問題。

## 地下城即時特效（v0.26 起）

守護獸學園「秘儀地城」227 招的技能特效是 three.js 當場畫的程式，正本放在 `live/arcade/`（說明在那個資料夾的 README）。
`tools/arcade-bake/` 是雲端試招台：把真的地下城開起來放招、錄畫面，預覽頁的「地下城招式・改前和改後」就是它錄的（`library/arcade/`，每派挑 6 招）。
改好之後用 `live/arcade/install.sh` 三方合併裝回地下城，不會蓋掉那邊同時間的其他修改。

## 目前有的

共 183 款特效、26 個分類，6 個職業加 17 個非人物角色，合計 203 招（v0.26.0，全庫已套用華麗化處理，編輯器可改特效外觀）。

- 火焰：爆發、持續火焰、火球、火柱
- 冰：碎裂、冰霜新星
- 雷：落雷、雷爆、電弧
- 聖光：光柱、綻放
- 暗影：虛空漩渦、暗棘爆發
- 風：風刃三連、龍捲風
- 大地：碎石爆發、地裂
- 水：水花、漣漪
- 打擊：星芒、十字斬痕、衝擊波
- 煙塵：煙霧團、落地揚塵
- 爆炸：大爆炸、奧術爆裂
- 法陣（盧恩、塔羅、易經、占星、干支、鍊金），各有「召喚」和「常駐循環」兩版
- 狀態（都可循環）：治癒光環、護盾泡泡、毒霧、暈眩星星
- 獎勵慶祝：升級光柱、獎勵星星、彩帶爆發、閃閃發亮（循環）
- 東方：水墨斬、符咒燃燒、幽冥鬼火（循環）、櫻花旋風（循環）
- 飛行道具（原地循環，往右飛，位置由程式移動）：魔法飛彈、火焰彗星、冰晶箭
- 介面回饋：金幣彈出、愛心彈出、連擊爆框
- 天氣氛圍（循環）：雨滴水花、飄雪、螢火蟲
- 第二十批（首領招式）：魔物傳送門、危險預警圈、末日之環、毀滅光束、天火雨、靈魂收割、首領倒下大爆炸、魔王護盾（循環），新增首領「深淵魔王」7 招
- 第十九批（治療與輔助）：復活之羽、持續回復（循環）、魔力回復、淨化、加速（循環）、守護結界、能力提升、能力下降
- 第十八批（終極大招）：巨型隕石、天罰聖劍、黑洞、超新星、暴風雪、天崩地裂、雷神降臨、鳳凰涅槃
- 第十七批（狀態異常，大多可循環）：燃燒、冰封、睡眠、魅惑、混亂、沉默封印、緩速、詛咒印記
- 第十六批（自然與場景氛圍，大多可循環）：營火、牆上火把、飄霧、極光、光塵、落葉、一陣風、林間光束
- 第十五批（獎勵與介面）：暴擊、稀有抽卡光、寶石閃光（循環）、經驗值光球、任務完成勾勾、解鎖爆光、獎牌掉落、星級評價
- 第十四批（寵物與召喚）：蛋孵化、腳印、進化光、泡泡破、音符（循環）、彩虹橋、愛心（循環）、星光衝刺，新增寵物「小兔」
- 第十三批（科幻）：電漿彈（循環）、電磁脈衝、六角護盾（循環）、傳送降落、飛彈攻擊、全息掃描、故障爆、雷射網陣，新增怪物「偵察無人機」
- 第十二批（東方武俠）：劍氣、掌風、金鐘罩、萬劍歸宗、蓮花綻放、封印符、真氣（循環）、神龍
- 第十一批（進階元素）：火焰龍捲、冰刺突襲、連鎖閃電、岩漿噴發、巨浪衝擊、沙塵暴、藤蔓鞭擊、雷電球
- 第十批（怪物）：幽魂哀嚎、暗影觸手、孢子雲、黏液四濺、蝙蝠群、冰霜吐息、蛛網束縛、毒泡泡，新增怪物幽靈、蘑菇怪、毒蜘蛛
- 第九批（怪物和機關用）：雷射光束、砲口火光、能量蓄力（循環）、咆哮音波、倒下煙霧、寶物光柱（循環）、護盾破碎、酸液噴吐、地刺陷阱、寶箱開啟、怪物咬擊、狂暴氣場（循環），加上 11 個非人物角色和 50 招
- 第八批（職業）：法師、牧師、刺客、弓手、道士五個骨架角色和各自的施法動作，六個職業共 38 招，預覽頁加上招式編輯器
- 第七批（角色動作）：小劍士待機（循環）、劍技三連擊（含角色）、三段劍光（橫斬、上挑、重劈落地）、衝刺殘影
- 第六批：暗影爪擊、金幣雨（循環）、落葉旋風（循環）、流星雨、時間暫停（循環）、水柱噴泉
- 第五批：召喚閃光、攻擊提升（循環）、岩漿池（循環）、雷雲（循環，含落雷和雨）、治癒綻放、冰牆
- 第四批：祥雲（循環）、竹葉斬、龍息火焰（往右噴，嘴巴對齊左邊錨點）、傳送門（循環）、傳送光柱、靈魂升天

## 誠實說明它的極限

這些特效是程式算出來的，風格是「卡通分色＋發光」。比一般程式即時畫的特效有層次很多，也不會跟素材包撞圖，但還做不到專業美術一格一格手繪的細膩度，例如火焰裡的筆觸變化、角色化的煙霧造型。如果之後某幾款需要更精緻，建議請美術以這裡的版本當動態參考重畫，格式照用即可。

飛行道具要往別的方向飛，用 `rotation` 轉圖就好；往左飛可以用 `flipX`。天氣氛圍一張只蓋 256×256，邊緣會淡出，要鋪滿畫面就多放幾張並錯開時間。

水墨斬是黑色墨跡，放在很暗的背景上只看得到一圈淡淡的光暈和朱紅墨點，比較適合亮色場景。

骨架角色是「紙偶」式的：四肢是一節節的形狀轉動，沒有衣服飄動或臉部表情變化，動作看起來比手繪動畫硬一點，適合 Q 版或小尺寸的角色。衝刺的殘影在即時播放時只有角色殘影，速度線和塵土只在烘好的圖集裡。弓的弦不會跟著拉彎，箭是特效飛出去，不是角色手上的箭。

非人物角色也是紙偶式的，火龍的翅膀、史萊姆的彈跳都是整塊形狀轉動或縮放，沒有柔軟變形。「場景」的雨雪螢火只蓋住角色和目標附近，不是整個遊戲畫面。編輯器做的序列圖是用預覽頁即時畫出來的，畫質跟烘好的圖集一樣，但每格最多 24 張、會跳格取樣。

法陣是正面朝向畫面的。如果遊戲是斜俯視，把 `scaleY` 設小一點就能讓它躺在地上。

## 參考過的工具

第九批的編輯器功能參考了這些開源或公開文件的特效工具，只借鑑功能設計，沒有用到它們的任何素材或程式碼：

- [Effekseer](https://effekseer.github.io/Help_Tool/en/ToolReference/index.html)：節點顯示和隱藏、隨時間變化的曲線、產生數量、混合模式、輸出成序列圖
- [PixiJS particle-emitter](https://github.com/pixijs/particle-emitter)（MIT）：透明度、大小、顏色隨生命週期變化，產生頻率
- [Phaser 3 Particle Editor](https://github.com/koreezgames/phaser3-particle-editor)（MIT）：即時預覽加數值滑桿的編輯方式
- [Godot CPUParticles2D](https://docs.godotengine.org/en/stable/classes/class_cpuparticles2d.html)：發射範圍、散開角度、一次爆發
- Spine、Aseprite 一類的動畫工具：時間軸、洋蔥皮、匯出序列圖
