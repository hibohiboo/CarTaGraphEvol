import { defineConfig } from 'vitest/config';

/** テストはルートでまとめて流す。package ごとの設定は、それぞれの vitest.config.ts（#66） */
export default defineConfig(({ mode }) => ({
  test: {
    // テストの結果のページ（#95）。npm run test:report（--mode report）のときだけ、アプリのビルドの中に1枚の HTML で書き出す
    ...(mode === 'report'
      ? {
          reporters: [
            'default',
            ['html', { outputDir: 'apps/web/dist/tests', singleFile: true }],
          ] as const,
        }
      : {}),
    projects: [
      'packages/*',
      'apps/*',
      { test: { name: 'root', globals: true, include: ['tests/**/*.test.ts'] } },
    ],
  },
}));
