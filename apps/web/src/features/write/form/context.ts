import type { SceneCard } from '@cartagraph/core/scenario/types.ts';
import type { World } from '@cartagraph/core/world/world.ts';
import type { Phase } from '@cartagraph/core/board/phase.ts';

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

export const blankCard = (id: string): SceneCard['card'] => ({ id, name: '', text: '' });
