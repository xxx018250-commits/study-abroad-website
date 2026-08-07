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
