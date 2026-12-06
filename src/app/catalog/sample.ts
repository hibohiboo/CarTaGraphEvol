import type { HandItem } from '../../components/hand.tsx';
import { handOf } from '../../domain/card/character.ts';
import { KINDS, type Card, type Character } from '../../domain/card/types.ts';
import { currentBeat, playCard, startPlay, type Play } from '../../domain/game/play.ts';
import { book, scenarios } from '../data.ts';

/**
 * 見本帳に並べるもの。見本のために別のデータは書かず、本物のデータとゲームの規則から作る（SSOT）。
 */

const first = <T>(list: T[], what: string): T => {
  const x = list[0];
  if (x === undefined) throw new Error(`見本帳：${what}が1つもありません`);
  return x;
};

export const sampleScenario = first(scenarios, 'シナリオ');

export const sampleCharacter: Character = {
  name: '見本',
  origin: first(book.origins, '生まれ').id,
  forte: first(book.fortes, '得意').id,
};

export const sampleHand: Card[] = handOf(book, sampleCharacter);

/** 系統ごとに1枚ずつ */
export const cardsByKind: Card[] = KINDS.flatMap((k) => {
  const c = Object.values(book.cards).find((x) => x.kind === k);
  return c ? [c] : [];
});

/** 始まりの場面で、場面の札を1枚出したところ */
export const startedPlay: Play = startPlay(sampleScenario, sampleCharacter);

/** 場面の札だけを出して、結末まで進めたところ */
export const finishedPlay: Play = (() => {
  let play = startedPlay;
  for (let i = 0; i < 50 && !currentBeat(play).end; i++) {
    play = playCard(play, first(currentBeat(play).sceneCards, '場面の札').card);
  }
  return play;
})();

/** 1手目を出したあと（結果が見える） */
export const firstStep: Play = playCard(
  startedPlay,
  first(currentBeat(startedPlay).sceneCards, '場面の札').card,
);

/** 手札の見せ方の試しに持たせる札：場面の札・手札（1枚はもう出した）・白紙の札 */
export const sampleItems: HandItem[] = [
  ...currentBeat(startedPlay).sceneCards.map((s): HandItem => ({
    type: 'card',
    card: s.card,
    label: `場面の札・${s.card.kind}`,
  })),
  ...sampleHand.map((card, i): HandItem =>
    i === 0
      ? { type: 'card', card, disabled: true, note: 'この場面では、もう出した' }
      : { type: 'card', card },
  ),
  { type: 'blank' },
];
