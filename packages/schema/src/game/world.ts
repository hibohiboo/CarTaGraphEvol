import { z } from 'zod';
import { read } from '../read.ts';

/** そのシーンだけでの見え方は、場のカード（scenario.ts の field）に書く */
export const worldCardSchema = z.strictObject({
  id: z.string(),
  /** place はロケーション、person は NPC（話が通じる）、object はオブジェクト（家畜も。話は通じない）、monster は野や森にいる生き物、info は情報（形は無い） */
  kind: z.enum(['place', 'person', 'object', 'monster', 'info']),
  name: z.string(),
  /** 入っているカードの id。人なら家。役割や、よく行く所は、つながりに書く */
  in: z.string().optional(),
  text: z.string(),
  more: z.string().optional(),
  /** 世界観カードを遊ぶ人に見せるようにしても、これは隠す */
  secret: z.string().optional(),
  /** NPC とモンスターの、見て分かる姿だけ。NPC のふるまいは habit に、モンスターの習性は more に書く。シナリオの描写をそろえるため */
  look: z.string().optional(),
  /** NPC の癖。いつものふるまいや話し方 */
  habit: z.string().optional(),
  /** NPC の欲しいもの。遊ぶ画面には出さない */
  want: z.string().optional(),
  /** 相手のカードが決まっていない関わりは、つながりでなくタグで書く */
  tags: z.array(z.string()),
  /** どのキャンペーンの設定か。登場した話と、入っている場所から決まらないときだけ書く（#439）。納屋裏の話は village。どれとも決まらなければ、世界に共通の設定になる */
  campaign: z.string().optional(),
  /** まだ決めきっていない印（未定） */
  seed: z.boolean().optional(),
});
export type WorldCard = z.output<typeof worldCardSchema>;

/** text は、from から見た to との関係 */
export const worldLinkSchema = z.strictObject({
  from: z.string(),
  to: z.string(),
  text: z.string(),
  /** 「友だち」「となり」のように、どちらから見ても同じ関係 */
  mutual: z.boolean().optional(),
  seed: z.boolean().optional(),
});
export type WorldLink = z.output<typeof worldLinkSchema>;

export const worldSchema = z.strictObject({
  cards: z.array(worldCardSchema),
  links: z.array(worldLinkSchema),
});
export type World = z.output<typeof worldSchema>;

export const parseWorld = (data: unknown, where = '世界観カード'): World =>
  read(worldSchema, data, where);
