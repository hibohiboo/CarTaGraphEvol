import type { Abilities, Ability } from '@cartagraph/schema/game/card.ts';
import { grownJob, isGrower } from './growth.ts';
import { signed } from '../signed.ts';
import type { Birth, Card, Character, CharacterBook, Job, Joined, Kind, Trait } from './types.ts';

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

export const birthOf = (book: CharacterBook, ch: Character): Birth | undefined =>
  isJoined(ch) ? undefined : book.births.find((b) => b.id === ch.birth);

export function originOf(book: CharacterBook, ch: Character): Trait {
  const id = isJoined(ch) ? ch.adventurer.origin : ch.origin;
  return id === undefined ? book.child.origin : traitOf(book.origins, id);
}

export function jobOf(book: CharacterBook, ch: Character): Job {
  if (isGrower(ch)) return grownJob(book, traitOf(book.jobs, ch.job), ch.grown);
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

/** シナリオには種類だけを書けばよいように、使う能力値は種類から決める */
const ABILITY_OF: Record<Kind, Ability> = {
  力わざ: '筋力',
  身のこなし: '敏捷',
  知恵: '知力',
  話術: '魅力',
  観察: '知覚',
};

const ABILITIES = Object.values(ABILITY_OF);

const isKind = (k: string): k is Kind => k in ABILITY_OF;
const KINDS = Object.keys(ABILITY_OF).filter(isKind);

export const abilityOf = (kind: Kind): Ability => ABILITY_OF[kind];

export const ABILITY_BASE = 3;
export const ABILITY_MIN = 1;
export const ABILITY_PER_BONUS = 3;

export function abilitiesOf(book: CharacterBook, ch: Character): Abilities {
  const base = jobOf(book, ch).abilities ?? {};
  const cards = handOf(book, ch);
  return Object.fromEntries(
    ABILITIES.map((a) => {
      const sum = cards.reduce((n, c) => n + (c.up?.[a] ?? 0), base[a] ?? ABILITY_BASE);
      return [a, Math.max(ABILITY_MIN, sum)];
    }),
  );
}

const bonusIn = (abilities: Abilities, a: Ability): number =>
  Math.ceil((abilities[a] ?? ABILITY_BASE) / ABILITY_PER_BONUS);

export const bonusFor = (stats: Stats, kind: Kind): number =>
  bonusIn(stats.abilities, abilityOf(kind));

export const abilityLines = (abilities: Abilities): { kind: Kind; text: string }[] =>
  KINDS.map((kind) => {
    const a = abilityOf(kind);
    const value = String(abilities[a] ?? ABILITY_BASE);
    return { kind, text: `${a} ${value}（${signed(bonusIn(abilities, a))}）` };
  });

export const upText = (card: Card): string =>
  [
    ...ABILITIES.map((a) => [a, card.up?.[a]] as const),
    ['HP', card.hp] as const,
    ['ダメージ', card.power] as const,
  ]
    .flatMap(([name, n]) => (n ? [`${name}${signed(n)}`] : []))
    .join('・');

export interface Stats {
  abilities: Abilities;
  hp: number;
  mp: number;
  speed: number;
  /** カードで増えるダメージ */
  power?: number;
  birth?: Birth;
}

export function statsOf(book: CharacterBook, ch: Character): Stats {
  const { hp, mp, speed } = jobOf(book, ch);
  const birth = birthOf(book, ch);
  const cards = handOf(book, ch);
  const power = cards.reduce((n, c) => n + (c.power ?? 0), 0);
  return {
    abilities: abilitiesOf(book, ch),
    hp: cards.reduce((n, c) => n + (c.hp ?? 0), hp),
    mp,
    speed,
    ...(power > 0 ? { power } : {}),
    ...(birth ? { birth } : {}),
  };
}

export function fillText(text: string, book: CharacterBook, ch: Character): string {
  return text
    .replaceAll('{名前}', ch.name)
    .replaceAll('{生まれ}', originOf(book, ch).name)
    .replaceAll('{職業}', jobOf(book, ch).name);
}
