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
  /** 判定（#42）。2d6 が target 以上なら成功でこの応え、下回れば failure の応えになる */
  roll?: Roll;
  /** 負う傷の数（#42） */
  hurt?: number;
}

/** 判定（#42）。failure には、さらに判定を重ねない */
export interface Roll {
  target: number;
  failure: Outcome;
}

/** 札のまとまり。仲間と持ち物は、場面に入ると配られ、シナリオの終わりまで持つ（#42） */
export type DealtGroup = '仲間' | '持ち物';
export const DEALT_GROUPS: readonly DealtGroup[] = ['仲間', '持ち物'];

export interface Dealt {
  group: DealtGroup;
  card: Card;
}

/** その場面にだけある札。だれの手札にも加わる */
export interface SceneCard {
  card: Card;
  outcome: Outcome;
  /**
   * この札の id を、この場面で出したあとにだけ出てくる（#44）。
   * 例：仲間と相談して、とどまったあとに増える札
   */
  after?: string;
}

export interface Beat {
  title: string;
  /** 場面に入ったときに一度だけ読む説明（#50） */
  text: string[];
  /** いまの状況（#50）。説明を読み終えたあと、札を選ぶ間ずっと見せる短い文 */
  situation?: string[];
  sceneCards: SceneCard[];
  /** 特定の札への応え（キャラクターの札の id） */
  byCard: Record<string, Outcome>;
  /** 系統への応え */
  byKind: Partial<Record<Kind, Outcome>>;
  end?: boolean;
  /** この場面に入ったときに配られる札（#42） */
  deal?: Dealt[];
}

export interface Scenario {
  id: string;
  title: string;
  summary: string;
  start: string;
  beats: Record<string, Beat>;
  /** 傷の限度（#42）。傷が hurt に達したら、to の場面へ行く */
  limit?: { hurt: number; to: string };
}

/** 準備中のシナリオ（題と、ひとこと） */
export interface ComingScenario {
  title: string;
  summary: string;
}
