import { useState } from 'react';
import { castRoster, newCast, type Campaign } from '@cartagraph/core/campaign/campaign.ts';
import { raiseLevel, withXp } from '@cartagraph/core/card/growth.ts';
import { changeAt, partyOf, withIds, type Roster } from '@cartagraph/core/roster/roster.ts';
import { storiesOf } from '@cartagraph/core/scenario/facts.ts';
import { TalkFaces } from '../../components/talk/faces.ts';
import { CityHome } from '../../features/home/city/CityHome.tsx';
import type { CityPage } from '../../features/home/useInnPage.ts';
import { newId } from '../../lib/id.ts';
import { forget } from '../../lib/memory-store.ts';
import { debugMode } from '../../lib/mode-store.ts';
import { loadCast, saveCast } from '../../lib/roster-store.ts';
import { book, scenarios } from '../data.ts';
import { talkFacesWith } from '../talk-faces.ts';
import { peopleOf } from './people.ts';
import { Playing, type AdventuringProps } from './Playing.tsx';

/** 出来合いのパーティーで遊ぶキャンペーン（#411）。登録はしない */
export function City({
  campaign,
  page,
  gm,
  playing,
  onPlay,
  onLeave,
}: AdventuringProps & { campaign: Campaign; page: CityPage }) {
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
  const reset = () => {
    if (
      !window.confirm('最初からやり直しますか？ 四人の経験点と覚えた技、冒険の記憶が無くなります。')
    )
      return;
    // 消せなくても、だれの記憶としても出てこないので、知らせない
    for (const { id } of roster.list) if (id) void forget(id).catch(() => undefined);
    keep(newCast(campaign));
  };
  if (playing) {
    return (
      <TalkFaces value={talkFacesWith(roster.list)}>
        <Playing now={playing} roster={roster} onKeep={keep} gm={gm} onBack={onLeave} />
      </TalkFaces>
    );
  }
  return (
    <CityHome
      page={page}
      name={campaign.name}
      book={book}
      roster={roster}
      scenarios={storiesOf(scenarios, campaign.id)}
      onPlay={(scenario) => {
        onPlay({ scenario, party: partyOf(roster), from: 'city' });
        window.scrollTo(0, 0);
      }}
      onReset={debugMode.load() ? reset : undefined}
      onXp={
        gm
          ? (xp) => {
              keep({ ...roster, list: roster.list.map((ch) => withXp(ch, xp)) });
            }
          : undefined
      }
      onRaise={(i, skill) => {
        keep(changeAt(roster, i, (ch) => raiseLevel(book, ch, skill)));
      }}
      {...peopleOf(roster, keep)}
    />
  );
}
