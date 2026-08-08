/* quiz.js 冒烟回归测试：在 Node 沙箱中以最小 DOM stub 驱动 js/quiz.js 核心逻辑。
 * 依赖（须先加载进沙箱）：js/recommend.js（window.Recommend）。store 为 common.js 的本地存储封装，此处以 storage 同源 stub 模拟。 */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");

// ---- 最小 DOM/全局 stub ----
const storage = {};
const alerts = [];
const st = {
  major: "计算机科学与技术",
  gpa: "3.6",
  gpaScale: "4",
  purpose: "employment",
  budget: "40",
  countries: [{ value: "all" }], // querySelectorAll 的选中国家
  purposeEl: { value: "", checked: false },
  gpaScale4El: { value: "4", checked: false },
};
// 模拟浏览器：input.value 赋值数字会自动转字符串
const gpaEl = { _value: "", set value(v) { this._value = String(v); }, get value() { return this._value; } };
const budgetEl = { _value: "", set value(v) { this._value = String(v); }, get value() { return this._value; } };
const els = {
  major: { value: "", innerHTML: "", querySelector: () => ({ value: st.major }) },
  gpa: gpaEl,
  budget: budgetEl,
  langType: { value: "" },
  langScore: { value: "" },
  result: { innerHTML: "" },
};
const document = {
  getElementById(id) { return els[id]; },
  querySelector(sel) {
    if (sel.includes("gpaScale]:checked")) return { value: st.gpaScale };
    if (sel.startsWith('input[name=purpose][value=')) {
      st.purposeEl.value = sel.match(/value="([^"]+)"/)[1];
      return st.purposeEl;
    }
    if (sel === "input[name=purpose]:checked") return st.purpose ? { value: st.purpose } : null;
    if (sel.includes('gpaScale][value="4"]')) return st.gpaScale4El;
    return null;
  },
  querySelectorAll(sel) { return sel.includes("name=country") ? st.countries : []; },
};
const localStorage = {
  getItem(k) { return k in storage ? storage[k] : null; },
  setItem(k, v) { storage[k] = String(v); },
};
const sandbox = {
  console, alert: msg => alerts.push(String(msg)), document, localStorage, st, setTimeout, storage, alerts,
  location: { href: "" },
  process: { exit: () => { throw new Error("smoke: process.exit 触发（测试失败标记）"); } },
  store: {
    get(k, d) { try { const v = JSON.parse(storage[k]); return v ?? d; } catch { return d; } },
    set(k, v) { storage[k] = JSON.stringify(v); },
    favs: {
      all() { return []; }, has() { return false; }, toggle(id) { return true; }, count() { return 0; },
    },
    profile: {
      get() { return null; }, save() {}, clear() {},
    },
  },
  Loader: {
    loadJSON: async url => JSON.parse(read(url)),
    allSchools: async () => JSON.parse(read("data/schools.json")),
  },
  // 适配：quiz.js 的 init() 调用 common.js 的 renderMajorOptions（此处用平铺渲染 stub）
  renderMajorOptions: (m, ph) => `<option value="">${ph || "请选择"}</option>` + Object.keys(m).map(k => `<option value="${k}">${k}</option>`).join(""),
};
sandbox.window = sandbox; // 模拟浏览器 window===全局，令 recommend.js 的 window.Recommend 成为全局 Recommend

const ctx = vm.createContext(sandbox);
vm.runInContext(read("js/recommend.js"), ctx, { filename: "recommend.js" });
vm.runInContext(read("js/quiz.js"), ctx, { filename: "quiz.js" });

// ---- 断言工具（在沙箱外执行测试，需把结果传回）----
vm.runInContext(`
(async () => {
  const ok = (cond, name) => { if (!cond) throw new Error("FAIL: " + name); console.log("PASS: " + name); };
  const wait = () => new Promise(r => setTimeout(r, 30));

  // 1. init 填充专业下拉
  await init();
  ok(document.getElementById("major").innerHTML.includes("计算机科学与技术"), "init 填充专业下拉");
  ok(document.getElementById("major").innerHTML.includes('<option value="">请选择本科专业</option>'), "init 含默认项");

  // 2. renderResult 三档 + 空档
  renderResult({
    reach: [{ school: { id:"oxford", nameZh:"牛津大学", name:"University of Oxford", country:"uk", worldRank:3, totalCostAnnual:43, hotMajors:["计算机科学","法学","哲学"], gpaGate:3.7, ieltsRequirement:"7.0" }, score: 88 }],
    match: [{ school: { id:"manchester", nameZh:"曼彻斯特大学", name:"University of Manchester", country:"uk", worldRank:34, totalCostAnnual:38, hotMajors:["计算机科学","商科"], gpaGate:3.0, ieltsRequirement:"6.5" }, score: 76 }],
    safety: [],
  });
  const html = document.getElementById("result").innerHTML;
  ok(html.includes("冲刺院校") && html.includes("匹配院校") && html.includes("保底院校"), "renderResult 三档标题");
  ok(html.includes("牛津大学") && html.includes("曼彻斯特大学"), "renderResult 学校名");
  ok(html.includes('school.html?id=oxford'), "renderResult 详情链接");
  ok(html.includes("英国") && !html.includes("国家: uk"), "renderResult 国家中文映射");
  ok(html.includes("匹配度: 88/100"), "renderResult 匹配度");
  ok(html.includes("该档暂无推荐"), "renderResult 空档占位");

  renderResult({ reach: [], match: [], safety: [] });
  ok(document.getElementById("result").innerHTML.includes("暂无推荐"), "renderResult 全空提示");

  // 3. startQuiz 完整输入（4.0 制，勾选不限 → countries=[]）→ 保存 quiz:last 并跳转结果页
  document.getElementById("major").value = st.major;
  document.getElementById("gpa").value = st.gpa;
  document.getElementById("budget").value = st.budget;
  startQuiz();
  await wait();
  ok(storage["quiz:last"] && JSON.parse(storage["quiz:last"]).gpa === 3.6, "quiz:last 已保存且 gpa=3.6");
  ok(JSON.parse(storage["quiz:last"]).countries.length === 0, "勾选不限 → countries 为空");
  ok(location.href === "quiz-result.html", "startQuiz 跳转到推荐结果页");

  // 4. 校验分支
  alerts.length = 0;
  document.getElementById("major").value = "";
  startQuiz();
  ok(alerts[0] === "请选择本科专业", "校验：缺专业");
  document.getElementById("major").value = st.major;

  document.getElementById("gpa").value = "4.5";
  startQuiz();
  ok(alerts[1] === "4.0 制 GPA 需在 0–4 之间", "校验：GPA 超上限");

  document.getElementById("gpa").value = "";
  startQuiz();
  ok(alerts[2] === "请填写 GPA 成绩", "校验：GPA 为空");

  document.getElementById("gpa").value = "85";
  st.gpaScale = "100";
  startQuiz();
  await wait();
  ok(JSON.parse(storage["quiz:last"]).gpa === 3.4, "百分制 85 → gpa 3.4");
  document.getElementById("gpa").value = "101";
  startQuiz();
  ok(alerts[3] === "百分制 GPA 需在 0–100 之间", "校验：百分制超上限");
  document.getElementById("gpa").value = "85";

  st.purpose = null;
  startQuiz();
  ok(alerts[4] === "请选择留学目的", "校验：缺目的");
  st.purpose = "employment";

  document.getElementById("budget").value = "";
  startQuiz();
  ok(alerts[5] === "请填写年度预算（万元/年）", "校验：预算为空");
  document.getElementById("budget").value = "40";

  // 5. restoreLastQuiz 回填
  localStorage.setItem("quiz:last", JSON.stringify({ major:"金融学", countries:[], gpa:3.8, purpose:"immigration", budget:50 }));
  document.getElementById("major").value = "";
  document.getElementById("gpa").value = "";
  document.getElementById("budget").value = "";
  restoreLastQuiz();
  ok(document.getElementById("major").value === "金融学", "回填专业");
  ok(document.getElementById("gpa").value === "3.8", "回填 GPA");
  ok(document.getElementById("budget").value === "50", "回填预算");
  ok(st.purposeEl.value === "immigration" && st.purposeEl.checked === true, "回填目的 radio");
  ok(st.gpaScale4El.checked === true, "回填后 gpaScale 切回 4.0 制");

  console.log("ALL PASS: quiz.js smoke");
})().catch(e => { console.error(e.message); process.exit(1); });
`, ctx, { filename: "quiz-smoke-test.js" });
