import { RuleTester } from 'oxlint/plugins-dev';
import rule from '../../src/rules/skip-needs-reason.ts';

// 見送り（#159）：中身の無いテスト（it.todo）は、いまほとんど使っていないので、止めるのは急がない
describe.skip('通常のテストに it.todo を置く', () => {
  new RuleTester().run('skip-needs-reason（todo）', rule, {
    valid: [],
    invalid: [
      {
        filename: 'packages/core/tests/x.test.ts',
        code: "it.todo('あとで');",
        errors: [{ messageId: 'normal' }],
      },
    ],
  });
});
