import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { characterSchema } from '@cartagraph/schema/game/card.ts';
import { endCardSchema, goneSchema } from '@cartagraph/schema/game/memory.ts';
import { readEach } from '@cartagraph/schema/read.ts';
import { isJoined } from '@cartagraph/core/card/character.ts';
import { PARTY_MAX } from '@cartagraph/core/game/party.ts';
import { EMPTY_ROSTER, type Roster } from './roster.ts';

const KEY = 'cartagraph.roster';
/** 名簿を作る前（#132 より前）の、1人だけの保存 */
const OLD_KEY = 'cartagraph.character';

/**
 * 元データに無い生まれ・職業を指す冒険者は、無かったことにする（#100）。
 * パーティーを作る前の保存（current の1人）は、その1人のパーティーにする（#147）。
 * 名簿が無く、前の1人だけの保存があれば、その冒険者を名簿の一人目にする
 */
export function loadRoster(book: CharacterBook): Roster {
  const stored = readStored(KEY) ?? { list: [readStored(OLD_KEY)], current: 0 };
  if (typeof stored !== 'object') return EMPTY_ROSTER;
  const { list, current, party, gone, endings } = stored as Partial<
    Record<'list' | 'current' | 'party' | 'gone' | 'endings', unknown>
  >;
  // 外した冒険者の分だけ位置がずれるので、パーティーの冒険者を、外したあとの名簿で探し直す
  const kept = (Array.isArray(list) ? list : []).flatMap((x, i) => {
    const ch = characterOf(book, x);
    return ch ? [{ ch, i }] : [];
  });
  const was = Array.isArray(party) ? party : [current];
  const members = [...new Set(was.map((i) => kept.findIndex((k) => k.i === i)))]
    .filter((at) => at >= 0)
    .slice(0, PARTY_MAX);
  return {
    ...goneAndEndingsOf(book, gone, endings),
    list: kept.map((k) => k.ch),
    party: members.length === 0 && kept.length > 0 ? [0] : members,
  };
}

/** 読めないものは、無かったことにする */
function goneAndEndingsOf(book: CharacterBook, gone: unknown, endings: unknown): Partial<Roster> {
  const past = (readEach(goneSchema, gone) ?? []).filter((g) => isInBook(book, g.character));
  const cards = readEach(endCardSchema, endings) ?? [];
  return {
    ...(past.length > 0 ? { gone: past } : {}),
    ...(cards.length > 0 ? { endings: cards } : {}),
  };
}

function characterOf(book: CharacterBook, x: unknown): Character | undefined {
  const { success, data } = characterSchema.safeParse(x);
  if (!success) return undefined;
  return isInBook(book, data) ? data : undefined;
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
