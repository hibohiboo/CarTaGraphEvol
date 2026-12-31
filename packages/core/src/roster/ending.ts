import { offersOf, type Offer } from '../card/features.ts';
import { keepingsOf, type Keeping } from '../card/keepsakes.ts';
import type { CharacterBook } from '../card/types.ts';
import { isDead } from '../game/party/fate.ts';
import { currentBeat, type Play } from '../game/play.ts';
import type { Ending } from './memories.ts';

/** 亡くなった人には出さない */
export const offersIn = (play: Play, book: CharacterBook): Offer[] =>
  offersOf(
    book,
    play.found,
    play.party.map((m) => m.character),
  ).filter(({ by }) => !play.party.some((m, i) => i === by && isDead(m)));

/** まだ持っていないものだけ */
export const grantsIn = (play: Play, book: CharacterBook): Offer[] =>
  offersOf(
    book,
    play.granted,
    play.party.map((m) => m.character),
  );

export const keepingsIn = (play: Play): Keeping[] =>
  keepingsOf(
    play.keepsakes,
    play.party.map((m) => m.character),
  );

/** 結末に着いていなければ undefined */
export function endingOf(
  play: Play,
  rest: Pick<Ending, 'run' | 'trail' | 'offers' | 'grants' | 'keepings' | 'kept'>,
): Ending | undefined {
  const { title: end, end: isEnd, xp } = currentBeat(play);
  if (!isEnd) return undefined;
  const { id: scenario, title } = play.scenario;
  return {
    ...rest,
    scenario,
    beat: play.beatId,
    title,
    end,
    ...(xp === undefined ? {} : { xp }),
    members: play.party.map((m) => m.character),
    deadIds: play.party.flatMap((m) => (isDead(m) && m.character.id ? [m.character.id] : [])),
  };
}
