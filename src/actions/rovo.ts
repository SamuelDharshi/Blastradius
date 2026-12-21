import { assess } from '../engine/assess';
import { agentAdvice } from '../engine/advice';
import { loadSuspectChanges } from '../engine/jira';

const isBlank = (v: unknown) => v === undefined || v === null || v === '';

/** Rovo action and MCP tool handler (the same action backs both). */
export async function assessAction(payload: {
  issueKey?: string;
  context?: { jira?: { issueKey?: string } };
  changedLines?: number | string;
  hasLinkedIssue?: boolean | string;
}) {
  const issueKey = payload.issueKey || payload.context?.jira?.issueKey || '';
  console.log('assess_change_risk called', JSON.stringify({ issueKey: issueKey || null }));
  try {
    const changedLines = isBlank(payload.changedLines) ? undefined : Number(payload.changedLines);
    if (changedLines !== undefined && (!Number.isInteger(changedLines) || changedLines < 0)) {
      return { error: 'changedLines must be a whole number of 0 or more.' };
    }
    const hasLinkedIssue = isBlank(payload.hasLinkedIssue)
      ? undefined
      : String(payload.hasLinkedIssue) !== 'false';
    const result = await assess(issueKey, { changedLines, hasLinkedIssue });
    return { ...result, agentAdvice: agentAdvice(result) };
  } catch (e) {
    console.error('assess_change_risk failed', e instanceof Error ? e.message : e);
    return { error: e instanceof Error ? e.message : 'Assessment failed.' };
  }
}

/** Second Rovo action: recent changes on the same components as an incident. */
export async function suspectsAction(payload: { incidentKey?: string; context?: { jira?: { issueKey?: string } } }) {
  const incidentKey = payload.incidentKey || payload.context?.jira?.issueKey || '';
  console.log('list_suspect_changes called', JSON.stringify({ incidentKey: incidentKey || null }));
  if (!incidentKey) return { error: 'Give the key of the incident, for example PAY-12.' };
  try {
    return await loadSuspectChanges(incidentKey);
  } catch (e) {
    console.error('list_suspect_changes failed', e instanceof Error ? e.message : e);
    return { error: e instanceof Error ? e.message : 'Could not list suspect changes.' };
  }
}
