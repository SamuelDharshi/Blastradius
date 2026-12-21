import api, { route } from '@forge/api';
import type { IncidentInput } from './score';

const COMPONENT_BATCH = 10;
const MAX_COMPONENTS = 20;
const MAX_RESULTS = 100;

/** Calls Jira as the current user, so results respect their permissions. */
export async function jira(path: ReturnType<typeof route>, method = 'GET', body?: unknown) {
  return api.asUser().requestJira(path, {
    method,
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export async function jiraJson<T = any>(path: ReturnType<typeof route>, method = 'GET', body?: unknown): Promise<T> {
  const res = await jira(path, method, body);
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`Jira ${method} failed (${res.status}): ${text.slice(0, 300)}`);
  }
  return (text ? JSON.parse(text) : {}) as T;
}

export const jqlString = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

export interface WorkItem {
  key: string;
  components: string[];
  tier1Components: string[];
  warnings: string[];
}

export async function loadWorkItem(issueKey: string): Promise<WorkItem> {
  const issue = await jiraJson(route`/rest/api/3/issue/${issueKey}?fields=components`);
  const all: { id: string; name: string }[] = issue.fields?.components ?? [];
  const used = all.slice(0, MAX_COMPONENTS);
  const warnings =
    all.length > used.length ? [`Partial result: only ${MAX_COMPONENTS} components were checked.`] : [];
  // Jira components have no labels, so tier-1 is marked in the component description.
  const details = await Promise.all(
    used.map((c) => jiraJson(route`/rest/api/3/component/${c.id}`)),
  );
  return {
    key: issue.key,
    components: used.map((c) => c.name),
    tier1Components: details
      .filter((d) => /\btier-1\b/i.test(d.description ?? ''))
      .map((d) => d.name),
    warnings,
  };
}

export function incidentDate(labels: string[], created: string): string {
  for (const label of labels) {
    const m = /^occurred-(\d{4}-\d{2}-\d{2})$/.exec(label);
    if (m && !Number.isNaN(Date.parse(m[1]))) return m[1];
  }
  return created;
}

export async function loadIncidents(
  components: string[],
  excludeKey: string,
): Promise<{ incidents: IncidentInput[]; warnings: string[] }> {
  const byKey = new Map<string, IncidentInput>();
  const warnings: string[] = [];

  for (let i = 0; i < components.length; i += COMPONENT_BATCH) {
    const batch = components.slice(i, i + COMPONENT_BATCH).map(jqlString).join(', ');
    // An incident older than 90 days cannot have been created inside this window by much.
    const jql = `issuetype = Incident AND component in (${batch}) AND created >= -91d ORDER BY created DESC`;
    const res = await jira(route`/rest/api/3/search/jql`, 'POST', {
      jql,
      maxResults: MAX_RESULTS,
      fields: ['priority', 'status', 'labels', 'created', 'components'],
    });
    if (!res.ok) {
      const text = await res.text();
      // A site without the Incident type simply has no incidents; anything else must fail loudly.
      if (res.status === 400 && /'Incident'.*(issuetype|does not exist)|issuetype.*'Incident'/i.test(text)) {
        warnings.push('This site has no "Incident" work item type, so no incidents were counted.');
        break;
      }
      throw new Error(`Incident search failed (${res.status}): ${text.slice(0, 300)}`);
    }
    const data: any = await res.json();
    if (data.nextPageToken) {
      warnings.push(`Partial result: only the ${MAX_RESULTS} newest incidents per component batch were counted.`);
    }
    for (const it of data.issues ?? []) {
      if (it.key === excludeKey) continue;
      const f = it.fields;
      byKey.set(it.key, {
        key: it.key,
        priority: f.priority?.name ?? '',
        open: f.status?.statusCategory?.key !== 'done',
        date: incidentDate(f.labels ?? [], f.created),
        components: (f.components ?? []).map((c: { name: string }) => c.name),
      });
    }
  }
  return { incidents: [...byKey.values()], warnings };
}

export interface SuspectChange {
  key: string;
  summary: string;
  status: string;
  created: string;
  components: string[];
}

export interface SuspectResult {
  incidentKey: string;
  incidentDate: string;
  components: string[];
  suspects: SuspectChange[];
  note: string;
}

/** Recent non-incident work items on the same components as an incident, newest first. */
export async function loadSuspectChanges(incidentKey: string, days = 30, limit = 10): Promise<SuspectResult> {
  const issue = await jiraJson(
    route`/rest/api/3/issue/${incidentKey}?fields=components,created,labels,issuetype`,
  );
  const components: string[] = (issue.fields?.components ?? []).map((c: { name: string }) => c.name);
  const date = incidentDate(issue.fields?.labels ?? [], issue.fields?.created ?? '');
  if (components.length === 0) {
    return { incidentKey, incidentDate: date, components, suspects: [], note: 'This work item has no components, so no related changes can be listed.' };
  }
  const batch = components.slice(0, MAX_COMPONENTS).map(jqlString).join(', ');
  const jql = `issuetype != Incident AND component in (${batch}) AND key != ${incidentKey} AND updated >= -${days}d ORDER BY updated DESC`;
  const res = await jira(route`/rest/api/3/search/jql`, 'POST', {
    jql,
    maxResults: limit,
    fields: ['summary', 'status', 'created', 'components'],
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Suspect search failed (${res.status}): ${text.slice(0, 300)}`);
  const data = JSON.parse(text);
  const suspects: SuspectChange[] = (data.issues ?? []).map((it: any) => ({
    key: it.key,
    summary: it.fields.summary ?? '',
    status: it.fields.status?.name ?? '',
    created: it.fields.created ?? '',
    components: (it.fields.components ?? []).map((c: { name: string }) => c.name),
  }));
  return {
    incidentKey,
    incidentDate: date,
    components,
    suspects,
    note: `Work items other than incidents on ${components.join(', ')} updated in the last ${days} days, newest first. This is a list of candidates, not a finding of cause.`,
  };
}
