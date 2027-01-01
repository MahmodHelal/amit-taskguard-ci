import type { Page } from '@playwright/test';

export class TasksPage {
  constructor(readonly page: Page) {}
  async open() { await this.page.goto('/tasks'); }
  row(title: string) {
    return this.page.getByRole('list', { name: 'Tasks' }).getByRole('listitem')
      .filter({ has: this.page.getByTestId('task-title').filter({ hasText: title }) });
  }
  async create(title: string) {
    await this.page.getByLabel('Task title', { exact: true }).fill(title);
    const response = this.page.waitForResponse(r => r.url().endsWith('/api/tasks') && r.request().method() === 'POST');
    await this.page.getByRole('button', { name: 'Add task', exact: true }).click();
    return response;
  }
}
