# 留学自测网站 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一个面向中国大陆本科大学生的纯前端留学自测静态网站：学校推荐、申请流程教学、CV/文书生成、雅思资源与个性化备考计划。

**Architecture:** 纯原生 HTML/CSS/JS 多页静态站，数据全部抽离为 `data/*.json`，纯逻辑（推荐引擎、雅思计划）抽成浏览器+Node 双用模块并用 `node --test` 做 TDD，UI 交互按页独立。跨页状态用 localStorage，PDF 导出用本地化的 html2pdf.js，失败降级浏览器打印。

**Tech Stack:** HTML5 / CSS3 / 原生 ES2020 JavaScript / Node 内置 `node:test`（仅测试）/ html2pdf.bundle.min.js（vendor 本地化，无 npm 依赖）。

## Global Constraints

- 纯白底色 `#ffffff`，主强调色 `#1e3a8a`（深蓝），统一圆角 `8px`，卡片阴影轻量，排版简洁无多余装饰
- 零构建、零 npm 依赖；所有页面双击 `index.html` 即可本地打开（`fetch` 读 JSON 在 file:// 下受限，因此数据加载必须走 `data-loader.js` 的统一封装，HTML 内直接 `<script type="module">` 引入）
- 预算/GPA 单位统一：金额为人民币万元/年；GPA 支持 4.0 制与百分制两种输入，推荐引擎内部统一为 4.0 制
- 全站中文文案（学校名保留中英对照）
- 每个 JS 逻辑模块文件末尾带 `if (typeof module !== "undefined") module.exports = {...}` 以兼容 Node 测试
- 每个任务结束必须 `git commit`
- 所有 HTML 页面结构：`<header id="nav">`（由 common.js 渲染）+ `<main>` + `<footer id="footer">`（由 common.js 渲染）

---

## 文件结构

```
index.html                  首页（入口卡片）
quiz.html                   自测推荐页
schools.html                学校库列表页
school.html                 学校详情页（?id=xx）
process.html                申请流程页
cv.html                     CV 生成器页
ps.html                     文书生成器页
ielts.html                  雅思板块页
css/style.css               全站样式
js/common.js                导航/页脚渲染 + localStorage 封装
js/data-loader.js           JSON 加载 + 学校查询（浏览器端）
js/recommend.js             推荐引擎（纯函数，双用）
js/ielts-plan.js            雅思周计划生成（纯函数，双用）
js/quiz.js                  自测页交互
js/cv.js                    CV 生成交互
js/ps.js                    文书生成交互
js/ielts.js                 雅思页交互（资源库渲染 + 计划生成 UI）
data/schools.json           学校数据（30-50 所）
data/majors.json            本科专业大类 → 可申海外专业映射
data/ps-templates.json      文书模板
data/ielts-resources.json   雅思资源（书/博主/视频/分数段路径）
vendor/html2pdf.bundle.min.js   PDF 导出库（本地化）
tests/recommend.test.js      推荐引擎 TDD
tests/ielts-plan.test.js     雅思计划 TDD
tests/validate-data.js       数据 schema 校验（Node 脚本）
images/schools/*.jpg         学校实景图
images/banner/*.jpg          首页 banner（seedream 生成）
README.md                    本地打开/部署/数据结构说明
```

---

## Task 1: 项目骨架 —— 共享样式、导航页脚、8 个页面壳

**Files:**
- Create: `css/style.css`
- Create: `js/common.js`
- Create: `index.html`、`quiz.html`、`schools.html`、`school.html`、`process.html`、`cv.html`、`ps.html`、`ielts.html`

**Interfaces:**
- Consumes: 无
- Produces: `js/common.js` 导出全局 `Nav.render(activeId)`、`Nav.footer()`；8 个 HTML 壳含 `<header id="nav">`、`<footer id="footer">`、`<main class="container">`

- [ ] **Step 1: 创建 `css/style.css`**

基础样式（全局约束中的色板、圆角、间距），包含以下类，后续所有页面共用：

```css
:root { --primary:#1e3a8a; --bg:#ffffff; --text:#1f2937; --muted:#6b7280;
        --border:#e5e7eb; --radius:8px; }
* { margin:0; padding:0; box-sizing:border-box; }
body { background:var(--bg); color:var(--text); font-family:"PingFang SC","Microsoft YaHei",sans-serif; line-height:1.6; }
.container { max-width:1100px; margin:0 auto; padding:0 16px; }
nav { display:flex; align-items:center; gap:20px; padding:14px 0; border-bottom:1px solid var(--border); }
nav a { color:var(--text); text-decoration:none; font-size:15px; }
nav a.active { color:var(--primary); font-weight:600; }
.logo { font-size:20px; font-weight:700; color:var(--primary); }
.card { background:#fff; border:1px solid var(--border); border-radius:var(--radius); padding:20px; margin-bottom:16px; }
.btn { display:inline-block; background:var(--primary); color:#fff; border:none; border-radius:var(--radius);
       padding:10px 18px; font-size:15px; cursor:pointer; text-decoration:none; }
.btn.secondary { background:#fff; color:var(--primary); border:1px solid var(--primary); }
input,select,textarea { width:100%; padding:9px 12px; border:1px solid var(--border); border-radius:var(--radius); font-size:15px; }
label { display:block; font-size:14px; color:var(--muted); margin:12px 0 4px; }
footer { border-top:1px solid var(--border); padding:20px 0; margin-top:40px; color:var(--muted); font-size:13px; text-align:center; }
@media (max-width:768px){ nav { flex-wrap:wrap; gap:10px; } }
```

- [ ] **Step 2: 创建 `js/common.js`**

```js
const Nav = {
  links: [
    { id:"home", href:"index.html", text:"首页" },
    { id:"quiz", href:"quiz.html", text:"自测推荐" },
    { id:"schools", href:"schools.html", text:"学校库" },
    { id:"process", href:"process.html", text:"申请流程" },
    { id:"cv", href:"cv.html", text:"CV 生成" },
    { id:"ps", href:"ps.html", text:"文书生成" },
    { id:"ielts", href:"ielts.html", text:"雅思备考" },
  ],
  render(activeId) {
    const el = document.getElementById("nav");
    if (!el) return;
    const links = this.links.map(l =>
      `<a href="${l.href}" class="${l.id===activeId?"active":""}">${l.text}</a>`).join("");
    el.innerHTML = `<div class="container" style="display:flex;align-items:center;justify-content:space-between;width:100%">
      <span class="logo">留学自测</span><div style="display:flex;gap:18px;flex-wrap:wrap">${links}</div></div>`;
  },
  footer() {
    const el = document.getElementById("footer");
    if (el) el.innerHTML = `<div class="container">留学自测 · 信息仅供参考，请以学校官网为准</div>`;
  },
};
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
};
```

- [ ] **Step 3: 创建 8 个 HTML 页面壳**

每页统一结构（以 `index.html` 为例，其余 7 页的 `<main>` 内放对应页面标题占位 `<h1>页面名</h1>`）：

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>留学自测 · 首页</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <header id="nav"></header>
  <main class="container">
    <h1>留学自测</h1>
    <p>待实现</p>
  </main>
  <footer id="footer"></footer>
  <script src="js/common.js"></script>
  <script>Nav.render("home"); Nav.footer();</script>
</body>
</html>
```

8 页的 `Nav.render` 参数：home/quiz/schools/process/cv/ps/ielts（school.html 传 `schools` 高亮）。

- [ ] **Step 4: 手动验收**

用浏览器打开 `index.html`，确认：白底、深蓝 logo、7 个导航链接全部可跳转且当前页高亮、footer 文案正常。再依次打开其余 7 页确认导航一致。

- [ ] **Step 5: Commit**

```bash
git add css/style.css js/common.js index.html quiz.html schools.html school.html process.html cv.html ps.html ielts.html
git commit -m "feat: 项目骨架 - 共享样式、导航页脚、8 页面壳"
```

---

## Task 2: 数据层 —— data-loader.js + JSON schema + 种子数据 + 校验脚本

**Files:**
- Create: `js/data-loader.js`
- Create: `data/schools.json`（5 所种子数据）、`data/majors.json`、`data/ps-templates.json`、`data/ielts-resources.json`
- Create: `tests/validate-data.js`

**Interfaces:**
- Consumes: Task 1 的 HTML 壳
- Produces:
  - `data/schools.json` 数组元素 schema（下称 **School**）：`{ id, name, nameZh, country, worldRank, city, tuitionPerYear, livingPerYear, totalCostAnnual, gpaGate, ieltsRequirement, hotMajors[], purposeFit{employment,phd,immigration,experience}, applyUrl, materials[], steps[], image }`
    - `country` ∈ `uk|us|au|ca|hk|sg|eu`；`tuitionPerYear`/`livingPerYear`/`totalCostAnnual` 为人民币万元/年；`gpaGate` 为 4.0 制
  - `data/majors.json`：`{ "本科专业名": ["可申海外专业方向", ...] }`
  - `data/ps-templates.json`：`{ sections: [...], templates: { "专业大类": { "opening": "...", "academic": "...", "activity": "...", "major": "...", "career": "...", "closing": "..." } } }`
  - `data/ielts-resources.json`：`{ books: [{name, author, skill, level, desc}], bloggers: [{name, uid, skills, url, desc}], videos: { "listening": [{title, url, level}], "reading": [...], "writing": [...], "speaking": [...] }, paths: { "5.5": [...], "6": [...], "6.5": [...], "7+": [...] } }`
  - `js/data-loader.js` 导出浏览器全局 `Loader`：`Loader.loadJSON(url)`、`Loader.allSchools()`、`Loader.schoolById(id)`
  - `tests/validate-data.js` 为 Node 脚本，退出码 0 = 数据合法

- [ ] **Step 1: 创建 `js/data-loader.js`**

```js
const Loader = {
  async loadJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`加载失败: ${url} (${res.status})`);
    return res.json();
  },
  async allSchools() {
    if (!this._schools) this._schools = await this.loadJSON("data/schools.json");
    return this._schools;
  },
  async schoolById(id) {
    const list = await this.allSchools();
    return list.find(s => s.id === id) || null;
  },
};
```

- [ ] **Step 2: 创建 4 个 JSON 文件（种子数据）**

`data/schools.json` 至少 5 所（覆盖 3 个不同国家），每所字段齐全、金额为人民币万元/年。示例（字段必须完整照此结构）：

```json
[
  {
    "id": "oxford",
    "name": "University of Oxford",
    "nameZh": "牛津大学",
    "country": "uk",
    "worldRank": 3,
    "city": "Oxford",
    "tuitionPerYear": 30,
    "livingPerYear": 13,
    "totalCostAnnual": 43,
    "gpaGate": 3.7,
    "ieltsRequirement": "7.0 (单项不低于 6.5)",
    "hotMajors": ["计算机科学", "法学", "哲学"],
    "purposeFit": { "employment": 4, "phd": 5, "immigration": 1, "experience": 3 },
    "applyUrl": "https://www.ox.ac.uk/admissions/graduate",
    "materials": ["成绩单", "推荐信 2-3 封", "个人陈述", "CV", "语言成绩"],
    "steps": ["查询目标专业页面", "注册申请系统", "填写申请表并上传材料", "缴纳申请费", "等待录取结果"],
    "image": "images/schools/oxford.jpg"
  }
]
```

`data/majors.json` 种子（后续 Task 12 扩充）：键至少含 `计算机科学与技术`、`电子信息工程`、`机械工程`、`经济学`、`金融学`、`会计学`、`法学`、`英语`、`汉语言文学`、`临床医学` 等 10 个大类。

`data/ps-templates.json`：`sections` 固定为 `["opening","academic","activity","major","career","closing"]`，`templates` 先放 `计算机科学`、`金融学`、`法学` 三个大类各 6 个 section 的模板文案（占位符语法用 `{gpa}`、`{major}`、`{activity}`、`{school}`、`{career}`）。

`data/ielts-resources.json`：`books`、`bloggers`、`videos`、`paths` 各至少 3 条种子数据。

- [ ] **Step 3: 创建 `tests/validate-data.js`（校验脚本）**

```js
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..", "data");
const errors = [];
function load(name) { return JSON.parse(fs.readFileSync(path.join(root, name), "utf8")); }
const schools = load("schools.json");
const countries = ["uk","us","au","ca","hk","sg","eu"];
const purposes = ["employment","phd","immigration","experience"];
if (!Array.isArray(schools) || schools.length < 5) errors.push("schools.json 需至少 5 所");
for (const s of schools) {
  if (!s.id || !s.name || !s.nameZh) errors.push(`${s.id||s.name||"?"}: 缺 id/name/nameZh`);
  if (!countries.includes(s.country)) errors.push(`${s.id}: country 非法 ${s.country}`);
  if (typeof s.gpaGate !== "number" || s.gpaGate < 0 || s.gpaGate > 4) errors.push(`${s.id}: gpaGate 非法`);
  if (typeof s.totalCostAnnual !== "number" || s.totalCostAnnual <= 0) errors.push(`${s.id}: totalCostAnnual 非法`);
  if (!s.applyUrl || !s.applyUrl.startsWith("http")) errors.push(`${s.id}: applyUrl 非法`);
  if (!Array.isArray(s.materials) || !Array.isArray(s.steps) || !Array.isArray(s.hotMajors)) errors.push(`${s.id}: materials/steps/hotMajors 需为数组`);
  for (const p of purposes) if (typeof s.purposeFit?.[p] !== "number") errors.push(`${s.id}: purposeFit.${p} 缺失`);
}
const majors = load("majors.json");
if (!Array.isArray(majors["计算机科学与技术"])) errors.push("majors.json: 至少需含 计算机科学与技术 大类");
const ps = load("ps-templates.json");
if (!Array.isArray(ps.sections) || ps.sections.length !== 6) errors.push("ps-templates.json: sections 需 6 段");
const ielts = load("ielts-resources.json");
if (!Array.isArray(ielts.books) || !Array.isArray(ielts.bloggers)) errors.push("ielts-resources.json: books/bloggers 需为数组");
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`数据校验通过: ${schools.length} 所学校`);
```

- [ ] **Step 4: 运行校验**

Run: `node tests/validate-data.js`
Expected: `数据校验通过: 5 所学校`（或更多），无 error 输出

- [ ] **Step 5: Commit**

```bash
git add js/data-loader.js data/ tests/validate-data.js
git commit -m "feat: 数据层 - data-loader 与 JSON schema 种子数据及校验"
```

---

## Task 3: 推荐引擎 recommend.js（TDD）

**Files:**
- Create: `tests/recommend.test.js`
- Create: `js/recommend.js`

**Interfaces:**
- Consumes: Task 2 的 School schema、majors.json 结构
- Produces: `js/recommend.js` 导出（Node）：
  - `normalizeGpa(gpa, scale)` → number（scale: `"4"` 原样返回，`"100"` 除以 25，超出 4 记 4）
  - `filterByBudget(schools, budget)` → School[]（`totalCostAnnual <= budget`）
  - `gpaScore(userGpa, gate)` → number 0-100（`userGpa>=gate` 得 `80+(userGpa-gate)*40`，否则 `80-(gate-userGpa)*60`，clamp 0-100）
  - `majorScore(userMajor, schoolMajors, majorsMap)` → number 0-100（映射方向与 hotMajors 交集数 / hotMajors.length × 100）
  - `purposeScore(school, purpose)` → number 0-100（`purposeFit[purpose]/5*100`）
  - `tierOf(gpa, gate)` → `"safety"|"match"|"reach"`（`gpa-gate >= 0.2` → safety；`>= -0.1` → match；否则 reach）
  - `recommend(schools, input)` → `{ reach:[], match:[], safety:[] }`，input 为 `{ gpa, budget, countries:[], purpose, major }`；countries 非空时先按 country 过滤；每档内按综合分降序，至多 6 所；每项含 `school` 与 `score`
- 浏览器端导出全局 `Recommend`

- [ ] **Step 1: 写失败测试 `tests/recommend.test.js`**

```js
const { test } = require("node:test");
const assert = require("node:assert");
const Rec = require("../js/recommend.js");

test("normalizeGpa 百分制换算", () => {
  assert.strictEqual(Rec.normalizeGpa(85, "100"), 3.4);
  assert.strictEqual(Rec.normalizeGpa(3.5, "4"), 3.5);
  assert.strictEqual(Rec.normalizeGpa(110, "100"), 4);
});

test("filterByBudget 硬过滤", () => {
  const schools = [
    { id:"a", totalCostAnnual: 30 }, { id:"b", totalCostAnnual: 50 },
  ];
  assert.deepStrictEqual(Rec.filterByBudget(schools, 40).map(s=>s.id), ["a"]);
});

test("gpaScore 越门槛得分更高", () => {
  assert.ok(Rec.gpaScore(3.8, 3.5) > Rec.gpaScore(3.4, 3.5));
  assert.ok(Rec.gpaScore(3.0, 3.5) >= 0);
});

test("majorScore 按交集比例", () => {
  const map = { "计算机科学与技术": ["计算机科学", "数据科学"] };
  assert.strictEqual(Rec.majorScore("计算机科学与技术", ["计算机科学"], map), 100);
  assert.strictEqual(Rec.majorScore("计算机科学与技术", ["法学"], map), 0);
});

test("purposeScore 按 purposeFit", () => {
  const s = { purposeFit: { employment: 4, phd: 5, immigration: 1, experience: 3 } };
  assert.strictEqual(Rec.purposeScore(s, "phd"), 100);
  assert.strictEqual(Rec.purposeScore(s, "immigration"), 20);
});

test("tierOf 分档", () => {
  assert.strictEqual(Rec.tierOf(3.9, 3.5), "safety");
  assert.strictEqual(Rec.tierOf(3.5, 3.5), "match");
  assert.strictEqual(Rec.tierOf(3.2, 3.5), "reach");
});

test("recommend 综合流程", () => {
  const schools = [
    { id:"ox",  country:"uk", totalCostAnnual:43, gpaGate:3.7, hotMajors:["计算机科学"], purposeFit:{employment:4,phd:5,immigration:1,experience:3} },
    { id:"man", country:"uk", totalCostAnnual:35, gpaGate:3.3, hotMajors:["计算机科学"], purposeFit:{employment:5,phd:3,immigration:2,experience:4} },
    { id:"uw",  country:"ca", totalCostAnnual:30, gpaGate:3.5, hotMajors:["数据科学"], purposeFit:{employment:4,phd:4,immigration:5,experience:4} },
  ];
  const input = { gpa:3.6, budget:40, countries:["uk","ca"], purpose:"employment", major:"计算机科学与技术" };
  const r = Rec.recommend(schools, input, { "计算机科学与技术": ["计算机科学", "数据科学"] });
  assert.ok(Array.isArray(r.reach) && Array.isArray(r.match) && Array.isArray(r.safety));
  const ids = [...r.reach, ...r.match, ...r.safety].map(x => x.school.id);
  assert.ok(!ids.includes("ox")); // 超出预算 40 被过滤
  assert.ok(ids.includes("man"));
  assert.ok(ids.includes("uw"));
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `node --test tests/recommend.test.js`
Expected: FAIL，报 `Cannot find module '../js/recommend.js'`

- [ ] **Step 3: 实现 `js/recommend.js`**

```js
function normalizeGpa(gpa, scale) {
  let g = scale === "100" ? gpa / 25 : gpa;
  return Math.min(4, Math.max(0, g));
}
function filterByBudget(schools, budget) {
  return schools.filter(s => s.totalCostAnnual <= budget);
}
function gpaScore(userGpa, gate) {
  const v = userGpa >= gate ? 80 + (userGpa - gate) * 40 : 80 - (gate - userGpa) * 60;
  return Math.max(0, Math.min(100, v));
}
function majorScore(userMajor, schoolMajors, majorsMap) {
  const mapped = (majorsMap[userMajor] || []).map(m => m.toLowerCase());
  const hot = (schoolMajors || []).map(h => h.toLowerCase());
  if (!hot.length) return 50;
  const hit = hot.filter(h => mapped.includes(h)).length;
  return Math.round(hit / hot.length * 100);
}
function purposeScore(school, purpose) {
  const v = school.purposeFit?.[purpose];
  return typeof v === "number" ? v / 5 * 100 : 50;
}
function tierOf(gpa, gate) {
  const diff = gpa - gate;
  if (diff >= 0.2) return "safety";
  if (diff >= -0.1) return "match";
  return "reach";
}
function totalScore(input, s, majorsMap) {
  return gpaScore(input.gpa, s.gpaGate) * 0.5
       + majorScore(input.major, s.hotMajors, majorsMap) * 0.3
       + purposeScore(s, input.purpose) * 0.2;
}
function recommend(schools, input, majorsMap) {
  let list = filterByBudget(schools, input.budget);
  if (Array.isArray(input.countries) && input.countries.length) {
    list = list.filter(s => input.countries.includes(s.country));
  }
  const buckets = { reach: [], match: [], safety: [] };
  for (const s of list) {
    const score = totalScore(input, s, majorsMap);
    buckets[tierOf(input.gpa, s.gpaGate)].push({ school: s, score });
  }
  for (const k of Object.keys(buckets)) {
    buckets[k].sort((a, b) => b.score - a.score);
    buckets[k] = buckets[k].slice(0, 6);
  }
  return buckets;
}
if (typeof module !== "undefined") {
  module.exports = { normalizeGpa, filterByBudget, gpaScore, majorScore, purposeScore, tierOf, recommend };
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `node --test tests/recommend.test.js`
Expected: 7 个 test 全部 PASS

- [ ] **Step 5: Commit**

```bash
git add js/recommend.js tests/recommend.test.js
git commit -m "feat: 推荐引擎 recommend.js (TDD 通过)"
```

---

## Task 4: 自测推荐页 quiz.html + js/quiz.js

**Files:**
- Create: `js/quiz.js`
- Modify: `quiz.html`（填充 main 内容）

**Interfaces:**
- Consumes: Task 1 的壳、Task 2 的 `Loader`、Task 3 的 `Recommend` 与 `majors.json`
- Produces: `quiz.html` 完整问卷流程；localStorage 键 `quiz:last` 保存最近一次问卷

- [ ] **Step 1: 编写 `quiz.html` 问卷结构**

`<main>` 内含：分步表单容器 `<div id="quiz"></div>`，结果容器 `<div id="result"></div>`。四步问卷字段：
1. 本科专业（下拉，选项来自 `data/majors.json` 的键，通过 `<script type="module">` fetch 填充）
2. 目标国家（多选：不限/英国/美国/澳大利亚/加拿大/香港/新加坡/欧洲，映射 `all/uk/us/au/ca/hk/sg/eu`）
3. 成绩：GPA 数值 + 制式切换（radio：4.0 制/百分制）
4. 留学目的（单选：就业/深造/移民/体验）+ 年度预算（万元/年，数字输入）

- [ ] **Step 2: 编写 `js/quiz.js` 交互逻辑**

`quiz.js` 作为普通脚本（非 module），通过页面末尾依次引入的 `<script src="js/common.js">`、`<script src="js/data-loader.js">`、`<script src="js/recommend.js">` 使用全局 `store` / `Loader` / `Recommend`：

```js
const majorsMap = {};
async function init() {
  const m = await Loader.loadJSON("data/majors.json");
  Object.assign(majorsMap, m);
  document.getElementById("major").innerHTML =
    `<option value="">请选择本科专业</option>` +
    Object.keys(m).map(k => `<option value="${k}">${k}</option>`).join("");
}
function startQuiz() {
  const input = {
    major: document.getElementById("major").value,
    countries: [...document.querySelectorAll("input[name=country]:checked")].map(c => c.value === "all" ? "" : c.value).filter(Boolean),
    gpa: Recommend.normalizeGpa(parseFloat(document.getElementById("gpa").value), document.querySelector("input[name=gpaScale]:checked").value),
    purpose: document.querySelector("input[name=purpose]:checked")?.value,
    budget: parseFloat(document.getElementById("budget").value),
  };
  if (!input.major || !input.purpose || isNaN(input.gpa) || isNaN(input.budget)) {
    alert("请完整填写问卷"); return;
  }
  store.set("quiz:last", input);
  Loader.allSchools().then(schools => renderResult(Recommend.recommend(schools, input, majorsMap)));
}
function renderResult(buckets) {
  const labels = { reach: "冲刺院校", match: "匹配院校", safety: "保底院校" };
  const tones = { reach: "rgba(220,38,38,.08)", match: "rgba(30,58,138,.08)", safety: "rgba(22,163,74,.08)" };
  const html = ["reach","match","safety"].map(k => `
    <h2>${labels[k]} (${buckets[k].length})</h2>
    <div class="cards">
      ${buckets[k].map(({school, score}) => `
        <div class="card" style="border-left:4px solid ${tones[k]}">
          <h3>${school.nameZh} <small>${school.name}</small></h3>
          <p>国家: ${school.country} · 排名: ${school.worldRank} · 年均总花费: ${school.totalCostAnnual} 万元</p>
          <p>推荐专业: ${school.hotMajors.slice(0,3).join("、")}</p>
          <p>匹配度: ${Math.round(score)}/100 · 申请要求 GPA ${school.gpaGate}+, 雅思 ${school.ieltsRequirement}</p>
          <a class="btn" href="school.html?id=${school.id}">查看详情</a>
        </div>`).join("") || `<p class="muted">该档暂无推荐</p>`}
    </div>`).join("");
  document.getElementById("result").innerHTML = html;
}
```

- [ ] **Step 3: 手动验收**

浏览器打开 `quiz.html`：① 专业下拉能加载 majors.json 选项；② 填写完整问卷（如：计算机科学与技术、不限国家、GPA 3.6、就业、预算 40 万元）后点击"开始推荐"，出现三档结果；③ 每张卡片有推荐专业、匹配度、查看详情按钮，点击跳转 `school.html?id=xx`（该校需存在于 schools.json）；④ 刷新页面重新填写仍正常；⑤ 提交不完整表单会弹窗提示。

- [ ] **Step 4: Commit**

```bash
git add quiz.html js/quiz.js
git commit -m "feat: 自测推荐页 - 问卷与三档结果渲染"
```

---

## Task 5: 学校库 schools.html

**Files:**
- Modify: `schools.html`

**Interfaces:**
- Consumes: Task 2 `Loader.allSchools()`
- Produces: 国家筛选按钮组（含"全部"）+ 搜索框 + 卡片列表

- [ ] **Step 1: 编写页面结构与渲染逻辑**

`<main>` 内：`<div id="filters">`（国家按钮）、`<input id="search" placeholder="搜索学校名/专业">`、`<div id="list">`。

```html
<script src="js/data-loader.js"></script>
<script>
const countryNames = { all:"全部", uk:"英国", us:"美国", au:"澳大利亚", ca:"加拿大", hk:"香港", sg:"新加坡", eu:"欧洲" };
let all = [];
async function init() {
  all = await Loader.allSchools();
  renderFilters();
  render(all);
}
function renderFilters() {
  document.getElementById("filters").innerHTML =
    Object.entries(countryNames).map(([k,v]) => `<button class="chip ${k===curCountry?"on":""}" onclick="setCountry('${k}')">${v}</button>`).join("");
}
let curCountry = "all";
function setCountry(c) { curCountry = c; renderFilters(); apply(); }
function apply() {
  const kw = document.getElementById("search").value.trim().toLowerCase();
  let list = all.filter(s => curCountry === "all" || s.country === curCountry);
  if (kw) list = list.filter(s => s.name.toLowerCase().includes(kw) || s.nameZh.includes(kw) || s.hotMajors.some(m => m.includes(kw)));
  document.getElementById("list").innerHTML = list.map(s => `
    <a class="card school-card" href="school.html?id=${s.id}">
      <img loading="lazy" src="${s.image}" alt="${s.nameZh}" onerror="this.style.display='none'">
      <h3>${s.nameZh}</h3>
      <p class="muted">${s.name} · ${countryNames[s.country]} · QS ${s.worldRank}</p>
      <p>年均花费 ${s.totalCostAnnual} 万元 · 雅思 ${s.ieltsRequirement}</p>
      <p class="muted">热门专业: ${s.hotMajors.slice(0,3).join("、")}</p>
    </a>`).join("") || `<p>没有匹配的学校</p>`;
}
init();
</script>
```

`css/style.css` 补充 `.chip`（胶囊按钮）与 `.school-card`（卡片+图）样式。

- [ ] **Step 2: 手动验收**

打开 `schools.html`：① 显示全部学校卡片（含图片占位，图片缺失时隐藏不报错）；② 点"英国"只显示英国学校；③ 搜索"计算机"能筛出含该专业的学校；④ 点击卡片跳转到 `school.html?id=xx`。

- [ ] **Step 3: Commit**

```bash
git add schools.html css/style.css
git commit -m "feat: 学校库列表页 - 国家筛选与搜索"
```

---

## Task 6: 学校详情页 school.html

**Files:**
- Modify: `school.html`

**Interfaces:**
- Consumes: Task 2 `Loader.schoolById(id)`，URL 参数 `?id=`
- Produces: 完整学校信息页（信息不全时显示"整理中"占位）

- [ ] **Step 1: 编写详情渲染逻辑**

```html
<script src="js/data-loader.js"></script>
<script>
async function init() {
  const id = new URLSearchParams(location.search).get("id");
  const s = await Loader.schoolById(id);
  if (!s) { document.getElementById("detail").innerHTML = `<p>未找到该学校 <a href="schools.html">返回学校库</a></p>`; return; }
  const countryNames = { uk:"英国", us:"美国", au:"澳大利亚", ca:"加拿大", hk:"香港", sg:"新加坡", eu:"欧洲" };
  const row = (label, v) => `<tr><td>${label}</td><td>${v ?? '<span class="muted">整理中</span>'}</td></tr>`;
  document.title = `${s.nameZh} · 留学自测`;
  document.getElementById("detail").innerHTML = `
    <h1>${s.nameZh} <small>${s.name}</small></h1>
    <img loading="lazy" src="${s.image}" alt="${s.nameZh}" onerror="this.style.display='none'">
    <div class="card">
      <table class="kv">
        ${row("国家/城市", `${countryNames[s.country]} · ${s.city}`)}
        ${row("QS 排名", s.worldRank)}
        ${row("学费/年", s.tuitionPerYear ? `${s.tuitionPerYear} 万元` : null)}
        ${row("生活费/年", s.livingPerYear ? `${s.livingPerYear} 万元` : null)}
        ${row("年均总花费", s.totalCostAnnual ? `${s.totalCostAnnual} 万元` : null)}
        ${row("GPA 门槛", s.gpaGate ? `${s.gpaGate} (4.0 制)` : null)}
        ${row("雅思要求", s.ieltsRequirement)}
        ${row("热门专业", s.hotMajors?.join("、"))}
      </table>
      <a class="btn" href="${s.applyUrl}" target="_blank" rel="noopener">进入官方申请页面</a>
    </div>
    <div class="card"><h2>申请材料</h2><ul>${(s.materials||[]).map(m=>`<li>${m}</li>`).join("") || '<li class="muted">整理中</li>'}</ul></div>
    <div class="card"><h2>申请步骤</h2><ol>${(s.steps||[]).map((m,i)=>`<li>${i+1}. ${m}</li>`).join("") || '<li class="muted">整理中</li>'}</ol></div>
    <a href="schools.html" class="btn secondary">返回学校库</a>`;
}
init();
</script>
```

`css/style.css` 补充 `.kv` 表格样式（`border-collapse`，单元格上下边框浅灰）。

- [ ] **Step 2: 手动验收**

打开 `school.html?id=oxford`：① 学校信息完整显示，缺失字段显示"整理中"；② "进入官方申请页面"新窗口打开 applyUrl；③ 材料/步骤列表正常；④ 打开 `school.html?id=notexist` 显示"未找到该学校"。

- [ ] **Step 3: Commit**

```bash
git add school.html css/style.css
git commit -m "feat: 学校详情页 - 信息、申请材料与步骤"
```

---

## Task 7: 申请流程页 process.html

**Files:**
- Modify: `process.html`

**Interfaces:**
- Consumes: Task 1 壳
- Produces: 静态内容（无需 JS 逻辑，纯 HTML）

- [ ] **Step 1: 编写通用申请流程内容**

`<main>` 内按卡片分 6 节（内容为原创撰写的通用指南，覆盖中国本科应届生场景）：

1. **时间线总览**：大四上 9 月前完成选校与语言考试 → 10-11 月网申开放即投递（先到先得）→ 12-2 月补充材料与面试 → 3-5 月收获 offer → 6-8 月办签证与行前准备
2. **材料清单**：中英成绩单（含 GPA 说明）、在读证明/毕业证学位证、推荐信 2-3 封、个人陈述 PS、CV、语言成绩单、护照复印件、存款证明（签证用）
3. **语言考试**：雅思/托福选择建议；分数对照
4. **网申步骤**：注册申请系统 → 填写基本信息 → 上传材料 → 缴纳申请费 → 提交后查收邮件
5. **录取与抉择**：offer 对比维度（费用、排名、就业、奖学金）；接受 offer 与占位费
6. **签证与行前**：CAS/I-20 等材料、存款证明金额与存期、肺结核体检（英澳）、机票住宿

每节用 `<div class="card"><h2>…</h2>…</div>` 呈现，结尾放一句"以上为通用流程，各校细节请以官网为准"。

- [ ] **Step 2: 手动验收**

打开 `process.html`：6 节内容完整、排版正常、移动端无横向滚动。

- [ ] **Step 3: Commit**

```bash
git add process.html
git commit -m "feat: 申请流程页 - 通用指南六节"
```

---

## Task 8: CV 生成器 cv.html + js/cv.js + PDF 导出

**Files:**
- Create: `js/cv.js`
- Modify: `cv.html`
- Create: `vendor/html2pdf.bundle.min.js`（下载本地化）

**Interfaces:**
- Consumes: Task 1 壳
- Produces: localStorage 键 `cv:draft`；`cv.html` 的编辑区 `#cvArea`（contenteditable）；导出函数 `exportPdf()`

- [ ] **Step 1: 下载 html2pdf 到本地 vendor/**

```bash
curl -L -o vendor/html2pdf.bundle.min.js https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js
```

确认文件存在且首行为注释（非 HTML 错误页）。

- [ ] **Step 2: 编写 `cv.html` 表单与预览结构**

`<main>` 分两栏：左栏表单（基本信息：姓名/电话/邮箱/目标职位；教育经历与实习/项目经历各用可增删的重复区块，每条含：起止时间/学校或公司/职位或学位/描述 textarea；技能/证书 textarea；语言成绩），右栏预览 `<div id="cvArea" contenteditable="true"></div>`。底部按钮：`生成 CV`、`导出 PDF`、`清空`。

- [ ] **Step 3: 编写 `js/cv.js`**

```js
function addEntry(type) {
  const box = document.getElementById(type === "edu" ? "eduBox" : "expBox");
  const div = document.createElement("div");
  div.className = "entry";
  div.innerHTML = `
    <div style="display:flex;gap:8px;align-items:center">
      <input placeholder="起止时间" class="t-time" style="flex:1">
      <input placeholder="${type==="edu"?"学校/专业":"公司/职位"}" class="t-title" style="flex:2">
      <button type="button" onclick="this.closest('.entry').remove()">删除</button>
    </div>
    <textarea rows="2" placeholder="描述（课程/项目/成果）" class="t-desc"></textarea>`;
  box.appendChild(div);
}
function renderCV() {
  const g = (id) => document.getElementById(id).value.trim();
  const base = document.getElementById("cvBase").value.trim();
  const sec = (title, entries) => {
    const items = entries.map(e => {
      const t = e.querySelector(".t-time").value.trim();
      const n = e.querySelector(".t-title").value.trim();
      const d = e.querySelector(".t-desc").value.trim();
      return `<div style="margin-bottom:8px"><b>${t && n ? t + " | " + n : n || t}</b>${d ? "<br>" + d : ""}</div>`;
    }).join("");
    return items ? `<h3 style="border-bottom:1px solid #ddd;margin:14px 0 8px">${title}</h3>${items}` : "";
  };
  const cvArea = document.getElementById("cvArea");
  cvArea.innerHTML = `
    <h1 style="text-align:center;font-size:24px">${g("name") || "姓名"}</h1>
    <p style="text-align:center;color:#555">${[g("phone"), g("email")].filter(Boolean).join(" · ")}</p>
    ${base ? `<p style="text-align:center;color:#555">${base}</p>` : ""}
    ${sec("教育背景", [...document.querySelectorAll("#eduBox .entry")])}
    ${sec("实习与项目经历", [...document.querySelectorAll("#expBox .entry")])}
    ${g("skills") ? `<h3 style="border-bottom:1px solid #ddd;margin:14px 0 8px">技能与证书</h3><p>${g("skills")}</p>` : ""}
    ${g("lang") ? `<h3 style="border-bottom:1px solid #ddd;margin:14px 0 8px">语言成绩</h3><p>${g("lang")}</p>` : ""}`;
  store.set("cv:draft", { html: cvArea.innerHTML });
}
function exportPdf() {
  const el = document.getElementById("cvArea");
  if (typeof html2pdf === "undefined") { window.print(); return; }
  html2pdf().set({ margin: 10, filename: "my-cv.pdf", html2canvas: { scale: 2 }, jsPDF: { unit: "mm", format: "a4" } }).from(el).save()
    .catch(() => window.print());
}
window.addEventListener("load", () => {
  const d = store.get("cv:draft", null);
  if (d) document.getElementById("cvArea").innerHTML = d.html;
});
```

`cv.html` 引用顺序：`common.js` → `vendor/html2pdf.bundle.min.js` → `cv.js`。

- [ ] **Step 4: 手动验收**

打开 `cv.html`：① 新增/删除教育、经历区块正常；② 填表点"生成 CV"后预览区出现结构化 CV；③ 预览区文字可直接编辑（contenteditable）；④ 点"导出 PDF"下载 PDF 文件；⑤ 断网或删除 vendor 文件时点"导出 PDF"降级为浏览器打印；⑥ 刷新页面后上次生成的内容仍在（localStorage）。

- [ ] **Step 5: Commit**

```bash
git add js/cv.js cv.html vendor/html2pdf.bundle.min.js
git commit -m "feat: CV 生成器 - 可编辑预览与 PDF 导出"
```

---

## Task 9: 文书生成器 ps.html + js/ps.js + ps-templates.json 完整

**Files:**
- Create: `js/ps.js`
- Modify: `ps.html`、`data/ps-templates.json`（把 6 个 section 的模板文案补全为可直接渲染的段落，含 `{gpa}`/`{major}`/`{activity}`/`{school}`/`{career}` 占位符）

**Interfaces:**
- Consumes: Task 2 的 ps-templates.json 结构
- Produces: localStorage 键 `ps:draft`；`ps.html` 预览区 `#psArea`（contenteditable）

- [ ] **Step 1: 编写 `ps.html` 表单结构**

表单字段：目标专业方向（下拉，取 ps-templates.json 的 templates 键）、本科专业、GPA（数值，可填"3.5/4.0"或"85/100"）、校内表现（多行文本：奖项/科研/社团/活动，每行一条）、目标院校（可选，用于 `{school}`）、职业规划（可选，用于 `{career}`）。

`ps.html` 引入顺序（`<body>` 末尾）：`js/common.js` → `js/data-loader.js` → `vendor/html2pdf.bundle.min.js` → `js/ps.js`；预览区 `<div id="psArea" contenteditable="true"></div>`，按钮：`生成文书`、`导出 PDF`。

- [ ] **Step 2: 编写 `js/ps.js` 渲染逻辑**

```js
async function init() {
  const t = await Loader.loadJSON("data/ps-templates.json");
  window._templates = t.templates;
  document.getElementById("template").innerHTML =
    Object.keys(t.templates).map(k => `<option value="${k}">${k}</option>`).join("");
}
function fillVars(s, input) {
  return s
    .replaceAll("{major}", input.major)
    .replaceAll("{gpa}", input.gpa)
    .replaceAll("{school}", input.school || "贵校")
    .replaceAll("{career}", input.career || "在该领域深耕发展")
    .replaceAll("{activity}", input.activity);
}
function renderPS() {
  const key = document.getElementById("template").value;
  const input = {
    major: document.getElementById("major").value,
    gpa: document.getElementById("gpa").value,
    school: document.getElementById("school").value,
    career: document.getElementById("career").value,
    activity: document.getElementById("activity").value,
  };
  if (!key || !input.major || !input.gpa) { alert("请填写专业方向、本科专业与 GPA"); return; }
  const tp = window._templates[key];
  const html = `<h2 style="text-align:center">Personal Statement</h2>` +
    `<h3 style="text-align:center;color:#555">${key}</h3>` +
    tp.sections.map(sec => {
      const raw = fillVars(tp[sec], input);
      const block = raw.trim();
      return `<p style="text-indent:2em;margin:10px 0">${block || `<i style="color:#999">[${sec} 待补充：请描述这一段的内容]</i>`}</p>`;
    }).join("");
  document.getElementById("psArea").innerHTML = html;
  store.set("ps:draft", { html, key, input });
}
function exportPdf() {
  const el = document.getElementById("psArea");
  if (typeof html2pdf === "undefined") { window.print(); return; }
  html2pdf().set({ margin: 10, filename: "my-personal-statement.pdf", html2canvas: { scale: 2 }, jsPDF: { unit: "mm", format: "a4" } }).from(el).save()
    .catch(() => window.print());
}
window.addEventListener("load", () => { const d = store.get("ps:draft", null); if (d) document.getElementById("psArea").innerHTML = d.html; });
```

模板文案要求（每个 template 的 6 个 section 都要有实际可用的段落文字，不得留空；占位符以外的文字为通稿）。以"计算机科学"为例，实施时按下述质量与结构撰写（可换用更自然的中文，但必须包含对应占位符）：

```json
"templates": {
  "计算机科学": {
    "opening": "我本科主修{major}。四年的系统学习让我意识到，真正的热爱源于一次次解决实际问题的过程，也让我坚定了在海外深造、走向该领域前沿的决心。",
    "academic": "本科期间我的 GPA 达到 {gpa}，专业课成绩尤其突出。我修读了数据结构、操作系统、计算机网络等核心课程，并在课程项目中独立完成了一个分布式文件系统原型，这培养了我扎实的工程能力与严谨的研究思维。",
    "activity": "在校期间，{activity}。这些经历让我学会了团队协作与时间管理，也让我更清楚自己希望在研究生阶段深耕的方向。",
    "major": "我选择申请 {school} 的该专业，是因为其课程设置兼顾理论基础与工业实践，导师团队在人工智能与系统方向成果卓著。我相信这里能最大化发挥我的技术积累。",
    "career": "完成学业后，我希望 {career}。贵校的校友网络与科研资源将是我实现这一目标的重要起点。",
    "closing": "我期待在{school}继续探索{major}的边界，也相信我的学术背景、项目经验与执着精神能够支撑我顺利完成研究生学业并做出自己的贡献。"
  }
}
```

- [ ] **Step 3: 手动验收**

打开 `ps.html`：① 选择"计算机科学"模板，填专业/GPA/校内表现，点"生成文书"；② 预览出现 6 段结构完整的 PS，个人化信息已填入、`{…}` 占位符全部被替换；③ 未填目标院校时 `{school}` 显示"贵校"；④ 预览可编辑、可导出 PDF；⑤ 刷新后草稿保留。

- [ ] **Step 4: Commit**

```bash
git add js/ps.js ps.html data/ps-templates.json
git commit -m "feat: 文书生成器 - 模板渲染与编辑导出"
```

---

## Task 10: 雅思板块静态资源库 ielts.html + js/ielts.js

**Files:**
- Create: `js/ielts.js`
- Modify: `ielts.html`、`data/ielts-resources.json`

**Interfaces:**
- Consumes: Task 2 的 ielts-resources.json 结构
- Produces: 资源库渲染（书籍/博主/视频/分数段路径）+ 计划生成器容器（Task 11 填充）

- [ ] **Step 1: 把 `data/ielts-resources.json` 内容补全**

- `books`：≥8 本真实书籍（如剑桥雅思真题 4-19、王陆听力语料库、顾家北手把手教你雅思写作、刘洪波雅思阅读真经、慎小嶷十天突破口语 等），每本含 `skill`（listening/reading/writing/speaking/general）、`level`（入门/进阶/冲刺）
- `bloggers`：≥6 个真实 B站 UP 主（如：雅思哥、天狗吃月亮-雅思、Charlie有好好学习、Rosie老师聊雅思 等），含 `uid` 或 `url`、`skills`、`desc`
- `videos`：听说读写各 ≥3 条真实视频链接（B站链接），含 `title`、`url`、`level`
- `paths`：5.5 / 6 / 6.5 / 7+ 四档，每档数组 ≥4 条学习建议

注意：所有书籍/UP主/视频为真实存在的信息，实施时通过 web_fetch/搜索核验链接可达。

- [ ] **Step 2: 编写 `js/ielts.js` 资源库渲染**

```js
async function renderResources() {
  const d = await Loader.loadJSON("data/ielts-resources.json");
  const skillNames = { listening:"听力", reading:"阅读", writing:"写作", speaking:"口语", general:"综合" };
  const booksHtml = d.books.map(b => `
    <div class="card"><h3>${b.name}</h3>
      <p class="muted">${b.author || ""} · ${skillNames[b.skill]||""} · ${b.level||""}</p>
      <p>${b.desc || ""}</p></div>`).join("");
  const bloggerHtml = d.bloggers.map(b => `
    <div class="card"><h3>${b.name}</h3>
      <p class="muted">擅长: ${(b.skills||[]).map(s=>skillNames[s]||s).join("、")}</p>
      <p>${b.desc || ""}</p>
      <a class="btn secondary" href="${b.url}" target="_blank" rel="noopener">去 B 站关注</a></div>`).join("");
  const videoHtml = Object.entries(d.videos).map(([skill, list]) => `
    <h3>${skillNames[skill]}</h3>` + list.map(v =>
      `<p><a href="${v.url}" target="_blank" rel="noopener">${v.title}</a> <span class="muted">${v.level||""}</span></p>`).join("")).join("");
  const pathHtml = Object.entries(d.paths).map(([tier, tips]) => `
    <div class="card"><h3>目标 ${tier}</h3><ul>${tips.map(t=>`<li>${t}</li>`).join("")}</ul></div>`).join("");
  document.getElementById("books").innerHTML = booksHtml;
  document.getElementById("bloggers").innerHTML = bloggerHtml;
  document.getElementById("videos").innerHTML = videoHtml;
  document.getElementById("paths").innerHTML = pathHtml;
}
```

- [ ] **Step 3: 手动验收**

打开 `ielts.html`：书籍卡片、博主卡片（含跳转链接）、听说读写视频、四档分数段路径全部正常渲染，链接可点。

- [ ] **Step 4: Commit**

```bash
git add js/ielts.js ielts.html data/ielts-resources.json
git commit -m "feat: 雅思板块 - 静态资源库渲染"
```

---

## Task 11: 雅思计划生成器 ielts-plan.js（TDD）+ 计划表 UI

**Files:**
- Create: `tests/ielts-plan.test.js`
- Create: `js/ielts-plan.js`
- Modify: `ielts.html`（加入计划生成表单与结果区 `#planResult`）、`js/ielts.js`（计划生成交互）

**Interfaces:**
- Consumes: Task 10 的 ielts-resources.json（books/videos 需按 skill 可筛选）
- Produces: `js/ielts-plan.js` 导出（Node）：
  - `computeGaps(scores, target)` → `[{skill, current, target, gap}]` 按 gap 降序
  - `planWeeks(gaps)` → number（最大 gap ≤0.5 → 4；≤1 → 6；否则 8）
  - `buildWeeklyPlan(scores, target, resources)` → `[{week, focus, tasks[]}]`：每周 focus 为按轮换优先级最高的单项（第一周取 gap 最大项，之后每 2 周轮换一次，始终保证 gap 大的项出现频率更高），tasks 为该周 focus 对应的 2 个 book 章节/书名 + 2 个视频标题与 url + 1 条练习建议
- 浏览器端导出全局 `IeltsPlan`

- [ ] **Step 1: 写失败测试 `tests/ielts-plan.test.js`**

```js
const { test } = require("node:test");
const assert = require("node:assert");
const P = require("../js/ielts-plan.js");

test("computeGaps 按差距降序", () => {
  const g = P.computeGaps({listening:6, reading:6.5, writing:5, speaking:6}, {listening:6.5, reading:7, writing:6.5, speaking:6.5});
  assert.strictEqual(g[0].skill, "writing");
  assert.ok(g.every((x,i,a)=> i===0 || a[i-1].gap >= x.gap));
});

test("planWeeks 按最大差距", () => {
  assert.strictEqual(P.planWeeks([{gap:0.3}]), 4);
  assert.strictEqual(P.planWeeks([{gap:0.8}]), 6);
  assert.strictEqual(P.planWeeks([{gap:2}]), 8);
});

test("buildWeeklyPlan 周数与 focus 覆盖", () => {
  const resources = {
    books: [{name:"书A", skill:"writing"}, {name:"书B", skill:"writing"}, {name:"书C", skill:"reading"}, {name:"书D", skill:"reading"}],
    videos: { writing: [{title:"视A", url:"u1"}], reading: [{title:"视B", url:"u2"}] },
    paths: {},
  };
  const plan = P.buildWeeklyPlan(
    {listening:6, reading:6.5, writing:5, speaking:6},
    {listening:6.5, reading:7, writing:6.5, speaking:6.5}, resources);
  assert.strictEqual(plan.length, 8); // 最大 gap 1.5 → 8 周
  assert.ok(plan[0].focus === "writing");
  assert.ok(plan[0].tasks.length >= 3);
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `node --test tests/ielts-plan.test.js`
Expected: FAIL，`Cannot find module '../js/ielts-plan.js'`

- [ ] **Step 3: 实现 `js/ielts-plan.js`**

```js
const SKILLS = ["listening", "reading", "writing", "speaking"];
function computeGaps(scores, target) {
  return SKILLS.map(skill => ({
    skill,
    current: scores[skill],
    target: target[skill],
    gap: +(target[skill] - scores[skill]).toFixed(1),
  })).sort((a, b) => b.gap - a.gap);
}
function planWeeks(gaps) {
  const maxGap = gaps[0].gap;
  if (maxGap <= 0.5) return 4;
  if (maxGap <= 1) return 6;
  return 8;
}
function pickTasks(resources, skill, nBooks, nVideos) {
  const books = (resources.books || []).filter(b => b.skill === skill).slice(0, nBooks);
  const vids = (resources.videos?.[skill] || []).slice(0, nVideos);
  return [
    ...books.map(b => `精读/精练《${b.name}》`),
    ...vids.map(v => `观看视频《${v.title}》: ${v.url}`),
  ];
}
function buildWeeklyPlan(scores, target, resources) {
  const gaps = computeGaps(scores, target);
  const weeks = planWeeks(gaps);
  const order = [gaps[0].skill, gaps[1].skill, gaps[2].skill, gaps[3].skill];
  const plan = [];
  for (let w = 0; w < weeks; w++) {
    const focus = order[Math.min(Math.floor(w / 2), 3)]; // 每 2 周轮换，按差距优先排序
    const tasks = pickTasks(resources, focus, 2, 2);
    tasks.push(`每日 30 分钟 ${focus} 专项训练（真题精听/限时阅读/范文仿写/口语录音自评）`);
    plan.push({ week: w + 1, focus, tasks });
  }
  return plan;
}
if (typeof module !== "undefined") {
  module.exports = { computeGaps, planWeeks, buildWeeklyPlan };
}
```

- [ ] **Step 4: 运行测试确认通过**

Run: `node --test tests/ielts-plan.test.js`
Expected: 3 个 test 全部 PASS

- [ ] **Step 5: 计划表 UI（改 `ielts.html` + `js/ielts.js`）**

`ielts.html` 计划生成表单：听力/阅读/写作/口语四个小分输入（0-9，步长 0.5）+ 目标分输入 + "生成备考计划"按钮 + `<div id="planResult">`。

`js/ielts.js` 追加：

```js
async function generatePlan() {
  const g = (id) => parseFloat(document.getElementById(id).value);
  const scores = { listening: g("p-l"), reading: g("p-r"), writing: g("p-w"), speaking: g("p-s") };
  const target = { listening: g("t-l"), reading: g("t-r"), writing: g("t-w"), speaking: g("t-s") };
  if (Object.values(scores).some(isNaN) || Object.values(target).some(isNaN)) { alert("请填写四个小分与目标分"); return; }
  const d = await Loader.loadJSON("data/ielts-resources.json");
  const plan = IeltsPlan.buildWeeklyPlan(scores, target, d);
  const skillNames = { listening:"听力", reading:"阅读", writing:"写作", speaking:"口语" };
  document.getElementById("planResult").innerHTML = `<h2>你的 ${plan.length} 周备考计划</h2>` +
    plan.map(p => `<div class="card"><h3>第 ${p.week} 周 · 重点：${skillNames[p.focus]}</h3><ul>${p.tasks.map(t=>`<li>${t}</li>`).join("")}</ul></div>`).join("") +
    `<button class="btn secondary" onclick="window.print()">打印计划</button>`;
  store.set("ielts:plan", document.getElementById("planResult").innerHTML);
}
```

`ielts.html` 引入顺序：`common.js` → `data-loader.js` → `ielts-plan.js` → `ielts.js`。页面加载时从 `store.get("ielts:plan")` 恢复上次计划。

- [ ] **Step 6: 手动验收**

打开 `ielts.html`：① 填小分（如 6/6.5/5/6，目标 6.5/7/6.5/6.5）点生成 → 出现 8 周计划表，第一周重点为写作（差距最大项），每周任务含书、视频、每日训练；② 最大差距 ≤0.5 时计划为 4 周；③ 打印按钮可用；④ 刷新后计划保留。

- [ ] **Step 7: Commit**

```bash
git add js/ielts-plan.js js/ielts.js ielts.html tests/ielts-plan.test.js
git commit -m "feat: 雅思个性化备考计划 (TDD 通过)"
```

---

## Task 12: 完整数据填充 —— 30-50 所学校 + 专业映射扩充

**Files:**
- Modify: `data/schools.json`（扩充至 30-50 所）、`data/majors.json`（扩充至 ≥20 个大类）、`data/ps-templates.json`（新增 ≥5 个大类模板）

**Interfaces:**
- Consumes: Task 2 的 schema（字段缺一不可，`gpaGate` 4.0 制、金额万元/年）
- Produces: 全量数据，通过 `node tests/validate-data.js`

- [ ] **Step 1: 扩充 `data/schools.json`**

通过 web_fetch/搜索核验真实公开信息（QS 排名、官网学费区间、录取门槛），覆盖国家比例建议：英国 10-12 所（G5+王爱曼华等）、美国 8-10 所（常春藤+TOP30 部分）、澳大利亚 5-6 所（八大）、加拿大 4-5 所、香港 4-5 所、新加坡 2-3 所、欧洲 3-5 所（荷兰代尔夫特、德国慕尼黑工大、法国巴黎综合理工等）。每所字段按 schema 完整填写，`totalCostAnnual = tuitionPerYear + livingPerYear` 必须自洽。

- [ ] **Step 2: 扩充 `data/majors.json`**

新增类目覆盖工科/商科/理科/文科/医科主要本科专业，每个类目映射 2-5 个海外专业方向，方向命名与 schools.json 的 `hotMajors` 保持一致（推荐引擎按字符串匹配）。

- [ ] **Step 3: 扩充 `data/ps-templates.json`**

新增模板大类 ≥5 个（与 majors.json 大类对齐），每个含 6 个 section 的完整段落文案。

- [ ] **Step 4: 运行校验**

Run: `node tests/validate-data.js`
Expected: `数据校验通过: N 所学校`，N ≥ 30

- [ ] **Step 5: 补充校验**（打开 `schools.html` 与 `quiz.html`）

确认学校库能列出全部学校、筛选正常；自测推荐各专业类目可被下拉选择且推荐不报错。

- [ ] **Step 6: Commit**

```bash
git add data/schools.json data/majors.json data/ps-templates.json
git commit -m "data: 扩充至 30+ 所学校与专业映射"
```

---

## Task 13: 图片素材

**Files:**
- Create: `images/schools/*.jpg`（每校一张，文件名与 schools.json 的 `image` 字段一致）
- Create: `images/banner/banner-home.jpg`、`images/banner/banner-ielts.jpg`

**Interfaces:**
- Consumes: schools.json 的 `image` 字段
- Produces: 全部图片就位，无 404

- [ ] **Step 1: 学校实景图**

用 MCP 图片搜索或浏览器工具为每所学校获取真实校园图（优先官方/维基共享图片），统一 `jpg`，存 `images/schools/<id>.jpg`。若某校实在找不到可授权图片，将其 `image` 字段置空字符串并在 Task 14 验收中确认该卡片隐藏图片不报错。

- [ ] **Step 2: banner 图**

调用 seedream 生成两张简洁纯白风格 banner（一张留学主题、一张雅思主题），存 `images/banner/`。

- [ ] **Step 3: 验收**

打开 `schools.html` 逐校确认图片正常显示、无 404 报错（浏览器 console 检查）。

- [ ] **Step 4: Commit**

```bash
git add images/
git commit -m "assets: 学校实景图与 banner"
```

---

## Task 14: 首页成品 + 响应式打磨 + README

**Files:**
- Modify: `index.html`、`css/style.css`
- Create: `README.md`

**Interfaces:**
- Consumes: 全部既有页面与数据
- Produces: 成品首页、响应式样式、部署文档

- [ ] **Step 1: 编写 `index.html` 成品**

结构：大标题 + 一句话定位 → banner 图（`images/banner/banner-home.jpg`）→ 四大板块入口卡片（自测推荐/学校库/申请流程/CV 与文书/雅思备考 → 五张卡片，各含图标 emoji、描述、按钮链接）→ 数据规模提示（"收录 N 所主流院校" 从 schools.json 动态读取）→ footer 已由 common.js 渲染。

- [ ] **Step 2: 响应式打磨**

在 `css/style.css` 补 `.grid-2`/`.grid-3` 网格类（`@media(max-width:768px)` 降为单列），统一所有页面的间距与移动端体验；浏览器缩放至 375px 宽度逐页检查无横向滚动、导航换行正常。

- [ ] **Step 3: 编写 `README.md`**

内容：项目简介、本地打开方式（`python -m http.server 8000` 或直接双击 index.html，注明 file:// 下部分浏览器 fetch 受限故推荐本地服务器）、部署到 GitHub Pages / Vercel 步骤、目录结构说明、数据文件格式说明（schools.json 字段表）、如何扩充学校数据。

- [ ] **Step 4: 验收**

`python -m http.server` 起本地服务后逐页访问全部 8 页无 console 报错；README 步骤可照做。

- [ ] **Step 5: Commit**

```bash
git add index.html css/style.css README.md
git commit -m "feat: 首页成品、响应式打磨与 README"
```

---

## Task 15: 全站验收

**Files:**
- 无新增（验收任务）

**Interfaces:**
- Consumes: 全部任务产物

- [ ] **Step 1: 逐页跑验收清单**

在本地服务器（`python -m http.server 8000`）下逐页执行：

| 页面 | 验收点 |
|---|---|
| index | 导航 7 项可跳转、banner 显示、5 张入口卡片可用、学校数显示正确 |
| quiz | 专业下拉加载、GPA 两种制式切换、三档结果渲染、详情跳转、必填校验 |
| schools | 国家筛选、搜索、图片懒加载无 404 |
| school | 详情字段、"整理中"占位、官网链接新窗口、无效 id 提示 |
| process | 6 节内容完整 |
| cv | 增删经历、生成、编辑、导出 PDF、打印降级、草稿恢复 |
| ps | 模板选择、占位符替换、编辑导出、草稿恢复 |
| ielts | 资源库渲染、链接可达、计划生成 4/6/8 周、打印、草稿恢复 |

- [ ] **Step 2: 逻辑测试回归**

Run: `node --test tests/`
Expected: 全部 test PASS；`node tests/validate-data.js` 通过

- [ ] **Step 3: 修复发现的问题**（如有），每处修复单独 commit

- [ ] **Step 4: 最终 Commit（如无问题则无新提交）**

---

## 执行顺序依赖

Task 1 → 2 → 3 可并行（3 依赖 2 的 schema 约定但不依赖文件存在）；4 依赖 2、3；5、6 依赖 2；7 依赖 1；8、9 依赖 1；10 依赖 2；11 依赖 10；12 依赖 2；13 依赖 12（image 字段对齐）；14 依赖全部；15 依赖全部。
