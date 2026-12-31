/* 長時間遊玩:連打 N 間房(換層、換區、放招、殺怪、王),每 K 間量一次 → node longplay.mjs <tier> <rooms> [game] */
import { serve, browser, arena } from './lib.mjs'; const [tier, N, game, relics = '1'] = process.argv.slice(2); const b = await browser(); const { port } = await serve({ game: game || undefined });
const p = await arena(b, port, { tier, w: 360, h: 225, settle: 1500 });
await p.evaluate(t => { Storage.prototype.setItem = () => {}; Storage.prototype.getItem = k => k === 'arc-gfx' ? t : null; }, tier);
const fs = [1, 5, 8, 11, 15, 18, 21, 25, 28, 31, 35, 38, 41, 45, 48, 51, 55, 58, 61, 65, 68, 71, 75, 78, 81, 85, 88, 91, 95, 98, 100];
for (let i = 0; i < +N; i++) {
  const r = await p.evaluate(async (i, fs, relics) => {
    const G = ArcGame, P = G.p, f = fs[i % fs.length], newF = 1; let ms = 0, mx = 0, n = 0;
    G.floor = f; G.newMaze(900 + i); G.buildFloor(); if (typeof ArcRegion !== 'undefined') await Promise.race([ArcRegion.load(G.theme.id), new Promise(r => __real(r, 5000))]);
    for (const kind of ['fight', 'shop', 'camp', 'boss']) { const w = G.maze.rooms.find(r => r.kind === kind); if (!w) continue; G.mz.cur = w.id; G.mz.seen.add(w.id); G.room = w; G.clearArena(); G.buildRoom(); G.phase = 'fight'; P.hp = P.maxHp = 9999; P.x = 0; P.z = 4;
      if (kind === 'fight' && relics) { G.relics.length = 0; for (let k = 0; k < 6; k++) try { G.addRelic(ARC_RELICS[(i * 6 + k) % ARC_RELICS.length].id); } catch (e) { window.__e = 'relic ' + e; } }
      if (kind === 'fight') { const ks = Object.keys(ARC_ENEMIES); for (let k = 0; k < 6; k++) G.spawnAt({ x: -6 + k * 2.4, z: -4 }, ks[(i * 6 + k) % ks.length], { elite: k === 2 }); }
      if (kind === 'boss' && G.bossType(f)) try { G.spawnBoss('boss'); } catch (e) { window.__e = 'boss ' + e; }
      const D = G.draw; for (let s = 0; s < 60; s++) { P.hp = P.maxHp; if (s % 9 === 0) try { P.energy = 100; const g = window.__ids || (window.__ids = [...document.querySelectorAll('#none')]); const ks2 = Object.keys(ARC_DECKS), S = ARC_DECKS[ks2[(i + s) % ks2.length]], L = [...S.cards, ...S.combos], d = L[(i * 5 + s / 9) % L.length | 0]; G.castFx(d.fx, { aim: 0, kind: d.cards ? 'combo' : 'card', def: d, cards: d.cards || [d.id] }); } catch (e) { window.__e = 'cast ' + e; } if (s === 42) G.enemies.slice().forEach(e => { try { G.kill(e); } catch (x) { window.__e = 'kill ' + x; } }); G.draw = s % 5 ? () => {} : D; const a = __pnow(); __step(50); const d = __pnow() - a; ms += d; mx = Math.max(mx, d); n++; } G.draw = D; G.phase = 'explore'; }
    const I = G.renderer.info; let ob = 0; G.scene.traverse(() => ob++); if (window.gc) gc();
    return { f, geo: I.memory.geometries, tex: I.memory.textures, prog: I.programs.length, ob, heap: +(performance.memory.usedJSHeapSize / 1048576).toFixed(1), ms: +(ms / n).toFixed(1), mx: Math.round(mx), foes: G.enemies.length, rel: G.relics.length, dom: document.getElementsByTagName('*').length, timers: __V.timers.length, raf: __V.rafs.length, e: window.__e || '' };
  }, i, fs, relics === '1');
  if (i % 5 === 4 || i < 2) console.log(i + 1, JSON.stringify(r));
}
console.log([...new Set(p.errs.filter(e => !/404|GPU stall|WebGL|Failed to load/.test(e)))].slice(0, 8).join('\n')); await b.close(); process.exit(0);
