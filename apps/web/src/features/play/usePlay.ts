import { useMemo, useState } from 'react';
import { handItems } from '../../components/hand/hand.tsx';
import { jobOf } from '@cartagraph/core/card/character.ts';
import { maxVitalsOf, partyHand } from '@cartagraph/core/game/party/members.ts';
import { isUseful } from '@cartagraph/core/game/battle/effects.ts';
import { canUse } from '@cartagraph/core/game/battle/turn.ts';
import { memberIndexOf, turnOf } from '@cartagraph/core/game/battle/battle.ts';
import type {
  Act,
  Card,
  Character,
  CharacterBook,
  PlayedCard,
} from '@cartagraph/core/card/types.ts';
import { birthsOf, heldHere, membersHere } from '@cartagraph/core/game/party/split.ts';
import { battleOf, currentBeat, type Play } from '@cartagraph/core/game/play.ts';
import { unfocus } from '@cartagraph/core/game/progress/declare.ts';
import { playFate } from '@cartagraph/core/game/progress/fate.ts';
import { playAct, playMove } from '@cartagraph/core/game/progress/act.ts';
import { playCard } from '@cartagraph/core/game/progress/card.ts';
import { playSplit } from '@cartagraph/core/game/progress/split.ts';
import { playEquip } from '@cartagraph/core/game/progress/equip.ts';
import { havingOf } from '@cartagraph/core/game/progress/answer.ts';
import { beginParty } from '@cartagraph/core/game/progress/start.ts';
import { boardAtMessage, readingAt } from '@cartagraph/core/game/footprint/messages.ts';
import { isDead } from '@cartagraph/core/game/party/fate.ts';
import { trailOf } from '@cartagraph/core/game/footprint/trail.ts';
import { joinersOf } from '@cartagraph/core/game/party/join.ts';
import { newId } from '../../lib/id.ts';
import { endingOf, grantsIn, keepingsIn, offersIn } from '@cartagraph/core/roster/ending.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';

/** 規則は @cartagraph/core にあり、ここは画面が持つ状態とつなぐだけ */
export function usePlay(
  book: CharacterBook,
  party: Character[],
  scenario: Scenario,
  known: Scenario[],
) {
  const start = () => beginParty(scenario, book, party, known);
  const [play, setPlay] = useState(start);
  // 冒険の記憶を、回ごとに1つにするための番号（#205）
  const [run, setRun] = useState(newId);
  const [reading, setReading] = useState(true);
  // 窓が作り直されても、読んだところを失わないように、窓でなくここに持つ（#125）
  const [at, setAt] = useState(0);
  const read = () => {
    setReading(true);
    setAt(0);
    window.scrollTo(0, 0);
  };
  const beat = currentBeat(play);
  const battle = battleOf(play);
  const cards = partyHand(book, membersHere(play));
  const hand = cards.map((c) => c.card);
  const owners =
    party.length > 1 ? Object.fromEntries(cards.map((c) => [c.card.id, c.owners])) : {};
  // 倒れた敵を選んでいたら、core が残りの前の敵を狙う
  const [target, setTarget] = useState<string>();

  // ほかの画面を見て結末が作り直されても、選び直せないように、ここに持つ
  const [kept, setKept] = useState<Partial<Record<number, Card[]>>>({});

  const trail = useMemo(() => trailOf(play, book), [play, book]);
  // 遊び始めたときのパーティーで決めるので、加えたあとも変わらない
  const offers = useMemo(() => offersIn(play, book), [play, book]);

  const grants = useMemo(() => grantsIn(play, book), [play, book]);

  const keepings = useMemo(() => keepingsIn(play), [play]);

  const { messages, from, entering, next } = readingAt(play, at);
  const listening = reading && messages.length > 0;

  return {
    play,
    beat,
    hand,
    items: handItems(
      beat,
      hand,
      play.tried,
      heldHere(play),
      play.focus,
      owners,
      birthsOf(play),
      havingOf(play),
      party.flatMap((ch) => (ch.features ?? []).map((f) => f.id)),
      book.features,
    ),
    messages,
    board: listening && !entering ? boardAtMessage(play, at) : battle,
    entering,
    onAt: (i: number) => {
      setAt(from + i);
    },
    trail,
    // 登録の知らせを何度も出さないように、play が変わったときだけ作り直す
    joined: useMemo(() => joinersOf(play), [play]),
    offers,
    grants,
    keepings,
    ending: useMemo(
      () => endingOf(play, { run, trail, offers, grants, keepings, kept }),
      [play, run, trail, offers, grants, keepings, kept],
    ),
    kept,
    keep: (by: number, picked: Card[]) => {
      setKept((k) => ({ ...k, [by]: picked }));
    },
    reading,
    at: at - from,
    doneReading: () => {
      if (next === undefined) setReading(false);
      else setAt(next);
    },
    applyScenario: (s: Scenario) => {
      setPlay((p) => ({ ...p, scenario: s }));
      // 読んでいる途中で送る文が減ると、窓も手札も出なくなる（#316）
      setAt(0);
    },
    put: (card: PlayedCard) => {
      setPlay((p) => playCard(p, card));
      read();
    },
    split: (who: number[]) => {
      setPlay((p) => playSplit(p, who));
      read();
    },
    lost: play.party.filter(isDead).map((m) => m.character.name),
    fate: () => {
      setPlay((p) => playFate(p));
      read();
    },
    acts: usableActs(book, play),
    sheetOf: (key: string) => sheetOf(book, play, key),
    target,
    setTarget,
    act: (a: Act | 'flee') => {
      setPlay((p) => playAct(p, a, target));
      read();
    },
    turn: battle && turnOf(battle),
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
      setRun(newId());
      setKept({});
      read();
    },
    unfocus: () => {
      setPlay(unfocus);
    },
  };
}

function usableActs(book: CharacterBook, play: Play): Act[] {
  const b = battleOf(play);
  const turn = b && turnOf(b);
  const sheet = turn && sheetOf(book, play, turn.key);
  if (!sheet) return [];
  return sheet.acts.filter((a) => canUse(a, sheet.mp, turn.hp) && isUseful(b, a));
}

export interface Sheet {
  mp: number;
  maxMp: number;
  acts: Act[];
}

/** 敵と仲間には無い */
function sheetOf(book: CharacterBook, play: Play, key: string): Sheet | undefined {
  const m = play.party[memberIndexOf(key) ?? -1];
  if (!m) return undefined;
  const acts = jobOf(book, m.character).acts.flatMap((id) => book.acts[id] ?? []);
  return { mp: m.mp, maxMp: maxVitalsOf(m).mp, acts };
}
