// Demo data definition. Ages are relative to the day the seed runs.

export const DEMO_LABEL = 'blast-radius-demo';

export const COMPONENTS = [
  { name: 'payments-svc', description: 'tier-1' },
  { name: 'auth-svc', description: 'tier-1' },
  { name: 'checkout-web', description: 'Web checkout' },
];

export interface SeedItem {
  role: string;
  type: 'Incident' | 'Task';
  component: string;
  summary: string;
  priority?: 'Highest' | 'High' | 'Medium';
  done?: boolean;
  ageDays?: number;
  changedLines?: number;
}

export const ITEMS: SeedItem[] = [
  { role: 'INC-142', type: 'Incident', component: 'payments-svc', priority: 'Highest', done: true, ageDays: 12, summary: 'Duplicate charges during settlement retry' },
  { role: 'INC-151', type: 'Incident', component: 'payments-svc', priority: 'Highest', done: true, ageDays: 21, summary: 'Payment API outage after connection pool change' },
  { role: 'INC-160', type: 'Incident', component: 'payments-svc', priority: 'High', done: false, ageDays: 3, summary: 'Intermittent refund failures' },
  { role: 'INC-133', type: 'Incident', component: 'auth-svc', priority: 'Highest', done: true, ageDays: 45, summary: 'Login outage from expired signing key' },
  { role: 'INC-158', type: 'Incident', component: 'auth-svc', priority: 'High', done: true, ageDays: 10, summary: 'Session tokens rejected after deploy' },
  { role: 'INC-171', type: 'Incident', component: 'checkout-web', priority: 'Medium', done: true, ageDays: 40, summary: 'Checkout button misaligned on mobile' },
  { role: 'PAY-311', type: 'Task', component: 'payments-svc', changedLines: 240, summary: 'Refactor payment retry logic' },
  { role: 'AUTH-45', type: 'Task', component: 'auth-svc', changedLines: 240, summary: 'Rotate token validation library' },
  { role: 'WEB-90', type: 'Task', component: 'checkout-web', changedLines: 60, summary: 'Update checkout button copy' },
];

export function occurredLabel(ageDays: number, now: Date): string {
  return `occurred-${new Date(now.getTime() - ageDays * 86_400_000).toISOString().slice(0, 10)}`;
}
