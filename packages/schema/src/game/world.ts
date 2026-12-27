import { z } from 'zod';
import { read } from '../read.ts';

/**
 * 世界観カード（#221）：話をまたいで使う、場所・人・物・知っていること。
 * そのシーンだけでの見え方は、場のカード（scenario.ts の field）に書く
 */
export const worldCardSchema = z.strictObject({
  id: z.string(),
  /**
   * 種類（#234）。place はロケーション（そこへ行ける）、person は NPC（話が通じる）、
   * object はオブジェクト（物・動物・しかけ。調べる・使う・相手をするが、話は通じない）、info は情報（うわさ・手がかり。形は無い）
   */
  kind: z.enum(['place', 'person', 'object', 'info']),
  name: z.string(),
  /** ひとこと */
  text: z.string(),
  /** 欲しいもの（#239）：NPC がそうする理由を、一言で。遊ぶ画面には出さない */
  want: z.string().optional(),
  /** 1語の目印。相手のカードが決まっていない関わりは、つながりでなくタグで書く */
  tags: z.array(z.string()),
  /** 未定：まだ決めきっていないこと。次の話を考える手がかりにする */
  seed: z.boolean().optional(),
});
export type WorldCard = z.output<typeof worldCardSchema>;

/** つながり：from から見た to との関係を、短いことばで書く */
export const worldLinkSchema = z.strictObject({
  from: z.string(),
  to: z.string(),
  text: z.string(),
  /** 「友だち」「となり」のように、どちらから見ても同じ関係 */
  mutual: z.boolean().optional(),
  seed: z.boolean().optional(),
});
export type WorldLink = z.output<typeof worldLinkSchema>;

/** カードプール：世界観カードのすべてと、そのつながり（data/world.json） */
export const worldSchema = z.strictObject({
  cards: z.array(worldCardSchema),
  links: z.array(worldLinkSchema),
});
export type World = z.output<typeof worldSchema>;

export const parseWorld = (data: unknown, where = '世界観カード'): World =>
  read(worldSchema, data, where);
