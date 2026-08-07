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
function recommend(schools, input, majorsMap) {
  let list = filterByBudget(schools, input.budget);
  if (Array.isArray(input.countries) && input.countries.length) {
    list = list.filter(s => input.countries.includes(s.country));
  }
  const buckets = { reach: [], match: [], safety: [] };
  for (const s of list) {
    const score = totalScore(input, s, majorsMap);
    buckets[tierOf(input.gpa, s.gpaGate)].push({ school: s, score });
  }
  for (const k of Object.keys(buckets)) {
    buckets[k].sort((a, b) => b.score - a.score);
    buckets[k] = buckets[k].slice(0, 6);
  }
  return buckets;
}
if (typeof module !== "undefined") {
  module.exports = { normalizeGpa, filterByBudget, gpaScore, majorScore, purposeScore, tierOf, recommend };
}
if (typeof window !== "undefined") {
  window.Recommend = { normalizeGpa, filterByBudget, gpaScore, majorScore, purposeScore, tierOf, recommend };
}
