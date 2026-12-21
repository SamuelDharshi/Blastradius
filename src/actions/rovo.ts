import { assess } from '../engine/assess';
import { agentAdvice } from '../engine/advice';

const isBlank = (v: unknown) => v === undefined || v === null || v === '';

/** Rovo action and MCP tool handler (the same action backs both). */
export async function assessAction(payload: {
  issueKey?: string;
  changedLines?: number | string;
  hasLinkedIssue?: boolean | string;
}) {
  console.log('assess_change_risk called', JSON.stringify({ issueKey: payload.issueKey ?? null }));
  try {
    const changedLines = isBlank(payload.changedLines) ? undefined : Number(payload.changedLines);
    if (changedLines !== undefined && (!Number.isInteger(changedLines) || changedLines < 0)) {
      return { error: 'changedLines must be a whole number of 0 or more.' };
    }
    const hasLinkedIssue = isBlank(payload.hasLinkedIssue)
      ? undefined
      : String(payload.hasLinkedIssue) !== 'false';
    const result = await assess(payload.issueKey ?? '', { changedLines, hasLinkedIssue });
    return { ...result, agentAdvice: agentAdvice(result) };
  } catch (e) {
    console.error('assess_change_risk failed', e instanceof Error ? e.message : e);
    return { error: e instanceof Error ? e.message : 'Assessment failed.' };
  }
}
