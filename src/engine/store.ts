import { kvs } from '@forge/kvs';

export interface Settings {
  projectKey: string;
  llmEnabled: boolean;
}

const DEFAULTS: Settings = { projectKey: 'PAY', llmEnabled: false };

// Issue keys contain only characters that storage keys allow.
export const riskKey = (issueKey: string) => `risk:${issueKey}`;
export const prKey = (issueKey: string) => `pr:${issueKey}`;

export async function getSettings(): Promise<Settings> {
  return { ...DEFAULTS, ...((await kvs.get<Partial<Settings>>('settings')) ?? {}) };
}

export async function saveSettings(patch: Partial<Settings>): Promise<Settings> {
  const next = { ...(await getSettings()), ...patch };
  await kvs.set('settings', next);
  return next;
}
