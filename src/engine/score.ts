// Pure scoring engine. No Forge imports: unit-testable in isolation.

export type Verdict = 'GO' | 'CAUTION' | 'NO-GO';

export interface IncidentInput {
  key: string;
  /** Jira priority name: Highest | High | Medium | Low | Lowest */
  priority: string;
  /** true when the status category is not Done */
  open: boolean;
  /** Incident date (occurred-YYYY-MM-DD label, else created), ISO string */
  date: string;
  /** Components of the incident (used to attribute it to a touched component) */
  components: string[];
}

export interface ScoreInput {
  issueKey: string;
  /** Components of the change work item */
  components: string[];
  /** Components carrying the `tier-1` label */
  tier1Components: string[];
  incidents: IncidentInput[];
  changedLines?: number;
  hasLinkedIssue: boolean;
  now: Date;
}

export interface Reason {
  points: number;
  label: string;
  sourceKey?: string;
  component?: string;
}

export interface RiskResult {
  issueKey: string;
  score: number;
  verdict: Verdict;
  reasons: Reason[];
  notes: string[];
  summary: string | null;
  computedAt: string;
  llmUsed: boolean;
}

export const SEVERITY_CAP = 54;
export const SCORE_CAP = 100;
export const WINDOW_DAYS = 90;

const SEV_BASE: Record<string, { sev: number; points: number }> = {
  highest: { sev: 1, points: 18 },
  high: { sev: 2, points: 9 },
  medium: { sev: 3, points: 3 },
};

const OPEN_POINTS = 25;
const TIER1_POINTS = 10;
const UNLINKED_POINTS = 15;
const DAY_MS = 86_400_000;

/** Round half up to the nearest integer (values are non-negative). */
export function roundHalfUp(n: number): number {
  return Math.floor(n + 0.5 + 1e-9);
}

export function decay(ageDays: number): number {
  if (ageDays <= 30) return 1.0;
  if (ageDays <= 60) return 0.6;
  return 0.3;
}

export function verdictFor(score: number): Verdict {
  if (score >= 60) return 'NO-GO';
  if (score >= 30) return 'CAUTION';
  return 'GO';
}

/** Whole days between an incident date and now (calendar-day difference, UTC). */
export function ageInDays(date: string, now: Date): number {
  const d = new Date(date);
  const a = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const b = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((b - a) / DAY_MS);
}

export function score(input: ScoreInput): RiskResult {
  const touched = new Set(input.components);
  const severityReasons: Reason[] = [];
  const otherReasons: Reason[] = [];
  const notes: string[] = [];

  for (const inc of input.incidents) {
    const shared = inc.components.filter((c) => touched.has(c));
    if (shared.length === 0) continue;
    const base = SEV_BASE[inc.priority.toLowerCase()];
    if (!base) continue; // lower than Medium: ignored
    const age = ageInDays(inc.date, input.now);
    if (age > WINDOW_DAYS || age < 0) continue;
    const component = shared[0];
    if (inc.open) {
      otherReasons.push({
        points: OPEN_POINTS,
        label: `Open Sev-${base.sev} incident (${age} days old)`,
        sourceKey: inc.key,
        component,
      });
    } else {
      severityReasons.push({
        points: roundHalfUp(base.points * decay(age)),
        label: `Sev-${base.sev} incident ${age} days ago`,
        sourceKey: inc.key,
        component,
      });
    }
  }

  let sevTotal = severityReasons.reduce((s, r) => s + r.points, 0);
  if (sevTotal > SEVERITY_CAP) {
    notes.push(`Severity-based points capped at ${SEVERITY_CAP} (uncapped ${sevTotal}).`);
    sevTotal = SEVERITY_CAP;
  }

  const tier1 = input.components.filter((c) => input.tier1Components.includes(c));
  if (tier1.length > 0) {
    otherReasons.push({
      points: TIER1_POINTS,
      label: `Touches tier-1 component ${tier1[0]}`,
      component: tier1[0],
    });
  }

  const lines = input.changedLines ?? 0;
  if (lines > 500) {
    otherReasons.push({ points: 10, label: `Large change (${lines} lines)`, component: 'change-size' });
  } else if (lines >= 100) {
    otherReasons.push({ points: 5, label: `Medium change (${lines} lines)`, component: 'change-size' });
  }

  if (!input.hasLinkedIssue) {
    otherReasons.push({ points: UNLINKED_POINTS, label: 'No linked Jira issue', component: 'linkage' });
  }

  if (input.components.length === 0) {
    notes.push('Work item has no components: only non-component factors apply.');
  }

  const total = Math.min(SCORE_CAP, sevTotal + otherReasons.reduce((s, r) => s + r.points, 0));
  const reasons = [...severityReasons, ...otherReasons].sort(
    (a, b) => b.points - a.points || (a.sourceKey ?? '').localeCompare(b.sourceKey ?? ''),
  );

  return {
    issueKey: input.issueKey,
    score: total,
    verdict: verdictFor(total),
    reasons,
    notes,
    summary: null,
    computedAt: input.now.toISOString(),
    llmUsed: false,
  };
}
