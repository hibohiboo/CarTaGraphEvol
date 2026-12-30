import type { Rule } from '../check.ts';
import { keepsakesIn } from '../dealt.ts';
import type { Scenario } from '../types.ts';

/** 続きものの、前の話をすべて並べる */
function before(all: Scenario[], s: Scenario, seen: Scenario[] = []): Scenario[] {
  const prev = all.find((x) => x.id === s.follows);
  return prev && !seen.includes(prev) ? before(all, prev, [...seen, prev]) : seen;
}

/** シナリオを1つずつ見るのでは分からない決まり */
export const storyRules: Rule<Scenario[]>[] = [
  {
    id: 'when-kept-exists',
    description:
      'カードが出てくる条件（when）の kept に書くのは、前の話（follows をたどった話）で見つかる思い出のカードである',
    origin: 378,
    check: (all) =>
      all.flatMap((s) => {
        const found = new Set(before(all, s).flatMap((x) => keepsakesIn(x).map((k) => k.id)));
        return Object.values(s.beats).flatMap((b) =>
          b.sceneCards.flatMap((c) =>
            (c.when?.kept ?? [])
              .filter((id) => !found.has(id))
              .map(
                (id) =>
                  `「${s.title}」のカード「${c.card.name}」の when の kept "${id}" は、前の話で見つかりません`,
              ),
          ),
        );
      }),
  },
];
