import { useState } from 'react';
import { LicenseTab } from '../../components/license/LicenseTab.tsx';
import type { CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import type { ComingScenario, Scenario } from '@cartagraph/core/scenario/types.ts';
import { fitsParty, PARTY_MAX } from '@cartagraph/core/game/party.ts';
import { currentOf, type Roster } from '../../lib/roster.ts';
import { Board } from './Board.tsx';
import { INN } from './inn/art.ts';
import { InnTop } from './InnTop.tsx';
import { LicensePanel } from './LicensePanel.tsx';
import { RosterPanel } from './RosterPanel.tsx';
import { INN_HASH, useInnPage } from './useInnPage.ts';
import './home.css';

/** ページごとの見出し */
const TITLES = {
  top: '冒険者の酒場',
  ledger: INN.ledger.label,
  board: INN.board.label,
};

/**
 * 冒険者の酒場：パーティーを組み、シナリオを選ぶところ。
 * トップに宿帳（冒険者とパーティー）と掲示板（シナリオの貼り紙）の札を置き、それぞれのページに分ける（#183）。
 * 宿帳では、名簿の札を押してパーティーに入れる・外す（4人まで。#147）・新しく登録する（#132・#139）。
 * 掲示板では、依頼の札を押すと貼り紙に広がり、人数が合えば受けられる（#147・#183）。
 * 冒険者証（キャラカード）は、ふだん閉じておき、右上の印から開く（#22）。名簿から外すのは、冒険者証の中で行う
 */
export function Home({
  book,
  roster,
  scenarios,
  coming,
  onPlay,
  onToggle,
  onAdd,
  onFace,
  onRemove,
}: {
  book: CharacterBook;
  roster: Roster;
  scenarios: Scenario[];
  coming: ComingScenario[];
  onPlay: (s: Scenario) => void;
  onToggle: (i: number) => void;
  onAdd: () => void;
  /** 名簿の i 番目の顔を変える（#193） */
  onFace: (i: number, face: Face) => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const page = useInnPage();
  const ch = currentOf(roster);
  if (!ch) return null;
  const size = roster.party.length;
  return (
    <section className="home">
      <div className="home-head">
        <h1>
          {page === 'top' ? null : <img src={INN[page].icon} alt="" aria-hidden />}
          {TITLES[page]}
        </h1>
        <LicenseTab
          name={ch.name}
          open={open}
          onToggle={() => {
            setOpen(!open);
          }}
        />
      </div>
      {page === 'top' ? null : (
        <a className="inn-back" href={INN_HASH.top}>
          ← 酒場に戻る
        </a>
      )}
      {open ? (
        <LicensePanel book={book} roster={roster} onFace={onFace} onRemove={onRemove} />
      ) : null}
      {page === 'top' ? (
        <InnTop
          book={book}
          roster={roster}
          playable={scenarios.filter((s) => fitsParty(s, size)).length}
          posted={scenarios.length + coming.length}
        />
      ) : null}
      {page === 'ledger' ? (
        <>
          <h2>
            名簿（パーティー {size}／{PARTY_MAX}人）
          </h2>
          <RosterPanel book={book} roster={roster} onToggle={onToggle} onAdd={onAdd} />
        </>
      ) : null}
      {page === 'board' ? (
        <Board scenarios={scenarios} coming={coming} partySize={size} onPlay={onPlay} />
      ) : null}
    </section>
  );
}
