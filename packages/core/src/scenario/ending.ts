import type { EndCard } from '@cartagraph/schema/game/memory.ts';
import type { Scenario } from './types.ts';

export const canReplay = (s: Scenario, beat: string): boolean =>
  Boolean(s.repeat) || Boolean(s.beats[beat]?.open);

export function endingsOf(s: Scenario, cards: EndCard[], who: string[] = []): EndCard[] {
  const mine = cards.filter(
    (c) => c.scenario === s.id && (!s.each || c.who.some((id) => who.includes(id))),
  );
  const last = mine.filter((c) => !canReplay(s, c.beat));
  return [...last, ...mine.filter((c) => !last.includes(c))];
}

export const isDone = (s: Scenario, cards: EndCard[], who?: string[]): boolean =>
  endingsOf(s, cards, who).some((c) => !canReplay(s, c.beat));

export const clearsIn = (all: Scenario[], cards: EndCard[] = []): EndCard[] =>
  cards.filter((c) => !all.find((s) => s.id === c.scenario)?.beats[c.beat]?.open);
