import { BATTLE_HASH } from '@cartagraph/core/scenario/try/battle-only.ts';
import { tryableIn, tryHash } from '@cartagraph/core/scenario/facts.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';

/** CI が、前のコメントを見つけて書き換えるための印 */
const MARK = '<!-- cartagraph-preview -->';

export function previewNote(scenarios: Scenario[], url: string, sha: string): string {
  const links = tryableIn(scenarios).map((s) => `- [${s.title}](${url}/${tryHash(s.id)})`);
  return [
    MARK,
    `**プレビュー**：${url}`,
    '',
    '1つの話だけを、すぐ遊ぶ（名簿や冒険の記憶には残らない）：',
    '',
    ...links,
    '',
    `戦闘だけを試す：${url}/${BATTLE_HASH}`,
    '',
    `コミット ${sha.slice(0, 7)} のビルド。冒険者証やトークンは、main（GitHub Pages）とは別に残ります。`,
  ].join('\n');
}
