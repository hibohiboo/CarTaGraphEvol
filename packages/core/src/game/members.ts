import { handOf, isJoined, type Stats } from '../card/character.ts';
import type { Card, Character, CharacterBook, Kind } from '../card/types.ts';
import type { Outcome } from '../scenario/types.ts';
import type { Equip } from './gear.ts';
import type { Play } from './play.ts';

/**
 * パーティーのひとり（#147）。リーダーの分は、これまでどおり Play のいちばん上に持ち、
 * ほかの冒険者を Play の followers に並べる（1人で遊ぶときの形を変えないため）
 */
export interface Member {
  character: Character;
  stats: Stats;
  hp: number;
  mp: number;
  gear: Equip[];
  /** 自分の手札のカードの id（生まれ・職業・共通）。無ければ、どのカードも持っているとみる */
  cards?: string[];
  /** 生死判定のあと（#209）：生き延びたか（倒れたまま）、亡くなったか。used は運命のカードを使ったか */
  fate?: { saved?: boolean; dead?: boolean; used?: boolean };
}

/** パーティーの全員。先頭がリーダー */
export const membersOf = (play: Play): Member[] => [
  {
    character: play.character,
    stats: play.stats,
    hp: play.hp,
    mp: play.mp,
    gear: play.gear,
    ...(play.cards ? { cards: play.cards } : {}),
    ...(play.fate ? { fate: play.fate } : {}),
  },
  ...(play.followers ?? []),
];

/** パーティーの全員を書き戻す。先頭をリーダーとして、いちばん上に置く */
export function withMembers(play: Play, members: Member[]): Play {
  const [lead, ...rest] = members;
  if (!lead) return play;
  const { character, stats, hp, mp, gear, fate } = lead;
  return {
    ...play,
    character,
    stats,
    hp,
    mp,
    gear,
    ...(fate ? { fate } : {}),
    ...(rest.length > 0 ? { followers: rest } : {}),
  };
}

/** 倒れていない人の、パーティーの中の位置 */
export const standing = (members: Member[]): number[] =>
  members.flatMap((m, i) => (m.hp > 0 ? [i] : []));

/**
 * そのカードを持っている人の位置（#147）。だれかの手札のカードなら、その人たち。
 * シーンのカード・配られたカード（仲間・持ち物）など、だれの手札でもないカードは、全員で持っているとみる
 */
export function holdersOf(members: Member[], card: Card): number[] {
  const own = members.flatMap((m, i) => (!m.cards || m.cards.includes(card.id) ? [i] : []));
  return own.length > 0 ? own : members.map((_, i) => i);
}

/**
 * そのカードを出せる人：持っている人のうち、倒れていない人。
 * 全員が倒れていれば（倒れても続くシナリオを1人で遊ぶときなど）、亡くなった人を除いて、持っている人のまま
 */
export function actorsOf(members: Member[], card: Card): number[] {
  const holders = holdersOf(members, card);
  if (standing(members).length === 0) return holders.filter((i) => !members[i]?.fate?.dead);
  return holders.filter((i) => (members[i]?.hp ?? 0) > 0);
}

/**
 * カードを出す人（#147）：出せる人のうち、そのカードの種類の能力値がいちばん高い人（同じなら先に並ぶ人）。
 * 判定には、この人の能力値を足し、ダメージもこの人が受ける。出せる人がいなければ undefined
 */
export function actorOf(members: Member[], card: Card): number | undefined {
  const ability = (i: number, kind: Kind) => members[i]?.stats.abilities[kind] ?? 0;
  return actorsOf(members, card).reduce<number | undefined>(
    (best, i) =>
      best === undefined || ability(i, card.kind) > ability(best, card.kind) ? i : best,
    undefined,
  );
}

/** ランダムにひとりを選ぶ。倒れていない人の位置の並びから、1つを返す */
export type PickOne = (up: number[]) => number;

export const pickAtRandom: PickOne = (up) => up[Math.floor(Math.random() * up.length)] ?? 0;

/** だれがダメージを受けるか（#147）：書かなければカードを出した人、all は倒れていない全員、random はそのひとり */
export function hurtTargets(
  members: Member[],
  outcome: Outcome,
  actor: number,
  pick: PickOne,
): number[] {
  if (!outcome.hurt) return [];
  const up = standing(members);
  if (outcome.hurtWho === 'all') return up;
  if (outcome.hurtWho === 'random') return up.length > 0 ? [pick(up)] : [];
  return [actor];
}

/** 提案・気づきの本文の、冒険者の行（#147）。パーティーなら全員を、リーダーから並べる */
export const characterLines = (play: Play): string[] =>
  membersOf(play).map(({ character: c }) =>
    isJoined(c)
      ? `- キャラクター：${c.name}（生まれ ${c.adventurer.origin}・${c.from}で加わった仲間）`
      : `- キャラクター：${c.name}（生まれ ${c.origin}・職業 ${c.job}）`,
  );

/** パーティーの手札の1枚と、それを持っている人の名前（#147） */
export interface PartyCard {
  card: Card;
  owners: string[];
}

/**
 * パーティーの手札（#147）：カードを出せる人の手札をまとめ、同じカードは1枚にして、持っている人の名前を添える。
 * 倒れた人のカードは並べない（全員が倒れていれば、生きている全員のカード）
 */
export function partyHand(book: CharacterBook, members: Member[]): PartyCard[] {
  const up = standing(members);
  const who = up.length > 0 ? up : members.flatMap((m, i) => (m.fate?.dead ? [] : [i]));
  const out: PartyCard[] = [];
  for (const i of who) {
    const m = members[i];
    if (!m) continue;
    for (const card of handOf(book, m.character)) {
      const had = out.find((x) => x.card.id === card.id);
      if (had) had.owners.push(m.character.name);
      else out.push({ card, owners: [m.character.name] });
    }
  }
  return out;
}
