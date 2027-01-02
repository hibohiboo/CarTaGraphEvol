import { useState } from 'react';
import { skillsOf } from '@cartagraph/core/card/growth.ts';
import type { CharacterBook, Face } from '@cartagraph/core/card/types.ts';
import { partyOf, type Roster } from '@cartagraph/core/roster/roster.ts';
import { clearsIn } from '@cartagraph/core/scenario/ending.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { PartyStrip } from '../../../components/party/PartyStrip.tsx';
import { ReadyNames } from '../../../components/skill/ReadyNames.tsx';
import { CITY, type CityPlace } from '../inn/art.ts';
import { InnHand } from '../inn/InnHand.tsx';
import { LicensePage, type Decide } from '../license/LicensePage.tsx';
import { readyFor } from '../open.ts';
import { Postings } from '../Postings.tsx';
import { LevelUp } from './LevelUp.tsx';
import { XpSwitch } from './XpSwitch.tsx';
import { goInn, type CityPage } from '../useInnPage.ts';
import '../home.css';

const TITLES = { city: CITY.city, 'city-license': CITY.license, 'city-level': CITY.level };

/** 出来合いのパーティーの拠点（#412）。四人の顔を押すと、その人の冒険者証を見る */
export function CityHome({
  page,
  name,
  book,
  roster,
  scenarios,
  onPlay,
  onReset,
  onXp,
  onRaise,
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
  onXp?: ((xp: number) => void) | undefined;
  /** i は名簿の中の位置 */
  onRaise: (i: number, skill?: string) => void;
  onFace: (i: number, face: Face) => void;
  onDecide: Decide;
  onSwap: (i: number, id: string) => void;
}) {
  const [at, setAt] = useState(0);
  const top = page === 'city';
  const party = partyOf(roster);
  const ready = roster.party.flatMap((i) => {
    const ch = roster.list[i];
    return ch && skillsOf(book, ch)?.ready ? [{ i, name: ch.name }] : [];
  });
  const [first] = ready;
  // 飛ばした人にも、ひと回りして戻れるように
  const next = ready.find(({ i }) => i > at) ?? ready.find(({ i }) => i !== at);
  const now = roster.list[at];
  const places: Record<CityPage, CityPlace[]> = {
    city: [
      ...(first ? (['level'] as const) : []),
      ...(onReset ? (['reset'] as const) : []),
      'door',
    ],
    'city-license': ['back'],
    'city-level': next ? ['next', 'back'] : ['back'],
  };
  const put = (place: CityPlace) => {
    if (place === 'reset') onReset?.();
    else if (place === 'next') {
      setAt(next?.i ?? at);
      window.scrollTo(0, 0);
    } else if (place === 'level') {
      setAt(first?.i ?? at);
      goInn('city-level');
    } else goInn(place === 'door' ? 'door' : 'city');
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
        {onXp ? <XpSwitch book={book} party={party} onXp={onXp} /> : null}
        <ReadyNames names={ready.map((r) => r.name)} />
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
    'city-level': now ? (
      <LevelUp
        key={at}
        book={book}
        who={now}
        onRaise={(skill) => {
          onRaise(at, skill);
        }}
      />
    ) : null,
  };
  return (
    <section className="home full-page">
      <h1>
        <img src={TITLES[page].icon} alt="" aria-hidden />
        {top ? name : TITLES[page].label}
      </h1>
      {pages[page]}
      <InnHand
        arts={next ? { ...CITY, next: { ...CITY.next, label: `次は${next.name}` } } : CITY}
        places={places[page]}
        low={!top}
        onPut={put}
      />
    </section>
  );
}
