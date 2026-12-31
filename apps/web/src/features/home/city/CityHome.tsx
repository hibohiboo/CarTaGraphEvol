import { useState } from 'react';
import type { CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import { partyOf, type Roster } from '@cartagraph/core/roster/roster.ts';
import { clearsIn } from '@cartagraph/core/scenario/ending.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { PartyStrip } from '../../../components/party/PartyStrip.tsx';
import { CITY, type CityPlace } from '../inn/art.ts';
import { InnHand } from '../inn/InnHand.tsx';
import { LicensePage, type Decide } from '../license/LicensePage.tsx';
import { readyFor } from '../open.ts';
import { Postings } from '../Postings.tsx';
import { LevelSwitch } from './LevelSwitch.tsx';
import { goInn, type CityPage } from '../useInnPage.ts';
import '../home.css';

/** 出来合いのパーティーの拠点（#412）。四人の顔を押すと、その人の冒険者証を見る */
export function CityHome({
  page,
  name,
  book,
  roster,
  scenarios,
  onPlay,
  onReset,
  onLevel,
  ...people
}: {
  page: CityPage;
  name: string;
  book: CharacterBook;
  roster: Roster;
  /** このキャンペーンの話だけ */
  scenarios: Scenario[];
  onPlay: (s: Scenario) => void;
  /** デバッグモードのときだけ渡す */
  onReset?: (() => void) | undefined;
  /** GM モードのときだけ渡す */
  onLevel?: ((level: number) => void) | undefined;
  onFace: (i: number, face: Face) => void;
  onDecide: Decide;
  onPick: (i: number, id: string) => void;
  onSwap: (i: number, id: string) => void;
}) {
  const [at, setAt] = useState(0);
  const top = page === 'city';
  const places: CityPlace[] = top ? [...(onReset ? (['reset'] as const) : []), 'door'] : ['back'];
  const who = roster.list.flatMap((c) => c.id ?? []);
  return (
    <section className="home full-page">
      <h1>
        <img src={top ? CITY.city.icon : CITY.license.icon} alt="" aria-hidden />
        {top ? name : CITY.license.label}
      </h1>
      {top ? (
        <>
          <PartyStrip
            book={book}
            party={partyOf(roster)}
            onWho={(i) => {
              setAt(i);
              goInn('city-license');
            }}
          />
          {onLevel ? <LevelSwitch book={book} party={partyOf(roster)} onLevel={onLevel} /> : null}
          <Postings
            scenarios={readyFor(scenarios, who, roster.endings)}
            who={who}
            endings={roster.endings}
            onPlay={onPlay}
          />
        </>
      ) : (
        <LicensePage
          rosterIndex={at}
          onWho={setAt}
          book={book}
          roster={roster}
          clears={clearsIn(scenarios, roster.endings)}
          scenarios={scenarios}
          people={roster.party.map((i) => ({
            i,
            top: i === 0 ? 'リーダー' : `${String(i + 1)}人目`,
          }))}
          {...people}
        />
      )}
      <InnHand
        arts={CITY}
        places={places}
        low={!top}
        onPut={(place) => {
          if (place === 'reset') onReset?.();
          else goInn(place === 'door' ? 'door' : 'city');
        }}
      />
    </section>
  );
}
