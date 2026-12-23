import type { Rule, ScenarioWithBook } from './check.ts';
import { featuresIn } from './dealt.ts';

/** シナリオの特徴（#161）の検査 */
export const featureRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'features-exist',
    description:
      '結果に書く特徴と、結末で選べる札（growth）は、id なら共通の特徴（features）にあり、札ならシナリオだけの特徴で、id がほかの札と重ならない',
    origin: 161,
    check: ({ scenario: s, book }) =>
      featuresIn(s).flatMap((f) => {
        if (typeof f === 'string') {
          return book.features?.[f] ? [] : [`特徴 "${f}" が、共通の特徴にありません`];
        }
        return book.features?.[f.id] || book.cards[f.id]
          ? [`シナリオだけの特徴「${f.name}」の id "${f.id}" が、ほかの札と重なっています`]
          : [];
      }),
  },
];
