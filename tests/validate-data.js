const fs = require("fs");
const path = require("path");
const root = path.join(__dirname, "..", "data");
const errors = [];
function load(name) { return JSON.parse(fs.readFileSync(path.join(root, name), "utf8")); }
const schools = load("schools.json");
const countries = ["uk","us","au","ca","hk","sg","eu","kr","my","jp"];
const purposes = ["employment","phd","immigration","experience"];
if (!Array.isArray(schools) || schools.length < 5) errors.push("schools.json 需至少 5 所");
for (const s of schools) {
  if (!s.id || !s.name || !s.nameZh) errors.push(`${s.id||s.name||"?"}: 缺 id/name/nameZh`);
  if (!countries.includes(s.country)) errors.push(`${s.id}: country 非法 ${s.country}`);
  if (typeof s.gpaGate !== "number" || s.gpaGate < 0 || s.gpaGate > 4) errors.push(`${s.id}: gpaGate 非法`);
  if (typeof s.totalCostAnnual !== "number" || s.totalCostAnnual <= 0) errors.push(`${s.id}: totalCostAnnual 非法`);
  if (!s.applyUrl || !s.applyUrl.startsWith("http")) errors.push(`${s.id}: applyUrl 非法`);
  if (!Array.isArray(s.materials) || !Array.isArray(s.steps) || !Array.isArray(s.hotMajors)) errors.push(`${s.id}: materials/steps/hotMajors 需为数组`);
  for (const p of purposes) if (typeof s.purposeFit?.[p] !== "number") errors.push(`${s.id}: purposeFit.${p} 缺失`);
}
const majors = load("majors.json");
if (!Array.isArray(majors["计算机科学与技术"])) errors.push("majors.json: 至少需含 计算机科学与技术 大类");
const majorWords = new Set(Object.values(majors).flat());
for (const s of schools) {
  for (const w of (s.hotMajors || [])) {
    if (!majorWords.has(w)) errors.push(`${s.id}: hotMajors 用词 "${w}" 未被 majors.json 覆盖`);
  }
}
const ps = load("ps-templates.json");
if (!Array.isArray(ps.sections) || ps.sections.length !== 6) errors.push("ps-templates.json: sections 需 6 段");
const ielts = load("ielts-resources.json");
if (!Array.isArray(ielts.books) || !Array.isArray(ielts.bloggers)) errors.push("ielts-resources.json: books/bloggers 需为数组");
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`数据校验通过: ${schools.length} 所学校`);
