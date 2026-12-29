import type { Plugin } from '@oxlint/plugins';
import battleWithoutPlay from './rules/battle-without-play.ts';
import layerDirection from './rules/layer-direction.ts';
import noDuplicateString from './rules/no-duplicate-string.ts';
import noIdenticalFunctions from './rules/no-identical-functions.ts';
import noLoadInEffect from './rules/no-load-in-effect.ts';
import noRepoLiteral from './rules/no-repo-literal.ts';
import packageBoundary from './rules/package-boundary.ts';
import skipNeedsReason from './rules/skip-needs-reason.ts';

/** ルールを足すときは、meta.docs.url にきっかけの Issue を書く。検査の一覧のページ（scripts/checks/）に出る */
export const rules = {
  'no-repo-literal': noRepoLiteral,
  'layer-direction': layerDirection,
  'package-boundary': packageBoundary,
  'battle-without-play': battleWithoutPlay,
  'no-load-in-effect': noLoadInEffect,
  'no-identical-functions': noIdenticalFunctions,
  'no-duplicate-string': noDuplicateString,
  'skip-needs-reason': skipNeedsReason,
};

const plugin = { meta: { name: 'cartagraph' }, rules } satisfies Plugin;
export default plugin;
