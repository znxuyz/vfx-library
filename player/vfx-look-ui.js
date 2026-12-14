/* vfx-look-ui.js: the "change this effect's look" controls, shared by the
 * gallery's big stage and the skill editor. Plain DOM, no dependencies.
 * lookControls(box, get, hooks): get() gives the current look or null;
 * hooks.set(look|null) stores it, hooks.input() while dragging, hooks.commit() on release. */
(function (root) {
  "use strict";
  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
const TINTS = [["火", ["#3a0800", "#ff5a10", "#fff0a0"]], ["冰", ["#06204a", "#3aa8ff", "#e8fbff"]],
  ["毒", ["#102a04", "#6ee020", "#f0ffb0"]], ["暗", ["#12001e", "#8a2cff", "#f0c8ff"]],
  ["聖", ["#3a2400", "#ffc23a", "#fffbe8"]], ["雷", ["#0a0a40", "#5a7aff", "#f4f8ff"]],
  ["血", ["#2a0006", "#e0103a", "#ffd0d8"]], ["水", ["#001a3a", "#1a8aff", "#c8f4ff"]]];
const MIRRORS = [["", "不鏡像"], ["x", "左右對稱"], ["y", "上下對稱"], ["3", "放射 3 份"], ["4", "放射 4 份"], ["6", "放射 6 份"], ["8", "放射 8 份"]];
function tidyLook(L) {
  if (!L) return null;
  if (L.sparks && !L.sparks.n) delete L.sparks;
  if (!L.tintMix) { delete L.tint; delete L.tintMix; }
  if (!L.trail) delete L.trailGap;
  return Object.keys(L).length ? L : null;
}
/** Build look sliders into box. get() gives the current look (or null); hooks: set(look|null), input(), commit(). */
function lookControls(box, get, hooks) {
  let L = JSON.parse(JSON.stringify(get() || {}));
  const push = commit => { hooks.set(tidyLook(L)); commit ? hooks.commit() : hooks.input(); };
  const row = (label, input, out) => {
    const f = el("label", out ? "f" : "f wide"); f.append(el("span", null, label), input); if (out) f.append(out); return f;
  };
  const sl = (label, obj, key, min, max, step, dflt, fmt, after) => {
    const r = el("input"); r.type = "range"; r.min = min; r.max = max; r.step = step;
    const o = obj(); r.value = o && o[key] != null ? o[key] : dflt;
    const out = el("output", null, fmt(+r.value));
    const put = () => { const v = +r.value, t = obj(true); out.textContent = fmt(v); if (v === dflt) delete t[key]; else t[key] = v; };
    r.oninput = () => { put(); if (after) after(); push(false); };
    r.onchange = () => { put(); if (after) after(); push(true); };
    return row(label, r, out);
  };
  const top = () => L;
  const sp = mk => (mk && !L.sparks ? (L.sparks = { n: 0 }) : L.sparks);
  const pct = v => Math.round(v * 100) + "%", x2 = v => v.toFixed(2) + "×";

  box.append(el("h4", null, "顏色"));
  box.append(sl("換色", top, "hue", -180, 180, 5, 0, v => v + "°"));
  box.append(sl("鮮豔度", top, "sat", 0, 2, 0.05, 1, x2));
  box.append(sl("亮度", top, "light", 0.3, 1.6, 0.05, 1, x2));
  box.append(sl("對比", top, "contrast", 0.5, 2, 0.05, 1, x2));

  box.append(el("h4", null, "換成別的屬性（整組重新上色）"));
  const chips = el("div", "lchips");
  const cins = [0, 1, 2].map(i => { const c = el("input"); c.type = "color"; c.value = (L.tint || TINTS[0][1])[i]; return c; });
  const setTint = (t, mix) => { L.tint = t.slice(); L.tintMix = mix; cins.forEach((c, i) => (c.value = t[i])); };
  const none = el("button", "btn", "原色");
  none.onclick = () => { delete L.tint; delete L.tintMix; push(true); mixS.querySelector("input").value = 0; mixS.querySelector("output").textContent = "0%"; };
  chips.append(none);
  for (const [n, t] of TINTS) {
    const b = el("button", "btn", n); b.style.borderColor = t[1];
    b.onclick = () => { setTint(t, 1); mixS.querySelector("input").value = 1; mixS.querySelector("output").textContent = "100%"; push(true); };
    chips.append(b);
  }
  box.append(chips);
  const crow = el("div", "lcols"); crow.append(el("span", null, "自訂三色（暗→中→亮）"));
  cins.forEach(c => { c.onchange = () => { setTint(cins.map(x => x.value), L.tintMix || 1); mixS.querySelector("input").value = L.tintMix; mixS.querySelector("output").textContent = pct(L.tintMix); push(true); }; crow.append(c); });
  box.append(crow);
  const mixS = sl("新顏色比例", top, "tintMix", 0, 1, 0.05, 0, pct, () => { if (L.tintMix && !L.tint) L.tint = cins.map(x => x.value); });
  box.append(mixS);

  box.append(el("h4", null, "光暈和拖影"));
  box.append(sl("外圍光暈", top, "glow", 0, 2, 0.1, 0, v => (v ? x2(v) : "不加")));
  box.append(sl("殘影數", top, "trail", 0, 6, 1, 0, v => (v ? v + " 層" : "不加")));
  box.append(sl("殘影間隔", top, "trailGap", 1, 6, 1, 2, v => v + " 格"));

  box.append(el("h4", null, "形狀"));
  const ms = el("select");
  for (const [v, t] of MIRRORS) { const o = el("option", null, t); o.value = v; ms.append(o); }
  ms.value = L.mirror == null ? "" : String(L.mirror);
  ms.onchange = () => { const v = ms.value; if (!v) delete L.mirror; else L.mirror = /^\d$/.test(v) ? +v : v; push(true); };
  box.append(row("鏡像複製", ms));
  box.append(sl("從哪裡開始", top, "from", 0, 0.9, 0.05, 0, v => (v ? "跳過前 " + pct(v) : "從頭")));
  box.append(sl("播到哪裡", top, "to", 0.1, 1, 0.05, 1, v => (v === 1 ? "播完" : "播到 " + pct(v))));

  box.append(el("h4", null, "額外加光點粒子"));
  box.append(sl("粒子數", sp, "n", 0, 60, 2, 0, v => (v ? v + " 顆" : "不加")));
  const scol = el("input"); scol.type = "color"; scol.value = (L.sparks && L.sparks.color) || "#ffe08a";
  scol.onchange = () => { sp(true).color = scol.value; push(true); };
  box.append(row("粒子顏色", scol));
  box.append(sl("粒子大小", sp, "size", 1, 14, 1, 4, v => v + " px"));
  box.append(sl("飛多快", sp, "speed", 40, 600, 20, 160, v => String(v)));
  box.append(sl("噴射角度", sp, "spread", 20, 360, 10, 360, v => (v === 360 ? "四面八方" : v + "°")));
}

  root.VFXLook = { lookControls: lookControls, tidyLook: tidyLook, TINTS: TINTS, MIRRORS: MIRRORS };
  root.lookControls = lookControls;
})(typeof window !== "undefined" ? window : globalThis);
