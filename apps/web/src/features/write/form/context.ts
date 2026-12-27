import type { Card } from '@cartagraph/core/card/types.ts';
import type { World } from '@cartagraph/core/world/world.ts';
import type { Phase } from '@cartagraph/core/board/phase.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';

/** シーンの選択肢：id と題 */
export interface BeatOption {
  id: string;
  title: string;
}

/** 選ぶものの選択肢：カードや仲間の id か種類と、見せる名前 */
export interface AnswerOption {
  key: string;
  label: string;
}

/** シーンのフォーム（#168）の部品が、シナリオ全体から知っておくこと */
export interface FormContext {
  /** 行き先にできるシーン */
  beats: BeatOption[];
  /** シナリオの仲間（仲間のカードの持ち主） */
  companions: AnswerOption[];
  /** 仲間・持ち物として持ちうるカード（失うカードに選べる） */
  held: AnswerOption[];
  /** 登場するものに選べる世界観カード（#232） */
  world: World;
  /** フェイズを選ばないときの、このシーンのフェイズ（#243） */
  autoPhase: Phase;
  /** カードを足すときの id */
  newCardId: string;
}

/** 足すカードの初め：名前も文も空 */
export const blankCard = (id: string): Card => ({ id, name: '', kind: KINDS[0], text: '' });
