import type { Ranged, Rule } from '@oxlint/plugins';
import { issueUrl } from '../issue.ts';
import { dirOf, fromRoot, normalize } from '../path.ts';

/**
 * モノレポの package の間の向きを守る（#66）。
 *
 *   lint ← schema ← core ← web（矢印の先を読む。web は lint と schema も読む）
 *
 * - lint はいちばん下で、このモノレポの package を読まない（検査の道具なので、ゲームに引きずられない）
 * - schema は JSON の形の正（zod、#70）。どの package も lint の検査を受ける（devDependencies）
 * - packages/core/src は、動くときに外の package を読み込まない（React にも Node にも zod にも触れず、どこからでも使える）。
 *   形は schema から型だけを読む（import type、#70）
 * - package の中から、相対パスで package の外へ出ない。package は名前（@cartagraph/…）で読む。
 *   ただし、ルートのデータ（data/・scenarios/）は読める
 * - ルート（scripts/・tests/）は、名前で core・schema・lint を読む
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
  { name: 'schema', dir: 'packages/schema', uses: ['lint'] },
  { name: 'core', dir: 'packages/core', uses: ['lint', 'schema'] },
  { name: 'web', dir: 'apps/web', uses: ['core', 'schema', 'lint'] },
];
const ROOT: Pkg = { name: 'ルート', dir: '', uses: ['core', 'schema', 'lint'] };

/** 中核のコードが、型だけを読める package */
const CORE_TYPES = `@cartagraph/schema/`;

/** 相対パスで読んでよい、ルートのデータ */
const SHARED = ['data/', 'scenarios/'];

const SCOPE = '@cartagraph/';
const CORE_SRC = 'packages/core/src/';

const pkgOf = (path: string): Pkg => PACKAGES.find((p) => path.startsWith(`${p.dir}/`)) ?? ROOT;

const rule = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'package は lint ← schema ← core ← web の向きにだけ読み込み（lint はどれも読まない）、中核（core）のコードは動くときに外の package を読まない（schema からは型だけ）。package の外へは名前で読む',
      url: issueUrl(66),
    },
    messages: {
      upward: '{{from}} から {{to}} は読み込めません（読めるのは {{uses}}）',
      corePackage:
        '中核（packages/core/src）は外の package（{{name}}）を読み込みません。React や通信はアプリへ',
      coreTypeOnly:
        '中核（packages/core/src）は schema から型だけを読みます。import type で読んでください（{{name}}）',
      escape:
        '{{from}} の外（{{to}}）を相対パスで読まず、@cartagraph/… の名前で読んでください（data/・scenarios/ は読める）',
    },
    schema: [],
  },
  create(context) {
    const self = fromRoot(context.filename, context.cwd);
    const here = pkgOf(self);
    const dir = dirOf(self);

    /** 中核（packages/core/src）のコードは、schema から型だけを読める */
    const checkCore = (node: Ranged, source: string, typeOnly: boolean) => {
      if (!source.startsWith(CORE_TYPES)) {
        context.report({ node, messageId: 'corePackage', data: { name: source } });
      } else if (!typeOnly) {
        context.report({ node, messageId: 'coreTypeOnly', data: { name: source } });
      }
    };

    /** このモノレポの package は、決まった向きにだけ読む */
    const checkPackage = (node: Ranged, source: string) => {
      if (!source.startsWith(SCOPE)) return;
      const to = source.slice(SCOPE.length).split('/')[0] ?? '';
      if (here.uses.includes(to)) return;
      const uses = here.uses.length > 0 ? here.uses.join('・') : 'なし';
      context.report({ node, messageId: 'upward', data: { from: here.name, to, uses } });
    };

    /** 相対パスで package の外へ出ない（ルートのデータは読める） */
    const checkRelative = (node: Ranged, source: string) => {
      const target = normalize(`${dir}/${source}`);
      if (SHARED.some((s) => target.startsWith(s))) return;
      if (pkgOf(target) !== here) {
        context.report({ node, messageId: 'escape', data: { from: here.name, to: target } });
      }
    };

    const check = (node: Ranged, source: string, typeOnly: boolean) => {
      if (source.startsWith('.')) checkRelative(node, source);
      else if (self.startsWith(CORE_SRC)) checkCore(node, source, typeOnly);
      else checkPackage(node, source);
    };

    return {
      ImportDeclaration(node) {
        const typeOnly =
          node.importKind === 'type' ||
          (node.specifiers.length > 0 &&
            node.specifiers.every((s) => s.type === 'ImportSpecifier' && s.importKind === 'type'));
        check(node, node.source.value, typeOnly);
      },
      ExportNamedDeclaration(node) {
        const typeOnly =
          node.exportKind === 'type' ||
          (node.specifiers.length > 0 && node.specifiers.every((s) => s.exportKind === 'type'));
        if (node.source) check(node, node.source.value, typeOnly);
      },
      ExportAllDeclaration(node) {
        check(node, node.source.value, node.exportKind === 'type');
      },
      ImportExpression(node) {
        if (node.source.type === 'Literal' && typeof node.source.value === 'string') {
          check(node, node.source.value, false);
        }
      },
    };
  },
} satisfies Rule;

export default rule;
