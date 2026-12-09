import type { ESTree, Rule } from '@oxlint/plugins';
import { issueUrl } from '../issue.ts';

/**
 * 同じファイルの中に、中身が同じ関数を2つ書かない。
 * きっかけ：#83。1つのことは1か所に書く（AGENTS.md 最重要ルール1）。ファイルをまたぐ書き写しは jscpd が見る（#82）。
 * 比べるのは引数と中身の字句の並び（空白・コメントは見ない）。中身（かっこの内側）が MIN_LINES 行に満たない短い関数は、
 * 同じになってもよいので見ない（sonarjs の no-identical-functions のふるまいを参考にした。コードは写していない）。
 */

type Fn = ESTree.Function | ESTree.ArrowFunctionExpression;

const MIN_LINES = 3;

const rule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: '同じファイルの中に、中身が同じ関数を2つ書かない（中身が3行以上の関数）',
      url: issueUrl(83),
    },
    messages: {
      identical: '{{line}} 行目の関数と中身が同じです。1つにまとめてください',
    },
    schema: [],
  },
  create(context) {
    const { sourceCode } = context;
    /** 字句の並び → はじめに出てきた関数の行 */
    const seen = new Map<string, number>();

    const check = (fn: Fn) => {
      if (fn.body?.type !== 'BlockStatement') return;
      const first = fn.body.body.at(0);
      const last = fn.body.body.at(-1);
      if (!first || !last) return;
      const lines = sourceCode.getLoc(last).end.line - sourceCode.getLoc(first).start.line + 1;
      if (lines < MIN_LINES) return;
      const key = [...fn.params, fn.body]
        .map((n) =>
          sourceCode
            .getTokens(n)
            .map((t) => t.value)
            .join(' '),
        )
        .join(' | ');
      const line = seen.get(key);
      if (line === undefined) {
        seen.set(key, sourceCode.getLoc(fn).start.line);
        return;
      }
      context.report({ node: fn, messageId: 'identical', data: { line: String(line) } });
    };

    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
} satisfies Rule;

export default rule;
