import { z } from 'zod';
import { characterSchema } from './card.ts';
import { read } from '../read.ts';

const die = z.int().min(1).max(6);

/**
 * 1手：出したカード（戦闘では技）の id と、判定の出目（#58）、戦闘で狙った敵（#102）。
 * 指示する仲間の手（#109）なら、by に仲間の id、card に行動の名前
 */
export const stepSchema = z.strictObject({
  card: z.string(),
  by: z.string().optional(),
  /** 装備の付け外し（#111）なら、付けたか（on）外したか（off）。card は装備の id */
  equip: z.enum(['on', 'off']).optional(),
  dice: z.tuple([die, die]).optional(),
  target: z.string().optional(),
  /** ランダムにひとりがダメージを受けたとき（#147）、その人のパーティーの中の位置 */
  who: z.int().min(0).optional(),
});
export type Step = z.output<typeof stepSchema>;

/** 気づきからシーンを作り直すための状態。Issue の本文の末尾に JSON で置く（#58） */
export const reportStateSchema = z.strictObject({
  scenario: z.string(),
  character: characterSchema,
  /** パーティーで遊んでいたとき（#147）、リーダー（character）のほかの冒険者 */
  followers: z.array(characterSchema).optional(),
  steps: z.array(stepSchema),
  /** しぼりを外していたら false（#54） */
  focused: z.boolean(),
});
export type ReportState = z.output<typeof reportStateSchema>;

/** 気づきの状態を読む */
export const parseReportState = (data: unknown, where = '気づき'): ReportState =>
  read(reportStateSchema, data, where);
