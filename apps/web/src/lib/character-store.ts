import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';

const KEY = 'cartagraph.character';

/** 保存したキャラクターを読む。元データに無い生まれ・得意を指していたら、無かったことにする */
export function loadCharacter(book: CharacterBook): Character | undefined {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (typeof raw !== 'object' || raw === null) return undefined;
    const { name, origin, forte } = Object.fromEntries(Object.entries(raw));
    if (typeof name !== 'string' || typeof origin !== 'string' || typeof forte !== 'string') {
      return undefined;
    }
    if (!book.origins.some((t) => t.id === origin) || !book.fortes.some((t) => t.id === forte)) {
      return undefined;
    }
    return { name, origin, forte };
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
