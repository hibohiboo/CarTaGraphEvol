import type { ESLint } from 'eslint';
import noRepoLiteral from './no-repo-literal.ts';

/**
 * このプロジェクト専用の ESLint ルール。
 * ルールを足すときは meta.docs.url にきっかけの Issue を書く。一覧はアプリの「ルール」に出る。
 */
export const rules = {
  'no-repo-literal': noRepoLiteral,
};

const plugin: ESLint.Plugin = { meta: { name: 'cartagraph' }, rules };
export default plugin;
