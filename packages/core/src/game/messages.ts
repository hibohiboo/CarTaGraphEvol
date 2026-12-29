import type { TextPath } from '../scenario/edit.ts';
import { dealtIn } from '../scenario/dealt.ts';
import { canPace } from '../scenario/pace.ts';
import type { BattleState } from './battle.ts';
import { BIRTH_BONUS, currentBeat, type Last, type Play } from './play.ts';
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

const isPaced = (play: Play): boolean => {
  const beat = currentBeat(play);
  return Boolean(beat.paced) && canPace(beat);
};

export const showsSituation = (play: Play): boolean =>
  Boolean(currentBeat(play).situation) && (isPaced(play) || !hasEnteredScene(play));

/** テンポを落とさないように、送ると決めたシーンのほかは、描写を画面へまとめて出す（#50・#316） */
function entranceOf(play: Play): Message[] {
  if (!isPaced(play) || !hasEnteredScene(play)) return [];
  return currentBeat(play).text.map((text, i) => ({
    kind: 'line',
    text,
    path: ['beats', play.beatId, 'text', i],
  }));
}

export interface Reading {
  messages: Message[];
  /** 通しの番号で、messages の1通目 */
  from: number;
  /** 結果を読み終えて、次のシーンの描写を読んでいる */
  entering: boolean;
  /** 結果を飛ばしても、描写までは飛ばさないための、描写の1通目 */
  next?: number;
}

/** 結果と、送ると決めたシーンの描写を、別のまとまりとして読む（#316） */
export function readingAt(play: Play, at: number): Reading {
  const results = messagesOf(play);
  const entrance = entranceOf(play);
  if (entrance.length === 0) return { messages: results, from: 0, entering: false };
  if (at >= results.length) return { messages: entrance, from: results.length, entering: true };
  return { messages: results, from: 0, entering: false, next: results.length };
}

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
