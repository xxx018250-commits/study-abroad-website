/* 个人档案：填写一次，预填 自测/CV/文书 */
async function initProfile() {
  const m = await Loader.loadJSON("data/majors.json");
  document.getElementById("pf-major").innerHTML =
    `<option value="">请选择</option>` +
    Object.keys(m).map(k => `<option value="${k}">${k}</option>`).join("");
  const p = store.profile.get();
  if (p) fillForm(p);
}

function fillForm(p) {
  const set = (id, v) => { const el = document.getElementById(id); if (el && v !== undefined && v !== null && v !== "") el.value = v; };
  set("pf-name", p.name); set("pf-phone", p.phone); set("pf-email", p.email);
  set("pf-university", p.university); set("pf-major", p.major);
  set("pf-gpa", p.gpa); set("pf-gpaScale", p.gpaScale || "4");
  set("pf-budget", p.budget); set("pf-lang", p.lang); set("pf-skills", p.skills);
  if (Array.isArray(p.countries)) {
    document.querySelectorAll('input[type=checkbox][value]').forEach(cb => { cb.checked = p.countries.includes(cb.value); });
  }
  if (p.purpose) {
    const r = document.querySelector(`input[name=pf-purpose][value="${p.purpose}"]`);
    if (r) r.checked = true;
  }
}

function collectProfile() {
  const g = id => document.getElementById(id).value.trim();
  return {
    name: g("pf-name"), phone: g("pf-phone"), email: g("pf-email"),
    university: g("pf-university"), major: g("pf-major"),
    gpa: g("pf-gpa"), gpaScale: document.getElementById("pf-gpaScale").value,
    budget: g("pf-budget"),
    countries: [...document.querySelectorAll('input[type=checkbox]:checked')].map(c => c.value),
    purpose: document.querySelector("input[name=pf-purpose]:checked")?.value || "",
    lang: g("pf-lang"), skills: g("pf-skills"),
  };
}

function saveProfile() {
  const p = collectProfile();
  if (!p.major && !p.gpa) { alert("至少填写本科专业或 GPA 才能作为有效档案"); return; }
  store.profile.save(p);
  document.getElementById("pf-status").textContent = "✅ 档案已保存，去「自测推荐 / CV 生成 / 文书生成」会自动预填。";
}

function clearProfile() {
  store.profile.clear();
  location.reload();
}

/* 数据备份：导出所有本地数据为 JSON 文件 */
function exportData() {
  const keys = Object.keys(localStorage);
  const data = { __meta: { app: "study-abroad-site", version: 1, exportedAt: new Date().toISOString() } };
  keys.forEach(k => {
    try { data[k] = JSON.parse(localStorage.getItem(k)); } catch { data[k] = localStorage.getItem(k); }
  });
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "study-abroad-backup.json";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
  document.getElementById("pf-status").textContent = "✅ 备份已导出（study-abroad-backup.json）。";
}

/* 数据备份：从 JSON 文件导入并写回 localStorage */
function importData(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!data || typeof data !== "object" || data.__meta?.app !== "study-abroad-site") {
        alert("文件格式不正确：请选择本网站导出的备份文件（study-abroad-backup.json）");
        return;
      }
      const allowed = ["favs", "profile", "quiz:last", "cv:draft", "ps:draft", "ielts:plan", "tools:timeline"];
      let n = 0;
      Object.entries(data).forEach(([k, v]) => {
        if (k.startsWith("checklist:") || allowed.includes(k)) {
          localStorage.setItem(k, JSON.stringify(v));
          n++;
        }
      });
      document.getElementById("pf-status").textContent = `✅ 已导入 ${n} 项数据，正在刷新…`;
      setTimeout(() => location.reload(), 1200);
    } catch (e) {
      alert("备份文件解析失败：" + e.message);
    }
  };
  reader.readAsText(file);
}
