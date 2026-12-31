import { useState } from 'react';
import { castRoster, newCast, type Campaign } from '@cartagraph/core/campaign/campaign.ts';
import { partyOf, withIds, type Roster } from '@cartagraph/core/roster/roster.ts';
import { storiesOf } from '@cartagraph/core/scenario/facts.ts';
import { CityHome } from '../../features/home/city/CityHome.tsx';
import { goInn, isCityPage, type InnPage } from '../../features/home/useInnPage.ts';
import { newId } from '../../lib/id.ts';
import { forget } from '../../lib/memory-store.ts';
import { loadCast, saveCast } from '../../lib/roster-store.ts';
import { book, scenarios } from '../data.ts';
import { peopleOf } from './people.ts';
import { Playing, type Adventuring } from './Playing.tsx';

/** 出来合いのパーティーで遊ぶキャンペーン（#411）。登録はしない */
export function City({
  campaign,
  page,
  gm,
  playing,
  onPlaying,
}: {
  campaign: Campaign;
  page: InnPage;
  gm: boolean;
  playing: Adventuring | undefined;
  onPlaying: (next: Adventuring | undefined) => void;
}) {
  const save = (r: Roster): Roster => {
    const named = withIds(r, newId);
    saveCast(campaign.id, named);
    return named;
  };
  const [roster, setRoster] = useState(() =>
    save(castRoster(campaign, loadCast(book, campaign.id))),
  );
  const keep = (r: Roster) => {
    setRoster(save(r));
  };
  if (playing) {
    return (
      <Playing
        now={playing}
        roster={roster}
        onKeep={keep}
        gm={gm}
        onBack={() => {
          onPlaying(undefined);
          if (page !== 'city') goInn('city');
        }}
      />
    );
  }
  return (
    <CityHome
      page={isCityPage(page) ? page : 'city'}
      name={campaign.name}
      book={book}
      roster={roster}
      scenarios={storiesOf(scenarios, campaign.id)}
      onPlay={(scenario) => {
        onPlaying({ scenario, party: partyOf(roster) });
        window.scrollTo(0, 0);
      }}
      onReset={() => {
        if (!window.confirm('最初からやり直しますか？ 四人の冒険の記憶も無くなります。')) return;
        // 消せなくても、だれの記憶としても出てこないので、知らせない
        for (const { id } of roster.list) if (id) void forget(id).catch(() => undefined);
        keep(newCast(campaign));
      }}
      {...peopleOf(roster, keep)}
    />
  );
}
