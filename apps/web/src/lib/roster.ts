import { PARTY_MAX } from '@cartagraph/core/game/party.ts';
import { isJoined } from '@cartagraph/core/card/character.ts';
import { adopt } from '@cartagraph/core/card/features.ts';
import type { EndCard, Gone } from '@cartagraph/schema/game/memory.ts';
import type { Card, Character, Face, Joined } from '@cartagraph/core/card/types.ts';

/**
 * 冒険者の名簿（#132）：登録した冒険者と、パーティー（#147）。
 * party は名簿の中の位置の並びで、4人まで。先頭がリーダー。
 * パーティーに入っていない冒険者は、酒場の控え
 */
export interface Roster {
  list: Character[];
  party: number[];
  /** 旅を終えた冒険者（#209）。新しい順 */
  gone?: Gone[];
  /** 結末カード（#211）。酒場が持つので、冒険者がいなくなっても残る。新しい順 */
  endings?: EndCard[];
}

export const EMPTY_ROSTER: Roster = { list: [], party: [] };

/** 番号の無い冒険者に、番号を付ける（#205）。みな付いていれば、同じ名簿を返す */
export const withIds = (r: Roster, newId: () => string): Roster =>
  r.list.every((ch) => ch.id)
    ? r
    : { ...r, list: r.list.map((ch) => (ch.id ? ch : { ...ch, id: newId() })) };

/** リーダー（パーティーの先頭）。名簿が空なら無い */
export const currentOf = (r: Roster): Character | undefined =>
  r.party[0] === undefined ? undefined : r.list[r.party[0]];

/** パーティーの冒険者を、並びの順に */
export const partyOf = (r: Roster): Character[] =>
  r.party.flatMap((i) => (r.list[i] ? [r.list[i]] : []));

/** 新しく登録した冒険者を名簿の最後に足す。パーティーに空きがあれば、パーティーにも入れる */
export const addTo = (r: Roster, ch: Character): Roster => ({
  ...r,
  list: [...r.list, ch],
  party: r.party.length < PARTY_MAX ? [...r.party, r.list.length] : r.party,
});

/** 新しく始める子供（#218）を名簿に足し、その子一人のパーティーにする。キャンペーンの話は1人で受けるため */
export const startWith = (r: Roster, child: Character): Roster => ({
  ...r,
  list: [...r.list, child],
  party: [r.list.length],
});

/** 同じ仲間か：同じシナリオで加わった、同じ名前の冒険者 */
const same = (a: Character, b: Joined): boolean =>
  isJoined(a) && a.name === b.name && a.from === b.from;

/**
 * シナリオの仲間を、冒険者として名簿に登録する（#147）。パーティーに空きがあれば入り、無ければ控えになる。
 * もう登録している仲間（もう一度遊んで、また加わったときなど）と、旅を終えた仲間（#209）は重ねない。何も足さなければ、同じ名簿を返す
 */
export const joinRoster = (r: Roster, joined: Joined[]): Roster =>
  joined.reduce(
    (acc, j) =>
      [...acc.list, ...(acc.gone ?? []).map((g) => g.character)].some((ch) => same(ch, j))
        ? acc
        : addTo(acc, j),
    r,
  );

/** 名簿の i 番目を、パーティーに入れられるか（入っていなくて、空きがある） */
export const canJoin = (r: Roster, i: number): boolean =>
  !r.party.includes(i) && r.party.length < PARTY_MAX && i >= 0 && i < r.list.length;

/**
 * 名簿の i 番目を、パーティーに入れるか外す（#147）。
 * 入っていれば外す（最後の1人は外さない）。入っていなければ、空きがあれば最後に入れる
 */
export function toggleMember(r: Roster, i: number): Roster {
  if (r.party.includes(i)) {
    return r.party.length > 1 ? { ...r, party: r.party.filter((x) => x !== i) } : r;
  }
  return canJoin(r, i) ? { ...r, party: [...r.party, i] } : r;
}

/**
 * 名簿の i 番目を外す。位置がずれるので、パーティーの位置を付け直す。
 * パーティーが空になり、名簿に冒険者が残っていれば、最初の冒険者をパーティーに入れる
 */
export function removeAt(r: Roster, gone: number): Roster {
  const list = r.list.filter((_, i) => i !== gone);
  const party = r.party.filter((i) => i !== gone).map((i) => (i > gone ? i - 1 : i));
  return { ...r, list, party: party.length === 0 && list.length > 0 ? [0] : party };
}

/** パーティーでの役目（#147）：先頭がリーダー、ほかはパーティー、入っていなければ控え */
export const roleOf = (r: Roster, i: number): string => {
  const at = r.party.indexOf(i);
  if (at === 0) return 'リーダー';
  return at > 0 ? 'パーティー' : '控え';
};

/**
 * 亡くなった冒険者（#209。ids は冒険者の番号で、パーティーの順）を、名簿から「旅の終わり」に移す。
 * もう移していれば、同じ名簿を返す
 */
export const bury = (r: Roster, ids: string[], last: Omit<Gone, 'character'>): Roster =>
  ids.reduceRight((acc, id) => {
    const at = acc.list.findIndex((c) => c.id === id);
    const character = acc.list[at];
    if (!character) return acc;
    return { ...removeAt(acc, at), gone: [{ character, ...last }, ...(acc.gone ?? [])] };
  }, r);

/**
 * 結末カードを酒場に残す（#211）。同じ結末のカードがもうあれば重ねず、着いた人だけを書き足す。
 * 何も変わらなければ、同じ名簿を返す
 */
export function fileEnding(r: Roster, card: EndCard): Roster {
  const cards = r.endings ?? [];
  const old = cards.find((c) => c.scenario === card.scenario && c.beat === card.beat);
  if (!old) return { ...r, endings: [card, ...cards] };
  const who = [...new Set([...old.who, ...card.who])];
  if (who.length === old.who.length) return r;
  return { ...r, endings: cards.map((c) => (c === old ? { ...c, who } : c)) };
}

/** 名簿の i 番目の冒険者に、特徴の札を付ける（#161）。どれももう付けていれば、同じ名簿を返す */
export function adoptAt(r: Roster, i: number, cards: Card[]): Roster {
  const ch = r.list[i];
  if (!ch) return r;
  const next = cards.reduce(adopt, ch);
  return next === ch ? r : { ...r, list: r.list.map((c, j) => (j === i ? next : c)) };
}

/** 名簿の i 番目の冒険者の顔を変える（#193） */
export const withFace = (r: Roster, i: number, face: Face): Roster => ({
  ...r,
  list: r.list.map((c, j) => (j === i ? { ...c, face } : c)),
});
