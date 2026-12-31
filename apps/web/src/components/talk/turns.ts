import { SPEECH } from '@cartagraph/core/scenario/rules/talk-check.ts';
import type { LogLine } from '@cartagraph/core/game/footprint/log.ts';

export interface Said {
  /** 出したカードの名前 */
  put?: string;
  text: string;
}

/** gm は語り、other は話の中の人、me は遊ぶ人が出したカード、ours はパーティーの人の台詞（#421）。note は仕組みの知らせで、だれも話していない */
export interface Turn {
  side: 'gm' | 'other' | 'ours' | 'me' | 'note';
  who: string;
  /** 台詞の表情。無ければ、いつもの絵 */
  look?: string;
  /** アイコンの右上に出す、感情マーク */
  mark?: string;
  said: Said[];
}

const one = (side: Turn['side'], who: string, said: Said): Turn => ({ side, who, said: [said] });

/** 「名前：「…」」は、その人の台詞。後ろに語りを続けた文は、検査（speech-alone）で止める */
function spoken(text: string, ours: string[]): Turn {
  const [, who, look, mark, words] = SPEECH.exec(text) ?? [];
  if (!who || words === undefined) return one('gm', 'GM', { text });
  const turn = one(ours.includes(who) ? 'ours' : 'other', who, { text: words });
  return { ...turn, ...(look ? { look } : {}), ...(mark ? { mark } : {}) };
}

export function turnIn(
  { kind, text, more = '', by }: LogLine,
  leader = '',
  ours: string[] = [],
): Turn {
  if (kind === 'put') return one('me', by ?? leader, { put: text, text: more });
  return kind === 'note' ? one('note', '', { text }) : spoken(text, ours);
}

const isSame = (a: Turn, b: Turn): boolean =>
  a.side === b.side && a.who === b.who && a.look === b.look && a.mark === b.mark;

/** 同じ人が同じ表情とマークで続けて話すときは、1つにまとめる */
export function turnsOf(lines: LogLine[], leader: string, ours: string[] = []): Turn[] {
  const turns: Turn[] = [];
  for (const t of lines.map((l) => turnIn(l, leader, ours))) {
    const last = turns.at(-1);
    if (last && isSame(last, t)) last.said.push(...t.said);
    else turns.push(t);
  }
  return turns;
}

const TONES = 8;

/** 人ごとに、いつも同じ色にする。5 は、ごっこ遊び時代の6人の色が重ならない数 */
export const toneOf = (who: string): number =>
  Array.from(who).reduce((n, c) => (n * 5 + (c.codePointAt(0) ?? 0)) % 997, 0) % TONES;
