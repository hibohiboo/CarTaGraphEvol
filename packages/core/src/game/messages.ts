import type { TextPath } from '../scenario/edit.ts';
import { dealtIn } from '../scenario/dealt.ts';
import type { BattleState } from './battle.ts';
import type { Last, Play } from './play.ts';

/**
 * メッセージの窓で、一文ずつ読ませるもの（#50）。
 * line は結果の文、note はカードの出入り（#63）とダメージの知らせ（#100）、戦闘の知らせ（#104）。
 * path は文の場所（文を直したものを当てるのに使う、#29）。
 */
export interface Message {
  kind: 'line' | 'note';
  text: string;
  path?: TextPath;
}

/** 失ったカード名。失ったあとなので、シナリオの中から探す（#63） */
const lostName = (play: Play, id: string): string =>
  dealtIn(play.scenario).find((d) => d.card.id === id)?.card.name ?? id;

/** ダメージの知らせ（#100）。結果の文を窓で読まないとき（文を直すとき）も、画面に同じ文で出す */
export const damageNote = (n: number): string => `${String(n)}のダメージを受けた`;

/** パーティーで遊ぶとき（#147）の、ダメージの知らせ。受けた人の名前を添える */
export const partyDamageNote = (who: string[], n: number): string =>
  `${who.join('と')}は${String(n)}のダメージを受けた`;

/** HP が0になって倒れたときの知らせ（#100） */
export const FELL_NOTE = 'HP が0になり、倒れた……';

/** 出したカードの結果の知らせ：カードの出入り（#63）・ダメージ・倒れた（#100）。足跡でも使う（#106） */
export function outcomeNotes(play: Play, last: Last): string[] {
  const { outcome } = last;
  return [
    ...(outcome.gain ?? []).map((g) => `「${g.card.name}」を手に入れた`),
    ...(outcome.equip ?? []).map((g) => `「${g.name}」を手に入れた（袋に入れた）`),
    ...(outcome.lose ?? []).map((id) => `「${lostName(play, id)}」を失った`),
    ...(outcome.hurt && last.hurtWho ? [partyDamageNote(last.hurtWho, outcome.hurt)] : []),
    ...(outcome.hurt && !last.hurtWho && !last.by ? [damageNote(outcome.hurt)] : []),
    ...(last.fell ? [FELL_NOTE] : []),
  ];
}

/** シーンを移ったか（始めたばかりも、移ったことにする） */
export const entered = (play: Play): boolean =>
  play.footprints.length === 0 || play.footprints.at(-1)?.beatId !== play.beatId;

/**
 * 窓で読ませるもの：直前に出したカードの結果と、ダメージの知らせ。
 * シーンの描写は窓に出さず、シーンに入ったときに画面へまとめて出す（テンポを落とさない）。
 * とどまったあとは、シーンの描写の代わりに、状況を出す。
 */
export function messagesOf(play: Play): Message[] {
  const out: Message[] = [];
  const { last } = play;
  if (last) {
    const at = last.at;
    last.outcome.text.forEach((text, i) => {
      out.push({ kind: 'line', text, ...(at ? { path: [...at, 'text', i] } : {}) });
    });
    for (const text of outcomeNotes(play, last)) out.push({ kind: 'note', text });
  }
  // 戦闘の知らせ（#104）：だれが何をして、何のダメージか
  for (const text of play.lines) out.push({ kind: 'note', text });
  return out;
}

/**
 * at 通目（0 から）まで読んだときの、戦闘ボードの様子（#115）。ボードを出さないとき（戦闘の前・外）は undefined。
 * 戦闘の知らせは窓の後ろにまとまっているので、その前の通数を引いて、知らせの何行目まで読んだかに直す
 */
export function boardAt(play: Play, at: number): BattleState | undefined {
  const read = at + 1 - (messagesOf(play).length - play.lines.length);
  return play.frames.filter((f) => f.upto <= read).at(-1)?.b;
}
