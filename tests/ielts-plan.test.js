const { test } = require("node:test");
const assert = require("node:assert");
const P = require("../js/ielts-plan.js");

test("computeGaps 按差距降序", () => {
  const g = P.computeGaps({listening:6, reading:6.5, writing:5, speaking:6}, {listening:6.5, reading:7, writing:6.5, speaking:6.5});
  assert.strictEqual(g[0].skill, "writing");
  assert.ok(g.every((x,i,a)=> i===0 || a[i-1].gap >= x.gap));
});

test("planWeeks 按最大差距", () => {
  assert.strictEqual(P.planWeeks([{gap:0.3}]), 4);
  assert.strictEqual(P.planWeeks([{gap:0.8}]), 6);
  assert.strictEqual(P.planWeeks([{gap:2}]), 8);
});

test("buildWeeklyPlan 周数与 focus 覆盖", () => {
  const resources = {
    books: [{name:"书A", skill:"writing"}, {name:"书B", skill:"writing"}, {name:"书C", skill:"reading"}, {name:"书D", skill:"reading"}],
    videos: { writing: [{title:"视A", url:"u1"}], reading: [{title:"视B", url:"u2"}] },
    paths: {},
  };
  const plan = P.buildWeeklyPlan(
    {listening:6, reading:6.5, writing:5, speaking:6},
    {listening:6.5, reading:7, writing:6.5, speaking:6.5}, resources);
  assert.strictEqual(plan.length, 8); // 最大 gap 1.5 → 8 周
  assert.ok(plan[0].focus === "writing");
  assert.ok(plan[0].tasks.length >= 3);
});
