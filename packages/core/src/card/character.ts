import type { Card, Character, CharacterBook, Kind, Trait } from './types.ts';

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

/** 並びから、ランダムに1つ選ぶ（rnd はテストで選ばれるものを決めるため） */
function draw<T>(list: readonly T[], rnd: () => number, what: string): T {
  const x = list[Math.floor(rnd() * list.length)];
  if (x === undefined) throw new Error(`${what}の候補がありません`);
  return x;
}

/** 「おまかせ」の名前（#52） */
export const randomName = (book: CharacterBook, rnd: () => number = Math.random): string =>
  draw(book.names, rnd, '名前');

/**
 * 名前だけで冒険者を作る（#52）。生まれと得意は、ランダムに決める。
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

/** 系統ごとの能力値（#72）。書いていない系統は 0 */
export type Abilities = Partial<Record<Kind, number>>;

/**
 * 能力値（#72）：手札（生まれ・得意・共通の札）にある、その系統の札の枚数。
 * 判定では、出した場面の札の系統の能力値を 2d6 に足す。データには書かず、手札から数える。
 */
export function abilitiesOf(book: CharacterBook, ch: Character): Abilities {
  return kindsOf(handOf(book, ch));
}

/** 札を系統ごとに数える。仲間の冒険者証では、その仲間の札から数える（#76） */
export function kindsOf(cards: Card[]): Abilities {
  const out: Abilities = {};
  for (const c of cards) out[c.kind] = (out[c.kind] ?? 0) + 1;
  return out;
}
