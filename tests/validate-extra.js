// 补充校验：覆盖 validate-data.js 未检查的硬性约束
// 运行: node tests/validate-extra.js
// 期望输出: 补充校验通过: 100 所学校
const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..", "data");
const errors = [];
function load(name) { return JSON.parse(fs.readFileSync(path.join(root, name), "utf8")); }

let schools;
try { schools = load("schools.json"); } catch (e) { errors.push("schools.json JSON 解析失败: " + e.message); process.exit(1); }
const majors = load("majors.json");
const ps = load("ps-templates.json");

if (schools.length !== 100) errors.push(`学校数量应为 100，实际 ${schools.length}`);

const countries = ["uk","us","au","ca","hk","sg","eu","kr","my","jp"];
const majorWords = new Set(Object.values(majors).flat());
const ids = new Set();

for (const s of schools) {
  if (ids.has(s.id)) errors.push(`重复 id: ${s.id}`);
  ids.add(s.id);
  if (!countries.includes(s.country)) errors.push(`${s.id}: country 非法`);
  if (typeof s.worldRank !== "number" || s.worldRank <= 0) errors.push(`${s.id}: worldRank 非法`);
  if (typeof s.tuitionPerYear !== "number" || typeof s.livingPerYear !== "number") errors.push(`${s.id}: 费用字段缺失`);
  if (s.tuitionPerYear + s.livingPerYear !== s.totalCostAnnual) errors.push(`${s.id}: tuition(${s.tuitionPerYear})+living(${s.livingPerYear}) != total(${s.totalCostAnnual})`);
  if (typeof s.gpaGate !== "number" || s.gpaGate < 0 || s.gpaGate > 4) errors.push(`${s.id}: gpaGate 非法`);
  if (!s.applyUrl || !s.applyUrl.startsWith("http")) errors.push(`${s.id}: applyUrl 非法`);
  if (!Array.isArray(s.materials) || s.materials.length < 4 || s.materials.length > 6) errors.push(`${s.id}: materials 需 4-6 项`);
  if (!Array.isArray(s.steps) || s.steps.length < 4 || s.steps.length > 6) errors.push(`${s.id}: steps 需 4-6 项`);
  if (!Array.isArray(s.hotMajors) || s.hotMajors.length < 3 || s.hotMajors.length > 4) errors.push(`${s.id}: hotMajors 需 3-4 项`);
  for (const w of (s.hotMajors || [])) {
    if (!majorWords.has(w)) errors.push(`${s.id}: hotMajors 用词 "${w}" 未被 majors.json 覆盖`);
  }
  if (!s.image || !s.image.startsWith("images/schools/")) errors.push(`${s.id}: image 路径非法`);
}

// 国家分布
const dist = {};
for (const s of schools) dist[s.country] = (dist[s.country] || 0) + 1;
console.log("国家分布:", JSON.stringify(dist));

// majors.json 至少 30 个本科专业 key（原 27 + 新增 ≥10）
const keyCount = Object.keys(majors).length;
if (keyCount < 37) errors.push(`majors.json 本科专业 key 应 ≥37，实际 ${keyCount}`);

// ps-templates sections 必须 6 段
if (!Array.isArray(ps.sections) || ps.sections.length !== 6) errors.push("ps-templates.json sections 需 6 段");
for (const [k, v] of Object.entries(ps.templates || {})) {
  for (const sec of ps.sections) if (typeof v[sec] !== "string") errors.push(`ps 模板 ${k} 缺少段落 ${sec}`);
}

if (errors.length) { console.error("补充校验失败:\n" + errors.join("\n")); process.exit(1); }
console.log(`补充校验通过: ${schools.length} 所学校，majors key ${keyCount} 个`);
