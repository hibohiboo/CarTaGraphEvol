import type { Card } from '@cartagraph/core/card/types.ts';
import type { Phase } from '@cartagraph/core/board/phase.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';

/** 場面の選択肢：id と題 */
export interface BeatOption {
  id: string;
  title: string;
}

/** 選ぶものの選択肢：札や仲間の id か系統と、見せる名前 */
export interface AnswerOption {
  key: string;
  label: string;
}

/** 場面のフォーム（#168）の部品が、シナリオ全体から知っておくこと */
export interface FormContext {
  /** 行き先にできる場面 */
  beats: BeatOption[];
  /** シナリオの仲間（仲間の札の持ち主） */
  companions: AnswerOption[];
  /** 仲間・持ち物として持ちうる札（手放す札に選べる） */
  held: AnswerOption[];
  /** フェイズを選ばないときの、この場面のフェイズ（#243） */
  autoPhase: Phase;
  /** 札を足すときの id */
  newCardId: string;
}

/** 足す札の初め：名前も文も空 */
export const blankCard = (id: string): Card => ({ id, name: '', kind: KINDS[0], text: '' });
