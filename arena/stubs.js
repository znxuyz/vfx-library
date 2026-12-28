/* 特效庫 DEMO 頁:地下城引擎離開學生網站跑,補上它會碰到的學生端小工具(行為跟學生端一樣簡單) */
var escapeHtml = window.escapeHtml || (s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
