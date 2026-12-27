import type { Card, Character, CharacterBook } from './types.ts';

/** 遊んでいるあいだに見つけた特徴（#161）。by は見つけた人のパーティーの中の位置（0 がリーダー） */
export interface Found {
  feature: string | Card;
  by: number;
}

/** 特徴のカード。id なら共通の特徴（character.json の features）から引き、カードならそのまま */
export function featureOf(book: CharacterBook, f: string | Card): Card {
  if (typeof f !== 'string') return f;
  const card = book.features?.[f];
  if (!card) throw new Error(`特徴 "${f}" がありません`);
  return card;
}

const idOf = (f: string | Card) => (typeof f === 'string' ? f : f.id);

/** 結果に書かれた特徴を、見つけたものとして足す。同じ人が同じ特徴をもう見つけていれば重ねない。見つけたものが無ければ found を付けない */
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

/** 結末で、1人に見せるカード（#201）。by はパーティーの中の位置 */
export interface Offer {
  by: number;
  name: string;
  cards: Card[];
}

/** 結末で、冒険者デッキに加えるか選ばせる特徴を、見つけた人ごとにまとめる（#161・#201）。もう持っているカードは出さず、1枚も無い人は並べない */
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

/** 特徴を付ける。もう付けていれば、そのまま */
export function adopt<T extends Character>(ch: T, card: Card): T {
  const now = ch.features ?? [];
  return now.some((f) => f.id === card.id) ? ch : { ...ch, features: [...now, card] };
}
