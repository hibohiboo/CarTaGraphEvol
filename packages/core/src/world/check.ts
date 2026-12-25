import type { Problem, Rule } from '../scenario/check.ts';
import type { Scenario } from '../scenario/types.ts';
import type { World, WorldCard } from './world.ts';

interface WorldWithScenarios {
  world: World;
  scenarios: Scenario[];
}

const nameIn = (cards: WorldCard[], id: string): string =>
  cards.find((c) => c.id === id)?.name ?? id;

const repeated = (list: string[]): string[] => list.filter((x, i) => list.indexOf(x) !== i);

/** 世界の札の検査（#221）。一覧は、検査の一覧のページ（scripts/checks/）に出る */
export const worldRules: Rule<WorldWithScenarios>[] = [
  {
    id: 'world-id-unique',
    description: '世界の札の id は、重ならない',
    origin: 221,
    check: ({ world: { cards } }) =>
      cards
        .filter((c, i) => cards.findIndex((x) => x.id === c.id) !== i)
        .map((c) => `世界の札「${c.name}」の id "${c.id}" が重なっています`),
  },
  {
    id: 'world-links-exist',
    description: 'つながりの両端は、世界の札にある、別々の札である',
    origin: 221,
    check: ({ world: { cards, links } }) => {
      const known = new Set(cards.map((c) => c.id));
      return links.flatMap((l) => [
        ...[l.from, l.to]
          .filter((id) => !known.has(id))
          .map((id) => `つながり「${l.text}」の札 "${id}" が、世界の札にありません`),
        ...(l.from === l.to
          ? [`つながり「${l.text}」が、同じ札 "${l.from}" どうしを結んでいます`]
          : []),
      ]);
    },
  },
  {
    id: 'world-in-beat-exists',
    description: '場面に出る世界の札（world）は、世界の札にある',
    origin: 221,
    check: ({ world, scenarios }) => {
      const known = new Set(world.cards.map((c) => c.id));
      return scenarios.flatMap((s) =>
        Object.entries(s.beats).flatMap(([beat, b]) =>
          (b.world ?? [])
            .filter((id) => !known.has(id))
            .map((id) => `「${s.title}」の場面 "${beat}" の "${id}" が、世界の札にありません`),
        ),
      );
    },
  },
  {
    id: 'world-not-empty',
    description: '世界の札には名前が、つながりには短いことばがある',
    origin: 225,
    check: ({ world: { cards, links } }) => {
      return [
        ...cards
          .filter((c) => !c.name.trim())
          .map((c) => `名前の無い世界の札があります（${c.id}）`),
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
    description: '同じつながり・1枚の札の同じタグ・1つの場面の同じ世界の札を、2回書かない',
    origin: 221,
    check: ({ world: { cards, links }, scenarios }) => [
      ...repeated(
        links.map((l) => `「${nameIn(cards, l.from)}」→「${nameIn(cards, l.to)}」の「${l.text}」`),
      ).map((l) => `つながり${l}を2回書いています`),
      ...cards.flatMap((c) =>
        repeated(c.tags).map((t) => `世界の札「${c.name}」に、タグ「${t}」を2回書いています`),
      ),
      ...scenarios.flatMap((s) =>
        Object.entries(s.beats).flatMap(([beat, b]) =>
          repeated(b.world ?? []).map(
            (id) => `「${s.title}」の場面 "${beat}" に、世界の札 "${id}" を2回書いています`,
          ),
        ),
      ),
    ],
  },
];

export const checkWorld = (world: World, scenarios: Scenario[]): Problem[] =>
  worldRules.flatMap((r) =>
    r.check({ world, scenarios }).map((message) => ({ rule: r.id, message })),
  );
