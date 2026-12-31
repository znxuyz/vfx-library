/* 特效庫 · 場地對照(scene.html 裡的每一格):真的地下城,只留場地和主角
   scene.html 用 postMessage 說:{ scene: { f 第幾層, room 房間種類, tier 畫質, old 以前的樣子, x, z 主角站哪裡 } } */
(function () {
  const G = ArcGame, S = window.ArcSceneView = { now: {} }, Q = new URLSearchParams(location.search);
  const has = typeof ArcRegion !== 'undefined';
  G.checkDoors = () => { }; if (window.ArcFxPlay) { ArcFxPlay.stop(); ArcFxPlay.clear(); }
  document.getElementById('hud').style.display = 'none'; document.body.classList.add('lab');
  S.apply = async o => {
    const n = S.now, a = Object.assign({}, n, o), re = a.f !== n.f || a.old !== n.old || a.tier !== n.tier, ro = re || a.room !== n.room; S.now = a;
    if (has) ArcRegion.off = !!a.old;
    if (a.tier !== n.tier) { ArcRoomDecor.tier = () => a.tier; try { ArcVfx.setTier(a.tier); } catch (e) { } if (a.old && a.tier === 'high') await ArcRoomDecor.loadKit(); }
    if (re) {
      G.floor = a.f; let i = 0; do { G.newMaze(1234 + a.f + i * 17); } while (++i < 60 && !(G.maze.rooms.filter(r => r.kind === 'fight')[1].links.n != null));
      const im = G.floorImg(G.region(a.f) + 1); if (im && !im.complete) await new Promise(r => { im.onload = im.onerror = r; setTimeout(r, 6000); });
      if (S.now !== a) return;
      G.buildFloor(); if (has && !a.old) { await ArcRegion.load(G.theme.id); await ArcRegion.load('common'); } if (S.now !== a) return;
    }
    if (ro) {
      const M = G.maze.rooms, F = M.filter(r => r.kind === 'fight'), k = a.room || 'fight', r = k === 'fight' || k === 'shut' ? F[1] : M.find(r => r.kind === k) || F[3], k0 = r.kind; if (!/^(fight|shut)$/.test(k)) r.kind = k;
      G.mz.done.clear(); if (k !== 'shut') G.mz.done.add(r.id); G.mz.used.clear(); G.mz.cur = r.id; G.room = r; G.clearArena(); G.buildRoom(); G.phase = 'explore'; r.kind = k0 === 'fight' ? k0 : r.kind;
    }
    if (a.x != null) { G.p.x = Math.max(-G.W + 1.2, Math.min(G.W - 1.2, a.x)); G.p.z = Math.max(-G.H + 1.2, Math.min(G.H - 1.2, a.z)); if (ro) G._camInit = false; }
    parent !== window && parent.postMessage({ sceneReady: { old: !!a.old, name: G.theme && G.theme.name } }, '*');
  };
  addEventListener('message', e => { if (e.data && e.data.scene) S.apply(e.data.scene).catch(er => console.error(er)); });
  S.apply({ f: +Q.get('f') || 5, room: Q.get('room') || 'fight', tier: Q.get('tier') || 'mid', old: Q.get('old') === '1', x: +(Q.get('x') || 0), z: +(Q.get('z') || -10) });
})();
