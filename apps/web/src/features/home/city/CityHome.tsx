import { useState } from 'react';
import { unheardOf } from '@cartagraph/core/card/growth.ts';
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
import { Night, type NightActs } from './Night.tsx';
import { goInn, leaveTo, type CityPage } from '../useInnPage.ts';
import '../home.css';

const TITLES = { city: CITY.city, 'city-license': CITY.license, 'city-night': CITY.night };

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
  words,
  onPick,
  onHeard,
  ...people
}: NightActs & {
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
  /** 名前とレベルから、その夜のひとことを引く */
  words: (name: string, level: number) => string | undefined;
  onFace: (i: number, face: Face) => void;
  onDecide: Decide;
  onSwap: (i: number, id: string) => void;
}) {
  const [at, setAt] = useState(0);
  const top = page === 'city';
  const party = partyOf(roster);
  const risen = party.filter((ch) => unheardOf(book, ch));
  const places: CityPlace[] = top
    ? [
        ...(risen.length > 0 ? (['night'] as const) : []),
        ...(onReset ? (['reset'] as const) : []),
        'door',
      ]
    : ['back'];
  const who = roster.list.flatMap((c) => c.id ?? []);
  const pages = {
    city: (
      <>
        <PartyStrip
          book={book}
          party={party}
          onWho={(i) => {
            setAt(i);
            goInn('city-license');
          }}
        />
        {onLevel ? <LevelSwitch book={book} party={party} onLevel={onLevel} /> : null}
        {risen.length > 0 ? (
          <p className="city-risen">
            {risen.map((c) => c.name).join('・')}のレベルが上がった。今夜は、一人ずつ話せる。
          </p>
        ) : null}
        <Postings
          scenarios={readyFor(scenarios, who, roster.endings)}
          who={who}
          endings={roster.endings}
          onPlay={onPlay}
        />
      </>
    ),
    'city-license': (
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
    ),
    'city-night': (
      <Night
        book={book}
        roster={roster}
        words={words}
        onPick={onPick}
        onHeard={onHeard}
        onDone={() => {
          leaveTo('city');
        }}
      />
    ),
  };
  return (
    <section className="home full-page">
      <h1>
        <img src={TITLES[page].icon} alt="" aria-hidden />
        {top ? name : TITLES[page].label}
      </h1>
      {pages[page]}
      <InnHand
        arts={CITY}
        places={places}
        low={!top}
        onPut={(place) => {
          if (place === 'reset') onReset?.();
          else if (place === 'night') goInn('city-night');
          else goInn(place === 'door' ? 'door' : 'city');
        }}
      />
    </section>
  );
}
