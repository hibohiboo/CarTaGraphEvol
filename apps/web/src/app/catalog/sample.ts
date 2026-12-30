import { actionCard } from '@cartagraph/core/game/progress/answer.ts';
import { handItems, type HandItem } from '../../components/hand/hand.tsx';
import { handOf, jobOf } from '@cartagraph/core/card/character.ts';
import type { Beat } from '@cartagraph/core/scenario/types.ts';
import type { Card, PlayedCard, Character } from '@cartagraph/core/card/types.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';
import { battleOf, currentBeat, type Play } from '@cartagraph/core/game/play.ts';
import { playAct } from '@cartagraph/core/game/progress/act.ts';
import { playCard } from '@cartagraph/core/game/progress/card.ts';
import { beginPlay } from '@cartagraph/core/game/progress/start.ts';
import type { Dice } from '@cartagraph/core/game/dice.ts';
import { lastOf } from '@cartagraph/core/game/footprint/footprint.ts';
import { trailOf, type TrailScene } from '@cartagraph/core/game/footprint/trail.ts';
import { metOf, type Met } from '@cartagraph/core/game/party/companions.ts';
import { dealtIn } from '@cartagraph/core/scenario/dealt.ts';
import { book, scenarios } from '../data.ts';

/** 見本のために別のデータは書かず、本物のデータとゲームの規則から作る */

const first = <T>(list: T[], what: string): T => {
  const x = list[0];
  if (x === undefined) throw new Error(`見本帳：${what}が1つもありません`);
  return x;
};

export const sampleScenario = first(scenarios, 'シナリオ');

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

export const cardsByKind: Card[] = KINDS.flatMap((k) => {
  const c = Object.values(book.cards).find((x) => x.kind === k);
  return c ? [c] : [];
});

export const startedPlay: Play = beginPlay(sampleScenario, book, sampleCharacter);

const actions = scenarios.flatMap((s) => Object.values(s.beats)).flatMap((b) => b.sceneCards);
/** 判定しないものと、するもの */
export const sampleActions: PlayedCard[] = [false, true].map((rolls) =>
  actionCard(
    first(
      actions.filter((c) => Boolean(c.outcome.roll) === rolls),
      '行動カード',
    ),
  ),
);

/** 見本では出目を決めておく（見た目の比べ合わせで変わらないように） */
const six = (): Dice => [6, 6];

const finishedPlay: Play = (() => {
  const act = book.acts[first(jobOf(book, sampleCharacter).acts, '技')];
  const withBattle = first(
    scenarios.filter((s) => Object.values(s.beats).some((b) => b.battle)),
    '戦闘のあるシナリオ',
  );
  let play = beginPlay(withBattle, book, sampleCharacter);
  for (let i = 0; i < 50 && !currentBeat(play).end; i++) {
    play =
      battleOf(play) && act
        ? playAct(play, act, undefined, six)
        : playCard(play, actionCard(first(currentBeat(play).sceneCards, '行動カード')), six);
  }
  return play;
})();

export const finishedTrail: TrailScene[] = trailOf(finishedPlay, book);

export const firstStep: Play = playCard(
  startedPlay,
  actionCard(first(currentBeat(startedPlay).sceneCards, '行動カード')),
);
export const firstLast = lastOf(firstStep);

export const sampleItems: HandItem[] = handItems(
  currentBeat(startedPlay),
  sampleHand,
  sampleHand.slice(0, 1).map((c) => c.id),
);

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

export const fieldSample = {
  id: 'swordsman',
  front: { name: '座りこむ剣士', text: '道ばたの石で、剣を抱えている。' },
  back: { name: 'カイ', text: '馬車の後ろを、ついてくる。' },
};
