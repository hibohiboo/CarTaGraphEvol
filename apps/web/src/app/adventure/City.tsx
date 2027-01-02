import { useState } from 'react';
import { castRoster, newCast, type Campaign } from '@cartagraph/core/campaign/campaign.ts';
import { atLevel, hearOut, pickSkill } from '@cartagraph/core/card/growth.ts';
import { changeAt, partyOf, withIds, type Roster } from '@cartagraph/core/roster/roster.ts';
import type { Character } from '@cartagraph/core/card/types.ts';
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
  const change = (i: number, f: (ch: Character) => Character) => {
    keep(changeAt(roster, i, f));
  };
  const home = (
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
      onLevel={
        gm
          ? (level) => {
              keep({ ...roster, list: roster.list.map((ch) => atLevel(book, ch, level)) });
            }
          : undefined
      }
      words={(who, level) => campaign.party.find((c) => c.name === who)?.nights?.[level - 2]}
      onPick={(i, id) => {
        change(i, (ch) => pickSkill(book, ch, id));
      }}
      onHeard={(i) => {
        change(i, (ch) => hearOut(book, ch));
      }}
      {...peopleOf(roster, keep)}
    />
  );
  return (
    <TalkFaces value={talkFacesWith(roster.list)}>
      {playing ? (
        <Playing now={playing} roster={roster} onKeep={keep} gm={gm} onBack={onLeave} />
      ) : (
        home
      )}
    </TalkFaces>
  );
}
