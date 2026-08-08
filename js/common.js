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
/* 专业下拉分组：学科门类（大类）→ 其下具体专业 */
const MajorGroups = [
  { label: "管理学", majors: ["管理学", "工商管理", "市场营销", "会计学", "人力资源管理", "旅游管理", "信息管理与信息系统", "物流管理"] },
  { label: "经济学", majors: ["经济学", "金融学"] },
  { label: "工学", majors: ["工学", "计算机科学与技术", "软件工程", "人工智能", "数据科学与大数据技术", "电子信息工程", "机械工程", "自动化", "通信工程", "信息安全", "网络工程", "智能科学与技术", "能源与动力工程", "土木工程", "材料科学与工程", "环境科学", "生物医学工程", "建筑学"] },
  { label: "理学", majors: ["理学", "数学与应用数学", "统计学", "物理学", "化学", "生物科学"] },
  { label: "文学", majors: ["文学", "英语", "汉语言文学", "语言学", "新闻传播学", "广告学", "广播电视学", "戏剧影视文学"] },
  { label: "法学", majors: ["法学", "政治学与行政学", "社会学"] },
  { label: "教育学", majors: ["教育学"] },
  { label: "医学", majors: ["医学", "临床医学", "预防医学", "药学", "护理学", "口腔医学", "中医学"] },
  { label: "艺术学", majors: ["艺术学", "工业设计", "时装设计", "音乐学", "视觉传达设计", "数字媒体艺术", "电影与传媒艺术"] },
  { label: "农学", majors: ["农学", "食品科学与工程"] },
  { label: "历史学", majors: ["历史学", "考古学"] },
  { label: "哲学", majors: ["哲学"] },
  { label: "交叉学科", majors: ["交叉学科"] },
];
/* 按分组渲染专业下拉 HTML（majorsMap 为 data/majors.json） */
function renderMajorOptions(majorsMap, placeholderText) {
  const groupsHtml = MajorGroups.map(g => {
    const opts = g.majors.filter(k => majorsMap[k])
      .map(k => `<option value="${k}">${k}${k === g.label ? "（大类）" : ""}</option>`).join("");
    return opts ? `<optgroup label="${g.label}">${opts}</optgroup>` : "";
  }).join("");
  const used = new Set(MajorGroups.flatMap(g => g.majors));
  const extra = Object.keys(majorsMap).filter(k => !used.has(k));
  return `<option value="">${placeholderText || "请选择"}</option>` + groupsHtml +
    (extra.length ? `<optgroup label="其他">${extra.map(k => `<option value="${k}">${k}</option>`).join("")}</optgroup>` : "");
}
/* 调用 Google 翻译免费接口：中文 → 英文 */
async function translateZhToEn(text) {
  const res = await fetch(
    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=en&dt=t&q=" + encodeURIComponent(text),
    { method: "GET" }
  );
  if (!res.ok) throw new Error("HTTP " + res.status);
  const data = await res.json();
  return data[0].map(x => x[0] || "").join("");
}

/* 把中英对照段落渲染为预览区 HTML（上：中文，下：英文） */
function renderBilingualHtml(pairs) {
  const e = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  return pairs.map(p =>
    `<div style="margin:10px 0;padding:10px 12px;border-left:3px solid #1e3a8a;background:#f6f8ff">` +
    `<p style="margin:0 0 6px;line-height:1.6">${e(p.zh)}</p>` +
    `<p style="margin:0;line-height:1.6;color:#1e3a8a">${e(p.en)}</p>` +
    `</div>`
  ).join("");
}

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
