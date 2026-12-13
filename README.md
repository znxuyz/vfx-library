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
- 第六批：暗影爪擊、金幣雨（循環）、落葉旋風（循環）、流星雨、時間暫停（循環）、水柱噴泉
- 第五批：召喚閃光、攻擊提升（循環）、岩漿池（循環）、雷雲（循環，含落雷和雨）、治癒綻放、冰牆
- 第四批：祥雲（循環）、竹葉斬、龍息火焰（往右噴，嘴巴對齊左邊錨點）、傳送門（循環）、傳送光柱、靈魂升天

## 誠實說明它的極限

這些特效是程式算出來的，風格是「卡通分色＋發光」。比一般程式即時畫的特效有層次很多，也不會跟素材包撞圖，但還做不到專業美術一格一格手繪的細膩度，例如火焰裡的筆觸變化、角色化的煙霧造型。如果之後某幾款需要更精緻，建議請美術以這裡的版本當動態參考重畫，格式照用即可。

飛行道具要往別的方向飛，用 `rotation` 轉圖就好；往左飛可以用 `flipX`。天氣氛圍一張只蓋 256×256，邊緣會淡出，要鋪滿畫面就多放幾張並錯開時間。

水墨斬是黑色墨跡，放在很暗的背景上只看得到一圈淡淡的光暈和朱紅墨點，比較適合亮色場景。

法陣是正面朝向畫面的。如果遊戲是斜俯視，把 `scaleY` 設小一點就能讓它躺在地上。
