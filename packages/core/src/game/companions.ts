import type { Card } from '../card/types.ts';
import type { Companion, Dealt, Scenario } from '../scenario/types.ts';

/** いっしょにいる仲間と、その仲間のカード（#76） */
export interface Met {
  id: string;
  companion: Companion;
  cards: Card[];
}

/**
 * 持っている仲間のカードを、人ごとにまとめる（#76）。カードを持っている仲間だけを、出会った順に並べる。
 * 人を指していない仲間のカードは、シナリオの検査（companion-cards）が見張るので、ここでは除く。
 */
export function metOf(scenario: Scenario, held: Dealt[]): Met[] {
  const out: Met[] = [];
  for (const d of held) {
    if (d.group !== '仲間' || d.companion === undefined) continue;
    const companion = scenario.companions?.[d.companion];
    if (!companion) continue;
    const met = out.find((m) => m.id === d.companion);
    if (met) met.cards.push(d.card);
    else out.push({ id: d.companion, companion, cards: [d.card] });
  }
  return out;
}
