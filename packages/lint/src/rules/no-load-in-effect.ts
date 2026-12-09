import type { ESTree, Rule } from '@oxlint/plugins';
import { issueUrl } from '../issue.ts';

/**
 * useEffect の中で読み込まない（await・.then・.catch・.finally・fetch を書かない）。
 * きっかけ：#78。提案の一覧を useEffect と状態の分かれ道（読み込み中・失敗・成功）で書いていた。
 * 読み込みは use() と Suspense・エラーバウンダリ、送るのは useActionState に任せる（docs/decisions/0025）。
 */

type Node = ESTree.Node;

const EFFECTS = new Set(['useEffect', 'useLayoutEffect']);
const PROMISE_METHODS = new Set(['then', 'catch', 'finally']);

const nameOf = (n: Node): string | undefined => {
  if (n.type === 'Identifier') return n.name;
  if (n.type === 'MemberExpression' && n.property.type === 'Identifier') return n.property.name;
  return undefined;
};

/** node が useEffect に渡した関数（1つ目の引数）の中にあるか */
function inEffect(node: Node): boolean {
  for (let child = node, n = node.parent; n; child = n, n = n.parent) {
    if (n.type !== 'CallExpression') continue;
    const name = nameOf(n.callee);
    if (name !== undefined && EFFECTS.has(name) && n.arguments[0] === child) return true;
  }
  return false;
}

const rule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'useEffect の中で読み込まない。読み込みは use() と Suspense、送るのは useActionState で書く',
      url: issueUrl(78),
    },
    messages: {
      load: 'useEffect の中で読み込まず、use() と Suspense（送るなら useActionState）で書いてください',
    },
    schema: [],
  },
  create(context) {
    const check = (node: Node) => {
      if (inEffect(node)) context.report({ node, messageId: 'load' });
    };
    return {
      AwaitExpression: check,
      CallExpression(node) {
        const name = nameOf(node.callee);
        const promise =
          node.callee.type === 'MemberExpression' &&
          name !== undefined &&
          PROMISE_METHODS.has(name);
        if (promise || (node.callee.type === 'Identifier' && name === 'fetch')) check(node);
      },
    };
  },
} satisfies Rule;

export default rule;
