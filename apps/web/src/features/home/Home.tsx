import { useState } from 'react';
import type { CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import type { ComingScenario, Scenario } from '@cartagraph/core/scenario/types.ts';
import { clearsIn } from '@cartagraph/core/scenario/ending.ts';
import { PARTY_MAX } from '@cartagraph/core/game/party.ts';
import { partyOf, type Roster } from '../../lib/roster.ts';
import { openTo, postedIn } from './open.ts';
import { Board } from './Board.tsx';
import { INN, type Place } from './inn/art.ts';
import { InnHand } from './inn/InnHand.tsx';
import { GonePage } from './gone/GonePage.tsx';
import { LicensePage, type Decide } from './LicensePage.tsx';
import { PartyStrip } from '../../components/party/PartyStrip.tsx';
import { RosterPanel } from './RosterPanel.tsx';
import { goInn, type InnPage } from './useInnPage.ts';
import './home.css';

type Inside = Exclude<InnPage, 'door' | 'join'>;

/** ページごとの見出しの絵と名前 */
const HEADS = {
  top: INN.inn,
  ledger: INN.ledger,
  board: INN.board,
  license: INN.license,
  gone: INN.gone,
};

/** ページごとに、手札に持つカード */
const HANDS: Record<Inside, Place[]> = {
  top: ['party', 'ledger', 'board', 'door'],
  ledger: ['join', 'gone', 'back'],
  board: ['back'],
  license: ['back'],
  gone: ['ledger', 'back'],
};

/** 手札に持つカード。亡くなった冒険者がいなければ「旅の終わり」は出さない。名簿が空なら、登録するか酒場を出る（#209） */
const handOf = (page: Inside, roster: Roster): Place[] =>
  roster.list.length === 0
    ? ['join', 'door']
    : HANDS[page].filter((p) => p !== 'gone' || roster.gone);

/** 冒険者証を見ている人（名簿の位置）。選んでいなければリーダー */
const whoOf = (roster: Roster, picked: number | undefined): number =>
  picked !== undefined && picked < roster.list.length ? picked : (roster.party[0] ?? 0);

/**
 * 冒険者の酒場：パーティーを組み、シナリオを選ぶところ。
 * シナリオと同じく、行き先のカードを手札に持ち、押すと移る。下のメニューは出さない（#195）。
 * 宿帳では、名簿のカードを押してパーティーに入れる・外す（4人まで。#147）・新しく登録する（#132・#139）。
 * 掲示板では、依頼のカードを押すと貼り紙に広がり、人数が合い、済んでいなければ受けられる（#147・#183・#211）。
 * トップの「パーティー」のカードを押すと顔ぶれが開き、冒険者のカードからその人の冒険者証へ移る（#197）。
 * 亡くなった冒険者がいれば、宿帳から「旅の終わり」へ移れる（#209）。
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
  onDecide,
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
  onDecide: Decide;
  /** 名簿の i 番目を外す。取りやめたら false を返す */
  onRemove: (i: number) => boolean;
}) {
  // 冒険者証を見る人として選んだ、名簿の位置
  const [picked, setPicked] = useState<number>();
  const size = roster.party.length;
  const clears = clearsIn(scenarios, roster.endings);
  const who = partyOf(roster).map((c) => c.id ?? '');
  const posted = postedIn(scenarios);
  const playable = openTo(posted, who, roster.endings).length;
  // 顔ぶれを開いているか。冒険者証を見て戻ったときは、開いたままにする
  const [open, setOpen] = useState(false);
  const put = (place: Place) => {
    if (place === 'party') setOpen(!open);
    else if (place === 'back' || place === 'inn') goInn('top');
    else {
      setOpen(false);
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
        <p className="lead">
          {playable > 0
            ? `掲示板に、受けられる依頼が${String(playable)}件貼ってある。`
            : 'いまのパーティーで受けられる依頼は無い。'}
        </p>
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
        <Board
          scenarios={posted}
          coming={coming}
          who={who}
          endings={roster.endings}
          onPlay={onPlay}
        />
      ) : null}
      {page === 'license' ? (
        <LicensePage
          book={book}
          roster={roster}
          clears={clears}
          who={whoOf(roster, picked)}
          onWho={setPicked}
          onFace={onFace}
          onDecide={onDecide}
          onRemove={(i) => {
            if (onRemove(i)) setPicked(undefined);
          }}
        />
      ) : null}
      {page === 'gone' ? <GonePage book={book} gone={roster.gone ?? []} clears={clears} /> : null}
      <InnHand
        places={handOf(page, roster)}
        low={page !== 'top'}
        onPut={put}
        party={
          open && page === 'top' ? (
            <PartyStrip
              book={book}
              party={partyOf(roster)}
              onWho={(at) => {
                setPicked(roster.party[at]);
                goInn('license');
              }}
            />
          ) : null
        }
      />
    </section>
  );
}
