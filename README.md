# 留学自测

面向中国大陆本科生的留学自测与申请指南 —— 一个**零构建、零 npm 依赖**的纯前端静态网站。无需安装任何工具链，克隆仓库即可在本地服务器运行，也可一键部署到 GitHub Pages / Vercel。

## 功能亮点

| 页面 | 说明 |
|---|---|
| 首页 | 五大入口 + 动态展示收录院校总数（从 schools.json 实时读取） |
| 自测推荐 | 4 步问卷，按 GPA、预算、留学目的推荐冲刺 / 匹配 / 保底三档院校，草稿自动保存 |
| 学校库 | 40 所主流院校，支持国家筛选与关键词搜索，卡片展示排名 / 费用 / 雅思要求 |
| 学校详情 | 完整信息：城市、花费、GPA 门槛、热门专业、申请材料与步骤，一键直达官网申请页 |
| 申请流程 | 时间线、材料清单、语言考试、网申、录取抉择、签证行前全流程指南 |
| CV 生成 | 在线填写个人信息，一键生成可编辑 CV，导出 PDF，草稿本地保存 |
| 文书生成 | 按专业方向选择模板生成个人陈述，可编辑并导出 PDF |
| 雅思备考 | 书籍、B 站 UP 主、听说读写视频、分档备考路径，以及个性化周计划生成器 |

## 本地打开方式

推荐使用本地静态服务器（站点通过 `fetch` 加载 `data/` 下的 JSON 数据）：

```bash
python -m http.server 8000
# 浏览器打开 http://localhost:8000
```

> **注意：`file://` 协议下 fetch 受限。** 直接双击 `index.html` 打开时，Chrome / Firefox 等浏览器会因同源策略阻止本地文件 `fetch`，导致学校库、自测推荐等依赖数据加载的页面无法工作（首页会显示「—」）。因此请务必使用本地服务器；若需临时用 `file://` 预览静态页面，请使用允许本地 fetch 的浏览器参数（如 Edge / Chrome 的 `--allow-file-access-from-files`），但不建议作为常规方式。

## 部署

### GitHub Pages

1. 将代码推送到 GitHub 仓库（如 `https://github.com/<你的用户名>/<仓库名>`）。
2. 进入仓库 **Settings → Pages**。
3. **Source** 选择 **Deploy from a branch**，分支选 `main`（或 `master`），目录选 `/`（root）。
4. 保存后等待 1–2 分钟，站点将出现在 `https://<你的用户名>.github.io/<仓库名>/`。

### Vercel

1. 登录 [vercel.com](https://vercel.com)，点击 **Add New → Project** 并导入本仓库。
2. Framework Preset 选择 **Other**（纯静态站点，零构建）。
3. Build Command 留空，Output Directory 留空（或填 `.`）。
4. 点击 **Deploy**，完成后即可获得公网地址；之后每次推送到默认分支会自动重新部署。

## 目录结构

```text
留学自测/
├── index.html              # 首页
├── quiz.html               # 自测推荐
├── schools.html            # 学校库（列表）
├── school.html             # 学校详情（?id=<schoolId>）
├── process.html            # 申请流程
├── cv.html                 # CV 生成
├── ps.html                 # 文书生成
├── ielts.html              # 雅思备考
├── css/
│   └── style.css           # 全局样式（含响应式网格 .grid-2 / .grid-3）
├── js/
│   ├── common.js           # 导航 / 页脚 / localStorage 工具
│   ├── data-loader.js      # JSON 数据加载器（Loader.allSchools 等）
│   ├── recommend.js        # 自测推荐算法
│   ├── quiz.js             # 自测页交互与草稿恢复
│   ├── cv.js               # CV 生成 / 导出 PDF
│   ├── ps.js               # 文书生成 / 导出 PDF
│   ├── ielts.js            # 雅思资源渲染
│   └── ielts-plan.js       # 雅思周计划生成
├── data/
│   ├── schools.json        # 学校数据（核心数据）
│   ├── majors.json         # 本科专业 → 留学方向映射
│   ├── ps-templates.json   # 文书模板（按专业方向）
│   └── ielts-resources.json# 雅思书籍 / UP 主 / 视频 / 备考路径
├── images/
│   ├── banner/             # 页面横幅（SVG，banner-home.svg 等）
│   └── schools/            # 学校图片（<id>.png / <id>.jpg）
├── vendor/
│   └── html2pdf.bundle.min.js  # 本地 PDF 导出库
└── tests/                  # 数据校验与回归脚本
```

## 数据文件格式

### `data/schools.json`

顶层为学校对象数组。字段说明：

| 字段 | 类型 | 必填 | 说明 |
|---|---|---|---|
| `id` | string | ✅ | 唯一英文标识，用于 URL 参数（`school.html?id=…`）与图片文件名 |
| `name` | string | ✅ | 学校英文名 |
| `nameZh` | string | ✅ | 学校中文名 |
| `country` | string | ✅ | 国家，取值 `uk` / `us` / `au` / `ca` / `hk` / `sg` / `eu` |
| `worldRank` | number | ✅ | QS 世界排名（整数） |
| `city` | string | ✅ | 所在城市 |
| `tuitionPerYear` | number | ✅ | 学费（人民币万元/年） |
| `livingPerYear` | number | ✅ | 生活费（人民币万元/年） |
| `totalCostAnnual` | number | ✅ | 年均总花费（人民币万元/年） |
| `gpaGate` | number | ✅ | GPA 门槛（4.0 制，0–4） |
| `ieltsRequirement` | string | ✅ | 雅思要求（文本描述） |
| `hotMajors` | string[] | ✅ | 热门专业（中文），详见下方扩充规则 |
| `purposeFit` | object | ✅ | 留学目的契合度，`{ employment, phd, immigration, experience }` 各为 1–5 的整数 |
| `applyUrl` | string | ✅ | 官方申请页面 URL（必须以 `http` 开头） |
| `materials` | string[] | ✅ | 申请材料清单 |
| `steps` | string[] | ✅ | 申请步骤 |
| `image` | string | ✅ | 图片路径，如 `images/schools/oxford.png` |

### 其他数据文件

- **`majors.json`**：`{ "本科专业大类": ["方向1", "方向2", …] }`，自测推荐依据该映射把本科专业换算为留学方向。
- **`ps-templates.json`**：`sections`（6 个段落 key）+ `templates`（按方向的中文文书模板，占位符如 `{major}`、`{school}`）。
- **`ielts-resources.json`**：`books`（书籍）、`bloggers`（B 站 UP 主）、`videos`（按技能分组的视频）、`paths`（分档备考路径）。

## 如何扩充学校数据

1. 在 `data/schools.json` 末尾（保持数组逗号分隔）复制一条现有记录，修改为新增学校的内容。
2. 确保 `id` 唯一且为小写英文（如 `imperial`），并将学校图片放到 `images/schools/<id>.png`（或 `.jpg`），同步修改 `image` 字段。
3. **`hotMajors` 必须被 `majors.json` 的方向值覆盖**：`hotMajors` 里的每个专业名，都必须精确匹配某个本科专业大类的方向值（中文逐字一致）。例如「计算机科学」已存在于 `"计算机科学与技术": ["计算机科学", "软件工程", …]` 中；若想添加的新专业名在任何大类的方向值中都找不到，需先在 `majors.json` 对应的本科专业大类下补充该方向值——否则自测推荐按方向匹配时会漏掉该校。
4. 运行数据校验（需 Node.js）：

   ```bash
   node tests/validate-data.js
   ```

   输出 `数据校验通过: N 所学校` 即表示格式正确；该校验会检查必填字段、`country` 取值、`gpaGate`/`totalCostAnnual` 范围、`purposeFit` 四维完整性，以及 **`hotMajors` 与 `majors.json` 方向值的精确匹配**（每所学校 `hotMajors` 中的每个专业名都必须出现在 `majors.json` 某个大类的方向值中）等。

## 测试

仓库使用 Node 内置测试（无需安装任何依赖）：

```bash
node --test tests/recommend.test.js tests/ielts-plan.test.js   # 推荐引擎 + 雅思计划逻辑（10 项）
node tests/quiz.smoke.js                                       # 自测页交互冒烟测试（24 项断言）
node tests/check-resources.py                                  # 页面资源完整性检查（8 页）
```

> 注意：Windows 下 `node --test tests/` 因路径解析差异可能报错，请按上述方式显式列出测试文件。

## 免责声明

本站所有院校信息（QS 排名、学费与生活费、GPA 门槛、雅思要求、申请材料与步骤等）均为人工整理与估算，可能存在延迟或偏差，**仅供初步参考，不构成任何申请建议**。具体申请要求请务必以各校官网公布的最新信息为准。

---

技术栈：原生 HTML / CSS / JavaScript · 零构建 · 零依赖 · 图片懒加载 · 响应式布局
