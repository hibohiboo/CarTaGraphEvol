import { defineConfig, devices } from '@playwright/test';
import { REPO } from '@cartagraph/lint/repo.ts';

/** CI では Playwright の公式コンテナの中で撮る（#13）。手元のブラウザ（PW_CHROMIUM）で撮ったものは、基準にしない */
const executablePath = process.env.PW_CHROMIUM;

export default defineConfig({
  testDir: 'vrt',
  snapshotPathTemplate: 'vrt/__screenshots__/{arg}{ext}',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  expect: {
    toHaveScreenshot: { animations: 'disabled', caret: 'hide' },
  },
  use: {
    ...devices['iPhone 13'],
    defaultBrowserType: 'chromium',
    baseURL: `http://localhost:4173/${REPO.name}/`,
    ...(executablePath ? { launchOptions: { executablePath } } : {}),
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: `http://localhost:4173/${REPO.name}/`,
    reuseExistingServer: !process.env.CI,
  },
});
