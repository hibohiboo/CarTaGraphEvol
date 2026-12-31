import type { Rule, ScenarioWithBook } from '../check.ts';
import { outcomesOf } from '../dealt.ts';

/** 画面も、この形の文だけを、その人の台詞として見せる。（）は表情の絵、［］は感情マーク */
export const SPEECH =
  /^([^「」。、：（）()［］[\]\s]{1,12})(?:（([^「」。、：（）［］]+)）)?(?:［([^「」。、：（）［］]+)］)?：「([^」]*)」$/;

/** 台詞のつもりで書いたのに、語りとして出てしまう文 */
const isBroken = (t: string): boolean => /^[^「『。]+[：:]\s*[「『]/.test(t) && !SPEECH.test(t);

export const talkRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'speech-alone',
    description:
      '台詞は「名前：「…」」の形で、1つの文に書く（名前のすぐ後ろに、（表情）と［感情マーク］を、この順で付けられる。名前は12文字までで、空白やほかの括弧を入れない。中にかぎ括弧を重ねない）。後ろに語りを続けず、別の文に分ける。形が違うと、GM の語りとして出る',
    origin: 394,
    check: ({ scenario: s }) => [
      ...Object.entries(s.beats).flatMap(([id, b]) =>
        [...b.text, ...(b.situation ?? [])]
          .filter((t) => isBroken(t))
          .map((t) => `シーン "${id}" に、台詞の形に合わない文があります：${t}`),
      ),
      ...outcomesOf(s).flatMap((f) =>
        f.outcome.text
          .filter((t) => isBroken(t))
          .map((t) => `シーン "${f.beat}" の${f.label}に、台詞の形に合わない文があります：${t}`),
      ),
    ],
  },
];
