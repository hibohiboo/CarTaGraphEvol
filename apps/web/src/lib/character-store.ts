import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { characterSchema } from '@cartagraph/schema/card.ts';

const KEY = 'cartagraph.character';

/** 保存したキャラクターを読む。形が違うか、元データに無い生まれ・得意を指していたら、無かったことにする */
export function loadCharacter(book: CharacterBook): Character | undefined {
  let raw: unknown;
  try {
    raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return undefined;
  }
  const { success, data } = characterSchema.safeParse(raw);
  if (!success) return undefined;
  const known =
    book.origins.some((t) => t.id === data.origin) && book.fortes.some((t) => t.id === data.forte);
  return known ? data : undefined;
}

export const saveCharacter = (ch: Character): void => {
  localStorage.setItem(KEY, JSON.stringify(ch));
};

export const clearCharacter = (): void => {
  localStorage.removeItem(KEY);
};
