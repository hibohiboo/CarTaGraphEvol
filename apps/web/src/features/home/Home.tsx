import { useState } from 'react';
import type { CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import type { ComingScenario, Scenario } from '@cartagraph/core/scenario/types.ts';
import { fitsParty, PARTY_MAX } from '@cartagraph/core/game/party.ts';
import type { Roster } from '../../lib/roster.ts';
import { Board } from './Board.tsx';
import { INN, type Place } from './inn/art.ts';
import { InnHand } from './inn/InnHand.tsx';
import { InnTop } from './InnTop.tsx';
import { LicensePage } from './LicensePage.tsx';
import { RosterPanel } from './RosterPanel.tsx';
import { goInn, type InnPage } from './useInnPage.ts';
import './home.css';

type Inside = Exclude<InnPage, 'door' | 'join'>;

/** ページごとの見出しの絵と名前 */
const HEADS = { top: INN.inn, ledger: INN.ledger, board: INN.board, license: INN.license };

/** ページごとに、手札に持つ札 */
const HANDS: Record<Inside, Place[]> = {
  top: ['ledger', 'board', 'license', 'door'],
  ledger: ['join', 'back'],
  board: ['back'],
  license: ['back'],
};

/**
 * 冒険者の酒場：パーティーを組み、シナリオを選ぶところ。
 * シナリオと同じく、行き先の札を手札に持ち、選んで出すと移る。下のメニューは出さない（#195）。
 * 宿帳では、名簿の札を押してパーティーに入れる・外す（4人まで。#147）・新しく登録する（#132・#139）。
 * 掲示板では、依頼の札を押すと貼り紙に広がり、人数が合えば受けられる（#147・#183）。
 * 冒険者証（キャラカード）は1つのページで、1人ずつ見る（#195）
 */
export function Home({
  page,
  book,
  roster,
  scenarios,
  coming,
  onPlay,
  onToggle,
  onFace,
  onRemove,
}: {
  page: Inside;
  book: CharacterBook;
  roster: Roster;
  scenarios: Scenario[];
  coming: ComingScenario[];
  onPlay: (s: Scenario) => void;
  onToggle: (i: number) => void;
  /** 名簿の i 番目の顔を変える（#193） */
  onFace: (i: number, face: Face) => void;
  /** 名簿の i 番目を外す。取りやめたら false を返す */
  onRemove: (i: number) => boolean;
}) {
  const leader = roster.party[0] ?? 0;
  // 冒険者証を見ている人（名簿の位置）。選んでいなければリーダー
  const [picked, setPicked] = useState<number>();
  const who = picked !== undefined && picked < roster.list.length ? picked : leader;
  const size = roster.party.length;
  const put = (place: Place) => {
    if (place === 'back' || place === 'inn') goInn('top');
    else {
      setPicked(undefined);
      goInn(place);
    }
  };
  return (
    <section className="home full-page">
      <h1>
        <img src={HEADS[page].icon} alt="" aria-hidden />
        {HEADS[page].label}
      </h1>
      {page === 'top' ? (
        <InnTop
          book={book}
          roster={roster}
          playable={scenarios.filter((s) => fitsParty(s, size)).length}
          onWho={(i) => {
            setPicked(i);
            goInn('license');
          }}
        />
      ) : null}
      {page === 'ledger' ? (
        <>
          <h2>
            名簿（パーティー {size}／{PARTY_MAX}人）
          </h2>
          <RosterPanel book={book} roster={roster} onToggle={onToggle} />
        </>
      ) : null}
      {page === 'board' ? (
        <Board scenarios={scenarios} coming={coming} partySize={size} onPlay={onPlay} />
      ) : null}
      {page === 'license' ? (
        <LicensePage
          book={book}
          roster={roster}
          who={who}
          onWho={setPicked}
          onFace={onFace}
          onRemove={(i) => {
            if (onRemove(i)) setPicked(undefined);
          }}
        />
      ) : null}
      {/* ページが変わったら、選んでいた札は戻す */}
      <InnHand key={page} places={HANDS[page]} low={page !== 'top'} onPut={put} />
    </section>
  );
}
