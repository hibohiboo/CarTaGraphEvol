import type { EndCard } from '@cartagraph/schema/game/memory.ts';
import type { Scenario } from './types.ts';

/** その結末に着いたあとも、また受けられるか（#211）：「何度でも」の依頼か、話が残る結末 */
export const canReplay = (s: Scenario, beat: string): boolean =>
  Boolean(s.repeat) || Boolean(s.beats[beat]?.open);

/**
 * 酒場にある、この依頼の結末カード。依頼が終わる結末を先に、ほかは cards の並び（新しい順）のまま。
 * 人ごとに見る依頼（each。#218）なら、who（パーティーの冒険者の番号）のだれかが着いたものだけ
 */
export function endingsOf(s: Scenario, cards: EndCard[], who: string[] = []): EndCard[] {
  const mine = cards.filter(
    (c) => c.scenario === s.id && (!s.each || c.who.some((id) => who.includes(id))),
  );
  const last = mine.filter((c) => !canReplay(s, c.beat));
  return [...last, ...mine.filter((c) => !last.includes(c))];
}

/** 済んだ依頼か（#211）：終わる結末のカードが、酒場にある */
export const isDone = (s: Scenario, cards: EndCard[], who?: string[]): boolean =>
  endingsOf(s, cards, who).some((c) => !canReplay(s, c.beat));

/** 終えた依頼のカード（#211。冒険者証に並べる）：話が残る結末のものを除く */
export const clearsIn = (all: Scenario[], cards: EndCard[] = []): EndCard[] =>
  cards.filter((c) => !all.find((s) => s.id === c.scenario)?.beats[c.beat]?.open);
