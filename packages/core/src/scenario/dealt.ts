import type { Card, Keepsake } from '../card/types.ts';
import type { Beat, Dealt, Outcome, Scenario } from './types.ts';

/** 前の話でもらったカードも、まだ手札に出ないカードも並ぶ（#370） */
export const DEALT_LABEL = '持っているカード';

const outcomesIn = (b: Beat): Outcome[] =>
  [
    ...b.sceneCards.map((c) => c.outcome),
    ...Object.values(b.byCard),
    ...Object.values(b.byKind),
  ].flatMap((o) => (o.roll ? [o, o.roll.failure] : [o]));

export function dealtIn(s: Scenario): Dealt[] {
  return Object.values(s.beats).flatMap((b) => [
    ...(b.deal ?? []),
    ...outcomesIn(b).flatMap((o) => o.gain ?? []),
  ]);
}

export const featuresIn = (s: Scenario): (string | Card)[] => [
  ...Object.values(s.beats).flatMap((b) => [
    ...outcomesIn(b).flatMap((o) => [...(o.feature ?? []), ...(o.grant ?? [])]),
    ...Object.values(b.battle?.feature ?? {}).flat(),
  ]),
  ...Object.values(s.companions ?? {}).flatMap((c) =>
    (c.battle?.moves ?? []).flatMap((m) => m.feature ?? []),
  ),
];

export const keepsakesIn = (s: Scenario): Keepsake[] =>
  Object.values(s.beats).flatMap((b) => outcomesIn(b).flatMap((o) => o.keepsake ?? []));

export type Found = { beat: string; label: string; outcome: Outcome };

export function outcomesOf(s: Scenario): Found[] {
  const withFailure = (f: Found): Found[] =>
    f.outcome.roll
      ? [f, { ...f, label: `${f.label}（判定に失敗）`, outcome: f.outcome.roll.failure }]
      : [f];
  return Object.entries(s.beats).flatMap(([beat, b]) =>
    [
      ...b.sceneCards.map((c) => ({
        beat,
        label: `行動カード「${c.card.name}」`,
        outcome: c.outcome,
      })),
      ...Object.entries(b.byCard).map(([id, outcome]) => ({
        beat,
        label: `カード ${id}`,
        outcome,
      })),
      ...Object.entries(b.byKind).map(([k, outcome]) => ({ beat, label: `種類 ${k}`, outcome })),
    ].flatMap(withFailure),
  );
}
