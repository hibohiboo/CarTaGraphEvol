import type { Character } from '@cartagraph/core/card/types.ts';

/** 冒険者の名簿（#132）：登録した冒険者と、いま使っている冒険者の位置 */
export interface Roster {
  list: Character[];
  current: number;
}

export const EMPTY_ROSTER: Roster = { list: [], current: 0 };

/** いま使っている冒険者。名簿が空なら無い */
export const currentOf = (r: Roster): Character | undefined => r.list[r.current];

/** 新しく登録した冒険者を名簿の最後に足し、その冒険者を使う */
export const addTo = (r: Roster, ch: Character): Roster => ({
  list: [...r.list, ch],
  current: r.list.length,
});

/** 名簿の i 番目の冒険者に替える。名簿に無い位置なら替えない */
export const pickFrom = (r: Roster, i: number): Roster =>
  i >= 0 && i < r.list.length ? { ...r, current: i } : r;

/** いま使っている冒険者を名簿から外し、最初の冒険者を使う。最後の1人なら空になる */
export const removeCurrent = (r: Roster): Roster => ({
  list: r.list.filter((_, i) => i !== r.current),
  current: 0,
});
