# 留学自测网站 · 体验完善设计（6 项）

日期：2026-08-08
状态：用户确认全部执行

## 1. 语言成绩进推荐引擎（补齐设计遗漏）

现状：自测问卷无语言成绩字段，推荐未考虑语言达标（设计文档 §5 原定有"语言水平"维度，实现遗漏）。

改动：
- `quiz.html` 表单增加"语言成绩"：考试类型（雅思/托福）+ 总分输入（可选填）
- `js/recommend.js`：`recommend()` 输入增加 `langScore`（归一化为雅思分）与 `langType`；解析每校 `ieltsRequirement` 字符串的首个数字为总分门槛；`langScore < 门槛` 时该校标记 `langOk: false`，未填成绩则 `langOk: null`（不判定）
- 托福→雅思归一：复用 `LANG_TABLE`（6.5→79-93 区间中值 86 等，简化：找托福分数所在档的雅思值）
- `quiz-result.html`：每所推荐卡片显示语言状态徽标：✅ 语言达标 / ⚠️ 语言未达标（需 X.X）/ 灰：未填写语言成绩
- 测试：`tests/recommend.test.js` 增加语言判定用例

## 2. 推荐理由

- `js/recommend.js`：每项推荐返回 `reasons[]`（字符串数组），规则：
  - GPA 达标："GPA X ≥ 门槛 Y"
  - 专业匹配（majorScore ≥ 50）："专业方向高度匹配"
  - 预算内："年花费 X 万在预算内"
  - 工签友好（purposeFit[employment/immigration] ≥ 4）："就业/移民友好"
- `quiz-result.html` 卡片显示理由列表（✓ 前缀）

## 3. 学校库排序

- `schools.html` 增加排序下拉：默认 / 年均花费 ↑ / 年均花费 ↓ / QS 排名 ↑ / GPA 门槛 ↓ / 名称
- 排序作用于当前筛选结果

## 4. favicon

- 新建 `favicon.svg`（白底 + 深蓝纸飞机，与导航 logo 一致）
- 全部 12 个 HTML 页 `<head>` 加 `<link rel="icon" href="favicon.svg" type="image/svg+xml">`

## 5. 数据导出 / 导入备份

- `profile.html` 底部新增"数据备份"区块：
  - 导出：收集 `favs/profile/quiz:last/checklist:*/cv:draft/ps:draft/ielts:plan/tools:timeline` 打包为 JSON 下载（文件名 `study-abroad-backup.json`）
  - 导入：`<input type=file>` 读取 JSON 校验后写回 localStorage，提示成功/失败
- `js/profile.js` 新增 `exportData()/importData(file)`

## 6. 文书模板补全

- `data/ps-templates.json`：补齐至覆盖全部 38 个专业大类（现有 12 个模板键，新增约 15-26 个）
- 同类专业共享结构（如工科模板在 计算机/电子/机械 间差异化 opening 与 major 段），每模板 6 段含全部占位符
- 模板键与 `majors.json` 大类对齐（ps.html 下拉已按模板键生成，补齐后全部大类可选）

## 测试与交付

- `node --test tests/recommend.test.js tests/tools-logic.test.js tests/ielts-plan.test.js` 全通过
- 手动验收：排序/语言徽标/理由/备份导入导出/新模板生成
- 完成后 git 提交并 `git push`（线上自动更新）
