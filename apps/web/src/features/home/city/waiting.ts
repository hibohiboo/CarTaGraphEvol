import { skillsOf, unheardOf, type Rise } from '@cartagraph/core/card/growth.ts';
import type { Act, Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import type { Roster } from '@cartagraph/core/roster/roster.ts';

export interface Waiting {
  /** 名簿の中の位置 */
  i: number;
  ch: Character;
  rise: Rise;
  fight: Act;
  /** これから1つを選ぶ技。選び終えたら空 */
  choices: Act[];
}

/** レベルが上がって、まだ話していない人。並び順に一人ずつ話す（#454） */
export const waitingIn = (book: CharacterBook, roster: Roster): Waiting[] =>
  roster.party.flatMap((i) => {
    const ch = roster.list[i];
    const rise = ch && unheardOf(book, ch);
    const skills = ch && skillsOf(book, ch);
    return rise && skills ? [{ i, ch, rise, fight: skills.fight, choices: skills.choices }] : [];
  });
