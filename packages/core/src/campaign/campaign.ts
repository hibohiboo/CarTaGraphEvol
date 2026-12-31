import type { Campaign, Cast } from '@cartagraph/schema/game/campaign.ts';
import { isJoined } from '../card/character.ts';
import type { Character } from '../card/types.ts';
import type { Roster } from '../roster/roster.ts';

export type { Campaign };

export const castOf = ({ name, origin, job, face }: Cast): Character => ({
  name,
  origin,
  job,
  face,
  grown: { xp: 0 },
});

const isSame = (cast: Cast, ch: Character | undefined): boolean =>
  ch !== undefined &&
  !isJoined(ch) &&
  ch.grown !== undefined &&
  ch.name === cast.name &&
  ch.origin === cast.origin &&
  ch.job === cast.job;

export function newCast({ party }: Campaign): Roster {
  return { list: party.map(castOf), party: party.map((_, i) => i) };
}

/** 作りかけのあいだに顔ぶれを直したら、前の名簿は使わず、はじめからにする（決定 0068） */
export const castRoster = (campaign: Campaign, stored: Roster): Roster => {
  const { party } = campaign;
  const same =
    stored.list.length === party.length && party.every((c, i) => isSame(c, stored.list[i]));
  return same ? stored : newCast(campaign);
};
