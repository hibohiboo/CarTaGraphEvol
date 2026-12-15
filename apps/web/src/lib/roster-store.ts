import type { Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { characterSchema } from '@cartagraph/schema/game/card.ts';
import { EMPTY_ROSTER, type Roster } from './roster.ts';

const KEY = 'cartagraph.roster';
/** 名簿を作る前（#132 より前）の、1人だけの保存 */
const OLD_KEY = 'cartagraph.character';

/**
 * 保存した名簿を読む（#132）。形が違う冒険者や、元データに無い生まれ・職業を指す冒険者は、
 * 無かったことにする（得意で作った冒険者など。#100）。
 * 名簿が無く、前の1人だけの保存があれば、その冒険者を名簿の一人目にする。
 */
export function loadRoster(book: CharacterBook): Roster {
  const stored = readStored(KEY) ?? { list: [readStored(OLD_KEY)], current: 0 };
  if (typeof stored !== 'object') return EMPTY_ROSTER;
  const { list, current } = stored as { list?: unknown; current?: unknown };
  // 外した冒険者の分だけ位置がずれるので、使っていた冒険者を、外したあとの名簿で探し直す
  const kept = (Array.isArray(list) ? list : []).flatMap((x, i) => {
    const ch = characterOf(book, x);
    return ch ? [{ ch, i }] : [];
  });
  const at = kept.findIndex((k) => k.i === current);
  return { list: kept.map((k) => k.ch), current: Math.max(at, 0) };
}

function characterOf(book: CharacterBook, x: unknown): Character | undefined {
  const { success, data } = characterSchema.safeParse(x);
  if (!success) return undefined;
  const known =
    book.origins.some((t) => t.id === data.origin) && book.jobs.some((t) => t.id === data.job);
  return known ? data : undefined;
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
