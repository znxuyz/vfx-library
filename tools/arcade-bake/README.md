# 地下城試招台(arcade-bake)

在雲端把真的地下城開起來(假的瀏覽器 + 真的 three.js,用 headless WebGL 畫),
每一招在四隻打不死的怪面前放一次,把畫面存下來。

```bash
cd tools/arcade-bake && npm install
xvfb-run -a -s "-screen 0 1280x720x24" node bake.mjs \
  --root <ClassroomSystem-plus 的資料夾> --live ../../live/arcade --out /tmp/after [--schools rune] [--only kenaz,isa] [--sheet]
```

- 不給 `--live` 就是地下城目前的原樣(改前);給了就用 `live/arcade/` 的檔案替換同名檔(改後)。
- 每招輸出一條 8 格的縮圖 `<流派>/<id>.png`;`--sheet` 另外輸出完整序列圖給素材庫預覽頁。
- 模擬用 60 fps(每格 16.7ms),不然遊戲會以為電腦太慢自動降成省電畫質。
- `vm.mjs` 是地下城 `tests/arcade-vm.mjs` 改的:畫布用 @napi-rs/canvas,WebGL 用 gl(WebGL1)。
