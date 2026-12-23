import { useState } from 'react';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import type { ComingScenario, Scenario } from '@cartagraph/core/scenario/types.ts';
import { fitsParty, partyLabel, partyRangeOf } from '@cartagraph/core/game/party.ts';
import { factsOf } from '@cartagraph/core/scenario/facts.ts';
import { KINDS, kindWithMood } from '../../components/kind/kinds.ts';
import { debugMode, gmMode } from '../../lib/mode-store.ts';
import { Poster } from './Poster.tsx';

/** 選んだ依頼：遊べるシナリオか、準備中か */
type Picked = { scenario: Scenario } | { coming: ComingScenario };

/** 選んだ依頼の貼り紙に書くこと。人数が合わない依頼は、短いわけと、押すと出る案内を書く */
function posterOf(picked: Picked, partySize: number, onPlay: (s: Scenario) => void) {
  if ('coming' in picked) {
    return { ...picked.coming, top: '準備中', facts: [], onAccept: undefined };
  }
  const s = picked.scenario;
  const fits = fitsParty(s, partySize);
  return {
    top: '依頼',
    title: s.title,
    summary: s.summary,
    kind: s.kind,
    moods: s.moods,
    deadly: s.deadly,
    // 場面の数は、作る人（デバッグモードか GM モード）にだけ見せる（#187）
    facts: factsOf(s, debugMode.load() || gmMode.load()),
    why: fits
      ? undefined
      : {
          short: '人数が合わない',
          help: `いまのパーティーは${String(partySize)}人。宿帳で人数を合わせると受けられる。`,
        },
    onAccept: fits
      ? () => {
          onPlay(s);
        }
      : undefined,
  };
}

/**
 * 掲示板のページ（#183）：依頼（シナリオ）の貼り紙を白銀比の札で並べる。
 * ふだんは、いまのパーティーで受けられる依頼だけを出し、ボタンですべてを出す（#185）。
 * 人数が合わない札は灰色にするだけで、わけは広げた貼り紙に書く（札の文を1行に収めるため。#187）。
 * 札を押すと貼り紙に広がり、ひとことと人数・戦闘・長さを読んで、受ける（手札の「選んで出す」と同じ順）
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
  const [all, setAll] = useState(false);
  const total = scenarios.length + coming.length;
  const shown = all ? scenarios : scenarios.filter((s) => fitsParty(s, partySize));
  return (
    <>
      {shown.length === 0 ? <p className="lead">いまのパーティーで受けられる依頼は無い。</p> : null}
      <div className="hand tall inn-cards">
        {shown.map((s) => {
          const label = `${partyLabel(partyRangeOf(s))}用`;
          const fits = fitsParty(s, partySize);
          return (
            <ChoiceCard
              key={s.id}
              top={kindWithMood(s)}
              icon={KINDS[s.kind].icon}
              name={s.title}
              text={s.summary}
              note={label}
              tone={fits ? undefined : 'off'}
              onChoose={() => {
                setPicked({ scenario: s });
              }}
            />
          );
        })}
        {(all ? coming : []).map((s) => (
          <ChoiceCard
            key={s.title}
            top={kindWithMood(s)}
            icon={KINDS[s.kind].icon}
            name={s.title}
            text={s.summary}
            note="準備中"
            tone="soon"
            onChoose={() => {
              setPicked({ coming: s });
            }}
          />
        ))}
      </div>
      <button
        type="button"
        className="secondary board-all"
        onClick={() => {
          setAll(!all);
        }}
      >
        {all ? '受けられる依頼だけを見る' : `すべての貼り紙を見る（${String(total)}枚）`}
      </button>
      {picked ? (
        <Poster
          {...posterOf(picked, partySize, onPlay)}
          onClose={() => {
            setPicked(undefined);
          }}
        />
      ) : null}
    </>
  );
}
