import { defineConfig, type ViteUserConfig } from 'vitest/config';

type Reporters = NonNullable<NonNullable<ViteUserConfig['test']>['reporters']>;

/** テストの結果のページ（#95）を書き出すところ。アプリのビルドの中に1枚の HTML で置く */
const PAGE = 'apps/web/dist/tests';
/** 敵対的テスト（#155）の結果の JSON。PR のコメントに、いまの失敗を並べるのに使う */
const ADVERSARIAL_JSON = 'adversarial-result.json';

/**
 * モードごとの書き出し先。
 * - report（npm run test:report）：通常のテストの結果のページ
 * - adversarial（npm run test:adversarial）：敵対的テストの結果の JSON
 * - adversarial-report（npm run test:adversarial:report）：敵対的テストの結果の JSON と、ページ（tests/adversarial/）
 */
const reportersOf = (mode: string): Reporters | undefined => {
  const json: ['json', { outputFile: string }] = ['json', { outputFile: ADVERSARIAL_JSON }];
  if (mode === 'report') return ['default', ['html', { outputDir: PAGE, singleFile: true }]];
  if (mode === 'adversarial') return ['default', json];
  if (mode === 'adversarial-report') {
    return ['default', json, ['html', { outputDir: `${PAGE}/adversarial`, singleFile: true }]];
  }
  return undefined;
};

/**
 * テストはルートでまとめて流す。package ごとの設定は、それぞれの vitest.config.ts（#66）。
 * 敵対的テスト（*.adversarial.test.ts、#155）は、npm run test では流さない（package.json の --exclude）
 */
export default defineConfig(({ mode }) => {
  const reporters = reportersOf(mode);
  return {
    test: {
      ...(reporters ? { reporters } : {}),
      projects: [
        'packages/*',
        'apps/*',
        { test: { name: 'root', globals: true, include: ['tests/**/*.test.ts'] } },
      ],
    },
  };
});
