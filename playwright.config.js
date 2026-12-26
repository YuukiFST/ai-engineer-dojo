import { defineConfig } from '@playwright/test';

const PORT = 8124;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // Progress lives in localStorage and the app installs a service worker, so each test starts clean.
  isolation: 'strict',
  // 127.0.0.1, because the app skips its service worker on localhost.
  use: { baseURL: `http://127.0.0.1:${PORT}`, viewport: { width: 390, height: 844 }, trace: 'retain-on-failure' },
  webServer: { command: `node e2e/static-server.js ${PORT}`, port: PORT, reuseExistingServer: !process.env.CI, stdout: 'ignore', stderr: 'ignore' },
});
