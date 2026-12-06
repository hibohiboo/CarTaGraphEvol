import type { Card, Kind } from '../card/types.ts';

/**
 * 結果の出どころ。
 * - 'seed'：作者が最初から置いたもの
 * - 数値：その番号の Issue（遊んだ人の提案）から生まれたもの
 */
export type Source = 'seed' | number;

/** 札を出した結果。to が無ければ、同じ場面にとどまる */
export interface Outcome {
  text: string[];
  to?: string;
  from: Source;
}

/** その場面にだけある札。だれの手札にも加わる */
export interface SceneCard {
  card: Card;
  outcome: Outcome;
}

export interface Beat {
  title: string;
  text: string[];
  sceneCards: SceneCard[];
  /** 特定の札への応え（キャラクターの札の id） */
  byCard: Record<string, Outcome>;
  /** 系統への応え */
  byKind: Partial<Record<Kind, Outcome>>;
  /** どれにも当たらない札を出したとき */
  otherwise?: Outcome;
  end?: boolean;
}

export interface Scenario {
  id: string;
  title: string;
  summary: string;
  start: string;
  beats: Record<string, Beat>;
}

/** 準備中のシナリオ（題と、ひとこと） */
export interface ComingScenario {
  title: string;
  summary: string;
}
