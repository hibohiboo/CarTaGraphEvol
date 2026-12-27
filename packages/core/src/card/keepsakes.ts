import type { Character, Keepsake } from './types.ts';

/** by は、パーティーの中の位置（0 がリーダー） */
export interface FoundKeepsake {
  card: Keepsake;
  by: number;
}

export const addKeepsakes = (have: Keepsake[], cards: Keepsake[]): Keepsake[] =>
  cards.reduce((all, c) => (all.some((h) => h.id === c.id) ? all : [...all, c]), have);

export function findKeepsakes(
  found: FoundKeepsake[] | undefined,
  cards: Keepsake[] | undefined,
  by: number,
): { keepsakes?: FoundKeepsake[] } {
  const all = [...(found ?? []), ...(cards ?? []).map((card) => ({ card, by }))];
  return all.length === 0 ? {} : { keepsakes: all };
}

export interface Keeping {
  by: number;
  name: string;
  cards: Keepsake[];
}

export const keepingsOf = (found: FoundKeepsake[] | undefined, members: Character[]): Keeping[] =>
  members.flatMap(({ name }, by) => {
    const mine = (found ?? []).filter((f) => f.by === by).map((f) => f.card);
    return mine.length > 0 ? [{ by, name, cards: addKeepsakes([], mine) }] : [];
  });
