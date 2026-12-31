import { SPEECH } from '@cartagraph/core/scenario/rules/talk-check.ts';
import type { LogLine } from '@cartagraph/core/game/footprint/log.ts';

export interface Said {
  /** 出したカードの名前 */
  put?: string;
  text: string;
}

/** gm は語り、other は話の中の人、me は遊ぶ人。note は仕組みの知らせで、だれも話していない */
export interface Turn {
  side: 'gm' | 'other' | 'me' | 'note';
  who: string;
  /** 台詞の表情。無ければ、いつもの絵 */
  look?: string;
  said: Said[];
}

const one = (side: Turn['side'], who: string, said: Said): Turn => ({ side, who, said: [said] });

/** 「名前：「…」」は、その人の台詞。後ろに語りを続けた文は、検査（speech-alone）で止める */
function spoken(text: string): Turn {
  const [, who, look, words] = SPEECH.exec(text) ?? [];
  if (!who || words === undefined) return one('gm', 'GM', { text });
  return { ...one('other', who, { text: words }), ...(look ? { look } : {}) };
}

export function turnIn({ kind, text, more = '', by }: LogLine, leader = ''): Turn {
  if (kind === 'put') return one('me', by ?? leader, { put: text, text: more });
  return kind === 'note' ? one('note', '', { text }) : spoken(text);
}

/** 同じ人が同じ表情で続けて話すときは、1つにまとめる */
export function turnsOf(lines: LogLine[], leader: string): Turn[] {
  const turns: Turn[] = [];
  for (const t of lines.map((l) => turnIn(l, leader))) {
    const last = turns.at(-1);
    if (last?.side === t.side && last.who === t.who && last.look === t.look)
      last.said.push(...t.said);
    else turns.push(t);
  }
  return turns;
}

const TONES = 8;

/** 人ごとに、いつも同じ色にする。5 は、ごっこ遊び時代の6人の色が重ならない数 */
export const toneOf = (who: string): number =>
  Array.from(who).reduce((n, c) => (n * 5 + (c.codePointAt(0) ?? 0)) % 997, 0) % TONES;
