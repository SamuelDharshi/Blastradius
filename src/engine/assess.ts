import { kvs } from '@forge/kvs';
import { score, type RiskResult } from './score';
import { loadIncidents, loadWorkItem } from './jira';
import { summarize } from './llm';
import { getSettings, prKey, riskKey } from './store';

const CACHE_MS = 5 * 60 * 1000;
const ISSUE_KEY = /^[A-Z][A-Z0-9_]+-\d+$/;

export interface AssessOptions {
  changedLines?: number;
  hasLinkedIssue?: boolean;
}

export function normalizeKey(raw: unknown): string {
  const key = String(raw ?? '').trim().toUpperCase();
  if (!ISSUE_KEY.test(key)) throw new Error(`"${String(raw)}" is not a Jira work item key.`);
  return key;
}

/** Load, score, optionally summarize, cache. The single path used by every surface. */
export async function assess(rawKey: string, opts: AssessOptions = {}): Promise<RiskResult> {
  const issueKey = normalizeKey(rawKey);
  const item = await loadWorkItem(issueKey);
  const stored = await kvs.get<{ changedLines: number }>(prKey(item.key));
  const { incidents, warnings } = await loadIncidents(item.components, item.key);

  const result = score({
    issueKey: item.key,
    components: item.components,
    tier1Components: item.tier1Components,
    incidents,
    changedLines: opts.changedLines ?? stored?.changedLines ?? 0,
    hasLinkedIssue: opts.hasLinkedIssue ?? true,
    now: new Date(),
  });
  result.notes.push(...item.warnings, ...warnings);

  if ((await getSettings()).llmEnabled) {
    result.summary = await summarize(result);
    result.llmUsed = result.summary !== null;
  }

  // One-off overrides must not replace what the panel shows.
  if (opts.changedLines === undefined && opts.hasLinkedIssue === undefined) {
    // Expires so nothing read from Jira is kept for long.
    await kvs.set(riskKey(item.key), result, { ttl: { value: 1, unit: 'HOURS' } });
  }
  return result;
}

export async function cachedOrAssess(issueKey: string, recompute: boolean): Promise<RiskResult> {
  if (!recompute) {
    // Confirm the viewer can see the issue before returning anything cached.
    const item = await loadWorkItem(normalizeKey(issueKey));
    const cached = await kvs.get<RiskResult>(riskKey(item.key));
    if (cached && Date.now() - Date.parse(cached.computedAt) < CACHE_MS) return cached;
  }
  return assess(issueKey);
}
