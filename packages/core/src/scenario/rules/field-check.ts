import type { Rule, ScenarioWithBook } from '../check.ts';
import { outcomesOf } from '../dealt.ts';

/** 場のカードの検査（#216） */
export const fieldRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'field-id-unique',
    description: '場のカード（field）の id は、そのシーンの中で重ならない',
    origin: 216,
    check: ({ scenario: s }) =>
      Object.entries(s.beats).flatMap(([beat, b]) =>
        (b.field ?? [])
          .filter((f, i, all) => all.findIndex((x) => x.id === f.id) !== i)
          .map((f) => `シーン "${beat}" の場のカードの id "${f.id}" が重なっています`),
      ),
  },
  {
    id: 'flip-exists',
    description: '裏返す場のカード（flip）は、カードを出すシーンの場のカード（field）にある',
    origin: 216,
    check: ({ scenario: s }) =>
      outcomesOf(s).flatMap(({ beat, label, outcome }) =>
        (outcome.flip ?? [])
          .filter((f) => !s.beats[beat]?.field?.some((x) => x.id === f.id))
          .map(
            (f) =>
              `シーン "${beat}" の${label}で裏返す場のカード "${f.id}" が、このシーンにありません`,
          ),
      ),
  },
];
