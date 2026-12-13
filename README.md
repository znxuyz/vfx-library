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

## 職業和招式（vfx-classes/1）

`library/classes.json` 把特效分給六個職業，每個職業有自己的骨架角色和施法動作：劍士（小劍士）、法師、牧師、刺客、弓手、道士，共 38 招。角色檔在 `library/rigs/`，每個都有待機、向前施法、舉杖向天、敲地、強化自己、揮砍、衝刺，弓手多一個拉弓射箭。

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
- `dur` 讓特效循環幾秒；`travel` 讓它從出現位置飛到目標，`hit` 是打中時叫出的特效。
- 角色換衣服顏色：骨架檔的 `palette` 列出可換的顏色，用 `rig.recolorMap({ main: "#ff5577" })` 產生對照表，傳給 `rig.player({ colors })`。

```js
VFXRig.loadClasses("library/classes.json").then(({ doc, rigs }) => {
  const mage = doc.classes.find(c => c.id === "mage");
  const p = rigs.mage.player({ x: 300, y: 400, scale: 1.5, fx: lib, tip: mage.tip, target: doc.target });
  p.cast(mage.skills[0], { onEnd: () => p.play("idle") });
});
```

預覽頁的「職業招式」可以直接播每一招，按「編輯這招」能改特效種類、出現的格數、位置、大小、換色、持續時間、飛行和打中的特效，也能新增招式和換角色衣服顏色。改的內容存在瀏覽器裡，按「複製設定」會得到一段 `vfx-classes/1` 格式的文字，只含改過的職業，交回來就能收進 `classes.json`。編輯器改不了特效本身的形狀，那要回到 `gen/` 重畫。

招式表在 `gen/classes.py` 的 `SKILLS`，改完執行 `python3 gen/build.py` 或只重建清單。

## 重新產生

需要 Python 3、numpy、Pillow。

```
python3 gen/build.py                       # 全部重做
python3 gen/build.py fire_burst tornado    # 只做這幾款
python3 gen/build.py fire_burst --review   # 另外輸出 _review/ 對照圖（深色、地板紫、白底）
```

每款特效是 `gen/effects_*.py` 裡一個加了 `@fx(...)` 的函式。改 `seed` 會得到同一種特效的不同變化；法陣的顏色在 `gen/effects_circles.py` 的 `SCHOOLS` 裡。烘焙完會自動更新 `manifest.json`。

## 目前有的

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

法陣是正面朝向畫面的。如果遊戲是斜俯視，把 `scaleY` 設小一點就能讓它躺在地上。
