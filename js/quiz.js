/* 自测推荐问卷交互 — quiz.js（Task 4）
 * 依赖（按页面加载顺序）：common.js 的 store / data-loader.js 的 Loader / recommend.js 的 Recommend。
 * 全局接口：init() 加载专业下拉并回填上次问卷；startQuiz() 收集校验并渲染三档结果；renderResult(buckets) 渲染结果卡片。
 */

const majorsMap = {};
const COUNTRY_LABELS = { uk: "英国", us: "美国", au: "澳大利亚", ca: "加拿大", hk: "香港", sg: "新加坡", eu: "欧洲", kr: "韩国", my: "马来西亚", jp: "日本" };

/** 加载 majors.json 填充专业下拉（按学科门类分组），并恢复 localStorage 中最近一次问卷 */
async function init() {
  let m = {};
  try {
    m = await Loader.loadJSON("data/majors.json");
    Object.assign(majorsMap, m);
  } catch (e) {
    console.error("专业列表加载失败", e);
  }
  const majorEl = document.getElementById("major");
  if (!majorEl) return;
  try {
    // 优先分组渲染；若 renderMajorOptions 不可用（缓存旧版 common.js）则回退平铺
    majorEl.innerHTML = typeof renderMajorOptions === "function"
      ? renderMajorOptions(m, "请选择本科专业")
      : `<option value="">请选择本科专业</option>` + Object.keys(m).map(k => `<option value="${k}">${k}</option>`).join("");
  } catch (e) {
    console.error("专业下拉渲染失败，回退平铺", e);
    majorEl.innerHTML = `<option value="">请选择本科专业</option>` + Object.keys(m).map(k => `<option value="${k}">${k}</option>`).join("");
  }
  try { restoreLastQuiz(); } catch (e) { console.error("回填上次问卷失败", e); }
  try { prefillFromProfile(); } catch (e) { console.error("档案预填失败", e); }
}

/* 从个人档案预填（仅填充空字段，不覆盖用户已填内容） */
function prefillFromProfile() {
  const p = store.profile.get();
  if (!p) return;
  const majorEl = document.getElementById("major");
  if (!majorEl.value && p.major && majorEl.querySelector(`option[value="${p.major}"]`)) majorEl.value = p.major;
  if (!document.getElementById("gpa").value && p.gpa) {
    let g = parseFloat(p.gpa);
    if (p.gpaScale === "5") { g = Math.round(g * 0.8 * 100) / 100; }
    const r4 = document.querySelector('input[name=gpaScale][value="4"]');
    const r100 = document.querySelector('input[name=gpaScale][value="100"]');
    if (r4 && r100) { r4.checked = p.gpaScale !== "100"; r100.checked = p.gpaScale === "100"; }
    document.getElementById("gpa").value = g;
  }
  if (Array.isArray(p.countries) && p.countries.length) {
    document.querySelectorAll("input[name=country]").forEach(cb => {
      if (!cb.checked && p.countries.includes(cb.value)) cb.checked = true;
    });
  }
  if (!document.querySelector("input[name=purpose]:checked") && p.purpose) {
    const r = document.querySelector(`input[name=purpose][value="${p.purpose}"]`);
    if (r) r.checked = true;
  }
  if (!document.getElementById("budget").value && p.budget) document.getElementById("budget").value = p.budget;
}

/** 收集并校验问卷输入，保存 quiz:last 后调用推荐引擎渲染结果 */
function startQuiz() {
  const major = document.getElementById("major").value;
  const rawGpa = document.getElementById("gpa").value.trim();
  const scaleEl = document.querySelector("input[name=gpaScale]:checked");
  const scale = scaleEl ? scaleEl.value : "4";
  const purposeEl = document.querySelector("input[name=purpose]:checked");
  const budget = parseFloat(document.getElementById("budget").value);

  if (!major) { alert("请选择本科专业"); return false; }
  if (rawGpa === "" || !isFinite(parseFloat(rawGpa))) { alert("请填写 GPA 成绩"); return false; }
  const gpaNum = parseFloat(rawGpa);
  const maxGpa = scale === "100" ? 100 : 4;
  if (gpaNum < 0 || gpaNum > maxGpa) {
    alert(scale === "100" ? "百分制 GPA 需在 0–100 之间" : "4.0 制 GPA 需在 0–4 之间");
    return false;
  }
  if (!purposeEl) { alert("请选择留学目的"); return false; }
  if (!isFinite(budget) || budget <= 0) { alert("请填写年度预算（万元/年）"); return false; }

  const input = {
    major,
    countries: [...document.querySelectorAll("input[name=country]:checked")]
      .map(c => c.value === "all" ? "" : c.value)
      .filter(Boolean),
    gpa: Recommend.normalizeGpa(gpaNum, scale),
    purpose: purposeEl.value,
    budget,
    langType: document.getElementById("langType").value || "",
    langScore: document.getElementById("langScore").value || "",
  };

  store.set("quiz:last", input);
  // 提交后跳转到独立推荐结果页（return false 阻止表单默认提交，否则刷新覆盖跳转）
  location.href = "quiz-result.html";
  return false;
}

/** 渲染冲刺 / 匹配 / 保底三档院校卡片 */
function renderResult(buckets) {
  const labels = { reach: "冲刺院校", match: "匹配院校", safety: "保底院校" };
  const tones = {
    reach: { border: "#dc2626", bg: "rgba(220,38,38,.05)" },
    match: { border: "#1e3a8a", bg: "rgba(30,58,138,.05)" },
    safety: { border: "#16a34a", bg: "rgba(22,163,74,.05)" },
  };
  const total = buckets.reach.length + buckets.match.length + buckets.safety.length;
  if (total === 0) {
    document.getElementById("result").innerHTML =
      '<div class="card"><h2>暂无推荐</h2>' +
      '<p class="muted">未找到符合条件的院校，请尝试放宽预算、调整目标国家或目的后重试。</p></div>';
    return;
  }
  const html = ["reach", "match", "safety"].map(k => `
    <h2>${labels[k]} <small class="muted">(${buckets[k].length})</small></h2>
    <div class="cards">
      ${buckets[k].map(({ school, score }) => `
        <div class="card" style="border-left:4px solid ${tones[k].border};background:${tones[k].bg}">
          <h3>${school.nameZh} <small>${school.name}</small></h3>
          <p>国家: ${COUNTRY_LABELS[school.country] || school.country} · 世界排名: ${school.worldRank} · 年均总花费: ${school.totalCostAnnual} 万元</p>
          <p>推荐专业: ${school.hotMajors.slice(0, 3).join("、")}</p>
          <p>匹配度: ${Math.round(score)}/100 · 申请要求 GPA ${school.gpaGate}+ · 雅思 ${school.ieltsRequirement}</p>
          <a class="btn" href="school.html?id=${school.id}">查看详情</a>
        </div>`).join("") || '<p class="muted">该档暂无推荐</p>'}</div>`).join("");
  document.getElementById("result").innerHTML = html;
}

/** 从 localStorage 恢复最近一次问卷（quiz:last）到表单 */
function restoreLastQuiz() {
  const last = store.get("quiz:last", null);
  if (!last || typeof last !== "object") return;
  const majorEl = document.getElementById("major");
  if (last.major && majorEl.querySelector(`option[value="${last.major}"]`)) {
    majorEl.value = last.major;
  }
  if (Array.isArray(last.countries)) {
    document.querySelectorAll("input[name=country]").forEach(cb => {
      cb.checked = last.countries.length ? last.countries.includes(cb.value) : cb.value === "all";
    });
  }
  if (typeof last.gpa === "number" && isFinite(last.gpa)) {
    document.getElementById("gpa").value = last.gpa;
    // 存储的 gpa 为已归一化的 4.0 制，回填时切回 4.0 制
    const r4 = document.querySelector('input[name=gpaScale][value="4"]');
    if (r4) r4.checked = true;
  }
  if (last.purpose) {
    const r = document.querySelector(`input[name=purpose][value="${last.purpose}"]`);
    if (r) r.checked = true;
  }
  if (typeof last.budget === "number" && isFinite(last.budget)) {
    document.getElementById("budget").value = last.budget;
  }
}
