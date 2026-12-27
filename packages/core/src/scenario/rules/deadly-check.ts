import type { Rule, ScenarioWithBook } from '../check.ts';
import type { Scenario } from '../types.ts';

/** 倒れることがあるところ：戦闘のシーンと、倒れたときの行き先（limit） */
const fallsOf = (s: Scenario) => [
  ...Object.entries(s.beats).flatMap(([id, b]) =>
    b.battle
      ? [{ where: `シーン "${id}" の戦闘`, dead: b.battle.dead, wiped: b.battle.wiped }]
      : [],
  ),
  ...(s.limit
    ? [{ where: '倒れたときの行き先（limit）', dead: s.limit.dead, wiped: s.limit.wiped }]
    : []),
];

/** 倒れたときの行き先（limit）と、だれか死亡・全滅のときの行き先（#209） */
export const limitTargets = ({ limit }: Scenario): string[] =>
  limit ? [limit.to, limit.dead, limit.wiped].flatMap((x) => (x === undefined ? [] : [x])) : [];

/** だれか死亡・全滅のときにだけ着くシーン（#209）。長さの目安には数えない */
export function griefBeats(s: Scenario): Set<string> {
  const battles = Object.values(s.beats).flatMap((b) => [
    ...Object.values(b.battle?.dead ?? {}),
    b.battle?.wiped,
  ]);
  return new Set(
    [...battles, s.limit?.dead, s.limit?.wiped].flatMap((x) => (x === undefined ? [] : [x])),
  );
}

/** 命の危険（#209）の検査 */
export const deadlyRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'deadly-has-wiped',
    description:
      '命の危険がある（deadly）シナリオでは、戦闘と倒れたときの行き先に、全滅の行き先（wiped）を書き、結末のシーンにする',
    origin: 209,
    check: ({ scenario: s }) =>
      !s.deadly
        ? []
        : fallsOf(s).flatMap(({ where, wiped }) => {
            if (wiped === undefined) return [`${where}に、全滅の行き先（wiped）がありません`];
            return s.beats[wiped]?.end
              ? []
              : [`${where}の全滅の行き先 "${wiped}" が、結末ではありません`];
          }),
  },
  {
    id: 'grief-needs-deadly',
    description:
      'だれか死亡（dead）・全滅（wiped）の行き先は、命の危険がある（deadly）シナリオにだけ書く',
    origin: 209,
    check: ({ scenario: s }) =>
      s.deadly
        ? []
        : fallsOf(s)
            .filter((f) => f.dead !== undefined || f.wiped !== undefined)
            .map(({ where }) => `${where}に死亡のときの行き先があるのに、deadly がありません`),
  },
];
