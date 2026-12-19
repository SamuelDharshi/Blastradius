import Resolver from '@forge/resolver';
import { kvs } from '@forge/kvs';
import { assess, cachedOrAssess, normalizeKey } from '../engine/assess';
import { getSettings, prKey, saveSettings } from '../engine/store';
import { getSeedMap, resetStep, seedStep, SEED_STEPS } from '../seed/seed';
import { loadWorkItem } from '../engine/jira';

function toLines(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0 || n > 1_000_000) throw new Error('Changed lines must be a whole number of 0 or more.');
  return n;
}

async function simulate(rawKey: unknown, rawLines: unknown) {
  // Loading first confirms the key exists and the user can see it.
  const { key } = await loadWorkItem(normalizeKey(rawKey));
  await kvs.set(prKey(key), { changedLines: toLines(rawLines) });
  return assess(key);
}

// The issue key comes from the Forge context, never from the client payload.
const panel = new Resolver();
panel.define('getRisk', ({ payload, context }) =>
  cachedOrAssess(context.extension.issue.key, Boolean((payload as any)?.recompute)),
);
panel.define('simulate', ({ payload, context }) =>
  simulate(context.extension.issue.key, (payload as any).changedLines),
);
export const panelHandler = panel.getDefinitions();

const admin = new Resolver();
admin.define('getState', async () => ({
  settings: await getSettings(),
  seed: await getSeedMap(),
  steps: SEED_STEPS,
}));
admin.define('saveSettings', async ({ payload }) => {
  const p = payload as { projectKey?: string; llmEnabled?: boolean };
  const patch: { projectKey?: string; llmEnabled?: boolean } = {};
  if (p.projectKey !== undefined) {
    const key = p.projectKey.trim().toUpperCase();
    if (!/^[A-Z][A-Z0-9]{1,9}$/.test(key)) throw new Error('Project key must be 2-10 letters or digits.');
    patch.projectKey = key;
  }
  if (p.llmEnabled !== undefined) patch.llmEnabled = Boolean(p.llmEnabled);
  return saveSettings(patch);
});
admin.define('seedStep', ({ payload, context }) => seedStep(Number((payload as any).step), context.accountId!));
admin.define('resetStep', () => resetStep());
admin.define('simulate', ({ payload }) => simulate((payload as any).issueKey, (payload as any).changedLines));
export const adminHandler = admin.getDefinitions();
