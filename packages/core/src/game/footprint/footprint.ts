import type { Card, Kind, PlayedCard } from '../../card/types.ts';
import type { Beat, Outcome } from '../../scenario/types.ts';
import type { BattleEnd } from '../battle/battle.ts';
import type { BattleLine } from '../battle/turn.ts';
import type { Dice } from '../dice.ts';
import type { Equip } from '../party/gear.ts';
import type { Words } from '../../scenario/natures.ts';
import type { Now, Play } from '../play.ts';

/** 冒険者がすることを決めて、伝えること。気づきから同じシーンを作り直すのにも使う（#58） */
export type Declaration =
  /** who は、ランダムにダメージを受けた人の、パーティーの中の位置 */
  | { do: 'card'; id: string; dice?: Dice; who?: number }
  | { do: 'act'; id: string; dice?: Dice; target?: string }
  | { do: 'flee' }
  /** by は、指示した仲間の id */
  | { do: 'move'; by: string; name: string; target?: string }
  | { do: 'equip'; id: string; on: boolean }
  | { do: 'fate'; dice: Dice }
  /** who は、はじめの組へ行った人の、パーティーの中の位置 */
  | { do: 'split'; who: number[] };

/** 出したカードの結果 */
export interface Last {
  card: PlayedCard;
  outcome: Outcome;
  /** 文を直すときに使う、シナリオの中の場所（#29） */
  at?: (string | number)[];
  roll?: { kind: Kind; dice: Dice; bonus: number; target: number; ok: boolean; birth?: string };
  /** 失ったカードの名前 */
  lost?: string[];
  /** パーティーなら、全員が倒れたとき */
  fell?: boolean;
  /** パーティーで遊ぶときだけ付ける */
  by?: string;
  hurtWho?: string[];
  /** その場にいなかった人の名前（#419） */
  absent: string[];
}

export type Result =
  /** beat は、入ったときの中身。GM があとで直しても、過去は変わらない（#340） */
  | {
      type: 'enter';
      beatId: string;
      beat: Beat;
      dealt: Card[];
      /** 入ったときの {ひとこと} など。あとの行動で性格が変わっても、過去は変わらない（#372） */
      words: Words;
      absent: string[];
      /** 二手に分かれているときの場所 */
      place?: string;
    }
  | { type: 'split'; who: string[]; label: string }
  | { type: 'card'; last: Last }
  | { type: 'equip'; gear: Pick<Equip, 'id' | 'name' | 'text'>; on: boolean }
  | { type: 'battle' }
  | BattleLine
  | { type: 'end'; end: BattleEnd }
  | { type: 'fate'; text: string }
  /** 戦闘で見つけた特徴。遊んでいるあいだは知らせない（#161） */
  | { type: 'found'; features: (string | Card)[] };

export interface Footprint {
  /** 宣言したところ。beat は、そのときのシーンの中身（#340）。in は、シーンの中のどこか */
  beatId: string;
  beat: Beat;
  in: Now['in'];
  /** 遊び始めの足跡には無い */
  declared?: Declaration;
  /** 起きた順 */
  results: Result[];
}

const END_TEXT: Record<BattleEnd, string> = {
  win: '戦いに勝った',
  lose: '戦いに敗れた……',
  flee: '逃げ出した',
};

/** カードの結果は、文が何通もあるので messages.ts で作る */
export function noticeOf(r: Result): string | undefined {
  switch (r.type) {
    case 'notice':
    case 'fate':
      return r.text;
    case 'round':
      return `ラウンド${String(r.round)}`;
    case 'battle':
      return '戦闘が始まった';
    case 'end':
      return END_TEXT[r.end];
    case 'split':
      return `${r.who.join('と')}は、${r.label}`;
    case 'equip':
      return r.on ? `「${r.gear.name}」を装備した` : `「${r.gear.name}」を袋にしまった`;
    default:
      return undefined;
  }
}

const latestOf = (play: Play): Result[] => play.footprints.at(-1)?.results ?? [];

/** いちばん新しい足跡の、カードの結果のほかの知らせ */
export const noticesOf = (play: Play): string[] => latestOf(play).flatMap((r) => noticeOf(r) ?? []);

/** いちばん新しい足跡がカードなら、その結果 */
export const lastOf = (play: Play): Last | undefined =>
  latestOf(play).flatMap((r) => (r.type === 'card' ? [r.last] : []))[0];
