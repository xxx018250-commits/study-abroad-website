/* 工具页交互：GPA 换算 / 语言对照 / 申请时间线 / 费用试算 / 专业就业速查 */
const COUNTRY_LABELS = { uk:"英国", us:"美国", au:"澳大利亚", ca:"加拿大", hk:"香港", sg:"新加坡", eu:"欧洲", kr:"韩国", my:"马来西亚", jp:"日本" };
const COUNTRY_LIVING = { uk:12, us:15, au:12, ca:11, hk:10, sg:11, eu:10, kr:8, my:5, jp:8 }; // 国家生活费参考（万元/年）

let allSchools = [];

async function initTools() {
  try {
    allSchools = await Loader.allSchools();
    // 国家下拉（含学校数据的国家）
    const countries = [...new Set(allSchools.map(s => s.country))];
    document.getElementById("cost-country").innerHTML =
      `<option value="">请选择国家</option>` +
      countries.map(c => `<option value="${c}">${COUNTRY_LABELS[c] || c}</option>`).join("");
    // 专业下拉（就业速查）
    const majors = await Loader.loadJSON("data/majors.json");
    document.getElementById("career-major").innerHTML =
      `<option value="">请选择专业</option>` +
      Object.keys(majors).map(m => `<option value="${m}">${m}</option>`).join("");
  } catch (e) {
    console.error("工具页初始化失败", e);
  }
}

function show(elId, html) {
  const el = document.getElementById(elId);
  el.innerHTML = html;
  el.hidden = false;
}

/* 1. GPA 换算 */
function doGpa() {
  const v = parseFloat(document.getElementById("gpa-value").value);
  const from = document.getElementById("gpa-from").value;
  const to = document.getElementById("gpa-to").value;
  if (isNaN(v) || v < 0) { alert("请输入有效分数"); return; }
  const label = { "100": "百分制", "4": "4.0 制", "5": "5.0 制" };
  const converted = ToolsLogic.gpaConvert(v, from, to);
  // 英制等级近似（基于换算后的 4.0 制）
  const g4 = ToolsLogic.gpaTo4(v, from);
  const ukHints = [
    "3.7–4.0 ≈ First（一等荣誉）",
    "3.3–3.7 ≈ Upper Second（2:1）",
    "3.0–3.3 ≈ Lower Second（2:2）",
  ];
  const ukHint = g4 >= 3.7 ? ukHints[0] : g4 >= 3.3 ? ukHints[1] : g4 >= 3.0 ? ukHints[2] : "低于 3.0，英制 2:2 以下";
  show("gpa-result",
    `换算结果：<b>${label[from]} ${v} = ${label[to]} ${converted}</b><br>
     <span class="muted">4.0 制对应：${g4.toFixed(2)} ｜ 英制学位近似：${ukHint}（仅供参考，以院校要求为准）</span>`);
}

/* 2. 语言成绩对照 */
function doLang() {
  const v = parseFloat(document.getElementById("lang-value").value);
  const from = document.getElementById("lang-from").value;
  const name = { ielts: "雅思", toefl: "托福", pte: "PTE", duolingo: "多邻国" };
  const r = ToolsLogic.langConvert(v, from);
  if (!r) { alert("分数不在对照范围内，请检查输入"); return; }
  show("lang-result",
    `${name[from]} <b>${v}</b> 约相当于：<br>
     雅思 <b>${r.ielts}</b> ｜ 托福 <b>${r.toefl}</b> ｜ PTE <b>${r.pte}</b> ｜ 多邻国 <b>${r.duolingo}</b><br>
     <span class="muted">对照为官方换算表近似值，具体以院校录取要求为准。</span>`);
}

/* 3. 申请时间线 */
function doTimeline() {
  const term = document.getElementById("tl-term").value;
  const year = parseInt(document.getElementById("tl-year").value, 10);
  const nodes = ToolsLogic.buildTimeline(term, year);
  if (!nodes.length) { alert("请选择有效的入学季与年份（2025–2035）"); return; }
  const enroll = `${year} 年 ${term === "fall" ? "9" : "1"} 月`;
  const html = `<div class="tool-result"><b>目标：${enroll}入学</b>（以下节点可按自身情况调整）</div>
    <div class="tl-nodes">` + nodes.map(n =>
      `<div class="tl-node"><span class="tl-date">${n.year} 年 ${n.month} 月</span><span>${n.label}</span></div>`).join("") + `</div>`;
  document.getElementById("tl-result").innerHTML = html;
  store.set("tools:timeline", { term, year });
}

/* 4. 费用试算 */
function loadSchools() {
  const c = document.getElementById("cost-country").value;
  const sel = document.getElementById("cost-school");
  if (!c) { sel.innerHTML = `<option value="">不选学校（用国家生活费参考）</option>`; return; }
  const list = allSchools.filter(s => s.country === c);
  sel.innerHTML = `<option value="">不选学校（用国家生活费参考）</option>` +
    list.map(s => `<option value="${s.id}">${s.nameZh}（学费 ${s.tuitionPerYear} 万/年）</option>`).join("");
}
function doCost() {
  const c = document.getElementById("cost-country").value;
  if (!c) { alert("请先选择目标国家"); return; }
  const schoolId = document.getElementById("cost-school").value;
  const style = document.getElementById("cost-style").value;
  const school = schoolId ? allSchools.find(s => s.id === schoolId) : null;
  let cost;
  if (school) {
    cost = ToolsLogic.estimateCost(school, style);
  } else {
    const living = Math.round(COUNTRY_LIVING[c] * (ToolsLogic.LIFESTYLE_FACTOR[style] || 1) * 10) / 10;
    cost = { tuition: null, housing: Math.round(living * 0.45 * 10) / 10, other: Math.round(living * 0.55 * 10) / 10, living, total: living };
  }
  const styleName = ToolsLogic.LIFESTYLE_LABEL[style];
  const countryName = COUNTRY_LABELS[c] || c;
  const schoolName = school ? school.nameZh : "（未选学校）";
  const rows = [
    ["学费（年）", cost.tuition === null ? "参考国家生活费模式" : `${cost.tuition} 万元`],
    ["住宿（年）", `${cost.housing} 万元`],
    ["其他生活费（年）", `${cost.other} 万元`],
    ["生活费合计（年）", `${cost.living} 万元`],
  ].map(([k, v]) => `<div class="cost-line"><span>${k}</span><b>${v}</b></div>`).join("");
  show("cost-result",
    `<b>${countryName} · ${schoolName} · ${styleName}</b><br>${rows}
     <div class="cost-line" style="border-bottom:none"><span>年度总花费估算</span><b style="font-size:18px">${cost.total} 万元/年</b></div>
     <span class="muted">估算仅供参考，实际费用以学校官网与当地消费水平为准。</span>`);
}

/* 5. 专业就业速查 */
async function doCareer() {
  const major = document.getElementById("career-major").value;
  if (!major) { alert("请选择专业"); return; }
  const careers = await Loader.loadJSON("data/careers.json");
  const c = careers[major];
  if (!c) { document.getElementById("career-result").innerHTML = `<p class="muted">该专业的就业数据整理中。</p>`; return; }
  const visaNames = { us: "美国", uk: "英国", au: "澳大利亚", ca: "加拿大", hk: "香港", sg: "新加坡" };
  const visa = Object.entries(c.workVisa || {})
    .map(([k, v]) => `<span class="visa">${visaNames[k]}：${v}</span><br>`).join("");
  document.getElementById("career-result").innerHTML = `
    <div class="career-card">
      <h4>${major}</h4>
      <p><b>就业方向：</b>${(c.directions || []).join("、")}</p>
      <p><b>起薪参考：</b>${c.salary || "整理中"}</p>
      <p><b>当地工签政策：</b><br>${visa}</p>
    </div>`;
}
