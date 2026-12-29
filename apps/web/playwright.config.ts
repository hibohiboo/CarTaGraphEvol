import { defineConfig, devices } from '@playwright/test';
import { REPO } from '@cartagraph/lint/repo.ts';

/** CI では Playwright の公式コンテナの中で撮る（#13）。手元のブラウザ（PW_CHROMIUM）で撮ったものは、基準にしない */
const executablePath = process.env.PW_CHROMIUM;

/** 塗り直しの順番や CPU の種類で、角丸の縁や紙の影がわずかに変わるのを止める（#255） */
const STEADY = ['--disable-partial-raster', '--disable-skia-runtime-opts'];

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
    launchOptions: { args: STEADY, ...(executablePath ? { executablePath } : {}) },
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: `http://localhost:4173/${REPO.name}/`,
    reuseExistingServer: !process.env.CI,
  },
});
