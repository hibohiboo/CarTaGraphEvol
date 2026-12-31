import type { Card, Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { characterSchema } from '@cartagraph/schema/game/card.ts';
import { endCardSchema, goneSchema, type Gone } from '@cartagraph/schema/game/memory.ts';
import { readEach } from '@cartagraph/schema/read.ts';
import { isJoined } from '@cartagraph/core/card/character.ts';
import { PARTY_MAX } from '@cartagraph/core/game/party/party.ts';
import { EMPTY_ROSTER, type Roster } from '@cartagraph/core/roster/roster.ts';

const KEY = 'cartagraph.roster';
/** 名簿を作る前（#132 より前）の、1人だけの保存 */
const OLD_KEY = 'cartagraph.character';

/**
 * 元データに無い生まれ・職業を指す冒険者は、名簿に出さない（#100）。
 * パーティーを作る前の保存（current の1人）は、その1人のパーティーにする（#147）。
 * 名簿が無く、前の1人だけの保存があれば、その冒険者を名簿の一人目にする
 */
export function loadRoster(book: CharacterBook): Roster {
  return readRoster(book, readStored(KEY) ?? { list: [readStored(OLD_KEY)], current: 0 });
}

const keyOf = (campaign: string): string => `${KEY}.${campaign}`;

/** 出来合いのパーティーの名簿は、納屋裏の子供たちと混ざらないように、別に持つ（#412） */
export const loadCast = (book: CharacterBook, campaign: string): Roster =>
  readRoster(book, readStored(keyOf(campaign)));

export const saveCast = (campaign: string, r: Roster): void => {
  localStorage.setItem(keyOf(campaign), JSON.stringify(r));
};

function readRoster(book: CharacterBook, stored: unknown): Roster {
  if (typeof stored !== 'object' || stored === null) return EMPTY_ROSTER;
  const { list, current, party, gone, endings, unread } = stored as Stored;
  const before = (unread ?? {}) as Partial<Record<'list' | 'gone', unknown>>;
  const people = sortOut([...arrayOf(list), ...arrayOf(before.list)], (x) => characterOf(book, x));
  const past = sortOut([...arrayOf(gone), ...arrayOf(before.gone)], (x) => goneOf(book, x));
  const cards = readEach(endCardSchema, endings) ?? [];
  const was = Array.isArray(party) ? party : [current];
  return {
    ...(past.read.length > 0
      ? { gone: past.read.map((k) => k.item).toSorted((a, b) => b.at.localeCompare(a.at)) }
      : {}),
    ...(cards.length > 0 ? { endings: cards } : {}),
    ...(people.unread.length + past.unread.length > 0
      ? { unread: { list: people.unread, gone: past.unread } }
      : {}),
    list: people.read.map((k) => k.item),
    party: partyIn(people.read, was),
  };
}

/** 外した冒険者の分だけ位置がずれるので、パーティーの冒険者を、外したあとの名簿で探し直す */
function partyIn(people: { i: number }[], was: unknown[]): number[] {
  const members = [...new Set(was.map((i) => people.findIndex((k) => k.i === i)))]
    .filter((at) => at >= 0)
    .slice(0, PARTY_MAX);
  return members.length === 0 && people.length > 0 ? [0] : members;
}

type Stored = Partial<
  Record<'list' | 'current' | 'party' | 'gone' | 'endings' | 'unread', unknown>
>;

const arrayOf = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);

function sortOut<T>(items: unknown[], readItem: (x: unknown) => T | undefined) {
  const read: { item: T; i: number }[] = [];
  const unread: unknown[] = [];
  for (const [i, x] of items.entries()) {
    const item = readItem(x);
    if (item !== undefined) read.push({ item, i });
    else if (typeof x === 'object' && x !== null) unread.push(x);
  }
  return { read, unread };
}

function goneOf(book: CharacterBook, x: unknown): Gone | undefined {
  const { success, data } = goneSchema.safeParse(x);
  return success && isInBook(book, data.character) ? data : undefined;
}

function characterOf(book: CharacterBook, x: unknown): Character | undefined {
  const { success, data } = characterSchema.safeParse(x);
  if (!success) return undefined;
  return isInBook(book, data) ? refreshed(book, data) : undefined;
}

/** 特徴のカードはそのまま保存しているので、元データを直したら（能力値を足した、など）、読むときに合わせる */
function refreshed(book: CharacterBook, ch: Character): Character {
  const { features, finds } = ch;
  const now = (cards: Card[]) => cards.map((c) => book.features?.[c.id] ?? c);
  return {
    ...ch,
    ...(features ? { features: now(features) } : {}),
    ...(finds ? { finds: finds.map((f) => ({ ...f, cards: now(f.cards) })) } : {}),
  };
}

/** 子供は生まれも職業も持たないので、id が無ければ通す（#218） */
const isListed = (list: { id: string }[], id: string | undefined): boolean =>
  id === undefined || list.some((t) => t.id === id);

function isInBook(book: CharacterBook, ch: Character): boolean {
  if (!isJoined(ch)) return isListed(book.origins, ch.origin) && isListed(book.jobs, ch.job);
  const a = ch.adventurer;
  return (
    book.origins.some((t) => t.id === a.origin) &&
    a.cards.every((id) => book.cards[id]) &&
    a.acts.every((id) => book.acts[id]) &&
    (a.equips ?? []).every((id) => book.equips?.[id])
  );
}

/** 無ければ null、壊れていたら undefined */
function readStored(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return undefined;
  }
}

/** 前の1人だけの保存は、名簿に移ったので消す */
export const saveRoster = (r: Roster): void => {
  localStorage.setItem(KEY, JSON.stringify(r));
  localStorage.removeItem(OLD_KEY);
};
