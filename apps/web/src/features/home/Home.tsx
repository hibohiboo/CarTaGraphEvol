import { useState } from 'react';
import type { CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import type { ComingScenario, Scenario } from '@cartagraph/core/scenario/types.ts';
import { clearsIn } from '@cartagraph/core/scenario/ending.ts';
import { PARTY_MAX } from '@cartagraph/core/game/party/party.ts';
import { partyOf, roleOf, type Roster } from '@cartagraph/core/roster/roster.ts';
import { openTo } from './open.ts';
import { Board } from './Board.tsx';
import { INN, type Place } from './inn/art.ts';
import { InnHand } from './inn/InnHand.tsx';
import { GonePage } from './gone/GonePage.tsx';
import { LicensePage, type Decide } from './license/LicensePage.tsx';
import { PartyStrip } from '../../components/party/PartyStrip.tsx';
import { RosterPanel } from './RosterPanel.tsx';
import { goInn, type CityPage, type GuildPage, type InnPage } from './useInnPage.ts';
import './home.css';

type Inside = Exclude<InnPage, 'door' | 'join' | GuildPage | CityPage>;

const HEADS = {
  top: INN.inn,
  ledger: INN.ledger,
  board: INN.board,
  license: INN.license,
  gone: INN.gone,
};

const HANDS: Record<Inside, Place[]> = {
  top: ['party', 'ledger', 'board', 'door'],
  ledger: ['join', 'gone', 'back'],
  board: ['back'],
  license: ['back'],
  gone: ['ledger', 'back'],
};

const handOf = (page: Inside, roster: Roster): Place[] =>
  roster.list.length === 0
    ? ['join', 'door']
    : HANDS[page].filter((p) => p !== 'gone' || roster.gone);

const whoOf = (roster: Roster, picked: number | undefined): number =>
  picked !== undefined && picked < roster.list.length ? picked : (roster.party[0] ?? 0);

const peopleOf = (roster: Roster) => {
  const rest = roster.list.map((_, i) => i).filter((i) => !roster.party.includes(i));
  return [...roster.party, ...rest].map((i) => ({ i, top: roleOf(roster, i) }));
};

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
  onFace: (i: number, face: Face) => void;
  onDecide: Decide;
  /** 取りやめたら false を返す */
  onRemove: (i: number) => boolean;
}) {
  const [picked, setPicked] = useState<number>();
  const size = roster.party.length;
  const clears = clearsIn(scenarios, roster.endings);
  const who = partyOf(roster).map((c) => c.id ?? '');
  const playable = openTo(scenarios, who, roster.endings).length;
  // 冒険者証を見て戻ったときは、開いたままにする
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
          scenarios={scenarios}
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
          scenarios={scenarios}
          rosterIndex={whoOf(roster, picked)}
          people={peopleOf(roster)}
          onWho={setPicked}
          onFace={onFace}
          onDecide={onDecide}
          onRemove={(i) => {
            if (!onRemove(i)) return;
            setPicked(undefined);
            if (roster.list.length === 1) goInn('top');
          }}
        />
      ) : null}
      {page === 'gone' ? (
        <GonePage book={book} scenarios={scenarios} gone={roster.gone ?? []} clears={clears} />
      ) : null}
      <InnHand
        arts={INN}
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
