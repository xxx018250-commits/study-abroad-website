/* CV 生成器：表单 → 可编辑预览 → 本地草稿（cv:draft）→ PDF 导出（html2pdf，降级 window.print） */
function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/* 动态增删教育 / 经历 entry；type: "edu" | "exp" */
function addEntry(type) {
  const box = document.getElementById(type === "edu" ? "eduBox" : "expBox");
  const div = document.createElement("div");
  div.className = "entry";
  const titlePh = type === "edu" ? "学校/专业" : "公司/职位";
  div.innerHTML = `
    <div class="row">
      <input placeholder="起止时间" class="t-time">
      <input placeholder="${titlePh}" class="t-title">
      <button type="button" class="del" onclick="this.closest('.entry').remove()">删除</button>
    </div>
    <textarea rows="2" placeholder="描述（课程/项目/成果）" class="t-desc"></textarea>`;
  box.appendChild(div);
}

/* 生成标准留学 CV 排版并写入 #cvArea，保存草稿 */
function renderCV() {
  const g = (id) => document.getElementById(id).value.trim();
  const base = g("cvBase");
  const sec = (title, entries) => {
    const items = entries.map(e => {
      const rawT = e.querySelector(".t-time").value.trim();
      const rawN = e.querySelector(".t-title").value.trim();
      const rawD = e.querySelector(".t-desc").value.trim();
      if (!rawT && !rawN && !rawD) return ""; /* 整条为空则跳过，避免空占位 */
      const t = esc(rawT), n = esc(rawN);
      const d = esc(rawD).replace(/\n/g, "<br>");
      return `<div style="margin-bottom:8px"><b>${t && n ? t + " | " + n : n || t}</b>${d ? "<br>" + d : ""}</div>`;
    }).filter(Boolean).join("");
    return items ? `<h3 style="border-bottom:1px solid #ddd;margin:14px 0 8px">${title}</h3>${items}` : "";
  };
  const cvArea = document.getElementById("cvArea");
  cvArea.innerHTML = `
    <h1 style="text-align:center;font-size:24px">${esc(g("name")) || "姓名"}</h1>
    <p style="text-align:center;color:#555">${[esc(g("phone")), esc(g("email"))].filter(Boolean).join(" · ")}</p>
    ${base ? `<p style="text-align:center;color:#555">${esc(base)}</p>` : ""}
    ${sec("教育背景", [...document.querySelectorAll("#eduBox .entry")])}
    ${sec("实习与项目经历", [...document.querySelectorAll("#expBox .entry")])}
    ${g("skills") ? `<h3 style="border-bottom:1px solid #ddd;margin:14px 0 8px">技能与证书</h3><p>${esc(g("skills")).replace(/\n/g, "<br>")}</p>` : ""}
    ${g("lang") ? `<h3 style="border-bottom:1px solid #ddd;margin:14px 0 8px">语言成绩</h3><p>${esc(g("lang")).replace(/\n/g, "<br>")}</p>` : ""}`;
  store.set("cv:draft", { html: cvArea.innerHTML });
}

/* 导出 PDF：html2pdf 缺失或失败时降级浏览器打印 */
function exportPdf() {
  const el = document.getElementById("cvArea");
  if (!el.innerHTML.trim()) { alert("预览为空：请先填写信息并点击「生成 CV」"); return; }
  if (typeof html2pdf === "undefined") { window.print(); return; }
  html2pdf().set({
    margin: 10,
    filename: "my-cv.pdf",
    html2canvas: { scale: 2 },
    jsPDF: { unit: "mm", format: "a4" }
  }).from(el).save().catch(() => window.print());
}

/* 清空表单与预览，并清除草稿 */
function clearCV() {
  ["name", "phone", "email", "cvBase", "skills", "lang"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  ["eduBox", "expBox"].forEach(id => {
    const box = document.getElementById(id);
    if (box) { box.innerHTML = ""; addEntry(id === "eduBox" ? "edu" : "exp"); }
  });
  const cvArea = document.getElementById("cvArea");
  if (cvArea) cvArea.innerHTML = "";
  store.set("cv:draft", { html: "" });
}

/* 页面加载：恢复草稿；预览区直接编辑时自动保存；从个人档案预填表单 */
window.addEventListener("load", () => {
  const d = store.get("cv:draft", null);
  const el = document.getElementById("cvArea");
  if (!el) return;
  if (d) el.innerHTML = d.html;
  el.addEventListener("input", () => store.set("cv:draft", { html: el.innerHTML }));
  prefillFromProfile();
});

/* 从个人档案预填基本信息（仅填充空字段） */
function prefillFromProfile() {
  const p = store.profile.get();
  if (!p) return;
  const setIfEmpty = (id, v) => {
    if (v && !document.getElementById(id).value) document.getElementById(id).value = v;
  };
  setIfEmpty("name", p.name);
  setIfEmpty("phone", p.phone);
  setIfEmpty("email", p.email);
  if (p.major || p.university) {
    setIfEmpty("cvBase", `目标：${p.major || "相关专业"} 硕士${p.university ? `（本科：${p.university}）` : ""}`);
  }
  setIfEmpty("skills", p.skills);
}
