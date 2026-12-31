import type { Rule, ScenarioWithBook } from '../check.ts';
import { dealtIn, outcomesOf } from '../dealt.ts';
import type { Beat, Scenario, SplitSpec } from '../types.ts';
import { battleTargets } from './battle-check.ts';
import { limitTargets } from './deadly-check.ts';

export const splitTargets = (s: Scenario): { beat: string; to: string }[] =>
  Object.entries(s.beats).flatMap(([beat, { split }]) => (split ? [{ beat, to: split.to }] : []));

export function edgesOf(s: Scenario): Map<string, string[]> {
  const next = new Map<string, string[]>();
  const add = (from: string, to: string) => next.set(from, [...(next.get(from) ?? []), to]);
  for (const o of outcomesOf(s)) {
    if (o.outcome.to !== undefined) add(o.beat, o.outcome.to);
    if ((o.outcome.hurt ?? 0) > 0) for (const to of limitTargets(s)) add(o.beat, to);
  }
  for (const { beat, to } of [...battleTargets(s), ...splitTargets(s)]) add(beat, to);
  return next;
}

/** 全員がそろうと、組は無くなる */
const groupsAfter = (beat: Beat | undefined, groups: string[]): string[] => {
  if (beat?.split) return beat.split.groups.map((g) => g.id);
  return beat?.group === undefined ? [] : groups;
};

/** 分かれずに着くことのある、組のシーン */
function unsplitBeats(s: Scenario): string[] {
  const next = edgesOf(s);
  const seen = new Set<string>();
  const bad = new Set<string>();
  const queue: { id: string; groups: string[] }[] = [{ id: s.start, groups: [] }];
  for (let at = queue.shift(); at; at = queue.shift()) {
    const { id, groups } = at;
    const key = JSON.stringify([id, groups]);
    if (seen.has(key)) continue;
    seen.add(key);
    const beat = s.beats[id];
    if (beat?.group !== undefined && !groups.includes(beat.group)) bad.add(id);
    const after = groupsAfter(beat, groups);
    queue.push(...(next.get(id) ?? []).map((to) => ({ id: to, groups: after })));
  }
  return [...bad];
}

const hasAnswers = (b: Beat): boolean =>
  b.sceneCards.length + Object.keys(b.byCard).length + Object.keys(b.byKind).length > 0;

function specProblems(s: Scenario, id: string, split: SplitSpec): string[] {
  const { pick, groups } = split;
  const [first, second] = groups;
  const { min, max } = s.party ?? { min: 1, max: 1 };
  const dealt = new Set(dealtIn(s).map((d) => d.card.id));
  return [
    ...(s.deadly
      ? [`シーン "${id}" は、命の危険がある（deadly）話なので、二手に分かれられません`]
      : []),
    ...(first.id === second.id ? [`シーン "${id}" の2つの組の id が、同じです`] : []),
    ...(min === max && pick < min
      ? []
      : [`シーン "${id}" で分かれるには、人数（party）を決め、どちらの組にも人を残します`]),
    ...groups
      .flatMap((g) => g.holds ?? [])
      .filter((x) => !dealt.has(x))
      .map(
        (x) => `シーン "${id}" の組が持つ "${x}" は、配るカードにも手に入るカードにもありません`,
      ),
  ];
}

const givesEquip = (s: Scenario, id: string): boolean =>
  outcomesOf(s).some((o) => o.beat === id && o.outcome.equip !== undefined);

export const splitRules: Rule<ScenarioWithBook>[] = [
  {
    id: 'split-fits',
    description:
      '二手に分かれるシーン（split）には、組の選び方だけを置く（カード・戦闘・結末は置かない）。2つの組の id は別にし、どちらにも1人以上が行く。命の危険がある（deadly）話では分かれない（亡くなった人だけの組ができる）。組が持つカード（holds）は、このシナリオで手に入る',
    origin: 419,
    check: ({ scenario: s }) =>
      Object.entries(s.beats).flatMap(([id, b]) => {
        if (!b.split) return [];
        const mixed = b.end === true || b.battle !== undefined || hasAnswers(b);
        return [
          ...(mixed
            ? [`二手に分かれるシーン "${id}" に、カード・結果・戦闘・結末のどれかがあります`]
            : []),
          ...specProblems(s, id, b.split),
        ];
      }),
  },
  {
    id: 'group-after-split',
    description:
      '組のシーン（group）には、二手に分かれてからだけ着く。全員がそろうシーンを通ったら、もう一度分かれる',
    origin: 419,
    check: ({ scenario: s }) =>
      unsplitBeats(s).map((id) => `組のシーン "${id}" に、分かれないまま着くことがあります`),
  },
  {
    id: 'group-scene',
    description:
      '組のシーンでは、戦闘・結末・もう一度分かれることをせず、装備も渡さない（装備はリーダーが受け取るので）。場所（place）は、組のシーンにだけ書く',
    origin: 419,
    check: ({ scenario: s }) =>
      Object.entries(s.beats).flatMap(([id, b]) => {
        if (b.group === undefined)
          return b.place === undefined ? [] : [`組のシーンでない "${id}" に、場所があります`];
        return [
          ...(b.battle || b.end || b.split
            ? [`組のシーン "${id}" に、戦闘・結末・二手に分かれることのどれかがあります`]
            : []),
          ...(givesEquip(s, id) ? [`組のシーン "${id}" で、装備を渡しています`] : []),
        ];
      }),
  },
];
