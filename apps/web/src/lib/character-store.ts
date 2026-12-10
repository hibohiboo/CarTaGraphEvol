import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { characterSchema } from '@cartagraph/schema/game/card.ts';

const KEY = 'cartagraph.character';

/** 保存したキャラクターを読む。形が違うか、元データに無い生まれ・職業を指していたら、無かったことにする（得意で作った冒険者は、作り直しになる。#100） */
export function loadCharacter(book: CharacterBook): Character | undefined {
  const { success, data } = characterSchema.safeParse(readStored(KEY));
  if (!success) return undefined;
  const known =
    book.origins.some((t) => t.id === data.origin) && book.jobs.some((t) => t.id === data.job);
  return known ? data : undefined;
}

/** localStorage の JSON を読む。無ければ null、壊れていたら undefined */
function readStored(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return undefined;
  }
}

export const saveCharacter = (ch: Character): void => {
  localStorage.setItem(KEY, JSON.stringify(ch));
};

export const clearCharacter = (): void => {
  localStorage.removeItem(KEY);
};
