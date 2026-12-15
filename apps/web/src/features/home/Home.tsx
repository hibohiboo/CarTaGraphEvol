import { useState } from 'react';
import { ChoiceCard } from '../../components/card/ChoiceCard.tsx';
import { License } from '../../components/license/License.tsx';
import { LicenseTab } from '../../components/license/LicenseTab.tsx';
import type { CharacterBook } from '@cartagraph/core/card/types.ts';
import type { ComingScenario, Scenario } from '@cartagraph/core/scenario/types.ts';
import { currentOf, type Roster } from '../../lib/roster.ts';
import { RosterPanel } from './RosterPanel.tsx';
import './home.css';

/**
 * シナリオを選ぶところ。冒険者証（キャラカード）は、ふだん閉じておき、右上の印から開く（#22）。
 * 冒険者証の下で、名簿の冒険者に替える・新しく登録する・名簿から外すができる（#132）
 */
export function Home({
  book,
  roster,
  scenarios,
  coming,
  onPlay,
  onPick,
  onAdd,
  onRemove,
}: {
  book: CharacterBook;
  roster: Roster;
  scenarios: Scenario[];
  coming: ComingScenario[];
  onPlay: (s: Scenario) => void;
  onPick: (i: number) => void;
  onAdd: () => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [listing, setListing] = useState(false);
  const ch = currentOf(roster);
  if (!ch) return null;
  return (
    <section className="home">
      <div className="home-head">
        <h1>シナリオを選ぶ</h1>
        <LicenseTab
          name={ch.name}
          open={open}
          onToggle={() => {
            setOpen(!open);
          }}
        />
      </div>
      {open ? (
        <div className="license-panel">
          <License book={book} character={ch} />
          <div className="license-actions">
            <button
              type="button"
              className="secondary"
              aria-expanded={listing}
              onClick={() => {
                setListing(!listing);
              }}
            >
              冒険者を替える
            </button>
            <button type="button" className="secondary" onClick={onRemove}>
              名簿から外す
            </button>
          </div>
          {listing ? (
            <RosterPanel
              book={book}
              roster={roster}
              onPick={(i) => {
                onPick(i);
                setListing(false);
              }}
              onAdd={onAdd}
            />
          ) : null}
        </div>
      ) : null}
      <div className="hand">
        {scenarios.map((s) => (
          <ChoiceCard
            key={s.id}
            top="シナリオ"
            name={s.title}
            text={s.summary}
            onChoose={() => {
              onPlay(s);
            }}
          />
        ))}
        {coming.map((s) => (
          <ChoiceCard key={s.title} top="準備中" name={s.title} text={s.summary} />
        ))}
      </div>
    </section>
  );
}
