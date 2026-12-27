import type { Card, Character, CharacterBook, Job, Joined, Kind, Trait } from './types.ts';

export const NAME_MAX = 10;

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

export const vitalsLabel = (t: Trait | Job): string =>
  'hp' in t ? `HP ${String(t.hp)}${t.mp > 0 ? `・MP ${String(t.mp)}` : ''}・` : '';

export const isJoined = (ch: Character): ch is Joined => 'adventurer' in ch;

export const isChild = (ch: Character): boolean =>
  !isJoined(ch) && ch.origin === undefined && ch.job === undefined;

export function originOf(book: CharacterBook, ch: Character): Trait {
  const id = isJoined(ch) ? ch.adventurer.origin : ch.origin;
  return id === undefined ? book.child.origin : traitOf(book.origins, id);
}

export function jobOf(book: CharacterBook, ch: Character): Job {
  if (!isJoined(ch)) return ch.job === undefined ? book.child.job : traitOf(book.jobs, ch.job);
  const { origin: _, ...values } = ch.adventurer;
  return { id: '', name: '仲間', text: ch.text, ...values };
}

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

export function handOf(book: CharacterBook, ch: Character): Card[] {
  const ids = [...originOf(book, ch).cards, ...jobOf(book, ch).cards, ...book.common];
  return [...ids.map((id) => cardOf(book, id)), ...(ch.features ?? [])];
}

function drawOne<T>(list: readonly T[], rnd: () => number, what: string): T {
  const x = list[Math.floor(rnd() * list.length)];
  if (x === undefined) throw new Error(`${what}の候補がありません`);
  return x;
}

export const randomName = (book: CharacterBook, rnd: () => number = Math.random): string =>
  drawOne(book.names, rnd, '名前');

export const drawCharacter = (
  book: CharacterBook,
  name: string,
  rnd: () => number = Math.random,
): Character => ({
  name,
  origin: drawOne(book.origins, rnd, '生まれ').id,
  job: drawOne(book.jobs, rnd, '職業').id,
});

export function dealFrom<T>(list: readonly T[], n: number, rnd: () => number = Math.random): T[] {
  const rest = [...list];
  const out: T[] = [];
  while (out.length < n && rest.length > 0) {
    out.push(...rest.splice(Math.floor(rnd() * rest.length), 1));
  }
  return out;
}

export const DEAL_SIZE = 2;

export const dealChoices = (
  book: CharacterBook,
  rnd: () => number = Math.random,
): { origins: Trait[]; jobs: Job[] } => ({
  origins: dealFrom(book.origins, DEAL_SIZE, rnd),
  jobs: dealFrom(book.jobs, DEAL_SIZE, rnd),
});

export type Abilities = Partial<Record<Kind, number>>;

export function abilitiesOf(book: CharacterBook, ch: Character): Abilities {
  return countKinds(handOf(book, ch));
}

/** 仮の値（#161） */
export const ABILITY_MAX = 4;

export function countKinds(cards: Card[]): Abilities {
  const out: Abilities = {};
  for (const c of cards) out[c.kind] = Math.min((out[c.kind] ?? 0) + 1, ABILITY_MAX);
  return out;
}

export interface Stats {
  abilities: Abilities;
  hp: number;
  mp: number;
  speed: number;
}

export function statsOf(book: CharacterBook, ch: Character): Stats {
  const { hp, mp, speed } = jobOf(book, ch);
  return { abilities: abilitiesOf(book, ch), hp, mp, speed };
}
