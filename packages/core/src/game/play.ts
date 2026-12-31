import type { BattleState, Frame } from './battle/battle.ts';
import type { Route } from './party/fate.ts';
import type { Dice } from './dice.ts';
import type { Scenario, Dealt, Beat } from '../scenario/types.ts';
import type { Member } from './party/members.ts';
import type { Footprint } from './footprint/footprint.ts';
import type { Split } from './party/split.ts';
import type { Found } from '../card/features.ts';
import type { FoundKeepsake } from '../card/keepsakes.ts';
import type { NatureMap } from '../scenario/natures.ts';

/** いま、シーン・戦闘・生死判定のどこにいるか（#339） */
export type Now =
  | { in: 'scene' }
  | { in: 'battle'; battle: BattleState }
  /** route は、判定が済んだあとの行き先。failed は、運命のカードを待っているときの、外した出目 */
  | { in: 'trial'; route: Route; failed?: Dice };

export const SCENE: Now = { in: 'scene' };

export const battleOf = ({ now }: Play): BattleState | undefined =>
  now.in === 'battle' ? now.battle : undefined;

export const trialOf = ({ now }: Play): Extract<Now, { in: 'trial' }> | undefined =>
  now.in === 'trial' ? now : undefined;

export interface Play {
  scenario: Scenario;
  /** 先頭がリーダー */
  party: Member[];
  beatId: string;
  footprints: Footprint[];
  /** 先へ進めなかったカード。同じシーンでは、もう出せない */
  tried: string[];
  held: Dealt[];
  /** 新しい行動カードを出したカードの id。そこから出てきたカードと白紙のカードだけを選ばせる（#54） */
  focus?: string;
  now: Now;
  /** 遊んでいるあいだは知らせず、結末で採るかを選ぶ（#161） */
  found?: Found[];
  /** 話の中で選んだので、結末ではそのまま加える（#372） */
  granted?: Found[];
  keepsakes?: FoundKeepsake[];
  /** 前の話のぶんも数えるので、すべての話のタグを持つ */
  natures: NatureMap;
  /** 合流しても残し、だれがいるかは、シーンの group で決める（#419） */
  split?: Split;
  /** いちばん新しい足跡の知らせを、読んだところまでのボード */
  frames: Frame[];
}

/** いちばん新しい行動宣言をしたシーン。応えを読んでいるあいだは、まだここにいる */
export const playedBeat = (play: Play): Beat =>
  play.scenario.beats[play.footprints.at(-1)?.beatId ?? play.beatId] ?? currentBeat(play);

export function currentBeat(play: Play): Beat {
  const beat = play.scenario.beats[play.beatId];
  if (!beat) throw new Error(`シーン "${play.beatId}" がありません`);
  return beat;
}
