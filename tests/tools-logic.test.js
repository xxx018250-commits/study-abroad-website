const { test } = require("node:test");
const assert = require("node:assert");
const T = require("../js/tools-logic.js");

test("gpaConvert 各制式互转", () => {
  assert.strictEqual(T.gpaConvert(85, "100", "4"), 3.4);
  assert.strictEqual(T.gpaConvert(85, "100", "5"), 4.25);
  assert.strictEqual(T.gpaConvert(3.6, "4", "100"), 90);
  assert.strictEqual(T.gpaConvert(4.5, "5", "4"), 3.6);
  assert.strictEqual(T.gpaConvert(3.6, "4", "5"), 4.5);
  // clamp
  assert.strictEqual(T.gpaConvert(120, "100", "4"), 4);
  assert.strictEqual(T.gpaConvert(-5, "100", "4"), 0);
});

test("ukClass 英制等级", () => {
  assert.strictEqual(T.ukClass(75), "First（一等荣誉）");
  assert.strictEqual(T.ukClass(65), "Upper Second（2:1）");
  assert.strictEqual(T.ukClass(55), "Lower Second（2:2）");
  assert.strictEqual(T.ukClass(45), "Third（三等）");
  assert.strictEqual(T.ukClass(30), "未达到荣誉学位等级");
});

test("langConvert 语言对照", () => {
  const r = T.langConvert(6.5, "ielts");
  assert.ok(r);
  assert.strictEqual(r.ielts, "6.5");
  assert.strictEqual(r.toefl, "79–93");
  assert.strictEqual(r.pte, "58–65");
  assert.ok(r.duolingo.includes("115"));
  // 托福 100 → 雅思 7.0 档
  const r2 = T.langConvert(100, "toefl");
  assert.strictEqual(r2.ielts, "7.0");
  // 无效值
  assert.strictEqual(T.langConvert(1, "ielts"), null);
  assert.strictEqual(T.langConvert(200, "duolingo"), null);
  assert.strictEqual(T.langConvert(10, "toefl"), null);
});

test("buildTimeline 时间线", () => {
  const nodes = T.buildTimeline("fall", 2027);
  assert.ok(nodes.length >= 10);
  // 按时间排序
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1], b = nodes[i];
    assert.ok(a.year < b.year || (a.year === b.year && a.month <= b.month), "顺序正确");
  }
  assert.strictEqual(nodes[0].year, 2026); // 入学前 18 个月：2027-09 → 2026-03
  // 首节点：2027 年 9 月入学 - 18 个月 = 2026 年 3 月
  assert.strictEqual(nodes[0].month, 3);
  assert.strictEqual(nodes[0].year, 2026);
  // 非法输入
  assert.strictEqual(T.buildTimeline("x", 2027).length, 0);
  assert.strictEqual(T.buildTimeline("fall", 2036).length, 0);
});

test("estimateCost 费用试算", () => {
  const school = { tuitionPerYear: 30, livingPerYear: 13 };
  const s = T.estimateCost(school, "standard");
  assert.strictEqual(s.tuition, 30);
  assert.strictEqual(s.living, 13);
  assert.strictEqual(s.total, 43);
  const c = T.estimateCost(school, "comfort");
  assert.strictEqual(c.living, 16.9); // 13 * 1.3
  assert.strictEqual(c.total, 46.9);
  const sv = T.estimateCost(school, "save");
  assert.strictEqual(sv.living, 10.4);
  // 无学校
  const none = T.estimateCost(null, "standard");
  assert.strictEqual(none.tuition, 0);
});
