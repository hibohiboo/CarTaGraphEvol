import type { Card, Character, CharacterBook } from './types.ts';

/** by は、パーティーの中の位置（0 がリーダー） */
export interface Found {
  feature: string | Card;
  by: number;
}

export function featureOf(book: CharacterBook, f: string | Card): Card {
  if (typeof f !== 'string') return f;
  const card = book.features?.[f];
  if (!card) throw new Error(`特徴 "${f}" がありません`);
  return card;
}

const idOf = (f: string | Card) => (typeof f === 'string' ? f : f.id);

export function findFeatures(
  found: Found[] | undefined,
  features: (string | Card)[] | undefined,
  by: number,
): { found?: Found[] } {
  const seen = found ?? [];
  const fresh = (features ?? []).filter(
    (f) => !seen.some((s) => s.by === by && idOf(s.feature) === idOf(f)),
  );
  return seen.length + fresh.length === 0
    ? {}
    : { found: [...seen, ...fresh.map((feature) => ({ feature, by }))] };
}

/** by は、パーティーの中の位置（0 がリーダー） */
export interface Offer {
  by: number;
  name: string;
  cards: Card[];
}

export function offersOf(
  book: CharacterBook,
  found: Found[] | undefined,
  members: Character[],
): Offer[] {
  return members.flatMap((m, by) => {
    const cards = (found ?? [])
      .filter((f) => f.by === by)
      .map((f) => featureOf(book, f.feature))
      .filter((card) => !(m.features ?? []).some((f) => f.id === card.id));
    return cards.length > 0 ? [{ by, name: m.name, cards }] : [];
  });
}

export function adopt<T extends Character>(ch: T, card: Card): T {
  const now = ch.features ?? [];
  return now.some((f) => f.id === card.id) ? ch : { ...ch, features: [...now, card] };
}
