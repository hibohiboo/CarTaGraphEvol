import { z } from 'zod';

/**
 * 装備のカード（#111）。部位のタグで、いっしょに装備できるかが決まる。
 * 部位とタグの決まりは、ゲームの規則なので packages/core/src/game/gear.ts が正。ここは形だけを見る
 * （知らないタグは、シナリオとカードの検査が見つける）。
 */

/** 装備で変わる値（仮）。足すのは装備しているときだけ。速さは減ることもある */
const bonus = z.int().optional();

export const equipSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  text: z.string(),
  /** 部位のタグ（「片手」「両手」「頭」「体」のどれか1つ）。装備しているあいだは「装備中」も付く */
  tags: z.array(z.string()).min(1),
  /** HP の最大に足す */
  hp: bonus,
  /** MP の最大に足す */
  mp: bonus,
  /** 守り：戦闘で受けるダメージを減らす（最低1は受ける） */
  guard: bonus,
  /** 力：技のダメージに足す */
  power: bonus,
  /** 速さ：ラウンドの初めのカウントに足す */
  speed: bonus,
});
export type Equip = z.output<typeof equipSchema>;
