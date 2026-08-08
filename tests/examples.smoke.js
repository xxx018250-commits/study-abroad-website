// 决定性验证：在 DOM stub 中真实执行 cv.js / ps.js 的 loadExample()（示例按钮）
const fs = require("fs"), vm = require("vm");

function makeEl(id) {
  const el = {
    id, _html: "", _value: "", _entries: [], _innerText: "", _fields: {},
    classList: { add() {}, remove() {}, toggle() {} },
    setAttribute() {}, checked: false,
    style: {},
    get innerHTML() { return this._html; },
    set innerHTML(v) { this._html = v; },
    get innerText() { return this._innerText; },
    set innerText(v) { this._innerText = v; },
    get value() { return this._value; },
    set value(v) { this._value = String(v); },
    get lastElementChild() { return this._entries[this._entries.length - 1] || null; },
    appendChild(child) { this._entries.push(child); },
    insertAdjacentHTML(pos, html) { if (pos === "beforeend") this._entries.push(makeEl("entry")); },
    querySelector(sel) {
      // 模拟浏览器：同一选择器返回同一元素（value 保留）
      const m = sel.match(/\.([\w-]+)/);
      const key = m ? m[1] : sel;
      return this._fields[key] || (this._fields[key] = makeEl(key));
    },
    querySelectorAll() { return []; },
    scrollIntoView() {},
  };
  return el;
}

const els = {};
const document = {
  getElementById: id => els[id] || (els[id] = makeEl(id)),
  createElement: tag => makeEl(tag),
  querySelector: () => null,
  querySelectorAll: sel => {
    // "#eduBox .entry" → eduBox 的子 entry 列表
    const m = sel.match(/#([\w-]+) \.entry/);
    if (m && els[m[1]]) return els[m[1]]._entries;
    return [];
  },
};
const localStorage = { getItem: () => null, setItem: () => {} };
const fetch = async url => {
  const files = ["data/majors.json", "data/ps-templates.json", "data/schools.json"];
  if (!files.includes(url)) throw new Error("no such url: " + url);
  return { ok: true, json: async () => JSON.parse(fs.readFileSync(url, "utf8")) };
};
const sandbox = { document, localStorage, fetch, console, alert: m => console.log("  [alert]", m), setTimeout, window: null, addEventListener: () => {} };
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const f of ["js/common.js", "js/data-loader.js"]) {
  vm.runInContext(fs.readFileSync(f, "utf8"), sandbox, { filename: f });
}

// ===== CV 页 =====
vm.runInContext(fs.readFileSync("js/cv.js", "utf8"), sandbox, { filename: "cv.js" });
vm.runInContext(`
loadExample();
(() => {
  const html = document.getElementById("cvArea").innerHTML;
  console.log("[CV] loadExample 后 cvArea 长度:", html.length);
  console.log("[CV] 含张三:", html.includes("张三"));
  console.log("[CV] 含清华大学:", html.includes("清华大学"));
  console.log("[CV] 含字节跳动:", html.includes("字节跳动"));
  console.log("[CV] 含教育背景:", html.includes("教育背景"));
})();
`, sandbox);

// ===== PS 页 =====
vm.runInContext(fs.readFileSync("js/ps.js", "utf8"), sandbox, { filename: "ps.js" });
vm.runInContext(`
init().then(() => {
  const tpl = document.getElementById("template").innerHTML;
  console.log("[PS] 模板下拉 option 数:", (tpl.match(/<option/g) || []).length);
  console.log("[PS] 含管理学（大类通用）:", tpl.includes("管理学（大类通用）"));
  console.log("[PS] 含计算机科学:", tpl.includes("计算机科学"));
  loadExample();
  const html = document.getElementById("psArea").innerHTML;
  console.log("[PS] loadExample 后 psArea 长度:", html.length);
  console.log("[PS] 含 Personal Statement:", html.includes("Personal Statement"));
  console.log("[PS] 含 3.9:", html.includes("3.9"));
  console.log("[PS] 含 牛津大学:", html.includes("牛津大学"));
}).catch(e => console.error("[PS] init ERROR:", e && e.message));
`, sandbox);
