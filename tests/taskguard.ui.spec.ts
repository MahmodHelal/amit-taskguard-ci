import { test, expect, taskData } from './support/fixtures.js';
import { TasksPage } from '../pages/TasksPage.js';

test('A signed-out visitor sees the sign-in form', async ({ page }) => {
  await page.goto('/tasks');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Sign in to TaskGuard', exact: true })).toBeVisible();
  await expect(page.getByLabel('Email', { exact: true })).toBeEditable();
  await expect(page.getByLabel('Password', { exact: true })).toBeEditable();
});
test('A member sees Dashboard but no Users navigation', async ({ memberPage }) => {
  await memberPage.goto('/');
  await expect(memberPage.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await expect(memberPage.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Users', exact: true })).toHaveCount(0);
});
test('A member cannot open the admin user list directly', async ({ memberPage }) => {
  const response = await memberPage.goto('/admin/users');
  expect(response?.status()).toBe(403);
  await expect(memberPage.getByRole('heading', { name: 'Access denied', exact: true })).toBeVisible();
});
test('An admin can view both synthetic account roles', async ({ adminPage }) => {
  await adminPage.goto('/admin/users');
  await expect(adminPage.getByRole('heading', { name: 'Users', exact: true })).toBeVisible();
  await expect(adminPage.getByRole('cell', { name: 'admin', exact: true })).toHaveCount(1);
  await expect(adminPage.getByRole('cell', { name: 'member', exact: true })).toHaveCount(1);
});
test('A task added through the form appears in its own row', async ({ memberPage, memberApi, createdIds }) => {
  const tasks = new TasksPage(memberPage); const data = taskData();
  await tasks.open();
  const response = await tasks.create(data.title);
  expect(response.status()).toBe(201);
  await expect(tasks.row(data.title)).toHaveCount(1);
  await expect(tasks.row(data.title).getByTestId('task-title')).toHaveText(data.title);
  const saved = await memberApi.get('/api/tasks');
  expect(saved.status()).toBe(200);
  const matches = (await saved.json()).filter((task: { title: string }) => task.title === data.title);
  expect(matches).toHaveLength(1);
  createdIds.push(matches[0].id);
});
test('Marking a seeded task Done persists its completed state', async ({ memberPage, memberApi, createdIds }) => {
  const data = taskData();
  const response = await memberApi.post('/api/tasks', { data });
  expect(response.status()).toBe(201);
  const created = await response.json(); createdIds.push(created.id);
  const tasks = new TasksPage(memberPage); await tasks.open();
  const done = tasks.row(data.title).getByRole('checkbox', { name: 'Done', exact: true });
  const patched = memberPage.waitForResponse(r => r.url().endsWith(`/api/tasks/${created.id}`) && r.request().method() === 'PATCH');
  await done.check(); expect((await patched).status()).toBe(200);
  await memberPage.reload(); await expect(done).toBeChecked();
  const saved = await memberApi.get(`/api/tasks/${created.id}`);
  expect(saved.status()).toBe(200); expect(await saved.json()).toMatchObject({ done: true });
});
