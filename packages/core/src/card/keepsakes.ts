import type { Character, Keepsake } from './types.ts';

/** 遊んでいるあいだに見つけた思い出のカード（#222）。by は見つけた人のパーティーの中の位置（0 がリーダー） */
export interface FoundKeepsake {
  card: Keepsake;
  by: number;
}

/** まだ持っていない思い出のカードだけを足す。足すものが無ければ、同じ並びを返す */
export const addKeepsakes = (have: Keepsake[], cards: Keepsake[]): Keepsake[] =>
  cards.reduce((all, c) => (all.some((h) => h.id === c.id) ? all : [...all, c]), have);

/** 結果に書かれた思い出のカードを、見つけたものとして足す。見つけたものが無ければ keepsakes を付けない */
export function findKeepsakes(
  found: FoundKeepsake[] | undefined,
  cards: Keepsake[] | undefined,
  by: number,
): { keepsakes?: FoundKeepsake[] } {
  const all = [...(found ?? []), ...(cards ?? []).map((card) => ({ card, by }))];
  return all.length === 0 ? {} : { keepsakes: all };
}

/** 1人が、この冒険で見つけた思い出のカード */
export interface Keeping {
  by: number;
  name: string;
  cards: Keepsake[];
}

/** 結末で見せる思い出のカードを、見つけた人ごとにまとめる。1枚も無い人は並べない */
export const keepingsOf = (found: FoundKeepsake[] | undefined, members: Character[]): Keeping[] =>
  members.flatMap(({ name }, by) => {
    const mine = (found ?? []).filter((f) => f.by === by).map((f) => f.card);
    return mine.length > 0 ? [{ by, name, cards: addKeepsakes([], mine) }] : [];
  });
