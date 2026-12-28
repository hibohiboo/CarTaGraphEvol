import { bonusFor, handOf, isChild, isJoined, type Stats } from '../card/character.ts';
import type { Card, Character, CharacterBook } from '../card/types.ts';
import type { Outcome } from '../scenario/types.ts';
import type { Equip } from './gear.ts';
import type { Play } from './play.ts';

/** リーダーの分は、1人で遊ぶときの形を変えないように、Play のいちばん上に持つ（#147） */
export interface Member {
  character: Character;
  stats: Stats;
  hp: number;
  mp: number;
  gear: Equip[];
  /** 無ければ、どのカードも持っているとみる */
  cards?: string[];
  fate?: { saved?: boolean; dead?: boolean; retried?: boolean };
}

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

export const standingIndexes = (members: Member[]): number[] =>
  members.flatMap((m, i) => (m.hp > 0 ? [i] : []));

/** 行動カードや配られたカードなど、だれの手札でもないカードは、全員で持っているとみる */
export function holdersOf(members: Member[], card: Card): number[] {
  const own = members.flatMap((m, i) => (!m.cards || m.cards.includes(card.id) ? [i] : []));
  return own.length > 0 ? own : members.map((_, i) => i);
}

/** 倒れても続くシナリオを1人で遊ぶときなど、全員が倒れていれば、倒れた人でも出せる */
export function actorsOf(members: Member[], card: Card): number[] {
  const holders = holdersOf(members, card);
  if (standingIndexes(members).length === 0) return holders.filter((i) => !members[i]?.fate?.dead);
  return holders.filter((i) => (members[i]?.hp ?? 0) > 0);
}

export function actorOf(members: Member[], card: Card): number | undefined {
  const bonus = (i: number) => {
    const m = members[i];
    return m ? bonusFor(m.stats, card.kind) : 0;
  };
  return actorsOf(members, card).reduce<number | undefined>(
    (best, i) => (best === undefined || bonus(i) > bonus(best) ? i : best),
    undefined,
  );
}

export type PickOne = (up: number[]) => number;

export const pickAtRandom: PickOne = (up) => up[Math.floor(Math.random() * up.length)] ?? 0;

export function hurtTargets(
  members: Member[],
  outcome: Outcome,
  actor: number,
  pick: PickOne,
): number[] {
  if (!outcome.hurt) return [];
  const up = standingIndexes(members);
  if (outcome.hurtWho === 'all') return up;
  if (outcome.hurtWho === 'random') return up.length > 0 ? [pick(up)] : [];
  return [actor];
}

export const characterLines = (play: Play): string[] =>
  membersOf(play).map(({ character: c, stats }) => {
    if (isJoined(c)) {
      return `- キャラクター：${c.name}（生まれ ${c.adventurer.origin}・${c.from}で加わった仲間）`;
    }
    const about = isChild(c)
      ? `${stats.birth ? `${stats.birth.name}の` : ''}子供`
      : `生まれ ${String(c.origin)}・職業 ${String(c.job)}`;
    return `- キャラクター：${c.name}（${about}）`;
  });

export interface PartyCard {
  card: Card;
  owners: string[];
}

export function partyHand(book: CharacterBook, members: Member[]): PartyCard[] {
  const up = standingIndexes(members);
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
