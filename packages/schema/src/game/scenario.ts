import { z } from 'zod';
import { equipSchema } from './equip.ts';
import { adventurerSchema, cardSchema, faceSchema, kindSchema, keepsakeSchema } from './card.ts';
import { read } from '../read.ts';

/**
 * 結果の出どころ。
 * - 'seed'：作者が最初から置いたもの
 * - 数値：その番号の Issue（遊んだ人の提案）から生まれたもの。1以上の整数かは check.ts の has-source が見る
 */
export const sourceSchema = z.union([z.literal('seed'), z.number()], {
  error: "'seed' か、提案の Issue 番号でなければならない",
});
export type Source = z.output<typeof sourceSchema>;

/** 1以上の整数 */
const count = z.int().min(1);

/** カードのまとまり。仲間と持ち物は、シーンに入ると配られ、シナリオの終わりまで持つ（#42） */
export const dealtGroupSchema = z.enum(['仲間', '持ち物'], { error: '仲間・持ち物 のどれか' });
export type DealtGroup = z.output<typeof dealtGroupSchema>;

export const dealtSchema = z.strictObject({
  group: dealtGroupSchema,
  card: cardSchema,
  /** 仲間のカードのとき、だれのカードか（シナリオの companions の id。#76） */
  companion: z.string().optional(),
});
export type Dealt = z.output<typeof dealtSchema>;

/** 見つける特徴（#161）。id なら character.json の features（どのシナリオでも使える）、カードならこのシナリオだけの特徴 */
const featureSchema = z.array(z.union([z.string(), cardSchema])).optional();

/** 場のカード（#216）の1つの面：名前と文 */
export const fieldFaceSchema = z.strictObject({ name: z.string(), text: z.string() });
export type FieldFace = z.output<typeof fieldFaceSchema>;

/** 場のカード（#216）：シーンにある物や人。手札には入らず、旅路ボードに置く。id は、そのシーンの中で重ならない */
const fieldSchema = fieldFaceSchema.extend({ id: z.string() });

/** 判定のない結果。判定に失敗したときの結果も、この形（判定を重ねない） */
const plainOutcomeSchema = z.strictObject({
  text: z.array(z.string()),
  /** 行き先のシーン。無ければ、同じシーンにとどまる */
  to: z.string().optional(),
  from: sourceSchema,
  /** 受けるダメージ（#42）。HP をこの数だけ減らす（#100） */
  hurt: count.optional(),
  /**
   * パーティーで遊ぶとき（#147）、だれがダメージを受けるか。書かなければ、カードを出した人。
   * all はパーティーの全員（倒れていない人）、random は倒れていない人からランダムにひとり
   */
  hurtWho: z.enum(['all', 'random']).optional(),
  /** 手に入れるカード（#63）。仲間・持ち物として、シナリオの終わりまで持つ */
  gain: z.array(dealtSchema).optional(),
  /** 失うカードの id（#63）。持っている仲間・持ち物のカードから除く */
  lose: z.array(z.string()).optional(),
  /** 手に入れる装備のカード（#111）。袋に入る */
  equip: z.array(equipSchema).optional(),
  /** 見つける特徴（#161）。カードを出した人が見つけ、結末で、冒険者デッキに加えるかを遊ぶ人が選ぶ。遊んでいるあいだは知らせない */
  feature: featureSchema,
  /** 見つける思い出のカード（#222）。カードを出した人が見つけ、結末で見せる。選ばなくても、冒険者証に残る */
  keepsake: z.array(keepsakeSchema).optional(),
  /** 裏返す場のカード（#216）。id はそのシーンの field のカードで、名前と文は裏返ったあとの面 */
  flip: z.array(fieldSchema).optional(),
});

/** 判定（#42）。2d6 が target 以上なら成功でもとの結果、下回れば failure の結果になる */
export const rollSchema = z.strictObject({
  target: z.int().min(2).max(12),
  failure: plainOutcomeSchema,
});
export type Roll = z.output<typeof rollSchema>;

/** カードを出した結果 */
export const outcomeSchema = plainOutcomeSchema.extend({ roll: rollSchema.optional() });
export type Outcome = z.output<typeof outcomeSchema>;

/** カードが出てくる条件（#63）。どちらも仲間・持ち物のカードの id */
export const whenSchema = z.strictObject({
  has: z.array(z.string()).optional(),
  lacks: z.array(z.string()).optional(),
});
export type When = z.output<typeof whenSchema>;

/** そのシーンにだけあるカード。だれの手札にも加わる */
export const sceneCardSchema = z.strictObject({
  card: cardSchema,
  outcome: outcomeSchema,
  /**
   * このカードの id を、このシーンで出したあとにだけ出てくる（#44）。
   * 例：仲間と相談して、とどまったあとに増えるカード
   */
  after: z.string().optional(),
  /**
   * 持っているカードで、出てくるかを決める（#63）。has のカードをすべて持ち、lacks のカードをどれも持たないときだけ出てくる。
   * 例：依頼を済ませたカードを持っていたら、その依頼は広場に出ない
   */
  when: whenSchema.optional(),
});
export type SceneCard = z.output<typeof sceneCardSchema>;

/** 敵と仲間の行動（#102）。振らずに当たる。once なら1戦闘に1回だけ */
export const moveSchema = z.strictObject({
  name: z.string(),
  count: count,
  damage: z.int().min(0),
  once: z.boolean().optional(),
  /** かばう（#109）：次の自分の手番まで、敵の攻撃を引き受ける */
  guard: z.boolean().optional(),
  /** 指示する仲間（command）の行動なら、選ばせたときに、リーダーが見つける特徴（#201）。敵の行動に書いても、何も起きない */
  feature: featureSchema,
});
export type Move = z.output<typeof moveSchema>;

/**
 * 戦う力（#102）。行動は上から見て、出せる最初の1つをする（once を使い終えたものは飛ばす）。
 * 敵は、いちばん HP の多い相手（同じなら冒険者）を、仲間は、いちばん HP の少ない敵を狙う
 */
export const fighterSchema = z.strictObject({
  hp: count,
  speed: count,
  moves: z.array(moveSchema).min(1),
});
export type FighterSpec = z.output<typeof fighterSchema>;

/** 敵（#102）。回避（evade）は、冒険者の攻撃が当たるのに要る 2d6＋能力値 */
export const foeSchema = fighterSchema.extend({
  id: z.string(),
  name: z.string(),
  evade: z.int().min(2).max(13),
});
export type Foe = z.output<typeof foeSchema>;

/** 戦闘（#102）。勝ち（win）・負け（lose）・逃げた（flee）の行き先。flee が無ければ逃げられない */
export const battleSchema = z.strictObject({
  foes: z.array(foeSchema).min(1),
  win: z.string(),
  lose: z.string(),
  flee: z.string().optional(),
  /** 生死判定（#209）でだれか亡くなったときの、終わり方ごとの行き先。書かなければ、ふつうの行き先へ */
  dead: z
    .strictObject({
      win: z.string().optional(),
      lose: z.string().optional(),
      flee: z.string().optional(),
    })
    .optional(),
  /** 全滅したとき（#209）の行き先 */
  wiped: z.string().optional(),
  /** 戦闘の終わり方で見つける特徴（#201）。倒れている人も、パーティーの全員が見つける */
  feature: z
    .strictObject({ win: featureSchema, lose: featureSchema, flee: featureSchema })
    .optional(),
});
export type Battle = z.output<typeof battleSchema>;

/** シーンのフェイズ（#243）：オープニング・ミドル・クライマックス・エンディング */
export const phaseSchema = z.enum(['opening', 'middle', 'climax', 'ending']);

/** 書く人が選ぶシーンの種別（#237）。戦闘と結末は、シーンの中身から自動で付くので、ここには無い。選べば、自動より優先する */
export const beatTypeSchema = z.enum(['talk', 'choice', 'explore', 'obstacle']);

/** シーン。結果の無いカードは出せないので、「それ以外」の結果（otherwise）は置かない（#40） */
export const beatSchema = z.strictObject({
  title: z.string(),
  /** シーンの種別（#237）：会話・選択・探索・障害。「シナリオ編集」のボードにだけ出す */
  type: beatTypeSchema.optional(),
  /** シーンのフェイズ（#243）。書かなければ、話の流れから決まる。「シナリオ編集」のボードを区切るのに使い、遊ぶ画面には出さない */
  phase: phaseSchema.optional(),
  /** シーンの目的（#237）：このシーンで、何が起きてほしいか。書く人のためのもので、遊ぶ画面には出さない */
  aim: z.string().optional(),
  /** シーンの終了条件（#237）：何が決まったら、シーンが終わるか。書く人のためのもので、遊ぶ画面には出さない */
  until: z.string().optional(),
  /** シーンに入ったときに一度だけ読む説明（#50） */
  text: z.array(z.string()),
  /** 状況（#50）。説明を読み終えたあと、カードを選ぶ間ずっと見せる短い文 */
  situation: z.array(z.string()).optional(),
  sceneCards: z.array(sceneCardSchema),
  /** 特定のカードごとの結果（キャラクターのカードの id） */
  byCard: z.record(z.string(), outcomeSchema),
  /** カードの種類ごとの結果 */
  byKind: z.partialRecord(kindSchema, outcomeSchema),
  end: z.boolean().optional(),
  /** 話が残る結末か（#211）。付けると、この結末のあとも、また受けられる。冒険者証の「終えた依頼」にも出ない */
  open: z.boolean().optional(),
  /** このシーンに入ったときに配られるカード（#42） */
  deal: z.array(dealtSchema).optional(),
  /** このシーンにある場のカード（#216） */
  field: z.array(fieldSchema).optional(),
  /** このシーンに出る世界観カード（#221）の id。遊ぶ画面には出さず、世界観カードの図で、どの話に出るかを数える */
  world: z.array(z.string()).optional(),
  /** このシーンに入ると始まる戦闘（#102）。終わると、勝敗の行き先へ移る */
  battle: battleSchema.optional(),
  /** 結末のシーンで、酒場に登録する仲間の id（#147）。このシーンに着いたとき、いっしょにいる仲間だけ */
  join: z.array(z.string()).optional(),
});
export type Beat = z.output<typeof beatSchema>;

/** 仲間（#76）。冒険者証に、人ごとに名前と紹介を出す。battle があれば戦闘で自分で戦う（#102） */
export const companionSchema = z.strictObject({
  name: z.string(),
  /** 紹介。どんな人か */
  text: z.string(),
  /** 顔（#193）。書かなければフード */
  face: faceSchema.optional(),
  battle: fighterSchema.optional(),
  /** 戦闘で、遊ぶ人が行動と狙いを選ぶ仲間か（#109）。無ければ、決まりで自分で動く */
  command: z.boolean().optional(),
  /** 酒場に登録できる仲間の、冒険者としての値（#147）。結末のシーンの join に書くと、登録する */
  adventurer: adventurerSchema.optional(),
});
export type Companion = z.output<typeof companionSchema>;

/**
 * 依頼の種別（#185）：試験・討伐・探索・護衛・調査・雑用。
 * 酒場の貼り紙に、種別ごとのアイコンを出す。名前とアイコンはアプリの components/kind/kinds.ts が持つ
 */
export const scenarioKindSchema = z.enum([
  'exam',
  'hunt',
  'explore',
  'escort',
  'investigate',
  'chores',
]);
export type ScenarioKind = z.output<typeof scenarioKindSchema>;

/** 雰囲気の言葉の長さ。カードの上の段に、種別と並べて1行に収まる長さ（#187） */
export const MOOD_MAX = 6;
/** 雰囲気の言葉を付けられる数（#187） */
export const MOODS_MAX = 3;
/**
 * 雰囲気の言葉（#187）：「討伐×共闘」のように、種別に添えて出す。3つまで。無ければ書かない。
 * 貼り紙にはすべて、カードには最初の1つを出す
 */
const moodsSchema = z
  .array(z.string().regex(/\S/, '空にはできません').max(MOOD_MAX))
  .min(1)
  .max(MOODS_MAX)
  .optional();

export const scenarioSchema = z.strictObject({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  /** 依頼の種別（#185） */
  kind: scenarioKindSchema,
  moods: moodsSchema,
  /** ふだんの掲示板に出さない依頼か（#218）。GM モードのときだけ出る */
  hidden: z.boolean().optional(),
  start: z.string(),
  beats: z.record(z.string(), beatSchema),
  /** 倒れたとき（#42・#100）。全員の HP が0以下になったら、to のシーンへ行く。dead・wiped は戦闘と同じ（#209） */
  limit: z
    .strictObject({
      to: z.string(),
      dead: z.string().optional(),
      wiped: z.string().optional(),
    })
    .optional(),
  /** 命の危険があるか（#209）。あれば、倒れた人は生死判定をし、失敗すると亡くなる。貼り紙にも出る */
  deadly: z.boolean().optional(),
  /** 何度でも受けられるか（#211）。書かなければ、話が残る結末（open）のほかは、結末に着いたらもう受けられない */
  repeat: z.boolean().optional(),
  /** 済んだかを、人ごとに見るか（#218）。キャンペーンの話に付ける。ほかの人が終えていても、終えていない人なら受けられる */
  each: z.boolean().optional(),
  /** このシナリオで出会う仲間（#76）。仲間のカードは companion で、ここの id を指す */
  companions: z.record(z.string(), companionSchema).optional(),
  /**
   * 何人のパーティーで遊ぶか（#147）。固定なら min と max を同じにする。書かなければ1人。
   * 酒場で組めるパーティーは4人までなので、max は4まで（シナリオの検査 party-range）
   */
  party: z.strictObject({ min: z.int().min(1), max: z.int().min(1) }).optional(),
});
export type Scenario = z.output<typeof scenarioSchema>;

/** シナリオ（scenarios/*.json）を読む */
export const parseScenario = (data: unknown, where = 'シナリオ'): Scenario =>
  read(scenarioSchema, data, where);

/** 準備中のシナリオ（シナリオ名・ひとこと・依頼の種別・雰囲気） */
export const comingScenarioSchema = z.strictObject({
  title: z.string(),
  summary: z.string(),
  kind: scenarioKindSchema,
  moods: moodsSchema,
});
export type ComingScenario = z.output<typeof comingScenarioSchema>;

/** 準備中のシナリオの一覧（data/scenarios.json） */
export const comingListSchema = z.strictObject({ coming: z.array(comingScenarioSchema) });

/** 準備中のシナリオの一覧を読む */
export const parseComing = (data: unknown, where = '準備中のシナリオ'): ComingScenario[] =>
  read(comingListSchema, data, where).coming;
