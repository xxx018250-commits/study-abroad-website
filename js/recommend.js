function normalizeGpa(gpa, scale) {
  let g = scale === "100" ? gpa / 25 : gpa;
  return Math.min(4, Math.max(0, g));
}
function filterByBudget(schools, budget) {
  return schools.filter(s => s.totalCostAnnual <= budget);
}
function gpaScore(userGpa, gate) {
  const v = userGpa >= gate ? 80 + (userGpa - gate) * 40 : 80 - (gate - userGpa) * 60;
  return Math.max(0, Math.min(100, v));
}
function majorScore(userMajor, schoolMajors, majorsMap) {
  const mapped = (majorsMap[userMajor] || []).map(m => m.toLowerCase());
  const hot = (schoolMajors || []).map(h => h.toLowerCase());
  if (!hot.length) return 50;
  const hit = hot.filter(h => mapped.includes(h)).length;
  return Math.round(hit / hot.length * 100);
}
function purposeScore(school, purpose) {
  const v = school.purposeFit?.[purpose];
  return typeof v === "number" ? v / 5 * 100 : 50;
}
function tierOf(gpa, gate) {
  const diff = gpa - gate;
  if (diff >= 0.2) return "safety";
  if (diff >= -0.1) return "match";
  return "reach";
}
function totalScore(input, s, majorsMap) {
  return gpaScore(input.gpa, s.gpaGate) * 0.5
       + majorScore(input.major, s.hotMajors, majorsMap) * 0.3
       + purposeScore(s, input.purpose) * 0.2;
}
/* 语言成绩：归一化为雅思分；解析学校语言门槛 */
const LANG_TABLE = [
  { ielts: 9.0, toefl: [118, 120] }, { ielts: 8.5, toefl: [115, 117] },
  { ielts: 8.0, toefl: [110, 114] }, { ielts: 7.5, toefl: [102, 109] },
  { ielts: 7.0, toefl: [94, 101] },  { ielts: 6.5, toefl: [79, 93] },
  { ielts: 6.0, toefl: [60, 78] },   { ielts: 5.5, toefl: [46, 59] },
  { ielts: 5.0, toefl: [35, 45] },   { ielts: 4.5, toefl: [32, 34] },
  { ielts: 4.0, toefl: [31, 31] },
];
/* 归一化为雅思总分；未填返回 null */
function normalizeLang(langType, langScore) {
  const v = parseFloat(langScore);
  if (!langType || isNaN(v) || v <= 0) return null;
  if (langType === "toefl") {
    const row = LANG_TABLE.find(r => v >= r.toefl[0] && v <= r.toefl[1]);
    return row ? row.ielts : null;
  }
  return v; // ielts
}
/* 从 ieltsRequirement 字符串提取总分门槛（首个数字） */
function parseLangGate(req) {
  if (!req) return null;
  const m = String(req).match(/(\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : null;
}

/* 推荐理由 */
function buildReasons(input, s, score, langOk, majorsMap) {
  const r = [];
  if (input.gpa >= s.gpaGate) r.push(`GPA ${input.gpa} ≥ 门槛 ${s.gpaGate}`);
  const ms = majorScore(input.major, s.hotMajors, majorsMap);
  if (ms >= 80) r.push("专业方向高度匹配");
  else if (ms >= 50) r.push("专业方向匹配");
  if (input.budget && s.totalCostAnnual <= input.budget) r.push(`年花费 ${s.totalCostAnnual} 万在预算内`);
  const purposeText = {
    employment: "就业资源丰富", phd: "科研实力突出",
    immigration: "移民路径友好", experience: "国际化氛围浓厚",
  };
  if (s.purposeFit && s.purposeFit[input.purpose] >= 4) r.push(purposeText[input.purpose] || "");
  if (langOk === true) r.push("语言成绩满足要求");
  return r.filter(Boolean);
}

function recommend(schools, input, majorsMap) {
  let list = filterByBudget(schools, input.budget);
  if (Array.isArray(input.countries) && input.countries.length) {
    list = list.filter(s => input.countries.includes(s.country));
  }
  const userLang = normalizeLang(input.langType, input.langScore);
  const buckets = { reach: [], match: [], safety: [] };
  for (const s of list) {
    const score = totalScore(input, s, majorsMap);
    const gate = parseLangGate(s.ieltsRequirement);
    const langOk = userLang == null || gate == null ? null : userLang >= gate;
    buckets[tierOf(input.gpa, s.gpaGate)].push({
      school: s, score, langOk,
      reasons: buildReasons(input, s, score, langOk, majorsMap),
    });
  }
  for (const k of Object.keys(buckets)) {
    buckets[k].sort((a, b) => b.score - a.score);
    buckets[k] = buckets[k].slice(0, 6);
  }
  return buckets;
}
if (typeof module !== "undefined") {
  module.exports = { normalizeGpa, filterByBudget, gpaScore, majorScore, purposeScore, tierOf, recommend, normalizeLang, parseLangGate };
}
if (typeof window !== "undefined") {
  window.Recommend = { normalizeGpa, filterByBudget, gpaScore, majorScore, purposeScore, tierOf, recommend, normalizeLang, parseLangGate };
}
