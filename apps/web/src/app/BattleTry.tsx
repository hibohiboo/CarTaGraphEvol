import { useState } from 'react';
import { castOf } from '@cartagraph/core/campaign/campaign.ts';
import type { Character } from '@cartagraph/core/card/types.ts';
import { battlesIn } from '@cartagraph/core/scenario/try/battle-only.ts';
import { campaignIn } from '@cartagraph/core/scenario/facts.ts';
import type { Scenario } from '@cartagraph/core/scenario/types.ts';
import { Arena } from '../features/arena/Arena.tsx';
import { book, city, scenarios } from './data.ts';
import { TryPlay } from './TryPlay.tsx';

const battles = campaignIn(scenarios, city.id).flatMap(battlesIn);
const cast = city.party.map(castOf);

/** 名簿も冒険の記憶も書き換えずに、戦闘だけを遊ぶ（#460） */
export function BattleTry() {
  const [fight, setFight] = useState<{ battle: Scenario; party: Character[] }>();
  return (
    <>
      {/* 選んだものを持ったまま戻れるように、外さずに隠す */}
      <div hidden={fight !== undefined}>
        <Arena
          book={book}
          cast={cast}
          battles={battles}
          onFight={(battle, party) => {
            setFight({ battle, party });
            window.scrollTo(0, 0);
          }}
        />
      </div>
      {fight ? (
        <TryPlay
          scenario={fight.battle}
          party={fight.party}
          onBack={() => {
            setFight(undefined);
          }}
        />
      ) : null}
    </>
  );
}
