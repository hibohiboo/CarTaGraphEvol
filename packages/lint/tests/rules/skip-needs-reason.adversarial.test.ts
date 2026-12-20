import { RuleTester } from 'oxlint/plugins-dev';
import rule from '../../src/rules/skip-needs-reason.ts';

// 通常のテストを、理由なしに飛ばす別の書き方（#157）
new RuleTester().run('skip-needs-reason（ほかの飛ばし方）', rule, {
  valid: [],
  invalid: [
    {
      filename: 'packages/core/tests/x.test.ts',
      code: "it.skipIf(true)('飛ばす', () => {});",
      errors: [{ messageId: 'normal' }],
    },
    {
      filename: 'packages/core/tests/x.test.ts',
      code: "it.todo('あとで');",
      errors: [{ messageId: 'normal' }],
    },
  ],
});
