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
  return responder(beat, card)?.outcome;
}

/**
 * 応えと、それが場面の中のどこに書かれているか（場面からの道のり。文を直すときに使う、#29）。
 * 応える順は、ここだけに書く。
 */
export function responder(
  beat: Beat,
  card: Card,
): { outcome: Outcome; at: (string | number)[] } | undefined {
  const i = beat.sceneCards.findIndex((c) => c.card.id === card.id);
  const scene = beat.sceneCards[i];
  if (scene) return { outcome: scene.outcome, at: ['sceneCards', i, 'outcome'] };
  const byCard = beat.byCard[card.id];
  if (byCard) return { outcome: byCard, at: ['byCard', card.id] };
  const byKind = beat.byKind[card.kind];
  if (byKind) return { outcome: byKind, at: ['byKind', card.kind] };
  if (beat.otherwise) return { outcome: beat.otherwise, at: ['otherwise'] };
  return undefined;
}

/**
 * 自分の札を、この場面で出せるか（#37）。場面の札・札への応え・系統への応えのどれかに当たる札だけを出せる。
 * 「それ以外」にしか当たらない札は、場面が応えない札として出せない。
 */
export function answers(beat: Beat, card: Card): boolean {
  const r = responder(beat, card);
  return r !== undefined && r.at[0] !== 'otherwise';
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
