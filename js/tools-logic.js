/* 工具页纯函数：GPA 换算 / 语言成绩对照 / 申请时间线 / 费用试算（浏览器 + Node 双用） */

/* ---------- GPA 换算：百分制(100) / 4.0 制(4) / 5.0 制(5) ---------- */
function gpaTo4(value, from) {
  let g = from === "100" ? value / 25 : from === "5" ? value * 0.8 : value;
  return Math.min(4, Math.max(0, g));
}
function gpaConvert(value, from, to) {
  if (isNaN(value)) return NaN;
  const g4 = gpaTo4(value, from);
  if (to === "100") return Math.min(100, Math.max(0, Math.round(g4 * 25 * 100) / 100));
  if (to === "5") return Math.min(5, Math.max(0, Math.round((g4 / 0.8) * 100) / 100));
  return Math.round(g4 * 100) / 100;
}

/* ---------- 英制学位等级（输入英国百分制 0-100） ---------- */
function ukClass(ukPercent) {
  if (isNaN(ukPercent)) return "";
  if (ukPercent >= 70) return "First（一等荣誉）";
  if (ukPercent >= 60) return "Upper Second（2:1）";
  if (ukPercent >= 50) return "Lower Second（2:2）";
  if (ukPercent >= 40) return "Third（三等）";
  return "未达到荣誉学位等级";
}

/* ---------- 语言成绩对照（官方对照表近似值） ---------- */
const LANG_TABLE = [
  { ielts: 9.0,  toefl: [118, 120], pte: [86, 90],  duolingo: [160, 160] },
  { ielts: 8.5,  toefl: [115, 117], pte: [83, 85],  duolingo: [155, 155] },
  { ielts: 8.0,  toefl: [110, 114], pte: [79, 82],  duolingo: [150, 150] },
  { ielts: 7.5,  toefl: [102, 109], pte: [73, 78],  duolingo: [140, 145] },
  { ielts: 7.0,  toefl: [94, 101],  pte: [66, 72],  duolingo: [125, 130] },
  { ielts: 6.5,  toefl: [79, 93],   pte: [58, 65],  duolingo: [115, 120] },
  { ielts: 6.0,  toefl: [60, 78],   pte: [50, 57],  duolingo: [105, 110] },
  { ielts: 5.5,  toefl: [46, 59],   pte: [42, 49],  duolingo: [95, 100] },
  { ielts: 5.0,  toefl: [35, 45],   pte: [36, 41],  duolingo: [85, 90] },
  { ielts: 4.5,  toefl: [32, 34],   pte: [30, 35],  duolingo: [75, 80] },
  { ielts: 4.0,  toefl: [31, 31],   pte: [24, 29],  duolingo: [65, 70] },
];
const LANG_KEYS = ["ielts", "toefl", "pte", "duolingo"];

function fmtRange(r) { return r[0] === r[1] ? String(r[0]) : `${r[0]}–${r[1]}`; }
function rangeContains(r, v) { return v >= r[0] && v <= r[1]; }

/* value 为数字；from ∈ ielts|toefl|pte|duolingo。返回该档位四种考试的显示值 */
function langConvert(value, from) {
  if (isNaN(value) || value <= 0) return null;
  let row = null;
  if (from === "ielts") {
    row = LANG_TABLE.find(r => value === r.ielts) ||
          LANG_TABLE.find(r => value >= r.ielts) || null;
  } else {
    const key = from === "toefl" ? "toefl" : from === "pte" ? "pte" : "duolingo";
    row = LANG_TABLE.find(r => rangeContains(r[key], value)) || null;
  }
  if (!row) return null;
  return {
    ielts: row.ielts.toFixed(1),
    toefl: fmtRange(row.toefl),
    pte: fmtRange(row.pte),
    duolingo: fmtRange(row.duolingo),
  };
}

/* ---------- 申请时间线：term ∈ spring|fall，year 为入学年份 ---------- */
const TIMELINE_NODES = [
  { label: "语言考试（雅思/托福）首考", offset: -18 },
  { label: "网申系统陆续开放（建议尽早投递）", offset: -11 },
  { label: "准备中英文成绩单 / 在读证明", offset: -12 },
  { label: "确定选校清单（冲刺 / 匹配 / 保底）", offset: -12 },
  { label: "联系推荐人、准备推荐信", offset: -9 },
  { label: "完成 PS / CV 初稿", offset: -9 },
  { label: "首轮申请截止（滚动录取项目）", offset: -8 },
  { label: "常规申请截止", offset: -6 },
  { label: "面试 / 补充材料", offset: -4 },
  { label: "收获 offer，确定去向", offset: -3 },
  { label: "办理签证（存款证明 / CAS / I-20）", offset: -3 },
  { label: "行前准备（机票 / 住宿 / 体检）", offset: -1 },
];
function buildTimeline(term, year) {
  const y = parseInt(year, 10);
  if (!["spring", "fall"].includes(term) || isNaN(y) || y < 2025 || y > 2035) return [];
  const enrollMonth = term === "fall" ? 9 : 1;
  const nodes = TIMELINE_NODES.map(n => {
    let m = enrollMonth + n.offset;
    let yy = y;
    while (m <= 0) { m += 12; yy -= 1; }
    while (m > 12) { m -= 12; yy += 1; }
    return { label: n.label, month: m, year: yy };
  });
  nodes.sort((a, b) => (a.year - b.year) || (a.month - b.month));
  return nodes;
}

/* ---------- 费用试算：school 可为 null；lifestyle ∈ save|standard|comfort ---------- */
const LIFESTYLE_FACTOR = { save: 0.8, standard: 1.0, comfort: 1.3 };
const LIFESTYLE_LABEL = { save: "节省型", standard: "标准型", comfort: "舒适型" };
function estimateCost(school, lifestyle) {
  const f = LIFESTYLE_FACTOR[lifestyle] || 1.0;
  const tuition = school ? school.tuitionPerYear : 0;
  const baseLiving = school ? school.livingPerYear : 0;
  const living = Math.round(baseLiving * f * 10) / 10;
  const housing = Math.round(living * 0.45 * 10) / 10;
  const other = Math.round((living - housing) * 10) / 10;
  const total = Math.round((tuition + living) * 10) / 10;
  return { tuition, housing, other, living, total };
}

if (typeof module !== "undefined") {
  module.exports = { gpaTo4, gpaConvert, ukClass, langConvert, LANG_TABLE, buildTimeline, estimateCost, LIFESTYLE_LABEL };
}
if (typeof window !== "undefined") {
  window.ToolsLogic = { gpaTo4, gpaConvert, ukClass, langConvert, buildTimeline, estimateCost, LIFESTYLE_LABEL };
}
