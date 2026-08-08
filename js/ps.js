/* 文书生成器：模板 → 占位符替换 → 可编辑预览 → 本地草稿（ps:draft）→ PDF 导出（html2pdf，降级 window.print） */
function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/* 加载模板：填充专业方向下拉，缓存 templates 与 sections 顺序 */
async function init() {
  try {
    const t = await Loader.loadJSON("data/ps-templates.json");
    window._templates = t.templates;
    window._sections = t.sections || ["opening", "academic", "activity", "major", "career", "closing"];
    document.getElementById("template").innerHTML =
      Object.keys(t.templates).map(k => `<option value="${k}">${k}</option>`).join("");
  } catch (e) {
    document.getElementById("template").innerHTML = '<option value="">模板加载失败，请刷新重试</option>';
  }
}

/* 多行校内表现合并为顿号分隔列表；为空时给出待补充引导 */
function actList(v) {
  const lines = String(v || "").trim().split(/\s*\n+\s*/).map(s => s.trim()).filter(Boolean);
  if (!lines.length) return '<i style="color:#999">此处待补充：请逐行填写你的奖项 / 科研 / 社团 / 活动经历</i>';
  return lines.map(esc).join("、");
}

/* 占位符替换：{major} {gpa} {school} {career} {activity} */
function fillVars(s, input) {
  return s
    .replaceAll("{major}", esc(input.major))
    .replaceAll("{gpa}", esc(input.gpa))
    .replaceAll("{school}", esc(input.school) || "贵校")
    .replaceAll("{career}", esc(input.career) || "在该领域深耕发展")
    .replaceAll("{activity}", actList(input.activity));
}

/* 生成文书：6 段 PS 渲染进 #psArea 并保存草稿 */
function renderPS() {
  const key = document.getElementById("template").value;
  const input = {
    major: document.getElementById("major").value.trim(),
    gpa: document.getElementById("gpa").value.trim(),
    school: document.getElementById("school").value.trim(),
    career: document.getElementById("career").value.trim(),
    activity: document.getElementById("activity").value.trim(),
  };
  if (!key || !input.major || !input.gpa) { alert("请填写专业方向、本科专业与 GPA"); return; }
  const tp = window._templates[key];
  const sections = window._sections || ["opening", "academic", "activity", "major", "career", "closing"];
  const html = `<h2 style="text-align:center">Personal Statement</h2>` +
    `<h3 style="text-align:center;color:#555">${esc(key)}</h3>` +
    sections.map(sec => {
      const raw = fillVars(tp[sec] || "", input);
      const block = raw.trim();
      return `<p style="text-indent:2em;margin:10px 0">${block || `<i style="color:#999">[${sec} 待补充：请描述这一段的内容]</i>`}</p>`;
    }).join("");
  document.getElementById("psArea").innerHTML = html;
  store.set("ps:draft", { html, key, input });
}

/* 导出 PDF：html2pdf 缺失或失败时降级浏览器打印 */
function exportPdf() {
  const el = document.getElementById("psArea");
  if (!el.innerHTML.trim()) { alert("预览为空：请先填写信息并点击「生成文书」"); return; }
  if (typeof html2pdf === "undefined") { window.print(); return; }
  html2pdf().set({
    margin: 10,
    filename: "my-personal-statement.pdf",
    html2canvas: { scale: 2 },
    jsPDF: { unit: "mm", format: "a4" }
  }).from(el).save().catch(() => window.print());
}

/* 页面加载：初始化模板；恢复草稿；预览区直接编辑时自动保存 */
window.addEventListener("load", () => {
  init();
  prefillFromProfile();
  const d = store.get("ps:draft", null);
  const el = document.getElementById("psArea");
  if (!el) return;
  if (d && d.html) el.innerHTML = d.html;
  el.addEventListener("input", () => store.set("ps:draft", { html: el.innerHTML }));
});

/* 从个人档案预填本科专业与 GPA（仅填充空字段） */
function prefillFromProfile() {
  const p = store.profile.get();
  if (!p) return;
  if (p.major && !document.getElementById("major").value) document.getElementById("major").value = p.major;
  if (p.gpa && !document.getElementById("gpa").value) {
    let g = parseFloat(p.gpa);
    if (p.gpaScale === "5") g = Math.round(g * 0.8 * 100) / 100;
    document.getElementById("gpa").value = g;
  }
}

/* 示例按钮：填入张三的示例数据并生成一份"很厉害"的个人陈述 */
function loadExample() {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  set("template", "计算机科学");
  set("major", "计算机科学与技术");
  set("gpa", "3.9/4.0");
  set("school", "牛津大学");
  set("career", "进入全球顶级人工智能实验室，从事大模型与强化学习研究");
  set("activity", "全国大学生数学建模竞赛国家一等奖（队长）\n字节跳动 AI 实验室实习，参与大模型推理优化\n清华大学人工智能协会会长\n独立完成两篇科研论文（一篇在投 ACL）");
  renderPS();
  document.getElementById("psArea").scrollIntoView({ behavior: "smooth", block: "start" });
}

/* 翻译成英文：调用 Google 翻译免费接口翻译预览文本；失败提示需要梯子 */
async function translateToEn() {
  const el = document.getElementById("psArea");
  const text = (el.innerText || "").trim();
  if (!text) { alert("请先生成文书内容，再点击「翻译成英文」"); return; }
  try {
    const res = await fetch(
      "https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=en&dt=t&q=" + encodeURIComponent(text),
      { method: "GET" }
    );
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    const en = data[0].map(x => x[0] || "").join("");
    el.innerHTML = `<p style="white-space:pre-wrap;line-height:1.6">${esc(en)}</p>`;
    store.set("ps:draft", { html: el.innerHTML, key: document.getElementById("template").value, input: null });
    alert("已翻译为英文（可继续手动编辑后导出 PDF）。");
  } catch (e) {
    alert("翻译失败：请确认网络可访问 Google 翻译（需要梯子），或手动用英文重写内容。");
  }
}
