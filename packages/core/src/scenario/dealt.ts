import type { Card, Keepsake } from '../card/types.ts';
import type { Beat, Dealt, Outcome, Scenario } from './types.ts';

const outcomesIn = (b: Beat): Outcome[] =>
  [
    ...b.sceneCards.map((c) => c.outcome),
    ...Object.values(b.byCard),
    ...Object.values(b.byKind),
  ].flatMap((o) => (o.roll ? [o, o.roll.failure] : [o]));

/** シナリオの中で、仲間・持ち物として持ちうる札：場面で配る札と、結果として手に入る札（#42・#63） */
export function dealtIn(s: Scenario): Dealt[] {
  return Object.values(s.beats).flatMap((b) => [
    ...(b.deal ?? []),
    ...outcomesIn(b).flatMap((o) => o.gain ?? []),
  ]);
}

/** シナリオに書かれた、見つけうる特徴（#161）：札の結果と、戦闘の終わり方・指示した仲間の行動（#201） */
export const featuresIn = (s: Scenario): (string | Card)[] => [
  ...Object.values(s.beats).flatMap((b) => [
    ...outcomesIn(b).flatMap((o) => o.feature ?? []),
    ...Object.values(b.battle?.feature ?? {}).flat(),
  ]),
  ...Object.values(s.companions ?? {}).flatMap((c) =>
    (c.battle?.moves ?? []).flatMap((m) => m.feature ?? []),
  ),
];

/** シナリオに書かれた思い出札（#222） */
export const keepsakesIn = (s: Scenario): Keepsake[] =>
  Object.values(s.beats).flatMap((b) => outcomesIn(b).flatMap((o) => o.keepsake ?? []));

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
