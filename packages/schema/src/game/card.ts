import { z } from 'zod';
import { read } from '../read.ts';
import { equipSchema } from './equip.ts';
import { grownSchema, growthSchema } from './growth.ts';

export const KINDS = ['力わざ', '身のこなし', '知恵', '話術', '観察'] as const;

/** 端末や GitHub に残っている、名前を変える前（#277）のデータも読めるように */
const OLD_KINDS: Partial<Record<string, Kind>> = { 力: '力わざ', 身軽: '身のこなし' };

export const kindSchema = z.preprocess(
  (k) => (typeof k === 'string' ? (OLD_KINDS[k] ?? k) : k),
  z.enum(KINDS, { error: `${KINDS.join('・')} のどれか` }),
);
export type Kind = (typeof KINDS)[number];

/** 魔力は、使う場面ができたときに足す（決定 0061） */
export const ABILITIES = ['筋力', '敏捷', '知力', '魅力', '知覚'] as const;

export const abilitySchema = z.enum(ABILITIES, { error: `${ABILITIES.join('・')} のどれか` });
export type Ability = z.output<typeof abilitySchema>;

export const abilitiesSchema = z.partialRecord(abilitySchema, z.int());
export type Abilities = z.output<typeof abilitiesSchema>;

export const cardSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  kind: kindSchema,
  text: z.string(),
  /** 冒険者デッキにあるあいだ、能力値に足す。減るものもある */
  up: abilitiesSchema.optional(),
  /** 冒険者デッキにあるあいだ、いちばん多いときの HP と、攻撃のダメージに足す（#454） */
  hp: z.int().min(1).optional(),
  power: z.int().min(1).optional(),
});
export type Card = z.output<typeof cardSchema>;

/** 行動カード。種類は、判定（roll）にだけ書く（#389） */
export const actionSchema = cardSchema.pick({ id: true, name: true, text: true });

/** 出したカード。判定しない行動カードには、種類が無い */
export const playedCardSchema = cardSchema.partial({ kind: true });
export type PlayedCard = z.output<typeof playedCardSchema>;

export const traitSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  text: z.string(),
  cards: z.array(z.string()),
});
export type Trait = z.output<typeof traitSchema>;

/** 言葉がばらばらに増えると、＋1 がめったに付かなくなるので、ここから選ぶ（#270） */
export const TOPICS = [
  '畑',
  '家畜',
  '天気',
  '森',
  '足跡',
  '罠',
  '品物',
  '商い',
  '草',
  'けが',
  '病気',
  '獣',
  '丘',
  '見張り',
] as const;

export const topicSchema = z.enum(TOPICS, { error: `${TOPICS.join('・')} のどれか` });
export type Topic = z.output<typeof topicSchema>;

/** 子供がはじめに選ぶ特徴（農家育ちなど）。手札には入らず、タグが合う判定に＋1する */
export const birthSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  text: z.string(),
  topics: z.array(topicSchema).min(1),
});
export type Birth = z.output<typeof birthSchema>;

/** 当てるのは 2d6＋種類（kind）に対応する能力値のボーナス ≥ 敵の回避。sure なら振らずに当たる。mp・hp は、出すときに払う。damage が0なら、敵をねらわない */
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
  /** 「たたかう」のような名前の技で、知らせに出すことば（「斧を振りおろした」） */
  says: z.string().optional(),
  /** 当てる判定に足す */
  hit: z.int().optional(),
  /** 当たった敵のカウントを減らす */
  slow: z.int().min(1).optional(),
  /** 当たった敵の守りを、そのラウンドのあいだ下げる */
  strip: z.int().min(1).optional(),
  /** 敵を引きつけ、次に受けるダメージを減らす */
  ward: z.int().min(1).optional(),
  /** その戦闘のあいだ、全員の当てる判定に足す */
  light: z.int().min(1).optional(),
  /** その戦闘のあいだ、全員のダメージに足す */
  edge: z.int().min(1).optional(),
  /** 1つの戦闘で1回だけ出せる */
  once: z.boolean().optional(),
  /** 1ラウンドに出せる回数。書かなければ、何回でも */
  perRound: z.int().min(1).optional(),
  /** 敵の守りを無視する */
  pierce: z.boolean().optional(),
  /** 敵を引きつけ、次の攻撃をかわす */
  dodge: z.boolean().optional(),
  /** 当たった敵の、次の攻撃を外させる */
  blind: z.boolean().optional(),
  /** 次に攻撃する仲間が、必ず当てる */
  cue: z.boolean().optional(),
});
export type Act = z.output<typeof actSchema>;

/** 職業と、仲間から加わった冒険者（adventurer）が、同じように持つ値 */
const fighterFields = {
  hp: z.int().min(1),
  mp: z.int().min(0),
  speed: z.int().min(1),
  acts: z.array(z.string()).min(1),
  /** 能力値の基本値。書かなければ3 */
  abilities: abilitiesSchema.optional(),
  /** 書いた順に、部位が空いていれば装備し、空いていなければ袋に入れる */
  equips: z.array(z.string()).optional(),
};

export const jobSchema = traitSchema.extend(fighterFields);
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
  births: z.array(birthSchema),
  /** grown を持つ冒険者の、技と HP の増え方（#416） */
  growth: growthSchema.optional(),
  /** だれでも持つカード */
  common: z.array(z.string()),
  /** 「おまかせ」で選ぶ名前の候補 */
  names: z.array(z.string()),
});
export type CharacterBook = z.output<typeof characterBookSchema>;

/** 名前と絵は、アプリの components/face/faces.ts が持つ */
export const plainFaceSchema = z.enum(['man', 'woman']);
export type PlainFace = z.output<typeof plainFaceSchema>;

/** ベルハイムの四人は、その人の絵を持つ（#414） */
export const castFaceSchema = z.enum(['gareth', 'sena', 'nico', 'iris']);
export type CastFace = z.output<typeof castFaceSchema>;

export const faceSchema = z.enum([...plainFaceSchema.options, ...castFaceSchema.options]);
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
  /** 子供だけが持つ。元データに無ければ、また選んでもらう */
  birth: z.string().optional(),
  grown: grownSchema.optional(),
  ...faceField,
  ...featuresField,
  ...findsField,
  ...keepsakesField,
});
export type Made = z.output<typeof madeSchema>;

/** 職業の代わりに、値と技を持つ（#147）。cards は職業のカードに当たり、生まれと共通のカードは足される */
export const adventurerSchema = z.strictObject({
  origin: z.string(),
  cards: z.array(z.string()),
  ...fighterFields,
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
