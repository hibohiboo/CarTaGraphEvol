import { z } from 'zod';
import { characterSchema } from './card.ts';
import { read } from '../read.ts';

const die = z.int().min(1).max(6);

/** card は、戦闘では技の id、仲間への指示（by）では行動の名前 */
export const stepSchema = z.strictObject({
  card: z.string(),
  by: z.string().optional(),
  /** card は、装備の id */
  equip: z.enum(['on', 'off']).optional(),
  dice: z.tuple([die, die]).optional(),
  target: z.string().optional(),
  /** ランダムにダメージを受けた人の、パーティーの中の位置 */
  who: z.int().min(0).optional(),
  /** 二手に分かれたとき、はじめの組へ行った人の、パーティーの中の位置 */
  split: z.array(z.int().min(0)).optional(),
});
export type Step = z.output<typeof stepSchema>;

/** Issue の本文の末尾に、JSON で置く（#58） */
export const reportStateSchema = z.strictObject({
  scenario: z.string(),
  character: characterSchema,
  followers: z.array(characterSchema).optional(),
  steps: z.array(stepSchema),
  /** しぼりを外していたら false（#54） */
  focused: z.boolean(),
});
export type ReportState = z.output<typeof reportStateSchema>;

export const parseReportState = (data: unknown, where = '気づき'): ReportState =>
  read(reportStateSchema, data, where);
