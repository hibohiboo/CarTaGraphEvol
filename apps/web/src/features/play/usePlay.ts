import { useState } from 'react';
import { handItems } from '../../components/hand/hand.tsx';
import { handOf, jobOf } from '@cartagraph/core/card/character.ts';
import { canUse, pcOf, turnOf } from '@cartagraph/core/game/battle.ts';
import type { Act, Card, Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import {
  currentBeat,
  playAct,
  playCard,
  playEquip,
  playMove,
  beginPlay,
  unfocus,
  type Play,
} from '@cartagraph/core/game/play.ts';
import { boardAt, messagesOf } from '@cartagraph/core/game/messages.ts';
import { trailOf } from '@cartagraph/core/game/trail.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';

/**
 * シナリオの進み方：札を出す・メッセージの窓で読む・やり直す（#11）。
 * 規則は @cartagraph/core にあり、ここは画面が持つ状態とつなぐだけ。
 */
export function usePlay(book: CharacterBook, character: Character, scenario: Scenario) {
  const start = () => beginPlay(scenario, book, character);
  const [play, setPlay] = useState(start);
  // 応えと場面の説明は、メッセージの窓で読む（#50）。読み終えると、いまの状況と手札に戻る
  const [reading, setReading] = useState(true);
  // 読むたびに窓を作り直して、1通目から読ませる
  const [readKey, setReadKey] = useState(0);
  // 窓で何通目を読んでいるか（#115）。戦闘の盤と HP を、読んだところに合わせる
  const [at, setAt] = useState(0);
  const read = () => {
    setReading(true);
    setReadKey((k) => k + 1);
    setAt(0);
    window.scrollTo(0, 0);
  };
  const beat = currentBeat(play);
  const hand = handOf(book, character);
  // 戦闘で狙う敵（#104）。倒れた敵を選んでいたら、core が残りの前の敵を狙う
  const [target, setTarget] = useState<string>();

  const messages = messagesOf(play);
  const listening = reading && messages.length > 0;

  return {
    play,
    beat,
    hand,
    items: handItems(beat, hand, play.tried, play.held, play.focus),
    messages,
    // 見せる戦闘の盤（#115）：窓で読んでいるあいだは、読んだところまでの様子。戦闘でなければ undefined
    board: listening ? boardAt(play, at) : play.battle,
    onAt: setAt,
    // 足跡を場面ごとにまとめたもの（#106）。結末・冒険者証・提案と気づきの本文で使う
    trail: trailOf(play, book),
    reading,
    readKey,
    read,
    doneReading: () => {
      setReading(false);
    },
    put: (card: Card) => {
      setPlay((p) => playCard(p, card));
      read();
    },
    acts: usableActs(book, character, play),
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
      read();
    },
    unfocus: () => {
      setPlay(unfocus);
    },
  };
}

/** 戦闘で、いま出せる技（#104）。MP が足りない技・払う HP で倒れる技は並べない（#74 と同じ） */
function usableActs(book: CharacterBook, character: Character, play: Play): Act[] {
  if (!play.battle) return [];
  const hp = pcOf(play.battle).hp;
  return jobOf(book, character)
    .acts.flatMap((id) => book.acts[id] ?? [])
    .filter((a) => canUse(a, play.mp, hp));
}
