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
 * 保存した名簿を読む（#132）。形が違う冒険者や、元データに無い生まれ・職業を指す冒険者は、
 * 無かったことにする（得意で作った冒険者など。#100）。
 * パーティー（#147）は party に位置の並びで残す。パーティーを作る前の保存（current の1人）は、その1人のパーティーにする。
 * 名簿が無く、前の1人だけの保存があれば、その冒険者を名簿の一人目にする。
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
    ...heldOf(book, gone, endings),
    list: kept.map((k) => k.ch),
    party: members.length === 0 && kept.length > 0 ? [0] : members,
  };
}

/** 酒場に残るもの：旅を終えた冒険者（#209）と、結末カード（#211）。読めないものは無かったことにし、何も無ければ項目を作らない */
function heldOf(book: CharacterBook, gone: unknown, endings: unknown): Partial<Roster> {
  const past = (readEach(goneSchema, gone) ?? []).filter((g) => knows(book, g.character));
  const cards = readEach(endCardSchema, endings) ?? [];
  return {
    ...(past.length > 0 ? { gone: past } : {}),
    ...(cards.length > 0 ? { endings: cards } : {}),
  };
}

function characterOf(book: CharacterBook, x: unknown): Character | undefined {
  const { success, data } = characterSchema.safeParse(x);
  if (!success) return undefined;
  return knows(book, data) ? data : undefined;
}

/** 並びにあるか。まだ持っていなければ、あるとみる */
const has = (list: { id: string }[], id: string | undefined): boolean =>
  id === undefined || list.some((t) => t.id === id);

/** 元データに、冒険者の生まれ・職業があるか（子供は、どちらも持たない。#218）。仲間から加わった冒険者（#147）なら、カード・技・装備があるか */
function knows(book: CharacterBook, ch: Character): boolean {
  if (!isJoined(ch)) return has(book.origins, ch.origin) && has(book.jobs, ch.job);
  const a = ch.adventurer;
  return (
    book.origins.some((t) => t.id === a.origin) &&
    a.cards.every((id) => book.cards[id]) &&
    a.acts.every((id) => book.acts[id]) &&
    (a.equips ?? []).every((id) => book.equips?.[id])
  );
}

/** localStorage の JSON を読む。無ければ null、壊れていたら undefined */
function readStored(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return undefined;
  }
}

/** 名簿を残す。前の1人だけの保存は、名簿に移ったので消す */
export const saveRoster = (r: Roster): void => {
  localStorage.setItem(KEY, JSON.stringify(r));
  localStorage.removeItem(OLD_KEY);
};
