import type { Problem, Rule } from '../scenario/check.ts';
import type { Scenario } from '../scenario/types.ts';
import { COMMON, type WorldCampaign } from './campaign.ts';
import { pathTo, type World, type WorldCard } from './world.ts';

interface WorldWithScenarios {
  world: World;
  scenarios: Scenario[];
  campaigns: WorldCampaign[];
}

const nameIn = (cards: WorldCard[], id: string): string =>
  cards.find((c) => c.id === id)?.name ?? id;

const repeated = (list: string[]): string[] => list.filter((x, i) => list.indexOf(x) !== i);

export const worldRules: Rule<WorldWithScenarios>[] = [
  {
    id: 'world-id-unique',
    description: '世界観カードの id は、重ならない',
    origin: 221,
    check: ({ world: { cards } }) =>
      cards
        .filter((c, i) => cards.findIndex((x) => x.id === c.id) !== i)
        .map((c) => `世界観カード「${c.name}」の id "${c.id}" が重なっています`),
  },
  {
    id: 'world-links-exist',
    description: 'つながりの両端は、世界観カードにある、別々のカードである',
    origin: 221,
    check: ({ world: { cards, links } }) => {
      const known = new Set(cards.map((c) => c.id));
      return links.flatMap((l) => [
        ...[l.from, l.to]
          .filter((id) => !known.has(id))
          .map((id) => `つながり「${l.text}」のカード "${id}" が、世界観カードにありません`),
        ...(l.from === l.to
          ? [`つながり「${l.text}」が、同じカード "${l.from}" どうしを結んでいます`]
          : []),
      ]);
    },
  },
  {
    id: 'world-in-exists',
    description: '世界観カードが入っている先（in）は、世界観カードにあり、たどっても自分に戻らない',
    origin: 269,
    check: ({ world }) =>
      world.cards.flatMap((c) => {
        if (c.in === undefined) return [];
        if (!world.cards.some((x) => x.id === c.in))
          return [`「${c.name}」が入っている "${c.in}" が、世界観カードにありません`];
        const outer = pathTo(world, c.id)[0] ?? c;
        return outer.in === undefined ? [] : [`「${c.name}」が、自分の中に入っています`];
      }),
  },
  {
    id: 'world-in-beat-exists',
    description: 'シーンと敵に書く世界観カード（world）は、世界観カードにある',
    origin: 221,
    check: ({ world, scenarios }) => {
      const known = new Set(world.cards.map((c) => c.id));
      return scenarios.flatMap((s) =>
        Object.entries(s.beats).flatMap(([beat, b]) =>
          [...(b.world ?? []), ...(b.battle?.foes ?? []).flatMap((f) => f.world ?? [])]
            .filter((id) => !known.has(id))
            .map(
              (id) => `「${s.title}」のシーン "${beat}" の "${id}" が、世界観カードにありません`,
            ),
        ),
      );
    },
  },
  {
    id: 'world-campaign-exists',
    description:
      '世界観カードの campaign は、キャンペーンの一覧にある。キャンペーンの読み始める場所（place）は、世界観カードにある',
    origin: 439,
    check: ({ world: { cards }, campaigns }) => {
      const known = new Set([COMMON, ...campaigns].map((x) => x.id));
      return [
        ...cards
          .filter((c) => c.campaign !== undefined && !known.has(c.campaign))
          .map((c) => `「${c.name}」の campaign "${String(c.campaign)}" がありません`),
        ...campaigns
          .filter((x) => x.place !== undefined && !cards.some((c) => c.id === x.place))
          .map(
            (x) =>
              `「${x.name}」の読み始める場所 "${String(x.place)}" が、世界観カードにありません`,
          ),
      ];
    },
  },
  {
    id: 'world-not-empty',
    description: '世界観カードには名前が、つながりには短いことばがある',
    origin: 225,
    check: ({ world: { cards, links } }) => {
      return [
        ...cards
          .filter((c) => !c.name.trim())
          .map((c) => `名前の無い世界観カードがあります（${c.id}）`),
        ...links
          .filter((l) => !l.text.trim())
          .map(
            (l) =>
              `「${nameIn(cards, l.from)}」と「${nameIn(cards, l.to)}」のつながりに、ことばがありません`,
          ),
      ];
    },
  },
  {
    id: 'world-no-repeat',
    description:
      '同じつながり・1枚のカードの同じタグ・1つのシーンの同じ世界観カードを、2回書かない',
    origin: 221,
    check: ({ world: { cards, links }, scenarios }) => [
      ...repeated(
        links.map((l) => `「${nameIn(cards, l.from)}」→「${nameIn(cards, l.to)}」の「${l.text}」`),
      ).map((l) => `つながり${l}を2回書いています`),
      ...cards.flatMap((c) =>
        repeated(c.tags).map((t) => `世界観カード「${c.name}」に、タグ「${t}」を2回書いています`),
      ),
      ...scenarios.flatMap((s) =>
        Object.entries(s.beats).flatMap(([beat, b]) =>
          repeated(b.world ?? []).map(
            (id) => `「${s.title}」のシーン "${beat}" に、世界観カード "${id}" を2回書いています`,
          ),
        ),
      ),
    ],
  },
];

export const checkWorld = (
  world: World,
  scenarios: Scenario[],
  campaigns: WorldCampaign[],
): Problem[] =>
  worldRules.flatMap((r) =>
    r.check({ world, scenarios, campaigns }).map((message) => ({ rule: r.id, message })),
  );
