import { canPace } from './pace.ts';
import { normalizeName } from '../card/character.ts';
import { partTagProblems } from '../game/party/gear.ts';
import { partyProblems } from '../game/party/party.ts';
import type { CharacterBook } from '../card/types.ts';
import { battleRules, battleTargets } from './rules/battle-check.ts';
import { deadlyRules, limitTargets } from './rules/deadly-check.ts';
import { dealtIn, featuresIn, outcomesOf } from './dealt.ts';
import { endingRules } from './rules/ending-check.ts';
import { fieldRules } from './rules/field-check.ts';
import { featureRules } from './rules/feature-check.ts';
import { joinRules } from './rules/join-check.ts';
import { LEADS } from './natures.ts';
import { natureRules } from './rules/nature-check.ts';
import { talkRules } from './rules/talk-check.ts';
import { storyRules } from './rules/story-check.ts';
import type { Lead, Outcome, SceneCard, Scenario } from './types.ts';

export interface Problem {
  rule: string;
  message: string;
}

export interface Rule<T> {
  id: string;
  description: string;
  /** きっかけの Issue 番号 */
  origin: number;
  check: (target: T) => string[];
}

export interface ScenarioWithBook {
  scenario: Scenario;
  book: CharacterBook;
}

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

const advances = (o: Outcome, here: string): boolean => {
  const moves = (x: Outcome) => x.to !== undefined && x.to !== here;
  return moves(o) && (!o.roll || moves(o.roll.failure) || (o.roll.failure.hurt ?? 0) > 0);
};

const stays = (o: Outcome | undefined, here: string): boolean =>
  o !== undefined && (o.to === undefined || o.to === here);

/** ほかの条件が何も無くても、この性格なら出てくる */
const opensFor = ({ after, when }: SceneCard, lead: Lead): boolean => {
  if (after !== undefined || when?.has || when?.lacks || when?.kept) return false;
  return !when?.lead || when.lead.includes(lead);
};

export const scenarioRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'scenario-equip-has-part',
    description:
      'シナリオで手に入る装備のカードには、部位のタグ（片手・両手・頭・体）がちょうど1つある',
    origin: 111,
    check: ({ scenario: s }) =>
      outcomesOf(s).flatMap((f) =>
        (f.outcome.equip ?? []).flatMap((g) =>
          partTagProblems(g, `シーン "${f.beat}" の${f.label}`),
        ),
      ),
  },
  {
    id: 'start-exists',
    description: '始まりのシーンが、シーンの中にある',
    origin: 1,
    check: ({ scenario: s }) =>
      s.beats[s.start] ? [] : [`始まりのシーン "${s.start}" がありません`],
  },
  {
    id: 'target-exists',
    description: 'カードを出した結果の行き先のシーンがある',
    origin: 1,
    check: ({ scenario: s }) => [
      ...outcomesOf(s)
        .filter((o) => o.outcome.to !== undefined && !s.beats[o.outcome.to])
        .map(
          (o) => `シーン "${o.beat}" の${o.label}の行き先 "${String(o.outcome.to)}" がありません`,
        ),
      ...limitTargets(s)
        .filter((to) => !s.beats[to])
        .map((to) => `倒れたときの行き先 "${to}" がありません`),
      ...battleTargets(s)
        .filter(({ to }) => !s.beats[to])
        .map(({ beat, end, to }) => `シーン "${beat}" の戦闘の${end}の行き先 "${to}" がありません`),
    ],
  },
  {
    id: 'reachable',
    description: 'どのシーンも、始まりからたどり着ける',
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
        .map((id) => `シーン "${id}" に、始まりからたどり着けません`);
    },
  },
  {
    id: 'can-advance',
    description:
      '結末でないシーンには、だれでも出せて先へ進める行動カードがある（行き詰まらない）。after や when の付いたカードは数えない。ただし、when が性格（lead）だけで、どの性格にも1枚はあればよい。戦闘のシーンは、勝敗で先へ進む',
    origin: 7,
    check: ({ scenario: s }) =>
      Object.entries(s.beats)
        .filter(
          ([id, b]) =>
            !b.end &&
            !b.battle &&
            !LEADS.every((lead) =>
              b.sceneCards.some((c) => opensFor(c, lead) && advances(c.outcome, id)),
            ),
        )
        .map(([id]) => `シーン "${id}" に、先へ進める行動カードがありません`),
  },
  {
    id: 'after-stays',
    description:
      'あとから出てくる行動カード（after）は、同じシーンで出せて、とどまるカードのあとに出てくる',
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
              `シーン "${id}" のカード「${c.card.name}」の after "${c.after ?? ''}" は、このシーンでとどまるカードではありません`,
          ),
      ),
  },
  {
    id: 'roll-only-scene',
    description:
      '判定は、だれでも出せる行動カードの結果にだけ置く。状況に合うカード（カードごと・種類ごとの結果）は判定なしで成功する',
    origin: 48,
    check: ({ scenario: s }) =>
      Object.entries(s.beats).flatMap(([id, b]) =>
        [
          ...Object.entries(b.byCard).map(([k, o]) => ({ label: `カード ${k}`, o })),
          ...Object.entries(b.byKind).map(([k, o]) => ({ label: `種類 ${k}`, o })),
        ]
          .filter(({ o }) => o.roll !== undefined)
          .map(({ label }) => `シーン "${id}" の結果（${label}）に、判定があります`),
      ),
  },
  {
    id: 'observe-by-scene',
    description:
      '種類「観察」に応じた結果は置かない。見るものは、シーンの「見る」カードと、そのあとに出てくるカードで選ばせる',
    origin: 48,
    check: ({ scenario: s }) =>
      Object.entries(s.beats)
        .filter(([, b]) => b.byKind.観察 !== undefined)
        .map(([id]) => `シーン "${id}" に、種類「観察」に応じた結果があります`),
  },
  {
    id: 'has-situation',
    description:
      '結末でないシーンには「状況」を書く。シーンの描写は入ったときだけ読み、カードを選ぶ間は状況を見せる',
    origin: 50,
    check: ({ scenario: s }) =>
      Object.entries(s.beats)
        .filter(([, b]) => !b.end && !(b.situation ?? []).some((t) => t.trim()))
        .map(([id]) => `シーン "${id}" に、状況（situation）がありません`),
  },
  {
    id: 'paced-scene',
    description: '描写を1文ずつ送る（paced）のは、結末でも戦闘でもないシーンだけ',
    origin: 316,
    check: ({ scenario: s }) =>
      Object.entries(s.beats)
        .filter(([, b]) => b.paced && !canPace(b))
        .map(([id]) => `シーン "${id}" は、結末か戦闘なので、描写を1文ずつ送れません`),
  },
  {
    id: 'end-has-no-cards',
    description: '結末のシーンには、カードも結果も無い',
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
        .map(([id]) => `結末のシーン "${id}" に、カードか結果があります`),
  },
  {
    id: 'known-cards',
    description:
      'シーンが応じるカードは、キャラクターが持ちうるカードか、シナリオで配られるカードか、特徴のカード（共通か、このシナリオで見つかるもの。#161）である',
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
          .map(
            (card) =>
              `シーン "${id}" が応じるカード "${card}" は、キャラクターのカードにありません`,
          ),
      );
    },
  },
  {
    id: 'when-cards-dealt',
    description:
      'カードが出てくる条件（when）と、失うカード（lose）に書くカードは、このシナリオで配るか、手に入るカードである。when には、はじめに選ぶ特徴も書ける',
    origin: 63,
    check: ({ scenario: s, book }) => {
      const dealt = new Set(dealtIn(s).map((d) => d.card.id));
      const born = new Set(book.births.map((b) => b.id));
      return Object.entries(s.beats).flatMap(([id, b]) => [
        ...b.sceneCards.flatMap((c) =>
          [...(c.when?.has ?? []), ...(c.when?.lacks ?? [])]
            .filter((x) => !dealt.has(x) && !born.has(x))
            .map(
              (x) =>
                `シーン "${id}" のカード「${c.card.name}」の when の "${x}" は、配るカードにも、手に入るカードにも、はじめに選ぶ特徴にもありません`,
            ),
        ),
        ...outcomesOf(s)
          .filter((o) => o.beat === id)
          .flatMap((o) =>
            (o.outcome.lose ?? [])
              .filter((x) => !dealt.has(x))
              .map(
                (x) =>
                  `シーン "${id}" の${o.label}で失う "${x}" は、配るカードにも手に入るカードにもありません`,
              ),
          ),
      ]);
    },
  },
  {
    id: 'companion-cards',
    description:
      '仲間のカードは companion で、シナリオの companions にいる仲間を指す。持ち物のカードには companion を書かない',
    origin: 76,
    check: ({ scenario: s }) =>
      dealtIn(s).flatMap(({ group, card, companion }) => {
        if (group === '持ち物') {
          return companion === undefined
            ? []
            : [`持ち物のカード「${card.name}」に companion "${companion}" があります`];
        }
        if (companion === undefined)
          return [`仲間のカード「${card.name}」に companion がありません`];
        return s.companions?.[companion]
          ? []
          : [`仲間のカード「${card.name}」の companion "${companion}" は、companions にいません`];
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
    description: "カードを出した結果の出どころは 'seed' か、提案の Issue 番号（1以上の整数）",
    origin: 1,
    check: ({ scenario: s }) =>
      outcomesOf(s)
        .filter(
          (o) =>
            o.outcome.from !== 'seed' && !(Number.isInteger(o.outcome.from) && o.outcome.from >= 1),
        )
        .map(
          (o) =>
            `シーン "${o.beat}" の${o.label}の出どころ ${String(o.outcome.from)} が、Issue 番号になっていません`,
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
  ...fieldRules,
  ...joinRules,
  ...featureRules,
  ...natureRules,
  ...talkRules,
];

function growthProblems({ growth, acts }: CharacterBook): string[] {
  if (!growth) return [];
  const { xp, jobs } = growth;
  const rises = xp[0] === 0 && xp.every((n, i) => i === 0 || n > (xp[i - 1] ?? 0));
  return [
    ...(rises ? [] : ['育ち方の経験点（xp）が、0から順に増えていません']),
    ...Object.entries(jobs).flatMap(([id, { fight, levels }]) => [
      ...(levels.length === xp.length
        ? []
        : [`育ち方 "${id}" のレベルの数が、経験点（xp）の数と違います`]),
      ...[fight, ...levels.flatMap((l) => [...(l.fight ? [l.fight] : []), ...(l.acts ?? [])])]
        .filter((a) => !acts[a])
        .map((a) => `育ち方 "${id}" の技 "${a}" が、技の一覧にありません`),
    ]),
  ];
}

export const bookRules: Rule<CharacterBook>[] = [
  {
    id: 'card-id-matches',
    description: 'カードと技と特徴（#161）の id は、置き場所のキーと同じ',
    origin: 7,
    check: (book) =>
      [
        ...Object.entries(book.cards),
        ...Object.entries(book.acts),
        ...Object.entries(book.features ?? {}),
      ]
        .filter(([key, c]) => key !== c.id)
        .map(([key, c]) => `カード "${key}" の id が "${c.id}" になっています`),
  },
  {
    id: 'equip-has-part',
    description:
      '装備のカードには、部位のタグ（片手・両手・頭・体）がちょうど1つある。職業の初めの装備は、装備の一覧にある',
    origin: 111,
    check: (book) => [
      ...Object.values(book.equips ?? {}).flatMap((g) => partTagProblems(g, '装備の一覧')),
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
      [...book.jobs, book.child.job].flatMap((j) =>
        j.acts
          .filter((a) => !book.acts[a])
          .map((a) => `職業「${j.name}」の技 "${a}" が、技の一覧にありません`),
      ),
  },
  {
    id: 'growth-fits',
    description:
      '育ち方（growth）の技は、技の一覧（acts）にある。レベルの数は、経験点（xp）の数と同じ。経験点は、0から順に増える',
    origin: 416,
    check: (book) => growthProblems(book),
  },
  {
    id: 'trait-cards-exist',
    description: '生まれ・職業・共通のカードは、カードの一覧にある',
    origin: 7,
    check: (book) =>
      [
        ...book.origins.flatMap((t) => t.cards.map((c) => ({ where: `生まれ「${t.name}」`, c }))),
        ...[...book.jobs, book.child.job].flatMap((t) =>
          t.cards.map((c) => ({ where: `職業「${t.name}」`, c })),
        ),
        ...book.common.map((c) => ({ where: '共通', c })),
      ]
        .filter(({ c }) => !book.cards[c])
        .map(({ where, c }) => `${where}のカード "${c}" が、カードの一覧にありません`),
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

export const checkStories = (all: Scenario[]): Problem[] => run(storyRules, all);

export const checkBook = (book: CharacterBook): Problem[] => run(bookRules, book);
