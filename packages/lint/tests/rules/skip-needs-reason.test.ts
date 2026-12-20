import { RuleTester } from 'oxlint/plugins-dev';
import rule from '../../src/rules/skip-needs-reason.ts';

const adversarial = (code: string) => ({
  filename: 'packages/core/tests/x.adversarial.test.ts',
  code,
});
const normal = (code: string) => ({ filename: 'packages/core/tests/x.test.ts', code });

// RuleTester は、グローバルの describe・it（vitest の globals）でテストを組み立てる
new RuleTester().run('skip-needs-reason', rule, {
  valid: [
    normal("it('通る', () => {});"),
    adversarial("// 見送り（#155）：そこまでは要らない\nit.skip('長すぎる名前', () => {});"),
    // 理由のコメントは、何行かに分けてもよい
    adversarial(
      "// 見送り（#155）\n// 名前は10文字までと決めているので、ここは見ない\ntest.skip('x', () => {});",
    ),
  ],
  invalid: [
    { ...normal("it.skip('飛ばす', () => {});"), errors: [{ messageId: 'normal' }] },
    // 条件しだいで飛ばす書き方も同じ（#159。12-19 のふりかえりの敵対的テストから移した）
    { ...normal("it.skipIf(true)('飛ばす', () => {});"), errors: [{ messageId: 'normal' }] },
    { ...normal("test.runIf(false)('飛ばす', () => {});"), errors: [{ messageId: 'normal' }] },
    {
      ...adversarial("describe.skipIf(ci)('理由が無い', () => {});"),
      errors: [{ messageId: 'reason' }],
    },
    { ...adversarial("it.skip('理由が無い', () => {});"), errors: [{ messageId: 'reason' }] },
    {
      ...adversarial("// 要らない\n\ndescribe.skip('離れている', () => {});"),
      errors: [{ messageId: 'reason' }],
    },
  ],
});
