import type { Scenario } from '../scenario/types.ts';

/** 酒場で組めるパーティーの人数の上限（#147）。シナリオの中で加わる仲間は、これを超えてよい */
export const PARTY_MAX = 4;

/** シナリオを遊べるパーティーの人数の幅（#147） */
export interface PartyRange {
  min: number;
  max: number;
}

/** シナリオの人数の幅。書いていなければ1人（今のシナリオは、1人と仲間で釣り合うように書かれている） */
export const partyRangeOf = (s: Scenario): PartyRange => s.party ?? { min: 1, max: 1 };

/** n 人のパーティーで、そのシナリオを遊べるか */
export const fitsParty = (s: Scenario, n: number): boolean => {
  const { min, max } = partyRangeOf(s);
  return n >= min && n <= max;
};

/** 人数の幅の見せ方：「1人」「2〜4人」 */
export const partyLabel = ({ min, max }: PartyRange): string =>
  min === max ? `${String(min)}人` : `${String(min)}〜${String(max)}人`;

/** シナリオに書いた人数の幅の問題（シナリオの検査 party-range） */
export function partyProblems(s: Scenario): string[] {
  if (!s.party) return [];
  const { min, max } = s.party;
  const out: string[] = [];
  if (min > max) out.push(`人数の min（${String(min)}）が max（${String(max)}）より大きい`);
  if (max > PARTY_MAX)
    out.push(
      `人数の max（${String(max)}）が、酒場で組める上限（${String(PARTY_MAX)}人）を超えている`,
    );
  return out;
}
