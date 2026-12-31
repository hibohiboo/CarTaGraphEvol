import { PARTY_MAX } from '../game/party/party.ts';
import { isChild, isJoined } from '../card/character.ts';
import { gainXp } from '../card/growth.ts';
import { adopt } from '../card/features.ts';
import { addKeepsakes } from '../card/keepsakes.ts';
import type { EndCard, Gone } from '@cartagraph/schema/game/memory.ts';
import type { Card, Character, CharacterBook, Face, Joined } from '../card/types.ts';
import { leftOf, memoryId, type Ending } from './memories.ts';

/** party は名簿の中の位置の並びで、先頭がリーダー */
export interface Roster {
  list: Character[];
  party: number[];
  /** 新しい順 */
  gone?: Gone[];
  /** 酒場が持つので、冒険者がいなくなっても残る。新しい順 */
  endings?: EndCard[];
  /** いまの元データでは読めない冒険者。元データが戻れば名簿に戻せるように、保存したままの形で持つ（#257） */
  unread?: { list: unknown[]; gone: unknown[] };
}

export const EMPTY_ROSTER: Roster = { list: [], party: [] };

export const withIds = (r: Roster, newId: () => string): Roster =>
  r.list.every((ch) => ch.id)
    ? r
    : { ...r, list: r.list.map((ch) => (ch.id ? ch : { ...ch, id: newId() })) };

export const leaderOf = (r: Roster): Character | undefined =>
  r.party[0] === undefined ? undefined : r.list[r.party[0]];

export const partyOf = (r: Roster): Character[] =>
  r.party.flatMap((i) => (r.list[i] ? [r.list[i]] : []));

export const addTo = (r: Roster, ch: Character): Roster => ({
  ...r,
  list: [...r.list, ch],
  party: r.party.length < PARTY_MAX ? [...r.party, r.list.length] : r.party,
});

/** キャンペーンの話は1人で受けるので、その子一人のパーティーにする（#218） */
export const startWith = (r: Roster, child: Character): Roster => ({
  ...r,
  list: [...r.list, child],
  party: [r.list.length],
});

/** 納屋裏で遊べるのは、キャンペーンの子供だけ */
export const childrenIn = (r: Roster): number[] =>
  r.list.flatMap((ch, i) => (isChild(ch) ? [i] : []));

/** リーダーが子供でなければ、最後に始めた子供にする */
export function playerIn(r: Roster): number | undefined {
  const children = childrenIn(r);
  return children.find((i) => i === r.party[0]) ?? children.at(-1);
}

export const playAs = (r: Roster, i: number): Roster => ({ ...r, party: [i] });

const isSameCompanion = (a: Character, b: Joined): boolean =>
  isJoined(a) && a.name === b.name && a.from === b.from;

/** もう登録している仲間と、旅を終えた仲間（#209）は重ねない */
export const joinRoster = (r: Roster, joined: Joined[]): Roster =>
  joined.reduce(
    (acc, j) =>
      [...acc.list, ...(acc.gone ?? []).map((g) => g.character)].some((ch) =>
        isSameCompanion(ch, j),
      )
        ? acc
        : addTo(acc, j),
    r,
  );

export const canJoin = (r: Roster, i: number): boolean =>
  !r.party.includes(i) && r.party.length < PARTY_MAX && i >= 0 && i < r.list.length;

/** 最後の1人は外さない */
export function toggleMember(r: Roster, i: number): Roster {
  if (r.party.includes(i)) {
    return r.party.length > 1 ? { ...r, party: r.party.filter((x) => x !== i) } : r;
  }
  return canJoin(r, i) ? { ...r, party: [...r.party, i] } : r;
}

/** 位置がずれるので、パーティーの位置を付け直す */
export function removeAt(r: Roster, gone: number): Roster {
  const list = r.list.filter((_, i) => i !== gone);
  const party = r.party.filter((i) => i !== gone).map((i) => (i > gone ? i - 1 : i));
  return { ...r, list, party: party.length === 0 && list.length > 0 ? [0] : party };
}

export const roleOf = (r: Roster, i: number): string => {
  const at = r.party.indexOf(i);
  if (at === 0) return 'リーダー';
  return at > 0 ? 'パーティー' : '控え';
};

export const bury = (r: Roster, ids: string[], last: Omit<Gone, 'character'>): Roster =>
  ids.reduceRight((acc, id) => {
    const at = acc.list.findIndex((c) => c.id === id);
    const character = acc.list[at];
    if (!character) return acc;
    return { ...removeAt(acc, at), gone: [{ character, ...last }, ...(acc.gone ?? [])] };
  }, r);

/** 同じ結末のカードがもうあれば重ねず、着いた人だけを書き足す（#211） */
export function fileEnding(r: Roster, card: EndCard): Roster {
  const cards = r.endings ?? [];
  const old = cards.find((c) => c.scenario === card.scenario && c.beat === card.beat);
  if (!old) return { ...r, endings: [card, ...cards] };
  const who = [...new Set([...old.who, ...card.who])];
  if (who.length === old.who.length) return r;
  return { ...r, endings: cards.map((c) => (c === old ? { ...c, who } : c)) };
}

export function changeById(r: Roster, id: string, f: (ch: Character) => Character): Roster {
  const list = r.list.map((ch) => (ch.id === id ? f(ch) : ch));
  return list.every((ch, i) => ch === r.list[i]) ? r : { ...r, list };
}

/** 決めずに離れても、冒険者証で選べるようにする（#220）。前の冒険から持っているカードは重ねない */
export const holdFinds = (r: Roster, e: Ending): Roster =>
  e.offers.reduce((acc, { by, cards }) => {
    const who = e.members[by]?.id;
    if (!who || e.kept[by]) return acc;
    const id = memoryId(e.run, who);
    return changeById(acc, who, (ch) => {
      const held = ch.finds ?? [];
      const fresh = leftOf(
        cards,
        held.flatMap((f) => f.cards),
      );
      return fresh.length === 0
        ? ch
        : { ...ch, finds: [...held, { id, title: e.title, cards: fresh }] };
    });
  }, r);

export const keepKeepsakes = (r: Roster, e: Ending): Roster =>
  e.keepings.reduce((acc, { by, cards }) => {
    const who = e.members[by]?.id;
    if (!who) return acc;
    return changeById(acc, who, (ch) => {
      const have = ch.keepsakes ?? [];
      const keepsakes = addKeepsakes(have, cards);
      return keepsakes === have ? ch : { ...ch, keepsakes };
    });
  }, r);

export const keepGrants = (r: Roster, e: Ending): Roster =>
  e.grants.reduce((acc, { by, cards }) => {
    const who = e.members[by]?.id;
    return who ? changeById(acc, who, (ch) => cards.reduce(adopt, ch)) : acc;
  }, r);

/** 見せたカードは決めたことにし、前の冒険から持っている同じカードも、もう選ばせない（#220） */
export const decideFinds = (r: Roster, who: string, shown: Card[], picked: Card[]): Roster =>
  changeById(r, who, (ch) => {
    const { finds = [], ...rest } = picked.reduce(adopt, ch);
    const left = finds
      .map((f) => ({ ...f, cards: leftOf(f.cards, shown) }))
      .filter((f) => f.cards.length > 0);
    return left.length > 0 ? { ...rest, finds: left } : rest;
  });

export const changeAt = (r: Roster, i: number, f: (ch: Character) => Character): Roster => ({
  ...r,
  list: r.list.map((c, j) => (j === i ? f(c) : c)),
});

export const withFace = (r: Roster, i: number, face: Face): Roster =>
  changeAt(r, i, (c) => ({ ...c, face }));

export const withBirth = (r: Roster, i: number, birth: string): Roster => ({
  ...r,
  list: r.list.map((c, j) => (j === i && !isJoined(c) ? { ...c, birth } : c)),
});

/** 同じ結末カードからは、1度しか入らない（#416） */
export const hasEnding = (r: Roster, { scenario, beat }: Pick<EndCard, 'scenario' | 'beat'>) =>
  (r.endings ?? []).some((c) => c.scenario === scenario && c.beat === beat);

function gainFrom(filed: Roster, before: Roster, e: Ending, book: CharacterBook): Roster {
  const { xp } = e;
  if (xp === undefined || hasEnding(before, e)) return filed;
  return e.members.reduce(
    (acc, { id }) => (id ? changeById(acc, id, (ch) => gainXp(book, ch, xp)) : acc),
    filed,
  );
}

/** trial は、GM モードで試したとき（ベルハイムを除く。決定 0080）。依頼を済ませず（#211）、亡くなっても名簿に残す（#259） */
export function finishAdventure(
  r: Roster,
  e: Ending,
  at: string,
  trial: boolean,
  book: CharacterBook,
): Roster {
  const last = { title: e.title, end: e.end, at };
  const who = e.members.flatMap((m) => m.id ?? []);
  const filed = trial
    ? r
    : fileEnding(r, { scenario: e.scenario, beat: e.beat, who, ...last, xp: e.xp });
  const taught = trial ? r : gainFrom(filed, r, e, book);
  // 亡くなった人にも思い出のカードが残るように、「旅の終わり」に移す前に渡す（#222）
  return holdFinds(bury(keepGrants(keepKeepsakes(taught, e), e), trial ? [] : e.deadIds, last), e);
}
