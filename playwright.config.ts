import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env.CI);
if (isCI && !process.env.BASE_URL) throw new Error('Missing environment variable: BASE_URL');
const baseURL = process.env.BASE_URL || 'http://127.0.0.1:3001';
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(baseURL)) {
  throw new Error('BASE_URL must be a local HTTP practice app');
}

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: 2,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [['html', { open: 'never' }], ['list']],
  use: { baseURL, trace: 'on-first-retry', screenshot: 'only-on-failure' },
  projects: [
    { name: 'api', testMatch: /.*\.api\.spec\.ts/ },
    { name: 'ui', testMatch: /.*\.ui\.spec\.ts/, use: {
      ...devices['Desktop Chrome'],
      ...(process.env.USE_INSTALLED_CHROME === '1' ? { channel: 'chrome' } : {}),
    } },
  ],
  webServer: {
    command: 'node app/server.cjs',
    url: 'http://127.0.0.1:3001/health',
    env: { PORT: '3001' },
    reuseExistingServer: false,
    timeout: 20_000,
  },
});
