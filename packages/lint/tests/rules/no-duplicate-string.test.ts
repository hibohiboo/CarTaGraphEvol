import { RuleTester } from 'oxlint/plugins-dev';
import rule from '../../src/rules/no-duplicate-string.ts';

const s = "'application/json'";

// RuleTester は、グローバルの describe・it（vitest の globals）でテストを組み立てる
new RuleTester().run('no-duplicate-string', rule, {
  valid: [
    // 2回まではよい
    `f(${s}); g(${s});`,
    // 短い文字列は数えない
    "f('short'); g('short'); h('short');",
    // import の行・オブジェクトの名前は数えない
    "import a from 'some/long/path'; import b from 'some/long/path'; import c from 'some/long/path';",
    "const o = { 'long-key-name': 1 }; const p = { 'long-key-name': 2 }; const q = { 'long-key-name': 3 };",
    // 比べる文字列（構文の種類・状態の名前）は数えない
    "if (a.type === 'Identifier' || b.type !== 'Identifier') {} switch (c.type) { case 'Identifier': }",
  ],
  invalid: [
    {
      code: `f(${s}); g(${s}); h(${s});`,
      errors: [{ messageId: 'duplicate', data: { count: '3' } }],
    },
  ],
});
