import type { Ranged, Rule } from '@oxlint/plugins';
import { issueUrl } from '../issue.ts';

/** きっかけ：#1。名前が散らばっていると、変えるたびに直し漏れが出る */
const rule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'リポジトリ名は packages/lint/src/repo.ts の REPO だけに書く',
      url: issueUrl(1),
    },
    messages: {
      literal: 'リポジトリ名を直に書かず、packages/lint/src/repo.ts の REPO を使ってください',
    },
    schema: [],
  },
  create(context) {
    const pattern = /cartagra(ph|gh)evol/i;
    const check = (node: Ranged, value: unknown) => {
      if (typeof value === 'string' && pattern.test(value)) {
        context.report({ node, messageId: 'literal' });
      }
    };
    return {
      Literal(node) {
        check(node, node.value);
      },
      TemplateElement(node) {
        check(node, node.value.cooked);
      },
    };
  },
} satisfies Rule;

export default rule;
