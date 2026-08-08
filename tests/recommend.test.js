const { test } = require("node:test");
const assert = require("node:assert");
const Rec = require("../js/recommend.js");

test("normalizeGpa 百分制换算", () => {
  assert.strictEqual(Rec.normalizeGpa(85, "100"), 3.4);
  assert.strictEqual(Rec.normalizeGpa(3.5, "4"), 3.5);
  assert.strictEqual(Rec.normalizeGpa(110, "100"), 4);
});

test("filterByBudget 硬过滤", () => {
  const schools = [
    { id:"a", totalCostAnnual: 30 }, { id:"b", totalCostAnnual: 50 },
  ];
  assert.deepStrictEqual(Rec.filterByBudget(schools, 40).map(s=>s.id), ["a"]);
});

test("gpaScore 越门槛得分更高", () => {
  assert.ok(Rec.gpaScore(3.8, 3.5) > Rec.gpaScore(3.4, 3.5));
  assert.ok(Rec.gpaScore(3.0, 3.5) >= 0);
});

test("majorScore 按交集比例", () => {
  const map = { "计算机科学与技术": ["计算机科学", "数据科学"] };
  assert.strictEqual(Rec.majorScore("计算机科学与技术", ["计算机科学"], map), 100);
  assert.strictEqual(Rec.majorScore("计算机科学与技术", ["法学"], map), 0);
});

test("purposeScore 按 purposeFit", () => {
  const s = { purposeFit: { employment: 4, phd: 5, immigration: 1, experience: 3 } };
  assert.strictEqual(Rec.purposeScore(s, "phd"), 100);
  assert.strictEqual(Rec.purposeScore(s, "immigration"), 20);
});

test("tierOf 分档", () => {
  assert.strictEqual(Rec.tierOf(3.9, 3.5), "safety");
  assert.strictEqual(Rec.tierOf(3.5, 3.5), "match");
  assert.strictEqual(Rec.tierOf(3.2, 3.5), "reach");
});

test("recommend 综合流程", () => {
  const schools = [
    { id:"ox",  country:"uk", totalCostAnnual:43, gpaGate:3.7, hotMajors:["计算机科学"], purposeFit:{employment:4,phd:5,immigration:1,experience:3}, ieltsRequirement:"7.5 (单项不低于 7.0)" },
    { id:"man", country:"uk", totalCostAnnual:35, gpaGate:3.3, hotMajors:["计算机科学"], purposeFit:{employment:5,phd:3,immigration:2,experience:4}, ieltsRequirement:"6.5 (单项不低于 6.0)" },
    { id:"uw",  country:"ca", totalCostAnnual:30, gpaGate:3.5, hotMajors:["数据科学"], purposeFit:{employment:4,phd:4,immigration:5,experience:4}, ieltsRequirement:"7.0" },
  ];
  const input = { gpa:3.6, budget:40, countries:["uk","ca"], purpose:"employment", major:"计算机科学与技术" };
  const r = Rec.recommend(schools, input, { "计算机科学与技术": ["计算机科学", "数据科学"] });
  assert.ok(Array.isArray(r.reach) && Array.isArray(r.match) && Array.isArray(r.safety));
  const ids = [...r.reach, ...r.match, ...r.safety].map(x => x.school.id);
  assert.ok(!ids.includes("ox")); // 超出预算 40 被过滤
  assert.ok(ids.includes("man"));
  assert.ok(ids.includes("uw"));
});

test("normalizeLang 托福转雅思", () => {
  assert.strictEqual(Rec.normalizeLang("toefl", 100), 7.0);
  assert.strictEqual(Rec.normalizeLang("toefl", 85), 6.5);
  assert.strictEqual(Rec.normalizeLang("ielts", 6.5), 6.5);
  assert.strictEqual(Rec.normalizeLang(null, null), null);
  assert.strictEqual(Rec.normalizeLang("toefl", 10), null); // 低于表下限
});

test("parseLangGate 提取门槛", () => {
  assert.strictEqual(Rec.parseLangGate("7.0 (单项不低于 6.5)"), 7);
  assert.strictEqual(Rec.parseLangGate("6.5"), 6.5);
  assert.strictEqual(Rec.parseLangGate(""), null);
  assert.strictEqual(Rec.parseLangGate(undefined), null);
});

test("recommend 语言达标标记与推荐理由", () => {
  const schools = [
    { id:"a", country:"uk", totalCostAnnual:30, gpaGate:3.2, hotMajors:["计算机科学"], purposeFit:{employment:5,phd:2,immigration:2,experience:3}, ieltsRequirement:"7.0" },
  ];
  const map = { "计算机科学与技术": ["计算机科学"] };
  // 语言达标
  let r = Rec.recommend(schools, { gpa:3.5, budget:40, purpose:"employment", major:"计算机科学与技术", langType:"ielts", langScore:7.5 }, map);
  const item = [...r.reach, ...r.match, ...r.safety][0];
  assert.strictEqual(item.langOk, true);
  assert.ok(item.reasons.includes("GPA 3.5 ≥ 门槛 3.2"));
  assert.ok(item.reasons.some(x => x.includes("高度匹配")));
  assert.ok(item.reasons.some(x => x.includes("预算内")));
  // 语言未达标
  r = Rec.recommend(schools, { gpa:3.5, budget:40, purpose:"employment", major:"计算机科学与技术", langType:"ielts", langScore:6.0 }, map);
  assert.strictEqual([...r.reach, ...r.match, ...r.safety][0].langOk, false);
  // 未填语言 → null
  r = Rec.recommend(schools, { gpa:3.5, budget:40, purpose:"employment", major:"计算机科学与技术" }, map);
  assert.strictEqual([...r.reach, ...r.match, ...r.safety][0].langOk, null);
});
