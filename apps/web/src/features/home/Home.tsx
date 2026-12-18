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
 * 冒険者の酒場：冒険者を選び、シナリオを選ぶところ。
 * シナリオの上に名簿を並べ、冒険者を替える・新しく登録するができる（#132・#139）。
 * 冒険者証（キャラカード）は、ふだん閉じておき、右上の印から開く（#22）。名簿から外すのは、冒険者証の中で行う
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
  const ch = currentOf(roster);
  if (!ch) return null;
  return (
    <section className="home">
      <div className="home-head">
        <h1>冒険者の酒場</h1>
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
          <button type="button" className="secondary" onClick={onRemove}>
            名簿から外す
          </button>
        </div>
      ) : null}
      <h2>冒険者</h2>
      <RosterPanel book={book} roster={roster} onPick={onPick} onAdd={onAdd} />
      <h2>シナリオ</h2>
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
