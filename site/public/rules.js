// Browser copy of the scoring rules in src/engine/score.ts, used by the demo pages.
(function (root) {
  const round = (n) => Math.floor(n + 0.5 + 1e-9);
  const decay = (age) => (age <= 30 ? 1 : age <= 60 ? 0.6 : 0.3);
  const BASE = { 1: 18, 2: 9, 3: 3 };

  function score({ incidents = [], tier1 = false, lines = 0, linked = true }) {
    let severity = 0;
    const reasons = [];
    let other = 0;
    const add = (points, label, source) => reasons.push({ points, label, source });
    for (const i of incidents) {
      if (i.age > 90) continue;
      if (i.open) { other += 25; add(25, 'Open Sev-' + i.sev + ' incident', i.key); continue; }
      const p = round(BASE[i.sev] * decay(i.age));
      severity += p;
      add(p, 'Sev-' + i.sev + ' incident, ' + i.age + ' days ago', i.key);
    }
    if (tier1) { other += 10; add(10, 'Tier-1 component'); }
    const size = lines > 500 ? 10 : lines >= 100 ? 5 : 0;
    if (size) { other += size; add(size, lines + ' changed lines'); }
    if (!linked) { other += 15; add(15, 'No linked Jira issue'); }
    const total = Math.min(100, Math.min(54, severity) + other);
    reasons.sort((a, b) => b.points - a.points);
    return { score: total, verdict: total >= 60 ? 'NO-GO' : total >= 30 ? 'CAUTION' : 'GO', reasons };
  }

  const inc = (key, sev, age, open) => ({ key, sev, age, open: !!open });
  const CASES = {
    'PAY-311': { tier1: true, lines: 240, incidents: [inc('INC-160', 2, 3, true), inc('INC-142', 1, 12), inc('INC-151', 1, 21)] },
    'AUTH-45': { tier1: true, lines: 240, incidents: [inc('INC-133', 1, 45), inc('INC-158', 2, 10)] },
    'WEB-90': { tier1: false, lines: 60, incidents: [inc('INC-171', 3, 40)] },
  };

  const api = { score, CASES };
  if (typeof module !== 'undefined') module.exports = api;
  else root.BR = api;
})(this);
