import { useMemo, useState } from 'react';
import { handItems } from '../../components/hand/hand.tsx';
import { jobOf } from '@cartagraph/core/card/character.ts';
import { choicesOf, offersOf } from '@cartagraph/core/card/features.ts';
import { membersOf, partyHand } from '@cartagraph/core/game/members.ts';
import { canUse, memberAt, turnOf } from '@cartagraph/core/game/battle.ts';
import type { Act, Card, Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import {
  currentBeat,
  playAct,
  playCard,
  playEquip,
  playMove,
  beginParty,
  unfocus,
  type Play,
} from '@cartagraph/core/game/play.ts';
import { boardAt, messagesOf } from '@cartagraph/core/game/messages.ts';
import { trailOf } from '@cartagraph/core/game/trail.ts';
import { joinersOf } from '@cartagraph/core/game/join.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';

/** だれが、どの札を手札に加えたかの目印 */
const takenKey = (by: number, card: Card) => `${String(by)}:${card.id}`;

/**
 * シナリオの進み方：札を出す・メッセージの窓で読む・やり直す（#11）。
 * 規則は @cartagraph/core にあり、ここは画面が持つ状態とつなぐだけ。
 * party は遊ぶパーティー（#147）。先頭がリーダー
 */
export function usePlay(book: CharacterBook, party: Character[], scenario: Scenario) {
  const start = () => beginParty(scenario, book, party);
  const [play, setPlay] = useState(start);
  // 結果と場面の説明は、メッセージの窓で読む（#50）。読み終えると、いまの状況と手札に戻る
  const [reading, setReading] = useState(true);
  // 窓で何通目を読んでいるか（#115）。戦闘の盤と HP を、読んだところに合わせる。
  // 窓でなくここに持つので、窓が作り直されても読んだところを失わない（#125）。読むたびに1通目へ戻す
  const [at, setAt] = useState(0);
  const read = () => {
    setReading(true);
    setAt(0);
    window.scrollTo(0, 0);
  };
  const beat = currentBeat(play);
  // パーティーの手札（#147）：同じ札は1枚にまとめ、2人以上なら、だれの札かを書き添える
  const cards = partyHand(book, membersOf(play));
  const hand = cards.map((c) => c.card);
  const owners =
    party.length > 1 ? Object.fromEntries(cards.map((c) => [c.card.id, c.owners])) : {};
  // 戦闘で狙う敵（#104）。倒れた敵を選んでいたら、core が残りの前の敵を狙う
  const [target, setTarget] = useState<string>();

  // 結末で手札に加えた札（#161・#201）。知らせを読み返して結末が作り直されても、選び直せないように、ここに持つ
  const [taken, setTaken] = useState<string[]>([]);
  // 遊び始めたときのパーティー。結末で札を加えても、見せている札は変えない
  const members = membersOf(play).map((m) => m.character);
  const { growth } = play.scenario;

  const messages = messagesOf(play);
  const listening = reading && messages.length > 0;

  return {
    play,
    beat,
    hand,
    items: handItems(beat, hand, play.tried, play.held, play.focus, owners),
    messages,
    // 見せる戦闘の盤（#115）：窓で読んでいるあいだは、読んだところまでの様子。戦闘でなければ undefined
    board: listening ? boardAt(play, at) : play.battle,
    onAt: setAt,
    // 足跡を場面ごとにまとめたもの（#106）。結末・冒険者証・提案と気づきの本文で使う
    trail: trailOf(play, book),
    // 結末で酒場に登録する仲間（#147）。play が変わったときだけ作り直す（登録の知らせを何度も出さないため）
    joined: useMemo(() => joinersOf(play), [play]),
    // 結末で採るか選ぶ特徴（#161）。見つけた人の名前を添える
    found: choicesOf(book, play.found, members).map((f) => ({
      ...f,
      name: members[f.by]?.name ?? '',
    })),
    // 結末で1人1枚選ぶ札（#201）。得られる札の無いシナリオなら undefined
    offers: growth && offersOf(book, play.found, growth, members),
    isTaken: (by: number, card: Card) => taken.includes(takenKey(by, card)),
    take: (by: number, card: Card) => {
      setTaken((t) => [...t, takenKey(by, card)]);
    },
    reading,
    at,
    read,
    doneReading: () => {
      setReading(false);
    },
    /** 直したシナリオ（#168）を、遊んでいるところに当てる。いる場面と持っている札はそのまま */
    retell: (s: Scenario) => {
      setPlay((p) => ({ ...p, scenario: s }));
    },
    put: (card: Card) => {
      setPlay((p) => playCard(p, card));
      read();
    },
    acts: usableActs(book, play),
    target,
    setTarget,
    act: (a: Act | 'flee') => {
      setPlay((p) => playAct(p, a, target));
      read();
    },
    // 戦闘で、いま手番の者（#109）。指示する仲間なら、行動を選ばせる
    turn: play.battle && turnOf(play.battle),
    // 装備の付け外し（#111）。戦闘の中では手番を使う
    equip: (id: string, on: boolean) => {
      setPlay((p) => playEquip(p, id, on));
      read();
    },
    move: (by: string, name: string) => {
      setPlay((p) => playMove(p, by, name, target));
      read();
    },
    again: () => {
      setPlay(start());
      setTaken([]);
      read();
    },
    unfocus: () => {
      setPlay(unfocus);
    },
  };
}

/**
 * 戦闘で、いま手番の冒険者が出せる技（#104・#147）。
 * MP が足りない技・払う HP で倒れる技は並べない（#74 と同じ）
 */
function usableActs(book: CharacterBook, play: Play): Act[] {
  const turn = play.battle && turnOf(play.battle);
  const at = turn && memberAt(turn.key);
  const m = at === undefined ? undefined : membersOf(play)[at];
  if (!turn || !m) return [];
  return jobOf(book, m.character)
    .acts.flatMap((id) => book.acts[id] ?? [])
    .filter((a) => canUse(a, m.mp, turn.hp));
}
