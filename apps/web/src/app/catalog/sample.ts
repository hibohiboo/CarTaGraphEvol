import { handItems, type HandItem } from '../../components/hand/hand.tsx';
import { handOf, jobOf } from '@cartagraph/core/card/character.ts';
import type { Beat } from '@cartagraph/core/scenario/types.ts';
import type { Card, Character } from '@cartagraph/core/card/types.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';
import {
  currentBeat,
  playAct,
  playCard,
  beginPlay,
  type Dice,
  type Play,
} from '@cartagraph/core/game/play.ts';
import { trailOf, type TrailScene } from '@cartagraph/core/game/trail.ts';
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

/** 目的を書いたシーン */
export const sampleBeat: Beat = {
  ...first(Object.values(sampleScenario.beats), 'シーン'),
  aim: '依頼を受ける',
};

export const sampleCharacter: Character = {
  name: '見本',
  origin: first(book.origins, '生まれ').id,
  job: first(book.jobs, '職業').id,
};

export const sampleHand: Card[] = handOf(book, sampleCharacter);

/** 種類ごとに1枚ずつ */
export const cardsByKind: Card[] = KINDS.flatMap((k) => {
  const c = Object.values(book.cards).find((x) => x.kind === k);
  return c ? [c] : [];
});

/** 始まりのシーンで、シーンのカードを1枚出したところ */
export const startedPlay: Play = beginPlay(sampleScenario, book, sampleCharacter);

/** 見本では出目を決めておく（見た目の比べ合わせで変わらないように） */
const six = (): Dice => [6, 6];

/** 戦闘のあるシナリオで、シーンのカードだけを出し、戦闘では職業の最初の技を出して（#106）、結末まで進めたところ */
const finishedPlay: Play = (() => {
  const act = book.acts[first(jobOf(book, sampleCharacter).acts, '技')];
  const withBattle = first(
    scenarios.filter((s) => Object.values(s.beats).some((b) => b.battle)),
    '戦闘のあるシナリオ',
  );
  let play = beginPlay(withBattle, book, sampleCharacter);
  for (let i = 0; i < 50 && !currentBeat(play).end; i++) {
    play =
      play.battle && act
        ? playAct(play, act, undefined, six)
        : playCard(play, first(currentBeat(play).sceneCards, 'シーンのカード').card, six);
  }
  return play;
})();

/** 結末まで進めた足跡（#106） */
export const finishedTrail: TrailScene[] = trailOf(finishedPlay, book);

/** 1手目を出したあと（結果が見える） */
export const firstStep: Play = playCard(
  startedPlay,
  first(currentBeat(startedPlay).sceneCards, 'シーンのカード').card,
);

/** 手札の試しに持たせるカード（1枚はもう出したので並ばない） */
export const sampleItems: HandItem[] = handItems(
  currentBeat(startedPlay),
  sampleHand,
  sampleHand.slice(0, 1).map((c) => c.id),
);

/** 冒険者証の見本に持たせる仲間・持ち物：仲間のいるシナリオで、持ちうるカードから1枚ずつ（#74・#76） */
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

/** 場のカード（#216） */
export const fieldSample = {
  id: 'swordsman',
  front: { name: '座りこむ剣士', text: '道ばたの石で、剣を抱えている。' },
  back: { name: 'カイ', text: '馬車の後ろを、ついてくる。' },
};
