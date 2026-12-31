/* 特效庫:每件遺物「真的會發動的那個情況」
   ────────────────────────────────────────────
   使用者 12/31:把檢查時沒觸發到的 228 項補完。遺物的發動條件各不相同(機率、血量、特定的牌、特定的怪、疊層、冷卻…),
   共用一套「放三張牌」湊不出來,所以每一件遺物的每一個時機在這裡寫一段劇本:用遊戲自己的入口
   (G.cast 放真的牌、G.damage 打中、G.hurt 受傷、G.pickup 撿東西、G.enterRoom 換房間…)把條件真的做出來。
   · 機率:H.lucky(fn) 只在那一下把引擎的亂數壓到 0(一定中),做完就還原。
   · 冷卻:H.soon(k) 把遺物自己的倒數快轉到快到了,不用等 6~12 秒。
   · 血量:frac = 主角維持在幾成生命(試招台主角不會真的死)。
   試招台(fx-play.js)、覆蓋率檢查(coverage.mjs)、算圖檢查用的是同一份。
   沒有寫在這裡的時機照 fx-play.js 的共用做法。 */
(function () {
  const C = {};
  const c = (keys, o, fn) => { if (typeof o === 'function') { fn = o; o = {}; } keys.split(' ').forEach(k => { C[k] = Object.assign({ fn }, o); }); };
  const phys = { elem: 'phys' }, fire = { elem: 'fire' }, ice = { elem: 'ice' }, water = { elem: 'water' }, thunder = { elem: 'thunder' };
  /* 打中一下(src card = 跟出牌打中一樣) */
  const hit = (o, n, gap) => H => { for (let i = 0; i < (n || 1); i++) H.at(i * (gap || 0.35), () => H.hit(0, o)); };
  const luckyHit = (o, n, gap) => H => { for (let i = 0; i < (n || 1); i++) H.at(i * (gap || 0.8), () => H.lucky(() => H.hit(0, o))); };
  const cast = (...ids) => H => ids.forEach((id, i) => H.at(i * 0.9, () => H.cast(id)));
  const soon = (k, v) => H => { H.soon(k, v); };

  /* ═══ 通用 ═══ */
  c('turtle.onHurt', H => [0, 1.2].forEach(t => H.at(t, () => H.hurt(8))));
  c('eclipse.onKill', { n: 4, kind: 'wisp' }, H => [0, 0.6, 1.2, 1.8].forEach(t => H.at(t, () => H.kill())));
  c('eclipse.onCast', { n: 5 }, H => { H.st('ready', true); H.at(0.2, () => H.cast()); });
  c('ashHeart.onHit', { frac: 0.3 }, hit(fire, 2, 1.2));
  c('dreamNet.tick', soon('cd'));
  c('bell.tick frostCompass.tick', { d: 2.2 }, soon('t'));
  c('mask.tick', { still: true, dur: 2.6 }, H => { H.G.p.still = 0; });
  c('mask.onHurt', { still: true }, H => { H.G.p.still = 1; H.at(1, () => H.hurt(8)); });
  c('thunderRing.onHit', H => [0, 0.8].forEach(t => H.at(t, () => H.hit(0, { elem: 'thunder', crit: true }))));
  c('greedPurse.onGoldDrop', H => H.at(0, () => H.lucky(() => H.G.dropGold(H.e(0).x, H.e(0).z, 4))));
  c('candle.onHit', { frac: 0.4 }, hit(phys, 3, 0.7));
  c('odinEye.tick', { move: 1.4, dur: 2.4 }, () => { });
  c('odinEye.onCast', H => { H.st('ready', true); H.at(0.1, () => H.cast()); });
  c('yggFruit.onKill', { n: 6, frac: 0.6, kind: 'wisp' }, H => [0, 0.55, 1.1, 1.65, 2.2].forEach(t => H.at(t, () => H.kill())));
  c('freyaRobe.tick', { frac: 0.3 }, soon('t'));
  c('cyclops.onHit', { elite: true, kind: 'brute' }, hit(phys, 1));
  c('hourglass.onShieldBreak', { lv: 3 }, H => { H.bullets(6); H.at(0.3, () => { H.G.p.shield = 4; H.hurt(20); }); });
  c('urdWell.onCast', { lv: 3, dur: 5 }, H => [0, 1.1, 2.2, 3.3].forEach((t, i) => H.at(t, () => H.cast(['goldRain', 'absZero', 'fireChariot', 'windTrail'][i]))));
  c('compass.tick', { elite: true, kind: 'brute' }, soon('t'));
  c('compass.onHit', { elite: true, kind: 'brute' }, H => { H.e(0)._compass = true; H.at(0.1, () => H.hit(0, phys)); });
  c('brokenCrown.onHurt', { boss: true }, H => [0, 0.8, 1.6].forEach(t => H.at(t, () => H.hurt(8))));
  c('brokenCrown.preCast', H => { H.st('n', 3); H.at(0.1, () => H.cast()); });
  c('deepLung.tick', { school: 'astro' }, H => H.field({ color: 'water', at: 'hero' }));
  c('shadowCloak.onDash', H => H.at(0, () => H.dash(3.4)));
  c('copperDice.onRoom', H => { H.st('used', true); H.at(0.1, () => H.room()); });
  c('foldPage.onRoom', H => { H.st('used', true); H.at(0.1, () => H.room()); });
  c('foldPage.tick', { dur: 4 }, H => { H.at(0, () => H.dash(3.2)); H.at(1.1, () => { const r = H.R.st.rift; if (r) r.away = true; }); });
  c('boneCup.onPickup', H => [0, 0.7].forEach(t => H.at(t, () => H.pick('bone', 0xf0e8d0))));
  c('boneCup.onKill', { elite: true, kind: 'brute' }, H => H.at(0.2, () => H.kill()));
  c('boneCup.onCast', H => { H.st('n', 1); H.at(0.1, () => H.cast()); });
  c('lavaCharm.onHit', hit(fire, 5, 0.18));
  c('frostPin.onHit', H => { H.G.status(H.e(0), 'slow', 4, 0.3); H.at(0.2, () => H.hit(0, ice)); H.at(1.1, () => H.hit(0, ice)); });
  c('inkDrop.onCast', H => H.at(0, () => H.lucky(() => H.cast())));
  c('silverNeedle.onHit silverNeedle.tick', { dur: 4.5 }, H => { H.st('sum', 195); H.at(0.1, () => H.hit(0, phys, 20)); });
  c('windBoots.tick', { move: 2.4, dur: 3 }, () => { });
  c('windBoots.onDash', H => { H.st('n', 2); H.at(0.1, () => H.dash(3.4)); });
  c('styxCoin.onHurt', H => H.at(0.1, () => H.hurt(8)));
  c('emberSeed.onKill', { n: 6, kind: 'wisp' }, H => { H.each(e => { e._fireT = H.G.time + 1; }); H.at(0.2, () => H.kill()); });
  c('fateShard.preCast', H => H.at(0, () => H.lucky(() => H.cast())));
  c('nibelung.onGold', H => H.at(0, () => H.gold(1)));
  c('nibelung.onCast', H => { H.st('ready', true); H.at(0.1, () => H.cast()); });
  c('tyrBandage.onShieldAbsorb', { lv: 3, d: 2 }, H => { H.st('acc', 18); H.at(0.1, () => { H.G.p.shield = 60; H.hurt(20); }); });
  c('bifrost.preCast', { school: 'rune' }, cast('kenaz', 'isa', 'ansuz'));
  c('goldBrick.onPickup', { dur: 4 }, H => { const n = H.R.L.need; H.st('n', Math.max(0, n - 3)); [0, 0.7, 1.4].forEach(t => H.at(t, () => H.gold(1))); });
  c('fenrir.onHit', { kind: 'brute' }, luckyHit(phys, 2, 1.4));
  c('lokiMask.direct', H => H.at(0, () => H.fire('direct')));
  c('lokiMask.tick', { dur: 4 }, soon('t'));

  /* ═══ 盧恩 ═══ */
  c('fehuCoin.onHit', H => H.at(0, () => H.hit(0, { elem: 'phys', card: 'fehu' })));
  c('kenazWick.onHit', H => { H.e(0)._wick = H.G.time + 3; H.at(0.1, () => { H.e(0)._wick = H.G.time + 1; H.hit(0, { elem: 'fire', card: 'sowilo' }); }); });
  c('iceFire.onHit', H => { H.at(0, () => H.hit(0, { elem: 'ice', card: 'isa' })); H.at(0.4, () => H.hit(0, { elem: 'fire', card: 'kenaz' })); });
  c('stag.onBreak', { kind: 'brute', n: 3 }, H => H.at(0.1, () => H.brk(0)));
  c('warBanner.onSuper', { kind: 'brute' }, H => { H.at(0, () => H.brk(0)); [0.5, 1.1].forEach(t => H.at(t, () => { try { H.G.damage(H.e(0), 10, { src: 'super', elem: 'phys' }); H.G.emit('onSuper', H.e(0)); } catch (e) { } })); });
  c('cornucopia.onHit', H => { const n = H.R.L.every; for (let i = 0; i < n; i++) H.at(i * 0.2, () => H.hit(0, { elem: 'phys', card: 'fehu' })); });
  c('runeStele.onHit', H => { H.at(0, () => H.hit(0, { elem: 'phys', card: 'fehu' })); H.at(0.4, () => H.hit(0, { elem: 'ice', card: 'isa' })); H.at(0.9, () => H.hit(0, { elem: 'fire', card: 'kenaz' })); });
  c('fimbul.onHit', hit({ elem: 'ice', card: 'isa' }, 2, 1.2));
  c('surtr.onHit', hit({ elem: 'fire', card: 'kenaz' }, 2, 0.8));
  c('jeraRing.onHit', luckyHit({ elem: 'phys', card: 'jera' }, 2, 1));
  c('othalaStone.tick', { dur: 3.5 }, cast('othala'));
  c('nauthizNail.onKill', H => { H.each(e => { e._cursed = true; }); H.at(0.2, () => H.kill()); });
  c('tiwazSheath.preCast tiwazSheath.onCast', { still: true }, H => { H.G.p.still = 2; H.at(0.2, () => { H.G.p.still = 2; H.cast('tiwaz'); }); });
  c('sowiloBadge.onHit', { d: 2.2 }, hit({ elem: 'fire', card: 'sowilo' }, 4, 0.3));
  c('goldScroll.onKill', H => { H.at(0.1, () => { H.hit(0, { elem: 'phys', card: 'fehu' }); H.e(0)._coinT = H.G.time; H.kill(); }); });
  c('goldScroll.onPickup', H => { H.st('n', 2); [0, 0.7, 1.4].forEach(t => H.at(t, () => H.pick('runeBit', 0xffe9a0))); });
  c('yggResin.onZoneEnd', { dur: 4 }, H => H.field({ life: 1 }));
  c('winterHorn.onCast', cast('isa'));
  c('winterHorn.onHit', H => { H.st('ready', true); H.at(0.1, () => H.hit(0, { elem: 'fire', card: 'kenaz' })); });
  c('goldBoar.onDash', { lv: 3 }, cast('uruz'));
  c('heimdall.onCast', cast('isa'));
  c('gungnir.onShoot', cast('fehu', 'fehu'));
  c('bragiHarp.onCast', cast('kenaz', 'fehu'));

  /* ═══ 塔羅 ═══ */
  c('vowSeal.onCast', cast('tScepter'));
  c('towerStone.tick', soon('cd'));
  c('moonMask.tick', { dur: 3.5 }, soon('t'));
  c('empressRod.onHit', { frac: 0.6 }, luckyHit({ elem: 'holy', card: 'empress' }, 3, 0.7));
  c('reaperCloak.onHit', { kind: 'brute' }, H => { H.at(0.1, () => { H.low(0, 0.12); H.hit(0, { elem: 'dark', card: 'death' }, 1); }); });
  c('judgeScale.onHit', H => { const n = H.R.L && H.R.L.need || 5; for (let i = 0; i < n; i++) H.at(i * 0.18, () => H.hit(0, { elem: 'holy', card: 'justice' })); });
  c('blankCard.onRoom', H => { H.st('used', true); H.at(0.1, () => H.room()); });
  c('blankCard.onCast', cast('tGenesis'));
  c('moonVeil.tick', soon('t'));
  c('empressCup.onAoe', { n: 4, frac: 0.7, d: 3 }, H => [0, 1].forEach(t => H.at(t, () => H.aoe({ elem: 'holy', card: 'empress' }))));
  c('emperorRod.onRoom', H => { H.st('used', true); H.at(0.1, () => H.room()); });
  c('emperorRod.onCC', { kind: 'brute' }, H => H.at(0.1, () => H.G.status(H.e(0), 'stun', 1)));
  c('twinRing.onHit', H => { H.at(0, () => H.hit(0, { elem: 'holy', card: 'lovers' })); H.at(0.4, () => H.hit(0, { elem: 'holy', card: 'lovers' })); });
  c('chariotWheel.tick', { d: 1.2, move: 1.6, kind: 'brute' }, () => { });
  c('hermitLamp.tick', { d: 7.5, dur: 3 }, H => { H.st('q', 1.5); });
  c('hermitLamp.onHit', H => { H.e(0)._lamp = true; H.at(0.1, () => H.hit(0, { elem: 'holy', card: 'hermit' })); });
  c('obsidianScythe.onKill', H => H.at(0.1, () => H.kill()));
  c('obsidianScythe.onPickup', H => [0, 0.7, 1.4].forEach(t => H.at(t, () => H.pick('soul', 0x9050d0))));
  c('obsidianScythe.onCast', H => { H.st('n', 2); H.at(0.1, () => H.cast()); });
  c('twoVials.preCast', { dur: 4 }, cast('sun', 'death'));
  c('devilChain.onHit', H => { H.at(0, () => H.lucky(() => H.hit(0, { elem: 'dark', card: 'devil' }))); [0.5, 1, 1.5].forEach(t => H.at(t, () => H.hit(0, { elem: 'dark', card: 'devil' }))); });
  c('wishBottle.onHit', H => { H.st('left', 2); H.at(0.1, () => H.hit(0, { elem: 'holy', card: 'star' })); H.at(0.7, () => H.hit(1, { elem: 'holy', card: 'star' })); });
  c('sunFeather.onHit', hit({ elem: 'fire', card: 'sun' }, 5, 0.25));
  c('wheelHub.onCast', cast('sun', 'moon', 'star'));
  c('magicHat.onHit', hit({ elem: 'phys', card: 'magician' }, 1));
  c('chronosGlass.onCast', cast('world'));
  c('ironCrown.onCast', { dur: 4 }, cast('emperor'));
  c('devilScroll.preCast', cast('tScepter'));
  c('stardust.onAoe', { n: 4 }, H => H.at(0.1, () => H.aoe({ elem: 'holy', card: 'star' })));

  /* ═══ 易經 ═══ */
  c('fishPair.onHit', { frac: 0.6 }, luckyHit({ elem: 'water', card: 'kan' }, 2, 1.2));
  c('yinYangJade.onHit', H => { H.at(0, () => H.hit(0, { elem: 'fire', card: 'li' })); H.at(0.5, () => H.hit(0, { elem: 'water', card: 'kan' })); });
  c('thunderWood.onHit', H => H.at(0, () => { H.st('hits', new Set()); H.st('t', H.G.time); H.hit(0, { elem: 'thunder', card: 'zhen' }); H.hit(1, { elem: 'thunder', card: 'zhen' }); }));
  c('mountSeal.tick xunCharm.tick', H => H.field({ at: 'hero', life: 3 }));
  c('cuplots.onCast', H => { H.G.firstCombo = false; H.at(0, () => H.cast('iSteam')); });
  c('liCore.ember', { dur: 4 }, cast('li'));
  c('zhenWhisk.onHit', { n: 5 }, luckyHit({ elem: 'thunder', card: 'zhen' }, 2, 1.2));
  c('xunFan.tick', H => H.field({ life: 3 }));
  c('kunStele.tick', H => { H.field({ life: 3 }); H.soon('t'); });
  c('qianPivot.onCast', cast('li'));
  c('qianPivot.onShoot', H => { H.st('kanWide', true); H.at(0.1, () => H.cast('kan')); });
  c('qianPivot.onAoe', { n: 4 }, H => { H.st('liExtra', true); H.at(0.1, () => H.aoe({ elem: 'fire', card: 'li' })); });
  c('kunPillar.onZone', H => H.at(0.1, () => H.field({ life: 2 })));
  c('kanMirror.onHit', { dur: 4 }, hit({ elem: 'water', card: 'kan' }, 1));
  c('liSpark.onHit', hit({ elem: 'fire', card: 'li' }, 3, 0.3));
  c('duiBell.onHit', luckyHit({ elem: 'poison', card: 'dui' }, 2, 1.1));
  c('baguaCompass.onCast', { dur: 4 }, cast('iSteam'));
  c('hetuScroll.tick', H => { const z = H.field({ life: 3 }); H.at(0.4, () => { z.dmgSum = 120; }); H.at(1.4, () => { z.dmgSum = 220; }); });
  c('fuxiKnot.onCC', { kind: 'brute' }, H => H.at(0.1, () => H.G.status(H.e(0), 'stun', 2)));
  c('heartMirror.onHurt', H => H.at(0.1, () => H.hurt(8, { elem: 'fire' })));
  c('heartMirror.preCast', H => { H.st('ready', true); H.at(0.1, () => H.cast('li')); });
  c('baguaChain.tick', { kind: 'brute' }, H => { H.field({ life: 3 }); H.field({ life: 3, dx: 0.6 }); });
  c('taijiSeal.onHit', H => { H.at(0, () => H.hit(0, { elem: 'fire', card: 'li' })); H.at(0.5, () => H.hit(0, { elem: 'water', card: 'kan' })); });
  c('wenCup.onCast', cast('iSteam'));
  c('fuxiMirror.tick', H => { H.at(0.1, () => { H.bullets(4, 2); H.R.st.t = 0.02; }); });
  c('qianJade.onAoe', { n: 5 }, H => H.at(0.1, () => H.aoe({ elem: 'fire', card: 'li' }, 0.9)));
  c('kanVase.onShoot', cast('kan', 'kan'));
  c('genRing.tick', { kind: 'brute' }, H => { H.field({ life: 4 }); H.each(e => { e._grav = 1; }); H.soon('t'); });

  /* ═══ 占星 ═══ */
  c('venusMirror.onHit', luckyHit({ elem: 'holy', card: 'pVenus' }, 2, 1.1));
  c('plutoGem.onKill plutoSoul.onKill', { n: 4 }, H => { H.st('left', 3); [0.1, 1.1].forEach(t => H.at(t, () => H.kill())); });
  c('crabShell.tick capricornHorn.tick', { d: 2 }, H => { H.soon('cd'); });
  c('gravCore.onHit', { n: 5 }, hit({ elem: 'dark', card: 'pUranus' }, 2, 1.2));
  c('saturnShard.onHit', luckyHit({ elem: 'phys', card: 'pSaturn' }, 2, 1.1));
  c('lionMane.onCast', { dur: 4 }, cast('aSunMoon'));
  c('mercuryRetro.onShoot', H => [0, 0.9].forEach(t => H.at(t, () => H.cast('sagittarius'))));
  c('jupiterCore.tick', { dur: 4 }, H => H.field({ life: 5 }));
  c('uranusStone.onHit', H => H.at(0.1, () => { H.bullets(4, 1.2, H.e(0)); H.hit(0, { elem: 'thunder', card: 'pUranus' }); }));
  c('neptuneVial.onHit', hit({ elem: 'water', card: 'pNeptune' }, 1));
  c('moonTide.onRoom', { dur: 3 }, H => { H.soon('t'); H.at(0.8, () => H.room()); });
  c('virgoBroom.onRoom', H => { H.bullets(5, 1.2); H.at(0.1, () => H.room()); });
  c('virgoBroom.tick', { d: 1.4 }, soon('t'));
  c('libraStar.onHit', { frac: 0.3 }, hit({ elem: 'wind', card: 'libra' }, 3, 0.7));
  c('scorpioTail.onHit scorpioTail.tick', { dur: 4 }, hit({ elem: 'water', card: 'scorpio' }, 3, 0.25));
  c('scorpioNeedle.onHit scorpioNeedle.tick', { dur: 4 }, hit({ elem: 'water', card: 'scorpio' }, 3, 0.25));
  c('capricornHorn.onHurt', { d: 1.6 }, H => H.at(0.1, () => H.hurt(8)));
  c('piscesBubble.onHit', { kind: 'brute' }, luckyHit({ elem: 'water', card: 'pisces' }, 1));
  c('ariesSpark.onHit', hit({ elem: 'fire', card: 'pMars' }, 1));
  c('neptuneCharm.tick', { dur: 4 }, H => H.field({ life: 4 }));

  /* ═══ 干支 ═══ */
  c('gzKeRing.onCast', cast('wu', 'jia'));
  c('gzCrowFeather.onHit', luckyHit({ elem: 'fire', card: 'bing' }, 2, 1));
  c('gzSoilJar.onCast gzYellowSeal.onCast', cast('wu'));
  c('gzHilt.onCast', cast('geng'));
  c('gzKunScale.onHit', hit({ elem: 'water', card: 'ren' }, 2, 1));
  c('gzBell.onCast', { d: 2 }, H => { H.at(0, () => H.cast('jia')); H.at(0.9, () => H.lucky(() => H.cast('bing'))); });
  c('gzBrush.onCast', H => { H.at(0, () => H.cast('jia')); H.at(0.8, () => { H.G._gzChain = 5; H.cast('bing'); }); });
  c('gzBrush.preCast', H => { H.st('ready', true); H.at(0.1, () => H.cast('jia')); });
  c('gzRedCord.onCast', { frac: 0.6 }, cast('gzRatOx'));
  c('gzLock.onCast', cast('gzHeEarth'));
  c('gzLuopan.onCast', cast('gzSanWater'));
  c('gzRatPurse.onPickup', H => [0, 0.8].forEach(t => H.at(t, () => H.lucky(() => H.gold(1, true)))));
  c('gzYoke.direct', H => H.at(0, () => H.fire('direct')));
  c('gzPestle.onRoom arDove.onRoom arAsh.onRoom', H => { H.st('used', true); H.st('floor', -1); H.at(0.1, () => H.room()); });
  c('gzPestle.onHurt', { frac: 0.4 }, H => H.at(0.1, () => H.hurt(8)));
  c('gzCollar.onKill', { n: 4 }, H => [0.1, 1.2].forEach(t => H.at(t, () => H.lucky(() => H.kill()))));
  c('gzPiggy.onPickup', H => { H.st('n', 17); [0, 0.7, 1.4].forEach(t => H.at(t, () => H.gold(1))); });
  c('gzCandle.tick', { dur: 3 }, soon('t'));
  c('gzSpringBud.onHit', { frac: 0.6 }, luckyHit({ elem: 'wind', card: 'jia' }, 2, 1));
  c('gzVermilion.onHit', hit({ elem: 'fire', card: 'bing' }, 2, 1.2));
  c('gzWhiteFang.onHit', luckyHit({ elem: 'phys', card: 'geng' }, 2, 1.1));
  c('gzTortoise.onCast', cast('ren'));
  c('gzJiazi.onCast', H => { H.at(0, () => H.cast('jia')); H.at(0.9, () => { H.G._gzChain = 20; H.cast('bing'); }); });
  c('gzZodiac.onCast', { lv: 1, dur: 5 }, H => { const n = H.R.L.need; H.st('n', Math.max(0, n - 2)); H.at(0, () => H.cast('rat')); H.at(1, () => H.cast('tiger')); });
  c('gzStemCrown.onCast', H => { const n = H.R.L.need; H.st('n', Math.max(0, n - 2)); H.at(0, () => H.cast('jia')); H.at(1, () => H.cast('bing')); });
  c('gzStemCrown.preCast', H => { H.st('ready', true); H.at(0.1, () => H.cast('jia')); });

  /* ═══ 煉金 ═══ */
  c('arAlembic.onCast', { frac: 0.6 }, cast('separate'));
  c('arAlbedoVeil.onCast', cast('separate'));
  c('arAthanor.onCast', cast('alStone'));
  c('arStoneShard.onCast', { frac: 0.6 }, cast('alStone'));
  c('arMatch.onHit', luckyHit({ elem: 'fire', card: 'sulfur' }, 2, 1.1));
  c('arIronSand.onHit', luckyHit({ elem: 'phys', card: 'iron' }, 2, 1.1));
  c('arSilverMirror.onHit', { kind: 'brute' }, H => { H.at(0, () => H.G.status(H.e(0), 'freeze', 3)); H.at(0.5, () => H.hit(0, { elem: 'ice', card: 'silver' })); });
  c('arGoldLeaf.onPickup', { frac: 0.6 }, H => H.at(0, () => H.lucky(() => H.gold(1, true))));
  c('arRaven.onHit', hit({ elem: 'poison', card: 'putrefy' }, 2, 1));
  c('arPelican.onKill', H => H.at(0.1, () => H.lucky(() => H.kill())));
  c('arAsh.onHurt', { frac: 0.2, d: 2 }, H => H.at(0.1, () => H.hurt(8)));
  c('arHomunculus.tick', soon('t'));
  c('arNigredoUrn.onHit', luckyHit({ elem: 'poison', card: 'putrefy' }, 2, 1.3));
  c('arCitrinLens.preCast', cast('conjoin'));
  c('arTriad.onRoom', H => { H.st('done', true); H.st('floor', -1); H.at(0.1, () => H.room()); });
  c('arTriad.onCast', cast('sulfur', 'azoth', 'salt'));
  c('arLadder.onCast', H => { const n = H.R.L.need; H.st('n', Math.max(0, n - 2)); H.at(0, () => H.cast('lead')); H.at(1, () => H.cast('tin')); });
  c('arWheel.onCast', cast('alPewter'));
  c('arAquaRegia.onHit', luckyHit({ elem: 'poison', card: 'dissolve' }, 2, 1.1));

  /* 這幾個時機只是在心裡重設或記一筆,沒有任何效果發生(真正的演出在別的時機):不做特效,如實標示 */
  const NA = {
    'greedPurse.onRoom': '進房間只是把「這一間多掉了幾枚」歸零;演出在「掉金幣」那一項',
    'compass.onRoom': '進房間只是排定 0.5 秒後找精英;演出在「持續生效」(標出精英)那一項',
    'fehuCoin.onCast': '施法只是把「這次噴了幾枚」歸零;演出在「命中時」',
    'thunderWood.onCast': '施法只是把「這次打到幾隻」歸零;演出在「命中時」',
    'wishBottle.preCast': '施法前只是把「這次還能留幾份星塵」補滿;演出在「命中時」',
    'plutoSoul.preCast': '施法前只是把「這次還能生幾枚」補滿;演出在「擊殺時」',
    'goldScroll.onHit': '命中只是記下「被金幣彈打中的時間」;演出在「擊殺時」與「撿東西」',
    'emberSeed.onHit': '命中只是記下「燒過的時間」;演出在「擊殺時」火種跳躍'
  };
  window.ArcRelicCases = { C, NA };
})();
