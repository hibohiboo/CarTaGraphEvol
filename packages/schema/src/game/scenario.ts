import { z } from 'zod';
import { equipSchema } from './equip.ts';
import {
  actionSchema,
  adventurerSchema,
  cardSchema,
  plainFaceSchema,
  kindSchema,
  keepsakeSchema,
  topicSchema,
} from './card.ts';
import { read } from '../read.ts';

/** 'seed' は作者が最初から置いたもの。数値は、その番号の Issue（遊んだ人の提案）から生まれたもの */
export const sourceSchema = z.union([z.literal('seed'), z.number()], {
  error: "'seed' か、提案の Issue 番号でなければならない",
});
export type Source = z.output<typeof sourceSchema>;

const positiveInt = z.int().min(1);

export const dealtGroupSchema = z.enum(['仲間', '持ち物'], { error: '仲間・持ち物 のどれか' });
export type DealtGroup = z.output<typeof dealtGroupSchema>;

export const dealtSchema = z.strictObject({
  group: dealtGroupSchema,
  card: cardSchema,
  /** シナリオの companions の id */
  companion: z.string().optional(),
});
export type Dealt = z.output<typeof dealtSchema>;

/** id なら character.json の features、カードならこのシナリオだけの特徴 */
const featureSchema = z.array(z.union([z.string(), cardSchema])).optional();

export const fieldFaceSchema = z.strictObject({ name: z.string(), text: z.string() });
export type FieldFace = z.output<typeof fieldFaceSchema>;

/** id は、そのシーンの中で重ならない */
const fieldSchema = fieldFaceSchema.extend({ id: z.string() });

/** 失敗の結果に、判定は重ねない */
const plainOutcomeSchema = z.strictObject({
  text: z.array(z.string()),
  /** 無ければ、同じシーンにとどまる */
  to: z.string().optional(),
  from: sourceSchema,
  hurt: positiveInt.optional(),
  /** 書かなければカードを出した人、all は倒れていない全員、random はそのうちのひとり */
  hurtWho: z.enum(['all', 'random']).optional(),
  gain: z.array(dealtSchema).optional(),
  /** カードの id */
  lose: z.array(z.string()).optional(),
  equip: z.array(equipSchema).optional(),
  /** カードを出した人が見つけ、結末で冒険者デッキに加えるかを選ぶ。遊んでいるあいだは知らせない */
  feature: featureSchema,
  /** 話の中で選んだ特徴。結末で選ばせず、そのまま冒険者デッキに加える（#372） */
  grant: featureSchema,
  /** 選ばなくても、冒険者証に残る */
  keepsake: z.array(keepsakeSchema).optional(),
  /** id はそのシーンの field のカード。名前と文は、裏返ったあとの面 */
  flip: z.array(fieldSchema).optional(),
});

/** 2d6＋ボーナスが target 以上なら成功で、もとの結果になる */
export const rollSchema = z.strictObject({
  /** どんなやり方か。足す能力値が決まり、カードの印にもなる */
  kind: kindSchema,
  target: z.int().min(2).max(12),
  /** はじめに選んだ特徴のタグと合えば、＋1する */
  topic: topicSchema.optional(),
  failure: plainOutcomeSchema,
});
export type Roll = z.output<typeof rollSchema>;

export const outcomeSchema = plainOutcomeSchema.extend({ roll: rollSchema.optional() });
export type Outcome = z.output<typeof outcomeSchema>;

/** 遊ぶ人には知らせず、最後の二つ名を決めるのに数える（#267） */
export const natureSchema = z.enum(['bold', 'careful', 'heart', 'head', 'dreamer', 'realist']);
export type Nature = z.output<typeof natureSchema>;

/** いちばん片寄った性格。none は、まだ1つもタグが無いとき */
const leadSchema = z.enum([...natureSchema.options, 'none']);
export type Lead = z.output<typeof leadSchema>;

/** 組ごとの多いほうを、並べたもの（決定 0066） */
const epithetKeySchema = z.enum([
  'bold-heart-dreamer',
  'bold-heart-realist',
  'bold-head-dreamer',
  'bold-head-realist',
  'careful-heart-dreamer',
  'careful-heart-realist',
  'careful-head-dreamer',
  'careful-head-realist',
]);
export type EpithetKey = z.output<typeof epithetKeySchema>;

/** has と lacks は、仲間・持ち物のカードか、はじめに選ぶ特徴の id */
export const whenSchema = z.strictObject({
  has: z.array(z.string()).optional(),
  lacks: z.array(z.string()).optional(),
  /** 冒険者の性格が、このどれかのときだけ（#372） */
  lead: z.array(leadSchema).min(1).optional(),
  /** 前の話で見つけた、思い出のカードの id。すべて持つときだけ（#378） */
  kept: z.array(z.string()).min(1).optional(),
  /** 出来合いのパーティーの名前。全員が、その場にいるときだけ（#419） */
  here: z.array(z.string()).min(1).optional(),
});
export type When = z.output<typeof whenSchema>;

export const sceneCardSchema = z.strictObject({
  card: actionSchema,
  outcome: outcomeSchema,
  /** このカードの id を、このシーンで出したあとにだけ出てくる */
  after: z.string().optional(),
  /** 書いた条件を、すべて満たすときだけ出てくる */
  when: whenSchema.optional(),
  /** 話が分かれるところの行動にだけ付ける。遊ぶ画面には出さない */
  nature: natureSchema.optional(),
});
export type SceneCard = z.output<typeof sceneCardSchema>;

/** 敵と仲間の行動は、振らずに当たる。once なら1戦闘に1回だけ */
export const moveSchema = z.strictObject({
  name: z.string(),
  count: positiveInt,
  damage: z.int().min(0),
  once: z.boolean().optional(),
  /** 何回に1回だけ出すか。3なら、3回め・6回めの行動で出す（#455） */
  every: z.int().min(2).optional(),
  /** 次にこの行動を出すとき、先に知らせる文（#455） */
  sign: z.string().optional(),
  /** 次の自分の手番まで、敵の攻撃を引き受ける */
  guard: z.boolean().optional(),
  /** 指示する仲間の行動でだけ見つかる。敵の行動に書いても、何も起きない */
  feature: featureSchema,
});
export type Move = z.output<typeof moveSchema>;

/** 行動は、上から見て出せる最初の1つをする */
export const fighterSchema = z.strictObject({
  hp: positiveInt,
  speed: positiveInt,
  moves: z.array(moveSchema).min(1),
});
export type FighterSpec = z.output<typeof fighterSchema>;

/** weak は HP のいちばん少ない人、last は最後に攻撃してきた人。書かなければ、HP のいちばん多い人（#455） */
export const aimSchema = z.enum(['weak', 'last'], { error: 'weak・last のどちらか' });
export type Aim = z.output<typeof aimSchema>;

/** evade は、冒険者の攻撃が当たるのに要る 2d6＋ボーナス */
export const foeSchema = fighterSchema.extend({
  id: z.string(),
  name: z.string(),
  evade: z.int().min(2).max(13),
  /** 受けるダメージを減らす（最低1は受ける） */
  guard: z.int().min(1).optional(),
  aim: aimSchema.optional(),
  /** 戦闘のカードに出す絵の名前。components/world/foes.ts にあるもの */
  art: z.string().optional(),
  /** 見た目の描写。大きいカードに出す。かたい敵は、ここで分かるように書く（#462） */
  look: z.string().optional(),
});
export type Foe = z.output<typeof foeSchema>;

/** flee が無ければ、逃げられない */
export const battleSchema = z.strictObject({
  foes: z.array(foeSchema).min(1),
  win: z.string(),
  lose: z.string(),
  flee: z.string().optional(),
  /** だれか亡くなったときの、終わり方ごとの行き先。書かなければ、ふつうの行き先へ */
  dead: z
    .strictObject({
      win: z.string().optional(),
      lose: z.string().optional(),
      flee: z.string().optional(),
    })
    .optional(),
  wiped: z.string().optional(),
  /** 倒れている人も、パーティーの全員が見つける */
  feature: z
    .strictObject({ win: featureSchema, lose: featureSchema, flee: featureSchema })
    .optional(),
});
export type Battle = z.output<typeof battleSchema>;

/** 下の並びに、「旧市街」のように出す長さ */
export const PLACE_MAX = 5;
const placeSchema = z.string().regex(/\S/, '空にはできません').max(PLACE_MAX);

const splitGroupSchema = z.strictObject({
  /** シーンの group に書く */
  id: z.string(),
  /** 「旧市街へ」のように、選ぶカードと知らせに出す */
  label: z.string(),
  place: placeSchema,
  /** この組が持っていく、仲間・持ち物のカードの id。書かないカードは、はじめの組が持つ */
  holds: z.array(z.string()).optional(),
});

/** はじめの組へ行く pick 人を、遊ぶ人が選ぶ。残りは、もう一方へ行く */
export const splitSchema = z.strictObject({
  ask: z.string(),
  pick: positiveInt,
  groups: z.tuple([splitGroupSchema, splitGroupSchema]),
  to: z.string(),
});
export type SplitSpec = z.output<typeof splitSchema>;

export const phaseSchema = z.enum(['opening', 'middle', 'climax', 'ending']);

/** 戦闘と結末は、シーンの中身から自動で付くので、ここには無い */
export const beatTypeSchema = z.enum(['talk', 'choice', 'explore', 'obstacle']);

/** 結果の無いカードは出せないので、「それ以外」の結果は置かない（#40） */
export const beatSchema = z.strictObject({
  title: z.string(),
  /** 書く人のためのもの。遊ぶ画面には出さない */
  type: beatTypeSchema.optional(),
  /** 書かなければ、話の流れから決まる。遊ぶ画面には出さない */
  phase: phaseSchema.optional(),
  /** このシーンで起きてほしいこと。遊ぶ画面には出さない */
  aim: z.string().optional(),
  /** 何が決まったら、シーンが終わるか。遊ぶ画面には出さない */
  until: z.string().optional(),
  /** シーンに入ったときに、一度だけ出す */
  text: z.array(z.string()),
  /** text を窓で1文ずつ送り、読み終えたら situation を出す。結末と戦闘では使えない（#316） */
  paced: z.boolean().optional(),
  /** 冒険者の性格で変わることば。text の {ひとこと} に入る */
  byNature: z.record(leadSchema, z.string()).optional(),
  /** 二つ名。text の {二つ名} に入る。{思い出} には、その理由になった思い出の文が入る（#378） */
  epithets: z.record(epithetKeySchema, z.string()).optional(),
  /** {思い出} を読みあげる人。文の中の name を、自分の呼び方 self に変える。台詞の中に書く（#409） */
  reader: z.strictObject({ name: z.string().min(1), self: z.string() }).optional(),
  /** カードを選ぶ間、ずっと見せる */
  situation: z.array(z.string()).optional(),
  sceneCards: z.array(sceneCardSchema),
  byCard: z.record(z.string(), outcomeSchema),
  byKind: z.partialRecord(kindSchema, outcomeSchema),
  end: z.boolean().optional(),
  /** 結末カードの経験点。キャンペーン（campaign）の話の結末に書く（#416） */
  xp: z.int().min(1).optional(),
  /** この結末に着いても、また受けられる。「終えた依頼」にも出ない */
  open: z.boolean().optional(),
  deal: z.array(dealtSchema).optional(),
  field: z.array(fieldSchema).optional(),
  /** 世界観カードの id。遊ぶ画面には出さない */
  world: z.array(z.string()).optional(),
  battle: battleSchema.optional(),
  /** 二手に分かれるシーン。カードの代わりに、組を選ぶ（#419） */
  split: splitSchema.optional(),
  /** その場にいる組。書かなければ、全員がいる */
  group: z.string().optional(),
  /** 組が場所を移ったとき。書かなければ、分かれたときの場所のまま */
  place: placeSchema.optional(),
  /** 酒場に登録する仲間の id。着いたとき、いっしょにいる仲間だけ */
  join: z.array(z.string()).optional(),
});
export type Beat = z.output<typeof beatSchema>;

/** battle があれば、戦闘で自分で戦う */
export const companionSchema = z.strictObject({
  name: z.string(),
  text: z.string(),
  face: plainFaceSchema.optional(),
  battle: fighterSchema.optional(),
  /** 遊ぶ人が行動と狙いを選ぶ。無ければ、自分で動く */
  command: z.boolean().optional(),
  /** 結末のシーンの join に書くと、この値で酒場に登録する */
  adventurer: adventurerSchema.optional(),
});
export type Companion = z.output<typeof companionSchema>;

/** 名前とアイコンは、アプリの components/kind/kinds.ts が持つ */
export const scenarioKindSchema = z.enum([
  'exam',
  'hunt',
  'explore',
  'escort',
  'investigate',
  'chores',
]);
export type ScenarioKind = z.output<typeof scenarioKindSchema>;

/** 種別と並べて、1行に収まる長さ */
export const MOOD_MAX = 6;
export const MOODS_MAX = 3;
/** 貼り紙にはすべて、カードには最初の1つを出す */
const moodsSchema = z
  .array(z.string().regex(/\S/, '空にはできません').max(MOOD_MAX))
  .min(1)
  .max(MOODS_MAX)
  .optional();

/** GM 向け。遊ぶ画面には出さない（#431） */
export const gmNoteSchema = z.strictObject({
  /** 話の流れのまとめ。結末まで書いてよい */
  outline: z.array(z.string()).optional(),
  /** 話の始まる前に何があったか、だれが何を隠しているか */
  background: z.array(z.string()).optional(),
});
export type GmNote = z.output<typeof gmNoteSchema>;

export const scenarioSchema = z.strictObject({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  kind: scenarioKindSchema,
  moods: moodsSchema,
  gm: gmNoteSchema.optional(),
  /** キャンペーンの話でないもの。GM モードで入る酒場にだけ出る */
  hidden: z.boolean().optional(),
  /** 出来合いのパーティーで遊ぶキャンペーン（data/campaigns.json）の id。書かなければ、納屋裏の話 */
  campaign: z.string().optional(),
  start: z.string(),
  beats: z.record(z.string(), beatSchema),
  /** 全員の HP が0以下になったときの行き先 */
  limit: z
    .strictObject({
      to: z.string(),
      dead: z.string().optional(),
      wiped: z.string().optional(),
    })
    .optional(),
  /** 倒れた人は生死判定をし、失敗すると亡くなる */
  deadly: z.boolean().optional(),
  /** 書かなければ、話が残る結末（open）のほかは、結末に着いたらもう受けられない */
  repeat: z.boolean().optional(),
  /** 済んだかを、人ごとに見る。キャンペーンの話に付ける */
  each: z.boolean().optional(),
  /** 前の話の id。その話を終えた人にだけ出る */
  follows: z.string().optional(),
  companions: z.record(z.string(), companionSchema).optional(),
  /** 書かなければ1人。酒場で組めるのは4人までなので、max は4まで */
  party: z.strictObject({ min: z.int().min(1), max: z.int().min(1) }).optional(),
});
export type Scenario = z.output<typeof scenarioSchema>;

export const parseScenario = (data: unknown, where = 'シナリオ'): Scenario =>
  read(scenarioSchema, data, where);

export const comingScenarioSchema = z.strictObject({
  title: z.string(),
  summary: z.string(),
  kind: scenarioKindSchema,
  moods: moodsSchema,
});
export type ComingScenario = z.output<typeof comingScenarioSchema>;

export const comingListSchema = z.strictObject({ coming: z.array(comingScenarioSchema) });

export const parseComing = (data: unknown, where = '準備中のシナリオ'): ComingScenario[] =>
  read(comingListSchema, data, where).coming;
