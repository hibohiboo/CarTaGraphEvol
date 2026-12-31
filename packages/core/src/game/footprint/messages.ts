import type { TextPath } from '../../scenario/edit.ts';
import type { Beat } from '../../scenario/types.ts';
import { canPace } from '../../scenario/pace.ts';
import { SPEECH } from '../../scenario/rules/talk-check.ts';
import { absentOf } from '../party/split.ts';
import type { BattleState } from '../battle/battle.ts';
import { noticeOf, noticesOf, type Last, type Result } from './footprint.ts';
import { BIRTH_BONUS } from '../progress/card.ts';
import { currentBeat, type Play } from '../play.ts';
import { signed } from '../../signed.ts';

/** path は、直した文を当てる場所（#29） */
export interface Message {
  kind: 'line' | 'note';
  text: string;
  path?: TextPath;
}

/** 結果の文を窓で読まないとき（文を直すとき）も、画面に同じ文で出す */
export const damageNote = (n: number): string => `${String(n)}のダメージを受けた`;

export const partyDamageNote = (who: string[], n: number): string =>
  `${who.join('と')}は${String(n)}のダメージを受けた`;

export const FELL_NOTE = 'HP が0になり、倒れた……';

export function outcomeNotes(last: Last): string[] {
  const { outcome, lost = [] } = last;
  return [
    ...(outcome.gain ?? []).map((g) => `「${g.card.name}」を手に入れた`),
    ...(outcome.equip ?? []).map((g) => `「${g.name}」を手に入れた（袋に入れた）`),
    ...lost.map((name) => `「${name}」を失った`),
    ...(outcome.hurt && last.hurtWho ? [partyDamageNote(last.hurtWho, outcome.hurt)] : []),
    ...(outcome.hurt && !last.hurtWho && !last.by ? [damageNote(outcome.hurt)] : []),
    ...(last.fell ? [FELL_NOTE] : []),
  ];
}

export function hasEnteredScene(play: Play): boolean {
  const f = play.footprints.at(-1);
  return !f?.declared || f.beatId !== play.beatId;
}

const isPaced = (beat: Beat): boolean => Boolean(beat.paced) && canPace(beat);

export const isSituationShown = (beat: Beat, entered: boolean): boolean =>
  Boolean(beat.situation) && (isPaced(beat) || !entered);

export const showsSituation = (play: Play): boolean =>
  isSituationShown(currentBeat(play), hasEnteredScene(play));

/** テンポを落とさないように、送ると決めたシーンのほかは、描写を画面へまとめて出す（#50・#316） */
function entranceOf(play: Play): Message[] {
  if (!isPaced(currentBeat(play)) || !hasEnteredScene(play)) return [];
  const absent = absentOf(play);
  return currentBeat(play)
    .text.map((text, i): Message => ({
      kind: 'line',
      text,
      path: ['beats', play.beatId, 'text', i],
    }))
    .filter((m) => isHeard(m.text, absent));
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

/** 台詞は、その場にいる人のものだけを出す（#419） */
export const isHeard = (text: string, absent: string[]): boolean =>
  !absent.includes(SPEECH.exec(text)?.[1] ?? '');

function cardMessages(last: Last): Message[] {
  const { at, outcome, absent } = last;
  return [
    ...outcome.text
      .map((text, i): Message => ({
        kind: 'line',
        text,
        ...(at ? { path: [...at, 'text', i] } : {}),
      }))
      .filter((m) => isHeard(m.text, absent)),
    ...outcomeNotes(last).map((text): Message => ({ kind: 'note', text })),
  ];
}

export const messagesIn = (results: Result[]): Message[] =>
  results.flatMap((r) => {
    if (r.type === 'card') return cardMessages(r.last);
    const text = noticeOf(r);
    return text === undefined ? [] : [{ kind: 'note', text }];
  });

export const messagesOf = (play: Play): Message[] =>
  messagesIn(play.footprints.at(-1)?.results ?? []);

/** 戦闘の知らせは窓の後ろにまとまっているので、その前の通数を引く */
export function boardAtMessage(play: Play, at: number): BattleState | undefined {
  const read = at + 1 - (messagesOf(play).length - noticesOf(play).length);
  return play.frames.filter((f) => f.upto <= read).at(-1)?.b;
}

export const bonusText = ({ bonus, birth }: NonNullable<Last['roll']>): string =>
  birth ? `${signed(bonus - BIRTH_BONUS)}${signed(BIRTH_BONUS)}（${birth}）` : signed(bonus);
