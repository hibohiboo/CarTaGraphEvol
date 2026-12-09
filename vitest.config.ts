import { defineConfig } from 'vitest/config';

/** テストはルートでまとめて流す。package ごとの設定は、それぞれの vitest.config.ts（#66） */
export default defineConfig({
  test: {
    projects: [
      'packages/*',
      'apps/*',
      { test: { name: 'root', globals: true, include: ['tests/**/*.test.ts'] } },
    ],
  },
});
