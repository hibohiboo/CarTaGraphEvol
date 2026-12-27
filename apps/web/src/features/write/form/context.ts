import type { Card } from '@cartagraph/core/card/types.ts';
import type { World } from '@cartagraph/core/world/world.ts';
import type { Phase } from '@cartagraph/core/board/phase.ts';
import { KINDS } from '@cartagraph/schema/game/card.ts';

export interface BeatOption {
  id: string;
  title: string;
}

export interface AnswerOption {
  key: string;
  label: string;
}

export interface FormContext {
  beats: BeatOption[];
  companions: AnswerOption[];
  /** 失うカードに選べるもの */
  held: AnswerOption[];
  world: World;
  autoPhase: Phase;
  newCardId: string;
}

export const blankCard = (id: string): Card => ({ id, name: '', kind: KINDS[0], text: '' });
