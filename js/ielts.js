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
