import { z } from 'zod';
import { read } from '../read.ts';
import { equipSchema } from './equip.ts';

export const KINDS = ['力', '身軽', '知恵', '話術', '観察'] as const;

export const kindSchema = z.enum(KINDS, { error: `${KINDS.join('・')} のどれか` });
export type Kind = z.output<typeof kindSchema>;

export const cardSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  kind: kindSchema,
  text: z.string(),
});
export type Card = z.output<typeof cardSchema>;

export const traitSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  text: z.string(),
  cards: z.array(z.string()),
});
export type Trait = z.output<typeof traitSchema>;

/** 当てるのは 2d6＋種類（kind）の能力値 ≥ 敵の回避。sure なら振らずに当たる。mp・hp は、出すときに払う */
export const actSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  kind: kindSchema,
  text: z.string(),
  count: z.int().min(1),
  damage: z.int().min(0),
  mp: z.int().min(1).optional(),
  hp: z.int().min(1).optional(),
  all: z.boolean().optional(),
  sure: z.boolean().optional(),
});
export type Act = z.output<typeof actSchema>;

export const jobSchema = traitSchema.extend({
  hp: z.int().min(1),
  mp: z.int().min(0),
  speed: z.int().min(1),
  acts: z.array(z.string()).min(1),
  /** 書いた順に、部位が空いていれば装備し、空いていなければ袋に入れる */
  equips: z.array(z.string()).optional(),
});
export type Job = z.output<typeof jobSchema>;

export const characterBookSchema = z.strictObject({
  cards: z.record(z.string(), cardSchema),
  acts: z.record(z.string(), actSchema),
  equips: z.record(z.string(), equipSchema).optional(),
  /** どのシナリオでも見つけられる特徴。シナリオの結果の feature に id を書く */
  features: z.record(z.string(), cardSchema).optional(),
  origins: z.array(traitSchema),
  jobs: z.array(jobSchema),
  /** job は、職業の代わりの値 */
  child: z.strictObject({ origin: traitSchema, job: jobSchema }),
  /** だれでも持つカード */
  common: z.array(z.string()),
  /** 「おまかせ」で選ぶ名前の候補 */
  names: z.array(z.string()),
});
export type CharacterBook = z.output<typeof characterBookSchema>;

/** 名前と絵は、アプリの components/face/faces.ts が持つ */
export const faceSchema = z.enum(['man', 'woman', 'hood']);
export type Face = z.output<typeof faceSchema>;

/** 知らない顔（あとで無くした顔など）でも、冒険者ごと捨てない */
const faceField = { face: faceSchema.optional().catch(undefined) };

/** シナリオだけの特徴もあるので、id でなくカードそのものを持つ */
const featuresField = { features: z.array(cardSchema).optional() };

/** 冒険者デッキに加えるかを、まだ決めていないカード（#220）。id は「冒険の記憶」と同じ */
const findsSchema = z.strictObject({
  id: z.string(),
  title: z.string(),
  cards: z.array(cardSchema),
});
export type Finds = z.output<typeof findsSchema>;

/** 読めなければ、冒険者ごと捨てずに、無いことにする */
const findsField = { finds: z.array(findsSchema).optional().catch(undefined) };

/** 手札には入らず、能力値にも数えないので、種類は無い（#222） */
export const keepsakeSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  text: z.string(),
});
export type Keepsake = z.output<typeof keepsakeSchema>;

/** 読めなければ、冒険者ごと捨てずに、無いことにする */
const keepsakesField = { keepsakes: z.array(keepsakeSchema).optional().catch(undefined) };

/** 名前は重なることがあるので、冒険の記憶はこの id で引く */
const idField = { id: z.string().optional() };

/** 生まれも職業も無ければ、子供（#218） */
export const madeSchema = z.strictObject({
  ...idField,
  name: z.string(),
  origin: z.string().optional(),
  job: z.string().optional(),
  ...faceField,
  ...featuresField,
  ...findsField,
  ...keepsakesField,
});
export type Made = z.output<typeof madeSchema>;

/** 職業の代わりに、値と技を持つ（#147）。cards は職業のカードに当たり、生まれと共通のカードは足される */
export const adventurerSchema = z.strictObject({
  origin: z.string(),
  hp: z.int().min(1),
  mp: z.int().min(0),
  speed: z.int().min(1),
  cards: z.array(z.string()),
  acts: z.array(z.string()).min(1),
  equips: z.array(z.string()).optional(),
});
export type Adventurer = z.output<typeof adventurerSchema>;

/** from は、出会ったシナリオ名 */
export const joinedSchema = z.strictObject({
  ...idField,
  name: z.string(),
  text: z.string(),
  from: z.string(),
  adventurer: adventurerSchema,
  ...faceField,
  ...featuresField,
  ...findsField,
  ...keepsakesField,
});
export type Joined = z.output<typeof joinedSchema>;

export const characterSchema = z.union([madeSchema, joinedSchema]);
export type Character = z.output<typeof characterSchema>;

export const parseCharacterBook = (data: unknown, where = 'キャラクター'): CharacterBook =>
  read(characterBookSchema, data, where);
