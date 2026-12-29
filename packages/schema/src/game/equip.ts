import { z } from 'zod';

/** 部位とタグの決まりは packages/core/src/game/party/gear.ts が正。ここは形だけを見る（#111） */

/** 足すのは装備しているときだけ。hp・mp は最大に足す。speed は減ることもある */
const bonus = z.int().optional();

export const equipSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  text: z.string(),
  /** 部位のタグ。装備しているあいだは「装備中」も付く */
  tags: z.array(z.string()).min(1),
  hp: bonus,
  mp: bonus,
  /** 受けるダメージを減らす（最低1は受ける） */
  guard: bonus,
  /** 技のダメージに足す */
  power: bonus,
  speed: bonus,
});
export type Equip = z.output<typeof equipSchema>;
