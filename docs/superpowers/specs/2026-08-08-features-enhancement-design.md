# 留学自测网站 · 功能增强设计

日期：2026-08-08
状态：已获用户确认（"按你的来"）

## 1. 目标

在现有 8 页面基础上新增 8 项功能，全部保持纯前端 + localStorage + 零依赖。

## 2. 新增/改造文件

| 文件 | 类型 | 职责 |
|---|---|---|
| `tools.html` + `js/tools.js` | 新增 | 工具页：GPA 换算 / 语言对照 / 申请时间线 / 费用试算 / 专业就业速查 |
| `compare.html` + `js/compare.js` | 新增 | 收藏学校对比页 |
| `profile.html` + `js/profile.js` | 新增 | 个人档案中心 |
| `data/careers.json` | 新增 | 专业就业数据（就业方向/起薪/工签政策） |
| `schools.html` | 改造 | 卡片 ☆ 收藏 + 顶部"我的收藏 (N)"入口 |
| `school.html` | 改造 | 收藏按钮 + 申请材料 checklist + 专业就业区块 |
| `process.html` | 改造 | 新增"各国签证差异"章节 |
| `js/common.js` | 改造 | 导航加"工具"；store 新增收藏/档案辅助 |
| `js/quiz.js` / `js/cv.js` / `js/ps.js` | 改造 | 读取 profile 预填表单 |
| `css/style.css` | 改造 | 新增组件样式（星标/清单/对比表/时间线） |

## 3. 功能详述

### 3.1 工具页 tools.html（导航新增第 8 项"工具"）
- **GPA 换算器**：百分制 ↔ 4.0 制 ↔ 5.0 制互转（5.0 制 ×0.8 = 4.0 制，百分制 /20 = 5.0 制、/25 = 4.0 制）；英制学位等级对照（70+/60+/50+ → First/2:1/2:2，标注"近似对应，以院校要求为准"）
- **语言成绩对照**：雅思 ↔ 托福 ↔ PTE ↔ 多邻国（官方换算表数据，双向输入即换算）
- **申请时间线生成器**：选目标入学季（春季/秋季 + 年份）→ 生成倒推节点（语言考试 18 个月前、材料准备、推荐信、PS/CV、网申开放、截止、面试、offer、签证、行前）；localStorage 保存
- **费用试算器**：选国家 → 选学校（可选，读 schools.json）→ 选生活方式（节省/标准/舒适）→ 输出学费+住宿+生活费+年总花费估算（基于学校 tuitionPerYear/livingPerYear 与生活方式系数）
- **专业就业速查**：选本科专业大类（majors.json 键）→ 显示就业方向、起薪区间、当地工签政策（美/英/澳/加/港/新）

### 3.2 收藏学校 + 对比 compare.html
- schools.html 卡片右上角 ☆ 星标（点击切换收藏，localStorage 键 `favs` = id 数组）；school.html 详情页"收藏"按钮
- 学校库顶部"我的收藏 (N)"链接 → compare.html：收藏列表（可取消收藏）+ 勾选 2-3 所 → 生成对比表（学校/国家/QS/学费/生活费/总花费/GPA门槛/雅思/热门专业/官网链接），最多 3 所对比

### 3.3 申请材料 checklist（school.html）
- 按该校 `materials[]` 自动生成 checkbox 清单 + 通用补充项（护照/存款证明/体检）
- 进度条 `x/N`，勾选状态存 `checklist:<schoolId>`，刷新不丢

### 3.4 个人档案中心 profile.html
- 表单：姓名/电话/邮箱/本科学校/本科专业/GPA(双制式)/预算/目标国家/留学目的/语言成绩/技能
- 存 `profile`；CV 生成页预填姓名电话邮箱、自测页预填专业/GPA/预算/国家/目的、文书页预填专业/GPA
- 三页各加"使用我的档案"按钮（有档案时）

### 3.5 各国签证指南（process.html 新增章节）
- 按国家卡片：英国（CAS/存款28天/肺结核）、美国（I-20/SEVIS/面签）、澳洲（eCOE/GS）、加拿大（SDS/普签）、香港（学生签注）、新加坡（Student's Pass）、欧洲（D 类签证）
- 每国：关键材料/流程要点/费用提示/官方链接（谨慎措辞，以移民局官网为准）

### 3.6 专业就业数据（data/careers.json + school.html 区块）
- careers.json：`{ "专业大类": { "directions": ["就业方向"], "salary": "起薪区间", "workVisa": { "us": "…", "uk": "…", "au": "…", "ca": "…", "hk": "…", "sg": "…" } } }`
- 覆盖 majors.json 主要 20+ 大类；school.html 在"热门专业"下为每个专业显示就业速览（从 careers.json 匹配）

## 4. 状态与错误处理

- localStorage 键：`favs` / `profile` / `checklist:<id>` / `tools:timeline` / `tools:cost`
- 无档案/无收藏时显示空态引导；数据缺失显示"整理中"
- 全部表单校验（GPA 范围、数字输入）

## 5. 测试

- 逻辑测试：GPA 换算、费用试算、时间线生成为纯函数，抽成 `js/tools-logic.js` 用 node --test 覆盖
- 手动验收：8 项功能逐项 + 跨页预填联动 + 收藏持久化
