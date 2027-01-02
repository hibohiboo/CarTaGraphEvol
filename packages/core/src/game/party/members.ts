import { bonusFor, handOf, isChild, isJoined, statsOf, type Stats } from '../../card/character.ts';
import type { Card, Character, CharacterBook, PlayedCard } from '../../card/types.ts';
import type { Outcome } from '../../scenario/types.ts';
import { bonusOf, startingGear, type Equip } from './gear.ts';

export interface Member {
  character: Character;
  stats: Stats;
  hp: number;
  mp: number;
  gear: Equip[];
  /** 手札のカードの id。だれのカードかを見分けるのに使う */
  cards: string[];
  fate?: { saved?: boolean; dead?: boolean; retried?: boolean };
}

export function leaderOf(party: Member[]): Member {
  const [lead] = party;
  if (!lead) throw new Error('パーティーに冒険者がいません');
  return lead;
}

export const withLeader = (party: Member[], change: (m: Member) => Partial<Member>): Member[] =>
  party.map((m, i) => (i === 0 ? { ...m, ...change(m) } : m));

const everyone = (members: Member[]): number[] => members.map((_, i) => i);

export const standingIndexes = (members: Member[], here = everyone(members)): number[] =>
  here.filter((i) => (members[i]?.hp ?? 0) > 0);

/** 行動カードや配られたカードなど、だれの手札でもないカードは、その場の全員で持っているとみる */
export function holdersOf(members: Member[], card: PlayedCard, here = everyone(members)): number[] {
  const own = members.flatMap((m, i) => (m.cards.includes(card.id) ? [i] : []));
  return own.length > 0 ? own.filter((i) => here.includes(i)) : here;
}

/** 倒れても続くシナリオを1人で遊ぶときなど、全員が倒れていれば、倒れた人でも出せる */
export function actorsOf(members: Member[], card: PlayedCard, here = everyone(members)): number[] {
  const holders = holdersOf(members, card, here);
  if (standingIndexes(members, here).length === 0)
    return holders.filter((i) => !members[i]?.fate?.dead);
  return holders.filter((i) => (members[i]?.hp ?? 0) > 0);
}

export function actorOf(
  members: Member[],
  card: PlayedCard,
  here = everyone(members),
): number | undefined {
  const bonus = (i: number) => {
    const m = members[i];
    return m && card.kind ? bonusFor(m.stats, card.kind) : 0;
  };
  return actorsOf(members, card, here).reduce<number | undefined>(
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
  here = everyone(members),
): number[] {
  if (!outcome.hurt) return [];
  const up = standingIndexes(members, here);
  if (outcome.hurtWho === 'all') return up;
  if (outcome.hurtWho === 'random') return up.length > 0 ? [pick(up)] : [];
  return [actor];
}

export const characterLines = (party: Member[]): string[] =>
  party.map(({ character: c, stats }) => {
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

export function maxVitalsOf(m: { stats: Stats; gear: Equip[] }): { hp: number; mp: number } {
  const bonus = bonusOf(m.gear);
  return { hp: m.stats.hp + bonus.hp, mp: m.stats.mp + bonus.mp };
}

export function battleStatsOf(m: { stats: Stats; gear: Equip[] }): {
  maxHp: number;
  speed: number;
  armor: number;
  power: number;
} {
  const bonus = bonusOf(m.gear);
  return {
    maxHp: maxVitalsOf(m).hp,
    speed: Math.max(m.stats.speed + bonus.speed, 1),
    armor: bonus.guard,
    power: bonus.power + (m.stats.power ?? 0),
  };
}

export function newMember(book: CharacterBook, ch: Character): Member {
  const stats = statsOf(book, ch);
  const gear = startingGear(book, ch);
  const max = maxVitalsOf({ stats, gear });
  return { character: ch, stats, gear, ...max, cards: handOf(book, ch).map((c) => c.id) };
}
