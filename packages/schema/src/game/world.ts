import { z } from 'zod';
import { read } from '../read.ts';

/** そのシーンだけでの見え方は、場のカード（scenario.ts の field）に書く */
export const worldCardSchema = z.strictObject({
  id: z.string(),
  /** place はロケーション、person は NPC（話が通じる）、object はオブジェクト（動物も。話は通じない）、info は情報（形は無い） */
  kind: z.enum(['place', 'person', 'object', 'info']),
  name: z.string(),
  text: z.string(),
  /** NPC の欲しいもの。遊ぶ画面には出さない */
  want: z.string().optional(),
  /** 相手のカードが決まっていない関わりは、つながりでなくタグで書く */
  tags: z.array(z.string()),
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
