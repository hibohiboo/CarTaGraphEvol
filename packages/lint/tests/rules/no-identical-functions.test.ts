import { RuleTester } from 'oxlint/plugins-dev';
import rule from '../../src/rules/no-identical-functions.ts';

const body = `{
  const x = a + 1;
  const y = x * 2;
  return y - 3;
}`;

// RuleTester は、グローバルの describe・it（vitest の globals）でテストを組み立てる
new RuleTester().run('no-identical-functions', rule, {
  valid: [
    // 中身が違う
    `function f(a) ${body}\nfunction g(a) {\n  const x = a + 2;\n  const y = x * 2;\n  return y - 3;\n}`,
    // 短い関数（かっこの内側が3行に満たない）は同じでもよい
    'const f = (a) => {\n  return a;\n};\nconst g = (a) => {\n  return a;\n};',
    'const f = (a) => a + 1;\nconst g = (a) => a + 1;',
  ],
  invalid: [
    {
      code: `function f(a) ${body}\nfunction g(a) ${body}`,
      errors: [{ messageId: 'identical', data: { line: '1' } }],
    },
    {
      // 空白とコメントの違いは見ない
      code: `const f = (a) => ${body};\nconst g = (a) => {\n  // 足す\n  const x = a+1;\n  const y = x*2;\n  return y-3;\n};`,
      errors: [{ messageId: 'identical' }],
    },
  ],
});
