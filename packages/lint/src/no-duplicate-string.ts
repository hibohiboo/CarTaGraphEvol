import type { ESTree, Rule } from '@oxlint/plugins';
import { issueUrl } from './issue.ts';

/**
 * 同じ文字列を、同じファイルの中で何度も直に書かない（定数にする）。
 * きっかけ：#83。1つのことは1か所に書く（AGENTS.md 最重要ルール1）。
 * MIN_LENGTH 字以上の文字列が THRESHOLD 回以上出たら止める。import の行・オブジェクトの名前・JSX の属性・型の中の文字列は数えない。
 * ===・!== で比べる文字列と switch の case も数えない（構文の種類や状態の名前で、型をしぼり込むために直に書く）
 * （sonarjs の no-duplicate-string のふるまいを参考にした。コードは写していない）。
 */

type Node = ESTree.Node;

const MIN_LENGTH = 10;
const THRESHOLD = 3;

/** 数えない場所の文字列か */
function skipped(node: Node): boolean {
  const parent = node.parent;
  if (!parent) return false;
  switch (parent.type) {
    case 'ImportDeclaration':
    case 'ImportExpression':
    case 'ExportNamedDeclaration':
    case 'ExportAllDeclaration':
    case 'JSXAttribute':
    case 'TSLiteralType':
    case 'TSExternalModuleReference':
    case 'SwitchCase':
      return true;
    case 'BinaryExpression':
      return ['===', '!==', '==', '!='].includes(parent.operator);
    case 'Property':
      return parent.key === node && !parent.computed;
    case 'ExpressionStatement':
      return 'directive' in parent;
    default:
      return false;
  }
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
    /** 文字列 → 出てきた場所 */
    const found = new Map<string, Node[]>();
    return {
      Literal(node) {
        if (typeof node.value !== 'string' || node.value.length < MIN_LENGTH) return;
        if (skipped(node)) return;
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
