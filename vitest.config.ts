import { defineConfig, type ViteUserConfig } from 'vitest/config';

type Reporters = NonNullable<NonNullable<ViteUserConfig['test']>['reporters']>;

const PAGE = 'apps/web/dist/tests';
const ADVERSARIAL_JSON = 'adversarial-result.json';

const reportersOf = (mode: string): Reporters | undefined => {
  const json: ['json', { outputFile: string }] = ['json', { outputFile: ADVERSARIAL_JSON }];
  if (mode === 'report') return ['default', ['html', { outputDir: PAGE, singleFile: true }]];
  if (mode === 'adversarial') return ['default', json];
  if (mode === 'adversarial-report') {
    return ['default', json, ['html', { outputDir: `${PAGE}/adversarial`, singleFile: true }]];
  }
  return undefined;
};

/** 敵対的テスト（*.adversarial.test.ts）は、npm run test では流さない（package.json の --exclude） */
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
