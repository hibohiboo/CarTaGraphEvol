import { z } from 'zod';
import { cardSchema, characterSchema } from './card.ts';
import { fieldFaceSchema } from './scenario.ts';

/** 判定：2d6 の出目・足した能力値・目標・成功したか（#42） */
const rollSchema = z.strictObject({
  dice: z.tuple([z.number(), z.number()]),
  bonus: z.number(),
  target: z.number(),
  ok: z.boolean(),
});

/** シーンで出したカードと、その結果（#106） */
const trailCardSchema = z.strictObject({
  card: cardSchema,
  roll: rollSchema.optional(),
  /** カードを出したのではなく、装備を付け外しした（#213） */
  equip: z.enum(['on', 'off']).optional(),
  /** カードの出入り・ダメージ・倒れた */
  notes: z.array(z.string()),
  /** 結果に書かれた特徴と、カードを出した人の名前（#165）。デバッグモードのときだけ見せる */
  features: z.strictObject({ cards: z.array(cardSchema), by: z.string() }).optional(),
});
export type TrailCard = z.output<typeof trailCardSchema>;

/** 戦闘の1ラウンド：起きたことの知らせ */
const trailRoundSchema = z.strictObject({ round: z.number(), lines: z.array(z.string()) });
export type TrailRound = z.output<typeof trailRoundSchema>;

/** 場のカード（#216）と、裏返っていれば、その面 */
const trailFieldSchema = z.strictObject({
  id: z.string(),
  front: fieldFaceSchema,
  back: fieldFaceSchema.optional(),
});
export type TrailField = z.output<typeof trailFieldSchema>;

/** 足跡の1シーン（#106） */
const trailSceneSchema = z.strictObject({
  beatId: z.string(),
  title: z.string(),
  /** シーンに入ったときに配られたカード（仲間・持ち物） */
  dealt: z.array(cardSchema),
  cards: z.array(trailCardSchema),
  field: z.array(trailFieldSchema).optional(),
  /** 戦闘のシーンなら、ラウンドと勝敗（終わっていなければ end は無い）。features は戦闘で見つけた特徴（#201）で、デバッグモードのときだけ見せる */
  battle: z
    .strictObject({
      rounds: z.array(trailRoundSchema),
      end: z.enum(['win', 'lose', 'flee']).optional(),
      features: z.array(cardSchema).optional(),
    })
    .optional(),
  /** 生死判定の知らせ（#209） */
  fates: z.array(z.string()).optional(),
  /** 結末 */
  end: z.boolean().optional(),
});
export type TrailScene = z.output<typeof trailSceneSchema>;

/**
 * 冒険の記憶（#205）：1人の冒険者が、1回の冒険で残すもの。ブラウザに残し、冒険者証で振り返る。
 * シナリオがあとで直されても変わらないように、足跡はそのとき見えていたものを持つ。
 * 前に残した記憶も読めるように、項目を足すときは省けるようにする
 */
export const memorySchema = z.strictObject({
  id: z.string(),
  /** だれの記憶か（冒険者の id） */
  who: z.string(),
  /** 結末に着いた日時（ISO 8601） */
  at: z.string(),
  /** シナリオの題と、結末の題 */
  title: z.string(),
  end: z.string(),
  trail: z.array(trailSceneSchema),
  /** 見つけたカードのうち、冒険者デッキに加えたカードと、加えなかったカード。まだ決めていなければ、どちらも空（#220） */
  kept: z.array(cardSchema),
  left: z.array(cardSchema),
});
export type Memory = z.output<typeof memorySchema>;

/** 旅を終えた冒険者（#209）：亡くなったときの姿と、最後のシナリオの題・結末・日時（ISO 8601） */
export const goneSchema = z.strictObject({
  character: characterSchema,
  title: z.string(),
  end: z.string(),
  at: z.string(),
});
export type Gone = z.output<typeof goneSchema>;

/** 結末カード（#211）：着いた結末。酒場に残る。scenario と beat は id、title と end は題、who は着いた冒険者の番号 */
export const endCardSchema = z.strictObject({
  scenario: z.string(),
  beat: z.string(),
  title: z.string(),
  end: z.string(),
  at: z.string(),
  who: z.array(z.string()),
});
export type EndCard = z.output<typeof endCardSchema>;
