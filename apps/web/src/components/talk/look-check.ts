import { SPEECH } from '@cartagraph/core/scenario/rules/talk-check.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import type { TalkFace } from './faces.ts';

const textsIn = (v: unknown): string[] => {
  if (typeof v === 'string') return [v];
  return v && typeof v === 'object' ? Object.values(v).flatMap(textsIn) : [];
};

/** その人に無い表情を書いた台詞を知らせる（#396）。絵はアプリにあるので、core の検査とは別に見る */
export const lookProblems = (
  scenario: Pick<Scenario, 'beats'>,
  faces: Partial<Record<string, TalkFace>>,
): string[] =>
  textsIn(scenario.beats).flatMap((text) => {
    const [, who = '', look] = SPEECH.exec(text) ?? [];
    const looks = faces[who]?.looks ?? {};
    if (!look || looks[look]) return [];
    const usable = Object.keys(looks).join('・') || 'なし';
    return [`${who}に、表情「${look}」の絵がありません（使える表情：${usable}）：${text}`];
  });
