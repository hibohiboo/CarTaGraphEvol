import { z } from 'zod';
import { read } from '../read.ts';
import { equipSchema } from './equip.ts';

/** カードの種類。シーンは、出されたカードの種類かカードそのものに応じる */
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

/** 生まれ・職業。そのカードが手札に入る（一人目はランダムに決め（#52）、二人目からは配ったカードから選ぶ（#132）） */
export const traitSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  text: z.string(),
  cards: z.array(z.string()),
});
export type Trait = z.output<typeof traitSchema>;

/**
 * 戦闘のカード（技、#102）。手番にカウント（count）を払って出す。
 * 当てるのは 2d6＋種類（kind）の能力値 ≥ 敵の回避。sure なら振らずに当たる。
 * mp・hp は、出すときに払う MP・HP（魔法使いの魔法、剣士の技）。all なら敵の全員に当たる
 */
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

/**
 * 職業（#100）。生まれと同じくカードが手札に入り、HP と MP の基本の値を持つ。
 * HP が0になると倒れる。MP は魔法に払う（#99）。
 * 戦闘では、速さ（speed）がラウンドの初めのカウントになり、技（acts）を出す（#102）
 */
export const jobSchema = traitSchema.extend({
  hp: z.int().min(1),
  mp: z.int().min(0),
  speed: z.int().min(1),
  acts: z.array(z.string()).min(1),
  /** 初めから装備しているカード（#111）。書いた順に、部位が空いていれば装備し、空いていなければ袋に入れる */
  equips: z.array(z.string()).optional(),
});
export type Job = z.output<typeof jobSchema>;

/** キャラクターを作るための元データ（data/character.json） */
export const characterBookSchema = z.strictObject({
  cards: z.record(z.string(), cardSchema),
  /** 戦闘のカード（技、#102） */
  acts: z.record(z.string(), actSchema),
  /** 装備のカード（#111） */
  equips: z.record(z.string(), equipSchema).optional(),
  /** 特徴のカード（#161）。どのシナリオでも見つけられる。シナリオの結果の feature に id を書く */
  features: z.record(z.string(), cardSchema).optional(),
  origins: z.array(traitSchema),
  jobs: z.array(jobSchema),
  /** 子供（#218）：生まれも職業もまだ持たない冒険者の、育ったところと、職業の代わりの値 */
  child: z.strictObject({ origin: traitSchema, job: jobSchema }),
  /** だれでも持つカード */
  common: z.array(z.string()),
  /** 「おまかせ」で選ぶ名前の候補（#52） */
  names: z.array(z.string()),
});
export type CharacterBook = z.output<typeof characterBookSchema>;

/**
 * 冒険者の顔（#193）：男・女・フード。書かなければ、まだ選んでいない（フードを出す）。
 * 名前と絵はアプリの components/face/faces.ts が持つ
 */
export const faceSchema = z.enum(['man', 'woman', 'hood']);
export type Face = z.output<typeof faceSchema>;

/** 保存した冒険者の顔。知らない顔（あとで無くした顔など）なら、冒険者ごと捨てずに、選んでいないことにする */
const faceField = { face: faceSchema.optional().catch(undefined) };

/**
 * 冒険者に付けた特徴のカード（#161）。シナリオで見つけ、結末で遊ぶ人が採ったもの。
 * シナリオだけの特徴もあるので、id でなくカードそのものを持つ。冒険者デッキに入り、能力値にも数える
 */
const featuresField = { features: z.array(cardSchema).optional() };

/**
 * 見つけたが、冒険者デッキに加えるかをまだ決めていないカード（#220）。冒険1回ごと。
 * id は「冒険の記憶」と同じで、title はシナリオの題
 */
const findsSchema = z.strictObject({
  id: z.string(),
  title: z.string(),
  cards: z.array(cardSchema),
});
export type Finds = z.output<typeof findsSchema>;

/** 読めなければ、冒険者ごと捨てずに、無いことにする */
const findsField = { finds: z.array(findsSchema).optional().catch(undefined) };

/**
 * 思い出のカード（#222）：冒険で何をしたかのカード。見つけたら、選ばなくても冒険者に残る。
 * 手札には入らず、能力値にも数えないので、種類は無い
 */
export const keepsakeSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  text: z.string(),
});
export type Keepsake = z.output<typeof keepsakeSchema>;

/** 読めなければ、冒険者ごと捨てずに、無いことにする */
const keepsakesField = { keepsakes: z.array(keepsakeSchema).optional().catch(undefined) };

/** 冒険者を見分ける番号（#205）。名前は重なることがあるので、冒険の記憶はこれで引く。画面には出さない */
const idField = { id: z.string().optional() };

/** 作った冒険者。生まれと職業は、その id。どちらも無ければ、子供（#218） */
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

/**
 * 冒険者としての値（#147）。シナリオの仲間のうち、酒場に登録できる仲間に書く。
 * 生まれ（origin、character.json の生まれの id。#159）は、ふつうの冒険者と同じく選ぶ。加入したシナリオとは別に持つ。
 * 職業の代わりに HP・MP・速さ・技・初めの装備を持ち、cards は職業のカードに当たる手札（生まれと共通のカードは足される）。
 * 能力値は、ふつうの冒険者と同じく手札から数える
 */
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

/** シナリオの仲間から加わった冒険者（#147）。from は出会ったシナリオの題 */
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

/** 冒険者：酒場で作った冒険者か、シナリオの仲間から加わった冒険者（#147） */
export const characterSchema = z.union([madeSchema, joinedSchema]);
export type Character = z.output<typeof characterSchema>;

/** キャラクターの元データ（data/character.json）を読む */
export const parseCharacterBook = (data: unknown, where = 'キャラクター'): CharacterBook =>
  read(characterBookSchema, data, where);
