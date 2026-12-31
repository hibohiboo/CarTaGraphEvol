import type { Rule, ScenarioWithBook } from '../check.ts';
import { outcomesOf } from '../dealt.ts';

const TRAILING = /^[^「」。、：]+：「[^」]*」\s*[^\s]/;

export const talkRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'speech-alone',
    description:
      '台詞（名前：「…」）の後ろに、語りを続けない。語りまで、その人が話しているように見えるので、2つの文に分ける',
    origin: 394,
    check: ({ scenario: s }) => [
      ...Object.entries(s.beats).flatMap(([id, b]) =>
        [...b.text, ...(b.situation ?? [])]
          .filter((t) => TRAILING.test(t))
          .map((t) => `シーン "${id}" の台詞の後ろに、語りが続いています：${t}`),
      ),
      ...outcomesOf(s).flatMap((f) =>
        f.outcome.text
          .filter((t) => TRAILING.test(t))
          .map((t) => `シーン "${f.beat}" の${f.label}で、台詞の後ろに語りが続いています：${t}`),
      ),
    ],
  },
];
