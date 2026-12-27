import { useMemo, useState } from 'react';
import { handItems } from '../../components/hand/hand.tsx';
import { jobOf } from '@cartagraph/core/card/character.ts';
import { offersOf } from '@cartagraph/core/card/features.ts';
import { keepingsOf } from '@cartagraph/core/card/keepsakes.ts';
import { membersOf, partyHand } from '@cartagraph/core/game/members.ts';
import { canUse, memberAt, turnOf } from '@cartagraph/core/game/battle.ts';
import type { Act, Card, Character, CharacterBook } from '@cartagraph/core/card/types.ts';
import {
  currentBeat,
  playAct,
  playCard,
  playEquip,
  playFate,
  playMove,
  beginParty,
  unfocus,
  type Play,
} from '@cartagraph/core/game/play.ts';
import { boardAt, messagesOf } from '@cartagraph/core/game/messages.ts';
import { isDead } from '@cartagraph/core/game/fate/fate.ts';
import { trailOf } from '@cartagraph/core/game/trail.ts';
import { joinersOf } from '@cartagraph/core/game/join.ts';
import { newId } from '../../lib/id.ts';
import type { Ending } from '../../lib/memories.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';

/**
 * シナリオの進み方：カードを出す・メッセージの窓で読む・やり直す（#11）。
 * 規則は @cartagraph/core にあり、ここは画面が持つ状態とつなぐだけ。
 * party は遊ぶパーティー（#147）。先頭がリーダー
 */
export function usePlay(book: CharacterBook, party: Character[], scenario: Scenario) {
  const start = () => beginParty(scenario, book, party);
  const [play, setPlay] = useState(start);
  // 遊んでいる回の番号。冒険の記憶（#205）を、回ごとに1つにする
  const [run, setRun] = useState(newId);
  // 結果とシーンの描写は、メッセージの窓で読む（#50）。読み終えると、状況と手札に戻る
  const [reading, setReading] = useState(true);
  // 窓で何通目を読んでいるか（#115）。戦闘ボードと HP を、読んだところに合わせる。
  // 窓でなくここに持つので、窓が作り直されても読んだところを失わない（#125）。読むたびに1通目へ戻す
  const [at, setAt] = useState(0);
  const read = () => {
    setReading(true);
    setAt(0);
    window.scrollTo(0, 0);
  };
  const beat = currentBeat(play);
  // パーティーの手札（#147）：同じカードは1枚にまとめ、2人以上なら、だれのカードかを書き添える
  const cards = partyHand(book, membersOf(play));
  const hand = cards.map((c) => c.card);
  const owners =
    party.length > 1 ? Object.fromEntries(cards.map((c) => [c.card.id, c.owners])) : {};
  // 戦闘で狙う敵（#104）。倒れた敵を選んでいたら、core が残りの前の敵を狙う
  const [target, setTarget] = useState<string>();

  // 結末で冒険者デッキに加えたカード（#161・#201）。人の位置で引く。
  // 知らせを読み返して結末が作り直されても、選び直せないように、ここに持つ
  const [kept, setKept] = useState<Partial<Record<number, Card[]>>>({});

  // 足跡をシーンごとにまとめたもの（#106）。旅路ボード（#213）・結末・提案と気づきの本文で使う
  const trail = useMemo(() => trailOf(play, book), [play, book]);
  // 亡くなった人（#209）。並びはパーティーと同じ
  const fallen = useMemo(() => membersOf(play).map(isDead), [play]);
  // 結末で冒険者デッキに加えるか選ぶ特徴（#161・#201）。遊び始めたときのパーティーで決めるので、加えたあとも変わらない。亡くなった人の分は出さない
  const offers = useMemo(
    () =>
      offersOf(
        book,
        play.found,
        membersOf(play).map((m) => m.character),
      ).filter(({ by }) => !fallen[by]),
    [play, book, fallen],
  );

  // 結末で見せる思い出のカード（#222）
  const keepings = useMemo(
    () =>
      keepingsOf(
        play.keepsakes,
        membersOf(play).map((m) => m.character),
      ),
    [play],
  );

  const messages = messagesOf(play);
  const listening = reading && messages.length > 0;

  return {
    play,
    beat,
    hand,
    items: handItems(beat, hand, play.tried, play.held, play.focus, owners),
    messages,
    // 見せる戦闘ボード（#115）：窓で読んでいるあいだは、読んだところまでの様子。戦闘でなければ undefined
    board: listening ? boardAt(play, at) : play.battle,
    onAt: setAt,
    trail,
    // 結末で酒場に登録する仲間（#147）。play が変わったときだけ作り直す（登録の知らせを何度も出さないため）
    joined: useMemo(() => joinersOf(play), [play]),
    offers,
    keepings,
    // 冒険の記憶（#205）に残すもの。結末に着いたときと、カードを選んだときだけ作り直す
    ending: useMemo((): Ending | undefined => {
      const { title, end } = currentBeat(play);
      if (!end) return undefined;
      const members = membersOf(play).map((m) => m.character);
      const dead = members.flatMap((m, i) => (fallen[i] && m.id ? [m.id] : []));
      const { id, title: of } = play.scenario;
      const where = { scenario: id, beat: play.beatId, title: of, end: title };
      return { run, ...where, trail, members, dead, offers, keepings, kept };
    }, [play, run, trail, offers, keepings, kept, fallen]),
    kept,
    keep: (by: number, picked: Card[]) => {
      setKept((k) => ({ ...k, [by]: picked }));
    },
    reading,
    at,
    read,
    doneReading: () => {
      setReading(false);
    },
    /** 直したシナリオ（#168）を、遊んでいるところに当てる。いるシーンと持っているカードはそのまま */
    retell: (s: Scenario) => {
      setPlay((p) => ({ ...p, scenario: s }));
    },
    put: (card: Card) => {
      setPlay((p) => playCard(p, card));
      read();
    },
    /** 亡くなった人の名前（#209） */
    lost: membersOf(play)
      .filter(isDead)
      .map((m) => m.character.name),
    /** 生死判定を振る（#209）。失敗したあとなら、運命のカードを使う */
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
      setRun(newId());
      setKept({});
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
