import { useState } from 'react';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import type { ComingScenario, Scenario } from '@cartagraph/core/scenario/types.ts';
import { fitsParty, partyLabel, partyRangeOf } from '@cartagraph/core/game/party.ts';
import { KINDS } from '../../components/kind/kinds.ts';
import { Poster } from './Poster.tsx';

/** 選んだ依頼：遊べるシナリオか、準備中か */
type Picked = { scenario: Scenario } | { coming: ComingScenario };

/** 選んだ依頼の貼り紙に書くこと。人数が合わない依頼と準備中の依頼は、受けられないわけを書く */
function posterOf(picked: Picked, partySize: number, onPlay: (s: Scenario) => void) {
  if ('coming' in picked) {
    const { title, summary, kind } = picked.coming;
    return {
      top: '準備中',
      title,
      summary,
      kind,
      note: '',
      why: 'まだ受けられない（準備中）',
      onAccept: undefined,
    };
  }
  const s = picked.scenario;
  const label = partyLabel(partyRangeOf(s));
  const fits = fitsParty(s, partySize);
  return {
    top: '依頼',
    title: s.title,
    summary: s.summary,
    kind: s.kind,
    note: `${label}で遊ぶ`,
    why: fits ? '' : `いまのパーティーは${String(partySize)}人。宿帳で人数を合わせると受けられる`,
    onAccept: fits
      ? () => {
          onPlay(s);
        }
      : undefined,
  };
}

/**
 * 貼り紙のページ（#183）：依頼（シナリオ）を白銀比の札で並べる。
 * 札を押すと貼り紙に広がり、ひとことと遊べる人数を読んで、受ける（手札の「選んで出す」と同じ順）
 */
export function Board({
  scenarios,
  coming,
  partySize,
  onPlay,
}: {
  scenarios: Scenario[];
  coming: ComingScenario[];
  partySize: number;
  onPlay: (s: Scenario) => void;
}) {
  const [picked, setPicked] = useState<Picked>();
  const close = () => {
    setPicked(undefined);
  };
  return (
    <>
      <div className="hand tall inn-cards">
        {scenarios.map((s) => {
          const label = partyLabel(partyRangeOf(s));
          return (
            <ChoiceCard
              key={s.id}
              top={KINDS[s.kind].label}
              icon={KINDS[s.kind].icon}
              name={s.title}
              text={s.summary}
              note={fitsParty(s, partySize) ? label : `${label}で遊ぶ`}
              onChoose={() => {
                setPicked({ scenario: s });
              }}
            />
          );
        })}
        {coming.map((s) => (
          <ChoiceCard
            key={s.title}
            top={`${KINDS[s.kind].label}・準備中`}
            icon={KINDS[s.kind].icon}
            name={s.title}
            text={s.summary}
            onChoose={() => {
              setPicked({ coming: s });
            }}
          />
        ))}
      </div>
      {picked ? <Poster {...posterOf(picked, partySize, onPlay)} onClose={close} /> : null}
    </>
  );
}
