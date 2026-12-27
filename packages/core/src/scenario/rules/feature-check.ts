import type { Rule, ScenarioWithBook } from '../check.ts';
import { featuresIn, keepsakesIn } from '../dealt.ts';

/** シナリオの特徴（#161）の検査 */
export const featureRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'features-exist',
    description:
      '結果・戦闘の終わり方・仲間の行動に書く特徴は、id なら共通の特徴（features）にあり、カードならシナリオだけの特徴で、id がほかのカードと重ならない',
    origin: 161,
    check: ({ scenario: s, book }) =>
      featuresIn(s).flatMap((f) => {
        if (typeof f === 'string') {
          return book.features?.[f] ? [] : [`特徴 "${f}" が、共通の特徴にありません`];
        }
        return book.features?.[f.id] || book.cards[f.id]
          ? [`シナリオだけの特徴「${f.name}」の id "${f.id}" が、ほかのカードと重なっています`]
          : [];
      }),
  },
  {
    id: 'keepsakes-distinct',
    description:
      '思い出のカード（#222）は、id が同じなら名前と文も同じで、id がほかのカードと重ならない',
    origin: 222,
    check: ({ scenario: s, book }) => {
      const cards = keepsakesIn(s);
      const own = featuresIn(s).flatMap((f) => (typeof f === 'string' ? [] : [f.id]));
      const taken = new Set([
        ...Object.keys(book.cards),
        ...Object.keys(book.features ?? {}),
        ...own,
      ]);
      return cards.flatMap((c) => {
        const first = cards.find((x) => x.id === c.id) ?? c;
        if (taken.has(c.id))
          return [`思い出のカード「${c.name}」の id "${c.id}" が、ほかのカードと重なっています`];
        return first.name === c.name && first.text === c.text
          ? []
          : [`思い出のカード「${first.name}」と「${c.name}」の id が、同じ "${c.id}" です`];
      });
    },
  },
];
