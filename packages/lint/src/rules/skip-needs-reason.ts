import type { ESTree, Rule } from '@oxlint/plugins';
import { issueUrl } from '../issue.ts';

/**
 * テストを飛ばす（it.skip・test.skip・describe.skip。条件しだいで飛ばす .skipIf・.runIf も。#159）のは、敵対的テスト（*.adversarial.test.ts）で、
 * 人が見て「過剰なので直さない」と決めたときだけ。すぐ上の行のコメントに「見送り（#Issue番号）」を書く。
 * きっかけ：#155。消してしまうと、次のふりかえりで同じテストがまた書かれる。見送ったことを残して、再び出てこないようにする。
 * 通常のテストは、落ちるならマージできない決まりなので、飛ばさない。
 */

type Node = ESTree.Node;

const TESTS = new Set(['it', 'test', 'describe']);
/** 飛ばす書き方。skipIf・runIf は it.skipIf(条件)('名前', …) の形で、条件しだいで飛ばす */
const SKIPS = new Set(['skip', 'skipIf', 'runIf']);
const REASON = /見送り（#\d+）/;

/** it.skip・test.skip・describe.skip（と .skipIf・.runIf）の呼び出しか */
const isSkip = (n: ESTree.CallExpression): boolean =>
  n.callee.type === 'MemberExpression' &&
  n.callee.object.type === 'Identifier' &&
  TESTS.has(n.callee.object.name) &&
  n.callee.property.type === 'Identifier' &&
  SKIPS.has(n.callee.property.name);

/** その行のすぐ上に続くコメントの行（// で始まる行）に、見送りの理由があるか */
function hasReason(lines: string[], line: number): boolean {
  for (let i = line - 2; i >= 0; i--) {
    const text = lines[i]?.trim() ?? '';
    if (!text.startsWith('//')) return false;
    if (REASON.test(text)) return true;
  }
  return false;
}

const rule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'テストを飛ばすのは、見送った敵対的テストだけ。すぐ上のコメントに「見送り（#Issue番号）」を書く',
      url: issueUrl(155),
    },
    messages: {
      normal:
        '通常のテストは飛ばさないでください。過剰なテストなら消し、見送るなら敵対的テスト（*.adversarial.test.ts）にしてください',
      reason: 'すぐ上の行のコメントに「見送り（#Issue番号）」と、見送った理由を書いてください',
    },
    schema: [],
  },
  create(context) {
    const adversarial = context.filename.endsWith('.adversarial.test.ts');
    const lines = context.sourceCode.text.split('\n');
    return {
      CallExpression(node) {
        if (!isSkip(node)) return;
        const at: Node = node;
        if (!adversarial) context.report({ node: at, messageId: 'normal' });
        else if (!hasReason(lines, context.sourceCode.getLoc(at).start.line)) {
          context.report({ node: at, messageId: 'reason' });
        }
      },
    };
  },
} satisfies Rule;

export default rule;
