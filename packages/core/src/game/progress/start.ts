import type { Scenario } from '../../scenario/types.ts';
import { natureMapOf } from '../../scenario/natures.ts';
import { newMember, type Member } from '../party/members.ts';
import { type Play, SCENE } from '../play.ts';
import { enter } from './arrive.ts';
import type { CharacterBook, Character } from '../../card/types.ts';

export function startPlay(scenario: Scenario, party: Member[], known = [scenario]): Play {
  const beat = scenario.beats[scenario.start];
  if (!beat) throw new Error(`シーン "${scenario.start}" がありません`);
  const play: Play = {
    scenario,
    party,
    beatId: scenario.start,
    now: SCENE,
    footprints: [{ beatId: scenario.start, beat, in: 'scene', results: [] }],
    tried: [],
    held: [],
    frames: [],
    natures: natureMapOf(known),
  };
  return enter(play, scenario.start);
}

/** アプリと、気づきの作り直しで、同じ始め方にする。known は、性格を数える話（前の話も入れる） */
export function beginParty(
  scenario: Scenario,
  book: CharacterBook,
  party: Character[],
  known?: Scenario[],
): Play {
  if (party.length === 0) throw new Error('パーティーに冒険者がいません');
  return startPlay(
    scenario,
    party.map((ch) => newMember(book, ch)),
    known,
  );
}

export const beginPlay = (scenario: Scenario, book: CharacterBook, ch: Character): Play =>
  beginParty(scenario, book, [ch]);
