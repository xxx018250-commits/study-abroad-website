const SKILLS = ["listening", "reading", "writing", "speaking"];
function computeGaps(scores, target) {
  return SKILLS.map(skill => ({
    skill,
    current: scores[skill],
    target: target[skill],
    gap: +(target[skill] - scores[skill]).toFixed(1),
  })).sort((a, b) => b.gap - a.gap);
}
function planWeeks(gaps) {
  const maxGap = gaps[0].gap;
  if (maxGap <= 0.5) return 4;
  if (maxGap <= 1) return 6;
  return 8;
}
function pickTasks(resources, skill, nBooks, nVideos) {
  const books = (resources.books || []).filter(b => b.skill === skill).slice(0, nBooks);
  const vids = (resources.videos?.[skill] || []).slice(0, nVideos);
  return [
    ...books.map(b => `精读/精练《${b.name}》`),
    ...vids.map(v => `观看视频《${v.title}》: ${v.url}`),
  ];
}
function buildWeeklyPlan(scores, target, resources) {
  const gaps = computeGaps(scores, target);
  const weeks = planWeeks(gaps);
  const order = [gaps[0].skill, gaps[1].skill, gaps[2].skill, gaps[3].skill];
  const plan = [];
  for (let w = 0; w < weeks; w++) {
    const focus = order[Math.min(Math.floor(w / 2), 3)]; // 每 2 周轮换，按差距优先排序
    const tasks = pickTasks(resources, focus, 2, 2);
    tasks.push(`每日 30 分钟 ${focus} 专项训练（真题精听/限时阅读/范文仿写/口语录音自评）`);
    plan.push({ week: w + 1, focus, tasks });
  }
  return plan;
}
if (typeof module !== "undefined") {
  module.exports = { computeGaps, planWeeks, buildWeeklyPlan };
}
if (typeof window !== "undefined") {
  window.IeltsPlan = { computeGaps, planWeeks, buildWeeklyPlan };
}
