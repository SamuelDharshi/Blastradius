import { describe, it, expect } from 'vitest';
import { agentAdvice } from './advice';
import { score } from './score';

const now = new Date('2026-12-18T00:00:00Z');

describe('agentAdvice', () => {
  it('names the incident component', () => {
    const r = score({
      issueKey: 'PAY-1',
      components: ['payments-svc'],
      tier1Components: ['payments-svc'],
      incidents: [
        { key: 'I-1', priority: 'Highest', open: true, date: '2026-12-10', components: ['payments-svc'] },
        { key: 'I-2', priority: 'Highest', open: false, date: '2026-12-10', components: ['payments-svc'] },
        { key: 'I-3', priority: 'Highest', open: false, date: '2026-12-10', components: ['payments-svc'] },
      ],
      changedLines: 240,
      hasLinkedIssue: true,
      now,
    });
    expect(agentAdvice(r)).toBe(
      'NO-GO: 3 recent incidents on payments-svc; split the change or add tests before merging.',
    );
  });

  it('handles no incidents', () => {
    const r = score({
      issueKey: 'WEB-1', components: [], tier1Components: [], incidents: [], hasLinkedIssue: true, now,
    });
    expect(agentAdvice(r)).toMatch(/^GO: no recent incidents/);
  });
});
