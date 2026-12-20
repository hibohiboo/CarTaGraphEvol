import type { Card } from '../card/types.ts';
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

/** シナリオの結果に書かれた、見つけうる特徴（#161）：共通の特徴の id と、このシナリオだけの特徴の札 */
export const featuresIn = (s: Scenario): (string | Card)[] =>
  Object.values(s.beats).flatMap((b) => outcomesIn(b).flatMap((o) => o.feature ?? []));
