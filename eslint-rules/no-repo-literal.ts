import type { Rule } from 'eslint';

/**
 * リポジトリ名を文字列で直に書かず、src/config.ts の REPO を使う。
 * きっかけ：#1 の途中でリポジトリ名を変えた（CarTaGraghEvol → CarTaGraphEvol）。
 * 名前が散らばっていると、変えるたびに直し漏れが出る。
 */
const rule: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'リポジトリ名は src/config.ts の REPO だけに書く',
      url: 'https://github.com/hibohiboo/CarTaGraphEvol/issues/1',
    },
    messages: {
      literal: 'リポジトリ名を直に書かず、src/config.ts の REPO を使ってください',
    },
    schema: [],
  },
  create(context) {
    const pattern = /cartagra(ph|gh)evol/i;
    const check = (node: Rule.Node, value: unknown) => {
      if (typeof value === 'string' && pattern.test(value)) {
        context.report({ node, messageId: 'literal' });
      }
    };
    return {
      Literal: (node) => {
        check(node, (node as { value: unknown }).value);
      },
      TemplateElement: (node) => {
        check(node, (node as { value: { cooked: unknown } }).value.cooked);
      },
    };
  },
};

export default rule;
