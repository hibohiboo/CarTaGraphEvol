import type { ESTree, Rule } from '@oxlint/plugins';
import { issueUrl } from '../issue.ts';

/**
 * きっかけ：#83。比べる文字列と switch の case は、型をしぼり込むために直に書くので数えない。
 * （sonarjs の no-duplicate-string のふるまいを参考にした。コードは写していない）
 */

type Node = ESTree.Node;

const MIN_LENGTH = 10;
const THRESHOLD = 3;

const SKIP_PARENTS = new Set([
  'ImportDeclaration',
  'ImportExpression',
  'ExportNamedDeclaration',
  'ExportAllDeclaration',
  'JSXAttribute',
  'TSLiteralType',
  'TSExternalModuleReference',
  'SwitchCase',
]);

const COMPARISONS = new Set(['===', '!==', '==', '!=']);

function isExempt(node: Node): boolean {
  const parent = node.parent;
  if (!parent) return false;
  if (SKIP_PARENTS.has(parent.type)) return true;
  if (parent.type === 'BinaryExpression') return COMPARISONS.has(parent.operator);
  if (parent.type === 'Property') return parent.key === node && !parent.computed;
  return parent.type === 'ExpressionStatement' && 'directive' in parent;
}

const rule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: `同じ文字列（${String(MIN_LENGTH)} 字以上）を、同じファイルで ${String(THRESHOLD)} 回以上直に書かない`,
      url: issueUrl(83),
    },
    messages: {
      duplicate: 'この文字列を {{count}} 回書いています。定数にして、1か所に書いてください',
    },
    schema: [],
  },
  create(context) {
    const found = new Map<string, Node[]>();
    return {
      Literal(node) {
        if (typeof node.value !== 'string' || node.value.length < MIN_LENGTH) return;
        if (isExempt(node)) return;
        found.set(node.value, [...(found.get(node.value) ?? []), node]);
      },
      'Program:exit'() {
        for (const nodes of found.values()) {
          const [first] = nodes;
          if (first && nodes.length >= THRESHOLD) {
            context.report({
              node: first,
              messageId: 'duplicate',
              data: { count: String(nodes.length) },
            });
          }
        }
      },
    };
  },
} satisfies Rule;

export default rule;
