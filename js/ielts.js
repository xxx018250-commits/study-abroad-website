async function renderResources() {
  const d = await Loader.loadJSON("data/ielts-resources.json");
  const skillNames = { listening:"听力", reading:"阅读", writing:"写作", speaking:"口语", general:"综合" };
  const booksHtml = d.books.map(b => `
    <div class="card"><h3>${b.name}</h3>
      <p class="muted">${b.author || ""} · ${skillNames[b.skill] || ""} · ${b.level || ""}</p>
      <p>${b.desc || ""}</p></div>`).join("");
  const bloggerHtml = d.bloggers.map(b => `
    <div class="card"><h3>${b.name}</h3>
      <p class="muted">擅长: ${(b.skills || []).map(s => skillNames[s] || s).join("、")}</p>
      <p>${b.desc || ""}</p>
      <a class="btn secondary" href="${b.url}" target="_blank" rel="noopener">去 B 站关注</a></div>`).join("");
  const videoHtml = Object.entries(d.videos).map(([skill, list]) => `
    <h3>${skillNames[skill]}</h3>` + list.map(v =>
      `<p><a href="${v.url}" target="_blank" rel="noopener">${v.title}</a> <span class="muted">${v.level || ""}</span></p>`).join("")).join("");
  const pathHtml = Object.entries(d.paths).map(([tier, tips]) => `
    <div class="card"><h3>目标 ${tier}</h3><ul>${(tips || []).map(t => `<li>${t}</li>`).join("")}</ul></div>`).join("");
  document.getElementById("books").innerHTML = booksHtml;
  document.getElementById("bloggers").innerHTML = bloggerHtml;
  document.getElementById("videos").innerHTML = videoHtml;
  document.getElementById("paths").innerHTML = pathHtml;
}

async function generatePlan() {
  const g = (id) => parseFloat(document.getElementById(id).value);
  const scores = { listening: g("p-l"), reading: g("p-r"), writing: g("p-w"), speaking: g("p-s") };
  const target = { listening: g("t-l"), reading: g("t-r"), writing: g("t-w"), speaking: g("t-s") };
  if (Object.values(scores).some(isNaN) || Object.values(target).some(isNaN)) { alert("请填写四个小分与目标分"); return; }
  if (Object.values(scores).some(v => v < 0 || v > 9) || Object.values(target).some(v => v < 0 || v > 9)) { alert("小分需在 0-9 之间"); return; }
  const d = await Loader.loadJSON("data/ielts-resources.json");
  const plan = IeltsPlan.buildWeeklyPlan(scores, target, d);
  if (plan.length === 0) {
    document.getElementById("planResult").innerHTML = `<h2>全部单项已达目标，无需计划</h2>`;
    store.set("ielts:plan", document.getElementById("planResult").innerHTML);
    return;
  }
  const skillNames = { listening:"听力", reading:"阅读", writing:"写作", speaking:"口语" };
  document.getElementById("planResult").innerHTML = `<h2>你的 ${plan.length} 周备考计划</h2>` +
    plan.map(p => `<div class="card"><h3>第 ${p.week} 周 · 重点：${skillNames[p.focus]}</h3><ul>${p.tasks.map(t=>`<li>${t}</li>`).join("")}</ul></div>`).join("") +
    `<button class="btn secondary" onclick="window.print()">打印计划</button>`;
  store.set("ielts:plan", document.getElementById("planResult").innerHTML);
}
