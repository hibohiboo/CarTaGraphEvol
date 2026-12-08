import type { Ranged, Rule } from '@oxlint/plugins';
import { issueUrl } from './issue.ts';
import { dirOf, fromRoot, normalize } from './path.ts';

/**
 * モノレポの package の間の向きを守る（#66）。
 *
 *   lint ← core、lint ← web、core ← web（矢印の元を読み込める。逆は読めない）
 *
 * - lint はいちばん下で、このモノレポの package を読まない（検査の道具なので、ゲームに引きずられない）
 * - core は lint の検査を受ける（devDependencies）が、packages/core/src は外の package を読み込まない
 *   （React にも Node にも触れず、どこからでも使える）
 * - package の中から、相対パスで package の外へ出ない。package は名前（@cartagraph/…）で読む。
 *   ただし、根のデータ（data/・scenarios/）は読める
 * - 根（scripts/・tests/）は、名前で core と lint を読む
 *
 * アプリの「ルール」にも同梱されるので、node:path は使わない。
 */

interface Pkg {
  name: string;
  dir: string;
  /** 読み込める、このモノレポの package */
  uses: string[];
}

const PACKAGES: Pkg[] = [
  { name: 'lint', dir: 'packages/lint', uses: [] },
  { name: 'core', dir: 'packages/core', uses: ['lint'] },
  { name: 'web', dir: 'apps/web', uses: ['core', 'lint'] },
];
const ROOT: Pkg = { name: '根', dir: '', uses: ['core', 'lint'] };

/** 相対パスで読んでよい、根のデータ */
const SHARED = ['data/', 'scenarios/'];

const SCOPE = '@cartagraph/';
const CORE_SRC = 'packages/core/src/';

const pkgOf = (path: string): Pkg => PACKAGES.find((p) => path.startsWith(`${p.dir}/`)) ?? ROOT;

const rule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'package は lint ← core ← web の向きにだけ読み込み（lint はどれも読まない）、中核（core）のコードは外の package を読まない。package の外へは名前で読む',
      url: issueUrl(66),
    },
    messages: {
      upward: '{{from}} から {{to}} は読み込めません（読めるのは {{uses}}）',
      corePackage:
        '中核（packages/core/src）は外の package（{{name}}）を読み込みません。React や通信はアプリへ',
      escape:
        '{{from}} の外（{{to}}）を相対パスで読まず、@cartagraph/… の名前で読んでください（data/・scenarios/ は読める）',
    },
    schema: [],
  },
  create(context) {
    const self = fromRoot(context.filename, context.cwd);
    const here = pkgOf(self);
    const dir = dirOf(self);

    const check = (node: Ranged, source: string) => {
      if (!source.startsWith('.')) {
        if (self.startsWith(CORE_SRC)) {
          context.report({ node, messageId: 'corePackage', data: { name: source } });
          return;
        }
        if (!source.startsWith(SCOPE)) return;
        const to = source.slice(SCOPE.length).split('/')[0] ?? '';
        if (!here.uses.includes(to)) {
          const uses = here.uses.length > 0 ? here.uses.join('・') : 'なし';
          context.report({ node, messageId: 'upward', data: { from: here.name, to, uses } });
        }
        return;
      }
      const target = normalize(`${dir}/${source}`);
      if (SHARED.some((s) => target.startsWith(s))) return;
      if (pkgOf(target) !== here) {
        context.report({ node, messageId: 'escape', data: { from: here.name, to: target } });
      }
    };

    return {
      ImportDeclaration(node) {
        check(node, node.source.value);
      },
      ExportNamedDeclaration(node) {
        if (node.source) check(node, node.source.value);
      },
      ExportAllDeclaration(node) {
        check(node, node.source.value);
      },
      ImportExpression(node) {
        if (node.source.type === 'Literal' && typeof node.source.value === 'string') {
          check(node, node.source.value);
        }
      },
    };
  },
} satisfies Rule;

export default rule;
