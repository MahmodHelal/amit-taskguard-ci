import { test, expect, taskData } from './support/fixtures.js';

test('Health endpoint responds with ok', async ({ request }) => {
  const response = await request.get('/health');
  expect(response.status()).toBe(200);
  expect(await response.text()).toBe('ok');
});
test('Task API rejects an unauthenticated request', async ({ request }) => {
  const response = await request.get('/api/tasks');
  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ error: 'Not signed in' });
});
test('A created task can be read, completed and deleted', async ({ memberApi, createdIds }) => {
  const data = taskData();
  const created = await memberApi.post('/api/tasks', { data });
  expect(created.status()).toBe(201);
  const task = await created.json();
  createdIds.push(task.id);
  expect(task).toMatchObject({ ...data, done: false });
  expect(Number.isInteger(task.id)).toBe(true);
  const read = await memberApi.get(`/api/tasks/${task.id}`);
  expect(read.status()).toBe(200);
  expect(await read.json()).toEqual(task);
  const completed = await memberApi.patch(`/api/tasks/${task.id}`, { data: { done: true } });
  expect(completed.status()).toBe(200);
  expect(await completed.json()).toMatchObject({ id: task.id, done: true });
  expect((await memberApi.delete(`/api/tasks/${task.id}`)).status()).toBe(204);
  expect((await memberApi.get(`/api/tasks/${task.id}`)).status()).toBe(404);
});
test('A blank title receives the required validation response', async ({ memberApi }) => {
  const response = await memberApi.post('/api/tasks', { data: { title: '  ' } });
  expect(response.status()).toBe(400);
  expect(await response.json()).toEqual({ error: 'Title is required (1 to 200 characters)' });
});
test('An unsupported priority is rejected', async ({ memberApi }) => {
  const response = await memberApi.post('/api/tasks', { data: { ...taskData(), priority: 'urgent' } });
  expect(response.status()).toBe(400);
  expect(await response.json()).toEqual({ error: 'Priority must be low, medium or high' });
});
test('A missing task returns a specific not-found response', async ({ memberApi }) => {
  const response = await memberApi.get('/api/tasks/999999999');
  expect(response.status()).toBe(404);
  expect(await response.json()).toEqual({ error: 'Task not found' });
});
