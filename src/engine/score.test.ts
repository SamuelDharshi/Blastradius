import { describe, it, expect } from 'vitest';
import { score, verdictFor, roundHalfUp, type IncidentInput, type ScoreInput } from './score';

const NOW = new Date('2026-12-18T10:00:00Z');
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000).toISOString().slice(0, 10);

const inc = (
  key: string,
  priority: string,
  age: number,
  components: string[],
  open = false,
): IncidentInput => ({ key, priority, open, date: daysAgo(age), components });

const TIER1 = ['payments-svc', 'auth-svc'];
const ALL: IncidentInput[] = [
  inc('INC-142', 'Highest', 12, ['payments-svc']),
  inc('INC-151', 'Highest', 21, ['payments-svc']),
  inc('INC-160', 'High', 3, ['payments-svc'], true),
  inc('INC-133', 'Highest', 45, ['auth-svc']),
  inc('INC-158', 'High', 10, ['auth-svc']),
  inc('INC-171', 'Medium', 40, ['checkout-web']),
];

const base = (over: Partial<ScoreInput>): ScoreInput => ({
  issueKey: 'X-1',
  components: [],
  tier1Components: TIER1,
  incidents: [],
  changedLines: 0,
  hasLinkedIssue: true,
  now: NOW,
  ...over,
});

describe('seed cases', () => {
  it('PAY-311 = NO-GO 76', () => {
    const r = score(base({ issueKey: 'PAY-311', components: ['payments-svc'], incidents: ALL, changedLines: 240 }));
    expect(r.score).toBe(76);
    expect(r.verdict).toBe('NO-GO');
    expect(r.reasons.map((x) => [x.sourceKey ?? x.component, x.points])).toEqual([
      ['INC-160', 25],
      ['INC-142', 18],
      ['INC-151', 18],
      ['payments-svc', 10],
      ['change-size', 5],
    ]);
  });

  it('AUTH-45 = CAUTION 35', () => {
    const r = score(base({ issueKey: 'AUTH-45', components: ['auth-svc'], incidents: ALL, changedLines: 240 }));
    expect(r.score).toBe(35);
    expect(r.verdict).toBe('CAUTION');
    expect(r.reasons.find((x) => x.sourceKey === 'INC-133')?.points).toBe(11);
    expect(r.reasons.find((x) => x.sourceKey === 'INC-158')?.points).toBe(9);
  });

  it('WEB-90 = GO 2', () => {
    const r = score(base({ issueKey: 'WEB-90', components: ['checkout-web'], incidents: ALL, changedLines: 60 }));
    expect(r.score).toBe(2);
    expect(r.verdict).toBe('GO');
  });
});

describe('rules', () => {
  it('caps severity-based points at 54 and notes it', () => {
    const many = Array.from({ length: 5 }, (_, i) => inc(`INC-${i}`, 'Highest', 5, ['a']));
    const r = score(base({ components: ['a'], incidents: many }));
    expect(r.score).toBe(54);
    expect(r.notes.join(' ')).toMatch(/capped at 54/);
  });

  it('caps final score at 100', () => {
    const many = Array.from({ length: 5 }, (_, i) => inc(`INC-${i}`, 'Highest', 5, ['payments-svc']));
    const open = [inc('O-1', 'High', 1, ['payments-svc'], true), inc('O-2', 'High', 1, ['payments-svc'], true)];
    const r = score(
      base({ components: ['payments-svc'], incidents: [...many, ...open], changedLines: 900, hasLinkedIssue: false }),
    );
    // 54 + 50 + 10 + 10 + 15 = 139 -> 100
    expect(r.score).toBe(100);
  });

  it('verdict boundaries', () => {
    expect(verdictFor(29)).toBe('GO');
    expect(verdictFor(30)).toBe('CAUTION');
    expect(verdictFor(59)).toBe('CAUTION');
    expect(verdictFor(60)).toBe('NO-GO');
  });

  it('decay bands at 30/31/60/61/90/91 days', () => {
    const pts = (age: number) =>
      score(base({ components: ['a'], incidents: [inc('I', 'Highest', age, ['a'])] })).score;
    expect(pts(30)).toBe(18);
    expect(pts(31)).toBe(11); // 10.8
    expect(pts(60)).toBe(11);
    expect(pts(61)).toBe(5); // 5.4
    expect(pts(90)).toBe(5);
    expect(pts(91)).toBe(0);
  });

  it('ignores Sev-4 (Low/Lowest) and incidents on other components', () => {
    const r = score(
      base({
        components: ['a'],
        incidents: [inc('L', 'Low', 1, ['a']), inc('LL', 'Lowest', 1, ['a']), inc('Z', 'Highest', 1, ['b'])],
      }),
    );
    expect(r.score).toBe(0);
    expect(r.reasons).toHaveLength(0);
  });

  it('open incident replaces severity points', () => {
    const r = score(base({ components: ['a'], incidents: [inc('O', 'Highest', 2, ['a'], true)] }));
    expect(r.score).toBe(25);
    expect(r.reasons).toHaveLength(1);
  });

  it('no components: only non-component factors', () => {
    const r = score(base({ components: [], incidents: ALL, changedLines: 600, hasLinkedIssue: false }));
    expect(r.score).toBe(25); // 10 + 15
    expect(r.notes.join(' ')).toMatch(/no components/);
  });

  it('size bands', () => {
    const s = (n: number) => score(base({ changedLines: n })).score;
    expect(s(99)).toBe(0);
    expect(s(100)).toBe(5);
    expect(s(500)).toBe(5);
    expect(s(501)).toBe(10);
  });

  it('tier-1 counted once even with two tier-1 components', () => {
    const r = score(base({ components: ['payments-svc', 'auth-svc'] }));
    expect(r.score).toBe(10);
  });

  it('rounds half up', () => {
    expect(roundHalfUp(2.5)).toBe(3);
    expect(roundHalfUp(10.8)).toBe(11);
  });

  it('every reason carries sourceKey or component', () => {
    const r = score(base({ components: ['payments-svc'], incidents: ALL, changedLines: 240, hasLinkedIssue: false }));
    for (const x of r.reasons) expect(x.sourceKey ?? x.component).toBeTruthy();
  });
});
