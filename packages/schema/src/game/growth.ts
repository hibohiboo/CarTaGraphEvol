import { z } from 'zod';

/** 技の覚え方。none は覚えない、auto はすべて覚える、one は1つ選ぶ、swap は覚えた中から、冒険の前に入れ替える（#416） */
export const learnSchema = z.enum(['none', 'auto', 'one', 'swap']);

const levelSchema = z.strictObject({
  /** このレベルで覚える技。one で2つ以上あれば、1つを選ぶ */
  acts: z.array(z.string()).optional(),
  /** 前のレベルから増える HP */
  hp: z.int().min(1).optional(),
});

export const jobGrowthSchema = z.strictObject({
  learn: learnSchema,
  /** スロットの外にあり、いつでも出せる技（たたかう） */
  fight: z.string(),
  /** 先頭がレベル1 */
  levels: z.array(levelSchema).min(1),
});
export type JobGrowth = z.output<typeof jobGrowthSchema>;

export const growthSchema = z.strictObject({
  /** そのレベルになる、経験点の合計。先頭がレベル1 */
  xp: z.array(z.int().min(0)).min(1),
  /** 鍵は、職業の id */
  jobs: z.record(z.string(), jobGrowthSchema),
});
export type Growth = z.output<typeof growthSchema>;

/** 冒険者が持つ、育ったぶん */
export const grownSchema = z.strictObject({
  xp: z.int().min(0),
  /** one で選んだ技 */
  picks: z.array(z.string()).optional(),
  /** swap でスロットに入れた技 */
  set: z.array(z.string()).optional(),
});
export type Grown = z.output<typeof grownSchema>;
