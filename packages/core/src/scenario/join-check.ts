import { normalizeName } from '../card/character.ts';
import type { Adventurer, CharacterBook } from '../card/types.ts';
import type { Rule, ScenarioWithBook } from './check.ts';

/** 並びの数のいちばん小さいものと大きいもの */
const span = (ns: number[]): [number, number] => [Math.min(...ns), Math.max(...ns)];

/** ふつうに作る冒険者の値の幅：職業の HP・MP・速さと、生まれと職業の札を合わせた枚数 */
function rangesOf(book: CharacterBook) {
  const origins = span(book.origins.map((o) => o.cards.length));
  const jobs = span(book.jobs.map((j) => j.cards.length));
  return {
    hp: span(book.jobs.map((j) => j.hp)),
    mp: span(book.jobs.map((j) => j.mp)),
    speed: span(book.jobs.map((j) => j.speed)),
    cards: [origins[0] + jobs[0], origins[1] + jobs[1]] as [number, number],
  };
}

const rangeText = ([lo, hi]: [number, number]) => `${String(lo)}〜${String(hi)}`;

const outside = (n: number, [lo, hi]: [number, number]) => n < lo || n > hi;

/** 冒険者の値が、ふつうに作る冒険者と釣り合わないところ */
function adventurerProblems(book: CharacterBook, who: string, a: Adventurer): string[] {
  const r = rangesOf(book);
  const values = [
    ['HP', a.hp, r.hp],
    ['MP', a.mp, r.mp],
    ['速さ', a.speed, r.speed],
    ['手札の札の枚数', a.cards.length, r.cards],
  ] as const;
  return [
    ...values
      .filter(([, n, wide]) => outside(n, wide))
      .map(([label, n, wide]) => `${who}の${label} ${String(n)} が、${rangeText(wide)} の外です`),
    ...a.cards
      .filter((id) => !book.cards[id] || book.common.includes(id))
      .map((id) => `${who}の札 "${id}" は、元データに無いか、共通の札です`),
    ...a.acts
      .filter((id) => !book.acts[id])
      .map((id) => `${who}の技 "${id}" が元データにありません`),
    ...(a.equips ?? [])
      .filter((id) => !book.equips?.[id])
      .map((id) => `${who}の装備 "${id}" が元データにありません`),
  ];
}

/** 酒場に登録する仲間の検査（#147）。シナリオの検査（check.ts の scenarioRules）に並ぶ */
export const joinRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'join-at-end',
    description:
      '酒場に登録する仲間（join）は結末の場面にだけ書き、冒険者の値（adventurer）を持つ仲間を指す',
    origin: 147,
    check: ({ scenario: s }) =>
      Object.entries(s.beats).flatMap(([id, b]) => [
        ...(b.join && !b.end ? [`結末でない場面 "${id}" に join があります`] : []),
        ...(b.join ?? [])
          .filter((c) => !s.companions?.[c]?.adventurer)
          .map((c) => `場面 "${id}" の join の "${c}" は、冒険者の値を持つ仲間ではありません`),
      ]),
  },
  {
    id: 'adventurer-like',
    description:
      '酒場に登録できる仲間は、ふつうに作る冒険者の条件を満たす：名前は1〜10文字、HP・MP・速さは職業の幅の中、手札は生まれと職業を合わせた枚数で、札・技・装備は元データにある',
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
