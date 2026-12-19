import type { RiskResult } from './score';

/** One-line guidance for AI coding agents, derived only from the scored result. */
export function agentAdvice(r: RiskResult): string {
  const incidents = r.reasons.filter((x) => x.sourceKey);
  const components = [...new Set(incidents.map((x) => x.component).filter(Boolean))];
  const context = incidents.length
    ? `${incidents.length} recent incident${incidents.length === 1 ? '' : 's'} on ${components.join(', ')}`
    : 'no recent incidents on the touched components';
  const action =
    r.verdict === 'NO-GO'
      ? 'split the change or add tests before merging'
      : r.verdict === 'CAUTION'
        ? 'add targeted tests and request an extra review'
        : 'proceed with normal review';
  return `${r.verdict}: ${context}; ${action}.`;
}
