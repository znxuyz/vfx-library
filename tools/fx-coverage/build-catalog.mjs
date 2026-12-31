/* 秘儀地城 · 特效總表(特效庫 arena/fx-catalog.json)產生器與覆蓋率檢查
   ────────────────────────────────────────────
   node build-catalog.mjs --root /tmp/fxgame --trace trace.json [--trace more.json] [--check]
   · 從遊戲資料列出「應該要有」的每一項(每招、每種怪的每個動作、每個精英詞綴、每隻 Boss 的每一招、
     每件遺物的取得與每個發動時機、每種狀態、命中回饋、地形環境、流派機制與覺醒),
     再對照覆蓋率檢查(coverage.mjs)實際跑出來的特效足跡。
   · 一項 = 一個擁有者的一種演出,不是共用零件(V.emit、X.p 這種最底層的零件不算項目)。
   · 舊版有沒有特效:足跡裡這一項有叫到畫特效的入口 = 有;沒有 = 「原版無專屬特效」(不捏造)。
   · 已經寫好、人工整理過的欄位(視覺設計說明、版本紀錄)會保留,不會被蓋掉。
   · --check:只檢查不寫檔。足跡裡出現、總表裡沒有的情境 = 未登記特效 → 列出來、結束碼 1。 */
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
const argv = process.argv;
const arg = (k, d) => { const i = argv.indexOf('--' + k); return i > 0 ? argv[i + 1] : d; };
const args = k => argv.map((a, i) => a === '--' + k ? argv[i + 1] : null).filter(Boolean);
const root = arg('root', '/tmp/fxgame');
const HERE = new URL('.', import.meta.url).pathname;
const OUT = arg('out', HERE + '../../arena/fx-catalog.json');
const CHECK = argv.includes('--check');

/* ── 遊戲資料 ── */
const { bootArcade } = await import(root + '/tests/arcade-vm.mjs');
const { run, loadErr } = bootArcade();
if (loadErr.length) { console.error(loadErr); process.exit(1); }
const D = JSON.parse(run(`JSON.stringify((() => {
  const K = ArcBossKit, out = { schools: ARC_SCHOOLS.map(s => ({ id: s.id, name: s.name })), foes: {}, bosses: {}, aff: ARC_AFFIXES, relics: [], wake: [] };
  Object.keys(ARC_ENEMIES).forEach(k => { const e = ARC_ENEMIES[k]; out.foes[k] = { name: e.name, ai: e.ai, from: ARC_ENEMY_FROM[k] || 1, eliteOnly: !!e.eliteOnly, ranged: !!e.bullet, bullet: e.bullet ? e.bullet.kind : null, weak: e.weak, resist: e.resist }; });
  const floors = {}; for (let f = 1; f <= 100; f++) { try { if (ArcGame.floorKind(f) === 'normal') continue; const t = ArcGame.bossType(f); (floors[t] = floors[t] || []).push(f); } catch (e) {} }
  Object.keys(ARC_BOSSES).forEach(k => { const b = ARC_BOSSES[k];
    const moves = new Set(); for (let t = 0; t < 5; t++) for (const ph of [1, 2, 3]) { try { (K.patternOf({ type: k, kit: { tier: t }, phase: ph }) || []).forEach(m => { if (typeof m === 'string') moves.add(m); }); } catch (e) {} }
    out.bosses[k] = { name: b.name, phases: b.phases || 1, gate: !!b.gate, mini: !!b.mini, ult: (K.ULT[k] || {}).name || '', restName: (K.ULT[k] || {}).restName || '破綻', floors: floors[k] || [], moves: [...moves], titles: K.TITLES[k] || [] }; });
  ARC_RELICS.forEach(r => out.relics.push({ id: r.id, name: r.name, pool: r.pool, rarity: r.rarity, up: !!r.up, peak: r.peak || 0, icon: r.icon, text: r.text || (r.up && ArcGame.relicText ? [1, 2, 3].map(l => { try { return ArcGame.relicText(r, l); } catch (e) { return ''; } }).filter((x, i, a) => x && a.indexOf(x) === i).join(' / ') : r.texts ? r.texts.join(' / ') : ''), hooks: Object.keys(ArcRelicFx[r.id] || {}) }));
  (ARC_SCHOOL_TALENTS || []).forEach(t => out.wake.push({ id: t.id, school: t.school, tier: t.tier, name: t.name, text: t.text }));
  return out;
})())`));
const SK = JSON.parse(readFileSync(HERE + '../../arena/skills.json', 'utf8'));
/* 特效 3.1:每件遺物自己的設計說明(04w5 起的檔案裡 D('id', { z: '…' })) */
const SIGZ = {}, SIGF = {};
for (const f of readdirSync(HERE + '../../live/arcade').filter(f => /^04w[5-9A-Z][a-z]?-.*\.js$/.test(f))) {
  const t = readFileSync(HERE + '../../live/arcade/' + f, 'utf8');
  for (const m of t.matchAll(/\n  D\('([A-Za-z0-9_]+)', \{\n    z: '([^']+)'/g)) { SIGZ[m[1]] = m[2]; SIGF[m[1]] = f; }
}
const SIMN = existsSync(HERE + '../../arena/audit/relic/sim-new.json') ? JSON.parse(readFileSync(HERE + '../../arena/audit/relic/sim-new.json', 'utf8')) : null;

/* ── 足跡 ── */
const traces = args('trace').map(f => JSON.parse(readFileSync(f, 'utf8')));
const LOG = {}, SRC = {}, ORPH = {};
for (const t of traces) {
  for (const [c, m] of Object.entries(t.log || {})) { const o = LOG[c] || (LOG[c] = {}); for (const [p, n] of Object.entries(m)) o[p] = (o[p] || 0) + n; }
  for (const [c, m] of Object.entries(t.src || {})) { const o = SRC[c] || (SRC[c] = {}); Object.assign(o, m); }
  if (!t.cases) for (const [c, m] of Object.entries(t.orphans || {})) if (c !== '?') ORPH[c] = m;  // '?' = 檢查腳本自己直接叫的(呼叫堆疊裡沒有遊戲的檔案),不是遊戲裡的特效
}
/* 04s 每一格畫在怪身上的那幾種(衝鋒煙塵、蓄力紅光、霜翼蝠冰晶):登記成「怪物隨身效果」;危險區邊緣的火星算在地面危險 */
for (const w of Object.keys(ORPH)) { const m = /^04s-vfx-foes\.js:(\d+)$/.exec(w); if (!m) continue; const c = +m[1] > 400 ? 'foe.body' : 'env.hazard'; const o = LOG[c] || (LOG[c] = {}); for (const [p, n] of Object.entries(ORPH[w])) o[p] = (o[p] || 0) + n; delete ORPH[w]; }
delete LOG['foe.bullet.shot'];   // 檢查劇本自己丟的測試子彈
/* 新版:有登記(ArcFx3.def)而且覆蓋率檢查真的播到(fx3log)才算 */
const FX3DEF = new Set(traces.flatMap(t => t.fx3ids || []));
const FX3 = new Set(traces.flatMap(t => Object.keys(t.fx3 || {})).filter(id => FX3DEF.has(id)));

/* ── 中文 ── */
const CAT = {
  rune: '盧恩符文', tarot: '塔羅牌', iching: '易經八卦', astro: '西洋占星', ganzhi: '天干地支', alchemy: '煉金術',
  passive: '流派被動及覺醒', foe: '普通敵人', elite: '精英敵人', boss: 'Boss 技能', relicGen: '通用遺物', relicSch: '流派專屬遺物',
  status: '戰鬥狀態', summon: '召喚物', hit: '命中及戰鬥回饋', env: '地形與環境特效', chain: '特殊連鎖及組合效果'
};
const ACT = { spawn: '出場', tele: '蓄力預警', lunge: '衝鋒', shot: '遠程攻擊', blast: '爆炸', hazard: '地面危險', beam: '光束', bolt: '雷擊',
  shock: '衝擊波', arc: '弧光斬', root: '束縛', spike: '地刺', ability: '專屬能力', attack: '普通攻擊', hit: '受擊', death: '死亡消散',
  ult: '必殺技判定', ultCharge: '必殺技蓄力', ultRelease: '必殺技放出', rest: '破綻', phase: '階段轉換', aff: '相性輪換', on: '詞綴生效' };
const RANK = { foe: '精緻 · 清楚', elite: '史詩級', boss: '傳說級', bossHi: '典藏級', boss100: '神話級', relic1: '精緻', relic2: '精緻', relic3: '專屬造型', relic4: '典藏級' };
const SCH = Object.fromEntries(D.schools.map(s => [s.id, s.name]));
const RAR = { 1: '銅', 2: '銀', 3: '金', 4: '幻彩' };
const STZ = { slow: '減速', stun: '暈眩', wet: '潮濕', weaken: '虛弱', vuln: '易傷', freeze: '冰凍', turn: '倒戈(魅惑)', charm: '魅惑發呆', blind: '致盲',
  break: '擊破', heal: '治療', shield: '護盾', knock: '擊退', interrupt: '打斷', 'dot.burn': '燃燒', 'dot.poison': '中毒', 'dot.bleed': '流血', 'dot.corrode': '腐蝕', dot: '持續傷害跳字' };
const floorsTxt = a => !a || !a.length ? '' : a.length > 6 ? a[0] + '~' + a[a.length - 1] + ' 層(' + a.length + ' 層)' : a.join('、') + ' 層';

/* 修改前的樣子:0.86.2 正式版(還沒有特效 3.0)跑出來的足跡,舊版有沒有專屬特效以這份為準 */
const BASE = (() => { try { return JSON.parse(readFileSync(new URL('./baseline-0.86.json', import.meta.url), 'utf8')).items; } catch (e) { return {}; } })();
/* AI 自評(七項,滿分 100):無頭算圖看過、程式檢查過;沒有真機、沒有瀏覽器,不算驗收 */
const SCORE = {
  foe: [15, 12, 15, 12, 8, 9, 9], elite: [16, 13, 16, 12, 8, 9, 9], boss: [16, 13, 17, 13, 8, 8, 8],
  relicGen: [15, 13, 16, 12, 9, 9, 9], relicSch: [15, 13, 16, 12, 9, 9, 9], status: [15, 13, 14, 12, 8, 9, 9],
  hit: [15, 12, 14, 12, 7, 9, 9], env: [15, 12, 14, 12, 7, 9, 9], summon: [15, 12, 14, 12, 7, 9, 9], passive: [15, 12, 14, 12, 8, 9, 9], chain: [15, 12, 14, 12, 8, 9, 9]
};
const SCOREK = ['模型與造型合理性', '技能名稱與涵義符合度', '視覺美術精緻度', '動畫與演出流暢度', '獨特性及辨識度', '戰鬥資訊可讀性', '效能與穩定性'];
const WHY = {
  'hit.card': '每一招的命中是那一招自己的特效(227 招,典藏版),這一項只是共用的底', 'hit.other': '共用的命中底(引擎原本的)', 'hit.relic': '遺物打中怪:04r 的遺物樣式 + 3.0 遺物徽章',
  'env.warm': '預熱放在畫面外,玩家看不到,不需要新版', 'school.split': '塔羅分段是每一段的傷害跳字;特效在「塔羅 · 多段」', 'school.iching.yao': '原本的陰陽爻標記保留;成卦在「易經 · 成卦爆炸」', 'school.iching.pass': '原本的爻氣流轉保留;覺醒「卦象擴散」有新版', 'talent.onKill': '擊殺回血用「治療」的新版特效', 'talent.shieldBurst': '原本的衝擊波保留', 'status.dot': '持續傷害跳字是介面文字,特效在 燃燒 / 中毒 / 流血 / 腐蝕 四項'
};
/* 特效 3.2:每一項都在真的瀏覽器裡播過、看過圖(tools 外的檢查,清單在 eyes.json);不需要演出的寫明原因 */
const EYES = new Set((() => { try { return JSON.parse(readFileSync(new URL('./eyes.json', import.meta.url), 'utf8')); } catch (e) { return []; } })());
const NA = (() => { try { return JSON.parse(readFileSync(new URL('./na.json', import.meta.url), 'utf8')); } catch (e) { return {}; } })();
const PERF = (() => { try { return JSON.parse(readFileSync(new URL('./perf.json', import.meta.url), 'utf8')); } catch (e) { return {}; } })();
const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : { items: [] };
const OLD = Object.fromEntries((old.items || []).map(x => [x.id, x]));
const items = [], byId = {};
const add = (o) => {
  if (byId[o.id]) return byId[o.id];
  const tr = o.trace || [o.id];
  const prims = {}; const src = {};
  tr.forEach(c => { Object.entries(LOG[c] || {}).forEach(([p, n]) => prims[p] = (prims[p] || 0) + n); Object.assign(src, SRC[c] || {}); });
  const it = Object.assign({ design: '', hist: [] }, o, {
    trace: tr, prims, src: Object.keys(src).slice(0, 6),
    old: BASE[o.id] ? BASE[o.id].old : FX3.has(o.id) ? 'none' : Object.keys(prims).length ? 'has' : 'none',
    oldPrims: BASE[o.id] ? BASE[o.id].prims : null,
    fx3: FX3.has(o.id) || (FX3DEF.has(o.id) && (EYES.has(o.id) || !!(OLD[o.id] && OLD[o.id].fx3))), fx3def: FX3DEF.has(o.id)
  });
  it.ai = /^(rune|tarot|iching|astro|ganzhi|alchemy)$/.test(o.cat) ? { status: 'leg', check: '技能特效 2.0 典藏版(3.68.0 上線、227 招逐招驗收過);這一輪沒有改' } : it.fx3 ? { status: 'up', check: '覆蓋率檢查播到新版、0 錯誤;無頭算圖出圖檢查' } : it.fx3def ? { status: 'unseen', check: '新版已經接上,但覆蓋率檢查這一輪沒有觸發到(機率、條件或這件遺物這一下沒有看得到的變化);在試招台可以強制播' } : { status: 'todo', check: WHY[o.id] || '還沒有新版' };
  if (it.fx3 && SCORE[o.cat]) { const v = SCORE[o.cat]; it.score = { by: 'AI 自評', total: v.reduce((x, y) => x + y, 0), parts: Object.fromEntries(SCOREK.map((k, i) => [k, v[i]])), note: '無頭算圖看過、程式檢查過;沒有真機、沒有瀏覽器試過,不算驗收' }; }
  if (it.fx3 && !(it.hist || []).some(h => h.ver === '0.90.0')) it.hist = (it.hist || []).concat([{ ver: '0.90.0', date: '2026-12-30', what: '特效 3.0 第一版' }]);
  /* 遺物 3.1:專屬設計說明、版本紀錄、獨特性用算圖比對的結果打分 */
  if (/^relic\./.test(o.id) && SIGZ[o.owner]) {
    it.design = SIGZ[o.owner]; it.sig = SIGF[o.owner];
    const sv = { '04w5': '0.91.0', '04w6': '0.92.0', '04w7': '0.93.0', '04w8': '0.94.0', '04w9': '0.95.0', '04wA': '0.96.0', '04wB': '0.97.0' }[it.sig.slice(0, 4)] || '0.91.0';
    if (!(it.hist || []).some(h => h.ver === sv)) it.hist = (it.hist || []).concat([{ ver: sv, date: '2026-12-30', what: '每件遺物專屬特效(核心造型、觸發演出、子彈與環繞物換成這件遺物自己的)' }]);
    const nn = SIMN && SIMN.nearest && SIMN.nearest[o.owner];
    if (it.score && nn) { const u = nn.sim < 0.7 ? 10 : nn.sim < 0.8 ? 9 : nn.sim < 0.9 ? 7 : 4; it.score.parts['獨特性及辨識度'] = u; it.score.total = Object.values(it.score.parts).reduce((x, y) => x + y, 0); it.score.note += ';獨特性依算圖比對:最像的是 ' + nn.id + '(' + Math.round(nn.sim * 100) + '%)'; }
    if (it.fx3) it.ai = { status: 'up', check: '覆蓋率檢查播到新版(專屬特效 3.1)、0 錯誤;無頭算圖看過模型與演出;遺物相似度比較' + (nn ? '最像 ' + nn.id + ' ' + Math.round(nn.sim * 100) + '%' : '') };
  }
  const p = OLD[o.id];
  if (p) { ['design', 'hist', 'perf'].forEach(k => { if (p[k] != null && (it[k] == null || it[k] === '' || (Array.isArray(it[k]) && !it[k].length))) it[k] = p[k]; }); }
  if (o.id === 'env.door' || o.id === 'env.floor') { it.ai = { status: 'up', check: '3.88.0 場地升級:十個地區各一套門、牆、柱子、擺設、地板圖騰與燈光(js/arcade/03h-room-region.js);真的瀏覽器裡十區三種畫質都看過' }; it.fx3 = true; it.scene = true; it.old = 'has'; it.hist = [{ ver: '1.0.0', date: '2026-12-31', what: '十個地區各一套外觀(以前共用同一套只換顏色)' }]; it.design = o.id === 'env.door' ? '哥德尖拱、冰拱、惡魔熔爐門、尖牙門、大扇貝門、齒輪門、樹根菇門、羽翼天門、星盤門、光環門' : '每一區自己的走道(石板、冰面、鐵板、地毯、馬賽克、木棧道)、中間的大圖騰和牆腳;壁燈的光先算好,不多花負擔'; }
  if (o.id === 'foe.body') { it.fx3 = true; it.ai = { status: 'up', check: '沿用上線中的版本,這一輪只補登記和量效能,沒有重做' }; }
  if (NA[o.id]) it.ai = { status: 'na', check: NA[o.id] };
  else if (EYES.has(o.id)) { it.ai.check += ';2026-12-31 在真的瀏覽器(雲端軟體算圖)裡把條件做出來、播過看過圖'; if (it.fx3 && !(it.hist || []).some(h => h.ver === '1.0.0')) it.hist = (it.hist || []).concat([{ ver: '1.0.0', date: '2026-12-31', what: '條件真的做出來播過、看過圖,有問題的修掉' }]); }
  if (PERF[o.id]) it.perf = PERF[o.id];
  items.push(it); byId[it.id] = it; return it;
};

/* 1~6. 技能 227 招:足跡的 skill.<牌 id 或 fx> 都算回這一招 */
const fxCount = {}; SK.forEach(s => fxCount[s.fx] = (fxCount[s.fx] || 0) + 1);
const EXTRA = { kenaz: ['skill.kenazMini'], lovers: ['skill.loversMini'] };
for (const s of SK) add({ id: 'skill.' + s.id, cat: s.s, zh: s.name, owner: s.id, kind: { card: '單卡', combo: '組合技', ult: '大招' }[s.kind] || s.kind,
  trigger: '出牌', floors: '全部', rank: s.kind === 'ult' ? '典藏級' : '典藏級', effect: s.cur || '', design: s.art || '', school: s.s,
  play: { mode: 'skill', s: s.s, id: s.id }, trace: ['skill.' + s.id].concat(fxCount[s.fx] === 1 ? ['skill.' + s.fx] : []).concat(EXTRA[s.id] || []) });

/* 7. 流派被動、機制與覺醒 */
const MECH = [
  ['status.break', 'passive', '韌性擊破(全派)', '韌性條被削光:怪暈眩、受傷增加', '全派'],
  ['school.rune.superBreak', 'passive', '盧恩 · 超擊破', '已擊破的怪再被盧恩打到:金色 X 裂痕 + 真實傷害', 'rune'],
  ['school.tarot.multi', 'passive', '塔羅 · 多段與命運', '每次出牌隨機段數;爆擊 = 多一段', 'tarot'],
  ['school.split', 'passive', '塔羅 · 分段傷害', '一招的傷害拆成好幾段打出', 'tarot'],
  ['school.iching.yao', 'passive', '易經 · 陰陽爻記在怪身上', '打中怪記一陰或一陽(7 秒)', 'iching'],
  ['school.iching.hex', 'passive', '易經 · 成卦爆炸', '一隻怪湊滿陰陽爆開', 'iching'],
  ['school.iching.pass', 'passive', '易經 · 爻氣流轉', '怪先倒下,爻流到旁邊的怪', 'iching'],
  ['school.astro.heat', 'passive', '占星 · 熱度與追加攻擊', '出牌累積熱度,40 起追加攻擊、滿了超新星', 'astro'],
  ['school.ganzhi.chain', 'passive', '干支 · 五行相生連擊', '照相生順序出牌連擊加成;接錯掉一半', 'ganzhi'],
  ['school.alchemy.detonate', 'passive', '煉金 · 疊層引爆與傳染', '持續傷害疊層,引爆一次打完並傳染', 'alchemy'],
  ['talent.onKill', 'passive', '天賦 · 擊殺觸發', '天賦樹的擊殺效果', '全派'],
  ['talent.shieldBurst', 'passive', '天賦 · 護盾破裂反擊', '護盾被打破時爆一圈', '全派']
];
for (const [id, cat, zh, eff, sc] of MECH) add({ id, cat, zh, owner: sc, trigger: eff, floors: '全部', rank: '典藏級', effect: eff, play: { mode: 'school', id, s: sc === '全派' ? 'rune' : sc } });
for (const w of D.wake) add({ id: 'wake.' + w.id, cat: 'passive', zh: SCH[w.school] + ' · 覺醒「' + w.name + '」', owner: w.school, trigger: '流派覺醒解鎖後一直生效', floors: '總通關層數夠了才解鎖',
  rank: '典藏級', effect: w.text, play: { mode: 'school', id: 'wake.' + w.id, s: w.school }, trace: ['wake.' + w.id] });
add({ id: 'wake.room', cat: 'passive', zh: '流派覺醒 · 進房間亮流派印', owner: '全派', trigger: '點了覺醒、進戰鬥房', floors: '全部', rank: '典藏級', effect: '幾階覺醒就幾顆覺醒星', play: { mode: 'school', id: 'wake.room', s: 'rune' }, trace: ['wake.room'] });
Object.keys(LOG).filter(c => /^school\.[a-z]+\.(tick|zone)$/.test(c)).forEach(c => add({ id: c, cat: 'passive', zh: SCH[c.split('.')[1]] + ' · 流派每格效果', owner: c.split('.')[1], trigger: '戰鬥中每一格', rank: '典藏級', play: { mode: 'school', id: c, s: c.split('.')[1] } }));

/* 8. 普通敵人 / 9. 精英敵人 */
const foeActs = k => {
  const seen = Object.keys(LOG).filter(c => c.startsWith('foe.' + k + '.')).map(c => c.split('.')[2]);
  const want = new Set(['spawn', 'death', 'hit'].concat(D.foes[k].ranged ? ['shot'] : ['attack']).concat(seen));
  /* 近身打人這種看運氣才跑到的:上一版登記過就留著 */
  Object.keys(OLD).forEach(id => { const m = id.split('.'); if (m[0] === 'foe' && m[1] === k) want.add(m[2]); });
  return [...want];
};
add({ id: 'foe.body', cat: 'foe', zh: '怪物隨身的效果(衝鋒煙塵、蓄力紅光、霜翼蝠冰晶)', owner: 'body', trigger: '怪在衝鋒、蓄力、飛行時每一格', floors: '全部', rank: RANK.foe, effect: '看得出怪正在蓄力或衝過來', play: { mode: 'foe', kind: 'brute', act: 'tele' } });
for (const [k, f] of Object.entries(D.foes)) {
  for (const a of foeActs(k)) {
    const cat = f.eliteOnly ? 'elite' : 'foe';
    const tr = a === 'hit' ? ['foe.' + k + '.hit'] : a === 'spawn' ? ['foe.' + k + '.spawn', 'elite.' + k + '.spawn', 'foe.appear'] : ['foe.' + k + '.' + a];
    add({ id: 'foe.' + k + '.' + a, cat, zh: f.name + ' · ' + (ACT[a] || a), owner: k, ownerZh: f.name, action: a, trigger: (ACT[a] || a), floors: f.from + ' 層起' + (f.eliteOnly ? '(只以精英出現)' : ''),
      rank: cat === 'elite' ? RANK.elite : RANK.foe, effect: '弱點 ' + (f.weak || []).join('、') + ';抗性 ' + (f.resist || []).join('、'), play: { mode: 'foe', kind: k, act: a, elite: f.eliteOnly }, trace: tr });
  }
}
add({ id: 'elite.spawn', cat: 'elite', zh: '精英出場', owner: 'elite', trigger: '精英怪生成', floors: '全部', rank: RANK.elite, effect: '金色預告圈', play: { mode: 'elite', aff: null, act: 'spawn' }, trace: ['elite.spawn'].concat(Object.keys(LOG).filter(c => /^elite\.[a-z]+\.spawn$/.test(c))) });
add({ id: 'elite.slam', cat: 'elite', zh: '精英共用技能 · 蓄力砸地', owner: 'elite', trigger: '靠近時紅圈蓄力 1.2 秒後砸下', floors: '全部', rank: RANK.elite, effect: '範圍傷害,蓄力中被擊破就取消', play: { mode: 'elite', aff: null, act: 'slam' } });
add({ id: 'elite.death', cat: 'elite', zh: '精英死亡演出', owner: 'elite', trigger: '精英倒下', floors: '全部', rank: RANK.elite, play: { mode: 'elite', aff: null, act: 'death' } });
for (const [a, x] of Object.entries(D.aff)) add({ id: 'elite.' + a, cat: 'elite', zh: '精英詞綴 · ' + x.name, owner: a, trigger: x.text, floors: x.deep ? '41 層起' : '全部', rank: RANK.elite, effect: x.text, play: { mode: 'elite', aff: a, act: 'tick' }, trace: ['elite.' + a, 'elite.' + a + '.on'].concat(a === 'reflect' ? ['hit.card.shot', 'hit.crit.shot', 'hit.other.shot'] : []) });

/* 10. Boss */
for (const [k, b] of Object.entries(D.bosses)) {
  const hi = b.gate || ['whale', 'clockmaster', 'mushqueen', 'drumbeast', 'owlsage', 'prismdragon'].includes(k);
  const rank = k === 'chaostrue' ? RANK.boss100 : hi ? RANK.bossHi : RANK.boss;
  const fl = floorsTxt(b.floors);
  const B = (a, zh, o) => add(Object.assign({ id: 'boss.' + k + '.' + a, cat: 'boss', zh: b.name + ' · ' + zh, owner: k, ownerZh: b.name, action: a, floors: fl, rank, play: { mode: 'boss', type: k, act: a, f: b.floors[0] } }, o || {}));
  B('spawn', '登場', { trigger: '進 Boss 房' });
  const seen = Object.keys(LOG).filter(c => c.startsWith('boss.' + k + '.') && !/\.move\./.test(c)).map(c => c.split('.')[2]);
  for (const a of seen) if (!['spawn', 'death', 'ult', 'ultCharge', 'ultRelease', 'rest', 'phase', 'aff'].includes(a)) B(a, ACT[a] || a, { trigger: '一般招式(' + (ACT[a] || a) + ')' });
  for (const m of b.moves) B('move.' + m, '特殊招「' + m + '」', { trigger: '節奏輪到這一招' });
  B('ultCharge', '必殺技「' + b.ult + '」蓄力', { trigger: '血量到門檻,蓄力中可被擊破打斷' });
  B('ultRelease', '必殺技「' + b.ult + '」放出', { trigger: '蓄力完成', trace: ['boss.' + k + '.ultRelease', 'boss.' + k + '.ult'] });
  B('rest', b.restName + '(破綻)', { trigger: '必殺技放完或被打斷,受傷 ×1.3' });
  if (b.phases > 1) B('phase', '階段轉換', { trigger: '每 ' + (b.phases === 3 ? '1/3' : '一半') + ' 生命換一階' });
  if (k === 'chaostrue') B('aff', '相性輪換', { trigger: '每 20 秒換怕誰、抗誰' });
  B('death', '擊敗演出', { trigger: '打倒' });
}

/* 11~12. 遺物:取得、每個發動時機、最高階 */
const HOOKZ = { onCast: '施法時', preCast: '施法前', onHit: '命中時', onKill: '擊殺時', onHurt: '受傷時', tick: '持續生效', onRoom: '進房間', onDash: '衝刺時', onDodge: '閃避時',
  onShieldBreak: '護盾破裂', onShieldAbsorb: '護盾吸收', onLethal: '致命傷害', onFew: '剩下少量敵人', onGold: '撿到金幣', onGoldDrop: '掉金幣', onPickup: '撿東西', onZone: '地形出現', onZoneEnd: '地形結束',
  onBreak: '擊破時', onSuper: '超擊破時', onAoe: '範圍命中', onCC: '控場時', onKnock: '擊退時', onShoot: '射出子彈', onDraw: '抽牌時', later: '延遲觸發', get: '取得' };
for (const r of D.relics) {
  const cat = r.pool === 'gen' ? 'relicGen' : 'relicSch';
  const rank = RANK['relic' + Math.min(4, r.rarity || 1)];
  const own = (r.pool === 'gen' ? '通用' : SCH[r.pool]) + (r.up ? ' · 可升級 I~III' + (r.peak ? '(III 階' + RAR[r.peak] + ')' : '') : ' · ' + (RAR[r.rarity] || '銅'));
  const R = (a, zh, o) => add(Object.assign({ id: 'relic.' + r.id + '.' + a, cat, zh: r.icon + ' ' + r.name + ' · ' + zh, owner: r.id, ownerZh: r.name, action: a, floors: '全部', rank, rarity: r.rarity, pool: r.pool, effect: r.text, trigger: own,
    play: { mode: 'relic', id: r.id, act: a } }, o || {}));
  R('get', '取得 / 裝備');
  const hooks = new Set(r.hooks.filter(h => HOOKZ[h]));
  Object.keys(LOG).filter(c => c.startsWith('relic.' + r.id + '.')).forEach(c => hooks.add(c.split('.')[2]));
  hooks.delete('get'); if (r.id === 'shadowCloak') hooks.delete('leave');   // leave 是它自己的內部函式,算在衝刺、閃避裡
  for (const h of hooks) R(h, (HOOKZ[h] || h) + '發動', { trigger: own + ';' + (HOOKZ[h] || h) });
  if (r.up) R('peak', '升到 III 階的專屬演出', { trigger: own + ';最高強化階段', trace: [] });
  /* 不在遺物掛勾裡、從戰鬥程式直接發動的(例:獅牙、天秤) */
  /* 特效 3.1 起每一件都有「直接放」:不等觸發條件,直接放這件遺物的核心演出(遺物相似度比較、驗收用) */
  R('direct', r.hooks.filter(h => h !== 'init').length ? '核心演出(直接放)' : '被動加成發動(直接放)', { trigger: own + ';特效庫直接放,不等條件' });
}
add({ id: 'chain.relics', cat: 'chain', zh: '多件遺物同時發動', owner: 'relic', trigger: '同一下觸發兩件以上遺物', floors: '全部', rank: '典藏級', play: { mode: 'chain', id: 'relics' }, trace: ['chain.relics'] });

/* 13. 戰鬥狀態 */
for (const [k, zh] of Object.entries(STZ)) if (k !== 'break') add({ id: 'status.' + k, cat: 'status', zh, owner: k, trigger: '掛上狀態', floors: '全部', rank: '精緻 · 清楚', play: { mode: 'status', k } });
add({ id: 'status.toughRecover', cat: 'status', zh: '韌性恢復', owner: 'tough', trigger: '擊破時間結束,韌性條回滿', floors: '全部', rank: '精緻 · 清楚', play: { mode: 'status', k: 'toughRecover' } });
add({ id: 'status.invuln', cat: 'status', zh: '無敵', owner: 'invuln', trigger: '破曉生命石、大招餘威等', floors: '全部', rank: '精緻 · 清楚', play: { mode: 'status', k: 'invuln' } });
add({ id: 'status.lifesteal', cat: 'status', zh: '吸血', owner: 'leech', trigger: '吸血效果回血', floors: '全部', rank: '精緻 · 清楚', play: { mode: 'status', k: 'lifesteal' } });

/* 14. 召喚物 */
[['summon.decoy', '分身 / 誘餌'], ['summon.orbit', '環繞物'], ['summon.ally', '同伴(小水獺)']].forEach(([id, zh]) => add({ id, cat: 'summon', zh, owner: id.split('.')[1], trigger: '招式或事件召喚', floors: '全部', rank: '典藏級', play: { mode: 'summon', id } }));

/* 15. 命中及戰鬥回饋 */
[['hit.card', '技能命中(通用)'], ['hit.crit', '爆擊命中'], ['hit.relic', '遺物命中'], ['hit.other', '其他命中'], ['hit.player', '主角受傷'], ['hit.dash', '衝刺'], ['hit.dodge', '閃避'], ['hit.block', '格擋 / 護盾吸收']]
  .forEach(([id, zh]) => add({ id, cat: 'hit', zh, owner: id.split('.')[1], trigger: zh, floors: '全部', rank: '精緻 · 清楚', play: { mode: 'hit', id } }));

/* 16. 地形與環境 */
[['env.room', '進房間的傳送光'], ['env.door', '門與門框'], ['env.portal', '傳送門(下一層)'], ['env.floor', '地板與場景光'], ['env.hazard', '地面危險區域(通用)'], ['env.trial', '試煉(深層事件)'], ['env.gold', '金幣掉落'], ['env.heart', '愛心掉落'], ['env.pickup', '撿東西']]
  .forEach(([id, zh]) => add({ id, cat: 'env', zh, owner: id.split('.')[1], trigger: zh, floors: '全部', rank: '精緻 · 清楚', play: { mode: 'env', id } }));
add({ id: 'env.warm', cat: 'env', zh: '特效預熱(畫面外,看不到)', owner: 'warm', trigger: '進地下城時先在畫面外放一次常用特效,讓第一次出招不會卡', floors: '全部', rank: '—', play: { mode: 'env', id: 'env.room' } });

/* 足跡裡有、上面沒列到的 → 未登記 */
const known = new Set(items.flatMap(i => i.trace)); known.add('relic.shadowCloak.leave');
const missing = Object.keys(LOG).filter(c => !known.has(c)).sort();
const orphanList = Object.entries(ORPH).map(([w, m]) => ({ where: w, prims: m }));
const sum = {};
for (const it of items) { const s = sum[it.cat] || (sum[it.cat] = { n: 0, old: 0, fx3: 0 }); s.n++; if (it.old === 'has') s.old++; if (it.fx3) s.fx3++; }
const relics = D.relics.map(r => ({ id: r.id, name: r.name, icon: r.icon, pool: r.pool, rarity: r.rarity, up: r.up, text: r.text, hooks: r.hooks.filter(h => h !== 'init' && HOOKZ[h]), design: SIGZ[r.id] || '', sig: !!SIGZ[r.id] }));
const cat = { ver: arg('ver', '0.91.0'), updated: new Date().toISOString().slice(0, 10), cats: CAT, act: ACT, total: items.length, sum, missing, orphans: orphanList, relics, items };
console.log('項目', items.length, '未登記情境', missing.length, '沒有情境的特效', orphanList.length);
if (missing.length) console.log('  未登記:', missing.slice(0, 40).join(' '));
if (orphanList.length) console.log('  沒有情境:', orphanList.slice(0, 20).map(o => o.where).join(' '));
Object.entries(sum).forEach(([k, s]) => console.log('  ' + CAT[k], s.n, '舊版有特效', s.old, '新版', s.fx3));
if (CHECK) process.exit(missing.length || orphanList.length ? 1 : 0);
writeFileSync(OUT, JSON.stringify(cat));
