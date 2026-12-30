/* ============================================
   卡牌收藏 · 24 個月主題(3.81.0 起)
   ────────────────────────────────────────────
   使用者 2026-12-30「星藏・卡牌典藏商業遊戲級全面升級工程」:每個月主題要有自己的
   場景、卡包外觀、色彩光影、抽卡運鏡、能量特效、揭曉與配樂,不能只換顏色。

   這一支只放「資料」:每一包的世界觀文字、配色、場景圖、卡包材質、演出種類(cine)、配樂。
   畫面怎麼畫在 09e-cards-cine.js(電影式演出)與 css/cards.css([data-theme])。

   · scene:場景圖(guardian-art 的 site/cards/scenes/,用 ART_BASE 讀)。
     沒有場景圖的主題(scene: null)不會拿顏色和幾何圖形假裝有場景 ——
     抽卡頁維持原本的典藏展示間,開包維持 3.33 的光束演出,等美術資產到了再打開
     (使用者規格第五節:缺素材就提出 GPT 協作需求,不要用粗糙替代品)。
     要的素材列在 docs/美術提示詞/卡牌收藏/抽卡主題資產需求.md。
   · cine:09e-cards-cine.js 裡的演出種類。目前三個品質樣板:zodiac、candy、fireworks。
   · glow / accent / ink:主題主色、點綴色、文字色(CSS 變數 --th-*)。
============================================ */

const CARD_THEMES = {
  'Y1-01': {
    key: 'zodiac', month: '一月主題', scene: 'cards/scenes/Y1-01.webp', cine: 'zodiac',
    sub: '天門開 · 十二瑞獸巡天',
    desc: '雲海上的天宮裡，十二生肖化成瑞獸守著天門。十二時辰轉完一圈，盤在龍珠上的金龍就會睜開眼。',
    glow: '#f3d27a', accent: '#7fd9bf', ink: '#fff4d8', deep: '#0d2a2a',
    core: '十二時辰天盤', music: 'zodiac'
  },
  'Y1-02': {
    key: 'fireworks', month: '二月主題', scene: 'cards/scenes/Y1-02.webp', cine: 'fireworks',
    sub: '除夕港口 · 千燈煙火夜',
    desc: '爆竹、天燈和煙火變成的龍，在除夕夜的港口上空巡遊。點燃引信，等最大的那一發照亮整片夜空。',
    glow: '#ffb36b', accent: '#ff5f7e', ink: '#fff1e2', deep: '#1a0d22',
    core: '天燈引信與煙火彈', music: 'fireworks'
  },
  'Y1-04': {
    key: 'candy', month: '四月主題', scene: 'cards/scenes/Y1-04.webp', cine: 'candy',
    sub: '草莓雲上 · 甜點城堡派對',
    desc: '奶油雲、棒棒糖樹和蛋糕城堡裡，住著甜點變成的小動物。轉開漩渦糖，看看今天跳出來的是哪一隻。',
    glow: '#ffb3d9', accent: '#8fe8dc', ink: '#fff6fb', deep: '#3a1838',
    core: '漩渦棒棒糖', music: 'candy'
  },

  /* ---- 下面 21 包:世界觀與配色先定好,場景圖與演出等美術資產(見資產需求清單) ---- */
  'Y1-03': { key: 'sakura', month: '三月主題', scene: null, cine: null, sub: '春風花道 · 花精的森林小徑', desc: '櫻花、蒲公英和紫藤裡住著小花精，春風一吹就全部醒過來。', glow: '#ffc4d8', accent: '#bfe8a6', ink: '#fff6f8', deep: '#3b2430' },
  'Y1-05': { key: 'mecha', month: '五月主題', scene: null, cine: null, sub: '機庫出擊 · 合體指令', desc: '機器動物在機庫裡待命，收到出擊訊號就一隻接一隻合體。', glow: '#7fd4ff', accent: '#ffb347', ink: '#eef8ff', deep: '#0c1724' },
  'Y1-06': { key: 'skyisle', month: '六月主題', scene: null, cine: null, sub: '雲上航線 · 天空巨鯨', desc: '浮在雲上的小島之間，天空巨鯨帶著風的生物慢慢游過去。', glow: '#a8e3ff', accent: '#ffe08a', ink: '#f2fbff', deep: '#123049' },
  'Y1-07': { key: 'ocean', month: '七月主題', scene: null, cine: null, sub: '珊瑚礁樂園 · 夏夜發光海', desc: '白天是熱鬧的海邊樂園，晚上珊瑚礁裡的生物會一起發光。', glow: '#6fe6ff', accent: '#ffd36e', ink: '#effcff', deep: '#06263a' },
  'Y1-08': { key: 'space', month: '八月主題', scene: null, cine: null, sub: '星雲航道 · 太空站寵物艙', desc: '從星雲裡漂來的外星小生物，在太空站的寵物艙等你接牠回家。', glow: '#b49bff', accent: '#5fe3ff', ink: '#f3efff', deep: '#0b0a24' },
  'Y1-09': { key: 'moonwood', month: '九月主題', scene: null, cine: null, sub: '中秋月林 · 螢火小徑', desc: '中秋夜的森林裡，月兔提著燈，夜行動物跟著螢火出來散步。', glow: '#ffe7a3', accent: '#9fe0c8', ink: '#fffaf0', deep: '#101a2c' },
  'Y1-10': { key: 'ghost', month: '十月主題', scene: null, cine: null, sub: '幽光老宅 · 不可怕的夜晚', desc: '老房子裡的小幽靈和會動的舊家具，其實只是想找人一起玩。', glow: '#9ff5c4', accent: '#c59bff', ink: '#f1fff6', deep: '#120f20' },
  'Y1-11': { key: 'academy', month: '十一月主題', scene: null, cine: null, sub: '魔法學院 · 使魔召喚課', desc: '會飛的書、魔藥瓶生物和學院使魔，都在等新的主人完成召喚。', glow: '#d6b3ff', accent: '#ffd27a', ink: '#f8f2ff', deep: '#1a1030' },
  'Y1-12': { key: 'xmas', month: '十二月主題', scene: null, cine: null, sub: '冰雪聖誕 · 禮物工坊', desc: '下雪的夜裡，雪精靈和冬天的動物在禮物工坊裡忙著包禮物。', glow: '#ffe2a8', accent: '#9fe7ff', ink: '#fffaf2', deep: '#0f2233' },
  'Y2-01': { key: 'eggs', month: '一月主題', scene: null, cine: null, sub: '蛋蛋孵化所 · 驚喜的第一聲', desc: '孵化所裡排滿了神祕的蛋，誰也不知道下一顆會孵出什麼。', glow: '#ffe6a0', accent: '#a8e6ff', ink: '#fffbef', deep: '#2b2318' },
  'Y2-02': { key: 'mashup', month: '二月主題', scene: null, cine: null, sub: '怪奇實驗室 · 混搭獸登場', desc: '動物遇上文具、水果和家電，混出一隻比一隻奇怪的小怪獸。', glow: '#b6ff7a', accent: '#ff8fd1', ink: '#f8fff0', deep: '#18202a' },
  'Y2-03': { key: 'mutant', month: '三月主題', scene: null, cine: null, sub: '變異花園 · 溫室深處', desc: '溫室深處的植物會走路，稀有的那幾株還會變異發光。', glow: '#c6ff8f', accent: '#ff9fd6', ink: '#f6fff0', deep: '#11241a' },
  'Y2-04': { key: 'storm', month: '四月主題', scene: null, cine: null, sub: '雷雨雲層 · 天氣精靈', desc: '雷、雨、彩虹和颱風的精靈在雲層裡賽跑，閃電一亮就換一隻領先。', glow: '#9fd8ff', accent: '#fff07a', ink: '#f1f9ff', deep: '#0e1a2b' },
  'Y2-05': { key: 'gems', month: '五月主題', scene: null, cine: null, sub: '水晶礦坑 · 寶石巨獸', desc: '礦坑最深的地方，水晶獸和寶石龍在發光的礦脈裡睡覺。', glow: '#8ff5ff', accent: '#ff8fe0', ink: '#effeff', deep: '#0c1626' },
  'Y2-06': { key: 'kungfu', month: '六月主題', scene: null, cine: null, sub: '山中道館 · 拳法大會', desc: '螳螂拳、猴拳、鶴拳……道館裡的動物每天練功，等著上擂台。', glow: '#ffcf7a', accent: '#ff6b5a', ink: '#fff7ea', deep: '#2a1410' },
  'Y2-07': { key: 'xsports', month: '七月主題', scene: null, cine: null, sub: '極限公園 · 動物選手村', desc: '滑板、衝浪、籃球，動物選手在極限公園裡比誰最酷。', glow: '#7ff0ff', accent: '#ffe14d', ink: '#effdff', deep: '#0f1f2e' },
  'Y2-08': { key: 'nightmarket', month: '八月主題', scene: null, cine: null, sub: '霓虹夜市 · 小吃攤街', desc: '珍奶、雞排、蚵仔煎變成的小動物，在霓虹燈下的夜市攤位等客人。', glow: '#ff9fd0', accent: '#7ff7ff', ink: '#fff2fa', deep: '#1a0f26' },
  'Y2-09': { key: 'ruins', month: '九月主題', scene: null, cine: null, sub: '古代遺跡 · 石門守衛', desc: '沉睡在遺跡裡的石像守衛，只對解開符文的人睜開眼。', glow: '#ffd98a', accent: '#7fe3c4', ink: '#fff8ea', deep: '#1f1a12' },
  'Y2-10': { key: 'pumpkin', month: '十月主題', scene: null, cine: null, sub: '南瓜派對 · 怪物遊行', desc: '南瓜燈一亮，小怪物們就排隊出來參加今晚的派對。', glow: '#ffb35c', accent: '#b98cff', ink: '#fff5ea', deep: '#1e1020' },
  'Y2-11': { key: 'toybox', month: '十一月主題', scene: null, cine: null, sub: '玩具箱 · 夜裡的大冒險', desc: '大家睡著以後，玩具箱裡的玩具動物就開始牠們的冒險。', glow: '#ffd36e', accent: '#7fc8ff', ink: '#fffaf0', deep: '#1d1a2c' },
  'Y2-12': { key: 'aurora', month: '十二月主題', scene: null, cine: null, sub: '極光雪原 · 冬夜的光帶', desc: '極光在雪原上空流動，北方的動物抬頭看著光帶換顏色。', glow: '#9ffff0', accent: '#c7a6ff', ink: '#f0fffd', deep: '#081a24' }
};

/* 抽卡頁、圖鑑、演出都用這一支拿主題。沒有登記的包(以後新增的)回一個中性主題 */
const CardTheme = {
  of(code) {
    return CARD_THEMES[code] || { key: 'plain', month: '', scene: null, cine: null, sub: '', desc: '', glow: '#f3d27a', accent: '#9fd8ff', ink: '#fff6e2', deep: '#141824' };
  },
  /* 場景圖網址(沒有就空字串) */
  sceneUrl(code) {
    const t = this.of(code);
    if (!t.scene) return '';
    const base = typeof ART_BASE === 'string' ? ART_BASE : 'assets/';
    try { return new URL(base + t.scene, location.href).href; }   // 寫成完整網址:放進 CSS 變數時才不會被當成相對 css/ 資料夾
    catch (e) { return base + t.scene; }
  },
  hasWorld(code) { return !!this.of(code).scene; },
  /* 放在 .cg-app / 浮層上的 CSS 變數 */
  css(code) {
    const t = this.of(code), url = this.sceneUrl(code);
    return `--th-glow:${t.glow};--th-accent:${t.accent};--th-ink:${t.ink};--th-deep:${t.deep}${url ? `;--th-scene:url('${url}')` : ''}`;
  }
};
