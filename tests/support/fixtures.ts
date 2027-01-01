import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { appendFileSync, mkdirSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

type Role = 'ADMIN' | 'MEMBER';
export function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}
function recordRedaction(value: string): void {
  mkdirSync('.private', { recursive: true });
  appendFileSync('.private/redactions.jsonl', JSON.stringify(value) + '\n');
}
async function session(baseURL: string, role: Role) {
  const email = requiredEnv(`${role}_EMAIL`);
  const password = requiredEnv(`${role}_PASSWORD`);
  recordRedaction(password);
  // Node fetch keeps login credentials out of Playwright action/trace parameters.
  const response = await fetch(`${baseURL}/login`, {
    method: 'POST', body: new URLSearchParams({ email, password }), redirect: 'manual',
  });
  if (response.status !== 302) throw new Error(`Synthetic ${role} login status: ${response.status}`);
  const token = /session=([^;]+)/.exec(response.headers.get('set-cookie') || '')?.[1];
  if (!token) throw new Error(`Synthetic ${role} login returned no session cookie`);
  recordRedaction(token);
  return { cookies: [{ name: 'session', value: token, domain: new URL(baseURL).hostname,
    path: '/', expires: -1, httpOnly: true, secure: false, sameSite: 'Lax' as const }], origins: [] };
}

type Fixtures = {
  memberApi: APIRequestContext;
  memberPage: Page;
  adminPage: Page;
  createdIds: number[];
};
export const test = base.extend<Fixtures>({
  memberApi: async ({ playwright, baseURL }, use) => {
    const api = await playwright.request.newContext({ baseURL, storageState: await session(baseURL!, 'MEMBER') });
    await use(api);
    await api.dispose();
  },
  memberPage: async ({ browser, baseURL }, use) => {
    const context = await browser.newContext({ baseURL, storageState: await session(baseURL!, 'MEMBER') });
    try { await use(await context.newPage()); } finally { await context.close(); }
  },
  adminPage: async ({ browser, baseURL }, use) => {
    const context = await browser.newContext({ baseURL, storageState: await session(baseURL!, 'ADMIN') });
    try { await use(await context.newPage()); } finally { await context.close(); }
  },
  createdIds: async ({ memberApi }, use) => {
    const ids: number[] = [];
    try { await use(ids); } finally {
      for (const id of ids) {
        const response = await memberApi.delete(`/api/tasks/${id}`);
        expect([204, 404]).toContain(response.status());
      }
    }
  },
});
export const taskData = () => ({ title: `Synthetic QA ${randomUUID()}`, priority: 'medium',
  description: 'Local course test data', dueDate: '2030-01-31' });
export { expect };
