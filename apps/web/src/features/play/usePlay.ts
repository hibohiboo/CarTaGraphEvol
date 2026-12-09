import { useState } from 'react';
import { handItems } from '../../components/hand/hand.tsx';
import { abilitiesOf, handOf } from '@cartagraph/core/card/character.ts';
import type { Card, Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { currentBeat, playCard, startPlay, unfocus } from '@cartagraph/core/game/play.ts';
import { messagesOf } from '@cartagraph/core/game/messages.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';

/**
 * シナリオの進み方：札を出す・メッセージの窓で読む・やり直す（#11）。
 * 規則は @cartagraph/core にあり、ここは画面が持つ状態とつなぐだけ。
 */
export function usePlay(book: CharacterBook, character: Character, scenario: Scenario) {
  const start = () => startPlay(scenario, character, abilitiesOf(book, character));
  const [play, setPlay] = useState(start);
  // 応えと場面の説明は、メッセージの窓で読む（#50）。読み終えると、いまの状況と手札に戻る
  const [reading, setReading] = useState(true);
  // 読むたびに窓を作り直して、1通目から読ませる
  const [readKey, setReadKey] = useState(0);
  const read = () => {
    setReading(true);
    setReadKey((k) => k + 1);
    window.scrollTo(0, 0);
  };
  const beat = currentBeat(play);
  const hand = handOf(book, character);

  return {
    play,
    beat,
    hand,
    items: handItems(beat, hand, play.tried, play.held, play.focus),
    messages: messagesOf(play),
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
    again: () => {
      setPlay(start());
      read();
    },
    unfocus: () => {
      setPlay(unfocus);
    },
  };
}
