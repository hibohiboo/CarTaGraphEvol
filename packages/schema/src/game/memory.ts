import { z } from 'zod';
import { cardSchema, characterSchema, kindSchema, playedCardSchema } from './card.ts';
import { fieldFaceSchema } from './scenario.ts';

/** bonus は、足した能力値のボーナス */
const rollSchema = z.strictObject({
  kind: kindSchema,
  dice: z.tuple([z.number(), z.number()]),
  bonus: z.number(),
  target: z.number(),
  ok: z.boolean(),
});

const trailCardSchema = z.strictObject({
  card: playedCardSchema,
  /** 特徴のカードを出したか、特徴をもらう行動だった（#376） */
  feature: z.boolean().optional(),
  roll: rollSchema.optional(),
  /** カードを出したのではなく、装備を付け外しした（#213） */
  equip: z.enum(['on', 'off']).optional(),
  /** カードの出入り・ダメージ・倒れた */
  notes: z.array(z.string()),
  /** by は、カードを出した人の名前 */
  features: z.strictObject({ cards: z.array(cardSchema), by: z.string() }).optional(),
});
export type TrailCard = z.output<typeof trailCardSchema>;

const trailRoundSchema = z.strictObject({ round: z.number(), lines: z.array(z.string()) });
export type TrailRound = z.output<typeof trailRoundSchema>;

const trailFieldSchema = z.strictObject({
  id: z.string(),
  front: fieldFaceSchema,
  back: fieldFaceSchema.optional(),
});
export type TrailField = z.output<typeof trailFieldSchema>;

const trailSceneSchema = z.strictObject({
  beatId: z.string(),
  title: z.string(),
  /** 二手に分かれているときの場所 */
  place: z.string().optional(),
  dealt: z.array(cardSchema),
  cards: z.array(trailCardSchema),
  field: z.array(trailFieldSchema).optional(),
  /** 終わっていなければ end は無い */
  battle: z
    .strictObject({
      rounds: z.array(trailRoundSchema),
      end: z.enum(['win', 'lose', 'flee']).optional(),
      features: z.array(cardSchema).optional(),
    })
    .optional(),
  /** 二手に分かれたときの、だれがどこへ行ったか */
  split: z.array(z.string()).optional(),
  fates: z.array(z.string()).optional(),
  end: z.boolean().optional(),
});
export type TrailScene = z.output<typeof trailSceneSchema>;

/** シナリオがあとで直されても変わらないように、足跡はそのとき見えていたものを持つ（#205） */
export const memorySchema = z.strictObject({
  id: z.string(),
  /** 冒険者の id */
  who: z.string(),
  /** 結末に着いた日時（ISO 8601） */
  at: z.string(),
  title: z.string(),
  end: z.string(),
  trail: z.array(trailSceneSchema),
  /** 冒険者デッキに加えるかをまだ決めていなければ、どちらも空（#220） */
  kept: z.array(cardSchema),
  left: z.array(cardSchema),
});
export type Memory = z.output<typeof memorySchema>;

/** 亡くなったときの姿で残す（#209）。日時は ISO 8601 */
export const goneSchema = z.strictObject({
  character: characterSchema,
  title: z.string(),
  end: z.string(),
  at: z.string(),
});
export type Gone = z.output<typeof goneSchema>;

/** scenario と beat は id、title と end は題、who は着いた冒険者の id（#211） */
export const endCardSchema = z.strictObject({
  scenario: z.string(),
  beat: z.string(),
  title: z.string(),
  end: z.string(),
  xp: z.number().optional(),
  at: z.string(),
  who: z.array(z.string()),
});
export type EndCard = z.output<typeof endCardSchema>;
