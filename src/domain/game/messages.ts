import type { TextPath } from '../scenario/edit.ts';
import type { Play } from './play.ts';

/**
 * メッセージの窓で、一文ずつ読ませるもの（#50）。
 * line は応えの文、note は傷の知らせ。
 * path は文の場所（文を直したものを当てるのに使う、#29）。
 */
export interface Message {
  kind: 'line' | 'note';
  text: string;
  path?: TextPath;
}

/** 場面を移ったか（始めたばかりも、移ったことにする） */
export const entered = (play: Play): boolean =>
  play.footprints.length === 0 || play.footprints.at(-1)?.beatId !== play.beatId;

/**
 * 窓で読ませるもの：直前に出した札の応えと、傷の知らせ。
 * 場面の説明は窓に出さず、場面に入ったときに画面へまとめて出す（テンポを落とさない）。
 * とどまったあとは、場面の説明の代わりに、いまの状況を出す。
 */
export function messagesOf(play: Play): Message[] {
  const out: Message[] = [];
  const { last } = play;
  if (last) {
    const at = last.at;
    last.outcome.text.forEach((text, i) => {
      out.push({ kind: 'line', text, ...(at ? { path: [...at, 'text', i] } : {}) });
    });
    if (last.outcome.hurt)
      out.push({ kind: 'note', text: `傷を${String(last.outcome.hurt)}つ負った` });
    if (last.fell) out.push({ kind: 'note', text: '傷が重なり、もう進めない……' });
  }
  return out;
}
