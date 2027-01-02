import { z } from 'zod';

/** 技の覚え方。none は覚えない、auto はすべて覚える、one はそのレベルの中から1つ選ぶ、
 * any はそのレベルまでの、まだ覚えていない技から1つ選ぶ（#416） */
export const learnSchema = z.enum(['none', 'auto', 'one', 'any']);

const levelSchema = z.strictObject({
  /** このレベルで覚える技。one で2つ以上あれば、1つを選ぶ */
  acts: z.array(z.string()).optional(),
  /** 前のレベルから増える HP */
  hp: z.int().min(1).optional(),
  /** このレベルから替わる「たたかう」 */
  fight: z.string().optional(),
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
  /** 選んだ技。選んだ順 */
  picks: z.array(z.string()).optional(),
  /** 冒険の報酬などでもらった技 */
  gifts: z.array(z.string()).optional(),
  /** スロットに入れた技。覚えた技がスロットに収まるうちは、見ない */
  set: z.array(z.string()).optional(),
  /** 冒険の合間に、本人から聞いたレベル。無ければ1（#454） */
  heard: z.int().min(1).optional(),
});
export type Grown = z.output<typeof grownSchema>;
