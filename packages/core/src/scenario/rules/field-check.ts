import type { Rule, ScenarioWithBook } from '../check.ts';
import { outcomesOf } from '../dealt.ts';

/** 場の札の検査（#216） */
export const fieldRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'field-id-unique',
    description: '場の札（field）の id は、その場面の中で重ならない',
    origin: 216,
    check: ({ scenario: s }) =>
      Object.entries(s.beats).flatMap(([beat, b]) =>
        (b.field ?? [])
          .filter((f, i, all) => all.findIndex((x) => x.id === f.id) !== i)
          .map((f) => `場面 "${beat}" の場の札の id "${f.id}" が重なっています`),
      ),
  },
  {
    id: 'flip-exists',
    description: '裏返す場の札（flip）は、札を出す場面の場の札（field）にある',
    origin: 216,
    check: ({ scenario: s }) =>
      outcomesOf(s).flatMap(({ beat, label, outcome }) =>
        (outcome.flip ?? [])
          .filter((f) => !s.beats[beat]?.field?.some((x) => x.id === f.id))
          .map((f) => `場面 "${beat}" の${label}で裏返す場の札 "${f.id}" が、この場面にありません`),
      ),
  },
];
