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

/* 示例数据：一份"很厉害"的张三 CV */
const CV_EXAMPLE = {
  name: "张三",
  phone: "+86 138 0000 0000",
  email: "zhangsan@example.com",
  cvBase: "清华大学计算机科学与技术本科应届生 · 目标：人工智能方向硕士",
  edu: [
    { time: "2021.09 – 2025.06", title: "清华大学 · 计算机科学与技术（GPA 3.9/4.0）", desc: "专业排名前 5%；获国家奖学金、清华之友奖学金；主修机器学习、数据结构、操作系统、计算机网络" },
  ],
  exp: [
    { time: "2024.06 – 2024.09", title: "字节跳动 · AI 算法实习生", desc: "参与大模型推理优化项目，通过算子融合与量化将推理延迟降低 23%；独立搭建数据清洗与评测管线，产出 3 份分析报告" },
    { time: "2023.07 – 2023.09", title: "腾讯 · 后端开发实习生", desc: "负责订单系统微服务拆分与重构，核心接口 QPS 提升至 2 万+；编写技术文档 12 篇并完成团队内部培训" },
    { time: "2022.10 – 2023.05", title: "全国大学生数学建模竞赛 · 队长", desc: "带领三人队伍完成城市碳排放预测模型，获国家一等奖；负责特征工程与论文撰写" },
  ],
  skills: "Python / C++ / PyTorch / TensorFlow / 数据结构与算法 / Git / Docker / 英语流利",
  lang: "雅思 7.5（听力 8.0 阅读 8.0 写作 6.5 口语 7.0）",
};

/* 示例按钮：填入张三的示例数据并生成 CV */
function loadExample() {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
  set("name", CV_EXAMPLE.name);
  set("phone", CV_EXAMPLE.phone);
  set("email", CV_EXAMPLE.email);
  set("cvBase", CV_EXAMPLE.cvBase);
  set("skills", CV_EXAMPLE.skills);
  set("lang", CV_EXAMPLE.lang);
  // 重建教育经历
  document.getElementById("eduBox").innerHTML = "";
  CV_EXAMPLE.edu.forEach(e => {
    addEntry("edu");
    const box = document.getElementById("eduBox");
    const entry = box.lastElementChild;
    entry.querySelector(".t-time").value = e.time;
    entry.querySelector(".t-title").value = e.title;
    entry.querySelector(".t-desc").value = e.desc;
  });
  // 重建实习/项目经历
  document.getElementById("expBox").innerHTML = "";
  CV_EXAMPLE.exp.forEach(e => {
    addEntry("exp");
    const box = document.getElementById("expBox");
    const entry = box.lastElementChild;
    entry.querySelector(".t-time").value = e.time;
    entry.querySelector(".t-title").value = e.title;
    entry.querySelector(".t-desc").value = e.desc;
  });
  renderCV();
  document.getElementById("cvArea").scrollIntoView({ behavior: "smooth", block: "start" });
}

/* 翻译成英文：调用 Google 翻译免费接口翻译预览文本；失败提示需要梯子 */
async function translateToEn() {
  const el = document.getElementById("cvArea");
  const text = (el.innerText || "").trim();
  if (!text) { alert("请先生成 CV 内容，再点击「翻译成英文」"); return; }
  try {
    const res = await fetch(
      "https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=en&dt=t&q=" + encodeURIComponent(text),
      { method: "GET" }
    );
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    const en = data[0].map(x => x[0] || "").join("");
    el.innerHTML = `<p style="white-space:pre-wrap;line-height:1.6">${esc(en)}</p>`;
    store.set("cv:draft", { html: el.innerHTML });
    alert("已翻译为英文（可继续手动编辑后导出 PDF）。");
  } catch (e) {
    alert("翻译失败：请确认网络可访问 Google 翻译（需要梯子），或手动用英文重写内容。");
  }
}
