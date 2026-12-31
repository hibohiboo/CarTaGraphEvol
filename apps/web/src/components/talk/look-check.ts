import { SPEECH } from '@cartagraph/core/scenario/rules/talk-check.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { isSymbol, MARK_NAMES } from '../mark/marks.ts';
import type { TalkFace } from './faces.ts';

const textsIn = (v: unknown): string[] => {
  if (typeof v === 'string') return [v];
  return v && typeof v === 'object' ? Object.values(v).flatMap(textsIn) : [];
};

type Faces = Partial<Record<string, TalkFace>>;

function lookProblem(who: string, look: string, faces: Faces): string | undefined {
  const looks = Object.keys(faces[who]?.looks ?? {});
  if (looks.includes(look)) return undefined;
  const usable = looks.join('・') || 'なし';
  return `${who}に、表情「${look}」の絵がありません（使える表情：${usable}）`;
}

const markProblem = (mark: string): string | undefined =>
  MARK_NAMES.includes(mark) || isSymbol(mark)
    ? undefined
    : `感情マーク「${mark}」はありません（使えるマーク：${MARK_NAMES.join('・')}。記号と絵文字は2文字まで）`;

/** その人に無い表情（#396）と、無い感情マーク（#401）を書いた台詞を知らせる。絵はアプリにあるので、core の検査とは別に見る */
export const lookProblems = (scenario: Pick<Scenario, 'beats'>, faces: Faces): string[] =>
  textsIn(scenario.beats).flatMap((text) => {
    const [, who = '', look, mark] = SPEECH.exec(text) ?? [];
    return [look && lookProblem(who, look, faces), mark && markProblem(mark)].flatMap((found) =>
      found ? [`${found}：${text}`] : [],
    );
  });
