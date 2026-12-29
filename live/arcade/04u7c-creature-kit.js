/* 0.86 生物與道具建模工具(典藏層共用)
   為什麼:0.82~0.85 的動物、神獸、人物是球、膠囊、圓柱拼起來的,看不出物種、接縫明顯。
   這裡改用「有號距離場(SDF)+ 平滑聯集」把頭、頸、軀幹、四肢、尾巴融成一整塊有機曲面,
   再用 surface nets 轉成網格(跟程序化建模工具同一套做法),每個部位帶自己的顏色(頂點色)。
   - 方向規範:每隻生物建好時 臉 / 前進方向 = +Z、上 = +Y、左右對稱軸 = X;地面在 y = 0。
     擺進場景時 rotation.y = 施法方向角(X.aim),+Z 就剛好朝施法方向。
   - 會動的部位(腿、翅膀、尾巴、下顎、尾節)是獨立網格,掛在關節上:X.creature() 回傳的群組有 userData.anim(t, 速度)。
   - 同一種生物的網格只算一次(快取),之後每次出招只複製。低畫質時網格解析度降一半。
   - 材質:MeshStandardMaterial + 頂點色 + 邊緣光(Fresnel)。純模型檢視時照樣看得到。 */
arcVfx2Defer(function () {
  if (typeof ArcDirector === 'undefined' || !ArcDirector.X || !ArcDirector.X.on || typeof THREE === 'undefined') return;
  const X = ArcDirector.X, V = ArcVfx, TAU = Math.PI * 2;
  /* ───────── SDF 基本形 ───────── */
  const sph = (x, y, z, r, o) => Object.assign({ t: 's', c: [x, y, z], r }, o || {});
  const ell = (x, y, z, rx, ry, rz, o) => Object.assign({ t: 'e', c: [x, y, z], R: [rx, ry, rz] }, o || {});
  const cone = (a, b, r1, r2, o) => Object.assign({ t: 'c', a, b, r1, r2 }, o || {});
  /* 圓角方塊(槌頭、王座、箱子等硬物件):中心 c、半邊長 H、圓角 rr */
  const box = (x, y, z, hx, hy, hz, rr, o) => Object.assign({ t: 'b', c: [x, y, z], H: [hx, hy, hz], rr: rr || 0.02 }, o || {});
  /* 網格計算本身放在一個不碰 three.js 的函式裡:主執行緒直接用,也能整段丟進背景執行緒(Web Worker)先算好,
     出招時就只剩上色(約十幾毫秒),不會在第一次放招時卡一下。 */
  function MESHER() {
    const smin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
    const smax = (a, b, k) => -smin(-a, -b, k);
    const dPrim = (q, x, y, z) => {
      if (q.t === 's') { const dx = x - q.c[0], dy = y - q.c[1], dz = z - q.c[2]; return Math.sqrt(dx * dx + dy * dy + dz * dz) - q.r; }
      if (q.t === 'b') { const qx = Math.abs(x - q.c[0]) - q.H[0] + q.rr, qy = Math.abs(y - q.c[1]) - q.H[1] + q.rr, qz = Math.abs(z - q.c[2]) - q.H[2] + q.rr;
        const ox = Math.max(qx, 0), oy = Math.max(qy, 0), oz = Math.max(qz, 0); return Math.sqrt(ox * ox + oy * oy + oz * oz) + Math.min(Math.max(qx, qy, qz), 0) - q.rr; }
      if (q.t === 'e') {
        const px = (x - q.c[0]) / q.R[0], py = (y - q.c[1]) / q.R[1], pz = (z - q.c[2]) / q.R[2];
        const k0 = Math.sqrt(px * px + py * py + pz * pz);
        const qx = px / q.R[0], qy = py / q.R[1], qz = pz / q.R[2], k1 = Math.sqrt(qx * qx + qy * qy + qz * qz);
        return k1 < 1e-9 ? -Math.min(q.R[0], q.R[1], q.R[2]) : k0 * (k0 - 1) / k1;
      }
      /* 圓錐膠囊(兩端半徑不同),Inigo Quilez 的公式 */
      const a = q.a, b = q.b, r1 = q.r1, r2 = q.r2;
      const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz;
      const rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
      const pax = x - a[0], pay = y - a[1], paz = z - a[2];
      const yy = pax * bx + pay * by + paz * bz, zz = yy - l2;
      const xvx = pax * l2 - bx * yy, xvy = pay * l2 - by * yy, xvz = paz * l2 - bz * yy, x2 = xvx * xvx + xvy * xvy + xvz * xvz;
      const y2 = yy * yy * l2, z2 = zz * zz * l2, k = Math.sign(rr) * rr * rr * x2;
      if (Math.sign(zz) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
      if (Math.sign(yy) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
      return (Math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1;
    };
    const bbox = (P) => {
      const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      const add = (c, r) => { for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], c[i] - r); mx[i] = Math.max(mx[i], c[i] + r); } };
      P.forEach(q => { if (q.neg) return; const pad = (q.k || 0.06) + 0.02; if (q.t === 's') add(q.c, q.r + pad); else if (q.t === 'e') add(q.c, Math.max(...q.R) + pad); else if (q.t === 'b') add(q.c, Math.max(...q.H) + pad); else { add(q.a, q.r1 + pad); add(q.b, q.r2 + pad); } });
      return { mn, mx };
    };
    /* 0.86 第二版:分塊只算附近的形體(原本每個格點都把全部形體算一遍,一隻馬要幾秒,第一次施放會卡) */
    const bsph = (q) => { if (q.t === 's') return [q.c, q.r]; if (q.t === 'e') return [q.c, Math.max(q.R[0], q.R[1], q.R[2])]; if (q.t === 'b') return [q.c, Math.hypot(q.H[0], q.H[1], q.H[2])];
      const c = [(q.a[0] + q.b[0]) / 2, (q.a[1] + q.b[1]) / 2, (q.a[2] + q.b[2]) / 2]; return [c, Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]) / 2 + Math.max(q.r1, q.r2)]; };
    const blocks = (P, x0, y0, z0, cell, nx, ny, nz, BS) => {
      const S = P.map(bsph), bx = Math.ceil(nx / BS), by = Math.ceil(ny / BS), bz = Math.ceil(nz / BS), L = new Array(bx * by * bz), hr = BS * cell * 0.87;
      let kmax = 0; P.forEach(q => { kmax = Math.max(kmax, q.k == null ? 0.06 : q.k); }); const band = kmax + cell * 3;
      for (let k = 0; k < bz; k++) for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) {
        const cx = x0 + (i + 0.5) * BS * cell, cy = y0 + (j + 0.5) * BS * cell, cz = z0 + (k + 0.5) * BS * cell, pos = [], neg = [];
        for (let n = 0; n < P.length; n++) { const c = S[n][0], d = Math.hypot(cx - c[0], cy - c[1], cz - c[2]) - S[n][1]; if (d < hr + band) (P[n].neg ? neg : pos).push(P[n]); }
        L[i + bx * (j + by * k)] = [pos, neg];
      }
      return { at: (x, y, z) => { const i = Math.min(bx - 1, Math.max(0, Math.floor((x - x0) / (BS * cell)))), j = Math.min(by - 1, Math.max(0, Math.floor((y - y0) / (BS * cell)))), k = Math.min(bz - 1, Math.max(0, Math.floor((z - z0) / (BS * cell)))); return L[i + bx * (j + by * k)]; } };
    };
    const fieldL = (pos, neg, x, y, z) => {
      let d = 1e3;
      for (let i = 0; i < pos.length; i++) { const q = pos[i]; d = smin(d, dPrim(q, x, y, z), q.k == null ? 0.06 : q.k); }
      for (let i = 0; i < neg.length; i++) { const q = neg[i]; d = smax(d, -dPrim(q, x, y, z), q.k == null ? 0.03 : q.k); }
      return d;
    };
    /* ───────── surface nets:距離場 → 網格 ───────── */
    const EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const netsRaw = (P, cell) => {
      const B = bbox(P), x0 = B.mn[0] - cell, y0 = B.mn[1] - cell, z0 = B.mn[2] - cell;
      const nx = Math.ceil((B.mx[0] - x0) / cell) + 2, ny = Math.ceil((B.mx[1] - y0) / cell) + 2, nz = Math.ceil((B.mx[2] - z0) / cell) + 2;
      const F = new Float32Array(nx * ny * nz), I = (i, j, k) => i + nx * (j + ny * k), BL = blocks(P, x0, y0, z0, cell, nx, ny, nz, 6);
      const f = (x, y, z) => { const l = BL.at(x, y, z); return fieldL(l[0], l[1], x, y, z); };
      /* 整塊離表面很遠(塊中心的距離大於塊半徑兩倍)就整塊填同一個值,只細算表面附近的格點 */
      const BS = 6, hr = BS * cell * 0.87 + 0.05;
      for (let bk = 0; bk < nz; bk += BS) for (let bj = 0; bj < ny; bj += BS) for (let bi = 0; bi < nx; bi += BS) {
        const cx = x0 + (bi + BS / 2) * cell, cy = y0 + (bj + BS / 2) * cell, cz = z0 + (bk + BS / 2) * cell, l = BL.at(cx, cy, cz);
        const dc = l[0].length ? fieldL(l[0], l[1], cx, cy, cz) : 1e3, far = Math.abs(dc) > hr * 1.25;
        for (let k = bk; k < Math.min(nz, bk + BS); k++) for (let j = bj; j < Math.min(ny, bj + BS); j++) for (let i = bi; i < Math.min(nx, bi + BS); i++)
          F[I(i, j, k)] = far ? dc : fieldL(l[0], l[1], x0 + i * cell, y0 + j * cell, z0 + k * cell);
      }
      const cx = nx - 1, cy = ny - 1, CI = (i, j, k) => i + cx * (j + cy * k), cv = new Int32Array(cx * cy * (nz - 1)).fill(-1);
      const pos = [], val = new Float32Array(8);
      for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        let neg = 0;
        for (let c = 0; c < 8; c++) { const v = F[I(i + (c & 1), j + ((c >> 1) & 1), k + ((c >> 2) & 1))]; val[c] = v; if (v < 0) neg++; }
        if (neg === 0 || neg === 8) continue;
        let sx = 0, sy = 0, sz = 0, n = 0;
        for (let e = 0; e < 12; e++) {
          const a = EDG[e][0], b = EDG[e][1], va = val[a], vb = val[b];
          if ((va < 0) === (vb < 0)) continue;
          const t = va / (va - vb);
          sx += (a & 1) + t * ((b & 1) - (a & 1)); sy += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1)); sz += ((a >> 2) & 1) + t * (((b >> 2) & 1) - ((a >> 2) & 1)); n++;
        }
        cv[CI(i, j, k)] = pos.length / 3;
        pos.push(x0 + (i + sx / n) * cell, y0 + (j + sy / n) * cell, z0 + (k + sz / n) * cell);
      }
      const idx = [];
      const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
      for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = F[I(i, j, k)], b = F[I(i + 1, j, k)]; if ((a < 0) === (b < 0)) continue;
        quad(cv[CI(i, j - 1, k - 1)], cv[CI(i, j, k - 1)], cv[CI(i, j, k)], cv[CI(i, j - 1, k)], a < 0);
      }
      for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
        const a = F[I(i, j, k)], b = F[I(i, j + 1, k)]; if ((a < 0) === (b < 0)) continue;
        quad(cv[CI(i - 1, j, k - 1)], cv[CI(i - 1, j, k)], cv[CI(i, j, k)], cv[CI(i, j, k - 1)], a < 0);
      }
      for (let k = 0; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
        const a = F[I(i, j, k)], b = F[I(i, j, k + 1)]; if ((a < 0) === (b < 0)) continue;
        quad(cv[CI(i - 1, j - 1, k)], cv[CI(i, j - 1, k)], cv[CI(i, j, k)], cv[CI(i - 1, j, k)], a < 0);
      }
      /* 法線:距離場梯度(比網格面法線平滑);三角形方向照梯度校正一次 */
      const nv = pos.length / 3, nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), h = cell * 0.5;
      for (let v = 0; v < nv; v++) {
        const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
        let gx = f(x + h, y, z) - f(x - h, y, z), gy = f(x, y + h, z) - f(x, y - h, z), gz = f(x, y, z + h) - f(x, y, z - h);
        const L = Math.hypot(gx, gy, gz) || 1; nor[v * 3] = gx / L; nor[v * 3 + 1] = gy / L; nor[v * 3 + 2] = gz / L;

      }
      for (let t = 0; t < idx.length; t += 3) {
        const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
        const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
        const fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx;
        if (fx * (nor[a] + nor[b] + nor[c]) + fy * (nor[a + 1] + nor[b + 1] + nor[c + 1]) + fz * (nor[a + 2] + nor[b + 2] + nor[c + 2]) < 0) { const s = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = s; }
      }
      return { pos: new Float32Array(pos), nor, idx: nv > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), x0, y0, z0, nx, ny, nz };
    };
    return { smin, smax, dPrim, bbox, blocks, fieldL, netsRaw };
  }
  const MZ = MESHER(), dPrim = MZ.dPrim, bbox = MZ.bbox, blocks = MZ.blocks;
  const toGeo = (r, P, cell) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(r.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(r.nor, 3));
    g.setIndex(new THREE.BufferAttribute(r.idx, 1)); g.userData.BL = blocks(P, r.x0, r.y0, r.z0, cell, r.nx, r.ny, r.nz, 6);
    g.userData.shared = true;
    return g;
  };
  const nets = (P, cell) => toGeo(MZ.netsRaw(P, cell), P, cell);
  /* 顏色:每個點取最近的形體的顏色,邊界柔和混合;spec.pat 可以再畫花紋(虎紋、鱗片…) */
  const lin = (hex) => { const c = new THREE.Color(hex); if (c.convertSRGBToLinear) c.convertSRGBToLinear(); return [c.r, c.g, c.b]; };
  const painter = (P, pal, pat, BL) => {
    const PL = {}; Object.keys(pal).forEach(k => { PL[k] = lin(pal[k]); });
    const all = P.filter(q => !q.neg), ds = new Float32Array(P.length);
    return (x, y, z, nx, ny, nz) => {
      let best = 1e9, sw = 0, r = 0, g = 0, b = 0; const L = BL ? BL.at(x, y, z)[0] : all, Q = L.length ? L : all;
      for (let i = 0; i < Q.length; i++) { const d = dPrim(Q[i], x, y, z); ds[i] = d; if (d < best) best = d; }
      for (let i = 0; i < Q.length; i++) {
        const q = Q[i], d = ds[i] - best, w = Math.exp(-d * (q.sharp || 60));
        const c = PL[q.col || 'base'] || PL.base || [0.5, 0.5, 0.5]; r += c[0] * w; g += c[1] * w; b += c[2] * w; sw += w;
      }
      let c = [r / sw, g / sw, b / sw];
      if (pat) c = pat(x, y, z, c, nx, ny, nz, PL) || c;
      return c;
    };
  };
  /* ───────── 材質:標準光照 + 頂點色 + 邊緣光 ───────── */
  X.creatureMat = (o) => {
    o = o || {};
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: o.rough == null ? 0.62 : o.rough, metalness: o.metal == null ? 0.05 : o.metal, transparent: true, opacity: 1, side: o.side || THREE.FrontSide });
    if (o.em != null) { m.emissive = new THREE.Color(o.em); m.emissiveIntensity = o.emI == null ? 0.35 : o.emI; }
    const rim = new THREE.Color(o.rim == null ? 0x9fb8ff : o.rim), rimK = o.rimK == null ? 0.55 : o.rimK;
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uRimC = { value: rim }; sh.uniforms.uRimK = { value: rimK };
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uRimC; uniform float uRimK;\nvoid main() {')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += uRimC * uRimK * pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 2.6) + diffuseColor.rgb * 0.12;');
    };
    m.customProgramCacheKey = () => 'creatureRim';
    return m;
  };
  /* ───────── 網格快取 ───────── */
  const CACHE = {};
  const cellOf = (size) => (X.tier && X.tier() === 'low' ? 2 : 1) * Math.max(0.018, size / 64);
  /* 形狀(只看物種與選項)算一次;換色只重畫頂點色,位置、法線、索引共用 */
  const GEO = {};
  /* 背景預先建模:X.prewarm([[種類, 選項], …]) 把形狀丟給背景執行緒,算好的網格放進 GEO;
     出招時若已經算好就直接用,還沒算好就照舊當場算(結果完全一樣)。不支援背景執行緒的環境自動略過。 */
  let WK = null, wkN = 0; const WAIT = {};
  const worker = () => {
    if (WK !== null) return WK;
    WK = false;
    try {
      if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) return WK;
      const src = '"use strict";const M=(' + MESHER.toString() + ')();onmessage=function(e){var d=e.data,r=M.netsRaw(d.P,d.cell);postMessage({id:d.id,r:r},[r.pos.buffer,r.nor.buffer,r.idx.buffer]);};';
      WK = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      WK.onmessage = (e) => { const w = WAIT[e.data.id]; delete WAIT[e.data.id]; if (w && !GEO[w.sk]) GEO[w.sk] = toGeo(e.data.r, w.P, w.cell); };
      WK.onerror = () => { WK = false; };
    } catch (e) { WK = false; }
    return WK;
  };
  X.prewarm = (list) => {
    const w = worker(); if (!w) return 0; let n = 0;
    const tr = '|' + (X.tier ? X.tier() : '');
    (list || []).forEach(it => {
      const kind = it[0], opt = it[1]; if (!SP[kind]) return;
      let sp; try { sp = SP[kind](null, opt); } catch (e) { return; }
      const shape = kind + '#' + JSON.stringify(opt || {});
      Object.keys(sp.parts).forEach(nm => {
        const pt = sp.parts[nm], sk = shape + ':' + nm + tr; if (GEO[sk] || Object.keys(WAIT).some(id => WAIT[id].sk === sk)) return;
        const id = ++wkN, cell = cellOf(pt.size || 2); WAIT[id] = { sk, P: pt.P, cell };
        try { w.postMessage({ id, P: pt.P, cell }); n++; } catch (e) { delete WAIT[id]; }
      });
    });
    return n;
  };
  X._seenShapes = {};
  const build = (key, P, pal, pat, size, shapeKey) => { const tr = '|' + (X.tier ? X.tier() : ''), k = key + tr; if (CACHE[k]) return CACHE[k];
    const sk = (shapeKey || key) + tr; let base = GEO[sk]; if (!base) base = GEO[sk] = nets(P, cellOf(size || 2));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', base.attributes.position); g.setAttribute('normal', base.attributes.normal); g.setIndex(base.index);
    const PA = base.attributes.position, NA = base.attributes.normal, nv = PA.count, col = new Float32Array(nv * 3), paint = painter(P, pal, pat, base.userData.BL);
    for (let v = 0; v < nv; v++) { const c = paint(PA.getX(v), PA.getY(v), PA.getZ(v), NA.getX(v), NA.getY(v), NA.getZ(v)); col[v * 3] = c[0]; col[v * 3 + 1] = c[1]; col[v * 3 + 2] = c[2]; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.userData.shared = true; g.computeBoundingSphere(); return (CACHE[k] = g); };
  X.sdf = { sph, ell, cone, nets, build };

  /* 沿一條曲線排一串圓錐膠囊(角、尾巴、觸角、鬍鬚、蛇身) */
  const chain = (pts, r0, r1, o) => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const t0 = i / (pts.length - 1), t1 = (i + 1) / (pts.length - 1); out.push(cone(pts[i], pts[i + 1], r0 + (r1 - r0) * t0, r0 + (r1 - r0) * t1, Object.assign({ k: 0.02 }, o || {}))); } return out; };
  const curve = (f, n) => { const o = []; for (let i = 0; i <= n; i++) o.push(f(i / n)); return o; };
  const mir = (list) => list.concat(list.map(q => { const c = JSON.parse(JSON.stringify(q)); if (c.c) c.c[0] = -c.c[0]; if (c.a) { c.a[0] = -c.a[0]; c.b[0] = -c.b[0]; } return c; }));
  /* 螺旋角(牡羊、山羊):從 root 往外捲 */
  const spiralHorn = (sd, root, R, turns, r0, r1, col) => chain(curve(t => { const a = t * turns * TAU; const rr = R * (1 - 0.45 * t); return [sd * (root[0] + rr * 0.25 + t * 0.35 * R), root[1] + Math.sin(a) * rr * 0.9 + 0.05, root[2] - rr * 0.2 + Math.cos(a) * rr * -0.9 + rr * 0.9]; }, 16), r0, r1, { col, k: 0.015 });
  const curveHorn = (sd, root, len, up, fwd, r0, r1, col) => chain(curve(t => [sd * (root[0] + t * len * 0.75), root[1] + Math.sin(t * Math.PI * 0.6) * len * up, root[2] + t * t * len * fwd], 8), r0, r1, { col, k: 0.015 });

  /* ═════════ 物種(每個部位的形體;單位:公尺級,肩高約 1~1.6) ═════════ */
  const SP = {};
  /* 四足獸的共用骨架:軀幹 + 頸 + 頭 由 trunk() 給,腿 = 大腿(髖)+ 小腿(膝),尾巴獨立 */
  const quad = (o) => {
    const H = o.h, legs = [];
    [['FL', 1, o.fz], ['FR', -1, o.fz], ['HL', 1, o.hz], ['HR', -1, o.hz]].forEach(([nm, sd, z]) => {
      const front = nm[0] === 'F', w = o.legW * (front ? 1 : 1.15), hip = [sd * o.lx, o.hipY, z];
      const up = front ? o.upF : o.upH, lo = H - up;
      const thigh = front ? [ell(0, -0.02, 0, w * 1.15, w * 1.6, w * 1.3, { col: 'base' }), cone([0, 0, 0], [0, -up, front ? 0.02 : -0.06], w * 1.05, w * 0.62, { col: 'base' })]
        : [ell(0, 0.04, 0.02, w * 1.4, w * 2.0, w * 1.6, { col: 'base' }), cone([0, 0, 0], [0, -up, -0.1], w * 1.2, w * 0.6, { col: 'base' })];
      const shin = [cone([0, 0, 0], [0, -lo * 0.82, front ? 0 : 0.04], w * 0.6, w * 0.42, { col: o.sockCol || 'base' }), sph(0, -lo * 0.82, front ? 0.01 : 0.05, w * 0.5, { col: o.sockCol || 'base' })];
      if (o.hoof) shin.push(cone([0, -lo * 0.86, 0.02], [0, -lo + 0.03, 0.05], w * 0.52, w * 0.62, { col: 'hoof', k: 0.02 }));
      else if (o.paw) shin.push(ell(0, -lo + w * 0.4, 0.06, w * 0.75, w * 0.4, w * 0.95, { col: o.pawCol || 'base', k: 0.04 }));
      legs.push({ nm, hip, thigh, shin, knee: [0, -up, front ? 0.02 : -0.06], front });
    });
    return legs;
  };
  const quadSpec = (key, o, trunk, extra) => {
    const legs = quad(o);
    const parts = { body: { at: [0, 0, 0], P: trunk } };
    legs.forEach(L => { parts['thigh' + L.nm] = { parent: 'body', at: L.hip, P: L.thigh, size: 0.8 }; parts['shin' + L.nm] = { parent: 'thigh' + L.nm, at: L.knee, P: L.shin, size: 0.9 }; });
    if (o.tail) parts.tail = { parent: 'body', at: o.tail.at, P: o.tail.P, size: 1.2 };
    if (extra) Object.assign(parts, extra);
    return { kind: 'quad', parts, pal: o.pal, pat: o.pat, gait: o.gait || 'walk', size: o.size || 2.4 };
  };
  const eyes = (x, y, z, r, k) => mir([sph(x, y, z, r, { col: 'eye', k: k == null ? 0.004 : k, sharp: 400 }), sph(x + r * 0.15, y + r * 0.35, z + r * 0.55, r * 0.28, { col: 'glint', k: 0.002, sharp: 600 })]);

  /* 馬:長臉、鬃毛、細長四腿、蹄、長尾 */
  SP.horse = (p) => quadSpec('horse', {
    h: 1.12, hipY: 1.14, lx: 0.2, fz: 0.56, hz: -0.62, legW: 0.085, upF: 0.42, upH: 0.48, hoof: true, gait: 'gallop',
    pal: Object.assign({ base: 0xf2f0ea, mane: 0xe8e4dc, hoof: 0x3a3430, eye: 0x101014, glint: 0xffffff, nose: 0x9a8a86 }, p || {}),
    tail: { at: [0, 1.42, -0.95], P: chain(curve(t => [0, -t * 0.75 - 0.02, -0.12 - t * 0.35 + t * t * 0.15], 8), 0.11, 0.05, { col: 'mane', k: 0.05 }) }
  }, [
    ell(0, 1.26, 0.02, 0.36, 0.4, 0.8, { col: 'base' }), ell(0, 1.24, 0.52, 0.35, 0.44, 0.38, { col: 'base', k: 0.15 }), ell(0, 1.3, -0.58, 0.37, 0.41, 0.4, { col: 'base', k: 0.15 }),
    cone([0, 1.42, 0.7], [0, 1.98, 1.08], 0.25, 0.15, { col: 'base', k: 0.14 }),
    cone([0, 2.02, 1.1], [0, 1.72, 1.6], 0.155, 0.1, { col: 'base', k: 0.08 }), ell(0, 1.92, 1.22, 0.14, 0.16, 0.18, { col: 'base', k: 0.06 }),
    ell(0, 1.68, 1.6, 0.095, 0.085, 0.09, { col: 'nose', k: 0.05 }),
    ...mir([cone([0.07, 2.12, 1.06], [0.09, 2.32, 1.02], 0.045, 0.012, { col: 'base', k: 0.025 })]),
    ...chain(curve(t => [0, 2.12 - t * 0.6, 1.02 - t * 0.42], 8), 0.07, 0.09, { col: 'mane', k: 0.05 }),
    ...eyes(0.1, 1.98, 1.28, 0.038)
  ]);
  /* 牛類(公牛、水牛、野牛、牛):寬額、口鼻、粗腿、短蹄;o.hump 野牛隆肩 */
  SP.bull = (p, o) => { o = o || {}; const hornCol = 'horn'; return quadSpec('bull', {
    h: 0.86, hipY: 0.88, lx: 0.26, fz: 0.55, hz: -0.6, legW: 0.11, upF: 0.36, upH: 0.4, hoof: true, gait: o.gait || 'charge',
    pal: Object.assign({ base: 0x5a3a24, belly: 0x7a5236, horn: 0xeee4c8, hoof: 0x2a2220, eye: 0x0c0a08, glint: 0xffffff, nose: 0x2a2220, hump: 0x3a2618 }, p || {}),
    tail: { at: [0, 1.1, -0.98], P: [...chain(curve(t => [0, -t * 0.6, -t * 0.12], 6), 0.045, 0.03, { col: 'base' }), ell(0, -0.66, -0.13, 0.07, 0.14, 0.07, { col: 'hump' })] }
  }, [
    ell(0, 1.0, 0, 0.46, 0.5, 0.85, { col: 'base' }), ell(0, 1.04, 0.5, 0.45, 0.55, 0.42, { col: 'base', k: 0.15 }), ell(0, 0.78, 0.1, 0.38, 0.3, 0.6, { col: 'belly', k: 0.2 }),
    ...(o.hump ? [ell(0, 1.42, 0.35, 0.34, 0.34, 0.45, { col: 'hump', k: 0.2 }), ell(0, 1.2, 0.72, 0.38, 0.42, 0.3, { col: 'hump', k: 0.2 })] : []),
    cone([0, 1.12, 0.78], [0, 0.98, 1.12], 0.3, 0.24, { col: 'base', k: 0.12 }),
    ell(0, 0.98, 1.16, 0.24, 0.26, 0.22, { col: 'base', k: 0.08 }), ell(0, 0.8, 1.32, 0.19, 0.15, 0.15, { col: 'nose', k: 0.07 }),
    ...mir([ell(0.24, 1.08, 1.08, 0.12, 0.05, 0.07, { col: 'base', k: 0.03 })]),
    ...mir(curveHorn(1, [0.17, 1.14, 1.12], 0.6, 0.55, 0.45, 0.07, 0.018, hornCol)),
    ...eyes(0.16, 1.04, 1.28, 0.04)
  ]); };
  /* 羊(牡羊 / 山羊):o.ram 大捲角,o.goat 後彎角 + 鬍子 */
  SP.ram = (p, o) => { o = o || {}; return quadSpec('ram', {
    h: 0.78, hipY: 0.8, lx: 0.2, fz: 0.42, hz: -0.46, legW: 0.07, upF: 0.32, upH: 0.36, hoof: true, gait: o.gait || 'charge',
    pal: Object.assign({ base: 0xf0e8d8, face: 0xd8c8b0, horn: 0xc8a050, hoof: 0x3a3028, eye: 0x1a1410, glint: 0xffffff, nose: 0x6a5048 }, p || {}),
    tail: { at: [0, 1.08, -0.68], P: [ell(0, -0.06, -0.04, 0.08, 0.12, 0.08, { col: 'base' })] }
  }, [
    ell(0, 1.0, 0, 0.38, 0.38, 0.62, { col: 'base' }), ell(0, 1.02, 0.4, 0.34, 0.38, 0.32, { col: 'base', k: 0.15 }),
    ...(o.goat ? [] : curve(t => sph(Math.sin(t * 23) * 0.3, 1.0 + Math.cos(t * 17) * 0.3, -0.5 + t, 0.12, { col: 'base', k: 0.1 }), 9)),
    cone([0, 1.15, 0.55], [0, 1.32, 0.82], 0.17, 0.13, { col: 'face', k: 0.1 }),
    cone([0, 1.35, 0.82], [0, 1.12, 1.15], 0.13, 0.075, { col: 'face', k: 0.07 }), ell(0, 1.09, 1.16, 0.075, 0.06, 0.07, { col: 'nose', k: 0.04 }),
    ...mir([ell(0.16, 1.32, 0.82, 0.11, 0.035, 0.05, { col: 'face', k: 0.02 })]),
    ...(o.goat ? [...mir(chain(curve(t => [0.06 + t * 0.12, 1.42 + Math.sin(t * 1.6) * 0.38, 0.84 - t * 0.55], 8), 0.05, 0.012, { col: 'horn', k: 0.012 })), cone([0, 1.08, 1.02], [0, 0.88, 0.98], 0.05, 0.015, { col: 'face', k: 0.03 })]
      : mir(spiralHorn(1, [0.1, 1.36, 0.78], 0.32, 1.05, 0.085, 0.025, 'horn'))),
    ...eyes(0.1, 1.32, 0.98, 0.032)
  ]); };
  /* 豬:圓身、豬鼻、垂耳、短腿、捲尾 */
  SP.pig = (p) => quadSpec('pig', {
    h: 0.42, hipY: 0.46, lx: 0.22, fz: 0.42, hz: -0.42, legW: 0.075, upF: 0.2, upH: 0.22, hoof: true, gait: 'trot',
    pal: Object.assign({ base: 0xf0b4b0, snout: 0xe08a88, hoof: 0x6a4a48, eye: 0x18100e, glint: 0xffffff, ear: 0xe89a98 }, p || {}),
    tail: { at: [0, 0.72, -0.72], P: chain(curve(t => [Math.sin(t * TAU * 1.5) * 0.06, Math.cos(t * TAU * 1.5) * 0.06 + t * 0.05, -t * 0.12], 10), 0.025, 0.015, { col: 'base' }) }
  }, [
    ell(0, 0.68, 0, 0.42, 0.4, 0.68, { col: 'base' }),
    ell(0, 0.74, 0.62, 0.3, 0.3, 0.28, { col: 'base', k: 0.12 }), cone([0, 0.72, 0.78], [0, 0.66, 1.0], 0.16, 0.13, { col: 'base', k: 0.06 }),
    ell(0, 0.66, 1.0, 0.13, 0.11, 0.05, { col: 'snout', k: 0.02 }), ...mir([sph(0.045, 0.66, 1.05, 0.025, { col: 'eye', k: 0.005, neg: true })]),
    ...mir([ell(0.2, 0.98, 0.66, 0.1, 0.04, 0.14, { col: 'ear', k: 0.02 })]),
    ...eyes(0.13, 0.84, 0.86, 0.03)
  ]);
  /* 貓科(老虎、獅子):長身、肩胛、大腳掌、長尾;o.lion 鬃毛 */
  SP.cat = (p, o) => { o = o || {}; const lion = !!o.lion; return quadSpec(lion ? 'lion' : 'tiger', {
    h: 0.68, hipY: 0.74, lx: 0.2, fz: 0.5, hz: -0.55, legW: 0.095, upF: 0.32, upH: 0.36, paw: true, gait: o.gait || 'pounce',
    pal: Object.assign(lion ? { base: 0xd8a45a, belly: 0xf0d8a8, mane: 0x8a4a1a, nose: 0x3a2420, eye: 0x241a08, glint: 0xffffff, tuft: 0x6a3410 }
      : { base: 0xe8822a, belly: 0xf8f0e0, stripe: 0x1a120c, nose: 0xd08a80, eye: 0x2a2008, glint: 0xffffff, tuft: 0x1a120c }, p || {}),
    pat: lion ? null : (x, y, z, c, nx, ny, nz, PL) => { if (c[0] < c[2] * 3) return c; const s = Math.sin(z * 16 + Math.sin(y * 9) * 1.4 + Math.abs(x) * 3); return s > 0.72 && y > 0.5 ? PL.stripe : c; },
    tail: { at: [0, 0.98, -0.88], P: [...chain(curve(t => [0, 0.1 * Math.sin(t * 3) - t * 0.35, -t * 0.85], 10), 0.06, 0.04, { col: 'base' }), ...(lion ? [ell(0, -0.32, -0.88, 0.07, 0.1, 0.1, { col: 'tuft' })] : [])] }
  }, [
    ell(0, 0.95, 0.02, 0.32, 0.34, 0.75, { col: 'base' }), ell(0, 0.98, 0.45, 0.3, 0.38, 0.34, { col: 'base', k: 0.14 }), ell(0, 0.98, -0.5, 0.3, 0.33, 0.32, { col: 'base', k: 0.14 }),
    ell(0, 0.78, 0.05, 0.24, 0.18, 0.6, { col: 'belly', k: 0.16 }),
    cone([0, 1.08, 0.62], [0, 1.22, 0.86], 0.2, 0.17, { col: 'base', k: 0.12 }),
    ell(0, 1.22, 0.96, 0.2, 0.19, 0.2, { col: 'base', k: 0.08 }), ell(0, 1.12, 1.14, 0.12, 0.1, 0.11, { col: 'belly', k: 0.06 }), ell(0, 1.17, 1.22, 0.05, 0.035, 0.035, { col: 'nose', k: 0.02 }),
    ell(0, 1.05, 1.1, 0.09, 0.05, 0.08, { col: 'belly', k: 0.05 }),
    ...mir([cone([0.13, 1.36, 0.92], [0.16, 1.46, 0.9], 0.06, 0.025, { col: lion ? 'base' : 'base', k: 0.02 })]),
    ...(lion ? [...curve(t => { const a = t * TAU; return ell(Math.sin(a) * 0.24, 1.2 + Math.cos(a) * 0.24, 0.84 - Math.abs(Math.cos(a)) * 0.04, 0.16, 0.16, 0.18, { col: 'mane', k: 0.08 }); }, 13), ell(0, 1.12, 0.66, 0.3, 0.36, 0.26, { col: 'mane', k: 0.12 })] : []),
    ...eyes(0.09, 1.28, 1.1, 0.03)
  ]); };
  /* 犬:尖吻、立耳、捲尾 */
  SP.dog = (p) => quadSpec('dog', {
    h: 0.58, hipY: 0.62, lx: 0.15, fz: 0.42, hz: -0.42, legW: 0.065, upF: 0.28, upH: 0.32, paw: true, gait: 'gallop',
    pal: Object.assign({ base: 0xc08040, belly: 0xf0e0c0, nose: 0x141010, eye: 0x1a1008, glint: 0xffffff, ear: 0x8a5428 }, p || {}),
    tail: { at: [0, 0.86, -0.66], P: chain(curve(t => [0, t * 0.3, -t * 0.25 + t * t * 0.2], 6), 0.05, 0.03, { col: 'base' }) }
  }, [
    ell(0, 0.82, 0, 0.24, 0.27, 0.6, { col: 'base' }), ell(0, 0.84, 0.38, 0.24, 0.3, 0.26, { col: 'base', k: 0.12 }), ell(0, 0.7, 0.32, 0.17, 0.18, 0.22, { col: 'belly', k: 0.12 }),
    cone([0, 0.95, 0.5], [0, 1.12, 0.72], 0.15, 0.12, { col: 'base', k: 0.1 }),
    ell(0, 1.14, 0.78, 0.15, 0.14, 0.15, { col: 'base', k: 0.07 }), cone([0, 1.08, 0.86], [0, 1.03, 1.1], 0.08, 0.055, { col: 'belly', k: 0.05 }), sph(0, 1.05, 1.12, 0.03, { col: 'nose', k: 0.01 }),
    ...mir([cone([0.08, 1.24, 0.74], [0.1, 1.42, 0.72], 0.05, 0.012, { col: 'ear', k: 0.015 })]),
    ...eyes(0.07, 1.18, 0.9, 0.024)
  ]);
  /* 兔:圓背、大後腿、長耳、短尾(跳躍) */
  SP.rabbit = (p) => quadSpec('rabbit', {
    h: 0.3, hipY: 0.36, lx: 0.12, fz: 0.25, hz: -0.22, legW: 0.05, upF: 0.15, upH: 0.15, paw: true, gait: 'hop',
    pal: Object.assign({ base: 0xf4f2f0, inner: 0xf0b8c0, nose: 0xe08890, eye: 0xc02040, glint: 0xffffff }, p || {}),
    tail: { at: [0, 0.58, -0.42], P: [sph(0, 0, -0.03, 0.08, { col: 'base' })] }
  }, [
    ell(0, 0.55, -0.08, 0.24, 0.27, 0.36, { col: 'base' }), ell(0, 0.42, -0.2, 0.2, 0.2, 0.2, { col: 'base', k: 0.1 }), ...mir([ell(0.15, 0.4, -0.22, 0.1, 0.17, 0.2, { col: 'base', k: 0.08 })]),
    ell(0, 0.68, 0.22, 0.16, 0.16, 0.17, { col: 'base', k: 0.1 }), ell(0, 0.62, 0.34, 0.08, 0.07, 0.07, { col: 'base', k: 0.05 }), sph(0, 0.65, 0.4, 0.02, { col: 'nose', k: 0.005 }),
    ...mir([ell(0.05, 0.98, 0.14, 0.05, 0.24, 0.03, { col: 'inner', k: 0.03 }), ell(0.05, 0.98, 0.135, 0.06, 0.25, 0.035, { col: 'base', k: 0.02 })]),
    ...eyes(0.1, 0.72, 0.3, 0.025)
  ]);
  /* 鼠:尖鼻、圓耳、細長尾 */
  SP.rat = (p) => quadSpec('rat', {
    h: 0.13, hipY: 0.16, lx: 0.09, fz: 0.15, hz: -0.14, legW: 0.03, upF: 0.07, upH: 0.07, paw: true, gait: 'scurry',
    pal: Object.assign({ base: 0x8a8a94, belly: 0xd8d4d0, ear: 0xe8b0b8, nose: 0xe08890, eye: 0x080808, glint: 0xffffff, tail: 0xd8a8a8 }, p || {}),
    tail: { at: [0, 0.2, -0.3], P: chain(curve(t => [Math.sin(t * 4) * 0.06, 0.02 - t * 0.1, -t * 0.55], 10), 0.025, 0.008, { col: 'tail' }) }
  }, [
    ell(0, 0.22, -0.02, 0.14, 0.13, 0.27, { col: 'base' }), ell(0, 0.16, 0, 0.1, 0.07, 0.2, { col: 'belly', k: 0.06 }),
    cone([0, 0.26, 0.16], [0, 0.2, 0.42], 0.1, 0.025, { col: 'base', k: 0.06 }), sph(0, 0.2, 0.43, 0.018, { col: 'nose', k: 0.004 }),
    ...mir([ell(0.075, 0.34, 0.17, 0.055, 0.055, 0.015, { col: 'ear', k: 0.012 })]),
    ...eyes(0.055, 0.28, 0.28, 0.018)
  ]);

  /* ───────── 鳥類:身體 SDF + 羽翼(一根一根的羽毛,初級飛羽 / 次級飛羽 / 覆羽三層) ───────── */
  const featherGeo = (L, W) => { const k = 'f' + L.toFixed(2) + W.toFixed(2); if (CACHE[k]) return CACHE[k]; const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(W, L * 0.35, W * 0.35, L); s.lineTo(0, L * 1.02); s.lineTo(-W * 0.25, L * 0.96); s.quadraticCurveTo(-W * 0.6, L * 0.4, 0, 0); const g = new THREE.ShapeGeometry(s, 6); g.rotateX(-Math.PI / 2); const n = g.attributes.position.count, c = new Float32Array(n * 3).fill(1); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.userData.shared = true; CACHE[k] = g; return g; };
  /* 一隻翅膀:肩(+X 方向展開)→ 肘 → 腕;羽毛往後(-Z)長。sd = 1 左翼 / -1 右翼 */
  const wing = (sd, span, mat, o) => {
    o = o || {};
    const sh = new THREE.Group(), el = new THREE.Group(), wr = new THREE.Group(), L1 = span * 0.3, L2 = span * 0.32, L3 = span * 0.38;
    const bone = (len, r) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, len, 8), mat.arm); m.rotation.z = -sd * Math.PI / 2; m.position.x = sd * len / 2; return m; };
    sh.add(bone(L1, span * 0.05)); el.position.x = sd * L1; sh.add(el); el.add(bone(L2, span * 0.04)); wr.position.x = sd * L2; el.add(wr); wr.add(bone(L3 * 0.5, span * 0.03));
    const add = (parent, x, len, w, ang, layer) => { const f = new THREE.Mesh(featherGeo(len, w), layer ? mat.covert : mat.feather); f.position.set(sd * x, layer * 0.012 + 0.004 * x, 0.02); f.rotation.y = -sd * ang; f.scale.x = sd; parent.add(f); };
    /* 次級飛羽:沿前臂,往正後方 */
    for (let i = 0; i < 11; i++) add(el, i / 10 * L2, span * (0.3 + 0.04 * i / 10), span * 0.085, 0.05 * i / 10, 0);
    /* 三級飛羽(靠身體) */
    for (let i = 0; i < 5; i++) add(sh, L1 * (0.2 + i * 0.18), span * 0.26, span * 0.07, -0.08, 0);
    /* 初級飛羽:從腕往翼尖散開 */
    for (let i = 0; i < 11; i++) { const t = i / 10; add(wr, t * L3 * 0.55, span * (0.36 + 0.14 * t), span * 0.075, 0.1 + t * 1.15, 0); }
    /* 覆羽兩層 */
    for (let i = 0; i < 10; i++) { const t = i / 9; add(t < 0.5 ? sh : el, (t < 0.5 ? t * 2 * L1 : (t - 0.5) * 2 * L2), span * 0.16, span * 0.07, 0.05, 1); }
    for (let i = 0; i < 6; i++) add(wr, i / 5 * L3 * 0.45, span * 0.2, span * 0.06, 0.2 + i * 0.12, 1);
    sh.userData.flap = (a, fold) => { sh.rotation.z = sd * a; sh.rotation.y = sd * fold * 0.3; el.rotation.y = -sd * fold * 0.9; wr.rotation.y = sd * fold * 1.6; el.rotation.z = sd * a * 0.3; wr.rotation.z = sd * a * 0.25; };
    return sh;
  };
  /* 鳥身:o.crest 雞冠、o.wattle 肉垂、o.legs3 三足(金烏)、o.tail 尾型 'fan' | 'sickle' | 'long' */
  SP.bird = (p, o) => { o = o || {}; const sl = o.slim ? 0.74 : 1; const P = [
    /* slim:金烏、大鵬、鳳這類修長的鳥,身體收窄、胸不鼓 */
    ell(0, 0, 0, 0.22 * sl, 0.24 * sl, 0.42, { col: 'base' }), ell(0, -0.08 * sl, 0.1, 0.19 * sl, 0.2 * sl, 0.28 * (o.slim ? 0.9 : 1), { col: 'breast', k: 0.1 }),
    cone([0, 0.12, 0.28], [0, 0.3, 0.42], 0.13, 0.11, { col: 'base', k: 0.08 }), ell(0, 0.34, 0.46, 0.13, 0.13, 0.14, { col: 'head', k: 0.06 }),
    cone([0, 0.33, 0.56], [0, o.hook ? 0.26 : 0.3, o.beakL || 0.78], 0.045, 0.006, { col: 'beak', k: 0.012 }), ...(o.hook ? [cone([0, 0.3, 0.7], [0, 0.24, 0.76], 0.025, 0.006, { col: 'beak', k: 0.01 })] : []),
    ...eyes(0.08, 0.38, 0.54, 0.024),
    ...(o.crest ? curve(t => sph(0, 0.47 + Math.sin(t * Math.PI) * 0.05, 0.36 + t * 0.2, 0.05, { col: 'crest', k: 0.03 }), 4) : []),
    ...(o.wattle ? [ell(0, 0.22, 0.56, 0.03, 0.06, 0.03, { col: 'crest', k: 0.02 })] : []),
    ...(o.plume ? chain(curve(t => [0, 0.45 + t * 0.25, 0.4 - t * 0.3], 5), 0.03, 0.012, { col: 'crest', k: 0.02 }) : [])
  ];
  const legs = []; const lx = o.legs3 ? [0.09, 0, -0.09] : [0.08, -0.08];
  lx.forEach(x => legs.push(...chain([[x, -0.18, 0.02], [x, -0.34, -0.02], [x, -0.48, 0.03]], 0.035, 0.022, { col: 'leg' }), ...[-0.5, 0, 0.5].map(a => cone([x, -0.48, 0.03], [x + Math.sin(a) * 0.1, -0.5, 0.03 + Math.cos(a) * 0.1], 0.015, 0.008, { col: 'leg', k: 0.008 }))));
  return { kind: 'bird', parts: { body: { at: [0, 0.55, 0], P: P.concat(legs), size: 1.4 } }, pal: Object.assign({ base: 0x1a1a22, breast: 0x22222c, head: 0x1a1a22, beak: 0x2a2a30, eye: 0x080808, glint: 0xffffff, leg: 0x2a2a2a, crest: 0xd02020 }, p || {}), wing: o.wing || {}, tail: o.tail || 'fan', span: o.span || 1.5, size: 1.6 }; };

  /* ───────── 魚類(錦鯉、雙魚、鯨):前身 + 後身(擺尾)+ 鰭片 ───────── */
  /* 鯨(鯤):一整塊流線身體、圓鈍大頭、下顎腹褶、長胸鰭往外後下伸、背上小背鰭、尾柄收細接橫向尾鰭;胸鰭和尾鰭都是實體(不是薄片) */
  const whaleSpec = (p, L) => { const front = [
      ell(0, 0, 0.12 * L, 0.26 * L, 0.25 * L, 0.58 * L, { col: 'base' }), ell(0, -0.01 * L, 0.6 * L, 0.22 * L, 0.2 * L, 0.27 * L, { col: 'base', k: 0.14 * L }),
      ell(0, -0.13 * L, 0.36 * L, 0.21 * L, 0.11 * L, 0.5 * L, { col: 'belly', k: 0.1 * L }), ell(0, -0.07 * L, 0.78 * L, 0.15 * L, 0.06 * L, 0.1 * L, { col: 'belly', k: 0.06 * L }),
      ...eyes(0.2 * L, -0.03 * L, 0.62 * L, 0.024 * L),
      ...mir(curve(t => ell((0.22 + t * 0.34) * L, (-0.12 - t * 0.12) * L, (0.4 - t * 0.2) * L, (0.08 - t * 0.02) * L, 0.026 * L, (0.085 - t * 0.04) * L, { col: 'fin', k: 0.04 * L }), 5))];
    const rear = [ell(0, 0, -0.32 * L, 0.21 * L, 0.2 * L, 0.42 * L, { col: 'base' }), ell(0, -0.08 * L, -0.25 * L, 0.16 * L, 0.1 * L, 0.32 * L, { col: 'belly', k: 0.08 * L }),
      cone([0, 0, -0.6 * L], [0, 0.01 * L, -0.98 * L], 0.14 * L, 0.055 * L, { col: 'base', k: 0.08 * L }), ell(0, 0.2 * L, -0.48 * L, 0.025 * L, 0.07 * L, 0.11 * L, { col: 'base', k: 0.04 * L }),
      ...mir(curve(t => ell((0.02 + t * 0.36) * L, 0.01 * L, (-1.0 - t * 0.1 - t * t * 0.14) * L, (0.075 - t * 0.02) * L, 0.022 * L, (0.1 - t * 0.055) * L, { col: 'fin', k: 0.035 * L }), 6))];
    const pat = (x, y, z, c, nx, ny, nz, PL) => { if (y < -0.12 * L && z > -0.1 * L) { const g = 0.86 + 0.14 * Math.cos(x * 70 / L); return [c[0] * g, c[1] * g, c[2] * g]; } return c; };
    return { kind: 'fish', parts: { body: { at: [0, 0, 0], P: front, size: L * 1.8 }, rear: { parent: 'body', at: [0, 0, -0.15 * L], P: rear, size: L * 1.6 } },
      pal: Object.assign({ base: 0x2a4a70, belly: 0xd8e4ea, fin: 0x2a4a70, eye: 0x101010, glint: 0xffffff }, p || {}), pat, L, whale: true, sdfFins: true, finSoft: false, size: L * 2.2 }; };
  SP.fish = (p, o) => { o = o || {}; const L = o.len || 1.0, wh = o.whale; if (wh) return whaleSpec(p, L); const front = [
    ell(0, 0, 0.1 * L, 0.18 * L, 0.2 * L, 0.42 * L, { col: 'base' }), ell(0, -0.07 * L, 0.18 * L, 0.14 * L, 0.12 * L, 0.32 * L, { col: 'belly', k: 0.08 * L }),
    ell(0, 0.01 * L, 0.46 * L, 0.14 * L, 0.14 * L, 0.14 * L, { col: wh ? 'base' : 'head', k: 0.1 * L }),
    ...(wh ? [ell(0, -0.08 * L, 0.42 * L, 0.17 * L, 0.06 * L, 0.2 * L, { col: 'belly', k: 0.05 * L }), cone([0, -0.02 * L, 0.6 * L], [0, -0.03 * L, 0.6 * L], 0.18 * L, 0.18 * L, { neg: true, k: 0.01, col: 'base' })] : []),
    ...eyes(0.12 * L, 0.04 * L, 0.48 * L, 0.03 * L),
    ...(o.barbel ? mir(chain(curve(t => [0.05 * L + t * 0.06 * L, -0.04 * L - t * 0.08 * L, 0.56 * L + t * 0.05 * L], 4), 0.012 * L, 0.005 * L, { col: 'head', k: 0.005 })) : [])
  ];
  const rear = [ell(0, 0, -0.25 * L, 0.13 * L, 0.15 * L, 0.32 * L, { col: 'base' }), cone([0, 0, -0.45 * L], [0, 0, -0.62 * L], 0.08 * L, 0.035 * L, { col: 'base', k: 0.05 * L })];
  const pat = o.koi ? (x, y, z, c, nx, ny, nz, PL) => { if (c[0] < 0.4) return c; const n = Math.sin(x * 9 / L + 1.3) * Math.sin(z * 7 / L) + Math.sin(z * 4 / L + y * 6 / L); return n > 0.55 ? PL.spot : c; } : o.scales ? (x, y, z, c) => { const s = 0.9 + 0.1 * Math.sin(z * 60 / L) * Math.sin(y * 60 / L + x * 40 / L); return [c[0] * s, c[1] * s, c[2] * s]; } : null;
  return { kind: 'fish', parts: { body: { at: [0, 0, 0], P: front, size: L * 1.2 }, rear: { parent: 'body', at: [0, 0, -0.1 * L], P: rear, size: L } }, pal: Object.assign({ base: 0xf4f0ea, belly: 0xffffff, head: 0xf4f0ea, spot: 0xe0401a, eye: 0x101010, glint: 0xffffff, fin: 0xf8e8d8 }, p || {}), pat, L, whale: wh, finSoft: !wh, size: L * 1.4 }; };

  /* ───────── 龍首(坎水、燭龍、纏龍):長吻、上下顎(可張)、牙、角、鬚、鬃 ───────── */
  SP.dragonHead = (p, o) => { o = o || {}; const P = [
    ell(0, 0, 0, 0.32, 0.3, 0.36, { col: 'base' }), cone([0, 0.02, 0.2], [0, -0.02, 0.85], 0.24, 0.15, { col: 'base', k: 0.1 }),
    ell(0, -0.02, 0.86, 0.17, 0.12, 0.14, { col: 'base', k: 0.06 }), ...mir([sph(0.08, 0.06, 0.95, 0.035, { neg: true, col: 'base' })]),
    ...mir([ell(0.16, 0.18, 0.3, 0.12, 0.06, 0.22, { col: 'scale', k: 0.05 })]),
    ...mir([cone([0.15, 0.12, 0.25], [0.12, 0.17, 0.4], 0.07, 0.03, { neg: true, col: 'base' })]),
    ...mir(chain(curve(t => [0.13 + t * 0.15, 0.22 + t * 0.32, 0.02 - t * 0.55 + t * t * 0.12], 7), 0.07, 0.015, { col: 'horn', k: 0.02 })),
    ...mir(chain(curve(t => [0.09 + t * 0.55, -0.05 - t * 0.25 + Math.sin(t * 6) * 0.06, 0.78 - t * 0.3], 9), 0.018, 0.006, { col: 'whisker', k: 0.008 })),
    ...curve(t => cone([0, 0.24 - t * 0.15, -0.15 - t * 0.35], [0, 0.42 - t * 0.12, -0.3 - t * 0.4], 0.07, 0.01, { col: 'mane', k: 0.03 }), 5),
    ...mir(curve(t => cone([0.26, 0.05 - t * 0.12, -0.05 - t * 0.2], [0.42, 0.12 - t * 0.12, -0.28 - t * 0.2], 0.06, 0.01, { col: 'mane', k: 0.03 }), 3)),
    ...mir(curve(t => cone([0.1 + t * 0.03, -0.1, 0.45 + t * 0.35], [0.1 + t * 0.03, -0.18, 0.45 + t * 0.35], 0.022, 0.004, { col: 'tooth', k: 0.006 }), 4)),
    ...eyes(0.2, 0.15, 0.4, 0.045, 0.008)
  ];
  const jaw = [cone([0, 0, 0], [0, -0.06, 0.6], 0.18, 0.1, { col: 'belly' }), ell(0, -0.04, 0.6, 0.12, 0.06, 0.1, { col: 'belly', k: 0.05 }),
    ...mir(curve(t => cone([0.08 - t * 0.01, 0.02, 0.18 + t * 0.36], [0.08 - t * 0.01, 0.1, 0.18 + t * 0.36], 0.02, 0.004, { col: 'tooth', k: 0.006 }), 4))];
  return { kind: 'head', parts: { body: { at: [0, 0, 0], P, size: 1.6 }, jaw: { parent: 'body', at: [0, -0.16, 0.18], P: jaw, size: 0.9 } }, pal: Object.assign({ base: 0x1a5aa8, belly: 0xd8c890, scale: 0x10406a, horn: 0xe8d8a8, whisker: 0xf0e0b0, mane: 0x80d0ff, tooth: 0xffffff, eye: 0xffd020, glint: 0xffffff }, p || {}), size: 1.6 }; };

  /* ───────── 螃蟹:甲殼、眼柄、兩隻大鉗(可開合)、八隻步足 ───────── */
  SP.crab = (p) => { const P = [ell(0, 0.42, 0, 0.6, 0.2, 0.45, { col: 'base' }), ell(0, 0.5, 0.05, 0.5, 0.12, 0.38, { col: 'shell', k: 0.08 }),
    ...mir([cone([0.12, 0.55, 0.38], [0.15, 0.72, 0.45], 0.03, 0.025, { col: 'base', k: 0.02 }), sph(0.15, 0.74, 0.46, 0.045, { col: 'eye', k: 0.01, sharp: 300 })]),
    ...curve(t => sph(-0.4 + t * 0.8, 0.6 + Math.sin(t * Math.PI) * 0.03, 0.1 + Math.cos(t * 5) * 0.15, 0.05, { col: 'shell', k: 0.06 }), 6)];
    const legs = []; for (let s of [1, -1]) for (let i = 0; i < 4; i++) { const z = 0.2 - i * 0.17, ax = s * 0.5; legs.push(...chain([[ax, 0.4, z], [ax + s * 0.35, 0.58, z - 0.05], [ax + s * 0.62, 0.0, z - 0.1]], 0.045, 0.02, { col: 'base', k: 0.02 })); }
    const claw = (s) => [...chain([[s * 0.45, 0.42, 0.3], [s * 0.6, 0.5, 0.55], [s * 0.5, 0.5, 0.78]], 0.07, 0.08, { col: 'base', k: 0.03 }), ell(s * 0.48, 0.5, 0.88, 0.14, 0.11, 0.17, { col: 'base', k: 0.04 }), cone([s * 0.44, 0.52, 0.98], [s * 0.38, 0.5, 1.2], 0.06, 0.015, { col: 'tip', k: 0.02 })];
    const fing = (s) => [cone([0, 0, 0], [-s * 0.04, -0.02, 0.24], 0.05, 0.012, { col: 'tip', k: 0.02 })];
    return { kind: 'crab', parts: { body: { at: [0, 0, 0], P: P.concat(legs, claw(1), claw(-1)), size: 2.4 }, fingL: { parent: 'body', at: [0.56, 0.44, 0.98], P: fing(1), size: 0.6 }, fingR: { parent: 'body', at: [-0.56, 0.44, 0.98], P: fing(-1), size: 0.6 } },
      pal: Object.assign({ base: 0xc8401a, shell: 0xe05a2a, tip: 0x2a1a14, eye: 0x101010, glint: 0xffffff }, p || {}), size: 2.4 }; };

  /* ───────── 蠍尾:一節一節的甲殼節 + 毒囊 + 彎鉤毒刺;每一節都是關節,可以整條彎下去螫 ───────── */
  SP.scorpTail = (p) => { const n = 6, parts = {}; let parent = null;
    for (let i = 0; i < n; i++) { const r = 0.2 - i * 0.022, L = 0.36 - i * 0.02; parts['s' + i] = { parent, at: parent ? [0, L + 0.04, 0] : [0, 0, 0], P: [ell(0, L * 0.5, 0, r, L * 0.62, r * 0.9, { col: 'base' }), ell(0, L * 0.5, r * 0.4, r * 0.82, L * 0.5, r * 0.5, { col: 'plate', k: 0.04 }), ...mir([cone([r * 0.6, L * 0.85, 0], [r * 0.75, L * 1.02, -0.02], 0.025, 0.005, { col: 'plate', k: 0.01 })])], size: 0.8 }; parent = 's' + i; }
    parts.sting = { parent, at: [0, 0.3, 0], P: [ell(0, 0.1, 0, 0.14, 0.17, 0.14, { col: 'bulb' }), ...chain(curve(t => [0, 0.22 + Math.sin(t * 1.4) * 0.2, Math.sin(t * 1.4) * 0.05 + t * t * 0.32], 7), 0.07, 0.008, { col: 'tip', k: 0.015 })], size: 0.9 };
    return { kind: 'chain', parts, n, pal: Object.assign({ base: 0x3a1450, plate: 0x6a2a8a, bulb: 0x8a30a0, tip: 0x1a0a10 }, p || {}), size: 2 }; };

  /* ───────── 人形(曼納茲雙人、人皇、日王月后、青銅魔像)───────── */
  SP.human = (p, o) => { o = o || {}; const robe = o.robe, gol = o.golem, s = gol ? 1.3 : 1; const P = [
    ell(0, 1.72 * s, 0, 0.13 * s, 0.16 * s, 0.14 * s, { col: 'skin' }), cone([0, 1.55 * s, 0], [0, 1.6 * s, 0], 0.06 * s, 0.06 * s, { col: 'skin' }),
    ell(0, 1.3 * s, 0, (gol ? 0.34 : 0.22) * s, 0.26 * s, (gol ? 0.22 : 0.13) * s, { col: 'cloth', k: 0.08 }),
    ...mir([ell(0.24 * s, 1.44 * s, 0, (gol ? 0.15 : 0.08) * s, (gol ? 0.12 : 0.07) * s, (gol ? 0.15 : 0.08) * s, { col: gol ? 'plate' : 'cloth', k: 0.05 })]),
    ...(robe ? [cone([0, 1.15 * s, 0], [0, 0.05, 0], 0.2 * s, 0.38 * s, { col: 'cloth', k: 0.1 }), cone([0, 1.4 * s, 0.1], [0, 0.4, 0.16], 0.05, 0.12, { col: 'trim', k: 0.03 })]
      : [ell(0, 1.0 * s, 0, 0.18 * s, 0.14 * s, 0.11 * s, { col: 'cloth', k: 0.08 }), ...mir(chain([[0.1 * s, 0.95 * s, 0], [0.11 * s, 0.5 * s, 0.02], [0.11 * s, 0.06, 0]], (gol ? 0.13 : 0.075) * s, (gol ? 0.1 : 0.055) * s, { col: gol ? 'plate' : 'leg', k: 0.04 })), ...mir([ell(0.11 * s, 0.04, 0.06, 0.07 * s, 0.04, 0.12 * s, { col: 'leg', k: 0.03 })])]),
    ...mir(chain([[0.27 * s, 1.42 * s, 0], [0.32 * s, 1.1 * s, 0.04], [0.3 * s, 0.84 * s, 0.12]], (gol ? 0.11 : 0.055) * s, (gol ? 0.09 : 0.045) * s, { col: gol ? 'plate' : 'cloth', k: 0.04 })),
    ...mir([ell(0.3 * s, 0.78 * s, 0.14, (gol ? 0.11 : 0.05) * s, (gol ? 0.1 : 0.06) * s, (gol ? 0.11 : 0.05) * s, { col: 'skin', k: 0.03 })]),
    ...(gol ? [...eyes(0.05 * s, 1.75 * s, 0.11 * s, 0.03 * s)] : [...mir([sph(0.045, 1.75, 0.12, 0.018, { col: 'eye', k: 0.004, sharp: 400 })]), ell(0, 1.71, 0.135, 0.018, 0.03, 0.02, { col: 'skin', k: 0.02 })]),
    ...(o.hair ? [ell(0, 1.8, -0.03, 0.145, 0.13, 0.15, { col: 'hair', k: 0.04 }), ...(o.long ? [cone([0, 1.75, -0.08], [0, 1.35, -0.12], 0.13, 0.1, { col: 'hair', k: 0.06 })] : [])] : []),
    ...(o.crown ? curve(t => { const a = t * TAU; return cone([Math.sin(a) * 0.12, 1.86, Math.cos(a) * 0.12], [Math.sin(a) * 0.13, 1.98, Math.cos(a) * 0.13], 0.025, 0.006, { col: 'crown', k: 0.01 }); }, 7).concat([cone([0, 1.84, 0], [0, 1.87, 0], 0.14, 0.14, { col: 'crown', k: 0.01 })]) : [])
  ]; return { kind: 'human', parts: { body: { at: [0, 0, 0], P, size: 2.4 * s } }, pal: Object.assign({ skin: 0xf0c8a0, cloth: 0x4a6aa8, trim: 0xe0c060, leg: 0x3a3a48, hair: 0x2a1a10, crown: 0xf0c040, eye: 0x101010, glint: 0xffffff, plate: 0x8a6a30 }, p || {}), size: 2.4 * s }; };

  /* 魔像:厚肩、桶胸、長臂垂到膝、短腿、小頭盔、發光眼 */
  SP.golem = (p) => ({ kind: 'human', parts: { body: { at: [0, 0, 0], P: [
    ell(0, 1.55, 0, 0.55, 0.45, 0.38, { col: 'plate' }), ell(0, 1.15, 0, 0.42, 0.35, 0.3, { col: 'base', k: 0.12 }), ell(0, 0.85, 0, 0.36, 0.2, 0.26, { col: 'plate', k: 0.08 }),
    ...mir([ell(0.6, 1.72, 0, 0.3, 0.26, 0.3, { col: 'plate', k: 0.08 })]), ell(0, 1.98, 0.08, 0.2, 0.2, 0.2, { col: 'plate', k: 0.08 }), ell(0, 2.02, 0.12, 0.17, 0.06, 0.14, { col: 'dark', k: 0.03 }),
    ...mir(chain([[0.68, 1.65, 0], [0.8, 1.2, 0.08], [0.78, 0.72, 0.2]], 0.2, 0.17, { col: 'base', k: 0.05 })), ...mir([ell(0.78, 0.62, 0.24, 0.2, 0.18, 0.2, { col: 'plate', k: 0.05 }), ell(0.8, 1.2, 0.08, 0.17, 0.17, 0.17, { col: 'plate', k: 0.04 })]),
    ...mir(chain([[0.22, 0.8, 0], [0.26, 0.42, 0.04], [0.26, 0.08, 0.02]], 0.2, 0.17, { col: 'base', k: 0.05 })), ...mir([ell(0.26, 0.06, 0.08, 0.2, 0.08, 0.26, { col: 'plate', k: 0.04 }), ell(0.26, 0.44, 0.06, 0.15, 0.14, 0.15, { col: 'plate', k: 0.04 })]),
    ...mir([sph(0.08, 2.03, 0.27, 0.04, { col: 'eye', k: 0.005, sharp: 400 })]), ...curve(t => sph(-0.25 + t * 0.5, 1.4, 0.36, 0.04, { col: 'rivet', k: 0.01 }), 4)
  ], size: 3 } }, pal: Object.assign({ base: 0x6a4a28, plate: 0xa07a38, dark: 0x1a120a, eye: 0x40e0ff, glint: 0xffffff, rivet: 0xe0c070 }, p || {}), size: 3 });
  /* 人面獅身(塔羅戰車拉車的黑白斯芬克斯):獅身 + 人頭 + 埃及頭巾 */
  SP.sphinx = (p) => { const base = SP.cat(Object.assign({ base: 0x2a2a30, belly: 0x3a3a42 }, p || {}), { gait: 'trot' }); const head = [ell(0, 1.3, 0.92, 0.17, 0.2, 0.17, { col: 'skin' }), ...mir([sph(0.06, 1.33, 1.06, 0.022, { col: 'eye', k: 0.004, sharp: 400 })]),
      cone([0, 1.45, 0.88], [0, 1.0, 0.7], 0.22, 0.3, { col: 'cloth', k: 0.05 }), ...mir([cone([0.17, 1.35, 0.9], [0.24, 0.95, 0.82], 0.08, 0.13, { col: 'cloth', k: 0.04 })]), ell(0, 1.52, 0.9, 0.2, 0.08, 0.2, { col: 'gold', k: 0.03 })];
    base.parts.body.P = base.parts.body.P.filter(q => !(q.c && q.c[2] > 0.8) && !(q.a && q.a[2] > 0.8) && !(q.c && q.c[2] > 0.6 && q.c[1] > 1.1)).concat(head);
    base.pal = Object.assign(base.pal, { skin: (p && p.skin) || 0x3a3a40, cloth: (p && p.cloth) || 0xe0c060, gold: 0xf0c040, stripe: 0x000000 }); base.pat = (x, y, z, c, nx, ny, nz, PL) => (y > 1.0 && z > 0.6 && c[0] > 0.3 && Math.sin(y * 40) > 0.5 ? PL.gold : c); return base; };
  /* 摩羯:山羊的前半身 + 魚尾(一節一節捲起來) */
  SP.capricorn = (p) => { const g = SP.ram(Object.assign({ base: 0x6a7a80, face: 0x8a9aa0, horn: 0xd8c890 }, p || {}), { goat: 1, gait: 'charge' }); g.parts.body.P = g.parts.body.P.filter(q => !((q.c && q.c[2] < -0.2) || (q.a && q.a[2] < -0.2))).concat(chain(curve(t => [Math.sin(t * 3) * 0.1, 1.0 - t * 0.5 + Math.sin(t * 4) * 0.2, -0.2 - t * 1.1], 10), 0.3, 0.07, { col: 'scale', k: 0.08 }), [ell(0, 0.72, -1.32, 0.3, 0.05, 0.16, { col: 'fin', k: 0.03 })]);
    delete g.parts.thighHL; delete g.parts.thighHR; delete g.parts.shinHL; delete g.parts.shinHR; delete g.parts.tail; g.pal = Object.assign(g.pal, { scale: 0x2a7a8a, fin: 0x60c0c8 }); g.pat = (x, y, z, c) => (z < -0.3 ? [c[0] * (0.85 + 0.15 * Math.sin(z * 50)), c[1], c[2]] : c); return g; };
  /* ───────── 巨手(乾天之掌、巨人石拳):o.fist 握拳 ───────── */
  SP.hand = (p, o) => { o = o || {}; const fist = !!o.fist, P = [ell(0, 0, 0, 0.42, 0.16, 0.4, { col: 'base' }), cone([0, 0, -0.32], [0, 0, fist ? -0.62 : -0.9], 0.3, 0.27, { col: 'base', k: 0.12 })];
    [[-0.29, 0.62, -0.12], [-0.1, 0.72, -0.04], [0.1, 0.68, 0.04], [0.28, 0.54, 0.14]].forEach(([x, L, sp]) => { const ex = x + sp * L; const seg = fist ? [[x, 0, 0.34], [x, 0.02, 0.5], [x, -0.16, 0.56], [x, -0.24, 0.4]] : [[x, 0, 0.34], [x + sp * L * 0.4, 0.03, 0.34 + L * 0.42], [x + sp * L * 0.75, 0.02, 0.34 + L * 0.76], [ex, -0.01, 0.34 + L]]; P.push(...chain(seg, 0.085, 0.062, { col: 'base', k: 0.025 })); seg.slice(1, 3).forEach(q => P.push(ell(q[0], q[1] + 0.04, q[2], 0.07, 0.05, 0.06, { col: 'knuckle', k: 0.03 }))); if (!fist) P.push(ell(ex, 0.035, 0.34 + L - 0.04, 0.055, 0.022, 0.07, { col: 'nail', k: 0.015 })); });
    const th = fist ? [[-0.38, 0, 0.0], [-0.5, -0.04, 0.22], [-0.32, -0.14, 0.42], [-0.16, -0.18, 0.48]] : [[-0.38, 0, 0.0], [-0.6, 0.02, 0.18], [-0.82, 0.04, 0.34], [-0.96, 0.04, 0.48]]; P.push(...chain(th, 0.12, 0.075, { col: 'base', k: 0.035 })); P.push(ell(-0.34, -0.02, 0.06, 0.16, 0.12, 0.22, { col: 'base', k: 0.1 }));
    return { kind: 'hand', parts: { body: { at: [0, 0, 0], P, size: 2.2 } }, pal: Object.assign({ base: 0x9a7a40, knuckle: 0xb89050, nail: 0xd8c070 }, p || {}), size: 2.2 }; };

  /* ───────── 戰鎚(雷神之鎚、錫匠鎚、雷霆鎚):方正槌頭有倒角與金屬箍,皮革纏柄,柄尾吊環;
     槌頭橫在 X 軸,柄朝 -Y,握點在原點,槌面朝 ±X ───────── */
  SP.hammer = (p, o) => { o = o || {}; const L = o.len || 1.0, hw = o.head || 0.48, P = [
      box(0, 0.62 * L, 0, hw, 0.24, 0.22, 0.05, { col: 'head', k: 0.02 }),
      box(-hw + 0.03, 0.62 * L, 0, 0.05, 0.27, 0.25, 0.04, { col: 'band', k: 0.015 }), box(hw - 0.03, 0.62 * L, 0, 0.05, 0.27, 0.25, 0.04, { col: 'band', k: 0.015 }),
      box(0, 0.62 * L, 0, 0.12, 0.26, 0.24, 0.03, { col: 'band', k: 0.015 }),
      sph(-hw - 0.03, 0.62 * L, 0, 0.17, { neg: 1, k: 0.02 }), sph(hw + 0.03, 0.62 * L, 0, 0.17, { neg: 1, k: 0.02 }),
      cone([0, 0.42 * L, 0], [0, -0.5 * L, 0], 0.075, 0.065, { col: 'wood', k: 0.02 })];
    for (let i = 0; i < 7; i++) P.push(ell(0, -0.42 * L + i * 0.09 * L, 0, 0.085, 0.035, 0.085, { col: 'grip', k: 0.012 }));
    P.push(sph(0, -0.56 * L, 0, 0.09, { col: 'band', k: 0.03 }), cone([0, -0.62 * L, 0], [0, -0.74 * L, 0], 0.03, 0.03, { col: 'band', k: 0.01 }));
    if (o.spike) P.push(cone([0, 0.86 * L, 0], [0, 1.02 * L, 0], 0.07, 0.01, { col: 'band', k: 0.02 }));
    return { kind: 'hammer', parts: { body: { at: [0, 0, 0], P, size: 1.6 * L } }, pal: Object.assign({ head: 0x8a9098, band: 0xc8a040, wood: 0x5a3a20, grip: 0x3a2418 }, p || {}), size: 1.6 * L }; };

  /* ───────── 猴(靈猴):半蹲、長臂、圓頭大耳、淺色臉與口鼻、長尾上捲;頭戴金箍,右手握棍的位置在 (0.34, 0.6, 0.15) ───────── */
  SP.monkey = (p, o) => { o = o || {}; const P = [
      ell(0, 0.56, -0.02, 0.19, 0.25, 0.16, { col: 'fur', k: 0.1 }), ell(0, 0.53, 0.07, 0.13, 0.17, 0.1, { col: 'face', k: 0.06 }),
      ell(0, 0.76, 0.0, 0.16, 0.08, 0.12, { col: 'fur', k: 0.08 }),
      sph(0, 0.96, 0.03, 0.165, { col: 'fur', k: 0.06 }), ell(0, 0.93, 0.115, 0.12, 0.115, 0.075, { col: 'face', k: 0.04 }),
      ell(0, 0.875, 0.165, 0.075, 0.05, 0.055, { col: 'face', k: 0.03 }), ell(0, 1.0, 0.13, 0.11, 0.028, 0.05, { col: 'fur', k: 0.03 }),
      sph(0, 0.88, 0.215, 0.012, { col: 'nose', k: 0.005 }), ell(0, 0.845, 0.19, 0.04, 0.008, 0.02, { col: 'nose', k: 0.006 }),
      ...mir([sph(0.175, 0.96, 0.0, 0.065, { col: 'face', k: 0.03 }), ell(0.185, 0.96, 0.02, 0.035, 0.045, 0.015, { col: 'inner', k: 0.01 })]),
      ...eyes(0.05, 0.965, 0.17, 0.022),
      ...mir(chain([[0.1, 0.4, -0.02], [0.17, 0.25, 0.1], [0.13, 0.05, 0.0]], 0.075, 0.05, { col: 'fur', k: 0.04 })), ...mir([ell(0.13, 0.025, 0.07, 0.06, 0.028, 0.1, { col: 'face', k: 0.02 })]),
      ...chain([[-0.17, 0.72, 0], [-0.27, 0.5, 0.05], [-0.25, 0.3, 0.12]], 0.055, 0.042, { col: 'fur', k: 0.035 }), ell(-0.25, 0.26, 0.13, 0.045, 0.05, 0.045, { col: 'face', k: 0.02 }),
      ...chain([[0.17, 0.72, 0], [0.29, 0.7, 0.1], [0.33, 0.61, 0.15]], 0.055, 0.042, { col: 'fur', k: 0.035 }), ell(0.34, 0.6, 0.15, 0.05, 0.055, 0.05, { col: 'face', k: 0.02 }),
      ...chain([[0, 0.38, -0.13], [0, 0.22, -0.32], [0.08, 0.24, -0.52], [0.17, 0.45, -0.6], [0.14, 0.66, -0.52], [0.06, 0.7, -0.42]], 0.042, 0.022, { col: 'fur', k: 0.02 })];
    if (o.band !== 0) curve(t => { const a = t * TAU; return sph(Math.sin(a) * 0.168, 1.035, 0.03 + Math.cos(a) * 0.16, 0.026, { col: 'band', k: 0.02 }); }, 18).forEach(q => P.push(q));
    return { kind: 'monkey', parts: { body: { at: [0, 0, 0], P, size: 1.3 } }, pal: Object.assign({ fur: 0xb07a30, face: 0xf0c8a0, inner: 0xd89880, nose: 0x5a3020, band: 0xf0c040, eye: 0x101010, glint: 0xffffff }, p || {}), size: 1.3 }; };

  /* ───────── 蛇頭(纏蛇、騰蛇):吻、眼、信子 ───────── */
  SP.snakeHead = (p) => ({ kind: 'head', parts: { body: { at: [0, 0, 0], P: [
      ell(0, 0, 0, 0.125, 0.08, 0.2, { col: 'base' }), ell(0, -0.01, 0.15, 0.075, 0.05, 0.11, { col: 'base', k: 0.06 }), ell(0, -0.045, 0.05, 0.1, 0.035, 0.19, { col: 'belly', k: 0.04 }),
      ...mir([ell(0.07, 0.045, 0.06, 0.04, 0.022, 0.07, { col: 'base', k: 0.03 }), sph(0.03, 0.0, 0.255, 0.009, { col: 'tongue', k: 0.004 })]),
      cone([0, -0.01, -0.1], [0, -0.02, -0.36], 0.1, 0.095, { col: 'base', k: 0.06 }), ell(0, -0.05, -0.2, 0.08, 0.04, 0.14, { col: 'belly', k: 0.04 }),
      ...eyes(0.085, 0.035, 0.09, 0.024), ...mir(chain([[0, -0.035, 0.24], [0, -0.04, 0.33], [0.028, -0.045, 0.4]], 0.008, 0.004, { col: 'tongue', k: 0.004 }))], size: 0.9 } },
    pal: Object.assign({ base: 0xc03020, belly: 0xf0c070, eye: 0xf0c000, glint: 0xffffff, tongue: 0xff3060 }, p || {}), size: 0.9 });

  /* ═════════ 道具(0.86):雲、山、海螺、王座、三叉戟、長矛、麥束、禮盒。一樣用距離場做成一整塊有機曲面 ═════════ */
  const mix3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  /* 雲團:扁平雲底 + 上方幾團圓鼓的雲頭,底部帶灰、頂部亮白 */
  SP.cloud = (p, o) => { o = o || {}; const n = o.n || 5, P = [ell(0, 0.05, 0, 0.95, 0.2, 0.5, { col: 'base', k: 0.2 })];
    const puffs = [[-0.55, 0.22, 0.02, 0.34], [0, 0.38, 0.05, 0.46], [0.52, 0.24, -0.04, 0.34], [0.22, 0.5, -0.12, 0.3], [-0.24, 0.44, 0.14, 0.3], [0.75, 0.12, 0.1, 0.24], [-0.8, 0.1, -0.08, 0.24]];
    puffs.slice(0, n + 2).forEach(q => P.push(sph(q[0], q[1], q[2], q[3], { col: 'base', k: 0.16 })));
    return { kind: 'prop', parts: { body: { at: [0, 0, 0], P, size: 2.2 } }, pal: Object.assign({ base: 0xf4f6fa, shade: 0x9aa4b8 }, p || {}),
      pat: (x, y, z, c, nx, ny, nz, PL) => mix3(PL.shade, c, Math.max(0, Math.min(1, (y + 0.05) / 0.35 + ny * 0.25))), size: 2.2 }; };
  /* 山岳:主峰 + 三座副峰 + 山腳,岩層橫紋,山頂積雪、山腳綠 */
  SP.mountain = (p, o) => { o = o || {}; const P = [ell(0, 0.02, 0, 1.45, 0.28, 1.05, { col: 'rock', k: 0.25 }),
      cone([0, 0, 0], [0.05, 1.65, 0.02], 0.95, 0.04, { col: 'rock', k: 0.18 }), cone([-0.75, 0, 0.22], [-0.62, 1.05, 0.12], 0.62, 0.04, { col: 'rock', k: 0.18 }),
      cone([0.7, 0, -0.18], [0.6, 1.22, -0.1], 0.66, 0.04, { col: 'rock', k: 0.18 }), cone([0.12, 0, -0.62], [0.06, 0.92, -0.55], 0.55, 0.04, { col: 'rock', k: 0.18 }),
      cone([-0.3, 0, -0.45], [-0.32, 0.7, -0.4], 0.45, 0.05, { col: 'rock', k: 0.15 })];
    return { kind: 'prop', parts: { body: { at: [0, 0, 0], P, size: 3.2 } }, pal: Object.assign({ rock: 0x7a7468, dark: 0x4a4640, snow: 0xf4f6fa, grass: 0x4a7a3a }, p || {}),
      pat: (x, y, z, c, nx, ny, nz, PL) => { const band = 0.5 + 0.5 * Math.sin(y * 22 + Math.sin(x * 3 + z * 2) * 2); let q = mix3(PL.dark, PL.rock, 0.55 + 0.45 * band);
        if (y > 1.08 - 0.12 * Math.sin(x * 7 + z * 5) && ny > -0.2) q = mix3(q, PL.snow, Math.min(1, (y - 0.95) * 4)); if (y < 0.3) q = mix3(PL.grass, q, Math.max(0, y / 0.3)); return q; }, size: 3.2 }; };
  /* 海螺:圓錐螺旋的螺塔(一圈一圈變小)、喇叭形開口與粉色內緣、螺肩上的小棘 */
  SP.conch = (p, o) => { const P = []; for (let i = 0; i <= 18; i++) { const t = i / 18, an = t * TAU * 2.4, R = 0.34 * (1 - t) + 0.02; P.push(sph(Math.cos(an) * R * 0.55, 0.12 + t * 1.05, Math.sin(an) * R * 0.55, 0.36 * Math.pow(1 - t, 1.1) + 0.03, { col: 'shell', k: 0.08 })); if (i % 2 === 0 && t < 0.8) P.push(cone([Math.cos(an) * R * 0.9, 0.18 + t * 1.05, Math.sin(an) * R * 0.9], [Math.cos(an) * (R * 0.9 + 0.12), 0.24 + t * 1.05, Math.sin(an) * (R * 0.9 + 0.12)], 0.05, 0.008, { col: 'shell', k: 0.03 })); }
    P.push(ell(0.3, 0.2, 0.16, 0.3, 0.34, 0.16, { col: 'lip', k: 0.08 }), ell(0.36, 0.2, 0.22, 0.2, 0.24, 0.12, { neg: 1, k: 0.05 }));
    return { kind: 'prop', parts: { body: { at: [0, 0, 0], P, size: 1.6 } }, pal: Object.assign({ shell: 0xf0dcc0, band: 0xc89060, lip: 0xf4a8a0 }, p || {}),
      pat: (x, y, z, c, nx, ny, nz, PL) => (Math.abs(c[0] - PL.lip[0]) + Math.abs(c[1] - PL.lip[1]) < 0.06 ? c : mix3(PL.band, c, 0.55 + 0.45 * Math.sin(Math.atan2(z, x) * 6 + y * 18))), size: 1.6 }; };
  /* 王座:台座、四腳獅爪、座板與紅坐墊、扶手、高椅背,椅背頂端一輪日盤 + 光芒 */
  SP.throne = (p, o) => { const P = [box(0, 0.06, 0, 0.62, 0.06, 0.56, 0.02, { col: 'gold' }), box(0, 0.5, 0.02, 0.46, 0.07, 0.4, 0.03, { col: 'gold' }), box(0, 0.6, 0.04, 0.4, 0.05, 0.34, 0.04, { col: 'cushion', k: 0.04 }),
      box(0, 1.2, -0.36, 0.44, 0.66, 0.06, 0.03, { col: 'gold' }), box(0, 1.12, -0.3, 0.34, 0.5, 0.02, 0.02, { col: 'cushion' }),
      ...mir([box(0.44, 0.8, 0.02, 0.05, 0.04, 0.38, 0.02, { col: 'gold' }), box(0.44, 0.66, 0.34, 0.045, 0.16, 0.045, 0.02, { col: 'gold' }), sph(0.44, 0.84, 0.4, 0.07, { col: 'gold' }),
        box(0.38, 0.28, 0.33, 0.05, 0.22, 0.05, 0.02, { col: 'gold' }), box(0.38, 0.28, -0.33, 0.05, 0.22, 0.05, 0.02, { col: 'gold' }), sph(0.38, 0.1, 0.37, 0.07, { col: 'gold' })]),
      ell(0, 2.0, -0.38, 0.4, 0.4, 0.06, { col: 'sun', k: 0.03 })];
    for (let i = 0; i < 12; i++) { const an = i / 12 * TAU; P.push(cone([Math.sin(an) * 0.38, 2.0 + Math.cos(an) * 0.38, -0.38], [Math.sin(an) * 0.62, 2.0 + Math.cos(an) * 0.62, -0.38], 0.06, 0.008, { col: 'sun', k: 0.02 })); }
    return { kind: 'prop', parts: { body: { at: [0, 0, 0], P, size: 2.8 } }, pal: Object.assign({ gold: 0xc8962e, cushion: 0xa01828, sun: 0xf8c840 }, p || {}), size: 2.8 }; };
  /* 長柄兵器:three 三叉戟 / two 雙叉戟 / spear 長矛(柳葉矛頭 + 紅纓);握點在原點,尖端朝 +Y */
  SP.polearm = (p, o) => { o = o || {}; const k = o.kind || 'three', P = [cone([0, -1.3, 0], [0, 1.0, 0], 0.045, 0.045, { col: 'shaft', k: 0.01 }), sph(0, -1.32, 0, 0.07, { col: 'metal', k: 0.02 })];
    if (k === 'spear') { P.push(ell(0, 1.32, 0, 0.1, 0.32, 0.025, { col: 'metal', k: 0.02 }), cone([0, 1.0, 0], [0, 1.08, 0], 0.06, 0.06, { col: 'metal', k: 0.01 }));
      for (let i = 0; i < 9; i++) { const an = i / 9 * TAU; P.push(cone([0, 0.98, 0], [Math.sin(an) * 0.12, 0.72, Math.cos(an) * 0.12], 0.035, 0.012, { col: 'tassel', k: 0.03 })); } }
    else { P.push(box(0, 1.0, 0, k === 'two' ? 0.2 : 0.3, 0.04, 0.045, 0.02, { col: 'metal' }), cone([0, 0.95, 0], [0, 1.07, 0], 0.07, 0.05, { col: 'metal', k: 0.02 }));
      const side = (sd) => { P.push(...chain([[sd * (k === 'two' ? 0.18 : 0.28), 1.0, 0], [sd * (k === 'two' ? 0.2 : 0.31), 1.3, 0], [sd * (k === 'two' ? 0.16 : 0.26), 1.62, 0]], 0.04, 0.008, { col: 'metal', k: 0.01 })); P.push(cone([sd * (k === 'two' ? 0.19 : 0.3), 1.42, 0], [sd * (k === 'two' ? 0.1 : 0.2), 1.32, 0], 0.025, 0.004, { col: 'metal', k: 0.008 })); };
      side(1); side(-1); if (k === 'three') { P.push(cone([0, 1.0, 0], [0, 1.78, 0], 0.045, 0.006, { col: 'metal', k: 0.01 }), cone([0, 1.55, 0], [-0.08, 1.45, 0], 0.025, 0.004, { col: 'metal', k: 0.008 })); } }
    return { kind: 'prop', parts: { body: { at: [0, 0, 0], P, size: 1.15 } }, pal: Object.assign({ shaft: 0x4a3020, metal: 0xb8a060, tassel: 0xd01818 }, p || {}), size: 3.4 }; };   /* 網格解析度照細桿來算(size 只拿來決定格子大小),不然細的矛桿會被網格漏掉 */
  /* 麥束:七根麥稈往上散開,每根頂端一支麥穗(兩排麥粒 + 細長麥芒),中段一圈草繩綁住 */
  SP.wheat = (p, o) => { const P = []; for (let s = 0; s < 7; s++) { const an = s / 7 * TAU + 0.3, lean = s === 0 ? 0 : 0.22, bx = Math.sin(an) * lean, bz = Math.cos(an) * lean;
      const top = [bx * 2.2, 1.25 - lean * 0.3, bz * 2.2]; P.push(...chain([[Math.sin(an) * 0.05, 0, Math.cos(an) * 0.05], [bx * 0.4, 0.55, bz * 0.4], top], 0.025, 0.018, { col: 'stalk', k: 0.01 }));
      for (let i = 0; i < 8; i++) { const t = i / 8, y = top[1] + 0.04 + t * 0.34, sd = i % 2 ? 1 : -1, cx = top[0] + bx * t * 0.5, cz = top[2] + bz * t * 0.5;
        P.push(ell(cx + sd * 0.035, y, cz, 0.032, 0.05, 0.028, { col: 'grain', k: 0.015 })); P.push(cone([cx + sd * 0.05, y + 0.03, cz], [cx + sd * 0.12 + bx * 0.3, y + 0.32, cz + bz * 0.3], 0.006, 0.002, { col: 'awn', k: 0.002 })); } }
    curve(t => { const an = t * TAU; return sph(Math.sin(an) * 0.1, 0.5, Math.cos(an) * 0.1, 0.035, { col: 'band', k: 0.02 }); }, 14).forEach(q => P.push(q));
    return { kind: 'prop', parts: { body: { at: [0, 0, 0], P, size: 2.0 } }, pal: Object.assign({ stalk: 0xc8a048, grain: 0xe8b840, awn: 0xf0d080, band: 0x8a5a28 }, p || {}), size: 2.0 }; };
  /* 禮盒:盒身、盒蓋、十字緞帶、頂上一個有厚度的蝴蝶結(兩個環 + 結 + 兩條尾巴) */
  SP.giftBox = (p, o) => { const P = [box(0, 0.33, 0, 0.4, 0.33, 0.4, 0.03, { col: 'box' }), box(0, 0.7, 0, 0.44, 0.07, 0.44, 0.03, { col: 'box' }),
      box(0, 0.4, 0, 0.42, 0.4, 0.07, 0.01, { col: 'ribbon', k: 0.01 }), box(0, 0.4, 0, 0.07, 0.4, 0.42, 0.01, { col: 'ribbon', k: 0.01 }),
      ...mir([ell(0.16, 0.86, 0, 0.17, 0.09, 0.06, { col: 'ribbon', k: 0.03 }), ell(0.17, 0.86, 0, 0.1, 0.045, 0.1, { neg: 1, k: 0.01 }),
        ...chain([[0.04, 0.8, 0.05], [0.12, 0.74, 0.22], [0.16, 0.7, 0.3]], 0.03, 0.025, { col: 'ribbon', k: 0.01 })]), sph(0, 0.83, 0, 0.065, { col: 'ribbon', k: 0.03 })];
    return { kind: 'prop', parts: { body: { at: [0, 0, 0], P, size: 1.4 } }, pal: Object.assign({ box: 0xc02848, ribbon: 0xf0c040 }, p || {}), size: 1.4 }; };

  /* ═════════ 組裝成會動的模型 ═════════ */
  const mkPart = (key, name, part, pal, pat, mat, shape) => {
    const geo = build(key + ':' + name, part.P, pal, pat, part.size || 2, shape + ':' + name);
    const m = new THREE.Mesh(geo, mat); m.name = name; return m;
  };
  /* X.creature(種類, { pal 換色, opt 物種選項, mat 材質選項, s 大小 }) → THREE.Group;userData.anim(t, 速度) 播動作 */
  X.creature = (kind, o) => {
    o = o || {};
    const sp = SP[kind](o.pal, o.opt), key = kind + JSON.stringify(o.pal || {}) + JSON.stringify(o.opt || {});
    X._seenShapes[kind + '#' + JSON.stringify(o.opt || {})] = [kind, o.opt || null];
    const mat = X.creatureMat(Object.assign({ rim: o.rim }, o.mat || {}));
    const root = new THREE.Group(), N = {};
    Object.keys(sp.parts).forEach(nm => { const pt = sp.parts[nm], piv = new THREE.Group(); piv.name = nm; piv.position.fromArray(pt.at); piv.add(mkPart(key, nm, pt, sp.pal, sp.pat, mat, kind + '#' + JSON.stringify(o.opt || {}))); N[nm] = piv; });
    Object.keys(sp.parts).forEach(nm => { const pt = sp.parts[nm]; (pt.parent ? N[pt.parent] : root).add(N[nm]); });
    const ud = root.userData; ud.mats = [mat]; ud.N = N; ud.kind = sp.kind;
    /* 鳥:加翅膀(羽毛用同色系的雙面材質)與尾羽 */
    if (sp.kind === 'bird') {
      const fm = new THREE.MeshStandardMaterial({ color: new THREE.Color(sp.wing.c || sp.pal.base), roughness: 0.7, side: THREE.DoubleSide, transparent: true, emissive: new THREE.Color(sp.wing.e || 0x000000), emissiveIntensity: sp.wing.eI || 0.3 });
      const cm = new THREE.MeshStandardMaterial({ color: new THREE.Color(sp.wing.c2 || sp.wing.c || sp.pal.base), roughness: 0.7, side: THREE.DoubleSide, transparent: true, emissive: new THREE.Color(sp.wing.e || 0x000000), emissiveIntensity: (sp.wing.eI || 0.3) * 0.8 });
      /* 深色羽毛(渡鴉):粗糙度拉高、環境反光壓低,否則側光下整片翅膀反成灰白,跟黑色身體對不起來 */
      [fm, cm].forEach(m => { const c = m.color; if (c.r + c.g + c.b < 0.45) { m.roughness = 0.95; m.envMapIntensity = 0.2; m.color.multiplyScalar(0.6); } });
      ud.mats.push(fm, cm); const wm = { feather: fm, covert: cm, arm: cm };
      ud.wings = [1, -1].map(sd => { const w = wing(sd, sp.span, wm); w.position.set(sd * 0.14, 0.12, 0.12); N.body.add(w); return w; });
      const tl = new THREE.Group(); tl.position.set(0, 0.02, -0.36); N.body.add(tl); ud.tailG = tl;
      const nT = sp.tail === 'long' ? 9 : sp.tail === 'sickle' ? 7 : 7;
      for (let i = 0; i < nT; i++) { const t = i / (nT - 1) - 0.5, L = sp.tail === 'long' ? 1.2 - Math.abs(t) * 0.6 : sp.tail === 'sickle' ? 0.7 - Math.abs(t) * 0.3 : 0.38; const f = new THREE.Mesh(featherGeo(L, sp.tail === 'long' ? 0.11 : 0.08), i % 2 ? cm : fm); f.rotation.order = 'YXZ'; f.rotation.y = t * (sp.tail === 'fan' ? 0.9 : 0.4); f.rotation.x = sp.tail === 'sickle' ? 0.5 + Math.abs(t) * 0.6 : 0.12; tl.add(f); }
    }
    /* 魚:鰭(背鰭、胸鰭、腹鰭、尾鰭) */
    if (sp.kind === 'fish') {
      const L = sp.L, fm = new THREE.MeshStandardMaterial({ color: new THREE.Color(sp.pal.fin), roughness: 0.5, side: THREE.DoubleSide, transparent: true, opacity: sp.finSoft ? 0.85 : 1, emissive: new THREE.Color(sp.pal.fin), emissiveIntensity: 0.15 }); ud.mats.push(fm);
      const fin = (pts, parent, pos, rot) => { const s = new THREE.Shape(); pts.forEach((q, i) => i ? s.lineTo(q[0] * L, q[1] * L) : s.moveTo(q[0] * L, q[1] * L)); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 4), fm); m.position.set(pos[0] * L, pos[1] * L, pos[2] * L); m.rotation.set(rot[0], rot[1], rot[2]); parent.add(m); return m; };
      if (sp.sdfFins) { /* 鯨:鰭都在模型裡 */ } else if (sp.whale) {
        /* 尾鰭:水平兩片(鯨的尾鰭是橫的),往兩側、往後 */
        [1, -1].forEach(sd => fin([[0, -0.04], [sd * 0.2, 0.06], [sd * 0.46, 0.2], [sd * 0.4, 0.04], [sd * 0.12, -0.02], [0, 0.02]], N.rear, [0, 0, -0.6], [-Math.PI / 2, 0, 0]));
        /* 胸鰭:身體兩側往外、往後、略往下 */
        [1, -1].forEach(sd => { const m2 = fin([[0, 0], [sd * 0.34, 0.12], [sd * 0.4, 0.2], [sd * 0.1, 0.12]], N.body, [sd * 0.14, -0.12, 0.3], [-Math.PI / 2, 0, 0]); m2.rotation.z = -sd * 0.35; });
        fin([[0, 0], [-0.12, 0.08], [-0.22, 0.02]], N.rear, [0, 0.14, -0.2], [0, Math.PI / 2, 0]);
      } else {
        fin([[0.3, 0], [0.18, 0.14], [-0.1, 0.17], [-0.3, 0.04], [-0.3, 0]], N.body, [0, 0.17, 0.05], [0, Math.PI / 2, 0]);
        const tf = fin([[0, 0.02], [-0.3, 0.3], [-0.22, 0.05], [-0.34, -0.02], [-0.22, -0.08], [-0.3, -0.32], [0, -0.03]], N.rear, [0, 0, -0.6], [0, Math.PI / 2, 0]); tf.scale.z = 1;
        [1, -1].forEach(sd => { fin([[0, 0], [-0.14, -0.2], [-0.24, -0.16], [-0.08, 0.02]], N.body, [sd * 0.15, -0.1, 0.32], [0, sd * 0.9 + Math.PI / 2, -sd * 0.4]); fin([[0, 0], [-0.12, -0.14], [-0.18, -0.1], [-0.06, 0]], N.body, [sd * 0.08, -0.17, -0.05], [0, sd * 0.6 + Math.PI / 2, -sd * 0.5]); });
      }
    }
    /* 動作 */
    ud.anim = (t, sp1) => {
      const v = sp1 == null ? 1 : sp1;
      if (sp.kind === 'quad') {
        const f = sp.gait === 'gallop' ? 2.2 : sp.gait === 'charge' ? 1.8 : sp.gait === 'pounce' ? 1.6 : sp.gait === 'hop' ? 2.4 : sp.gait === 'scurry' ? 4.5 : 1.4;
        const ph = sp.gait === 'gallop' ? { FL: 0, FR: 0.12, HL: 0.55, HR: 0.67 } : sp.gait === 'hop' ? { FL: 0, FR: 0.02, HL: 0.45, HR: 0.47 } : { FL: 0, FR: 0.5, HL: 0.5, HR: 0 };
        const amp = (sp.gait === 'gallop' ? 0.75 : sp.gait === 'hop' ? 0.9 : 0.55) * Math.min(1, v);
        Object.keys(ph).forEach(L => { const a = (t * f + ph[L]) * TAU, th = N['thigh' + L], sh = N['shin' + L]; if (!th) return; th.rotation.x = Math.sin(a) * amp; const front = L[0] === 'F'; sh.rotation.x = (front ? 1 : -0.8) * Math.max(0, Math.sin(a + 1.2)) * amp * 1.3; });
        N.body.position.y = Math.abs(Math.sin(t * f * TAU)) * 0.06 * Math.min(1, v); N.body.rotation.x = Math.sin(t * f * TAU) * 0.04 * Math.min(1, v);
        if (N.tail) { N.tail.rotation.x = -0.3 - 0.25 * Math.sin(t * f * TAU) * v; N.tail.rotation.y = 0.2 * Math.sin(t * f * TAU * 0.5); }
      } else if (sp.kind === 'bird') {
        const a = Math.sin(t * (v > 0 ? 3.2 : 0) * TAU), fold = v > 0 ? 0.1 + 0.15 * (1 - a) : 1.0;
        ud.wings.forEach(w => w.userData.flap(v > 0 ? 0.15 + a * 0.75 : -0.15, fold));
        N.body.position.y = 0.55 + (v > 0 ? -a * 0.05 : 0); if (ud.tailG) ud.tailG.rotation.x = 0.1 * Math.sin(t * 6);
      } else if (sp.kind === 'fish') {
        N.rear.rotation.y = Math.sin(t * 2.4 * TAU) * 0.5 * Math.max(0.3, v); N.body.rotation.y = -Math.sin(t * 2.4 * TAU) * 0.12;
        if (sp.whale) { N.rear.rotation.y = 0; N.rear.rotation.x = Math.sin(t * 1.2 * TAU) * 0.35; }
      } else if (sp.kind === 'crab') {
        const o2 = Math.max(0, Math.sin(t * 3 * TAU)) * 0.5; N.fingL.rotation.y = o2; N.fingR.rotation.y = -o2; N.body.position.x = Math.sin(t * 2 * TAU) * 0.05; N.body.rotation.z = Math.sin(t * 4 * TAU) * 0.04;
      } else if (sp.kind === 'chain') {
        for (let i = 0; i < sp.n; i++) N['s' + i].rotation.x = (i ? 0.32 : -0.1) * (ud.curl == null ? 1 : ud.curl) + Math.sin(t * 2 + i) * 0.04;
        N.sting.rotation.x = 0.4 * (ud.curl == null ? 1 : ud.curl);
      } else if (sp.kind === 'head') {
        if (N.jaw) N.jaw.rotation.x = 0.15 + 0.35 * Math.max(0, Math.sin(t * 2.2 * TAU)) * v;
      }
    };
    ud.anim(0, 0);
    ud.size = sp.size;
    return root;
  };
  /* 擺進場景:跟 X.pop 一樣彈出,結束時透明度淡出(這類材質沒有溶解參數) */
  X.showCreature = (g, life, upd, o) => {
    o = o || {}; const s = o.s || 1, tin = o.in == null ? 0.18 : o.in, tout = o.out == null ? 0.3 : o.out;
    return X.put(g, life, (k, t) => {
      if (upd) upd(t, k, g);
      g.scale.setScalar(s * (tin > 0 ? X.ease.back(X.seg(t, 0, tin)) : 1) + 0.001);
      const a = 1 - X.seg(t, life - tout, life); (g.userData.mats || []).forEach(m => { m.opacity = a; m.depthWrite = a > 0.6; });
    });
  };
  X.SP = SP;
  /* 正規化:回傳外層群組,裡面的生物縮到高度約 1(X.pop 的 s 就是公尺高);.run(t, 速度) 播動作 */
  const HT = { horse: 2.35, bull: 1.6, ram: 1.55, pig: 1.05, cat: 1.5, dog: 1.45, rabbit: 1.25, rat: 0.45, bird: 1.05, golem: 2.2, human: 2.0, sphinx: 1.6, capricorn: 1.5, hand: 1.0, dragonHead: 1.0, crab: 1.0, scorpTail: 2.4, snakeHead: 0.3 };
  X.beast = (kind, o) => {
    const c = X.creature(kind, o), w = new THREE.Group(); c.scale.setScalar(1 / (HT[kind] || 1)); w.add(c);
    w.userData.mats = c.userData.mats; w.userData.c = c; w.userData.N = c.userData.N;
    w.run = (t, sp) => c.userData.anim(t, sp == null ? 1 : Math.min(1, sp));
    return w;
  };
  /* 單獨一隻翅膀 / 一對翅膀(風之軌跡、有翼之心),羽毛同色系 */
  X.featherWings = (o) => {
    o = o || {}; const g = new THREE.Group();
    const fm = new THREE.MeshStandardMaterial({ color: new THREE.Color(o.c || 0xffffff), roughness: 0.65, side: THREE.DoubleSide, transparent: true, emissive: new THREE.Color(o.e || 0x000000), emissiveIntensity: o.eI == null ? 0.35 : o.eI });
    const cm = new THREE.MeshStandardMaterial({ color: new THREE.Color(o.c2 || o.c || 0xffffff), roughness: 0.65, side: THREE.DoubleSide, transparent: true, emissive: new THREE.Color(o.e || 0x000000), emissiveIntensity: (o.eI == null ? 0.35 : o.eI) * 0.8 });
    const W = [1, -1].map(sd => { const w = wing(sd, o.span || 2, { feather: fm, covert: cm, arm: cm }); w.position.x = sd * (o.gap || 0.1); g.add(w); return w; });
    g.userData.mats = [fm, cm]; g.flap = (a, fold) => W.forEach(w => w.userData.flap(a, fold || 0)); g.flap(0.2, 0);
    return g;
  };
  /* 預先把常用的網格算好(閒置時一隻一隻算),第一次出招就不會卡一下 */
  const WARM = [['horse'], ['bull'], ['ram'], ['cat'], ['dog'], ['pig'], ['rabbit'], ['rat'], ['bird']];
  let wi = 0; const warm = () => { if (wi >= WARM.length) return; try { X.creature(WARM[wi][0]); } catch (e) { } wi++; setTimeout(warm, 120); };
  if (typeof window !== 'undefined' && window.requestIdleCallback) setTimeout(warm, 4000);
  /* 預先建模清單:227 招實際會用到的 48 種形狀(驗收時逐招播放收集到的)。載入兩秒後丟給背景執行緒先算,
     第一次放招就不用當場建模。之後新增生物時清單沒有也沒關係,只是第一次放會當場算。 */
  X.PREWARM = [["bird",{"beakL":0.66,"wing":{"c":16777215,"c2":15660287,"e":11587839,"eI":0.3}}],["bird",{"hook":1,"wing":{"c":1578527,"c2":2302252,"e":1714708,"eI":0.25}}],["bird",{"slim":false,"legs3":false,"crest":true,"wattle":true,"tail":"sickle","wing":{"c":16756800,"c2":14721072,"e":16773312,"eI":0.35}}],["bird",{"slim":true,"legs3":false,"crest":false,"wattle":false,"tail":"fan","wing":{"c":6328528,"c2":4876944,"e":14741759,"eI":0.35}}],["bird",{"slim":true,"legs3":true,"crest":false,"wattle":false,"tail":"long","wing":{"c":16748576,"c2":15245344,"e":16769184,"eI":0.35}}],["bull",null],["bull",{"gait":"charge"}],["bull",{"hump":1,"gait":"charge"}],["capricorn",null],["cat",{"gait":"pounce"}],["cat",{"lion":1,"gait":"pounce"}],["cat",{"lion":1,"gait":"walk"}],["cloud",{"n":3}],["cloud",{"n":4}],["cloud",{"n":5}],["conch",{}],["crab",null],["dog",null],["dragonHead",null],["fish",{"koi":1,"barbel":1,"len":1}],["fish",{"scales":1,"len":1}],["fish",{"whale":1,"len":2}],["giftBox",{}],["golem",null],["hammer",{"len":1.1,"head":0.5}],["hammer",{"len":1.15,"head":0.5}],["hammer",{"len":1.5,"head":0.55}],["hand",null],["horse",null],["human",{"hair":1}],["human",{"robe":1,"crown":1,"hair":1,"long":1}],["human",{"robe":1,"crown":1,"hair":1}],["human",{"robe":1,"hair":1,"long":1}],["monkey",null],["mountain",{}],["pig",null],["polearm",{"kind":"spear"}],["polearm",{"kind":"three"}],["polearm",{"kind":"two"}],["rabbit",null],["ram",{"gait":"charge"}],["ram",{"goat":1,"gait":"walk"}],["rat",null],["scorpTail",null],["snakeHead",null],["sphinx",null],["throne",{}],["wheat",{}]];
  if (typeof setTimeout !== 'undefined') setTimeout(() => { try { X.prewarm(X.PREWARM); } catch (e) { } }, 2000);
});
