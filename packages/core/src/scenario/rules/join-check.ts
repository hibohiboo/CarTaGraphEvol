import { normalizeName } from '../../card/character.ts';
import type { Adventurer, CharacterBook } from '../../card/types.ts';
import type { Rule, ScenarioWithBook } from '../check.ts';

const minMax = (ns: number[]): [number, number] => [Math.min(...ns), Math.max(...ns)];

/** 生まれのカードは、生まれから足されるので数えない（#159） */
function rangesOf(book: CharacterBook) {
  return {
    hp: minMax(book.jobs.map((j) => j.hp)),
    mp: minMax(book.jobs.map((j) => j.mp)),
    speed: minMax(book.jobs.map((j) => j.speed)),
    cards: minMax(book.jobs.map((j) => j.cards.length)),
  };
}

const rangeText = ([lo, hi]: [number, number]) => `${String(lo)}〜${String(hi)}`;

const outside = (n: number, [lo, hi]: [number, number]) => n < lo || n > hi;

function adventurerProblems(book: CharacterBook, who: string, a: Adventurer): string[] {
  const r = rangesOf(book);
  const values = [
    ['HP', a.hp, r.hp],
    ['MP', a.mp, r.mp],
    ['速さ', a.speed, r.speed],
    ['職業に当たるカードの枚数', a.cards.length, r.cards],
  ] as const;
  const origin = book.origins.some((o) => o.id === a.origin)
    ? []
    : [`${who}の生まれ "${a.origin}" が元データにありません`];
  return [
    ...origin,
    ...values
      .filter(([, n, wide]) => outside(n, wide))
      .map(([label, n, wide]) => `${who}の${label} ${String(n)} が、${rangeText(wide)} の外です`),
    ...a.cards
      .filter((id) => !book.cards[id] || book.common.includes(id))
      .map((id) => `${who}のカード "${id}" は、元データに無いか、共通のカードです`),
    ...a.acts
      .filter((id) => !book.acts[id])
      .map((id) => `${who}の技 "${id}" が元データにありません`),
    ...(a.equips ?? [])
      .filter((id) => !book.equips?.[id])
      .map((id) => `${who}の装備 "${id}" が元データにありません`),
  ];
}

export const joinRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'join-at-end',
    description:
      '酒場に登録する仲間（join）は結末のシーンにだけ書き、冒険者の値（adventurer）を持つ仲間を指す',
    origin: 147,
    check: ({ scenario: s }) =>
      Object.entries(s.beats).flatMap(([id, b]) => [
        ...(b.join && !b.end ? [`結末でないシーン "${id}" に join があります`] : []),
        ...(b.join ?? [])
          .filter((c) => !s.companions?.[c]?.adventurer)
          .map((c) => `シーン "${id}" の join の "${c}" は、冒険者の値を持つ仲間ではありません`),
      ]),
  },
  {
    id: 'adventurer-like',
    description:
      '酒場に登録できる仲間は、ふつうに作る冒険者の条件を満たす：名前は1〜10文字、生まれは元データにあり、HP・MP・速さは職業の幅の中、職業に当たるカードは職業のカードと同じ枚数で、カード・技・装備は元データにある（#159）',
    origin: 147,
    check: ({ scenario: s, book }) =>
      Object.entries(s.companions ?? {}).flatMap(([id, c]) => {
        if (!c.adventurer) return [];
        const who = `仲間 "${id}"`;
        const name =
          normalizeName(c.name) === c.name ? [] : [`${who}の名前が1〜10文字ではありません`];
        return [...name, ...adventurerProblems(book, who, c.adventurer)];
      }),
  },
];
