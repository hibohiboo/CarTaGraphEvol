import type { Plugin } from '@oxlint/plugins';
import noRepoLiteral from './no-repo-literal.ts';

/**
 * このプロジェクト専用のリントのルール（oxlint の JS プラグイン。書き方は ESLint と同じ）。
 * ルールを足すときは meta.docs.url にきっかけの Issue を書く。一覧はアプリの「ルール」に出る。
 * 型だけを読み込み、アプリにも同梱できるようにしている。
 */
export const rules = {
  'no-repo-literal': noRepoLiteral,
};

const plugin = { meta: { name: 'cartagraph' }, rules } satisfies Plugin;
export default plugin;
