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
import { Night } from './Night.tsx';
import { waitingIn, type Waiting } from './waiting.ts';
import { goInn, leaveTo, type CityPage } from '../useInnPage.ts';
import '../home.css';

const TITLES = { city: CITY.city, 'city-license': CITY.license, 'city-night': CITY.night };

/** 技を選び終えるまでは、次の人へ進めない。最後の人では、終えることが街に戻ることになる */
const nightPlaces = (now?: Waiting, after?: Waiting): CityPlace[] => {
  if (!now || now.choices.length > 0) return ['back'];
  return after ? ['next', 'back'] : ['next'];
};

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
  /** 名前とレベルから、その夜のひとことを引く */
  words: (name: string, level: number) => string | undefined;
  onPick: (i: number, id: string) => void;
  /** その人の話を聞き終えた */
  onHeard: (i: number) => void;
  onFace: (i: number, face: Face) => void;
  onDecide: Decide;
  onSwap: (i: number, id: string) => void;
}) {
  const [at, setAt] = useState(0);
  const top = page === 'city';
  const party = partyOf(roster);
  const waiting = waitingIn(book, roster);
  const [now, after] = waiting;
  const places: Record<CityPage, CityPlace[]> = {
    city: [...(now ? (['night'] as const) : []), ...(onReset ? (['reset'] as const) : []), 'door'],
    'city-license': ['back'],
    'city-night': nightPlaces(now, after),
  };
  const put: Record<CityPlace, () => void> = {
    city: () => undefined,
    license: () => undefined,
    night: () => {
      goInn('city-night');
    },
    next: () => {
      if (now) onHeard(now.i);
      if (!after) leaveTo('city');
      window.scrollTo(0, 0);
    },
    back: () => {
      goInn('city');
    },
    reset: () => onReset?.(),
    door: () => {
      goInn('door');
    },
  };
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
        {now ? (
          <p className="city-risen">
            {waiting.map((w) => w.rise.name).join('・')}のレベルが上がった。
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
    'city-night': <Night now={now} words={words} onPick={onPick} />,
  };
  return (
    <section className="home full-page">
      <h1>
        <img src={TITLES[page].icon} alt="" aria-hidden />
        {top ? name : TITLES[page].label}
      </h1>
      {pages[page]}
      <InnHand
        arts={after ? { ...CITY, next: { ...CITY.next, label: `次は、${after.rise.name}` } } : CITY}
        places={places[page]}
        low={!top}
        onPut={(place) => {
          put[place]();
        }}
      />
    </section>
  );
}
