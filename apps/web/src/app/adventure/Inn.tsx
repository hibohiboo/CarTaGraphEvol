import { useState } from 'react';
import { storiesOf } from '@cartagraph/core/scenario/facts.ts';
import { Door } from '../../features/home/inn/Door.tsx';
import { Create } from '../../features/create/Create.tsx';
import {
  goInn,
  isGuildPage,
  leaveTo,
  type CityPage,
  type InnPage,
} from '../../features/home/useInnPage.ts';
import { Home } from '../../features/home/Home.tsx';
import {
  addTo,
  leaderOf,
  partyOf,
  playAs,
  removeAt,
  startWith,
  toggleMember,
  withBirth,
  withIds,
  type Roster,
} from '@cartagraph/core/roster/roster.ts';
import { newId } from '../../lib/id.ts';
import { forget } from '../../lib/memory-store.ts';
import { loadRoster, saveRoster } from '../../lib/roster-store.ts';
import { book, coming, opening, scenarios } from '../data.ts';
import { Barn } from './Barn.tsx';
import { peopleOf } from './people.ts';
import { Playing, type Adventuring } from './Playing.tsx';

/** #205 より前に登録した冒険者には、番号が無い */
function loadRosterWithIds(): Roster {
  const r = loadRoster(book);
  const named = withIds(r, newId);
  if (named !== r) saveRoster(named);
  return named;
}

/** 納屋裏と、前の依頼を試す酒場 */
export function Inn({ gm, page }: { gm: boolean; page: Exclude<InnPage, CityPage> }) {
  const [roster, setRoster] = useState(loadRosterWithIds);
  const [playing, setPlaying] = useState<Adventuring & { from: 'guild' | 'board' }>();
  const character = leaderOf(roster);
  const keep = (r: Roster) => {
    const named = withIds(r, newId);
    saveRoster(named);
    setRoster(named);
  };

  if (playing) {
    return (
      <Playing
        now={playing}
        roster={roster}
        onKeep={keep}
        gm={gm}
        onBack={() => {
          setPlaying(undefined);
          // 遊んでいるあいだに「戻る」を押すと、URL だけが前のページに変わっている
          if (page !== playing.from) goInn(playing.from);
        }}
      />
    );
  }
  if (page === 'door') {
    return <Door gm={gm} onEnter={goInn} />;
  }
  const people = {
    ...peopleOf(roster, keep),
    onRemove: (i: number) => {
      const { name, id } = roster.list[i] ?? {};
      const sure = window.confirm(
        `${String(name)}を名簿から外しますか？ 冒険者証と、冒険の記憶も無くなります。`,
      );
      if (sure) {
        keep(removeAt(roster, i));
        // 消せなくても、だれの記憶としても出てこないので、知らせない
        if (id) void forget(id).catch(() => undefined);
        // 下の「名簿から外す」を続けて押して、次の人まで外さないように、上へ戻す
        window.scrollTo(0, 0);
      }
      return sure;
    },
  };
  if (isGuildPage(page)) {
    return (
      <Barn
        page={page}
        roster={roster}
        {...people}
        onStart={(child, told) => {
          const made = { ...child, id: newId() };
          keep(startWith(roster, made));
          setPlaying({ scenario: opening, party: [made], from: 'guild', told });
        }}
        onBirth={(i, birth) => {
          keep(withBirth(roster, i, birth));
        }}
        onWho={(i) => {
          keep(playAs(roster, i));
        }}
        onPlay={(scenario, child) => {
          setPlaying({ scenario, party: [child], from: 'guild' });
          window.scrollTo(0, 0);
        }}
      />
    );
  }
  const onlyGone = !character && roster.gone !== undefined;
  if ((!character && !onlyGone) || page === 'join') {
    return (
      <Create
        book={book}
        onDone={(made) => {
          keep(addTo(roster, made));
          leaveTo(character ? 'ledger' : 'top');
        }}
      />
    );
  }
  return (
    <Home
      page={onlyGone ? 'gone' : page}
      book={book}
      roster={roster}
      scenarios={storiesOf(scenarios)}
      coming={coming}
      onPlay={(s) => {
        setPlaying({ scenario: s, party: partyOf(roster), from: 'board' });
        window.scrollTo(0, 0);
      }}
      onToggle={(i) => {
        keep(toggleMember(roster, i));
      }}
      {...people}
    />
  );
}
