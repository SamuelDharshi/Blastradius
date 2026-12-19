import { describe, it, expect } from 'vitest';
import { COMPONENTS, ITEMS, occurredLabel } from './data';
import { score } from '../engine/score';

const now = new Date('2026-12-20T00:30:00Z');

describe('seed data scores as documented', () => {
  const tier1 = COMPONENTS.filter((c) => c.description.includes('tier-1')).map((c) => c.name);
  const incidents = ITEMS.filter((i) => i.type === 'Incident').map((i) => ({
    key: i.role,
    priority: i.priority!,
    open: !i.done,
    date: occurredLabel(i.ageDays!, now).replace('occurred-', ''),
    components: [i.component],
  }));

  it.each([
    ['PAY-311', 76, 'NO-GO'],
    ['AUTH-45', 35, 'CAUTION'],
    ['WEB-90', 2, 'GO'],
  ])('%s', (role, points, verdict) => {
    const item = ITEMS.find((i) => i.role === role)!;
    const r = score({
      issueKey: role,
      components: [item.component],
      tier1Components: tier1,
      incidents,
      changedLines: item.changedLines,
      hasLinkedIssue: true,
      now,
    });
    expect([r.score, r.verdict]).toEqual([points, verdict]);
  });
});
