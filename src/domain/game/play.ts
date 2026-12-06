import { traitOf } from '../card/character.ts';
import type { Card, Character, CharacterBook } from '../card/types.ts';
import type { Beat, Outcome, Scenario } from '../scenario/types.ts';

/** 足跡：出した札と、そのときの場面 */
export interface Footprint {
  beatId: string;
  card: Card;
}

/** 1回の遊びの状態 */
export interface Play {
  scenario: Scenario;
  character: Character;
  beatId: string;
  footprints: Footprint[];
  /** 直前に出した札と、その結果（場面の文の前に見せる） */
  last?: { card: Card; outcome: Outcome };
  /** この場面で出して、先へ進めなかった札（同じ場面ではもう出せない） */
  tried: string[];
}

export function startPlay(scenario: Scenario, character: Character): Play {
  return { scenario, character, beatId: scenario.start, footprints: [], tried: [] };
}

export function currentBeat(play: Play): Beat {
  const beat = play.scenario.beats[play.beatId];
  if (!beat) throw new Error(`場面 "${play.beatId}" がありません`);
  return beat;
}

/** 札を出したとき、場面がどう応えるか：場面の札 → 札そのもの → 系統 → それ以外 */
export function respond(beat: Beat, card: Card): Outcome | undefined {
  return (
    beat.sceneCards.find((c) => c.card.id === card.id)?.outcome ??
    beat.byCard[card.id] ??
    beat.byKind[card.kind] ??
    beat.otherwise
  );
}

const STAY: Outcome = { text: ['それでは、何も変わらなかった。'], from: 'seed' };

export function playCard(play: Play, card: Card): Play {
  const outcome = respond(currentBeat(play), card) ?? STAY;
  const footprints = [...play.footprints, { beatId: play.beatId, card }];
  if (outcome.to === undefined || outcome.to === play.beatId) {
    return { ...play, footprints, last: { card, outcome }, tried: [...play.tried, card.id] };
  }
  return { ...play, beatId: outcome.to, footprints, last: { card, outcome }, tried: [] };
}

/** 文の中の {名前}・{生まれ}・{得意} を、キャラクターのものに置き換える */
export function fillText(text: string, book: CharacterBook, ch: Character): string {
  return text
    .replaceAll('{名前}', ch.name)
    .replaceAll('{生まれ}', traitOf(book.origins, ch.origin).name)
    .replaceAll('{得意}', traitOf(book.fortes, ch.forte).name);
}
