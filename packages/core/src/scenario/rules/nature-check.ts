import type { Rule, ScenarioWithBook } from '../check.ts';
import { outcomesOf } from '../dealt.ts';
import { EPITHET_WORD, NATURE_WORD, REASONS_WORD } from '../natures.ts';
import type { Outcome, Scenario } from '../types.ts';

const idsOf = (o: Outcome | undefined): string[] => (o?.keepsake ?? []).map((k) => k.id);

/** タグの付いた行動カードの、成功と失敗の結果 */
const taggedIn = (s: Scenario) =>
  Object.values(s.beats).flatMap((b) =>
    b.sceneCards.flatMap(({ card, nature, outcome }) =>
      nature
        ? [outcome, ...(outcome.roll ? [outcome.roll.failure] : [])].map((o) => ({
            name: card.name,
            nature,
            outcome: o,
          }))
        : [],
    ),
  );

export const natureRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'natures-countable',
    description:
      '性格のタグ（nature）を付けた行動カードは、成功しても失敗しても思い出のカードが残り、その id は、タグの違う結果と重ならない（思い出のカードから数えるため）',
    origin: 267,
    check: ({ scenario: s }) => {
      const tagged = taggedIn(s);
      const others = outcomesOf(s).flatMap((f) =>
        tagged.some((t) => t.outcome === f.outcome) ? [] : idsOf(f.outcome),
      );
      return tagged.flatMap(({ name, nature, outcome }) => {
        const ids = idsOf(outcome);
        if (ids.length === 0)
          return [`性格のタグが付いた「${name}」に、思い出のカードの残らない結果があります`];
        const shared = ids.filter(
          (id) =>
            others.includes(id) ||
            tagged.some((t) => t.nature !== nature && idsOf(t.outcome).includes(id)),
        );
        return shared.map(
          (id) => `「${name}」の思い出のカード "${id}" が、性格のタグの違う結果にもあります`,
        );
      });
    },
  },
  {
    id: 'nature-word-pairs',
    description: `性格で変わることば（byNature）と、文の中の ${NATURE_WORD} は、同じシーンにそろえて書く`,
    origin: 267,
    check: ({ scenario: s }) =>
      Object.entries(s.beats)
        .filter(([, b]) => b.text.some((t) => t.includes(NATURE_WORD)) !== Boolean(b.byNature))
        .map(([id]) => `シーン "${id}" に、byNature と ${NATURE_WORD} の片方しかありません`),
  },
  {
    id: 'epithet-word-pairs',
    description: `二つ名（epithets）と、文の中の ${EPITHET_WORD}・${REASONS_WORD} は、同じシーンにそろえて書く。読みあげる人（reader）は、${REASONS_WORD} のあるシーンにだけ書く`,
    origin: 378,
    check: ({ scenario: s }) =>
      Object.entries(s.beats).flatMap(([id, b]) => [
        ...[EPITHET_WORD, REASONS_WORD]
          .filter((word) => b.text.some((t) => t.includes(word)) !== Boolean(b.epithets))
          .map((word) => `シーン "${id}" に、epithets と ${word} の片方しかありません`),
        ...(b.reader && !b.text.some((t) => t.includes(REASONS_WORD))
          ? [`シーン "${id}" に reader がありますが、${REASONS_WORD} がありません`]
          : []),
      ]),
  },
];
