import { handItems, type HandItem } from '../../components/hand/hand.tsx';
import { handOf } from '@cartagraph/core/card/character.ts';
import type { Card, Character } from '@cartagraph/core/card/types.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';
import { currentBeat, playCard, startPlay, type Play } from '@cartagraph/core/game/play.ts';
import { metOf, type Met } from '@cartagraph/core/game/companions.ts';
import { dealtIn } from '@cartagraph/core/scenario/dealt.ts';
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

/** 手札の試しに持たせる札（1枚はもう出したので並ばない） */
export const sampleItems: HandItem[] = handItems(
  currentBeat(startedPlay),
  sampleHand,
  sampleHand.slice(0, 1).map((c) => c.id),
);

/** 冒険者証の見本に持たせる仲間・持ち物：仲間のいるシナリオで、持ちうる札から1枚ずつ（#74・#76） */
const withCompanions = first(
  scenarios.filter((s) => s.companions),
  '仲間のいるシナリオ',
);
const dealtSample = dealtIn(withCompanions).filter(
  (d, i, all) => all.findIndex((x) => x.card.id === d.card.id) === i,
);
export const duringSample: { met: Met[]; items: Card[] } = {
  met: metOf(withCompanions, dealtSample),
  items: dealtSample.filter((d) => d.group === '持ち物').map((d) => d.card),
};
