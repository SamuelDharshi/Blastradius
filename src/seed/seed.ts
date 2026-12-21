import { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { jira, jiraJson } from '../engine/jira';
import { getSettings, prKey, riskKey } from '../engine/store';
import { COMPONENTS, DEMO_LABEL, ITEMS, occurredLabel, type SeedItem } from './data';

const MAP_KEY = 'seed:map';
const SETUP_STEPS = 3;
export const SEED_STEPS = SETUP_STEPS + ITEMS.length;

export type SeedMap = Record<string, string>;

export const getSeedMap = async (): Promise<SeedMap> => (await kvs.get<SeedMap>(MAP_KEY)) ?? {};

async function ensureProject(key: string, accountId: string): Promise<string> {
  const res = await jira(route`/rest/api/3/project/${key}`);
  if (res.ok) return `Using existing project ${key}`;
  if (res.status !== 404) throw new Error(`Could not read project ${key} (${res.status}).`);
  try {
    await jiraJson(route`/rest/api/3/project`, 'POST', {
      key,
      name: `Blast Radius (${key})`,
      projectTypeKey: 'software',
      projectTemplateKey: 'com.pyxis.greenhopper.jira:gh-simplified-kanban-classic',
      leadAccountId: accountId,
      assigneeType: 'UNASSIGNED',
    });
  } catch (e) {
    throw new Error(
      `Could not create project ${key}. Create a company-managed software project yourself, put its key in Settings and seed again. ${(e as Error).message}`,
    );
  }
  return `Created project ${key}`;
}

async function ensureIncidentType(projectKey: string): Promise<string> {
  const project = await jiraJson(route`/rest/api/3/project/${projectKey}`);
  if (project.issueTypes?.some((t: any) => t.name === 'Incident')) return 'Incident type present';

  const types = await jiraJson<any[]>(route`/rest/api/3/issuetype`);
  const type =
    types.find((t) => t.name === 'Incident' && !t.scope) ??
    (await jiraJson(route`/rest/api/3/issuetype`, 'POST', { name: 'Incident', type: 'standard' }));
  const schemes = await jiraJson(route`/rest/api/3/issuetypescheme/project?projectId=${project.id}`);
  const schemeId = schemes.values?.[0]?.issueTypeScheme?.id;
  if (!schemeId) throw new Error(`Add the "Incident" work item type to project ${projectKey} by hand, then seed again.`);
  await jiraJson(route`/rest/api/3/issuetypescheme/${schemeId}/issuetype`, 'PUT', { issueTypeIds: [type.id] });
  return 'Added Incident type';
}

async function ensureComponents(projectKey: string): Promise<string> {
  const existing = await jiraJson<any[]>(route`/rest/api/3/project/${projectKey}/components`);
  for (const c of COMPONENTS) {
    const found = existing.find((e) => e.name === c.name);
    if (!found) {
      await jiraJson(route`/rest/api/3/component`, 'POST', { ...c, project: projectKey });
    } else if (c.description === 'tier-1' && !/\btier-1\b/i.test(found.description ?? '')) {
      await jiraJson(route`/rest/api/3/component/${found.id}`, 'PUT', { description: c.description });
    }
  }
  return 'Components ready';
}

async function findSeeded(item: SeedItem, projectKey: string, map: SeedMap): Promise<string | undefined> {
  const known = map[item.role];
  if (known) {
    const res = await jira(route`/rest/api/3/issue/${known}?fields=project`);
    if (res.ok && ((await res.json()) as any).fields.project.key === projectKey) return known;
  }
  const found = await jiraJson(route`/rest/api/3/search/jql`, 'POST', {
    jql: `project = "${projectKey}" AND labels = "brd-role-${item.role}"`,
    maxResults: 1,
    fields: ['summary'],
  });
  return found.issues?.[0]?.key;
}

async function ensureItem(item: SeedItem, projectKey: string): Promise<string> {
  const map = await getSeedMap();
  const labels = [DEMO_LABEL, `brd-role-${item.role}`];
  if (item.ageDays !== undefined) labels.push(occurredLabel(item.ageDays, new Date()));

  let key = await findSeeded(item, projectKey, map);
  if (key) {
    // Refresh the date label so ages stay correct on re-seed.
    await jiraJson(route`/rest/api/3/issue/${key}`, 'PUT', { fields: { labels } });
  } else {
    const created = await jiraJson(route`/rest/api/3/issue`, 'POST', {
      fields: {
        project: { key: projectKey },
        issuetype: { name: item.type },
        summary: `[${item.role}] ${item.summary}`,
        components: [{ name: item.component }],
        labels,
      },
    });
    key = created.key as string;
  }
  // Saved early so a failure below is retried on the same issue.
  await kvs.set(MAP_KEY, { ...map, [item.role]: key });

  if (item.priority) {
    // Set separately: scoring depends on it, so a failure must be visible.
    await jiraJson(route`/rest/api/3/issue/${key}`, 'PUT', { fields: { priority: { name: item.priority } } });
  }
  if (item.done) await markDone(key);
  if (item.changedLines !== undefined) await kvs.set(prKey(key), { changedLines: item.changedLines });
  await kvs.delete(riskKey(key));
  return `${item.role} is ${key}`;
}

async function markDone(key: string) {
  const issue = await jiraJson(route`/rest/api/3/issue/${key}?fields=status`);
  if (issue.fields.status.statusCategory.key === 'done') return;
  const { transitions } = await jiraJson(route`/rest/api/3/issue/${key}/transitions`);
  const done = transitions.find((t: any) => t.to?.statusCategory?.key === 'done');
  if (!done) throw new Error(`${key} has no transition to a Done status; close it by hand and seed again.`);
  await jiraJson(route`/rest/api/3/issue/${key}/transitions`, 'POST', { transition: { id: done.id } });
}

/** One step per invocation, so no single call approaches the function time limit. */
export async function seedStep(step: number, accountId: string) {
  const { projectKey } = await getSettings();
  let message: string;
  if (step === 0) message = await ensureProject(projectKey, accountId);
  else if (step === 1) message = await ensureIncidentType(projectKey);
  else if (step === 2) message = await ensureComponents(projectKey);
  else message = await ensureItem(ITEMS[step - SETUP_STEPS], projectKey);
  return { message, total: SEED_STEPS, finished: step + 1 >= SEED_STEPS };
}

/** Deletes up to 10 demo-labelled items per call. */
export async function resetStep() {
  const found = await jiraJson(route`/rest/api/3/search/jql`, 'POST', {
    jql: `labels = "${DEMO_LABEL}"`,
    maxResults: 10,
    fields: ['summary'],
  });
  let deleted = 0;
  for (const issue of found.issues ?? []) {
    const res = await jira(route`/rest/api/3/issue/${issue.key}`, 'DELETE');
    // Search can lag behind deletes, so an already-gone issue is not progress.
    if (res.status === 404) continue;
    if (res.status === 403) {
      const project = issue.key.split('-')[0];
      throw new Error(
        `Jira would not let you delete ${issue.key} (403). Your account needs the Delete issues permission in project ${project}: open the project, then Project settings > Access or Permissions, and grant Delete issues to the Administrators role (or add yourself to it). Items deleted before this one stay deleted. After fixing it, press Remove sample data again.`,
      );
    }
    if (!res.ok) throw new Error(`Could not delete ${issue.key} (${res.status}).`);
    await kvs.delete(riskKey(issue.key));
    await kvs.delete(prKey(issue.key));
    deleted++;
  }
  const finished = deleted === 0;
  if (finished) await kvs.delete(MAP_KEY);
  return { deleted, finished };
}
