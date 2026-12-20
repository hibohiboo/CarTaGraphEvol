import type { Card, Character, CharacterBook } from './types.ts';

/** 遊んでいるあいだに見つけた特徴（#161）。by は見つけた人のパーティーの中の位置（0 がリーダー） */
export interface Found {
  feature: string | Card;
  by: number;
}

/** 特徴の札。id なら共通の特徴（character.json の features）から引き、札ならそのまま */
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

/** 結末で採るか選ばせる特徴（#161）。members はパーティーの並び。もう付けている特徴は出さない */
export function choicesOf(
  book: CharacterBook,
  found: Found[] | undefined,
  members: Character[],
): { card: Card; by: number }[] {
  return (found ?? [])
    .map(({ feature, by }) => ({ card: featureOf(book, feature), by }))
    .filter(({ card, by }) => !(members[by]?.features ?? []).some((f) => f.id === card.id));
}

/** 特徴を付ける。もう付けていれば、そのまま */
export function adopt<T extends Character>(ch: T, card: Card): T {
  const now = ch.features ?? [];
  return now.some((f) => f.id === card.id) ? ch : { ...ch, features: [...now, card] };
}
