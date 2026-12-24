import { normalizeName } from '../card/character.ts';
import { partProblems } from '../game/gear.ts';
import { partyProblems } from '../game/party.ts';
import type { CharacterBook } from '../card/types.ts';
import { battleRules, battleTargets } from './rules/battle-check.ts';
import { deadlyRules, limitTargets } from './rules/deadly-check.ts';
import { dealtIn, featuresIn } from './dealt.ts';
import { endingRules } from './rules/ending-check.ts';
import { featureRules } from './rules/feature-check.ts';
import { joinRules } from './rules/join-check.ts';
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

export type Found = { beat: string; label: string; outcome: Outcome };

/** 場面ごとの、札を出した結果をすべて並べる。判定に失敗したときの結果も入れる（#42） */
export function outcomesOf(s: Scenario): Found[] {
  const withFailure = (f: Found): Found[] =>
    f.outcome.roll
      ? [f, { ...f, label: `${f.label}（判定に失敗）`, outcome: f.outcome.roll.failure }]
      : [f];
  return Object.entries(s.beats).flatMap(([beat, b]) =>
    [
      ...b.sceneCards.map((c) => ({
        beat,
        label: `場面の札「${c.card.name}」`,
        outcome: c.outcome,
      })),
      ...Object.entries(b.byCard).map(([id, outcome]) => ({ beat, label: `札 ${id}`, outcome })),
      ...Object.entries(b.byKind).map(([k, outcome]) => ({ beat, label: `系統 ${k}`, outcome })),
    ].flatMap(withFailure),
  );
}

/** 場面から行ける場面：結果の行き先と、ダメージを受ける結果があれば倒れたときの行き先（#42）、戦闘の勝敗の行き先（#102） */
function edgesOf(s: Scenario): Map<string, string[]> {
  const next = new Map<string, string[]>();
  const add = (from: string, to: string) => next.set(from, [...(next.get(from) ?? []), to]);
  for (const o of outcomesOf(s)) {
    if (o.outcome.to !== undefined) add(o.beat, o.outcome.to);
    if ((o.outcome.hurt ?? 0) > 0) for (const to of limitTargets(s)) add(o.beat, to);
  }
  for (const { beat, to } of battleTargets(s)) add(beat, to);
  return next;
}

/** 進める結果：行き先が別の場面。判定があれば、失敗しても別の場面へ行くか、傷を負う */
const advances = (o: Outcome, here: string): boolean => {
  const moves = (x: Outcome) => x.to !== undefined && x.to !== here;
  return moves(o) && (!o.roll || moves(o.roll.failure) || (o.roll.failure.hurt ?? 0) > 0);
};

/** とどまる結果：行き先が無いか、同じ場面 */
const stays = (o: Outcome | undefined, here: string): boolean =>
  o !== undefined && (o.to === undefined || o.to === here);

/**
 * シナリオの検査。ルールを足すときは、出どころの Issue 番号を必ず書く。
 * 一覧は、ビルドで書き出す検査の一覧のページ（scripts/checks/、#167）に出る（ここが正）。
 */
export const scenarioRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'scenario-equip-has-part',
    description:
      'シナリオで手に入る装備の札には、部位のタグ（片手・両手・頭・体）がちょうど1つある',
    origin: 111,
    check: ({ scenario: s }) =>
      outcomesOf(s).flatMap((f) =>
        (f.outcome.equip ?? []).flatMap((g) => partProblems(g, `場面 "${f.beat}" の${f.label}`)),
      ),
  },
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
    check: ({ scenario: s }) => [
      ...outcomesOf(s)
        .filter((o) => o.outcome.to !== undefined && !s.beats[o.outcome.to])
        .map((o) => `場面 "${o.beat}" の${o.label}の行き先 "${String(o.outcome.to)}" がありません`),
      ...limitTargets(s)
        .filter((to) => !s.beats[to])
        .map((to) => `倒れたときの行き先 "${to}" がありません`),
      ...battleTargets(s)
        .filter(({ to }) => !s.beats[to])
        .map(({ beat, end, to }) => `場面 "${beat}" の戦闘の${end}の行き先 "${to}" がありません`),
    ],
  },
  {
    id: 'reachable',
    description: 'どの場面も、始まりからたどり着ける',
    origin: 1,
    check: ({ scenario: s }) => {
      const next = edgesOf(s);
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
    description:
      '結末でない場面には、だれでも出せて先へ進める場面の札がある（行き詰まらない）。after や when の付いた札は数えない。戦闘の場面は、勝敗で先へ進む',
    origin: 7,
    check: ({ scenario: s }) =>
      Object.entries(s.beats)
        .filter(
          ([id, b]) =>
            !b.end &&
            !b.battle &&
            !b.sceneCards.some(
              (c) => c.after === undefined && c.when === undefined && advances(c.outcome, id),
            ),
        )
        .map(([id]) => `場面 "${id}" に、先へ進める場面の札がありません`),
  },
  {
    id: 'after-stays',
    description:
      'あとから出てくる場面の札（after）は、同じ場面で出せて、とどまる札のあとに出てくる',
    origin: 44,
    check: ({ scenario: s }) =>
      Object.entries(s.beats).flatMap(([id, b]) =>
        b.sceneCards
          .filter((c) => c.after !== undefined)
          .filter((c) => {
            const after = c.after ?? '';
            const scene = b.sceneCards.find((x) => x.card.id === after);
            return !(stays(b.byCard[after], id) || (scene !== c && stays(scene?.outcome, id)));
          })
          .map(
            (c) =>
              `場面 "${id}" の札「${c.card.name}」の after "${c.after ?? ''}" は、この場面でとどまる札ではありません`,
          ),
      ),
  },
  {
    id: 'roll-only-scene',
    description:
      '判定は、だれでも出せる場面の札の結果にだけ置く。状況に合う札（札・系統に応じた結果）は判定なしで成功する',
    origin: 48,
    check: ({ scenario: s }) =>
      Object.entries(s.beats).flatMap(([id, b]) =>
        [
          ...Object.entries(b.byCard).map(([k, o]) => ({ label: `札 ${k}`, o })),
          ...Object.entries(b.byKind).map(([k, o]) => ({ label: `系統 ${k}`, o })),
        ]
          .filter(({ o }) => o.roll !== undefined)
          .map(({ label }) => `場面 "${id}" の結果（${label}）に、判定があります`),
      ),
  },
  {
    id: 'observe-by-scene',
    description:
      '系統「観察」に応じた結果は置かない。見るものは、場面の「見る」札と、そのあとに出てくる札で選ばせる',
    origin: 48,
    check: ({ scenario: s }) =>
      Object.entries(s.beats)
        .filter(([, b]) => b.byKind.観察 !== undefined)
        .map(([id]) => `場面 "${id}" に、系統「観察」に応じた結果があります`),
  },
  {
    id: 'has-situation',
    description:
      '結末でない場面には「いまの状況」を書く。場面の説明は入ったときだけ読み、札を選ぶ間はいまの状況を見せる',
    origin: 50,
    check: ({ scenario: s }) =>
      Object.entries(s.beats)
        .filter(([, b]) => !b.end && !(b.situation ?? []).some((t) => t.trim()))
        .map(([id]) => `場面 "${id}" に、いまの状況（situation）がありません`),
  },
  {
    id: 'end-has-no-cards',
    description: '結末の場面には、札も結果も無い',
    origin: 7,
    check: ({ scenario: s }) =>
      Object.entries(s.beats)
        .filter(
          ([, b]) =>
            b.end === true &&
            (b.sceneCards.length > 0 ||
              Object.keys(b.byCard).length > 0 ||
              Object.keys(b.byKind).length > 0),
        )
        .map(([id]) => `結末の場面 "${id}" に、札か結果があります`),
  },
  {
    id: 'known-cards',
    description:
      '場面が応じる札は、キャラクターが持ちうる札か、シナリオで配られる札か、特徴の札（共通か、このシナリオで見つかるもの。#161）である',
    origin: 7,
    check: ({ scenario: s, book }) => {
      const known = new Set([
        ...Object.keys(book.cards),
        ...Object.keys(book.features ?? {}),
        ...dealtIn(s).map((d) => d.card.id),
        ...featuresIn(s).map((f) => (typeof f === 'string' ? f : f.id)),
      ]);
      return Object.entries(s.beats).flatMap(([id, b]) =>
        Object.keys(b.byCard)
          .filter((card) => !known.has(card))
          .map((card) => `場面 "${id}" が応じる札 "${card}" は、キャラクターの札にありません`),
      );
    },
  },
  {
    id: 'when-cards-dealt',
    description:
      '札が出てくる条件（when）と、手放す札（lose）に書く札は、このシナリオで配るか、手に入る札である',
    origin: 63,
    check: ({ scenario: s }) => {
      const dealt = new Set(dealtIn(s).map((d) => d.card.id));
      return Object.entries(s.beats).flatMap(([id, b]) => [
        ...b.sceneCards.flatMap((c) =>
          [...(c.when?.has ?? []), ...(c.when?.lacks ?? [])]
            .filter((x) => !dealt.has(x))
            .map(
              (x) =>
                `場面 "${id}" の札「${c.card.name}」の when の "${x}" は、配る札にも手に入る札にもありません`,
            ),
        ),
        ...outcomesOf(s)
          .filter((o) => o.beat === id)
          .flatMap((o) =>
            (o.outcome.lose ?? [])
              .filter((x) => !dealt.has(x))
              .map(
                (x) =>
                  `場面 "${id}" の${o.label}で手放す "${x}" は、配る札にも手に入る札にもありません`,
              ),
          ),
      ]);
    },
  },
  {
    id: 'companion-cards',
    description:
      '仲間の札は companion で、シナリオの companions にいる仲間を指す。持ち物の札には companion を書かない',
    origin: 76,
    check: ({ scenario: s }) =>
      dealtIn(s).flatMap(({ group, card, companion }) => {
        if (group === '持ち物') {
          return companion === undefined
            ? []
            : [`持ち物の札「${card.name}」に companion "${companion}" があります`];
        }
        if (companion === undefined) return [`仲間の札「${card.name}」に companion がありません`];
        return s.companions?.[companion]
          ? []
          : [`仲間の札「${card.name}」の companion "${companion}" は、companions にいません`];
      }),
  },
  {
    id: 'limit-needs-hurt',
    description:
      '倒れたときの行き先（limit）を決めたシナリオには、ダメージを受ける結果がある。ダメージを受ける結果があれば、倒れたときの行き先も決める',
    origin: 42,
    check: ({ scenario: s }) => {
      const hurts = outcomesOf(s).some((o) => (o.outcome.hurt ?? 0) > 0);
      if (s.limit && !hurts)
        return ['倒れたときの行き先があるのに、ダメージを受ける結果がありません'];
      if (!s.limit && hurts)
        return ['ダメージを受ける結果があるのに、倒れたときの行き先がありません'];
      return [];
    },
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
  {
    id: 'party-range',
    description: 'シナリオの人数（party）は、min が max 以下で、max が酒場で組める上限（4人）まで',
    origin: 147,
    check: ({ scenario: s }) => partyProblems(s),
  },
  ...battleRules,
  ...deadlyRules,
  ...endingRules,
  ...joinRules,
  ...featureRules,
];

/** キャラクターの元データの検査 */
export const bookRules: Rule<CharacterBook>[] = [
  {
    id: 'card-id-matches',
    description: '札と技と特徴（#161）の id は、置き場所のキーと同じ',
    origin: 7,
    check: (book) =>
      [
        ...Object.entries(book.cards),
        ...Object.entries(book.acts),
        ...Object.entries(book.features ?? {}),
      ]
        .filter(([key, c]) => key !== c.id)
        .map(([key, c]) => `札 "${key}" の id が "${c.id}" になっています`),
  },
  {
    id: 'equip-has-part',
    description:
      '装備の札には、部位のタグ（片手・両手・頭・体）がちょうど1つある。職業の初めの装備は、装備の一覧にある',
    origin: 111,
    check: (book) => [
      ...Object.values(book.equips ?? {}).flatMap((g) => partProblems(g, '装備の一覧')),
      ...book.jobs.flatMap((j) =>
        (j.equips ?? [])
          .filter((id) => !book.equips?.[id])
          .map((id) => `職業「${j.name}」の装備 "${id}" が、装備の一覧にありません`),
      ),
    ],
  },
  {
    id: 'job-acts-exist',
    description: '職業の技は、技の一覧（acts）にある',
    origin: 102,
    check: (book) =>
      book.jobs.flatMap((j) =>
        j.acts
          .filter((a) => !book.acts[a])
          .map((a) => `職業「${j.name}」の技 "${a}" が、技の一覧にありません`),
      ),
  },
  {
    id: 'trait-cards-exist',
    description: '生まれ・職業・共通の札は、札の一覧にある',
    origin: 7,
    check: (book) =>
      [
        ...book.origins.flatMap((t) => t.cards.map((c) => ({ where: `生まれ「${t.name}」`, c }))),
        ...book.jobs.flatMap((t) => t.cards.map((c) => ({ where: `職業「${t.name}」`, c }))),
        ...book.common.map((c) => ({ where: '共通', c })),
      ]
        .filter(({ c }) => !book.cards[c])
        .map(({ where, c }) => `${where}の札 "${c}" が、札の一覧にありません`),
  },
  {
    id: 'names-valid',
    description: '「おまかせ」の名前の候補は1つ以上あり、どれも名前の決まり（1〜10文字）に合う',
    origin: 52,
    check: (book) => [
      ...(book.names.length === 0 ? ['名前の候補がありません'] : []),
      ...book.names
        .filter((n) => normalizeName(n) !== n)
        .map((n) => `名前の候補「${n}」が、名前の決まりに合いません`),
    ],
  },
];

function run<T>(rules: Rule<T>[], target: T): Problem[] {
  return rules.flatMap((r) => r.check(target).map((message) => ({ rule: r.id, message })));
}

export const checkScenario = (scenario: Scenario, book: CharacterBook): Problem[] =>
  run(scenarioRules, { scenario, book });

export const checkBook = (book: CharacterBook): Problem[] => run(bookRules, book);
