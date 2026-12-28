import { useState } from 'react';
import type { ComingScenario, Scenario } from '@cartagraph/core/scenario/types.ts';
import type { EndCard } from '@cartagraph/schema/game/memory.ts';
import { openTo } from './open.ts';
import { Postings } from './Postings.tsx';

export function Board({
  scenarios,
  coming,
  who,
  endings,
  onPlay,
}: {
  scenarios: Scenario[];
  coming: ComingScenario[];
  /** パーティーの冒険者の id */
  who: string[];
  endings?: EndCard[] | undefined;
  onPlay: (s: Scenario) => void;
}) {
  const [all, setAll] = useState(false);
  const total = scenarios.length + coming.length;
  const shown = all ? scenarios : openTo(scenarios, who, endings);
  return (
    <>
      {shown.length === 0 ? <p className="lead">いまのパーティーで受けられる依頼は無い。</p> : null}
      <Postings
        scenarios={shown}
        coming={all ? coming : []}
        who={who}
        endings={endings}
        onPlay={onPlay}
      />
      <button
        type="button"
        className="secondary board-all"
        onClick={() => {
          setAll(!all);
        }}
      >
        {all ? '受けられる依頼だけを見る' : `すべての貼り紙を見る（${String(total)}枚）`}
      </button>
    </>
  );
}
