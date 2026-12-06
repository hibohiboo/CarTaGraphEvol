import type { CharacterBook } from '../card/types.ts';
import type { Outcome, Scenario } from './types.ts';

export interface Problem {
  rule: string;
  message: string;
}

export interface Rule<T> {
  id: string;
  /** 何を守るか */
  description: string;
  /** なぜ生まれたか（Issue 番号） */
  origin: number;
  check: (target: T) => string[];
}

/** シナリオと、キャラクターの元データを合わせて見る */
export interface ScenarioWithBook {
  scenario: Scenario;
  book: CharacterBook;
}

/** 場面ごとの、札を出した結果をすべて並べる */
function outcomesOf(s: Scenario): { beat: string; label: string; outcome: Outcome }[] {
  return Object.entries(s.beats).flatMap(([beat, b]) => [
    ...b.sceneCards.map((c) => ({ beat, label: `場面の札「${c.card.name}」`, outcome: c.outcome })),
    ...Object.entries(b.byCard).map(([id, outcome]) => ({ beat, label: `札 ${id}`, outcome })),
    ...Object.entries(b.byKind).map(([k, outcome]) => ({ beat, label: `系統 ${k}`, outcome })),
    ...(b.otherwise ? [{ beat, label: 'otherwise', outcome: b.otherwise }] : []),
  ]);
}

/**
 * シナリオの検査。ルールを足すときは、出どころの Issue 番号を必ず書く。
 * 一覧はアプリの「ルール」に出る（ここが正）。
 */
export const scenarioRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'start-exists',
    description: '始まりの場面が、場面の中にある',
    origin: 1,
    check: ({ scenario: s }) =>
      s.beats[s.start] ? [] : [`始まりの場面 "${s.start}" がありません`],
  },
  {
    id: 'target-exists',
    description: '札を出した結果の行き先の場面がある',
    origin: 1,
    check: ({ scenario: s }) =>
      outcomesOf(s)
        .filter((o) => o.outcome.to !== undefined && !s.beats[o.outcome.to])
        .map((o) => `場面 "${o.beat}" の${o.label}の行き先 "${String(o.outcome.to)}" がありません`),
  },
  {
    id: 'reachable',
    description: 'どの場面も、始まりからたどり着ける',
    origin: 1,
    check: ({ scenario: s }) => {
      const next = new Map<string, string[]>();
      for (const o of outcomesOf(s)) {
        if (o.outcome.to !== undefined)
          next.set(o.beat, [...(next.get(o.beat) ?? []), o.outcome.to]);
      }
      const seen = new Set<string>();
      const queue = [s.start];
      for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
        if (seen.has(id)) continue;
        seen.add(id);
        queue.push(...(next.get(id) ?? []));
      }
      return Object.keys(s.beats)
        .filter((id) => !seen.has(id))
        .map((id) => `場面 "${id}" に、始まりからたどり着けません`);
    },
  },
  {
    id: 'can-advance',
    description: '結末でない場面には、だれでも出せて先へ進める場面の札がある（行き詰まらない）',
    origin: 7,
    check: ({ scenario: s }) =>
      Object.entries(s.beats)
        .filter(
          ([id, b]) =>
            !b.end && !b.sceneCards.some((c) => c.outcome.to !== undefined && c.outcome.to !== id),
        )
        .map(([id]) => `場面 "${id}" に、先へ進める場面の札がありません`),
  },
  {
    id: 'end-has-no-cards',
    description: '結末の場面には、札も応えも無い',
    origin: 7,
    check: ({ scenario: s }) =>
      Object.entries(s.beats)
        .filter(
          ([, b]) =>
            b.end === true &&
            (b.sceneCards.length > 0 ||
              Object.keys(b.byCard).length > 0 ||
              Object.keys(b.byKind).length > 0 ||
              b.otherwise !== undefined),
        )
        .map(([id]) => `結末の場面 "${id}" に、札か応えがあります`),
  },
  {
    id: 'known-cards',
    description: '場面が応える札は、キャラクターが持ちうる札である',
    origin: 7,
    check: ({ scenario: s, book }) =>
      Object.entries(s.beats).flatMap(([id, b]) =>
        Object.keys(b.byCard)
          .filter((card) => !book.cards[card])
          .map((card) => `場面 "${id}" が応える札 "${card}" は、キャラクターの札にありません`),
      ),
  },
  {
    id: 'has-source',
    description: "札を出した結果の出どころは 'seed' か、提案の Issue 番号（1以上の整数）",
    origin: 1,
    check: ({ scenario: s }) =>
      outcomesOf(s)
        .filter(
          (o) =>
            o.outcome.from !== 'seed' && !(Number.isInteger(o.outcome.from) && o.outcome.from >= 1),
        )
        .map(
          (o) =>
            `場面 "${o.beat}" の${o.label}の出どころ ${String(o.outcome.from)} が、Issue 番号になっていません`,
        ),
  },
];

/** キャラクターの元データの検査 */
export const bookRules: Rule<CharacterBook>[] = [
  {
    id: 'card-id-matches',
    description: '札の id は、置き場所のキーと同じ',
    origin: 7,
    check: (book) =>
      Object.entries(book.cards)
        .filter(([key, c]) => key !== c.id)
        .map(([key, c]) => `札 "${key}" の id が "${c.id}" になっています`),
  },
  {
    id: 'trait-cards-exist',
    description: '生まれ・得意・共通の札は、札の一覧にある',
    origin: 7,
    check: (book) =>
      [
        ...book.origins.flatMap((t) => t.cards.map((c) => ({ where: `生まれ「${t.name}」`, c }))),
        ...book.fortes.flatMap((t) => t.cards.map((c) => ({ where: `得意「${t.name}」`, c }))),
        ...book.common.map((c) => ({ where: '共通', c })),
      ]
        .filter(({ c }) => !book.cards[c])
        .map(({ where, c }) => `${where}の札 "${c}" が、札の一覧にありません`),
  },
];

function run<T>(rules: Rule<T>[], target: T): Problem[] {
  return rules.flatMap((r) => r.check(target).map((message) => ({ rule: r.id, message })));
}

export const checkScenario = (scenario: Scenario, book: CharacterBook): Problem[] =>
  run(scenarioRules, { scenario, book });

export const checkBook = (book: CharacterBook): Problem[] => run(bookRules, book);
