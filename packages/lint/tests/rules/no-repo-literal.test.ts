import { RuleTester } from 'oxlint/plugins-dev';
import rule from '../../src/rules/no-repo-literal.ts';

// RuleTester は、グローバルの describe・it（vitest の globals）でテストを組み立てる
new RuleTester().run('no-repo-literal', rule, {
  valid: ['const name = REPO.name;', "const s = 'カルタグラフ';"],
  invalid: [
    { code: "const s = 'CarTaGraphEvol';", errors: [{ messageId: 'literal' }] },
    {
      code: 'const u = `https://github.com/x/cartagraphevol/issues`;',
      errors: [{ messageId: 'literal' }],
    },
    { code: "const s = 'CarTaGraghEvol';", errors: [{ messageId: 'literal' }] },
  ],
});
