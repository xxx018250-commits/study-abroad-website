/* 全站导航（PillNav 灵动岛风格）与本地存储封装 */
const Nav = {
  links: [
    { id:"home", href:"index.html", text:"首页" },
    { id:"quiz", href:"quiz.html", text:"自测推荐" },
    { id:"schools", href:"schools.html", text:"学校库" },
    { id:"process", href:"process.html", text:"申请流程" },
    { id:"cv", href:"cv.html", text:"CV 生成" },
    { id:"ps", href:"ps.html", text:"文书生成" },
    { id:"ielts", href:"ielts.html", text:"雅思备考" },
    { id:"tools", href:"tools.html", text:"工具" },
  ],
  /* 渲染灵动岛胶囊导航：深蓝胶囊条 + 白色 pills + hover 圆形扩散 + 移动端汉堡菜单 */
  render(activeId) {
    const el = document.getElementById("nav");
    if (!el) return;
    const items = this.links.map(l => `
      <li role="none">
        <a role="menuitem" href="${l.href}" class="pill${l.id===activeId?" is-active":""}" aria-label="${l.text}">
          <span class="hover-circle" aria-hidden="true"></span>
          <span class="label-stack">
            <span class="pill-label">${l.text}</span>
            <span class="pill-label-hover" aria-hidden="true">${l.text}</span>
          </span>
        </a>
      </li>`).join("");
    const mobileItems = this.links.map(l => `
      <li><a href="${l.href}" class="mobile-menu-link${l.id===activeId?" is-active":""}" onclick="Nav.closeMobile()">${l.text}</a></li>`).join("");
    el.innerHTML = `
      <div class="pill-nav-container">
        <nav class="pill-nav" aria-label="主导航">
          <a class="pill-logo" href="index.html" aria-label="返回首页" title="留学自测">
            <span class="pill-logo-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="#ffffff"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
            </span>
          </a>
          <div class="pill-nav-items desktop-only">
            <ul class="pill-list" role="menubar">${items}</ul>
          </div>
          <button type="button" class="mobile-menu-button mobile-only" aria-label="打开菜单" onclick="Nav.toggleMobile()">
            <span class="hamburger-line"></span>
            <span class="hamburger-line"></span>
          </button>
        </nav>
        <div class="mobile-menu-popover mobile-only" id="mobileMenu" aria-hidden="true">
          <ul class="mobile-menu-list">${mobileItems}</ul>
        </div>
      </div>`;
  },
  /* 移动端菜单开关（汉堡按钮） */
  toggleMobile() {
    const menu = document.getElementById("mobileMenu");
    if (!menu) return;
    const open = menu.classList.toggle("open");
    const btn = document.querySelector(".mobile-menu-button");
    if (btn) btn.classList.toggle("open", open);
    menu.setAttribute("aria-hidden", open ? "false" : "true");
  },
  /* 移动端菜单关闭（点击菜单项后调用） */
  closeMobile() {
    const menu = document.getElementById("mobileMenu");
    if (menu) menu.classList.remove("open");
    const btn = document.querySelector(".mobile-menu-button");
    if (btn) btn.classList.remove("open");
    if (menu) menu.setAttribute("aria-hidden", "true");
  },
  footer() {
    const el = document.getElementById("footer");
    if (el) el.innerHTML = `<div class="container">留学自测 · 信息仅供参考，请以学校官网为准</div>`;
  },
};
const store = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); },
  /* 收藏学校（favs = 学校 id 数组） */
  favs: {
    all() { return store.get("favs", []); },
    has(id) { return store.favs.all().includes(id); },
    toggle(id) {
      const list = store.favs.all();
      const i = list.indexOf(id);
      if (i >= 0) list.splice(i, 1); else list.push(id);
      store.set("favs", list);
      return i < 0; // true = 已收藏
    },
    count() { return store.favs.all().length; },
  },
  /* 个人档案（profile 对象） */
  profile: {
    get() { return store.get("profile", null); },
    save(p) { store.set("profile", p); },
    clear() { localStorage.removeItem("profile"); },
  },
};
