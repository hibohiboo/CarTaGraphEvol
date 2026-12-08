import type { TextPath } from '../scenario/edit.ts';
import { currentBeat, type Play } from './play.ts';

/**
 * メッセージの窓で、一文ずつ読ませるもの（#50）。
 * title は場面の見出し、line は応えや場面の説明の文、note は傷や配られた札の知らせ。
 * path は文の場所（文を直したものを当てるのに使う、#29）。
 */
export interface Message {
  kind: 'title' | 'line' | 'note';
  text: string;
  path?: TextPath;
}

/** 場面を移ったか（始めたばかりも、移ったことにする） */
export const entered = (play: Play): boolean =>
  play.footprints.length === 0 || play.footprints.at(-1)?.beatId !== play.beatId;

/**
 * いま読ませるもの：直前に出した札の応えと、場面を移ったなら、その場面の見出し・説明・配られた札。
 * 同じ場面にとどまったときは、場面の説明をもう一度は読ませない（いまの状況を見せる）。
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
  if (entered(play)) {
    const beat = currentBeat(play);
    out.push({ kind: 'title', text: beat.title });
    beat.text.forEach((text, i) => {
      out.push({ kind: 'line', text, path: ['beats', play.beatId, 'text', i] });
    });
    if (beat.deal && beat.deal.length > 0) {
      const names = beat.deal.map((d) => `「${d.card.name}」（${d.group}）`).join('・');
      out.push({ kind: 'note', text: `受け取った札：${names}` });
    }
  }
  return out;
}
