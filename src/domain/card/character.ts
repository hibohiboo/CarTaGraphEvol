import type { Card, Character, CharacterBook, Trait } from './types.ts';

export const NAME_MAX = 10;

/** 名前の前後の空白を除き、1〜10文字（見た目の1文字で数える）なら返す */
export function normalizeName(raw: string): string | undefined {
  const name = raw.trim();
  const length = [...new Intl.Segmenter('ja', { granularity: 'grapheme' }).segment(name)].length;
  return length >= 1 && length <= NAME_MAX ? name : undefined;
}

export function traitOf(list: Trait[], id: string): Trait {
  const t = list.find((x) => x.id === id);
  if (!t) throw new Error(`"${id}" がありません`);
  return t;
}

export function cardOf(book: CharacterBook, id: string): Card {
  const c = book.cards[id];
  if (!c) throw new Error(`札 "${id}" がありません`);
  return c;
}

/** キャラクターの手札：生まれ・得意・共通の札 */
export function handOf(book: CharacterBook, ch: Character): Card[] {
  const ids = [
    ...traitOf(book.origins, ch.origin).cards,
    ...traitOf(book.fortes, ch.forte).cards,
    ...book.common,
  ];
  return ids.map((id) => cardOf(book, id));
}

/** 並びから、くじで1つ選ぶ（rnd はテストでくじの目を決めるため） */
function draw<T>(list: readonly T[], rnd: () => number, what: string): T {
  const x = list[Math.floor(rnd() * list.length)];
  if (x === undefined) throw new Error(`${what}の候補がありません`);
  return x;
}

/** 「おまかせ」の名前（#52） */
export const randomName = (book: CharacterBook, rnd: () => number = Math.random): string =>
  draw(book.names, rnd, '名前');

/**
 * 名前だけで冒険者を作る（#52）。生まれと得意は、くじで決める。
 * キャラメイクを作るときに、選べるように戻す。
 */
export const drawCharacter = (
  book: CharacterBook,
  name: string,
  rnd: () => number = Math.random,
): Character => ({
  name,
  origin: draw(book.origins, rnd, '生まれ').id,
  forte: draw(book.fortes, rnd, '得意').id,
});
