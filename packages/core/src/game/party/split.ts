import type { Birth, PlayedCard } from '../../card/types.ts';
import type { Beat, Dealt } from '../../scenario/types.ts';
import { currentBeat, type Play } from '../play.ts';
import type { Member } from './members.ts';

export interface SplitGroup {
  id: string;
  place: string;
  /** パーティーの中の位置 */
  who: number[];
}

/** 二手に分かれているあいだの、組と持ち物（#419） */
export interface Split {
  groups: SplitGroup[];
  /** カードの id から、持っている組の id を引く。書いていないカードは、どちらの組も持つ */
  holds: Record<string, string>;
}

const groupOf = (play: Play, { group }: Beat): SplitGroup | undefined =>
  play.split?.groups.find((g) => g.id === group);

/** その場にいる人の、パーティーの中の位置 */
export const hereOf = (play: Play, beat = currentBeat(play)): number[] =>
  groupOf(play, beat)?.who ?? play.party.map((_, i) => i);

export const membersHere = (play: Play): Member[] =>
  hereOf(play).flatMap((i) => play.party[i] ?? []);

export const namesAt = (play: Play, who: number[]): string[] =>
  who.flatMap((i) => play.party[i]?.character.name ?? []);

/** いない人の名前。この人たちの台詞は、出さない */
export function absentOf(play: Play): string[] {
  const here = hereOf(play);
  return namesAt(
    play,
    play.party.map((_, i) => i).filter((i) => !here.includes(i)),
  );
}

const heldBy = (play: Play, group: string | undefined): Dealt[] =>
  play.held.filter(({ card }) => {
    const holder = play.split?.holds[card.id];
    return group === undefined || holder === undefined || holder === group;
  });

/** その場にある、仲間・持ち物のカード */
export const heldHere = (play: Play): Dealt[] => heldBy(play, groupOf(play, currentBeat(play))?.id);

/** 冒険者証に見せる、仲間・持ち物のカード。組ごとに、はじめの1人が持っていることにする */
export function carriedBy(play: Play, at: number): Dealt[] | undefined {
  const { group } = currentBeat(play);
  const mine = group === undefined ? undefined : play.split?.groups.find((g) => g.who.includes(at));
  if ((mine?.who[0] ?? 0) !== at) return undefined;
  return heldBy(play, mine?.id);
}

export const isHeld = (play: Play, card: PlayedCard): boolean =>
  heldHere(play).some((h) => h.card.id === card.id);

export const birthsOf = (play: Play): Birth[] =>
  membersHere(play).flatMap((m) => m.stats.birth ?? []);

/** 新しく手に入れたカードは、その場の組が持つ。もうだれかが持っているカードは、移らない */
export function holding(play: Play, got: Dealt[]): Pick<Play, 'split'> {
  const { split } = play;
  const mine = groupOf(play, currentBeat(play));
  if (!split || !mine) return {};
  const fresh = Object.fromEntries(
    got.flatMap(({ card }) =>
      play.held.some((h) => h.card.id === card.id) ? [] : [[card.id, mine.id]],
    ),
  );
  return { split: { ...split, holds: { ...split.holds, ...fresh } } };
}

/** 全員がいるシーンでは、場所は出さない */
export const placeOf = (play: Play, beat = currentBeat(play)): string | undefined => {
  const mine = groupOf(play, beat);
  return mine && (beat.place ?? mine.place);
};

/** いない人が、いまどこにいるか。その組のシーンに、最後に入ったときの場所 */
export function placeOfMember(play: Play, at: number): string | undefined {
  const mine = play.split?.groups.find((g) => g.who.includes(at));
  const results = play.footprints.flatMap((f) => f.results);
  const seen = results
    .slice(results.findLastIndex((r) => r.type === 'split'))
    .flatMap((r) => (r.type === 'enter' && r.beat.group === mine?.id ? [r.place] : []));
  return seen.at(-1) ?? mine?.place;
}
