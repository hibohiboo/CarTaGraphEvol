import { useMemo, useState } from 'react';
import { handItems } from '../../components/hand/hand.tsx';
import { jobOf } from '@cartagraph/core/card/character.ts';
import { offersOf } from '@cartagraph/core/card/features.ts';
import { keepingsOf } from '@cartagraph/core/card/keepsakes.ts';
import { partyHand } from '@cartagraph/core/game/party/members.ts';
import { canUse } from '@cartagraph/core/game/battle/turn.ts';
import { memberIndexOf, turnOf } from '@cartagraph/core/game/battle/battle.ts';
import type { Act, Card, Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import { battleOf, birthsOf, currentBeat, type Play } from '@cartagraph/core/game/play.ts';
import { unfocus } from '@cartagraph/core/game/progress/declare.ts';
import { playFate } from '@cartagraph/core/game/progress/fate.ts';
import { playAct, playMove } from '@cartagraph/core/game/progress/act.ts';
import { playCard } from '@cartagraph/core/game/progress/card.ts';
import { playEquip } from '@cartagraph/core/game/progress/equip.ts';
import { beginParty } from '@cartagraph/core/game/progress/start.ts';
import { boardAtMessage, readingAt } from '@cartagraph/core/game/footprint/messages.ts';
import { isDead } from '@cartagraph/core/game/party/fate.ts';
import { trailOf } from '@cartagraph/core/game/footprint/trail.ts';
import { joinersOf } from '@cartagraph/core/game/party/join.ts';
import { newId } from '../../lib/id.ts';
import type { Ending } from '../../lib/memories.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';

/** 規則は @cartagraph/core にあり、ここは画面が持つ状態とつなぐだけ */
export function usePlay(book: CharacterBook, party: Character[], scenario: Scenario) {
  const start = () => beginParty(scenario, book, party);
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
  const cards = partyHand(book, play.party);
  const hand = cards.map((c) => c.card);
  const owners =
    party.length > 1 ? Object.fromEntries(cards.map((c) => [c.card.id, c.owners])) : {};
  // 倒れた敵を選んでいたら、core が残りの前の敵を狙う
  const [target, setTarget] = useState<string>();

  // ほかの画面を見て結末が作り直されても、選び直せないように、ここに持つ
  const [kept, setKept] = useState<Partial<Record<number, Card[]>>>({});

  const trail = useMemo(() => trailOf(play, book), [play, book]);
  const fallen = useMemo(() => play.party.map(isDead), [play]);
  // 遊び始めたときのパーティーで決めるので、加えたあとも変わらない
  const offers = useMemo(
    () =>
      offersOf(
        book,
        play.found,
        play.party.map((m) => m.character),
      ).filter(({ by }) => !fallen[by]),
    [play, book, fallen],
  );

  const keepings = useMemo(
    () =>
      keepingsOf(
        play.keepsakes,
        play.party.map((m) => m.character),
      ),
    [play],
  );

  const { messages, from, entering, next } = readingAt(play, at);
  const listening = reading && messages.length > 0;

  return {
    play,
    beat,
    hand,
    items: handItems(beat, hand, play.tried, play.held, play.focus, owners, birthsOf(play)),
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
    keepings,
    ending: useMemo((): Ending | undefined => {
      const { title, end } = currentBeat(play);
      if (!end) return undefined;
      const members = play.party.map((m) => m.character);
      const deadIds = members.flatMap((m, i) => (fallen[i] && m.id ? [m.id] : []));
      const { id, title: of } = play.scenario;
      const where = { scenario: id, beat: play.beatId, title: of, end: title };
      return { run, ...where, trail, members, deadIds, offers, keepings, kept };
    }, [play, run, trail, offers, keepings, kept, fallen]),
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
    put: (card: Card) => {
      setPlay((p) => playCard(p, card));
      read();
    },
    lost: play.party.filter(isDead).map((m) => m.character.name),
    fate: () => {
      setPlay((p) => playFate(p));
      read();
    },
    acts: usableActs(book, play),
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
  const at = turn && memberIndexOf(turn.key);
  const m = at === undefined ? undefined : play.party[at];
  if (!turn || !m) return [];
  return jobOf(book, m.character)
    .acts.flatMap((id) => book.acts[id] ?? [])
    .filter((a) => canUse(a, m.mp, turn.hp));
}
