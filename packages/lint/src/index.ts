import type { Plugin } from '@oxlint/plugins';
import layerDirection from './layer-direction.ts';
import noDuplicateString from './no-duplicate-string.ts';
import noIdenticalFunctions from './no-identical-functions.ts';
import noLoadInEffect from './no-load-in-effect.ts';
import noRepoLiteral from './no-repo-literal.ts';
import packageBoundary from './package-boundary.ts';

/**
 * このプロジェクト専用のリントのルール（oxlint の JS プラグイン。書き方は ESLint と同じ）。
 * ルールを足すときは meta.docs.url にきっかけの Issue を書く。一覧はアプリの「ルール」に出る。
 * 型だけを読み込み、アプリにも同梱できるようにしている。
 */
export const rules = {
  'no-repo-literal': noRepoLiteral,
  'layer-direction': layerDirection,
  'package-boundary': packageBoundary,
  'no-load-in-effect': noLoadInEffect,
  'no-identical-functions': noIdenticalFunctions,
  'no-duplicate-string': noDuplicateString,
};

const plugin = { meta: { name: 'cartagraph' }, rules } satisfies Plugin;
export default plugin;
