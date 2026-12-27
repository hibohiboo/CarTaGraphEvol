import type { Card, Character, CharacterBook, Job, Joined, Kind, Trait } from './types.ts';

export const NAME_MAX = 10;

/** 名前の前後の空白を除き、1〜10文字（見た目の1文字で数える）なら返す */
export function normalizeName(raw: string): string | undefined {
  const name = raw.trim();
  const length = [...new Intl.Segmenter('ja', { granularity: 'grapheme' }).segment(name)].length;
  return length >= 1 && length <= NAME_MAX ? name : undefined;
}

export function traitOf<T extends Trait>(list: T[], id: string): T {
  const t = list.find((x) => x.id === id);
  if (!t) throw new Error(`"${id}" がありません`);
  return t;
}

/** 職業なら HP・MP を「HP 6・MP 2・」の形で、生まれなら空で返す（ルールブックと登録のカードで使う。#100） */
export const vitalsLabel = (t: Trait | Job): string =>
  'hp' in t ? `HP ${String(t.hp)}${t.mp > 0 ? `・MP ${String(t.mp)}` : ''}・` : '';

/** シナリオの仲間から加わった冒険者か（#147） */
export const isJoined = (ch: Character): ch is Joined => 'adventurer' in ch;

/** 子供か（#218）：生まれも職業も、まだ持たない */
export const isChild = (ch: Character): boolean =>
  !isJoined(ch) && ch.origin === undefined && ch.job === undefined;

/** 冒険者の生まれ。仲間から加わった冒険者（#147）は、シナリオに書いた生まれ（#159）。子供（#218）は、育ったところ */
export function originOf(book: CharacterBook, ch: Character): Trait {
  const id = isJoined(ch) ? ch.adventurer.origin : ch.origin;
  return id === undefined ? book.child.origin : traitOf(book.origins, id);
}

/** 冒険者の職業（#100）。子供（#218）は、職業の代わりの値。仲間から加わった冒険者（#147）は、シナリオに書いた冒険者の値を「仲間」の職業とみる */
export function jobOf(book: CharacterBook, ch: Character): Job {
  if (!isJoined(ch)) return ch.job === undefined ? book.child.job : traitOf(book.jobs, ch.job);
  const { origin: _, ...values } = ch.adventurer;
  return { id: '', name: '仲間', text: ch.text, ...values };
}

/**
 * 冒険者の素性の1行：「港町生まれの剣士」。
 * 仲間から加わった冒険者は「山の村生まれ、街道の護衛で加わった仲間」（#147・#159）、子供は「農村の子供」（#218）
 */
export function profileOf(book: CharacterBook, ch: Character): string {
  const from = originOf(book, ch).name;
  if (isJoined(ch)) return `${from}生まれ、${ch.from}で加わった仲間`;
  return `${from}${isChild(ch) ? '' : '生まれ'}の${jobOf(book, ch).name}`;
}

export function cardOf(book: CharacterBook, id: string): Card {
  const c = book.cards[id];
  if (!c) throw new Error(`カード "${id}" がありません`);
  return c;
}

/** キャラクターの手札：生まれ・職業・共通のカードと、付けた特徴のカード（#161） */
export function handOf(book: CharacterBook, ch: Character): Card[] {
  const ids = [...originOf(book, ch).cards, ...jobOf(book, ch).cards, ...book.common];
  return [...ids.map((id) => cardOf(book, id)), ...(ch.features ?? [])];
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
 * 名前だけで冒険者を作る（#52）。生まれと職業は、ランダムに決める。
 * 一人目の登録に使う。二人目からは、配ったカードから選ぶ（dealChoices。#132）
 */
export const drawCharacter = (
  book: CharacterBook,
  name: string,
  rnd: () => number = Math.random,
): Character => ({
  name,
  origin: draw(book.origins, rnd, '生まれ').id,
  job: draw(book.jobs, rnd, '職業').id,
});

/** 並びから、重ならずに n 個引く。並びが n より短ければ、ある分だけ */
export function dealFrom<T>(list: readonly T[], n: number, rnd: () => number = Math.random): T[] {
  const rest = [...list];
  const out: T[] = [];
  while (out.length < n && rest.length > 0) {
    out.push(...rest.splice(Math.floor(rnd() * rest.length), 1));
  }
  return out;
}

/** 二人目からの登録で、生まれ・職業のカードを何枚ずつ配るか（#132） */
export const DEAL_SIZE = 2;

/** 二人目からの登録（#132）：生まれと職業のカードを DEAL_SIZE 枚ずつ配る。それぞれから1枚選ぶ */
export const dealChoices = (
  book: CharacterBook,
  rnd: () => number = Math.random,
): { origins: Trait[]; jobs: Job[] } => ({
  origins: dealFrom(book.origins, DEAL_SIZE, rnd),
  jobs: dealFrom(book.jobs, DEAL_SIZE, rnd),
});

/** 種類ごとの能力値（#72）。書いていない種類は 0 */
export type Abilities = Partial<Record<Kind, number>>;

/**
 * 能力値（#72）：手札（生まれ・職業・共通のカード）にある、その種類のカードの枚数。
 * 判定では、出したシーンのカードの種類の能力値を 2d6 に足す。データには書かず、手札から数える。
 */
export function abilitiesOf(book: CharacterBook, ch: Character): Abilities {
  return kindsOf(handOf(book, ch));
}

/** 能力値の上限（#161、仮）。特徴のカードを集めても、これより上がらない */
export const ABILITY_MAX = 4;

/** カードを種類ごとに数える。仲間の冒険者証では、その仲間のカードから数える（#76）。上限は ABILITY_MAX */
export function kindsOf(cards: Card[]): Abilities {
  const out: Abilities = {};
  for (const c of cards) out[c.kind] = Math.min((out[c.kind] ?? 0) + 1, ABILITY_MAX);
  return out;
}

/** 冒険者の基本の値（#100）：能力値と、HP・MP の最大、戦闘の速さ（#102） */
export interface Stats {
  abilities: Abilities;
  hp: number;
  mp: number;
  speed: number;
}

/** 冒険者の基本の値。HP・MP は職業から、能力値は手札から（#72・#100） */
export function statsOf(book: CharacterBook, ch: Character): Stats {
  const { hp, mp, speed } = jobOf(book, ch);
  return { abilities: abilitiesOf(book, ch), hp, mp, speed };
}
