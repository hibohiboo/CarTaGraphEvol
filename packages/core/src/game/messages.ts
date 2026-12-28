import type { TextPath } from '../scenario/edit.ts';
import { dealtIn } from '../scenario/dealt.ts';
import type { BattleState } from './battle.ts';
import { BIRTH_BONUS, type Last, type Play } from './play.ts';
import { signed } from '../signed.ts';

/** path は、直した文を当てる場所（#29） */
export interface Message {
  kind: 'line' | 'note';
  text: string;
  path?: TextPath;
}

/** 失ったあとなので、持っているカードからは引けない */
const lostName = (play: Play, id: string): string =>
  dealtIn(play.scenario).find((d) => d.card.id === id)?.card.name ?? id;

/** 結果の文を窓で読まないとき（文を直すとき）も、画面に同じ文で出す */
export const damageNote = (n: number): string => `${String(n)}のダメージを受けた`;

export const partyDamageNote = (who: string[], n: number): string =>
  `${who.join('と')}は${String(n)}のダメージを受けた`;

export const FELL_NOTE = 'HP が0になり、倒れた……';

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

export const hasEnteredScene = (play: Play): boolean =>
  play.footprints.length === 0 || play.footprints.at(-1)?.beatId !== play.beatId;

/** シーンの描写は、テンポを落とさないように窓に出さず、画面へまとめて出す（#50） */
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
  for (const text of play.notices) out.push({ kind: 'note', text });
  return out;
}

/** 戦闘の知らせは窓の後ろにまとまっているので、その前の通数を引く */
export function boardAtMessage(play: Play, at: number): BattleState | undefined {
  const read = at + 1 - (messagesOf(play).length - play.notices.length);
  return play.frames.filter((f) => f.upto <= read).at(-1)?.b;
}

export const bonusText = ({ bonus, birth }: NonNullable<Last['roll']>): string =>
  birth ? `${signed(bonus - BIRTH_BONUS)}${signed(BIRTH_BONUS)}（${birth}）` : signed(bonus);
