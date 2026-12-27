import { useState } from 'react';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import type { ComingScenario, Scenario } from '@cartagraph/core/scenario/types.ts';
import { fitsParty, partyLabel, partyRangeOf } from '@cartagraph/core/game/party.ts';
import { endingsOf, isDone } from '@cartagraph/core/scenario/ending.ts';
import type { EndCard } from '@cartagraph/schema/game/memory.ts';
import { factsOf } from '@cartagraph/core/scenario/facts.ts';
import { KINDS, kindWithMood } from '../../components/kind/kinds.ts';
import { debugMode, gmMode } from '../../lib/mode-store.ts';
import { isClosed, openTo } from './open.ts';
import { Poster } from './Poster.tsx';

/** 選んだ依頼：遊べるシナリオか、準備中か */
type Picked = { scenario: Scenario } | { coming: ComingScenario };

/** 選んだ依頼の貼り紙に書くこと。人数が合わない依頼は、短いわけと、押すと出る案内を書く */
function posterOf(
  picked: Picked,
  who: string[],
  endings: EndCard[],
  onPlay: (s: Scenario) => void,
) {
  if ('coming' in picked) {
    return { ...picked.coming, top: '準備中', facts: [], onAccept: undefined };
  }
  const s = picked.scenario;
  const fits = fitsParty(s, who.length);
  const closed = isClosed(s, endings, who);
  return {
    done: isDone(s, endings, who),
    endings: endingsOf(s, endings, who),
    top: '依頼',
    title: s.title,
    summary: s.summary,
    kind: s.kind,
    moods: s.moods,
    deadly: s.deadly && !closed,
    // 済んだ依頼では、受けるための目安は出さず、結末カードを見せる（#211）。シーンの数は、作る人（デバッグモードか GM モード）にだけ見せる（#187）
    facts: closed ? [] : factsOf(s, debugMode.load() || gmMode.load()),
    // 済んだ依頼は、印と結末カードで分かるので、わけは書かない（#211）
    why:
      fits || closed
        ? undefined
        : {
            short: '人数が合わない',
            help: `いまのパーティーは${String(who.length)}人。宿帳で人数を合わせると受けられる。`,
          },
    onAccept:
      fits && !closed
        ? () => {
            onPlay(s);
          }
        : undefined,
  };
}

/**
 * 掲示板のページ（#183）：依頼（シナリオ）の貼り紙を白銀比のカードで並べる。
 * ふだんは、いまのパーティーで受けられる依頼だけを出し、ボタンですべてを出す（#185）。
 * 済んだ依頼（#211）には「済」と出し、もう受けられない。人数が合わないカードは灰色にするだけで、わけは広げた貼り紙に書く（カードの文を1行に収めるため。#187）。
 * カードを押すと貼り紙に広がり、ひとことと人数・戦闘・長さを読んで、受ける（手札の「選んで出す」と同じ順）
 */
export function Board({
  scenarios,
  coming,
  who,
  endings = [],
  onPlay,
}: {
  scenarios: Scenario[];
  coming: ComingScenario[];
  /** パーティーの冒険者の番号 */
  who: string[];
  /** 酒場にある結末カード（#211） */
  endings?: EndCard[] | undefined;
  onPlay: (s: Scenario) => void;
}) {
  const [picked, setPicked] = useState<Picked>();
  const [all, setAll] = useState(false);
  const total = scenarios.length + coming.length;
  const open = openTo(scenarios, who, endings);
  const shown = all ? scenarios : open;
  return (
    <>
      {shown.length === 0 ? <p className="lead">いまのパーティーで受けられる依頼は無い。</p> : null}
      <div className="hand tall inn-cards">
        {shown.map((s) => {
          const label = `${partyLabel(partyRangeOf(s))}用`;
          return (
            <ChoiceCard
              key={s.id}
              top={kindWithMood(s)}
              icon={KINDS[s.kind].icon}
              name={s.title}
              text={s.summary}
              note={isDone(s, endings, who) ? <b className="done-mark">済</b> : label}
              tone={open.includes(s) ? undefined : 'off'}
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
          {...posterOf(picked, who, endings, onPlay)}
          onClose={() => {
            setPicked(undefined);
          }}
        />
      ) : null}
    </>
  );
}
